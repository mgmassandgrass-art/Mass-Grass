#!/usr/bin/env python3
"""Image audit of the shop: every product image the catalog and the pages point at.

  python3 tools/qa/image_audit.py                       # report to docs/shop-v2/image-audit.md
  python3 tools/qa/image_audit.py --sheets              # also contact sheets docs/shop-v2/shots/images-<collection>.png
  python3 tools/qa/image_audit.py --calibrate F1 F2 ... # print the watermark score of some files

Checks, per image: the file exists; width x height; bytes; format; alpha (stickers must have it); a watermark score
(a tiled mark repeats: the high-passed picture correlates with itself at a fixed offset, painted art does not);
for die-cut stickers: the edge of the file must be transparent (no square halo / solid background), the soft edge
pixels must not be dark or coloured (fringe), the cut-out must not be a rectangle; and how the picture fits a square
cell (padding with contain / loss with cover). Also lists every assets/*.webp named in web/*.html and web/assets/js/*.js
that does not exist.
"""
import os, re, sys, json, glob
import numpy as np
from PIL import Image, ImageDraw, ImageFont
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))) + '/'
W = R + 'web/'; A = W + 'assets/'
WM_FLAG = 1.75         # watermark score above this is flagged on flat art (see wm_score)
FLAT = {'main', 'thumb', 'art', 'front', 'cover', 'img'}

def wm_score(path):
    """a tiled watermark is rows of light, thin letters at one slant: light strokes (white top-hat of the darkest channel),
    projected along every slant; the row profile at the watermark's slant swings far more than at any other.
    Score = strongest slant / median slant. Calibrated on the old watermarked copies (1.9-2.7) against clean scans (1.2-1.6).
    Only meaningful on flat art: photographs with straight edges (desks, cards, ruled backs) score high by themselves."""
    import cv2
    im = Image.open(path).convert('RGB'); im.thumbnail((600, 600)); a = np.asarray(im).astype(np.float32)
    th = cv2.morphologyEx(a.min(2), cv2.MORPH_TOPHAT, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    th = (th > 12).astype(np.float32); h, w = th.shape; vals = []
    for ang in range(-78, 79, 2):
        if abs(ang) <= 10: continue
        M = cv2.getRotationMatrix2D((w / 2, h / 2), ang, 1); r = cv2.warpAffine(th, M, (w, h)); m = cv2.warpAffine(np.ones_like(th), M, (w, h))
        ok = m.sum(1) > w * .4; pr = (r.sum(1) / (m.sum(1) + 1e-6))[ok]
        if len(pr) > 40: pr = pr - cv2.GaussianBlur(pr.reshape(-1, 1), (1, 0), 15).ravel()
        vals.append(pr.std())
    v = np.array(vals); return float(v.max() / (np.median(v) + 1e-9))

def info(rel):
    p = W + rel
    if not os.path.exists(p): return {'src': rel, 'exists': False}
    im = Image.open(p); a = None
    if im.mode in ('RGBA', 'LA') or 'transparency' in im.info:
        a = np.asarray(im.convert('RGBA'))[..., 3]
    return {'src': rel, 'exists': True, 'w': im.width, 'h': im.height, 'kb': round(os.path.getsize(p) / 1024), 'fmt': im.format,
            'alpha': a is not None and bool((a < 250).any()), '_a': a}

def sticker_checks(rel, r):
    """die-cut: transparent all round, no square halo, clean edge"""
    out = []
    a = r.get('_a')
    if a is None or not r['alpha']: return ['no alpha: a solid background (needs a cut-out)']
    rgb = np.asarray(Image.open(W + rel).convert('RGB')).astype(np.float32)
    edge = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]])
    if (edge > 20).mean() > .02: out.append(f'{(edge > 20).mean():.0%} of the file edge is opaque (square halo / cut-off)')
    corners = [a[:8, :8], a[:8, -8:], a[-8:, :8], a[-8:, -8:]]
    if any(c.mean() > 60 for c in corners): out.append('a corner is opaque')
    fill = (a > 128).mean()
    ys, xs = np.nonzero(a > 128)
    if len(ys) and (a[ys.min():ys.max() + 1, xs.min():xs.max() + 1] > 128).mean() > .97: out.append('note: rectangular outline (check it is meant, e.g. a stamp-shaped sticker)')
    soft = (a > 10) & (a < 245)
    if soft.any():
        c = rgb[soft]; lum = c.mean(1); sat = c.max(1) - c.min(1)
        if np.median(lum) < 170: out.append(f'dark fringe on the soft edge (median {np.median(lum):.0f})')
        if np.median(sat) > 45: out.append(f'coloured fringe on the soft edge (median saturation {np.median(sat):.0f})')
    # the sticker's own outer band (the white border a die-cut sticker has)
    from scipy import ndimage
    solid = a > 128; band = solid & ~ndimage.binary_erosion(solid, iterations=4)
    if band.any() and rgb[band].mean() < 200: out.append('no white sticker border at the cut line')
    r['fill'] = round(float(fill), 2)
    return out

def square_fit(r):
    if not r.get('exists'): return ''
    q = r['w'] / r['h']; loss = 1 - min(q, 1 / q)
    return f'{q:.2f}: contain pads {loss:.0%}, cover loses {loss:.0%}'

def catalog():
    """(collection, kind, id, role, src) for every product image"""
    s = open(A + 'js/catalog.js', encoding='utf8').read()
    rows = []
    for kind, pid, te, ta, shape in re.findall(r"\['(painting|postcard|sticker)', '([^']+)', '([^']+)', '([^']+)'(?:, '([a-z]+)')?\]", s):
        rows.append((kind, kind, pid, 'main', f'assets/{pid}.webp', shape))
        if kind == 'painting': rows.append((kind, kind, pid, 'thumb', f'assets/t-{pid}.webp', ''))
    img = re.search(r'window.MG_IMG = (\{.*?\n\});\n', s, re.S)
    if img:
        data = json.loads(img.group(1))
        for kind, items in data.items():
            if kind.startswith('_'): continue
            for pid, f in items.items():
                for g in f.get('gallery', []): rows.append((kind, kind, pid, g.get('role', 'gallery'), g['src'], ''))
                if f.get('back'): rows.append((kind, kind, pid, 'back', f['back'], ''))
    for cal in ('calendar', 'palestine', 'gaza'):
        b = re.search(r'\n  ' + cal + r': \{(.*?)\n  \}', s, re.S)
        if not b: continue
        body = b.group(1); cid = re.search(r"id: '([^']+)'", body).group(1)
        for k in ('cover', 'img', 'mock'):
            v = re.search(k + r": '([^']+)'", body)
            if v: rows.append(('calendar', 'calendar', cid, k, v.group(1), ''))
        g = re.search(r"gallery: \[([^\]]*)\]", body)
        if g:
            for v in re.findall(r"'([^']+)'", g.group(1)): rows.append(('calendar', 'calendar', cid, 'gallery', v, ''))
    st = A + 'stamp-gaza-front.webp'
    for f in ('stamp-gaza.webp', 'stamp-gaza-front.webp', 'stamp-gaza-detail.webp'):
        if os.path.exists(A + f): rows.append(('stamp', 'stamp', 'stamp-gaza', f.split('.')[0].replace('stamp-gaza', '') or 'old', 'assets/' + f, ''))
    seen, out = set(), []
    for r in rows:
        if (r[2], r[4], r[0]) in seen: continue
        seen.add((r[2], r[4], r[0])); out.append(r)
    return out

def missing_refs():
    names = set()
    for f in glob.glob(W + '*.html') + glob.glob(A + 'js/*.js'):
        for m in re.findall(r"assets/([A-Za-z0-9_\-]+\.(?:webp|png|jpg|svg))", open(f, encoding='utf8', errors='ignore').read()):
            names.add(m)
    return sorted(n for n in names if not os.path.exists(A + n) and '${' not in n)

def sheets(rows, res):
    out = R + 'docs/shop-v2/shots/'; os.makedirs(out, exist_ok=True)
    try: font = ImageFont.truetype(W + 'fonts/geist-mono-latin-500-normal.woff2', 13)
    except Exception: font = None
    by = {}
    for r in rows: by.setdefault(r[0], []).append(r)
    for col, rs in by.items():
        rs = [r for r in rs if res[r[4]].get('exists') and r[3] != 'thumb']
        sticker = col == 'sticker'
        C = 230; cols = 6 if not sticker else 4
        cell_w = C * (2 if sticker else 1)
        n = len(rs); rows_n = (n + cols - 1) // cols
        S = Image.new('RGB', (cols * cell_w, rows_n * (C + 34)), 'white'); d = ImageDraw.Draw(S)
        for i, r in enumerate(rs):
            im = Image.open(W + r[4]).convert('RGBA'); im.thumbnail((C - 10, C - 10))
            x, y = (i % cols) * cell_w, (i // cols) * (C + 34)
            backs = [(255, 255, 255), (128, 128, 128)] if sticker else [(244, 244, 244)]
            for j, bg in enumerate(backs):
                tile = Image.new('RGBA', (C, C), bg + (255,)); tile.alpha_composite(im, ((C - im.width) // 2, (C - im.height) // 2))
                S.paste(tile.convert('RGB'), (x + j * C, y))
            d.text((x + 4, y + C + 3), f"{r[2]} {r[3]}", fill='black', font=font)
            d.text((x + 4, y + C + 18), f"{res[r[4]]['w']}x{res[r[4]]['h']} {res[r[4]]['kb']}KB", fill=(110, 110, 110), font=font)
        S.save(out + f'images-{col}.png'); print('sheet', out + f'images-{col}.png')

def main():
    if '--calibrate' in sys.argv:
        for f in sys.argv[sys.argv.index('--calibrate') + 1:]: print(f'{wm_score(f):.3f}', f)
        return
    rows = catalog(); res = {}
    for r in rows:
        if r[4] not in res:
            res[r[4]] = info(r[4])
            if res[r[4]].get('exists'): res[r[4]]['wm'] = wm_score(W + r[4])
    L = ['# Image audit (shop v2)', '', f'Made by `python3 tools/qa/image_audit.py`. {len(rows)} product images checked.', '']
    probs = []
    by = {}
    for r in rows: by.setdefault(r[0], []).append(r)
    for col, rs in by.items():
        L += [f'## {col}', '', '| id | role | file | size | KB | fmt | alpha | watermark | square fit | issues |', '|---|---|---|---|---|---|---|---|---|---|']
        for col_, kind, pid, role, src, shape in rs:
            x = res[src]; iss = []
            if not x['exists']: iss.append('MISSING')
            else:
                if role in FLAT and kind != 'calendar' and x['wm'] > WM_FLAG: iss.append(f'possible watermark ({x["wm"]:.2f})')
                if kind == 'sticker' and role == 'main' and shape == 'die': iss += sticker_checks(src, x)
                if role in ('main', 'mock', 'art') and max(x['w'], x['h']) < 600: iss.append('small (< 600 px)')
                if x['kb'] > 600: iss.append('heavy (> 600 KB)')
            if [i for i in iss if not i.startswith('note:')]: probs.append((col, pid, role, src, iss))
            L.append(f"| {pid} | {role}{' (' + shape + ')' if shape else ''} | `{src}` | " + (f"{x['w']}x{x['h']} | {x['kb']} | {x['fmt']} | {'yes' if x['alpha'] else 'no'} | {x['wm']:.2f} | {square_fit(x)} | " if x['exists'] else '- | - | - | - | - | - | ') + ('; '.join(iss) or 'ok') + ' |')
        L.append('')
    mr = missing_refs()
    L += ['## Files named by pages and scripts that do not exist', ''] + ([f'- `assets/{n}`' for n in mr] or ['- none']) + ['']
    L += ['## Summary', '', f'- images checked: {len(res)} ({sum(1 for v in res.values() if v.get("exists"))} found)',
          f'- with issues: {len(probs)}', f'- missing references in pages/scripts: {len(mr)}', '']
    for col, pid, role, src, iss in probs: L.append(f'- {col} `{pid}` {role}: ' + '; '.join(iss))
    os.makedirs(R + 'docs/shop-v2', exist_ok=True)
    open(R + 'docs/shop-v2/image-audit.md', 'w', encoding='utf8').write('\n'.join(L) + '\n')
    print(f'{len(res)} images, {len(probs)} with issues, {len(mr)} missing refs -> docs/shop-v2/image-audit.md')
    if '--sheets' in sys.argv: sheets(rows, res)

if __name__ == '__main__': main()
