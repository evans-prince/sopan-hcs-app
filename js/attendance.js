// Attendance register (update 22). Days are marked by the timer, never by hand, so the register stays honest.
// Its own record (S.data.attendance) means resetting study time does not wipe it.
// rec: { s: study seconds, a: seconds in the app, f: first minute seen, l: last minute seen } plus leave notes in S.data.leave
import { studyPart, S, change, today, addDays, daysBetween } from './state.js';

const sum = o => Object.values(o || {}).reduce((a, b) => a + (+b || 0), 0);
export const minMins = () => +S.data.settings.presentMins || 10;
const all = () => S.data.attendance ||= {};
export function recOf(d) { const r = S.data.attendance?.[d], t = S.data.time?.[d]; if (!r && !t) return null; return { s: Math.max(r?.s || 0, sum(t?.ctx)), a: Math.max(r?.a || 0, +t?.app || 0), f: r?.f || null, l: r?.l || null }; }
// Called by the timer for every counted second.
export function mark(d, dt, study, now = Date.now()) { const r = all()[d] ||= { ...(recOf(d) || { s: 0, a: 0 }) }; r.a += dt; if (study) r.s += dt; r.f ||= now; r.l = now; }
// Copy days already in the timer history, so earlier days show too.
export function backfill() { for (const d of Object.keys(S.data.time || {})) if (/^\d{4}-\d\d-\d\d$/.test(d) && !all()[d]) all()[d] = recOf(d); }
export function firstDay() { const ds = [...Object.keys(S.data.attendance || {}), ...Object.keys(S.data.time || {})].filter(d => /^\d{4}-\d\d-\d\d$/.test(d)).sort(); const made = S.data.createdAt ? today(new Date(S.data.createdAt)) : today(); return ds[0] && ds[0] < made ? ds[0] : made; }
// F goal met, P present, S short visit, A absent, L leave, T today not yet present, '' before he started or in the future
export const NAMES = { F: 'Daily goal met', P: 'Present', S: 'Short visit', A: 'Absent', L: 'Leave', T: 'Today, not yet' };
export function mk(d) {
  const t = today(); if (d > t || d < firstDay()) return '';
  const r = recOf(d), s = r?.s || 0; if (s >= Math.max(minMins(), studyPart(+S.data.settings.dailyMinutes || 120)) * 60) return 'F'; if (s >= minMins() * 60) return 'P';
  if (S.data.leave?.[d] != null) return 'L'; if (d === t) return 'T'; return r && r.a >= 60 ? 'S' : 'A';
}
export const here = m => m === 'P' || m === 'F';
export function setLeave(d, note) { change(x => { x.leave = { ...(x.leave || {}) }; if (note == null) delete x.leave[d]; else x.leave[d] = String(note).slice(0, 80); }); }
export function stats(from = firstDay(), to = today()) {
  if (from < firstDay()) from = firstDay(); if (to > today()) to = today();
  const c = { F: 0, P: 0, S: 0, A: 0, L: 0, T: 0 }; let secs = 0; const n = daysBetween(from, to);
  for (let i = 0; i <= n; i++) { const d = addDays(from, i), m = mk(d); if (m) c[m]++; secs += recOf(d)?.s || 0; }
  const present = c.F + c.P, working = present + c.S + c.A; // leave and an unfinished today are left out
  return { ...c, present, working, pct: working ? present / working : null, secs };
}
// Leave neither breaks nor adds to a streak. Today counts only once it is present.
export function streaks() {
  let run = 0, best = 0; const a = firstDay(), n = daysBetween(a, today());
  for (let i = 0; i <= n; i++) { const m = mk(addDays(a, i)); if (here(m)) best = Math.max(best, ++run); else if (m !== 'L' && m !== 'T') run = 0; }
  return { now: run, best };
}
