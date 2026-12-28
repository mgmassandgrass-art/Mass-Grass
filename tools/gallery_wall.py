"""The gallery wall of the paintings page, from blank photographs (Canva, holder pages 65-66 of DAHWgLZfDEc; sources in
drafts/mockups/gallery/): three real frames (`fr-oak/walnut/gold.webp`, used as CSS border-image, so any painting's shape fits),
the wall with its oak floor as a tile that repeats without a seam (`gw-wall.webp`), a bench and an olive tree (`gw-bench/tree.webp`).
    python3 tools/gallery_wall.py
Prints the moulding of each frame in % (the CSS slice)."""
import os
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter1d

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
B, A = R + '/drafts/mockups/gallery/', R + '/web/assets/'
# outer box and the inner opening, a hair inside the wood so no blank shows (left, top, right, bottom), read off the photographs
FRAMES = {'oak': ((74, 70, 906, 905), (131, 126, 849, 849)), 'walnut': ((61, 60, 918, 910), (141, 141, 839, 830)),
          'gold': ((77, 78, 903, 886), (142, 143, 839, 821))}
FLOOR, H0 = 1002, 1193   # the line where the floor begins, and the height kept (the floor is then the last 16%)


def frame(n, out, inn):
    im = Image.open(B + n + '.jpg').convert('RGB').crop(out)
    w, h = im.size
    s = (inn[1] - out[1], out[2] - inn[2], out[3] - inn[3], inn[0] - out[0])
    im.save(A + f'fr-{n}.webp', quality=84, method=6)
    print(n, im.size, 'slice t r b l:', s)


def wall():
    im = np.asarray(Image.open(B + 'wall.jpg').convert('RGB')).astype(np.float32)[:H0]
    # one light along the whole wall: the slow change from side to side is taken out, the plaster and the wood stay
    for a, b in ((0, FLOOR - 30), (FLOOR - 30, FLOOR), (FLOOR, H0)):
        col = gaussian_filter1d(im[a:b].mean(0), 90, axis=0, mode='nearest')
        im[a:b] *= (col.mean(0) / col)[None]
    n = 340   # the two ends melt into each other, so the tile repeats
    k = np.linspace(0, 1, n)[None, :, None]; k = k * k * (3 - 2 * k)
    w = im.shape[1]
    out = im[:, :w - n].copy(); out[:, :n] = im[:, w - n:] * (1 - k) + im[:, :n] * k
    out[:FLOOR - 30] *= np.array([1.012, .99, .955])   # the site's warm white
    Image.fromarray(out.clip(0, 255).astype('uint8')).save(A + 'gw-wall.webp', quality=82, method=6)
    print('wall', out.shape)


def cut(n, w):
    im = Image.open(B + n + '.png'); im = im.crop(im.getchannel('A').getbbox())
    im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS); im.save(A + f'gw-{n}.webp', quality=74, alpha_quality=80, method=6); print(n, im.size)


if __name__ == '__main__':
    for n, (o, i) in FRAMES.items(): frame(n, o, i)
    wall(); cut('bench', 1200); cut('tree', 440)
