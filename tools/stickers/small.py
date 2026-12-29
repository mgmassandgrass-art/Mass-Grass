"""A light copy (480 px on its long side) of every die-cut sticker, for walls, grids and phones: web/assets/m-<name>.webp.
    python3 tools/stickers/small.py        # after adding or changing a sticker's cut-out"""
import glob, os
from PIL import Image
A = os.path.join(os.path.dirname(__file__), '..', '..', 'web', 'assets') + '/'
for f in sorted(glob.glob(A + 's-*.webp') + glob.glob(A + 'girl-bike.webp')):
    im = Image.open(f).convert('RGBA')
    if max(im.size) <= 560: continue
    im.thumbnail((480, 480), Image.LANCZOS); o = A + 'm-' + os.path.basename(f); im.save(o, 'WEBP', quality=84, alpha_quality=92, method=6)
    print(os.path.basename(o), im.size, os.path.getsize(f) // 1024, '->', os.path.getsize(o) // 1024, 'KB')
