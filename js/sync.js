// Optional sign-in and sync (update 35). Off until SYNC.url in js/config.js is filled in. The server is in server/.
// AI keys and uploaded files never leave the device. One copy per user; if two devices both changed, the user chooses.
import { S, replaceAll, save, today } from './state.js';
import { kvGet, kvSet } from './db.js';
import { h, modal, toast } from './ui.js';
import { SYNC } from './config.js';
export const canSync = () => /^https:\/\/[\w.-]+$|^http:\/\/localhost:\d+$/.test(SYNC.url);
export const me = { on: false, email: '', at: 0, note: '' };
const tell = note => { if (note !== undefined) me.note = note; document.dispatchEvent(new CustomEvent('sync-change')); };
let acc = null, busy = null; // acc: { token, email, rev, seen, sent, at }
const keep = async x => { acc = x; await kvSet('sync', x); Object.assign(me, { on: !!x, email: x?.email || '', at: x?.at || 0 }); };

const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const sha = async s => b64u(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const clean = d => ({ ...d, settings: { ...d.settings, aiKeys: [], geminiKey: '', ytKey: '' } });
const flat = o => JSON.stringify(o, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a < b ? -1 : 1)) : v); // same data, same text, whatever the order
// "seen" ignores what the app changes by itself (clock, attendance, today's plan, prompts), so a running timer alone never causes a conflict.
const marks = async d => { const c = clean(d), { time, attendance, timerPaused, plan, prompts, ...work } = c; return { seen: await sha(flat(work)), sent: await sha(flat(c)) }; };
const pipe = async (data, T) => new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(T)).arrayBuffer());
export async function pack(d) { const b = await pipe(JSON.stringify(clean(d)), new CompressionStream('gzip')); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); }
export async function unpack(t) { const o = JSON.parse(new TextDecoder().decode(await pipe(Uint8Array.from(atob(t), c => c.charCodeAt(0)), new DecompressionStream('gzip')))); if (!o || typeof o !== 'object' || !o.settings || !o.status) throw new Error('The saved copy could not be read.'); return o; }
// Today's study minutes from this device are kept if they are the larger number, so a download does not lose them.
function bothToday(d) {
  const k = today(), a = S.data.time?.[k], b = d.time?.[k], big = (x = {}, y = {}) => Object.fromEntries([...new Set([...Object.keys(x), ...Object.keys(y)])].map(i => [i, Math.max(x[i] || 0, y[i] || 0)]));
  if (a) (d.time ||= {})[k] = { ...b, ...a, app: Math.max(a.app || 0, b?.app || 0), ctx: big(a.ctx, b?.ctx) };
}
function put(d) { const s = S.data.settings; replaceAll({ ...d, settings: { ...s, ...d.settings, aiKeys: s.aiKeys || [], geminiKey: '', ytKey: s.ytKey || '' } }); }
const blank = d => !Object.keys(d.status).length && !d.attempts.length && !d.notes.length && !d.cards.length && !d.books.length && !(d.mistakes || []).length;

async function call(method, path, body) {
  let r; try { r = await fetch(SYNC.url + path, { method, body, headers: acc ? { Authorization: 'Bearer ' + acc.token } : {} }); } catch { throw Object.assign(new Error('No connection. Your work is safe on this device.'), { soft: true }); }
  if (r.status === 401) { if (acc) await keep(null); throw new Error('Please sign in again.'); }
  const j = await r.json().catch(() => ({})); if (r.status === 409) return { changed: true };
  if (!r.ok) throw new Error(r.status === 413 ? 'Your data is too big to sync. Use a backup file instead.' : r.status === 429 || r.status >= 500 ? 'The sync service is busy or over its free limit. Try again later.' : 'Sync did not work.');
  return j;
}
export async function signIn() {
  const v = b64u(crypto.getRandomValues(new Uint8Array(32))); localStorage.syncV = v; await save(true);
  if (/SopanDesktop/.test(navigator.userAgent)) toast('Finish signing in in your browser. It brings you back here.', 7000);
  location.href = SYNC.url + '/login?challenge=' + await sha(v);
}
const WHY = { expired: 'That sign-in ran out of time. Try again.', cancelled: 'Sign-in was cancelled.', failed: 'Google sign-in did not work. Try again.', full: 'Sign-in is full for now, because this is a small free service. The app still works fully without it.' };
export async function finish(code) {
  const v = localStorage.syncV; delete localStorage.syncV; if (WHY[code]) throw new Error(WHY[code]);
  if (!v) throw new Error('Sign-in finished in a different window. Open the app and sign in there.');
  const j = await call('POST', '/session', JSON.stringify({ code, verifier: v }));
  await keep({ token: j.token, email: j.email, rev: 0, seen: '', sent: '', at: 0 }); await sync(true);
}
async function upload(rev) {
  const d = JSON.parse(JSON.stringify(S.data)), m = await marks(d), r = await call('PUT', '/data?rev=' + rev, await pack(d));
  if (r.changed) return false; await keep({ ...acc, ...m, rev: r.rev, at: r.updated }); return true;
}
async function download() {
  const r = await call('GET', '/data'); if (!r.body) return; const d = await unpack(r.body);
  if (!blank(S.data)) await kvSet('syncOld', { at: Date.now(), what: 'this device', state: clean(S.data) });
  bothToday(d); put(d); await keep({ ...acc, ...await marks(S.data), rev: r.rev, at: r.updated });
}
const choose = when => new Promise(res => modal('Two different copies', h('div', {}, h('p', {}, `Your online copy was saved ${new Date(when).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}. This device also has work that is not in it.`), h('p', {}, 'Which one do you want on all your devices? The other one is kept on this device, so you can bring it back from the Account page.')),
  [{ label: 'Decide later', on: () => res('') }, { label: 'Use the online copy', on: () => res('online') }, { label: 'Keep this device', primary: true, on: () => res('here') }]));
export const sync = ask => busy ||= run(ask).catch(e => { tell(e.message); if (ask && !e.soft) toast(e.message, 4000); }).finally(() => { busy = null; });
async function run(ask) {
  if (!canSync() || !acc) return;
  const top = await call('GET', '/rev'), m = await marks(S.data);
  if (top.rev === acc.rev) { if (m.sent !== acc.sent && !await upload(top.rev)) return tell('Another device just saved. Tap Sync now.'); }
  else if (!top.rev) await upload(0);
  else if (m.seen === acc.seen || blank(S.data)) { await download(); toast('Your latest progress is here.'); }
  else {
    if (!ask) return tell('This device and your online copy are different. Tap Sync now to choose.');
    if (document.querySelector('.modal-wrap')) return tell('Close the open window, then tap Sync now.');
    const pick = await choose(top.updated); if (!pick) return tell('Not synced yet. Tap Sync now when you are ready.');
    if (pick === 'online') await download(); else { const r = await call('GET', '/data'); if (r.body) await kvSet('syncOld', { at: Date.now(), what: 'the online copy', state: await unpack(r.body) }); if (!await upload(r.rev)) return tell('Another device just saved. Tap Sync now.'); }
  }
  tell('');
}
export const oldCopy = () => kvGet('syncOld').catch(() => null);
export async function bringBack() { const o = await oldCopy(); if (!o) return; const now = clean(S.data); put(o.state); await save(true); await kvSet('syncOld', { at: Date.now(), what: 'this device', state: now }); await sync(true); }
export async function signOut() { await sync(); try { await call('POST', '/logout'); } catch {} await keep(null); tell(''); }
export async function deleteOnline() { await call('DELETE', '/account'); await keep(null); tell(''); }
export async function startSync() {
  if (!canSync()) return; const x = await kvGet('sync').catch(() => null); if (!x?.token) return; await keep(x); tell();
  let away = 0; document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { away = Date.now(); sync(); } else if (Date.now() - away > 120000) sync(); });
  setInterval(() => { if (document.visibilityState === 'visible') sync(); }, 300000); window.addEventListener('online', () => sync()); await sync();
}
