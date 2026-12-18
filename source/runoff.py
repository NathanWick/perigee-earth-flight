"""Offline terrain and drainage pass. Distances in the game's metre chart.
Cache AWS Terrarium elevation-tiles-prod/terrarium/4/{x}/{y}.png as
dem45/{x}-{y}.png and Natural Earth 10m lakes as lakes45.zip and 10m rivers_north_america as na45.zip.
"""
import math, heapq
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates,gaussian_filter
from scipy.spatial import cKDTree
from shapely.geometry import LineString, shape
from shapely import get_parts
from collections import defaultdict

dx=math.pi/180*6371000*math.cos(math.radians(33.31))
dy=math.pi/180*6371000
def xy(lon,lat):return round((lon+111.7462)*dx),round((lat-33.31)*dy)
W,H=2048,1536
def uv(x,y):return (68.2538+x/dx)*(W/360)-.5,(56.69-y/dy)*(H/180)-.5
def point(i,j):return xy((i+.5)*360/W-180,90-(j+.5)*180/H)
def clamp(x):return np.clip(x,0,1)
def relief(base):
 cache=base/'dem45'
 dem=np.empty((4096,4096),'f')
 for y in range(16):
  for x in range(16):
   a=np.asarray(Image.open(cache/f'{x}-{y}.png'),dtype=np.float32)
   dem[y*256:y*256+256,x*256:x*256+256]=a[:,:,0]*256+a[:,:,1]+a[:,:,2]/256-32768
 j,i=np.indices((H,W),dtype='f')
 lat=90-(j+.5)*(180/H)
 v=(1-np.arcsinh(np.tan(np.radians(lat.clip(-85,85))))/np.pi)*2048-.5
 h=map_coordinates(dem,[v,i*2+.5],order=1,mode='nearest').clip(0,7400)
 # Preserve a few drainage divides lost when reducing the DEM. Smooth
 # shoulders, no single-texel needles. Display relief is compressed in game.
 for lon,phi,metres in [(-106.445,39.117,4401),(-105.615,40.255,4346),(-111.677,35.346,3851),(86.925,27.988,8849),(-70.011,-32.653,6961),(37.355,-3.067,5895),(-151.007,63.069,6190)]:
  u,w=map(round,uv(*xy(lon,phi)))
  for b in range(w-2,w+3):
   for a in range(u-2,u+3):h[b,a]=max(h[b,a],metres*math.exp(-.31*((a-u)**2+(b-w)**2)))
 # Annual water balance proxy. Wet windward slopes, continental rain
 # shadow, dry subtropical belts and a cold high-elevation reservoir.
 shadow=gaussian_filter(h,(2,5))
 wet=clamp(.7+.3*np.exp(-(lat/12)**2)-.55*np.exp(-((abs(lat)-26)/10)**2)+(h-shadow)*.00046
   +.12*np.sin(i*.022+j*.031)+.08*np.cos(j*.027-i*.037))
 cold=clamp((h-(4950-.87*lat**2))/850+.38)
 runoff=wet*(.27+clamp(h/2100)*.43+.8*cold)
 z=gaussian_filter(h,.57)
 # Steepest descending neighbour. Leave depressions closed, including
 # inland basins. Stop before any periodic wrap across the poles.
 slope=np.zeros_like(z);dest=np.full(h.shape,-1,'i')
 for b in [-1,0,1]:
  for a in [-1,0,1]:
   if not (a or b):continue
   grade=(z-np.roll(z,(-b,-a),(0,1)))/np.hypot(a*np.cos(np.radians(lat)).clip(.22,1)*1.5,b)
   idx=(grade>slope)&(i+a>=0)&(i+a<W)&(j+b>=0)&(j+b<H)
   slope[idx]=grade[idx]
   dest[idx]=((j[idx]+b)*W+i[idx]+a).astype('i')
 # Dry lowlands should receive runoff from uplands. Accumulate in
 # descending height order, so every donor is visited before its receiver.
 q=runoff.ravel().copy();down=dest.ravel();ids=np.flatnonzero(down>=0)
 for src in ids[np.argsort(z.ravel()[ids])[::-1]]:q[down[src]]+=q[src]
 snow=(cold*wet).ravel()
 print('Terrain',h.max(),'D8 cells',len(ids),'snow catchments',np.count_nonzero(snow>.3),flush=True)
 return np.rint(np.sqrt(h*7)).astype('u1'),np.rint(wet*255).astype('u1'),z,down,q,snow

def bends(pts):
 # Refine angular survey joins around the southwest. Preserve every
 # original knot including confluences. Tangents are shared on both sides
 # of a knot and decay to the measured course within at most 650 metres.
 if len(pts)<3:return pts
 out=[pts[0]]
 for left,knot,right in zip(pts,pts[1:],pts[2:]):
  x,y=knot
  d0,d1=math.dist(left,knot),math.dist(right,knot)
  d=min(650,.45*d0,.45*d1)
  if d<65:out.append(knot);continue
  a,b=(x-left[0])/d0,(y-left[1])/d0
  u,v=(right[0]-x)/d1,(right[1]-y)/d1
  if a*u+b*v>.963:out.append(knot);continue
  # Cubic Hermite with averaged derivative through the bend.
  for t in (-1,-.55,-.22,0,.22,.55,1):
   e,f=(a,b) if t<0 else (u,v)
   w=(1-abs(t))**2
   out.append((x+t*d*(e+w*((a+u)*.5-e)),y+t*d*(f+w*((b+v)*.5-f))))
 out.append(pts[-1])
 return out

def feeders(segments,fields,add):
 # Direct high, wet catchments into the nearest mapped valley downstream.
 # The last point is an existing node. Reject uphill joins and duplicates.
 _,_,z,down,q,snow=fields
 points=np.array(list(dict.fromkeys(s[:2] for s in segments if s[4]>0)))
 tree=cKDTree(points)
 starts=np.flatnonzero((snow>.24)&(q>1.2)&(z.ravel()>1850))
 occupied=set();count=0
 valid=np.flatnonzero(z.ravel()>35)
 d=np.full(z.size,np.inf);indices=np.zeros(z.size,dtype=int)
 d[valid],indices[valid]=tree.query(np.column_stack((np.round(((valid%W+.5)*360/W-68.2538)*dx),np.round((56.69-(valid//W+.5)*180/H)*dy))),distance_upper_bound=10500)
 for start in starts[np.argsort(-snow[starts]*q[starts]**.2)]:
  if count>=620:break
  k=start;chain=[]
  while k>=0 and k not in occupied and len(chain)<14:
   y,x=divmod(int(k),W);p=point(x,y)
   if z[y,x]<40 or max(abs(p[0]),abs(p[1]))<175000:break
   dist,id=d[k],indices[k]
   if dist<10500:
    if len(chain)<3:break
    pt=tuple(points[id]);u,v=uv(*pt)
    if z[round(v),round(u)]>z.ravel()[chain[-1]]:break
    path=[point(int(i%W),int(i//W)) for i in chain]+[pt]
    # Corner cutting follows the valley corridor without a staircase.
    bend=[path[0]]
    for a,b in zip(path,path[1:]):
     bend.extend([tuple(.75*i+.25*j for i,j in zip(a,b)),tuple(.25*i+.75*j for i,j in zip(a,b))])
    bend.append(pt)
    for i,(a,b) in enumerate(zip(bend,bend[1:])):
     r=round(min(48,9+math.sqrt(q[chain[min(i//2,len(chain)-1)]])*5))
     add(*a,*b,r,False)
    occupied.update(chain);count+=1;break
   chain.append(k);k=down[k]
 print('Generated snowmelt tributaries',count,flush=True)

def lakes(load,add,fields):
 # Rasterise real shorelines into overlapping horizontal swaths in the
 # spatial index. Store a single water surface per basin, including islands.
 pools=[]
 for f in load('lakes45'):
  name=f.record.name
  if name not in ('Great Salt Lake','Dead Sea','Lake Balkhash','Lake Chad','Lake Urmia','South Aral Sea','North Aral Sea','Lake Mead','Lake Powell','Pyramid Lake','Lago Titicaca','Lake Van','Lake Turkana','Lake Sevan','Lake Winnipeg','Lake Tana','Lake Tahoe','Lake Victoria','Lake Baikal','Lake Tanganyika','Lake Malawi','Lake Nasser','Lake Eyre'):continue
  basin=shape(f.shape.__geo_interface__)
  x,y,a,b=basin.bounds
  # Broad lakes already in the sea mask have a water surface there.
  spacing=320 if name in ('Lake Mead','Lake Powell') else 1440 if (a-x)*(b-y)>4 else 720
  group=[]
  for j in np.arange(y+spacing*.5/dy,b,spacing/dy):
   for row in get_parts(basin.intersection(LineString([(x-.01,j),(a+.01,j)]))):
    if row.is_empty or row.geom_type!='LineString':continue
    left,top=xy(*row.coords[0]);right,_=xy(*row.coords[-1])
    if right-left<spacing*.38:continue
    pad=min(spacing*.36,(right-left)*.4)
    r=round(spacing*.58)
    group.append((left+pad,top,right-pad,top,r))
  if not group:continue
  u,v=uv(*np.array([g[:2] for g in group]).T)
  height=np.percentile(map_coordinates(fields[2],[v,u],order=1),12)
  pools.append((name,group,height))
 print('Lake polygons',len(pools),flush=True)
 return pools

def profile(segments,fields,add,pools,metro,labels,global_end):
 # Build a graph of watercourses. Join nearby split source records and
 # confluences, while keeping unrelated coastal outlets distinct.
 land=np.array(Image.open('public/earth-land.png').convert('L'))
 region=np.array(Image.open('public/basin-land.png').convert('L'))
 def shore(x,y):
  u,v=uv(x,y);u=(u+.5)/W;v=(v+.5)/H
  a=4*(u-148/360);b=3*(v-.1)
  return region[int(b*1024),int(a*1536)] if 0<a<1 and 0<b<1 else land[min(1023,int(v*1024)),int(u*2048)%2048]
 graph=defaultdict(list)
 def link(x,y,a,b,r):
  if r<0:return
  graph[x,y].append((a,b));graph[a,b].append((x,y))
 for seg in segments:link(*seg)
 nodes=list(graph);tree=cKDTree(nodes)
 ends=[p for p in nodes if len(graph[p])==1]
 for p,dist,ix in zip(ends,*tree.query(ends,k=9)):
  if len(graph[p])!=1:continue
  limit=35 if -91000<p[0]<41000 and -41000<p[1]<91000 else 1100
  for d,k in zip(dist[1:],ix[1:]):
   if d>limit:break
   other=nodes[k]
   if other in graph[p] or other in graph[graph[p][0]]:continue
   # Avoid shortcutting sharp bends back onto their own approach.
   if math.dist(graph[p][0],other)<d:continue
   add(*p,*other,35,False);link(*p,*other,35);break
 # Anchor the Colorado delta at the upper Gulf on the game coast mask.
 # This represents its historic drainage course, not present-day discharge.
 mouth=min(graph,key=lambda p:math.dist(p,xy(-115.035,31.966)))
 for lon,lat in [(-115.018,31.852),(-114.962,31.769),(-114.914,31.694),(-114.835,31.57),(-114.728,31.43),(-114.703,31.28),(-114.67,31.11),(-114.65,30.97)]:
  if shore(*mouth)<85:break
  nxt=xy(lon,lat)
  add(*mouth,*nxt,95,False);link(*mouth,*nxt,95);mouth=nxt
 labels['Colorado delta']=mouth
 coords=np.array(list(graph))
 u,v=uv(*coords.T);h=map_coordinates(fields[2],[v,u],order=1,mode='nearest')
 heights=dict(zip(graph,np.maximum(.8,h*.165)))
 for p in graph:
  x,y=p
  if -90112<=x<40960 and -40960<=y<90112:
   heights[p]=max(.165*float(metro[(y+40960)//128,(x+90112)//128]),float(metro[(y+40960)//128,(x+90112)//128])-321)
 # Pick the lowest terminal in each connected basin, preferring real
 # coastal and terminal-lake outlets. Distances do not dictate direction
 # in the input files. Many feature parts are stored in reverse order.
 coast={p for p in graph if len(graph[p])==1 and shore(*p)<110}
 terminal={}
 for name,group,h in pools:
  if name in ('Lake Mead','Lake Powell','Lake Winnipeg','Lake Tahoe','Lake Tana','Lake Victoria','Lake Baikal','Lake Tanganyika','Lake Malawi','Lake Nasser','Lago Titicaca'):continue
  for x,y,a,b,r in group:
   for k in tree.query_ball_point(((x+a)*.5,y),(a-x)*.5+r):
    p=nodes[k]
    if abs(p[1]-y)<=r and len(graph[p])==1:terminal[p]=.165*h
 levels={};parent={};distances={};sources=0;closed=0
 unseen=set(graph)
 for p in graph:
  if p not in unseen:continue
  todo=[p];basin=[];unseen.remove(p)
  while todo:
   v=todo.pop();basin.append(v)
   for b in graph[v]:
    if b in unseen:todo.append(b);unseen.remove(b)
  drains=[b for b in basin if b in coast or b in terminal]
  if not drains:
   closed+=1
   drains=[min((b for b in basin if len(graph[b])==1),default=min(basin,key=heights.get),key=heights.get)]
  queue=[]
  for b in drains:
   distances[b]=0;levels[b]=terminal.get(b,0 if b in coast else heights[b]);heapq.heappush(queue,(0,b))
  order=[]
  while queue:
   d,v=heapq.heappop(queue)
   if d!=distances[v]:continue
   order.append(v)
   for b in graph[v]:
    t=d+math.dist(v,b)
    if t>=distances.get(b,1e30):continue
    distances[b]=t;parent[b]=v;heapq.heappush(queue,(t,b))
  # Limit upstream rise and breach intervening ridges. Each graph
  # node gets ONE height, shared by all tributaries at that confluence.
  for b in reversed(order):
   if b in parent:
    a=parent[b];heights[a]=min(heights[a],heights[b])
  for b in order:
   if b in levels:continue
   a=parent[b];d=math.dist(a,b)
   levels[b]=levels[a]+max(.000008*d,min(.016*d,(heights[b]-levels[a])*min(1,d/8200)))
  sources+=len(basin)
 print('Profile',sources,'nodes',closed,'closed or incomplete components',len(coast),'coastal outlets',len(terminal),'lake ends',flush=True)
 # Reconcile lake centre lines with the pool and use a uniform altitude
 # throughout each horizontal swath.
 surfaces=[]
 for name,group,h in pools:
  ids=set()
  for x,y,a,b,r in group:
   for k in tree.query_ball_point(((x+a)*.5,y),(a-x)*.5+r+200):
    p=nodes[k]
    if abs(p[1]-y)<=r+100:ids.add(p)
  z=min((levels[p] for p in ids),default=.165*h)
  for p in ids:levels[p]=z
  for x,y,a,b,r in group:
   start=len(segments);add(x,y,a,b,r,False)
   for x,y,a,b,r in segments[start:]:levels[x,y]=levels[a,b]=z
  if name in ('Great Salt Lake','Lake Mead','Lake Powell','Dead Sea'):
   x,y,a,b,r=max(group,key=lambda s:s[2]-s[0]);labels[name]=round((x+a)/2),y
 # Propagate backwater levels towards headwaters at submerged junctions.
 for b in sorted(parent,key=distances.get):
  levels[b]=max(levels[parent[b]],levels[b])
 springs(segments,add,graph,parent,levels,fields,coast,tree,global_end,labels)
 # Let a headwater broaden into a river over several reaches, rather
 # than jumping to survey width at the next vertex.
 growth={}
 for p in parent:
  if len(graph[p])!=1 or p in coast or p in terminal or max(map(abs,p))<175000:continue
  start=distances[p]
  while p in parent and start-distances[p]<12000:
   if len(graph[p])>2:break
   a=parent[p]
   growth[p,a]=growth[a,p]=.42+.58*min(1,(start-distances[p])/12000)
   p=a
 grade=0
 for i,(x,y,a,b,r) in enumerate(segments):
  if r<0:break
  start=levels[x,y];end=levels[a,b]
  if abs(start-end)>.01:grade+=1
  if i<global_end and 20<r<160:
   g=growth.get(((x,y),(a,b)),1.)
   if g==1. and any(p in graph and len(graph[p])==1 and p not in terminal and p not in coast for p in ((x,y),(a,b))):g=.42
   if g<1:segments[i]=x,y,a,b,max(15,round(g*r))
  surfaces.append((round(start*16),round(end*16)))
 print('Graded reaches',grade,'water',len(surfaces),'checkpoints',labels,flush=True)
 return np.array(surfaces,dtype='<i2')
def reconnect(load,segments,metro,add):
 # The county linear-water file omits unnamed stretches of braided beds.
 # Anchor missing sections to the survey ends, following low DEM pixels
 # within the approximate Natural Earth valley corridor between each pair.
 def gap(left,right,r,guide=()):
  path=[left,*guide,right]
  last=left
  for p0,p1 in zip(path,path[1:]):
   x,y=p0;a,b=p1
   length=math.dist(p0,p1)
   steps=max(1,math.ceil(length/490))
   for i in range(1,steps+1):
    t=i/steps;u=x+(a-x)*t;v=y+(b-y)*t
    if i!=steps and -89500<u<40400 and -40300<v<89400:
     def score(off):
      m=u-(b-y)*off/length;n=v+(a-x)*off/length
      return metro[int((n+40960)/128),int((m+90112)/128)]+abs(off)*.007+abs(math.dist((m,n),last)-length/steps)*.03,m,n
     _,u,v=min(score(off) for off in range(-512,513,128))
    add(*last,u,v,r,False);last=(u,v)
 # Gila (east to west), confluences, county seams and Yuma.
 gap((40960,-24291),(-31343,-11724),58,[(29830,-29560),(16517,-30472),(-1776,-23463),(-12386,-18234),(-22936,-17148)])
 gap((-52052,7957),(-67693,5290),58,[(-55868,8408),(-57459,8825),(-62447,10249)])
 gap((-90112,103),(-90112,1740),58)
 gap((-90112,-17005),(-89326,-15968),58)
 gap((-90112,-17005),(-88252,-21751),58)
 gap((-88252,-21751),(-87298,-28415),58)
 gap((-90112,-32668),(-90112,-34217),58)
 gap((-261333,-64075),(-263178,-64493),66)
 # Salt River, Verde and Agua Fria.
 for p,q in [((-52052,7957),(-52146,7981)),((-49696,7939),(-47970,8046)),((-47729,8065),(-47612,8070)),((-47510,8075),(-47138,8384)),((-32795,11230),(-32701,11279)),((-32638,11291),(-32584,11291)),((-26769,11983),(-21563,13813)),((-13926,13981),(-14295,14206)),((-7357,17866),(-7051,18163)),((-7046,18169),(-316,19508)),((743,19959),(1013,20532)),((3705,22034),(3768,22084)),((3918,22235),(3953,22260)),((5103,22710),(7297,28187)),((7310,28208),(11199,27133)),((12724,27753),(12785,27675)),((15646,27512),(15734,27498)),((17530,26659),(17688,26693))]:
  gap(p,q,49)
 gap((7310,28208),(7056,34416),34)
 gap((7335,34977),(7437,35096),34)
 gap((7443,35181),(6809,37859),34)
 gap((-54415,15124),(-54479,15284),22)
 gap((-54637,15779),(-54670,15926),22)
 gap((-53201,17962),(-53037,19838),22)
 gap((-53008,19902),(-52970,19970),22)
 # Resume the regional survey east of the last named county reach.
 east=[]
 for f in load('na45'):
  if f.record.name=='Salt' and -113<f.shape.bbox[0]<-110:
   east.extend(xy(lon,lat) for lon,lat in f.shape.points if xy(lon,lat)[0]>20200)
 p=(19694,28443)
 while east:
  v=min(east,key=lambda q:math.dist(p,q))
  if math.dist(p,v)>11000:break
  gap(p,v,42);p=v;east.remove(v)
def springs(segments,add,graph,parent,levels,fields,coast,tree,global_end,labels):
 # At high headwaters, resolve drainage on the game's local relief. Flood
 # outward from a known receiver. The parent chain of a snowy source is its
 # least-spill path back down through the saddles. Two tributaries can share
 # the same lower reach. Keep the regional survey and settled zones intact.
 local=np.array(Image.open('public/uplands.webp'))[:,:,3].astype('f')*5-160
 local=gaussian_filter(local,2,mode='wrap')
 width={}
 for x,y,a,b,r in segments[:global_end]:
  if r>0:width[x,y]=width[a,b]=r
 def eligible(p):
  if p not in width or p not in parent or len(graph[p])!=1 or p in coast or max(map(abs,p))<175000:return False
  u,v=map(round,uv(*p))
  return 0<=v<H and 0<=u<W and fields[2][v,u]>1810 and fields[1][v,u]>65
 high=sorted(filter(eligible,graph),key=lambda p:-levels[p])[:480]
 made=0
 n=51;c=n//2;step=85;seed=c*n+c
 j,i=np.indices((n,n));r=np.hypot(i-c,j-c)
 for p in high:
  x,y=p;drain=parent[p]
  direction=np.array(p)-np.array(drain)
  direction=direction/max(1,np.linalg.norm(direction))
  along=(i-c)*direction[0]+(j-c)*direction[1]
  X=x+(i-c)*step;Y=y+(j-c)*step
  u,v=uv(X,Y)
  macro=map_coordinates(fields[2],[v,u],order=1,mode='nearest')
  height=macro*.165+map_coordinates(local,[Y/16,X/16],order=1,mode='grid-wrap')*.79
  # Keep sources high, away from existing channels and on the upstream side.
  score=height+(along-r)*4+along*4
  possible=(along>r*.15)&(r>12)&(r<c)
  picks=[]
  for _ in range(2):
   k=int(np.argmax(np.where(possible,score,-1.e8)))
   if not possible.flat[k]:break
   picks.append(k)
   possible&=((i-k%n)**2+(j-k//n)**2)>19**2
  if not picks:continue
  h=height.ravel().tolist();best=[1.e12]*(n*n);links={};best[seed]=levels[p]
  todo=[(levels[p],seed)]
  while todo:
   spill,k=heapq.heappop(todo)
   if spill!=best[k]:continue
   if k//n in (0,n-1) or k%n in (0,n-1):continue
   for off in (-1,1,n,-n,n-1,n+1,1-n,-n-1):
    t=k+off
    if along.flat[t]<-1:continue
    cost=max(spill,h[t])+(.65 if abs(off) in (1,n) else .93)+max(0,h[k]-h[t])*.22
    if cost<best[t]:
     best[t]=cost;links[t]=k;heapq.heappush(todo,(cost,t))
  nodes={seed:p}
  for pick in picks:
   line=[];k=pick
   while k not in nodes and k in links:
    line.append(k);k=links[k]
   if k not in nodes or len(line)<4:continue
   line=line[::-1];start=nodes[k]
   raw=np.array([start]+[(X.flat[a],Y.flat[a]) for a in line],dtype=float)
   raw[1:-1]=(raw[:-2]+2*raw[1:-1]+raw[2:])*.25
   if np.min(tree.query(raw[4:])[0])<145:continue
   # Round the last few metres into the receiver. Keep the junction fixed,
   # and avoid a right-angle hook even when the spill path arrives sideways.
   if k==seed:
    end=min(5,len(line))
    endpt=raw[end].copy()
    control=raw[0]+direction*min(175,math.dist(raw[0],endpt)*.50)
    approach=endpt+(raw[end-1]-endpt)*1.35
    for t in range(1,end):
     f=t/end;g=1-f
     raw[t]=g**3*raw[0]+3*g*g*f*control+3*g*f*f*approach+f**3*endpt
   for t in range(1,len(raw)-1):
    if math.dist(raw[t],raw[t-1])<12:raw[t]=(raw[t-1]+raw[t+1])*.5
   last=start
   for l,t in enumerate(line):
    a,b=map(round,raw[l+1])
    if (a,b)==last:continue
    flow=(1-l/len(line))**.78
    rad=max(3,round(2+(min(36,width[p]*.38) if pick==picks[0] else 12)*flow))
    rise=max(.22,min(8,(h[t]-levels[last])*.18))
    levels[a,b]=levels[last]+rise
    add(*last,a,b,rad,False)
    last=nodes[t]=(a,b)
   made+=1
   if p==(548328,788830):labels['Snowmelt']=last
 print('Highland branches',made,flush=True)
