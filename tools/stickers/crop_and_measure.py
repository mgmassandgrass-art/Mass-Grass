import numpy as np, cv2, json
from PIL import Image
out = {}
def comps(orig, blank):
    a = np.array(Image.open(orig).convert('RGBA')).astype(np.int16)
    b = np.array(Image.open(blank).convert('RGBA')).astype(np.int16)
    d = (np.abs(a[..., :3] - b[..., :3]).max(-1) > 6).astype(np.uint8)
    d = cv2.morphologyEx(d, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    n, lab, st, cen = cv2.connectedComponentsWithStats(d)
    return [(st[i], cen[i]) for i in range(1, n) if st[i, 4] > 2000], a[..., 3]
for name, orig, blank in [('laptop', 'laptop.webp', 'laptop-blank.webp'), ('phone', 'phone.png', 'phone-blank.webp'),
                          ('notebook', 'notebook.webp', 'notebook-blank.webp'), ('sheet', 'sheet.webp', 'sheet-blank.webp')]:
    cs, alpha = comps(orig, blank)
    ys, xs = np.nonzero(alpha > 10)
    pad = 24
    x0, y0, x1, y1 = max(0, xs.min() - pad), max(0, ys.min() - pad), min(alpha.shape[1], xs.max() + pad), min(alpha.shape[0], ys.max() + pad)
    cnt, _ = cv2.findContours((alpha > 128).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    rect = cv2.minAreaRect(max(cnt, key=cv2.contourArea))
    im = Image.open(blank).crop((x0, y0, x1, y1))
    W, H = im.size
    sc = min(1, 1400 / max(W, H))
    im.resize((round(W * sc), round(H * sc)), Image.LANCZOS).save(f'/home/user/Mass-Grass/web/assets/tr-{name}.webp', quality=88, method=6)
    out[name] = {'w': W, 'h': H, 'rect': [round(v, 1) for v in (rect[1][0], rect[1][1], rect[2])],
                 'stk': [{'x': round((c[0] - x0) / W * 100, 2), 'y': round((c[1] - y0) / H * 100, 2),
                          'bw': round(s[2] / W * 100, 2), 'bh': round(s[3] / H * 100, 2)} for s, c in cs]}
print(json.dumps(out, indent=0))
