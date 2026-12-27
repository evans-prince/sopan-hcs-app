// Update 31 checks: India boundary, redrawn ranges, maps page. Run: node k31.mjs <app folder>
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
const { HUMAN } = await import(APP + '/js/data/human.js'), { INDIA_LINE } = await import(APP + '/js/data/indialine.js'), { SETS } = await import(APP + '/js/data/mapsets.js'), M = await import(APP + '/js/views/maps.js'), T = await import(APP + '/js/mapteach.js');
const area = rings => ({ kind: 'area', rings }), inn = (ll, rings) => M.kmTo(ll, area(rings)) === 0, st1 = n => HUMAN.states.find(s => s.name === n).rings, rel = n => SETS.find(s => s.id === 'ind-relief').places.find(p => p.name === n).rings;
ok('Gilgit, Skardu, Aksai Chin in Ladakh and India', [[35.92, 74.31], [35.3, 75.63], [35.1, 79.6]].every(p => inn(p, st1('Ladakh')) && inn(p, INDIA_LINE)));
ok('Muzaffarabad, Mirpur, Srinagar in J&K and India', [[34.37, 73.47], [33.15, 73.8], [34.08, 74.8]].every(p => inn(p, st1('Jammu and Kashmir')) && inn(p, INDIA_LINE)));
ok('Tawang in Arunachal; Lahore, Lhasa, Dhaka outside', inn([27.59, 91.87], st1('Arunachal Pradesh')) && [[31.55, 74.34], [29.65, 91.1], [23.8, 90.4]].every(p => !inn(p, INDIA_LINE)));
ok('Pakistan and China shapes do not cover Kashmir', ['Pakistan', 'China'].every(n => { const r = HUMAN.countries.find(c => c.name === n).rings; return !inn([35.92, 74.31], r) && !inn([35.1, 79.3], r); }));
ok('Aravalli: Abu, Ajmer, Alwar, Delhi in; Jodhpur out', [[24.65, 72.78], [26.45, 74.64], [27.5, 76.5], [28.68, 77.2]].every(p => inn(p, rel('Aravalli Range'))) && !inn([26.28, 73.02], rel('Aravalli Range')));
ok('Srinagar in the Kashmir Valley, Jammu not', inn([34.08, 74.8], rel('Kashmir Valley')) && !inn([32.73, 74.87], rel('Kashmir Valley')));
const ports = SETS.find(s => s.id === 'ind-ports'), air = SETS.find(s => s.id === 'ind-air'); ok('new ports and airports have facts', ports.places.length === 15 && air.places.length === 15 && [...ports.places.map(p => ({ ...p, set: ports })), ...air.places.map(p => ({ ...p, set: air }))].every(p => T.infoFor(p)));
const doc = w.document, pan = () => doc.querySelector('.map-panel'), tab = n => [...doc.querySelectorAll('[role=tab]')].find(b => b.textContent === n).click(), b = n => [...pan().querySelectorAll('button')].find(x => x.textContent === n);
w.location.hash = '#/maps'; await sleep(500); tab('India geography'); for (const t of ['Human geography', 'Government, buildings and people']) { tab(t); await sleep(500); b('Tap where it is').click(); b('Show me').click(); ok(t + ': Show me works on states', !!b('Next')); b('Next').click(); }
tab('Physical geography'); await sleep(100); [...pan().querySelectorAll('.feat-item')].find(x => /^Aravalli/.test(x.textContent)).click(); ok('dated Aravalli note with sources', /As of 8 Dec 2026/.test(pan().textContent) && pan().querySelectorAll('.map-news a').length === 2);
console.log('FAILED', bad, 'errors', errors.length, errors.slice(0, 3)); process.exit(0);
