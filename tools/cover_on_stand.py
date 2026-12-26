"""The 2027 cover on the owner's desk calendar (cut out, no background), from the twelve month photographs.

The months cdp-01..12 share one photograph and differ only by the page laid on it, so each pixel is
out = a * page + b over the twelve (b alone where a ring or the stand is in front). The cover goes through the same a, b.
Run: python3 tools/cover_on_stand.py  ->  web/assets/cdp-00.webp"""
import cv2, numpy as np
from PIL import Image
A = 'web/assets/'
V = 'drafts/calendar-v2/pg-0%02d.jpg'
PG = {0: 0, **{m: m + (0 if m < 7 else 1) for m in range(1, 13)}}   # page 7 of the PDF is "a year of things..."


def page(m):
    return np.asarray(Image.open(V % PG[m]).convert('RGB')).astype(np.float32)


stands = {m: np.asarray(Image.open(A + f'cdp-{m:02d}.webp').convert('RGBA')).astype(np.float32) for m in range(1, 13)}
H, W = stands[1].shape[:2]
sift = cv2.SIFT_create(12000)
g = lambda x: cv2.cvtColor(np.clip(x[..., :3], 0, 255).astype(np.uint8), cv2.COLOR_RGB2GRAY)
src, dst = [], []
for m in range(1, 13):
    p = cv2.resize(page(m), None, fx=.6, fy=.6, interpolation=cv2.INTER_AREA)
    k1, d1 = sift.detectAndCompute(g(p), None)
    k2, d2 = sift.detectAndCompute(g(stands[m]), None)
    mt = [a for a, b in cv2.BFMatcher().knnMatch(d1, d2, k=2) if a.distance < .7 * b.distance]
    s = np.float32([k1[t.queryIdx].pt for t in mt]) / .6; d = np.float32([k2[t.trainIdx].pt for t in mt])
    _, inl = cv2.findHomography(s, d, cv2.RANSAC, 2.5)
    print(m, len(mt), int(inl.sum()))
    k = inl.ravel() > 0
    if k.sum() > 40: src.append(s[k]); dst.append(d[k])
M, inl = cv2.findHomography(np.concatenate(src), np.concatenate(dst), cv2.RANSAC, 1.5)
ph, pw = page(1).shape[:2]


def warp(im):
    big = cv2.warpPerspective(im, np.diag([3, 3, 1.]) @ M, (W * 3, H * 3), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return cv2.resize(big, (W, H), interpolation=cv2.INTER_AREA)


X = np.stack([warp(page(m)) for m in range(1, 13)]); Y = np.stack([stands[m][..., :3] for m in range(1, 13)])
mx, my = X.mean(0), Y.mean(0)
G = lambda x: cv2.GaussianBlur(x, (0, 0), 1.2)
cov = G(((X - mx) * (Y - my)).mean(0)).mean(2); var = G(((X - mx) ** 2).mean(0)).mean(2)
a = np.clip(cov / (var + 6), 0, 1.05)[..., None]
b = my - a * mx
box = cv2.warpPerspective(np.ones((ph, pw), np.float32), M, (W, H), flags=cv2.INTER_AREA)[..., None]
box = cv2.dilate(box, np.ones((5, 5)))[..., None]
# inside the page (away from its edges and the rings) the light is smooth: blur a and b there so no month's lettering is left
inn = cv2.warpPerspective(np.ones((ph, pw), np.float32), M, (W, H), flags=cv2.INTER_AREA) > .99
top = cv2.perspectiveTransform(np.float32([[[0, 0]], [[pw, 0]]]), M)
yy, xx = np.mgrid[0:H, 0:W]
(x0, y0), (x1, y1) = top[0, 0], top[1, 0]
inn &= yy > y0 + (y1 - y0) * (xx - x0) / (x1 - x0) + 62
inn = cv2.erode(inn.astype(np.uint8), np.ones((9, 9))).astype(np.float32)
sm = lambda q: cv2.GaussianBlur(q * inn[..., None], (0, 0), 22).reshape(H, W, -1) / np.maximum(cv2.GaussianBlur(inn, (0, 0), 22), 1e-3)[..., None]
f = cv2.GaussianBlur(inn, (0, 0), 3)[..., None] * inn[..., None]
a2, b2 = sm(a), sm(b)
a, b = a * (1 - f) + a2 * f, b * (1 - f) + b2 * f
out = np.where(box > 0, a * warp(page(0)) + b, my)
rgba = np.dstack([np.clip(out, 0, 255), stands[1][..., 3]]).astype(np.uint8)
Image.fromarray(rgba).save(A + 'cdp-00.webp', quality=92, alpha_quality=100, method=6)
print('fit', np.abs(a * X + b - Y).mean())
