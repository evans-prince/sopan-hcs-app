// Update 27 checks: monthly current affairs, and a plan that fits the chosen time. Run: node c27.mjs <app folder>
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
const C = await import(APP + '/js/data/current.js'), V = await import(APP + '/js/views/curnews.js'), main = () => doc.querySelector('#main'), go = async r => { w.location.hash = '#/' + r; await sleep(350); };
ok('70+ facts, valid shape', C.CUR.length > 70 && C.CUR.every(c => c.length === 5 && /^2026-\d\d-\d\d$/.test(c[1]) && c[1] <= C.CUR_ASOF && c[3] && c[4].length > 20), C.CUR.length);
ok('topics exist, first is a current-affairs topic', C.CUR.every(c => c[2][0].startsWith('cur-') && c[2].every(t => IDX.nodes[t])), C.CUR.flatMap(c => c[2]).filter(t => !IDX.nodes[t]).join());
ok('ids unique, official links', new Set(V.curItems.map(i => i.id)).size === V.curItems.length && V.curItems.filter(i => !i.official).length === 2 && V.curItems.every(i => /^https:/.test(i.url)));
ok('oldest to newest', C.CUR.every((c, i) => !i || c[1] >= C.CUR[i - 1][1]), C.CUR.filter((c, i) => i && c[1] < C.CUR[i - 1][1]).map(c => c[3]).join());
await go('news'); ok('rows drawn, no raw objects', main().querySelectorAll('.cur-row').length > 20 && !/\[object/.test(main().textContent)); ok('news page', /month by month/.test(main().textContent) && /107th/.test(main().textContent) && !/undefined|went wrong/.test(main().textContent));
const btn = t => [...main().querySelectorAll('button')].find(b => b.textContent.trim() === t);
btn('Haryana').click(); await sleep(60); ok('Haryana filter', /Yamuna/.test(main().querySelector('.cur').textContent) && !/Hornbill/.test(main().querySelector('.cur').textContent), main().querySelectorAll('.cur-row').length);
btn('November 2026').click(); await sleep(60); ok('month change', /Hirak/.test(main().querySelector('.cur').textContent));
const n0 = S.data.cards.length; btn('Make a flashcard').click(); await sleep(200); ok('flashcard with source', S.data.cards.length === n0 + 1 && /PIB release/.test(S.data.cards.at(-1).src.label) && /pib/.test(S.data.cards.at(-1).src.url)); ok('month and filter kept', /Hirak/.test(main().querySelector('.cur').textContent) && /Flashcard made/.test(main().textContent));
btn('Save').click(); await sleep(200); ok('kept in Saved news', S.data.news.length === 1 && S.data.news[0].id.startsWith('cur-') && S.data.news[0].topicIds.length && /In Saved news/.test(main().textContent));
const G = await import(APP + '/js/gemini.js'); const d = main().querySelectorAll('.cur-row details')[1]; d.open = true; d.dispatchEvent(new w.Event('toggle')); await sleep(80); ok('ask panel opens', /5 questions/.test(d.textContent)); [...d.querySelectorAll('.ask-chips button')][0].click(); await sleep(150); ok('no key: says so, story kept', /AI key/.test(main().textContent) && S.data.news.length === 2);
const cnt = t => C.CUR.filter(c => c[2].includes(t)).length; for (const t of ['cur-nat', 'cur-int', 'cur-har', 'cur-sch', 'pol-3', 'eco-6', 'har-his']) { await go('topic/' + t); ok('topic ' + t, /In the news/.test(main().textContent) && main().querySelectorAll('.cur-row').length === cnt(t) && !/undefined|went wrong/.test(main().textContent), cnt(t)); }
await go('topic/his-anc2'); ok('no empty card', !/In the news/.test(main().textContent));
await go('quiz'); ok('quiz fine', !/went wrong/.test(main().textContent));
const cs = st.weightTable('csat'); ok('CSAT 2024 and 2026 counted', cs.total === 200 && cs.papers.length === 2 && cs.papers.every(p => Object.values(p.topics).reduce((a, n) => a + n, 0) === 100) && cs.rows[0].topics.find(t => t.id === 'csat-comp').agg === 20, cs.rows[0].topics.map(t => t.id + ' ' + t.agg).join());
const mw = (p, w = 'all') => st.mainsWeightTable('mains', p, w); ok('Mains papers add up', ['HCS', 'UPSC', 'all'].every(w => ['eng', 'hin', 'gs1', 'gs2', 'gs3', 'gs4'].reduce((a, p) => a + mw(p, w).total, 0) === mw(null, w).total) && mw(null, 'HCS').total + mw(null, 'UPSC').total === mw(null).total, ['HCS', 'UPSC'].map(w => w + ' ' + ['eng', 'hin', 'gs1', 'gs2', 'gs3', 'gs4'].map(p => mw(p, w).total).join('/')).join(' '));
ok('topics add up to subjects', mw('gs2').rows.every(r => r.topics.reduce((a, t) => a + t.agg, 0) === r.agg));
await go('syllabus'); for (const e of ['HCS papers', 'UPSC papers', 'All papers']) for (const b of ['Prelims: GS Paper I', 'Prelims: CSAT (Paper II)', 'All Mains', 'Mains: English', 'Mains: GS I', 'Mains: GS II', 'Mains: GS III', 'Mains: GS IV']) { btn(e).click(); btn(b).click(); await sleep(20); const c = main().querySelector('.wt-paper').closest('.card'); if (/undefined|NaN|\[object|null/.test(c.textContent) || !(c.querySelector('table') || c.querySelector('.empty'))) ok('table ' + e + ' ' + b, false, c.textContent.slice(200, 400)); }
ok('all exam and paper choices draw', true);
for (const m of [60, 90, 120, 180, 300, 480, 720, 960, 1200]) { const p = st.buildPlan(m); ok('plan fits ' + m / 60 + ' h', p.used + p.breaks <= m && p.used >= m * 0.6, p.used + ' + ' + p.breaks); }
st.change(d => { d.settings.dailyMinutes = 1200; }); await go('today'); ok('20 h plan: total never above 20 h, sleep note', /leaves 4 hours for sleep/.test(main().textContent) && /includes the breaks/.test(main().textContent), main().textContent.match(/Study plan · [^T]{0,40}/)?.[0]);
console.log('FAILED', bad, 'errors', errors.length, errors.slice(0, 2)); process.exit(0);
