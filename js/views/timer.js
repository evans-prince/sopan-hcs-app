import { S, timeDay, fmt, fmtClock, today, addDays, IDX, sectionOf, secondsFor } from '../state.js';
import { h, icon, bars, confirmBox } from '../ui.js';
import { timer, stopTimer, resumeTimer, resetToday } from '../timer.js';

const label = k => { const [kind, t, extra] = k.split(':'); const n = IDX.nodes[t];
  if (kind === 'topic') return n ? n.title : 'Topic';
  if (kind === 'quiz') return 'Quiz' + (n ? ': ' + n.title : '');
  if (kind === 'book') { const b = S.data.books.find(x => x.id === extra); return 'Book: ' + (b?.title || '') + (n ? ' (' + n.title + ')' : ''); }
  if (kind === 'tool') return 'Visual tool: ' + (extra || '') + (n ? ' (' + n.title + ')' : '');
  return { revision: 'Revision', notes: 'Notes' }[kind] || kind; };

export function render() {
  const el = h('div', { class: 'page' });
  const draw = () => {
    const d = timeDay();
    const ctxs = Object.entries(d.ctx).sort((a, b) => b[1] - a[1]);
    const studying = ctxs.reduce((a, [, v]) => a + v, 0);
    const bySubject = {};
    for (const [k, v] of ctxs) { const t = k.split(':')[1]; const sec = IDX.nodes[t] ? (sectionOf(t) || IDX.nodes[t]).title : (k.startsWith('revision') ? 'Revision (all subjects)' : k.startsWith('quiz') ? 'Quizzes' : 'Other'); bySubject[sec] = (bySubject[sec] || 0) + v; }
    const days = [...Array(14)].map((_, i) => addDays(today(), i - 13));
    const paused = S.data.timerPaused;
    el.replaceChildren(
      h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, 'Timer'), h('h1', {}, 'Automatic time tracking'),
        h('p', { class: 'muted' }, 'The timer runs on its own whenever the app is open on screen. Each second also goes to what is open: a topic, a quiz, revision, a book or a visual tool. It pauses by itself after ' + S.data.settings.idleMin + ' minutes with no touch (change in Settings). Stop or reset only if you want to.'))),
      h('div', { class: 'grid-2' },
        h('section', { class: 'card center' },
          h('div', { class: 'k' }, 'In the app today'),
          h('div', { class: 'clock' + (paused || timer.idle ? ' paused' : '') }, fmtClock(d.app)),
          h('div', { class: 'small muted' }, paused ? 'Stopped by you.' : timer.idle ? 'Paused because there was no activity. It starts again when you touch the screen.' : 'Running on its own. Now counting: ' + label(timer.ctx === 'app' ? 'app' : timer.ctx)),
          h('div', { class: 'row gap center' },
            paused ? h('button', { class: 'btn', onclick: () => { resumeTimer(); draw(); } }, icon('play', 18), ' Start again') : h('button', { class: 'btn2', onclick: () => { stopTimer(); draw(); } }, icon('pause', 18), ' Stop'),
            h('button', { class: 'btn2', onclick: async () => { if (await confirmBox('Reset today?', 'This clears all time recorded today. Other days stay.', 'Reset today')) { resetToday(); draw(); } } }, 'Reset today')),
          h('div', { class: 'big-row' }, h('div', {}, h('small', {}, 'Studying'), h('b', {}, fmt(studying))), h('div', {}, h('small', {}, 'Other screens'), h('b', {}, fmt(Math.max(0, d.app - studying)))))),
        h('section', { class: 'card' }, h('h2', {}, 'Today by subject'), Object.keys(bySubject).length ? bars(Object.entries(bySubject).sort((a, b) => b[1] - a[1]).map(([l, v]) => ({ label: l, value: v, display: fmt(v) }))) : h('p', { class: 'muted' }, 'Nothing yet today.'))),
      h('section', { class: 'card' }, h('h2', {}, 'Today by topic, quiz, revision and book'), ctxs.length ? bars(ctxs.map(([k, v]) => ({ label: label(k), value: v, display: fmt(v), href: k.split(':')[1] && IDX.nodes[k.split(':')[1]] ? '#/topic/' + k.split(':')[1] : null }))) : h('p', { class: 'muted' }, 'Open a topic to start counting time against it.')),
      h('section', { class: 'card' }, h('h2', {}, 'Last 14 days'), weekChart(days)));
  };
  draw();
  const onTick = () => { const c = el.querySelector('.clock'); if (c) c.textContent = fmtClock(timeDay().app); };
  document.addEventListener('timer-tick', onTick);
  const iv = setInterval(draw, 30000);
  return { el, title: 'Timer', crumb: 'Timer', ctx: 'app', cleanup: () => { document.removeEventListener('timer-tick', onTick); clearInterval(iv); } };
}
function weekChart(days) {
  const vals = days.map(d => ({ d, app: S.data.time[d]?.app || 0, st: Object.values(S.data.time[d]?.ctx || {}).reduce((a, b) => a + b, 0) }));
  const max = Math.max(3600, ...vals.map(v => v.app));
  return h('div', { class: 'week' }, vals.map(v => h('div', { class: 'week-col', title: `${v.d}: ${fmt(v.app)} in app, ${fmt(v.st)} studying` },
    h('div', { class: 'week-bars' }, h('i', { class: 'a', style: { height: (100 * v.app / max) + '%' } }), h('i', { class: 's', style: { height: (100 * v.st / max) + '%' } })),
    h('small', {}, new Date(v.d + 'T12:00').toLocaleDateString(undefined, { weekday: 'narrow' })))),
    h('div', { class: 'week-legend small muted' }, h('span', { class: 'sw a' }), ' in app ', h('span', { class: 'sw s' }), ' studying'));
}
