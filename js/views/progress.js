import { S, IDX, papers, topicsUnder, coverage, weightTable, mainsWeightTable, accuracy, topicSeconds, fmt, today, addDays, st } from '../state.js';
import { h, ring, bars, chip } from '../ui.js';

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
    const neglected = secTime.filter(x => x.v === 0 && topicsUnder(x.s).some(t => st(t) !== 'done')).slice(0, 4);
    el.replaceChildren(
      h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, 'Progress report'), h('h1', {}, 'How your preparation is going'), h('p', { class: 'muted' }, 'Built from what you mark done, the automatic timer and your quiz answers. Nothing here is estimated.')),
        h('div', { class: 'row gap' }, h('div', { class: 'tabs' }, [[7, '7 days'], [30, '30 days'], [0, 'All time']].map(([v, l]) => h('button', { class: range === v ? 'on' : '', onclick: () => { range = v; draw(); } }, l))), h('button', { class: 'btn2 sm', onclick: () => window.print() }, 'Print or save PDF'))),
      h('div', { class: 'grid-3' }, papers().map((p, i) => h('section', { class: 'card center' }, h('div', { class: 'k' }, p.title), ring(coverage(topicsUnder(p.id)), p.title),
        h('div', { class: 'small muted' }, weighted[i] != null ? `Weighted by past papers: ${Math.round(weighted[i] * 100)}%` : 'Add past papers to see the weighted figure')))),
      h('div', { class: 'grid-4' },
        stat('Time in app', fmt(total)), stat('Studying', fmt(totalStudy)), stat('Quizzes / revision / books', `${fmt(quizT)} / ${fmt(revT)} / ${fmt(bookT)}`), stat('Study streak', streak + ' day' + (streak === 1 ? '' : 's'), 'Days with 10+ minutes of study')),
      (weak.length || neglected.length) ? h('section', { class: 'card warn' }, h('h2', {}, 'What to look at'),
        weak.map(w => h('p', {}, `Quiz accuracy in ${IDX.nodes[w.s].title} is ${Math.round(w.pct * 100)}% over ${w.n} answers. `, h('a', { href: '#/quiz/weak' }, 'Practise weak spots'))),
        neglected.length ? h('p', {}, `No study time ${range ? 'in the last ' + range + ' days ' : ''}on: ${neglected.map(x => IDX.nodes[x.s].title).join(', ')}.`) : null) : null,
      h('div', { class: 'grid-2' },
        h('section', { class: 'card' }, h('h2', {}, 'Coverage by subject'), bars(secs.map(s => ({ label: IDX.nodes[s].title, value: coverage(topicsUnder(s)), display: Math.round(coverage(topicsUnder(s)) * 100) + '%', href: '#/syllabus/' + s })), { max: 1 })),
        h('section', { class: 'card' }, h('h2', {}, 'Time by subject'), secTime.some(x => x.v) ? bars(secTime.filter(x => x.v).sort((a, b) => b.v - a.v).map(x => ({ label: IDX.nodes[x.s].title, value: x.v, display: fmt(x.v) }))) : h('p', { class: 'muted' }, 'No topic time recorded in this period.'))),
      h('section', { class: 'card' }, h('h2', {}, 'Quiz accuracy by subject'), secAcc.some(x => x.n) ? bars(secAcc.filter(x => x.n).map(x => ({ label: IDX.nodes[x.s].title + ` (${x.n})`, value: x.pct, display: Math.round(x.pct * 100) + '%', color: x.pct < 0.6 ? '#C23B5A' : x.pct < 0.8 ? '#B5651D' : '#0F8A6A' })), { max: 1 }) : h('p', { class: 'muted' }, 'Take a quiz to see accuracy here.')),
      h('section', { class: 'card' }, h('h2', {}, 'Mock tests and subject quizzes'),
        [...(S.data.mocks || []), ...(S.data.subjectRuns || [])].sort((a, b) => b.at - a.at).slice(0, 10).map(r => h('div', { class: 'list-row' }, h('span', {}, r.title), h('span', { class: 'small muted' }, new Date(r.at).toLocaleDateString()), h('span', { class: 'chip ' + (r.known && r.right / r.known < 0.6 ? 'warn' : 'ok') }, r.known ? `${r.right}/${r.known} (${Math.round(100 * r.right / r.known)}%)` : 'unmarked'), h('span', { class: 'small muted' }, fmt(r.secs)))),
        (S.data.mocks || []).length + (S.data.subjectRuns || []).length ? null : h('p', { class: 'muted' }, 'No mocks or subject quizzes yet. ', h('a', { href: '#/quiz/mock' }, 'Take a mock'))),
      h('section', { class: 'card' }, h('h2', {}, 'Weightage vs coverage'), h('p', { class: 'small muted' }, 'Where the exam asks most, and how much of it you have covered.'),
        papers().map(p => { const t = p.id === 'mains' ? mainsWeightTable('mains') : weightTable(p.id); return t.total ? h('div', {}, h('div', { class: 'k' }, p.title), bars(t.rows.map(r => ({ label: r.title, value: r.share, display: `${(r.share * 100).toFixed(0)}% of questions · ${Math.round(coverage(topicsUnder(r.id)) * 100)}% covered` })))) : null; }),
        S.data.papers.length ? null : h('p', { class: 'muted' }, 'Add past papers in the Syllabus tracker to fill this.')));
  };
  draw();
  return { el, title: 'Progress', crumb: 'Progress' };
}
const stat = (k, v, sub) => h('section', { class: 'card' }, h('div', { class: 'k' }, k), h('div', { class: 'stat sm' }, v), sub ? h('div', { class: 'small muted' }, sub) : null);
