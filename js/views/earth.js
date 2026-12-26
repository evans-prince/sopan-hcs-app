import { EARTH_LAYERS, EARTH_SRC, GEO_TIME, GEO_EVENTS, GEO_TIME_SRC } from '../data/content.js';
import { TOOLS } from '../data/tools.js';
import { h, svg, icon, srcLink } from '../ui.js';

// Earth lab: two built-in teaching visuals (interior, deep time) plus several outside globes to choose from.
const GLOBES = [
  { name: 'Google Earth (#15 in your list)', url: 'https://earth.google.com/web/', what: 'Fly over real terrain in 3D; good for landforms and Haryana\'s relief.', how: 'Opens on its own site' },
  { name: 'Ancient Earth globe (Ian Webster)', url: 'https://dinosaurpictures.org/ancient-earth', what: 'Spin a globe of the continents at any point in the last 750 million years.', how: 'Opens on its own site; jump to a year below' },
  { name: 'EarthViewer (HHMI BioInteractive)', url: 'https://www.biointeractive.org/classroom-resources/earthviewer', what: 'Scroll through 4.5 billion years: continents, atmosphere, temperature.', how: 'Opens on its own site' },
  { name: 'NASA Worldview', url: 'https://worldview.earthdata.nasa.gov/', what: 'Satellite images of any day: fires, floods, stubble burning, dust.', how: 'Opens on its own site' },
  { name: 'earth.nullschool (#16)', url: 'https://earth.nullschool.net/', what: 'Live winds, ocean currents and pollution on a globe.', how: 'Opens on its own site' },
  { name: 'Zoom Earth (#18)', url: 'https://zoom.earth/', what: 'Live weather, cyclones and fires.', how: 'Opens on its own site' },
  { name: 'PhET Plate Tectonics (#56)', url: 'https://phet.colorado.edu/en/simulations/plate-tectonics', what: 'Move plates and watch mountains, trenches and volcanoes form.', how: 'Opens on PhET; check it runs in your browser' },
  { name: 'NASA\'s Eyes (#58)', url: 'https://science.nasa.gov/eyes', what: 'Earth and the solar system in 3D from NASA.', how: 'Opens on its own site' },
];

export function render() {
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
  const drawTime = () => {
    const W = 900, x = m => 20 + (1 - m / 4567) * (W - 40);
    const s = svg('svg', { viewBox: `0 0 ${W} 150`, class: 'geo-time', role: 'img', 'aria-label': 'Geologic time scale' });
    GEO_TIME.forEach(e => { s.append(svg('rect', { x: x(e.from), y: 30, width: Math.max(2, x(e.to) - x(e.from)), height: 40, fill: e.color })); if (x(e.to) - x(e.from) > 60) s.append(svg('text', { x: (x(e.from) + x(e.to)) / 2, y: 55, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: '#16181D' }, e.name)); });
    s.append(svg('text', { x: x(4567), y: 22, 'font-size': 11, fill: '#5E626B' }, '4,567 million years ago'), svg('text', { x: x(0), y: 22, 'text-anchor': 'end', 'font-size': 11, fill: '#5E626B' }, 'today'));
    GEO_EVENTS.forEach((e, i) => { s.append(svg('line', { x1: x(e.ma), y1: 70, x2: x(e.ma), y2: 90 + (i % 2) * 22, stroke: '#30343B' })); s.append(svg('text', { x: x(e.ma), y: 102 + (i % 2) * 22, 'font-size': 10.5, 'text-anchor': i === GEO_EVENTS.length - 1 ? 'end' : 'middle', fill: '#30343B' }, e.label)); });
    s.append(svg('line', { x1: x(ma), y1: 24, x2: x(ma), y2: 76, stroke: '#1F5FBF', 'stroke-width': 3 }));
    const era = GEO_TIME.find(e => ma <= e.from && ma >= e.to);
    const slider = h('input', { type: 'range', min: 0, max: 750, value: ma, 'aria-label': 'Millions of years ago', oninput: e => { ma = +e.target.value; drawTime(); } });
    timeBox.replaceChildren(h('div', { class: 'h-scroll' }, s), h('div', { class: 'row gap wrap' }, h('label', { class: 'small' }, `Pick a time: ${ma} million years ago (${era?.name || ''}) `, slider),
      h('a', { class: 'btn sm', href: `https://dinosaurpictures.org/ancient-earth#${Math.round(ma / 10) * 10}`, target: '_blank', rel: 'noopener' }, icon('globe', 16), ` See Earth ${ma} Ma on the Ancient Earth globe`)),
      h('div', { class: 'small muted' }, 'Era boundaries: ', srcLink(GEO_TIME_SRC), '. Event dates: ', GEO_EVENTS.map((e, i) => [i ? ', ' : '', srcLink(e.src, e.label.split(' (')[0])])));
  };
  drawPie(); drawInfo(); drawTime();
  el.append(
    h('div', { class: 'page-head' }, h('div', {}, h('div', { class: 'k' }, 'Earth lab'), h('h1', {}, 'Inside the Earth, and Earth through time'), h('p', { class: 'muted' }, 'Tap a layer to learn it. Slide through deep time, then open a globe to see the continents at that moment. Pick whichever globe suits the question.'))),
    h('div', { class: 'grid-2' }, h('section', { class: 'card center' }, h('h2', {}, 'Layers of the Earth'), pie, h('p', { class: 'small muted' }, 'Thicknesses to scale except the crust, which is drawn thicker so you can tap it.')), h('section', { class: 'card' }, info)),
    h('section', { class: 'card' }, h('h2', {}, 'Deep time'), timeBox),
    h('section', { class: 'card' }, h('h2', {}, 'Globes and Earth viewers'), h('p', { class: 'small muted' }, 'Free tools. Most do not allow being shown inside another app, so they open on their own sites. Time there is not counted by the app timer.'),
      h('div', { class: 'tool-chips' }, GLOBES.map(g => h('a', { class: 'tool-chip', href: g.url, target: '_blank', rel: 'noopener' }, h('b', {}, g.name), h('span', { class: 'small' }, g.what), h('span', { class: 'small muted' }, g.how), icon('ext', 14))))));
  return { el, title: 'Earth lab', crumb: 'Earth lab', ctx: 'tool:geo-earth:earth' };
}
