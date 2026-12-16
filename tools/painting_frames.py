#!/usr/bin/env python3
"""Framed mockups of Farah's paintings: each painting matted inside the blank frame of a real room photograph.

  python3 tools/painting_frames.py              # every painting
  python3 tools/painting_frames.py hero alley   # some
  python3 tools/painting_frames.py --quads      # only print / draw the detected frame openings (check)

The rooms are the Canva blanks already on the site (web/assets/wall-l, wall-p, mk-bench, mk-bed, mk-desk, held-4x5,
held-1x1). The frame's white opening is found on the photo itself (four corners, so a slight perspective is kept); the
painting is never cropped or stretched: it sits whole in a mat window cut to its own shape (equal margins, a touch more at
the bottom, a bevelled edge), lit by the blank's own light, with a little grain. Outputs:
  web/assets/pf-<id>-<room>-<width>.webp: 1200 (or the photo's own width when smaller) and 600 for the first room
and docs/shop-v2/painting-frames.json (which rooms each painting got; catalog.js lists the same files).
"""
import cv2, numpy as np, os, sys, json
from PIL import Image
from scipy import ndimage
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
A = R + 'web/assets/'
# rooms: name -> seed box (x, y, w, h as fractions, from mock.js ROOM) and a label
ROOMS = {
  'wall-l':   ((.2553, .1775, .5031, .4608), 'landscape'),
  'mk-bench': ((.2139, .2194, .4404, .4154), 'landscape'),
  'mk-bed':   ((.3091, .1374, .3809, .3086), 'landscape'),
  'wall-p':   ((.2993, .1492, .4118, .4399), 'portrait'),
  'mk-desk':  ((.2988, .207, .4131, .4641), 'portrait'),
  'held-4x5': ((.3079, .0845, .3861, .3896), 'portrait'),
  'held-1x1': ((.2676, .1311, .438, .3519), 'square'),
}
# hand-free rooms first; the held ones only where nothing else fits the painting's shape
PREF = ['wall-l', 'mk-desk', 'mk-bench', 'wall-p', 'mk-bed', 'held-1x1', 'held-4x5']   # sharpest photos first (wall-p is 680 px)

def load(p): return np.asarray(Image.open(p).convert('RGB')).astype(np.float32)

def opening(name):
    """the four corners (TL, TR, BR, BL) of the blank's white opening, found near the seed box"""
    im = load(A + name + '.webp'); H, W = im.shape[:2]; (x, y, w, h), _ = ROOMS[name]
    x0, y0, x1, y1 = int((x - .05) * W), int((y - .05) * H), int((x + w + .05) * W), int((y + h + .05) * H)
    sub = im[y0:y1, x0:x1]; g = sub.mean(2); sat = sub.max(2) - sub.min(2)
    cx, cy = int(w * W / 2 + .05 * W), int(h * H / 2 + .05 * H)
    ref = np.median(g[cy - 20:cy + 20, cx - 20:cx + 20])
    m = ((np.abs(g - ref) < 26) & (sat < 22)).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    lab, n = ndimage.label(m); m = (lab == lab[cy, cx]).astype(np.uint8)
    m = ndimage.binary_fill_holes(m).astype(np.uint8)
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); c = max(cs, key=cv2.contourArea)
    hull = cv2.convexHull(c)
    for eps in np.linspace(.005, .08, 60):
        ap = cv2.approxPolyDP(hull, eps * cv2.arcLength(hull, True), True)
        if len(ap) == 4: break
    p = ap.reshape(-1, 2).astype(np.float32) + [x0, y0]
    s = p.sum(1); d = p[:, 0] - p[:, 1]
    return np.float32([p[s.argmin()], p[d.argmax()], p[s.argmax()], p[d.argmin()]]), im

def trim(img, t=236):
    """only the scan's plain white margin goes (rows / columns that are paper all the way across); the painting stays whole"""
    g = img.mean(2); r = np.nonzero(np.percentile(g, 5, axis=1) < t)[0]; c = np.nonzero(np.percentile(g, 5, axis=0) < t)[0]
    return img[r[0]:r[-1] + 1, c[0]:c[-1] + 1] if len(r) and len(c) else img

def side(q):
    w = (np.linalg.norm(q[1] - q[0]) + np.linalg.norm(q[2] - q[3])) / 2
    h = (np.linalg.norm(q[3] - q[0]) + np.linalg.norm(q[2] - q[1])) / 2
    return w, h

def rooms_for(a):
    """rooms whose opening is close to the painting's shape (log ratio), hand-free first"""
    out = []
    for r in PREF:
        q = QUADS[r]; w, h = side(q); out.append((abs(np.log((w / h) / a)), PREF.index(r), r))
    out.sort(); best = out[0][0]
    ok = [r for d, i, r in out if d <= best + .25 or d <= .36]   # the mat takes up a small difference
    return sorted(ok, key=PREF.index)[:2]

def frame(pid, room):
    q, im = QUADS[room], ROOMIMG[room]; H, W = im.shape[:2]
    art = trim(load(A + pid + '.webp')); ah, aw = art.shape[:2]; a = aw / ah
    ow, oh = side(q); S = 3.0                          # work in a rectified opening 3x the photo's pixels
    RW, RH = int(ow * S), int(oh * S)
    g = .12 * min(RW, RH)                              # mat margin
    bw, bh = RW - 2 * g, RH - 2 * g - .02 * RH
    if a > bw / bh: w = bw; h = w / a
    else: h = bh; w = h * a
    ax, ay = (RW - w) / 2, (RH - h) / 2 - .012 * RH     # a touch more mat at the bottom
    # the rectified sheet: mat (white, multiplied later by the blank's light), bevel, the painting whole
    sheet = np.full((RH, RW, 3), 247, np.float32)
    bv = max(2, int(.0045 * min(RW, RH)))
    x0, y0, x1, y1 = int(round(ax)), int(round(ay)), int(round(ax + w)), int(round(ay + h))
    sheet[y0 - bv:y1 + bv, x0 - bv:x1 + bv] = 252                    # the bevel: the mat's cut edge, a little brighter
    sheet[y0 - bv:y0 - bv + 1, x0 - bv:x1 + bv] = 228; sheet[y0 - bv:y1 + bv, x0 - bv:x0 - bv + 1] = 232
    sheet[y1 + bv - 1:y1 + bv, x0 - bv:x1 + bv] = 240; sheet[y0 - bv:y1 + bv, x1 + bv - 1:x1 + bv] = 240
    sheet[y0:y1, x0:x1] = cv2.resize(art, (x1 - x0, y1 - y0), interpolation=cv2.INTER_AREA if aw > (x1 - x0) else cv2.INTER_LANCZOS4)
    # the frame's shadow falls on the mat and the painting's top edge
    yy = np.arange(RH, dtype=np.float32)[:, None]; xx = np.arange(RW, dtype=np.float32)[None, :]
    sh = 1 - .10 * np.exp(-yy / (.035 * RH)) - .05 * np.exp(-xx / (.03 * RW)) - .04 * np.exp(-(RW - xx) / (.03 * RW))
    ins = np.zeros((RH, RW), np.float32); ins[y0:y1, x0:x1] = 1
    sh = sh - .06 * ins * np.exp(-(yy - y0).clip(0) / (.006 * RH))  # the bevel's own small shadow on the painting
    sheet = sheet * sh[..., None]
    M = cv2.getPerspectiveTransform(np.float32([[0, 0], [RW, 0], [RW, RH], [0, RH]]), q)
    wa = cv2.warpPerspective(sheet, M, (W, H), flags=cv2.INTER_AREA)
    mk = np.zeros((H * 4, W * 4), np.uint8); cv2.fillPoly(mk, [np.int32(q * 4)], 255)
    mk = cv2.resize(mk, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    # light: the blank's own (smoothed, so the paper grain of the blank does not print over the painting)
    L = im.max(2); insd = mk > .99
    ill = ndimage.gaussian_filter(ndimage.grey_closing(L, size=(9, 9)), 6)
    light = np.clip(ill / np.percentile(ill[insd], 99.5), .55, 1.02)
    wa = wa * light[..., None] * (np.percentile(im[insd].mean(1), 99) / 247)
    wa = ndimage.gaussian_filter(wa, (.45, .45, 0)) + np.random.default_rng(5).normal(0, 1.6, (H, W, 1))
    out = im * (1 - mk[..., None]) + wa * mk[..., None]
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))

def save(img, name, widths):
    """named by the real width (never upscaled): name-<w>.webp; returns the widths written"""
    done = []
    for wd in widths:
        w = min(wd, img.width)
        if w in done: continue
        h = round(img.height * w / img.width); img.resize((w, h), Image.LANCZOS).save(A + f'{name}-{w}.webp', quality=86, method=6); done.append(w)
    return done

QUADS, ROOMIMG = {}, {}
for r in ROOMS: QUADS[r], ROOMIMG[r] = opening(r)
if __name__ == '__main__':
    args = sys.argv[1:]
    if '--quads' in args:
        out = R + 'docs/shop-v2/shots/'; os.makedirs(out, exist_ok=True)
        for r in ROOMS:
            im = ROOMIMG[r].astype(np.uint8).copy(); cv2.polylines(im, [np.int32(QUADS[r])], True, (255, 0, 0), 2)
            Image.fromarray(im).save(f'/tmp/q-{r}.png'); w, h = side(QUADS[r]); print(r, QUADS[r].round(1).tolist(), round(w / h, 3))
        sys.exit()
    dims = json.loads(open(A + 'js/art.js').read().split('=', 1)[1].rstrip().rstrip(';'))
    ids = args or list(dims)
    plan = {}
    for pid in ids:
        a = dims[pid][0] / dims[pid][1]; rs = rooms_for(a); plan[pid] = rs
        plan[pid] = [[r, save(frame(pid, r), f'pf-{pid}-{r}', [1200, 600] if i == 0 else [1200])] for i, r in enumerate(rs)]
        print(pid, plan[pid])
    os.makedirs(R + 'docs/shop-v2', exist_ok=True)
    old = {}
    try: old = json.load(open(R + 'docs/shop-v2/painting-frames.json'))
    except Exception: pass
    old.update(plan); json.dump(old, open(R + 'docs/shop-v2/painting-frames.json', 'w'), indent=0)
