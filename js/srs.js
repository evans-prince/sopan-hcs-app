// Spaced repetition using the SM-2 schedule (the method Anki was built on).
// grade: 0 = forgot, 1 = hard, 2 = good, 3 = easy
import { today, addDays } from './state.js';
export function review(card, grade) {
  const q = [1, 3, 4, 5][grade];
  let { ease = 2.5, interval = 0, reps = 0, lapses = 0 } = card;
  if (q < 3) { reps = 0; interval = 1; lapses++; }
  else { reps++; interval = reps === 1 ? 1 : reps === 2 ? (q === 5 ? 4 : 3) : Math.round(interval * ease * (q === 3 ? 0.8 : q === 5 ? 1.3 : 1)); }
  ease = Math.max(1.3, ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
  return { ...card, ease: +ease.toFixed(2), interval, reps, lapses, due: addDays(today(), interval), last: today() };
}
export const nextLabel = (card, grade) => { const n = review(card, grade).interval; return n === 1 ? '1 day' : n + ' days'; };
