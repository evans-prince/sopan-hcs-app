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
await import(APP + '/js/app.js'); await sleep(700);
const st = await import(APP + '/js/state.js'); w.document.querySelector('.modal-foot button')?.click(); await sleep(100);
const doc = w.document;
const T = await import(APP + '/js/views/topic.js');
// Update 20: new map sets, and sliders that survive a drag.
const bad = [], ck = (n, c) => { if (!c) bad.push(n); console.log(c ? 'ok  ' : 'FAIL', n); };
const { WORLD } = await import(APP + '/js/data/world.js'), MT = await import(APP + '/js/mapteach.js'), { IDX } = await import(APP + '/js/state.js'), M = await import(APP + '/js/views/maps.js');
ck('topics exist', WORLD.every(s => IDX.nodes[s.topic]));
ck('valid positions', WORLD.every(s => s.places.every(p => Math.abs(p.ll[0]) <= 90 && Math.abs(p.ll[1]) <= 180 && (p.rings || []).flat().every(q => Math.abs(q[0]) <= 85 && Math.abs(q[1]) <= 180))));
ck('every place has a source and date', WORLD.every(s => s.places.every(p => p.info.src.url && /^\d{4}-\d\d-\d\d$/.test(p.info.src.checked))));
const near = (id, n, ll, km) => { const p = WORLD.find(s => s.id === id).places.find(x => x.name === n); return M.kmTo(ll, p) <= km; };
ck('taps land', near('w-oceans', 'Pacific Ocean', [0, -150], 0) && near('w-oceans', 'Pacific Ocean', [10, 170], 0) && near('w-oceans', 'Indian Ocean', [-20, 80], 0) && near('w-oceans', 'Atlantic Ocean', [30, -40], 0) && near('w-lakes', 'Caspian Sea', [42, 50.5], 0) && near('w-lakes', 'Lake Victoria', [-1, 33], 0) && near('w-lakes', 'Lake Baikal', [53.5, 108], 30) && near('w-seas', 'Black Sea', [43, 34], 0) && near('w-islands', 'Madagascar', [-20, 47], 0) && near('w-currents', 'Gulf Stream', [33, -77], 150));
ck('oceans do not swallow land', !near('w-oceans', 'Indian Ocean', [22, 79], 300) && !near('w-oceans', 'Atlantic Ocean', [45, 100], 300));
for (const s of WORLD) { const qs = MT.factQuestions(s.places.map(p => ({ ...p, set: s }))); const ok = qs.length >= 5 && qs.every(q => q.opts.includes(q.ans) && new Set(q.opts).size === q.opts.length && q.opts.length >= 2); ck(`${s.id}: ${s.places.length} places, ${qs.length} questions`, ok); }
const click = t => [...doc.querySelectorAll('button')].find(b => b.textContent.trim().startsWith(t))?.click();
w.localStorage.mapTheme = 'physical'; w.localStorage.mapScope = 'world'; w.location.hash = '#/maps'; await sleep(600);
ck('ocean chip on Maps', doc.body.textContent.includes('World: oceans (5)')); click('World: major lakes'); await sleep(50); ck('lake index', doc.querySelector('.feat-index')?.textContent.includes('Lake Turkana'));
[...doc.querySelectorAll('.feat-item')].find(b => b.textContent.includes('Lake Turkana')).click(); await sleep(50); ck('lake card has facts and source', /desert lake/.test(doc.querySelector('.feat-card').textContent) && /Wikipedia, Lake Turkana/.test(doc.querySelector('.feat-card').textContent));
click('Human geography'); await sleep(500); click('World: industrial centres'); await sleep(50); ck('industrial centres', doc.querySelector('.feat-index')?.textContent.includes('Ruhr'));
for (const id of ['seasons', 'tides', 'time']) { w.location.hash = '#/earth/' + id; await sleep(300); const all = [...doc.querySelectorAll('input[type=range]')]; if (!all.length) { console.log('   no slider on', id); continue; }
  for (const i of all) { const before = i.closest('label').textContent, svg0 = doc.querySelector('.earth-svg')?.outerHTML; i.value = +i.value + 20; i.dispatchEvent(new w.Event('input', { bubbles: true })); i.value = +i.value + 20; i.dispatchEvent(new w.Event('input', { bubbles: true })); ck(`${id}: "${i.getAttribute('aria-label')}" stays while dragging`, doc.contains(i) && doc.querySelector('.earth-svg').outerHTML !== svg0); } }
w.location.hash = '#/earth/seasons'; await sleep(300); { const p = doc.querySelector('.drag-pic'), i = doc.querySelector('input[type=range]'), v = i.value, ev = (t, x) => p.dispatchEvent(Object.assign(new w.Event(t), { clientX: x, pointerId: 1 })); ev('pointerdown', 100); ev('pointermove', 200); ev('pointerup', 200); ck('dragging the picture moves the date', i.value !== v); }
w.location.hash = '#/earth'; await sleep(400); { const i = [...doc.querySelectorAll('input[type=range]')].find(x => /Millions/.test(x.getAttribute('aria-label'))); i.value = 200; i.dispatchEvent(new w.Event('input', { bubbles: true })); ck('deep time slider stays', doc.contains(i) && i.closest('label').textContent.includes('200 million')); }
console.log('errors', errors.length, errors.slice(0, 3), 'failed', bad.length); process.exit(bad.length || errors.length ? 1 : 0);
