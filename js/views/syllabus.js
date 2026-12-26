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
        h('p', { class: 'muted' }, 'Paper › subject › topic. Tap a topic to study it; tap its status to change it (Not started, In progress, Done, Known already). Each subject heading names where its wording comes from.'), h('div', { class: 'row gap wrap' }, h('a', { class: 'btn2 sm', href: '#/explore' }, icon('folder', 16), ' Explore as folders'), h('button', { class: 'btn2 sm', onclick: () => knownPicker() }, 'Mark topics I already know')))),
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

function mainsWeightCard() {
  let mode = sessionStorage.mwMode || 'mains', paper = sessionStorage.mwPaper || '';
  const card = h('section', { class: 'card' });
  const draw = () => {
    sessionStorage.mwMode = mode; sessionStorage.mwPaper = paper;
    const tbl = mainsWeightTable(mode, paper || null);
    card.replaceChildren(h('div', { class: 'row between wrap' }, h('h2', {}, 'Mains weightage from past questions'),
      h('div', { class: 'row gap wrap' }, h('select', { 'aria-label': 'Paper', onchange: e => { paper = e.target.value; draw(); } }, [['', 'All papers'], ['eng', 'English'], ['hin', 'Hindi'], ['gs1', 'GS I'], ['gs2', 'GS II'], ['gs3', 'GS III'], ['gs4', 'GS IV']].map(([v, l]) => h('option', { value: v, selected: paper === v }, l))),
        h('select', { 'aria-label': 'Which questions', onchange: e => { mode = e.target.value; draw(); } }, h('option', { value: 'mains', selected: mode === 'mains' }, 'Mains questions only'), h('option', { value: 'all', selected: mode === 'all' }, 'All questions in the file (with Prelims)')))),
      h('p', { class: 'small muted' }, `Real counts from your file "${MAINS_SRC.title}": each question counted once, under its main sub-topic. Aggregate adds all years; average is per year that appears in the data. Mostly UPSC Mains GS papers (2013-2026, InsightsIAS reproductions) plus HCS Mains 2022 GS and 2023 English, so it shows what this syllabus gets asked, not HPSC's own pattern alone.`),
      h('div', { class: 'table-wrap' }, h('table', { class: 't' },
        h('thead', {}, h('tr', {}, h('th', { style: { textAlign: 'left' } }, 'Subject'), tbl.years.map(y => h('th', {}, String(y).slice(2).padStart(3, "'"))), h('th', {}, 'Aggregate'), h('th', {}, 'Avg / year'), h('th', {}, 'Share'))),
        h('tbody', {}, tbl.rows.filter(r => r.agg || !paper).map(r => h('tr', {}, h('th', { style: { textAlign: 'left' } }, h('a', { href: '#/syllabus/' + r.id }, r.title.replace(/^Paper [IVX]+: /, ''))), r.vals.map(v => h('td', { class: v ? '' : 'muted' }, v || '·')), h('td', {}, r.agg), h('td', {}, r.avg.toFixed(1)), h('td', {}, pc(r.share))))),
        h('tfoot', {}, h('tr', {}, h('th', { style: { textAlign: 'left' } }, 'Total'), tbl.years.map((y, i) => h('td', {}, tbl.rows.reduce((a, r) => a + r.vals[i], 0))), h('td', {}, tbl.total), h('td', {}, ''), h('td', {}, '100%'))))),
      h('p', { class: 'small muted' }, 'The plan ranks Mains topics by these counts. Years with few questions usually mean fewer papers were available, not fewer questions asked.'));
  };
  draw();
  return card;
}

function weightCard(stage) {
  if (stage === 'mains') return mainsWeightCard();
  const tbl = weightTable(stage);
  const card = h('section', { class: 'card' },
    h('div', { class: 'row between wrap' }, h('h2', {}, 'Weightage from past papers'), h('div', { class: 'row gap' },
      h('button', { class: 'btn2 sm', onclick: () => addPaper(stage) }, icon('plus', 16), ' Add a past paper'))),
    h('p', { class: 'small muted' }, 'Questions per subject in each paper. Aggregate adds all years; average is per paper; share is aggregate over all questions. The plan uses the share to rank topics. Each paper links to its source.'));
  if (!tbl.papers.length) {
    card.append(h('div', { class: 'empty' }, h('p', {}, 'No past papers yet, so every subject counts the same in the plan.'),
      h('p', { class: 'small muted' }, 'To fill this table you need the HPSC question papers (hpsc.gov.in publishes them with answer keys). Count the questions per subject in each paper and add them here, with the link to the paper.')));
    return card;
  }
  card.append(h('div', { class: 'table-wrap' }, h('table', { class: 't' },
    h('thead', {}, h('tr', {}, h('th', { style: { textAlign: 'left' } }, 'Subject'), tbl.papers.map(p => h('th', {}, p.url ? h('a', { href: p.url, target: '_blank', rel: 'noopener' }, p.year) : p.year, p.demo ? h('div', { class: 'tag-demo' }, 'demo') : '')), h('th', {}, 'Aggregate'), h('th', {}, 'Average'), h('th', {}, 'Share'))),
    h('tbody', {}, tbl.rows.map(r => h('tr', {}, h('th', { style: { textAlign: 'left' } }, h('a', { href: '#/syllabus/' + r.id }, r.title)), r.vals.map(v => h('td', {}, v)), h('td', {}, r.agg), h('td', {}, r.avg.toFixed(1)), h('td', {}, pc(r.share))))),
    h('tfoot', {}, h('tr', {}, h('th', { style: { textAlign: 'left' } }, 'Total'), tbl.papers.map(p => h('td', {}, Object.values(p.counts).reduce((a, b) => a + (+b || 0), 0))), h('td', {}, tbl.total), h('td', {}, ''), h('td', {}, '100%'))))));
  card.append(h('div', { class: 'row gap wrap' }, tbl.papers.map(p => h('span', { class: 'chip' }, p.label || p.year, ' ', h('button', { class: 'link-btn', onclick: () => addPaper(stage, p) }, 'edit'), ' ', h('button', { class: 'link-btn', onclick: async () => { if (await confirmBox('Remove this paper?', p.label || p.year, 'Remove')) change(d => { d.papers = d.papers.filter(x => x.id !== p.id); }); } }, 'remove')))));
  if (tbl.papers.some(p => p.demo)) card.append(h('p', { class: 'warn-text small' }, 'Columns marked demo are made-up numbers, not real HPSC data. Remove them once you add real papers.'));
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
