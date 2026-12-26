// Earth lab: moving continents, and winds and currents on a globe (update 21).
import { h } from '../ui.js';
import { WORLD } from '../data/world.js';
import { lab, knob, chips, wiki, RAD, clamp, ll3, loadPlates, plateQuat, plateMat, matPt, sphere, ringPath, grid } from './stage.js';

const MODEL = { label: 'Plate model: Müller and others (2019), EarthByte, CC BY 3.0', url: 'https://github.com/GPlates/pygplates-tutorials', checked: '2026-12-27' };
const later = (msg, make) => { const box = h('div', {}, h('p', { class: 'muted' }, msg)); loadPlates().then(d => box.replaceChildren(make(d))).catch(e => box.replaceChildren(h('p', { class: 'warn-text' }, 'The map data did not load: ' + e.message))); return box; };

// ---------- Moving continents ----------
const GON = wiki('Gondwana', '2026-12-26'), LAU = wiki('Laurasia', '2026-12-15'), PAN = wiki('Pangaea', '2026-12-26'), HIM = wiki('Himalayas', '2026-12-18'), EAR = wiki('East_African_Rift', '2026-06-27'), RED = wiki('Red_Sea_Rift', '2026-10-01');
// [id, name, plate id, latitude, longitude, belonged to, text, sources]
const LAND = [
  ['india', 'India', 501, 22, 79, 'Gondwana (the southern part)', 'India split from Gondwana, moved north very fast across the ocean, and hit Asia about 60 to 50 million years ago. The crash raised the Himalayas, and India is still pushing.', [HIM, GON]],
  ['africa', 'Africa', 701, 3, 20, 'Gondwana (the southern part)', 'Its west coast fits the east coast of South America like a jigsaw. Today it is splitting again along the East African Rift.', [GON, EAR]],
  ['sam', 'South America', 201, -12, -58, 'Gondwana (the southern part)', 'It split from Africa and the South Atlantic Ocean opened between them.', [GON]],
  ['ant', 'Antarctica', 802, -80, 60, 'Gondwana (the southern part)', 'Now over the South Pole. Coal and fossils there show it was once warmer.', [GON]],
  ['aus', 'Australia', 801, -25, 134, 'Gondwana (the southern part)', 'It stayed joined to Antarctica until late, then moved north.', [GON]],
  ['ara', 'Arabia', 503, 23, 45, 'Gondwana (the southern part)', 'It is moving away from Africa, and the Red Sea is opening between them at about 1 cm a year on either side.', [RED]],
  ['nam', 'North America', 101, 45, -100, 'Laurasia (the northern part)', 'It moved away from Europe and Africa as the North Atlantic opened.', [LAU]],
  ['eur', 'Eurasia', 301, 55, 60, 'Laurasia (the northern part)', 'It was built from several older pieces. India joined it last.', [LAU]],
  ['mad', 'Madagascar', 702, -19, 47, 'Gondwana (the southern part)', 'It was next to India before India left it behind.', [GON]],
  ['grl', 'Greenland', 102, 72, -40, 'Laurasia (the northern part)', 'It lay between North America and Europe before the Atlantic opened.', [LAU]]];
const STAGES = [[340, 'Pangaea is coming together (about 335 million years ago). Coal beds of this age formed in warm swamps.'], [250, 'Pangaea: nearly all land in one supercontinent, with one huge ocean, Panthalassa, around it.'], [200, 'Pangaea is about to break. It starts to split about 175 million years ago.'], [150, 'Laurasia in the north and Gondwana in the south, with the Tethys Sea between them.'], [120, 'Gondwana is breaking up. The South Atlantic starts to open.'], [80, 'India is an island racing north. Around 66 million years ago the Deccan lava poured out.'], [50, 'India meets Asia. The Tethys Sea closes and the Himalayas begin to rise.'], [20, 'The Himalayas grow, and the East African Rift begins (22 to 25 million years ago).'], [0, 'Today. The plates still move a few centimetres a year.']];
function plates() {
  return later('Loading the plates…', ({ P, T }) => {
    let ma = 200; const say = h('p', { class: 'readout', 'aria-live': 'polite' });
    const byId = {}; P.forEach(p => { byId[p.id] ||= p; });
    const where = (l, t) => { const p = byId[l[2]] || P[0], a = l[3] * RAD, b = l[4] * RAD, c = Math.cos(a); return matPt(plateMat(plateQuat(p, T, t)), [c * Math.cos(b), c * Math.sin(b), Math.sin(a)]); };
    const latOf = (l, t) => { const x = Math.round(Math.asin(clamp(where(l, t)[1], -1, 1)) / RAD); return Math.abs(x) + '° ' + (x >= 0 ? 'N' : 'S'); };
    const items = [...LAND.map(l => ({ id: l[0], name: l[1], group: 'Land', src: [...l[7], MODEL], text: l[6], rows: [['Part of', l[5]], ['Latitude 200 million years ago', latOf(l, 200)], ['Latitude 100 million years ago', latOf(l, 100)], ['Latitude today', latOf(l, 0)]], ask: [[`At about which latitude was ${l[1]} 200 million years ago?`, 'Latitude 200 million years ago']] })),
      { id: 'pangaea', name: 'Pangaea', group: 'Old land and sea', tap: false, src: PAN, rows: [['Formed', 'about 335 million years ago'], ['Began to break', 'about 175 million years ago']], text: 'The last supercontinent. Alfred Wegener named the idea of drifting continents.' },
      { id: 'tethys', name: 'Tethys Sea', group: 'Old land and sea', tap: false, src: HIM, rows: [['Where', 'Between Laurasia and Gondwana'], ['What happened', 'Closed when India hit Asia']], text: 'Its sea-floor rocks and fossils are now found high in the Himalayas.' }];
    const k = knob({ min: 0, max: 400, value: 400 - ma, aria: 'Millions of years ago', speed: 22, onMove: v => { ma = 400 - v; upd(); }, label: v => 400 - v < 1 ? 'Today' : `${Math.round(400 - v)} million years ago` });
    const upd = () => { const s = STAGES.find(x => ma >= x[0] - 5) || STAGES.at(-1); say.replaceChildren(h('b', {}, 'India is at about ' + latOf(LAND[0], ma) + '. '), s[1]); L?.redraw(); };
    const jump = (t, x, lat, lon) => h('button', { class: 'btn2 sm', onclick: () => { k.stop(); k.set(400 - x); L.st.v.yaw = -lon; L.st.v.pitch = lat; L.redraw(); } }, t);
    const face = it => { const l = LAND.find(x => x[0] === it.id); if (it.id === 'pangaea') k.set(400 - 230); if (it.id === 'tethys') { k.set(400 - 150); L.st.v.yaw = -65; L.st.v.pitch = 10; } if (l) { const q = where(l, ma); L.st.v.yaw = -Math.atan2(q[0], q[2]) / RAD; L.st.v.pitch = clamp(Math.asin(clamp(q[1], -1, 1)) / RAD, -80, 80); } };
    let L; L = lab({ id: 'plates', topic: 'geo-earth', noun: 'continent', items, start: 'india', controls: [k, say, h('div', { class: 'row gap wrap' }, jump('Pangaea', 230, 5, 10), jump('Break-up', 150, 0, 20), jump('India alone', 75, -15, 65), jump('India hits Asia', 45, 15, 75), jump('Today', 0, 15, 75))],
      note: 'Orange: pieces of Gondwana. Green: pieces of Laurasia. Real movement from a published plate model, drawn with today\'s coastlines so you can recognise the pieces. Old coastlines looked different, and positions before about 200 million years ago are less certain.',
      stage: { yaw: -40, pitch: 0, zmin: 0.8, zmax: 5, aria: 'Globe of moving continents. Drag to turn.' }, onPick: (it, idx) => { if (idx) face(it); },
      draw(ctx, v, sel) {
        sphere(ctx, v); grid(v);
        const hue = l => l[5][0] === 'G' ? '#E0A458' : '#8DBB6B', cols = Object.fromEntries(LAND.map(l => [l[0], l]));
        for (const p of P) { if (p.born !== 999 && ma > p.born) continue; const m = plateMat(plateQuat(p, T, ma)), l = cols[p.where]; ctx.beginPath(); let any = false; for (const r of p.rings) any = ringPath(ctx, v, r.map(q => matPt(m, q))) || any; if (!any) continue; ctx.fillStyle = l ? (sel === l[0] ? '#D8483B' : l[0] === 'india' ? '#F07F2E' : hue(l)) : '#A9B98A'; ctx.fill(); ctx.strokeStyle = 'rgba(40,50,40,.45)'; ctx.lineWidth = 0.8; ctx.stroke(); }
        for (const l of [...LAND].sort((a, b) => (b[0] === sel) - (a[0] === sel) || (b[0] === 'india') - (a[0] === 'india'))) { const q = v.p(...where(l, ma)); if (q[2] < 0.12) continue; v.hit(l[0], q[0], q[1], (l[0] === 'mad' || l[0] === 'ara' ? 10 : 26) * v.zoom); v.label(l[1], q[0], q[1] + 4, { center: true }); }
      } });
    upd(); return L.el;
  });
}

// ---------- Winds and currents ----------
const AC = wiki('Atmospheric_circulation', '2026-12-09'), TW = wiki('Trade_winds', '2026-12-25'), WW = wiki('Westerlies', '2026-12-08'), PE = wiki('Polar_easterlies', '2025-07-28'), HL = wiki('Horse_latitudes', '2026-10-28'), IT = wiki('Intertropical_Convergence_Zone', '2026-12-09'), CF = wiki('Coriolis_force', '2026-12-11');
const WIND = [
  ['itcz', 'Equatorial low (doldrums, ITCZ)', 'Pressure belt', 0, -150, [IT], [['Latitude', 'Near the equator; moves with the Sun'], ['Pressure', 'Low: warm air rises']], 'Calm winds and heavy rain. The trade winds from both sides meet here. In July it shifts north over India and brings the monsoon.', 'Latitude'],
  ['hlN', 'Subtropical high, north (horse latitudes)', 'Pressure belt', 30, -150, [HL], [['Latitude', 'About 30° N'], ['Pressure', 'High: air sinks']], 'Sinking dry air gives clear skies and little rain. Many hot deserts lie near here.', 'Latitude'],
  ['hlS', 'Subtropical high, south', 'Pressure belt', -30, -150, [HL], [['Latitude', 'About 30° S'], ['Pressure', 'High: air sinks']], 'The southern twin of the horse latitudes.', 'Latitude'],
  ['spN', 'Sub-polar low, north', 'Pressure belt', 60, -150, [AC], [['Latitude', 'About 60° N'], ['Pressure', 'Low: air rises']], 'Warm westerlies meet cold polar air, so it is stormy.', 'Latitude'],
  ['spS', 'Sub-polar low, south', 'Pressure belt', -60, -150, [AC], [['Latitude', 'About 60° S'], ['Pressure', 'Low: air rises']], 'Stormy seas around Antarctica.', 'Latitude'],
  ['tN', 'North-east trade winds', 'Wind', 15, -40, [TW, CF], [['Blows between', '30° N and the equator'], ['Comes from', 'North-east']], 'Steady winds used by sailing ships. They blow from the subtropical high to the equatorial low and turn right.', 'Comes from'],
  ['tS', 'South-east trade winds', 'Wind', -15, -20, [TW, CF], [['Blows between', '30° S and the equator'], ['Comes from', 'South-east']], 'They turn left in the southern hemisphere. When they cross the equator in July they become India\'s south-west monsoon.', 'Comes from'],
  ['wN', 'Westerlies, north', 'Wind', 45, -40, [WW], [['Blows between', '30° N and 60° N'], ['Comes from', 'South-west']], 'They carry rain to western Europe, and the winter rain (western disturbances) to north-west India.', 'Blows between'],
  ['wS', 'Westerlies, south', 'Wind', -45, 60, [WW], [['Blows between', '30° S and 60° S'], ['Comes from', 'North-west']], 'Very strong because there is little land to slow them: the Roaring Forties, Furious Fifties and Screaming Sixties.', 'Blows between'],
  ['pN', 'Polar easterlies, north', 'Wind', 74, -20, [PE], [['Blows between', '90° N and 60° N'], ['Comes from', 'North-east']], 'Dry, cold winds from the polar high.', 'Blows between'],
  ['pS', 'Polar easterlies, south', 'Wind', -74, 20, [PE], [['Blows between', '90° S and 60° S'], ['Comes from', 'South-east']], 'Dry, cold winds off Antarctica.', 'Blows between']];
function circulation() {
  return later('Loading the globe…', ({ P }) => {
    const land = P.flatMap(p => p.rings.map(r => r.map(q => [q[1], q[2], q[0]])));
    const cur = WORLD.find(s => s.id === 'w-currents').places;
    const items = [...WIND.map(w => ({ id: w[0], name: w[1], group: w[2], src: w[5], rows: w[6], text: w[7], ll: [w[3], w[4]], ask: [[w[8] === 'Comes from' ? `From which direction do the ${w[1].toLowerCase()} blow?` : w[2] === 'Wind' ? `Where do the ${w[1].toLowerCase()} blow?` : `Where is the ${w[1].toLowerCase()}?`, w[8]]].filter(a => !(w[8] === 'Comes from')) })),
      ...cur.map((c, i) => ({ id: 'cur' + i, name: c.name, group: 'Ocean current', src: c.info.src, rows: c.info.rows, text: c.info.facts, ll: c.ll, path: c.rings[0], warm: /warm/i.test(c.info.rows[0][1]) }))];
    let mode = 'wind', month = 7; const both = m => mode === 'both' || mode === m;
    const shiftAt = lon => { const s = Math.cos((month - 7) / 12 * 2 * Math.PI), l = ((lon + 540) % 360) - 180, asia = Math.exp(-(((l - 80) / 38) ** 2)); return s * (6 + 17 * asia * (s > 0 ? 1 : 0.5)); };
    const itczLat = lon => shiftAt(lon);
    // Idealised wind, degrees per step: [towards east, towards north]
    const wind = (la, lo) => { const c = itczLat(lo); if (la > c ? la < 31 : la > -31) { const up = la > c ? -1 : 1, hem = la >= 0 ? 1 : -1, crossed = up === 1 ? la > 2 : la < -2; return crossed ? [0.8, 0.55 * up] : [-0.9 * Math.min(1, 0.45 + Math.abs(la) / 14), 0.5 * up]; } const a = Math.abs(la), n = Math.sign(la); return a < 60 ? [1.25 * (n < 0 ? 1.25 : 1), 0.32 * n] : [-0.8, -0.4 * n]; };
    const N = 620, parts = Array.from({ length: N }, () => ({ la: Math.asin(Math.random() * 2 - 1) / RAD, lo: Math.random() * 360 - 180, age: Math.random() * 70, tr: [] })); let flow = 0, moving = true;
    const say = h('p', { class: 'readout' });
    const k = knob({ min: 1, max: 12.99, step: 0.1, value: 7, aria: 'Month', speed: 0.9, onMove: v => { month = v; tell(); }, label: v => 'Month: ' + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][Math.floor(v) - 1] });
    const tell = () => { const s = itczLat(80); say.textContent = s > 12 ? 'The low-pressure belt sits over north India. South-east trades cross the equator, turn right and arrive as the wet south-west monsoon.' : s < -4 ? 'The low-pressure belt is south of the equator. Dry north-east winds blow over India: the north-east (winter) monsoon.' : 'The belts are near their average places, between the two monsoons.'; };
    let L; L = lab({ id: 'circulation', topic: 'geo-clim', noun: 'wind, belt or current', items, start: 'tN', controls: [chips([['wind', 'Winds and pressure'], ['cur', 'Ocean currents'], ['both', 'Both']], () => mode, m => { mode = m; }), k, say, h('div', { class: 'row gap wrap' }, [['India', 15, 75], ['Atlantic', 15, -35], ['Pacific', 10, -150], ['South Pole', -75, 0]].map(([t, a, b]) => h('button', { class: 'btn2 sm', onclick: () => { L.st.v.yaw = -b; L.st.v.pitch = a; } }, t)), h('button', { class: 'btn2 sm', onclick: e => { moving = !moving; e.target.textContent = moving ? 'Stop the flow' : 'Start the flow'; } }, 'Stop the flow'))],
      note: 'This is the textbook pattern, not live weather: real winds change every day (see earth.nullschool on the Earth lab page). The month knob moves the belts in a simplified way. Current paths are approximate.',
      stage: { yaw: -70, pitch: 12, zmin: 0.8, zmax: 4, aria: 'Globe with winds and ocean currents. Drag to turn.' },
      onPick(it, idx) { if (it.path) { if (mode === 'wind') mode = 'cur'; } else if (mode === 'cur') mode = 'wind'; L.el.querySelectorAll('.lab-main .row button').forEach((b, i) => { if (i < 3) { const on = ['wind', 'cur', 'both'][i] === mode; b.classList.toggle('on', on); } }); if (idx) { L.st.v.yaw = -it.ll[1]; L.st.v.pitch = clamp(it.ll[0], -70, 70); } },
      draw(ctx, v, sel) {
        if (moving) flow++;
        sphere(ctx, v, { sea: ['#CFE6F7', '#7FB2DA'] });
        ctx.beginPath(); for (const r of land) ringPath(ctx, v, r); ctx.fillStyle = '#C9D3B4'; ctx.fill(); ctx.strokeStyle = '#8C9A78'; ctx.lineWidth = 0.7; ctx.stroke();
        const ring = (f, col, w, dash) => { const o = []; for (let a = -180; a <= 180; a += 4) { const q = v.p(...ll3(f(a), a)); o.push(q[2] > 0 ? q : null); } v.line(o, col, w, dash); };
        ring(() => 0, 'rgba(60,70,90,.4)', 1, [4, 4]);
        if (both('wind')) {
          const off = a => shiftAt(a) * 0.35; const b = (id, f, col) => ring(f, col, sel === id ? 6 : 3);
          b('itcz', a => itczLat(a), '#1F5FBF'); b('hlN', a => 30 + off(a), '#C23B5A'); b('hlS', a => -30 + off(a), '#C23B5A'); b('spN', () => 60, '#1F5FBF'); b('spS', () => -60, '#1F5FBF');
          for (const p of parts) { if (moving) { const w = wind(p.la, p.lo), c = Math.max(0.25, Math.cos(p.la * RAD)); p.tr.push([p.la, p.lo]); if (p.tr.length > 9) p.tr.shift(); p.lo += w[0] * 0.55 / c; p.la += w[1] * 0.55; if (++p.age > 75 || Math.abs(p.la) > 87) Object.assign(p, { la: Math.asin(Math.random() * 2 - 1) / RAD, lo: Math.random() * 360 - 180, age: 0, tr: [] }); }
            const o = p.tr.map(t => { const q = v.p(...ll3(t[0], t[1]).map(x => x * 1.01)); return q[2] > 0.05 ? q : null; }); if (o.length > 1) v.line(o, Math.abs(p.la) > 60 ? 'rgba(74,62,150,.7)' : Math.abs(p.la) > 31 ? 'rgba(20,110,90,.7)' : 'rgba(40,46,60,.62)', 1.5); }
        }
        if (both('cur')) for (const it of items) if (it.path) { const o = []; for (let i = 0; i < it.path.length - 1; i++) for (let t = 0; t < 1; t += 0.125) { const [a, b] = it.path[i], [c, d] = it.path[i + 1]; const q = v.p(...ll3(a + (c - a) * t, b + (d - b) * t)); o.push(q[2] > 0 ? q : null); } { const e = it.path.at(-1), q = v.p(...ll3(e[0], e[1])); o.push(q[2] > 0 ? q : null); }
          const col = it.warm ? '#D1342F' : '#1B4FC4'; v.line(o, sel === it.id ? '#FFB400' : 'rgba(255,255,255,.8)', sel === it.id ? 10 : 7); v.line(o, col, 4); ctx.lineDashOffset = -flow * 0.45; v.line(o, '#fff', 1.6, [5, 11]); ctx.lineDashOffset = 0;
          const n = o.length, e = o[n - 1], p = o[n - 4]; if (e && p) { const a = Math.atan2(e[1] - p[1], e[0] - p[0]); v.poly([[e[0] + 9 * Math.cos(a), e[1] + 9 * Math.sin(a)], [e[0] + 7 * Math.cos(a + 2.3), e[1] + 7 * Math.sin(a + 2.3)], [e[0] + 7 * Math.cos(a - 2.3), e[1] + 7 * Math.sin(a - 2.3)]], col); }
          for (const q of [o[Math.floor(n / 2)], o[Math.floor(n / 4)], o[Math.floor(n * 0.75)]]) if (q) v.hit(it.id, q[0], q[1], 9); }
        for (const it of [...items].sort((a, b) => (b.id === sel) - (a.id === sel))) { if (it.path ? !both('cur') : !both('wind')) continue; const near = []; const lons = it.group === 'Pressure belt' ? [-150, -110, -70, -30, 10, 50, 90, 130, 170] : it.group === 'Wind' ? [it.ll[1], it.ll[1] + 90, it.ll[1] + 180, it.ll[1] + 270] : [it.ll[1]];
          for (const lo of lons) { const q = v.p(...ll3(it.id === 'itcz' ? itczLat(lo) : it.ll[0], lo)); if (q[2] > 0.15) { near.push(q); if (!it.path) v.hit(it.id, q[0], q[1], it.group === 'Wind' ? 16 : 8); } } near.sort((a, b) => b[2] - a[2]); if (near[0]) v.label(it.path ? it.name.replace(' Current', '') : it.name.split(' (')[0].replace(/, (north|south)$/, ''), near[0][0], near[0][1] + (it.path ? -8 : 4), { size: 12, center: true, color: it.path ? (it.warm ? '#A31D1A' : '#123C9C') : it.group === 'Wind' ? '#16181D' : it.rows[1][1][0] === 'H' ? '#A3213F' : '#174C9C' }); }
      } });
    L.st.animate(); tell(); return L.el;
  });
}
const Q = (q, o, a) => [q, o, a];
export const EARTH3D = [
  { id: 'plates', title: 'Moving continents: 400 million years', topic: 'geo-earth', wide: true, visual: plates, src: [PAN, HIM, MODEL], points: ['Pangaea formed about 335 million years ago and began to break about 175 million years ago.', 'It split into Laurasia (north) and Gondwana (south), with the Tethys Sea between them.', 'India, Africa, South America, Antarctica, Australia, Arabia and Madagascar came from Gondwana.', 'India moved from the southern hemisphere to Asia. The crash made the Himalayas.', 'Proof: matching coasts, the same rocks and fossils on different continents, and old glacier marks in India.'],
    quiz: [Q('The sea between Laurasia and Gondwana was the', ['Panthalassa', 'Tethys', 'Arabian Sea', 'Mediterranean'], 1), Q('India was once part of', ['Laurasia', 'Gondwana', 'Siberia', 'Angaraland'], 1), Q('Pangaea began to break up about', ['4 million years ago', '66 million years ago', '175 million years ago', '1,000 million years ago'], 2)] },
  { id: 'circulation', title: 'Winds and ocean currents on a globe', topic: 'geo-clim', wide: true, visual: circulation, src: [AC, CF, wiki('Ocean_current', '2026-12-09')], points: ['Winds blow from high to low pressure. The Earth\'s spin turns them right in the north and left in the south (Coriolis).', 'Trade winds: from 30° to the equator. Westerlies: 30° to 60°. Polar easterlies: from the poles to 60°.', 'The belts move north in June and July and south in December and January. This shift drives the monsoon.', 'Warm currents flow away from the equator, mostly along east coasts; cold currents flow towards it, mostly along west coasts.', 'Where warm and cold currents meet (Newfoundland, Japan) there is fog and rich fishing.'],
    quiz: [Q('Winds in the northern hemisphere are turned to the', ['Left', 'Right', 'Upwards', 'They are not turned'], 1), Q('The Humboldt Current is', ['Warm, off Africa', 'Cold, off South America', 'Warm, off Japan', 'Cold, off Canada'], 1), Q('The Roaring Forties are', ['Trade winds', 'Westerlies of the southern hemisphere', 'Polar easterlies', 'Monsoon winds'], 1)] },
];
