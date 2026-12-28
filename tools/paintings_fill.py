#!/usr/bin/env python3
"""The paintings cut to the painted edge, so they fill a frame with no paper margin.
  python3 tools/paintings_fill.py   -> web/assets/tf-<id>.webp (long side at most 1000 px)
Only the scan's plain white margin and a sliver at the edge go. INSET holds the ones cut by eye (parts of each side: l, t, r, b)."""
import json, os, sys, numpy as np
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'; A = R + 'web/assets/'
INSET = {'guitar': (.092, .098, .088, .098), 'sparklers': (.01, .008, .01, .022)}
EDGE = .008
IDS = list(json.loads(open(A + 'js/art.js').read().split('=', 1)[1].rstrip().rstrip(';')))
def fill(i):
    im = Image.open(A + i + '.webp').convert('RGB'); W, H = im.size
    l, t, r, b = INSET.get(i, (EDGE,) * 4)
    return im.crop((round(W * l), round(H * t), round(W * (1 - r)), round(H * (1 - b))))
if __name__ == '__main__':
    for i in sys.argv[1:] or IDS:
        im = fill(i); im.thumbnail((1000, 1000), Image.LANCZOS); im.save(A + f'tf-{i}.webp', quality=84, method=6); print(i, im.size, round(im.width / im.height, 3))
