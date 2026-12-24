// Embedded in runoff. The metre grid decides when a flow is obstructed.
// Beyond it only downstream links of changed rivers need state. Survey
// coordinates and profile heights always come from the existing chart.
namespace reach {
using watershed::Id;
#include "directions.inc"
constexpr int reserve=reaches, routes=5, maxSources=128, maxLinks=32768, bins=8192;
const int *line(int k){return (const int*)(district::bytes+4+5*k);}
bool reverse(int k){return (reversed[k>>3]>>(k&7))&1;}
float length(int k){
 auto p=line(k);
 return root(sq(p[2]-p[0])+sq(p[3]-p[1]));
}
float width(int k){return line(k)[4]&2047;}
float along(int k,float t){return reverse(k)?1-t:t;}
int streamId(Habitat);
float reserveX(int,float);
bool flatAxis(float x,float y,float &u,float &v){
 auto b=habitat(x,y);
 if(b.river()&&stream(b)<0){
  int k=streamId(b);
  u=reserveX(k,b.y-1)-reserveX(k,b.y+1);v=-2;
  float length=root(u*u+4);u/=length;v/=length;return true;
 }
 if(!district::ready)return false;
 auto sample=district::at(x,y);
 if(sample.water>0)return false;
 if(sample.reach>=drawn::first){auto p=drawn::sample(x,y);u=p.u;v=p.v;return p.id>=0;}
 if(sample.reach>=watershed::first){
  auto &e=watershed::arc(sample.reach);
  int a=1;while(a<watershed::parts&&e.s[a]<sample.t)++a;
  float size=e.s[a]-e.s[a-1];
  u=(e.x[a]-e.x[a-1])/size;v=(e.y[a]-e.y[a-1])/size;
  return true;
 }
 int id=sample.reach;
 // Wide horizontal lake swaths lack a fluvial downstream axis.
 if(id<0||id>=reaches||width(id)>165)return false;
 auto a=line(id);if(a[1]==a[3]&&width(id)==70)return false;
 float scale=(reverse(id)?-1:1)/mx(1,length(id));
 u=(a[2]-a[0])*scale;v=(a[3]-a[1])*scale;
 return true;
}
// The reserve streams are analytical, independent of the survey. Their
// elevations descend toward negative local Y. Integrate their actual bends.
float course[5][451];
float reserveX(int k,float y){
 return k==2?96-63*sin1(.008f*y):reserveAxis(k==0?1:k==1?2:k==3?4:8,y);
}
int streamId(Habitat b){
 switch(b.kind){
 case 1:return 0;
 case 2:return ab(b.x-reserveX(1,b.y))-19-6*sin1(.026f*b.y)<=ab(b.x-reserveX(2,b.y))-8?1:2;
 case 4:return 3;
 case 8:return 4;
 default:return -1;
 }
}
float station(int k,float y){
 auto a=course[k];
 if(a[450]==0)for(int i=1;i<=450;i++){
  float v=1800-i*8;
  a[i]=a[i-1]+root(64+sq(reserveX(k,v)-reserveX(k,v+8)));
 }
 float t=mn(449.99997f,mx(0,(1800-y)/8));int i=int(t);
 return mix(a[i],a[i+1],t-i);
}
// River time follows the near solver at 10 m/s. Compress intercity
// distances continuously so a continental change is watchable in game.
double delay(double d){
 if(d<=190)return d*.1;
 double u=d-190;
 return 19+u/(10+.009*u)+u/4000;
}
// Inverse of delay. Solve the positive quadratic root without subtracting
// two nearly equal terms on the approach to the accelerated reaches.
double metres(double t){
 if(t<=19)return 10*t;
 double v=t-19,b=1+10./4000-.009*v,a=.009/4000;
 double r=__builtin_sqrt(b*b+40*a*v);
 return 190+(b>0?20*v/(r+b):(r-b)/(2*a));
}
constexpr double drainRamp=4.25*10,wetRamp=2.8*10*(closureScale+1)/closureScale;
struct Event{double at;float target;};
struct Source{
 Id first;int events;bool matched;float x,y,origin,span;
 Event history[48];
 // Advance both edges in the same accelerated reach. At release the
 // gap is the distance the drying edge has already travelled. Close it
 // in metres over twelve closure periods (13/12 speed near the dam).
 // Scaling the *transit time* separately let the leading edge outrun
 // the returning water at every bend where the game sped up.
 struct Gap{
  double start,duration;
  double end()const{return start+(closureScale+1)*duration;}
  double width(double time)const{
   if(time>=end()||duration<=0)return 0;
   return metres(duration)*((end()-time)/(closureScale*duration));
  }
 };
 Gap gap(int i)const{
  int first=i;
  while(first>0&&history[first-1].target>0)--first;
  return {history[first].at,history[i].at-history[first].at};
 }
 double arrival(int i,double d)const{
  if(history[i].target)return history[i].at+delay(d);
  auto g=gap(i);
  if(g.duration<=0)return g.start+refillDelay(delay(d));
  // Solve t = delay(d + remaining gap) only for scheduler boundaries.
  // After release each iteration contracts the error by at least 12x.
  double t=g.start+delay(d+metres(g.duration));
  if(t>=g.end()&&g.start+delay(d)>=g.end())return g.end();
  for(int k=0;k<7;k++)t=g.start+delay(d+g.width(t));
  return t;
 }
 double finish(int i,double distance)const{
  double end=arrival(i,distance+(history[i].target?drainRamp:wetRamp));
  for(int j=i;j<events;j++)if(!history[j].target){
   auto g=gap(j);
   if(g.duration>0&&end>g.end())end=g.end();
   break;
  }
  return end;
 }
 bool travelling(double time)const{
  for(int i=events-1;i>=0;i--)if(time<finish(i,span))return true;
  return false;
 }
 float value(double distance,double time)const{
  for(int i=events-1;i>=0;i--){
   auto &e=history[i];
   if(time<e.at)continue;
   float prior=i?history[i-1].target:0;
   if(e.target){
    double passed=metres(time-e.at)-distance;
    if(passed<0)continue;
    return mix(prior,e.target,sat(passed/drainRamp));
   }
   if(!prior)return 0;
   auto g=gap(i);
   double behind=metres(time-g.start)-distance;
   if(behind<0||time>=g.end()){--i;continue;}
   double width=g.width(time);
   if(behind<width)continue;
   // Short closures only partially drain before the refill arrives.
   return prior*sat(width/drainRamp)*sat(1-(behind-width)/wetRamp);
  }
  return 0;
 }
 void emit(double time,float target){
  if(events&&ab(history[events-1].target-target)<.0001f)return;
  if(events==48){for(int i=0;i<47;i++)history[i]=history[i+1];events--;}
  history[events++]={time,target};
 }
};
struct Link{Id id;int next,owner;float from,span,share,entry;};
Source sources[maxSources];int count;
Link links[maxLinks];int total,head[bins];
double now,painted;
U version=1;
bool keep,clipped,active;
// A coarse occupancy filter rejects untouched terrain before any survey
// query. Hash collisions only add lookups, never change the returned water.
B occupied[65536];
int page(float x,float y){return seed(int(fl(x))>>12,int(fl(y))>>12)&65535;}
bool near(float x,float y){return count&&occupied[page(x,y)];}
void cover(int x,int y,int a,int b,int pad){
 for(int j=(int(mn(y,b))-pad)>>12;j<=(int(mx(y,b))+pad)>>12;j++)
  for(int i=(int(mn(x,a))-pad)>>12;i<=(int(mx(x,a))+pad)>>12;i++)
   occupied[seed(i,j)&65535]=1;
}
int bucket(Id id){return hash(U(id)^U(id>>32))&(bins-1);}
int find(Id id,int owner){
 for(int j=head[bucket(id)]-1;j>=0;j=links[j].next)
  if(links[j].id==id&&links[j].owner==owner)return j;
 return -1;
}
void add(Id id,int owner,float from,float span,float share,float entry=0){
 if(total==maxLinks){clipped=true;return;}
 int &first=head[bucket(id)];
 links[total]={id,first-1,owner,from,span,share,entry};first=++total;
}
// Shared vertices only. A crossing with no surveyed junction cannot
// redirect a river. Consult both the global and fine regional index.
template<class F>void adjacent(int x,int y,F visit){
 const U *table=district::bytes+4+5*district::bytes[0],*refs=table+3*district::bytes[1];
 for(int layer=0;layer<2;layer++){
  int shift=layer?8:14;
  U key=U((x>>shift)+2048)+4096u*U((y>>shift)+2048)+(layer<<25);
  U mask=district::bytes[1]-1,i=(key*2654435761u)>>district::bytes[3];
  while(table[3*i]&&table[3*i]!=key)i=(i+1)&mask;
  U start=table[3*i+1],end=start+table[3*i+2];
  for(U j=start;j<end;j++){
   int id=refs[j];if(id>=reaches)continue;
   auto p=line(id);
   if(p[0]==x&&p[1]==y)visit(id,!reverse(id));
   else if(p[2]==x&&p[3]==y)visit(id,reverse(id));
  }
 }
}
void trace(int owner){
 auto &s=sources[owner];int a=total;
 s.span=0;
 if(s.first>=drawn::first){
  if(s.first>=drawn::first+drawn::count)return;
  auto &r=drawn::rivers[s.first-drawn::first];
  add(s.first,owner,-s.origin,r.length,1);
  cover(r.west,r.south,r.east,r.north,48);
  s.span=r.length-s.origin;return;
 }
 if(s.first>=watershed::first){
  // Follow the identical downhill edges used to cut the bed. The local
  // dam solver owns the pool. Only the loss of inflow travels downstream.
  Id id=s.first;
  float from=-s.origin,share=1;
  while(id>=watershed::first){
   auto &e=watershed::arc(id);
   if(!e.next||share<.0001f)return;
   if(total>=maxLinks){clipped=true;return;}
   add(id,owner,from,e.length(),share);
   cover(e.minX,e.minY,e.maxX,e.maxY,48);
   from+=e.length();s.span=mx(s.span,from);
   auto &q=watershed::point(watershed::east(e.next),watershed::north(e.next));
   if(e.outlet){
    auto w=district::survey(e.x[watershed::parts],e.y[watershed::parts]);
    if(w.water>0||w.reach<0||w.reach>=reaches)return;
    // Enter the existing continental graph at the actual station,
    // with dilution by the receiving river's independent supply.
    int k=w.reach;
    a=total;
    float entry=along(k,w.t)*length(k);
    add(k,owner,from-entry,length(k),share*e.r1/(width(k)+e.r1),entry);
    break;
   }
   float inflow=0;
   int x=watershed::east(e.next),y=watershed::north(e.next);
   for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    if(!i&&!j)continue;
    auto &n=watershed::route(x+i,y+j);
    if(n.dx==-i&&n.dy==-j&&n.id!=id){
     float supply=watershed::collect(x+i,y+j);
     if(supply>=watershed::threshold)inflow+=supply;
    }
   }
   float supply=watershed::collect(watershed::east(id),watershed::north(id));
   share*=supply/(supply+inflow);
   id=e.next;
  }
 }else if(s.first>=reserve){
  int k=s.first-reserve;
  float end=station(k,-1800);
  cover(s.x,s.y-3600,s.x,s.y,256);
  add(s.first,owner,-s.origin,end,1);
  s.span=end-s.origin;return;
 }
 else add(s.first,owner,-s.origin,length(s.first),1);
 for(int i=a;i<total;i++){
  auto l=links[i];auto q=line(l.id);
  cover(q[0],q[1],q[2],q[3],q[4]>2047?2100:int(width(l.id))+48);
  auto p=q+(reverse(l.id)?0:2);
  float end=l.from+l.span;
  s.span=mx(end,s.span);
  int next[8],n=0;float incoming=0;
  adjacent(p[0],p[1],[&](int id,bool out){
   if(out){if(n<8)next[n++]=id;}
   else incoming+=width(id);
  });
  // Width is a proxy for relative discharge at confluences. Only
  // the removed fraction is inherited by the receiving channel.
  float share=l.share*width(l.id)/mx(width(l.id),incoming);
  if(share<.0001f)continue; // less than half a millimetre of drawdown
  for(int j=0;j<n;j++){
   int id=next[j],old=find(id,owner);
   if(old<0)add(id,owner,end,length(id),share);
   else{
    links[old].from=mn(links[old].from,end);
    links[old].share=mn(1,links[old].share+share);
   }
  }
 }
}
// Each entry covers one wetting or drying interval. Distant segments
// wait on a time heap and settled segments retain only their final state.
// These indices are transient. Save files contain the source events.
struct Arrival {double start,finish;int link;};
Arrival agenda[maxLinks+1],fronts[maxLinks];
int waiting,running;
// Bounds change when the front enters or leaves a link. Do not sample
// distant beds, resolve procedural arcs or scan the route every frame.
WaterBounds movingArea,deferred;
double nextBoundary;
void footprint(){
 movingArea={};
 nextBoundary=waiting?agenda[1].start:1e30;
 for(int j=0;j<running;j++){
  auto &a=fronts[j];
  if(a.finish<nextBoundary)nextBoundary=a.finish;
  auto &l=links[a.link];
  if(l.id>=drawn::first){
   if(l.id>=drawn::first+drawn::count)continue;
   auto &r=drawn::rivers[l.id-drawn::first];
   movingArea.include(r.west,r.south,48);movingArea.include(r.east,r.north,48);
  }else if(l.id>=watershed::first){
   auto &e=watershed::arc(l.id);
   movingArea.include(e.minX,e.minY,48);movingArea.include(e.maxX,e.maxY,48);
  }else if(l.id>=reserve){
   auto &s=sources[l.owner];
   movingArea.include(s.x,s.y,256);movingArea.include(s.x,s.y-3600,256);
  }else{
   auto p=line(l.id);float pad=p[4]>2047?2100:width(l.id)+48;
   movingArea.include(p[0],p[1],pad);movingArea.include(p[2],p[3],pad);
  }
 }
}
int affected[maxLinks],slot[maxLinks],affectedCount;
void show(int i,bool visible){
 int &pos=slot[i];
 if(visible&&!pos){affected[affectedCount]=i;pos=++affectedCount;}
 else if(!visible&&pos){
  int moved=affected[--affectedCount];affected[pos-1]=moved;slot[moved]=pos;pos=0;
 }
}
void plan(int i){
 auto &l=links[i];auto &s=sources[l.owner];
 float first=mx(0,l.from),last=l.from+l.span;
 // The far end has already received every event before this one.
 float steady=0;
 for(int j=0;j<s.events;j++){
  auto e=s.history[j];
  double start=s.arrival(j,first),end=s.finish(j,last);
  if(start>=end){steady=0;continue;}
  if(now>=end){steady=e.target;continue;}
  Arrival a={start,end,i};
  if(a.start<=now){fronts[running++]=a;show(i,true);return;}
  int p=++waiting;
  while(p>1&&agenda[p/2].start>a.start){agenda[p]=agenda[p/2];p/=2;}
  agenda[p]=a;break;
 }
 show(i,steady*l.share>=.0001f);
}
void scheduleFronts(){
 waiting=running=affectedCount=0;
 memset(slot,0,total*sizeof(int));
 for(int i=0;i<total;i++)plan(i);
 footprint();
}
void advanceFronts(){
 for(int j=running-1;j>=0;j--)if(fronts[j].finish<=now){
  int i=fronts[j].link;fronts[j]=fronts[--running];plan(i);
 }
 while(waiting&&agenda[1].start<=now){
  int i=agenda[1].link,p=1;
  auto a=agenda[waiting--];
  while(p*2<=waiting){
   int q=p*2;
   if(q<waiting&&agenda[q+1].start<agenda[q].start)q++;
   if(agenda[q].start>=a.start)break;
   agenda[p]=agenda[q];p=q;
  }
  agenda[p]=a;
  plan(i);
 }
 footprint();
}
API(riverFronts) int frontsInFlight(){return running;}
API(riverAffected) int affectedLinks(){return affectedCount;}
void rebuild(){
 ++layout;memset(occupied,0,sizeof occupied);memset(head,0,sizeof head);total=0;clipped=false;
 for(int i=0;i<count;i++)trace(i);
 scheduleFronts();
}
void reset(){
 if(keep){keep=false;return;}
 if(count){count=0;rebuild();version++;}
 now=painted=0;active=false;deferred={};
}
void updateSource(const river::Gauge &g){
 float x=g.x,y=g.y,origin=0;
 auto b=habitat(x,y);int k=streamId(b);Id first=-1;
 if(k>=0&&stream(b)<1){
  first=reserve+k;origin=station(k,b.y);
 }else if(district::ready){
  auto w=district::at(x,y);
  if(w.reach<0||w.water>2)return;
  first=w.reach;
  if(first>=watershed::first)origin=w.t;
  else if(first<reaches)origin=along(first,w.t)*length(first);
  else return;
 }else return;
 int owner=-1;
 for(int j=0;j<count;j++){
  auto &s=sources[j];
  if(s.first==first&&ab(s.origin-origin)<24){owner=j;break;}
 }
 if(owner<0){
  // A settled overflow returns the full supply. Restoring such a wall
  // from a save should not allocate an inactive downstream route.
  if(g.spills&&(!live||g.wait<=.01f))return;
  if(count>=maxSources){clipped=true;return;}
  owner=count++;
  auto &s=sources[owner];s.first=first;s.x=x;s.y=y;s.events=0;s.origin=origin;
  trace(owner);
 }
 auto &s=sources[owner];s.matched=true;
 float target=1-sat(g.passing/3.35f);
 if(s.events&&ab(s.history[s.events-1].target-target)<.0001f){
  // Restacking raises the crest. Re-time a pending release, or restart
  // storage if the previous spill has already made it downstream.
  if(!live||!g.spills||g.wait<=.01f&&s.history[s.events-1].at<=now)return;
  if(ab(float(s.history[s.events-1].at-now)-g.wait)<.15f)return;
 }
 while(s.events&&s.history[s.events-1].at>now)s.events--;
 if(!live){s.events=1;s.history[0]={now-delay(s.span)-6,target};}
 else{
  if(g.spills&&g.wait>.01f)s.emit(now,1);
  s.emit(now+(g.spills?g.wait:0),target);
 }
}
void sync(){
 for(int j=0;j<count;j++)sources[j].matched=false;
 for(int i=0;i<tiles;i++){
  auto &g=river::meter[i];
  if(g.station>=0&&(g.station>>6)==i)updateSource(g);
 }
 for(int j=0;j<count;j++){
  auto &s=sources[j];
  if(s.matched)continue;
  while(s.events&&s.history[s.events-1].at>now)s.events--;
  s.emit(now,0);
 }
 if(count){scheduleFronts();active=live;painted=now;++version;}
}
// Presentation LOD. An unseen pulse is just its source history, route
// and next transition. A visit to any missed part (even after the front
// passed) publishes the current profile once, without replaying frames.
void publish(){deferred={};++version;}
API(riverSnapshot) void snapshot(){
 if(deferred.west<=deferred.east)publish();
}
API(riverView) void view(float x,float y,float radius){
 observer={x,y,radius,true};
 if(observer.sees(deferred)){publish();++epoch;}
 if(fineBehind&&(observer.sees(fineArea)||flood::seen())){fineBehind=false;++epoch;}
}
void step(float dt){
 if(!count||!active)return;
 now+=dt;
 if(now-painted<.096)return;
 painted=now;
 // Nothing entered or left a link. No heap update, terrain invalidation
 // or texture generation until an arrival or a change of viewpoint.
 if(running&&now<nextBoundary&&!observer.sees(movingArea)){
  deferred.merge(movingArea);return;
 }
 auto changed=movingArea;
 active=false;bool removed=false;
 for(int j=0;j<count;){
  auto &s=sources[j];auto &last=s.history[s.events-1];
  if(s.travelling(now))active=true;
  else if(last.target==0){s=sources[--count];removed=true;continue;}
  j++;
 }
 if(removed)rebuild();else if(now>=nextBoundary)advanceFronts();
 changed.merge(movingArea);
 if(observer.sees(changed)||removed||!active)publish();
 else deferred.merge(changed);
 if(observer.set?observer.sees(changed):changed.overlaps(X,Y,2100))++epoch;
}
// Sample the history at arrival time, so a second edit cannot pop the
// far end back to normal. 't' is measured in original survey orientation.
float loss(Id id,float t,float *blend){
 float reduction=0;
 for(int j=head[bucket(id)]-1;j>=0;j=links[j].next){
  auto &l=links[j];if(l.id!=id)continue;
  float station=id>=reserve?t:along(id,t)*l.span;
  if(station<l.entry)continue;
  float d=l.from+station;
  if(d<=0)continue;
  float v=sources[l.owner].value(d,now);
  if(blend)*blend=mx(*blend,sm(67,113,d));
  reduction=mx(reduction,v*l.share);
 }
 return reduction;
}
// Cache only the survey address. The depth is sampled at the travelling
// front's current time. Keeping this stamp local avoids rebuilding every
// mountain in a four-kilometre page whenever a wave moves by a metre.
struct Address{int x,y;Id id;float t,edge;bool valid,local;U version;};
Address samples[131072],waves[196][196];
Address& lookupAddress(int u,int v){
 if(ab(u-X)<97&&ab(v-Y)<97)return waves[U(u+33554432)%196][U(v+33554432)%196];
 return samples[seed(u,v)&131071];
}
Address& address(int u,int v){
 auto &a=lookupAddress(u,v);
 bool local=watershed::eligible(u,v);
 if(!a.valid||a.x!=u||a.y!=v||a.local!=local||a.version!=drawn::epoch){
  a={u,v,-1,0,0,district::ready,local,drawn::epoch};
  auto b=habitat(u,v);
  int k=streamId(b);
  if(k>=0&&stream(b)<1){a.id=reserve+k;a.t=station(k,b.y);a.edge=stream(b);}
  else if(district::ready){
   auto w=district::at(u,v);
   if(w.water<1){a.id=w.reach;a.t=w.t;a.edge=w.water;}
  }
 }
 return a;
}
float at(float x,float y,float &blend,float &edge){
 // Meter-aligned vertices share the address already used for their
 // wetness stamp. Fractional samples keep exact bank intersections.
 if(x==fl(x)&&y==fl(y)){
  auto &a=address(x,y);
  if(a.id<0)return 0;
  if(a.edge<0){edge=a.edge;return loss(a.id,a.t,&blend);}
  if(a.id<reserve||a.id>=watershed::first)return 0;
 }else{
  auto b=habitat(x,y);
  int k=streamId(b);
  if(k>=0&&stream(b)<0){
   edge=stream(b);return loss(reserve+k,station(k,b.y),&blend);
  }
 }
 if(!district::ready)return 0;
 auto w=district::at(x,y);if(w.reach<0||w.water>=0)return 0;
 edge=w.water;
 return loss(w.reach,w.t,&blend);
}
// How far the loss of supply has lowered the river here.
float drained(float x,float y){
 if(!near(x,y)||land(x,y)<.12f)return 0;
 float blend=0,edge=0,part=at(x,y,blend,edge);
 return part<=0||blend<=0?0:mn(basinDepth(x,y,edge,false),part*4.25f)*blend;
}
// The river's address here, in metres along it, for the stretches between dams.
bool place(int x,int y,Id &id,float &metres){
 if(land(x,y)<.12f)return false;
 auto &a=address(x,y);id=a.id;if(id<0)return false;
 metres=id<reserve?a.t*length(int(id)):a.t;return true;
}
float lossAt(Id id,float metres){return loss(id,id<reserve?metres/mx(1,length(int(id))):metres);}
// Seconds until dams further up let the water through again.
float returns(float x,float y){
 if(!near(x,y))return 0;
 auto &a=address(fl(x),fl(y));if(a.id<0)return 0;
 float wait=0;
 for(int j=head[bucket(a.id)]-1;j>=0;j=links[j].next){
  auto &l=links[j];if(l.id!=a.id||l.share<.5f)continue;
  float station=a.id>=reserve?a.t:along(int(a.id),a.t)*l.span;
  float d=l.from+station;
  if(station<l.entry||d<40)continue; // a dam here is not above itself
  auto &s=sources[l.owner];if(!s.events||!s.matched)continue;
  if(s.history[s.events-1].target>.5f)return never;
  wait=mx(wait,float(s.arrival(s.events-1,d)-now));
 }
 return wait;
}
U wetStamp(float x,float y,bool &watch){
 if(!near(x,y))return 0;
 auto &a=address(fl(x),fl(y));
 if(a.id<0||!head[bucket(a.id)])return 0;
 watch=true;
 return U(.5f+loss(a.id,a.t)*4096)*2654435761u;
}
API(riverRoutes) int routesActive(){update();return total;}
API(riverExtent) float extent(int x,int y){
 update();int a=get(x>>3,y>>3);if(a<0)return 0;
 auto &g=river::meter[a];if(g.station<0)return 0;
 for(int i=0;i<count;i++){
  auto &s=sources[i];
  if(!s.matched||sq(s.x-g.x)+sq(s.y-g.y)>24*24)continue;
  return mn(s.span,mx(0,metres(now-s.history[0].at)));
 }
 return 0;
}
API(riverLoss) float query(float x,float y){
 update();if(!count)return 0;
 float blend=0,edge=0;return at(x,y,blend,edge);
}
// Renderer bridge. Stable reaches use one previously unused byte in
// the routing texture. Only moving fronts need a sub-segment profile.
// The texture and chart both address original (not downstream) t.
constexpr int rows=32+routes;
B ramp[rows][1024];
U packed[maxLinks],last;
int entries;
API(riverVersion) U riverVersion(){return version;}
API(riverProfiles) B* profiles(){return &ramp[0][0];}
API(riverCodes) U* codes(){return packed;}
API(riverAtlas) int atlas(){
 update();
 if(last==version)return entries;
 last=version;entries=0;
 int cursor=0;
 memset(ramp+32,0,1024*routes);
 for(int i=0;i<affectedCount;i++){
  auto &l=links[affected[i]];
  if(l.id>=watershed::first)continue; // procedural banks use the terrain mesh
  int k=l.id;
  if(k>=reserve){
   int a=k-reserve;
   for(int u=0;u<=450;u++)ramp[32+a][u]=B(loss(k,course[a][u])*255+.5f);
   continue;
  }
  // Multiple impoundments may share this link. Sample their combined
  // effect once, including the case where its first owner is still asleep.
  bool prior=false;
  for(int j=head[bucket(k)]-1;j>=0;j=links[j].next){
   if(j==affected[i])break;
   if(links[j].id==k&&slot[j]){prior=true;break;}
  }
  if(prior)continue;
  float start=loss(k,0),end=loss(k,1);
  bool varies=ab(start-end)>.001f;
  // A short-lived interruption can be entirely within a long link.
  if(!varies&&l.span>25){
   for(int j=head[bucket(k)]-1;j>=0&&!varies;j=links[j].next){
    auto &m=links[j];if(m.id!=k)continue;
    auto &s=sources[m.owner];
    float first=mx(0,m.from),last=m.from+m.span;
    for(int a=0;a<s.events;a++){
     if(s.arrival(a,first)<=now&&now<s.finish(a,last)){varies=true;break;}
    }
   }
  }
  U code=U(.5f+127*start);
  if(varies){
   if(cursor<128){
    B *p=ramp[cursor/4]+(cursor%4)*256;
    for(int u=0;u<256;u++)p[u]=B(.5f+255*loss(k,u/255.f));
    code=128+cursor++;
   }else code=U(.5f+127*loss(k,.5f));
  }
  if(code)packed[entries++]=k+(code<<24);
 }
 return entries;
}
}
