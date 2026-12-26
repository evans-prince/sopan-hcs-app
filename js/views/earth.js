import { EARTH_LAYERS, EARTH_SRC, GEO_TIME, GEO_EVENTS, GEO_TIME_SRC } from '../data/content.js';
import { TOOLS } from '../data/tools.js';
import { h, svg, icon, srcLink } from '../ui.js';
import { MODULES, LAB_GROUPS, moduleQuiz, dragSlider } from '../earthmods.js';
import { IDX } from '../state.js';

// Earth lab: two built-in teaching visuals (interior, deep time) plus several outside globes to choose from.
const GLOBES = [
  { name: 'Google Earth (#15 in your list)', url: 'https://earth.google.com/web/', what: 'Fly over real terrain in 3D; good for landforms and Haryana\'s relief.', how: 'Opens on its own site' },
  { name: 'Ancient Earth globe (Ian Webster)', url: 'https://dinosaurpictures.org/ancient-earth', what: 'Spin a globe of the continents at any point in the last 750 million years.', how: 'Opens on its own site; jump to a year below' },
  { name: 'EarthViewer (HHMI BioInteractive)', url: 'https://www.biointeractive.org/classroom-resources/earthviewer', what: 'Scroll through 4.5 billion years: continents, atmosphere, temperature.', how: 'Opens on its own site' },
  { name: 'NASA Worldview', url: 'https://worldview.earthdata.nasa.gov/', what: 'Satellite images of any day: fires, floods, stubble burning, dust.', how: 'Opens on its own site' },
  { name: 'earth.nullschool (#16)', url: 'https://earth.nullschool.net/', what: 'Live winds, ocean currents and pollution on a globe.', how: 'Opens on its own site' },
  { name: 'Zoom Earth (#18)', url: 'https://zoom.earth/', what: 'Live weather, cyclones and fires.', how: 'Opens on its own site' },
  { name: 'PhET Plate Tectonics (#56)', url: 'https://phet.colorado.edu/en/simulations/plate-tectonics', what: 'Move plates and watch mountains, trenches and volcanoes form.', how: 'Opens on PhET; check it runs in your browser' },
  { name: 'NASA\'s Eyes (#58)', url: 'https://science.nasa.gov/eyes', what: 'Earth, the solar system, spacecraft and exoplanets in 3D from NASA.', how: 'Opens on its own site' },
  { name: 'Stellarium Web (#59)', url: 'https://stellarium.com/sky', what: 'The live night sky with planets, for any place and time.', how: 'Opens on its own site' },
  { name: 'Astronomy simulations (University of Nebraska)', url: 'https://astro.unl.edu/animationsLinks.html', what: 'Dozens of small free simulations: seasons, moon phases, eclipses, orbits.', how: 'Opens on its own site; the ones at astro.unl.edu/smartphone suit a tablet' },
  { name: 'Bhuvan, ISRO (#10)', url: 'https://bhuvan.nrsc.gov.in/home', what: 'India\'s own satellite maps: land use, soil, disasters.', how: 'Opens on its own site' },
  { name: 'OLabs (#57)', url: 'https://olabs.edu.in', what: 'Free Indian school science labs: physics, chemistry, biology.', how: 'Opens on its own site' },
];

export function render([mod] = []) {
  const M = MODULES.find(x => x.id === mod);
  if (M) return moduleView(M);
  let sel = 'crust', ma = 66;
  const el = h('div', { class: 'page' });
  const info = h('div', { class: 'layer-info' });
  const R = 200, cx = 220, cy = 220;
  const pie = svg('svg', { viewBox: '0 0 440 440', class: 'earth-svg', role: 'img', 'aria-label': 'Cut-away of Earth\'s layers' });
  const drawPie = () => {
    pie.replaceChildren();
    [...EARTH_LAYERS].forEach(l => {
      const r = R * (1 - l.from / 6371);
      const vr = l.id === 'crust' ? R : r; // crust drawn exaggerated so it can be tapped
      const g = svg('g', { class: 'layer', tabindex: 0, role: 'button', 'aria-label': l.name, onclick: () => { sel = l.id; drawPie(); drawInfo(); }, onkeydown: e => { if (e.key === 'Enter') { sel = l.id; drawPie(); drawInfo(); } } });
      g.append(svg('path', { d: `M${cx},${cy} L${cx},${cy - vr} A${vr},${vr} 0 1,1 ${cx - vr},${cy} Z`, fill: l.color, stroke: sel === l.id ? '#16181D' : '#fff', 'stroke-width': sel === l.id ? 3 : 1.5 }));
      g.append(svg('path', { d: `M${cx},${cy - vr} A${vr},${vr} 0 0,0 ${cx - vr},${cy}`, fill: 'none', stroke: '#fff', 'stroke-width': 0 }));
      pie.append(g);
    });
    // the cut-away quarter shows the outer surface
    pie.append(svg('path', { d: `M${cx},${cy} L${cx - R},${cy} A${R},${R} 0 0,1 ${cx},${cy - R} Z`, fill: '#2C6FA8' }));
    pie.append(svg('path', { d: `M${cx - R * .8},${cy - R * .25} q40,-60 90,-40 q30,10 40,-30`, fill: 'none', stroke: '#5EA35A', 'stroke-width': 18, 'stroke-linecap': 'round', opacity: .9 }));
    const lab = [['Crust', 0.99], ['Mantle', 0.7], ['Outer core', 0.42], ['Inner core', 0.12]];
    lab.forEach(([t, f]) => pie.append(svg('text', { x: cx + 12, y: cy + R * f + (f > .9 ? -6 : 0), 'font-size': 13, 'font-weight': 700, fill: '#16181D' }, t)));
    ['Moho', 'Gutenberg (2,900 km)', 'Lehmann (5,150 km)'].forEach((t, i) => { const f = [0.995, 1 - 2900 / 6371, 1 - 5150 / 6371][i]; pie.append(svg('text', { x: cx - 8, y: cy + R * f - 4, 'text-anchor': 'end', 'font-size': 10.5, fill: '#30343B' }, t)); });
  };
  const drawInfo = () => { const l = EARTH_LAYERS.find(x => x.id === sel); info.replaceChildren(h('h3', {}, l.name), h('div', { class: 'row gap wrap' }, h('span', { class: 'chip' }, l.label), h('span', { class: 'chip info' }, l.state)), h('p', {}, l.detail), h('div', { class: 'small' }, 'Sources: ', EARTH_SRC.map((s, i) => [i ? ' · ' : '', srcLink(s)])), h('a', { class: 'small', href: '#/topic/geo-earth' }, 'Topic: The Earth: interior, rocks and plate tectonics')); };
  // deep time bar
  const timeBox = h('div', {});
  // Labels are placed in rows so they never overlap: each label goes into the first row where it fits.
  const place = (labels, W) => {
    const rows = [];
    return labels.map(l => {
      const w = l.text.length * 6.8 + 12;
      const x = Math.min(W - w / 2 - 4, Math.max(w / 2 + 4, l.x));
      let r = rows.findIndex(end => end < x - w / 2);
      if (r < 0) { rows.push(0); r = rows.length - 1; }
      rows[r] = x + w / 2;
      return { ...l, lx: x, row: r };
    });
  };
  const bar = (title, from, to, events, eras, W = 900) => {
    const x = m => 20 + ((from - m) / (from - to)) * (W - 40);
    const evs = place(events.filter(e => e.ma <= from && e.ma >= to).sort((a, b) => b.ma - a.ma).map(e => ({ x: x(e.ma), text: e.label, ma: e.ma, src: e.src })), W);
    const narrow = place(eras.filter(e => x(e.to) - x(e.from) < e.name.length * 7 + 12).map(e => ({ x: (x(Math.min(e.from, from)) + x(Math.max(e.to, to))) / 2, text: e.name })), W);
    const top = 28 + narrow.reduce((a, l) => Math.max(a, (l.row + 1) * 16), 0);
    const H = top + 40 + 16 + evs.reduce((a, l) => Math.max(a, (l.row + 1) * 18), 0) + 10;
    const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'geo-time', role: 'img', 'aria-label': title });
    s.append(svg('text', { x: 20, y: 14, 'font-size': 12, 'font-weight': 700, fill: '#30343B' }, title));
    eras.forEach(e => { const a = x(Math.min(e.from, from)), b = x(Math.max(e.to, to)); if (b <= a) return; s.append(svg('rect', { x: a, y: top, width: Math.max(2, b - a), height: 36, fill: e.color })); if (b - a >= e.name.length * 7 + 12) s.append(svg('text', { x: (a + b) / 2, y: top + 23, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: '#16181D' }, e.name)); });
    narrow.forEach(l => { s.append(svg('text', { x: l.lx, y: top - 6 - l.row * 16, 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 700, fill: '#30343B' }, l.text)); s.append(svg('line', { x1: l.x, y1: top - 4 - l.row * 16 + 2, x2: l.x, y2: top, stroke: '#9A9EA6' })); });
    s.append(svg('text', { x: 20, y: top + 50, 'font-size': 10.5, fill: '#5E626B' }, from.toLocaleString() + ' Ma'), svg('text', { x: W - 20, y: top + 50, 'text-anchor': 'end', 'font-size': 10.5, fill: '#5E626B' }, to ? to + ' Ma' : 'today'));
    evs.forEach(l => { const y = top + 70 + l.row * 18; s.append(svg('line', { x1: l.x, y1: top + 36, x2: l.x, y2: y - 11, stroke: '#30343B', 'stroke-width': 1 })); s.append(svg('text', { x: l.lx, y, 'text-anchor': 'middle', 'font-size': 11, fill: '#16181D' }, l.text)); });
    if (ma <= from && ma >= to) s.append(svg('line', { x1: x(ma), y1: top - 2, x2: x(ma), y2: top + 38, stroke: '#1F5FBF', 'stroke-width': 3 }));
    return s;
  };
  // The slider sits outside the parts that are redrawn, so a drag is not cut off.
  const timeTop = h('div', { class: 'stack' }), timeEnd = h('div', { class: 'stack' }), sMa = dragSlider({ min: 0, max: 750, value: ma, 'aria-label': 'Millions of years ago' }, v => { ma = v; drawTime(); });
  timeBox.append(timeTop, sMa.el, timeEnd);
  const drawTime = () => {
    const era = GEO_TIME.find(e => ma <= e.from && ma >= e.to);
    sMa.sync(ma, `Pick a time: ${ma} million years ago (${era?.name || ''}) `);
    timeTop.replaceChildren(h('div', { class: 'h-scroll' }, bar("All of Earth's history (4,567 million years)", 4567, 0, GEO_EVENTS.filter(e => e.ma > 600), GEO_TIME)),
      h('div', { class: 'h-scroll' }, bar('Zoomed in: the last 600 million years', 600, 0, GEO_EVENTS.filter(e => e.ma <= 600), GEO_TIME)));
    timeEnd.replaceChildren(h('div', { class: 'row gap wrap' },
      h('a', { class: 'btn sm', href: `https://dinosaurpictures.org/ancient-earth#${Math.round(ma / 10) * 10}`, target: '_blank', rel: 'noopener' }, icon('globe', 16), ` See Earth ${ma} Ma on the Ancient Earth globe`)),
      h('div', { class: 'small muted' }, 'Era boundaries: ', srcLink(GEO_TIME_SRC), '. Event dates: ', GEO_EVENTS.map((e, i) => [i ? ', ' : '', srcLink(e.src, e.label.split(' (')[0])])));
  };
  drawPie(); drawInfo(); drawTime();
  el.append(
    moduleGrid(),
    h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, 'Earth lab'), h('h1', {}, 'Inside the Earth, and Earth through time'), h('p', { class: 'muted' }, 'Tap a layer to learn it. Slide through deep time, then open a globe to see the continents at that moment. Pick whichever globe suits the question.'))),
    h('div', { class: 'grid-2' }, h('section', { class: 'card center' }, h('h2', {}, 'Layers of the Earth'), pie, h('p', { class: 'small muted' }, 'Thicknesses to scale except the crust, which is drawn thicker so you can tap it.')), h('section', { class: 'card' }, info)),
    h('section', { class: 'card' }, h('h2', {}, 'Deep time'), timeBox),
    h('section', { class: 'card' }, h('h2', {}, 'Globes and Earth viewers'), h('p', { class: 'small muted' }, 'Free tools. Most do not allow being shown inside another app, so they open on their own sites. Time there is not counted by the app timer.'),
      h('div', { class: 'tool-chips' }, GLOBES.map(g => h('a', { class: 'tool-chip', href: g.url, target: '_blank', rel: 'noopener' }, h('b', {}, g.name), h('span', { class: 'small' }, g.what), h('span', { class: 'small muted' }, g.how), icon('ext', 14))))));
  return { el, title: 'Earth lab', crumb: 'Earth lab', ctx: 'tool:geo-earth:earth' };
}

// ---- Earth lab modules (update 8) ----
function moduleGrid() {
  return h('section', { class: 'card' }, h('h2', {}, 'Lab modules'), h('p', { class: 'small muted' }, 'Turn the 3D ones with a finger, pinch to zoom, and move the time knob. Each has a card for everything you tap, practice questions, key points and sources. The interior of the Earth and deep time are below.'),
    LAB_GROUPS.map(([g, list]) => [h('h3', { class: 'lab-group' }, g), h('div', { class: 'ex-grid' }, list.map(m => h('a', { class: 'ex-tile', href: '#/earth/' + m.id }, h('div', { class: 'ex-title' }, m.title), h('div', { class: 'small muted' }, IDX.nodes[m.topic]?.title || ''))))]));
}
export function moduleView(m) {
  const el = h('div', { class: 'page' });
  const i = MODULES.indexOf(m), prev = MODULES[i - 1], next = MODULES[i + 1];
  el.append(
    h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, h('a', { href: '#/earth' }, 'Earth lab'), ' › module'), h('h1', {}, m.title),
      IDX.nodes[m.topic] ? h('p', { class: 'muted' }, 'Syllabus topic: ', h('a', { href: '#/topic/' + m.topic }, IDX.nodes[m.topic].title)) : null)),
    h('div', { class: m.wide ? 'stack' : 'grid-2' }, h('section', { class: 'card' + (m.wide ? '' : ' center') }, m.visual()),
      h('section', { class: 'card' }, h('h2', {}, 'Key points'), h('ul', {}, m.points.map(p => h('li', {}, p))), h('div', { class: 'small' }, 'Check these in: ', m.src.map((x, k) => [k ? ' · ' : '', srcLink(x)]), ' and your NCERT geography books.'))),
    h('section', { class: 'card' }, h('h2', {}, 'Check yourself'), moduleQuiz(m)),
    h('div', { class: 'row between wrap gap' }, prev ? h('a', { class: 'btn2 sm', href: '#/earth/' + prev.id }, '‹ ' + prev.title) : h('span'), next ? h('a', { class: 'btn2 sm', href: '#/earth/' + next.id }, next.title + ' ›') : h('span')));
  return { el, title: m.title + ' · Earth lab', crumb: 'Earth lab', ctx: 'tool:' + m.topic + ':earth' };
}
