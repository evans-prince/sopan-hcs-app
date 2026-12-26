// Earth lab modules (update 8). Each module: a visual or interactive first, key points, sources, its syllabus
// topic and a few check questions. Facts are standard textbook geography; each module names where to check them.
import { h, svg, toast } from './ui.js';
import { S, uid, save, IDX } from './state.js';
import { dragSlider } from './lab/stage.js';
import { aiExplain } from './aiexplain.js';
import { SPACE } from './lab/space.js';
import { EARTH3D } from './lab/earth3d.js';
import { LANDLAB } from './lab/land.js';
import { TECHLAB } from './lab/tech.js';
export { dragSlider };

const W = p => ({ label: 'Wikipedia: ' + p.replace(/_/g, ' '), url: 'https://en.wikipedia.org/wiki/' + p });
const deg = Math.PI / 180;

// ---------- 1. Seasons and insolation: Earth-Sun simulator ----------
// Drag left or right on a picture to change its value: get() at the start, set(new value) while moving.
function dragPicture(el, get, set, perPx) {
  let x0 = null, v0 = 0;
  el.classList.add('drag-pic');
  el.addEventListener('pointerdown', e => { x0 = e.clientX; v0 = get(); try { el.setPointerCapture(e.pointerId); } catch { /* not supported */ } });
  el.addEventListener('pointermove', e => { if (x0 != null) set(v0 + (e.clientX - x0) * perPx); });
  ['pointerup', 'pointercancel'].forEach(t => el.addEventListener(t, () => { x0 = null; }));
}
function seasons() {
  let day = 172, lat = 29; // 21 June, Haryana's latitude
  const box = h('div', {});
  const pic = h('div', {}), out = h('div', { class: 'stack' });
  const sDay = dragSlider({ min: 1, max: 365, value: day, 'aria-label': 'Day of the year' }, v => { day = v; draw(); });
  const sLat = dragSlider({ min: -66, max: 75, value: lat, 'aria-label': 'Latitude' }, v => { lat = v; draw(); });
  const draw = () => {
    const dec = 23.44 * Math.sin(2 * Math.PI * (284 + day) / 365); // declination: latitude where the noon Sun is overhead
    const x = -Math.tan(lat * deg) * Math.tan(dec * deg);
    const hours = x <= -1 ? 24 : x >= 1 ? 0 : 2 * Math.acos(x) / deg / 15;
    const noon = 90 - Math.abs(lat - dec);
    const d = new Date(2027, 0, day); const date = d.toLocaleDateString(undefined, { day: 'numeric', month: 'long' });
    const g = svg('svg', { viewBox: '0 0 420 220', class: 'earth-svg', role: 'img', 'aria-label': 'Sun rays on Earth' });
    const cx = 260, cy = 110, r = 80;
    g.append(svg('circle', { cx: 40, cy, r: 26, fill: '#F2B705' }));
    for (let i = -3; i <= 3; i++) g.append(svg('line', { x1: 70, y1: cy + i * 22, x2: cx - r - 4, y2: cy + i * 22, stroke: '#F2B705', 'stroke-width': 2, 'stroke-dasharray': '6 5' }));
    const tilt = 23.44 * Math.cos(2 * Math.PI * (day - 172) / 365); // axis leaning towards the Sun in June
    g.append(svg('circle', { cx, cy, r, fill: '#2C6FA8' }));
    g.append(svg('path', { d: `M${cx},${cy - r} A${r},${r} 0 0,1 ${cx},${cy + r} Z`, fill: 'rgba(0,0,0,.35)' })); // night side
    const grp = svg('g', { transform: `rotate(${-tilt} ${cx} ${cy})` });
    grp.append(svg('line', { x1: cx, y1: cy - r - 18, x2: cx, y2: cy + r + 18, stroke: '#16181D', 'stroke-width': 2 }));
    [0, 23.44, -23.44, 66.56, -66.56].forEach(l => { const y = cy - r * Math.sin(l * deg), hw = r * Math.cos(l * deg); grp.append(svg('line', { x1: cx - hw, y1: y, x2: cx + hw, y2: y, stroke: l === 0 ? '#fff' : 'rgba(255,255,255,.6)', 'stroke-width': l === 0 ? 2 : 1, 'stroke-dasharray': l === 0 ? '' : '3 3' })); });
    const ly = cy - r * Math.sin(lat * deg), lw = r * Math.cos(lat * deg);
    grp.append(svg('line', { x1: cx - lw, y1: ly, x2: cx + lw, y2: ly, stroke: '#F2B705', 'stroke-width': 3 }));
    g.append(grp);
    g.append(svg('text', { x: cx + r + 8, y: 24, 'font-size': 12, fill: '#30343B' }, 'N'));
    pic.replaceChildren(g); sDay.sync(day, `Date: ${date} `); sLat.sync(lat, `Your latitude: ${lat}° ${lat >= 0 ? 'N' : 'S'} `);
    out.replaceChildren(
      h('div', { class: 'row gap wrap' }, h('span', { class: 'chip info' }, `Sun overhead at noon: ${Math.abs(dec).toFixed(1)}° ${dec >= 0 ? 'N' : 'S'}`), h('span', { class: 'chip' }, `Day length here: ${Math.floor(hours)} h ${Math.round((hours % 1) * 60)} m`), h('span', { class: 'chip' }, noon <= 0 ? 'Sun below the horizon all day (polar night)' : hours >= 24 ? `Sun never sets (midnight sun) · noon height ${noon.toFixed(1)}°` : `Noon Sun height: ${noon.toFixed(1)}°`)),
      h('div', { class: 'row gap wrap' }, [['21 Mar', 80], ['21 Jun', 172], ['23 Sep', 266], ['22 Dec', 356]].map(([l, n]) => h('button', { class: 'btn2 sm', onclick: () => { day = n; draw(); } }, l))),
      h('p', { class: 'small muted' }, 'Day length uses the standard sunrise equation without refraction, so real sunrise tables differ by a few minutes.'));
  };
  dragPicture(pic, () => day, v => { day = ((Math.round(v) - 1) % 365 + 365) % 365 + 1; draw(); }, 0.6);
  box.append(pic, h('p', { class: 'small muted' }, 'Drag the picture left or right to move through the year, or use the sliders.'), sDay.el, sLat.el, out); draw(); return box;
}

// ---------- 2. Atmosphere layers ----------
function atmosphere() {
  const L = [['Troposphere', 0, 12, '#9CC9F0', 'Weather happens here. About 8 km high at the poles and 18 km at the equator. Temperature falls about 6.5 °C per km.'],
    ['Stratosphere', 12, 50, '#B7D7F5', 'Holds the ozone layer (about 15 to 35 km). Temperature rises with height. Jet aircraft fly in its lower part.'],
    ['Mesosphere', 50, 85, '#CFE3F8', 'Coldest layer, about -90 °C at its top. Meteors burn up here.'],
    ['Thermosphere', 85, 600, '#E4EEFA', 'Very thin air, heated by the Sun to over 1,000 °C. Contains the ionosphere, which reflects radio waves. Auroras and the ISS (about 400 km).'],
    ['Exosphere', 600, 1000, '#F1F5FB', 'The outermost fringe, fading into space.']];
  const info = h('div', { class: 'layer-info' });
  const g = svg('svg', { viewBox: '0 0 420 300', class: 'earth-svg', role: 'img', 'aria-label': 'Layers of the atmosphere' });
  const y = km => 290 - Math.log10(1 + km) / Math.log10(1001) * 280;
  const show = i => info.replaceChildren(h('h3', {}, L[i][0]), h('span', { class: 'chip' }, `${L[i][1]} to ${L[i][2]} km (average)`), h('p', {}, L[i][4]));
  L.forEach(([n, a, b, c], i) => { const r = svg('g', { tabindex: 0, role: 'button', class: 'layer', onclick: () => show(i), onkeydown: e => { if (e.key === 'Enter') show(i); } });
    r.append(svg('rect', { x: 20, y: y(b), width: 380, height: y(a) - y(b), fill: c, stroke: '#fff' }), svg('text', { x: 30, y: (y(a) + y(b)) / 2 + 5, 'font-size': 14, 'font-weight': 700, fill: '#16181D' }, n), svg('text', { x: 395, y: y(b) + 14, 'text-anchor': 'end', 'font-size': 11, fill: '#30343B' }, b + ' km'));
    g.append(r); });
  g.append(svg('rect', { x: 20, y: 290, width: 380, height: 10, fill: '#5EA35A' }));
  show(0);
  return h('div', {}, g, h('p', { class: 'small muted' }, 'Heights are on a stretched scale so the thin lower layers show. Tap a layer.'), info);
}

// ---------- 3. Pressure belts and planetary winds ----------
function winds() {
  const g = svg('svg', { viewBox: '0 0 440 360', class: 'earth-svg', role: 'img', 'aria-label': 'Pressure belts and planetary winds' });
  const cx = 150, cy = 180, r = 150, Y = l => cy - r * Math.sin(l * deg);
  g.append(svg('circle', { cx, cy, r, fill: '#DCEBF7', stroke: '#2C6FA8', 'stroke-width': 2 }));
  const belts = [[90, 'Polar high', 'H'], [60, 'Sub-polar low', 'L'], [30, 'Subtropical high (horse latitudes)', 'H'], [0, 'Equatorial low (doldrums, ITCZ)', 'L'], [-30, 'Subtropical high', 'H'], [-60, 'Sub-polar low', 'L'], [-90, 'Polar high', 'H']];
  belts.forEach(([l, n, t]) => { const y = Y(l), hw = r * Math.cos(l * deg);
    g.append(svg('line', { x1: cx - hw, y1: y, x2: cx + hw, y2: y, stroke: t === 'H' ? '#C23B5A' : '#1F5FBF', 'stroke-width': 2 }));
    g.append(svg('text', { x: cx + r + 14, y: y + 4, 'font-size': 11.5, fill: t === 'H' ? '#C23B5A' : '#1F5FBF' }, `${t} · ${n} (${Math.abs(l)}°)`)); });
  const arrow = (l1, l2, dir, label) => { const y = (Y(l1) + Y(l2)) / 2, x1 = cx - 50, x2 = cx + 50; g.append(svg('line', { x1: dir > 0 ? x1 : x2, y1: y + (dir > 0 ? 10 : -10) * Math.sign(l1 + l2 || 1) * 0, x2: dir > 0 ? x2 : x1, y2: y, stroke: '#16181D', 'stroke-width': 2, 'marker-end': 'url(#ah)' })); g.append(svg('text', { x: cx, y: y - 6, 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 700 }, label)); };
  const defs = svg('defs'); const m = svg('marker', { id: 'ah', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' }); m.append(svg('path', { d: 'M0,0 L10,5 L0,10 z', fill: '#16181D' })); defs.append(m); g.append(defs);
  arrow(60, 90, -1, 'Polar easterlies'); arrow(30, 60, 1, 'Westerlies'); arrow(0, 30, -1, 'NE trade winds'); arrow(0, -30, -1, 'SE trade winds'); arrow(-30, -60, 1, 'Westerlies'); arrow(-60, -90, -1, 'Polar easterlies');
  return h('div', {}, g, h('p', { class: 'small muted' }, 'Winds blow from high to low pressure and are turned by the Coriolis force: to the right in the northern hemisphere, to the left in the southern. Arrows show the direction the wind blows towards (east is right). The belts move north and south with the overhead Sun.'));
}

// ---------- 4. Tides ----------
function tides() {
  let moon = 0; const box = h('div', {});
  const pic = h('div', {}), out = h('div', {});
  const sMoon = dragSlider({ min: 0, max: 359, value: moon, 'aria-label': 'Moon position' }, v => { moon = v; draw(); });
  const draw = () => {
    const g = svg('svg', { viewBox: '0 0 420 240', class: 'earth-svg', role: 'img', 'aria-label': 'Tidal bulges' });
    const cx = 210, cy = 120; const a = moon * deg;
    g.append(svg('text', { x: 14, y: 124, 'font-size': 12, fill: '#B07D00' }, 'Sun ←'));
    const sunAlign = Math.abs(Math.cos(a)); // 1 when Sun, Earth and Moon are in line
    const stretch = 22 + 18 * sunAlign;
    g.append(svg('ellipse', { cx, cy, rx: 60 + stretch, ry: 60, fill: '#8FC1EA', transform: `rotate(${-moon} ${cx} ${cy})` }));
    g.append(svg('circle', { cx, cy, r: 56, fill: '#5EA35A' }));
    g.append(svg('circle', { cx: cx + 150 * Math.cos(a), cy: cy - 150 * Math.sin(a) * 0.7, r: 12, fill: '#C9CCD2' }));
    const kind = sunAlign > 0.92 ? 'Spring tide: Sun and Moon in line (new or full moon). Highest high tides, lowest low tides.' : sunAlign < 0.25 ? 'Neap tide: Sun and Moon at right angles (quarter moons). Smallest tidal range.' : 'Between spring and neap tide.';
    pic.replaceChildren(g); sMoon.sync(moon, 'Move the Moon around the Earth ');
    out.replaceChildren(
      h('p', {}, kind), h('p', { class: 'small muted' }, 'Two bulges: one facing the Moon (pulled most) and one on the far side. Most coasts get two high and two low tides a day, about 12 hours 25 minutes apart. Not to scale.'));
  };
  dragPicture(pic, () => moon, v => { moon = (Math.round(v) % 360 + 360) % 360; draw(); }, 0.8);
  box.append(pic, sMoon.el, out); draw(); return box;
}

// ---------- 5. Longitude and time ----------
function timeZones() {
  let lon = 76.9; const box = h('div', {});
  const pic = h('div', {}), out = h('div', {});
  const sLon = dragSlider({ min: -180, max: 180, step: 0.1, value: lon, 'aria-label': 'Longitude' }, v => { lon = v; draw(); });
  const draw = () => {
    const mins = lon * 4, ist = 82.5 * 4;
    const f = m => { const s = m < 0 ? '-' : '+'; m = Math.abs(m); return `${s}${Math.floor(m / 60)} h ${Math.round(m % 60)} min`; };
    const g = svg('svg', { viewBox: '0 0 420 120', class: 'earth-svg', role: 'img', 'aria-label': 'Longitude line' });
    g.append(svg('rect', { x: 10, y: 40, width: 400, height: 30, fill: '#DCEBF7' }));
    const X = l => 210 + l / 180 * 200;
    [[-180, '180°'], [0, '0° Greenwich'], [82.5, '82.5°E IST'], [180, '180°']].forEach(([l, t]) => { g.append(svg('line', { x1: X(l), y1: 34, x2: X(l), y2: 76, stroke: '#30343B' })); g.append(svg('text', { x: X(l), y: 92, 'text-anchor': 'middle', 'font-size': 10.5 }, t)); });
    g.append(svg('circle', { cx: X(lon), cy: 55, r: 7, fill: '#C23B5A' }));
    pic.replaceChildren(g); sLon.sync(lon, `Longitude: ${Math.abs(lon).toFixed(1)}° ${lon >= 0 ? 'E' : 'W'} `);
    out.replaceChildren(
      h('div', { class: 'row gap wrap' }, h('span', { class: 'chip info' }, 'Local solar time vs Greenwich: ' + f(mins)), h('span', { class: 'chip' }, 'vs Indian Standard Time: ' + f(mins - ist))),
      h('p', { class: 'small muted' }, 'The Earth turns 360° in 24 hours: 15° per hour, 1° every 4 minutes. IST is the time at 82°30′E (passing near Mirzapur), 5 h 30 min ahead of Greenwich. Delhi (about 77°E) sees the Sun about 22 minutes later than IST suggests.'));
  };
  box.append(pic, sLon.el, out); draw(); return box;
}

// ---------- 6. El Niño and La Niña ----------
function enso() {
  let mode = 'nino'; const box = h('div', {});
  const D = { normal: ['Normal year', 'Trade winds push warm water west towards Indonesia. Cold water rises off Peru.', '#C23B5A', 320], nino: ['El Niño', 'Trade winds weaken; warm water spreads east to Peru. Often linked with weaker Indian monsoon rains and drought in India and Australia.', '#C23B5A', 200], nina: ['La Niña', 'Trade winds stronger than normal; warm water piles up further west. Often linked with a stronger Indian monsoon.', '#C23B5A', 360] };
  const draw = () => {
    const [t, txt, c, warmX] = D[mode];
    const g = svg('svg', { viewBox: '0 0 420 160', class: 'earth-svg', role: 'img', 'aria-label': t });
    g.append(svg('rect', { x: 10, y: 60, width: 400, height: 80, fill: '#9CC9F0' }));
    g.append(svg('ellipse', { cx: warmX, cy: 75, rx: 110, ry: 18, fill: c, opacity: .55 }));
    g.append(svg('text', { x: 20, y: 52, 'font-size': 11 }, 'Peru / South America'), svg('text', { x: 400, y: 52, 'text-anchor': 'end', 'font-size': 11 }, 'Indonesia / Australia'));
    g.append(svg('text', { x: 210, y: 30, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700 }, mode === 'nino' ? 'Weak trade winds ←' : mode === 'nina' ? 'Strong trade winds ←←←' : 'Trade winds ←←'));
    box.replaceChildren(h('div', { class: 'tabs' }, Object.entries(D).map(([k, v]) => h('button', { class: mode === k ? 'on' : '', onclick: () => { mode = k; draw(); } }, v[0]))), g, h('p', {}, txt), h('p', { class: 'small muted' }, 'Pacific Ocean along the equator, seen from the south. Red = warm surface water. A simple sketch, not to scale. India\'s monsoon also depends on the Indian Ocean Dipole.'));
  };
  draw(); return box;
}

// ---------- 7. Indian monsoon: winds in July and January ----------
function monsoon() {
  let m = 'jul'; const box = h('div', {});
  const draw = () => {
    const g = svg('svg', { viewBox: '0 0 320 300', class: 'earth-svg', role: 'img', 'aria-label': 'Monsoon winds' });
    g.append(svg('path', { d: 'M110,30 L230,40 L250,110 L215,150 L175,250 L150,270 L125,200 L95,130 L70,110 Z', fill: '#CFE3C3', stroke: '#5E8A4E' }));
    g.append(svg('text', { x: 160, y: 110, 'text-anchor': 'middle', 'font-size': 12 }, 'India'));
    const defs = svg('defs'); const mk = svg('marker', { id: 'mh', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' }); mk.append(svg('path', { d: 'M0,0 L10,5 L0,10 z', fill: m === 'jul' ? '#1F5FBF' : '#B07D00' })); defs.append(mk); g.append(defs);
    const A = (x1, y1, x2, y2) => g.append(svg('line', { x1, y1, x2, y2, stroke: m === 'jul' ? '#1F5FBF' : '#B07D00', 'stroke-width': 3, 'marker-end': 'url(#mh)' }));
    if (m === 'jul') { A(20, 260, 90, 190); A(40, 290, 120, 230); A(300, 280, 250, 180); A(250, 180, 210, 90); g.append(svg('text', { x: 14, y: 240, 'font-size': 11 }, 'Arabian Sea branch')); g.append(svg('text', { x: 218, y: 290, 'font-size': 11 }, 'Bay of Bengal branch')); }
    else { A(200, 60, 130, 160); A(250, 70, 200, 200); A(140, 150, 60, 250); g.append(svg('text', { x: 120, y: 24, 'font-size': 11 }, 'Dry north-east winds from land')); }
    box.replaceChildren(h('div', { class: 'tabs' }, [['jul', 'July: south-west monsoon'], ['jan', 'January: north-east monsoon']].map(([k, l]) => h('button', { class: m === k ? 'on' : '', onclick: () => { m = k; draw(); } }, l))), g,
      h('p', {}, m === 'jul' ? 'In summer the land heats up and a low forms over north-west India. The ITCZ moves north and moist south-west winds blow in from the sea, in two branches. Kerala gets the first rains around 1 June.' : 'In winter the land cools and high pressure forms over the north. Dry winds blow from land to sea. They pick up moisture over the Bay of Bengal and bring winter rain to Tamil Nadu.'),
      h('p', { class: 'small muted' }, 'Sketch, not to scale. Haryana gets most of its rain from the south-west monsoon (July to September) and some winter rain from western disturbances.'));
  };
  draw(); return box;
}

// ---------- 8. Earthquakes now (USGS public feed) ----------
function quakes() {
  const box = h('div', {}, h('p', { class: 'small muted' }, 'Loading earthquakes from the US Geological Survey…'));
  const g = svg('svg', { viewBox: '0 0 360 180', class: 'earth-svg quake-map', role: 'img', 'aria-label': 'Earthquakes of the last week' });
  g.append(svg('rect', { x: 0, y: 0, width: 360, height: 180, fill: '#DCEBF7' }));
  for (let x = 0; x <= 360; x += 30) g.append(svg('line', { x1: x, y1: 0, x2: x, y2: 180, stroke: '#fff' }));
  for (let y = 0; y <= 180; y += 30) g.append(svg('line', { x1: 0, y1: y, x2: 360, y2: y, stroke: '#fff' }));
  fetch('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_week.geojson').then(r => r.json()).then(j => {
    const fs = j.features || [];
    fs.forEach(f => { const [lon, lat] = f.geometry.coordinates; const m = f.properties.mag || 4.5; g.append(svg('circle', { cx: lon + 180, cy: 90 - lat, r: Math.max(1.5, (m - 4) * 1.6), fill: '#C23B5A', opacity: .6 })); });
    const top = [...fs].sort((a, b) => b.properties.mag - a.properties.mag).slice(0, 5);
    box.replaceChildren(g, h('p', { class: 'small' }, `${fs.length} earthquakes of magnitude 4.5 or more in the last 7 days. See how they line the edges of plates: the Pacific "Ring of Fire", the Himalaya and the mid-ocean ridges.`),
      h('ul', { class: 'small' }, top.map(f => h('li', {}, `M${f.properties.mag.toFixed(1)} · ${f.properties.place} · ${new Date(f.properties.time).toLocaleDateString()}`))),
      h('p', { class: 'small muted' }, 'Live data: USGS earthquake feed (public). Map is a plain latitude-longitude grid with no coastlines.'));
  }).catch(() => box.replaceChildren(g, h('p', { class: 'small' }, 'Could not load the live feed (no internet, or the browser blocked it). Open the USGS map instead: ', h('a', { href: 'https://earthquake.usgs.gov/earthquakes/map/', target: '_blank', rel: 'noopener' }, 'earthquake.usgs.gov'))));
  return box;
}

// ---------- 9. Rock cycle ----------
function rockCycle() {
  const g = svg('svg', { viewBox: '0 0 420 300', class: 'earth-svg', role: 'img', 'aria-label': 'Rock cycle' });
  const N = [[210, 40, 'Igneous', 'Granite, basalt'], [370, 230, 'Sedimentary', 'Sandstone, limestone, shale'], [50, 230, 'Metamorphic', 'Marble, slate, gneiss']];
  N.forEach(([x, y, t, e]) => { g.append(svg('rect', { x: x - 60, y: y - 24, width: 120, height: 48, rx: 12, fill: '#F0EBFA', stroke: '#6B47B8' })); g.append(svg('text', { x, y: y - 2, 'text-anchor': 'middle', 'font-weight': 700, 'font-size': 13 }, t)); g.append(svg('text', { x, y: y + 14, 'text-anchor': 'middle', 'font-size': 10 }, e)); });
  const defs = svg('defs'); const mk = svg('marker', { id: 'rh', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' }); mk.append(svg('path', { d: 'M0,0 L10,5 L0,10 z', fill: '#30343B' })); defs.append(mk); g.append(defs);
  const A = (x1, y1, x2, y2, t, tx, ty) => { g.append(svg('line', { x1, y1, x2, y2, stroke: '#30343B', 'stroke-width': 1.8, 'marker-end': 'url(#rh)' })); g.append(svg('text', { x: tx, y: ty, 'text-anchor': 'middle', 'font-size': 10.5 }, t)); };
  A(250, 66, 340, 200, 'weathering, erosion, deposition', 330, 120); A(320, 236, 110, 236, 'heat and pressure', 210, 228); A(80, 205, 170, 66, 'melting, then cooling', 90, 120); A(160, 52, 60, 200, '', 0, 0); A(370, 205, 260, 64, '', 0, 0);
  g.append(svg('text', { x: 210, y: 290, 'text-anchor': 'middle', 'font-size': 10.5, fill: '#5E626B' }, 'Any rock can become any other type over millions of years.'));
  return g;
}

const FLAT = [
  { id: 'seasons', title: 'Seasons and insolation', topic: 'geo-clim', visual: seasons, points: ['The Earth\'s axis is tilted about 23.5°, so the overhead noon Sun moves between the Tropic of Cancer (21 June) and the Tropic of Capricorn (22 December).', 'At the equinoxes (about 21 March and 23 September) the Sun is overhead at the equator and day and night are nearly equal everywhere.', 'Beyond the Arctic and Antarctic Circles (66.5°) there is at least one day of 24-hour daylight or darkness a year.'],
    src: [W('Season'), W('Insolation')], quiz: [['On about 21 June the noon Sun is overhead at', ['Equator', 'Tropic of Cancer', 'Tropic of Capricorn', 'Arctic Circle'], 1], ['The tilt of Earth\'s axis is about', ['0°', '11.5°', '23.5°', '45°'], 2], ['At the equinoxes, day and night are about equal', ['Only at the equator', 'Only in the tropics', 'Everywhere on Earth', 'Only at the poles'], 2]] },
  { id: 'atmosphere', title: 'Layers of the atmosphere', topic: 'geo-clim', visual: atmosphere, points: ['Troposphere: all weather; thickest at the equator (about 18 km), thinnest at the poles (about 8 km).', 'Stratosphere: the ozone layer absorbs ultraviolet light, so temperature rises with height.', 'Ionosphere (in the thermosphere) reflects radio waves back to Earth.'],
    src: [W('Atmosphere_of_Earth')], quiz: [['The ozone layer lies mainly in the', ['Troposphere', 'Stratosphere', 'Mesosphere', 'Exosphere'], 1], ['Most weather happens in the', ['Troposphere', 'Stratosphere', 'Thermosphere', 'Ionosphere'], 0], ['Meteors mostly burn up in the', ['Troposphere', 'Stratosphere', 'Mesosphere', 'Exosphere'], 2]] },
  { id: 'winds', title: 'Pressure belts and planetary winds', topic: 'geo-clim', visual: winds, points: ['Seven pressure belts: equatorial low, two subtropical highs (about 30°), two sub-polar lows (about 60°), two polar highs.', 'Trade winds blow from the subtropical highs to the equatorial low; westerlies from the subtropical highs towards 60°; polar easterlies from the poles.', 'The Coriolis force turns winds right in the northern hemisphere and left in the southern (Ferrel\'s law).'],
    src: [W('Atmospheric_circulation'), W('Coriolis_force')], quiz: [['The doldrums are found near the', ['Equator', 'Tropics', '60° latitude', 'Poles'], 0], ['The horse latitudes are the', ['Equatorial low', 'Subtropical high-pressure belts', 'Sub-polar lows', 'Polar highs'], 1], ['In the northern hemisphere the Coriolis force turns winds to the', ['Left', 'Right', 'Upwards', 'It has no effect'], 1]] },
  { id: 'monsoon', title: 'The Indian monsoon', topic: 'geo-ind3', visual: monsoon, points: ['The south-west monsoon (June to September) gives India most of its rain. It reaches Kerala around 1 June.', 'It splits into the Arabian Sea branch and the Bay of Bengal branch.', 'The north-east (retreating) monsoon brings winter rain to Tamil Nadu. North-west India, including Haryana, also gets winter rain from western disturbances.'],
    src: [W('Monsoon_of_South_Asia'), { label: 'India Meteorological Department', url: 'https://mausam.imd.gov.in' }], quiz: [['Which state usually gets the monsoon first?', ['Haryana', 'Kerala', 'West Bengal', 'Gujarat'], 1], ['Tamil Nadu gets much of its rain from the', ['South-west monsoon', 'North-east monsoon', 'Western disturbances', 'Loo winds'], 1], ['Winter rain in Haryana comes mainly from', ['Western disturbances', 'Tropical cyclones', 'Trade winds', 'The Bay of Bengal branch'], 0]] },
  { id: 'enso', title: 'El Niño and La Niña', topic: 'geo-ocean', visual: enso, points: ['El Niño: unusually warm water in the central and eastern Pacific when the trade winds weaken.', 'El Niño years are often, but not always, years of weaker Indian monsoon rain; La Niña years often bring stronger rain.', 'The Indian Ocean Dipole can strengthen or offset these effects.'],
    src: [W('El_Niño–Southern_Oscillation'), W('Indian_Ocean_Dipole')], quiz: [['During El Niño the eastern Pacific surface water is', ['Colder than usual', 'Warmer than usual', 'Frozen', 'Unchanged'], 1], ['El Niño is often linked in India with', ['Stronger monsoon', 'Weaker monsoon', 'More snow in Kerala', 'No effect at all'], 1], ['The trade winds during La Niña are', ['Weaker than normal', 'Stronger than normal', 'Reversed', 'Absent'], 1]] },
  { id: 'tides', title: 'Tides', topic: 'geo-ocean', visual: tides, points: ['Tides are caused mainly by the Moon\'s gravity, and less by the Sun\'s.', 'Spring tides (largest range) come at new and full moon; neap tides (smallest range) at the quarter moons.', 'Most coasts have two high tides a day, about 12 hours 25 minutes apart. The Gulf of Khambhat has some of India\'s highest tides.'],
    src: [W('Tide')], quiz: [['Spring tides happen when', ['Sun and Moon are at right angles', 'Sun, Earth and Moon are in line', 'The Moon is farthest away', 'It is spring season'], 1], ['The main cause of tides is the gravity of the', ['Sun', 'Moon', 'Jupiter', 'Earth\'s core'], 1], ['Neap tides come at', ['Full moon', 'New moon', 'The quarter moons', 'Eclipses only'], 2]] },
  { id: 'time', title: 'Longitude and time', topic: 'geo-earth', visual: timeZones, points: ['15° of longitude = 1 hour; 1° = 4 minutes.', 'Indian Standard Time is set at 82°30′E and is 5 h 30 min ahead of Greenwich Mean Time.', 'The International Date Line roughly follows 180°; crossing it westwards you skip a day.'],
    src: [W('Indian_Standard_Time'), W('International_Date_Line')], quiz: [['Indian Standard Time is based on the longitude', ['77°E', '82°30′E', '90°E', '68°7′E'], 1], ['A difference of 1° longitude means a time difference of', ['1 minute', '4 minutes', '15 minutes', '1 hour'], 1], ['IST is ahead of GMT by', ['4 h 30 min', '5 h', '5 h 30 min', '6 h'], 2]] },
  { id: 'quakes', title: 'Earthquakes and plates (live)', topic: 'geo-earth', visual: quakes, points: ['Most earthquakes and volcanoes lie along plate boundaries, above all the Pacific Ring of Fire.', 'The Himalaya rise where the Indian plate pushes into the Eurasian plate; this makes north India earthquake-prone.', 'India\'s seismic zone map (Bureau of Indian Standards) puts much of the Himalaya in the highest zones.'],
    src: [{ label: 'USGS Earthquake Hazards Program', url: 'https://earthquake.usgs.gov' }, W('Plate_tectonics')], quiz: [['The Himalaya formed by the collision of the Indian plate with the', ['African plate', 'Eurasian plate', 'Pacific plate', 'Australian plate'], 1], ['The "Ring of Fire" surrounds the', ['Atlantic Ocean', 'Indian Ocean', 'Pacific Ocean', 'Arctic Ocean'], 2], ['The point on the surface directly above an earthquake\'s focus is the', ['Epicentre', 'Hypocentre', 'Fault', 'Crater'], 0]] },
  { id: 'rocks', title: 'Rock cycle', topic: 'geo-earth', visual: rockCycle, points: ['Igneous rocks form when magma or lava cools (granite inside, basalt at the surface). The Deccan Traps are basalt.', 'Sedimentary rocks form in layers from deposits and may hold fossils (sandstone, limestone).', 'Metamorphic rocks form from other rocks under heat and pressure (limestone to marble, shale to slate).'],
    src: [W('Rock_cycle')], quiz: [['Marble is formed from', ['Granite', 'Limestone', 'Basalt', 'Coal'], 1], ['The Deccan Traps are made mostly of', ['Granite', 'Basalt', 'Sandstone', 'Marble'], 1], ['Fossils are most often found in', ['Igneous rocks', 'Sedimentary rocks', 'Metamorphic rocks', 'Magma'], 1]] },
];
// 3D labs first (update 21), then the older flat ones.
export const LAB_GROUPS = [['Space', SPACE], ['The moving Earth', EARTH3D], ['Land, soil and farming', LANDLAB], ['Science and technology', TECHLAB], ['Diagrams and live data', FLAT]];
export const MODULES = LAB_GROUPS.flatMap(g => g[1]);

// Check questions for a module: instant feedback, save the set to the question bank with its source.
export function moduleQuiz(mod) {
  const box = h('div', { class: 'inline-quiz' });
  const answers = mod.quiz.map(() => null);
  const draw = () => box.replaceChildren(...mod.quiz.map(([q, opts, a], i) => h('div', { class: 'iq' }, h('b', {}, (i + 1) + '. ' + q),
    h('div', { class: 'opts' }, opts.map((o, k) => h('button', { class: 'opt' + (answers[i] != null ? (k === a ? ' right' : k === answers[i] ? ' wrong' : '') : ''), disabled: answers[i] != null, onclick: () => { answers[i] = k; S.data.attempts.push({ qid: 'el_' + mod.id + '_' + i, topicId: mod.topic, correct: k === a, at: Date.now() }); save(); draw(); } }, o))),
    answers[i] != null ? h('div', { class: 'explain' }, h('b', {}, answers[i] === a ? 'Right. ' : `The answer is ${opts[a]}. `), h('span', { class: 'small muted' }, 'See the key points above.'), aiExplain({ q, options: opts, answer: a, facts: mod.points.join(' ') }, answers[i])) : null)),
    h('div', { class: 'row gap wrap' }, h('span', { class: 'small muted' }, `Score: ${answers.filter((x, i) => x === mod.quiz[i][2]).length} / ${answers.filter(x => x != null).length}`),
      h('button', { class: 'btn2 sm', onclick: () => { let n = 0; for (const [q, opts, a] of mod.quiz) { if (S.data.questions.some(x => x.q === q)) continue; S.data.questions.push({ id: uid(), topicId: IDX.nodes[mod.topic] ? mod.topic : null, q, options: opts, answer: a, explain: '', origin: 'starter', src: { label: mod.src[0].label, url: mod.src[0].url } }); n++; } save(); toast(n ? `${n} questions added to your bank.` : 'Already in your bank.'); } }, 'Save to question bank')));
  draw(); return box;
}
