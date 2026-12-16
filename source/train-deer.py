"""Supervised cyclic regression. Synthetic locomotion constraints, no animal recordings."""
from pathlib import Path
import numpy as np,hashlib,json
rng=np.random.default_rng(8359)
def examples(cycles):
    # Disjoint cycles with randomized stance, lift and stance width in local metres.
    duty=rng.uniform(.57,.65,(cycles,1))
    length=rng.uniform(.77,.97,(cycles,1))
    height=rng.uniform(.078,.126,(cycles,1))
    phase=(np.arange(128)[None,:]/128+rng.uniform(0,1,(cycles,1)))%1
    t=np.clip((phase-duty)/(1-duty),0,1)
    x=length*(duty*.5-phase+t*t*(3-2*t))
    z=height*np.sin(np.pi*t)**2
    # Two-link knee target, relative to the top of a loaded leg.
    l=.944-z
    knee=x*.5+np.sqrt(np.maximum(0,.494**2-(x*x+l*l)*.25))*l/np.hypot(x,l)
    return phase,np.stack([x,z,knee],axis=2),duty,length
def design(p):
    a=p.reshape(-1,1)*np.arange(1,9)*np.pi*2
    return np.column_stack((np.ones(a.shape[0]),np.sin(a),np.cos(a)))
p,y,_,_=examples(96)
A=design(p)
w=np.linalg.solve(A.T@A+.03*np.eye(17),A.T@y.reshape(-1,3)).astype('<f4')
payload=w.tobytes()
p,y,d,L=examples(24)
pred=(design(p)@w).reshape(y.shape)
old=np.stack([.145*np.cos(2*np.pi*p),.1*np.maximum(0,-np.sin(2*np.pi*p))],2)
def score(z):
    return round(float(np.sqrt(np.mean((z[:,:,:2]-y[:,:,:2])**2))*100),3)
meta=dict(name='Red deer walk',method='Ridge regression • 8 Fourier harmonics',inputs=17,outputs=['hoof reach','hoof lift','knee bend'],train=96*128,validation=24*128,seed=8359,source='Synthetic stance, swing and two-link knee targets',weights=w.size,sha256=hashlib.sha256(payload).hexdigest(),bytes=len(payload),rmseCm=score(pred),oldCm=score(old),file='deer-walk.f32')
assert meta['rmseCm']<meta['oldCm'] and np.isfinite(w).all()
Path('public/'+meta['file']).write_bytes(payload)
Path('public/deer-walk.json').write_text(json.dumps(meta,indent=2)+'\n')
print(meta)
