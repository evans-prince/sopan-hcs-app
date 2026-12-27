# Update 31: India as shown on Indian maps, and redrawn hill ranges.
#  * Boundary: Natural Earth 10m "admin_0_countries_ind" (public domain), its India point-of-view file: all of Jammu and Kashmir and Ladakh in India.
#  * J&K = Natural Earth's J&K + Azad Kashmir; Ladakh = the rest of the north. Other states also reach the same outer line.
#  * Ranges: drawn by Claude as a band along known towns and peaks (Natural Earth's shapes were short or misplaced). Approximate.
# Usage: python3 tools/build_india.py <folder with the two Natural Earth .json files>   (needs shapely; run after build_maps.py and build_human.py)
import json, sys, os, re
from shapely.geometry import shape, LineString, Polygon, Point, box, mapping
from shapely.ops import unary_union
NE = sys.argv[1]; JS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'js', 'data')
def load(f, k):
    s = open(f'{JS}/{f}.js').read(); i = s.index(f'export const {k} = ') + len(f'export const {k} = '); v, n = json.JSONDecoder().raw_decode(s[i:]); return v, (lambda v2: open(f'{JS}/{f}.js', 'w').write(s[:i] + json.dumps(v2, ensure_ascii=False, separators=(',', ':')) + s[i + n:]))
polys = lambda g: [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon']
def rings(g, tol, amin=0):
    out = []
    for p in sorted(polys(g.simplify(tol)), key=lambda p: -p.area):
        if p.area >= amin and len(p.exterior.coords) > 3: out.append([[round(y, 3), round(x, 3)] for x, y in p.exterior.coords])
    return out
back = lambda rs: unary_union([Polygon([(x, y) for y, x in r]).buffer(0) for r in rs])
a0 = {f['properties']['ADM0_A3']: shape(f['geometry']).buffer(0) for f in json.load(open(f'{NE}/ne_10m_admin_0_countries_ind.json'))['features'] if f['properties']['ADM0_A3'] in ('IND', 'PAK', 'CHN')}
IND = a0['IND']
st, azad = {}, None
for f in json.load(open(f'{NE}/ne_10m_admin_1_states_provinces.json'))['features']:
    p = f['properties']
    if p['adm0_a3'] == 'IND': st[p['name']] = shape(f['geometry']).buffer(0)
    if p['name'] == 'Azad Kashmir': azad = shape(f['geometry']).buffer(0)
jk = st.pop('Jammu and Kashmir'); st.pop('Ladakh')
rest = unary_union(list(st.values()))
north = max(polys(IND.intersection(box(72, 32.2, 81, 38)).difference(rest.buffer(0.02))), key=lambda p: p.area)
jk = unary_union([jk, azad.buffer(0.03)]).intersection(north); jk = max(polys(jk), key=lambda p: p.area); ladakh = max(polys(north.difference(jk)), key=lambda p: p.area)
H, saveH = load('human', 'HUMAN')
for s in H['states']:
    if s['name'] == 'Jammu and Kashmir': s['rings'] = rings(jk, 0.03)
    if s['name'] == 'Ladakh': s['rings'] = rings(ladakh, 0.03)
    if s['name'] == 'Arunachal Pradesh':
        near = IND.intersection(box(91.4, 26.5, 97.6, 29.7)).difference(unary_union([v for k, v in st.items() if k != 'Arunachal Pradesh'])); g = max(polys(near), key=lambda p: p.intersection(st['Arunachal Pradesh']).area); s['rings'] = rings(g, 0.04)
note = "Outer boundary as shown on Indian maps (Natural Earth's India version). Parts of Jammu and Kashmir and Ladakh are held by Pakistan and China."
for s in H['states']:
    if s['name'] in ('Jammu and Kashmir', 'Ladakh') and note not in s['notes']: s['notes'].append(note)
for c in H['countries']:
    k = {'India': 'IND', 'Pakistan': 'PAK', 'China': 'CHN'}.get(c['name'])
    if k: c['rings'] = rings(a0[k], 0.08, 0.02)
saveH(H)
out = rings(IND, 0.02, 0.002)
open(f'{JS}/indialine.js', 'w').write("// India's outer boundary as shown on Indian maps: Natural Earth 10m, India point-of-view file (public domain), simplified. Built by tools/build_india.py.\nexport const INDIA_LINE = " + json.dumps(out, separators=(',', ':')) + ';\n')
def band(*parts):  # each part: [(lat, lon, half width in degrees), ...]
    g = []
    for pts in parts:
        fine = []
        for (a, b, w), (c, d, v) in zip(pts, pts[1:]):
            for i in range(12): t = i / 12; fine.append(Point(b + (d - b) * t, a + (c - a) * t).buffer(w + (v - w) * t))
        fine.append(Point(pts[-1][1], pts[-1][0]).buffer(pts[-1][2])); g.append(unary_union([fine[i].union(fine[i + 1]).convex_hull for i in range(len(fine) - 1)]).buffer(.08).buffer(-.08))
    return unary_union(g)
siw_w = [(33.2, 73.8, .16), (32.75, 75.0, .16), (32.1, 75.9, .16), (31.4, 76.4, .16), (30.75, 77.0, .15), (30.2, 77.8, .15), (29.6, 78.7, .15), (28.95, 80.1, .15), (28.2, 81.8, .15), (27.6, 83.5, .15), (27.05, 85.2, .15), (26.85, 87.0, .15), (26.85, 88.4, .12)]
siw_e = [(26.85, 89.8, .12), (26.9, 91.2, .12), (27.05, 92.8, .13), (27.6, 94.2, .13), (28.0, 95.2, .1)]
G = {
 'Aravalli Range': band([(23.9, 73.1, .22), (24.6, 73.2, .55), (25.15, 73.55, .42), (25.9, 74.2, .28), (26.45, 74.65, .25), (27.0, 75.6, .3), (27.5, 76.3, .42), (28.0, 76.5, .4), (28.35, 76.98, .2), (28.68, 77.19, .06)]),
 'Siwalik Hills': band(siw_w, siw_e),
 'Himalayas': band([(35.0, 74.5, .45), (34.0, 75.7, .9), (32.3, 77.1, 1.0), (30.9, 78.5, .9), (29.8, 80.6, .8), (28.7, 83.2, .7), (28.0, 85.8, .6), (27.7, 88.2, .6), (27.8, 90.5, .6), (28.1, 92.6, .7), (28.9, 94.2, .7), (29.5, 95.1, .3)]),
 'Karakoram Range': band([(36.6, 74.3, .35), (36.1, 75.5, .5), (35.5, 76.8, .5), (34.8, 77.8, .35), (34.3, 78.4, .2)]),
 'Kashmir Valley': band([(33.6, 75.15, .15), (33.95, 74.85, .22), (34.3, 74.5, .2), (34.45, 74.25, .12)]),
 'Western Ghats': band([(21.0, 73.85, .15), (20.3, 73.65, .2), (19.6, 73.6, .2), (18.7, 73.45, .18), (17.9, 73.65, .18), (16.9, 73.85, .18), (15.9, 74.15, .18), (15.0, 74.5, .2), (14.2, 74.8, .22), (13.3, 75.15, .25), (12.5, 75.65, .25), (11.9, 76.0, .25), (11.4, 76.5, .3), (11.1, 76.55, .2)], [(10.45, 76.75, .2), (10.2, 77.1, .33), (9.6, 77.1, .25), (9.0, 77.15, .18), (8.6, 77.25, .16), (8.2, 77.5, .06)]),
 'Eastern Ghats': band([(20.6, 84.7, .4), (19.6, 84.3, .45), (18.9, 83.75, .6), (17.9, 82.3, .4), (17.5, 81.6, .2)], [(16.3, 79.0, .25), (15.5, 78.85, .25), (14.6, 79.05, .25), (13.7, 79.2, .25)], [(12.7, 78.8, .22), (11.85, 78.35, .3), (11.3, 78.35, .15)]),
 'Vindhya Range': band([(22.55, 73.8, .15), (22.55, 75.0, .18), (22.7, 76.3, .2), (23.15, 77.6, .25), (23.6, 79.2, .3), (24.05, 80.4, .33), (24.45, 81.6, .28), (24.65, 82.9, .22), (24.9, 83.7, .15)]),
 'Satpura Range': band([(21.65, 73.9, .13), (21.6, 75.0, .15), (21.6, 76.2, .16), (21.95, 77.3, .28), (22.35, 78.4, .28), (22.25, 79.6, .33), (22.4, 80.7, .38), (22.65, 81.7, .2)]),
 'Khasi Hills': Polygon([(90.95, 25.2), (92.0, 25.15), (92.15, 25.45), (92.1, 25.85), (91.5, 26.0), (91.0, 25.85)]).buffer(.1).buffer(-.05),
 'Naga Hills': band([(25.5, 94.35, .35), (25.9, 94.75, .45), (26.9, 95.4, .3)]),
 'Chota Nagpur Plateau': Polygon([(84.0, 24.4), (85.5, 24.5), (86.8, 24.3), (87.0, 23.6), (86.6, 22.7), (86.1, 22.1), (85.0, 22.2), (84.0, 22.6), (83.5, 23.2), (83.6, 23.9)]).buffer(.12).buffer(-.05),
}
# Places that must fall inside (+) or outside (-) each shape: [lat, lon]. The build stops if one is wrong.
CHECK = {
 'Aravalli Range': [(24.65, 72.78), (24.58, 73.69), (25.15, 73.58), (26.45, 74.64), (26.99, 75.85), (27.32, 76.43), (28.42, 77.05), (28.68, 77.2)], '-Aravalli Range': [(26.28, 73.02), (25.2, 75.85), (29.15, 75.72), (28.02, 73.31)],
 'Kashmir Valley': [(34.08, 74.8), (33.73, 75.15), (34.2, 74.36), (34.36, 74.6)], '-Kashmir Valley': [(32.73, 74.87), (34.15, 77.58)],
 'Himalayas': [(35.24, 74.59), (27.99, 86.93), (27.7, 88.15), (30.38, 79.97), (29.63, 95.06), (31.1, 77.17), (32.24, 77.19), (27.33, 88.61), (27.59, 91.87)], '-Himalayas': [(35.88, 76.51), (29.65, 91.1), (28.61, 77.21)],
 'Karakoram Range': [(35.88, 76.51), (35.42, 77.1)], 'Siwalik Hills': [(30.7, 77.05), (30.23, 77.75)], '-Siwalik Hills': [(29.69, 76.99), (31.1, 77.17), (26.8, 89.1)],
 'Western Ghats': [(17.92, 73.66), (10.17, 77.06), (11.4, 76.73), (12.42, 75.74), (8.62, 77.25), (18.75, 73.4)], '-Western Ghats': [(10.78, 76.65), (19.08, 72.88), (12.97, 77.59)],
 'Eastern Ghats': [(18.97, 84.37), (18.33, 82.87), (15.5, 78.8), (13.68, 79.35), (11.78, 78.2)], '-Eastern Ghats': [(17.0, 81.78), (17.39, 78.49)],
 'Vindhya Range': [(23.55, 79.75), (22.48, 73.52 + .2)], 'Satpura Range': [(22.47, 78.43), (22.67, 81.75)], 'Khasi Hills': [(25.57, 91.88), (25.27, 91.73)], 'Naga Hills': [(25.67, 94.11), (25.74, 95.03)],
 'Chota Nagpur Plateau': [(23.36, 85.33), (23.99, 85.36), (22.8, 86.2)], '-Chota Nagpur Plateau': [(21.25, 81.63), (25.6, 85.14)]}
bad = [(k, p) for k, ps in CHECK.items() for p in ps if G[k.lstrip('-')].contains(Point(p[1], p[0])) == k.startswith('-')]
if bad: raise SystemExit(f'shape check failed: {bad}')
M, saveM = load('mapsets', 'SETS')
SRC = 'Natural Earth 10m (public domain); ranges redrawn by the app builder along known towns and peaks, approximate'
for s in M:
    if s['id'] not in ('ind-relief', 'har-phys'): continue
    s['source'] = SRC
    for p in s['places']:
        if p['name'] == 'Sundarbans': g = back(p['rings']).intersection(box(88.0, 21, 89.95, 22.75)); p['rings'] = rings(g, .02, .01)
        elif p['name'] in G: p['rings'] = rings(G[p['name']], .02)
        else: continue
        g = back(p['rings']); c = max(polys(g), key=lambda q: q.area).representative_point(); p['ll'] = [round(c.y, 3), round(c.x, 3)]
    n = 'Hill ranges are drawn as approximate bands along known towns and peaks, so learn the position, not the exact edge.'
    if n not in s['note']: s['note'] = (s['note'] + ' ' + n).strip()
for s in M:
    if s['id'] == 'ind-ports':
        s['title'] = 'India: ports'; s['note'] = 'Kakinada, Porbandar and Bhavnagar are not major ports; the rest are. Ports still being built (Vadhavan, Galathea Bay) are left out.'
        extra = [('Paradip', 20.26, 86.67), ('Kamarajar (Ennore)', 13.26, 80.33), ('Mormugao', 15.41, 73.80)]
        for p in s['places']:
            if p['name'] == 'Mumbai': p['ll'] = [18.945, 72.85]
    elif s['id'] == 'ind-air': extra = [('Navi Mumbai Intl', 18.99, 73.07), ('Noida Intl, Jewar', 28.17, 77.61)]
    else: continue
    s['places'] += [{'name': n, 'kind': 'point', 'll': [a, b]} for n, a, b in extra if n not in [p['name'] for p in s['places']]]; s['count'] = len(s['places'])
saveM(M)
print('ok', {k: len(rings(v, .02)[0]) for k, v in G.items()}, 'outline points', sum(map(len, out)), 'J&K', round(jk.area, 1), 'Ladakh', round(ladakh.area, 1))
