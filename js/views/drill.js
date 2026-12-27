import { S, IDX, change } from '../state.js';
import { addMistake } from '../mistakes.js';
import { h, icon, chip, toast } from '../ui.js';
import * as C from '../csatgen.js';
import { pastFor } from '../pastpapers.js';
import * as G from '../gemini.js';
import { aiExplain } from '../aiexplain.js';
import { levelFor, levelChip, levelPicker, recordLevel, LABEL } from '../levels.js';

// Practice-first drills (update 14). A practice-first topic opens here: questions straight away, a timer, a hint
// on request, the worked solution after each answer, and the method card only when stuck or after a wrong answer.
// Speed and accuracy are kept per question type, and the drill suggests which type to practise next.

export const modeOf = id => (S.data.studyMode || {})[id] || (C.PRACTICE_DEFAULT.has(id) ? 'practice' : 'learn');
export const hasDrill = id => !!C.TOPIC_TYPES[id];
export function setMode(id, m) { change(d => { d.studyMode = { ...(d.studyMode || {}), [id]: m }; }); }

const stats = t => (S.data.drill || {})[t] || { n: 0, right: 0, secs: 0 };
export function suggest(types) {
  const untried = types.find(t => stats(t).n < 3);
  if (untried) return untried;
  let best = types[0], score = -1;
  for (const t of types) { const s = stats(t), acc = s.right / s.n, slow = Math.max(0, s.secs / s.n / C.typeInfo(t).target - 1); const sc = (1 - acc) * 2 + slow; if (sc > score) { score = sc; best = t; } }
  return best;
}
function record(t, ok, secs, level) {
  change(d => {
    const all = d.drill || {}, s = all[t] || { n: 0, right: 0, secs: 0 };
    all[t] = { n: s.n + 1, right: s.right + (ok ? 1 : 0), secs: s.secs + Math.min(secs, 600) }; d.drill = all;
    (d.drillLog ||= []).push({ t, ok, secs: Math.round(secs), at: Date.now(), level: level || null }); if (d.drillLog.length > 500) d.drillLog.splice(0, d.drillLog.length - 500);
  });
}

export function modeSwitch(id, onChange) {
  const m = modeOf(id);
  return h('div', { class: 'mode-switch', role: 'radiogroup', 'aria-label': 'How to study this topic' },
    [['learn', 'Learn first'], ['practice', 'Practice first']].map(([k, l]) => h('button', { role: 'radio', 'aria-checked': m === k, class: m === k ? 'on' : '', onclick: () => { setMode(id, k); onChange?.(k); } }, l)));
}

export function render([id, type]) {
  const n = IDX.nodes[id], types = C.TOPIC_TYPES[id];
  if (!n || !types) return { el: h('div', { class: 'card' }, h('h2', {}, 'No drill for this topic'), h('a', { href: '#/topic/' + id }, 'Open the topic page')) };
  const el = h('div', { class: 'page drill' });
  let cur = null, t0 = 0, tick, chosen = type && types.includes(type) ? type : null, aiQueue = [], aiBusy = false;
  const stage = h('div', { class: 'card drill-q' }), side = h('div', { class: 'stack' });
  const clock = h('span', { class: 'drill-clock', 'aria-live': 'off' }, '0 s');
  const startClock = () => { clearInterval(tick); t0 = Date.now(); tick = setInterval(() => { clock.textContent = Math.round((Date.now() - t0) / 1000) + ' s'; }, 1000); clock.textContent = '0 s'; };
  const stopClock = () => { clearInterval(tick); return (Date.now() - t0) / 1000; };

  const methodCard = t => h('div', { class: 'method-card' }, h('b', {}, 'Method: ' + C.typeInfo(t).label.replace(' (AI-made)', '')), h('ul', {}, C.typeInfo(t).method.map(x => h('li', {}, x))));
  const tableEl = tb => h('table', { class: 'di-table' }, h('thead', {}, h('tr', {}, tb.cols.map(c => h('th', {}, c)))), h('tbody', {}, tb.rows.map(r => h('tr', {}, r.map(c => h('td', {}, String(c)))))));

  async function fillAI(t) {
    if (!G.hasKey()) return false;
    aiBusy = true; stage.replaceChildren(h('p', { class: 'muted' }, 'Asking the AI for new questions…'));
    try {
      const j = await G.ask(C.AI_TYPES[t].prompt, { json: true, system: G.SYSTEM, temperature: 0.9 });
      const qs = (j.questions || []).filter(q => Array.isArray(q.options) && q.options.length === 4 && q.answer >= 0 && q.answer < 4);
      aiQueue = qs.map(q => ({ type: t, ai: true, passage: j.passage, q: q.q, opts: q.options, ans: q.options[q.answer], steps: [q.why || ''], hint: C.AI_TYPES[t].method[0], by: G.usedLabel?.() || '' }));
      return aiQueue.length > 0;
    } catch (e) { stage.replaceChildren(h('p', { class: 'warn-text' }, e.message)); return null; } finally { aiBusy = false; }
  }

  async function next() {
    const t = chosen || suggest(types);
    if (C.AI_TYPES[t]) {
      if (!aiQueue.length || aiQueue[0].type !== t) {
        const ok = await fillAI(t);
        if (ok === false) { stage.replaceChildren(h('h3', {}, C.typeInfo(t).label), h('p', {}, 'These questions are made by the AI with your own key. Add a key in Settings to use them.'), h('a', { class: 'btn', href: '#/settings' }, 'Open Settings'), types.length > 1 ? h('p', { class: 'small muted' }, 'Or pick another question type above.') : null); return; }
        if (ok === null) return;
      }
      cur = aiQueue.shift();
    } else cur = C.makeQuestionAt(t, levelFor(id));
    show();
  }

  function show() {
    const q = cur, info = C.typeInfo(q.type); let done = false;
    const extra = h('div', {});
    const opts = h('div', { class: 'opt-list' }, q.opts.map(o => h('button', { class: 'opt', onclick: e => answer(o, e.currentTarget) }, o)));
    function answer(o, btn) {
      if (done) return; done = true; const secs = stopClock(), ok = o === q.ans;
      btn.classList.add(ok ? 'right' : 'wrong'); [...opts.children].forEach(b => { if (b.textContent === q.ans) b.classList.add('right'); b.disabled = true; });
      record(q.type, ok, secs, q.level); if (!q.ai) recordLevel(id, ok); if (!ok) addMistake({ source: 'drill', topicId: IDX.nodes[id] ? id : null, q: (q.passage ? q.passage.slice(0, 600) + '\n\n' : '') + q.q, options: q.opts, answer: q.opts.indexOf(q.ans), given: q.opts.indexOf(o), explain: q.steps.filter(Boolean).join(' '), level: q.level });
      extra.replaceChildren(
        h('p', { class: ok ? 'good-text' : 'warn-text' }, ok ? `Right, in ${Math.round(secs)} s` : `Not quite. The answer is ${q.ans}.`, h('span', { class: 'small muted' }, ` Target about ${info.target} s.`)),
        h('div', { class: 'worked' }, h('b', {}, q.ai ? 'Why' : 'Worked solution'), h('ol', {}, q.steps.filter(Boolean).map(s => h('li', {}, s)))),
        ok ? null : methodCard(q.type),
        aiExplain({ q: q.q + (q.table ? '\nTable: ' + JSON.stringify(q.table) : ''), options: q.opts, answer: q.opts.indexOf(q.ans), passage: q.passage, explain: q.steps.filter(Boolean).join(' ') }, q.opts.indexOf(o)),
        h('div', { class: 'row gap wrap' }, h('button', { class: 'btn', onclick: next }, 'Next question'), ok ? h('button', { class: 'link-btn small', onclick: e => { e.currentTarget.replaceWith(methodCard(q.type)); } }, 'See the method') : null));
      drawSide();
    }
    stage.replaceChildren(
      h('div', { class: 'row between wrap' }, h('div', { class: 'k' }, info.label), h('div', { class: 'row gap' }, levelChip(q.level), clock)),
      q.ai ? h('p', { class: 'small warn-text' }, 'AI-made question' + (q.by ? ' (' + q.by + ')' : '') + '. The AI can be wrong: check the explanation against the passage before trusting it.') : null,
      q.passage ? h('div', { class: 'passage' }, q.passage) : null,
      q.table ? tableEl(q.table) : null,
      h('h3', {}, q.q), opts,
      h('div', { class: 'row gap wrap' }, h('button', { class: 'btn2 sm', onclick: e => { if (done) return; e.currentTarget.replaceWith(h('p', { class: 'small hint' }, 'Hint: ' + q.hint)); } }, 'Hint'),
        h('button', { class: 'link-btn small', onclick: e => { if (done) return; e.currentTarget.replaceWith(methodCard(q.type)); } }, "I'm stuck: show the method")),
      extra);
    startClock();
  }

  function drawSide() {
    const sug = suggest(types);
    side.replaceChildren(
      h('section', { class: 'card' }, h('h2', {}, 'Question types'),
        h('div', { class: 'set-chips' }, h('button', { class: 'chip ' + (!chosen ? 'info' : ''), onclick: () => { chosen = null; next(); drawSide(); } }, 'Suggested: ' + C.typeInfo(sug).label),
          types.map(t => h('button', { class: 'chip ' + (chosen === t ? 'info' : ''), onclick: () => { chosen = t; next(); drawSide(); } }, C.typeInfo(t).label))),
        h('table', { class: 'drill-stats' }, h('thead', {}, h('tr', {}, h('th', {}, 'Type'), h('th', {}, 'Done'), h('th', {}, 'Right'), h('th', {}, 'Avg time'))),
          h('tbody', {}, types.map(t => { const s = stats(t); return h('tr', { class: t === sug ? 'sug' : '' }, h('td', {}, C.typeInfo(t).label), h('td', {}, s.n), h('td', {}, s.n ? Math.round(100 * s.right / s.n) + '%' : '–'), h('td', {}, s.n ? Math.round(s.secs / s.n) + ' s' : '–')); }))),
        h('p', { class: 'small muted' }, 'Suggested next: the type you have tried least (under 3 questions), otherwise the one with the lowest accuracy or furthest over its target time.')),
      h('section', { class: 'card' }, h('h2', {}, 'Difficulty'), levelPicker(id, () => { drawSide(); }), h('p', { class: 'small muted' }, 'Basic and Moderate are one-step questions. Exam level and Tough add multi-step ones like the real CSAT paper (successive changes, relative speed, work left after someone leaves, mixtures, two-row data tables, interleaved series, clock hands, remainders). Adapting: 3 right in a row moves you up a level, 2 wrong in a row moves you down.')),
      h('section', { class: 'card' }, h('h2', {}, 'How these questions are made'),
        h('p', { class: 'small' }, 'Number questions are built from random numbers with the answer worked out in code, so they never run out and the answer is always right. Reading, decision-making and statement-reasoning questions are made by the AI with your own key and are labelled AI-made.'),
        h('p', { class: 'small muted' }, 'Your past-paper file has HCS and UPSC Prelims GS questions but no CSAT paper, so no real CSAT questions are included yet. Add CSAT past papers in Quiz > Past year questions and they will show in the topic\'s quiz.')));
  }

  el.append(
    h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, 'Practice first'), h('h1', {}, n.title), pastFor(id).length ? h('p', {}, h('a', { class: 'btn2 sm', href: '#/quiz/' + id }, `Real CSAT questions (${pastFor(id).length})`)) : null,
      h('p', { class: 'muted' }, 'Solve first. Use a hint or the method only if you need it, and read the worked solution after each answer.')),
      h('div', { class: 'row gap wrap' }, modeSwitch(id, m => { if (m === 'learn') location.hash = '#/topic/' + id; }), h('a', { class: 'btn2 sm', href: '#/topic/' + id }, 'Topic page'))),
    h('div', { class: 'grid-topic' }, stage, side));
  drawSide(); next();
  return { el, title: 'Practice: ' + n.title, topic: id, crumb: 'Practice', ctx: 'topic:' + id, cleanup: () => clearInterval(tick) };
}
