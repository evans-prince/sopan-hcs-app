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
const D = await import(APP + '/js/views/drill.js');
console.log('A modes:', ['csat-num', 'csat-comp', 'csat-int', 'pol-1', 'gma-1'].map(t => t + '=' + D.modeOf(t)).join(' '));
// opening a practice-first topic goes to the drill
const P = await import(APP + '/js/preview.js'); await P.openTopic('csat-num'); await sleep(400);
const doc = w.document; console.log('B hash after openTopic:', w.location.hash, '|', doc.querySelector('h1')?.textContent);
const stage = () => doc.querySelector('.drill-q');
console.log('C question:', stage().querySelector('h3').textContent.slice(0, 90), '| options', stage().querySelectorAll('.opt').length, '| clock', stage().querySelector('.drill-clock').textContent);
[...stage().querySelectorAll('button')].find(b => b.textContent === 'Hint').click(); console.log('D hint:', stage().querySelector('.hint')?.textContent.slice(0, 70));
// answer wrong on purpose
const right = st.S.data; const qtext = stage().querySelector('h3').textContent;
const opts = [...stage().querySelectorAll('.opt')];
opts[0].click(); await sleep(30);
console.log('E result:', stage().querySelector('.good-text,.warn-text:not(.small)')?.textContent.slice(0, 80), '| worked steps', stage().querySelectorAll('.worked li').length, '| method shown', !!stage().querySelector('.method-card'));
console.log('F stats saved:', JSON.stringify(st.S.data.drill));
for (let i = 0; i < 30; i++) { [...stage().querySelectorAll('button')].find(b => b.textContent === 'Next question').click(); await sleep(5); stage().querySelector('.opt').click(); await sleep(5); }
console.log('G after 31 answers, types tried:', Object.keys(st.S.data.drill).length, '| suggested chip:', doc.querySelector('.set-chips .chip').textContent);
console.log('H stats rows:', [...doc.querySelectorAll('.drill-stats tbody tr')].map(r => r.textContent).slice(0, 3).join(' || '));
// choose a type
[...doc.querySelectorAll('.set-chips .chip')].find(b => b.textContent === 'Time and work').click(); await sleep(30); console.log('I chosen type question:', stage().querySelector('.k').textContent, '|', stage().querySelector('h3').textContent.slice(0, 60));
// DI with table
w.location.hash = '#/drill/csat-di/di'; await sleep(300); console.log('J DI table rows:', stage().querySelectorAll('.di-table tbody tr').length, '|', stage().querySelector('h3').textContent.slice(0, 70));
// AI type without key
w.location.hash = '#/drill/csat-comp'; await sleep(300); console.log('K comp without key:', stage().textContent.slice(0, 120));
// AI type with a fake key + fake response
st.S.data.settings.aiKeys = [{ id: 'k1', provider: 'gemini', key: 'x', label: 'test' }];
const passage = 'Water is scarce. '.repeat(5);
globalThis.fetch = async () => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify({ passage, questions: [{ q: 'What is scarce?', options: ['Water', 'Air', 'Land', 'Time'], answer: 0, why: 'Line 1 says so.' }, { q: 'Q2?', options: ['a', 'b', 'c', 'd'], answer: 2, why: 'x' }] }) }] } }] }) });
w.location.hash = '#/today'; await sleep(100); w.location.hash = '#/drill/csat-comp'; await sleep(500);
console.log('L AI question:', stage().querySelector('.warn-text')?.textContent.slice(0, 60), '| passage', !!stage().querySelector('.passage'), '|', stage().querySelector('h3')?.textContent);
stage().querySelector('.opt').click(); await sleep(20); console.log('M AI answer feedback:', stage().querySelector('.worked')?.textContent);
// topic page shows the drill card and switch to learn
w.location.hash = '#/topic/csat-num'; await sleep(300); console.log('N topic drill card:', !!doc.querySelector('.drill-card'), '|', doc.querySelector('.drill-card p')?.textContent);
[...doc.querySelectorAll('.drill-card .mode-switch button')].find(b => b.textContent === 'Learn first').click(); await sleep(50);
console.log('O mode now:', D.modeOf('csat-num')); await P.openTopic('csat-num'); await sleep(200); console.log('   openTopic now goes to:', w.location.hash, doc.querySelector('.modal-wrap') ? '(preview opened)' : '');
console.log('errors', errors.length, errors.slice(0, 3));
process.exit(0);
