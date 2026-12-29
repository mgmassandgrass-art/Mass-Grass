#!/usr/bin/env python3
"""One clean print master per painting, from the owner's own scans (Drive). The scans and the masters stay OUT of this public
repository: they are the products.

  python3 -I tools/sale/masters.py SRC_DIR OUT_DIR [id ...]   -> OUT_DIR/<id>.png   (sRGB, trimmed to the painted edge)

SRC: id -> (file in SRC_DIR, inset left, top, right, bottom as parts, enlarged copy or None). A small scan is enlarged with
Canva's upscaler and laid half and half over a plain enlargement, so the enlarger's own invented strokes stay faint.
"""
import os, sys
from PIL import Image, ImageOps
E = (.006,) * 4
SRC = {
  'pcartgirl': ('9929.png', (0,) * 4, None), 'psea': ('9916.jpg', (.008, .008, .02, .008), None), 'pmoon': ('9917.jpg', (.012, .01, .012, .01), None),
  'pmoonsleep': ('9918.jpg', (.012, .01, .012, .01), None), 'pelephant': ('9919.jpg', E, None), 'bikeride': ('9920.jpg', E, None),
  'waves': ('9921.jpg', (.01, .012, .01, .012), None), 'dovegirl': ('9922.jpg', (.008,) * 4, None), 'blueflowers': ('9923.jpg', (.012,) * 4, None),
  'boattop': ('9927.png', (.004,) * 4, None), 'pflower': ('9928.png', (.004,) * 4, None), 'snowglobe': ('9906.png', (0,) * 4, None),
  'hero': ('pim/i-000.jpg', (.004,) * 4, 'up/u4.jpg'), 'hill': ('pim/i-003.jpg', (.004,) * 4, None), 'house': ('pim/i-017.jpg', (.004,) * 4, None),
  'sparklers': ('up/sparklers.jpg', (.006,) * 4, 'up/u3.jpg'), 'seafish': ('pim/i-024.jpg', (.004,) * 4, None), 'alley': ('pim/i-028.jpg', (.004,) * 4, None),
  'guitar': ('up/guitar.jpg', (.006,) * 4, 'up/u1.jpg'), 'deirbalah': ('up/deirbalah.png', (.012,) * 4, 'up/u0.jpg'), 'fishes': ('up/fishes.jpg', (.006,) * 4, 'up/u2.jpg'),
  'thoub': ('pim/i-031.jpg', (0,) * 4, None), 'hymn': ('9912.png', (.003,) * 4, None),
  'xmas': ('9915.jpg', (0,) * 4, None), 'jug': ('9908.png', (0,) * 4, None), 'kaakcart': ('src/kaakcart.jpg', (0,) * 4, None),
  'lemons': ('src/lemons.jpg', (0,) * 4, None), 'oldhouses': ('src/oldhouses.jpg', (0,) * 4, None), 'lemontruck': ('src/lemontruck.jpg', (0,) * 4, None),
}
PAD = {'thoub': (.03, .12, .03, .12), 'hymn': (0, 0, .055, 0)}
def master(src, i):
    f, (l, t, r, b), up = SRC[i]
    im = ImageOps.exif_transpose(Image.open(os.path.join(src, f))).convert('RGB')
    if up:
        u = Image.open(os.path.join(src, up)).convert('RGB'); k = min(1, 3600 / max(u.size)); u = u.resize((round(u.width * k), round(u.height * k)), Image.LANCZOS)
        im = Image.blend(im.resize(u.size, Image.LANCZOS), u, .55)
    W, H = im.size
    if i in PAD:                                     # a cut-out that touches the sheet's edge gets its own white paper round it
        l, t, r, b = PAD[i]; out = Image.new('RGB', (round(W * (1 + l + r)), round(H * (1 + t + b))), 'white'); out.paste(im, (round(W * l), round(H * t))); return out
    return im.crop((round(W * l), round(H * t), round(W * (1 - r)), round(H * (1 - b))))
if __name__ == '__main__':
    src, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True)
    for i in sys.argv[3:] or SRC:
        im = master(src, i); im.save(os.path.join(out, i + '.png'), compress_level=2); print(i, im.size)
