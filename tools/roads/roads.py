"""The roads themselves: long strips laid from the washes of Farah's paintings, repeating every 1440px.

  python3 tools/roads/roads.py   ->  web/assets/rd-{sand,sea}.webp

The middle line of a strip is y(x) = H/2 + a1*sin(2*pi*x/1440 + .6) + a2*sin(6*pi*x/1440 + 1), the same numbers as ROAD in
assets/js/roads.js, so whatever travels keeps to it. Edges wander and pool darker, as a wash does when it dries.
"""
import os
import cv2, numpy as np
from PIL import Image
from scipy import ndimage as nd

A = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'web', 'assets')
W, K = 1440, 1.5                       # css px, pixels per css px
rng = np.random.default_rng(7)


def cloth(src, h, blur):
    """one long wash from a small piece of a painting: soft patches laid over each other, seamless left to right"""
    w = int(W * K); ph, pw = src.shape[:2]
    acc = np.zeros((h, w, 3)); wt = np.zeros((h, w, 1)) + 1e-6
    s = min(ph, pw); yy, xx = np.mgrid[:s, :s] / (s - 1) * 2 - 1
    bell = (np.clip(1 - np.abs(yy), 0, 1) * np.clip(1 - np.abs(xx), 0, 1))[..., None] ** 2
    for _ in range(int(w * h / s / s * 26)):
        i, j = rng.integers(0, ph - s + 1), rng.integers(0, pw - s + 1)
        p = src[i:i + s, j:j + s].astype(float)
        if rng.random() < .5: p = p[:, ::-1]
        y, x = rng.integers(-s // 2, h - s // 2), rng.integers(0, w)
        a, b = max(0, y), min(h, y + s)
        idx = np.arange(x, x + s) % w; k = bell * (rng.random() ** 3 + .02)
        acc[a:b][:, idx] += (p * k)[a - y:b - y]; wt[a:b][:, idx] += k[a - y:b - y]
    return acc / wt


def noise(n, cells):
    """a line that wanders and closes on itself"""
    x = np.arange(n) / n; v = np.zeros(n)
    for c, amp in cells:
        v += amp * np.sin(2 * np.pi * (c * x + rng.random())) * (.6 + .4 * np.sin(2 * np.pi * (max(1, c // 3) * x + rng.random())))
    return v


def strip(name, tex, H, a1, a2, th, edge, dashes=False, rim=None):
    h, w = int(H * K), int(W * K); x = np.arange(w) / K
    mid = H / 2 + a1 * np.sin(2 * np.pi * x / W + .6) + a2 * np.sin(6 * np.pi * x / W + 1)
    up = mid - th / 2 + noise(w, edge); dn = mid + th / 2 + noise(w, edge)
    y = (np.arange(h) / K)[:, None]
    d = np.minimum(y - up, dn - y)                                      # how far inside the wash
    grain = nd.gaussian_filter(rng.standard_normal((h, w)), 1.2, mode='wrap') * 1.4
    a = np.clip((d + grain) / 1.1 + .5, 0, 1)
    rgb = tex[:h].copy()
    if rim is not None:                                                 # as in the painting: a pale wash, then the dark line, then open water
        dark, shallow = rim
        inn = np.minimum(y - up - 9 + noise(w, edge) * 1.5, dn - y - 9 + noise(w, edge) * 1.5)
        k = (np.clip((inn + grain) / 1.6 + .5, 0, 1) * np.clip(1.05 - inn / 15, 0, 1))[..., None]
        out = np.clip(.5 - (inn + grain) / 1.6, 0, 1)[..., None]
        rgb = rgb * (1 - k * .8) + dark[:h] * k * .8
        rgb = rgb * (1 - out) + shallow[:h] * out
    rgb *= 1 - (.16 * np.exp(-((d - 1.2) / 1.6) ** 2))[..., None]       # paint pools at the edge
    if dashes:
        n = 36; st = W / n; k = np.floor(x / st); u = (x % st) - st / 2
        L = (9.5 + 1.8 * rng.random(n))[k.astype(int)]; off = (rng.random(n) * 1.6 - .8)[k.astype(int)]
        q = np.maximum(np.abs(y - mid - off) - 1.35, 0) ** 2 + np.maximum(np.abs(u) - L, 0)[None] ** 2
        m = np.clip(1.1 - np.sqrt(q) + grain * .5, 0, 1)[..., None] * .92
        rgb = rgb * (1 - m) + np.array([253, 250, 243]) * m
    out = np.dstack([rgb, a * 255]).clip(0, 255).astype(np.uint8)
    Image.fromarray(out, 'RGBA').save(os.path.join(A, f'rd-{name}.webp'), quality=80, method=6)
    print(name, out.shape, os.path.getsize(os.path.join(A, f'rd-{name}.webp')) // 1024, 'KB')


pic = lambda n, b: np.array(Image.open(os.path.join(A, n + '.webp')).convert('RGB').crop(b))
big = lambda im, s: cv2.resize(im, None, fx=s, fy=s, interpolation=cv2.INTER_CUBIC if s > 1 else cv2.INTER_AREA)
warm = cloth(big(pic('seafish', (40, 690, 380, 760)), 1.6), 150, 0)
warm = (warm - warm.mean((0, 1))) * 1.35 + np.array([222, 203, 172])     # her sand, in the page's own beige
strip('sand', warm, 92, 13, 4, 27, [(5, .8), (11, .7), (23, .5), (47, .35)], dashes=True)
water = cloth(big(pic('boattop', (40, 780, 620, 1360)), .5), 210, 0)
dark = cloth(pic('boattop', (880, 1040, 990, 1330)), 210, 0)
pale = cloth(pic('boattop', (1100, 1000, 1140, 1180)), 210, 0); print('pale', pale.mean((0, 1)))
strip('sea', water, 136, 11, 3.5, 88, [(4, 1.8), (9, 1.6), (17, 1.1), (31, .6)], rim=(dark, pale))
