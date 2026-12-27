import { S, IDX, node, crumbs, st, displayStatus, setStatus, sourcesFor, unlocks, change, uid, topicSeconds, fmt, accuracy, quizPool, topicReviewsDue, markTopicReviewed, wouldCycle, rebuildIndex, emit, save, today, isDone } from '../state.js';
import { addMistake } from '../mistakes.js';
import { levelFor, LEVEL_PROMPT, styleExamples, levelChip, levelPicker, recordLevel, LABEL } from '../levels.js';
import { topicCard as exqCard } from './examples.js';
import { hasDrill, modeOf, modeSwitch } from './drill.js';
import { TOOLS } from '../data/tools.js';
import { TIMELINES } from '../data/content.js';
import { MATERIALS, NEEDS_MATERIAL, ytId } from '../data/materials.js';
import { curTopic } from './curnews.js';
import { HAR_SRC, HAR_NOTES } from '../data/harnotes.js';
import { MAINS_SECTIONS, MAINS_Q, MAINS_SRC } from '../data/mains.js';
import { webQuizFor, WEBQUIZ_NOTE } from '../data/webquiz.js';
import { pastPrelims } from '../pastpapers.js';
// Past questions linked to a topic (update 18): on a Mains topic its own; on a Prelims topic, those of the Mains topics that build on it.
// Which Mains topics (mn-...) or sub-topics (gs1-1.1 ...) a Prelims topic feeds into, written by hand from the two syllabi.
const P2M = {
  'his-anc1': ['gs1-1.1'], 'his-anc2': ['gs1-1.2'], 'his-anc3': ['gs1-1.2', 'gs1-1.11'], 'his-anc4': ['gs1-1.3'], 'his-anc5': ['gs1-1.3', 'gs1-1.13'],
  'his-med1': ['gs1-1.6', 'gs1-1.12'], 'his-med2': ['gs1-1.6', 'gs1-1.8', 'gs1-1.12'], 'his-med3': ['gs1-1.11', 'gs1-1.10'],
  'his-mod1': ['gs1-2.1', 'gs1-2.2', 'gs1-2.3'], 'his-mod2': ['gs1-2.4'], 'his-mod3': ['gs1-2.5', 'gs1-2.7'], 'his-mod4': ['gs1-3.1', 'gs1-3.2', 'gs1-3.3'],
  'his-mod5': ['gs1-3.4', 'gs1-3.5', 'gs1-3.6', 'gs1-3.7', 'gs1-3.8'], 'his-mod6': ['gs1-3.9', 'mn-gs1-4'],
  'cul-1': ['gs1-1.4', 'gs1-1.5', 'gs1-1.6', 'gs1-1.7', 'gs1-1.8'], 'cul-2': ['gs1-1.11'], 'cul-3': ['gs1-1.9', 'gs1-1.10'],
  'geo-earth': ['gs1-10.1', 'mn-gs1-12'], 'geo-land': ['gs1-10.2'], 'geo-clim': ['gs1-10.3', 'gs1-10.4'], 'geo-ocean': ['gs1-10.5'], 'geo-world': ['gs1-10.7', 'mn-gs1-11'],
  'geo-ind1': ['gs1-10.2', 'gs1-11.4'], 'geo-ind2': ['gs1-11.3'], 'geo-ind3': ['gs1-10.3', 'gs1-10.4'], 'geo-ind4': ['gs1-10.6', 'gs1-11.4'], 'geo-ind5': ['mn-gs1-11', 'mn-gs3-7'], 'geo-har': ['mn-gs1-15'],
  'pol-1': ['gs2-1.1', 'gs2-1.2', 'gs2-1.3', 'gs2-1.4', 'gs2-1.7', 'gs2-1.8'], 'pol-2': ['gs2-1.5', 'gs2-1.6'], 'pol-3': ['mn-gs2-5', 'gs2-6.1'], 'pol-4': ['gs2-6.4', 'gs2-6.5', 'gs2-6.6'],
  'pol-5': ['gs2-6.2', 'mn-gs2-21'], 'pol-6': ['gs2-2.1', 'gs2-2.2', 'gs2-2.3', 'gs2-2.4'], 'pol-7': ['gs2-2.5', 'gs2-2.6', 'gs2-2.7', 'mn-gs2-22'], 'pol-8': ['mn-gs2-8', 'mn-gs2-9'],
  'eco-1': ['gs3-1.2', 'gs3-1.5', 'mn-gs3-2'], 'eco-2': ['gs3-1.4', 'gs3-1.6'], 'eco-3': ['mn-gs3-3'], 'eco-4': ['gs3-1.1', 'gs3-1.3'], 'eco-5': ['mn-gs3-7', 'mn-gs3-8', 'mn-gs3-10'], 'eco-6': ['gs3-1.7', 'mn-gs3-4'],
  'sci-phy': ['gs3-11.1'], 'sci-chem': ['gs3-11.1', 'gs3-11.4'], 'sci-bio': ['gs3-11.3', 'gs3-13.5'], 'sci-body': ['gs3-11.3'], 'sci-space': ['mn-gs3-13'],
  'cur-nat': ['mn-gs2-10'], 'cur-int': ['mn-gs2-17', 'mn-gs2-18', 'mn-gs2-19', 'mn-gs2-20'], 'cur-har': ['mn-gs2-24', 'mn-gs3-21'], 'cur-sch': ['mn-gs2-10', 'mn-gs2-12'],
  'har-his': ['mn-gs1-13', 'mn-gs1-14'], 'har-eco': ['mn-gs3-21', 'mn-gs3-22', 'mn-gs3-23'], 'har-ppl': ['mn-gs1-16'],
};
export function linkedPYQ(id) {
  const keys = id.startsWith('mn-') ? [id] : [...(P2M[id] || []), ...IDX.topics.filter(t => t.startsWith('mn-') && (IDX.nodes[t].prereq || []).includes(id) && !(P2M[id] || []).some(k => k.startsWith('gs') && k.split('-')[0] === t.split('-')[1]))];
  const mtops = [...new Set(keys.map(k => k.startsWith('mn-') ? k : 'mn-' + k.split('.')[0].replace(/-(\d+)$/, '-$1')))].filter(t => IDX.nodes[t]);
  const set = new Set(keys), hit = q => set.has(q.topic) || set.has(q.sub) || (q.alsoIn || []).some?.(x => set.has(x));
  const all = MAINS_Q.map((q, i) => ({ ...q, i })).filter(q => q.q && hit(q));
  return { mtops, mains: all.filter(q => !/Prelims/.test(q.tag || '')), prelims: pastPrelims().filter(q => q.pre === id || (q.pyq == null ? q.topicId === id : set.has(q.topicId) || set.has(q.sub) || (q.alsoIn || []).some?.(x => set.has(x)))) };
}
const mainsTopic = id => { for (const s of MAINS_SECTIONS) for (const t of s.topics) if (t.id === id) return t; return null; };
import { h, icon, chip, statusChip, md, toast, modal, mindMap, timeline, srcLink, esc, pc } from '../ui.js';
import * as G from '../gemini.js';
import { openReader } from '../reader.js';
import { openPdf } from '../pdfview.js';
import { fileGet } from '../db.js';
import * as YT from '../youtube.js';
import * as EM from '../earthmods.js';
import { setContext } from '../timer.js';
import { aiExplain } from '../aiexplain.js';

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

let quizN = 0;
function build(id) {
  const n = node(id);
  const ds = displayStatus(id);
  const acc = accuracy(id);
  const qs = quizPool(id);
  const notes = S.data.notes.filter(x => x.topicIds?.includes(id));
  const cards = S.data.cards.filter(c => c.topicId === id);
  const mnems = S.data.mnemonics.filter(m => m.topicId === id);
  const books = S.data.books.filter(b => b.topicIds?.includes(id));
  const tools = (n.tools || []).map(k => TOOLS.find(t => t.n === k)).filter(Boolean);
  const review = topicReviewsDue().find(r => r.id === id);
  const justDone = st(id) === 'done' && !S.data.attempts.some(a => a.topicId === id && a.at > (S.data.status[id]?.doneAt || 0));

  const statusBtns = h('div', { class: 'seg', role: 'group', 'aria-label': 'Status' }, [['todo', 'Not started'], ['prog', 'In progress'], ['done', 'Done'], ['known', 'Known already']].map(([k, l]) =>
    h('button', { class: st(id) === k ? 'on' : '', onclick: () => { setStatus(id, k); if (k === 'known') toast('Marked as known already. It counts towards your progress. Try the check-yourself quiz to be sure.', 4000); if (k === 'done') toast(qs.length ? 'Marked done. Take the quiz now while it is fresh.' : 'Marked done. Make a few flashcards or questions to test yourself.', 3500); } }, l)));

  const head = h('div', { class: 'page-head' },
    h('div', {}, h('div', { class: 'k' }, crumbs(id).slice(0, -1).map(x => x.title).join(' › ')),
      h('h1', {}, n.title, ' ', statusChip(ds)),
      h('div', { class: 'row gap wrap small muted' }, n.official ? chip('Wording from the syllabus', 'ok') : chip('Study breakdown made by the app', ''), `Time here: ${fmt(topicSeconds(id, [today()]))} today, ${fmt(topicSeconds(id))} in all`, acc.n ? ` · Quiz: ${pc(acc.pct)} of ${acc.n}` : ' · Not quizzed yet')),
    statusBtns);

  const nudges = [];
  if (ds === 'lock') nudges.push(h('div', { class: 'prompt' }, icon('graph'), h('span', {}, 'Locked until you finish: ', n.prereq.filter(p => !isDone(p)).map((p, i) => [i ? ', ' : '', h('a', { href: '#/topic/' + p }, IDX.nodes[p].title)])), h('span', {}, ' You can still study it.')));
  if (st(id) === 'known') {
    const knownAt = S.data.status[id]?.knownAt || 0;
    const checked = S.data.attempts.filter(a => a.topicId === id && a.at > knownAt);
    const right = checked.filter(a => a.correct).length;
    if (checked.length >= 3 && right / checked.length < 0.6) nudges.push(h('div', { class: 'prompt quiz' }, icon('quiz'), h('span', {}, `You marked this as known, but got ${right} of ${checked.length} right since then. Study it again?`), h('button', { class: 'btn sm', onclick: () => { setStatus(id, 'prog'); toast('Moved back to In progress.'); } }, 'Move to In progress'), h('button', { class: 'btn2 sm', onclick: e => e.currentTarget.closest('.prompt').remove() }, 'Keep as known')));
    else if (!checked.length) nudges.push(h('div', { class: 'prompt quiz' }, icon('quiz'), h('span', {}, 'You marked this as known already. A short check-yourself quiz confirms it.'), qs.length ? h('a', { class: 'btn sm', href: '#/quiz/' + id }, 'Check yourself') : G.hasKey() ? h('button', { class: 'btn sm', onclick: () => gem('quiz') }, 'Check yourself with AI') : h('span', { class: 'small muted' }, ' Add questions or an AI key to check.')));
  }
  if (justDone && qs.length) nudges.push(h('div', { class: 'prompt quiz' }, icon('quiz'), h('span', {}, 'You finished this topic. Take the quiz now to lock it in.'), h('a', { class: 'btn sm', href: '#/quiz/' + id }, 'Take quiz now')));
  if (review?.overdue) nudges.push(h('div', { class: 'prompt revise' }, icon('repeat'), h('span', {}, `Review ${review.step} of ${review.known ? 3 : 5} is due. Skim your notes and mind map, then mark it reviewed.`), h('button', { class: 'btn sm', onclick: () => { markTopicReviewed(id); toast('Reviewed. Next review is scheduled.'); } }, 'Mark reviewed')));

  // ---- Visual first ----
  const mt = n.mains ? mainsTopic(id) : null;
  const autoMap = mt ? { center: n.title, branches: (mt.subs.length > 6 ? chunk(mt.subs, 6) : mt.subs.map(s => [s])).map(g => g.length === 1 ? { label: g[0].title, children: (g[0].desc || '').split(/[,;]/).map(x => x.trim()).filter(Boolean).slice(0, 4) } : { label: g.map(x => x.title).slice(0, 2).join(' / ') + (g.length > 2 ? ' …' : ''), children: g.map(x => x.title) }) } : {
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
  const visKinds = [['auto', 'Topic map'], ...(vis.mindmap ? [['mind', 'Mind map (AI)']] : []), ...(vis.timeline ? [['tl', 'Timeline (AI)']] : []), ...(n.visual?.startsWith('timeline:') ? [['builtin-tl', 'Timeline (checked dates)']] : [])];
  let visKind = sessionStorage['vis_' + id] || (vis.mindmap ? 'mind' : 'auto');
  if (!visKinds.find(k => k[0] === visKind)) visKind = 'auto';
  const visBox = h('div', { class: 'vis-box' });
  const drawVis = () => {
    sessionStorage['vis_' + id] = visKind;
    visBox.replaceChildren();
    if (visKind === 'auto') visBox.append(mindMap(autoMap, { onNode: b => { if (b.label === 'Your notes') location.hash = '#/notes'; if (b.label === 'Practice') location.hash = '#/quiz/' + id; } }));
    if (visKind === 'mind') visBox.append(mindMap(vis.mindmap), h('p', { class: 'small muted' }, 'Made by the AI on ' + (vis.mindmapAt || '') + '. Check facts against your sources.'));
    if (visKind === 'tl') visBox.append(h('div', { class: 'h-scroll' }, timeline(vis.timeline)), h('p', { class: 'small muted' }, 'Made by the AI. Dates are not checked: verify before learning them.'));
    if (visKind === 'builtin-tl') { const T = TIMELINES[n.visual.split(':')[1]]; visBox.append(h('div', { class: 'h-scroll' }, timeline(T.events, { onEvent: e => e.topic && (location.hash = '#/topic/' + e.topic) })), h('a', { class: 'small', href: '#/timeline/' + n.visual.split(':')[1] }, 'Open the full timeline with sources')); }
  };
  const visTabs = h('div', { class: 'tabs small' }, visKinds.map(([k, l]) => h('button', { class: k === visKind ? 'on' : '', onclick: e => { visKind = k; [...e.target.parentNode.children].forEach(b => b.classList.toggle('on', b === e.target)); drawVis(); } }, l)));
  drawVis();
  const builtin = n.visual === 'earth' ? h('a', { class: 'btn2 sm', href: '#/earth' }, icon('globe', 16), ' Open the Earth lab') : n.visual === 'maps' ? h('a', { class: 'btn2 sm', href: '#/maps' }, icon('map', 16), ' Practise on the map') : null;

  const visualCard = h('section', { class: 'card' }, h('div', { class: 'row between wrap' }, h('h2', {}, 'See it'), h('div', { class: 'row gap' }, builtin,
    h('button', { class: 'btn2 sm', onclick: () => gem('mindmap') }, icon('spark', 16), ' Mind map with AI'),
    h('button', { class: 'btn2 sm', onclick: () => gem('timeline') }, icon('spark', 16), ' Timeline with AI'))), visTabs, visBox);

  // ---- Gemini ----
  const out = h('div', { class: 'gem-out', 'aria-live': 'polite' });
  async function gem(kind, freeText) {
    const nQ = quizN || 5; quizN = 0;
    if (!G.hasKey()) { out.replaceChildren(h('div', { class: 'hint' }, 'Add your own AI key in ', h('a', { href: '#/settings' }, 'Settings'), ' to use this. It stays on this device.')); out.scrollIntoView({ block: 'nearest' }); return; }
    out.replaceChildren(h('div', { class: 'muted' }, 'Asking the AI assistant…'));
    const ctx = G.topicContext(id);
    try {
      if (kind === 'explain' || kind === 'ask' || kind === 'pyq') {
        const prompt = ctx + '\n\n' + (kind === 'explain' ? 'Teach this topic for the HCS exam in about 350 words: key ideas first, then important facts, then 3 likely exam angles. Use short headings and bullet points. End with "Sources to check:" listing 2-4 reliable sources.' :
          kind === 'pyq' ? 'List the kinds of questions HPSC/UPSC have asked on this topic and how to approach them. Do not invent specific past questions or years; describe patterns only.' : 'Question from the student: ' + freeText);
        const text = await G.ask(prompt, { system: G.SYSTEM });
        out.replaceChildren(h('div', { class: 'ai-label' }, G.usedLabel() + ' · check against your sources'), h('div', { class: 'md', html: md(text) }),
          h('div', { class: 'row gap' }, h('button', { class: 'btn sm', onclick: () => addNote(id, { title: kind === 'ask' ? freeText.slice(0, 80) : 'AI: ' + n.title, body: text, src: { type: 'gemini', label: G.usedLabel() + ', ' + today() } }) }, icon('plus', 16), ' Add to notes')));
      }
      if (kind === 'quiz') {
        const subs = mt ? '\nSub-topics (study aid): ' + mt.subs.map(s => s.title).join('; ') : '';
        let qs2 = []; const lvl = levelFor(id), styleRef = await styleExamples(id);
        for (let attempt = 0; attempt < 2 && qs2.length < Math.min(3, nQ); attempt++) {
          try { qs2 = G.cleanQuiz(await G.ask(ctx + subs + styleRef + '\n\nWrite ' + nQ + ' multiple-choice questions on this topic for the HCS Prelims, each with exactly 4 options and one correct answer (answer = index 0-3). ' + LEVEL_PROMPT[lvl] + ' Set "level" to "' + lvl + '" unless a question is clearly easier or harder. Give a one-line explanation and, in "verify", a reliable source to check it (NCERT book and chapter, Constitution article, official site).', { json: true, schema: G.QUIZ_SCHEMA, system: G.SYSTEM, temperature: 0.6 })); }
          catch (e) { if (attempt) throw e; }
        }
        if (!qs2.length) throw new Error('The AI did not return usable questions. Try again.');
        qs2.forEach(q => { q.level ||= lvl; }); out.replaceChildren(inlineQuiz(id, qs2));
        out.scrollIntoView({ block: 'nearest' });
      }
      if (kind === 'cards') {
        const j = await G.ask(ctx + '\n\nMake 8 short flashcards (one fact each) for revision. Return JSON: {"cards":[{"front":"","back":""}]}', { json: true, system: G.SYSTEM });
        const cs = (j.cards || []).filter(c => c.front && c.back);
        out.replaceChildren(h('div', { class: 'ai-label' }, G.usedLabel() + ' flashcards · check them'), h('ul', {}, cs.map(c => h('li', {}, h('b', {}, c.front), ' — ', c.back))),
          h('button', { class: 'btn sm', onclick: () => { change(d => cs.forEach(c => d.cards.push({ id: uid(), topicId: id, front: c.front, back: c.back, src: { label: G.usedLabel() + ', ' + today() }, due: today() }))); toast('Saved. They are due for revision today.'); } }, 'Save as flashcards'));
      }
      if (kind === 'mnemonic') {
        const j = await G.ask(ctx + '\n\nSuggest 2 memorable mnemonics for lists or sequences that matter in this topic (for example an order of events or a list of articles). Return JSON: {"mnemonics":[{"text":"the mnemonic","items":["what each letter or word stands for"]}]}', { json: true, system: G.SYSTEM, temperature: 0.8 });
        const ms = j.mnemonics || [];
        out.replaceChildren(h('div', { class: 'ai-label' }, G.usedLabel() + ' mnemonics'), ms.map(m => h('div', { class: 'mnem' }, h('b', {}, m.text), h('div', { class: 'small' }, (m.items || []).join(' · ')), h('button', { class: 'btn2 sm', onclick: () => { change(d => d.mnemonics.push({ id: uid(), topicId: id, text: m.text, items: m.items || [], src: { label: G.usedLabel() } })); toast('Mnemonic saved.'); } }, 'Save'))));
      }
      if (kind === 'mindmap') {
        const j = await G.ask(ctx + '\n\nMake a mind map that teaches this topic visually. 4 to 6 branches, each with 2 to 5 short leaves (under 6 words each). Return JSON: {"center":"","branches":[{"label":"","children":[""]}]}', { json: true, system: G.SYSTEM });
        if (!j.branches?.length) throw new Error('The AI returned an empty mind map.');
        change(d => { d.visuals[id] = { ...(d.visuals[id] || {}), mindmap: { center: j.center || n.title, branches: j.branches }, mindmapAt: today() }; });
        sessionStorage['vis_' + id] = 'mind'; out.replaceChildren(h('div', { class: 'muted' }, 'Mind map saved above.'));
      }
      if (kind === 'timeline') {
        const j = await G.ask(ctx + '\n\nIf this topic has a chronology, list 5 to 10 key dated events. Use a negative year for BCE. Return JSON: {"events":[{"y":1857,"label":"short label"}]}. If there is no chronology, return {"events":[]}.', { json: true, system: G.SYSTEM });
        const ev = (j.events || []).filter(e => typeof e.y === 'number' && e.label);
        if (!ev.length) { out.replaceChildren(h('div', { class: 'muted' }, 'The AI found no chronology for this topic. Try the mind map.')); return; }
        change(d => { d.visuals[id] = { ...(d.visuals[id] || {}), timeline: ev }; });
        sessionStorage['vis_' + id] = 'tl'; out.replaceChildren(h('div', { class: 'muted' }, 'Timeline saved above.'));
      }
    } catch (e) { out.replaceChildren(h('div', { class: 'warn-text' }, e.message)); }
  }
  const askBox = h('input', { placeholder: 'Ask anything about this topic', 'aria-label': 'Ask the AI assistant', onkeydown: e => { if (e.key === 'Enter' && askBox.value.trim()) gem('ask', askBox.value.trim()); } });
  const gemCard = h('section', { class: 'card' }, h('h2', {}, 'Study with the AI assistant'),
    h('p', { class: 'small muted' }, 'The AI sees where this topic sits in the syllabus' + (S.data.settings.geminiSendNotes ? ' and your notes on it' : '') + '. It can teach and suggest, but cannot change the syllabus or its order.'),
    levelPicker(id), h('div', { class: 'row gap wrap' }, [['explain', 'Explain it'], ['quiz', 'Make questions'], ['cards', 'Make flashcards'], ['mnemonic', 'Mnemonics'], ['pyq', 'How it is asked']].map(([k, l]) => h('button', { class: 'btn2 sm', onclick: () => gem(k) }, l))),
    h('div', { class: 'row gap' }, askBox, h('button', { class: 'btn sm', onclick: () => askBox.value.trim() && gem('ask', askBox.value.trim()) }, 'Ask')), out);

  // ---- Practice ----
  const practice = h('section', { class: 'card' }, h('h2', {}, 'Practice'),
    (() => { const L = linkedPYQ(id), web = webQuizFor(id); return h('div', { class: 'stack' },
      G.hasKey() ? h('div', { class: 'row gap wrap' }, h('b', { class: 'small' }, 'Make an exam-level set with AI: '), [10, 20].map(n => h('button', { class: 'btn2 sm', onclick: () => { quizN = n; gem('quiz'); } }, icon('spark', 14), ` ${n} questions`)), h('span', { class: 'small muted' }, `Level: ${LABEL[levelFor(id)]}`)) : null,
      L.prelims.length ? h('div', { class: 'row gap wrap' }, h('a', { class: 'btn2 sm', href: '#/quiz/topicpyq/' + id }, `Past Prelims questions (${L.prelims.length})`), h('span', { class: 'small muted' }, 'Real HCS and UPSC Prelims questions, with the answer and the key it came from.')) : null,
      L.mains.length && !id.startsWith('mn-') ? h('details', {}, h('summary', {}, `Mains past questions on this (${L.mains.length})`), h('div', { class: 'list' }, L.mains.slice(0, 40).map(q => h('div', { class: 'list-row' }, h('span', { class: 'small' }, (q.hindi ? 'Hindi question, see your PDF p. ' + q.page : q.q.slice(0, 160) + (q.q.length > 160 ? '…' : ''))), h('span', { class: 'small muted' }, q.tag), h('a', { class: 'btn2 sm', href: '#/quiz/write/' + q.i }, 'Write answer')))), h('p', { class: 'small muted' }, 'Linked through the Mains topics that build on this one: ' + L.mtops.map(t => IDX.nodes[t].title).join(', ') + '.')) : null,
      web.length ? h('details', {}, h('summary', {}, 'Practice on the web'), h('ul', { class: 'small' }, web.map(w => h('li', {}, h('a', { href: w.url, onclick: e => { e.preventDefault(); openReader(w.url, { title: w.label, topicId: id }); } }, w.label)))), h('p', { class: 'small muted' }, WEBQUIZ_NOTE)) : null); })(),
    h('div', { class: 'row gap wrap' },
      h('a', { class: 'btn', href: '#/quiz/' + id }, `Quiz (${qs.length})`),
      h('button', { class: 'btn2', onclick: () => cardForm(id) }, icon('plus', 16), ' Flashcard'),
      h('button', { class: 'btn2', onclick: () => mnemForm(id) }, icon('plus', 16), ' Mnemonic'),
      h('button', { class: 'btn2', onclick: () => questionForm(id) }, icon('plus', 16), ' Question')),
    cards.length ? h('div', { class: 'small muted' }, `${cards.length} flashcards; ${cards.filter(c => (c.due || today()) <= today()).length} due. `, h('a', { href: '#/revision/' + id }, 'Revise this topic'), ' · ', h('a', { href: '#/revision/' + id + '/all' }, 'Practise all')) : null,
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
    tools.length ? [h('div', { class: 'k' }, 'Tools for this topic (from your checked list)'), h('div', { class: 'tool-chips' }, tools.map(t => h('a', { class: 'tool-chip', href: t.url, target: '_blank', rel: 'noopener', onclick: e => { e.preventDefault(); openReader(t.url, { title: '#' + t.n + ' ' + t.name, topicId: id }); } }, h('b', {}, '#' + t.n + ' ' + t.name), h('span', { class: 'small muted' }, t.cost + (t.status !== 'Works' ? ' · ' + t.status : '')), icon('ext', 14))))] : null);

  // ---- Study materials: checked reading, videos, own books, all in one place ----
  const own = MATERIALS[id] || [];
  const fromPre = own.length ? [] : n.prereq.flatMap(p => (MATERIALS[p] || []).map(m => ({ ...m, note: 'Foundation: ' + IDX.nodes[p].title + (m.note ? ' · ' + m.note : '') })));
  const mine = (S.data.userMaterials || []).filter(m => m.topicId === id);
  const found = h('div', { class: 'found' });
  const mats = [...own, ...fromPre.filter((m, i, a) => a.findIndex(x => x.url === m.url) === i).slice(0, 6)];
  const vids = (S.data.videos || []).filter(v => v.topicId === id);
  const q = encodeURIComponent(n.title.replace(/\(.*?\)/g, '').trim());
  const player = h('div', { class: 'player' });
  const vidOut = h('div', { class: 'vid-found' });
  const play = v => { player.replaceChildren(h('div', { class: 'yt-wrap' }, h('iframe', { src: `https://www.youtube-nocookie.com/embed/${v.yt}?rel=0`, title: v.title || 'Video', allow: 'accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen', allowfullscreen: true, referrerpolicy: 'strict-origin-when-cross-origin' })),
    h('div', { class: 'row gap wrap small' }, h('b', {}, v.title || 'Saved video'), h('span', { class: 'muted' }, 'Watching here counts in the timer for this topic.'), h('button', { class: 'link-btn', onclick: () => addNote(id, { title: 'Video notes: ' + (v.title || ''), body: '', src: { type: 'video', label: 'YouTube: ' + (v.title || v.yt), url: 'https://www.youtube.com/watch?v=' + v.yt } }) }, 'Start a note on this video'), h('button', { class: 'link-btn', onclick: () => player.replaceChildren() }, 'Close'))); player.scrollIntoView({ block: 'nearest' }); };
  const label = { ncert: 'NCERT', official: 'Official / reference', course: 'Course' };
  const findBtn = (cls = 'btn2 sm') => h('button', { class: cls, onclick: () => { findSources(id, found); found.scrollIntoView({ block: 'nearest' }); } }, icon('spark', 16), ' Find study sources with AI');
  const thin = own.length + mine.length < 2 || NEEDS_MATERIAL.includes(id);
  // Short notes from government books, each fact with its page (update 25).
  const hn = HAR_NOTES[id], keys = hn ? [...new Set(hn.flatMap(g => g[1].map(f => f[0])))] : [];
  const harCard = hn ? h('section', { class: 'card' }, h('h2', {}, 'Haryana notes'), h('p', { class: 'small muted' }, 'From government books, shortened by Claude. Tap a page number to check the fact in the book (needs internet).'),
    hn.map(([head, facts], i) => h('details', { class: 'sec', open: i === 0 }, h('summary', {}, h('span', { class: 'sec-title' }, head), h('span', { class: 'small muted' }, facts.length + ' facts')),
      h('ul', { class: 'src-list' }, facts.map(([k, pg, t]) => h('li', {}, t, ' ', h('a', { class: 'small', href: HAR_SRC[k][1] + '#page=' + pg, target: '_blank', rel: 'noopener' }, (k === 'ES' ? 'Survey' : 'Gazetteer') + ', PDF p. ' + pg)))))),
    h('div', { class: 'small muted' }, 'Sources: ', keys.map((k, i) => [i ? '; ' : '', h('a', { href: HAR_SRC[k][1], target: '_blank', rel: 'noopener' }, HAR_SRC[k][0]), ' (' + HAR_SRC[k][2] + ')']))) : null;
  const materialsCard = h('section', { class: 'card' }, h('h2', {}, 'Study materials'),
    thin ? h('div', { class: 'prompt quiz' }, icon('spark'), h('span', {}, G.hasKey() ? 'Few checked materials for this topic. Ask the AI where to study it.' : 'Few checked materials for this topic. Add an AI key in Settings and the AI can suggest where to study it.'), G.hasKey() ? findBtn('btn sm') : h('a', { class: 'btn sm', href: '#/settings' }, 'Settings')) : null,
    h('p', { class: 'small muted' }, 'NCERT links open the exact chapter for this topic, not the whole book.'),
    h('div', { class: 'k' }, 'Read'),
    mats.length ? h('div', { class: 'mat-list' }, mats.map(m => h('div', { class: 'mat' }, h('span', { class: 'chip ' + (m.type === 'ncert' ? 'ok' : m.type === 'official' ? 'info' : '') }, label[m.type]),
      h('div', { class: 'mat-main' }, h('a', { href: m.url, target: '_blank', rel: 'noopener', onclick: e => { e.preventDefault(); openReader(m.url, { title: m.title, topicId: id }); } }, m.title), ' ', h('a', { class: 'small', href: m.url, target: '_blank', rel: 'noopener', title: 'Open outside the app' }, icon('ext', 12)), h('div', { class: 'small muted' }, (m.note ? m.note + ' · ' : '') + 'link checked ' + m.checked)),
      m.type === 'ncert' ? h('button', { class: 'link-btn', title: 'Keep it in Books, linked to this topic', onclick: () => { if (S.data.books.some(b => b.url === m.url)) { toast('Already in your books.'); return; } change(d => d.books.unshift({ id: uid(), kind: 'link', title: m.title.replace(/^NCERT /, 'NCERT '), url: m.url, topicIds: [id], chapters: {}, added: Date.now() })); toast('Added to Books.'); } }, 'Add to books') : null))) : null,
    fromPre.length ? h('p', { class: 'small muted' }, 'No reading picked for this Mains topic itself yet, so these come from the topics it builds on.') : null,
    NEEDS_MATERIAL.includes(id) || !mats.length ? h('p', { class: 'small warn-text' }, 'No checked NCERT chapter or strong official source for this topic yet. Use your own books, the video search below, or the AI assistant, and add what you find here as a book or note.') : null,
    mine.length ? [h('div', { class: 'k' }, 'Your sources'), h('div', { class: 'mat-list' }, mine.map(m => h('div', { class: 'mat' }, h('span', { class: 'chip ' + (m.origin === 'gemini' ? 'warn' : '') }, m.origin === 'gemini' ? 'AI, not checked' : 'Added by you'),
      h('div', { class: 'mat-main' }, h('a', { href: m.url, target: '_blank', rel: 'noopener', onclick: e => { e.preventDefault(); openReader(m.url, { title: m.title, topicId: id }); } }, m.title), h('div', { class: 'small muted' }, [m.note, 'added ' + new Date(m.added).toLocaleDateString()].filter(Boolean).join(' · '))),
      h('button', { class: 'link-btn', onclick: () => change(d => { d.userMaterials = d.userMaterials.filter(x => x.id !== m.id); }) }, 'remove'))))] : null,
    h('div', { class: 'row gap wrap' }, h('button', { class: 'btn2 sm', onclick: () => addSource(id) }, icon('plus', 16), ' Add a source'), findBtn()),
    h('p', { class: 'small muted' }, G.hasSearchKey() ? 'With a Gemini key that has billing on, the AI searches Google and shows real links. Otherwise it suggests what to search for; it never makes up web addresses.' : 'Your keys cannot search the web, so the AI suggests what to search for and you pick the results. It never makes up web addresses.'),
    found,
    books.length ? [h('div', { class: 'k' }, 'Your books'), h('div', { class: 'mat-list' }, books.map(b => { const pg = pagesOf(b, id); return h('div', { class: 'mat' }, h('span', { class: 'chip' }, b.kind === 'pdf' ? 'PDF' : 'Online'),
      h('div', { class: 'mat-main' }, h('a', { href: '#/books/' + b.id }, b.title), h('div', { class: 'small muted' }, pg ? `This topic: pages ${pg.from}${pg.to ? '–' + pg.to : ''}` : (b.chapters?.[id] || 'No pages set for this topic'))),
      h('div', { class: 'row gap' }, h('button', { class: 'btn2 sm', onclick: () => openBook(b, id) }, pg ? 'Open at page ' + pg.from : 'Open book'), h('button', { class: 'link-btn', onclick: () => setPages(b, id) }, pg ? 'change pages' : 'set pages'))); }))] : null,
    h('div', { class: 'k' }, 'Watch'),
    vids.length ? h('div', { class: 'vid-list' }, vids.map(v => h('div', { class: 'vid' },
      h('button', { class: 'vid-thumb', onclick: () => play(v), 'aria-label': 'Play ' + (v.title || 'video') }, h('img', { src: `https://i.ytimg.com/vi/${v.yt}/mqdefault.jpg`, alt: '', loading: 'lazy' }), icon('play', 26)),
      h('div', { class: 'small' }, h('b', {}, v.title || 'Saved video'), v.note ? h('div', { class: 'muted' }, v.note) : null,
        h('button', { class: 'link-btn', onclick: () => change(d => { d.videos = d.videos.filter(x => x.id !== v.id); }) }, 'remove'))))) : h('p', { class: 'small muted' }, 'No saved videos yet. Search, pick a lecture you trust, and save it here so it plays inside the app.'),
    player,
    h('div', { class: 'row gap wrap' },
      h('a', { class: 'btn2 sm', href: `https://www.youtube.com/results?search_query=${q}+lecture+HCS+UPSC`, target: '_blank', rel: 'noopener' }, icon('search', 16), ' Lectures on YouTube'),
      h('a', { class: 'btn2 sm', href: `https://www.youtube.com/results?search_query=${q}+NCERT`, target: '_blank', rel: 'noopener' }, icon('search', 16), ' NCERT explainers'),
      YT.hasYtKey() ? h('button', { class: 'btn2 sm', onclick: () => findVids(id, n.title, vidOut, play) }, icon('play', 16), ' Find videos here') : null,
      h('button', { class: 'btn sm', onclick: () => saveVideo(id) }, icon('plus', 16), ' Save a video')),
    vidOut,
    YT.hasYtKey() ? null : h('p', { class: 'small muted' }, 'Add a free YouTube key in Settings to see real video results here, with titles, channels and lengths, and play them inside the app.'),
    h('p', { class: 'small muted' }, 'Videos play through YouTube\'s privacy-enhanced player. Search results are YouTube\'s, not checked by the app.'));

  // ---- Order editor ----
  const order = h('section', { class: 'card' }, h('h2', {}, 'Place in the order'),
    h('p', { class: 'small' }, 'Needs first: ', n.prereq.length ? n.prereq.map((p, i) => [i ? ', ' : '', h('a', { href: '#/topic/' + p }, IDX.nodes[p].title), ' ', statusChip(displayStatus(p))]) : 'nothing'),
    h('p', { class: 'small' }, 'Opens next: ', unlocks(id).length ? unlocks(id).map((p, i) => [i ? ', ' : '', h('a', { href: '#/topic/' + p }, IDX.nodes[p].title)]) : 'nothing'),
    h('button', { class: 'btn2 sm', onclick: () => editPrereq(id) }, 'Edit prerequisites'), h('a', { class: 'btn2 sm', href: '#/graph' }, 'See on the map'));

  const mainsCards = mt ? mainsBlock(id, mt) : [];
  // ---- Try it: the interactive for this topic shown right here, not only in the Tools library (update 8) ----
  const mods = EM.MODULES.filter(m => m.topic === id);
  let modI = 0; const tryBox = h('div', {});
  const drawTry = () => { const m = mods[modI]; tryBox.replaceChildren(h('div', { class: 'row between wrap' }, h('b', {}, m.title), h('a', { class: 'small', href: '#/earth/' + m.id }, 'Open the full module with questions')), m.visual()); };
  if (mods.length) drawTry();
  const tryCard = mods.length ? h('section', { class: 'card' }, h('h2', {}, 'Try it'), mods.length > 1 ? h('div', { class: 'tabs wrap' }, mods.map((m, k) => h('button', { class: k === modI ? 'on' : '', onclick: e => { modI = k; e.currentTarget.parentElement.querySelectorAll('button').forEach((b, j) => b.classList.toggle('on', j === k)); drawTry(); } }, m.title))) : null, tryBox) : null;
  const drillCard = hasDrill(id) ? h('section', { class: 'card drill-card' }, h('div', { class: 'row between wrap' }, h('div', {}, h('h2', {}, 'Practice drill'), h('p', { class: 'small muted' }, modeOf(id) === 'practice' ? 'This topic is set to practice first: it opens straight into questions.' : 'Endless questions with a timer, hints and worked solutions.')),
      h('div', { class: 'row gap wrap' }, modeSwitch(id), h('a', { class: 'btn', href: '#/drill/' + id }, 'Start practice')))) : null;
  return [head, ...(drillCard ? [drillCard] : []), ...nudges, h('div', { class: 'grid-topic' }, h('div', { class: 'stack' }, ...mainsCards.slice(0, 1), ...(id.startsWith('cur-') ? [curTopic(id)] : []), harCard, visualCard, ...(tryCard ? [tryCard] : []), ...mainsCards.slice(1), gemCard, notesCard, ...(id.startsWith('cur-') ? [] : [curTopic(id)]).filter(Boolean), ...[exqCard(id)].filter(Boolean)), h('div', { class: 'stack' }, materialsCard, practice, sources, order))];
}

const chunk = (a, k) => { const n = Math.ceil(a.length / k), out = []; for (let i = 0; i < a.length; i += n) out.push(a.slice(i, i + n)); return out; };
// Mains topic: official wording, sub-topic checklist (study aid) and past questions from the student's file.
function mainsBlock(id, mt) {
  const done = S.data.subDone || {};
  const tickN = mt.subs.filter(s => done[s.id]).length;
  const official = h('section', { class: 'card' }, h('div', { class: 'row between wrap' }, h('h2', {}, 'Official syllabus'), h('span', { class: 'chip ok' }, 'HPSC notification, 7 Jan 2026')),
    h('blockquote', { class: 'official' }, mt.officialText || '(see your file)'),
    h('div', { class: 'small muted' }, `Source: your file "${MAINS_SRC.title}", page ${mt.page}. ${MAINS_SRC.notification}.`),
    h('div', { class: 'k' }, `Sub-topics (study aid, not official wording) · ${tickN} of ${mt.subs.length} done`),
    h('div', { class: 'subs' }, mt.subs.map(s => h('label', { class: 'sub-row' }, h('input', { type: 'checkbox', checked: !!done[s.id], onchange: e => { change(d => { d.subDone = { ...(d.subDone || {}) }; if (e.target.checked) d.subDone[s.id] = Date.now(); else delete d.subDone[s.id]; }); if (e.target.checked && mt.subs.every(x => S.data.subDone[x.id]) && st(id) !== 'done') toast('Every sub-topic is ticked. Mark the topic done when you are ready.', 3500); } }),
      h('span', {}, h('b', {}, s.title), s.desc ? h('span', { class: 'muted' }, ' · ' + s.desc) : null), h('span', { class: 'chip ' + (s.q.length >= 5 ? 'warn' : s.q.length ? '' : 'mute') }, s.q.length ? s.q.length + ' PYQ' : 'none found')))));
  // past questions
  const qids = [...new Set(mt.subs.flatMap(s => s.q))];
  const exams = [...new Set(qids.map(i => MAINS_Q[i].exam))].sort();
  let filt = sessionStorage.pyqFilter || 'all', sub = 'all';
  const list = h('div', { class: 'pyq-list' });
  const draw = () => {
    sessionStorage.pyqFilter = filt;
    const shown = qids.map(i => [i, MAINS_Q[i]]).filter(([, q]) => (filt === 'all' || q.exam === filt) && (sub === 'all' || q.sub === sub || q.alsoIn.includes(sub))).sort((a, b) => b[1].year - a[1].year);
    const attempted = S.data.pyqDone || {};
    list.replaceChildren(h('div', { class: 'small muted' }, `${shown.length} question${shown.length === 1 ? '' : 's'}, newest first`), ...shown.slice(0, 60).map(([i, q]) => h('div', { class: 'pyq' + (attempted[i] ? ' done' : '') },
      q.hindi ? h('div', { class: 'muted' }, `Hindi question: the text could not be read cleanly from your file. See page ${q.page} of your PDF.`) : h('div', { class: 'pyq-q pre' }, q.q),
      h('div', { class: 'row gap wrap small' }, h('span', { class: 'chip ' + (q.exam.startsWith('HCS') ? 'ok' : 'info') }, q.tag), q.url ? h('a', { href: q.url + '#page=' + q.page, target: '_blank', rel: 'noopener' }, `${q.host || 'HPSC paper'}, Q${q.no}`) : h('span', { class: 'muted' }, 'page ' + q.page), q.also.length ? h('span', { class: 'muted' }, 'also under ' + q.also.join(', ')) : null,
        h('button', { class: 'link-btn', onclick: () => { change(d => { d.pyqDone = { ...(d.pyqDone || {}), [i]: Date.now() }; }); addNote(id, { title: 'Answer: ' + (q.q || 'Hindi question').slice(0, 70), body: (q.q ? q.q + '\n\n' : '') + 'My answer:\n', src: { type: 'pyq', label: q.tag + (q.url ? ', Q' + q.no : ' (from your syllabus file, p. ' + q.page + ')'), url: q.url } }); } }, attempted[i] ? 'Write again' : 'Write an answer'),
        attempted[i] ? h('span', { class: 'chip ok' }, 'attempted') : null))), shown.length > 60 ? h('p', { class: 'small muted' }, 'Showing 60. Filter by sub-topic to see the rest.') : null);
  };
  draw();
  const pyq = h('section', { class: 'card' }, h('div', { class: 'row between wrap' }, h('h2', {}, `Past year questions (${qids.length})`), h('span', { class: 'small muted' }, `${qids.filter(i => (S.data.pyqDone || {})[i]).length} attempted`)),
    h('div', { class: 'row gap wrap' }, h('select', { 'aria-label': 'Exam', onchange: e => { filt = e.target.value; draw(); } }, h('option', { value: 'all' }, 'All exams'), exams.map(x => h('option', { value: x, selected: filt === x }, x))),
      h('select', { 'aria-label': 'Sub-topic', onchange: e => { sub = e.target.value; draw(); } }, h('option', { value: 'all' }, 'All sub-topics'), mt.subs.filter(s => s.q.length).map(s => h('option', { value: s.id }, s.title + ' (' + s.q.length + ')')))),
    h('p', { class: 'small muted' }, 'Tags are as your file gives them; most are UPSC questions reproduced by InsightsIAS, StudyIQ and others, not official copies. The HCS Mains 2017, 2021 and 2023 GS questions come from the papers on hpsc.gov.in and were sorted into topics by Claude. No answers are given because the official keys could not be checked.'),
    list);
  return [official, pyq];
}

export function addNote(topicId, { title = '', body, src }) {
  change(d => d.notes.unshift({ id: uid(), topicIds: topicId ? [topicId] : [], title, body, src, created: Date.now() }));
  toast('Added to notes.');
}
// Clickable quiz from Gemini's structured questions: instant feedback, score, save the good ones.
export function inlineQuiz(id, qs) {
  const box = h('div', { class: 'inline-quiz' });
  const answers = qs.map(() => null), saved = new Set();
  setContext('quiz:' + id);
  const draw = () => {
    const done = answers.filter(a => a != null).length, right = answers.filter((a, i) => a === qs[i].answer).length;
    box.replaceChildren(h('div', { class: 'row between wrap' }, h('div', { class: 'ai-label' }, G.usedLabel() + ' quiz · made just now, not checked'), h('b', {}, `Score: ${right} / ${done}` + (done < qs.length ? ` (of ${qs.length})` : ''))),
      ...qs.map((q, i) => h('div', { class: 'iq' },
        h('div', { class: 'iq-q' }, h('b', {}, (i + 1) + '. '), q.q, ' ', levelChip(q.level)),
        h('div', { class: 'opts' }, q.options.map((o, k) => h('button', { class: 'opt' + (answers[i] != null ? (k === q.answer ? ' right' : k === answers[i] ? ' wrong' : '') : ''), disabled: answers[i] != null, onclick: () => {
          answers[i] = k; S.data.attempts.push({ qid: 'g_' + i + '_' + Date.now(), topicId: id, correct: k === q.answer, at: Date.now(), gemini: true, level: q.level || null }); save(); recordLevel(id, k === q.answer); if (k !== q.answer) addMistake({ source: 'ai', topicId: id, q: q.q, options: q.options, answer: q.answer, given: k, explain: q.explain, level: q.level }); if (answers.every(a => a != null)) setContext('topic:' + id); draw();
        } }, h('span', { class: 'opt-k' }, 'ABCD'[k]), o))),
        answers[i] != null ? h('div', { class: 'explain' }, h('b', {}, answers[i] === q.answer ? 'Correct. ' : 'Not quite. '), q.explain, q.verify ? h('div', { class: 'small muted' }, 'Check against: ' + q.verify) : null, aiExplain(q, answers[i]),
          h('div', { class: 'row gap' }, saved.has(i) ? h('span', { class: 'chip ok' }, 'Saved to this topic') : h('button', { class: 'btn2 sm', onclick: () => { saveQ(q); saved.add(i); draw(); } }, 'Save to question bank'))) : null)),
      done === qs.length ? h('div', { class: 'row gap wrap' }, h('b', {}, right / qs.length >= 0.8 ? 'Strong result.' : right / qs.length >= 0.6 ? 'Decent. Revise what you missed.' : 'Weak spot: revise, then try again.'),
        h('button', { class: 'btn2 sm', onclick: () => { qs.forEach((q, i) => { if (!saved.has(i)) { saveQ(q); saved.add(i); } }); draw(); } }, 'Save all to question bank'), h('a', { class: 'btn2 sm', href: '#/revision' }, 'Revise now')) : null);
  };
  // saved without a full page redraw, so the quiz stays on screen
  const saveQ = q => { S.data.questions.push({ id: uid(), topicId: id, level: q.level || null, q: q.q, options: q.options, answer: q.answer, explain: q.explain, src: { label: 'AI-made by ' + G.usedLabel() + ', unchecked (' + today() + ')' + (q.verify ? '; check: ' + q.verify : '') }, origin: 'gemini' }); save(); };
  draw();
  return box;
}
function addSource(id) {
  const t = h('input', { placeholder: 'Title' }), u = h('input', { type: 'url', placeholder: 'https://…' }), n = h('input', { placeholder: 'Why it is good (optional)' });
  modal('Add a study source', h('div', { class: 'form' }, t, u, n), [{ label: 'Cancel' }, { label: 'Save', primary: true, on: () => {
    if (!/^https?:\/\//.test(u.value.trim())) { toast('Add a full web address.'); return false; }
    change(d => { d.userMaterials = [...(d.userMaterials || []), { id: uid(), topicId: id, title: t.value.trim() || u.value.trim(), url: u.value.trim(), note: n.value.trim(), origin: 'mine', added: Date.now() }]; });
  } }]);
}
// Sources found with Google Search grounding. Only links that come back in the grounding metadata are shown,
// never addresses written in Gemini's text.
async function findSources(id, box) {
  if (!G.hasKey()) { box.replaceChildren(h('p', { class: 'small' }, 'Add an AI key in Settings first.')); return; }
  const n = node(id);
  box.replaceChildren(h('p', { class: 'small muted' }, 'Searching with Gemini and Google…'));
  const prompt = G.topicContext(id) + '\n\nSearch the web for the best free study sources for this topic for the HCS exam: NCERT chapters, government pages and reports, well-known free lecture series and explainers. Briefly say what each source is good for.';
  try {
    const r = await G.ask(prompt, { search: true, raw: true, system: G.SYSTEM });
    const chunks = (r.grounding?.groundingChunks || []).map(c => c.web).filter(w => w?.uri);
    const uniq = chunks.filter((w, i, a) => a.findIndex(x => (x.title || x.uri) === (w.title || w.uri)) === i);
    if (!uniq.length) { box.replaceChildren(h('p', { class: 'small' }, 'Gemini answered without search results, so there are no checked links to show. Try again, or use the YouTube search buttons.')); return; }
    const supports = r.grounding?.groundingSupports || [];
    const why = idx => supports.filter(s => (s.groundingChunkIndices || []).includes(idx)).map(s => s.segment?.text).filter(Boolean)[0] || '';
    box.replaceChildren(h('div', { class: 'ai-label' }, 'Suggested by Gemini with Google Search, not checked'),
      h('div', { class: 'mat-list' }, uniq.map(w => { const idx = chunks.indexOf(w); const site = w.title || new URL(w.uri).hostname; return h('div', { class: 'mat' }, h('span', { class: 'chip warn' }, site),
        h('div', { class: 'mat-main' }, h('a', { href: w.uri, target: '_blank', rel: 'noopener', onclick: e => { e.preventDefault(); openReader(w.uri, { title: site, topicId: id }); } }, why(idx).slice(0, 140) || site), h('div', { class: 'small muted' }, 'Link from Google Search results')),
        h('button', { class: 'link-btn', onclick: e => { S.data.userMaterials = [...(S.data.userMaterials || []), { id: uid(), topicId: id, title: (why(idx).slice(0, 90) || site) + ' (' + site + ')', url: w.uri, note: 'Suggested by Gemini, not checked', origin: 'gemini', added: Date.now() }]; save(); e.target.replaceWith(h('span', { class: 'chip ok' }, 'Saved')); } }, 'Save')); })),
      h('p', { class: 'small muted' }, 'Links go through Google\'s redirect to the site. Open each and judge it before saving.'));
  } catch (e) {
    // Grounding needs a billing-enabled key. Fall back to search ideas without any addresses from Gemini.
    let ideas = [];
    try { const j = await G.ask(G.topicContext(id) + '\n\nSuggest 5 specific searches the student can run to find the best free study sources for this topic (for example an NCERT book and chapter name, a government report title, a lecture series name). Return JSON {"ideas":[{"what":"short label","query":"search words"}]}. Do not include any web addresses.', { json: true, system: G.SYSTEM }); ideas = (j.ideas || []).filter(x => x.query); } catch {}
    box.replaceChildren(h('p', { class: 'small warn-text' }, e.message),
      ...(ideas.length ? [h('div', { class: 'ai-label' }, 'Instead: what to search for (' + G.usedLabel() + ', not checked)'), h('div', { class: 'mat-list' }, ideas.map(x => h('div', { class: 'mat' }, h('div', { class: 'mat-main' }, h('b', {}, x.what || x.query), h('div', { class: 'row gap wrap small' },
        h('a', { href: 'https://www.google.com/search?q=' + encodeURIComponent(x.query), target: '_blank', rel: 'noopener' }, 'Search Google'), h('a', { href: 'https://www.youtube.com/results?search_query=' + encodeURIComponent(x.query), target: '_blank', rel: 'noopener' }, 'Search YouTube'))))))] : []));
  }
}
function saveVideo(id) {
  const u = h('input', { type: 'url', placeholder: 'Paste a YouTube link' }), t = h('input', { placeholder: 'Title (e.g. lecturer and topic)' }), n = h('input', { placeholder: 'Why it is good (optional)' });
  modal('Save a video to this topic', h('div', { class: 'form' }, u, t, n, h('p', { class: 'small muted' }, 'Share > Copy link in the YouTube app gives a link that works here.')), [{ label: 'Cancel' }, { label: 'Save', primary: true, on: () => {
    const yt = ytId(u.value.trim()); if (!yt) { toast('That does not look like a YouTube video link.'); return false; }
    change(d => { d.videos = [...(d.videos || []), { id: uid(), topicId: id, yt, title: t.value.trim(), note: n.value.trim(), added: Date.now() }]; }); toast('Video saved to this topic.');
  } }]);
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

// ---- Books: open at the pages for this topic (update 6) ----
function pagesOf(b, id) {
  if (b.pages?.[id]?.from) return b.pages[id];
  const m = String(b.chapters?.[id] || '').match(/pages?\s*(\d+)(?:\s*(?:-|–|to)\s*(\d+))?/i);
  return m ? { from: +m[1], to: m[2] ? +m[2] : null } : null;
}
async function openBook(b, id) {
  const pg = pagesOf(b, id);
  if (b.kind === 'pdf') {
    const blob = await fileGet(b.fileId).catch(() => null);
    if (!blob) { toast('The PDF is missing from this device.'); return; }
    openPdf(blob, { title: b.title, bookId: b.id, topicIds: [id], startPage: pg?.from || b.lastPage || 1 });
  } else openReader(b.url + (pg && /\.pdf($|\?)/i.test(b.url) ? '#page=' + pg.from : ''), { title: b.title + (pg ? ', page ' + pg.from : ''), topicId: id });
}
function setPages(b, id) {
  const cur = pagesOf(b, id);
  const from = h('input', { type: 'number', min: 1, value: cur?.from || '', placeholder: 'From page' }), to = h('input', { type: 'number', min: 1, value: cur?.to || '', placeholder: 'To page (optional)' });
  modal('Pages for this topic', h('div', { class: 'form' }, h('p', { class: 'small' }, b.title + ' › ' + IDX.nodes[id].title), from, to, h('p', { class: 'small muted' }, 'Use the page numbers the PDF viewer shows. "Open book" then jumps straight there.')), [{ label: 'Cancel' }, { label: 'Save', primary: true, on: () => {
    const f = parseInt(from.value, 10), t = parseInt(to.value, 10);
    if (!(f > 0)) { toast('Type the first page.'); return false; }
    change(d => { const x = d.books.find(y => y.id === b.id); x.pages = { ...(x.pages || {}), [id]: { from: f, to: t > f ? t : null } }; });
    toast('Saved. Open book now jumps to page ' + f + '.');
  } }]);
}
// ---- Videos found by the student's own YouTube key (update 6) ----
async function findVids(id, title, out, play) {
  out.replaceChildren(h('p', { class: 'small muted' }, 'Searching YouTube…'));
  try {
    const q = title.replace(/\(.*?\)/g, '').trim() + ' ' + (IDX.nodes[id].mains ? 'UPSC mains' : 'UPSC HCS') + ' lecture';
    const vs = await YT.findVideos(q);
    if (!vs.length) { out.replaceChildren(h('p', { class: 'small' }, 'YouTube found no videos for this topic. Try the search buttons.')); return; }
    out.replaceChildren(h('div', { class: 'ai-label' }, 'Found by YouTube search, not checked. Videos from your trusted channels come first.'),
      h('div', { class: 'vid-list' }, vs.map(v => h('div', { class: 'vid' },
        h('button', { class: 'vid-thumb', onclick: () => play({ yt: v.yt, title: v.title }), 'aria-label': 'Play ' + v.title }, h('img', { src: v.thumb, alt: '', loading: 'lazy' }), icon('play', 26), v.length ? h('span', { class: 'vid-len' }, v.length) : null),
        h('div', { class: 'small' }, h('b', {}, v.title), h('div', { class: 'muted' }, v.channel, v.trusted ? [' ', h('span', { class: 'chip ok' }, 'Trusted channel')] : null),
          h('button', { class: 'link-btn', onclick: e => { if ((S.data.videos || []).some(x => x.topicId === id && x.yt === v.yt)) { toast('Already saved.'); return; } S.data.videos = [...(S.data.videos || []), { id: uid(), topicId: id, yt: v.yt, title: v.title, note: v.channel + (v.length ? ' · ' + v.length : '') + ' · found by search ' + today(), added: Date.now() }]; save(); e.currentTarget.replaceWith(h('span', { class: 'muted' }, 'Saved to this topic')); } }, 'Save to topic'))))),
      h('p', { class: 'small muted' }, 'Each search uses about 1% of the free daily YouTube allowance.'));
  } catch (e) { out.replaceChildren(h('p', { class: 'small warn-text' }, e.message)); }
}
