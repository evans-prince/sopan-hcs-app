import { S, change, IDX, uid, today } from '../state.js';
import { addMistake } from '../mistakes.js';
import { MAP_SETS } from '../data/content.js';
import { SETS } from '../data/mapsets.js';
import { WORLD } from '../data/world.js';
import { INDIA_LINE } from '../data/indialine.js';
import { TOOLS } from '../data/tools.js';
import { h, icon, toast } from '../ui.js';
import { aiExplain } from '../aiexplain.js';
import { infoFor, card, riverEnds, factQuestions, hasInfo, buildHuman, buildCivic, choroColor, legend } from '../mapteach.js';
let HUM_SETS = null, CIV_SETS = null;
async function civicSets() { if (!CIV_SETS) { const [G, { HUMAN }] = await Promise.all([import('../data/govt.js'), import('../data/human.js')]); CIV_SETS = buildCivic(G, HUMAN); } return CIV_SETS; }
const loadTheme = t => t === 'human' ? humanSets() : t === 'civic' ? civicSets() : null;
async function humanSets() { if (!HUM_SETS) { const { HUMAN } = await import('../data/human.js'); HUM_SETS = [...buildHuman(HUMAN), ...WORLD.filter(s => s.theme === 'human')]; } return HUM_SETS; }

// Map practice (update 7): Haryana, India and world sets. Points, rivers (lines) and regions (areas) from
// Natural Earth (public domain); Haryana cities from the app's own list. Learn on a labelled map, practise on a
// map with no names: "tap where it is" (scored by distance) or "name this marker". Misses can go to flashcards.
let leafletP;
function leaflet() {
  if (window.L?.map) return Promise.resolve(window.L);
  return leafletP ||= new Promise((res, rej) => {
    const css = h('link', { rel: 'stylesheet', href: 'vendor/leaflet/leaflet.css' }); document.head.append(css);
    const s = h('script', { src: 'vendor/leaflet/leaflet.js' }); s.onload = () => res(window.L); s.onerror = () => { leafletP = null; s.remove(); rej(new Error('map file')); }; document.head.append(s); // a failed load is forgotten, so the next try can work
  });
}
const dist = (a, b) => { const R = 6371, r = Math.PI / 180; const dLat = (b[0] - a[0]) * r, dLon = (b[1] - a[1]) * r; const x = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLon / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
// Closest distance from a tap to a segment (flat approximation, fine at these scales).
function segDist(p, a, b) {
  const k = Math.cos(p[0] * Math.PI / 180), ax = a[1] * k, ay = a[0], bx = b[1] * k, by = b[0], px = p[1] * k, py = p[0];
  const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy; let t = L2 ? ((px - ax) * dx + (py - ay) * dy) / L2 : 0; t = Math.max(0, Math.min(1, t));
  return dist(p, [ay + t * dy, (ax + t * dx) / k]);
}
function inRing(p, ring) { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [yi, xi] = ring[i], [yj, xj] = ring[j]; if ((yi > p[0]) !== (yj > p[0]) && p[1] < (xj - xi) * (p[0] - yi) / (yj - yi) + xi) c = !c; } return c; }
export function kmTo(p, place) {
  if (place.kind === 'area' && place.rings.some(r => inRing(p, r))) return 0;
  if (place.kind === 'line' || place.kind === 'area') { let m = Infinity; for (const r of place.rings) for (let i = 1; i < r.length; i++) m = Math.min(m, segDist(p, r[i - 1], r[i])); return m; }
  return dist(p, place.ll);
}
const MAP_TOOLS = [10, 13, 14, 12, 11, 21, 19, 22, 37];
const SCOPES = { haryana: { label: 'Haryana geography', center: [29.2, 76.4], zoom: 7, ok: 25 }, india: { label: 'India geography', center: [22.5, 80], zoom: 4, ok: 75 }, world: { label: 'World geography', center: [20, 15], zoom: 2, ok: 300 }, all: { label: 'All', center: [22, 40], zoom: 2, ok: 150 } };
const HAR_CITIES = { id: 'har-cities', scope: 'haryana', title: 'Haryana: cities and sites', topic: 'geo-har', source: 'approximate town centres written by the app builder', places: MAP_SETS.haryana.places.map(p => ({ ...p, kind: 'point' })) };
const ALL_SETS = [HAR_CITIES, ...SETS, ...WORLD.filter(s => s.theme !== 'human')].map(s => ({ ...s, count: s.places.length }));

// Middle of the largest part of a shape: state and country shapes come without a point of their own.
const midOf = p => { if (p.ll || !p.rings) return p.ll; if (p.name === 'Puducherry') return [11.93, 79.8]; /* four far-apart parts: use the main town */ const span = r => { const a = r.map(x => x[0]), b = r.map(x => x[1]); return [Math.min(...a), Math.max(...a), Math.min(...b), Math.max(...b)]; }; const s = p.rings.map(span).sort((x, y) => (y[1] - y[0]) * (y[3] - y[2]) - (x[1] - x[0]) * (x[3] - x[2]))[0]; return [(s[0] + s[1]) / 2, (s[2] + s[3]) / 2]; };
// A short explanation from the place's own fact card.
const factLine = p => { const i = infoFor(p); return i ? [...(i.facts || []).slice(0, 2), ...(i.facts?.length ? [] : (i.rows || []).slice(0, 3).map(r => r[0] + ': ' + r[1] + '.'))].join(' ') : ''; };
export function render() {
  const el = h('div', { class: 'page' });
  let scope = SCOPES[localStorage.mapScope] ? localStorage.mapScope : 'india';
  let chosen = null; // set id, or null for every set in the scope
  const mapEl = h('div', { class: 'map', id: 'practice-map' });
  const panel = h('div', { class: 'map-panel' });
  const pickers = h('div', {});
  let map, mode = 'learn', quiz = 'tap', queue = [], cur = null, score = 0, total = 0, layer, labelled, blank, answered = false;
  let focus = null, q = '', shown = ''; // the one feature being studied, and the index search text
  let theme = ['human', 'civic'].includes(localStorage.mapTheme) ? localStorage.mapTheme : 'physical';
  const pool = () => theme === 'human' ? (HUM_SETS || []) : theme === 'civic' ? (CIV_SETS || []) : ALL_SETS;
  const best = () => S.data.mapBest || {};
  const sets = () => pool().filter(s => (scope === 'all' || s.scope === scope) && (!chosen || s.id === chosen));
  const places = () => sets().flatMap(s => s.places.map(p => ({ ...p, ll: midOf(p), set: s })));
  const key = () => (theme === 'human' ? 'h:' : theme === 'civic' ? 'c:' : '') + scope + ':' + (chosen || 'all') + ':' + quiz;
  // India opens on a plain map with India's official outline and state lines; the street map (OpenStreetMap) draws the disputed lines differently.
  let plain; const street = () => scope !== 'india' || localStorage.mapStreet === '1';
  async function drawPlain() {
    if (plain) return; plain = window.L.layerGroup(); const { HUMAN } = await import('../data/human.js'), L = window.L, o = { pane: 'under', interactive: false };
    HUMAN.countries.forEach(c => L.polygon(c.rings, { ...o, color: '#C9CFD6', weight: 1, fillColor: '#F1F2F0', fillOpacity: 1 }).addTo(plain));
    HUMAN.states.forEach(s => { L.polygon(s.rings, { ...o, color: '#A9B2BC', weight: 1, fillColor: '#FFFDF5', fillOpacity: 1 }).addTo(plain);
      L.marker?.(midOf(s), { pane: 'under', interactive: false, keyboard: false, icon: L.divIcon({ className: 'state-name', html: s.name.replace(/^Dadra.*/, 'DNH and DD').replace(/ and Nicobar Islands/, ' and Nicobar'), iconSize: [90, 14] }) }).addTo(plain); });
  }
  const base = which => { if (!map) return; const usePlain = which !== 'blank' && !street(); mapEl.classList.toggle('plain', usePlain);
    if (usePlain) { [labelled, blank].forEach(t => map.hasLayer(t) && map.removeLayer(t)); drawPlain().then(() => { if (map && mapEl.classList.contains('plain')) plain.addTo(map); }).catch(() => {}); return; }
    if (plain) map.removeLayer(plain);
    const [on, off] = which === 'blank' ? [blank, labelled] : [labelled, blank]; if (map.hasLayer(off)) map.removeLayer(off); if (!map.hasLayer(on)) on.addTo(map); on.bringToBack(); };
  const style = (p, col) => ({ color: col, weight: p.kind === 'line' ? 4 : 2, fillOpacity: p.kind === 'area' ? 0.18 : 0.8, fillColor: col });
  const draw1 = (p, col, tip, permanent = false) => {
    const L = window.L; let g;
    if (p.kind === 'point') g = L.circleMarker(p.ll, { radius: p.size && mode !== 'quiz' ? Math.max(5, Math.min(18, Math.sqrt(p.size / 1e6) * 5)) : 7, color: col, fillOpacity: .85 });
    else if (p.kind === 'line') g = L.polyline(p.rings, style(p, col));
    else g = L.polygon(p.rings, p.set?.choro && mode !== 'quiz' && col !== '#C23B5A' && col !== '#0F8A6A' ? { color: '#5A6B80', weight: 1, fillColor: choroColor(p), fillOpacity: .85 } : style(p, col));
    g.addTo(layer); if (tip) g.bindTooltip(tip, { permanent, direction: 'top', sticky: p.kind !== 'point' });
    return g;
  };
  const view = () => { const sc = SCOPES[scope]; if (scope === 'india' && map?.fitBounds) map.fitBounds([[6.5, 68], [37.2, 97.5]]); else map?.setView(sc.center, sc.zoom); names(); };
  const names = () => mapEl.classList.toggle('no-names', (map?.getZoom?.() || 4) < 5.5 || sets().some(s => s.choro)); // state names only when there is room
  const learn = () => { mode = 'learn'; focus = null; base('labelled'); layer?.clearLayers(); if (layer) places().sort((a, b) => (b.set.under || 0) - (a.set.under || 0)).forEach(p => draw1(p, p.kind === 'area' ? '#6B47B8' : '#1F5FBF', p.name).on('click', () => focusOn(p))); drawPanel(); };
  const sorted = () => places().sort((a, b) => a.set.title.localeCompare(b.set.title) || a.name.localeCompare(b.name));
  // Study one feature: show only it, zoom to it, mark a river's source and mouth, and show its detail card.
  const focusOn = p => {
    mode = 'focus'; focus = p; base('labelled'); if (!layer) { drawPanel(); return; }
    layer.clearLayers();
    places().filter(o => o.set.id === p.set.id && o.name !== p.name).forEach(o => draw1(o, '#B8C2CC', o.name).setStyle?.({ opacity: .45, fillOpacity: .05 }));
    const g = draw1(p, '#C23B5A', p.name, true); if (p.kind === 'line') g.setStyle({ weight: 6 });
    const ends = riverEnds(p, infoFor(p)), L = window.L;
    if (ends) { L.circleMarker(ends.src, { radius: 8, color: '#0F8A6A', fillOpacity: .9 }).bindTooltip('Source end', { direction: 'top' }).addTo(layer); L.circleMarker(ends.mouth, { radius: 8, color: '#1F5FBF', fillOpacity: .9 }).bindTooltip('Mouth end', { direction: 'top' }).addTo(layer); }
    if (p.kind !== 'point' && g.getBounds) map.fitBounds(g.getBounds(), { padding: [30, 30], maxZoom: 9 }); else map.setView(p.ll, Math.max(SCOPES[scope].zoom + 2, 6));
    drawPanel(); const w = mapEl.parentElement, t = w.getBoundingClientRect(); if (t.top < 60 || t.bottom > innerHeight + 40) w.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };
  const step = d => { const all = sorted(), i = all.findIndex(o => o.name === focus.name && o.set.id === focus.set.id); focusOn(all[(i + d + all.length) % all.length]); };
  const topicLink = p => { const t = p.topic && IDX.nodes[p.topic] ? p.topic : IDX.nodes[p.set.topic] ? p.set.topic : null; return t ? h('a', { class: 'small', href: '#/topic/' + t }, 'Study: ' + IDX.nodes[t].title) : null; };
  const indexBox = () => {
    const listEl = h('div', { class: 'feat-index' });
    const fill = () => {
      const qq = q.trim().toLowerCase(), groups = {};
      sorted().filter(p => !qq || p.name.toLowerCase().includes(qq) || p.set.title.toLowerCase().includes(qq)).forEach(p => (groups[p.set.title] ||= []).push(p));
      listEl.replaceChildren(...Object.entries(groups).flatMap(([t, ps]) => [h('div', { class: 'k' }, t), ...ps.map(p => h('button', { class: 'feat-item', onclick: () => focusOn(p) }, p.name, hasInfo(p) ? h('span', { class: 'small muted' }, ' · details') : null))]));
      if (!listEl.childNodes.length) listEl.append(h('p', { class: 'small muted' }, 'Nothing matches.'));
    };
    const inp = h('input', { type: 'search', placeholder: 'Find a river, lake, peak, port…', value: q, 'aria-label': 'Find a feature', oninput: e => { q = e.target.value; fill(); } });
    fill(); return h('div', { class: 'feat-wrap' }, h('b', { class: 'small' }, 'Index: pick one to study it'), inp, listEl);
  };
  const start = kind => {
    quiz = kind; mode = 'quiz'; score = 0;
    if (kind === 'facts') { base('labelled'); queue = factQuestions(places()).slice(0, 15); }
    else { base('blank'); view(); queue = places().sort(() => Math.random() - .5).slice(0, 20); }
    total = queue.length; next();
  };
  const next = () => {
    layer?.clearLayers(); answered = false;
    cur = queue.shift();
    if (!cur) { mode = 'done'; const pct = +(100 * score / Math.max(1, total)).toFixed(2); change(d => { d.mapBest = { ...(d.mapBest || {}), [key()]: Math.max(pct, d.mapBest?.[key()] || 0) }; }); drawPanel(); return; }
    if (quiz === 'facts') { drawPanel(); return; }
    if (quiz === 'name') { const g = draw1(cur, '#C23B5A'); if (cur.kind !== 'point' && g.getBounds) map.fitBounds(g.getBounds(), { maxZoom: SCOPES[scope].zoom + 2, padding: [30, 30] }); else map.setView(cur.ll, Math.max(map.getZoom(), SCOPES[scope].zoom)); }
    drawPanel();
  };
  const miss = p => {
    addMistake({ source: 'map', topicId: IDX.nodes[p.set.topic] ? p.set.topic : null, q: (quiz === 'name' ? 'Name the place shown on the map' : 'Where is ' + p.name + '?') + ' (' + p.set.title + ')', answerText: p.name + ' · near ' + p.ll[0].toFixed(2) + '°N, ' + p.ll[1].toFixed(2) + '°E', explain: 'Practise it again in Maps.' });
    if (!S.data.settings.mapMissCards) return;
    const front = `Map: where is ${p.name}?`;
    if (S.data.cards.some(c => c.front === front)) return;
    change(d => d.cards.push({ id: uid(), topicId: IDX.nodes[p.set.topic] ? p.set.topic : null, front, back: `${p.set.title}. Near ${p.ll[0].toFixed(2)}°N, ${p.ll[1].toFixed(2)}°E. Practise it again in Maps.`, src: { label: 'Map practice (' + p.set.source + '), ' + today() }, due: today() }));
  };
  const reveal = (ok, extra) => {
    const g = draw1(cur, '#0F8A6A', cur.name, true);
    if (cur.kind !== 'point' && g.getBounds && quiz === 'tap') map.fitBounds(g.getBounds(), { maxZoom: SCOPES[scope].zoom + 2, padding: [30, 30] });
    if (ok) score++; else miss(cur);
    answered = true;
    panel.replaceChildren(...[h('h3', {}, ok ? 'Right' : extra || 'Here it is'), h('p', {}, cur.name, h('span', { class: 'small muted' }, ' · ' + cur.set.title)),
      cur.topic && IDX.nodes[cur.topic] ? h('a', { class: 'small', href: '#/topic/' + cur.topic }, 'Topic: ' + IDX.nodes[cur.topic].title) : IDX.nodes[cur.set.topic] ? h('a', { class: 'small', href: '#/topic/' + cur.set.topic }, 'Study: ' + IDX.nodes[cur.set.topic].title) : null,
      factLine(cur) ? h('p', { class: 'small' }, factLine(cur)) : null, aiExplain({ q: `Map practice: where is ${cur.name} (${cur.set.title}) and why does it matter for the exam?`, answerText: `${cur.name}, near ${cur.ll[0].toFixed(1)}, ${cur.ll[1].toFixed(1)}`, facts: factLine(cur) }),
      !ok && S.data.settings.mapMissCards ? h('p', { class: 'small muted' }, 'Added to your flashcards for revision.') : null,
      h('button', { class: 'link-btn small', onclick: () => focusOn(cur) }, hasInfo(cur) ? 'Learn about it' : 'Show it on its own'),
      h('button', { class: 'btn', onclick: next }, queue.length ? 'Next' : 'See score')].filter(Boolean));
  };
  const tapAnswer = ll => {
    if (answered) return;
    const km = kmTo(ll, cur), ok = km <= SCOPES[scope].ok;
    window.L.circleMarker(ll, { radius: 6, color: '#C23B5A', fillOpacity: .8 }).addTo(layer);
    reveal(ok, ok ? '' : `${Math.round(km)} km away`);
  };
  const drawPanel = () => {
    const now = mode + (focus?.name || ''); if (now !== shown || mode === 'quiz') panel.scrollTop = 0; shown = now;
    const n = places().length, b = best()[key()];
    if (mode === 'learn') panel.replaceChildren(h('h3', {}, chosen ? sets()[0]?.title || 'Learn' : 'Learn'), h('p', { class: 'small' }, `${n} ${n === 1 ? 'feature is' : 'features are'} on the map. Tap or hover to see names. Then practise on a map with no names.`),
      h('div', { class: 'row gap wrap' }, h('button', { class: 'btn', disabled: !n, onclick: () => start('tap') }, 'Tap where it is'), h('button', { class: 'btn2', disabled: n < 4, onclick: () => start('name') }, 'Name this marker'), h('button', { class: 'btn2', disabled: factQuestions(places()).length < 3, onclick: () => start('facts') }, 'Questions from the facts')),
      h('label', { class: 'inline small' }, h('input', { type: 'checkbox', checked: !!S.data.settings.mapMissCards, onchange: e => change(d => { d.settings.mapMissCards = e.target.checked; }) }), ' Put places I miss into flashcards'),
      h('p', { class: 'small muted' }, `A tap within ${SCOPES[scope].ok} km of the place, river or area counts as right. Up to 20 questions a round.`),
      b != null ? h('p', { class: 'small muted' }, `Best for this choice: ${Number(b).toFixed(2)}%`) : null, ...sets().filter(s2 => s2.choro).map(s2 => legend(s2, learn)), indexBox());
    if (mode === 'focus') panel.replaceChildren(card(focus, infoFor(focus), { onBack: learn, onPrev: () => step(-1), onNext: () => step(1), topicLink: topicLink(focus) }));
    if (mode === 'quiz' && quiz === 'facts') {
      const it = cur; let done = false;
      panel.replaceChildren(h('div', { class: 'k' }, `${total - queue.length} of ${total} · score ${score}`), h('h3', {}, it.q),
        h('div', { class: 'opt-list' }, it.opts.map(o => h('button', { class: 'opt', onclick: e => {
          if (done) return; done = true; const ok = o === it.ans; if (ok) score++;
          e.currentTarget.classList.add(ok ? 'right' : 'wrong');
          [...e.currentTarget.parentNode.children].forEach(b => { if (b.textContent === it.ans) b.classList.add('right'); });
          layer?.clearLayers(); const g = draw1(it.place, '#0F8A6A', it.place.name, true); if (it.place.kind !== 'point' && g.getBounds) map.fitBounds(g.getBounds(), { padding: [30, 30], maxZoom: 8 }); else map?.setView(it.place.ll, 6);
          panel.append(h('p', { class: 'small' }, ok ? 'Right. ' : 'Answer: ' + it.ans + '. ', it.why || factLine(it.place)), aiExplain({ q: it.q, options: it.opts, answer: it.opts.indexOf(it.ans), explain: it.why, facts: factLine(it.place) }, it.opts.indexOf(o)), h('div', { class: 'row gap wrap' }, h('button', { class: 'btn', onclick: next }, queue.length ? 'Next' : 'See score'), h('button', { class: 'link-btn small', onclick: () => focusOn(it.place) }, 'See all facts')));
          if (!ok) addMistake({ source: 'map', topicId: IDX.nodes[it.place.set.topic] ? it.place.set.topic : null, q: it.q, options: it.opts, answer: it.opts.indexOf(it.ans), given: it.opts.indexOf(o), explain: it.why || '' });
          if (!ok && S.data.settings.mapMissCards) { const front = it.q; if (!S.data.cards.some(c => c.front === front)) { const inf = infoFor(it.place); change(d => d.cards.push({ id: uid(), topicId: IDX.nodes[it.place.set.topic] ? it.place.set.topic : null, front, back: it.ans + (it.why ? '. ' + it.why : ''), src: { label: 'Map facts: Wikipedia, ' + (inf?.wiki || '').replace(/_/g, ' ') + ' (copy dated ' + (inf?.checked || '') + ')', url: inf ? 'https://en.wikipedia.org/wiki/' + inf.wiki : undefined }, due: today() })); } }
        } }, o))), h('button', { class: 'link-btn small', onclick: learn }, 'Stop'));
    }
    if (mode === 'quiz' && quiz === 'tap') panel.replaceChildren(h('div', { class: 'k' }, `${total - queue.length} of ${total} · score ${score}`), h('h3', {}, 'Tap: ' + cur.name), h('p', { class: 'small muted' }, cur.set.title + (cur.kind === 'line' ? ' · tap anywhere on the ' + (cur.set.noun || 'river') : cur.kind === 'area' ? ' · tap inside or on it' : '')), h('button', { class: 'btn2 sm', onclick: () => reveal(false) }, 'Show me'), h('button', { class: 'link-btn small', onclick: learn }, 'Stop'));
    if (mode === 'quiz' && quiz === 'name') {
      const pool = places().filter(p => p.name !== cur.name && p.kind === cur.kind);
      const opts = [cur, ...pool.sort(() => Math.random() - .5).slice(0, 3)].sort(() => Math.random() - .5);
      panel.replaceChildren(h('div', { class: 'k' }, `${total - queue.length} of ${total} · score ${score}`), h('h3', {}, 'What is the red ' + (cur.kind === 'line' ? cur.set.noun || 'river' : cur.kind === 'area' ? 'area' : 'marker') + '?'),
        h('div', { class: 'opt-list' }, opts.map(o => h('button', { class: 'opt', onclick: e => { if (answered) return; const ok = o.name === cur.name; e.currentTarget.classList.add(ok ? 'right' : 'wrong'); layer.clearLayers(); reveal(ok, ok ? '' : 'It is ' + cur.name); } }, o.name))),
        h('button', { class: 'link-btn small', onclick: learn }, 'Stop'));
    }
    if (mode === 'done') panel.replaceChildren(h('h3', {}, `Done: ${score} of ${total}`), h('div', { class: 'row gap wrap' }, h('button', { class: 'btn', onclick: () => start(quiz) }, 'Try again'), h('button', { class: 'btn2', onclick: learn }, 'Back to learning')));
  };
  const setTheme = async t => { theme = localStorage.mapTheme = t; chosen = null; q = ''; if (t !== 'physical') { try { await loadTheme(t); } catch (e) { toast('This map data could not load.'); } } drawPickers(); view(); learn(); };
  const drawPickers = () => {
    const inScope = pool().filter(s => scope === 'all' || s.scope === scope);
    if (theme !== 'physical' && !chosen && inScope.length) chosen = inScope[0].id;
    pickers.replaceChildren(
      h('div', { class: 'tabs wrap', role: 'tablist', 'aria-label': 'Kind of map' }, [['physical', 'Physical geography'], ['human', 'Human geography'], ['civic', 'Government, buildings and people']].map(([k, l]) => h('button', { role: 'tab', 'aria-selected': theme === k, class: theme === k ? 'on' : '', onclick: () => setTheme(k) }, l))),
      h('div', { class: 'tabs wrap', role: 'tablist', 'aria-label': 'Which geography' }, Object.entries(SCOPES).map(([k, v]) => h('button', { role: 'tab', 'aria-selected': scope === k, class: scope === k ? 'on' : '', onclick: () => { scope = localStorage.mapScope = k; chosen = null; q = ''; drawPickers(); view(); learn(); } }, v.label))),
      h('div', { class: 'set-chips' }, theme !== 'physical' ? null : h('button', { class: 'chip ' + (!chosen ? 'info' : ''), onclick: () => { chosen = null; drawPickers(); learn(); } }, `All sets (${inScope.reduce((a, s) => a + s.count, 0)})`),
        theme !== 'physical' && !inScope.length ? h('span', { class: 'small muted' }, 'No sets here yet. Pick Haryana, India or World.') : null,
        inScope.map(s => h('button', { class: 'chip ' + (chosen === s.id ? 'info' : ''), title: s.note || s.source, onclick: () => { chosen = s.id; drawPickers(); view(); learn(); } }, `${s.title} (${s.count})`))),
      (() => { const notes = inScope.filter(s => !chosen || s.id === chosen).map(s => s.note).filter(Boolean); return notes.length ? h('p', { class: 'small muted' }, notes.join(' ')) : null; })(),
      scope === 'india' ? h('label', { class: 'inline small' }, h('input', { type: 'checkbox', checked: street(), onchange: e => { localStorage.mapStreet = e.target.checked ? '1' : ''; if (mode !== 'quiz') base('labelled'); } }), ' Show the street map behind (cities, roads, terrain names)') : null);
  };
  drawPickers();
  el.append(
    h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, 'Maps'), h('h1', {}, 'Map practice and map tools'), h('p', { class: 'muted' }, 'Pick a kind of map, a place and a set. Tap any feature to read about it beside the map, then practise with no names.'))),
    h('div', { class: 'warn-text small card' }, 'The dark line is India\'s boundary as Indian maps show it, with all of Jammu and Kashmir and Ladakh. The street map behind (OpenStreetMap) draws disputed borders differently, so go by the dark line. The official source is Survey of India (#13 below).'),
    pickers,
    h('div', { class: 'map-wrap' }, mapEl, panel),
    h('p', { class: 'small muted' }, 'Rivers, lakes, oceans, peaks, seas, ports, airports and capitals: Natural Earth (public domain), simplified. India\'s boundary: Natural Earth\'s India version. Hill ranges: drawn for this app along known towns and peaks, so they are approximate. Haryana cities: approximate town centres. Learning map: © OpenStreetMap contributors. Practice map: NASA Blue Marble via NASA EOSDIS GIBS (no place names).'),
    h('section', { class: 'card' }, h('h2', {}, 'Map collections and portals'), h('p', { class: 'small muted' }, 'From a checked list; they open on their own sites.'),
      h('div', { class: 'tool-chips' }, MAP_TOOLS.map(n => TOOLS.find(t => t.n === n)).filter(Boolean).map(t => h('a', { class: 'tool-chip', href: t.url, target: '_blank', rel: 'noopener' }, h('b', {}, '#' + t.n + ' ' + t.name), h('span', { class: 'small muted' }, (t.status !== 'Works' ? t.status + ' · ' : '') + t.cost), icon('ext', 14))))));
  let ro;
  setTimeout(async () => {
    try {
      const L = await leaflet().catch(() => new Promise(r => setTimeout(r, 800)).then(leaflet)); if (!mapEl.isConnected) return;
      const sc = SCOPES[scope];
      map = L.map(mapEl, { zoomControl: true, worldCopyJump: true, zoomSnap: 0.5 }).setView(sc.center, sc.zoom);
      labelled = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap contributors' }).addTo(map);
      const GIBS = ['https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg',
        'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg',
        'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg'];
      if (map.createPane) { map.createPane('under').style.zIndex = 250; map.createPane('line').style.zIndex = 390; map.getPane('line').style.pointerEvents = 'none'; }
      L.polyline(INDIA_LINE, { pane: 'line', interactive: false, color: '#2B3440', weight: 2 }).addTo(map);
      let gi = 0, errs = 0, oks = 0;
      blank = L.tileLayer(GIBS[0], { maxNativeZoom: 8, maxZoom: 11, attribution: 'NASA Blue Marble, NASA EOSDIS GIBS' });
      blank.on('tileload', () => { oks++; });
      blank.on('tileerror', () => { if (oks) return; if (++errs >= 4) { errs = 0; gi++; if (gi < GIBS.length) blank.setUrl(GIBS[gi]); else { mapEl.style.background = '#DCE3E8'; toast('The practice background could not load, so the map is plain. Practice still works.'); } } });
      layer = L.layerGroup().addTo(map);
      if (theme !== 'physical') { await loadTheme(theme); drawPickers(); }
      view(); learn(); map.on('zoomend', names);
      map.on('click', e => { if (mode === 'quiz' && quiz === 'tap' && cur) tapAnswer([e.latlng.lat, e.latlng.lng]); });
      ro = new ResizeObserver(() => map.invalidateSize()); ro.observe(mapEl);
    } catch (e) { mapEl.replaceChildren(h('div', { class: 'pad' }, h('p', {}, 'The map did not load. Check your internet connection.'), h('button', { class: 'btn2 sm', onclick: () => location.reload() }, 'Try again'))); drawPanel(); }
  }, 30);
  return { el, title: 'Maps', crumb: 'Maps', ctx: 'tool:geo-ind1:maps', cleanup: () => { ro?.disconnect(); map?.remove(); } };
}
