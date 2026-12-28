#!/usr/bin/env python3
"""The Mass & Grass post (28 Dec 2026): one stamp per postcard, the round date stamp, the love mark, the seal and the envelope.

    python3 tools/post/make.py          (needs drafts/ref-home/thmanyah.css for the lettering, and Node's Playwright)

Writes web/assets/st-<id>.webp (stamps, decorative, never postage), pm-ring.webp (its date is live text on the page),
pm-love.webp, pm-seal.webp and env-{in,pocket,flap,face}.webp, cut from the real kraft envelope photograph
(assets/products/postcards/envelope-*.webp; env-face is the same paper, its address side).
"""
import base64, io, json, os, re, subprocess, sys, tempfile
import numpy as np
from PIL import Image, ImageFilter

R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(R, 'web/assets')
CARDS = json.loads(subprocess.check_output(['node', os.path.join(R, 'drafts/ref-home/_src/catalog.cjs')]))['products']
CARDS = [p for p in CARDS if p['kind'] == 'postcard']
LOGO = ''.join(re.findall(r'<path[^>]*/>', open(os.path.join(R, 'assets/brand/logo.svg')).read())).replace('class="cls-1"', '')
CSS = open(os.path.join(R, 'drafts/ref-home/thmanyah.css')).read()
# where to look in each painting (object-position) so the subject stands in the stamp
AT = {'hero': '42% 100%', 'waves': '30% 50%', 'boatman': '62% 50%', 'boattop': '66% 50%', 'hill': '50% 50%', 'psea': '50% 50%', 'house': '46% 50%',
      'pcartgirl': '40% 50%', 'dovegirl': '50% 50%', 'blueflowers': '52% 50%', 'pmoonsleep': '50% 50%'}


ZOOM = {'guitar': 1.18}    # a scan with paper left at its sides


def b64(path, w=1100):
    im = Image.open(path).convert('RGB'); im.thumbnail((w * 2, w * 2)); f = io.BytesIO(); im.save(f, 'JPEG', quality=94)
    return 'data:image/jpeg;base64,' + base64.b64encode(f.getvalue()).decode()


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
      <div class="art"><img src="{b64(src)}" style="object-position:{AT.get(p['id'], '50% 50%')};transform:scale({ZOOM.get(p['id'], 1)})"></div>
      <div class="band">{logo('var(--c)', 176)}<div class="gz"><b>غزة</b><i>GAZA</i></div></div>
      <div class="micro"><span>FARAH AL-HELOU</span><span>{n:02d}</span><span>2026</span></div>
    </div>'''


STAMP_CSS = '''.st{position:relative;width:1000px;height:1250px;font-family:"Thmanyah Sans","Thmanyah",sans-serif}.paper{position:absolute;inset:0}
.art{position:absolute;left:82px;right:82px;top:82px;height:836px;overflow:hidden}.art img{width:100%;height:100%;object-fit:cover;filter:contrast(1.05) saturate(1.06)}
.art::after{content:"";position:absolute;inset:0;box-shadow:inset 0 0 0 4px color-mix(in srgb,var(--c) 70%,transparent)}
.band{position:absolute;left:82px;right:82px;top:946px;height:162px;display:flex;justify-content:space-between;align-items:center;direction:ltr;color:var(--c)}
.gz{display:flex;align-items:center;gap:26px;direction:ltr}.gz b{font:700 124px/1 HEAD;direction:rtl;order:2;padding-bottom:22px}.gz i{font:700 50px/1 SANS;letter-spacing:.2em;border-right:4px solid;padding:16px 10px 16px 0}
.micro{position:absolute;left:82px;right:82px;top:1130px;border-top:4px solid var(--c);padding-top:14px;display:flex;justify-content:space-between;direction:ltr;color:var(--c);font:500 27px/1 SANS;letter-spacing:.16em}'''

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
SEAL = f'''<div class="sl"><svg viewBox="0 0 600 600" width="600" height="600" style="direction:ltr"><circle cx="300" cy="300" r="292" fill="#9d3f45"/>
  <circle cx="300" cy="300" r="262" fill="none" stroke="#f7efe2" stroke-width="5"/><circle cx="300" cy="300" r="181" fill="none" stroke="#f7efe2" stroke-width="3"/>
  <defs><path id="a" d="M97 300a203 203 0 0 1 406 0"/><path id="b" d="M61 300a239 239 0 0 0 478 0"/></defs>
  <g fill="#f7efe2"><text font-size="43" font-weight="700" letter-spacing="11" font-family="SANSF" text-anchor="middle"><textPath href="#a" startOffset="50%">FARAH AL-HELOU</textPath></text>
  <text font-size="48" font-weight="700" font-family="SANSF" text-anchor="middle" direction="rtl"><textPath href="#b" startOffset="50%">فرح الحلو</textPath></text>
  <g transform="translate(199 221) scale(8)">{LOGO}</g></g></svg></div>'''


def ink(im, seed):
    """a rubber stamp's ink: uneven pressure, small voids, soft edges"""
    rng = np.random.default_rng(seed); a = np.asarray(im).astype(float); h, w = a.shape[:2]
    def noise(px):
        n = Image.fromarray((rng.random((h // px + 2, w // px + 2)) * 255).astype('uint8')).resize((w, h), Image.BICUBIC); return np.asarray(n) / 255.
    v = np.clip((noise(3) * .5 + noise(9) * .3 + noise(60) * .55 - .36) / .16, 0, 1)
    a[..., 3] *= .3 + .7 * v
    a[..., 3] *= .8 + .2 * noise(200)
    return Image.fromarray(a.astype('uint8'))


def envelope():
    P = os.path.join(R, 'assets/products/postcards/')
    b, f = (Image.open(P + n).convert('RGBA') for n in ('envelope-back.webp', 'envelope-front.webp'))
    y = 453
    b.crop((0, 0, 1000, y + 3)).save(OUT + '/env-flap.webp', quality=90)
    b.crop((0, y, 1000, 1068)).save(OUT + '/env-in.webp', quality=90)
    f.crop((0, y, 1000, 1068)).save(OUT + '/env-pocket.webp', quality=90)
    # the address side: the same paper (its fibres from the clean foot of the pocket), no seams, the photograph's own outline
    a = np.asarray(b).astype(float)
    def fibres(g): return g - np.asarray(Image.fromarray(g.astype('uint8')).filter(ImageFilter.GaussianBlur(14))).astype(float)
    src = [fibres(a[790:1050, 300:700, :3]), fibres(a[210:430, 300:700, :3])]
    H, W = 1068 - y, 1000; n = 110; k = np.outer(np.hanning(n), np.hanning(n))[..., None] + 1e-4
    rng = np.random.default_rng(4); fib = np.zeros((H, W, 3)); wt = np.zeros((H, W, 1))
    for yy in range(-n // 2, H, n // 3):                     # small pieces of the paper, each from another place and turned, so nothing repeats
        for xx in range(-n // 2, W, n // 3):
            g = src[rng.integers(2)]; i, j = rng.integers(g.shape[0] - n), rng.integers(g.shape[1] - n)
            t = np.rot90(g[i:i + n, j:j + n], rng.integers(4))
            y0, x0, y1, x1 = max(yy, 0), max(xx, 0), min(yy + n, H), min(xx + n, W)
            if y1 <= y0 or x1 <= x0: continue
            s = (slice(y0 - yy, y1 - yy), slice(x0 - xx, x1 - xx)); fib[y0:y1, x0:x1] += t[s] * k[s]; wt[y0:y1, x0:x1] += k[s] ** 2
    fib /= np.sqrt(np.maximum(wt, 1e-6))
    base = np.median(a[800:1040, 330:670, :3], (0, 1)); yy, xx = np.mgrid[0:H, 0:W]
    light = 1.05 - .05 * yy / H - .025 * xx / W
    al = np.asarray(b)[y:, :, 3].copy(); al[:14] = np.where(np.arange(W) > 0, al[14], 0)
    edge = np.asarray(Image.fromarray(np.pad(al, 20)).filter(ImageFilter.GaussianBlur(5)))[20:-20, 20:-20] / 255.
    out = (base + fib) * light[..., None] * (.8 + .2 * np.clip((edge - .5) * 2, 0, 1))[..., None]
    Image.fromarray(np.dstack([np.clip(out, 0, 255), al]).astype('uint8')).save(OUT + '/env-face.webp', quality=90)


if __name__ == '__main__':
    if sys.argv[1:] == ['envelope']: envelope(); sys.exit()
    envelope()
    T = tempfile.mkdtemp(); jobs = []; todo = []
    fx = lambda t: t.replace('HEAD', '"Thmanyah Serif Display"').replace('SANSF', 'Thmanyah Sans').replace('SANS', '"Thmanyah Sans"')
    def add(html, sel, size, name, q=92, inked=None):
        f = os.path.join(T, name + '.html')
        open(f, 'w').write('<meta charset="utf-8"><style>' + CSS + fx('*{box-sizing:border-box;margin:0}i{font-style:normal}body{background:none;direction:rtl;width:max-content}' + STAMP_CSS + LOVE_CSS + '</style>' + html))
        jobs.append({'html': f, 'sel': sel, 'out': f[:-5] + '.png'}); todo.append((f[:-5] + '.png', size, name, q, inked))
    for i, p in enumerate(CARDS): add(stamp(p, i + 1), '.st', (480, 600), 'st-' + p['id'], 88)
    add(RING, 'svg', (930, 500), 'pm-ring', 86, 3)
    add(f'<div style="padding:20px">{LOVE}</div>', 'div', (560, 400), 'pm-love', 86, 8)
    add(SEAL, '.sl', (320, 320), 'pm-seal', 90)
    json.dump(jobs, open(T + '/jobs.json', 'w'))
    subprocess.check_call(['node', os.path.join(R, 'tools/post/shot.cjs'), T + '/jobs.json'])
    for f, size, name, q, inked in todo:
        im = Image.open(f).convert('RGBA')
        if inked is not None: im = ink(im, inked)
        im.thumbnail(size, Image.LANCZOS); im.save(f'{OUT}/{name}.webp', quality=q, method=6)
