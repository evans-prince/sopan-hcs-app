import { S, IDX, papers, topicsUnder, coverage, weightTable, mainsWeightTable, accuracy, topicSeconds, fmt, today, addDays, st, isDone } from '../state.js';
import { LEVELS, LABEL, levelOf } from '../levels.js';
import { h, ring, bars, chip, pc } from '../ui.js';

export function render() {
  const el = h('div', { class: 'page' });
  let range = 7;
  const draw = () => {
    const days = range ? [...Array(range)].map((_, i) => addDays(today(), -i)) : null;
    const secs = papers().flatMap(p => IDX.children[p.id]);
    const secTime = secs.map(s => ({ s, v: topicsUnder(s).reduce((a, t) => a + topicSeconds(t, days), 0) }));
    const secAcc = secs.map(s => { const a = S.data.attempts.filter(x => IDX.nodes[x.topicId]?.path[1] === s); return { s, n: a.length, pct: a.length ? a.filter(x => x.correct).length / a.length : null }; });
    const studied = Object.entries(S.data.time).filter(([d, v]) => Object.values(v.ctx || {}).reduce((a, b) => a + b, 0) > 600).map(([d]) => d);
    let streak = 0; for (let i = 0; ; i++) { if (studied.includes(addDays(today(), -i))) streak++; else if (i > 0) break; else continue; if (i > 400) break; }
    const weighted = papers().map(p => { const t = p.id === 'mains' ? mainsWeightTable('mains') : weightTable(p.id); if (!t.total) return null; return t.rows.reduce((a, r) => a + r.share * coverage(topicsUnder(r.id)), 0); });
    const total = (days ? days : Object.keys(S.data.time)).reduce((a, d) => a + (S.data.time[d]?.app || 0), 0);
    const totalStudy = (days ? days : Object.keys(S.data.time)).reduce((a, d) => a + Object.values(S.data.time[d]?.ctx || {}).reduce((x, y) => x + y, 0), 0);
    const quizT = Object.entries(S.data.time).filter(([d]) => !days || days.includes(d)).reduce((a, [, v]) => a + Object.entries(v.ctx || {}).filter(([k]) => k.startsWith('quiz')).reduce((x, [, y]) => x + y, 0), 0);
    const revT = Object.entries(S.data.time).filter(([d]) => !days || days.includes(d)).reduce((a, [, v]) => a + (v.ctx?.revision || 0), 0);
    const bookT = Object.entries(S.data.time).filter(([d]) => !days || days.includes(d)).reduce((a, [, v]) => a + Object.entries(v.ctx || {}).filter(([k]) => k.startsWith('book')).reduce((x, [, y]) => x + y, 0), 0);
    const weak = secAcc.filter(x => x.n >= 5 && x.pct < 0.6);
    const neglected = secTime.filter(x => x.v === 0 && topicsUnder(x.s).some(t => !isDone(t))).slice(0, 4);
    el.replaceChildren(
      h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, 'Progress report'), h('h1', {}, 'How your preparation is going'), h('p', { class: 'muted' }, 'Built from what you mark done, the automatic timer and your quiz answers. Nothing here is estimated.')),
        h('div', { class: 'row gap' }, h('div', { class: 'tabs' }, [[7, '7 days'], [30, '30 days'], [0, 'All time']].map(([v, l]) => h('button', { class: range === v ? 'on' : '', onclick: () => { range = v; draw(); } }, l))), h('button', { class: 'btn2 sm', onclick: () => window.print() }, 'Print or save PDF'))),
      h('div', { class: 'grid-3' }, papers().map((p, i) => h('section', { class: 'card center' }, h('div', { class: 'k' }, p.title), ring(coverage(topicsUnder(p.id)), p.title),
        h('div', { class: 'small muted' }, weighted[i] != null ? `Weighted by past papers: ${pc(weighted[i])}` : 'Add past papers to see the weighted figure'),
        splitLine(topicsUnder(p.id))))),
      h('div', { class: 'grid-4' },
        stat('Time in app', fmt(total)), stat('Studying', fmt(totalStudy)), stat('Quizzes / revision / books', `${fmt(quizT)} / ${fmt(revT)} / ${fmt(bookT)}`), stat('Study streak', streak + ' day' + (streak === 1 ? '' : 's'), 'Days with 10+ minutes of study')),
      (weak.length || neglected.length) ? h('section', { class: 'card warn' }, h('h2', {}, 'What to look at'),
        weak.map(w => h('p', {}, `Quiz accuracy in ${IDX.nodes[w.s].title} is ${pc(w.pct)} over ${w.n} answers. `, h('a', { href: '#/quiz/weak' }, 'Practise weak spots'))),
        neglected.length ? h('p', {}, `No study time ${range ? 'in the last ' + range + ' days ' : ''}on: ${neglected.map(x => IDX.nodes[x.s].title).join(', ')}.`) : null) : null,
      h('div', { class: 'grid-2' },
        h('section', { class: 'card' }, h('h2', {}, 'Coverage by subject'), bars(secs.map(s => ({ label: IDX.nodes[s].title, value: coverage(topicsUnder(s)), display: pc(coverage(topicsUnder(s))) + '', href: '#/syllabus/' + s })), { max: 1 })),
        h('section', { class: 'card' }, h('h2', {}, 'Time by subject'), secTime.some(x => x.v) ? bars(secTime.filter(x => x.v).sort((a, b) => b.v - a.v).map(x => ({ label: IDX.nodes[x.s].title, value: x.v, display: fmt(x.v) }))) : h('p', { class: 'muted' }, 'No topic time recorded in this period.'))),
      h('section', { class: 'card' }, h('h2', {}, 'Quiz accuracy by subject'), secAcc.some(x => x.n) ? bars(secAcc.filter(x => x.n).map(x => ({ label: IDX.nodes[x.s].title + ` (${x.n})`, value: x.pct, display: pc(x.pct) + '', color: x.pct < 0.6 ? '#C23B5A' : x.pct < 0.8 ? '#B5651D' : '#0F8A6A' })), { max: 1 }) : h('p', { class: 'muted' }, 'Take a quiz to see accuracy here.')),
      (() => { const qById = Object.fromEntries(S.data.questions.map(q => [q.id, q])); const lv = a => a.level || (qById[a.qid] ? levelOf(qById[a.qid]) : null);
        const dl = (S.data.drillLog || []).map(x => ({ correct: x.ok, level: x.level }));
        const rows = LEVELS.map(l => { const at = [...S.data.attempts.filter(a => lv(a) === l), ...dl.filter(a => a.level === l)]; return { l, n: at.length, pct: at.length ? at.filter(a => a.correct).length / at.length : 0 }; });
        return h('section', { class: 'card' }, h('h2', {}, 'Accuracy by difficulty'), rows.some(r => r.n) ? bars(rows.filter(r => r.n).map(r => ({ label: LABEL[r.l] + ` (${r.n})`, value: r.pct, display: pc(r.pct) + '', color: r.pct < 0.6 ? '#C23B5A' : r.pct < 0.8 ? '#B5651D' : '#0F8A6A' })), { max: 1 }) : h('p', { class: 'muted' }, 'Answers with a difficulty level show here: AI questions, CSAT drills, past papers and starter questions.'),
          h('p', { class: 'small muted' }, 'Aim for 70% or more at Exam level before the real paper. Questions you added yourself have no level.')); })(),
      h('section', { class: 'card' }, h('h2', {}, 'Mock tests and subject quizzes'),
        [...(S.data.mocks || []), ...(S.data.subjectRuns || [])].sort((a, b) => b.at - a.at).slice(0, 10).map(r => h('div', { class: 'list-row' }, h('span', {}, r.title), h('span', { class: 'small muted' }, new Date(r.at).toLocaleDateString()), h('span', { class: 'chip ' + (r.known && r.right / r.known < 0.6 ? 'warn' : 'ok') }, r.known ? `${r.right}/${r.known} (${pc(r.right / r.known)})` : 'unmarked'), h('span', { class: 'small muted' }, fmt(r.secs)))),
        (S.data.mocks || []).length + (S.data.subjectRuns || []).length ? null : h('p', { class: 'muted' }, 'No mocks or subject quizzes yet. ', h('a', { href: '#/quiz/mock' }, 'Take a mock'))),
      h('section', { class: 'card' }, h('h2', {}, 'Weightage vs coverage'), h('p', { class: 'small muted' }, 'Where the exam asks most, and how much of it you have covered.'),
        papers().map(p => { const t = p.id === 'mains' ? mainsWeightTable('mains') : weightTable(p.id); return t.total ? h('div', {}, h('div', { class: 'k' }, p.title), bars(t.rows.map(r => ({ label: r.title, value: r.share, display: `${pc(r.share)} of questions · ${pc(coverage(topicsUnder(r.id)))} covered` })))) : null; }),
        S.data.papers.length ? null : h('p', { class: 'muted' }, 'Add past papers in the Syllabus tracker to fill this.')));
  };
  draw();
  return { el, title: 'Progress', crumb: 'Progress' };
}
const stat = (k, v, sub) => h('section', { class: 'card' }, h('div', { class: 'k' }, k), h('div', { class: 'stat sm' }, v), sub ? h('div', { class: 'small muted' }, sub) : null);

// Known before vs studied here, so the coverage figure is honest about where it came from (update 5).
function splitLine(ids) {
  const n = ids.length || 1;
  const here = ids.filter(t => st(t) === 'done').length, known = ids.filter(t => st(t) === 'known').length, prog = ids.filter(t => st(t) === 'prog').length;
  return h('div', { class: 'split-line small' },
    h('span', {}, h('i', { class: 'dot done' }), `Studied here: ${here} (${pc(here / n)})`),
    h('span', {}, h('i', { class: 'dot known' }), `Known before: ${known} (${pc(known / n)})`),
    h('span', {}, h('i', { class: 'dot prog' }), `In progress: ${prog}`));
}
