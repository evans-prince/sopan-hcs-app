# Builds js/data/mapsets.js from Natural Earth (public domain, naturalearthdata.com, via the
# nvkelso/natural-earth-vector GitHub repo, 10m GeoJSON). Run: python3 build_maps.py <folder with the .json files> <out.js>
import json, sys, math
D, OUT = sys.argv[1], sys.argv[2]
def L(f): return json.load(open(f'{D}/{f}.json'))['features']
def P(f, k): p = f['properties']; return p.get(k, p.get(k.upper(), p.get(k.lower())))
def dp(pts, tol):
    if len(pts) < 3: return pts
    a, b = pts[0], pts[-1]; dx, dy = b[0]-a[0], b[1]-a[1]; n = math.hypot(dx, dy) or 1e-12
    i, dm = 0, 0
    for j in range(1, len(pts)-1):
        d = abs(dy*pts[j][0] - dx*pts[j][1] + b[0]*a[1] - b[1]*a[0]) / n
        if d > dm: i, dm = j, d
    if dm > tol: return dp(pts[:i+1], tol)[:-1] + dp(pts[i:], tol)
    return [a, b]
def lines(g):
    t, c = g['type'], g['coordinates']
    return [c] if t == 'LineString' else c if t == 'MultiLineString' else [c[0]] if t == 'Polygon' else [pl[0] for pl in c] if t == 'MultiPolygon' else []
def conv(rings, tol, box=None):
    out = []
    for r in rings:
        if box: r = [p for p in r if box[0] <= p[0] <= box[2] and box[1] <= p[1] <= box[3]]
        if len(r) < 2: continue
        if len(r) > 3 and r[0] == r[-1]:  # closed ring: simplify two halves, or it collapses to a point
            m = len(r) // 2; s = dp(r[:m+1], tol)[:-1] + dp(r[m:], tol)
        else: s = dp(r, tol)
        out.append([[round(p[1], 3), round(p[0], 3)] for p in s])
    return out
def label(rings):
    pts = [p for r in rings for p in r]
    if not pts: return None
    # middle point of the longest ring: always on the feature, unlike a centroid
    r = max(rings, key=len); return r[len(r)//2]
def area_label(rings):
    pts = [p for r in rings for p in r]; return [round(sum(p[0] for p in pts)/len(pts), 3), round(sum(p[1] for p in pts)/len(pts), 3)]
def pick(feats, names, kind, tol, box=None, merge=True):
    by = {}
    for f in feats:
        n = P(f, 'name')
        if n in names: by.setdefault(n, []).extend(conv(lines(f['geometry']), tol, box))
    out = []
    for n, show in names.items():
        rings = by.get(n)
        if not rings: print('MISSING', n); continue
        if kind == 'area':
            rings = sorted(rings, key=len, reverse=True)[:3]
            out.append({'name': show, 'kind': 'area', 'rings': rings, 'll': area_label(rings)})
        else:
            rings = sorted(rings, key=len, reverse=True)[:6]
            out.append({'name': show, 'kind': 'line', 'rings': rings, 'll': label(rings)})
    return out
def points(feats, names, key='name'):
    out = []
    for n, show in names.items():
        f = next((f for f in feats if P(f, key) == n), None)
        if not f: print('MISSING', n); continue
        x, y = f['geometry']['coordinates'][:2]
        out.append({'name': show, 'kind': 'point', 'll': [round(y, 3), round(x, 3)]})
    return out
I = lambda *n: {x: x for x in n}
RIV = L('ne_10m_rivers_lake_centerlines'); REG = L('ne_10m_geography_regions_polys'); ELE = L('ne_10m_geography_regions_elevation_points')
MAR = L('ne_10m_geography_marine_polys'); POR = L('ne_10m_ports'); AIR = L('ne_10m_airports'); LAK = L('ne_10m_lakes'); POP = L('ne_10m_populated_places_simple')
IND = (60, 5, 100, 38)
SRC = 'Natural Earth 10m (public domain), naturalearthdata.com'
sets = []
def S(id, scope, title, topic, places, note=''):
    sets.append({'id': id, 'scope': scope, 'title': title, 'topic': topic, 'source': SRC, 'note': note, 'places': places})
S('har-phys', 'haryana', 'Haryana: rivers and hills', 'geo-har',
  pick(RIV, {'Yamuna': 'Yamuna river'}, 'line', 0.01, (74, 27, 79, 31.5)) + pick(REG, {'Siwalik Hills': 'Siwalik Hills', 'Arvalli Ra.': 'Aravalli Range'}, 'area', 0.02),
  'The Ghaggar, Markanda and Sahibi are not in this map data, so they are not asked.')
S('ind-rivers', 'india', 'India: rivers', 'geo-ind2', pick(RIV, {'Ganges': 'Ganga', 'Yamuna': 'Yamuna', 'Brahmaputra': 'Brahmaputra', 'Indus': 'Indus', 'Sutlej': 'Sutlej', 'Beas': 'Beas', 'Ravi': 'Ravi', 'Chenab': 'Chenab', 'Jhelum': 'Jhelum',
  'Chambal': 'Chambal', 'Betwa': 'Betwa', 'Son': 'Son', 'Gandak': 'Gandak', 'Ghäghara': 'Ghaghara', 'Tista': 'Teesta', 'Godävari': 'Godavari', 'Krishna': 'Krishna', 'Cauvery': 'Kaveri', 'Tungabhadra': 'Tungabhadra', 'Bhima': 'Bhima',
  'Narmada': 'Narmada', 'Tapi': 'Tapi', 'Mahi': 'Mahi', 'Mahäna Nadï': 'Mahanadi', 'Brahmani': 'Brahmani', 'Penner': 'Pennar', 'Indravati': 'Indravati', 'Wainganga': 'Wainganga', 'Banas': 'Banas'}, 'line', 0.02, IND))
S('ind-lakes', 'india', 'India: reservoirs and lakes', 'geo-ind2', pick(LAK, {'Gobind Sagar Reservoir': 'Gobind Sagar', 'Gandhi Sagar Dam': 'Gandhi Sagar', 'Hinakud Dam': 'Hirakud reservoir', 'Nagarjuna Sagar Dam': 'Nagarjuna Sagar',
  'Krishna Raja Sagar': 'Krishna Raja Sagar', 'Stanley Reservoir': 'Stanley Reservoir (Mettur)', 'Tungabhadra': 'Tungabhadra reservoir', 'Banggong Co': 'Pangong Tso', 'Mapam Yumco': 'Mansarovar (Tibet)'}, 'area', 0.005),
  'Chilika, Wular, Loktak and Sambhar are not in this map data, so they are not asked.')
S('ind-relief', 'india', 'India: mountains, plateaus and regions', 'geo-ind1', pick(REG, {'HIMALAYAS': 'Himalayas', 'KARAKORAM RA.': 'Karakoram Range', 'Siwalik Hills': 'Siwalik Hills', 'Arvalli Ra.': 'Aravalli Range',
  'Vindhya Range': 'Vindhya Range', 'Satpura Range': 'Satpura Range', 'WESTERN GHATS': 'Western Ghats', 'EASTERN GHATS': 'Eastern Ghats', 'Khasi Hills': 'Khasi Hills', 'Naga Hills': 'Naga Hills',
  'DECCAN PLATEAU': 'Deccan Plateau', 'Chota Nägpur Plateau': 'Chota Nagpur Plateau', 'THAR DESERT': 'Thar Desert', 'GANGES PLAIN': 'Ganga Plain', 'Sundarbans': 'Sundarbans', 'Malabar Coast': 'Malabar Coast',
  'Coromandel Coast': 'Coromandel Coast', 'Kathiawar Pen.': 'Kathiawar Peninsula', 'Vale of Kashmir': 'Kashmir Valley', 'ANDAMAN ISLANDS': 'Andaman Islands', 'NICOBAR ISLANDS': 'Nicobar Islands', 'Laccadive Islands': 'Lakshadweep'}, 'area', 0.03))
S('ind-peaks', 'india', 'Peaks and passes near India', 'geo-ind1', points(ELE, {'Mount Everest': 'Mount Everest', 'K2': 'K2', 'Kanchenjunga': 'Kangchenjunga', 'Nanda Devi': 'Nanda Devi', 'Nanga Parbat': 'Nanga Parbat', 'Kailash': 'Mount Kailash',
  'Anai Mudi': 'Anamudi', 'Doda Betta': 'Doddabetta', 'Guru Sikhar': 'Guru Shikhar', 'Mahendra Giri': 'Mahendragiri', 'Saramati': 'Saramati', 'Namcha Barwa': 'Namcha Barwa', 'Khyber Pass': 'Khyber Pass'}),
  'Zoji La, Nathu La, Shipki La, Rohtang and other Himalayan passes are not in this map data, so they are not asked.')
S('ind-seas', 'india', 'Seas, gulfs and straits around India', 'geo-ind1', pick(MAR, {'Bay of Bengal': 'Bay of Bengal', 'Arabian Sea': 'Arabian Sea', 'Laccadive Sea': 'Laccadive Sea', 'Andaman Sea': 'Andaman Sea',
  'Gulf of Khambhät': 'Gulf of Khambhat', 'Gulf of Kutch': 'Gulf of Kutch', 'Gulf of Mannar': 'Gulf of Mannar', 'Palk Strait': 'Palk Strait', 'Strait of Malacca': 'Strait of Malacca'}, 'area', 0.05))
S('ind-ports', 'india', 'India: major ports', 'geo-ind5', points(POR, {'Kandla': 'Kandla (Deendayal)', 'Bombay': 'Mumbai', 'Jawaharlal Nehru Port': 'Jawaharlal Nehru Port (Nhava Sheva)', 'Mangalore': 'New Mangalore', 'Cochin': 'Kochi',
  'Tuticorin': 'Thoothukudi (V. O. Chidambaranar)', 'Madras': 'Chennai', 'Visakhapatnam': 'Visakhapatnam', 'Calcutta': 'Kolkata', 'Kakinada': 'Kakinada', 'Porbandar': 'Porbandar', 'Bhavnagar': 'Bhavnagar'}))
S('ind-air', 'india', 'India: major airports', 'geo-ind5', points(AIR, {'DEL': 'Indira Gandhi Intl, Delhi', 'BOM': 'Chhatrapati Shivaji Maharaj Intl, Mumbai', 'MAA': 'Chennai Intl', 'CCU': 'Netaji Subhas Chandra Bose Intl, Kolkata',
  'BLR': 'Kempegowda Intl, Bengaluru', 'HYD': 'Rajiv Gandhi Intl, Hyderabad', 'COK': 'Cochin Intl', 'AMD': 'Sardar Vallabhbhai Patel Intl, Ahmedabad', 'LKO': 'Chaudhary Charan Singh Intl, Lucknow',
  'TRV': 'Thiruvananthapuram Intl', 'PNQ': 'Pune', 'NAG': 'Dr. Babasaheb Ambedkar Intl, Nagpur', 'BHO': 'Raja Bhoj, Bhopal'}, key='iata_code'))
S('w-rivers', 'world', 'World: great rivers', 'geo-world', pick(RIV, {'Nile': 'Nile', 'Amazonas': 'Amazon', 'Mississippi': 'Mississippi', 'Chang Jiang': 'Yangtze', 'Huang': 'Huang He', 'Danube': 'Danube', 'Congo': 'Congo', 'Mekong': 'Mekong',
  'Volga': 'Volga', 'Niger': 'Niger', 'Zambezi': 'Zambezi', 'Murray': 'Murray', 'Rhine': 'Rhine', 'Tigris': 'Tigris', 'Euphrates': 'Euphrates', 'Paraná': 'Parana', 'Ob': 'Ob', 'Yenisey': 'Yenisei'}, 'line', 0.08))
S('w-relief', 'world', 'World: mountains and deserts', 'geo-world', pick(REG, {'ANDES': 'Andes', 'ALPS': 'Alps', 'ROCKY MOUNTAINS': 'Rocky Mountains', 'URAL MOUNTAINS': 'Ural Mountains', 'ATLAS MOUNTAINS': 'Atlas Mountains',
  'APPALACHIAN MTS.': 'Appalachians', 'GREAT DIVIDING RANGE': 'Great Dividing Range', 'CAUCASUS MTS.': 'Caucasus', 'HINDU KUSH': 'Hindu Kush', 'PYRENEES': 'Pyrenees', 'SAHARA': 'Sahara',
  'GOBI DESERT': 'Gobi', 'KALAHARI DESERT': 'Kalahari', 'DESIERTO DE ATACAMA': 'Atacama', 'RUB’ AL KHALI': 'Rub al Khali (Empty Quarter)', 'GREAT VICTORIA DESERT': 'Great Victoria Desert', 'TAKLIMAKAN DESERT': 'Taklimakan'}, 'area', 0.1))
S('w-straits', 'world', 'World: straits, channels and gulfs', 'geo-ocean', pick(MAR, {'Strait of Gibraltar': 'Strait of Gibraltar', 'Bab el Mandeb': 'Bab-el-Mandeb', 'Bosporus': 'Bosporus',
  'Strait of Malacca': 'Strait of Malacca', 'English Channel': 'English Channel', 'Estrecho de Magellanes': 'Strait of Magellan', 'Mozambique Channel': 'Mozambique Channel',
  'Persian Gulf': 'Persian Gulf', 'Gulf of Aden': 'Gulf of Aden', 'Gulf of Mexico': 'Gulf of Mexico', 'Red Sea': 'Red Sea', 'Palk Strait': 'Palk Strait', 'Taiwan Strait': 'Taiwan Strait', 'Korea Strait': 'Korea Strait'}, 'area', 0.05))
caps = [f for f in POP if P(f, 'featurecla') == 'Admin-0 capital']
S('w-capitals', 'world', 'World: capitals', 'geo-world', points(caps, {'Washington,  D.C.': 'Washington, D.C.', **I( 'Ottawa', 'Mexico City', 'Brasília', 'Buenos Aires', 'London', 'Paris', 'Berlin', 'Madrid', 'Rome', 'Moscow', 'Kyiv', 'Ankara',
  'Cairo', 'Nairobi', 'Pretoria', 'Abuja', 'Addis Ababa', 'Riyadh', 'Tehran', 'Baghdad', 'Kabul', 'Islamabad', 'Kathmandu', 'Thimphu', 'Dhaka', 'Colombo', 'Naypyidaw', 'Bangkok', 'Hanoi', 'Kuala Lumpur', 'Singapore',
  'Jakarta', 'Manila', 'Beijing', 'Tokyo', 'Seoul', 'Canberra', 'Wellington', 'New Delhi', 'Tashkent'), 'Malé': 'Male', 'Nur-Sultan': 'Astana'}))
for s in sets: s['count'] = len(s['places'])
js = '// Map practice sets, built by tools/build_maps.py from Natural Earth 10m (public domain, naturalearthdata.com).\n// Coordinates are [lat, lon]. Lines and areas are simplified for speed, so they are approximate.\n'
js += 'export const SETS = ' + json.dumps(sets, ensure_ascii=False, separators=(',', ':')) + ';\n'
open(OUT, 'w').write(js)
print({s['id']: s['count'] for s in sets}, len(js)//1024, 'KB')
