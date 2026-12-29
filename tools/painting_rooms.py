#!/usr/bin/env python3
"""The paintings framed in real rooms: every painting fills its frame to the wood, in its own shape (no mat, no white border).

  python3 tools/painting_rooms.py [id ...]   -> web/assets/pf-<id>-wall.webp and pf-<id>-shelf.webp
  python3 tools/painting_rooms.py gallery    -> web/assets/pw-gallery{,-m}.webp and drafts/ref-home/_src/painting_wall.json

The blanks (drafts/mockups/paintings/*.jpg, made in Canva, holder pages 63-64 of DAHWgLZfDEc) hold a flat grey sheet that fills
the frame. The four corners of the sheet are read off the photo; the photo is drawn in or out a little across the frame's own
columns until the opening has the painting's shape, so the painting is not cropped; it is lit by the sheet's own light.
"""
import cv2, json, os, sys, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from paintings_fill import fill, IDS
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
A = R + 'web/assets/'; B = R + 'drafts/mockups/paintings/'
# painting -> (hung, standing)
ROOM = {
  'hero': ('sofa', 'ledge'), 'dovegirl': ('kitchen', 'sideboard'), 'boattop': ('kitchen', 'ledge'), 'house': ('kitchen', 'sideboard'),
  'blueflowers': ('sofa', 'sideboard'), 'pcartgirl': ('kitchen', 'sideboard'), 'waves': ('sofa', 'ledge'), 'pflower': ('sofa', 'ledge'), 'hymn': ('kitchen', 'sideboard'), 'thoub': ('armchair', 'chair'),
  'sparklers': ('armchair', 'chair'), 'guitar': ('bedside', 'studio'), 'pmoon': ('bedside', 'studio'), 'alley': ('bedside', 'studio'), 'seafish': ('armchair', 'chair'),
  'pelephant': ('armchair', 'chair'), 'deirbalah': ('armchair', 'studio'), 'pmoonsleep': ('bedside', 'studio'),
  'psea': ('hall', 'shelf'), 'hill': ('kitchen', 'ledge'), 'bikeride': ('hall', 'shelf'), 'snowglobe': ('hall', 'shelf'),
}
GALLERY = ['sparklers', 'hero', 'seafish']     # left to right
LIM = .84                                      # the photo is drawn in / out by 16% at most; a sliver of the painting goes after that

# cut from the photo's sides so the painting stands larger: left, top, right, bottom
CUT = {'sofa': (.09, .03, .09, .04), 'kitchen': (.09, 0, .06, .04), 'hall': (.12, 0, .08, .16), 'armchair': (0, .03, 0, .15), 'bedside': (.05, 0, .05, .14),
       'chair': (.1, .03, .1, .12), 'studio': (.02, .1, .04, .1), 'shelf': (0, .06, .0, .06), 'ledge': (.05, .1, .02, .0), 'sideboard': (.05, .1, .0, .04)}

def load(p): return np.asarray(Image.open(p).convert('RGB')).astype(np.float32)

def quads(im, n=1, sat_=16, low=150):
    """the corners (TL, TR, BR, BL) of the n biggest grey sheets, a line fitted to each side"""
    g = im.mean(2); sat = im.max(2) - im.min(2)
    m = cv2.morphologyEx(((sat < sat_) & (g > low)).astype(np.uint8), cv2.MORPH_OPEN, np.ones((9, 9), np.uint8))
    N, lab, st, _ = cv2.connectedComponentsWithStats(m); out = []
    for j in np.argsort(-st[1:, 4])[:n] + 1:
        c = max(cv2.findContours((lab == j).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea)
        c = cv2.convexHull(c)[:, 0].astype(np.float32); c = np.float32(cv2.approxPolyDP(c, 1, True)).reshape(-1, 2)
        x, y, w, h = st[j][:4]; L = []
        for side in range(4):          # top, right, bottom, left: the sheet's edge looked at from inside, along the middle of each side
            P = []
            for t in np.linspace(.06, .94, 80):
                if side in (0, 2):
                    cx = int(x + w * t); col = lab[:, cx] == j; ys = np.nonzero(col)[0]; P.append((cx, ys[0] - .5 if side == 0 else ys[-1] + .5))
                else:
                    cy = int(y + h * t); row = lab[cy] == j; xs = np.nonzero(row)[0]; P.append((xs[-1] + .5 if side == 1 else xs[0] - .5, cy))
            P = np.float32(P); k = 1 if side in (0, 2) else 0; o = P[:, 1 - k]
            for _ in range(4): f = np.polyfit(o, P[:, k], 1); r = np.abs(np.polyval(f, o) - P[:, k]); o, P = o[r <= max(1.2, np.median(r) * 2)], P[r <= max(1.2, np.median(r) * 2)]
            L.append(f)
        def meet(h_, v_): yv = (h_[0] * v_[1] + h_[1]) / (1 - h_[0] * v_[0]); return (v_[0] * yv + v_[1], yv)
        out.append(np.float32([meet(L[0], L[3]), meet(L[0], L[1]), meet(L[2], L[1]), meet(L[2], L[3])]))
    return sorted(out, key=lambda q: q[:, 0].mean())

def shape(q):
    d = lambda a, b: np.linalg.norm(q[a] - q[b]); return (d(0, 1) + d(3, 2)) / (d(0, 3) + d(1, 2))

def fitted(im, qs, want):
    """draw the photo in or out across each opening's own columns until it has the wanted shape"""
    H, W = im.shape[:2]; xs = [0.]; xd = [0.]
    for q, a in zip(qs, want):
        k = float(np.clip(a / shape(q), LIM, 1 / LIM)); l, r = q[:, 0].min(), q[:, 0].max()
        xs += [l, r]; xd += [xd[-1] + l - xs[-3]]; xd += [xd[-1] + (r - l) * k]
    xs.append(W); xd.append(xd[-1] + W - xs[-2]); W2 = round(xd[-1])
    mx = np.interp(np.arange(W2) + .5, xd, xs).astype(np.float32) - .5
    out = cv2.remap(im, np.tile(mx, (H, 1)), np.tile(np.arange(H, dtype=np.float32)[:, None], (1, W2)), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    return out, [np.stack([np.interp(q[:, 0], xs, xd), q[:, 1]], 1).astype(np.float32) for q in qs]

def lay(im, q, pid):
    H, W = im.shape[:2]; a = shape(q); art = fill(pid); w, h = art.size
    if w / h > a: n = h * a; art = art.crop((round((w - n) / 2), 0, round((w + n) / 2), h))
    else: n = w / a; art = art.crop((0, round((h - n) / 2), w, round((h + n) / 2)))
    ow = int(np.linalg.norm(q[1] - q[0]) * 2); art = art.resize((ow, round(ow / a)), Image.LANCZOS); art = np.asarray(art).astype(np.float32); h, w = art.shape[:2]
    c = q.mean(0); q2 = q + np.sign(q - c) * 1.4
    wa = cv2.warpPerspective(art, cv2.getPerspectiveTransform(np.float32([[0, 0], [w, 0], [w, h], [0, h]]), q2), (W, H), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_REPLICATE)
    m = np.zeros((H * 4, W * 4), np.uint8); cv2.fillPoly(m, [np.int32(q2 * 4)], 255); m = cv2.resize(m, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    ins = cv2.erode((m > .99).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    g = im.mean(2); mid = np.median(g[ins]); lt = np.where(ins, g / mid, 1); ref = np.median(im[ins], 0); tint = ref / ref.mean()
    lt = cv2.GaussianBlur(lt, (0, 0), 5); lt = np.clip(lt, .72, 1.2)
    lvl = np.clip(mid / 214, .84, 1.0)            # the room's own brightness, never enough to grey the painting
    out = wa * lt[..., None] * lvl * (1 + (tint - 1) * .5)
    # the wood's shade falls on the painting's edge, and a breath of light lies on the glass
    M = cv2.getPerspectiveTransform(q2, np.float32([[0, 0], [1, 0], [1, 1], [0, 1]])); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); z = M[2, 0] * xx + M[2, 1] * yy + M[2, 2]
    u = (M[0, 0] * xx + M[0, 1] * yy + M[0, 2]) / z; v = (M[1, 0] * xx + M[1, 1] * yy + M[1, 2]) / z; pw, ph = np.ptp(q[:, 0]), np.ptp(q[:, 1])
    out *= (1 - .30 * np.exp(-np.clip(v, 0, 1) * ph / 5) - .16 * np.exp(-np.clip(u, 0, 1) * pw / 4) - .10 * np.exp(-np.clip(1 - u, 0, 1) * pw / 4))[..., None]
    gl = np.clip(1 - np.abs(u + v * .5 - .3) / .22, 0, 1) ** 2 * 9; out += (255 - out) / 255 * gl[..., None]
    out = cv2.GaussianBlur(out, (0, 0), .5) + np.random.default_rng(4).normal(0, 1.4, (H, W, 1))
    return im * (1 - m[..., None]) + out * m[..., None]

def save(im, name, width, q=82):
    i = Image.fromarray(im.clip(0, 255).astype('uint8')); 
    if i.width > width: i = i.resize((width, round(i.height * width / i.width)), Image.LANCZOS)
    i.save(A + name + '.webp', quality=q, method=6); return i.size

if __name__ == '__main__':
    args = sys.argv[1:]; blanks = {}
    for pid in [a for a in args if a != 'gallery'] or ([] if args else IDS):
        for room, where in zip(ROOM[pid], ('wall', 'shelf')):
            if room not in blanks: im = load(B + room + '.jpg'); blanks[room] = (im, quads(im, 1, *{'bedside': (80, 150), 'chair': (12, 170)}.get(room, ())))
            im, qs = blanks[room]; w, h = fill(pid).size; k = w / h / shape(qs[0])
            im, qs = fitted(im, qs, [w / h]); out = lay(im, qs[0], pid); H, W = out.shape[:2]; l, t, r, b = CUT[room]; out = out[round(H * t):round(H * (1 - b)), round(W * l):round(W * (1 - r))]
            print(pid, room, round(k, 3), save(out, f'pf-{pid}-{where}', 1200 if w > h else 1000))
    if not args or 'gallery' in args:
        im = load(B + 'gallery.jpg'); qs = quads(im, 3); im, qs = fitted(im, qs, [fill(p).size[0] / fill(p).size[1] for p in GALLERY])
        for q, p in zip(qs, GALLERY): im = lay(im, q, p)
        H, W = im.shape[:2]; box = lambda q, x0, y0, w, h: {'x': round(float((q[:, 0].min() - x0) / w * 100), 1), 'y': round(float((q[:, 1].min() - y0) / h * 100), 1), 'w': round(float(np.ptp(q[:, 0]) / w * 100), 1), 'h': round(float(np.ptp(q[:, 1]) / h * 100), 1)}
        y0, y1 = round(H * .06), round(H * .99); print('gallery', save(im[y0:y1], 'pw-gallery', 2000, 84), save(im[y0:y1], 'pw-gallery-m', 1080, 80))
        json.dump({'w': W, 'h': y1 - y0, 'spots': [{'id': p, **box(q, 0, y0, W, y1 - y0)} for p, q in zip(GALLERY, qs)]}, open(R + 'drafts/ref-home/_src/painting_wall.json', 'w'))
