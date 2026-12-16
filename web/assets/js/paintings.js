/* Paintings: the grid of paintings (MG.cell); each opens in the detail view (MG.peek) with its sizes and the rooms it is shown in. */
(function () {
  'use strict';
  const { $, esc, t, L } = MG, DIM = window.MG_ART || {};
  /* where each one was painted */
  const PLACE = { hero: ['Al-Mawasi', 'المواصي'], sparklers: ['Gaza City', 'مدينة غزة'], dovegirl: ['Deir al-Balah', 'دير البلح'], boattop: ['Gaza port', 'ميناء غزة'], guitar: ['Tel al-Hawa', 'تل الهوا'],
    house: ['Az-Zawayda', 'الزوايدة'], alley: ['Old City', 'البلدة القديمة'], blueflowers: ['Beit Lahia', 'بيت لاهيا'], seafish: ['Al-Shati', 'الشاطئ'], hill: ['Khan Younis', 'خان يونس'],
    waves: ['Gaza beach', 'بحر غزة'], deirbalah: ['Deir al-Balah', 'دير البلح'], boatman: ['Gaza port', 'ميناء غزة'], bikeride: ['Al-Shati', 'الشاطئ'] };
  const NEW = ['bikeride', 'snowglobe', 'boatman'];
  const place = (p) => (p.place_en && p.place_en !== 'Gaza' ? [p.place_en, p.place_ar || p.place_en] : PLACE[p.id] || ['Gaza', 'غزة']);
  const isNew = (p) => (MG.cat.live ? !!p.is_new : NEW.includes(p.id));
  const asp = (id) => (DIM[id] ? DIM[id][0] / DIM[id][1] : 1.3);

  /* a painting's details, worked out from its file: shape, the papers it prints sharp on, the frames it fits */
  const PAPER = [['A6', 10.5, 14.8], ['A5', 14.8, 21], ['A4', 21, 29.7], ['A3', 29.7, 42], ['A2', 42, 59.4]];
  const FRAMES = [[13, 18, 'cm'], [20, 25, 'cm'], [21, 29.7, 'cm'], [30, 40, 'cm'], [40, 50, 'cm'], [50, 70, 'cm'], [20, 20, 'cm'], [30, 30, 'cm'], [20, 30, 'cm'], [8, 10, 'in'], [11, 14, 'in'], [12, 16, 'in']];
  function maxPaper(px, dpi) { let best = null; const Lg = Math.max(...px), S = Math.min(...px), a = Lg / S; for (const [n, ps, pl] of PAPER) { const s = Math.min(pl / a, ps), l = s * a; if (Lg / (l / 2.54) >= dpi && S / (s / 2.54) >= dpi) best = [n, ps, pl]; } return best; }
  function shapeOf(a) { const r = a >= 1 ? a : 1 / a, R = [[1, '1:1'], [1.25, '5:4'], [1.333, '4:3'], [1.414, '√2:1'], [1.5, '3:2']], n = R.reduce((x, y) => (Math.abs(y[0] - r) < Math.abs(x[0] - r) ? y : x));
    if (a > .94 && a < 1.06) return [['Square', 'مربّعة'], '1:1'];
    if (n[1] === '1:1') return [a > 1 ? ['Landscape, almost square', 'عرضية، شبه مربّعة'] : ['Portrait, almost square', 'طولية، شبه مربّعة'], ''];
    return [a > 1 ? ['Landscape', 'عرضية'] : ['Portrait', 'طولية'], a >= 1 ? n[1] : n[1].split(':').reverse().join(':')]; }
  const framesFor = (a) => { const r = a >= 1 ? a : 1 / a; return FRAMES.filter((f) => Math.abs(Math.max(f[0], f[1]) / Math.min(f[0], f[1]) - r) / r < .04).map((f) => (a >= 1 ? `${f[1]} × ${f[0]} ${f[2]}` : `${f[0]} × ${f[1]} ${f[2]}`)); };
  function spec(id) { const px = DIM[id]; if (!px) return ''; const a = px[0] / px[1], sh = shapeOf(a), sharp = maxPaper(px, 300), good = maxPaper(px, 150), fr = framesFor(a), c = t(', ', '، ');
    const paper = (p) => (p ? `${t('up to', 'حتى')} ${p[0]} (<span dir="ltr">${a >= 1 ? p[2] + ' × ' + p[1] : p[1] + ' × ' + p[2]} cm</span>)` : t('below A6', 'أصغر من A6'));
    const rows = [[t('Original', 'الأصل'), t('Watercolour on paper', 'ألوان مائية على ورق')], [t('Shape', 'الشكل'), L(sh[0]) + (sh[1] ? c + sh[1] : '')], [t('File', 'الملف'), t('PNG and PDF, high resolution', 'PNG وPDF بدقة عالية')], [t('Prints', 'الطباعة'), t('sharp up to A3', 'واضحة حتى مقاس A3')]];
    if (fr.length) rows.push([t('Fits frames', 'تناسب إطارات'), fr.slice(0, 3).map((f) => `<span dir="ltr">${f}</span>`).join(c) + t(', no cropping', '، دون قص')]);
    return rows.map((r) => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join(''); }

  const wall = $('#wall'), filt = $('#filt');
  let mode = 'all', shown = [];
  const FL = [['all', 'All', 'الكل', () => true], ['new', 'New', 'الجديدة', isNew]];
  /* the detail view (MG.peek in mock.js): where it was painted, its sizes, the rooms it is shown in */
  const where = (id) => { const p = MG.product('painting', id); return p ? L(place(p)) + t(', watercolour on paper', '، ألوان مائية على ورق') : ''; };
  const opts = () => ({ list: shown.map((p) => p.id), spec, where, hash: true });
  MG.peekOpts = Object.assign(MG.peekOpts || {}, { painting: { spec, where, hash: true } });

  function render(why) {
    if (why === 'bag' || why === 'user') return;
    const P = MG.products('painting');
    filt.innerHTML = FL.map((f) => `<li><button type="button" data-f="${f[0]}" aria-pressed="${mode === f[0]}">${t(f[1], f[2])}<sup>${P.filter(f[3]).length}</sup></button></li>`).join('');
    shown = P.filter(FL.find((f) => f[0] === mode)[3]);
    if (!shown.length) { MG.state(wall, 'empty', mode === 'new' ? t('No new paintings this month. See them all.', 'لا لوحات جديدة هذا الشهر. شاهدوها كلها.') : t('The paintings will be here soon.', 'ستكون اللوحات هنا قريبًا.')); return; }
    wall.innerHTML = shown.map((p, i) => MG.cell({ kind: 'painting', id: p.id, p, alt: `${p.title_en}, watercolour by Farah Al-Helou`, sub: L(place(p)), badge: isNew(p) ? t('New', 'جديدة') : '', eager: i < 4 })).join('');
  }
  filt.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; mode = b.dataset.f; render('view'); });

  let first = true;
  MG.page(function (why) { render(why); if (first) { first = false; const id = location.hash.slice(1); if (shown.some((p) => p.id === id)) MG.peek('painting', id, opts()); } });
})();
