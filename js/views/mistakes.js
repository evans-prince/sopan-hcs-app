import { S, IDX, change, papers, topicsUnder } from '../state.js';
import { h, icon, chip, toast, confirmBox, qExtra } from '../ui.js';
import { SOURCES, needed } from '../mistakes.js';
import { levelChip } from '../levels.js';
import { aiExplain, noWhy, batchCard } from '../aiexplain.js';

// Mistake notebook (update 18): filter by subject, topic and source; retry until right N times in a row; note why.
export function render([tab]) {
  const el = h('div', { class: 'page' });
  let mode = tab === 'fixed' ? 'fixed' : tab === 'retry' ? 'retry' : 'open', sec = sessionStorage.mkSec || '', src = sessionStorage.mkSrc || '', topic = '';
  const all = () => S.data.mistakes || [];
  const filtered = () => all().filter(m => (mode === 'fixed' ? m.fixed : !m.fixed) && (!src || m.source === src) && (!topic || m.topicId === topic) && (!sec || (m.topicId && IDX.nodes[m.topicId]?.path?.[1] === sec) || (sec === 'none' && !IDX.nodes[m.topicId])));
  const body = h('div', { class: 'stack' });
  let queue = [], cur = null, shown = false;
  function filters() {
    const secs = papers().flatMap(p => IDX.children[p.id]);
    return h('div', { class: 'row gap wrap' },
      h('select', { 'aria-label': 'Subject', onchange: e => { sec = sessionStorage.mkSec = e.target.value; topic = ''; draw(); } }, h('option', { value: '' }, 'All subjects'), secs.map(s => h('option', { value: s, selected: sec === s }, IDX.nodes[s].title)), h('option', { value: 'none', selected: sec === 'none' }, 'No topic')),
      sec && sec !== 'none' ? h('select', { 'aria-label': 'Topic', onchange: e => { topic = e.target.value; draw(); } }, h('option', { value: '' }, 'All topics'), topicsUnder(sec).map(t => h('option', { value: t, selected: topic === t }, IDX.nodes[t].title))) : null,
      h('select', { 'aria-label': 'Where from', onchange: e => { src = sessionStorage.mkSrc = e.target.value; draw(); } }, h('option', { value: '' }, 'From anywhere'), Object.entries(SOURCES).map(([k, v]) => h('option', { value: k, selected: src === k }, v))),
      h('label', { class: 'inline small' }, 'Fixed after ', h('select', { onchange: e => { change(d => { d.settings.mistakeRetries = +e.target.value; }); draw(); } }, [1, 2, 3, 4].map(n => h('option', { value: n, selected: needed() === n }, n))), ' right in a row'));
  }
  function row(m) {
    const why = h('textarea', { rows: 2, placeholder: 'Why did I get it wrong? (concept, careless, misread, guessed)', value: m.why || '', onchange: e => change(d => { d.mistakes.find(x => x.id === m.id).why = e.target.value; }) });
    return h('article', { class: 'mk' },
      h('div', { class: 'row gap wrap small' }, chip(SOURCES[m.source] || m.source, 'info'), levelChip(m.level), m.topicId && IDX.nodes[m.topicId] ? h('a', { href: '#/topic/' + m.topicId }, IDX.nodes[m.topicId].title) : h('span', { class: 'muted' }, 'no topic'), h('span', { class: 'muted' }, new Date(m.at).toLocaleDateString() + (m.times > 1 ? ` · wrong ${m.times} times` : '')), m.fixed ? chip('Fixed', 'ok') : h('span', { class: 'muted' }, `right ${m.right || 0} of ${needed()} in a row`)),
      h('b', { class: 'pre' }, m.q), qExtra(m), m.note ? h('div', { class: 'small warn-text' }, m.note) : null,
      m.answerText ? h('div', { class: 'small' }, 'Answer: ', h('b', {}, m.answerText), m.given != null && m.given !== '' ? h('span', { class: 'warn-text' }, ` · you chose: ${m.options && Number.isInteger(m.given) ? m.options[m.given] : m.given}`) : null) : null,
      m.explain ? h('div', { class: 'small muted' }, m.explain) : null, aiExplain(m, m.given),
      why,
      h('div', { class: 'row gap' }, m.fixed ? h('button', { class: 'link-btn small', onclick: () => change(d => { const x = d.mistakes.find(y => y.id === m.id); x.fixed = false; x.right = 0; }) }, 'Move back to open') : null,
        h('button', { class: 'link-btn small', onclick: async () => { if (await confirmBox('Remove this mistake?', m.q.slice(0, 120), 'Remove')) { change(d => { d.mistakes = d.mistakes.filter(x => x.id !== m.id); }); draw(); } } }, 'Remove')));
  }
  function retry() {
    if (!cur) { cur = queue.shift(); shown = false; }
    if (!cur) { body.replaceChildren(h('p', {}, 'Retry round finished.'), h('button', { class: 'btn', onclick: () => { mode = 'open'; draw(); } }, 'Back to the notebook')); return; }
    const m = cur, mark = ok => {
      change(d => { const x = d.mistakes.find(y => y.id === m.id); if (!x) return; x.right = ok ? (x.right || 0) + 1 : 0; if (!ok) x.times = (x.times || 1) + 1; if (x.right >= needed()) { x.fixed = true; x.fixedAt = Date.now(); } });
      const x = all().find(y => y.id === m.id); if (x?.fixed) toast('Fixed: you got it right ' + needed() + ' times in a row.');
      setTimeout(() => { cur = null; retry(); }, ok ? 500 : 0);
    };
    let picked = null;
    body.replaceChildren(h('div', { class: 'k' }, `${queue.length + 1} left in this round`), h('section', { class: 'card' },
      h('div', { class: 'small' }, chip(SOURCES[m.source] || m.source, 'info'), ' ', m.topicId && IDX.nodes[m.topicId] ? IDX.nodes[m.topicId].title : ''),
      h('h3', { class: 'pre' }, m.q), qExtra(m),
      m.options && m.answer != null ? h('div', { class: 'opt-list' }, m.options.map((o, k) => h('button', { class: 'opt', onclick: e => { if (picked != null) return; picked = k; const ok = k === m.answer; e.currentTarget.classList.add(ok ? 'right' : 'wrong'); [...e.currentTarget.parentNode.children][m.answer].classList.add('right'); body.querySelector('.after').replaceChildren(h('p', { class: ok ? 'good-text' : 'warn-text' }, (ok ? 'Right. ' : 'Not yet. ') + (m.explain || noWhy)), aiExplain(m, k), h('button', { class: 'btn', onclick: () => mark(ok) }, 'Next')); } }, o)))
        : h('div', {}, shown ? h('p', {}, 'Answer: ', h('b', {}, m.answerText || '(see the source)'), m.explain ? h('div', { class: 'small muted' }, m.explain) : null, aiExplain(m)) : h('button', { class: 'btn2', onclick: () => { shown = true; retry(); } }, 'Show the answer'),
          shown ? h('div', { class: 'row gap' }, h('button', { class: 'btn', onclick: () => mark(true) }, 'I had it right'), h('button', { class: 'btn2', onclick: () => mark(false) }, 'Not yet')) : null),
      m.why ? h('p', { class: 'small muted' }, 'Your note: ' + m.why) : null,
      h('div', { class: 'after' })),
      h('button', { class: 'link-btn small', onclick: () => { mode = 'open'; draw(); } }, 'Stop'));
  }
  function draw() {
    const open = all().filter(m => !m.fixed).length, fixed = all().filter(m => m.fixed).length;
    el.replaceChildren(
      h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, 'Mistake notebook'), h('h1', {}, open ? `${open} mistake${open === 1 ? '' : 's'} to fix` : 'No open mistakes'),
        h('p', { class: 'muted' }, 'Every wrong answer from quizzes, AI quizzes, mocks, past papers, CSAT drills, maps and flashcards lands here. Retry them until you get each one right a few times in a row.'))),
      h('div', { class: 'tabs' }, [['open', `Open (${open})`], ['fixed', `Fixed (${fixed})`]].map(([k, l]) => h('button', { class: mode === k ? 'on' : '', onclick: () => { mode = k; draw(); } }, l))),
      mode !== 'retry' ? filters() : null, body);
    if (mode === 'retry') { retry(); return; }
    const list = filtered();
    body.replaceChildren(
      mode === 'open' && list.length ? h('button', { class: 'btn', onclick: () => { queue = list.slice(0, 20).sort(() => Math.random() - .5); cur = null; mode = 'retry'; draw(); } }, icon('repeat', 16), ` Retry ${Math.min(20, list.length)} now`) : null,
      ...list.slice(0, 200).map(row),
      mode === 'open' && open ? batchCard(() => { if (mode === 'open' && el.isConnected) draw(); }) : null,
      !list.length ? h('p', { class: 'muted' }, mode === 'fixed' ? 'Nothing fixed yet.' : 'Nothing here. Wrong answers will show up as you practise.') : null);
  }
  draw();
  return { el, title: 'Mistake notebook', crumb: 'Mistakes', ctx: 'revision:mistakes' };
}
