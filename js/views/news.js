import { S, IDX, change, uid, today, rebuildIndex, emit, save, daysBetween } from '../state.js';
import { TOOLS } from '../data/tools.js';
import { h, icon, chip, toast, modal, srcLink, md } from '../ui.js';
import * as G from '../gemini.js';
import { topicPicker } from './notes.js';
import { inlineQuiz } from './topic.js';
import { openReader } from '../reader.js';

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
      board(),
      aiWeek(),
      magazines(),
      pend.length ? h('section', { class: 'card warn' }, h('h2', {}, `Waiting for your OK (${pend.length})`), pend.map(s => h('div', { class: 'sugg' },
        h('div', {}, h('b', {}, s.kind === 'add-topic' ? 'Add topic: ' + s.title : 'Tag news to: ' + (IDX.nodes[s.topicId]?.title || '')), h('div', { class: 'small' }, 'Under: ' + (IDX.nodes[s.parent]?.title || '')), h('div', { class: 'small muted' }, 'Why: ' + s.reason), s.news?.length ? h('div', { class: 'small muted' }, 'Based on: ' + s.news.map(id => S.data.news.find(n => n.id === id)?.title).filter(Boolean).join('; ')) : null),
        h('div', { class: 'row gap' }, h('button', { class: 'btn sm', onclick: () => approve(s) }, 'Approve'), h('button', { class: 'btn2 sm', onclick: () => { change(d => { d.suggestions.find(x => x.id === s.id).status = 'rejected'; }); draw(); } }, 'Reject'))))) : null,
      h('div', { class: 'grid-2' },
        h('section', { class: 'card' }, h('div', { class: 'row between' }, h('h2', {}, 'Saved news'), h('span', { class: 'small muted' }, S.data.news.length + ' items')),
          S.data.news.length ? h('div', { class: 'list' }, S.data.news.slice(0, 40).map(n => h('div', { class: 'list-row col' },
            h('div', { class: 'row between wrap gap' }, n.url ? h('a', { href: n.url, target: '_blank', rel: 'noopener' }, h('b', {}, n.title)) : h('b', {}, n.title), chip(n.date)),
            n.note ? h('div', { class: 'small' }, n.note) : null,
            h('div', { class: 'ai-slot' }),
            h('div', { class: 'row gap wrap' }, (n.topicIds || []).map(t => IDX.nodes[t] ? h('a', { class: 'chip info', href: '#/topic/' + t }, IDX.nodes[t].title) : null), h('button', { class: 'link-btn', onclick: () => addNews(n) }, 'edit'), h('button', { class: 'link-btn', onclick: () => tagWithGemini(n, draw) }, 'suggest tags (AI)'), G.hasKey() ? [h('button', { class: 'link-btn', onclick: e => ai({ title: n.title, source: n.url ? new URL(n.url).hostname : 'saved', date: n.date }, 'explain', e.currentTarget.closest('.list-row').querySelector('.ai-slot')) }, 'explain for HCS'), h('button', { class: 'link-btn', onclick: e => ai({ title: n.title, source: n.url ? new URL(n.url).hostname : 'saved', date: n.date }, 'quiz', e.currentTarget.closest('.list-row').querySelector('.ai-slot')) }, '5 questions')] : null, h('button', { class: 'link-btn', onclick: () => { change(d => d.notes.unshift({ id: uid(), title: 'News: ' + n.title, body: (n.note || '') + (n.url ? '\n\n' + n.url : ''), topicIds: n.topicIds || [], src: { type: 'news', label: (n.url ? new URL(n.url).hostname : 'news') + ', ' + n.date, url: n.url || '' }, created: Date.now() })); toast('Added to your notes.'); } }, 'add to notes'))))) :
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

// ---- Current affairs board (update 12): no fetching and no server work. Links to established free sources'
// own daily, weekly and monthly pages; they open in the in-app reader. "Listed" = his checked tool list (Works);
// "found" = address found by web search on 26 Dec 2026 but not opened from here; "opened" = opened on 26 Dec 2026.
const BOARD = [
  ['Daily', [
    ['PIB press releases', 'https://pib.gov.in', 'Official government releases', 'listed'],
    ['The Hindu', 'https://www.thehindu.com', 'Daily newspaper: use its menu for National news, Editorial (under Opinion) and its explainers. Many articles need a subscription, and the site may only open outside the app.', 'named'],
    ['Drishti IAS: daily news analysis', 'https://www.drishtiias.com/current-affairs-news-analysis-editorials', 'News and editorials explained for exams', 'found'],
    ['InsightsIAS: current affairs 2026', 'https://www.insightsonindia.com/category/current-affairs-2026/', 'Daily current affairs and PIB summaries. This is the 2026 page; from January look for the 2027 one on the same site.', 'found'],
    ['GKToday: current affairs', 'https://www.gktoday.in/current-affairs/', 'Short one-line daily items, good for Prelims', 'found'],
    ['PMF IAS', 'https://pmfias.com', 'Current affairs and static notes', 'listed']]],
  ['Weekly', [
    ['Sansad TV', 'https://sansadtv.nic.in', 'Parliament proceedings and explainers', 'listed'],
    ['InsightsIAS: current affairs downloads', 'https://www.insightsonindia.com/current-affairs-downloads/', 'Weekly and monthly compilations', 'found']]],
  ['Monthly', [
    ['Vision IAS: monthly magazine archive', 'https://visionias.in/current-affairs/monthly-magazine/archive', 'Free monthly current-affairs magazine', 'found'],
    ['PRS Monthly Policy Review', 'https://www.prsindia.org/policy-review/monthly-policy-review', 'Bills, policies and court rulings each month', 'opened']]],
  ['Haryana', [
    ['Chronicle India: Haryana current affairs (Hindi)', 'https://www.chronicleindia.in/hindi/current-affairs/haryana', 'Haryana news in Hindi', 'found'],
    ['GKToday: Haryana GK for HCS', 'https://gktoday.in/gk/haryana-general-knowledge-for-hcs-examinations', 'Haryana facts and quizzes', 'listed'],
    ['Economic Survey of Haryana', 'https://esaharyana.gov.in/document-category/economic-survey-of-haryana-english', 'Yearly, official', 'listed'],
    ['PRS: Haryana Budget Analysis 2026-27', 'https://prsindia.org/budgets/states/haryana-budget-analysis-2026-27', 'This year\'s state budget explained', 'listed']]],
];
const CHECK = { named: 'main site, added at your request; not opened from the build machine', listed: 'in your checked tool list', found: 'address found by search on 26 Dec 2026', opened: 'opened on 26 Dec 2026' };
function board() {
  let tab = sessionStorage.caTab || 'Daily';
  const box = h('section', { class: 'card' });
  const draw = () => {
    const list = BOARD.find(b => b[0] === tab)[1];
    box.replaceChildren(h('div', { class: 'row between wrap' }, h('h2', {}, 'Current affairs sources'), h('div', { class: 'tabs' }, BOARD.map(([t]) => h('button', { class: tab === t ? 'on' : '', onclick: () => { tab = sessionStorage.caTab = t; draw(); } }, t)))),
      h('div', { class: 'list' }, list.map(([name, url, what, chk]) => h('div', { class: 'news-row' },
        h('div', {}, h('a', { href: url, target: '_blank', rel: 'noopener', onclick: e => { e.preventDefault(); openReader(url, { title: name }); } }, name), ' ', h('a', { class: 'small', href: url, target: '_blank', rel: 'noopener', title: 'Open outside the app' }, icon('ext', 12)),
          h('div', { class: 'small muted' }, what + ' · ' + CHECK[chk]))))),
      h('p', { class: 'small muted' }, 'These sites run their own pages; some may not open inside the app, so use the arrow to open them outside. When you read something useful, press "Save a news item" above and link it to your syllabus topics.'));
  };
  draw(); return box;
}
// AI: this week's current affairs. With a billing Gemini key it searches Google and shows real links;
// other keys cannot know recent news, so they only suggest what to look up.
function aiWeek() {
  const out = h('div', {});
  return h('section', { class: 'card' }, h('h2', {}, 'Ask the AI'),
    G.hasKey() ? h('button', { class: 'btn2 sm', onclick: () => aiNews(out) }, icon('spark', 16), ' This week\'s HCS current affairs') : h('p', { class: 'small' }, 'Add an AI key in ', h('a', { href: '#/settings' }, 'Settings'), ' to ask the AI about current affairs.'),
    h('p', { class: 'small muted' }, G.hasSearchKey() ? 'Your Gemini key can search Google if billing is on; then only links from the search are shown.' : 'Your keys cannot search the web, so the AI lists things to look up and never states recent events as fact.'), out);
}
async function aiNews(out) {
  out.replaceChildren(h('p', { class: 'small muted' }, 'Asking the AI assistant…'));
  const ask = 'List the most important Indian and Haryana current affairs of the last 7 days for an HCS (Haryana Civil Services) aspirant, grouped by subject, one line each with why it matters.';
  try {
    if (G.hasSearchKey()) {
      try {
        const r = await G.ask(ask + ' Use Google Search and only include items you found.', { search: true, raw: true, system: G.SYSTEM });
        const links = (r.grounding?.groundingChunks || []).map(c => c.web).filter(w => w?.uri).slice(0, 8);
        out.replaceChildren(h('div', { class: 'ai-label' }, G.usedLabel() + ' with Google Search · check each item'), h('div', { class: 'md small', html: md(r.text) }), links.length ? h('ul', { class: 'small' }, links.map(w => h('li', {}, h('a', { href: w.uri, target: '_blank', rel: 'noopener' }, w.title || 'source')))) : null);
        return;
      } catch (e) { /* no grounding on this key: fall back to suggestions */ }
    }
    const t = await G.ask('You cannot see recent news. For an HCS aspirant, list 8 areas of Indian and Haryana current affairs worth checking this week (schemes, budgets, reports, appointments, environment, science), each with a search phrase to type into a news site. Do not state any recent event as fact.', { system: G.SYSTEM });
    out.replaceChildren(h('div', { class: 'ai-label' }, G.usedLabel() + ' · without web search, so these are things to look up, not news'), h('div', { class: 'md small', html: md(t) }));
  } catch (e) { out.replaceChildren(h('p', { class: 'small warn-text' }, e.message)); }
}
async function ai(i, kind, out) {
  out.replaceChildren(h('p', { class: 'small muted' }, 'Asking the AI assistant…'));
  const base = `News headline (${i.source}, ${i.date}): "${i.title}". The AI only has this headline, not the article.`;
  try {
    if (kind === 'explain') { const t = await G.ask(base + '\nExplain briefly why this could matter for the HCS (Haryana Civil Services) exam: the background, the static syllabus link, and 2 facts worth remembering. Say plainly if the headline is too thin to tell.', { system: G.SYSTEM }); out.replaceChildren(h('div', { class: 'ai-label' }, G.usedLabel() + ' · from the headline only, check the article'), h('div', { class: 'md small', html: md(t) })); }
    if (kind === 'topics') { const j = await G.ask(base + `\nHCS syllabus topics (id: title):\n${topicList()}\nWhich 1-3 topic ids does it relate to? Reply JSON {"topicIds":[], "reason":""}.`, { json: true }); const ids = (j.topicIds || []).filter(x => IDX.nodes[x]); out.replaceChildren(h('div', { class: 'small' }, ids.length ? ['Related topics: ', ids.map((x, k) => [k ? ', ' : '', h('a', { href: '#/topic/' + x }, IDX.nodes[x].title)]), j.reason ? h('div', { class: 'muted' }, j.reason) : null] : 'No clear syllabus topic.')); }
    if (kind === 'quiz') { const j = await G.ask(base + '\nWrite 5 exam-style multiple-choice questions (4 options each, one correct, answer as the 0-based index) on the static background of this news, not on details only the article has.', { json: true, schema: G.QUIZ_SCHEMA, system: G.SYSTEM }); const qs = G.cleanQuiz(j); if (!qs.length) throw new Error('The AI did not return usable questions.'); out.replaceChildren(inlineQuiz(qs[0].subtopic && IDX.nodes[qs[0].subtopic] ? qs[0].subtopic : 'cur', qs)); }
  } catch (e) { out.replaceChildren(h('p', { class: 'small warn-text' }, e.message)); }
}
// ---- Magazines (update 9): free official monthlies. Links only where the page was opened on 26 Dec 2026.
function magazines() {
  return h('section', { class: 'card' }, h('h2', {}, 'Magazines and monthly reviews'),
    h('ul', { class: 'src-list' },
      h('li', {}, h('a', { href: 'https://www.prsindia.org/policy-review/monthly-policy-review', target: '_blank', rel: 'noopener' }, 'PRS Monthly Policy Review'), h('span', { class: 'small muted' }, ' · free, every month: bills, policies, court rulings. For polity and economy. Opened 26 Dec 2026.')),
      h('li', {}, h('a', { href: 'https://pib.gov.in', target: '_blank', rel: 'noopener' }, 'PIB'), h('span', { class: 'small muted' }, ' · official press releases, every day.')),
      h('li', {}, h('b', {}, 'Yojana and Kurukshetra'), h('span', { class: 'small muted' }, ' · monthly magazines of the Publications Division (Government of India) on development and rural India. I could not confirm their current web pages, so look them up on the Publications Division site or buy them at a newsstand.')),
      h('li', {}, h('b', {}, 'Haryana Review'), h('span', { class: 'small muted' }, ' · the Haryana government\'s own periodical (Information, Public Relations and Languages Department). Look for it on haryana.gov.in; I could not confirm an official link.'))),
    h('p', { class: 'small muted' }, 'No magazines are stored in the app. Save what you read with "Save a news item" so it links to your syllabus.'));
}

