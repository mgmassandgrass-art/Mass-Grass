"""Farah's own photographs for the story page (owner, 29 Dec 2026; a WhatsApp zip, not kept in this public repository).
    python3 -I tools/story_photos.py EXTRACTED_ZIP_DIR
fs-<name>.webp      photographs and drawings, cropped (screen buttons, passers-by's faces and margins stay out)
fs-<name>-a.webp    the photographs of the places she painted, cropped to the same view as the painting (never warped or repainted)
fs-window-b.webp    the painting of the window's view without its small printed name
fs-wash.webp        the wet edge between the photograph and the painting: a mask, opaque on the left"""
import glob, os, sys
import numpy as np
from PIL import Image, ImageChops, ImageFilter

A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web', 'assets') + '/'
Z = sys.argv[1]
def src(n): return Image.open(glob.glob(f'{Z}/**/*at 9.26.{n}.jpeg', recursive=True)[0]).convert('RGB')
def save(im, name, most=1200):
    im.thumbnail((most, most), Image.LANCZOS); im.save(f'{A}fs-{name}.webp', quality=80, method=6); print(name, im.size)

# the places: the photograph cut to the painting's own view (x0, y0, x1, y1)
save(src('26 PM (1)').crop((0, 440, 1286, 1325)), 'tent-a')
save(src('26 PM (5)').crop((0, 287, 739, 1192)), 'palms-a')
save(src('26 PM (2)').crop((0, 194, 689, 708)), 'house-a')
save(src('25 PM (1)').crop((260, 350, 960, 986)), 'window-a')
save(src('26 PM (4)').crop((143, 303, 695, 959)), 'alley-a')
save(Image.open(A + 'gaza/00-2.webp').convert('RGB').crop((83, 0, 685, 891)), 'boat-a')
w = Image.open(A + 'sp-10.webp').convert('RGB'); save(w.crop((0, 0, 600, 545)), 'window-b')

# the chapters
for name, n, box in [('stall', '25 PM', (0, 90, 960, 1280)), ('street', '27 PM (1)', (0, 240, 680, 1200)), ('sketch', '26 PM', (0, 0, 960, 1280)),
                     ('sea', '26 PM (3)', (0, 330, 720, 1230)), ('table', '28 PM', (0, 200, 960, 1280)), ('cal2025', '27 PM', (0, 0, 1280, 854)),
                     ('road', '35 PM (1)', (0, 60, 720, 1020)), ('things', '35 PM', (0, 320, 720, 1280)), ('rubble', '32 PM', (0, 60, 720, 1020)), ('burnt', '34 PM', (0, 0, 960, 1280)),
                     ('office', '37 PM (1)', (0, 100, 900, 1500)), ('board', '38 PM', (0, 400, 960, 1120)), ('cards', '38 PM (2)', (0, 0, 960, 1280)),
                     ('book', '38 PM (1)', (24, 510, 1000, 995)), ('line', '28 PM (1)', (0, 100, 960, 1280)), ('oldboat', '36 PM (1)', (26, 0, 784, 840))]:
    save(src(n).crop(box), name)

# the drawings: their white margin off
for name, n in [('deer', '37 PM (3)'), ('whale', '36 PM (2)'), ('leaves', '37 PM'), ('peacock', '37 PM (2)')]:
    im = src(n); m = ImageChops.difference(im, Image.new('RGB', im.size, 'white')).convert('L').point(lambda v: 255 if v > 40 else 0).filter(ImageFilter.MedianFilter(9))
    x0, y0, x1, y1 = m.getbbox(); p = 0 if name == 'deer' else 26
    save(im.crop((max(0, x0 - p), max(0, y0 - p), min(im.width, x1 + p), min(im.height, y1 + p))), name, 900)

# the wet edge
rng = np.random.default_rng(4); H, W = 600, 1800
def noise(a, b): return np.asarray(Image.fromarray(rng.random((a, b)).astype('f4')).resize((W, H), Image.BICUBIC))
n = noise(5, 9) * .5 + noise(12, 34) * .28 + noise(40, 120) * .14 + noise(140, 420) * .08
x = np.arange(W)[None, :] - W / 2 + (n - .5) * 190
a = np.clip(.5 - x / 26, 0, 1); a = a * a * (3 - 2 * a)
im = Image.new('RGBA', (W, H), (0, 0, 0, 0)); im.putalpha(Image.fromarray((a * 255).astype('u1'))); im.save(A + 'fs-wash.webp', quality=70, method=6)
