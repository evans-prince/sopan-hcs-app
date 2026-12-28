// Past Prelims questions with their answer keys, in one shape for every screen (update 20).
// Answers come from js/data/papers.js. A question with no key can be answered by the user's own AI key; that
// answer is kept in S.data.aiAnswers and is always labelled as unchecked. AI never replaces a printed key.
import { S, IDX, change, setPast } from './state.js';
import { MAINS_Q } from './data/mains.js';
import { PAPERS, KEYS, KEYINFO } from './data/papers.js';
import { UPSC } from './data/upsc.js';
import { PRE26, ENV } from './data/pretopic.js';
import { HSSC_P, HSSC_Q } from './data/hssc.js';
import { CSAT24, CSAT24_URL } from './data/csat24.js';
import * as G from './gemini.js';

// UPSC 2016 to 2025 (update 23): booklets from upsc.gov.in, all Series A, matched to the Series A page of UPSC's answer key.
// UPSC's site lists only recent keys, so the key files are copies kept by LotusArise.
const U = 'https://www.upsc.gov.in/uploads/2026/', L = 'https://lotusarise.com/wp-content/uploads/';
const UPSC_INFO = {
  2025: ['25 May 2025', '07/QP-CSP-25-GENERAL-STUDIES-PAPER-I-26052025.pdf', '2026/05/UPSC-Prelims-Official-Answer-Key-2025-GeneralStudies-I.pdf'],
  2024: ['16 June 2024', '07/general-studies-paper-i-4-1.pdf', '2025/05/UPSC-Prelims-Official-Answer-Key-2024-GeneralStudies-I.pdf'],
  2023: ['28 May 2023', '07/general-studies-paper-i-6-1.pdf', '2024/05/UPSC-Prelims-Official-Answer-Key-2023-GS-1.pdf'],
  2022: ['5 June 2022', '07/general-studies-paper-i-7-1.pdf', '2023/07/upsc-prelims-answer-key-2022-GS-1.pdf'],
  2021: ['10 Oct 2021', '07/general-studies-paper-i-9-1.pdf', '2022/06/Anskey-CSP-21-GS-I-300522.pdf'],
  2020: ['4 Oct 2020', '07/general-studies-paper-i-11.pdf', '2021/12/UPSC-Prelims-Official-Answer-Key-2020.pdf'],
  2019: ['2 June 2019', '07/general-studies-paper-i-13.pdf', '2021/12/UPSC-Prelims-Official-Answer-Key-2019-GS-1.pdf'],
  2018: ['3 June 2018', '09/QP-CSP-18-GS-I-C.pdf', '2021/12/UPSC-Prelims-Official-Answer-Key-2018-GS-1.pdf'],
  2017: ['18 June 2017', '07/general-studies-paper-i-16.pdf', '2021/12/UPSC-Prelims-Official-Answer-Key-2017-GS-1.pdf'],
  2016: ['7 Aug 2016', '07/general-studies-paper-i-19.pdf', '2021/12/UPSC-Prelims-Official-Answer-Key-2016-GS-1.pdf'],
};
const INFO = { ...KEYINFO, ...Object.fromEntries(Object.entries(UPSC_INFO).map(([y, [date, paper, key]]) => ['UPSC Prelims ' + y, { label: `UPSC answer key ${y}, Series A (copy kept by LotusArise)`, url: L + key, paper: U + paper, date, set: 'Series A', check: `Facts are as of the exam, ${date}; some may have changed.`, neg: 2 / 3, mark: 2 }])) };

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
    return { id: 'pyq' + i, pyq: i, exam, topicId: q.topic, sub: q.sub, alsoIn: q.alsoIn, ...splitOptions(q.q), no: k?.[0] ?? null, answer: k && k[1] >= 0 ? k[1] : null, drop: !!k && k[1] < 0, key: INFO[exam] || null, level: 'exam', origin: 'pyq-file', src: { label: q.tag + (k ? ', Q' + k[0] : '') + ' (compiled question list, p. ' + q.page + ')' } };
  });
  const fresh = Object.entries({ ...PAPERS, ...UPSC }).flatMap(([exam, qs]) => qs.map(q => {
    const key = INFO[exam];
    return { id: 'pp-' + exam.replace(/\W+/g, '').toLowerCase() + '-' + q.n, exam, topicId: q.topic, q: q.q, options: q.o, no: q.n, answer: q.a ?? null, drop: !!q.drop, note: q.note, key, level: 'exam', origin: 'pyq-file', src: { label: `${exam}${key.date ? ', ' + key.date : ''}, GS Paper I, Q${q.n}${key.set ? ' (' + key.set + ')' : ''}`, url: key.paper } };
  }));
  all = [...old, ...fresh];
  // pre = the Prelims topic each question belongs to, for topic quizzes and weightage. topicId keeps the original tag.
  let k = 0; for (const q of all) q.pre = q.pyq != null ? PRE26[k++] : q.topicId.startsWith('mn-') ? ENV[q.exam]?.[q.no] || q.topicId : q.topicId;
  return all;
}
export const paperQs = exam => pastPrelims().filter(q => q.exam === exam).sort((a, b) => (a.no || 999) - (b.no || 999));
export const PAPER_LIST = ['HCS Prelims 2026', 'HCS Prelims 2024', 'HCS Prelims 2023', 'HCS Prelims 2022', 'UPSC Prelims 2026', ...Object.keys(UPSC)];
// A full-length mock put together from real past questions. Questions not used in an earlier mixed mock come first.
// Shares follow the HCS papers in the app (counted by subject); HCS questions go in before UPSC ones for the HCS mix.
const SUBJ = t => /^(cur|mn-gs2-(17|18|19|20)|har-|mn-gs1-1[3-6]|mn-gs2-2[1-7]|mn-gs3-2[1-5])/.test(t) ? 'cur' : /^(his|cul|mn-gs1-[1-5]$)/.test(t) ? 'his' : /^(geo|mn-gs1-1[0-2])/.test(t) ? 'geo' : /^(pol|mn-gs2)/.test(t) ? 'pol' : /^(eco|mn-gs3-([1-9]|10)$)/.test(t) ? 'eco' : /^mn-gs3-1[45]$/.test(t) ? 'env' : 'sci';
export function mixedMock(kind, rnd = Math.random) {
  const pool = pastPrelims().filter(q => markAnswer(q) != null && q.answer != null && q.options.length === 4), seen = S.data.mixSeen || {};
  const like = pool.filter(q => q.exam.startsWith(kind === 'hcs' ? 'HCS' : 'UPSC')), share = {}; like.forEach(q => { const k = SUBJ(q.topicId || ''); share[k] = (share[k] || 0) + 1; });
  const order = q => (seen[q.id] || 0) * 10 + (kind === 'hcs' && !q.exam.startsWith('HCS') ? 1 : 0) * (rnd() < .6 ? 0 : 1) + rnd();
  const out = []; const by = {}; pool.filter(q => kind === 'hcs' || q.exam.startsWith('UPSC')).forEach(q => (by[SUBJ(q.topicId || '')] ||= []).push([order(q), q]));
  for (const [k, n] of Object.entries(share)) out.push(...(by[k] || []).sort((a, b) => a[0] - b[0]).slice(0, Math.round(n / like.length * 100)).map(x => x[1]));
  const used = new Set(out.map(q => q.id)), rest = Object.values(by).flat().sort((a, b) => a[0] - b[0]).map(x => x[1]).filter(q => !used.has(q.id));
  while (out.length < 100 && rest.length) out.push(rest.shift());
  const set = out.slice(0, 100); for (let i = set.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [set[i], set[j]] = [set[j], set[i]]; }
  return set;
}
export const mixUsed = qs => change(d => { d.mixSeen ||= {}; qs.forEach(q => { d.mixSeen[q.id] = (d.mixSeen[q.id] || 0) + 1; }); });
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

// ---------- For topic quizzes and weightage (update 24) ----------
// HSSC questions (update 25) feed topic quizzes only. They are not HCS or UPSC papers, so mocks and weightage leave them out.
let hssc;
export function hsscQs() {
  return hssc ||= HSSC_Q.map(([p, n, pg, topicId, q, options, answer, note]) => {
    const [post, date, id] = HSSC_P[p], url = `https://hssc.gov.in/file/${id}-4c0a-11f0-a79d-0a499e779f6d/publicNotice`;
    return { id: `hssc-${p}-${n}`, exam: 'HSSC', topicId, pre: topicId, q, options, answer, no: n, note, level: 'basic', origin: 'hssc-file',
      key: { label: 'the option HSSC highlighted in the same file', url, check: `Facts are as of ${date}; some may have changed.` }, src: { label: `HSSC ${post}, ${date}, Q${n}, PDF page ${pg}`, url } };
  });
}
// Real CSAT questions (update 30): HCS, 11 Feb 2024. They feed the CSAT topic quizzes and one CSAT mock, never the GS mocks.
let csat;
export const CSAT_KEY = { label: 'HPSC final answer key, 27 Feb 2024 (Paper 2, set 0)', url: 'https://hpsc.gov.in/Portals/0/Final_Answer_Key_GS_CSAT_HCS_2023_27_02_2024.pdf', neg: 0.25, mark: 1, pass: 33 };
export function csatQs() {
  return csat ||= CSAT24.map(q => ({ id: 'cs24-' + q.n, exam: 'HCS CSAT 2024', topicId: q.topic, pre: q.topic, q: q.q, options: q.o, answer: q.a, no: q.n, note: q.note, fig: q.fig ? `img/csat24/q${q.fig}.png` : null, pass: q.pass ? CSAT24_URL + '#page=' + q.page : null,
    level: 'exam', origin: 'pyq-file', key: CSAT_KEY, src: { label: `HCS CSAT (Paper II), 11 Feb 2024, Q${q.n}, booklet page ${q.page}`, url: CSAT24_URL + '#page=' + q.page } }));
}
let byTopic; // Prelims topic -> its past questions that have an answer
export function pastFor(id) {
  if (!byTopic) { byTopic = {}; for (const q of pastPrelims()) if (!q.drop && q.answer != null) (byTopic[q.pre] ||= []).push({ ...q, topicId: q.pre }); for (const q of [...csatQs(), ...hsscQs()]) (byTopic[q.topicId] ||= []).push(q); }
  return byTopic[id] || [];
}
// One record per real paper: how many questions each subject and topic had. Dropped questions count too, since they were asked.
let auto;
export function autoPapers() {
  if (auto) return auto;
  return auto = PAPER_LIST.map(exam => {
    const qs = paperQs(exam), k = INFO[exam], counts = {}, topics = {};
    for (const q of qs) { const sec = IDX.nodes[q.pre]?.path[1]; counts[sec] = (counts[sec] || 0) + 1; topics[q.pre] = (topics[q.pre] || 0) + 1; }
    return { id: 'auto:' + exam, auto: true, stage: 'pre', exam: exam.slice(0, 4).trim(), year: exam.slice(-4), label: exam, url: k?.paper || k?.url || '', counts, topics, mark: k?.mark || 1 };
  });
}
// CSAT papers for the weightage. 2026 is counts only (update 27): each question was read and sorted by Claude, but the questions are not in the app.
const CSAT_T = { n: 'csat-num', g: 'csat-gma', c: 'csat-comp', l: 'csat-log', d: 'csat-di' };
const CSAT_PAPERS = [['HCS', '2026', 'HCS CSAT 2026 (Paper II), HPSC master set', 'https://hpsc.gov.in/Portals/0/Master_QP_AnsKey_HCS_CSAT_Paper2_02_05_2026.pdf',
  'ngngnggnggnnngnngnngnndnnnngngnnnnnngggnngnglgglglnnglgnngnnnnnnnnnlnnndddccccccccccccgggggggllllggl']];
const LETTER = Object.fromEntries(Object.entries(CSAT_T).map(([k, v]) => [v, k]));
export const csatPapers = () => [...CSAT_PAPERS, ['HCS', '2024', 'HCS CSAT, 11 Feb 2024 (Paper II)', CSAT24_URL, CSAT24.map(q => LETTER[q.topic]).join('')]].map(([exam, year, label, url, s]) => { const topics = {}; for (const c of s) topics[CSAT_T[c]] = (topics[CSAT_T[c]] || 0) + 1; return { id: 'auto:csat' + exam + year, auto: true, stage: 'csat', exam, year, label, url, counts: { 'csat-s': s.length }, topics, mark: 1 }; });
setPast({ papers: () => [...autoPapers(), ...csatPapers()], pool: pastFor });
