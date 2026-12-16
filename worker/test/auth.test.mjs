// Run: npm run db:local && npm run dev (in another shell), then npm test
const B = process.env.API || 'http://localhost:8787', O = 'http://localhost:3000';
let jar = '';
async function call(method, path, body, extra = {}) {
  const r = await fetch(B + path, { method, redirect: 'manual',
    headers: { 'content-type': 'application/json', origin: O, cookie: jar, ...extra }, body: body ? JSON.stringify(body) : undefined });
  const sc = r.headers.get('set-cookie'); if (sc) jar = sc.split(';')[0].endsWith('=') ? '' : sc.split(';')[0];
  return { s: r.status, j: await r.json().catch(() => null) };
}
let bad = 0; const ok = (n, c) => { console.log(c ? 'ok  ' : 'FAIL', n); if (!c) bad++; };
const em = `t${Date.now()}@example.com`;
let r = await call('POST', '/api/signup', { name: 'Lina', email: em, password: 'short' }); ok('short pw rejected', r.s === 400 && r.j.error === 'password_short');
r = await call('POST', '/api/signup', { name: 'Lina', email: em, password: 'correct horse' }); ok('signup', r.s === 201 && r.j.user.email === em && !('pw_hash' in r.j.user));
r = await call('GET', '/api/me'); ok('me after signup', r.j.user?.name === 'Lina');
r = await call('POST', '/api/signup', { name: 'X', email: em, password: 'correct horse' }); ok('duplicate email', r.s === 409);
r = await call('PATCH', '/api/me', { name: 'Lina K' }); ok('rename', r.j.user.name === 'Lina K');
await call('POST', '/api/logout'); r = await call('GET', '/api/me'); ok('logged out', r.j.user === null);
r = await call('POST', '/api/login', { email: em, password: 'wrong password' }); ok('wrong pw 401', r.s === 401);
r = await call('POST', '/api/login', { email: em, password: 'correct horse' }); ok('login', r.s === 200);
r = await call('GET', '/api/me/export'); ok('export', r.j.user.email === em);
r = await call('POST', '/api/login', { email: em, password: 'x' }, { origin: 'https://evil.example' }); ok('bad origin blocked', r.s === 403);
r = await call('POST', '/api/forgot', { email: 'nobody@example.com' }); ok('forgot gives same answer for unknown email', r.j.ok === true);
r = await call('POST', '/api/reset', { token: 'nope', password: 'whatever123' }); ok('bad reset token', r.s === 400);
// password reset (recovery): the e-mailed token (returned on localhost only, DEV_CODES) sets a new password, ends every session, works once
const other = jar;
r = await call('POST', '/api/forgot', { email: em }); ok('forgot for a real account', r.j.ok === true && /^[a-f0-9]{64}$/.test(r.j.dev_token || ''));
const tok = r.j.dev_token;
r = await call('POST', '/api/reset', { token: tok, password: 'short' }); ok('reset refuses a short password', r.s === 400 && r.j.error === 'password_short');
r = await call('POST', '/api/reset', { token: tok, password: 'a brand new one' }); ok('reset with the token', r.s === 200);
r = await call('POST', '/api/reset', { token: tok, password: 'another new one' }); ok('reset token works once', r.s === 400 && r.j.error === 'token_invalid');
jar = other; r = await call('GET', '/api/me'); ok('reset ended the old session', r.j.user === null);
r = await call('POST', '/api/login', { email: em, password: 'correct horse' }); ok('old password refused after reset', r.s === 401);
r = await call('POST', '/api/login', { email: em, password: 'a brand new one' }); ok('new password signs in', r.s === 200);
// sessions: the cookie is HttpOnly, Secure, SameSite and __Host-; signing out ends it on the server too
{ const rr = await fetch(B + '/api/login', { method: 'POST', headers: { 'content-type': 'application/json', origin: O }, body: JSON.stringify({ email: em, password: 'a brand new one' }) });
  const sc = rr.headers.get('set-cookie') || ''; ok('session cookie flags', /^__Host-mg=/.test(sc) && /HttpOnly/.test(sc) && /Secure/.test(sc) && /SameSite=Lax/.test(sc) && /Path=\//.test(sc));
  const c2 = sc.split(';')[0]; await fetch(B + '/api/logout', { method: 'POST', headers: { origin: O, cookie: c2 } });
  const me2 = await (await fetch(B + '/api/me', { headers: { cookie: c2 } })).json(); ok('signed-out cookie is dead', me2.user === null); }
r = await call('DELETE', '/api/me'); ok('delete needs the password', r.s === 401 && r.j.error === 'bad_credentials');
r = await call('DELETE', '/api/me', { password: 'wrong one here' }); ok('delete refuses a wrong password', r.s === 401);
r = await call('DELETE', '/api/me', { password: 'a brand new one' }); ok('delete account', r.s === 200);
r = await call('POST', '/api/login', { email: em, password: 'a brand new one' }); ok('deleted account cannot login', r.s === 401);
r = await call('GET', '/api/auth/google'); ok('google off until configured', r.s === 503 || r.s === 302);
console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
