import { maybeAskKnown } from './known.js';
import { S, load, emit, prompts, change, search, IDX, crumbs, timeDay, fmt, fmtClock, papers, displayStatus, topicsUnder, coverage } from './state.js';
import { h, $, icon, esc, toast, pc } from './ui.js';
import { startTimer, setContext, timer, resumeTimer } from './timer.js';
import { startNotifier } from './notify.js';
import { startTheme, flip, dayNight } from './theme.js';
import { backfill } from './attendance.js';
import './pastpapers.js'; // registers the real papers for the plan, weightage and topic quizzes

import './install.js';
import { startSync, canSync } from './sync.js';

const NAV = [
  ['STUDY', [['today', 'Today', 'home'], ['syllabus', 'Syllabus', 'tree'], ['explore', 'Explore syllabus', 'folder'], ['graph', 'Dependency map', 'graph'], ['timer', 'Timer', 'timer'], ['attendance', 'Attendance', 'cal'], ['revision', 'Revision', 'repeat'], ['mistakes', 'Mistake notebook', 'mistake'], ['quiz', 'Quiz and practice', 'quiz'], ['notes', 'Notes and cards', 'note'], ['examples', 'Examples & quotes', 'quote'], ['books', 'Books', 'book'], ['progress', 'Progress', 'chart']]],
  ['EXPLORE', [['timeline', 'Timelines', 'clock'], ['earth', 'Earth lab', 'globe'], ['maps', 'Maps', 'map'], ['news', 'News', 'news'], ['official', 'Official notices', 'note'], ['wiki', 'Wikipedia', 'wiki'], ['dictionary', 'Dictionary', 'dict'], ['calc', 'Calculator', 'calc'], ['tools', 'Tool library', 'tools']]],
  ['SETUP', [['theme', 'Theme', 'theme'], ['settings', 'Settings', 'gear'], ...(canSync() ? [['account', 'Account and sync', 'repeat']] : []), ['install', 'Get the app', 'home'], ['about', 'About and help', 'note']]],
];
const VIEWS = {
  today: () => import('./views/today.js'), syllabus: () => import('./views/syllabus.js'), explore: () => import('./views/explore.js'), graph: () => import('./views/graph.js'),
  topic: () => import('./views/topic.js'), timer: () => import('./views/timer.js'), attendance: () => import('./views/attendance.js'), theme: () => import('./views/theme.js'), calc: () => import('./views/calc.js'), wiki: () => import('./views/wiki.js'), dictionary: () => import('./views/dictionary.js'), revision: () => import('./views/revision.js'),
  quiz: () => import('./views/quiz.js'), notes: () => import('./views/notes.js'), books: () => import('./views/books.js'),
  progress: () => import('./views/progress.js'), timeline: () => import('./views/timeline.js'), earth: () => import('./views/earth.js'),
  maps: () => import('./views/maps.js'), drill: () => import('./views/drill.js'), examples: () => import('./views/examples.js'), mistakes: () => import('./views/mistakes.js'), news: () => import('./views/news.js'), official: () => import('./views/official.js'), tools: () => import('./views/tools.js'), settings: () => import('./views/settings.js'), about: () => import('./views/about.js'), account: () => import('./views/account.js'), install: () => import('./views/install.js'),
};

let current = { name: null, cleanup: null, topic: null };

function sidebar() {
  return h('nav', { class: 'side', 'aria-label': 'Main' },
    h('button', { class: 'side-toggle', 'aria-label': 'Show or hide menu labels', title: 'Show or hide menu labels', onclick: toggleSide }, icon('menu', 20)),
    h('a', { class: 'brand', href: '#/today' },
      h('span', { class: 'brand-mark', html: '<svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="#7FB0FF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 24h6v-6h6v-6h6V4"/><path d="M18 4h4v4"/></svg>' }),
      h('span', { class: 'brand-text' }, h('b', {}, 'Sopan'), h('small', {}, 'HCS study app'))),
    NAV.map(([g, items]) => h('div', { class: 'nav-group' }, h('div', { class: 'nav-h' }, g),
      items.map(([id, label, ic]) => h('a', { href: '#/' + id, 'data-nav': id, title: label }, icon(ic), h('span', {}, label))))),
    h('a', { class: 'side-timer', href: '#/timer', id: 'side-timer' }, h('small', {}, 'In the app today'), h('b', { id: 'side-timer-val' }, '0 m'), h('small', { id: 'side-timer-state' }, 'Timer runs on its own')));
}
function toggleSide() {
  if (window.matchMedia('(min-width: 1024px)').matches) { const c = !document.body.classList.contains('side-collapsed'); document.body.classList.toggle('side-collapsed', c); localStorage.sideCollapsed = c ? '1' : ''; }
  else document.body.classList.toggle('side-open');
}
function bottomBar() {
  const items = [['today', 'Today', 'home'], ['syllabus', 'Syllabus', 'tree'], ['revision', 'Revise', 'repeat'], ['notes', 'Notes', 'note']];
  return h('nav', { class: 'bottom', 'aria-label': 'Quick' },
    items.map(([id, l, ic]) => h('a', { href: '#/' + id, 'data-nav': id }, icon(ic, 22), h('span', {}, l))),
    h('button', { onclick: () => document.body.classList.toggle('menu-open') }, icon('menu', 22), h('span', {}, 'More')));
}
function themeBtn() {
  const b = h('button', { class: 'icon-btn look-btn', onclick: flip }), set = () => { const d = dayNight(); b.replaceChildren(icon(d ? 'sun' : 'moon', 18)); b.setAttribute('aria-label', d ? 'Switch to light mode' : 'Switch to dark mode'); b.title = b.getAttribute('aria-label'); };
  set(); document.addEventListener('look-change', set); return b;
}
function topbar() {
  const box = h('input', { type: 'search', placeholder: 'Search syllabus, notes, books, cards', 'aria-label': 'Search', id: 'q' });
  const results = h('div', { class: 'search-results', id: 'qres' });
  box.addEventListener('input', () => {
    const r = search(box.value);
    results.replaceChildren(...r.map(x => h('a', { href: x.href, onclick: () => { box.value = ''; results.replaceChildren(); } }, h('span', { class: 'chip' }, x.type), ' ', x.title)));
    if (box.value && !r.length) results.append(h('div', { class: 'muted pad' }, 'Nothing found.'));
  });
  box.addEventListener('keydown', e => { if (e.key === 'Escape') { box.value = ''; results.replaceChildren(); } });
  return h('header', { class: 'top' },
    h('button', { class: 'btn2 syl-btn', onclick: openDrawer, 'aria-label': 'Open syllabus navigator' }, icon('tree'), h('span', {}, 'Syllabus')),
    h('div', { class: 'crumbs', id: 'crumbs' }),
    h('div', { class: 'search' }, icon('search', 18), box, results),
    themeBtn(),
    h('a', { class: 'timer-pill', href: '#/timer', id: 'timer-pill', title: 'Automatic timer' }, h('span', { class: 'dot' }), h('span', { id: 'timer-pill-val' }, '0:00:00')));
}

// The one way to move through the syllabus: Paper > Subject > Topic, from any screen.
function openDrawer() {
  const close = () => wrap.remove();
  const tree = h('div', { class: 'drawer-tree' });
  const render = filter => {
    tree.replaceChildren();
    for (const p of papers()) {
      const secs = IDX.children[p.id];
      const cov = coverage(topicsUnder(p.id));
      const det = h('details', { open: true }, h('summary', {}, h('b', {}, p.title), h('span', { class: 'muted' }, ' ' + pc(cov))));
      for (const sid of secs) {
        const s = IDX.nodes[sid];
        const tops = IDX.children[sid].filter(t => !filter || IDX.nodes[t].title.toLowerCase().includes(filter) || s.title.toLowerCase().includes(filter));
        if (!tops.length) continue;
        det.append(h('div', { class: 'dr-sec' }, h('a', { href: '#/syllabus/' + sid, onclick: close }, s.title)),
          h('div', { class: 'dr-topics' }, tops.map(t => h('a', { href: '#/topic/' + t, onclick: close, class: 'dr-t st-' + displayStatus(t) + (t === current.topic ? ' here' : '') }, h('i', {}), IDX.nodes[t].title))));
      }
      tree.append(det);
    }
  };
  const f = h('input', { type: 'search', placeholder: 'Filter topics', 'aria-label': 'Filter topics', oninput: e => render(e.target.value.trim().toLowerCase()) });
  const wrap = h('div', { class: 'drawer-wrap', onclick: e => { if (e.target === wrap) close(); } },
    h('aside', { class: 'drawer', 'aria-label': 'Syllabus navigator' },
      h('div', { class: 'modal-head' }, h('h2', {}, 'Syllabus'), h('button', { class: 'icon-btn', 'aria-label': 'Close', onclick: close }, icon('x'))),
      h('p', { class: 'muted small' }, 'Paper, subject, topic. Green is done, blue in progress, grey locked until its prerequisites are done.'),
      f, h('div', { class: 'row gap' }, h('a', { class: 'btn2 sm', href: '#/syllabus', onclick: close }, 'Full tracker'), h('a', { class: 'btn2 sm', href: '#/graph', onclick: close }, 'Dependency map')), tree));
  render('');
  document.body.append(wrap);
  setTimeout(() => wrap.querySelector('.here')?.scrollIntoView({ block: 'center' }), 50);
}

export function setCrumbs(topicOrNodeId, extra) {
  const c = $('#crumbs'); if (!c) return;
  c.replaceChildren();
  if (topicOrNodeId && IDX.nodes[topicOrNodeId]) {
    crumbs(topicOrNodeId).forEach((n, i, a) => { c.append(h('a', { href: n.kind === 'topic' ? '#/topic/' + n.id : '#/syllabus/' + n.id }, n.title)); if (i < a.length - 1 || extra) c.append(h('span', { class: 'sep' }, '›')); });
  }
  if (extra) c.append(h('span', {}, extra));
}

function promptBar() {
  const el = $('#prompts'); if (!el) return;
  const ps = prompts().slice(0, 2);
  el.replaceChildren(...ps.map(p => h('div', { class: 'prompt ' + p.kind }, icon(p.kind === 'quiz' ? 'quiz' : p.kind === 'news' ? 'news' : p.kind === 'backup' ? 'upload' : 'repeat'), h('span', {}, p.text),
    p.action === 'export' ? h('button', { class: 'btn sm', onclick: async () => { const m = await import('./views/settings.js'); await m.exportAll(false); } }, p.cta) : h('a', { class: 'btn sm', href: p.href }, p.cta), h('button', { class: 'icon-btn', 'aria-label': 'Dismiss', onclick: () => change(d => { d.prompts.dismissed[p.key] = Date.now(); }) }, icon('x', 16)))));
}

function updateTimerUI() {
  const d = timeDay();
  const v = $('#timer-pill-val'), sv = $('#side-timer-val'), ss = $('#side-timer-state'), pill = $('#timer-pill');
  if (v) v.textContent = fmtClock(d.app);
  if (sv) sv.textContent = fmt(d.app);
  const stateTxt = S.data.timerPaused ? 'Stopped by you. Tap to start' : timer.idle ? 'Paused: no activity' : 'Running on its own';
  if (ss) ss.textContent = stateTxt;
  if (pill) { pill.classList.toggle('paused', !!S.data.timerPaused || timer.idle); pill.title = stateTxt; }
}

let rerenderT;
function rerender() { clearTimeout(rerenderT); rerenderT = setTimeout(() => { const y = window.scrollY; route(true).then(() => window.scrollTo(0, y)); }, 50); }
let routeNo = 0;
async function route(soft = false) {
  const mine = ++routeNo; // if he moves on while a screen is still loading, the older one must not draw over the newer one
  const hash = location.hash.replace(/^#\/?/, '') || 'today';
  const [name, ...rest] = hash.split('/');
  const params = rest.map(decodeURIComponent);
  const viewName = VIEWS[name] ? name : 'today';
  document.body.classList.remove('menu-open', 'side-open');
  document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === viewName || (viewName === 'topic' && a.dataset.nav === 'syllabus')));
  current.cleanup?.(); current.cleanup = null;
  const main = $('#main');
  try {
    const mod = await VIEWS[viewName]();
    setCrumbs(null);
    const out = await mod.render(params);
    if (mine !== routeNo) { out.cleanup?.(); return; }
    main.replaceChildren(out.el || out);
    current = { name: viewName, cleanup: out.cleanup || null, topic: out.topic || null, live: !!out.live };
    setContext(out.ctx || (viewName === 'revision' ? 'revision' : viewName === 'quiz' ? 'quiz' : 'app'));
    if (out.crumb !== undefined || out.topic) setCrumbs(out.topic || out.node, out.crumb);
    document.title = (out.title ? out.title + ' · ' : '') + 'Sopan';
    if (!soft) window.scrollTo(0, 0);
  } catch (e) {
    if (mine !== routeNo) return;
    console.error(e);
    const net = /import|fetch|load failed|module/i.test(String(e?.message)); // the file did not arrive (offline, or an update was half loaded)
    main.replaceChildren(h('div', { class: 'card' }, h('h2', {}, net ? 'This screen did not load' : 'Something went wrong on this screen'),
      h('p', {}, net ? 'The connection dropped or the app was updating. Your data is safe on this device.' : 'Your data is safe on this device. Reload to try again; if it comes back, note the details below and report them from the About page.'),
      h('button', { class: 'btn', onclick: () => location.reload() }, 'Reload the app'), h('details', {}, h('summary', {}, 'Details'), h('pre', { class: 'small' }, String(e.stack || e)))));
  }
  promptBar();
}

async function boot() {
  await load();
  startTheme(); backfill();
  maybeAskKnown();
  if (localStorage.sideCollapsed) document.body.classList.add('side-collapsed');
  const app = $('#app');
  app.replaceChildren(sidebar(), h('div', { class: 'shell' }, topbar(), h('div', { id: 'prompts', class: 'prompts' }), h('main', { id: 'main', tabindex: -1 })), bottomBar(),
    h('div', { class: 'menu-scrim', onclick: () => document.body.classList.remove('menu-open', 'side-open') }));
  window.addEventListener('hashchange', () => route());
  // A key was busy and another answered: say so briefly (update 5, several AI keys).
  window.addEventListener('ai-fallback', e => toast('A key was busy, so ' + e.detail.used + ' answered.', 3500));
  document.addEventListener('timer-tick', updateTimerUI);
  S.listeners.add(() => { updateTimerUI(); promptBar(); if (current.live && !document.querySelector('.modal-wrap,.drawer-wrap,.reader') && !document.activeElement?.matches?.('input,textarea,select')) rerender(); });
  startTimer(); startNotifier(); updateTimerUI();
  if (S.data.timerPaused) toast('The timer is stopped. Open Timer to start it again.');
  await route(); startSync().catch(() => {});
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
boot();
export { route, openDrawer };
