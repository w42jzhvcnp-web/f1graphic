# voce + base sintetizzata da codice (nessun brano di terzi). uso: python3 audio.py LAVORO CARTELLA_VO
import json,sys,subprocess,numpy as np,wave
w,vo=sys.argv[1:3];J=json.load(open(w+'/tempi.json'));SR=44100;N=int((J['fine'])*SR);r=np.random.default_rng(3)
v=np.zeros(N);m=np.zeros(N)
def put(a,s,t,g=1):
    i=int(t*SR);n=min(len(s),N-i)
    if n>0:a[i:i+n]+=s[:n]*g
for i,t in enumerate(J['VO']):
    p=subprocess.run(['ffmpeg','-v','error','-i',f'{vo}/{i}.mp3','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout
    put(v,np.frombuffer(p,np.float32),t)
def smooth(x,k): return np.convolve(x,np.ones(k)/k,'same')
def kick():
    t=np.arange(int(.3*SR))/SR; return np.sin(2*np.pi*(45*t+30*(1-np.exp(-t*30))/10))*np.exp(-t*13)
def hat():
    t=np.arange(int(.05*SR))/SR; n=r.normal(size=len(t)); return (n-smooth(n,6))*np.exp(-t*90)
def bass(f,d):
    t=np.arange(int(d*SR))/SR; return sum(np.sin(2*np.pi*f*k*t)/k**1.6 for k in(1,2,3,4))*np.minimum(1,t*80)*np.exp(-t*5)
def whoosh():
    n=int(.7*SR);x=r.normal(size=n);e=np.sin(np.pi*np.linspace(0,1,n)**1.4)**2;return (smooth(x,5)-smooth(x,60))*e
def hit():
    t=np.arange(int(1.1*SR))/SR;return np.sin(2*np.pi*(38*t+4*(1-np.exp(-t*18))))*np.exp(-t*4)
b=60/124/2;k=0;R=[55,55,65.4,49]
while k*b<J['fine']-1:
    t=k*b
    if k%4==0:put(m,kick(),t,.5)
    if k%2:put(m,hat(),t,.06)
    put(m,bass(R[k//16%4]*(2 if k%8==6 else 1),b*.95),t,.11);k+=1
T=J['T']
for s in J['WIPE']:put(m,whoosh(),T[s]-.35,.5)
for t in(.3,T[2]+2,T[3]+2,T[4]+2,T[6]+1.1,T[7]+.3,T[8]):put(m,hit(),t,.45)
env=smooth(np.abs(v),int(.15*SR));m*=1-.5*np.minimum(1,env/.03)
f=np.ones(N);n=int(.8*SR);f[-n:]=np.linspace(1,0,n);x=(v*1.0/np.abs(v).max()*.8+m*.55)*f;x/=max(1,np.abs(x).max()/.95)
o=wave.open(w+'/audio.wav','wb');o.setparams((1,2,SR,0,'NONE',''));o.writeframes((x*32767).astype('<i2').tobytes());o.close()
