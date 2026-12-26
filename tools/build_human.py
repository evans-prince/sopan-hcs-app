# Builds js/data/human.js: human geography sets for Maps (update 16).
# Shapes: Natural Earth 10m admin-1 (India states) and 50m admin-0 (countries), public domain, simplified.
# Figures: Census of India 2011 as given in the Wikipedia tables listed in SRC (copy dates there); world population and
# income group from Natural Earth's own fields (POP_EST, POP_YEAR, INCOME_GRP). Usage:
#   python3 tools/build_human.py /path/to/natural-earth-geojson-folder
import json, sys, os, math
NE = sys.argv[1]; here = os.path.dirname(os.path.abspath(__file__))
def rdp(pts, eps):
    if len(pts) < 3: return pts
    a, b = pts[0], pts[-1]; dmax, idx = 0, 0
    for i in range(1, len(pts) - 1):
        p = pts[i]; dx, dy = b[0] - a[0], b[1] - a[1]
        d = abs(dy * p[0] - dx * p[1] + b[0] * a[1] - b[1] * a[0]) / (math.hypot(dx, dy) or 1e-9) if (dx or dy) else math.hypot(p[0] - a[0], p[1] - a[1])
        if d > dmax: dmax, idx = d, i
    if dmax > eps: return rdp(pts[:idx + 1], eps)[:-1] + rdp(pts[idx:], eps)
    return [a, b]
def ring(r, eps):
    if len(r) < 8: return [[round(y, 3), round(x, 3)] for x, y in r]
    h = len(r) // 2; s = rdp(r[:h + 1], eps)[:-1] + rdp(r[h:], eps)
    return [[round(y, 3), round(x, 3)] for x, y in s] if len(s) >= 4 else []
def rings(geom, eps, minpts=4):
    polys = geom['coordinates'] if geom['type'] == 'MultiPolygon' else [geom['coordinates']]
    out = [ring(p[0], eps) for p in polys]; return [r for r in out if len(r) >= minpts]
def centroid(rs):
    big = max(rs, key=len); return [round(sum(p[0] for p in big) / len(big), 3), round(sum(p[1] for p in big) / len(big), 3)]
W = lambda t: 'https://en.wikipedia.org/wiki/' + t
SRC = {'pop': ('Wikipedia: List of states and union territories of India by population (Census 2011)', W('List_of_states_and_union_territories_of_India_by_population'), '2026-11-23'),
       'lit': ('Wikipedia: Literacy in India (Census 2011 by state)', W('Literacy_in_India'), '2026-12-07'),
       'har': ('Wikipedia: List of districts of Haryana', W('List_of_districts_of_Haryana'), '2026-12-26'),
       'ua': ('Wikipedia: List of million-plus urban agglomerations in India (Census 2011)', W('List_of_million-plus_urban_agglomerations_in_India'), '2026-09-28'),
       'rly': ('Wikipedia: Zones and divisions of Indian Railways', W('Zones_and_divisions_of_Indian_Railways'), '2026-11-23'),
       'ne': ('Natural Earth 1:50m countries (public domain): POP_EST and INCOME_GRP fields', 'https://www.naturalearthdata.com/downloads/50m-cultural-vectors/', '2026-12-26')}
D = json.load(open(os.path.join(here, 'human_raw.json')))
# ---- India states
a1 = json.load(open(os.path.join(NE, 'ne_10m_admin_1_states_provinces.geojson')))
popby = {r['name']: r for r in D['pop']}; litby = {r['name']: r['total'] for r in D['lit']}
NAME = {'Andaman and Nicobar': 'Andaman and Nicobar Islands'}
states = []
for f in a1['features']:
    p = f['properties']
    if p.get('adm0_a3') != 'IND': continue
    nm = NAME.get(p['name'], p['name']); r = popby.get(nm)
    rs = rings(f['geometry'], 0.04)
    if not rs or not r: print('skip', nm); continue
    v = {'pop': r['pop2011'], 'density': r['density'], 'sex': r['sex_ratio'], 'urban': round(100 * r['urban'] / r['pop2011'], 2)}
    notes = []
    if nm in litby: v['lit'] = litby[nm]
    if nm == 'Andhra Pradesh': notes.append('Literacy 67% is for undivided Andhra Pradesh (including Telangana) in 2011.')
    if nm == 'Telangana': v['lit'] = None; notes.append('Telangana was part of Andhra Pradesh in 2011; its figures here are the Census 2011 figures for its districts. The literacy table gives no separate value.')
    if nm == 'Ladakh': v['lit'] = None; notes.append('Ladakh was part of Jammu and Kashmir in 2011; its population (274,000) is rounded in the source.')
    if nm == 'Jammu and Kashmir': notes.append('Literacy 67.2% is for undivided Jammu and Kashmir (including Ladakh) in 2011.')
    if nm == 'Dadra and Nagar Haveli and Daman and Diu': v['lit'] = None; notes.append('Merged in 2020. 2011 literacy: Dadra and Nagar Haveli 76.2%, Daman and Diu 87.1%.')
    if nm == 'Haryana': notes.append('The Wikipedia Haryana article gives literacy as 76.64%; the state table gives 75.6%. Check the Census 2011 table.')
    states.append({'name': nm, 'kind': 'area', 'rings': rs, 'vals': v, 'notes': notes, 'area': r.get('area_km2'), 'rural': r['rural'], 'urbanN': r['urban']})
# ---- Haryana districts (points at the district headquarters)
HQ = D['hq']; dist = []
for r in D['har']:
    ll = HQ.get(r['hq'])
    if not ll: print('no hq', r['district']); continue
    dist.append({'name': r['district'] + ' district', 'kind': 'point', 'll': ll, 'district': r['district'], 'hq': r['hq'], 'formed': r.get('formed'), 'area': r.get('area_km2'), 'pop': r.get('pop2011'), 'division': r.get('division'), 'popNote': r.get('popNote'), 'notified': r.get('notified')})
# ---- Million-plus UAs and railway zones (points at the city)
pp = json.load(open(os.path.join(NE, 'ne_10m_populated_places_simple.geojson')))
ind = {}
for f in pp['features']:
    q = f['properties']
    if q['adm0_a3'] == 'IND':
        for nm in [q['name']] + str(q['namealt'] or '').split('|'): ind.setdefault(nm, [round(q['latitude'], 3), round(q['longitude'], 3)])
ALIAS = {'Bengaluru': 'Bangalore', 'Allahabad': 'Allahabad', 'Vasai-Virar': 'Vasai', 'Durg-Bhilainagar': 'Bhilai', 'Kochi': 'Kochi', 'Thiruvananthapuram': 'Thiruvananthapuram', 'Prayagraj': 'Allahabad', 'Gurugram': 'Gurgaon', 'Hubballi': 'Hubli', 'Navi Mumbai': 'Navi Mumbai'}
def where(nm):
    if nm in D['extra_ll']: return D['extra_ll'][nm]  # hand-checked positions win over Natural Earth name matches (update 19)
    for k in [nm, ALIAS.get(nm, nm), nm.split(' (')[0], ALIAS.get(nm.split(' (')[0], '')]:
        if k in ind: return ind[k]
    return None
def inside(pt, ring):
    y, x = pt; c = False
    for i in range(len(ring)):
        y1, x1 = ring[i]; y2, x2 = ring[(i + 1) % len(ring)]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: c = not c
    return c
def near_state(pt, st, tol=0.25):
    S = next((x for x in states if x['name'] == st), None)
    if not S: return True
    return any(inside((pt[0] + dy, pt[1] + dx), rg) for rg in S['rings'] for dy in (0, tol, -tol) for dx in (0, tol, -tol))
RENAMED = {'Aurangabad': ('Aurangabad (now Chhatrapati Sambhajinagar)', 'Renamed Chhatrapati Sambhajinagar; the Home Ministry approved it on 23 Feb 2023 (Wikipedia, checked 26 Dec 2026). Census 2011 used the old name.'),
           'Allahabad': ('Allahabad (now Prayagraj)', 'Renamed Prayagraj in October 2018. Census 2011 used the old name.')}
uas = []
for r in D['ua']:
    ll = where(r['name'])
    if not ll: print('no ll UA', r['name']); continue
    if not near_state(ll, r['state']): raise SystemExit('UA position outside its state: ' + r['name'])
    nm, note = RENAMED.get(r['name'], (r['name'], None))
    uas.append({'name': nm, 'kind': 'point', 'll': ll, 'state': r['state'], 'pop': r['pop2011'], 'rank': r['rank'], **({'note': note} if note else {})})
zones = []
for r in D['rly']:
    ll = where(r['hq'])
    if not ll: print('no ll zone', r['zone'], r['hq']); continue
    zones.append({'name': r['zone'], 'kind': 'point', 'll': ll, 'code': r['code'], 'hq': r['hq'], 'founded': r['founded']})
# ---- World countries
a0 = json.load(open(os.path.join(NE, 'ne_50m_admin_0_countries.geojson')))
countries = []
for f in a0['features']:
    p = f['properties']
    if p['POP_EST'] < 300000: continue
    rs = rings(f['geometry'], 0.3, 4)
    if not rs: continue
    countries.append({'name': p['NAME'], 'kind': 'area', 'rings': rs, 'vals': {'pop': p['POP_EST'], 'gdp': p['GDP_MD']}, 'popYear': p['POP_YEAR'], 'gdpYear': p['GDP_YEAR'], 'income': p['INCOME_GRP'][3:], 'continent': p['CONTINENT'], 'sub': p['SUBREGION']})
out = {'src': SRC, 'states': states, 'districts': dist, 'uas': uas, 'zones': zones, 'countries': countries}
js = ('// Human geography sets for Maps (update 16), built by tools/build_human.py. Shapes: Natural Earth (public domain), simplified.\n'
      '// Census of India 2011 figures from the Wikipedia tables in HUMAN.src; world figures from Natural Earth\'s own fields.\n'
      'export const HUMAN = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
open(os.path.join(here, '..', 'js', 'data', 'human.js'), 'w').write(js)
print('states', len(states), 'districts', len(dist), 'uas', len(uas), 'zones', len(zones), 'countries', len(countries), 'KB', len(js) // 1024)
