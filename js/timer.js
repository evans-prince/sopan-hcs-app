// Automatic timer. It runs on its own whenever the app is open and on screen, and adds each second to
// "time in app" and to whatever is open: a topic, a quiz, revision or a book. The student can stop it
// (it stays stopped until he starts it again) or reset today. It also pauses by itself after a stretch
// with no touch or key press (Settings > Idle pause), so a forgotten open tab does not count.
import { S, save, today, emit } from './state.js';
import { mark } from './attendance.js';

let ctx = 'app', lastInput = Date.now(), lastTick = Date.now(), tickN = 0;
export const timer = { get ctx() { return ctx; }, idle: false };
export function setContext(c) { ctx = c || 'app'; }

function active() {
  if (S.data.timerPaused) return false;
  if (document.visibilityState !== 'visible') return false;
  const idleMin = +S.data.settings.idleMin;
  timer.idle = idleMin > 0 && Date.now() - lastInput > idleMin * 60000;
  return !timer.idle;
}
function tick() {
  const now = Date.now();
  const dt = Math.min(5, Math.round((now - lastTick) / 1000)); // never credit long gaps (sleep, background)
  lastTick = now;
  const was = timer.idle, on = active();
  if (!on) { if (timer.idle !== was) document.dispatchEvent(new CustomEvent('timer-tick')); return; } // show the pause at once
  if (!dt) return;
  const d = today();
  S.data.time ||= {};
  const day = S.data.time[d] || (S.data.time[d] = { app: 0, ctx: {} });
  day.app = +day.app || 0; day.ctx ||= {};
  mark(d, dt, ctx !== 'app');
  day.app += dt;
  if (ctx !== 'app') day.ctx[ctx] = (day.ctx[ctx] || 0) + dt;
  if (++tickN % 15 === 0) save();
  document.dispatchEvent(new CustomEvent('timer-tick'));
}
export function startTimer() {
  ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'].forEach(e => window.addEventListener(e, () => { const was = timer.idle; lastInput = Date.now(); if (was) { timer.idle = false; document.dispatchEvent(new CustomEvent('timer-tick')); } // no full redraw here: it could swallow the tap that woke the timer
    }, { passive: true, capture: true }));
  document.addEventListener('visibilitychange', () => { lastTick = Date.now(); if (document.visibilityState === 'hidden') save(true); });
  setInterval(tick, 1000);
}
export function stopTimer() { S.data.timerPaused = true; save(); emit(); }
export function resumeTimer() { S.data.timerPaused = false; lastInput = Date.now(); lastTick = Date.now(); save(); emit(); }
export function resetToday() { delete S.data.time[today()]; save(true); emit(); }
