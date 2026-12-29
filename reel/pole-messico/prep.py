# Prepara dati.json (telemetria + tempi) e ricava il modulo auto da src/auto.js
# uso: python3 prep.py CARTELLA_TEL CARTELLA_VO CARTELLA_OUT
import json,sys,pathlib,re
tel,vo,out=map(pathlib.Path,sys.argv[1:4])
H,R=[json.load(open(tel/f'{k}.json'))['tel'] for k in 'HR']
def off(d,t):
    j=json.load(open(tel/f'{d}.json')); i=j['time'].index(t)
    return {k:j[k][i] for k in('time','s1','s2','s3','vi1','vi2','vfl','vst')}
def tr(t):
    L=t['distance'][-1]; return [[round(d/L,5),v] for d,v in zip(t['distance'],t['speed'])]
V=[json.load(open(vo/f'{i}.json')) for i in range(9)]
NUM={'nove':'9','venticinque':'25','ventidue':'22','tre':'3','sei':'6','sessantacinque':'65'}
lines=[]
for v in V:
    w=[];cur='';s=0
    for c,a,b in zip(v['c'],v['s'],v['e']):
        if c==' ':
            if cur:w.append([cur,s,e])
            cur='';continue
        if not cur:s=a
        cur+=c;e=b
    if cur:w.append([cur,s,e])
    for x in w:
        m=re.match(r"(\w+)(.*)",x[0])
        if m and m[1].lower() in NUM:x[0]=NUM[m[1].lower()]+m[2]
    lines.append({'dur':v['e'][-1],'w':w})
json.dump({'ham':off('HAM',76.514),'rus':off('RUS',76.523),'trH':tr(H),'trR':tr(R),'vo':lines},open(out/'dati.json','w'))
src=(pathlib.Path(__file__).parents[2]/'src/auto.js').read_text()
mat=src[src.index('  /* ---------- materiali'):src.index('  // Quote: passo')]
mat=mat.replace("g.fillText('1', 250, 140)","g.fillText(num, 250, 140)").replace("italic 900 210px","900 200px")
pista=src[src.index('  /* ---------- pista di notte'):src.index('  /* ---------- inquadrature')]
pista=re.sub(r"  const blob = .*?scene\.add\(blob\);\n","",pista,flags=re.S)
pista=pista.replace("'A O B?'","'9 MILLESIMI'").replace("'TU COSA FAI?'","'MESSICO 2026'").replace("'BOX, BOX!'","'POLE'")
tex=mat[mat.index('  const tex ='):mat.index('  const paint =')]
(out/'mondo.js').write_text("import * as THREE from 'three';\nconst V=(x,y,z)=>new THREE.Vector3(x,y,z);\n"
"export function auto(scene,hex,trim,num){\n"+mat+"\n setColor(hex,trim);\n return {car,wheels,rain};\n}\n"
"export function pista(scene,camera,carbon){\n"+tex+pista+"\n return {tex,avanza(off){roadT.offset.y=-(off/6)%1;kerbT.offset.y=-(off/3)%1;for(const [t,s] of wallMs)t.offset.x=(s*off/30)%1;for(const [t,s] of crowdMs)t.offset.x=(s*off/25.7)%1;placeLamps(off);}};\n}\n")
