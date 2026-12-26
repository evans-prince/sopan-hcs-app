import json, re
o=json.load(open('/tmp/pyq/p22b.json'))
def infer(q):
    s='   '.join(q['opt']); d=dict(q['o'] or {})
    if len(d)==3:
        miss=[k for k in 'ABCD' if k not in d][0]
        # a bare "(" or "( " chunk left inside a neighbour's text is the lost label
        for k,v in list(d.items()):
            m=re.search(r'\s\(\s+(?=\S)', ' '+v)
            if m and m.start()>0:
                d[k]=v[:m.start()-1].strip(); d[miss]=v[m.end()-1:].strip(); break
    return d
res={'four_after_fix':0,'near':0,'clean':0}
near=[]
for q in o:
    d=infer(q)
    if sorted(d)!=['A','B','C','D'] or not all(d.values()): continue
    res['four_after_fix']+=1
    refs=set(re.findall(r'\b([1-4])\b',' '.join(d.values())))
    numbered = not refs or all(re.search(r'(^|\s)'+n+r'[\.\)]?\s', ' '+q['stem']) for n in refs)
    if q['r']>=0.85 and numbered: res['near']+=1; near.append((q,d))
    if q['r']>=0.92 and numbered and not re.search(r'[{}\[\]|]|\b[A-Z]{2,}[a-z]', q['stem']+' '.join(d.values())): res['clean']+=1
print(res)
for q,d in near: print('-',q['page'],q['r'],q['stem'][:150],'|',d)
