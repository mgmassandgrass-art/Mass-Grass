#!/usr/bin/env python3
"""The shop's pictures of the bookmarks and the sticker sheets: both sides together (a soft shadow, no background), and each side alone.
  python3 -I tools/sale/extras_images.py BOOKMARKS_DIR SHEETS_PDF"""
import os, sys, subprocess, tempfile
from PIL import Image, ImageFilter
A = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))) + '/web/assets/'
def lay(sheets, H, W, out):
    """two sheets, the second a little behind and to the side, each slightly turned"""
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    for s, x, y, r in sheets:
        k = s.convert('RGBA').rotate(r, Image.BICUBIC, expand=True); a = k.getchannel('A'); px, py = round(x * W - k.width / 2), round(y * H - k.height / 2)
        for dy, bl, o in ((round(H * .012), H * .012, .30), (round(H * .003), H * .003, .20)):
            sh = Image.new('L', (W, H), 0); sh.paste(a, (px, py + dy)); sh = sh.filter(ImageFilter.GaussianBlur(bl)).point(lambda v: round(v * o))
            im = Image.alpha_composite(im, Image.merge('RGBA', [Image.new('L', (W, H), c) for c in (70, 52, 30)] + [sh]))
        t = Image.new('RGBA', (W, H), (0, 0, 0, 0)); t.paste(k, (px, py)); im = Image.alpha_composite(im, t)
    im.save(A + out + '.webp', quality=86, method=6); im.resize((W * 640 // max(W, H), H * 640 // max(W, H)), Image.LANCZOS).save(A + 't-' + out + '.webp', quality=84, method=6)
if __name__ == '__main__':
    bm, sh = sys.argv[1:3]
    for i in ('bm-tent', 'bm-boat', 'bm-fishers'):
        f, b = [Image.open(f'{bm}/{i}-{n}.png').convert('RGB') for n in ('front', 'back')]
        e = round(f.width * 3 / 66); f, b = [x.crop((e, e, x.width - e, x.height - e)) for x in (f, b)]          # cut along the trim
        for x, n in ((f, 'f'), (b, 'b')): k = x.copy(); k.thumbnail((1400, 1400), Image.LANCZOS); k.save(A + f'{i}-{n}.webp', quality=86, method=6)
        s = [x.resize((round(1240 * x.width / x.height), 1240), Image.LANCZOS) for x in (b, f)]; lay([(s[0], .69, .5, -3), (s[1], .33, .5, 2.5)], 1400, 1150, i)
    t = tempfile.mkdtemp(); subprocess.run(['pdftoppm', '-r', '200', '-f', '1', '-l', '2', '-png', sh, t + '/s'], check=True)
    p = [Image.open(os.path.join(t, n)).convert('RGB') for n in sorted(os.listdir(t))]
    for n, x in enumerate(p, 1): k = x.copy(); k.thumbnail((1500, 1500), Image.LANCZOS); k.save(A + f'd-sticker-sheet-{n}.webp', quality=86, method=6)
    s = [x.resize((round(1060 * x.width / x.height), 1060), Image.LANCZOS) for x in p]; lay([(s[0], .67, .47, 4), (s[1], .35, .53, -3)], 1300, 1400, 'd-sticker-sheet')
