// Flashcards by subject (update 17): Paper > Subject > Topic, with card counts and how many are due today.
// Every card carries the topic it was made on (topic page, quiz mistakes, mock results, map misses, books),
// so it is filed here by itself. Cards with no topic, or one that no longer exists, sit under "Unfiled".
import { S, IDX, change, today, papers, topicsUnder } from './state.js';
import { h, icon, chip, toast, confirmBox } from './ui.js';

const nc = n => n + (n === 1 ? ' card' : ' cards');
const filed = c => c.topicId && IDX.nodes[c.topicId] ? c.topicId : null;
const isDue = c => (c.due || today()) <= today();
export function cardStats(nodeId) {
  const ts = new Set(topicsUnder(nodeId));
  const cs = S.data.cards.filter(c => ts.has(filed(c)));
  return { n: cs.length, due: cs.filter(isDue).length };
}
function topicOptions(sel) {
  const s = h('select', { 'aria-label': 'File under a topic' }, h('option', { value: '' }, 'File under a topic…'));
  for (const p of papers()) for (const sid of IDX.children[p.id]) {
    const g = h('optgroup', { label: p.title.split(':')[0] + ' · ' + IDX.nodes[sid].title });
    for (const t of topicsUnder(sid)) g.append(h('option', { value: t, selected: t === sel }, IDX.nodes[t].title));
    s.append(g);
  }
  return s;
}
function cardRow(c, redraw, showTopic = true) {
  return h('div', { class: 'list-row' },
    h('div', {}, h('b', {}, c.front), h('div', { class: 'small muted' }, c.back), c.src?.label ? h('div', { class: 'small muted' }, c.src.label) : null),
    showTopic && filed(c) ? h('a', { class: 'small', href: '#/topic/' + c.topicId }, IDX.nodes[c.topicId].title) : null,
    isDue(c) ? chip('Due', 'warn') : h('span', { class: 'small muted' }, 'next ' + c.due),
    h('button', { class: 'link-btn', onclick: async () => { if (await confirmBox('Delete card?', c.front, 'Delete')) { change(d => { d.cards = d.cards.filter(x => x.id !== c.id); }); redraw(); } } }, 'delete'));
}
const reviewBtns = (id, st) => h('span', { class: 'row gap' },
  st.due ? h('a', { class: 'btn sm', href: '#/revision/' + id }, `Review ${st.due} due`) : null,
  st.n ? h('a', { class: 'btn2 sm', href: '#/revision/' + id + '/all' }, 'Practise all') : null);

export function cardBrowser({ q = '', paper = 'all' } = {}) {
  const box = h('div', { class: 'stack' });
  let open = sessionStorage.cardOpen || '';
  const match = c => !q || (c.front + ' ' + c.back).toLowerCase().includes(q);
  const draw = () => {
    const un = S.data.cards.filter(c => !filed(c) && match(c));
    const ps = papers().filter(p => paper === 'all' || p.id === paper);
    const total = S.data.cards.length, due = S.data.cards.filter(isDue).length;
    box.replaceChildren(
      h('div', { class: 'row between wrap' }, h('p', { class: 'small muted' }, `${total} cards, ${due} due today. Each card is filed under the topic it was made on.`), due ? h('a', { class: 'btn sm', href: '#/revision' }, `Review all ${due} due`) : null),
      un.length ? h('section', { class: 'card unfiled' }, h('h3', {}, `Unfiled (${un.length})`), h('p', { class: 'small muted' }, 'These cards have no topic. Pick one to file each card.'),
        h('div', { class: 'list' }, un.map(c => { const s = topicOptions(); s.onchange = () => { if (!s.value) return; change(d => { d.cards.find(x => x.id === c.id).topicId = s.value; }); toast('Filed under ' + IDX.nodes[s.value].title); draw(); }; return h('div', { class: 'list-row' }, h('div', {}, h('b', {}, c.front), h('div', { class: 'small muted' }, c.back)), s); }))) : null,
      ...ps.map(p => {
        const pst = cardStats(p.id);
        return h('details', { class: 'card-tree', open: paper !== 'all' || pst.n > 0 }, h('summary', {}, h('b', {}, p.title), h('span', { class: 'small muted' }, ` · ${nc(pst.n)} · ${pst.due} due`)),
          h('div', { class: 'list' }, IDX.children[p.id].map(sid => {
            const sst = cardStats(sid), isOpen = open === sid;
            return h('div', { class: 'subj' },
              h('div', { class: 'list-row' }, h('button', { class: 'link-btn subj-name', 'aria-expanded': isOpen, onclick: () => { open = sessionStorage.cardOpen = isOpen ? '' : sid; draw(); } }, icon(isOpen ? 'down' : 'chev', 14), ' ', IDX.nodes[sid].title),
                h('span', { class: 'small muted' }, nc(sst.n)), sst.due ? chip(sst.due + ' due', 'warn') : h('span', {}), reviewBtns(sid, sst)),
              isOpen ? h('div', { class: 'subj-topics' }, topicsUnder(sid).map(t => {
                const cs = S.data.cards.filter(c => filed(c) === t && match(c)); if (!cs.length) return null;
                const tst = cardStats(t);
                return h('details', { class: 'topic-cards' }, h('summary', {}, IDX.nodes[t].title, h('span', { class: 'small muted' }, ` · ${nc(tst.n)}${tst.due ? ' · ' + tst.due + ' due' : ''}`)),
                  h('div', { class: 'row gap wrap' }, reviewBtns(t, tst), h('a', { class: 'small', href: '#/topic/' + t }, 'Open topic')), h('div', { class: 'list' }, cs.map(c => cardRow(c, draw, false))));
              }).filter(Boolean).concat(sst.n ? [] : [h('p', { class: 'small muted' }, 'No cards in this subject yet. Make them on its topic pages.')])) : null);
          })));
      }),
      !total ? h('p', { class: 'muted' }, 'No flashcards yet. Make them on any topic page, from quiz mistakes and mock results, or from Maps.') : null);
  };
  draw();
  return box;
}
