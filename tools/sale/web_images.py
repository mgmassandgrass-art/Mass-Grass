#!/usr/bin/env python3
"""The shop's pictures of every painting and design, made from the print masters (tools/sale/masters.py), so what is seen is what is sold.

  python3 tools/sale/web_images.py MASTERS_DIR [id ...]
    -> web/assets/<id>.webp (long side at most 1800), t-<id>.webp (640) and the sizes in web/assets/js/art.js
Then: paintings_fill.py, painting_rooms.py, postcard_fronts.py, postcard_cards.py, postcard_life.py, post/make.py, catalog_images.py.
"""
import json, os, sys
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))) + '/'; A = R + 'web/assets/'
DESIGNS = {'xmas': 'd-christmas-tree', 'jug': 'd-clay-jug', 'kaakcart': 'd-kaak-cart', 'lemons': 'd-lemon-branch', 'oldhouses': 'd-old-houses', 'lemontruck': 'd-lemon-truck'}
if __name__ == '__main__':
    src = sys.argv[1]; art = json.loads(open(A + 'js/art.js').read().split('=', 1)[1].rstrip().rstrip(';'))
    for f in sorted(os.listdir(src)):
        i = f[:-4]; n = DESIGNS.get(i, i)
        if not f.endswith('.png') or (sys.argv[2:] and i not in sys.argv[2:]): continue
        im = Image.open(os.path.join(src, f)).convert('RGB')
        for pre, side, q in (('', 1800, 84), ('t-', 640, 82)):
            k = im.copy(); k.thumbnail((side, side), Image.LANCZOS); k.save(A + pre + n + '.webp', quality=q, method=6)
            if not pre: art[n] = list(k.size)
        print(n, art[n])
    art.pop('boatman', None)
    open(A + 'js/art.js', 'w').write('/* written by tools/sale/web_images.py: [width, height] of every painting file */\nwindow.MG_ART = ' + json.dumps(art) + ';\n')
