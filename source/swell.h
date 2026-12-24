// Rain and flood water on its way down a river. Each wave is a row the page
// keeps (public/layers.js): where it came in, how much, how long ago. Nothing
// here is stepped. A point on the river finds its distance from the inlet and
// works out what is passing right now, on the clock dams use (reach::delay).
// Farther down, the wave is longer, lower and thinned by larger rivers.
namespace swell {
struct Row {float x,y,r,amount,age;};
constexpr int most=48,legLimit=16384,perWave=1200,bins=4096;
constexpr float highest=.32f,shortest=240,longest=1500,farthest=600000;
Row port[most];
API(wavePort) Row* wavePort(){return port;}
struct Wave {Row row;float peak,lasts;};
Wave waves[most];int count;
struct Leg {reach::Id id;float from,span,entry,share;int wave,next;};
Leg legs[legLimit];int total,head[bins];
B occupied[65536];
U stamp;bool wasNear;
int bucket(reach::Id id){return hash(U(id)^U(id>>32))&(bins-1);}
void cover(float x,float y,float a,float b,float pad){
 for(int j=int(fl(mn(y,b)-pad))>>12;j<=int(fl(mx(y,b)+pad))>>12;j++)
  for(int i=int(fl(mn(x,a)-pad))>>12;i<=int(fl(mx(x,a)+pad))>>12;i++)occupied[seed(i,j)&65535]=1;
}
bool near(float x,float y){return count&&occupied[reach::page(x,y)];}
bool add(int w,reach::Id id,float from,float span,float share,float entry=0){
 if(total==legLimit)return false;
 int &first=head[bucket(id)];
 legs[total]={id,from,span,entry,share,w,first};first=++total;
 return true;
}
// Down the main stem to the sea. Branches of a delta follow the widest arm.
void trace(int w){
 auto &row=waves[w].row;
 int x=int(fl(row.x)),y=int(fl(row.y));
 auto &a=reach::address(x,y);
 reach::Id id=a.id;
 if(id<0)return;
 float share=1,from=0;int left=perWave;
 if(id>=drawn::first){
  if(id>=drawn::first+drawn::count)return;
  auto &r=drawn::rivers[id-drawn::first];
  cover(r.west,r.south,r.east,r.north,48);add(w,id,-a.t,r.length,1);return;
 }
 if(id>=watershed::first){
  from=-a.t;
  for(;;){
   auto &e=watershed::arc(id);
   if(!e.next||!left--||!add(w,id,from,e.length(),share))return;
   cover(e.minX,e.minY,e.maxX,e.maxY,48);
   from+=e.length();
   if(e.outlet){
    auto s=district::survey(e.x[watershed::parts],e.y[watershed::parts]);
    if(s.water>0||s.reach<0||s.reach>=reach::reaches)return;
    float entry=reach::along(s.reach,s.t)*reach::length(s.reach);
    share*=e.r1/(reach::width(s.reach)+e.r1);
    id=s.reach;from-=entry;
    // Nothing runs up the larger river from where this one joins it.
    if(!add(w,id,from,reach::length(id),share,entry))return;
    break;
   }
   const float before=e.r1;
   id=e.next;
   auto &n=watershed::arc(id);
   if(n.next)share*=mn(1,before/mx(before,n.r0));
  }
 }else if(id>=reach::reserve){
  int k=int(id-reach::reserve);
  cover(row.x,row.y-3600,row.x,row.y,256);
  add(w,id,-reach::station(k,reach::course[k][450]>0?habitat(x,y).y:0),reach::station(k,-1800),1);return;
 }else{
  float entry=reach::along(int(id),a.t)*reach::length(int(id));
  from=-entry;
  if(!add(w,id,from,reach::length(int(id)),share,entry))return;
 }
 for(int k=int(id);left-->0;){
  auto q=reach::line(k);
  cover(q[0],q[1],q[2],q[3],q[4]>2047?2100:reach::width(k)+48);
  auto p=q+(reach::reverse(k)?0:2);
  from+=reach::length(k);
  if(from>farthest||share<.002f)return;
  int next=-1;
  reach::adjacent(p[0],p[1],[&](int i,bool out){if(out&&i!=k&&(next<0||reach::width(i)>reach::width(next)))next=i;});
  if(next<0)return;
  share*=mn(1,mx(1,reach::width(k))/mx(1,reach::width(next)));
  // A braided stretch may meet itself again. One pass is enough.
  for(int j=head[bucket(next)]-1;j>=0;j=legs[j].next-1)if(legs[j].id==next&&legs[j].wave==w)return;
  if(!add(w,next,from,reach::length(next),share))return;
  k=next;
 }
}
float rise(const Wave &w,float d,float share){
 if(d<=-w.row.r)return 0;
 const float late=float(reach::delay(mx(0,d))),lasts=w.lasts+.36f*late,u=(w.row.age-late)/lasts;
 if(u<=0||u>=1)return 0;
 return w.peak*share*(w.lasts/lasts)*4*u*(1-u)*sm(-w.row.r,0,d);
}
float along(reach::Id id,float t){
 float sum=0;
 for(int j=head[bucket(id)]-1;j>=0;j=legs[j].next-1){
  auto &l=legs[j];if(l.id!=id)continue;
  float station=id>=reach::reserve?t:reach::along(int(id),t)*l.span;
  if(station<l.entry-waves[l.wave].row.r)continue;
  sum+=rise(waves[l.wave],l.from+station,l.share);
 }
 return mn(highest,sum);
}
float at(float x,float y){
 if(!near(x,y)||planet::id)return 0;
 auto &a=reach::address(int(fl(x)),int(fl(y)));
 return a.id<0||!head[bucket(a.id)]?0:along(a.id,a.t);
}
API(waveRise) float waveRise(float x,float y){return at(x,y);}
// Half a millimetre is the least a cached mesh is redrawn for.
U mark(float x,float y){
 float h=at(x,y);
 return h>0?U(1+h*2000)*2654435761u:0;
}
bool seen(){
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++)if(near(X+4096*i,Y+4096*j))return true;
 return false;
}
API(publishWaves) void publishWaves(int n){
 if(n<0||n>most)n=0;
 bool same=n==count;
 for(int i=0;i<n&&same;i++){
  auto &a=port[i],&b=waves[i].row;
  same=a.x==b.x&&a.y==b.y&&a.r==b.r&&a.amount==b.amount;
 }
 if(!same){
  memset(head,0,sizeof head);memset(occupied,0,sizeof occupied);total=0;count=n;
 }
 for(int i=0;i<n;i++){
  auto &w=waves[i];w.row=port[i];
  if(same)continue;
  // A great volume passes for longer instead of standing higher.
  const float full=3*w.row.amount/(PI*sq(w.row.r));
  w.peak=mn(highest,full);w.lasts=mn(longest,shortest*mx(1,full/highest));
  trace(i);
 }
 const bool now=n&&seen();
 if(now||wasNear)stamp=++epoch;
 wasNear=now;
}
}
