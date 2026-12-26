// "Explain with AI" under any question, on every practice screen (update 21).
// Each explanation is kept on this device, so opening it again costs nothing. It never changes the marked answer.
import { S, save, today } from './state.js';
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
  const out = h('div', { class: 'gem-out' }); let busy = false;
  const all = () => S.data.aiExplain ||= {};
  const show = (r, how) => out.replaceChildren(h('div', { class: 'ai-label' }, r.by + ' · unchecked'), h('div', { class: 'md small', html: md(r.a) }),
    h('div', { class: 'row gap wrap' }, Object.keys(STYLE).filter(k => k !== how).map(k => h('button', { class: 'link-btn small', onclick: () => run(k) }, { plain: 'Normal', simple: 'Simpler', hindi: 'In Hindi' }[k])), h('button', { class: 'link-btn small', onclick: () => run(how, true) }, 'Ask again')));
  async function run(how = 'plain', fresh = false) {
    const k = keyOf(q, how); if (all()[k] && !fresh) { show(all()[k], how); return; }
    if (busy) return; if (!G.hasKey()) { out.replaceChildren(h('p', { class: 'small' }, 'Add an AI key in ', h('a', { href: '#/settings' }, 'Settings'), ' first. Gemini has a free one.')); return; }
    busy = true; btn.disabled = true; out.replaceChildren(h('p', { class: 'small muted', role: 'status' }, 'Asking the AI…'));
    try {
      const a = await G.ask(explainPrompt(q, given, how), { system: G.SYSTEM, temperature: 0.2 }), r = { a, by: G.usedLabel(), at: Date.now(), day: today() };
      all()[k] = r; const ks = Object.keys(all()); if (ks.length > 600) ks.sort((x, y) => all()[x].at - all()[y].at).slice(0, ks.length - 600).forEach(x => delete all()[x]);
      save(); show(r, how);
    } catch (e) { out.replaceChildren(h('p', { class: 'small warn-text' }, e.message)); }
    busy = false; btn.disabled = false;
  }
  const saved = !!all()[keyOf(q, 'plain')];
  const btn = h('button', { class: 'btn2 sm', onclick: () => run() }, icon('spark', 14), saved ? ' Show the saved AI explanation' : ' Explain with AI');
  return h('div', { class: 'ai-explain' }, btn, out);
}
// What to print when a question comes without a written explanation.
export const noWhy = 'This question has no written explanation yet. Tap Explain with AI for one.';
