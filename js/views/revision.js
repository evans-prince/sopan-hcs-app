import { S, cardsDue, change, today, addDays, IDX, topicReviewsDue, markTopicReviewed } from '../state.js';
import { review, nextLabel } from '../srs.js';
import { h, icon, md, chip, toast } from '../ui.js';

export function render() {
  const el = h('div', { class: 'page' });
  let queue = cardsDue().map(c => c.id), flipped = false, doneN = 0;
  const draw = () => {
    const due = topicReviewsDue();
    const days = [...Array(14)].map((_, i) => addDays(today(), i));
    const perDay = days.map(d => ({ d, cards: S.data.cards.filter(c => (c.due || today()) === d || (d === today() && (c.due || today()) < today())).length, topics: due.filter(r => r.due === d || (d === today() && r.due < today())).length }));
    const card = S.data.cards.find(c => c.id === queue[0]);
    el.replaceChildren(
      h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, 'Revision planner'), h('h1', {}, queue.length ? `${queue.length} card${queue.length > 1 ? 's' : ''} to revise now` : 'All caught up'),
        h('p', { class: 'muted' }, 'Flashcards come back on a spaced-repetition schedule (SM-2, the method Anki started with). Finished topics come back for review after 1, 3, 7, 21 and 60 days.'))),
      h('div', { class: 'grid-2' },
        h('section', { class: 'card' }, card ? [
          h('div', { class: 'row between small muted' }, h('a', { href: '#/topic/' + card.topicId }, IDX.nodes[card.topicId]?.title || ''), h('span', {}, card.src?.label || '')),
          h('div', { class: 'flash' + (flipped ? ' flipped' : ''), tabindex: 0, role: 'button', 'aria-label': flipped ? 'Answer shown' : 'Show answer', onclick: () => { flipped = true; draw(); } },
            h('div', { class: 'flash-q md', html: md(card.front) }), flipped ? h('div', { class: 'flash-a md', html: md(card.back) }) : h('div', { class: 'small muted' }, 'Think of the answer, then tap to check.')),
          flipped ? h('div', { class: 'grades' }, [['Forgot', 0], ['Hard', 1], ['Good', 2], ['Easy', 3]].map(([l, g]) => h('button', { class: g === 2 ? 'btn' : 'btn2', onclick: () => {
            change(d => { const i = d.cards.findIndex(c => c.id === card.id); d.cards[i] = review(d.cards[i], g); });
            queue.shift(); if (g === 0) queue.push(card.id); flipped = false; doneN++; draw();
          } }, l, h('small', {}, nextLabel(card, g))))) : h('button', { class: 'btn', onclick: () => { flipped = true; draw(); } }, 'Show answer'),
        ] : [h('p', {}, doneN ? `Done: ${doneN} reviews this session.` : 'No flashcards are due.'), h('p', { class: 'small muted' }, 'Make cards on any topic page (by hand or with Gemini), or from a book page.'), h('a', { class: 'btn2 sm', href: '#/notes/cards' }, 'All flashcards')]),
        h('section', { class: 'card' }, h('h2', {}, 'Topics to review'),
          due.length ? h('div', { class: 'list' }, due.slice(0, 12).map(r => h('div', { class: 'list-row' }, h('a', { href: '#/topic/' + r.id }, IDX.nodes[r.id].title), chip(r.overdue ? 'Due now' : r.due, r.overdue ? 'warn' : ''), h('span', { class: 'small muted' }, 'review ' + r.step + ' of 5'),
            r.overdue ? h('button', { class: 'btn2 sm', onclick: () => { markTopicReviewed(r.id); toast('Marked reviewed.'); draw(); } }, 'Reviewed') : null))) : h('p', { class: 'muted' }, 'Mark topics done in the syllabus and they show up here for review.'))),
      h('section', { class: 'card' }, h('h2', {}, 'Next 14 days'), h('div', { class: 'cal' }, perDay.map(p => h('div', { class: 'cal-day' + (p.d === today() ? ' today' : '') },
        h('small', {}, new Date(p.d + 'T12:00').toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' })), h('b', {}, p.cards), h('small', {}, 'cards'), p.topics ? h('small', { class: 'tp' }, p.topics + ' topic' + (p.topics > 1 ? 's' : '')) : null)))));
  };
  draw();
  const key = e => { if (e.target.matches('input,textarea')) return; if (e.key === ' ' && !flipped) { e.preventDefault(); flipped = true; draw(); } else if (flipped && '1234'.includes(e.key)) el.querySelectorAll('.grades button')[+e.key - 1]?.click(); };
  document.addEventListener('keydown', key);
  return { el, title: 'Revision', crumb: 'Revision', ctx: 'revision', cleanup: () => document.removeEventListener('keydown', key) };
}
