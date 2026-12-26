import { S, IDX, node, crumbs, st, displayStatus, setStatus, sourcesFor, unlocks, change, uid, topicSeconds, fmt, accuracy, questionsFor, topicReviewsDue, markTopicReviewed, wouldCycle, rebuildIndex, emit, save, today } from '../state.js';
import { TOOLS } from '../data/tools.js';
import { TIMELINES } from '../data/content.js';
import { h, icon, chip, statusChip, md, toast, modal, mindMap, timeline, srcLink, esc } from '../ui.js';
import * as G from '../gemini.js';

export function render([id]) {
  const n = node(id);
  if (!n || n.kind !== 'topic') return { el: h('div', { class: 'card' }, h('h2', {}, 'Topic not found'), h('a', { href: '#/syllabus' }, 'Back to the syllabus')) };
  const el = h('div', { class: 'page topic' });
  const draw = () => el.replaceChildren(...build(id));
  draw();
  const unsub = () => S.listeners.delete(onChange);
  const onChange = () => { if (!el.contains(document.activeElement) || !document.activeElement.matches('input,textarea,select')) { const y = window.scrollY; draw(); window.scrollTo(0, y); } };
  S.listeners.add(onChange);
  return { el, title: n.title, topic: id, ctx: 'topic:' + id, cleanup: unsub };
}

function build(id) {
  const n = node(id);
  const ds = displayStatus(id);
  const acc = accuracy(id);
  const qs = questionsFor(id);
  const notes = S.data.notes.filter(x => x.topicIds?.includes(id));
  const cards = S.data.cards.filter(c => c.topicId === id);
  const mnems = S.data.mnemonics.filter(m => m.topicId === id);
  const books = S.data.books.filter(b => b.topicIds?.includes(id));
  const tools = (n.tools || []).map(k => TOOLS.find(t => t.n === k)).filter(Boolean);
  const review = topicReviewsDue().find(r => r.id === id);
  const justDone = st(id) === 'done' && !S.data.attempts.some(a => a.topicId === id && a.at > (S.data.status[id]?.doneAt || 0));

  const statusBtns = h('div', { class: 'seg', role: 'group', 'aria-label': 'Status' }, [['todo', 'Not started'], ['prog', 'In progress'], ['done', 'Done']].map(([k, l]) =>
    h('button', { class: st(id) === k ? 'on' : '', onclick: () => { setStatus(id, k); if (k === 'done') toast(qs.length ? 'Marked done. Take the quiz now while it is fresh.' : 'Marked done. Make a few flashcards or questions to test yourself.', 3500); } }, l)));

  const head = h('div', { class: 'page-head' },
    h('div', {}, h('div', { class: 'k' }, crumbs(id).slice(0, -1).map(x => x.title).join(' › ')),
      h('h1', {}, n.title, ' ', statusChip(ds)),
      h('div', { class: 'row gap wrap small muted' }, n.official ? chip('Wording from the syllabus', 'ok') : chip('Study breakdown made by the app', ''), `Time here: ${fmt(topicSeconds(id, [today()]))} today, ${fmt(topicSeconds(id))} in all`, acc.n ? ` · Quiz: ${Math.round(acc.pct * 100)}% of ${acc.n}` : ' · Not quizzed yet')),
    statusBtns);

  const nudges = [];
  if (ds === 'lock') nudges.push(h('div', { class: 'prompt' }, icon('graph'), h('span', {}, 'Locked until you finish: ', n.prereq.filter(p => st(p) !== 'done').map((p, i) => [i ? ', ' : '', h('a', { href: '#/topic/' + p }, IDX.nodes[p].title)])), h('span', {}, ' You can still study it.')));
  if (justDone && qs.length) nudges.push(h('div', { class: 'prompt quiz' }, icon('quiz'), h('span', {}, 'You finished this topic. Take the quiz now to lock it in.'), h('a', { class: 'btn sm', href: '#/quiz/' + id }, 'Take quiz now')));
  if (review?.overdue) nudges.push(h('div', { class: 'prompt revise' }, icon('repeat'), h('span', {}, `Review ${review.step} of 5 is due. Skim your notes and mind map, then mark it reviewed.`), h('button', { class: 'btn sm', onclick: () => { markTopicReviewed(id); toast('Reviewed. Next review is scheduled.'); } }, 'Mark reviewed')));

  // ---- Visual first ----
  const autoMap = {
    center: n.title,
    branches: [
      { label: 'Needs first', children: n.prereq.length ? n.prereq.map(p => IDX.nodes[p].title) : ['Nothing: start any time'] },
      { label: 'Opens next', children: unlocks(id).length ? unlocks(id).map(p => IDX.nodes[p].title) : ['Nothing depends on it'] },
      { label: 'Your notes', children: notes.length ? notes.slice(0, 5).map(x => x.title || x.body.slice(0, 40)) : ['No notes yet'] },
      { label: 'Practice', children: [`${qs.length} questions`, `${cards.length} flashcards`, `${mnems.length} mnemonics`] },
      { label: 'Tools', children: tools.length ? tools.slice(0, 4).map(t => t.name) : ['Tool library'] },
    ],
  };
  const vis = S.data.visuals[id] || {};
  const visKinds = [['auto', 'Topic map'], ...(vis.mindmap ? [['mind', 'Mind map (Gemini)']] : []), ...(vis.timeline ? [['tl', 'Timeline (Gemini)']] : []), ...(n.visual?.startsWith('timeline:') ? [['builtin-tl', 'Timeline (checked dates)']] : [])];
  let visKind = sessionStorage['vis_' + id] || (vis.mindmap ? 'mind' : 'auto');
  if (!visKinds.find(k => k[0] === visKind)) visKind = 'auto';
  const visBox = h('div', { class: 'vis-box' });
  const drawVis = () => {
    sessionStorage['vis_' + id] = visKind;
    visBox.replaceChildren();
    if (visKind === 'auto') visBox.append(mindMap(autoMap, { onNode: b => { if (b.label === 'Your notes') location.hash = '#/notes'; if (b.label === 'Practice') location.hash = '#/quiz/' + id; } }));
    if (visKind === 'mind') visBox.append(mindMap(vis.mindmap), h('p', { class: 'small muted' }, 'Made by Gemini on ' + (vis.mindmapAt || '') + '. Check facts against your sources.'));
    if (visKind === 'tl') visBox.append(h('div', { class: 'h-scroll' }, timeline(vis.timeline)), h('p', { class: 'small muted' }, 'Made by Gemini. Dates are not checked: verify before learning them.'));
    if (visKind === 'builtin-tl') { const T = TIMELINES[n.visual.split(':')[1]]; visBox.append(h('div', { class: 'h-scroll' }, timeline(T.events, { onEvent: e => e.topic && (location.hash = '#/topic/' + e.topic) })), h('a', { class: 'small', href: '#/timeline/' + n.visual.split(':')[1] }, 'Open the full timeline with sources')); }
  };
  const visTabs = h('div', { class: 'tabs small' }, visKinds.map(([k, l]) => h('button', { class: k === visKind ? 'on' : '', onclick: e => { visKind = k; [...e.target.parentNode.children].forEach(b => b.classList.toggle('on', b === e.target)); drawVis(); } }, l)));
  drawVis();
  const builtin = n.visual === 'earth' ? h('a', { class: 'btn2 sm', href: '#/earth' }, icon('globe', 16), ' Open the Earth lab') : n.visual === 'maps' ? h('a', { class: 'btn2 sm', href: '#/maps' }, icon('map', 16), ' Practise on the map') : null;

  const visualCard = h('section', { class: 'card' }, h('div', { class: 'row between wrap' }, h('h2', {}, 'See it'), h('div', { class: 'row gap' }, builtin,
    h('button', { class: 'btn2 sm', onclick: () => gem('mindmap') }, icon('spark', 16), ' Mind map with Gemini'),
    h('button', { class: 'btn2 sm', onclick: () => gem('timeline') }, icon('spark', 16), ' Timeline with Gemini'))), visTabs, visBox);

  // ---- Gemini ----
  const out = h('div', { class: 'gem-out', 'aria-live': 'polite' });
  async function gem(kind, freeText) {
    if (!G.hasKey()) { out.replaceChildren(h('div', { class: 'hint' }, 'Add your own Gemini API key in ', h('a', { href: '#/settings' }, 'Settings'), ' to use this. It stays on this device.')); out.scrollIntoView({ block: 'nearest' }); return; }
    out.replaceChildren(h('div', { class: 'muted' }, 'Asking Gemini…'));
    const ctx = G.topicContext(id);
    try {
      if (kind === 'explain' || kind === 'ask' || kind === 'pyq') {
        const prompt = ctx + '\n\n' + (kind === 'explain' ? 'Teach this topic for the HCS exam in about 350 words: key ideas first, then important facts, then 3 likely exam angles. Use short headings and bullet points. End with "Sources to check:" listing 2-4 reliable sources.' :
          kind === 'pyq' ? 'List the kinds of questions HPSC/UPSC have asked on this topic and how to approach them. Do not invent specific past questions or years; describe patterns only.' : 'Question from the student: ' + freeText);
        const text = await G.ask(prompt, { system: G.SYSTEM });
        out.replaceChildren(h('div', { class: 'ai-label' }, 'Gemini · check against your sources'), h('div', { class: 'md', html: md(text) }),
          h('div', { class: 'row gap' }, h('button', { class: 'btn sm', onclick: () => addNote(id, { title: kind === 'ask' ? freeText.slice(0, 80) : 'Gemini: ' + n.title, body: text, src: { type: 'gemini', label: 'Gemini (' + S.data.settings.geminiModel + '), ' + today() } }) }, icon('plus', 16), ' Add to notes')));
      }
      if (kind === 'quiz') {
        const j = await G.ask(ctx + '\n\nWrite 5 multiple-choice questions at HCS Prelims level on this topic. Return JSON: {"questions":[{"q":"","options":["","","",""],"answer":0,"explain":"","source":"a reliable source to verify"}]}', { json: true, system: G.SYSTEM });
        const qs2 = (j.questions || []).filter(q => q.q && q.options?.length >= 2);
        out.replaceChildren(h('div', { class: 'ai-label' }, 'Gemini questions · not checked'), h('ol', {}, qs2.map(q => h('li', {}, q.q, h('div', { class: 'small muted' }, 'Answer: ' + q.options[q.answer] + (q.source ? ' · Check: ' + q.source : ''))))),
          h('button', { class: 'btn sm', onclick: () => { change(d => { qs2.forEach(q => d.questions.push({ id: uid(), topicId: id, q: q.q, options: q.options, answer: +q.answer || 0, explain: q.explain || '', src: { label: 'Gemini, ' + today() + (q.source ? '; check: ' + q.source : '') }, origin: 'gemini' })); }); toast('Saved to this topic\'s quiz.'); } }, 'Save to quiz'));
      }
      if (kind === 'cards') {
        const j = await G.ask(ctx + '\n\nMake 8 short flashcards (one fact each) for revision. Return JSON: {"cards":[{"front":"","back":""}]}', { json: true, system: G.SYSTEM });
        const cs = (j.cards || []).filter(c => c.front && c.back);
        out.replaceChildren(h('div', { class: 'ai-label' }, 'Gemini flashcards · check them'), h('ul', {}, cs.map(c => h('li', {}, h('b', {}, c.front), ' — ', c.back))),
          h('button', { class: 'btn sm', onclick: () => { change(d => cs.forEach(c => d.cards.push({ id: uid(), topicId: id, front: c.front, back: c.back, src: { label: 'Gemini, ' + today() }, due: today() }))); toast('Saved. They are due for revision today.'); } }, 'Save as flashcards'));
      }
      if (kind === 'mnemonic') {
        const j = await G.ask(ctx + '\n\nSuggest 2 memorable mnemonics for lists or sequences that matter in this topic (for example an order of events or a list of articles). Return JSON: {"mnemonics":[{"text":"the mnemonic","items":["what each letter or word stands for"]}]}', { json: true, system: G.SYSTEM, temperature: 0.8 });
        const ms = j.mnemonics || [];
        out.replaceChildren(h('div', { class: 'ai-label' }, 'Gemini mnemonics'), ms.map(m => h('div', { class: 'mnem' }, h('b', {}, m.text), h('div', { class: 'small' }, (m.items || []).join(' · ')), h('button', { class: 'btn2 sm', onclick: () => { change(d => d.mnemonics.push({ id: uid(), topicId: id, text: m.text, items: m.items || [], src: { label: 'Gemini' } })); toast('Mnemonic saved.'); } }, 'Save'))));
      }
      if (kind === 'mindmap') {
        const j = await G.ask(ctx + '\n\nMake a mind map that teaches this topic visually. 4 to 6 branches, each with 2 to 5 short leaves (under 6 words each). Return JSON: {"center":"","branches":[{"label":"","children":[""]}]}', { json: true, system: G.SYSTEM });
        if (!j.branches?.length) throw new Error('Gemini returned an empty mind map.');
        change(d => { d.visuals[id] = { ...(d.visuals[id] || {}), mindmap: { center: j.center || n.title, branches: j.branches }, mindmapAt: today() }; });
        sessionStorage['vis_' + id] = 'mind'; out.replaceChildren(h('div', { class: 'muted' }, 'Mind map saved above.'));
      }
      if (kind === 'timeline') {
        const j = await G.ask(ctx + '\n\nIf this topic has a chronology, list 5 to 10 key dated events. Use a negative year for BCE. Return JSON: {"events":[{"y":1857,"label":"short label"}]}. If there is no chronology, return {"events":[]}.', { json: true, system: G.SYSTEM });
        const ev = (j.events || []).filter(e => typeof e.y === 'number' && e.label);
        if (!ev.length) { out.replaceChildren(h('div', { class: 'muted' }, 'Gemini found no chronology for this topic. Try the mind map.')); return; }
        change(d => { d.visuals[id] = { ...(d.visuals[id] || {}), timeline: ev }; });
        sessionStorage['vis_' + id] = 'tl'; out.replaceChildren(h('div', { class: 'muted' }, 'Timeline saved above.'));
      }
    } catch (e) { out.replaceChildren(h('div', { class: 'warn-text' }, e.message)); }
  }
  const askBox = h('input', { placeholder: 'Ask anything about this topic', 'aria-label': 'Ask Gemini', onkeydown: e => { if (e.key === 'Enter' && askBox.value.trim()) gem('ask', askBox.value.trim()); } });
  const gemCard = h('section', { class: 'card' }, h('h2', {}, 'Study with Gemini'),
    h('p', { class: 'small muted' }, 'Gemini sees where this topic sits in the syllabus' + (S.data.settings.geminiSendNotes ? ' and your notes on it' : '') + '. It can teach and suggest, but cannot change the syllabus or its order.'),
    h('div', { class: 'row gap wrap' }, [['explain', 'Explain it'], ['quiz', 'Make questions'], ['cards', 'Make flashcards'], ['mnemonic', 'Mnemonics'], ['pyq', 'How it is asked']].map(([k, l]) => h('button', { class: 'btn2 sm', onclick: () => gem(k) }, l))),
    h('div', { class: 'row gap' }, askBox, h('button', { class: 'btn sm', onclick: () => askBox.value.trim() && gem('ask', askBox.value.trim()) }, 'Ask')), out);

  // ---- Practice ----
  const practice = h('section', { class: 'card' }, h('h2', {}, 'Practice'),
    h('div', { class: 'row gap wrap' },
      h('a', { class: 'btn', href: '#/quiz/' + id }, `Quiz (${qs.length})`),
      h('button', { class: 'btn2', onclick: () => cardForm(id) }, icon('plus', 16), ' Flashcard'),
      h('button', { class: 'btn2', onclick: () => mnemForm(id) }, icon('plus', 16), ' Mnemonic'),
      h('button', { class: 'btn2', onclick: () => questionForm(id) }, icon('plus', 16), ' Question')),
    cards.length ? h('div', { class: 'small muted' }, `${cards.length} flashcards; ${cards.filter(c => (c.due || today()) <= today()).length} due. `, h('a', { href: '#/revision' }, 'Revise')) : null,
    mnems.length ? h('div', { class: 'mnems' }, mnems.map(m => h('div', { class: 'mnem' }, h('b', {}, m.text), h('div', { class: 'small' }, (m.items || []).join(' · '))))) : null);

  // ---- Notes ----
  const noteBox = h('textarea', { rows: 3, placeholder: 'Write a note on this topic…', 'aria-label': 'New note' });
  const notesCard = h('section', { class: 'card' }, h('div', { class: 'row between' }, h('h2', {}, 'Notes'), h('a', { class: 'small', href: '#/notes' }, 'All notes')),
    notes.map(x => h('details', { class: 'note' }, h('summary', {}, x.title || x.body.slice(0, 70), x.src ? h('span', { class: 'small muted' }, ' · ' + x.src.label + (x.src.page ? ', p. ' + x.src.page : '')) : ''), h('div', { class: 'md', html: md(x.body) }), x.src?.url ? srcLink(x.src, 'Open source') : null)),
    noteBox, h('button', { class: 'btn sm', onclick: () => { if (noteBox.value.trim()) addNote(id, { body: noteBox.value.trim(), src: { type: 'own', label: 'My note' } }); } }, 'Add note'));

  // ---- Sources and tools ----
  const sources = h('section', { class: 'card' }, h('h2', {}, 'Sources and tools'),
    h('div', { class: 'k' }, 'Syllabus source'),
    h('ul', { class: 'src-list' }, sourcesFor(id).map(s => h('li', {}, srcLink({ label: s.name, url: s.url }))), h('li', {}, srcLink({ label: 'Official text: HPSC notification (hpsc.gov.in)', url: 'https://hpsc.gov.in' }))),
    books.length ? [h('div', { class: 'k' }, 'Your books on this topic'), h('ul', { class: 'src-list' }, books.map(b => h('li', {}, h('a', { href: '#/books/' + b.id }, b.title), b.chapters?.[id] ? ' · ' + b.chapters[id] : '')))] : h('p', { class: 'small muted' }, 'No books linked yet. Link one from Books.'),
    tools.length ? [h('div', { class: 'k' }, 'Tools for this topic (from your checked list)'), h('div', { class: 'tool-chips' }, tools.map(t => h('a', { class: 'tool-chip', href: t.url, target: '_blank', rel: 'noopener' }, h('b', {}, '#' + t.n + ' ' + t.name), h('span', { class: 'small muted' }, t.cost + (t.status !== 'Works' ? ' · ' + t.status : '')), icon('ext', 14))))] : null);

  // ---- Order editor ----
  const order = h('section', { class: 'card' }, h('h2', {}, 'Place in the order'),
    h('p', { class: 'small' }, 'Needs first: ', n.prereq.length ? n.prereq.map((p, i) => [i ? ', ' : '', h('a', { href: '#/topic/' + p }, IDX.nodes[p].title), ' ', statusChip(displayStatus(p))]) : 'nothing'),
    h('p', { class: 'small' }, 'Opens next: ', unlocks(id).length ? unlocks(id).map((p, i) => [i ? ', ' : '', h('a', { href: '#/topic/' + p }, IDX.nodes[p].title)]) : 'nothing'),
    h('button', { class: 'btn2 sm', onclick: () => editPrereq(id) }, 'Edit prerequisites'), h('a', { class: 'btn2 sm', href: '#/graph' }, 'See on the map'));

  return [head, ...nudges, h('div', { class: 'grid-topic' }, h('div', { class: 'stack' }, visualCard, gemCard, notesCard), h('div', { class: 'stack' }, practice, sources, order))];
}

export function addNote(topicId, { title = '', body, src }) {
  change(d => d.notes.unshift({ id: uid(), topicIds: topicId ? [topicId] : [], title, body, src, created: Date.now() }));
  toast('Added to notes.');
}
function cardForm(id) {
  const f = h('input', { placeholder: 'Front: question or cue' }), b = h('textarea', { rows: 3, placeholder: 'Back: answer' }), s = h('input', { placeholder: 'Source (book, page, link)' });
  modal('New flashcard', h('div', { class: 'form' }, f, b, s), [{ label: 'Cancel' }, { label: 'Save', primary: true, on: () => { if (!f.value.trim() || !b.value.trim()) return false; change(d => d.cards.push({ id: uid(), topicId: id, front: f.value.trim(), back: b.value.trim(), src: { label: s.value.trim() || 'My card' }, due: today() })); toast('Card saved; due today.'); } }]);
}
function mnemForm(id) {
  const items = h('textarea', { rows: 4, placeholder: 'One item per line, in order. Example:\nNorth\nEast\nSouth\nWest' });
  const text = h('input', { placeholder: 'Your mnemonic (or tap Make acronym)' });
  modal('New mnemonic', h('div', { class: 'form' }, items, h('button', { class: 'btn2 sm', onclick: () => { text.value = items.value.split('\n').map(x => x.trim()).filter(Boolean).map(x => x[0].toUpperCase()).join(''); } }, 'Make acronym from first letters'), text),
    [{ label: 'Cancel' }, { label: 'Save', primary: true, on: () => { if (!text.value.trim()) return false; change(d => d.mnemonics.push({ id: uid(), topicId: id, text: text.value.trim(), items: items.value.split('\n').map(x => x.trim()).filter(Boolean), src: { label: 'My mnemonic' } })); } }]);
}
export function questionForm(id) {
  const q = h('textarea', { rows: 2, placeholder: 'Question' });
  const opts = [0, 1, 2, 3].map(i => h('input', { placeholder: 'Option ' + 'ABCD'[i] }));
  const ans = h('select', {}, [0, 1, 2, 3].map(i => h('option', { value: i }, 'Correct: ' + 'ABCD'[i])));
  const src = h('input', { placeholder: 'Source, e.g. HPSC Prelims 2023 Q14, or a book and page' });
  const url = h('input', { type: 'url', placeholder: 'Link to source (optional)' });
  const pyq = h('input', { type: 'checkbox' });
  modal('New question', h('div', { class: 'form' }, q, opts, ans, src, url, h('label', { class: 'inline' }, pyq, ' This is a real past exam question')),
    [{ label: 'Cancel' }, { label: 'Save', primary: true, on: () => { const o = opts.map(x => x.value.trim()).filter(Boolean); if (!q.value.trim() || o.length < 2) { toast('Add the question and at least two options.'); return false; }
      change(d => d.questions.push({ id: uid(), topicId: id, q: q.value.trim(), options: o, answer: Math.min(+ans.value, o.length - 1), explain: '', src: { label: src.value.trim() || 'My question', url: url.value.trim() }, origin: pyq.checked ? 'pyq' : 'user' })); toast('Question saved.'); } }]);
}
function editPrereq(id) {
  const n = node(id);
  const box = h('div', { class: 'form prereq-list' });
  const checks = {};
  for (const t of IDX.topics) {
    if (t === id) continue;
    checks[t] = h('input', { type: 'checkbox', checked: n.prereq.includes(t) });
    box.append(h('label', { class: 'inline small' }, checks[t], ' ', IDX.nodes[t].title, h('span', { class: 'muted' }, ' · ' + IDX.nodes[IDX.nodes[t].path[1]].title)));
  }
  modal('Prerequisites of ' + n.title, h('div', {}, h('p', { class: 'small muted' }, 'Tick the topics that must be done first. A change that would make a loop is refused.'), box),
    [{ label: 'Cancel' }, { label: 'Reset to default', on: () => { change(d => { delete d.syllabusEdits.prereq[id]; }); rebuildIndex(); emit(); } },
      { label: 'Save', primary: true, on: () => { const next = Object.keys(checks).filter(t => checks[t].checked); if (wouldCycle(id, next)) { toast('That would create a loop in the order, so it was not saved.'); return false; } S.data.syllabusEdits.prereq[id] = next; rebuildIndex(); save(); emit(); toast('Order updated.'); } }]);
}
