#!/usr/bin/env python3
"""Builds the reference-layout preview (step 3): every page shares one header, footer and script.

    python3 drafts/ref-home/_src/build.py

Writes the pages next to this folder (index.html, calendars.html, ...). Content comes from the shop's own
catalog (web/assets/js/catalog.js), the story (content/story.json) and the Gaza stories. Nothing here talks to
a server: the bag, support and payment are stand-ins.
"""
import html, json, os, subprocess, re, sys
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.dirname(HERE)
ROOT = os.path.abspath(os.path.join(OUT, '..', '..'))
CAT = json.loads(subprocess.check_output(['node', os.path.join(HERE, 'catalog.cjs')]))
STORY = json.load(open(os.path.join(ROOT, 'content', 'story.json')))
PRICES = CAT['prices']
PROD = CAT['products']
KIND = {k: [p for p in PROD if p['kind'] == k] for k in ('painting', 'postcard', 'sticker')}
CAT_IMG = CAT.pop('_img', {})
ASSETS = os.path.join(ROOT, 'web', 'assets')
WEB = '--web' in sys.argv   # write the real site's page sources (web/_src/pages) instead of the standalone preview
WEB_PAGES = []


def e(s):
    return html.escape(s, quote=True)


def t(ar, en, tag='span', cls='', extra=''):
    """A bilingual run: Arabic in the page, English in data-en (swapped by ref.js)."""
    c = f' class="{cls}"' if cls else ''
    return f'<{tag}{c}{extra} data-en="{e(en)}">{ar}</{tag}>'


def tt(ar, en):
    """Bilingual text inside an element that already exists (returns the attribute + text)."""
    return f' data-en="{e(en)}">{ar}'


def has(path):
    return os.path.exists(os.path.join(ASSETS, path))


def pad(n):
    return f'{n:02d}'


def piece_url(kind, pid):
    return f'piece.html?k={kind}&amp;id={pid}' if WEB else f'piece-{kind}-{pid}.html'


# ------------------------------------------------------------------ shared parts

NAV = [
    ('calendars', 'calendars.html', 'التقاويم', 'Calendars', True),
    ('paintings', 'paintings.html', 'اللوحات', 'Paintings', False),
    ('stickers', 'stickers.html', 'الملصقات', 'Stickers', False),
    ('postcards', 'postcards.html', 'البطاقات البريدية', 'Postcards', False),
    ('designs', '#', 'تصاميم متنوعة', 'More designs', False),
    ('commission', '#', 'اطلبوا تصميمًا', 'Request a design', False),
]

if WEB:
    NAV = [('calendars', 'calendar.html', 'التقاويم', 'Calendars', True)] + [x for x in NAV[1:4]] + [
        ('designs', 'designs.html', 'تصاميم متنوعة', 'More designs', False),
        ('commission', 'commission.html', 'اطلبوا تصميمًا', 'Request a design', False)]

SVG = {
    'heart': '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
    'cup': '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 9h1.5a2.5 2.5 0 0 1 0 5H16"/></svg>',
    'ig': '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="12" cy="12" r="3.6"/><circle cx="17" cy="7" r=".6"/></svg>',
    'fb': '<svg viewBox="0 0 24 24"><path d="M14 8h2V5h-2.5A3.5 3.5 0 0 0 10 8.5V11H8v3h2v6h3v-6h2.5l.5-3h-3V9a1 1 0 0 1 1-1z"/></svg>',
    'wa': '<svg viewBox="0 0 24 24"><path d="M4.5 19.5l1.2-3.6A7.5 7.5 0 1 1 8.6 18.6z"/><path d="M9.5 9.2c.3 2.2 2.6 4.6 5 5"/></svg>',
    'mail': '<svg viewBox="0 0 24 24"><rect x="4" y="6" width="16" height="12"/><path d="M4 7l8 6 8-6"/></svg>',
    'prev': '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
    'next': '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
}


def nav_link(item, cur, chip=False):
    key, href, ar, en, dot = item
    on = ' on' if key == cur else ''
    soon = ' data-soon' if href == '#' else ''
    if key == 'commission':
        soon += ' data-req'
    aria = ' aria-current="page"' if key == cur else ''
    if dot:
        return f'<a href="{href}" class="{on.strip()}"{soon}{aria}><i class="dot" aria-hidden="true"></i>{t(ar, en)}</a>'
    return f'<a href="{href}"{" class=on" if on else ""}{soon}{aria} data-en="{e(en)}">{ar}</a>'


def lang_btn():
    return '<button type="button" class="lang" id="lang" aria-label="English">EN</button>'


def header_full(cur):
    nav = '\n      '.join(nav_link(i, cur) for i in NAV)
    chips = '\n    '.join([f'<a href="index.html"{" class=on" if cur == "home" else ""} data-en="Home">الرئيسية</a>']
                          + [nav_link(i, cur, True) for i in NAV]
                          + [f'<a href="story.html"{" class=on" if cur == "story" else ""} data-en="The story">الحكاية</a>'])
    return f'''<header class="hd" id="hd">
  <div class="hd-row">
    <a class="brand" href="index.html" aria-label="Mass &amp; Grass"><span class="logo" aria-hidden="true"></span></a>
    <nav class="hd-nav" aria-label="الأقسام" data-en-label="Sections">
      {nav}
    </nav>
    <div class="hd-cta">
      <a href="story.html" class="hd-story{' on' if cur == 'story' else ''}" data-en="The story">الحكاية</a>
      {lang_btn()}
      <button type="button" class="btn ink sm bagb" id="bag" data-mock>{t('السلة', 'Bag')} <b id="bagn">0</b></button>
    </div>
  </div>
  <nav class="chips" aria-label="الأقسام" data-en-label="Sections">
    {chips}
  </nav>
</header>'''


def ann():
    """The thin bar above inner pages (reference: 45px, the limited edition and its countdown)."""
    return f'''<div class="ann">
  <a href="calendars.html" class="ann-in">
    <span class="ann-chip" data-en="New">جديد</span>
    <img src="assets/t-v2-00.webp" alt="" width="22" height="31">
    <b data-en="The 2027 calendars">تقاويم 2027</b>
    <span class="ann-sep" aria-hidden="true"></span>
    <span class="ann-q" data-en="2027 begins in">تبدأ 2027 بعد</span>
    <b class="ann-cd" data-cdt>00</b>
    <span class="ann-go" data-en="See them">اكتشفوها</span>
  </a>
</div>'''


def header_xc():
    links = [('bottles', 'القوارير', 'Bottles'), ('three', 'التقاويم الثلاثة', 'The three'),
             ('gaza', 'أماكن من غزة', 'Places in Gaza'), ('palestine', 'فلسطين', 'Palestine'),
             ('more', 'ملصقات وبطاقات', 'Stickers and cards'), ('how', 'طريقة الطلب', 'How to order')]
    nav = ''.join(f'<a href="#{k}" data-en="{e(en)}">{ar}</a>' for k, ar, en in links)
    return f'''<header class="xc-top" id="hd">
  <div class="xc-row">
    <a class="brand" href="index.html" aria-label="Mass &amp; Grass"><span class="logo" aria-hidden="true"></span></a>
    <nav class="xc-nav" aria-label="أقسام الصفحة" data-en-label="On this page">{nav}</nav>
    <div class="xc-cta">
      <span class="xc-cd"><i class="dot" aria-hidden="true"></i><b data-cdt>00</b></span>
      {lang_btn()}
      <a href="#order" class="btn ink sm" data-en="Order now">اطلبوا الآن</a>
    </div>
  </div>
</header>'''


def header_pc(back_href, back_ar, back_en):
    return f'''<header class="pc-top" id="hd">
  <div class="pc-row">
    <a class="brand" href="index.html" aria-label="Mass &amp; Grass"><span class="logo" aria-hidden="true"></span></a>
    <div class="pc-cta">
      <a href="{back_href}" class="pc-back"><i aria-hidden="true">→</i>{t(back_ar, back_en)}</a>
      {lang_btn().replace('class="lang"', 'class="lang wide"').replace('>EN<', ' data-full>English<')}
    </div>
  </div>
</header>'''


FOOT_LINKS = [('index.html#cols', 'المجموعات', 'Collections'), ('calendars.html', 'التقاويم', 'Calendars'),
              ('paintings.html', 'اللوحات', 'Paintings'), ('stickers.html', 'الملصقات', 'Stickers'),
              ('postcards.html', 'البطاقات البريدية', 'Postcards'), ('gaza.html', 'أماكن من غزة', 'Places in Gaza'),
              ('book.html', 'الكتاب', 'The book'), ('story.html', 'الحكاية', 'The story')]


def footer_full():
    links = '\n        '.join(f'<a href="{h}" data-en="{e(en)}">{ar}</a>' for h, ar, en in FOOT_LINKS)
    return f'''<footer class="ft">
  <div class="ft-in">
    <div class="ft-brand">
      <span class="logo" aria-hidden="true"></span>
      <p data-en="Watercolours painted in Gaza, and the stories they carry to the world.">ألوان مائية تُرسم في غزة، وحكايات تحملها إلى العالم.</p>
    </div>
    <div class="ft-links">
      <div class="ft-col">
        <h4 data-en="Browse">تصفّحوا</h4>
        {links}
      </div>
      <div class="ft-col">
        <h4 data-en="Support the studio">ادعموا المرسم</h4>
        <p data-en="Your support, or a piece you take home, keeps the studio in Gaza painting.">دعمكم، أو قطعة تقتنونها، يبقي المرسم في غزة يرسم.</p>
        <div class="ft-sup">
          <a href="#" class="sup up-coral" data-mock><span class="smk">{SVG['heart']}</span><span class="sc"><strong data-en="Donate directly">تبرّعوا مباشرة</strong><span data-en="Coming soon">قريبًا</span></span><span class="sa" aria-hidden="true"></span></a>
          <a href="#" class="sup up-yellow" data-mock><span class="smk">{SVG['cup']}</span><span class="sc"><strong data-en="Buy us a coffee">اشتروا لنا قهوة</strong><span data-en="Ko-fi, soon">Ko-fi، قريبًا</span></span><span class="sa" aria-hidden="true"></span></a>
        </div>
      </div>
      <div class="ft-col">
        <h4 data-en="Follow and write to us">تابعونا وراسلونا</h4>
        <p data-en="See what is new, or write to us directly.">تابعوا الجديد، أو راسلونا مباشرة.</p>
        <div class="ft-soc">
          <a href="#" data-mock>{SVG['ig'].replace('<svg ', '<svg aria-hidden="true" ')}<span>Instagram</span></a>
          <a href="#" data-mock>{SVG['fb'].replace('<svg ', '<svg aria-hidden="true" ')}<span>Facebook</span></a>
          <a href="#" data-mock>{SVG['wa'].replace('<svg ', '<svg aria-hidden="true" ')}<span data-en="WhatsApp">واتساب</span></a>
          <a href="#" data-mock>{SVG['mail'].replace('<svg ', '<svg aria-hidden="true" ')}<span data-en="E-mail">البريد</span></a>
        </div>
      </div>
    </div>
  </div>
  <div class="ft-bot"><span>© Mass &amp; Grass 2026</span><span data-en="Painted in Gaza, so the story stays alive">رُسمت في غزة، لتبقى الحكاية حيّة</span></div>
</footer>'''


def footer_small():
    links = ''.join(f'<a href="{h}" data-en="{e(en)}">{ar}</a>' for h, ar, en in FOOT_LINKS[1:])
    return f'''<footer class="ft-s">
  <div class="ft-s-in">
    <p data-en="Watercolours painted in Gaza, and the stories they carry to the world.">ألوان مائية تُرسم في غزة، وحكايات تحملها إلى العالم.</p>
    <nav aria-label="الصفحات" data-en-label="Pages">{links}</nav>
    <small>© Mass &amp; Grass 2026</small>
  </div>
</footer>'''


def about(eye_ar, eye_en, h_ar, h_en, paras, idx=None):
    """The two rows at the end of every page: about the collection, and an index of its pieces (or questions)."""
    body = ''.join(f'<p data-en="{e(en)}">{ar}</p>' for ar, en in paras)
    second = idx if idx else ''
    return f'''<section class="about" aria-label="عن المجموعة" data-en-label="About the collection">
  <details>
    <summary><span class="ab-eye" data-en="{e(eye_en)}">{eye_ar}</span><b data-en="{e(h_en)}">{h_ar}</b><i class="pm" aria-hidden="true"></i></summary>
    <div class="ab-body">{body}</div>
  </details>
  {second}
</section>'''


def index_row(items):
    """'Everything on this page: N' with the list of names, linked to each piece page."""
    li = ''.join(f'<li><a href="{h}" data-en="{e(en)}">{ar}</a></li>' for h, ar, en in items)
    n = len(items)
    return f'''<details>
    <summary><span class="ab-eye" data-en="Index">الفهرس</span><b data-en="Every piece on this page: {n}">كل القطع في هذه الصفحة: {n}</b><i class="pm" aria-hidden="true"></i></summary>
    <ul class="ab-idx">{li}</ul>
  </details>'''


def road(who):
    """a painted road between two sections, with a figure from Farah's paintings on it (web/assets/js/roads.js)"""
    return f'<div class="rdx" data-road="{who}" aria-hidden="true"></div>'


def page(name, cur, title_ar, title_en, desc, body, layout='full', back=None, scripts=''):
    if WEB:
        WEB_PAGES.append((name, body))
        return name
    if layout == 'full':
        top = (ann() + '\n' if cur != 'home' else '') + header_full(cur)
        foot = footer_full()
    elif layout == 'xc':
        top, foot = header_xc(), footer_small()
    else:
        top = ann() + '\n' + header_pc(*back)
        foot = footer_small()
    doc = f'''<!DOCTYPE html>
<html lang="ar" dir="rtl" data-page="{cur}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title_ar)}</title>
<meta name="claude:search" content="{e(desc)}">
<meta name="robots" content="noindex">
<link rel="icon" href="assets/logo.svg" type="image/svg+xml">
<link rel="stylesheet" href="ref.css">
<link rel="stylesheet" href="pages.css">
<link rel="stylesheet" href="glass.css">
<link rel="stylesheet" href="assets/css/roads.css">
<script>document.documentElement.classList.add('js')</script>
</head>
<body data-title-en="{e(title_en)}">
<a class="skip" href="#main" data-en="Skip to content">انتقلوا إلى المحتوى</a>
{top}
<main id="main">
{body}
</main>
{foot}
<div class="toast" id="toast" role="status" aria-live="polite"></div>
<div class="lb" id="lb" hidden><button type="button" class="lb-x" aria-label="إغلاق" data-en-label="Close"></button><figure><img alt=""><figcaption></figcaption></figure></div>
<link rel="stylesheet" href="thmanyah.css">
<script src="ref.js" defer></script>
<script src="assets/js/roads.js" defer></script>
</body>
</html>
'''
    open(os.path.join(OUT, name), 'w').write(doc)
    return name


def btn_add(kind, pid, ar='أضيفوها إلى السلة', en='Add to bag', cls='btn ink'):
    if WEB:   # the real bag in core.js: data-add=<kind> with data-id (data-cal for a calendar)
        idattr = f'data-cal="{pid}"' if kind == 'calendar' else f'data-id="{pid}"'
        return f'<button type="button" class="{cls}" data-add="{kind}" {idattr} data-en="{e(en)}">{ar}</button>'
    return f'<button type="button" class="{cls}" data-add="{kind}:{pid}" data-en="{e(en)}">{ar}</button>'


def print_link(cal, ar='اطلبوه مطبوعًا', en='Order it printed', cls='btn ghost'):
    """The printed copy goes through the real order page (country, shipping); the preview has none."""
    return f'<a class="{cls}" href="buy.html?cal={cal}&amp;fmt=print" data-en="{e(en)}">{ar}</a>' if WEB else ''


def price(kind):
    return f'{{{{P:{kind}}}}}' if WEB else f'€{PRICES[kind]}'


# ------------------------------------------------------------------ home

def home_scenes():
    """The home's collections, one scene at a time (after the reference's hero): every collection comes in and answers the
    pointer in its own way. Stickers peel, postcards turn to their backs, paintings open as a fan, the calendars turn their
    months, and a mixed table. Places are % of the stage; --w is the width in % of it, --r the tilt, --k the turn to come in."""
    by = {(k, p['id']): p for k in KIND for p in KIND[k]}

    def it(x, y, w, r, k, href, ar, en, inner, cls=''):
        return (f'<a class="hc-i {cls}" href="{href}" draggable="false" style="left:{x}%;top:{y}%;--w:{w};--r:{r}deg;--k:{k}" '
                f'aria-label="{e(ar)}" data-en-label="{e(en)}"><span class="hc-a"><span class="hc-b">{inner}</span></span></a>')

    def piece(kind, pid, x, y, w, r, k, inner, cls=''):
        p = by[(kind, pid)]
        return it(x, y, w, r, k, piece_url(kind, pid), p['title_ar'], p['title_en'], inner, cls)

    def stk(pid, x, y, w, r, k):
        f = (by[('sticker', pid)].get('extra') or {}).get('shape', 'die')
        return piece('sticker', pid, x, y, w, r, k, peel(f'{pid}.webp', f), 'k-stk')

    def card(pid, x, y, w, r, k):
        return piece('postcard', pid, x, y, w, r, k,
                     f'<span class="pk-flip"><span class="pk-face"><img src="assets/cs-{pid}.webp" alt="" loading="lazy" draggable="false"></span>'
                     f'<span class="pk-face pk-back"><img src="assets/pcb-{pid}-1200.webp" alt="" loading="lazy" draggable="false"></span></span>', 'k-card')

    def art(pid, x, y, w, r, k, cls=''):
        return piece('painting', pid, x, y, w, r, k, glass_pic(f't-{pid}.webp'), 'k-art ' + cls)

    def cal(pre, ms, href, ar, en, x, y, w, r, k):
        im = lambda m, c: f'<span class="hc-pg {c}"><img src="assets/{pre}-{m}.webp" alt="" loading="lazy" draggable="false"></span>'
        w0, h0 = pic_size(f'{pre}-{ms[0]}.webp')
        return it(x, y, w, r, k, href, ar, en,
                  f'<span class="hc-pgs" data-ms="{" ".join(ms)}" data-pre="{pre}" style="aspect-ratio:{w0}/{h0}">{im(ms[1], "un")}{im(ms[0], "up")}</span>', 'k-cal')

    n = {k: len(KIND[k]) for k in ('painting', 'sticker', 'postcard')}
    book = glass_pic('book/cover.webp')
    scenes = [
        ('stk', 'stickers.html', 'الملصقات', 'Stickers', f'{n["sticker"]} ملصقًا', f'{n["sticker"]} stickers',
         stk('s-lemons', 3, 7, 16, -7, 0) + stk('s-olives', 28, 2, 17, 5, 1) + stk('s-kaak', 54, 6, 16, -4, 2) + stk('s-pomegranate', 79, 3, 17, 7, 3)
         + stk('s-jug', 14, 37, 15, 6, 4) + stk('s-jaffa', 41, 34, 18, -5, 5) + stk('s-whale', 68, 37, 17, 4, 6)
         + stk('s-cactus', 2, 69, 17, 5, 7) + stk('s-coast', 30, 70, 14, -6, 8) + stk('girl-bike', 53, 69, 17, 4, 9) + stk('s-family', 79, 70, 17, -4, 10)),
        ('card', 'postcards.html', 'البطاقات البريدية', 'Postcards', f'{n["postcard"]} بطاقة', f'{n["postcard"]} cards',
         card('hero', 1, 10, 31, -5, 0) + card('dovegirl', 34, 4, 31, 3, 1) + card('hill', 67, 11, 31, 6, 2)
         + card('house', 4, 54, 31, 4, 3) + card('pflower', 36, 50, 31, -3, 4) + card('waves', 68, 56, 30, -6, 5)),
        ('art', 'paintings.html', 'اللوحات', 'Paintings', f'{n["painting"]} لوحة', f'{n["painting"]} paintings',
         art('deirbalah', 32.5, 13, 35, -30, 0, 'f1') + art('seafish', 32.5, 11, 35, 30, 1, 'f5') + art('pmoonsleep', 32.5, 12, 35, -15, 2, 'f2')
         + art('alley', 32.5, 12, 35, 15, 3, 'f4') + art('sparklers', 32.5, 8, 35, 0, 4, 'f3 front')),
        ('cal', 'calendars.html', 'تقاويم 2027', 'Calendars 2027', 'ثلاثة تقاويم', 'three calendars',
         cal('ps', ['06', '07', '09', '04'], 'calendars.html#palestine', 'فلسطين عبر الزمان', 'Palestine through time', 8, 22, 26, -6, 0)
         + cal('gz', ['10', '11', '12', '08'], 'gaza.html', 'أماكن من غزة', 'Places in Gaza', 67, 19, 23, 6, 1)
         + cal('v2', ['01', '02', '03', '04'], 'calendars.html#bottles', 'أشياء نحفظها في قوارير', 'Things kept in bottles', 35, 13, 30, 0, 2)),
        ('mix', '#cols', 'المنوّعات', 'A bit of everything', 'من كل مجموعة قطعة', 'one of each',
         art('pmoon', 5, 8, 27, -7, 0) + card('boattop', 63, 5, 35, 6, 1)
         + cal('v2', ['05', '06', '08', '10'], 'calendars.html#bottles', 'أشياء نحفظها في قوارير', 'Things kept in bottles', 69, 42, 24, -5, 2)
         + it(33, 15, 32, 2, 3, 'book.html', 'صفر نفايات وأجدادنا الفلسطينيون', 'Zero Waste & Our Palestinian Ancestors', book, 'k-art')
         + stk('s-kaak', 12, 66, 17, 6, 4) + stk('s-jaffa', 53, 70, 17, -8, 5)),
    ]
    st = ''.join(f'<div class="hc hc-{k}{" on" if i == 0 else ""}" data-i="{i}">{x}</div>' for i, (k, u, a, en, ca, ce, x) in enumerate(scenes))
    cap = ''.join(f'<a href="{u}" class="hs-cap"{"" if i == 0 else " hidden"}><span class="hs-eye" data-en="From the collections">من المجموعات</span>'
                  f'<b data-en="{e(en)}">{a}</b><i data-en="{ce}">{ca}</i><em data-en="See the collection">تصفّحوا المجموعة</em></a>'
                  for i, (k, u, a, en, ca, ce, x) in enumerate(scenes))
    dots = ''.join(f'<button type="button" class="hs-dot{" on" if i == 0 else ""}" data-i="{i}" aria-pressed="{"true" if i == 0 else "false"}" '
                   f'aria-label="{a}" data-en-label="{e(en)}"></button>' for i, (k, u, a, en, ca, ce, x) in enumerate(scenes))
    return (f'    <div class="hs" id="hs">\n      <div class="hs-stage" id="hsstage">{st}</div>\n      <div class="hs-bar"><div class="hs-caps">{cap}</div>'
            f'<div class="hs-dots" id="hsdots" role="group" aria-label="المجموعات" data-en-label="Collections">{dots}</div></div>\n    </div>')


def glass_pic(f, cls=''):
    """A picture that fills its frame to the edge, under a thin sheet of glass (no white border)."""
    w, h = pic_size(f)
    return f'<span class="gl {cls}" style="aspect-ratio:{w}/{h}"><img src="assets/{f}" alt="" loading="lazy" draggable="false"></span>'


def home_cards():
    """The seven collections (the reference's cards: 2+1, 3, 1+2): a well with the pieces themselves, a number on its edge,
    the kind in the card's own accent. The pieces open out as the card arrives and answer the pointer."""
    n = {k: len(KIND[k]) for k in ('painting', 'sticker', 'postcard')}
    cut = lambda f, c: f'<img class="{c}" src="assets/{f}.webp" alt="" loading="lazy" draggable="false">'
    pc = lambda k, c: (f'<span class="{c} pcf"><span class="pk-flip"><span class="pk-face"><img src="assets/cs-{k}.webp" alt="" loading="lazy" draggable="false"></span>'
                       f'<span class="pk-face pk-back"><img src="assets/pcb-{k}-1200.webp" alt="" loading="lazy" draggable="false"></span></span></span>')
    stk = ''.join(f'<span class="sx" style="left:{x}%;top:{y}%;width:{w}%;rotate:{r}deg;--i:{i}">{peel(k + ".webp")}</span>' for i, (k, x, y, w, r) in enumerate([
        ('s-pomegranate', 5, 6, 29, -7), ('s-kaak', 37, 3, 27, 5), ('s-olives', 67, 6, 29, -5),
        ('s-jug', 7, 52, 26, 5), ('s-cactus', 36, 52, 29, -5), ('s-lemons', 69, 50, 26, 7)]))
    C = [
        ('big', 'paintings.html', '#25697a', 'gal', glass_pic('t-pmoonsleep.webp', 'l') + glass_pic('t-deirbalah.webp', 'r') + glass_pic('t-sparklers.webp', 'c'),
         'لوحات', 'Paintings', 'لوحات للطباعة والتأطير', 'Paintings to print and frame',
         f'{n["painting"]} لوحة مائية للبحر والأزقة والبيت، بملفات عالية الدقة.', f'{n["painting"]} watercolours of the sea, the alleys and home, as high-resolution files.'),
        ('', 'calendars.html#bottles', '#7c5f22', 'cuts', cut('cdp-04', 'l') + cut('cdp-07', 'r') + cut('cdp-01', 'c'),
         'تقويم', 'Calendar', 'أشياء نحفظها في قوارير', 'Things kept in bottles', 'تقويم المكتب لسنة 2027: قارورة لكل شهر.', 'The 2027 desk calendar: a bottle for every month.'),
        ('', 'calendars.html#palestine', '#5d6b2c', 'cuts two', cut('pdc-10', 'l') + cut('pdc-06', 'c'),
         'تقويم', 'Calendar', 'فلسطين عبر الزمان', 'Palestine through time', 'اثنا عشر مكانًا وحرفته، مكان لكل شهر.', 'Twelve places and their crafts, one for each month.'),
        ('', 'stickers.html', '#b03a24', 'stks', stk,
         'ملصقات', 'Stickers', 'ملصقات من البلاد', 'Stickers from home', 'ليمون وكعك وزيتون وإبريق الفخار، مقصوصة على حوافها.', 'Lemons, ka’ak, olives and the clay jug, cut along their edges.'),
        ('', 'postcards.html', '#2c6484', 'pcs', pc('boattop', 'l') + pc('dovegirl', 'r') + pc('hero', 'c'),
         'بطاقات', 'Postcards', 'البطاقات البريدية', 'Postcards', f'{n["postcard"]} لوحة على بطاقات، وعلى ظهرها كلمة من فرح.', f'{n["postcard"]} paintings as postcards, with Farah’s note on the back.'),
        ('', 'gaza.html', '#a04a22', 'cuts two', cut('gzc-08', 'l') + cut('gzc-10', 'c'),
         'تقويم', 'Calendar', 'أماكن من غزة', 'Places in Gaza', 'تقويم صغير لأماكن من غزة، وفي كل صفحة حكاية تُفتح.', 'A small calendar of places in Gaza; every page opens a story.'),
        ('big', 'book.html', '#6d5130', 'one', glass_pic('book/cover.webp'),
         'كتاب', 'The book', 'صفر نفايات وأجدادنا الفلسطينيون', 'Zero Waste & Our Palestinian Ancestors', 'نص نجلاء عبد اللطيف ورسوم فرح: كيف لم يُضِع أجدادنا شيئًا.', 'Text by Najla Abdellatif, drawings by Farah: how our grandparents wasted nothing.'),
    ]
    return ''.join(
        f'<a href="{u}" class="cc {b} reveal" style="--acc:{acc}"><div class="cc-pic"><div class="cmp cmp-{m}">{x}</div></div>'
        f'<div class="cc-body"><span class="cc-no">{pad(i + 1)}</span><span class="cc-k" data-en="{e(ken)}">{kar}</span><h3 data-en="{e(ten)}">{tar}</h3>'
        f'<span class="cc-rule" aria-hidden="true"></span><p data-en="{e(den)}">{dar}</p><span class="cc-go" data-en="Browse the collection">تصفّحوا المجموعة</span></div></a>'
        for i, (b, u, acc, m, x, kar, ken, tar, ten, dar, den) in enumerate(C))


def pic_size(f):
    from PIL import Image
    return Image.open(os.path.join(ASSETS, f)).size


def build_home():
    body = open(os.path.join(HERE, 'home.html')).read().replace('%CAL%', price('calendar')).replace('%HS%', home_scenes()).replace('%NP%', str(len(KIND['painting']))).replace('%NS%', str(len(KIND['sticker']))).replace('%CARDS%', home_cards())
    links = {
        'See the calendars': 'calendars.html', 'Order the calendar': 'calendars.html#order', 'All pieces': 'calendars.html',
        'Request a design': '#', 'Read the whole story': 'story.html',
    }
    for en, href in links.items():
        if href == '#':
            continue
        body = re.sub(r'<a href="#"([^>]*?) data-soon data-en="' + re.escape(en) + '"', f'<a href="{href}"\\1 data-en="{en}"', body)
    body = body.replace('<a href="#" data-soon data-en="All pieces">', '<a href="calendars.html" data-en="All pieces">')
    page('index.html', 'home', 'Mass & Grass · فن من غزة بالألوان المائية', 'Mass & Grass · watercolours from Gaza',
         'A preview of the Mass & Grass home page rebuilt on a reference layout: a white shop page in Arabic and English for '
         'watercolours painted in Gaza. It shows the 2027 calendars with a countdown, a turning row of collections, a grid '
         'of seven collection cards, the artist\'s story, questions and a dark footer.', body)


# ------------------------------------------------------------------ calendars (the reference's limited edition page)

def cal_tones(files, mix=.32):
    from PIL import Image
    import colorsys
    out = []
    for f in files:
        im = Image.open(os.path.join(ASSETS, f)).convert('RGB').resize((80, 110))
        px = list(im.getdata())
        sat = [p for p in px if colorsys.rgb_to_hsv(*[c / 255 for c in p])[1] > .3 and sum(p) > 150]
        if len(sat) >= 30: px = sat
        avg = [sum(c[i] for c in px) / len(px) for i in range(3)]
        out.append('#%02x%02x%02x' % tuple(round(p * (1 - mix) + c * mix) for p, c in zip((246, 241, 231), avg)))
    return out


def build_calendars():
    C, P, G = CAT['calendar'], CAT['palestine'], CAT['gaza']
    cp, gp = C['pages'], G['pages']
    mar = [p['n'][1] for p in cp[1:]]
    men = [p['n'][0] for p in cp[1:]]
    pp = P['pages']
    data = {
        'desk': [{'n': [mar[i], men[i]], 'q': [cp[i+1]['q'][1], cp[i+1]['q'][0]]} for i in range(12)],
        'pal': [{'n': [mar[i], men[i]], 'q': [pp[i+1]['n'][1], pp[i+1]['n'][0]]} for i in range(12)],
        'gaza': [{'n': [gp[i+1]['n'][1], gp[i+1]['n'][0]], 'q': [gp[i+1]['q'][1], gp[i+1]['q'][0]]} for i in range(12)],
    }
    bottles = ''.join(
        f'<li class="rg-b"><button type="button" data-i="{i}" aria-label="{e(mar[i])}" data-en-label="{e(men[i])}">'
        f'<img src="assets/bt-{pad(i+1)}.webp" alt="" width="250" height="360" draggable="false"></button></li>' for i in range(12))

    def stage(key, pre, w, h):
        """the calendar itself (a real photograph per month); ref.js takes its front page off"""
        return f'''<div class="cy-stage reveal xc-rv" id="cy-{key}" data-cy="{key}" data-pre="{pre}" tabindex="0" role="group" aria-label="التقويم، شهرًا بعد شهر" data-en-label="The calendar, month by month">
      <img class="cy-base" src="assets/{pre}-01.webp" alt="" width="{w}" height="{h}" draggable="false">
      <canvas class="cy-gl" aria-hidden="true"></canvas>
      <div class="cy-ctl">
        <button type="button" class="arr" data-d="-1" aria-label="الشهر السابق" data-en-label="Previous month">{SVG['prev']}</button>
        <span class="cy-at"><b>01</b> / 12</span>
        <button type="button" class="arr" data-d="1" aria-label="الشهر التالي" data-en-label="Next month">{SVG['next']}</button>
      </div>
    </div>'''

    def pages12(key, pre, w, h, tw, items):
        """the twelve pages under a calendar: a press opens the page large and turns the calendar to it"""
        return (f'<ol class="cy-pages reveal xc-rv" id="pg-{key}">' + ''.join(
            f'<li><button type="button" class="cy-pg{" is-on" if i == 0 else ""}" data-i="{i}" data-lb="assets/{pre}-{pad(i+1)}.webp" data-cap="{e(ar)}" data-en-cap="{e(en)}">'
            f'<img src="assets/{pre}-{pad(i+1)}.webp" srcset="assets/t-{pre}-{pad(i+1)}.webp {tw}w, assets/{pre}-{pad(i+1)}.webp {w}w" sizes="(max-width:860px) 30vw, 15vw" alt="" width="{w}" height="{h}" loading="lazy">'
            f'<span><b>{pad(i+1)}</b> <span data-en="{e(en)}">{ar}</span></span></button></li>' for i, (ar, en) in enumerate(items)) + '</ol>')

    def now(d):
        return (f'<p class="cy-now" aria-live="polite"><b class="cy-n">{d[0]["n"][0]}</b><span class="cy-q hand">{d[0]["q"][0]}</span></p>')
    names = [(mar[i], men[i]) for i in range(12)]
    chip = lambda ar, en: f'<span class="chip" data-en="{e(en)}">{ar}</span>'
    cd = '''<div class="cd" data-cd role="timer" aria-live="off">
    <span class="cd-c"><b data-k="d">00</b><small data-en="days">أيام</small></span>
    <span class="cd-c"><b data-k="h">00</b><small data-en="hours">ساعات</small></span>
    <span class="cd-c"><b data-k="m">00</b><small data-en="minutes">دقائق</small></span>
    <span class="cd-c"><b data-k="s">00</b><small data-en="seconds">ثوانٍ</small></span>
  </div>'''
    body = f'''<script type="application/json" id="caldata">{json.dumps(data, ensure_ascii=False)}</script>

<!-- the twelve bottles of the calendar stand round the year and turn with the scroll; a bottle under the pointer hangs its paper tag -->
<section class="rg" id="xtop" aria-labelledby="xch">
  <div class="rg-in">
    <div class="rg-txt reveal xc-rv">
      <span class="eye"><i class="dot" aria-hidden="true"></i><span class="yb" data-en="New · until the first day of 2027">جديد · حتى أول يوم في 2027</span><span class="ya" data-en="For the whole of 2027">لسنة 2027 كلها</span></span>
      <h1 class="disp" id="xch" data-en="Calendar 2027">تقويم 2027</h1>
      <p class="rg-sub hand" data-en="A bottle for every month">قارورة لكل شهر</p>
      <p class="xc-lead" data-en="Three calendars that Farah painted in Gaza: things kept in bottles, Palestine through time and space, and places in Gaza. As a PDF, or printed with its stand.">ثلاثة تقاويم رسمتها فرح في غزة: أشياء نحفظها في قوارير، وفلسطين عبر الزمان والمكان، وأماكن من غزة. ملفًا رقميًا، أو مطبوعًا مع حامله.</p>
      <div class="ctas"><a href="#order" class="btn ink" data-en="Order the calendars">اطلبوا التقاويم</a><a href="#bottles" class="btn ghost" data-en="See the calendars">تصفّحوا التقاويم</a></div>
    </div>
    <div class="rg-box" id="rg">
      <ul class="rg-list" id="rglist">{bottles}</ul>
      <b class="rg-mid" aria-hidden="true">2027</b>
      <svg class="rg-cord" aria-hidden="true"><path/><path/><path/></svg>
      <div class="rg-tag" id="rgtag" role="status"><i></i><b></b><span class="hand"></span></div>
    </div>
  </div>
</section>

<!-- 01 the desk calendar -->
{road('bottle')}

<section class="xc-sec cy" id="bottles" aria-labelledby="h01">
  <div class="cy-grid">
    {stage('desk', 'cdp', 1100, 1187)}
    <div class="xc-copy reveal xc-rv">
      <span class="xc-no"><b>01</b>{t('تقويم المكتب · A5', 'Desk calendar · A5')}</span>
      <h2 class="disp xc-h2" id="h01" data-en="Things kept in bottles">أشياء نحفظها في قوارير</h2>
      <p class="xc-lead" data-en="Farah painted something we keep for every month of 2027: a star, a heart, the sea. The weeks start on Saturday.">رسمت فرح لكل شهر من 2027 شيئًا نحفظه: نجمة، قلبًا، بحرًا. يبدأ الأسبوع يوم السبت.</p>
      {now(data['desk'])}
      <div class="ctas">{btn_add('calendar', 'calendar-2027', 'اطلبوا تقويم القوارير', 'Order the bottles calendar')}{print_link('calendar-2027')}</div>
      <p class="xc-price">{price('calendar')} PDF · {price('calendarPrint')} {t('مطبوعًا مع حامله', 'printed, with its stand')}</p>
    </div>
  </div>
  {pages12('desk', 'v2', 1100, 1545, 220, names)}
</section>

<!-- 02 Palestine -->
{road('cart')}

<section class="xc-sec cy" id="palestine" aria-labelledby="h02">
  <div class="cy-grid flip">
    {stage('pal', 'pdc', 1100, 1187)}
    <div class="xc-copy reveal xc-rv">
      <span class="xc-no"><b>02</b>{t('فلسطين · A5', 'Palestine · A5')}</span>
      <h2 class="disp xc-h2" id="h02" data-en="Palestine, through time and space">فلسطين، عبر الزمان والمكان</h2>
      <p class="xc-lead" data-en="The taboon, the sabat's passage and the old crafts: a month for each, set for 2027 with its holidays.">الطابون وممرّ الساباط والحِرف القديمة: شهر لكلٍّ منها، بتواريخ 2027 وأعيادها.</p>
      {now(data['pal'])}
      <div class="ctas">{btn_add('calendar', 'palestine-2027', 'اطلبوا تقويم فلسطين', 'Order the Palestine calendar')}{print_link('palestine-2027')}</div>
      <p class="xc-price">{price('calendar')} PDF · {price('calendarPrint')} {t('مطبوعًا مع حامله', 'printed, with its stand')}</p>
    </div>
  </div>
  {pages12('pal', 'ps', 1100, 1561, 240, names)}
</section>

<!-- 03 Places in Gaza -->
{road('boat')}

<section class="xc-sec cy" id="gaza" aria-labelledby="h03">
  <div class="cy-grid">
    {stage('gaza', 'gzc', 1100, 1187)}
    <div class="xc-copy reveal xc-rv">
      <span class="xc-no"><b>03</b>{t('تقويم صغير · 8 × 14 سم', 'Small calendar · 8 × 14 cm')}</span>
      <h2 class="disp xc-h2" id="h03" data-en="Places in Gaza">أماكن من غزة</h2>
      <p class="xc-lead" data-en="Each month a place in Gaza that Farah painted, and a QR code on every page that opens its story.">لكل شهر مكان من غزة رسمته فرح، وعلى كل صفحة رمز QR يفتح حكايتها.</p>
      {now(data['gaza'])}
      <div class="ctas">{btn_add('calendar', 'gaza-2027', 'اطلبوا أماكن من غزة', 'Order Places in Gaza')}{print_link('gaza-2027')}</div>
      <p class="xc-price">{price('calendar')} PDF · {price('calendarPrint')} {t('مطبوعًا مع حامله', 'printed, with its stand')}</p>
    </div>
  </div>
  {pages12('gaza', 'gz', 628, 1100, 206, [(x['n'][0], x['n'][1]) for x in data['gaza']])}
</section>

<!-- 04 how to order -->
<section class="xc-sec" id="how" aria-labelledby="h04">
  <div class="xc-head reveal xc-rv">
    <span class="xc-no"><b>04</b>{t('طريقة الطلب', 'How to order')}</span>
    <h2 class="disp xc-h2" id="h04" data-en="Three steps, and your year is ready">ثلاث خطوات، وسنتكم جاهزة</h2>
  </div>
  <ol class="xc-how">
    <li class="reveal xc-rv" style="--j:0"><b>01</b><h3 data-en="Choose your calendar">اختاروا تقويمكم</h3><p data-en="Bottles, Palestine or Places in Gaza: as a PDF to print, or printed and shipped with its stand.">القوارير أو فلسطين أو أماكن من غزة: ملفًا تطبعونه، أو مطبوعًا يصلكم مع حامله.</p></li>
    <li class="reveal xc-rv" style="--j:1"><b>02</b><h3 data-en="Pay by card or PayPal">ادفعوا بالبطاقة أو PayPal</h3><p data-en="The price includes everything. Printed copies show the shipping to your country before you pay.">السعر شامل. وللنسخة المطبوعة يظهر الشحن إلى بلدكم قبل الدفع.</p></li>
    <li class="reveal xc-rv" style="--j:2"><b>03</b><h3 data-en="Receive it">استلموه</h3><p data-en="The PDF reaches you at once, on the page and by e-mail; the printed calendar comes by post.">يصلكم الملف فورًا على الصفحة وبالبريد الإلكتروني، والمطبوع بالبريد.</p></li>
  </ol>
</section>

<!-- the last call -->
<section class="xc-final" id="order" aria-labelledby="hfin">
  <div class="xc-fin reveal xc-rv">
  <span class="eye" data-en="New · the 2027 calendars">جديد · تقاويم 2027</span>
  <h2 class="disp xc-fin-h" id="hfin"><span class="yb" data-en="Before the year begins">قبل أن تبدأ السنة</span><span class="ya" data-en="A year with Farah’s paintings">سنة مع رسوم فرح</span></h2>
  <span class="cd-l yb" data-en="2027 begins in">تبدأ سنة 2027 بعد</span>
  {cd}
  <div class="fin-pick">
    {btn_add('calendar', 'calendar-2027', 'القوارير', 'Bottles', 'btn ink')}
    {btn_add('calendar', 'palestine-2027', 'فلسطين', 'Palestine', 'btn ink')}
    {btn_add('calendar', 'gaza-2027', 'أماكن من غزة', 'Places in Gaza', 'btn ink')}
  </div>{('<div class="fin-pick">' + print_link('calendar-2027', 'القوارير مطبوعًا', 'Bottles, printed') + print_link('palestine-2027', 'فلسطين مطبوعًا', 'Palestine, printed') + print_link('gaza-2027', 'أماكن من غزة مطبوعًا', 'Places in Gaza, printed') + '</div>') if WEB else ''}
  </div>
</section>

<!-- 05 from the same story: postcards and stickers -->
<section class="xc-sec" id="more" aria-labelledby="h05">
  <div class="xc-sgrid">
    <div class="xc-set reveal xc-rv" id="xset">
      <a href="postcards.html" class="xc-bms" aria-label="البطاقات البريدية" data-en-label="Postcards">
        <img src="assets/cs-hero.webp" alt="" width="600" height="400" style="--r:-2.5deg;--j:0"><img src="assets/cs-waves.webp" alt="" width="600" height="400" style="--r:1.5deg;--j:1"><img src="assets/cs-house.webp" alt="" width="600" height="400" style="--r:-1deg;--j:2"><img src="assets/cs-hill.webp" alt="" width="600" height="400" style="--r:2.5deg;--j:3">
      </a>
      <a href="stickers.html" class="xc-stks" aria-label="الملصقات" data-en-label="Stickers">
        <img src="assets/s-lemons.webp" alt="" style="--r:-6deg;--j:0"><img src="assets/s-kaak.webp" alt="" style="--r:5deg;--j:1"><img src="assets/s-jug.webp" alt="" style="--r:3deg;--j:2"><img src="assets/s-olives.webp" alt="" style="--r:-4deg;--j:3">
      </a>
    </div>
    <div class="xc-copy reveal xc-rv">
      <span class="xc-no"><b>05</b>{t('ملصقات وبطاقات', 'Stickers and postcards')}</span>
      <h2 class="disp xc-h2" id="h05" data-en="Small stories, in two shapes">حكايات صغيرة، بشكلين</h2>
      <p class="xc-lead" data-en="The paintings as postcards with Farah’s note on the back, and the lemons, the ka’ak and the clay jug as stickers cut along their edges.">اللوحات بطاقاتٍ بريدية وعلى ظهرها كلمة من فرح، والليمون والكعك وإبريق الفخار ملصقاتٍ مقصوصة على حوافها.</p>
      <div class="chips-row">{chip(str(len(KIND['postcard'])) + ' بطاقة بريدية', str(len(KIND['postcard'])) + ' postcards')}{chip(str(len(KIND['sticker'])) + ' ملصقًا', str(len(KIND['sticker'])) + ' stickers')}</div>
      <div class="ctas"><a href="postcards.html" class="btn ink" data-en="See the postcards">تصفّحوا البطاقات</a><a href="stickers.html" class="btn ghost" data-en="See the stickers">تصفّحوا الملصقات</a></div>
    </div>
  </div>
</section>
'''
    page('calendars.html', 'calendars', 'تقاويم 2027 · Mass & Grass', 'The 2027 calendars · Mass & Grass',
         'The three 2027 calendars painted by Farah in Gaza, on one page: a ring of twelve bottles, '
         'then the desk calendar, Palestine and Places in Gaza, each with its twelve pages, how to order, and a countdown to 2027.', body)

# ------------------------------------------------------------------ paintings

def build_paintings():
    """The paintings page, measured against the reference's paintings page (see .claude/skills/ref-motion-match):
    head; a stage where the paintings stand in a turning 3D row behind a big faint name, with the caption, the add
    button, arrows with a bar, and a strip of thumbnails; a stitched seam; the same paintings framed in real rooms in
    two rows that drift by themselves (on the wall / on the desk); about + index."""
    from PIL import Image
    ps = KIND['painting']
    n = len(ps)
    pr = price('painting')
    line_ar, line_en = 'لوحة مائية لفرح الحلو، ملف عالي الدقة تطبعونه حتى A4.', 'A watercolour by Farah Al-Helou, a high-resolution file to print up to A4.'

    # ---- 01 the row: every painting in the same oak frame (a real photograph, tools/painting_frame.py), at the same height, on the
    # page itself; ref.js goes along it. HANG is the order (wide and tall ones by turns); new paintings go at the end by themselves.
    HANG = ['hero', 'sparklers', 'dovegirl', 'guitar', 'waves', 'pmoon', 'boattop', 'seafish', 'blueflowers', 'hill', 'alley', 'house', 'pelephant',
            'pcartgirl', 'snowglobe', 'deirbalah', 'pflower', 'thoub', 'psea', 'bikeride', 'pmoonsleep', 'hymn']
    ps = sorted(ps, key=lambda p: HANG.index(p['id']) if p['id'] in HANG else len(HANG))

    def framed(k, p):
        """--a is the painting's own shape"""
        w, h = pic_size(f'tf-{p["id"]}.webp')
        return (f'<div class="hw-col" style="--n:{k}"><a href="{piece_url("painting", p["id"])}" class="pv-card{" on" if k == 0 else ""}" data-i="{k}" draggable="false" '
                f'aria-label="{e(p["title_ar"])}" data-en-label="{e(p["title_en"])}" style="--a:{w / h:.4f}">'
                f'<span class="hw-pic"><img src="assets/tf-{p["id"]}.webp" alt="" draggable="false"{"" if k < 4 else " loading=lazy"}></span>'
                f'<span class="hw-fr" aria-hidden="true"></span><span class="hw-lb" data-en="{e(p["title_en"])}">{p["title_ar"]}</span></a></div>')
    cards = ''.join(framed(k, p) for k, p in enumerate(ps))
    strip = ''.join(
        f'<button type="button" class="{"on" if i == 0 else ""}" data-i="{i}" aria-label="{e(p["title_ar"])}" data-en-label="{e(p["title_en"])}">'
        f'<img src="assets/t-{p["id"]}.webp" alt="" loading="lazy"></button>' for i, p in enumerate(ps))
    data = [{'id': p['id'], 'n': [p['title_ar'], p['title_en']], 'u': piece_url('painting', p['id'])} for p in ps]

    # ---- 02 the drifting rows: each painting framed on a wall and standing on a shelf or a desk (sizes read here so rows never jump)
    def mock(p, where):
        i = p['id']
        f = f'pf-{i}-{where}.webp'
        if has(f):
            w, h = Image.open(os.path.join(ASSETS, f)).size
            return f, w, h
        return f't-{i}.webp', 640, 640

    def item(p, hide=False):
        f, w, h = mock(p, 'wall')
        g, w2, h2 = mock(p, 'shelf')
        extra = ' aria-hidden="true" tabindex="-1"' if hide else ''
        return (f'<a href="{piece_url("painting", p["id"])}" class="pv-ditem"{extra} draggable="false">'
                f'<span class="pv-dfig"><img src="assets/{f}" width="{w}" height="{h}" alt="" loading="lazy" draggable="false" '
                f'data-wall="assets/{f}|{w}|{h}" data-desk="assets/{g}|{w2}|{h2}"><span class="pv-sheen" aria-hidden="true"></span></span>'
                f'<span class="pv-dname" data-en="{e(p["title_en"])}">{p["title_ar"]}</span></a>')

    def drow(items, d):
        cells = ''.join(item(p) for p in items) + ''.join(item(p, True) for p in items)
        return f'<div class="pv-drow" data-dir="{d}" dir="ltr"><div class="pv-dtrack">{cells}</div></div>'

    # neighbours in a row never share a room: the two rows are dealt out by the shape of the painting
    shapes = {'l': [], 'p': [], 's': []}
    for p in ps:
        w, h = pic_size(f'tf-{p["id"]}.webp'); shapes['l' if w / h > 1.2 else 's' if w / h > .87 else 'p'].append(p)
    dealt = []
    while any(shapes.values()):
        for k in 'lpslp':
            if shapes[k]: dealt.append(shapes[k].pop(0))
    half = (n + 1) // 2
    # one wide wall with three paintings; each is a link with its name and price
    wall = ''.join(
        f'<a class="lf-c" href="{piece_url("painting", c["id"])}" style="left:{c["x"]}%;top:{c["y"]}%;width:{c["w"]}%;height:{c["h"]}%"><span class="lf-tag">'
        f'<span data-en="{e(q["title_en"])} · {pr}">{q["title_ar"]} · {pr}</span></span></a>'
        for c in json.load(open(os.path.join(HERE, 'painting_wall.json')))['spots'] for q in ps if q['id'] == c['id'])
    body = f'''<script type="application/json" id="pvdata">{json.dumps(data, ensure_ascii=False)}</script>

<!-- 01 the paintings in a row -->
<section class="hw pv-pre" id="pvs" tabindex="0" aria-roledescription="carousel" aria-labelledby="ph">
  <div class="hw-wall">
    <div class="hw-head">
      <span class="eye" data-en="An open gallery · watercolour on paper">معرض مفتوح · ألوان مائية على ورق</span>
      <h1 class="disp" id="ph"><span data-en="Gaza by the sea,">غزة على البحر،</span><br><span class="acc" data-en="painting by painting">لوحةً لوحة</span></h1>
      <p data-en="{n} watercolours: the sea, the alleys, home, and the girls who dream in them.">{n} لوحة مائية: البحر والأزقة والبيت، والفتيات اللواتي يحلمن فيها.</p>
    </div>
    <div class="hw-scroll" id="pvt"><div class="hw-track">{cards}</div></div>
  </div>
  <div class="hw-foot">
    <div class="pv-cap">
      <div class="pv-cap-txt in" id="pvc" aria-live="polite">
        <span class="pv-no" id="pvno">01 / {pad(n)}</span>
        <h2 class="disp" id="pvn">{ps[0]['title_ar']}</h2>
        <p data-en="{e(line_en)}">{line_ar}</p>
      </div>
      <div class="pv-cap-act">
        <a class="btn ghost" id="pvsee" href="#pvs" data-en="See it closer">شاهدوها عن قرب</a>
        <button type="button" class="btn ink" id="pvadd" data-add="painting:{ps[0]['id']}" data-en="Add to bag · {pr}">أضيفوها إلى السلة · {pr}</button>
        <div class="pv-arrows"><button type="button" class="arr" data-pvd="-1" aria-label="السابقة" data-en-label="Previous">{SVG['prev']}</button><span class="pv-bar" aria-hidden="true"><i id="pvbar" style="width:{100 / n:.3f}%"></i></span><button type="button" class="arr" data-pvd="1" aria-label="التالية" data-en-label="Next">{SVG['next']}</button></div>
      </div>
    </div>
    <div class="pv-strip" id="pvst">{strip}</div>
  </div>
</section>

{road('boat')}

<!-- 02 the paintings at home: two rows that drift by themselves -->
<section class="pv-sec pv-k-drift" aria-labelledby="ah">
  <div class="sec-head reveal">
    <span class="eye" data-en="The second gallery · {n} paintings">المعرض الثاني · {n} لوحة</span>
    <h2 class="disp" id="ah" data-en="In your home">في بيوتكم</h2>
    <p data-en="Every painting fills its frame, on the wall or standing on a shelf.">كل لوحة تملأ إطارها، على الحائط أو واقفة على الرف.</p>
  </div>
  <figure class="pw reveal"><div class="pw-in"><img src="assets/pw-gallery-m.webp" srcset="assets/pw-gallery-m.webp 1080w, assets/pw-gallery.webp 2000w" sizes="(max-width:760px) 180vw, 1280px" width="2000" height="1011" alt="ثلاث لوحات في إطارات على حائط غرفة جلوس" data-en-alt="Three paintings framed on a living room wall" loading="lazy" draggable="false">{wall}</div></figure>
  <div class="pv-where"><div class="pv-ink" role="group" aria-label="مكان اللوحة" data-en-label="Where the painting is"><button type="button" class="on" data-pvk="wall" aria-pressed="true" data-en="On the wall">على الحائط</button><button type="button" data-pvk="desk" aria-pressed="false" data-en="On the shelf">على الرف</button></div></div>
  <div class="pv-drift" id="pvd">{drow(dealt[:half], 1)}{drow(dealt[half:], -1)}</div>
</section>

{about('عن المجموعة', 'About the collection', 'لوحات مائية رُسمت في غزة', 'Watercolours painted in Gaza', [
        ('رسمت فرح هذه اللوحات بالألوان المائية في غزة: ساحل غزة وموجه، وأزقّتها، والبيت، وفتيات يحلمن بالقمر والحمام. بعضها من دفتر الرسم الذي رافقها في النزوح.', 'Farah painted these watercolours in Gaza: its coast and waves, its alleys, home, and girls who dream of the moon and the doves. Some come from the sketchbook that stayed with her through displacement.'),
        ('كل لوحة ملفان: PDF جاهز للطباعة على A4، وJPG بكامل دقة المسح، ويصلانكم فور الدفع.', 'Each painting comes as two files: a PDF ready to print on A4 and a JPG at the full size of the scan. They reach you as soon as you pay.')],
        index_row([(piece_url('painting', p['id']), p['title_ar'], p['title_en']) for p in ps]))}
'''
    page('paintings.html', 'paintings', 'اللوحات · Mass & Grass', 'Paintings · Mass & Grass',
         'Farah Al-Helou\'s watercolours from Gaza standing in a turning 3D gallery behind their names, with a strip of '
         'thumbnails, then the same paintings framed in real rooms in two drifting rows, and an index of all of them.', body)


# ------------------------------------------------------------------ stickers

STK_GROUPS = [
    ('kitchen', 'من المطبخ', 'From the kitchen', 'ليمون وزيتون وكعك وإبريق: ما على مائدة البيت.', 'Lemons, olives, ka’ak and a jug: what is on the table at home.',
     ['s-lemons', 's-olives', 's-kaak', 's-jug', 's-jaffa', 's-pomegranate', 's-cactus']),
    ('sea', 'من البحر', 'From the sea', 'صيادو غزة وساحلها، والموج والسمك.', 'Gaza’s fishers and its coast, the waves and the fish.',
     ['s-fishers', 's-coast', 's-boat', 'waves', 'seafish', 'psea', 'boattop']),
    ('dreams', 'أحلام', 'Dreams', 'القمر والشماريخ وفتاة الحمام: لوحات صارت ملصقات.', 'The moon, the sparklers and the dove girl: paintings turned into stickers.',
     ['pmoon', 'pmoonsleep', 'sparklers', 'dovegirl', 'guitar', 'blueflowers']),
    ('ride', 'مشاوير', 'Rides', 'دراجة وفيل وشاحنة ليمون وأبواب قديمة: مشاوير صغيرة.', 'A bike, an elephant, a lemon truck and old doors: small journeys.',
     ['s-truck', 's-whale', 'girl-bike', 's-gate', 's-door', 's-family', 'house', 'pflower']),
]


def stk_img(p):
    """Die-cut stickers have their own cut-out; the round and square ones are paintings (use the 640px copy)."""
    i = p['id']
    return f'{i}.webp' if i.startswith(('s-', 'girl')) else f't-{i}.webp'



_PEEL = {}
def peel_cut(f):
    """Where the sticker's own edge is, seen from each bottom corner of its square box (object-fit: contain):
    right = 2 - max(x+y), left = 1 - max(y-x), in box units. The peel's fold line starts there."""
    if f in _PEEL: return _PEEL[f]
    from PIL import Image
    im = Image.open(os.path.join(ASSETS, f)).convert('RGBA')
    w, h = im.size; S = max(w, h); ox, oy = (S - w) / 2, (S - h) / 2
    sm = im.resize((max(1, w * 120 // S), max(1, h * 120 // S)))
    a = sm.getchannel('A'); sw, sh = sm.size; k = w / sw
    mr = ml = -9
    for y in range(sh):
        for x in range(sw):
            if a.getpixel((x, y)) > 60:
                X, Y = (x * k + ox) / S, (y * k + oy) / S
                mr = max(mr, X + Y); ml = max(ml, Y - X)
    _PEEL[f] = (round(2 - mr, 3), round(1 - ml, 3))
    return _PEEL[f]


_FR = {}
def alpha_frac(f):
    """The sticker's drawn part (alpha) as a fraction of its square box (object-fit: contain): width, height."""
    if f in _FR: return _FR[f]
    from PIL import Image
    im = Image.open(os.path.join(ASSETS, f)).convert('RGBA'); w, h = im.size; S = max(w, h)
    x0, y0, x1, y1 = im.getchannel('A').point(lambda v: 255 if v > 60 else 0).getbbox()
    _FR[f] = ((x1 - x0) / S, (y1 - y0) / S)
    return _FR[f]

def img_ar(f):
    from PIL import Image
    w, h = Image.open(os.path.join(ASSETS, f)).size
    return round(h / w, 4)

def peel(f, shape='die', lazy=True, big=False):
    """A sticker that peels: one markup for the wall, the grid, the collections and the try-it sheet.
    --cr / --cl: where its own edge is from each bottom corner (box-width units); --ar: height / width of its box."""
    if shape == 'die':
        cr, cl = peel_cut(f); ar = 1
    elif shape == 'round':
        cr = cl = 0.293; ar = 1
    else:
        cr = cl = 0; ar = img_ar(f)
    ld = ' loading="lazy"' if lazy else ''
    sm = '' if big or not os.path.exists(os.path.join(ASSETS, 'm-' + f)) else (   # the light copy (tools/stickers/small.py); the piece page shows the full one
        f' srcset="assets/m-{f} {pic_size("m-" + f)[0]}w, assets/{f} {pic_size(f)[0]}w" sizes="(max-width:760px) {round(30 * min(1, pic_size(f)[0] / pic_size(f)[1]))}vw, {round(230 * min(1, pic_size(f)[0] / pic_size(f)[1]))}px"')
    return (f'<span class="pl pl-{shape}" style="--cr:{cr};--cl:{cl};--ar:{ar}"><span class="pl-pic">'
            f'<img src="assets/{f}"{sm} alt=""{ld} draggable="false"></span><span class="pl-flap" aria-hidden="true"><i></i></span></span>')

def build_stickers():
    """The stickers page, measured against the reference's stickers page (see .claude/skills/ref-motion-match):
    hero with a wall of twelve die-cut stickers that slap on in 3D, sway, peel up under the pointer and follow it;
    a bento of real photographs; every sticker in a folded grid; the collections in tabs; about + index."""
    import random
    ss = KIND['sticker']
    by = {p['id']: p for p in ss}
    shape = lambda p: (p.get('extra') or {}).get('shape', 'die')
    pr = price('sticker')

    # ---- 01 the wall: twelve die-cut stickers on a loose 4 x 3 grid (same seed every build)
    rnd = random.Random(27)
    wall_ids = ['s-lemons', 's-olives', 's-kaak', 's-jug', 's-jaffa', 's-pomegranate',
                's-cactus', 's-fishers', 's-coast', 's-whale', 'girl-bike', 's-family']
    wall_ids = [x for x in wall_ids if x in by]
    phone_hide = {3, 4, 6, 7, 10, 11}          # six stay on phones, scattered as in the reference
    sw = []
    for i, k in enumerate(wall_ids):
        col, row = i % 4, i // 4
        left = 3 + col * 24.5 + rnd.uniform(-1.5, 1.5)
        top = 4 + row * 32 + rnd.uniform(-2.5, 2.5)
        r = rnd.choice([-1, 1]) * rnd.uniform(3, 9)
        fr = rnd.uniform(-16, 16)
        fy = -rnd.randint(110, 140)
        d = .15 + i * .09
        wt, wd = rnd.uniform(5.5, 7.5), 1 + i * .09
        depth = rnd.choice([.3, .45, .6, .8, 1])
        p = by[k]
        sw.append(
            f'<a class="ws{" m-hide" if i in phone_hide else ""}" href="{piece_url("sticker", k)}" data-depth="{depth}" '
            f'style="left:{left:.1f}%;top:{top:.1f}%;z-index:{10 + i};--r:{r:.1f}deg;--fr:{fr:.1f}deg;--fy:{fy}%;--d:{d:.2f}s;--wt:{wt:.2f}s;--wd:{wd:.2f}s" '
            f'aria-label="{e(p["title_ar"])}" data-en-label="{e(p["title_en"])}">'
            f'<span class="ws-in"><span class="ws-wob">{peel(stk_img(p), "die", False)}'
            f'<span class="ws-glow"></span><span class="ws-ord"><span data-en="{e(p["title_en"])} · {pr}">{p["title_ar"]} · {pr}</span></span>'
            f'</span></span></a>')
    wall = ''.join(sw)

    # ---- 02 in real life: a bento of photographs, a real sticker laid on each object
    mocks = [('sl-sheet.webp', 'ورقة ملصقات', 'A sticker sheet'),
             ('sl-laptop.webp', 'على الحاسوب', 'On a laptop'),
             ('sl-notebook.webp', 'على الدفتر', 'On a notebook'),
             ('sl-phone.webp', 'على الهاتف', 'On a phone'),
             ('sl-bottle.webp', 'على قارورة الماء', 'On a water bottle')]

    def tile(f, ar, en):
        return (f'<figure class="bt" data-lb="assets/{f}" data-cap="{e(ar)}" data-en-cap="{e(en)}" tabindex="0">'
                f'<span class="bt-pic"><img src="assets/{f}" alt="{e(ar)}" data-en-alt="{e(en)}" loading="lazy" width="1122" height="1402"></span>'
                f'<figcaption><span data-en="{e(en)}">{ar}</span></figcaption></figure>')
    bento = ''.join(tile(*m) for m in mocks)

    # ---- 02b try them on: peel a sticker off the owner's sheet and stick it on her laptop, phone or notebook
    from PIL import Image as _I
    A = 4 / 3   # the object stage
    objs = []
    for i, (k, ar, en, sz) in enumerate([('laptop', 'الحاسوب', 'Laptop', 16), ('phone', 'الهاتف', 'Phone', 34), ('notebook', 'الدفتر', 'Notebook', 27)]):
        w, h = _I.open(os.path.join(ASSETS, f'tr-{k}.webp')).size
        a = w / h; wd = 100 if a >= A else a / A * 100
        objs.append((k, ar, en, sz, w, h, wd))
    figs = ''.join(
        f'<figure class="tr-obj{" on" if i == 0 else ""}" data-obj="{k}" id="tro-{k}" role="tabpanel" aria-labelledby="trt-{k}" '
        f'style="--sz:{sz};width:{wd:.2f}%;aspect-ratio:{w}/{h}"{"" if i == 0 else " hidden"}>'
        f'<img class="tr-base" src="assets/tr-{k}.webp" alt="{ar}" data-en-alt="{en}" loading="lazy" draggable="false">'
        f'<div class="tr-on" style="-webkit-mask-image:url(assets/tr-{k}.webp);mask-image:url(assets/tr-{k}.webp)"></div></figure>'
        for i, (k, ar, en, sz, w, h, wd) in enumerate(objs))
    ttabs = ''.join(
        f'<button type="button" class="sv-tab{" on" if i == 0 else ""}" data-tro="{k}" role="tab" id="trt-{k}" aria-controls="tro-{k}" '
        f'aria-selected="{"true" if i == 0 else "false"}"><b data-en="{en}">{ar}</b></button>'
        for i, (k, ar, en, *_r) in enumerate(objs))
    sw_, sh_ = _I.open(os.path.join(ASSETS, 'tr-sheet.webp')).size
    spots = [('s-lemons', 29.13, 29.14, 15.02, 20.99), ('s-pomegranate', 67.0, 25.61, 23.79, 21.53),
             ('s-kaak', 30.06, 50.81, 16.13, 20.68), ('s-olives', 69.6, 47.43, 27.02, 16.27),
             ('s-jaffa', 33.68, 72.66, 21.37, 21.07), ('s-cactus', 71.6, 70.8, 28.0, 18.8)]
    sheet = []
    for k, cx, cy, bw, bh in spots:
        if k not in by: continue
        f = stk_img(by[k]); fw, fh = alpha_frac(f)
        wpc = (bw / fw + (bh * sh_ / sw_) / fh) / 2 * .97
        sheet.append(
            f'<button type="button" class="tr-s" data-id="{k}" style="left:{cx}%;top:{cy}%;width:{wpc:.2f}%" '
            f'aria-label="{e(by[k]["title_ar"])}" data-en-label="{e(by[k]["title_en"])}">'
            f'<img class="tr-ghost" src="assets/{f}" alt="" loading="lazy" draggable="false">{peel(f)}</button>')
    trysec = (f'<div class="tr-stage">'
              f'<div class="tr-left"><div class="tr-objs" id="trobjs">{figs}</div>'
              f'<div class="sv-tabs tr-tabs" role="tablist">{ttabs}<span class="sv-ink" aria-hidden="true"></span></div></div>'
              f'<div class="tr-right"><div class="tr-sheet" id="trsheet" style="aspect-ratio:{sw_}/{sh_}">'
              f'<img class="tr-base" src="assets/tr-sheet.webp" alt="" loading="lazy" draggable="false">'
              f'<div class="tr-cut">{"".join(sheet)}</div></div>'
              f'<div class="tr-acts"><button type="button" class="btn ink" id="tradd" disabled><span data-en="Add what you stuck to the bag">أضيفوا ما ألصقتموه إلى السلة</span> <i id="trn">0</i></button>'
              f'<button type="button" class="btn ghost" id="trclr" disabled data-en="Start again">ابدؤوا من جديد</button></div></div></div>')

    # ---- 03 every sticker: a 6-column grid, the first 18 shown, the rest behind "see all"
    SHOW = 18

    def cell(p, i, cls='gc'):
        hide = ' gc-x' if cls == 'gc' and i >= SHOW else ''
        return (f'<div class="{cls} reveal shp-{shape(p)}{hide}" style="--i:{i % 6}">'
                f'<a class="gc-pic" href="{piece_url("sticker", p["id"])}" aria-label="{e(p["title_ar"])}" data-en-label="{e(p["title_en"])}">'
                f'{peel(stk_img(p), shape(p))}<span class="gc-glow"></span></a>'
                f'<div class="gc-meta"><b data-en="{e(p["title_en"])}">{p["title_ar"]}</b>'
                f'{btn_add("sticker", p["id"], "أضيفوه إلى السلة", "Add to bag", "gc-ord")}</div></div>')
    grid = ''.join(cell(p, i) for i, p in enumerate(ss))
    more = len(ss) - SHOW
    fold_btn = (f'<div class="gc-more"><button type="button" class="gc-more-btn" data-fold="gall" aria-expanded="false">'
                f'<span data-en="See all">تصفّحوا الكل</span><i>{len(ss)}</i><b aria-hidden="true">↓</b></button></div>') if more > 0 else ''

    # ---- 04 the collections: tabs with a sliding ink, a panel per collection, each with its own entrance
    tabs = ''.join(f'<button type="button" class="sv-tab{" on" if i == 0 else ""}" data-sv="{k}" role="tab" '
                   f'aria-selected="{"true" if i == 0 else "false"}" aria-controls="sv-{k}" id="svt-{k}"><b data-en="{e(en)}">{ar}</b><i>{len(ids)}</i></button>'
                   for i, (k, ar, en, _, _, ids) in enumerate(STK_GROUPS))
    panels = ''.join(
        f'<div class="sv-panel sv-{k}" id="sv-{k}" role="tabpanel" aria-labelledby="svt-{k}"{" hidden" if i else ""}>'
        f'<p class="sv-lead"><span data-en="Collection · {len(ids)} stickers">مجموعة · {len(ids)} ملصقات</span>'
        f'<span data-en="{e(den)}">{dar}</span></p>'
        f'<div class="sv-g">{"".join(cell(by[x], j, "gc sv-c") for j, x in enumerate(ids) if x in by)}</div></div>'
        for i, (k, ar, en, dar, den, ids) in enumerate(STK_GROUPS))

    body = f'''<!-- 01 hero: the words, and a wall of stickers that slap on, sway and peel up under the pointer -->
<section class="ws-hero" aria-labelledby="skh">
  <div class="hero2-grid">
    <div class="hero2-txt">
      <span class="eye" data-en="The sticker collection">مجموعة الملصقات</span>
      <h1 class="disp sk-h" id="skh"><span data-en="Stickers">ملصقات</span><br><span class="acc2" data-en="from home,">من البلاد،</span><br><span data-en="stuck">تُلصق</span> <span class="acc" data-en="everywhere">في كل مكان</span></h1>
      <p class="lead2" data-en="{len(ss)} stickers that Farah painted: lemons, olives, the clay jug and the sea of Gaza. Choose one, and the file reaches you at once, ready to print and cut.">{len(ss)} ملصقًا رسمتها فرح: ليمون وزيتون وإبريق الفخار وبحر غزة. اختاروا ملصقًا، فيصلكم ملفه فورًا جاهزًا للطباعة والقص.</p>
      <div class="ctas"><a href="#all" class="btn ink" data-en="See every sticker">تصفّحوا كل الملصقات</a><a href="#sets" class="btn ghost" data-en="The collections">المجموعات</a></div>
    </div>
    <div class="ws-wall" id="swall">{wall}</div>
  </div>
</section>

<div class="rdx" data-road="orange" aria-hidden="true"></div>

<!-- 02 in real life -->
<section class="mocks" aria-labelledby="mkh">
  <div class="sec-head reveal">
    <span class="eye" data-en="In real life">في الحياة اليومية</span>
    <h2 class="disp" id="mkh" data-en="Stick them wherever you like">الصقوها أينما شئتم</h2>
    <p data-en="On a notebook, a laptop, a water bottle or a phone: the stickers go wherever you go.">على الدفتر واللابتوب وقارورة الماء والهاتف: ترافقكم الملصقات أينما ذهبتم.</p>
  </div>
  <div class="bento tidy">{bento}</div>
</section>

<div class="rdx" data-road="truck" aria-hidden="true"></div>

<!-- 02b try them on -->
<section class="tr" id="try" aria-labelledby="trh">
  <div class="sec-head reveal">
    <span class="eye" data-en="Try them on">جرّبوها</span>
    <h2 class="disp" id="trh" data-en="Stick them on yourself">الصقوها بأنفسكم</h2>
    <p data-en="Peel a sticker off the sheet and put it wherever you like.">انزعوا ملصقًا عن الورقة وضعوه حيث تحبّون.</p>
  </div>
  {trysec}
</section>

<div class="rdx" data-road="elephant" aria-hidden="true"></div>

<!-- 03 every sticker -->
<section class="gallery" id="all" aria-labelledby="gh">
  <div class="sec-head reveal">
    <span class="eye" data-en="The whole collection">المجموعة كاملة</span>
    <h2 class="disp" id="gh" data-en="Every sticker">كل الملصقات</h2>
    <p data-en="Pass over any sticker and add it to your bag. {pr} each.">مرّروا فوق أي ملصق وأضيفوه إلى السلة. {pr} للملصق.</p>
  </div>
  <div class="gc-grid fold" id="gall">{grid}</div>
  {fold_btn}
</section>

<div class="rdx" data-road="whale" aria-hidden="true"></div>

<!-- 04 the collections -->
<section class="shelf" id="sets" aria-labelledby="sth2">
  <div class="sec-head reveal">
    <span class="eye" data-en="Collections · {len(STK_GROUPS)}">المجموعات · {len(STK_GROUPS)}</span>
    <h2 class="disp" id="sth2" data-en="The sticker collections">مجموعات الملصقات</h2>
  </div>
  <div class="sv-tabs-wrap reveal"><div class="sv-tabs" role="tablist">{tabs}<span class="sv-ink" aria-hidden="true"></span></div></div>
  <div class="sv-panels">{panels}</div>
</section>

{about('عن المجموعة', 'About the collection', 'ملصقات رسمتها فرح في غزة', 'Stickers Farah painted in Gaza', [
        (f'{len(ss)} ملصقًا من رسوم فرح: أشياء من مطبخ البيت، وبحر غزة وصيّادوه، ولوحاتها مقصوصة في دوائر ومستطيلات.', f'{len(ss)} stickers from Farah’s drawings: things from the kitchen at home, the sea of Gaza and its fishers, and her paintings cut into circles and rectangles.'),
        ('كل ملصق ملف PNG بخلفية شفافة وخط قص، تطبعونه على ورق ملصقات في البيت أو عند أي مطبعة.', 'Each sticker is a transparent PNG with a cut line, to print on sticker paper at home or at any print shop.')],
        index_row([(piece_url('sticker', p['id']), p['title_ar'], p['title_en']) for p in ss]))}
'''
    page('stickers.html', 'stickers', 'الملصقات · Mass & Grass', 'Stickers · Mass & Grass',
         'Farah\'s stickers from Gaza: a wall of stickers that slap on and peel up, the stickers on real things, '
         'every sticker in a grid with an add-to-bag button, four collections in tabs, and an index.', body)


# ------------------------------------------------------------------ postcards

PC_GROUPS = [
    ('sea', 'البحر', 'The sea', 'ساحل غزة وموجه وقواربه.', 'The coast of Gaza, its waves and boats.', ['hero', 'waves', 'boattop', 'hill', 'fishes', 'seafish', 'psea']),
    ('home', 'البيت', 'Home', 'البيت والزقاق والزهرة الكبيرة.', 'Home, the alley and the big flower.', ['house', 'pcartgirl', 'alley', 'thoub', 'pflower', 'hymn']),
    ('dreams', 'أحلام', 'Dreams', 'فتاة الحمام والجيتار والقمر.', 'The dove girl, the guitar and the moon.', ['dovegirl', 'blueflowers', 'guitar', 'sparklers', 'bikeride', 'pmoonsleep', 'pmoon']),
]


def build_postcards():
    """The postcards page, measured against the reference's city-stamps page (it has no postcards page; see
    .claude/skills/ref-motion-match): a pile of cards in a frame (the front one turns to its back and goes in under the pile), the collections in tabs with a sliding ink, every card in a grid, the cards on the desk as taped
    polaroids that float and lean toward the pointer, about + index."""
    pcs = KIND['postcard']
    by = {p['id']: p for p in pcs}
    pr = price('postcard')
    num = {p['id']: pad(i + 1) for i, p in enumerate(pcs)}

    # ---- 01 the pile: every card, front and back, placed by ref.js
    def big(k):
        w, h = pic_size(f'cf-{k}.webp'); up = h > w
        return f' srcset="assets/cs-{k}.webp {400 if up else 600}w, assets/cf-{k}.webp {w}w" sizes="{"(max-width:1000px) 33vw, 320px" if up else "(max-width:1000px) 50vw, 480px"}"'
    up = {k: ' up' if (lambda s: s[1] > s[0])(pic_size(f'cs-{k}.webp')) else '' for k in by}      # an upright card stands upright, and turns to its side with its back
    hero = [p['id'] for p in pcs]
    items = ''.join(
        f'<a href="{piece_url("postcard", k)}" class="pk-ci{up[k]}{" on" if i == 0 else ""}" data-i="{i}" draggable="false" '
        f'aria-label="{e(by[k]["title_ar"])}" data-en-label="{e(by[k]["title_en"])}">'
        f'<span class="pk-lean"><span class="pk-flip"><span class="pk-face"><img src="assets/cs-{k}.webp"{big(k)} alt="" draggable="false"></span>'
        f'<span class="pk-face pk-back"><img src="assets/pcb-{k}-1200.webp" alt="" loading="lazy" draggable="false"></span></span></span></a>'
        for i, k in enumerate(hero))
    ths = ''.join(f'<li><button type="button" class="pk-th{" on" if i == 0 else ""}" data-i="{i}" aria-label="{e(by[k]["title_ar"])}" '
                  f'data-en-label="{e(by[k]["title_en"])}"><img src="assets/cs-{k}.webp" alt="" loading="lazy" draggable="false"></button></li>' for i, k in enumerate(hero))
    data = [{'id': k, 'n': [by[k]['title_ar'], by[k]['title_en']]} for k in hero]

    # ---- a card in a grid: front, and its back under the pointer
    def cell(p, i, cls='pk'):
        k = p['id']
        return (f'<div class="{cls} reveal" style="--i:{i % 7}">'
                f'<a href="{piece_url("postcard", k)}" class="pk-pic{up[k]}" draggable="false" aria-label="{e(p["title_ar"])}" data-en-label="{e(p["title_en"])}">'
                f'<span class="pk-flip"><span class="pk-face"><img src="assets/cs-{k}.webp" alt="" loading="lazy" draggable="false"></span>'
                f'<span class="pk-face pk-back"><img src="assets/pcb-{k}-1200.webp" alt="" loading="lazy" draggable="false"></span></span>'
                f'<span class="gc-glow"></span></a>'
                f'<div class="pk-meta"><i>{num[k]}</i><b data-en="{e(p["title_en"])}">{p["title_ar"]}</b>'
                f'{btn_add("postcard", k, "أضيفوها إلى السلة", "Add to bag", "gc-ord")}</div></div>')

    # ---- 02 the collections
    tabs = ''.join(f'<button type="button" class="sv-tab{" on" if i == 0 else ""}" data-sv="{k}" role="tab" '
                   f'aria-selected="{"true" if i == 0 else "false"}" aria-controls="pkp-{k}" id="pkt-{k}"><b data-en="{e(en)}">{ar}</b><i>{len(ids)}</i></button>'
                   for i, (k, ar, en, _, _, ids) in enumerate(PC_GROUPS))
    panels = ''.join(
        f'<div class="sv-panel pk-{k}" id="pkp-{k}" role="tabpanel" aria-labelledby="pkt-{k}"{" hidden" if i else ""}>'
        f'<p class="sv-lead"><span data-en="Collection · {len(ids)} cards">مجموعة · {len(ids)} بطاقات</span>'
        f'<span data-en="{e(den)}">{dar}</span></p>'
        f'<div class="pk-g">{"".join(cell(by[x], j, "pk sv-c") for j, x in enumerate(ids) if x in by)}</div></div>'
        for i, (k, ar, en, dar, den, ids) in enumerate(PC_GROUPS))

    # ---- 03 every card
    grid = ''.join(cell(p, i) for i, p in enumerate(pcs))

    # ---- 04 in real life: seven photographs (tools/postcard_life.py); each card in them is a link with its name and price
    life = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'postcard_life.json')))
    where = [('string', 'على الحائط', 'On the wall'), ('window', 'عند النافذة', 'By the window'), ('linen', 'مع القهوة', 'With coffee'), ('fridge', 'على الثلاجة', 'On the fridge'),
             ('shelf', 'على الرفّ', 'On the shelf'), ('night', 'قبل النوم', 'By the bed'), ('table', 'على الطاولة', 'On the table')]
    def photo(i, k, ar, en):
        big_ = life[k]['wide']; links = ''
        for c in life[k]['cards']:
            q = by[c['id']]; pr = price('postcard')
            links += (f'<a class="lf-c" href="{piece_url("postcard", c["id"])}" style="left:{c["x"]}%;top:{c["y"]}%;width:{c["w"]}%;height:{c["h"]}%">'
                      f'<span class="lf-tag"><span data-en="{e(q["title_en"])} · {pr}">{q["title_ar"]} · {pr}</span></span></a>')
        return (f'<figure class="lf{" wide" if big_ else ""} reveal" style="--i:{i % 3}"><div class="lf-in"><img src="assets/pl-{k}-m.webp" srcset="assets/pl-{k}-m.webp {900 if big_ else 640}w, assets/pl-{k}.webp {1700 if big_ else 1100}w" '
                f'sizes="{"(max-width:760px) 100vw, 840px" if big_ else "(max-width:760px) 50vw, 420px"}" alt="" loading="lazy" width="{1700 if big_ else 1100}" height="{1040 if big_ else 1375}">'
                f'<button class="lf-z" type="button" data-lb="assets/pl-{k}.webp" data-cap="{ar}" data-en-cap="{en}" aria-label="{ar}" data-en-label="{en}"></button>{links}</div>'
                f'<figcaption data-en="{en}">{ar}</figcaption></figure>')
    pol = ''.join(photo(i, *w) for i, w in enumerate(where))

    # ---- 02 write one and send it: the card is drawn by ref.js from what is typed (and again for whoever opens its link)
    def wcard(n):
        return f'''<div class="wc-card" id="wc{n}"><div class="pk-flip">
        <div class="pk-face"><img data-wc="front" src="assets/cs-{hero[0]}.webp"{big(hero[0])} alt="" draggable="false"></div>
        <div class="pk-face pk-back wc-back" dir="ltr">
          <div class="wc-msg" data-wc="msg" dir="auto"></div>
          <div class="wc-cap" data-wc="cap"></div>
          <div class="wc-stamp"><img data-wc="stamp" src="assets/st-{hero[0]}.webp" alt="" draggable="false"></div>
          <img class="wc-love" src="assets/pm-love.webp" alt="" loading="lazy" draggable="false">
          <div class="wc-ln"><i data-en="To">إلى</i><b data-wc="to" dir="auto"></b></div>
          <div class="wc-ln"><i data-en="From">من</i><b data-wc="from" dir="auto"></b></div>
          <div class="wc-ln"></div>
          <span class="wc-mg">MASS &amp; GRASS</span>
        </div></div></div>'''
    # a real kraft envelope in two layers, the card between them: the inside and the open flap behind it, the pocket (then the
    # shut flap, the seal and the address side) in front. ref.js walks the box through the steps p1..p7, and back when it is opened.
    def pic(n, c='', lazy=' loading="lazy"'):
        return f'<img class="{c or n}" src="assets/{n}.webp" alt=""{lazy} draggable="false">'
    def enveloped(n):
        return f'''<div class="ev ev-x" aria-hidden="true">{pic('env-flap', 'ev-flap')}{pic('env-in', 'ev-in')}</div>
      {wcard(n)}
      <div class="ev ev-y" id="ev{n}" aria-hidden="true"><div class="ev-flip"><i class="ev-mid"></i><i class="ev-mid"></i>
        <div class="ev-b">{pic('env-in', 'ev-in')}{pic('env-pocket', 'ev-pk')}<div class="ev-lid"><div class="ev-hinge">{pic('env-flap', 'ev-flap')}{pic('env-lid', 'ev-out')}</div></div>{pic('pm-seal', 'ev-seal')}</div>
        <div class="ev-f">{pic('env-face', 'ev-in')}
          <p class="ev-from"><i data-en="From">من</i> <b data-wc="efrom" dir="auto"></b></p>
          <p class="ev-to"><i data-en="To">إلى</i> <b data-wc="eto" dir="auto"></b></p>
          <img class="ev-st" data-wc="estamp" src="assets/st-{hero[0]}.webp" alt="" loading="lazy" draggable="false">
          <div class="ev-pm">{pic('pm-ring')}<span data-wc="edate" dir="ltr"></span></div>
        </div></div></div>'''
    wths = ''.join(f'<button type="button" class="wc-th" data-k="{k}" aria-pressed="{"true" if i == 0 else "false"}" aria-label="{e(by[k]["title_ar"])}" '
                   f'data-en-label="{e(by[k]["title_en"])}"><img src="assets/cs-{k}.webp" alt="" loading="lazy" draggable="false"></button>' for i, k in enumerate(hero))
    inks = ''.join(f'<button type="button" class="wc-ink" data-ink="{i}" style="--c:{c}" aria-pressed="{"true" if i == 0 else "false"}" aria-label="{ar}" data-en-label="{en}"></button>'
                   for i, (c, ar, en) in enumerate([('#2f3f73', 'حبر أزرق', 'Blue ink'), ('#26272b', 'حبر أسود', 'Black ink'), ('#9c3f45', 'حبر أحمر', 'Red ink')]))
    write = f'''<!-- 02 write a card and send it: the whole card travels inside its link, nothing is kept on the server -->
<section class="wc" id="write" aria-labelledby="wch">
  <div class="wc-in">
    <div class="wc-stage ep reveal" id="wcs">{enveloped(1)}</div>
    <div class="wc-form reveal" id="wcf">
      <span class="eye" data-en="Write and send">اكتبوا وأرسلوا</span>
      <h2 class="disp" id="wch" data-en="Send a card to someone you love">أرسلوا بطاقة لمن تحبّون</h2>
      <div class="wc-step" data-step="write">
        <div class="wc-ths" role="group" aria-label="اختاروا اللوحة" data-en-label="Choose the painting">{wths}</div>
        <div class="wc-two">
          <label class="wc-f"><span data-en="To">إلى</span><input id="wcto" type="text" maxlength="40" autocomplete="off" dir="auto"></label>
          <label class="wc-f"><span data-en="From">من</span><input id="wcfrom" type="text" maxlength="40" autocomplete="off" dir="auto"></label>
        </div>
        <div class="wc-f"><span class="wc-lb"><label for="wcmsg" data-en="Your words">كلمتكم</label><span class="wc-inks" role="group" aria-label="لون الحبر" data-en-label="Ink colour">{inks}</span></span>
          <textarea id="wcmsg" rows="4" maxlength="240" dir="auto"></textarea><small id="wcn">0 / 240</small></div>
        <div class="ctas">
          <button type="button" class="btn ink" id="wcgo" data-en="Send the card">أرسلوا البطاقة</button>
          <button type="button" class="btn ghost" id="wcturn" data-en="Turn it over">اقلبوها</button>
        </div>
      </div>
      <div class="wc-step" data-step="send" hidden>
        <p class="wc-p" id="wcready" tabindex="-1" data-en="Your card is in its envelope, stamped and sealed. Choose how it travels.">بطاقتكم في ظرفها، عليها الطابع والختم. اختاروا كيف تسافر.</p>
        <div class="wc-ways">
          <button type="button" class="wc-w" data-way="wa">{SVG['wa']}<span data-en="WhatsApp">واتساب</span></button>
          <button type="button" class="wc-w" data-way="mail">{SVG['mail']}<span data-en="E-mail">البريد الإلكتروني</span></button>
          <button type="button" class="wc-w" data-way="link"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg><span data-en="Copy the link">نسخ الرابط</span></button>
          <button type="button" class="wc-w" data-way="img"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 20h14"/></svg><span data-en="Save as a picture">حفظ البطاقة صورة</span></button>
        </div>
        <div class="ctas">
          <button type="button" class="btn ghost" id="wcsee" data-en="See it as they will">شاهدوها كما ستصل</button>
          <button type="button" class="btn ghost" id="wcback" data-en="Edit">تعديل</button>
        </div>
      </div>
      <p class="hand wc-note" data-en="Free. Your words travel inside the link; we do not keep them.">مجانًا، وكلماتكم تسافر داخل الرابط ولا نحتفظ بها.</p>
    </div>
  </div>
  <dialog class="wr" id="wr" tabindex="-1" aria-labelledby="wrh">
    <button type="button" class="lb-x" id="wrx" aria-label="إغلاق" data-en-label="Close"></button>
    <div class="wr-in">
      <span class="eye" data-en="A card has arrived for you">وصلتكم بطاقة</span>
      <h2 class="disp" id="wrh"></h2>
      <div class="wr-card ep" id="wrc" role="button" tabindex="0" aria-label="اقلبوا البطاقة" data-en-label="Turn the card over">{enveloped(2)}</div>
      <div class="ctas" id="wrc0"><button type="button" class="btn ink" id="wropen" data-en="Open the envelope">افتحوا الظرف</button></div>
      <div class="ctas" id="wrc1" hidden>
        <button type="button" class="btn ink" id="wrre" data-en="Write one back">اكتبوا ردًّا</button>
        <button type="button" class="btn ghost" id="wrall" data-en="See the postcards">تصفّحوا البطاقات</button>
      </div>
    </div>
  </dialog>
</section>'''

    body = f'''<script type="application/json" id="pkdata">{json.dumps(data, ensure_ascii=False)}</script>

<!-- 01 the words on one side, the pile of cards in its frame on the other, every card small under them -->
<section class="pk-hero" aria-labelledby="pch">
  <div class="pk-in">
    <div class="pk-txt reveal">
      <span class="eye"><i class="dot" aria-hidden="true"></i><span data-en="Mail from Gaza">بريد من غزة</span></span>
      <h1 class="disp" id="pch"><span data-en="Postcards">بطاقات</span> <span class="acc" data-en="from Farah’s paintings">من لوحات فرح</span></h1>
      <p data-en="{len(pcs)} paintings as postcards, with Farah’s note on the back and room for yours.">{len(pcs)} لوحة على بطاقات بريدية، وعلى ظهرها كلمة من فرح ومكان لكلماتكم.</p>
      <div class="pk-now">
        <b class="pk-name disp" id="pkn" aria-live="polite">{by[hero[0]]['title_ar']}</b>
        <span class="hand" data-en="Postcard, both sides · 10 × 15 cm">بطاقة بوجهين · 10 × 15 سم</span>
      </div>
      <div class="ctas">
        <button type="button" class="btn ink" id="pkadd" data-add="postcard:{hero[0]}" data-en="Add to bag · {pr}">أضيفوها إلى السلة · {pr}</button>
        <button type="button" class="btn ghost" id="pkturn" aria-pressed="false" data-en="Turn it over">اقلبوها</button>
      </div>
    </div>
    <div class="pk-stage" id="pks" tabindex="0" role="group" aria-roledescription="carousel" aria-label="البطاقات" data-en-label="The postcards">
      <div class="pk-pile">{items}</div>
      <div class="cy-ctl">
        <button type="button" class="arr" data-pkd="-1" aria-label="السابقة" data-en-label="Previous">{SVG['prev']}</button>
        <span class="cy-at"><b id="pkno">01</b> / {len(pcs)}</span>
        <button type="button" class="arr" data-pkd="1" aria-label="التالية" data-en-label="Next">{SVG['next']}</button>
      </div>
    </div>
  </div>
  <ul class="pk-ths" id="pkth">{ths}</ul>
</section>

{road('cart')}

{write}

{road('boat')}

<!-- 03 the collections -->
<section class="shelf pk-shelf" id="sets" aria-labelledby="pch2">
  <div class="sec-head reveal">
    <span class="eye" data-en="Collections · {len(PC_GROUPS)}">المجموعات · {len(PC_GROUPS)}</span>
    <h2 class="disp" id="pch2" data-en="Three collections">ثلاث مجموعات</h2>
  </div>
  <div class="sv-tabs-wrap reveal"><div class="sv-tabs" role="tablist">{tabs}<span class="sv-ink" aria-hidden="true"></span></div></div>
  <div class="sv-panels">{panels}</div>
</section>

{road('elephant')}

<!-- 03 every card -->
<section class="gallery pk-all" id="all" aria-labelledby="pch3">
  <div class="sec-head reveal">
    <span class="eye" data-en="The whole collection">المجموعة كاملة</span>
    <h2 class="disp" id="pch3" data-en="Every postcard">كل البطاقات</h2>
    <p data-en="{len(pcs)} cards. Pass over a card to see its back, and add it to your bag. {pr} each.">{len(pcs)} بطاقة. مرّروا فوق أي بطاقة لتروا ظهرها، وأضيفوها إلى السلة. {pr} للبطاقة.</p>
  </div>
  <div class="pk-grid">{grid}</div>
</section>

{road('whale')}

<!-- 04 in real life -->
<section class="mocks pk-mocks" aria-labelledby="pch4">
  <div class="sec-head reveal">
    <span class="eye" data-en="In real life">في الحياة اليومية</span>
    <h2 class="disp" id="pch4" data-en="Your cards, in every corner">بطاقاتكم في كل زاوية</h2>
    <p data-en="Printed at home, written on, and sent to someone you love.">تطبعونها في البيت، وتكتبون عليها، وترسلونها لمن تحبّون.</p>
  </div>
  <div class="lf-g" id="life">{pol}</div>
</section>

{about('عن المجموعة', 'About the collection', 'بطاقات بريدية من لوحات فرح', 'Postcards from Farah’s paintings', [
        ('وجه كل بطاقة لوحة من لوحات فرح، وعلى ظهرها كلمة منها ومكان تكتبون فيه وآخر للطابع.', 'The front of each card is one of Farah’s paintings; the back has her note, lines for your own words and a place for the stamp.'),
        (f'كل بطاقة ملف PDF بمقاس البطاقة البريدية (10 × 15 سم) بوجهين، {pr} للبطاقة.', f'Each card is a two-sided PDF at postcard size (10 × 15 cm), {pr} a card.')],
        index_row([(piece_url('postcard', p['id']), p['title_ar'], p['title_en']) for p in pcs]))}
'''
    page('postcards.html', 'postcards', 'البطاقات البريدية · Mass & Grass', 'Postcards · Mass & Grass',
         'Farah\'s postcards: a pile of cards that turn over to show the back, the collections in '
         'tabs, every card in a grid, the cards on a desk as floating polaroids, and an index.', body)


# ------------------------------------------------------------------ book (the reference's bold works page)

def build_book():
    B = CAT['book']
    body = f'''<!-- hero: the cover beside the words -->
<section class="cx-hero" aria-labelledby="bkh">
  <div class="cx-grid">
    <div class="cx-txt">
      <span class="eye" data-en="The book · 2026">الكتاب · 2026</span>
      <h1 class="disp cx-h" id="bkh" data-en="{e(B['title'][0])}">{B['title'][1]}</h1>
      <p class="cx-lead" data-en="{e(B['credit'][0])}. How our grandparents in Palestine wasted nothing: about {B['pages']} pages, as a PDF.">{B['credit'][1]}. كيف لم يُضِع أجدادنا في فلسطين شيئًا: نحو {B['pages']} صفحة، ملف PDF.</p>
      <div class="ctas">{btn_add('book', B['id'], f'اطلبوا الكتاب · {price("book")}', f'Order the book · {price("book")}')}<a href="#wall" class="btn ghost" data-en="Look inside" data-bklook hidden>تصفّحوا الصفحات</a></div>
    </div>
    <button type="button" class="cx-cover photo" data-lb="{B['cover']}" data-cap="{e(B['title'][1])}"><img class="cx-ph" src="{B['cover']}" alt="{e(B['title'][1])}" width="1294" height="970"><span class="cx-z" data-en="Press to enlarge">اضغطوا للتكبير</span></button>
  </div>
</section>

<!-- intro -->
{road('whale')}

<section class="cx-intro reveal" aria-labelledby="bki" id="bkin" hidden>
  <span class="eye" data-en="Inside the book">داخل الكتاب</span>
  <h2 class="disp cx-h2" id="bki" data-en="Pages from the book">صفحات من الكتاب</h2>
  <p data-en="Farah’s drawings beside Najla’s words. Press any page to see it whole.">رسوم فرح بجانب كلمات نجلاء. اضغطوا على أي صفحة لتروها كاملة.</p>
</section>

<!-- the wall of pages: filled in the browser once the admin has uploaded the book (bookWall in ref.js) -->
<div class="cx-wall" id="wall" hidden></div>

{about('عن الكتاب', 'About the book', 'صفر نفايات وأجدادنا الفلسطينيون', 'Zero Waste & Our Palestinian Ancestors', [
        ('كتاب نصّه لنجلاء عبد اللطيف ورسومه لفرح الحلو، عن عادات أجدادنا في فلسطين التي لم تُضِع شيئًا: من المطبخ إلى الثياب إلى الأرض.', 'A book with text by Najla Abdellatif and drawings by Farah Al-Helou, about the habits of our grandparents in Palestine that wasted nothing: from the kitchen to clothes to the land.'),
        (f'ملف PDF واحد، نحو {B["pages"]} صفحة، {price("book")}. يصلكم فور الدفع.', f'One PDF, about {B["pages"]} pages, {price("book")}. It reaches you as soon as you pay.')])}
'''
    page('book.html', 'book', 'الكتاب · Mass & Grass', 'The book · Mass & Grass',
         'The book Zero Waste & Our Palestinian Ancestors (text by Najla Abdellatif, drawings by Farah Al-Helou): the cover '
         'beside the title and an order button, then a wall of preview pages that open large.', body)


# ------------------------------------------------------------------ story

def build_story():
    S = {s['id']: s for s in STORY['steps']}
    sup = STORY['support']
    ways = ''.join(f'<span class="chip" data-en="{e(w["en"])}">{w["ar"]}</span>' for w in sup['ways'])
    who = STORY['people']['list'][0]
    places = json.load(open(os.path.join(ASSETS, 'gaza', 'stories.json')))
    pl = {p['m']: p['title'] for p in places}

    def tx(o, tag='p'): return f'<{tag} data-en="{e(o["en"])}">{o["ar"]}</{tag}>'
    def head(o): return f'<h2><i class="dot" aria-hidden="true"></i><span data-en="{e(o["en"])}">{o["ar"]}</span></h2>'
    # Farah's own photographs and drawings (tools/story_photos.py): name, what is in it
    def shot(n, ar, en, cls='', tag=None):
        w, h = pic_size(f'fs-{n}.webp')
        return (f'<button type="button" class="fp {cls}" data-lb="assets/fs-{n}.webp" data-cap="{e(ar)}" data-en-cap="{e(en)}" aria-label="{e(ar)}" data-en-label="{e(en)}">'
                f'<img src="assets/fs-{n}.webp" alt="" width="{w}" height="{h}" loading="lazy" draggable="false">' + (f'<span class="fp-t" data-en="{tag[1]}">{tag[0]}</span>' if tag else '') + '</button>')
    def shots(cls, cap, *p):
        return f'<figure class="fps {cls}"><div class="fps-g">{"".join(shot(*x) for x in p)}</div><figcaption class="hand" data-en="{e(cap[1])}">{cap[0]}</figcaption></figure>'
    # the places she photographed, then painted: photograph, painting, the place's name, where the painting is
    SEEN = [('tent', 'tf-hero.webp', pl[7], piece_url('painting', 'hero'), 0), ('palms', 'tf-deirbalah.webp', pl[3], piece_url('painting', 'deirbalah'), 0),
            ('house', 'tf-house.webp', pl[2], piece_url('painting', 'house'), 0), ('alley', 'tf-alley.webp', pl[8], piece_url('painting', 'alley'), 1),
            ('boat', 'tf-seafish.webp', pl[0], piece_url('painting', 'seafish'), 0), ('window', 'fs-window-b.webp', pl[10], 'gaza.html', 0)]
    def seen(k, x):
        n, f, (en, ar), url, sk = x
        w, h = pic_size(f)
        frm = ('الخطوط الأولى', 'The first lines') if sk else ('الصورة', 'The photograph')
        return (f'<figure class="sk-f{" on" if k == 0 else ""}" data-i="{k}" style="--a:{w / h:.4f}" data-url="{url}">'
                f'<div class="sk-pic" dir="ltr"><img src="assets/fs-{n}-a.webp" alt="" draggable="false"{"" if k == 0 else " loading=lazy"}><img class="sk-p" src="assets/{f}" alt="" draggable="false"{"" if k == 0 else " loading=lazy"}>'
                f'<i class="sk-grip" aria-hidden="true"></i><span class="sk-t a" data-en="The painting">اللوحة</span><span class="sk-t b" data-en="{frm[1]}">{frm[0]}</span>'
                f'<input type="range" min="0" max="100" value="50" aria-label="{e(ar)}: من الصورة إلى اللوحة" data-en-label="{e(en)}: from the photograph to the painting"></div></figure>')
    skf = ''.join(seen(k, x) for k, x in enumerate(SEEN))
    skt = ''.join(f'<button type="button" data-i="{k}"{" aria-current=true" if k == 0 else ""} aria-label="{e(x[2][1])}" data-en-label="{e(x[2][0])}"><img src="assets/{x[1]}" alt="" loading="lazy"></button>' for k, x in enumerate(SEEN))
    skn = ''.join(f'<b class="{"on" if k == 0 else ""}" data-en="{e(x[2][0])}">{x[2][1]}</b>' for k, x in enumerate(SEEN))
    cals = ''.join(f'<img src="assets/{f}" alt="" loading="lazy" draggable="false">' for f in ('pdc-02.webp', 'gzc-10.webp', 'cdp-00.webp'))
    drift = lambda ms, d: (f'<div class="sp-row" style="--d:{d}"><div class="sp-tr">' + ''.join(
        f'<figure class="sp-i"{" aria-hidden=true" if k else ""}>{glass_pic(f"sp-{pad(m)}.webp")}<figcaption class="hand" data-en="{e(pl[m][0])}">{pl[m][1]}</figcaption></figure>'
        for k in (0, 1) for m in ms) + '</div></div>')
    body = f'''<!-- opening: the names on one side, Farah's watercolour portrait on the other -->
<section class="sty-open" aria-labelledby="soh"><div class="sty-o">
  <div class="sty-ow">
  <span class="eye" data-en="The story">الحكاية</span>
  <h1 class="sty-names" id="soh"><span class="nm"><b data-en="Farah">فرح</b><small data-en="the painter">الرسّامة</small></span><i aria-hidden="true">×</i><span class="nm"><b data-en="Gaza">غزة</b><small data-en="al-Jalaa">الجلاء</small></span></h1>
  <p class="sty-sub" data-en="{e(who['bio']['en'])}">{who['bio']['ar']}</p>
  <a href="#t1" class="sty-more"><span data-en="Read on">تابعوا القراءة</span><i aria-hidden="true"></i></a>
  </div>
  <figure class="sty-me"><img src="assets/portrait-farah.webp" width="680" height="680" alt="فرح، رسمة بالألوان المائية" data-en-alt="Farah, a watercolour portrait"></figure>
</div></section>

<!-- thread 1 -->
<div class="sty-thread" id="t1">
  <article class="sty-b two reveal"><div class="sty-w">{head(S['home']['title'])}
    {tx(S['home']['text'])}
    <div class="st-nums"><div><b>14</b><span data-en="my age when I began to draw">عمري حين بدأت الرسم</span></div><div><b class="acc">2</b><span data-en="displacements: az-Zawayda, then Deir al-Balah">نزوحان: الزوايدة، ثم دير البلح</span></div><div><b>1</b><span data-en="calendar, every year">تقويم، كل سنة</span></div></div></div>
    {shots('draw', ('من رسوماتي', 'From my drawings'), ('deer', 'فتاة تعانق غزالة في الغابة', 'A girl hugging a deer in the forest', 'w'), ('oldboat', 'قارب بين الزنابق، من فوق', 'A boat among the lilies, from above'),
           ('whale', 'حوت أزرق بوشاح', 'A blue whale in a scarf', 'cut'), ('leaves', 'فتاة على أوراق الخريف', 'A girl on autumn leaves', 'cut'), ('peacock', 'طاووس', 'A peacock', 'cut'))}
  </article>
  <article class="sty-b two reveal"><div class="sty-w">{head(S['calendars']['title'])}
    {tx(S['calendars']['text'])}</div>
    <figure class="sty-fig sty-cals"><a href="calendars.html" aria-label="التقاويم" data-en-label="The calendars">{cals}</a><figcaption class="hand" data-en="A calendar every year">{S['calendars']['title']['ar']}</figcaption></figure>
  </article>
  <article class="sty-b two reveal"><div class="sty-w">{head(S['war']['title'])}
    {tx(S['war']['text'])}
    <div class="chips-row"><span class="chip" data-en="Sketchbook">دفتر الرسم</span><span class="chip" data-en="Watercolour">ألوان مائية</span><span class="chip" data-en="Photographs">صور</span></div></div>
    {shots('duo', ('مشاهد من الطريق', 'Scenes along the way'), ('stall', 'بسطة فواكه تحت زهر الجهنمية', 'A fruit stall under a bougainvillea'), ('street', 'ولدان في الشارع بعد المطر', 'Two boys in the street after the rain'))}
  </article>
</div>

<!-- the photograph becomes the painting: drag the wet edge -->
<section class="sk reveal" id="seen" aria-labelledby="skh"><div class="sk-in">
  <div class="sk-w"><h2 class="disp" id="skh" data-en="I photographed them, then painted them">صوّرتها، ثم رسمتها</h2>
    <div class="sk-n hand" aria-live="polite">{skn}</div>
    <div class="sk-ths">{skt}</div>
    <a href="{SEEN[0][3]}" class="btn ghost sk-go" data-en="See the painting">شاهدوا اللوحة</a></div>
  <div class="sk-st">{skf}</div>
</div></section>

<!-- pull quote, on Farah's painting of the sea -->
<section class="sty-pull reveal"><p data-en="MASS&amp;GRASS is here to tell everything we have lived.">MASS&amp;GRASS هنا ليروي كل ما عشناه.</p></section>

<!-- thread 2 -->
<div class="sty-thread">
  <article class="sty-b two reveal"><div class="sty-w">{head(S['calendar']['title'])}
    {tx(S['calendar']['text'])}
    <blockquote data-en="{e(S['calendar']['quote']['en'])}">{S['calendar']['quote']['ar']}</blockquote></div>
    {shots('cal', ('تقويم 2025', 'The 2025 calendar'), ('cal2025', 'صفحات من تقويم 2025', 'Pages of the 2025 calendar', 'w'), ('sea', 'لوحة القارب في دفتر الرسم', 'The painting of the boat in the sketchbook'), ('table', 'ورقة وقلم أمام البحر', 'Paper and pencil by the sea'))}
  </article>
  <article class="sty-b wide reveal"><div class="sty-w">{head({'ar': 'العودة، وبيت مقصوف', 'en': 'Return, and a bombed home'})}
    <p data-en="{e(S['return']['text']['en'] + ' ' + S['again']['text']['en'] + ' ' + S['bombed']['text']['en'])}">{S['return']['text']['ar']} {S['again']['text']['ar']} {S['bombed']['text']['ar']}</p>
    <div class="wish"><div class="w"><b data-en="al-Jalaa">الجلاء</b><span data-en="our home, bombed">بيتنا، مقصوفًا</span></div><div class="w"><b data-en="Deir al-Balah">دير البلح</b><span data-en="the second displacement">النزوح الثاني</span></div><div class="w on"><b data-en="Tel al-Hawa">تل الهوا</b><span data-en="a rented home in Gaza">بيت مستأجر في غزة</span></div></div></div>
    {shots('row4', ('صوري من تلك الأيام', 'My photographs from those days'), ('road', 'عربات محمّلة بالأغراض، من خلف زجاج السيارة', 'Carts loaded with belongings, through the car window'), ('things', 'أغراض بيت مكدّسة', 'The things of a home, piled up'), ('burnt', 'بناية محترقة وحافلة زرقاء تمرّ أمامها', 'A burnt building, and a blue van driving past'), ('rubble', 'بيتنا في الجلاء بعد القصف', 'Our home in al-Jalaa after the bombing', 'home', ('بيتنا في الجلاء', 'Our home in al-Jalaa')))}
  </article>
</div>

<!-- the places Farah painted in the year of the war, drifting past -->
<section class="sp" aria-labelledby="sph">
  <div class="sec-head reveal"><h2 class="disp" id="sph" data-en="The places I painted">الأماكن التي رسمتها</h2><a href="gaza.html" class="btn ghost" data-en="The calendar Places in Gaza">تقويم أماكن من غزة</a></div>
  {drift([1, 2, 3, 4, 5, 6], 1)}{drift([7, 8, 9, 10, 11, 12], -1)}
</section>

<!-- the small office, where the shop begins -->
<section class="so" aria-labelledby="sst"><div class="so-w reveal">
  <div><h2 class="disp" data-en="{e(S['saraya']['title']['en'])}">{S['saraya']['title']['ar']}</h2>{tx(S['saraya']['text'])}</div>
  <div><h2 class="disp" id="sst" data-en="{e(S['office']['title']['en'])}">{S['office']['title']['ar']}</h2>{tx(S['office']['text'])}</div></div>
  <div class="so-g reveal">{shot('office', 'مكتبي: الدفاتر والتقاويم والأضواء', 'My office: sketchbooks, calendars and lights', 'o1')}{shot('board', 'الخطة على اللوح', 'The plan on the board', 'o2')}{shot('cards', 'بطاقات مطبوعة قبل أن تخرج', 'Printed cards before they go out', 'o3')}{shot('line', 'خطوط أولى لرسمة جديدة', 'The first lines of a new drawing', 'o4')}{shot('book', 'كتاب Zero Waste', 'The book Zero Waste', 'o5')}</div>
</section>

<!-- the call -->
{road('cart')}

<section class="sty-call reveal" id="support" aria-labelledby="scl"><div class="sty-cg">
  <h2 class="disp" id="scl" data-en="Art does not bring back what was lost, but it helps us go on">الفنّ لا يعيد ما فُقد، لكنه يساعدنا على الاستمرار</h2>
  <p data-en="{e(sup['text']['en'])}">{sup['text']['ar']}</p>
  <div class="chips-row c">{ways}</div>
  <div class="ctas c"><a href="#" class="btn ink" data-mock>{SVG['heart']}{t(sup['donate']['ar'], sup['donate']['en'])}</a><a href="#" class="btn ghost" data-mock>{SVG['cup']}{t(sup['kofi']['ar'], sup['kofi']['en'])}</a><a href="index.html#cols" class="btn ghost" data-en="Browse the collections">تصفّحوا المجموعات</a></div>
  <p class="sig hand" data-en="Farah, Gaza">فرح، غزة</p>
</div></section>
'''
    page('story.html', 'story', 'الحكاية · Mass & Grass', 'Our story · Mass & Grass',
         'Farah\'s story in her own words with her own photographs and drawings: growing up in '
         'al-Jalaa, a calendar every year, the war and displacement, a bombed home, and the small office at al-Saraya where '
         'Mass & Grass began, then a call to support the studio.', body)


# ------------------------------------------------------------------ Gaza (the reference's category page)

def build_gaza():
    G = CAT['gaza']
    gp = G['pages']
    works = []
    for i in range(1, 13):
        works.append(('calendars.html#gaza', f'gz-{pad(i)}.webp', gp[i]['n'][1], gp[i]['n'][0], 'صفحة من أماكن من غزة', 'A page of Places in Gaza', 'tall'))
    byp = {p['id']: p for p in KIND['painting']}
    for pid in ('hero', 'deirbalah', 'hill', 'waves'):
        p = byp[pid]
        works.append((piece_url('painting', pid), f't-{pid}.webp', p['title_ar'], p['title_en'], 'لوحة مائية', 'Watercolour', ''))
    bys = {p['id']: p for p in KIND['sticker']}
    for sid in ('s-fishers', 's-coast'):
        p = bys[sid]
        works.append((piece_url('sticker', sid), f'{sid}.webp', p['title_ar'], p['title_en'], 'ملصق', 'Sticker', 'cut'))
    cells = ''.join(f'<a href="{h}" class="gw reveal {c}"><span class="gw-pic"><img src="assets/{img}" alt="" loading="lazy"></span>'
                    f'<b data-en="{e(en)}">{ar}</b><small data-en="{e(ken)}">{kar}</small></a>' for h, img, ar, en, kar, ken, c in works)
    body = f'''<div class="pc-wrap">
  <nav class="pc-crumbs" aria-label="المسار" data-en-label="Breadcrumb"><a href="index.html">Mass &amp; Grass</a><span aria-hidden="true">/</span><span data-en="Places in Gaza">أماكن من غزة</span></nav>
  <span class="pc-cat" data-en="Painted in Gaza">رُسمت في غزة</span>
  <h1 class="pc-h1" data-en="Gaza, as Farah paints it">غزة، كما ترسمها فرح</h1>
  <p class="gz-lead" data-en="Here is everything Farah painted of Gaza itself: the twelve places of her small 2027 calendar, from the road to Deir al-Balah to the old house, the coast and its waves, and the fishers who go out to sea.">هنا كل ما رسمته فرح عن غزة نفسها: الأماكن الاثنا عشر في تقويمها الصغير لسنة 2027، من الطريق إلى دير البلح إلى البيت القديم، والساحل وموجه، والصيّادون الذين يخرجون إلى البحر.</p>
  <p class="gz-lead" data-en="She paints it from inside, as she knows it. Every piece is a high-resolution file, or a printed calendar.">ترسمها من داخلها، كما تعرفها. كل قطعة ملف عالي الدقة، أو تقويم مطبوع.</p>
  <section class="pc-more gz-works" aria-labelledby="gzw">
    <h2 class="pc-h2" id="gzw" data-en="{len(works)} works of Gaza">{len(works)} عملًا عن غزة</h2>
    <div class="gw-grid">{cells}</div>
  </section>
</div>
'''
    page('gaza.html', 'gaza', 'غزة، كما ترسمها فرح · Mass & Grass', 'Gaza, as Farah paints it · Mass & Grass',
         'A category page of everything Farah painted of Gaza itself: the twelve places of the Places in Gaza calendar, '
         'paintings of the coast and Deir al-Balah, and stickers of the fishers, in a grid of framed cells.', body,
         layout='pc', back=('index.html', 'الرئيسية', 'Home'))


# ------------------------------------------------------------------ one page per piece (the reference's /work/ pages)

KINDS = {
    'painting': ('اللوحات', 'Paintings', 'paintings.html', 'لوحة', 'Painting', 'PT',
                 'لوحة مائية · ملف رقمي للطباعة', 'Watercolour · a digital file to print',
                 'لوحة مائية رسمتها فرح الحلو في غزة، بملف عالي الدقة تطبعونه وتؤطّرونه.', 'A watercolour Farah Al-Helou painted in Gaza, as a high-resolution file to print and frame.',
                 'PDF وJPG عالي الدقة، للطباعة حتى A4', 'PDF and high-resolution JPG, to print up to A4', 'أضيفوا اللوحة إلى السلة', 'Add the painting to the bag'),
    'postcard': ('البطاقات البريدية', 'Postcards', 'postcards.html', 'بطاقة', 'Postcard', 'PC',
                 'بطاقة بريدية · ملف بوجهين', 'Postcard · a two-sided file',
                 'لوحة من لوحات فرح على بطاقة بريدية، وعلى ظهرها كلمة منها ومكان لكلماتكم وللطابع.', 'One of Farah’s paintings as a postcard, with her note on the back, lines for yours and a place for the stamp.',
                 'PDF بوجهين مع حواف للقص، وJPG للوجه، 10 × 15 سم', 'Two-sided PDF with bleed and a JPG of the front, 10 × 15 cm', 'أضيفوا البطاقة إلى السلة', 'Add the card to the bag'),
    'sticker': ('الملصقات', 'Stickers', 'stickers.html', 'ملصق', 'Sticker', 'ST',
                'ملصق · ملف رقمي جاهز للطباعة', 'Sticker · a digital file ready to print',
                'ملصق من رسوم فرح، بحافة بيضاء جاهزة للقص.', 'A sticker from Farah’s drawings, with a white edge ready to cut.',
                'PNG بخلفية شفافة وخط قص', 'Transparent PNG with a cut line', 'أضيفوا الملصق إلى السلة', 'Add the sticker to the bag'),
}


def piece_img(p):
    return stk_img(p) if p['kind'] == 'sticker' else f"cf-{p['id']}.webp" if p['kind'] == 'postcard' else f"{p['id']}.webp"


def shape(p): return (p.get('extra') or {}).get('shape', 'die')


def peel_all():
    """id -> the peeling sticker's markup, for the site's piece page."""
    return {p['id']: peel(stk_img(p), shape(p), lazy=False, big=True) for p in KIND['sticker']}


def stage(kind, p):
    """The piece's pictures (the same markup as stageHtml in ref.js)."""
    g = [x for x in (CAT_IMG.get(kind, {}).get(p['id'], {}).get('gallery') or []) if x.get('src')] or [{'src': 'assets/' + piece_img(p), 'role': 'art'}]
    ttl = e(p['title_ar']); mk = lambda x: ' mock' if x.get('role') == 'mock' else ''
    big = ''.join(
        f'<span class="pc-v stk{"" if i else " on"}"><span class="k-stk">{peel(stk_img(p), shape(p), lazy=False, big=True)}</span></span>' if kind == 'sticker' and x.get('role') == 'art' else
        f'<button type="button" class="pc-v{mk(x)}{"" if i else " on"}" data-lb="{x["src"]}" data-cap="{ttl}"><img src="{x["src"]}" alt="{e(x.get("alt_ar") or ttl)}"{" loading=lazy" if i else ""}></button>'
        for i, x in enumerate(g))
    ths = ''.join(f'<button type="button" class="{mk(x).strip()}" data-pv="{i}" aria-pressed="{"false" if i else "true"}" aria-label="{e(x.get("alt_ar") or ttl)}"><img src="{x["src"]}" alt="" loading="lazy"></button>' for i, x in enumerate(g))
    return (f'<div class="pc-gal"><figure class="pc-fig k-{kind}">{big}</figure>' + (f'<div class="pc-ths" role="group" aria-label="الصور" data-en-label="Pictures">{ths}</div>' if len(g) > 1 else '') + '</div>')


def build_pieces():
    made = []
    for kind, items in KIND.items():
        K = KINDS[kind]
        n = len(items)
        for idx, p in enumerate(items):
            prev, nxt = items[idx - 1], items[(idx + 1) % n]
            same = [items[(idx + j) % n] for j in range(1, 7)]
            more = ''.join(f'<a href="{piece_url(kind, q["id"])}" class="pm-i"><span class="pm-pic k-{kind}"><img src="assets/{stk_img(q) if kind == "sticker" else ("cs-" if kind == "postcard" else "t-") + q["id"] + ".webp"}" alt="" loading="lazy"></span>'
                           f'<b data-en="{e(q["title_en"])}">{q["title_ar"]}</b></a>' for q in same)
            code = f'{K[5]}-{pad(idx + 1)}'
            body = f'''<div class="pc-wrap">
  <div class="pc-main">
    {stage(kind, p)}
    <div class="pc-body">
      <nav class="pc-crumbs" aria-label="المسار" data-en-label="Breadcrumb"><a href="index.html">Mass &amp; Grass</a><span aria-hidden="true">/</span><a href="{K[2]}" data-en="{e(K[1])}">{K[0]}</a></nav>
      <span class="pc-code">{code}</span>
      <h1 class="pc-h1">{p['title_ar']}</h1>
      <p class="pc-en">{e(p['title_en'])}</p>
      <p class="pc-kind" data-en="{e(K[7])}">{K[6]}</p>
      <p class="pc-desc" data-en="{e(K[9])}">{K[8]}</p>
      <div class="pc-box"><p class="pc-one"><b data-en="Digital file">ملف رقمي</b><strong>{price(kind)}</strong></p>{btn_add(kind, p['id'], K[12], K[13], 'btn ink pc-buy')}</div>
      <dl class="pc-tbl">
        <div><dt data-en="Collection">المجموعة</dt><dd><a href="{K[2]}" data-en="{e(K[1])}">{K[0]}</a></dd></div>
        <div><dt data-en="Format">الصيغة</dt><dd data-en="{e(K[11])}">{K[10]}</dd></div>
        <div><dt data-en="Made in">صُنعت في</dt><dd data-en="Gaza, Palestine">غزة، فلسطين</dd></div>
      </dl>
      <p class="pc-note" data-en="After you pay, the download links appear on the page and a copy reaches your e-mail. Payment is not connected in this preview.">بعد الدفع تظهر روابط التحميل في الصفحة وتصل نسخة إلى بريدكم. الدفع غير موصول في هذه المعاينة.</p>
      <nav class="pc-step" aria-label="التنقل" data-en-label="Previous and next">
        <a href="{piece_url(kind, prev['id'])}"><small data-en="Previous">السابقة</small><span data-en="{e(prev['title_en'])}">{prev['title_ar']}</span></a>
        <a href="{piece_url(kind, nxt['id'])}"><small data-en="Next">التالية</small><span data-en="{e(nxt['title_en'])}">{nxt['title_ar']}</span></a>
      </nav>
    </div>
  </div>
  <section class="pc-more" aria-labelledby="pmh">
    <h2 class="pc-h2" id="pmh" data-en="From the same collection">من المجموعة نفسها</h2>
    <div class="pm-grid">{more}</div>
    <a href="{K[2]}" class="pc-all" data-en="See all {e(K[1].lower())}">تصفّحوا كل {K[0]}</a>
  </section>
</div>
'''
            made.append(page(piece_url(kind, p['id']), kind + 's' if kind != 'postcard' else 'postcards',
                             f'{p["title_ar"]} · {K[0]} · Mass & Grass', f'{p["title_en"]} · {K[1]} · Mass & Grass',
                             f'One {K[4].lower()} by Farah Al-Helou, "{p["title_en"]}": the picture beside its name, format, price and an '
                             f'add-to-bag button, previous and next, and more from the same collection.', body,
                             layout='pc', back=(K[2], K[0], K[1])))
    return made


if __name__ == '__main__':
    build_home()
    build_calendars()
    build_paintings()
    build_stickers()
    build_postcards()
    build_book()
    build_story()
    build_gaza()
    n = build_pieces()
    print('pages:', 8 + len(n))
