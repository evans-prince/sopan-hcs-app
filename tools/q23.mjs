// Update 23 checks: UPSC 2016-2025 import, keys, mixed mocks. Run: node q23.mjs <app folder>
import 'fake-indexeddb/auto';
import { JSDOM } from 'jsdom';
import { readFileSync } from 'fs';
const APP = process.argv[2], dom = new JSDOM(readFileSync(APP + '/index.html', 'utf8').replace(/<script>[\s\S]*?<\/script>/, ''), { url: 'http://localhost/#/today', pretendToBeVisual: true }), w = dom.window, errors = [];
w.HTMLCanvasElement.prototype.getContext = () => null;
for (const k of ['window', 'document', 'location', 'navigator', 'HTMLElement', 'Node', 'CustomEvent', 'Event', 'getComputedStyle', 'requestAnimationFrame', 'sessionStorage', 'localStorage', 'Blob', 'FileReader', 'DOMParser']) Object.defineProperty(globalThis, k, { value: w[k] ?? globalThis[k], configurable: true, writable: true });
globalThis.CSS = { escape: s => s }; w.CSS = globalThis.CSS; globalThis.ResizeObserver = class { observe() {} disconnect() {} }; w.scrollTo = globalThis.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = () => {}; globalThis.fetch = async () => ({ ok: true, json: async () => ({}) });
console.error = (...a) => errors.push(a.map(x => x?.stack || String(x)).join(' '));
const sleep = ms => new Promise(r => setTimeout(r, ms)); let bad = 0; const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, x); };
await import(APP + '/js/app.js'); await sleep(600); const st = await import(APP + '/js/state.js'), { S, IDX } = st, doc = w.document; doc.querySelector('.modal-foot button')?.click(); await sleep(80);
const P = await import(APP + '/js/pastpapers.js'), { UPSC } = await import(APP + '/js/data/upsc.js'), all = P.pastPrelims();
const drop = { 2025: 0, 2024: 3, 2023: 1, 2022: 1, 2021: 1, 2020: 2, 2019: 0, 2018: 0, 2017: 0, 2016: 0 };
for (const [e, qs] of Object.entries(UPSC)) { const y = e.slice(-4); ok(e, qs.length === 100 && qs.every((q, i) => q.n === i + 1) && qs.filter(q => q.drop).length === drop[y], qs.filter(q => q.drop).length + ' dropped'); }
const U = Object.values(UPSC).flat();
ok('four different options, valid answer, known topic', U.every(q => q.o.length === 4 && new Set(q.o).size === 4 && q.o.every(o => o.trim()) && (q.drop || (q.a >= 0 && q.a < 4)) && IDX.nodes[q.topic]), U.filter(q => !IDX.nodes[q.topic]).map(q => q.topic).slice(0, 5));
const wrongList = U.filter(q => { const ns = [...q.q.matchAll(/^(\d|I{1,3}|IV|V|VI|VII)\. /gm)].map(m => ({ I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7 })[m[1]] || +m[1]); return ns.some((n, i) => n !== i + 1); });
ok('numbered statements run 1, 2, 3', !wrongList.length, wrongList.map(q => q.q.slice(0, 50)));
ok('no scan rubbish', !U.some(q => /SPACE FOR|P\.T\.O|HGY-P|[¢§©€~]|undefined/.test(q.q + q.o.join())), U.filter(q => /SPACE FOR|P\.T\.O|HGY-P|[¢§©€~]/.test(q.q + q.o.join())).map(q => q.q.slice(0, 40)));
ok('ids unique', new Set(all.map(q => q.id)).size === all.length, all.length); ok('each new question shows source, key and date', all.filter(q => /UPSC Prelims 20(1|2[0-5])/.test(q.exam)).every(q => q.src.url && q.key.url && /as of the exam/.test(q.key.check)));
for (const k of ['hcs', 'upsc']) { const a = P.mixedMock(k); P.mixUsed(a); const b = P.mixedMock(k); ok('mixed mock ' + k, a.length === 100 && new Set(a.map(q => q.id)).size === 100 && a.every(q => q.answer != null), 'HCS share ' + a.filter(q => q.exam.startsWith('HCS')).length); ok('next one is mostly new', b.filter(q => a.some(z => z.id === q.id)).length < 25, b.filter(q => a.some(z => z.id === q.id)).length + ' repeated'); }
for (const r of ['quiz/mock', 'quiz/pyq', 'quiz']) { w.location.hash = '#/' + r; await sleep(250); const x = doc.querySelector('#main'); ok('opens ' + r, !/went wrong|did not load/.test(x.textContent) && x.textContent.length > 200); }
w.location.hash = '#/quiz/mock'; await sleep(200); [...doc.querySelectorAll('.card')].find(c => /HCS pattern mock/.test(c.textContent)).querySelector('button').click(); await sleep(400); ok('mock starts', /1\s*(of|\/)\s*100|Question 1/i.test(doc.querySelector('#main').textContent), doc.querySelector('#main').textContent.slice(0, 80));
const by = {}; all.forEach(q => { by[q.topicId] = (by[q.topicId] || 0) + 1; }); console.log('questions per Prelims topic', JSON.stringify(Object.fromEntries(Object.entries(by).filter(([k]) => !/^mn/.test(k)).sort((a, b) => a[1] - b[1]))));
console.log('FAILED', bad, 'errors', errors.length, errors.slice(0, 2).map(e => e.slice(0, 300))); process.exit(0);
