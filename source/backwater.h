// The unedited channel is a bed and an initial condition. When an edit
// separates two reaches, only the uphill one still has a river feeding it.
// All searches share the metre lattice used by sculpt, collision and tide.
namespace river {
constexpr int capacity=N*64;
enum Side : B {Land,Channel,Inlet,Outlet};
struct State {
 float spill,delay,refill,pond;
 int distance;
 Side side;
 bool downstream;
};
State state[capacity];
int path[capacity];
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
bool running(int i){
 int x=px(i),y=py(i);
 if(land(x,y)<.12f)return false;
 auto b=habitat(x,y);
 return ((b.kind==1||b.kind==2||b.kind==4||b.kind==8)&&stream(b)<0)
     ||district::channel(x,y)<0;
}
struct Cut{int high=-1,low=-1;float datum=0,level=0;bool diversion=false;};
Cut partition(int size){
 Cut cut;
 bool wall=false;
 for(int q=0;q<size;q++)for(int j=0;j<64;j++){
  int i=queue[q]*64+j;auto &s=state[i];
  s.side=Land;
  if(cells[i].depth<=.001f)continue;
  s.side=Channel;
  if(!open(i)){wall=true;continue;}
  if(cells[i].depth>.15f&&edge(i)){
   if(cut.high<0||cells[i].z>cells[cut.high].z)cut.high=i;
   if(cut.low<0||cells[i].z<cells[cut.low].z)cut.low=i;
  }
 }
 if(!wall||cut.high<0||cells[cut.high].z-cells[cut.low].z<.0005f||
    !running(cut.high)||!running(cut.low))return {};
 // Trace open water, including gaps left between brush strokes.
 auto fill=[](int start,Side to){
  int n=1;path[0]=start;state[start].side=to;
  for(int a=0;a<n;a++)for(int k=0;k<4;k++){
   int i=neighbour(path[a],k);
   if(i<0||state[i].side!=Channel||!open(i))continue;
   state[i].side=to;path[n++]=i;
  }
 };
 fill(cut.high,Inlet);
 if(state[cut.low].side==Inlet)return {};
 fill(cut.low,Outlet);
 // Shortest wet-path distance from the obstruction, rather than distance
 // from the camera. Disconnected channels must keep their own supply.
 int n=0;double sum=0,level=0;
 for(int q=0;q<size;q++)for(int j=0;j<64;j++){
  int i=queue[q]*64+j;
  if(state[i].side!=Inlet)continue;
  for(int k=0;k<4;k++){
   int b=neighbour(i,k);
   if(b>=0&&state[b].side==Channel&&!open(b)){
    path[n++]=i;sum+=cells[i].z;level+=cells[i].level;break;
   }
  }
 }
 if(!n)return {};
 cut.datum=sum/n;cut.level=level/n;
 // A fork may carry the inlet away without feeding the blocked arm.
 for(int q=0;q<size;q++)for(int j=0;j<64;j++){
  int i=queue[q]*64+j;
  if(state[i].side==Inlet&&cells[i].z<cut.datum-.15f&&edge(i))cut.diversion=true;
 }
 // Reach the original outlet through the unraised river, even if the
 // shape cuts diagonally across many tiles.
 for(int q=0;q<size;q++)for(int j=0;j<64;j++)state[queue[q]*64+j].distance=-1;
 for(int a=0;a<n;a++)state[path[a]].distance=0;
 for(int a=0;a<n;a++)for(int k=0;k<4;k++){
  int i=neighbour(path[a],k);
  if(i<0||state[i].distance>=0||state[i].side==Land)continue;
  state[i].distance=state[path[a]].distance+1;path[n++]=i;
 }
 if(state[cut.low].distance<0)return {};
 return cut;
}
// Enlarge a closed reach along the natural waterway, with dry margins
// for bypasses. Reserve half the tile budget for actual user edits.
int halo;
void extend(int &size){
 // A new halo can connect two groups that began this update apart.
 // Track membership in this search independently of the per-update flag.
 int steps[N],order[N],n=0;
 for(int j=0;j<N;j++)steps[j]=-2;
 for(int q=0;q<size;q++){
  int id=queue[q];steps[id]=-1;
  if(tile[id].core&&tile[id].wet){steps[id]=0;order[n++]=id;}
 }
 for(int q=0;q<n;q++){
  int id=order[q];
  if(steps[id]>=19)continue;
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
   }
   if(steps[a]<0){steps[a]=steps[id]+1;order[n++]=a;}
  }
 }
 // An extension can meet an older edit group. Solve that group as well.
 for(int q=0;q<size;q++)for(int k=0;k<4;k++){
  auto &t=tile[queue[q]];
  int a=get(t.x+dx[k],t.y+dy[k]);
  if(a<0||steps[a]!=-2)continue;
  tile[a].seen=true;queue[size++]=a;steps[a]=-1;
  if(tile[a].dirty)refresh(a);
 }
}
constexpr float rise=.14f;
// One gauge per connected edit group. Positions are in the world frame.
struct Gauge{int station;float datum,crest;bool spills,diverts;};
Gauge meter[N];
void resetGauge(int size){
 bool work=false;
 for(int q=0;q<size&&!work;q++)if(tile[queue[q]].core&&tile[queue[q]].wet)
  for(int j=0;j<64;j++){
   int i=queue[q]*64+j;auto &n=cells[i];
   if(n.depth>.001f&&n.bed>n.z-n.depth+.01f&&running(i)){work=true;break;}
  }
 for(int q=0;q<size;q++)meter[queue[q]]={work?-1:-2,0,0,false,false};
}
API(riverStatus) int status(int x,int y){
 update();
 int t=get(x>>3,y>>3);if(t<0)return 0;
 auto &g=meter[t];if(g.station<0)return g.station==-1?1:0;
 if(g.diverts)return 5;
 if(!g.spills)return 2;
 return cells[g.station].level<g.crest?3:4;
}
API(riverGauge) float gauge(int x,int y){
 update();
 int t=get(x>>3,y>>3);if(t<0)return 0;
 auto &g=meter[t];if(g.station<0)return 0;
 return mx(0,cells[g.station].level-g.datum);
}
void solve(int size,Cut cut){
 if(cut.high<0)return;
 float high=cells[cut.high].z,low=cells[cut.low].z;
 if(high-low<.001f)return;
 // Minimax flood from the downstream reach. A ditch around either bank
 // is an outlet too. Preserve the original spill field for isolated pools.
 len=0;
 for(int q=0;q<size;q++)for(int j=0;j<64;j++){
  int i=queue[q]*64+j;auto &n=cells[i];auto &s=state[i];
  s.spill=n.spill;n.spill=-dry;n.slot=0;
  if(s.side==Outlet){
   n.spill=n.bed;put(i,false);
  }
 }
 float saddle=-dry;
 while(len){
  int i=pop(false);
  if(state[i].side==Inlet){saddle=cells[i].spill;break;}
  for(int j=0;j<4;j++){
   int a=neighbour(i,j);
   if(a<0||cells[a].slot)continue;
   cells[a].spill=mx(cells[a].bed,cells[i].spill);put(a,false);
  }
 }
 len=0;
 for(int q=0;q<size;q++)for(int j=0;j<64;j++){
  int i=queue[q]*64+j;auto &n=cells[i];n.slot=0;n.spill=state[i].spill;
 }
 if(saddle<=cut.datum+.0005f)return;
 float supply=cut.diversion?cut.datum:high;
 float crest=mn(supply,saddle);
 // Once the lowest saddle is submerged it can carry a limited flow.
 // Estimate the available cross section from head above that saddle.
 float overflow=mn(.12f,mx(0,supply-saddle));
 float stage=crest+overflow;
 int station=-1;
 float fillTime=mx(0,crest-cut.level)/rise;
 for(int q=0;q<size;q++)for(int j=0;j<64;j++){
  int i=queue[q]*64+j;auto &n=cells[i];auto &s=state[i];
  if(s.side==Inlet){
   n.head=mx(n.z,stage);
   // The backwater front moves uphill as the pool reaches the next
   // contour. Higher stretches carry on flowing until then.
   if(n.level<stage)s.delay=mx(0,n.level-cut.level)/rise;
   if(s.distance==0&&(station<0||ab(n.z-cut.datum)<ab(cells[station].z-cut.datum)))station=i;
  }
  if(s.side!=Outlet)continue;
  float pond=mn(n.z,mx(n.bed,n.spill));
  // Fade disturbances into the open boundary, never at a tile edge.
  float reach=sm(174,122,s.distance);
  s.pond=mix(n.z,pond,reach);
  float through=overflow>0?mn(n.z,pond+.62f*root(overflow)):pond;
  n.head=mix(n.z,through,reach);
  float lag=mx(0,s.distance-2)/10;
  if(!s.downstream)s.delay=lag;
  if(overflow>0)s.refill=fillTime+(s.downstream?mn(lag,mx(0,s.refill-fillTime)):lag);
  else s.refill=0;
  s.downstream=true;
 }
 for(int q=0;q<size;q++)meter[queue[q]]={station,cut.datum,crest,overflow>0,cut.diversion};
 // Wet only terrain reachable from the reservoir. A bank lower than
 // its stage floods, a hollow behind a higher ridge remains dry.
 int n=0;
 for(int q=0;q<size;q++)for(int j=0;j<64;j++){
  int i=queue[q]*64+j;
  if(state[i].side==Inlet&&cells[i].bed<stage)path[n++]=i;
 }
 for(int a=0;a<n;a++)for(int k=0;k<4;k++){
  int i=neighbour(path[a],k);if(i<0)continue;
  auto &b=cells[i];
  if(state[i].side==Inlet||state[i].side==Outlet||b.bed>=stage-.002f||b.head>=stage)continue;
  b.head=stage;
  if(b.depth>.001f)state[i].delay=mx(0,b.level-cut.level)/rise;
  path[n++]=i;
 }
}
}
