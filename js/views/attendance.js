import { studyPart, S, change, today, fmt, IDX } from '../state.js';
import { h, icon, pc } from '../ui.js';
import * as A from '../attendance.js';

const p2 = n => String(n).padStart(2, '0'), iso = (y, m, d) => `${y}-${p2(m + 1)}-${p2(d)}`, len = (y, m) => new Date(y, m + 1, 0).getDate();
const monthName = (y, m, o) => new Date(y, m, 1).toLocaleDateString('en-IN', o || { month: 'long', year: 'numeric' }), clock = t => t ? new Date(t).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) : null;
const SHORT = { F: 'P★', P: 'P', S: '½', A: 'A', L: 'L', T: '·', '': '' };
const short = s => s >= 3600 ? `${Math.floor(s / 3600)}h${p2(Math.floor(s % 3600 / 60))}` : Math.floor(s / 60) + 'm';
let ym = null, sel = null;
export function render() {
  const el = h('div', { class: 'page' }); A.backfill();
  const now = today(); if (!ym) ym = [+now.slice(0, 4), +now.slice(5, 7) - 1]; if (!sel) sel = now;
  const stat = (k, v, sub) => h('section', { class: 'card' }, h('div', { class: 'k' }, k), h('div', { class: 'stat sm' }, v), h('div', { class: 'small muted' }, sub));
  const draw = () => {
    const [y, m] = ym, n = len(y, m), t = today(), first = A.firstDay(), M = A.stats(iso(y, m, 1), iso(y, m, n)), all = A.stats(), st = A.streaks(), rec = A.recOf(t), mark = A.mk(t), need = A.minMins() * 60 - (rec?.s || 0);
    const move = k => { const d = new Date(y, m + k, 1); ym = [d.getFullYear(), d.getMonth()]; draw(); };
    const lead = (new Date(y, m, 1).getDay() + 6) % 7;
    el.replaceChildren(...[
      h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, 'Attendance'), h('h1', {}, A.here(mark) ? 'You are present today' : mark === 'L' ? 'Today is marked as leave' : `Study ${fmt(Math.max(60, Math.ceil(need / 60) * 60))} more to be present today`),
        h('p', { class: 'muted' }, `Marked by the timer. A day counts as present after ${A.minMins()} minutes of real study (topics, quizzes, revision, books, labs). Just opening the app does not count.`))),
      S.data.timerPaused ? h('div', { class: 'warn-text' }, 'The timer is stopped, so today is not being marked. ', h('a', { href: '#/timer' }, 'Start it on the Timer page')) : null,
      h('div', { class: 'grid-4' }, stat('This month', M.pct == null ? '–' : pc(M.pct, 0), `${M.present} of ${M.working} days present`), stat('Since you started', all.pct == null ? '–' : pc(all.pct, 0), `${all.present} of ${all.working} days`), stat('Streak', st.now + (st.now === 1 ? ' day' : ' days'), `Best: ${st.best}`), stat('Studied this month', fmt(M.secs), M.present ? fmt(M.secs / M.present) + ' on a present day' : 'No present days yet')),
      h('div', { class: 'grid-today' },
        h('section', { class: 'card' }, h('div', { class: 'row between' }, h('button', { class: 'btn2 sm', 'aria-label': 'Month before', disabled: iso(y, m, 1) <= first, onclick: () => move(-1) }, '‹'), h('h2', {}, monthName(y, m)), h('button', { class: 'btn2 sm', 'aria-label': 'Month after', disabled: iso(y, m, n) >= t, onclick: () => move(1) }, '›')),
          h('div', { class: 'att-cal' }, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => h('small', {}, d)), Array.from({ length: lead }, () => h('span')), Array.from({ length: n }, (_, i) => { const d = iso(y, m, i + 1), k = A.mk(d), r = A.recOf(d); return h('button', { class: `att att-${k || 'x'}${d === t ? ' today' : ''}${d === sel ? ' sel' : ''}`, disabled: !k, 'aria-label': `${i + 1} ${monthName(y, m, { month: 'long' })}: ${A.NAMES[k] || 'no record'}`, onclick: () => { sel = d; draw(); } }, h('b', {}, i + 1), h('small', {}, k ? SHORT[k] + (r?.s >= 60 ? ' ' + short(r.s) : '') : '')); })),
          h('div', { class: 'att-key' }, ['F', 'P', 'S', 'A', 'L'].map(k => h('span', {}, h('i', { class: 'att-' + k }, SHORT[k]), A.NAMES[k])))),
        dayCard()),
      yearCard(first, t), rules(first)].filter(Boolean));
  };
  function dayCard() {
    const d = sel, k = A.mk(d), r = A.recOf(d), tm = S.data.time?.[d]?.ctx || {}, on = new Date(d + 'T00:00:00').getTime(), qs = [...(S.data.attempts || []), ...(S.data.drillLog || [])].filter(a => a.at >= on && a.at < on + 864e5);
    const tops = Object.entries(tm).filter(([c]) => IDX.nodes[c.split(':')[1]]).sort((a, b) => b[1] - a[1]).slice(0, 4);
    return h('section', { class: 'card' }, h('h2', {}, new Date(d + 'T12:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })), h('div', {}, h('span', { class: 'chip ' + ({ F: 'ok', P: 'ok', S: 'warn', A: 'warn', L: 'known' }[k] || '') }, A.NAMES[k] || 'No record')),
      r ? h('div', { class: 'small' }, `Studied ${fmt(r.s)}, in the app ${fmt(r.a)}.`, r.f ? ` First seen ${clock(r.f)}, last ${clock(r.l)}.` : '') : h('p', { class: 'small muted' }, 'The app was not used this day.'),
      qs.length ? h('div', { class: 'small' }, `${qs.length} questions answered.`) : null, tops.length ? h('ul', { class: 'src-list' }, tops.map(([c, s]) => h('li', {}, h('a', { href: '#/topic/' + c.split(':')[1] }, IDX.nodes[c.split(':')[1]].title), ' · ' + fmt(s)))) : null,
      S.data.leave?.[d] ? h('div', { class: 'small' }, 'Leave note: ' + S.data.leave[d]) : null,
      k === 'L' ? h('button', { class: 'btn2 sm', onclick: () => { A.setLeave(d, null); draw(); } }, 'Remove leave') : k && !A.here(k) ? (() => { const why = h('input', { placeholder: 'Reason: illness, exam, family (optional)', 'aria-label': 'Reason for leave' }); return h('div', { class: 'form' }, why, h('button', { class: 'btn2 sm', onclick: () => { A.setLeave(d, why.value.trim()); draw(); } }, 'Mark as leave')); })() : null);
  }
  // School-style register: one row a month, one column a day.
  function yearCard(first, t) {
    const rows = []; let [y, m] = [+t.slice(0, 4), +t.slice(5, 7) - 1]; for (let i = 0; i < 12 && iso(y, m, len(y, m)) >= first; i++) { rows.push([y, m]); if (--m < 0) { m = 11; y--; } }
    return h('section', { class: 'card' }, h('h2', {}, 'Register'), h('div', { class: 'h-scroll' }, h('table', { class: 'att-reg' }, h('thead', {}, h('tr', {}, h('th', {}, 'Month'), Array.from({ length: 31 }, (_, i) => h('th', {}, i + 1)), h('th', {}, 'P'), h('th', {}, '%'))),
      h('tbody', {}, rows.map(([y, m]) => { const n = len(y, m), s = A.stats(iso(y, m, 1), iso(y, m, n)); return h('tr', {}, h('th', {}, monthName(y, m, { month: 'short', year: '2-digit' })), Array.from({ length: 31 }, (_, i) => { const k = i < n ? A.mk(iso(y, m, i + 1)) : ''; return h('td', { class: k ? 'att-' + k : '', title: k ? A.NAMES[k] : '' }, SHORT[k]); }), h('th', {}, s.present), h('th', {}, s.pct == null ? '–' : pc(s.pct, 0))); })))));
  }
  const rules = first => h('section', { class: 'card' }, h('h2', {}, 'Rules'), h('label', { class: 'inline' }, 'Count a day as present after ', h('select', { style: { width: 'auto' }, onchange: e => { change(d => { d.settings.presentMins = +e.target.value; }); draw(); } }, [5, 10, 15, 30, 45, 60, 120, 180].map(v => h('option', { value: v, selected: v === A.minMins() }, fmt(v * 60)))), ' of study'),
    h('p', { class: 'small muted' }, `P★ means you reached your daily goal of ${fmt(studyPart(+S.data.settings.dailyMinutes || 120) * 60)}. Changing these rules re-marks old days too. You can mark leave, but not presence. The register starts on ${new Date(first + 'T12:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })} and covers this device only, so study on another device does not show unless you move a backup.`));
  draw(); const iv = setInterval(() => { if (!el.contains(document.activeElement) || document.activeElement.tagName === 'BUTTON') draw(); }, 30000);
  return { el, title: 'Attendance', crumb: 'Attendance', ctx: 'app', cleanup: () => clearInterval(iv) };
}
// Small card for Today and Timer.
export function attendanceCard() {
  const m = A.mk(today()), s = A.streaks(), left = Math.max(1, Math.ceil((A.minMins() * 60 - (A.recOf(today())?.s || 0)) / 60));
  return h('section', { class: 'card' }, h('div', { class: 'k' }, 'Attendance'), h('div', { class: 'stat sm' }, A.here(m) ? 'Present' : m === 'L' ? 'Leave' : 'Not yet'), h('p', { class: 'small muted' }, (A.here(m) || m === 'L' ? '' : `${left} more minute${left === 1 ? '' : 's'} of study marks you present. `) + `Streak: ${s.now} day${s.now === 1 ? '' : 's'}.`), h('a', { class: 'btn2 sm', href: '#/attendance' }, 'Open register'));
}
