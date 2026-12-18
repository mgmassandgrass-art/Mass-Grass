/* Home (mimox look): the calendars one after another on their colour, the 2027 calendar a month at a time, the four collections,
   just in, Farah's story. Prices, products and the bag come from MG (core.js); language through data-ar and MG.page. */
(function () {
  'use strict';
  const { $, $$, esc, t, L } = MG;
  const C = MG.calendar, pad = (n) => (n < 10 ? '0' : '') + n;
  const reduced = MG.still;

  /* ---------- 1 · the calendars on their colours ---------- */
  const SL = [
    { c: '#fff', img: 'assets/mx-h-cal.webp', pos: '50% 50%', z: matchMedia('(min-width: 901px)').matches ? 3.4 : 2.4, cal: MG.calendar, alt: ['Things kept in bottles, 2027 desk calendar', 'أشياء نحفظها في قوارير، تقويم مكتب 2027'] },
    { c: '#fff', img: 'assets/mx-h-ps.webp', cal: MG.palestine, alt: ['Palestine, 2027 desk calendar', 'فلسطين، تقويم مكتب 2027'] },
    { c: '#fff', img: 'assets/mx-h-gz.webp', cal: MG.gaza, alt: ['Places in Gaza, 2027 calendar on its wooden stands', 'أماكن من غزة، تقويم 2027 على حاملاته الخشبية'] }].filter((s) => s.cal);
  const DUR = 6000, block = $('#hxBlock'), fig = $('#hxSlides'), nameEl = $('#hxName'), bar = $('#hxBar');
  let si = 0, timer = 0;
  fig.innerHTML = SL.map((s, k) => `<img src="${s.img}" alt=""${k ? ' loading="lazy"' : ' class="on" fetchpriority="high"'} width="2000" height="1333">`).join('');
  const slides = $$('img', fig);
  slides.forEach((im, k) => { const s = SL[k]; im.style.setProperty('--z', s.z || 1); if (s.fit) im.style.objectFit = s.fit; if (s.pos) im.style.objectPosition = s.pos; });
  block.style.backgroundColor = SL[0].c;
  $('.hx-count').lastChild.textContent = ' / ' + pad(SL.length);
  const slideText = () => {
    const s = SL[si]; nameEl.textContent = L(s.cal.short || s.cal.title); nameEl.href = s.cal.page;
    slides.forEach((im, k) => { im.alt = L(SL[k].alt); });
  };
  const run = () => {
    clearTimeout(timer); bar.classList.remove('run'); void bar.offsetWidth;
    if (reduced || SL.length < 2) return;
    bar.style.setProperty('--dur', DUR + 'ms'); bar.classList.add('run');
    timer = setTimeout(() => show(si + 1), DUR);
  };
  function show(n) {
    si = (n + SL.length) % SL.length;
    block.style.backgroundColor = SL[si].c;
    slides.forEach((im, k) => im.classList.toggle('on', k === si));
    $('#hxNo').textContent = pad(si + 1);
    nameEl.classList.add('out'); setTimeout(() => { slideText(); nameEl.classList.remove('out'); }, 280);
    run();
  }
  $('#hxPrev').onclick = () => show(si - 1);
  $('#hxNext').onclick = () => show(si + 1);
  run();

  /* ---------- 2 · the calendar, a month at a time ---------- */
  const PG = C.pages.filter((p) => p.m >= 1 && p.m <= 12);
  let mi = 0, mt = 0, onScreen = false;
  const img = $('#hxMonthImg');
  $('#hxMonths').innerHTML = PG.map((p, k) => `<button type="button" data-m="${k}" aria-pressed="${k === 0}">${pad(k + 1)}</button>`).join('');
  const monthText = () => {
    const p = PG[mi]; if (!p) return;
    $('#hxMonthNo').textContent = '\u2066' + pad(mi + 1) + ' / 12\u2069';
    $('#hxMonthName').textContent = MG.ar ? C.monthsAr[mi] : C.months[mi];
    $('#hxMonthLine').textContent = L(p.d);
    img.alt = t(`${C.months[mi]} page of the calendar`, `صفحة ${C.monthsAr[mi]} من التقويم`);
    $$('#hxMonths button').forEach((b, k) => b.setAttribute('aria-label', MG.ar ? C.monthsAr[k] : C.months[k]));
  };
  const tick = () => { clearInterval(mt); mt = 0; if (!reduced && onScreen) mt = setInterval(() => month(mi + 1), 4500); };
  function month(n, user) {
    mi = (n + PG.length) % PG.length;
    $$('#hxMonths button').forEach((b, k) => b.setAttribute('aria-pressed', String(k === mi)));
    img.classList.add('fade');
    const src = 'assets/v2-' + pad(PG[mi].m) + '.webp', pre = new Image(); pre.src = src;
    setTimeout(() => { img.src = src; img.classList.remove('fade'); }, reduced ? 0 : 300);
    monthText();
    if (user) { clearInterval(mt); mt = 0; } else tick();
  }
  $('#hxMonths').addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (b) month(+b.dataset.m, true); });
  new IntersectionObserver((es) => { onScreen = es[0].isIntersecting; if (!onScreen) { clearInterval(mt); mt = 0; } else if (!mt && !userPaused) tick(); }, { threshold: .3 }).observe($('.hx-stage'));
  let userPaused = false;
  $('#hxMonths').addEventListener('click', () => { userPaused = true; });

  /* ---------- 4 · just in ---------- */
  const JUST = [['painting', 'bikeride'], ['painting', 'snowglobe'], ['painting', 'boatman'], ['painting', 'deirbalah'], ['postcard', 'waves'], ['postcard', 'house'], ['sticker', 's-pomegranate'], ['sticker', 's-jaffa']];
  /* the shop's own product cell (MG.cell in mock.js): the piece whole on white, a photograph on hover or the button, add to bag */
  const fresh = () => {
    $('#hxFresh').innerHTML = JUST.map(([k, id]) => { const p = MG.product(k, id); return p ? MG.cell({ kind: k, id, p, sub: MG.kindLabel(k), href: MG.PAGE[k] + '#' + id }) : ''; }).join('');
  };

  /* ---------- the rest: buy buttons, "from" prices, the stamp, the story picture ---------- */
  const STAMP = ['Painted in Gaza ● Calendars 2027 ●', 'رُسمت في غزة  ●  تقاويم 2027  ●  '];
  const paint = (why) => {
    $('#hxBuy').innerHTML = `<button class="hx-btn ink" type="button" data-add="calendar" data-cal="${esc(C.id)}"><span>${t('Digital PDF', 'ملف PDF')}</span><b>${MG.fmt(MG.price('calendar'))}</b></button>` + MG.printBtn('calendar', C.id, 'hx-btn ghost');
    $$('[data-from]').forEach((e) => { const k = e.dataset.from; e.textContent = t('From ', 'من ') + MG.fmt(k === 'calendar' ? MG.price('calendar') : MG.price(k)); });
    const tp = $('#hxStamp'); tp.textContent = STAMP[MG.ar ? 1 : 0]; if (MG.ar) tp.removeAttribute('textLength'); else tp.setAttribute('textLength', '318');
    const fa = $('.hx-story-card img'); if (fa) fa.alt = fa.dataset[MG.ar ? 'arAlt' : 'alt'];
    if (why !== 'bag' && why !== 'user') fresh();
  };

  MG.page((why) => { slideText(); monthText(); paint(why); });

  /* reveal on scroll (everything reads without scripts) */
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.hx-rv:not(.in)').forEach((el, k) => { el.style.transitionDelay = (k % 4) * 80 + 'ms'; io.observe(el); });
})();
