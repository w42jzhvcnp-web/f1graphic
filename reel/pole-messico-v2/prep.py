# uso: python3 prep.py CARTELLA_TEL CARTELLA_VO CARTELLA_OUT
import json,sys,pathlib,re,numpy as np
tel,vo,out=map(pathlib.Path,sys.argv[1:4])
T={k:{a:np.array(v,float) for a,v in json.load(open(tel/f'{k}.json'))['tel'].items() if a in('time','speed','gear','throttle','brake','rpm','distance','x','y')} for k in 'HR'}
C=json.load(open(tel/'corners.json'))
# linea del circuito in metri, chiusa, passo 2 m, lisciata
P=np.c_[C['TrackX'],C['TrackY']]/10.; P=P[np.r_[True,np.hypot(*np.diff(P,axis=0).T)>.05]]
s=np.r_[0,np.cumsum(np.hypot(*np.diff(np.r_[P,P[:1]],axis=0).T))]; L=s[-1]; n=round(L/2); g=np.arange(n)*L/n
Q=np.c_[[np.interp(g,s,np.r_[P[:,i],P[0,i]]) for i in(0,1)]].T
k=np.exp(-.5*(np.arange(-12,13)/3.2)**2);k/=k.sum()
Q=np.c_[[np.convolve(np.r_[Q[-12:,i],Q[:,i],Q[:12,i]],k,'valid') for i in(0,1)]].T
def proj(t):
    o=[];j=0
    for m,(x,y) in enumerate(zip(t['x']/10,t['y']/10)):
        i=(np.arange(j-10,j+70))%n if m else np.arange(-60,60)%n
        d=np.hypot(Q[i,0]-x,Q[i,1]-y);q=int(np.argmin(d));j=(j-10+q) if m else q-60;o.append(j*L/n)
    o=np.array(o);e=o-t['distance']*L/t['distance'][-1]   # scarto GPS lisciato sulla distanza integrata
    w=np.array([np.average(e,weights=np.exp(-.5*((t['time']-a)/1.5)**2)) for a in t['time']]); return t['distance']*L/t['distance'][-1]+w
for t in T.values(): t['s']=np.maximum.accumulate(proj(t))
def off(d,tt):
    j=json.load(open(tel/f'{d}.json'));i=j['time'].index(tt);return {k:j[k][i] for k in('time','s1','s2','s3','vi1','vi2','vfl','vst')}
near=lambda x,y:int(np.argmin(np.hypot(Q[:,0]-x/10,Q[:,1]-y/10)))
NUM={'nove':'9','trecentocinquanta':'350','duecento':'200','venticinque':'25','ventidue':'22','tre':'3','sei':'6','sessantacinque':'65'}
lines=[]
for i in range(9):
    v=json.load(open(vo/f'{i}.json'));w=[];cur=''
    for c,a,b in [*zip(v['c'],v['s'],v['e']),(' ',0,0)]:
        if c==' ':
            if cur:
                m=re.match(r"(\w+)(.*)",cur);w.append([(NUM.get(m[1].lower(),m[1])+m[2]) if m else cur,s0,e0])
            cur='';continue
        if not cur:s0=a
        cur+=c;e0=b
    lines.append({'dur':v['e'][-1],'w':w})
# staccata: tempo per perdere 200 km/h da dove inizia la frenata
ST=None;h=T['H']
for k,t in T.items():
    a=np.where((t['speed']>=342)&(t['time']<11.3))[0][-1];w=t['time']>=t['time'][a]
    x=np.interp(-(t['speed'][a]-200),-t['speed'][w][t['time'][w]<14],t['time'][w][t['time'][w]<14]);print('staccata',k,t['speed'][a],x-t['time'][a]);assert 1.7<x-t['time'][a]<2.3
    if k=='H':ST=float(t['time'][a])
r=lambda x,d=3:[round(float(q),d) for q in x]
json.dump({'L':L,'P':[r(p,2) for p in Q],'ham':off('HAM',76.514),'rus':off('RUS',76.523),'staccata':ST,
 'tel':{k:{c:r(t[c]) for c in('time','s','speed','gear','throttle','brake','rpm')} for k,t in T.items()},
 'curve':[[N,near(x,y)] for N,x,y in zip(C['CornerNumber'],C['X'],C['Y'])],
 'sm':[[near(a,b),near(c,d)] for a,b,c,d in zip(C['StraightModeStartX'],C['StraightModeStartY'],C['StraightModeEndX'],C['StraightModeEndY'])],'vo':lines},open(out/'dati.json','w'))
print('L',L,'sm',[[near(a,b)*2,near(c,d)*2] for a,b,c,d in zip(C['StraightModeStartX'],C['StraightModeStartY'],C['StraightModeEndX'],C['StraightModeEndY'])],'s ham',h['s'][0],h['s'][-1],[ (N,near(x,y)*2,round(float(np.interp(near(x,y)*2,h['s'],h['time'])),1)) for N,x,y in zip(C['CornerNumber'],C['X'],C['Y'])])
src=(pathlib.Path(__file__).parents[2]/'src/auto.js').read_text()
m=src[src.index('  /* ---------- materiali'):src.index('  // Quote: passo')]
m=m.replace("g.fillText('1', 250, 140)","g.fillText(num, 250, 140)").replace("italic 900 210px","900 200px")
m=m.replace("0.17, 0.17, 0.035, 32), metal)","0.17, 0.17, 0.035, 32), discM)").replace("  const rubber =","  const discM = metal.clone();\n  const rubber =");assert 'discM);' in m
(out/'auto.js').write_text("import * as THREE from 'three';\nconst V=(x,y,z)=>new THREE.Vector3(x,y,z);\nexport function auto(scene,hex,trim,num){\n"+m+"\n setColor(hex,trim);\n return {car,wheels,rain,flapF,flapR,discM};\n}\n")
