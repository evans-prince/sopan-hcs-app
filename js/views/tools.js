import { TOOLS } from '../data/tools.js';
import { IDX } from '../state.js';
import { h, icon, chip } from '../ui.js';

const BUILTIN = [
  { name: 'Dependency map', what: 'Topological order of the syllabus, drawn by the app', href: '#/graph' },
  { name: 'Topic maps and Gemini mind maps', what: 'On every topic page', href: '#/syllabus' },
  { name: 'Timelines', what: 'Checked dates with sources, plus your own and Gemini\'s', href: '#/timeline' },
  { name: 'Earth lab', what: 'Earth\'s layers, deep time, and a choice of globes', href: '#/earth' },
  { name: 'Map practice', what: 'Leaflet + OpenStreetMap: locate Haryana\'s places', href: '#/maps' },
  { name: 'Flashcards and mnemonics', what: 'Spaced repetition (SM-2), acronym maker', href: '#/revision' },
  { name: 'PDF reader', what: 'PDF.js: read your books, cite pages in notes', href: '#/books' },
];

export function render() {
  const el = h('div', { class: 'page' });
  let q = '', grp = 'all';
  const groups = [...new Set(TOOLS.map(t => t.group))];
  const usedBy = n => IDX.topics.filter(t => (IDX.nodes[t].tools || []).includes(n));
  const draw = () => {
    const list = TOOLS.filter(t => (grp === 'all' || t.group === grp) && (!q || (t.name + ' ' + t.note).toLowerCase().includes(q)));
    el.replaceChildren(
      h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, 'Tool library'), h('h1', {}, 'Every tool, and how the app uses it'),
        h('p', { class: 'muted' }, 'Built into the app: drawn by the app itself. Outside tools come from your checked list (26 Dec 2026) with the same numbers; each shows its link status and cost from that check. Left out: #44 (unsafe), paid #4 #7 #72 #73, #76 (no price shown), #20 (Apple-only, in-app purchases) and the paid AI mind-map apps #80-#85.'))),
      h('section', { class: 'card' }, h('h2', {}, 'Built into the app'), h('div', { class: 'tool-chips' }, BUILTIN.map(b => h('a', { class: 'tool-chip', href: b.href }, h('b', {}, b.name), h('span', { class: 'small muted' }, b.what))))),
      h('div', { class: 'row gap wrap' }, h('select', { 'aria-label': 'Group', onchange: e => { grp = e.target.value; draw(); } }, h('option', { value: 'all' }, 'All groups'), groups.map(g => h('option', { value: g, selected: g === grp }, g))),
        h('input', { type: 'search', placeholder: 'Search tools', value: q, 'aria-label': 'Search tools', oninput: e => { q = e.target.value.toLowerCase(); draw(); el.querySelector('input[type=search]').focus(); } })),
      h('section', { class: 'card' }, h('div', { class: 'table-wrap' }, h('table', { class: 't tools-t' },
        h('thead', {}, h('tr', {}, ['#', 'Tool', 'How the app uses it', 'Status (26 Dec)', 'Cost', 'Linked topics'].map(x => h('th', { style: { textAlign: 'left' } }, x)))),
        h('tbody', {}, list.map(t => h('tr', {},
          h('td', {}, t.n),
          h('td', { style: { textAlign: 'left' } }, h('a', { href: t.url, target: '_blank', rel: 'noopener' }, t.name, ' ', icon('ext', 12)), h('div', { class: 'small muted' }, t.note.slice(0, 140))),
          h('td', { style: { textAlign: 'left' } }, t.mode === 'embed' ? chip('Can embed', 'info') : chip('Deep link'), t.embedNote ? h('div', { class: 'small muted' }, t.embedNote) : null),
          h('td', { style: { textAlign: 'left' } }, chip(t.status, t.status === 'Works' ? 'ok' : t.status === 'Moved' ? 'info' : 'warn'), t.oldUrl ? h('div', { class: 'small muted' }, 'was ' + t.oldUrl.replace('https://', '')) : null),
          h('td', { style: { textAlign: 'left' } }, t.cost),
          h('td', { style: { textAlign: 'left' } }, usedBy(t.n).slice(0, 3).map(x => h('a', { class: 'small', href: '#/topic/' + x, style: { display: 'block' } }, IDX.nodes[x].title))))))))));
  };
  draw();
  return { el, title: 'Tool library', crumb: 'Tool library' };
}
