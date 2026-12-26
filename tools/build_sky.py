import pygplates as pg, json, math
D='/home/claude/pygplates-tutorials/data/Muller_etal_2019_PlateMotionModel_v2.0_Tectonics/'
rot=pg.RotationModel([D+'Global_250-0Ma_Rotations_2019_v2.rot',D+'Global_410-250Ma_Rotations_2019_v2.rot'])
fs=pg.FeatureCollection(D+'StaticGeometries/Coastlines/Global_coastlines_2019_v1_low_res.shp')
from collections import defaultdict
P=defaultdict(list); n=0; info={}
def area(ll):
    s=0
    for (a,b),(c,d) in zip(ll,ll[1:]+ll[:1]):
        dl=((d-b+180)%360)-180; s+=math.radians(dl)*(2+math.sin(math.radians(a))+math.sin(math.radians(c)))/2
    return abs(s)*6371**2
def dp(pts,tol):
    if len(pts)<3: return pts
    def xyz(p):
        a,b=map(math.radians,p); return (math.cos(a)*math.cos(b),math.cos(a)*math.sin(b),math.sin(a))
    X=[xyz(p) for p in pts]; keep=[False]*len(pts); keep[0]=keep[-1]=True; st=[(0,len(pts)-1)]
    while st:
        i,j=st.pop(); a,b=X[i],X[j]; ab=[b[k]-a[k] for k in range(3)]; L=sum(v*v for v in ab); m=-1;mi=-1
        for k in range(i+1,j):
            ap=[X[k][q]-a[q] for q in range(3)]; t=0 if L<1e-12 else max(0,min(1,sum(ap[q]*ab[q] for q in range(3))/L))
            d=math.sqrt(sum((ap[q]-t*ab[q])**2 for q in range(3)))
            if d>m: m,mi=d,k
        if m>tol: keep[mi]=True; st+= [(i,mi),(mi,j)]
    return [p for p,k in zip(pts,keep) if k]
for f in fs:
    b,e=f.get_valid_time()
    for g in f.get_geometries():
        ll=[(a,c) for a,c in g.to_lat_lon_list()]; ar=area(ll)
        if ar<25000: continue
        h=len(ll)//2; q=dp(ll[:h+1],0.008)[:-1]+dp(ll[h:]+ll[:1],0.008)[:-1]
        if len(q)<4: continue
        P[f.get_reconstruction_plate_id()].append((b,[x for a,c in q for x in (round(c,1),round(a,1))])); n+=len(q)
        info[f.get_reconstruction_plate_id()]=info.get(f.get_reconstruction_plate_id(),0)+ar
print(len(P),sum(map(len,P.values())),n)
T=list(range(0,411,10)); out=[]
for pid,polys in P.items():
    qs=[];last=None
    for t in T:
        r=rot.get_rotation(float(t),pid,anchor_plate_id=0)
        la,lo,an=r.get_lat_lon_euler_pole_and_angle_degrees() if not r.represents_identity_rotation() else (90,0,0)
        s=math.sin(math.radians(an)/2);a,b=math.radians(la),math.radians(lo)
        q=[math.cos(math.radians(an)/2),s*math.cos(a)*math.cos(b),s*math.cos(a)*math.sin(b),s*math.sin(a)]
        if last and sum(x*y for x,y in zip(q,last))<0:q=[-x for x in q]
        last=q; qs+= [round(x,3) for x in q]
    for b in sorted(set(min(p[0],999) for p in polys)): out.append({'p':pid,'b':int(b) if b<900 else 999,'q':qs,'r':[p[1] for p in polys if min(p[0],999)==b]})
s=json.dumps(out,separators=(',',':')); print(len(s)); open('/home/claude/b/plates.json','w').write(s)
print(sorted(info.items(),key=lambda x:-x[1])[:20], sorted({o['b'] for o in out}))

# ---- second step: sky.js and plates.js ----
import json
S='/home/claude/sky/'
st=json.load(open(S+'stars.6.json'))['features']; nm=json.load(open(S+'starnames.json'))
lines={f['id']:f['geometry']['coordinates'] for f in json.load(open(S+'constellations.lines.json'))['features']}
stars=[]; names={}
for f in st:
    p=f['properties']; 
    if p['mag']>5.0: continue
    ra,de=f['geometry']['coordinates']; n=nm.get(str(f['id']),{})
    stars.append((p['mag'],round(ra%360,2),round(de,2),round(float(p['bv'] or 0),1),n.get('name','')))
stars.sort()
flat=[x for s in stars for x in (s[1],s[2],round(s[0],1),s[3])]
named=[[s[4],i] for i,s in enumerate(stars) if s[4] and s[0]<2.6]
print(len(stars),len(named),[n[0] for n in named])
con=[]
for f in json.load(open(S+'constellations.json'))['features']:
    i=f['id']; p=f['properties']
    if i not in lines or any(c[0]==i for c in con): continue
    con.append([i,p['name'],p.get('en',''),[round(f['geometry']['coordinates'][0]%360,1),round(f['geometry']['coordinates'][1],1)],[[round(v,1) if k else round(v%360,1) for pt in l for k,v in enumerate(pt)] for l in lines[i]]])
print(len(con))
P=json.load(open('plates.json')); T=list(range(0,201,10))+list(range(220,401,20)); 
out=[]
for o in P:
    q=[int(round(o['q'][(t//10)*4+k]*1000)) for t in T for k in range(4)]
    out.append([o['p'],o['b'],q,o['r']])
# merge same rotation+birth
m={}
for p,b,q,r in out:
    m.setdefault((b,tuple(q)),[p,b,q,[]])[3].extend(r)
out=list(m.values())
hdr='''// Built by tools/build_sky.py. Do not edit by hand.
'''
a=hdr+'''// Star positions, names and constellation lines: d3-celestial by Olaf Frohn, BSD 3-Clause licence, (c) 2015 Olaf Frohn.
// STARS is a flat list: right ascension, declination (degrees), magnitude, colour index.
export const STARS = '''+json.dumps(flat,separators=(',',':'))+''';
export const STAR_NAMES = '''+json.dumps(named,ensure_ascii=False,separators=(',',':'))+''';
// [id, Latin name, English name, [ra, dec] of label, lines]
export const CONST = '''+json.dumps(con,ensure_ascii=False,separators=(',',':'))+';\n'
open('/home/claude/app/js/data/sky.js','w').write(a)
b=hdr+'''// Coastlines and plate rotations: Mueller et al. (2019) plate model, EarthByte Group, from GPlates/pygplates-tutorials, CC BY 3.0. Simplified.
// PLATES: [plate id, oldest age shown (999 = always), rotation quaternions x1000 at each PLATE_T, rings of lon,lat]
export const PLATE_T = '''+json.dumps(T)+''';
export const PLATES = '''+json.dumps(out,separators=(',',':'))+';\n'
open('/home/claude/app/js/data/plates.js','w').write(b); print(len(a),len(b),len(out))
