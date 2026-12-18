/* Home preview: language switch, reveal on scroll, the calendar stage (a set chosen per visit), the countdown
   to 2027, the turning collections, and stand-ins for links and the bag (nothing here talks to a server). */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var html = document.documentElement;
  var EN = false;
  try { EN = localStorage.getItem('refLang') === 'en'; } catch (e) {}

  /* ---------- language ---------- */
  var tx = [].slice.call(document.querySelectorAll('[data-en]'));
  tx.forEach(function (el) { el.dataset.ar = el.innerHTML; });
  var lbl = [].slice.call(document.querySelectorAll('[data-en-label]'));
  lbl.forEach(function (el) { el.dataset.arLabel = el.getAttribute('aria-label'); });
  function T(ar, en) { return EN ? en : ar; }
  function setLang() {
    html.lang = EN ? 'en' : 'ar'; html.dir = EN ? 'ltr' : 'rtl';
    tx.forEach(function (el) { el.innerHTML = EN ? el.dataset.en : el.dataset.ar; });
    lbl.forEach(function (el) { el.setAttribute('aria-label', EN ? el.dataset.enLabel : el.dataset.arLabel); });
    $('lang').textContent = EN ? 'ع' : 'EN';
    $('lang').setAttribute('aria-label', EN ? 'العربية' : 'English');
    document.title = EN ? 'Mass & Grass · watercolours from Gaza' : 'Mass & Grass · فن من غزة بالألوان المائية';
    paintStage(); paintSlide(cur, true);
  }
  $('lang').addEventListener('click', function () {
    EN = !EN; try { localStorage.setItem('refLang', EN ? 'en' : 'ar'); } catch (e) {}
    setLang();
  });

  /* ---------- stand-ins ---------- */
  var tt;
  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(tt); tt = setTimeout(function () { t.classList.remove('on'); }, 2400);
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-soon],[data-mock]');
    if (!a) return;
    e.preventDefault();
    if (a.hasAttribute('data-soon')) toast(T('هذه الصفحة تُبنى في الخطوة التالية', 'This page comes in the next step'));
    else toast(T('معاينة: لا ربط حقيقي هنا', 'Preview: nothing real is connected here'));
  });

  /* ---------- reveal on scroll (threshold .12, once) ---------- */
  var rv = [].slice.call(document.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window && !reduced) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -12% 0px' });
    rv.forEach(function (el) { io.observe(el); });
  } else rv.forEach(function (el) { el.classList.add('in'); });

  /* ---------- 1. the calendar stage: one set per visit ---------- */
  var SETS = [
    { tone: 'var(--sage)', imgs: ['cdp-04', 'cdp-01', 'cdp-07'], cap: ['تقويم المكتب A5 · أشياء نحفظها في قوارير', 'Desk calendar A5 · Things kept in bottles'] },
    { tone: 'var(--aqua)', imgs: ['pdp-04', 'pdp-01', 'pdp-07'], cap: ['تقويم A5 · فلسطين عبر الزمان', 'Calendar A5 · Palestine through time'] },
    { tone: 'var(--lilac)', imgs: ['gzs-04', 'gzs-01', 'gzs-08'], cap: ['تقويم صغير 8 × 14 سم · أماكن من غزة', 'Small calendar 8 × 14 cm · Places in Gaza'] }
  ];
  var pick = Math.floor(Math.random() * SETS.length);
  try { var last = +sessionStorage.getItem('refSet'); if (last === pick) pick = (pick + 1) % SETS.length; sessionStorage.setItem('refSet', pick); } catch (e) {}
  var set = SETS[pick], stage = $('stage'), stset = $('stset');
  stage.style.setProperty('--tone', set.tone);
  stset.innerHTML = set.imgs.map(function (k, i) {
    return '<img class="' + ['l', 'c', 'r'][i] + '" src="assets/' + k + '.webp" alt="">';
  }).join('');
  function paintStage() { $('captxt').textContent = EN ? set.cap[1] : set.cap[0]; }
  requestAnimationFrame(function () { stage.classList.add('in'); stset.classList.add('in'); });
  if (reduced) { stage.classList.add('in'); stset.classList.add('in'); }

  /* ---------- countdown to 1 January 2027 (the visitor's own clock) ---------- */
  var END = new Date(2027, 0, 1, 0, 0, 0).getTime();
  var cells = {}; [].slice.call(document.querySelectorAll('#cd b')).forEach(function (b) { cells[b.dataset.k] = b; });
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function tick() {
    var s = Math.max(0, Math.floor((END - Date.now()) / 1000));
    var v = { d: Math.floor(s / 86400), h: Math.floor(s % 86400 / 3600), m: Math.floor(s % 3600 / 60), s: s % 60 };
    Object.keys(v).forEach(function (k) {
      var t = pad(v[k]);
      if (cells[k].textContent !== t) {
        cells[k].textContent = t;
        if (!reduced) { cells[k].classList.remove('tick'); void cells[k].offsetWidth; cells[k].classList.add('tick'); }
      }
    });
  }
  tick(); setInterval(tick, 1000);

  /* ---------- 2. turning collections (every 4.2s, only on screen, pauses under the pointer) ---------- */
  var SL = [
    { n: ['اللوحات', 'Paintings'], c: ['21 لوحة', '21 paintings'], k: 'pr', imgs: ['t-hero', 't-sparklers', 't-dovegirl', 't-boattop', 't-guitar', 't-house'] },
    { n: ['الملصقات', 'Stickers'], c: ['24 ملصقًا', '24 stickers'], k: 'dc', imgs: ['s-lemons', 's-pomegranate', 's-kaak', 's-olives', 's-jaffa', 's-jug'] },
    { n: ['أشياء نحفظها في قوارير', 'Things kept in bottles'], c: ['12 شهرًا', '12 months'], k: 'pr', imgs: ['t-v2-01', 't-v2-02', 't-v2-03', 't-v2-04', 't-v2-05', 't-v2-06'] },
    { n: ['فلسطين عبر الزمان', 'Palestine through time'], c: ['12 شهرًا', '12 months'], k: 'pr', imgs: ['t-ps-01', 't-ps-02', 't-ps-03', 't-ps-04', 't-ps-05', 't-ps-06'] },
    { n: ['أماكن من غزة', 'Places in Gaza'], c: ['12 مكانًا', '12 places'], k: 'pr', imgs: ['t-gz-01', 't-gz-02', 't-gz-03', 't-gz-04', 't-gz-05', 't-gz-06'] }
  ];
  var hs = $('hs'), hsst = $('hsstage'), dots = $('hsdots'), cur = 0, vis = true;
  dots.innerHTML = SL.map(function (s, i) {
    return '<button type="button" class="hs-dot" role="tab" aria-label="' + s.n[0] + '" data-i="' + i + '"></button>';
  }).join('');
  function paintSlide(i, textOnly) {
    var s = SL[i];
    $('hsname').textContent = EN ? s.n[1] : s.n[0];
    $('hscount').textContent = EN ? s.c[1] : s.c[0];
    [].slice.call(dots.children).forEach(function (d, j) {
      d.classList.toggle('on', j === i); d.setAttribute('aria-selected', j === i); d.setAttribute('aria-label', EN ? SL[j].n[1] : SL[j].n[0]);
    });
    if (textOnly) return;
    hsst.innerHTML = s.imgs.map(function (k) {
      return '<a href="#" class="hs-i ' + s.k + '" data-soon tabindex="-1"><span><img src="assets/' + k + '.webp" alt=""></span></a>';
    }).join('');
  }
  function go(i) {
    cur = (i + SL.length) % SL.length;
    hs.classList.remove('on');
    setTimeout(function () { paintSlide(cur); requestAnimationFrame(function () { hs.classList.add('on'); }); }, reduced ? 0 : 450);
  }
  paintSlide(0); requestAnimationFrame(function () { hs.classList.add('on'); });
  dots.addEventListener('click', function (e) { var b = e.target.closest('.hs-dot'); if (b) go(+b.dataset.i); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { vis = e[0].isIntersecting; }, { threshold: 0.2 }).observe(hs);
  if (!reduced) setInterval(function () { if (vis && !document.hidden && !hs.matches(':hover')) go(cur + 1); }, 4200);

  if (EN) setLang();
})();
