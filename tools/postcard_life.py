#!/usr/bin/env python3
"""The postcards in seven real settings (the "in real life" photographs of the postcards page).

  python3 tools/postcard_life.py [scene ...]   -> web/assets/pl-<scene>{,-m}.webp and drafts/ref-home/_src/postcard_life.json

The blanks are photographs of blank cards (made in Canva, holder design pages 61-62), in drafts/mockups/postcards/life/. Each
card's corners are found from its own edges; the painting is printed on it, takes the photo's light and shade, and whatever
stands in front of the card (a clothespin, a magnet, a leaf) stays in front. The json keeps where each card is, in percent.
"""
import cv2, json, os, sys, numpy as np
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
A = R + 'web/assets/'; B = R + 'drafts/mockups/postcards/life/'
WIDE, TALL = 1.634, .8
# scene: crop (x0, y0, width as parts of the photo), shape, warmth of the light on the card, [(painting, a point on its card)]; later cards lie over earlier ones.
# Where a card touches another, or the wall is as white as the card: its four corners by eye (photo at 720 px wide), then fitted
SCENES = {
    'string': ((.02, .12, .95), WIDE, (1.02, .985, .93), [('waves', (.2, .46)), ('hero', (.5, .47)), ('blueflowers', (.8, .46))]),
    'window': ((.13, .30, .87), TALL, (1.03, .985, .93), [('boattop', (.46, .56))]),
    'linen':  ((.08, .13, .84), TALL, (1.02, .99, .94), [('pflower', (.5, .49))]),
    'fridge': ((.02, .02, .98), TALL, (1.01, .99, .95), [('dovegirl', (.48, .31)), ('pcartgirl', (.47, .67))]),
    'shelf':  ((.17, .17, .66), TALL, (1.02, .99, .94), [('house', [(205, 370), (508, 370), (510, 578), (207, 578)])]),
    'night':  ((.17, .17, .83), TALL, (1.0, .87, .70), [('sparklers', (.5, .55))]),
    'table':  ((.03, .085, .96), WIDE, (1.03, .985, .92), [('pcartgirl', [(137, 89), (323, 60), (340, 184), (155, 212)]), ('hero', [(413, 56), (602, 82), (585, 206), (396, 180)]),
               ('dovegirl', (.23, .7)), ('blueflowers', (.79, .7)), ('pcb-hero-1200', [(273, 187), (467, 188), (465, 318), (272, 316)])]),
}

def load(p): return np.asarray(Image.open(p).convert('RGB')).astype(np.float32)

def trim(img, t=236):
    g = img.mean(2); r = np.nonzero(np.percentile(g, 5, axis=1) < t)[0]; c = np.nonzero(np.percentile(g, 5, axis=0) < t)[0]
    return img[r[0]:r[-1] + 1, c[0]:c[-1] + 1] if len(r) and len(c) else img

def quad(ph, pt):
    """the four corners of the white card that holds pt: a line fitted to each of its sides"""
    H, W = ph.shape[:2]; eye = len(pt) == 4
    if eye: q = np.float32(pt) * W / 720; pt = q.mean(0) / (W, H)
    x, y = int(pt[0] * W), int(pt[1] * H)
    ref = np.median(ph[y - 12:y + 12, x - 12:x + 12].reshape(-1, 3), 0)
    m = (np.abs(ph - ref).max(2) < 26).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((9, 9), np.uint8))
    n, lab = cv2.connectedComponents(m); m = (lab == lab[y, x]).astype(np.uint8)
    c = max(cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea)[:, 0].astype(np.float32)
    if eye: return fit(ph, q), m
    box = cv2.boxPoints(cv2.minAreaRect(c)); s = box.sum(1); d = box[:, 1] - box[:, 0]
    q = np.float32([box[s.argmin()], box[d.argmin()], box[s.argmax()], box[d.argmax()]])
    for tol in (14, 6, 3):
        L = []
        for i in range(4):
            a, b = q[i], q[(i + 1) % 4]; u = (b - a) / np.linalg.norm(b - a); nrm = np.array([-u[1], u[0]])
            t = (c - a) @ u; dist = np.abs((c - a) @ nrm); ln = np.linalg.norm(b - a)
            p = c[(dist < tol) & (t > ln * .04) & (t < ln * .96)]
            vx, vy, x0, y0 = cv2.fitLine(p, cv2.DIST_HUBER, 0, .01, .01).ravel(); L.append((np.array([x0, y0]), np.array([vx, vy])))
        new = []
        for i in range(4):
            (p, u), (r, v) = L[i - 1], L[i]; k = np.linalg.solve(np.stack([u, -v], 1), r - p); new.append(p + k[0] * u)
        q = np.float32(new)
    return q, m

def fit(ph, q):
    """move each side to the strongest edge near it, looking square to the side at many places along it"""
    g = cv2.GaussianBlur(ph.mean(2), (0, 0), 1.6); L = []; c = q.mean(0)
    for i in range(4):
        a, b = q[i], q[(i + 1) % 4]; u = (b - a) / np.linalg.norm(b - a); n = np.array([u[1], -u[0]]); n = n if (a - c) @ n > 0 else -n
        P = []; d = np.arange(-13, 13.5, .5)
        for t in np.linspace(.05, .95, 90):
            o = a + (b - a) * t; xy = (o + d[:, None] * n).astype(np.float32); v = cv2.remap(g, xy[None, :, 0], xy[None, :, 1], cv2.INTER_LINEAR)[0]
            e = np.convolve(v, np.r_[np.ones(4), -np.ones(4)][::-1] / 4, 'valid'); k = np.abs(e).argmax()
            if abs(e[k]) > 6: P.append(o + (d[k] + 1.75) * n)
        P = np.float32(P); base = np.median((P - a) @ n); P = P[np.abs((P - a) @ n - base) < 5]
        vx, vy, x0, y0 = cv2.fitLine(P, cv2.DIST_HUBER, 0, .01, .01).ravel(); L.append((np.array([x0, y0]), np.array([vx, vy])))
    out = []
    for i in range(4):
        (p, u), (r, v) = L[i - 1], L[i]; k = np.linalg.solve(np.stack([u, -v], 1), r - p); out.append(p + k[0] * u)
    return np.float32(out)

def printed(key, ratio, w=1500):
    """the postcard as printed: an even paper edge, the painting inside it, never cut by more than a sliver"""
    h = round(w / ratio); e = round(min(w, h) * .036); a = load(A + key + '.webp')
    if key.startswith('pcb-'): return cv2.resize(a, (w, h), interpolation=cv2.INTER_CUBIC)      # the back, as it is printed
    a = trim(a)
    iw, ih = w - 2 * e, h - 2 * e; H, W = a.shape[:2]; r = iw / ih; cut = 1.13
    k = W / H
    if k > r: tw = H * max(r, k / cut); x = round((W - tw) / 2); a = a[:, x:W - x or None]
    else: th = W / min(r, k * cut); y = round((H - th) / 2); a = a[y:H - y or None]
    H, W = a.shape[:2]; f = min(iw / W, ih / H); a = cv2.resize(a, (round(W * f), round(H * f)), interpolation=cv2.INTER_AREA if f < 1 else cv2.INTER_CUBIC)
    out = np.full((h, w, 3), (252, 250, 245), np.float32); y, x = (h - a.shape[0]) // 2, (w - a.shape[1]) // 2
    out[y:y + a.shape[0], x:x + a.shape[1]] = a; return out

def lay(ph, src, key, pt, tint):
    H, W = ph.shape[:2]; q, _ = quad(src, pt); c = q.mean(0); q = q + (q - c) / np.linalg.norm(q - c, axis=1, keepdims=True) * 1.6
    S = lambda i, j: np.linalg.norm(q[i] - q[j]); cw, ch = (S(0, 1) + S(2, 3)) / 2, (S(1, 2) + S(3, 0)) / 2
    a = printed(key, cw / ch); h, w = a.shape[:2]
    f = cw * 2 / w; a = cv2.resize(a, None, fx=f, fy=f, interpolation=cv2.INTER_AREA); h, w = a.shape[:2]
    wa = cv2.warpPerspective(a, cv2.getPerspectiveTransform(np.float32([[0, 0], [w, 0], [w, h], [0, h]]), q), (W, H), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_REPLICATE)
    m = np.zeros((H * 4, W * 4), np.uint8); cv2.fillPoly(m, [np.int32(q * 4)], 255); m = cv2.resize(m, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    ys, xs = np.nonzero(m > .99); ref = np.median(src[ys, xs], 0)
    # in front of the card: coloured or dark things standing on it, not its own soft shade
    sat = src.max(2) - src.min(2) - (ref.max() - ref.min()); drk = ref.mean() - src.mean(2)
    occ = ((np.clip(sat, 0, None) > 24) | (drk > 78)).astype(np.uint8) * (m > .5)
    inner = cv2.erode((m > .99).astype(np.uint8), np.ones((9, 9), np.uint8)); n, lab, st, _ = cv2.connectedComponentsWithStats(occ.astype(np.uint8))
    keep = [i for i in range(1, n) if st[i, 4] > 60 and (inner[lab == i] > 0).sum() > 40]
    occ = cv2.dilate(np.isin(lab, keep).astype(np.uint8), np.ones((3, 3), np.uint8)); occ = cv2.GaussianBlur(occ.astype(np.float32), (0, 0), .8)
    lum = src.mean(2) / np.percentile(src[ys, xs].mean(1), 60); lum = np.where(m > .5, lum, 1); lum = np.clip(cv2.GaussianBlur(lum, (0, 0), .9), .35, 1.06)
    lvl = ref.mean() / 250
    out = wa * lum[..., None] * lvl * np.float32(tint)
    out = cv2.GaussianBlur(out, (0, 0), .45) + np.random.default_rng(3).normal(0, 1.5, (H, W, 1))
    al = (m * (1 - occ))[..., None]
    return ph * (1 - al) + out * al, q

meta = {}; J = R + 'drafts/ref-home/_src/postcard_life.json'
if os.path.exists(J): meta = json.load(open(J))
for n in sys.argv[1:] or SCENES:
    (cx, cy, cwid), ratio, tint, cards = SCENES[n]; src = load(B + n + '.jpg'); src = cv2.resize(src, None, fx=1.5, fy=1.5, interpolation=cv2.INTER_CUBIC).clip(0, 255); ph = src.copy(); H, W = ph.shape[:2]
    x0, y0, w = cx * W, cy * H, cwid * W; h = w / ratio; y0 = min(y0, H - h); spots = []
    for key, pt in cards:
        ph, q = lay(ph, src, key, pt, tint); p = (q - (x0, y0)) / (w, h) * 100
        spots.append({'id': key.split('-')[1] if key.startswith('pcb-') else key, 'x': round(float(p[:, 0].min()), 1), 'y': round(float(p[:, 1].min()), 1), 'w': round(float(np.ptp(p[:, 0])), 1), 'h': round(float(np.ptp(p[:, 1])), 1)})
    im = Image.fromarray(ph.clip(0, 255).astype('uint8')).crop([round(v) for v in (x0, max(y0, 0), x0 + w, max(y0, 0) + h)])
    for suf, big in (('', 1700 if ratio > 1 else 1100), ('-m', 900 if ratio > 1 else 640)):
        im.resize((big, round(big / ratio)), Image.LANCZOS).save(A + f'pl-{n}{suf}.webp', quality=86)
    meta[n] = {'wide': ratio > 1, 'cards': spots}; print(n, im.size, y0 >= 0, spots)
json.dump(meta, open(J, 'w'), indent=1)
