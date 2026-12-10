/* Mass & Grass home sample: the calendars slider, the month stage, just in, the language, reveals. The menu and the bag are chrome.js. */
(function () {
  'use strict';
  var R = document.documentElement, D = window.MGS || { items: [], months: [], justIn: [] };
  var $ = function (s) { return document.querySelector(s); };
  var ar = function () { return R.dataset.lang === 'ar'; };
  var L = function (o, k) { return ar() ? o[(k || '') + 'ar'] || o.ar : o[(k || '') + 'en'] || o.en; };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var byKey = {}; D.items.forEach(function (x) { byKey[x.key] = x; });

  /* 1 · the calendars on their colours */
  var SL = [
    { c: 'var(--yellow)', img: 'img/h-cal.webp', key: 'calendar:calendar-2027', alt: 'Things kept in bottles, 2027 desk calendar' },
    { c: 'var(--coral)', img: 'img/h-ps.webp', key: 'calendar:palestine-2027', alt: 'Palestine, 2027 desk calendar' },
    { c: 'var(--aqua)', img: 'img/h-gz.webp', key: 'calendar:gaza-2027', alt: 'Places in Gaza, 2027 calendar on its wooden stands' }];
  var DUR = 6000, si = 0, timer, block = $('#block'), fig = $('#slides'), name = $('#slideName'), bar = $('#slideBar');
  fig.innerHTML = SL.map(function (s, k) { return '<img src="' + s.img + '" alt="' + s.alt + '"' + (k ? ' loading="lazy"' : ' class="on" fetchpriority="high"') + '>'; }).join('');
  var imgs = fig.querySelectorAll('img');
  function slideName() { var it = byKey[SL[si].key]; name.textContent = it ? L(it) : ''; }
  function show(n) {
    si = (n + SL.length) % SL.length;
    block.style.backgroundColor = SL[si].c;
    imgs.forEach(function (im, k) { im.classList.toggle('on', k === si); });
    $('#slideNo').textContent = pad(si + 1);
    name.classList.add('out');
    setTimeout(function () { slideName(); name.classList.remove('out'); }, 280);
    run();
  }
  function run() {
    clearTimeout(timer); bar.classList.remove('run'); void bar.offsetWidth;
    if (reduced) return;
    bar.style.setProperty('--dur', DUR + 'ms'); bar.classList.add('run');
    timer = setTimeout(function () { show(si + 1); }, DUR);
  }
  $('#prev').onclick = function () { show(si - 1); };
  $('#next').onclick = function () { show(si + 1); };
  slideName(); run();

  /* 2 · the calendar, a month at a time */
  var mi = 0, mt, M = D.months, img = $('#monthImg');
  $('#months').innerHTML = M.map(function (m, k) { return '<button type="button" data-m="' + k + '" aria-pressed="' + (k === 0) + '">' + pad(k + 1) + '</button>'; }).join('');
  function monthText() {
    var m = M[mi]; if (!m) return;
    $('#monthNo').textContent = pad(mi + 1) + ' / 12';
    $('#monthName').textContent = L(m);
    $('#monthLine').textContent = L(m, 'line_');
    img.alt = (ar() ? 'صفحة ' + m.ar + ' من التقويم' : m.en + ' page of the calendar');
  }
  function month(n, user) {
    mi = (n + M.length) % M.length;
    document.querySelectorAll('#months button').forEach(function (b, k) { b.setAttribute('aria-pressed', String(k === mi)); });
    img.classList.add('fade');
    var pre = new Image(); pre.src = M[mi].img;
    setTimeout(function () { img.src = M[mi].img; img.classList.remove('fade'); }, reduced ? 0 : 300);
    monthText();
    clearInterval(mt); if (!reduced && !user) mt = setInterval(function () { month(mi + 1); }, 4500);
  }
  $('#months').addEventListener('click', function (e) { var b = e.target.closest('[data-m]'); if (b) month(+b.dataset.m, true); });
  monthText();
  /* the months turn by themselves only while the section is on screen */
  new IntersectionObserver(function (es) { es.forEach(function (e) { clearInterval(mt); if (e.isIntersecting && !reduced) mt = setInterval(function () { month(mi + 1); }, 4500); }); }, { threshold: .3 }).observe($('.cal-stage'));

  /* 4 · just in */
  var KIND = { painting: ['Painting, digital file', 'لوحة، ملف رقمي'], postcard: ['Postcard', 'بطاقة بريدية'], sticker: ['Sticker', 'ملصق'] };
  function fresh() {
    $('#fresh').innerHTML = (D.justIn || []).map(function (k) {
      var x = byKey[k]; if (!x) return '';
      return '<li class="tile rv in" data-kind="' + x.kind + '"><div class="pic"><img src="' + (x.kind === 'sticker' ? x.thumb : x.img) + '" alt="' + L(x) + '" loading="lazy"></div>' +
        '<button class="add" type="button" data-add="' + x.key + '" aria-label="' + (ar() ? 'أضيفوا ' + x.ar + ' إلى السلة' : 'Add ' + x.en + ' to the bag') + '"><i aria-hidden="true">+</i><span>' + (ar() ? 'إلى السلة' : 'Add to bag') + '</span></button>' +
        '<div class="meta"><h3>' + L(x) + '</h3><span class="price">€' + x.price + '</span><span class="kind">' + (ar() ? KIND[x.kind][1] : KIND[x.kind][0]) + '</span></div></li>';
    }).join('');
  }
  fresh();

  /* the language: every [data-ar] keeps its English in data-en */
  var T = Array.prototype.slice.call(document.querySelectorAll('[data-ar]'));
  T.forEach(function (e) { e.dataset.en = e.textContent; });
  var STAMP = { en: 'Painted in Gaza ● Calendars 2027 ●', ar: 'رُسمت في غزة  ●  تقويمات 2027  ●  ' };
  window.setLang = function (l) {
    var a = l === 'ar';
    R.lang = l; R.dir = a ? 'rtl' : 'ltr'; R.dataset.lang = l;
    T.forEach(function (e) { e.textContent = a ? e.dataset.ar : e.dataset.en; });
    var b = $('#lang'); b.textContent = a ? 'EN' : 'ع'; b.setAttribute('aria-label', a ? 'English' : 'العربية');
    document.querySelectorAll('textPath').forEach(function (t) { t.textContent = STAMP[l]; if (a) t.removeAttribute('textLength'); else t.setAttribute('textLength', '318'); });
    $('#prev').setAttribute('aria-label', a ? 'التقويم السابق' : 'Previous calendar');
    $('#next').setAttribute('aria-label', a ? 'التقويم التالي' : 'Next calendar');
    slideName(); monthText(); fresh();
    try { localStorage.setItem('mgs-lang', l); } catch (e) {}
    document.dispatchEvent(new Event('mg:lang'));
  };
  $('#lang').onclick = function () { window.setLang(ar() ? 'en' : 'ar'); };
  try { if (localStorage.getItem('mgs-lang') === 'ar') window.setLang('ar'); } catch (e) {}

  /* newsletter: honest about being a sample */
  $('.news').addEventListener('submit', function () {
    var p = this.querySelector('.news-msg') || this.appendChild(Object.assign(document.createElement('p'), { className: 'news-msg' }));
    p.textContent = ar() ? 'هذه عينة للتصميم. في المتجر يسجّلكم هذا الزر.' : 'This is a design sample. In the shop this signs you up.';
  });

  /* reveals, the header line, the back-to-top square */
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.rv').forEach(function (el, k) { el.style.transitionDelay = (k % 4) * 80 + 'ms'; io.observe(el); });
  var up = $('#up'), top = $('.top');
  new IntersectionObserver(function (es) { up.classList.toggle('hide', es[0].isIntersecting); }).observe(document.querySelector('footer'));
  addEventListener('scroll', function () { up.classList.toggle('on', scrollY > innerHeight); top.classList.toggle('scrolled', scrollY > 10); }, { passive: true });
})();
