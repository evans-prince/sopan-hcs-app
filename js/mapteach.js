// Teaching layer for Maps (update 13): a detail card for each feature, source and mouth markers for rivers,
// and questions built from the checked facts in js/data/mapinfo.js.
import { INFO, ALIAS } from './data/mapinfo.js';
import { h, icon } from './ui.js';
import { reportBtn } from './about.js';

export function infoFor(p) {
  if (p.info) return p.info;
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
  ['dams', 'Dams and projects', list], ['cities', 'Cities on its banks', list], ['river', 'River'], ['dam', 'Dam'], ['where', 'Where'], ['area', 'Area'], ['depth', 'Greatest depth'], ['ramsar', 'Ramsar'],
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
    info.rows ? h('dl', { class: 'facts' }, info.rows.filter(r => r[1]).flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)])) : null,
    info.rows ? null : h('dl', { class: 'facts' }, ROWS.filter(([k]) => info[k] != null && info[k] !== '' && !(Array.isArray(info[k]) && !info[k].length)).flatMap(([k, label, f]) => [h('dt', {}, k === 'states' && p.kind !== 'line' ? 'States' : label), h('dd', {}, f ? f(info[k]) : String(info[k]))])),
    info.facts?.length ? h('div', {}, h('b', { class: 'small' }, info.rows ? 'Notes' : 'Worth remembering'), h('ul', { class: 'small' }, info.facts.map(f => h('li', {}, f)))) : null,
    info.news ? h('div', { class: 'map-news small' }, h('b', {}, 'In the news'), h('p', {}, info.news.text), h('p', { class: 'muted' }, 'Source: ', ...info.news.links.flatMap(([l, u], i) => [i ? '; ' : '', h('a', { href: u, target: '_blank', rel: 'noopener' }, l)]))) : null,
    topicLink || null,
    info.link ? h('p', { class: 'small muted' }, 'Source: ', h('a', { href: info.link[1], target: '_blank', rel: 'noopener' }, info.link[0]), `, checked ${info.checked}. Position approximate.`) :
    info.src ? h('p', { class: 'small muted' }, 'Source: ', ...[info.src, info.src2].filter(Boolean).flatMap((s, i) => [i ? '; ' : '', h('a', { href: s.url, target: '_blank', rel: 'noopener' }, s.label), `, copy dated ${s.checked}`]), '. ' + (info.check || 'Check key figures against the Census of India tables before quoting them.'))
    : h('p', { class: 'small muted' }, 'Source: ', h('a', { href: wikiUrl(info.wiki), target: '_blank', rel: 'noopener' }, 'Wikipedia, ' + info.wiki.replace(/_/g, ' ')), `, copy dated ${info.checked}. Lists show the main items only. Check against NCERT Class 11 "India: Physical Environment".`),
    reportBtn('Map card: ' + p.name, [p.set?.title]));
}

const shuffle = a => a.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
function mcq(q, ans, pool, place, why) {
  const wrong = shuffle([...new Set(pool.filter(x => x && x !== ans))]).slice(0, 3);
  if (wrong.length < 2) return null;
  return { q, ans, opts: shuffle([ans, ...wrong]), place, why };
}
// Questions from the facts of the given places. Distractors come from the other places of the same kind.
export function factQuestions(places) {
  const rowed = places.filter(p => p.info?.rows); // sets that carry their own facts and questions
  if (rowed.length) return shuffle([...humanQuestions(rowed), ...(rowed.length < places.length ? factQuestions(places.filter(p => !p.info?.rows)) : [])]);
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
  const tops = withInfo.filter(x => x.p.kind === 'area' && x.p.name !== 'Eastern Ghats' /* books disagree */ && /^Highest point /.test(x.i.height || '')), peak = x => x.i.height.replace('Highest point ', '').replace(/,? *(about )?\d[\d,]* m.*$/, '');
  for (const x of tops) out.push(mcq(`Highest point of the ${x.p.name}?`, peak(x), tops.map(peak), x.p, x.i.height + '.'));
  const links = withInfo.filter(x => x.i.connects && x.p.kind === 'area');
  for (const x of links) if (links.length > 2) out.push(mcq(`What does the ${x.p.name} connect?`, x.i.connects, links.map(y => y.i.connects), x.p));
  return shuffle(out.filter(Boolean));
}
export const hasInfo = p => !!infoFor(p);

// ---------- Human geography (update 16) ----------
const fmtN = n => n == null ? '' : Number(n).toLocaleString('en-IN');
const PALETTE = ['#EEF3FB', '#C6D8F2', '#8FB3E6', '#4F84CC', '#1F4F99'];
const CATS = { 'High income: OECD': '#1F4F99', 'High income: nonOECD': '#4F84CC', 'Upper middle income': '#8FB3E6', 'Lower middle income': '#F2C46D', 'Low income': '#D9673E' };
export const IND_INDS = {
  density: { label: 'Population density (per km², 2011)', fmt: v => fmtN(v) + ' per km²' },
  sex: { label: 'Sex ratio (females per 1,000 males, 2011)', fmt: v => fmtN(v) },
  lit: { label: 'Literacy rate (%, 2011)', fmt: v => v + '%' },
  urban: { label: 'Urban population (% of total, 2011)', fmt: v => v.toFixed(2) + '%' },
  pop: { label: 'Population (2011)', fmt: v => fmtN(v) },
};
export const W_INDS = {
  pop: { label: 'Population (Natural Earth estimate)', fmt: v => fmtN(v) },
  gdp: { label: 'GDP (US$ million, Natural Earth estimate)', fmt: v => '$' + fmtN(v) + ' million' },
  income: { label: 'Income group (as recorded in Natural Earth)', cat: true },
};
// Quantile breaks so each colour has about the same number of places.
export function breaks(set, key) {
  const vs = set.places.map(p => p.vals?.[key]).filter(v => v != null).sort((a, b) => a - b);
  if (!vs.length) return [];
  return [1, 2, 3, 4].map(i => vs[Math.floor(i * vs.length / 5)]);
}
export function choroColor(p) {
  const c = p.set?.choro; if (!c) return null;
  const ind = c.inds[c.cur];
  if (ind.cats) return ind.cats[p.f?.[c.cur]]?.[1] || '#C9CDD3';
  if (ind.cat) return CATS[p.income] || '#CCCCCC';
  const v = p.vals?.[c.cur]; if (v == null) return '#DDDDDD';
  const b = c.br[c.cur] ||= breaks(p.set, c.cur); let k = 0; while (k < b.length && v >= b[k]) k++; return PALETTE[k];
}
export function legend(set, onChange) {
  const c = set.choro; if (!c) return null;
  const ind = c.inds[c.cur];
  const sel = h('select', { 'aria-label': 'What the colours show', onchange: e => { c.cur = e.target.value; onChange(); } }, Object.entries(c.inds).map(([k, v]) => h('option', { value: k, selected: k === c.cur }, v.label)));
  let rows;
  if (ind.cats) { const n = {}; set.places.forEach(p => { const k = p.f?.[c.cur]; if (k) n[k] = (n[k] || 0) + 1; }); rows = Object.entries(n).sort((a, b) => b[1] - a[1]).map(([k, v]) => [ind.cats[k]?.[1], `${ind.cats[k]?.[0] || k}: ${v}`]); rows.push(['#C9CDD3', 'Union Territory without an elected government']); }
  else if (ind.cat) rows = Object.entries(CATS).map(([k, col]) => [col, k]);
  else { const b = c.br[c.cur] ||= breaks(set, c.cur), f = ind.fmt; rows = PALETTE.map((col, i) => [col, i === 0 ? 'under ' + f(b[0]) : i === 4 ? f(b[3]) + ' and above' : f(b[i - 1]) + ' to under ' + f(b[i])]); }
  return h('div', { class: 'legend' }, h('label', { class: 'small' }, 'Colours show ', sel), h('div', { class: 'legend-rows' }, rows.map(([col, t]) => h('div', { class: 'small' }, h('span', { class: 'sw', style: 'background:' + col }), ' ' + t))), ind.cats ? h('p', { class: 'small muted' }, 'Coloured by the chief minister\'s party or alliance. Coalition partners are not shown.') : h('p', { class: 'small muted' }, 'Grey: no figure. Colours split the places into five equal-sized groups.'));
}
export function buildHuman(H) {
  const src = k => ({ label: H.src[k][0], url: H.src[k][1], checked: H.src[k][2] });
  const states = { id: 'hum-ind-states', scope: 'india', theme: 'human', title: 'India: states (Census 2011)', topic: 'mn-gs1-7', source: H.src.pop[0], choro: { inds: IND_INDS, cur: 'density', br: {} },
    places: H.states.map(s => ({ ...s, info: { src: src('pop'), src2: src('lit'), rows: [['Population', fmtN(s.vals.pop)], ['Rural', fmtN(s.rural)], ['Urban', fmtN(s.urbanN) + ' (' + s.vals.urban.toFixed(2) + '%)'], ['Area', s.area ? fmtN(s.area) + ' km²' : ''], ['Density', fmtN(s.vals.density) + ' per km²'], ['Sex ratio', fmtN(s.vals.sex) + ' females per 1,000 males'], ['Literacy', s.vals.lit != null ? s.vals.lit + '%' : '']], facts: s.notes } })) };
  const dist = { id: 'hum-har-dist', scope: 'haryana', theme: 'human', title: 'Haryana: districts', topic: 'mn-gs1-16', source: H.src.har[0], note: 'Haryana has 23 districts in 6 divisions, as of 26 Dec 2026 (Wikipedia list of districts, checked that day; no 24th district notified). Hansi became the 23rd, carved out of Hisar and notified on 22 Dec 2025. Points mark district headquarters; there is no free boundary file with Hansi yet, so districts are shown as points, not shapes.',
    places: H.districts.map(d => ({ ...d, size: d.pop, info: { src: src('har'), f: { hq: d.hq, formed: d.formed, division: d.division }, rows: [['Headquarters', d.hq], ['Division', d.division ? d.division + ' division' : ''], ['Formed', d.notified ? d.formed + ' (notified ' + d.notified + ')' : d.formed], ['Area', d.area ? fmtN(d.area) + ' km²' : ''], ['Population (2011)', d.pop ? fmtN(d.pop) : 'not given'], ['Density (worked out)', d.pop && d.area ? fmtN(Math.round(d.pop / d.area)) + ' per km²' : '']], facts: [...(d.district === 'Bhiwani' ? ['The 2011 figure shown is after Charkhi Dadri was split off in 2016.'] : []), ...(d.district === 'Hansi' ? ['Carved out of Hisar: the Hansi and Narnaund sub-divisions (tehsils Hansi, Bass and Narnaund, sub-tehsil Kheri Jalab). Rakhigarhi is now in Hansi district.'] : []), ...(d.popNote ? [d.popNote] : [])],
      ask: [{ q: `What is the headquarters of ${d.district} district?`, field: 'hq' }, ...(d.formed ? [{ q: `In which year was ${d.district} district formed?`, field: 'formed' }] : []), ...(d.division ? [{ q: `${d.district} district is in which revenue division?`, field: 'division' }] : [])] } })) };
  const uas = { id: 'hum-ind-ua', scope: 'india', theme: 'human', title: 'India: million-plus cities (Census 2011)', topic: 'mn-gs1-7', source: H.src.ua[0], note: 'Figures are for urban agglomerations (a city with its suburbs and towns around it), Census 2011, the latest census whose results are out (as of 26 Dec 2026). Renamed cities show their new name in brackets.',
    places: H.uas.map(u => ({ ...u, size: u.pop, info: { src: src('ua'), f: { state: u.state }, rows: [['Rank in 2011', String(u.rank)], ['State', u.state], ['Population (2011)', fmtN(u.pop)]], facts: u.note ? [u.note] : [], ask: [{ q: `In which state is the ${u.name} urban agglomeration?`, field: 'state' }] } })) };
  const zones = { id: 'hum-ind-rly', scope: 'india', theme: 'human', title: 'India: railway zones (headquarters)', topic: 'mn-gs3-5', source: H.src.rly[0], note: 'Points mark each zone\'s headquarters (zone list from Wikipedia, checked 23 Nov 2026). Konkan Railway is a separate corporation, not an Indian Railways zone; its headquarters is at CBD Belapur, Navi Mumbai. South Coast Railway is listed as starting on 1 June 2026.',
    places: H.zones.map(z => ({ ...z, info: { src: src('rly'), f: { hq: z.hq, code: z.code }, rows: [['Code', z.code], ['Headquarters', z.hq], ['Founded', z.founded]], ask: [{ q: `Where is the headquarters of ${z.name}?`, field: 'hq' }, { q: `${z.code} is the code of which railway zone?`, field: 'name' }] } })) };
  const countries = { id: 'hum-w-countries', scope: 'world', theme: 'human', title: 'World: countries (population, GDP, income)', topic: 'geo-world', source: H.src.ne[0], choro: { inds: W_INDS, cur: 'pop', br: {} }, note: 'Countries under 3 lakh people are left out. Boundaries are Natural Earth\'s and may not match India\'s official map.',
    places: H.countries.map(c => ({ ...c, info: { src: src('ne'), f: { income: c.income, continent: c.continent }, rows: [['Population', fmtN(c.vals.pop) + ' (' + c.popYear + ' estimate)'], ['GDP', '$' + fmtN(c.vals.gdp) + ' million (' + c.gdpYear + ' estimate)'], ['Income group', c.income], ['Continent', c.continent], ['Region', c.sub]], ask: [{ q: `Which income group is ${c.name} in (as Natural Earth records it)?`, field: 'income' }] } })) };
  return [dist, states, uas, zones, countries].map(s => { s.places.forEach(p => { p.set = s; }); return { ...s, count: s.places.length }; });
}
// ---------- Government, buildings and people (update 22) ----------
export const daysOld = d => Math.floor((Date.now() - new Date(d + 'T12:00')) / 864e5);
const CHANGES = 'Office-holders change. Check the official website before the exam.';
export function buildCivic(G, H) {
  const wp = (page, checked) => ({ label: 'Wikipedia, ' + decodeURIComponent(page).replace(/_/g, ' '), url: 'https://en.wikipedia.org/wiki/' + page, checked });
  const old = daysOld(G.GOV_DATE), aged = (old > 45 ? `This list is ${old} days old, so some names may have changed. ` : '') + 'As of 25 Dec 2026 for chief ministers and 12 Dec 2026 for governors.';
  const point = (name, lat, lon, info) => ({ name, kind: 'point', ll: [lat, lon], info });
  const head = n => /^(Delhi|Jammu|Puducherry|Ladakh|Andaman)/.test(n) ? 'Lieutenant Governor' : /^(Chandigarh|Dadra|Lakshadweep)/.test(n) ? 'Administrator' : 'Governor';
  const states = { id: 'civ-govt', scope: 'india', title: 'States: government and party', topic: 'pol-5', source: G.STATE_SRC.label, note: aged + ' Party means the chief minister\'s party. Coalition partners are not listed. Names and parties of chief ministers were checked against a second list (LotusArise, 14 Nov 2026).',
    choro: { cur: 'party', br: {}, inds: { party: { label: 'Party of the chief minister', cats: Object.fromEntries(Object.entries(G.PARTIES).map(([k, v]) => [k, [`${v[0]} (${k})`, v[1]]])) }, alliance: { label: 'National alliance', cats: Object.fromEntries(Object.entries(G.ALLIANCES).map(([k, c]) => [k, [k === 'Neither' ? 'Neither alliance' : k, c]])) } } },
    places: H.states.filter(s => G.GOVT[s.name]).map(s => { const [cm, since, party, al, el, gov, gs] = G.GOVT[s.name], hd = head(s.name), f = cm ? { cm, party, alliance: al, gov } : { gov };
      return { name: s.name, kind: s.kind, ll: s.ll, rings: s.rings, f, info: { src: G.STATE_SRC, src2: G.GOV_SRC, f: { ...f, partyName: party && G.PARTIES[party][0] }, rows: [...(cm ? [['Chief Minister', `${cm} (since ${since})`], ['Party', `${G.PARTIES[party][0]} (${party})`], ['National alliance', al === 'Neither' ? 'Not in NDA or INDIA' : al], ['Last Assembly election', String(el)]] : [['Government', 'Run by the Union through the ' + hd + '; no elected Assembly']]), [hd, gov + (gs ? ` (since ${gs})` : '')]],
        facts: cm ? [] : ['Union Territories are run by the President through an administrator (Article 239).'], check: CHANGES, ask: cm ? [{ q: `Who is the Chief Minister of ${s.name} (Dec 2026)?`, field: 'cm' }, { q: `Which party does the Chief Minister of ${s.name} belong to (Dec 2026)?`, field: 'partyName' }, { q: `Who is the ${hd} of ${s.name} (Dec 2026)?`, field: 'gov' }] : [{ q: `Who is the ${hd} of ${s.name} (Dec 2026)?`, field: 'gov' }] } }; }) };
  const offices = { id: 'civ-offices', scope: 'india', title: 'India: high offices and who holds them', topic: 'pol-8', source: 'Wikipedia', note: 'Names read on 27 Dec 2026. Points are approximate.', places: G.OFFICES.map(([n, a, b, where, what, who, pg, d, note]) => point(n, a, b, { src: wp(pg, d), f: { what }, rows: [['Where', where], ['What', what], ...(who ? [['Who', who]] : [])], facts: [note], check: CHANGES, ask: [{ q: `What is ${n}?`, field: 'what' }] })) };
  const mon = (id, scope, title, list, har) => ({ id, scope, title, topic: har ? 'har-his' : 'his-med2', source: 'Wikipedia', note: 'Points are approximate. ' + (har ? 'Rakhigarhi and Asigarh Fort are now in Hansi district.' : ''), places: list.map(([n, a, b, st, by, what, pg, d, note, who]) => point(n, a, b, { src: wp(pg, d), f: { st, what, by }, rows: [[har ? 'District' : 'State or UT', st], ['Built by or age', by], ['What', what], ...(who ? [['Who works here', who]] : [])], facts: [note], check: har ? 'Check against Haryana Tourism or the Archaeological Survey of India.' : 'Check against the Archaeological Survey of India or NCERT.', ask: [{ q: `${n} is in which ${har ? 'district' : 'state or UT'}?`, field: 'st' }, { q: `Who built ${n}, or how old is it?`, field: 'by' }] })) });
  const people = (id, scope, title, list) => ({ id, scope, title, topic: scope === 'haryana' ? 'har-ppl' : 'his-mod5', source: 'Wikipedia and Wikidata', note: 'Each point is the birthplace, approximate. Some birth dates and places are disputed.', places: list.map(([n, a, b, bp, st, born, died, known, pg, d, note]) => point(n, a, b, { src: wp(pg, d), f: { known, bp: bp + (scope === 'india' ? ', ' + st : '') }, rows: [['Born at', bp + ', ' + st], ['Born', born], ...(died ? [['Died', died]] : []), ['Known for', known]], facts: note ? [note] : [], check: 'Check dates against NCERT history books.', ask: [{ q: `Where was ${n} born?`, field: 'bp' }, { q: `What is ${n} known for?`, field: 'known' }] })) });
  const hq = { id: 'civ-hq', scope: 'world', title: 'World: headquarters of organisations', topic: 'cur-int', source: 'Wikipedia', note: 'Points are approximate; several offices in Geneva, Paris and London sit close together, so zoom in or use the index.', places: G.WORLD_HQ.map(([n, a, b, city, c, what, pg, d, note]) => point(n, a, b, { src: wp(pg, d), f: { city: `${city}, ${c}`, what }, rows: [['Headquarters', `${city}, ${c}`], ['Work', what]], facts: note ? [note] : [], check: 'Check the organisation\'s own website.', ask: [{ q: `Where is the headquarters of ${n}?`, field: 'city' }, { q: `What does ${n} do?`, field: 'what' }] })) };
  return [states, offices, mon('civ-har-build', 'haryana', 'Haryana: important buildings and sites', G.HARYANA, true), people('civ-har-people', 'haryana', 'Haryana: important people', G.HAR_PEOPLE), mon('civ-build', 'india', 'India: monuments and important buildings', G.MONUMENTS, false), people('civ-people', 'india', 'India: important people (birthplaces)', G.PEOPLE), hq].map(s => { s.places.forEach(p => { p.set = s; }); return { ...s, count: s.places.length }; });
}
// Questions for human-geography sets: compare figures, and ask the facts each place lists.
export function humanQuestions(places) {
  const out = [], bySet = {};
  places.filter(p => p.info?.rows).forEach(p => (bySet[p.set.id] ||= []).push(p));
  for (const ps of Object.values(bySet)) {
    const set = ps[0].set;
    const inds = set.choro ? Object.entries(set.choro.inds).filter(([, v]) => !v.cat && !v.cats) : ps[0].size ? [['size', { label: 'population (2011)', fmt: v => Number(v).toLocaleString('en-IN') }]] : [];
    for (const [k, ind] of inds) for (let i = 0; i < 4; i++) {
      const pool = shuffle(ps.filter(p => (k === 'size' ? p.size : p.vals?.[k]) != null)).slice(0, 4); if (pool.length < 4) break;
      const val = p => k === 'size' ? p.size : p.vals[k], hi = Math.random() < .6, best = pool.reduce((a, b) => (hi ? val(b) > val(a) : val(b) < val(a)) ? b : a);
      if (pool.filter(p => val(p) === val(best)).length > 1) continue;
      out.push({ q: `Which of these had the ${hi ? 'highest' : 'lowest'} ${ind.label.replace(/\s*\(.*\)$/, '').toLowerCase()}${/2011/.test(ind.label) || k === 'size' ? ' in 2011' : ''}?`, ans: best.name, opts: shuffle(pool.map(p => p.name)), place: best, why: pool.map(p => `${p.name}: ${ind.fmt(val(p))}`).join('; ') + '.' });
    }
    for (const p of ps) for (const a of p.info.ask || []) {
      const get = x => a.field === 'name' ? x.name : x.info.f?.[a.field]; const ans = get(p); if (!ans) continue;
      const q = mcq(a.q, ans, ps.map(get), p, p.info.rows.filter(r => r[1]).map(r => r.join(': ')).slice(0, 3).join('. ') + '.'); if (q) out.push(q);
    }
  }
  return shuffle(out);
}
