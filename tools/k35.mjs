// Update 35 checks: install page, store details, sign-in off and on, map start-up bug. Run: node k35.mjs <app folder>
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
const { existsSync, statSync } = await import('fs'), rd = f => readFileSync(APP + '/' + f, 'utf8'), m = JSON.parse(rd('manifest.webmanifest')), I = await import(APP + '/js/install.js'), Y = await import(APP + '/js/sync.js'), { SYNC } = await import(APP + '/js/config.js');
ok('store details', m.id === '/sopan-hcs-app/' && m.description && [...m.icons, ...m.screenshots].every(x => existsSync(APP + '/' + x.src))); ok('no start-up variables leak (broke the map library)', /<script>\(function \(\) \{ try \{ var L/.test(rd('index.html')) && /window\.L\?\.map/.test(rd('js/views/maps.js')));
ok('device guess', I.device('Mozilla/5.0 (iPhone; CPU', 5) === 'iphone' && I.device('Mozilla/5.0 (Macintosh; Intel', 5) === 'ipad' && I.device('Mozilla/5.0 (Macintosh; Intel', 0) === 'mac' && I.device('Mozilla/5.0 (Linux; Android 15', 5) === 'android' && I.device('Mozilla/5.0 (Windows NT 10.0', 10) === 'windows');
const FILES = rd('sw.js'); ok('offline list', ['js/sync.js', 'js/install.js', 'js/views/account.js', 'js/views/install.js', 'privacy.html'].every(f => FILES.includes("'" + f + "'") && existsSync(APP + '/' + f)));
ok('no secret in the server files', !/GOCSPX|client_secret\s*=|[0-9]{6,}-[a-z0-9]+\.apps/i.test(rd('server/wrangler.toml') + rd('server/src/index.js') + rd('server/README.md')) && (!SYNC.url || Y.canSync()));
const doc = w.document, go = async x => { w.location.hash = '#/' + x; await sleep(500); }, txt = () => doc.querySelector('#main').textContent; await go('install'); ok('install page and downloads', /iPhone/.test(txt()) && [...doc.querySelectorAll('#main a[href*="/releases/download/v"]')].length >= 3 && /Windows/.test(txt()) && /Android/.test(txt()));
const was = SYNC.url; SYNC.url = ''; await go('today'); await go('account'); ok('sign-in hidden while off', /not switched on/.test(txt())); await go('about'); ok('privacy text without sign-in', !/Cloudflare/.test(txt())); SYNC.url = 'https://x.workers.dev'; await go('account'); ok('sign-in offered when on', /Sign in with Google/.test(txt())); await go('about'); ok('privacy text with sign-in', /Cloudflare/.test(txt())); SYNC.url = was;
globalThis.Blob = (await import('node:buffer')).Blob; const { S } = await import(APP + '/js/state.js'); S.data.settings.aiKeys = [{ key: 'SECRET' }]; S.data.settings.ytKey = 'YT'; const back = await Y.unpack(await Y.pack(S.data)); ok('keys never leave', !/SECRET|"YT"/.test(JSON.stringify(back)) && back.questions.length === S.data.questions.length);
console.log('FAILED', bad, 'errors', errors.length, errors.slice(0, 3)); process.exit(0);
