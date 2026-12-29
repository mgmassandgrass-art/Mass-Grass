#!/usr/bin/env python3
"""Writes the image fields of every product (extra.gallery, extra.mock, extra.back) into web/assets/js/catalog.js, between
the markers `/* image fields: begin */` and `/* image fields: end */`, from the files the image tools made:
painting_rooms.py (pf-<id>-wall / -shelf), postcard_cards.py (pcd-*, pcb-*), postcard_fronts.py (cf-*, cs-*), stamp_images.py (stamp-gaza-*).
Run after them:  python3 tools/catalog_images.py
"""
import os, re, json, glob
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
A = R + 'web/assets/'; CAT = A + 'js/catalog.js'
ROOMN = {'wall-l': ('on a wall', 'على الحائط'), 'wall-p': ('on a wall by the window', 'على حائط قرب النافذة'),
         'mk-bench': ('on a bench', 'على مقعد خشبي'), 'mk-bed': ('over a bed', 'فوق السرير'), 'mk-desk': ('on a desk', 'على مكتب'),
         'held-4x5': ('held up', 'بين يدين'), 'held-1x1': ('held up', 'بين يدين')}
WHERE = {'wall': ('on a wall', 'على الحائط'), 'shelf': ('standing on a shelf', 'على الرف')}
SHEET = ['s-lemons', 's-pomegranate', 's-kaak', 's-olives', 's-jaffa', 's-whale']   # the stickers on the sheet photo sh-sk

def wid(f): return Image.open(A + f).width
def sizes(prefix):
    """all files prefix-<w>.webp, smallest first -> (src of the largest, srcset)"""
    fs = sorted(glob.glob(A + prefix + '-[0-9]*.webp'), key=lambda p: int(re.search(r'-(\d+)\.webp$', p).group(1)))
    fs = [os.path.basename(p) for p in fs]
    return 'assets/' + fs[-1], ', '.join(f'assets/{f} {wid(f)}w' for f in fs)
def item(src, en, ar, role, srcset=None):
    d = {'src': src, 'alt_en': en, 'alt_ar': ar, 'role': role}
    if srcset and ',' in srcset: d['srcset'] = srcset
    return d

def dump(IMG):
    """one product per line, so a change shows as one line in a diff"""
    out = []
    for k, v in IMG.items():
        rows = [f'    {json.dumps(i)}: ' + json.dumps(f, ensure_ascii=False, separators=(',', ':')) for i, f in v.items()]
        out.append(f'  {json.dumps(k)}: {{\n' + ',\n'.join(rows) + '\n  }')
    return '{\n' + ',\n'.join(out) + '\n}'

def main():
    s = open(CAT, encoding='utf8').read()
    prods = re.findall(r"\['(painting|postcard|sticker|design|bookmark)', '([^']+)', '([^']+)', '([^']+)'(?:, '([a-z]+)')?\]", s)
    IMG = {'painting': {}, 'postcard': {}, 'sticker': {}, 'design': {}, 'bookmark': {}, 'stamp': {}}
    for kind, pid, te, ta, shape in prods:
        if kind == 'painting':
            g = [item(f'assets/{pid}.webp', f'{te}, watercolour by Farah Al-Helou', f'{ta}، لوحة مائية لفرح الحلو', 'art', f'assets/t-{pid}.webp {wid("t-" + pid + ".webp")}w, assets/{pid}.webp {wid(pid + ".webp")}w')]
            for room, (en, ar) in WHERE.items():
                if os.path.exists(A + f'pf-{pid}-{room}.webp'): g.append(item(f'assets/pf-{pid}-{room}.webp', f'{te}, framed {en}', f'{ta}، في إطار {ar}', 'mock'))
            IMG[kind][pid] = {'gallery': g, 'mock': g[1]['src'] if len(g) > 1 else None}
        elif kind == 'postcard':
            if not os.path.exists(A + f'pcb-{pid}-1200.webp'): continue
            d, dss = sizes(f'pcd-{pid}'); b, _ = sizes(f'pcb-{pid}')
            g = [item(f'assets/cf-{pid}.webp', f'{te}, the front of the postcard', f'{ta}، وجه البطاقة', 'front', f'assets/cs-{pid}.webp {wid("cs-" + pid + ".webp")}w, assets/cf-{pid}.webp {wid("cf-" + pid + ".webp")}w'),
                 item(b, f'{te}, the back of the postcard', f'{ta}، ظهر البطاقة', 'back'),
                 item(d, f'{te}, the postcard on a desk over its back', f'{ta}، البطاقة على مكتب فوق ظهرها', 'mock', dss)]
            IMG[kind][pid] = {'gallery': g, 'mock': d, 'back': b}
        elif kind == 'sticker':
            g = [item(f'assets/{pid}.webp', f'{te}, sticker', f'{ta}، ملصق', 'art')]
            if pid in SHEET: g.append(item('assets/sh-sk.webp', 'Farah\'s stickers printed on one sheet', 'ملصقات فرح مطبوعة على ورقة واحدة', 'mock'))
            IMG[kind][pid] = {'gallery': g}    # no hover scene: stickers show themselves
        elif kind == 'bookmark':
            IMG[kind][pid] = {'gallery': [item(f'assets/{pid}.webp', f'{te}, both sides of the bookmark', f'{ta}، وجها الفاصل', 'art'), item(f'assets/{pid}-f.webp', f'{te}, the front', f'{ta}، الوجه', 'front'),
                                          item(f'assets/{pid}-b.webp', f'{te}, the back', f'{ta}، الظهر', 'back')]}
        elif pid == 'd-sticker-sheet':
            IMG[kind][pid] = {'gallery': [item(f'assets/{pid}.webp', f'{te}, the two sheets', f'{ta}، الورقتان', 'art')] + [item(f'assets/{pid}-{n}.webp', f'{te}, sheet {n}', f'{ta}، الورقة {n}', 'detail') for n in (1, 2)]}
        elif kind == 'design':
            IMG[kind][pid] = {'gallery': [item(f'assets/{pid}.webp', f'{te}, watercolour by Farah Al-Helou', f'{ta}، رسمة مائية لفرح الحلو', 'art')]}
    if os.path.exists(A + 'stamp-gaza-front.webp'):
        IMG['stamp']['stamp-gaza'] = {'gallery': [item('assets/stamp-gaza-front.webp', 'Gaza stamp, decorative', 'طابع غزة، للزينة', 'front'),
                                                  item('assets/stamp-gaza-detail.webp', 'Gaza stamp, the perforated edge up close', 'طابع غزة، الحافة المثقبة عن قرب', 'detail')]}
    block = ('/* image fields: begin (written by tools/catalog_images.py; do not edit by hand) */\n'
             '/* extra.gallery [{src, alt_en, alt_ar, role, srcset?}], extra.mock (hover scene), extra.back (postcard back), per kind and id.\n'
             '   MG_IMG stays on window so pages can fill these fields into products that come from the server without them. */\n'
             'window.MG_IMG = ' + dump(IMG) + ';\n'
             '(function () {\n  var I = window.MG_IMG;\n  (window.MG_DEFAULT.products || []).forEach(function (p) {\n'
             '    var f = I[p.kind] && I[p.kind][p.id]; if (!f) return; p.extra = p.extra || {};\n'
             '    if (f.gallery && !p.extra.gallery) p.extra.gallery = f.gallery; if (f.mock && !p.extra.mock) p.extra.mock = f.mock; if (f.back && !p.extra.back) p.extra.back = f.back;\n'
             '  });\n})();\n/* image fields: end */\n')
    if '/* image fields: begin' in s:
        s = re.sub(r'/\* image fields: begin.*?/\* image fields: end \*/\n', lambda m: block, s, flags=re.S)
    else:
        s = s.rstrip('\n') + '\n' + block
    open(CAT, 'w', encoding='utf8').write(s)
    print({k: len(v) for k, v in IMG.items()})

if __name__ == '__main__': main()
