// Save physical quantities by metre address. Heap slots, link indices,
// velocities derived from terrain and renderer memory never go in a file.
// Replay the edit journal at equilibrium first, then overlay the unfinished
// wave fronts, delayed outlet history and water from finite releases.
namespace runoff { namespace saves {
namespace shelf=river::lake;
// Water journals predate the new tributaries. Keep the five reserve IDs
// fixed on disk even as new survey reaches are appended in memory.
constexpr int oldReserve=262067;
// A generated source is addressed by its saved gauge position. Never
// persist an evictable cache slot or renumber the original survey IDs.
constexpr int generated=1000000;
int storedReach(watershed::Id id){
 if(id>=watershed::first)return generated;
 return id>=reach::reserve?oldReserve+id-reach::reserve:id>=oldReserve?id+reach::routes:id;
}
int liveReach(int id){
 return id<oldReserve?id:id<oldReserve+reach::routes?reach::reserve+id-oldReserve:id-reach::routes;
}
struct Row{int x,y;float a,b,c,d,e,f;};
// The size limit of a save, not of the simulation. What does not fit comes
// back settled, as the edits alone would leave it.
constexpr int capacity=2048*64;
Row rows[capacity];
API(waterPort) Row* port(){return rows;}
// Read-only HUD snapshot. Never trigger a survey from a status label.
API(waterSignals) int signals(){
 return (surge::active||boil::count||regions::active||movingCount||shelf::previous||shelf::filling()?1:0)|(reach::active?2:0)|
  (passage::inFlight||(passage::finite&&passage::quiet<30)?4:0)|
  (flood::awake||flood::count?8:0)|((limited||reach::clipped||flood::limited)?16:0);
}
// A separate read-only port so polling can't clobber an in-flight save.
// Locations are release points or live gauges/fronts, never the camera
// or the centre of the inspection map. No terrain queries here.
struct Event{int kind,x,y;};
Event events[256];
API(waterEvents) Event *waterEvents(){
 int n=0;
 auto add=[&](int kind,int x,int y){if(n<255)events[n++]={kind,x,y};};
 auto gauge=[&](int kind,int i){add(kind,river::px(i),river::py(i));};
 if(flood::awake||flood::count){
  for(int i=flood::originCount;i>=0;i--){
   auto &o=flood::origins[i];
   if(o.cause&&flood::revisionTick-o.last<30)add(o.cause,o.x,o.y);
  }
  if(!n&&(flood::size||flood::lakeCount)){
   int k=flood::size?flood::active[0]:flood::lakeCells[0];
   auto &a=flood::patches[k>>6];
   add(flood::pool[k].natural?flood::Pond:flood::Surface,a.x*8+(k&7),a.y*8+((k>>3)&7));
  }
 }
 for(auto &w:surge::waves)if(w.on)add(7,int(w.cx),int(w.cy));
 for(int j=0;j<regions::active;j++){
  auto &s=regions::list[regions::moving[j]];
  auto &p=regional::pools[s.component];
  if(p.gauge)gauge(8,p.gauge-1);
  else add(9,p.inletX,p.inletY);
 }
 if(reach::active)for(int j=0;j<reach::count;j++){
  auto &s=reach::sources[j];
  if(s.travelling(reach::now))add(10,int(s.x),int(s.y));
 }
 if(passage::inFlight||passage::finite&&passage::quiet<30&&passage::wetCount){
  auto &p=passage::layer[passage::inFlight?passage::movingCells[0]:passage::wetCells[0]];
  add(11,p.x,p.y);
 }
 for(int j=0;j<shelf::num;j++){
  auto &p=shelf::pool[shelf::active[j]];
  if(ab(p.level-p.sill-.14f)>.0005f)gauge(12,p.station);
 }
 if(shelf::previous)add(13,shelf::tail[0].x,shelf::tail[0].y);
 if(movingCount)gauge(14,moving[0]);
 events[n]={};
 return events;
}
API(waterWork) int work(){
 update();passage::refresh();
 return signals()|(routing?1:0);
}
API(waterTravel) float distance(){
 float d=0;for(int i=0;i<reach::count;i++)d=mx(d,reach::sources[i].span);
 return d;
}
bool retained(){
 for(int i=0;i<regions::size;i++){
  auto &s=regions::list[i];
  if(s.inlet.width&&s.front&&regional::sealed(s))return true;
 }
 return false;
}
#include "floodsave.h"
API(saveWater) int write(int k){
 int len=0;
 if(k==0){
  whole();catchUp();flood::complete();
  int state=work();
  if(!state&&!flood::on&&!passage::finite&&!retained())return 0;
  rows[len++]={state,flood::on?1:0,remainder,remainder,remainder,float(flood::escaped),float(flood::quiet),float(passage::quiet)};
 }else if(k==1){
  // The water between two dams follows from its stage. It goes last, so that
  // it is what a full file leaves out.
  for(int pass=0;pass<2;pass++)for(int j=0;j<movingCount&&len<capacity;j++){
   int i=moving[j];auto &n=cells[i];auto &r=river::state[i];
   if((r.basin&&shelf::waits(r.basin))!=bool(pass))continue;
   rows[len++]={river::px(i),river::py(i),n.level,n.front,r.delay,r.refill,n.bed,n.head};
  }
 }else if(k==2){
  for(int j=0;j<shelf::num&&len<capacity;j++){
   auto &p=shelf::pool[shelf::active[j]];
   rows[len++]={river::px(p.station),river::py(p.station),p.level,float(p.clock)};
  }
  // The current (closed) terrain cannot reproduce the original inlet
  // during journal replay. Store its surveyed section by metre address
  // before restoring any dependent clocks. No tile IDs are persisted.
  for(int id=0;id<regions::size&&len<capacity;id++){
   auto &s=regions::list[id];auto &a=s.inlet;
   if(!a.width||!s.front||!regional::sealed(s))continue;
   rows[len++]={river::px(a.gauge),river::py(a.gauge),a.head,float(-1-id),a.width,2,a.depth,float(a.node)};
  }
  // Pool rows use a negative clock to identify regional fronts,
  // including suspended basins that cost nothing at rest.
  for(int id=0;id<regions::size&&len<capacity;id++){
   auto &s=regions::list[id];
   if(!s.end||(s.front>=s.end&&!regional::sealed(s)))continue;
   rows[len++]={s.x,s.y,s.front,float(-1-id),float(s.r),1,s.rate};
  }
 }else if(k==3){
  for(int j=0;j<shelf::previous;j++){
   auto &s=shelf::tail[j];rows[len++]={s.x,s.y,s.level-shelf::recession};
  }
 }else if(k==4&&reach::active){
  for(int j=0;j<reach::count;j++){
   auto &s=reach::sources[j];
   for(int t=0;t<s.events;t++){
    auto &e=s.history[t];
    rows[len++]={storedReach(s.first),t,s.x,s.y,s.origin,float(e.at-reach::now),e.target};
   }
  }
 }else if(k==5){
  for(int j=0;j<passage::size;j++){
   auto &v=passage::layer[j];auto &n=v.n;
   if(!v.basin&&!v.extra&&!v.remaining&&n.level==n.head&&n.front==0)continue;
   rows[len++]={v.x,v.y,n.bed,n.level,n.front,v.extra,v.remaining,v.rate};
  }
 }else if(k==6&&flood::on){
  len=sheets::write();
 }else if(k==7&&flood::on){
  // Radius zero is metadata, never an emitter. Preserve the old eight
  // blocks and all legacy release rows (radius >= 1).
  if(flood::absorbed||flood::soilClock)
   rows[len++]={0,0,0,float(flood::absorbed),float(flood::soilClock)};
  for(int j=0;j<flood::count;j++){
   auto &s=flood::sources[j];rows[len++]={s.x,s.y,s.radius,s.amount,s.perTick};
  }
  // Optional provenance, after every physical row. The water in block 6
  // refers to these by their order.
  if(flood::awake&&flood::originCount){
   for(int i=1;i<=flood::originCount;i++){
    auto &o=flood::origins[i];
    rows[len++]={o.x,o.y,-1,float(o.cause),mn(30,flood::revisionTick-o.last)};
   }
  }
 }
 return len;
}
int flags;
API(loadWater) int read(int k,int len){
 if(k<0||k>8||len<0||len>capacity)return 0;
 if(k==0){
  if(len!=1)return 0;
  auto r=rows[0];flags=r.x;
  if(flags<0||flags>31||r.y<0||r.y>1)return 0;
  whole();waited=0;passage::refresh();
  flood::discard();flood::on=r.y;flood::awake=flags&8;
  flood::lastEdit=revision;flood::escaped=mx(0,r.d);
  // Older files stored separate fractions of the same 30 Hz tick.
  // Use the active channel's phase. Keep all three fields on disk.
  flood::quiet=int(mx(0,mn(30,r.e)));
  remainder=mn(flowDt,mx(0,flags&1?r.a:flags&4?r.b:r.c));
  passage::quiet=int(mx(0,mn(30,r.f)));
  if(flags&2){reach::keep=false;reach::reset();}
  // Bit 16 only reports a full simulation when the file was written.
  // Replaying the journal has just found out again whether it still is.
  return 1;
 }
 if(k==8){
  for(int j=0;j<flood::count;j++){
   auto &s=flood::sources[j];s.origin=flood::trace(s.x,s.y,flood::Release);
  }
  // Legacy rows store pours only. Add the surveyed inventory once
  // after loading, keeping the existing pours and any dry lake rows.
  flood::restoreLakes();
  if(flags&2){reach::rebuild();reach::active=reach::count>0;reach::version++;}
  shelf::wait();
  regional::schedule();schedule();passage::schedule();stored=false;++epoch;++layout;++resets;
  sheets::settle();
  return 1;
 }
 if(k==6&&sheets::packed(len))return flood::on&&sheets::read(len);
 for(int j=0;j<len;j++){
  auto r=rows[j];int x=r.x,y=r.y;
  if(x< -30000000||x>30000000||y< -16000000||y>16000000)return 0;
  if(k==1){
   int i=index(x,y);if(i<0)continue;
   auto &n=cells[i];auto &s=river::state[i];
   if(ab(n.bed-r.e)>.1f)continue;
   // Older builds seeded channels in a crater from the pre-impact
   // survey. Discard only the stale local transient on a changed head.
   if(regions::offset(x,y)<-.1f&&r.f>mx(n.head,n.bed)+.1f&&r.a>mx(n.head,n.bed)+.1f)continue;
   n.level=mx(n.bed,mn(15000,r.a));n.front=sat(r.b);
   s.delay=mn(3600,mx(0,r.c));s.refill=mn(3600,mx(0,r.d));
   tile[i>>6].stamp=epoch+1;
  }else if(k==2){
   if(r.b<0){
    if(r.b< -regions::size||r.b> -1)return 0;
    auto &a=regions::list[int(-1-r.b)];
    if(r.d==2){
     int gauge=index(x,y);
     if(gauge<0||a.kind!=44||a.distance2(x,y)>sq(a.r)||r.a< -15000||r.a>15000||
        r.c<1||r.c>17||r.e<=0||r.e>30000||r.f<0||r.f>=regional::total)return 0;
     a.inlet={gauge,int(r.f),r.a,r.c,r.e};
     regions::resolve(a);regional::resolve();
     continue;
    }
    if(a.x==x&&a.y==y&&a.r==r.c&&a.kind==44&&a.end){
     // v136 used travelled survey cells, and only stored the direct
     // inlet. Reconstruct elapsed time for its previously dry extensions.
     if(!r.d&&a.legacySpeed>0){
      float elapsed=mx(0,r.a/a.legacySpeed);
      for(int k=0;k<regions::size;k++){
       auto &other=regions::list[k];
       if(other.end&&other.component==a.component){
        other.front=mn(other.end,elapsed);other.wetStamp=++regions::waterVersion;
       }
      }
     }else{
      a.rate=mx(1,mn(100,r.e));
      a.front=mx(0,mn(a.end,r.a));a.wetStamp=++regions::waterVersion;
     }
    }
    continue;
   }
   // Which of the cells along a wall is its gauge depends on how the river
   // was searched. Any of them names the pool.
   int i=index(x,y);if(i<0)continue;
   const int own=river::state[i].basin?river::state[i].basin-1:i>>6;
   if(river::meter[own].station<0||(river::meter[own].station>>6)!=own)continue;
   auto &p=shelf::pool[own];if(p.station!=river::meter[own].station)continue;
   p.level=mx(p.datum-60,mn(r.a,p.sill+100));p.clock=mx(0,mn(r.b,1e6f));
  }else if(k==3){
   if(ab(float(x))>7500000||ab(float(y))>4000000)return 0;
   shelf::retain(x,y,r.a);
   shelf::remaining=mx(shelf::remaining,r.a-shelf::height(x,y)+2);
  }else if(k==4){
   bool stream=x==generated;
   x=stream?0:liveReach(x);
   if(!(flags&2)||x<0||x>=reach::reserve+reach::routes||y<0||y>=48||
      (x<reach::reserve&&!district::ready)||r.c<0||r.c>50000000||
      ab(r.a)>30000000||ab(r.b)>16000000||ab(r.d)>1e7f)return 0;
   watershed::Id address=stream?district::at(r.a,r.b).reach:x;
   if(stream&&address<watershed::first)return 0;
   if(!y){
    if(reach::count==reach::maxSources)return 0;
    auto &s=reach::sources[reach::count++];s={};s.first=address;s.x=r.a;s.y=r.b;s.origin=r.c;
   }
   if(!reach::count)return 0;
   auto &s=reach::sources[reach::count-1];
   if(s.events!=y||s.first!=address)return 0;
   s.history[s.events++]={reach::now+r.d,sat(r.e)};
  }else if(k==5){
   if(ab(r.a)>20000||ab(r.b)>20000||r.d<0||r.d>1e6f||r.e<0||r.e>1e6f||r.f<0)return 0;
   passage::gather(x,y,r.a-.01f,r.a+.1f,false,true);
   passage::each(x,y,[&](passage::Layer &a){
    if(ab(a.n.bed-r.a)>.02f)return;
    a.n.level=mn(a.roof-.015f,mx(r.a,r.b));a.n.front=sat(r.c);
    a.extra=r.d;a.remaining=r.e;a.rate=r.f;
    // Old spring-fed lakes saved some of their water as a fixed
    // hydraulic head. Transfer it once when loading a finite cell.
    if(a.basin){
     a.extra+=a.n.level-a.n.bed;
     a.n.level=a.n.bed;
    }
    if(a.extra||r.e)passage::wakeAround(a);
    passage::finite|=r.d>0||r.e>0;
   });
  }else if(k==6){
   if(!flood::on||r.a<0||r.a>1.e6f)return 0;
   int i=flood::id(x,y,true);if(i<0)return 0;
   auto &p=flood::pool[i];p.water=r.a;p.u=r.b;p.v=r.c;
   // Positive e still denotes a deep cell. A negative value records
   // residence time in a shallow film. Old rows have zero spare depth.
   p.age=mn(flood::soakTime,mx(0,r.e>0?r.e-1:-r.e));
   // Older worlds kept the damp of every single metre.
   if(r.f>0)sheets::older(i,r.f);
   flood::checkFilms|=p.water>0;
   if((r.d>0||r.e>0)&&!p.deep){
    if(r.d>0)p.natural=flood::standingDepth(x,y);
    p.deep=true;flood::lakeCells[flood::lakeCount++]=i;flood::regroup=true;
   }
   if(!p.natural&&p.water>0)flood::list(i);
   flood::patches[i>>6].stamp=epoch+1;
  }else if(k==7){
   if(r.a==-1&&flood::awake){
    if(flood::originCount>=flood::maxOrigins||!(r.b>=1&&r.b<=flood::Draw&&r.c>=0&&r.c<=30))return 0;
    flood::origins[++flood::originCount]={x,y,int(r.b),-int(r.c)};
    continue;
   }
   if(r.a==-2&&flood::awake){
    if(!(r.b>=1&&r.b<=flood::originCount&&r.c>=1&&r.c<=8))return 0;
    for(int n=0;n<int(r.c);n++){
     int cell=flood::id(x+n,y);
     if(cell>=0)flood::pool[cell].origin=int(r.b);
    }
    continue;
   }
   if(!r.a&&flood::on&&!j){
    if(!(r.b>=0&&r.b<1e15f&&r.c>=0&&r.c<=900))return 0;
    flood::absorbed=r.b;flood::soilClock=r.c;continue;
   }
   if(!flood::on||flood::count>=12||r.a<1||r.a>9||r.b<0||r.b>3001||r.c<=0||r.c>24)return 0;
   int b=int(r.a);
   for(int j=-b;j<=b;j++)for(int i=-b;i<=b;i++)if(flood::id(x+i,y+j,true)<0)return 0;
   flood::sources[flood::count++]={x,y,r.a,r.b,r.c};
  }
 }
 return 1;
}
}}
