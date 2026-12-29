// Reset study data (update 21): for when he tapped answers at random or marked topics "known" by mistake.
// Notes, flashcards, books, saved news, questions and AI keys are never touched. The last reset can be undone.
import { S, change, save, today, IDX } from './state.js';
import { knownPicker } from './known.js';
import { kvGet, kvSet } from './db.js';
import { h, modal, toast, confirmBox } from './ui.js';

const start = days => days === 'all' ? 0 : new Date(today() + 'T00:00:00').getTime() - (days - 1) * 86400000;
const n = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`;
const statusIn = (d, from, kinds) => Object.entries(d.status || {}).filter(([, v]) => kinds.includes(v.s) && (!from || Math.max(v.doneAt || 0, v.knownAt || 0, v.startedAt || 0) >= from));
const stamped = (o, from) => Object.keys(o || {}).filter(k => !from || (typeof o[k] === 'number' && o[k] >= from));
const cards = d => (Array.isArray(d.cards) ? d.cards : []).filter(c => c.last || c.reps || c.lapses);
// Each part: what it counts, and how it clears. from = 0 means everything.
export const PARTS = [
  { id: 'answers', on: true, title: 'Quiz answers and scores', what: 'Right and wrong counts, accuracy, mock and subject scores, CSAT drills, difficulty levels.',
    fields: ['attempts', 'subjectRuns', 'mocks', 'mainsMocks', 'mainsDraft', 'mainsSeen', 'drillLog', 'drill', 'levels', 'mapBest'],
    count: (d, f) => n((d.attempts || []).filter(a => (a.at || 0) >= f).length + (d.drillLog || []).filter(a => a.at >= f).length, 'answer'),
    clear(d, f) {
      const gone = (d.attempts || []).filter(a => (a.at || 0) >= f), keys = new Set(gone.map(a => a.topicId));
      const log = (d.drillLog || []).filter(a => a.at >= f), drill = { ...(d.drill || {}) }; log.forEach(a => { keys.add(a.t); const s = drill[a.t]; if (s) drill[a.t] = { n: Math.max(0, s.n - 1), right: Math.max(0, s.right - (a.ok ? 1 : 0)), secs: Math.max(0, s.secs - (a.secs || 0)) }; });
      if (d.mainsDraft && (d.mainsDraft.at || 0) >= f) d.mainsDraft = null; if (!f) d.mainsSeen = {};
      for (const k of ['attempts', 'subjectRuns', 'mocks', 'mainsMocks', 'drillLog']) if (d[k]) d[k] = d[k].filter(a => (a.at || 0) < f);
      if (!f) { d.drill = {}; d.mapBest = {}; } else d.drill = Object.fromEntries(Object.entries(drill).filter(([, s]) => s.n > 0));
      d.levels = Object.fromEntries(Object.entries(d.levels || {}).filter(([k, s]) => s.pinned || (f && !keys.has(k)))); // a level he pinned himself stays
    } },
  { id: 'mistakes', on: true, title: 'Mistake notebook', what: 'Wrong answers saved for retry.', fields: ['mistakes'], count: (d, f) => n((d.mistakes || []).filter(m => (m.at || 0) >= f).length, 'mistake'), clear(d, f) { d.mistakes = (d.mistakes || []).filter(m => (m.at || 0) < f); } },
  { id: 'known', on: true, title: '"I know this" marks', what: 'Topics marked Known already go back to Not started.', fields: ['status'], count: (d, f) => n(statusIn(d, f, ['known']).length, 'topic'), clear(d, f) { statusIn(d, f, ['known']).forEach(([k]) => delete d.status[k]); } },
  { id: 'progress', on: false, title: 'Done and In progress topics', what: 'Also ticks on sub-topics, attempted past questions and revision dates of those topics.', fields: ['status', 'subDone', 'pyqDone', 'plan'], count: (d, f) => n(statusIn(d, f, ['done', 'prog']).length, 'topic'),
    clear(d, f) { statusIn(d, f, ['done', 'prog']).forEach(([k]) => delete d.status[k]); for (const k of ['subDone', 'pyqDone']) stamped(d[k], f).forEach(x => delete d[k][x]); d.plan = null; } },
  { id: 'cards', on: false, title: 'Flashcard schedule', what: 'Cards stay, but start again as new. Always clears the whole schedule.', fields: ['cards'], count: d => n(cards(d).length, 'card'), clear(d) { cards(d).forEach(c => { delete c.last; Object.assign(c, { ease: 2.5, interval: 0, reps: 0, lapses: 0, due: today() }); }); } },
  { id: 'attendance', on: false, title: 'Attendance register', what: 'Present and leave marks. Tick Study time too, or old days come back from the timer.', fields: ['attendance', 'leave'], count: (d, f) => n(Object.keys(d.attendance || {}).filter(k => new Date(k + 'T12:00').getTime() >= f).length, 'day'), clear(d, f) { for (const o of [d.attendance, d.leave]) for (const k of Object.keys(o || {})) if (new Date(k + 'T12:00').getTime() >= f) delete o[k]; } },
  { id: 'time', on: false, title: 'Study time', what: 'Hours counted by the timer.', fields: ['time'], count: (d, f) => n(Object.keys(d.time || {}).filter(k => new Date(k + 'T12:00').getTime() >= f).length, 'day'), clear(d, f) { for (const k of Object.keys(d.time || {})) if (new Date(k + 'T12:00').getTime() >= f) delete d.time[k]; } },
];
const copy = x => x === undefined ? undefined : JSON.parse(JSON.stringify(x));
// Starting over also forgets who you are and which exam date you chose. Keys, theme and tool choices stay.
const PROFILE = { name: '', prelimsDate: '', mainsDate: '', target: null, dailyMinutes: 120, focus: 'auto', knownAsked: false };
export async function doReset(ids, days, profile = false) {
  const parts = PARTS.filter(p => ids.includes(p.id)), from = start(days);
  const old = {}; parts.flatMap(p => p.fields).forEach(k => { old[k] = copy(S.data[k]) ?? null; });
  const who = profile ? Object.fromEntries(Object.keys(PROFILE).map(k => [k, copy(S.data.settings[k]) ?? null])) : null;
  await kvSet('undoReset', { at: Date.now(), names: [...parts.map(p => p.title), ...(profile ? ['Name, exam dates and daily time'] : [])], old, who }); // saved before anything is cleared
  change(d => { parts.forEach(p => p.clear(d, from)); if (profile) Object.assign(d.settings, copy(PROFILE)); });
  await save(true); // written before "done" is shown, or closing the app at once would lose the reset
}
export const lastReset = () => kvGet('undoReset').catch(() => null);
export async function undoReset() {
  const u = await lastReset(); if (!u) return false;
  change(d => { for (const [k, v] of Object.entries(u.old)) { if (v === null) delete d[k]; else d[k] = v; } d.status ||= {}; d.time ||= {}; d.attempts ||= []; d.cards ||= []; if (u.who) Object.assign(d.settings, u.who); });
  await save(true);
  await kvSet('undoReset', null); return true;
}
export function resetBox(after) {
  let days = 1; const pick = Object.fromEntries(PARTS.map(p => [p.id, p.on])), list = h('div', { class: 'reset-list' });
  const draw = () => list.replaceChildren(...PARTS.map(p => h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: pick[p.id], onchange: e => { pick[p.id] = e.target.checked; } }), h('span', {}, h('b', {}, p.title), h('span', { class: 'chip' }, p.count(S.data, start(days))), h('span', { class: 'small muted' }, p.what)))));
  draw();
  modal('Reset study data', h('div', { class: 'form' }, h('p', { class: 'small' }, 'Choose what to clear and from when. Your notes, flashcards, books, saved news and AI keys are not touched.'),
    h('label', {}, 'Clear from', h('select', { onchange: e => { days = e.target.value === 'all' ? 'all' : +e.target.value; draw(); } }, [[1, 'Today only'], [7, 'The last 7 days'], [30, 'The last 30 days'], ['all', 'All time']].map(([v, l]) => h('option', { value: v }, l)))), list,
    h('p', { class: 'small muted' }, 'Best map scores have no date, so they are cleared only with "All time". Only the ticked rows are cleared. You can undo the last reset from Settings.')), [{ label: 'Cancel' }, { label: 'Reset', primary: true, on: () => {
    const ids = PARTS.filter(p => pick[p.id]).map(p => p.id); if (!ids.length) { toast('Tick at least one thing to reset.'); return false; }
    if (PARTS.every(p => !pick[p.id] || /^0 /.test(p.count(S.data, start(days)))) && days !== 'all') { toast('Nothing to clear in that time. Choose a longer time or tick more rows.', 4000); return false; }
    doReset(ids, days).then(() => { toast('Reset done. You can undo it in Settings.', 4000); after?.(); }).catch(e => toast('Nothing was reset: ' + e.message, 4000));
  } }]);
}
export async function startOver(after) {
  if (!await confirmBox('Start over from the beginning?', 'This clears all your progress: topics, answers, mistakes, study time, attendance, revision dates, your name and exam dates. Your notes, flashcards, books, saved news, theme and AI keys stay. You can undo it from this page until your next reset.', 'Start over')) return;
  try { await doReset(PARTS.map(p => p.id), 'all', true); } catch (e) { toast('Nothing was reset: ' + e.message, 4000); return; }
  toast('Fresh start. Your progress is cleared.', 4000); after?.(); setTimeout(() => knownPicker({ first: true }), 300);
}
export function resetCard(after) {
  const slot = h('div', {});
  lastReset().then(u => { if (u) slot.replaceChildren(h('button', { class: 'btn2 sm', onclick: async () => { if (await confirmBox('Undo the last reset?', `This brings back: ${u.names.join(', ')}, as they were on ${new Date(u.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}. Anything you did in those since then is replaced.`, 'Undo reset')) { await undoReset(); toast('Your earlier data is back.'); after?.(); } } }, 'Undo the last reset')); });
  return h('section', { class: 'card' }, h('h2', {}, 'Reset study data'), h('p', { class: 'small' }, 'Tapped answers at random, or marked topics "I know this" by mistake? Clear only that, from today, the last week or all time. Or start over completely, like a new user.'),
    h('div', { class: 'row gap wrap' }, h('button', { class: 'btn', onclick: () => resetBox(after) }, 'Choose what to reset'), h('button', { class: 'btn2 danger', onclick: () => startOver(after) }, 'Start over completely'), slot));
}
