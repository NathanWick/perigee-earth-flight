"""Refine the v54 drainage survey after compiling terrain with anchors.py.
node source/headwaters.mjs > fields.f32
python3 source/headwaters.py v54.bin fields.f32
Reuses the existing offline survey and maps snowline runoff to downstream
confluences. No route planning or network downloads during gameplay.
"""
import sys, math, heapq, gzip, json, struct
from pathlib import Path
from collections import defaultdict
import numpy as np
from PIL import Image,ImageDraw

raw=gzip.open(sys.argv[1]).read()
t,s,r,k=struct.unpack_from('<4I',raw)
w=(len(raw)-16-20*t-12*s-4*r)//4
assert w==261800 and t==324280
segments=np.frombuffer(raw,'<i4',t*5,16).reshape(-1,5)
levels=np.frombuffer(raw,'<i2',2*w,len(raw)-4*w).reshape(-1,2)
table=np.frombuffer(raw,'<u4',s*3,16+t*20).reshape(-1,3)
refs=np.frombuffer(raw,'<u4',r,16+t*20+s*12)
peaks=json.loads(Path('source/peaks.json').read_text())
unit=math.pi*6371000/180
pins=[(round((lon+111.7462)*unit*math.cos(math.radians(33.31))),round((lat-33.31)*unit)) for _,lat,lon,_ in peaks]
# Remove the two synthetic spurs attached to the survey node inside
# Himalchuli. The summit occupied their former catchment.
root=(18249434,-543969)
assert tuple(segments[216977,:2])==root
cut=range(216977,217025)
valid=np.ones(w,bool);valid[cut.start:cut.stop]=False
# Their previous stem dead-ends two km from the new summit, cutting an
# artificial cliff into its face. Join the replacement at the first low saddle.
valid[[192888,192889,250414,250415]]=False
nodes=segments[:w][valid,:4].reshape(-1,2)
heights=levels[valid].flatten()
step=840
terrain=np.fromfile(sys.argv[2],'<f4').reshape(len(peaks),129,129)
extra=[];zeds=[];routes=[]
for pi,(X,Y) in enumerate(pins):
 z=terrain[pi]
 name,lat,lon,peak=peaks[pi]
 assert abs(z[64,64]-peak)<1
 # Grow a least-cost tree uphill from surveyed valley outlets. Crossing a
 # divide costs more than following a longer route down a lower saddle.
 frontier=[];best={};down={};ends={}
 dist2=(nodes[:,0]-float(X))**2+(nodes[:,1]-float(Y))**2
 for n in np.flatnonzero((dist2<50500**2)&(dist2>11000**2)):
  x,y=map(int,nodes[n]);i=64+round((x-X)/step);j=64+round((y-Y)/step)
  if z[j,i]>1950:continue
  h=int(heights[n]);cost=abs(z[j,i]-h/16)*.7+math.hypot(X+(i-64)*step-x,Y+(j-64)*step-y)*.05
  if cost>=best.get((i,j),1e30):continue
  ends[i,j]=(x,y,h);best[i,j]=cost;heapq.heappush(frontier,(cost,i,j))
 line=max(0,4950-.87*lat*lat)
 start=None
 while frontier:
  cost,i,j=heapq.heappop(frontier)
  if cost>best[i,j]:continue
  if z[j,i]>=line and (i-64)**2+(j-64)**2<7**2:
   start=(i,j);break
  for u in range(i-1,i+2):
   for v in range(j-1,j+2):
    if not(0<=u<=128 and 0<=v<=128) or (i==u and j==v):continue
    above=float(z[v,u]);below=float(z[j,i])
    q=cost+math.hypot(i-u,j-v)*(120+.09*above)+max(0,below-above)*8
    if q>=best.get((u,v),1e30):continue
    best[u,v]=q;down[u,v]=(i,j);heapq.heappush(frontier,(q,u,v))
 assert start,name
 path=[];p=start
 while p in down:
  i,j=p;path.append((X+(i-64)*step,Y+(j-64)*step,float(z[j,i])))
  p=down[p]
 ex,ey,eh=ends[p]
 # Filter stream vertices before selecting sections. Keep a strictly
 # descending hydraulic profile with a shared exact outlet.
 path.append((ex,ey,eh/16))
 pts=[]
 for n,(x,y,h) in enumerate(path):
  if 0<n<len(path)-1:
   x=round((2*x+path[n-1][0]+path[n+1][0])/4)
   y=round((2*y+path[n-1][1]+path[n+1][1])/4)
  # Adjust each knot toward the local thalweg across the direction
  # of flow, staying within its drainage cell.
  if 0<n<len(path)-1:
   u,v=(x-X)/step+64,(y-Y)/step+64
   vx,vy=path[n+1][0]-path[n-1][0],path[n+1][1]-path[n-1][1]
   length=max(1,math.hypot(vx,vy));dx,dy=-vy/length,vx/length
   def height(off):
    f=u+off*dx;g=v+off*dy;i,j=int(f),int(g);f-=i;g-=j
    return (1-g)*((1-f)*z[j,i]+f*z[j,i+1])+g*((1-f)*z[j+1,i]+f*z[j+1,i+1])
   a,b=height(-.85),height(.85)
   drift=max(-.34,min(.34,(a-b)/max(240,2*(a+b-2*height(0)))))
   x+=round(dx*step*drift);y+=round(dy*step*drift)
   h=height(drift)
  pts.append((x,y,h))
 last=len(pts)-1
 ids=sorted(set(round(v) for v in np.linspace(0,last,min(20,last+1))))
 water=[eh/16]
 for n in ids[-2::-1]:
  water.append(max(water[-1]+1,pts[n][2]))
 water=water[::-1]
 for n,(a,b) in enumerate(zip(ids,ids[1:])):
  extra.append((*pts[a][:2],*pts[b][:2],round(8+12*b/last)))
  zeds.append((-round(3*water[n]),eh if b==last else -round(3*water[n+1])))
 routes.append([name,len(extra)-len(ids)+1,len(ids)-1])
 print(name,len(ids)-1,round(water[0]),eh/16)
nw=valid.sum()+len(extra)
assert nw<=262144
lines=np.vstack([segments[:w][valid],extra,segments[w:]]).astype('<i4')
h=np.vstack([levels[valid],zeds]).astype('<i2')
idx=np.arange(t);idx[:w]=np.where(valid,np.cumsum(valid)-1,-1);idx[w:]+=nw-w
bins=defaultdict(list)
for key,start,n in table[table[:,0]>0]:
 bins[int(key)]=[a for a in idx[refs[start:start+n]] if a>=0]
# Repaint only the affected coarse coverage cells. Keep the red channel
# for other regions intact and preserve the climate bands.
im=Image.open('public/watershed.png').convert('RGB')
red,dem,humid=im.split()
pen=ImageDraw.Draw(red)
for n,(x,y,u,v,radius) in enumerate(extra):
 pad=radius+1950
 for a in range((min(x,u)-pad)//16384,(max(x,u)+pad)//16384+1):
  for b in range((min(y,v)-pad)//16384,(max(y,v)+pad)//16384+1):
   bins[a+2048+4096*(b+2048)].append(n+int(valid.sum()))
 coords=[((68.2538+xx/(unit*math.cos(math.radians(33.31))))*2048/360,(56.69-yy/unit)*1536/180) for xx,yy in ((x,y),(u,v))]
 pen.line(coords,70+radius)
Image.merge('RGB',(red,dem,humid)).save('public/watershed.png')
new=np.zeros_like(table);ids=[]
for key,indices in bins.items():
 i=((key*2654435761)&0xffffffff)>>k
 while new[i,0]:i=(i+1)%s
 new[i]=key,len(ids),len(indices);ids.extend(indices)
data=struct.pack('<4I',len(lines),s,len(ids),k)+lines.tobytes()+new.tobytes()+np.array(ids,'<u4').tobytes()+h.tobytes()
print('Index',len(data),'segments',nw)
Path('public/drainage.bin').write_bytes(gzip.compress(data,6,mtime=0))
Path('source/melt.json').write_text(json.dumps([[name,int(valid.sum()+a),n] for name,a,n in routes])+'\n')

