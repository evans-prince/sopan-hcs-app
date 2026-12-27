// Monthly current affairs (update 27): the shipped facts of js/data/current.js, by month on News and by topic on topic pages.
import { S, IDX, change, save, uid, today } from '../state.js';
import { h, icon, chip, toast } from '../ui.js';
import { CUR, CUR_NEWS, CUR_ASOF } from '../data/current.js';
import { askPanel } from './news.js';

const M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const day = d => `${+d.slice(8)} ${M[d.slice(5, 7) - 1].slice(0, 3)} ${d.slice(0, 4)}`, monthName = m => `${M[m.slice(5) - 1]} ${m.slice(0, 4)}`;
export const curItems = CUR.map(([s, date, topicIds, title, fact]) => ({
  id: `cur-${s}-${topicIds[0].slice(4)}`, date, topicIds, title, fact, official: typeof s === 'number',
  by: typeof s === 'number' ? 'PIB release ' + s : CUR_NEWS[s][0], url: typeof s === 'number' ? `https://www.pib.gov.in/PressReleasePage.aspx?PRID=${s}` : CUR_NEWS[s][1],
}));
const TABS = [['', 'All'], ['cur-nat', 'India'], ['cur-int', 'World'], ['cur-har', 'Haryana'], ['cur-sch', 'Schemes']];
const front = it => `Current affairs, ${day(it.date)}: ${it.title}. What do you remember?`;
let open = null;

// Asking the AI, or pressing Save, keeps the story in Saved news, so the answer is not lost.
const keep = it => { if (S.data.news.some(n => n.id === it.id)) return false; S.data.news.unshift({ id: it.id, title: it.title, url: it.url, date: it.date, note: it.fact, text: it.fact, topicIds: it.topicIds.filter(t => IDX.nodes[t]) }); save(); return true; };

function row(it, here, again) {
  const saved = S.data.news.some(n => n.id === it.id), card = S.data.cards.some(c => c.front === front(it));
  const ask = h('div', {}); const fill = () => { if (!ask.firstChild) ask.append(askPanel(() => { keep(it); return S.data.news.find(n => n.id === it.id); }, { id: it.id })); };
  if (open === it.id) fill();
  return h('div', { class: 'cur-row' },
    h('div', { class: 'cur-head' }, h('b', {}, it.title), chip(day(it.date))),
    h('p', {}, it.fact),
    h('div', { class: 'small muted' }, 'Source: ', h('a', { href: it.url, target: '_blank', rel: 'noopener' }, it.by), it.official ? '' : ' (news agency; no government page could be opened)', ', as of ' + day(it.date)),
    h('div', { class: 'row gap wrap' }, it.topicIds.filter(t => t !== here && IDX.nodes[t]).map(t => h('a', { class: 'chip info', href: '#/topic/' + t }, IDX.nodes[t].title)),
      card ? h('span', { class: 'small muted' }, 'Flashcard made') : h('button', { class: 'link-btn', onclick: () => { change(d => d.cards.push({ id: uid(), topicId: it.topicIds[0], front: front(it), back: it.fact, src: { label: it.by + ', ' + day(it.date), url: it.url }, due: today() })); toast('Flashcard made, due today.'); again(); } }, 'Make a flashcard'),
      saved ? h('span', { class: 'small muted' }, 'In Saved news') : h('button', { class: 'link-btn', onclick: () => { keep(it); change(() => {}); toast('Kept in Saved news.'); again(); } }, 'Save')),
    h('details', { class: 'news-ask cur-ask', open: open === it.id, ontoggle: e => { if (e.target.open) { open = it.id; fill(); } else if (open === it.id) open = null; } }, h('summary', {}, icon('spark', 14), ' Ask the AI about this'), ask));
}

export function curMonths(again) {
  const months = [...new Set(CUR.map(c => c[1].slice(0, 7)))].sort().reverse(), box = h('section', { class: 'card cur' });
  let m = months.includes(sessionStorage.curM) ? sessionStorage.curM : months[0], t = sessionStorage.curT || '';
  const late = today().slice(0, 7) > CUR_ASOF.slice(0, 7);
  const draw = () => {
    const list = curItems.filter(i => i.date.startsWith(m) && (!t || i.topicIds.includes(t))).sort((a, b) => b.date.localeCompare(a.date));
    box.replaceChildren(...[h('h2', {}, 'What happened, month by month'),
      h('p', { class: 'small muted' }, `Short facts from government releases, written by Claude, up to ${day(CUR_ASOF)}. The date is the day of the release. A selection, not everything.`),
      late ? h('p', { class: 'small warn-text' }, `Nothing here is newer than ${day(CUR_ASOF)}. Use the sources below for later news, or ask Claude for the new month.`) : null,
      h('div', { class: 'tabs' }, months.map(x => h('button', { class: x === m ? 'on' : '', 'aria-pressed': String(x === m), onclick: () => { m = sessionStorage.curM = x; draw(); } }, monthName(x)))),
      h('div', { class: 'tabs cur-kind' }, TABS.map(([k, l]) => h('button', { class: k === t ? 'on' : '', 'aria-pressed': String(k === t), onclick: () => { t = sessionStorage.curT = k; draw(); } }, l))),
      ...(list.length ? list.map(i => row(i, t, again)) : [h('p', { class: 'muted' }, 'Nothing for this choice in ' + monthName(m) + '.')])].filter(Boolean));
  };
  draw(); return box;
}

export function curTopic(id) {
  const list = curItems.filter(i => i.topicIds.includes(id)).sort((a, b) => b.date.localeCompare(a.date)); if (!list.length) return null;
  const n = 5, box = h('section', { class: 'card cur' }); let more = list.slice(n).some(i => i.id === open);
  const draw = () => box.replaceChildren(...[h('div', { class: 'row between wrap' }, h('h2', {}, 'In the news'), h('a', { class: 'small', href: '#/news' }, 'All months')),
    h('p', { class: 'small muted' }, `Recent facts for this topic from government releases, up to ${day(CUR_ASOF)}.`), ...list.slice(0, n).map(i => row(i, id, draw)),
    list.length > n ? h('details', { class: 'sec', open: more, ontoggle: e => { more = e.target.open; } }, h('summary', {}, h('span', { class: 'sec-title' }, `${list.length - n} more`)), list.slice(n).map(i => row(i, id, draw))) : null].filter(Boolean));
  draw(); return box;
}
