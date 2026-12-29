// Catalog, orders, PayPal and the admin API.
import { json, fail, readJson, clean, CALS, calFile, BOOKS, BOOK_ID, fileKeys, FILE_KINDS, sniff, bytes, PRODUCT_KINDS, OWN_PRICE_KINDS, stockOf } from './util.js';
import { orderFiles } from './files.js';
import { orderPaidEmails, shippedEmail } from './mail.js';

const KINDS = PRODUCT_KINDS; // painting, postcard, sticker, design, stamp, bookmark
const ORDER_KINDS = [...KINDS, 'calendar', 'pack', 'book'];

export async function getSetting(env, k, d) {
  const r = await env.DB.prepare('SELECT v FROM settings WHERE k=?').bind(k).first();
  try { return r ? JSON.parse(r.v) : d; } catch { return d; }
}

const pub = (p) => ({
  id: p.id, kind: p.kind, title_en: p.title_en, title_ar: p.title_ar, place_en: p.place_en, place_ar: p.place_ar,
  story_en: p.story_en, story_ar: p.story_ar, price: p.price_cents == null ? null : p.price_cents / 100,
  sale: p.sale, is_new: !!p.is_new, sold: p.sold, big: !!p.big, extra: pubExtra(p.extra),
});
// What visitors see of the stock: never the exact count, only whether copies are left ('in', 'low' = 3 or fewer, 'out') and how
// many one order may take (at most 10, the shop's limit per line). The admin reads the real number (adminExtra).
function pubExtra(raw) {
  let x; try { x = JSON.parse(raw || '{}') || {}; } catch { x = {}; }
  const n = stockOf(x); delete x.stock;
  if (n != null) { x.avail = n <= 0 ? 'out' : n <= 3 ? 'low' : 'in'; x.max = Math.min(10, n); }
  return x;
}
const adminExtra = (raw) => { try { return JSON.parse(raw || '{}') || {}; } catch { return {}; } };

// Small per-isolate cache so every page view does not hit D1.
let cache = null, cacheAt = 0;
export function dropCache() { cache = null; }
export async function catalog(env) {
  if (cache && Date.now() - cacheAt < 30e3) return cache;
  const { results } = await env.DB.prepare('SELECT * FROM products WHERE hidden=0 AND deleted=0 ORDER BY kind, sort, title_en').all();
  const { results: off } = await env.DB.prepare('SELECT kind, id FROM products WHERE hidden=1 OR deleted=1').all();
  const c = { off: off.map((r) => `${r.kind}:${r.id}`), pages: await getSetting(env, 'pages', { hidden: [], sections: {} }), products: results.map(pub), prices: await getSetting(env, 'prices', {}), rates: await getSetting(env, 'rates', {}), links: await getSetting(env, 'links', {}), shipping: openCountries(await getSetting(env, 'shipping', {})), book: bookOut(await getSetting(env, 'book', null)) };
  // whether each calendar's sale file is uploaded (only yes / no, so anyone may see it): checked before telling buyers it is ready
  const { results: cf } = await env.DB.prepare("SELECT product_id, COUNT(*) n, SUM(size) size FROM product_files WHERE kind='calendar' GROUP BY product_id").all();
  c.files = Object.fromEntries(Object.keys(CALS).map((k) => { const r = cf.find((x) => x.product_id === calFile(k)); return [k, r ? { n: r.n, mb: Math.round(r.size / 1048576 * 10) / 10 } : null]; }));
  // pieces whose file is not uploaded yet (kind:id): the pages say "soon" and createOrder refuses them, so nobody pays for nothing
  const { results: hf } = await env.DB.prepare('SELECT DISTINCT kind, product_id FROM product_files').all(), have = new Set(hf.map((r) => `${r.kind}:${r.product_id}`));
  c.nofile = [...results.filter((r) => FILE_KINDS.includes(r.kind) && !have.has(`${r.kind}:${r.id}`)).map((r) => `${r.kind}:${r.id}`),
    ...Object.keys(CALS).filter((k) => !have.has(`calendar:${calFile(k)}`)).map((k) => `calendar:${k}`), ...(have.has(`book:${BOOK_ID}`) ? [] : [`book:${BOOK_ID}`])];
  cache = c; cacheAt = Date.now(); // set whole, so a save that empties the cache meanwhile cannot leave half a catalog
  return c;
}

// The book's manifest as the pages read it (null until the admin's Book panel saved one).
function bookOut(b) {
  if (!b || !Array.isArray(b.imgs) || !b.imgs.length) return null;
  return { id: BOOK_ID, title: [b.title_en, b.title_ar], credit: [b.credit_en, b.credit_ar], pages: b.pages, preview: b.imgs.length, imgs: b.imgs, ratio: b.ratio, dir: b.dir, v: b.v };
}

// The countries shipped to right now: switched on, with a fee set (0 means free shipping).
// Printed pieces go from the UAE by Emirates Post. Shipping is priced by zone, as Emirates Post prices it: the UAE itself, the
// Gulf, Arab countries and the Middle East, Europe, the Americas, Asia and Oceania, and every other country. Each zone has its
// own fee and delivery time in the admin's Settings; DK stays for the orders made when Denmark had a fee of its own.
export const COUNTRIES = { AE: ['United Arab Emirates', 'الإمارات العربية المتحدة'], GCC: ['The Gulf (GCC)', 'دول الخليج'], MENA: ['Arab countries and the Middle East', 'الدول العربية والشرق الأوسط'],
  EUR: ['Europe', 'أوروبا'], AME: ['The Americas', 'الأمريكتان'], ASIA: ['Asia and Oceania', 'آسيا وأوقيانوسيا'], ALL: ['Every other country', 'كل الدول الأخرى'], DK: ['Denmark', 'الدنمارك'] };
export const ZONES = { GCC: 'AE SA KW QA BH OM'.split(' '), MENA: 'EG JO LB SY IQ PS YE TR IR SD LY TN DZ MA MR DJ SO KM IL'.split(' '), EUR: 'AD AL AT BA BE BG BY CH CY CZ DE DK EE ES FI FR GB GR HR HU IE IS IT LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS RU SE SI SK SM UA VA XK'.split(' '), AME: 'US CA MX AG AR BB BO BR BS BZ CL CO CR CU DM DO EC GD GT GY HN HT JM KN LC NI PA PE PY SR SV TT UY VC VE'.split(' '), ASIA: 'AF AM AZ BD BN BT CN GE HK ID IN JP KG KH KP KR KZ LA LK MM MN MV MY NP PH PK SG TH TJ TL TM TW UZ VN AU NZ FJ PG'.split(' ') };
export const GCC = ZONES.GCC;
// A country's shipping zone: its own fee if it has one, else the zone it belongs to, else every other country
export const zoneOf = (sh, c) => { if (!/^[A-Z]{2}$/.test(c || '')) return null; if (sh[c]) return sh[c]; for (const [z, l] of Object.entries(ZONES)) if (l.includes(c)) return sh[z] || sh.ALL || null; return sh.ALL || null; };
// A country code the buyer may choose when the ALL zone is open: two capital letters (ISO 3166), not a zone name.
const isCountry = (c) => /^[A-Z]{2}$/.test(c);
function openCountries(sh) {
  const out = {};
  for (const [c, v] of Object.entries(sh || {})) if (COUNTRIES[c] && v && v.on && typeof v.fee === 'number' && v.fee >= 0) out[c] = { fee: v.fee, days: String(v.days || '').slice(0, 60), name: COUNTRIES[c] };
  return out;
}
// A printed copy of a piece: the admin switches it on per piece (extra.print = {on, price, size}); the calendar's printed
// price is prices.calendarPrint. No sale on prints. Returns cents, or null when that piece is not printed.
function printPrice(cat, it) {
  if (it.pack) return null;
  // a stamp's own price is its printed price; it is offered once the admin has set its price and its stock
  if (it.kind === 'stamp') { const s = cat.products.find((x) => x.id === it.k && x.kind === 'stamp'); return s && s.price > 0 && s.extra && s.extra.avail ? Math.round(s.price * 100) : null; }
  if (it.kind === 'calendar') { if (!CALS[it.k]) return null; const e = cat.prices.calendarPrint; return e > 0 ? Math.round(e * 100) : null; }
  const p = cat.products.find((x) => x.id === it.k && x.kind === it.kind);
  const pr = p && p.extra && p.extra.print;
  return pr && pr.on && Number(pr.price) > 0 ? Math.round(Number(pr.price) * 100) : null;
}

// Price of one bag line in euro cents, computed only from server data.
function linePrice(cat, it) {
  if (it.fmt === 'print') return printPrice(cat, it);
  if (it.kind === 'stamp') return null; // a stamp is a printed thing only
  if (KINDS.includes(it.kind) && !it.pack) {
    const p = cat.products.find((x) => x.id === it.k && x.kind === it.kind);
    if (p && p.extra && p.extra.digital === false) return null; // print only: the file is not sold
    if (OWN_PRICE_KINDS.includes(it.kind) && (!p || p.price == null)) return null; // no shelf price: sold once it has its own
  }
  const kind = it.pack ? 'pack' : it.kind;
  if (!ORDER_KINDS.includes(kind)) return null;
  const base = cat.prices[kind];
  // A pack holds up to 6 visible stickers: hidden or deleted ones (and their files) are not for sale.
  if (kind === 'pack' && !(Array.isArray(it.pack) && it.pack.length && it.pack.length <= 6 && it.pack.every((k) => cat.products.some((x) => x.kind === 'sticker' && x.id === k)))) return null;
  if (kind === 'calendar' && !CALS[it.k]) return null;
  if (kind === 'book' && !BOOKS[it.k]) return null;
  if (kind === 'pack' || kind === 'calendar' || kind === 'book') return base > 0 ? Math.round(base * 100) : null;
  const p = cat.products.find((x) => x.id === it.k && x.kind === kind);
  if (!p) return null;
  if (p.price === 0) return 0; // a free piece: the admin set its price to 0
  const eur = p.price ?? base;
  if (!(eur > 0)) return null;
  return Math.round(eur * 100 * (100 - (p.sale || 0)) / 100);
}

// A stamp attached to a printed postcard: the stamp is priced, its stock is set, it is marked attachable, and both sides allow
// the pair (the stamp's extra.cards and the card's extra.stamps; each is "all" or a list of ids, "all" when unset).
function stampFor(cat, card, sid) {
  const s = cat.products.find((x) => x.id === sid && x.kind === 'stamp'), sx = s && s.extra;
  if (!s || !(s.price > 0) || !sx || !sx.avail || !sx.attachable) return null;
  const ok = (v, id) => v == null || v === 'all' || (Array.isArray(v) && v.includes(id));
  return ok(sx.cards, card.id) && ok(card.extra && card.extra.stamps, sid) ? s : null;
}
// How many printed copies an order takes of each product (postcards, paintings, stamps alone and stamps on cards): 'kind:id' -> n
function demand(items) {
  const m = new Map(), add = (k, q) => m.set(k, (m.get(k) || 0) + q);
  for (const it of items) {
    if (it.fmt !== 'print' || !KINDS.includes(it.kind)) continue;
    add(it.kind + ':' + it.k, it.q || 1);
    if (it.stamp && it.stamp.k) add('stamp:' + it.stamp.k, it.q || 1);
  }
  return m;
}
// Products whose tracked stock is below what the order needs (read from the table, never from the cache)
async function shortages(env, need) {
  const out = [];
  for (const [key, q] of need) {
    const [kind, id] = key.split(':'), r = await env.DB.prepare('SELECT extra FROM products WHERE id=? AND kind=?').bind(id, kind).first();
    const n = r ? stockOf(adminExtra(r.extra)) : null;
    if (n != null && n < q) out.push({ kind, k: id, left: n });
  }
  return out;
}

// ---------- PayPal (Orders v2, redirect flow: no PayPal script on our pages) ----------
// PAYPAL_API only exists in the local test setup (a stand-in PayPal on this machine); production uses PayPal's own hosts.
const ppBase = (env) => env.PAYPAL_API || (env.PAYPAL_ENV === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com');
async function ppToken(env) {
  const r = await fetch(`${ppBase(env)}/v1/oauth2/token`, {
    method: 'POST', body: 'grant_type=client_credentials',
    headers: { authorization: 'Basic ' + btoa(`${env.PAYPAL_CLIENT_ID}:${env.PAYPAL_SECRET}`), 'content-type': 'application/x-www-form-urlencoded' },
  });
  if (!r.ok) throw new Error('paypal auth ' + r.status);
  return (await r.json()).access_token;
}
async function pp(env, path, body, method = 'POST') {
  const r = await fetch(`${ppBase(env)}${path}`, {
    method, body: body ? JSON.stringify(body) : undefined,
    headers: { authorization: `Bearer ${await ppToken(env)}`, 'content-type': 'application/json' },
  });
  return { ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) };
}

import { limitKey, ipOf } from './security.js';

export async function createOrder(env, req, user) {
  const b = await readJson(req);
  if (!b || !Array.isArray(b.items) || !b.items.length || b.items.length > 50) return fail('bad_request');
  const email = clean(b.email, 120).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fail('email_invalid');
  const cat = await catalog(env);
  const items = [];
  let total = 0;
  let printed = false;
  for (const it of b.items) {
    // calendar-only opening: nothing else can be bought yet
    if (env.ONLY === 'calendar' && (!it || it.kind !== 'calendar' || !CALS[it.k] || it.pack)) return fail('item_unavailable', 400, { k: it && it.k });
    if (!it || typeof it !== 'object') return fail('bad_request');
    let one = linePrice(cat, it);
    if (one == null) return fail('item_unavailable', 400, { k: it.k });
    const fmt = it.fmt === 'print' ? 'print' : undefined, q = fmt ? Math.max(1, Math.min(10, parseInt(it.q) || 1)) : 1;
    // a stamp goes only on a printed postcard (never with a file), priced on top of the card, one stamp per card
    let stamp;
    if (it.stamp != null && it.stamp !== '') {
      if (it.kind !== 'postcard' || fmt !== 'print') return fail('stamp_unavailable', 400, { k: it.k });
      const card = cat.products.find((x) => x.id === it.k && x.kind === 'postcard'), s = card && stampFor(cat, card, String(it.stamp));
      if (!s) return fail('stamp_unavailable', 400, { k: it.k });
      stamp = { k: s.id, t: s.title_en, ta: s.title_ar, cents: Math.round(s.price * 100) };
      one += stamp.cents;
    }
    const c = one * q;
    if (fmt) printed = true;
    total += c;
    // Names come from the catalog, not from the browser (a pack and the calendar keep the shop's own wording).
    const pr = it.pack ? null : cat.products.find((x) => x.id === it.k && x.kind === it.kind);
    const one0 = it.pack ? null : it.kind === 'calendar' ? CALS[it.k] : it.kind === 'book' ? (cat.book && cat.book.title[0] ? cat.book.title : BOOKS[it.k]) : null;
    items.push({ k: clean(it.k, 40), kind: it.pack ? 'pack' : clean(it.kind, 20), t: pr ? pr.title_en : one0 ? one0[0] : clean(it.t, 80), ta: pr ? pr.title_ar : one0 ? one0[1] : clean(it.ta, 80), pack: Array.isArray(it.pack) ? it.pack.slice(0, 6).map((x) => clean(x, 40)) : undefined,
      gift: it.gift ? { to: clean(it.gift.to, 60), em: clean(it.gift.em, 120), m: clean(it.gift.m, 500) } : undefined, cents: c, fmt, q: fmt ? q : undefined, stamp });
  }
  // nothing is sold before its file is in the shop (read from the table, never from the cache): each piece, every sticker of a pack
  const keys = items.filter((it) => it.fmt !== 'print').flatMap(fileKeys);
  if (keys.length) {
    const uniq = [...new Set(keys.map((k) => k.join(':')))], have = new Set((await env.DB.prepare('SELECT DISTINCT kind, product_id FROM product_files').all()).results.map((r) => `${r.kind}:${r.product_id}`));
    const miss = uniq.find((k) => !have.has(k));
    if (miss) return fail('not_ready', 409, { k: miss.split(':')[1], kind: miss.split(':')[0] });
  }
  // printed copies and stamps: never more than are left (summed over the whole order)
  const short = await shortages(env, demand(items));
  if (short.length) return fail('out_of_stock', 409, { k: short[0].k, kind: short[0].kind, left: short[0].left });
  // Printed pieces: an address in a country shipped to, and its fee once per order.
  let ship = null, shipCents = 0;
  if (printed) {
    const s0 = b.ship || {}, c = String(s0.country || '').toUpperCase(), zone = isCountry(c) ? zoneOf(cat.shipping, c) : null;
    if (!zone) return fail('ship_country', 400);
    ship = { name: clean(s0.name, 80), phone: clean(s0.phone, 30), country: c, city: clean(s0.city, 60), region: clean(s0.region, 60), line1: clean(s0.line1, 120), line2: clean(s0.line2, 120), postal: clean(s0.postal, 16) };
    if (!ship.name || !ship.line1 || !ship.city || !/^[+\d][\d\s()-]{5,}$/.test(ship.phone) || (c === 'DK' && !/^\d{4}$/.test(ship.postal))) return fail('ship_address', 400);
    shipCents = Math.round(zone.fee * 100); total += shipCents;
  }
  // Free downloads (every line priced 0): no payment. The same address or e-mail can only take so many, so the files
  // cannot be pulled in bulk.
  if (total === 0) {
    if (!(await limitKey(env, 'free:' + ipOf(req), 15, 3600)) || !(await limitKey(env, 'freem:' + email, 10, 86400))) return fail('rate_limited', 429);
  }
  const id = 'MG-' + crypto.randomUUID().slice(0, 8).toUpperCase();
  // The order secret: only the buyer's browser (and later their email) gets it; downloads need it.
  const access = [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, '0')).join('');
  await env.DB.prepare('INSERT INTO orders(id,user_id,email,name,items,total_cents,news,created_at,access,ship,ship_cents,ship_status,country) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .bind(id, user ? user.id : null, email, clean(b.name, 60) || (ship ? ship.name : ''), JSON.stringify(items), total, b.news ? 1 : 0, Date.now(), access, ship ? JSON.stringify(ship) : null, shipCents, ship ? 'to_print' : null, env.VISITOR === 'IL' ? 'PS' : env.VISITOR || '').run();
  if (b.news) await env.DB.prepare('INSERT OR IGNORE INTO subscribers(email,source,created_at) VALUES(?,?,?)').bind(email, 'checkout', Date.now()).run();
  if (total === 0) {
    const o = await env.DB.prepare('SELECT * FROM orders WHERE id=?').bind(id).first();
    await markPaid(env, o);
    return json({ id, access, total: 0, free: true, order: await withFiles(env, { ...o, status: 'paid' }) }, 201);
  }
  if (!env.PAYPAL_CLIENT_ID) return json({ id, access, total: total / 100, payments: 'off' }, 201);
  const r = await pp(env, '/v2/checkout/orders', {
    intent: 'CAPTURE',
    purchase_units: [{ reference_id: id, custom_id: id, description: ship ? 'Mass & Grass prints and files' : 'Mass & Grass digital files',
      amount: { currency_code: 'EUR', value: (total / 100).toFixed(2), breakdown: { item_total: { currency_code: 'EUR', value: ((total - shipCents) / 100).toFixed(2) }, shipping: { currency_code: 'EUR', value: (shipCents / 100).toFixed(2) } } },
      ...(ship ? { shipping: { name: { full_name: ship.name }, address: { address_line_1: ship.line1, address_line_2: ship.line2 || undefined, admin_area_2: ship.city, admin_area_1: ship.region || undefined, postal_code: ship.postal || undefined, country_code: ship.country } } } : {}) }],
    payment_source: { paypal: { experience_context: { brand_name: 'Mass & Grass', shipping_preference: ship ? 'SET_PROVIDED_ADDRESS' : 'NO_SHIPPING', user_action: 'PAY_NOW', landing_page: 'LOGIN', // PayPal accounts only (the owner also switches off card payments without an account in PayPal)
      return_url: `${env.SITE_ORIGIN}/checkout?order=${id}`, cancel_url: `${env.SITE_ORIGIN}/checkout?cancelled=${id}` } } },
  });
  if (!r.ok) { console.error('paypal create', r.status, JSON.stringify(r.data)); return fail('payment_error', 502); }
  await env.DB.prepare('UPDATE orders SET paypal_id=? WHERE id=?').bind(r.data.id, id).run();
  const approve = (r.data.links || []).find((l) => l.rel === 'payer-action' || l.rel === 'approve');
  return json({ id, access, total: total / 100, approve: approve && approve.href }, 201);
}

// What a buyer may see of their order with its number and e-mail (the "Track your order" page): no files, no address.
export async function trackOrder(env, b) {
  const id = clean(b && b.id, 20).toUpperCase().replace(/^(?!MG-)/, 'MG-'), email = clean(b && b.email, 120).toLowerCase();
  const o = await env.DB.prepare('SELECT * FROM orders WHERE id=?').bind(id).first();
  if (!o || o.email.toLowerCase() !== email) return fail('not_found', 404);
  const items = JSON.parse(o.items), ship = o.ship ? JSON.parse(o.ship) : null;
  return json({ order: { id: o.id, date: new Date(o.created_at).toISOString(), status: o.status, items: items.map((i) => ({ t: i.t, ta: i.ta, kind: i.kind, k: i.k, fmt: i.fmt, q: i.q, stamp: i.stamp ? { k: i.stamp.k, t: i.stamp.t, ta: i.stamp.ta } : undefined })),
    printed: !!ship, ship_status: o.ship_status || null, tracking: o.tracking || '', country: ship ? ship.country : null, city: ship ? ship.city : null } });
}
export const orderOut = (o) => ({ id: o.id, email: o.email, name: o.name, items: JSON.parse(o.items), total: o.total_cents / 100, currency: o.currency, status: o.status, date: new Date(o.created_at).toISOString(),
  ship: o.ship ? JSON.parse(o.ship) : null, shipping: (o.ship_cents || 0) / 100, ship_status: o.ship_status || null, tracking: o.tracking || '' });

const withFiles = async (env, o) => ({ ...orderOut(o), files: await orderFiles(env, o) });
// the admin's view of an order also says whether it took its stock and whether it needs a refund ('short' / 'sold_out')
const adminOrder = (o) => ({ ...orderOut(o), stock_taken: !!o.stock_taken, flag: o.flag || '' });

// constant-time compare for order secrets
const sameStr = (a, b) => { a = String(a ?? ''); b = String(b ?? ''); if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };

// The buyer proves the order is theirs with the order secret their browser kept, or with PayPal's token for it
// (PayPal adds ?token=<its order id> to the return address; it reaches only the buyer). `admin` skips the proof.
export async function captureOrder(env, id, access, token, admin = false) {
  const o = await env.DB.prepare('SELECT * FROM orders WHERE id=?').bind(id).first();
  if (!o || (!admin && !((o.access && sameStr(o.access, access)) || (o.paypal_id && token && sameStr(o.paypal_id, token))))) return fail('not_found', 404);
  if (o.status === 'paid') return json({ order: await withFiles(env, o) });
  if (o.status !== 'pending' || !o.paypal_id || !env.PAYPAL_CLIENT_ID) return fail('not_paid', 402); // cancelled/refunded stay so
  // The last copies went to someone else since this order was made: take no money. If PayPal has the payment already
  // (captured in an earlier try), the order is kept and flagged for a refund when it is marked paid.
  const short = await shortages(env, demand(JSON.parse(o.items)));
  if (short.length) {
    const g = await pp(env, `/v2/checkout/orders/${o.paypal_id}`, null, 'GET');
    if (!(g.ok && g.data.status === 'COMPLETED')) {
      await env.DB.prepare("UPDATE orders SET status='cancelled', flag='sold_out' WHERE id=? AND status='pending'").bind(o.id).run();
      return fail('out_of_stock', 409, { k: short[0].k, kind: short[0].kind });
    }
  }
  let r = await pp(env, `/v2/checkout/orders/${o.paypal_id}/capture`);
  // Captured before (e.g. a second tab): read the order back, so the capture's state and amount are always checked.
  if (!r.ok && r.data?.details?.[0]?.issue === 'ORDER_ALREADY_CAPTURED') r = await pp(env, `/v2/checkout/orders/${o.paypal_id}`, null, 'GET');
  const capt = r.data?.purchase_units?.[0]?.payments?.captures?.[0];
  // PayPal took the money but holds it for review (e.g. a currency the account does not hold yet): the files follow once it clears.
  if (r.ok && capt && capt.status === 'PENDING') { console.log('capture pending', id, capt.status_details && capt.status_details.reason); return json({ pending: true, id: o.id }, 202); }
  if (!r.ok || r.data.status !== 'COMPLETED' || !capt || capt.status !== 'COMPLETED') return fail('not_paid', 402);
  const amt = capt.amount || {};
  if (amt.currency_code !== 'EUR' || Math.round(parseFloat(amt.value) * 100) !== o.total_cents) { console.error('amount mismatch', id); return fail('amount_mismatch', 409); }
  await markPaid(env, o);
  return json({ order: await withFiles(env, { ...o, status: 'paid' }) });
}

// An order turns paid once. One transaction: the flip (only from 'pending'; the admin may also mark a cancelled one paid), then
// the stock and the "sold" figures, each guarded by stock_taken=0, then stock_taken=1. A second capture, the buyer's return, the
// cron or the admin's check all find nothing to flip and nothing to take. Stock never goes below zero; an order that needed more
// than was left is flagged 'short' (to refund or fill by hand).
async function markPaid(env, o, admin = false) {
  const items = JSON.parse(o.items), id = o.id;
  const guard = "EXISTS (SELECT 1 FROM orders WHERE id=? AND status='paid' AND stock_taken=0)";
  const st = [env.DB.prepare(`UPDATE orders SET status='paid', paid_at=? WHERE id=? AND ${admin ? "status<>'paid'" : "status='pending'"}`).bind(Date.now(), id)];
  for (const [key, q] of demand(items)) {
    const [kind, pid] = key.split(':');
    // numbers bound from JavaScript can arrive as REAL: cast, so the stock stays a whole number (json_type 'integer')
    st.push(env.DB.prepare("UPDATE orders SET flag='short' WHERE id=? AND status='paid' AND stock_taken=0 AND EXISTS (SELECT 1 FROM products WHERE id=? AND kind=? AND json_type(extra,'$.stock') IN ('integer','real') AND json_extract(extra,'$.stock')<CAST(? AS INTEGER))").bind(id, pid, kind, q));
    st.push(env.DB.prepare(`UPDATE products SET extra=json_set(extra,'$.stock',CAST(max(0,json_extract(extra,'$.stock')-CAST(? AS INTEGER)) AS INTEGER)) WHERE id=? AND kind=? AND json_type(extra,'$.stock') IN ('integer','real') AND ${guard}`).bind(q, pid, kind, id));
  }
  for (const x of items.filter((x) => KINDS.includes(x.kind))) st.push(env.DB.prepare(`UPDATE products SET sold=sold+1 WHERE id=? AND kind=? AND ${guard}`).bind(x.k, x.kind, id));
  st.push(env.DB.prepare("UPDATE orders SET stock_taken=1 WHERE id=? AND status='paid'").bind(id));
  const res = await env.DB.batch(st);
  dropCache();
  // Only the request that actually flipped the order to paid sends the e-mails.
  if (res[0].meta.changes) { try { const now = await env.DB.prepare('SELECT * FROM orders WHERE id=?').bind(id).first(); await orderPaidEmails(env, now || { ...o, status: 'paid' }); } catch (e) { console.error('mail', e.message); } }
}

// Every 15 minutes (the Worker's cron): orders still awaiting payment from the last three days are checked with PayPal,
// so a buyer who paid and closed the tab, or a payment PayPal held for review, still gets the files. At most 20 a run.
export async function sweepPending(env) {
  if (!env.PAYPAL_CLIENT_ID) return 0;
  const now = Date.now();
  const { results } = await env.DB.prepare("SELECT id FROM orders WHERE status='pending' AND paypal_id IS NOT NULL AND created_at BETWEEN ? AND ? ORDER BY created_at DESC LIMIT 20")
    .bind(now - 3 * 864e5, now - 120e3).all();
  let paid = 0;
  for (const o of results) { try { const r = await captureOrder(env, o.id, '', '', true); if (r.status === 200) paid++; } catch (e) { console.error('sweep', o.id, e.message); } }
  return paid;
}

export async function myOrders(env, u) {
  // Only orders placed while signed in: emails are not verified, so an email match alone proves nothing.
  const { results } = await env.DB.prepare("SELECT * FROM orders WHERE user_id=? AND status='paid' ORDER BY created_at DESC LIMIT 200").bind(u.id).all();
  return json({ orders: await Promise.all(results.map((o) => withFiles(env, o))) });
}

// ---------- images (uploaded from the admin, kept in D1, served at /assets/<key>.webp) ----------
export async function serveImage(env, key) {
  const r = await env.DB.prepare('SELECT type, data FROM images WHERE key=?').bind(key).first();
  if (!r) return null;
  return new Response(bytes(r.data), { headers: { 'content-type': r.type, 'cache-control': 'public, max-age=31536000, immutable' } });
}

// A kind must keep at least one visible product, so no page is left with an empty list.
async function lastVisible(env, id, kind) {
  if (['design', 'stamp', 'bookmark'].includes(kind)) return false; // the designs page is fine empty (it shows the book and the way to ask for a design)
  const r = await env.DB.prepare('SELECT count(*) n, sum(id=?) me FROM products WHERE kind=? AND hidden=0 AND deleted=0').bind(id, kind).first();
  return r.n <= 1 && r.me >= 1;
}

// ---------- admin ----------
// The product's extra fields, checked one by one (contract: docs/shop-v2/CONTRACT.md). Fields other lanes add later are kept
// when they are plain short values; the whole record stays under 16 KB.
const SRC = /^\/?assets\/[\w./-]{1,160}\.(webp|png|jpe?g|svg)(\?v=\d+)?$/;
const IDS = /^[a-z0-9-]{2,40}$/;
function cleanExtra(kind, x0) {
  const x = x0 && typeof x0 === 'object' && !Array.isArray(x0) ? x0 : {}, out = {}, bad = (field, error = 'bad_extra') => ({ error, field });
  for (const [k, v] of Object.entries(x)) {
    if (['print', 'digital', 'stock', 'stamps', 'attachable', 'cards', 'gallery', 'mock', 'back', 'img', 'shape', 'avail', 'max'].includes(k)) continue;
    if (!/^[a-zA-Z_]{1,30}$/.test(k)) continue;
    if (typeof v === 'boolean' || (typeof v === 'number' && isFinite(v))) out[k] = v;
    else if (typeof v === 'string') out[k] = clean(v, 300);
    else if (v && typeof v === 'object' && JSON.stringify(v).length < 4000) out[k] = v; // e.g. a lane's own small record
  }
  for (const k of ['img', 'mock', 'back']) if (x[k] != null && x[k] !== '') { if (typeof x[k] !== 'string' || !SRC.test(x[k])) return bad(k); out[k] = x[k]; }
  if (x.shape != null && x.shape !== '') { if (!['die', 'round', 'rect'].includes(x.shape)) return bad('shape'); out.shape = x.shape; }
  if (x.gallery != null) {
    if (!Array.isArray(x.gallery) || x.gallery.length > 24) return bad('gallery');
    out.gallery = [];
    for (const g of x.gallery) {
      if (!g || typeof g.src !== 'string' || !SRC.test(g.src)) return bad('gallery');
      const role = ['art', 'mock', 'front', 'back', 'detail'].includes(g.role) ? g.role : 'art';
      out.gallery.push({ src: g.src, alt_en: clean(g.alt_en, 160), alt_ar: clean(g.alt_ar, 160), role });
    }
  }
  if (x.stock != null && x.stock !== '') { const n = Number(x.stock); if (!Number.isInteger(n) || n < 0 || n > 100000) return bad('stock', 'bad_stock'); out.stock = n; }
  const ids = (v, f) => { if (v == null || v === '' || v === 'all') return { v: 'all' }; if (!Array.isArray(v) || v.length > 100 || !v.every((i) => typeof i === 'string' && IDS.test(i))) return { e: bad(f) }; return { v: [...new Set(v)] }; };
  if (kind === 'stamp') {
    out.attachable = !!x.attachable;
    const c = ids(x.cards, 'cards'); if (c.e) return c.e; out.cards = c.v;
    return { extra: out };
  }
  if (x.digital != null) out.digital = x.digital !== false && x.digital !== 'false';
  if (x.print != null) {
    const pr = x.print; if (typeof pr !== 'object') return bad('print');
    const price = pr.price === '' || pr.price == null ? null : Number(pr.price);
    if (price != null && !(price > 0 && price < 10000)) return bad('print', 'bad_price');
    if (pr.on && price == null) return bad('print', 'bad_price');
    out.print = { on: !!pr.on, price, size: clean(pr.size, 60), size_ar: clean(pr.size_ar, 60) };
  }
  if (kind === 'postcard' && x.stamps != null) { const c = ids(x.stamps, 'stamps'); if (c.e) return c.e; out.stamps = c.v; }
  if (out.digital === false && !(out.print && out.print.on)) return bad('digital', 'nothing_to_sell');
  if (JSON.stringify(out).length > 16000) return bad('extra', 'too_big');
  return { extra: out };
}
const P_FIELDS = ['title_en', 'title_ar', 'place_en', 'place_ar', 'story_en', 'story_ar'];
export async function admin(env, req, url, p) {
  const m = req.method;
  if (p === '/api/admin/stats') {
    const one = (s) => env.DB.prepare(s).first();
    const [u, o, rev, pr] = await Promise.all([one('SELECT count(*) n FROM users'), one("SELECT count(*) n FROM orders WHERE status='paid'"),
      one("SELECT coalesce(sum(total_cents),0) n FROM orders WHERE status='paid'"), one('SELECT count(*) n FROM products WHERE deleted=0')]);
    return json({ users: u.n, orders: o.n, revenue: rev.n / 100, products: pr.n });
  }
  // Everything the dashboard's first screen shows, in one answer. All figures come from the tables; nothing is estimated.
  if (p === '/api/admin/overview' && m === 'GET') {
    const DAY = 864e5, now = Date.now(), days = Math.min(365, Math.max(7, parseInt(url.searchParams.get('days')) || 30)), from = now - days * DAY;
    const one = (q, ...b) => env.DB.prepare(q).bind(...b).first(), all = async (q, ...b) => (await env.DB.prepare(q).bind(...b).all()).results;
    const [tot, per, prev, pend, users, newUsers, subs, msgs, prods, hidden, files] = await Promise.all([
      one("SELECT count(*) n, coalesce(sum(total_cents),0) c FROM orders WHERE status='paid' AND total_cents>0"),
      one("SELECT count(*) n, coalesce(sum(total_cents),0) c FROM orders WHERE status='paid' AND total_cents>0 AND paid_at>=?", from),
      one("SELECT count(*) n, coalesce(sum(total_cents),0) c FROM orders WHERE status='paid' AND total_cents>0 AND paid_at>=? AND paid_at<?", from - days * DAY, from),
      one("SELECT count(*) n FROM orders WHERE status='pending' AND created_at>=?", now - 7 * DAY),
      one('SELECT count(*) n FROM users'), one('SELECT count(*) n FROM users WHERE created_at>=?', from),
      one('SELECT count(*) n FROM subscribers'), one('SELECT count(*) n, coalesce(sum(read=0),0) unread FROM messages'),
      one('SELECT count(*) n FROM products WHERE deleted=0'), one('SELECT count(*) n FROM products WHERE deleted=0 AND hidden=1'),
      one('SELECT count(*) n, coalesce(sum(size),0) bytes FROM product_files'),
    ]);
    const series = await all("SELECT cast((paid_at-?)/? AS INTEGER) d, count(*) n, sum(total_cents) c FROM orders WHERE status='paid' AND total_cents>0 AND paid_at>=? GROUP BY d", from, DAY, from);
    const signups = await all('SELECT cast((created_at-?)/? AS INTEGER) d, count(*) n FROM users WHERE created_at>=? GROUP BY d', from, DAY, from);
    const byDay = [...Array(days)].map((_, i) => ({ date: new Date(from + (i + 1) * DAY).toISOString().slice(0, 10), orders: 0, revenue: 0, signups: 0 }));
    for (const r of series) if (byDay[r.d]) { byDay[r.d].orders = r.n; byDay[r.d].revenue = r.c / 100; }
    for (const r of signups) if (byDay[r.d]) byDay[r.d].signups = r.n;
    const top = await all("SELECT json_extract(j.value,'$.kind') pkind, json_extract(j.value,'$.k') pid, max(json_extract(j.value,'$.t')) title, max(json_extract(j.value,'$.ta')) title_ar, count(*) n, sum(json_extract(j.value,'$.cents')) c FROM orders o, json_each(o.items) j WHERE o.status='paid' AND json_extract(j.value,'$.kind')<>'pack' GROUP BY pkind, pid ORDER BY n DESC, c DESC LIMIT 8");
    const kinds = await all("SELECT json_extract(j.value,'$.kind') pkind, count(*) n, sum(json_extract(j.value,'$.cents')) c FROM orders o, json_each(o.items) j WHERE o.status='paid' GROUP BY pkind");
    const recent = await all('SELECT * FROM orders ORDER BY created_at DESC LIMIT 6');
    // Pieces on sale that have no file to deliver yet: the first thing to fix before payments open.
    const noFile = await all("SELECT p.kind, p.id, p.title_en, p.title_ar FROM products p WHERE p.deleted=0 AND p.hidden=0 AND p.kind<>'stamp' AND NOT EXISTS (SELECT 1 FROM product_files f WHERE f.kind=p.kind AND f.product_id=p.id) ORDER BY p.kind, p.sort LIMIT 200");
    const calF = await one("SELECT count(*) n FROM product_files WHERE kind='calendar' AND product_id='current'");
    const bookF = await one("SELECT count(*) n FROM product_files WHERE kind='book'");
    const reqs = await one("SELECT count(*) n, coalesce(sum(status='new'),0) open FROM commissions");
    const alerts = await one("SELECT count(*) n FROM audit_log WHERE level='alert' AND at>=?", now - 7 * DAY);
    // printed copies and stamps running out (3 or fewer left), and paid orders that need a refund for want of stock
    const lowStock = await all("SELECT kind, id, title_en, title_ar, json_extract(extra,'$.stock') stock FROM products WHERE deleted=0 AND json_type(extra,'$.stock') IN ('integer','real') AND json_extract(extra,'$.stock')<=3 ORDER BY stock, kind LIMIT 50");
    const flagged = await one("SELECT count(*) n FROM orders WHERE flag IN ('short','sold_out')");
    const toShip = await one("SELECT count(*) n FROM orders WHERE status='paid' AND ship_status='to_print'");
    const free = await one("SELECT count(*) n FROM orders WHERE status='paid' AND total_cents=0 AND paid_at>=?", from);
    // for the dashboard: where parcels go, who buys most, and digital against printed in the period
    const countries = await all("SELECT json_extract(ship,'$.country') c, count(*) n, sum(total_cents) cents FROM orders WHERE status='paid' AND ship IS NOT NULL AND paid_at>=? GROUP BY c ORDER BY n DESC LIMIT 8", from);
    const buyers = await all("SELECT lower(email) e, max(name) name, count(*) n, sum(total_cents) cents, max(paid_at) last FROM orders WHERE status='paid' AND total_cents>0 GROUP BY e ORDER BY cents DESC LIMIT 5");
    const split = await one("SELECT coalesce(sum(ship IS NULL),0) dn, coalesce(sum(CASE WHEN ship IS NULL THEN total_cents END),0) dc, coalesce(sum(ship IS NOT NULL),0) pn, coalesce(sum(CASE WHEN ship IS NOT NULL THEN total_cents END),0) pc FROM orders WHERE status='paid' AND total_cents>0 AND paid_at>=?", from);
    // the map, visits and the path from a visit to a sale (counts only; see visits.js)
    const dFrom = new Date(from).toISOString().slice(0, 10), dPrev = new Date(from - days * DAY).toISOString().slice(0, 10);
    const where = await all("SELECT coalesce(nullif(json_extract(ship,'$.country'),''), nullif(country,''), '') c, count(*) n, sum(total_cents) cents FROM orders WHERE status='paid' AND paid_at>=? GROUP BY c ORDER BY n DESC", from);
    const vTot = await one('SELECT coalesce(sum(visits),0) v, coalesce(sum(views),0) pv FROM visits WHERE day>?', dFrom);
    const vPrev = await one('SELECT coalesce(sum(visits),0) v, coalesce(sum(views),0) pv FROM visits WHERE day>? AND day<=?', dPrev, dFrom);
    const vC = await all("SELECT country c, sum(visits) v, sum(views) pv FROM visits WHERE day>? GROUP BY c ORDER BY v DESC", dFrom);
    const vDay = await all('SELECT day, sum(visits) v, sum(views) pv FROM visits WHERE day>? GROUP BY day', dFrom);
    const vPages = await all("SELECT path, sum(views) pv, sum(visits) v FROM visits WHERE day>? GROUP BY path ORDER BY pv DESC LIMIT 8", dFrom);
    const vStats = await all('SELECT k, v, sum(n) n FROM visit_stats WHERE day>? GROUP BY k, v ORDER BY n DESC', dFrom);
    const started = await one('SELECT count(*) n FROM orders WHERE created_at>=? AND total_cents>0', from);
    const vd = Object.fromEntries(vDay.map((r) => [r.day, r]));
    for (const b of byDay) { const r = vd[b.date]; b.visits = r ? r.v : 0; b.views = r ? r.pv : 0; }
    const pageViews = (x) => (vPages.find((r) => r.path === x) || {}).pv || 0;
    return json({ days, map: where.map((r) => ({ country: r.c, n: r.n, revenue: (r.cents || 0) / 100 })),
      visits: { period: vTot.v, views: vTot.pv, previous: vPrev.v, previousViews: vPrev.pv, countries: vC.map((r) => ({ country: r.c, n: r.v, views: r.pv })),
        pages: vPages.map((r) => ({ path: r.path, views: r.pv, visits: r.v })), sources: vStats.filter((r) => r.k === 'src').slice(0, 8).map((r) => ({ name: r.v, n: r.n })),
        devices: vStats.filter((r) => r.k === 'dev').map((r) => ({ name: r.v, n: r.n })) },
      funnel: { visits: vTot.v, calendar: pageViews('calendar'), checkout: pageViews('checkout'), started: started.n, paid: per.n },
      totals: { orders: tot.n, revenue: tot.c / 100 }, period: { orders: per.n, revenue: per.c / 100 }, previous: { orders: prev.n, revenue: prev.c / 100 },
      pending: pend.n, users: users.n, newUsers: newUsers.n, subscribers: subs.n, messages: msgs.n, unread: msgs.unread, products: prods.n, hidden: hidden.n,
      files: files.n, fileBytes: files.bytes, freeDownloads: free.n, toShip: toShip.n, countries: countries.map((r) => ({ country: r.c, n: r.n, revenue: (r.cents || 0) / 100 })),
      buyers: buyers.map((r) => ({ email: r.e, name: r.name, n: r.n, revenue: (r.cents || 0) / 100, last: r.last ? new Date(r.last).toISOString() : null })),
      split: { digital: { n: split.dn, revenue: split.dc / 100 }, printed: { n: split.pn, revenue: split.pc / 100 } }, byDay, top: top.map((t) => ({ kind: t.pkind, id: t.pid, title: t.title, title_ar: t.title_ar, n: t.n, revenue: (t.c || 0) / 100 })), kinds: kinds.map((k) => ({ kind: k.pkind, n: k.n, revenue: (k.c || 0) / 100 })),
      recent: recent.map(orderOut), noFile, lowStock, flagged: flagged.n, calendarFile: calF.n > 0, bookFile: bookF.n > 0, requests: reqs.n, newRequests: reqs.open, alerts: alerts.n,
      payments: env.PAYPAL_CLIENT_ID ? (env.PAYPAL_ENV === 'live' ? 'live' : 'sandbox') : 'off', mail: !!env.RESEND_API_KEY, google: !!env.GOOGLE_CLIENT_ID, soon: env.SOON === '1' });
  }
  // The book's manifest, written by the admin's Book panel after it has put the preview pictures in the image store.
  if (p === '/api/admin/book' && m === 'GET') return json({ book: await getSetting(env, 'book', null), id: BOOK_ID });
  if (p === '/api/admin/book' && m === 'DELETE') { await env.DB.prepare("DELETE FROM settings WHERE k='book'").run(); dropCache(); return json({ ok: true }); }
  if (p === '/api/admin/book' && m === 'PUT') {
    const b = await readJson(req);
    if (!b) return fail('bad_request');
    const imgs = (Array.isArray(b.imgs) ? b.imgs : []).slice(0, 40).map((x) => String(x));
    if (!imgs.length || !imgs.every((x) => /^assets\/u-book-pg-\d{2}\.webp(\?v=\d+)?$/.test(x))) return fail('bad_images');
    const pages = parseInt(b.pages) || 0, ratio = Number(b.ratio);
    if (pages < imgs.length || pages > 2000) return fail('bad_pages');
    const book = { title_en: clean(b.title_en, 120) || BOOKS[BOOK_ID][0], title_ar: clean(b.title_ar, 120) || BOOKS[BOOK_ID][1], credit_en: clean(b.credit_en, 160), credit_ar: clean(b.credit_ar, 160),
      pages, imgs, ratio: ratio > 0.3 && ratio < 3 ? Math.round(ratio * 1000) / 1000 : 0.75, dir: b.dir === 'rtl' ? 'rtl' : 'ltr', v: Date.now() };
    await env.DB.prepare('INSERT OR REPLACE INTO settings(k,v) VALUES(?,?)').bind('book', JSON.stringify(book)).run();
    dropCache();
    return json({ ok: true, book });
  }
  if (p === '/api/admin/messages' && m === 'GET') {
    const { results } = await env.DB.prepare('SELECT * FROM messages ORDER BY created_at DESC LIMIT 500').all();
    return json({ messages: results.map((r) => ({ ...r, date: new Date(r.created_at).toISOString() })) });
  }
  if (p === '/api/admin/messages' && m === 'PUT') {
    const b = await readJson(req);
    await env.DB.prepare('UPDATE messages SET read=? WHERE id=?').bind(b && b.read ? 1 : 0, parseInt(b && b.id) || 0).run();
    return json({ ok: true });
  }
  if (p === '/api/admin/messages' && m === 'DELETE') {
    await env.DB.prepare('DELETE FROM messages WHERE id=?').bind(parseInt(url.searchParams.get('id')) || 0).run();
    return json({ ok: true });
  }
  if (p === '/api/admin/audit' && m === 'GET') {
    const lvl = url.searchParams.get('level');
    const q = ['warn', 'alert'].includes(lvl) ? env.DB.prepare(lvl === 'alert' ? "SELECT * FROM audit_log WHERE level='alert' ORDER BY id DESC LIMIT 500" : "SELECT * FROM audit_log WHERE level<>'info' ORDER BY id DESC LIMIT 500")
      : env.DB.prepare('SELECT * FROM audit_log ORDER BY id DESC LIMIT 500');
    return json({ log: (await q.all()).results.map((r) => ({ ...r, date: new Date(r.at).toISOString() })) });
  }
  if (p === '/api/admin/order' && m === 'GET') {
    const o = await env.DB.prepare('SELECT * FROM orders WHERE id=?').bind(clean(url.searchParams.get('id'), 20)).first();
    if (!o) return fail('not_found', 404);
    const files = o.status === 'paid' ? await orderFiles(env, o) : [];
    return json({ order: { ...adminOrder(o), paypal_id: o.paypal_id, news: !!o.news, user_id: o.user_id, paid: o.paid_at ? new Date(o.paid_at).toISOString() : null, note: o.note || '', files: files.map((f) => ({ name: f.name, size: f.size, kind: f.kind, product_id: f.product_id })) } });
  }
  if (p === '/api/admin/products' && m === 'GET') {
    const { results } = await env.DB.prepare('SELECT * FROM products WHERE deleted=0 ORDER BY kind, sort, title_en').all();
    return json({ products: results.map((r) => ({ ...pub(r), extra: adminExtra(r.extra), hidden: !!r.hidden, sort: r.sort })) });
  }
  if (p === '/api/admin/products' && (m === 'POST' || m === 'PUT')) {
    const b = await readJson(req);
    if (!b || !KINDS.includes(b.kind)) return fail('bad_kind');
    const id = m === 'POST' ? (clean(b.id, 40) || 'u-' + crypto.randomUUID().slice(0, 8)) : clean(b.id, 40);
    if (!/^[a-z0-9-]{2,40}$/.test(id)) return fail('bad_id');
    const v = Object.fromEntries(P_FIELDS.map((f) => [f, clean(b[f], f.startsWith('story') ? 2000 : 80)]));
    if (!v.title_en) return fail('title_required');
    const price = b.price === '' || b.price == null ? null : Math.round(Number(b.price) * 100);
    if (price != null && !(price >= 0 && price < 1e6)) return fail('bad_price');
    const sale = Math.max(0, Math.min(90, parseInt(b.sale) || 0));
    const ex = cleanExtra(b.kind, b.extra);
    if (ex.error) return fail(ex.error, 400, { field: ex.field });
    const extra = JSON.stringify(ex.extra);
    if (m === 'POST') {
      const ex = await env.DB.prepare('SELECT deleted FROM products WHERE id=? AND kind=?').bind(id, b.kind).first();
      if (ex && !ex.deleted) return fail('exists', 409);
      if (ex) await env.DB.prepare('DELETE FROM products WHERE id=? AND kind=?').bind(id, b.kind).run(); // re-adding a deleted one
      const s = await env.DB.prepare('SELECT coalesce(min(sort),0)-1 s FROM products WHERE kind=?').bind(b.kind).first();
      await env.DB.prepare(`INSERT INTO products(id,kind,${P_FIELDS},price_cents,sale,is_new,hidden,sort,big,extra,updated_at) VALUES(?,?,${P_FIELDS.map(() => '?')},?,?,?,?,?,?,?,?)`)
        .bind(id, b.kind, ...P_FIELDS.map((f) => v[f]), price, sale, b.is_new ? 1 : 0, b.hidden ? 1 : 0, s.s, b.big ? 1 : 0, extra, Date.now()).run();
    } else {
      if (b.hidden && (await lastVisible(env, id, b.kind))) return fail('last_item', 409);
      const r = await env.DB.prepare(`UPDATE products SET ${P_FIELDS.map((f) => f + '=?')},price_cents=?,sale=?,is_new=?,hidden=?,sort=?,extra=?,updated_at=? WHERE id=? AND kind=?`)
        .bind(...P_FIELDS.map((f) => v[f]), price, sale, b.is_new ? 1 : 0, b.hidden ? 1 : 0, parseInt(b.sort) || 0, extra, Date.now(), id, b.kind).run();
      if (!r.meta.changes) return fail('not_found', 404);
    }
    dropCache();
    return json({ ok: true, id });
  }
  if (p === '/api/admin/products' && m === 'DELETE') {
    const id = url.searchParams.get('id'), kind = url.searchParams.get('kind');
    if (await lastVisible(env, id, kind)) return fail('last_item', 409);
    // Soft delete: the page scripts learn the id is gone (MGCAT.off) even when it was one of the built-in defaults.
    await env.DB.prepare('UPDATE products SET deleted=1, hidden=1 WHERE id=? AND kind=?').bind(id, kind).run();
    dropCache();
    return json({ ok: true });
  }
  if (p === '/api/admin/image' && m === 'POST') {
    const type = req.headers.get('content-type') || '';
    if (!/^image\/(webp|jpeg|png)$/.test(type)) return fail('bad_type');
    const data = await req.arrayBuffer();
    if (data.byteLength > 1.8e6) return fail('too_big', 413);
    if (!/^image\/(webp|jpeg|png)$/.test(sniff(data) || '')) return fail('bad_type');
    const key = clean(url.searchParams.get('key'), 40) || 'u-' + crypto.randomUUID().slice(0, 8);
    if (!/^u-[a-z0-9-]{2,37}$/.test(key)) return fail('bad_id');
    await env.DB.prepare('INSERT INTO images(key,type,data,created_at,name) VALUES(?,?,?,?,?) ON CONFLICT(key) DO UPDATE SET type=excluded.type, data=excluded.data')
      .bind(key, sniff(data), data, Date.now(), clean(url.searchParams.get('name'), 120)).run();
    return json({ key });
  }
  if (p === '/api/admin/images' && m === 'GET') {
    const { results } = await env.DB.prepare('SELECT key, name, note, created_at, length(data) size FROM images ORDER BY created_at DESC LIMIT 1000').all();
    const { results: used } = await env.DB.prepare("SELECT id, kind, title_ar FROM products WHERE id LIKE 'u-%'").all();
    return json({ images: results.map((r) => ({ ...r, url: `/assets/${r.key}.webp`, used: used.filter((x) => x.id === r.key).map((x) => x.title_ar || x.kind) })) });
  }
  if (p === '/api/admin/image' && m === 'DELETE') {
    const key = clean(url.searchParams.get('key'), 40);
    if (await env.DB.prepare('SELECT 1 FROM products WHERE id=? AND deleted=0').bind(key).first()) return fail('in_use', 409);
    await env.DB.prepare('DELETE FROM images WHERE key=?').bind(key).run();
    return json({ ok: true });
  }
  if (p === '/api/admin/settings' && m === 'GET') {
    return json({ prices: await getSetting(env, 'prices', {}), rates: await getSetting(env, 'rates', {}), links: await getSetting(env, 'links', {}), shipping: await getSetting(env, 'shipping', {}), countries: COUNTRIES });
  }
  if (p === '/api/admin/settings' && m === 'PUT') {
    const b = await readJson(req);
    if (!b) return fail('bad_request');
    const num = (o) => Object.fromEntries(Object.entries(o || {}).filter(([k, v]) => /^[a-zA-Z]{2,15}$/.test(k) && Number(v) >= 0).map(([k, v]) => [k, Number(v)]));
    const str = (o) => Object.fromEntries(Object.entries(o || {}).filter(([k]) => /^[a-z]{2,15}$/.test(k)).map(([k, v]) => [k, clean(v, 200)]));
    const ups = [];
    if (b.prices) ups.push(['prices', num(b.prices)]);
    if (b.rates) ups.push(['rates', num(b.rates)]);
    if (b.links) ups.push(['links', str(b.links)]);
    if (b.shipping) ups.push(['shipping', Object.fromEntries(Object.keys(COUNTRIES).map((c) => { const v = b.shipping[c] || {}, f = v.fee === '' || v.fee == null ? null : Number(v.fee);
      return [c, { on: v.on ? 1 : 0, fee: f != null && f >= 0 && f < 1000 ? f : null, days: clean(v.days, 60) }]; }))]);
    await env.DB.batch(ups.map(([k, v]) => env.DB.prepare('INSERT OR REPLACE INTO settings(k,v) VALUES(?,?)').bind(k, JSON.stringify(v))));
    dropCache();
    return json({ ok: true });
  }
  if (p === '/api/admin/customers' && m === 'GET') {
    const { results } = await env.DB.prepare(
      "SELECT u.id,u.email,u.name,u.role,u.created_at,u.last_login,u.totp_on,u.google_sub IS NOT NULL g,(SELECT count(*) FROM orders o WHERE (o.user_id=u.id OR o.email=u.email) AND o.status='paid') orders,(SELECT coalesce(sum(total_cents),0) FROM orders o WHERE (o.user_id=u.id OR o.email=u.email) AND o.status='paid') spent FROM users u ORDER BY u.created_at DESC LIMIT 1000").all();
    return json({ customers: results.map((c) => ({ ...c, spent: c.spent / 100, via: c.g ? 'google' : 'email', twofa: !!c.totp_on, joined: new Date(c.created_at).toISOString(), last: c.last_login ? new Date(c.last_login).toISOString() : null })) });
  }
  if (p === '/api/admin/customers' && m === 'DELETE') {
    const id = url.searchParams.get('id');
    const u = await env.DB.prepare('SELECT role FROM users WHERE id=?').bind(id).first();
    if (!u) return fail('not_found', 404);
    if (u.role === 'admin') return fail('cannot_delete_admin', 400);
    await env.DB.prepare('DELETE FROM users WHERE id=?').bind(id).run();
    return json({ ok: true });
  }
  if (p === '/api/admin/subscribers' && m === 'GET') {
    const { results } = await env.DB.prepare('SELECT email, source, created_at FROM subscribers ORDER BY created_at DESC LIMIT 5000').all();
    return json({ subscribers: results.map((r) => ({ ...r, date: new Date(r.created_at).toISOString() })) });
  }
  if (p === '/api/admin/subscribers' && m === 'DELETE') {
    await env.DB.prepare('DELETE FROM subscribers WHERE email=?').bind(clean(url.searchParams.get('email'), 120)).run();
    return json({ ok: true });
  }
  if (p === '/api/admin/orders' && m === 'GET') {
    const { results } = await env.DB.prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 1000').all();
    return json({ orders: results.map((o) => ({ ...adminOrder(o), note: o.note || '' })) }); // the note is the owner's alone: only here and in the admin's sheet
  }
  // Ask PayPal about an order still awaiting payment: if the buyer approved it but never came back, this takes the payment and sends the files.
  if (p === '/api/admin/orders/check' && m === 'POST') {
    const b = await readJson(req);
    if (!env.PAYPAL_CLIENT_ID) return fail('payments_off', 409);
    return captureOrder(env, clean(b && b.id, 20), '', '', true);
  }
  // A printed order's parcel: printed and sent (with a tracking number, the customer is told by e-mail), or delivered.
  if (p === '/api/admin/orders/ship' && m === 'PUT') {
    const b = await readJson(req);
    if (!b || !['to_print', 'sent', 'delivered'].includes(b.status)) return fail('bad_status');
    const o = await env.DB.prepare('SELECT * FROM orders WHERE id=?').bind(clean(b.id, 20)).first();
    if (!o || !o.ship) return fail('not_found', 404);
    if (b.status !== 'to_print' && o.status !== 'paid') return fail('not_paid', 409);
    const tracking = clean(b.tracking, 120);
    await env.DB.prepare('UPDATE orders SET ship_status=?, tracking=? WHERE id=?').bind(b.status, tracking, o.id).run();
    if (b.status === 'sent' && o.ship_status !== 'sent') { try { await shippedEmail(env, { ...o, tracking }); } catch (e) { console.error('mail', e.message); } }
    return json({ ok: true });
  }
  // Delete orders: one (from its sheet) or many (ticked in the list). They leave the shop's records for good.
  if (p === '/api/admin/orders/delete' && m === 'POST') {
    const b = await readJson(req), ids = Array.isArray(b && b.ids) ? b.ids.map((x) => clean(x, 20)).filter((x) => /^MG-[A-Z0-9]{4,12}$/.test(x)).slice(0, 200) : [];
    if (!ids.length) return fail('bad_request');
    await env.DB.prepare(`DELETE FROM orders WHERE id IN (${ids.map(() => '?').join(',')})`).bind(...ids).run();
    return json({ ok: true, deleted: ids.length });
  }
  // The owner's own note on an order (never shown to the buyer)
  if (p === '/api/admin/orders/note' && m === 'PUT') {
    const b = await readJson(req), id = clean(b && b.id, 20);
    const r = await env.DB.prepare('UPDATE orders SET note=? WHERE id=?').bind(String((b && b.note) || '').slice(0, 2000), id).run();
    return r.meta && r.meta.changes ? json({ ok: true }) : fail('not_found', 404);
  }
  // Correct a printed order's delivery address (a buyer wrote to say it is wrong)
  if (p === '/api/admin/orders/address' && m === 'PUT') {
    const b = await readJson(req), o = await env.DB.prepare('SELECT ship FROM orders WHERE id=?').bind(clean(b && b.id, 20)).first();
    if (!o || !o.ship) return fail('not_found', 404);
    const a = (b && b.ship) || {}, c = String(a.country || '').toUpperCase();
    const ship = { name: clean(a.name, 80), phone: clean(a.phone, 30), country: /^[A-Z]{2}$/.test(c) ? c : JSON.parse(o.ship).country, city: clean(a.city, 60), region: clean(a.region, 60), line1: clean(a.line1, 120), line2: clean(a.line2, 120), postal: clean(a.postal, 16) };
    if (!ship.name || !ship.line1 || !ship.city) return fail('ship_address');
    await env.DB.prepare('UPDATE orders SET ship=? WHERE id=?').bind(JSON.stringify(ship), clean(b.id, 20)).run();
    return json({ ok: true });
  }
  // Send the paid order's e-mail again (the buyer lost it, or wrote from a new address that was corrected)
  if (p === '/api/admin/orders/resend' && m === 'POST') {
    const b = await readJson(req), o = await env.DB.prepare('SELECT * FROM orders WHERE id=?').bind(clean(b && b.id, 20)).first();
    if (!o) return fail('not_found', 404);
    if (o.status !== 'paid') return fail('not_paid', 409);
    await orderPaidEmails(env, { ...o, _resend: true });
    return json({ ok: true });
  }
  if (p === '/api/admin/orders' && m === 'PUT') {
    const b = await readJson(req);
    if (!b || !['paid', 'cancelled', 'refunded', 'pending'].includes(b.status)) return fail('bad_status');
    const o = await env.DB.prepare('SELECT * FROM orders WHERE id=?').bind(clean(b.id, 20)).first();
    if (!o) return fail('not_found', 404);
    if (b.status === 'paid') await markPaid(env, o, true);
    else await env.DB.prepare('UPDATE orders SET status=? WHERE id=?').bind(b.status, o.id).run();
    return json({ ok: true });
  }
  return fail('not_found', 404);
}
