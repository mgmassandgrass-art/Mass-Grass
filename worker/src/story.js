// The story page's editor (Dec 2026). The admin edits each step of Farah's story (title, place line, text, photos with their alt
// text, in both languages), its order, adds and removes steps. Settings: story_draft (being edited) and story_live (what visitors
// see). "Preview" shows the draft at /farahs-story?preview=1 to the signed-in admin only; "Publish" copies the draft to live and
// keeps a version (the last 10 are kept, any can be brought back into the draft). With nothing published the page shows the
// chapters built into it (web/story.html); a first draft starts from the map version of the story (web/story-map.html).
import { json, fail, readJson } from './util.js';

const MOODS = new Set(['calm', 'happy', 'joy', 'worried', 'sad']);
const KEEP = 10, MAX_STEPS = 40, MAX_PHOTOS = 6;
const getS = async (env, k) => { const r = await env.DB.prepare('SELECT v FROM settings WHERE k=?').bind(k).first(); try { return r ? JSON.parse(r.v) : null; } catch { return null; } };
const putS = (env, k, v) => env.DB.prepare('INSERT OR REPLACE INTO settings(k,v) VALUES(?,?)').bind(k, JSON.stringify(v));

// plain text only: no tags, no control characters (the page writes it as text, never as HTML)
const txt = (s, n) => String(s ?? '').replace(/[\u0000-\u0008\u000b-\u001f<>]/g, '').replace(/\r\n?/g, '\n').trim().slice(0, n);
const pair = (o, n) => ({ en: txt(o && o.en, n), ar: txt(o && o.ar, n) });
// a picture of the site (assets/x.webp) or one the admin uploaded (assets/u-xxxx.webp); nothing from elsewhere
const SRC = /^assets\/[\w-]{1,60}(\/[\w-]{1,60})?\.(webp|jpg|png)$/;

export function cleanStory(b) {
  if (!b || !Array.isArray(b.steps)) return null;
  if (b.steps.length > MAX_STEPS) return null;
  const ids = new Set();
  const steps = [];
  for (const s of b.steps) {
    if (!s || typeof s !== 'object') return null;
    let id = String(s.id || '').replace(/[^a-z0-9-]/g, '').slice(0, 20) || 's' + Math.random().toString(36).slice(2, 8);
    while (ids.has(id)) id += 'x';
    ids.add(id);
    const photos = [];
    for (const p of (Array.isArray(s.photos) ? s.photos : []).slice(0, MAX_PHOTOS)) {
      const src = String(p && p.src || '').replace(/^\/+/, '').split('?')[0];
      if (!SRC.test(src)) return null;
      photos.push({ src, alt_en: txt(p.alt_en, 200), alt_ar: txt(p.alt_ar, 200) });
    }
    const m = s.map && typeof s.map === 'object' ? s.map : {};
    const f = (Array.isArray(m.f) ? m.f : []).map((x) => String(x).replace(/[^a-z0-9-]/g, '').slice(0, 20)).filter(Boolean).slice(0, 6);
    const map = f.length ? { f, mood: MOODS.has(m.mood) ? m.mood : 'calm', dark: Math.max(0, Math.min(1, Number(m.dark) || 0)), bombed: m.bombed ? String(m.bombed).replace(/[^a-z0-9-]/g, '').slice(0, 20) : null } : null;
    const step = { id, title: pair(s.title, 140), tag: pair(s.tag, 80), text: pair(s.text, 2000), photos, map };
    if (!step.title.en && !step.title.ar && !step.text.en && !step.text.ar) return null; // a step says something
    steps.push(step);
  }
  return { steps };
}

// ---------- the chapters built into the page (the first draft, and what visitors see before anything is published) ----------
const ent = (s) => String(s || '').replace(/<[^>]*>/g, '').replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (m, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' }[e]))
  .replace(/[<>]/g, '').replace(/\s+/g, ' ').trim();
const attr = (tag, name) => { const m = tag.match(new RegExp(`\\s${name}="([^"]*)"`)); return m ? ent(m[1]) : ''; };
function field(html, re) { const m = html.match(re); return m ? { en: ent(m[2]), ar: attr(m[1], 'data-ar') || ent(m[2]) } : { en: '', ar: '' }; }
export function parseBuilt(page, script) {
  let SD = null;
  try { const m = (script || '').match(/const SD=(\{[\s\S]*?\});\n/); SD = m ? JSON.parse(m[1]) : null; } catch { SD = null; }
  const arts = (page || '').match(/<article class="ch"[\s\S]*?<\/article>/g) || [];
  return { steps: arts.map((a, i) => {
    const imgs = [...a.matchAll(/<img\b[^>]*>/g)].map((x) => x[0]).filter((t) => !/class="[^"]*\btape\b/.test(t));
    const sd = SD && SD.steps && SD.steps[i];
    return { id: 's' + String(i + 1).padStart(2, '0'), title: field(a, /<h2([^>]*)>([\s\S]*?)<\/h2>/), tag: field(a, /<p class="tag">[\s\S]*?<span([^>]*)>([\s\S]*?)<\/span>/),
      text: field(a, /<p class="tx"([^>]*)>([\s\S]*?)<\/p>/),
      photos: imgs.map((t) => ({ src: attr(t, 'src').replace(/^\/+/, '').split('?')[0], alt_en: attr(t, 'alt'), alt_ar: attr(t, 'data-ar-alt') })).filter((p) => SRC.test(p.src)),
      map: sd && Array.isArray(sd.f) ? { f: sd.f, mood: sd.mood || 'calm', dark: sd.dark || 0, bombed: sd.bombed || null } : null };
  }) };
}
async function built(env, origin) {
  try {
    const [pg, js] = await Promise.all([env.ASSETS.fetch(new Request(origin + '/story-map')), env.ASSETS.fetch(new Request(origin + '/assets/js/story.js'))]);
    const s = cleanStory(parseBuilt(pg.ok ? await pg.text() : '', js.ok ? await js.text() : ''));
    return s && s.steps.length ? s : { steps: [] };
  } catch (e) { console.error('story built', e.message); return { steps: [] }; }
}
// places on the map (the editor offers them for a step's "where is Farah")
async function places(env, origin) {
  try { const r = await env.ASSETS.fetch(new Request(origin + '/assets/js/story.js')); const m = (await r.text()).match(/const SD=(\{[\s\S]*?\});\n/); const SD = m ? JSON.parse(m[1]) : {};
    return Object.entries(SD.places || {}).map(([id, p]) => ({ id, en: p.name && p.name.en, ar: p.name && p.name.ar })); } catch { return []; }
}

// What the story page carries (a JSON block in the page): the live copy, or the draft for the admin's preview; null = the built-in page.
export async function storyFor(env, url, admin) {
  if (url.searchParams.get('preview') === '1' && admin) { const d = await getS(env, 'story_draft'); if (d) return { ...d, preview: true }; }
  return await getS(env, 'story_live');
}

export async function storyAdmin(env, req, url, p, who) {
  if (!p.startsWith('/api/admin/story')) return null;
  const m = req.method, origin = url.origin;
  if (p === '/api/admin/story' && m === 'GET') {
    const [draft, live, { results: versions }] = await Promise.all([getS(env, 'story_draft'), getS(env, 'story_live'),
      env.DB.prepare('SELECT id, at, by, json_array_length(json_extract(data, \'$.steps\')) n FROM story_versions ORDER BY id DESC LIMIT ?').bind(KEEP).all()]);
    const base = draft || live || (await built(env, origin));
    return json({ draft: base, saved: !!draft, live: !!live, published_at: live && live.at || null, changed: !!draft && JSON.stringify(draft.steps) !== JSON.stringify(live && live.steps),
      versions, places: await places(env, origin) });
  }
  if (p === '/api/admin/story' && m === 'PUT') {
    const s = cleanStory(await readJson(req));
    if (!s) return fail('bad_story');
    await putS(env, 'story_draft', { ...s, at: Date.now() }).run();
    return json({ ok: true, draft: s });
  }
  if (p === '/api/admin/story/publish' && m === 'POST') {
    const d = await getS(env, 'story_draft');
    if (!d || !d.steps || !d.steps.length) return fail('no_draft', 409);
    const live = { steps: d.steps, at: Date.now() };
    await env.DB.batch([putS(env, 'story_live', live),
      env.DB.prepare('INSERT INTO story_versions(at,by,data) VALUES(?,?,?)').bind(live.at, String(who || '').slice(0, 120), JSON.stringify({ steps: d.steps })),
      env.DB.prepare('DELETE FROM story_versions WHERE id NOT IN (SELECT id FROM story_versions ORDER BY id DESC LIMIT ?)').bind(KEEP)]);
    return json({ ok: true, at: live.at });
  }
  // a version back into the draft (publish it to make it live)
  if (p === '/api/admin/story/restore' && m === 'POST') {
    const b = await readJson(req), id = parseInt(b && b.id);
    const v = id ? await env.DB.prepare('SELECT data FROM story_versions WHERE id=?').bind(id).first() : null;
    if (!v) return fail('not_found', 404);
    await putS(env, 'story_draft', { ...JSON.parse(v.data), at: Date.now() }).run();
    return json({ ok: true });
  }
  // the draft is thrown away (the editor starts again from what is live, or from the page itself)
  if (p === '/api/admin/story/draft' && m === 'DELETE') { await env.DB.prepare("DELETE FROM settings WHERE k='story_draft'").run(); return json({ ok: true }); }
  // the page goes back to the chapters built into it (versions are kept)
  if (p === '/api/admin/story/live' && m === 'DELETE') { await env.DB.prepare("DELETE FROM settings WHERE k='story_live'").run(); return json({ ok: true }); }
  return fail('not_found', 404);
}
