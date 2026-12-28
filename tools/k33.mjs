// Update 33 checks: About page, reports, donation box, first steps. Run: node k33.mjs <app folder>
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
const doc = w.document, main = () => doc.querySelector('#main'), go = async x => { w.location.hash = '#/' + x; await sleep(500); }, { MAKER } = await import(APP + '/js/config.js'), A = await import(APP + '/js/about.js');
const setMaker = { ...MAKER }; ok('config: empty or valid', (!setMaker.email || A.canReport()) && (!setMaker.upiId || A.canDonate()) && !/\d{10}/.test(setMaker.upiId), JSON.stringify(setMaker));
await go('today'); ok('first steps for a new user', /Three first steps/.test(main().textContent) && !!main().querySelector('a[href="#/about"]'));
MAKER.email = MAKER.upiId = ''; await go('about'); ok('about page, buttons hidden when empty', /Not an official app/.test(main().textContent) && /Your privacy/.test(main().textContent) && !main().querySelector('#support') && !/Report a mistake/.test(main().textContent));
MAKER.email = 'test@example.com'; MAKER.upiId = 'test@okbank'; MAKER.upiName = 'Test'; await go('today'); await go('about'); await sleep(300);
ok('donation box with QR', main().querySelector('#support img')?.src.startsWith('data:image/gif') && /stays free/.test(main().textContent), A.upiLink()); [...main().querySelectorAll('button')].find(b => b.textContent === 'Report a mistake').click(); await sleep(50); ok('report window', /mistake/i.test(doc.querySelector('.modal-wrap')?.textContent || '') && /General report/.test(doc.querySelector('.modal-wrap textarea').value)); doc.querySelector('.modal-wrap').remove();
await go('quiz/csat-num'); main().querySelector('.opt').click(); await sleep(100); const b = [...main().querySelectorAll('button')].find(x => x.textContent === 'Report a mistake'); ok('button on a question', !!b); b.click(); await sleep(50); ok('question id in the report', /Id: cs24-|Id: /.test(doc.querySelector('.modal-wrap textarea').value)); doc.querySelector('.modal-wrap').remove();
await go('maps'); [...doc.querySelectorAll('.map-panel .feat-item')][0].click(); ok('button on a map card', /Report a mistake/.test(doc.querySelector('.map-panel').textContent));
MAKER.upiId = '9876543210'; ok('bad UPI ID shows nothing', !A.canDonate());
console.log('FAILED', bad, 'errors', errors.length, errors.slice(0, 3)); process.exit(0);
