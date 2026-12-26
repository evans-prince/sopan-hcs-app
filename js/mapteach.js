// Teaching layer for Maps (update 13): a detail card for each feature, source and mouth markers for rivers,
// and questions built from the checked facts in js/data/mapinfo.js.
import { INFO, ALIAS } from './data/mapinfo.js';
import { h, icon } from './ui.js';

export function infoFor(p) {
  const sid = p.set?.id;
  return INFO[sid + ':' + p.name] || INFO[ALIAS[p.name] || p.name] || null;
}
const shortName = n => n.replace(/ \(.*\)$/, '').replace(/ river$/i, '');
const wikiUrl = t => 'https://en.wikipedia.org/wiki/' + t;
const list = a => (a || []).join(', ');

// The two ends of a river line: the end furthest in the source direction, and the end furthest the other way.
export function riverEnds(p, info) {
  if (p.kind !== 'line' || !info?.srcEnd) return null;
  const ends = p.rings.flatMap(r => [r[0], r[r.length - 1]]);
  const score = { N: q => q[0], S: q => -q[0], E: q => q[1], W: q => -q[1] }[info.srcEnd];
  const src = ends.reduce((a, b) => score(b) > score(a) ? b : a);
  const mouth = ends.reduce((a, b) => score(b) < score(a) ? b : a);
  return { src, mouth };
}

const ROWS = [
  ['other', 'Also called'], ['type', 'Type'], ['source', 'Rises at'], ['mouth', 'Ends at'], ['length', 'Length', v => typeof v === 'number' ? `about ${v.toLocaleString('en-IN')} km` : v],
  ['states', 'Flows through (India)', list], ['countries', 'Countries', list], ['left', 'Left-bank tributaries', list], ['right', 'Right-bank tributaries', list],
  ['dams', 'Dams and projects', list], ['cities', 'Cities on its banks', list], ['river', 'River'], ['dam', 'Dam'], ['where', 'Where'], ['area', 'Area'], ['ramsar', 'Ramsar'],
  ['height', 'Height'], ['range', 'Range'], ['connects', 'Connects'], ['city', 'City'], ['state', 'State'], ['coast', 'Coast'], ['code', 'Airport code (IATA)'],
];

export function card(p, info, { onBack, onPrev, onNext, topicLink } = {}) {
  const nav = h('div', { class: 'row gap wrap' },
    onBack ? h('button', { class: 'btn2 sm', onclick: onBack }, 'Back to all') : null,
    onPrev ? h('button', { class: 'link-btn small', onclick: onPrev }, '‹ Previous') : null,
    onNext ? h('button', { class: 'link-btn small', onclick: onNext }, 'Next ›') : null);
  if (!info) return h('div', { class: 'feat-card' }, nav, h('h3', {}, p.name), h('p', { class: 'small muted' }, p.set?.title || ''),
    h('p', { class: 'small' }, 'Facts for this one have not been checked yet, so none are shown. They are planned for a later update.'),
    h('a', { class: 'small', href: 'https://en.wikipedia.org/w/index.php?search=' + encodeURIComponent(shortName(p.name)), target: '_blank', rel: 'noopener' }, 'Look it up on Wikipedia ', icon('ext', 12)), topicLink || null);
  const ends = riverEnds(p, info);
  return h('div', { class: 'feat-card' }, nav,
    h('h3', {}, p.name), h('p', { class: 'small muted' }, p.set?.title || ''),
    ends ? h('p', { class: 'small' }, h('span', { class: 'dot src' }), ' source end   ', h('span', { class: 'dot mouth' }), ' mouth end (positions from the map line, approximate)') : null,
    h('dl', { class: 'facts' }, ROWS.filter(([k]) => info[k] != null && info[k] !== '' && !(Array.isArray(info[k]) && !info[k].length)).flatMap(([k, label, f]) => [h('dt', {}, label), h('dd', {}, f ? f(info[k]) : String(info[k]))])),
    info.facts?.length ? h('div', {}, h('b', { class: 'small' }, 'Worth remembering'), h('ul', { class: 'small' }, info.facts.map(f => h('li', {}, f)))) : null,
    topicLink || null,
    h('p', { class: 'small muted' }, 'Source: ', h('a', { href: wikiUrl(info.wiki), target: '_blank', rel: 'noopener' }, 'Wikipedia, ' + info.wiki.replace(/_/g, ' ')), `, copy dated ${info.checked}. Lists show the main items only. Check against NCERT Class 11 "India: Physical Environment".`));
}

const shuffle = a => a.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
function mcq(q, ans, pool, place, why) {
  const wrong = shuffle([...new Set(pool.filter(x => x && x !== ans))]).slice(0, 3);
  if (wrong.length < 2) return null;
  return { q, ans, opts: shuffle([ans, ...wrong]), place, why };
}
// Questions from the facts of the given places. Distractors come from the other places of the same kind.
export function factQuestions(places) {
  const withInfo = places.map(p => ({ p, i: infoFor(p) })).filter(x => x.i);
  const out = [];
  const rivers = withInfo.filter(x => x.p.kind === 'line');
  const names = rivers.map(x => shortName(x.p.name));
  for (const { p, i } of rivers) {
    const n = shortName(p.name), src = `${i.source ? 'Source: ' + i.source + '. ' : ''}${i.mouth ? 'Ends: ' + i.mouth + '.' : ''}`;
    if (i.source) out.push(mcq(`Which river rises at ${i.source}?`, n, names, p, src));
    if (i.mouth) out.push(mcq(`Where does the ${n} end?`, i.mouth, rivers.map(x => x.i.mouth), p, src));
    if (i.dams?.length) { const dam = i.dams[0]; out.push(mcq(`${dam}: on which river?`, n, names, p, `${n} projects: ${list(i.dams)}.`)); }
    if (i.cities?.length) { const c = shuffle(i.cities)[0]; const others = rivers.filter(x => !(x.i.cities || []).includes(c)).map(x => shortName(x.p.name)); out.push(mcq(`${c} is on the banks of which river?`, n, others, p, `Cities on the ${n}: ${list(i.cities)}.`)); }
    const trib = [...(i.left || []), ...(i.right || [])];
    if (trib.length) { const t = shuffle(trib)[0]; const others = rivers.filter(x => ![...(x.i.left || []), ...(x.i.right || [])].includes(t)).map(x => shortName(x.p.name)); out.push(mcq(`The ${t} is a tributary of which river?`, n, others, p, `Left bank: ${list(i.left) || 'not listed'}. Right bank: ${list(i.right) || 'not listed'}.`)); }
  }
  const lakes = withInfo.filter(x => x.i.dam || x.i.type?.match(/lake|reservoir/i));
  for (const { p, i } of lakes) {
    if (i.river) out.push(mcq(`${p.name} is on which river?`, i.river, lakes.map(x => x.i.river).concat(names), p, `${p.name}: ${i.dam || i.type}.`));
    if (i.where) out.push(mcq(`Where is ${p.name}?`, i.where, lakes.map(x => x.i.where), p, i.facts?.[0]));
  }
  const peaks = withInfo.filter(x => x.i.height && x.p.kind === 'point');
  for (const { p, i } of peaks) {
    if (i.range) out.push(mcq(`${p.name} is in which range?`, i.range, peaks.map(x => x.i.range), p, `${p.name}: ${i.height}, ${i.where || ''}.`));
    out.push(mcq(`About how high is ${p.name}?`, i.height, peaks.map(x => x.i.height), p, i.facts?.[0]));
    if (i.connects) out.push(mcq(`What does the ${p.name} connect?`, i.connects, [], p));
  }
  const ports = withInfo.filter(x => x.p.set?.id === 'ind-ports' || x.p.set?.id === 'ind-air');
  for (const { p, i } of ports) {
    const label = p.set.id === 'ind-ports' ? `${p.name} port` : `${p.name} airport`;
    out.push(mcq(`${label} is in which state?`, i.state, ports.map(x => x.i.state), p, i.facts?.[0] || (i.city ? `In ${i.city}.` : '')));
    if (i.code) out.push(mcq(`Airport code ${i.code} belongs to which airport?`, p.name, ports.filter(x => x.i.code).map(x => x.p.name), p));
  }
  const regions = withInfo.filter(x => x.p.kind === 'area' && x.i.where && !x.i.dam && !x.i.river);
  for (const { p, i } of regions) out.push(mcq(`Which of these is the ${p.name}?`, i.where, regions.map(x => x.i.where).concat(lakes.map(x => x.i.where)), p, i.facts?.[0]));
  return shuffle(out.filter(Boolean));
}
export const hasInfo = p => !!infoFor(p);
