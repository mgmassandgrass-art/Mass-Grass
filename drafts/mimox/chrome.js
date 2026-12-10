/* Mass & Grass sample: full-screen menu + bag drawer. Needs data.js (window.MGS) first. */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  var KEY = 'mgs-bag';
  var T = {
    en: { bag: 'Bag', yourBag: 'Your bag', close: 'Close', menu: 'Menu', rm: 'Remove', sub: 'Subtotal',
      note: 'Shipping for printed pieces is added at checkout.', go: 'Checkout', more: 'Continue shopping',
      sample: 'This is a design sample. In the shop this button opens checkout.', empty: 'Your bag is empty.',
      less: 'Fewer', add: 'More', qty: 'Quantity', items: 'items',
      kind: { painting: 'Painting', postcard: 'Postcard', sticker: 'Sticker', calendar: 'Calendar' },
      fmt: { pdf: 'PDF', print: 'Printed and shipped' },
      digital: 'Digital file',
      links: ['Calendars', 'Paintings', 'Postcards', 'Stickers', 'Just in', 'Farah’s story'],
      help: 'Shop help', track: 'Track your order', hlp: 'Help', acct: 'Account', contact: 'Contact', made: 'Painted in Gaza' },
    ar: { bag: 'السلة', yourBag: 'سلتكم', close: 'إغلاق', menu: 'القائمة', rm: 'إزالة', sub: 'المجموع',
      note: 'تُضاف كلفة شحن المطبوعات عند إتمام الشراء.', go: 'إتمام الشراء', more: 'متابعة التسوق',
      sample: 'هذه عينة للتصميم. في المتجر يفتح هذا الزر صفحة الدفع.', empty: 'سلتكم فارغة.',
      less: 'أقل', add: 'أكثر', qty: 'الكمية', items: 'قطع',
      kind: { painting: 'لوحة', postcard: 'بطاقة بريدية', sticker: 'ملصق', calendar: 'تقويم' },
      fmt: { pdf: 'ملف PDF', print: 'مطبوع ومشحون' },
      digital: 'ملف رقمي',
      links: ['التقويمات', 'اللوحات', 'البطاقات البريدية', 'الملصقات', 'وصل حديثًا', 'حكاية فرح'],
      help: 'مساعدة التسوق', track: 'تتبّعوا طلبكم', hlp: 'مساعدة', acct: 'حسابي', contact: 'التواصل', made: 'رُسمت في غزة' }
  };
  var HREFS = ['#calendars', '#collections', '#collections', '#collections', '#just-in', '#story'];
  function lang() { return root.dataset.lang === 'ar' ? 'ar' : 'en'; }
  function tr() { return T[lang()]; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n) { return '€' + (Math.round(n * 100) / 100).toString(); }
  function find(key) {
    var list = (window.MGS && window.MGS.items) || [];
    for (var i = 0; i < list.length; i++) if (list[i].key === key) return list[i];
    return null;
  }
  function unit(l, it) { return l.fmt === 'print' && it.printPrice != null ? it.printPrice : it.price; }

  /* ---------- state ---------- */
  var lines = [];
  try {
    var raw = JSON.parse(localStorage.getItem(KEY) || '[]');
    if (Array.isArray(raw)) lines = raw.filter(function (l) { return l && typeof l.key === 'string' && l.qty > 0; })
      .map(function (l) { return { key: l.key, fmt: l.fmt || null, qty: Math.min(10, Math.max(1, l.qty | 0)) }; });
  } catch (e) { lines = []; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch (e) {} }

  /* ---------- scroll lock ---------- */
  var lockState = { menu: false, bag: false };
  function lock() { root.classList.toggle('chrome-lock', lockState.menu || lockState.bag); }

  /* ---------- header hooks ---------- */
  var menuBtn, bagBtn, bagCount, menuEl, bagEl, ovEl, lastTrigger = null;
  function countAll() { return lines.reduce(function (s, l) { return s + l.qty; }, 0); }
  function paintCount(bump) {
    if (!bagCount) return;
    var n = countAll();
    bagCount.textContent = n; bagCount.dataset.n = n;
    if (bump) { bagCount.classList.remove('bump'); void bagCount.offsetWidth; bagCount.classList.add('bump'); }
  }

  /* ---------- menu ---------- */
  function buildMenu() {
    menuEl = doc.createElement('nav');
    menuEl.id = 'menu';
    menuEl.setAttribute('aria-label', 'Menu');
    var hdr = doc.querySelector('header');
    if (hdr && hdr.parentNode) hdr.parentNode.insertBefore(menuEl, hdr.nextSibling); else doc.body.appendChild(menuEl);
    menuEl.addEventListener('click', function (e) {
      var a = e.target.closest('.mn-links a, .mn-side a');
      if (a) closeMenu(true);
      var b = e.target.closest('.mn-lang button');
      if (b && window.setLang) window.setLang(b.dataset.l);
    });
  }
  function paintMenu() {
    var t = tr(), L = lang();
    var links = t.links.map(function (n, i) {
      return '<li style="--i:' + i + '"><a href="' + HREFS[i] + '">' + esc(n) + '</a></li>';
    }).join('');
    menuEl.innerHTML =
      '<div class="mn-body"><ul class="mn-links">' + links + '</ul>' +
      '<div class="mn-side">' +
      '<div style="--i:6"><h2 class="mg-label">' + esc(t.help) + '</h2><ul>' +
      '<li><a href="#">' + esc(t.track) + '</a></li><li><a href="#">' + esc(t.hlp) + '</a></li><li><a href="#">' + esc(t.acct) + '</a></li></ul></div>' +
      '<div style="--i:7"><h2 class="mg-label">' + esc(t.contact) + '</h2><ul><li><a href="mailto:info@massandgrass.com">info@massandgrass.com</a></li></ul></div>' +
      '</div></div>' +
      '<div class="mn-foot" style="--i:8"><div class="mn-lang" role="group" aria-label="Language">' +
      '<button type="button" data-l="en" lang="en" aria-pressed="' + (L === 'en') + '">EN</button>' +
      '<button type="button" data-l="ar" lang="ar" aria-pressed="' + (L === 'ar') + '">ع</button></div>' +
      '<span class="mn-made">' + esc(t.made) + '</span></div>';
    menuEl.setAttribute('aria-label', t.menu);
  }
  function paintMenuBtn() {
    if (!menuBtn) return;
    var open = menuEl.classList.contains('is-open'), t = tr();
    menuBtn.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    var cap = menuBtn.querySelector('.cap');
    if (cap) cap.textContent = open ? t.close : t.menu;
  }
  function openMenu() {
    if (bagEl && bagEl.classList.contains('is-open')) closeBag(true);
    menuEl.classList.add('is-open'); lockState.menu = true; lock(); paintMenuBtn();
    var first = menuEl.querySelector('.mn-links a');
    if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 60);
  }
  function closeMenu(skipFocus) {
    if (!menuEl.classList.contains('is-open')) return;
    menuEl.classList.remove('is-open'); lockState.menu = false; lock(); paintMenuBtn();
    if (!skipFocus && menuBtn) menuBtn.focus();
  }

  /* ---------- drawer ---------- */
  var ICON_X = '<svg viewBox="0 0 18 18" aria-hidden="true" focusable="false"><path d="M2 2l14 14M16 2L2 16" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="square"/></svg>';
  function buildBag() {
    ovEl = doc.createElement('div'); ovEl.id = 'bagOv';
    bagEl = doc.createElement('aside'); bagEl.id = 'bag';
    bagEl.setAttribute('role', 'dialog'); bagEl.setAttribute('aria-modal', 'true'); bagEl.setAttribute('aria-labelledby', 'bagTitle');
    bagEl.tabIndex = -1;
    doc.body.appendChild(ovEl); doc.body.appendChild(bagEl);
    ovEl.addEventListener('click', function () { closeBag(); });
    bagEl.addEventListener('click', onBagClick);
  }
  function lineLabel(l, it) {
    var t = tr();
    if (it.kind === 'calendar') return t.kind.calendar + ' · ' + (t.fmt[l.fmt === 'print' ? 'print' : 'pdf']);
    return t.kind[it.kind] + ' \u00B7 ' + t.digital;
  }
  function paintBag() {
    if (!bagEl) return;
    var t = tr(), L = lang(), ae = doc.activeElement, restore = null;
    if (ae && bagEl.contains(ae) && ae.dataset && ae.dataset.act) restore = ae.dataset.act + ':' + (ae.dataset.i || '');
    var shown = lines.map(function (l, i) { return { l: l, i: i, it: find(l.key) }; }).filter(function (x) { return x.it; });
    var n = countAll(), total = 0, html;
    var head = '<div class="bg-head"><h2 class="bg-title" id="bagTitle">' + esc(t.yourBag) + (n ? '<small>' + n + '</small>' : '') + '</h2>' +
      '<button type="button" class="bg-x" data-act="close" aria-label="' + esc(t.close) + '">' + ICON_X + '</button></div>';
    if (!shown.length) {
      html = head + '<div class="bg-empty"><p>' + esc(t.empty) + '</p><button type="button" class="bg-btn bg-more" data-act="more">' + esc(t.more) + '</button></div>';
    } else {
      var rows = shown.map(function (x) {
        var u = unit(x.l, x.it); total += u * x.l.qty;
        var nm = x.it[L] || x.it.en;
        return '<li class="bg-line"><div class="bg-th"><img src="' + esc(x.it.thumb || x.it.img) + '" alt=""></div>' +
          '<div class="bg-info"><span class="bg-name">' + esc(nm) + '</span><span class="bg-kind">' + esc(lineLabel(x.l, x.it)) + '</span>' +
          '<span class="bg-price">' + money(u) + '</span></div>' +
          '<div class="bg-row"><div class="bg-qty" role="group" aria-label="' + esc(t.qty) + ': ' + esc(nm) + '">' +
          '<button type="button" data-act="dec" data-i="' + x.i + '" aria-label="' + esc(t.less) + '"' + (x.l.qty <= 1 ? ' disabled' : '') + '>−</button>' +
          '<output aria-live="polite">' + x.l.qty + '</output>' +
          '<button type="button" data-act="inc" data-i="' + x.i + '" aria-label="' + esc(t.add) + '"' + (x.l.qty >= 10 ? ' disabled' : '') + '>+</button></div>' +
          '<button type="button" class="bg-rm" data-act="rm" data-i="' + x.i + '">' + esc(t.rm) + '</button></div></li>';
      }).join('');
      html = head + '<ul class="bg-list">' + rows + '</ul>' +
        '<div class="bg-foot"><div class="bg-sub"><span>' + esc(t.sub) + '</span><b>' + money(total) + '</b></div>' +
        '<p class="bg-note">' + esc(t.note) + '</p>' +
        '<p class="bg-msg" id="bagMsg" role="status" hidden>' + esc(t.sample) + '</p>' +
        '<button type="button" class="bg-btn bg-go" data-act="go">' + esc(t.go) + '</button>' +
        '<button type="button" class="bg-btn bg-more" data-act="more">' + esc(t.more) + '</button></div>';
    }
    bagEl.innerHTML = html;
    if (restore) {
      var parts = restore.split(':'), sel = '[data-act="' + parts[0] + '"]' + (parts[1] ? '[data-i="' + parts[1] + '"]' : '');
      var el = bagEl.querySelector(sel);
      if (el && !el.disabled) el.focus(); else {
        var alt = bagEl.querySelector('[data-act="' + (parts[0] === 'dec' ? 'inc' : 'close') + '"]' + (parts[0] === 'dec' ? '[data-i="' + parts[1] + '"]' : ''));
        (alt || bagEl.querySelector('.bg-x')).focus();
      }
    }
  }
  function onBagClick(e) {
    var b = e.target.closest('[data-act]'); if (!b) return;
    var a = b.dataset.act, i = +b.dataset.i;
    if (a === 'close' || a === 'more') closeBag();
    else if (a === 'inc') Bag.qty(i, lines[i].qty + 1);
    else if (a === 'dec') Bag.qty(i, lines[i].qty - 1);
    else if (a === 'rm') Bag.remove(i);
    else if (a === 'go') { var m = bagEl.querySelector('#bagMsg'); if (m) m.hidden = false; }
  }
  function openBag(trigger) {
    if (menuEl.classList.contains('is-open')) closeMenu(true);
    if (!bagEl.classList.contains('is-open')) lastTrigger = trigger || doc.activeElement;
    paintBag();
    bagEl.classList.add('is-open'); ovEl.classList.add('is-open');
    lockState.bag = true; lock();
    if (bagBtn) bagBtn.setAttribute('aria-expanded', 'true');
    setTimeout(function () { var f = bagEl.querySelector('.bg-x'); if (f) f.focus({ preventScroll: true }); }, 30);
  }
  function closeBag(skipFocus) {
    if (!bagEl.classList.contains('is-open')) return;
    bagEl.classList.remove('is-open'); ovEl.classList.remove('is-open');
    lockState.bag = false; lock();
    if (bagBtn) bagBtn.setAttribute('aria-expanded', 'false');
    if (!skipFocus && lastTrigger && lastTrigger.focus && doc.contains(lastTrigger)) lastTrigger.focus();
    else if (!skipFocus && bagBtn) bagBtn.focus();
  }

  /* ---------- public API ---------- */
  var Bag = window.Bag = {
    add: function (key, o) {
      var it = find(key); if (!it) return;
      var fmt = it.kind === 'calendar' ? ((o && o.fmt) === 'print' ? 'print' : 'pdf') : null;
      var l = lines.filter(function (x) { return x.key === key && x.fmt === fmt; })[0];
      if (l) l.qty = Math.min(10, l.qty + 1); else lines.push({ key: key, fmt: fmt, qty: 1 });
      save(); paintCount(true); paintBag();
    },
    remove: function (i) { if (lines[i]) { lines.splice(i, 1); save(); paintCount(); paintBag(); } },
    qty: function (i, n) {
      if (!lines[i]) return;
      lines[i].qty = Math.min(10, Math.max(1, n | 0)); save(); paintCount(); paintBag();
    },
    count: countAll,
    open: function () { openBag(); },
    close: function () { closeBag(); }
  };

  /* ---------- events ---------- */
  function trap(e) {
    var box = bagEl.classList.contains('is-open') ? bagEl : null;
    if (!box || e.key !== 'Tab') return;
    var f = Array.prototype.filter.call(box.querySelectorAll('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])'), function (x) { return !x.disabled && x.offsetParent !== null; });
    if (!f.length) { e.preventDefault(); box.focus(); return; }
    var first = f[0], last = f[f.length - 1];
    if (!box.contains(doc.activeElement)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  function paintAll() {
    paintMenu(); paintMenuBtn(); paintBag();
    if (bagBtn) { var c = bagBtn.querySelector('.cap'); if (c) c.textContent = tr().bag; bagBtn.setAttribute('aria-label', tr().bag); }
    bagEl.setAttribute('aria-label', tr().yourBag);
  }
  function init() {
    menuBtn = doc.getElementById('menuBtn'); bagBtn = doc.getElementById('bagBtn'); bagCount = doc.getElementById('bagCount');
    buildMenu(); buildBag();
    if (bagBtn) bagBtn.setAttribute('aria-haspopup', 'dialog');
    paintAll(); paintCount();
    if (menuBtn) menuBtn.addEventListener('click', function () { menuEl.classList.contains('is-open') ? closeMenu() : openMenu(); });
    if (bagBtn) bagBtn.addEventListener('click', function () { openBag(bagBtn); });
    doc.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('[data-add]');
      if (!a) return;
      if (a.tagName === 'A') e.preventDefault();
      Bag.add(a.getAttribute('data-add'), { fmt: a.getAttribute('data-fmt') || undefined });
      openBag(a);
    });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (bagEl.classList.contains('is-open')) { e.preventDefault(); closeBag(); }
        else if (menuEl.classList.contains('is-open')) { e.preventDefault(); closeMenu(); }
      } else trap(e);
    });
    doc.addEventListener('mg:lang', paintAll);
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})();
