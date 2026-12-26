// Reminders. What works on each device:
// - In the app: banners that say "Revise now", "Take the quiz now" (always on).
// - System notifications: shown while the app is open in the background on Mac, Android and an iPad
//   Home Screen app (iPadOS 16.4+), after he allows them. A web app cannot wake itself up later
//   without a push server, so for a daily nudge that always fires there is a calendar reminder (.ics).
import { S, prompts, today, save } from './state.js';
export const supported = () => 'Notification' in window;
export async function enable() {
  if (!supported()) return 'unsupported';
  const p = await Notification.requestPermission();
  S.data.settings.notify = p === 'granted'; save();
  return p;
}
export async function show(title, body, url = '#/') {
  if (!supported() || Notification.permission !== 'granted' || !S.data.settings.notify) return;
  const reg = await navigator.serviceWorker?.getRegistration?.();
  if (reg) reg.showNotification(title, { body, icon: 'icons/icon-192.png', tag: title, data: { url } });
  else new Notification(title, { body });
}
const sent = new Set();
export function checkAndNotify() {
  if (document.visibilityState === 'visible') return; // in-app banners cover it
  for (const p of prompts()) { const k = p.key; if (sent.has(k)) continue; sent.add(k); show('Sopan: ' + p.cta, p.text, p.href); break; }
}
export function startNotifier() { setInterval(checkAndNotify, 60000); document.addEventListener('visibilitychange', checkAndNotify); }
export function icsDaily(time = '07:00') {
  const [hh, mm] = time.split(':');
  const d = today().replace(/-/g, '');
  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sopan HCS study app//EN', 'BEGIN:VEVENT', 'UID:sopan-daily-' + Date.now() + '@local', 'DTSTAMP:' + stamp,
    `DTSTART:${d}T${hh}${mm}00`, 'DURATION:PT15M', 'RRULE:FREQ=DAILY', 'SUMMARY:Study: open Sopan for today\'s plan and revision',
    'DESCRIPTION:Open the Sopan HCS app. It shows today\'s plan, flashcards due and quizzes to take.', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Time to study', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'];
  return new Blob([lines.join('\r\n')], { type: 'text/calendar' });
}
