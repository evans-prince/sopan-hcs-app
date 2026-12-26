# Builds js/data/world.js (update 20): oceans, seas, lakes, currents, trenches, volcanoes, waterfalls, canals, islands,
# grasslands, plateaus and basins, world and India industrial centres, India natural lakes.
# Shapes: Natural Earth 10m (public domain). Facts: English Wikipedia, read on 27 Dec 2026; "checked" is the date of the
# article version read. Run: python3 build_world.py <folder with Natural Earth geojson files> <out.js>
import json, sys, math
D, OUT = sys.argv[1], sys.argv[2]
def L(f): return json.load(open(f'{D}/{f}.json'))['features']
def P(f, k): p = f['properties']; return p.get(k, p.get(k.upper(), p.get(k.lower())))
def dp(pts, tol):
    if len(pts) < 3: return pts
    a, b = pts[0], pts[-1]; dx, dy = b[0]-a[0], b[1]-a[1]; n = math.hypot(dx, dy) or 1e-12; i = dm = 0
    for j in range(1, len(pts)-1):
        d = abs(dy*pts[j][0] - dx*pts[j][1] + b[0]*a[1] - b[1]*a[0]) / n
        if d > dm: i, dm = j, d
    return dp(pts[:i+1], tol)[:-1] + dp(pts[i:], tol) if dm > tol else [a, b]
sys.setrecursionlimit(20000)
def rings(g): return [g['coordinates'][0]] if g['type'] == 'Polygon' else [p[0] for p in g['coordinates']]
def simp(r, tol):
    m = len(r)//2; s = dp(r[:m+1], tol)[:-1] + dp(r[m:], tol)
    return [[round(max(-84, min(84, p[1])), 2), round(p[0], 2)] for p in s]
FILES = {k: L('ne_10m_' + v) for k, v in {'mar': 'geography_marine_polys', 'lak': 'lakes', 'reg': 'geography_regions_polys'}.items()}
def shape(src, names, tol, keep=4):
    out = []
    for f in FILES[src]:
        if P(f, 'name') in names: out += rings(f['geometry'])
    assert out, names
    out = sorted(out, key=len, reverse=True)[:keep]
    s = [simp(r, tol) for r in out]; s = [r for r in s if len(r) >= 4]; assert s, names
    pts = s[0]; return {'kind': 'area', 'rings': s, 'll': [round((min(p[0] for p in pts)+max(p[0] for p in pts))/2, 2), round((min(p[1] for p in pts)+max(p[1] for p in pts))/2, 2)]}
def pt(ll): return {'kind': 'point', 'll': ll}
def W(title, date): return {'label': 'Wikipedia, ' + title, 'url': 'https://en.wikipedia.org/wiki/' + title.replace(' ', '_'), 'checked': date}
def place(name, geo, wiki, date, rows, ask=(), facts=()):
    r = [[k, v] for k, v in rows.items()]
    return {'name': name, **geo, 'info': {'src': W(wiki, date), 'rows': r, 'f': rows, 'ask': [{'q': q, 'field': f} for q, f in ask], 'facts': list(facts), 'check': 'Check against NCERT Class 11 or 12 Geography before quoting figures.'}}
sets = []
NE = 'Shapes: Natural Earth (public domain), simplified. Facts: Wikipedia.'
def S(id, scope, title, topic, places, note='', **x): sets.append({'id': id, 'scope': scope, 'title': title, 'topic': topic, 'source': NE, 'note': note, 'places': places, **x})

O = lambda n, names, a, rank, date, facts, ll, tol=1.2: place(n, {**shape('mar', names, tol, 6), 'll': ll}, n, date, {'Area': a, 'Rank by size': rank}, [(f'By area, where does the {n} rank among the five oceans?', 'Rank by size'), (f'About how large is the {n}?', 'Area')], facts)
S('w-oceans', 'world', 'World: oceans', 'geo-ocean', [
 O('Pacific Ocean', ['North Pacific Ocean', 'South Pacific Ocean'], 'about 165.25 million km²', '1st (largest)', '2026-12-19', ['The largest and deepest ocean; the Mariana Trench is in its western part.', 'Lies between Asia and Australia in the west and the Americas in the east.'], [0, -160]),
 O('Atlantic Ocean', ['North Atlantic Ocean', 'South Atlantic Ocean'], 'about 85.13 million km²', '2nd', '2026-12-14', ['Separates the Americas from Europe and Africa.', 'Its deepest points are in the Puerto Rico Trench.'], [0, -25]),
 O('Indian Ocean', ['INDIAN OCEAN'], 'about 70.56 million km²', '3rd', '2026-12-20', ['Asia lies to the north, Africa to the west and Australia to the east.', 'The Arabian Sea and the Bay of Bengal are parts of it. Its deepest point is in the Sunda (Java) Trench.'], [-20, 80]),
 O('Southern Ocean', ['SOUTHERN OCEAN'], 'about 21.96 million km²', '4th', '2026-12-25', ['Also called the Antarctic Ocean; usually taken as the waters south of 60° S, all around Antarctica.'], [-65, 0]),
 O('Arctic Ocean', ['Arctic Ocean'], 'about 14.06 million km²', '5th (smallest)', '2026-11-22', ['The smallest, shallowest and coldest ocean.'], [80, 0])],
 'Areas depend on where the edges are drawn, so books differ a little. Smaller seas are in their own set.', under=1)
sea = lambda n, names, where, date, facts=(), wiki=None: place(n, shape('mar', names, 0.35), wiki or n, date, {'Where': where}, [(f'Where is the {n}?', 'Where')], facts)
S('w-seas', 'world', 'World: seas', 'geo-ocean', [
 sea('Mediterranean Sea', ['Mediterranean Sea'], 'Between Europe, Asia and Africa', '2026-12-21', ['Joined to the Atlantic by the Strait of Gibraltar and to the Red Sea by the Suez Canal.']),
 sea('Black Sea', ['Black Sea'], 'Between Europe and Asia, north of Anatolia (Turkey)', '2026-12-23', ['Bordered by Bulgaria, Georgia, Romania, Russia, Turkey and Ukraine. The Danube, Dnieper and Dniester flow into it.']),
 sea('Caribbean Sea', ['Caribbean Sea'], 'Between the Antilles, Central America and South America', '2026-12-19', ['The Panama Canal links it with the Pacific.']),
 sea('North Sea', ['North Sea'], 'Between Great Britain, Norway, Denmark, Germany, the Netherlands, Belgium and France', '2026-12-21', ['Joined to the Atlantic by the English Channel.']),
 sea('Baltic Sea', ['Baltic Sea'], 'Northern Europe, between Sweden, Finland, the Baltic states, Poland and Germany', '2026-12-10', ["The world's largest brackish-water basin."]),
 sea('Barents Sea', ['Barents Sea'], 'Arctic Ocean, off northern Norway and Russia', '2026-12-09', ['A shallow shelf sea, about 230 m deep on average; important for fishing and for oil and gas.']),
 sea('Bering Sea', ['Bering Sea'], 'Between Russia and Alaska', '2026-12-10', ['With the Bering Strait it divides Eurasia from the Americas.']),
 sea('Sea of Okhotsk', ['Sea of Okhotsk'], 'Between the Kamchatka Peninsula, the Kuril Islands, Hokkaido and Sakhalin', '2026-11-27'),
 sea('Sea of Japan', ['Sea of Japan'], 'Between Japan, the Korean Peninsula and the Russian Far East', '2026-12-24', ['Japan and the Koreas dispute its name.']),
 sea('Yellow Sea', ['Yellow Sea'], 'Between mainland China and the Korean Peninsula', '2026-12-09'),
 sea('East China Sea', ['East China Sea'], 'Off the coast of East China', '2026-12-23', ['Covers roughly 12.5 lakh km².']),
 sea('South China Sea', ['South China Sea'], 'Between South China, Indochina, the Philippines and Borneo', '2026-12-03', ['Covers around 35 lakh km².']),
 sea('Coral Sea', ['Coral Sea'], 'Off the north-east coast of Australia', '2026-12-21'),
 sea('Tasman Sea', ['Tasman Sea'], 'Between Australia and New Zealand', '2026-07-30', ['Named after the Dutch explorer Abel Tasman, who crossed it in 1642.']),
 sea('Hudson Bay', ['Hudson Bay'], 'North-eastern Canada', '2026-12-21', ['Its surface area is about 12.3 lakh km².']),
 sea('Sargasso Sea', ['Sargasso Sea'], 'In the North Atlantic, enclosed by four currents', '2026-12-23', ['The only named sea with no land boundary. Known for its brown Sargassum seaweed.'])], under=1)
lake = lambda n, names, where, typ, date, facts=(), wiki=None, src='lak', tol=0.05: place(n, shape(src, names, tol), wiki or n, date, {'Where': where, 'Known for': typ}, [(f'Where is {n if n.startswith("Lake") or n in ("Vänern",) else "the " + n if n in ("Caspian Sea", "Aral Sea", "Great Salt Lake") else n}?', 'Where'), (f'Which lake is this: {typ}?', 'name')], facts)
S('w-lakes', 'world', 'World: major lakes', 'geo-world', [
 lake('Caspian Sea', ['Caspian Sea'], 'Between Europe and Asia, east of the Caucasus', 'the largest inland body of water in the world', '2026-12-20', ['About 3.71 lakh km². It has no outlet to the sea.'], src='mar', tol=0.15),
 lake('Lake Superior', ['Lake Superior'], 'USA and Canada', 'the largest freshwater lake in the world by area', '2026-12-10', ['The northernmost, westernmost and highest of the Great Lakes. It drains into Lake Huron.']),
 lake('Lake Huron', ['Lake Huron'], 'USA and Canada', 'the Great Lake joined to Lake Michigan at the same water level', '2026-12-24', ['Shared by Ontario (Canada) and Michigan (USA).']),
 lake('Lake Michigan', ['Lake Michigan'], 'USA', 'the third-largest Great Lake by area, joined to Huron by the Straits of Mackinac', '2026-12-12', ['About 57,757 km².']),
 lake('Lake Erie', ['Lake Erie'], 'USA and Canada', 'the southernmost and shallowest of the Great Lakes', '2026-12-09', ['At most 64 m deep.']),
 lake('Lake Ontario', ['Lake Ontario'], 'USA and Canada', 'the last lake in the Great Lakes chain', '2026-12-08', ['Toronto and Hamilton are on its Canadian shore.']),
 lake('Great Bear Lake', ['Great Bear Lake'], 'Canada', 'the largest lake lying entirely in Canada', '2026-11-25', ['In the Northwest Territories, on the Arctic Circle.']),
 lake('Great Slave Lake', ['Great Slave Lake', 'McLeod Bay'], 'Canada', 'the deepest lake in North America (614 m)', '2026-12-17', ['In the Northwest Territories.']),
 lake('Lake Winnipeg', ['Lake Winnipeg'], 'Canada', 'a large shallow lake in Manitoba', '2026-11-23', ['About 24,514 km², with a mean depth of 12 m.']),
 lake('Great Salt Lake', ['Great Salt Lake'], 'USA', 'the largest saltwater lake in the Western Hemisphere', '2026-12-12', ['In Utah; what is left of the prehistoric Lake Bonneville.'], tol=0.03),
 lake('Lake Nicaragua', ['Lago de Nicaragua'], 'Nicaragua', 'the largest freshwater lake in Central America', '2026-11-24', tol=0.03),
 lake('Lake Titicaca', ['Lago Titicaca'], 'Bolivia and Peru', 'often called the highest navigable lake in the world', '2026-12-18', ['In the Andes at 3,812 m; the largest lake in South America.'], tol=0.03),
 lake('Lake Victoria', ['Lake Victoria'], 'Kenya, Uganda and Tanzania', "Africa's largest lake and the largest tropical lake", '2026-11-27', ['The second-largest freshwater lake in the world by area. The White Nile flows out of it.']),
 lake('Lake Tanganyika', ['Lake Tanganyika'], 'Tanzania, DR Congo, Burundi and Zambia', 'the longest freshwater lake and the second deepest', '2026-12-14', ['Tanzania (46%) and DR Congo (40%) hold most of it.']),
 lake('Lake Malawi', ['Lake Malawi'], 'Malawi, Mozambique and Tanzania', 'the southernmost lake of the East African Rift, also called Nyasa', '2026-12-14', ['Has more fish species than any other lake.']),
 lake('Lake Turkana', ['Lake Turkana'], 'Kenya (the far north is in Ethiopia)', 'the largest permanent desert lake', '2026-11-28', ["Also the world's largest alkaline lake. Asked in UPSC Prelims 2026."]),
 lake('Lake Tana', ['Lake Tana'], 'Ethiopia', 'a source of the Blue Nile', '2026-09-03', tol=0.02),
 lake('Lake Chad', ['Lake Chad'], 'Nigeria, Niger, Chad and Cameroon', 'a freshwater lake with no outlet where four African countries meet', '2026-12-14', tol=0.03),
 lake('Lake Baikal', ['Lake Baikal'], 'Russia', 'the deepest lake in the world (1,642 m)', '2026-12-09', ['A rift lake in southern Siberia, about 31,722 km².']),
 lake('Lake Balkhash', ['Lake Balkhash'], 'Kazakhstan', 'a lake with no outlet, fed mainly by the Ili river', '2026-11-07'),
 lake('Aral Sea', ['South Aral Sea', 'North Aral Sea'], 'Kazakhstan and Uzbekistan', 'a salt lake that began shrinking in the 1950s and had mostly dried up by 2007', '2026-12-18', ['The map shape is one stage of the shrinking lake.']),
 lake('Lake Ladoga', ['Lake Ladoga'], 'Russia', 'the largest lake lying entirely in Europe', '2026-11-15', ['Near Saint Petersburg.']),
 lake('Lake Onega', ['Lake Onega'], 'Russia', 'the second-largest lake in Europe after Ladoga', '2026-08-24', ['Drained by the Svir river.']),
 lake('Vänern', ['Vänern'], 'Sweden', 'the largest lake in the European Union', '2026-12-25', tol=0.03),
 lake('Lake Eyre', ['Lake Eyre North'], 'Australia', "a lake that is usually dry and holds Australia's lowest natural point", '2026-12-07', ['Officially Kati Thanda–Lake Eyre, in South Australia; about 15 m below sea level.'], wiki='Kati Thanda–Lake Eyre', tol=0.03)])
# Currents: paths drawn by hand for the app from the articles' descriptions, so they are only approximate.
cur = lambda n, typ, ocean, path, date, facts=(), wiki=None: place(n, {'kind': 'line', 'rings': [path], 'll': path[len(path)//2]}, wiki or n, date, {'Type': typ, 'Ocean': ocean}, [(f'Is the {n} warm or cold?', 'Type'), (f'In which ocean is the {n}?', 'Ocean')], facts)
WM, CD = 'Warm', 'Cold'
S('w-currents', 'world', 'World: ocean currents', 'geo-ocean', [
 cur('Gulf Stream', WM, 'North Atlantic', [[24, -83], [25, -80], [31, -79], [36, -74], [39, -65], [41, -52]], '2026-12-13', ['Starts in the Gulf of Mexico and runs up the east coast of the USA.']),
 cur('North Atlantic Drift', WM, 'North Atlantic', [[41, -50], [46, -40], [51, -28], [56, -15], [62, -2]], '2026-12-13', ['Carries the Gulf Stream towards north-west Europe.'], wiki='North Atlantic Current'),
 cur('Canary Current', CD, 'North Atlantic', [[42, -13], [34, -12], [27, -16], [20, -19], [15, -20]], '2026-11-01', ['Flows south-west along north-west Africa as far as Senegal.']),
 cur('Labrador Current', CD, 'North Atlantic', [[62, -62], [56, -58], [51, -53], [46, -50], [43, -58]], '2026-09-28', ['Meets the warm Gulf Stream near Newfoundland and Nova Scotia: heavy fog and rich fishing.']),
 cur('Brazil Current', WM, 'South Atlantic', [[-12, -36], [-20, -38], [-27, -46], [-34, -51]], '2026-09-14', ['Flows south along Brazil to the mouth of the Río de la Plata.']),
 cur('Falkland Current', CD, 'South Atlantic', [[-53, -64], [-47, -62], [-41, -58], [-37, -55]], '2026-09-15', ['Flows north along Patagonia and meets the warm Brazil Current.']),
 cur('Benguela Current', CD, 'South Atlantic', [[-34, 17], [-28, 14], [-22, 12], [-16, 10]], '2025-10-15', ['Flows north along south-west Africa, beside the Namib Desert.']),
 cur('Kuroshio Current', WM, 'North Pacific', [[18, 124], [24, 124], [30, 130], [34, 139], [37, 148]], '2026-12-10', ['Also called the Japan Current or Black Current; like the Gulf Stream of the Pacific.']),
 cur('Oyashio Current', CD, 'North Pacific', [[58, 165], [51, 159], [45, 150], [41, 144]], '2025-05-20', ['Also called the Kurile Current. It flows south past the Kuril Islands and meets the Kuroshio off Japan.']),
 cur('Alaska Current', WM, 'North Pacific', [[49, -128], [55, -135], [59, -143], [59, -151]], '2026-11-16'),
 cur('California Current', CD, 'North Pacific', [[48, -127], [41, -126], [34, -122], [26, -115]], '2026-12-12', ['Flows south along the west coast of North America.']),
 cur('Humboldt (Peru) Current', CD, 'South Pacific', [[-42, -76], [-32, -73], [-22, -72], [-12, -79], [-5, -83]], '2025-06-12', ['Flows north along western South America. Upwelling makes it rich in fish.'], wiki='Humboldt Current'),
 cur('East Australian Current', WM, 'South Pacific', [[-16, 147], [-23, 154], [-30, 154], [-36, 152]], '2026-11-25'),
 cur('Agulhas Current', WM, 'Indian Ocean', [[-27, 34], [-31, 31], [-34, 27], [-37, 21]], '2026-12-25', ['Flows south along the east coast of southern Africa.']),
 cur('West Australian Current', CD, 'Indian Ocean', [[-36, 112], [-30, 111], [-24, 109], [-18, 106]], '2026-11-19')],
 'Current paths are hand-drawn from descriptions and are only approximate.', noun='current')
T = lambda n, ll, where, date, facts=(), wiki=None: place(n, pt(ll), wiki or n, date, {'Where': where}, [(f'Where is the {n}?', 'Where')], facts)
S('w-trenches', 'world', 'World: ocean trenches', 'geo-ocean', [
 T('Mariana Trench', [11.35, 142.2], 'Western Pacific, east of the Mariana Islands', '2026-12-09', ['The deepest trench on Earth, about 10,935 m at its deepest.']),
 T('Tonga Trench', [-22, -174], 'South-western Pacific', '2026-11-03', ['The second deepest on Earth and the deepest in the Southern Hemisphere.']),
 T('Kuril–Kamchatka Trench', [47.5, 155.35], 'North-west Pacific, off Kamchatka and the Kuril Islands', '2026-09-16'),
 T('Philippine (Mindanao) Trench', [10.5, 126.7], 'East of the Philippines', '2026-09-30', ['About 1,320 km long.'], 'Philippine Trench'),
 T('Japan Trench', [37.5, 143.9], 'Off north-east Japan', '2026-12-23', ['8,046 m at its deepest; formed as the Pacific plate goes under.']),
 T('Aleutian Trench', [51, -172], 'South of Alaska and the Aleutian Islands', '2026-12-09', ['Runs for about 3,400 km.']),
 T('Peru–Chile (Atacama) Trench', [-23, -71.3], 'Eastern Pacific, off Peru and Chile', '2026-09-25', ['About 5,900 km long and 8,065 m deep.'], 'Peru–Chile Trench'),
 T('Puerto Rico Trench', [19.84, -66.75], 'Between the Atlantic and the Caribbean Sea', '2026-12-24', ['Holds the deepest points in the Atlantic Ocean.']),
 T('Sunda (Java) Trench', [-10.32, 109.97], 'Indian Ocean, near Sumatra and Java', '2026-11-15', ['7,290 m; the deepest point in the Indian Ocean.'], 'Sunda Trench')], 'Points mark one place on each long trench.')
V = lambda n, ll, where, date, facts=(), wiki=None: place(n, pt(ll), wiki or n, date, {'Country': where}, [(f'In which country (or territory) is {n}?', 'Country')], facts)
S('w-volcanoes', 'world', 'World: volcanoes', 'geo-earth', [
 V('Mount Vesuvius', [40.82, 14.43], 'Italy (mainland)', '2026-12-22', ['Near Naples; it destroyed Pompeii in AD 79.']), V('Mount Etna', [37.76, 14.99], 'Italy (Sicily)', '2026-12-22'),
 V('Stromboli', [38.79, 15.21], 'Italy (Aeolian Islands)', '2026-11-24'), V('Mount Fuji', [35.36, 138.73], 'Japan', '2026-12-22', ["Japan's highest mountain, 3,776 m."]),
 V('Krakatoa', [-6.1, 105.42], 'Indonesia (Sunda Strait)', '2026-11-26', ['Famous for its 1883 eruption.']), V('Mount Tambora', [-8.25, 118], 'Indonesia (Sumbawa)', '2026-11-23', ['Its 1815 eruption was the largest in recorded history.']),
 V('Mount Pinatubo', [15.14, 120.35], 'Philippines', '2026-12-16', ['Known for its 1991 eruption.']), V('Barren Island', [12.28, 93.86], 'India (Andaman and Nicobar Islands)', '2026-11-25', ["India's only confirmed active volcano."], 'Barren Island (Andaman Islands)'),
 V('Mauna Loa', [19.48, -155.6], 'USA (Hawaii)', '2026-12-13', ["The Earth's largest active volcano."]), V('Mount St. Helens', [46.19, -122.19], 'USA (Washington state)', '2026-12-26'),
 V('Popocatépetl', [19.02, -98.63], 'Mexico', '2026-12-21'), V('Cotopaxi', [-0.68, -78.44], 'Ecuador', '2026-12-23', ['In the Andes, about 50 km south of Quito.']),
 V('Mount Kilimanjaro', [-3.07, 37.35], 'Tanzania', '2026-12-15', ["Dormant; Africa's highest mountain, 5,895 m."]), V('Mount Erebus', [-77.53, 167.15], 'Antarctica (Ross Island)', '2026-11-19', ["The world's southernmost active volcano."])])
S('w-falls', 'world', 'World: waterfalls and ship canals', 'geo-land', [
 place('Angel Falls', pt([5.97, -62.54]), 'Angel Falls', '2026-12-19', {'Where': 'Venezuela'}, [('Where is Angel Falls?', 'Where')], ['The tallest uninterrupted waterfall, 979 m.']),
 place('Victoria Falls', pt([-17.92, 25.86]), 'Victoria Falls', '2026-12-22', {'Where': 'Zambia and Zimbabwe, on the Zambezi'}, [('Where is Victoria Falls?', 'Where')], ['The HCS 2024 key matches it with South Africa; the falls are on the Zambia–Zimbabwe border.']),
 place('Niagara Falls', pt([43.08, -79.07]), 'Niagara Falls', '2026-12-22', {'Where': 'USA and Canada'}, [('Where is Niagara Falls?', 'Where')], ['A group of three falls; Horseshoe Falls is the largest.']),
 place('Iguazu Falls', pt([-25.69, -54.44]), 'Iguazu Falls', '2026-11-11', {'Where': 'Argentina and Brazil'}, [('Where is Iguazu Falls?', 'Where')], ['The largest waterfall system in the world.']),
 place('Yosemite Falls', pt([37.76, -119.6]), 'Yosemite Falls', '2026-07-22', {'Where': 'California, USA'}, [('Where is Yosemite Falls?', 'Where')], ['739 m in total.']),
 place('Suez Canal', pt([30.7, 32.34]), 'Suez Canal', '2026-12-23', {'Where': 'Egypt', 'Joins': 'the Mediterranean Sea and the Red Sea'}, [('What does the Suez Canal join?', 'Joins')], ['Opened in 1869; at sea level; about 193 km long.']),
 place('Panama Canal', pt([9.12, -79.75]), 'Panama Canal', '2026-12-14', {'Where': 'Panama', 'Joins': 'the Caribbean Sea (Atlantic) and the Pacific Ocean'}, [('What does the Panama Canal join?', 'Joins')], ['82 km long; it uses locks to lift ships to Gatun Lake.']),
 place('Kiel Canal', pt([53.88, 9.13]), 'Kiel Canal', '2026-11-17', {'Where': 'Germany', 'Joins': 'the North Sea and the Baltic Sea'}, [('What does the Kiel Canal join?', 'Joins')], ['98 km long, built 1887 to 1895.'])])
I = lambda n, names, where, date, facts=(), rank='', wiki=None: place(n, shape('reg', names, 0.15, 2), wiki or n, date, {'Belongs to': where, **({'Rank by size': rank} if rank else {})}, [(f'{n} belongs to which country or countries?', 'Belongs to')] + ([(f'Which island is the {rank}?', 'name')] if rank else []), facts)
S('w-islands', 'world', 'World: large islands', 'geo-world', [
 I('Greenland', ['GREENLAND'], 'Denmark (self-governing)', '2026-12-25', rank='largest in the world'), I('New Guinea', ['NEW GUINEA'], 'Indonesia and Papua New Guinea', '2026-12-22', ['About 7.86 lakh km².'], 'second-largest in the world'),
 I('Borneo', ['BORNEO'], 'Indonesia, Malaysia and Brunei', '2026-12-22', ['About 7.48 lakh km².'], 'third-largest in the world'), I('Madagascar', ['MADAGASCAR'], 'Madagascar', '2026-12-25', ['Off the south-east coast of Africa.'], 'fourth-largest in the world'),
 I('Baffin Island', ['BAFFIN ISLAND'], 'Canada', '2026-12-20', rank='fifth-largest in the world'), I('Sumatra', ['SUMATRA'], 'Indonesia', '2026-12-04', ['The Strait of Malacca lies to its north-east.'], 'sixth-largest in the world'),
 I('Honshu', ['HONSHÜ'], 'Japan', '2026-11-30', ["Japan's main island."], 'seventh-largest in the world'), I('Great Britain', ['GREAT BRITAIN'], 'United Kingdom', '2026-12-05', ['The largest European island: England, Scotland and Wales.'], 'ninth-largest in the world'),
 I('Java', ['JAVA'], 'Indonesia', '2026-12-19', ["The world's most populous island."]), I('Iceland', ['ICELAND'], 'Iceland', '2026-12-21', ['Sits on the Mid-Atlantic Ridge.']), I('Tasmania', ['TASMANIA'], 'Australia', '2026-11-29', ['The Bass Strait separates it from the mainland.'])])
g = lambda n, geo, where, typ, date, facts=(), wiki=None: place(n, geo, wiki or n, date, {'Where': where, 'Type': typ}, [(f'The {n}: where?', 'Where')], facts)
r = lambda names, keep=2: shape('reg', names, 0.4, keep)
S('w-grass', 'world', 'World: grasslands', 'geo-world', [
 g('Prairies (Great Plains)', r(['GREAT PLAINS']), 'USA and Canada, east of the Rocky Mountains', 'Temperate grassland', '2026-12-02', ['A major wheat area.'], 'Great Plains'),
 g('Pampas', r(['PAMPAS']), 'Argentina, Uruguay and southern Brazil', 'Temperate grassland', '2026-10-27', ['Fertile lowlands of more than 12 lakh km².']),
 g('Steppe (Kazakh Steppe)', r(['KAZAKH STEPPE']), 'Northern Kazakhstan and nearby Russia', 'Temperate grassland', '2026-06-18', wiki='Kazakh Steppe'),
 g('Pontic steppe', r(['PONTIC STEPPE']), 'North of the Black Sea', 'Temperate grassland', '2026-12-25', wiki='Pontic–Caspian steppe'),
 g('Veld', pt([-27, 28]), 'Southern Africa, mainly South Africa', 'Grassland and low scrub', '2026-11-21', ['The point marks the high plateau of South Africa.']),
 g('Llanos', r(['LLANOS']), 'Colombia and Venezuela', 'Tropical grassland (savanna)', '2026-11-18', ['East of the Andes.']),
 g('Campos (Cerrado)', pt([-14, -50]), 'Central Brazil', 'Tropical savanna', '2026-10-26', ['The point marks its middle.'], 'Cerrado'),
 g('Gran Chaco', r(['GRAN CHACO']), 'Bolivia, Paraguay and Argentina', 'Semi-arid lowland', '2026-11-01')])
S('w-plateaus', 'world', 'World: plateaus and basins', 'geo-world', [
 g('Tibetan Plateau', r(['PLATEAU OF TIBET']), 'North of the Himalayas', 'Plateau', '2026-12-20'), g('Mongolian Plateau', r(['MONGOLIAN PLATEAU']), 'East Asia, east of the Altai Mountains', 'Plateau', '2026-09-24', ['About 32 lakh km².']),
 g('Central Siberian Plateau', r(['CENTRAL SIBERIAN PLATEAU']), 'Siberia, Russia', 'Plateau', '2026-09-25'), g('Colorado Plateau', r(['COLORADO PLATEAU']), 'South-western USA', 'Plateau', '2026-12-02'),
 g('Columbia Plateau', r(['COLUMBIA PLAT.']), 'North-western USA (Washington, Oregon and Idaho)', 'Plateau made of flood basalt', '2026-10-28', ['Formed by lava, like the Deccan Traps.']), g('Altiplano', r(['ALTIPLANO']), 'The Andes in west-central South America', 'High plateau', '2026-11-29', ['The largest high plateau outside Tibet.']),
 g('Brazilian Highlands', r(['BRAZILIAN HIGHLANDS']), 'Eastern, southern and central Brazil', 'Plateau', '2025-10-30'), g('Congo Basin', r(['CONGO BASIN']), 'Central Africa', 'River basin', '2026-12-07', ['Has some of the largest tropical rainforests.']),
 g('Amazon Basin', r(['AMAZON BASIN']), 'South America (Brazil, Peru, Colombia and others)', 'River basin', '2026-12-24', wiki='Amazon basin'), g('Tarim Basin', r(['TARIM BASIN']), 'Xinjiang, north-west China', 'Basin with no outlet', '2026-12-20', ['The Taklimakan Desert lies in it.'])])
il = lambda n, ll, st, typ, date, facts=(), wiki=None: place(n, pt(ll), wiki or n, date, {'State or UT': st, 'Type': typ}, [(f'{n} is in which state or union territory?', 'State or UT'), (f'Which lake is this: {typ}?', 'name')], facts)
S('ind-natlakes', 'india', 'India: natural lakes and lagoons', 'geo-ind2', [
 il('Chilika Lake', [19.72, 85.32], 'Odisha', 'the largest brackish-water lagoon in India', '2026-12-15', ['One of the first two Ramsar sites in India. Known for Irrawaddy dolphins.']),
 il('Pulicat Lake', [13.57, 80.17], 'Andhra Pradesh and Tamil Nadu', "India's second-largest brackish-water lagoon", '2026-11-21', ['Near Sriharikota.']),
 il('Kolleru Lake', [16.65, 81.22], 'Andhra Pradesh', 'a freshwater lake between the Krishna and Godavari deltas', '2026-11-25', ['A Ramsar site.']),
 il('Vembanad Lake', [9.85, 76.35], 'Kerala', 'the longest lake in India', '2026-12-14', ['A Ramsar site.'], 'Vembanad'),
 il('Sambhar Lake', [26.94, 75.08], 'Rajasthan', "India's largest inland salt lake", '2026-11-25', ['A Ramsar site.'], 'Sambhar Salt Lake'),
 il('Loktak Lake', [24.55, 93.78], 'Manipur', 'the largest freshwater lake in Northeast India, with floating phumdis', '2026-12-14', ['Keibul Lamjao National Park is on it. HCS 2026 asked whether it is in Mizoram (it is not).']),
 il('Wular Lake', [34.37, 74.56], 'Jammu and Kashmir', 'a freshwater lake fed by the Jhelum, formed by tectonic activity', '2026-08-21', ['A Ramsar site.']),
 il('Dal Lake', [34.12, 74.87], 'Jammu and Kashmir', 'the urban lake in Srinagar', '2026-12-06'),
 il('Lonar Lake', [19.98, 76.51], 'Maharashtra', 'a salt lake in a crater made by a meteorite', '2026-12-25', ['A Ramsar site.'])], 'Points mark the middle of each lake.')
# ---- Human geography ----
def ind(n, ll, country, known, date, facts=(), wiki=None): return place(n, pt(ll), wiki or n, date, {'Country': country, 'Known for': known}, [(f'{n}: in which country?', 'Country'), (f'Which industrial centre is this: {known}?', 'name')], facts)
S('hum-w-industry', 'world', 'World: industrial centres', 'geo-world', [
 ind('Ruhr', [51.51, 7.47], 'Germany', 'coal and steel in the Rhine area, around Dortmund and Essen', '2026-12-06'),
 ind('Upper Silesia (Katowice)', [50.26, 19.02], 'Poland', 'a coal basin that also has zinc and lead', '2025-02-05', wiki='Upper Silesian Coal Basin'),
 ind('Donbas', [48.0, 37.8], 'Ukraine', 'coal and metals around Donetsk', '2026-12-23', ['As of 27 Dec 2026, Wikipedia says Russia occupies most of it.']),
 ind('West Midlands', [52.5, -1.9], 'United Kingdom', 'Birmingham and the Black Country', '2026-12-01', wiki='West Midlands (county)'),
 ind('Po Valley', [45.47, 9.19], 'Italy', 'the northern plain with Milan and Turin', '2026-12-08'),
 ind('Urals', [56.84, 60.61], 'Russia', 'iron, steel and other metals around Yekaterinburg and Chelyabinsk', '2026-12-16', wiki='Ural Economic Region'),
 ind('Magnitogorsk', [53.38, 59.03], 'Russia', 'a steel city beside a mountain of iron ore', '2026-09-17'),
 ind('Kuznetsk Basin (Kuzbass)', [55.35, 86.09], 'Russia', 'one of the largest coal areas of Siberia', '2026-11-11', wiki='Kuznetsk Basin'),
 ind('Detroit', [42.33, -83.05], 'USA', 'cars: Ford and General Motors', '2026-12-26'),
 ind('Pittsburgh', [40.44, -79.98], 'USA', 'steel, the "Steel City", where two rivers form the Ohio', '2026-12-19'),
 ind('Great Lakes region (Chicago)', [41.88, -87.63], 'USA', 'iron ore, steel and cars along the Great Lakes', '2026-12-04', ['The region also takes in Ontario in Canada. The point marks Chicago.'], 'Great Lakes region'),
 ind('Silicon Valley', [37.4, -122.11], 'USA', 'semiconductors, software and high technology', '2026-12-17'),
 ind('Houston', [29.76, -95.37], 'USA', 'oil, petrochemicals and a large port', '2026-12-10'),
 ind('São Paulo', [-23.55, -46.63], 'Brazil', 'the largest city and industrial centre of South America, including cars', '2026-12-26'),
 ind('Witwatersrand (Johannesburg)', [-26.2, 28.04], 'South Africa', 'gold mining', '2026-08-16', wiki='Witwatersrand'),
 ind('Keihin (Tokyo–Yokohama)', [35.53, 139.7], 'Japan', 'the industrial region of Tokyo, Kawasaki and Yokohama', '2026-06-10', wiki='Keihin region'),
 ind('Hanshin (Osaka–Kobe)', [34.69, 135.5], 'Japan', 'the industrial region of Osaka and Kobe', '2026-12-19', wiki='Hanshin Industrial Region'),
 ind('Chukyo (Nagoya)', [35.18, 136.9], 'Japan', 'the metropolitan area centred on Nagoya', '2026-11-10', wiki='Chūkyō metropolitan area'),
 ind('Ulsan', [35.55, 129.32], 'South Korea', 'Hyundai cars, shipbuilding and oil refining', '2026-12-23'),
 ind('Yangtze Delta (Shanghai)', [31.23, 121.47], 'China', 'manufacturing around Shanghai, Jiangsu and Zhejiang', '2026-12-23', wiki='Yangtze Delta'),
 ind('Pearl River Delta', [22.53, 113.73], 'China', 'manufacturing and electronics around Shenzhen and Guangzhou', '2026-11-25'),
 ind('Northeast China (Manchuria)', [41.8, 123.43], 'China', 'the old heavy-industry base around Shenyang', '2026-10-26', wiki='Northeast China'),
 ind('Hsinchu', [24.78, 121.01], 'Taiwan', 'semiconductors, home of TSMC', '2026-11-27', wiki='Hsinchu Science Park'),
 ind('Pilbara', [-21, 119], 'Australia', 'iron ore mining, shipped from Port Hedland', '2026-12-20')],
 'Points mark the main city or the middle of each region.', theme='human')
steel = lambda n, ll, st, known, date, facts=(), wiki=None: place(n, pt(ll), wiki or n, date, {'State': st, 'Known for': known}, [(f'{n} steel plant is in which state?', 'State'), (f'Which steel plant is this: {known}?', 'name')], facts)
S('hum-ind-steel', 'india', 'India: steel plants', 'geo-ind5', [
 steel('Jamshedpur', [22.79, 86.18], 'Jharkhand', 'Tata Steel, set up in 1907', '2026-12-04', ['Where the Swarnarekha and Kharkai rivers meet.']),
 steel('Bokaro', [23.67, 86.15], 'Jharkhand', 'the fourth public-sector integrated plant, built with Soviet technology', '2026-12-10', wiki='Bokaro Steel Plant'),
 steel('Bhilai', [21.18, 81.39], 'Chhattisgarh', 'railway tracks; set up with Soviet help', '2026-12-22', wiki='Bhilai Steel Plant'),
 steel('Rourkela', [22.22, 84.86], 'Odisha', 'set up in 1959 with West German help', '2026-12-11', wiki='Rourkela Steel Plant'),
 steel('Durgapur', [23.55, 87.25], 'West Bengal', 'a SAIL plant set up with British help', '2026-12-10', wiki='Durgapur Steel Plant'),
 steel('Burnpur (IISCO)', [23.67, 86.93], 'West Bengal', 'the IISCO plant near Asansol', '2026-12-10', wiki='IISCO Steel Plant'),
 steel('Visakhapatnam', [17.63, 83.17], 'Andhra Pradesh', "India's first shore-based integrated plant (RINL)", '2026-12-11', wiki='Rashtriya Ispat Nigam'),
 steel('Salem', [11.64, 78.03], 'Tamil Nadu', 'stainless steel', '2026-12-11', wiki='Salem Steel Plant'),
 steel('Bhadravati (VISL)', [13.84, 75.7], 'Karnataka', 'alloy steel; began as the Mysore Iron Works in 1923', '2026-12-10', wiki='Visvesvaraya Iron and Steel Plant')],
 'Positions are approximate.', theme='human')
def reg8(n, ll, st, centres): return {'name': n, **pt(ll), 'info': {'src': {'label': "The Hindu-medium and English coaching lists of NCERT's eight regions (BYJU'S)", 'url': 'https://byjus.com/ias-questions/what-are-the-major-industrial-regions-of-india', 'checked': '2026-12-27'}, 'rows': [['States', st], ['Runs between', centres]], 'f': {'st': st}, 'ask': [{'q': f'The {n} industrial region lies in which state or states?', 'field': 'st'}], 'facts': [], 'check': 'The list is the one taught from NCERT Class 12 "India: People and Economy".'}}
R8 = [reg8('Mumbai–Pune', [18.8, 73.3], 'Maharashtra', 'Mumbai, Thane and Pune'), reg8('Hugli', [22.6, 88.35], 'West Bengal', 'towns along the Hugli around Kolkata'), reg8('Bengaluru–Tamil Nadu', [12.0, 77.8], 'Karnataka and Tamil Nadu', 'Bengaluru and the towns of Tamil Nadu'),
 reg8('Gujarat', [22.6, 72.9], 'Gujarat', 'Ahmedabad and Vadodara'), reg8('Chota Nagpur', [23.2, 85.9], 'Jharkhand, West Bengal and Odisha', 'the mining and steel towns of the plateau'), reg8('Visakhapatnam–Guntur', [17.0, 81.8], 'Andhra Pradesh', 'Visakhapatnam and Guntur'),
 reg8('Gurugram–Delhi–Meerut', [28.7, 77.3], 'Haryana, Delhi and Uttar Pradesh', 'Gurugram, Delhi and Meerut'), reg8('Kollam–Thiruvananthapuram', [8.7, 76.8], 'Kerala', 'Kollam and Thiruvananthapuram')]
for p in R8: p['info']['src']['label'] = "BYJU'S list of India's eight major industrial regions"
S('hum-ind-industry', 'india', 'India: eight major industrial regions', 'geo-ind5', R8, 'Points mark the middle of each region.', theme='human')
for s in sets:
    s['count'] = len(s['places'])
    for p in s['places']: p['info']['f'] = {k: v for k, v in p['info']['f'].items()}
js = '// World and India map sets added in update 20, built by tools/build_world.py. Shapes: Natural Earth 10m (public domain), simplified.\n// Facts: English Wikipedia; "checked" is the date of the article version read on 27 Dec 2026. Currents are hand-drawn and approximate.\n'
js += 'export const WORLD = ' + json.dumps(sets, ensure_ascii=False, separators=(',', ':')) + ';\n'
open(OUT, 'w').write(js); print({s['id']: s['count'] for s in sets}, len(js)//1024, 'KB')
