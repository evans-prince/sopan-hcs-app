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
// Update 20: past papers with answer keys.
const PP = await import(APP + '/js/pastpapers.js'), { IDX, S } = await import(APP + '/js/state.js'), K = await import(APP + '/js/data/papers.js');
const all = PP.pastPrelims(), bad = [];
const ck = (n, c) => { if (!c) bad.push(n); console.log(c ? 'ok  ' : 'FAIL', n); };
for (const x of PP.PAPER_LIST) { const q = PP.paperQs(x); console.log(x, q.length, 'answers', q.filter(y => y.answer != null).length, 'dropped', q.filter(y => y.drop).length); }
ck('every question has 4 different options', all.every(q => q.options.length === 4 && new Set(q.options).size === 4) || console.log(all.filter(q => new Set(q.options).size !== 4).map(q => q.id)));
ck('every question has an answer or is dropped', all.every(q => q.drop || q.answer != null));
ck('every topic exists', all.every(q => IDX.nodes[q.topicId]));
ck('ids are unique', new Set(all.map(q => q.id)).size === all.length);
const by = (e, n) => PP.paperQs(e).find(q => q.no === n);
// Spot checks: facts known independently of the keys, to catch a shifted or mismatched key.
for (const [e, n, txt, opt] of [['HCS Prelims 2026', 36, 'Hormuz', 'Only two pairs'], ['HCS Prelims 2026', 12, 'XPoSat', 'Statement I is false but'], ['HCS Prelims 2026', 78, 'Hussainara', 'All three pairs'], ['HCS Prelims 2026', 71, 'Uluq', 'None'], ['HCS Prelims 2026', 45, 'Mediterranean', 'Only two'], ['HCS Prelims 2024', 17, 'Bauxite', 'a-iii, b-i, c-ii, d-iv'], ['HCS Prelims 2024', 26, 'Angel', 'a-i, b-ii, c-iv, d-iii'], ['HCS Prelims 2024', 72, 'Cactus', 'a-i, b-iii, c-ii, d-iv'], ['HCS Prelims 2024', 81, 'Vice-President', 'None'],
  ['HCS Prelims 2022', 64, 'Princely', 'Article 363'], ['HCS Prelims 2022', 60, 'Ramsar', 'A-(iv), B-(i)'], ['HCS Prelims 2022', 45, 'population', 'Uttar Pradesh, Maharashtra, Bihar'], ['UPSC Prelims 2026', 31, 'Tungurahua', 'Ecuador'], ['UPSC Prelims 2026', 5, 'Jainism', 'Yaksha'], ['UPSC Prelims 2026', 75, 'European Union', '2 and 3'], ['UPSC Prelims 2026', 73, 'Corps', '33 Corps']]) { const q = by(e, n); ck(`${e} Q${n}`, q && q.q.includes(txt) && q.options[q.answer].includes(opt)); }
// Instant mode on a topic
w.location.hash = '#/quiz/topicpyq/pol-4'; await sleep(500);
const btn = t => [...doc.querySelectorAll('#view button, main button, button')].find(b => b.textContent.includes(t));
btn('Show the answer after each').click(); await sleep(50); doc.querySelectorAll('.quiz-card .opt')[0].click(); await sleep(50);
ck('instant answer shown', /Correct|The answer is/.test(doc.querySelector('.explain')?.textContent || '') && /Answer from/.test(doc.querySelector('.explain').textContent)); console.log('   ', doc.querySelector('.explain').textContent.slice(0, 220));
ck('right option marked', !!doc.querySelector('.opt.right'));
// Mock: answer 3 right, 1 wrong, rest blank
w.location.hash = '#/quiz/mock'; await sleep(400); ck('4 paper cards', doc.body.textContent.includes('HCS Prelims 2022 GS paper') && doc.body.textContent.includes('UPSC Prelims 2026 GS paper'));
w.location.hash = '#/quiz/mock/' + encodeURIComponent('p:HCS Prelims 2024'); await sleep(500);
const qs = PP.paperQs('HCS Prelims 2024');
for (let i = 0; i < 4; i++) { const a = qs[i].drop ? 0 : i === 1 ? (qs[i].answer + 1) % 4 : qs[i].answer; doc.querySelectorAll('.quiz-card .opt')[a].click(); await sleep(10); btn('Next').click(); await sleep(10); }
btn('Submit').click(); await sleep(100); [...doc.querySelectorAll('.modal button, .modal-foot button')].find(b => b.textContent === 'Submit')?.click(); await sleep(200);
const t = doc.body.textContent; ck('marks with negative marking', t.includes('Marks: 1.75 of 97')); ck('dropped shown', t.includes('Dropped, not marked')); ck('right answer shown', /Answer: [A-D]\) /.test(t));
const m0 = (S.data.mistakes || []).length; btn('Save result (mistakes').click(); await sleep(100); ck('only the wrong one is a mistake, not blanks', S.data.mistakes.length - m0 === 1);
w.location.hash = '#/quiz/pyq'; await sleep(500); btn('with answers')?.click(); await sleep(100); ck('browser practice starts', !!doc.querySelector('.exam-bar'));
// AI answer only where there is no key
const fake = { id: 'x1', q: 'Q?', options: ['a', 'b', 'c', 'd'], answer: null }; S.data.aiAnswers = { x1: { a: 2, why: '', by: 'test' }, [qs[0].id]: { a: 3 } };
ck('AI answer used when no key', PP.markAnswer(fake) === 2); ck('AI never replaces a key', PP.markAnswer(qs[0]) === qs[0].answer);
console.log('topics with past Prelims:', IDX.topics.filter(x => !x.startsWith('mn-')).map(x => x + ':' + all.filter(q => q.topicId === x).length).join(' '));
console.log('errors', errors.length, errors.slice(0, 3), 'failed', bad.length); process.exit(bad.length || errors.length ? 1 : 0);
