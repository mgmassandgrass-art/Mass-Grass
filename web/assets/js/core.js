/* Mass & Grass · core. One object, window.MG, shared by every page:
   language (English / Arabic), the catalog and prices, the bag, who is signed in, torn-paper edges,
   the header, the phone menu and the newsletter form.
   A page registers itself with MG.page(render): render() runs once the page is ready and again whenever
   the language, the bag or the signed-in user changes what it shows. */
(function () {
  'use strict';
  const doc = document, root = doc.documentElement;
  const $ = (s, el) => (el || doc).querySelector(s), $$ = (s, el) => [...(el || doc).querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  };

  /* ---------- language ---------- */
  let AR = root.lang === 'ar';
  const t = (en, ar) => (AR ? ar : en);
  const L = (pair) => (Array.isArray(pair) ? pair[AR ? 1 : 0] : pair);
  function applyLang() {
    root.lang = AR ? 'ar' : 'en'; root.dir = AR ? 'rtl' : 'ltr'; root.classList.toggle('ar-on', AR);
    $$('[data-ar]').forEach((e) => { if (e.dataset.en == null) e.dataset.en = e.innerHTML; e.innerHTML = AR ? e.dataset.ar : e.dataset.en; });
    $$('[data-ph-ar]').forEach((e) => { if (e.dataset.phEn == null) e.dataset.phEn = e.placeholder; e.placeholder = AR ? e.dataset.phAr : e.dataset.phEn; });
    $$('[data-label-ar]').forEach((e) => { if (e.dataset.labelEn == null) e.dataset.labelEn = e.getAttribute('aria-label') || ''; e.setAttribute('aria-label', AR ? e.dataset.labelAr : e.dataset.labelEn); });
    const lb = $('#lang'); if (lb) { const n = AR ? 'English' : 'العربية'; lb.setAttribute('aria-label', n); lb.title = n; }
  }
  function setLang(ar) { AR = !!ar; try { localStorage.mgLang = AR ? 'ar' : 'en'; } catch (e) {} applyLang(); rerender('lang'); }

  /* ---------- catalog ---------- */
  const DEF = window.MG_DEFAULT || { prices: {}, products: [] };
  /* the calendars on sale: the 2027 one, and earlier ones set for 2027 (a bag line's k is the calendar's id) */
  const CALS = [DEF.calendar, DEF.palestine, DEF.gaza].filter(Boolean);
  const calOf = (id) => CALS.find((c) => c.id === id) || DEF.calendar;
  let server = null;
  try { const el = doc.getElementById('mg-cat'); if (el) server = JSON.parse(el.textContent); } catch (e) {}
  const cat = {
    prices: Object.assign({}, DEF.prices, server && server.prices),
    products: server && server.products && server.products.length ? server.products : DEF.products,
    links: (server && server.links) || {},
    live: !!server,
    only: (server && server.only) || '',
    nofile: new Set((server && server.nofile) || []),   // kind:id of the pieces whose sale file is not in the shop yet
  };
  const fileless = (kind, id) => cat.nofile.has(kind + ':' + (kind === 'calendar' ? calOf(id).id : kind === 'book' ? BOOK.id : id));
  /* the book: the shop's own details, with the admin's manifest (titles, credit, preview pictures) over them when served */
  const BOOK = Object.assign({}, DEF.book, server && server.book ? { title: server.book.title, credit: server.book.credit[0] ? server.book.credit : (DEF.book || {}).credit, pages: server.book.pages, cover: server.book.imgs[0], live: server.book } : {});
  const products = (kind) => cat.products.filter((p) => p.kind === kind);
  const product = (kind, id) => cat.products.find((p) => p.kind === kind && p.id === id) || null;
  const title = (p) => (p ? (AR ? p.title_ar || p.title_en : p.title_en) : '');
  /* a built-in postcard has a picture of its own: the painting on the whole card (cf-<id>, small cs-<id>), never the scan */
  const card = (id, p) => p && p.kind === 'postcard' && !(p.extra && p.extra.img) && window.MG_IMG && MG_IMG.postcard && MG_IMG.postcard[id];
  const img = (id, p) => (p && p.extra && p.extra.img) || 'assets/' + (card(id, p) ? 'cf-' : '') + id + '.webp';
  /* small copy for grids: paintings have one (t-<id>), stickers and uploads use the image itself */
  const thumb = (id, p) => ((p && p.extra && p.extra.img) || /^(s-|u-)|^(girl-bike|truck)$/.test(id) ? img(id, p) : 'assets/' + (card(id, p) ? 'cs-' : 't-') + id + '.webp');
  /* stamps and bookmarks have no shelf price: a piece is priced (and sold) only once the admin gives it its own price (else null) */
  const OWN = ['stamp', 'bookmark'];
  function price(kind, id) {
    if (OWN.includes(kind)) { const p = id && product(kind, id); return p && p.price != null ? Math.round(p.price * (100 - (p.sale || 0))) / 100 : null; }
    const base = cat.prices[kind] != null ? cat.prices[kind] : 0;
    if (kind === 'pack' || kind === 'calendar' || !id) return base;
    const p = product(kind, id); if (!p) return base;
    const e = p.price != null ? p.price : base;
    return Math.round(e * (100 - (p.sale || 0))) / 100;
  }
  /* a printed copy, shipped: the admin switches it on per piece (extra.print = {on, price, size}); the calendar's is prices.calendarPrint */
  function printOf(kind, id) {
    if (kind === 'calendar') { const e = cat.prices.calendarPrint; return e > 0 ? { price: e, size: calOf(id).size || ['A5, portrait', 'A5 طولي'] } : null; }
    /* a decorative stamp is a printed thing: its own price, once its stock is set (the server says so with extra.avail) */
    if (kind === 'stamp') { const s = id && product('stamp', id); return s && s.price > 0 && s.extra && s.extra.avail ? { price: s.price, size: null } : null; }
    const p = id && product(kind, id), pr = p && p.extra && p.extra.print;
    return pr && pr.on && Number(pr.price) > 0 ? { price: Number(pr.price), size: pr.size ? [pr.size, pr.size_ar || pr.size] : null } : null;
  }
  /* the file of a piece is sold unless the admin made it print only (extra.digital false); stamps have no file; stamps and
     bookmarks need their own price */
  function digitalOf(kind, id) {
    if (kind === 'stamp' || fileless(kind, id)) return false;
    if (kind === 'calendar' || kind === 'book') return price(kind, id) > 0;
    const p = id && product(kind, id); if (!p || (p.extra && p.extra.digital === false)) return false;
    const e = price(kind, id); return e != null && (e > 0 || p.price === 0);
  }
  /* stock as the server shows it: no exact count, only 'in' / 'low' (3 or fewer) / 'out', and the most one line may take */
  function stockOf(kind, id) {
    const p = id && product(kind, id), x = p && p.extra;
    if (!x || !x.avail) return { state: null, max: 10 };
    return { state: x.avail, max: Math.max(0, Math.min(10, x.max != null ? x.max : 10)) };
  }
  /* the stamps a printed postcard can carry: priced, in stock, attachable, and allowed on both sides (each "all" or a list) */
  function stampsFor(cardId) {
    const card = product('postcard', cardId); if (!card) return [];
    const ok = (v, id) => v == null || v === 'all' || (Array.isArray(v) && v.includes(id));
    return products('stamp').filter((s) => s.price > 0 && s.extra && s.extra.avail && s.extra.attachable && ok(s.extra.cards, cardId) && ok(card.extra && card.extra.stamps, s.id));
  }
  const shipping = (server && server.shipping) || {};
  /* every country, by its name in the page's language (for the address and for shipping to all countries) */
  const ISO = 'AD AE AF AG AL AM AO AR AT AU AZ BA BB BD BE BF BG BH BI BJ BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CL CM CN CO CR CU CV CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FR GA GB GD GE GH GM GN GQ GR GT GW GY HK HN HR HT HU ID IE IN IQ IR IS IT JM JO JP KE KG KH KM KN KR KW KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MK ML MM MN MR MT MU MV MW MX MY MZ NA NE NG NI NL NO NP NZ OM PA PE PG PH PK PL PS PT PY QA RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SY SZ TD TG TH TJ TL TM TN TO TR TT TW TZ UA UG US UY UZ VA VC VE VN VU WS YE ZA ZM ZW'.split(' ');
  const countries = () => { let dn; try { dn = new Intl.DisplayNames([AR ? 'ar' : 'en'], { type: 'region' }); } catch (e) {} return ISO.map((c) => [c, dn ? dn.of(c) : c]).sort((a, b) => a[1].localeCompare(b[1], AR ? 'ar' : 'en')); };
  /* the shipping zone of a country: its own, else "every other country" when that is open */
  /* a country's shipping zone (as on the server, after Emirates Post's zones): its own fee, else its zone, else every other country */
  const ZONES = { GCC: 'AE SA KW QA BH OM'.split(' '), MENA: 'EG JO LB SY IQ PS YE TR IR SD LY TN DZ MA MR DJ SO KM IL'.split(' '), EUR: 'AD AL AT BA BE BG BY CH CY CZ DE DK EE ES FI FR GB GR HR HU IE IS IT LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS RU SE SI SK SM UA VA XK'.split(' '), AME: 'US CA MX AG AR BB BO BR BS BZ CL CO CR CU DM DO EC GD GT GY HN HT JM KN LC NI PA PE PY SR SV TT UY VC VE'.split(' '), ASIA: 'AF AM AZ BD BN BT CN GE HK ID IN JP KG KH KP KR KZ LA LK MM MN MV MY NP PH PK SG TH TJ TL TM TW UZ VN AU NZ FJ PG'.split(' ') };
  const shipZone = (c) => { if (!/^[A-Z]{2}$/.test(c || '') || !ISO.includes(c)) return null; if (shipping[c]) return shipping[c];
    for (const z in ZONES) if (ZONES[z].includes(c)) return shipping[z] || shipping.ALL || null; return shipping.ALL || null; };
  /* where the visitor is (Cloudflare tells the server; a signed-in buyer's saved address wins), and what shipping costs there */
  const visitor = () => { const u = user.get(), a = u && u.addr && u.addr.country; return a || (server && server.visitor) || ''; };
  const countryName = (c) => { try { return new Intl.DisplayNames([AR ? 'ar' : 'en'], { type: 'region' }).of(c); } catch (e) { return c; } };
  const shipHere = () => { const c = visitor(), z = shipZone(c); return z ? { country: c, name: countryName(c), fee: z.fee || 0 } : null; };
  const isFree = (kind, id) => { const p = id && product(kind, id); return !!p && p.price === 0; };
  /* in Arabic the price is isolated (LRI…PDI) so brackets and commas around it keep their places */
  /* fmtEur: the exact euros (what PayPal charges, past orders); fmt: the price shown, in the visitor's own currency when the
     server knows it (cur = {code, rate}, the day's rate), rounded the way a shop would, else in euros */
  const fmtEur = (e) => { if (e === 0) return t('Free', 'مجانًا'); const s = '€' + (Math.round(e * 100) % 100 ? e.toFixed(2) : String(Math.round(e))); return AR ? '⁦' + s + '⁩' : s; };
  const CUR = server && server.cur && server.cur.rate > 0 && /^[A-Z]{3}$/.test(server.cur.code) ? server.cur : null;
  const fmt = (e) => { if (!CUR || !e) return fmtEur(e); const v = e * CUR.rate, d = v < 20 ? 2 : 0; let s;
    try { s = new Intl.NumberFormat(AR ? 'ar-u-nu-latn' : 'en', { style: 'currency', currency: CUR.code, minimumFractionDigits: d, maximumFractionDigits: d }).format(d ? v : Math.round(v)); } catch (x) { return fmtEur(e); }
    return AR ? '⁦' + s + '⁩' : s; };
  const KIND = {
    painting: ['Painting, PDF and JPG', 'لوحة، PDF وJPG'], postcard: ['Postcard, PDF and JPG', 'بطاقة بريدية، PDF وJPG'],
    sticker: ['Sticker, PNG', 'ملصق، PNG'], pack: ['Sticker pack, PNG', 'مجموعة ملصقات، PNG'], calendar: ['Calendar, PDF', 'تقويم، PDF'],
    design: ['Design, PDF', 'تصميم، PDF'], book: ['Book, PDF', 'كتاب، PDF'],
    stamp: ['Decorative stamp, printed. Not valid for postage', 'طابع تذكاري مطبوع، لا يصلح للبريد'], bookmark: ['Bookmark, PDF', 'فاصل كتاب، PDF'],
  };
  const kindLabel = (k) => L(KIND[k] || ['Digital file', 'ملف رقمي']);

  /* ---------- the bag (kept in this browser; the server prices every line again at checkout) ---------- */
  const bag = {
    /* calendar-only opening: a bag kept from before holds only what can be bought now */
    get() { const a = store.get('mgBag', []); return Array.isArray(a) ? (server && server.only === 'calendar' ? a.filter((x) => x && x.kind === 'calendar' && CALS.some((c) => c.id === x.k) && !x.pack) : a) : []; },
    set(a) { store.set('mgBag', a); paintBag(); rerender('bag'); },
    count() { return this.get().length; },
    total() { return this.get().reduce((n, x) => n + (+x.p || 0) * (x.q || 1), 0); },
    printed() { return this.get().some((x) => x.fmt === 'print'); },
    /* a line is one piece in one form: the file (fmt unset) or a printed copy (fmt 'print', with a quantity q) */
    has(kind, id, fmt) { return this.get().some((x) => x.kind === kind && x.k === id && (x.fmt || '') === (fmt || '')); },
    /* extra may carry fmt:'print', q (1-10, never above what is left) and, for a printed postcard, stamp: the id of a decorative
       stamp to go on each card (the line's price is then the card and the stamp; a card with another stamp is another line) */
    add(kind, id, extra) {
      const fmt = (extra && extra.fmt) || '', sid = (extra && extra.stamp) || '', a = this.get();
      if (kind !== 'pack' && a.some((x) => x.kind === kind && x.k === id && (x.fmt || '') === fmt && (x.stamp || '') === sid)) return false;
      if (sid && !(kind === 'postcard' && fmt === 'print' && stampsFor(id).some((s) => s.id === sid) && stockOf('stamp', sid).state !== 'out')) return false;
      if (fmt === 'print' && kind !== 'calendar' && stockOf(kind, id).state === 'out') return false;
      if (!fmt && kind !== 'pack' && !digitalOf(kind, id)) return false;
      if (kind === 'pack' && ((extra && extra.pack) || []).some((x) => fileless('sticker', x))) return false;
      const p = product(kind, id), c = calOf(id);
      const line = kind === 'calendar' ? { k: c.id, kind, t: c.title[0], ta: c.title[1], p: price('calendar'), img: c.mock || c.img || 'assets/t-v2-00.webp' }
        : kind === 'book' ? { k: BOOK.id, kind, t: BOOK.title[0], ta: BOOK.title[1], p: price('book'), img: BOOK.cover }
        : { k: id, kind, t: p ? p.title_en : id, ta: p ? p.title_ar || p.title_en : id, p: price(kind, id), img: thumb(id, p) };
      if (fmt === 'print') { const pr = printOf(kind, id); if (!pr) return false; line.p = pr.price; line.fmt = 'print'; line.q = 1; }
      const ex = Object.assign({}, extra || {}); delete ex.stamp; delete ex.q;
      Object.assign(line, ex);
      if (fmt === 'print') line.q = Math.max(1, Math.min(kind === 'calendar' ? 10 : this.maxQ(Object.assign({ stamp: sid }, line)), parseInt(extra && extra.q) || 1));
      if (sid) { const s = product('stamp', sid); line.stamp = sid; line.sp = s.price; line.p = +line.p + s.price; line.st = s.title_en; line.sta = s.title_ar || s.title_en; }
      a.push(line); this.set(a); bump(); return true;
    },
    /* the most copies one printed line may take: 10, or fewer when the card or its stamp is running out */
    maxQ(x) { if (!x || x.fmt !== 'print' || x.kind === 'calendar') return 10; let m = stockOf(x.kind, x.k).max; if (x.stamp) m = Math.min(m, stockOf('stamp', x.stamp).max); return Math.max(1, m); },
    /* a line that can no longer be bought as it is (sold out, the stamp gone): shown in the bag and at checkout */
    soldOut(x) { if (!x || x.kind === 'calendar' || x.kind === 'book' || x.kind === 'pack') return false;
      if (x.fmt === 'print') return stockOf(x.kind, x.k).state === 'out' || !printOf(x.kind, x.k) || (!!x.stamp && (!stampsFor(x.k).some((s) => s.id === x.stamp) || stockOf('stamp', x.stamp).state === 'out'));
      return false; },
    remove(i) { const a = this.get(); a.splice(i, 1); this.set(a); },
    qty(i, q) { const a = this.get(); if (a[i] && a[i].fmt === 'print') { a[i].q = Math.max(1, Math.min(this.maxQ(a[i]), q)); this.set(a); } },
    drop(kind, id, fmt) { this.set(this.get().filter((x) => !(x.kind === kind && x.k === id && (x.fmt || '') === (fmt || '')))); },
    /* four or more loose stickers go in as one pack at the pack price; loose ones and packs not yet full are regrouped together */
    group() {
      const loose = (x) => x.kind === 'sticker' && !x.fmt && !isFree('sticker', x.k), open = (x) => x.kind === 'pack' && x.pack && x.pack.length < 6;
      const ids = this.get().flatMap((x) => (loose(x) ? [x.k] : open(x) ? x.pack : [])); if (ids.length < 4) return false;
      this.set(this.get().filter((x) => !loose(x) && !open(x))); this.stickers(ids);
      toast(t('Your stickers went in as one pack, ', 'دخلت ملصقاتكم السلة مجموعةً واحدة بسعر ') + fmt(price('pack')) + '.'); return true;
    },
    toggle(kind, id, fmt) { if (this.has(kind, id, fmt)) { this.drop(kind, id, fmt); return false; } this.add(kind, id, fmt ? { fmt } : undefined); return true; },
    clear() { this.set([]); },
    /* stickers: every six (or four and more left over) go in as one pack at the pack price, the rest one by one */
    stickers(ids) {
      const a = this.get(); const free = ids.filter((id) => isFree('sticker', id)); let rest = ids.filter((id) => !free.includes(id));
      while (rest.length) {
        const n = rest.length >= 6 ? 6 : rest.length > 3 ? rest.length : 0; if (!n) break;
        const pk = rest.slice(0, n); rest = rest.slice(n);
        a.push({ k: 'pack-' + Date.now().toString(36) + a.length, kind: 'pack', t: `Sticker pack, ${pk.length} stickers`, ta: `مجموعة ملصقات، ${pk.length} ملصقات`, p: price('pack'), img: thumb(pk[0], product('sticker', pk[0])), pack: pk });
      }
      rest.concat(free).forEach((id) => { const p = product('sticker', id); a.push({ k: id, kind: 'sticker', t: p ? p.title_en : id, ta: p ? p.title_ar : id, p: price('sticker', id), img: thumb(id, p) }); });
      this.set(a); bump();
    },
  };
  function bump() { if (still) return; $$('.bagb').forEach((b) => { b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop'); setTimeout(() => b.classList.remove('hop'), 1000); }); $$('.bagb .bn').forEach((b) => b.animate && b.animate([{ transform: 'translateY(-5px)' }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.34,1.56,.64,1)' })); }
  function paintBag() {
    const n = bag.count();
    $$('[data-bagn]').forEach((e) => (e.textContent = n));
    $$('.bagb').forEach((b) => { b.classList.toggle('has', n > 0); b.setAttribute('aria-label', t('Bag', 'السلة') + (n ? ` (${n})` : '')); });
    if (sheetEl && sheetEl.open) fillSheet();
  }

  /* the bag sheet */
  let sheetEl = null;
  function openBag() {
    if (!sheetEl) {
      sheetEl = doc.createElement('dialog'); sheetEl.className = 'bagd'; sheetEl.setAttribute('aria-labelledby', 'bagd-h'); doc.body.append(sheetEl);
      sheetEl.addEventListener('click', (e) => { if (e.target === sheetEl || e.target.closest('[data-close]')) sheetEl.close(); const r = e.target.closest('[data-rm]'); if (r) bag.remove(+r.dataset.rm); });
    }
    fillSheet(); if (!sheetEl.open) sheetEl.showModal();
  }
  function fillSheet() {
    const a = bag.get(); sheetEl.dir = AR ? 'rtl' : 'ltr';
    sheetEl.innerHTML = `<div class="bagd-in paper"><span class="fill"></span>
      <div class="bagd-hd"><h2 id="bagd-h">${t('Your bag', 'سلتكم')}</h2><button class="x" type="button" data-close aria-label="${t('Close', 'إغلاق')}">✕</button></div>
      ${a.length ? `<ul class="bagd-ls">${a.map((x, i) => `<li><span class="th"><img src="${esc(x.img)}" alt=""></span><div class="nm"><b>${esc(AR ? x.ta || x.t : x.t)}</b><small>${x.kind === 'stamp' ? esc(kindLabel('stamp')) + (x.q > 1 ? ' × ' + x.q : '') : x.fmt === 'print' ? esc(t('Printed and shipped', 'مطبوعة وتُشحن')) + (x.q > 1 ? ' × ' + x.q : '') : esc(kindLabel(x.kind))}</small>${x.stamp ? `<small>${esc(t(`With the decorative stamp ${x.st || x.stamp}`, `مع الطابع التذكاري ${x.sta || x.st || x.stamp}`))}</small>` : ''}${bag.soldOut(x) ? `<small class="so">${t('Sold out. Remove it to go on.', 'نفدت. أزيلوها للمتابعة.')}</small>` : ''}</div><div class="pr"><span>${fmt((+x.p || 0) * (x.q || 1))}</span><button type="button" class="rm" data-rm="${i}">${t('Remove', 'إزالة')}</button></div></li>`).join('')}</ul>
      <div class="bagd-ft"><p class="tt"><span>${t('Total', 'المجموع')}</span><b>${fmt(bag.total())}</b></p><a class="ink" href="checkout.html">${t('Checkout', 'إتمام الشراء')}</a><p class="note">${bag.printed() ? t('Shipping is added at checkout.', 'تُضاف أجرة الشحن عند إتمام الشراء.') : t('Digital files. The download links reach your email as soon as you pay.', 'ملفات رقمية. تصل روابط التحميل إلى بريدكم فور الدفع.')}</p></div>`
      : `<div class="bagd-em"><p>${t('Your bag is empty.', 'السلة فارغة.')}</p><a class="go" href="shop.html">${t('See the shop', 'تصفحوا المتجر')}</a></div>`}</div>`;
  }

  /* ---------- the server ---------- */
  async function api(method, path, body) {
    try {
      const r = await fetch(path, { method, credentials: 'same-origin', headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
      if (!(r.headers.get('content-type') || '').includes('json')) return { ok: false, status: r.status, offline: true, data: null };
      return { ok: r.ok, status: r.status, data: await r.json() };
    } catch (e) { return { ok: false, status: 0, offline: true, data: null }; }
  }
  const user = {
    get() { return store.get('mgUser', null); },
    set(u) { const was = JSON.stringify(this.get()); store.set('mgUser', u); paintAcct(); if (ready && was !== JSON.stringify(u)) rerender('user'); },
    async sync() { const r = await api('GET', '/api/me'); if (r.offline) return this.get(); const u = (r.data && r.data.user) || null; this.set(u); return u; },
    async out() { this.set(null); await api('POST', '/api/logout'); },
  };
  function paintAcct() {
    const u = user.get();
    $$('.acct').forEach((a) => {
      a.href = u ? 'profile.html' : 'account.html';
      /* the header's icon stays; signed in, it carries the first letter of the name */
      if (a.classList.contains('ico')) { a.classList.toggle('in', !!u); a.setAttribute('aria-label', u ? t('Your account', 'حسابكم') : t('Sign in', 'الدخول')); a.querySelector('.ini').textContent = u ? (u.name || u.email || '?').trim()[0].toUpperCase() : '';
        /* with a photo, the photo takes the icon's place */
        let av = a.querySelector('img.av'); a.classList.toggle('ph', !!(u && u.photo));
        if (u && u.photo) { if (!av) { av = doc.createElement('img'); av.className = 'av'; av.alt = ''; a.append(av); } if (av.getAttribute('src') !== u.photo) av.src = u.photo; } else if (av) av.remove();
        return; }
      a.innerHTML = u ? `<b aria-hidden="true">${esc((u.name || u.email || '?').trim()[0].toUpperCase())}</b><span class="sr">${t('Your account', 'حسابكم')}</span>` : `<span>${t('Sign in', 'الدخول')}</span>`;
    });
  }

  /* ---------- a short note at the foot of the screen ---------- */
  function toast(msg) {
    let el = $('.mgtoast'); if (!el) { el = doc.createElement('p'); el.className = 'mgtoast'; el.setAttribute('role', 'status'); doc.body.append(el); }
    el.textContent = msg; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 2400);
  }

  /* ---------- torn edges: a ragged polygon per element, redrawn when sizes change ---------- */
  const rnd = (seed) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  function tearOne(el, amp, seed, topOnly) {
    return; /* the collage's torn edges were retired with the Nov 2026 design system: sheets are flat now */
    const w = el.offsetWidth, h = el.offsetHeight; if (!w || !h) return;
    const key = w + 'x' + h; if (el._torn === key) return; el._torn = key;
    const r = rnd(seed), pts = [], step = Math.max(5, amp * 0.9);
    const j = () => Math.max(0, amp + (r() - 0.5) * 2 * amp * 0.9), P = (x, y) => pts.push(`${((x / w) * 100).toFixed(2)}% ${((y / h) * 100).toFixed(2)}%`);
    for (let x = 0; x <= w; x += step) P(x, j());
    if (topOnly) { P(w, h); P(0, h); }
    else { for (let y = 0; y <= h; y += step) P(w - j(), y); for (let x = w; x >= 0; x -= step) P(x, h - j()); for (let y = h; y >= 0; y -= step) P(j(), y); }
    el.style.clipPath = `polygon(${pts.join(',')})`;
  }
  let tearQueued = false;
  function tear() {
    if (tearQueued) return; tearQueued = true;
    requestAnimationFrame(() => {
      tearQueued = false;
      $$('[data-tear],[data-tear-top]').forEach((el) => {
        if (el._seed == null) { el._seed = 1000 + (tear.n = (tear.n || 0) + 1) * 97; }
        tearOne(el, +(el.dataset.tear || el.dataset.tearTop), el._seed, 'tearTop' in el.dataset);
      });
    });
  }

  /* ---------- pages ---------- */
  const pages = []; let ready = false;
  function page(fn) { pages.push(fn); if (ready) run(fn, 'init'); }
  function run(fn, why) { try { fn(why); } catch (e) { console.error(e); } }
  /* on the live shop the addresses carry no ".html" (the server sends /x.html to /x): links are written clean so no click
     waits for that hop; the static preview has no server, so its links stay as they are */
  /* MG_ROUTES (assets/js/routes.js, written by tools/build-web.mjs from web/routes.json) maps a page file to its public address */
  const R = window.MG_ROUTES || {};
  const pathOf = (file) => R[file] || '/' + file.replace(/\.html$/, '');
  const cleanLinks = () => { if (!server) return;
    /* the Worker serves pages with <base href="/">, so a bare "#x" link would point at the home page: keep it on this page */
    const based = !!doc.querySelector('base[href]');
    $$('a[href*=".html"]').forEach((a) => { const h = a.getAttribute('href'); if (/^[a-z]+:|^\/\//i.test(h)) return;
      a.setAttribute('href', h.replace(/^\/?([\w-]+\.html)(?=$|[?#])/, (m, f) => pathOf(f))); });
    if (based) $$('a[href^="#"]').forEach((a) => { const h = a.getAttribute('href'); if (h.length > 1) a.setAttribute('href', location.pathname + location.search + h); }); };
  /* links drawn later (the account link, cards) are made clean the moment they are pressed */
  if (server) ['pointerdown', 'click', 'focusin'].forEach((ev) => doc.addEventListener(ev, (e) => { if (e.target.closest && e.target.closest('a[href*=".html"], a[href^="#"]')) cleanLinks(); }, true));
  function rerender(why) { if (!ready) return; pages.forEach((fn) => run(fn, why || 'init')); $$('[data-price]').forEach((e) => (e.textContent = fmt(price(e.dataset.price, e.dataset.pid)))); paintAcct(); paintBag(); tear(); cleanLinks(); soon(); }
  /* a piece whose file is not in the shop yet cannot go in the bag: its button says so */
  function soon() {
    if (!cat.nofile.size) return;
    $$('[data-add],[data-buy-book]').forEach((b) => {
      if (b.dataset.fmt === 'print') return;
      const k = b.dataset.buyBook != null ? 'book' : b.dataset.add; if (!fileless(k, k === 'calendar' ? b.dataset.cal : b.dataset.id)) return;
      b.disabled = true; b.textContent = t('Coming soon', 'قريبًا'); b.classList.add('is-soon');
    });
  }

  /* ---------- header, menu, newsletter ---------- */
  function shell() {
    const head = $('header');
    if (head) {
      const set = () => root.style.setProperty('--head', head.offsetHeight + 'px'); set(); new ResizeObserver(set).observe(head);
      const on = () => head.classList.toggle('stuck', scrollY > 4); on(); addEventListener('scroll', on, { passive: true });
    }
    const lb = $('#lang'); if (lb) lb.addEventListener('click', () => setLang(!AR));
    $$('.bagb').forEach((b) => b.addEventListener('click', openBag));
    const sb = $('#shopb'), sd = $('#shopdd');
    if (sb && sd) {
      const cur = location.pathname.replace(/\/+$/, '') || '/';
      const here = (Object.keys(R).find((f) => R[f] === cur) || location.pathname.split('/').pop() || 'index.html').replace(/\.html$/, '');
      if (['shop', 'paintings', 'postcards', 'stickers', 'calendar', 'designs', 'book'].includes(here)) { sb.classList.add('cur'); const a = sd.querySelector(`a[href="${here}.html"], a[href="${pathOf(here + '.html')}"]`); if (a) a.setAttribute('aria-current', 'page'); }
      const open = (on) => { sd.hidden = !on; sb.setAttribute('aria-expanded', on); };
      sb.addEventListener('click', (e) => { e.stopPropagation(); open(sd.hidden); });
      /* with a mouse the list opens on hover, as on the reference, and closes a moment after the pointer leaves */
      if (matchMedia('(hover:hover)').matches) { const dd = sb.parentNode; let tm = 0;
        dd.addEventListener('pointerenter', () => { clearTimeout(tm); open(true); });
        dd.addEventListener('pointerleave', () => { tm = setTimeout(() => open(false), 160); }); }
      doc.addEventListener('click', (e) => { if (!sd.hidden && !e.target.closest('.dd')) open(false); });
      addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sd.hidden) { open(false); sb.focus(); } });
    }
    const paint = () => { paintLinks(); countdown(); const b = $('#lang'); if (b) b.textContent = b.hasAttribute('data-full') ? (AR ? 'English' : 'العربية') : (AR ? 'EN' : 'ع'); };
    paint(); pages.push((why) => { if (why === 'lang') paint(); }); setInterval(countdown, 1000);
    const mb = $('#menub'), mm = $('#mmenu');
    if (mb && mm) {
      const toggle = (open) => { mm.hidden = !open; mb.setAttribute('aria-expanded', open); doc.body.style.overflow = open ? 'hidden' : ''; };
      mb.addEventListener('click', () => toggle(mm.hidden));
      mm.addEventListener('click', (e) => { if (e.target.closest('a')) toggle(false); if (e.target.closest('[data-openbag]')) { toggle(false); openBag(); } });
      addEventListener('keydown', (e) => { if (e.key === 'Escape' && !mm.hidden) toggle(false); });
    }
    /* newsletter: it only says thank you once the server has the address */
    const nl = $('#nl');
    if (nl) nl.addEventListener('submit', async (e) => {
      e.preventDefault(); const v = $('#nl-mail'), ok = $('#nl-ok'), bad = t('That did not go through. Please try again later.', 'لم يصل الطلب. حاولوا مرة أخرى لاحقًا.');
      if (!(v.validity.valid && v.value)) { ok.textContent = t('Please enter a valid email, like name@mail.com', 'اكتبوا بريدًا إلكترونيًا صحيحًا، مثل name@mail.com'); return; }
      ok.textContent = t('Sending…', 'جارٍ الإرسال…');
      const r = await api('POST', '/api/subscribe', { email: v.value, source: 'footer' });
      ok.textContent = r.ok ? t('Thank you. New pieces will reach your inbox.', 'شكرًا لكم. ستصلكم الأعمال الجديدة على بريدكم.') : bad; if (r.ok) v.value = '';
    });
    /* any [data-add="calendar"] puts the calendar in the bag; [data-add-kind][data-add-id] toggles one piece */
    doc.addEventListener('click', (e) => {
      const sh = e.target.closest('[data-share]'); if (sh) { e.preventDefault(); share(sh); return; }
      if (shrm && !e.target.closest('.shrm')) closeShare();
      const b = e.target.closest('[data-add]'); if (!b) return; e.preventDefault();
      const cid = b.dataset.cal || DEF.calendar.id;
      if (b.dataset.fmt === 'print') { const on = bag.toggle(b.dataset.add, b.dataset.add === 'calendar' ? cid : b.dataset.id, 'print'); if (on) toast(t('The printed copy is in your bag.', 'أُضيفت النسخة المطبوعة إلى السلة.')); }
      else if (b.dataset.add === 'calendar') { if (b.classList.contains('add') && bag.has('calendar', cid)) bag.drop('calendar', cid); else { const added = bag.add('calendar', cid); toast(added ? t('The calendar is in your bag.', 'أُضيف التقويم إلى السلة.') : t('The calendar is already in your bag.', 'التقويم في السلة.')); } }
      else if (isFree(b.dataset.add, b.dataset.id) && !bag.has(b.dataset.add, b.dataset.id)) { bag.add(b.dataset.add, b.dataset.id); location.href = 'checkout.html'; }
      else bag.toggle(b.dataset.add, b.dataset.id);
    });
    addEventListener('keydown', (e) => { if (e.key === 'Escape') closeShare(); }); addEventListener('scroll', closeShare, { passive: true });
    addEventListener('storage', (e) => { if (e.key === 'mgBag') rerender('bag'); if (e.key === 'mgUser') rerender('user'); });
    new ResizeObserver(() => tear()).observe(doc.body); addEventListener('load', () => tear());
  }

  /* ---------- share: the phone's own share sheet when there is one, else a small menu ---------- */
  const PAGE = { painting: 'paintings.html', postcard: 'postcards.html', sticker: 'stickers.html', calendar: 'calendar.html', design: 'designs.html', book: 'book.html' };
  const IC = {
    share: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M8 7.5L12 3.5l4 4M5 12.5v6.2c0 .7.6 1.3 1.3 1.3h11.4c.7 0 1.3-.6 1.3-1.3v-6.2"/></svg>',
    whatsapp: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2a9.8 9.8 0 0 0-8.4 14.8L2.2 21.8l4.9-1.3A9.8 9.8 0 1 0 12 2.2zm0 1.8a8 8 0 1 1-4.2 14.8l-.3-.2-2.8.8.8-2.7-.2-.3A8 8 0 0 1 12 4zm-3.300 3.900c-.2 0-.5.1-.7.4-.3.300-1 1-1 2.300s1 2.700 1.200 2.900c.1.2 2 3.200 5 4.300 2.400.9 2.900.7 3.400.7.500-.1 1.700-.7 1.900-1.400.2-.7.2-1.200.2-1.400-.1-.1-.3-.2-.600-.4l-2-.9c-.300-.1-.5-.2-.7.1l-.9 1.200c-.2.2-.3.2-.6.1-.300-.2-1.200-.5-2.300-1.400-.9-.800-1.400-1.700-1.600-2-.2-.3 0-.5.1-.600l.5-.5c.1-.2.2-.300.3-.5.1-.2 0-.4 0-.5l-.9-2.200c-.2-.5-.4-.5-.6-.5z"/></svg>',
    facebook: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.500 21v-7.500h2.500l.4-3h-2.900V8.600c0-.9.300-1.500 1.500-1.500h1.500V4.400c-.3 0-1.200-.1-2.200-.1-2.200 0-3.800 1.400-3.800 3.900v2.300H8v3h2.500V21z"/></svg>',
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.700 3.500h3l-6.600 7.500 7.700 10.200h-6l-4.700-6.200-5.400 6.200h-3l7-8L2.300 3.500h6.200l4.300 5.600zm-1 15.900h1.700L7.500 5.200H5.700z"/></svg>',
    pinterest: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500a9.500 9.500 0 0 0-3.500 18.300c-.1-.8-.2-2 0-2.800l1.100-4.700s-.3-.6-.3-1.400c0-1.300.8-2.300 1.700-2.300.800 0 1.200.6 1.200 1.300 0 .8-.5 2-.8 3.100-.2.9.5 1.700 1.400 1.700 1.700 0 3-1.800 3-4.400 0-2.300-1.700-3.900-4-3.900a4.200 4.200 0 0 0-4.400 4.200c0 .8.3 1.700.7 2.200.1.100.1.200.1.300l-.3 1.100c0 .2-.1.200-.3.100-1.200-.6-1.900-2.300-1.900-3.700 0-3 2.200-5.800 6.300-5.800 3.300 0 5.900 2.400 5.900 5.500 0 3.300-2.100 6-5 6-1 0-1.900-.5-2.200-1.100l-.6 2.300c-.2.800-.8 1.900-1.200 2.500A9.500 9.500 0 1 0 12 2.500z"/></svg>',
    telegram: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.700 4.300L3.600 10.900c-1.200.5-1.200 1.100-.2 1.400l4.400 1.400 1.700 5.100c.2.600.4.800.8.800s.600-.2.900-.5l2.100-2.100 4.400 3.300c.8.400 1.400.2 1.600-.8l2.900-13.600c.3-1.200-.5-1.800-1.500-1.600zM9.400 13.400l8.300-5.200c.4-.2.700-.1.4.2l-6.900 6.200-.3 3.200z"/></svg>',
    link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.600 13.400a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1 1.400 1.400 1-1a2 2 0 0 1 2.900 2.900l-3 3a2 2 0 0 1-2.900 0zm2.800-2.800a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1-1.400-1.400-1 1a2 2 0 0 1-2.900-2.900l3-3a2 2 0 0 1 2.900 0z"/></svg>',
    instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7.300a4.700 4.700 0 1 0 0 9.400 4.700 4.700 0 0 0 0-9.400zm0 7.700a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm6-7.900a1.100 1.100 0 1 1-2.200 0 1.100 1.100 0 0 1 2.200 0zM16.300 3H7.700A4.700 4.700 0 0 0 3 7.700v8.600A4.700 4.700 0 0 0 7.700 21h8.600a4.700 4.700 0 0 0 4.700-4.700V7.700A4.700 4.700 0 0 0 16.300 3zm3 13.300a3 3 0 0 1-3 3H7.700a3 3 0 0 1-3-3V7.700a3 3 0 0 1 3-3h8.600a3 3 0 0 1 3 3z"/></svg>',
    tiktok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16.500 3h-3v12.300a2.600 2.600 0 1 1-2.600-2.600c.3 0 .5 0 .8.100V9.700a5.700 5.700 0 1 0 4.800 5.600V9.100c1.200.9 2.600 1.300 4 1.300V7.400c-2.200 0-4-1.900-4-4.400z"/></svg>',
    email: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.500 5.500h17a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-17a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1zm1.300 1.800v.4l7.200 5 7.200-5v-.4zm14.400 2.600L12 14.900 4.800 9.900v6.800h14.400z"/></svg>',
  };
  /* the address people share: on the live site a small page of its own (so the link shows the piece's picture), else the piece's place on its page */
  const shareUrl = (kind, id) => { const base = 'https://www.massandgrass.com/'; return cat.live ? `${base}s/${kind}/${encodeURIComponent(id || 'calendar')}` : base + PAGE[kind].replace('.html', '') + (kind === 'calendar' || kind === 'book' ? '' : '#' + id); };
  const shareName = (kind, id) => { const p = product(kind, id); return kind === 'calendar' ? (id && calOf(id).id === id && calOf(id).title ? L(calOf(id).title) : t('Things kept in bottles, the calendar', 'أشياء نحفظها في قوارير، التقويم')) : kind === 'book' ? L(BOOK.title) : title(p) || id; };
  const shareBtn = (kind, id) => `<button type="button" class="shr" data-share="${kind}" data-id="${esc(id || '')}" aria-label="${esc(t('Share', 'شاركوها') + ': ' + shareName(kind, id))}">${IC.share}</button>`;
  let shrm = null;
  function closeShare() { if (shrm) { shrm.remove(); shrm = null; } }
  async function share(btn) {
    const kind = btn.dataset.share, id = btn.dataset.id, url = shareUrl(kind, id), name = shareName(kind, id);
    const text = kind === 'book' ? t(`${name}, a book with drawings by Farah Al-Helou`, `${name}، كتاب برسوم فرح الحلو`) : kind === 'calendar' ? t(`${name}, a calendar by Farah Al-Helou from Gaza`, `${name}، تقويم لفرح الحلو من غزة`) : t(`${name}, a watercolour by Farah Al-Helou from Gaza`, `${name}، لوحة مائية لفرح الحلو من غزة`);
    if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: 'Mass & Grass', text, url }); } catch (e) {} return; }
    if (shrm && shrm._for === btn) return closeShare(); closeShare();
    const u = encodeURIComponent(url), tx = encodeURIComponent(text), image = encodeURIComponent('https://www.massandgrass.com/' + (kind === 'calendar' ? (id === 'palestine-2027' ? 'assets/pm-1.webp' : id === 'gaza-2027' ? 'assets/gz-hero-m.webp' : 'assets/v2-00.webp') : kind === 'book' ? BOOK.cover : img(id, product(kind, id))));
    const rows = [['whatsapp', 'WhatsApp', `https://wa.me/?text=${tx}%20${u}`], ['facebook', 'Facebook', `https://www.facebook.com/sharer/sharer.php?u=${u}`], ['x', 'X', `https://twitter.com/intent/tweet?text=${tx}&url=${u}`],
      ['pinterest', 'Pinterest', `https://pinterest.com/pin/create/button/?url=${u}&media=${image}&description=${tx}`], ['telegram', 'Telegram', `https://t.me/share/url?url=${u}&text=${tx}`]];
    shrm = doc.createElement('div'); shrm.className = 'shrm'; shrm._for = btn; shrm.setAttribute('role', 'menu'); shrm.dir = AR ? 'rtl' : 'ltr';
    shrm.innerHTML = rows.map((r) => `<a role="menuitem" href="${r[2]}" target="_blank" rel="noopener noreferrer">${IC[r[0]]}${r[1]}</a>`).join('') + `<button type="button" role="menuitem" data-copy>${IC.link}${t('Copy the link', 'انسخوا الرابط')}</button>`;
    (btn.closest('dialog') || doc.body).append(shrm);
    const r = btn.getBoundingClientRect(), host = btn.closest('dialog'), hr = host ? host.getBoundingClientRect() : { left: -scrollX, top: -scrollY };
    const w = shrm.offsetWidth, h = shrm.offsetHeight, left = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 8)), top = r.bottom + h + 8 > innerHeight ? r.top - h - 8 : r.bottom + 8;
    shrm.style.left = left - hr.left + 'px'; shrm.style.top = top - hr.top + 'px';
    shrm.addEventListener('click', async (e) => { if (e.target.closest('[data-copy]')) { try { await navigator.clipboard.writeText(url); toast(t('Link copied.', 'نُسخ الرابط.')); } catch (er) { toast(url); } } closeShare(); });
    shrm.querySelector('a').focus();
  }
  /* the shop's own social links (the admin's settings); the contact e-mail is always there */
  /* the admin's links, on any [data-link] (footer, story, contact): a full address, or just the name of the page */
  const LB = { instagram: 'https://instagram.com/', facebook: 'https://facebook.com/', tiktok: 'https://tiktok.com/@', whatsapp: 'https://wa.me/', kofi: 'https://ko-fi.com/' };
  function linkUrl(k) {
    const v = String((cat.links || {})[k] || '').trim();
    if (k === 'email') return 'mailto:' + (v.replace(/^mailto:/, '') || 'info@massandgrass.com');
    if (!v) return '';
    if (/^https?:\/\//i.test(v)) return v;
    if (k === 'whatsapp') return LB.whatsapp + v.replace(/\D/g, '');
    return !LB[k] || /^[\w-]+(\.[\w-]+)+\//.test(v) ? 'https://' + v : LB[k] + v.replace(/^@/, '');
  }
  function paintLinks() {
    $$('[data-link]').forEach((a) => {
      const k = a.dataset.link, v = linkUrl(k);
      if (!v && (k === 'kofi' || k === 'donate')) { a.href = 'story.html#support'; return; }
      /* once the admin fills the link, "soon" goes */
      const sub = a.querySelector('.sc>span'); if (sub && v) { sub.dataset.ar = k === 'kofi' ? 'Ko-fi' : 'بأي مبلغ'; sub.dataset.en = k === 'kofi' ? 'Ko-fi' : 'Any amount'; sub.textContent = AR ? sub.dataset.ar : sub.dataset.en; }
      a.hidden = !v; if (!v) return;
      a.href = v; a.toggleAttribute('data-set', true);
      if (/^https?:/.test(v)) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    });
  }
  /* the strip above the header: the time left to 2027 on the visitor's own clock; once the year begins the count goes (html.y27) */
  const END = new Date(2027, 0, 1).getTime();
  function countdown() {
    const s = Math.floor((END - Date.now()) / 1000), p = (n) => String(n).padStart(2, '0');
    root.classList.toggle('y27', s <= 0); if (s <= 0) return;
    const d = Math.floor(s / 86400), days = AR ? d + (d === 1 ? ' يوم' : d === 2 ? ' يومان' : d > 2 && d <= 10 ? ' أيام' : ' يومًا') : d + (d === 1 ? ' day' : ' days');
    $$('[data-cdt]').forEach((e) => { e.textContent = (d ? days + ' ' : '') + `${p(Math.floor((s % 86400) / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`; });
  }
  function paintSocial() {
    const el = $('#soc'); if (!el) return; const k = cat.links || {}, mail = k.email || 'info@massandgrass.com';
    const url = (v, base) => (/^https?:\/\//.test(v) ? v : base + String(v).replace(/^@/, ''));
    const rows = [k.instagram && ['instagram', 'Instagram', url(k.instagram, 'https://instagram.com/')], k.facebook && ['facebook', 'Facebook', url(k.facebook, 'https://facebook.com/')], k.tiktok && ['tiktok', 'TikTok', url(k.tiktok, 'https://tiktok.com/@')],
      k.whatsapp && ['whatsapp', 'WhatsApp', url(k.whatsapp, 'https://wa.me/').replace(/[+\s]/g, '')], ['email', 'E-mail', 'mailto:' + mail]].filter(Boolean);
    /* the foot of the page: the networks as words, set like the menu (the e-mail is already in the contact list), and a way back up */
    el.innerHTML = rows.filter((r) => r[0] !== 'email').map((r) => `<a href="${esc(r[2])}" target="_blank" rel="noopener noreferrer">${r[1]}</a>`).join('') +
      `<a href="#top" data-top>${t('Back to top', 'إلى أعلى الصفحة')}</a>`;
    const up = el.querySelector('[data-top]'); if (up) up.addEventListener('click', (e) => { e.preventDefault(); scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); const m = $('#main'); if (m) { m.setAttribute('tabindex', '-1'); m.focus({ preventScroll: true }); } });
    /* the footer's contact list: help, the e-mail, WhatsApp and Instagram when set, and how to support Farah */
    const fc = $('#ftc'); if (!fc) return; const ext = ' target="_blank" rel="noopener noreferrer"', sup = k.donate || k.kofi;
    fc.innerHTML = `<li><a href="mailto:${esc(mail)}" dir="ltr">${esc(mail)}</a></li>` +
      rows.filter((r) => r[0] === 'whatsapp' || r[0] === 'instagram').map((r) => `<li><a href="${esc(r[2])}"${ext}>${r[1]}</a></li>`).join('') +
      `<li><a href="${sup ? esc(url(sup, 'https://')) + '"' + ext : 'story.html#support"'}>${t('Support Farah', 'ادعموا فرح')}</a></li>`;
  }

  /* an add-to-bag button for one piece (kept in step by rerender) */
  const addBtn = (kind, id, cls) => { const on = bag.has(kind, id); return `<button type="button" class="${cls || 'add'}" data-add="${kind}" data-id="${esc(id)}" aria-pressed="${on}">${on ? t('In your bag', 'في السلة') : isFree(kind, id) ? t('Free download', 'حمّلوها مجانًا') : t('Add to bag', 'أضيفوها إلى السلة')}</button>`; };

  /* a calendar's size and printing, the same block on every calendar's page (#cspec): the facts in ruled cells, then the two ways to have it */
  const calSpec = (id) => {
    const c = calOf(id), pr = printOf('calendar', c.id), rows = [[['Size', 'المقاس'], c.size]].concat(c.spec || []);
    const cells = rows.filter((r) => r[1]).map(([k, v]) => `<div class="csp-c"><dt>${esc(L(k))}</dt><dd>${esc(L(v))}</dd></div>`).join('');
    const pdf = `<div class="csp-w"><h3 class="hand">${t('The PDF', 'ملف PDF')}</h3><p>${t('A high-resolution file, ready to print. It comes by e-mail and on your order page as soon as you pay.', 'ملف عالي الدقة جاهز للطباعة، يصلكم بالبريد الإلكتروني وفي صفحة الطلب فور الدفع.')}</p><p>${t(`Print it at home or at a print shop at actual size (100%), on 300 gsm matte card, as ours are, then cut along the page's edge.`, 'اطبعوه في البيت أو عند مطبعة بالمقاس الفعلي (100%)، على كرتون مطفأ 300 غرام كنسختنا المطبوعة، ثم قصّوه على حافة الصفحة.')}</p><b class="fig" data-price="calendar">${fmt(price('calendar'))}</b></div>`;
    const prt = pr ? `<div class="csp-w"><h3 class="hand">${t('Printed for you', 'مطبوعًا لكم')}</h3><p>${t(`We print it in colour at ${L(c.size).split(',')[0]} on 300 gsm matte card and send it with its stand, by post from the UAE, with a tracking number.`, `نطبعه بالألوان بمقاس ${L(c.size).split('،')[0]} على كرتون مطفأ 300 غرام، ونرسله مع حامله بالبريد من الإمارات، مع رقم للتتبّع.`)}</p><b class="fig">${fmt(pr.price)}</b></div>` : '';
    return `<dl class="csp-g" style="--n:${rows.filter((r) => r[1]).length}">${cells}</dl><div class="csp-ws">${pdf}${prt}</div>`;
  };
  const printBtn = (kind, id, cls) => { const pr = printOf(kind, id); if (!pr) return ''; if (kind === 'calendar') id = calOf(id).id; const on = bag.has(kind, id, 'print');
    /* the price where the visitor is: the piece and the shipping to their country, added up */
    const sh = shipHere(), tot = pr.price + (sh ? sh.fee : 0);
    /* a calendar's printed copy opens its order page (format, quantity, shipping), as the big shops do (owner, 27 Nov 2026) */
    if (kind === 'calendar') return `<a class="${cls || 'add'} pbtn" href="buy.html?cal=${encodeURIComponent(id)}&amp;fmt=print">${sh ? t(`Printed and shipped, ${fmt(tot)}`, `مطبوع ومشحون، ${fmt(tot)}`) : t(`Printed, ${fmt(pr.price)} + shipping`, `مطبوع، ${fmt(pr.price)} + الشحن`)}</a>`;
    return `<button type="button" class="${cls || 'add'} pbtn" data-add="${kind}" data-id="${esc(id)}"${kind === 'calendar' ? ` data-cal="${esc(id)}"` : ''} data-fmt="print" aria-pressed="${on}">${on ? t('Printed copy in your bag', 'النسخة المطبوعة في السلة') : sh ? t(`Printed and shipped, ${fmt(tot)}`, `مطبوع ومشحون، ${fmt(tot)}`) : t(`Printed, ${fmt(pr.price)} + shipping`, `مطبوع، ${fmt(pr.price)} + الشحن`)}</button>`; };
  /* one product as a tile (tiles.css): the piece on a coloured sheet, linked to its own page */
  function tile(p) {
    if (p.kind === 'book') { const on = bag.has('book', BOOK.id);
      return `<li class="pr-it"><a class="lk" href="${BOOK.page || PAGE.book}"><div class="bed paper cal"><span class="fill"></span><img src="${esc(BOOK.cover)}" alt="${esc(BOOK.title[0])}, the book's cover" loading="lazy"></div></a>
      <div class="meta"><h3>${esc(L(BOOK.title))}</h3><span class="pr">${fmt(price('book'))}</span></div><span class="kd">${esc(kindLabel('book'))}</span><div class="acts"><button type="button" class="add" data-add="book" data-id="${esc(BOOK.id)}" aria-pressed="${on}">${on ? t('In your bag', 'في السلة') : t('Add to bag', 'أضيفوه إلى السلة')}</button>${shareBtn('book', BOOK.id)}</div></li>`; }
    const cal = p.kind === 'calendar', cls = cal ? 'cal' : p.kind === 'sticker' ? 'stk ' + ((p.extra && p.extra.shape) || 'die') : p.kind === 'postcard' ? 'card' : 'print';
    /* a calendar tile: its own cover and its own page (the 2027 calendar, or one from an earlier year) */
    const c = cal ? calOf(p.id) : null;
    const src = cal ? (c.cover || 'assets/t-v2-00.webp') : thumb(p.id, p), href = cal ? (c.page || PAGE.calendar) : PAGE[p.kind] + '#' + p.id;
    const btn = cal ? `<button type="button" class="add" data-add="calendar" data-cal="${esc(c.id)}" aria-pressed="${bag.has('calendar', c.id)}">${bag.has('calendar', c.id) ? t('In your bag', 'في السلة') : t('Add to bag', 'أضيفوه إلى السلة')}</button>` : addBtn(p.kind, p.id);
    return `<li class="pr-it"><a class="lk" href="${href}"${cal ? '' : ` data-peek="${p.kind}:${esc(p.id)}"`}><div class="bed paper ${cls}"><span class="fill"></span><img src="${esc(src)}" alt="${esc(p.title_en)}, by Farah Al-Helou" loading="lazy"></div></a>
      <div class="meta"><h3>${esc(title(p))}</h3><span class="pr">${fmt(price(p.kind, p.id))}</span></div><span class="kd">${esc(kindLabel(p.kind))}</span>${printOf(p.kind, cal ? c.id : p.id) ? `<span class="kd pt">${t('Also printed and shipped', 'متوفرة مطبوعة أيضًا')}</span>` : ''}<div class="acts">${btn}${shareBtn(p.kind, cal ? c.id : p.id)}</div></li>`;
  }
  window.MG = { linkUrl, $, $$, esc, t, L, still, store, get ar() { return AR; }, setLang, cat, products, product, title, img, thumb, price, isFree, printOf, digitalOf, fileless, soon, stockOf, stampsFor, shipping, shipZone, shipHere, fmtEur, cur: CUR, countryName, get visitor() { return visitor(); }, countries, fmt, kindLabel, bag, openBag, api, user, toast, tear, page, rerender, addBtn, printBtn, calSpec, shareBtn, tile, PAGE, calendar: DEF.calendar, palestine: DEF.palestine, gaza: DEF.gaza, calOf, calendars: CALS, book: BOOK };

  function boot() { applyLang(); shell(); ready = true; rerender('init'); user.sync(); }
  doc.readyState === 'loading' ? doc.addEventListener('DOMContentLoaded', boot) : boot();
})();
