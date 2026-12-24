// The unedited channel is a bed and an initial condition. When an edit
// separates two reaches, only the uphill one still has a river feeding it.
// All searches share the metre lattice used by sculpt, collision and tide.
namespace reach{
bool flatAxis(float,float,float&,float&);
float drained(float x,float y),returns(float x,float y);
bool place(int x,int y,watershed::Id &id,float &metres);
float lossAt(watershed::Id id,float metres);
float loss(watershed::Id id,float t,float *blend=nullptr);
extern int count;
constexpr float never=1e9f;
}
namespace river {
constexpr int capacity=N*64;
enum Side : B {Land,Channel,Inlet,Outlet,Held};
struct State {
 float spill,delay,refill,pond;
 int distance;
 Side side;
 bool downstream;
 B turn;    // the dam that placed this cell, where one grid holds several
 Side role;
 bool pooled; // was part of a pool after the last update
 int pool;
 float threshold;
 // Actual route over/around the wall and back to the original bed.
 int feeder,arrival;
 // The dam that holds this stretch of river, plus one, and where it lies
 // along the river (see stretch.h).
 int basin;short bin;
 bool caught,fresh; // was in such a stretch after the last update, or has just joined
};
State stateRoom[2][capacity],*state=stateRoom[0];
int path[capacity],towardOutlet[capacity];
void init(int id){for(int j=0;j<64;j++)state[id*64+j]={};}
int px(int i){return tile[i>>6].x*8+(i&7);}
int py(int i){return tile[i>>6].y*8+((i>>3)&7);}
bool open(int i){return cells[i].bed+.001f<cells[i].z;}
bool edge(int i){
 if((i&7)!=0&&(i&7)!=7&&(i&56)!=0&&(i&56)!=56)return false;
 for(int k=0;k<4;k++)if(neighbour(i,k)<0)return true;
 return false;
}
// Oceans, ponds and level lakes do not acquire a current from ripples.
bool running(float x,float y){
 if(land(x,y)<.12f)return false;
 auto b=habitat(x,y);
 return (b.river()&&stream(b)<0)
     ||district::channel(x,y)<0;
}
bool running(int i){return running(px(i),py(i));}
struct Cut{int high=-1,low=-1;float datum=0,level=0,x=0,y=0;bool diversion=false,island=false;};
int gapRoom[2][N],*gap=gapRoom[0];
int turn;
// Trace the wet edges of the very same triangles as bankMesh::draw
// and tide::shore. A SW-NE seam can carry water through two opposing
// shoulder cuts. The other diagonal crosses solid ground. Never turn a
// corner between two solid block columns into a hole in a built dam.
// Visit every cell of the group in `queue`.
template<class F> Task<> eachCell(int size,F f){
 for(int q=0;q<size;q++){
  if(!(q&127))co_await breath();
  for(int j=0;j<64;j++)f(queue[q]*64+j);
 }
}
Task<int> fill(int start,Side to,Side from=Channel){
 towardOutlet[start]=-1;
 int n=1;path[0]=start;state[start].side=to;
 for(int a=0;a<n;a++){
  if((a&8191)==8191)co_await breath();
  int here=path[a];
  auto visit=[&](int i){
   if(i<0||state[i].side!=from||!open(i))return;
   state[i].side=to;towardOutlet[i]=here;path[n++]=i;
  };
  for(int k=0;k<4;k++)visit(neighbour(here,k));
  for(int k=0;k<2;k++){
   int u=neighbour(here,k),v=neighbour(here,k+2);
   // Where either orthogonal step is wet the normal walk gets there.
   if(u<0||v<0||open(u)||open(v))continue;
   int d=neighbour(u,k+2);
   if(d<0||state[d].side!=from||!open(d))continue;
   if(lookup(px(u),py(u))||lookup(px(v),py(v)))continue;
   visit(d);
  }
 }
 co_return n;
}
Task<Cut> measure(int size,Cut cut,int label);
short mark[capacity];
// The water above and below one wall. Without a wall to go by, take the last.
// With a `label`, only the wall of that name in `mark` counts: rocks in the
// bed have shores of their own.
Task<Cut> split(int size,int &wall,int label=0){
 for(int q=0;q<size;q++)gap[queue[q]]=-1;
 Cut cut;
 co_await eachCell(size,[&](int i){
  auto &s=state[i];
  s.side=Land;s.pool=s.basin=0;s.feeder=s.arrival=-1;
  if(cells[i].depth>.001f)s.side=Channel;
 });
 // The last one will do, so stop there. Asking the survey is the slow part.
 for(int q=size-1;q>=0&&wall<0;q--)if(tile[queue[q]].core)for(int j=63;j>=0&&wall<0;j--){
  int i=queue[q]*64+j;
  if(state[i].side==Channel&&!open(i)&&running(i))wall=i;
 }
 if(wall<0)co_return Cut{};
 // Trace the ORIGINAL wetted component through the obstruction first.
 // A nearby pond, another bend or an ocean edge in the expanded block
 // used to replace the true head or tail of this particular channel.
 auto trace=[&]()->Task<int>{
  int total=1;path[0]=wall;state[wall].side=Inlet;
  for(int a=0;a<total;a++){
   if((a&8191)==8191)co_await breath();
   for(int k=0;k<4;k++){
    int b=neighbour(path[a],k);
    if(b<0||state[b].side!=Channel)continue;
    state[b].side=Inlet;path[total++]=b;
   }
  }
  co_return total;
 };
 int total=co_await trace();
 for(int a=0;a<total;a++){
  int i=path[a];
  if(cells[i].depth>.012f&&open(i)&&edge(i)&&running(i)){
   if(cut.high<0||cells[i].z>cells[cut.high].z)cut.high=i;
   if(cut.low<0||cells[i].z<cells[cut.low].z)cut.low=i;
  }
 }
 // The highest and lowest ends can both lie on one side of the dam, up a
 // side stream that joins there. Then the river looked open and was never
 // held back. Take the stretches of water that the wall itself parts, leave
 // out narrow side streams, and order them along the current at the wall.
 int above=-1,below=-1;
 if(float u,v;cut.high>=0&&reach::flatAxis(px(wall),py(wall),u,v)){
  struct Stretch{int start,touch;float along;bool ends;};
  Stretch part[16];int parts=0,most=0;
  auto touches=[&](int i){
   for(int k=0;k<4;k++){int a=neighbour(i,k);if(a>=0&&state[a].side==Inlet&&!open(a)&&(!label||mark[a]==label))return true;}
   return false;
  };
  for(int q=0;q<size*64&&parts<16;q++){
   if(!(q&8191))co_await breath();
   int i=queue[q>>6]*64+(q&63);
   if(state[i].side!=Inlet||!open(i)||!touches(i))continue;
   Stretch s={i,0,0,false};
   int n=co_await fill(i,Outlet,Inlet);double sum=0;
   for(int a=0;a<n;a++){
    int b=path[a];
    if(touches(b)){s.touch++;sum+=(px(b)-px(wall))*u+(py(b)-py(wall))*v;}
    if(!s.ends)s.ends=cells[b].depth>.012f&&edge(b)&&running(b);
   }
   if(!s.ends)continue;
   s.along=float(sum/s.touch);most=mx(most,s.touch);part[parts++]=s;
  }
  float lo=1e9f,hi=-1e9f;
  for(int k=0;k<parts;k++){
   auto &s=part[k];if(s.touch*5<most*2)continue;
   if(s.along<lo){lo=s.along;above=s.start;}
   if(s.along>hi){hi=s.along;below=s.start;}
  }
  if(above==below||hi-lo<2)above=below=-1;
 }
 for(int q=0;q<size;q++)for(int j=0;j<64;j++){
  auto &s=state[queue[q]*64+j];if(s.side!=Land)s.side=Channel;
 }
 if(cut.high<0)co_return Cut{};
 if(above>=0){cut.high=above;cut.low=below;}
 else if(cells[cut.high].z-cells[cut.low].z<.001f){
  // A metre-scale patch may fall entirely on one quantized contour.
  // Take the surveyed downstream direction, excluding lakes and sea.
  float u,v,lo=1e9f,hi=-1e9f;
  if(!reach::flatAxis(px(wall),py(wall),u,v))co_return Cut{};
  total=co_await trace();
  for(int a=0;a<total;a++){
   int i=path[a];state[i].side=Channel;
   if(cells[i].depth<=.012f||!open(i)||!edge(i)||!running(i))continue;
   float along=(px(i)-px(wall))*u+(py(i)-py(wall))*v;
   if(along<lo){lo=along;cut.high=i;}
   if(along>hi){hi=along;cut.low=i;}
  }
  if(hi-lo<6)co_return Cut{};
 }
 co_await fill(cut.high,Inlet);
 if(state[cut.low].side==Inlet){
  // A diagonal bank can appear closed from the air. Locate the nearest
  // metre on a real bypass so the shovel can point to the missing fill.
  int best=-1;float distance=1e9f;
  for(int i=cut.low;i>=0;i=towardOutlet[i]){
   float d=sq(px(i)-px(wall))+sq(py(i)-py(wall));
   if(d<distance){distance=d;best=i;}
  }
  for(int q=0;q<size;q++)gap[queue[q]]=best;
  // A breach between embankments restores the ordinary river stage.
  // Only a detached obstruction has flow splitting around both flanks.
  for(int q=0;q<size;q++)for(int j=0;j<64;j++){
   int i=queue[q]*64+j;
   if(state[i].side!=Channel||open(i))continue;
   for(int k=0;k<4;k++){
    int a=neighbour(i,k);
    if(a<0||state[a].side==Land)co_return Cut{};
   }
  }
  Cut bypass;bypass.island=true;co_return bypass;
 }
 co_await fill(cut.low,Outlet);
 co_return co_await measure(size,cut,label);
}
Task<int> barrier(int size,int &wall,int &count);
// Is this the only solid ground in the river?
Task<bool> alone(int size,int wall){
 int solid=0,n=1;
 co_await eachCell(size,[&](int i){mark[i]=0;if(state[i].side!=Land&&!open(i))solid++;});
 path[0]=wall;mark[wall]=1;
 for(int a=0;a<n;a++)for(int k=0;k<4;k++){
  int b=neighbour(path[a],k);
  if(b<0||mark[b]||state[b].side==Land||open(b))continue;
  mark[b]=1;path[n++]=b;
 }
 co_return n==solid;
}
// A rock in the bed parts nothing, and its shores are not those of the dam.
// Taken for the dam, it let the whole river back in. So once there is more
// than one, find the wall that does part the river.
Task<Cut> partition(int size){
 int wall=-1;
 auto cut=co_await split(size,wall);
 if(wall<0||co_await alone(size,wall))co_return cut;
 co_await breath();
 int other=-1,count=0,label=co_await barrier(size,other,count);
 co_await breath();
 // Several dams that `chain` could not put in order keep the single cut.
 if(label&&(count==1||cut.high<0)){
  auto held=co_await split(size,other,label);
  if(held.high>=0)co_return held;
  co_await breath();
 }
 wall=-1;co_return co_await split(size,wall);
}
// Where the pool meets its wall, and how far each cell lies from there. With
// several dams, `label` names the wall in `mark`.
Task<Cut> measure(int size,Cut cut,int label){
 // Shortest wet-path distance from the obstruction, rather than distance
 // from the camera. Disconnected channels must keep their own supply.
 int n=0;double sum=0,level=0;
 co_await eachCell(size,[&](int i){
  if(state[i].side!=Inlet)return;
  for(int k=0;k<4;k++){
   int b=neighbour(i,k);
   if(b>=0&&state[b].side==Channel&&!open(b)&&(!label||mark[b]==label)){
    path[n++]=i;cut.x+=px(i);cut.y+=py(i);sum+=cells[i].z;level+=cells[i].level;break;
   }
  }
 });
 if(!n)co_return Cut{};
 cut.x/=n;cut.y/=n;cut.datum=sum/n;cut.level=level/n;
 // A fork may carry the inlet away without feeding the blocked arm.
 co_await eachCell(size,[&](int i){
  
  if(state[i].side==Inlet&&cells[i].z<cut.datum-.15f&&edge(i))cut.diversion=true;
 });
 // Reach the original outlet through the unraised river, even if the
 // shape cuts diagonally across many tiles.
 for(int q=0;q<size;q++)for(int j=0;j<64;j++)state[queue[q]*64+j].distance=-1;
 for(int a=0;a<n;a++)state[path[a]].distance=0;
 for(int a=0;a<n;a++){
  if((a&8191)==8191)co_await breath();
  for(int k=0;k<4;k++){
   int i=neighbour(path[a],k);
   if(i<0||state[i].distance>=0||state[i].side==Land)continue;
   state[i].distance=state[path[a]].distance+1;path[n++]=i;
  }
 }
 if(state[cut.low].distance<0)co_return Cut{};
 co_return cut;
}
// Enlarge a closed reach along the natural waterway, with dry margins
// for bypasses. Reserve half the tile budget for actual user edits.
int halo;
// The water between two dams is one body, so both have to be solved together.
// Look along the river for the next wall and take in the stretch up to it.
Task<> bridge(int &size,int *steps){
 constexpr int most=N,slots=4*N,reach=150,margin=16;
 static struct Spot{int x,y;short from,to;} spot[most];
 static int name[slots],order[most];
 auto find=[&](int x,int y){
  int h=seed(x,y)&(slots-1);
  while(name[h]&&(spot[name[h]-1].x!=x||spot[name[h]-1].y!=y))h=(h+1)&(slots-1);
  return h;
 };
 // Is there another wall in a river nearby at all?
 int x0=1<<30,y0=x0,x1=-x0,y1=-x0;
 for(int q=0;q<size;q++){auto &t=tile[queue[q]];x0=mn(x0,t.x);x1=mx(x1,t.x);y0=mn(y0,t.y);y1=mx(y1,t.y);}
 static bool wall[N];bool any=false;
 for(int t=0;t<tiles;t++){
  wall[t]=false;
  auto &a=tile[t];
  if(steps[t]!=-2||!a.core||a.x<x0-reach||a.x>x1+reach||a.y<y0-reach||a.y>y1+reach)continue;
  if(a.dirty)refresh(t);
  if(a.wet)for(int j=0;j<64&&!wall[t];j++)wall[t]=cells[t*64+j].depth>.3f&&!open(t*64+j);
  any|=wall[t];
 }
 if(!any)co_return;
 co_await breath();
 memset(name,0,sizeof name);
 int n=0,met=-1;
 auto add=[&](int x,int y,int d){
  const int h=find(x,y);if(name[h]||n==most)return;
  spot[n]={x,y,short(d),-1};name[h]=++n;
 };
 for(int q=0;q<size;q++)if(tile[queue[q]].wet)add(tile[queue[q]].x,tile[queue[q]].y,0);
 for(int q=0;q<n;q++){
  if(!(q&31))co_await breath();
  auto s=spot[q];
  if(s.from>=reach||(met>=0&&s.from>met+margin))break;
  for(int k=0;k<4;k++){
   const int x=s.x+dx[k],y=s.y+dy[k],t=get(x,y);
   if(t>=0){if(wall[t]&&met<0)met=s.from+1;}
   else if(shoreDistance(x*8+4,y*8+4)>14)continue;
   add(x,y,s.from+1);
  }
 }
 if(met<0)co_return;
 // Keep what lies on the way there, not the arms that lead elsewhere.
 int m=0;
 for(int i=0;i<n;i++){
  const int t=get(spot[i].x,spot[i].y);
  if(t>=0&&wall[t]){spot[i].to=0;order[m++]=i;}
 }
 for(int q=0;q<m;q++){
  if(!(q&255))co_await breath();
  auto &s=spot[order[q]];
  if(s.to>met+margin)break;
  for(int k=0;k<4;k++){
   const int h=find(s.x+dx[k],s.y+dy[k]);
   if(name[h]&&spot[name[h]-1].to<0){spot[name[h]-1].to=s.to+1;order[m++]=name[h]-1;}
  }
 }
 int need=0;
 auto between=[&](Spot &s){return s.to>=0&&s.from+s.to<=met+margin;};
 for(int i=0;i<n;i++)if(between(spot[i])&&get(spot[i].x,spot[i].y)<0)need++;
 // Too wide a river for that. The two go on by themselves.
 if(need>(N/2-halo)/2)co_return;
 for(int i=0;i<n;i++){
  if(!(i&31))co_await breath();
  if(!between(spot[i]))continue;
  int t=get(spot[i].x,spot[i].y);
  if(t<0){t=get(spot[i].x,spot[i].y,true);if(t<0)continue;halo++;}
  else if(steps[t]!=-2)continue;
  steps[t]=-1;tile[t].seen=true;queue[size++]=t;
  if(tile[t].dirty)refresh(t);
  tile[t].stale=false;
 }
}
Task<> extend(int &size,int rings=28){
 // A new halo can connect two groups that began this update apart.
 // Track membership in this search independently of the per-update flag.
 static int steps[N],order[N];int n=0;
 for(int j=0;j<N;j++)steps[j]=-2;
 for(int q=0;q<size;q++){
  int id=queue[q];steps[id]=-1;
  if(tile[id].core&&tile[id].wet){steps[id]=0;order[n++]=id;}
 }
 for(int q=0;q<n;q++){
  if(!(q&15))co_await breath();
  int id=order[q];
  if(steps[id]<=2)tile[id].bank=true;
  if(steps[id]>=rings)continue;
  for(int k=0;k<4;k++){
   int x=tile[id].x+dx[k],y=tile[id].y+dy[k],a=get(x,y);
   if(a<0){
    if(halo>=N/2||shoreDistance(x*8+4,y*8+4)>14)continue;
    a=get(x,y,true);if(a<0)continue;
    halo++;
   }
   if(steps[a]==-2){
    tile[a].seen=true;queue[size++]=a;steps[a]=-1;
    if(tile[a].dirty)refresh(a);
    tile[a].stale=false;
   }
   if(steps[a]<0){steps[a]=steps[id]+1;order[n++]=a;}
  }
 }
 if(rings==28)co_await bridge(size,steps);
 // An extension can meet an older edit group. Solve that group as well.
 for(int q=0;q<size;q++)for(int k=0;k<4;k++){
  auto &t=tile[queue[q]];
  int a=get(t.x+dx[k],t.y+dy[k]);
  if(a<0||steps[a]!=-2)continue;
  tile[a].seen=true;queue[size++]=a;steps[a]=-1;
  if(tile[a].dirty)refresh(a);
  tile[a].stale=false;
 }
}
constexpr float rise=.14f;
// One gauge per connected edit group. Positions are in the world frame.
// `up` and `down` are one more than the tile of another station, or 0. The
// water passes this dam at `brim`. A taller dam below can raise it to `crest`.
struct Gauge{int station;float datum,crest;bool spills,diverts;float x,y,passing,wait;int lip,up,down;float brim;};
float raise=dry;
Gauge meterRoom[2][N],*meter=meterRoom[0];
constexpr int maxJoints=16;
#include "reservoir.h"
bool parked(int i){
 auto &s=state[i];
 if(s.basin&&lake::pool[s.basin-1].hold>0)return lake::pool[s.basin-1].hold>reach::never/2&&lake::pool[s.basin-1].steady>5;
 return s.pool?lake::pool[s.pool-1].hold>reach::never/2:s.refill>reach::never/2;
}
void resetGauge(int size){
 bool work=false;
 for(int q=0;q<size&&!work;q++)if(tile[queue[q]].core&&tile[queue[q]].wet)
  for(int j=0;j<64;j++){
   int i=queue[q]*64+j;auto &n=cells[i];
   if(n.depth>.001f&&n.bed>n.z-n.depth+.01f&&running(i)){work=true;break;}
  }
 for(int q=0;q<size;q++)meter[queue[q]]={work?-1:-2,0,0,false,false};
}
API(riverGap) int bypass(int x,int y,int axis){
 update();int t=get(x>>3,y>>3);
 if(t<0||gap[t]<0)return 0;
 return axis==2?1:axis?py(gap[t]):px(gap[t]);
}
API(riverStatus) int status(int x,int y){
 update();
 int t=get(x>>3,y>>3);if(t<0)return 0;
 auto &g=meter[t];if(g.station<0)return g.station==-1?1:0;
 if(g.diverts)return 5;
 if(!g.spills)return 2;
 return cells[g.station].level<g.brim?3:4;
}
API(riverGauge) float gauge(int x,int y){
 update();
 int t=get(x>>3,y>>3);if(t<0)return 0;
 auto &g=meter[t];if(g.station<0)return 0;
 return mx(0,cells[g.station].level-g.datum);
}
API(riverLip) int lip(int x,int y,int axis){
 update();
 int t=get(x>>3,y>>3);
 if(t<0||meter[t].station<0||meter[t].lip<0)return axis?y:x;
 return axis?py(meter[t].lip):px(meter[t].lip);
}
// A passable constriction accelerates the stream and raises its local
// stage slightly. Estimate the fraction of the original cross section
// displaced by fill, averaged along the obstruction. Never start a pool
// or publish a downstream loss for this. The normal wetting pass below
// will admit only bank cells reachable from that elevated waterline.
void constriction(int size){
 int origin=gap[queue[0]];
 if(origin<0)return;
 float u,v;
 if(!reach::flatAxis(px(origin),py(origin),u,v))return;
 int x=px(origin),y=py(origin);
 auto along=[&](int i){return (px(i)-x)*u+(py(i)-y)*v;};
 auto across=[&](int i){return (py(i)-y)*u-(px(i)-x)*v;};
 float lo=1e9f,hi=-1e9f,left=lo,right=hi;
 for(int q=0;q<size;q++)for(int j=0;j<64;j++){
  int i=queue[q]*64+j;
  if(state[i].side!=Channel||open(i))continue;
  float a=along(i),b=across(i);
  lo=mn(lo,a);hi=mx(hi,a);left=mn(left,b);right=mx(right,b);
 }
 if(lo>hi)return;
 float area=0,lost=0;
 for(int q=0;q<size;q++)for(int j=0;j<64;j++){
  int i=queue[q]*64+j;auto &n=cells[i];
  if(state[i].side!=Inlet&&(state[i].side!=Channel||open(i)))continue;
  float a=along(i);if(a<lo-1||a>hi+1)continue;
  area+=n.depth;
  lost+=mn(n.depth,mx(0,n.bed-(n.z-n.depth)));
 }
 if(lost<.001f)return;
 // Bounded velocity head. Keep the extra water local even on a flat
 // survey reach, and blend back to the normal level before the grid ends.
 float lift=mn(.32f,.5f*lost/area);
 for(int q=0;q<size;q++)for(int j=0;j<64;j++){
  int i=queue[q]*64+j;
  if(state[i].side!=Inlet)continue;
  float a=along(i),b=across(i);
  float d=mx(0,mx(lo-a,a-hi))+mx(0,mx(left-b,b-right));
  float rise=lift*sm(38,5,d);
  if(rise>.001f)cells[i].head=cells[i].z+rise;
 }
}
// A pool that escapes somewhere else stands no higher than cap. The water
// returns to this river below the dam, or it is lost to another one.
Task<> solve(int size,Cut cut,float cap=-dry,bool returns=true){
 if(cut.high<0){if(cut.island)constriction(size);co_return;}

 // Minimax flood from the downstream reach. A ditch around either bank
 // is an outlet too. Preserve the original spill field for isolated pools.
 auto rim=[](int i){
  for(int k=0;k<4;k++){int a=neighbour(i,k);if(a>=0&&state[a].side!=state[i].side)return true;}
  return false;
 };
 len=0;
 co_await eachCell(size,[&](int i){
  auto &n=cells[i];auto &s=state[i];
  s.spill=n.spill;n.spill=-dry;n.slot=0;
  if(s.side==Outlet){
   path[i]=i;towardOutlet[i]=-1;n.spill=n.bed;
   // Every cell of the bed starts at its own level. Only its rim leads on.
   if(rim(i))put(i,false);else n.slot=-1;
  }
 });
 float saddle=-dry;int lipAt=-1;
 for(int t=1;len;t++){
  if(!(t&4095))co_await breath();
  int i=pop(false);
  if(state[i].side==Inlet){saddle=cells[i].spill;lipAt=path[i];break;}
  for(int j=0;j<4;j++){
   int a=neighbour(i,j);
   if(a<0||cells[a].slot)continue;
   towardOutlet[a]=i;path[a]=cells[a].bed>=cells[i].spill?a:path[i];
   cells[a].spill=mx(cells[a].bed,cells[i].spill);put(a,false);
  }
 }
 len=0;
 co_await eachCell(size,[&](int i){
  auto &n=cells[i];n.slot=0;n.spill=state[i].spill;
 });
 float brim=saddle;
 const bool drowned=lipAt>=0&&raise>saddle;
 if(drowned)saddle=raise;
 const bool flank=cap<saddle||drowned;
 saddle=mn(saddle,cap);brim=mn(brim,saddle);
 if(lipAt<0||saddle<=cut.datum+.0005f)co_return;
 const bool lost=flank&&!returns;
 // Keep the descending part of the minimax path. A spill around a
 // shoulder must enter the channel there, not across the whole toe.
 int exit=lipAt,travel=0;
 while(towardOutlet[exit]>=0){
  exit=towardOutlet[exit];travel++;
 }
 int queueEnd=1;path[0]=exit;state[exit].arrival=travel;
 for(int q=0;q<queueEnd;q++){
  if((q&8191)==8191)co_await breath();
  for(int k=0;k<4;k++){
   int a=neighbour(path[q],k);
   if(a<0||state[a].side!=Outlet||state[a].arrival>=0)continue;
   state[a].arrival=state[path[q]].arrival+1;path[queueEnd++]=a;
  }
 }
 // A continuously supplied river stores water up to the lowest escape
 // pass, even when the inflow crosses the local tile boundary below it.
 float supply=cut.diversion?cut.datum:saddle+.14f;
 float crest=mn(supply,saddle);
 // Once the lowest saddle is submerged it can carry a limited flow.
 // Estimate the available cross section from head above that saddle.
 float overflow=mn(.14f,mx(0,supply-saddle));
 float stage=crest+overflow;
 int station=-1;
 float fillTime=mx(0,crest-cut.level)/rise;
 co_await eachCell(size,[&](int i){
  auto &n=cells[i];auto &s=state[i];
  if(s.side==Inlet){
   n.head=mx(n.z,stage);
   // The backwater front moves uphill as the pool reaches the next
   // contour. Higher stretches carry on flowing until then.
   if(n.level<stage)s.delay=mx(0,n.level-cut.level)/rise;
   if(s.distance==0&&(station<0||ab(n.z-cut.datum)<ab(cells[station].z-cut.datum)))station=i;
  }
  if(s.side!=Outlet)return;
  float pond=mn(n.z,mx(n.bed,n.spill));
  // Fade disturbances into the open boundary, never at a tile edge.
  float reach=sm(174,122,s.distance);
  s.pond=mix(n.z,pond,reach);
  // A free overfall is shallow at the toe. As stored inflow starts
  // spilling, the original discharge recovers down the channel.
  float through=overflow>0&&!lost?mix(mn(n.z,pond+.86f*root(overflow)),n.z,sm(5,40,s.distance)):pond;
  // Keep the outlet dry until the connecting cascade actually arrives.
  s.feeder=flank?-1:exit;
  n.head=mix(n.z,through,reach);
  float lag=mx(0,s.distance-2)/10;
  // A released pool falls at once. Only the river's own level waits.
  if(!s.downstream)s.delay=n.level>n.z+.3f?0:lag;
  float refill=refillDelay(lag);
  if(overflow>0&&!lost)s.refill=fillTime+(s.downstream?mn(refill,mx(0,s.refill-fillTime)):refill);
  else s.refill=0;
  s.downstream=true;
 });
 if(station<0)co_return;
 co_await eachCell(size,[&](int i){if(state[i].side==Inlet)state[i].basin=(station>>6)+1;});
 for(int q=0;q<size;q++)meter[queue[q]]={station,cut.datum,crest,overflow>0,cut.diversion,cut.x,cut.y,overflow>0&&!lost?3.35f:0.f,fillTime,flank?-1:lipAt,0,0,brim};
 if(cut.diversion)co_return;
 // Connect the saddle to the downstream river with a shallow spillway.
 // Each step is bounded by the lowest remaining pass. Keep the donor
 // link even across raised cells that were originally part of the river.
 if(!flank)for(int i=lipAt;i!=exit;){
  int a=towardOutlet[i];
  state[a].feeder=i;state[a].turn=B(turn);
  i=a;
 }
 // Back up the spillway over each intervening sill. Independent film
 // heights can otherwise demand more head from a lower feeder forever.
 float tail=dry;
 if(!flank)for(int i=exit;i!=lipAt;i=state[i].feeder){
  auto &n=cells[i];
  tail=mn(stage,mx(tail,mx(n.bed+.14f,n.spill+.07f)));
  n.head=mx(n.head,tail);
 }
 auto admit=[&](int i){
  auto &n=cells[i];auto &s=state[i];
  s.turn=B(turn);s.pool=(station>>6)+1;s.threshold=n.spill;s.delay=s.refill=0;
  n.head=s.side==Inlet?mx(n.z,stage):stage;
 };
 // Flood from upstream in order of entry height. Remember each cell's
 // minimum connecting pass so dry hollows wait for the rim to be reached.
 co_await eachCell(size,[&](int i){
  auto &n=cells[i];n.slot=0;
  if(state[i].side!=Inlet||n.bed>=stage)return;
  n.spill=n.bed;
  if(rim(i))put(i,false);else{n.slot=-1;admit(i);}
 });
 int queued=0,next=0;
 for(int t=1;next<queued||len;t++){
  if(!(t&4095))co_await breath();
  int i=next<queued?path[next++]:pop(false);auto &n=cells[i];
  if(next==queued)next=queued=0;
  admit(i);
  for(int k=0;k<4;k++){
   int a=neighbour(i,k);if(a<0||state[a].side==Outlet||state[a].feeder>=0)continue;
   auto &b=cells[a];if(b.slot||b.bed>=stage-.002f)continue;
   // Another pool gets here first.
   if(state[a].pool&&state[a].turn!=turn&&state[a].threshold<=mx(n.spill,b.bed))continue;
   b.spill=mx(n.spill,b.bed);
   // Do not flood the entire downstream plain through an overtopped
   // crest. Beyond the lip only the downhill outflow is supplied.
   if(b.spill>=crest-.001f&&b.bed<crest-.2f)continue;
   // Ground below the present level floods with it, in no special order.
   if(b.bed<=n.spill&&queued<capacity){b.slot=-1;path[queued++]=a;}
   else put(a,false);
  }
 }
 co_await eachCell(size,[&](int i){
  cells[i].spill=state[i].spill;cells[i].slot=0;
 });
}
#include "dam-chain.h"
}
