#!/usr/bin/env python3
"""Every postcard for sale in two real photographs, plus its printed back as a flat image.

  python3 tools/postcard_cards.py            # every postcard in web/assets/js/catalog.js
  python3 tools/postcard_cards.py hero waves # some

  pcb-<id>-1200.webp      the back as printed: Farah's note, the stamp box, address lines, the painting's name (flat, 15 x 10)
  pcd-<id>-<w>.webp       on the oak desk (owner's Canva blank drafts/mockups/shelves/blank-pc.webp): the painting on top,
                          its own back under it. Upright paintings: the same photograph turned a quarter (a top-down shot)
  pch-<id>-<w>.webp       held in two hands (pc-desk for landscape cards, pcp-table for upright ones), the fingers in front
                          (their -top.webp occluders)

The painting is never cropped or stretched: it is printed whole on the card, with a paper border where its shape is not the
card's. The pcm-* photos (envelopes, four hands) are not used: their source is still to be confirmed by the owner.
"""
import cv2, numpy as np, os, re, sys
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
A = R + 'web/assets/'; F = R + 'web/fonts/'
PAPER = (250, 248, 243)

def load(p): return np.asarray(Image.open(p).convert('RGB')).astype(np.float32)

def cards():
    s = open(A + 'js/catalog.js', encoding='utf8').read()
    return [(m[0], m[1], m[2]) for m in re.findall(r"\['postcard', '([^']+)', '([^']+)', '([^']+)'\]", s)]

def trim(img, t=236):
    g = img.mean(2); r = np.nonzero(np.percentile(g, 5, axis=1) < t)[0]; c = np.nonzero(np.percentile(g, 5, axis=0) < t)[0]
    return img[r[0]:r[-1] + 1, c[0]:c[-1] + 1] if len(r) and len(c) else img

def front(pid, ratio, W=1800):
    """the printed front: the painting whole, centred, on the card's paper; a border only where the shapes differ"""
    art = trim(load(A + pid + '.webp')); ah, aw = art.shape[:2]; a = aw / ah
    H = round(W / ratio); card = np.full((H, W, 3), PAPER, np.float32)
    m = .035 * min(W, H)                         # the smallest border: a printer's safe edge
    bw, bh = W - 2 * m, H - 2 * m
    w, h = (bw, bw / a) if a > bw / bh else (bh * a, bh)
    x, y = int((W - w) / 2), int((H - h) / 2); w, h = int(w), int(h)
    card[y:y + h, x:x + w] = cv2.resize(art, (w, h), interpolation=cv2.INTER_AREA)
    return card

def back(title_en, title_ar, W=1800, H=1200):
    im = Image.new('RGB', (W, H), PAPER); d = ImageDraw.Draw(im)
    hand = ImageFont.truetype(F + 'patrick-hand-latin-400-normal.woff2', 64)
    mono = ImageFont.truetype(F + 'geist-mono-latin-500-normal.woff2', 26)
    ar = ImageFont.truetype(F + 'readex-pro-arabic-500.woff2', 30)
    ink = (60, 62, 66); grey = (150, 148, 142)
    d.line([(W // 2, 120), (W // 2, H - 170)], fill=(205, 202, 195), width=3)            # the divider
    for i, line in enumerate(['From Gaza, with love.', 'Thinking of you.', '— Farah']):
        d.text((110, 300 + i * 92), line, font=hand, fill=(70, 78, 112))
    sx, sy, sw, sh = W - 110 - 230, 110, 230, 276                                         # the stamp box
    for x in range(sx, sx + sw, 18): d.line([(x, sy), (min(x + 9, sx + sw), sy)], fill=grey, width=3); d.line([(x, sy + sh), (min(x + 9, sx + sw), sy + sh)], fill=grey, width=3)
    for y in range(sy, sy + sh, 18): d.line([(sx, y), (sx, min(y + 9, sy + sh))], fill=grey, width=3); d.line([(sx + sw, y), (sx + sw, min(y + 9, sy + sh))], fill=grey, width=3)
    for i in range(4): y = 560 + i * 120; d.line([(W // 2 + 90, y), (W - 110, y)], fill=(195, 192, 185), width=3)   # address lines
    d.text((110, H - 170), title_en + ', watercolour by Farah Al-Helou', font=mono, fill=ink)
    d.text((W // 2 - 60, H - 80), title_ar + '، ألوان مائية لفرح الحلو', font=ar, fill=ink, anchor='rs', direction='rtl', features=['-kern'])
    d.text((W - 110, H - 120), 'MASS & GRASS', font=mono, fill=grey, anchor='ra')
    return np.asarray(im).astype(np.float32)

def put(ph, blank, art, quad, soft=.55, grain=1.8):
    """warp art onto quad (TL, TR, BR, BL) of the photo, lit by the blank's own light"""
    H, W = ph.shape[:2]; h, w = art.shape[:2]
    M = cv2.getPerspectiveTransform(np.float32([[0, 0], [w, 0], [w, h], [0, h]]), np.float32(quad))
    wa = cv2.warpPerspective(art, M, (W, H), flags=cv2.INTER_AREA)
    mk = np.zeros((H * 4, W * 4), np.uint8); cv2.fillPoly(mk, [np.int32(np.array(quad) * 4)], 255)
    mk = cv2.resize(mk, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    L = blank.max(2); ins = mk > .99
    ill = ndimage.gaussian_filter(ndimage.grey_closing(L, size=(15, 15)), 10)
    shade = np.clip(ill / np.percentile(ill[ins], 99.3), .5, 1.03)[..., None] * (np.percentile(blank[ins].mean(1), 98) / 250)
    wa = ndimage.gaussian_filter(wa, (soft, soft, 0)) * shade + np.random.default_rng(3).normal(0, grain, (H, W, 1))
    return ph * (1 - mk[..., None]) + wa * mk[..., None], mk

def quad_of(img, seed, box):
    """the four corners of the blank white card around seed (x, y), looked for only inside box (x0, y0, x1, y1)"""
    g = img.mean(2); sat = img.max(2) - img.min(2); x, y = seed
    ref = np.median(g[y - 15:y + 15, x - 15:x + 15])
    m = ((np.abs(g - ref) < 30) & (sat < 28)).astype(np.uint8)
    keep = np.zeros_like(m); keep[box[1]:box[3], box[0]:box[2]] = 1; m = m * keep
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    lab, _ = ndimage.label(m); m = ndimage.binary_fill_holes(lab == lab[y, x]).astype(np.uint8)
    c = max(cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea)
    hull = cv2.convexHull(c)
    for eps in np.linspace(.005, .1, 80):
        ap = cv2.approxPolyDP(hull, eps * cv2.arcLength(hull, True), True)
        if len(ap) == 4: break
    p = ap.reshape(-1, 2).astype(np.float32); s = p.sum(1); d = p[:, 0] - p[:, 1]
    return np.float32([p[s.argmin()], p[d.argmax()], p[s.argmax()], p[d.argmin()]])

def side(q):
    return ((np.linalg.norm(q[1] - q[0]) + np.linalg.norm(q[2] - q[3])) / 2, (np.linalg.norm(q[3] - q[0]) + np.linalg.norm(q[2] - q[1])) / 2)

def grow(q, px):
    c = q.mean(0); d = q - c; return q + d / np.linalg.norm(d, axis=1, keepdims=True) * px * 1.41

def save(arr, name, widths):
    im = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)); done = []
    for wd in widths:
        w = min(wd, im.width)
        if w in done: continue
        im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(A + f'{name}-{w}.webp', quality=86, method=6); done.append(w)
    return done

# the desk: two blank cards (quads measured for tools/shelf_mockups.py on the 2048 px blank)
DESK = load(R + 'drafts/mockups/shelves/blank-pc.webp')
BQ = np.float32([(252, 547), (1224, 369), (1334, 1047), (362, 1225)]); FQ = np.float32([(825, 730), (1807, 891), (1704, 1581), (722, 1420)])

def rot_quad(q, n):
    """the quad in the photo turned a quarter clockwise (n = the photo's side), corners back in TL, TR, BR, BL order"""
    p = np.float32([(n - 1 - y, x) for x, y in q]); return np.roll(p, 1, axis=0)

def desk(pid, te, ta, upright):
    ph, bq, fq = DESK, BQ, FQ
    if upright: ph = np.ascontiguousarray(np.rot90(DESK, -1)); bq, fq = rot_quad(BQ, 2048), rot_quad(FQ, 2048)
    bw, bh = side(bq); bk = back(te, ta)
    if upright: bk = np.ascontiguousarray(np.rot90(bk, -1))          # a landscape back under an upright front
    out, _ = put(ph.copy(), ph, bk, bq)
    H, W = ph.shape[:2]; sh = np.zeros((H, W), np.uint8); off = [10, 6] if upright else [-6, 10]
    cv2.fillPoly(sh, [np.int32(fq + off)], 255); sh = ndimage.gaussian_filter(sh.astype(np.float32) / 255, 10)
    fm = np.zeros((H, W), np.uint8); cv2.fillPoly(fm, [np.int32(fq)], 255)
    out = out * (1 - .22 * sh * (fm == 0))[..., None]
    fw, fh = side(fq); out, _ = put(out, ph, front(pid, fw / fh), fq)
    return out

HANDS = {'pc-desk': None, 'pcp-table': None}
def held(pid, upright):
    key = 'pcp-table' if upright else 'pc-desk'
    ph = load(A + key + '.webp'); H, W = ph.shape[:2]
    if key == 'pc-desk': HANDS[key] = grow(np.float32([(478, 382), (1088, 380), (1090, 770), (475, 770)]), 1.5)   # measured by eye: the envelope behind joins the card's white
    if key == 'pcp-table': HANDS[key] = grow(np.float32([(492, 186), (1041, 183), (1039, 943), (497, 942)]), 1.5)   # a thumb hides the bottom-left corner
    if HANDS[key] is None:
        x, y, w, h = {'pc-desk': (.3112, .3247, .3978, .3472), 'pcp-table': (.321, .1597, .3561, .6571)}[key]   # as in postcards.js MK
        box = (int((x - .02) * W), int((y - .02) * H), int((x + w + .02) * W), int((y + h + .02) * H))
        HANDS[key] = grow(quad_of(ph, (int((x + w / 2) * W), int((y + h / 2) * H)), box), 1.5); print(key, HANDS[key].round().tolist())
    q = HANDS[key]; w, h = side(q)
    out, _ = put(ph.copy(), ph, front(pid, w / h), q)
    top = np.asarray(Image.open(A + key + '-top.webp').convert('RGBA')).astype(np.float32); al = top[..., 3:] / 255
    return out * (1 - al) + top[..., :3] * al

if __name__ == '__main__':
    want = set(sys.argv[1:])
    dims = {k: v for k, v in [(m[0], (int(m[1]), int(m[2]))) for m in re.findall(r'"([a-z]+)": \[(\d+), (\d+)\]', open(A + 'js/art.js').read())]}
    for pid, te, ta in cards():
        if want and pid not in want: continue
        upright = dims[pid][0] / dims[pid][1] < .95
        save(back(te, ta), f'pcb-{pid}', [1200])
        a = save(desk(pid, te, ta, upright), f'pcd-{pid}', [1200, 600])
        b = save(held(pid, upright), f'pch-{pid}', [1200])
        print(pid, 'upright' if upright else 'landscape', a, b)
