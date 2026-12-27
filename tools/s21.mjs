// Update 21 checks: 3D labs, news questions, reset and undo. Run: node s21.mjs <app folder>
import { readFileSync } from 'fs';
const APP = process.argv[2];
import 'fake-indexeddb/auto';
import { JSDOM } from 'jsdom';
const dom = new JSDOM(readFileSync(APP + '/index.html', 'utf8'), { url: 'http://localhost/#/today', pretendToBeVisual: true });
const w = dom.window, errors = [];
const noop = () => {}; const ctx = new Proxy({}, { get: (t, k) => k in t ? t[k] : k === 'measureText' ? s => ({ width: String(s).length * 7 }) : /Gradient$/.test(String(k)) ? () => ({ addColorStop: noop }) : noop, set: (t, k, v) => { t[k] = v; return true; } });
w.HTMLCanvasElement.prototype.getContext = () => ctx; Object.defineProperty(w.HTMLElement.prototype, 'clientWidth', { get: () => 640 });
for (const k of ['window', 'document', 'location', 'navigator', 'HTMLElement', 'Node', 'CustomEvent', 'Event', 'getComputedStyle', 'requestAnimationFrame', 'sessionStorage', 'localStorage', 'Blob', 'FileReader']) Object.defineProperty(globalThis, k, { value: w[k] ?? globalThis[k], configurable: true, writable: true });
globalThis.CSS = { escape: s => s }; w.CSS = globalThis.CSS; globalThis.ResizeObserver = class { observe() {} disconnect() {} }; w.scrollTo = globalThis.scrollTo = noop; w.HTMLElement.prototype.scrollIntoView = noop;
console.error = (...a) => errors.push(a.map(x => x?.stack || String(x)).join(' '));
let asked = []; globalThis.fetch = async (u, o) => { if (String(u).includes('googleapis')) { const b = JSON.parse(o.body); asked.push(JSON.stringify(b)); if (b.tools) return { ok: false, status: 400, headers: { get: () => null }, json: async () => ({ error: { message: 'no grounding' } }) }; return { ok: true, headers: { get: () => null }, json: async () => ({ candidates: [{ content: { parts: [{ text: 'AI ANSWER <img src=x onerror=1>' }] } }] }) }; } return { ok: true, json: async () => ({}) }; };
const sleep = ms => new Promise(r => setTimeout(r, ms)); let bad = 0; const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, x); };
await import(APP + '/js/app.js'); await sleep(600); const st = await import(APP + '/js/state.js'), doc = w.document; doc.querySelector('.modal-foot button')?.click(); await sleep(80);
const { MODULES, LAB_GROUPS } = await import(APP + '/js/earthmods.js'); const { IDX, S } = st;
ok('module ids unique', new Set(MODULES.map(m => m.id)).size === MODULES.length, MODULES.length); ok('topics exist', MODULES.every(m => IDX.nodes[m.topic])); ok('quiz answers in range', MODULES.every(m => m.quiz.every(q => q[1][q[2]] !== undefined && new Set(q[1]).size === 4)));
const sw = readFileSync(APP + '/sw.js', 'utf8'); for (const f of ['stage', 'space', 'earth3d', 'land', 'tech']) ok('offline list has ' + f, sw.includes(`js/lab/${f}.js`)); ok('offline data', sw.includes('data/sky.js') && sw.includes('data/plates.js') && sw.includes('js/reset.js'));
for (const m of LAB_GROUPS.slice(0, 4).flatMap(g => g[1])) { w.location.hash = '#/earth/' + m.id; await sleep(350); const main = doc.querySelector('#main'), idx = [...main.querySelectorAll('.lab-index button')]; let src = 0, blank = 0; for (const b of idx) { b.click(); const c = main.querySelector('.lab-card'); if (c.querySelector('a.src-link')) src++; if (/\[object|undefined|NaN/.test(c.textContent)) blank++; } ok(m.id, idx.length > 4 && src === idx.length && !blank && main.querySelector('.knob input'), `${idx.length} cards, all with a source`); }
// news
S.data.settings.aiKeys = [{ id: 'k', provider: 'gemini', label: 'G', model: 'm', tier: 'free', key: 'x' }];
st.change(d => d.news.unshift({ id: 'n1', title: 'Haryana launches scheme', url: 'https://example.org/a', date: '2026-12-26', note: '', text: 'The full story text', topicIds: [] }));
w.location.hash = '#/news'; await sleep(300); const ask = doc.querySelector('.news-ask:not(.cur-ask)'); const chips = [...ask.querySelectorAll('.ask-chips button')]; ok('news questions', chips.length === 11, chips.map(b => b.textContent).join(', '));
chips[0].click(); await sleep(250); ok('answer shown and saved', S.data.news[0].ai?.length === 1 && doc.querySelector('.news-ask:not(.cur-ask) .ask-ans')); ok('pasted text sent', asked.at(-1).includes('The full story text')); ok('AI html escaped', !doc.querySelector('.ask-ans img'));
const now = Date.now();
// Explain with AI on each practice screen
S.data.settings.aiKeys = [{ id: 'k', provider: 'gemini', label: 'G', model: 'm', tier: 'free', key: 'x' }];
const main = () => doc.querySelector('#main'), byText = (sel, t) => [...main().querySelectorAll(sel)].find(b => b.textContent.trim().startsWith(t));
const tryExplain = async name => { const b = main().querySelector('.ai-explain button'); if (!b) { ok('explain button: ' + name, false); return; } const n0 = asked.length; b.click(); await sleep(200); ok('explain works: ' + name, /AI ANSWER/.test(main().querySelector('.ai-explain').textContent), asked.length - n0 + ' call'); };
const go = async (x, t = 250) => { w.location.hash = '#/' + x; await sleep(t); };
const qt = S.data.questions[0].topicId; await go('quiz/' + qt); main().querySelector('.opt').click(); await sleep(60); await tryExplain('topic quiz'); { const n0 = asked.length; await go('today'); await go('quiz/' + qt); const same = [...main().querySelectorAll('.q')][0]?.textContent; ok('answers kept on device', Object.keys(S.data.aiExplain).length >= 1); }
await go('earth/seasons'); main().querySelector('.inline-quiz .opt').click(); await sleep(50); await tryExplain('Earth lab check questions');
await go('earth/farm', 400); byText('.lab-quiz .btn', 'Practise').click(); for (let i = 0; i < 3 && !main().querySelector('.lab-quiz .opt'); i++) { const it = main().querySelector('.lab-quiz h3').textContent; if (/^Tap/.test(it)) { main().querySelector('.lab-quiz .link-btn').click(); byText('.lab-quiz .btn', 'Practise').click(); } } if (main().querySelector('.lab-quiz .opt')) { main().querySelector('.lab-quiz .opt').click(); await sleep(50); ok('lab shows a written explanation', main().querySelector('.lab-quiz p.small').textContent.length > 10); await tryExplain('3D lab practice'); }
st.change(d => { d.mistakes = [{ id: 'm9', q: 'Test?', options: ['a', 'b', 'c', 'd'], answer: 1, given: 2, answerText: 'b', at: now, source: 'quiz' }]; }); await go('today'); await go('mistakes'); await tryExplain('mistake notebook'); ok('prompt has his wrong choice', asked.at(-1).includes('The student chose C) c'));
const X = await import(APP + '/js/views/exam.js'); await go('quiz/mock/p:HCS Prelims 2024'.replace(/ /g, '%20'), 400); ok('past paper screen opens', !/went wrong/.test(main().textContent));
const PP = await import(APP + '/js/pastpapers.js'); const pq = PP.paperQs('HCS Prelims 2024')[0]; await go('quiz/topicpyq/' + pq.topicId, 400);
byText('button', 'Show the answer')?.click(); [...main().querySelectorAll('input[type=radio]')][0]?.click(); await sleep(60); byText('button.btn', 'Start')?.click(); await sleep(100);
main().querySelector('.opt')?.click(); await sleep(80); await tryExplain('past paper, instant answers');
await go('maps', 500);
// reset
const old = now - 20 * 864e5, T = IDX.topics; Object.assign(S.data, { attempts: [{ qid: 'a', topicId: T[0], correct: false, at: now }, { qid: 'b', topicId: T[1], correct: true, at: old }], mistakes: [{ id: 'm1', q: 'x', at: now }, { id: 'm2', q: 'y', at: old }], status: { [T[0]]: { s: 'known', knownAt: now }, [T[1]]: { s: 'known', knownAt: old }, [T[2]]: { s: 'done', doneAt: now } }, levels: { [T[0]]: { lvl: 'basic' }, [T[1]]: { lvl: 'tough' } } });
const R = await import(APP + '/js/reset.js'); const before = JSON.stringify([S.data.attempts, S.data.mistakes, S.data.status, S.data.levels]), notes = S.data.news.length;
await R.doReset(['answers', 'mistakes', 'known'], 1); ok('today only: old data stays', S.data.attempts.length === 1 && S.data.attempts[0].qid === 'b' && S.data.mistakes.length === 1 && !S.data.status[T[0]] && S.data.status[T[1]] && S.data.status[T[2]] && !S.data.levels[T[0]] && S.data.levels[T[1]]);
await R.undoReset(); ok('undo brings all back', JSON.stringify([S.data.attempts, S.data.mistakes, S.data.status, S.data.levels]) === before);
await R.doReset(R.PARTS.map(p => p.id), 'all'); ok('everything cleared, news and keys kept', !S.data.attempts.length && !Object.keys(S.data.status).length && S.data.news.length === notes && S.data.settings.aiKeys.length === 1);
for (const h of ['today', 'timer', 'progress', 'syllabus', 'mistakes', 'revision', 'quiz', 'settings']) { w.location.hash = '#/' + h; await sleep(150); ok('opens after reset: ' + h, !/went wrong|did not load/.test(doc.querySelector('#main').textContent)); }
console.log('FAILED', bad, 'errors', errors.length, errors.slice(0, 3).map(e => e.slice(0, 300))); process.exit(0);
