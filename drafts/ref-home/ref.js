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
  /* on the shop: the pages are built from the catalog as it was; here they follow the admin before anything moves. A piece taken
     away leaves, a new name or price replaces the old one, and a new piece joins the grid and the gallery of its own page. */
  if (MG && window.MG_DEFAULT) (function live() {
    var was = {}, pageKind = { paintings: 'painting', postcards: 'postcard', stickers: 'sticker' }[html.dataset.pg], main = document.querySelector('main');
    if (!main) return;
    MG_DEFAULT.products.forEach(function (p) { was[p.kind + ':' + p.id] = p; });
    var KEY = /[?&]k=(\w+)&id=([^&#]+)/;
    var ATTRS = ['data-ar', 'aria-label', 'data-label-ar', 'alt', 'href', 'data-id'];
    // every string of a cell, attributes included, goes through f
    function strings(el, f) {
      [el].concat($$('*', el)).forEach(function (x) {
        ATTRS.forEach(function (a) { var v = x.getAttribute(a); if (v) { var n = f(v, a); if (n !== v) x.setAttribute(a, n); } });
        [].forEach.call(x.childNodes, function (n) { if (n.nodeType === 3 && n.data.trim()) { var v = f(n.data, 'text'); if (v !== n.data) n.data = v; } });
      });
    }
    function rename(el, d, p) {
      strings(el, function (v, a) {
        if (a === 'href' || a === 'data-id') return v;
        [[d.title_ar, p.title_ar], [d.title_en, p.title_en]].forEach(function (t) {
          var from = a === 'data-ar' ? MG.esc(t[0]) : t[0], to = a === 'data-ar' ? MG.esc(t[1]) : t[1];
          if (from && from !== to) v = v.replace(from, function () { return to; });
        });
        return v;
      });
    }
    // the piece's own price, wherever a price is written on its cell
    function own(el, p) {
      $$('[data-price="' + p.kind + '"]', el).forEach(function (x) { x.dataset.pid = p.id; });
      $$('[data-ar*="data-price"]', el).forEach(function (x) {
        x.dataset.ar = x.dataset.ar.replace(/ data-pid="[^"]*"/g, '').replace(/data-price="(\w+)"/g, 'data-price="$1" data-pid="' + MG.esc(p.id) + '"');
      });
    }
    function cellOf(a) { return a.closest('.gc,.pk') || (a.parentNode.tagName === 'LI' ? a.parentNode : a); }
    $$('main a[href*="k="]').forEach(function (a) {
      var m = a.getAttribute('href').match(KEY); if (!m) return;
      var id = decodeURIComponent(m[2]), p = MG.product(m[1], id), d = was[m[1] + ':' + id], c = cellOf(a);
      if (!p) { c.parentNode.removeChild(c); return; }
      if (d && (d.title_en !== p.title_en || d.title_ar !== p.title_ar)) rename(c, d, p);
      own(c, p);
    });

    // the galleries keep a list beside their cards and small pictures: all three stay in step
    var G = { painting: ['pvdata', '.pv-card', '#pvst button'], postcard: ['pkdata', '.pk-ci', '.pk-th'] }[pageKind], L = G && J(G[0]);
    function holder(b) { return b.closest('li') || b; }
    function label(b, p) { b.setAttribute('aria-label', p.title_en); b.dataset.labelAr = p.title_ar; }
    if (L) {
      var th = $$(G[2]);
      L = L.filter(function (x, i) {
        var p = MG.product(pageKind, x.id), h = holder(th[i]);
        if (!p) { h.parentNode.removeChild(h); return false; }
        x.n = [p.title_ar, p.title_en]; label(th[i], p); return true;
      });
    }

    // new pieces: a copy of a cell that is already there, with the new piece in it
    function make(tpl, p) {
      var c = tpl.cloneNode(true), a = c.matches('a') ? c : c.querySelector('a[href]'), m = a && a.getAttribute('href').match(KEY);
      var o = m && MG.product(m[1], decodeURIComponent(m[2])); if (!o) return null;
      strings(c, function (v, at) { return at === 'href' ? v.replace(/&id=[^&#]+/, '&id=' + encodeURIComponent(p.id)) : at === 'data-id' ? p.id : v; });
      rename(c, o, p); own(c, p);
      var src = MG.img(p.id, p), back = p.extra && p.extra.back;
      $$('img', c).forEach(function (im) {
        var bk = im.closest('.pk-back');
        im.removeAttribute('srcset'); im.removeAttribute('sizes');
        if (bk) { if (back) im.src = back; else bk.parentNode.removeChild(bk); return; }
        im.src = src;
        if (c.matches('.pv-card')) { c.style.setProperty('--a', 1); im.onload = function () { c.style.setProperty('--a', im.naturalWidth / im.naturalHeight); }; }
        if (im.dataset.wall) { im.dataset.wall = im.dataset.desk = src + '|640|640'; im.width = im.height = 640; im.style.objectFit = 'contain'; }
      });
      $$('.pl', c).forEach(function (x) { x.className = 'pl pl-die'; x.style.setProperty('--cr', 0); x.style.setProperty('--cl', 0); });
      c.classList.remove('on', 'gc-x', 'far', 'up'); $$('.up', c).forEach(function (x) { x.classList.remove('up'); });
      return c;
    }
    if (pageKind) MG.products(pageKind).forEach(function (p) {
      if (was[pageKind + ':' + p.id]) return;
      var g = pageKind !== 'painting' && document.querySelector('.gc:not(.sv-c),.pk:not(.sv-c)'), c = g && make(g, p);
      if (c) g.parentNode.insertBefore(c, g);
      $$('.pv-dtrack').forEach(function (t) {
        var f = t.children[0], n = f && make(f, p); if (!n) return;
        var n2 = n.cloneNode(true); n2.setAttribute('aria-hidden', 'true'); n2.tabIndex = -1;
        t.insertBefore(n2, t.children[t.children.length / 2]); t.insertBefore(n, f);
      });
      var li = document.querySelector('.ab-idx li'), x = li && make(li, p); if (x) li.parentNode.insertBefore(x, li);
      if (L && L.length && (pageKind !== 'postcard' || (p.extra && p.extra.back))) {
        var cs = $$(G[1]), last = cs[cs.length - 1], hs = $$(G[2]), h = holder(hs[hs.length - 1]), h2 = h.cloneNode(true), b = h2.matches('button') ? h2 : h2.querySelector('button');
        var col = last.closest('.hw-col'), one = make(last, p);
        if (col) { var c2 = col.cloneNode(false); c2.appendChild(one); col.parentNode.insertBefore(c2, col.nextSibling); }
        else last.parentNode.insertBefore(one, last.nextSibling);
        label(b, p); b.querySelector('img').src = MG.img(p.id, p); h.parentNode.insertBefore(h2, h.nextSibling);
        L.push({ id: p.id, n: [p.title_ar, p.title_en] });
      }
    });
    if (L) {
      var el = $(G[0]);
      if (el.dataset.json) el.dataset.json = JSON.stringify(L); else el.textContent = JSON.stringify(L);
      $$(G[1]).forEach(function (x, i) { x.dataset.i = i; x.classList.toggle('on', !i); });
      $$(G[2]).forEach(function (x, i) { x.dataset.i = i; });
      if (pageKind === 'postcard') { var at = document.querySelector('#pkno'); if (at) at.parentNode.lastChild.data = ' / ' + L.length; }
    }

    // the figures: "21 paintings"
    var W = { painting: 'لوح|paint|watercol', postcard: 'بطاق|card|postcard|لوحة على بطاقات|paintings as postcards', sticker: 'ملصق|sticker' };
    Object.keys(W).forEach(function (k) {
      if (pageKind && k !== pageKind) return;
      var a = MG_DEFAULT.products.filter(function (p) { return p.kind === k; }).length, b = MG.products(k).length; if (a === b) return;
      var re = new RegExp('(^|[^\\d×])' + a + '(?= (?:' + W[k] + '))|(: )' + a + '$', 'g');
      strings(main, function (v, at) { return at === 'text' || at === 'data-ar' ? v.replace(re, function (m, x, y) { return (x || y || '') + b; }) : v; });
    });
  })();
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
    if (!MG) lines.forEach(function (l) { l.textContent = txt; });
    html.classList.toggle('y27', END <= Date.now());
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

  /* ---------- a piece's page: the small pictures change the large one ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-pv]'); if (!b) return;
    var gal = b.closest('.pc-gal'), n = +b.dataset.pv;
    $$('.pc-v', gal).forEach(function (v, i) { v.classList.toggle('on', i === n); });
    $$('[data-pv]', gal).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
  });
  /* the story's drifting rows rest while they are off screen */
  var spS = document.querySelector('.sp');
  if (spS && 'IntersectionObserver' in window) new IntersectionObserver(function (es) { spS.classList.toggle('off', !es[es.length - 1].isIntersecting); }).observe(spS);

  /* ---------- the story: the photograph becomes the painting (the range input is the hand: mouse, finger, arrow keys) ---------- */
  var sk = $('seen');
  if (sk) {
    var skF = $$('.sk-f', sk), skT = $$('.sk-ths button', sk), skN = $$('.sk-n b', sk), skI = 0, skOn = false, skHeld = false, skRaf = 0, skTimer = 0;
    // the wet edge wobbles, so both ends go a little past the picture
    var skSet = function (f, v) { f.querySelector('.sk-pic').style.setProperty('--e', (v * 1.16 - 8).toFixed(2)); f.querySelector('input').value = v; };
    var skRun = function (from, to, ms, then) {
      cancelAnimationFrame(skRaf); var f = skF[skI], t0 = 0;
      var step = function (t) { t0 = t0 || t; var k = Math.min(1, (t - t0) / ms), q = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; skSet(f, from + (to - from) * q); if (k < 1) skRaf = requestAnimationFrame(step); else if (then) then(); };
      skRaf = requestAnimationFrame(step);
    };
    // by itself: the paint runs over the photograph, rests, then the next place
    var skPlay = function () {
      clearTimeout(skTimer); cancelAnimationFrame(skRaf);
      if (reduced) { skSet(skF[skI], 50); return; }
      if (!skOn || skHeld) return;
      skSet(skF[skI], 0);
      skTimer = setTimeout(function () { skRun(0, 100, 3200, function () { skTimer = setTimeout(function () { if (skOn && !skHeld) skShow(skI + 1); }, 1700); }); }, 1100);
    };
    var skShow = function (i) {
      skI = (i + skF.length) % skF.length;
      [skF, skN].forEach(function (l) { l.forEach(function (x, k) { x.classList.toggle('on', k === skI); }); });
      skF.forEach(function (x, k) { x.querySelector('input').tabIndex = k === skI ? 0 : -1; });
      skT.forEach(function (x, k) { if (k === skI) x.setAttribute('aria-current', 'true'); else x.removeAttribute('aria-current'); });
      var go = sk.querySelector('.sk-go'); go.setAttribute('href', skF[skI].dataset.url);
      if (MG && MG.cleanLinks) MG.cleanLinks(go.parentNode);
      if (skHeld) { clearTimeout(skTimer); if (reduced) skSet(skF[skI], 50); else skRun(0, 50, 1100); } else skPlay();
    };
    var skHold = function () { skHeld = true; clearTimeout(skTimer); cancelAnimationFrame(skRaf); };
    skF.forEach(function (f) {
      var inp = f.querySelector('input'), pic = f.querySelector('.sk-pic');
      inp.addEventListener('input', function () { skHold(); skSet(f, +inp.value); });
      pic.addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse') return; var r = pic.getBoundingClientRect(); skHold(); skSet(f, Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100))); });
    });
    skT.forEach(function (b, i) { b.addEventListener('click', function () { skHeld = true; skShow(i); }); });
    skSet(skF[0], reduced ? 50 : 0);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { var v = es[es.length - 1].isIntersecting; if (v !== skOn) { skOn = v; if (v) skPlay(); else { clearTimeout(skTimer); cancelAnimationFrame(skRaf); } } }, { threshold: 0.35 }).observe(sk.querySelector('.sk-st'));
  }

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

  /* ---------- the wheel glides: a mouse wheel sets where the page should be and the page eases there. A trackpad (small
     steps, smooth already), keys, touch, the scrollbar and anything that scrolls on its own keep their native way. ---------- */
  (function () {
    if (reduced || !matchMedia('(pointer:fine)').matches) return;
    var aim = 0, pos = 0, run = false, last = 0;
    var inner = function (el, dy) {
      for (; el && el !== document.body && el.nodeType === 1; el = el.parentElement) {
        if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY) &&
          (dy < 0 ? el.scrollTop > 0 : el.scrollTop + el.clientHeight < el.scrollHeight - 1)) return true;
      }
      return false;
    };
    var step = function (now) {
      if (!run) return;
      if (Math.abs(scrollY - pos) > 3) { run = false; return; }        // something else moved the page: let it
      var dt = Math.min(50, now - last); last = now;
      pos += (aim - pos) * (1 - Math.exp(-dt / 115)); if (Math.abs(aim - pos) < .4) { pos = aim; run = false; }
      scrollTo({ top: pos, behavior: 'instant' });
      if (run) requestAnimationFrame(step);
    };
    addEventListener('wheel', function (e) {
      var d = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1), lb = $('lb');
      if (e.ctrlKey || e.shiftKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (Math.abs(d) < 50) { run = false; return; }
      if ((lb && !lb.hidden) || document.body.style.overflow === 'hidden' || document.querySelector('dialog[open]') || inner(e.target, d)) return;
      e.preventDefault();
      if (!run) aim = pos = scrollY;
      aim = Math.max(0, Math.min(html.scrollHeight - innerHeight, aim + d));
      if (!run) { run = true; last = performance.now(); requestAnimationFrame(step); }
    }, { passive: false });
    ['keydown', 'pointerdown'].forEach(function (t) { addEventListener(t, function () { run = false; }, { passive: true }); });
  })();

  /* ---------- calendars (round 3): the ring of bottles, and three calendars whose front page comes off ---------- */
  var cal = $('caldata') ? J('caldata') : null;
  if (cal) {
    var hdEl = document.querySelector('header'), setHH = function () {
      var h = hdEl && /sticky|fixed/.test(getComputedStyle(hdEl).position) ? hdEl.offsetHeight : 0;
      document.documentElement.style.setProperty('--hh', h + 'px');
      var above = $('xtop') ? $('xtop').getBoundingClientRect().top + scrollY - h : 0;   // the strip over the header, on the first screen
      document.documentElement.style.setProperty('--an', Math.max(0, above) + 'px');
    };
    setHH(); addEventListener('resize', setHH);
    var nm = function (d) { return EN ? d.n[1] : d.n[0]; }, qt = function (d) { return EN ? d.q[1] : d.q[0]; };
    var CY = {};

    /* the bottles stand on a circle at equal steps and stay upright; the scroll rolls them round. Under the pointer
       (or a tap, or the keyboard) a bottle hangs its paper tag by a string tied round its neck. */
    (function () {
      var sec = $('xtop'), box = $('rg'), ul = $('rglist'), tag = $('rgtag'), cord = box.querySelector('.rg-cord'), pt = cord.querySelectorAll('path');
      var li = $$('.rg-b', ul), N = li.length, W, H, bh, rx, ry, tab, open = -1, turn = 0, idle = 0, last = 0, seen = true, P = [];
      // where each neck is on its painting: x, y, half its width (parts of the picture)
      var NECK = [[.52, .13, .14], [.49, .33, .14], [.5, .2, .15], [.53, .1, .14], [.5, .12, .13], [.62, .1, .11], [.53, .1, .12], [.52, .25, .1], [.45, .2, .13], [.52, .24, .2], [.47, .17, .13], [.5, .12, .14]];
      var size = function () {
        W = box.clientWidth; H = box.clientHeight;
        var D = Math.min(W, H); bh = D * .222;
        rx = ry = D / 2 - bh * .5 - D * .018;      // a true circle
        box.style.setProperty('--bh', bh.toFixed(1) + 'px');
        tab = [0]; var px = rx, py = 0, L = 0;
        for (var k = 1; k <= 360; k++) { var a = k * Math.PI / 180, x = Math.cos(a) * rx, y = Math.sin(a) * ry; L += Math.hypot(x - px, y - py); tab.push(L); px = x; py = y; }
      };
      var at = function (f) {            // a part of the way round (0..1) -> the angle there
        f = (f % 1 + 1) % 1; var t = f * tab[360], a = 0, b = 360;
        while (b - a > 1) { var m = (a + b) >> 1; if (tab[m] <= t) a = m; else b = m; }
        return (a + (t - tab[a]) / (tab[b] - tab[a] || 1)) * Math.PI / 180;
      };
      var hang = function () {
        var o = P[open], im = li[open].querySelector('img'), s = 1.14, bw = im.offsetWidth * s, hh = im.offsetHeight * s, tw = tag.offsetWidth, th = tag.offsetHeight;
        // from the bottle towards the middle, just far enough to leave the bottle free
        var vx = W / 2 - o.x, vy = H / 2 - o.y, d = Math.hypot(vx, vy) || 1; vx /= d; vy /= d;
        var gap = W < 480 ? 12 : 30, k = Math.min((bw / 2 + tw / 2 + gap) / Math.max(.001, Math.abs(vx)), (hh / 2 + th / 2 + gap * .7) / Math.max(.001, Math.abs(vy)));
        var cx = o.x + vx * k, cy = o.y + vy * k;
        cx = Math.max(tw / 2 + 10, Math.min(W - tw / 2 - 10, cx)); cy = Math.max(th / 2 + 8, Math.min(H - th / 2 - 8, cy));
        var left = cx < o.x, tx = cx - tw / 2, ty = cy - th / 2;
        tag.classList.toggle('pr', left);
        tag.style.setProperty('--tilt', (left ? 3 : -3) + 'deg'); tag.style.setProperty('--ox', left ? 'calc(100% - 17px)' : '17px');
        tag.style.translate = tx.toFixed(1) + 'px ' + ty.toFixed(1) + 'px';
        var n = NECK[open], nx = o.x + (n[0] - .5) * bw, ny = o.y + (n[1] - .5) * hh, hw = n[2] * bw, sd = left ? -1 : 1, kx = nx + sd * hw, ky = ny + 1;
        var ex = left ? tx + tw - 17 : tx + 17, ey = ty + th / 2, dx = ex - kx, f = function (v) { return v.toFixed(1); };
        pt[0].setAttribute('d', 'M' + f(nx - hw) + ' ' + f(ny - 1) + 'Q' + f(nx) + ' ' + f(ny + 5) + ' ' + f(nx + hw) + ' ' + f(ny - 1));
        pt[1].setAttribute('d', 'M' + f(kx) + ' ' + f(ky - 3) + 'q' + sd * 6 + ' 1 ' + sd * 3 + ' 7M' + f(kx) + ' ' + f(ky) + 'q' + sd * 8 + ' 4 ' + sd * 9 + ' 11');
        pt[2].setAttribute('d', 'M' + f(kx) + ' ' + f(ky) + 'C' + f(kx + sd * 22) + ' ' + f(ky + 26 + Math.max(0, ey - ky) * .3) + ' ' + f(ex - sd * 34) + ' ' + f(ey + 14) + ' ' + f(ex) + ' ' + f(ey));
      };
      var show = function (i) {
        if (i === open) return;
        if (open >= 0) li[open].classList.remove('on');
        open = i; var on = i >= 0;
        sec.classList.toggle('has-tag', on); tag.classList.toggle('on', on); cord.classList.toggle('on', on);
        if (!on) return;
        li[i].classList.add('on'); tag.querySelector('b').textContent = nm(cal.desk[i]); tag.querySelector('span').textContent = qt(cal.desk[i]);
        if (reduced) hang();
      };
      var draw = function (now) {
        var dt = Math.min(60, now - (last || now)); last = now;
        // the page moves and the ring rolls with it: so many pixels of scroll, so many pixels along the circle, a little eased
        var to = scrollY / (6.2832 * rx) * .8;
        if (open < 0) idle += dt * .000006;
        turn += (to - turn) * (reduced ? 1 : 1 - Math.exp(-dt * .008));
        var dir = EN ? 1 : -1;
        li.forEach(function (el, i) {
          var a = at((i / N + turn + idle) * dir - .25), t = now / 1000 + i * 1.7;
          var x = W / 2 + Math.cos(a) * rx, y = H / 2 + Math.sin(a) * ry, still = reduced || i === open;
          if (!still) y += Math.sin(t * 1.1) * 4;
          P[i] = { x: x, y: y };
          el.style.zIndex = i === open ? 3 : 1;
          el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) rotate(' + (still ? 0 : Math.sin(t * .6) * 2.5).toFixed(2) + 'deg)';
        });
        if (open >= 0) hang();
        if (seen && !reduced) requestAnimationFrame(draw); else last = 0;
      };
      size(); draw(performance.now());
      addEventListener('resize', function () { size(); if (reduced) draw(performance.now()); });
      li.forEach(function (el, i) { el.style.setProperty('--d', i * .06 + 's'); });
      requestAnimationFrame(function () { ul.classList.add('in'); }); setTimeout(function () { ul.classList.add('done'); }, 1700);
      new IntersectionObserver(function (e) { var v = e[0].isIntersecting; if (v && !seen) { seen = true; requestAnimationFrame(draw); } seen = v; if (!v) show(-1); }).observe(sec);
      // only a hand that moves asks for a tag: bottles passing under a resting pointer while the page scrolls do not
      var rolled = 0; addEventListener('scroll', function () { rolled = performance.now(); }, { passive: true });
      ul.addEventListener('pointermove', function (e) { var b = e.target.closest('button'); if (b && e.pointerType === 'mouse' && performance.now() - rolled > 160) show(+b.dataset.i); });
      ul.addEventListener('pointerout', function (e) { if (e.pointerType === 'mouse' && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('.rg-b'))) show(-1); });
      ul.addEventListener('focusin', function (e) { var b = e.target.closest('button'); if (b && b.matches(':focus-visible')) show(+b.dataset.i); });
      ul.addEventListener('focusout', function () { show(-1); });
      var pen = 'mouse'; ul.addEventListener('pointerdown', function (e) { pen = e.pointerType; });
      // a press with a mouse (or Enter) goes down to that month on the calendar; a tap shows or hides the tag
      ul.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return; var i = +b.dataset.i;
        if (pen !== 'mouse' && e.detail) { show(open === i ? -1 : i); return; }
        $('bottles').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); setTimeout(function () { CY.desk.go(i); }, reduced ? 0 : 900);
      });
      document.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse' && !e.target.closest('.rg-b')) show(-1); });
      var sy = 0; addEventListener('scroll', function () { if (open < 0) { sy = scrollY; return; } if (Math.abs(scrollY - sy) > 40) { sy = scrollY; show(-1); } }, { passive: true });
      addEventListener('keydown', function (e) { if (e.key === 'Escape') show(-1); });
      hooks.push(function () { show(-1); if (reduced) draw(performance.now()); });
    })();

    /* one calendar. The picture under is the photograph of the month to come; over it a sheet of paper (a bent mesh in WebGL)
       carries the page cut from the photograph of this month, so at rest nothing shows. On the desk calendar the corner is
       pulled, the page tears along the rings and falls; the cards of the other two are drawn up out of their stands. */
    var QUAD = { cdp: [386, 229, 793, 199, 902, 851, 498, 919], pdc: [221, 133, 747, 133, 890, 965, 384, 1012], gzc: [222, 127, 712, 128, 848, 840, 355, 849] };
    var VS = '#version 300 es\nprecision highp float;layout(location=0) in vec2 a;uniform vec2 q[4];uniform vec2 res,off,img;uniform float s,p,sh,tear;uniform vec2 jit;out vec2 uv,st;out vec3 w;out float fr;' +
      'float S(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}' +
      'void main(){vec2 b=mix(mix(q[0],q[1],a.x),mix(q[3],q[2],a.x),a.y);uv=b/img;st=a;vec3 P=vec3(b,0.);float W=q[1].x-q[0].x,H=q[3].y-q[0].y;vec2 c=(q[0]+q[2])*.5;' +
      'if(tear>.5){float lift=S(0.,.34,p),fall=clamp((p-.44)/.56,0.,1.);fr=1.25-1.7*S(.2,.52,p);' +
      // the corner under the hand curls towards the eye, round a slanted roll
      'vec2 d=normalize(vec2(.62,.78));float far=dot(q[2]-q[0],d),e=dot(b-q[0],d),s0=far-lift*W*1.15*(1.-.35*fall);float R=W*mix(.34,.75,S(0.,.6,fall)),t=e-s0;' +
      'if(t>0.){float m=mix(1.25,.7,fall),g=min(t/R,m),r=t-g*R;float al=R*sin(g)+r*cos(g);P.xy+=d*(al-t);P.z=R*(1.-cos(g))+r*sin(g);}' +
      // the part already torn sinks and swings on what still holds
      'float loose=S(0.,.45,(a.x-fr)+a.y*.75*S(.22,.5,p));float an=.13*S(.24,.6,p)*loose+.22*fall*fall;vec2 pv=mix(mix(q[0],q[1],clamp(fr,0.,1.)),(q[0]+q[1])*.5,fall);vec2 o=P.xy-pv;P.xy=pv+vec2(o.x*cos(an)-o.y*sin(an),o.x*sin(an)+o.y*cos(an));' +
      'P.z+=loose*(1.-a.y)*W*.10*S(.24,.5,p);' +
      // and then it falls, the air under it
      'float tl=fall*.95;float yy=P.y-c.y;P.y=c.y+yy*cos(tl)+P.z*sin(tl)*.35;P.z=P.z*cos(tl)-yy*sin(tl)*.55+sin(a.x*3.1+fall*7.)*26.*fall;P.y+=1650.*fall*fall+60.*fall;P.x+=sin(fall*4.)*-46.;P.z+=230.*fall;}' +
      'else{fr=2.;float g=p*p*(1.6-.6*p);vec2 up=normalize((q[0]+q[1])*.5-(q[3]+q[2])*.5);P.xy+=up*g*1500.;float bend=S(0.,.4,p)*(1.-.4*p);P.z=bend*(26.*sin(a.y*3.1416)+190.*p);' +
      'float an=.10*S(.1,.9,p);vec2 o=P.xy-c;P.xy=c+vec2(o.x*cos(an)-o.y*sin(an),o.x*sin(an)+o.y*cos(an));}' +
      'w=P;if(sh>.5){float z=max(P.z,0.);P.xy+=vec2(.30,.42)*z+jit*(3.+z*.16);P.z=0.;}' +
      'float k=2600./(2600.-P.z);vec2 v=img*.5;vec2 o=(v+(P.xy-v)*k)*s+off;gl_Position=vec4(o.x/res.x*2.-1.,1.-o.y/res.y*2.,-P.z/3000.,1.);}';
    var FS = '#version 300 es\nprecision highp float;in vec2 uv,st;in vec3 w;in float fr;uniform sampler2D tx;uniform float sh,tear,p;out vec4 o;' +
      'float h(float x){return fract(sin(x*127.1)*43758.5);}float n(float x){float i=floor(x),f=fract(x);return mix(h(i),h(i+1.),f*f*(3.-2.*f));}' +
      'void main(){float ed=.05+.006*(n(st.x*34.)-.5)+.003*(n(st.x*160.)-.5),torn=step(fr,st.x),d=st.y-ed;' +
      'if(tear>.5&&torn>.5&&d<0.)discard;if(sh>.5){o=vec4(0.,0.,0.,sh-1.);return;}' +
      'vec4 c=texture(tx,uv);vec3 N=normalize(cross(dFdx(w),dFdy(w)));bool back=N.z>0.;if(!back)N=-N;' +
      'vec3 L=normalize(vec3(-.5,-.55,.95));float lit=dot(N,L)/L.z;' +
      'if(!gl_FrontFacing){vec3 pp=vec3(.955,.94,.91);c=vec4(mix(pp,c.rgb*pp,.10),1.);lit=mix(1.,lit,.7)*.93;}' +
      'lit=mix(1.,lit,.62);c.rgb*=clamp(lit,.5,1.035);if(tear>.5&&torn>.5&&d<.0035)c.rgb=mix(vec3(.98,.97,.94),c.rgb,.25);o=c;}';
    var makeCal = function (stage) {
      var key = stage.dataset.cy, pre = stage.dataset.pre, list = cal[key], base = stage.querySelector('.cy-base'), cv = stage.querySelector('.cy-gl');
      var desk = pre === 'cdp', IW = 1100, IH = 1187, sec = stage.closest('section'), pgs = $$('.cy-pg', sec);
      var cur = 0, busy = false, want = null, vis = false, held = 0, G = null, imgs = {};
      var load = function (i) {
        i = (i + 12) % 12;
        return imgs[i] || (imgs[i] = new Promise(function (ok, no) { var m = new Image(); m.onload = function () { ok(m); }; m.onerror = function () { delete imgs[i]; no(); }; m.src = 'assets/' + pre + '-' + pad(i + 1) + '.webp'; }));
      };
      var gl0 = function () {
        if (G !== null) return G;
        var g = !reduced && cv.getContext('webgl2', { antialias: true, premultipliedAlpha: true, alpha: true });
        if (!g) return (G = false);
        var pr = g.createProgram(), ok = [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]].every(function (x) {
          var s = g.createShader(x[0]); g.shaderSource(s, x[1]); g.compileShader(s); g.attachShader(pr, s);
          return g.getShaderParameter(s, g.COMPILE_STATUS) || (console.warn(g.getShaderInfoLog(s)), false);
        });
        g.linkProgram(pr); if (!ok || !g.getProgramParameter(pr, g.LINK_STATUS)) return (G = false);
        g.useProgram(pr);
        var nx = 60, ny = 80, v = [], ix = [], x, y;
        for (y = 0; y <= ny; y++) for (x = 0; x <= nx; x++) v.push(x / nx, y / ny);
        for (y = 0; y < ny; y++) for (x = 0; x < nx; x++) { var a = y * (nx + 1) + x; ix.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); }
        g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array(v), g.STATIC_DRAW);
        g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), g.STATIC_DRAW);
        g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
        var U = {}; ['q', 'res', 'off', 'img', 's', 'p', 'sh', 'tear', 'jit'].forEach(function (k) { U[k] = g.getUniformLocation(pr, k); });
        g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        [[g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]].forEach(function (x) { g.texParameteri(g.TEXTURE_2D, x[0], x[1]); });
        g.uniform2fv(U.q, QUAD[pre]); g.uniform2f(U.img, IW, IH); g.uniform1f(U.tear, desk ? 1 : 0);
        g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.frontFace(g.CCW);
        cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); G = false; cv.style.visibility = 'hidden'; });
        return (G = { g: g, U: U, n: ix.length });
      };
      var skin = function (m) { var g = G.g; g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, m); g.generateMipmap(g.TEXTURE_2D); };
      var paint = function (p) {
        var g = G.g, U = G.U, W = stage.clientWidth, H = stage.clientHeight, r = Math.min(2, devicePixelRatio || 1);
        if (cv.width !== Math.round(W * r) || cv.height !== Math.round(H * r)) { cv.width = Math.round(W * r); cv.height = Math.round(H * r); }
        var s = Math.min(W / IW, H / IH) * 1.12;
        g.viewport(0, 0, cv.width, cv.height); g.uniform2f(U.res, W, H); g.uniform1f(U.s, s); g.uniform2f(U.off, (W - IW * s) / 2, (H - IH * s) / 2); g.uniform1f(U.p, p);
        g.clearColor(0, 0, 0, 0); g.depthMask(true); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
        g.disable(g.DEPTH_TEST);
        if (p > .002) for (var k = 0; k < 16; k++) {     // a soft shadow: the sheet laid flat sixteen times, a little apart
          var a = k * 2.4, q = Math.sqrt((k + .5) / 16); g.uniform1f(U.sh, 1.026); g.uniform2f(U.jit, Math.cos(a) * q, Math.sin(a) * q); g.drawElements(g.TRIANGLES, G.n, g.UNSIGNED_SHORT, 0);
        }
        g.enable(g.DEPTH_TEST); g.uniform1f(U.sh, 0); g.drawElements(g.TRIANGLES, G.n, g.UNSIGNED_SHORT, 0);
      };
      var tell = function (i) {
        var d = list[i]; sec.querySelector('.cy-n').textContent = nm(d); sec.querySelector('.cy-q').textContent = qt(d); stage.querySelector('.cy-at b').textContent = pad(i + 1);
        pgs.forEach(function (b, j) { b.classList.toggle('is-on', j === i); });
      };
      var S = { p: 0, raf: 0, to: null };            // the sheet in the air: how far it is, and the month under it
      var done = function (i) {
        cur = i; busy = false; S.p = 0; S.to = null; cv.style.visibility = 'hidden'; stage.dataset.p = ''; tell(cur); load(cur + 1);
        if (want !== null) { var w2 = want; want = null; go(w2); }
      };
      var ready = function (sheet, under) {           // the picture of `under` goes below, the page of `sheet` lies over it
        return Promise.all([load(sheet), load(under)]).then(function (m) {
          skin(m[0]); paint(S.p); cv.style.visibility = 'visible'; base.src = m[1].src;
          return base.decode ? base.decode().catch(function () {}) : null;
        });
      };
      var run = function (a, b, ms, end) {
        var t0 = performance.now();
        var f = function (t) {
          var k = Math.min(1, (t - t0) / ms); S.p = a + (b - a) * k; paint(S.p); stage.dataset.p = S.p.toFixed(3);
          if (k < 1) S.raf = requestAnimationFrame(f); else end();
        };
        S.raf = requestAnimationFrame(f);
      };
      var MS = desk ? 1750 : 1000;
      var go = function (i) {
        i = (i + 12) % 12; held = Date.now();
        if (busy) { want = i; return; }
        if (i === cur) return;
        if (!gl0()) { load(i).then(function (m) { base.src = m.src; done(i); }); busy = true; return; }
        busy = true; S.to = i; var fwd = (i - cur + 12) % 12 <= 6;
        S.p = fwd ? 0 : 1;
        // forward: this month's page comes off the next; back: the earlier page returns to its place
        (fwd ? ready(cur, i) : ready(i, cur)).then(function () { tell(i); run(fwd ? 0 : 1, fwd ? 1 : 0, fwd ? MS : MS * .8, function () {
          if (fwd) { done(i); return; }
          load(i).then(function (m) { base.src = m.src; return base.decode ? base.decode().catch(function () {}) : null; }).then(function () { done(i); });
        }); }).catch(function () { G = false; busy = false; S.to = null; cv.style.visibility = 'hidden'; go(i); });   // no texture from here: a plain swap
      };
      stage.addEventListener('click', function (e) { var b = e.target.closest('[data-d]'); if (b) go((want !== null ? want : S.to !== null ? S.to : cur) + (+b.dataset.d)); });   // counted from the month on its way, if one is
      stage.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; e.preventDefault(); go(cur + ((e.key === 'ArrowLeft') === !EN ? 1 : -1));
      });
      // the page follows the hand: pull it (down with a mouse, sideways with a finger) and it comes off, let go early and it lies back
      var dg = null;
      stage.addEventListener('pointerdown', function (e) {
        if (busy || e.button || e.target.closest('.cy-ctl') || !gl0()) return;
        dg = { x: e.clientX, y: e.clientY, on: false, id: e.pointerId, m: e.pointerType === 'mouse', p: 0 };
      });
      stage.addEventListener('pointermove', function (e) {
        if (!dg || e.pointerId !== dg.id) return;
        var dx = Math.abs(e.clientX - dg.x), dy = dg.m ? Math.abs(e.clientY - dg.y) : 0, d = Math.max(dx, dy);
        if (!dg.on) {
          if (d < 6) return;
          dg.on = true; busy = true; held = Date.now(); S.p = 0; stage.setPointerCapture(e.pointerId);
          var g = dg; ready(cur, (cur + 1) % 12).then(function () { g.ok = true; paint(g.p); }, function () { G = false; dg = null; busy = false; cv.style.visibility = 'hidden'; go(cur + 1); });
        }
        dg.p = Math.min(desk ? .44 : .5, d / stage.clientHeight * .8);
        if (dg.ok) { S.p = dg.p; paint(dg.p); stage.dataset.p = dg.p.toFixed(3); }
      });
      var drop = function (e) {
        if (!dg || e.pointerId !== dg.id) return; var g = dg; dg = null; if (!g.on) return;
        held = Date.now();
        var end = function () {
          if (e.type === 'pointerup' && g.p > .2) { S.to = (cur + 1) % 12; tell((cur + 1) % 12); run(g.p, 1, MS * (1 - g.p), function () { done((cur + 1) % 12); }); }
          else run(g.p, 0, 260, function () { load(cur).then(function (m) { base.src = m.src; return base.decode ? base.decode().catch(function () {}) : null; }).then(function () { done(cur); }); });
        };
        if (g.ok) end(); else ready(cur, (cur + 1) % 12).then(end);
      };
      stage.addEventListener('pointerup', drop); stage.addEventListener('pointercancel', drop);
      pgs.forEach(function (b, i) { b.addEventListener('click', function () { go(i); }); });
      new IntersectionObserver(function (e) { var v = e[0].isIntersecting; if (v && !vis) held = Math.max(held, Date.now() - 1800); vis = v; if (vis) { load(cur); load(cur + 1); } }, { threshold: .45 }).observe(stage);
      if (!reduced) setInterval(function () {
        if (vis && !document.hidden && !busy && !dg && !stage.matches(':hover') && !stage.matches(':focus-visible') && Date.now() - held > 3400) go(cur + 1);
      }, 400);
      hooks.push(function () { tell(cur); });
      return (CY[key] = { go: go, at: function () { return cur; } });
    };
    $$('.cy-stage').forEach(makeCal);
  }


  /* ---------- paintings: the row of framed paintings (go along it: drag, swipe, arrows, keys, small pictures; the one in front faces you) ---------- */
  var pvs = $('pvs');
  if (pvs) {
    var PV = J('pvdata'), PN = PV.length, pi = 0, pvFirst = true, pt = $('pvt');
    $$('.hw-col', pt).forEach(function (c) { if (!c.querySelector('.pv-card')) c.parentNode.removeChild(c); });
    var pcards = $$('.pv-card', pt), pcols = pcards.map(function (c) { return c.closest('.hw-col'); }), pstrip = $('pvst'), pthumbs = $$('button', pstrip);
    var replay = function (el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
    // how far to scroll to stand in front of a painting
    var mid = function (i) { var c = pcols[i], x = c.offsetLeft + c.offsetWidth / 2; return rtl() ? x - (pt.scrollWidth - pt.clientWidth / 2) : x - pt.clientWidth / 2; };
    var pmax = function () { return pt.scrollWidth - pt.clientWidth; }, rtl = function () { return getComputedStyle(pt).direction === 'rtl'; };
    var clampS = function (x) { return rtl() ? Math.max(-pmax(), Math.min(0, x)) : Math.max(0, Math.min(pmax(), x)); };
    var pvPlace = function (quiet) {
      pcards.forEach(function (c, i) { c.classList.toggle('on', i === pi); c.tabIndex = i === pi ? 0 : -1; });
      pthumbs.forEach(function (b, j) { b.classList.toggle('on', j === pi); b.setAttribute('aria-current', j === pi ? 'true' : 'false'); });
      var p = PV[pi];
      $('pvno').textContent = pad(pi + 1) + ' / ' + pad(PN);
      $('pvn').textContent = EN ? p.n[1] : p.n[0];
      $('pvbar').style.width = ((pi + 1) / PN * 100) + '%';
      $('pvsee').setAttribute('href', pcards[pi].getAttribute('href'));
      var add = $('pvadd');
      if (MG) { add.dataset.add = 'painting'; add.dataset.id = p.id; $$('[data-price]', add).forEach(function (x) { x.dataset.pid = p.id; x.textContent = MG.fmt(MG.price('painting', p.id)); }); if (MG.bag) add.setAttribute('aria-pressed', MG.bag.has('painting', p.id) ? 'true' : 'false'); }
      else add.dataset.add = 'painting:' + p.id;
      if (!quiet) replay($('pvc'), 'in');
      var t = pthumbs[pi];
      if (t && pstrip.scrollWidth > pstrip.clientWidth) {
        var x = pstrip.scrollLeft + t.getBoundingClientRect().left - pstrip.getBoundingClientRect().left - pstrip.clientWidth / 2 + t.clientWidth / 2;
        pstrip.scrollTo({ left: x, behavior: reduced || pvFirst ? 'auto' : 'smooth' });
      }
      pvFirst = false;
    };
    // the walk: an even step off, a soft stop. led = the paintings are chosen by a button, not by where you stand
    var walk = 0, led = true, glide = function (to, ms) {
      cancelAnimationFrame(walk); to = clampS(to);
      var from = pt.scrollLeft, d = to - from, t0 = 0;
      if (reduced || Math.abs(d) < 2) { pt.scrollLeft = to; return; }
      ms = ms || Math.max(900, Math.min(2000, 700 + Math.abs(d) * .55));
      walk = requestAnimationFrame(function f(t) {
        if (!t0) t0 = t; var k = Math.min(1, (t - t0) / ms), q = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        pt.scrollLeft = from + d * q; if (k < 1) walk = requestAnimationFrame(f);
      });
    };
    var pvGo = function (i) { led = true; pi = ((i % PN) + PN) % PN; pvPlace(false); glide(mid(pi)); };
    var seen = function () {
      var s = pt.scrollLeft;
      pvs.style.setProperty('--sx', -s + 'px');
      var w = pt.clientWidth * .62;
      pcols.forEach(function (c, i) { var t = Math.max(-1, Math.min(1, (mid(i) - s) / w)); c.style.setProperty('--t', t.toFixed(3)); c.style.setProperty('--at', Math.abs(t).toFixed(3)); });
      if (led) return;
      // near the two ends the row stops moving before you reach the first and last paintings: the eye goes on by itself
      var g = rtl() ? -1 : 1, a = Math.abs(s), m = pmax(), e = pt.clientWidth * .5, best = 0, bd = 1e9;
      var look = a + mid(0) * g * Math.max(0, 1 - a / e) + (mid(PN - 1) * g - m) * Math.max(0, 1 - (m - a) / e);
      pcols.forEach(function (c, i) { var d = Math.abs(mid(i) * g - look); if (d < bd) { bd = d; best = i; } });
      if (best !== pi) { pi = best; pvPlace(false); }
    };
    var queued = 0;
    pt.addEventListener('scroll', function () { if (!queued) queued = requestAnimationFrame(function () { queued = 0; seen(); }); }, { passive: true });
    pvPlace(true); seen();
    hooks.push(function () { cancelAnimationFrame(walk); pvPlace(true); requestAnimationFrame(function () { pt.scrollLeft = pi ? clampS(mid(pi)) : 0; seen(); }); });
    addEventListener('resize', function () { if (led && pi) pt.scrollLeft = clampS(mid(pi)); seen(); });
    // the paintings arrive once the row is on screen; then, until you take over, it goes on by itself
    var strolling = !reduced, held = false, onscreen = false;
    var yours = function () { strolling = false; };
    if ('IntersectionObserver' in window && !reduced) {
      new IntersectionObserver(function (es) {
        onscreen = es[es.length - 1].isIntersecting;
        if (onscreen && pvs.classList.contains('pv-pre')) { pvs.classList.remove('pv-pre'); replay($('pvc'), 'in'); }
      }, { threshold: 0.3 }).observe(pt);
      setInterval(function () { if (strolling && onscreen && !held && !document.hidden) pvGo(pi + 1); }, 4200);
      pvs.addEventListener('pointerover', function () { held = true; });
      pvs.addEventListener('pointerleave', function () { held = false; });
      pvs.addEventListener('focusin', function () { held = true; });
      pvs.addEventListener('focusout', function () { held = false; });
    } else pvs.classList.remove('pv-pre');
    document.addEventListener('click', function (e) { var b = e.target.closest('[data-pvd]'); if (b) { yours(); pvGo(pi + (+b.dataset.pvd)); } });
    pstrip.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { yours(); pvGo(+b.dataset.i); } });
    pvs.addEventListener('keydown', function (e) {
      if (e.target.closest('button,.btn')) return;
      var k = e.key, f = EN ? 1 : -1, to = k === 'ArrowRight' ? pi + f : k === 'ArrowLeft' ? pi - f : k === 'Home' ? 0 : k === 'End' ? PN - 1 : null;
      if (to !== null) { e.preventDefault(); yours(); pvGo(to); }
    });
    // by hand: a finger or a trackpad scrolls the row itself; a mouse takes hold of it and it runs on a little
    var free = function () { yours(); led = false; cancelAnimationFrame(walk); };
    pt.addEventListener('wheel', function (e) { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) free(); }, { passive: true });
    pt.addEventListener('touchstart', free, { passive: true });
    var px0 = null, ps0 = 0, pmoved = false, pv = 0, plx = 0, plt = 0;
    pt.addEventListener('pointerdown', function (e) { pmoved = false; if (e.pointerType !== 'mouse' || e.button) return; px0 = plx = e.clientX; ps0 = pt.scrollLeft; pv = 0; plt = e.timeStamp; cancelAnimationFrame(walk); });
    addEventListener('pointermove', function (e) {
      if (px0 === null) return;
      if (!pmoved && Math.abs(e.clientX - px0) < 6) return;
      if (!pmoved) { pmoved = true; free(); pt.classList.add('drag'); }
      pv = .7 * pv + .3 * (e.clientX - plx) / Math.max(1, e.timeStamp - plt); plx = e.clientX; plt = e.timeStamp;
      pt.scrollLeft = ps0 - (e.clientX - px0);
    });
    addEventListener('pointerup', function (e) {
      if (px0 === null) return; px0 = null; pt.classList.remove('drag');
      if (!pmoved || reduced || e.timeStamp - plt > 80) return;
      var v = pv * 16, run = function () { v *= .94; pt.scrollLeft -= v; if (Math.abs(v) > .4) walk = requestAnimationFrame(run); }; walk = requestAnimationFrame(run);
    });
    // a press walks to a painting; a press on the one in front opens it
    pt.addEventListener('click', function (e) {
      var c = e.target.closest('.pv-card'); if (pmoved) { e.preventDefault(); pmoved = false; return; }
      if (!c) return; yours();
      if (!c.classList.contains('on')) { e.preventDefault(); pvGo(+c.dataset.i); }
    });
    // the frame leans to the pointer and the light slides on its glass
    if (!reduced) pt.addEventListener('pointermove', function (e) {
      var c = e.pointerType === 'mouse' && px0 === null && e.target.closest('.pv-card'); if (!c) return;
      var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      c.style.setProperty('--ry', (x * 7).toFixed(2) + 'deg'); c.style.setProperty('--rx', (-y * 6).toFixed(2) + 'deg'); c.style.setProperty('--gx', Math.round(50 - x * 90));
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

  /* ---------- postcards: a pile of cards. The front one leans with the pointer and turns to its back under it (a tap does the
     same); let go, thrown or left alone, it slides out to the side and goes in under the pile. All of them small below. ---------- */
  var pks = $('pks'), PK = pks ? J('pkdata') : null;
  if (pks && PK && PK.length) {
    var pcs = $$('.pk-ci', pks), PKN = pcs.length, ki = 0, kvis = false, kturn = false, kheld = 0, kz = null;
    var pths = $$('.pk-th'), kth = $('pkth'), can = !reduced && !!pcs[0].animate;
    // how each card happens to lie: turn, and how far off the middle (percent of the card)
    var LIE = [[-6, -3, 2], [5, 4, -3], [-9, -5, -2], [8, 3, 5], [-4, -6, 4], [10, 5, 1], [-7, 2, -5]];
    var kPose = function (j, d) {
      if (!d) return 'translate(-50%,-50%) translate(0%,0%) rotate(-1.5deg) scale(1)';
      var l = LIE[j % LIE.length], q = Math.min(d, 4);
      return 'translate(-50%,-50%) translate(' + l[1] * (1 + q * .16) + '%,' + l[2] * (1 + q * .16) + '%) rotate(' + l[0] + 'deg) scale(' + (1 - .018 * q).toFixed(3) + ')';
    };
    var kPlace = function () {
      pcs.forEach(function (c, j) {
        var d = (j - ki + PKN) % PKN, on = !d;
        c.style.transform = kPose(j, d); c.style.opacity = d > 4 ? 0 : 1; c.style.zIndex = 50 - d;
        c.classList.toggle('on', on); c.classList.toggle('turn', on && kturn);
        c.tabIndex = on ? 0 : -1;
        if (on) c.removeAttribute('aria-hidden'); else c.setAttribute('aria-hidden', 'true');
      });
      pths.forEach(function (b, j) { b.classList.toggle('on', j === ki); b.setAttribute('aria-current', j === ki ? 'true' : 'false'); });
      if (kth && kth.scrollWidth > kth.clientWidth + 4) {
        var tb = pths[ki].getBoundingClientRect(), tr = kth.getBoundingClientRect();
        kth.scrollBy({ left: tb.left + tb.width / 2 - tr.left - tr.width / 2, behavior: reduced ? 'auto' : 'smooth' });
      }
      var p = PK[ki];
      $('pkn').textContent = EN ? p.n[1] : p.n[0]; $('pkno').textContent = pad(ki + 1);
      var add = $('pkadd');
      if (MG) { add.dataset.add = 'postcard'; add.dataset.id = p.id; $$('[data-price]', add).forEach(function (x) { x.dataset.pid = p.id; x.textContent = MG.fmt(MG.price('postcard', p.id)); }); if (MG.bag) add.setAttribute('aria-pressed', MG.bag.has('postcard', p.id) ? 'true' : 'false'); }
      else add.dataset.add = 'postcard:' + p.id;
      $('pkturn').setAttribute('aria-pressed', kturn ? 'true' : 'false');
    };
    // out to one side over the pile, then in under it; or the same road back, from under the pile to its top
    var kFly = function (c, from, side, back) {
      if (!can) return;
      c.getAnimations().forEach(function (a) { a.cancel(); });
      var j = +c.dataset.i, out = 'translate(-50%,-50%) translate(' + side * 74 + '%,-7%) rotate(' + side * 9 + 'deg) scale(1.01)', low = kPose(j, 4), top = kPose(j, 0);
      var E1 = 'cubic-bezier(.3,.1,.3,1)', E2 = 'cubic-bezier(.45,0,.2,1)';
      c.animate(back
        ? [{ transform: low, opacity: 1, zIndex: 40, easing: E1 }, { transform: out, opacity: 1, zIndex: 40, offset: .46, easing: 'steps(1,start)' }, { transform: out, opacity: 1, zIndex: 60, offset: .461, easing: E2 }, { transform: top, opacity: 1, zIndex: 60 }]
        : [{ transform: from, opacity: 1, zIndex: 60, easing: E1 }, { transform: out, opacity: 1, zIndex: 60, offset: .46, easing: 'steps(1,start)' }, { transform: out, opacity: 1, zIndex: 40, offset: .461, easing: E2 }, { transform: low, opacity: 1, zIndex: 40 }],
        { duration: 860 });
    };
    var kGo = function (i, side, from) {
      i = ((i % PKN) + PKN) % PKN; if (i === ki) return;
      var old = ki, fwd = i === (ki + 1) % PKN, c = pcs[fwd ? old : i];
      side = side || (EN ? 1 : -1);
      ki = i; kturn = false; kz = null; kheld = Date.now(); kPlace();
      kFly(c, from || kPose(old, 0), fwd ? side : -side, !fwd);
    };
    var kStep = function (s) { kGo(ki + s); };
    var kTurn = function (on) { kheld = Date.now(); if (on === kturn) return; kturn = on; kPlace(); };
    pks.addEventListener('click', function (e) {
      var nb = e.target.closest('[data-pkd]');
      if (nb) { kStep(+nb.dataset.pkd); return; }
      var c = e.target.closest('.pk-ci'); if (!c) return;
      if (kDragged) { e.preventDefault(); return; }
      if (+c.dataset.i !== ki) { e.preventDefault(); kGo(+c.dataset.i); return; }
      if (kpen !== 'mouse') { e.preventDefault(); kTurn(!kturn); }        // a mouse sees the back already: its press opens the card's page
    });
    $('pkturn').addEventListener('click', function () { kTurn(!kturn); });
    pths.forEach(function (b) { b.addEventListener('click', function () { kGo(+b.dataset.i); }); });
    pks.addEventListener('keydown', function (e) {
      var rtl = !EN;
      if (e.key === 'ArrowRight') { e.preventDefault(); kStep(rtl ? -1 : 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); kStep(rtl ? 1 : -1); }
      else if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); kTurn(!kturn); }
      else if (e.key === 'Enter') kpen = 'mouse';
    });
    // the front card in the hand: it follows, and past a fifth of its width it goes
    var kg = null, kDragged = false, kpen = 'mouse';
    pks.addEventListener('pointerdown', function (e) {
      kpen = e.pointerType; var c = e.target.closest('.pk-ci.on'); if (!c || e.button) return;
      kg = { x: e.clientX, y: e.clientY, c: c, id: e.pointerId, on: false }; kDragged = false;
    });
    pks.addEventListener('pointermove', function (e) {
      if (kg && e.pointerId === kg.id) {
        kg.dx = e.clientX - kg.x; kg.dy = e.clientY - kg.y;
        if (!kg.on && Math.abs(kg.dx) > 7) { kg.on = kDragged = true; kg.c.classList.add('held'); try { pks.setPointerCapture(kg.id); } catch (x) {} }
        if (kg.on) { kheld = Date.now(); kg.t = 'translate(-50%,-50%) translate(' + kg.dx.toFixed(1) + 'px,' + (kg.dy * .5).toFixed(1) + 'px) rotate(' + (-1.5 + kg.dx * .035).toFixed(2) + 'deg) scale(1.02)'; kg.c.style.transform = kg.t; }
        return;
      }
      if (e.pointerType !== 'mouse') return;
      var c = pcs[ki], r = pks.getBoundingClientRect(), over = !!e.target.closest('.pk-ci.on');
      c.style.setProperty('--ry', (((e.clientX - r.left) / r.width - .5) * 12).toFixed(2) + 'deg');
      c.style.setProperty('--rx', ((.5 - (e.clientY - r.top) / r.height) * 9).toFixed(2) + 'deg');
      // a card that has just come up waits for the hand to move before it turns
      if (!over) { kz = null; if (kturn) kTurn(false); return; }
      if (!kz) kz = [e.clientX, e.clientY];
      if (!kturn && Date.now() - kheld > 700 && Math.hypot(e.clientX - kz[0], e.clientY - kz[1]) > 5) kTurn(true);
    });
    var kDrop = function (e) {
      if (!kg || e.pointerId !== kg.id) return; var g = kg; kg = null; if (!g.on) return;
      g.c.classList.remove('held');
      if (e.type === 'pointerup' && Math.abs(g.dx) > g.c.offsetWidth * .2) kGo(ki + 1, g.dx > 0 ? 1 : -1, g.t); else kPlace();
      setTimeout(function () { kDragged = false; }, 60);
    };
    pks.addEventListener('pointerup', kDrop); pks.addEventListener('pointercancel', kDrop);
    pks.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'mouse' || kg) return; pcs.forEach(function (c) { c.style.removeProperty('--rx'); c.style.removeProperty('--ry'); }); kz = null; if (kturn) kTurn(false); });
    pks.addEventListener('dragstart', function (e) { e.preventDefault(); });
    kPlace(); requestAnimationFrame(function () { requestAnimationFrame(function () { pks.classList.add('in'); }); });
    hooks.push(kPlace);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { kvis = es[0].isIntersecting; }, { threshold: 0.3 }).observe(pks);
    // left alone: the front for a while, its back, then the next card
    kheld = Date.now();
    if (!reduced) setInterval(function () {
      if (!kvis || document.hidden || kg || pks.closest('section').matches(':hover') || pks.contains(document.activeElement) || Date.now() - kheld < 2700) return;
      if (!kturn) kTurn(true); else kGo(ki + 1);
    }, 300);
  }

  /* ---------- postcards: write one and send it. The card is a short text in the link after "#c=" (it never reaches the
     server); whoever opens the link sees the same card arrive and turn over. ---------- */
  if ($('write') && PK) {
    var WF = $('wcf'), W1 = $('wc1'), W2 = $('wc2'), WR = $('wr'), wto = $('wcto'), wfr = $('wcfrom'), wmsg = $('wcmsg'), WMAX = 240;
    var INKS = ['#2f3f73', '#26272b', '#9c3f45'];
    var wc = { k: PK[0].id, m: '', t: '', f: '', i: 0 };
    var wCol = $$('.wc-th').reduce(function (o, b) { o[b.dataset.k] = b.querySelector('img').getAttribute('src').replace(/cs-([^\/]+)$/, 'st-$1'); return o; }, {});   // each painting's stamp
    // the large front of a painting: the pile above already names it
    var wBig = pcs.reduce(function (o, c, j) { var im = c.querySelector('img'); o[PK[j].id] = { src: im.getAttribute('src'), set: im.getAttribute('srcset') || '' }; return o; }, {});
    var wName = function (k) { var p = PK.filter(function (x) { return x.id === k; })[0]; return p ? p.n : ['', '']; };
    var wFit = function (el) {                              // long words get a smaller hand, so all of them stay on the card
      if (!el.offsetWidth) return;
      for (var z = 4.4; z >= 2; z -= .2) { el.style.fontSize = z.toFixed(1) + 'cqw'; if (el.scrollHeight <= el.clientHeight + 1) break; }
    };
    var wDraw = function (card, d, ph) {
      var q = function (n) { return card.querySelector('[data-wc=' + n + ']'); }, im = q('front'), b = wBig[d.k], n = wName(d.k), day = d.d ? new Date(d.d * 864e5) : new Date();
      if (im.getAttribute('src') !== b.src) { if (b.set) { im.srcset = b.set; im.sizes = '(max-width:1000px) 90vw, 680px'; } else { im.removeAttribute('srcset'); im.removeAttribute('sizes'); } im.src = b.src; }
      if (q('stamp').getAttribute('src') !== wCol[d.k]) { q('stamp').src = wCol[d.k]; }
      var box = card.parentNode, ev = function (n) { return box.querySelector('[data-wc=' + n + ']'); };
      box.style.setProperty('--ink-c', INKS[d.i] || INKS[0]);
      if (ev('estamp').getAttribute('src') !== wCol[d.k]) ev('estamp').src = wCol[d.k];
      ev('eto').textContent = d.t || T('مَن أحبّ', 'someone dear'); ev('efrom').textContent = d.f; ev('efrom').parentNode.hidden = !d.f;
      ev('edate').textContent = pad(day.getDate()) + '.' + pad(day.getMonth() + 1) + '.' + day.getFullYear();
      q('msg').textContent = d.m || ph || ''; q('msg').classList.toggle('ph', !d.m);
      q('to').textContent = d.t; q('from').textContent = d.f;
      q('cap').textContent = T(n[0] + '، ألوان مائية لفرح الحلو', n[1] + ', watercolour by Farah Al-Helou'); q('cap').dir = EN ? 'ltr' : 'rtl';
wFit(q('msg'));
    };
    var wPaint = function () {
      wDraw(W1, wc, T('اكتبوا كلمتكم هنا، وتظهر على البطاقة بخط اليد.', 'Write here, and your words appear on the card by hand.'));
      $('wcn').textContent = wmsg.value.length + ' / ' + WMAX;
      $$('.wc-th').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.k === wc.k ? 'true' : 'false'); });
      $$('.wc-ink').forEach(function (b) { b.setAttribute('aria-pressed', +b.dataset.ink === wc.i ? 'true' : 'false'); });
    };
    // the envelope: a box stands at step 0 (the card alone) to 7 (sealed, stamped, postmarked); the css knows each step
    var wLift = function (el, up) {                         // a hand picks it up a little and sets it down as it turns
      if (reduced || !el.animate) return;
      el.animate([{ translate: '0 0', scale: '1' }, { translate: '0 ' + -up + 'px', scale: '1.035', offset: .42 }, { translate: '0 0', scale: '1' }], { duration: 1150, easing: 'cubic-bezier(.4,0,.3,1)' });
    };
    var wAt = function (box, n) {
      if (box.classList.contains('p5') !== n > 4 && !box.classList.contains('still')) wLift(box.querySelector('.ev-y'), 14);
      for (var j = 1; j < 8; j++) box.classList.toggle('p' + j, j <= n);
    };
    var wRun = function (box, steps, done) {                // [[ms to wait, step], ...]; a new run ends the one before
      clearTimeout(box._t); box.classList.remove('over', 'still');
      if (reduced) steps = [[0, steps[steps.length - 1][1]]];
      var j = 0; box._end = function () { clearTimeout(box._t); box._end = null; wAt(box, steps[steps.length - 1][1]); if (done) done(); };
      (function next() { if (j === steps.length) { box._end = null; if (done) done(); return; } box._t = setTimeout(function () { wAt(box, steps[j++][1]); next(); }, steps[j][0]); })();
    };
    var WB = $('wcs'), RB = $('wrc');
    var SEAL_IT = [[850, 1], [950, 2], [960, 3], [820, 4], [620, 5], [1080, 6], [1250, 7]], OPEN_IT = [[60, 4], [1260, 3], [320, 2], [880, 1], [900, 0]];
    var wSide = function (back) { if (W1.classList.contains('turn') !== back) wLift(W1, 10); W1.classList.toggle('turn', back); };
    var wStep = function (n) { $$('.wc-step', WF).forEach(function (x) { x.hidden = x.dataset.step !== n; }); if (n === 'write') W1.classList.remove('stamped', 'hit'); };
    var wUndo = function () { if (WB.classList.contains('p1') || WB._end) wRun(WB, WB.classList.contains('p5') ? [[0, 4], [1180, 3], [160, 2], [820, 1], [520, 0]] : [[0, 1], [420, 0]]); };
    // the card <-> the link
    var wPack = function () {
      var t = JSON.stringify([wc.k, wc.m, wc.t, wc.f, wc.i, Math.floor(Date.now() / 864e5)]), b = '';
      new TextEncoder().encode(t).forEach(function (c) { b += String.fromCharCode(c); });
      return btoa(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    };
    var wOpen = function (h) {
      try {
        var b = atob(h.replace(/-/g, '+').replace(/_/g, '/')), u = new Uint8Array(b.length);
        for (var j = 0; j < b.length; j++) u[j] = b.charCodeAt(j);
        var a = JSON.parse(new TextDecoder().decode(u)), str = function (x, n) { return typeof x === 'string' ? x.slice(0, n) : ''; };
        if (!Array.isArray(a) || !Object.prototype.hasOwnProperty.call(wBig, a[0]) || !str(a[1], WMAX).trim()) return null;
        return { k: a[0], m: str(a[1], WMAX), t: str(a[2], 40), f: str(a[3], 40), i: INKS[a[4]] ? +a[4] : 0, d: a[5] > 2e4 && a[5] < 5e4 ? Math.floor(a[5]) : 0 };
      } catch (e) { return null; }
    };
    var wUrl = function () { return (/^https?:/.test(location.protocol) ? location.origin + location.pathname : 'https://www.massandgrass.com/postcards') + '#c=' + wPack(); };
    var wGot = null, wTm = 0, wHead = function () { if (wGot) $('wrh').textContent = wGot.f ? T('من ', 'From ') + wGot.f : T('من شخص يحبّكم', 'From someone who loves you'); };
    var wFace = function (open) {                           // which buttons, and what a press on the picture does
      $('wrc0').hidden = open; $('wrc1').hidden = !open;
      RB.setAttribute('aria-label', open ? T('اقلبوا البطاقة', 'Turn the card over') : T('افتحوا الظرف', 'Open the envelope'));
    };
    var wShow = function (d) {                              // the envelope arrives; a press opens it, the card comes out and turns to its words
      wGot = d; clearTimeout(wTm); clearTimeout(RB._t); RB._end = null; W2.classList.remove('turn'); W2.classList.add('stamped'); wHead(); wFace(false);
      RB.classList.add('still'); RB.classList.remove('over'); wAt(RB, 7);
      if (!WR.open) WR.showModal();
      wDraw(W2, d); WR.focus({ preventScroll: true });
    };
    var wUnseal = function () {
      if (RB._end) return;
      RB.offsetWidth; wFace(true);
      wRun(RB, OPEN_IT, function () { clearTimeout(wTm); wTm = setTimeout(function () { wFit(W2.querySelector('.wc-msg')); wLift(W2, 10); W2.classList.add('turn'); }, reduced ? 1200 : 1500); });
    };
    var wHash = function () { var m = /^#c=([\w-]+)$/.exec(location.hash), d = m && m[1].length < 4000 && wOpen(m[1]); if (d) wShow(d); else if (m) toast(T('رابط البطاقة غير مكتمل. انسخوه كاملًا وافتحوه من جديد.', 'This card’s link is incomplete. Copy all of it and open it again.')); };
    var wTurn2 = function () { if (RB._end) return; if (RB.classList.contains('p7')) { wUnseal(); return; } clearTimeout(wTm); wLift(W2, 10); W2.classList.toggle('turn'); };
    $('wropen').addEventListener('click', wUnseal);
    $('wrc').addEventListener('click', wTurn2);
    $('wrc').addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); wTurn2(); } });
    $('wrx').addEventListener('click', function () { WR.close(); });
    WR.addEventListener('close', function () { clearTimeout(wTm); clearTimeout(RB._t); RB._end = null; if (/^#c=/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search); });
    var wTo = function (id) { $(id).scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); };
    $('wrre').addEventListener('click', function () {
      var from = wGot && wGot.f; WR.close();
      if (from && !wto.value) { wto.value = wc.t = from; }
      wStep('write'); wUndo(); wSide(true); wPaint(); wTo('write'); wmsg.focus({ preventScroll: true });
    });
    $('wrall').addEventListener('click', function () { WR.close(); wTo('all'); });
    // writing
    [[wto, 't'], [wfr, 'f'], [wmsg, 'm']].forEach(function (p) {
      p[0].addEventListener('input', function () { wc[p[1]] = p[0].value; p[0].classList.remove('bad'); wSide(true); wPaint(); });
      p[0].addEventListener('focus', function () { wSide(true); });
    });
    WF.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.k) { wc.k = b.dataset.k; wSide(false); wPaint(); }
      else if (b.dataset.ink) { wc.i = +b.dataset.ink; wSide(true); wPaint(); }
      else if (b.dataset.way) wWay(b.dataset.way);
    });
    $('wcturn').addEventListener('click', function () { wSide(!W1.classList.contains('turn')); });
    WB.addEventListener('click', function () {              // while it is being sealed: straight to the end; then: the envelope's two sides
      if (WB._end) WB._end(); else if (WB.classList.contains('p7')) { WB.classList.toggle('over'); wLift(WB.querySelector('.ev-y'), 14); } else wSide(!W1.classList.contains('turn'));
    });
    $('wcgo').addEventListener('click', function () {
      if (!wc.m.trim()) { wmsg.classList.add('bad'); wmsg.focus(); toast(T('اكتبوا كلمتكم أولًا.', 'Write your words first.')); return; }
      var was = W1.classList.contains('turn'); wSide(true); wStep('send'); $('wcready').focus({ preventScroll: true });
      if (matchMedia('(max-width:1000px)').matches) $('wcs').scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
      wRun(WB, [[was ? 60 : 700, 0]].concat(SEAL_IT));
      setTimeout(function () { W1.classList.add('stamped', 'hit'); }, was || reduced ? 60 : 700);
    });
    $('wcback').addEventListener('click', function () { wStep('write'); wUndo(); wmsg.focus(); });
    $('wcsee').addEventListener('click', function () { wShow(wOpen(wPack())); });
    var wWay = function (w) {
      if (w === 'img') { wSave(); return; }
      if (!MG) { toast(T('معاينة: الرابط يعمل على الموقع نفسه', 'Preview: the link works on the site itself')); $('wcsee').click(); return; }
      var u = wUrl(), hi = wc.t ? T('إلى ' + wc.t + '، وصلتكم بطاقة: ', 'To ' + wc.t + ', a card for you: ') : T('وصلتكم بطاقة: ', 'A card for you: ');
      if (w === 'wa') window.open('https://wa.me/?text=' + encodeURIComponent(hi + u), '_blank', 'noopener');
      else if (w === 'mail') location.href = 'mailto:?subject=' + encodeURIComponent(T('وصلتكم بطاقة', 'A card for you') + (wc.f ? T(' من ', ' from ') + wc.f : '')) + '&body=' + encodeURIComponent(hi + '\n\n' + u);
      else {
        var ok = function () { toast(T('نُسخ الرابط. ألصقوه في رسالتكم.', 'Link copied. Paste it in your message.')); }, no = function () { prompt(T('انسخوا الرابط:', 'Copy the link:'), u); };
        if (navigator.clipboard) navigator.clipboard.writeText(u).then(ok, no); else no();
      }
    };
    // the two sides, one above the other, as a picture
    var wSave = function () {
      var X = 1200, Y = 800, G = 60, cv = document.createElement('canvas'), c = cv.getContext('2d'), fam = getComputedStyle(W1.querySelector('.wc-msg')).fontFamily, col = INKS[wc.i];
      var bad = function () { toast(T('تعذّر حفظ الصورة هنا. جرّبوا متصفحًا آخر.', 'The picture could not be saved here. Try another browser.')); };
      var im = new Image(), st = new Image(), lv = new Image(), left = 3;
      im.onerror = st.onerror = lv.onerror = bad;
      im.onload = st.onload = lv.onload = function () {
        if (--left) return;
        document.fonts.load('300 50px ' + fam, wc.m + wc.t + wc.f + 'a').catch(function () {}).then(function () {
          cv.width = X + G * 2; cv.height = Y * 2 + G * 3; c.fillStyle = '#efe6d6'; c.fillRect(0, 0, cv.width, cv.height);
          var put = function (x, y, w, h) { var s = Math.max(w / im.width, h / im.height), sw = w / s, sh = h / s; c.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, x, y, w, h); };
          c.fillStyle = '#fff'; c.fillRect(G, G, X, Y); put(G + 31, G + 31, X - 62, Y - 62);
          c.translate(G, Y + G * 2); c.fillStyle = '#faf8f2'; c.fillRect(0, 0, X, Y);
          c.strokeStyle = '#cfcac0'; c.lineWidth = 2; c.beginPath(); c.moveTo(600, 72); c.lineTo(600, 680); [452, 548, 644].forEach(function (y) { c.moveTo(660, y); c.lineTo(1134, y); }); c.stroke();
          // the words, in lines that fit
          var rtl = function (t) { return /^[^A-Za-z]*[\u0590-\u08ff]/.test(t); }, z = 54, L;
          for (; z > 22; z -= 2) {
            c.font = '300 ' + z + 'px ' + fam; L = [];
            wc.m.split('\n').forEach(function (p) {
              var l = ''; p.split(' ').forEach(function (w) {
                if (l && c.measureText(l + ' ' + w).width > 480) { L.push(l); l = w; } else l = l ? l + ' ' + w : w;
                while (c.measureText(l).width > 480) { var n = l.length - 1; while (n > 1 && c.measureText(l.slice(0, n)).width > 480) n--; L.push(l.slice(0, n)); l = l.slice(n); }
              }); L.push(l);
            });
            if (L.length * z * 1.6 <= 576) break;
          }
          c.fillStyle = col; c.textBaseline = 'middle';
          var r = rtl(wc.m); c.direction = r ? 'rtl' : 'ltr'; c.textAlign = r ? 'right' : 'left';
          L.forEach(function (l, j) { c.fillText(l, r ? 546 : 66, 72 + z * 1.6 * (j + .5)); });
          [[T('إلى', 'To'), wc.t, 430], [T('من', 'From'), wc.f, 526]].forEach(function (a) {
            c.direction = EN ? 'ltr' : 'rtl'; c.textAlign = EN ? 'left' : 'right';
            c.fillStyle = '#8b877d'; c.font = '400 23px ' + fam; c.fillText(a[0], EN ? 660 : 1134, a[2]); var g = c.measureText(a[0]).width + 18;
            c.fillStyle = col; c.font = '300 40px ' + fam; c.fillText(a[1], EN ? 660 + g : 1134 - g, a[2] - 4, 460 - g);
          });
          // the stamp, and the mark across it
          c.save(); c.shadowColor = 'rgba(60,45,25,.38)'; c.shadowBlur = 6; c.shadowOffsetY = 2; c.drawImage(st, 948, 52, 186, 232); c.restore();
          c.save(); c.globalCompositeOperation = 'multiply'; c.globalAlpha = .92; c.translate(822, 183); c.rotate(-.157); c.drawImage(lv, -150, -150 * lv.height / lv.width, 300, 300 * lv.height / lv.width); c.restore();
          cv.toBlob(function (b) {
            if (!b) return bad();
            var fl = null; try { fl = new File([b], 'mass-and-grass-card.jpg', { type: 'image/jpeg' }); } catch (e) {}
            if (fl && matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [fl] })) { navigator.share({ files: [fl] }).catch(function () {}); return; }
            var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'mass-and-grass-card.jpg'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
          }, 'image/jpeg', .9);
        }).catch(bad);
      };
      var set = wBig[wc.k].set.split(',').pop().trim().split(' ')[0]; im.src = set || wBig[wc.k].src; st.src = wCol[wc.k]; lv.src = W1.querySelector('.wc-love').src;
    };
    wSide(true); wPaint(); hooks.push(function () { wPaint(); wHead(); if (wGot && WR.open) wDraw(W2, wGot); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(wPaint);
    addEventListener('hashchange', wHash); wHash();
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
    /* the story the admin published (the Worker puts it in #mg-story) takes the place of the built-in chapters */
    var SB = null;
    function story() {
      var el = $('mg-story'), th = $$('.sty-thread'); if (!el || !th.length) return;
      if (!SB) { try { SB = JSON.parse(el.textContent); } catch (e) { return; } }
      if (!SB || !SB.steps || !SB.steps.length) return;
      var esc = MG.esc, P = function (o) { return o ? (EN ? o.en || o.ar : o.ar || o.en) || '' : ''; };
      var art = SB.steps.map(function (st) {
        var tx = P(st.text).split(/\n+/).filter(Boolean).map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('');
        var ph;
        var f1 = (st.photos || [])[0], rest = (st.photos || []).slice(1);
        ph = rest.map(function (f) { return '<img src="' + esc(f.src) + '" alt="' + esc(EN ? f.alt_en : f.alt_ar || f.alt_en) + '" loading="lazy">'; }).join('');
        return '<article class="sty-b in' + (f1 ? ' two' : '') + '"><div class="sty-w"><h2><i class="dot" aria-hidden="true"></i><span>' + esc(P(st.title)) + '</span></h2>' +
          (P(st.tag) ? '<p class="sty-tag">' + esc(P(st.tag)) + '</p>' : '') + tx + (ph ? '<div class="sty-ph">' + ph + '</div>' : '') + '</div>' +
          (f1 ? '<figure class="sty-fig"><span class="gl"><img src="' + esc(f1.src) + '" alt="' + esc(EN ? f1.alt_en : f1.alt_ar || f1.alt_en) + '" loading="lazy"></span></figure>' : '') + '</article>';
      });
      var half = Math.ceil(art.length / 2);
      th[0].innerHTML = art.slice(0, th.length > 1 ? half : art.length).join('');
      if (th[1]) th[1].innerHTML = art.slice(half).join('');
    }
    /* the book's pages: the ones the admin uploaded (MG.book.live) open the wall and the turning cover; until then the book's own photograph stands */
    function bookWall() {
      var lv = MG.book && MG.book.live, wall = $('wall'); if (!lv || !lv.imgs || !lv.imgs.length || !wall) return;
      var esc = MG.esc, cv = document.querySelector('.cx-cover');
      if (cv) {
        cv.dataset.lb = lv.imgs[0]; cv.classList.remove('photo'); var ph = cv.querySelector('.cx-ph');
        if (ph) ph.outerHTML = '<span class="cx-bk" aria-hidden="true"><img class="cx-in" alt="" src="' + esc(lv.imgs[1] || lv.imgs[0]) + '"><span class="cx-lf"><img alt="" src="' + esc(lv.imgs[0]) + '"><i></i></span></span>';
      }
      wall.hidden = false; $('bkin').hidden = false; $('bkin').classList.add('in'); $$('[data-bklook]').forEach(function (a) { a.hidden = false; });
      wall.innerHTML = lv.imgs.map(function (src, i) {
        var n = pad(i + 1), r = ((i * 37) % 5 - 2) * 0.6;
        return '<figure class="wl in" style="--r:' + r.toFixed(1) + 'deg"><button class="wl-f" type="button" aria-label="' + T('صفحة ', 'Page ') + n + '" data-cap="' + n + '" data-lb="' + esc(src) + '"><img alt="" loading="lazy" src="' + esc(src) + '"></button>' +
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
        if (k === 'sticker' && MG.bag.group()) return;
        MG.toast(EN ? 'It is in your bag.' : 'أُضيفت إلى السلة.');
      }, 0);
    });
    MG.page(function (why) {
      if (why === 'init' || why === 'lang') { EN = !MG.ar; hooks.forEach(function (f) { f(); }); }
      if (why === 'init') { gone(); toPiece(); bookWall(); }
      if (why === 'init' || why === 'lang') story();
      if (why === 'init' || why === 'lang') piece();
      pressed();
    });

    /* piece.html?k=painting&id=hero: one page for every piece, drawn from the catalog (the same markup as the
       preview's piece pages) */
    function kd() { return {
      painting: ['اللوحات', 'Paintings', 'paintings.html', 'PT', 'لوحة مائية · ملف رقمي للطباعة', 'Watercolour · a digital file to print',
        'لوحة مائية رسمتها فرح الحلو في غزة، بملف عالي الدقة تطبعونه وتؤطّرونه.', 'A watercolour Farah Al-Helou painted in Gaza, as a high-resolution file to print and frame.',
        'PDF وJPG عالي الدقة، للطباعة حتى A4', 'PDF and high-resolution JPG, to print up to A4'],
      postcard: ['البطاقات البريدية', 'Postcards', 'postcards.html', 'PC', 'بطاقة بريدية · ملف بوجهين', 'Postcard · a two-sided file',
        'لوحة من لوحات فرح على بطاقة بريدية، وعلى ظهرها كلمة منها وطابع وختم بريد.', 'One of Farah’s paintings as a postcard, with her note, a stamp and a postmark on the back.',
        'PDF بوجهين مع حواف للقص، وJPG للوجه، 10 × 15 سم', 'Two-sided PDF with bleed and a JPG of the front, 10 × 15 cm'],
      sticker: ['الملصقات', 'Stickers', 'stickers.html', 'ST', 'ملصق · ملف رقمي جاهز للطباعة', 'Sticker · a digital file ready to print',
        'ملصق من رسوم فرح، بحافة بيضاء جاهزة للقص.', 'A sticker from Farah’s drawings, with a white edge ready to cut.',
        'PNG بخلفية شفافة وخط قص', 'Transparent PNG with a cut line'],
      design: ['تصاميم متنوعة', 'More designs', 'designs.html', 'DS', 'تصميم · ملف رقمي للطباعة', 'Design · a digital file to print',
        'رسمة من رسوم فرح على ورق أبيض، تطبعونها وتؤطّرونها أو تضعونها حيث تشاؤون.', 'One of Farah’s drawings on white paper, to print, frame or put where you like.',
        'PDF وملفات عالية الدقة، للطباعة حتى A4', 'PDF and high-resolution files, to print up to A4'],
      bookmark: ['تصاميم متنوعة', 'More designs', 'designs.html', 'BM', 'فاصل كتاب · ملف بوجهين', 'Bookmark · a two-sided file',
        'فاصل كتاب من لوحة لفرح، وعلى ظهره كلماتها.', 'A bookmark from one of Farah’s paintings, with her own words on the back.',
        'PDF بوجهين مع حواف للقص، 6 × 20 سم', 'Two-sided PDF with bleed, 6 × 20 cm']
    }; }
    /* the piece's pictures: itself, its back, itself in a real place; a sticker peels under the pointer */
    var PEEL = null;
    function stageHtml(k, id, p, ex) {
      var esc = MG.esc, D = ((window.MG_IMG || {})[k] || {})[id] || {}, g = (ex.gallery && ex.gallery.length ? ex.gallery : D.gallery) || [];
      g = g.filter(function (x) { return x && x.src; });
      if (!g.length) g = [{ src: MG.img(id, p), role: 'art' }];
      if (k === 'postcard' && ex.back && !g.some(function (x) { return x.role === 'back'; })) g.splice(1, 0, { src: ex.back, role: 'back' });
      if (!PEEL) { try { PEEL = JSON.parse($('peeldata').dataset.json || $('peeldata').textContent); } catch (e) { PEEL = {}; } }
      var ttl = MG.title(p), alt = function (x) { return esc((EN ? x.alt_en : x.alt_ar || x.alt_en) || ttl); }, mk = function (x) { return x.role === 'mock' ? ' mock' : ''; };
      var big = g.map(function (x, i) {
        var pl = k === 'sticker' && x.role === 'art' && PEEL[id];
        if (pl) return '<span class="pc-v stk' + (i ? '' : ' on') + '"><span class="k-stk">' + pl.replace('alt=""', 'alt="' + alt(x) + '"') + '</span></span>';
        return '<button type="button" class="pc-v' + mk(x) + (i ? '' : ' on') + '" data-lb="' + esc(x.src) + '" data-cap="' + esc(ttl) + '" aria-label="' + alt(x) + '"><img src="' + esc(x.src) + '" alt="' + alt(x) + '"' + (i ? ' loading="lazy"' : '') + '></button>';
      }).join('');
      return '<div class="pc-gal"><figure class="pc-fig k-' + k + '">' + big + '</figure>' + (g.length > 1 ? '<div class="pc-ths" role="group" aria-label="' + (EN ? 'Pictures' : 'الصور') + '">' +
        g.map(function (x, i) { return '<button type="button" class="' + mk(x).trim() + '" data-pv="' + i + '" aria-pressed="' + (i ? 'false' : 'true') + '" aria-label="' + alt(x) + '"><img src="' + esc(x.src) + '" alt="" loading="lazy"></button>'; }).join('') + '</div>' : '') + '</div>';
    }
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
      var ttl = MG.title(p), ex = p.extra || {};
      document.title = ttl + ' | ' + L2(K[0], K[1]) + ' | Mass & Grass';
      var url = function (x) { return 'piece.html?k=' + k + '&id=' + encodeURIComponent(x.id); };
      var same = []; for (var j = 1; j <= Math.min(6, n - 1); j++) same.push(all[(i + j) % n]);
      var desc = EN ? (p.desc_en || K[7]) : (p.desc_ar || K[6]);
      box.innerHTML =
        '<div class="pc-main">' +
          stageHtml(k, id, p, ex) +
          '<div class="pc-body">' +
            '<nav class="pc-crumbs" aria-label="' + L2('المسار', 'Breadcrumb') + '"><a href="index.html">Mass &amp; Grass</a><span aria-hidden="true">/</span><a href="' + K[2] + '">' + L2(K[0], K[1]) + '</a></nav>' +
            '<span class="pc-code">' + K[3] + '-' + pad(i + 1) + '</span>' +
            '<h1 class="pc-h1">' + esc(ttl) + '</h1>' +
            (EN ? '' : '<p class="pc-en">' + esc(p.title_en) + '</p>') +
            '<p class="pc-kind">' + L2(K[4], K[5]) + '</p>' +
            '<p class="pc-desc">' + esc(desc) + '</p>' +
            '<div class="pc-box" id="pcbox"></div>' +
            '<dl class="pc-tbl">' +
              '<div><dt>' + L2('المجموعة', 'Collection') + '</dt><dd><a href="' + K[2] + '">' + L2(K[0], K[1]) + '</a></dd></div>' +
              '<div><dt>' + L2('الصيغة', 'Format') + '</dt><dd>' + L2(K[8], K[9]) + '</dd></div>' +
              '<div><dt>' + L2('صُنعت في', 'Made in') + '</dt><dd>' + L2('غزة، فلسطين', 'Gaza, Palestine') + '</dd></div>' +
            '</dl>' +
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
      var buy = function () { MG.buyBox($('pcbox'), k, id); };
      if (MG.buyBox) buy(); else document.addEventListener('DOMContentLoaded', buy);   // buybox.js comes after this file
    }
  }
})();
