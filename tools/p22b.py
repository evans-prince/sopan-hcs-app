import re, json, subprocess, sys
F='/mnt/user-data/uploads/f11928a1-HCS-Prelims-2022-GS1.pdf'
# vocabulary from the app's own English text
voc=set(re.findall(r'[a-z]{2,}', open('/mnt/project-files/hcs-app/js/data/mains.js').read().lower()))
voc|=set(re.findall(r'[a-z]{2,}', open('/mnt/project-files/hcs-app/js/data/syllabus.js').read().lower()))
voc|=set('a i'.split())
def collapse(s):  # "E v a p o r a t i o n" -> "Evaporation"
    return re.sub(r'\b(?:[A-Za-z] ){3,}[A-Za-z]\b', lambda m: m.group(0).replace(' ', ''), s)
LAB=re.compile(r'(?:\(\s*([ABCDabcd])\s*[\)X}\]]?|(?<![A-Za-z])([ABCD])\s*\)|\(\s*([ABCD])(?=[A-Z0-9]))')
pages=[]
for p in range(1,18):
    t=subprocess.run(['pdftotext','-f',str(p),'-l',str(p),'-layout',F,'-'],capture_output=True,text=True).stdout
    pages.append(t)
qs=[]; cur=None
def newq(p):
    global cur; cur={'page':p,'stem':[],'opt':[]}; qs.append(cur)
for pi,t in enumerate(pages,1):
    for line in t.split('\n'):
        if re.search(r'ENGLISH VERSION|Page \d|P\.T\.O|OR22|Previous Year Paper|Civil Services|Prelims 24 July|Paper-I \(English\)|^\s*Haryana\s*$',line) or not line.strip(): continue
        line=collapse(line)
        labs=list(LAB.finditer(line))
        is_opt = len(labs)>=2 or (len(labs)==1 and labs[0].start() < 14 and len(line.strip())<90)
        if is_opt:
            if cur is None: newq(pi)
            cur['opt'].append(line)
        else:
            if cur is None or cur['opt']: newq(pi)
            cur['stem'].append(line.strip())
def opts_of(lines):
    s='   '.join(lines); found={}
    ms=list(LAB.finditer(s))
    for i,m in enumerate(ms):
        k=(m.group(1) or m.group(2) or m.group(3)).upper(); end=ms[i+1].start() if i+1<len(ms) else len(s)
        v=re.sub(r'\s+',' ',s[m.end():end]).strip(' ,;')
        if k in found: return None
        found[k]=v
    return found
def realword_ratio(s):
    w=re.findall(r'[A-Za-z]{2,}',s); 
    return (sum(1 for x in w if x.lower() in voc)/len(w)) if w else 0
out=[]
for q in qs:
    stem=re.sub(r'\s+',' ',' '.join(q['stem'])).strip(); stem=re.sub(r'^\d{1,3}\s+','',stem)
    o=opts_of(q['opt'])
    r=realword_ratio(stem)
    ok = o is not None and sorted(o)==['A','B','C','D'] and all(len(v)>0 for v in o.values()) and len(stem)>=25 and r>=0.9
    q.update(stem=stem,o=o,r=round(r,2),ok=ok)
    out.append(q)
good=[q for q in out if q['ok']]
print('segments',len(out),'| clean',len(good))
print('ratio buckets', sum(q['r']>=.9 for q in out), sum(.8<=q['r']<.9 for q in out), sum(q['r']<.8 for q in out), '| 4 options found', sum(1 for q in out if q['o'] and sorted(q['o'])==['A','B','C','D']))
json.dump(out,open('/tmp/pyq/p22b.json','w'))
for q in good[:5]: print('-',q['page'],q['stem'][:200],'|',q['o'])
