#!/usr/bin/env python3
"""Clean images of the decorative stamp `stamp-gaza` (kind `stamp`), made the way the site's stamp-gaza.webp was made
(docs/design/home-flatlay/prints.py: the picture on warm paper, perforated edge cut out of the alpha), at a larger size.

  python3 tools/stamp_images.py
  -> web/assets/stamp-gaza-front.webp  (900 x 1080, transparent perforations)
     web/assets/stamp-gaza-detail.webp (a corner at full size: perforations and paper)

NOTE: the picture inside (assets/products/postcards/gaza.webp) is one of the eight SAMPLE city watercolours made in Canva in
Sep 2026 (commit 59c00d8), not one of Farah's paintings. Replace SRC with Farah's own stamp artwork before the stamp is sold.
"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageOps
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
SRC = R + 'assets/products/postcards/gaza.webp'
A = R + 'web/assets/'

def paper(w, h, tone=(251, 249, 244)):
    t = Image.open(A + 'paper.webp').convert('RGB')
    t = t.resize((max(w, t.width), max(h, t.height))).crop((0, 0, w, h))
    a = np.asarray(t).astype(float); a = a - a.mean((0, 1)) + np.array(tone)
    return Image.fromarray(np.clip(a, 0, 255).astype('uint8'))

def stamp(width=900, ss=3):
    W, H = width, int(width * 1.2); m = int(width * .075)
    base = paper(W, H)
    art = ImageOps.fit(Image.open(SRC).convert('RGB'), (W - 2 * m, H - 2 * m), Image.LANCZOS, centering=(.62, .5))
    base.paste(art, (m, m))
    # perforations drawn 3x larger and shrunk: smooth round bites, no jagged alpha
    mask = Image.new('L', (W * ss, H * ss), 255); d = ImageDraw.Draw(mask); r = width * .018 * ss; step = r * 3
    for x in np.arange(step / 2, W * ss, step): d.ellipse((x - r, -r, x + r, r), 0); d.ellipse((x - r, H * ss - r, x + r, H * ss + r), 0)
    for y in np.arange(step / 2, H * ss, step): d.ellipse((-r, y - r, r, y + r), 0); d.ellipse((W * ss - r, y - r, W * ss + r, y + r), 0)
    base.putalpha(mask.resize((W, H), Image.LANCZOS)); return base

if __name__ == '__main__':
    s = stamp(); s.save(A + 'stamp-gaza-front.webp', quality=90, method=6)
    s.crop((0, 0, 420, 420)).save(A + 'stamp-gaza-detail.webp', quality=90, method=6)
    print('ok', s.size)
