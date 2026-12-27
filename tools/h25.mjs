// Update 25 checks: HSSC questions and Haryana notes. Run: node h25.mjs <app folder>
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
const P = await import(APP + '/js/pastpapers.js'), Q = P.hsscQs(), main = () => doc.querySelector('#main');
ok('600+ questions', Q.length > 600, Q.length); ok('four different options, valid answer, Prelims topic', Q.every(q => q.options.length === 4 && new Set(q.options).size === 4 && q.options.every(o => o.trim()) && q.answer >= 0 && q.answer < 4 && IDX.nodes[q.topicId]?.path[0] === 'pre'));
ok('ids unique', new Set(Q.map(q => q.id)).size === Q.length); ok('source, page and date on each', Q.every(q => /HSSC .*20\d\d, Q\d+, PDF page \d+/.test(q.src.label) && /^https:\/\/hssc\.gov\.in\/file\//.test(q.src.url) && /as of/.test(q.key.check)));
ok('no scan rubbish or Hindi', !Q.some(q => /[\u0900-\u097F]|Vitran|Session|Adv\. No|undefined/.test(q.q + q.options.join())), Q.filter(q => /[\u0900-\u097F]|Vitran|Session|Adv\. No|undefined/.test(q.q + q.options.join())).map(q => q.id));
ok('mocks and weightage unchanged', P.PAPER_LIST.length === 15 && P.autoPapers().length === 15 && st.weightTable('pre').total === 400 && !P.mixedMock('hcs').some(q => q.exam === 'HSSC'));
const har = IDX.topics.filter(t => /^(har-|geo-har|cur-har)/.test(t)); ok('Haryana topics', har.reduce((a, t) => a + st.quizPool(t).length, 0) > 300, har.map(t => t + ' ' + st.quizPool(t).length).join(', '));
for (const r of ['quiz', 'quiz/har-his', 'topic/har-his']) { w.location.hash = '#/' + r; await sleep(300); ok('opens ' + r, !/went wrong|did not load/.test(main().textContent) && main().textContent.length > 100); }
const { HAR_SRC, HAR_NOTES } = await import(APP + '/js/data/harnotes.js'), F = Object.values(HAR_NOTES).flatMap(g => g.flatMap(x => x[1]));
ok('notes: each fact has a book and page', F.length > 70 && F.every(f => HAR_SRC[f[0]] && f[1] > 0 && f[2]) && Object.keys(HAR_NOTES).every(t => IDX.topics.includes(t)), F.length);
for (const t of Object.keys(HAR_NOTES)) { w.location.hash = '#/topic/' + t; await sleep(250); ok('notes shown on ' + t, /Haryana notes/.test(main().textContent) && !/undefined/.test(main().textContent)); }
const { MAINS_Q } = await import(APP + '/js/data/mains.js'), M = MAINS_Q.filter(q => q.url && !q.paper26), tp = await import(APP + '/js/data/hcsmains.js');
ok('HCS Mains GS added at the end', M.length === tp.HCS_MAINS.length && MAINS_Q.slice(-M.length - 97).every(q => q.url) && M.every(q => IDX.nodes[q.topic]), M.filter(q => !IDX.nodes[q.topic]).map(q => q.topic));
const all = P.pastPrelims(); ok('2026 answers still on the right questions', all.filter(q => q.pyq != null).length === 195 && P.autoPapers()[0].label === 'HCS Prelims 2026');
w.location.hash = '#/topic/mn-gs1-3'; await sleep(300); ok('Mains topic lists HPSC question', /HPSC paper, Q1/.test(main().textContent) && /Swami Vivekanand is the spiritual father/.test(main().textContent)); w.location.hash = '#/quiz/write/' + (MAINS_Q.length - 98); await sleep(300); ok('answer writing opens', /shortcomings of higher education/.test(main().textContent) && /HPSC paper, Q7\(a\)/.test(main().textContent));
console.log('FAILED', bad, 'errors', errors.length, errors.slice(0, 2)); process.exit(0);
