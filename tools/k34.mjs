// Update 34 checks: reset is saved at once, start over, undo. Run: node k34.mjs <app folder>
import 'fake-indexeddb/auto';
import { JSDOM } from 'jsdom';
import { readFileSync } from 'fs';
const APP = process.argv[2];
const dom = new JSDOM(readFileSync(APP + '/index.html', 'utf8'), { url: 'http://localhost/#/today', pretendToBeVisual: true });
const w = dom.window; const errors = [];
for (const k of ['window', 'document', 'location', 'navigator', 'HTMLElement', 'Node', 'CustomEvent', 'Event', 'getComputedStyle', 'requestAnimationFrame', 'sessionStorage', 'localStorage', 'Blob', 'FileReader']) Object.defineProperty(globalThis, k, { value: w[k] ?? globalThis[k], configurable: true, writable: true });
globalThis.CSS = { escape: s => s }; w.CSS = globalThis.CSS; globalThis.ResizeObserver = class { observe() {} disconnect() {} }; w.scrollTo = () => {}; globalThis.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = function () {};
console.error = (...a) => errors.push(a.map(x => x?.stack || String(x)).join(' '));
globalThis.fetch = async () => ({ ok: true, json: async () => ({}) });
const sleep = ms => new Promise(r => setTimeout(r, ms));
// Tiny Leaflet stand-in so the practice flow can run without a browser.
const layerObj = () => { const o = { addTo(m) { m?._added?.push?.(o); return o; }, on() { return o; }, setUrl() {}, bringToBack() {}, setStyle() { return o; }, bindTooltip() { return o; }, getBounds() { return {}; }, clearLayers() {} }; return o; };
let clickHandler; const map = { setView() { return map; }, fitBounds() {}, getZoom() { return 4; }, on(ev, f) { if (ev === 'click') clickHandler = f; }, hasLayer() { return false; }, removeLayer() {}, invalidateSize() {}, remove() {}, _added: [] };
w.L = globalThis.L = { map: () => map, tileLayer: () => layerObj(), layerGroup: () => layerObj(), circleMarker: () => layerObj(), polyline: () => layerObj(), polygon: () => layerObj() };
await import(APP + '/js/app.js'); await sleep(700);
const st = await import(APP + "/js/state.js"); w.document.querySelector(".modal-foot button")?.click(); await sleep(100);
let bad = 0; const ok = (n, c, x = '') => { console.log(c ? 'ok  ' : 'FAIL', n, x); if (!c) bad++; };
const { S, save } = await import(APP + '/js/state.js'), R = await import(APP + '/js/reset.js'), { kvGet } = await import(APP + '/js/db.js');
const seed = () => { const now = Date.now(), d = S.data; Object.assign(d.settings, { name: 'Test', target: { key: '1y', date: '2027-12-01' }, dailyMinutes: 300, knownAsked: true, aiKeys: [{ id: 'k', key: 'SECRET' }] }); d.status = { a: { s: 'known', knownAt: now }, b: { s: 'done', doneAt: now - 40 * 864e5 } }; d.attempts = [{ at: now, topicId: 'a', ok: true }, { at: now - 40 * 864e5, topicId: 'b', ok: false }]; d.mistakes = [{ at: now, q: 'x' }]; d.time = { '2026-12-01': { total: 5 } }; d.notes = [{ id: 'n' }]; return save(true); };
await seed(); await R.doReset(['answers', 'known'], 1); let k = await kvGet('state'); ok('chosen reset is on disk when it says done', k.attempts.length === 1 && !k.status.a && k.status.b && k.settings.name === 'Test');
await R.undoReset(); k = await kvGet('state'); ok('undo is on disk', k.attempts.length === 2 && !!k.status.a);
await R.doReset(R.PARTS.map(p => p.id), 'all', true); k = await kvGet('state'); ok('start over clears progress and profile', !k.attempts.length && !k.mistakes.length && !Object.keys(k.status).length && !Object.keys(k.time).filter(x => x < '2026-12-02').length && k.settings.name === '' && k.settings.target === null && k.settings.dailyMinutes === 120);
ok('notes and AI keys stay', k.notes.length === 1 && k.settings.aiKeys[0].key === 'SECRET'); ok('the undo copy holds no AI key', !JSON.stringify(await kvGet('undoReset')).includes('SECRET'));
await R.undoReset(); k = await kvGet('state'); ok('start over can be undone', k.settings.name === 'Test' && k.settings.target.key === '1y' && k.attempts.length === 2 && Object.keys(k.status).length === 2 && !(await kvGet('undoReset')));
console.log('FAILED', bad, 'errors', errors.length, errors.slice(0, 3)); process.exit(0);
