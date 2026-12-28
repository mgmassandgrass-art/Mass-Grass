/* Mass & Grass · the buy box. MG.buyBox(el, kind, id) renders into el everything needed to buy one piece:
   the formats it is offered in (the file, a printed copy with its size), the quantity for a printed copy, a decorative stamp
   for a printed postcard (with its price; never called postage), whether copies are running out, the total, Add to bag and
   Buy now. It shows only what the server would sell (docs/shop-v2/CONTRACT.md) and draws itself again when the language or
   the bag changes. Loaded on every page after core.js. */
(function () {
  'use strict';
  if (!window.MG) return;
  const { esc, t, L } = MG;
  const boxes = new Set();
  let uid = 0;

  /* what can be bought, read from the catalog the page carries */
  function offer(kind, id) {
    const isCal = kind === 'calendar', cid = isCal ? MG.calOf(id).id : id;
    const dig = kind === 'pack' ? false : MG.digitalOf(kind, cid);
    const pr = MG.printOf(kind, cid);
    const st = isCal ? { state: null, max: 10 } : MG.stockOf(kind, cid);
    const stamps = kind === 'postcard' && pr ? MG.stampsFor(cid) : [];
    return { cid, dig, pr, st, stamps, dprice: dig ? MG.price(kind, cid) : null };
  }
  const name = (kind, id) => { if (kind === 'calendar') return L(MG.calOf(id).title || ['Calendar', 'التقويم']); if (kind === 'book') return L(MG.book.title); return MG.title(MG.product(kind, id)) || id; };

  function render(el) {
    const s = el._bb; if (!s) return;
    const { kind } = s, o = offer(kind, s.id), STAMP = kind === 'stamp';
    const soldOut = o.st.state === 'out';
    /* the formats: the file, the printed copy (not when sold out) */
    const fmts = [];
    if (o.dig) fmts.push(['pdf', kind === 'calendar' || kind === 'book' ? t('Digital PDF', 'ملف PDF رقمي') : t('Digital file', 'ملف رقمي'), MG.kindLabel(kind).split(/[,،]\s*/).slice(1).join(', ') || '', o.dprice]);
    if (o.pr) fmts.push(['print', STAMP ? t('Printed stamp', 'طابع مطبوع') : t('Printed and shipped', 'مطبوعة وتُشحن'), o.pr.size ? L(o.pr.size) : '', o.pr.price, soldOut]);
    if (!fmts.some((f) => f[0] === s.fmt && !f[4])) s.fmt = (fmts.find((f) => !f[4]) || [])[0] || '';
    const print = s.fmt === 'print', max = print ? Math.max(1, Math.min(o.st.max, s.stamp ? MG.stockOf('stamp', s.stamp).max : 10)) : 1;
    if (s.stamp && !o.stamps.some((x) => x.id === s.stamp)) s.stamp = '';
    s.q = print ? Math.max(1, Math.min(max, s.q || 1)) : 1;
    const stamp = s.stamp ? MG.product('stamp', s.stamp) : null;
    const unit = print ? o.pr.price + (stamp ? stamp.price : 0) : o.dprice;
    const n = el._bbn, inBag = MG.bag.get().some((x) => (kind === 'sticker' && x.kind === 'pack' && (x.pack || []).includes(o.cid)) || x.kind === kind && x.k === o.cid && (x.fmt || '') === (print ? 'print' : '') && (x.stamp || '') === (s.stamp || ''));
    const sh = print ? MG.shipHere() : null;

    if (!fmts.some((f) => !f[4])) {
      el.innerHTML = `<div class="bb"><p class="bb-na" role="status">${soldOut ? t('Sold out', 'نفدت الكمية') : t('Not available yet', 'غير متاح بعد')}</p>${STAMP ? `<p class="bb-note">${t('A decorative stamp by Farah. It is not valid for postage.', 'طابع تذكاري من رسم فرح، لا يصلح للبريد.')}</p>` : ''}</div>`;
      return;
    }
    const stampImg = (x) => { const g = (MG.imgs ? MG.imgs('stamp', x.id, x).gallery : null) || (x.extra && x.extra.gallery) || []; return (g[0] && g[0].src) || (x.extra && x.extra.img) || ''; };
    const opt = (name, val, checked, disabled, label, sub, price, img) => `<label class="bb-opt${disabled ? ' off' : ''}${img ? ' im' : ''}"><input type="radio" name="${name}" value="${esc(val)}"${checked ? ' checked' : ''}${disabled ? ' disabled' : ''}>${img ? `<img class="bb-th" src="${esc(img)}" alt="" width="40" height="48" loading="lazy">` : ''}<span class="bb-l"><b>${esc(label)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span>${price != null ? `<span class="bb-p">${esc(price)}</span>` : ''}</label>`;
    const stockLine = o.st.state === 'out' ? t('Sold out', 'نفدت الكمية') : o.st.state === 'low' ? t('Only a few left', 'بقيت قطع قليلة') : '';
    el.innerHTML = `<div class="bb" role="group" aria-label="${esc(t('Buy', 'الشراء') + ': ' + name(kind, o.cid))}">
      ${fmts.length > 1 || STAMP ? `<fieldset class="bb-g"><legend>${t('Format', 'الشكل')}</legend>${fmts.map((f) => opt('bbf' + n, f[0], s.fmt === f[0], f[4], f[1], f[4] ? t('Sold out', 'نفدت الكمية') : f[2], f[3] == null ? null : MG.fmt(f[3]))).join('')}</fieldset>`
        : `<p class="bb-one"><b>${esc(fmts[0][1])}</b>${fmts[0][2] ? `<small>${esc(fmts[0][2])}</small>` : ''}</p>`}
      ${STAMP ? `<p class="bb-note">${t('A decorative stamp by Farah, printed and sent by post. It is not valid for postage.', 'طابع تذكاري من رسم فرح، يُطبع ويُرسل بالبريد. لا يصلح للبريد.')}</p>` : ''}
      ${print && o.stamps.length ? `<fieldset class="bb-g"><legend>${t('A stamp on the card', 'طابع على البطاقة')}</legend>${opt('bbs' + n, '', !s.stamp, false, t('No stamp', 'بلا طابع'), '', null)}${o.stamps.map((x) => { const so = MG.stockOf('stamp', x.id).state === 'out'; return opt('bbs' + n, x.id, s.stamp === x.id, so, MG.title(x), so ? t('Sold out', 'نفدت الكمية') : t('Decorative stamp, not valid for postage', 'طابع تذكاري، لا يصلح للبريد'), '+ ' + MG.fmt(x.price), stampImg(x)); }).join('')}</fieldset>` : ''}
      ${print ? `<div class="bb-q"><span class="bb-ql" id="bbq${n}">${t('Quantity', 'الكمية')}</span><div class="bb-step" role="group" aria-labelledby="bbq${n}"><button type="button" data-bbq="-1" aria-label="${t('One less', 'نسخة أقل')}"${s.q <= 1 ? ' disabled' : ''}>−</button><output aria-live="polite">${s.q}</output><button type="button" data-bbq="1" aria-label="${t('One more', 'نسخة أخرى')}"${s.q >= max ? ' disabled' : ''}>+</button></div></div>` : ''}
      ${stockLine ? `<p class="bb-st${o.st.state === 'out' ? ' out' : ''}" role="status">${stockLine}</p>` : ''}
      <p class="bb-tt"><span>${t('Total', 'المجموع')}</span><b>${MG.fmt(unit * s.q)}</b></p>
      ${print ? `<p class="bb-note">${sh ? (sh.fee ? t(`Shipping to ${sh.name}: ${MG.fmt(sh.fee)}, added at checkout.`, `الشحن إلى ${sh.name}: ${MG.fmt(sh.fee)}، يُضاف عند إتمام الشراء.`) : t(`Shipping to ${sh.name} is included.`, `الشحن إلى ${sh.name} مشمول.`)) : t('Shipping is added at checkout.', 'تُضاف أجرة الشحن عند إتمام الشراء.')}</p>` : ''}
      <div class="bb-acts"><button type="button" class="ink bb-add" data-bb="add">${inBag ? t('In your bag', 'في السلة') : t('Add to bag', 'أضيفوها إلى السلة')}</button><button type="button" class="ghost bb-buy" data-bb="buy">${unit === 0 ? t('Get it free', 'احصلوا عليها مجانًا') : t('Buy now', 'اشتروها الآن')}</button></div>
    </div>`;
  }

  /* put the chosen line in the bag: the same piece in the same form is replaced (new quantity), never doubled */
  function put(el) {
    const s = el._bb, o = offer(s.kind, s.id), fmt = s.fmt === 'print' ? 'print' : '';
    if (s.kind === 'sticker' && MG.bag.get().some((x) => x.kind === 'pack' && (x.pack || []).includes(o.cid))) return true;
    const a = MG.bag.get(), i = a.findIndex((x) => x.kind === s.kind && x.k === o.cid && (x.fmt || '') === fmt && (x.stamp || '') === (s.stamp || ''));
    if (i >= 0) { if (fmt) MG.bag.qty(i, s.q); return true; }
    return MG.bag.add(s.kind, o.cid, fmt ? { fmt, q: s.q, stamp: s.stamp || undefined } : undefined);
  }

  function wire(el) {
    el.addEventListener('change', (e) => {
      const r = e.target; if (r.type !== 'radio') return;
      if (r.name.startsWith('bbf')) el._bb.fmt = r.value; else if (r.name.startsWith('bbs')) el._bb.stamp = r.value;
      draw(el, r.name);
    });
    el.addEventListener('click', (e) => {
      const q = e.target.closest('[data-bbq]'); if (q) { el._bb.q = (el._bb.q || 1) + (+q.dataset.bbq); draw(el, 'q' + q.dataset.bbq); return; }
      const b = e.target.closest('[data-bb]'); if (!b) return;
      const ok = put(el);
      if (b.dataset.bb === 'buy') { if (ok || MG.bag.count()) location.href = 'checkout.html'; return; }
      if (ok && el._bb.kind === 'sticker' && MG.bag.group()) return;
      MG.toast(ok ? t('It is in your bag.', 'أُضيفت إلى السلة.') : t('This cannot be added right now.', 'لا يمكن إضافتها الآن.'));
    });
  }
  /* draw again and give the focus back to the control that had it */
  function draw(el, key) {
    const a = document.activeElement, inside = a && el.contains(a);
    const sel = inside ? (a.type === 'radio' ? `input[name="${a.name}"][value="${CSS.escape(a.value)}"]` : a.dataset.bbq ? `[data-bbq="${a.dataset.bbq}"]` : a.dataset.bb ? `[data-bb="${a.dataset.bb}"]` : '') : '';
    render(el);
    if (sel) { const f = el.querySelector(sel); if (f && !f.disabled) f.focus(); else if (key && key[0] === 'q') { const o = el.querySelector('.bb-step output'); if (o) o.parentNode.querySelector('button:not([disabled])')?.focus(); } }
  }

  function buyBox(el, kind, id) {
    if (!el) return null;
    if (!el._bb) { el._bbn = ++uid; wire(el); }
    const same = el._bb && el._bb.kind === kind && el._bb.id === id;
    el._bb = same ? el._bb : { kind, id, fmt: kind === 'stamp' ? 'print' : '', q: 1, stamp: '' };
    boxes.add(el); render(el); return el;
  }
  MG.buyBox = buyBox;
  MG.page(() => { for (const el of boxes) { if (!el.isConnected) { boxes.delete(el); continue; } draw(el); } });
})();
