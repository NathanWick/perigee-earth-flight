// Passive F3 inspection. Read the same one-square-metre columns as the
// terrain and cave renderers. Do not create a patch or touch outlet meters.
namespace waterMeter {
enum Kind {Unknown, Ocean, River, Lake, Stored, Spring};
double reading[4];
API(surveyWaterVolume) double* measure(int x,int y,float feet){
 constexpr int radius=5;
 bool below=terrainCeiling(x+.5f,y+.5f,feet+.12f)<9999;
 double volume=0;
 int nearest=100;Kind source=Unknown;bool rim=false;
 for(int j=-radius;j<=radius;j++)for(int i=-radius;i<=radius;i++){
  int d=i*i+j*j;if(d>radius*radius)continue;
  int a=x+i,b=y+j;
  float line=strata::flowstone::level(a,b,feet);
  bool chamber=line>-1e6f;
  if(!chamber&&below)continue;
  float depth=chamber?line-footing(a,b,line+.025f):waterDepth(a,b);
  if(depth<=0)continue;
  volume+=depth;
  if(d+2*mx(ab(i),ab(j))+1>radius*radius)rim=true;
  if(d>=nearest)continue;
  nearest=d;
  if(chamber){
   auto layer=runoff::passage::at(a,b,feet);
   if(layer)source=layer->stream?Spring:layer->extra>0?Stored:Unknown;
   else source=strata::section(a,b,strata::band(feet)).still?Lake:Spring;
  }else{
   if(regions::tide(a,b)||land(a,b)<.046f)source=Ocean;
   else if(runoff::flood::standingDepth(a,b)>0)source=Lake;
   else if(float u,v;runoff::reach::flatAxis(a,b,u,v))source=River;
   else source=runoff::flood::water(a,b)>0?Stored:Unknown;
  }
 }
 reading[0]=volume;reading[1]=source;reading[2]=rim;reading[3]=below;
 return reading;
}
}

// Phone survey. Walk the wet component without discovering a pool,
// allocating solver tiles, changing the actor's gauge, or waking physics.
// The first eight floats are source, count, m³, flags, inbound and
// outbound m³/s, hydrostatic cell count and active frontier cell count.
// The tail holds xyz triples at the free surface, in chart metres.
namespace waterBody {
using namespace runoff;
enum Source {Unknown,Finite,Sea,River,Unresolved,Regional};
enum Flags {Partial=1,Measured=2,Natural=4};
constexpr int limit=flood::capacity*64;
float data[8+3*limit];
int slots[2*limit];
// Direction of the strongest crossing on each side of a natural basin.
float boundary[4];
API(waterBoundary) float* boundaryFlow(){return boundary;}
int count;
int &address(int x,int y){
 U slot=seed(x,y)&(2*limit-1);
 while(slots[slot]){
  auto q=data+8+3*(slots[slot]-1);
  if(q[0]==x&&q[1]==y)break;
  slot=(slot+1)&(2*limit-1);
 }
 return slots[slot];
}
void push(float x,float y,float z){
 auto q=data+8+3*count++;
 q[0]=x;q[1]=y;q[2]=z;
}
void body(int x,int y,bool natural){
 double volume=0;
 int flags=natural?Natural|Measured:0;
 auto add=[&](int i,int j){
  int &seen=address(i,j);
  if(seen)return;
  int k=flood::id(i,j);
  auto *p=k<0?nullptr:&flood::pool[k];
  bool surveyed=p&&p->natural;
  if(!natural&&(!p||surveyed||p->water<=0))return;
  if(natural&&!surveyed&&!flood::standingDepth(i,j))return;
  float depth=p&&(surveyed||!natural)?p->water:waterDepth(i,j);
  if(depth<=0)return;
  if(count>=limit){flags|=Partial;return;}
  seen=count+1;
  push(i,j,freeSurface(i,j));
  volume+=depth;
  if(!p)return;
  if(p->group)++data[6];
  if(flood::awake&&p->listed)++data[7];
  const auto &e=flood::exchanges[k];
  if(natural&&flood::awake&&e.tick==flood::revisionTick){
   data[4]+=e.in*30;data[5]+=e.out*30;
   if(e.in>boundary[0]){boundary[0]=e.in;boundary[1]=e.inlet;}
   if(e.out>boundary[2]){boundary[2]=e.out;boundary[3]=e.outlet;}
  }
 };
 add(x,y);
 for(int a=0;a<count;a++){
  auto q=data+8+3*a;
  for(int j=0;j<4;j++)add(int(q[0])+dx[j],int(q[1])+dy[j]);
 }
 data[0]=Finite;data[1]=count;data[2]=volume;data[3]=flags;
}
// Follow the local upstream tangent only while consecutive samples are
// wet. Sea paths head towards deeper water. A dry sill stops either path.
void path(float x,float y,int source){
 push(x,y,freeSurface(x,y));
 for(int n=0;n<240;n++){
  float u=0,v=0;
  if(source==River){
   if(!reach::flatAxis(x,y,u,v))break;
   // Trace the actual supply on a reversed slope, even while the
   // regional pool is filling. A trapped low spot can have two inlets.
   if(regions::near(x,y)&&freeSurface(x-u,y-v)<data[8+3*(count-1)+2]-.001f){
    if(freeSurface(x+u,y+v)<data[8+3*(count-1)+2]-.001f)break;
   }else{u=-u;v=-v;}
  }else{
   float depth=waterDepth(x,y);
   for(int j=0;j<4;j++){
    float d=waterDepth(x+dx[j],y+dy[j]);
    if(d>depth){depth=d;u=dx[j];v=dy[j];}
   }
  }
  if(u*u+v*v<.1f||waterDepth(x+u,y+v)<.001f)break;
  if(count>=2&&sq(x+u-data[8+3*(count-2)])+sq(y+v-data[9+3*(count-2)])<.25f)break;
  x+=u;y+=v;push(x,y,freeSurface(x,y));
 }
 data[0]=source;data[1]=count;
}
API(waterSurvey) float* inspectBody(int x,int y){
 static U prior,step;
 if(data[0]==Finite&&prior==revision&&step==epoch&&address(x,y))return data;
 if(data[0]==Finite)memset(slots,0,sizeof slots);
 memset(boundary,0,sizeof boundary);memset(data,0,8*sizeof(float));count=0;
 if(planet::id||ab(float(x))>30000000||ab(float(y))>11000000||waterDepth(x,y)<=0)return data;
 prior=revision;step=epoch;
 float east,north;
 if(regions::tide(x,y)||land(x,y)<.046f)path(x,y,Sea);
 else if(flood::standingDepth(x,y)>0)body(x,y,true);
 else if(reach::flatAxis(x,y,east,north))path(x,y,River);
 else if(flood::water(x,y)>0)body(x,y,false);
 else if(regions::near(x,y)&&regional::surface(x,y)>dry){
  auto hits=regions::at(x,y);
  for(int h=0;h<hits.n;h++){
   const int i=hits[h];
   auto &s=regions::list[i];
   if(!s.end||s.distance2(x,y)>=sq(s.r)||s.connected(x,y)<0||regional::sealed(s))continue;
   // Walk the same decreasing arrival times as the regional wave.
   // Only trace the wet part of this component, never bridge a dry sill.
   int k=s.connected(x,y);
   push(x,y,freeSurface(x,y));
   for(int hop=0;hop<regions::side*2;hop++){
    int next=k;
    for(int b=-1;b<=1;b++)for(int a=-1;a<=1;a++){
     int u=k%regions::side+a,v=k/regions::side+b;
     if(U(u)>=regions::side||U(v)>=regions::side)continue;
     int j=u+v*regions::side;
     if(s.route[j]>0&&s.route[j]<s.route[next])next=j;
    }
    if(next==k)break;
    k=next;
    float pitch=s.r/float(regions::half);
    float a=s.x+(k%regions::side-regions::half)*pitch,b=s.y+(k/regions::side-regions::half)*pitch;
    if(regional::surface(a,b)<=terrainZ(a,b))break;
    push(a,b,freeSurface(a,b));
   }
   data[0]=Regional;data[1]=count;break;
  }
 }else if(district::channel(x,y)<0)data[0]=Unresolved;
 return data;
}
}

// Read only allocated cells and moving region IDs, once per phone refresh.
// 0–2 active surface, passage and regional counts, 3–6 gross lateral,
// exported, upward and downward m³/s, 7 finite storage, 8–19 boundaries,
// 20 pool saturation, 21 lifetime exports across the current flood ledger.
namespace runoff { namespace scope {
API(waterActivity) double* activity(int east,int north,int i,int j,int cave){
 memset(report,0,sizeof report);
 if(ready&&version==revision&&nearby(east,north)){
  for(int k=3;k<7;k++)report[k]=sample[k];
  if(x==i&&y==j&&below==bool(cave))
   for(int k=8;k<20;k++)report[k]=sample[k];
 }
 ready=false;armed=true;version=revision;cx=east;cy=north;x=i;y=j;below=cave;
 for(int n=0;n<movingCount;n++){
  int k=moving[n];
  if(nearby(river::px(k),river::py(k)))++report[0];
 }
 for(int n=0;n<flood::used;n++){
  auto &a=flood::patches[n];
  if(sq(8.f*a.x-cx)+sq(8.f*a.y-cy)>sq(radius+12))continue;
  for(int k=0;k<64;k++){
   auto &p=flood::pool[64*n+k];
   if(!nearby(8*a.x+(k&7),8*a.y+(k>>3)))continue;
   report[7]+=p.water;
   if(flood::awake&&p.listed)++report[0];
  }
 }
 for(int n=0;n<passage::size;n++){
  auto &a=passage::layer[n];
  if(!nearby(a.x,a.y))continue;
  report[7]+=a.extra;
  if(a.listed&&passage::work())++report[1];
 }
 for(int n=0;n<passage::inFlight;n++){
  auto &a=passage::layer[passage::movingCells[n]];
  if(!a.listed&&nearby(a.x,a.y))++report[1];
 }
 for(int n=0;n<regions::active;n++){
  auto &s=regions::list[regions::moving[n]];
  if(s.distance2(cx,cy)<=sq(radius+s.r))++report[2];
 }
 report[20]=limited||flood::limited||reach::clipped;
 report[21]=flood::escaped;
 return report;
}
API(stopWaterActivity) void stop(){armed=ready=false;}
}}
