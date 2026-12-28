import { openTopic } from '../preview.js';
import { knownPicker } from '../known.js';
import { S, IDX, papers, topicsUnder, coverage, displayStatus, setStatus, sourcesFor, weightTable, mainsWeightTable, mainsTopicCount, change, uid, st, fmt, topicSeconds, accuracy, isDone } from '../state.js';
import { MAINS_SRC } from '../data/mains.js';
import { SOURCES } from '../data/syllabus.js';
import { h, icon, chip, statusChip, modal, toast, srcLink, confirmBox, pc , barW } from '../ui.js';

export function render(params) {
  const focus = params[0];
  const tab = (focus && IDX.nodes[focus]) ? IDX.nodes[focus].path[0] : (sessionStorage.sylTab || 'pre');
  const el = h('div', { class: 'page' });
  const draw = (t) => {
    sessionStorage.sylTab = t;
    const p = IDX.nodes[t];
    el.replaceChildren(
      h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, 'Syllabus tracker'), h('h1', {}, 'HCS (Executive Branch) syllabus'),
        h('p', { class: 'muted' }, 'Paper › subject › topic. Tap a topic to study it; tap its status to change it (Not started, In progress, Done, Known already). Each subject heading names where its wording comes from.'), h('div', { class: 'row gap wrap' }, h('a', { class: 'btn2 sm', href: '#/explore' }, icon('folder', 16), ' Explore as folders'), h('a', { class: 'btn2 sm', href: '#/official' }, icon('note', 16), ' Official syllabus and notices'), h('button', { class: 'btn2 sm', onclick: () => knownPicker() }, 'Mark topics I already know')))),
      h('div', { class: 'tabs', role: 'tablist' }, papers().map(x => h('button', { role: 'tab', 'aria-selected': x.id === t, class: x.id === t ? 'on' : '', onclick: () => draw(x.id) }, x.title))),
      h('div', { class: 'card' },
        h('div', { class: 'row between wrap' }, h('h2', {}, p.title), h('span', { class: 'small muted' }, pc(coverage(topicsUnder(t))) + ' covered')),
        p.note ? h('p', { class: 'small muted' }, p.note) : null,
        h('div', { class: 'small' }, 'Sources: ', (p.src || []).map((k, i) => [i ? ' · ' : '', srcLink({ label: SOURCES[k].name, url: SOURCES[k].url })]), ' · Official text: ', srcLink({ label: 'HPSC notification at hpsc.gov.in', url: SOURCES.hpsc.url })),
        h('div', { class: 'legend small' }, chip('Done', 'ok'), chip('Known already', 'known'), chip('In progress', 'info'), chip('Ready', ''), chip('Locked: prerequisite missing', 'mute')),
        IDX.children[t].map(sid => section(sid, focus))),
      weightCard(t));
    if (focus) setTimeout(() => el.querySelector(`[data-id="${CSS.escape(focus)}"]`)?.scrollIntoView({ block: 'center' }), 30);
  };
  draw(tab);
  return { el, title: 'Syllabus', node: focus && IDX.nodes[focus] ? focus : null, crumb: focus ? undefined : 'Syllabus', live: true, keepScroll: true };
}

function section(sid, focus) {
  const s = IDX.nodes[sid];
  const tops = IDX.children[sid];
  const pct = coverage(tops);
  const det = h('details', { class: 'sec', open: !focus || s.path.includes(focus) || tops.includes(focus), 'data-id': sid },
    h('summary', {}, h('span', { class: 'sec-title' }, s.title, s.official ? h('span', { class: 'tag-off', title: 'Heading follows the syllabus sources' }, 'syllabus') : null),
      h('span', { class: 'mini-bar' }, h('i', { style: { width: barW(pct) } })), h('span', { class: 'small muted' }, pc(pct))),
    subjQuizLine(sid, tops),
    h('div', { class: 'topic-rows' }, tops.map(tid => topicRow(tid, focus))));
  return det;
}
function subjQuizLine(sid, tops) {
  const studied = tops.filter(t => st(t) !== 'todo').length;
  if (!studied) return null;
  const at = S.data.attempts.filter(a => tops.includes(a.topicId)), acc = at.length ? at.filter(a => a.correct).length / at.length : null;
  const runs = (S.data.subjectRuns || []).filter(r => r.sid === sid), last = runs[runs.length - 1];
  return h('div', { class: 'subj-line small' }, h('span', { class: 'muted' }, `Score card: ${last ? 'last quiz ' + last.right + '/' + last.known : 'no subject quiz yet'}${acc != null ? ' · ' + pc(acc) + ' of ' + at.length + ' answers' : ''}`), h('a', { class: 'btn2 sm', href: '#/quiz/subject/' + sid }, 'Subject quiz'));
}
function topicRow(tid, focus) {
  const n = IDX.nodes[tid];
  const ds = displayStatus(tid);
  const acc = accuracy(tid);
  const next = { todo: 'prog', lock: 'prog', prog: 'done', done: 'known', known: 'todo' };
  return h('div', { class: 'trow' + (tid === focus ? ' focus' : ''), 'data-id': tid },
    h('button', { class: 'st-btn st-' + ds, title: 'Change status', 'aria-label': `Status of ${n.title}: ${ds}. Change`, onclick: async () => {
      if (ds === 'lock' && !(await confirmBox('Start a locked topic?', 'Its prerequisites are not done yet: ' + n.prereq.filter(p => !isDone(p)).map(p => IDX.nodes[p].title).join(', ') + '. You can still start it.', 'Start anyway'))) return;
      setStatus(tid, next[ds]);
    } }, h('i', {})),
    h('a', { class: 'trow-main', href: '#/topic/' + tid, onclick: e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); openTopic(tid); } }, h('span', {}, n.title, n.official ? '' : h('span', { class: 'tag-app', title: 'Study breakdown made by the app' }, 'app')),
      h('span', { class: 'small muted' }, [n.prereq.length ? 'After: ' + n.prereq.map(p => IDX.nodes[p].title).join(', ') : 'No prerequisites', n.mains ? ' · ' + mainsTopicCount(tid) + ' Mains PYQs' : '', topicSeconds(tid) ? ' · ' + fmt(topicSeconds(tid)) : '', acc.n ? ` · quiz ${pc(acc.pct)}` : ''].join(''))),
    statusChip(ds));
}

// What the exam asks: pick the exam (HCS, UPSC, all) and the paper (update 27).
const PAPER_TABS = [['pre', 'Prelims: GS Paper I'], ['csat', 'Prelims: CSAT (Paper II)'], ['mains', 'All Mains'], ['eng', 'Mains: English'], ['hin', 'Mains: Hindi'], ['gs1', 'Mains: GS I'], ['gs2', 'Mains: GS II'], ['gs3', 'Mains: GS III'], ['gs4', 'Mains: GS IV']];
function weightCard(stage) {
  const card = h('section', { class: 'card' }), NAMES = { HCS: 'HCS papers', UPSC: 'UPSC papers', all: 'All papers' };
  let which = sessionStorage.wtWhich || (stage === 'mains' ? 'all' : 'HCS'), sel = sessionStorage['wtPaper-' + stage] || stage, open = new Set();
  const num = v => h('td', { class: v ? '' : 'muted' }, v || '·'), left = { style: { textAlign: 'left' } };
  const table = (heads, rows, foot, cells) => h('div', { class: 'table-wrap' }, h('table', { class: 't' }, h('thead', {}, h('tr', {}, h('th', left, 'Subject'), heads)),
    h('tbody', {}, rows.flatMap(r => [
      h('tr', {}, h('th', left, h('button', { class: 'link-btn', style: { textAlign: 'left' }, 'aria-expanded': String(open.has(r.id)), onclick: () => { open.has(r.id) ? open.delete(r.id) : open.add(r.id); draw(); } }, (open.has(r.id) ? '▾ ' : '▸ ') + r.title.replace(/^Paper [IVX]+: /, ''))), r.vals.map(num), cells(r, true)),
      ...(open.has(r.id) ? r.topics.map(t => h('tr', {}, h('td', { style: { textAlign: 'left', paddingLeft: '26px' } }, h('a', { href: '#/topic/' + t.id }, IDX.nodes[t.id].title)), t.vals.map(num), cells(t, false))) : [])])),
    h('tfoot', {}, h('tr', {}, h('th', left, 'Total'), foot))));
  const most = rows => { const top = rows.flatMap(r => r.topics).filter(t => t.agg).sort((a, b) => b.agg - a.agg).slice(0, 8); return top.length ? h('div', {}, h('div', { class: 'k' }, 'Most asked topics'), h('div', { class: 'row gap wrap' }, top.map(t => h('a', { class: 'chip', href: '#/topic/' + t.id }, `${IDX.nodes[t.id].title}: ${t.agg}`)))) : null; };
  const none = t => [h('div', { class: 'empty' }, h('p', {}, t))];
  const share = (n, tot) => h('td', {}, tot ? Math.round(n / tot * 100) + '%' : '');

  const prelims = () => {
    const tbl = weightTable(sel, which), nP = tbl.papers.length, marks = r => tbl.papers.reduce((a, p, i) => a + r.vals[i] * (p.mark || 1), 0) / nP;
    if (!nP) return none(sel === 'csat' ? 'No UPSC CSAT paper has been counted yet. Choose HCS papers.' : 'No papers here yet.');
    if (sel === 'csat') open.add('csat-s'); // one subject only, so its topics are the useful part
    return [
      h('p', { class: 'small muted' }, `Counted for you from ${nP} real paper${nP === 1 ? '' : 's'}: you do not need to add or sort anything. Tap a subject to see its topics. ${which === 'HCS' ? 'Your study plan uses this HCS table.' : 'For comparison only: your study plan uses the HCS table.'}`),
      which === 'HCS' && nP < 6 ? h('p', { class: 'small warn-text' }, `Only ${nP} HCS paper${nP === 1 ? '' : 's'} so far, so treat a difference of 1 or 2 questions as chance.`) : null,
      sel === 'csat' ? h('p', { class: 'small muted' }, 'CSAT only has to be passed; its marks do not count for the Prelims rank. A 0 means that topic was not asked in these papers, not that it cannot come.') : null,
      table([tbl.papers.map(p => { const l = (which === 'all' && p.exam ? p.exam + ' ' : '') + String(p.year); return h('th', {}, p.url ? h('a', { href: p.url, target: '_blank', rel: 'noopener', title: p.label }, l) : l); }), ['Total', 'Avg questions', 'Avg marks', 'Share'].map(t => h('th', {}, t))], tbl.rows,
        [tbl.papers.map(p => h('td', {}, Object.values(p.counts).reduce((a, b) => a + (+b || 0), 0))), h('td', {}, tbl.total), h('td', {}, ''), h('td', {}, ''), h('td', {}, '100%')],
        r => [h('td', {}, h('b', {}, r.agg)), h('td', {}, (r.agg / nP).toFixed(1)), h('td', {}, marks(r).toFixed(1)), share(r.agg, tbl.total)]),
      most(tbl.rows),
      h('p', { class: 'small muted' }, 'Questions were sorted into topics by Claude, not by HPSC or UPSC, so a few could sit under another topic. Questions the commission later dropped are counted, because they were asked. The year is the year the paper was held.'),
      tbl.papers.some(p => !p.auto) ? h('div', { class: 'row gap wrap' }, tbl.papers.filter(p => !p.auto).map(p => h('span', { class: 'chip' }, 'Added by you: ' + (p.label || p.year), ' ', h('button', { class: 'link-btn', onclick: () => addPaper(sel, p) }, 'edit'), ' ', h('button', { class: 'link-btn', onclick: async () => { if (await confirmBox('Remove this paper?', p.label || p.year, 'Remove')) change(d => { d.papers = d.papers.filter(x => x.id !== p.id); }); } }, 'remove')))) : null];
  };
  const mains = () => {
    const tbl = mainsWeightTable('mains', sel === 'mains' ? null : sel, which); if (!tbl.total) return none('No past questions here yet.');
    // On "All Mains", first how the questions split between the papers.
    const by = sel === 'mains' ? PAPER_TABS.slice(3).map(([k, l]) => [k, l, tbl.rows.filter(r => r.paper === k).reduce((a, r) => a + r.agg, 0)]) : null;
    return [
      h('p', { class: 'small muted' }, `${tbl.total} past Mains questions, each counted once under its main topic. Tap a subject to see its topics. ` + (which === 'HCS' ? 'The 2026 papers are in today’s pattern. In 2017, 2021, 2022 and 2023 there was one GS paper; its questions are sorted here into GS I to GS IV.' : 'UPSC Mains 2013 to 2026 are from InsightsIAS copies, HCS Mains from HPSC (2026 from copies on Prepp).')),
      which === 'HCS' ? h('p', { class: 'small warn-text' }, 'Only 2026 follows the new pattern, so this is one year of evidence. Read it as a hint.') : null,
      h('p', { class: 'small muted' }, 'These are numbers of questions, not marks: Mains questions carry different marks. Your plan uses the "All papers" counts for Mains.'),
      by ? h('div', { class: 'row gap wrap' }, by.map(([k, l, n]) => h('button', { class: 'chip', onclick: () => pick(k) }, `${l.replace('Mains: ', '')}: ${n}`))) : null,
      table([tbl.years.map(y => h('th', {}, String(y).slice(2).padStart(3, "'"))), ['Total', 'Avg / year', 'Share'].map(t => h('th', {}, t))], tbl.rows,
        [tbl.years.map((y, i) => h('td', {}, tbl.rows.reduce((a, r) => a + r.vals[i], 0))), h('td', {}, tbl.total), h('td', {}, ''), h('td', {}, '100%')],
        r => [h('td', {}, h('b', {}, r.agg)), h('td', {}, (r.agg / tbl.years.length).toFixed(1)), share(r.agg, tbl.total)]),
      most(tbl.rows),
      h('p', { class: 'small muted' }, `Topic tags come from a compiled list, "${MAINS_SRC.title}", and, for HCS Mains 2017, 2021, 2023 and 2026, from Claude. Years with few questions usually mean fewer papers were available, not fewer questions asked.`)];
  };
  const pick = k => { sel = sessionStorage['wtPaper-' + stage] = k; open = new Set(); draw(); };
  const draw = () => {
    const isPre = sel === 'pre' || sel === 'csat';
    card.replaceChildren(...[
      h('div', { class: 'row between wrap' }, h('h2', {}, 'What the exam asks'), isPre ? h('button', { class: 'btn2 sm', onclick: () => addPaper(sel) }, icon('plus', 16), ' Add a paper') : null),
      h('div', { class: 'k' }, 'Exam'), h('div', { class: 'tabs wt-exam' }, Object.entries(NAMES).map(([k, l]) => h('button', { class: which === k ? 'on' : '', 'aria-pressed': String(which === k), onclick: () => { which = sessionStorage.wtWhich = k; draw(); } }, l))),
      h('div', { class: 'k' }, 'Paper'), h('div', { class: 'tabs wt-paper' }, PAPER_TABS.map(([k, l]) => h('button', { class: sel === k ? 'on' : '', 'aria-pressed': String(sel === k), onclick: () => pick(k) }, l))),
      ...(isPre ? prelims() : mains())].filter(Boolean));
  };
  draw();
  return card;
}

function addPaper(stage, existing) {
  const secs = IDX.children[stage];
  const f = {};
  const body = h('div', { class: 'form' },
    h('label', {}, 'Year or session', f.year = h('input', { value: existing?.year || '', placeholder: 'e.g. 2023' })),
    h('label', {}, 'Label (optional)', f.label = h('input', { value: existing?.label || '', placeholder: 'e.g. HCS Prelims 2023, GS paper' })),
    h('label', {}, 'Link to the paper (source)', f.url = h('input', { type: 'url', value: existing?.url || '', placeholder: 'https://hpsc.gov.in/...' })),
    h('div', { class: 'k' }, 'Questions per subject'),
    secs.map(sid => h('label', { class: 'inline' }, IDX.nodes[sid].title, f['c_' + sid] = h('input', { type: 'number', min: 0, inputmode: 'numeric', value: existing?.counts?.[sid] ?? '' }))));
  modal(existing ? 'Edit past paper' : 'Add a past paper', body, [{ label: 'Cancel' }, { label: 'Save', primary: true, on: () => {
    if (!f.year.value.trim()) { toast('Add the year.'); return false; }
    const rec = { id: existing?.id || uid(), stage, year: f.year.value.trim(), label: f.label.value.trim(), url: f.url.value.trim(), counts: Object.fromEntries(secs.map(sid => [sid, +f['c_' + sid].value || 0])) };
    change(d => { d.papers = d.papers.filter(x => x.id !== rec.id); d.papers.push(rec); });
  } }]);
}
