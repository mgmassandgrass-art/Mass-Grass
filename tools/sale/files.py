#!/usr/bin/env python3
"""Every file the shop sells, print-ready, in web/_sale/<kind>__<id>__<n>.<ext> + web/_sale/list.json (git-ignored: this repository is public).
The Worker copies them once into the database after a deploy (worker/src/sale.js); then the folder can go.

  python3 -I tools/sale/files.py MASTERS STICKERS BOOKMARKS SHEETS_PDF [kind]

painting  PDF on A4 (the painting as large as fits, 8 mm margin) + JPG at the full size of the scan
postcard  PDF 15 x 10 cm + 3 mm bleed on every side (TrimBox set), front and printed back + JPG of the front
sticker   PNG, transparent round the cut edge        design  PDF on A4 + JPG        bookmark  PDF 6 x 20 cm + 3 mm bleed, two sides
"""
import hashlib, io, json, os, re, sys, subprocess, img2pdf, pikepdf
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))) + '/'; sys.path.insert(0, R + 'tools'); OUT = R + 'web/_sale/'
MM = 72 / 25.4
SRC = {'d-lemon-truck': 'lemontruck', 'd-kaak-cart': 'kaakcart', 'd-old-houses': 'oldhouses', 'd-lemon-branch': 'lemons', 'd-clay-jug': 'jug', 'd-christmas-tree': 'xmas'}
def jpg(im, q=93, dpi=300):
    b = io.BytesIO(); im.convert('RGB').save(b, 'JPEG', quality=q, subsampling=0, dpi=(dpi, dpi)); return b.getvalue()
def info(pdf, title):
    pdf.docinfo['/Title'] = title; pdf.docinfo['/Author'] = 'Farah Al-Helou'; pdf.docinfo['/Creator'] = 'Mass & Grass, www.massandgrass.com'
def a4(im, data, title, path):
    W, H = (297, 210) if im.width > im.height else (210, 297); m = 8; k = min((W - 2 * m) / im.width, (H - 2 * m) / im.height)
    raw = img2pdf.convert(data, layout_fun=lambda w, h, d: (W * MM, H * MM, im.width * k * MM, im.height * k * MM))
    with pikepdf.open(io.BytesIO(raw)) as p: info(p, title); p.save(path)
def card(pid, te, ta, ms, path):
    from postcard_fronts import art, upright
    from postcard_cards import back
    up = upright(pid); DP = 11.811; W, H = 156, 106; src = f'{ms}/{pid}.png'
    px = lambda mm: round(mm * DP)
    f = art(pid, (H / W) if up else (W / H), px(H if up else W), src=src)
    clean = art(pid, 2 / 3 if up else 1.5, px(100 if up else 150), src=src)
    b = Image.new('RGB', (px(W), px(H)), 'white'); k = Image.fromarray(back(te, ta, paper=(255, 255, 255)).astype('uint8')).resize((px(150), px(100)), Image.LANCZOS); b.paste(k, (px(3), px(3)))
    if up: f = f.rotate(90, expand=True)                    # both sides lie the same way on the sheet; the reader turns the front upright
    raw = img2pdf.convert([jpg(f), jpg(b, 90)], layout_fun=lambda w, h, d: (W * MM, H * MM, W * MM, H * MM))
    with pikepdf.open(io.BytesIO(raw)) as p:
        for n, pg in enumerate(p.pages):
            pg.TrimBox = [3 * MM, 3 * MM, 153 * MM, 103 * MM]; pg.BleedBox = [0, 0, W * MM, H * MM]
            if up and n == 0: pg.Rotate = 90
        info(p, te + ', postcard'); p.save(path)
    return clean
def one(a):
    kind, i, te, ta, ms, st, bm, sh = a; b = f'{OUT}{kind}__{i}__'; nm = f"{te.replace('’', '').replace('?', '').replace('&', 'and').replace(',', '')} - Farah Al-Helou"; o = []
    def put(n, ext, label, data=None):
        p = f'{b}{n}.{ext}'
        if data is not None: open(p, 'wb').write(data)
        o.append({'f': os.path.basename(p), 'kind': kind, 'id': i, 'name': f'{nm}{label}.{ext}', 'size': os.path.getsize(p)})
    if kind in ('painting', 'design') and i != 'd-sticker-sheet':
        im = Image.open(f'{ms}/{SRC.get(i, i)}.png').convert('RGB'); d = jpg(im); a4(im, d, te, b + '1.pdf'); put(1, 'pdf', ' (A4)'); put(2, 'jpg', '', d)
    elif kind == 'design':
        for n in (1, 2): subprocess.run(['pdftoppm', '-r', '400', '-f', str(n), '-l', str(n), '-singlefile', '-png', sh, f'{b}p{n}'], check=True)
        ims = [Image.open(f'{b}p{n}.png').convert('RGB') for n in (1, 2)]; raw = img2pdf.convert([jpg(x, 92, 400) for x in ims], layout_fun=lambda w, h, d: (148 * MM, 210 * MM, 148 * MM, 210 * MM))
        with pikepdf.open(io.BytesIO(raw)) as p: info(p, te); p.save(b + '1.pdf')
        for n in (1, 2): os.remove(f'{b}p{n}.png')
        put(1, 'pdf', '')
    elif kind == 'postcard': c = card(i, te, ta, ms, b + '1.pdf'); put(1, 'pdf', ' (postcard 15x10 cm with bleed)'); put(2, 'jpg', ' (front)', jpg(c))
    elif kind == 'sticker': put(1, 'png', ' (sticker)', open(f'{st}/{i}.png', 'rb').read())
    elif kind == 'bookmark': put(1, 'pdf', ' (bookmark 6x20 cm with bleed)', open(f'{bm}/{i}.pdf', 'rb').read())
    return o
if __name__ == '__main__':
    ms, st, bm, sh = [os.path.abspath(x) for x in sys.argv[1:5]]; only = sys.argv[5:]; os.makedirs(OUT, exist_ok=True)
    s = open(R + 'web/assets/js/catalog.js', encoding='utf8').read()
    P = re.findall(r"\['(painting|postcard|sticker|design|bookmark)', '([^']+)', '([^']+)', '([^']+)'(?:, '[a-z]+')?\]", s)
    todo = [(k, i, te, ta, ms, st, bm, sh) for k, i, te, ta in P if not only or k in only]
    L = json.load(open(OUT + 'list.json'))['files'] if only and os.path.exists(OUT + 'list.json') else []
    L = [x for x in L if x['kind'] not in only]
    with ProcessPoolExecutor(4) as ex:
        for o in ex.map(one, todo): L += o
    v = hashlib.sha256(json.dumps(L, sort_keys=True).encode()).hexdigest()[:12]      # sale.js imports a list once
    json.dump({'v': v, 'files': L}, open(OUT + 'list.json', 'w'), ensure_ascii=False, indent=0)
    print(len(todo), 'pieces,', len(L), 'files,', round(sum(x['size'] for x in L) / 1e6), 'MB, largest', round(max(x['size'] for x in L) / 1e6, 1), 'MB')
