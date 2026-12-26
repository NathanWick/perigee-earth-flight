// The hand that carries off a building of the city or a thing of its streets.
// Load in metro.h says how it is kept, metro.js and metro-view.h draw it.
namespace metro {
void changed(const Load &o,V shift){
 ++revision;bedCache::brush(fl((o.x0+o.x1)*.5f+shift.x),fl((o.y0+o.y1)*.5f+shift.y),int(mx(o.x1-o.x0,o.y1-o.y0)*.5f)+2);
 loadsMoved=true;++loadSerial;++regions::happened;
 ++impactRevision;++brokenVersion;for(auto &n:stamps)++n;stored=false;
}
void bound(Load &o){
 o.high=-1e9f;
 for(int i=0;i<o.count;i++){auto &q=o.items[i];o.x0=mn(o.x0,q.x-q.hx);o.x1=mx(o.x1,q.x+q.hx);o.y0=mn(o.y0,q.y-q.hy);o.y1=mx(o.y1,q.y+q.hy);o.high=mx(o.high,q.z+q.hz);}
}
Load *hoist(int id,int lot){
 if(loadCount>=loadCap)return nullptr;
 Load &o=loads[loadCount++];
 o.id=id;o.lot=lot;o.x=o.y=o.what=0;o.shift={};o.flying=true;o.count=0;o.x0=o.y0=1e9f;o.x1=o.y1=-1e9f;
 return &o;
}
int lift(int id){
 Load *o=loadOf(id);const int lot=id-cityIds;
 if(!o){
  if(!ready||U(lot)>=U(total)||lots[lot].lost())return 0;
  o=hoist(id,lot);if(!o)return 0;
  auto &b=lots[lot];
  {
   struct State {Item *l;int n,c;Frame f;float z;B m;} old{list,listSize,listCap,at,base,common};
   list=o->items;listSize=0;listCap=loadItems-1;common=Solid;frontage(lot,Porch);o->count=listSize;
   list=old.l;listSize=old.n;listCap=old.c;at=old.f;base=old.z;common=old.m;
  }
  o->x0=b.x-b.reach();o->x1=b.x+b.reach();o->y0=b.y-b.depth();o->y1=b.y+b.depth();bound(*o);
  b.moved=true;b.shift={};b.since=damage::count;changed(*o,{});
 }else{
  if(o->lot>=0&&lots[o->lot].lost())return 0;
  changed(*o,o->shift);
  // Its footing stays behind.
  if(o->count&&o->items[o->count-1].material==Stone&&o->items[o->count-1].pattern==9)--o->count;
 }
 o->flying=true;
 return id;
}
// The thing whose address is this square metre.
int liftThing(int x,int y){
 const int c=cellAt(x+.5f,y+.5f);if(!ready||c<0||loadCount>=loadCap)return 0;
 auto &q=scene(c%columns,c/columns);
 for(int k=0;k<q.things;k++){
  auto &t=q.list[k];
  if(fl(t.x)!=x||fl(t.y)!=y||t.state!=intact||!t.count||t.count>loadItems)continue;
  int id=thingIds;while(loadOf(id))++id;
  Load *o=hoist(id,-1);if(!o)return 0;
  o->x=x;o->y=y;o->what=t.what;o->count=t.count;
  for(int i=0;i<t.count;i++)o->items[i]=q.items[t.first+i];
  bound(*o);changed(*o,{});
  return id;
 }
 return 0;
}
void move(int id,V shift){
 Load *o=loadOf(id);if(!o)return;
 o->shift=shift;if(o->lot>=0)lots[o->lot].shift=shift;
 stored=false;
}
// How it lies on what is under it: the highest and the lowest place.
void footprint(const Load &o,V shift,float &top,float &low){
 float x0=o.x0,y0=o.y0,x1=o.x1,y1=o.y1;
 if(o.lot>=0){auto &b=lots[o.lot];x0=b.x-b.reach();x1=b.x+b.reach();y0=b.y-b.depth();y1=b.y+b.depth();}
 const int n=mx(2,mn(8,int(mx(x1-x0,y1-y0)/6)+2));
 top=-1e9f;low=1e9f;
 for(int i=0;i<n;i++)for(int j=0;j<n;j++){
  const float x=x0+shift.x+(x1-x0)*(i+.5f)/n,y=y0+shift.y+(y1-y0)*(j+.5f)/n;
  const float f=mx(footing(x,y,ground+shift.z+.8f),roofAt(x,y));
  top=mx(top,f);low=mn(low,f);
 }
}
void put(int id){
 Load *o=loadOf(id);if(!o)return;
 if(o->lot>=0){
  auto &b=lots[o->lot];b.since=damage::count;
  // On a slope the low side gets a footing of stone.
  float top,low;footprint(*o,o->shift,top,low);
  low-=o->shift.z;
  if(low<ground-.35f&&o->count<loadItems){
   Item &q=o->items[o->count++];q={};
   const float z0=low-.4f,z1=ground-.3f;
   q.x=b.x;q.y=b.y;q.z=(z0+z1)*.5f;q.hx=b.reach()-.15f;q.hy=b.depth()-.15f;q.hz=(z1-z0)*.5f;
   q.tint=q.trim=0x8d8a83;q.material=Stone;q.pattern=9;q.flags=Solid;
  }
 }
 // Until here it doesn't stand on itself.
 o->flying=false;changed(*o,o->shift);
}
float rest(int id,V shift){
 Load *o=loadOf(id);if(!o)return 0;
 float top,low;footprint(*o,shift,top,low);
 return top-ground;
}
void home(){
 const int n=loadCount;
 for(int k=0;k<n;k++){auto &o=loads[k];if(o.lot>=0){lots[o.lot].moved=false;lots[o.lot].shift={};}changed(o,o.shift);changed(o,{});}
 loadCount=0;
}
// All but what is in the air, before the journal is laid from its start.
void landed(){
 int left=0;
 for(int k=0;k<loadCount;k++){
  auto &o=loads[k];
  if(o.flying){if(left!=k)loads[left]=o;++left;continue;}
  if(o.lot>=0){lots[o.lot].moved=false;lots[o.lot].shift={};}
  changed(o,o.shift);changed(o,{});
 }
 loadCount=left;loadsMoved=true;++loadSerial;
}
// The building or thing whose home is this square metre, off the ground if it
// was still there.
int from(int x,int y,bool thing){
 if(!thing){const int k=ready&&inside(x+.5f,y+.5f)?plotAt(x+.5f,y+.5f):-1;return k<0?0:cityIds+k;}
 for(int k=0;k<loadCount;k++)if(loads[k].lot<0&&loads[k].x==x&&loads[k].y==y)return loads[k].id;
 return liftThing(x,y);
}
// Edit 237 took the thing for good, or a building came down for good.
void forget(int x,int y){
 for(int k=0;k<loadCount;k++)if(loads[k].lot<0&&loads[k].x==x&&loads[k].y==y){const Load o=loads[k];loads[k]=loads[--loadCount];changed(o,o.shift);return;}
}
API(thingLift) int thingLift(int x,int y){return liftThing(x,y);}
API(loadRoom) int loadRoom(){return loadCap-loadCount;}
API(cityHouse) int cityHouse(int lot){return cityIds+lot;}
struct Told {int id,lot,count,flying,lost;float x,y,z,x0,y0,x1,y1,high;const Item *items;};
Told told[loadCap+1];
// All of it for the page, up to an id of 0.
API(metroLoads) Told *metroLoadsApi(){
 for(int k=0;k<loadCount;k++){auto &o=loads[k];told[k]={o.id,o.lot,o.count,o.flying,o.lot>=0&&lots[o.lot].lost(),o.shift.x,o.shift.y,o.shift.z,o.x0,o.y0,o.x1,o.y1,o.high,o.items};}
 told[loadCount]={};
 return told;
}
}
