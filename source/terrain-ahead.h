// The outer terrain rings are kept until the camera has moved a set way from
// the point they surround. Over rivers a new horizon is half a million
// vertices in one frame. Work out where the camera will be when the kept ones
// run out, and draw their successors around a point beyond that, a few rows at
// a time between frames. The change then only copies them. Without a matching
// set, the frame draws the rings itself.
namespace terrainAhead {
using terrainBands::Border;
// Set 0 holds the 8 and 16 m rings, set 1 the five beyond them.
struct Set {
 // Each vertex once, and the triangles as indices, as the renderer wants them.
 Vert *store;U *index;int limit,room,first,rings;
 Grid (*grid)[73];
 int size,unique,at0; // at0: its place in this frame's vertices, or -1
 V origin,at,tail,side,top,ahead;
 RingEye around[3];
 cragLand::View view;
 Border key;
 bool busy,ready,taken;
 int level,phase,row,column;
 // How many calls a step of the work has lately taken. A river tile alone can
 // take several.
 float calls,steps;
 bool any()const{return busy||ready;}
};
Vert nearStore[90000],farStore[308000];
U nearIndex[260000],farIndex[980000],slots[2][8192];
Grid grids[2][73][73];
V lattice[7][73][73],corners[7];
bool plain[7][73][73];
Set sets[2]={{nearStore,nearIndex,90000,260000,4,2,grids[0]},{farStore,farIndex,308000,980000,6,5,grids[1]}};
void nextFrame(){for(auto &s:sets)s.at0=-1;}
void drop(int id){
 auto &s=sets[id];
 // The nearer rings may already be joined to this horizon.
 if(id&&s.any()&&sets[0].key.horizon==s.key.horizon)drop(0);
 s.busy=s.ready=s.taken=false;s.at0=-1;
}
void drop(){drop(1);drop(0);}
bool usable(int id,bool finished=true){
 auto &s=sets[id];
 return (finished?s.ready:s.any())&&terrainBands::holds(s.key)&&terrainBands::within(terrainBands::here(),s.key,id);
}
// The horizon that a prepared near set needs is there, or ready to join it.
bool joined(){
 auto &a=sets[0].key;
 return a.horizon==terrainBands::kept[1].horizon?terrainBands::holds(terrainBands::kept[1]):
        a.horizon==sets[1].key.horizon&&sets[1].ready&&terrainBands::holds(sets[1].key);
}
// These rings show only the part that was in view, or older light. Do not wait
// for the next refresh to replace them.
bool due(){
 using namespace terrainBands;
 if(firstRing<4&&!fresh(kept[0]))return usable(0)&&joined();
 return !fresh(kept[1])&&usable(1);
}
// A refresh now would need rings that are still being made.
bool waiting(){
 using namespace terrainBands;
 auto coming=[](int id){return sets[id].busy&&usable(id,false);};
 if(firstRing<4){
  if(reusable(0)&&holds(kept[1]))return false;
  return !(usable(0)&&joined())&&(coming(0)||coming(1));
 }
 return !reusable(1)&&coming(1);
}
void slice(int);
constexpr int columns=12;
int left(const Set &s){
 const int wide=(2*N+columns)/columns,cells=(2*N+columns-1)/columns,nodes=(2*N+1)*wide;
 return (s.first+s.rings-s.level)*(nodes+2*N*cells)-(s.phase?nodes+s.row*cells:s.row*wide)-s.column/columns;
}
// Calls that are left, if the rest is like what came last.
float ahead(const Set &s){return left(s)*mx(1,s.calls/mx(.1f,s.steps));}
void use(int id){
 auto &s=sets[id];
 terrainBands::kept[id]=s.key;
 if(id)cragLand::horizon=s.view;
 terrainOrigin=s.origin;
 memcpy(::lattice[s.first],lattice[s.first-4],s.rings*sizeof lattice[0]);
 memcpy(corner+s.first,corners+s.first-4,s.rings*sizeof(V));
 memcpy(::plain[s.first],plain[s.first-4],s.rings*sizeof plain[0]);
 for(int l=s.first;l<s.first+s.rings;l++)++drawnGround[l];
 s.ready=false;s.taken=true;
}
bool take(int id){
 auto &s=sets[id];
 // Most of it is there. Finishing it costs less than a new one.
 if(s.busy&&usable(id,false)&&(id||joined())&&ahead(s)*columns<s.rings*2*N*N)while(s.busy)slice(id);
 if(!usable(id)||(!id&&!joined()))return false;
 const bool both=!id&&s.key.horizon!=terrainBands::kept[1].horizon;
 if(count+s.size+(both?sets[1].size:0)>CAP-200000)return false;
 if(both)use(1);
 use(id);
 return true;
}
// Turn the prepared vertices from their own camera to the current one. The
// range has room for every corner, but only its distinct vertices are written.
// Its triangles are read with `weld`, like those of any other range.
void append(int id,int *range){
 auto &s=sets[id];
 if(!s.taken)return;
 s.taken=false;
 V move=geographic((s.at-eye)+(s.tail-cameraTail));
 auto column=[&](V a){return V{dot(a,right),dot(a,up),dot(a,front)};};
 const V a=column(s.side),b=column(s.top),c=column(s.ahead),d=column(move);
 range[0]=count;range[1]=s.size;
 s.at0=count;
 for(int i=0;i<s.unique;i++){
  V p=s.store[i].p;
  verts[count+i]={a*p.x+b*p.y+c*p.z+d,s.store[i].c};
 }
 count+=s.size;
}
// Add the corners that a slice drew, each distinct one once.
bool keep(int id,const Vert *from,int n){
 auto &s=sets[id];
 if(s.size+n>s.room||s.unique+n>s.limit)return false;
 struct __attribute__((packed,may_alias)) Pair {unsigned long long a,b;};
 auto in=(const Pair*)from;auto out=(Pair*)s.store;
 for(int i=0;i<n;i++){
  const Pair p=in[i];
  U &slot=slots[id][hash(U(p.a)^U(p.a>>32)*0xa7b51u^U(p.b)^U(p.b>>32)*37)&8191];
  int j=int(slot)-1;
  if(j<0||out[j].a!=p.a||out[j].b!=p.b){j=s.unique++;out[j]=p;slot=j+1;}
  s.index[s.size++]=j;
 }
 return true;
}
// The indices of a range that `append` wrote in this frame.
int welded(int first,int length,U *out){
 for(auto &s:sets)if(s.at0==first&&s.size==length&&length){
  memcpy(out,s.index,length*sizeof(U));
  return s.unique;
 }
 return 0;
}
void start(int id,RingEye p,float altitude,RingEye far,U horizon){
 auto &s=sets[id];
 s.at={float(p.x),float(p.y),Z+(altitude-h)};s.tail={float(p.x-s.at.x),float(p.y-s.at.y),cameraTail.z};
 s.side=right;s.top=up;s.ahead=front;
 // Joined parts share one local origin.
 s.origin=id?V{fl(s.at.x),fl(s.at.y),0}:horizon==terrainBands::kept[1].horizon?terrainOrigin:sets[1].origin;
 s.around[0]=s.around[1]=p;s.around[2]=far;
 s.key=terrainBands::border(p,id?32:8,altitude,true,horizon);
 s.size=s.unique=0;s.at0=-1;memset(slots[id],0,sizeof slots[id]);s.level=s.first;s.phase=s.row=s.column=0;s.calls=s.steps=1;s.busy=true;s.ready=s.taken=false;
}
// Draw part of a row. Every global that describes the camera is lent to the
// prepared eye for the length of the call.
void slice(int id){
 auto &s=sets[id];
 const V eye0=eye,tail0=cameraTail,right0=right,up0=up,front0=front,origin0=terrainOrigin,terrainEye0=terrainEye;
 const float X0=X,Y0=Y,Z0=Z,h0=h;
 const int count0=count,limit0=vertexLimit;
 const cragLand::View horizon0=cragLand::horizon;
 const RingEye around0[3]={ringEye[0],ringEye[1],ringEye[2]};
 eye=s.at;cameraTail=s.tail;right=s.side;up=s.top;front=s.ahead;X=s.at.x;Y=s.at.y;Z=s.at.z;h=s.key.altitude;
 for(int i=0;i<3;i++)ringEye[i]=s.around[i];
 terrainOrigin=s.origin;terrainEye=(eye-terrainOrigin)+cameraTail;radialTerrain=bankMesh::ahead=true;vertexLimit=CAP;
 if(id)s.view=cragLand::here();
 if(id||s.key.horizon!=terrainBands::kept[1].horizon)cragLand::horizon=sets[1].view;
 const int width=2*N+1;
 Ring r={ringPlace(s.level,ringMorph(),s.grid),lattice[s.level-4],plain[s.level-4],s.row,s.row+1,CAP,s.column,s.column+=columns};
 if(!s.phase){
  ringNodes(r);
  if(s.column>=width){s.column=0;s.row++;}
  if(s.row==width){
   corners[s.level-4]={r.at.cx-N*r.at.step,r.at.cy-N*r.at.step,r.at.step};
   ringLean(r);ringCrags(r);if(s.level>=6)ringShade(r);
   s.phase=1;s.row=0;
  }
 }else{
  // The room is the whole buffer. Reaching the refinement limit of a frame
  // would draw something else than it does, so such a view is left to it.
  // One tile over a river can be 512 triangles, so count those as well.
  r.pause=count+600;
  s.column=ringFaces(r);
  int made=count-count0;
  if(count>CAP-3000||!keep(id,verts+count0,made)){s.busy=false;s.key.valid=false;}
  if(s.column>=width-1){s.column=0;s.row++;}
  if(s.row==width-1){
   s.phase=s.row=0;
   if(++s.level==s.first+s.rings&&s.busy){s.busy=false;s.ready=true;}
  }
 }
 cragLand::horizon=horizon0;
 radialTerrain=bankMesh::ahead=false;vertexLimit=limit0;count=count0;
 for(int i=0;i<3;i++)ringEye[i]=around0[i];
 eye=eye0;cameraTail=tail0;right=right0;up=up0;front=front0;X=X0;Y=Y0;Z=Z0;h=h0;
 terrainOrigin=origin0;terrainEye=terrainEye0;
}
struct Course {
 RingEye at;float east,north,rise;
 RingEye after(float t)const{return {at.x+east*t,at.y+north*t,at.slack};}
 // Seconds until the camera is further than this from a point.
 float until(const Border &b,float r)const{
  auto axis=[&](double p,double c,float v){return v>.5f?float(c+r-p)/v:v<-.5f?float(p-c+r)/-v:ab(p-c)>r?0.f:1e9f;};
  float t=mn(axis(at.x,b.eye.x,east),axis(at.y,b.eye.y,north));
  if(ab(rise)>.2f)t=mn(t,(terrainBands::heightSlack(b.altitude)+(rise>0?b.altitude-h:h-b.altitude))/ab(rise));
  return mx(t,0);
 }
 // Surround a point ahead, so the rings last nearly their whole width. On
 // foot people turn round too often for that.
 RingEye lead(float t,float r)const{
  auto p=after(t);const float v=mx(ab(east),ab(north));
  if(v<.5f)return p;
  const float k=r*mix(.3f,.85f,sm(5,40,v))/v;
  return {p.x+east*k,p.y+north*k,p.slack};
 }
 float altitude(float t)const{
  float a=mx(1,h+rise*t);
  return ab(rise)<.2f?a:a+(rise>0?.8f:-.8f)*terrainBands::heightSlack(a);
 }
 bool level(const Border &b,float t)const{return ab(mx(1,h+rise*t)-b.altitude)<=terrainBands::heightSlack(b.altitude);}
 bool meets(const Border &b,float t,int id)const{return terrainBands::within(after(t),b,id)&&level(b,t);}
};
// Speeds in metres a second. Returns zero when nothing is left to prepare,
// otherwise how many calls a second the work needs to be there in time.
API(warmBands) int drawAhead(float east,float north,float rise){
 using namespace terrainBands;
 if(!enabled||!gpu||!split||!kept[1].valid||planet::id){drop();return 0;}
 follow();
 for(int i=1;i>=0;i--)if(sets[i].any()&&!current(sets[i].key,2))drop(i);
 const Course go={here(),east,north,rise};
 const float near=reach(0,go.at),far=reach(1,go.at),kept0=reach(0,kept[0].eye),kept1=reach(1,kept[1].eye);
 auto &a=sets[0],&b=sets[1];
 // Rings only have to surround the camera when the ground is refreshed.
 const float pace=root(east*east+north*north);
 auto refresh=[&](float t){return t>0?terrainPace::after(t,pace):0;};
 // The horizon has to be there before the near rings that will join it.
 const bool held=holds(kept[1]);
 const float tb=held&&fresh(kept[1])?go.until(kept[1],kept1-mn(2.5f*near,.6f*kept1)):0;
 auto work=[&](int id,float t)->int{
  auto &s=sets[id];
  const int before=left(s);
  slice(id);
  s.calls=.97f*s.calls+1;s.steps=.97f*s.steps+(s.busy?before-left(s):1);
  // Both sets share the time. The later one needs what is left of both.
  float rate=ahead(s)/mx(t,.05f);
  if(!id&&b.busy)rate=mx(rate,(ahead(a)+ahead(b))/mx(tb,.05f));
  return mx(1,int(rate));
 };
 auto horizon=[&](float t)->int{
  if(b.ready||(!b.busy&&t>5))return 0;
  if(!b.busy){
   const float first=refresh(t);
   auto p=go.lead(first,far);
   start(1,p,go.altitude(first),p,++horizons);
  }
  return work(1,t);
 };
 if(firstRing>=4||caveView::strength>0){
  drop(0);
  if(b.any()&&!go.meets(b.key,mn(refresh(tb),9),1))drop(1);
  return horizon(tb);
 }
 const float ta=fresh(kept[0])&&holds(kept[0])&&kept[0].horizon==kept[1].horizon?refresh(go.until(kept[0],kept0)):0;
 if(b.any()&&!go.meets(b.key,mn(refresh(tb),9),1)&&!go.meets(b.key,mn(ta,9),1))drop(1);
 if(a.any()&&(!go.meets(a.key,mn(ta,9),0)||!(a.key.horizon==kept[1].horizon?held:b.ready&&a.key.horizon==b.key.horizon)))drop(0);
 // Older light in both: the near rings on screen can wait for the horizon.
 if(tb<ta?b.busy:!tb&&!b.ready&&!fresh(kept[1])&&kept[1].radial&&reusable(0))return horizon(tb);
 if(!a.any()&&ta<=5){
  const auto p=go.lead(ta,near);
  const float z=go.altitude(ta);
  if(held&&(fresh(kept[1])||!b.ready)&&within(p,kept[1],1)&&(go.level(kept[1],ta)||!b.ready))start(0,p,z,kept[1].eye,kept[1].horizon);
  else if(b.ready&&within(p,b.key,1))start(0,p,z,b.key.eye,b.key.horizon);
  else{if(b.ready)drop(1);return horizon(mn(ta,tb));}
 }
 if(a.busy)return work(0,ta);
 return horizon(tb);
}
// Where the rings of a level will next be centred. Zero while unknown.
bool nextCentre(int level,RingEye &p){
 using namespace terrainBands;
 if(!split||level<3||!kept[1].valid)return false;
 if(level<5){
  if(firstRing>=4)return false;
  p=(sets[0].any()?sets[0].key:kept[0]).eye;
  return sets[0].any()||kept[0].valid;
 }
 p=(sets[1].any()?sets[1].key:kept[1]).eye;
 return true;
}
}
namespace terrainBands {
// All shade changed, as with the season. Only its colours are out of date.
void shaded(){for(auto &b:kept)b.shade=true;for(auto &s:terrainAhead::sets)s.key.shade=true;}
// A tree changed here. Rings that hold its shade stay on screen while new ones
// are prepared between frames. Drawing them all again at once is a visible stop.
void shaded(float x,float y,float r){
 auto mark=[&](Border &b){if(mx(ab(x-b.x),ab(y-b.y))+r>=opening(b))b.shade=true;};
 for(auto &b:kept)mark(b);
 for(auto &s:terrainAhead::sets)mark(s.key);
}
// Edits that these rings do not show are settled here, so their record can
// not run out. Snow or ash on them leaves only the colours out of date.
void follow(){
 auto pass=[](Border &b){
  if(!b.valid||b.stamp==revision)return;
  const int radius=opening(b);bool tint=false;
  if(!bedCache::allLocal(b.stamp,[&](bedCache::Stroke a){
   if(mx(ab(a.x-b.x),ab(a.y-b.y))+a.r<radius)return true;
   tint=true;return a.tint;
  }))return;
  b.stamp=revision;b.shade|=tint;
 };
 for(auto &b:kept)pass(b);
 for(auto &s:terrainAhead::sets)pass(s.key);
}
}
