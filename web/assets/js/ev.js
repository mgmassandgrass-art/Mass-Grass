/* Mass & Grass · the shop's own counter (Dec 2026). Load on every page after core.js (and mock.js).
   MG.ev(step) tells the shop that a visit reached a step on the way to a sale: 'product' (a piece opened), 'bag' (a piece put in
   the bag), 'checkout' (the checkout page). Each step is sent once per browser session. The page a visit leaves the site from is
   counted too ('exit'; the next page of the same visit takes it back). What is sent: the step's name and the page's short name,
   nothing else: no id, no cookie, no address is stored. The signed-in admin, bots and local copies are counted apart by the server. */
(function () {
  'use strict';
  var ss = { get: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} } };
  // the page's short name, as the server counts it ('/' → index, '/shop/paintings' → paintings)
  // (window.MG_ROUTES, from routes.js, maps each page file to its public path)
  var ROUTES = {}, R = window.MG_ROUTES || {};
  for (var f in R) ROUTES[R[f]] = f.replace(/\.html$/, '');
  function page() {
    var p = location.pathname.replace(/\/+$/, '') || '/';
    if (ROUTES[p]) return ROUTES[p];
    var f = p.split('/').pop().replace(/\.html$/, '');
    return f || 'index';
  }
  var PAGE = page();
  function send(s, p) {
    if (location.protocol === 'file:' || !/^https?:$/.test(location.protocol)) return;
    var body = JSON.stringify({ s: s, p: p || PAGE });
    try { if (navigator.sendBeacon && navigator.sendBeacon('/api/ev', body)) return; } catch (e) {}
    try { fetch('/api/ev', { method: 'POST', body: body, keepalive: true, credentials: 'same-origin', headers: { 'content-type': 'text/plain' } }); } catch (e) {}
  }
  function ev(step) {
    if (['product', 'bag', 'checkout'].indexOf(step) < 0) return;
    if (ss.get('mgEv:' + step)) return; ss.set('mgEv:' + step, '1');
    send(step);
  }
  // the last page reported as an exit is taken back when the visit goes on to another page
  var ex = ss.get('mgExit');
  if (ex) { ss.set('mgExit', ''); send('unexit', ex); }
  var left = false;
  function leave() { if (left) return; left = true; ss.set('mgExit', PAGE); send('exit'); }
  addEventListener('pagehide', leave);
  addEventListener('pageshow', function (e) { if (e.persisted && left) { left = false; var x = ss.get('mgExit'); if (x) { ss.set('mgExit', ''); send('unexit', x); } } });
  // steps the page itself shows
  if (PAGE === 'checkout') ev('checkout');
  if (['calendar', 'palestine', 'gaza', 'book', 'buy'].indexOf(PAGE) >= 0) ev('product');
  // a piece opened in the quick view, a piece put in the bag (core.js and mock.js stay as they are: their functions are wrapped)
  function wrap() {
    var MG = window.MG; if (!MG) return;
    MG.ev = ev;
    if (MG.bag && MG.bag.set && !MG.bag.set._ev) {
      var set = MG.bag.set, get = MG.bag.get;
      MG.bag.set = function (a) { var before = 0; try { before = (get.call(MG.bag) || []).length; } catch (e) {} var r = set.apply(this, arguments); if (Array.isArray(a) && a.length > before) ev('bag'); return r; };
      MG.bag.set._ev = 1;
    }
    if (MG.peek && !MG.peek._ev) { var pk = MG.peek; MG.peek = function () { ev('product'); return pk.apply(this, arguments); }; MG.peek._ev = 1; }
  }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-peek]')) ev('product'); }, true);
  wrap();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wrap); else setTimeout(wrap, 0);
})();
