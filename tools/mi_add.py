# Adds checked facts to tools/mapinfo.json. Usage: python3 mi_add.py < entries.json  (a JSON object name -> entry)
import json, sys, os
p = os.path.join(os.path.dirname(__file__), 'mapinfo.json')
d = json.load(open(p)) if os.path.exists(p) else {}
d.update(json.load(sys.stdin))
json.dump(d, open(p, 'w'), ensure_ascii=False, indent=0)
print(len(d), 'entries')
