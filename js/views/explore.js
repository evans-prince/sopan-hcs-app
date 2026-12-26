import { openPreview } from '../preview.js';
// Explore the syllabus like folders (update 5): Paper > Subject > Topic > Sub-topic, browse only.
// Looking here changes nothing and does not count as study time. "Open to study" goes to the topic page.
import { S, IDX, papers, topicsUnder, coverage, st, isDone, displayStatus } from '../state.js';
import { MAINS_SECTIONS } from '../data/mains.js';
import { h, icon, pc } from '../ui.js';

const mainsTopic = id => { for (const s of MAINS_SECTIONS) for (const t of s.topics) if (t.id === id) return t; return null; };
const subsOf = id => (IDX.nodes[id]?.mains && mainsTopic(id)?.subs) || [];
// The smallest pieces: a topic's sub-topics where it has them, otherwise the topic itself.
function units(id) {
  const sd = S.data.subDone || {};
  return topicsUnder(id).flatMap(t => {
    const subs = subsOf(t);
    return subs.length ? subs.map(s => ({ done: isDone(t) || !!sd[s.id], known: st(t) === 'known' })) : [{ done: isDone(t), known: st(t) === 'known' }];
  });
}
function pctOf(id) {
  const n = IDX.nodes[id];
  if (n.kind === 'topic' && !isDone(id) && subsOf(id).length) { const u = units(id); return u.filter(x => x.done).length / u.length; }
  return coverage(topicsUnder(id));
}
// Status of a folder: from the topics inside it.
function statusOf(id) {
  if (IDX.nodes[id].kind === 'topic') { const s = displayStatus(id); return (s === 'todo' || s === 'lock') && pctOf(id) > 0 ? 'prog' : s; }
  const tops = topicsUnder(id), s = tops.map(st);
  if (s.every(x => x === 'known')) return 'known';
  if (s.every(x => x === 'done' || x === 'known')) return 'done';
  return s.some(x => x !== 'todo') ? 'prog' : 'todo';
}
const LABEL = { done: 'Done', known: 'Known already', prog: 'In progress', todo: 'Not started', lock: 'Not started (locked)' };
function miniRing(p) {
  const size = 46, r = 18, c = 2 * Math.PI * r;
  const ns = 'http://www.w3.org/2000/svg', el = document.createElementNS(ns, 'svg');
  el.setAttribute('viewBox', `0 0 ${size} ${size}`); el.setAttribute('width', size); el.setAttribute('height', size); el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<circle cx="23" cy="23" r="${r}" fill="none" stroke="var(--track)" stroke-width="6"/><circle cx="23" cy="23" r="${r}" fill="none" stroke="var(--blue)" stroke-width="6" stroke-linecap="round" stroke-dasharray="${p > 0 ? Math.max(c * p, 2.5) : 0} ${c}" transform="rotate(-90 23 23)"/>`;
  return el;
}
function matches(id, f) {
  if (f === 'all') return true;
  const u = units(id), left = u.filter(x => !x.done).length;
  if (f === 'left') return left > 0;
  if (f === 'covered') return left === 0;
  if (f === 'known') return u.some(x => x.known);
  return true;
}

export function render([id] = []) {
  const el = h('div', { class: 'page explore' });
  const node = id && IDX.nodes[id] ? IDX.nodes[id] : null;
  let filter = sessionStorage.exFilter || 'all';
  let view = localStorage.exView || 'grid';
  const draw = () => {
    const kids = node ? (IDX.children[node.id] || []) : papers().map(p => p.id);
    const crumbsEl = h('nav', { class: 'ex-crumbs small', 'aria-label': 'Where you are' },
      h('a', { href: '#/explore' }, 'All papers'),
      ...(node ? node.path.map(pid => [' › ', pid === node.id ? h('b', {}, IDX.nodes[pid].title) : h('a', { href: '#/explore/' + pid }, IDX.nodes[pid].title)]).flat() : []));
    const up = node ? h('a', { class: 'btn2 sm', href: node.path.length > 1 ? '#/explore/' + node.path[node.path.length - 2] : '#/explore' }, '‹ Back') : null;
    const tools = h('div', { class: 'row gap wrap between' },
      h('div', { class: 'tabs' }, [['all', 'All'], ['left', 'Left'], ['covered', 'Covered'], ['known', 'Known']].map(([k, l]) => h('button', { class: filter === k ? 'on' : '', onclick: () => { filter = sessionStorage.exFilter = k; draw(); } }, l))),
      h('div', { class: 'tabs' }, [['grid', 'Grid'], ['list', 'List']].map(([k, l]) => h('button', { class: view === k ? 'on' : '', 'aria-pressed': view === k, onclick: () => { view = localStorage.exView = k; draw(); } }, l))));
    let body;
    if (node && node.kind === 'topic') {
      // A topic: its sub-topics (Mains) or a summary, plus the one button that leaves browse mode.
      const subs = subsOf(node.id), sd = S.data.subDone || {}, s = statusOf(node.id);
      const shown = subs.filter(x => filter === 'all' || filter === 'known' ? (filter === 'all' || st(node.id) === 'known') : filter === 'left' ? !(isDone(node.id) || sd[x.id]) : (isDone(node.id) || sd[x.id]));
      body = h('div', {},
        h('div', { class: 'card ex-head st-' + s }, h('div', { class: 'row gap' }, miniRing(pctOf(node.id)), h('div', {}, h('b', {}, node.title), h('div', { class: 'small muted' }, `${LABEL[s]} · ${pc(pctOf(node.id))} covered` + (subs.length ? ` · ${subs.filter(x => !(isDone(node.id) || sd[x.id])).length} of ${subs.length} sub-topics left` : '')))),
          h('a', { class: 'btn sm', href: '#/topic/' + node.id }, 'Open to study')),
        subs.length ? h('div', { class: 'ex-' + view }, shown.map(x => { const dn = isDone(node.id) || !!sd[x.id]; return h('div', { class: 'ex-tile leaf st-' + (dn ? (st(node.id) === 'known' ? 'known' : 'done') : 'todo') }, h('div', { class: 'ex-title' }, x.title), x.desc ? h('div', { class: 'small muted ex-desc' }, x.desc) : null, h('div', { class: 'small' }, dn ? (st(node.id) === 'known' ? 'Known already' : 'Covered') : 'Left')); }),
          shown.length ? null : h('p', { class: 'muted' }, 'Nothing here for this filter.'))
          : h('p', { class: 'small muted' }, 'This topic has no sub-topic list. Its status above is the whole picture.'),
        subs.length ? h('p', { class: 'small muted' }, 'Sub-topics are ticked on the topic page. This view only shows them.') : null);
    } else {
      const list = kids.filter(k => matches(k, filter));
      body = h('div', { class: 'ex-' + view }, list.map(k => {
        const n = IDX.nodes[k], s = statusOf(k), u = units(k), left = u.filter(x => !x.done).length;
        const hasSubs = n.kind !== 'topic' || subsOf(k).length;
        const unitWord = n.kind === 'topic' ? (subsOf(k).length ? 'sub-topics' : '') : (u.length > topicsUnder(k).length ? 'sub-topics' : 'topics');
        return h('a', { class: 'ex-tile st-' + s, href: '#/explore/' + k, title: n.title, onclick: n.kind === 'topic' ? e => { e.preventDefault(); openPreview(k); } : null },
          h('div', { class: 'row gap ex-top' }, miniRing(pctOf(k)), h('div', { class: 'ex-pct' }, h('b', {}, pc(pctOf(k))), h('div', { class: 'small muted' }, LABEL[s]))),
          h('div', { class: 'ex-title' }, n.kind !== 'topic' ? icon('tree', 16) : null, ' ', n.title),
          h('div', { class: 'small muted' }, unitWord ? `${left} of ${u.length} ${unitWord} left` : (left ? 'Left' : 'Covered')),
          hasSubs ? null : h('div', { class: 'small muted' }, 'Tap for details'));
      }), list.length ? null : h('p', { class: 'muted' }, 'Nothing here for this filter.'));
    }
    el.replaceChildren(
      h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, 'Syllabus · explore'), h('h1', {}, node ? node.title : 'Explore the syllabus'),
        h('p', { class: 'muted' }, 'Browse every paper, subject, topic and sub-topic like folders to see what is left and what is covered. Looking here changes nothing and is not counted as study time.')),
        h('div', { class: 'row gap' }, up, h('a', { class: 'btn2 sm', href: '#/syllabus' }, 'Syllabus tracker'))),
      crumbsEl, tools, body,
      h('div', { class: 'legend small' }, ['todo', 'prog', 'done', 'known'].map(k => h('span', { class: 'chip ex-leg st-' + k }, LABEL[k]))));
  };
  draw();
  return { el, title: node ? node.title + ' · Explore' : 'Explore the syllabus', crumb: 'Explore', live: true };
}
