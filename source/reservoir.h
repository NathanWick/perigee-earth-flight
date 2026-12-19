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
Rock cache[65536];
float height(int x,int y){
 auto &r=cache[seed(x,y)&65535];
 if(!r.known||r.a!=x||r.b!=y)r={x,y,baseTerrain(x*4+2,y*4+2),true};
 return r.h;
}
void clear(){if(used)memset(buckets,0,sizeof buckets);used=num=0;}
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
void rebuild(){
 clear();
 for(int t=0;t<tiles;t++){
  auto &g=meter[t];
  if(g.station<0||(g.station>>6)!=t||g.diverts)continue;
  auto &p=pool[t];p={};p.datum=g.datum;p.sill=g.crest;p.station=g.station;
  active[num++]=t;
 }
 if(!num)return;
 for(int i=0;i<tiles*64;i++){
  auto &s=state[i];if(!s.pool)continue;
  int t=s.pool-1;
  auto &p=pool[t];
  p.admit(mx(cells[i].depth>.001f?cells[i].z:cells[i].bed,s.threshold),1);
  if(!edge(i)||s.threshold>=p.sill-.001f)continue;
  for(int k=0;k<4;k++)if(neighbour(i,k)<0)
   add((px(i)+dx[k])>>2,(py(i)+dy[k])>>2,s.threshold,t);
 }
 while(queued){
  auto &s=shelves[take()];
  pool[s.owner].admit(s.threshold,16);
  for(int k=0;k<4;k++)add(s.x+dx[k],s.y+dy[k],s.threshold,s.owner);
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
   if(s.downstream)s.refill=g.wait+mx(0,s.distance-2)/10;
  }
 }
}
void tick(float dt){for(int a=0;a<num;a++)pool[active[a]].tick(dt);}
float surface(float x,float y){
 if(!used)return dry;
 int j=lookupShelf(int(fl(x))>>2,int(fl(y))>>2);
 if(j<0)return dry;
 auto &s=shelves[j];float z=pool[s.owner].level;
 return z+.38f>=s.threshold?z:dry;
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
