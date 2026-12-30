// Sopan sign-in and sync (update 35). A Cloudflare Worker with a D1 database, made to stay inside the free plan.
// It keeps: a scrambled Google account number, scrambled session tokens and one saved copy of the user's progress. It does not keep names or emails.
// Secrets GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and PEPPER are set with `wrangler secret put`, never written in a file.
const MAX = 1400000, DAY = 86400000, SESSION_DAYS = 90;
const enc = new TextEncoder();
const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const rand = () => b64u(crypto.getRandomValues(new Uint8Array(32)));
const sha = async s => b64u(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const TOKEN = /^[\w-]{43}$/;

function cors(env, req) { const o = req.headers.get('Origin'); return o === env.APP_ORIGIN ? { 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE', 'Access-Control-Max-Age': '86400', Vary: 'Origin' } : { Vary: 'Origin' }; }
const json = (o, status, h) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...h } });
const go = url => new Response(null, { status: 302, headers: { Location: url, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } });

// The Windows and Mac apps sign in through the normal browser, which then hands over to the app.
const toApp = x => new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Sopan</title><body style="font:18px/1.6 system-ui;text-align:center;padding:15vh 20px"><h1>Almost done</h1><p>Your browser will ask to open Sopan. Choose Open.</p><p><a href="sopan://account/${x}">Open Sopan</a></p><p>You can close this page afterwards.</p><script>location.href='sopan://account/${x}'</script></body></html>`, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } });

async function user(req, env) {
  const t = (req.headers.get('Authorization') || '').replace(/^Bearer /, ''); if (!TOKEN.test(t)) return null;
  const hash = await sha(t), row = await env.DB.prepare('SELECT uid FROM sessions WHERE hash = ? AND expires > ?').bind(hash, Date.now()).first();
  return row && { uid: row.uid, hash };
}

async function login(url, env) {
  const challenge = url.searchParams.get('challenge') || ''; if (!TOKEN.test(challenge)) return new Response('Open this from the app.', { status: 400 });
  const state = rand(), now = Date.now();
  await env.DB.batch([env.DB.prepare('DELETE FROM logins WHERE expires < ?').bind(now), env.DB.prepare('DELETE FROM sessions WHERE expires < ?').bind(now),
    env.DB.prepare('INSERT INTO logins (id, kind, challenge, expires) VALUES (?, ?, ?, ?)').bind(await sha(state), url.searchParams.get('to') === 'app' ? 'app' : 'state', challenge, now + 10 * 60000)]);
  return go('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, redirect_uri: url.origin + '/callback', response_type: 'code', scope: 'openid email', state, prompt: 'select_account' }));
}

async function callback(url, env) {
  let desk = false; const back = x => desk ? toApp(x) : go(env.APP_URL + '#/account/' + x), state = url.searchParams.get('state') || '', code = url.searchParams.get('code');
  const row = TOKEN.test(state) && await env.DB.prepare("DELETE FROM logins WHERE id = ? AND kind IN ('state', 'app') AND expires > ? RETURNING challenge, kind").bind(await sha(state), Date.now()).first();
  if (!row) return back('expired'); desk = row.kind === 'app'; if (!code) return back('cancelled');
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ code, client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: url.origin + '/callback', grant_type: 'authorization_code' }) });
  if (!r.ok) return back('failed');
  // The ID token comes straight from Google over HTTPS, so its signature need not be checked again; who it was made for is checked.
  let who; try { const p = (await r.json()).id_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'); who = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(p), c => c.charCodeAt(0)))); } catch { return back('failed'); }
  if (who.aud !== env.GOOGLE_CLIENT_ID || !/^(https:\/\/)?accounts\.google\.com$/.test(who.iss) || who.exp * 1000 < Date.now() || !who.sub) return back('failed');
  const uid = await sha(env.PEPPER + '|' + who.sub), now = Date.now();
  if (!await env.DB.prepare('SELECT 1 AS x FROM users WHERE uid = ?').bind(uid).first()) {
    const n = (await env.DB.prepare('SELECT COUNT(*) AS n FROM users').first()).n; if (n >= +(env.MAX_USERS || 500)) return back('full'); // keeps the free storage from filling up
    await env.DB.prepare('INSERT OR IGNORE INTO users (uid, created) VALUES (?, ?)').bind(uid, now).run();
  }
  const once = rand(); // swapped by the app for a session; useless without the secret that the app kept
  await env.DB.prepare('INSERT INTO logins (id, kind, challenge, uid, email, expires) VALUES (?, ?, ?, ?, ?, ?)').bind(await sha(once), 'code', row.challenge, uid, String(who.email || ''), now + 2 * 60000).run();
  return back(once);
}

async function api(req, url, env, h) {
  const at = req.method + ' ' + url.pathname;
  if (at === 'POST /session') {
    let b; try { b = await req.json(); } catch { return json({ error: 'bad' }, 400, h); }
    if (!TOKEN.test(b?.code) || !TOKEN.test(b?.verifier)) return json({ error: 'bad' }, 400, h);
    const row = await env.DB.prepare("DELETE FROM logins WHERE id = ? AND kind = 'code' AND expires > ? RETURNING challenge, uid, email").bind(await sha(b.code), Date.now()).first();
    if (!row || row.challenge !== await sha(b.verifier)) return json({ error: 'expired' }, 401, h);
    const token = rand(); await env.DB.prepare('INSERT INTO sessions (hash, uid, expires) VALUES (?, ?, ?)').bind(await sha(token), row.uid, Date.now() + SESSION_DAYS * DAY).run();
    return json({ token, email: row.email }, 200, h);
  }
  const u = await user(req, env); if (!u) return json({ error: 'signin' }, 401, h);
  if (at === 'GET /data') { const d = await env.DB.prepare('SELECT rev, updated, body FROM data WHERE uid = ?').bind(u.uid).first(); return json(d || { rev: 0 }, 200, h); }
  if (at === 'GET /rev') { const d = await env.DB.prepare('SELECT rev, updated FROM data WHERE uid = ?').bind(u.uid).first(); return json(d || { rev: 0 }, 200, h); }
  if (at === 'PUT /data') {
    if (+req.headers.get('Content-Length') > MAX) return json({ error: 'big' }, 413, h);
    const rev = +url.searchParams.get('rev'), body = await req.text(), now = Date.now();
    if (!Number.isInteger(rev) || rev < 0 || !body) return json({ error: 'bad' }, 400, h); if (body.length > MAX) return json({ error: 'big' }, 413, h);
    // Saved only if nobody else saved since this device last looked, so one device cannot silently overwrite another.
    const r = rev === 0 ? await env.DB.prepare('INSERT OR IGNORE INTO data (uid, rev, updated, body) VALUES (?, 1, ?, ?)').bind(u.uid, now, body).run()
      : await env.DB.prepare('UPDATE data SET rev = rev + 1, updated = ?, body = ? WHERE uid = ? AND rev = ?').bind(now, body, u.uid, rev).run();
    return r.meta.changes ? json({ rev: rev + 1, updated: now }, 200, h) : json({ error: 'changed' }, 409, h);
  }
  if (at === 'POST /logout') { await env.DB.prepare('DELETE FROM sessions WHERE hash = ?').bind(u.hash).run(); return json({ ok: true }, 200, h); }
  if (at === 'DELETE /account') { await env.DB.batch(['data', 'sessions', 'logins', 'users'].map(t => env.DB.prepare(`DELETE FROM ${t} WHERE uid = ?`).bind(u.uid))); return json({ ok: true }, 200, h); }
  return json({ error: 'none' }, 404, h);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), h = cors(env, req);
    try {
      if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
      if (req.method === 'GET' && url.pathname === '/') return new Response('Sopan sync is running.');
      if (req.method === 'GET' && url.pathname === '/login') return await login(url, env);
      if (req.method === 'GET' && url.pathname === '/callback') return await callback(url, env);
      return await api(req, url, env, h);
    } catch (e) { console.error(e?.message); return json({ error: 'server' }, 500, h); }
  },
};
