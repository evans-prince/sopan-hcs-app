// Subject quizzes, timed mock tests and past-year-question (PYQ) practice.
// Graded questions: only those with a known answer (starter facts, his own, saved Gemini ones).
// Past Prelims papers are marked from the answer keys in js/data/papers.js (update 20); each answer names its key.
// A question with no key can be answered by his own AI (labelled) or marked by himself. Mains questions are
// practised as timed answer writing.
import { S, IDX, change, save, uid, today, st, questionsFor, quizPool, sectionOf, papers, topicsUnder, fmt, fmtClock } from '../state.js';
import { addMistake } from '../mistakes.js';
import { reportQ } from '../about.js';
import { MAINS_Q, MAINS_SECTIONS } from '../data/mains.js';
import { h, icon, chip, toast, md, bars, srcLink, confirmBox, pc, qExtra } from '../ui.js';
import { setContext } from '../timer.js';
import * as G from '../gemini.js';
import { csatQs, CSAT_KEY, pastPrelims, paperQs, PAPER_LIST, pastFor, mixedMock, mixUsed, aiAnswer, markAnswer, askAI } from '../pastpapers.js';
import { aiExplain, noWhy } from '../aiexplain.js';
import { modelBox } from '../mainsai.js';
import { insertPicker } from './examples.js';
import { levelFor, LEVEL_PROMPT, styleExamples, levelOf, levelChip } from '../levels.js';

const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
const studied = t => st(t) !== 'todo';
export const subjects = () => papers().flatMap(p => IDX.children[p.id]).map(s => IDX.nodes[s]);

// ---------- Past Prelims papers (answer keys in js/data/papers.js) ----------
export const paperQuestions = paperQs;
// Where a shown answer comes from, and any doubt about it.
function keyLine(q) {
  const ai = q.answer == null && !q.drop ? aiAnswer(q) : null;
  if (ai) return h('div', { class: 'small warn-text' }, 'AI answer, not checked (' + ai.by + '). ', ai.why, ai.verify ? ' Check: ' + ai.verify : '');
  if (!q.key) return null;
  return h('div', { class: 'small muted' }, 'Answer from: ', srcLink(q.key), q.key.check ? ' ' + q.key.check : '', q.note ? h('div', { class: 'warn-text' }, q.note) : null);
}
const explainBtn = (q, given) => aiExplain({ ...q, answer: q.drop ? null : q.origin === 'pyq-file' ? markAnswer(q) : q.answer ?? null }, given);

// ---------- Subject score card ----------
export function subjectCard(sid) {
  const runs = (S.data.subjectRuns || []).filter(r => r.sid === sid);
  const tops = topicsUnder(sid);
  const at = S.data.attempts.filter(a => tops.includes(a.topicId));
  const acc = at.length ? at.filter(a => a.correct).length / at.length : null;
  const byTopic = tops.map(t => { const a = at.filter(x => x.topicId === t); return { t, n: a.length, pct: a.length ? a.filter(x => x.correct).length / a.length : null }; }).filter(x => x.n >= 2).sort((a, b) => a.pct - b.pct);
  const last = runs[runs.length - 1];
  return { runs, acc, n: at.length, last, weakest: byTopic.filter(x => x.pct < 0.7).slice(0, 3), studied: tops.filter(studied).length, total: tops.length, bank: tops.filter(studied).reduce((a, t) => a + quizPool(t).length, 0) };
}

export function render(params) {
  const [mode, arg] = params;
  if (mode === 'subject') return subjectQuiz(arg);
  if (mode === 'mock') return arg ? runMockFromSetup(arg) : mockSetup();
  if (mode === 'pyq') return pyqBrowser();
  if (mode === 'write') return writeAnswer(+arg);
  if (mode === 'topicpyq') return topicPyq(arg);
  return { el: h('div', {}, 'Unknown') };
}

// Past Prelims questions linked to one topic (update 18).
function topicPyq(id) {
  const el = h('div', { class: 'page' });
  if (!IDX.nodes[id]) return { el: h('p', {}, 'Topic not found') };
  let cleanup;
  import('./topic.js').then(({ linkedPYQ }) => {
    const qs = linkedPYQ(id).prelims.map(q => ({ ...q, topicId: id }));
    if (!qs.length) { el.append(h('p', { class: 'muted' }, 'No past Prelims questions are linked to this topic.')); return; }
    const go = instant => { cleanup?.(); el.replaceChildren(); cleanup = runner(el, { title: 'Past Prelims questions: ' + IDX.nodes[id].title, qs, seconds: instant ? 0 : qs.length * 72, feedback: instant ? 'instant' : 'end', kind: 'pyq' }); };
    el.append(modePick(qs, go));
  });
  return { el, title: 'Past Prelims questions', crumb: 'Past questions', topic: id, ctx: 'quiz:' + id + ':pyq', cleanup: () => cleanup?.() };
}

// Choose how a set of past questions runs: answers after each question, or a timed paper marked at the end.
function modePick(qs, go) {
  const keyed = qs.filter(q => markAnswer(q) != null).length, dropped = qs.filter(q => q.drop).length;
  const papersIn = [...new Set(qs.map(q => q.exam))].join(', ');
  return h('section', { class: 'card' }, h('h2', {}, qs.length + ' past question' + (qs.length === 1 ? '' : 's')), h('p', { class: 'small muted' }, `From ${papersIn}. ${keyed} have an answer` + (dropped ? `, ${dropped} dropped by the commission` : '') + '. Each answer names the key it came from.'),
    h('div', { class: 'row gap wrap' }, h('button', { class: 'btn', onclick: () => go(true) }, 'Show the answer after each question'), h('button', { class: 'btn2', onclick: () => go(false) }, `Timed (${Math.round(qs.length * 1.2)} min), marked at the end`)));
}

// ---------- Generic timed runner ----------
// opts: { title, qs, seconds, graded: bool, feedback: 'instant'|'end', onDone(result) }
function runner(el, { title, qs, seconds, feedback = 'end', kind, sid, marks }) {
  const key = q => q.drop ? null : q.origin === 'pyq-file' ? markAnswer(q) : q.answer ?? null;
  const ans = qs.map(() => null), timeSpent = qs.map(() => 0), marked = new Set();
  let i = 0, t0 = Date.now(), left = seconds, iv, finished = false, self = qs.map(() => null);
  const tick = () => { if (finished) return; left--; const c = el.querySelector('.countdown'); if (c) { c.textContent = fmtClock(Math.max(0, left)); c.classList.toggle('low', left < 60); } if (left <= 0) submit(true); };
  if (seconds) iv = setInterval(tick, 1000);
  const go = n => { timeSpent[i] += Date.now() - t0; t0 = Date.now(); i = n; draw(); };
  const submit = async (auto = false) => {
    if (!auto && ans.some(a => a == null) && !(await confirmBox('Submit now?', `${ans.filter(a => a == null).length} question(s) are unanswered.`, 'Submit'))) return;
    finished = true; clearInterval(iv); timeSpent[i] += Date.now() - t0; result();
  };
  const draw = () => {
    if (finished) return;
    const q = qs[i];
    el.replaceChildren(
      h('div', { class: 'exam-bar' }, h('b', {}, title), h('span', { class: 'small muted' }, `Question ${i + 1} of ${qs.length}`), seconds ? h('span', { class: 'countdown' }, fmtClock(left)) : null, h('button', { class: 'btn sm', onclick: () => submit() }, 'Submit')),
      h('div', { class: 'exam-grid' },
        h('section', { class: 'card quiz-card' },
          h('div', { class: 'row gap wrap small' }, h('a', { href: '#/topic/' + q.topicId, target: '_blank' }, IDX.nodes[q.topicId]?.title || ''), q.src?.label ? h('span', { class: 'muted' }, q.src.label) : null),
          levelOf(q) ? h('div', { class: 'small' }, levelChip(levelOf(q))) : null,
          h('h2', { class: 'q' + (q.q.length > 500 ? ' long' : '') }, q.q), qExtra(q),
          h('div', { class: 'opts' }, q.options.map((o, k) => h('button', { class: 'opt' + (ans[i] === k ? ' picked' : '') + (feedback === 'instant' && ans[i] != null && key(q) != null ? (k === key(q) ? ' right' : k === ans[i] ? ' wrong' : '') : ''), disabled: feedback === 'instant' && ans[i] != null, onclick: () => { ans[i] = ans[i] === k && feedback !== 'instant' ? null : k; draw(); } }, h('span', { class: 'opt-k' }, 'ABCD'[k]), o))),
          feedback === 'instant' && ans[i] != null ? h('div', { class: 'explain' }, h('b', {}, q.drop ? 'This question was dropped by the commission, so it is not marked.' : key(q) == null ? 'No answer key for this one.' : ans[i] === key(q) ? 'Correct. ' : `Not quite. The answer is ${'ABCD'[key(q)]}) ${q.options[key(q)]}. `), q.explain || h('span', { class: 'small muted' }, noWhy), keyLine(q), h('div', { class: 'small' }, 'Source: ', srcLink(q.src || {})), q.origin === 'pyq-file' && key(q) == null && !q.drop ? aiBtn([q], draw) : null, explainBtn(q, ans[i]), reportQ(q)) : null,
          h('div', { class: 'row gap wrap' }, h('button', { class: 'btn2', disabled: i === 0, onclick: () => go(i - 1) }, 'Previous'), h('button', { class: 'btn2', onclick: () => { marked.has(i) ? marked.delete(i) : marked.add(i); draw(); } }, marked.has(i) ? 'Unmark review' : 'Mark for review'),
            i < qs.length - 1 ? h('button', { class: 'btn', onclick: () => go(i + 1) }, 'Next') : h('button', { class: 'btn', onclick: () => submit() }, 'Finish'))),
        h('aside', { class: 'card palette' }, h('div', { class: 'k' }, 'Questions'), h('div', { class: 'pal' }, qs.map((_, k) => h('button', { class: 'pal-b' + (k === i ? ' cur' : '') + (ans[k] != null ? ' ans' : '') + (marked.has(k) ? ' mk' : ''), onclick: () => go(k) }, k + 1))),
          h('div', { class: 'small muted' }, `${ans.filter(a => a != null).length} answered · ${marked.size} marked`))));
  };
  // Ask the user's own AI for the answers that have no key, one after another.
  const aiBtn = (list, after) => h('button', { class: 'btn2 sm', onclick: async e => {
    if (!G.hasKey()) { toast('Add an AI key in Settings first.'); return; }
    const b = e.currentTarget; b.disabled = true; let n = 0;
    try { for (const q of list) { b.textContent = `Asking the AI… ${++n} of ${list.length}`; await askAI(q); } } catch (x) { toast(x.message, 4000); }
    after();
  } }, icon('spark', 14), list.length === 1 ? ' Answer with AI' : ` Answer these ${list.length} with AI`);
  const result = () => {
    setContext('quiz');
    let right;
    const drawResult = () => {
      right = qs.map((q, k) => key(q) != null ? ans[k] === key(q) : self[k]);
      const blank = qs.map((q, k) => ans[k] == null), noKey = qs.filter(q => key(q) == null && !q.drop && q.origin === 'pyq-file');
      const known = qs.map((q, k) => key(q) != null || self[k] != null);
      const nKnown = known.filter(Boolean).length, nRight = right.filter((r, k) => known[k] && r).length;
      const bySub = {}; qs.forEach((q, k) => { if (!known[k]) return; const s = sectionOf(q.pre || q.topicId)?.title || 'Other'; (bySub[s] ||= [0, 0]); bySub[s][1]++; if (right[k]) bySub[s][0]++; });
      el.replaceChildren(
        h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, title + ' · result'), h('h1', {}, nKnown ? `${nRight} / ${nKnown} correct` : 'Answers recorded'),
          h('p', { class: 'muted' }, `Time taken ${fmt(timeSpent.reduce((a, b) => a + b, 0) / 1000)} · average ${Math.round(timeSpent.reduce((a, b) => a + b, 0) / 1000 / qs.length)} s per question` + (blank.some(Boolean) ? ` · ${blank.filter(Boolean).length} left blank` : '') + (noKey.length ? ` · ${noKey.length} without an answer key: use your AI or mark them yourself below.` : '')),
          marks ? (() => { const w = qs.filter((q, k) => known[k] && ans[k] != null && !right[k]).length, out = marks.mark * qs.filter(q => !q.drop).length; return h('p', {}, h('b', {}, `Marks: ${(marks.mark * nRight - marks.neg * w).toFixed(2)} of ${out}`), h('span', { class: 'small muted' }, ` · ${nRight} right, ${w} wrong at -${marks.neg.toFixed(2)} each; blanks count 0 (in the HCS paper, that means you marked option E)`), marks.pass ? h('div', { class: marks.mark * nRight - marks.neg * w >= marks.pass / 100 * out ? 'good-text' : 'warn-text' }, `CSAT pass mark is ${marks.pass}%: ` + (marks.mark * nRight - marks.neg * w >= marks.pass / 100 * out ? 'you would pass.' : 'you would not pass, so your GS paper would not count.')) : null); })() : null, noKey.length ? aiBtn(noKey, drawResult) : null)),
        Object.keys(bySub).length ? h('section', { class: 'card' }, h('h2', {}, 'Accuracy by subject'), bars(Object.entries(bySub).map(([s, [r, n]]) => ({ label: s + ` (${n})`, value: r / n, display: pc(r / n), color: r / n < 0.6 ? '#C23B5A' : r / n < 0.8 ? '#B5651D' : '#0F8A6A' })), { max: 1 })) : null,
        h('section', { class: 'card' }, h('h2', {}, 'Every question'), h('div', { class: 'list' }, qs.map((q, k) => h('div', { class: 'list-row col' },
          h('div', { class: 'row gap wrap' }, h('b', {}, (k + 1) + '.'), q.q.length > 220 ? h('details', { class: 'small' }, h('summary', {}, q.q.slice(0, 160) + '…'), h('div', { class: 'pre' }, q.q)) : h('span', { class: 'small pre' }, q.q), qExtra(q)),
          h('div', { class: 'row gap wrap small' }, h('span', {}, 'Your answer: ' + (ans[k] != null ? 'ABCD'[ans[k]] + ') ' + q.options[ans[k]].slice(0, 60) : 'none')),
            q.drop ? chip('Dropped, not marked', 'mute') : key(q) != null ? [chip(right[k] ? 'Correct' : ans[k] == null ? 'Blank' : 'Wrong', right[k] ? 'ok' : 'warn'), right[k] ? null : h('b', {}, `Answer: ${'ABCD'[key(q)]}) ${q.options[key(q)]}`)] :
              [h('span', { class: 'muted' }, 'No answer key:'), h('button', { class: 'btn2 sm' + (self[k] === true ? ' on' : ''), onclick: () => { self[k] = true; right[k] = true; drawResult(); } }, 'I got it right'), h('button', { class: 'btn2 sm' + (self[k] === false ? ' on' : ''), onclick: () => { self[k] = false; right[k] = false; drawResult(); } }, 'I got it wrong')],
            h('span', { class: 'muted' }, Math.round(timeSpent[k] / 1000) + ' s'), q.src?.label ? h('span', { class: 'muted' }, q.src.label) : null), q.origin === 'pyq-file' ? keyLine(q) : null, q.explain ? h('div', { class: 'small muted' }, q.explain) : null, explainBtn(q, ans[k]), reportQ(q))))),
        h('div', { class: 'row gap wrap' }, h('button', { class: 'btn', onclick: () => { record(true); } }, 'Save result and add mistakes to revision'), h('button', { class: 'btn2', onclick: () => { record(false); } }, 'Save result (mistakes still go to the notebook)')));
    };
    let recorded = false;
    const record = addCards => {
      if (recorded) { toast('Already saved.'); return; }
      recorded = true;
      const known = qs.map((q, k) => (key(q) != null || self[k] != null) && ans[k] != null); // blanks are not counted as mistakes
      change(d => {
        qs.forEach((q, k) => { if (known[k]) d.attempts.push({ qid: q.id, topicId: q.pre || q.topicId, correct: !!right[k], at: Date.now(), ms: timeSpent[k], mode: kind, level: levelOf(q) }); });
        const run = { id: uid(), kind, sid: sid || null, title, at: Date.now(), n: qs.length, known: known.filter(Boolean).length, right: right.filter((r, k) => known[k] && r).length, secs: Math.round(timeSpent.reduce((a, b) => a + b, 0) / 1000) };
        if (kind === 'subject') d.subjectRuns = [...(d.subjectRuns || []), run]; else d.mocks = [...(d.mocks || []), run];
        if (addCards) qs.forEach((q, k) => { if (known[k] && !right[k]) d.cards.push({ id: uid(), topicId: q.topicId, front: q.q.slice(0, 700), back: key(q) != null ? 'ABCD'[key(q)] + ') ' + q.options[key(q)] + (q.explain ? '. ' + q.explain : '') : 'Check the answer in your source: ' + (q.src?.label || ''), src: q.src, due: today() }); });
      });
      qs.forEach((q, k) => { if (known[k] && !right[k]) addMistake({ source: q.origin === 'gemini' || q.ai ? 'ai' : kind === 'subject' ? 'subject' : kind === 'pyq' ? 'pyq' : 'mock', topicId: q.topicId, q: q.q, options: q.options, answer: key(q), answerText: key(q) != null ? q.options[key(q)] : '', given: ans[k], explain: q.explain, level: levelOf(q), src: q.src, note: q.note, fig: q.fig, pass: q.pass }); });
      toast((addCards ? 'Saved. Mistakes are now flashcards due today' : 'Result saved') + ' and in your mistake notebook.');
    };
    drawResult();
  };
  draw();
  return () => clearInterval(iv);
}

// ---------- Subject quiz ----------
function subjectQuiz(sid) {
  const sec = IDX.nodes[sid];
  const el = h('div', { class: 'page' });
  if (!sec) return { el: h('p', {}, 'Subject not found') };
  const tops = topicsUnder(sid).filter(studied);
  const past = tops.flatMap(pastFor);
  const seen = new Set(S.data.attempts.map(a => a.qid)), bank = shuffle([...tops.flatMap(t => questionsFor(t)), ...past]).sort((a, b) => seen.has(a.id) - seen.has(b.id)).slice(0, 10);
  const card = subjectCard(sid);
  let cleanup = null;
  const start = qs => { cleanup = runner(el, { title: sec.title + ' quiz', qs, seconds: 0, feedback: 'instant', kind: 'subject', sid }); };
  const gemini = async btn => {
    if (!G.hasKey()) { toast('Add an AI key in Settings first.'); return; }
    btn.disabled = true; btn.textContent = 'Asking the AI assistant…';
    try {
      const list = tops.map(t => `${t}: ${IDX.nodes[t].title}`).join('\n');
      const lvl = levelFor(sid), styleRef = await styleExamples(tops[0]);
      const j = await G.ask(`The student studies for the HCS exam. Subject: ${sec.title}. Topics he has studied (id: title):\n${list}${styleRef}\n\nWrite 10 multiple-choice questions for the HCS Prelims spread across these topics. ${LEVEL_PROMPT[lvl]} Set "level" for each question. Put the topic id in "subtopic". Exactly 4 options, one correct (answer index 0-3), a one-line explanation and in "verify" a reliable source to check.`, { json: true, schema: G.QUIZ_SCHEMA, system: G.SYSTEM, temperature: 0.6 });
      const qs = G.cleanQuiz(j).map(q => ({ id: 'g' + uid(), topicId: tops.includes(q.subtopic) ? q.subtopic : tops[0], q: q.q, options: q.options, answer: q.answer, explain: q.explain, level: q.level || lvl, src: { label: 'AI-made by ' + G.usedLabel() + ', unchecked' + (q.verify ? '; check: ' + q.verify : '') }, origin: 'gemini' }));
      if (!qs.length) throw new Error('The AI returned no usable questions.');
      start(qs);
    } catch (e) { toast(e.message, 4000); btn.disabled = false; btn.textContent = 'Make a 10-question quiz with AI'; }
  };
  el.append(h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, 'Subject quiz'), h('h1', {}, sec.title),
      h('p', { class: 'muted' }, `Drawn only from the ${tops.length} topic${tops.length === 1 ? '' : 's'} you have started or finished here (of ${topicsUnder(sid).length}). Answers show straight away.`))),
    scoreCardEl(sid, card),
    h('section', { class: 'card' }, h('div', { class: 'row gap wrap' },
      bank.length ? h('button', { class: 'btn', onclick: () => start(bank) }, `Start quiz (${bank.length} questions: your bank and ${past.length} past Prelims questions)`) : h('span', { class: 'muted' }, tops.length ? 'No graded questions saved for these topics yet.' : 'Start or finish a topic in this subject first.'),
      tops.length ? h('button', { class: 'btn2', onclick: e => gemini(e.currentTarget) }, icon('spark', 16), ' Make a 10-question quiz with AI') : null),
      h('p', { class: 'small muted' }, 'Your bank grows when you save questions: your own, past-paper ones with an answer, and AI quizzes you keep.')));
  return { el, title: sec.title + ' quiz', node: sid, crumb: 'Subject quiz', ctx: 'quiz:-:subject', cleanup: () => cleanup?.() };
}
export function scoreCardEl(sid, card = subjectCard(sid)) {
  const trend = card.runs.slice(-6);
  return h('section', { class: 'card' }, h('div', { class: 'row between wrap' }, h('h2', {}, 'Score card'), h('a', { class: 'btn sm', href: '#/quiz/subject/' + sid }, 'Take subject quiz')),
    h('div', { class: 'grid-4' },
      h('div', {}, h('div', { class: 'k' }, 'Last quiz'), h('div', { class: 'stat sm' }, card.last ? `${card.last.right}/${card.last.known}` : '–')),
      h('div', {}, h('div', { class: 'k' }, 'Accuracy'), h('div', { class: 'stat sm' }, card.acc != null ? pc(card.acc) + '' : '–'), h('div', { class: 'small muted' }, card.n + ' answers')),
      h('div', {}, h('div', { class: 'k' }, 'Studied'), h('div', { class: 'stat sm' }, `${card.studied}/${card.total}`), h('div', { class: 'small muted' }, 'topics started or done')),
      h('div', {}, h('div', { class: 'k' }, 'Trend'), trend.length ? h('div', { class: 'spark' }, trend.map(r => h('i', { style: { height: Math.max(8, 100 * r.right / Math.max(1, r.known)) + '%' }, title: `${r.right}/${r.known} on ${new Date(r.at).toLocaleDateString()}` }))) : h('div', { class: 'small muted' }, 'No quizzes yet'))),
    card.weakest.length ? h('p', { class: 'small' }, 'Pulling the score down: ', card.weakest.map((w, i) => [i ? ', ' : '', h('a', { href: '#/topic/' + w.t }, IDX.nodes[w.t].title), ` (${pc(w.pct)})`])) : null);
}

// ---------- Mock tests ----------
const MOCK_KEY = 'mockSetup';
function mockSetup() {
  const el = h('div', { class: 'page' });
  const graded = S.data.questions.filter(q => q.answer != null && IDX.nodes[q.topicId]);
  const studiedGraded = graded.filter(q => studied(q.topicId));
  const opt = (id, title, desc, n, mins, extra) => h('section', { class: 'card' }, h('h2', {}, title), h('p', { class: 'small' }, desc),
    h('div', { class: 'row gap wrap' }, h('span', { class: 'chip' }, n + ' questions'), mins ? h('span', { class: 'chip' }, mins + ' minutes') : null, extra),
    h('button', { class: 'btn', disabled: !n, onclick: () => { sessionStorage[MOCK_KEY] = JSON.stringify({ id, mins }); location.hash = '#/quiz/mock/' + encodeURIComponent(id); } }, 'Start'));
  const mocks = (S.data.mocks || []).slice(-8).reverse();
  el.append(h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, 'Mock tests'), h('h1', {}, 'Timed tests in exam format'),
      h('p', { class: 'muted' }, 'A countdown runs, nothing is marked until you submit, then you see score, accuracy by subject and time per question. Mistakes can go straight into revision.'))),
    h('section', { class: 'card' }, h('div', { class: 'row between wrap' }, h('div', {}, h('h2', {}, 'Looking for Mains?'), h('p', { class: 'small muted' }, 'Written mocks for GS I to IV are on their own page.')), h('a', { class: 'btn', href: '#/quiz/mainsmock' }, 'Mains mock test'))),
    h('h2', {}, 'Full mocks from real past questions'),
    h('div', { class: 'grid-2' },
      opt('mix:hcs', 'HCS pattern mock', '100 real past questions from HCS and UPSC papers, in the subject mix of the HCS papers. Each wrong answer costs a quarter mark. A new set every time; questions you have not had in a mixed mock come first.', 100, 120, chip('real questions', 'ok')),
      opt('mix:upsc', 'UPSC pattern mock', '100 real UPSC questions from 2016 to 2026, in the UPSC subject mix, 2 marks each, one third off for a wrong answer. Usually harder than HCS.', 100, 120, chip('real questions', 'ok'))),
    h('section', { class: 'card' }, h('h2', {}, 'Mock tests on other sites'), h('p', { class: 'small muted' }, 'Links only, found 27 Dec 2026. These are made by coaching sites, not by HPSC, so treat their answers with care. Some tests there are paid.'),
      h('div', { class: 'row gap wrap' }, [['Prepp: HCS mock tests (some free)', 'https://prepp.in/hpsc-exam/mock-test'], ['ToppersExam: HCS free tests', 'https://toppersexam.com/UPSC-EXAMS/HPSC-HCS-ALLIED-SERVICE/free-test_1578.html'], ['TestMocks: HPSC GS and CSAT', 'https://testmocks.com/exams/hpsc-haryana-psc']].map(([t, u]) => h('a', { class: 'btn2 sm', href: u, target: '_blank', rel: 'noopener' }, t)))),
    h('h2', {}, 'Real papers'),
    h('div', { class: 'grid-2' },
      opt('csat24', 'HCS CSAT 2024 (Paper II)', 'The real CSAT paper of 11 February 2024, with HPSC’s final key. You need 33% to pass; the result tells you. The reading passage (5 questions) opens on HPSC’s site.', 100, 120, chip('real paper', 'ok')),
      ...PAPER_LIST.map(x => { const qs = paperQs(x), k = qs.find(q => q.key)?.key; return opt('p:' + x, x + ' GS paper', `The real paper, marked automatically with negative marking. Answers: ${k.label}.${k.check ? ' ' + k.check : ''}`, qs.length, Math.round(qs.length * 1.2), chip('real paper', 'ok')); }),
      opt('bank', 'Mock from your question bank', `Questions with a known answer from topics you have studied: ${studiedGraded.length} available (of ${graded.length} in the bank). Marked automatically.`, Math.min(50, studiedGraded.length), Math.round(Math.min(50, studiedGraded.length) * 1.2), null),
      opt('gemini', 'AI mock (made now)', 'The AI writes a 25-question mock across the topics you have studied, weighted towards the bigger subjects. Marked automatically, but the questions are unchecked.', G.hasKey() ? 25 : 0, 30, G.hasKey() ? chip('AI-made', 'warn') : chip('needs an AI key', 'mute'))),
    h('p', { class: 'small muted' }, `Real past Prelims questions available: ${pastPrelims().length}. To see each answer straight away instead, use a topic's "Past Prelims questions" button.`),
    mocks.length ? h('section', { class: 'card' }, h('h2', {}, 'Your recent mocks'), h('div', { class: 'list' }, mocks.map(m => h('div', { class: 'list-row' }, h('span', {}, m.title), h('span', { class: 'small muted' }, new Date(m.at).toLocaleDateString()), chip(m.known ? `${m.right}/${m.known}` : 'unmarked'), h('span', { class: 'small muted' }, fmt(m.secs)))))) : null);
  return { el, title: 'Mock tests', crumb: 'Mock tests', ctx: 'quiz' };
}
function runMockFromSetup(id) {
  const el = h('div', { class: 'page' });
  const cfg = JSON.parse(sessionStorage[MOCK_KEY] || '{}');
  let cleanup = null;
  const go = (title, qs, mins, marks) => { cleanup = runner(el, { title, qs, seconds: Math.max(60, Math.round(mins * 60)), feedback: 'end', kind: 'mock', marks }); };
  id = decodeURIComponent(id);
  if (id === 'csat24') go('HCS CSAT 2024 (mock)', csatQs(), 120, CSAT_KEY);
  else if (id.startsWith('p:')) { const x = id.slice(2), qs = paperQs(x); go(x + ' GS (mock)', qs, cfg.mins || qs.length * 1.2, qs.find(q => q.key)?.key); }
  else if (id.startsWith('mix:')) { const k = id.slice(4), qs = mixedMock(k); mixUsed(qs); go(k === 'hcs' ? 'HCS pattern mock (real past questions)' : 'UPSC pattern mock (real past questions)', qs, 120, k === 'hcs' ? { neg: 0.25, mark: 1 } : { neg: 2 / 3, mark: 2 }); }
  else if (id === 'bank') { const qs = shuffle(S.data.questions.filter(q => q.answer != null && IDX.nodes[q.topicId] && studied(q.topicId))).slice(0, 50); go('Question-bank mock', qs, qs.length * 1.2); }
  else if (id === 'gemini') {
    el.append(h('p', { class: 'muted' }, 'The AI is writing your mock…'));
    const tops = IDX.topics.filter(studied);
    styleExamples(tops.find(t => /^(his|pol|geo|eco)/.test(t)) || tops[0]).then(styleRef => G.ask(`Write a 25-question HCS Prelims-style mock test for a student who has studied these topics:\n${tops.map(t => `${t}: ${IDX.nodes[t].title}`).join('\n')}${styleRef}\n\n${LEVEL_PROMPT.exam} Set "level" for each question. Spread questions across the topics, more for history, polity, geography and economy. Put the topic id in "subtopic". Exactly 4 options, one correct (answer index 0-3), a one-line explanation, and in "verify" a reliable source.`, { json: true, schema: G.QUIZ_SCHEMA, system: G.SYSTEM, temperature: 0.6 })
      .then(j => { const qs = G.cleanQuiz(j).map(q => ({ id: 'g' + uid(), topicId: tops.includes(q.subtopic) ? q.subtopic : tops[0], q: q.q, options: q.options, answer: q.answer, explain: q.explain, level: q.level || 'exam', origin: 'gemini', src: { label: 'AI-made by ' + G.usedLabel() + ', unchecked' + (q.verify ? '; check: ' + q.verify : '') } })); if (!qs.length) throw new Error('The AI returned no usable questions.'); go('AI mock', qs, qs.length * 1.2); }))
      .catch(e => el.replaceChildren(h('p', { class: 'warn-text' }, e.message), h('a', { class: 'btn2', href: '#/quiz/mock' }, 'Back')));
  }
  return { el, title: 'Mock test', crumb: 'Mock test', ctx: 'quiz:-:mock', cleanup: () => cleanup?.() };
}

// ---------- PYQ browser ----------
function pyqBrowser() {
  const el = h('div', { class: 'page' });
  const F = JSON.parse(sessionStorage.pyqF || '{}');
  const topicSec = {}; MAINS_SECTIONS.forEach(s => s.topics.forEach(t => { topicSec[t.id] = s.id; }));
  const P = pastPrelims(), byI = Object.fromEntries(P.filter(q => q.pyq != null).map(q => [q.pyq, q]));
  const all = [...MAINS_Q.map((q, i) => ({ ...q, i, pp: byI[i] })), ...P.filter(q => q.pyq == null).map(q => ({ q: q.q, exam: q.exam.replace(/ \d+$/, ''), year: +q.exam.slice(-4), topic: q.topicId, tag: q.src.label, i: null, pp: q }))];
  let cleanup;
  const exams = [...new Set(all.map(q => q.exam))].sort(), years = [...new Set(all.map(q => q.year))].sort().reverse();
  const draw = () => {
    sessionStorage.pyqF = JSON.stringify(F);
    const list = all.filter(q => (!F.paper || q.topic.split('-')[1] === F.paper) && (!F.exam || q.exam === F.exam) && (!F.year || q.year === +F.year) && (!F.sec || topicSec[q.topic] === F.sec) && (!F.left || !(S.data.pyqDone || {})[q.i]));
    const sel = (key, label, opts) => h('select', { 'aria-label': label, onchange: e => { F[key] = e.target.value; if (key === 'paper') F.sec = ''; draw(); } }, h('option', { value: '' }, label), opts.map(([v, l]) => h('option', { value: v, selected: String(F[key] || '') === String(v) }, l)));
    el.replaceChildren(h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, 'Past year questions'), h('h1', {}, 'Practise past questions'),
        h('p', { class: 'muted' }, `${all.length} questions, each with its tag. Mains questions are written answers: practise them against a timer. Prelims questions show their answer and where it came from.`))),
      h('div', { class: 'row gap wrap' }, sel('paper', 'All papers', [['eng', 'English'], ['hin', 'Hindi'], ['gs1', 'GS I'], ['gs2', 'GS II'], ['gs3', 'GS III'], ['gs4', 'GS IV']]), sel('exam', 'All exams', exams.map(x => [x, x])), sel('year', 'All years', years.map(y => [y, y])),
        sel('sec', 'All subjects', MAINS_SECTIONS.filter(s => !F.paper || s.paper === F.paper).map(s => [s.id, s.title.replace(/^Paper [IVX]+: /, '')])),
        h('label', { class: 'inline small' }, h('input', { type: 'checkbox', checked: !!F.left, onchange: e => { F.left = e.target.checked; draw(); } }), ' Not attempted yet'),
        h('a', { class: 'btn2 sm', href: '#/quiz/mock' }, 'Prelims papers as mocks'),
        (() => { const n = list.filter(q => q.pp && markAnswer(q.pp) != null); return n.length ? h('button', { class: 'btn sm', onclick: () => { cleanup = runner(el, { title: 'Past Prelims questions', qs: shuffle(n.map(q => q.pp)).slice(0, 25), seconds: 0, feedback: 'instant', kind: 'pyq' }); } }, `Practise ${Math.min(25, n.length)} with answers`) : null; })()),
      h('section', { class: 'card' }, h('div', { class: 'small muted' }, `${list.length} questions`), h('div', { class: 'pyq-list' }, list.slice(0, 80).map(q => h('div', { class: 'pyq' + ((S.data.pyqDone || {})[q.i] ? ' done' : '') },
        q.hindi ? h('div', { class: 'muted' }, `Hindi question: see page ${q.page} of your PDF.`) : h('div', { class: 'pyq-q pre' }, q.pp ? q.pp.q : q.q.slice(0, 420) + (q.q.length > 420 ? '…' : '')),
        h('div', { class: 'row gap wrap small' }, h('span', { class: 'chip ' + (q.exam.startsWith('HCS') ? 'ok' : 'info') }, q.tag), h('a', { href: '#/topic/' + q.topic }, IDX.nodes[q.topic]?.title || ''),
          /Mains/.test(q.exam) ? h('a', { class: 'btn sm', href: '#/quiz/write/' + q.i }, 'Write an answer (timed)') : q.pp ? h('details', {}, h('summary', {}, 'Options and answer'), h('ol', { class: 'abcd' }, q.pp.options.map((o, k) => h('li', { class: k === markAnswer(q.pp) ? 'good-text' : '' }, o))), q.pp.drop ? h('p', {}, 'Dropped by the commission.') : markAnswer(q.pp) != null ? h('b', {}, 'Answer: ' + 'ABCD'[markAnswer(q.pp)]) : null, keyLine(q.pp)) : null,
          (S.data.pyqDone || {})[q.i] ? chip('attempted', 'ok') : null)))), list.length > 80 ? h('p', { class: 'small muted' }, 'Showing 80. Narrow the filters to see the rest.') : null));
  };
  draw();
  return { el, title: 'Past year questions', crumb: 'Past year questions', ctx: 'quiz', cleanup: () => cleanup?.() };
}

// ---------- Timed answer writing ----------
function writeAnswer(i) {
  const q = MAINS_Q[i];
  const el = h('div', { class: 'page' });
  if (!q) return { el: h('p', {}, 'Question not found') };
  let left = 7 * 60, iv = null, started = false;
  const ta = h('textarea', { rows: 16, placeholder: 'Write your answer here. Intro, body with headings or points, conclusion.', 'aria-label': 'Your answer', oninput: () => { if (!started) startAt = Date.now(); wc.textContent = (ta.value.trim() ? ta.value.trim().split(/\s+/).length : 0) + ' words'; if (!started) startT(); } });
  const wc = h('span', { class: 'small muted' }, '0 words');
  const cd = h('span', { class: 'countdown' }, fmtClock(left));
  const fb = h('div', { class: 'gem-out' });
  const startT = () => { started = true; iv = setInterval(() => { left--; cd.textContent = fmtClock(Math.max(0, left)); cd.classList.toggle('low', left < 60); if (left === 0) toast('Time is up. Finish your sentence and save.', 4000); }, 1000); };
  const saveNote = () => {
    if (!ta.value.trim()) { toast('Write something first.'); return; }
    change(d => { d.pyqDone = { ...(d.pyqDone || {}), [i]: Date.now() }; d.notes.unshift({ id: uid(), title: 'Answer: ' + (q.q || 'Hindi question').slice(0, 70), body: (q.q ? q.q + '\n\n' : '') + 'My answer (' + wc.textContent + ', ' + fmt(timeUsed()) + '):\n\n' + ta.value.trim() + (fb.dataset.text ? '\n\nAI feedback (' + G.usedLabel() + '):\n' + fb.dataset.text : ''), topicIds: [q.topic], src: { type: 'pyq', label: q.tag + (q.url ? ', Q' + q.no : ' (compiled question list, p. ' + q.page + ')'), url: q.url || '' }, created: Date.now() }); });
    toast('Answer saved to Notes on this topic.');
  };
  let startAt = Date.now(); const timeUsed = () => (Date.now() - startAt) / 1000;
  const feedback = async () => {
    if (!G.hasKey()) { toast('Add an AI key in Settings first.'); return; }
    if (ta.value.trim().length < 40) { toast('Write more of the answer first.'); return; }
    fb.replaceChildren(h('p', { class: 'muted' }, 'The AI is reading your answer…'));
    try {
      const r = await G.ask(`HCS/UPSC Mains question (${q.tag}):\n"${q.q}"\n\nStudent's answer:\n"""${ta.value.slice(0, 8000)}"""\n\nGive examiner-style feedback: 1) does it answer the directive word (discuss, examine, critically analyse…), 2) structure (intro, body, conclusion), 3) important points missing, 4) facts that look wrong or need a source, 5) one way to improve. Be specific and brief. Do not write a full model answer.`, { system: G.SYSTEM });
      fb.dataset.text = r;
      fb.replaceChildren(h('div', { class: 'ai-label' }, G.usedLabel() + ' feedback · check it, it can be wrong'), h('div', { class: 'md', html: md(r) }), h('p', { class: 'small muted' }, 'Saving the answer also saves this feedback with it.'));
    } catch (e) { fb.replaceChildren(h('p', { class: 'warn-text' }, e.message)); }
  };
  el.append(h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, 'Answer writing · ' + q.tag), h('h1', { class: 'q pre' + (q.q.length > 400 ? ' long' : '') }, q.hindi ? `Hindi question (see page ${q.page} of your PDF)` : q.q),
      h('div', { class: 'row gap wrap small' }, h('a', { href: '#/topic/' + q.topic }, IDX.nodes[q.topic]?.title || ''), h('span', { class: 'muted' }, q.url ? h('a', { href: q.url + '#page=' + q.page, target: '_blank', rel: 'noopener' }, `${q.host || 'HPSC paper'}, Q${q.no}`) : 'From a compiled HCS Mains question list, page ' + q.page)))),
    h('section', { class: 'card' }, h('div', { class: 'row gap wrap' }, h('label', { class: 'inline small' }, 'Time ', h('select', { onchange: e => { left = +e.target.value * 60; cd.textContent = fmtClock(left); } }, [[7, '7 min (10 marks)'], [11, '11 min (15 marks)'], [15, '15 min'], [30, '30 min (essay part)']].map(([v, l]) => h('option', { value: v }, l)))), cd, wc,
        h('span', { class: 'small muted' }, 'The countdown starts when you begin typing.')),
      ta, h('div', { class: 'row gap wrap' }, h('button', { class: 'btn', onclick: saveNote }, 'Save answer to notes'), h('button', { class: 'btn2', onclick: () => insertPicker(txt => { const a = ta.selectionStart ?? ta.value.length, b = ta.selectionEnd ?? a; ta.value = ta.value.slice(0, a) + txt + ta.value.slice(b); ta.dispatchEvent(new Event('input')); ta.focus(); }, q.topic) }, icon('quote', 16), ' Insert example or quote'), h('button', { class: 'btn2', onclick: feedback }, icon('spark', 16), ' Feedback from AI'), h('a', { class: 'btn2', href: '#/quiz/pyq' }, 'Back to questions')), fb,
      q.q && !q.pass && !/^\s*\[|abridged/i.test(q.q) ? h('div', {}, modelBox(i, q.words || +(q.q.match(/(\d+) words/) || [0, 200])[1], () => ta.value.trim().length >= 40), h('p', { class: 'small muted' }, 'HPSC and UPSC publish no model answers for Mains, so this one is written by your AI key.')) : null));
  return { el, title: 'Answer writing', crumb: 'Answer writing', topic: q.topic, ctx: `quiz:${q.topic}:write`, cleanup: () => clearInterval(iv) };
}
