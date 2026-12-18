"""Offline pass after geography.py. Run from repo root with an unrefined
drainage.bin path (the v50 index is also valid). Needs numpy, scipy, PIL, node.
Optional second argument saves paired sections for regression analysis.
"""
from pathlib import Path
from subprocess import check_output
from scipy.ndimage import map_coordinates
from PIL import Image,ImageDraw
import sys, gzip, math, struct
import numpy as np

pub=Path('public')
data=gzip.decompress(Path(sys.argv[1]).read_bytes())
n,slots,nrefs,shift=struct.unpack_from('<4I',data)
v=np.frombuffer(data,'<i4',n*5,16).reshape(-1,5)
tab=np.frombuffer(data,'<u4',slots*3,16+n*20).reshape(-1,3)
refs=np.frombuffer(data,'<u4',nrefs,16+n*20+slots*12)
levels=np.frombuffer(data,'<i2',offset=16+n*20+slots*12+nrefs*4).reshape(-1,2)
nw=len(levels)
assert nw==225780 and np.all(v[:nw,4]>0)
planet=Image.open(pub/'watershed.png')
weather=np.array(planet.getchannel(1),dtype='f')
coast=np.array(Image.open(pub/'earth-land.png').convert('L'),dtype='f')
t=np.frombuffer(check_output(['node','-e',"""
const m=new WebAssembly.Instance(new WebAssembly.Module(require('fs').readFileSync('public/earth3d.wasm'))).exports
m.prepare()
require('fs').writeFileSync(1,new Uint8Array(m.memory.buffer,m.reliefData(),2048*2048*4))
"""]),'<f4').reshape(2048,2048)
def uv(x,y):
 return .189593889+x/(math.tau*6371000*.835711526),.314944444-y/(math.pi*6371000)
def sample(src,x,y):
 return map_coordinates(src,[y,x],order=1,mode='grid-wrap')
def field(x,y):
 u,b=uv(x,y)
 m=sample(weather,u*2048-.5,b*1536-.5)**2/7
 a=np.clip((m-50)/1500,0,1)
 return m*.165+sample(t,x/4,y/4)*(.14+.65*a*a*(3-2*a))
def cost(z):
 return np.maximum(z,-1.25*z)
def route(ids):
 # Sample the cost of each station on the strip. Only interior steps
 # can move. A turn must earn back both the detour and its lateral shift.
 s=v[ids].astype(float)
 x,y,a,b,r=s.T
 dx,dy=a-x,b-y
 L=np.hypot(dx,dy)
 along=np.linspace(0,1,17)
 width=np.minimum(1450,L*.235)
 sl=np.linspace(-1,1,17)
 off=width[:,None]*sl
 u=along[None,:,None]
 X=x[:,None,None]+dx[:,None,None]*u-(dy/L)[:,None,None]*off[:,None,:]
 Y=y[:,None,None]+dy[:,None,None]*u+(dx/L)[:,None,None]*off[:,None,:]
 W=(levels[ids,0,None,None]*(1-u)+levels[ids,1,None,None]*u)/16
 z=field(X,Y)-W
 C=cost(z)+.023*np.abs(off[:,None,:])
 delta=np.abs(off[:,:,None]-off[:,None,:])
 turn=.038*delta+.145*delta**2/(L[:,None,None]/16)
 turn[delta>L[:,None,None]*.048]=1e8
 val=turn[:,8,:]+C[:,1,:]
 prev=[]
 rows=np.arange(len(ids))
 for i in range(2,17):
  q=turn+val[:,None,:]
  idx=q.argmin(2)
  prev.append(idx)
  val=C[:,i,:]+np.take_along_axis(q,idx[:,:,None],axis=2)[:,:,0]
 k=np.full(len(ids),8)
 path=np.zeros_like(off)
 for i in range(15,0,-1):
  k=prev[i-1][rows,k]
  path[:,i]=off[rows,k]
 for _ in range(2):
  path[:,1:-1]=.25*path[:,:-2]+.5*path[:,1:-1]+.25*path[:,2:]
 # Preserve the most consequential deviation. Add a second bend if
 # straightening the remainder would cut back into the wall.
 I=np.argmax(abs(path),axis=1).clip(2,14)
 h=I[:,None]/16
 residual=abs(path-path[rows,I,None]*np.minimum(along/h,(1-along)/(1-h)))
 residual[abs(np.arange(17)-I[:,None])<3]=0
 residual[:,[0,1,15,16]]=0
 J=np.argmax(residual,axis=1)
 J=np.where(residual[rows,J]>np.maximum(52,.19*abs(path[rows,I])),J,I)
 knots=np.stack([I*0,np.minimum(I,J),np.maximum(I,J),I*0+16],axis=1)
 S=knots/16
 F=path[rows[:,None],knots]/L[:,None]
 A=np.rint(x[:,None]+S*dx[:,None]-F*dy[:,None])
 B=np.rint(y[:,None]+S*dy[:,None]+F*dx[:,None])
 lengths=np.hypot(np.diff(A),np.diff(B))
 arc=np.cumsum(np.column_stack([I*0,lengths]),axis=1)
 ratio=arc[:,-1]/L
 arc/=arc[:,-1,None]
 H=np.rint(levels[ids,0,None]*(1-arc)+levels[ids,1,None]*arc)
 # Re-check at 65 independent arc-length stations with quantised knots.
 g=np.linspace(0,1,65)[None,:]
 idx=(g>arc[:,1,None]).astype(int)+(g>arc[:,2,None])
 def at(p):return p[rows[:,None],idx],p[rows[:,None],idx+1]
 p,q=at(arc)
 f=(g-p)/np.maximum(1e-9,q-p)
 def interp(p):
  left,right=at(p)
  return left*(1-f)+right*f
 newx,newy=interp(A),interp(B)
 U,V=uv(newx[:,::4],newy[:,::4])
 dry=sample(coast,U*2048-.5,V*1024-.5).min(axis=1)>220
 old=field(x[:,None]+g*dx[:,None],y[:,None]+g*dy[:,None])-(H[:,0,None]*(1-g)+H[:,-1,None]*g)/16
 new=field(newx,newy)-interp(H)/16
 gain=cost(old).mean(1)-cost(new).mean(1)*ratio
 crest=old.max(1)-new.max(1)
 score=(gain-.008*abs(path).mean(1)+.055*np.maximum(0,crest))*np.sqrt(L/4000)/(1+.42*(J!=I))
 good=dry&(gain>5)&(ratio<1.15)&(crest>=-3)&(old.max(1)>45)&(score>5)
 for j in np.where(good)[0]:
  nodes=[(int(A[j,k]),int(B[j,k]),int(H[j,k])) for k in ([0,1,3] if I[j]==J[j] else range(4))]
  yield (score[j],int(ids[j]),nodes,old[j],new[j])

# Retain the exact metro survey and original endpoint levels. Disallow
# shortcuts between unrelated catchments even after moving both neighbours.
eligible=(v[:,4]>0)&(v[:,4]<160)&(np.abs(v[:,:2]).max(1)>175000)&(np.abs(v[:,2:4]).max(1)>175000)&(np.linalg.norm(v[:,:2]-v[:,2:4],axis=1)>1500)
ids=np.flatnonzero(eligible)
candidates=[]
for start in range(0,len(ids),3000):
 candidates.extend(route(ids[start:start+3000]))
print('viable reaches',len(candidates),flush=True)
bins={int(k):refs[i:i+m].tolist() for k,i,m in tab if k}
def keys(x,y,a,b,r):
 pad=r+1950
 for i in range((min(x,a)-pad)//16384,(max(x,a)+pad)//16384+1):
  for j in range((min(y,b)-pad)//16384,(max(y,b)+pad)//16384+1):
   yield i+2048+4096*(j+2048)
def gap(x,y,a,b,X,Y):
 dx,dy=a-x,b-y
 f=min(1,max(0,((X-x)*dx+(Y-y)*dy)/(dx*dx+dy*dy)))
 return (X-x-f*dx)**2+(Y-y-f*dy)**2
def conflict(line,other):
 x,y,a,b,r=line
 u,v,c,d,s=other
 margin=(r+s)*1.17
 if min(x,a)>max(u,c)+margin or max(x,a)<min(u,c)-margin or min(y,b)>max(v,d)+margin or max(y,b)<min(v,d)-margin:return False
 def side(x,y,a,b,u,v):return (a-x)*(v-y)-(b-y)*(u-x)
 if side(x,y,a,b,u,v)*side(x,y,a,b,c,d)<0 and side(u,v,c,d,x,y)*side(u,v,c,d,a,b)<0:return True
 if (x,y) in [(u,v),(c,d)] or (a,b) in [(u,v),(c,d)]:return False
 return min(gap(x,y,a,b,u,v),gap(x,y,a,b,c,d),gap(u,v,c,d,x,y),gap(u,v,c,d,a,b))<margin**2

lines=v[:nw].tolist()
heights=levels.tolist()
changed=[]
for score,i,nodes,old,new in sorted(candidates,key=lambda a:-a[0]):
 if len(lines)+len(nodes)-2>261800:continue
 r=lines[i][4]
 children=[[x,y,a,b,r] for (x,y,_),(a,b,_) in zip(nodes,nodes[1:])]
 near=set(j for line in children for k in keys(*line) for j in bins.get(k,[]) if j!=i and j<len(lines))
 if any(conflict(seg,lines[j]) for j in near for seg in children):continue
 for k in keys(*lines[i]):bins[k].remove(i)
 for j,seg in enumerate(children):
  idx=i if j==0 else len(lines)
  if j:lines.append(None);heights.append(None)
  lines[idx]=seg
  heights[idx]=[nodes[j][2],nodes[j+1][2]]
  for k in keys(*seg):bins.setdefault(k,[]).append(idx)
 changed.append((i,old,new))
print('changed',len(changed),'extra vertices',len(lines)-nw)
ids,old,new=map(np.array,zip(*changed))
for Z in [old,new]:
 print('mean cut, fill, reaches cutting >100, >200 at highest point',np.maximum(Z,0).mean(),np.maximum(-Z,0).mean(),(Z.max(1)>100).sum(),(Z.max(1)>200).sum())
table=np.zeros_like(tab)
indices=[]
for k,seq in bins.items():
 if not seq:continue
 i=((k*2654435761)&0xffffffff)>>shift
 while table[i,0]:i=(i+1)%slots
 table[i]=[k,len(indices),len(seq)]
 if k>=1<<25:seq=[j+len(lines)-nw if j>=nw else j for j in seq]
 indices.extend(seq)
from bends import fit
fit(lines,field)
# The bend filter may alter a polyline after the solver has checked it.
# Check the exact curved axis again at equal arc fractions. Restore the
# accepted straight sections if rounding the bend spends the benefit.
children={tuple(lines[i][:2]):i for i in range(nw,len(lines))}
axes=[]
for i in ids:
 seq=[i]
 while lines[seq[-1]][2:4]!=v[i,2:4].tolist():
  seq.append(children[tuple(lines[seq[-1]][2:4])])
  assert len(seq)<=3
 axes.append(seq+[seq[-1]]*(3-len(seq)))
def sample_axis(block):
 x,y,a,b,C=geometry[block].transpose(2,0,1)
 L=np.hypot(a-x,b-y).astype(float)
 L[:,2]*=(block[:,1]!=block[:,2])
 S=np.cumsum(np.column_stack([L[:,0]*0,L]),axis=1)
 S/=S[:,-1,None]
 g=np.linspace(0,1,65)[None,:]
 k=(g>S[:,1,None]).astype(int)+(g>S[:,2,None])
 i=np.arange(len(block))[:,None]
 t=(g-S[i,k])/(S[i,k+1]-S[i,k])
 idx=block[i,k]
 x,y,a,b,C=geometry[idx].transpose(2,0,1)
 u=a-x;v=b-y
 L=np.hypot(u,v);m=t*(1-t)
 B=.016*(((C>>11)&255)*(1-t)+(C>>19)*t-127)
 off=(C>2047)*(C&2047)*m*(B+4.25*m*np.sin(.0033*t*L+(x&255)*.061))
 X=x+t*u-off*v/L;Y=y+t*v+off*u/L
 z0,z1=profile[idx].transpose(2,0,1)
 return field(X,Y)-(z0+t*(z1-z0))
geometry=np.array(lines)
profile=np.array(heights)/16
axes=np.array(axes)
curved=np.concatenate([sample_axis(axes[i:i+3000]) for i in range(0,len(ids),3000)])
reject=(cost(curved).mean(1)>cost(old).mean(1))|(np.maximum(curved,0).mean(1)>np.maximum(old,0).mean(1))
for j in np.unique(axes[reject]):lines[j][4]&=2047
curved[reject]=new[reject]
print('after bend validation',sum(reject),'straightened',np.maximum(0,curved).mean(),(curved.max(1)>200).sum())
if len(sys.argv)>2:np.savez(sys.argv[2],ids=ids,old=old,new=curved)
blob=struct.pack('<4I',len(lines)+n-nw,slots,len(indices),shift)+np.array(lines,'<i4').tobytes()+v[nw:].tobytes()+table.tobytes()+np.array(indices,'<u4').tobytes()+np.array(heights,'<i2').tobytes()
print('bytes',len(blob),'refs',len(indices))
assert len(blob)<=3700000*4
(pub/'drainage.bin').write_bytes(gzip.compress(blob,6,mtime=0))
world=Image.new('L',planet.size)
pen=ImageDraw.Draw(world)
for x,y,a,b,r in sorted(lines,key=lambda t:t[4]&2047):
 r=r&2047
 u,f=uv(x,y);s,t0=uv(a,b)
 pen.line([(u*2048,f*1536),(s*2048,t0*1536)],min(255,70+r))
Image.merge('RGB',(world,planet.getchannel(1),planet.getchannel(2))).save(pub/'watershed.png')
