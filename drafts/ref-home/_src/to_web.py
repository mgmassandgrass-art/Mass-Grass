#!/usr/bin/env python3
"""Moves the reference-layout pages into the real site (web/), as the owner approved on 18 Dec 2026.

    python3 drafts/ref-home/_src/to_web.py && node tools/build-web.mjs

Runs build.py in its web mode and writes, for the shop's face pages (home, calendars, paintings, stickers, postcards,
book, story) and the new piece page:
  web/_src/pages/<page>.html     the page's <main>, English in the text and Arabic in data-ar (core.js swaps them)
  web/_src/layout-ref.html       the header, the bar above it and the dark footer of the reference layout
  web/assets/css/ref*.css, web/assets/js/ref.js
The bag, the prices, the account and the support / social links are the real ones (core.js and the admin's settings).
The other pages (checkout, account, profile, help, terms, track, the order page, the Palestine and Places in Gaza
calendar pages ...) keep their own layout.
"""
import json, os, re, shutil, sys

sys.argv.append('--web')
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import build as B  # noqa: E402
sys.path.insert(0, os.path.join(B.ROOT, 'tools'))
from css_rules import keep  # noqa: E402
from bs4 import BeautifulSoup  # noqa: E402

WEB = os.path.join(B.ROOT, 'web')
SRC = os.path.join(WEB, '_src')
PREV = os.path.dirname(HERE)

# preview file -> real page file
NAMES = {'index.html': 'index.html', 'calendars.html': 'calendar.html', 'paintings.html': 'paintings.html',
         'stickers.html': 'stickers.html', 'postcards.html': 'postcards.html', 'book.html': 'book.html',
         'story.html': 'story.html'}
# which header link is "here" (build-web.mjs marks <a href="{nav}" data-ar ...> with aria-current)
NAV = {'index.html': 'index.html', 'calendar.html': 'calendar.html', 'paintings.html': 'paintings.html',
       'stickers.html': 'stickers.html', 'postcards.html': 'postcards.html', 'book.html': 'book.html',
       'story.html': 'story.html', 'piece.html': ''}

LINK_KEYS = [('instagram', 'Instagram'), ('facebook', 'Facebook'), ('whatsapp', 'WhatsApp'), ('email', 'E-mail'),
             ('kofi', 'Ko-fi'), ('donate', 'Donate')]


def links(html):
    """Preview addresses -> the real pages."""
    html = html.replace('calendars.html', 'calendar.html')
    html = re.sub(r'<a href="#"([^>]*?) data-soon', r'<a href="commission.html"\1', html)
    return html


def json_blocks(html):
    """No inline <script> on the real site (CSP): JSON data rides in a hidden element's data-json."""
    def rep(m):
        val = m.group(2).strip().replace('&', '&amp;').replace('"', '&quot;')
        return f'<div id="{m.group(1)}" hidden data-json="{val}"></div>'
    return re.sub(r'<script type="application/json" id="([\w-]+)">(.*?)</script>', rep, html, flags=re.S)


def convert(html):
    """data-en (Arabic shown) -> data-ar (English shown), as core.js expects; labels and alts the same way;
    stand-in links -> the shop's real links."""
    soup = BeautifulSoup(html, 'html.parser')
    for el in soup.select('[data-en]'):
        ar = el.decode_contents()
        en = el['data-en']
        del el['data-en']
        el.clear()
        el.append(BeautifulSoup(en, 'html.parser'))
        if ar.strip() != en.strip():
            el['data-ar'] = ar
    for el in soup.select('[data-en-label]'):
        ar = el.get('aria-label', '')
        el['aria-label'] = el['data-en-label']
        del el['data-en-label']
        if ar:
            el['data-label-ar'] = ar
    for el in soup.select('[data-en-alt]'):
        el['alt'] = el['data-en-alt']
        del el['data-en-alt']
    for el in soup.select('[data-mock]'):
        del el['data-mock']
        if el.get('id') == 'bag':
            continue
        txt = (el.get_text(' ') + ' ' + (el.get('aria-label') or '')).lower()
        key = next((k for k, w in LINK_KEYS if w.lower() in txt), None)
        if key is None and ('تبرّعوا' in txt or 'donate' in txt):
            key = 'donate'
        if key is None and ('قهوة' in txt or 'coffee' in txt):
            key = 'kofi'
        if key:
            el['data-link'] = key
    out = str(soup)
    # prices: a live figure in the visitor's currency (core.js fills [data-price])
    def price_span(kind):
        return f'<span data-price="{kind}">€{B.PRICES[kind]}</span>'
    out = re.sub(r'(data-ar="[^"]*")', lambda m: re.sub(r'\{\{P:(\w+)\}\}', lambda n: price_span(n.group(1)).replace('<', '&lt;').replace('>', '&gt;').replace('"', '&quot;'), m.group(1)), out)
    out = re.sub(r'\{\{P:(\w+)\}\}', lambda n: price_span(n.group(1)), out)
    return out


def header():
    h = B.ann() + '\n' + B.header_full(None)
    h = h.replace('<button type="button" class="btn ink sm bagb" id="bag" data-mock>',
                  '<button type="button" class="btn ink sm bagb" id="bagb" aria-haspopup="dialog">')
    h = h.replace('<b id="bagn">0</b>', '<b class="bn" data-bagn>0</b>')
    acct = ('<a class="acct ico hd-acct" href="account.html" aria-label="الدخول" data-en-label="Sign in">'
            '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c.7-4 3.7-6.3 7.5-6.3s6.8 2.3 7.5 6.3"/></svg><span class="ini"></span></a>')
    h = h.replace('<button type="button" class="lang" id="lang"', acct + '\n      <button type="button" class="lang" id="lang"', 1)
    return convert(links(h))


def footer():
    f = B.footer_full()
    # what a real shop's foot needs and the preview has no pages for: help, tracking, terms, the newsletter
    small = ''.join(f'<a href="{h}" data-en="{en}">{ar}</a>' for h, ar, en in FOOT_SMALL)
    news = ('<form class="ft-nl" id="nl" novalidate><label for="nl-mail" data-en="New pieces, in your inbox">الأعمال الجديدة على بريدكم</label>'
            '<span><input type="email" id="nl-mail" autocomplete="email" required placeholder="you@example.com" dir="ltr">'
            '<button class="btn ink" type="submit" data-en="Join">اشتركوا</button></span><small id="nl-ok" role="status" aria-live="polite"></small></form>')
    tt = ('<a href="#" data-link="tiktok"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 4v10.6a3.4 3.4 0 1 1-3.4-3.4M13.5 4c.3 2.6 2 4.3 4.5 4.5"/></svg>'
          '<span>TikTok</span></a>')
    a = f.index('</p>') + 4
    f = f[:a] + '\n      ' + news + f[a:]
    f = f.replace('<div class="ft-bot"><span>© Mass &amp; Grass 2026</span>', f'<div class="ft-bot"><span>© Mass &amp; Grass 2026</span><nav class="ft-sm" aria-label="المساعدة" data-en-label="Help">{small}</nav>', 1)
    i = f.index('</a>', f.index('واتساب')) + 4
    f = f[:i] + tt + f[i:]
    f = f.replace('<a href="calendars.html"', '<a href="shop.html" data-en="All products">كل المنتجات</a>\n        <a href="calendars.html"', 1)
    assert 'ft-nl' in f and 'ft-sm' in f and 'shop.html' in f
    return convert(links(f))


FOOT_SMALL = [('help.html', 'المساعدة والأسئلة', 'Help and questions'), ('track.html', 'تتبّعوا طلبكم', 'Track your order'),
              ('terms.html', 'الشروط والخصوصية', 'Terms and privacy'), ('account.html', 'حسابكم', 'Your account')]


# the parts of the reference styles that every page of the shop shares: header, footer, bag, toast, buttons in the bars
SHELL = re.compile(r'(?<![\w-])(\.(ann|hd|chips|brand|logo|ft|sup|smk|sc|sa|up-coral|up-yellow|bagd|bagb|bn|mgtoast|lang|dot|skip|btn)(?![\w])[\w-]*|::selection|\[data-pg=index\] \.ann)')


def shell_css(parts):
    want = lambda p: bool(SHELL.search(re.sub(r':(is|not|where|has)\([^()]*\)', '', p) if not p.startswith('body :is(') else p)) and not re.search(r'\.(xc-|pc-|cc|pv-|pk-|sv-|gc-|wl|lb|sec-|hero|st-)', p if not p.startswith('body :is(') else '')
    return ('/* Generated by drafts/ref-home/_src/to_web.py from ref.css, pages.css, ref-shop.css and glass.css: the header, footer, bag\n'
            '   and buttons of the reference layout, for the pages with their own styles (layout "shell"). Do not edit here. */\n'
            + '\n'.join(keep(p, want) for p in parts) + '\n')


def layout(kind='ref'):
    base = open(os.path.join(SRC, 'layout-ref.html')).read()
    head = base[:base.index('<body>')]
    # everything up to the page's own styles stays as it is in the file; only the style and script lists differ by kind
    head = re.sub(r'<link rel="stylesheet" href="assets/css/[^"]*">\n?', '', head).replace('{{css}}', '')
    css = {'ref': ['ref', 'ref-pages', 'ref-shop', 'ref-glass', 'roads'], 'shell': ['site', 'buybox', 'mx', 'roads']}[kind]
    link = lambda c: f'<link rel="stylesheet" href="assets/css/{c}.css?v={{{{v}}}}">'
    lines = '\n'.join(link(c) for c in css) + '{{css}}' + ('\n' + link('shell') + '\n' + link('shell-skin') if kind == 'shell' else '')
    head = head.replace('<script src="assets/js/boot.js', lines + '\n<script src="assets/js/boot.js', 1)
    lb = ('<div class="lb" id="lb" hidden><button type="button" class="lb-x" aria-label="Close" data-label-ar="إغلاق"></button>'
          '<figure><img alt=""><figcaption></figcaption></figure></div>\n') if kind == 'ref' else ''
    js = ('routes', 'catalog', 'art', 'core', 'ev', 'ref', 'roads') if kind == 'ref' else ('routes', 'catalog', 'art', 'core', 'buybox', 'mock', 'ev', 'mx', 'roads')
    scripts = ''.join(f'\n<script src="assets/js/{s}.js?v={{{{v}}}}" defer></script>' for s in js)
    return (head + '<body>\n<a class="skip" href="#main" data-ar="انتقلوا إلى المحتوى">Skip to content</a>\n'
            + header() + '\n\n{{main}}\n\n' + footer() + '\n' + lb + '<link rel="stylesheet" href="assets/css/thmanyah.css?v={{v}}">' + scripts + '{{js}}\n</body>\n</html>\n')


def meta_of(f):
    src = open(os.path.join(SRC, 'pages', f)).read()
    m = re.match(r'^<!--(\{.*?\})-->\n', src, re.S)
    return json.loads(m.group(1)) if m else {}


PIECE_META = {'css': ['buybox'], 'js': ['buybox'], 'title': 'A piece by Farah Al-Helou', 'desc': 'One piece by Farah Al-Helou, painted in Gaza: the picture, its format and price, and more from the same collection.',
              'noindex': True, 'crumb': 'Piece'}
PIECE_MAIN = '''<main id="main">
<div class="pc-wrap" id="piece" aria-live="polite">
  <p class="pc-wait" data-ar="لحظة…">One moment…</p>
</div>
</main>'''


def write_page(f, main, meta):
    meta = {k: v for k, v in meta.items() if k not in (() if f == 'piece.html' else ('css', 'js')) and k not in ('hand', 'home', 'nav')}
    meta['layout'] = 'ref'
    if NAV.get(f):
        meta['nav'] = NAV[f]
    head = '<!--' + json.dumps(meta, ensure_ascii=False) + '-->\n'
    open(os.path.join(SRC, 'pages', f), 'w').write(head + main.strip() + '\n')


def copy_assets():
    css = os.path.join(WEB, 'assets', 'css')
    fix = lambda s: s.replace('url(fonts/', 'url(../../fonts/').replace('url(assets/', 'url(../')
    open(os.path.join(css, 'ref.css'), 'w').write(fix(open(os.path.join(PREV, 'ref.css')).read()))
    open(os.path.join(css, 'ref-pages.css'), 'w').write(fix(open(os.path.join(PREV, 'pages.css')).read()))
    shutil.copy(os.path.join(HERE, 'ref-shop.css'), os.path.join(css, 'ref-shop.css'))
    shutil.copy(os.path.join(HERE, 'glass.css'), os.path.join(css, 'ref-glass.css'))
    src = [fix(open(p).read()) for p in (os.path.join(PREV, 'ref.css'), os.path.join(PREV, 'pages.css'), os.path.join(HERE, 'ref-shop.css'), os.path.join(HERE, 'glass.css'))]
    open(os.path.join(css, 'shell.css'), 'w').write(shell_css(src))
    shutil.copy(os.path.join(PREV, 'ref.js'), os.path.join(WEB, 'assets', 'js', 'ref.js'))


if __name__ == '__main__':
    for fn in (B.build_home, B.build_calendars, B.build_paintings, B.build_stickers, B.build_postcards, B.build_book, B.build_story):
        fn()
    ref = layout('ref')
    old = layout('shell')
    open(os.path.join(SRC, 'layout-ref.html'), 'w').write(ref)
    open(os.path.join(SRC, 'layout.html'), 'w').write(old)
    n = 0
    for name, body in B.WEB_PAGES:
        f = NAMES.get(name)
        if not f:
            continue
        main = '<main id="main">\n' + convert(json_blocks(links(body))) + '\n</main>'
        write_page(f, main, meta_of(f))
        n += 1
    peels = '<script type="application/json" id="peeldata">' + json.dumps(B.peel_all(), ensure_ascii=False).replace('</', '<\\/') + '</script>'
    write_page('piece.html', json_blocks(PIECE_MAIN.replace('</main>', peels + '\n</main>')), PIECE_META)
    copy_assets()
    print('web pages:', n + 1)
