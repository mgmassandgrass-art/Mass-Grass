import sys, numpy as np, cv2
from PIL import Image
src, out, dbg = sys.argv[1], sys.argv[2], sys.argv[3]
excl = [tuple(map(int, r.split(','))) for r in sys.argv[4:]]   # x0,y0,x1,y1 regions never touched (camera etc.)
im = np.array(Image.open(src).convert('RGBA')).astype(np.float32)
rgb, a = im[..., :3], im[..., 3]
obj = a > 250
obj = cv2.erode(obj.astype(np.uint8), np.ones((25, 25), np.uint8)) > 0   # keep away from the rim
H, W = a.shape
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
xn, yn = xx / W, yy / H
basis = np.stack([np.ones_like(xn), xn, yn, xn*xn, yn*yn, xn*yn], -1)
use = obj.copy()
for x0, y0, x1, y1 in excl: use[y0:y1, x0:x1] = False
for it in range(4):
    B = basis[use]; model = np.zeros_like(rgb)
    for c in range(3):
        co, *_ = np.linalg.lstsq(B, rgb[..., c][use], rcond=None)
        model[..., c] = basis @ co
    dev = np.abs(cv2.GaussianBlur(rgb, (0, 0), 3) - model).max(-1)
    thr = float(sys.argv[0] and __import__("os").environ.get("THR", 14))
    use = obj & (dev < thr)
    for x0, y0, x1, y1 in excl: use[y0:y1, x0:x1] = False
m = (obj & (dev >= thr)).astype(np.uint8)
for x0, y0, x1, y1 in excl: m[y0:y1, x0:x1] = 0
m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((15, 15), np.uint8))
n, lab, st, _ = cv2.connectedComponentsWithStats(m)
keep = np.zeros_like(m)
edge = (cv2.erode(obj.astype(np.uint8), np.ones((9, 9), np.uint8)) == 0)
for i in range(1, n):
    if st[i, 4] > 800 and not (edge & (lab == i)).any(): keep[lab == i] = 1
# fill holes inside each sticker
cnts, _ = cv2.findContours(keep, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
keep = np.zeros_like(keep); cv2.drawContours(keep, cnts, -1, 1, -1)
keep = cv2.dilate(keep, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31)))
keep &= (a > 250).astype(np.uint8)
# low frequency: inpaint at quarter scale; fine texture: copied from a clean place by one shift
k4 = cv2.dilate(cv2.resize(keep, (W // 4, H // 4)), np.ones((3, 3), np.uint8))
lo4 = cv2.inpaint(cv2.resize(np.clip(rgb,0,255).astype(np.uint8), (W // 4, H // 4), interpolation=cv2.INTER_AREA), k4, 12, cv2.INPAINT_TELEA)
lo = cv2.GaussianBlur(cv2.resize(lo4, (W, H), interpolation=cv2.INTER_CUBIC).astype(np.float32), (0, 0), 6)
hf = rgb - cv2.GaussianBlur(rgb, (0, 0), 6)
clean = (cv2.erode(obj.astype(np.uint8), np.ones((71, 71), np.uint8)) > 0) & (cv2.dilate(keep, np.ones((25, 25), np.uint8)) == 0)
for x0, y0, x1, y1 in excl: clean[max(0,y0-60):y1+60, max(0,x0-60):x1+60] = False
tex = np.zeros_like(rgb); got = np.zeros((H, W), bool); need = keep > 0
for r in (260, 420, 600, 800):
    for ang in range(0, 360, 30):
        dx, dy = int(r * np.cos(np.radians(ang))), int(r * np.sin(np.radians(ang)))
        sh = np.roll(np.roll(hf, -dy, 0), -dx, 1); ok = np.roll(np.roll(clean, -dy, 0), -dx, 1)
        take = need & ok & ~got
        tex[take] = sh[take]; got |= take
dx = dy = 0
cand = lo + tex
soft = cv2.GaussianBlur(keep.astype(np.float32), (0, 0), 3)[..., None]
newrgb = rgb * (1 - soft) + cand * soft
o = np.dstack([np.clip(newrgb, 0, 255), a]).astype(np.uint8)
Image.fromarray(o).save(out, quality=90)
d = rgb.copy(); d[keep > 0] = d[keep > 0] * .4 + np.array([255, 0, 0]) * .6
Image.fromarray(d.astype(np.uint8)).resize((W // 3, H // 3)).save(dbg)
print(src, 'stickers:', len(cnts), 'unfilled px:', int(((keep > 0) & ~got).sum()))
if __import__('os').environ.get('DBG'):
    print('shift', dx, dy)
    for nm, arr in [('lo', lo), ('tex', tex * 4 + 128), ('soft', np.repeat(soft, 3, 2) * 255)]:
        Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).resize((W // 3, H // 3)).save('x-' + nm + '.png')
