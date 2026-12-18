"""Run after divides.py with the previous drainage.bin as argument.
Fit three transverse controls without another vertex, table entry or texture.
The profile is a quadratic B-spline with odd reflection about survey pins.
"""
import sys, gzip, struct
from pathlib import Path
import numpy as np
from river_field import field, uv, sample, coast, cost, planet
from PIL import Image, ImageDraw

data=bytearray(gzip.decompress(Path(sys.argv[1]).read_bytes()))
n,slots,nrefs,shift=struct.unpack_from('<4I',data)
v=np.frombuffer(data,'<i4',n*5,16).reshape(-1,5)
tab=np.frombuffer(data,'<u4',slots*3,16+n*20).reshape(-1,3)
refs=np.frombuffer(data,'<u4',nrefs,16+n*20+slots*12)
h=np.frombuffer(data,'<i2',offset=16+n*20+slots*12+nrefs*4).reshape(-1,2)/16.
w=v[:len(h)]
assert np.all((w[:,4]>0)&(w[:,4]<1<<30))
bins={int(k):refs[i:i+m].tolist() for k,i,m in tab if k and k<1<<25}

def basis(t):
 a,b,c=np.eye(3)
 knots=np.array([-a,a*0,a,b,c,a*0,-c])
 j=np.floor(t*4+.5).astype(int)
 f=t[:,None]*4-j[:,None]
 return .5*(.5-f)**2*knots[j]+(.75-f*f)*knots[j+1]+.5*(.5+f)**2*knots[j+2]

def fit(ids):
 x,y,a,b,code=w[ids].T
 dx,dy=a-x,b-y
 L=np.hypot(dx,dy)
 r=code&2047
 # Recover a minimum-cost path on the unmodified relief, penalising
 # both upland cuts and hanging channels over neighbouring depressions.
 u=np.linspace(0,1,17)
 stations=u[None,:,None]
 R=np.minimum(960,L*.18)
 offsets=np.linspace(-1,1,25)*R[:,None]
 def section(t,d):
  col=(slice(None),)+(None,)*(t.ndim-1)
  X=x[col]+dx[col]*t-(dy/L)[col]*d
  Y=y[col]+dy[col]*t+(dx/L)[col]*d
  Z=h[ids,0][col]*(1-t)+h[ids,1][col]*t
  return X,Y,field(X,Y)-Z
 X,Y,V=section(stations,offsets[:,None,:])
 U,B=uv(X,Y)
 price=cost(V)+.005*abs(offsets[:,None,:])+1e5*(sample(coast,U*2048-.5,B*1024-.5)<225)
 delta=np.abs(offsets[:,:,None]-offsets[:,None,:])
 step=L[:,None,None]/16
 turn=.063*delta**2/step+.006*delta
 turn[delta>.70*step]=1e7
 val=turn[:,12,:]+price[:,1]
 prev=[]
 for j in range(2,17):
  q=turn+val[:,None,:]
  k=q.argmin(2)
  prev.append(k)
  val=price[:,j]+np.take_along_axis(q,k[:,:,None],axis=2)[:,:,0]
 path=np.zeros((len(ids),17))
 row=np.arange(len(ids))
 k=np.full(len(ids),12)
 for j in range(15,0,-1):
  k=prev[j-1][row,k]
  path[:,j]=offsets[row,k]
 coeff=path@np.linalg.pinv(basis(u)).T
 # Limit both the displacement and the derivative of the spline.
 slope=np.abs(np.diff(coeff,axis=1,prepend=0,append=0)).max(1)
 factor=np.maximum(1,np.maximum(abs(coeff).max(1)/R,slope/(L*.145)))
 coeff/=factor[:,None]
 # Check the actual encoded axis and both shoulders away from solver
 # samples. Compare against the shipping curved path, including ripples.
 t=np.linspace(0,1,97)[None,:]
 m=t*(1-t)
 wave=np.sin(.0033*t*L[:,None]+((x&255)*.061)[:,None])
 k=.016*(((code>>11)&255)[:,None]*(1-t)+(code>>19)[:,None]*t-127)
 d=(code>2047)[:,None]*r[:,None]*m*(k+4.25*m*wave)
 before=section(t,d)[2]
 cut=lambda z:np.maximum(z,0).mean(1)
 scores=np.zeros(len(ids))
 chosen=np.zeros_like(coeff,dtype=int)
 after=before.copy()
 # A narrow obstruction between stations can invalidate a long fit.
 # Score alternative lobes against the height strip, then resample the
 # best two over the continuous field. Avoid a ruler-straight fallback.
 patterns=np.array([[a,b,c] for a in (-1,0,1) for b in (-1,0,1)
                    for c in (-1,0,1) if (a,b,c)!=(0,0,0)])
 patterns=np.vstack([patterns,patterns*.46])
 curves=patterns@basis(u).T
 S=(curves+1)*12
 j=np.clip(S.astype(int),0,23)
 lut=np.arange(17)*25+j
 strip=price.reshape(len(ids),-1)
 rank=(strip[:,lut]*(1-(S-j))+strip[:,lut+1]*(S-j)).mean(2)
 curv=np.diff(patterns,axis=1,prepend=0,append=0)
 angle=4*R/L
 rank+=.019*(curv**2).sum(1)*R[:,None]*angle[:,None]
 rank+=1e6*(np.abs(curv).max(1)*angle[:,None]>.55)
 best=np.argsort(rank,axis=1)[:,:2]
 for trial in (coeff,coeff*.67,coeff*.4,R[:,None]*patterns[best[:,0]],R[:,None]*patterns[best[:,1]]):
  q=np.rint(trial/32).astype(int)
  off=q@basis(t[0]).T*32+4.25*r[:,None]*m*m*wave
  A,B,z=section(t,off)
  ratio=np.hypot(np.diff(off)*96/L[:,None],1).mean(1)
  gain=cost(before).mean(1)-ratio*cost(z).mean(1)
  peak=before.max(1)-z.max(1)
  ok=(gain>scores+.12)&(cut(z)<cut(before))&(peak>=0)&(ratio<1.10)&(abs(q).max(1)>=3)
  U,V=uv(A[ok],B[ok])
  ok[ok]=sample(coast,U*2048-.5,V*1024-.5).min(1)>225
  scores[ok]=gain[ok]
  chosen[ok]=q[ok]
  after[ok]=z[ok]
 # Sparse mountain records can span a complete ridge system. If the
 # strip fit fails, test additional asymmetric saddle crossings directly.
 long=np.flatnonzero((scores==0)&(L>4500))
 if len(long):
  patterns=np.array([[a,b,c] for a in (-.8,-.2,.2,.8) for b in (-1,0,1) for c in (-.8,-.2,.2,.8)])
  phase=4.25*r[long,None]*m*m*wave[long]
  for start in range(0,len(long),64):
   block=long[start:start+64]
   length=L[block,None,None]
   lim=np.abs(np.diff(patterns,axis=1,prepend=0,append=0)).max(1)
   move=np.minimum(R[block,None],length[:,:,0]*.145/lim)
   trial=np.rint(patterns[None,:,:]*move[:,:,None]/32).astype(int)
   off=(trial@basis(t[0]).T)*32+phase[start:start+64,None,:]
   def col(a):return a[block,None,None]
   X=col(x)+t*col(dx)-off*col(dy)/length
   Y=col(y)+t*col(dy)+off*col(dx)/length
   z=field(X,Y)-col(h[ids,0])*(1-t)-col(h[ids,1])*t
   ratio=np.hypot(np.diff(off)*96/length,1).mean(2)
   reference=before[block]
   gain=cost(reference).mean(1)[:,None]-cost(z).mean(2)*ratio
   gain[(z.max(2)>reference.max(1)[:,None])|(np.maximum(z,0).mean(2)>=cut(reference)[:,None])|(ratio>1.1)]=0
   k=gain.argmax(1)
   J=np.arange(len(k))
   U,V=uv(X[J,k],Y[J,k])
   ok=(gain[J,k]>.25)&(sample(coast,U*2048-.5,V*1024-.5).min(1)>225)
   bidx=block[ok]
   scores[bidx]=gain[J,k][ok]
   chosen[bidx]=trial[J,k][ok]
   after[bidx]=z[J,k][ok]
 for j in np.flatnonzero(scores):
  yield scores[j],int(ids[j]),chosen[j],before[j].copy(),after[j].copy()

# Protect water outside the catchment. Reject a move if its swept strip
# reaches a nonincident stretch, or if incident strips could double back.
lines=w.tolist()
pad=[(p[4]&2047)*1.17+(.8*(p[4]&2047) if p[4]>2047 else 0) for p in lines]
def clear(i,width):
 x,y,a,b,_=lines[i]
 u,v=a-x,b-y
 L=np.hypot(u,v)
 margin=int(width)+1950
 near=set()
 for col in range((min(x,a)-margin)//16384,(max(x,a)+margin)//16384+1):
  for row in range((min(y,b)-margin)//16384,(max(y,b)+margin)//16384+1):
   near.update(bins.get(col+2048+4096*(row+2048),()))
 for j in near:
  if j==i:continue
  p,q,c,d,_=lines[j]
  m=width+pad[j]
  if min(x,a)>max(p,c)+m or max(x,a)<min(p,c)-m or min(y,b)>max(q,d)+m or max(y,b)<min(q,d)-m:continue
  if (x,y)==(p,q) or (x,y)==(c,d):
   if (p+c-2*x)*u+(q+d-2*y)*v<=0:continue
  elif (a,b)==(p,q) or (a,b)==(c,d):
   if (p+c-2*a)*u+(q+d-2*b)*v>=0:continue
  def separate(nx,ny):
   s=u*nx+v*ny
   f=(p-x)*nx+(q-y)*ny
   g=(c-x)*nx+(d-y)*ny
   return max(min(f,g)-max(0,s),min(0,s)-max(f,g))>m*np.hypot(nx,ny)
  if not (separate(u,v) or separate(-v,u) or separate(c-p,d-q) or separate(q-d,c-p)):return False
 return True

radius=w[:,4]&2047
dist=np.hypot(*(w[:,:2]-w[:,2:4]).T)
ids=np.flatnonzero((dist>2600)&(radius>=22)&(radius<=165)&
 (abs(w[:,:2]).max(1)>102000)&(abs(w[:,2:4]).max(1)>102000))
moves=[]
for i in range(0,len(ids),900):moves.extend(fit(ids[i:i+900]))
print('proposed',len(moves),flush=True)
accepted=[]
for score,i,q,old,new in sorted(moves,key=lambda z:-z[0]):
 r=radius[i]
 envelope=abs(q).max()*32+1.45*r
 if not clear(i,envelope):continue
 pad[i]=envelope
 a,b,c=q+32
 w[i,4]=(1<<30)|(c<<23)|(b<<17)|(a<<11)|r
 accepted.append((i,old,new))
ids,old,new=map(np.array,zip(*accepted))
print('retained',len(ids))
for z in old,new:
 print('mean cut, mean fill, peak>100, peak>200',np.maximum(z,0).mean(),np.maximum(-z,0).mean(),(z.max(1)>100).sum(),(z.max(1)>200).sum())
if len(sys.argv)>2:np.savez(sys.argv[2],ids=ids,old=old,new=new)
Path('public/drainage.bin').write_bytes(gzip.compress(data,6,mtime=0))
# Carry even sub-texel displacements through the orbital raster.
world=Image.new('L',planet.size)
pen=ImageDraw.Draw(world)
t=np.linspace(0,1,17)
basis16=basis(t)
for x,y,a,b,code in sorted(w.tolist(),key=lambda p:p[4]&2047):
 r=code&2047
 if code>=1<<30:
  q=np.array([(code>>i)&63 for i in (11,17,23)])-32
  L=np.hypot(a-x,b-y)
  d=(32*(basis16@q)+4.25*r*(t*(1-t))**2*np.sin(.0033*t*L+(x&255)*.061))/L
  u,f=uv(x+(a-x)*t-(b-y)*d,y+(b-y)*t+(a-x)*d)
  path=list(zip(u*2048,f*1536))
 else:
  u,f=uv(x,y);s,t0=uv(a,b)
  path=[(u*2048,f*1536),(s*2048,t0*1536)]
 pen.line(path,min(255,70+r))
Image.merge('RGB',(world,planet.getchannel(1),planet.getchannel(2))).save('public/watershed.png')
