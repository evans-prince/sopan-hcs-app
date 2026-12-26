import { S, change, IDX, uid, today } from '../state.js';
import { MAP_SETS } from '../data/content.js';
import { SETS } from '../data/mapsets.js';
import { TOOLS } from '../data/tools.js';
import { h, icon, toast } from '../ui.js';

// Map practice (update 7): Haryana, India and world sets. Points, rivers (lines) and regions (areas) from
// Natural Earth (public domain); Haryana cities from the app's own list. Learn on a labelled map, practise on a
// map with no names: "tap where it is" (scored by distance) or "name this marker". Misses can go to flashcards.
let leafletP;
function leaflet() {
  if (window.L) return Promise.resolve(window.L);
  return leafletP ||= new Promise((res, rej) => {
    const css = h('link', { rel: 'stylesheet', href: 'vendor/leaflet/leaflet.css' }); document.head.append(css);
    const s = h('script', { src: 'vendor/leaflet/leaflet.js' }); s.onload = () => res(window.L); s.onerror = rej; document.head.append(s);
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
const ALL_SETS = [HAR_CITIES, ...SETS].map(s => ({ ...s, count: s.places.length }));

export function render() {
  const el = h('div', { class: 'page' });
  let scope = SCOPES[localStorage.mapScope] ? localStorage.mapScope : 'india';
  let chosen = null; // set id, or null for every set in the scope
  const mapEl = h('div', { class: 'map', id: 'practice-map' });
  const panel = h('div', { class: 'map-panel' });
  const pickers = h('div', {});
  let map, mode = 'learn', quiz = 'tap', queue = [], cur = null, score = 0, total = 0, layer, labelled, blank, answered = false;
  const best = () => S.data.mapBest || {};
  const sets = () => ALL_SETS.filter(s => (scope === 'all' || s.scope === scope) && (!chosen || s.id === chosen));
  const places = () => sets().flatMap(s => s.places.map(p => ({ ...p, set: s })));
  const key = () => scope + ':' + (chosen || 'all') + ':' + quiz;
  const base = which => { if (!map) return; const [on, off] = which === 'blank' ? [blank, labelled] : [labelled, blank]; if (map.hasLayer(off)) map.removeLayer(off); if (!map.hasLayer(on)) on.addTo(map); on.bringToBack(); };
  const style = (p, col) => ({ color: col, weight: p.kind === 'line' ? 4 : 2, fillOpacity: p.kind === 'area' ? 0.18 : 0.8, fillColor: col });
  const draw1 = (p, col, tip, permanent = false) => {
    const L = window.L; let g;
    if (p.kind === 'point') g = L.circleMarker(p.ll, { radius: 7, color: col, fillOpacity: .85 });
    else if (p.kind === 'line') g = L.polyline(p.rings, style(p, col));
    else g = L.polygon(p.rings, style(p, col));
    g.addTo(layer); if (tip) g.bindTooltip(tip, { permanent, direction: 'top', sticky: p.kind !== 'point' });
    return g;
  };
  const view = () => { const sc = SCOPES[scope]; map?.setView(sc.center, sc.zoom); };
  const learn = () => { mode = 'learn'; base('labelled'); layer?.clearLayers(); if (layer) places().forEach(p => draw1(p, p.kind === 'area' ? '#6B47B8' : '#1F5FBF', p.name)); drawPanel(); };
  const start = q => { quiz = q; base('blank'); view(); mode = 'quiz'; queue = places().sort(() => Math.random() - .5).slice(0, 20); total = queue.length; score = 0; next(); };
  const next = () => {
    layer?.clearLayers(); answered = false;
    cur = queue.shift();
    if (!cur) { mode = 'done'; const pct = +(100 * score / Math.max(1, total)).toFixed(2); change(d => { d.mapBest = { ...(d.mapBest || {}), [key()]: Math.max(pct, d.mapBest?.[key()] || 0) }; }); drawPanel(); return; }
    if (quiz === 'name') { const g = draw1(cur, '#C23B5A'); if (cur.kind !== 'point' && g.getBounds) map.fitBounds(g.getBounds(), { maxZoom: SCOPES[scope].zoom + 2, padding: [30, 30] }); else map.setView(cur.ll, Math.max(map.getZoom(), SCOPES[scope].zoom)); }
    drawPanel();
  };
  const miss = p => {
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
    panel.replaceChildren(h('h3', {}, ok ? 'Right' : extra || 'Here it is'), h('p', {}, cur.name, h('span', { class: 'small muted' }, ' · ' + cur.set.title)),
      cur.topic && IDX.nodes[cur.topic] ? h('a', { class: 'small', href: '#/topic/' + cur.topic }, 'Topic: ' + IDX.nodes[cur.topic].title) : IDX.nodes[cur.set.topic] ? h('a', { class: 'small', href: '#/topic/' + cur.set.topic }, 'Study: ' + IDX.nodes[cur.set.topic].title) : null,
      !ok && S.data.settings.mapMissCards ? h('p', { class: 'small muted' }, 'Added to your flashcards for revision.') : null,
      h('button', { class: 'btn', onclick: next }, queue.length ? 'Next' : 'See score'));
  };
  const tapAnswer = ll => {
    if (answered) return;
    const km = kmTo(ll, cur), ok = km <= SCOPES[scope].ok;
    window.L.circleMarker(ll, { radius: 6, color: '#C23B5A', fillOpacity: .8 }).addTo(layer);
    reveal(ok, ok ? '' : `${Math.round(km)} km away`);
  };
  const drawPanel = () => {
    const n = places().length, b = best()[key()];
    if (mode === 'learn') panel.replaceChildren(h('h3', {}, 'Learn'), h('p', { class: 'small' }, `${n} ${n === 1 ? 'feature is' : 'features are'} on the map. Tap or hover to see names. Then practise on a map with no names.`),
      h('div', { class: 'row gap wrap' }, h('button', { class: 'btn', disabled: !n, onclick: () => start('tap') }, 'Tap where it is'), h('button', { class: 'btn2', disabled: n < 4, onclick: () => start('name') }, 'Name this marker')),
      h('label', { class: 'inline small' }, h('input', { type: 'checkbox', checked: !!S.data.settings.mapMissCards, onchange: e => change(d => { d.settings.mapMissCards = e.target.checked; }) }), ' Put places I miss into flashcards'),
      h('p', { class: 'small muted' }, `A tap within ${SCOPES[scope].ok} km of the place, river or area counts as right. Up to 20 questions a round.`),
      b != null ? h('p', { class: 'small muted' }, `Best for this choice: ${Number(b).toFixed(2)}%`) : null);
    if (mode === 'quiz' && quiz === 'tap') panel.replaceChildren(h('div', { class: 'k' }, `${total - queue.length} of ${total} · score ${score}`), h('h3', {}, 'Tap: ' + cur.name), h('p', { class: 'small muted' }, cur.set.title + (cur.kind === 'line' ? ' · tap anywhere on the river' : cur.kind === 'area' ? ' · tap inside or on it' : '')), h('button', { class: 'btn2 sm', onclick: () => reveal(false) }, 'Show me'), h('button', { class: 'link-btn small', onclick: learn }, 'Stop'));
    if (mode === 'quiz' && quiz === 'name') {
      const pool = places().filter(p => p.name !== cur.name && p.kind === cur.kind);
      const opts = [cur, ...pool.sort(() => Math.random() - .5).slice(0, 3)].sort(() => Math.random() - .5);
      panel.replaceChildren(h('div', { class: 'k' }, `${total - queue.length} of ${total} · score ${score}`), h('h3', {}, 'What is the red ' + (cur.kind === 'line' ? 'river' : cur.kind === 'area' ? 'area' : 'marker') + '?'),
        h('div', { class: 'opt-list' }, opts.map(o => h('button', { class: 'opt', onclick: e => { if (answered) return; const ok = o.name === cur.name; e.currentTarget.classList.add(ok ? 'right' : 'wrong'); layer.clearLayers(); reveal(ok, ok ? '' : 'It is ' + cur.name); } }, o.name))),
        h('button', { class: 'link-btn small', onclick: learn }, 'Stop'));
    }
    if (mode === 'done') panel.replaceChildren(h('h3', {}, `Done: ${score} of ${total}`), h('div', { class: 'row gap wrap' }, h('button', { class: 'btn', onclick: () => start(quiz) }, 'Try again'), h('button', { class: 'btn2', onclick: learn }, 'Back to learning')));
  };
  const drawPickers = () => {
    const inScope = ALL_SETS.filter(s => scope === 'all' || s.scope === scope);
    pickers.replaceChildren(
      h('div', { class: 'tabs wrap', role: 'tablist', 'aria-label': 'Which geography' }, Object.entries(SCOPES).map(([k, v]) => h('button', { role: 'tab', 'aria-selected': scope === k, class: scope === k ? 'on' : '', onclick: () => { scope = localStorage.mapScope = k; chosen = null; drawPickers(); view(); learn(); } }, v.label))),
      h('div', { class: 'set-chips' }, h('button', { class: 'chip ' + (!chosen ? 'info' : ''), onclick: () => { chosen = null; drawPickers(); learn(); } }, `All sets (${inScope.reduce((a, s) => a + s.count, 0)})`),
        inScope.map(s => h('button', { class: 'chip ' + (chosen === s.id ? 'info' : ''), title: s.note || s.source, onclick: () => { chosen = s.id; drawPickers(); learn(); } }, `${s.title} (${s.count})`))),
      (() => { const notes = inScope.filter(s => !chosen || s.id === chosen).map(s => s.note).filter(Boolean); return notes.length ? h('p', { class: 'small muted' }, notes.join(' ')) : null; })());
  };
  drawPickers();
  el.append(
    h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, 'Maps'), h('h1', {}, 'Map practice and map tools'), h('p', { class: 'muted' }, 'Choose Haryana, India or world geography, pick a set (rivers, mountains, seas, ports, airports, capitals and more), learn it on a labelled map, then practise on a map with no names.'))),
    h('div', { class: 'warn-text small card' }, 'Boundaries: the base map comes from OpenStreetMap and its international boundaries may not match the Government of India\'s official boundary. For exams, learn boundaries from Survey of India maps (#13 below).'),
    pickers,
    h('div', { class: 'map-wrap' }, mapEl, panel),
    h('p', { class: 'small muted' }, 'Rivers, regions, peaks, seas, ports, airports and capitals: Natural Earth (public domain), simplified, so lines and areas are approximate. Haryana cities: approximate town centres. Learning map: © OpenStreetMap contributors. Practice map: NASA Blue Marble via NASA EOSDIS GIBS (no place names).'),
    h('section', { class: 'card' }, h('h2', {}, 'Map collections and portals'), h('p', { class: 'small muted' }, 'From your checked list; they open on their own sites.'),
      h('div', { class: 'tool-chips' }, MAP_TOOLS.map(n => TOOLS.find(t => t.n === n)).filter(Boolean).map(t => h('a', { class: 'tool-chip', href: t.url, target: '_blank', rel: 'noopener' }, h('b', {}, '#' + t.n + ' ' + t.name), h('span', { class: 'small muted' }, (t.status !== 'Works' ? t.status + ' · ' : '') + t.cost), icon('ext', 14))))));
  let ro;
  setTimeout(async () => {
    try {
      const L = await leaflet();
      const sc = SCOPES[scope];
      map = L.map(mapEl, { zoomControl: true, worldCopyJump: true }).setView(sc.center, sc.zoom);
      labelled = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap contributors' }).addTo(map);
      const GIBS = ['https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg',
        'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg',
        'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg'];
      let gi = 0, errs = 0, oks = 0;
      blank = L.tileLayer(GIBS[0], { maxNativeZoom: 8, maxZoom: 11, attribution: 'NASA Blue Marble, NASA EOSDIS GIBS' });
      blank.on('tileload', () => { oks++; });
      blank.on('tileerror', () => { if (oks) return; if (++errs >= 4) { errs = 0; gi++; if (gi < GIBS.length) blank.setUrl(GIBS[gi]); else { mapEl.style.background = '#DCE3E8'; toast('The practice background could not load, so the map is plain. Practice still works.'); } } });
      layer = L.layerGroup().addTo(map);
      learn();
      map.on('click', e => { if (mode === 'quiz' && quiz === 'tap' && cur) tapAnswer([e.latlng.lat, e.latlng.lng]); });
      ro = new ResizeObserver(() => map.invalidateSize()); ro.observe(mapEl);
    } catch (e) { mapEl.replaceChildren(h('p', { class: 'pad' }, 'The map could not load. It needs an internet connection.')); drawPanel(); }
  }, 30);
  return { el, title: 'Maps', crumb: 'Maps', ctx: 'tool:geo-ind1:maps', cleanup: () => { ro?.disconnect(); map?.remove(); } };
}
