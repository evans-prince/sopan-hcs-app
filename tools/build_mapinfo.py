# Builds js/data/mapinfo.js from tools/mapinfo.json (facts read from each feature's English Wikipedia
# article; the date on each entry is the date of the copy that was read). Run: python3 tools/build_mapinfo.py
import json, os
here = os.path.dirname(os.path.abspath(__file__))
d = json.load(open(os.path.join(here, 'mapinfo.json')))
# Which end of a river line is its source, worked out from the source and mouth in the facts
# (for example the Narmada rises in the east at Amarkantak and ends in the west). Used only to place markers.
SRC_END = {'Ganga':'W','Yamuna':'N','Brahmaputra':'W','Indus':'E','Sutlej':'E','Beas':'N','Ravi':'E','Chenab':'E','Jhelum':'N','Chambal':'S','Betwa':'S','Son':'S','Gandak':'N','Ghaghara':'N','Teesta':'N','Godavari':'W','Krishna':'W','Kaveri':'W','Tungabhadra':'W','Bhima':'W','Narmada':'E','Tapi':'E','Mahi':'E','Mahanadi':'W','Brahmani':'W','Pennar':'W','Indravati':'E','Wainganga':'N','Banas':'W'}
for k, e in d.items():
    if k in SRC_END: e['srcEnd'] = SRC_END[k]
ALIAS = {'Yamuna river': 'Yamuna'}
out = ('// Detail cards for map features (update 13), built by tools/build_mapinfo.py.\n'
       '// Facts come from each feature\'s English Wikipedia article (wiki), read from the copy dated "checked".\n'
       '// Lists are shortened to the main items. A missing field means it was not stated or not checked; nothing is guessed.\n'
       'export const INFO = ' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ';\n'
       'export const ALIAS = ' + json.dumps(ALIAS) + ';\n')
open(os.path.join(here, '..', 'js', 'data', 'mapinfo.js'), 'w').write(out)
print(len(d), 'entries,', len(out) // 1024, 'KB')
