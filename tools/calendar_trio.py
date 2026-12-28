"""The Palestine and Gaza calendars cut out on their own stands (owner's photographs pm-2 and stand-aug), every month, on the
same canvas as cdp-MM (1100 x 1187, the object at the same height), so the three stand side by side on any background.
The calendar itself is opaque, the clear acrylic half so, and everything else keeps only its shadow (white becomes transparent).
Run: python3 tools/calendar_trio.py  ->  web/assets/pdc-MM.webp, gzc-MM.webp"""
import re
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image, ImageDraw, ImageFilter
A = 'web/assets/'
CW, CH = 1100, 1187


def white(path):
    im = Image.open(path).convert('RGBA'); bg = Image.new('RGBA', im.size, (255, 255, 255, 255)); bg.alpha_composite(im); return bg


def poly(size, pts):
    m = Image.new('L', (size[0] * 3, size[1] * 3), 0); ImageDraw.Draw(m).polygon([(x * 3, y * 3) for x, y in pts], fill=255)
    return np.asarray(m.resize(size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(.7))).astype(np.float32) / 255


def cut(photo, solid, clear, x0, y0, name, gone=None):
    c = np.asarray(photo.convert('RGB')).astype(np.float32)
    shade = np.clip((255 - c.min(2) - 2) / 253, 0, 1)
    a = np.maximum(shade, solid)
    if clear is not None: a = np.maximum(a, clear * .5)
    xs = np.arange(a.shape[1]); a = a * np.where(solid > 0, 1, np.clip((xs - x0 - 4) / 180, 0, 1))   # the shadow fades out before the edge
    if gone is not None: a = a * (1 - gone)
    rgb = np.clip((c - 255 * (1 - a[..., None])) / np.maximum(a[..., None], .004), 0, 255)
    im = Image.fromarray(np.dstack([rgb, a * 255]).round().astype(np.uint8), 'RGBA').crop((x0, y0, x0 + CW, y0 + CH))
    im.save(A + name, quality=88, alpha_quality=95, method=6)


PD_PAGE = [(647, 241), (664, 237.5), (1173, 241), (1333, 1050), (1300, 1092), (815, 1122), (806, 1118)]
PD_LIP = [(812, 862), (1337, 833), (1361, 1040), (1357, 1075), (1328, 1097), (820, 1138), (803, 1110)]
GZ_OBJ = [(625.5, 238.5), (641, 235.5), (1115, 239.5), (1251, 951), (1329, 962), (1328.5, 1102), (837, 1140), (703.5, 1102), (703.5, 963), (758, 960)]

# a sliver of the photographed August page showed along the top and right edges of the other months: taken off
GZ_RIM = [(640, 225), (1130, 225), (1262, 945), (1245.5, 948), (1110.5, 244.5), (640, 240.5)]


def pal(m):
    p = white('drafts/calendar-2026/mockups/pm-2.jpg')
    pg = Image.open(A + f'pdp-{m:02d}.webp').convert('RGBA'); p.alpha_composite(pg, PD_AT)
    cut(p, poly(p.size, PD_PAGE), poly(p.size, PD_LIP), 426, 108, f'pdc-{m:02d}.webp')


def gaz(m):
    p = white('drafts/calendar-2025/mockups/stand-aug.webp')
    q = np.asarray(p.convert('RGB')).astype(int); ys, xs = np.where(255 - q.min(2) > 26)
    cx, cy = (xs.min() + xs.max()) // 2, (ys.min() + ys.max()) // 2
    cs = int(max(xs.max() - xs.min(), ys.max() - ys.min()) * 1.12); x0, y0 = max(0, cx - cs // 2), max(0, cy - cs // 2); cs = min(cs, p.width - x0, p.height - y0)
    pg = Image.open(A + f'gzs-{m:02d}.webp').convert('RGBA'); k = cs / 1100
    pg = pg.resize((round(pg.width * k), round(pg.height * k)), Image.LANCZOS)
    p.alpha_composite(pg, (round(x0 + GZ_PC[0] / 100 * cs), round(y0 + GZ_PC[1] / 100 * cs)))
    cut(p, poly(p.size, GZ_OBJ), None, 403, 111, f'gzc-{m:02d}.webp', poly(p.size, GZ_RIM))


def box(css, sel):
    r = re.search(re.escape(sel) + r'[^{]*\{([^}]*)\}', open(css).read()).group(1)
    return [float(re.search(k + r':([\d.]+)%', r).group(1)) for k in ('left', 'top')]


GZ_PC = box('web/assets/css/calendar.css', '.gz27 .btshow .bts-pg')
_p = box('web/assets/css/calendar.css', '.ps26 .btshow .bts-pg'); PD_AT = (round(450 + _p[0] * 11), round(140 + _p[1] * 11))
if __name__ == '__main__':
    print(GZ_PC, PD_AT)
    with ProcessPoolExecutor(4) as ex: list(ex.map(pal, range(1, 13))); list(ex.map(gaz, range(1, 13)))
