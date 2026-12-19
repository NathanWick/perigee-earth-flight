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
 return k==2?96-63*sin1(.008f*y):bend(y)*(k==0?1:k==1?.63f:k==3?.48f:.55f);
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
 float value(double at)const{
  for(int i=events-1;i>=0;i--)if(at>=history[i].at){
   float b=history[i].target,a=i?history[i-1].target:0;
   return mix(a,b,sat(float(at-history[i].at)/(b>a?4.25f:2.8f)));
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
void rebuild(){
 memset(occupied,0,sizeof occupied);memset(head,0,sizeof head);total=0;clipped=false;
 for(int i=0;i<count;i++)trace(i);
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
 if(count){active=live;painted=now;++version;}
}
void step(float dt){
 if(!count||!active)return;
 now+=dt;
 if(!active||now-painted<.096)return;
 painted=now;active=false;bool removed=false;
 for(int j=0;j<count;){
  auto &s=sources[j];auto &last=s.history[s.events-1];
  if(now-last.at<delay(s.span)+5)active=true;
  else if(last.target==0){s=sources[--count];removed=true;continue;}
  j++;
 }
 if(removed)rebuild();
 ++version;
 if(!count||near(X,Y)){stored=false;++epoch;}
}
// Sample the history at arrival time, so a second edit cannot pop the
// far end back to normal. 't' is measured in original survey orientation.
float loss(int id,float t,float *blend=nullptr){
 float reduction=0;
 for(int j=head[bucket(id)]-1;j>=0;j=links[j].next){
  auto &l=links[j];if(l.id!=id)continue;
  float d=l.from+(id>=reserve?t:along(id,t)*l.span);
  if(d<=0)continue;
  float v=sources[l.owner].value(now-delay(d));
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
 for(int i=0;i<total;i++){
  auto &l=links[i];int k=l.id;
  if(k>=reserve){
   int a=k-reserve;
   for(int u=0;u<=450;u++)ramp[32+a][u]=B(loss(k,course[a][u])*255+.5f);
   continue;
  }
  float start=loss(k,0),end=loss(k,1);
  bool varies=ab(start-end)>.001f;
  // A short-lived interruption can be entirely within a long link.
  if(!varies&&l.span>25){
   double lo=now-delay(l.from+l.span),hi=now-delay(mx(0,l.from));
   for(int j=head[bucket(k)]-1;j>=0&&!varies;j=links[j].next){
    auto &m=links[j];if(m.id!=k)continue;
    auto &s=sources[m.owner];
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
