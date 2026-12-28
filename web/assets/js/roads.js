/* The roads between sections: each .rdx[data-road] is a painted strip (tools/roads/roads.py) with a figure from one of Farah's
   paintings travelling along it (tools/roads/figures.py). Wheels turn by the distance covered, legs walk, oars row. Only what is
   on screen moves; the pointer slows it, a click makes it hop and hurry, scrolling hurries it a little. Used by both layouts and
   by the preview in drafts/ref-home. */
(function () {
  'use strict';
  var all = [].slice.call(document.querySelectorAll('.rdx[data-road]'));
  if (!all.length) return;
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, A = 'assets/';

  // afloat: how far above the middle of the water a floating thing meets it (the water is drawn over its foot)
  // the strips: height, and the two waves of their middle line (the same numbers as in roads.py); lie = how deep things sit on it
  var ROAD = { sand: { h: 92, a1: 13, a2: 4, lie: 3 }, sea: { h: 136, a1: 11, a2: 3.5, lie: 0 } }, P = 1440;

  // w: width on a wide screen; r: its height / width; dir: the way it faces; a, b: where it touches the road (per cent of its box);
  // parts: x, y, w in per cent of the box; v: pixels a second
  var FIG = {
    truck: { w: 138, r: .652, dir: -1, v: 74, a: [17.5, 100], b: [77, 100], img: 'truck-l', bump: 1, parts: [
      { i: 'wheel_wr', x: 9, y: 73.9, w: 17, spin: 1 }, { i: 'wheel_wf', x: 68.5, y: 73.9, w: 17, spin: 1 }] },
    elephant: { w: 168, r: 330 / 460, dir: -1, v: 62, a: [14.5, 99.2], b: [77.4, 91.7], img: 'rf-elephant', bump: 1, parts: [
      { i: 'rf-elephant-wf', x: 2.49, y: 65.77, w: 23.95, spin: 1, under: 1 }, { i: 'rf-elephant-wr', x: 64.64, y: 55.97, w: 25.6, spin: 1, under: 1 }] },
    whale: { w: 140, r: 382 / 440, dir: 1, v: 66, a: [20.4, 99.8], b: [82.7, 99.8], img: 'rf-whale', bump: 1, parts: [
      { i: 'rf-whale-w', x: 69.88, y: 70.43, w: 25.58, spin: 1, under: 1 }, { i: 'rf-whale-w', x: 7.58, y: 70.6, w: 25.58, spin: 1, under: 1 }] },
    cart: { w: 172, r: 376 / 480, dir: -1, v: 36, a: [16, 99], b: [83.5, 97.2], img: 'rf-cart', walk: 1, parts: [
      { i: 'rf-cart-w1', x: 54, y: 85.76, w: 9.48, spin: 1, under: 1 }, { i: 'rf-cart-w1', x: 78.74, y: 85.01, w: 9.48, spin: 1, under: 1 },
      { i: 'rf-cart-l1', x: 10.89, y: 80.82, w: 6.63, leg: 1, under: 1 }, { i: 'rf-cart-l2', x: 26.18, y: 77.64, w: 8.86, leg: -1, under: 1 }] },
    boat: { w: 82, r: 440 / 330, dir: 1, v: 40, road: 'sea', c: [50, 47], img: 'rf-boat', parts: [
      { i: 'rf-boat-o1', x: 8.21, y: 0, w: 37.04, oar: 1, o: '104% 118%' }, { i: 'rf-boat-o2', x: 31.57, y: 64.02, w: 22.26, oar: -1, o: '82% -9%' }] },
    bottle: { w: 78, r: 360 / 253, dir: 1, v: 26, road: 'sea', c: [50, 74], img: 'bt-05', afloat: 38, parts: [] },
    orange: { w: 64, r: 1, dir: 1, v: 70, a: [50, 100], b: [50, 100], img: 'rf-orange', roll: 1, parts: [] }
  };

  var pic = function (src, cls) {
    var im = new Image(); im.src = A + src + '.webp'; im.alt = ''; im.decoding = 'async'; im.draggable = false;
    if (cls) im.className = cls;
    return im;
  };
  var roads = [];
  var lay = function (o) {
    o.W = o.el.clientWidth; o.H = o.el.clientHeight; o.s = o.W < 640 ? .72 : 1; o.w = o.f.w * o.s * (o.s < 1 ? 1.12 : 1); o.h = o.w * o.f.r;
    o.car.style.width = o.w + 'px'; o.car.style.height = o.h + 'px';
    if (o.k === undefined) o.k = o.f.dir < 0 ? .66 : .24;                  // where the visitor first meets it
    o.x = o.k * o.W; put(o);
  };
  var mid = function (o, x) {
    var u = x / o.s / P * Math.PI * 2, r = o.r;
    return o.H - (r.h / 2 - r.lie - r.a1 * Math.sin(u + .6) - r.a2 * Math.sin(3 * u + 1)) * o.s;
  };
  var put = function (o) {
    var f = o.f, w = o.w, h = o.h, t = o.t, x = o.x, ang, px, py, y;
    if (f.c) {                                                             // on the water: its middle keeps to the line
      px = w * f.c[0] / 100; py = h * f.c[1] / 100; y = mid(o, x + px);
      ang = Math.atan2(mid(o, x + px + 40) - mid(o, x + px - 40), 80);
      if (f.afloat) { ang += Math.sin(t * 1.1) * .13; y += (Math.sin(t * 1.7) * 3 - f.afloat) * o.s; }
      else { ang += Math.sin(t * .9) * .03; x += Math.sin(t * 2.4) * 3; }
    } else {
      var ax = w * f.a[0] / 100, ay = h * f.a[1] / 100, bx = w * f.b[0] / 100, by = h * f.b[1] / 100;
      px = ax; py = ay; y = mid(o, x + ax);
      ang = bx > ax ? Math.atan2(mid(o, x + bx) - y, bx - ax) - Math.atan2(by - ay, bx - ax) : 0;
      if (f.walk) y -= Math.abs(Math.sin(o.d / 15 / o.s)) * 1.6;
    }
    o.car.style.transformOrigin = px.toFixed(1) + 'px ' + py.toFixed(1) + 'px';
    o.car.style.transform = 'translate(' + (x).toFixed(2) + 'px,' + (y - py).toFixed(2) + 'px) rotate(' + (ang * 57.3).toFixed(2) + 'deg)';
    if (f.roll) o.body.style.transform = 'rotate(' + (f.dir * o.d / (w / 2) * 57.3).toFixed(1) + 'deg)';
    for (var i = 0; i < o.ps.length; i++) {
      var p = o.ps[i][0], n = o.ps[i][1].style;
      if (p.spin) n.transform = 'rotate(' + (f.dir * o.d / (w * p.w / 200) * 57.3).toFixed(1) + 'deg)';
      else if (p.leg) n.transform = 'rotate(' + (Math.sin(o.d / 15 / o.s) * p.leg * 13).toFixed(1) + 'deg)';
      else if (p.oar) n.transform = 'rotate(' + (Math.sin(t * 2.4) * p.oar * 11).toFixed(1) + 'deg)';
    }
  };
  var build = function (o) {
    if (o.car) return;
    var f = o.f, car = document.createElement('div'), body = document.createElement('div');
    car.className = 'rdx-f'; body.className = 'rdx-b' + (f.bump ? ' bump' : '');
    o.car = car; o.body = body; o.ps = [];
    var add = function (p) {
      var im = pic(p.i, 'rdx-p'); im.style.left = p.x + '%'; im.style.top = p.y + '%'; im.style.width = p.w + '%';
      im.style.transformOrigin = p.o || (p.leg ? '50% 4%' : '50% 50%');
      body.appendChild(im); o.ps.push([p, im]);
    };
    f.parts.forEach(function (p) { if (p.under) add(p); });
    body.appendChild(pic(f.img, 'rdx-i'));
    f.parts.forEach(function (p) { if (!p.under) add(p); });
    car.appendChild(body); o.el.appendChild(car); o.el.classList.add('on');
    lay(o);
    if (reduced) return;
    car.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') o.want = .22; });
    car.addEventListener('pointerleave', function () { if (!o.run) o.want = 1; });
    car.addEventListener('click', function () {
      clearTimeout(o.run); o.want = f.c ? 2.4 : 3.2;
      body.classList.remove('hop'); void body.offsetWidth; if (!f.roll) body.classList.add('hop');
      o.run = setTimeout(function () { o.run = 0; o.want = 1; body.classList.remove('hop'); }, 1500);
    });
  };

  all.forEach(function (el) {
    var f = FIG[el.dataset.road]; if (!f) return;
    var kind = f.road || 'sand'; el.classList.add('rdx-' + kind); if (f.afloat) el.classList.add('rdx-under');
    roads.push({ el: el, f: f, r: ROAD[kind], d: 0, t: Math.random() * 6, v: 1, want: 1, see: false });
  });

  var tl = 0, on = false, sy = scrollY, rush = 0;
  var step = function (now) {
    var live = false, dt = Math.min(.05, (now - tl) / 1000) || 0; tl = now;
    var ny = scrollY; rush += (Math.min(1.6, Math.abs(ny - sy) / Math.max(dt, .008) / 1100) - rush) * .08; sy = ny;
    roads.forEach(function (o) {
      if (!o.see || !o.car) return;
      live = true; o.t += dt; o.v += (o.want - o.v) * Math.min(1, dt * 2.4);
      var m = o.f.v * o.s * o.v * (1 + rush) * dt;
      o.d += m; o.x += m * o.f.dir;
      if (o.x < -o.w - 24) o.x = o.W + 24; else if (o.x > o.W + 24) o.x = -o.w - 24;
      o.k = o.x / o.W; put(o);
    });
    if (live && !document.hidden) requestAnimationFrame(step); else on = false;
  };
  var wake = function () { if (!on && !reduced && !document.hidden) { on = true; tl = performance.now(); sy = scrollY; requestAnimationFrame(step); } };
  if ('IntersectionObserver' in window) {
    var near = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { near.unobserve(e.target); build(of(e.target)); } }); }, { rootMargin: '700px 0px' });
    var seen = new IntersectionObserver(function (es) { es.forEach(function (e) { of(e.target).see = e.isIntersecting; }); wake(); });
    var of = function (el) { return roads.filter(function (o) { return o.el === el; })[0]; };
    roads.forEach(function (o) { near.observe(o.el); seen.observe(o.el); });
  } else roads.forEach(function (o) { build(o); o.see = true; });
  document.addEventListener('visibilitychange', wake);
  addEventListener('resize', function () { roads.forEach(function (o) { if (o.car && o.el.clientWidth !== o.W) lay(o); }); });
  wake();
})();
