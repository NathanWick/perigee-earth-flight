import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io.wavfile import write
S=48000
rng=np.random.default_rng(145)
pi=np.pi*2
mat=np.zeros((53*S,2))
rev=mat.copy()
def time(d):return np.arange(0,int(S*d))/S
def out(sec,y,v=1,p=0,r=.14):
 i=round(sec*S)
 if i<0:y=y[-i:];i=0
 y=y[:len(mat)-i]*v
 j=slice(i,i+len(y))
 for c in [0,1]:
  mat[j,c]+=y*np.sqrt((1+(-1 if c==0 else 1)*p))
  rev[j,c]+=y*r*np.sqrt((1-(-1 if c==0 else 1)*p))
def env(t,a=.018,d=.1):return np.minimum(1,t/a)*np.minimum(1,(t[-1]-t)/d)
def noise(t,lo,hi):
 y=sosfilt(butter(2,(lo,hi),btype='bandpass',fs=S,output='sos'),rng.normal(size=len(t)))
 return y/np.std(y)
def hz(n):return 440*2**((n-69)/12)
def tone(sec,n,d,v,p=0,kind='pluck'):
 t=time(d);x=pi*t*hz(n)
 if kind=='pluck':
  y=(np.sin(x)+.47*np.sin(2.003*x)*np.exp(-t*5)+.31*np.sin(3*x+.15)*np.exp(-t*10)+.15*np.sin(4.083*x)*np.exp(-t*20))*env(t,.004,.135)*np.exp(-t*3.9)
  out(sec,y,v,p,.35);out(sec+.375,y,v*.23,-p,.15);out(sec+.75,y,v*.09,p)
 if kind=='pad':
  for sign in [-1,1]:
   a=x*(1+sign*.00184)+.12*np.sin(t*12+sign*2)
   y=(np.sin(a)+.21*np.sin(2*a)+.14*np.sin(3*a)+.07*np.sin(4*a))*env(t,.47,.55)**1.3
   out(sec,y,v,p+sign*.41,.38)
 if kind=='low':
  out(sec,(np.sin(x)+.42*np.sin(2*x)+.21*np.sin(3*x))*env(t,.014,.112)*(.57+.43*np.exp(-t*5)),v,0,.04)
 if kind=='brass':
  x+=.26*np.sin(t*27)*np.minimum(1,t*1.6)
  y=sum(np.sin(x*i)*(.69**(i-1)) for i in range(1,8))
  out(sec,np.tanh(y*1.3)*env(t,.14,.27),v,p,.33)
def kick(sec,v=1):
 t=time(.62)
 y=np.sin(pi*(46*t+1.76*(1-np.exp(-56*t))))*np.exp(-7*t)
 y+=.14*noise(t,300,7400)*np.exp(-110*t)
 out(sec,y*env(t,.001,.08),.41*v,0,.075)
def drum(sec,v=1):
 t=time(.72);y=(noise(t,360,5000)*.22+noise(t,120,1650)*.28)*np.exp(-12*t)
 y+=.42*np.sin(pi*(177*t+.72*(1-np.exp(-52*t))))*np.exp(-15*t)
 out(sec,y*env(t,.001,.16),v*.29,0,.5)
def hat(sec,v=1):
 t=time(.15);out(sec,noise(t,5500,14700)*np.exp(-45*t)*env(t,.001,.04),v*.045,rng.uniform(-.42,.42))
def crash(sec,v=1):
 t=time(2);out(sec,noise(t,4600,12300)*np.exp(-2.3*t)*env(t,.009,.2),v*.05,.1,.44)
def rise(end,d=1,v=1):
 t=time(d+.4)
 out(end-d,noise(t,240,6600)*np.exp(-abs(t-d)*4/d)*env(t,.12,.21),v*.062,-.22,.5)
 out(end-d,noise(t,70,400)*np.exp(-abs(t-d)*8/d)*env(t,.1,.23),v*.09,.24,.25)
def hit(sec,v=1):
 t=time(3.6)
 y=.69*np.sin(pi*(36*t+4*(1-np.exp(-18*t))))*np.exp(-2.5*t)+.57*noise(t,43,148)*np.exp(-1.5*t)
 y+=noise(t,100,2450)*.38*np.exp(-5*t)+noise(t,2500,9200)*.21*np.exp(-12*t)
 out(sec,y*env(t,.002,.24),.43*v,0,.48)
chords={'D':[38,57,62,64,66,69],'G':[31,55,59,62,69,71],'B':[35,54,57,62,66,73],'A':[33,57,61,64,69,71],'E':[40,55,59,64,66,71]}
seq="DGBADGEBGDBAGDBAGABBGADGD"
for i,key in enumerate(seq):
 s=2*i
 if i in (18,):continue
 c=chords[key]
 n=1 if i<6 else 1.2 if i<12 else 1.37
 if i==17:n=.82
 if i==19:n=1
 for j,m in enumerate(c[1:5]):
  tone(s-.18+.032*j,m-12 if j<2 else m,2.65 if i!=24 else 3.9,n*.024,(-.3+j*.18),'pad')
 if i<4 or i>=19 or i==17:
  tone(s,c[0],1.8 if i!=17 else 1,n*.144,0,'low')
 else:
  for k in [0,.75,1.5]:
   tone(s+k,c[0],.65 if k<1.5 else .43,n*.154,0,'low')
 if i==17:continue
 for j,m in enumerate([1,3,5,2,4,3,5,2]):
  if (i<4 or i>20) and j%2:continue
  if i==24 and j>=4:continue
  tone(s+.25*j,c[m]+(12 if m==1 or i<4 else 0),1.24,n*(.062 if j%2==0 else .032),(.34 if j%3 else -.4))
 if i in [4,6,8,10,12,14,19,21,23,24]:crash(s,.75)
 if i in range(4,17):
  for t in ([0,1.5] if i<10 else [0,.75,1.5,1.75]):kick(s+t,.7 if t!=0 else 1)
  drum(s+1,.64 if i<7 else 1)
  for j in range(8):hat(s+j*.25,(.4 if j%2 else .86)*(.68 if i<10 else 1))
  if i in [7,11,13,16]:
   for t in [1.5,1.75,1.875]:drum(s+t,.52)
 if i in [19,20,21,22,23,24]:
  kick(s,1);hit(s,.58)
  if i!=24:drum(s+1,.6)
for sec,n,d in [(0,81,2),(2,79,1.6),(3.5,76,1.6),(5,78,1),(6,76,2),(8,74,2),(10,71,2),(12,76,1.6),(13.5,78,1.7),(15,76,1),(16,79,2),(18,78,1),(19,76,1),(20,74,2),(22,73,2),(24,71,2),(26,69,2),(28,74,1.6),(29.5,76,1),(30.5,73,1.5),(32,71,1),(33,74,2),(39,71,1),(40,71,2),(42,73,2),(44,74,2),(46,79,2),(48,78,3)]:
 tone(sec,n,d,.074,.08)
 if 24<=sec<35 or 39<=sec<=48:tone(sec,n-12,d,.072,-.09,'brass')
for end,d in [(3,.7),(5,.55),(7,1),(12,1.16),(16,.77),(21,.74),(24,1),(28,.65),(30.5,.75),(35,.9),(38,2.7),(42,1.2),(47,1)]:rise(end,d,1 if end!=38 else 1.55)
# Soft water, distant birds and wood joins.
for sec,d,v in [(0,3.5,.025),(7,5,.013),(24,4.8,.024),(28,2.5,.027),(39,3,.023)]:
 t=time(d)
 for p in [-.76,.76]:out(sec,noise(t,280,4100)*env(t,.42,.42),v*.68,p)
for sec in [1.32,1.57,7.3,7.62,10.25,10.41,12.06,21.81,22.2]:
 t=time(.18)
 out(sec,np.sin(pi*(1830*t+2200*t*t)+2*np.sin(53*t))*env(t,.06,.12),.023,rng.uniform(-.6,.6),.34)
for k in range(9):
 t=time(.25);s=16+1/3+.5*k
 f=120+rng.uniform(0,90)
 out(s,(.53*noise(t,400,2900)*np.exp(-t*67)+np.sin(pi*f*t)*np.exp(-t*22)+.29*np.sin(pi*f*2.7*t)*np.exp(-26*t))*env(t,.001,.03),.14,rng.uniform(-.35,.35),.27)
for k in range(8):
 t=time(.15);out(12.12+.287*k,(noise(t,100,430)*.6+noise(t,490,3800)*.35)*np.exp(-t*27)*env(t,.002,.04),.115,.14*(-1)**k)
tone(25.02,90,.8,.1,.27)
for sec,d,base,acc in [(28,2.48,95,36),(30.5,4.5,67,21),(39,3.1,100,60)]:
 t=time(d);x=pi*(base*t+acc*t*t*.5)+.12*np.sin(t*61)
 y=(np.sin(x)+.36*np.sin(2*x)+.22*np.sin(4*x)+.14*np.sin(6*x)+.64*noise(t,70,900))*env(t,.15,.3)
 out(sec,y,.068,-.11)
t=time(3)
out(35,(noise(t,66,450)+.46*noise(t,470,4800))*np.linspace(.02,.165,len(t))**1.2,1,.2,.33)
hit(38,1.55);hit(38.22,.91);hit(47,.85);hit(16,.57)
tone(47,74,3.7,.12,-.19);tone(47.25,81,3.3,.09,.03)
for ch in [0,1]:
 t=time(2.9);ir=rng.normal(size=len(t))*np.exp(-t*2.75)*np.minimum(t*20,1)
 ir[:int(.04*S)]=0
 ir=sosfilt(butter(1,5300,fs=S,output='sos'),ir)
 ir/=np.sqrt(np.sum(ir**2))
 mat[:,ch]+=fftconvolve(rev[:,ch],ir)[:len(mat)]
mat=np.tanh(mat*1.27)*.905
mat=mat[:52*S];mat[-2*S:]*=np.linspace(1,0,2*S)[:,None]
write('music.wav',S,(mat*32767).astype(np.int16))
