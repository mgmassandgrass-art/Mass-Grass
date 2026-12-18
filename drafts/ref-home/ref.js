/* Preview of the reference layout (steps 2 and 3): one script for every page. Language switch, reveal on scroll,
   countdowns to 2027, tabs, a lightbox, the bag as a stand-in, and each page's own moving parts (guarded by the
   elements they need). Nothing here talks to a server. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var html = document.documentElement;
  var EN = false;
  try { EN = localStorage.getItem('refLang') === 'en'; } catch (e) {}
  var hooks = [];
  function T(ar, en) { return EN ? en : ar; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  /* ---------- language ---------- */
  var tx = $$('[data-en]');
  tx.forEach(function (el) { el.dataset.ar = el.innerHTML; });
  var lbl = $$('[data-en-label]');
  lbl.forEach(function (el) { el.dataset.arLabel = el.getAttribute('aria-label') || ''; });
  var alt = $$('[data-en-alt]');
  alt.forEach(function (el) { el.dataset.arAlt = el.getAttribute('alt') || ''; });
  var titleAr = document.title, titleEn = document.body.dataset.titleEn || titleAr;
  function setLang() {
    html.lang = EN ? 'en' : 'ar'; html.dir = EN ? 'ltr' : 'rtl';
    tx.forEach(function (el) { el.innerHTML = EN ? el.dataset.en : el.dataset.ar; });
    lbl.forEach(function (el) { el.setAttribute('aria-label', EN ? el.dataset.enLabel : el.dataset.arLabel); });
    alt.forEach(function (el) { el.setAttribute('alt', EN ? el.dataset.enAlt : el.dataset.arAlt); });
    var b = $('lang');
    if (b) {
      b.textContent = b.hasAttribute('data-full') ? (EN ? 'العربية' : 'English') : (EN ? 'ع' : 'EN');
      b.setAttribute('aria-label', EN ? 'العربية' : 'English');
    }
    document.title = EN ? titleEn : titleAr;
    hooks.forEach(function (f) { f(); });
  }
  if ($('lang')) $('lang').addEventListener('click', function () {
    EN = !EN; try { localStorage.setItem('refLang', EN ? 'en' : 'ar'); } catch (e) {}
    setLang();
  });

  /* ---------- stand-ins: toast, bag ---------- */
  var tt;
  function toast(msg) {
    var t = $('toast'); if (!t) return;
    t.textContent = msg; t.classList.add('on');
    clearTimeout(tt); tt = setTimeout(function () { t.classList.remove('on'); }, 2400);
  }
  var bagN = 0;
  try { bagN = +sessionStorage.getItem('refBag') || 0; } catch (e) {}
  function paintBag() { if ($('bagn')) $('bagn').textContent = bagN; }
  paintBag();
  document.addEventListener('click', function (e) {
    var add = e.target.closest('[data-add]');
    if (add) {
      e.preventDefault(); bagN++;
      try { sessionStorage.setItem('refBag', bagN); } catch (x) {}
      paintBag();
      var bb = $('bag'); if (bb && !reduced) { bb.classList.remove('hop'); void bb.offsetWidth; bb.classList.add('hop'); }
      toast(T('أُضيفت إلى السلة · معاينة بلا دفع', 'Added to the bag · a preview, no payment'));
      return;
    }
    var a = e.target.closest('[data-soon],[data-mock]');
    if (!a) return;
    e.preventDefault();
    if (a.hasAttribute('data-soon')) toast(T('هذه الصفحة ليست ضمن هذه المعاينة', 'This page is not part of this preview'));
    else toast(T('معاينة: لا ربط حقيقي هنا', 'Preview: nothing real is connected here'));
  });

  /* ---------- reveal on scroll (threshold .12, once) ---------- */
  var rv = $$('.reveal');
  if ('IntersectionObserver' in window && !reduced) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -12% 0px' });
    rv.forEach(function (el) { io.observe(el); });
  } else rv.forEach(function (el) { el.classList.add('in'); });

  /* ---------- countdowns to 1 January 2027 (the visitor's own clock) ---------- */
  var END = new Date(2027, 0, 1, 0, 0, 0).getTime();
  var boxes = $$('[data-cd]'), lines = $$('[data-cdt]');
  function left() {
    var s = Math.max(0, Math.floor((END - Date.now()) / 1000));
    return { d: Math.floor(s / 86400), h: Math.floor(s % 86400 / 3600), m: Math.floor(s % 3600 / 60), s: s % 60 };
  }
  function tick() {
    var v = left();
    boxes.forEach(function (box) {
      $$('b[data-k]', box).forEach(function (b) {
        var t = pad(v[b.dataset.k]);
        if (b.textContent !== t) {
          b.textContent = t;
          if (!reduced) { b.classList.remove('tick'); void b.offsetWidth; b.classList.add('tick'); }
        }
      });
    });
    var days = EN ? v.d + (v.d === 1 ? ' day' : ' days') : v.d + (v.d === 1 ? ' يوم' : (v.d === 2 ? ' يومان' : (v.d <= 10 ? ' أيام' : ' يومًا')));
    var txt = days + ' · ' + pad(v.h) + ':' + pad(v.m) + ':' + pad(v.s);
    lines.forEach(function (l) { l.textContent = txt; });
  }
  if (boxes.length || lines.length) { tick(); setInterval(tick, 1000); }

  /* ---------- tabs ---------- */
  $$('[data-tabs]').forEach(function (bar) {
    var name = bar.dataset.tabs;
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('[data-tab]'); if (!b) return;
      $$('[data-tab]', bar).forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
      $$('[data-panel^="' + name + ':"]').forEach(function (p) { p.hidden = p.dataset.panel !== name + ':' + b.dataset.tab; });
    });
  });

  /* ---------- lightbox ---------- */
  var lb = $('lb');
  if (lb) {
    var lbImg = lb.querySelector('img'), lbCap = lb.querySelector('figcaption'), lbFrom = null;
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-lb]'); if (!t) return;
      e.preventDefault(); lbFrom = t;
      lbImg.src = t.dataset.lb; lbCap.textContent = t.dataset.cap || '';
      lb.hidden = false; requestAnimationFrame(function () { lb.classList.add('on'); });
      lb.querySelector('.lb-x').focus();
    });
    var close = function () { lb.classList.remove('on'); lb.hidden = true; if (lbFrom) lbFrom.focus(); };
    lb.addEventListener('click', function (e) { if (e.target === lb || e.target.closest('.lb-x')) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !lb.hidden) close(); });
  }

  /* ---------- home: the calendar stage, one set per visit ---------- */
  var stage = $('stage');
  if (stage) {
    var SETS = [
      { tone: 'var(--sage)', imgs: ['cdp-04', 'cdp-01', 'cdp-07'], cap: ['تقويم المكتب A5 · أشياء نحفظها في قوارير', 'Desk calendar A5 · Things kept in bottles'] },
      { tone: 'var(--aqua)', imgs: ['pdp-04', 'pdp-01', 'pdp-07'], cap: ['تقويم A5 · فلسطين عبر الزمان', 'Calendar A5 · Palestine through time'] },
      { tone: 'var(--lilac)', imgs: ['gzs-04', 'gzs-01', 'gzs-08'], cap: ['تقويم صغير 8 × 14 سم · أماكن من غزة', 'Small calendar 8 × 14 cm · Places in Gaza'] }
    ];
    var pick = Math.floor(Math.random() * SETS.length);
    try { var last = +sessionStorage.getItem('refSet'); if (last === pick) pick = (pick + 1) % SETS.length; sessionStorage.setItem('refSet', pick); } catch (e) {}
    var set = SETS[pick], stset = $('stset');
    stage.style.setProperty('--tone', set.tone);
    stset.innerHTML = set.imgs.map(function (k, i) {
      return '<img class="' + ['l', 'c', 'r'][i] + '" src="assets/' + k + '.webp" alt="">';
    }).join('');
    var paintStage = function () { $('captxt').textContent = EN ? set.cap[1] : set.cap[0]; };
    hooks.push(paintStage); paintStage();
    if (reduced) { stage.classList.add('in'); stset.classList.add('in'); }
    else requestAnimationFrame(function () { stage.classList.add('in'); stset.classList.add('in'); });
  }

  /* ---------- home: turning collections (4.2s, only on screen, pauses under the pointer) ---------- */
  var hs = $('hs');
  if (hs) {
    var SL = [
      { n: ['اللوحات', 'Paintings'], c: ['21 لوحة', '21 paintings'], k: 'pr', u: 'paintings.html', imgs: ['t-hero', 't-sparklers', 't-dovegirl', 't-boattop', 't-guitar', 't-house'] },
      { n: ['الملصقات', 'Stickers'], c: ['24 ملصقًا', '24 stickers'], k: 'dc', u: 'stickers.html', imgs: ['s-lemons', 's-pomegranate', 's-kaak', 's-olives', 's-jaffa', 's-jug'] },
      { n: ['أشياء نحفظها في قوارير', 'Things kept in bottles'], c: ['12 شهرًا', '12 months'], k: 'pr', u: 'calendars.html#bottles', imgs: ['t-v2-01', 't-v2-02', 't-v2-03', 't-v2-04', 't-v2-05', 't-v2-06'] },
      { n: ['فلسطين عبر الزمان', 'Palestine through time'], c: ['12 شهرًا', '12 months'], k: 'pr', u: 'calendars.html#palestine', imgs: ['t-ps-01', 't-ps-02', 't-ps-03', 't-ps-04', 't-ps-05', 't-ps-06'] },
      { n: ['أماكن من غزة', 'Places in Gaza'], c: ['12 مكانًا', '12 places'], k: 'pr', u: 'gaza.html', imgs: ['t-gz-01', 't-gz-02', 't-gz-03', 't-gz-04', 't-gz-05', 't-gz-06'] }
    ];
    var hsst = $('hsstage'), dots = $('hsdots'), cur = 0, vis = true;
    dots.innerHTML = SL.map(function (s, i) {
      return '<button type="button" class="hs-dot" role="tab" aria-label="' + s.n[0] + '" data-i="' + i + '"></button>';
    }).join('');
    var paintSlide = function (i, textOnly) {
      var s = SL[i];
      $('hsname').textContent = EN ? s.n[1] : s.n[0];
      $('hscount').textContent = EN ? s.c[1] : s.c[0];
      if ($('hscap')) $('hscap').href = s.u;
      $$('.hs-dot', dots).forEach(function (d, j) {
        d.classList.toggle('on', j === i); d.setAttribute('aria-selected', j === i); d.setAttribute('aria-label', EN ? SL[j].n[1] : SL[j].n[0]);
      });
      if (textOnly) return;
      hsst.innerHTML = s.imgs.map(function (k) {
        return '<a href="' + s.u + '" class="hs-i ' + s.k + '" tabindex="-1"><span><img src="assets/' + k + '.webp" alt=""></span></a>';
      }).join('');
    };
    var go = function (i) {
      cur = (i + SL.length) % SL.length;
      hs.classList.remove('on');
      setTimeout(function () { paintSlide(cur); requestAnimationFrame(function () { hs.classList.add('on'); }); }, reduced ? 0 : 450);
    };
    paintSlide(0); requestAnimationFrame(function () { hs.classList.add('on'); });
    hooks.push(function () { paintSlide(cur, true); });
    dots.addEventListener('click', function (e) { var b = e.target.closest('.hs-dot'); if (b) go(+b.dataset.i); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { vis = e[0].isIntersecting; }, { threshold: 0.2 }).observe(hs);
    if (!reduced) setInterval(function () { if (vis && !document.hidden && !hs.matches(':hover')) go(cur + 1); }, 4200);
  }

  /* ---------- calendars ---------- */
  var cal = $('caldata') ? JSON.parse($('caldata').textContent) : null;
  if (cal) {
    // the ring: one month lights up in turn (2.6s), or the one pressed
    var ring = $('ring'), ri = 0, rVis = true;
    var rings = $$('.rg-i', ring);
    var paintRing = function () {
      rings.forEach(function (b, j) { b.classList.toggle('on', j === ri); });
      var d = cal.desk[ri];
      $('rgm').textContent = EN ? d.n[1] : d.n[0];
      $('rgq').textContent = EN ? d.q[1] : d.q[0];
    };
    ring.addEventListener('click', function (e) { var b = e.target.closest('.rg-i'); if (b) { ri = +b.dataset.i; paintRing(); showDesk(ri); } });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { rVis = e[0].isIntersecting; }).observe(ring);
    if (!reduced) setInterval(function () { if (rVis && !document.hidden && !ring.matches(':hover')) { ri = (ri + 1) % 12; paintRing(); } }, 2600);
    paintRing(); hooks.push(paintRing);

    // the desk calendar: big page, arrows, and the row of twelve
    var di = 2;
    var showDesk = function (i, quiet) {
      di = (i + 12) % 12;
      var d = cal.desk[di], img = $('dkimg');
      $('dkn').textContent = pad(di + 1) + ' · ' + (EN ? d.n[1] : d.n[0]);
      $('dkq').textContent = EN ? d.q[1] : d.q[0];
      $$('.dk-t').forEach(function (b, j) { b.classList.toggle('on', j === di); });
      if (img.getAttribute('src') !== d.src) {
        if (reduced || quiet) img.src = d.src;
        else { img.classList.add('out'); setTimeout(function () { img.src = d.src; img.onload = function () { img.classList.remove('out'); }; }, 220); }
      }
    };
    $('desk').addEventListener('click', function (e) { var b = e.target.closest('[data-d]'); if (b) showDesk(di + (+b.dataset.d)); });
    $('dkrow').addEventListener('click', function (e) { var b = e.target.closest('.dk-t'); if (b) showDesk(+b.dataset.i); });
    hooks.push(function () { showDesk(di, true); });

    // places in Gaza: the list beside the page
    var gi = 0;
    var showGaza = function (i, quiet) {
      gi = (i + 12) % 12;
      var d = cal.gaza[gi], img = $('gzimg');
      $('gzn').textContent = pad(gi + 1) + ' · ' + (EN ? d.n[1] : d.n[0]);
      $('gzq').textContent = EN ? d.q[1] : d.q[0];
      $$('.gl-i').forEach(function (b, j) { b.classList.toggle('on', j === gi); b.setAttribute('aria-current', j === gi); });
      if (reduced || quiet) img.src = d.src;
      else { img.classList.add('out'); setTimeout(function () { img.src = d.src; img.onload = function () { img.classList.remove('out'); }; }, 220); }
    };
    $('gzlist').addEventListener('click', function (e) { var b = e.target.closest('.gl-i'); if (b) showGaza(+b.dataset.i); });
    document.addEventListener('click', function (e) { var b = e.target.closest('[data-gd]'); if (b) showGaza(gi + (+b.dataset.gd)); });
    hooks.push(function () { showGaza(gi, true); });

    // Palestine: choose a photograph
    $('psw').addEventListener('click', function (e) {
      var b = e.target.closest('.sw'); if (!b) return;
      $$('.sw', $('psw')).forEach(function (x) { x.classList.toggle('on', x === b); });
      var img = $('psimg');
      if (reduced) img.src = b.dataset.src;
      else { img.classList.add('out'); setTimeout(function () { img.src = b.dataset.src; img.onload = function () { img.classList.remove('out'); }; }, 220); }
    });

    // the compact header marks the section in view
    var links = $$('.xc-nav a');
    if ('IntersectionObserver' in window) {
      var so = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          links.forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id); });
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      links.forEach(function (a) { var s = document.querySelector(a.getAttribute('href')); if (s) so.observe(s); });
    }
  }

  /* ---------- paintings: the turning gallery (drag, arrows, keys, thumbnails) ---------- */
  var cf = $('cf');
  if (cf) {
    var P = JSON.parse($('cfdata').textContent), N = P.length, ci = 0;
    var items = $$('.cf-i', cf), ths = $$('.cf-t');
    var wide = function () { return cf.clientWidth; };
    var place = function () {
      var w = wide(), step = Math.min(170, w * 0.19), side = (EN ? 1 : -1);
      items.forEach(function (el, i) {
        var d = i - ci;
        if (d > N / 2) d -= N; if (d < -N / 2) d += N;
        var a = Math.abs(d), s = d === 0 ? 1 : Math.max(0.5, 0.82 - (a - 1) * 0.08);
        var x = d === 0 ? 0 : side * Math.sign(d) * (w * 0.16 + (a - 1) * step);
        el.style.transform = 'translate(-50%,-50%) translateX(' + x + 'px) scale(' + s + ') rotateY(' + (d === 0 ? 0 : -side * Math.sign(d) * 28) + 'deg)';
        el.style.zIndex = 100 - a;
        el.style.opacity = a > 4 ? 0 : 1;
        el.style.filter = d === 0 ? 'none' : 'brightness(' + (1 - a * 0.06) + ')';
        el.classList.toggle('on', d === 0);
        el.tabIndex = d === 0 ? 0 : -1;
        el.setAttribute('aria-hidden', a > 4);
      });
      ths.forEach(function (b, j) { b.classList.toggle('on', j === ci); });
      var p = P[ci];
      $('cfno').textContent = pad(ci + 1) + ' / ' + pad(N);
      $('cfn').textContent = EN ? p.n[1] : p.n[0];
      $('cfadd').dataset.add = 'painting:' + p.id;
      $('cfbar').style.width = ((ci + 1) / N * 100) + '%';
      var t = ths[ci]; if (t && t.parentNode.scrollWidth > t.parentNode.clientWidth) t.parentNode.scrollTo({ left: t.offsetLeft - t.parentNode.clientWidth / 2 + t.clientWidth / 2, behavior: reduced ? 'auto' : 'smooth' });
    };
    var goCf = function (i) { ci = (i + N) % N; place(); };
    place(); hooks.push(place);
    addEventListener('resize', place);
    document.addEventListener('click', function (e) { var b = e.target.closest('[data-cfd]'); if (b) goCf(ci + (+b.dataset.cfd)); });
    $('cfts').addEventListener('click', function (e) { var b = e.target.closest('.cf-t'); if (b) goCf(+b.dataset.i); });
    cf.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); goCf(ci + (EN ? -1 : 1)); }
      if (e.key === 'ArrowRight') { e.preventDefault(); goCf(ci + (EN ? 1 : -1)); }
    });
    // drag: a swipe of 40px moves one painting; a press on a side painting brings it to the middle
    var sx = null, moved = false;
    cf.addEventListener('pointerdown', function (e) { sx = e.clientX; moved = false; });
    addEventListener('pointerup', function (e) {
      if (sx === null) return;
      var dx = e.clientX - sx; sx = null;
      if (Math.abs(dx) > 40) { moved = true; var n = Math.max(1, Math.round(Math.abs(dx) / 140)); goCf(ci + (dx > 0 ? 1 : -1) * n * (EN ? -1 : 1)); }
    });
    cf.addEventListener('click', function (e) {
      var a = e.target.closest('.cf-i'); if (!a) return;
      if (moved) { e.preventDefault(); moved = false; return; }
      if (!a.classList.contains('on')) { e.preventDefault(); goCf(+a.dataset.i); }
    });
  }

  /* ---------- moving rows: hold with a finger ---------- */
  $$('.mq').forEach(function (m) {
    m.addEventListener('pointerdown', function () { m.classList.add('hold'); });
    addEventListener('pointerup', function () { m.classList.remove('hold'); });
  });

  if (EN) setLang();
})();
