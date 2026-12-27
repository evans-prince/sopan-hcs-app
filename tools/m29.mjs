// Update 29 checks: HCS Mains June 2026 papers. Run: node m29.mjs <app folder>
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
const main = () => doc.querySelector('#main'), go = async r => { w.location.hash = '#/' + r; await sleep(350); }, btn = t => [...(doc.querySelectorAll('.modal button').length ? doc.querySelectorAll('.modal button') : main().querySelectorAll('button'))].find(b => b.textContent.trim().startsWith(t));
const { MAINS_Q } = await import(APP + '/js/data/mains.js'), N = MAINS_Q.map((q, i) => ({ q, i })).filter(x => x.q.paper26), MM = await import(APP + '/js/views/mainsmock.js');
const by = p => N.filter(x => x.q.paper26 === p); ok('97 questions, 100 marks a paper', N.length === 97 && ['eng', 'hin', 'gs1', 'gs2', 'gs3', 'gs4'].every(p => by(p).reduce((a, x) => a + x.q.marks, 0) === 100), ['eng', 'hin', 'gs1', 'gs2', 'gs3', 'gs4'].map(p => by(p).length).join('/'));
ok('at the end, numbered in order, real topics, link and page', N[0].i === MAINS_Q.length - 97 && N.every(x => IDX.nodes[x.q.topic] && x.q.url.startsWith('https://') && x.q.page > 0) && ['gs1', 'gs2', 'gs3', 'gs4', 'eng', 'hin'].every(p => by(p).every((x, k) => +x.q.no === k + 1)));
ok('mixed mocks leave the 2026 paper out', ['gs1', 'gs2', 'gs3', 'gs4'].every(p => MM.pickMains(p, 40).every(i => !MAINS_Q[i].paper26)));
for (const p of ['GS Paper I', 'GS Paper II', 'GS Paper III', 'GS Paper IV (Ethics)', 'English', 'Hindi']) {
  await go('quiz/mainsmock'); [...main().querySelectorAll('.tabs button')].find(b => b.textContent === p).click(); await sleep(40); btn('Start the real paper').click(); await sleep(350); const d = S.data.mainsDraft;
  ok('real paper: ' + p, d.size === 'real' && d.qs.reduce((a, q) => a + q.max, 0) === 100 && d.total === 10800 && !/undefined|NaN|\[object/.test(main().textContent), d.qs.length + ' questions'); if (p === 'English') { ok('passage link', !!main().querySelector('a[href$="#page=2"]')); const ta = main().querySelector('textarea'); ta.value = 'one two three four five six seven eight nine ten eleven'; ta.dispatchEvent(new w.Event('input')); btn('Submit').click(); await sleep(120); btn('Submit').click(); await sleep(400); ok('no AI on passage questions', /the AI could not see it/.test(main().textContent) && !/Mark 1 answer/.test(main().textContent)); }
  S.data.mainsDraft = null;
}
await go('quiz/mainsmock'); [...main().querySelectorAll('.tabs button')].find(b => /Ethics/.test(b.textContent)).click(); await sleep(40); [...main().querySelectorAll('button')].find(b => b.textContent === 'Start').click(); await sleep(350); let d = S.data.mainsDraft;
ok('mixed ethics paper has 3 case studies', d.qs.length === 18 && d.qs.reduce((a, q) => a + q.max, 0) === 100 && d.qs.filter(q => q.max === 10).every(q => MAINS_Q[q.i].topic === 'mn-gs4-9')); S.data.mainsDraft = null;
const cs = by('gs4')[15].i; await go('quiz/write/' + cs); ok('case study keeps its parts and marks', /Prepp, Q16/.test(main().textContent) && /welfare programmes\? \[3 marks\]/.test(main().textContent));
const T = st.mainsWeightTable('mains', 'gs4', 'HCS'); ok('HCS ethics now counted', T.total === 18); await go('topic/mn-gs4-9'); ok('on the topic page', /HCS Mains 2026, GS IV/.test(main().textContent)); await go('topic/mn-hin-4'); ok('Hindi question shown', /विलोम/.test(main().textContent));
await go('syllabus'); ok('syllabus fine', !/went wrong|undefined/.test(main().textContent));
console.log('FAILED', bad, 'errors', errors.length, errors.slice(0, 2)); process.exit(0);
