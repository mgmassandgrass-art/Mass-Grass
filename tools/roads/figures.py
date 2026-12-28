"""Cut the figures that travel on the roads between sections out of Farah's own paintings.

  python3 tools/roads/figures.py [elephant|whale|cart|boat|orange]

Every figure is lifted off its paper (ink and paint keep their own transparency, listed areas stay solid), and what turns or
swings (wheels, legs, oars) becomes a piece of its own: web/assets/rf-<name>.webp plus rf-<name>-<part>.webp. Where each
piece sits is printed as JSON for assets/js/roads.js. A spoked wheel has the bike's fork painted over it: that slice is
filled with another slice of the same wheel, and the fork stays on the frame.
"""
import json, os, sys
import cv2, numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
A = os.path.join(ROOT, 'web', 'assets')
out = {}


def load(name, box=None):
    im = Image.open(os.path.join(A, name + '.webp')).convert('RGB')
    return np.array(im.crop(box) if box else im).astype(np.float32)


def poly(shape, pts, k=1.0):
    m = np.zeros(shape[:2], np.uint8)
    cv2.fillPoly(m, [np.round(np.array(pts, float) * k).astype(np.int32)], 255, cv2.LINE_AA)
    return m.astype(np.float32) / 255


def lift(rgb, paper, lo, hi):
    """paint off its paper: alpha from how far a pixel is from the paper, colour with the paper taken out"""
    lab = cv2.cvtColor((rgb / 255).astype(np.float32), cv2.COLOR_RGB2LAB)
    pl = cv2.cvtColor((np.broadcast_to(paper, rgb.shape) / 255).astype(np.float32), cv2.COLOR_RGB2LAB)
    d = np.sqrt(((lab - pl) ** 2 * np.array([1, 1.6, 1.6], np.float32)).sum(2))
    a = np.clip((d - lo) / (hi - lo), 0, 1)
    return a * a * (3 - 2 * a), lab


def unmix(rgb, a, paper):
    a3 = np.maximum(a, .06)[..., None]
    return np.clip((rgb - (1 - a3) * paper) / a3, 0, 255)


def big(a, keep, solid=None):
    """drop the specks of paint that belong to nothing"""
    lab, n = nd.label(nd.binary_dilation(a > .25, iterations=3))
    size = nd.sum(np.ones_like(a), lab, range(1, n + 1))
    ok = np.isin(lab, [i + 1 for i, s in enumerate(size) if s >= keep])
    return a * ok


def rgba(rgb, a):
    return np.dstack([rgb, a * 255]).clip(0, 255).astype(np.uint8)


def disc(shape, c, r, soft=1.5):
    y, x = np.mgrid[:shape[0], :shape[1]]
    return np.clip((r - np.hypot(x - c[0], y - c[1])) / soft + .5, 0, 1).astype(np.float32)


def wheel(img, c, rx, ry, holes, size=360):
    """a round, clean wheel: unrolled, the slices in `holes` ((from, to, take from) in degrees) filled from elsewhere"""
    P = 1440; R = 400
    th = np.arange(P) / P * 2 * np.pi
    rr = np.arange(R) / R * 1.02
    T, Q = np.meshgrid(th, rr)
    pre = img.astype(np.float32); pre[..., :3] *= pre[..., 3:] / 255
    un = cv2.remap(pre, (c[0] + np.cos(T) * Q * rx).astype(np.float32), (c[1] + np.sin(T) * Q * ry).astype(np.float32), cv2.INTER_LINEAR)
    for a, b, s in holes:
        n = int((b - a) * P / 360); i = int(a * P / 360); j = int(s * P / 360); f = 14
        w = np.ones(n, np.float32); w[:f] = np.linspace(0, 1, f); w[-f:] = np.linspace(1, 0, f)
        w = w[None, :, None]; ii = np.arange(i, i + n) % P; jj = np.arange(j, j + n) % P
        un[:, ii] = un[:, ii] * (1 - w) + un[:, jj] * w
    y, x = np.mgrid[:size, :size]; h = size / 2
    r = np.hypot(x - h + .5, y - h + .5) / h; t = np.mod(np.arctan2(y - h + .5, x - h + .5), 2 * np.pi) / (2 * np.pi) * P
    un = np.concatenate([un, un[:, :8]], 1)
    o = cv2.remap(un, t.astype(np.float32), np.clip(r / 1.02 * R, 0, R - 1).astype(np.float32), cv2.INTER_LINEAR)
    o *= np.clip((1 - r) * h / 1.5 + .5, 0, 1)[..., None]
    al = np.maximum(o[..., 3:], 1) / 255
    return np.dstack([o[..., :3] / al, o[..., 3]]).clip(0, 255).astype(np.uint8)


def save(name, im, w):
    p = Image.fromarray(im, 'RGBA') if isinstance(im, np.ndarray) else im
    h = round(p.height * w / p.width)
    a = np.array(p).astype(np.float32); a[..., :3] *= a[..., 3:] / 255          # shrink premultiplied: no pale edges
    a = cv2.resize(a, (w, h), interpolation=cv2.INTER_AREA)
    a[..., :3] /= np.maximum(a[..., 3:], 1) / 255
    Image.fromarray(a.clip(0, 255).astype(np.uint8), 'RGBA').save(os.path.join(A, f'rf-{name}.webp'), quality=88, method=6)
    return h


def finish(name, base, w, parts):
    """crop the base to its paint, place the pieces in per cent of it"""
    ys, xs = np.where(base[..., 3] > 40)
    boxes = [(xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)]
    for _, im, (x, y), s, _o in parts:
        boxes.append((x, y, x + s, y + s * im.shape[0] / im.shape[1]))
    x0, y0 = int(min(b[0] for b in boxes)), int(min(b[1] for b in boxes)); x1, y1 = int(max(b[2] for b in boxes)), int(max(b[3] for b in boxes))
    H, W = y1 - y0, x1 - x0
    c = np.zeros((H, W, 4), np.uint8)
    yy, xx = min(y1, base.shape[0]), min(x1, base.shape[1])
    c[max(0, -y0):yy - y0, max(0, -x0):xx - x0] = base[max(0, y0):yy, max(0, x0):xx]
    h = save(name, c, w)
    info = {'w': w, 'h': h, 'parts': []}
    for pn, im, (x, y), s, o in parts:
        pw = max(24, round(s / W * w)); save(f'{name}-{pn}', im, pw)
        info['parts'].append({'n': pn, 'x': round((x - x0) / W * 100, 2), 'y': round((y - y0) / H * 100, 2), 'w': round(s / W * 100, 2), **o})
    out[name] = info


def crop_rgba(im):
    ys, xs = np.where(im[..., 3] > 20)
    b = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
    return im[b[1]:b[3], b[0]:b[2]], b


# ---------------------------------------------------------------- the elephant's tandem ("pelephant")
def elephant():
    k = 1295 / 990
    T = 70                                                                       # the crop starts a little above her hair
    I = load('pelephant', (0, 720 - T, 1295, 1650)); sh = I.shape
    poly = lambda sh_, pts, k_: globals()['poly'](sh_, [(x, y + T / k_) for x, y in pts], k_)
    paper = cv2.GaussianBlur(nd.percentile_filter(I[::8, ::8], 85, size=(24, 24, 1)), (0, 0), 6)
    paper = cv2.resize(paper, (sh[1], sh[0]))
    a, lab = lift(I, paper, 9, 26)
    dark = np.clip((62 - lab[..., 0]) / 28, 0, 1)                                 # the bike is pure ink; the ground wash is not
    y = np.mgrid[:sh[0], :sh[1]][0]
    low = np.clip(((y - T) / k - 300) / 20, 0, 1)
    blue = poly(sh, [(235, 290), (560, 280), (560, 330), (500, 400), (440, 400), (390, 470), (310, 465), (240, 400)], k)
    a = np.where(low * (1 - blue) > .5, dark, a)
    solid = [
        [(240, 175), (262, 110), (300, 60), (365, 36), (430, 45), (500, 90), (560, 285), (535, 340), (450, 398), (380, 395), (300, 350), (262, 318), (240, 300), (300, 235)],
        [(418, 92), (470, 34), (560, 18), (608, 40), (628, 100), (662, 160), (640, 250), (592, 286), (530, 268), (480, 222), (440, 160)],
        [(735, 100), (770, 85), (858, 140), (850, 172), (800, 192), (770, 188), (740, 160)],
        [(655, 200), (795, 196), (750, 285), (720, 300), (600, 296), (650, 230)], [(625, 190), (655, 190), (655, 218), (628, 212)]]
    s = sum(poly(sh, p, k) for p in solid).clip(0, 1); s = cv2.GaussianBlur(s, (0, 0), 1.2)
    hair = cv2.GaussianBlur(nd.binary_closing(a > .5, iterations=9).astype(np.float32), (0, 0), 1.5) * poly(sh, [(640, -50), (990, -50), (990, 290), (770, 285), (800, 190), (735, 95), (690, 190), (650, 170)], k)
    a = np.maximum(a, np.maximum(s, hair))
    a = big(a * (1 - poly(sh, [(0, -60), (108, -60), (108, 60), (122, 200), (120, 260), (0, 300)], k)), 9000)
    im = rgba(unmix(I, a, paper), a)
    f, r = (160 * k, 519 * k + T), (770 * k, 459 * k + T); fr, rr = 116 * k, (122 * k, 124 * k)
    ink = rgba(np.where(dark[..., None] > 0, I * .6, 0), dark)
    wf = wheel(ink, f, 115 * k, 117 * k, [(252, 330, 132)])
    wr = wheel(ink, r, rr[0], rr[1], [(160, 200, 70)])
    keep = poly(sh, [(172, 470), (186, 330), (225, 330), (275, 420), (278, 470), (246, 470), (236, 410), (206, 400), (200, 470), (172, 532), (146, 520)], k)
    fork = poly(sh, [(640, 440), (640, 478), (760, 466), (790, 458), (790, 444), (760, 442)], k)
    hole = np.maximum(disc(sh, f, fr) * (1 - keep), 0)
    yy, xx = np.mgrid[:sh[0], :sh[1]]
    er = np.clip((1 - np.hypot((xx - r[0]) / rr[0], (yy - r[1]) / rr[1])) * 100 + .5, 0, 1) * (1 - fork)
    im[..., 3] = (im[..., 3] * (1 - hole) * (1 - er)).astype(np.uint8)
    finish('elephant', im, 460, [('wf', wf, (f[0] - fr, f[1] - fr), 2 * fr, {'spin': 1, 'under': 1}), ('wr', wr, (r[0] - rr[1], r[1] - rr[1]), 2 * rr[1], {'spin': 1, 'under': 1})])


# ---------------------------------------------------------------- the girl and the whale ("bikeride"), without the trees
def whale():
    k = 1250 / 701; ox = 1000
    q = lambda pts: [(x - ox, y) for x, y in pts]
    I = load('bikeride', (150, 180, 1480, 1500)); sh = I.shape
    paper = cv2.resize(cv2.GaussianBlur(nd.percentile_filter(I[::8, ::8], 80, size=(20, 20, 1)), (0, 0), 6), (sh[1], sh[0]))
    a, lab = lift(I, paper, 14, 34)
    green = np.clip((lab[..., 2] - 2) / 8, 0, 1) * np.clip((-lab[..., 1] - 2) / 6, 0, 1)
    skin = poly(sh, q([(1330, 40), (1470, 40), (1470, 170), (1330, 170)]), k)
    brown = np.clip((lab[..., 2] - 12) / 8, 0, 1) * np.clip((lab[..., 1] - 6) / 6, 0, 1) * poly(sh, q([(1000, 620), (1750, 600), (1750, 740), (1000, 740)]), k)
    a = a * (1 - green * (1 - skin)) * (1 - brown)
    solid = [q([(1392, 70), (1440, 62), (1452, 100), (1450, 135), (1420, 158), (1392, 150)]), q([(1370, 165), (1412, 160), (1420, 270), (1470, 290), (1400, 312), (1396, 328), (1308, 330), (1345, 215)]),
             q([(1300, 335), (1425, 340), (1440, 380), (1432, 520), (1366, 530), (1384, 392), (1300, 370)]), q([(1410, 225), (1450, 190), (1520, 186), (1530, 236), (1500, 262), (1450, 282), (1412, 262)])]
    s = cv2.GaussianBlur(sum(poly(sh, p, k) for p in solid).clip(0, 1), (0, 0), 1.2)
    a = np.maximum(a, s)
    only = poly(sh, q([(1050, 340), (1240, 340), (1160, 110), (1250, 40), (1480, 30), (1560, 230), (1560, 330), (1610, 395), (1745, 420), (1745, 520), (1700, 640), (1090, 640), (1070, 510), (1080, 440)]), k)
    f, r = ((1606 - ox) * k, 537 * k), ((1192 - ox) * k, 538 * k); R = 85 * k
    im = rgba(unmix(I, a, paper), a)
    w = wheel(im, f, R, 86 * k, [(222, 292, 30)])
    blue = np.clip((-lab[..., 2] - 10) / 8, 0, 1)
    chain = poly(sh, q([(1185, 525), (1300, 520), (1300, 610), (1240, 600), (1185, 560)]), k)
    keep = np.maximum(blue, chain)
    hub = np.maximum(disc(sh, f, 12 * k), disc(sh, r, 12 * k))
    hole = np.maximum(disc(sh, f, R * 1.03), disc(sh, r, R * 1.05)) * (1 - keep) * (1 - hub)
    im[..., 3] = (big(im[..., 3] / 255. * only * (1 - hole), 3000) * 255).astype(np.uint8)
    finish('whale', im, 440, [('w', w, (f[0] - R, f[1] - R), 2 * R, {'spin': 1, 'under': 1}), ('w', w, (r[0] - R, r[1] - R), 2 * R, {'spin': 1, 'under': 1})])


# ---------------------------------------------------------------- the girl who pulls her home behind her ("pcartgirl")
def cart():
    k = 1800 / 959; oy = 750
    q = lambda pts: [(x, y - oy) for x, y in pts]
    I = load('pcartgirl'); sh = I.shape
    paper = cv2.resize(cv2.GaussianBlur(nd.percentile_filter(I[::8, ::8], 85, size=(40, 40, 1)), (0, 0), 8), (sh[1], sh[0]))
    a, lab = lift(I, paper, 10, 26)
    fill = nd.binary_fill_holes(nd.binary_closing(a > .4, iterations=2)).astype(np.float32)
    gap = poly(sh, q([(318, 1195), (400, 1300), (400, 1400), (330, 1300)]), k)
    globe = poly(sh, q([(425, 1165), (470, 1160), (440, 1200), (440, 1240), (428, 1230)]), k)
    a = np.maximum(a, cv2.GaussianBlur(nd.binary_erosion(fill > .5, iterations=2).astype(np.float32), (0, 0), 1.2) * (1 - np.maximum(gap, globe)))
    shade = poly(sh, q([(0, 1428), (190, 1470), (959, 1440), (959, 1490), (0, 1490)]), k) * np.clip((lab[..., 0] - 55) / 10, 0, 1)
    a = big(a * (1 - shade), 6000)
    a = a * (1 - poly(sh, q([(900, 1420), (959, 1420), (959, 1490), (900, 1490)]), k))
    im = rgba(unmix(I, a, paper), a)
    w1, w2 = (556 * k, (1408 - oy) * k), (757 * k, (1403 - oy) * k); R = 38.5 * k
    parts = []
    for i, c in enumerate((w1, w2)):
        m = im.copy(); m[..., 3] = (np.maximum(m[..., 3] / 255., .96) * disc(sh, c, R) * 255).astype(np.uint8)
        b = (int(c[0] - R), int(c[1] - R), int(c[0] + R), int(c[1] + R))
        parts.append(('w1', m[b[1]:b[3], b[0]:b[2]], (b[0], b[1]), 2 * R, {'spin': 1, 'under': 1}))
    legs = [q([(168, 1338), (218, 1338), (228, 1470), (170, 1470)]), q([(292, 1318), (330, 1318), (372, 1440), (315, 1445)])]
    cut = np.zeros(sh[:2], np.float32)
    for i, p in enumerate(legs):
        m = im.copy(); pm = poly(sh, p, k); m[..., 3] = (m[..., 3] * pm).astype(np.uint8); cut = np.maximum(cut, pm)
        c, b = crop_rgba(m)
        parts.append((f'l{i + 1}', c, (b[0], b[1]), b[2] - b[0], {'swing': (1, -1)[i], 'under': 1}))
    skirt = poly(sh, q([(70, 1180), (350, 1180), (358, 1312), (300, 1330), (200, 1356), (120, 1352), (70, 1330)]), k)
    im[..., 3] = (im[..., 3] * (1 - cut * (1 - skirt)) * (1 - np.maximum(disc(sh, w1, R + 9), disc(sh, w2, R + 9)) * poly(sh, q([(500, 1378), (800, 1372), (800, 1460), (500, 1460)]), k))).astype(np.uint8)
    finish('cart', im, 480, parts)


# ---------------------------------------------------------------- the boatman, seen from above ("boattop")
def boat():
    k = 750 / 617; o = (1000, 750)
    q = lambda pts: [(x - o[0], y - o[1]) for x, y in pts]
    I = load('boattop', (750, 300, 1500, 1200)); sh = I.shape
    u8 = I.astype(np.uint8)
    hull = poly(sh, q([(1170, 1098), (1198, 1012), (1262, 962), (1345, 930), (1440, 905), (1520, 902), (1590, 914), (1582, 962), (1545, 1042), (1498, 1094), (1425, 1146), (1335, 1196), (1248, 1196), (1212, 1168)]), k)
    oars = [q([(1108, 860), (1130, 846), (1362, 962), (1350, 986), (1320, 978), (1120, 904)]), q([(1418, 1088), (1448, 1088), (1484, 1300), (1498, 1330), (1470, 1356), (1444, 1330)])]
    mk = np.full(sh[:2], cv2.GC_BGD, np.uint8)
    om = np.maximum(poly(sh, oars[0], k), poly(sh, oars[1], k)); allm = np.maximum(hull, om)
    mk[nd.binary_dilation(allm > .5, iterations=5)] = cv2.GC_PR_BGD
    mk[nd.binary_erosion(allm > .5, iterations=2)] = cv2.GC_PR_FGD
    mk[nd.binary_erosion(hull > .5, iterations=9)] = cv2.GC_FGD
    cv2.grabCut(u8, mk, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK)
    m = nd.binary_fill_holes(nd.binary_opening((mk == 1) | (mk == 3), iterations=1))
    a = cv2.GaussianBlur(nd.binary_erosion(m, iterations=1).astype(np.float32), (0, 0), 1.1)
    # turn it so that the bow points to the right
    ang = 26; c = ((1375 - o[0]) * k, (1055 - o[1]) * k); P = 200
    M = cv2.getRotationMatrix2D((c[0], c[1]), -ang, 1); M[:, 2] += P
    turn = lambda z: cv2.warpAffine(z, M, (sh[1] + 2 * P, sh[0] + 2 * P), flags=cv2.INTER_AREA)
    pt = lambda p: (M @ np.array([(p[0] - o[0]) * k, (p[1] - o[1]) * k, 1])).tolist()
    parts = []; oa = []
    pre = lambda al: np.dstack([I * al[..., None], al * 255])
    def flat(z):
        return np.dstack([z[..., :3] / np.maximum(z[..., 3:] / 255, .004), z[..., 3]]).clip(0, 255).astype(np.uint8)
    for i, p in enumerate(oars):
        z = flat(turn(pre(a * poly(sh, p, k) * (1 - cv2.GaussianBlur(nd.binary_erosion(hull > .5, iterations=6).astype(np.float32), (0, 0), 1))))); cr, b = crop_rgba(z); piv = pt([(1345, 968), (1430, 1110)][i])
        parts.append((f'o{i + 1}', cr, (b[0], b[1]), b[2] - b[0], {'row': (1, -1)[i], 'o': [round((piv[0] - b[0]) / (b[2] - b[0]) * 100), round((piv[1] - b[1]) / (b[3] - b[1]) * 100)]}))
        oa.append(poly(sh, p, k))
    im = flat(turn(pre(a * np.where(hull > .4, 1, 1 - np.maximum(*oa)))))
    finish('boat', im, 330, parts)


# ---------------------------------------------------------------- the Jaffa orange (sticker "s-jaffa"): one slice that rolls
def orange():
    im = np.array(Image.open(os.path.join(A, 's-jaffa.webp')).convert('RGBA')).astype(np.float32)
    rgb = im[..., :3]; lab = cv2.cvtColor(rgb / 255, cv2.COLOR_RGB2LAB)
    m = (lab[..., 2] > 38) & (im[..., 3] > 200)
    lb, n = nd.label(m); i = 1 + int(np.argmax(nd.sum(m, lb, range(1, n + 1))))
    h = nd.binary_fill_holes(nd.binary_closing(lb == i, iterations=4))
    ys, xs = np.where(h); print('orange', xs.min(), xs.max(), ys.min(), ys.max())
    c = ((xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2); r = min(np.ptp(xs), np.ptp(ys)) / 2 - 2
    z = rgba(rgb, disc(rgb.shape, c, r)); cr, b = crop_rgba(z)
    save('orange', cr, 200); out['orange'] = {'w': 200, 'h': 200, 'parts': []}


todo = sys.argv[1:] or ['elephant', 'whale', 'cart', 'boat', 'orange']
for t in todo:
    globals()[t]()
print(json.dumps(out))
