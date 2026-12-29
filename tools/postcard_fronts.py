#!/usr/bin/env python3
"""The front of every postcard: the painting on the whole card, edge to edge, no paper border anywhere.

  python3 tools/postcard_fronts.py [id ...]      -> web/assets/cf-<id>.webp (1500 x 1000 or 1000 x 1500) and cs-<id>.webp (600)

art(id, ratio, W, src) is used by every other tool that shows or prints a card (postcard_cards.py, postcard_life.py, sale/files.py):
the painting is cut to the card's shape round FOCUS (the point kept, parts of the painting), so nothing white is left at the sides.
WIDE holds the cut-outs on white paper that are too tall for the card: their own white goes on at the sides.
"""
import os, re, sys, numpy as np
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'; A = R + 'web/assets/'
# id -> (x, y): where the cut looks (0 = keep the left / top edge, 1 = keep the right / bottom edge, .5 = the middle)
FOCUS = {'dovegirl': (.5, .62), 'pflower': (.5, .3), 'boattop': (.5, 1), 'blueflowers': (.5, .3), 'house': (.5, .5), 'hill': (.5, .7), 'hero': (.5, .8), 'waves': (.5, .6), 'psea': (.5, .86),
         'sparklers': (.5, .4), 'guitar': (.5, .6), 'alley': (.5, .5), 'pmoonsleep': (.42, .5), 'pmoon': (.47, .5), 'bikeride': (.5, .47), 'fishes': (.5, .5), 'seafish': (.5, .5), 'thoub': (.5, .5), 'hymn': (1, .5)}
WIDE = {'pcartgirl': (.0, .06, 1.0, .985)}      # the drawing's own box, kept whole; the white paper runs on to the card's edges
HIDDEN = [('boatman', 'The Boatman', 'الصياد')]      # hidden in the shop (the same painting as boattop); its pictures stay, so the admin can show it again
def cards():
    s = open(A + 'js/catalog.js', encoding='utf8').read()
    return [(m[0], m[1], m[2]) for m in re.findall(r"\['postcard', '([^']+)', '([^']+)', '([^']+)'\]", s)] + HIDDEN
def upright(i):
    w, h = Image.open(A + i + '.webp').size; return w / h < .95
def art(i, ratio, W=1500, src=None):
    """the painting filling a card of this shape (PIL image, W wide); src: a master to print from instead of the web picture"""
    im = (Image.open(src) if src else Image.open(A + i + '.webp')).convert('RGB'); w, h = im.size
    if i in WIDE:
        l, t, r, b = WIDE[i]; im = im.crop((round(w * l), round(h * t), round(w * r), round(h * b))); w, h = im.size
        if w / h < ratio: n = round(h * ratio); o = Image.new('RGB', (n, h), 'white'); o.paste(im, ((n - w) // 2, 0)); im = o; w = n
    fx, fy = FOCUS.get(i, (.5, .5))
    if w / h > ratio: n = h * ratio; x = (w - n) * fx; box = (x, 0, x + n, h)
    else: n = w / ratio; y = (h - n) * fy; box = (0, y, w, y + n)
    return im.resize((W, round(W / ratio)), Image.LANCZOS, box=box)
if __name__ == '__main__':
    for i, *_ in cards():
        if sys.argv[1:] and i not in sys.argv[1:]: continue
        u = upright(i); im = art(i, 2 / 3 if u else 1.5, 1000 if u else 1500)
        im.save(A + f'cf-{i}.webp', quality=84, method=6); k = im.copy(); k.thumbnail((600, 600), Image.LANCZOS); k.save(A + f'cs-{i}.webp', quality=82, method=6); print(i, im.size)
