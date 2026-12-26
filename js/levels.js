// Difficulty levels (update 17). Each topic (or CSAT question type) has a level that adapts: it starts at
// Moderate, goes up after 3 right answers in a row and down after 2 wrong in a row. He can pin a level.
import { S, change } from './state.js';
import { h } from './ui.js';

export const LEVELS = ['basic', 'moderate', 'exam', 'tough'];
export const LABEL = { basic: 'Basic', moderate: 'Moderate', exam: 'Exam level', tough: 'Tough' };
const TONE = { basic: '', moderate: 'info', exam: 'ok', tough: 'warn' };
const st = key => (S.data.levels || {})[key] || { lvl: 'moderate', up: 0, down: 0, pinned: false };
export const levelFor = key => st(key).lvl;
export const isPinned = key => st(key).pinned;
export function recordLevel(key, ok) {
  if (!key) return;
  change(d => {
    const all = d.levels || {}, s = { ...st(key) };
    if (ok) { s.up++; s.down = 0; } else { s.down++; s.up = 0; }
    if (!s.pinned) {
      const i = LEVELS.indexOf(s.lvl);
      if (s.up >= 3 && i < 3) { s.lvl = LEVELS[i + 1]; s.up = 0; s.moved = 'up'; }
      else if (s.down >= 2 && i > 0) { s.lvl = LEVELS[i - 1]; s.down = 0; s.moved = 'down'; }
      else s.moved = '';
    }
    all[key] = s; d.levels = all;
  });
}
export function pinLevel(key, lvl) { change(d => { const all = d.levels || {}; all[key] = lvl ? { ...st(key), lvl, pinned: true } : { ...st(key), pinned: false }; d.levels = all; }); }
// Level shown on a question: its own, else from where it came from.
export const levelOf = q => q.level || (q.origin === 'starter' ? 'basic' : q.origin === 'pyq' || /Prelims|Mains/.test(q.src?.label || '') && q.origin !== 'gemini' ? 'exam' : null);
export const levelChip = l => l ? h('span', { class: 'chip lvl ' + (TONE[l] || ''), title: 'Difficulty' }, LABEL[l]) : null;
export function levelPicker(key, onChange) {
  const s = st(key);
  const sel = h('select', { 'aria-label': 'Question difficulty', onchange: e => { pinLevel(key, e.target.value === 'auto' ? null : e.target.value); onChange?.(); } },
    h('option', { value: 'auto', selected: !s.pinned }, `Adapts to me (now ${LABEL[s.lvl]})`), LEVELS.map(l => h('option', { value: l, selected: s.pinned && s.lvl === l }, 'Always ' + LABEL[l])));
  return h('label', { class: 'inline small level-pick' }, 'Difficulty ', sel);
}

// What each level asks the AI for. Exam level and Tough copy the style of the real 2026 papers.
export const LEVEL_PROMPT = {
  basic: 'Difficulty: Basic. Direct single-fact questions with clearly different options, for a first pass on the topic.',
  moderate: 'Difficulty: Moderate. Mix direct questions with two-statement questions ("Which of the statements given above is/are correct?"). Options should be plausible.',
  exam: 'Difficulty: Exam level, matching the real HCS Prelims 2026 and UPSC Prelims 2026 papers. Most questions should be statement-based ("Consider the following statements: 1. ... 2. ... 3. ... How many of the statements given above are correct? (A) Only one (B) Only two (C) All three (D) None" or "Which of the statements given above is/are correct?"), match-the-pairs ("How many of the pairs given above are correctly matched?") or assertion-reason. Use close distractors and factual traps (a wrong date, a swapped name, an overstated "only" or "all"), so no option can be eliminated just by looking at it.',
  tough: 'Difficulty: Tough, harder than an average HCS Prelims question. Use 3 or 4 statements, combine two sub-topics in one question, use subtle traps (near-correct numbers, reversed relationships, exceptions to a rule), and make every option look possible. Stay on facts you are sure of.',
};
// Two or three real 2026 Prelims questions on the same subject, as style references for the AI.
const SUBJECT_RX = { his: /History|Heritage/i, cul: /Heritage|Culture|Art/i, pol: /Constitution|Polity|Governance/i, geo: /Geography/i, eco: /Economy|Agriculture|Budget/i, sci: /Science|Technology/i, har: /Haryana/i, cur: /./, env: /Environment/i };
export async function styleExamples(topicId, n = 3) {
  const { MAINS_Q, MAINS_SECTIONS } = await import('./data/mains.js');
  const { IDX } = await import('./state.js');
  const node = IDX.nodes[topicId]; if (!node) return '';
  const secOf = {}; for (const s of MAINS_SECTIONS) for (const t of s.topics) secOf[t.id] = s.title;
  const rx = topicId.startsWith('mn-') ? null : SUBJECT_RX[node.path?.[1]] || null;
  const pool = MAINS_Q.filter(q => q.q && /Prelims 2026/.test(q.tag || '') && (topicId.startsWith('mn-') ? q.topic === topicId || (q.alsoIn || []).includes?.(topicId) : rx && rx.test(secOf[q.topic] || '')));
  const pick = pool.map(q => [Math.random(), q]).sort((a, b) => a[0] - b[0]).slice(0, n).map(x => x[1]);
  if (!pick.length) return '';
  return '\n\nStyle references: real questions from the 2026 papers on this subject (copy their style and difficulty, not their content):\n' + pick.map((q, i) => `${i + 1}. ${q.q.slice(0, 700)} [${q.tag}]`).join('\n');
}
