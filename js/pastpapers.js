// Past Prelims questions with their answer keys, in one shape for every screen (update 20).
// Answers come from js/data/papers.js. A question with no key can be answered by the user's own AI key; that
// answer is kept in S.data.aiAnswers and is always labelled as unchecked. AI never replaces a printed key.
import { S, change } from './state.js';
import { MAINS_Q } from './data/mains.js';
import { PAPERS, KEYS, KEYINFO } from './data/papers.js';
import * as G from './gemini.js';

export function splitOptions(text) {
  const A = /\(A\)/.test(text) ? 'ABCD' : 'abcd';
  const re = new RegExp(`\\(${A[0]}\\)([\\s\\S]*?)\\(${A[1]}\\)([\\s\\S]*?)\\(${A[2]}\\)([\\s\\S]*?)\\(${A[3]}\\)([\\s\\S]*)$`);
  const m = text.match(re);
  if (!m) return { q: text, options: ['A', 'B', 'C', 'D'] };
  return { q: text.slice(0, m.index).trim(), options: m.slice(1, 5).map(x => x.trim()) };
}
let all;
// Every past Prelims question: { id, pyq?, exam, topicId, q, options, answer (0-3 or null), drop, note, key, src, no }
export function pastPrelims() {
  if (all) return all;
  const old = MAINS_Q.map((q, i) => ({ q, i })).filter(x => /Prelims/.test(x.q.exam) && x.q.q).map(({ q, i }) => {
    const exam = `${q.exam} ${q.year}`, k = KEYS[exam]?.[i];
    return { id: 'pyq' + i, pyq: i, exam, topicId: q.topic, sub: q.sub, alsoIn: q.alsoIn, ...splitOptions(q.q), no: k?.[0] ?? null, answer: k && k[1] >= 0 ? k[1] : null, drop: !!k && k[1] < 0, key: KEYINFO[exam] || null, level: 'exam', origin: 'pyq-file', src: { label: q.tag + (k ? ', Q' + k[0] : '') + ' (your syllabus file, p. ' + q.page + ')' } };
  });
  const fresh = Object.entries(PAPERS).flatMap(([exam, qs]) => qs.map(q => {
    const key = KEYINFO[exam];
    return { id: 'pp-' + exam.replace(/\W+/g, '').toLowerCase() + '-' + q.n, exam, topicId: q.topic, q: q.q, options: q.o, no: q.n, answer: q.a ?? null, drop: !!q.drop, note: q.note, key, level: 'exam', origin: 'pyq-file', src: { label: `${exam}${key.date ? ', ' + key.date : ''}, GS Paper I, Q${q.n}${key.set ? ' (' + key.set + ')' : ''}`, url: key.paper } };
  }));
  return all = [...old, ...fresh];
}
export const paperQs = exam => pastPrelims().filter(q => q.exam === exam).sort((a, b) => (a.no || 999) - (b.no || 999));
export const PAPER_LIST = ['HCS Prelims 2026', 'HCS Prelims 2024', 'HCS Prelims 2022', 'UPSC Prelims 2026'];
export const aiAnswer = q => (S.data.aiAnswers || {})[q.id] || null;
// The answer used for marking: the key first, else the saved AI answer. Dropped questions are never marked.
export const markAnswer = q => q.drop ? null : q.answer ?? aiAnswer(q)?.a ?? null;
// Ask the user's AI for an answer (only used where there is no key).
export async function askAI(q) {
  const j = await G.ask(`HCS/UPSC Prelims question. Work out the correct option.\n\n${q.q}\n${q.options.map((o, i) => 'ABCD'[i] + ') ' + o).join('\n')}\n\nReturn one question object: copy the question and its 4 options in the same order, give the answer index (0-3), a two-sentence explanation, and in "verify" the best source to check it. If you are not sure, say so in the explanation.`, { json: true, schema: G.QUIZ_SCHEMA, system: G.SYSTEM, temperature: 0.1 });
  const r = j?.questions?.[0], a = parseInt(r?.answer, 10);
  if (!(a >= 0 && a < 4)) throw new Error('The AI gave no usable answer.');
  const rec = { a, why: String(r.explanation || ''), verify: String(r.verify || ''), by: G.usedLabel(), at: Date.now() };
  change(d => { d.aiAnswers = { ...(d.aiAnswers || {}), [q.id]: rec }; });
  return rec;
}
