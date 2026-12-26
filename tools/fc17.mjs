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
st.change(d => { d.cards = [
  { id: 'c1', topicId: 'pol-2', front: 'Article 21?', back: 'Life and liberty', due: st.today() },
  { id: 'c2', topicId: 'pol-2', front: 'Article 32?', back: 'Constitutional remedies', due: '2099-01-01' },
  { id: 'c3', topicId: 'his-mod2', front: '1857 began at?', back: 'Meerut', due: st.today() },
  { id: 'c4', topicId: 'mn-gs3-15', front: 'NDMA chair?', back: 'Prime Minister', due: st.today() },
  { id: 'c5', topicId: null, front: 'Unfiled card', back: 'x', due: st.today() },
  { id: 'c6', topicId: 'gone-topic', front: 'Old topic card', back: 'y', due: st.today() }]; });
w.location.hash = '#/notes/cards'; await sleep(300);
console.log('A summary:', doc.querySelector('.stack p.small.muted')?.textContent);
console.log('B unfiled:', doc.querySelector('.unfiled h3')?.textContent);
console.log('C papers:', [...doc.querySelectorAll('.card-tree > summary')].map(s => s.textContent).join(' | '));
const polBtn = [...doc.querySelectorAll('.subj-name')].find(b => b.textContent.includes('Polity')); console.log('D polity row:', polBtn?.closest('.list-row').textContent);
polBtn.click(); await sleep(50);
console.log('E topics shown:', [...doc.querySelectorAll('.topic-cards > summary')].map(s => s.textContent).join(' | '));
console.log('  review links:', [...doc.querySelectorAll('.subj a.btn, .subj a.btn2')].map(a => a.getAttribute('href')).join(' '));
const sel = doc.querySelector('.unfiled select'); sel.value = 'pol-2'; sel.dispatchEvent(new w.Event('change')); await sleep(50);
console.log('F after filing:', st.S.data.cards.find(c => c.id === 'c5').topicId, '| unfiled now', doc.querySelector('.unfiled h3')?.textContent);
w.location.hash = '#/revision/pol'; await sleep(300); console.log('G revision polity due:', doc.querySelector('h1').textContent, '|', doc.querySelector('.page-head p.small')?.textContent);
doc.querySelector('.flash').click(); await sleep(20); const before = st.S.data.cards.find(c => c.id === 'c2').due;
w.location.hash = '#/revision/pol-2/all'; await sleep(300); console.log('H practise all pol-2:', doc.querySelector('h1').textContent);
for (let i = 0; i < 3; i++) { doc.querySelector('.flash')?.click(); await sleep(10); doc.querySelectorAll('.grades button')[2]?.click(); await sleep(10); }
console.log('  not-due card schedule unchanged:', st.S.data.cards.find(c => c.id === 'c2').due === before);
w.location.hash = '#/books'; await sleep(300); console.log('I books: buy list gone:', !doc.body.textContent.includes('Recommended to buy'), '| IGNOU items:', [...doc.querySelectorAll('.lib-ch a')].filter(a => a.textContent.includes('IGNOU')).length, '| Economic Survey of India:', doc.body.textContent.includes('Economic Survey of India 2025-26'));
w.location.hash = '#/topic/pol-2'; await sleep(300); console.log('J topic revise links:', [...doc.querySelectorAll('a')].filter(a => /revision\/pol-2/.test(a.getAttribute('href') || '')).map(a => a.textContent).join(', '));
console.log('errors', errors.length, errors.slice(0, 3));
process.exit(0);
