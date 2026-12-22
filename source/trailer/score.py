"""Original score and synchronized foley. Run from the project root."""
import sys, wave
import numpy as np
from scipy import signal
S=44100
rng=np.random.default_rng(287)
extended='--extended' in sys.argv
length=130 if extended else 76
mix=np.zeros((S*(length+2),2))
pi=np.pi
def span(d):return np.arange(int(S*d))/S
def add(start,w,pan=0):
 i=int(start*S)
 mix[i:i+len(w)]+=w[:,None]*np.sqrt([1-pan,1+pan])
def noise(t,lo,hi):
 y=signal.sosfilt(signal.butter(2,[lo,hi],fs=S,btype='band',output='sos'),rng.normal(size=len(t)))
 return y/y.std()
def note(at,m,d,v,pan=0,pad=False):
 t=span(d)
 f=440*2**((m-69)/12)
 a=2*pi*f*t
 if pad:
  e=np.minimum(1,t/.32)*np.minimum(1,(d-t)/.8)
  w=sum(np.sin(a*k*(1+.002*b)+.15*np.sin(t*23+b))*(1/k**1.55) for k in [1,2,3,4,5] for b in [-1,1])*.52
 else:
  e=np.minimum(1,t/.006)*np.exp(-4*t/d)
  w=np.sin(a)+.52*np.sin(2*a+.12)*np.exp(-6*t)+.25*np.sin(a*3.005)*np.exp(-9*t)
 add(at,w*e*v,pan)
def hit(at,v=1,base=49):
 t=span(1.56)
 add(at,v*(np.sin(2*pi*(base*t-4*t*t+2.9*(1-np.exp(-36*t))))*np.exp(-5*t)+.38*noise(t,60,450)*np.exp(-11*t)+.24*noise(t,1200,4800)*np.exp(-75*t))*np.minimum(1,t/.003))
def wash(at,d,v,lo,hi,peak=.5,pan=0):
 t=span(d)
 add(at,v*noise(t,lo,hi)*np.interp(t,[0,d*peak,d],[0,1,0])**1.5,pan)
# D minor, Bb, F, C with a suspended turnaround.
chords=[[38,57,62,65,69],[34,53,58,62,69],[29,53,57,60,67],[36,55,60,64,67],[31,55,58,62,69],[33,52,57,62,64]]
bars=[0,4,1,5,0,1,3,2,3,0,1,2,3,0,1,2,3,0,4,1,5,1,2,3,0,1,3,0,4,1,3,2,1,3,4,5,0]
if extended:bars=[0,4,1,5]+[0,1,3,2,0,4,1,5]*7+[1,3,0,0]
for bar,k in enumerate(bars):
 a=bar*2
 root,*up=chords[k]
 for j,n in enumerate(up):note(a,n,2.88,.067 if a<6 else .095,(-1)**j*.57,True)
 note(a,root,2.8,.2,0,True)
 if a<6:
  for j in range(3):note(a+j*.5,up[j]+12,.93,.12,j*.5-.5)
  hit(a,.34,86)
 if 8<=a<length-8:
  for j in range(8):
   n=up[[0,1,2,1,3,2,1,2][j]]
   note(a+j*.25,n+(12 if a>=42 else 0),.55,.115 if a>=14 else .08,(-1)**j*.38)
   if a>=20 and a<52:wash(a+j*.25,.09,.022 if j%2 else .047,6300,11500,.06,.36)
  for b in ([0,1.5] if a<20 or 36<=a<42 else [0,.75,1.5]):
   hit(a+b,.45 if a<42 else .62)
   note(a+b,root,.64,.31)
  if a>=20 and (a<36 or a>=42):
   wash(a+1,.29,.14,230,5600,.04,-.23)
   hit(a+1,.29,156)
 if 14<=a<34 or 42<=a<=length-10:
  for j,n in enumerate([up[2],up[3]]):note(a+j,12+n,1.7,.11,-.16)
if extended:
 for at in [3.05,8.35,10,16,18,22,28,32,35,39,44,46,49,51,52.25,53,55,57,60.5,65,71,73,76,80,83,86,90,93,96,101,106,113,115,117,119,124,126]:
  hit(at,.67)
  wash(at-.62,1.4,.086,140,3200,.45)
 for at in [8.35,52.25,53,60.5,80,126]:
  wash(at,2.4,.37,33,151,.02)
  wash(at,.93,.13,120,4500,.03)
 for at in [1.83,2.1,2.35,3.04,3.14]+[28+j*.405 for j in range(10)]+[101+j*.3 for j in range(30)]:
  hit(at,.19,170+rng.uniform(-20,20))
  wash(at,.09,.128,450,4000,.05)
 for a in [6,111.6]:
  note(a,81,.3,.29)
  note(a+.14,88,.65,.22)
 for a in [35.55,36.63,37.7,38.52,47.5,48.25]:
  wash(a-.2,.26,.16,500,6200,.77)
  hit(a,.38,180)
  for n in [90,97,105]:note(a,n,.65,.092)
 for a,d in [(7,1.4),(10,6),(22,6),(49,2),(57,3.5),(65,6),(113,6),(123,3)]:
  wash(a,d,.22,46,470,.72)
 wash(60.48,4.26,.33,24,198,.07)
 for j in range(16):hit(60.52+rng.random()*1.4,.13,38+rng.random()*58)
 wash(73,23,.079,300,5300,.16)
 wash(80,3.72,.21,170,6400,.24)
 for a in [39+i/4 for i in range(20)]+[71+i/4 for i in range(8)]:
  t=span(.23)
  add(a,.15*np.sin(2*pi*(170*t+32*(1-np.exp(-32*t))))*np.exp(-13*t))
  wash(a,.2,.11,350,8800,.05)
 for j in range(5):
  a=96+(5+14*j)/24
  wash(a-.15,.19,.12,260,3900,.67)
  hit(a,.41,142)
  wash(a,.135,.18,800,5100,.07)
 wash(99,1.5,.17,180,4300,.8)
 hit(100.2,.67,52)
 for j,n in enumerate([38,45,57,62,65,69,76,81]):note(126+.041*j,n,3.6,.27,(j-4)/8)
else:
 for at in [3.05,7.45,11.1,11.65,12.18,14,19,26,31.5,35,38,42,45,50,56,62,64,67.5,72]:
  hit(at,.84 if at in [7.45,14,31.5,67.5,72] else .54)
  wash(at-.62,1.4,.086,140,3200,.45)
 for at in [7.45,11.1,11.65,12.18,31.5,67.5,72]:
  wash(at,2.4,.37,33,151,.02)
  wash(at,.93,.13,120,4500,.03)
 for at in [1.83,2.1,2.35,3.04,3.14]+[56+j*.3 for j in range(20)]:
  hit(at,.19,170+rng.uniform(-20,20))
  wash(at,.09,.128,450,4000,.05)
 wash(5.6,1.89,.32,70,670,.94)
 wash(14,12,.22,45,190,.53)
 wash(17.2,4,.15,700,4300,.55)
 wash(26,9,.083,300,5300,.16)
 wash(31.49,3.72,.21,170,6400,.24)
 for i in range(12):
  t=span(.23)
  add(35+i/4,.15*np.sin(2*pi*(170*t+32*(1-np.exp(-32*t))))*np.exp(-13*t))
  wash(35+i/4,.2,.11,350,8800,.05)
 for i in range(12):wash(38+i*.31,.26,.065,230,3000,.13,(-1)**i*.4)
 for i in range(33):hit(42+.09*i,.13,68)
 for j,n in enumerate([38,45,57,62,65,69,76,81]):note(72+.041*j,n,3.6,.27,(j-4)/8)
 for j in range(5):
  a=50+(5+14*j)/24
  wash(a-.15,.19,.12,260,3900,.67)
  hit(a,.41,142)
  wash(a,.135,.18,800,5100,.07)
 wash(53,1.5,.17,180,4300,.8)
 hit(54.2,.67,52)
 wash(63.55,3.73,.25,46,340,.56)
 wash(64,2.4,.11,1100,7600,.53)
 wash(66.14,1.36,.12,530,2600,.06)
 wash(67.48,4.26,.33,24,198,.07)
 for j in range(16):hit(67.52+rng.random()*1.4,.13,38+rng.random()*58)
 note(68,38,3.6,.24,0,True)
for side in range(2):
 ir=rng.normal(size=S*2)*np.exp(-span(2)*3.8)
 mix[:,side]+=signal.oaconvolve(mix[:,side],ir/np.linalg.norm(ir))[:len(mix)]*.17
mix=mix[:length*S]
mix[-S:]*=np.linspace(1,0,S)[:,None]
with wave.open(sys.argv[1],'w') as w:
 w.setparams((2,2,S,0,'NONE',''))
 w.writeframes((np.tanh(mix*1.22)*29300).astype('<i2').tobytes())
