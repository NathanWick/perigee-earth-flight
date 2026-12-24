// Inside river. Area by half-metre contour gives a storage curve. The
// clock integrates supply / inundated area once per pool, independent of
// frame rate and of which shoreline is currently in view.
namespace lake {
constexpr int bands=164,limit=65536;
struct Pool {
 float datum,sill,level,initial,area[bands],seconds[bands+1];
 double clock;
 int station,down;
 bool limited,snap,older;
 float own,hold,brim; // time to fill, time until water arrives
 // While it waits: the water it has, the river still running in, and how
 // long nothing has moved (see stretch.h).
 double volume;float inflow,steady;int mouth;
 int band(float z)const{return int(mn(bands-1,mx(0,fl((z-datum)*2))));}
 void admit(float threshold,float areaM2){area[band(threshold)]+=areaM2;}
 float when(float z)const{
  int j=band(z);
  return mix(seconds[j],seconds[j+1],sat((z-datum)*2-j));
 }
 float prepare(float here){
  float areaM2=0;
  for(int i=0;i<bands;i++){
   areaM2+=area[i];area[i]=areaM2;
   // Accelerated river time. Broader flooded shelves take longer to fill.
   seconds[i+1]=seconds[i]+.5f/mx(.032f,mn(.17f,2300/(12000+areaM2)));
  }
  level=initial=live?mx(datum,here):sill+.14f;
  clock=when(level);
  volume=-1;inflow=steady=0;snap=!live;older=false;
  return own=mx(0,when(brim)-clock);
 }
 void tick(float dt);
};
Pool poolRoom[2][N],*pool=poolRoom[0];int activeRoom[2][N],*active=activeRoom[0],num;
// How far a full pool stands above its lowest pass.
constexpr float over=.14f;
bool again; // a pool fills sooner than expected: tell the river below
void Pool::tick(float dt){
 if(level>=sill+.14f){level=mx(sill+.14f,level-.55f*dt);return;}
 // A taller dam below will drown this one. Wait for its pool to come up.
 if(down>=0&&level>=brim){
  level=mx(level,mn(sill+over,pool[down].level));clock=when(level);return;
 }
 if(hold>0){
  hold-=dt;
  if(hold>0)return;
  // The water is back. Go on filling from here.
  volume=-1;level=mx(level,datum);clock=when(level);
  if(const float left=mx(0,when(brim)-clock);ab(left-own)>.05f){own=left;again=true;}
  return;
 }
 clock+=dt;
 int i=band(level);
 while(i<bands-1&&seconds[i+1]<clock)i++;
 float u=sat((clock-seconds[i])/(seconds[i+1]-seconds[i]));
 level=mn(sill+.14f,datum+.5f*(i+u));
}
struct Shelf {int x,y,owner,next;float threshold;};
constexpr int slots=32768;
Shelf shelfRoom[2][limit],*shelves=shelfRoom[0];int used,bucketRoom[2][slots],*buckets=bucketRoom[0];
// On a breach the fine reach recedes over time. Keep the surrounding
// four-metre contours on that same clock, even if the dam no longer exists.
struct Drawdown{int x,y,next;float level;};
Drawdown tailRoom[2][limit],*tail=tailRoom[0];int previous,linkRoom[2][slots],*links=linkRoom[0];
float recession,remaining;
WaterBounds bounds;
float outgoing(int x,int y){
 if(!previous)return dry;
 for(int i=links[seed(x,y)&32767]-1;i>=0;i=tail[i].next)
  if(tail[i].x==x&&tail[i].y==y)return tail[i].level-recession;
 return dry;
}
// Multiple paths may reach the same shelf. Always admit at the lowest
// connecting contour, even after restacking changes the search order.
int order[limit+1],slot[limit],queued;
void enqueue(int i){
 int j=slot[i];if(!j)j=++queued;
 while(j>1&&shelves[i].threshold<shelves[order[j>>1]].threshold){
  order[j]=order[j>>1];slot[order[j]]=j;j>>=1;
 }
 order[j]=i;slot[i]=j;
}
int take(){
 int i=order[1],tail=order[queued--],k=1;slot[i]=-1;
 if(!queued)return i;
 while(k*2<=queued){
  int j=k*2;
  if(j<queued&&shelves[order[j+1]].threshold<shelves[order[j]].threshold)j++;
  if(shelves[tail].threshold<=shelves[order[j]].threshold)break;
  order[k]=order[j];slot[order[k]]=k;k=j;
 }
 order[k]=tail;slot[tail]=k;return i;
}
int bucket(int x,int y){return seed(x,y)&32767;}
int lookupShelf(int x,int y){
 for(int j=buckets[bucket(x,y)]-1;j>=0;j=shelves[j].next)
  if(shelves[j].x==x&&shelves[j].y==y)return j;
 return -1;
}
// Cache unmodified rock and add the wide strokes, whose dry shoulders have
// no fine tiles. Edited 8 m tiles are always handled on the fine grid,
// never sampled across a narrow dam at this coarser spacing.
struct Rock {int a,b;float h;bool known;};
// Adjacent contour samples must not evict each other on each stroke.
// A wrapped chart window holds up to a 2 km square of unedited rock.
Rock cache[512][512];
float height(int x,int y){
 auto &r=cache[x&511][y&511];
 if(!r.known||r.a!=x||r.b!=y)r={x,y,baseTerrain(x*4+2,y*4+2),true};
 return regions::size?r.h+regions::offset(x*4+2,y*4+2):r.h;
}
// The fine grid knows the lowest pass near the dam. A pool can also find a
// way out far from it, over a low bank or a ridge into the next valley. Walk
// outward in the order the water would rise, until it meets a river, or the
// sea, that lies below the dammed one. The level there is as high as this
// pool can ever stand. Without this it filled that whole valley to its brim.
struct Escape{float level;bool returns;};
struct Front{float level;int x,y;};
Front rim[limit+1];
constexpr int span=1024;
U met[span][span],search;
// Wide strokes added since `strokes`: does one touch ground this test knows?
template<class F>bool disturbed(int strokes,F known){
 if(strokes>regions::size)return true;
 for(int k=strokes;k<regions::size;k++){
  auto &s=regions::list[k];
  if(s.kind>=47)continue;
  if(s.r>400)return true;
  for(int y=(s.y-s.r)>>2;y<=(s.y+s.r)>>2;y++)for(int x=(s.x-s.r)>>2;x<=(s.x+s.r)>>2;x++)
   if(s.distance2(x*4+2,y*4+2)<sq(s.r)&&known(x,y))return true;
 }
 return false;
}
Task<Escape> escape(int size,float crest,float datum,int station,int low){
 // Widening a dam changes neither its lowest pass nor the edge of the grid.
 // Keep the last answer while everything that led to it is the same.
 static struct{U key;int station,strokes,u0,v0;float datum;Escape way;} last;
 const int own=(station>>6)+1;
 U key=__builtin_bit_cast(U,crest)*31+U(tiles);
 co_await eachCell(size,[&](int i){
  if(state[i].pool==own&&state[i].threshold<crest-.001f&&edge(i))
   key=(key^(U(i)*2654435761u+__builtin_bit_cast(U,state[i].threshold)))*16777619u;
 });
 if(search&&last.key==key&&last.station==station&&last.datum==datum&&
    !disturbed(last.strokes,[&](int x,int y){return U(x-last.u0)<U(span)&&U(y-last.v0)<U(span)&&met[x-last.u0][y-last.v0]==search;})){
  last.strokes=regions::size;co_return last.way;
 }
 ++search;
 const int u0=(px(station)>>2)-span/2,v0=(py(station)>>2)-span/2;
 last={key,station,regions::size,u0,v0,datum,{-dry,false}};
 int n=0;
 auto push=[&](int x,int y,float via){
  if(U(x-u0)>=U(span)||U(y-v0)>=U(span)||n==limit)return;
  U &mark=met[x-u0][y-v0];if(mark==search)return;
  mark=search;
  Front f={mx(via,height(x,y)),x,y};
  if(f.level>=crest+over)return;
  int j=++n;
  for(;j>1&&rim[j>>1].level>f.level;j>>=1)rim[j]=rim[j>>1];
  rim[j]=f;
 };
 for(int q=0;q<size;q++)for(int j=0;j<64;j++){
  int i=queue[q]*64+j;
  if(state[i].pool!=own||state[i].threshold>=crest-.001f||!edge(i))continue;
  for(int k=0;k<4;k++)if(neighbour(i,k)<0)push((px(i)+dx[k])>>2,(py(i)+dy[k])>>2,state[i].threshold);
 }
 const auto home=district::at(px(low),py(low)).reach;
 for(int seen=0;n&&seen<limit;seen++){
  if(!(seen&2047))co_await breath();
  Front f=rim[1],end=rim[n--];
  int j=1;
  while(j*2<=n){
   int c=j*2;if(c<n&&rim[c+1].level<rim[c].level)c++;
   if(end.level<=rim[c].level)break;
   rim[j]=rim[c];j=c;
  }
  rim[j]=end;
  float x=f.x*4+2,y=f.y*4+2;
  if(height(f.x,f.y)<datum-.15f){
   if(land(x,y)<.12f)co_return last.way={f.level,false};
   if(running(x,y))co_return last.way={f.level,home>=0&&district::at(x,y).reach==home};
  }
  for(int k=0;k<4;k++){
   int a=f.x+dx[k],b=f.y+dy[k],i=index(a*4+2,b*4+2);
   if(i<0){push(a,b,f.level);continue;}
   // Round the end of the dam and back into its own river.
   if(state[i].side==Outlet&&state[i].downstream&&meter[i>>6].station==station)co_return last.way={f.level,true};
  }
 }
 co_return last.way;
}
void clear(){
 if(used)memset(buckets,0,slots*sizeof(int));
 if(previous)memset(links,0,slots*sizeof(int));
 bounds={};used=num=previous=0;recession=remaining=0;
}
void retain(int x,int y,float level){
 if(level<=height(x,y)-2)return;
 bounds.include(x*4+2,y*4+2,4);
 int &slot=links[bucket(x,y)];
 for(int i=slot-1;i>=0;i=tail[i].next){
  if(tail[i].x!=x||tail[i].y!=y)continue;
  tail[i].level=mx(tail[i].level,level);return;
 }
 if(previous>=limit)return;
 tail[previous]={x,y,slot-1,level};slot=++previous;
}
Task<> remember(){
 if(!live){clear();co_return;}
 if(previous)memset(links,0,slots*sizeof(int));
 int saved=previous;previous=0;
 for(int i=0;i<saved;i++){
  if((i&8191)==8191)co_await breath();
  auto s=tail[i];retain(s.x,s.y,s.level-recession);
 }
 for(int i=0;i<used;i++){
  if((i&8191)==8191)co_await breath();
  auto &s=shelves[i];float z=pool[s.owner].level;
  if(z+.38f>=s.threshold)retain(s.x,s.y,z);
 }
 remaining=recession=0;
 for(int i=0;i<previous;i++){
  if((i&8191)==8191)co_await breath();
  remaining=mx(remaining,tail[i].level-height(tail[i].x,tail[i].y)+2);
 }
}
void add(int x,int y,float via,int owner){
 auto &p=pool[owner];
 if(get(x>>1,y>>1)>=0)return;
 int found=lookupShelf(x,y);
 if(found>=0){
  auto &s=shelves[found];
  if(slot[found]>0&&s.owner==owner&&via<s.threshold){
   s.threshold=mx(via,height(x,y));enqueue(found);
  }
  return;
 }
 if(used>=limit){p.limited=true;return;}
 float z=height(x,y);
 if(z>=p.sill+.14f)return;
 int &h=buckets[bucket(x,y)];
 shelves[used]={x,y,owner,h-1,mx(via,z)};slot[used]=0;enqueue(used);h=++used;
}
// Continue connected contour bands past the metre grid. No coarse sample
// can bridge from one side of a fine edit tile to the other.
// The coarse flood depends only on the fine grid footprint, the
// controlling sill of each pool and its boundary seeds. A stroke in the
// middle of a wall often changes none of those. Compare exact inputs in
// insertion order so tie breaks, multiple pools and limits stay identical.
struct Seed {int index,owner;float via;};
Seed seedRoom[2][28*N],*seeds=seedRoom[0]; // at most 28 boundary cells per 8 by 8 tile
int seedCount,priorTiles,priorStrokes;bool pools;
// A pool waits for every pool above it to spill, on its own grid or further up
// the river. Then the water goes on to the bed below.
float waiting(int t,int depth=0){
 auto &g=meter[t];
 float wait=reach::returns(g.x,g.y);
 if(g.up&&depth<maxJoints)wait=mx(wait,waiting(g.up-1,depth+1));
 pool[t].hold=wait;return wait+pool[t].own;
}
bool supply(){
 bool changed=false;
 for(int a=0;a<num;a++){
  auto &g=meter[active[a]];float wait=waiting(active[a]);
  changed|=ab(wait-g.wait)>.05f;g.wait=wait;
 }
 for(int t=0;t<tiles;t++){
  auto &g=meter[t];if(g.station<0||g.diverts)continue;
  g.wait=meter[g.station>>6].wait;
  for(int i=t*64;i<t*64+64;i++){
   auto &s=state[i];
   if(s.downstream)s.refill=g.wait+refillDelay(mx(0,s.arrival)/10);
  }
 }
 return changed;
}
#include "stretch.h"
// After loading: how long each pool has to wait, from what the save says.
void wait(){
 for(int a=0;a<num;a++){
  auto &p=pool[active[a]];p.own=mx(0,p.when(p.brim)-float(p.clock));
  // Saves from before this rule kept no stage for a pool that waits, only
  // the water itself.
  p.snap=p.level!=p.datum;p.older=!p.snap;p.volume=-1;p.steady=0;
 }
 for(int a=0;a<num;a++)waiting(active[a]);
 carry(0,true);
}
Task<> rebuild(){
 co_await remember();
 co_await breath();
 int prior=num;
 bool reuse=used&&tiles==priorTiles&&!disturbed(priorStrokes,[](int x,int y){return lookupShelf(x,y)>=0;});
 priorTiles=tiles;priorStrokes=regions::size;num=0;
 for(int t=0;t<tiles;t++){
  auto &g=meter[t];
  if(g.station<0||(g.station>>6)!=t||g.diverts)continue;
  auto &p=pool[t];
  if(num>=prior||active[num]!=t||p.sill!=g.crest)reuse=false;
  p={};p.datum=g.datum;p.sill=g.crest;p.brim=g.brim;p.station=g.station;p.down=g.down-1;
  active[num++]=t;
 }
 int n=0;
 if(num||pools)for(int i=0;i<tiles*64;i++){
  if(!(i&8191))co_await breath();
  auto &s=state[i];
  // The new pool starts from what is left of the river.
  if(s.pool&&!s.pooled&&cells[i].depth>.001f&&reach::count)
   if(float lost=reach::drained(px(i),py(i));lost>0)cells[i].level=mx(cells[i].bed,mn(cells[i].level,cells[i].z-lost));
  s.pooled=s.pool>0;s.fresh=s.basin&&!s.caught;s.caught=s.basin>0;
  if(!s.pool)continue;
  int t=s.pool-1;
  auto &p=pool[t];
  p.admit(mx(cells[i].depth>.001f?cells[i].z:cells[i].bed,s.threshold),1);
  if(!edge(i)||s.threshold>=p.sill-.001f)continue;
  auto &seed=seeds[n];
  if(n>=seedCount||seed.index!=i||seed.owner!=t||seed.via!=s.threshold)reuse=false;
  seed={i,t,s.threshold};++n;
 }
 pools=num>0;
 co_await survey();
 co_await breath();
 reuse=reuse&&n==seedCount&&num==prior;
 seedCount=n;
 if(reuse){
  for(int j=0;j<used;j++)pool[shelves[j].owner].admit(shelves[j].threshold,16);
 }else{
  bounds={};
  for(int i=0;i<previous;i++)bounds.include(tail[i].x*4+2,tail[i].y*4+2,4);
  if(used)memset(buckets,0,slots*sizeof(int));
  used=0;
  for(int j=0;j<n;j++){
   auto &seed=seeds[j];int i=seed.index;
   for(int k=0;k<4;k++)if(neighbour(i,k)<0)
    add((px(i)+dx[k])>>2,(py(i)+dy[k])>>2,seed.via,seed.owner);
  }
  for(int n=0;queued;n++){
   if(!(n&2047))co_await breath();
   auto &s=shelves[take()];
   bounds.include(s.x*4+2,s.y*4+2,4);
   pool[s.owner].admit(s.threshold,16);
   for(int k=0;k<4;k++)add(s.x+dx[k],s.y+dy[k],s.threshold,s.owner);
  }
 }
 for(int a=0;a<num;a++){
  int t=active[a];auto &p=pool[t];auto &g=meter[t];
  p.prepare(cells[p.station].level);
 }
 supply();
}
// Storage can keep filling even after the last one-metre cell settles.
bool filling(){
 for(int j=0;j<num;j++){
  auto &p=pool[active[j]];
  if(p.hold>0?p.steady<=5:ab(p.level-p.sill-.14f)>.0005f)return true;
 }
 return false;
}
void tick(float dt){
 for(int a=0;a<num;a++)pool[active[a]].tick(dt);
 carry(dt);
 if(previous){
  recession+=dt*.55f;
  if(recession>=remaining){memset(links,0,slots*sizeof(int));previous=0;}
 }
}
float surface(float x,float y){
 if((!used&&!previous)||!bounds.overlaps(x,y,0))return dry;
 int u=int(fl(x))>>2,v=int(fl(y))>>2;
 float old=outgoing(u,v);
 int j=lookupShelf(u,v);
 if(j<0)return old;
 auto &s=shelves[j];float z=pool[s.owner].level;
 return z+.38f>=s.threshold?mx(old,z):old;
}
API(lakeSize) int shelfCount(){return used;}
API(lakeCrest) float crest(int x,int y){
 update();int t=get(x>>3,y>>3);
 return t<0||meter[t].station<0?0:meter[t].crest-meter[t].datum;
}
API(lakeArea) float area(int x,int y){
 update();int t=get(x>>3,y>>3);
 if(t<0||meter[t].station<0||meter[t].diverts)return 0;
 auto &p=pool[meter[t].station>>6];return p.area[p.band(p.level)];
}
}
