#!/usr/bin/env python3
"""The paintings cut to the painted edge, so they fill a frame with no paper margin.
  python3 tools/paintings_fill.py   -> web/assets/tf-<id>.webp (long side at most 1000 px)
Only the scan's plain white margin and a sliver at the edge go. INSET holds the ones cut by eye (parts of each side: l, t, r, b)."""
import json, os, sys, numpy as np
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'; A = R + 'web/assets/'
INSET = {}
EDGE = .004
IDS = [i for i in json.loads(open(A + 'js/art.js').read().split('=', 1)[1].rstrip().rstrip(';')) if not i.startswith('d-') and i != 'fishes']      # fishes is a postcard only
def fill(i):
    im = Image.open(A + i + '.webp').convert('RGB'); W, H = im.size
    l, t, r, b = INSET.get(i, (EDGE,) * 4)
    return im.crop((round(W * l), round(H * t), round(W * (1 - r)), round(H * (1 - b))))
if __name__ == '__main__':
    for i in sys.argv[1:] or IDS:
        im = fill(i); im.thumbnail((1000, 1000), Image.LANCZOS); im.save(A + f'tf-{i}.webp', quality=84, method=6); print(i, im.size, round(im.width / im.height, 3))
