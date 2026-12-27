// Update 32 checks: India fact cards. Run: node k32.mjs <app folder>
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
const { SETS } = await import(APP + '/js/data/mapsets.js'), { WORLD } = await import(APP + '/js/data/world.js'), T = await import(APP + '/js/mapteach.js');
const ind = [...SETS, ...WORLD].filter(s => s.scope !== 'world').flatMap(s => s.places.map(p => ({ ...p, set: s }))), info = ind.map(p => [p, T.infoFor(p)]);
ok('every India and Haryana feature has facts', info.every(x => x[1]), info.filter(x => !x[1]).map(x => x[0].name).join()); ok('every card has a source', info.every(([, i]) => i.wiki || i.src?.url || i.link || i.rows));
const qs = T.factQuestions(ind.filter(p => ['ind-relief', 'ind-seas'].includes(p.set.id))); ok('fact questions valid', qs.length > 30 && qs.every(q => q.opts.includes(q.ans) && new Set(q.opts).size === q.opts.length && q.opts.length >= 3 && !/undefined|\d+ m$/.test(q.ans)), qs.length);
ok('question does not give away its answer', !qs.some(q => q.ans.toLowerCase().includes(q.place.name.toLowerCase())), qs.filter(q => q.ans.toLowerCase().includes(q.place.name.toLowerCase())).map(q => q.q).join()); console.log(qs.filter(q => /Highest/.test(q.q)).map(q => q.q + ' ' + q.ans).join(' | '));
const doc = w.document, pan = () => doc.querySelector('.map-panel'); w.location.hash = '#/maps'; await sleep(500); [...doc.querySelectorAll('[role=tab]')].find(b => b.textContent === 'India geography').click(); await sleep(100);
for (const n of ['Himalayas', 'Satpura Range', 'Bay of Bengal']) { [...pan().querySelectorAll('.feat-item')].find(x => x.textContent.startsWith(n)).click(); const t = pan().textContent; ok(n + ' card', /Worth remembering/.test(t) && /Source: /.test(t) && !/Flows through|undefined|Census of India tables/.test(t)); [...pan().querySelectorAll('button')].find(b => b.textContent === 'Back to all').click(); }
console.log('FAILED', bad, 'errors', errors.length, errors.slice(0, 3)); process.exit(0);
