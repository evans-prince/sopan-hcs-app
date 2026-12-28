import { S, IDX, change, accuracy, quizPool, sectionOf, st, uid, papers, topicsUnder, today, setStatus } from '../state.js';
import { addMistake } from '../mistakes.js';
import { reportQ } from '../about.js';
import { levelOf, levelChip, recordLevel } from '../levels.js';
import { h, icon, chip, srcLink, toast, bars, pc, qExtra } from '../ui.js';
import { questionForm, addNote } from './topic.js';
import { aiExplain, noWhy, batchCard } from '../aiexplain.js';

const SET = 10; // questions per topic quiz
const ORIGIN = { 'hssc-file': ['HSSC past question', ''], 'pyq-file': ['Real past question', ''], starter: ['Starter fact', 'Written by the app builder; check the source'], user: ['Your question', ''], pyq: ['Past paper', 'Real exam question you added'], gemini: ['AI-made', 'AI-made; check before trusting'] };

export async function render([id, ...rest]) {
  if (['subject', 'mock', 'pyq', 'write', 'topicpyq'].includes(id)) return (await import('./exam.js')).render([id, ...rest]);
  if (id === 'mainsmock') return (await import('./mainsmock.js')).render(rest);
  if (id === 'mixed' || id === 'weak') return run(id);
  if (id && IDX.nodes[id]) return run(id);
  return overview();
}

function overview() {
  const el = h('div', { class: 'page' });
  const rows = IDX.topics.filter(t => quizPool(t).length).map(t => { const P = quizPool(t); return { t, n: P.length, hcs: P.filter(q => /^HCS/.test(q.exam || '')).length, upsc: P.filter(q => /^UPSC/.test(q.exam || '')).length, hssc: P.filter(q => q.exam === 'HSSC').length, a: accuracy(t) }; });
  const groups = []; for (const r of rows) { const s = sectionOf(r.t), g = groups.find(x => x.s === s) || (groups.push({ s, rows: [] }), groups[groups.length - 1]); g.rows.push(r); }
  const total = accuracy();
  const weak = rows.filter(r => r.a.n >= 3 && r.a.pct < 0.6);
  el.append(
    h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, 'Quiz and practice'), h('h1', {}, 'Test yourself'),
      h('p', { class: 'muted' }, 'Every question belongs to a syllabus topic and shows where it came from. Quizzes follow the dependency order: the mixed quiz only uses topics you have started or finished.'))),
    h('div', { class: 'grid-3' },
      h('a', { class: 'card action', href: '#/quiz/mock' }, icon('timer', 28), h('b', {}, 'Prelims mock tests'), h('span', { class: 'small muted' }, 'Timed, exam format: full mocks from real questions, HCS 2022 to 2026, UPSC 2016 to 2026, your bank, or an AI mock')),
      h('a', { class: 'card action', href: '#/quiz/mainsmock' }, icon('note', 28), h('b', {}, 'Mains mock test'), h('span', { class: 'small muted' }, 'GS I to IV with real past questions: write in the app or on paper, mark yourself or with AI, compare with a model answer')),
      h('a', { class: 'card action', href: '#/quiz/pyq' }, icon('note', 28), h('b', {}, 'Past year questions'), h('span', { class: 'small muted' }, 'Filter by paper, year, subject; Prelims with answers, timed answer writing for Mains')),
      h('a', { class: 'card action', href: '#subjects' , onclick: e => { e.preventDefault(); el.querySelector('#subjects')?.scrollIntoView({ behavior: 'smooth' }); } }, icon('tree', 28), h('b', {}, 'Subject quizzes'), h('span', { class: 'small muted' }, 'Only from topics you have studied in that subject')),
      h('a', { class: 'card action', href: '#/quiz/mixed' }, icon('quiz', 28), h('b', {}, 'Mixed quiz'), h('span', { class: 'small muted' }, '10 questions from topics you have started or finished')),
      h('a', { class: 'card action', href: '#/quiz/weak' }, icon('repeat', 28), h('b', {}, 'Weak spots'), h('span', { class: 'small muted' }, weak.length ? `${weak.length} topics under 60%` : 'Questions you got wrong before')),
      h('div', { class: 'card' }, h('div', { class: 'k' }, 'Overall'), h('div', { class: 'stat' }, total.n ? pc(total.pct) + '' : '–'), h('div', { class: 'small muted' }, `${total.n} answers · ${rows.reduce((a, r) => a + r.n, 0)} questions ready`))),
    h('section', { class: 'card', id: 'subjects' }, h('h2', {}, 'By subject'), h('p', { class: 'small muted' }, 'A subject quiz uses only the topics you have started or finished in it.'),
      h('div', { class: 'list' }, subjectsList())),
    h('section', { class: 'card' }, h('h2', {}, 'By topic'),
      h('p', { class: 'small muted' }, `Real HCS, UPSC and HSSC past questions, sorted by topic, plus your own. HSSC ones are easier and mostly about Haryana. Each quiz takes ${SET}: ones you have not seen first, then ones you got wrong.`),
      groups.length ? groups.map(g => h('details', { class: 'sec', open: g.rows.some(r => st(r.t) === 'prog') }, h('summary', {}, h('span', { class: 'sec-title' }, g.s?.title || 'Other'), h('span', { class: 'small muted' }, `${g.rows.reduce((a, r) => a + r.n, 0)} questions`)), h('div', { class: 'list' }, g.rows.map(r => h('div', { class: 'list-row' }, h('a', { href: '#/topic/' + r.t }, IDX.nodes[r.t].title), h('span', { class: 'small muted' }, r.n + (r.n === 1 ? ' question' : ' questions') + (r.hcs || r.upsc || r.hssc ? ` (${[['HCS', r.hcs], ['UPSC', r.upsc], ['HSSC', r.hssc]].filter(x => x[1]).map(x => x.join(' ')).join(', ')})` : '')),
        chip(r.a.n ? pc(r.a.pct) + '' : 'new', r.a.n && r.a.pct < 0.6 ? 'warn' : r.a.n ? 'ok' : ''), h('a', { class: 'btn2 sm', href: '#/quiz/' + r.t }, 'Start')))))) : h('p', { class: 'muted' }, 'No questions yet.')),
    batchCard(),
    h('section', { class: 'card' }, h('h2', {}, 'Where the questions come from'), bars(Object.entries(rows.flatMap(r => quizPool(r.t)).reduce((a, q) => (a[q.origin] = (a[q.origin] || 0) + 1, a), {})).map(([k, v]) => ({ label: ORIGIN[k]?.[0] || k, value: v, display: String(v) })))));
  return { el, title: 'Quiz', crumb: 'Quiz and practice', ctx: 'quiz' };
}

function subjectsList() {
  const rows = [];
  for (const p of papers()) for (const sid of IDX.children[p.id]) {
    const tops = topicsUnder(sid), studied = tops.filter(t => st(t) !== 'todo');
    if (!studied.length) continue;
    const at = S.data.attempts.filter(a => tops.includes(a.topicId)), acc = at.length ? at.filter(a => a.correct).length / at.length : null;
    const runs = (S.data.subjectRuns || []).filter(r => r.sid === sid), last = runs[runs.length - 1];
    rows.push(h('div', { class: 'list-row' }, h('a', { href: '#/syllabus/' + sid }, IDX.nodes[sid].title), h('span', { class: 'small muted' }, `${studied.length}/${tops.length} studied`),
      chip(last ? `last ${last.right}/${last.known}` : 'no quiz yet', last && last.right / Math.max(1, last.known) < 0.6 ? 'warn' : last ? 'ok' : ''), acc != null ? h('span', { class: 'small muted' }, pc(acc) + ' overall') : null, h('a', { class: 'btn2 sm', href: '#/quiz/subject/' + sid }, 'Subject quiz')));
  }
  return rows.length ? rows : [h('p', { class: 'muted' }, 'Start a topic and its subject appears here.')];
}

function pick(mode) {
  if (mode === 'mixed') {
    const tops = IDX.order.filter(t => st(t) !== 'todo');
    return fresh(tops.flatMap(quizPool)).slice(0, 10);
  }
  if (mode === 'weak') {
    const wrong = new Set(S.data.attempts.filter(a => !a.correct).map(a => a.qid));
    const rightLater = new Set(S.data.attempts.filter(a => a.correct).map(a => a.qid));
    return shuffle(IDX.topics.flatMap(quizPool).filter(q => wrong.has(q.id) && !rightLater.has(q.id))).slice(0, 10);
  }
  return fresh(quizPool(mode)).slice(0, SET);
}
// Unseen questions first, then ones last answered wrong, then the rest, oldest first.
function fresh(qs) {
  const last = {}; for (const a of S.data.attempts) last[a.qid] = a;
  const rank = q => !last[q.id] ? 0 : !last[q.id].correct ? 1 : 2;
  return shuffle(qs).sort((a, b) => rank(a) - rank(b) || (rank(a) ? last[a.id].at - last[b.id].at : 0));
}
const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);

function run(mode) {
  const el = h('div', { class: 'page' });
  let qs = pick(mode);
  const topic = IDX.nodes[mode];
  let i = 0, chosen = null, score = 0, t0 = Date.now();
  const title = topic ? topic.title : mode === 'mixed' ? 'Mixed quiz' : 'Weak spots';
  const draw = () => {
    if (!qs.length) {
      el.replaceChildren(h('div', { class: 'card' }, h('h2', {}, 'No questions here yet'), h('p', { class: 'muted' }, mode === 'mixed' ? 'Start or finish some topics first.' : mode === 'weak' ? 'You have no unfixed wrong answers. Good.' : 'Add a question, or ask the AI to make some on the topic page.'),
        h('div', { class: 'row gap' }, topic ? h('button', { class: 'btn', onclick: () => questionForm(mode) }, 'Add a question') : null, topic ? h('a', { class: 'btn2', href: '#/topic/' + mode }, 'Back to topic') : h('a', { class: 'btn2', href: '#/quiz' }, 'Back'))));
      return;
    }
    if (i >= qs.length) {
      const pct = score / qs.length;
      el.replaceChildren(h('div', { class: 'card center' }, h('div', { class: 'k' }, title), h('div', { class: 'stat' }, `${score} / ${qs.length}`),
        h('p', {}, pct >= 0.8 ? 'Strong. This topic will come back for review on schedule.' : pct >= 0.6 ? 'Decent. Revise the ones you missed.' : 'Weak spot. Re-read your notes, then try the weak-spots quiz tomorrow.'),
        topic && st(mode) === 'known' ? (pct < 0.6
          ? h('div', { class: 'prompt quiz' }, h('span', {}, 'You marked this topic as known already, but this score suggests studying it again.'), h('button', { class: 'btn sm', onclick: e => { setStatus(mode, 'prog'); e.currentTarget.replaceWith(h('b', {}, 'Moved to In progress.')); } }, 'Move to In progress'))
          : h('p', { class: 'small muted' }, 'Good: this confirms you know it. It stays as Known already.')) : null,
        h('div', { class: 'row gap center' }, mode !== 'weak' && quizPool(mode).length !== qs.length ? h('button', { class: 'btn', onclick: () => { qs = pick(mode); i = 0; score = 0; chosen = null; t0 = Date.now(); draw(); } }, 'Next set') : null, h('button', { class: 'btn2', onclick: () => { i = 0; score = 0; chosen = null; t0 = Date.now(); draw(); } }, 'Try these again'),
          topic ? h('a', { class: 'btn2', href: '#/topic/' + mode }, 'Back to topic') : null, h('a', { class: 'btn2', href: '#/revision' }, 'Revise now'))));
      return;
    }
    const q = qs[i];
    const [olabel, onote] = ORIGIN[q.origin] || [q.origin, ''];
    el.replaceChildren(
      h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, title + ` · question ${i + 1} of ${qs.length}`), h('div', { class: 'progress' }, h('i', { style: { width: (100 * i / qs.length) + '%' } })))),
      h('section', { class: 'card quiz-card' },
        h('div', { class: 'row gap wrap small' }, chip(olabel, /^(pyq|hssc)/.test(q.origin) ? 'ok' : q.origin === 'gemini' ? 'warn' : ''), levelChip(levelOf(q)), h('a', { href: '#/topic/' + q.topicId }, IDX.nodes[q.topicId]?.title || ''), onote ? h('span', { class: 'muted' }, onote) : null),
        h('h2', { class: 'q' + (q.q.length > 500 ? ' long' : '') }, q.q), qExtra(q),
        h('div', { class: 'opts' }, q.options.map((o, k) => h('button', { class: 'opt' + (chosen != null ? (k === q.answer ? ' right' : k === chosen ? ' wrong' : '') : ''), disabled: chosen != null, onclick: () => {
          chosen = k; const ok = k === q.answer; if (ok) score++;
          change(d => d.attempts.push({ qid: q.id, topicId: q.topicId, correct: ok, at: Date.now(), ms: Date.now() - t0, level: levelOf(q) })); if (q.origin === 'gemini' || q.level) recordLevel(q.topicId, ok); if (!ok) addMistake({ source: q.origin === 'gemini' ? 'ai' : /^(pyq|hssc)/.test(q.origin) ? 'pyq' : 'quiz', topicId: q.topicId, q: q.q, options: q.options, answer: q.answer, given: k, explain: q.explain, level: levelOf(q), src: q.src, note: q.note, fig: q.fig, pass: q.pass });
          draw();
        } }, h('span', { class: 'opt-k' }, 'ABCD'[k]), o))),
        chosen != null ? h('div', { class: 'explain' }, h('b', {}, chosen === q.answer ? 'Correct. ' : `Not quite. The answer is ${'ABCD'[q.answer]}) ${q.options[q.answer]}. `), q.explain || h('span', { class: 'small muted' }, noWhy), h('div', { class: 'small' }, 'Source: ', srcLink(q.src || { label: 'not given' })), q.key ? h('div', { class: 'small muted' }, 'Answer from: ', srcLink(q.key), q.key.check ? ' ' + q.key.check : '', q.note ? h('div', { class: 'warn-text' }, q.note) : null) : null, aiExplain(q, chosen), reportQ(q),
          h('div', { class: 'row gap' }, h('button', { class: 'btn', onclick: () => { i++; chosen = null; t0 = Date.now(); draw(); } }, i + 1 < qs.length ? 'Next' : 'See score'),
            h('button', { class: 'btn2 sm', onclick: () => { change(d => d.cards.push({ id: uid(), topicId: q.topicId, front: q.q, back: q.options[q.answer] + (q.explain ? '. ' + q.explain : ''), src: q.src, due: today() })); toast('Saved as a flashcard.'); } }, 'Make flashcard'),
            h('button', { class: 'btn2 sm', onclick: () => addNote(q.topicId, { title: q.q.slice(0, 80), body: `${q.q}\n\nAnswer: ${q.options[q.answer]}\n${q.explain || ''}`, src: { type: 'quiz', label: q.src?.label || 'Quiz', url: q.src?.url } }) }, 'Add to notes'))) : null));
  };
  draw();
  return { el, title, topic: topic ? mode : null, crumb: topic ? 'Quiz' : title, ctx: topic ? 'quiz:' + mode : 'quiz' };
}
