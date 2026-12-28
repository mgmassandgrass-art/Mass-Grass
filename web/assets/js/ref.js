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

  /* on the shop itself core.js (window.MG) owns the language, the bag, the toast and the links: this script only
     runs the pages' moving parts and follows MG's language; the standalone preview keeps its stand-ins below */
  var MG = window.MG && window.MG.page ? window.MG : null;
  function J(id) { var el = $(id); return el ? JSON.parse(el.dataset.json || el.textContent) : null; }
  var toast, setLang;
  if (MG) {
    EN = !MG.ar;
    toast = MG.toast;
  } else {
    /* ---------- language ---------- */
    var tx = $$('[data-en]');
    tx.forEach(function (el) { el.dataset.ar = el.innerHTML; });
    var lbl = $$('[data-en-label]');
    lbl.forEach(function (el) { el.dataset.arLabel = el.getAttribute('aria-label') || ''; });
    var alt = $$('[data-en-alt]');
    alt.forEach(function (el) { el.dataset.arAlt = el.getAttribute('alt') || ''; });
    var titleAr = document.title, titleEn = document.body.dataset.titleEn || titleAr;
    setLang = function () {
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
    };
    if ($('lang')) $('lang').addEventListener('click', function () {
      EN = !EN; try { localStorage.setItem('refLang', EN ? 'en' : 'ar'); } catch (e) {}
      setLang();
    });

    /* ---------- stand-ins: toast, bag ---------- */
    var tt;
    toast = function (msg) {
      var t = $('toast'); if (!t) return;
      t.textContent = msg; t.classList.add('on');
      clearTimeout(tt); tt = setTimeout(function () { t.classList.remove('on'); }, 2400);
    };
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
  }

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

  /* ---------- stickers: the wall follows the pointer (each sticker by its depth) ---------- */
  var wall = $('swall');
  if (wall && !reduced && matchMedia('(pointer: fine)').matches) {
    var sws = $$('.ws', wall), hero = wall.closest('section') || wall, raf = 0, mx = 0, my = 0;
    var paint = function () {
      raf = 0;
      sws.forEach(function (s) {
        var d = +s.dataset.depth || .5;
        s.style.setProperty('--px', (mx * 26 * d).toFixed(1) + 'px');
        s.style.setProperty('--py', (my * 20 * d).toFixed(1) + 'px');
      });
    };
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      mx = (e.clientX - r.left) / r.width - .5; my = (e.clientY - r.top) / r.height - .5;
      if (!raf) raf = requestAnimationFrame(paint);
    });
    hero.addEventListener('pointerleave', function () { mx = my = 0; if (!raf) raf = requestAnimationFrame(paint); });
  }

  /* ---------- stickers: the peel (any .pl). The flap's shape is the sticker's own picture (--src, the image's real
     address, so it works on every page path); the corner nearer the pointer is the one that lifts (.pl-l = left). ---------- */
  function plSrc(pl) {
    if (!pl.classList.contains('pl-die') || pl.classList.contains('has-src')) return;
    var im = pl.querySelector('img'); if (!im) return;
    var set = function () { if (im.currentSrc) { pl.style.setProperty('--src', 'url("' + im.currentSrc + '")'); pl.classList.add('has-src'); } };
    if (im.complete && im.currentSrc) set(); else im.addEventListener('load', set, { once: true });
  }
  $$('.pl').forEach(plSrc);
  document.addEventListener('pointerover', function (e) {
    var t = e.target.closest && e.target.closest('.ws,.gc-pic,.tr-s,.tr-p,.k-stk');
    if (!t || (e.relatedTarget && t.contains(e.relatedTarget))) return;
    var pl = t.querySelector('.pl'); if (!pl) return;
    var r = t.getBoundingClientRect();
    pl.classList.toggle('pl-l', e.clientX < r.left + r.width / 2);
  });

  /* ---------- stickers: try them on. Peel a sticker off the sheet, carry it (it tilts with the hand, grows to the object's
     scale over it) and let go on the laptop / phone / notebook: it slaps down. Stuck ones can be carried again; let go off
     the object and a sticker flies back to its place on the sheet. A tap (or Enter) sticks it on by itself. ---------- */
  (function () {
    var tr = $('try'); if (!tr) return;
    var sheet = $('trsheet'), addB = $('tradd'), clrB = $('trclr'), nEl = $('trn');
    var figs = $$('.tr-obj', tr), cur = figs.filter(function (f) { return f.classList.contains('on'); })[0] || figs[0];
    var placed = {}, alpha = {};
    tr.classList.add('idle');
    var spot = function (id) { return sheet.querySelector('.tr-s[data-id="' + id + '"]'); };
    var count = function () {
      var n = Object.keys(placed).length;
      nEl.textContent = n; addB.disabled = !n; clrB.disabled = !n;
    };
    /* where the object really is (its own cut-out), to know if a sticker was let go on it */
    var readAlpha = function (fig) {
      var k = fig.dataset.obj, im = fig.querySelector('.tr-base');
      if (alpha[k] || !im.complete || !im.naturalWidth) return;
      try {
        var c = document.createElement('canvas'); c.width = 160; c.height = Math.round(160 * im.naturalHeight / im.naturalWidth);
        var g = c.getContext('2d'); g.drawImage(im, 0, 0, c.width, c.height);
        alpha[k] = { w: c.width, h: c.height, d: g.getImageData(0, 0, c.width, c.height).data };
      } catch (x) { alpha[k] = null; }
    };
    figs.forEach(function (f) { var im = f.querySelector('.tr-base'); im.addEventListener('load', function () { readAlpha(f); }); readAlpha(f); });
    var onObj = function (fig, x, y) {
      var r = fig.getBoundingClientRect();
      if (x < r.left || x > r.right || y < r.top || y > r.bottom) return false;
      readAlpha(fig); var a = alpha[fig.dataset.obj]; if (!a) return true;
      var px = Math.min(a.w - 1, Math.floor((x - r.left) / r.width * a.w)), py = Math.min(a.h - 1, Math.floor((y - r.top) / r.height * a.h));
      return a.d[(py * a.w + px) * 4 + 3] > 128;
    };
    var szOf = function (fig) { return fig.getBoundingClientRect().width * parseFloat(getComputedStyle(fig).getPropertyValue('--sz')) / 100; };
    var plHTML = function (id) {
      var pl = spot(id).querySelector('.pl').cloneNode(true); pl.classList.remove('pl-l'); return pl.outerHTML;
    };
    var label = function (id) { var s = spot(id); return EN ? (s.dataset.enLabel || s.getAttribute('aria-label')) : (s.dataset.arLabel || s.getAttribute('aria-label')); };

    var stick = function (id, fig, fx, fy, rot, slap) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'tr-p'; b.dataset.id = id;
      b.setAttribute('aria-label', label(id));
      b.style.left = fx.toFixed(2) + '%'; b.style.top = fy.toFixed(2) + '%'; b.style.setProperty('--r', rot.toFixed(1) + 'deg');
      b.innerHTML = plHTML(id);
      fig.querySelector('.tr-on').appendChild(b);
      placed[id] = b; spot(id).classList.add('gone'); count();
      if (slap && !reduced) {
        b.classList.add('slap'); setTimeout(function () { b.classList.remove('slap'); }, 520);
        fig.classList.remove('thud'); void fig.offsetWidth; fig.classList.add('thud');
      }
      return b;
    };
    var unstick = function (id) { var b = placed[id]; if (b) b.remove(); delete placed[id]; count(); };
    var home = function (id) { spot(id).classList.remove('gone'); };

    /* a flying copy of the sticker, laid over everything while it is carried */
    var ghost = function (id, w) {
      var d = document.createElement('div'); d.className = 'tr-drag'; d.innerHTML = plHTML(id); d.style.width = w + 'px';
      document.body.appendChild(d); return d;
    };
    var put = function (d, x, y, w, rot, sc) {
      d.style.width = w + 'px';
      d.style.transform = 'translate(' + (x - w / 2) + 'px,' + (y - w / 2) + 'px) rotate(' + rot + 'deg) scale(' + sc + ')';
    };
    var centre = function (el) { var r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
    /* fly from where it is to (x,y,w,rot), then done() */
    var fly = function (d, from, to, ms, done) {
      if (reduced) { d.remove(); done(); return; }
      var t0 = performance.now();
      var step = function (now) {
        var t = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - t, 3), arc = Math.sin(t * Math.PI) * -26;
        put(d, from.x + (to.x - from.x) * e, from.y + (to.y - from.y) * e + arc, from.w + (to.w - from.w) * e,
          from.r + (to.r - from.r) * e, 1 + Math.sin(t * Math.PI) * .07);
        if (t < 1) requestAnimationFrame(step); else { d.remove(); done(); }
      };
      requestAnimationFrame(step);
    };
    var toSheet = function (id, from) {
      var s = spot(id), c = centre(s), w = s.offsetWidth;
      var d = ghost(id, from.w); put(d, from.x, from.y, from.w, from.r, 1);
      fly(d, from, { x: c.x, y: c.y, w: w, r: -5.7 }, 460, function () { home(id); });
    };
    /* a tap or Enter: the sticker flies onto the object by itself, somewhere free */
    var auto = function (id) {
      var s = spot(id), c = centre(s), fig = cur, r = fig.getBoundingClientRect(), w = szOf(fig);
      var best = null;
      for (var i = 0; i < 40; i++) {
        var fx = 22 + Math.random() * 56, fy = 24 + Math.random() * 52, x = r.left + r.width * fx / 100, y = r.top + r.height * fy / 100;
        var h = w * .3, ok = [[0, 0], [h, h], [-h, h], [h, -h], [-h, -h]].every(function (o) { return onObj(fig, x + o[0], y + o[1]); });
        if (!ok) continue;
        var near = 1e9;
        Object.keys(placed).forEach(function (k) { var b = placed[k]; if (b.closest('.tr-obj') !== fig) return; var q = centre(b); near = Math.min(near, Math.hypot(q.x - x, q.y - y)); });
        if (!best || near > best.near) best = { fx: fx, fy: fy, x: x, y: y, near: near };
      }
      if (!best) best = { fx: 50, fy: 50, x: r.left + r.width / 2, y: r.top + r.height / 2 };
      var rot = Math.round((Math.random() * 16 - 8) * 10) / 10;
      s.classList.add('gone');
      var d = ghost(id, s.offsetWidth); var from = { x: c.x, y: c.y, w: s.offsetWidth, r: -5.7 };
      put(d, from.x, from.y, from.w, from.r, 1);
      fly(d, from, { x: best.x, y: best.y, w: w, r: rot }, 560, function () { stick(id, fig, best.fx, best.fy, rot, true); });
    };

    /* carrying */
    var drag = null;
    var down = function (e) {
      if (e.button > 0) return;
      var src = e.target.closest('.tr-s,.tr-p'); if (!src || !tr.contains(src) || src.classList.contains('gone') || drag) return;
      tr.classList.remove('idle');
      var c = centre(src), fromSheet = src.classList.contains('tr-s');
      var r0 = fromSheet ? -5.7 : parseFloat(src.style.getPropertyValue('--r')) || 0;
      drag = { src: src, id: src.dataset.id, sheet: fromSheet, px: e.clientX, py: e.clientY, moved: false,
               x: c.x, y: c.y, w: src.offsetWidth, w0: src.offsetWidth, r: r0, tilt: 0, sc: 1, ox: (e.clientX - c.x) / src.offsetWidth, oy: (e.clientY - c.y) / src.offsetWidth };
      e.preventDefault();
    };
    var begin = function () {
      var g = drag; g.moved = true;
      document.documentElement.classList.add('tr-dragging');
      g.el = ghost(g.id, g.w);
      if (g.sheet) g.src.classList.add('gone'); else unstick(g.id);
      put(g.el, g.x, g.y, g.w, g.r, 1);
      var loop = function () {
        if (!drag || drag !== g) return;
        var over = onObj(cur, g.x, g.y);
        cur.classList.toggle('over', over);
        var tw = over ? szOf(cur) : g.w0;
        g.w += (tw - g.w) * .18;
        var tx = g.px - g.ox * g.w, ty = g.py - g.oy * g.w, vx = tx - g.x;
        g.x += (tx - g.x) * .45; g.y += (ty - g.y) * .45;
        g.tilt += (Math.max(-16, Math.min(16, vx * .9)) - g.tilt) * .14;
        g.sc += (1.06 - g.sc) * .2;
        put(g.el, g.x, g.y, g.w, g.r + g.tilt, g.sc);
        g.raf = requestAnimationFrame(loop);
      };
      if (reduced) { g.sc = 1; }
      loop();
    };
    var move = function (e) {
      if (!drag) return;
      drag.px = e.clientX; drag.py = e.clientY;
      if (!drag.moved && Math.hypot(e.clientX - drag.x - drag.ox * drag.w, e.clientY - drag.y - drag.oy * drag.w) > 6) begin();
    };
    var up = function (e) {
      var g = drag; if (!g) return; drag = null;
      if (!g.moved) { if (g.sheet) auto(g.id); return; }
      cancelAnimationFrame(g.raf);
      document.documentElement.classList.remove('tr-dragging');
      cur.classList.remove('over');
      var rot = Math.max(-18, Math.min(18, g.r + g.tilt));
      if (e.type === 'pointerup' && onObj(cur, g.x, g.y)) {
        var r = cur.getBoundingClientRect();
        g.el.remove();
        stick(g.id, cur, (g.x - r.left) / r.width * 100, (g.y - r.top) / r.height * 100, rot, true);
      } else {
        g.el.remove();
        toSheet(g.id, { x: g.x, y: g.y, w: g.w, r: rot });
      }
    };
    tr.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    tr.addEventListener('dragstart', function (e) { e.preventDefault(); });

    /* keyboard: Enter on the sheet sticks one on; on a stuck one, the arrows move it, Delete sends it back */
    tr.addEventListener('click', function (e) {
      if (e.detail !== 0) return;
      var s = e.target.closest('.tr-s'); if (s && !s.classList.contains('gone')) { tr.classList.remove('idle'); auto(s.dataset.id); }
    });
    tr.addEventListener('keydown', function (e) {
      var b = e.target.closest('.tr-p'); if (!b) return;
      var id = b.dataset.id;
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault(); var c = centre(b), w = b.offsetWidth, rr = parseFloat(b.style.getPropertyValue('--r')) || 0;
        unstick(id); toSheet(id, { x: c.x, y: c.y, w: w, r: rr }); spot(id).focus({ preventScroll: true }); return;
      }
      var d = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key]; if (!d) return;
      e.preventDefault();
      b.style.left = Math.max(4, Math.min(96, parseFloat(b.style.left) + d[0])) + '%';
      b.style.top = Math.max(4, Math.min(96, parseFloat(b.style.top) + d[1])) + '%';
    });

    /* the objects: a sliding ink under the tabs, the object fades over */
    var bar = tr.querySelector('.tr-tabs'), ink = bar.querySelector('.sv-ink'), tabs = $$('.sv-tab', bar);
    var inkTo = function (b, now) {
      if (now) ink.style.transition = 'none';
      ink.style.width = b.offsetWidth + 'px'; ink.style.transform = 'translateX(' + b.offsetLeft + 'px)';
      if (now) { void ink.offsetWidth; ink.style.transition = ''; }
    };
    var show = function (b) {
      var nxt = document.getElementById(b.getAttribute('aria-controls')); if (!nxt || nxt === cur) return;
      tabs.forEach(function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; });
      inkTo(b);
      var old = cur; cur = nxt;
      old.classList.remove('on'); setTimeout(function () { if (old !== cur) old.hidden = true; }, reduced ? 0 : 460);
      nxt.hidden = false; void nxt.offsetWidth; nxt.classList.add('on'); readAlpha(nxt);
    };
    tabs.forEach(function (b, i) { b.tabIndex = i ? -1 : 0; });
    bar.addEventListener('click', function (e) { var b = e.target.closest('.sv-tab'); if (b) show(b); });
    bar.addEventListener('keydown', function (e) {
      var i = tabs.indexOf(document.activeElement); if (i < 0) return;
      var rtl = getComputedStyle(bar).direction === 'rtl', n = 0;
      if (e.key === 'ArrowRight') n = rtl ? -1 : 1; else if (e.key === 'ArrowLeft') n = rtl ? 1 : -1; else return;
      e.preventDefault(); var b = tabs[(i + n + tabs.length) % tabs.length]; b.focus(); show(b);
    });
    var on0 = tabs.filter(function (b) { return b.classList.contains('on'); })[0] || tabs[0];
    requestAnimationFrame(function () { inkTo(on0, true); });
    window.addEventListener('resize', function () { inkTo(tabs.filter(function (b) { return b.classList.contains('on'); })[0], true); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { inkTo(tabs.filter(function (b) { return b.classList.contains('on'); })[0], true); });

    /* the bag: what was stuck goes in through the page's own add buttons; start again sends them all home */
    addB.addEventListener('click', function () {
      Object.keys(placed).forEach(function (id, i) {
        var b = document.querySelector('#gall [data-add="sticker:' + id + '"],#gall [data-add="sticker"][data-id="' + id + '"]');
        if (b) setTimeout(function () { b.click(); }, i * 30);
      });
    });
    clrB.addEventListener('click', function () {
      Object.keys(placed).forEach(function (id, i) {
        var b = placed[id], c = centre(b), w = b.offsetWidth, rr = parseFloat(b.style.getPropertyValue('--r')) || 0;
        var vis = !b.closest('.tr-obj').hidden;
        unstick(id);
        if (vis) setTimeout(function () { toSheet(id, { x: c.x, y: c.y, w: w, r: rr }); }, i * 70); else home(id);
      });
    });
    count();
  })();

  /* ---------- "see all": a folded grid opens (and closes) ---------- */
  $$('[data-fold]').forEach(function (b) {
    var g = $(b.dataset.fold); if (!g) return;
    b.addEventListener('click', function () {
      var open = g.classList.toggle('fold') === false;
      b.setAttribute('aria-expanded', open);
      if (!open) g.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    });
  });

  /* ---------- the collections: a sliding ink under the tabs, the panel fades and the height eases ---------- */
  $$('.sv-tabs:not(.tr-tabs)').forEach(function (bar) {
    var ink = bar.querySelector('.sv-ink'), box = bar.closest('section').querySelector('.sv-panels'), busy = 0;
    var tabs = $$('.sv-tab', bar);
    var place = function (b, now) {
      if (!ink || !b) return;
      if (now) ink.style.transition = 'none';
      ink.style.width = b.offsetWidth + 'px';
      ink.style.transform = 'translateX(' + b.offsetLeft + 'px)';
      if (now) { void ink.offsetWidth; ink.style.transition = ''; }
    };
    var cells = function (p, on) { $$('.sv-c', p).forEach(function (c) { c.classList.toggle('in', on); }); };
    var show = function (b) {
      if (b.classList.contains('on')) return;
      var cur = box.querySelector('.sv-panel:not([hidden])'), nxt = document.getElementById(b.getAttribute('aria-controls'));
      tabs.forEach(function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; });
      place(b);
      if (reduced || !cur) { if (cur) cur.hidden = true; nxt.hidden = false; cells(nxt, true); return; }
      clearTimeout(busy);
      box.style.height = box.offsetHeight + 'px';
      cur.classList.add('out');
      busy = setTimeout(function () {
        cur.hidden = true; cur.classList.toggle('out', false);
        nxt.classList.add('out'); nxt.hidden = false; cells(nxt, false);
        box.style.height = nxt.offsetHeight + 'px';
        void nxt.offsetWidth;
        requestAnimationFrame(function () { nxt.classList.toggle('out', false); cells(nxt, true); });
        busy = setTimeout(function () { box.style.height = ''; }, 600);
      }, 230);
    };
    tabs.forEach(function (b, i) { b.tabIndex = i ? -1 : 0; });
    bar.addEventListener('click', function (e) { var b = e.target.closest('.sv-tab'); if (b) show(b); });
    bar.addEventListener('keydown', function (e) {
      var i = tabs.indexOf(document.activeElement); if (i < 0) return;
      var rtl = getComputedStyle(bar).direction === 'rtl';
      var k = e.key === 'ArrowRight' ? (rtl ? -1 : 1) : e.key === 'ArrowLeft' ? (rtl ? 1 : -1) : 0;
      if (!k) return;
      e.preventDefault(); var b = tabs[(i + k + tabs.length) % tabs.length]; b.focus(); show(b);
    });
    var on = function () { place(bar.querySelector('.sv-tab.on'), true); };
    on(); addEventListener('resize', on);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(on);
    new MutationObserver(on).observe(document.documentElement, { attributes: true, attributeFilter: ['lang', 'dir'] });
  });

  /* ---------- a photo tile opens in the lightbox from the keyboard too ---------- */
  document.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('figure[data-lb]')) { e.preventDefault(); e.target.click(); }
  });

  /* ---------- lightbox ---------- */
  var lb = $('lb');
  if (lb) {
    var lbImg = lb.querySelector('img'), lbCap = lb.querySelector('figcaption'), lbFrom = null;
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-lb]'); if (!t) return;
      e.preventDefault(); lbFrom = t;
      lbImg.src = t.dataset.lb; lbCap.textContent = (EN && t.dataset.enCap) || t.dataset.cap || '';
      lb.hidden = false; requestAnimationFrame(function () { lb.classList.add('on'); });
      lb.querySelector('.lb-x').focus();
    });
    var close = function () { lb.classList.remove('on'); lb.hidden = true; if (lbFrom) lbFrom.focus(); };
    lb.addEventListener('click', function (e) { if (e.target === lb || e.target.closest('.lb-x')) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !lb.hidden) close(); });
  }

  /* ---------- home: three calendars on their stands take turns in front; a click, a dot or a swipe chooses ---------- */
  (function () {
    var cg = $('cg'); if (!cg) return;
    var st = $('cgs'), ks = $$('.cg-k', st), dots = $$('.cg-dots button', st), cgVis = true, over = false, held = 0;
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { cgVis = es[es.length - 1].isIntersecting; }).observe(cg);
    requestAnimationFrame(function () { cg.classList.add('in'); });
    setTimeout(function () { cg.classList.add('set'); }, 1500);
    if (Date.now() >= END) $$('.cg-cd', cg).forEach(function (q) { q.hidden = true; });

    // a calendar that went to the back shows another of its months the next time it comes forward (fetched first)
    var month = function (k) {
      if (k.dataset.busy || k.classList.contains('s0')) return;
      var box = k.querySelector('.cg-in'), now = box.querySelector('img.on'), ms = k.dataset.ms.split(' '), im = new Image();
      var n = ((+k.dataset.i || 0) + 1) % ms.length;
      k.dataset.busy = 1; im.alt = ''; im.draggable = false;
      im.onload = function () {
        box.appendChild(im); im.offsetWidth; im.className = 'on'; k.dataset.i = n;
        setTimeout(function () { now.remove(); k.dataset.busy = ''; }, reduced ? 0 : 760);
      };
      im.onerror = function () { k.dataset.busy = ''; };
      im.src = now.getAttribute('src').replace(/-\d\d(?=\.webp)/, '-' + ms[n]);
    };
    // the three go round: the right one to the front, the front one to the left, the left one behind to the right (or the other way)
    var turn = function (d) {
      var was = st.querySelector('.s0');
      ks.forEach(function (k) {
        var n = +k.className.match(/s(\d)/)[1];
        k.classList.replace('s' + n, 's' + (n + (d > 0 ? 2 : 1)) % 3);
      });
      var f = st.querySelector('.s0');
      dots.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.t === f.dataset.k)); });
      setTimeout(function () { month(was); }, reduced ? 0 : 1200);
    };
    var front = function (k) { held = Date.now(); if (k.classList.contains('s1')) turn(1); else if (k.classList.contains('s2')) turn(-1); };
    dots.forEach(function (b) { b.addEventListener('click', function () { front(st.querySelector('.cg-k[data-k=' + b.dataset.t + ']')); }); });

    // one at the back comes forward with a click; the one in front opens its page; a swipe turns them
    var x0 = null, moved = false;
    st.addEventListener('pointerdown', function (e) { moved = false; x0 = e.button ? null : e.clientX; });
    addEventListener('pointerup', function (e) {
      if (x0 === null) return;
      var d = e.clientX - x0; x0 = null;
      if (Math.abs(d) > 36) { moved = true; held = Date.now(); turn(d < 0 ? 1 : -1); }
    });
    addEventListener('pointercancel', function () { x0 = null; });
    st.addEventListener('click', function (e) {
      var k = e.target.closest('.cg-k');
      if (moved) { moved = false; if (k) { e.preventDefault(); e.stopPropagation(); } return; }
      if (!k || k.classList.contains('s0')) return;
      e.preventDefault(); e.stopPropagation(); front(k);
    });
    if (!reduced) {
      st.addEventListener('pointerover', function (e) { over = e.pointerType === 'mouse' && !!e.target.closest('.cg-k'); });
      st.addEventListener('pointerleave', function () { over = false; st.style.setProperty('--mx', 0); });
      st.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        var r = st.getBoundingClientRect(); st.style.setProperty('--mx', ((e.clientX - r.left) / r.width - .5).toFixed(3));
      });
      setInterval(function () {
        if (cgVis && !document.hidden && !over && x0 === null && Date.now() - held > 7000) turn(1);
      }, 4200);
    }

    // the road: a soft hill across the page; the truck keeps to it, leans with it, and its wheels turn by the distance
    var road = $('cgroad'), svg = $('cgsvg'), trk = $('cgtruck'), veh = trk.firstElementChild, ws = $$('.w', trk);
    var RW = 0, RH = 0, TW = 0, tx = 0, dist = 0, spd = 1, want = 1, tl = 0;
    var ry = function (x) { return RH * (.62 + .13 * Math.sin(x / RW * 6.283 + .6) + .05 * Math.sin(x / RW * 14 + 1)); };
    var layRoad = function (first) {
      var k = RW ? tx / RW : .74;
      RW = road.clientWidth; RH = road.clientHeight; TW = trk.offsetWidth; tx = k * RW;
      var d = '';
      for (var x = -20; x <= RW + 20; x += 20) d += (d ? 'L' : 'M') + x + ' ' + ry(x).toFixed(1);
      svg.setAttribute('viewBox', '0 0 ' + RW + ' ' + RH);
      $$('path', svg).forEach(function (q) { q.setAttribute('d', d); });
      put();
    };
    var put = function () {
      var a = ry(tx + TW * .18), b = ry(tx + TW * .77);
      trk.style.transform = 'translate(' + tx.toFixed(1) + 'px,' + ((a + b) / 2).toFixed(1) + 'px) translateY(-100%) rotate(' +
        (Math.atan2(b - a, TW * .59) * 57.3).toFixed(2) + 'deg)';
      ws.forEach(function (w) { w.style.transform = 'rotate(' + (-dist / (TW * .085) * 57.3).toFixed(1) + 'deg)'; });
    };
    var roll = function (now) {
      requestAnimationFrame(roll);
      var dt = Math.min(.05, (now - tl) / 1000); tl = now;
      if (!cgVis || document.hidden) return;
      spd += (want - spd) * Math.min(1, dt * 2.2);
      var v = RW / 19 * spd * dt;                       // about 19 seconds from side to side
      tx -= v; dist += v;
      if (tx < -TW - 30) tx = RW + 30;
      put();
    };
    layRoad(); addEventListener('resize', layRoad);
    if (!reduced) {
      requestAnimationFrame(roll);
      trk.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') want = .25; });
      trk.addEventListener('pointerleave', function () { want = 1; });
      trk.addEventListener('click', function () {
        want = 3.4; veh.classList.remove('hop'); void veh.offsetWidth; veh.classList.add('hop');
        setTimeout(function () { want = 1; }, 1500);
      });
    }
  })();

  /* ---------- home: the collections take turns on the stage (5.6s, only on screen, resting under the pointer) ---------- */
  var hs = $('hs');
  if (hs) (function () {
    var sc = $$('.hc', hs), caps = $$('.hs-cap', hs), dots = $$('.hs-dot', hs), cur = 0, vis = false, last = Date.now(), N = sc.length;
    var go = function (i) {
      cur = (i + N) % N; last = Date.now();
      sc.forEach(function (x, j) { x.classList.toggle('on', j === cur); });
      caps.forEach(function (c, j) { c.hidden = j !== cur; });
      dots.forEach(function (d, j) { d.classList.toggle('on', j === cur); d.setAttribute('aria-pressed', String(j === cur)); });
    };
    dots.forEach(function (d) { d.addEventListener('click', function () { go(+d.dataset.i); last += 4000; }); });

    // a swipe changes the scene
    var st = $('hsstage'), x0 = null, y0 = 0, moved = false;
    st.addEventListener('pointerdown', function (e) { x0 = e.button ? null : e.clientX; y0 = e.clientY; moved = false; });
    st.addEventListener('dragstart', function (e) { e.preventDefault(); });
    var end = function (e) {
      if (x0 === null) return;
      var d = e.clientX - x0; x0 = null;
      if (Math.abs(d) > 44 && Math.abs(d) > Math.abs(e.clientY - y0) * 1.4) { moved = true; go(cur + (d < 0 ? 1 : -1)); }
    };
    addEventListener('pointerup', end); addEventListener('pointercancel', function () { x0 = null; });
    st.addEventListener('click', function (e) { if (moved) { moved = false; e.preventDefault(); e.stopPropagation(); } }, true);

    // the fan of paintings: the one under the pointer comes to the front and stays there until another is chosen
    var fan = sc.filter(function (x) { return x.classList.contains('hc-art'); })[0];
    var front = function (k) { $$('.hc-i', fan).forEach(function (x) { x.classList.toggle('front', x === k); }); };
    if (fan) {
      fan.addEventListener('pointerover', function (e) { var k = e.pointerType === 'mouse' && e.target.closest('.hc-i'); if (k) front(k); });
      fan.addEventListener('focusin', function (e) { front(e.target.closest('.hc-i')); });
    }

    // a calendar turns its month over the top; the next one is already lying under it
    var turnPg = function (k) {
      var b = k.querySelector('.hc-pgs'), up = b.querySelector('.up'), un = b.querySelector('.un');
      if (b.dataset.busy || !un.firstChild.complete) return;
      var ms = b.dataset.ms.split(' '), n = +b.dataset.n || 0;
      b.dataset.busy = 1; b.dataset.n = n = (n + 1) % ms.length;
      up.classList.add('go');
      setTimeout(function () {
        up.classList.remove('go'); up.classList.replace('up', 'un'); un.classList.replace('un', 'up');
        up.firstChild.src = up.firstChild.getAttribute('src').replace(/-\d\d(?=\.webp)/, '-' + ms[(n + 1) % ms.length]);
        b.dataset.busy = '';
      }, reduced ? 0 : 750);
    };
    $$('.k-cal', hs).forEach(function (k) {
      var t = 0, stop = function () { clearInterval(t); t = 0; };
      k.addEventListener('pointerenter', function (e) {
        if (e.pointerType !== 'mouse' || t) return;
        turnPg(k); if (!reduced) t = setInterval(function () { turnPg(k); }, 1500);
      });
      k.addEventListener('pointerleave', stop);
      k.addEventListener('focus', function () { if (k.matches(':focus-visible')) turnPg(k); });
    });

    if (!('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (e) {
      var v = e[e.length - 1].isIntersecting;
      if (v && !vis) last = Date.now();
      vis = v;
    }, { threshold: 0.3 }).observe(hs);
    if (reduced) return;
    setInterval(function () {
      if (hs.matches(':hover') && matchMedia('(hover:hover)').matches) { last = Date.now() - 3000; return; }
      if (vis && !document.hidden && x0 === null && Date.now() - last > 5600) go(cur + 1);
    }, 300);
    // with no pointer (phones) the pieces show their trick by themselves, one at a time
    if (matchMedia('(hover:none)').matches) setInterval(function () {
      if (!vis || document.hidden || Date.now() - last < 1700) return;
      var l = $$('.hc-i', sc[cur]), k = l[Math.floor(Math.random() * l.length)];
      $$('.hc-i.play', hs).forEach(function (x) { x.classList.remove('play'); });
      if (k.classList.contains('k-cal')) { turnPg(k); return; }
      if (sc[cur] === fan) { front(k); return; }
      k.classList.add('play'); setTimeout(function () { k.classList.remove('play'); }, 1200);
    }, 1500);
  })();

  /* ---------- calendars (round 2): the wheel, two decks, the journey, the photographs ---------- */
  var cal = $('caldata') ? J('caldata') : null;
  if (cal) {
    var seen = function (el, cb) {
      if (!('IntersectionObserver' in window)) { cb(true); return; }
      new IntersectionObserver(function (e) { cb(e[0].isIntersecting); }, { threshold: 0.2 }).observe(el);
    };
    var nm = function (d) { return EN ? d.n[1] : d.n[0]; };

    // a deck of pages: the front one turns over the top (xcLeave), the rest move up one place
    var makeDeck = function (stage, deckEl, list, paint) {
      var cards = $$('.xc-card', deckEl), N = cards.length, cur = 0, busy = 0;
      var place = function () {
        cards.forEach(function (c, j) {
          var k = (j - cur + N) % N;
          c.style.setProperty('--k', Math.min(k, 5));
          c.style.zIndex = 40 - k;
          c.classList.toggle('is-gone', k > 5);
          c.tabIndex = k ? -1 : 0;
          if (k) c.setAttribute('aria-hidden', 'true'); else c.removeAttribute('aria-hidden');
        });
        stage.style.setProperty('--tone', list[cur].tone);
        paint(cur);
      };
      var clear = function (c, cls) {
        var done = function () { c.classList.remove(cls); c.removeEventListener('animationend', done); };
        c.addEventListener('animationend', done);
        setTimeout(done, 1300);
      };
      var go = function (i) {
        i = (i + N) % N;
        if (i === cur) return;
        var d = (i - cur + N) % N;
        if (reduced) { cur = i; place(); return; }
        if (d === 1) {                       // next: the front page leaves over the top
          var f = cards[cur]; f.classList.add('is-leaving'); clear(f, 'is-leaving');
          cur = i; place();
        } else if (d === N - 1) {            // back: the page comes down again
          cur = i; var b = cards[cur]; b.classList.add('is-back'); clear(b, 'is-back'); place();
        } else {                             // a jump: the deck fades, swaps, comes back
          var my = ++busy;
          deckEl.classList.add('is-jump');
          setTimeout(function () {
            if (my !== busy) return;
            deckEl.classList.add('no-tr'); cur = i; place(); void deckEl.offsetWidth;
            deckEl.classList.remove('no-tr'); deckEl.classList.remove('is-jump');
          }, 260);
        }
      };
      stage.addEventListener('click', function (e) {
        var b = e.target.closest('[data-d]'); if (b) { go(cur + (+b.dataset.d)); return; }
        var c = e.target.closest('.xc-card'); if (c) go(cur + 1);
      });
      stage.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        var fwd = (e.key === 'ArrowLeft') === !EN; e.preventDefault(); go(cur + (fwd ? 1 : -1));
      });
      var sx = null;
      stage.addEventListener('pointerdown', function (e) { sx = e.clientX; });
      stage.addEventListener('pointerup', function (e) {
        if (sx === null) return; var dx = e.clientX - sx; sx = null;
        if (Math.abs(dx) > 40) go(cur + ((dx < 0) === !EN ? 1 : -1));
      });
      var vis = false;
      seen(stage, function (v) { vis = v; });
      if (!reduced) setInterval(function () {
        if (vis && !document.hidden && !stage.matches(':hover') && !stage.contains(document.activeElement)) go(cur + 1);
      }, 3600);
      place();
      return { go: go, at: function () { return cur; }, place: place };
    };

    // 01 the desk
    var dks = $('dks'), rails = $$('.xc-rail-i'), dkw = $('dkw'), wordT;
    var desk = makeDeck(dks, $('dkd'), cal.desk, function (i) {
      var d = cal.desk[i];
      $('dkn').textContent = pad(i + 1); $('dkm').textContent = nm(d);
      $('dkq').textContent = EN ? d.q[1] : d.q[0];
      if (dkw.textContent !== nm(d)) {
        if (reduced) dkw.textContent = nm(d);
        else { dkw.classList.add('is-swap'); clearTimeout(wordT); wordT = setTimeout(function () { dkw.textContent = nm(d); dkw.classList.remove('is-swap'); }, 420); }
      }
      rails.forEach(function (b, j) { b.classList.toggle('is-on', j === i); b.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
    });
    $('dkrow').addEventListener('click', function (e) { var b = e.target.closest('.xc-rail-i'); if (b) desk.go(+b.dataset.i); });

    // the hero wheel: one month steps to the top every 3s (the ring turns -30deg), or the one pressed
    var ring = $('ring'), hst = $('hst'), slots = $$('.xc-slot', ring), ri = 0, rot = 0, rVis = true;
    var paintRing = function () {
      ring.style.setProperty('--rot', rot + 'deg');
      slots.forEach(function (b, j) { b.classList.toggle('is-on', j === ri); b.setAttribute('aria-pressed', j === ri ? 'true' : 'false'); });
      var d = cal.desk[ri];
      hst.style.setProperty('--tone', d.tone);
      $('rgm').textContent = nm(d);
      $('rgq').textContent = EN ? d.q[1] : d.q[0];
    };
    var turnTo = function (i) {
      var d = ((i - ri) % 12 + 12) % 12; if (d > 6) d -= 12;
      ri = (i + 12) % 12; rot -= d * 30; paintRing();
    };
    ring.addEventListener('click', function (e) {
      var b = e.target.closest('.xc-slot'); if (!b) return;
      turnTo(+b.dataset.i); desk.go(+b.dataset.i);
    });
    seen(hst, function (v) {
      rVis = v;
      var hd = $('hd'); if (hd) hd.classList.toggle('is-past', !v && hst.getBoundingClientRect().top < 0);
    });
    if (!reduced) setInterval(function () { if (rVis && !document.hidden && !hst.matches(':hover')) turnTo(ri + 1); }, 3000);
    paintRing();

    // 03 places in Gaza: the deck and the journey line
    var stops = $$('.xc-stop'), bar = $('gzbar');
    var gaza = makeDeck($('gzs'), $('gzd'), cal.gaza, function (i) {
      var d = cal.gaza[i];
      $('gzn').textContent = pad(i + 1); $('gzm').textContent = nm(d);
      $('gzq').textContent = EN ? d.q[1] : d.q[0];
      stops.forEach(function (b, j) {
        b.classList.toggle('is-on', j === i); b.classList.toggle('is-past', j < i);
        b.setAttribute('aria-current', j === i ? 'step' : 'false');
      });
      if (stops[i]) {
        var li = stops[i].parentNode, ol = li.parentNode;
        bar.style.setProperty('--fill', (li.offsetTop + li.offsetHeight / 2) / Math.max(1, ol.offsetHeight) * 100 + '%');
      }
    });
    $('gzlist').addEventListener('click', function (e) { var b = e.target.closest('.xc-stop'); if (b) gaza.go(+b.dataset.i); });

    // 04 Palestine: the swatches cross-fade the photographs
    var pst = $('pst'), cws = $$('.xc-cw', pst), sws = $$('.xc-swatch');
    $('psw').addEventListener('click', function (e) {
      var b = e.target.closest('.xc-swatch'); if (!b) return;
      var i = +b.dataset.i;
      sws.forEach(function (x, j) { x.classList.toggle('is-on', j === i); x.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
      cws.forEach(function (x, j) { x.classList.toggle('is-on', j === i); });
      pst.style.setProperty('--tone', cal.pal[i]);
    });

    hooks.push(function () { paintRing(); desk.place(); gaza.place(); });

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

  /* ---------- paintings: the stage (a turning 3D row; arrows, keys, drag, strip of thumbnails) ---------- */
  var pvs = $('pvs');
  if (pvs) {
    var PV = J('pvdata'), PN = PV.length, pi = 0, pvFirst = true;
    var pcards = $$('.pv-card', pvs), pstrip = $('pvst'), pthumbs = $$('button', pstrip);
    var replay = function (el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
    var pvPlace = function (quiet) {
      pcards.forEach(function (c, i) {
        var d = i - pi;
        if (d > PN / 2) d -= PN; if (d < -PN / 2) d += PN;
        var a = Math.abs(d), vd = EN ? d : -d;          // the next painting sits on the reading side
        c.style.setProperty('--d', vd);
        c.style.setProperty('--ad', Math.min(a, 4));
        c.style.zIndex = 50 - a;
        c.classList.toggle('on', a === 0);
        c.classList.toggle('far', a > 3);
        c.tabIndex = a === 0 ? 0 : -1;
        if (a > 3) c.setAttribute('aria-hidden', 'true'); else c.removeAttribute('aria-hidden');
      });
      pthumbs.forEach(function (b, j) { b.classList.toggle('on', j === pi); b.setAttribute('aria-current', j === pi ? 'true' : 'false'); });
      var p = PV[pi], name = EN ? p.n[1] : p.n[0];
      $('pvno').textContent = pad(pi + 1) + ' / ' + pad(PN);
      $('pvn').textContent = name;
      $('pvg').textContent = name;
      $('pvbar').style.width = ((pi + 1) / PN * 100) + '%';
      var add = $('pvadd');
      if (MG) { add.dataset.add = 'painting'; add.dataset.id = p.id; if (MG.bag) add.setAttribute('aria-pressed', MG.bag.has('painting', p.id) ? 'true' : 'false'); }
      else add.dataset.add = 'painting:' + p.id;
      if (!quiet) { replay($('pvg'), 'in'); replay($('pvc'), 'in'); }
      var t = pthumbs[pi];
      if (t && pstrip.scrollWidth > pstrip.clientWidth) {
        var x = t.offsetLeft - pstrip.clientWidth / 2 + t.clientWidth / 2;
        pstrip.scrollTo({ left: x, behavior: reduced || pvFirst ? 'auto' : 'smooth' });
      }
      pvFirst = false;
    };
    var pvGo = function (i) { pi = ((i % PN) + PN) % PN; pvPlace(false); };
    pvPlace(true);
    hooks.push(function () { pvPlace(true); });
    // the entrance: the row comes out of the dark once the stage is on screen
    if ('IntersectionObserver' in window && !reduced) {
      var pio = new IntersectionObserver(function (es) {
        if (!es[0].isIntersecting) return;
        pio.disconnect();
        pvs.classList.remove('pv-pre');
        replay($('pvg'), 'in'); replay($('pvc'), 'in');
      }, { threshold: 0.2 });
      pio.observe(pvs);
    } else { pvs.classList.remove('pv-pre'); $('pvg').classList.add('in'); }
    document.addEventListener('click', function (e) { var b = e.target.closest('[data-pvd]'); if (b) pvGo(pi + (+b.dataset.pvd)); });
    pstrip.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) pvGo(+b.dataset.i); });
    pvs.addEventListener('keydown', function (e) {
      if (e.target.closest('button,.btn')) return;
      var k = e.key, f = EN ? 1 : -1;
      if (k === 'ArrowRight') { e.preventDefault(); pvGo(pi + f); }
      else if (k === 'ArrowLeft') { e.preventDefault(); pvGo(pi - f); }
      else if (k === 'Home') { e.preventDefault(); pvGo(0); }
      else if (k === 'End') { e.preventDefault(); pvGo(PN - 1); }
    });
    // drag: every step's width moves one painting; a press on a side painting brings it to the middle
    var ptrack = $('pvt'), psx = null, pmoved = false;
    ptrack.addEventListener('pointerdown', function (e) { psx = e.clientX; pmoved = false; });
    addEventListener('pointerup', function (e) {
      if (psx === null) return;
      var dx = e.clientX - psx; psx = null;
      if (Math.abs(dx) > 40) {
        pmoved = true;
        var step = pcards[0].offsetWidth * (innerWidth <= 760 ? 0.62 : 0.74);
        var n = Math.max(1, Math.round(Math.abs(dx) / step));
        pvGo(pi + (dx > 0 ? -1 : 1) * n * (EN ? 1 : -1));
      }
    });
    ptrack.addEventListener('click', function (e) {
      var c = e.target.closest('.pv-card'); if (!c) return;
      if (pmoved) { e.preventDefault(); pmoved = false; return; }
      if (!c.classList.contains('on')) { e.preventDefault(); pvGo(+c.dataset.i); }
    });
  }

  /* ---------- paintings: two rows that drift by themselves (hold with the pointer or a finger; drag; wall / desk) ---------- */
  var pvd = $('pvd');
  if (pvd) {
    var drows = $$('.pv-drow', pvd).map(function (r) {
      var o = { r: r, dir: +r.dataset.dir, hold: 0, pos: 0, per: 0, t: null };
      o.measure = function () {
        var its = r.firstElementChild.children, h = its.length / 2;
        o.per = its[h].offsetLeft - its[0].offsetLeft;
      };
      return o;
    });
    var dvis = false, dlast = 0, SPEED = 26;
    var wrap = function (o) { if (o.per > 0) { while (o.pos >= o.per) o.pos -= o.per; while (o.pos < 0) o.pos += o.per; } };
    var dsetup = function () {
      drows.forEach(function (o, k) {
        o.measure();
        o.pos = k % 2 ? o.per * 0.5 : 0;
        o.r.scrollLeft = o.pos;
      });
    };
    dsetup();
    addEventListener('load', dsetup);
    addEventListener('resize', function () { drows.forEach(function (o) { o.measure(); wrap(o); }); });
    var dtick = function (now) {
      var dt = dlast ? Math.min(64, now - dlast) / 1000 : 0; dlast = now;
      drows.forEach(function (o) {
        if (Math.abs(o.r.scrollLeft - Math.round(o.pos)) > 2) o.pos = o.r.scrollLeft;   // the visitor moved it
        if (!o.hold) o.pos += o.dir * SPEED * dt;
        wrap(o);
        o.r.scrollLeft = o.pos;
      });
      if (dvis) requestAnimationFrame(dtick); else dlast = 0;
    };
    if (!reduced && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        var was = dvis; dvis = es[0].isIntersecting;
        if (dvis && !was) requestAnimationFrame(dtick);
      }).observe(pvd);
    }
    drows.forEach(function (o) {
      var r = o.r, dx0 = null, sl0 = 0, dragged = false;
      var hold = function () { clearTimeout(o.t); o.hold = 1; };
      var free = function (ms) { clearTimeout(o.t); o.t = setTimeout(function () { o.hold = 0; }, ms); };
      r.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') hold(); });
      r.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { free(0); dx0 = null; } });
      r.addEventListener('pointerdown', function (e) {
        hold();
        if (e.pointerType === 'mouse') { dx0 = e.clientX; sl0 = r.scrollLeft; dragged = false; }
      });
      r.addEventListener('pointermove', function (e) {
        if (dx0 === null) return;
        var dx = e.clientX - dx0;
        if (Math.abs(dx) > 5) dragged = true;
        if (dragged) { o.pos = sl0 - dx; wrap(o); r.scrollLeft = o.pos; }
      });
      addEventListener('pointerup', function (e) { dx0 = null; if (e.pointerType !== 'mouse') free(1400); });
      r.addEventListener('pointercancel', function () { free(1400); });
      r.addEventListener('click', function (e) { if (dragged) { e.preventDefault(); dragged = false; } }, true);
      r.addEventListener('focusin', hold);
      r.addEventListener('focusout', function () { free(600); });
    });
    // a painting leans toward the pointer, and a soft light follows it
    pvd.addEventListener('pointermove', function (e) {
      var f = e.target.closest('.pv-dfig'); if (!f || e.pointerType !== 'mouse') return;
      var b = f.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
      f.style.setProperty('--ry', ((x - 0.5) * 10).toFixed(2) + 'deg');
      f.style.setProperty('--rx', ((0.5 - y) * 8).toFixed(2) + 'deg');
      f.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
      f.style.setProperty('--my', (y * 100).toFixed(1) + '%');
    });
    pvd.addEventListener('pointerout', function (e) {
      var f = e.target.closest('.pv-dfig'); if (f && !f.contains(e.relatedTarget)) { f.style.removeProperty('--rx'); f.style.removeProperty('--ry'); }
    });
    // on the wall / on the desk: the rows fade, change their photographs and come back
    var pvk = $$('[data-pvk]');
    pvk.forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.classList.contains('on')) return;
        var k = b.dataset.pvk;
        pvk.forEach(function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
        var swap = function () {
          $$('img[data-wall]', pvd).forEach(function (im) {
            var v = im.dataset[k].split('|');
            im.width = +v[1]; im.height = +v[2]; im.src = v[0];
          });
          drows.forEach(function (o) { o.measure(); wrap(o); o.r.scrollLeft = o.pos; });
          pvd.classList.remove('swap');
        };
        if (reduced) swap(); else { pvd.classList.add('swap'); setTimeout(swap, 260); }
      });
    });
  }

  /* ---------- postcards: a carousel that plays by itself (as the reference's city stamps), the middle card turns over ---------- */
  var pks = $('pks'), PK = pks ? J('pkdata') : null;
  if (pks && PK && PK.length) {
    var pcs = $$('.pk-ci', pks), PKN = pcs.length, ki = 0, kvis = false, kturn = false;
    var pdots = $$('.pk-dot');
    var kPlace = function () {
      var w = pcs[0].offsetWidth;
      pcs.forEach(function (c, j) {
        var d = j - ki;
        if (d > PKN / 2) d -= PKN; if (d < -PKN / 2) d += PKN;
        var a = Math.abs(d), vd = EN ? d : -d;
        c.style.transform = 'translate(-50%,-50%) translateX(' + (vd * w * 0.86).toFixed(1) + 'px) translateZ(' + (-170 * a) + 'px) rotateY(' + (-40 * vd) + 'deg) scale(' + (1 - 0.12 * Math.min(a, 3)).toFixed(2) + ')';
        c.style.opacity = a > 3 ? 0 : (1 - 0.26 * a).toFixed(2);
        c.style.zIndex = 100 - a;
        c.style.pointerEvents = a > 3 ? 'none' : 'auto';
        c.classList.toggle('on', a === 0);
        c.classList.toggle('turn', a === 0 && kturn);
        c.tabIndex = a === 0 ? 0 : -1;
        if (a > 3) c.setAttribute('aria-hidden', 'true'); else c.removeAttribute('aria-hidden');
      });
      pdots.forEach(function (b, j) { b.classList.toggle('on', j === ki); b.setAttribute('aria-current', j === ki ? 'true' : 'false'); });
      var p = PK[ki];
      $('pkn').textContent = EN ? p.n[1] : p.n[0];
      var add = $('pkadd');
      if (MG) { add.dataset.add = 'postcard'; add.dataset.id = p.id; if (MG.bag) add.setAttribute('aria-pressed', MG.bag.has('postcard', p.id) ? 'true' : 'false'); }
      else add.dataset.add = 'postcard:' + p.id;
      $('pkturn').setAttribute('aria-pressed', kturn ? 'true' : 'false');
    };
    var kGo = function (i) { ki = ((i % PKN) + PKN) % PKN; kturn = false; kPlace(); };
    var kStep = function (s) { kGo(ki + s); };
    pks.addEventListener('click', function (e) {
      var nb = e.target.closest('[data-pkd]');
      if (nb) { kStep(+nb.dataset.pkd); return; }
      var c = e.target.closest('.pk-ci'); if (!c) return;
      e.preventDefault();
      if (kDragged) return;
      var j = +c.dataset.i;
      if (j === ki) { kturn = !kturn; kPlace(); } else kGo(j);
    });
    pcs.forEach(function (c) {
      c.addEventListener('keydown', function (e) { if (e.key === 'Enter' && c.classList.contains('on')) { location.href = c.getAttribute('href'); } });
    });
    $('pkturn').addEventListener('click', function () { kturn = !kturn; kPlace(); });
    pdots.forEach(function (b) { b.addEventListener('click', function () { kGo(+b.dataset.i); }); });
    pks.addEventListener('keydown', function (e) {
      var rtl = !EN;
      if (e.key === 'ArrowRight') { e.preventDefault(); kStep(rtl ? -1 : 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); kStep(rtl ? 1 : -1); }
      else if (e.key === ' ') { e.preventDefault(); kturn = !kturn; kPlace(); }
    });
    // drag or swipe sideways
    var kx0 = null, kDragged = false;
    pks.addEventListener('pointerdown', function (e) { if (e.target.closest('.pk-nav')) return; kx0 = e.clientX; kDragged = false; });
    addEventListener('pointerup', function (e) {
      if (kx0 === null) return;
      var dx = e.clientX - kx0; kx0 = null;
      if (Math.abs(dx) > 40) { kDragged = true; var s = dx < 0 ? 1 : -1; kStep(EN ? s : -s); setTimeout(function () { kDragged = false; }, 50); }
    });
    pks.addEventListener('dragstart', function (e) { e.preventDefault(); });
    kPlace();
    addEventListener('resize', kPlace);
    hooks.push(kPlace);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { kvis = es[0].isIntersecting; }, { threshold: 0.3 }).observe(pks);
    if (!reduced) setInterval(function () {
      if (kvis && !document.hidden && !kturn && !pks.matches(':hover') && !pks.contains(document.activeElement) && !$('pkturn').matches(':hover')) kGo(ki + 1);
    }, 4000);
  }

  /* ---------- postcards: the polaroids lean away from the pointer, each by its depth ---------- */
  var pols = $('pols');
  if (pols && !reduced && matchMedia('(pointer: fine)').matches) {
    var polEls = $$('.pol', pols), polRaf = 0, pmx = 0, pmy = 0;
    pols.addEventListener('pointermove', function (e) {
      var b = pols.getBoundingClientRect();
      pmx = (e.clientX - b.left) / b.width - 0.5; pmy = (e.clientY - b.top) / b.height - 0.5;
      if (!polRaf) polRaf = requestAnimationFrame(function () {
        polRaf = 0;
        polEls.forEach(function (p) { var k = +p.dataset.depth || 0.5; p.style.setProperty('--px', (-pmx * 26 * k).toFixed(1) + 'px'); p.style.setProperty('--py', (-pmy * 20 * k).toFixed(1) + 'px'); });
      });
    });
    pols.addEventListener('pointerleave', function () { polEls.forEach(function (p) { p.style.removeProperty('--px'); p.style.removeProperty('--py'); }); });
  }

  if (MG) bridge(); else if (EN) setLang();

  /* ---------- the shop's side: language from MG, bag state on the buttons, real links, the piece page ---------- */
  function bridge() {
    function pressed() {
      $$('[data-add]').forEach(function (b) {
        if (b.dataset.fmt === 'print') return;
        var k = b.dataset.add, id = k === 'calendar' ? (b.dataset.cal || '') : b.dataset.id;
        if (id) b.setAttribute('aria-pressed', MG.bag.has(k, id) ? 'true' : 'false');
      });
    }
    function links() {
      var ln = MG.cat.links || {};
      $$('[data-link]').forEach(function (a) {
        var k = a.dataset.link, v = String(ln[k] || '').trim();
        if (k === 'email') v = 'mailto:' + (v.replace(/^mailto:/, '') || 'info@massandgrass.com');
        else if (k === 'whatsapp' && v && !/^https?:/.test(v)) v = 'https://wa.me/' + v.replace(/\D/g, '');
        else if ((k === 'kofi' || k === 'donate') && !v) v = 'story.html#support';
        if (!v) { a.hidden = true; return; }
        a.href = v; a.hidden = false;
        if (/^https?:/.test(v)) { a.target = '_blank'; a.rel = 'noopener'; }
      });
    }
    function langBtn() {
      var b = $('lang'); if (!b) return;
      b.textContent = b.hasAttribute('data-full') ? (EN ? 'العربية' : 'English') : (EN ? 'ع' : 'EN');
    }
    /* the story the admin published (the Worker puts it in #mg-story) takes the place of the built-in chapters */
    var SB = null;
    function story() {
      var el = $('mg-story'), th = $$('.sty-thread'); if (!el || !th.length) return;
      if (!SB) { try { SB = JSON.parse(el.textContent); } catch (e) { return; } }
      if (!SB || !SB.steps || !SB.steps.length) return;
      var esc = MG.esc, P = function (o) { return o ? (EN ? o.en || o.ar : o.ar || o.en) || '' : ''; };
      var art = SB.steps.map(function (st) {
        var tx = P(st.text).split(/\n+/).filter(Boolean).map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('');
        var ph = (st.photos || []).map(function (f) { return '<img src="' + esc(f.src) + '" alt="' + esc(EN ? f.alt_en : f.alt_ar || f.alt_en) + '" loading="lazy">'; }).join('');
        return '<article class="sty-b in"><h2><i class="dot" aria-hidden="true"></i><span>' + esc(P(st.title)) + '</span></h2>' +
          (P(st.tag) ? '<p class="sty-tag">' + esc(P(st.tag)) + '</p>' : '') + tx + (ph ? '<div class="sty-ph">' + ph + '</div>' : '') + '</article>';
      });
      var half = Math.ceil(art.length / 2);
      th[0].innerHTML = art.slice(0, th.length > 1 ? half : art.length).join('');
      if (th[1]) th[1].innerHTML = art.slice(half).join('');
    }
    /* the book's pages: the ones the admin uploaded (MG.book.live) take the place of the placeholders on the wall */
    function bookWall() {
      var lv = MG.book && MG.book.live, wall = $('wall'); if (!lv || !lv.imgs || !lv.imgs.length || !wall) return;
      var esc = MG.esc, cv = document.querySelector('.cx-cover');
      if (cv) { cv.dataset.lb = lv.imgs[0]; var ci = cv.querySelector('img'); if (ci) ci.src = lv.imgs[0]; }
      wall.innerHTML = lv.imgs.map(function (src, i) {
        var n = pad(i + 1), r = ((i * 37) % 5 - 2) * 0.6;
        return '<figure class="wl in" style="--r:' + r.toFixed(1) + 'deg"><button class="wl-f" type="button" data-cap="' + n + '" data-lb="' + esc(src) + '"><img alt="" loading="lazy" src="' + esc(src) + '"></button>' +
          '<figcaption><span>' + n + '</span><span>' + (EN ? 'A preview page' : 'صفحة من المعاينة') + '</span></figcaption></figure>';
      }).join('');
    }
    /* paintings#hill (share pages and older links) opens that piece's own page */
    function toPiece() {
      var k = { paintings: 'painting', stickers: 'sticker', postcards: 'postcard' }[html.dataset.pg];
      var id = decodeURIComponent(location.hash.slice(1));
      if (k && id && MG.product(k, id)) location.replace(((window.MG_ROUTES && MG_ROUTES['piece.html']) || 'piece.html') + '?k=' + k + '&id=' + encodeURIComponent(id));
    }
    /* a piece the admin hid or removed leaves the static grids */
    function gone() {
      $$('[data-p]').forEach(function (el) { var kp = el.dataset.p.split(':'); el.hidden = !MG.product(kp[0], kp[1]); });
    }
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-add]'); if (!b || b.dataset.fmt === 'print' || b.dataset.add === 'calendar') return;
      var k = b.dataset.add, id = b.dataset.id;
      setTimeout(function () {
        if (!MG.bag.has(k, id)) return;
        /* loose stickers: four or more go in as one pack at the pack price, as on the old stickers page */
        if (k === 'sticker') {
          /* loose stickers and packs not yet full (under six) are regrouped together */
          var isLoose = function (x) { return x.kind === 'sticker' && !x.fmt && !MG.isFree('sticker', x.k); };
          var isOpen = function (x) { return x.kind === 'pack' && x.pack && x.pack.length < 6; };
          var loose = [];
          MG.bag.get().forEach(function (x) { if (isLoose(x)) loose.push(x.k); else if (isOpen(x)) loose = loose.concat(x.pack); });
          if (loose.length >= 4) {
            MG.bag.set(MG.bag.get().filter(function (x) { return !isLoose(x) && !isOpen(x); }));
            MG.bag.stickers(loose);
            MG.toast(EN ? 'Your stickers went in as one pack, ' + MG.fmt(MG.price('pack')) + '.' : 'دخلت ملصقاتكم السلة مجموعةً واحدة بسعر ' + MG.fmt(MG.price('pack')) + '.');
            return;
          }
        }
        MG.toast(EN ? 'It is in your bag.' : 'أُضيفت إلى السلة.');
      }, 0);
    });
    MG.page(function (why) {
      if (why === 'init' || why === 'lang') { EN = !MG.ar; langBtn(); hooks.forEach(function (f) { f(); }); }
      if (why === 'init') { links(); gone(); toPiece(); bookWall(); }
      if (why === 'init' || why === 'lang') story();
      if (why === 'init' || why === 'lang' || why === 'bag') piece();
      pressed();
    });

    /* piece.html?k=painting&id=hero: one page for every piece, drawn from the catalog (the same markup as the
       preview's piece pages) */
    function kd() { return {
      painting: ['اللوحات', 'Paintings', 'paintings.html', 'PT', 'لوحة مائية · ملف رقمي للطباعة', 'Watercolour · a digital file to print',
        'لوحة مائية رسمتها فرح الحلو في غزة، بملف عالي الدقة تطبعونه وتؤطّرونه.', 'A watercolour Farah Al-Helou painted in Gaza, as a high-resolution file to print and frame.',
        'PDF وPNG بدقة 300 dpi، للطباعة حتى A3', 'PDF and PNG at 300 dpi, to print up to A3'],
      postcard: ['البطاقات البريدية', 'Postcards', 'postcards.html', 'PC', 'بطاقة بريدية · ملف بوجهين', 'Postcard · a two-sided file',
        'لوحة من لوحات فرح على بطاقة بريدية، وعلى ظهرها كلمة منها وطابع وختم بريد.', 'One of Farah’s paintings as a postcard, with her note, a stamp and a postmark on the back.',
        'PDF بوجهين، 10 × 15 سم', 'Two-sided PDF, 10 × 15 cm'],
      sticker: ['الملصقات', 'Stickers', 'stickers.html', 'ST', 'ملصق · ملف رقمي جاهز للطباعة', 'Sticker · a digital file ready to print',
        'ملصق من رسوم فرح، بحافة بيضاء جاهزة للقص.', 'A sticker from Farah’s drawings, with a white edge ready to cut.',
        'PNG بخلفية شفافة وخط قص', 'Transparent PNG with a cut line']
    }; }
    function piece() {
      var box = $('piece'); if (!box) return;
      var KD = kd(), q = new URLSearchParams(location.search), k = KD[q.get('k')] ? q.get('k') : 'painting', id = q.get('id') || '';
      var K = KD[k], p = MG.product(k, id), esc = MG.esc, L2 = function (a, b) { return EN ? b : a; };
      if (!p) {
        box.innerHTML = '<div class="pc-wait"><p>' + L2('هذه القطعة ليست في المتجر الآن.', 'This piece is not in the shop now.') + '</p><a class="btn ink" href="' + K[2] + '">' + L2(K[0], K[1]) + '</a></div>';
        return;
      }
      var all = MG.products(k), i = all.indexOf(p), n = all.length;
      var prev = all[(i - 1 + n) % n], next = all[(i + 1) % n];
      var ttl = MG.title(p), pt = MG.printOf(k, id), ex = p.extra || {};
      document.title = ttl + ' | ' + L2(K[0], K[1]) + ' | Mass & Grass';
      var url = function (x) { return 'piece.html?k=' + k + '&id=' + encodeURIComponent(x.id); };
      var same = []; for (var j = 1; j <= Math.min(6, n - 1); j++) same.push(all[(i + j) % n]);
      var desc = EN ? (p.desc_en || K[7]) : (p.desc_ar || K[6]);
      var pr = MG.isFree(k, id) ? L2('مجانًا', 'Free') : MG.fmt(MG.price(k, id));
      box.innerHTML =
        '<div class="pc-main">' +
          '<figure class="pc-fig k-' + k + '"><img src="' + esc(MG.img(id, p)) + '" alt="' + esc(ttl) + '">' +
            (k === 'postcard' && ex.back ? '<img class="pc-back-img" src="' + esc(ex.back) + '" alt="" loading="lazy">' : '') + '</figure>' +
          '<div class="pc-body">' +
            '<nav class="pc-crumbs" aria-label="' + L2('المسار', 'Breadcrumb') + '"><a href="index.html">Mass &amp; Grass</a><span aria-hidden="true">/</span><a href="' + K[2] + '">' + L2(K[0], K[1]) + '</a></nav>' +
            '<span class="pc-code">' + K[3] + '-' + pad(i + 1) + '</span>' +
            '<h1 class="pc-h1">' + esc(ttl) + '</h1>' +
            (EN ? '' : '<p class="pc-en">' + esc(p.title_en) + '</p>') +
            '<p class="pc-kind">' + L2(K[4], K[5]) + '</p>' +
            '<p class="pc-desc">' + esc(desc) + '</p>' +
            '<dl class="pc-tbl">' +
              '<div><dt>' + L2('المجموعة', 'Collection') + '</dt><dd><a href="' + K[2] + '">' + L2(K[0], K[1]) + '</a></dd></div>' +
              '<div><dt>' + L2('الصيغة', 'Format') + '</dt><dd>' + L2(K[8], K[9]) + '</dd></div>' +
              '<div><dt>' + L2('السعر', 'Price') + '</dt><dd>' + esc(pr) + '</dd></div>' +
              (pt ? '<div><dt>' + L2('مطبوعة', 'Printed') + '</dt><dd>' + esc(MG.fmt(pt.price)) + '</dd></div>' : '') +
              '<div><dt>' + L2('صُنعت في', 'Made in') + '</dt><dd>' + L2('غزة، فلسطين', 'Gaza, Palestine') + '</dd></div>' +
            '</dl>' +
            '<div class="pc-buy-row">' + MG.addBtn(k, id, 'btn ink pc-buy') + (pt ? MG.printBtn(k, id, 'btn ghost pc-buy') : '') + '</div>' +
            '<p class="pc-note">' + L2('بعد الدفع تظهر روابط التحميل في الصفحة وتصل نسخة إلى بريدكم.', 'After you pay, the download links appear on the page and a copy reaches your e-mail.') + '</p>' +
            (n > 1 ? '<nav class="pc-step" aria-label="' + L2('التنقل', 'Previous and next') + '">' +
              '<a href="' + url(prev) + '"><small>' + L2('السابقة', 'Previous') + '</small><span>' + esc(MG.title(prev)) + '</span></a>' +
              '<a href="' + url(next) + '"><small>' + L2('التالية', 'Next') + '</small><span>' + esc(MG.title(next)) + '</span></a>' +
            '</nav>' : '') +
          '</div>' +
        '</div>' +
        (same.length ? '<section class="pc-more" aria-labelledby="pmh"><h2 class="pc-h2" id="pmh">' + L2('من المجموعة نفسها', 'From the same collection') + '</h2>' +
          '<div class="pm-grid">' + same.map(function (x) {
            return '<a href="' + url(x) + '" class="pm-i"><span class="pm-pic k-' + k + '"><img src="' + esc(MG.thumb(x.id, x)) + '" alt="" loading="lazy"></span><b>' + esc(MG.title(x)) + '</b></a>';
          }).join('') + '</div><a href="' + K[2] + '" class="pc-all">' + L2('تصفّحوا كل ' + K[0], 'See all ' + K[1].toLowerCase()) + '</a></section>' : '');
    }
  }
})();
