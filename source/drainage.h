// A metre grid exists only near soil edits. Rivers and sea have a head.
// A closed surveyed lake instead contributes its original inventory once.
namespace runoff {
using slices::Task;using slices::breath;
// Three wide rivers can each be closed by a hill of 200 m strokes.
constexpr int N=8192;
constexpr float dry=-50000;
// `dirty`: the bed has changed. `stale`: the bed is up to date, the route not.
struct Tile{int x,y,next;bool dirty,seen,wet,core;U stamp;bool bank;int adjacent[4];bool stale;};
struct Node{float z,depth,bed,spill,head,level,next,front;int slot;bool finite,axisKnown;signed char east,north;};
// A new route takes several frames to work out. It is worked out in the second
// room, on a copy, while everybody goes on reading the first (reroute.h).
constexpr int tableSize=8192;
Tile tileRoom[2][N],*tile=tileRoom[0];
Node cellRoom[2][N*64],*cells=cellRoom[0];
int tableRoom[2][tableSize],*table=tableRoom[0];
int tiles,queue[N],heap[N*64+1],len;
bool pending,busy,live;
bool routing; // a route is owed: beds are up to date, heads are not
bool under;   // and it is being worked out in the other room
float waited; // seconds that the rivers have to make up for
void interrupt();void whole();bool recruited(int,int);
// A new routing layout can bring water to a previously dry vertex.
// Ordinary wave ticks only change levels in the existing footprint.
U epoch=1,layout=1;
// Hydraulics and collision always see the live clock. Track the footprint
// of moving water separately so distant work cannot evict the local bed.
struct WaterBounds {
 float west=1e10f,south=1e10f,east=-1e10f,north=-1e10f;
 void include(float x,float y,float pad=0){
  west=mn(west,x-pad);east=mx(east,x+pad);
  south=mn(south,y-pad);north=mx(north,y+pad);
 }
 void merge(const WaterBounds &b){
  west=mn(west,b.west);east=mx(east,b.east);
  south=mn(south,b.south);north=mx(north,b.north);
 }
 bool overlaps(float x,float y,float r)const{
  return r>=0&&x+r>=west&&x-r<=east&&y+r>=south&&y-r<=north;
 }
};
struct WaterView {
 float x,y,r;bool set;
 bool sees(const WaterBounds &b)const{return !set||b.overlaps(x,y,r);}
} observer;
// Counts journal replays, which drop tiles instead of restamping them.
U resets;
WaterBounds fineArea,gridArea;
U remoteTicks;bool fineBehind;
API(waterBedVersion) U bedVersion(){return epoch-remoteTicks;}
void schedule();void update();
int moving[N*64],movingCount;
float remainder;
namespace river {namespace lake{void clear();float surface(float,float);} extern int halo;void init(int);}
namespace reach{void reset();}
#include "surge.h"
#include "boil.h"
namespace passage{extern bool relaxed;extern int frame;
 void reset();void refresh();void settle();int tick();int work();
 bool snapshot();void restore();
 float volume();void clearDose();float mapDepth(int,int);
}
// Kinds of moving water that the player has paused. Pausing keeps every
// level, front and clock where it is, so a save or a later release resumes
// the same event. Edits still route and still displace water at once.
enum Pause {Channels=1,Regions=2,Waves=4,Rivers=8,Floods=16,Passages=32};
int paused;
#include "water-cost.h"
namespace flood{extern int used;void rebed();bool discover(int,int);bool seen();void breach(const regions::Stroke &);}
// Keep a compact footprint for inland edits. Only connected waterways
// need a full hydraulic grid. Cutting into a dormant ditch wakes all of it.
struct Footprint{int x,y,next;bool idle;};
Footprint inland[65536];int buckets[8192],recorded;
bool limited;
int footprint(int x,int y,bool add=false){
 int &b=buckets[seed(x,y)&8191];
 for(int p=b;p;p=inland[p-1].next)
  if(inland[p-1].x==x&&inland[p-1].y==y)return p-1;
 if(!add||recorded==65536)return -1;
 inland[recorded]={x,y,b,true};b=++recorded;return recorded-1;
}
API(flowLimited) int hydraulicLimit(){return limited;}
void reset(){
 interrupt();routing=false;waited=0;
 surge::active=false;boil::stop();passage::reset();reach::reset();river::lake::clear();
 river::halo=0;limited=false;
 if(recorded)memset(buckets,0,sizeof buckets);
 recorded=0;
 if(tiles)memset(table,0,tableSize*sizeof(int));
 ++layout;++resets;gridArea={};tiles=movingCount=0;pending=false;remainder=0;++epoch;
}
constexpr int dx[]={1,-1,0,0},dy[]={0,0,1,-1};
int get(int i,int j,bool add=false){
 int &p=table[seed(i,j)&8191];
 for(int k=p;k;k=tile[k-1].next){
  auto &t=tile[k-1];if(t.x==i&&t.y==j)return k-1;
 }
 if(!add||tiles==N)return -1;
 gridArea.include(i*8+4,j*8+4,6);
 int id=tiles++;tile[id]={i,j,p,true,false,false,0};p=id+1;river::init(id);
 // Tiles live until reset. A new neighbour connects both directions.
 for(int k=0;k<4;k++){
  int other=get(i+dx[k],j+dy[k]);
  tile[id].adjacent[k]=other;
  if(other>=0)tile[other].adjacent[k^1]=id;
 }
 for(int a=0;a<64;a++){auto &n=cells[id*64+a];n.depth=-1;n.front=0;n.level=dry;n.finite=n.axisKnown=false;}
 return id;
}
namespace regional {void resolve();void inlets(int size);}
namespace river {bool running(float,float);}
namespace reach {float drained(float x,float y);}
// A hill reaches far past the river it closes. Only its foot in the channel
// and this much of each bank steer the water.
constexpr int bankReach=48;
// Count what a stroke still needs. Later strokes on the same dam share its
// tiles, so they always fit. Leave as much again, up to a thousand tiles,
// for the banks and the spill around it.
bool roomFor(int x,int y,int r){
 int need=0;
 for(int j=(y-r-5)>>3;j<=(y+r+5)>>3;j++)for(int i=(x-r-5)>>3;i<=(x+r+5)>>3;i++)
  if(get(i,j)<0&&shoreDistance(i*8+4,j*8+4)<=bankReach&&++need>N)return false;
 return need+mn(need,1000)<=N-tiles;
}
void regionalChange(int x,int y,int r){
 interrupt();
 regional::resolve();
 // Wake only existing detail within the footprint, without reserving
 // millions of dry metre tiles for a high-altitude brush.
 for(int i=0;i<tiles;i++){
  auto &t=tile[i];
  if(sq(t.x*8+4-x)+sq(t.y*8+4-y)<=sq(r+12))t.dirty=pending=true;
 }
 // A local fill or grade that closes a river needs the same spill,
 // backwater and downstream routing as a wall built one block at a time.
 // Sample at half a tile and bound the footprint before reserving tiles.
 // Regional inundation already owns submerged ground inside a large cut.
 auto &edit=regions::list[regions::size-1];
 if(edit.kind!=44&&!regions::affectedCount){
  bool blocked=false;
  for(int j=-r;j<=r&&!blocked;j+=4)for(int i=-r;i<=r;i+=4){
   if(i*i+j*j>=r*r||!river::running(x+i,y+j))continue;
   float d=basinDepth(x+i,y+j,shoreDistance(x+i,y+j),false);
   if(d>0&&regions::offset(x+i,y+j)>=d){blocked=true;break;}
  }
  if(blocked&&roomFor(x,y,r))changed(x,y,r,bankReach);
 }
 flood::breach(edit);
 if(flood::used)pending=true;
 ++layout;++epoch;
}
void changed(int x,int y,int r,int reach){
 auto beyond=[&](int i,int j){return reach<anyReach&&get(i,j)<0&&shoreDistance(i*8+4,j*8+4)>reach;};
 int left=(x-r-5)>>3,right=(x+r+5)>>3,low=(y-r-5)>>3,high=(y+r+5)>>3;
 bool connected=false;
 for(int j=low;j<=high;j++)for(int i=left;i<=right;i++){
  int u=i*8+4,v=j*8+4;
  if(beyond(i,j))continue;
  if(get(i,j)>=0||recruited(i,j)||land(u,v)<.12f||shoreDistance(u,v)<11||
     river::lake::surface(u,v)>dry)connected=true;
  for(int k=0;k<4&&!connected;k++)if(get(i+dx[k],j+dy[k])>=0||recruited(i+dx[k],j+dy[k]))connected=true;
  if(footprint(i,j,true)<0)connected=true;
 }
 if(!connected){pending|=flood::used!=0;return;}
 interrupt();pending=true;
 int n=0;
 auto activate=[&](int i,int j){
  int b=get(i,j);
  if(b>=0&&!tile[b].core)river::halo--;
  if(b<0)b=get(i,j,true);
  if(b<0){limited=true;return;}
  tile[b].dirty=tile[b].core=true;
  int a=footprint(i,j);
  if(a>=0)inland[a].idle=false;
  queue[n++]=b;
 };
 for(int j=low;j<=high;j++)for(int i=left;i<=right;i++)if(!beyond(i,j))activate(i,j);
 for(int q=0;q<n;q++){
  auto &t=tile[queue[q]];
  for(int k=0;k<4;k++){
   int a=footprint(t.x+dx[k],t.y+dy[k]);
   if(a>=0&&inland[a].idle)activate(inland[a].x,inland[a].y);
  }
 }
}
int index(int x,int y){
 int k=get(x>>3,y>>3);return k<0?-1:k*64+(y&7)*8+(x&7);
}
void touch(int x,int y){
 // Voxel strokes can open a shaft inside a sleeping lake, including
 // a finite pour outside the river grid. Rebuild its hydrostatic groups.
 if((tiles&&index(x,y)>=0)||recruited(x>>3,y>>3)||shoreDistance(x,y)<0)changed(x,y,1);
 else if(flood::used)pending=true;
}

int neighbour(int i,int j){
 int x=(i&7)+dx[j],y=((i>>3)&7)+dy[j];
 if(U(x)<8&&U(y)<8)return (i&~63)+y*8+x;
 int a=tile[i>>6].adjacent[j];return a<0?-1:a*64+(y&7)*8+(x&7);
}
// One indexed heap for both the ascending spill pass and descending
// hydraulic head. Slots are zero when unvisited and negative when settled.
float key(int i,bool high){return high?-cells[i].head:cells[i].spill;}
void put(int i,bool high){
 int k=cells[i].slot;if(!k)k=++len;
 while(k>1&&key(i,high)<key(heap[k/2],high)){
  heap[k]=heap[k/2];cells[heap[k]].slot=k;k/=2;
 }
 heap[k]=i;cells[i].slot=k;
}
int pop(bool high){
 int out=heap[1],p=heap[len--];cells[out].slot=-1;
 if(len){
  int k=1;
  while(2*k<=len){
   int j=2*k;if(j<len&&key(heap[j+1],high)<key(heap[j],high))++j;
   if(key(heap[j],high)>=key(p,high))break;
   heap[k]=heap[j];cells[heap[k]].slot=k;k=j;
  }
  heap[k]=p;cells[p].slot=k;
 }
 return out;
}
// A cut lowers the existing stream with the rock. Only regional routing
// can raise it back to the inlet head. Soil, voxel walls and positive
// stamps displace water above that datum, never raise the source itself.
float localChange(float x,float y){
 float net=regions::offset(x,y);
 return sculpt::localOffset(x,y)+(net-regions::cutDatum(x,y,net));
}
void refresh(int id){
 auto &t=tile[id];t.dirty=false;t.wet=false;
 for(int a=0;a<64;a++){
  int x=t.x*8+(a&7),y=t.y*8+(a>>3);Node &n=cells[id*64+a];
  bool fresh=n.depth<0;
  if(fresh){
   float soil=land(x,y);
   n.depth=basinDepth(x,y,bankMeter(x,y,soil),soil<.12f);
   n.finite=n.depth>0&&soil>=.12f&&flood::discover(x,y);
  }
  float previous=fresh?0:mx(0,n.level-n.bed);
  float shift=regions::offset(x,y);
  float cut=regions::cutDatum(x,y,shift);
  if(fresh||regions::near(x,y))n.z=baseTerrain(x,y)+cut;
  n.bed=n.z+(shift-cut)+sculpt::localOffset(x,y)-n.depth;
  if(auto b=lookup(x,y)){
   if(b->top>b->base)n.bed=mx(n.bed,b->top);
   else if(n.finite)n.bed=mn(n.bed,float(b->top));
   else n.bed+=b->top-b->base;
  }
  if(strata::cut(x,y))n.bed=mn(n.bed,strata::ground(x,y));
  // Keep a waterline, never a column of water glued to a rising bed.
  // When refining a reservoir, inherit the previous coarse stage.
  if(fresh){
   float surface=river::lake::surface(x,y);
   if(n.depth>.001f)surface=mx(surface,n.z-reach::drained(x,y));
   n.level=mx(n.bed,surface);
  }else n.level=mx(n.bed,mn(n.level,n.bed+previous));
  if(n.finite)n.level=n.bed;
  else if(n.depth>.001f)t.wet=true;
 }
}
// A refill from stored head propagates 13/12 as fast as a loss of
// supply. Keep this ratio continuous into the long-distance solver.
constexpr double closureScale=12;
double refillDelay(double transit){return transit*closureScale/(closureScale+1);}
#include "backwater.h"
#include "catchment.h"
Task<> solve(int first){
 int size=1;queue[0]=first;tile[first].seen=true;bool supplied=false;
 for(int q=0;q<size;q++){
  int id=queue[q];auto &t=tile[id];
  if(t.dirty){refresh(id);if(!(q&15))co_await breath();}
  t.stale=false;supplied|=t.wet;
  for(int j=0;j<4;j++){
   int a=get(t.x+dx[j],t.y+dy[j]);
   if(a>=0&&!tile[a].seen){tile[a].seen=true;queue[size++]=a;}
  }
 }
 co_await breath();
 auto cut=co_await river::partition(size);bool chained=false;
 co_await breath();
 if(cut.island){
  // A short margin for spreading around an island, on edits only.
  int before=size;co_await river::extend(size,5);
  if(size!=before)cut=co_await river::partition(size);
  co_await breath();
 }
 if(cut.high>=0){
  co_await river::extend(size);
  chained=co_await river::survey(size)>0;
  co_await breath();
  if(!chained){cut=co_await river::partition(size);co_await breath();}
 }
 len=0;
 co_await river::eachCell(size,[&](int i){
  auto &n=cells[i];n.head=dry;n.slot=0;n.spill=-dry;
  if(!supplied)return;
  // A free river boundary discharges at its waterline, not at the
  // bottom of the channel. For an impoundment the downstream side
  // still needs the bare-bed saddle to compute its residual ponds.
  // Priority flood from the exterior. The first path to reach a
  // depression gives its lowest escape saddle, including new outlets.
  if((i&7)==0||(i&7)==7||(i&56)==0||(i&56)==56)
   for(int a=0;a<4;a++)if(neighbour(i,a)<0){n.spill=(n.depth>.001f&&cut.high<0)?mx(n.z,n.bed):n.bed;put(i,false);break;}
 });
 river::resetGauge(size);
 if(!supplied)co_return;
 // Priority-Flood. Lower neighbours inherit the current escape height
 // exactly, so drain that depression before popping the next saddle.
 // The river path workspace is idle between partition and solve.
 int queued=0;
 for(int t=1;len||queued;t++){
  if(!(t&8191))co_await breath();
  int i=queued?river::path[--queued]:pop(false);
  for(int j=0;j<4;j++){
   int id=neighbour(i,j);if(id<0)continue;
   Node &n=cells[id];if(n.slot)continue;
   // Crossing an undammed channel means discharging against the
   // local tailwater. A distant low outlet cannot lower the bank
   // through several hundred metres of already full river.
   float floor=n.depth>.001f&&cut.high<0?mx(n.bed,n.z):n.bed;
   n.spill=mx(floor,cells[i].spill);
   if(floor<=cells[i].spill){n.slot=-1;river::path[queued++]=id;}
   else put(id,false);
  }
 }
 co_await breath();
 bool held=false;
 if(chained)held=co_await river::chain(size);
 co_await breath();
 if(!held){
  if(chained){
   cut=co_await river::partition(size);
   for(int q=0;q<size;q++)for(int j=0;j<64;j++)cells[queue[q]*64+j].head=dry;
   river::resetGauge(size);
  }
  co_await river::solve(size,cut);
  co_await breath();
  if(auto &g=river::meter[first];cut.high>=0&&g.station>=0&&!g.diverts){
   auto way=co_await river::lake::escape(size,g.crest,g.datum,g.station,cut.low);
   if(way.level<g.crest+river::lake::over){
    cut=co_await river::partition(size);
    co_await breath();
    for(int q=0;q<size;q++)for(int j=0;j<64;j++){auto &n=cells[queue[q]*64+j];n.head=dry;n.slot=0;}
    river::resetGauge(size);
    co_await river::solve(size,cut,way.level-river::lake::over,way.returns);
   }
  }
  held=river::meter[first].station>=0;
  co_await breath();
 }
 // Supply must be connected to a wetted bed. Below-sea-level pits
 // isolated by dry ridges cannot produce water.
 co_await river::eachCell(size,[&](int i){
  auto &n=cells[i];n.slot=0;
  // The river search is over. Reuse its parent links to track the
  // actual supplied route through the edited bed.
  if(regions::size)river::towardOutlet[i]=river::path[i]=i;
  if(!n.finite&&n.depth>.001f&&n.z>n.bed+.001f&&n.head==dry)n.head=n.z;
  auto &r=river::state[i];
  if(r.downstream&&(!held||r.side!=river::Outlet)){
   r.delay=refillDelay(mx(0,r.distance-2)/10);r.refill=0;r.downstream=false;
  }else if(!r.downstream&&n.head<=n.z)r.delay=0;
  // Only an edge can supply an unsurveyed bank. Interior channel
  // cells already have their head and cannot accept a higher one.
  if(n.head>n.bed+.001f)for(int k=0;k<4;k++){
   int a=neighbour(i,k);
   if(a>=0&&cells[a].depth<=.001f&&cells[a].bed<n.head-.012f){put(i,true);break;}
  }
 });
 for(int t=1;len;t++){
  if(!(t&4095))co_await breath();
  int i=pop(true);auto &p=cells[i];
  // The survey smooths the sea surface onto the beach. Its local
  // relief must never pressurise an outlet above mean sea level.
  float head=p.head;
  if(p.depth>.001f&&land(river::px(i),river::py(i))<.046f){
   head=0;
   if(p.bed>=head)continue;
  }
  int around[4];float grade=0;
  for(int j=0;j<4;j++){
   int a=around[j]=neighbour(i,j);
   if(a>=0)grade=mx(grade,p.spill-cells[a].spill);
  }
  for(int j=0;j<4;j++){
   int a=around[j];if(a<0)continue;
   auto &n=cells[a];if(n.slot<0||n.bed>=head-.012f||n.depth>.001f)continue;
   // Prefer steeper exits, keep pools level, limit flow depth on slopes.
   float drop=mx(0,p.spill-n.spill),loss=mn(.38f,.34f*mx(0,grade-drop));
   // A submerged basin fills to its connecting contour. Only a
   // moving sheet over a shallow sill needs extra flow depth.
   float film=mix(.012f,.17f+mn(.23f,.3f*drop),sm(.055f,0,n.spill-n.bed));
   float h=mn(head-loss,n.spill+film);
   if(h<=n.bed+.012f||h<=n.head)continue;
   n.head=h;put(a,true);
   if(regions::size){river::towardOutlet[a]=i;river::path[a]=river::path[i];}
  }
 }
 if(regions::size){
  // A cut that is joined to this river keeps its own record of the inlet.
  // That is no copy, so from here on the route has to be finished at once.
  const U before=regions::waterVersion;
  regional::inlets(size);
  if(regions::waterVersion!=before)slices::pausing=false;
 }
 co_await breath();
}
#include "reroute.h"
// Keep the priority flood as the equilibrium solution. A newly opened
// channel must be reached over a wet edge before it can start filling.
// All reads in one substep see the old level (no scan-direction bias).
void schedule(){
 // Recompute only when edits or a restored journal change the active
 // grid. Include the coarse shelves and receding water beyond its edge.
 fineArea={};fineBehind=false;
 namespace lake=river::lake;
 for(int i=0;i<lake::used;i++){
  auto &a=lake::shelves[i];fineArea.include(a.x*4+2,a.y*4+2,2);
 }
 for(int i=0;i<lake::previous;i++){
  auto &a=lake::tail[i];fineArea.include(a.x*4+2,a.y*4+2,2);
 }
 movingCount=0;
 for(int i=0;i<tiles*64;i++){
  auto &n=cells[i];
  float target=mx(n.bed,n.head);
  auto &r=river::state[i];
  if(!live||(r.refill<=0&&ab(n.level-target)<.0005f&&!(r.basin&&river::lake::waits(r.basin)))){
   n.level=target;n.front=r.delay=r.refill=0;continue;
  }
  if(n.head<=n.bed&&n.level<=n.bed+.001f){n.level=n.bed;n.front=0;continue;}
  auto &a=tile[i>>6];fineArea.include(a.x*8+4,a.y*8+4,4);
  moving[movingCount++]=i;
 }
}
API(liveFlow) void liveFlow(int enabled){
 // A save contains only unsettled cells. Finish replaying both sides
 // of a roof opening at equilibrium before switching to live time,
 // otherwise the already-wet span behind a saved wave starts dry.
 whole();passage::refresh();
 live=enabled!=0;remainder=0;
 if(!live){schedule();passage::settle();}
}
// Rebuilding the journal (undo or co-op reconciliation) must not
// empty existing pools and start every wave again. Include the exposed
// downstream bed, so undoing a cut sends a new wave through the reach.
struct PriorWater{int x,y;float level[64],lag[64];};
PriorWater prior[N];
API(snapshotFlow) int snapshotFlow(){
 if(!live)return 0;
 whole();
 int count=0;
 for(int t=0;t<tiles;t++){
  auto &p=prior[count];bool wet=false;
  for(int j=0;j<64;j++){
   auto &n=cells[t*64+j];float d=n.level-n.bed;
   auto &r=river::state[t*64+j];
   bool change=n.depth>.001f?ab(n.level-mx(n.z,n.bed))>.001f:d>.001f;
   p.level[j]=change?n.level:dry;
   p.lag[j]=r.downstream?refillDelay(mx(0,r.distance-2)/10):-1;
   wet|=p.level[j]!=dry;
  }
  if(wet){p.x=tile[t].x;p.y=tile[t].y;count++;}
 }
 reach::keep=count>0&&reach::count>0;
 return count+(passage::snapshot()?N+1:0);
}
API(restoreFlow) void restoreFlow(int count){
 if(!live||count<=0||count>2*N+1)return;
 if(count>N){count-=N+1;passage::restore();if(!count)return;}
 // Keep the reach for the returning wave after removing a dam. Do not
 // allocate new soil edits or change the journal.
 interrupt();
 for(int i=0;i<count&&river::halo<N/2;i++){
  auto &p=prior[i];
  if(get(p.x,p.y)<0&&get(p.x,p.y,true)>=0){river::halo++;pending=true;}
 }
 whole();
 for(int i=0;i<count;i++){
  auto &p=prior[i];int t=get(p.x,p.y);
  if(t<0)continue;
  for(int j=0;j<64;j++){
   auto &n=cells[t*64+j];float h=p.level[j];
   if(h==dry)continue;
   n.level=mx(n.bed,h);
   auto &r=river::state[t*64+j];
   if(p.lag[j]>=0&&!r.downstream)r.delay=p.lag[j];
   else r.delay=0;
  }
  tile[t].stamp=epoch+1;
 }
 atOnce(river::lake::rebuild());reach::sync();if(river::lake::supply())reach::sync();schedule();stored=false;++epoch;
}
#include "water-scope.h"
#include "flood.h"
#include "region-flow.h"
// A wide cut has no metre tiles to refresh, so nothing else tells a closed
// lake that its bed or bank has gone. Look for one under the cut or at its
// rim and hand its water to the solver once. Every closed lake lies in one
// of four known places, so a cut elsewhere costs four comparisons.
void flood::breach(const regions::Stroke &s){
 if(planet::id||(s.kind!=44&&s.kind!=46))return;
 auto search=[&](float left,float bottom,float right,float top){
  const int reach=s.r+4;
  left=mx(left,s.x-reach);right=mn(right,s.x+reach);
  bottom=mx(bottom,s.y-reach);top=mn(top,s.y+reach);
  for(int y=fl(bottom);y<=top;y+=4)for(int x=fl(left);x<=right;x+=4){
   float d2=s.distance2(x,y);
   if(d2>sq(reach)||!standingDepth(x,y))continue;
   // A level stroke can also raise the ground. Look one step inward,
   // where the bank beside this water changes the most.
   float in=mn(1,4/mx(4,root(d2)));
   if(regions::offset(x,y)>-.01f&&regions::offset(mix(x,s.x,in),mix(y,s.y,in))>-.01f)continue;
   // The sea or a river that now covers the lake keeps its own level.
   if(regions::tide(x,y)||regional::surface(x,y)>dry)continue;
   discover(x,y);
  }
 };
 if(commons::ready){
  auto &zoo=commons::sites[0];
  search(zoo.x-156,zoo.y-156,zoo.x+156,zoo.y+156);
  if(farmland::site>=0)search(farmland::X0-farmland::width,farmland::Y0,farmland::X0+farmland::width,farmland::Y0+farmland::length);
  for(int k=0;k<townland::opened;k++){auto &t=townland::pad[k];for(int i=0;i<t.nPonds;i++){auto &p=t.ponds[i];search(t.X0+p.v-p.d-2,t.Y0+p.u-p.w-2,t.X0+p.v+p.d+2,t.Y0+p.u+p.w+2);}}
 }
 // The ponds of the open country under the cut.
 if(ponds::on){
  const float far=mn(20000,s.r+ponds::margin);
  for(int j=int(fl((s.y-far)/ponds::step));j<=int(fl((s.y+far)/ponds::step));j++)for(int i=int(fl((s.x-far)/ponds::step));i<=int(fl((s.x+far)/ponds::step));i++)
   if(auto p=ponds::square(i,j)){const float r=1.3f*p->r;search(p->x-r,p->y-r,p->x+r,p->y+r);}
 }
 search(3500,-3700,3700,-3500); // Mirage Springs
 search(7000,-20,7400,290);     // Pearl Lagoon
}
// Open channels above or below ground use the same wetting front,
// acceleration by head difference and recession on a disconnected bed.
constexpr float flowDt=1.f/30;
void advanceChannel(Node &n,float goal,float supply,float excess,float dt){
 float depth=n.level-n.bed;
 if(n.level>goal){
    // Recession dries shallow margins first. A new solid wall itself
    // displaces the water immediately in refresh().
    n.next=mx(goal,n.level-dt*(.33f+.57f*root(depth)));return;
   }
   // The original water level and downhill spill bound the surge.
   // Head difference accelerates the advancing front. A narrow lip
   // spreads more slowly than the release of a deep reservoir.
   if(supply<=n.level+.00001f)return;
   float head=mx(0,supply-n.level);
   if(depth<.001f&&n.front<1){
    n.front=mn(1,n.front+dt*mn(10.f,1.45f+root(9.81f*excess)+.64f*root(19.62f*head)));
    if(n.front<1)return;
   }
   float rise=dt*(.37f+.9f*root(9.81f*head)+.28f*root(excess));
   n.next=mn(mn(goal,supply),n.level+rise);
}
// The regional front integrates distance and storage directly. River
// reaches look up dated arrivals. Neither needs a 30 Hz playback loop.
API(waterPause) int pause(int mask){
 if(mask>=0)paused=mask&63;
 return paused;
}
int runFlow(float seconds,bool localOnly);
void catchUp(){
 float t=waited;waited=0;
 for(;t>0;t-=.3f)runFlow(mn(t,.3f),false);
}
API(flowCalendar) int flowCalendar(float seconds){
 if(!live||!(seconds>0))return 0;
 whole();catchUp();
 ++passage::frame;
 if(!(paused&Regions)){cost::Timer timer(Regions);regional::step(seconds);}
 if(!(paused&Rivers)){cost::Timer timer(Rivers);reach::step(seconds);}
 return regions::active;
}
// A calendar owes every tick. Out of credit, it keeps the time in hand and
// takes up the same tick later. Ordinary play keeps its own account of the
// time a flood still has coming, in flood::owed.
bool held;
void flowFlood(){
 cost::Timer timer(Floods);
 flood::awake=flood::tick();stored=false;++epoch;
 // Nobody sees this water, so the ground need not be drawn again for it.
 if(!flood::seen()){++remoteTicks;fineBehind=true;}
}
API(flowHeld) int flowHeld(){return held;}
int runFlow(float seconds,bool localOnly){
 held=false;
 if(!live)return 0;
 if(localOnly)whole();else update();
 // The river stands still for the few frames that a new route takes, and
 // then makes up for them. So the route never meets water that has moved on.
 if(routing){
  waited+=mx(0,seconds);
  if(waited<longest)return 1;
  whole(); // whoever drives the engine never calls routeStep
 }
 // Two ticks more a frame are not felt. All the waiting at once would be.
 if(float more=mn(waited,2*flowDt);more>0){waited-=more;seconds=mx(0,seconds)+more;}
 // Soil keeps the time of the water on it. A flood that is owed time ages
 // tick by tick, so a late look finds exactly what a constant one would.
 if(localOnly||!flood::awake||(paused&Floods))flood::ageSoil(mn(.35f,seconds));
 const bool waves=surge::active&&!(paused&Waves);
 if(waves&&seconds>0){cost::Timer timer(Waves);surge::tick(mn(.35f,seconds));}
 const bool steaming=boil::count&&!(paused&Waves);
 if(steaming&&seconds>0){cost::Timer timer(Waves);boil::tick(mn(.35f,seconds));}
 if(!localOnly){
  if(!(paused&Regions)){cost::Timer timer(Regions);regional::step(mn(.35f,mx(0,seconds)));}
  if(!(paused&Rivers)){cost::Timer timer(Rivers);reach::step(mn(.35f,mx(0,seconds)));}
 }
 // One fixed clock for every connected channel. Even when a slow
 // frame spans multiple ticks, an opening exchanges water each tick,
 // before the next one can read either side. Keep sleeping cells idle.
 if(!localOnly)++passage::frame;
 {cost::Timer timer(Passages);passage::refresh();}
 if(flood::used&&flood::lastEdit!=revision){
  if(!flood::distantEdit())flood::wake();
  flood::lastEdit=revision;
 }
 auto surface=[](){return !(paused&Channels)&&(movingCount||river::lake::previous||river::lake::filling());};
 auto spread=[](){return flood::awake&&!(paused&Floods);};
 auto tunnels=[](){return !(paused&Passages)&&passage::work();};
 auto active=[&](){return surface()||spread()||tunnels();};
 if(!flood::awake)flood::owed=0;
 if(!active()){if(!paused)remainder=0;return localOnly?int((waves&&surge::active)||(steaming&&boil::count)):regions::active;}
 remainder+=mn(.35f,mx(0,seconds));
 constexpr float dt=flowDt;
 // One tenth of a second in float falls just shy of three ticks.
 // Round at sub-microsecond boundaries instead of losing a whole step.
 while(remainder+1.e-7f>=dt&&active()){
  const bool fresh=!flood::busy(),owed=localOnly&&spread();
  if(owed&&!flood::ready()){held=true;break;}
  if(fresh)scope::begin();
  if(!localOnly&&spread())flood::owe(dt);
  if(spread()&&flood::ready()&&(localOnly||flood::settling)){
   flowFlood();
   if(!localOnly&&!flood::busy())flood::paid(dt);
  }
  if(owed&&flood::busy()){held=true;break;}
  remainder=mx(0,remainder-dt);
  const bool sampling=scope::recording;
  scope::recording=sampling&&fresh;
  if(!(paused&Passages)){cost::Timer timer(Passages);passage::tick();}
  scope::recording=sampling&&flood::busy();
  if(!surface())continue;
  cost::Timer timer(Channels);
  bool changed=river::lake::previous>0||river::lake::filling();
  river::lake::tick(dt);
  if(river::lake::again){river::lake::again=false;if(river::lake::supply())reach::sync();}
  for(int j=0;j<movingCount;j++){
   int i=moving[j];auto &n=cells[i];
   float goal=mx(n.head,n.bed);
   n.next=n.level;
   auto &r=river::state[i];
   if(r.basin&&river::lake::waits(r.basin)){
    const float to=river::lake::caught(i);
    n.next=n.level+mx(-1.5f*dt,mn(1.8f*dt,to-n.level));
    continue;
   }
   if(r.pool){
    auto &p=river::lake::pool[r.pool-1];
    float stage=p.level>=r.threshold?p.level:n.bed;
    if(r.side==river::Inlet)stage=mx(n.z,stage);
    // Fill newly connected coves from the sill instead of teleporting
    // their entire water column in a single frame.
    n.next=n.level+mx(-.65f*dt,mn(1.8f*dt,mx(n.bed,stage)-n.level));
    continue;
   }
   if(r.feeder>=0&&r.side!=river::Outlet){
    auto &parent=cells[r.feeder];
    // Wait for real overtopping before wetting the next metre. Dry
    // disconnected reaches after restacking, even during a live edit.
    if(parent.level<=parent.bed+.002f||parent.level<=n.bed)goal=n.bed;
    else goal=mn(goal,parent.level);
    n.next=n.level+mx(-.82f*dt,mn(2.2f*dt,goal-n.level));
    continue;
   }
   if(n.depth>.001f){
    if(r.refill>0){r.refill-=dt;goal=r.pond;}
    if(r.feeder>=0){
     auto &supply=cells[r.feeder];
     if(supply.level<=supply.bed+.002f)goal=r.pond;
    }
    if(r.delay>0){r.delay-=dt;continue;}
    float speed=r.downstream?.81f:n.level<n.z-.001f?1.25f:goal<n.level?.55f:river::rise;
    n.next=n.level+mx(-dt*speed,mn(dt*speed,goal-n.level));
    continue;
   }
   float supply=dry,excess=0;
   for(int k=0;k<4;k++){
    int p=neighbour(i,k);if(p<0)continue;
    auto &b=cells[p];
    // The routing pass accepts natural sources deeper than 1 mm.
    // A different threshold here strands their entire downstream tree.
    if(b.level<=b.bed+.001f||b.head<n.head-.001f)continue;
    supply=mx(supply,b.level);
    excess=mx(excess,b.level-b.bed);
   }
   advanceChannel(n,goal,supply,excess,dt);
  }
  int out=0;
  for(int j=0;j<movingCount;j++){
   int i=moving[j];auto &n=cells[i];
   const auto &r=river::state[i];
   bool done=r.refill<=0&&!(r.basin&&river::lake::waits(r.basin))&&ab(n.next-mx(n.head,n.bed))<.00025f;
   if(done){n.next=mx(n.head,n.bed);n.front=0;}
   // Water that no dam above will let through can stand still for good.
   else if(n.level!=n.next||!river::parked(i))moving[out++]=i;
   if(n.level!=n.next){
    n.level=n.next;changed=true;
    if(flood::used&&!flood::awake)flood::levelChanged(tile[i>>6].x*8+(i&7),tile[i>>6].y*8+((i>>3)&7));
    tile[i>>6].stamp=epoch+1;
   }
  }
  movingCount=out;
  if(changed){
   ++epoch;
   if(!observer.sees(fineArea)){++remoteTicks;fineBehind=true;}
  }
 }
 // Pay back what is left. Beside the player, water may run at most twice as
 // fast as usual to catch up. Out of sight only the grant limits it.
 if(!localOnly&&seconds>0)for(int n=flood::interval>0?1200:mx(1,int(seconds/dt+.5f));
   n>0&&flood::settling&&flood::owed+1.e-5f>=dt&&spread()&&flood::ready();n--){
  flowFlood();
  if(!flood::busy())flood::paid(dt);
 }
 if(!active()&&!paused)remainder=0;
 if(localOnly)return int(active()||(waves&&surge::active)||(steaming&&boil::count));
 return movingCount+passage::work()+regions::active;
}
API(flowStep) int flowStep(float seconds){return runFlow(seconds,false);}
API(flowLocal) int flowLocal(float seconds){
 return runFlow(seconds,true);
}
// Cache exclusions, never a water level. Shelves may still fill in
// the future, so the whole candidate area stays live. Free floods can
// leave the grid without a routing change and always bypass this cache.
// Cache only a unique interior flow path, never a water level. A
// neighbouring edit can re-route the same bed without moving its rock.
struct Bed {float rock,channel; U survey;int owner;float arrival;};
U basinStamp(float x,float y,Bed *bed){
 if(!regions::near(x,y))return 0;
 if(!bed)return regional::stamp(x,y);
 if(bed->survey!=regional::surveyVersion){
  bed->survey=regional::surveyVersion;
  bed->owner=-1;
  auto hits=regions::at(x,y);
  for(int h=0;h<hits.n;h++){
   const int i=hits[h];
   auto &s=regions::list[i];
   if(s.kind!=44||s.distance2(x,y)>sq(s.r))continue;
   int k=s.cell(x,y);
   if(bed->owner>=0||!s.end||s.ocean[k]!=2||!s.route[k]||s.distance2(x,y)==sq(s.r)){
    bed->owner=-1;break;
   }
   bed->owner=i;bed->arrival=regional::arrival(s,x,y,k);
  }
 }
 if(bed->owner<0)return regional::stamp(x,y);
 auto &s=regions::list[bed->owner];
 // After first passage the sheet has constant depth and zero current
 // until the common pool catches it. Don't invalidate either mesh
 // through that interval. The final tick must still publish its stamp.
 auto &p=regional::pools[s.component];
 if(s.front<s.end&&s.front-bed->arrival>=p.spread+1&&s.stage<=regional::sheetBed(x,y,bed->rock))
  return ~regional::surveyVersion;
 return s.front>=s.end-s.fill||s.front>bed->arrival?s.wetStamp:0;
}
#include "air-water.h"
#include "swell.h"
U stamp(float x,float y,U &excluded,Bed *bed=nullptr){
 // A large moving shoreline can cross previously dry cached vertices
 // without creating a single metre tile. All mesh passes track it.
 U basin=basinStamp(x,y,bed);
 if(swell::near(x,y))basin^=swell::mark(x,y);
 if(surge::near(x,y))basin^=surge::stamp;
 if(boil::count)basin^=boil::mark(x,y);
 if(!flood::used){
  if(excluded==layout)return basin;
  if(!reach::count&&!gridArea.overlaps(x,y,0)&&!river::lake::bounds.overlaps(x,y,0)){
   excluded=layout;return basin;
  }
 }
 int a=gridArea.overlaps(x,y,0)?get(int(fl(x))>>3,int(fl(y))>>3):-1;
 U mark=a<0?0:tile[a].stamp;
 U wet=flood::stamp(fl(x),fl(y));if(wet>mark)mark=wet;
 bool watch=a>=0||river::lake::bounds.overlaps(x,y,0);
 if(a<0&&watch&&river::lake::surface(x,y)>dry)mark^=epoch;
 if(reach::count)mark^=reach::wetStamp(x,y,watch);
 if(!watch&&!flood::used)excluded=layout;
 return mark+basin;
}

// Estimate the current on a wet surface from the downhill differences
// between its connected neighbours. The pool itself remains level.
V solvedCurrent(int x,int y){
 if(busy)return {};
 if(flood::water(x,y)>.001f)return flood::velocity(x,y);
 int i=index(x,y);if(i<0)return regional::current(x,y);
 update();auto &n=cells[i];
 // A detail tile can hold a dry bank or the original stream under a
 // travelling sheet. Take velocity from the same layer as the surface.
 if(regions::active&&regions::near(x,y)&&regional::surface(x,y)>n.level)
  return regional::current(x,y);
 if(n.level<=n.bed+.001f)return {};
 if(int k=river::state[i].basin;k&&river::lake::waits(k)&&n.level<river::lake::pool[k-1].level+.01f)return {};
 // The surface of a draining reach slopes back toward the dry gap.
 // Its moving water still has downstream momentum. Advect the live part
 // of the column along its own course, leaving trapped water at rest.
 // Lateral spills, newly cut channels and freely poured water retain
 // the connected-surface solver below.
 auto &r=river::state[i];
 if(!n.finite&&n.depth>.001f&&(r.downstream||r.pool||n.level<=n.z&&n.head==n.z)){
  if(r.pool&&n.level>n.z+.001f)return {};
  if(!n.axisKnown){
   float u=0,v=0;
   if(land(x,y)<.12f||!reach::flatAxis(x,y,u,v))u=v=0;
   n.east=int(127*u);n.north=int(127*v);n.axisKnown=true;
  }
  if(n.east||n.north){
   float floor=r.downstream?mx(n.bed,r.pond):n.bed;
   float mobile=mx(0,n.level-floor);
   float speed=1.38f*root(sat(mobile/mx(.08f,n.z-floor)));
   return V{float(n.east),float(n.north),0}*(speed/127);
  }
 }
 V d={};
 for(int k=0;k<4;k++){
  int a=neighbour(i,k);if(a<0)continue;
  auto &b=cells[a];if(b.head<=b.bed+.001f)continue;
  float drop=mx(0,n.level-b.level);
  // The natural river has centimetre ripples. Use the two-metre
  // grade through open faces so a ripple cannot reverse a current.
  if(ab(n.level-b.level)<.13f&&b.level>b.bed+.001f){
   int j=neighbour(a,k);
   if(j>=0&&cells[j].level>cells[j].bed+.001f)
    drop=mx(0,.5f*(n.level-cells[j].level));
  }
  d.x+=dx[k]*drop;d.y+=dy[k]*drop;
 }
 float slope=root(dot(d,d));
 return slope>.00001f?d*(mn(3,root(19.62f*slope))/slope):V{};
}
struct Sample{float depth,lift;};
Sample point(int x,int y){
 int a=index(x,y);
 if(a<0)return {-1,0};
 auto &n=cells[a];
 if(n.finite&&strata::cut(x,y))return {0,n.bed-terrainZ(x,y)};
 // Preserve the exact surveyed depth before a wave reaches this tile.
 if(n.level==n.z&&n.bed==n.z-n.depth)return {n.depth,0};
 float d=mx(0,n.level-n.bed);
 // A filled column is dry. Do not pull the water mesh at the
 // neighbouring wet bank down to the old river bottom.
 if(n.depth>0&&n.bed>n.z&&lookup(x,y))
  return {d,d>.001f?n.level-n.z-localChange(x,y):0};
 return {d,d-n.depth};
}
Sample localSample(float x,float y){
 if(!tiles)return {-1,0};
 int i=fl(x),j=fl(y);
 if(index(i,j)<0)return {-1,0};
 update();Sample a=point(i,j);
 if(x==i&&y==j)return a;
 Sample b=point(i+1,j),c=point(i,j+1),d=point(i+1,j+1);
 if(b.depth<0||c.depth<0||d.depth<0)return {-1,0};
 float u=x-i,v=y-j;
 return {mix(mix(a.depth,b.depth,u),mix(c.depth,d.depth,u),v),
         mix(mix(a.lift,b.lift,u),mix(c.lift,d.lift,u),v)};
}
// A submerged block occupies volume only to its top. A block breaking
// the surface has no water over it. Keep lift relative to the terrain
// origin shared by the collision, map and mesh queries.
Sample overSolid(float x,float y,float rock,float rise,float channel){
 if(auto c=lookup(fl(x),fl(y))){
  float depth=rock+rise-c->top;
  return depth>.001f?Sample{depth,rise}:Sample{0,0};
 }
 return {channel+rise,rise};
}
// How far the loss of a river's supply has lowered the solver's own cell.
float sunk(int x,int y){
 const int i=index(x,y);if(i<0)return 0;
 auto &n=cells[i];
 if(river::state[i].basin&&river::lake::waits(river::state[i].basin))return 0;
 // A real upstream pool sets its own stage. Merely changing the bed
 // downstream must not restore the channel's original supply.
 if(n.head>n.z+.01f&&(river::state[i].pool||n.depth<=.001f))return 0;
 float blend=0,edge=0;
 const float loss=reach::at(x,y,blend,edge);
 if(loss<=0||blend<=0||land(x,y)<.12f)return 0;
 const auto a=point(x,y);
 const float drop=mn(basinDepth(x,y,edge,false),loss*4.25f);
 // Blocks are no part of the terrain: they stand in the solver's column.
 const float rise=lookup(x,y)?n.level-n.z:sculpt::offset(x,y)+a.lift;
 return mn(a.depth,mx(0,drop+rise)*blend);
}
// A mesh vertex may retain static bathymetry until its terrain revision
// changes. Never retain the moving free surface or the local solver state.
Sample baseline(float x,float y,Bed *bed=nullptr){
 if(busy)return {-1,0};
 if(pending)update();
 auto a=localSample(x,y);
 if(bed&&bed->survey==regional::surveyVersion&&bed->owner>=0&&bed->channel>=0&&a.depth<0){
  auto &s=regions::list[bed->owner];
  float rise=regional::columnLevel(s,s.front-bed->arrival,bed->rock,x,y)-bed->rock;
  if(rise>0)return overSolid(x,y,bed->rock,rise,bed->channel);
 }
 if(regions::tide(x,y)){
  float dz=bed?bed->rock:terrainZ(x,y);
  if(dz<0&&(a.depth<0||a.lift< -dz))return overSolid(x,y,dz,-dz,0);
 }
 if(regions::near(x,y)){
  float level=regional::surface(x,y,bed?bed->rock:dry);
  if(level>dry){
   float rock=bed?bed->rock:terrainZ(x,y);
   float dz=level-rock;
   // The surveyed channel lies below the terrain reference. A rising
   // mound can therefore have a negative lift and still be underwater.
   if((a.depth<0||a.lift<dz)&&(dz>0||localChange(x,y)>0)){
    float depth=bed&&bed->channel>=0?bed->channel:basinDepth(x,y,shoreDistance(x,y),false);
    if(bed)bed->channel=depth;
    if(depth+dz>0)return overSolid(x,y,rock,dz,depth);
   }
  }
 }
 // A surveyed lake owns its water. The solver has already displaced it
 // for any earthwork, so test this before the unsurveyed fallback below.
 if(a.depth<0&&flood::lakeCount){
  int i=fl(x),j=fl(y);
  auto depth=[](int u,int v){
   int k=flood::id(u,v);return k<0?0.f:flood::pool[k].natural;
  };
  float d=mix(mix(depth(i,j),depth(i+1,j),x-i),mix(depth(i,j+1),depth(i+1,j+1),x-i),y-j);
  if(d>0)return {0,-d};
 }
 if(a.depth<0&&regions::near(x,y)){
  float shift=localChange(x,y);
  if(shift!=0){
   float soil=land(x,y);
   if(soil<.12f&&terrainZ(x,y)>0)return {0,0};
   const float edge=bankMeter(x,y,soil);
   float d=basinDepth(x,y,edge,soil<.12f);
   if(d>0&&(shift>0||river::running(x,y))){
    float left=mx(0,d-shift);a={left,left? -shift:0};
   }else if(shift>.02f&&edge<2)a={0,0}; // The old waterline is under the fill.
  }
 }
 if(a.depth<0&&(river::lake::used||river::lake::previous)){
  float pool=river::lake::surface(x,y);
  if(pool>dry){
   float z=terrainZ(x,y);
   if(pool>z){
    float d=basinDepth(x,y,shoreDistance(x,y),false);
    return {d+pool-z,pool-z};
   }
  }
 }
 // At capacity, retain the unedited hydraulic datum. An unsupported
 // earthwork may displace water, but must never lift an entire river.
 if(limited&&a.depth<0&&sculpt::nearby(x,y)){
  float dz=localChange(x,y);
  if(dz!=0){
   float soil=land(x,y),d=basinDepth(x,y,bankMeter(x,y,soil),soil<.12f);
   if(d>0){float left=mx(0,d-dz);return {left,left-d};}
   return {0,0};
  }
 }
 if(!reach::near(x,y))return a;
 if(a.depth>=0&&index(fl(x),fl(y))>=0){
  // The solver knows its water at the metre points, so take the loss there
  // too. Taken between them, it left a film of water all over a dry bed.
  const int i=fl(x),j=fl(y);
  const float extra=x==i&&y==j?sunk(i,j):
   mix(mix(sunk(i,j),sunk(i+1,j),x-i),mix(sunk(i,j+1),sunk(i+1,j+1),x-i),y-j);
  const float left=a.depth-extra;
  return {left<.0005f?0:left,a.lift-extra};
 }
 float blend=0,edge=0;
 float loss=reach::at(x,y,blend,edge);
 if(loss<=0||blend<=0||land(x,y)<.12f)return a;
 // Remove water from the surface down. Higher banks emerge first.
 // Fade out the local spill detail before its solver boundary.
 float depth=basinDepth(x,y,edge,false);
 float drop=mn(depth,loss*4.25f);
 // lift is relative to *edited* terrain. Compare levels in the same
 // datum before lowering the surface, then stop at the actual bed.
 if(a.depth>=0){
  float extra=mn(a.depth,mx(0,drop+sculpt::offset(x,y)+a.lift)*blend);
  return {mx(0,a.depth-extra),a.lift-extra};
 }
 return {depth-drop*blend,-drop*blend};
}
Sample columnSample(float x,float y,Bed *bed=nullptr,bool *poured=nullptr){
 auto a=baseline(x,y,bed);
 // The short-lived stage response is confined to existing wet channel
 // sections. An impoundment, exposed bed or a dam still owns its level.
 if(!busy&&a.depth<0&&swell::near(x,y)){
  float rise=swell::at(x,y);
  if(rise>0&&land(x,y)>=.12f&&!modified(fl(x),fl(y))){
   float d=basinDepth(x,y,shoreDistance(x,y),false);
   if(d>0){
    rise*=sm(0,.32f,d);
    a={d+rise,rise};
   }
  }
 }
 if(!busy&&surge::near(x,y)){
  if(a.depth<0){
   float soil=land(x,y);
   a.depth=modified(fl(x),fl(y))?0:basinDepth(x,y,bankMeter(x,y,soil),soil<.12f);
  }
  float d=mx(-a.depth,surge::displacement(x,y));
  if(d>0&&a.depth<=0){
   // Avoid splashing over a bank between coarse nodes.
   int i=fl((x-surge::cx)/surge::spacing+.5f)+surge::half,j=fl((y-surge::cy)/surge::spacing+.5f)+surge::half;
   const auto &p=surge::grid[i+j*surge::side];
   d=mn(d,mx(0,p.level+p.eta-terrainZ(x,y)-a.lift));
   // The last film sinks in instead of leaving flecks on the slope.
   d*=sm(.01f,.09f,d);
  }
  a.depth+=d;a.lift+=d;
 }
 if(!busy&&boil::count&&boil::extent.overlaps(x,y,0)&&!planet::id){
  if(a.depth<0){
   float soil=land(x,y);
   a.depth=modified(fl(x),fl(y))?0:basinDepth(x,y,bankMeter(x,y,soil),soil<.12f);
  }
  if(a.depth>0){
   float d=boil::loss(x,y,a.depth);
   a.depth-=d;a.lift-=d;
  }
 }
 if(!flood::used||busy)return a;
 int i=fl(x),j=fl(y);
 float u=x-i,v=y-j;
 float rain=mix(mix(flood::water(i,j),flood::water(i+1,j),u),
                mix(flood::water(i,j+1),flood::water(i+1,j+1),u),v);
 if(rain<.0001f)return a;
 if(poured)*poured=true;
 // Depth in a drilled column starts at the voxel floor. Report lift
 // against the survey datum so the mesh cannot rise by the shaft depth.
 if(auto c=lookup(i,j);c&&c->top<c->base){
  int k=flood::id(i,j);
  if(k>=0&&flood::pool[k].bore){
   float d=flood::pool[k].water;
   return {d,flood::height(k)+d-terrainZ(x,y)};
  }
 }
 if(a.depth<0){
  float soil=land(x,y);
  a.depth=modified(i,j)?0:basinDepth(x,y,bankMeter(x,y,soil),soil<.12f);
 }
 a.depth+=rain;a.lift+=rain;
 return a;
}
// A dry bank contributes a bed elevation but no water elevation.
// Interpolating depths alone drags the surface up a steep laser cut.
// Limit only the interpolated column, never change a solver inventory
// or extend the leading edge of a release into a lower dry neighbour.
Sample sample(float x,float y,Bed *bed=nullptr){
 // A distant stored pour must not add four hydraulic queries to
 // fractional samples on every other river and regional shoreline.
 bool poured=false;
 auto a=columnSample(x,y,bed,&poured);
 if(busy||a.depth<=0||(!tiles&&!flood::used))return a;
 int i=fl(x),j=fl(y);
 if((x==i&&y==j)||(!poured&&!gridArea.overlaps(x,y,1)))return a;
 float total=0,wet=0;
 bool dryBank=false;
 for(int v=0;v<=1;v++)for(int u=0;u<=1;u++){
  float w=(u?x-i:1-(x-i))*(v?y-j:1-(y-j));
  if(!w)continue;
  auto node=columnSample(i+u,j+v);
  if(node.depth<=.001f){dryBank=true;continue;}
  total+=w*(terrainZ(i+u,j+v)+node.lift);wet+=w;
 }
 if(dryBank&&wet>0){
  float excess=mn(a.depth,mx(0,terrainZ(x,y)+a.lift-total/wet));
  a.depth-=excess;a.lift-=excess;
 }
 return a;
}
// Survey tangents describe the unedited river. Across a new depression
// water on the far slope can drain back into the pool until it fills.
// A travelling front may enter a lower dry cell, never a higher sill.
V routedCurrent(float x,float y,V v,float z){
 float speed=root(dot(v,v));
 if(speed<.0001f)return {};
 float step=mn(1,speed);
 auto head=[&](float t){
  float u=x+v.x*t,w=y+v.y*t;
  auto f=sample(u,w);
  float h=terrainZ(u,w)+f.lift;
  if(auto c=lookup(fl(u),fl(w)))h=mx(h,c->top);
  return h;
 };
 if(head(step/speed)<=z+.001f)return v;
 return head(-step/speed)<z-.001f?v*(-1):V{};
}
// Watercraft also drift on unmodified rivers, where the solver has
// no moving front. Keep the same head check for drift and wave advection.
// Mesh and motion callers already know the sampled surface elevation.
V steady(float x,float y,float z,bool drift){
 int i=fl(x),j=fl(y);
 V v=solvedCurrent(i,j);
 bool regional=regions::near(x,y);
 if(!drift&&(!regional||!dot(v,v)))return v;
 // The local solver owns pond storage and downstream momentum during
 // drawdown. A nearby regional edit must not reverse a travelling gap.
 int id=index(i,j);
 if(id>=0&&(river::state[id].pool||river::state[id].downstream||cells[id].level>cells[id].z+.06f))return v;
 if(drift&&dot(v,v)<.0001f&&land(x,y)>.12f){
  auto b=habitat(x,y);
  bool reserve=b.river()&&stream(b)<0;
  float u,w;
  if((!reserve||b.y>reserveWater::lip)&&reach::flatAxis(x,y,u,w))
   v=V{u,w,0}*(reserve?1.42f:1.28f);
 }
 if(!regional||!dot(v,v)||flood::water(i,j)>0)return v;
 if(z==dry){
  auto a=sample(x,y);
  if(a.depth==0)return {};
  z=terrainZ(x,y)+a.lift;
 }
 return routedCurrent(x,y,v,z);
}
// A tsunami runs over all of that and takes along whatever floats.
V current(float x,float y,float z=dry,bool drift=false){
 const V v=steady(x,y,z,drift);
 return drift&&!busy&&surge::near(x,y)?v+surge::stream(x,y):v;
}
API(flowEast) float east(int x,int y){return current(x,y).x;}
API(flowNorth) float north(int x,int y){return current(x,y).y;}
// Walk on exposed sediment instead of hovering at the old waterline.
// Do not change the geologic reference used by the terrain editor.
float floorShift(float x,float y){
 // Natural oceans expose the waterline as the flight/footing reference.
 // Apply the same convention to a newly submerged district.
 if(!busy&&regions::tide(x,y))return mx(0,-terrainZ(x,y));
 if(!busy&&regions::near(x,y)){
  float level=regional::surface(x,y);
  if(level>dry){
   float rise=level-terrainZ(x,y);
   if(rise>=0)return rise;
   if(localChange(x,y)>0)return baseline(x,y).lift;
   return 0;
  }
 }
 if((!tiles&&!reach::count&&!flood::lakeCount)||busy)return 0;
 auto a=flood::lakeCount?sample(x,y):baseline(x,y);
 return a.depth<0?0:mn(0,a.lift);
}
// The canvas map queries only modified water. Untouched land does not
// require a terrain evaluation and keeps its original coverage.
API(impounded) int impounded(float x,float y){
 if(regions::near(x,y)){
  auto c=lookup(fl(x),fl(y));
  float top=c?float(c->top):terrainZ(x,y);
  if((top<0&&regions::tide(x,y))||regional::surface(x,y)>top)return 1;
 }
 if(!tiles&&!flood::used)return 0;
 if(pending)update();
 int k=flood::id(fl(x),fl(y));
 if(k>=0){
  if(flood::pool[k].water>.01f)return 1;
  if(flood::pool[k].natural)return -1;
 }
 int i=index(fl(x),fl(y));
 if(i>=0){
  auto &n=cells[i];
  if(baseline(x,y).depth>.01f)return 1;
  if(n.depth>.001f)return -1;
  return 0;
 }
 float top=river::lake::surface(x,y);
 return top>dry&&top>terrainZ(x,y)?1:0;
}
API(flowTiles) int flowTiles(){return tiles;}
// Map overlays visit only the hydraulic tiles that intersect the view.
API(flowOrigin) int flowOrigin(int id,int axis){
 return U(id)<U(tiles)?8*(axis?tile[id].y:tile[id].x):0;
}
API(flowSpill) float flowSpill(int x,int y){update();int a=index(x,y);return a<0?dry:cells[a].spill;}
}
API(terrainLevel) float freeSurface(float x,float y){
 return terrainZ(x,y)+runoff::sample(x,y).lift;
}
API(shoreDistance) float wetEdge(float x,float y){
 float d=shoreDistance(x,y);
 auto f=runoff::sample(x,y);
 if(f.depth<0)return d;
 return f.depth>.001f?mn(d,-mx(.5f,f.depth*3)):mx(.5f,d);
}
