import 'fake-indexeddb/auto';
import { JSDOM } from 'jsdom';
import { readFileSync } from 'fs';
const APP = process.argv[2];
const dom = new JSDOM(readFileSync(APP + '/index.html', 'utf8'), { url: 'http://localhost/#/today', pretendToBeVisual: true });
const w = dom.window; w.HTMLCanvasElement.prototype.getContext = () => null; /* jsdom cannot draw */ const errors = [];
for (const k of ['window', 'document', 'location', 'navigator', 'HTMLElement', 'Node', 'CustomEvent', 'Event', 'getComputedStyle', 'requestAnimationFrame', 'sessionStorage', 'localStorage', 'Blob', 'FileReader']) Object.defineProperty(globalThis, k, { value: w[k] ?? globalThis[k], configurable: true, writable: true });
globalThis.CSS = { escape: s => s }; w.CSS = globalThis.CSS; globalThis.ResizeObserver = class { observe() {} disconnect() {} }; w.scrollTo = () => {}; globalThis.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = function () {};
console.error = (...a) => errors.push(a.map(x => x?.stack || String(x)).join(' '));
const calls = [];
let plan = {};
globalThis.fetch = async (url, opts) => {
  const body = JSON.parse(opts.body); calls.push({ url, headers: opts.headers, body });
  const host = new URL(url).host; const p = plan[host] || 'ok';
  const H = { get: () => null };
  if (p === 'busy') return { ok: false, status: 429, headers: H, json: async () => ({ error: { message: 'Resource exhausted', status: 'RESOURCE_EXHAUSTED' } }) };
  if (p === 'badkey') return { ok: false, status: 401, headers: H, json: async () => ({ error: { message: 'invalid x-api-key', type: 'authentication_error' } }) };
  if (p === 'cors') throw new TypeError('Failed to fetch');
  if (host.includes('googleapis')) return { ok: true, headers: H, json: async () => ({ candidates: [{ content: { parts: [{ text: 'gemini says ready' }] } }] }) };
  if (host.includes('anthropic')) return { ok: true, headers: H, json: async () => ({ stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: body.messages[0].content.includes('JSON') ? '```json\n{"questions":[{"question":"Q?","options":["a","b","c","d"],"answer":2,"explanation":"x"}]}\n```' : 'claude says ready' }] }) };
  return { ok: true, headers: H, json: async () => ({ choices: [{ message: { content: 'openai-style says ready' } }] }) };
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
// First launch: the known picker should open by itself.
await import(APP + '/js/app.js'); await sleep(700);
const st = await import(APP + '/js/state.js');
const G = await import(APP + '/js/gemini.js');
const modalT = w.document.querySelector('.modal h2')?.textContent;
console.log('first-launch modal:', modalT);
// Tick the first subject of Prelims GS and save
const sub = w.document.querySelector('.known-sub summary input'); sub.checked = true; sub.dispatchEvent(new w.Event('change'));
[...w.document.querySelectorAll('.modal-foot button')].find(b => b.textContent === 'Save').click(); await sleep(200);
const known = Object.entries(st.S.data.status).filter(([, v]) => v.s === 'known').map(([k]) => k);
console.log('known marked:', known.length, 'knownAsked:', st.S.data.settings.knownAsked);
const gs = st.topicsUnder('pre');
console.log('coverage pre:', st.coverage(gs).toFixed(4), '| a known topic isDone:', st.isDone(known[0]));
const unlocked = st.IDX.topics.filter(t => st.IDX.nodes[t].prereq.length && st.IDX.nodes[t].prereq.every(p => known.includes(p)));
console.log('topics unlocked by known:', unlocked.length, unlocked.slice(0, 2).map(t => st.isReady(t)));
const rv = st.topicReviewsDue(st.addDays(st.today(), 20)).filter(r => r.known);
console.log('known in review queue at 14 days:', rv.length, rv[0]?.due);
// Old key migration happened in load: simulate by setting geminiKey and reloading state
// Keys
st.S.data.settings.aiKeys = [
  { id: 'a', provider: 'gemini', label: 'Free Gemini', model: 'gemini-3.8-flash', tier: 'free', key: 'g1' },
  { id: 'b', provider: 'anthropic', label: 'Paid Claude', model: '', tier: 'paid', key: 'c1' },
  { id: 'c', provider: 'openai', label: 'OpenAI', model: 'some-model', tier: 'paid', key: 'o1' }];
let fb = null; w.addEventListener('ai-fallback', e => { fb = e.detail; });
plan = { 'generativelanguage.googleapis.com': 'busy' };
console.log('1 fallback answer:', await G.ask('hi'), '| used:', G.usedLabel(), '| toast event:', !!fb);
const ac = calls.find(c => c.url.includes('anthropic'));
console.log('anthropic headers ok:', ac.headers['anthropic-dangerous-direct-browser-access'] === 'true', ac.headers['x-api-key'] === 'c1', ac.body.model, JSON.stringify(ac.body.output_config));
console.log('2 gemini resting, next call goes straight to claude:', await G.ask('hi'));
plan = { 'api.anthropic.com': 'badkey', 'generativelanguage.googleapis.com': 'busy' };
try { await G.ask('hi'); console.log('3 FAIL no error'); } catch (e) { console.log('3 bad key is shown, not skipped:', e.message.slice(0, 80)); }
plan = { 'api.anthropic.com': 'cors' };
calls.length = 0; console.log('4 network/CORS falls back:', await G.ask('hi', { }), calls.map(c => new URL(c.url).host).join(' > '));
plan = {};
const j = await G.ask('make quiz', { json: true, schema: G.QUIZ_SCHEMA, only: 'b' });
console.log('5 claude JSON parsed:', G.cleanQuiz(j).length, '| schema in prompt lower-case:', calls.at(-1).body.messages[0].content.includes('"type":"object"'));
try { await G.ask('x', { search: true, only: 'b' }); } catch (e) { console.log('6 search on claude key:', e.message.slice(0, 70)); }
// Export excludes keys
const S = await import(APP + '/js/views/settings.js');
let saved; const RB = globalThis.Blob; globalThis.Blob = w.Blob = class { constructor(p) { this.t = p.join(""); } }; w.URL.createObjectURL = b => { saved = b; return "blob:x"; }; globalThis.URL.createObjectURL = w.URL.createObjectURL;
await S.exportAll(false); const txt = saved.t; globalThis.Blob = w.Blob = RB;
console.log('7 backup has keys?', /g1|c1|o1/.test(txt.replace(/"(id|qid)":"[^"]*"/g, '')), '| aiKeys in backup:', JSON.parse(txt).state.settings.aiKeys.length);
// Settings page shows the list
w.location.hash = '#/settings'; await sleep(400);
console.log('8 settings key rows:', w.document.querySelectorAll('.key-row').length, '| known button:', !![...w.document.querySelectorAll('button')].find(b => b.textContent === 'Mark topics I already know'));
// topic page known nudge
w.location.hash = '#/topic/' + known[0]; await sleep(400);
console.log('9 topic nudge:', [...w.document.querySelectorAll('.prompt')].map(p => p.textContent.slice(0, 70)).join(' | '));
console.log('errors', errors.length, errors.slice(0, 3));
process.exit(0);
