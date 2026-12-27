import { pc } from './ui.js';
import { kvGet, kvSet } from './db.js';
import { SYLLABUS, SOURCES } from './data/syllabus.js';
import { STARTER_QUESTIONS } from './data/content.js';
import { MAINS_Q, MAINS_SECTIONS } from './data/mains.js';

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
export const today = (d = new Date()) => { const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000); return z.toISOString().slice(0, 10); };
export const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return today(d); };
export const daysBetween = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000);

function defaults() {
  return {
    v: 1,
    createdAt: Date.now(),
    settings: { name: '', prelimsDate: '', dailyMinutes: 120, idleMin: 15, geminiKey: '', geminiModel: 'gemini-3.8-flash', aiKeys: [], modelChosen: false, knownAsked: false, ytKey: '', skipPreview: false, lastExport: null, geminiSendNotes: true, notify: false, focus: 'auto', target: null, remindTime: '07:00' },
    syllabusEdits: { titles: {}, prereq: {}, added: [] },
    status: {},
    time: {},
    timerPaused: false,
    notes: [], cards: [], mnemonics: [],
    questions: STARTER_QUESTIONS.map(q => ({ ...q, origin: 'starter' })),
    attempts: [], papers: [], books: [], videos: [], userMaterials: [], suggestions: [], news: [],
    visuals: {}, plan: null, prompts: { dismissed: {} }, lastNewsReview: null,
  };
}

export const S = { data: null, listeners: new Set() };
let saveT;
export async function load() {
  let d = null;
  try { d = await kvGet('state'); } catch (e) { console.warn('IndexedDB unavailable', e); }
  const base = defaults();
  S.data = d ? { ...base, ...d, settings: { ...base.settings, ...(d.settings || {}) }, syllabusEdits: { ...base.syllabusEdits, ...(d.syllabusEdits || {}) } } : base;
  // Gemini 2.5 is limited to older projects; move anyone still on the old default to the current one.
  if (!S.data.settings.modelChosen && S.data.settings.geminiModel === 'gemini-2.5-flash') S.data.settings.geminiModel = 'gemini-3.8-flash';
  // Update 5: keys live in a list (several providers, free and paid). Move the old single Gemini key into it.
  const st = S.data.settings;
  if (!Array.isArray(st.aiKeys)) st.aiKeys = [];
  if (st.geminiKey) { if (!st.aiKeys.some(k => k.key === st.geminiKey)) st.aiKeys.unshift({ id: uid(), label: 'My Gemini key', provider: 'gemini', model: st.geminiModel || 'gemini-3.8-flash', tier: 'free', key: st.geminiKey }); st.geminiKey = ''; }
  // Update 26: "always Prelims" used to be the default, so the plan never moved on to Mains after the exam. Change it once; a later choice in Settings stays.
  if (!st.focusFixed) { if (st.focus !== 'mains') st.focus = 'auto'; st.focusFixed = true; }
  rebuildIndex();
}
export function save(now = false) {
  clearTimeout(saveT);
  const go = () => kvSet('state', S.data).catch(e => console.warn('save failed', e));
  if (now) return go();
  saveT = setTimeout(go, 400);
}
export function change(fn) { fn(S.data); save(); emit(); }
export function emit() { S.listeners.forEach(f => { try { f(); } catch (e) { console.error(e); } }); }
export function replaceAll(d) { S.data = { ...defaults(), ...d }; rebuildIndex(); save(true); emit(); }

// ---------- Syllabus index ----------
export const IDX = { nodes: {}, topics: [], children: {}, order: [] };
export function rebuildIndex() {
  const e = S.data?.syllabusEdits || { titles: {}, prereq: {}, added: [] };
  const nodes = {}, children = {}, topics = [];
  const walk = (n, parent, path) => {
    const node = { ...n, parent, path: [...path, n.id] };
    if (e.titles[n.id]) node.title = e.titles[n.id];
    if (n.kind === 'topic') node.prereq = e.prereq[n.id] ? [...e.prereq[n.id]] : [...(n.prereq || [])];
    delete node.children;
    nodes[n.id] = node; children[n.id] = [];
    if (parent) children[parent].push(n.id);
    if (n.kind === 'topic') topics.push(n.id);
    (n.children || []).forEach(c => walk(c, n.id, node.path));
  };
  SYLLABUS.forEach(p => walk(p, null, []));
  for (const a of e.added) {
    if (!nodes[a.parent] || nodes[a.id]) continue;
    const node = { kind: 'topic', official: false, est: 60, prereq: [], ...a, path: [...nodes[a.parent].path, a.id] };
    if (e.prereq[a.id]) node.prereq = [...e.prereq[a.id]];
    nodes[a.id] = node; children[a.id] = []; children[a.parent].push(a.id); topics.push(a.id);
  }
  for (const id of topics) nodes[id].prereq = nodes[id].prereq.filter(p => nodes[p]);
  IDX.nodes = nodes; IDX.children = children; IDX.topics = topics;
  IDX.order = topoOrder();
}
export const node = id => IDX.nodes[id];
export const papers = () => SYLLABUS.map(p => IDX.nodes[p.id]);
export const sectionOf = id => { const n = IDX.nodes[id]; return n ? IDX.nodes[n.path[1]] : null; };
export const paperOf = id => { const n = IDX.nodes[id]; return n ? IDX.nodes[n.path[0]] : null; };
export const crumbs = id => (IDX.nodes[id]?.path || []).map(x => IDX.nodes[x]);
export const unlocks = id => IDX.topics.filter(t => IDX.nodes[t].prereq.includes(id));
export const topicsUnder = id => { const n = IDX.nodes[id]; if (!n) return []; if (n.kind === 'topic') return [id]; return IDX.children[id].flatMap(topicsUnder); };
export const sourcesFor = id => { const out = []; for (const x of crumbs(id)) for (const s of (x.src || [])) if (!out.find(o => o.key === s)) out.push({ key: s, ...SOURCES[s] }); return out; };

// Kahn's algorithm. Ties broken by syllabus order so the order is stable.
export function topoOrder(prereqOverride) {
  const pos = Object.fromEntries(IDX.topics.map((t, i) => [t, i]));
  const pre = t => prereqOverride?.[t] ?? IDX.nodes[t].prereq;
  const indeg = {}, out = {};
  IDX.topics.forEach(t => { indeg[t] = 0; out[t] = []; });
  IDX.topics.forEach(t => pre(t).forEach(p => { if (out[p]) { out[p].push(t); indeg[t]++; } }));
  const q = IDX.topics.filter(t => !indeg[t]).sort((a, b) => pos[a] - pos[b]);
  const res = [];
  while (q.length) {
    const t = q.shift(); res.push(t);
    for (const n of out[t]) if (--indeg[n] === 0) { q.push(n); q.sort((a, b) => pos[a] - pos[b]); }
  }
  return res.length === IDX.topics.length ? res : null; // null = cycle
}
export function wouldCycle(topic, newPrereq) {
  const o = { ...Object.fromEntries(IDX.topics.map(t => [t, IDX.nodes[t].prereq])), [topic]: newPrereq };
  return topoOrder(o) === null;
}

// ---------- Status ----------
export const st = id => S.data.status[id]?.s || 'todo';
// 'known' = he already knew it before using the app. It counts as finished for coverage and the order, but is shown apart.
export const isDone = id => { const s = st(id); return s === 'done' || s === 'known'; };
export const isReady = id => IDX.nodes[id].prereq.every(p => isDone(p));
export const displayStatus = id => { const s = st(id); if (s !== 'todo') return s; return isReady(id) ? 'todo' : 'lock'; };
export function setStatus(id, s) {
  change(d => {
    const cur = d.status[id] || {};
    d.status[id] = { ...cur, s, ...(s === 'prog' && !cur.startedAt ? { startedAt: Date.now() } : {}), ...(s === 'done' ? { doneAt: Date.now(), reviews: cur.reviews || [] } : {}), ...(s === 'known' ? { knownAt: Date.now(), reviews: [] } : {}) };
  });
}
// Bulk "I already know these": only topics not yet started or in progress; done stays done.
export function markKnown(ids, on = true) {
  change(d => { for (const id of ids) { const cur = d.status[id] || {}; if (on && (cur.s || 'todo') !== 'done') d.status[id] = { ...cur, s: 'known', knownAt: Date.now(), reviews: [] }; if (!on && cur.s === 'known') d.status[id] = { ...cur, s: 'todo' }; } });
}
export function coverage(ids) {
  if (!ids.length) return 0;
  return ids.reduce((a, t) => a + (isDone(t) ? 1 : st(t) === 'prog' ? 0.5 : 0), 0) / ids.length;
}

// ---------- Weightage from past papers ----------
// A paper record: { stage: 'pre'|'csat'|'mains', year, label, url, counts: { sectionId: questions } }
// Real papers in the app are counted by pastpapers.js, which registers itself here (it imports this file, so not the other way round).
let past = { papers: () => [], pool: () => [] };
export const setPast = p => { past = p; };
// Questions for a topic quiz: his own bank plus the real past questions of that topic.
export const quizPool = id => [...questionsFor(id), ...past.pool(id)];
// Which papers count: 'HCS' (used by the plan), 'UPSC' or 'all'. Papers he added himself always count and replace the app's count for the same HCS year.
export function weightTable(stage, which = 'HCS') {
  const own = S.data.papers.filter(p => p.stage === stage && !p.demo), mine = new Set(own.map(p => String(p.year)));
  const ps = [...own, ...past.papers().filter(p => p.stage === stage && (which === 'all' || p.exam === which) && !(p.exam === 'HCS' && mine.has(p.year)))].sort((a, b) => String(a.year).localeCompare(String(b.year)) || String(a.exam || '').localeCompare(String(b.exam || '')));
  const secs = IDX.children[stage] || [];
  const rows = secs.map(sid => {
    const vals = ps.map(p => +p.counts?.[sid] || 0);
    const agg = vals.reduce((a, b) => a + b, 0);
    return { id: sid, title: IDX.nodes[sid].title, vals, agg, avg: ps.length ? agg / ps.length : 0, topics: (IDX.children[sid] || []).map(t => { const v = ps.map(p => +p.topics?.[t] || 0); return { id: t, vals: v, agg: v.reduce((a, b) => a + b, 0) }; }).sort((a, b) => b.agg - a.agg) };
  });
  const total = rows.reduce((a, r) => a + r.agg, 0);
  rows.forEach(r => { r.share = total ? r.agg / total : 0; });
  return { papers: ps, rows, total };
}
// Share of a topic inside its subject: HCS papers count double, UPSC papers steady the small numbers, and no topic falls to zero.
let within;
export function topicShare(id) {
  if (!within) { within = {}; for (const p of past.papers()) for (const [t, n] of Object.entries(p.topics || {})) within[t] = (within[t] || 0) + n * (p.exam === 'HCS' ? 2 : 0.5); }
  const sibs = IDX.children[sectionOf(id)?.id] || []; const tot = sibs.reduce((a, t) => a + (within[t] || 0) + 1, 0);
  return tot ? ((within[id] || 0) + 1) / tot : 0;
}
// Weight of a topic for planning: its section's share of past questions, split across the section's topics.
// With no papers entered, every section counts the same.
// ---------- Mains weightage from the PYQ file ----------
// mode 'mains' counts only Mains questions (UPSC Mains and HCS Mains); 'all' counts every question in the file.
export function mainsQs(mode = 'mains') { return MAINS_Q.filter(q => mode === 'all' || /Mains/.test(q.exam)); }
export function mainsWeightTable(mode = 'mains', paper = null, which = 'all') {
  const qs = mainsQs(mode).filter(q => which === 'all' || q.exam.startsWith(which)).filter(q => !paper || q.topic.split('-')[1] === paper);
  const years = [...new Set(qs.map(q => q.year))].sort();
  const secs = MAINS_SECTIONS.filter(s => !paper || s.paper === paper);
  const topicSec = {}; secs.forEach(s => s.topics.forEach(t => { topicSec[t.id] = s.id; }));
  const rows = secs.map(s => {
    const mine = qs.filter(q => topicSec[q.topic] === s.id);
    const vals = years.map(y => mine.filter(q => q.year === y).length);
    const agg = mine.length;
    const topics = s.topics.map(t => { const tq = mine.filter(q => q.topic === t.id); return { id: t.id, vals: years.map(y => tq.filter(q => q.year === y).length), agg: tq.length }; }).sort((a, b) => b.agg - a.agg);
    return { id: s.id, paper: s.paper, title: IDX.nodes[s.id]?.title || s.title, vals, agg, avg: years.length ? agg / years.length : 0, topics };
  });
  const total = rows.reduce((a, r) => a + r.agg, 0);
  rows.forEach(r => { r.share = total ? r.agg / total : 0; });
  return { years, rows, total };
}
let _mainsCount;
export function mainsTopicCount(id) {
  if (!_mainsCount) { _mainsCount = {}; for (const q of mainsQs('mains')) _mainsCount[q.topic] = (_mainsCount[q.topic] || 0) + 1; }
  return _mainsCount[id] || 0;
}

// Exam phase (update 18): set by the Prelims and Mains dates, unless fixed in Settings.
// Before Prelims the plan weights GS Paper I and CSAT and adds daily MCQ practice; after Prelims it weights Mains
// and adds a daily timed answer and a weekly essay.
// The date the plan works towards: the announced date if there is one, else the user's own rough target (update 26).
const examDate = () => S.data.settings.prelimsDate || S.data.settings.target?.date || '';
export function phase() {
  const s = S.data.settings, t = today();
  if (s.focus === 'prelims' || s.focus === 'mains') return s.focus;
  return s.prelimsDate && s.prelimsDate < t ? 'mains' : 'prelims'; // a rough target that has passed does not mean the exam was written
}
// How far away Prelims is decides the mix. w = weight of each paper, csat = drill every n days, answer = one Mains answer every Saturday, mock = full mock every Sunday.
export const STAGES = {
  base: { title: 'Building the base', w: { pre: 0.5, csat: 0.05, mains: 0.45 }, csat: 3, answer: true, text: 'Prelims and Mains topics together, a CSAT drill every third day and one Mains answer every Saturday.' },
  build: { title: 'Covering the syllabus', w: { pre: 0.55, csat: 0.15, mains: 0.3 }, csat: 2, answer: true, text: 'Mostly Prelims topics with some Mains, a CSAT drill every other day and one Mains answer every Saturday.' },
  practice: { title: 'Prelims practice', w: { pre: 0.65, csat: 0.2, mains: 0.15 }, csat: 1, mock: true, text: 'Prelims topics first, a CSAT drill every day and a full mock every Sunday.' },
  final: { title: 'Prelims: final stretch', w: { pre: 0.75, csat: 0.2, mains: 0.05 }, csat: 1, text: 'Revision, a CSAT drill and a timed paper every day. Almost no new Mains topics.' },
  plain: { title: 'Prelims mode', w: { pre: 0.6, csat: 0.2, mains: 0.2 }, csat: 1, text: 'GS Paper I and CSAT first, with a CSAT drill every day.' },
};
export function phaseInfo() {
  const s = S.data.settings, t = today(), p = phase(), auto = !['prelims', 'mains'].includes(s.focus), date = examDate();
  const dP = date ? daysBetween(t, date) : null, dM = s.mainsDate ? daysBetween(t, s.mainsDate) : null;
  const rough = !s.prelimsDate && !!s.target?.date, passed = rough && dP < 0;
  const final = p === 'prelims' ? dP != null && dP >= 0 && dP <= 60 : dM != null && dM >= 0 && dM <= 30;
  const stage = final && p === 'prelims' ? 'final' : !auto || p === 'mains' ? 'plain' : dP == null || passed ? (s.target ? 'base' : 'plain') : dP > 365 ? 'base' : dP > 180 ? 'build' : 'practice';
  return { phase: p, auto, dP, dM, final, stage, rough, passed, chosen: !!(s.target || s.prelimsDate) };
}
// How many new topics a week finish the syllabus 60 days before Prelims. short = even one reading of each topic (the app's topic times, with 40% of the day kept for revision) does not fit his daily time.
export function paceInfo() {
  const P = phaseInfo(); if (P.phase !== 'prelims' || P.dP == null || P.dP <= 60) return null;
  const left = ids => ids.filter(t => !isDone(t)), days = P.dP - 60, room = days * studyPart(+S.data.settings.dailyMinutes || 120) * 0.6, mins = ids => ids.reduce((a, t) => a + Math.max(20, IDX.nodes[t].est - topicSeconds(t) / 60), 0);
  const pre = left([...topicsUnder('pre'), ...topicsUnder('csat')]), all = [...pre, ...left(topicsUnder('mains'))], wk = ids => Math.ceil(ids.length / (days / 7));
  return { days, pre: pre.length, all: all.length, wkPre: wk(pre), wkAll: wk(all), shortPre: mins(pre) > room, shortAll: mins(all) > room };
}
// Paper focus: before Prelims the stage decides; after it, Mains.
const MAINS_W = { pre: 0.25, csat: 0.05, mains: 0.7 };
export function topicWeight(id) {
  const sec = sectionOf(id), paper = paperOf(id);
  if (!sec || !paper) return 0;
  const P = phaseInfo(), prior = (P.phase === 'mains' ? MAINS_W : STAGES[P.stage].w)[paper.id] ?? 0.2;
  if (paper.id === 'mains' && IDX.nodes[id].mains) { const tot = mainsQs('mains').length || 1; return prior * (mainsTopicCount(id) + 0.5) / (tot + 0.5 * topicsUnder('mains').length); }
  const tbl = weightTable(paper.id);
  if (!tbl.total) return prior / (topicsUnder(paper.id).length || 1);
  const share = tbl.rows.find(r => r.id === sec.id)?.share || 0;
  return prior * share * topicShare(id);
}

// ---------- Time ----------
export function timeDay(day = today()) { const d = S.data.time?.[day]; return { app: +d?.app || 0, ctx: d?.ctx || {} }; } // always complete, even if a backup had gaps
export function secondsFor(prefix, days = null) {
  let sum = 0;
  for (const [d, v] of Object.entries(S.data.time)) {
    if (days && !days.includes(d)) continue;
    for (const [k, s] of Object.entries(v.ctx || {})) if (k === prefix || k.startsWith(prefix + ':') || (prefix.endsWith(':') && k.startsWith(prefix))) sum += s;
  }
  return sum;
}
export function topicSeconds(id, days) {
  let s = 0;
  for (const [d, v] of Object.entries(S.data.time)) {
    if (days && !days.includes(d)) continue;
    for (const [k, sec] of Object.entries(v.ctx || {})) { const parts = k.split(':'); if (parts[1] === id) s += sec; }
  }
  return s;
}
export const fmt = s => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h ? `${h} h ${String(m).padStart(2, '0')} m` : m ? `${m} m` : `${s % 60} s`; };
export const fmtClock = s => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}`; };

// ---------- Quiz stats ----------
export function accuracy(topicId) {
  const a = S.data.attempts.filter(x => !topicId || x.topicId === topicId);
  return a.length ? { n: a.length, pct: a.filter(x => x.correct).length / a.length } : { n: 0, pct: null };
}
export const questionsFor = id => S.data.questions.filter(q => q.topicId === id);

// ---------- Revision ----------
const REVIEW_GAPS = [1, 3, 7, 21, 60];
const KNOWN_GAPS = [14, 45, 120]; // topics he knew already: longer gaps, just to keep them fresh
export function topicReviewsDue(day = today()) {
  const out = [];
  for (const [id, v] of Object.entries(S.data.status)) {
    const known = v.s === 'known';
    if (!IDX.nodes[id] || !(v.s === 'done' && v.doneAt || known && v.knownAt)) continue;
    const gaps = known ? KNOWN_GAPS : REVIEW_GAPS;
    const done = today(new Date(known ? v.knownAt : v.doneAt));
    const n = (v.reviews || []).length;
    if (n >= gaps.length) continue;
    const last = n ? v.reviews[n - 1] : done;
    const due = addDays(last, gaps[n] - (n ? gaps[n - 1] : 0));
    out.push({ id, due, step: n + 1, overdue: due <= day, known });
  }
  return out.sort((a, b) => a.due.localeCompare(b.due));
}
export function markTopicReviewed(id) { change(d => { const v = d.status[id]; if (v) v.reviews = [...(v.reviews || []), today()]; }); }
export const cardsDue = (day = today()) => S.data.cards.filter(c => (c.due || day) <= day);

// ---------- Today's plan ----------
// Only topics whose prerequisites are all done are offered. Ranked by exam weight, work already started,
// and how far down the dependency order they sit. The order itself never changes here.
// The time he picks is the whole day at the desk, breaks included (update 27), so study time is cut until study + breaks fit.
export function buildPlan(total = +S.data.settings.dailyMinutes || 120) {
  let study = studyPart(total), p = planFor(study, total);
  for (let k = 0; k < 12 && p.used + p.breaks > total && study > 20; k++) { study = Math.max(20, study - Math.max(5, p.used + p.breaks - total)); p = planFor(study, total); }
  return p;
}
// Study minutes left in a day of this length once the breaks are taken out. Also the daily goal for the timer and attendance.
const parts = {};
export function studyPart(total) {
  if (total < 120) return total;
  if (parts[total]) return parts[total];
  let s = total; const fits = s => { const it = []; for (let m = s; m > 0; m -= 60) it.push({ mins: Math.min(60, m) }); return addBreaks(it, total).reduce((a, i) => a + i.mins, 0) <= total; };
  while (s > 60 && !fits(s)) s -= 5;
  return parts[total] = s;
}
function planFor(budgetMin, total) {
  const items = [];
  const due = cardsDue();
  const tr = topicReviewsDue().filter(r => r.overdue);
  if (due.length) items.push({ type: 'revise', mins: Math.min(30, Math.max(10, Math.ceil(due.length * 0.5))), title: `Revise ${due.length} flashcard${due.length > 1 ? 's' : ''}`, why: 'Spaced repetition says these are due today. Revising now is what stops forgetting.' });
  for (const r of tr.slice(0, 2)) items.push({ type: 'review', id: r.id, mins: 15, title: `Review: ${IDX.nodes[r.id].title}`, why: r.known ? `Light review ${r.step} of 3 for a topic you knew already. Due ${r.due === today() ? 'today' : 'since ' + r.due}.` : `Review ${r.step} of 5 for a topic you finished. Due ${r.due === today() ? 'today' : 'since ' + r.due}.` });
  // quiz prompts: done topics never quizzed, or weak ones
  const quizzable = IDX.topics.filter(t => st(t) !== 'todo' && quizPool(t).length);
  const weak = quizzable.map(t => ({ t, a: accuracy(t) })).filter(x => x.a.n === 0 && isDone(x.t) || (x.a.n >= 3 && x.a.pct < 0.6));
  for (const w of weak.slice(0, 1)) items.push({ type: 'quiz', id: w.t, mins: 15, title: `Quiz: ${IDX.nodes[w.t].title}`, why: w.a.n ? `Your accuracy here is ${pc(w.a.pct)} over ${w.a.n} questions, your weakest.` : 'You finished this topic but have not tested yourself on it yet.' });
  const order = IDX.order || IDX.topics;
  const rank = Object.fromEntries(order.map((t, i) => [t, i]));
  const cands = IDX.topics.filter(t => !isDone(t) && isReady(t));
  const scored = cands.map(t => ({ t, score: topicWeight(t) * 100 + (st(t) === 'prog' ? 5 : 0) - rank[t] * 0.02 + unlocks(t).length * 0.3 }))
    .sort((a, b) => b.score - a.score);
  const skipped = (S.data.plan?.day === today() && S.data.plan.skipped) || [];
  let used = items.reduce((a, i) => a + i.mins, 0);
  const perSection = {};
  for (const { t } of scored) {
    if (skipped.includes(t)) continue;
    const sec = sectionOf(t).id;
    if ((perSection[sec] || 0) >= Math.max(1, Math.ceil(budgetMin / 240)) && scored.length > 3) continue; // spread across subjects (long days allow more per subject)
    const n = IDX.nodes[t];
    const spent = topicSeconds(t) / 60;
    const left = budgetMin - used;
    if (left < 15 && items.some(i => i.type === 'study')) break;
    const mins = Math.max(20, Math.min(60, left, Math.round((n.est - spent) / 5) * 5 || 30));
    perSection[sec] = (perSection[sec] || 0) + 1;
    const pre = n.prereq.map(p => IDX.nodes[p].title);
    items.push({ type: 'study', id: t, mins, title: (st(t) === 'prog' ? 'Continue: ' : 'New: ') + n.title,
      why: (pre.length ? `Unlocked because you finished ${pre.slice(0, 2).join(' and ')}${pre.length > 2 ? ' and more' : ''}. ` : 'No prerequisites. ') + `Unlocks ${unlocks(t).length} topic${unlocks(t).length === 1 ? '' : 's'}.` });
    used += mins;
  }
  phaseItems(items, budgetMin);
  used = items.reduce((a, i) => a + i.mins, 0);
  const withB = total >= 120 ? addBreaks(items, total) : items;
  return { items: withB, used, breaks: withB.filter(i => i.type === 'break').reduce((a, i) => a + i.mins, 0), ready: cands.length };
}
function phaseItems(items, budgetMin) {
  const P = phaseInfo(), day = Math.floor(Date.parse(today()) / 864e5);
  const put = it => items.push(it); // buildPlan shortens the new topics until everything fits
  const gsAll = () => MAINS_Q.map((q, i) => ({ q, i })).filter(x => /^mn-gs/.test(x.q.topic) && x.q.q && x.q.q.length < 600);
  const answerItem = why => { const done = new Set(IDX.topics.filter(t => t.startsWith('mn-') && st(t) !== 'todo')), gs = gsAll(), own = gs.filter(x => done.has(x.q.topic)), pool = own.length >= 10 ? own : gs;
    if (pool.length) { const x = pool[(day * 7919) % pool.length]; put({ type: 'write', href: '#/quiz/write/' + x.i, mins: 25, title: 'Write one Mains answer (timed)', why: why + ' Today: ' + x.q.q.slice(0, 90) + (x.q.q.length > 90 ? '…' : '') }); } };
  if (P.phase === 'prelims') {
    const G = STAGES[P.stage], wd = new Date().getDay();
    const csat = ['csat-num', 'csat-log', 'csat-int', 'csat-di', 'csat-dec', 'csat-gma'].filter(t => IDX.nodes[t]);
    if (csat.length && day % G.csat === 0) put({ type: 'practice', id: csat[Math.floor(day / G.csat) % csat.length], href: '#/drill/' + csat[Math.floor(day / G.csat) % csat.length], mins: P.final ? 30 : 20, title: 'CSAT drill: ' + IDX.nodes[csat[Math.floor(day / G.csat) % csat.length]].title, why: (G.csat === 1 ? 'A short daily drill' : G.csat === 2 ? 'A drill every other day' : 'A drill every third day') + ' keeps speed up for the CSAT paper, which you must pass.' });
    if (P.final) put({ type: 'practice', href: '#/quiz', mins: 45, title: 'Timed mock or past paper', why: `${P.dP} days to Prelims: one timed paper section a day from now on. Mistakes go to your notebook.` });
    if (G.answer && wd === 6) answerItem('One answer a week now makes Mains easier later.');
    if (G.mock && wd === 0) { // a full mock takes two hours, so new topics make room for it
      items.push({ type: 'practice', href: '#/quiz/mock', mins: 120, title: 'Full mock test (2 hours)', why: 'Practice stage: one full paper every Sunday. Check the mistakes the same day.' });
      while (items.reduce((a, i) => a + i.mins, 0) > budgetMin) { const k = items.findLastIndex(i => i.type === 'study'); if (k < 0) break; items.splice(k, 1); }
    }
  } else {
    answerItem('Mains phase: one past question a day, written against the clock.');
    if (new Date().getDay() === 0 || P.final) {
      const es = MAINS_Q.map((q, i) => ({ q, i })).filter(x => /^mn-(eng|hin)/.test(x.q.topic) && /essay/i.test((x.q.q || '') + (x.q.sub || '')));
      if (es.length) { const x = es[(day * 31) % es.length]; put({ type: 'write', href: '#/quiz/write/' + x.i, mins: 60, title: 'Essay practice', why: P.final ? `${P.dM} days to Mains: an essay every day now.` : 'Mains phase: one full essay every Sunday.' }); }
    }
  }
  const open = (S.data.mistakes || []).filter(m => !m.fixed).length;
  if (open >= 5) items.push({ type: 'practice', href: '#/mistakes', mins: Math.min(20, 5 + open), title: `Retry ${Math.min(20, open)} mistakes`, why: `${open} wrong answers are waiting in your mistake notebook.` });
}
// Long days get breaks: 10 minutes after about 50 minutes of work, 30 minutes after every fourth block,
// and a meal break after about 4 and 8.5 hours of work. Breaks are not counted as study time.
function addBreaks(items, budgetMin) {
  const out = []; let sinceBreak = 0, work = 0, blocks = 0; const meals = budgetMin >= 300 ? [240, 510, 780] : [];
  items.forEach((it, i) => {
    out.push(it); sinceBreak += it.mins; work += it.mins;
    if (i === items.length - 1) return;
    if (meals.length && work >= meals[0]) { meals.shift(); out.push({ type: 'break', mins: 45, title: 'Meal break', why: 'Eat away from the screen. The timer pauses by itself when you stop using the app.' }); sinceBreak = 0; blocks = 0; return; }
    if (sinceBreak >= 50) { blocks++; const long = blocks % 4 === 0; out.push({ type: 'break', mins: long ? 30 : 10, title: long ? 'Longer break' : 'Short break', why: long ? 'Four blocks done. Walk, stretch, drink water.' : 'Stand up and rest your eyes for a few minutes.' }); sinceBreak = 0; }
  });
  return out;
}

// ---------- In-app prompts ("do this now") ----------
export function prompts() {
  const out = [];
  const due = cardsDue().length;
  if (due) out.push({ key: 'cards-' + today(), kind: 'revise', text: `${due} flashcard${due > 1 ? 's are' : ' is'} due. Revise now while it's quick.`, href: '#/revision', cta: 'Revise now' });
  const tr = topicReviewsDue().filter(r => r.overdue);
  if (tr.length) out.push({ key: 'rev-' + tr[0].id + today(), kind: 'revise', text: `Time to review ${IDX.nodes[tr[0].id].title}.`, href: '#/topic/' + tr[0].id, cta: 'Review now' });
  const justDone = Object.entries(S.data.status).filter(([id, v]) => v.s === 'done' && IDX.nodes[id] && Date.now() - v.doneAt < 3 * 86400000 && !S.data.attempts.some(a => a.topicId === id && a.at > v.doneAt));
  for (const [id] of justDone.slice(0, 1)) out.push({ key: 'quiz-' + id, kind: 'quiz', text: `You finished ${IDX.nodes[id].title}. Take the quiz now to lock it in.`, href: '#/quiz/' + id, cta: 'Take quiz' });
  const since = S.data.lastNewsReview ? daysBetween(S.data.lastNewsReview, today()) : 999;
  if (since >= 30 && S.data.news.length) out.push({ key: 'news-' + today().slice(0, 7), kind: 'news', text: 'It has been a month since you reviewed news for the syllabus.', href: '#/news', cta: 'Review news' });
  // subject quiz and mock prompts
  for (const p of SYLLABUS) for (const c of p.children || []) {
    const tops = topicsUnder(c.id), doneN = tops.filter(t => isDone(t)).length;
    if (doneN < 3) continue;
    const runs = (S.data.subjectRuns || []).filter(r => r.sid === c.id), last = runs[runs.length - 1];
    if (!last || Date.now() - last.at > 7 * 86400000) { out.push({ key: 'subj-' + c.id + '-' + doneN, kind: 'quiz', text: `You have finished ${doneN} topics in ${IDX.nodes[c.id].title}. Take the subject quiz now to see where you stand.`, href: '#/quiz/subject/' + c.id, cta: 'Subject quiz' }); break; }
  }
  const doneAll = IDX.topics.filter(t => isDone(t)).length, lastMock = (S.data.mocks || []).slice(-1)[0];
  if (doneAll >= 12 && (!lastMock || Date.now() - lastMock.at > 14 * 86400000)) out.push({ key: 'mock-' + Math.floor(doneAll / 6), kind: 'quiz', text: `${doneAll} topics done and no mock test in two weeks. A timed mock now shows how it holds under exam pressure.`, href: '#/quiz/mock', cta: 'Take a mock' });
  // weekly backup reminder: everything lives on this device, so a lost or cleared iPad loses it all
  const hasWork = Object.keys(S.data.status).length || S.data.notes.length || S.data.cards.length || S.data.books.length;
  const last = S.data.settings.lastExport;
  const age = last ? Math.floor((Date.now() - last) / 86400000) : Math.floor((Date.now() - (S.data.createdAt || Date.now())) / 86400000);
  if (hasWork && age >= 7) out.push({ key: 'backup-' + (last || 'never') + '-' + Math.floor(age / 7), kind: 'backup', action: 'export',
    text: last ? `Your last backup was ${age} days ago. Everything is stored only on this device.` : `You haven't backed up yet, and everything is stored only on this device.`, href: '#/settings', cta: 'Back up now' });
  return out.filter(p => !S.data.prompts.dismissed[p.key]);
}

export function search(q) {
  q = q.trim().toLowerCase(); if (!q) return [];
  const res = [];
  for (const id of Object.keys(IDX.nodes)) { const n = IDX.nodes[id]; if (n.title.toLowerCase().includes(q)) res.push({ type: n.kind, id, title: n.title, href: n.kind === 'topic' ? '#/topic/' + id : '#/syllabus/' + id }); }
  for (const n of S.data.notes) if ((n.title + ' ' + n.body).toLowerCase().includes(q)) res.push({ type: 'note', id: n.id, title: n.title || n.body.slice(0, 60), href: '#/notes/' + n.id });
  for (const b of S.data.books) if (b.title.toLowerCase().includes(q)) res.push({ type: 'book', id: b.id, title: b.title, href: '#/books/' + b.id });
  for (const c of S.data.cards) if ((c.front + ' ' + c.back).toLowerCase().includes(q)) res.push({ type: 'card', id: c.id, title: c.front, href: '#/topic/' + c.topicId });
  return res.slice(0, 40);
}
