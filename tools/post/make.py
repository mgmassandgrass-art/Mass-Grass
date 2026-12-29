#!/usr/bin/env python3
"""The Mass & Grass post (28 Dec 2026): one stamp per postcard, the round date stamp, the love mark, the seal and the envelope.

    python3 tools/post/make.py          (needs drafts/ref-home/thmanyah.css for the lettering, and Node's Playwright)

Writes web/assets/st-<id>.webp (stamps, decorative, never postage), pm-ring.webp (its date is live text on the page),
pm-love.webp, pm-seal.webp (wax) and env-{in,pocket,flap,lid,face}.webp, all cut from blank photographs in drafts/mockups/post/.
"""
import base64, io, json, os, re, subprocess, sys, tempfile
import cv2
import numpy as np
from PIL import Image, ImageFilter

R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(R, 'web/assets')
CARDS = json.loads(subprocess.check_output(['node', os.path.join(R, 'drafts/ref-home/_src/catalog.cjs')]))['products']
CARDS = [p for p in CARDS if p['kind'] == 'postcard']
LOGO = ''.join(re.findall(r'<path[^>]*/>', open(os.path.join(R, 'assets/brand/logo.svg')).read())).replace('class="cls-1"', '')
CSS = open(os.path.join(R, 'drafts/ref-home/thmanyah.css')).read()
# where to look in each painting (object-position) so the subject stands in the stamp
AT = {'hero': '42% 100%', 'waves': '30% 50%', 'boattop': '70% 50%', 'seafish': '50% 35%', 'fishes': '38% 50%', 'thoub': '50% 40%', 'hymn': '0% 50%', 'pmoon': '50% 20%', 'bikeride': '50% 50%', 'hill': '50% 50%', 'psea': '50% 50%', 'house': '46% 50%',
      'pcartgirl': '40% 50%', 'dovegirl': '50% 50%', 'blueflowers': '52% 50%', 'pmoonsleep': '50% 50%'}


def b64(path, w=700):
    im = Image.open(path).convert('RGB'); im.thumbnail((w * 2, w * 2)); f = io.BytesIO(); im.save(f, 'WEBP', quality=95)
    return 'data:image/webp;base64,' + base64.b64encode(f.getvalue()).decode()


def accent(path):
    """the painting's own strongest colour, dark enough to print small lettering in"""
    a = np.asarray(Image.open(path).convert('RGB').resize((60, 60)).convert('HSV')).reshape(-1, 3).astype(float)
    w = a[:, 1] * (a[:, 2] > 50); h = a[:, 0] / 255 * 2 * np.pi
    hue = (np.arctan2((np.sin(h) * w).sum(), (np.cos(h) * w).sum()) / 2 / np.pi) % 1
    return f'hsl({hue * 360:.0f} 48% 30%)'


def logo(color, w):
    return f'<svg viewBox="0 0 25.16 19.75" style="width:{w}px;display:block;fill:{color}">{LOGO}</svg>'


def stamp(p, n):
    """1000 x 1240: perforations cut on a 50 grid with a hole on every corner, as a real comb perforator does"""
    W, H, s, r = 1000, 1250, 50, 15.5
    holes = ''.join(f'<circle cx="{x}" cy="{y}" r="{r}"/>' for x in range(0, W + 1, s) for y in (0, H)) + \
            ''.join(f'<circle cx="{x}" cy="{y}" r="{r}"/>' for y in range(s, H, s) for x in (0, W))
    src = os.path.join(OUT, p['id'] + '.webp')
    c = accent(src)
    return f'''<div class="st" style="--c:{c}">
      <svg class="paper" viewBox="0 0 {W} {H}"><defs><mask id="m"><rect width="{W}" height="{H}" fill="#fff"/><g fill="#000">{holes}</g></mask></defs>
        <rect width="{W}" height="{H}" fill="#fcfaf4" mask="url(#m)"/></svg>
      <div class="art"><img src="{b64(src)}" style="object-position:{AT.get(p['id'], '50% 50%')}"></div>
      <div class="band">{logo('var(--c)', 176)}<div class="gz"><b>غزة</b><i>GAZA</i></div></div>
      <div class="micro"><span>FARAH AL-HELOU</span><span>{n:02d}</span><span>2026</span></div>
    </div>'''


STAMP_CSS = '''.st{position:relative;width:1000px;height:1250px;font-family:"Thmanyah Sans","Thmanyah",sans-serif}.paper{position:absolute;inset:0}
.art{position:absolute;left:82px;right:82px;top:82px;height:836px;overflow:hidden}.art img{width:100%;height:100%;object-fit:cover;filter:contrast(1.05) saturate(1.06)}
.art::after{content:"";position:absolute;inset:0;box-shadow:inset 0 0 0 4px color-mix(in srgb,var(--c) 70%,transparent)}
.band{position:absolute;left:82px;right:82px;top:946px;height:162px;display:flex;justify-content:space-between;align-items:center;direction:ltr;color:var(--c)}
.gz{display:flex;align-items:center;gap:26px;direction:ltr}.gz b{font:700 124px/1 HEAD;direction:rtl;order:2;padding-bottom:22px}.gz i{font:700 50px/1 SANS;letter-spacing:.2em;border-right:4px solid;padding:16px 10px 16px 0}
.micro{position:absolute;left:82px;right:82px;top:1130px;border-top:4px solid var(--c);padding-top:14px;display:flex;justify-content:space-between;direction:ltr;color:var(--c);font:700 31px/1 SANS;letter-spacing:.13em}'''

INK = '#1f2436'
WAVES = ''.join(f'<path d="M{905} {y}' + ''.join(f'q42 {-44 if i % 2 == 0 else 44} 84 0' for i in range(11)) + '"/>' for y in (270, 385, 500, 615, 730))
RING = f'''<svg viewBox="0 0 1860 1000" width="1860" height="1000" style="direction:ltr">
  <defs><path id="top" d="M155 500a345 345 0 0 1 690 0"/><path id="bot" d="M94 500a406 406 0 0 0 812 0"/></defs>
  <g fill="none" stroke="{INK}"><circle cx="500" cy="500" r="462" stroke-width="17"/><circle cx="500" cy="500" r="318" stroke-width="8"/>
  <g stroke-width="15" stroke-linecap="round">{WAVES}</g></g>
  <g fill="{INK}"><text font-size="86" font-weight="700" letter-spacing="17" font-family="SANSF" text-anchor="middle"><textPath href="#top" startOffset="50%">MAIL FROM GAZA</textPath></text>
  <text font-size="92" font-weight="700" font-family="SANSF" text-anchor="middle" direction="rtl"><textPath href="#bot" startOffset="50%">بريد من غزة</textPath></text>
  <circle cx="112" cy="560" r="11"/><circle cx="888" cy="560" r="11"/>
  <g transform="translate(398 236) scale(8.1)">{LOGO}</g>
  <path d="M192 424h616v9H192zM192 578h616v9H192z"/>
  <g fill="none" stroke="{INK}" stroke-width="10" stroke-linecap="round"><path d="M378 650q30-26 61 0t61 0t61 0t61 0"/><path d="M409 694q30-26 61 0t61 0t61 0"/><path d="M439 738q30-26 61 0t61 0"/></g></g></svg>'''
LOVE = '''<div class="lv"><b>مع الحبّ من غزة</b><i>WITH LOVE FROM GAZA</i></div>'''
LOVE_CSS = '''.lv{display:inline-flex;flex-direction:column;align-items:center;gap:14px;color:#9c2f38;border:9px solid;outline:4px solid;outline-offset:9px;margin:20px;padding:26px 46px 30px;border-radius:8px;direction:rtl}
.lv b{font:700 92px/1.35 HEAD}.lv i{font:700 33px/1 SANS;letter-spacing:.2em;direction:ltr}'''
WAX = f'<div class="wx" style="padding:10px;width:max-content">{logo("#000", 300)}</div>'


def ink(im, seed):
    """a rubber stamp's ink: uneven pressure, small voids, soft edges"""
    rng = np.random.default_rng(seed); a = np.asarray(im).astype(float); h, w = a.shape[:2]
    def noise(px):
        n = Image.fromarray((rng.random((h // px + 2, w // px + 2)) * 255).astype('uint8')).resize((w, h), Image.BICUBIC); return np.asarray(n) / 255.
    v = np.clip((noise(3) * .5 + noise(9) * .3 + noise(60) * .55 - .36) / .16, 0, 1)
    a[..., 3] *= .3 + .7 * v
    a[..., 3] *= .8 + .2 * noise(200)
    return Image.fromarray(a.astype('uint8'))


def blur(a, r): return np.asarray(Image.fromarray(np.clip(a, 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype(float)


def paper(im, seed):
    """the printed sheet made real: teeth torn off the next stamp (fibres, never clean arcs), a fine grain, a lit edge"""
    a = np.asarray(im).astype(float); h, w = a.shape[:2]; rng = np.random.default_rng(seed)
    n = blur(rng.random((h, w)) * 255, 2.2) - 127.5; n = n / n.std(); m = blur(rng.random((h, w)) * 255, 7) - 127.5; m = m / m.std()
    a[a[..., 3] < 250, :3] = (252, 250, 244)                 # no dark fringe where a hole was cut
    al = np.clip((blur(a[..., 3], 3.2) - 118 + n * 13 + m * 9) * 6 + 128, 0, 255)
    g = blur(rng.random((h, w)) * 255, .8) - 127.5; g = g / g.std()
    s = blur(al, 5); lit = np.clip(np.roll(s, (-4, -4), (0, 1)) - np.roll(s, (4, 4), (0, 1)), -120, 120) / 120    # light from the upper left
    yy, xx = np.mgrid[0:h, 0:w]
    k = (1 + g * .011 + m * .006 + lit * .1) * (1.012 - .035 * (xx / w * .5 + yy / h * .5))
    return Image.fromarray(np.dstack([np.clip(a[..., :3] * k[..., None], 0, 255), al]).astype('uint8'))


SRC = os.path.join(R, 'drafts/mockups/post/')      # blank photographs (Canva, holder page 60 of DAHWgLZfDEc): open.jpg, front.jpg, wax.jpg
W, H = 1400, 963                                    # the envelope's body


def shape(a, lo=.13):
    """where the paper (or wax) is: it has colour, the white table and its shadow have none"""
    mx, mn = a.max(2), a.min(2); m = ((mx - mn) / np.maximum(mx, 1) > lo).astype('uint8') * 255
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((25, 25), 'uint8')); m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((9, 9), 'uint8'))
    return np.clip((blur(m, 2.2) - 150) * 4, 0, 255)


def save(rgb, al, name, w, q=88):
    im = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), np.clip(al, 0, 255)]).astype('uint8'))
    im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(f'{OUT}/{name}.webp', quality=q, method=6)


def envelope():
    P = lambda pts: np.float32([[200 + x * 4 / 3, y * 4 / 3] for x, y in pts])       # corners read off a 3/4 size view
    o = np.asarray(Image.open(SRC + 'open.jpg').convert('RGB')).astype('float32')
    M = cv2.getPerspectiveTransform(P([(71.5, 603), (1166.5, 603), (1163.5, 1355.5), (71.5, 1355.5)]), np.float32([[0, 0], [W, 0], [W, H], [0, H]]))
    top = 660; T = np.float32([[1, 0, 0], [0, 1, top], [0, 0, 1]]) @ M                # the flap stands above the body
    full = cv2.warpPerspective(o, T, (W, H + top), flags=cv2.INTER_CUBIC, borderValue=(255, 255, 255))
    al = cv2.warpPerspective(shape(o), T, (W, H + top))
    body, bal = full[top:], np.maximum(al[top:], 0); bal[4:-6, 6:-6] = 255
    save(body, bal, 'env-in', 1200)
    save(full[:top + 2], al[:top + 2], 'env-flap', 1200)
    v = cv2.perspectiveTransform(P([(60, 599), (108, 620), (165, 643), (190, 658), (305, 763), (520, 959), (535, 953), (560, 946.5), (600, 943.5), (640, 943), (675, 945), (700, 951), (717, 961),
                                    (890, 806), (1056, 657), (1078, 644), (1140, 616), (1178, 600), (1178, 1375), (60, 1375)])[None], M)[0]
    m = np.zeros((H * 4, W * 4), 'uint8'); cv2.fillPoly(m, [np.int32(v * 4)], 255); m = cv2.resize(m, (W, H), interpolation=cv2.INTER_AREA)
    save(body, np.minimum(bal, m), 'env-pocket', 1200)

    # the address side: the photograph is longer than our envelope, so its plain middle is taken out (its four edges stay)
    f = np.asarray(Image.open(SRC + 'front.jpg').convert('RGB')).astype('float32')
    k = H / 1391.; fw = round(2388 * k)
    F = cv2.getPerspectiveTransform(np.float32([[344, 324], [2729, 325], [2729, 1713], [344, 1715]]), np.float32([[0, 0], [fw, 0], [fw, H], [0, H]]))
    g = cv2.warpPerspective(f, F, (fw, H), flags=cv2.INTER_CUBIC); ga = cv2.warpPerspective(shape(f), F, (fw, H)); ga[8:-8, 8:-8] = 255
    x = np.clip((np.arange(W) - W * .42) / 150, 0, 1); x = (x * x * (3 - 2 * x))[None, :, None]
    face = g[:, :W] * (1 - x) + g[:, fw - W:] * x; fal = ga[:, :W] * (1 - x[..., 0]) + ga[:, fw - W:] * x[..., 0]
    tone = np.median(body[640:900, 300:1100], (0, 1)) / np.median(face[200:760, 300:1100], (0, 1))      # one paper, one light
    face = face * tone
    save(face, fal, 'env-face', 1400)

    # the flap from outside: the same paper cut to the flap's own outline, turned down; a lit rim and the rise of what is under it
    fl = al[:top][::-1]; n = fl.shape[0]
    pap = cv2.resize(face[150:150 + n - 40, 90:-90], (W, n), interpolation=cv2.INTER_CUBIC)
    d = blur(fl, 2.5); rim = np.clip(np.roll(d, (3, 0), (0, 1)) - np.roll(d, (-3, 0), (0, 1)), -90, 90) / 90
    yy = np.linspace(0, 1, n)[:, None]
    lit = 1.045 - .05 * yy - rim * -.13 + .07 * np.exp(-((yy * n - 7) / 5) ** 2) - .06 * np.exp(-((yy * n - 20) / 9) ** 2)
    save(pap * lit[..., None], fl, 'env-lid', 1200)


def wax():
    """the blank wax seal, with the logo pressed into it (raised letters lit from the upper left, as the photograph is)"""
    a = np.asarray(Image.open(SRC + 'wax.jpg').convert('RGB')).astype(float); al = shape(a, .5)
    c = max(cv2.findContours((al > 128).astype('uint8'), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea)      # its shine is white: fill it
    al = blur(cv2.drawContours(np.zeros(al.shape, 'uint8'), [c], -1, 255, -1), 1.4)
    ys, xs = np.where(al > 128); print('wax', xs.min(), xs.max(), ys.min(), ys.max())
    L = Image.open(os.path.join(T, 'waxlogo.png')).convert('RGBA'); L = np.asarray(L)[..., 3].astype(float)
    m = np.zeros(a.shape[:2]); cx, cy = 503, 480; h, w = L.shape; m[cy - h // 2:cy - h // 2 + h, cx - w // 2:cx - w // 2 + w] = L
    s = blur(m, 2.6); lit = np.clip(np.roll(s, (-4, -4), (0, 1)) - np.roll(s, (4, 4), (0, 1)), -255, 255) / 255 * -1
    sh = blur(np.roll(m, (9, 9), (0, 1)), 6) / 255 * (1 - s / 255)
    k = 1 + np.clip(-lit, 0, 1) * .8 - np.clip(lit, 0, 1) * .55 - sh * .34 + s / 255 * .1
    out = a * k[..., None] + (np.clip(-lit, 0, 1) ** 1.5)[..., None] * np.array([46., 22., 18.])
    y0, y1, x0, x1 = ys.min() - 4, ys.max() + 5, xs.min() - 4, xs.max() + 5
    save(out[y0:y1, x0:x1], al[y0:y1, x0:x1], 'pm-seal', 420, 92)


if __name__ == '__main__':
    only = sys.argv[1:]                       # nothing = all; or: envelope, seal
    if not only or 'envelope' in only: envelope()
    if only == ['envelope']: sys.exit()
    T = tempfile.mkdtemp(); jobs = []; todo = []
    one = lambda t: t.replace('HEAD', '"Thmanyah Serif Display"').replace('SANSF', 'Thmanyah Sans').replace('SANS', '"Thmanyah Sans"')
    fx = lambda t: ''.join(x if x.startswith('data:') else one(x) for x in re.split(r'(data:[^"]+)', t))      # never inside a picture's own letters
    def add(html, sel, size, name, q=92, inked=None):
        f = os.path.join(T, name + '.html')
        open(f, 'w').write('<meta charset="utf-8"><style>' + CSS + fx('*{box-sizing:border-box;margin:0}i{font-style:normal}body{background:none;direction:rtl;width:max-content}' + STAMP_CSS + LOVE_CSS + '</style>' + html))
        jobs.append({'html': f, 'sel': sel, 'out': f[:-5] + '.png'}); todo.append((f[:-5] + '.png', size, name, q, inked))
    for i, p in enumerate([] if only else CARDS): add(stamp(p, i + 1), '.st', (480, 600), 'st-' + p['id'], 90)
    if not only:
        add(RING, 'svg', (930, 500), 'pm-ring', 86, 3)
        add(f'<div style="padding:20px">{LOVE}</div>', 'div', (560, 400), 'pm-love', 86, 8)
    add(WAX, '.wx', (0, 0), 'waxlogo')
    json.dump(jobs, open(T + '/jobs.json', 'w'))
    subprocess.check_call(['node', os.path.join(R, 'tools/post/shot.cjs'), T + '/jobs.json'])
    wax()
    for f, size, name, q, inked in todo[:-1]:
        im = Image.open(f).convert('RGBA')
        if inked is not None: im = ink(im, inked)
        if name.startswith('st-'): im = paper(im, len(name))
        im.thumbnail(size, Image.LANCZOS); im.save(f'{OUT}/{name}.webp', quality=q, method=6)
