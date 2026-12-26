import { S, IDX, change, uid, today } from '../state.js';
import { h, icon, chip, toast, modal } from '../ui.js';
import { EXAMPLES, QUOTES, PEOPLE, PAPERS, QUOTES_CHECKED } from '../data/examples.js';
import * as G from '../gemini.js';

// Examples & quotes for Mains answers (update 15). A checked starter bank, search across everything, browse quotes by
// person, paper and theme, ask the AI for more (labelled AI-suggested, never marked checked), save items to
// "My examples & quotes" tagged to topics, see them on the topic page and insert them while writing an answer.

const mine = () => S.data.myExq || [];
const norm = s => String(s || '').toLowerCase();
const words = q => norm(q).split(/[^a-z0-9]+/).filter(w => w.length > 2 && !['the', 'and', 'from', 'for', 'with'].includes(w));
function score(item, q) {
  const hay = norm([item.title, item.text, item.by, item.from, item.kind, item.use, ...(item.tags || []), ...(item.themes || []), ...(item.points || []), ...(item.topics || []).map(t => IDX.nodes[t]?.title)].join(' '));
  const ws = words(q); if (!ws.length) return 1;
  return ws.reduce((s, w) => s + (hay.includes(w) ? 1 : hay.includes(w.replace(/s$/, '')) ? 1 : 0), 0) / ws.length;
}
const matches = (list, q) => list.map(x => [score(x, q), x]).filter(([s]) => s >= 0.5).sort((a, b) => b[0] - a[0]).map(x => x[1]);
const isSaved = id => mine().some(m => m.ref === id);
function save(item, kind, topics) {
  if (item.id && isSaved(item.id)) { toast('Already saved.'); return; }
  change(d => { (d.myExq ||= []).unshift({ id: uid(), ref: item.id || null, kind, ai: !!item.ai, title: item.title || '', text: item.text || '', by: item.by || '', from: item.from || '', points: item.points || [], src: item.src || null, topics: topics || item.topics || [], savedAt: today() }); });
  toast('Saved to My examples & quotes.');
}
const topicName = id => IDX.nodes[id]?.title || id;
const statusChip = q => q.ai ? chip('AI-suggested: check before using', 'warn') : q.status === 'sourced' ? chip('Sourced', 'ok') : q.status === 'secondary' ? chip('Source: a later book', 'info') : chip(q.status || '', 'info');
export const asText = it => it.kind === 'quote' || it.text ? `"${it.text}" (${it.by}${it.from ? ', ' + it.from : ''})` : `${it.title}: ${(it.points || []).join(' ')}`;

function exampleCard(e, { onSave } = {}) {
  return h('article', { class: 'exq' },
    h('div', { class: 'row between wrap' }, h('b', {}, e.title), h('span', { class: 'row gap' }, chip(e.kind || 'Example', 'info'), e.ai ? chip('AI-suggested: check before using', 'warn') : null)),
    h('ul', { class: 'small' }, (e.points || []).map(p => h('li', {}, p))),
    e.use ? h('p', { class: 'small muted' }, 'Use it for: ' + e.use) : null,
    (e.topics || []).length ? h('p', { class: 'small' }, 'Fits: ', e.topics.filter(t => IDX.nodes[t]).map((t, i) => [i ? ', ' : '', h('a', { href: '#/topic/' + t }, topicName(t))])) : null,
    h('div', { class: 'row between wrap' },
      e.src?.url ? h('a', { class: 'small', href: e.src.url, target: '_blank', rel: 'noopener' }, e.src.label + (e.src.checked ? ', copy dated ' + e.src.checked : ''), ' ', icon('ext', 12)) : h('span', { class: 'small muted' }, e.ai ? 'No checked source: find one before you use it.' : ''),
      h('span', { class: 'row gap' }, copyBtn(e, 'example'), onSave !== false ? h('button', { class: 'btn2 sm', disabled: e.id && isSaved(e.id), onclick: () => save(e, 'example') }, e.id && isSaved(e.id) ? 'Saved' : 'Save') : null)));
}
function quoteCard(q, { onSave } = {}) {
  return h('article', { class: 'exq quote' },
    h('blockquote', {}, q.text.split('\n').map((l, i) => [i ? h('br') : null, l])),
    h('div', { class: 'small' }, h('b', {}, q.by), q.from ? ' · ' + q.from : ''),
    h('div', { class: 'row gap wrap' }, statusChip(q), ...(q.papers || []).map(p => chip(PAPERS[p] || p)), ...(q.themes || []).slice(0, 4).map(t => h('span', { class: 'small muted' }, '#' + t))),
    q.note ? h('p', { class: 'small muted' }, q.note) : null,
    h('div', { class: 'row between wrap' },
      q.src?.url ? h('a', { class: 'small', href: q.src.url, target: '_blank', rel: 'noopener' }, (q.src.label || 'Source') + (q.ai ? '' : ', checked ' + (q.src.checked || QUOTES_CHECKED)), ' ', icon('ext', 12)) : h('span', { class: 'small warn-text' }, q.ai ? 'AI often gets quotes and who said them wrong. Find the original before using it.' : ''),
      h('span', { class: 'row gap' }, copyBtn(q, 'quote'), onSave !== false ? h('button', { class: 'btn2 sm', disabled: q.id && isSaved(q.id), onclick: () => save(q, 'quote') }, q.id && isSaved(q.id) ? 'Saved' : 'Save') : null)));
}
function copyBtn(it, kind) {
  return h('button', { class: 'link-btn small', onclick: async () => { try { await navigator.clipboard.writeText(asText({ ...it, kind })); toast('Copied.'); } catch { toast('Copy did not work here.'); } } }, 'Copy');
}

async function askAI(q, out) {
  if (!q.trim()) { toast('Type a topic first, for example "earthquake".'); return; }
  out.replaceChildren(h('p', { class: 'small muted' }, 'Asking the AI assistant…'));
  const prompt = `For a Haryana Civil Services Mains answer on "${q}", suggest up to 5 examples (case studies, government schemes, laws, committees or reports, data points, Haryana or India examples, international frameworks) and up to 4 quotes by well-known people. For each example give a title and 2 or 3 short factual points with years. For each quote give the exact words, who said it and the original work, speech or letter with year. Only include quotes you are confident are genuine and correctly attributed; if unsure, leave it out. Return JSON {"examples":[{"title":"","points":[""]}],"quotes":[{"text":"","by":"","from":""}]}.`;
  try {
    let j, links = [];
    if (G.hasSearchKey()) {
      try { const r = await G.ask(prompt + ' Use Google Search to check each item.', { search: true, raw: true, system: G.SYSTEM }); links = (r.grounding?.groundingChunks || []).map(c => c.web).filter(w => w?.uri).slice(0, 8); j = JSON.parse((r.text.match(/\{[\s\S]*\}/) || ['{}'])[0]); } catch (e) { j = null; }
    }
    if (!j) j = await G.ask(prompt, { json: true, system: G.SYSTEM });
    const ex = (j.examples || []).filter(e => e.title).map(e => ({ ...e, ai: true, kind: 'AI-suggested example', points: e.points || [] }));
    const qs = (j.quotes || []).filter(x => x.text && x.by).map(x => ({ ...x, ai: true, kind: 'quote' }));
    out.replaceChildren(
      h('div', { class: 'ai-label' }, (G.usedLabel?.() || 'AI') + (links.length ? ' with Google Search' : '') + ' · AI-suggested, check before using. These are never marked as checked.'),
      h('p', { class: 'small warn-text' }, 'AI often misquotes people or gives a quote to the wrong person, and can get figures wrong. Find each one in an official source before you write it in the exam.'),
      ...ex.map(e => exampleCard(e)), ...qs.map(x => quoteCard(x)),
      links.length ? h('div', {}, h('b', { class: 'small' }, 'Pages the search used'), h('ul', { class: 'small' }, links.map(w => h('li', {}, h('a', { href: w.uri, target: '_blank', rel: 'noopener' }, w.title || w.uri))))) : null,
      !ex.length && !qs.length ? h('p', { class: 'small muted' }, 'The AI gave nothing usable. Try other words.') : null);
  } catch (e) { out.replaceChildren(h('p', { class: 'small warn-text' }, e.message)); }
}

export function render([tab, arg]) {
  const el = h('div', { class: 'page' });
  let mode = ['examples', 'quotes', 'mine'].includes(tab) ? tab : 'search', q = tab === 'search' && arg ? decodeURIComponent(arg) : '', person = '', paper = '';
  if (tab === 'topic' && arg) { mode = 'search'; q = topicName(arg); }
  const body = h('div', { class: 'stack' }), aiOut = h('div', { class: 'stack' });
  const input = h('input', { type: 'search', placeholder: 'Search a topic or phrase, e.g. earthquake, disaster from earthquake, women, corruption', value: q, 'aria-label': 'Search examples and quotes', oninput: e => { q = e.target.value; draw(); } });
  const tabs = () => h('div', { class: 'tabs wrap', role: 'tablist' }, [['search', 'Search all'], ['examples', `Examples (${EXAMPLES.length})`], ['quotes', `Quotes (${QUOTES.length})`], ['mine', `My examples & quotes (${mine().length})`]].map(([k, l]) => h('button', { role: 'tab', 'aria-selected': mode === k, class: mode === k ? 'on' : '', onclick: () => { mode = k; draw(); } }, l)));
  const tabBox = h('div', {});
  function draw() {
    tabBox.replaceChildren(tabs());
    if (mode === 'search') {
      const ex = q.trim() ? matches(EXAMPLES, q) : [], qs = q.trim() ? matches(QUOTES, q) : [];
      body.replaceChildren(
        !q.trim() ? h('p', { class: 'muted' }, 'Type a topic to see examples and quotes from the checked bank, or ask the AI for more.') : null,
        q.trim() ? h('h2', {}, `Examples (${ex.length})`) : null, ...ex.map(e => exampleCard(e)),
        q.trim() ? h('h2', {}, `Quotes (${qs.length})`) : null, ...qs.map(x => quoteCard(x)),
        q.trim() && !ex.length && !qs.length ? h('p', { class: 'small muted' }, 'Nothing in the checked bank matches yet. Try a broader word, or ask the AI below.') : null,
        h('section', { class: 'card' }, h('h2', {}, 'Ask the AI for more'),
          G.hasKey() ? h('button', { class: 'btn2 sm', onclick: () => askAI(q, aiOut) }, icon('spark', 16), ' Suggest examples and quotes for this') : h('p', { class: 'small' }, 'Add an AI key in ', h('a', { href: '#/settings' }, 'Settings'), ' to ask the AI.'),
          h('p', { class: 'small muted' }, G.hasSearchKey() ? 'Your Gemini key can search Google if billing is on; the pages it used are listed.' : 'Your keys cannot search the web, so check every suggestion yourself.'), aiOut));
    }
    if (mode === 'examples') { const list = q.trim() ? matches(EXAMPLES, q) : EXAMPLES; body.replaceChildren(...list.map(e => exampleCard(e))); }
    if (mode === 'quotes') {
      let list = q.trim() ? matches(QUOTES, q) : QUOTES; if (person) list = list.filter(x => x.by === person); if (paper) list = list.filter(x => (x.papers || []).includes(paper));
      body.replaceChildren(
        h('div', { class: 'set-chips' }, h('button', { class: 'chip ' + (!person ? 'info' : ''), onclick: () => { person = ''; draw(); } }, 'Everyone'), PEOPLE.map(p => h('button', { class: 'chip ' + (person === p ? 'info' : ''), onclick: () => { person = p; draw(); } }, `${p} (${QUOTES.filter(x => x.by === p).length})`))),
        h('div', { class: 'set-chips' }, h('button', { class: 'chip ' + (!paper ? 'info' : ''), onclick: () => { paper = ''; draw(); } }, 'All papers'), Object.entries(PAPERS).map(([k, l]) => h('button', { class: 'chip ' + (paper === k ? 'info' : ''), onclick: () => { paper = k; draw(); } }, l))),
        ...list.map(x => quoteCard(x)), !list.length ? h('p', { class: 'small muted' }, 'No quotes match.') : null,
        h('p', { class: 'small muted' }, 'Sourced: the quote page gives the original speech, book or journal and date. Source: a later book: the quote page cites a later book, so find the original before quoting it word for word. Quotes found only as "attributed" or "disputed" are left out. Sardar Patel, Sri Aurobindo and others are not in the bank yet because their quote pages could not be opened to check; ask the AI and verify, or add your own.'));
    }
    if (mode === 'mine') {
      const list = q.trim() ? matches(mine(), q) : mine();
      body.replaceChildren(addOwn(), ...list.map(m => h('div', { class: 'exq-wrap' }, m.kind === 'quote' ? quoteCard(m, { onSave: false }) : exampleCard(m, { onSave: false }), savedTools(m))), !mine().length ? h('p', { class: 'small muted' }, 'Nothing saved yet. Save items from the bank or the AI, or add your own.') : null);
    }
  }
  el.append(h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, 'Mains answer writing'), h('h1', {}, 'Examples & quotes'),
    h('p', { class: 'muted' }, 'Case studies, schemes, laws, frameworks, Haryana examples and quotes to strengthen your answers. Every item in the bank links its source; anything from the AI is marked AI-suggested.'))),
    input, tabBox, body);
  draw();
  return { el, title: 'Examples & quotes', crumb: 'Examples & quotes', ctx: 'tool:mains:examples' };
}

const mainsTopics = () => IDX.topics.filter(t => IDX.nodes[t].mains || /^mn-/.test(t));
function savedTools(m) {
  const sel = h('select', { 'aria-label': 'Add a topic' }, h('option', { value: '' }, 'Tag a topic…'), mainsTopics().map(t => h('option', { value: t }, topicName(t))));
  sel.onchange = () => { if (!sel.value) return; change(d => { const x = d.myExq.find(y => y.id === m.id); if (x && !x.topics.includes(sel.value)) x.topics.push(sel.value); }); };
  return h('div', { class: 'row gap wrap small' }, 'Topics: ', (m.topics || []).length ? m.topics.map(t => h('span', { class: 'chip' }, topicName(t), h('button', { class: 'link-btn', 'aria-label': 'Remove topic', onclick: () => change(d => { const x = d.myExq.find(y => y.id === m.id); x.topics = x.topics.filter(z => z !== t); }) }, ' ×'))) : h('span', { class: 'muted' }, 'none'), sel,
    h('button', { class: 'link-btn small', onclick: () => change(d => { d.myExq = d.myExq.filter(y => y.id !== m.id); }) }, 'Remove'));
}
function addOwn() {
  const kind = h('select', { 'aria-label': 'Kind' }, h('option', { value: 'example' }, 'Example'), h('option', { value: 'quote' }, 'Quote'));
  const t = h('input', { placeholder: 'Title (example) or who said it (quote)' }), body = h('textarea', { rows: 3, placeholder: 'The example points, or the exact words of the quote' }), src = h('input', { placeholder: 'Source link or book (needed to trust it later)' });
  return h('details', { class: 'card' }, h('summary', {}, 'Add your own'), h('div', { class: 'stack' }, kind, t, body, src,
    h('button', { class: 'btn sm', onclick: () => { if (!t.value.trim() || !body.value.trim()) { toast('Fill in the title and the text.'); return; } const isQ = kind.value === 'quote';
      change(d => { (d.myExq ||= []).unshift({ id: uid(), ref: null, kind: kind.value, own: true, title: isQ ? '' : t.value.trim(), by: isQ ? t.value.trim() : '', text: isQ ? body.value.trim() : '', points: isQ ? [] : body.value.trim().split(/\n+/), from: '', src: src.value.trim() ? { label: src.value.trim(), url: /^https?:/.test(src.value.trim()) ? src.value.trim() : '' } : null, topics: [], savedAt: today() }); }); toast('Added.'); } }, 'Add')));
}

// Card for the topic page: saved items on this topic plus bank items that fit it.
export function topicCard(id) {
  const saved = mine().filter(m => (m.topics || []).includes(id)), bank = EXAMPLES.filter(x => x.topics.includes(id));
  if (!saved.length && !bank.length && !/^mn-/.test(id)) return null;
  return h('section', { class: 'card' }, h('div', { class: 'row between' }, h('h2', {}, 'Examples & quotes'), h('a', { class: 'small', href: '#/examples/topic/' + id }, 'Find more')),
    saved.length ? h('ul', { class: 'small' }, saved.map(m => h('li', {}, m.kind === 'quote' ? `"${m.text.slice(0, 90)}${m.text.length > 90 ? '…' : ''}" (${m.by})` : m.title, m.ai ? ' · AI-suggested' : ''))) : null,
    bank.length ? h('p', { class: 'small muted' }, `${bank.length} checked ${bank.length === 1 ? 'item fits' : 'items fit'} this topic: `, bank.slice(0, 4).map((b, i) => [i ? '; ' : '', b.title || b.by])) : null,
    !saved.length && !bank.length ? h('p', { class: 'small muted' }, 'Nothing saved for this topic yet.') : null);
}

// Picker for answer writing: choose a saved or bank item and insert it at the cursor.
export function insertPicker(onPick, topicId) {
  let q = topicId ? '' : '';
  const list = h('div', { class: 'stack exq-pick' });
  const fill = () => {
    const pool = [...mine().map(m => ({ ...m, _saved: true })), ...EXAMPLES.map(e => ({ ...e, kind: 'example' })), ...QUOTES.map(x => ({ ...x, kind: 'quote' }))];
    let items = q.trim() ? matches(pool, q) : pool.filter(x => x._saved || (topicId && (x.topics || []).includes(topicId)));
    if (!q.trim() && !items.length) items = pool.slice(0, 12);
    list.replaceChildren(...items.slice(0, 30).map(it => h('button', { class: 'feat-item', onclick: () => { onPick(asText(it)); close(); } }, h('b', {}, it.kind === 'quote' ? it.by : it.title), ' ', h('span', { class: 'small muted' }, it.kind === 'quote' ? '"' + it.text.slice(0, 80) + (it.text.length > 80 ? '…"' : '"') : (it.points || [])[0]?.slice(0, 80) || ''), it._saved ? h('span', { class: 'small' }, ' · saved') : null, it.ai ? h('span', { class: 'small warn-text' }, ' · AI-suggested') : null)));
    if (!items.length) list.append(h('p', { class: 'small muted' }, 'Nothing matches.'));
  };
  const inp = h('input', { type: 'search', placeholder: 'Search your saved items and the bank', oninput: e => { q = e.target.value; fill(); } });
  fill();
  const close = modal('Insert an example or quote', h('div', {}, inp, list, h('p', { class: 'small muted' }, 'It goes in at the cursor with who said it and where. Check AI-suggested items first.')));
}
