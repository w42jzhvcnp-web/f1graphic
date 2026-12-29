# voce + musica + motore (dai giri reali di Hamilton), tutto sintetizzato. uso: python3 audio.py LAVORO CARTELLA_VO
import json,sys,subprocess,numpy as np,wave
w,vo=sys.argv[1:3];J=json.load(open(w+'/tempi.json'));D=json.load(open(w+'/dati.json'));SR=44100;T=J['T'];N=int(J['fine']*SR);r=np.random.default_rng(3)
v=np.zeros(N);m=np.zeros(N);fx=np.zeros(N);tt=np.arange(N)/SR
def put(a,s,t,g=1):
    i=int(t*SR);j=max(0,-i);i=max(0,i);n=min(len(s)-j,N-i)
    if n>0:a[i:i+n]+=s[j:j+n]*g
def lp(x,k): return np.convolve(x,np.ones(k)/k,'same')
for i,t in enumerate(J['VO']):
    p=subprocess.run(['ffmpeg','-v','error','-i',f'{vo}/{i}.mp3','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout; put(v,np.frombuffer(p,np.float32),t)
# motore V6: tre scoppi a giro
h=D['tel']['H'];rpm=np.zeros(N);am=np.zeros(N)
for s,t0 in J['rip'].items():
    s=int(s);k=(tt>=T[s])&(tt<T[s+1]);lt=t0+tt[k]-T[s];rpm[k]=np.interp(lt,h['time'],h['rpm']);am[k]=.45+.55*np.interp(lt,h['time'],h['throttle'])/100
for s,(a,b) in {0:(12300,3500),6:(12000,2500)}.items():
    k=(tt>=T[s])&(tt<T[s]+1.3);u=(tt[k]-T[s])/1.3;rpm[k]=a+(b-a)*u**.7;am[k]=1-u
for s in(7,8):
    k=(tt>=T[s])&(tt<T[s+1]);rpm[k]=11300+900*np.sin((tt[k]-T[s])*2);am[k]=.4
ph=2*np.pi*np.cumsum(rpm/60*3)/SR;e=sum(g*np.sin(ph*q+f) for q,g,f in((.5,.5,0),(1,1,.4),(1.5,.35,1),(2,.55,2),(3,.3,.3),(4,.18,1)));e=np.tanh(e*1.6)+.12*lp(r.normal(size=N),4);e=lp(e,7)*lp(am,900)
b=60/150/4;n16=int(J['fine']/b)
def env(d,k): x=np.arange(int(d*SR))/SR;return x,np.exp(-x*k)
x,q=env(.32,11);KICK=np.sin(2*np.pi*(46*x+6*(1-np.exp(-x*35))))*q
x,q=env(.2,20);z=r.normal(size=len(x));SN=(z-lp(z,12))*q*.8+np.sin(2*np.pi*190*x)*q*.6
x,q=env(.05,80);z=r.normal(size=len(x));HAT=(z-lp(z,5))*q
def bass(f):
    x,q=env(b*1.9,6);return np.tanh(2.2*sum(np.sin(2*np.pi*f*k*x)/k for k in range(1,7)))*q*np.minimum(1,x*200)
def stab(fs):
    x,q=env(.5,7);return sum(np.sin(2*np.pi*f*k*x)/k for f in fs for k in(1,2,3))*q
NOTE=[55,55,65.41,49];COLPI=set()
for i in range(n16):
    t=i*b;p=i%16;f=NOTE[i//16%4];calma=t<.7 or T[6]+.9<t<T[6]+2.4 or t>J['fine']-1.2
    if calma: continue
    if p in(0,6,10):put(m,KICK,t,.75)
    if p in(4,12):put(m,SN,t,.32)
    if i%2==0 or p in(13,15):put(m,HAT,t,.09 if i%4 else .05)
    if p in(0,3,6,8,11,14):put(m,bass(f*(2 if p==14 else 1)),t,.12)
    if p==0 and i//16%2==0:put(m,stab([f*4,f*4.757,f*6]),t,.07)
n=int(.6*SR);z=r.normal(size=n);WH=(lp(z,4)-lp(z,50))*np.sin(np.pi*np.linspace(0,1,n)**1.6)**2
x,q=env(1.2,4);HIT=np.sin(2*np.pi*(36*x+5*(1-np.exp(-x*20))))*q+(lp(r.normal(size=len(x)),8))*np.exp(-x*18)
for s in J['WIPE']:put(fx,WH,T[s]-.35,.7)
for t in J['TAGLI']:put(fx,WH[::2],t-.2,.3)
for t in J['EV']:put(fx,HIT,t,.5)
duck=1-.55*np.minimum(1,lp(np.abs(v),int(.12*SR))/.03);f=np.ones(N);k=int(.7*SR);f[-k:]=np.linspace(1,0,k)
o=(v/np.abs(v).max()*.85+(m*.5+e*.16)*duck+fx*.6)*f;o=np.tanh(o*1.1);o/=np.abs(o).max()/.95
a=wave.open(w+'/audio.wav','wb');a.setparams((1,2,SR,0,'NONE',''));a.writeframes((o*32767).astype('<i2').tobytes());a.close()
