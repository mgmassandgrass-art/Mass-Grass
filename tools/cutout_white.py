# white-backed product photo -> transparent cut-out; the background keeps its shadows as a soft dark alpha
import sys, numpy as np
from PIL import Image
from scipy import ndimage
FLOOR = 0.94
def cut(src, out, w=1400, thr=236):
    im = Image.open(src)
    if im.mode == 'RGBA':
        bg = Image.new('RGB', im.size, 'white'); bg.paste(im, mask=im.split()[3]); im = bg
    im = im.convert('RGB'); im = im.resize((w, im.height * w // im.width), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32); L = a.mean(2)
    near = L > thr
    lab, n = ndimage.label(near)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bgm = np.isin(lab, list(edge))
    bgm = ndimage.binary_opening(bgm, iterations=1)
    # the floor band at the foot of the photo: let the background grow into light pixels there
    H = L.shape[0]; low = np.zeros_like(bgm); low[int(H * FLOOR):] = True
    soft = (L > 232) & low
    lab2, _ = ndimage.label(soft | bgm); keep = set(np.unique(lab2[bgm])) - {0}
    bgm = bgm | (np.isin(lab2, list(keep)) & soft)
    # shadow alpha in the background: darkness relative to paper white
    sh = np.clip((250 - L) / 250 * 1.6, 0, 1)
    alpha = np.where(bgm, sh, 1.0)
    # soften the cut edge one pixel
    alpha = ndimage.gaussian_filter(alpha, 0.6)
    rgb = np.where(bgm[..., None], 0, a)
    rgb = np.where((~bgm)[..., None], a, rgb)
    o = np.dstack([rgb, alpha * 255]).astype(np.uint8)
    img = Image.fromarray(o, 'RGBA'); bb = img.getbbox(); img = img.crop(bb)
    img.save(out, 'WEBP', quality=88, method=6); print(out, img.size)
for arg in sys.argv[1:]:
    p = arg.split("="); cut(p[0], p[1], thr=float(p[2]) if len(p) > 2 else 236)
