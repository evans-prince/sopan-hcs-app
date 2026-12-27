// Official notices (update 28): HPSC and Haryana Gazette documents for HCS, as links to the real files.
import { S, change, uid } from '../state.js';
import { h, icon, chip, toast } from '../ui.js';
import { OFFICIAL, OFF_ASOF, MAINS_RULES, PRE_RULES } from '../data/official.js';
import { openReader } from '../reader.js';
export function render() {
  const row = ([t, date, url, what, size]) => h('div', { class: 'cur-row' }, h('div', { class: 'cur-head' }, h('a', { href: url, target: '_blank', rel: 'noopener' }, h('b', {}, t)), date ? chip(date) : null),
    h('div', { class: 'small muted' }, [what, size === 'page' ? '' : size, new URL(url).hostname].filter(Boolean).join(' · ')),
    size === 'page' ? null : h('div', { class: 'row gap wrap' }, h('button', { class: 'link-btn', onclick: () => openReader(url, { title: t }) }, 'Open in the app'), h('button', { class: 'link-btn', onclick: () => { if (S.data.books.some(b => b.url === url)) { toast('Already in your books.'); return; } change(d => d.books.unshift({ id: uid(), kind: 'link', title: t, url, topicIds: [], chapters: {}, added: Date.now() })); toast('Link kept in Books.'); } }, 'Keep in Books')));
  const el = h('div', { class: 'page' }, h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, 'Official'), h('h1', {}, 'HCS notices from the government'),
    h('p', { class: 'muted' }, `Links to the real files on HPSC’s and the Haryana government’s sites, as found on ${OFF_ASOF}. If a link and this app disagree, the official file is right.`), h('p', { class: 'small warn-text' }, 'This list does not update by itself. Check the HPSC pages at the bottom for anything newer.'))),
    h('div', { class: 'grid-2' }, OFFICIAL.map(([g, rows]) => h('section', { class: 'card cur' }, h('h2', {}, g), rows.map(row))),
      h('section', { class: 'card' }, h('h2', {}, 'Prelims rules in short'), h('ul', { class: 'src-list' }, PRE_RULES.map(t => h('li', {}, t))), h('p', { class: 'small muted' }, 'From Advertisement No. 22 of 2026, page 12, as of 30 January 2026. The next advertisement may change them.')),
      h('section', { class: 'card' }, h('h2', {}, 'Mains rules in short'), h('ul', { class: 'src-list' }, MAINS_RULES.map(t => h('li', {}, t))), h('p', { class: 'small muted' }, 'From the scheme of 29 December 2025, pages 3 and 4.'))));
  return { el, title: 'Official notices', crumb: 'Official notices', ctx: 'tool:hpsc:official' };
}
