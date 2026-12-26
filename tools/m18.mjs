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
const { S, change, buildPlan, phaseInfo, addDays, today } = st;
// 1. wrong answer in a starter quiz goes to the notebook
w.location.hash = '#/quiz'; await sleep(300);
const startBtn = [...doc.querySelectorAll('a,button')].find(b => /quiz/i.test(b.getAttribute('href') || '') && b.getAttribute('href')?.startsWith('#/quiz/'));
w.location.hash = '#/quiz/pol-1'; await sleep(400);
let opts = [...doc.querySelectorAll('.opts .opt')];
const qtext = doc.querySelector('h2.q')?.textContent;
// pick a wrong option by checking right class after click: try first, if right, continue
opts[0]?.click(); await sleep(50);
let wrongNow = !!doc.querySelector('.opt.wrong');
console.log('1 quiz q:', (qtext || '').slice(0, 60), '| wrong?', wrongNow, '| notebook:', (S.data.mistakes || []).length);
// 2. drill wrong
w.location.hash = '#/drill/csat-num'; await sleep(400);
const dopts = [...doc.querySelectorAll('.opt-list .opt')];
const before = (S.data.mistakes || []).length;
let dw = false;
for (let r = 0; r < 12 && !dw; r++) { const os = [...doc.querySelectorAll('.opt-list .opt')]; os[r % os.length].click(); await sleep(40); dw = !!doc.querySelector('.opt.wrong'); if (!dw) { [...doc.querySelectorAll('button')].find(x => /^Next/.test(x.textContent))?.click(); await sleep(40); } }
console.log('2 drill wrong?', dw, '| notebook +', (S.data.mistakes || []).length - before, '| src', S.data.mistakes?.[0]?.source);
// 3. direct add + flashcard source
const M = await import(APP + '/js/mistakes.js');
M.addMistake({ source: 'map', topicId: 'geo-ind2', q: 'Where is Wular Lake? (Lakes of India)', answerText: 'Wular Lake' });
M.addMistake({ source: 'map', topicId: 'geo-ind2', q: 'Where is Wular Lake? (Lakes of India)', answerText: 'Wular Lake' });
console.log('3 dedupe times:', S.data.mistakes.find(m => m.q.startsWith('Where is Wular')).times, '| total', S.data.mistakes.length);
// 4. notebook page, filters, retry to fixed
w.location.hash = '#/mistakes'; await sleep(300);
console.log('4 page:', doc.querySelector('.page-head h1')?.textContent, '| rows', doc.querySelectorAll('.mk').length, '| nav link', !!doc.querySelector('[data-nav=mistakes]'));
const selSrc = [...doc.querySelectorAll('select')].find(s => s.getAttribute('aria-label') === 'Where from'); selSrc.value = 'map'; selSrc.dispatchEvent(new w.Event('change')); await sleep(50);
console.log('  map filter rows', doc.querySelectorAll('.mk').length);
const ta = doc.querySelector('.mk textarea'); ta.value = 'mixed up with Dal'; ta.dispatchEvent(new w.Event('change'));
console.log('  note saved', S.data.mistakes.find(m => m.q.startsWith('Where is Wular')).why);
for (let r = 0; r < 2; r++) {
  [...doc.querySelectorAll('button')].find(b => /Retry \d+ now/.test(b.textContent))?.click(); await sleep(30);
  [...doc.querySelectorAll('button')].find(b => b.textContent === 'Show the answer')?.click(); await sleep(20);
  [...doc.querySelectorAll('button')].find(b => b.textContent === 'I had it right')?.click(); await sleep(600);
  [...doc.querySelectorAll('button')].find(b => b.textContent === 'Back to the notebook')?.click(); await sleep(30);
}
const wl = S.data.mistakes.find(m => m.q.startsWith('Where is Wular'));
console.log('  after 2 right: fixed', wl.fixed, 'right', wl.right, '| heading', doc.querySelector('.page-head h1')?.textContent);
// MCQ retry for the drill mistake
selSrc.value = ''; 
const dm = S.data.mistakes.find(m => m.source === 'drill');
console.log('  drill mistake has options', dm?.options?.length, 'answer idx', dm?.answer, 'given', dm?.given);
// 5. phases
change(d => { d.settings.prelimsDate = addDays(today(), 40); d.settings.mainsDate = addDays(today(), 150); d.settings.focus = undefined; });
let P = phaseInfo(), plan = buildPlan();
console.log('5 prelims:', P.phase, P.final, P.dP, '| items', plan.items.filter(i => i.type === 'practice' || i.type === 'write').map(i => i.title).join(' ; '));
change(d => { d.settings.prelimsDate = addDays(today(), -20); d.settings.mainsDate = addDays(today(), 20); });
P = phaseInfo(); plan = buildPlan();
console.log('  mains:', P.phase, P.final, P.dM, '| items', plan.items.filter(i => i.type === 'practice' || i.type === 'write').map(i => i.title + ' ' + i.href).join(' ; '));
w.location.hash = '#/today'; await sleep(300);
console.log('  today card:', doc.querySelector('.phase-card')?.textContent.slice(0, 200));
const wr = plan.items.find(i => i.type === 'write'); w.location.hash = wr.href; await sleep(300); console.log('  write page:', doc.querySelector('.page')?.textContent.slice(0, 120));
w.location.hash = '#/settings'; await sleep(300); console.log('  settings mains date input:', [...doc.querySelectorAll('label')].some(l => l.textContent.startsWith('Mains date')), '| focus opts', [...doc.querySelectorAll('option')].filter(o => /mode/.test(o.textContent)).length);
console.log('errors', errors.length, errors.slice(0, 3));
process.exit(0);
