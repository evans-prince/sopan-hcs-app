import { S, IDX, change, uid, today, rebuildIndex, emit, save, daysBetween } from '../state.js';
import { TOOLS } from '../data/tools.js';
import { h, icon, chip, toast, modal, srcLink, md } from '../ui.js';
import * as G from '../gemini.js';
import { topicPicker } from './notes.js';

const SRC_TOOLS = [78, 39, 40, 2, 1, 23, 63];

export function render() {
  const el = h('div', { class: 'page' });
  const draw = () => {
    const pend = S.data.suggestions.filter(s => s.status === 'pending');
    const done = S.data.suggestions.filter(s => s.status !== 'pending').slice(-6).reverse();
    const since = S.data.lastNewsReview ? daysBetween(S.data.lastNewsReview, today()) : null;
    el.replaceChildren(
      h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, 'News and current affairs'), h('h1', {}, 'News, tied to the syllabus'),
        h('p', { class: 'muted' }, 'Save news you read with its link. Tag it to syllabus topics yourself or let the AI suggest tags. Once a month the AI can suggest new current-affairs topics; nothing is added until you approve, and it never changes the order of existing topics.')),
        h('button', { class: 'btn', onclick: () => addNews() }, icon('plus', 16), ' Save a news item')),
      pend.length ? h('section', { class: 'card warn' }, h('h2', {}, `Waiting for your OK (${pend.length})`), pend.map(s => h('div', { class: 'sugg' },
        h('div', {}, h('b', {}, s.kind === 'add-topic' ? 'Add topic: ' + s.title : 'Tag news to: ' + (IDX.nodes[s.topicId]?.title || '')), h('div', { class: 'small' }, 'Under: ' + (IDX.nodes[s.parent]?.title || '')), h('div', { class: 'small muted' }, 'Why: ' + s.reason), s.news?.length ? h('div', { class: 'small muted' }, 'Based on: ' + s.news.map(id => S.data.news.find(n => n.id === id)?.title).filter(Boolean).join('; ')) : null),
        h('div', { class: 'row gap' }, h('button', { class: 'btn sm', onclick: () => approve(s) }, 'Approve'), h('button', { class: 'btn2 sm', onclick: () => { change(d => { d.suggestions.find(x => x.id === s.id).status = 'rejected'; }); draw(); } }, 'Reject'))))) : null,
      h('div', { class: 'grid-2' },
        h('section', { class: 'card' }, h('div', { class: 'row between' }, h('h2', {}, 'Saved news'), h('span', { class: 'small muted' }, S.data.news.length + ' items')),
          S.data.news.length ? h('div', { class: 'list' }, S.data.news.slice(0, 40).map(n => h('div', { class: 'list-row col' },
            h('div', { class: 'row between wrap gap' }, n.url ? h('a', { href: n.url, target: '_blank', rel: 'noopener' }, h('b', {}, n.title)) : h('b', {}, n.title), chip(n.date)),
            n.note ? h('div', { class: 'small' }, n.note) : null,
            h('div', { class: 'row gap wrap' }, (n.topicIds || []).map(t => IDX.nodes[t] ? h('a', { class: 'chip info', href: '#/topic/' + t }, IDX.nodes[t].title) : null), h('button', { class: 'link-btn', onclick: () => addNews(n) }, 'edit'), h('button', { class: 'link-btn', onclick: () => tagWithGemini(n, draw) }, 'suggest tags (AI)'))))) :
            h('p', { class: 'muted' }, 'Nothing saved yet. Read from the sources on the right, then save what matters.')),
        h('div', { class: 'stack' },
          h('section', { class: 'card' }, h('h2', {}, 'Monthly syllabus review'),
            h('p', { class: 'small' }, since == null ? 'Not done yet.' : `Last done ${since} day${since === 1 ? '' : 's'} ago.`),
            h('p', { class: 'small muted' }, 'The AI reads the news you saved in the last 30 days and suggests current-affairs topics worth adding. You approve each one.'),
            h('button', { class: 'btn2', onclick: () => monthly(draw) }, icon('spark', 16), ' Ask the AI for suggestions')),
          h('section', { class: 'card' }, h('h2', {}, 'Where to read'), h('div', { class: 'tool-chips' }, SRC_TOOLS.map(n => TOOLS.find(t => t.n === n)).filter(Boolean).map(t => h('a', { class: 'tool-chip', href: t.url, target: '_blank', rel: 'noopener' }, h('b', {}, '#' + t.n + ' ' + t.name), h('span', { class: 'small muted' }, t.cost), icon('ext', 14))))),
          done.length ? h('section', { class: 'card' }, h('h2', {}, 'Decided'), done.map(s => h('div', { class: 'small' }, chip(s.status === 'approved' ? 'Approved' : 'Rejected', s.status === 'approved' ? 'ok' : 'mute'), ' ', s.title || IDX.nodes[s.topicId]?.title || ''))) : null)));
  };
  draw();
  return { el, title: 'News', crumb: 'News', ctx: 'tool:cur-nat:news' };
}

function addNews(existing) {
  const t = h('input', { placeholder: 'Headline', value: existing?.title || '' }), u = h('input', { type: 'url', placeholder: 'Link (source)', value: existing?.url || '' });
  const d = h('input', { type: 'date', value: existing?.date || today() }), n = h('textarea', { rows: 3, placeholder: 'Why it matters for the exam (optional)' }, existing?.note || '');
  const tp = topicPicker(existing?.topicIds || []);
  modal(existing ? 'Edit news item' : 'Save a news item', h('div', { class: 'form' }, t, u, d, n, h('details', { open: !!existing }, h('summary', {}, 'Syllabus topics'), tp.el)), [{ label: 'Cancel' }, { label: 'Save', primary: true, on: () => {
    if (!t.value.trim()) return false;
    const rec = { id: existing?.id || uid(), title: t.value.trim(), url: u.value.trim(), date: d.value, note: n.value.trim(), topicIds: tp.get() };
    change(x => { x.news = x.news.filter(y => y.id !== rec.id); x.news.unshift(rec); });
  } }]);
}
const topicList = () => IDX.topics.map(t => `${t}: ${IDX.nodes[t].title} (in ${IDX.nodes[IDX.nodes[t].path[1]].title})`).join('\n');
async function tagWithGemini(n, redraw) {
  if (!G.hasKey()) { toast('Add an AI key in Settings first.'); return; }
  toast('Asking the AI assistant…');
  try {
    const j = await G.ask(`HCS exam syllabus topics (id: title):\n${topicList()}\n\nNews item: "${n.title}" ${n.note ? '- ' + n.note : ''}\nWhich 1-3 topic ids does this news belong to? Return JSON {"topicIds":[""],"reason":""}`, { json: true, system: G.SYSTEM });
    const ids = (j.topicIds || []).filter(id => IDX.nodes[id]);
    if (!ids.length) { toast('The AI found no matching topic.'); return; }
    modal('The AI suggests these topics', h('div', {}, h('ul', {}, ids.map(id => h('li', {}, IDX.nodes[id].title))), h('p', { class: 'small muted' }, j.reason || '')), [{ label: 'Cancel' }, { label: 'Use these tags', primary: true, on: () => { change(d => { const x = d.news.find(y => y.id === n.id); x.topicIds = [...new Set([...(x.topicIds || []), ...ids])]; }); redraw(); } }]);
  } catch (e) { toast(e.message, 4000); }
}
async function monthly(redraw) {
  if (!G.hasKey()) { toast('Add an AI key in Settings first.'); return; }
  const recent = S.data.news.filter(n => daysBetween(n.date, today()) <= 31);
  if (!recent.length) { toast('Save some news from the last month first.'); return; }
  toast('Asking the AI assistant…');
  try {
    const secs = ['cur'].concat(IDX.children['m-gs2'] ? ['m-gs2', 'm-gs3'] : []);
    const j = await G.ask(`The student keeps a syllabus for the HCS exam. Current-affairs topics now:\n${IDX.children.cur.map(t => '- ' + IDX.nodes[t].title).join('\n')}\n\nNews he saved this month:\n${recent.map(n => `[${n.id}] ${n.date}: ${n.title}${n.note ? ' - ' + n.note : ''}`).join('\n')}\n\nSuggest up to 3 NEW current-affairs topics that this news shows are likely exam-worthy and that are not already covered. Only suggest if well justified. Return JSON {"suggestions":[{"title":"short topic title","reason":"one sentence","news":["news ids it is based on"]}]}`, { json: true, system: G.SYSTEM });
    const ss = (j.suggestions || []).filter(s => s.title);
    change(d => { d.lastNewsReview = today(); ss.forEach(s => d.suggestions.push({ id: uid(), kind: 'add-topic', title: s.title, parent: 'cur', reason: s.reason || '', news: (s.news || []).filter(id => d.news.some(n => n.id === id)), status: 'pending', at: today() })); });
    toast(ss.length ? `${ss.length} suggestion(s) are waiting for your OK.` : 'The AI had no new topics to suggest.', 3500);
    redraw();
  } catch (e) { toast(e.message, 4000); }
}
function approve(s) {
  if (s.kind === 'add-topic') {
    const id = 'ca-' + uid().slice(0, 6);
    S.data.syllabusEdits.added.push({ id, parent: s.parent, title: s.title, official: false, prereq: [], est: 45, news: true, addedFrom: 'gemini-suggestion', addedAt: today() });
    s.status = 'approved'; s.topicAdded = id;
    rebuildIndex(); save(); emit();
    toast('Added to Current events. The order of existing topics is unchanged.');
  }
}
