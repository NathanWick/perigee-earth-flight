// The kilometre-scale counterpart of advanceChannel. A regional cut is
// far too big to allocate metre tiles. Survey the rim for real, supplied
// river faces, route over the edited bed, and retain a travelling front.
// Neither its clock nor its contact with a river depends on the camera.
namespace regional {
using regions::Stroke;
constexpr int side=regions::side,half=regions::half,total=side*side;
constexpr float g=9.81f;
constexpr float start=.0001f;
// A finite volume of water advances first as a shallow sheet, then
// collects in low ground. Invert the surveyed storage curve once per
// tick, so a connected pool has one horizontal surface at every scale.
constexpr int bands=64;
struct Pool {
 float bottom,step,sheet,spread;
 int gauge,inletX,inletY;
 float capacity[bands+1];
};
Pool pools[regions::limit];
// Closing a local inlet removes the supply, not the water already
// in storage. Keep its surveyed route and clock until it reopens.
bool sealed(const Stroke &s){
 if(!s.end)return false;
 int gauge=pools[s.component].gauge;
 return gauge&&cells[gauge-1].head<=cells[gauge-1].bed;
}
void updateStage(Stroke &s){
 auto &p=pools[s.component];
 s.stage=dry;
 if(s.front>=s.end){s.stage=s.head;return;}
 float remaining=s.end-s.front;
 if(remaining>=s.fill||!p.capacity[bands])return;
 float volume=p.capacity[bands]*(1-remaining/s.fill);
 int k=1;
 while(k<bands&&p.capacity[k]<=volume)k++;
 float delta=p.capacity[k]-p.capacity[k-1];
 s.stage=p.bottom+p.step*(k-1+(delta>0?(volume-p.capacity[k-1])/delta:0));
}
float arrival(const Stroke &s,float x,float y,int k){
 float u=(x-s.x)*half/s.r+half,v=(y-s.y)*half/s.r+half;
 int a=mn(side-2,fl(u)),b=mn(side-2,fl(v)),j=a+side*b;
 auto dist=[&](int t){return s.route[t]?s.route[t]:s.route[k];};
 return mix(mix(dist(j),dist(j+1),u-a),mix(dist(j+side),dist(j+side+1),u-a),v-b);
}
U stamp(float x,float y){
 auto hits=regions::at(x,y);
 U mark=0;
 for(int h=0;h<hits.n;h++){
  const int i=hits[h];
  auto &s=regions::list[i];
  if(!s.end||s.wetStamp<=mark||s.distance2(x,y)>sq(s.r))continue;
  int k=s.connected(x,y);
  if(k>=0&&(s.front>=s.end-s.fill||s.front>arrival(s,x,y,k)))mark=s.wetStamp;
 }
 return mark;
}
// The travelling sheet follows the same broad cut used for the route.
// Intersect its absolute waterline with the detailed bed at the query.
// Otherwise a local mound picks up the sheet and a trench pushes it down.
float sheetBed(float x,float y,float ground){
 if(strata::cut(x,y))return baseTerrain(x,y)+regions::offset(x,y,true);
 return ground-(regions::hasRaised?localChange(x,y):sculpt::localOffset(x,y));
}
// Orbital material cache. A negative result is still ahead of the
// front. Zero can leave the work list until the next terrain change.
API(regionWetting) int wetting(float x,float y,U after){
 if(!regions::near(x,y))return 0;
 int pending=0;
 auto hits=regions::at(x,y);
 for(int h=0;h<hits.n;h++){
  const int i=hits[h];
  auto &s=regions::list[i];
  if(!s.end||s.wetStamp<=after||s.distance2(x,y)>=sq(s.r))continue;
  int k=s.connected(x,y);
  if(k<0)continue;
  float age=s.front-arrival(s,x,y,k);
  if(s.front>=s.end||age>=pools[s.component].spread)return 1;
  if(age>0){
   auto &p=pools[s.component];
   float rock=terrainZ(x,y),bed=sheetBed(x,y,rock);
   if(mn(s.head,bed+mn(p.sheet,s.head-bed)*(age/p.spread))>rock+.01f)return 1;
  }
  pending=-1;
 }
 return pending;
}
// The rendering grids can reuse a surveyed path. Always evaluate the
// live clock and head here, exactly as in collision and depth queries.
float columnLevel(const Stroke &s,float age,float ground,float x,float y){
 if(s.front>=s.end)return s.head;
 if(age<=0)return dry;
 auto &p=pools[s.component];
 float bed=sheetBed(x,y,ground);
 float wave=bed+mn(p.sheet,s.head-bed)*mn(1,age/p.spread);
 // A fine channel can have a dry regional grade above the source.
 // Never lift its first sheet above the supplying waterline.
 return mn(s.head,mx(s.stage,wave));
}
float surface(float x,float y,float ground=dry){
 auto hits=regions::at(x,y);
 float level=dry;
 for(int h=0;h<hits.n;h++){
  const int i=hits[h];
  auto &s=regions::list[i];
  if(!s.end||s.distance2(x,y)>=sq(s.r))continue;
  int k=s.connected(x,y);
  if(k<0)continue;
  if(s.front>=s.end){level=mx(level,s.head);continue;}
  float age=s.front-arrival(s,x,y,k);
  if(age<=0)continue;
  if(ground==dry)ground=terrainZ(x,y);
  level=mx(level,columnLevel(s,age,ground,x,y));
 }
 return level;
}
// The arrival gradient points along propagation. Give the moving
// sheet a downhill current, fading to rest once the pool backs up.
V current(float x,float y){
 if(!regions::active||!regions::near(x,y))return {};
 auto hits=regions::at(x,y);
 for(int h=0;h<hits.n;h++){
  const int i=hits[h];
  auto &s=regions::list[i];
  if(s.front>=s.end||s.distance2(x,y)>=sq(s.r)||sealed(s))continue;
  int k=s.connected(x,y);
  if(k<0)continue;
  float age=s.front-arrival(s,x,y,k);
  auto &p=pools[s.component];
  if(age<=0||age>=p.spread+1)continue;
  auto at=[&](int j){return s.route[j]?s.route[j]:s.route[k];};
  float u=(k%side<side-1?at(k+1):at(k))-(k%side?at(k-1):at(k));
  float v=(k<total-side?at(k+side):at(k))-(k>=side?at(k-side):at(k));
  float length=root(u*u+v*v);
  if(length>.00001f){
   float speed=root(g*p.sheet)*mn(1,age/p.spread)*sm(p.spread+1,p.spread,age);
   return V{u,v,0}*(speed/length);
  }
 }
 return {};
}
void schedule(){
 regions::active=0;
 for(int i=0;i<regions::size;i++){
  auto &s=regions::list[i];
  if(s.end)updateStage(s);
  if(s.front<s.end&&!sealed(s))regions::moving[regions::active++]=i;
 }
}
void step(float seconds){
 if(!regions::active||seconds<=0)return;
 int keep=0;bool moved=false;
 for(int i=0;i<regions::active;i++){
  int id=regions::moving[i];auto &s=regions::list[id];
  // A hydraulic path predicts the eventual equilibrium. The first
  // water still has to traverse the metre channel in real time.
  int gauge=pools[s.component].gauge;
  if(gauge&&cells[gauge-1].level<=cells[gauge-1].bed+.001f){
   regions::moving[keep++]=id;continue;
  }
  // An extension of a full basin has only its new storage to fill.
  // Advance the sheet at wave speed first, then spend the inflow on
  // that remaining volume. Split at the transition even on slow frames.
  float advance=mn(seconds,mx(0,s.end-s.fill-s.front));
  s.front=mn(s.end,s.front+advance+(seconds-advance)*s.rate);
  updateStage(s);
  if(s.front<s.end)regions::moving[keep++]=id;
  // A rising surface can move metres between frames. Publish the same
  // step to the camera, local wave vertices and orbital mask.
  s.wetStamp=regions::waterVersion+1;moved=true;
 }
 if(moved){++regions::waterVersion;++epoch;stored=false;}
 regions::active=keep;
}
float bed(float x,float y){
 float soil=land(x,y);
 float z=terrainZ(x,y)-basinDepth(x,y,bankMeter(x,y,soil),soil<.12f);
 if(auto c=lookup(fl(x),fl(y)))z=mx(z,c->top);
 return z;
}
// Start from the channel remaining outside the cut. An internal overlap
// is a transfer, never another copy of the upstream discharge.
struct Source {
 float width,depth,head,pitch;
 int gauge,x,y;
};
Source survey(Stroke &s){
 float pitch=s.r/float(half);
 watershed::Regional scope(pitch>=128);
 memset(s.route,0,total*sizeof(float));
 // Sample more finely around the circumference than in the interior.
 // Don't promote a closed freshwater lake to an inexhaustible inlet.
 float width=0,head=dry,depth=0;
 int inletX=0,inletY=0;
 for(int t=0;t<512;t++){
  float a=t*(TAU/512),u=cos1(a),v=sin1(a),norm=1/root(u*u+v*v);
  u*=norm;v*=norm;
  float x=s.x+s.r*u,y=s.y+s.r*v;
  float w=-shoreDistance(x,y);
  if(w<=.001f||land(x,y)<.12f||!river::running(x,y))continue;
  float h=baseTerrain(x,y);
  // Reject a raised or dewatered mouth. Inward probes prevent a
  // tangential near miss from jumping a dry strip on a coarse lattice.
  float blend=0,edge=0;
  if(reach::near(x,y))h-=reach::at(x,y,blend,edge)*blend*4.25f;
  int local=index(fl(x),fl(y));
  if(local>=0&&cells[local].depth>=0)h=mn(h,cells[local].level);
  if(bed(x,y)>=h-.001f||regions::offset(x,y)<-.1f)continue;
  int j=s.cell(x-u*pitch,y-v*pitch);
  float px=s.x+(j%side-half)*pitch,py=s.y+(j/side-half)*pitch;
  bool open=true;
  for(int n=1;n<=4;n++)if(bed(mix(x,px,.25f*n),mix(y,py,.25f*n))>=h){open=false;break;}
  // Rounding a deep inlet to the nearest survey node can turn a
  // downhill channel into a diagonal across its bank. Check the
  // radial descent, then the submerged turn to the node instead.
  if(!open&&pitch>=128&&w<pitch){
   float ax=x-u*pitch,ay=y-v*pitch;
   open=true;
   for(int n=1;n<=16&&open;n++)
    open=bed(mix(x,ax,n/16.f),mix(y,ay,n/16.f))<h;
   for(int n=1;n<=8&&open;n++)
    open=bed(mix(ax,px,n/8.f),mix(ay,py,n/8.f))<h;
  }
  if(!open||s.ocean[j]==1)continue;
  s.route[j]=start;
  if(w>width){
   width=w;head=h;depth=basinDepth(x,y,-w,false);
   inletX=fl(x);inletY=fl(y);
  }
 }
 s.legacySpeed=root(g*depth)/mn(pitch,2.f)*root(mn(1,4*width/pitch));
 return {width,depth,head,pitch,0,inletX,inletY};
}

// Travel and storage are different constraints. Use the dry-bed shallow
// water front (2 sqrt(g h)), plus kinetic head acquired on the descent.
// Keep the low-head rough-bed estimate. In a deep plunge, retain a
// fraction of the extra potential head over the relaxation length of
// the inlet. A long, flat run loses that energy. Sills still throttle it.
float travel(float length,float from,float to,const Source &src){
 float throat=src.head-mx(from,to);
 float depth=mn(throat,src.depth);
 float head=mx(0,throat-depth);
 float drop=mn(head,6*depth);
 // A short, steep descent into the receiving basin has much less drag
 // than a long shallow reach. Bound extra kinetic head by the fall.
 float grade=head/mx(1,src.pitch*half);
 drop+=.52f*(head-drop)*sm(.08f,.4f,grade);
 float speed=root(g*(4*depth+2*drop));
 // Compress survey distances uniformly across a chain, never by camera
 // altitude or by the resolution of the receiving stroke.
 float scale=mx(1,src.pitch*.5f);
 return length/(scale*speed)*(1+mx(0,to-from)/mx(length,1.f));
}
struct Storage {float low,first,last;};
Storage route(Stroke &s,const Source &src){
 float pitch=s.r/float(half);
 watershed::Regional scope(pitch>=128);
 float z[total];int fifo[total],n=0;
 B queued[total]={};
 auto enqueue=[&](int j){
  if(!queued[j]){queued[j]=1;fifo[n++%total]=j;}
 };
 for(int j=0;j<total;j++){
  int u=j%side-half,v=j/side-half;
  z[j]=sq(u)+sq(v)>sq(half)||s.ocean[j]==1?1e9f:bed(s.x+u*pitch,s.y+v*pitch);
  if(z[j]>=src.head)s.route[j]=0;
  else if(s.route[j])enqueue(j);
 }
 for(int t=0;t<n;t++){
  int j=fifo[t%total];queued[j]=0;
  int x=j%side,y=j/side;
  for(int v=-1;v<=1;v++)for(int u=-1;u<=1;u++){
   if((!u&&!v)||U(x+u)>=side||U(y+v)>=side)continue;
   int k=j+u+v*side;
   if(z[k]>=src.head)continue;
   if(u&&v&&(z[j+u]>=src.head||z[j+v*side]>=src.head))continue;
   float cost=s.route[j]+travel((u&&v?1.414214f:1)*pitch,z[j],z[k],src);
   if(s.route[k]&&s.route[k]<=cost)continue;
   s.route[k]=cost;enqueue(k);
  }
 }
 Storage out={src.head,1e30f,0};
 for(int j=0;j<total;j++)if(s.route[j]){
  out.first=mn(out.first,s.route[j]);out.last=mx(out.last,s.route[j]);
  out.low=mn(out.low,z[j]);
 }
 return out;
}
float capacity(Pool &p,const Source &src,int *ids,int count,float &pendingVolume,float &footprint){
 float area[bands+1]={},initial=0;
 for(int i=0;i<count;i++){
  auto &s=regions::list[ids[i]];
  float pitch=s.r/float(half);
  watershed::Regional scope(pitch>=128);
  for(int j=0;j<total;j++)if(s.route[j]){
   // The finest reachable patch owns storage in the overlap.
   float x=s.x+(j%side-half)*pitch,y=s.y+(j/side-half)*pitch;
   bool owner=true;
   for(int t=0;t<count;t++){
    auto &a=regions::list[ids[t]];
    if((a.r<s.r||(a.r==s.r&&ids[t]<ids[i]))&&a.distance2(x,y)<=sq(a.r)&&a.route[a.cell(x,y)]){
     owner=false;break;
    }
   }
   if(!owner)continue;
   float floor=bed(x,y),depth=mx(0,src.head-floor);
   footprint+=sq(pitch);
   initial+=sq(pitch)*mn(depth,p.sheet);
   if(!s.end||s.front<s.end)pendingVolume+=sq(pitch)*mx(0,depth-p.sheet);
   // Deposit area between adjacent elevation bands. The first moment
   // preserves the full volume even for beds between sample heights.
   float u=mn(bands,mx(0,(floor+p.sheet-p.bottom)/p.step));
   int k=mn(bands-1,fl(u));
   area[k]+=sq(pitch)*(1-(u-k));area[k+1]+=sq(pitch)*(u-k);
  }
 }
 float wet=0;p.capacity[0]=0;
 for(int i=0;i<bands;i++){
  wet+=area[i];p.capacity[i+1]=p.capacity[i]+p.step*wet;
 }
 return initial;
}
// Transfer earliest arrivals through shared, submerged faces. Check the
// segment between the two different lattices, not just the circle bounds.
bool connect(const Stroke &a,Stroke &b,const Source &src){
 if(a.distance2(b.x,b.y)>=sq(a.r+b.r))return false;
 float da=a.r/float(half),db=b.r/float(half);
 watershed::Regional scope(mn(da,db)>=128);
 bool changed=false;
 for(int j=0;j<total;j++){
  int u=j%side-half,v=j/side-half;
  if(sq(u)+sq(v)>sq(half)||b.ocean[j]==1)continue;
  float x=b.x+u*db,y=b.y+v*db;
  if(a.distance2(x,y)>sq(a.r))continue;
  int k=a.cell(x,y);
  if(!a.route[k]||(b.route[j]&&b.route[j]<=a.route[k]))continue;
  float px=a.x+(k%side-half)*da,py=a.y+(k/side-half)*da;
  float lo=bed(px,py),hi=bed(x,y);
  if(mx(lo,hi)>=src.head)continue;
  float cost=a.route[k]+travel(root(sq(px-x)+sq(py-y)),lo,hi,src);
  if(b.route[j]&&b.route[j]<=cost)continue;
  bool open=true;
  for(int t=1;t<4;t++)if(bed(mix(x,px,t*.25f),mix(y,py,t*.25f))>=src.head){open=false;break;}
  if(open){b.route[j]=cost;changed=true;}
 }
 return changed;
}
U surveyVersion=1;
void resolve(){
 ++surveyVersion;
 ++regions::waterVersion;
 const int count=regions::affectedCount;
 if(!count)return;
 int *ids=regions::affected;
 Source src={};
 int queue[regions::cutLimit],n=0;
 B waiting[regions::cutLimit]={};
 Storage store[regions::cutLimit]={};
 int component=ids[0];
 auto enqueue=[&](int j){
  if(!waiting[j]){queue[n++%count]=j;waiting[j]=1;}
 };
 for(int i=0;i<count;i++){
  auto &s=regions::list[ids[i]];
  Source donor=survey(s);
  auto &a=s.inlet;
  if(!donor.width&&a.width&&s.ocean[a.node]!=1){
   s.route[a.node]=start;
   donor={.5f*a.width,a.depth,a.head,donor.pitch,a.gauge+1};
  }
  if(donor.width>0)enqueue(i);
  if(donor.width>src.width)src=donor;
  if(ids[i]<component)component=ids[i];
 }
 for(int t=0;t<n;t++){
  int i=queue[t%count];waiting[i]=0;
  auto &s=regions::list[ids[i]];
  store[i]=route(s,src);
  if(!store[i].last)continue;
  for(int j=0;j<count;j++)if(i!=j&&connect(s,regions::list[ids[j]],src))enqueue(j);
 }
 auto &pool=pools[component];
 float low=src.head,last=0,fill=0,elapsed=0,pendingVolume=0,largest=src.pitch;
 bool extended=false;
 for(int i=0;i<count;i++)if(store[i].last){
  low=mn(low,store[i].low);last=mx(last,store[i].last);
  auto &s=regions::list[ids[i]];
  largest=mx(largest,s.r/float(half));
  elapsed=mx(elapsed,s.front);
  if(s.end&&s.front>=s.end)extended=true;
 }
 if(last){
  // Q = wetted section * gravity-wave velocity. Convert regional
  // storage to the game's accelerated scale once per catchment.
  // A metre throat is a measured section. Convert its two cross-
  // section dimensions and velocity with the same scale as travel.
  // Remember the supplying mouth even for a directly surveyed river.
  // A connected extension can be kilometres from this inlet.
  pool.gauge=src.gauge;pool.inletX=src.x;pool.inletY=src.y;
  float scale=mx(1,src.pitch*(src.gauge?.5f:.245f));
  float rate=2*src.width*src.depth*root(g*src.depth)*scale*scale*scale;
  pool.sheet=src.depth;
  pool.bottom=mn(src.head,low+pool.sheet);
  pool.step=mx(.0001f,(src.head-pool.bottom)/bands);
  float footprint=0;
  float first=capacity(pool,src,ids,count,pendingVolume,footprint);
  // In a mixed-scale catchment the receiving survey may represent
  // much more area per node than the inlet. Compress the two area
  // dimensions for storage time only, bounded by connected area.
  // Keep head, section, travel speed and the actual volume intact.
  float cells=footprint/(.5f*TAU*sq(half*src.pitch));
  rate*=mx(1,mn(cells,sq(largest/src.pitch)));
  pool.spread=mx(.12f,first/rate);
  fill=pool.capacity[bands]/rate;
 }
 for(int i=0;i<count;i++){
  auto &s=regions::list[ids[i]];
  float oldEnd=s.end,oldFill=s.fill;
  s.head=src.head;s.fill=fill;s.component=component;
  s.end=store[i].last?last+pool.spread+fill:0;
  if(!live||!s.end)s.front=s.end;
  else if(!oldEnd){
   // An already-wet neighbour supplies this cut now. Skip only the
   // journey to the first shared sample, never the new dry terrain.
   s.front=mn(elapsed,mx(0,store[i].first-start));
   s.rate=extended&&pendingVolume>0?mx(1,mn(100,pool.capacity[bands]/pendingVolume)):1;
  }
  else if(s.front>=oldEnd)s.front=s.end;
  else if(oldFill>0&&s.front>oldEnd-oldFill)
   s.front=s.end-(oldEnd-s.front)*fill/oldFill;
  s.front=mn(s.front,s.end);
  s.wetStamp=regions::waterVersion;
 }
 schedule();
}
#include "inlet.h"
}
