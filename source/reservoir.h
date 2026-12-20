// Inside river. Area by half-metre contour gives a storage curve. The
// clock integrates supply / inundated area once per pool, independent of
// frame rate and of which shoreline is currently in view.
namespace lake {
constexpr int bands=164,limit=65536;
struct Pool {
 float datum,sill,level,initial,area[bands],seconds[bands+1];
 double clock;
 int station;
 bool limited;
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
  return mx(0,when(sill)-clock);
 }
 void tick(float dt){
  if(level>=sill+.14f){level=mx(sill+.14f,level-.55f*dt);return;}
  clock+=dt;
  int i=band(level);
  while(i<bands-1&&seconds[i+1]<clock)i++;
  float u=sat((clock-seconds[i])/(seconds[i+1]-seconds[i]));
  level=mn(sill+.14f,datum+.5f*(i+u));
 }
};
Pool pool[N];int active[N],num;
struct Shelf {int x,y,owner,next;float threshold;};
Shelf shelves[limit];int used,buckets[32768];
// On a breach the fine reach recedes over time. Keep the surrounding
// four-metre contours on that same clock, even if the dam no longer exists.
struct Drawdown{int x,y,next;float level;};
Drawdown tail[limit];int previous,links[32768];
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
// Cache unmodified rock. Edited 8 m tiles are always handled on the
// fine grid, never sampled across a narrow dam at this coarser spacing.
struct Rock {int a,b;float h;bool known;};
// Adjacent contour samples must not evict each other on each stroke.
// A wrapped chart window holds up to a 2 km square of unedited rock.
Rock cache[512][512];
float height(int x,int y){
 auto &r=cache[x&511][y&511];
 if(!r.known||r.a!=x||r.b!=y)r={x,y,baseTerrain(x*4+2,y*4+2),true};
 return r.h;
}
void clear(){
 if(used)memset(buckets,0,sizeof buckets);
 if(previous)memset(links,0,sizeof links);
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
void remember(){
 if(!live){clear();return;}
 if(previous)memset(links,0,sizeof links);
 int saved=previous;previous=0;
 for(int i=0;i<saved;i++){
  auto s=tail[i];retain(s.x,s.y,s.level-recession);
 }
 for(int i=0;i<used;i++){
  auto &s=shelves[i];float z=pool[s.owner].level;
  if(z+.38f>=s.threshold)retain(s.x,s.y,z);
 }
 remaining=recession=0;
 for(int i=0;i<previous;i++)remaining=mx(remaining,tail[i].level-height(tail[i].x,tail[i].y)+2);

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
Seed seeds[limit];
int seedCount,priorTiles;
void rebuild(){
 remember();
 int prior=num;
 bool reuse=used&&tiles==priorTiles;
 priorTiles=tiles;num=0;
 for(int t=0;t<tiles;t++){
  auto &g=meter[t];
  if(g.station<0||(g.station>>6)!=t||g.diverts)continue;
  auto &p=pool[t];
  if(num>=prior||active[num]!=t||p.sill!=g.crest)reuse=false;
  p={};p.datum=g.datum;p.sill=g.crest;p.station=g.station;
  active[num++]=t;
 }
 int n=0;
 if(num)for(int i=0;i<tiles*64;i++){
  auto &s=state[i];if(!s.pool)continue;
  int t=s.pool-1;
  auto &p=pool[t];
  p.admit(mx(cells[i].depth>.001f?cells[i].z:cells[i].bed,s.threshold),1);
  if(!edge(i)||s.threshold>=p.sill-.001f)continue;
  // At most 28 boundary cells per 8 by 8 tile.
  static_assert(28*N<=limit);
  auto &seed=seeds[n];
  if(n>=seedCount||seed.index!=i||seed.owner!=t||seed.via!=s.threshold)reuse=false;
  seed={i,t,s.threshold};++n;
 }
 reuse=reuse&&n==seedCount&&num==prior;
 seedCount=n;
 if(reuse){
  for(int j=0;j<used;j++)pool[shelves[j].owner].admit(shelves[j].threshold,16);
 }else{
  bounds={};
  for(int i=0;i<previous;i++)bounds.include(tail[i].x*4+2,tail[i].y*4+2,4);
  if(used)memset(buckets,0,sizeof buckets);
  used=0;
  for(int j=0;j<n;j++){
   auto &seed=seeds[j];int i=seed.index;
   for(int k=0;k<4;k++)if(neighbour(i,k)<0)
    add((px(i)+dx[k])>>2,(py(i)+dy[k])>>2,seed.via,seed.owner);
  }
  while(queued){
   auto &s=shelves[take()];
   bounds.include(s.x*4+2,s.y*4+2,4);
   pool[s.owner].admit(s.threshold,16);
   for(int k=0;k<4;k++)add(s.x+dx[k],s.y+dy[k],s.threshold,s.owner);
  }
 }
 for(int a=0;a<num;a++){
  int t=active[a];auto &p=pool[t];auto &g=meter[t];
  g.wait=p.prepare(cells[p.station].level);
 }
 for(int t=0;t<tiles;t++){
  auto &g=meter[t];if(g.station<0||g.diverts)continue;
  auto &p=pool[g.station>>6];
  g.wait=meter[g.station>>6].wait;
  for(int i=t*64;i<t*64+64;i++){
   auto &s=state[i];
   if(s.downstream)s.refill=g.wait+refillDelay(mx(0,s.arrival)/10);
  }
 }
}
// Storage can keep filling even after the last one-metre cell settles.
bool filling(){
 for(int j=0;j<num;j++){
  auto &p=pool[active[j]];
  if(ab(p.level-p.sill-.14f)>.0005f)return true;
 }
 return false;
}
void tick(float dt){
 for(int a=0;a<num;a++)pool[active[a]].tick(dt);
 if(previous){
  recession+=dt*.55f;
  if(recession>=remaining){memset(links,0,sizeof links);previous=0;}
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
