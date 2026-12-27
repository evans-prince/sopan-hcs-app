// Mains mock test (update 28, 29): the real HCS papers of June 2026, or other real past questions in the same layout,
// written in the app or on paper, then marked by himself or by his own AI key.
import { S, IDX, change, save, uid, fmt, fmtClock } from '../state.js';
import { h, icon, chip, toast, confirmBox } from '../ui.js';
import { MAINS_Q } from '../data/mains.js';
import { MAINS_RULES } from '../data/official.js';
import { M26_PDF } from '../data/hcsmains26.js';
import { modelBox, markMains, markView, plainQ, wordCount, needKey } from '../mainsai.js';
import * as G from '../gemini.js';

export const PAPERS = { gs1: 'GS Paper I', gs2: 'GS Paper II', gs3: 'GS Paper III', gs4: 'GS Paper IV (Ethics)', eng: 'English', hin: 'Hindi' };
const real = p => MAINS_Q.map((q, i) => ({ q, i })).filter(x => x.q.paper26 === p);
export const SIZES = { full: { n: 10, mins: 180, name: 'Full paper' }, half: { n: 5, mins: 90, name: 'Half paper' }, quick: { n: 1, mins: 18, name: 'Quick practice' }, real: { mins: 180, name: 'HCS June 2026, the real paper' } }; // n questions of 4 marks and n of 6
const WORDS = { 4: 150, 6: 250 }, words = q => q.w ?? WORDS[q.max] ?? 0;
const isCase = q => q.topic === 'mn-gs4-9';
const layout = (p, z) => p === 'gs4' && z.n === 10 ? '10 × 4 marks, 5 × 6 marks and 3 case studies of 10 marks' : `${z.n} × 4 marks (150 words) and ${z.n} × 6 marks (250 words)`;
const pool = p => MAINS_Q.map((q, i) => ({ q, i })).filter(({ q }) => /Mains/.test(q.exam) && q.q && !q.hindi && !q.paper26 && q.topic.startsWith('mn-' + p + '-') && !/^\s*\[|abridged/i.test(q.q) && q.q.length < 700);

// Unseen questions first, HCS ones ahead of UPSC, spread over the topics of the paper.
const cases = () => MAINS_Q.map((q, i) => ({ q, i })).filter(({ q }) => isCase(q) && !q.paper26 && !/not reproduced/.test(q.q));
export function pickMains(p, n, from = pool(p)) {
  const seen = S.data.mainsSeen || {}, all = from.map(x => ({ ...x, k: (seen[x.i] || 0) * 10 + (/^HCS/.test(x.q.exam) ? 0 : 0.6) + Math.random() })).sort((a, b) => a.k - b.k), out = [], per = {};
  for (let cap = 1; out.length < n && cap < 20; cap++) for (const x of all) { if (out.length >= n) break; if (out.includes(x) || (per[x.q.topic] || 0) >= cap) continue; per[x.q.topic] = (per[x.q.topic] || 0) + 1; out.push(x); }
  return out.map(x => x.i);
}
function begin(paper, size) {
  const z = SIZES[size]; let qs;
  if (size === 'real') qs = real(paper).map(({ q, i }) => ({ i, max: q.marks, w: q.words }));
  else {
    const eth = paper === 'gs4' && size === 'full', n4 = z.n, n6 = eth ? 5 : z.n; // the real GS IV has 5 questions of 6 marks and 3 case studies of 10
    const ids = pickMains(paper, n4 + n6).sort((a, b) => plainQ(MAINS_Q[a]).length - plainQ(MAINS_Q[b]).length); // shorter questions take the 4-mark places
    qs = [...ids.map((i, k) => ({ i, max: k < n4 ? 4 : 6 })), ...(eth ? pickMains(paper, 3, cases()).sort((a, b) => a - b).map(i => ({ i, max: 10, w: 0 })) : [])];
  }
  const ids = qs.map(q => q.i);
  change(d => { d.mainsDraft = { id: uid(), paper, size, qs, ans: {}, onPaper: {}, left: z.mins * 60, total: z.mins * 60, at: Date.now() }; d.mainsSeen = { ...(d.mainsSeen || {}) }; ids.forEach(i => { d.mainsSeen[i] = (d.mainsSeen[i] || 0) + 1; }); });
  save(true); location.hash = '#/quiz/mainsmock/write';
}
const passLink = q => h('a', { href: q.url + '#page=' + q.page, target: '_blank', rel: 'noopener' }, `Open the passage (page ${q.page} of the paper)`);
const title = r => `Mains ${PAPERS[r.paper]}, ${SIZES[r.size].name.toLowerCase()}`;
const got = r => r.qs.reduce((a, q) => a + (r.self?.[q.i] ?? r.ai?.[q.i]?.marks ?? 0), 0), marked = r => r.qs.filter(q => r.self?.[q.i] != null || r.ai?.[q.i]).length, full = r => r.qs.reduce((a, q) => a + q.max, 0);
const byMain = r => r.qs.filter(q => r.self?.[q.i] != null).length;
const drop = async () => { if (await confirmBox('Delete this unfinished mock?', 'The answers in it are lost.', 'Delete')) { change(d => { d.mainsDraft = null; }); save(true); return true; } };

export function render([mode, arg]) {
  if (mode === 'write' && S.data.mainsDraft) return writing();
  if (mode === 'result') { const r = (S.data.mainsMocks || []).find(x => x.id === arg); if (r) return result(r); }
  return setup();
}

function setup() {
  const el = h('div', { class: 'page' }); let paper = sessionStorage.mmPaper || 'gs1';
  const draw = () => {
    const d = S.data.mainsDraft, gs = /^gs/.test(paper), past = [...(S.data.mainsMocks || [])].reverse().slice(0, 12);
    el.replaceChildren(...[
      h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, 'Mock tests · Mains'), h('h1', {}, 'Mains mock test'),
        h('p', { class: 'muted' }, 'Real past Mains questions against the clock. Write here, or write by hand and use the app for the questions and the timer.'), h('a', { class: 'small', href: '#/quiz/mock' }, 'Prelims mocks'))),
      d ? h('section', { class: 'card warn' }, h('h2', {}, 'You have an unfinished mock'), h('p', {}, `${title(d)}: ${fmtClock(d.left)} left, ${d.qs.filter(q => d.ans[q.i]?.trim() || d.onPaper[q.i]).length} of ${d.qs.length} answered.`),
        h('div', { class: 'row gap' }, h('a', { class: 'btn', href: '#/quiz/mainsmock/write' }, 'Continue'), h('button', { class: 'btn2', onclick: async () => { if (await drop()) draw(); } }, 'Delete it'))) : null,
      h('section', { class: 'card' }, h('h2', {}, 'Start a mock'), h('div', { class: 'k' }, 'Paper'), h('div', { class: 'tabs' }, Object.entries(PAPERS).map(([k, l]) => h('button', { class: k === paper ? 'on' : '', 'aria-pressed': String(k === paper), onclick: () => { paper = sessionStorage.mmPaper = k; draw(); } }, l))),
        h('div', { class: 'card mm-real' }, h('div', { class: 'row between wrap' }, h('div', {}, h('b', {}, 'The real paper of June 2026'), h('p', { class: 'small' }, `HCS Mains ${PAPERS[paper]}: ${real(paper).length} questions with their real marks, all compulsory. The first year of the new pattern, so it is the closest thing to your exam.`)), h('button', { class: 'btn', disabled: !!d, onclick: () => begin(paper, 'real') }, 'Start the real paper')),
          h('div', { class: 'row gap wrap' }, chip('100 marks'), chip('3 hours'), h('a', { class: 'small', href: M26_PDF[paper], target: '_blank', rel: 'noopener' }, 'See the paper (copy on Prepp; HPSC had not listed it by 27 Dec 2026)')),
          real(paper).some(x => x.q.pass) ? h('p', { class: 'small muted' }, 'The passages are not in the app: each question links to its page, which needs internet.') : null),
        !gs ? h('p', { class: 'small muted' }, 'Only the real paper for this one: the app has no other full English or Hindi papers.') : [h('div', { class: 'k' }, 'Or a mixed mock from other papers'), h('p', { class: 'small muted' }, `${pool(paper).length} real questions, ${pool(paper).filter(x => /^HCS/.test(x.q.exam)).length} from older HCS papers and the rest from UPSC Mains. New ones come first. The 2026 questions are kept out, so the real paper stays fresh for you.`),
        h('div', { class: 'grid-3' }, Object.entries(SIZES).filter(([k]) => k !== 'real').map(([k, z]) => h('div', { class: 'card' }, h('b', {}, z.name), h('p', { class: 'small' }, layout(paper, z)), h('div', { class: 'row gap wrap' }, chip(z.n * 10 + ' marks'), chip(z.mins >= 60 ? z.mins / 60 + ' hours' : z.mins + ' minutes')),
          h('button', { class: 'btn', disabled: !!d, onclick: () => begin(paper, k) }, 'Start')))),
        h('p', { class: 'small muted' }, 'The full mock copies the layout of the real June 2026 paper. The questions come from other papers, so their marks here are the app’s, not the original ones.' + (paper === 'gs4' ? ' Case studies are UPSC ones, some shortened; half and quick mocks have none.' : ''))],
        d ? h('p', { class: 'small muted' }, 'Finish or delete the unfinished mock first.') : null),
      h('section', { class: 'card' }, h('h2', {}, 'The official rules'), h('ul', { class: 'src-list' }, MAINS_RULES.map(t => h('li', {}, t))), h('p', { class: 'small muted' }, 'From the HCS (Ex. Br.) Amendment Rules, 2025, Haryana Gazette, 29 December 2025. ', h('a', { href: '#/official' }, 'Official papers and links'))),
      past.length ? h('section', { class: 'card' }, h('h2', {}, 'Your Mains mocks'), h('div', { class: 'list' }, past.map(r => h('div', { class: 'list-row' }, h('a', { href: '#/quiz/mainsmock/result/' + r.id }, title(r)), h('span', { class: 'small muted' }, new Date(r.at).toLocaleDateString()), chip(marked(r) ? `${got(r)} / ${full(r)}` + (marked(r) < r.qs.length ? `, ${marked(r)} marked` : '') : 'Not marked yet'))))) : null].filter(Boolean));
  };
  draw(); return { el, title: 'Mains mock', crumb: 'Mains mock', ctx: 'quiz:mains:mock' };
}

function writing() {
  const el = h('div', { class: 'page' }), d = S.data.mainsDraft; let k = Math.min(d.cur || 0, d.qs.length - 1), iv = null, warned = false;
  const cd = h('span', { class: 'countdown' }, fmtClock(d.left)), dots = h('div', { class: 'row gap wrap mm-dots' }), body = h('section', { class: 'card' });
  const isDone = q => !!(d.ans[q.i]?.trim() || d.onPaper[q.i]);
  const tick = () => { if (S.data.mainsDraft !== d) return clearInterval(iv); d.left--; cd.textContent = d.left >= 0 ? fmtClock(d.left) : '+' + fmtClock(-d.left); cd.classList.toggle('low', d.left < 300); if (d.left <= 0 && !warned) { warned = true; toast('Time is up. Finish your sentence and submit. Extra time is shown with a plus.', 5000); } if (d.left % 10 === 0) save(); };
  const drawDots = () => dots.replaceChildren(...d.qs.map((q, j) => h('button', { class: 'mm-dot' + (j === k ? ' on' : '') + (isDone(q) ? ' done' : ''), 'aria-label': `Question ${j + 1}${isDone(q) ? ', answered' : ''}`, onclick: () => go(j) }, j + 1)));
  const go = j => { k = d.cur = j; save(); draw(); };
  const draw = () => {
    const { i, max } = d.qs[k], q = MAINS_Q[i], w = words(d.qs[k]), n = h('span', { class: 'small muted' });
    const count = () => { n.textContent = `${wordCount(d.ans[i])} ${w ? `of about ${w} ` : ''}words`; };
    const ta = h('textarea', { rows: 14, 'aria-label': 'Your answer', placeholder: 'Write your answer here.', oninput: () => { d.ans[i] = ta.value; count(); save(); drawDots(); } }); ta.value = d.ans[i] || ''; count();
    body.replaceChildren(h('div', { class: 'row between wrap' }, h('b', {}, `Question ${k + 1} of ${d.qs.length}`), h('div', { class: 'row gap' }, chip(max + ' marks'), w ? chip(w + ' words') : null)), h('p', { class: 'mm-q' }, plainQ(q)), h('div', { class: 'small muted' }, 'Asked in: ' + q.tag, q.pass ? [' · ', passLink(q)] : null),
      ta, h('div', { class: 'row between wrap' }, n, h('label', { class: 'inline small' }, h('input', { type: 'checkbox', checked: !!d.onPaper[i], onchange: e => { d.onPaper[i] = e.target.checked; save(); drawDots(); } }), ' I wrote this one on paper')),
      h('div', { class: 'row gap wrap' }, h('button', { class: 'btn2', disabled: !k, onclick: () => go(k - 1) }, 'Previous'), h('button', { class: 'btn2', disabled: k === d.qs.length - 1, onclick: () => go(k + 1) }, 'Next'), h('button', { class: 'btn', onclick: submit }, 'Submit')));
    drawDots();
  };
  const submit = async () => {
    const left = d.qs.filter(q => !isDone(q)).length;
    if (!await confirmBox('Submit this mock?', left ? `${left} question${left === 1 ? ' is' : 's are'} not answered.` : 'All questions are answered.', 'Submit')) return;
    clearInterval(iv);
    change(x => { const r = { id: d.id, paper: d.paper, size: d.size, qs: d.qs, ans: d.ans, onPaper: d.onPaper, secs: d.total - d.left, at: Date.now(), ai: {}, self: {} }; x.mainsMocks = [...(x.mainsMocks || []), r]; x.mainsDraft = null; x.pyqDone = { ...(x.pyqDone || {}) }; r.qs.filter(isDone).forEach(q => { x.pyqDone[q.i] = Date.now(); }); });
    save(true); location.hash = '#/quiz/mainsmock/result/' + d.id;
  };
  el.append(h('div', { class: 'row between wrap mm-bar' }, h('div', {}, h('div', { class: 'k' }, title(d)), h('span', { class: 'small muted' }, 'Saved as you type. The clock stops when you leave this page; in the real exam it does not.')), cd), dots, body);
  draw(); iv = setInterval(tick, 1000);
  return { el, title: 'Mains mock', crumb: 'Mains mock', ctx: 'quiz:mains:mock', cleanup: () => { clearInterval(iv); save(true); } };
}

function result(r) {
  const el = h('div', { class: 'page' }), head = h('div', {}), msg = h('p', { class: 'small', role: 'status' }); let stop = false, busy = false;
  const can = q => !MAINS_Q[q.i].pass && wordCount(r.ans[q.i]) >= (q.max === 5 ? 3 : 10) && !r.ai[q.i];
  const total = () => {
    const m = marked(r), n = r.qs.filter(can).length;
    head.replaceChildren(h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, title(r)), h('h1', {}, m ? `${got(r)} out of ${full(r)}` : 'Now mark your answers'),
      h('p', { class: 'muted' }, `${m} of ${r.qs.length} marked${m ? ` (${byMain(r)} by you, ${m - byMain(r)} by AI)` : ''}. Time used: ${fmt(r.secs)}. Your own mark counts over the AI’s. Unmarked answers count as 0. AI marks are rough: use them to compare your own mocks, not to guess your real score.`),
      h('div', { class: 'row gap wrap' }, n && !busy ? h('button', { class: 'btn', onclick: all }, icon('spark', 16), ` Mark ${n} answer${n === 1 ? '' : 's'} with AI`) : null, busy ? h('button', { class: 'btn2', onclick: () => { stop = true; } }, 'Stop') : null, h('a', { class: 'btn2', href: '#/quiz/mainsmock' }, 'Back to Mains mocks')), msg)));
  };
  const one = async q => { r.ai[q.i] = await markMains(q.i, r.ans[q.i], q.max, words(q)); save(true); };
  const all = async () => {
    if (!G.hasKey()) { msg.replaceChildren(needKey()); return; }
    busy = true; stop = false; const todo = r.qs.filter(can);
    for (let j = 0; j < todo.length && !stop; j++) { msg.textContent = `Marking ${j + 1} of ${todo.length}…`; total(); try { await one(todo[j]); cards[todo[j].i](); } catch (e) { msg.textContent = 'Stopped: ' + e.message; stop = true; busy = false; total(); return; } }
    busy = false; msg.textContent = stop ? 'Stopped. Press the button to go on.' : ''; total();
  };
  const cards = {};
  const card = (q, j) => {
    const c = h('section', { class: 'card' }), Q = MAINS_Q[q.i], text = r.ans[q.i] || '';
    const draw = () => {
      const out = h('div', {}); const self = h('input', { type: 'number', min: 0, max: q.max, step: 0.5, 'aria-label': 'Your own mark', value: r.self[q.i] ?? '', onchange: e => { const v = e.target.value === '' ? null : Math.min(q.max, Math.max(0, +e.target.value || 0)); if (v == null) delete r.self[q.i]; else { r.self[q.i] = v; e.target.value = v; } save(true); total(); } });
      c.replaceChildren(...[h('div', { class: 'row between wrap' }, h('b', {}, 'Question ' + (j + 1)), chip(q.max + ' marks')), h('p', { class: 'mm-q' }, plainQ(Q)), h('div', { class: 'small muted' }, 'Asked in: ' + Q.tag + ' · ', h('a', { href: '#/topic/' + Q.topic }, IDX.nodes[Q.topic]?.title || 'Topic'), Q.pass ? [' · ', passLink(Q)] : null),
        text.trim() ? h('details', { open: r.qs.length < 4 }, h('summary', {}, `Your answer (${wordCount(text)} words)`), h('p', { class: 'mm-ans' }, text)) : h('p', { class: 'muted' }, r.onPaper[q.i] ? 'Written on paper. Compare it with a model answer and give your own mark.' : 'Not answered.'),
        r.ai[q.i] ? markView(r.ai[q.i]) : null, out,
        h('div', { class: 'row gap wrap' }, h('label', { class: 'inline small mm-self' }, 'Your own mark ', self, ' / ' + q.max), can(q) ? h('button', { class: 'btn2', onclick: async e => { if (!G.hasKey()) { out.replaceChildren(needKey()); return; } e.target.disabled = true; out.replaceChildren(h('p', { class: 'muted', role: 'status' }, 'The AI is marking…')); try { await one(q); draw(); total(); } catch (x) { e.target.disabled = false; out.replaceChildren(h('p', { class: 'warn-text' }, x.message)); } } }, icon('spark', 16), ' Mark with AI') : null),
        Q.pass ? h('p', { class: 'small muted' }, 'No AI marking or model answer here: the passage is not in the app, so the AI could not see it. Mark this one yourself.') : modelBox(q.i, words(q) || (q.max >= 30 ? 600 : q.max >= 10 ? 350 : 150))].filter(Boolean));
    };
    cards[q.i] = draw; draw(); return c;
  };
  total(); el.append(head, ...r.qs.map(card));
  return { el, title: 'Mains mock result', crumb: 'Mains mock', ctx: 'quiz:mains:review', cleanup: () => { stop = true; } };
}
