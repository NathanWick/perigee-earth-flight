"""Prepare the two-scale geographic line index and Phoenix relief.
Cache files in /tmp or pass a data directory as the first argument.
Natural Earth public domain 10m rivers_lake_centerlines. Census TIGER/Line 2024
04013 roads and linearwater. Terrarium elevation tiles via AWS Open Data.
"""
from pathlib import Path
import sys,math,shapefile,struct,collections,gzip
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import map_coordinates
from shapely.geometry import LineString
from shapely import get_parts,clip_by_rect
base=Path(sys.argv[1] if len(sys.argv)>1 else '/tmp')
out=Path('public')
rad=math.pi/180
lat,lon=33.3100,-111.7462
dy=rad*6371000
dx=dy*math.cos(lat*rad)
west,south=-90112,-40960
east,north=west+131072,south+131072
tiles=np.vstack([np.hstack([np.asarray(Image.open(base/f'az/{x}-{y}.png'),dtype=float)[:,:,:3] for x in range(190,197)]) for y in range(408,414)])
z=tiles[:,:,0]*256+tiles[:,:,1]+tiles[:,:,2]/256-32768
j,i=np.indices((1024,1024))
X=(i+.5)*128+west;Y=(j+.5)*128+south
u=((lon+X/dx+180)/360*1024-190)*256-.5
v=((1-np.arcsinh(np.tan((lat+Y/dy)*rad))/np.pi)*512-408)*256-.5
dem=map_coordinates(z,[v,u],order=1,mode='nearest')
print('Gilbert ref',dem[320,704], 'range',dem.min(),dem.max(),flush=True)
zz=np.clip(np.rint(dem/8),0,255).astype(np.uint8)
world=Image.new('L',(2048,1536));wide=ImageDraw.Draw(world)
water=Image.new('L',(4096,4096));roads=Image.new('L',(4096,4096))
pens=[ImageDraw.Draw(p) for p in [water,roads]]
segments=[];bins=collections.defaultdict(list); totals=collections.Counter();labels={}
def add(x,y,a,b,r,local):
 x,y,a,b=map(round,(x,y,a,b))
 if a==x and b==y:return
 if abs(a-x)>2e6:return
 # Bound the number of spurious cells on long diagonals.
 tile=256 if local else 16384
 if max(abs(a-x),abs(b-y))>tile*2:
  u,v=(x+a)*.5,(y+b)*.5
  add(x,y,u,v,r,local);add(u,v,a,b,r,local);return
 if r>0:
  wide.line([((lon+u/dx+180)*2048/360,(90-lat-v/dy)*1536/180) for u,v in [(x,y),(a,b)]],min(255,70+r))
 idx=len(segments);segments.append((x,y,a,b,r))
 pad=abs(r)+(14 if r<0 else 1950 if not local else 130)
 for i in range((min(x,a)-pad)//tile,(max(x,a)+pad)//tile+1):
  for j in range((min(y,b)-pad)//tile,(max(y,b)+pad)//tile+1):
   key=(i+2048)+4096*(j+2048)+(1<<25)*local
   bins[key].append(idx)
 if local or min(x,a)<east and max(x,a)>west and min(y,b)<north and max(y,b)>south:
  pens[int(r<0)].line([((x-west)/32,(y-south)/32),((a-west)/32,(b-south)/32)],min(255,round(abs(r)*16)),max(1,round(abs(r)/16)))
def emit(points,r,local):
 for p,q in zip(points,points[1:]):add(*p,*q,r,local)
def paths(obj):
 for i,j in zip(obj.parts,list(obj.parts[1:])+[len(obj.points)]):
  if j-i>=2:yield LineString([((x-lon)*dx,(y-lat)*dy) for x,y,*_ in obj.points[i:j]])
def load(file):return shapefile.Reader(str(base/(file+'.zip'))).iterShapeRecords()
import runoff
fields=runoff.relief(base)
for f in load('rivers'):
 name=f.record.name
 r=int(max(38,165-14*int(f.record.scalerank)))
 for p in paths(f.shape):
  if name=='Gila' and p.bounds[0]<0:
   from shapely.geometry import box
   p=p.difference(box(west,south,east,north))
  for l in get_parts(p):
   if l.is_empty:continue
   pts=list(l.simplify(110 if name=='Colorado' else 205).coords)
   if name in ('Colorado','Bear','Gila','Verde','Green','San Juan','Salt','Little Colorado') and -700000<l.bounds[0]<1350000 and -650000<l.bounds[1]<1500000:
    pts=runoff.bends(pts)
   emit(pts,r,False)
   if name=='Colorado' and l.bounds[0]<0 and l.bounds[2]>-500000:
    labels['Colorado']=min(l.coords,key=lambda v:math.hypot(v[0]+258000,v[1]-35000))
 totals['global']+=1
runoff.feeders(segments,fields,add)
global_end=len(segments)
print('Global',len(segments),labels,flush=True)
for f in load('az-water'):
 name=f.record.FULLNAME
 if not name.endswith(' Riv'):continue
 for p in paths(f.shape):
  for l in get_parts(clip_by_rect(p,west,south,east,north)):
   if l.is_empty or l.geom_type!='LineString':continue
   pts=list(l.simplify(10).coords)
   emit(pts,{'Gila Riv':58,'Salt Riv':49,'Verde Riv':34}.get(name,22),True)
   totals[name]+=1
   center={'Salt Riv':(-18000,13500),'Gila Riv':(-55000,6000),'Verde Riv':(-2500,29000)}.get(name,(0,0))
   labels[name]=min(pts+[labels.get(name,(1e7,1e7))],key=lambda v:math.dist(v,center))
print('Rivers',len(segments),labels,flush=True)
# Secondary gameplay hydrology. Flood only low-relief, enclosed DEM
# contours which intersect a surveyed river, and reject through-valleys.
from scipy.ndimage import label
mapped=np.asarray(water.resize((1024,1024),Image.Resampling.BOX))>0
used=np.zeros_like(mapped)
for level in range(99,49,-1):
 groups,count=label(zz<=level)
 for pool in set(groups[mapped])-{0}:
  basin=groups==pool
  y,x=np.where(basin)
  if not 43<=len(x)<1800 or min(x.min(),y.min())<12 or max(x.max(),y.max())>1011:continue
  if zz[basin].min()<level-2 or used[basin].any() or (mapped&basin).sum()<10:continue
  used|=basin
  # Capsule rows group the wet pixels. One index then serves both the
  # satellite coverage and walking/swimming queries at arbitrary zoom.
  for j in np.unique(y):
   stops=np.flatnonzero(np.diff(np.r_[0,basin[j],0]))
   for a,b in stops.reshape(-1,2):
    add(west+128*a+48,south+128*j+64,west+b*128-48,south+128*j+64,70,True)
  print('Basin',level,len(x),X[y[len(x)//2],x[len(x)//2]],Y[y[len(x)//2],x[len(x)//2]])
# Follow the DEM uphill from mapped channels, then reverse the path.
# Only retain connected, descending mountain tributaries away from towns.
from scipy.ndimage import maximum_filter
occupied=maximum_filter(mapped|used,size=9)
rng=np.random.default_rng(44)
seeds=np.argwhere(mapped & (zz>=54) & (zz<=95))
made=[]
for j,i in rng.permutation(seeds):
 if len(made)>=24:break
 if not(30<i<994 and 30<j<994) or any((i-a)**2+(j-b)**2<60**2 for a,b in made):continue
 steps=[(i,j)]
 x,y=i,j
 for _ in range(32):
  options=[]
  for u in range(x-1,x+2):
   for v in range(y-1,y+2):
    if (u,v) in steps or not (10<u<1013 and 10<v<1013) or occupied[v,u] and len(steps)>6:continue
    climb=int(zz[v,u])-int(zz[y,x])
    if not(0<=climb<=4) or (u-i)**2+(v-j)**2<=(x-i)**2+(y-j)**2:continue
    # Prefer incised flow paths with higher neighbouring banks.
    score=float(zz[v-1:v+2,u-1:u+2].mean())-int(zz[v,u])+.18*climb+rng.random()*.35
    options.append((score,u,v))
  if not options:break
  _,x,y=max(options);steps.append((x,y))
 if len(steps)>=14 and int(zz[y,x])-int(zz[j,i])>=12:
  made.append((i,j))
  # Snap the confluence to the actual centreline, not the raster centre.
  start=(X[j,i],Y[j,i])
  nearest=min((math.hypot(x-start[0],y-start[1]),x,y) for x,y,_,_,r in segments if r>0)
  if nearest[0]>190:continue
  emit([nearest[1:]]+[(X[b,a],Y[b,a]) for a,b in steps[1:]],12,True)
  print('Tributary',len(steps),X[j,i],Y[j,i],X[y,x],Y[y,x])
pools=runoff.lakes(load,add,fields)
runoff.reconnect(load,segments,dem,add)
profiles=runoff.profile(segments,fields,add,pools,dem,labels,global_end)
# Restrict minor roads to the metro grid. Preserve junctions and original street centrelines.
for f in load('roads'):
 kind=f.record.MTFCC
 if kind not in ('S1100','S1200','S1400','S1630'):continue
 if kind=='S1400' and not f.record.FULLNAME:continue
 for p in paths(f.shape):
  if kind=='S1400' and p.length<1600:continue
  for l in get_parts(clip_by_rect(p,west,south,east,north)):
   if l.is_empty or l.geom_type!='LineString':continue
   emit(list(l.simplify(5).coords),{'S1100':-12,'S1200':-9,'S1400':-6,'S1630':-4}[kind],True)
   totals[kind]+=1
print(totals,len(segments),len(bins),flush=True)
# A dense open-addressed lookup eliminates per-vertex allocation.
slots=1<<math.ceil(math.log2(2*len(bins)))
table=np.zeros((slots,3),'<u4');ids=[]
for k,v in bins.items():
 i=((k*2654435761)&0xffffffff)>>(32-int(math.log2(slots)))
 while table[i,0]:i=(i+1)%slots
 table[i]=k,len(ids),len(v);ids.extend(v)
data=struct.pack('<4I',len(segments),slots,len(ids),32-int(math.log2(slots)))+np.asarray(segments,'<i4').tobytes()+table.tobytes()+np.asarray(ids,'<u4').tobytes()
data+=profiles.tobytes()
print('index bytes',len(data),flush=True)
(out/'drainage.bin').write_bytes(gzip.compress(data,6,mtime=0))
Image.merge('RGB',(world,Image.fromarray(fields[0]),Image.fromarray(fields[1]))).save(out/'watershed.png')
Image.merge('RGB',(Image.fromarray(zz),water.resize((1024,1024),Image.Resampling.BOX),roads.resize((1024,1024),Image.Resampling.BOX))).save(out/'district.png')
