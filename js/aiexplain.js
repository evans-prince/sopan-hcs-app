// "Explain with AI" under any question, on every practice screen (update 21).
// Each explanation is kept on this device, so opening it again costs nothing. It never changes the marked answer.
import { S, IDX, save, today, quizPool, sectionOf } from './state.js';
import { h, icon, md } from './ui.js';
import * as G from './gemini.js';

const STYLE = { plain: '', simple: ' Explain it again in much simpler words, as if to a beginner, with one everyday example.', hindi: ' Write the explanation in simple Hindi (Devanagari script) with key English terms in brackets.' };
const keyOf = (q, how) => { const s = how + '|' + q.q + '|' + (q.options || []).join('|') + '|' + (q.answer ?? q.answerText ?? ''); let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = (a * 33 ^ c) >>> 0; b = (b * 31 + c) >>> 0; } return a.toString(36) + b.toString(36); };
// q: { q, options?, answer? (index), answerText?, explain?, passage?, facts?, drop? }, given: index of his choice
export function explainPrompt(q, given, how = 'plain') {
  const L = 'ABCDEFGH', opts = (q.options || []).map((o, i) => `${L[i]}) ${o}`).join('\n');
  const ans = q.answer != null && q.options ? `The marked answer is ${L[q.answer]}) ${q.options[q.answer]}.` : q.answerText ? `The marked answer is: ${q.answerText}.` : q.drop ? 'The commission dropped this question.' : 'No answer key is known.';
  return `Exam practice question:\n${q.passage ? q.passage.slice(0, 3000) + '\n\n' : ''}${q.q}\n${opts}\n\n${ans}${Number.isInteger(given) && given !== q.answer && q.options?.[given] ? ` The student chose ${L[given]}) ${q.options[given]}.` : ''}${q.explain ? `\nShort note already shown: ${q.explain}` : ''}${q.facts ? `\nFacts from the app's own card: ${q.facts}` : ''}\n\nExplain in under 130 words: why the marked answer is right, why each other option or statement is wrong${Number.isInteger(given) && given !== q.answer ? ', and the likely mix-up behind the student\'s choice' : ''}. Add one line to remember it by. If you think the marked answer is wrong, say so clearly and why. End with one place to check it (NCERT book and chapter, Article or official site).${STYLE[how]}`;
}
export function aiExplain(q, given) {
  if (q.fig || q.pass) return h('p', { class: 'small muted' }, `No AI help here: the AI cannot see the ${q.fig ? 'figure' : 'passage'}.`);
  const out = h('div', { class: 'gem-out' }); let busy = false;
  const all = () => S.data.aiExplain ||= {};
  const show = (r, how) => out.replaceChildren(h('div', { class: 'ai-label' }, r.by + ' · ' + r.day + ' · unchecked'), r.doubt ? h('p', { class: 'small warn-text' }, 'The AI doubts the marked answer. The official key still counts; check the book it names.') : null, h('div', { class: 'md small', html: md(r.a) }),
    h('div', { class: 'row gap wrap' }, Object.keys(STYLE).filter(k => k !== how).map(k => h('button', { class: 'link-btn small', onclick: () => run(k) }, { plain: 'Normal', simple: 'Simpler', hindi: 'In Hindi' }[k])), h('button', { class: 'link-btn small', onclick: () => run(how, true) }, 'Ask again')));
  async function run(how = 'plain', fresh = false) {
    const k = keyOf(q, how); if (all()[k] && !fresh) { show(all()[k], how); return; }
    if (busy) return; if (!G.hasKey()) { out.replaceChildren(h('p', { class: 'small' }, 'Add an AI key in ', h('a', { href: '#/settings' }, 'Settings'), ' first. Gemini has a free one.')); return; }
    busy = true; btn.disabled = true; out.replaceChildren(h('p', { class: 'small muted', role: 'status' }, 'Asking the AI…'));
    try {
      const a = await G.ask(explainPrompt(q, given, how), { system: G.SYSTEM, temperature: 0.2 }), r = { a, by: G.usedLabel(), at: Date.now(), day: today() };
      keep(k, r); save(); show(r, how);
    } catch (e) { out.replaceChildren(h('p', { class: 'small warn-text' }, e.message)); }
    busy = false; btn.disabled = false;
  }
  const saved = !!all()[keyOf(q, 'plain')];
  const btn = h('button', { class: 'btn2 sm', onclick: () => run() }, icon('spark', 14), saved ? ' Show the saved AI explanation' : ' Explain with AI');
  if (saved) { btn.hidden = true; show(all()[keyOf(q, 'plain')], 'plain'); } // already paid for, so no tap needed
  return h('div', { class: 'ai-explain' }, btn, out);
}
// What to print when a question comes without a written explanation.
export const noWhy = 'The paper gives no explanation, only the answer. You can use the AI below for one.';

function keep(k, r) {
  const all = S.data.aiExplain ||= {}; all[k] = r;
  const ks = Object.keys(all); if (ks.length > 2000) ks.sort((x, y) => all[x].at - all[y].at).slice(0, ks.length - 2000).forEach(x => delete all[x]);
}

// ---------- Many at once (update 24): his wrong answers first, then a subject he picks ----------
const EACH = 5; // questions per request
const SCHEMA = { type: 'OBJECT', properties: { items: { type: 'ARRAY', items: { type: 'OBJECT', properties: { n: { type: 'INTEGER' }, explanation: { type: 'STRING' }, key_doubtful: { type: 'BOOLEAN' } }, required: ['n', 'explanation', 'key_doubtful'] } } }, required: ['items'] };
const need = q => !q.fig && !q.pass && q.answer != null && q.options?.length && !q.explain && !(S.data.aiExplain || {})[keyOf(q, 'plain')];
export function waiting(sec) { // questions without an explanation yet, wrong answers first
  if (!sec) { const seen = new Set(); return (S.data.mistakes || []).filter(m => !m.fixed && need(m)).filter(m => { const k = keyOf(m, 'plain'); return !seen.has(k) && seen.add(k); }).map(m => ({ q: m, given: m.given })); }
  return IDX.topics.filter(t => sectionOf(t)?.id === sec).flatMap(quizPool).filter(need).map(q => ({ q }));
}
export async function explainMany(list, onStep = () => {}, stop = () => false) {
  let done = 0, missed = 0;
  for (let i = 0; i < list.length && !stop(); i += EACH) {
    const part = list.slice(i, i + EACH);
    const prompt = `Explain ${part.length} exam questions. For each, "explanation" is under 110 words: why the marked answer is right, why the others are wrong, one line to remember it by, and one place to check it (NCERT book and chapter, Article or official site). Set key_doubtful to true only if you have a clear reason to think the marked answer is wrong, and say the reason in the explanation. Return one item per question with its number n.\n\n` + part.map(({ q, given }, k) => `Question n=${k + 1}\n${q.passage ? q.passage.slice(0, 1500) + '\n' : ''}${q.q}\n${q.options.map((o, j) => 'ABCDEFGH'[j] + ') ' + o).join('\n')}\nMarked answer: ${'ABCDEFGH'[q.answer]}${Number.isInteger(given) && given !== q.answer ? '. The student chose ' + 'ABCDEFGH'[given] + ': add the likely mix-up' : ''}`).join('\n\n');
    const j = await G.ask(prompt, { system: G.SYSTEM, temperature: 0.2, json: true, schema: SCHEMA });
    const got = new Map((j?.items || []).map(x => [+x.n, x]));
    part.forEach(({ q }, k) => { const x = got.get(k + 1); if (!x || !String(x.explanation || '').trim()) { missed++; return; } keep(keyOf(q, 'plain'), { a: String(x.explanation).trim(), by: G.usedLabel(), at: Date.now(), day: today(), doubt: !!x.key_doubtful }); done++; });
    save(); onStep(done, missed);
  }
  return { done, missed };
}
// Card with a count, a size and a Stop button. Nothing is sent until he taps.
export function batchCard(onDone = () => {}) {
  const box = h('section', { class: 'card' }); let sec = '', size = 20, running = false, halt = false, msg = '';
  const draw = () => {
    const wait = waiting(sec), n = Math.min(size, wait.length);
    box.replaceChildren(h('h2', {}, 'Explanations in one go'),
      h('p', { class: 'small muted' }, `Your own AI key writes short explanations and saves them on this device. ${EACH} questions go in one request. They are always marked unchecked, and the answer key never changes.`),
      h('div', { class: 'row gap wrap' },
        h('select', { 'aria-label': 'Which questions', disabled: running, onchange: e => { sec = e.target.value; msg = ''; draw(); } }, h('option', { value: '', selected: !sec }, 'My wrong answers'), (IDX.children.pre || []).filter(s => IDX.topics.some(t => sectionOf(t)?.id === s && quizPool(t).length)).map(s => h('option', { value: s, selected: sec === s }, IDX.nodes[s].title))),
        h('select', { 'aria-label': 'How many', disabled: running, onchange: e => { size = +e.target.value; draw(); } }, [10, 20, 50].map(k => h('option', { value: k, selected: size === k }, k + ' at a time'))),
        running ? h('button', { class: 'btn2', onclick: () => { halt = true; msg = 'Stopping after this request…'; draw(); } }, 'Stop') : n ? h('button', { class: 'btn', onclick: () => go(wait.slice(0, n)) }, `Explain ${n} (${Math.ceil(n / EACH)} request${n > EACH ? 's' : ''})`) : null),
      h('p', { class: 'small', role: 'status' }, msg || (wait.length ? `${wait.length} waiting.` : sec ? 'Every question here has an explanation.' : 'No wrong answers are waiting for an explanation.')));
  };
  async function go(list) {
    if (!G.hasKey()) { msg = 'Add an AI key in Settings first. Gemini has a free one.'; draw(); return; }
    running = true; halt = false; msg = `Working: 0 of ${list.length}…`; draw();
    try { const r = await explainMany(list, d => { if (!halt) msg = `Working: ${d} of ${list.length}…`; draw(); }, () => halt); msg = `Saved ${r.done}.` + (r.missed ? ` ${r.missed} came back empty; try again.` : ''); }
    catch (e) { msg = e.message + ' What was finished is saved.'; }
    running = false; draw(); onDone();
  }
  draw(); return box;
}
