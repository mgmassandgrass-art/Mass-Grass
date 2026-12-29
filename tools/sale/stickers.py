#!/usr/bin/env python3
"""Print-ready stickers: a transparent PNG with a white edge, cut from the clean masters.

  python3 -I tools/sale/stickers.py SRC_DIR MASTERS_DIR OUT_DIR     -> OUT_DIR/<id>.png (RGBA) and the shop's web/assets/<id>.webp
      for the die-cut ones made here (s-whale, girl-bike, s-truck, s-door, s-gate, s-boat)

The bike stickers of the shop were cut from watermarked copies: their outline is kept (matched to the clean scan), the picture is the scan's.
Farah's own A5 sheet gives the truck, the door and the gate; the boat stamp is her own file. The rest of the die-cut stickers are sold at
the size of her sheet (the shop's file is the original), the round and square ones are cut from the paintings' masters.
"""
import os, re, sys, numpy as np, cv2
from PIL import Image, ImageDraw
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))) + '/'; A = R + 'web/assets/'

def recut(web, master, old):
    """the old sticker's outline laid on the clean scan, the scan's paper turned white"""
    o = Image.open(old).convert('RGBA'); oa = np.asarray(o); m = np.asarray(Image.open(master).convert('RGB'))
    k = 1600 / m.shape[1]; ms = cv2.resize(m, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
    s = cv2.SIFT_create(6000); g = lambda a: cv2.cvtColor(a, cv2.COLOR_RGB2GRAY); base = oa[..., :3].copy(); base[oa[..., 3] < 128] = 255
    ka, da = s.detectAndCompute(g(base), (cv2.erode(oa[..., 3], np.ones((9, 9))) > 200).astype(np.uint8)); kb, db = s.detectAndCompute(g(ms), None)
    M = [a for a, b in cv2.BFMatcher().knnMatch(da, db, k=2) if a.distance < .75 * b.distance]
    H, inl = cv2.estimateAffinePartial2D(np.float32([ka[x.queryIdx].pt for x in M]), np.float32([kb[x.trainIdx].pt for x in M]), ransacReprojThreshold=3); print(web, 'matched', int(inl.sum()), '/', len(M))
    H = np.vstack([H, [0, 0, 1]]); H = np.diag([1 / k, 1 / k, 1]) @ H; h, w = m.shape[:2]
    pad = round(w * .08); T = np.float64([[1, 0, pad], [0, 1, pad], [0, 0, 1]])
    al = cv2.warpAffine(oa[..., 3], (T @ H)[:2], (w + 2 * pad, h + 2 * pad), flags=cv2.INTER_CUBIC); al = cv2.dilate(al, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * round(w * .007) + 1,) * 2)); al = cv2.GaussianBlur(al, (0, 0), 2.2); al = np.clip((al.astype(float) - 96) * 4, 0, 255).astype(np.uint8)
    paper = np.percentile(m.reshape(-1, 3), 80, axis=0); f = np.clip(m / paper * 255 * 1.03, 0, 255)
    lum = f.min(2, keepdims=True); f = f + (255 - f) * np.clip((lum - 228) / 20, 0, 1)                # the paper's grain goes, the paint stays
    out = np.full((h + 2 * pad, w + 2 * pad, 4), 255, np.uint8); out[pad:pad + h, pad:pad + w, :3] = f; out[..., 3] = al
    return Image.fromarray(out)

def box(im): return im.crop(im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox())

def shaped(master, shape, W=1200, fx=.5):
    """round or square-cornered, white edge, cut from a painting's master"""
    im = Image.open(master).convert('RGB'); e = .035
    if shape == 'round':
        n = min(im.size); x, y = (im.width - n) * fx, (im.height - n) / 2; im = im.resize((W, W), Image.LANCZOS, box=(x, y, x + n, y + n))
    else: im.thumbnail((W, W), Image.LANCZOS)
    w, h = im.size; b = round(max(w, h) * e); out = Image.new('RGBA', (w + 2 * b, h + 2 * b), (255, 255, 255, 0)); S = 3
    def mask(ww, hh, r):
        k = Image.new('L', (ww * S, hh * S), 0); d = ImageDraw.Draw(k)
        d.ellipse((0, 0, ww * S - 1, hh * S - 1), fill=255) if shape == 'round' else d.rounded_rectangle((0, 0, ww * S - 1, hh * S - 1), r * S, fill=255)
        return k.resize((ww, hh), Image.LANCZOS)
    r = round(min(w, h) * .05); out.putalpha(mask(w + 2 * b, h + 2 * b, r + b)); al = out.getchannel('A')
    out.paste(im, (b, b), mask(w, h, r)); out.putalpha(al); return out

if __name__ == '__main__':
    src, ms, out = sys.argv[1:4]; os.makedirs(out, exist_ok=True); made = {}
    old = os.path.join(out, '_old'); os.makedirs(old, exist_ok=True)
    for i, m in (('s-whale', 'bikeride'), ('girl-bike', 'pelephant')):
        if not os.path.exists(f'{old}/{i}.png'): Image.open(A + i + '.webp').convert('RGBA').save(f'{old}/{i}.png')
        im = recut(i, f'{ms}/{m}.png', f'{old}/{i}.png'); im = box(im); im.thumbnail((1800, 1800), Image.LANCZOS); made[i] = im
    sh = Image.open(f'{src}/a5/s12.png'); made['s-gate'] = box(sh.crop((0, 0, sh.width, round(sh.height * .47))))
    made['s-truck'] = Image.open(f'{src}/a5/s16.png'); made['s-door'] = Image.open(f'{src}/a5/s20.png'); made['s-boat'] = box(Image.open(f'{src}/src/stamp-boat.png').convert('RGBA'))
    for i, im in made.items():
        im.save(f'{out}/{i}.png', dpi=(300, 300)); k = im.copy(); k.thumbnail((1100, 1100), Image.LANCZOS); k.save(A + i + '.webp', quality=86, method=6); print(i, im.size)
    for i, _, _, s in re.findall(r"\['sticker', '([^']+)', '((?:[^'\\]|\\.)+)', '([^']+)', '([a-z]+)'\]", open(A + 'js/catalog.js', encoding='utf8').read()):
        if i in made: continue
        im = Image.open(A + i + '.webp').convert('RGBA') if s == 'die' else shaped(f'{ms}/{i}.png', s, fx=.2 if i == 'pflower' else .5)
        im.save(f'{out}/{i}.png', dpi=(300, 300), optimize=False); print(i, s, im.size)
