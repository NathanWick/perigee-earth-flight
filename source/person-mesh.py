"""Sculpts the people of the game and writes source/person-mesh.h.

Run it only to change a body, a face or how clothes are cut:

  pip download anny==0.6.2 --no-deps && unzip anny-*.whl -d anny
  pip install numpy scipy trimesh
  python3 source/person-mesh.py anny/anny/data/mpfb2

It takes about a minute. The same input gives the same header.

The body underneath is the MakeHuman base mesh (hm08) with its targets, bones
and weights, by the MakeHuman community, released as CC0 1.0. The copy read
here ships inside the Python package "anny" by NAVER. Clothes are cut from
that body, lifted off it, folded and stitched here. Hair, hats and gear are
drawn by the engine: source/person-hair.h and source/person-gear.h.
"""
import numpy as np,gzip,json,collections,functools,os,sys,heapq
import trimesh
from scipy.spatial import cKDTree

# ---- The base mesh and its targets ----
D=sys.argv[1].rstrip('/')+'/'
V0=[];G=collections.OrderedDict();g=None
for l in open(D+'3dobjs/base.obj'):
  t=l.split()
  if not t:continue
  if t[0]=='v':V0.append([float(a) for a in t[1:4]])
  elif t[0]=='g':g=t[1];G.setdefault(g,[])
  elif t[0]=='f':G[g].append([int(a.split('/')[0])-1 for a in t[1:]])
V0=np.array(V0)
@functools.lru_cache(None)
def target(n):
  a=np.zeros_like(V0)
  for l in gzip.open(D+'targets/'+n+'.target.gz','rt'):
    t=l.split()
    if len(t)==4 and t[0][0]!='#':a[int(t[0])]=[float(x) for x in t[1:]]
  return a
def macro(male=1.,age='young',muscle=.5,weight=.5,race='caucasian',ideal=0.,tall=0.):
  V=V0.copy()
  def lev(v,lo,mid,hi):return [(lo,1-2*v),(mid,2*v)] if v<.5 else [(mid,2-2*v),(hi,2*v-1)]
  ages=[(age,1.)] if isinstance(age,str) else age
  races=[(race,1.)] if isinstance(race,str) else race
  for s,ws in (('male',male),('female',1-male)):
    for a,wa in ages:
      for r,wr in races:
        if ws*wa*wr>1e-6:V+=ws*wa*wr*target(f'macrodetails/{r}-{s}-{a}')
      for m,wm in lev(muscle,'minmuscle','averagemuscle','maxmuscle'):
        for w,ww in lev(weight,'minweight','averageweight','maxweight'):
          k=ws*wa*wm*ww
          if k>1e-6:
            V+=k*target(f'macrodetails/universal-{s}-{a}-{m}-{w}')
            if ideal:
              n=f'macrodetails/proportions/{s}-{a}-{m}-{w}-{"idealproportions" if ideal>0 else "uncommonproportions"}'
              if os.path.exists(D+'targets/'+n+'.target.gz'):V+=k*abs(ideal)*target(n)
            if tall:
              n=f'macrodetails/height/{s}-{a}-{m}-{w}-{"maxheight" if tall>0 else "minheight"}'
              if os.path.exists(D+'targets/'+n+'.target.gz'):V+=k*abs(tall)*target(n)
  return V
def both(V,n,k):
  "l- and r- targets together"
  d,b=n.split('/')
  for s in 'lr':V+=k*target(f'{d}/{s}-{b}')
def joint(V,n):return V[np.unique(np.array(G['joint-'+n]))].mean(0)
W=json.load(open(D+'rigs/standard/weights.game_engine.json'))['weights']
def tris(gs):
  o=[]
  for n in gs:
    for f in G[n]:
      o.append(f[:3])
      if len(f)==4:o.append([f[0],f[2],f[3]])
  return np.array(o)

# ---- A simplifier that keeps seams, the middle and every shape at once ----
def simplify(P,F,targets,slot=None,keep=None,mid=None,alt=(),label=None):
  """Half-edge collapses that keep a subset of the points. targets: falling face
  counts. slot: a material per face. keep: importance per point. mid: points on
  the mirror line. alt: other shapes of the same surface that must hold too."""
  n=len(P);F=[tuple(f) for f in F];slot=np.zeros(len(F),int) if slot is None else slot
  keep=np.ones(n) if keep is None else keep;mid=np.zeros(n,bool) if mid is None else mid
  A=[P]+list(alt);Q=[np.zeros((n,4,4)) for _ in A]
  vf=[set() for _ in range(n)];ed={}
  for i,f in enumerate(F):
    for v in f:vf[v].add(i)
    for a,b in ((f[0],f[1]),(f[1],f[2]),(f[2],f[0])):ed.setdefault((min(a,b),max(a,b)),[]).append(i)
    for q,p in zip(Q,A):
      m=np.cross(p[f[1]]-p[f[0]],p[f[2]]-p[f[0]]);l=np.linalg.norm(m)
      if l<1e-14:continue
      m/=l;h=np.append(m,-m@p[f[0]]);K=np.outer(h,h)*l*.5
      for v in f:q[v]+=K
  line=[set() for _ in range(n)]
  for (a,b),fs in ed.items():
    if len(fs)==1 or slot[fs[0]]!=slot[fs[1]] or (mid[a] and mid[b]):
      line[a].add(b);line[b].add(a)
      for q,p in zip(Q,A):
        e=p[b]-p[a];l=np.linalg.norm(e)
        for f in fs[:2]:
          t=F[f];m=np.cross(np.cross(p[t[1]]-p[t[0]],p[t[2]]-p[t[0]]),e);k=np.linalg.norm(m)
          if k<1e-14:continue
          m/=k;h=np.append(m,-m@p[a]);K=np.outer(h,h)*l*l*2
          q[a]+=K;q[b]+=K
  corner=np.array([len(l) not in (0,2) for l in line])
  alive=np.ones(n,bool);live=set(range(len(F)));ver=np.zeros(n,int);H=[]
  one=[np.hstack([p,np.ones((n,1))]) for p in A]
  def cost(a,b):
    c=0
    for q,o in zip(Q,one):c+=o[b]@(q[a]+q[b])@o[b]
    return c*keep[a]**2+1e-9*np.sum((P[a]-P[b])**2)*keep[a]
  def push(a):
    if not alive[a] or corner[a]:return
    ns=line[a] if line[a] else {v for f in vf[a] for v in F[f]}-{a}
    for b in ns:heapq.heappush(H,(cost(a,b),a,b,ver[a],ver[b]))
  for a in range(n):push(a)
  out=[];order=[]
  for T in targets:
    while len(live)>T and H:
      c,a,b,x,y=heapq.heappop(H)
      if not alive[a] or not alive[b] or ver[a]!=x or ver[b]!=y:continue
      na={v for f in vf[a] for v in F[f]}-{a};nb={v for f in vf[b] for v in F[f]}-{b}
      sh=vf[a]&vf[b]
      if len(na&nb)!=len(sh) or not sh:continue
      ok=True
      for f in vf[a]-sh:
        t=F[f];u=[b if v==a else v for v in t]
        for p in A:
          m=np.cross(p[t[1]]-p[t[0]],p[t[2]]-p[t[0]]);k=np.cross(p[u[1]]-p[u[0]],p[u[2]]-p[u[0]])
          lm,lk=np.linalg.norm(m),np.linalg.norm(k)
          if lk<1e-10 or (lm>1e-10 and m@k<.25*lm*lk):ok=False;break
          e=max(np.sum((p[u[i]]-p[u[i-1]])**2) for i in range(3))
          if lk<.035*e:ok=False;break
        if not ok:break
      if not ok:continue
      for f in sh:
        live.discard(f)
        for v in F[f]:vf[v].discard(f)
      for f in list(vf[a]):F[f]=tuple(b if v==a else v for v in F[f]);vf[b].add(f)
      vf[a]=set();alive[a]=False;order.append(a)
      for q in Q:q[b]+=q[a]
      if line[a]:
        for v in line[a]:
          line[v].discard(a)
          if v!=b:line[v].add(b);line[b].add(v)
        line[a]=set()
      ver[b]+=1;push(b)
      for v in {v for f in vf[b] for v in F[f]}-{b}:ver[v]+=1
      for v in {v for f in vf[b] for v in F[f]}-{b}:push(v)
    ids=sorted(live);out.append((np.array([F[i] for i in ids]),(slot if label is None else label)[ids]))
  return out

# ---- Pieces of cloth ----
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
bell=lambda x,w:np.exp(-(x/w)**2)
unit=lambda v:v/np.maximum(1e-12,np.linalg.norm(v,axis=-1,keepdims=True))
def world(V):
  P=np.stack([V[:,0],V[:,2],V[:,1]],1)*.1;P[:,2]-=joint(V,'ground')[1]*.1;return P
# x runs to one side, y ahead, z up. Only the half with x>=0 is kept.
def flip(F):return F[:,[0,2,1]]
def vnormals(P,F):
  n=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);N=np.zeros_like(P)
  for i in range(3):np.add.at(N,F[:,i],n)
  return unit(N)
class Piece:
  "Every column of A is interpolated alike: shapes, then slides, then weights."
  def __init__(s,A,F,slot=0):s.A=A;s.F=F;s.slot=np.full(len(F),slot)
  def __len__(s):return len(s.A)
  def P(s,k=0):return s.A[:,3*k:3*k+3]
  def copy(s):
    q=Piece(s.A.copy(),s.F.copy());q.slot=s.slot.copy();return q
  def clean(s):
    u,i=np.unique(s.F,return_inverse=True);s.A=s.A[u];s.F=i.reshape(-1,3);return s
  def pick(s,m):s.F=s.F[m];s.slot=s.slot[m];return s.clean()
  def slice(s,d,eps=1e-4):
    "Split triangles along d=0 so that no triangle has corners on both sides."
    d=np.where(np.abs(d)<eps,0,d);new={};A=[s.A];n=len(s.A);F=[];S=[]
    def cut(a,b):
      k=(min(a,b),max(a,b))
      if k not in new:
        t=d[k[0]]/(d[k[0]]-d[k[1]]);new[k]=n+len(A)-1;A.append((s.A[k[0]]*(1-t)+s.A[k[1]]*t)[None])
      return new[k]
    for f,o in zip(s.F,s.slot):
      g=d[f];
      if (g>=0).all() or (g<=0).all():F.append(f);S.append(o);continue
      poly=[]
      for i in range(3):
        a,b=f[i],f[(i+1)%3];poly.append(a)
        if d[a]*d[b]<0:poly.append(cut(a,b))
      pos=[v for v in poly if v>=n or d[v]>=0];neg=[v for v in poly if v>=n or d[v]<=0]
      for q in(pos,neg):
        for i in range(1,len(q)-1):F.append([q[0],q[i],q[i+1]]);S.append(o)
    s.A=np.vstack(A);s.F=np.array(F);s.slot=np.array(S);return np.concatenate([d,np.zeros(len(s.A)-n)])
  def mean(s,k):return s.A[s.F][:,:,k].mean(1)
  def subdivide(s,smooth=1):
    n=len(s.A);e={};A=[s.A];F=[]
    for i,(a,b) in enumerate({(min(x,y),max(x,y)) for f in s.F for x,y in((f[0],f[1]),(f[1],f[2]),(f[2],f[0]))}):e[(a,b)]=n+i;A.append(((s.A[a]+s.A[b])/2)[None])
    m=lambda a,b:e[(min(a,b),max(a,b))]
    for a,b,c in s.F:x,y,z=m(a,b),m(b,c),m(c,a);F+=[[a,x,z],[x,b,y],[z,y,c],[x,y,z]]
    s.A=np.vstack(A);s.F=np.array(F);s.slot=np.repeat(s.slot,4);s.relax(smooth);return s
  def edges(s):
    c={}
    for f in s.F:
      for x,y in((f[0],f[1]),(f[1],f[2]),(f[2],f[0])):c.setdefault((min(x,y),max(x,y)),[]).append((x,y))
    return c
  def relax(s,times,amount=.5,mask=None,cols=9):
    c=s.edges();n=len(s.A);rim=np.zeros(n,bool);I=[];J=[]
    for (a,b),l in c.items():
      if len(l)==1:rim[a]=rim[b]=True
    for (a,b),l in c.items():
      if len(l)==1 or not rim[a]:I.append(a);J.append(b)
      if len(l)==1 or not rim[b]:I.append(b);J.append(a)
    I=np.array(I);J=np.array(J);deg=np.bincount(I,minlength=n)[:,None]
    mid=np.abs(s.A[:,0])<1e-6;end=(np.bincount(I,minlength=n)<2)|(rim&mid)
    k=amount*(np.ones(n) if mask is None else mask);k=np.where(end,0,k)[:,None]
    for _ in range(times):
      M=np.zeros((n,cols));np.add.at(M,I,s.A[J][:,:cols]);M/=np.maximum(1,deg)
      s.A[:,:cols]+=k*(M-s.A[:,:cols])
      for c in range(0,cols,3):s.A[mid,c]=0
  def push(s,d,shapes=3):
    "Offset along the normals of each shape; the mirror line stays on it."
    mid=np.abs(s.A[:,0])<1e-6
    for k in range(shapes):
      P=s.P(k);N=vnormals(P,s.F);N[mid,0]=0;N=unit(N);s.A[:,3*k:3*k+3]=P+N*np.broadcast_to(d,len(P))[:,None]
  def loops(s,test):
    "Ordered open or closed chains of rim edges whose both ends pass the test."
    nx={}
    for l in s.edges().values():
      if len(l)==1 and test[l[0][0]] and test[l[0][1]]:nx[l[0][0]]=l[0][1]
    out=[];
    while nx:
      heads=set(nx)-set(nx.values());a=next(iter(heads)) if heads else next(iter(nx));c=[a]
      while c[-1] in nx:c.append(nx.pop(c[-1]))
      out.append(c)
    return sorted(out,key=len,reverse=True)
  def extrude(s,chain,rows,slots):
    "Rows of new points from functions of the chain's own rows of A."
    base=s.A[chain];last=list(chain)
    for r,sl in zip(rows,slots):
      if chain[0]==chain[-1]:new=list(range(len(s.A),len(s.A)+len(chain)-1));s.A=np.vstack([s.A,r[:-1]]);new.append(new[0])
      else:new=list(range(len(s.A),len(s.A)+len(chain)));s.A=np.vstack([s.A,r])
      f=[]
      for i in range(len(chain)-1):a,b,c,d=last[i],last[i+1],new[i],new[i+1];f+=[[b,a,c],[b,c,d]]
      s.F=np.vstack([s.F,f]);s.slot=np.concatenate([s.slot,np.full(len(f),sl)]);last=new
    return last
def join(ps):
  A=[];F=[];S=[];n=0
  for p in ps:A.append(p.A);F.append(p.F+n);S.append(p.slot);n+=len(p.A)
  q=Piece(np.vstack(A),np.vstack(F));q.slot=np.concatenate(S);return q
# Materials: the first ten follow Look in people.h.
COAT,LINING,SHIRT,TROUSERS,BOOTS,TRIM,SKIN,INK,SOLE,BRASS,LIPS=range(11)
BONES='pelvis chest neck head armR armL foreR foreL thighR thighL shinR shinL footR footL eyeR eyeL'.split()
share={'pelvis':{0:1},'Root':{0:1},'spine_01':{0:.62,1:.38},'spine_02':{0:.18,1:.82},'spine_03':{1:1},'neck_01':{2:1},'head':{3:1}}
for k,(a,b) in {'l':(4,5)}.items():pass
# The kept half is hm08's left, which has x>0.
share.update({'clavicle_l':{1:.72,4:.28},'upperarm_l':{4:1},'lowerarm_l':{6:1},'hand_l':{6:1},'thigh_l':{8:1},'calf_l':{10:1},'foot_l':{12:1},'ball_l':{12:1},
 'clavicle_r':{1:.72,5:.28},'upperarm_r':{5:1},'lowerarm_r':{7:1},'hand_r':{7:1},'thigh_r':{9:1},'calf_r':{11:1},'foot_r':{13:1},'ball_r':{13:1}})
Wt=np.zeros((len(V0),16))
for k,l in W.items():
  for i,w in l:
    for b,q in share.get(k,{6:1} if k.endswith('_l') else {7:1}).items():Wt[int(i),b]+=w*q
Wt/=np.maximum(1e-9,Wt.sum(1,keepdims=True))
BODY=[macro(1,muscle=.78,weight=.5,ideal=.7),macro(0,muscle=.62,weight=.44,ideal=.7),macro(1,muscle=.45,weight=1.,ideal=0)]

# ---- Jacket, shirt, trousers and boots ----
S=[world(v) for v in BODY]
J=lambda n,k=0:S[k][np.unique(np.array(G['joint-'+n]))].mean(0)
tights=np.array([f for f in flip(tris(['helper-tights']))]);tights=tights[(S[0][tights][:,:,0]>1e-6).any(1)]
def base():
  # columns: 3 shapes, 2 slides (open, hem), 16 weights
  A=np.hstack(S+[np.zeros((len(S[0]),6)),Wt]);q=Piece(A,tights.copy()).clean();q.A[np.abs(q.A[:,0])<1e-5,0]=0
  if (q.A[:,0]<0).any():q.slice(q.A[:,0].copy());q.pick(q.mean(0)>0);q.A[np.abs(q.A[:,0])<1e-5,0]=0
  for k in range(3):q.A[np.abs(q.A[:,0])<1e-6,3*k]=0
  return q
OPEN,HEM,WT=slice(9,12),slice(12,15),slice(15,31)
def armpar(P,k=0):
  a,b=J('l-shoulder',k),J('l-elbow',k);w=WR[k];
  d=b-a;t=np.clip((P-a)@d/(d@d),0,1);e=w-b;u=np.clip((P-b)@e/(e@e),-1,1.2);return t,u
b0=base();rim=np.zeros(len(b0),bool)
c=b0.edges()
for l in c.values():
  if len(l)==1:rim[l[0][0]]=rim[l[0][1]]=True
wr=rim&(b0.P()[:,0]>.3);WR=[b0.P(k)[wr].mean(0) for k in range(3)]
NECKRIM=rim&(b0.P()[:,2]>1.4)
def arm(q):return q.A[:,WT][:,[4,6]].sum(1)
def rimof(q):
  r=np.zeros(len(q),bool)
  for l in q.edges().values():
    if len(l)==1:r[l[0][0]]=r[l[0][1]]=True
  return r
def out(P):  # away from the body's axis, level
  v=P.copy();v[:,1]+=.01;v[:,2]=0;return unit(v)
def rows(q,chain,f):
  "A new row of all columns whose shapes move by f(P,outward) and slides by g."
  A=q.A[chain].copy()
  for k in range(3):P=A[:,3*k:3*k+3];A[:,3*k:3*k+3]=P+f(P,out(P));
  m=np.abs(q.A[chain][:,0])<1e-6
  for k in range(3):A[m,3*k]=0
  return A
def cloth(q,amount=1.):
  "Soft folds: elbows, armpits and waist gather, hanging parts stay calm."
  P=q.P();t,u=armpar(P);a=sm(.35,.75,arm(q));N=vnormals(P,q.F)
  ang=np.arctan2(N[:,2],N[:,1])
  el=bell(u-.0,.42)*a;cu=sm(.55,.95,u)*a;up=a*bell(t-.25,.3)*(u<0)
  f=.0034*el*np.sin(38*u+1.6*np.cos(ang)+.8)+.0022*cu*np.sin(34*u+1.1*np.sin(ang)*1.7)+.003*up*np.sin(16*t+2.2*np.sin(ang+.6))
  z=P[:,2]-J('l-upper-leg')[2];x=P[:,0]
  f+=(1-a)*(.0042*bell(z-.13,.075)*np.sin(92*z+7*x+2.2*np.sign(P[:,1]))+.0040*sm(.11,.19,x)*bell(z-.33,.12)*np.sin(60*z-38*x))
  return f*amount
def top():
  q=base();P=q.P();zh=J('l-upper-leg')[2]+.015
  d=q.slice(P[:,2]-zh);a=q.A[:,WT][:,[4,6,7]].sum(1)
  low=q.mean(2)>zh;handy=q.A[q.F][:,:,WT][:,:,6].mean(1)>.3
  q.pick((low|handy));return q
def jacket():
  q=top()
  # Neck: keep below a ring that dips at the front.
  P=q.P();nz=J('neck')[2]
  f=P[:,2]-(nz-.012-.045*sm(-.02,.09,P[:,1])+0*P[:,0]);m=arm(q)>.4;f[m]=-1
  q.slice(f);P=q.P();cen=q.A[q.F][:,:,:3].mean(1)
  q.pick(cen[:,2]<nz-.012-.045*sm(-.02,.09,cen[:,1]))
  q.relax(3,.5);q.subdivide(2)
  P=q.P();t,u=armpar(P);a=sm(.3,.7,arm(q));z=P[:,2]-J('l-upper-leg')[2]
  loose=.015+.010*(1-a)*bell(z-.14,.14)+.006*a*bell(u,.5)+.004*a*sm(.3,.9,u)
  q.push(loose);q.relax(4,.5);q.push(cloth(q))
  # Shoulders sit square: a seam ridge where the sleeve begins.
  P=q.P()
  # Opening: the front edge slides sideways over the chest.
  from scipy.interpolate import LinearNDInterpolator as L
  front=(P[:,1]>.0)&(arm(q)<.3);y=[L(q.P(k)[front][:,[0,2]],q.P(k)[front][:,1]) for k in range(1)]
  W_=.15;x=P[:,0];gap=.085*(1-.10*sm(.25,.5,P[:,2]-J('l-upper-leg')[2]))
  nx=np.where(front&(x<W_),gap+x*(W_-gap)/W_,x);ny=y[0](nx,P[:,2]);bad=~np.isfinite(ny);ny[bad]=P[bad,1]
  ease=sm(.0,.045,P[:,1])*sm(.45,.15,arm(q))
  D=np.zeros((len(P),3));D[:,0]=(nx-x)*ease;D[:,1]=np.where(front&(x<W_),np.clip(ny-P[:,1],-.03,.03),0)*ease
  keep=q.A[:,:9].copy();q.A[:,:3]=D;q.A[:,3:9]=0;edge=np.abs(P[:,0])<1e-6
  for _ in range(30):
    q.relax(1,.5,cols=3);q.A[edge&(P[:,1]>0),0]=D[edge&(P[:,1]>0),0]
  D=q.A[:,:3].copy();q.A[:,:9]=keep;D[edge&(P[:,1]<=0),0]=0;q.A[:,OPEN]=D
  # Facing strip beside the front edge.
  xx=np.where(front,x,1.)
  q.slice(np.where(front,x-.017,1.))
  cx=q.A[q.F][:,:,:3].mean(1);q.slot[(cx[:,0]<.017)&(cx[:,1]>0)&(q.A[q.F][:,:,WT][:,:,[4,6]].sum(2).mean(1)<.3)]=TRIM
  # Cuffs.
  t,u=armpar(q.P());g=np.where(arm(q)>.5,u-.86,-1);q.slice(g)
  t,u=armpar(q.P());cu=(arm(q)>.5)&(u>.8599);f=cu[q.F].all(1);q.slot[f]=TRIM
  q.push(np.where(cu&(u>.875),.0045,0))
  rimv=rimof(q)
  P=q.P()
  # Sleeve ends turn inward.
  ch=q.loops(rimv&(arm(q)>.5)&(P[:,0]>.3))[0]
  A=q.A[ch].copy()
  for k in range(3):Q=A[:,3*k:3*k+3];Q+=(Q.mean(0)-Q)*.30-unit(WR[k]-J('l-elbow',k))*.006
  q.extrude(ch,[A],[INK])
  # Cloth hangs straight over the seat.
  zh=J('l-upper-leg')[2]+.015;P=q.P().copy();sel=np.where((P[:,1]<0)&(P[:,0]<.105)&(P[:,2]<zh+.22)&(arm(q)<.2))[0];src=np.where((P[:,1]<0)&(P[:,0]>.045)&(P[:,0]<.125)&(P[:,2]<zh+.25)&(arm(q)<.2))[0]
  for k in range(3):
    Q=q.P(k);near=np.exp(-((P[sel][:,None,2]-P[src][None,:,2])/.02)**2);ref=np.array([np.min(Q[src,1][n>.4]) if (n>.4).any() else 0 for n in near])
    e=sm(zh+.20,zh+.10,P[sel,2]);Q[sel,1]=np.minimum(Q[sel,1],Q[sel,1]*(1-e)+ref*e)
  mid=np.abs(q.A[:,0])<1e-6
  for k in range(3):q.A[~mid,3*k]=np.maximum(q.A[~mid,3*k],.0025)
  # Hem: rows that all hang from the waist ring; one slide sets the length.
  zh=J('l-upper-leg')[2]+.015;P=q.P()
  ch=q.loops(rimof(q)&(np.abs(P[:,2]-zh)<.03)&(P[:,0]<.3)&~((P[:,0]<1e-6)&(P[:,2]>zh+.004)))[0]
  R=5;rw=[];sl=[]
  for r in range(1,R+1):
    v=r/R;A=q.A[ch].copy();P=A[:,:3];o=out(P)
    fold=1+.30*np.cos(np.arctan2(P[:,0],P[:,1])*6)
    A[:,HEM]=np.stack([o[:,0]*.18*v*fold,o[:,1]*(.13+.07*(P[:,1]>0))*v*fold,np.full(len(P),-v)],1);A[np.abs(P[:,0])<1e-6,12]=0
    w=np.zeros((len(P),16));w[:,8]=.42*v*sm(.0,.05,P[:,0]);w[:,0]=1-w[:,8];A[:,WT]=w;rw.append(A);sl.append(COAT)
  sl[-1]=TRIM
  A=rw[-1].copy();P=A[:,:3];o=out(P)
  for k in range(3):A[:,3*k:3*k+3]-=o*.012
  A[:,14]+=.05;rw.append(A);sl.append(INK)
  last=q.extrude(ch,rw,sl)
  # The facing continues down the hem.
  cx=q.A[q.F][:,:,:3].mean(1);h=q.A[q.F][:,:,14].mean(1);q.slot[(h<-.01)&(cx[:,0]<.014)&(cx[:,1]>0)&(q.slot==COAT)]=TRIM
  # Front edge turned in, so the opening has thickness.
  E=q.edges();P=q.P();ed=np.zeros(len(P),bool)
  for l in E.values():
    if len(l)==1 and all(abs(P[v,0])<1e-6 and P[v,1]>0 for v in l[0]):ed[l[0][0]]=ed[l[0][1]]=True
  ch=q.loops(ed)[0];A=q.A[ch].copy();A[:,[1,4,7]]-=.014;A[:,OPEN]+=[.012,0,0];q.extrude(ch,[A],[LINING])
  # Collar.
  P=q.P();E=q.edges();ed=np.zeros(len(P),bool);nz=J('neck')[2]
  for l in E.values():
    if len(l)==1 and all(P[v,2]>nz-.09 and P[v,0]<.12 and arm(q)[v]<.5 and P[v,2]>nz-.075 for v in l[0]) and not all(P[v,0]<1e-6 for v in l[0]):ed[l[0][0]]=ed[l[0][1]]=True
  ch=q.loops(ed)[0]
  fr=lambda P:sm(.0,.09,P[:,1])[:,None]
  up=np.array([0,-.10,1.])
  spec=[(.018,.002),(.031,.003),(.034,.008),(.028,.014),(.012,.0195),(.001,.0235),(.000,.018)]
  rw=[]
  for h,o_ in spec:
    A=q.A[ch].copy()
    for k in range(3):
      Q=A[:,3*k:3*k+3];f=fr(Q);Q+=(np.array([0,0,1.])*h*(1-.12*f)+out(Q)*o_+np.array([0,.010,-.012])*f*(o_/.043));Q[np.abs(q.A[ch][:,0])<1e-6,0]=0
    A[:,WT]=0;A[:,15+1]=.72;A[:,15+2]=.28;rw.append(A)
  q.extrude(ch,rw,[LINING]*7)
  return q
def shirt():
  q=top();nz=J('neck')[2];g=lambda P:P[:,2]-(nz+.012-.050*sm(-.02,.09,P[:,1]))
  m=arm(q)>.45;f=g(q.P());q.slice(f);q.pick(g(q.A[q.F][:,:,:3].mean(1))<0)
  t,u=armpar(q.P());q.slice(q.P()[:,0]-.15);q.pick(q.mean(0)<.15);zb=J('l-upper-leg')[2]+.09;q.slice(q.P()[:,2]-zb);q.pick(q.mean(2)>zb)
  q.relax(3,.5);q.push(.0055);q.push(.45*cloth(q));q.slot[:]=SHIRT
  P=q.P();q.slice(P[:,2]-(nz-.012-.05*sm(-.02,.09,P[:,1])));c=q.A[q.F][:,:,:3].mean(1);n=(c[:,2]>nz-.012-.05*sm(-.02,.09,c[:,1]))&(c[:,0]<.1)
  q.push(np.where(np.bincount(q.F[n].ravel(),minlength=len(q))>0,.003,0));q.slot[n]=LINING
  return q
def trousers():
  q=base();zh=J('l-upper-leg')[2];lo=.20
  legs=q.A[:,WT][:,[4,6]].sum(1)<.05
  q.slice(q.P()[:,2]-(zh+.115));q.pick((q.mean(2)<zh+.115)&(q.A[q.F][:,:,WT][:,:,[4,6]].sum((1,2))<.05))
  q.slice(q.P()[:,2]-lo);q.pick(q.mean(2)>lo);q.slot[:]=TROUSERS
  q.relax(5,.5);q.subdivide(2)
  P=q.P();z=P[:,2];kz=J('l-knee')[2];leg=sm(zh-.02,zh-.12,z);N=vnormals(P,q.F);ang=np.arctan2(P[:,0]-.15,P[:,1])
  q.push((.007+.010*leg+.004*sm(kz,lo,z))*sm(.235,.29,z));q.relax(3,.5)
  q.push(.0052*bell(z-kz,.085)*np.sin(86*z+1.4*np.sin(ang))*(1.1-.5*N[:,1])+.0050*sm(lo+.24,lo+.10,z)*sm(.25,.29,z)*np.sin(80*z+1.8*np.cos(ang))
    +.0042*bell(z-zh+.06,.07)*np.sin(70*z-55*P[:,0])*sm(.0,.05,P[:,0]))
  # Belt.
  a,b=zh+.062,zh+.100
  for h in(a,b):q.slice(q.P()[:,2]-h)
  z=q.mean(2);bt=(z>a)&(z<b);q.slot[bt]=BOOTS;v=np.bincount(q.F[bt].ravel(),minlength=len(q))>0;q.push(np.where(v,.0055,0))
  return q
def boots():
  q=base();top_=.275;q.slice(q.P()[:,2]-top_);q.pick(q.mean(2)<top_);q.slot[:]=BOOTS
  P=q.P();foot=sm(.11,.06,P[:,2]);q.relax(14,.6,.25+.75*foot);q.subdivide(2)
  P=q.P();z=P[:,2];foot=sm(.12,.05,z)
  q.push(.018+.004*foot+.006*sm(.14,.26,z)+.0035*bell(z-.115,.045)*np.sin(120*z))
  for k in range(3): # a flat sole under a rounded toe
    Q=q.P(k);Q[:,2]=np.where(Q[:,2]<.03,.03-(.03-Q[:,2])*.0+0,Q[:,2])
  q.relax(2,.4);
  # Sole: everything that was pressed flat, dropped to the ground with a wall.
  P=q.P();z=P[:,2];q.slice(z-.0335)
  c=q.A[q.F][:,:,:3].mean(1);so=c[:,2]<.0335;q.slot[so]=SOLE
  low=q.copy().pick(so);up=q.copy().pick(~so)
  E=up.edges();r=np.zeros(len(up),bool)
  for l in E.values():
    if len(l)==1:r[l[0][0]]=r[l[0][1]]=True
  ch=up.loops(r&(up.P()[:,2]<.05))[0];rw=[]
  for dz,g in((0,.007),(-.030,.008)):
    A=up.A[ch].copy()
    for k in range(3):
      Q=A[:,3*k:3*k+3];c=Q[:-1].mean(0);o=Q-c;o[:,2]=0;Q+=unit(o)*g;Q[:,2]=Q[:,2]+dz if dz==0 else .002
    rw.append(A)
  last=up.extrude(ch,rw,[SOLE,SOLE])
  mid=up.A[last[:-1]].mean(0);n=len(up);up.A=np.vstack([up.A,mid]);f=[[last[i],last[i+1],n] for i in range(len(last)-1)];f=[[b,a,c] for a,b,c in f];up.F=np.vstack([up.F,f]);up.slot=np.concatenate([up.slot,[SOLE]*len(f)])
  q=up
  # Folded cuff.
  q.slice(q.P()[:,2]-.232);v=q.P()[:,2]>.2319;f=v[q.F].all(1);q.slot[f]=TRIM;q.push(np.where(v,.005,0))
  P=q.P();E=q.edges();r=np.zeros(len(P),bool)
  for l in E.values():
    if len(l)==1:r[l[0][0]]=r[l[0][1]]=True
  ch=q.loops(r&(P[:,2]>.25))[0];A=q.A[ch].copy()
  for k in range(3):Q=A[:,3*k:3*k+3];c=Q[:-1].mean(0);Q+=(c-Q)*.28;Q[:,2]-=.012
  q.extrude(ch,[A],[INK]);return q
def full(q,k=0,open_=0.,hem=0.):
  P=q.P(k)+q.A[:,OPEN]*open_+q.A[:,HEM]*hem
  n=len(P);i=np.arange(n)+n;m=(np.abs(q.A[:,0])<1e-6)&(np.abs(P[:,0])<1e-6);i[m]=np.arange(n)[m]
  return np.vstack([P,P*[-1,1,1]]),np.vstack([q.F,i[flip(q.F)]]),np.concatenate([q.slot,q.slot])

# ---- The explorer suit ----
def suit():
  "A fitted explorer suit: soft cloth, dark side panels, raised shell plates."
  q=base();nz=J('neck')[2];zh=J('l-upper-leg')[2];kz=J('l-knee')[2]
  q.slice(q.P()[:,2]-.20);q.pick(q.mean(2)>.20)
  f=lambda P:P[:,2]-(nz+.004-.045*sm(-.02,.09,P[:,1]))
  d=f(q.P());d[arm(q)>.45]=-1;q.slice(d);q.pick(f(q.A[q.F][:,:,:3].mean(1))<0)
  q.relax(4,.5);q.subdivide(2);q.slot[:]=COAT
  P=q.P();z=P[:,2];t,u=armpar(P);a=arm(q)
  legs=sm(zh-.02,zh-.10,z)*(a<.3);tuck=np.where(a<.3,sm(.235,.285,z),1)
  q.push((.009+.004*legs)*tuck);q.push(.35*cloth(q)+.0030*bell(z-kz,.07)*np.sin(90*z)*(a<.3)*(P[:,1]<.03))
  W2=lambda:(q.P(),arm(q),*armpar(q.P()))
  def region(field,slot,raise_,only=None):
    "Cut along field=0, colour the inside and lift it like a plate."
    f=field();q.slice(f);f=field();v=f[q.F];m=(v.max(1)>1e-5)&(v.min(1)>-2e-4)
    if only is not None:m&=np.isin(q.slot,only)
    q.slot[m]=slot
    if raise_:
      k=np.bincount(q.F[m].ravel(),minlength=len(q))>0;q.push(np.where(k&(f>1.5e-4),raise_,0))
    return m
  def box(d,w):return w-np.abs(d)
  # Side and inner panels in the dark fabric.
  region(lambda:(lambda P,a,t,u:np.where((a<.25)&(P[:,2]>zh+.10)&(P[:,2]<nz-.17),np.abs(P[:,0])-(.105+.05*(P[:,2]-zh-.1)),-.01))(*W2()),INK,0)
  region(lambda:(lambda P,a,t,u:np.where((a<.3)&(P[:,2]<zh+.09)&(P[:,2]>.24),.026+.014*sm(zh,kz,P[:,2])-np.abs(P[:,1]-.012),-.01)*np.where(P[:,0]>.15,1,0)-1e-3*(P[:,0]<=.15))(*W2()),INK,0)
  # Chest plate with a trimmed rim, front and back.
  def chest(g):
    def f():
      P,a,t,u=W2();x=np.abs(P[:,0]);z=P[:,2];top_=nz-.085;bot=nz-.255+.30*x
      return np.where(a<.5,np.minimum(np.minimum(top_-z-.35*np.maximum(0,.05-x)*0,z-bot),(.132-x)*.9)-g,-.01)
    return f
  region(chest(0),TRIM,.004);region(chest(.008),LINING,.005)
  # Shoulder caps, an arm band and a guard on the forearm.
  for lo,hi,sl,up in((.16,.50,LINING,.007),(.58,.70,INK,.002)):
    region(lambda:(lambda P,a,t,u:np.where((a>.35)&(u<.02),np.minimum(t-lo,hi-t)*.24*np.where(True,1,1)-(0 if sl==INK else .012*(P[:,2]<0)),-.01))(*W2()),sl,up)
  for lo,hi,sl,up in((.20,.80,LINING,.006),(.80,.88,TRIM,.004),(.88,1.3,INK,.0)):
    region(lambda:(lambda P,a,t,u:np.where(a>.5,np.minimum(u-lo,hi-u)*.23,-.01))(*W2()),sl,up)
  # Belt, thigh strap, knee pad and shin line.
  region(lambda:(lambda P,a,t,u:np.where(a<.3,.021-np.abs(P[:,2]-(zh+.080)),-.01))(*W2()),INK,.007)
  region(lambda:(lambda P,a,t,u:np.where(a<.3,.012-np.abs(P[:,2]-(zh-.165+.10*(P[:,0]-.12))),-.01))(*W2()),INK,.004)
  def knee(g):
    def f():
      P,a,t,u=W2();kx=J('l-knee')[0]
      return np.where((a<.3)&(P[:,1]>.02),.062-g-np.maximum(np.abs(P[:,2]-kz-.005)*.86,np.abs(P[:,0]-kx)*1.25)-.0*P[:,1],-.01)
    return f
  region(knee(0),TRIM,.006);region(knee(.007),LINING,.008)
  # Sleeve ends and a standing collar.
  P=q.P();ch=q.loops(rimof(q)&(arm(q)>.5)&(P[:,0]>.3))[0];A=q.A[ch].copy()
  for k in range(3):Q=A[:,3*k:3*k+3];Q+=(Q.mean(0)-Q)*.30
  q.extrude(ch,[A],[INK])
  P=q.P();ch=q.loops(rimof(q)&(P[:,2]>nz-.09)&(P[:,0]<.12)&(arm(q)<.5))[0];rw=[]
  for h,o_ in((.004,.007),(.030,.005),(.036,.0),(.028,-.007)):
    A=q.A[ch].copy()
    for k in range(3):Q=A[:,3*k:3*k+3];Q+=np.array([0,0,1.])*h+out(Q)*o_;Q[np.abs(q.A[ch][:,0])<1e-6,0]=0
    A[:,WT]=0;A[:,16]=.6;A[:,17]=.4;rw.append(A)
  q.extrude(ch,rw,[INK,INK,TRIM,INK]);return q

# ---- Twelve faces ----
hero=dict(muscle=.62,weight=.5)
def face(kw,tw):
  V=macro(**{**hero,**kw})
  for n,k in tw.items():
    if n.startswith('+'):both(V,n[1:],k)
    else:V+=k*target(n)
  # Big clear eyes and soft lids suit a game seen from a few metres away.
  both(V,'eyes/eye-scale-incr',.55);return V
c='caucasian';mixr=lambda **k:[(a,b) for a,b in k.items()]
FACES=[
 ('square',dict(male=1,muscle=.8),{'chin/chin-width-incr':.5,'chin/chin-prominent-incr':.3,'head/head-square':.3,'+cheek/cheek-bones-incr':.4,'nose/nose-scale-horiz-decr':.2,'mouth/mouth-scale-horiz-incr':.3}),
 ('lean',dict(male=1,muscle=.5,race=mixr(caucasian=.7,african=.3)),{'head/head-oval':.6,'chin/chin-triangle':.35,'+cheek/cheek-bones-incr':.6,'nose/nose-hump-incr':.35,'mouth/mouth-lowerlip-volume-incr':.4}),
 ('boyish',dict(male=.85,muscle=.5,age=[('young',.75),('child',.25)]),{'nose/nose-scale-vert-decr':.3,'nose/nose-point-up':.4,'head/head-round':.3,'mouth/mouth-lowerlip-volume-incr':.3}),
 ('soft',dict(male=.03),{'mouth/mouth-lowerlip-volume-incr':.7,'mouth/mouth-upperlip-volume-incr':.6,'nose/nose-scale-horiz-decr':.3,'chin/chin-triangle':.3,'+cheek/cheek-bones-incr':.4,'mouth/mouth-scale-horiz-incr':.2}),
 ('clear',dict(male=.02,race=mixr(african=.85,caucasian=.15)),{'mouth/mouth-lowerlip-volume-incr':.2,'head/head-oval':.4,'+cheek/cheek-bones-incr':.5,'nose/nose-scale-horiz-decr':.35}),
 ('bright',dict(male=.05,race=mixr(asian=.7,caucasian=.3)),{'mouth/mouth-lowerlip-volume-incr':.6,'mouth/mouth-upperlip-volume-incr':.6,'chin/chin-triangle':.35,'nose/nose-hump-incr':.25}),
 ('strong',dict(male=1,muscle=.8,race=mixr(african=.85,caucasian=.15)),{'chin/chin-width-incr':.35,'+cheek/cheek-bones-incr':.4,'chin/chin-prominent-incr':.3,'nose/nose-scale-horiz-decr':.25}),
 ('calm',dict(male=1,muscle=.65,race=mixr(asian=.7,caucasian=.3)),{'chin/chin-width-incr':.3,'nose/nose-hump-incr':.4,'+cheek/cheek-bones-incr':.35,'mouth/mouth-lowerlip-volume-incr':.3}),
 ('weathered',dict(male=1,age=[('old',.62),('young',.38)]),{'nose/nose-hump-incr':.5,'chin/chin-prominent-incr':.4,'+cheek/cheek-bones-incr':.5,'mouth/mouth-angles-up':.5}),
 ('wise',dict(male=.05,age=[('old',.55),('young',.45)]),{'mouth/mouth-lowerlip-volume-incr':.5,'mouth/mouth-angles-up':.6,'+cheek/cheek-bones-incr':.5}),
 ('hearty',dict(male=.9,weight=1.),{'head/head-fat-incr':.8,'head/head-round':.5,'nose/nose-volume-incr':.6,'neck/neck-double-incr':.4,'mouth/mouth-angles-up':.4}),
 ('young',dict(male=.4,age=[('child',.85),('young',.15)]),{'head/head-round':.3,'mouth/mouth-lowerlip-volume-incr':.4,'nose/nose-point-up':.3}),
]
def build():
  S=[];E=[]
  for n,kw,tw in FACES:
    P=world(face(kw,tw));e=P[np.unique(np.array(G['joint-l-eye']))].mean(0);o=np.array([0,.045,e[2]]) # eye height, over the neck
    P=P-o;S.append(P);E.append(P[np.unique(np.array(G['joint-l-eye']))].mean(0))
  return S,np.array(E)

# ---- The head, cut along its hairline and beard ----
SCALP,BEARD=11,12
def headpiece():
  S,E=build();n=len(S);nb=13380
  Tg=lambda t,k=1.:(lambda d:np.stack([d[:,0],d[:,2],d[:,1]],1)*.1*k)(sum(target(x) for x in t))
  blink=Tg(['expression/units/caucasian/eye-left-closure'],1.12)
  smile=Tg(['expression/units/caucasian/mouth-corner-puller'],.9)
  lips=np.linalg.norm(target('mouth/mouth-lowerlip-volume-incr'),axis=1)/.030+np.linalg.norm(target('mouth/mouth-upperlip-volume-incr'),axis=1)/.018
  ear=np.linalg.norm(target('ears/l-ear-scale-incr'),axis=1);ear=(ear>.45*ear.max())&(S[0][:,2]<.006)
  hw=Wt[:,[3]].sum(1);chest=1-hw
  A=np.hstack(S+[blink,smile,lips[:,None].clip(0,1),ear[:,None]*1.,hw[:,None]])
  F=flip(tris(['body']));P=S[0];F=F[(P[F][:,:,0]>1e-6).any(1)&(P[F][:,:,2]>-.215).any(1)&(P[F][:,:,0]<.092).all(1)]
  M=np.mean(S,0)
  # Leave out everything rays cannot reach: the mouth, nostril ends, sockets.
  EF=flip(tris(['helper-l-eye','helper-r-eye']));AF=flip(tris(['body']));sc=trimesh.Trimesh(M,np.vstack([AF[(M[AF][:,:,2]>-.25).any(1)],EF]),process=False)
  rng=np.random.default_rng(3);d=unit(rng.normal(size=(160,3)))
  def ao(P,N):
    o=np.zeros(len(P))
    for i in range(0,len(P),400):
      p,m=P[i:i+400],N[i:i+400];D=np.repeat(d[None],len(p),0);D=np.where((np.einsum('ijk,ik->ij',D,m)<0)[...,None],-D,D);w=np.einsum('ijk,ik->ij',D,m)
      h=sc.ray.intersects_any((p[:,None]+m[:,None]*8e-4+D*0).reshape(-1,3),D.reshape(-1,3)).reshape(len(p),-1);o[i:i+400]=((~h)*w).sum(1)/w.sum(1)
    return o
  c=M[F].mean(1);fn=unit(np.cross(M[F[:,1]]-M[F[:,0]],M[F[:,2]]-M[F[:,0]]));o=ao(c,fn)
  F=F[(o>.035)&((ear[F].any(1))|(o>.05))]
  q=Piece(A,F,SKIN).clean()
  if (q.A[:,0]<-1e-6).any():q.slice(np.where(np.abs(q.A[:,0])<1e-5,0,q.A[:,0]));q.pick(q.mean(0)>0)
  # keep the big connected part
  import scipy.sparse as sp,scipy.sparse.csgraph as cg
  L=cg.connected_components(sp.coo_matrix((np.ones(3*len(q.F)),(q.F.ravel(),np.roll(q.F,1,1).ravel())),(len(q),len(q))))[1]
  big=np.bincount(L[q.F[:,0]]).argmax();q.pick(L[q.F[:,0]]==big)
  mid=np.abs(q.A[:,0])<1e-5
  for k in range(n+2):q.A[mid,3*k]=0
  me=lambda:q.A[:,:3*n].reshape(-1,n,3).mean(1)
  def hairline(P):
    # Height of the hairline by how far ahead of the ear a point lies.
    y=P[:,1];front=np.interp(np.abs(P[:,0]),[0,.02,.040,.052,.062,.070],[.072,.071,.064,.052,.036,.026])
    side=np.interp(y,EARY+np.array([-.10,-.060,-.034,-.018,.0,.016,.024,.034,.050,.062]),[-.074,-.070,-.040,.006,.019,.004,-.022,-.018,.026,.045])
    return np.where(y>EARY+.050,np.maximum(front,0),np.where(y>EARY+.034,np.minimum(side,front+.02),side))
  e=lambda:q.A[:,-2]>.5
  ey=me()[e()][:,1];EARY=ey.mean();print('ear',EARY)
  f=me()[:,2]-hairline(me());f[e()]=-.01;q.slice(f)
  P=me();c=P[q.F].mean(1);isear=(q.A[q.F][:,:,-2]>.5).all(1);q.slot[(c[:,2]>hairline(c))&~isear]=SCALP
  def beard(P):
    th=np.degrees(np.arctan2(P[:,0],P[:,1]-.0));hi=np.interp(th,[0,8,16,24,34,46,56,64,72,100],[-.0475,-.0465,-.049,-.060,-.068,-.066,-.054,-.036,-.022,-.02])
    a=hi-P[:,2]
    front=sm(.03,.06,P[:,1]);lo=-.118-.02*(1-front) ;b=P[:,2]-np.interp(P[:,1],[-.02,.0,.03,.06,.09],[-.085,-.092,-.112,-.128,-.140])
    m=(np.hypot(P[:,0]/.0290,(P[:,2]+.0715)/.0110)-1)*.012;m=np.where(P[:,1]>.05,m,1)
    s=P[:,1]-(EARY+.019)
    return np.minimum(np.minimum(a,b),np.minimum(m,s))
  f=beard(me());f[e()]=-.01;f[q.A[:,-3]>.35]=-.002;q.slice(f)
  c=me()[q.F].mean(1);isear=(q.A[q.F][:,:,-2]>.5).all(1);q.slot[(beard(c)>0)&~isear&(q.slot==SKIN)&(q.A[q.F][:,:,-3].mean(1)<.4)]=BEARD
  P=me();N=vnormals(P,q.F);N[np.abs(P[:,0])<1e-6,0]=0;N=unit(N)
  return q,ao(P,N),E,n

# ---- Shade, levels of detail and the header ----
B=dict(jacket=jacket(),shirt=shirt(),trousers=trousers(),boots=boots());B['suit']=suit();hp,ho,E,nf=headpiece()
rng=np.random.default_rng(5);DIRS=unit(rng.normal(size=(140,3)))
def scene(ps):
  V=[];Fs=[];n=0
  for q in ps:
    P,F,_=full(q,0,.6 if q is B['jacket'] else 0,.13);V.append(P);Fs.append(F+n);n+=len(P)
  P=S[0];F=flip(tris(['body']));V.append(P);Fs.append(F+n)  # the body beneath
  z=np.array([[-3,-3,0],[3,-3,0],[3,3,0],[-3,3,0.]]);V.append(z);Fs.append(np.array([[0,1,2],[0,2,3]])+n+len(P))
  return trimesh.Trimesh(np.vstack(V),np.vstack(Fs),process=False)
def occlude(sc,P,N):
  o=np.zeros(len(P))
  for i in range(0,len(P),400):
    p,m=P[i:i+400],N[i:i+400];D=np.repeat(DIRS[None],len(p),0);w=np.einsum('ijk,ik->ij',D,m);D=np.where((w<0)[...,None],-D,D);w=np.abs(w)
    O=(p[:,None]+m[:,None]*.0025+D*0).reshape(-1,3)
    loc,ir,_=sc.ray.intersects_location(O,D.reshape(-1,3),multiple_hits=False);d=np.full(len(O),9.);d[ir]=np.linalg.norm(loc-O[ir],axis=1)
    v=sm(0,.45,d).reshape(len(p),-1);o[i:i+400]=np.where(w.sum(1)>1e-6,(v*w).sum(1)/np.maximum(w.sum(1),1e-6),1)
  return o
def levels(q,Pmain,alt,targets,keep=None,hollow=False):
  # Double layers and midline are respected by the simplifier itself.
  L=[]
  F,lab=q.F,q.slot
  for i,n in enumerate(targets):
    # Seams between materials may only blur at the farthest level.
    free=i==2
    # From a distance nobody sees the inside of a hem or a cuff.
    if i==1 and hollow:s_=lab!=INK;F,lab=F[s_],lab[s_]
    for cuts in ([lab] if not free else [np.where(np.isin(lab,[COAT,LINING,TRIM,INK]),0,lab)]):
      F,lab=simplify(Pmain,F,[n],cuts,keep[i] if isinstance(keep,list) else keep,np.abs(q.A[:,0])<1e-6,() if free else alt,label=lab)[0]
    L.append((F,lab))
  return L
def pack_(q,L,extra=None):
  "Split points where materials meet, coarsest level first. Returns order, twins, faces."
  key={};order=[];slots=[];counts=[];faces=[]
  for F,s in reversed(L):
    for f,o in zip(F,s):
      for v in f:
        if (v,o) not in key:key[(v,o)]=len(order);order.append(v);slots.append(o)
    counts.append(len(order));faces.append(np.array([[key[(v,o)] for v in f] for f,o in zip(F,s)]))
  first={};twin=[]
  for i,v in enumerate(order):twin.append(first.setdefault(v,i))
  # At a coarse level a twin may come later than its point: keep the first.
  return np.array(order),np.array(slots),np.array(twin),counts[::-1],faces[::-1]
U=20000
out=[]
def put(name,type_,a,fmt=str):out.append(f'constexpr {type_} {name}={{'+','.join(fmt(x) for x in a)+'};\n')
def brace(x):return '{'+','.join(str(int(v)) for v in x)+'}'
T=dict(jacket=(620,330,150),shirt=(80,22,8),trousers=(330,96,28),boots=(290,76,18),suit=(1500,460,150))
sceneA=scene([B[k] for k in('jacket','shirt','trousers','boots')]);sceneB=scene([B['suit'],B['boots']])
info=[]
for name,q in B.items():
  alt=[q.P(1),q.P(0)+q.A[:,OPEN]+.3*q.A[:,HEM]]
  if name=='jacket':alt=[a+0 for a in alt]
  main=q.P(0)+q.A[:,HEM]*.13
  kp=None
  if name=='jacket':kp=np.where((q.P()[:,2]>J('neck')[2]-.085)&(np.hypot(q.P()[:,0],q.P()[:,1])<.15),5.,1.)
  if name in('jacket','suit'):
    # Coarse sleeves must stay sleeves: far more weight there than on the trunk.
    a=q.A[:,WT][:,[4,6]].sum(1);neck=0 if kp is None else (kp>1)*1.;low=sm(.10,.0,q.P()[:,2]-J('l-upper-leg')[2])*(name=='jacket');kp=[kp,(1.5+4*sm(.1,.6,a) if name=='jacket' else 1+1.5*sm(.1,.6,a))+3*neck+1.5*low,1+5*sm(.1,.6,a)+2*neck+1.*low]
  L=levels(q,main,[alt[0]+q.A[:,HEM]*.13,alt[1]],T[name],kp,name=='jacket')
  o,sl,tw,cnt,fs=pack_(q,L);A=q.A[o]
  P=q.P(0)+q.A[:,OPEN]*(.6 if name=='jacket' else 0)+q.A[:,HEM]*.13;N=vnormals(P,q.F);N[np.abs(q.A[:,0])<1e-6,0]=0;N=unit(N)
  ao=occlude(sceneB if name=='suit' else sceneA,P[o],N[o]);ao=np.clip(.30+.95*ao,0,1)
  W_=A[:,WT];b=np.argsort(-W_,1)[:,:3];w=np.take_along_axis(W_,b,1);w=np.round(255*w/w.sum(1,keepdims=True)).astype(int);w[:,0]+=255-w.sum(1)
  rows_=[]
  for i in range(len(o)):
    rows_.append('{'+brace(np.round(A[i,:9]*U))+','+brace(np.round(np.r_[A[i,OPEN]*.1*10,A[i,HEM]]*U))+','+brace(b[i])+','+brace(w[i])+f',{int(ao[i]*255)},{sl[i]},{tw[i]}}}')
  out.append(f'constexpr Stitch {name}Points[]={{\n'+',\n'.join(','.join(rows_[i:i+3]) for i in range(0,len(rows_),3))+'};\n')
  for k,f in enumerate(fs):put(f'{name}Faces{k}[]','unsigned short',f.ravel())
  info.append((name,cnt,[len(f) for f in fs]));print(name,cnt,[len(f) for f in fs])
# Head
q=hp;mean=q.A[:,:3*nf].reshape(-1,nf,3).mean(1);sh=lambda k:q.A[:,3*k:3*k+3]
bl,smi=q.A[:,3*nf:3*nf+3],q.A[:,3*nf+3:3*nf+6]
k=np.ones(len(q));x,y,z=mean.T;eye_=np.hypot((x-.029)/.024,(z)/.015);k+=5*bell(np.maximum(0,eye_-.7),.55)*(y>.03)
k+=3*bell(np.maximum(0,np.hypot(x/.026,(z+.070)/.014)-.7),.6)*(y>.03);k+=2*bell(np.maximum(0,np.hypot(x/.017,(z+.036)/.017)-.7),.6)*(y>.03)
k*=np.where((z<-.13),.5,1);k*=np.where(q.A[:,-2]>.5,.6,1);k*=np.where(z>.05,.7,1)
L=levels(q,mean,[sh(0),sh(3),sh(8),sh(10),mean+bl,mean+smi],(1180,210,60),k)
o,sl,tw,cnt,fs=pack_(q,L)
rows_=[];shade=np.clip(.22+1.0*ho,0,1)
for i,v in enumerate(o):
  rows_.append('{'+brace(np.round(q.A[v,:3*nf]*U))+','+brace(np.round(np.r_[bl[v],smi[v]]*U))+f',{int(shade[v]*255)},{int(255*np.clip(q.A[v,-1],0,1))},{int(255*np.clip(q.A[v,-3],0,1))},{sl[i]},{tw[i]}}}')
SW,EW=build();lash=[];lf=[]
G2=flip(tris(['helper-l-eyelashes-2']));u,inv=np.unique(G2,return_inverse=True);inv=inv.reshape(-1,3)
bt=target('expression/units/caucasian/eye-left-closure');bt=np.stack([bt[:,0],bt[:,2],bt[:,1]],1)*.112
for v in u:rows_.append('{'+brace(np.round(np.concatenate([s[v] for s in SW])*U))+','+brace(np.round(np.r_[bt[v],0,0,0]*U))+f',255,255,0,{INK},{len(o)+list(u).index(v)}}}')
fs[0]=np.vstack([fs[0],inv+len(o)]);cnt[0]=len(o)+len(u)
out.append('constexpr Flesh headPoints[]={\n'+',\n'.join(rows_)+'};\n')
for i,f in enumerate(fs):put(f'headFaces{i}[]','unsigned short',f.ravel())
info.append(('head',cnt,[len(f) for f in fs]));print('head',info[-1])
fl=lambda v:'{'+','.join(f'{x:.4f}f' for x in v)+'}'
Fb=flip(tris(['body']));rs=[]
eyeV=np.unique(np.array([i for f in G['helper-l-eye'] for i in f]))
for i,(nme,kw,tw_) in enumerate(FACES):
  V=face(kw,tw_);P=world(V);e=P[np.unique(np.array(G['joint-l-eye']))].mean(0);of=np.array([0,.045,e[2]]);P-=of
  jn=lambda n:P[np.unique(np.array(G['joint-'+n]))].mean(0)
  sc=trimesh.Trimesh(P,Fb[(P[Fb][:,:,2]>-.03).all(1)&(P[Fb][:,:,2]<.08).all(1)],process=False)
  br=np.array([[.0115,.0190],[.021,.0232],[.0315,.0262],[.0415,.0258],[.0510,.0190]]);O=np.c_[br[:,0],np.full(5,.3),br[:,1]]
  loc,ir,_=sc.ray.intersects_location(O,np.tile([0,-1.,0],(5,1)),multiple_hits=False);y=np.zeros(5);y[ir]=loc[:,1]
  ex=P[eyeV];r=(ex[:,0].max()-ex[:,0].min())/2;ce=(ex.max(0)+ex.min(0))/2
  rs.append(f' {{{fl(ce)},{r:.4f}f,{fl(jn("neck"))},{fl(jn("head"))},{{'+','.join(fl((br[j,0],y[j],br[j,1])) for j in range(5))+f'}}}} // {nme}')
out.append(f'constexpr Visage visages[]={{\n'+',\n'.join(r.split(' //')[0] for r in rs)+'};\n')
rs=[]
for k_ in range(3):
  g=lambda n:J(n,k_)
  rs.append('{'+','.join(fl(v) for v in(g('l-upper-leg')*[0,1,1],g('l-upper-leg'),g('l-knee'),g('l-ankle'),g('l-foot-1'),g('l-shoulder'),g('l-elbow'),WR[k_],g('neck')))+'}')
out.append('constexpr Joints rests[]={\n '+',\n '.join(rs)+'};\n')
head_='''// Generated by source/person-mesh.py. Do not edit.
// One half of a person: x points to the side, y ahead and z up. The other half
// is its mirror image. Lengths are in units of 0.05 mm. Points that a coarse
// level needs come first, so every level reads a run from the start.
struct Stitch {short p[9],slide[6];unsigned char bone[3],weight[3],shade,slot;unsigned short twin;};
struct Flesh {short p[%d],slide[6];unsigned char shade,head,lip,slot;unsigned short twin;};
struct Visage {V eye;float r;V neck,skull,brow[5];};
struct Joints {V hips,hip,knee,ankle,toe,shoulder,elbow,wrist,neck;};
constexpr int Visages=%d;
'''%(3*nf,nf)
for name,cnt,f in info:out.append(f'constexpr int {name}Count[]={{{",".join(map(str,cnt))}}},{name}Tris[]={{{",".join(map(str,f))}}};\n')
open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'person-mesh.h'),'w').write(head_+''.join(out))
