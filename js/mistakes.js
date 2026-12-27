// Mistake notebook (update 18): every wrong answer, from any part of the app, in one place.
import { S, change, uid } from './state.js';
export const SOURCES = { quiz: 'Quiz', ai: 'AI quiz', mock: 'Mock test', pyq: 'Past paper', subject: 'Subject quiz', drill: 'CSAT drill', map: 'Maps', card: 'Flashcard', lab: 'Earth lab' };
export const needed = () => S.data.settings.mistakeRetries || 2;
// m: { source, topicId, q, options?, answer? (index), answerText?, given?, explain?, src? }
export function addMistake(m) {
  if (!m?.q) return;
  change(d => {
    const list = d.mistakes ||= [];
    const key = (m.source || '') + '|' + String(m.q).slice(0, 200) + (m.q.length > 200 ? '|' + String(m.q).slice(-120) : ''); // the end too: questions on one shared text start alike
    const old = list.find(x => x.key === key);
    if (old) { old.times = (old.times || 1) + 1; old.right = 0; old.fixed = false; old.at = Date.now(); if (m.given != null) old.given = m.given; return; }
    list.unshift({ id: uid(), key, source: m.source || 'quiz', topicId: m.topicId || null, q: String(m.q), options: m.options || null, answer: m.answer ?? null, answerText: m.answerText ?? (m.options && m.answer != null ? m.options[m.answer] : ''), given: m.given ?? null, explain: m.explain || '', src: m.src || null, note: m.note || null, fig: m.fig || null, pass: m.pass || null, level: m.level || null, at: Date.now(), times: 1, right: 0, fixed: false, why: '' });
    if (list.length > 2000) list.length = 2000;
  });
}
export const openMistakes = () => (S.data.mistakes || []).filter(m => !m.fixed);
