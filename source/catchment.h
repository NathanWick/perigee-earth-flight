// Embedded in runoff. The metre grid decides when a flow is obstructed.
// Beyond it only downstream links of changed rivers need state. Survey
// coordinates and profile heights always come from the existing chart.
namespace reach {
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
bool flatAxis(float x,float y,float &u,float &v){
 if(!district::ready)return false;
 int id=district::at(x,y).reach;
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
float delay(float d){float u=mx(0,d-190);return mn(d,190)*.1f+u/(10+.009f*u)+u/4000;}
struct Event{double at;float target;};
struct Source{
 int first,events;bool matched;float x,y,origin,span;
 Event history[48];
 // River time is compressed. Give the restored supply a modest closing
 // speed relative to the gap. A continuing deficit has no trailing edge.
 // Evaluate from the journal, so a checkpoint needs no extra state.
 double quietAfter(int i)const{
  if(history[i].target!=0)return 1e30;
  int start=i;
  while(start>0&&history[start-1].target>0)--start;
  return history[i].at+8+12*(history[i].at-history[start].at);
 }
 float value(double at,double time)const{
  for(int i=events-1;i>=0;i--)if(at>=history[i].at){
   float b=history[i].target,a=i?history[i-1].target:0;
   float level=mix(a,b,sat(float(at-history[i].at)/(b>a?4.25f:2.8f)));
   // A short interruption disperses as the two fronts catch up. Only
   // fade this episode, never an independent later closure or tributary.
   for(int j=i;j<events;j++)if(!history[j].target){
    double end=quietAfter(j);
    if(time>=end)return 0;
    double life=end-history[j].at;
    return level*sm(0,float(life*.5),float(end-time));
   }
   return level;
  }
  return 0;
 }
 void emit(double time,float target){
  if(events&&ab(history[events-1].target-target)<.0001f)return;
  if(events==48){for(int i=0;i<47;i++)history[i]=history[i+1];events--;}
  history[events++]={time,target};
 }
};
struct Link{int id,next,owner;float from,span,share;};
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
int bucket(int id){return hash(id)&(bins-1);}
int find(int id,int owner){
 for(int j=head[bucket(id)]-1;j>=0;j=links[j].next)
  if(links[j].id==id&&links[j].owner==owner)return j;
 return -1;
}
void add(int id,int owner,float from,float span,float share){
 if(total==maxLinks){clipped=true;return;}
 int &first=head[bucket(id)];
 links[total]={id,first-1,owner,from,span,share};first=++total;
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
 if(s.first>=reserve){
  int k=s.first-reserve;
  float end=station(k,-1800);
  cover(s.x,s.y-3600,s.x,s.y,256);
  add(s.first,owner,-s.origin,end,1);
  s.span=end-s.origin;return;
 }
 add(s.first,owner,-s.origin,length(s.first),1);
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
 float first=delay(mx(0,l.from)),last=delay(l.from+l.span);
 // The far end has already received every event before this one.
 float steady=0;
 for(int j=0;j<s.events;j++){
  auto e=s.history[j];
  double end=e.at+last+(e.target>steady?4.25:2.8);
  for(int r=j;r<s.events;r++)if(!s.history[r].target){
   double tail=s.quietAfter(r);
   if(end>tail)end=tail;
   break;
  }
  if(e.at+first>=end){steady=0;continue;}
  if(now>=end){steady=e.target;continue;}
  Arrival a={e.at+first,end,i};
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
}
API(riverFronts) int frontsInFlight(){return running;}
API(riverAffected) int affectedLinks(){return affectedCount;}
void rebuild(){
 memset(occupied,0,sizeof occupied);memset(head,0,sizeof head);total=0;clipped=false;
 for(int i=0;i<count;i++)trace(i);
 scheduleFronts();
}
void reset(){
 if(keep){keep=false;return;}
 if(count){count=0;rebuild();version++;}
 now=painted=0;active=false;
}
void updateSource(const river::Gauge &g){
 float x=g.x,y=g.y,origin=0;
 auto b=habitat(x,y);int k=streamId(b),first=-1;
 if(k>=0&&stream(b)<1){
  first=reserve+k;origin=station(k,b.y);
 }else if(district::ready){
  auto w=district::at(x,y);
  if(w.reach<0||w.reach>=reaches||w.water>2)return;
  first=w.reach;origin=along(first,w.t)*length(first);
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
// The survey overlay travels globally. Rebuild nearby topography only
// when a moving reach intersects the local bank mesh (including its
// final refresh). A page can contain many unrelated, resting reaches.
bool frontInView(){
 if(!near(X,Y))return false;
 for(int j=0;j<running;j++){
  auto &l=links[fronts[j].link];
  if(l.id>=reserve){
   auto &s=sources[l.owner];
   if(ab(X-s.x)<2300&&Y<s.y+2100&&Y>s.y-5700)return true;
  }else{
   auto a=line(l.id);float r=2100+width(l.id);
   if(X>=mn(a[0],a[2])-r&&X<=mx(a[0],a[2])+r&&Y>=mn(a[1],a[3])-r&&Y<=mx(a[1],a[3])+r)return true;
  }
 }
 return false;
}
void step(float dt){
 if(!count||!active)return;
 now+=dt;
 if(!active||now-painted<.096)return;
 painted=now;active=false;bool removed=false,visible=frontInView();
 for(int j=0;j<count;){
  auto &s=sources[j];auto &last=s.history[s.events-1];
  if(now-last.at<delay(s.span)+5&&now<s.quietAfter(s.events-1))active=true;
  else if(last.target==0){s=sources[--count];removed=true;continue;}
  j++;
 }
 if(removed)rebuild();else advanceFronts();
 ++version;
 if(visible||frontInView())++epoch;
}
// Sample the history at arrival time, so a second edit cannot pop the
// far end back to normal. 't' is measured in original survey orientation.
float loss(int id,float t,float *blend=nullptr){
 float reduction=0;
 for(int j=head[bucket(id)]-1;j>=0;j=links[j].next){
  auto &l=links[j];if(l.id!=id)continue;
  float d=l.from+(id>=reserve?t:along(id,t)*l.span);
  if(d<=0)continue;
  float v=sources[l.owner].value(now-delay(d),now);
  if(blend)*blend=mx(*blend,sm(67,113,d));
  reduction=mx(reduction,v*l.share);
 }
 return reduction;
}
float at(float x,float y,float &blend,float &edge){
 auto b=habitat(x,y);
 int k=streamId(b);
 if(k>=0&&stream(b)<0){
  edge=stream(b);return loss(reserve+k,station(k,b.y),&blend);
 }
 if(!district::ready)return 0;
 auto w=district::at(x,y);if(w.reach<0||w.water>=0)return 0;
 edge=w.water;
 return loss(w.reach,w.t,&blend);
}
// Cache only the survey address. The depth is sampled at the travelling
// front's current time. Keeping this stamp local avoids rebuilding every
// mountain in a four-kilometre page whenever a wave moves by a metre.
struct Address{int x,y,id;float t;bool valid;};
Address samples[131072],waves[196][196];
Address& lookupAddress(int u,int v){
 if(ab(u-X)<97&&ab(v-Y)<97)return waves[U(u+33554432)%196][U(v+33554432)%196];
 return samples[seed(u,v)&131071];
}
U wetStamp(float x,float y){
 if(!near(x,y))return 0;
 int u=fl(x),v=fl(y);
 auto &a=lookupAddress(u,v);
 if(!a.valid||a.x!=u||a.y!=v){
  a={u,v,-1,0,true};
  auto b=habitat(u,v);
  int k=streamId(b);
  if(k>=0&&stream(b)<1){a.id=reserve+k;a.t=station(k,b.y);}
  else if(district::ready){
   auto w=district::at(u,v);
   if(w.water<1){a.id=w.reach;a.t=w.t;}
  }else a.valid=false;
 }
 return a.id<0?0:U(.5f+loss(a.id,a.t)*4096)*2654435761u;
}
API(riverRoutes) int routesActive(){update();return total;}
API(riverExtent) float extent(int x,int y){
 update();int a=get(x>>3,y>>3);if(a<0)return 0;
 auto &g=river::meter[a];if(g.station<0)return 0;
 for(int i=0;i<count;i++){
  auto &s=sources[i];
  if(!s.matched||sq(s.x-g.x)+sq(s.y-g.y)>24*24)continue;
  float lo=0,hi=s.span;
  for(int j=0;j<22;j++){float m=(lo+hi)*.5f;if(delay(m)<=now-s.history[0].at)lo=m;else hi=m;}
  return lo;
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
  auto &l=links[affected[i]];int k=l.id;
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
   double lo=now-delay(l.from+l.span),hi=now-delay(mx(0,l.from));
   for(int j=head[bucket(k)]-1;j>=0&&!varies;j=links[j].next){
    auto &m=links[j];if(m.id!=k)continue;
    auto &s=sources[m.owner];
    lo=now-delay(m.from+m.span);hi=now-delay(mx(0,m.from));
    for(int a=0;a<s.events;a++){
     double t=s.history[a].at;
     if(t<=hi&&t+4.3>=lo){varies=true;break;}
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
