// Quick look at a topic before opening it (update 6): from the Syllabus list and Explore.
// Light on purpose: no AI, no network, no study time counted. "Open to study" goes to the full topic page.
// "Go straight to topics" in the panel turns it off for people who prefer one tap.
import { S, IDX, crumbs, st, isDone, displayStatus, topicSeconds, fmt, questionsFor, mainsTopicCount, mainsQs, accuracy, change, coverage } from './state.js';
import { MATERIALS } from './data/materials.js';
import { MAINS_SECTIONS } from './data/mains.js';
import { h, statusChip, modal, pc } from './ui.js';

const mainsTopic = id => { for (const s of MAINS_SECTIONS) for (const t of s.topics) if (t.id === id) return t; return null; };

export async function openTopic(id) {
  const D = await import('./views/drill.js');
  if (D.hasDrill(id) && D.modeOf(id) === 'practice') { location.hash = '#/drill/' + id; return; }
  if (S.data.settings.skipPreview) { location.hash = '#/topic/' + id; return; }
  openPreview(id);
}
export function openPreview(id) {
  const n = IDX.nodes[id]; if (!n) return;
  const mt = n.mains ? mainsTopic(id) : null;
  const sd = S.data.subDone || {};
  const subs = mt?.subs || [];
  const subsDone = subs.filter(s => isDone(id) || sd[s.id]).length;
  const own = MATERIALS[id] || [];
  const mine = (S.data.userMaterials || []).filter(m => m.topicId === id).length;
  const vids = (S.data.videos || []).filter(v => v.topicId === id).length;
  const books = S.data.books.filter(b => b.topicIds?.includes(id)).length;
  const bank = questionsFor(id).length, acc = accuracy(id);
  const pyq = n.mains ? mainsTopicCount(id) : 0, allPyq = n.mains ? mainsQs('mains').length : 0;
  const notes = S.data.notes.filter(x => x.topicIds?.includes(id)).length;
  const fact = (k, v) => h('div', { class: 'pv-fact' }, h('div', { class: 'k' }, k), h('div', {}, v));
  const skip = h('input', { type: 'checkbox', checked: !!S.data.settings.skipPreview, onchange: e => change(d => { d.settings.skipPreview = e.target.checked; }) });
  const body = h('div', { class: 'preview' },
    h('div', { class: 'small muted' }, crumbs(id).slice(0, -1).map(x => x.title).join(' › ')),
    h('div', { class: 'row gap wrap' }, statusChip(displayStatus(id)), n.official ? h('span', { class: 'small muted' }, 'Wording from the syllabus') : h('span', { class: 'small muted' }, 'Study breakdown made by the app')),
    mt?.officialText ? h('blockquote', { class: 'official small' }, mt.officialText.length > 320 ? mt.officialText.slice(0, 320) + '…' : mt.officialText) : null,
    h('div', { class: 'pv-grid' },
      fact('Covered', subs.length ? `${pc(isDone(id) ? 1 : subsDone / subs.length)} · ${subs.length - subsDone} of ${subs.length} sub-topics left` : pc(coverage([id]))),
      fact('Time spent', fmt(topicSeconds(id))),
      fact('Questions', [bank ? `${bank} in your bank` : 'none in your bank yet', acc.n ? ` · ${pc(acc.pct)} right of ${acc.n}` : ''].join('')),
      n.mains ? fact('Mains past questions', pyq ? `${pyq} (${pc(pyq / (allPyq || 1))} of all Mains questions)` : 'none tagged') : null,
      fact('Materials', `${own.length} checked reading · ${mine} yours · ${vids} videos · ${books} books`),
      fact('Notes', notes ? `${notes}` : 'none yet'),
      n.prereq.length ? fact('Needs first', n.prereq.map(p => IDX.nodes[p].title + (isDone(p) ? ' (done)' : '')).join(', ')) : null),
    subs.length ? h('div', { class: 'pv-subs small' }, subs.slice(0, 8).map(s => h('div', {}, (isDone(id) || sd[s.id]) ? '✓ ' : '○ ', s.title)), subs.length > 8 ? h('div', { class: 'muted' }, `and ${subs.length - 8} more`) : null) : null,
    h('label', { class: 'inline small' }, skip, ' Go straight to topics next time (turn back on in Settings)'));
  modal(n.title, body, [
    ...(subs.length ? [{ label: 'See sub-topics', on: () => { location.hash = '#/explore/' + id; } }] : [{ label: 'Close' }]),
    { label: 'Open to study', primary: true, on: () => { location.hash = '#/topic/' + id; } }]);
}
