// One metre per sample. The inspection map is a window, not a boundary.
// It spans 161 m, or 321 m for a spill that has outgrown it. Allocate 8 m squares along the actual path of the water.
namespace flood {
constexpr int closeSpan=161,wideSpan=321,total=wideSpan*wideSpan,capacity=2048;
int width=closeSpan,half=closeSpan/2;
struct Cell{
 float base,water,delta,u,v,support,natural;
 float age;
 int group;
 U revision;
 bool bore,wall,surveyed,wet,listed,rim,checked,ready,deep;
 unsigned char origin;
};
struct Patch{
 int x,y,next;U stamp;
 int adjacent[4];
 U terrain,routing;
 unsigned long long fixed;
 // The damp a flood left here: which metres, when they are dry and how long a
 // full film takes. Dates on the flood's own clock, `era` in flood-soil.h.
 unsigned long long damp;
 double dries;
 float fade;
};
Patch patches[capacity];
Cell pool[capacity*64];
int chain[4096],used,active[capacity*64],size;
struct Source{int x,y;float radius,amount,perTick;int origin;};
Source sources[12];
int ox,oy,count,quiet;
// The ledger and inspection map can outlive every surface patch.
// Use used for spatial queries and on for the persistent release record.
bool on,awake,limited;
double escaped,absorbed,soilClock,era,leaving[3];
bool drying,checkFilms;
API(floodAbsorbed) double floodAbsorbed(){return absorbed;}
U lastEdit;
int lakeCells[capacity*64],lakeCount,revisionTick;
// Scratch for lake connectivity, then the compact set that actually
// shares a level. Keep the original summation order for conservation.
int members[capacity*64],memberCount;
void collectMembers(){
 memberCount=0;
 for(int i=0;i<lakeCount;i++)if(pool[lakeCells[i]].group)members[memberCount++]=lakeCells[i];
}
bool regroup;
// Diagnostic provenance travels with a front, independently of the map
// window. Mixed water keeps one representative contributor, never a second
// volume ledger. Expire labels on the same quiet interval as the solver.
enum Cause { Release=1, Pour, Pond, Surface, Shaft, Draw };
struct Origin{int x,y,cause,last;};
constexpr int maxOrigins=64;
Origin origins[maxOrigins+1];
int originCount;
int trace(int x,int y,int cause){
 for(int i=1;i<=originCount;i++){
  auto &o=origins[i];
  if(o.x==x&&o.y==y&&o.cause==cause){o.last=revisionTick;return i;}
 }
 if(originCount==maxOrigins)return 0;
 origins[++originCount]={x,y,cause,revisionTick};
 return originCount;
}
void forgetOrigins(){
 // Clear tags before reusing slots. A settled pond disturbed by a new
 // edit must not be attributed to the release that originally filled it.
 if(originCount)for(int k=0;k<used*64;k++)pool[k].origin=0;
 originCount=0;origins[0]={};
}
// One tick of boundary transfers, by natural donor or receiving cell.
// No saved state or per-frame polling. A sleeping lake has zero flux.
struct Exchange{int tick;float in,out;signed char inlet,outlet;};
Exchange exchanges[capacity*64];
void record(int k,float in,float out,int side=-1){
 auto &e=exchanges[k];
 if(e.tick!=revisionTick)e={revisionTick};
 if(in>e.in)e.inlet=side;
 if(out>e.out)e.outlet=side;
 e.in+=in;e.out+=out;
}
// A passive flow meter for a cross section of a finite release. Integrate
// the actual signed face transfers, including substeps between draws.
struct Gauge{int x,y,r;double volume,joules;};
Gauge meter;
API(watchOutlet) void watchOutlet(int x,int y,int r){meter={x,y,r,0,0};}
API(outletVolume) double outletVolume(){return meter.volume;}
API(outletEnergy) double outletEnergy(){return meter.joules;}
// One tick can touch tens of thousands of metres. The game grants a share
// of each frame, and a tick that needs more carries on in the next frame.
// Nothing moves until every face is read, so a pause inside a tick is not
// visible to a query. A negative grant means no limit (tests, calendars).
int cursor=-1,donors;
float moved,strongest,credit;
bool paced;
bool busy(){return cursor>=0;}
bool ready(){return !paced||credit>0;}
double spent;
void spend(float cells){spent+=cells;if(paced)credit-=cells;}
void complete();
// Time always drives a flood, watched or not. Ordinary play owes it every
// second that passes. A far one takes up its debt less often, a few seconds
// at once, and a large one in as many frames as its grant needs.
float owed,interval;
bool settling;
void owe(float dt){
 owed+=dt;
 if(owed+1.e-6f>=interval)settling=true;
}
API(ageFloodSoil) void ageSoil(double);
void paid(float dt){
 ageSoil(dt);
 owed=mx(0,owed-dt);
 if(owed<1.e-5f){owed=0;settling=false;}
}
// Everything a flood has touched, to tell whether any of it is in view.
WaterBounds extent;
bool seen(){return observer.sees(extent);}
int id(int x,int y,bool create=false){
 if(!on)return -1;
 int u=x>>3,v=y>>3,local=(y&7)*8+(x&7);
 int &slot=chain[seed(u,v)&4095];
 for(int p=slot;p;p=patches[p-1].next){
  auto &a=patches[p-1];
  if(a.x==u&&a.y==v)return (p-1)*64+local;
 }
 if(!create)return -1;
 if(used>=capacity){limited=true;return -1;}
 patches[used]={u,v,slot};
 extent.include(8*u+4,8*v+4,4);
 slot=++used;
 return (used-1)*64+local;
}
// Resolve an edge lazily, after the front reaches it. Zero is an uncached
// edge, including a closed budget boundary that may reopen after reclaim.
int neighbour(int k,int side){
 int x=(k&7)+dx[side],y=((k>>3)&7)+dy[side];
 if(U(x)<8&&U(y)<8)return (k&~63)+8*y+x;
 auto &a=patches[k>>6];
 int &slot=a.adjacent[side];
 if(!slot){
  int b=id(a.x*8+x,a.y*8+y,true);
  if(b<0)return -1;
  slot=1+(b>>6);
 }
 return (slot-1)*64+(y&7)*8+(x&7);
}
// The same edge without reaching for new ground.
int beside(int k,int side){
 int x=(k&7)+dx[side],y=((k>>3)&7)+dy[side];
 if(U(x)<8&&U(y)<8)return (k&~63)+8*y+x;
 auto &a=patches[k>>6];
 int &slot=a.adjacent[side];
 if(!slot){
  int b=id(a.x*8+x,a.y*8+y);
  if(b<0)return -1;
  slot=1+(b>>6);
 }
 return (slot-1)*64+(y&7)*8+(x&7);
}
bool near(float x,float y,float radius=100){
 if(!on)return false;
 for(int i=0;i<used;i++){
  auto &a=patches[i];
  if(ab(x-(a.x*8+4))<=radius+4&&ab(y-(a.y*8+4))<=radius+4)return true;
 }
 return false;
}
U stamp(int x,int y){
 int k=id(x,y);
 return k<0?0:patches[k>>6].stamp;
}
void list(int k){
 if(pool[k].listed)return;
 active[size++]=k;pool[k].listed=true;
}
void wake(){
 if(!awake&&!checkFilms)soilClock=0;
 checkFilms=awake=true;quiet=0;
}
void levelChanged(int x,int y){
 if(!on||awake)return;
 // A dam or river can keep receding after the original edit.
 if(id(x,y)>=0){wake();return;}
 for(int j=0;j<4;j++)if(id(x+dx[j],y+dy[j])>=0){wake();return;}
}
API(floodLimited) int full(){return limited;}
void discard(){
 meter={};
 passage::clearDose();
 if(!on)return;
 on=awake=limited=drying=checkFilms=false;count=quiet=0;escaped=absorbed=soilClock=era=leaving[0]=leaving[1]=leaving[2]=0;
 memset(exchanges,0,used*64*sizeof(Exchange));
 memset(pool,0,used*64*sizeof(Cell));memset(chain,0,sizeof chain);
 cursor=-1;owed=credit=0;settling=false;extent={};
 size=used=lakeCount=memberCount=revisionTick=0;regroup=false;stored=false;++epoch;
 forgetOrigins();
}
// Clearing deposited water restores the original surveyed supply. Do not
// leave an already surveyed lake pointing at empty storage.
API(clearFlood) void clearFlood(){
 discard();interrupt();
 for(int i=0;i<tiles*64;i++)if(cells[i].finite){
  cells[i].depth=-1;tile[i>>6].dirty=pending=true;
 }
}
float height(int x,int y,Cell &p){
 U local=bedCache::at(x,y);
 if(!p.ready||p.revision!=local){
  p.ready=true;p.revision=local;p.surveyed=false;
  auto *c=lookup(x,y);
  p.wall=c&&c->top>c->base;
  p.base=c?float(c->top):terrainZ(x,y);
  p.bore=c&&c->top<c->base;
  if(!c&&strata::cut(x,y)&&p.base<strata::skin(x,y)-.01f){
   // A narrow puncture is bounded by rock. A broad excavation has
   // open lateral faces and remains part of the ordinary reservoir.
   int banks=0;
   for(int j=0;j<4;j++)if(terrainZ(x+dx[j],y+dy[j])>p.base+.5f)banks++;
   p.bore=banks>=3;
  }
  if(c&&p.bore&&p.natural){
   // The original terrain datum in a standing lake is its waterline.
   // Only excavation below its sediment actually deepens the basin.
   float bed=terrainZ(x,y)-p.natural;
   p.bore=c->top<bed;
   p.base=mn(bed,float(c->top))+p.natural;
  }
 }
 int i=tiles?index(x,y):-1;
 return p.support=i>=0?cells[i].level:p.base-p.natural;
}
float height(int k){
 auto &a=patches[k>>6];
 return height(8*a.x+(k&7),8*a.y+((k>>3)&7),pool[k]);
}
// Several donors can read the same bed on every 30 Hz step. Reuse only
// static supports, invalidating on terrain edits or a routing change.
// A live river tile still supplies its instantaneous hydraulic level.
inline float support(int k){
 auto &a=patches[k>>6];
 if(a.terrain!=revision||a.routing!=layout){
  a.terrain=revision;a.routing=layout;a.fixed=0;
 }
 auto bit=1ull<<(k&63);
 if(a.fixed&bit)return pool[k].support;
 if(!tiles||get(a.x,a.y)<0)a.fixed|=bit;
 return height(k);
}
float volume(int k){return k<0?0:pool[k].water;}
API(floodAt) float water(int x,int y){return volume(id(x,y));}
API(floodVolume) float remaining(){
 if(!on)return passage::volume();
 double sum=passage::volume();
 for(int j=0;j<used*64;j++)sum+=pool[j].water;
 return sum;
}
API(floodOut) float outflow(){return escaped;}
// What reached a river or the sea since it was last asked, in m³, and the
// middle of where it went in.
double handed[3];
void leave(double d,int x,int y){escaped+=d;leaving[0]+=d;leaving[1]+=d*x;leaving[2]+=d*y;}
API(floodLeaving) double *takeLeaving(){
 const double n=leaving[0];
 handed[0]=n;handed[1]=n>0?leaving[1]/n:0;handed[2]=n>0?leaving[2]/n:0;
 leaving[0]=leaving[1]=leaving[2]=0;return handed;
}
Cell patch[total];
API(floodNear) int nearby(int x,int y){return near(x,y,70);}
API(floodFocus) void focus(int x,int y){
 if(!on||ab(float(x))>30000000||ab(float(y))>11000000)return;
 if(ox==x-half&&oy==y-half)return;
 ox=x-half;oy=y-half;
 memset(patch,0,sizeof patch);
}
// Change the scale of the map about its centre. Physics never reads it.
API(floodSpan) int span(int metres){
 int next=metres>closeSpan?wideSpan:closeSpan;
 if(next==width)return width;
 ox+=half;oy+=half;
 width=next;half=width/2;
 ox-=half;oy-=half;
 memset(patch,0,sizeof patch);
 return width;
}
// Open ground drinks standing water at soakRate, in metres of depth a second,
// once it has lain for poolTime. A knee-deep pool is gone in five minutes and
// three metres in half an hour. The last film goes at soakTime.
constexpr float film=.04f,dryTime=43200,soakTime=90,poolTime=60,soakRate=.1f/60;
#include "stillwater.h"
void restoreLakes(){
 for(int i=0;i<tiles*64;i++)if(cells[i].finite)discover(river::px(i),river::py(i));
 for(int i=0;i<regions::size;i++)breach(regions::list[i]);
}
// A tin holds 12 L. Deposit into the actual wet cell rather than rounding
// a hand pour up to an entire cubic metre or scaling a flood footprint.
constexpr float tin=.012f;
int deposit(int x,int y,float amount){
 if(!on){on=true;focus(x,y);}
 discover(x,y);
 int k=id(x,y,true);if(k<0)return 0;
 pool[k].origin=trace(x,y,Pour);
 height(k);list(k);pool[k].water+=amount;patches[k>>6].stamp=++epoch;wake();
 return 1;
}
API(spillTin) int spillTin(int x,int y){
 if(ab(float(x))>30000000||ab(float(y))>11000000||modified(x,y))return 0;
 return deposit(x,y,tin);
}
float withdraw(int k,float amount){
 complete();
 auto &p=pool[k];
 float taken=mn(amount,p.water);
 if(taken<=0)return 0;
 p.water-=taken;patches[k>>6].stamp=++epoch;
 auto &a=patches[k>>6];
 trace(a.x*8+(k&7),a.y*8+((k>>3)&7),Draw);
 if(p.group)regroup=true;
 list(k);wake();return taken;
}
API(scoopTin) int scoopTin(int x,int y){
 int k=id(x,y);
 if(k<0||pool[k].water<tin)return 0;
 withdraw(k,tin);return 1;
}
float releaseRate(int amount){return amount/(amount<=120?52.f:amount<=700?92.f:132.f);}
API(pourWater) int pour(int x,int y,int amount){
 if(count>=12||amount<1||amount>3000||ab(float(x))>30000000||ab(float(y))>11000000)return 0;
 float r=amount<=120?2.5f:amount<=700?5.f:9.f;
 if(!on){on=true;ox=x;oy=y;focus(x,y);}
 discover(x,y);
 // Reserve the full footprint before accepting any part of a dose.
 for(int j=-int(r);j<=int(r);j++)for(int i=-int(r);i<=int(r);i++)
  if(id(x+i,y+j,true)<0)return 0;
 if(ab(x-ox-half)>half-18||ab(y-oy-half)>half-18)focus(x,y);
 sources[count++]={x,y,r,float(amount),releaseRate(amount),trace(x,y,Release)};
 wake();
 return 1;
}
// Emit a short broad cascade. Normalize even next to a wall, skipping
// solid parapets rather than building a column of water on their tops.
void emit(){
 for(int j=count-1;j>=0;j--){
  auto &s=sources[j];
  origins[s.origin].last=revisionTick;
  float rate=mn(s.amount,s.perTick),norm=0;
  int reach=int(s.radius);
  auto weight=[&](int u,int v){return mx(0,1-(u*u+v*v)/sq(s.radius));};
  for(int v=-reach;v<=reach;v++)for(int u=-reach;u<=reach;u++){
   int k=id(s.x+u,s.y+v);height(k);
   if(!pool[k].wall)norm+=weight(u,v);
  }
  for(int v=-reach;v<=reach;v++)for(int u=-reach;u<=reach;u++){
   int k=id(s.x+u,s.y+v);auto &p=pool[k];
   if(!p.wall&&norm>0&&weight(u,v)>0){
    float dose=rate*weight(u,v)/norm;
    if(p.natural)record(k,dose,0);
    list(k);p.origin=s.origin;p.water+=dose;patches[k>>6].stamp=epoch+1;
   }
  }
  if(!norm)escaped+=rate;
  s.amount-=rate;
  if(s.amount<.0001f)s=sources[--count];
 }
}
// A brush on another continent need not wake a settled lake. A missing
// stroke history or a non-local edit still invalidates the whole bed.
bool distantEdit(){
 return lastEdit!=revision&&bedCache::allLocal(lastEdit,[](bedCache::Stroke s){
  return !near(s.x,s.y,s.r+2);
 });
}
// A moving solid displaces finite pours, too. Relax only the affected
// columns and their downhill faces. Transfer equal volumes, stop at
// intact banks, and leave ordinary transport to the next fixed tick.
void rebed(){
 if(!on||distantEdit())return;
 complete();
 if(lakeCount){
  regroup=true;wake();
  for(int j=0;j<lakeCount;j++){
   int k=lakeCells[j];auto &p=pool[k];
   auto &a=patches[k>>6];
   if(p.ready&&p.water>0&&p.revision!=bedCache::at(a.x*8+(k&7),a.y*8+((k>>3)&7)))list(k);
  }
 }
 if(!size)return;
 int n=0;
 static int work[capacity*64];
 static float ceiling[capacity*64];
 for(int i=0;i<size;i++){
  int k=active[i];auto &p=pool[k];
  float old=p.support,base=p.base;
  if(height(k)<=old+.0001f||p.base<=base+.0001f)continue;
  ceiling[k]=old+p.water;
  work[n++]=k;
 }
 if(!n)return;
 for(int round=0;round<24;round++){
  bool moved=false;
  for(int i=0;i<n;i++){
   int k=work[i];auto &a=patches[k>>6];auto &p=pool[k];
   float z=p.support+p.water,excess=mn(p.water,z-ceiling[k]);
   if(excess<.000001f)continue;
   int x=a.x*8+(k&7),y=a.y*8+((k>>3)&7);
   float sum=0,w[4];int to[4];
   for(int j=0;j<4;j++){
    int b=to[j]=id(x+dx[j],y+dy[j],true);
    w[j]=b<0?0:mx(0,z-height(b)-pool[b].water);
    sum+=w[j];
   }
   if(sum<=.00001f)continue;
   float scale=mn(.19f,excess/sum);
   for(int j=0;j<4;j++)if(w[j]>0){
    int b=to[j];list(b);
    float flux=w[j]*scale;
    p.delta-=flux;pool[b].delta+=flux;
    patches[b>>6].stamp=patches[k>>6].stamp=epoch+1;
   }
   moved=true;
  }
  if(!moved)break;
  for(int i=0;i<size;i++){
   auto &p=pool[active[i]];
   p.water=mx(0,p.water+p.delta);p.delta=0;
  }
 }
 ++epoch;wake();
}
// Equal-and-opposite volume exchange across a one-metre open face.
float transfer(float depth,float drop){
 if(drop<=.00002f)return 0;
 return mn(.119f*drop,mn(.24f*depth,root(19.62f*mx(depth,drop))*depth/30));
}
// A finite release joins the receiving river or sea. Regulated pools,
// excavated channels and a temporarily dry riverbed still hold their dose.
bool receiving(int k,int x,int y){
 auto &p=pool[k];
 if(p.natural||p.wall||(p.surveyed&&!p.wet))return false;
 if(modified(x,y)||index(x,y)>=0)return false;
 if(!p.surveyed){
  float soil=land(x,y);
  // The original river axis may now run high above a crater floor.
  // Only hand off a finite dose at an intact receiving channel or sea.
  // height() invalidates this survey when the bed changes.
  p.wet=bankMeter(x,y,soil)<0&&(soil<.12f||
    (regions::offset(x,y)>=-.001f&&!strata::cut(x,y)));
  p.surveyed=true;
 }
 if(!p.wet||river::lake::surface(x,y)>dry)return false;
 float soil=land(x,y);
 if(soil<.12f)return true;
 auto b=habitat(x,y);
 if(reach::streamId(b)<0&&(!district::ready||district::at(x,y).reach<0))return false;
 float blend=0,edge=0;
 return !reach::near(x,y)||reach::at(x,y,blend,edge)*blend<.99f;
}
#include "flood-soil.h"
bool tick(){
 if(!busy()){
  if(regroup){groupLakes();spend(.25f*lakeCount+memberCount);}
  ++revisionTick;
  emit();
  donors=size;cursor=0;moved=strongest=0;
 }
 const bool review=revisionTick%6==0;
 // Read old heads for all four faces, then apply equal and opposite
 // transfers together. New receivers start donating on the next tick.
 for(int from=cursor;cursor<donors;cursor++){
  if(cursor-from>=64&&!(cursor&63)){
   spend(64);from=cursor;
   if(!ready())return true;
  }
  int k=active[cursor];auto &p=pool[k];float d=p.water;
  p.u=p.v=0;
  if(d<.000001f)continue;
  if(p.group&&!p.rim)continue;
  auto &a=patches[k>>6];
  int u=k&7,v=(k>>3)&7;
  float z=support(k);
  if(receiving(k,a.x*8+u,a.y*8+v)){
   if(scope::recording&&scope::nearby(a.x*8+u,a.y*8+v))scope::sample[4]+=30*d;
   p.delta-=d;leave(d,a.x*8+u,a.y*8+v);moved+=d;continue;
  }
  // Surface tension arrests residual sheets. Only undisturbed soil
  // columns age into this regime. A replenished front can still spill.
  if(pinned(k))continue;
  float drag=p.age>=soakTime?.005f:p.age>=poolTime?.002f:.00002f;
  for(int j=0;j<4;j++){
   int x=u+dx[j],y=v+dy[j];
   int b=neighbour(k,j);
   if(b<0)continue; // Budget boundary is closed. Never erase a pool.
   auto &q=pool[b];
   if(p.group&&q.group==p.group)continue;
   if(!q.natural&&!q.checked){
    q.checked=true;
    if(discover(a.x*8+x,a.y*8+y))continue;
   }
   // Subtract terrain before adding depth to keep thin films at high altitude.
   float floor=support(b),dh=(z-floor)+(d-q.water);
   if(dh<=(q.bore?.00002f:drag))continue;
   // Four sectors feed one square metre of drilled floor. Limit each
   // donor separately so simultaneous openings cannot overdraw it.
   float flux=q.bore&&z-floor>=.5f?
     mn(.24f*d,orifice::discharge(mn(d,dh),.25f)/30):transfer(d,dh);
   if(meter.r&&dx[j]&&ab(a.y*8+v-meter.y)<=meter.r&&
      a.x*8+u-(dx[j]<0)==meter.x){
    meter.volume+=dx[j]*flux;
    meter.joules+=dx[j]*9810.*flux*dh;
   }
   if(p.natural&&!q.natural)record(k,0,flux,j);
   if(q.natural&&!p.natural)record(b,flux,0,j^1);
   if(scope::recording)scope::face(a.x*8+u,a.y*8+v,j,flux);
   if(p.origin){
    origins[p.origin].last=revisionTick;
    if(!q.natural&&(!q.origin||flux>q.water))q.origin=p.origin;
   }else if(flux>strongest){
    strongest=flux;
    origins[0]={a.x*8+u,a.y*8+v,p.natural?Pond:Surface,revisionTick};
   }
   p.delta-=flux;q.delta+=flux;list(b);moved+=flux;
   p.u+=dx[j]*flux;p.v+=dy[j]*flux;
  }
 }
 cursor=-1;
 spend(.25f*size+.25f*memberCount);
 int n=0;
 for(int i=0;i<size;i++){
  int k=active[i];auto &p=pool[k];
  if(p.delta){
   patches[k>>6].stamp=epoch+1;
   p.water=mx(0,p.water+p.delta);p.delta=0;
  }
  // Include newly submerged trench floors and poured ponds once a
  // continuous column exists. Advancing films still use local flux.
  if(review&&!p.group&&p.water>2.f&&!p.wall&&!p.bore){
   if(!p.deep){p.deep=true;lakeCells[lakeCount++]=k;}
   regroup=true;
  }
  if(p.group?p.rim:p.water>=.000001f&&!pinned(k))active[n++]=k;
  else p.listed=false; // retain even a dormant film in the volume ledger
 }
 size=n;
 if(memberCount)balanceLakes();
 // Steady flow through a chain of cells can have almost no *net*
 // change per cell. Sleep only when face transport has also stopped.
 quiet=count||regroup||moved>.000025f?0:quiet+1;
 if(quiet>=30){checkFilms=true;forgetOrigins();}
 return quiet<30;
}
void complete(){
 if(!busy())return;
 bool limit=paced;paced=false;
 awake=tick();
 paced=limit;
}
// Grant cells for this frame. Unused credit covers one more frame at most.
// -1 lifts the limit between frames. -2 also makes the dug network exact.
API(floodPace) void pace(int cells){
 if(cells!=-1)passage::relaxed=cells>=0;
 paced=cells>=0;
 if(paced)credit=mn(2.f*cells,credit+cells);
}
API(floodSpent) double workDone(){return spent;}
// Seconds of play between two looks at a flood. 0 follows every frame.
API(floodRefresh) void refreshEvery(float seconds){interval=mx(0,mn(10,seconds));}
API(floodOwed) float timeOwed(){return awake?owed:0;}
// Distance from a point to the nearest ground a flood has touched.
API(floodAway) float away(float x,float y){
 float best=1.e12f;
 if(on)for(int i=0;i<used;i++){
  auto &a=patches[i];
  best=mn(best,sq(mx(0,ab(x-(a.x*8+4))-4))+sq(mx(0,ab(y-(a.y*8+4))-4)));
 }
 return root(best);
}
API(floodClose) int close(float x,float y,float r){return awake&&near(x,y,r);}
V velocity(int x,int y){
 int k=id(x,y);if(k<0||!awake)return {};
 auto &p=pool[k];
 if(p.water<.001f)return {};
 return V{p.u,p.v,0}*(30/mx(.025f,p.water));
}
float survey(int k){
 return height(ox+k%width,oy+k/width,patch[k]);
}
// North-up readout. Survey a few rows at a time, reusing physics samples.
U raster[total];
API(floodMap) U* map(int start,int rows){
 if(!on)return nullptr;
 update();
 for(int j=mx(0,start);j<mn(width,start+mn(rows,width));j++)for(int i=0;i<width;i++){
  int k=(width-1-j)*width+i;
  float z=survey(k),slope=0;
  if(i&&j)slope=survey(k-1)+survey(k+width)-2*z;
  auto &p=patch[k];
  int a=index(ox+i,oy+width-1-j);
  float d=a<0?0:cells[a].level-cells[a].bed;
  if(a<0&&!p.wall){
   if(!p.surveyed){
    int x=ox+i,y=oy+width-1-j;
    p.wet=bankMeter(x,y,land(x,y))<0;
    p.surveyed=true;
   }
   int wet=id(ox+i,oy+width-1-j);
   d=p.wet&&(wet<0||!pool[wet].natural)?1:0;
  }
  float g=mn(158,mx(32,78+slope*55));
  U c=p.wall?0x91caff:d>.005f?0x814422:U(g*.73f)+(U(g)<<8)+(U(g*.93f)<<16);
  p.water=water(ox+i,oy+width-1-j)+passage::mapDepth(ox+i,oy+width-1-j);
  if(float wet=soilWetness(ox+i,oy+width-1-j))c=U(g*(.73f-.31f*wet))+(U(g*(1-.37f*wet))<<8)+(U(g*(.93f-.25f*wet))<<16);
  if(p.water>.003f){
   float a=sat(p.water*.73f);
   c=U(68-46*a)+(U(241-125*a)<<8)+(252<<16);
  }
  raster[j*width+i]=c|0xff000000;
 }
 return raster;
}
}

