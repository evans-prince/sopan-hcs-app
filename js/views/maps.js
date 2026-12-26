import { S, change, IDX } from '../state.js';
import { MAP_SETS } from '../data/content.js';
import { TOOLS } from '../data/tools.js';
import { h, icon, toast, chip } from '../ui.js';

// Map practice on OpenStreetMap tiles with Leaflet (bundled). Tiles load from the internet.
let leafletP;
function leaflet() {
  if (window.L) return Promise.resolve(window.L);
  return leafletP ||= new Promise((res, rej) => {
    const css = h('link', { rel: 'stylesheet', href: 'vendor/leaflet/leaflet.css' }); document.head.append(css);
    const s = h('script', { src: 'vendor/leaflet/leaflet.js' }); s.onload = () => res(window.L); s.onerror = rej; document.head.append(s);
  });
}
const dist = (a, b) => { const R = 6371, r = Math.PI / 180; const dLat = (b[0] - a[0]) * r, dLon = (b[1] - a[1]) * r; const x = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLon / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
const MAP_TOOLS = [10, 13, 14, 12, 11, 21, 19, 22, 37];

export function render() {
  const el = h('div', { class: 'page' });
  const set = MAP_SETS.haryana;
  const mapEl = h('div', { class: 'map', id: 'practice-map' });
  const panel = h('div', { class: 'map-panel' });
  let map, mode = 'learn', queue = [], cur = null, score = 0, tries = 0, layer;
  const best = S.data.mapBest || {};
  // Quiz uses a base map with no place names (NASA GIBS Blue Marble relief, public domain), so the map never gives the answer away.
  let labelled, blank;
  const base = which => { if (!map) return; const [on, off] = which === 'blank' ? [blank, labelled] : [labelled, blank]; if (map.hasLayer(off)) map.removeLayer(off); if (!map.hasLayer(on)) on.addTo(map); on.bringToBack(); };
  const startQuiz = () => { base('blank'); map?.setView(set.center, set.zoom); mode = 'quiz'; queue = [...set.places].sort(() => Math.random() - .5); score = 0; tries = 0; next(); };
  const next = () => {
    layer?.clearLayers();
    cur = queue.shift();
    if (!cur) { mode = 'done'; const pct = +(100 * score / set.places.length).toFixed(2); change(d => { d.mapBest = { ...(d.mapBest || {}), haryana: Math.max(pct, d.mapBest?.haryana || 0) }; }); drawPanel(); return; }
    drawPanel();
  };
  const drawPanel = () => {
    if (mode === 'learn') panel.replaceChildren(h('h3', {}, 'Learn'), h('p', { class: 'small' }, 'All places are pinned. Tap a pin to see its name. When ready, start the quiz: the app names a place and you tap where it is.'),
      h('button', { class: 'btn', onclick: () => { startQuiz(); } }, 'Start map quiz'), best.haryana != null ? h('p', { class: 'small muted' }, `Best score: ${Number(best.haryana).toFixed(2)}%`) : null);
    if (mode === 'quiz') panel.replaceChildren(h('div', { class: 'k' }, `Place ${set.places.length - queue.length} of ${set.places.length} · score ${score}`), h('h3', {}, 'Tap: ' + cur.name), h('p', { class: 'small muted' }, 'Within 25 km counts as right. The quiz map has no place names; rivers and hills are your clues.'), h('button', { class: 'btn2 sm', onclick: () => { showAnswer(null); } }, 'Show me'));
    if (mode === 'done') panel.replaceChildren(h('h3', {}, `Done: ${score} of ${set.places.length}`), h('button', { class: 'btn', onclick: startQuiz }, 'Try again'), h('button', { class: 'btn2', onclick: () => { mode = 'learn'; base('labelled'); pinsAll(); drawPanel(); } }, 'Back to learning'));
  };
  const showAnswer = (ll) => {
    const L = window.L; layer.clearLayers();
    L.circleMarker(cur.ll, { radius: 9, color: '#0F8A6A', fillOpacity: .8 }).addTo(layer).bindTooltip(cur.name, { permanent: true });
    if (ll) { L.circleMarker(ll, { radius: 7, color: '#C23B5A', fillOpacity: .8 }).addTo(layer); L.polyline([ll, cur.ll], { color: '#C23B5A', dashArray: '4 6' }).addTo(layer); }
    const km = ll ? dist(ll, cur.ll) : null;
    const ok = km != null && km <= 25;
    if (ok) score++;
    panel.replaceChildren(h('h3', {}, ok ? 'Right' : km != null ? `${Math.round(km)} km away` : 'Here it is'), h('p', {}, cur.name),
      cur.topic && IDX.nodes[cur.topic] ? h('a', { class: 'small', href: '#/topic/' + cur.topic }, 'Topic: ' + IDX.nodes[cur.topic].title) : null,
      h('button', { class: 'btn', onclick: next }, 'Next'));
  };
  const pinsAll = () => { const L = window.L; layer.clearLayers(); set.places.forEach(p => L.circleMarker(p.ll, { radius: 6, color: '#1F5FBF', fillOpacity: .7 }).addTo(layer).bindTooltip(p.name)); };
  el.append(
    h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, 'Maps'), h('h1', {}, 'Map practice and map tools'), h('p', { class: 'muted' }, 'Practise locating Haryana\'s cities and sites on a real map, then use the official map portals for boundaries and thematic maps.'))),
    h('div', { class: 'warn-text small card' }, 'Boundaries: the base map comes from OpenStreetMap and its international boundaries may not match the Government of India\'s official boundary. For exams, learn boundaries from Survey of India maps (#13 below).'),
    h('div', { class: 'map-wrap' }, mapEl, panel),
    h('p', { class: 'small muted' }, 'Learning map: © OpenStreetMap contributors. Quiz map: NASA Blue Marble shaded relief via NASA EOSDIS GIBS (no place names). Place coordinates are approximate town centres.'),
    h('section', { class: 'card' }, h('h2', {}, 'Map collections and portals'), h('p', { class: 'small muted' }, 'From your checked list; they open on their own sites.'),
      h('div', { class: 'tool-chips' }, MAP_TOOLS.map(n => TOOLS.find(t => t.n === n)).filter(Boolean).map(t => h('a', { class: 'tool-chip', href: t.url, target: '_blank', rel: 'noopener' }, h('b', {}, '#' + t.n + ' ' + t.name), h('span', { class: 'small muted' }, (t.status !== 'Works' ? t.status + ' · ' : '') + t.cost), icon('ext', 14))))));
  let ro;
  setTimeout(async () => {
    try {
      const L = await leaflet();
      map = L.map(mapEl, { zoomControl: true }).setView(set.center, set.zoom);
      labelled = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap contributors' }).addTo(map);
      // GIBS URL forms differ for layers without a date; try each until tiles load. No form ever shows place names.
      const GIBS = ['https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg',
        'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg',
        'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg'];
      let gi = 0, errs = 0, oks = 0;
      blank = L.tileLayer(GIBS[0], { maxNativeZoom: 8, maxZoom: 11, attribution: 'NASA Blue Marble, NASA EOSDIS GIBS' });
      blank.on('tileload', () => { oks++; });
      blank.on('tileerror', () => { if (oks) return; if (++errs >= 4) { errs = 0; gi++; if (gi < GIBS.length) blank.setUrl(GIBS[gi]); else { mapEl.style.background = '#DCE3E8'; toast('The quiz background could not load, so the map is plain. The quiz still works.'); } } });
      layer = L.layerGroup().addTo(map);
      pinsAll(); drawPanel();
      map.on('click', e => { if (mode === 'quiz' && cur) showAnswer([e.latlng.lat, e.latlng.lng]); });
      ro = new ResizeObserver(() => map.invalidateSize()); ro.observe(mapEl);
    } catch (e) { mapEl.replaceChildren(h('p', { class: 'pad' }, 'The map could not load. It needs an internet connection.')); }
  }, 30);
  return { el, title: 'Maps', crumb: 'Maps', ctx: 'tool:geo-har:maps', cleanup: () => { ro?.disconnect(); map?.remove(); } };
}
