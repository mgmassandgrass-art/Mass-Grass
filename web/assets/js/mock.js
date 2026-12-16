/* Mass & Grass · every piece shown in a real photograph (a frame on a wall, a card in a hand, a sticker on a laptop),
   the quick view that opens when a piece is clicked, the things that appear one by one on the way down the page,
   and the colour chart that follows the scroll. Loaded on every page after core.js. */
(function () {
  'use strict';
  const { $, $$, esc, t, L } = MG, doc = document, DIM = window.MG_ART || {};
  const asp = (id) => (DIM[id] ? DIM[id][0] / DIM[id][1] : 1.3);

  /* ---------- the photographs: size, and where the piece goes, as fractions of the photo ---------- */
  const ROOM = { 'wall-l': { w: 1600, h: 1200, x: .2553, y: .1775, ww: .5031, wh: .4608, n: ['On the wall', 'على الحائط'] }, 'mk-bench': { w: 1024, h: 768, x: .2139, y: .2194, ww: .4404, wh: .4154, n: ['On the bench', 'على المقعد'] },
    'mk-bed': { w: 1024, h: 768, x: .3091, y: .1374, ww: .3809, wh: .3086, n: ['Over the bed', 'فوق السرير'] }, 'mk-desk': { w: 1024, h: 1280, x: .2988, y: .207, ww: .4131, wh: .4641, n: ['On the desk', 'على المكتب'] },
    'mk-girl': { w: 1024, h: 1280, x: .3003, y: .3195, ww: .4141, wh: .418, n: ['In the hands', 'بين اليدين'] }, 'wall-p': { w: 680, h: 848, x: .2993, y: .1492, ww: .4118, wh: .4399, n: ['On the wall', 'على الحائط'] },
    'held-4x5': { w: 1080, h: 1350, x: .3079, y: .0845, ww: .3861, wh: .3896, n: ['Held up', 'مرفوعة'] }, 'held-1x1': { w: 1080, h: 1350, x: .2676, y: .1311, ww: .438, wh: .3519, n: ['Held up', 'مرفوعة'] } };
  const CARD = { 'pc-desk2': { w: 1600, h: 1600, x: .3745, y: .3939, ww: .4859, wh: .3406, rot: 9.31, top: false, n: ['On the desk', 'على المكتب'] },
    'pcp-window': { w: 1536, h: 1920, x: .2168, y: .1391, ww: .5462, wh: .663, clip: '0.00% 0.47%,99.05% 0.00%,100.00% 99.92%,0.83% 100.00%', o: 'p', n: ['By the window', 'عند النافذة'] }, 'pcp-table': { w: 1536, h: 1152, x: .321, y: .1597, ww: .3561, wh: .6571, o: 'p', n: ['In both hands', 'بين اليدين'] } };
  const THING = { 'sk-laptop': { r: [.13, .15, .75, .70], s: .2, n: ['On a laptop', 'على الحاسوب'] }, 'sk-notebook': { r: [.275, .05, .395, .905], s: .24, n: ['On a notebook', 'على الدفتر'] }, 'sk-phone': { r: [.35, .25, .31, .665], s: .2, n: ['On a phone', 'على الهاتف'] } };
  /* the calendar on sale (V2, portrait) in its own photographs: the cr2-* set shows the earlier landscape calendar */
  const CAL = { 'cww-00': ['On the wall', 'على الحائط'], 'cd-00': ['On the desk', 'على المكتب'], 'cwf-00': ['On the table', 'على الطاولة'], 'cww-01': ['Open on January', 'مفتوحًا على يناير'] };
  const CALAR = { 'cd-00': 1440 / 1080 };
  const fit = (id, set) => Object.keys(set).map((k) => [k, Math.abs(Math.log((set[k].ww * set[k].w) / (set[k].wh * set[k].h) / asp(id)))]).sort((a, b) => a[1] - b[1]);
  /* the painting whole inside the frame's mat: the same margin all round, a little more at the bottom, as framers cut it */
  function artBox(id, m) { const a = asp(id), mw = m.ww * m.w, mh = m.wh * m.h, g = .13 * Math.min(mw, mh), bw = mw - 2 * g, bh = mh - 2 * g; let w, h; if (a > bw / bh) { w = bw; h = w / a; } else { h = bh; w = h * a; }
    const top = (mh - h) / 2 - .012 * mh; return `left:${((m.x + (mw - w) / 2 / m.w) * 100).toFixed(3)}%;top:${((m.y + top / m.h) * 100).toFixed(3)}%;width:${((w / m.w) * 100).toFixed(3)}%;height:${((h / m.h) * 100).toFixed(3)}%`; }
  /* a card is printed with its painting whole: when the painting's shape is not the card's, it sits inside a paper border
     (the photograph's own blank card shows round it) instead of being cut */
  function cardFit(id, m) { const ca = (m.ww * m.w) / (m.wh * m.h); if (Math.abs(Math.log(ca / asp(id))) <= .04) return ';object-fit:cover';
    const b = .045 * Math.min(m.ww * m.w, m.wh * m.h) / m.w * 100; return `;object-fit:contain;box-sizing:border-box;padding:${b.toFixed(3)}%`; }
  /* the photographs that suit one piece, best first: [key, name] */
  function scenes(kind, id) {
    if (kind === 'painting') { const d = fit(id, ROOM); return d.filter((x) => x[1] <= d[0][1] + .3).slice(0, 4).map((x) => [x[0], ROOM[x[0]].n]); }
    if (kind === 'postcard') return Object.keys(CARD).filter((k) => (CARD[k].o === 'p' ? asp(id) < 1.15 : asp(id) >= 1.15)).map((k) => [k, CARD[k].n]);
    if (kind === 'calendar') return Object.keys(CAL).map((k) => [k, CAL[k]]);
    return [];
  }
  function scene(kind, id, key, p) {
    const src = esc(kind === 'calendar' ? '' : MG.img(id, p || MG.product(kind, id)));
    if (kind === 'painting') { const m = ROOM[key]; return `<div class="mscene" style="--ar:${m.w / m.h}"><img class="room" src="assets/${key}.webp" alt=""><img class="art framed" src="${src}" alt="" style="${artBox(id, m)}"></div>`; }
    if (kind === 'postcard') { const m = CARD[key], pos = `left:${m.x * 100}%;top:${m.y * 100}%;width:${m.ww * 100}%;height:${m.wh * 100}%`;
      return `<div class="mscene" style="--ar:${m.w / m.h}"><img class="room" src="assets/${key}.webp" alt=""><img class="art card" src="${src}" alt="" style="${pos}${cardFit(id, m)}${m.clip ? `;clip-path:polygon(${m.clip})` : ''}${m.rot ? `;rotate:${m.rot}deg;box-shadow:0 1px 2px rgba(60,45,30,.25),0 10px 18px -8px rgba(60,45,30,.35)` : ''}">${m.top === false ? '' : `<img class="top" src="assets/${key}-top.webp" alt="">`}</div>`; }
    /* a sticker the size a sticker is: its long side a fifth of the long side of the thing it is on; die-cut stickers keep
       their own outline, round and square ones are cut from the painting with a white edge, as they are printed */
    if (kind === 'sticker') { const m = THING[key], r = m.r, pr = p || MG.product(kind, id), sh = (pr && pr.extra && pr.extra.shape) || 'die',
        a = sh === 'round' ? 1 : asp(id) || .8, L = .2 * Math.max(r[2] * 1536, r[3] * 1152), w = (a >= 1 ? L : L * a) / 1536,
        at = `left:${(r[0] + r[2] / 2 - w / 2) * 100}%;top:${(r[1] + r[3] * .5) * 100}%;width:${w * 100}%`;
      const ix = a >= 1 ? 6 / a : 6, iy = a >= 1 ? 6 : 6 * a;
      const st = sh === 'die' ? `<img class="art stuck" src="${src}" alt="" style="${at}">`
        : `<span class="art stuck cut ${sh === 'round' ? 'rd' : 'sq'}" style="${at};aspect-ratio:${a}"><img src="${src}" alt="" style="left:${ix}%;top:${iy}%;width:${100 - 2 * ix}%;height:${100 - 2 * iy}%"></span>`;
      return `<div class="mscene" style="--ar:${1536 / 1152}"><img class="room" src="assets/${key}.webp" alt="">${st}</div>`; }
    return `<div class="mscene" style="--ar:${CALAR[key] || 1920 / 1080}"><img class="room" src="assets/${key}.webp" alt=""></div>`;
  }
  MG.mock = { scenes, scene, asp, ROOM, artBox, cardFit };

  /* ---------- what a piece may be sold as: nothing is offered without a price, and a tracked stock of 0 is sold out ---------- */
  const NEEDS_OWN_PRICE = { stamp: 1, bookmark: 1 };
  function sale(kind, p) {
    if (kind === 'calendar' || kind === 'book') return { on: true };
    if (!p) return { on: false, why: 'soon' };
    const ex = p.extra || {}, base = MG.cat.prices[kind], pv = p.price != null ? p.price : base;
    if (NEEDS_OWN_PRICE[kind]) return !(pv > 0) ? { on: false, why: 'soon' } : ex.stock === 0 ? { on: false, why: 'out' } : { on: true };
    if (pv == null) return { on: false, why: 'soon' };
    if (ex.digital === false && !MG.printOf(kind, p.id)) return { on: false, why: 'soon' };
    if (ex.digital === false && ex.stock === 0) return { on: false, why: 'out' };
    return { on: true };
  }
  const saleNote = (s) => (s.why === 'out' ? t('Sold out', 'نفدت الكمية') : t('Coming soon', 'قريبًا'));
  MG.sale = sale;

  /* ---------- a picture of a piece for a grid: the small file, the large one for wide screens, its size kept ---------- */
  const SIZES = '(max-width: 760px) 46vw, (max-width: 1100px) 31vw, 340px';
  function pic(kind, id, p) {
    const ex = (p && p.extra) || {};
    if (ex.img) return { src: ex.img };
    const d = DIM[id];
    if ((kind === 'painting' || kind === 'postcard') && d) {
      const s = Math.min(1, 640 / Math.max(d[0], d[1])), w = Math.round(d[0] * s), h = Math.round(d[1] * s);
      return { src: 'assets/t-' + id + '.webp', srcset: s < 1 ? `assets/t-${id}.webp ${w}w, assets/${id}.webp ${d[0]}w` : '', w, h };
    }
    return { src: kind === 'sticker' ? MG.thumb(id, p) : MG.img(id, p) };
  }
  const imgTag = (im, alt, cls, eager) => `<img class="${cls || 'art'}" src="${esc(im.src)}"${im.srcset ? ` srcset="${esc(im.srcset)}" sizes="${SIZES}"` : ''}${im.w ? ` width="${im.w}" height="${im.h}"` : ''} alt="${esc(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
  MG.pic = pic;

  /* the image fields of a piece: the product's own (admin), else the built-in set of catalog.js (MG_IMG) */
  function ext(kind, id, p) {
    const ex = (p && p.extra) || {}, d = (window.MG_IMG && MG_IMG[kind] && MG_IMG[kind][id]) || {};
    return { gallery: Array.isArray(ex.gallery) && ex.gallery.length ? ex.gallery : Array.isArray(d.gallery) ? d.gallery : null, mock: ex.mock || d.mock || '', back: ex.back || d.back || '' };
  }
  MG.imgs = ext;
  /* the piece in a photograph, for a grid cell: the admin's own mockup when there is one, else the first scene that suits it */
  function cellMock(kind, id, p) {
    const ex = ext(kind, id, p);
    const g = kind !== 'sticker' && ex.gallery ? ex.gallery.find((x) => x && x.role === 'mock') : null, src = ex.mock || (g && g.src);
    if (src) return `<img class="mximg" src="${esc(src)}" alt="" decoding="async">`;
    const sc = scenes(kind, id); return sc.length ? scene(kind, id, sc[0][0], p) : '';
  }
  const hasMock = (kind, id, p) => { const ex = ext(kind, id, p); return !!(ex.mock || (kind !== 'sticker' && ex.gallery && ex.gallery.some((x) => x && x.role === 'mock')) || ((kind === 'painting' || kind === 'postcard') && scenes(kind, id).length)); };

  /* ---------- one cell for every product grid: the piece whole on white, a button that shows it in a photograph,
     a button that adds it to the bag, its name, price and a line under it. The picture and the name both open it. ---------- */
  const MKW = { painting: ['In a room', 'في غرفة'], postcard: ['In use', 'في الاستعمال'], sticker: ['On a thing', 'على غرض'] };
  function cell(o) {
    const { kind, id } = o, p = o.p || MG.product(kind, id), name = o.title || MG.title(p), s = o.sale || sale(kind, p), im = o.img || pic(kind, id, p);
    const href = o.href || (MG.PAGE[kind] || 'shop.html') + '#' + id, pk = o.peek === false ? '' : ` data-peek="${kind}:${esc(id)}"`;
    const mk = o.mock !== false && hasMock(kind, id, p), on = s.on && MG.bag.has(kind, id);
    const addAttrs = kind === 'calendar' ? `data-add="calendar" data-cal="${esc(id)}"` : `data-add="${kind}" data-id="${esc(id)}"`;
    const add = !s.on || o.add === false || (p && p.extra && p.extra.digital === false) ? ''
      : `<button type="button" class="mxc-add add" ${addAttrs} aria-pressed="${on}" aria-label="${esc((on ? t('In your bag', 'في السلة') : t('Add to bag', 'أضيفوها إلى السلة')) + ': ' + name)}"><i aria-hidden="true">${on ? '✓' : '+'}</i><em aria-hidden="true">${on ? t('In bag', 'في السلة') : MG.isFree(kind, id) ? t('Free download', 'حمّلوها مجانًا') : t('Add', 'أضيفوا')}</em></button>`;
    const shape = kind === 'sticker' && p && p.extra && p.extra.shape ? ' sh-' + esc(p.extra.shape) : '';
    return `<li class="mxc k-${kind}${shape}${o.cls ? ' ' + o.cls : ''}" data-kind="${kind}" data-id="${esc(id)}">
      <div class="mxc-im"><a class="mxc-pic" href="${esc(href)}"${pk} tabindex="-1" aria-hidden="true">${imgTag(im, o.alt || name, 'art', o.eager)}</a>${mk ? `<div class="mxc-mk" aria-hidden="true"></div>` : ''}${o.badge ? `<span class="mxc-bd">${esc(o.badge)}</span>` : ''}${add}
        ${mk ? `<button type="button" class="mxc-tg" data-mtg aria-pressed="false" aria-label="${esc(t('Show it in a photograph', 'اعرضوها في صورة') + ': ' + name)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 5.5h17v13h-17z M3.5 15l5-4.5 4 3.5 3-2.5 5 4"/><circle cx="15.5" cy="9" r="1.6"/></svg><span>${esc(L(MKW[kind] || ['In use', 'في الاستعمال']))}</span></button>` : ''}</div>
      <div class="mxc-ft"><h3><a href="${esc(href)}"${pk}>${esc(name)}</a></h3><span class="pr">${s.on ? (o.price != null ? o.price : MG.fmt(MG.price(kind, id))) : `<em class="soon">${esc(saleNote(s))}</em>`}</span>${o.sub ? `<span class="pl">${esc(o.sub)}</span>` : ''}</div></li>`;
  }
  MG.cell = cell;
  /* any product: paintings, postcards, stickers, designs, calendars and the book, for the shop's mixed grid */
  MG.cellFor = (x) => {
    if (x.kind === 'calendar') { const c = MG.calOf(x.id); return cell({ kind: 'calendar', id: c.id, title: L(c.title), href: c.page || 'calendar.html', peek: false, mock: false, img: { src: c.cover || 'assets/t-v2-00.webp' }, sub: MG.kindLabel('calendar') }); }
    if (x.kind === 'book') { const B = MG.book; return cell({ kind: 'book', id: B.id, title: L(B.title), href: B.page || 'book.html', peek: false, mock: false, img: { src: B.cover }, sub: MG.kindLabel('book') }); }
    return cell({ kind: x.kind, id: x.id, p: x, sub: MG.kindLabel(x.kind) });
  };
  function fillMock(c) { const m = c && c.querySelector('.mxc-mk'); if (!m || m.dataset.done) return; m.dataset.done = 1; m.innerHTML = cellMock(c.dataset.kind, c.dataset.id, MG.product(c.dataset.kind, c.dataset.id)); }
  doc.addEventListener('click', (e) => {
    const b = e.target.closest('[data-mtg]'); if (!b) return; e.preventDefault();
    const c = b.closest('.mxc'), on = !c.classList.contains('on'); fillMock(c); c.classList.toggle('on', on); c.classList.toggle('off', !on); b.setAttribute('aria-pressed', on);
  });
  /* the photograph is only fetched when the pointer comes over the piece (or the button is pressed) */
  doc.addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse') return; const c = e.target.closest && e.target.closest('.mxc'); if (c) fillMock(c); }, { passive: true });
  doc.addEventListener('pointerout', (e) => { const c = e.target.closest && e.target.closest('.mxc.off'); if (c && !c.contains(e.relatedTarget)) c.classList.remove('off'); }, { passive: true });
  MG.page((why) => { if (why !== 'bag' && why !== 'user') return;
    $$('.mxc-add').forEach((b) => { const c = b.closest('.mxc'), on = MG.bag.has(c.dataset.kind, c.dataset.id), name = c.querySelector('h3').textContent;
      b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', (on ? t('In your bag', 'في السلة') : t('Add to bag', 'أضيفوها إلى السلة')) + ': ' + name);
      b.querySelector('i').textContent = on ? '✓' : '+'; b.querySelector('em').textContent = on ? t('In bag', 'في السلة') : MG.isFree(c.dataset.kind, c.dataset.id) ? t('Free download', 'حمّلوها مجانًا') : t('Add', 'أضيفوا'); }); });
  /* a list that is loading, empty or could not load */
  MG.state = (el, kind, msg) => { if (!el) return; el.innerHTML = `<li class="mx-state ${kind}" role="${kind === 'error' ? 'alert' : 'status'}">${kind === 'loading' ? '<span class="sp" aria-hidden="true"></span>' : ''}<p>${esc(msg || (kind === 'loading' ? t('Loading…', 'جارٍ التحميل…') : kind === 'error' ? t('This list could not load. Please try again.', 'تعذّر تحميل القائمة. حاولوا مرة أخرى.') : t('Nothing here yet.', 'لا شيء هنا بعد.')))}</p></li>`; };

  /* ---------- the detail view: the piece large, a row of its pictures under it (the art, its back, the photographs),
     then its name, what it is sold as and the buy box. Arrows, a swipe or the small pictures change the view. ---------- */
  const ROLE = { art: ['The piece', 'القطعة'], front: ['The front', 'الوجه'], back: ['The back', 'الظهر'], mock: ['In use', 'في الاستعمال'], detail: ['Close up', 'عن قرب'] };
  function views(kind, id, p, o) {
    const ex = ext(kind, id, p), out = [];
    if (ex.gallery) {
      ex.gallery.forEach((g) => { if (g && g.src) out.push({ src: g.src, srcset: g.srcset || '', role: g.role || 'detail', alt: MG.ar ? g.alt_ar || g.alt_en || '' : g.alt_en || '' }); });
    }
    if (!out.length && kind !== 'calendar') out.push({ src: MG.img(id, p), role: kind === 'postcard' ? 'front' : 'art', alt: MG.title(p) });
    if (kind === 'postcard' && !out.some((v) => v.role === 'back')) { if (ex.back) out.splice(1, 0, { src: ex.back, role: 'back', alt: '' }); else if (o.back) out.splice(1, 0, { html: o.back(id), role: 'back' }); }
    if (!out.some((v) => v.role === 'mock')) scenes(kind, id).forEach((s) => out.push({ scene: s[0], role: 'mock', label: L(s[1]) }));
    if (kind === 'calendar') out.forEach((v) => { v.ar = CALAR[v.scene] || 1920 / 1080; });
    return out;
  }
  const viewHTML = (v, kind, id, p, big) => v.scene ? scene(kind, id, v.scene, p) : v.html ? `<div class="pk-html">${v.html}</div>`
    : `<img class="pk-img" src="${esc(v.src)}"${v.srcset ? ` srcset="${esc(v.srcset)}" sizes="${big ? '(max-width: 860px) 100vw, 58vw' : '96px'}"` : ''} alt="${big ? esc(v.alt || '') : ''}" decoding="async">`;
  let dlg = null, cur = null, swiped = false;
  function peek(kind, id, opts) {
    const p = kind === 'calendar' ? null : MG.product(kind, id); if (kind !== 'calendar' && !p) return false;
    const o = opts || {}, vs = views(kind, id, p, o); if (!vs.length) return false;
    if (!dlg) {
      dlg = doc.createElement('dialog'); dlg.className = 'peek'; dlg.setAttribute('aria-labelledby', 'peek-h'); doc.body.append(dlg);
      dlg.addEventListener('click', (e) => {
        if (swiped) { swiped = false; if (e.target.closest('.pk-main')) return; }
        if (e.target === dlg || e.target.closest('[data-close]')) return dlg.close();
        const b = e.target.closest('[data-v]'); if (b) return show(+b.dataset.v, true);
        const s = e.target.closest('[data-step]'); if (s) return show(cur.i + +s.dataset.step);
        const n = e.target.closest('[data-piece]'); if (n) return piece(+n.dataset.piece);
        const z = e.target.closest('[data-zoom]'); if (z) return zoom(e);
        if (e.target.closest('.pk-stage')) return zoom(e);
      });
      dlg.addEventListener('keydown', (e) => {
        if (!cur || e.target.matches('input,textarea,select')) return;
        const f = MG.ar ? -1 : 1;
        if (e.key === 'ArrowRight') { e.preventDefault(); show(cur.i + f, e.target.closest('.pk-th')); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); show(cur.i - f, e.target.closest('.pk-th')); }
        else if (e.key === 'Home' && e.target.closest('.pk-th')) { e.preventDefault(); show(0, true); }
        else if (e.key === 'End' && e.target.closest('.pk-th')) { e.preventDefault(); show(cur.vs.length - 1, true); }
      });
      /* a swipe on the large picture changes the view */
      let x0 = null;
      dlg.addEventListener('pointerdown', (e) => { if (e.target.closest('.pk-main') && !e.target.closest('button')) x0 = [e.clientX, e.clientY]; });
      dlg.addEventListener('pointerup', (e) => { if (!x0) return; const dx = e.clientX - x0[0], dy = e.clientY - x0[1]; x0 = null;
        if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4 && !dlg.querySelector('.pk-main.zoom')) { swiped = true; show(cur.i + (dx < 0 ? 1 : -1) * (MG.ar ? -1 : 1)); } });
      dlg.addEventListener('pointermove', (e) => { const m = e.target.closest && e.target.closest('.pk-main.zoom'); if (m) aim(m, e); });
      dlg.addEventListener('close', () => { if (cur && cur.o.hash) history.replaceState(null, '', location.pathname + location.search); cur = null; });
    }
    cur = { kind, id, p, vs, i: 0, o };
    if (o.view) { const k = vs.findIndex((v) => v.role === o.view); if (k > 0) cur.i = k; }
    paint(); if (!dlg.open) dlg.showModal();
    if (o.hash) history.replaceState(null, '', '#' + id);
    MG.ev && MG.ev('product', MG.PAGE[kind] || location.pathname);
    /* the next piece's picture is fetched while this one is looked at */
    if (o.list && o.list.length > 1) { const n = o.list[(o.list.indexOf(id) + 1) % o.list.length], np = MG.product(kind, n); if (np) new Image().src = MG.img(n, np); }
    return true;
  }
  function piece(step) { const L_ = cur.o.list, k = L_.indexOf(cur.id), n = L_[(k + step + L_.length) % L_.length]; peek(cur.kind, n, Object.assign({}, cur.o, { view: null })); dlg.querySelector('[data-piece="' + step + '"]')?.focus(); }
  function zoom(e) { const m = dlg.querySelector('.pk-main'); if (!m || !/^(art|front)$/.test(cur.vs[cur.i].role) || cur.vs[cur.i].html) return;
    const on = !m.classList.contains('zoom'); m.classList.toggle('zoom', on); const b = dlg.querySelector('[data-zoom]'); if (b) b.setAttribute('aria-pressed', on);
    if (on && e && e.clientX) aim(m, e); else m.style.removeProperty('--zo'); }
  function aim(m, e) { const r = m.getBoundingClientRect(); m.style.setProperty('--zo', `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}% ${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`); }
  function show(i, focusThumb) {
    if (!cur) return; const n = cur.vs.length; cur.i = (i + n) % n; const v = cur.vs[cur.i];
    const m = dlg.querySelector('.pk-main'); m.classList.remove('zoom'); m.style.removeProperty('--zo');
    m.querySelector('.pk-stage').innerHTML = viewHTML(v, cur.kind, cur.id, cur.p, true);
    m.dataset.role = v.role; const zb = dlg.querySelector('[data-zoom]'); if (zb) { zb.hidden = !(/^(art|front)$/.test(v.role) && !v.html); zb.setAttribute('aria-pressed', 'false'); }
    dlg.querySelectorAll('.pk-th [data-v]').forEach((b, k) => { b.setAttribute('aria-pressed', k === cur.i); b.tabIndex = k === cur.i ? 0 : -1; if (k === cur.i && focusThumb) b.focus(); });
    const lab = dlg.querySelector('.pk-now'); if (lab) lab.textContent = `${vlabel(v)}, ${cur.i + 1} / ${n}`;
  }
  const vlabel = (v) => v.label || L(ROLE[v.role] || ROLE.detail);
  function buyArea(kind, id) {
    const el = dlg.querySelector('.pk-buy'); if (!el) return; const cal = kind === 'calendar', s = sale(kind, cur.p);
    if (!s.on) { el.innerHTML = `<p class="pk-soon">${esc(saleNote(s))}</p>`; return; }
    if (MG.buyBox) { MG.buyBox(el, kind, cal ? MG.calOf(id).id : id); return; }
    const a = doc.activeElement, keep = a && el.contains(a) ? (a.dataset.fmt || 'pdf') : null;
    el.innerHTML = `<b class="fig">${MG.fmt(MG.price(kind, cal ? '' : id))}</b><div class="acts">${cal ? `<button type="button" class="ink" data-add="calendar" data-cal="${esc(MG.calOf(id).id)}">${MG.bag.has('calendar', MG.calOf(id).id) ? t('In your bag', 'في السلة') : t('Add to bag', 'أضيفوه إلى السلة')}</button>` : (cur.p && cur.p.extra && cur.p.extra.digital === false ? '' : MG.addBtn(kind, id, 'ink'))}${MG.printBtn(kind, cal ? MG.calOf(id).id : id, 'ghost')}</div>`;
    if (keep) { const b = el.querySelector(keep === 'print' ? '[data-fmt=print]' : '[data-add]:not([data-fmt])'); if (b) b.focus(); }
  }
  function paint() {
    if (!cur) return; const { kind, id, p, vs, o } = cur, cal = kind === 'calendar';
    const name = cal ? L(MG.calOf(id).title).replace(/[,،]\s*2027/, '') : MG.title(p), page = (cal ? MG.calOf(id).page : null) || MG.PAGE[kind] || 'shop.html';
    const here = location.pathname.replace(/^\//, '').replace(/\.html$/, '') === page.replace(/\.html$/, '') || (location.pathname === '/' && page === 'index.html');
    dlg.dir = MG.ar ? 'rtl' : 'ltr';
    const list = o.list && o.list.length > 1 ? o.list : null, prev = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>`, next = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>`;
    dlg.innerHTML = `<div class="pk-in"><button class="x" type="button" data-close aria-label="${t('Close', 'إغلاق')}"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square"/></svg></button>
      <div class="pk-g"><div class="pk-main" role="group" aria-roledescription="${t('gallery', 'معرض')}" aria-label="${esc(name)}"><div class="pk-stage"></div>
        ${vs.length > 1 ? `<button type="button" class="pk-ar pv" data-step="-1" aria-label="${t('Previous picture', 'الصورة السابقة')}">${prev}</button><button type="button" class="pk-ar nx" data-step="1" aria-label="${t('Next picture', 'الصورة التالية')}">${next}</button>` : ''}
        <button type="button" class="pk-z" data-zoom aria-pressed="false" aria-label="${t('Zoom in', 'تكبير')}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3M11 8v6M8 11h6"/></svg></button></div>
        ${vs.length > 1 ? `<div class="pk-th" role="group" aria-label="${t('Pictures of this piece', 'صور هذه القطعة')}">${vs.map((v, k) => `<button type="button" data-v="${k}" aria-pressed="false" aria-label="${esc(vlabel(v))}" title="${esc(vlabel(v))}"><span class="tb">${viewHTML(v, kind, id, p, false)}</span></button>`).join('')}</div><p class="pk-now sr" aria-live="polite"></p>` : ''}</div>
      <div class="pk-t"><p class="cap pk-kd">${esc(MG.kindLabel(kind))}</p><h2 id="peek-h">${esc(name)}</h2>${o.where ? `<p class="pk-wh">${esc(o.where(id))}</p>` : ''}
        <div class="pk-buy"></div>
        ${o.spec ? `<dl class="pk-spec">${o.spec(id)}</dl>` : ''}
        <div class="pk-more">${o.extra ? o.extra(id) : ''}${MG.shareBtn(kind, cal ? MG.calOf(id).id : id)}${here ? '' : `<a class="go" href="${esc(page)}${cal ? '' : '#' + esc(id)}">${t('All the details', 'كل التفاصيل')}</a>`}</div>
        ${list ? `<div class="pk-nav"><button type="button" class="ghost" data-piece="-1">${MG.ar ? next : prev}<span>${t('Previous', 'السابقة')}</span></button><button type="button" class="ghost" data-piece="1"><span>${t('Next', 'التالية')}</span>${MG.ar ? prev : next}</button></div>` : ''}</div></div>`;
    buyArea(kind, id); show(cur.i);
  }
  MG.peek = peek;
  /* any [data-peek="kind:id"] opens it; inside a grid, the other pieces of the grid are a click away */
  doc.addEventListener('click', (e) => {
    const a = e.target.closest('[data-peek]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; const [k, id] = a.dataset.peek.split(':');
    const g = a.closest('.mxg'), list = g ? [...new Set([...g.querySelectorAll('[data-peek]')].map((x) => x.dataset.peek).filter((x) => x.startsWith(k + ':')).map((x) => x.slice(k.length + 1)))] : null;
    const extra = (MG.peekOpts && MG.peekOpts[k]) || {};
    if (peek(k, id || '', Object.assign({ list }, extra))) e.preventDefault();
  });
  MG.page((why) => { if (!cur || !dlg || !dlg.open) return; if (why === 'bag' || why === 'user') { if (!MG.buyBox) buyArea(cur.kind, cur.id); return; } paint(); });


  /* ---------- things appear one by one on the way down ---------- */
  const RV = '.sech,.cols>*,.bento>li,.pages>li,.stage,.calrow,.st>*,.shgrid>li,.mxg>li,.pghd>*,.ft>*,.wall>*,[data-rv]';
  let io = null, booted = false;
  function reveal() {
    if (MG.still || !('IntersectionObserver' in window)) return;
    if (!io) io = new IntersectionObserver((en) => en.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: .05 });
    $$(RV).forEach((el) => { if (el._rv) return; el._rv = 1;
      const r = el.getBoundingClientRect(), inView = r.top < innerHeight && r.bottom > 0;
      if (booted && inView) return; /* redrawn in place (the bag changed): it is already there */
      if (inView && el.matches('.mxg>li')) return; /* products already on screen show at once (the first row is the page's main picture) */
      const sib = el.parentNode ? [...el.parentNode.children].indexOf(el) : 0; el.style.setProperty('--rvd', Math.min(sib, 7) * 70 + 'ms'); el.classList.add('rv'); io.observe(el); });
    booted = true;
  }
  MG.page(() => requestAnimationFrame(reveal));

  /* ---------- the glass strip under the menu: the section in view, its number and a few words about it ---------- */
  /* ---------- the column's furniture (after getartcraft.com): a ruled head row on each section ("02 / THE CALENDAR" and a few
     words) and, in the right margin, the section in view named large over the list of all of them ---------- */
  function frame(secs) {
    const pad = (n) => String(n).padStart(2, '0');
    const name = (x) => (x.s.dataset[MG.ar ? 'whereAr' : 'where'] || (x.h.innerText || x.h.textContent)).replace(/\s+/g, ' ').trim();
    const words = (x) => (x.s.dataset[MG.ar ? 'metaAr' : 'meta'] || '').split('|').filter(Boolean);
    const heads = secs.map((x, i) => { if (x.s.classList.contains('hshow')) return null; const w = x.s.querySelector(':scope > .wrap'); if (!w) return null;
      const hd = doc.createElement('div'); hd.className = 'sx-hd'; hd.setAttribute('aria-hidden', 'true'); w.prepend(hd); return { hd, i }; }).filter(Boolean);
    const side = doc.createElement('aside'); side.className = 'sx-side'; side.setAttribute('aria-label', t('Sections', 'الأقسام'));
    side.innerHTML = '<p class="now" aria-hidden="true"></p><ol></ol>'; doc.body.append(side);
    const now = side.querySelector('.now'), ol = side.querySelector('ol');
    let cur = -1;
    const paint = () => {
      heads.forEach(({ hd, i }) => { hd.innerHTML = `<span><b>${pad(i + 1)}</b><i>${esc(name(secs[i]))}</i></span><span class="m">${words(secs[i]).map((w) => `<span>${esc(w)}</span>`).join('')}</span>`; });
      ol.innerHTML = secs.map((x, i) => `<li><button type="button" data-i="${i}">${esc(name(x))}</button></li>`).join('');
      cur = -1; spot();
    };
    const spot = () => { let ci = 0; secs.forEach((x, k) => { if (x.s.getBoundingClientRect().top <= innerHeight * .4) ci = k; });
      const ft = doc.querySelector('footer'); side.classList.toggle('on', scrollY > innerHeight * .5 && !(ft && ft.getBoundingClientRect().top < innerHeight - 40));
      if (ci === cur) return; cur = ci; now.textContent = name(secs[ci]);
      [...ol.querySelectorAll('button')].forEach((b, k) => b.setAttribute('aria-current', k === ci)); };
    ol.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) secs[+b.dataset.i].s.scrollIntoView({ behavior: MG.still ? 'auto' : 'smooth', block: 'start' }); });
    let q = false; addEventListener('scroll', () => { if (!q) { q = true; requestAnimationFrame(() => { q = false; spot(); }); } }, { passive: true });
    paint(); MG.page((why) => { if (why === 'lang') paint(); });
  }

  function where(secs) {
    const bar = doc.createElement('div'); bar.className = 'where'; bar.setAttribute('aria-hidden', 'true');
    bar.innerHTML = '<div class="where-in"><span class="no"></span><span class="nm"></span><span class="meta"></span></div>';
    const head = $('header'); head.after(bar);
    const no = bar.querySelector('.no'), nm = bar.querySelector('.nm'), meta = bar.querySelector('.meta'), pad = (n) => String(n).padStart(2, '0');
    const name = (x) => (x.s.dataset[MG.ar ? 'whereAr' : 'where'] || (x.h.innerText || x.h.textContent)).replace(/\s+/g, ' ').trim();
    const words = (x) => (x.s.dataset[MG.ar ? 'metaAr' : 'meta'] || '').split('|').filter(Boolean);
    let cur = -1, shown = false;
    function paint(i, force) {
      if (i === cur && !force) return; cur = i; const x = secs[i];
      no.innerHTML = `<b>${pad(i + 1)}</b> / ${pad(secs.length)}`;
      nm.innerHTML = `<span><button type="button" tabindex="-1">${esc(name(x))}</button></span>`;
      meta.innerHTML = `<span>${words(x).map((w, k) => (k ? '<i></i>' : '') + esc(w)).join('')}</span>`;
    }
    nm.addEventListener('click', () => { if (cur >= 0) secs[cur].s.scrollIntoView({ behavior: MG.still ? 'auto' : 'smooth', block: 'start' }); });
    let q = false;
    function on() { q = false; const top = (parseFloat(getComputedStyle(doc.documentElement).getPropertyValue('--head')) || 49) + 60;
      let ci = 0; secs.forEach((x, k) => { if (x.s.getBoundingClientRect().top <= top) ci = k; });
      const show = scrollY > 120; if (show !== shown) { shown = show; bar.classList.toggle('on', show); }
      paint(ci); }
    addEventListener('scroll', () => { if (!q) { q = true; requestAnimationFrame(on); } }, { passive: true }); on();
    MG.page((why) => { if (why === 'lang') paint(cur < 0 ? 0 : cur, true); });
  }

  /* ---------- the ruler down the edge, after getartcraft.com ----------
     While reading it is zoomed in round where you are: the scale slides past a blue line that carries the percent, the
     section in view is named large at the top, those above it small and grey over it, those still to come small and grey
     at the foot. Bring the pointer onto it and it opens out to the whole page, 0 to 100: every section's name stands at
     its place, a grey box shows what is on screen, and a click or a drag goes there. */
  function rail() {
    const secs = $$('main > section').map((s) => { const h = s.querySelector('h1,h2'); return h ? { s, h } : null; }).filter(Boolean);
    /* the ruler is on every page (owner, Nov 2026); the glass strip and the margin's list need sections to name */
    /* the glass strip under the menu was removed site-wide (owner, 27 Nov 2026); where() is kept for later */
    if (secs.length) frame(secs);
    const el = doc.createElement('aside'); el.className = 'rail'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `<div class="rl-sc"><div class="rl-k">${[...Array(101)].map((_, i) => `<i class="${i % 5 ? '' : 'b'}" style="top:${i}%">${i % 5 ? '' : `<b>${i}</b>`}</i>`).join('')}</div>
      <div class="rl-w"></div><div class="rl-m"><b></b></div></div><ol class="rl-n"></ol>`;
    doc.body.append(el); doc.documentElement.classList.add('has-rail');
    const sc = el.querySelector('.rl-sc'), ks = el.querySelector('.rl-k'), win = el.querySelector('.rl-w'), mk = el.querySelector('.rl-m'), pct = mk.firstChild, list = el.querySelector('.rl-n');
    const name = (x) => (x.s.dataset[MG.ar ? 'whereAr' : 'where'] || (x.h.innerText || x.h.textContent)).replace(/\s+/g, ' ').trim();
    let lis = [];
    const names = () => { list.innerHTML = secs.map((x, i) => `<li><button type="button" tabindex="-1" data-go="${i}">${esc(name(x))}</button></li>`).join(''); lis = [...list.children]; };
    names(); MG.page((why) => { if (why === 'lang') { names(); tick(true); } });
    let z = 0, zt = 0, run = false, dragging = false;
    const ZOOM = 3.2, ANCHOR = .34, GAP = 18, BIG = 1.45;
    function tick(force) {
      const H = sc.clientHeight, docH = doc.documentElement.scrollHeight, max = Math.max(1, docH - innerHeight);
      const top = scrollY / docH, view = innerHeight / docH, prog = Math.min(1, Math.max(0, scrollY / max));
      z += (zt - z) * (MG.still ? 1 : .16); if (Math.abs(zt - z) < .002) z = zt;
      /* the scale: zoomed (z=0) the current place sits on the anchor; opened (z=1) the whole page fills the height */
      const uO = H / 100, uZ = uO * ZOOM, u = uZ + (uO - uZ) * z;
      const offZ = H * ANCHOR - prog * 100 * uZ, off = offZ + (0 - offZ) * z;
      ks.style.height = 100 * u + 'px'; ks.style.transform = `translateY(${off.toFixed(1)}px)`;
      ks.classList.toggle('fine', z > .5);
      /* the blue line reads the same number as its percent (how far down the page you are), the grey box is what is on screen */
      const y = off + top * 100 * u, ym = off + prog * 100 * u;
      mk.style.transform = `translateY(${ym.toFixed(1)}px)`; pct.textContent = String(Math.round(prog * 100)).padStart(3, '0') + '%';
      win.style.transform = `translateY(${y.toFixed(1)}px)`; win.style.height = Math.max(6, view * 100 * u) + 'px'; win.style.opacity = z;
      /* the names */
      let ci = 0; secs.forEach((x, i) => { if (x.s.getBoundingClientRect().top <= innerHeight * .4) ci = i; });
      const n = secs.length, prev = ci, next = n - ci - 1, atTop = ci === 0 && scrollY < innerHeight * .5;
      secs.forEach((x, i) => {
        const li = lis[i]; if (!li) return;
        const sy = off + (x.s.getBoundingClientRect().top + scrollY) / docH * 100 * u - 8;   /* opened: at its place */
        let zy, zs = 1, zo = .42;                                                          /* zoomed: stacked */
        if (i < ci) zy = 10 + i * GAP;
        else if (i === ci) { zy = 10 + prev * GAP + 6; zs = BIG; zo = atTop ? 0 : 1; }
        else zy = H - 14 - (n - i) * GAP;
        if (atTop && i > ci) zy = H - 14 - (n - i) * GAP;
        const yy = zy + (sy - zy) * z, ss = zs + (1 - zs) * z, oo = zo + (1 - zo) * z;
        li.style.transform = `translateY(${yy.toFixed(1)}px) scale(${ss.toFixed(3)})`; li.style.opacity = oo.toFixed(3);
        li.classList.toggle('on', i === ci);
      });
      if (!force && z !== zt) requestAnimationFrame(() => tick()); else run = false;
    }
    const go = () => { if (!run) { run = true; requestAnimationFrame(() => tick()); } };
    addEventListener('scroll', go, { passive: true }); addEventListener('scroll', () => doc.documentElement.style.setProperty('--sf', (scrollY / Math.max(1, doc.documentElement.scrollHeight - innerHeight)).toFixed(4)), { passive: true }); addEventListener('resize', () => tick(true)); addEventListener('load', () => tick(true)); tick(true);
    /* open out under the pointer; click or drag on the scale to go there */
    const open = (on) => { zt = on ? 1 : 0; run = false; go(); };
    el.addEventListener('pointerenter', () => open(true)); el.addEventListener('pointerleave', () => { if (!dragging) open(false); });
    const jump = (e) => { const r = sc.getBoundingClientRect(), f = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)), docH = doc.documentElement.scrollHeight;
      scrollTo({ top: f * docH - innerHeight / 2, behavior: dragging ? 'auto' : (MG.still ? 'auto' : 'smooth') }); };
    /* a press on the scale goes there and, held, drags; nothing on the ruler is ever selected as text, and letting go
       anywhere (or the press being cancelled) ends the drag and closes the ruler if the pointer has left it */
    const stop = () => { if (!dragging) return; dragging = false; if (!el.matches(':hover')) open(false); };
    sc.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); dragging = true; try { sc.setPointerCapture(e.pointerId); } catch (er) {} jump(e); });
    sc.addEventListener('pointermove', (e) => { if (dragging) jump(e); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => sc.addEventListener(ev, stop));
    addEventListener('blur', stop); el.addEventListener('selectstart', (e) => e.preventDefault()); el.addEventListener('dragstart', (e) => e.preventDefault());
    list.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) secs[+b.dataset.go].s.scrollIntoView({ behavior: MG.still ? 'auto' : 'smooth', block: 'start' }); });
  }
  doc.readyState === 'loading' ? doc.addEventListener('DOMContentLoaded', rail) : rail();

  /* ---------- smooth scrolling: a mouse wheel moves a target and the page glides to it (as on the reference). Anything that
     scrolls on its own (the bag, menus, dialogs) keeps its native wheel; keys, the scrollbar and touch are untouched. ---------- */
  (function () {
    if (MG.still || !matchMedia('(pointer:fine)').matches) return;
    let aim = scrollY, cur = scrollY, run = false, mine = false;
    const max = () => doc.documentElement.scrollHeight - innerHeight;
    const inner = (el, dy) => { for (; el && el !== doc.body && el.nodeType === 1; el = el.parentElement) {
      const cs = getComputedStyle(el); if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 1) {
        if ((dy < 0 && el.scrollTop > 0) || (dy > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1)) return true; } } return false; };
    const step = () => {
      cur += (aim - cur) * .1; if (Math.abs(aim - cur) < .5) cur = aim;
      mine = true; scrollTo({ top: cur, behavior: 'instant' });
      if (cur !== aim) requestAnimationFrame(step); else run = false;
    };
    addEventListener('wheel', (e) => {
      if (e.ctrlKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY) || doc.body.style.overflow === 'hidden' || doc.querySelector('dialog[open]') || inner(e.target, e.deltaY)) return;
      e.preventDefault();
      const d = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1);
      if (!run) { aim = cur = scrollY; }
      aim = Math.max(0, Math.min(max(), aim + d));
      if (!run) { run = true; requestAnimationFrame(step); }
    }, { passive: false });
    addEventListener('scroll', () => { if (mine) { mine = false; return; } if (!run) aim = cur = scrollY; }, { passive: true });
  })();
})();
