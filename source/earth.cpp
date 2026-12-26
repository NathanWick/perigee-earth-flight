// Earth surface renderer. Coordinates are east, north, up, in metres.
// The same triangles feed a WebGL depth buffer and a CPU scan converter.
#ifndef API
#define API(name) extern "C" __attribute__((export_name(#name)))
#endif
typedef unsigned int U;
typedef unsigned char B;
extern "C" void* memset(void* dest,int c,unsigned long n){return __builtin_memset(dest,c,n);}
extern "C" void* memcpy(void* dest,const void* src,unsigned long n){return __builtin_memcpy(dest,src,n);}
constexpr float PI=3.14159265f,TAU=PI*2;
float ab(float v){return __builtin_fabsf(v);}
float sq(float v){return v*v;}
float root(float v){return __builtin_sqrtf(v);}
float fl(float v){return __builtin_floorf(v);}
float mn(float a,float b){return a<b?a:b;}
float mx(float a,float b){return a>b?a:b;}
float sat(float v){return mn(1,mx(0,v));}
float sm(float a,float b,float x){float t=sat((x-a)/(b-a));return t*t*(3-2*t);}
float mix(float a,float b,float w){return a+(b-a)*w;}
float sin1(float v){
 v-=TAU*fl(.5f+v/TAU);
 float a=v*(1.27323954f-.405284735f*ab(v));return a*(.775f+.225f*ab(a));
}
float cos1(float v){return sin1(v+PI*.5f);}
constexpr U hash(U n){n^=n>>16;n*=0x7feb352d;n^=n>>15;n*=0x846ca68b;return n^(n>>16);}
U seed(int i,int j){return hash(U(i)*0x63641363u+U(j)*0x9e3779b1u);}
float rand1(U n){return (hash(n)>>8)*(1.f/16777216);}
float noise(float x,float y){
 int i=fl(x),j=fl(y);float u=sm(0,1,x-i),v=sm(0,1,y-j);
 return mix(mix(seed(i,j),seed(i+1,j),u),mix(seed(i,j+1),seed(i+1,j+1),u),v)*(1.f/4294967296.f);
}
// Rock detail must stay fixed when the camera crosses its 1024 m
// origin. Wrap lattice indices, never the interpolated noise value.
template<int X,int Y>
float rockNoise(float x,float y){
 int i=fl(x),j=fl(y);float u=sm(0,1,x-i),v=sm(0,1,y-j);
 auto at=[](int a,int b){return seed((a%X+X)%X,(b%Y+Y)%Y);};
 return mix(mix(at(i,j),at(i+1,j),u),mix(at(i,j+1),at(i+1,j+1),u),v)*(1.f/4294967296.f);
}
struct V{
 float x,y,z;
 V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
 V operator*(float s)const{return {x*s,y*s,z*s};}
 V operator*(V b)const{return {x*b.x,y*b.y,z*b.z};}
};
float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
V norm(V a){return a*(1/root(mx(.000000001f,dot(a,a))));}
V mix(V a,V b,float t){return a+(b-a)*t;}
constexpr V rgb(U c){return {float(c>>16&255),float(c>>8&255),float(c&255)};}
U pack(V a){return 0xff000000|U(mx(0,mn(a.x,255)))|(U(mx(0,mn(a.y,255)))<<8)|(U(mx(0,mn(a.z,255)))<<16);}
// One active chart per surface. Select its immutable rock and palette
// before replaying the same edits used by all the ground tools.
namespace planet {
 U id;int kind;V tint;
 API(surfaceWorld) void select(U body,int type,float r,float g,float b){
  id=body;kind=type;tint={r,g,b};
 }
 float ground(float,float);
 float swell(float,float);
 bool pitted();
 bool barren(){return id&&kind!=11;}
 // The Moon and Mercury. Nothing hangs between the eye and the ground.
 bool airless(){return id&&(kind==1||kind==3);}
}
constexpr int DIM=2048,mask=DIM-1;
float relief[DIM*DIM];
U stone[DIM*DIM];
API(rock) U* rock(){return stone;}
float raw(int i,int j){return relief[((j&mask)<<11)+(i&mask)];}
#include "blank.h"
#include "planet-recipe.h"
#include "relief.h"
#include "craters.h"
#include "landform.h"
float cone(float x,float y,float a,float b,float peak,float width){
 return peak*mx(0,1-root(sq(x-a)+sq(y-b))/width);
}
API(reliefData) float* reliefData(){return relief;}
void ageGrove();
API(prepareRows) void prepareRows(int first,int last){
 if(!first)ageGrove();
 // The source survey wraps. The assembled world uses geology::field.
 for(int j=first;j<last;j++)for(int i=0;i<DIM;i++){
  float x=(i-1024)*4,y=(j-1024)*4;
  float a=cos1(x*TAU/8192),b=cos1(y*TAU/8192);
  float rim=sm(2900,4060,mx(ab(x),ab(y)));
  if(landform::on){
   relief[((j+1024)&mask)*DIM+((i+1024)&mask)]=mix(landform::ranges(x,y),215+72*a*b+90*(a+b+1),rim);
   continue;
  }
  float patch=0,amp=1,t=1,u=x*.00165f+23,v=y*.00165f+82;
  for(int k=0;k<8;k++){
   float r=1-ab(noise(u,v)*2-1);
   patch+=r*r*amp*(.32f+.68f*t);t=sat(1.7f*r*r);
   float z=u*1.72f-v*1.12f;v=u*1.12f+v*1.72f;u=z;
   amp*=.5f;
  }
  float mass=mx(cone(x,y,0,1550,686,1180),cone(x,y,610,1760,645,1040));
  mass=mx(mass,cone(x,y,-1180,1690,720,1480));
  mass=mx(mass,cone(x,y,1520,1100,590,1130));
  mass=mx(mass,cone(x,y,-840,2410,920,1680));
  mass=mx(mass,cone(x,y,1160,-1570,510,1540));
  mass=mx(mass,cone(x,y,-1350,-1050,650,1490));
  float d=root(x*x+y*y),bed=sm(32,280,d)*(7*noise(x*.009f+7,y*.009f)+3*noise(x*.021f,y*.021f));
  float rolling=sm(150,1500,d)*(58+205*patch+85*(1-a*b));
  float height=mx(rolling*.47f*sm(190,1740,d),mass*(.75f+.20f*patch)+sm(0,360,mass)*52*patch);
  height*=sm(260,1570,d)*.76f+.11f;
  height+=sm(230,1000,d)*(.11f*mass+22.f*patch);
  height+=110*sm(260,0,root(x*x+sq(y-1550)));
  height+=sm(500,1320,d)*(patch-.52f)*84*sm(3200,2400,d);
  height+=bed+sm(300,1300,d)*6*noise(x*.036f,y*.036f);
  float summit=root(x*x+sq(y-1550));
  height=mix(652-.002f*sq(summit),height,sm(17,83,summit));
  // Soft limit the high frequency contribution, not the low-frequency
  // peak shape. Preserve the survey summit and the village's level pad.
  if(height>310&&summit>100){
   float band=mx(0,ab(patch-.6f)-.37f);
   height-=sm(310,530,height)*mn(17,band*42)*sm(100,240,summit);
  }
  relief[((j+1024)&mask)*DIM+((i+1024)&mask)]=mix(height,215+72*a*b+90*(a+b+1),rim);
 }
}
API(prepare) void prepare(){prepareRows(0,DIM);}
API(bakeRows) void bakeRows(int first,int last){
 for(int j=first;j<last;j++)for(int i=0;i<DIM;i++){
  float z=raw(i,j),a=(raw(i+1,j)-raw(i-1,j))*.125f,b=(raw(i,j+1)-raw(i,j-1))*.125f;
  V n=norm({-a,-b,1});float k=sat(dot(n,V{-.62f,-.55f,.56f}));
  float shade=1;
  for(int d=3;d<160;d+=1+d/3)
   shade=mn(shade,sm(-22,11,z+3.61f*d-raw(i-d,j-d)));
  float g=rand1(seed(i,j));
  float snow=sm(320,423,z+65*noise(i*.0625f,j*.0625f)+74*g-(1-n.z)*277);
  V col=mix(rgb(0x383e54),rgb(0x9f927a),k)*(.77f+.42f*g);
  col=mix(col,mix(rgb(0x83a6d1),rgb(0xfffbec),k*1.22f),snow);
  col=mix(col*V{.59f,.73f,.86f},col*(1.11f+.13f*k),shade);
  stone[j*DIM+i]=pack(col);
 }
}
API(bake) void bake(){bakeRows(0,DIM);}
// Shared geographic masks supply a continuous coastline for the flight map.
B shore[3584*1024];bool coastReady;
API(coast) B* coast(){return shore;}
// The top 448 rows index 16x16 high-resolution tiles in the remaining
// rows. A one-texel gutter keeps interpolation continuous across tile edges.
B islands[768*1024];
API(islands) B* islandData(){return islands;}
float islet(float u,float v,bool basin){
 float x=u*6144,y=v*(basin?4096:3072);
 int i=mn(383,fl(x/16)),j=mn(basin?255:191,fl(y/16));
 B *at=islands+(j+(basin?192:0))*768+2*i;
 int idx=at[0]+256*at[1]-1;
 if(idx<0)return 0;
 x+=.5f-i*16;y+=.5f-j*16;
 int a=fl(x),b=fl(y);
 B *p=islands+(448+18*(idx/42)+b)*768+18*(idx%42)+a;
 return mix(mix(p[0],p[1],x-a),mix(p[768],p[769],x-a),y-b);
}
API(enableCoast) void enableCoast(){coastReady=true;}
// A cubic B-spline reconstruction near mixed pixels rounds raster
// corners. Keep the source classification of isolated land and water.
float cubic(float a,float b,float c,float d,float f){
 float s=1-f;
 return (a*s*s*s+b*(4-6*f*f+3*f*f*f)+c*(4-6*s*s+3*s*s*s)+d*f*f*f)/6;
}
#include "atoll.h"
#include "quarter.h"
#include "clearing.h"
float land(float x,float y){
 if(planet::id||!coastReady)return 1;
 if(blank::bare())return blank::soil(x,y);
 if(atoll::near(x,y))return atoll::soil(x,y);
 if(quarter::near(x,y))return quarter::soil(x,y);
 float u=.189593889f+recipe::across(x);
 float v=.314944444f-recipe::along(y);
 u-=fl(u);v=sat(v);
 float a=4*(u-148.f/360),b=3*(v-.1f);
 bool local=a>.001f&&a<.999f&&b>.001f&&b<.999f;
 int width=local?1536:2048;
 float i=(local?a:u)*width-.5f,j=mn(1022.999f,mx(0,(local?b:v)*1024-.5f));
 int lo=fl(i),row=fl(j),hi=lo+1;
 float p=i-lo,q=j-row;
 if(lo<0)lo=width-1;if(hi==width)hi=0;
 B* src=shore+(local?2097152:0)+row*width;
 float value=mix(mix(src[lo],src[hi],p),mix(src[lo+width],src[hi+width],p),q);
 if(value>0&&value<255){
  int l=lo?lo-1:width-1,r=hi==width-1?0:hi+1;
  auto line=[&](int offset){
   B *row=src+offset*width;
   return cubic(row[l],row[lo],row[hi],row[r],p);
  };
  float filtered=cubic(line(row?-1:0),line(0),line(1),line(row<1022?2:1),q);
  value=mix(value,filtered,sm(0,58,value)*sm(255,197,value));
 }
 if(value<181)value=mx(value,islet(local?a:u,local?b:v,local));
 if(value<=65||value>=196)return value>=196?1:0;
 // Bends in the tidal edge are anchored in longitude and latitude.
 // Integer longitudinal frequencies make the dateline continuous.
 float bend=6*sin1(TAU*(733*u-361*v))+1.5f*sin1(TAU*(1591*u+1793*v));
 return sm(80,181,value+bend);
}
API(soilAt) float soilAt(float x,float y){return land(x,y);}
// Temporary offsets while the simulation is paused in Earth Studio.
// Same order as the terrainTune uniform. Zero is the gameplay recipe.
float reliefBias=0,widthBias=0,frostBias=0,valleyBias=0;
#include "ocean.h"
#include "district.h"
#include "impact-area.h"
#include "kinds.h"
#include "matter.h"
#include "plots.h"
#include "frames.h"
#include "framework.h"
#include "motorcar.h"
#include "metro.h"
#include "fleet.h"
#include "commons.h"
#include "biomes.h"
#include "peaks.h"
// The frame around Gilbert stays at the saved village datum. Beyond the
// district, broad relief comes from Earth, with the existing 4 m detail.
// Uplift only at hill and range scales. A smooth, broad crown avoids
// amplifying metre-scale survey roughness into needles. Shared with scene.js.
float uplandsAt(float x,float y,float h){
 float hill=sm(45,540,h),alpine=sm(480,2500,h);
 if(!hill)return 0;
 float a=noise(x/2816,y/2816),b=noise((.8f*x-.6f*y)/960,(.6f*x+.8f*y)/960);
 float crown=sm(.17f,.88f,.72f*a+.28f*b);
 return geology::extent(x,y)*hill*((54+329*alpine)*crown+(22+45*alpine)*b);
}
float earthSurface(float x,float y,float surface){
 float w=district::earthWeight(x,y);
 if(w<=0)return surface;
 auto a=district::weatherAt(x,y,false);
 const float land=recipe::lift*.165f*a.elevation+recipe::detail*uplandsAt(x,y,a.elevation)+surface*(recipe::detail*(.14f+.65f*sm(50,1550,a.elevation)));
 const float z=mix(surface,land,w);
 return blank::kind?z:mountains(x,y,z);
}
float bareRock(float x,float y,bool originalSurvey,district::Layer w){
 if(blank::bare())return blank::ground(x,y);
 float rough=sm(19,95,x*x+y*y);
 float soil=land(x,y);
 float surface=(originalSurvey?geology::atlas(x,y):sample(x,y))+rough*(noise(x*.27f,y*.27f)-.5f)*.18f;
 surface*=sm(72,130,mx(ab(x),ab(y)));
 surface=landform::on?reserveGround(x,y,surface):wildGround(habitat(x,y),surface);
 float city=district::weight(x,y);
 if(city>0)surface=mix(surface,district::height(x,y),city);
 surface=earthSurface(x,y,surface)*(1+reliefBias);
 if(district::ready&&soil>0){
  w.span*=1+valleyBias;
  // The city chart has its own survey of these rivers. The coarse one of
  // the globe disagrees about their level and must not shape the land.
  if(landform::on)w.span=mix(w.span,mn(w.span,130),city);
  if(w.water<w.span){
   float d=mx(0,w.water),u=d/w.span;
   float bank=sm(0,14,d)*1.6f+mn(d*.035f,21);
   // Ease into a floodplain, letting a tall wall recede farther.
   // Keep this in sync with valleyFloor in chart.js.
   float rise=surface-w.level-bank;
   float shoulder=mix(.39f,.98f,sm(24,360,rise));
   surface=w.level+bank+rise*(rise>0?sm(0,shoulder,u):landform::on?sm(.01f,.9f,u):sm(.68f,1,u));
  }
 }
 // The waterline must be shared by every grid. Short swells live only
 // in the animated water mesh. Sampling them on the parent grids used
 // to turn their crests into broad parallel bands.
 return soil==1?surface:surface*soil;
}
#include "drawn-rivers.h"
#include "watersheds.h"
#include "stream-chart.h"
float countryRock(float x,float y,bool originalSurvey=false){
 if(planet::id)return planet::ground(x,y);
 if(blank::bare())return blank::ground(x,y);
 auto w=district::survey(x,y);
 float z=bareRock(x,y,originalSurvey,w);
 if(originalSurvey||!watershed::eligible(x,y))return z;
 if(landform::on){
  if(w.water<=0)return z;
  return watershed::carve(x,y,z);
 }
 watershed::overlay(x,y,w);
 if(w.reach<watershed::first)return z;
 float d=mx(0,w.water);
 // Shape the banks on the existing relief without moving an old channel.
 float bank=1.22f*sm(0,10,d)+.022f*d;
 return mix(w.level+bank,z,sm(0,w.span,d));
}
#include "raceway.h"
#include "hollows.h"
bool watershed::portal(float x,float y){
 // Keep both underground drainage and the approach to each cave intact.
 auto s=hollows::site(x,y);
 return ab(s.x)<520&&s.y>-460&&s.y<hollows::length+460;
}
U revision=1;
#include "highways.h"
// Which recipe shaped the land. Set once, before prepareRows and before any
// edit is replayed. See landform.h.
API(worldLand) int worldLand(int value){
 if(value>=0&&landform::on!=bool(value)){
  landform::on=value!=0;
  watershed::forget();highways::forget();
  ++revision;
 }
 return landform::on;
}
// Which empty land lies there in place of the Earth, or none. See blank.h.
API(blankLand) int blankLand(int value){
 if(value>=0&&value<=blank::Built&&blank::kind!=value){
  blank::kind=value;
  watershed::forget();highways::forget();
  ++revision;
 }
 return blank::kind;
}
// The settings of a built world, right after blankLand(6). See planet-recipe.h.
API(worldRecipe) void worldRecipe(float radius,float lift,float warmth,int kind,float amount,int everywhere){
 recipe::radius=radius;recipe::scale=radius/6371000.;recipe::degrees=.000008993216f/float(recipe::scale);
 recipe::lift=lift;recipe::detail=mn(lift,.6f+.4f*lift);
 recipe::warmth=warmth;recipe::kind=kind;recipe::amount=amount;recipe::everywhere=everywhere!=0;
 watershed::forget();highways::forget();
 ++revision;
}
API(raceLane) int raceLane(float x,float y){return raceway::lane(x,y);}
API(racewayEnabled) int racewayEnabled(int value){
 if(value>=0&&raceway::enabled!=bool(value)){
  raceway::enabled=value!=0;
  ++revision;
 }
 return raceway::enabled;
}
// Keep the global journal revision for scene and save consumers,
// but let unchanged survey samples survive local edits. Aliasing can only
// expire an extra patch. Other mutations, including replay, expire all.
namespace bedCache {
U last,baseline,patch[512][512];
// Tag consecutive cosmetic soil edits. A grade, excavation, construction
// or world reset always ends this range, even if the next edit is hoeing.
U hoeBegin,hoeEnd;
void till(int x,int y);
bool onlyTilled(U stamp){return revision==hoeEnd&&stamp>=hoeBegin&&stamp<=revision;}
// A stroke can change four air columns, a soil disc or a chamber.
// Include the interpolation and slope stencil. Any other world edit
// still invalidates every dependent cache, even during journal replay.
// A tint changes only the colour of the ground, as snow and ash do.
struct Stroke {int x,y,r;bool soil,tint;};
Stroke recent[32];
template<class F>bool allLocal(U stamp,F accept){
 if(stamp==revision)return true;
 if(last!=revision||stamp<baseline||revision-stamp>32)return false;
 for(U i=stamp;i!=revision;i++)if(!accept(recent[(i+1)&31]))return false;
 return true;
}
void brush(int x,int y,int radius,bool soil=false,bool tint=false){
 recent[revision&31]={x,y,radius,soil,tint};
 if(last!=revision-1)baseline=revision-1;
 last=revision;
 // The pages repeat every 512, so a wider change covers all of them once.
 const int j0=(y-radius)>>2,j1=mn((y+radius)>>2,j0+511),i0=(x-radius)>>2,i1=mn((x+radius)>>2,i0+511);
 for(int j=j0;j<=j1;j++)for(int i=i0;i<=i1;i++)patch[i&511][j&511]=revision;
}
// The latest change turned out to reach further than its brush.
void widen(int x,int y,int radius){--revision;last=revision;const U first=baseline;++revision;brush(x,y,radius,true);baseline=first;}
void till(int x,int y){
 if(hoeEnd!=revision-1)hoeBegin=revision-1;
 hoeEnd=revision;
 brush(x,y,3,true);
}
U since(U local){return last!=revision?revision:(baseline>local?baseline:local);}
U at(float x,float y){return since(patch[(int(fl(x))>>2)&511][(int(fl(y))>>2)&511]);}
// A round shovel stroke doesn't reach every corner of its dirty pages.
// The 3 m apron covers the bilinear bed, slope probes and metre cells.
// Check history only on a cache miss. A missing record means refresh.
bool dirty(float x,float y,U prior,U now){
 if(prior==now)return false;
 return !prior||!allLocal(prior,[&](Stroke a){
  float u=x-a.x,v=y-a.y;
  return a.soil?u*u+v*v>sq(a.r):mx(ab(u),ab(v))>a.r;
 });
}
}
#include "ponds.h"
// Repeated cuts, gradient taps, preview and water survey the same
// original rock. Cache only that immutable datum, never the soil delta,
// air intervals, channel state or visual height. Compare the actual
// fractional coordinates so neither side of a bank borrows the other.
float surveyTerrain(float x,float y){
 auto survey=[&](){if(planet::id)return planet::ground(x,y);if(blank::bare())return blank::ground(x,y);float rock=countryRock(x,y);if(highways::size)rock=highways::grade(x,y,rock);if(atoll::near(x,y))return atoll::height(x,y);if(quarter::near(x,y))return quarter::height(x,y,rock);return ponds::grade(x,y,commons::grade(x,y,hollows::surface(x,y,raceway::height(x,y,rock),hollows::site(x,y))));};
 if(watershed::regional||!district::ready)return survey();
 struct Bed {float x,y,z;U key;};
 static Bed beds[32768][2];
 U id=seed(__builtin_bit_cast(int,x),__builtin_bit_cast(int,y))&32767;
 auto &v=beds[id][0];
 // A new world has had no edit yet, and some changes keep no record of
 // where they happened. Those answers hold until the revision moves on.
 // A public ground can be laid in a running world (wayside.h).
 U key=(bedCache::last==revision?bedCache::baseline:revision)*16+8*ponds::coarse+4*metro::ready+2*commons::ready+watershed::enabled^(U(commons::nSites)<<26)^quarter::stamp*0x9e3779b1u;
 if(v.key!=key||v.x!=x||v.y!=y){
  auto &alt=beds[id][1];
  if(alt.key==key&&alt.x==x&&alt.y==y)return alt.z;
  alt=v;v={x,y,survey(),key};
 }
 return v.z;
}
float baseTerrain(float x,float y){
 float rock=surveyTerrain(x,y);
 return drawn::count?drawn::shape(x,y,rock):rock;
}
API(tuneEarth) void tuneEarth(float relief,float width,float frost,float valley){
 if(reliefBias==relief&&widthBias==width&&frostBias==frost&&valleyBias==valley)return;
 reliefBias=relief;widthBias=width;frostBias=frost;valleyBias=valley;
 ++revision;
}
#include "sculpt.h"
#include "street-age.h"
#include "pressure-yard.h"
#include "blocks.h"
// The survey and flight floor keep reporting the waterline. Derive a
// separate bathymetric profile from the very same shoreline and channels.
float bankMeter(float x,float y,float soil){
 if(planet::id)return 9999;
 // Keep the river open across the sand band until it joins the sea.
 return soil<.12f?mn((soil-.046f)*2200,district::channel(x,y)):shoreDistance(x,y);
}
float basinDepth(float x,float y,float edge,bool sea){
 if(edge>=0)return 0;
 if(quarter::salty&&quarter::near(x,y))return quarter::depth(x,y,0);
 if(!sea)if(auto p=ponds::at(x,y))if(p->n&&ponds::edge(*p,x,y)<0)return ponds::depth(*p,x,y,edge);
 auto b=habitat(x,y);
 bool broad=sea||b.kind==9;
 float floor=broad?11.7f:3.35f;
 float depth=mn(-edge*(broad?.245f:.42f),floor*(.78f+.34f*noise(.041f*x,.041f*y))+.41f*noise(.27f*x,.27f*y));
 // Keep the old submerged relief (and its spill saddles) when taking
 // centimetre ripples out of the river head. Taper to zero at the bank.
 if(!sea&&b.river()&&edge< -1)
  depth-=reserveWater::ripple(b.x,b.y)*reserveWater::submerged(stream(b));
 return depth;
}
API(waterDepth) float waterDepth(float x,float y);
API(terrainLevel) float freeSurface(float x,float y);
#include "orifice.h"
namespace ground{float drink(double,double);float damp(double,double);} // ground.h
namespace hollows{void boulder(V,V,V,U,int);} // underground.h
#include "slices.h"
#include "drainage.h"
#include "impact-snow.h"
API(waterDepth) float waterDepth(float x,float y){
 auto f=runoff::sample(x,y);
 if(f.depth>=0)return f.depth;
 float soil=land(x,y);
 if(modified(fl(x),fl(y))||fleet::aboard(x,y))return 0;
 // A wave from the test runs up the beach and lifts the lagoon.
 const float edge=bankMeter(x,y,soil),bed=basinDepth(x,y,edge,soil<.12f),rise=fleet::seaRise(x,y);
 if(rise==0)return bed;
 if(edge>=0)return rise>0?mx(0,rise-terrainZ(x,y)):0;
 return mx(.02f,bed+rise);
}
// A fill covers the old bed here, no water runs near and no live river
// cells follow this ground. A scoop then has nothing to let in or out.
bool runoff::sealed(int x,int y){
 if(sculpt::dry(x,y)||!sculpt::filled(x,y))return false;
 if(tiles&&index(x,y)>=0)return false;
 for(int j=-6;j<=6;j+=3)for(int i=-6;i<=6;i+=3)if(waterDepth(x+i,y+j)>.001f)return false;
 return true;
}
// Mud, sticks or stones laid by hand or paw: raises one metre point of the
// ground or of a river bed until it stands at `top` centimetres, and never
// digs. It isn't kept in a save by itself; whoever lays it again does that.
API(pile) int pile(int x,int y,int top){
 if(modified(x,y)||modified(x-1,y)||modified(x,y-1)||modified(x-1,y-1))return 0;
 const float up=top*.01f-runoff::regional::bed(x,y);
 if(up<.005f||up>8)return 0;
 return sculpt::raise(x,y,up)&&(++revision,bedCache::brush(x,y,3,true),stored=false,runoff::changed(x,y,1),1);
}
// Displace existing water with a radial momentum impulse. A dry point
// cannot create a wave. Peak velocity scales with local wave celerity.
// `far` is how many metres it may run, for one that is fed. The columns get
// wider with it. On the open sea a push alone leaves a ripple nobody sees, so one
// that `heaves` lifts the sea floor there: the water wells up as it does on dry
// land and runs out as a ring. Answers 2 if it joined a wave already on its way.
API(startSurge) int startSurge(int x,int y,int strength,int rate,int far,int heaves){
 using namespace runoff::surge;
 if(strength<1||strength>5||rate<1||rate>4)return 0;
 follow();
 const bool open=heaves&&land(x,y)<.12f,wells=open||waterDepth(x,y)<.3f;
 const float wide=mx(2+strength,mn(900,far)/float(half));
 Wave *into=nullptr;
 for(auto &w:waves)if(!into&&w.on&&w.sprung<springs&&rate==w.scale&&wide<=w.spacing+.01f&&mx(ab(x-w.cx),ab(y-w.cy))<w.spacing*(half-w.mound))into=&w;
 const bool joins=into;
 if(!joins){
  for(auto &w:waves)if(!w.on){into=&w;break;}
  // Every grid is taken: the calmest water makes room.
  if(!into){into=waves;for(auto &w:waves)if(w.high<into->high)into=&w;into->stop();}
  auto &w=*into;
  w.cx=x;w.cy=y;w.scale=rate;w.spacing=wide;w.age=w.remaining=w.hold=w.rest=w.high=0;w.sprung=0;
  // The front keeps its size on wider columns.
  w.mound=mx(3,11*(2+strength)/wide);
  w.drag=(open?.05f:.21f)*sq((2+strength)/wide);
 }
 auto &w=*into;
 const float a=(x-w.cx)/w.spacing+half,b=(y-w.cy)/w.spacing+half;
 w.spring[w.sprung++]={a,b,w.age,wells?(open?1.5f:1.f)*(2.6f+1.5f*strength)/welling:0,0,2.6f+1.5f*strength};
 w.rest=mx(w.rest,w.age);
 const float core=6*(2+strength)/w.spacing,inner=core/6;
 // Other waves are no part of the level of rest.
 still=true;
 for(int j=0;j<n;j++){
  const float dx=j%side-a,dy=j/side-b;
  auto &c=w.grid[j];
  if(!joins){
   const float u=w.cx+(j%side-half)*w.spacing,v=w.cy+(j/side-half)*w.spacing;
   c={freeSurface(u,v),waterDepth(u,v),0,0,0,0};
  }
  const float d=root(sq(dx)+sq(dy)),k=wells||d>=core?0:sm(core,inner,d)*(1.1f+.42f*strength)*root(mn(c.depth,20))*mn(c.depth,18)/mx(d,inner);
  c.u+=k*(dx+.5f);c.v+=k*(dy+.5f);
 }
 still=false;
 if(!joins){w.on=true;++active;}
 latest=into;last=revision;world=planet::id;w.stamp=++runoff::epoch;++runoff::layout;
 return joins?2:1;
}
// More water keeps coming behind the wave that has just begun, for so long.
API(feedSurge) int feedSurge(int seconds){
 using namespace runoff::surge;
 if(!latest||!latest->on||!latest->sprung||seconds<1||seconds>600)return 0;
 auto &w=*latest;
 auto &q=w.spring[w.sprung-1];
 if(w.age>q.born)return 0;
 q.hold=w.age+seconds;w.hold=mx(w.hold,q.hold);w.rest=mx(w.rest,w.hold);
 return 1;
}
// The heat of an explosion on the water around it. Everything within `full`
// metres boils down to `deep` metres, and none beyond `none`. Returns the m³ that
// left as steam. Call it after the crater exists.
API(boilWater) float boilWater(float x,float y,float full,float none,float deep){
 using namespace runoff;
 if(planet::id||!(full>=0&&none>full&&none<=20000&&deep>0)||!(ab(x)<30000000)||!(ab(y)<16000000))return 0;
 if(boil::count==boil::most){
  int old=0;
  for(int i=1;i<boil::count;i++)if(boil::sites[i].age>boil::sites[old].age)old=i;
  boil::sites[old]=boil::sites[--boil::count];
 }
 // How much water stands there now, sampled over the disc.
 double wet=0;int open=0,all=0;
 constexpr int half=20;
 const float step=none/half;
 for(int j=-half;j<=half;j+=4)for(int i=-half;i<=half;i+=4)if(sq(i)+sq(j)<half*half){all++;if(land(x+i*step,y+j*step)<.12f)open++;}
 // The open sea has more water than any heat can lift. It dips and closes
 // at once. A river has to run there first.
 const bool sea=open*3>all;
 if(sea)deep=mn(deep,25);
 boil::Site s{x,y,full,none,deep,0,sea?14+.012f*none:60+.05f*mn(none,3000),epoch+1};
 for(int j=-half;j<=half;j++)for(int i=-half;i<=half;i++){
  const float d=root(sq(i)+sq(j))*step;
  if(d>=none)continue;
  const float u=x+i*step,v=y+j*step,depth=waterDepth(u,v);
  if(depth<=.01f)continue;
  wet+=mn(depth,deep)*sm(none,full,d);
 }
 const double steam=wet*sq(step)+flood::evaporate(s);
 boil::sites[boil::count++]=s;boil::bound();
 ++layout;boil::changed();
 return steam;
}
API(boiling) int boiling(){return runoff::boil::count;}
#include "passage.h"
// Sample before the shovel changes the bank. A lake, ocean or a cave
// under a surface river must not pay out as river gravel.
API(riverGravel) int riverGravel(int x,int y,float z){
 if(terrainCeiling(x+.5f,y+.5f,z+.3f)<9999){
  auto c=strata::section(x,y,strata::band(z));
  return c.stream>.01f&&c.water>0&&ab(z-c.line)<2;
 }
 auto b=habitat(x,y);
 return ab(z-terrainZ(x,y))<2&&waterDepth(x,y)>.015f&&
    (district::channel(x,y)<0||(b.kind!=7&&b.kind!=9&&stream(b)<0));
}
#include "watersave.h"
#include "water-news.h"
API(diveLevel) float diveLevel(float x,float y,float k,float phase){
 float depth=waterDepth(x,y);
 // Separate cruising depths, always clear of the seabed.
 return -mn(depth*.72f,.68f+k*.64f+depth*(.28f+.13f*sin1(phase*.52f)));
}
#include "joinery.h"
#include "village.h"
#include "sanctuary.h"
#include "pinecrest.h"
constexpr int CAP=1100000,PIX=1600*1000;
struct Vert{V p;U c;};
struct Hull{short x,y,z;signed char nx,ny,nz;B gear,nozzle,unused,r,g,b,a;};
Hull craft[140000];
int count,nHull;
// A cache refresh may consume the whole scenery budget before wildlife
// is submitted. Keep the ranges contiguous for picking and GPU uploads,
// but give moving objects the same capacity on cold and warm frames.
// A full river survey and a resident 360° forest can coincide during
// descent. Keep a separate allowance for those static uploads. Each
// individual layer and the dynamic tail still respect the original CAP.
constexpr int groveBudget=540000;
Vert verts[2*CAP+groveBudget];
int dynamicBase=0,vertexLimit=CAP;
namespace notice{extern bool whole;}
API(geometryBytes) int geometryBytes(){return sizeof verts;}
float depth[PIX];
U image[PIX];
float params[256];
API(config) float* config(){return params;}
API(geometry) Vert* geometry(){return verts;}
API(framebuffer) U* framebuffer(){return image;}
API(hull) Hull* hull(){return craft;}
API(triangles) int triangles(){return count/3;}
V eye,right,up,front;
float X,Y,Z,h,fov,aspect,T,wet,cloud,viewScale;
int W,H;bool gpu,flightStream;U seen;
// A suit at speed is refreshed by distance like a ship, also below the height
// where flight has its own pass. Otherwise every frame would redraw the ground.
bool swift(){return flightStream||(gpu&&params[128]&&h>=20&&ab(params[129])>30);}
float refreshStride(){return swift()?mn(76,mx(1,h*.112f)):1;}
V sun={-.62f,-.55f,.56f},haze;
bool surveyView=false,aerial=true,mapLens=false,shipView=false;
// Above the haze of the lowlands the air is clear for everyone, also without a
// ship: otherwise the ground reappears pale when the globe hands over to it.
float flightClarity(){return mx(shipView?sm(100,1600,h):0,surveyView||planet::airless()?0:sm(200,900,h));}
float horizonRange(){return mix(9000,18000,flightClarity());}
float dustDensity=0;
float fog(float d){
 if(mapLens||planet::airless())return 0;
 float clarity=flightClarity();
 float q=d*(mix(.000115f,.000067f,sm(120,1650,Z))*(1-.68f*clarity)+.00058f*wet*(1-.75f*clarity)+dustDensity);
 // Optical depth of a low layer of suspended aerosols, clearest above it.
 float veil=aerial?.000041f*(1-.75f*clarity)*d*sm(240,1900,d)*(1-sm(180,3100,Z)):0;
 return 1-(1-sm(7000,14400,d/(1+clarity)))/((1+q+q*q)*(1+veil));
}
// How far above the air the suit is, so that every world lights it alike there.
float airGone=0;
V light(V color,float k){
 // Sunlight without a blue sky: neutral, with deep shade.
 const V bare=color*V{.17f+k*1.02f,.17f+k*1.01f,.18f+k*.97f}+V{2,2,3};
 if(planet::airless()||airGone>=1)return bare;
 const V sky=color*V{.50f+k*.71f,.60f+k*.57f,.73f+k*.38f}+V{4,5,8};
 return airGone>0?mix(sky,bare,airGone):sky;
}
V projectRay(V d){return {dot(d,right),dot(d,up),dot(d,front)};}
V cameraTail;
float chartEast=1;
API(chartScale) void chartScale(float x){chartEast=x;}
V geographic(V d){d.x*=chartEast;return d;}
V toCam(V v){return projectRay(geographic((v-eye)-cameraTail));}
// In the eastern half of the chart a float may span two metres. Keep
// metre-cell corners exact until they are close to the camera origin.
V gridOffset(int x,int y){
 return {float(double(x)-X-cameraTail.x),float(double(y)-Y-cameraTail.y),0};
}
V gridCam(V offset,float z){
 offset.z=z-Z;
 return projectRay(geographic(offset));
}
// Build small parts in metres relative to the local camera tile. At the
// opposite side of Earth a float world coordinate can be two metres wide.
V modelTile,modelTail;
struct LocalRig {
 V oldTile=modelTile;
 LocalRig(){modelTile={X,Y,0};}
 ~LocalRig(){modelTile=oldTile;}
};
// A thing that stands at its own chart address. Build it in metres around the
// eye, without the fractional offset that the last animal left behind. Corners
// added to planet coordinates land up to 2 m apart and fall flat.
struct Placed {
 LocalRig rig;V tail=modelTail;
 Placed(){modelTail={};}
 ~Placed(){modelTail=tail;}
 V at(double x,double y,float z)const{return {float(x-modelTile.x),float(y-modelTile.y),z};}
};
// The same for something whose place came from the page: a float, and what the
// float left out of it.
struct Tailed {
 V tail=modelTail;
 Tailed(float x,float y){modelTail={x,y,0};}
 ~Tailed(){modelTail=tail;}
};
V modelCam(V v){return projectRay(geographic((v-(eye-modelTile))+(modelTail-cameraTail)));}
float guard=0;
// Contact fitting needs the far flank and the off-screen feet too.
bool completeRig=false;
bool quick=false,compact=false;
#include "grove-parts.h"
#include "walk-trees.h"
bool riderBounds=false;
// A retained forest contains complete trees on all sides of the eye.
// Projecting the same geometry handles pitch, roll and a vertical view.
bool cachedGrove=false;
bool visibleCam(V v,float r){
 if(riderBounds)return true;
 r+=guard;
 return v.z>-r&&ab(v.x)<v.z*aspect+2*r&&ab(v.y)<v.z*viewScale+2*r;
}
bool inCastRange(V p,float r);
// Behind a ridge or the wall of a cave. See hiding.h.
namespace hiding {bool sphere(V p,float r);}
bool visible(V p,float r){
 if(inCastRange(p,r))return true;
 if(cachedGrove)return true;
 return visibleCam(toCam(p),r)&&(riderBounds||!hiding::sphere(p,r));
}
void emit(V a,V b,V c,U x,U y,U z){
 if(count>vertexLimit-3)return;
 verts[count++]={a,x};verts[count++]={b,y};verts[count++]={c,z};
}
namespace portrait { bool active;void sample(V,V,V,U,U,U); }
bool insideGuard(V a,V b,V c){
  float farZ=mx(a.z,mx(b.z,c.z))+guard;
  if(farZ<0)return false;
  float w=farZ*aspect+guard,v=farZ*viewScale+guard;
  if(mn(a.x,mn(b.x,c.x))>w||mx(a.x,mx(b.x,c.x))< -w||
     mn(a.y,mn(b.y,c.y))>v||mx(a.y,mx(b.y,c.y))< -v)return false;
  return true;
}
#include "titan-floor.h"
void tri(V a,V b,V c,U x,U y,U z){
 if(imprint::open){imprint::take(a,b,c);return;}
 if(completeRig||cachedGrove){
  if(portrait::active)portrait::sample(a,b,c,x,y,z);
  else emit(a,b,c,x,y,z);
  return;
 }
 if(notice::whole){emit(a,b,c,x,y,z);return;}
 if(guard>0){
  // Defer near clipping to WebGL. Geometry currently just behind the
  // eye can enter the view before this batch next needs to be rebuilt.
  if(!insideGuard(a,b,c))return;
  emit(a,b,c,x,y,z);return;
 }
 if(mx(a.z,mx(b.z,c.z))<.055f)return;
 if(mn(a.z,mn(b.z,c.z))<.055f){
  V pts[3]={a,b,c},out[5];U col[3]={x,y,z},dst[5];int n=0;
  for(int i=0,k=2;i<3;k=i++){
   V p=pts[k],q=pts[i];
   if((p.z<.055f)!=(q.z<.055f)){
    float t=(.055f-p.z)/(q.z-p.z);out[n]=mix(p,q,t);dst[n++]=col[i];
   }
   if(q.z>=.055f){out[n]=q;dst[n++]=col[i];}
  }
  for(int k=2;k<n;k++)emit(out[0],out[k-1],out[k],dst[0],dst[k-1],dst[k]);
  return;
 }
 if(mn(a.x-a.z*aspect,mn(b.x-b.z*aspect,c.x-c.z*aspect))>0||
    mx(a.x+a.z*aspect,mx(b.x+b.z*aspect,c.x+c.z*aspect))<0||
    mn(a.y-a.z*viewScale,mn(b.y-b.z*viewScale,c.y-c.z*viewScale))>0||
    mx(a.y+a.z*viewScale,mx(b.y+b.z*viewScale,c.y+c.z*viewScale))<0)return;
 emit(a,b,c,x,y,z);
}
#include "sun.h"
// Casting has no view frustum. Work close by can shade the picture from
// behind the camera.
bool inCastRange(V p,float r){
 return casters::active&&sq(p.x-X)+sq(p.y-Y)<sq(75+r);
}
float groundAt(float,float);
#include "notice.h"
#include "grove.h"
void face(V a,V b,V c,U color){if(grove::shaped){a=grove::shape(a);b=grove::shape(b);c=grove::shape(c);}if(grove::bend){a=grove::rotate(a);b=grove::rotate(b);c=grove::rotate(c);}if(shadowPass){castFace(a,b,c,modelTile);return;}tri(modelCam(a),modelCam(b),modelCam(c),color,color,color);}
// crest: see crag-land.h. steep: one more than the slope, zero if unknown.
// No default values here. A global with a constructor makes the linker run
// every constructor again in each call from the page.
struct Grid{V p;V col;V local;float cover,edge,steep,crest,sea;}; // sea: 1 on the open sea, 0 on rivers, lakes and floods
int N=36,firstRing=0;
// Visibility controls the outer footprint. Detail controls the distance
// at which the renderer can simplify a mesh within that footprint.
// Neither changes the world's revision, contact sites or saved edits.
float rangeScale=1,detailScale=1,treeDetail=1;
// Tree detail is independent of the forest edge and its seed lattice.
// Limit the combined cost when both detail sliders are at maximum.
float treeScale(){return mn(3.6f,detailScale*treeDetail);}
// Retire crowns over a broad band. Keep the height of the treeline
// until the last few pixels disappear. Branch detail is independent.
// Survey cameras can look across the valley even at low altitude.
// Buildings and trees keep their models up to this height above ground.
// Overhead colour pages carry the same roofs and crowns beyond it.
float detailTop=2000;
float treeReach(){return mx(2240*rangeScale,surveyView?mx(3500,1.2f*detailTop):0.f);}
float treeCeiling(){return mx(2090*rangeScale,surveyView?mx(3600,1.4f*detailTop):0.f);}
float treeAltitude(){return sm(treeCeiling(),surveyView?mx(mx(2400,detailTop),980*rangeScale):980*rangeScale,h);}
float treeCover(float d){
 return sm(treeReach(),(1510.f/2240)*treeReach(),d)*treeAltitude();
}
bool viewChanged=false;
API(renderRange) float renderRange(float scale){
 float value=mn(2.6f,mx(.7f,scale));
 if(value!=rangeScale){rangeScale=value;viewChanged=true;}
 return 2240*value;
}
API(fullDetail) float fullDetail(float metres){
 float value=mn(4500,mx(500,metres));
 if(value!=detailTop){detailTop=value;viewChanged=true;}
 return value;
}
API(treeRange) float treeRange(float scale){
 float value=mn(3.5f,mx(.7f,scale));
 if(value!=treeDetail){treeDetail=value;viewChanged=true;}
 return treeScale();
}
API(detailRange) float detailRange(float scale){
 float value=mn(1.8f,mx(.7f,scale));
 if(value!=detailScale){detailScale=value;viewChanged=true;}
 return value;
}
// The outer ring (512 m cells) can move two cells before the next
// recentre. Finish the fade inside its inscribed circle even when chart
// east-west metres are compressed near a pole. Haze is already lit.
float chartEdge(){return 1.f/((N-2)*512);}
API(surfaceHorizon) float* surfaceHorizon(){
 static float data[4];
 data[0]=haze.x/255;data[1]=haze.y/255;data[2]=haze.z/255;data[3]=chartEdge();
 return data;
}
Grid grid[73][73];
// Every position in the lattice is horizontal metres from the last
// terrain rebuild. Its origin must outlive camera motion between batches.
V lattice[11][73][73],corner[11],terrainOrigin,terrainEye;
// Cells drawn as two plain triangles, without a bank, pit or mouth of their own.
bool plain[11][73][73];
U drawnGround[11]; // counts how often each ring was drawn
V terrainCam(V p){return projectRay(geographic(p-terrainEye));}
// Find the drawn surface directly under a root, including the moving part
// of each grid ring. Interpolate along the actual diagonal of its triangle.
namespace bankMesh {bool read(double,double,float&);}
namespace caveView {bool read(double,double,float&);}
API(drawHeight) float drawHeight(double,double);
// The survey takes float coordinates. Past 524 km their steps show in a small
// shape, so read the drawn ground there.
float seatHeight(double x,double y){
 return ab(x)>=524288||ab(y)>=524288?drawHeight(x,y):terrainZ(x,y);
}
float drawHeight(double east,double north){
 float localZ;if(bankMesh::read(east,north,localZ)||caveView::read(east,north,localZ))return localZ;
 float x=east-terrainOrigin.x,y=north-terrainOrigin.y;
 for(int l=firstRing;l<11;l++){
  V c=corner[l];float u=(x-c.x)/c.z,v=(y-c.y)/c.z;
  if(u<0||v<0||u>=2*N||v>=2*N)continue;
  for(int j=int(v);j<=int(v)+1&&j<2*N;j++)for(int i=int(u);i<=int(u)+1&&i<2*N;i++){
   auto g=lattice[l];
   V a=g[j][i],b=g[j][i+1],d=g[j+1][i+1],f=g[j+1][i];
   if(x<a.x||x>d.x||y<a.y||y>d.y)continue;
   V ab=b-a,ad=d-a,af=f-a;
   float dx=x-a.x,dy=y-a.y,t=dx*ad.y-dy*ad.x;
   V edge=t>=0?ab:af;
   float det=edge.x*ad.y-edge.y*ad.x;
   if(det==0)continue;
   float p=t/det,q=(edge.x*dy-edge.y*dx)/det;
   if(p>=-.001f&&q>=-.001f&&p+q<=1.001f)return a.z+p*edge.z+q*ad.z;
  }
 }
 return terrainZ(east,north);
}
float groundAt(float x,float y){return drawHeight(x,y);}
#include "climate.h"
// Regional climate gradients are independent of the seasonal paint
// on Pinecrest. Use the same masks for the map and tree distribution.
float latitudeAt(float y){return blank::kind==blank::Snow?82:ab(33.31f+y*recipe::degrees);}
// Use the same rain budget, snow line and polar cap as the globe shader.
// Low boreal forest can remain green below the local snow line.
float polar(float y){return sm(70,81,latitudeAt(y)-recipe::caps());}
float frostLine(float y){return mx(0,4950+154*recipe::warmth+frostBias-.87f*sq(latitudeAt(y)));}
float aridity(float y,district::Air a){return sm(.48f,.14f,a.wet)*sm(2900,1300,a.elevation)*(1-polar(y));}
float dryland(float x,float y){
 if(blank::bare())return blank::kind==blank::Sand;
 float lat=latitudeAt(y);
 float arid=sm(11,25,lat)*sm(40,28,lat);
 float rain=noise(.000013f*x+4,.000014f*y+2);
 float dry=sm(9000,18000,mx(ab(x),ab(y)))*arid*sm(.78f,.24f,rain);
 float w=district::earthWeight(x,y);
 if(w>0){
  auto a=district::weatherAt(x,y);
  dry=mix(dry,aridity(y,a),w);
 }
 return dry;
}
float forest(float x,float y){
 if(blank::bare())return 0;
 if(planet::barren())return 0;
 float belt=sm(19,1,latitudeAt(y));
 float canopy=(1-polar(y))*(1-.93f*dryland(x,y));
 float w=district::earthWeight(x,y);
 if(w>0){
  auto a=district::weatherAt(x,y);
  float snowLine=mx(600,frostLine(y));
  float moisture=sm(.115f,.48f,a.wet);
  canopy*=mix(1,sm(snowLine,snowLine-800,a.elevation)*(.34f+.75f*a.wet)*moisture,w);
 }
 if(recipe::everywhere)canopy=1;
 if(recipe::amount>1)return mix(canopy*sat(.21f+.22f*belt+1.53f*noise(.012f*x+13,.012f*y+6)-.85f*noise(.03f*x,.03f*y)),mn(1,canopy*1.6f),recipe::amount-1);
 canopy*=recipe::amount;
 return canopy*sat(.21f+.22f*belt+1.53f*noise(.012f*x+13,.012f*y+6)-.85f*noise(.03f*x,.03f*y));
}
// The sky clock changes the exposed surface, never the bed, terrain
// revision or cached geographic surveys. Keep the holiday decorations
// independent of melt. Legacy clients without a solar clock retain the
// original festive skin. The measured weather caps have their own mass.
float snowSeason(){return params[131]+(climate::enabled&&!planet::id?2+climate::lagged:0);}
float winterCover(float x,float y,float z=0){
 if(planet::id)return 0;
 const float kept=townland::snow(x,y);
 if(kept>=1)return 1;
 float open=farmland::thaw(x,y);
 float holiday=params[131]?0:sm(970,560,mx(ab(x),ab(y)));
 float storm=sm(0,.035f,runoff::precipitation::snowDepth(x,y));
 if(!climate::enabled)return mx(kept,mx(storm,holiday)*open);
 auto sky=climate::site(x,y,z);
 return mx(kept,mx(storm,mx(sky.snow,holiday*sm(12,5,sky.temperature)))*open);
}
// The same patch edge drives exposed material and footfall sounds.
float snowPatch(float cover,float a,float b,float up){
 return sat(cover+cover*(1-cover)*(2.4f*b+1.2f*a-1.8f))*sm(.5f,.84f,up);
}
namespace crowns {
 V paint(V soil,float x,float y,float canopy);
 V seasonal(float z,float y,float wet);
}
template<bool original> U mapColor(float x,float y){
 if(planet::id){
  if(!original&&waterDepth(x,y)>.01f)return 0xff966a24;
  float z=surveyTerrain(x,y),diff=original?0:terrainZ(x,y)-z;
  return pack(planet::tint*(.48f+.32f*noise(x*.002f,y*.002f)+.22f*sm(-90,20,diff))*
   (1-.45f*sm(0,65,-diff)+.13f*sm(0,60,diff)));
 }
 auto ground=[](float a,float b){return original?surveyTerrain(a,b):terrainZ(a,b);};
 if(!original&&drawn::count&&drawn::sample(x,y).edge<=0&&waterDepth(x,y)>.01f)return 0xff966a24;
 float soot=0;
 if(!original&&damage::count){
  soot=impactSoot(x,y);
  if(soot>=1&&land(x,y)>.45f&&waterDepth(x,y)<=.001f){
   float fresh=damage::fresh(x,y);
   return pack(mix(rgb(0x211e20),rgb(0xe1f2f8),sm(0,.035f,fresh)));
  }
 }
 if(!original&&regions::near(x,y)){
  // The orbital material must use the same waterline as the mesh.
  if(regions::cover(x,y)&&waterDepth(x,y)>.01f)return 0xff966a24;
  if(land(x,y)<.45f&&terrainZ(x,y)<=0)return 0xff593214;
  if(regions::cover(x,y)==2)return 0xff363137;
  if(regions::cover(x,y))return regions::offset(x,y)<-.15f?0xff556b87:0xff599585;
  if(history::open(x,y)>.5f)return 0xff599585;
 }
 if(land(x,y)<.45f)return 0xff593214;
 float z=ground(x,y),height=sm(8,415,z);
 float relief=mn(1.28f,mx(.55f,1+(ground(x-24,y+16)-z)*.022f));
 // Keep the immutable reference map unseasoned. Use the flight
 // canopy response on live tiles before rock, snow and water overlays.
 auto air=district::weatherAt(x,y);
 float weight=district::earthWeight(x,y);
 V leaves=rgb(0x235f43);
 if(!original&&climate::enabled)
  leaves=leaves+(crowns::seasonal(mix(z,mx(z,air.elevation),weight),y,mix(.65f,air.wet,weight))-rgb(0x16563d));
 V base=mix(rgb(0x879755),leaves,forest(x,y));
 base=mix(base,rgb(0xb59862),mx(dryland(x,y),district::weight(x,y)));
 V rock=mix(base,rgb(0x877b6b),blank::kind==blank::Rock?1:height);
 float line=frostLine(y);
 float ice=mix(sm(334,471,z),sm(line-230,line+420,mx(z,air.elevation)),weight);
 if(!original)ice=mx(ice,winterCover(x,y,z));
 V terrain=mix(rock,rgb(0xe1f2f8),mx(ice,polar(y)))*relief;
 if(soot>0&&waterDepth(x,y)<=.001f)
  terrain=mix(terrain,mix(rgb(0x211e20),rgb(0xe1f2f8),sm(0,.035f,damage::fresh(x,y))),soot);
 return pack(terrain);
}
API(reliefReference) void reliefReference(int on){geology::reference=on;}
API(surveyWater) int surveyWater(float x,float y){return district::survey(x,y).water<0;}
API(mapRegional) U mapRegional(float x,float y){
 watershed::Regional scope(true);
 return mapColor<false>(x,y);
}
API(mapTerrain) U mapTerrain(float x,float y){return mapColor<false>(x,y);}
API(mapOriginal) U mapOriginal(float x,float y){return mapColor<true>(x,y);}
// Cache the material and its lighting response, never the moving camera's
// fog or the current direction of the sun. Water has its own short lifetime.
struct Surface{
 V base,diffuse,normal;
 V lit() const {return base+diffuse*sat(dot(normal,sun));}
};
// Short waves belong to close views only. Their phase aliases against
// the 32–512 m grids when sampled at distant mesh vertices.
V seaColor(float x,float y,float near){
 float swell=noise(.00043f*x+.00031f*y,.00043f*y-.00031f*x);
 float shoal=noise(.00087f*x-.00037f*y,.00087f*y+.00037f*x);
 float blue=.14f+.51f*swell+.21f*shoal;
 blue+=.19f*(noise(x*.0061f+42,y*.0061f)-.5f);
 if(near>0)blue+=near*.14f*(noise(.046f*x+.032f*y,.031f*y-.026f*x)-.5f);
 return quarter::water(x,y,atoll::water(x,y,mix(rgb(0x06476b),rgb(0x32b4bc),sat(blue))));
}
struct WaterPaint{
 Surface earth;
 float soil,weight,river,bank;
 int kind;
 Surface shade(float x,float y,float z,float fineWater,runoff::Sample flow,bool live=true)const{
 if(!soil)return earth;
 if(flow.depth>.01f&&ab(z)<.03f&&regions::tide(x,y))return {seaColor(x,y,fineWater),{},{0,0,1}};
 V color=earth.base,diffuse=earth.diffuse,n=earth.normal;
 float a=noise(x*.047f,y*.047f),b=noise(x*.0061f+42,y*.0061f);
  // Lay down snow after biome, farm and exposure pigments, before water.
  // Stable ground-space texture breaks a retreating pack into patches.
  if(flow.depth<=.001f){
   if(live&&runoff::flood::drying){
    float damp=runoff::flood::soilWetness(fl(x+.5f),fl(y+.5f));
    color=color*(1-.25f*damp);diffuse=diffuse*(1-.32f*damp);
   }
   float cover=live?winterCover(x,y,z):sm(0,.035f,runoff::precipitation::snowDepth(x,y));
   if(cover>0){
    cover=snowPatch(cover,a,b,n.z);
    V snow=mix(rgb(0xbad5f4),rgb(0xfffdfa),.33f+.67f*a)*(.84f+.25f*b);
    color=mix(color,light(snow,0),cover);
    diffuse=mix(diffuse,snow*V{.71f,.57f,.38f},cover);
   }
   if(const float torn=live?history::torn(x,y):0;torn>0){
    const V clod=mix(mix(rgb(0x54402f),rgb(0x8a6d50),a),rgb(0x7d756b),.35f*b);
    color=mix(color,light(clod,0),torn);
    diffuse=mix(diffuse,clod*V{.71f,.57f,.38f},torn);
   }
   float deposit=runoff::precipitation::ashCover(x,y);
   if(deposit>0){
    float veil=sm(0,.85f,deposit)*(.55f+.35f*a);
    V dust=mix(rgb(0x48434a),rgb(0x989399),b);
    color=mix(color,light(dust,0),veil);
    diffuse=mix(diffuse,dust*V{.71f,.57f,.38f},veil);
   }
   if(damage::count){
    float charred=impactSoot(x,y);
    if(charred>0){
     float blanket=snowPatch(sm(0,.035f,damage::fresh(x,y)),a,b,n.z);
     V ash=mix(rgb(0x121113),rgb(0x343033),.68f*a+.32f*b);
     V skin=mix(ash,rgb(0xeaf4ff),blanket);
     color=mix(color,light(skin,0),charred);
     diffuse=mix(diffuse,skin*V{.71f,.57f,.38f},charred);
    }
   }
  }
  if(flow.depth>=0?flow.depth>.001f:(weight&&river<1)||bank<1){
  float r=flow.depth>=0?-mx(.55f,flow.depth*4):mn(river,bank);
  V water=mix(rgb(kind==4?0x16487a:0x006984),rgb(0x49dace),sat(.67f+sm(-18,0,r)*.53f-.62f*b-.3f*a));
  float spec=fineWater*sin1(2.4f*y+.47f*x+6*a+T*2.4f)*sin1(.93f*y+2*b+T);
  water=mix(water,rgb(0xcafff6),.72f*sm(.68f,1,spec)+.23f*sm(-3,0,r));
  // Flooded fields hold still, brown-green water over dark mud.
  if(bank<1&&farmland::flooded(x,y))water=mix(rgb(0x4a5a3c),rgb(0x86a196),.3f+.4f*a+.25f*sm(.8f,1,spec));
  if(bank<1&&flow.depth<=4)if(auto p=ponds::at(x,y))if(p->n&&ponds::edge(*p,x,y)<1)water=ponds::tint(*p,x,y,r,.6f*a+.4f*b,spec);
  // Sun glitter follows the view-reflection vector on each wave.
  V incident=norm(V{X-x,Y-y,Z-z}),nWave=norm(V{.031f*(a-.5f),.043f*spec,1});
  V mirrored=nWave*(2*dot(nWave,incident))-incident;
  float glint=fineWater*sat(dot(mirrored,grove::star));
  for(int j=0;j<6;j++)glint*=glint;
  water=water+mix(V{217,221,192},V{330,149,45},grove::dusk)*(glint*sm(-.016f,.036f,grove::star.z)*(1-wet));
  float ratio=r<=0?(flow.depth>=0||bank<1?1:weight):0;
  color=mix(color,water,ratio);diffuse=diffuse*(1-ratio);
 }
 if(soil<1){
  V sea=seaColor(x,y,fineWater);
  if(soil<.046f){color=sea;diffuse={};}
  else if(soil<.17f&&flow.depth<=0&&bank>0&&(!weight||river>0)){
   color=light(rgb(0xe4ce9b),.38f+.19f*a);diffuse={};
  }
 }
 return {color,diffuse,n};
}
};
#include "materials.h"
// A shovel cut and an exposed cave lip reveal the same soil over rock.
V exposedEarth(float grain,float depth){
 V earth=mix(rgb(0xb48453),rgb(0x74442d),grain);
 V stone=mix(rgb(0x736354),rgb(0x403b3a),grain);
 return mix(earth,stone,sm(.75f,2.6f,depth));
}
// Width of the slope that lights a sample. A coarse ring of the ground looks
// across its own cells, or every small fold in between turns to noise.
float slopeSpan=4;
// The spacing of a ring while its corners are painted. Their slopes come from
// the corners beside them, which the ring surveys anyway.
float cellSpan=0;
// The colour of a field, shared by its blades and the ground (sward.h).
namespace thatch {bool live;V floor(V soil,float x,float y,float z,const Habitat &b,float wet,float weight,float cover,float up,float bank);}
// Negative local means an unseasoned survey or material query.
template<bool atlas=false> WaterPaint groundPaint(float x,float y,float z,float canopy,float fineWater,runoff::Sample flow,int *material=nullptr,float local=-1){
 float soil=land(x,y);
 if(soil==0)return {{seaColor(x,y,fineWater),{},{0,0,1}}};

 // WebGL lights every crater of the Moon per pixel, because vertices are too
 // far apart to hold one in the distance. They carry only the broad swells.
 const bool swells=!atlas&&gpu&&planet::pitted()&&!sculpt::nearby(x,y)&&!hollows::near(x,y);
 float gx,gy;
 if(swells){
  gx=(planet::swell(x+96,y)-planet::swell(x-96,y))/192;gy=(planet::swell(x,y+96)-planet::swell(x,y-96))/192;
 }else{
  gx=(sample(x+4,y)-sample(x-4,y))*.125f;gy=(sample(x,y+4)-sample(x,y-4))*.125f;
 }
 Habitat b0=habitat(x,y);
 float city=district::weight(x,y);
 if(city>0){
  gx=(district::height(x+24,y)-district::height(x-24,y))/48;
  gy=(district::height(x,y+24)-district::height(x,y-24))/48;
 }
 if(!atlas){
  const bool exact=commons::which(x,y)>=0||raceway::lane(x,y)||sculpt::nearby(x,y)||hollows::near(x,y);
  if(exact||b0.w){
   const float e=exact||cellSpan<1?.6f:cellSpan;
   gx=(terrainZ(x+e,y)-terrainZ(x-e,y))/(2*e);
   gy=(terrainZ(x,y+e)-terrainZ(x,y-e))/(2*e);
  }
 }
 // Shade smaller folds within the broad landform. Leave actual
 // foundations, channels and the shared collision surface unchanged.
 float relief=sm(.075f,.52f,ab(gx)+ab(gy))*(1-city)*sm(42,150,z);
 // Dust rounds off the small folds of airless ground.
 if(planet::airless()){
  relief=0;
  // An edited spot shows its true slopes. The shader still adds the craters.
  if(!atlas&&!swells&&gpu&&planet::pitted()){
   auto pit=[](float a,float b){int i=fl(a/8192),j=fl(b/8192);return craters::relief(i,j,a-8192*i,b-8192*j);};
   gx-=(pit(x+.6f,y)-pit(x-.6f,y))/1.2f;gy-=(pit(x,y+.6f)-pit(x,y-.6f))/1.2f;
  }
  if(slopeSpan>4&&!(gpu&&planet::pitted())){
   gx=(sample(x+slopeSpan,y)-sample(x-slopeSpan,y))/(2*slopeSpan);
   gy=(sample(x,y+slopeSpan)-sample(x,y-slopeSpan))/(2*slopeSpan);
  }
  gx*=.45f;gy*=.45f;
 }
 if(relief>.002f){
  float fold=noise(.032f*x,.032f*y)*.44f;
  gx+=relief*(noise(x*.108f+fold,y*.06f)-.5f)*.32f;
  gy+=relief*(noise(x*.06f,y*.108f+fold)-.5f)*.32f;
 }
 V n=norm({-gx,-gy,1});
 float a=noise(x*.047f,y*.047f),b=noise(x*.0061f+42,y*.0061f);
 float rock=sm(.11f,.51f,1-n.z+z*.00049f+.14f*a);
 float snow=sm(310,480,z-frostBias*.10f+b*125+a*52-(1-n.z)*281);
 float climate=district::earthWeight(x,y),wet=.5f,high=0,canopyZ=z;
 if(climate>0){
  float frost=frostLine(y);
  auto weather=district::weatherAt(x,y);
  float base=weather.elevation;
  wet=weather.wet;high=sm(1850,3550,base);
  canopyZ=mix(z,mx(z,base),climate);
  rock=mix(rock,sm(.10f,.60f,1-n.z+.29f*high+.14f*a),climate);
  float ridge=mx(0,z-.165f*base)*1.75f;
  base=mx(z,base+(atlas?0:mn(0,sculpt::offset(x,y))));
  snow=mix(snow,sm(frost-230,frost+420,base+ridge+680*(b-.5f)+260*(a-.5f)-(1-n.z)*1250),climate);
 }
 if(blank::kind==blank::Rock)rock=.88f+.12f*b;
 V color=mix(rgb(0x467f3c),rgb(0xccce5c),a*.61f+b*.36f);
 if(climate>0){
  V grass=mix(rgb(0xa9a855),rgb(0x407535),sat(wet+.48f*(b-.5f)+.23f*(a-.5f)));
  color=mix(color,grass,climate);
 }
 // Use the same eligibility as placeFir. A high ridge with no trees
 // must not become a green slope as the forest meshes recede.
 float trees=forest(x,y)*canopy*mix(sm(376,226,z),.72f*sm(460,330,sample(x,y))*sm(.2f,.68f,soil),climate);
 if(trees>0&&!atlas)trees*=1-history::open(x,y);
 if(trees>0){
  V foliage=local>=0&&local<1?crowns::seasonal(canopyZ,y,mix(.65f,wet,climate)):rgb(0x16563d);
  color=mix(color,foliage,trees*.86f*(1-mx(0,local)));
 }
 color=mix(color,mix(rgb(0x4b5360),rgb(0xb4a399),a),rock);
 float sand=dryland(x,y)*mix(sm(310,80,z),.98f-.45f*rock,climate);
 color=mix(color,mix(rgb(0xab7654),rgb(0xeaca97),b),sand);
 float field=(1-sat(trees)*.86f)*(1-rock)*(1-sand)*(1-mx(snow,polar(y)));
 int id=mx(snow,polar(y))>.5f?geology::Snow:sand>.5f?geology::Sand:rock>.5f?geology::Stone:geology::Grass;
 color=mix(color,rgb(0xf1f8ff),mx(snow,polar(y)));
 if(b0.w){
  // Feather biome paint independently of the fixed terrain and build grid.
  // Preserve each watercourse through the transition.
  float radius=root(sq(b0.x)+sq(b0.y));
  float edge=radius+380*(noise(x*.0021f,y*.0021f)-.5f)+135*(b-.5f);
  float blend=mx(sm(1810,670,edge),sm(105,8,stream(b0)));
  color=mix(color,wildTint(b0,z,a,b,1-n.z),b0.w*blend);
  field=mix(field,b0.kind==1||b0.kind==4||b0.kind==7||b0.kind==9?0:sm(3,10,stream(b0))*sm(.45f,.2f,1-n.z),b0.w*blend);
  if(b0.w*blend>.5f)id=b0.kind==4?geology::Snow:b0.kind==1?geology::Clay:
   b0.kind==7||(b0.kind==9&&stream(b0)<15)?geology::Sand:geology::Grass;
 }
 if(local>0&&canopy>0&&!planet::barren()&&!regions::cover(x,y))
  color=crowns::paint(color,x,y,canopy*local*(1-history::open(x,y)));
 auto network=atlas?district::survey(x,y):district::at(x,y);
 if(city>0){
  V desert=mix(rgb(0xa87354),rgb(0xe6bf91),.34f+.34f*b+.24f*a);
  desert=mix(desert,rgb(0x805446),sm(.03f,.19f,1-n.z)*.72f+sm(50,500,z)*.22f);
  color=mix(color,desert,city);
  if(city>.5f)id=n.z<.89f?geology::Stone:geology::Sand;
 }
 const auto *pond=ponds::at(x,y);
 if(pond){
  const float d=ponds::edge(*pond,x,y);
  // What a pond does to the ground around it ends where its shore does.
  network.water=mn(network.water,pond->n&&d>0?d+190*sq(d/pond->span):d);
 }
 if(thatch::live&&!atlas&&local>=0&&!planet::id)color=thatch::floor(color,x,y,canopyZ,b0,wet,climate,field*(1-city),n.z,mn(network.water,b0.w>.5f?stream(b0):9999));
 if(network.water<110){
  float bank=sm(110,5,network.water)*(.52f+.38f*b)*(1-snow*.7f);
  color=mix(color,mix(rgb(0x426436),rgb(0x97ad50),a),bank);
  // Bare sand by a river, dark mud where reeds grow.
  color=mix(color,pond&&pond->n?mix(rgb(0xa99470),rgb(0x51472f),sat(pond->reeds)):rgb(0xbfa77b),sm(7,1,network.water)*.71f);
  if(bank>.5f)id=geology::Grass;
  if(network.water<4)id=geology::Sand;
 }
 if(commons::which(x,y)>=0){
  color=commons::landscape(x,y,color);id=geology::Grass;
  network.water=mn(network.water,commons::bank(x,y));
 }
 if(coastReady&&!planet::id&&atoll::near(x,y)){color=atoll::ground(x,y,color);id=geology::Sand;}
 float dug=atlas?0:-sculpt::offset(x,y);
 if(highways::size&&highways::lane(x,y)&&network.water>0){const float green=ages::overgrown();color=mix(rgb(0x45494c),color,green);if(green<.5f)id=geology::Soil;}
 if(raceway::nearby(x,y)){
  float d=raceway::offset(x,y),w=sm(14,10,ab(d));
  if(w>0){color=mix(color,raceway::color(x,y,d),w);if(w>.5f)id=geology::Soil;}
 }
 if(dug>.001f){
  // Soil covers rock, except where the untouched surface was already bare.
  // The atlas survey ignores excavation, so it still sees that surface.
  int natural=geology::Grass;
  if(dug<2.6f)groundPaint<true>(x,y,z+dug,0,0,flow,&natural);
  bool bare=natural>=geology::Copper&&natural<=geology::Stone;
  if(dug>.115f)id=dug<1.65f&&!bare?geology::Soil:geology::Stone;
  float grain=noise(x*1.81f,y*1.81f);
  color=mix(color,exposedEarth(grain,bare?2.6f:dug),sm(.002f,.22f,dug));
 }
 // Damp sand and gravel reveal the shape of an exposed channel.
 if(flow.lift<-.05f&&flow.depth>=0&&flow.depth<.28f){
  float grit=noise(.61f*x,.61f*y)*.4f+.6f*a;
  V silt=mix(rgb(0x795543),rgb(0xcaa374),grit);
  color=mix(color,silt,sm(-.05f,-1.7f,flow.lift));
 }
 if(!atlas&&regions::near(x,y)){
  int cleared=regions::cover(x,y);
  if(cleared==2){color=mix(rgb(0x231f20),rgb(0x675950),a);id=geology::Soil;}
  if(cleared==1&&dug<.01f)color=mix(color,rgb(0xb4ab63),.51f);
  if(regions::tide(x,y)&&z<3.5f){
   color=mix(color,rgb(0xe7c389),sm(3.5f,.3f,z));id=geology::Sand;
  }
 }
 if(!atlas&&sculpt::worked(int(fl(x)),int(fl(y)))){
  id=geology::Soil;
  color=mix(rgb(0x693924),rgb(0xb46938),.14f+.64f*(int(fl(x))&1)+.21f*noise(x*.8f,y*.75f));
 }
 if(soil<.32f)id=geology::Sand;
 if(id==geology::Stone)id=geology::deposit(x,y,z,mx(0,dug));
 if(planet::barren()){
  const float band=noise(.032f*x,.032f*y)*.21f+.11f*sin1(z*.44f+b*4);
  color=mix(planet::tint,rgb(0x403746),.42f-.24f*b-band);
  id=geology::deposit(x,y,z,mx(0,dug));
  if(planet::airless()){
   // Grey dust, darker in the lowlands, lies over rock and ore alike. Only
   // a cut shows what is underneath.
   float low=noise(x*.00041f+7,y*.00041f)*.6f+.4f*noise(x*.0021f,y*.0021f+3);
   // No layers by height on the Moon: they would ring every crater.
   color=mix(rgb(0x77767a),rgb(0xbdbab4),planet::pitted()?sat(.38f+.45f*low):sat(.18f+.62f*low+band*.8f+.16f*b));
   if(dug<=.115f){
    if(material)*material=id;
    V seam=geology::pigment(id,color,x,y,z);
    color=mix(color,seam,id>=geology::Copper&&id<=geology::Quartz?.10f:.6f);
    float exposure=planet::pitted()&&gpu?1:.86f+.2f*b+.08f*noise(x*.49f,y*.49f);
    return {{color*(V{.17f,.17f,.18f}*exposure)+V{2,2,3},color*V{1.02f,1.01f,.97f}*exposure,n},soil,0,9999,9999,0};
   }
  }
 }
 if(material)*material=id;
 if(id!=geology::Grass&&id!=geology::Soil&&id!=geology::Clay)
  color=dug>.115f?geology::facePigment(id,color,x,y,z,dug,n):geology::pigment(id,color,x,y,z);
 float ao=mix(sm(-12,19,z+29-sample(x-56,y-50)),1,mx(b0.w,sm(190,10,network.water)));
 ao=mix(ao,.86f,city);
 float exposure=.79f+.3f*b+.09f*noise(x*.49f,y*.49f);
 V diffuse=color*V{.71f,.57f,.38f}*((.3f+.7f*ao)*exposure);
 color=light(color,0)*exposure;
 float edge=stream(b0);
 return {{color,diffuse,n},soil,reserveWater::weight(b0,edge),edge,network.water,b0.kind};
}
API(materialAt) int materialAt(float x,float y,float z){
 float skin=baseTerrain(x,y),level=skin+sculpt::offset(x,y),depth=mx(0,skin-z);
 if(z<level-.16f)return geology::deposit(x,y,z,depth);
 bool scar=damage::count&&impactSoot(x,y)>.5f;
 if(depth>=1.65f&&!scar)return geology::deposit(x,y,z,depth);
 int id=0;
 auto flow=runoff::sample(x,y);
 auto ground=groundPaint(x,y,level,0,0,flow,&id);
 float cover=winterCover(x,y,level);
 if(scar){
  cover=sm(0,.035f,damage::fresh(x,y));
  if(depth>=1.65f)id=geology::deposit(x,y,z,depth);
  else if(id==geology::Snow)id=geology::Stone;
 }
 if(ground.soil>.32f&&flow.depth<=.001f&&snowPatch(cover,noise(x*.047f,y*.047f),noise(x*.0061f+42,y*.0061f),ground.earth.normal.z)>.5f)return geology::Snow;
 return id;
}
Surface colorAt(float x,float y,float z,float canopy,float fineWater=1,bool live=true,bool measured=false){
 auto flow=runoff::sample(x,y);
 return groundPaint(x,y,z,canopy,fineWater,flow,nullptr,measured?1:live?0:-1).shade(x,y,z,fineWater,flow,live);
}
// Orthographic Earth Studio sampling for cached north-up map tiles.
// Use the actual surface shader inputs without changing the live camera.
API(studioPixel) U studioPixel(float x,float y){
 if(land(x,y)<.45f)return 0xff593214;
 auto sample=colorAt(x,y,freeSurface(x,y),1,0);
 return pack(sample.base+sample.diffuse*sat(dot(sample.normal,norm({-.58f,.43f,.69f}))));
}
// Only exposed silt alters the terrain pigment as the water recedes.
float chartWater(float x,float y,runoff::Sample flow){
 // The survey owns unmodified rivers. On a solved shore it must not
 // paint water over the dam, exposed bed or a shallow wet/dry edge.
 if(flow.depth<0)return 1;
 float coverage=sm(.01f,.27f,flow.depth);
 // The distance shader reconstructs the original channel on coarse
 // triangles. A flooded excavation already has a textured free surface.
 // Fade the surveyed ink as the water rises above the edited bed.
 // Lift excludes the natural channel depth, even in a deep river.
 if(flow.lift>.1f&&regions::near(x,y))coverage*=1-sm(.1f,12.f,flow.lift);
 return coverage;
}
// A swell in transit over the open sea: the flank that faces the sun is
// lighter, and white water runs along the front where it is steep. Without
// this a wave of ten metres looks as flat as the sea around it.
V breaking(float x,float y,V water){
 namespace wave=runoff::surge;
 if(runoff::busy||!wave::near(x,y))return water;
 const float reach=wave::columns(x,y),high=wave::displacement(x,y);
 auto at=[&](float u,float v){return wave::near(u,v)?wave::displacement(u,v):0;};
 const float east=(at(x+reach,y)-at(x-reach,y))/(2*reach),north=(at(x,y+reach)-at(x,y-reach))/(2*reach),steep=root(sq(east)+sq(north));
 if(steep<.002f&&ab(high)<.02f)return water;
 water=water*mx(.55f,mn(1.5f,1-4.5f*(sun.x*east+sun.y*north)));
 const float grain=.3f*noise(.61f*x,.61f*y)+.35f*noise(.19f*x,.19f*y)+.35f*noise(.053f*x-.031f*y,.053f*y+.031f*x);
 // It breaks on the side it runs towards. Behind the crest only streaks are left.
 const V run=wave::stream(x,y);
 const float ahead=steep>0?sm(-.1f,.7f,-(run.x*east+run.y*north)/(steep*root(dot(run,run)+.01f))):0;
 const float front=ahead*sm(.012f,.085f,steep)*sm(.1f,.8f,high),streaks=.5f*sm(.2f,2.5f,ab(high));
 return mix(water,rgb(0xe4f4f1),.9f*sat(front*sm(.3f,.72f,grain+.2f*front)+streaks*sm(.52f,.74f,grain)));
}
int siltBand(runoff::Sample flow){
 return flow.lift<-.05f&&flow.depth>=0&&flow.depth<.28f?1+int(mn(1.7f,-flow.lift)*100):0;
}
// Export the actual walkable surface's diffuse colour and elevation
// together. The sky, camera fog and shadow maps are deliberately absent.
namespace overhead {V cover(V ground,float x,float y,int step);}
namespace caveView {V stain(V ground,float x,float y,int step);}
namespace approach {
 unsigned short heights[128*128];
 U colors[128*128];
 API(approachHeights) unsigned short* elevationBuffer(){return heights;}
 API(approachColors) U* materialBuffer(){return colors;}
 // Same diffuse material as bake-cover.mjs. Keep weather, live water,
 // fire and mutable cuts out of this layer. Their coordinate-keyed
 // overlays can then change without reopening the whole geographic page.
 API(orbitalRows) void orbitalRows(int first,int end,float x0,float y0,int spacing,int left,int right){
  if(first<0||end>128||left<0||right>128||spacing<128)return;
  watershed::Regional scope(true);
  for(int j=first;j<end;j++)for(int i=left;i<right;i++){
   float x=x0+(i-64)*spacing,y=y0+(j-64)*spacing;
   U &pixel=colors[i+j*128];pixel=0;
   if(land(x,y)<.52f)continue;
   auto paint=groundPaint<true>(x,y,surveyTerrain(x,y),1,0,{});
   if(paint.bank<0)continue;
   auto sample=paint.earth;
   pixel=pack(sample.base+sample.diffuse*sat(sample.normal.z));
  }
 }
 API(approachRows) void rows(int first,int end,float x0,float y0,float sx,float sy,float sz,int bare,int spacing,int left,int right){
  if(!spacing)spacing=128;
  if(!right)right=128; // Full rows for the offline bake.
  if(left<0||left>=right||right>128||first<0||end>128)return;
  // Nested approach grids must agree at shared vertices, even where a
  // narrow watershed cuts a coarse sample. Continental pages stay separate.
  watershed::Regional scope(false);
  float old=params[131];params[131]=bare;
  V lamp=norm({sx,sy,mx(.11f,sz)});
  for(int j=first;j<end;j++)for(int i=left;i<right;i++){
   float x=x0+(i-64)*spacing,y=y0+(j-64)*spacing,z=freeSurface(x,y);
   // Flight composites the seasonal fraction after sampling these
   // pages so they remain coherent across long jumps and rebases.
   // Bands that follow the full-detail view tint real standing trees.
   auto sample=colorAt(x,y,z,1,0,false,spacing>1&&spacing<=32);
   V lit=sample.base+sample.diffuse*sat(dot(sample.normal,lamp));
   // The close renderer blends in its 4 m rock/snow texture on
   // unzoned slopes. Retain the same summit footprint in the flight map.
   if(spacing==16&&district::weight(x,y)<.01f&&district::channel(x,y)>2){
    float zone=mx(ab(x),ab(y));
    float wild=mx(sm(1840,2290,ab(x-7200)),sm(1830,2210,ab(y)));
    float rock=sm(210,455,z)*sm(2500,1200,z)*(1-district::earthWeight(x,y))*.88f*mx(1-sm(1220,1800,zone),mn(wild,sm(5400,5950,zone)));
    if(rock>0)lit=mix(lit,geology::field(x,y,[](float a,float b){
     U packed=stone[(int(a/4)&mask)+((int(b/4)&mask)<<11)];
     return V{float(packed&255),float((packed>>8)&255),float((packed>>16)&255)};
    }),rock);
   }
   // A town seen through the approach survey keeps its roofs.
   if(spacing<=32&&spacing>1)lit=overhead::cover(caveView::stain(lit,x,y,int(spacing)),x,y,spacing);
   int k=i+j*128;
   heights[k]=int(mx(0,mn(65535,fl((z>5632?61440+(z-5632):(z+2048)*8)+.5f))));
   colors[k]=pack(lit);
   if(spacing>=64){
    float water=district::at(x,y).water;
    colors[k]=(colors[k]&0xffffffu)|(U(255*sm(68,-48,water))<<24);
   }
  }
  params[131]=old;
 }
}
// The shovel inspector colors the current mesh, including riverbanks.
// Never write debug colors into world samples, collision or the journal.
namespace regolith {extern bool active;}
bool inspectEdits=false,radialTerrain=false;
API(editView) void editView(int on){
 if(inspectEdits!=bool(on)){inspectEdits=on;viewChanged=true;}
}
API(originalHeight) float originalHeight(float x,float y){return surveyTerrain(x,y);}
V soilInk(V col,float x,float y){
 float dz=sculpt::offset(x,y);
 if(ab(dz)<.005f)return col;
 return mix(col,rgb(dz>0?0xffbb36:0x389eff),.5f+.35f*sm(0,1,ab(dz)));
}
// Use the simulated wet mask wherever it is authoritative. Outside
// solved areas the survey supplies signed distance to the actual bank.
float wetEdgeOf(const WaterPaint &g,runoff::Sample f){
 // A wave that crosses the open sea is as far from the shore as the sea it is in.
 if(f.depth>.001f&&g.soil<.12f)return mn(-mx(.5f,3*f.depth),mn((g.soil-.046f)*2200,mn(g.bank,g.weight?g.river:99999.f)));
 if(f.depth>=0)return f.depth>.001f?-.5f:.5f;
 return mn((g.soil-.046f)*2200,mn(g.bank,g.weight?g.river:99999.f));
}
void groundFace(const Grid &a,const Grid &b,const Grid &c);
#include "crag-land.h"
void groundFace(const Grid &a,const Grid &b,const Grid &c){
 // Apertures are cut by the same metre mask as voxel buildings.
 // Keep the exterior continuous until the corresponding walls are resident.
 // Distance lighting has zero face contribution beyond 410 m.
 float shade=1;
 // The camera can turn inside a retained ring. Its illumination must
 // depend on physical distance, including behind the original camera.
 float range=radialTerrain?root(dot(a.p,a.p)):a.p.z;
 if(range<410){
  V n=norm(cross(b.local-a.local,c.local-a.local));
  if(n.z<0)n=n*(-1);
  shade+=sm(410,65,range)*sm(.015f,.45f,1-n.z)*(.22f*dot(n,sun)-.08f);
 }
 const bool sloped=cragLand::painted();
 // Land alpha 240..255 carries the strength of the distant river
 // overlay. Keep every code in the opaque terrain lighting range.
 auto tint=[&](const Grid &p){
  V ink=p.col;
  if(inspectEdits&&!regolith::active&&ab(p.local.x)<192&&ab(p.local.y)<192)
   ink=soilInk(ink,terrainOrigin.x+p.local.x,terrainOrigin.y+p.local.y);
  U rgb=pack(ink*shade);
  // Codes 209..239 mean the same as 255 and carry the broad slope, for the
  // detail that mountainside.js paints on it. The triangles alone would show their edges.
  // Codes 2..60 are water: how far the shore is, twice, for the sea and for
  // all that lies in the land. public/waves.js paints it, and nothing that
  // belongs to the ground may.
  if(p.edge<0&&sloped)return (rgb&0xffffffu)|(U(p.sea>.5f?2.5f+40*sat(-p.edge/80):44.5f+16*sat(-p.edge/80))<<24);
  if(p.cover>=1)return p.steep>=1&&sloped?(rgb&0xffffffu)|(U(209.5f+20*mn(1.5f,p.steep-1))<<24):rgb;
  return (rgb&0xffffffu)|(U(240.5f+15*p.cover)<<24);
 };
 // Cull the parent once so clipping cannot drop a single shore fragment.
 if(!radialTerrain&&guard>0&&!insideGuard(a.p,b.p,c.p))return;
 auto face=[&](const Grid &u,const Grid &v,const Grid &w){
  if(radialTerrain||guard>0)emit(u.p,v.p,w.p,tint(u),tint(v),tint(w));
  else tri(u.p,v.p,w.p,tint(u),tint(v),tint(w));
 };
 // Clip only mixed triangles. Both materials share the identical
 // intersection and depth, with independent colour on either side.
 bool A=a.edge<0,B=b.edge<0,C=c.edge<0;
 if((A==B&&B==C)||regolith::active||count>CAP-12000){face(a,b,c);return;}
 auto split=[&](Grid u,Grid v,Grid w){
  auto edge=[&](Grid q){
   float t=mn(.99f,mx(.01f,u.edge/(u.edge-q.edge)));
   return Grid{mix(u.p,q.p,t),u.col,mix(u.local,q.local,t),u.cover,u.edge<0?-1e-4f:0,u.steep,0,u.sea};
  };
  Grid e=edge(v),f=edge(w);
  face(u,e,f);
  e.col=v.col;e.cover=v.cover;e.sea=v.sea;f.col=w.col;f.cover=w.cover;f.sea=w.sea;
  e.edge=f.edge=v.edge<0?-1e-4f:0;
  face(e,v,w);face(e,w,f);
 };
 if(B==C)split(a,b,c);else if(A==C)split(b,c,a);else split(c,a,b);
}
// Nested grids. Outer vertices converge onto the next coarser lattice before
// the ring changes cells. The hole of each ring matches the previous boundary.
// Ground colour changes with the share of canopy it stands in for. That
// share follows the eye, so repainting it from the climate, geology and
// river surveys touched thousands of settled samples on every rebuild.
// Paint three fixed cases once and blend them: bare ground, the regional
// canopy estimate and the measured crowns of the surrounding plots.
struct Tone{V base,diffuse;};
struct Sample {int x,y;U rev,flow;float z,until,canopy,season,depth,cover;Surface material;float bed;WaterPaint ground;runoff::Sample water;U excluded;runoff::Bed column;bool regional;float local,declination;U trees,edit,event;int reclaimed;Tone tone[3];B tones;int pass;bool field;float steep,gx,gy,crest;};
#include "ground.h"
#include "regolith.h"
float planet::ground(float x,float y){
 int i=fl(x/8192),j=fl(y/8192);
 regolith::frame(id,i,j);
 return regolith::relief(x-8192*i,y-8192*j);
}
bool planet::pitted(){return id==1&&regolith::cratered;}
// The Moon without its craters.
float planet::swell(float x,float y){
 int i=fl(x/8192),j=fl(y/8192);
 regolith::frame(id,i,j);
 return regolith::swell(x-8192*i,y-8192*j);
}
Sample samples[6][128][128],farSamples[5][76][76];
// The surveyed corner at one address. A frame draws the first six rings, and
// a fast camera has them move many cells at once. Keep room for the rows of
// the ring on screen and of the next one.
Sample &sampleAt(int level,int i,int j){
 if(level<6)return samples[level][U(j+64000000)&127][U(i+64000000)&127];
 return farSamples[level-6][U(j+64000000)%76][U(i+64000000)%76];
}
// Water moves on every tick, but its bed is redrawn a band at a time. While
// a sliced survey is running, a build uses the levels that survey left.
namespace waterPass {
struct Band{int pass;U epoch;float started,drift;int level,cursor;bool busy;};
Band band[3];
bool live,surveying;
int bandOf(int level){return level<4?0:level<6?1:2;}
bool hold(int level,int pass){return live&&!surveying&&pass&&pass>=band[bandOf(level)].pass-1;}
}
Sample& fetch(int level,int i,int j,float step,bool paint){
 if(regolith::active)return regolith::fetch(level,i,j,step,paint);
 watershed::Regional scope(step>=128);
 ponds::Coarse wide(step>=16);
 Sample &v=sampleAt(level,i,j);
 float x=i*step,y=j*step;
 U bedRev=bedCache::at(x,y);
 // A new regional stamp may extend the survey rectangle over a
 // cached point even when the crater itself is nowhere near it.
 bool regional=regions::near(x,y);
  bool fresh=v.regional!=regional||v.x!=i||v.y!=j||bedCache::dirty(x,y,v.rev,bedRev);
 v.rev=bedRev;v.regional=regional;
 if(fresh){
  v.x=i;v.y=j;v.bed=baseTerrain(x,y)+sculpt::offset(x,y);v.cover=1;v.until=-1;
  if(regional){
   bool cut=strata::cut(x,y)||hollows::tube(fl(x)+.5f,fl(y)+.5f);
   v.column={cut?terrainZ(x,y):v.bed,-1};
  }
 }
 if(fresh){v.excluded=0;v.crest=-1;}
 U flow=0;
 const bool held=!fresh&&waterPass::hold(level,v.pass);
 if(held)flow=v.flow;
 else v.pass=waterPass::band[waterPass::bandOf(level)].pass;
 if(!held&&(regional||runoff::flood::used||runoff::surge::active||runoff::boil::count||((runoff::tiles||runoff::reach::count)&&v.excluded!=runoff::layout)))
  flow=runoff::stamp(x,y,v.excluded,regional?&v.column:nullptr);
 bool changed=fresh||v.flow!=flow;
 // The water tint saturates at 4.5 m. Still update geometry on every
 // water revision, even if the old colour can be reused under the waves.
 bool deep=!fresh&&v.water.depth>=4.5f;
 if(changed){
  v.flow=flow;
  auto f=runoff::sample(x,y,regional?&v.column:nullptr);
  if(siltBand(f)!=siltBand(v.water)||!paint)v.until=-1;
  // Excavations can open below the original height field. The solver's
  // depth is above that exposed bed, never above the old cliff lip.
  float bed=f.depth<=0?v.bed:regional?v.column.rock:strata::cut(x,y)?terrainZ(x,y):v.bed;
  v.water=f;v.z=bed+f.lift;v.cover=chartWater(x,y,f);
  v.depth=level<5?(f.depth>=0?f.depth:waterDepth(x,y)):0;
 }
 if(paint){
  if(level>=cragLand::first&&v.crest<0&&cragLand::painted()){
   auto lie=cragLand::survey(x,y,v.bed,level>=cragLand::crags&&level<=cragLand::most);v.steep=1+lie.steep;v.gx=lie.gx;v.gy=lie.gy;v.crest=lie.crest;
  }
  // Retire the near layer both horizontally and directly below the eye.
  // The dense plots fade earlier than the randomly selected skyline.
  float radius=root(sq(x-X)+sq(y-Y));
  float canopy=mx(sm(125,355,radius/mn(rangeScale,1.25f)),sm(580,1600,h/mn(1,rangeScale)));
  // Without overhead pages the vertices carry the measured crowns alone.
  float spread=gpu?410:mx(410,h),near=gpu?1:mx(1,1.4f*detailTop/2060);
  float local=sm(spread,spread*(270.f/410),radius)*sm(2060*near,1220*near,h),fine=sm(8,1,step);
  bool edited=local>0&&(!grove::elsewhere(v.trees,[&](const grove::Spot &a){
       return mx(ab(x-a.x),ab(y-a.y))>38+a.r;
      })||
      !bedCache::allLocal(v.edit,[&](bedCache::Stroke a){
       return mx(ab(x-a.x),ab(y-a.y))>30+a.r;
      }));
  if(local>0&&!edited){v.trees=grove::treeStamp;v.edit=revision;}
  // A fully submerged vertex has zero ground contribution. Retain the
  // original canopy key so exposed ground is repainted on drawdown.
  bool opaque=v.water.depth>=4.5f;
  bool shift=ab(canopy-v.canopy)>.018f||ab(local-v.local)>.018f;
  bool aged=canopy>0&&(edited||v.season!=snowSeason()||v.declination!=climate::declination);
  // A print takes the forest's colour off the ground under it, at any distance.
  aged|=tracks::pressed(x,y,v.event);
  // An old road gives its ground back in a few visible steps.
  const int reclaimed=highways::size?int(24*ages::overgrown()):0;
  if(v.reclaimed!=reclaimed&&highways::lane(x,y))aged=true;
  // The ground under grass follows the season like the trees do.
  if(v.field!=thatch::live||(thatch::live&&v.declination!=climate::declination))aged=true;
  v.field=thatch::live;
  v.reclaimed=reclaimed;
  if(v.until<0||(!opaque&&(shift||aged))||T+6<v.until){
   if(v.until<0||aged||T+6<v.until)v.tones=0;
   const float share[3]={1-canopy,canopy*(1-local),canopy*local};
   V base={},diffuse={};
   for(int k=0;k<3;k++){
    if(share[k]<=0)continue;
    if(!(v.tones&(1<<k))){
     slopeSpan=mx(4,step*1.5f);cellSpan=step;
     v.ground=groundPaint(x,y,v.bed,k?1:0,fine,v.water,nullptr,k==2?1:0);
     slopeSpan=4;cellSpan=0;
     v.tone[k]={v.ground.earth.base,v.ground.earth.diffuse};v.tones|=1<<k;
    }
    base=base+v.tone[k].base*share[k];diffuse=diffuse+v.tone[k].diffuse*share[k];
   }
   v.ground.earth.base=base;v.ground.earth.diffuse=diffuse;
   v.declination=climate::declination;v.trees=grove::treeStamp;v.edit=revision;v.local=local;v.canopy=canopy;
   changed=true;deep=false;
  }
  if((changed&&!(opaque&&deep&&!fine))||T>=v.until||v.season!=snowSeason()){
   v.season=snowSeason();
   auto &g=v.ground;
   v.material=g.shade(x,y,v.z,fine,v.water);
   v.until=T+(fine&&(v.water.depth>=0?v.water.depth>0:(g.weight&&g.river<1)||g.bank<1)?.05f:4);
  }
 }
 return v;
}
// The chart is sampled in float metres, up to two metres apart in
// distant longitudes. Keep half-metre *indices* exact. Interpolate only
// an unrepresentable coordinate, between the same two survey samples on
// every ring. Preserve every original sample and the fine axis of detail.
struct TerrainNode {float z,depth,cover;V color;float edge,steep,crest,sea;};
TerrainNode blendNode(TerrainNode a,TerrainNode b,float t){
 return {mix(a.z,b.z,t),mix(a.depth,b.depth,t),mix(a.cover,b.cover,t),mix(a.color,b.color,t),mix(a.edge,b.edge,t),mix(a.steep,b.steep,t),mix(a.crest,b.crest,t),mix(a.sea,b.sea,t)};
}
TerrainNode terrainNode(int level,int i,int j,float step,bool paint,bool walking=false){
 auto get=[&](int a,int b){
  const auto &s=fetch(level,a,b,step,paint);
  float z=walking?s.bed+mn(0,s.water.lift):s.z;
  const V tone=paint?s.material.lit():haze;
  return TerrainNode{z,s.depth,s.cover,paint&&!regolith::active&&s.ground.soil<.12f?breaking(a*step,b*step,tone):tone,paint&&!regolith::active?wetEdgeOf(s.ground,s.water):1,
   paint&&s.crest>=0?s.steep:0,
   paint&&s.crest>0&&!walking&&cragLand::active()&&!cragLand::isSettled(a*step,b*step)?mx(0,1.8f*s.crest*cragLand::outline(*cragLand::from,double(a)*step,double(b)*step,z,s.gx,s.gy)-.8f):0,
   float(paint&&s.ground.soil<.12f)};
 };
 auto spacing=[](int k){
  unsigned n=k<0?-k:k;
  return n<(1u<<24)?1:n<(1u<<25)?2:4;
 };
 int sx=spacing(i),sy=spacing(j),u=i&(sx-1),v=j&(sy-1);
 if(!(u|v))return get(i,j);
 auto row=[&](int y){
  auto a=get(i-u,y);
  return u?blendNode(a,get(i-u+sx,y),float(u)/sx):a;
 };
 auto a=row(j-v);
 return v?blendNode(a,row(j-v+sy),float(v)/sy):a;
}
// A single step can be smaller than the spacing of chart samples.
// Walk along the two rendered triangles, with solid floors,
// excavations and cave mouths still using their own collision geometry.
API(walkHeight) float walkHeight(double x,double y){
 int i=__builtin_floor(x*2),j=__builtin_floor(y*2);
 if(slides::lift(x,y)>0)return elevation(x,y);
 if(highways::lane(x,y)||modified(i>>1,j>>1)||strata::cut(x,y)||hollows::tube(x,y)||framewood::nearby(x,y)||fleet::aboard(x,y))
  return elevation(x,y);
 float u=x*2-i,v=y*2-j;
 auto at=[](int a,int b){return terrainNode(0,a,b,.5f,false,true).z;};
 float a=at(i,j);
 return a+mn(u,v)*(at(i+1,j+1)-a)+ab(u-v)*(at(i+(u>=v),j+(v>u))-a);
}
#include "pad.h"
V unpack(U);
#include "lighting.h"
#include "cave-view.h"
#include "riverbank.h"
// The point each part of the terrain surrounds: rings 0-2, 3-4 and 5-10. The
// nearest follow the eye. The others may stay behind it, or wait ahead of it.
// `slack` is how many cells the next finer centre may lie away from it.
struct RingEye{double x,y;int slack;};
RingEye ringEye[3];
RingEye ringCentre(int level){return ringEye[level<3?0:level<5?1:2];}
// Even integer centres make each hole coincide with the finer ring.
int evenCell(double at,float step){return 2*int(__builtin_floor(at/(2*step)));}
#include "terrain-bands.h"
#include "ocean-floor.h"
// One nested grid. A whole ring is drawn at once in the frame, or a few
// rows at a time when a distant one is prepared before it is needed.
struct RingPlace{int level,ox,oy;float step,cx,cy,px,py,hole,morph,collapse;Grid (*grid)[73];float ex,ey;};
// `pause` ends a prepared row early once it has drawn that many corners.
struct Ring{RingPlace at;V (*lattice)[73];bool (*plain)[73];int from,to,room,left=0,right=73,pause=CAP+groveBudget;};
void ringNodes(const Ring &r){
 const auto &[level,ox,oy,step,cx,cy,px,py,hole,morph,collapse,grid,ex,ey]=r.at;
 const float apron=swift()?guard*(1+mx(aspect,viewScale)):0;
 const cragLand::View own=cragLand::here();
 for(int j=r.from-N;j<r.to-N;j++)for(int i=r.left-N;i<mn(r.right,2*N+1)-N;i++){
  float east=cx+i*step,north=cy+j*step;
  if(ab(east-px)<hole&&ab(north-py)<hole)continue;
  int ix=ox+i,iy=oy+j;
  float x=ix*step,y=iy*step,dx=east-terrainEye.x,dy=north-terrainEye.y;
  float dist=mx(ab(east-ex),ab(north-ey))/step;
  // Sample at fixed chart addresses. At every shared boundary
  // the fine triangles become subdivisions of the exact parent surface.
  float factor=level==10?0:mx(collapse,sm(morph,N-2,dist));
  if(!regolith::active&&(runoff::tiles||runoff::flood::used)&&step==1)factor*=1-bankMesh::weight(int(x),int(y));
  if(step==caveView::span&&caveView::strength>0)factor*=1-caveView::weight(int(x),int(y));
  if(landing::blend&&step<=1)factor=mix(factor,step<1?1.f:0.f,landing::weight(x,y));
  float d=root(sq(dx*chartEast)+sq(dy));
  float along=front.x*dx*chartEast+front.y*dy+ab(front.z)*(ab(Z)+1800);
  bool paint=radialTerrain||params[145]==1||along>-step*9-apron;
  if(!radialTerrain&&paint&&params[145]!=1&&ab(right.z)<.01f){
   float side=ab(right.x*dx*chartEast+right.y*dy);
   paint=side<aspect*along+step*18+apron+ab(right.z)*(ab(Z)+1800);
  }
  cragLand::from=level==cragLand::joint&&mx(ab(i),ab(j))==N?&cragLand::horizon:&own;
  auto node=terrainNode(level,ix,iy,step,paint);
  if(factor>0&&((i|j)&1)){
   // Horizontal, vertical, or the SW -> NE diagonal used by groundFace.
   int u=i&1,v=j&1;
   auto lo=terrainNode(level+1,(ix-u)/2,(iy-v)/2,step*2,paint);
   auto hi=terrainNode(level+1,(ix+u)/2,(iy+v)/2,step*2,paint);
   node=blendNode(node,blendNode(lo,hi,.5f),factor);
  }else if(factor>0&&waterPass::live&&waterPass::bandOf(level)!=waterPass::bandOf(level+1)){
   // The parent's water is surveyed less often. If only the nodes between
   // its corners moved over to it, a rising flood would stand in spikes here.
   auto far=terrainNode(level+1,ix/2,iy/2,step*2,paint);
   if(far.z!=node.z)node=blendNode(node,far,factor);
  }
  float z=node.z,bed=node.depth;V color=node.color;
  if(bed>0&&d<78&&h<108){
   float f=sm(78,22,d)*sm(108,15,h);
   // Only the optical backing under the translucent waves needs to
   // descend. Stretching its outer ring over kilometres draws radial
   // streaks. Retain the actual bottom when diving and for physics.
   z-=(Z>z?mn(16,bed):bed)*f;
   V sand=mix(rgb(0xe4cc94),rgb(0x549481),sat(bed*.086f+.33f*noise(x*.122f,y*.122f)));
   color=mix(color,sand,f*f*sm(0,.24f,bed)*sm(12,3,bed));
  }
  V a={east,north,z-d*d/12742000};
  auto &p=grid[j+N][i+N];
  r.lattice[j+N][i+N]=a;
  p.p=terrainCam(a);p.local=a;p.cover=node.cover;p.edge=node.edge;p.steep=node.steep;p.crest=node.crest;p.sea=node.sea;
  if(radialTerrain||(p.p.z>-step*6-apron&&ab(p.p.x)<aspect*p.p.z+step*10+apron&&ab(p.p.y)<p.p.z*viewScale+step*10+apron)){
   // At high latitudes the grid can end before 9 km. Midday software
   // frames skip the local lighting pass, so seal the outer nodes too.
   float veil=mapLens||planet::airless()||(regolith::active&&regolith::kind==1)?0:mx(fog(d),sm(.48f,1,(sq(dx)+sq(dy))*sq(chartEdge())));
   p.col=mix(paint||regolith::active?color:colorAt(x,y,z,sm(100,490,d)).lit(),haze,veil);
  }else p.col=haze;
 }
 cragLand::from=&cragLand::horizon;
}
void ringShade(const Ring &r){
 const auto &[level,ox,oy,step,cx,cy,px,py,hole,morph,collapse,grid,ex,ey]=r.at;
 // Distant faces already contain fine material normals. Recover the
 // broad illumination of entire mountain flanks from adjacent samples
 // at this level's scale, never from the view direction or a second DEM.
 // The one-cell stencil stays inside this ring. Fade at both seams and
 // into atmospheric extinction to leave the horizon and joins intact.
 for(int j=2;j<2*N-1;j++)for(int i=2;i<2*N-1;i++){
  float margin=mx(ab(cx+(i-N)*step-px),ab(cy+(j-N)*step-py))-hole;
  if(margin<=step)continue;
  auto &p=grid[j][i];
  float sx=(grid[j][i-1].local.z-grid[j][i+1].local.z)/chartEast;
  float sy=grid[j-1][i].local.z-grid[j+1][i].local.z;
  float slope=(sx*sx+sy*sy)/sq(2*step);
  if(slope<.003f)continue;
  float dx=p.local.x-terrainEye.x,dy=p.local.y-terrainEye.y;
  float d=root(sq(dx*chartEast)+sq(dy));
  float opacity=mapLens||planet::airless()?1:1-mx(fog(d),sm(.48f,1,(sq(dx)+sq(dy))*sq(chartEdge())));
  float seams=sm(step,4*step,margin)*sm(N-1,N-5,mx(ab(i-N),ab(j-N)));
  float side=dot(norm({sx,sy,2*step}),sun)-sun.z;
  p.col=p.col*(1+seams*opacity*sm(.003f,.08f,slope)*(.34f*side-.02f));
 }
}
// The slope over 8 m at the corners of the nearer rings, where a cell is
// smaller than that, and over 16 m where they end. Rock and snow follow it
// instead of every triangle. The last of these rings passes on to the wider
// slope that far rings carry.
void ringLean(const Ring &r){
 const auto &at=r.at;
 if(at.level>cragLand::first||!cragLand::painted())return;
 const float step=at.step;
 // k corners make 4 m, reach is what the next ring looks at.
 const bool outer=at.level==cragLand::first-1;
 const int k=mx(1,int(4/step)),reach=outer?2*k:k,edge=N-reach;
 const float east=1/chartEast;
 auto slope=[=](float w,float e,float s,float n,int k){return 1+root(sq((e-w)*east)+sq(n-s))/(2*k*step);};
 // Every height once. Those in the hole are on the ring inside, where every
 // other corner is one of ours. Looking them all up again took a millisecond.
 static float z[73][73];
 const V inner=at.level>0?corner[at.level-1]:V{};
 const bool drawn=at.level>firstRing&&at.level<cragLand::first&&inner.z==.5f*step;
 // The hole is a square, the same rows and columns for every corner.
 int low[2]={N+1,N+1},high[2]={-N-1,-N-1};
 for(int i=-N;i<=N;i++){
  if(ab(at.cx+i*step-at.px)<at.hole){low[0]=mn(low[0],i);high[0]=i;}
  if(ab(at.cy+i*step-at.py)<at.hole){low[1]=mn(low[1],i);high[1]=i;}
 }
 auto inside=[&](int i,int j){return i>=low[0]&&i<=high[0]&&j>=low[1]&&j<=high[1];};
 for(int j=-N;j<=N;j++)for(int i=-N;i<=N;i++){
  float &q=z[j+N][i+N];
  if(!inside(i,j)){q=r.lattice[j+N][i+N].z;continue;}
  // Only the rim of the hole is looked at.
  if(mn(mn(i-low[0],high[0]-i),mn(j-low[1],high[1]-j))>=reach)continue;
  if(drawn){
   const int u=int((at.cx+i*step-inner.x)/inner.z+.5f),v=int((at.cy+j*step-inner.y)/inner.z+.5f);
   if(u>=0&&v>=0&&u<=2*N&&v<=2*N){q=::lattice[at.level-1][v][u].z;continue;}
  }
  q=terrainNode(at.level,at.ox+i,at.oy+j,step,false).z;
 }
 auto lean=[&](int i,int j)->float&{return at.grid[j+N][i+N].steep;};
 for(int j=-edge;j<=edge;j++)for(int i=-edge;i<=edge;i++)if(!inside(i,j)){
  float v=slope(z[j+N][i+N-k],z[j+N][i+N+k],z[j+N-k][i+N],z[j+N+k][i+N],k);
  const int far=mx(ab(i),ab(j));
  if(outer&&2*far>N)v=mix(v,slope(z[j+N][i+N-reach],z[j+N][i+N+reach],z[j+N-reach][i+N],z[j+N+reach][i+N],reach),sm(.5f*N,edge,far));
  if(at.level==cragLand::first)v=mix(v,lean(i,j),sm(4.4f*N,7*N,step*far));
  lean(i,j)=v;
 }
 if(at.level==cragLand::first)return;
 // The outermost corners agree with the next ring, the few before them lead
 // over to it.
 // Both rings have the same heights there. Only what lies beyond is new.
 auto parent=[&](int i,int j){
  auto tall=[&](int a,int b){
   return mx(ab(a),ab(b))<=N?z[b+N][a+N]:terrainNode(at.level+1,(at.ox+a)/2,(at.oy+b)/2,2*step,false).z;
  };
  return slope(tall(i-reach,j),tall(i+reach,j),tall(i,j-reach),tall(i,j+reach),reach);
 };
 for(int side=0;side<4;side++){
  const int o=side&1?N:-N,in=side&1?-1:1;
  auto on=[&](int t,int d)->float&{return side&2?lean(t,o+in*d):lean(o+in*d,t);};
  for(int t=-N;t<=N;t+=2)on(t,0)=side&2?parent(t,o):parent(o,t);
  for(int t=1-N;t<N;t+=2)on(t,0)=.5f*(on(t-1,0)+on(t+1,0));
 }
 for(int side=0;side<4;side++){
  const int o=side&1?N:-N,in=side&1?-1:1;
  auto on=[&](int t,int d)->float&{return side&2?lean(t,o+in*d):lean(o+in*d,t);};
  for(int t=-edge;t<=edge;t++)for(int d=1;d<reach;d++)on(t,d)=mix(on(t,0),on(t,reach),float(d)/reach);
 }
 for(int q=0;q<4;q++)for(int b=1;b<reach;b++)for(int a=1;a<reach;a++){
  const int x=q&1?N-a:a-N,y=q&2?N-b:b-N;
  lean(x,y)=.5f*(lean(q&1?N:-N,y)+lean(x,q&2?N:-N));
 }
}
// A bounded number of finer cells in each ring, the strongest crags first.
// The rest sink evenly, except beside a neighbouring ring, which must agree.
void ringCrags(const Ring &r){
 const auto &[level,ox,oy,step,cx,cy,px,py,hole,morph,collapse,grid,ex,ey]=r.at;
 if(level<cragLand::crags||level>cragLand::most||!cragLand::active())return;
 // Fewer on a slow computer, whose rings have fewer cells, and from high up,
 // where rivers need the room and few ridges stand against the sky.
 constexpr int bins=32;const int budget=260*N*N/1296*(1-.55f*sm(220,510,h));
 int found[bins+1]={};
 // Cells from either side of the ring.
 auto margin=[at=r.at](int i,int j){
  const float x=ab(at.cx+(i-N)*at.step-at.px),y=ab(at.cy+(j-N)*at.step-at.py);
  return mn((mx(x,y)-at.hole)/at.step,float(N-mx(ab(i-N),ab(j-N))));
 };
 for(int j=0;j<2*N;j++)for(int i=0;i<2*N;i++){
  if(ab(cx+(i-N+.5f)*step-px)<hole&&ab(cy+(j-N+.5f)*step-py)<hole)continue;
  float top=mx(mx(grid[j][i].crest,grid[j][i+1].crest),mx(grid[j+1][i].crest,grid[j+1][i+1].crest));
  if(top>0)found[int(mn(float(bins),1+top*(bins-1)))]++;
 }
 int k=bins,sum=0;
 while(k>0&&(sum+=found[k])<=budget)k--;
 if(!k)return;
 const float cut=float(k)/bins;
 for(int j=0;j<=2*N;j++)for(int i=0;i<=2*N;i++){
  float m=margin(i,j);if(m<0)continue;
  auto &p=grid[j][i];if(p.crest>0)p.crest=mx(0,p.crest-cut*sm(0,4,m))/(1-cut*sm(0,4,m)*.999f);
 }
}
// Returns the column to go on from.
int ringFaces(const Ring &r){
 const auto &[level,ox,oy,step,cx,cy,px,py,hole,morph,collapse,grid,ex,ey]=r.at;
 const float apron=swift()?guard*(1+mx(aspect,viewScale)):0;
 const bool craggy=level>=cragLand::crags&&level<=cragLand::most&&cragLand::active();
 for(int j=r.from;j<mn(r.to,2*N);j++)for(int i=r.left;i<mn(r.right,2*N);i++){
  float x=cx+(i-N+.5f)*step,y=cy+(j-N+.5f)*step;
  r.plain[j][i]=false;
  if(ab(x-px)<hole&&ab(y-py)<hole)continue;
  if(count>=r.pause)return i;
  Grid &a=grid[j][i],&b=grid[j][i+1],&c=grid[j+1][i],&e=grid[j+1][i+1];
  if(!radialTerrain&&params[145]!=1&&(a.p.z<-5*step-apron||ab(a.p.x)>a.p.z*aspect+step*9+apron||ab(a.p.y)>a.p.z*viewScale+step*9+apron))continue;
  const int rim=level==10?0:(i==0)|(i==2*N-1)<<1|(j==0)<<2|(j==2*N-1)<<3;
  if(regolith::active){groundFace(a,b,e);groundFace(a,e,c);}
  else if(bankMesh::refine(int(a.local.x)+int(terrainOrigin.x),int(a.local.y)+int(terrainOrigin.y),int(step)))
   bankMesh::draw(a,b,c,e,int(step),1,rim);
  else if(caveView::overlaps(int(a.local.x)+int(terrainOrigin.x),int(a.local.y)+int(terrainOrigin.y),int(step))&&step>1&&step>=caveView::span)
   bankMesh::draw(a,b,c,e,int(step),caveView::span,rim);
  else if(bankMesh::riverCell(x+terrainOrigin.x,y+terrainOrigin.y,step)&&count<r.room)
   bankMesh::river(a,b,c,e,int(step),rim);
  else{
   // Crags only rise above the plain cell, so what it hides stays hidden.
   r.plain[j][i]=true;
   if(craggy&&count<r.room&&cragLand::any(a,b,c,e))
    cragLand::draw(a,b,c,e,int(step),rim);
   else{groundFace(a,b,e);groundFace(a,e,c);}
  }
 }
 return r.right;
}
RingPlace ringPlace(int level,float morph,Grid (*grid)[73]){
 const float step=.5f*(1<<level);
 float limit=detailScale*float(170<<level);
 float collapse=level==firstRing&&level<5?sm(limit*.71f,limit,h):0;
 // Never add a half-cell to an absolute float. Rounding that midpoint
 // can select an uninitialised vertex inside the excluded rectangle.
 const auto p=ringCentre(level);
 int ox=evenCell(p.x,step),oy=evenCell(p.y,step);
 float cx=double(ox)*step-terrainOrigin.x,cy=double(oy)*step-terrainOrigin.y,px=0,py=0,hole=0;
 if(level>firstRing){
  const auto q=ringCentre(level-1);
  px=double(evenCell(q.x,step/2))*(step/2)-terrainOrigin.x;py=double(evenCell(q.y,step/2))*(step/2)-terrainOrigin.y;
  hole=N*step*.5f;
  // A centre that may move within this ring must meet its own detail.
  if(terrainBands::split&&(level==3||level==5))morph=mx(morph,N/2+1+p.slack);
 }
 return {level,ox,oy,step,cx,cy,px,py,hole,morph,collapse,grid,float(p.x-terrainOrigin.x),float(p.y-terrainOrigin.y)};
}
// Even a full lattice keeps fine relief longer at higher detail.
// Reserve the outer two cells for a complete morph to the parent.
float ringMorph(){return mx(N-12,N*.5f+2)+5*(detailScale-1);}
// The ground is refreshed after a set time or distance. A fast camera is then
// several cells on, so everything made ahead of time is made for that moment.
namespace terrainPace {
struct Refresh{double x,y;float time,life,reach;} last;
void refreshed(float life,float reach){last={double(X)+cameraTail.x,double(Y)+cameraTail.y,T,life,reach};}
float period(float speed){return speed<1?last.life:mn(last.life,last.reach/speed);}
// Seconds until the next one.
float next(float speed){
 const float gone=root(sq(float(double(X)+cameraTail.x-last.x))+sq(float(double(Y)+cameraTail.y-last.y)));
 float t=last.life-(T-last.time);
 if(speed>=1)t=mn(t,(last.reach-gone)/speed);
 return mx(t,0);
}
// The first refresh after a moment.
float after(float t,float speed){
 const float first=next(speed),each=mx(.004f,period(speed));
 return t<=first?first:first+each*__builtin_ceilf(mn((t-first)/each,1e6f));
}
}
#include "terrain-ahead.h"
// How far a refresh of the ground lets the camera travel in flight.
float landReach(){return 1.55f*refreshStride();}
// The finest ring that is worth drawing.
int finestRing(){
 int level=0;
 const float resolution=detailScale*regions::lens(X,Y);
 while(level<5&&h>=resolution*float(170<<level))level++;
 // A fast camera crosses the smallest rings in a few frames, or leaves them
 // behind before they are renewed. Their corners would be most of the work and
 // hardly be seen.
 static int passed;
 if(!swift())return passed=0,level;
 const float speed=ab(params[129]),travel=mx(mn(landReach(),.85f*speed),.15f*speed);
 auto left=[&](float far){int l=0;while(l<2&&.375f*N*(1<<l)<far)l++;return l;};
 passed=mn(mx(passed,left(.8f*travel)),left(travel));
 return mx(level,passed);
}
void terrain(bool streaming=false){
 ++bankMesh::frame;
 landing::anchor();
 N=quick?18:params[144]==2?24:params[144]==1?36:30;
 // Keep adjacent clipmap rings aligned at even vertex indices. Both
 // planetary caches fit at most 73 samples across with interpolation.
 float size=mn(36,mx(18,N*rangeScale));
 size=detailScale>1?mix(size,36,(detailScale-1)/.8f):size*detailScale;
 N=int(mn(36,mx(18,2*fl(.5f+size*.5f))));
 const float morph=ringMorph();
 // Retire subpixel rings as the camera climbs. Morph the last fine
 // vertices onto their parent before letting the parent fill the centre.
 firstRing=finestRing();
 caveView::begin();
 // A whole-metre local origin also keeps the hole comparisons exact
 // at fractional camera positions near the village.
 int stop=terrainBands::begin(streaming);
 if(stop==11)terrainOrigin={fl(X),fl(Y),0};
 terrainEye=(eye-terrainOrigin)+cameraTail;
 if(stop>cragLand::joint+1)cragLand::horizon=cragLand::here();
 for(int level=firstRing;level<stop;level++){
  if(streaming)terrainBands::mark(level);
  Ring r={ringPlace(level,morph,grid),lattice[level],plain[level],0,2*N+1,CAP-270000};
  corner[level]={r.at.cx-N*r.at.step,r.at.cy-N*r.at.step,r.at.step};
  ringNodes(r);ringLean(r);ringCrags(r);++drawnGround[level];
  if(level>=6&&(!planet::id||(planet::airless()&&!(gpu&&planet::pitted()))))ringShade(r);
  ringFaces(r);
 }
 radialTerrain=false;
}
#include "terrain-warm.h"
namespace strata {void mesh();}
#include "masonry.h"
V axisX={1,0,0},axisY={0,1,0},origin,axisZ={0,0,1};
float fade=0,detail=1;
int crowdLOD=0;
// Decorative solids use fewer rings only at small screen sizes.
bool smallProp(V p,float radius){
 return !walkTrees::baking&&!completeRig&&guard>0&&quick&&!shadowPass&&!crowdLOD&&
        dot((eye-modelTile)-p,(eye-modelTile)-p)>sq(radius*fov*.155f*detailScale);
}
float rollBody=0,foldBody=0,flail=0;
void space(V p,float heading,float k,float d){
 float a=cos1(heading),b=sin1(heading);
 axisX={k*a,k*b,0};axisY={-k*b,k*a,0};axisZ={0,0,k};
 origin=p-modelTile;fade=fog(d);
 if(rollBody!=0){
  V side=axisY,top=axisZ;
  axisY=side*cos1(rollBody)+top*sin1(rollBody);
  axisZ=top*cos1(rollBody)-side*sin1(rollBody);
  origin=origin+(top-axisZ)*.62f;
 }detail=sm(74,12,d);
}
V pos(float a,float b,float z){return origin+axisX*a+axisY*b+axisZ*z;}
U tint(V col,float l){return pack(mix(light(col,l),haze,fade));}
void surface(V a,V b,V c,V col){
 if(walkTrees::baking){walkTrees::triangle(a,b,c,col);return;}
 V n=norm(cross(b-a,c-a));
 float k=sat(dot(n,sun)*.78f+.2f+n.z*.18f);
 face(a,b,c,tint(col,k));
}
// Bodies, gloves and hand tools are lit at their vertices. Buildings, trees
// and timber keep one tone per face. Only the rigs open this scope.
bool supple=false;
// Round the outline of a part that fills enough of the screen to show corners.
int rounder(V p,float r,int n){
 if(crowdLOD||quick||n<5||n>9||params[144]==2)return n;
 V d=(eye-modelTile)-p;
 return dot(d,d)<sq(r*fov*.055f)?n+(n<7?3:2):n;
}
struct Supple {bool old=supple;Supple(){supple=true;}~Supple(){supple=old;}};
U sheen(V n,V col){return tint(col,sat(dot(n,sun)*.78f+.2f+n.z*.18f));}
// A model point with its projection, so shared corners are transformed once.
struct Corner {V p,cam;U ink;bool away;};
Corner bead(V p,U ink){return {p,shadowPass||grove::bend?V{}:modelCam(p),ink,false};}
// The far side of a closed limb is never seen. Mark corners that face away,
// with a margin for the curve between them, and skip those triangles. Only
// residents and crew open this scope. Animals and the player keep every face.
bool nearSide=false;
struct NearSide {bool old=nearSide;NearSide(){nearSide=true;}~NearSide(){nearSide=old;}};
Corner bead(V p,U ink,V n){
 Corner q=bead(p,ink);
 if(nearSide&&!shadowPass&&!grove::bend&&!completeRig&&guard<=0){
  V d=eye-modelTile-p;float a=dot(n,d);q.away=a<0&&a*a>.02f*dot(d,d);
 }
 return q;
}
void soft(const Corner &a,const Corner &b,const Corner &c){
 if(a.away&&b.away&&c.away)return;
 if(shadowPass||grove::bend){
  V x=a.p,y=b.p,z=c.p;
  if(grove::bend){x=grove::rotate(x);y=grove::rotate(y);z=grove::rotate(z);}
  if(shadowPass)castFace(x,y,z,modelTile);
  else tri(modelCam(x),modelCam(y),modelCam(z),a.ink,b.ink,c.ink);
  return;
 }
 tri(a.cam,b.cam,c.cam,a.ink,b.ink,c.ink);
}
#include "kept.h"
#include "body-chip.h"
void rod(V a,V b,float r,float end,V col,int n=5,bool structural=false){
 if(crowdLOD){if(crowdLOD>1&&r<.021f)return;n=3;}
 else if(!structural&&n>3&&smallProp(a,mx(r,end)))n=3;
 V f=norm(b-a),l=norm(cross(f,ab(f.z)>.92f?V{0,1,0}:V{0,0,1})),t=cross(f,l);
 if(supple&&n!=4&&!structural&&!walkTrees::baking){
  n=rounder(a,mx(r,end),n);
  if(bodyChip::open()&&n<bodyChip::sizes){bodyChip::tube(a,b,l,r,end,col,n);return;}
  V d=b-a,slope=f*((r-end)/mx(.0001f,root(dot(d,d))));
  Corner p,q;
  for(int i=0;i<=n;i++){
   V v=l*cos1(TAU*i/n)+t*sin1(TAU*i/n);
   U ink=sheen(norm(v+slope),col);
   Corner x=bead(a+v*r,ink),y=bead(b+v*end,ink);
   if(i){soft(p,x,q);if(end>0)soft(q,x,y);}
   p=x;q=y;
  }
  return;
 }
 V p=a+l*r,q=b+l*end;
 for(int i=1;i<=n;i++){
  V v=l*cos1(TAU*i/n)+t*sin1(TAU*i/n);
  V x=a+v*r,y=b+v*end;
  surface(p,x,q,col);if(end>0)surface(q,x,y,col);
  p=x;q=y;
 }
}
void oval(V a,V size,V col,int n=7){
 if(crowdLOD){
  if(crowdLOD>1&&mx(size.x,mx(size.y,size.z))<.095f)return;
  n=crowdLOD>1?4:5;
 }else if(n>5&&smallProp(a,mx(size.x,mx(size.y,size.z))*root(dot(axisX,axisX))))n=5;
 if(supple&&!walkTrees::baking)n=rounder(a,mx(size.x,mx(size.y,size.z))*root(dot(axisX,axisX)),n);
 V l=axisX*size.x,t=axisY*size.y,u=axisZ*size.z;
 V prev[5]={};int rows=n>=7?5:3;
 if(supple&&!walkTrees::baking&&bodyChip::open()&&n<bodyChip::sizes){bodyChip::oval(a,size,l,t,u,col,n);return;}
 if(supple&&!walkTrees::baking){
  V nx=axisX*(1/size.x),ny=axisY*(1/size.y),nz=axisZ*(1/size.z);
  Corner band[6]={};
  for(int i=0;i<=n;i++){
   float c=cos1(TAU*i/n),s=sin1(TAU*i/n);
   V dir=l*c+t*s,out=nx*c+ny*s;Corner last={},old={};
   for(int j=0;j<=rows;j++){
    float b=PI*j/rows-PI*.5f,w=cos1(b),h=sin1(b);
    Corner q=bead(a+dir*w+u*h,sheen(norm(out*w+nz*h),col));
    if(i&&j){
     if(j>1)soft(old,last,q);
     if(j<rows)soft(old,q,band[j]);
    }
    old=band[j];band[j]=last=q;
   }
  }
  return;
 }
 for(int i=0;i<=n;i++){
  V dir=l*cos1(TAU*i/n)+t*sin1(TAU*i/n),p=a-u,old=p;
  for(int j=1;j<=rows;j++){
   float b=PI*j/rows-PI*.5f;
   V q=a+dir*cos1(b)+u*sin1(b);
   V corner=prev[j-1];
   if(i){
    if(j>1)surface(old,p,q,col);
    if(j<rows)surface(old,q,corner,col);
   }
   prev[j-1]=q;old=corner;p=q;
  }
 }
}
#include "figure.h"
#include "toolkit.h"
// An overhead block is never the floor for a hoof or a shadow. Resolve
// against the body's own support plane and cap leg reach at discontinuities.
float supportAt(float x,float y,float z,float reach){
 float floor=footing(x+modelTile.x,y+modelTile.y,z+reach);
 return mx(z-reach,mn(z+reach,floor));
}
namespace woodland { extern "C" float rockTread(double,double,float); }
float legSupport(float x,float y,float z,float reach){
 float floor=supportAt(x,y,z,reach);
 double a=x+modelTile.x,b=y+modelTile.y;
 if(sq(a-X)+sq(b-Y)>sq(30)||crowdLOD)return floor;
 return woodland::rockTread(a,b,floor);
}
// The same for a whole boot. A sole does not hang over an edge or cut through
// one, and a boot in the air looks ahead, so it is up before it gets there.
float bootSupport(V boot,V ahead,float z,float reach,float swing,float d){
 const float here=legSupport(boot.x,boot.y,z,reach);
 if(d>16)return here;
 auto edge=[&](float t){
  const float up=legSupport(boot.x+ahead.x*t,boot.y+ahead.y*t,z,reach)-here;
  return up*sm(.04f,.10f,up); // a slope is no edge
 };
 float up=mx(edge(.17f),edge(-.11f));
 if(swing>.01f)up=mx(up,edge(.36f)*sm(0,.4f,swing));
 return here+up;
}
// Render-only secondary motion. Detect a drop in the actual support
// plane, ease the body down under gravity, then compress on contact.
// Never carry springs across teleports, pose ID reuse or long frame gaps.
struct Landing {
 U key;float at,x,y,z,lift,speed,impact;
};
Landing landings[2048];
float catchStep(U id,float x,float y,float z,float k,float d){
 if(foldBody||d>45||k<.025f)return 0;
 Landing &p=landings[(id*2654435761u)>>21];
 float dt=T-p.at;
 if(p.key!=id||dt<0||dt>.24f||sq(p.x-x)+sq(p.y-y)>sq(4*k+.6f)||ab(p.z-z)>3*k)
  p={id,T,x,y,z};
 if(T>p.at){
  float drop=p.z-z;
  p.impact*=mx(0,1-10*dt);
  if(drop>k*.038f||p.lift>0){
   p.speed+=9.81f*dt;
   p.lift=mn(k*.57f,p.lift+drop-p.speed*dt);
   if(p.lift<=0){p.lift=0;p.impact=sat(p.speed*.34f);p.speed=0;}
  }
  p.at=T;p.z=z;p.x=x;p.y=y;
 }
 origin.z+=p.lift-.128f*k*p.impact;
 return p.impact;
}
bool hallPass=false;
void contact(float x,float y,float w,float len,float d,float z,V col,bool character=false){
 if(foldBody>0)return;
 if(params[145]==3||hallPass||shadowPass||d>92||h>45)return;
 // Soft contact under moving feet. Use the rig heading so the long
 // axis follows a turn. Sample ground colour once, never per vertex.
 if(character){
  float detail=sm(32,16,d);
  V floor=mix(col*1.7f,rgb(0xbad3ee),winterCover(x,y));
  if(crowdLOD<2&&detail>0&&ab(z-terrainZ(x,y))<.18f)
   floor=mix(floor,colorAt(x,y,z,0,0).lit(),detail);
  U core=pack(mix(floor*V{.42f,.46f,.55f},haze,fade));
  U rim=pack(mix(floor*V{.94f,.96f,.99f},haze,fade));
  x-=modelTile.x;y-=modelTile.y;
  V f=norm(axisX),center=modelCam({x,y,z+.027f});
  float reach=mn(.38f,.065f+w*.28f);
  V prev={},first={};
  for(int i=0;i<=11;i++){
   float u=w*cos1(i*TAU/11),v=len*sin1(i*TAU/11);
   float a=x+f.x*u-f.y*v,b=y+f.y*u+f.x*v;
   V next=i==11?first:modelCam({a,b,supportAt(a,b,z,reach)+.018f});
   if(i==0)first=next;
   else tri(center,prev,next,core,rim,rim);
   prev=next;
  }
  return;
 }
 x-=modelTile.x;y-=modelTile.y;
 V c={x,y,z+.034f};
 float reach=mn(.38f,.065f+w*.28f);
 V a={x+w,y,supportAt(x+w,y,z,reach)+.025f};
 U dark=pack(mix(col,haze,fade));
 for(int i=1;i<=11;i++){
  float u=x+w*cos1(i*TAU/11),v=y+len*sin1(i*TAU/11);
  V b={u,v,supportAt(u,v,z,reach)+.032f};
  face(c,a,b,dark);a=b;
 }
}
namespace batches{extern bool live;extern int dynamicStart;void pickScene();}
#include "interaction.h"
namespace casts {bool has(int t);int skin(int t);V tone(int t);}
#include "bonds.h"
// Bake a small rig-aligned material coordinate into the dynamic colour
// stream. RGB retains 6 bits per component. No new draw or texture atlas.
namespace encounter{extern float fatigue;}
#include "animal-care.h"
namespace beasts{bool has(int);}
// Creatures that arrive as data (recipe.h).
void coat(int start,int type,float x,float y,float z,float yaw,float size,U id,float sleep=0,U contactId=0){
 if(size<=.025f)return;
 const bool cast=casts::has(type);
 if(beasts::has(type)||cast)sleep=0; // It folds its own legs under.
 // Butterflies, sharks, rays, catfish, whales, eels, squid, jellies, frogs, insects and
 // spiders have neither fur, feathers nor scales, so nothing is printed on them.
 const bool bare=type==11||type==12||type==23||type>=27&&type<=34||type==39||type==40||type>=45&&type<=56||type>=74&&type<=99||type>=140&&type<=143;
 bool texture=gpu&&!bare&&(!cast||casts::skin(type)<3)&&sq(x-X)+sq(y-Y)<=sq(31);
 // Use the encounter ID on both sides of adoption. Alter lateral build
 // and coat tone very slightly without changing reach, height or stride.
 float width=(rand1(id+211)-.5f)*.105f;
 float tone=.93f+.13f*rand1(id+198),warmth=(rand1(id+902)-.5f)*.085f;
 U category=cast?casts::skin(type)==1?2:casts::skin(type)==2?3:0:(type>=27&&type<=58||type==12||type==24)?1:
  type>=59&&type<=97||type==139?2:(type>=10&&type<=11||type>=21&&type<=23||type>=123&&type<=132)?3:0;
 float a=cos1(yaw),b=sin1(yaw);
 V anchor=toCam({x,y,z})+projectRay(geographic(modelTail)),dir=projectRay({a,b,0}),side=projectRay({-b,a,.0f}),top=projectRay({0,0,1});
 // Match the rig's roll about its torso before projecting markings,
 // individual build and coat coordinates. Keep all three in body space.
 if(rollBody){
  V lateral=side*cos1(rollBody)+top*sin1(rollBody);
  V vertical=top*cos1(rollBody)-side*sin1(rollBody);
  anchor=anchor+(top-vertical)*(.62f*size);
  side=lateral;top=vertical;
 }
 float scale=1.f/size;
 U key=contactId?contactId:id;
 care::Pose pose(key,size,top);
 if(bodyChip::wearing>=0){
  auto &q=bodyChip::skins[bodyChip::wearing];
  q={anchor,width,dir,id?tone:0,side,warmth,top,size,pose.active?pose.chest:V{},float(pose.active),pose.active?pose.head:V{},encounter::fatigue,
     sleep>.001f?sleep*(1+.03f*sin1(2.1f*T+id%17)):0,float(category),float(texture)};
 }
 for(int i=start;i<count;i++){
  auto &p=verts[i];V delta=p.p-anchor;
  if(id){
   p.p=p.p+side*(width*dot(delta,side));
   V c={float(p.c&255)*(tone+warmth),float(p.c>>8&255)*tone,float(p.c>>16&255)*(tone-warmth)};
   p.c=(p.c&0xff000000)|(pack(c)&0xffffff);
  }
  if(pose.active){
   float weight=sm(.06f,.58f,dot(delta,top)*scale);
   float neck=sm(.23f,.93f,dot(delta,dir)*scale);
   p.p=p.p+(pose.chest+pose.head*neck)*weight;
  }
  if(encounter::fatigue>.001f){
   V c={float(p.c&255),float(p.c>>8&255),float(p.c>>16&255)};
   p.c=pack(mix(c,V{.92f,.89f,.75f}*dot(c,V{.3f,.58f,.12f}),.74f*encounter::fatigue));
  }
  if(sleep>.001f){
   float height=dot(delta,top),neck=sm(.12f,.7f,dot(delta,dir)*scale);
   float tuck=mn(mx(0,height)*.52f,size*(.26f+.16f*neck));
   p.p=p.p-top*(tuck*sleep*(1+.03f*sin1(2.1f*T+id%17)));
  }
  if(!texture)continue;
  float l=dot(delta,dir)*scale,s=dot(delta,side)*scale,h=dot(delta,top)*scale;
  U u=U(mx(0,mn(63,32+l*15+s*3))),v=U(mx(0,mn(31,(category==1?16:7)+h*10+s*6)));
  U bits=u+64*v+2048*category;
  p.c=(p.c&0xfcfcfc)|((bits&3)<<0)|((bits&12)<<6)|((bits&48)<<12)|((80+(bits>>6))<<24);
 }
 care::marks(start,key,false,anchor,dir,side,top,size);
 if(care::bandage(id)&&!shadowPass)care::wrap(start,anchor,dir,size*.105f);
}
#include "winter.h"
// Drops, flakes and sparks: small things that move on by themselves with every
// picture. They carry vertex code 63, glow like code 64, and are drawn unmixed
// (`moving` in alpine.js), so that upscale.js can tell them from all else.
namespace fleeting{
 constexpr int most=24;
 int range[2*most],n;
 void add(int from,int to){if(to<=from||n==most)return;range[2*n]=from;range[2*n+1]=to;n++;}
}
// Range i of this frame begins at fleeting(2*i) and ends at fleeting(2*i+1), -1 after the last.
API(fleeting) int fleetingRange(int i){return i>=0&&i<2*fleeting::n?fleeting::range[i]:-1;}
#include "storms.h"
#include "christmas.h"
#include "seismic.h"
#include "event-view.h"
#include "fleet-view.h"

#include "rooms.h"
#include "keeps.h"
namespace framewood {struct Timber;}
namespace greens {bool live;int current;bool cushion(const framewood::Timber &q);} // public/plants.js draws the crops (greens.h)
#include "conservatory.h"
#include "commons-view.h"
#include "metro-view.h"
#include "quarter-view.h"
#include "road-view.h"
#include "woodcut.h"
#include "succession.h"
#include "grazing.h"
#include "canopy.h"
struct Fir{float x,y,h;};
namespace stand {
extern bool live;
void draw(float x,float y,float ht,U id,int kind,float d,float z,bool stump);
bool shade(Fir,U,float);
}
// The retained forest is a plain list of triangles. Write how high each corner
// sits in its tree into the spare byte of its colour, in metres from code 208,
// so the surface shader can bend a whole stand in the wind of a blast.
struct Rooted {
 int start;V up;float foot;bool on;
 Rooted(float z):start(count),on(gpu&&cachedGrove&&!shadowPass&&!walkTrees::baking&&!stand::live){
  if(!on)return;
  V o=modelCam({0,0,0}),a=modelCam({0,0,1});
  up=a-o;foot=dot(o,up)+z;
 }
 ~Rooted(){
  if(on)for(int i=start;i<count;i++){
   auto &v=verts[i];
   if((v.c>>24)==255)v.c=(v.c&0xffffff)|(U(208.5f+mx(0,mn(46,dot(v.p,up)-foot)))<<24);
  }
 }
};
void pineModel(float x,float y,float ht,U id,float ground=-1e8f,bool stump=false,float transition=0,const history::Fate *fallen=nullptr){
 const bool moved=grove::laid>=0;
 float d2=moved?sq(grove::laid):sq(x-X)+sq(y-Y);
 if(d2>sq(treeReach()))return;
 float d=root(d2),z=ground==-1e8f?terrainZ(x,y):ground;
 const bool bake=walkTrees::baking;
 if(!bake&&!grove::bend&&!shadowPass&&!visible({x,y,z+ht*.48f},ht*.9f+d*.068f))return;
 if(!bake&&!moved&&(modified(fl(x),fl(y))||(hollows::near(x,y)&&rockCover(x,y)<=0)))return;
 Rooted rooted(z);
 float soilHeight=z;
 const auto fate=bake||fallen?history::Fate{}:history::tree(x,y);
 // Dry wood without leaves: burnt, long down, or withered since a blast.
 const bool charred=!bake&&(fallen?fallen->charred||fallen->laid>10:fate.dead&&(fate.withered<0||fate.withered*pace(id)>=20));
 if(!bake&&!shadowPass&&(d<610||(compact&&z>42)))z=mix(z,groundAt(x,y),compact&&z>42?1:sm(610,395,d));
 if(shadowPass)d=15;
 int kind=bake?walkTrees::species:treeKind(x,y,ht,id,soilHeight);
 if(!bake&&!kind&&!stump&&!history::charred(x,y))winter::ornaments(x,y,z,ht,id,d);
 if(stand::live&&gpu&&!bake){
  if(stump||grove::bend||!shadowPass||!stand::shade({x,y,ht},id,z))stand::draw(x,y,ht,id,kind,d,z,stump);
  return;
 }
 // Generate rings, cuts and foliage in local metres. Adding the radius
 // to a planet coordinate first can round a whole trunk onto one plane.
 LocalRig rig;
 const float u=x-modelTile.x,v=y-modelTile.y;
 if(grove::bend)grove::pivot=grove::pivot+(rig.oldTile-modelTile);
 // Without a graphics card the stem is tilted here, as one rigid piece.
 struct Swayed {bool on=false;~Swayed(){if(on)grove::bend=false;}} swayed;
 if(!gpu&&weather::shocks.count>0&&!bake&&!stump&&!shadowPass&&!grove::bend){
  V lean=weather::shockLean(x,y);
  float a=root(dot(lean,lean));
  if(a>.02f){
   swayed.on=grove::bend=true;grove::pivot={u,v,z};grove::dir=lean*(1/a);grove::restShift={};
   grove::sine=sin1(.8f*a);grove::cosine=cos1(.8f*a);
  }
 }
 if(!bake&&!stump&&(charred||succession::snag(id,x,y))){
  // The previous tree's haze must not bleach this one.
  fade=fog(d);
  // Crushed wood that is rotting is brown, burnt wood black, and what died
  // standing has the same bark as on the graphics card.
  const bool brown=fallen?!fallen->charred:fate.withered>=0,black=fallen?fallen->charred:fate.dead&&!brown;
  const V aged=succession::deadwood(id,mx(0,succession::deadFor(id,x,y)))*.74f;
  const V stem=black?rgb(0x352723):brown?rgb(0x75593f):aged,limb=black?rgb(0x473630):brown?rgb(0x86694b):aged*1.12f;
  V a={u,v,z},b=a+V{0,0,.62f*ht};
  // Dead wood takes the axe like living wood: the same wound, and the same
  // clean break when it comes down.
  if(grove::severed||grove::cutLayers(x,y))grove::trunk(a-V{0,0,.08f},b,.029f*ht,.009f*ht,stem,8,z,d);
  else rod(a,b,.029f*ht,.009f*ht,stem,8);
  for(int j=0;j<4;j++){
   if(grove::severed&&(.24f+j*.075f)*ht<grove::atHeight(x,y))continue;
   float t=j*2.4f+rand1(id)*TAU;
   V arm=a+V{0,0,(.24f+j*.075f)*ht};
   rod(arm,arm+V{cos1(t),sin1(t),.8f}*(ht*.13f),.013f*ht,.004f*ht,limb);
  }
  return;
 }
 // Use the shape, turn and snow of the shared model this tree stands in
 // for. The first cut must not turn it or change a single branch.
 const bool twin=!bake&&walkTrees::enabled&&(stump||grove::bend||grove::severed||grove::cutLayers(x,y));
 const U look=twin?walkTrees::model(kind*walkTrees::variants+walkTrees::variant(id)):id;
 const float turn=twin?walkTrees::turn(id):0,girth=grove::girth(x,y,ht);
 grove::Shaped shaped;
 if(twin){
  grove::stem={u,v,z};grove::tall=ht;grove::inner=girth;grove::broad=variation::spread(id);
 }
 // The second bake keeps the very same branch tiers, seed and root.
 // Omit bark ridges, root flares and fine sprays at this scale.
 if(bake&&walkTrees::reduced)d=kind?110*treeScale():36*detailScale;
 if(kind){grove::shaped=twin;canopy(kind,x,y,z,ht,d,id,stump,transition,look,turn);return;}
 // A low-poly crown occupies the same location all the way into the haze.
 // The inner branch tiers overlap it as they unfold with proximity.
 // A giant shows from as much farther away as it is larger.
 const float large=mx(1,ht/18);
 float lod=d/detailScale/large,alt=h/detailScale/large;
 float outer=treeCover(d);
 // Let the same silhouette take over before branchlets become subpixel.
 float from=quick?76:compact?142:225,to=quick?155:compact?260:423;
 float outerScale=outer*mx(sm(from,to,lod),sm(80,360,alt));
 float mantle=bake?0:winterCover(x,y,soilHeight);
 if(!stump&&outerScale>.001f&&!weather::bare(x,y)){
  float w=ht*.181f*outerScale*variation::spread(id);
  V top={u,v,z+ht*.92f*outerScale},base={u,v,z-ht*.19f};
  // Rotate and break up the skirt of each far pine so looking down
  // over a slope never turns the forest into a grid of square pyramids.
  float phase=TAU*rand1(id+10);
  V dark=mix(treeLeaf(0,id,x,y,soilHeight)*.82f,rgb(0xc6e3f6),mantle*.35f);
  float mist=fog(root(d2+sq(z-Z)));
  U one=pack(mix(dark*.75f,haze,mist)),two=pack(mix(dark*1.32f,haze,mist));
  V previous={};
  for(int j=0;j<=7;j++){
   int i=j%7;
   float a=phase+TAU*i/7;
   V edge=base+V{cos1(a),sin1(a),0}*(w*(.89f+.19f*rand1(id+182+i)));
   if(j)face(top,previous,edge,(edge.x+previous.x-2*u)>0?two:one);
   previous=edge;
  }
 }
 float end=quick?192:compact?300:585;
 if(lod>=end||alt>=570)return;
 float far=sm(end,quick?93:compact?168:290,lod)*sm(570,195,alt);
 float canopy=sm(quick?110:204,54,lod)*(1-.56f*transition),close=sm(quick?64:105,30,lod)*(1-transition);
 // Keep the branch tips at their original span in both resident models.
 if(bake)close=1;
 float trunk=ht*.017f*far*girth;
 fade=mix(fog(d),.25f,1-far);
 V bark=rgb(grove::redwood(ht)?0x863f2a:treeBark(0));
 V col=treeLeaf(0,id,x,y,soilHeight);
 if(twin){col=mix(col,rgb(0xe4f5ff),.29f*mantle);mantle=0;}
 // Collapse fine branches inside the distant crown.
 z-=ht*(1-far);
 if(lod>90)z-=sm(90,330,lod)*ht*.18f;
 const float phase=rand1(look+10)*TAU+turn;
 if(twin)grove::roots=phase;
 V base={u,v,z-.44f-d*.005f},apex={u,v,z+ht};
 grove::trunk(base,apex,trunk*1.31f,.013f,bark,d>100?3:6,z,d,stump);
 if(!bake&&!stump&&!grove::severed&&d<58&&h<36)contact(x,y,trunk*2.9f,trunk*2.4f,d,z,rgb(0x35351b));
 grove::roots=-.14f;
 if(lod<35&&!stump&&!grove::severed&&!shadowPass&&(bake||!grove::cutLayers(x,y))){
  float g=sm(35,18,lod);
  for(int j=0;j<5;j++){
   float a=1.257f*j+phase;
   V v={cos1(a),sin1(a),0},p={base.x,base.y,z};
   rod(p+v*(.67f*trunk)+V{0,0,trunk*3*g},p+v*(2.52f*trunk*g)-V{0,0,trunk*.5f},.57f*trunk*g,.28f*trunk*g,bark*.79f,5);
  }
 }
 if(stump||(!bake&&weather::bare(x,y)))return;
 // Ridges sit on the actual tapered trunk. The notch renderer owns
 // wounded wood so raised strips never bridge an axe cut.
 if(lod<15&&!shadowPass&&!grove::bend&&(bake||!grove::cutLayers(x,y))){
  float amount=sm(15,7,lod);
  for(int i=0;i<52;i++){
   float a=phase+i*2.4f,b=.045f+.37f*rand1(look+i+253);
   V n={cos1(a),sin1(a),0},side={-n.y,n.x,0};
   auto at=[&](float t){return mix(base,apex,t)+n*(mix(trunk*1.31f,.013f,t)+.002f);};
   V l=at(b),r=at(b+.08f*rand1(look+102+i)),p=mix(l,r,.47f)+n*.004f;
   V width=side*(amount*trunk*(.03f+.062f*rand1(look+50+i)));
   V col=bark*(i%2?.64f:1.29f);
   surface(l,p+width,r,col);surface(l,r,p-width,col);
  }
 }
 grove::shaped=twin;
 for(int tier=0;tier<7-grove::trim*2;tier++){
  float ratio=tier/7.f;
  float growth=tier%2==1?canopy:tier==0||tier==4?sm(345,196,lod):1;
  if(growth<.002f)continue;
  float bottom=(grove::giant(ht)?.42f+.52f*ratio:.19f+.42f*(1-variation::depth(look))*(1-ratio)+.678f*ratio+.027f*rand1(look+33+tier))*ht;
  float span=ht*variation::spread(look)*(.199f-.158f*ratio)*(.91f+.22f*rand1(look+tier))*growth*far;
  V peak={u,v,z+bottom+ht*mn(1-bottom/ht,.285f-ratio*.102f)};
  int sides=(quick&&lod>75)||(compact&&lod>112)?5:5+int((look+tier)%3);
  V first={},prev={},edge={};
  V under={u,v,z+bottom+ht*.026f};
  for(int i=0;i<=sides*2;i++){
   int j=i%(sides*2);
   float a=phase+2.4f*tier+TAU*j/(sides*2);
   float length=span*(.89f+rand1(look+182*tier+j)*.31f)*(j&1?.54f:1.f);
   V dir={cos1(a),sin1(a),0};
   V tip=V{u,v,z+bottom+ht*(j&1?.03f:-.023f*rand1(look+j+28))}+dir*length;
   if(i){
    V k=col*(.78f+.39f*ratio+.26f*rand1(look+i+tier*12));
    if((tier+int(look%3))%3==0)k=mix(k,rgb(0xe4f5ff),.88f*mantle);
    surface(prev,tip,peak,k);
    if(bake)walkTrees::triangle(under,tip,prev,k*.56f);else face(under,tip,prev,tint(k*.56f,0));
   }
   if(!(j&1)&&i&&close>.001f){
    V mid=tip+dir*(-length*.19f)+V{0,0,ht*.069f*close};
    V left={dir.y*length*.21f*close,-dir.x*length*.21f*close,0};
    V out=tip+dir*(length*.22f*close);
    surface(out,tip-left,mid,col*1.12f);surface(tip+left,out,mid,col*.88f);
    if(lod<26&&tier<4&&!shadowPass){
     // Dark interior branches and brighter, forked sprays at their tips.
     V stem=under+V{0,0,span*.15f};
     rod(stem,tip,.19f*trunk,.025f*trunk,bark,3);
     float growth=sm(26,11,lod);
     for(int s=-1;s<=1;s+=2)for(int j=0;j<3;j++){
      V v=left*(s*growth);
      V p=mix(mid,tip,.3f*j),q=p+v*(1.31f-.24f*j)+dir*(length*.16f*growth);
      V c=p+v*.53f+V{0,0,length*.085f*growth};
      V needles=col*(1.28f+.33f*rand1(look+i*7+j));
      if(tier%3==1)needles=mix(needles,rgb(0xc2e6fc),mantle*.83f);
      surface(p,q,c,needles);
      surface(c,q,p+dir*(length*.27f),needles*.84f);
     }
    }
    if(close>.01f&&!(bake&&walkTrees::reduced)){
     V tuft=mid+V{0,0,ht*.041f*close},stem=mid-dir*(length*.19f);
     surface(mid+left,mid-left,tuft,col*1.43f);surface(mid-left,stem,tuft,col);
    }
   }
   prev=tip;
  }
 }
}
// Trees that were planted one by one. Whoever needs them asks `planted` below,
// or `woodland::every` for all the trees around a place, so a tree added here
// is drawn, solid, cut, burnt and landed on without another line. A row is
// the grown tree, its identity (its look), and whether it is brought in for
// the winter lights only. Those are always the same size.
struct Planted {Fir tree;U id;bool winter;};
constexpr Planted plantings[]={
 {{-11,13,17},hash(0)},
 {{-10,8,14},hash(991)},
 {{-19,10,11},hash(1982)},
 {{-18,21,13},hash(2973)},
 {{18,22,14},hash(3964)},
 {{21,16,17},hash(4955)},
 {{-28,39,15},hash(5946)},
 {{-15,54,14},hash(6937)},
 {{-12,59,9},hash(7928)},
 {{22,60,19},hash(8919)},
 {{-6,56,6},hash(9910)},
 {{8,73,8},hash(10901)},
 {{-26,-11,11},hash(11892)},
 {{15,-24,16},hash(12883)},
 {{-24,-25,15},hash(13874)},
 {{11,10,12},hash(14865)},
 {{-27,18,14},hash(15856)},
 {{26,35,13},hash(16847)},
 {{-6.18f,11.8f,7.42f},12,true},{{6.18f,11.8f,7.42f},24,true},
};
constexpr int plantingCount=sizeof(plantings)/sizeof(Planted);
Fir grown[plantingCount];
void ageGrove(){
 for(int i=0;i<plantingCount;i++){
  auto &p=plantings[i];grown[i]=p.tree;
  if(!p.winter)grown[i].h*=succession::treeScale(p.id,p.tree.x,p.tree.y);
 }
}
// Calls visit(tree, id, row) and stops when it returns true.
template<class Visit> bool planted(Visit visit){
 for(int i=0;i<plantingCount;i++)
  if(!(plantings[i].winter&&params[131])&&visit(grown[i],plantings[i].id,i))return true;
 return false;
}
API(solarSeason) void solarSeason(float decl,float delayed){
 if(climate::enabled&&decl==climate::declination&&delayed==climate::lagged)return;
 climate::orbit(decl,delayed);
 ++grove::treeStamp;stored=false;
}
API(natureDate) void natureDate(int day){
 if(regions::day==day&&grown[0].h)return;
 regions::day=day;
 ages::flow();
 ageGrove();
 tracks::heal();
 ++grove::treeStamp;stored=false;
}
// Rivers keep their first day's courses unless the world opts in.
API(riversAge) float riversAge(int on){
 if(on>=0){ages::rivers=on!=0;ages::flow();stored=false;}
 return district::drift;
}
bool placeFir(int i,int j,Fir &tree){
 if(blank::bare())return false;
 U id=seed(i,j);
 float x=(i+.07f+rand1(id+1)*.86f)*19,y=(j+.07f+rand1(id+2)*.86f)*19;
 if(commons::which(x,y)>=0||raceway::lane(x,y)||highways::lane(x,y)||keeps::treeless(x,y)||ponds::bank(x,y)<1.4f)return false;
 if((ab(x)<45&&ab(y)<57)||(ab(x)<9&&y>0&&y<165))return false;
 if(coastReady&&!planet::id&&atoll::near(x,y)){
  // Coconut palms from the storm ridge inland, clear of the firing post.
  const float d=atoll::spot(x-atoll::zeroX,y-atoll::zeroY).inland;
  if(d<24||rand1(id+3)>.62f*sm(18,60,d)||fleet::lookout(x,y))return false;
  tree={x,y,10.f+rand1(id+4)*8};return true;
 }
 Habitat b=habitat(x,y);
 if(b.w>rand1(id+72)){
  constexpr float density[]={0,.039f,.64f,.106f,.046f,.028f,.73f,.5f,.88f,.37f};
  float r=stream(b);
  if(r<1||rand1(id+3)>density[b.kind]||(b.kind==7&&r>15)||(b.kind==4&&r<44))return false;
  if(ab(terrainZ(x+1,y)-terrainZ(x-1,y))+ab(terrainZ(x,y+1)-terrainZ(x,y-1))>2.1f)return false;
  if(ab(b.x)<9&&b.y<24&&b.y>-43&&b.kind!=7)return false;
  if(b.kind==7&&ab(b.x)<8&&b.y<0)return false;
  tree={x,y,(b.kind==1?6.f:8.f)+rand1(id+4)*(b.kind==1?9.f:7.f)};return true;
 }
 if(b.river()&&stream(b)<1)return false;
 if(rand1(id+3)>.86f*forest(x,y)*sm(460,330,sample(x,y))*sm(.2f,.68f,land(x,y)))return false;
 tree={x,y,8.5f+rand1(id+4)*10.5f};return true;
}
// Retain a complete visibility diameter of forest cells across frames.
struct Cell {int i,j;Fir tree;B state,species;unsigned short streams;U rev;float z;};
// A 5.824 km radius fits in 640 cells at 19 m spacing. Keep the outer
// ring from evicting the trees on the opposite side of the camera.
constexpr int forestWidth=640;
Cell cells[forestWidth*forestWidth];
Cell &forestCell(int i,int j){
 // Offset signed Earth coordinates before taking the non-power-of-two modulus.
 return cells[U(i+12800000)%forestWidth+forestWidth*(U(j+12800000)%forestWidth)];
}
namespace sequoia {bool crowds(float x,float y);}
bool naturalFirAt(int i,int j,Fir &p){
 if(planet::barren())return false;
 Cell &entry=forestCell(i,j);
 if(!entry.state||entry.i!=i||entry.j!=j||entry.streams!=district::ready+2*raceway::enabled+4*watershed::mark()){
  entry.streams=district::ready+2*raceway::enabled+4*watershed::mark();
  entry.i=i;entry.j=j;entry.rev=0;entry.state=placeFir(i,j,entry.tree)?2:1;
  if(entry.state==2&&sequoia::crowds(entry.tree.x,entry.tree.y))entry.state=1;
  if(entry.state==2&&district::ready){
   float x=entry.tree.x,y=entry.tree.y;auto line=district::at(x,y);
   if(line.road<1||line.water<0||district::weight(x,y)>.55f&&rand1(seed(i,j))>.036f)entry.state=1;
  }
 }
 p=entry.tree;
 if(entry.state!=2)return false;
 p.h*=succession::treeScale(seed(i,j),p.x,p.y);
 return true;
}
namespace woodland {bool blocked(Fir tree,float ground=-1e8f);}
bool firAt(int i,int j,Fir &p){
 return naturalFirAt(i,j,p)&&!woodland::blocked(p);
}
#include "woodland.h"
#include "boulders.h"
#include "field-items.h"
#include "carry.h"
#include "plumbing.h"
#include "market.h"
#include "field-station.h"
#include "angling.h"
#include "camp.h"
#include "motorcar-view.h"
#include "portrait.h"
#include "timber-town.h"
#include "metro-load.h"
#include "adrift-view.h"
#include "walk-stands.h"
#include "wayside.h"
// The line on which a trunk of this length comes to rest, from its foot: it
// bridges hollows, tips over a crest to its heavier side and digs in a little.
struct Rest {float z,slope;};
Rest restOf(float x,float y,float dx,float dy,float ht){
 constexpr int n=8;constexpr float heavy=.42f*n; // where it balances
 const float step=.95f*ht/n;float land[n+1];
 for(int i=0;i<=n;i++)land[i]=terrainZ(x+dx*step*i,y+dy*step*i);
 float high=-1e9f;int a=0,b=n;
 for(int i=0;i<heavy;i++)for(int j=n;j>heavy;j--){
  const float at=land[i]+(land[j]-land[i])*(heavy-i)/(j-i);
  if(at>high){high=at;a=i;b=j;}
 }
 const float slope=mx(-1.5f,mn(1.5f,(land[b]-land[a])/((b-a)*step))),foot=high-slope*heavy*step;
 return {foot-mn(.03f*ht,.5f*mx(0,foot-land[0])),slope};
}
// A tree pressed flat, for computers without a graphics card. The engine lays
// down the model it draws anyway.
void pressedPine(float x,float y,float ht,U id,float ground){
 const auto f=history::tree(x,y,id);
 if(f.laid<0)return;
 // Street trees are tended and come without a sapling's size.
 ht*=succession::fallenScale(id,f,x,y)/succession::treeScale(id,x,y);
 if(!sequoia::owns(id,x,y))ht=mn(ht,21);
 const auto [z,slope]=restOf(x,y,f.dx,f.dy,ht);const float l=1/root(1+slope*slope);
 // Upright until the front of the blast gets here, then over it goes.
 const float t=f.laid<1?weather::struck(x,y):9,down=t<=0?0:mn(1,t*t*.35f);
 const float sunk=.09f*ht*sm(.55f,1,f.laid/f.lies)-.02f*ht;
 grove::bend=true;grove::pivot={x-modelTile.x,y-modelTile.y,z-sunk};grove::dir={f.dx,f.dy,0};grove::restShift={};
 grove::sine=l;grove::cosine=slope*l;grove::bank=slope;grove::crushed=down>=1;
 if(down<1){const float a=down*(PI*.5f-slope*l);grove::sine=sin1(a);grove::cosine=cos1(a);}
 pineModel(x,y,ht,id,z-sunk,false,0,&f);
 // The foot of the trunk, torn out of the soil.
 if(!shadowPass){
  const V foot=V{x-modelTile.x,y-modelTile.y,z-sunk-.44f};
  rod(foot-V{0,0,.05f},foot+V{0,0,.12f},.022f*ht,.026f*ht,rgb(0x6b4a30),9,true);
 }
 grove::bend=grove::crushed=false;
}
void pine(float x,float y,float ht,U id,float ground=-1e8f){
 interaction::Record selected{1,x,y};
 if(grove::gone(x,y)){
  const float d2=sq(x-X)+sq(y-Y);
  if(grove::total&&grove::cell(fl(x),fl(y)).used){
   if(!impactArea(x,y)&&!history::tree(x,y).gone&&!grove::cell(fl(x),fl(y)).removed&&d2<120*120)
    pineModel(x,y,ht,id,ground,true);
  }else if(!stand::live&&!grove::bend&&d2<(shadowPass?40*40:220*220))pressedPine(x,y,ht,id,ground);
  return;
 }
 if(!grove::active(x,y)&&!woodland::blocked({x,y,ht})){
  if(walkTrees::collecting){
   float d=root(sq(x-X)+sq(y-Y));
   if(d>treeReach())return;
   if(d<=walkTrees::outer&&walkTrees::add({x,y,ht},id,ground==-1e8f?terrainZ(x,y):ground,d,treeCover(d)))return;
  }
  pineModel(x,y,ht,id,ground);
 }
}
#include "crown-images.h"
#include "understory.h"
#include "crown-field.h"
#include "stand.h"
#include "rock-field.h"
// Query the actual ground and tree identities around the low-level
// inflow. Never use the camera's axe target or the render visibility set.
namespace weather {
API(stormLoad) Load* stormLoad(float x,float y,float grade,float dt,float smoke,float ash,float fallout){
 if(grade<=0){load={};return &load;}
 if(dt<=0)return &load;
 float r=.38f*(27+49*sat((grade-1)*.25f)),wet=0,leaves=0;
 for(int i=0;i<13;i++){
  float a=i*2.4f,d=r*root(i/13.f);
  wet+=sm(.01f,.32f,waterDepth(x+d*cos1(a),y+d*sin1(a)));
 }
 woodland::every(x,y,r,[&](Fir tree,U){
  float d2=sq(tree.x-x)+sq(tree.y-y);
  if(d2<r*r&&tree.h>1&&!grove::gone(tree.x,tree.y))
   leaves+=sm(r*r,0,d2)*(bare(tree.x,tree.y)?.15f:1.f);
  return leaves>=1.4f;
 });
 auto uptake=[&](float &share,float at){
  share=mix(share,sat(at),dt/(dt+(at>share?.42f:2.35f)));
 };
 uptake(load.spray,wet/13);uptake(load.leaf,leaves*.74f);
 auto collect=[&](float &share,float impulse){
  share=1-(1-share/(1+.38f*dt))*(1-sat(impulse));
 };
 collect(load.smoke,smoke);collect(load.ash,ash);collect(load.fallout,fallout);
 return &load;
}
}
#include "race-markers.h"
void forestScene(int allowance=groveBudget){
 if(planet::barren())return;
 const int groveStart=count;
 winter::TreeLights decorations(cachedGrove&&!gpu?261000:allowance);
 if(!shadowPass&&interaction::recording)interaction::scene[interaction::page(1)].begin();
 if(stand::live&&gpu&&!shadowPass){stand::near();return;}
 if(!regions::cleared(X,Y,1205))woodland::draw(allowance);
 planted([](Fir p,U id,int row){if(grovePart::owns(4*row,0))pine(p.x,p.y,p.h,id);return false;});
 if(grovePart::owns(0,1))sequoia::visit(X,Y,mn(1500,treeReach()),[](Fir p,U id){pine(p.x,p.y,p.h,id);return false;});
 float reach=treeReach()+15;
 if(regions::cleared(X,Y,reach+16))return;
 int cx=fl(X/19),cy=fl(Y/19);
 int r=int(reach/19)+1;
 // Near rings have first claim on the frame, independent of compass
 // heading. Keep room for ground cover, moving objects and water.
 auto plot=[&](int i,int j){
  if(!grovePart::owns(2*i,2*j))return;
  float dx=i*19+9.5f-X,dy=j*19+9.5f-Y;
  float radial=dx*dx+dy*dy;
  if(radial>reach*reach)return;
  // At long range one real tree represents a small group. Keep its
  // journal address. Fold the others away gradually at their own radii.
  U id=seed(i,j);
  float stop=woodland::extent(id);
  if(radial>sq(stop+15))return;
  float look=front.x*dx+front.y*dy;
  float margin=(ab(front.z)*aspect+ab(right.z))*(Z+540)+60;
  if(!cachedGrove&&ab(right.x*dx+right.y*dy)>look*aspect+margin)return;
  Fir p;if(naturalFirAt(i,j,p)){
   auto &v=forestCell(i,j);
   U plotRev=bedCache::at(p.x,p.y);
   if(v.rev!=plotRev){v.rev=plotRev;v.z=terrainZ(p.x,p.y);v.species=0;}
   float d=root(sq(p.x-X)+sq(p.y-Y));
   // Use a lightweight crown beyond branch range. Give each plot a
   // stable transition distance so a hillside never switches as a unit.
   float far=root(d*d+sq(.88f*h));
   if(walkTrees::collecting&&d<=walkTrees::outer&&!woodland::blocked(p,v.z)){
    float end=550+940*rand1(id^0x131a25u);
    float growth=sm(stop,.67f*stop,d);
    if(rand1(id^0xa9618u)>.28f)growth*=sm(end,end*.7f,d);
    if(walkTrees::add(p,id,v.z,d,growth))return;
   }
   if((far>woodland::branchReach()*(.86f+.28f*rand1(id+74))||
       (d>28&&count-groveStart>allowance*3/4))&&
      !grove::gone(p.x,p.y)&&!grove::active(p.x,p.y)){
    if(visible({p.x,p.y,v.z+p.h*.5f},p.h)&&!woodland::blocked(p,v.z)){
     if(!v.species)v.species=1+treeKind(p.x,p.y,p.h,id,v.z);
     woodland::distant(p,id,v.z,d,true,v.species-1,false,count-groveStart>allowance*.78f);
    }
   }else if(!woodland::blocked(p))pine(p.x,p.y,p.h,id,v.z);
  }
 };
 // Retained trees have a fixed share, independent of the number of
 // terrain triangles in this particular view or cache refresh.
 int limit=cachedGrove?groveStart+(gpu?allowance:261000):CAP-130000;
 woodland::radialPlots(r+1,[&](int x,int y){
  if(count>=limit)return false;
  plot(cx+x,cy+y);
  return true;
 });
}
// Shared by the grass scatter and wildlife, including player clearings.
bool grassGround(float x,float y){
  if((commons::which(x,y)>=0&&!farmland::meadow(x,y)&&!townland::meadow(x,y))||raceway::lane(x,y)||(highways::lane(x,y)&&!ages::reclaimed(x,y))||regions::cover(x,y)==1||sculpt::offset(x,y)<-.03f)return false;
  if(history::bare(x,y)||modified(fl(x),fl(y))||sculpt::worked(fl(x),fl(y))||district::channel(x,y)<.25f||ponds::bank(x,y)<.25f)return false;
  if(strata::cut(x,y)||hollows::near(x,y)&&rockCover(x,y)<=0)return false;
  return true;
}
#include "wildfire.h"
namespace thatch {extern int lawnCount;extern float trimTall,trimThick;float cropped(float x,float y);int clumps(float x,float y,float (*out)[4],int room);}
// Keep a small set of actual rendered grass and flower clumps to accompany
// nearby tree and shrub sites in the hoe overlay. No second scatter pass.
namespace woodland {
 float tufts[512][4];int tuftCount;
 API(rootSites) float* rootSites(float x,float y){
  auto data=sites(x,y,8,false);
  int n=int(data[0]);
  if(thatch::live)tuftCount=thatch::clumps(x,y,tufts,512);
  for(int i=0;i<tuftCount&&n<768;i++){
   auto p=tufts[i];
   if(sq(x-p[0])+sq(y-p[1])>9)continue;
   auto a=data+1+n++*8;a[0]=6;
   for(int j=0;j<4;j++)a[3+j]=p[j];
   a[7]=.11f;
  }
  data[0]=n;return data;
 }
}
void flora(){
 if(!shadowPass)woodland::tuftCount=0;
 if(!shadowPass&&interaction::recording)interaction::scene[1].begin();
 if(regions::cleared(X,Y,mx(95*rangeScale,63*root(rangeScale))+2))return;
 if(!planet::barren())woodland::floor();
 LocalRig rig;
 // Scatter rocks and larger shrubs before fine grass. Even on snow,
 // every harvestable patch must remain visible on both sides of the thaw.
 woodland::patchRings(9,int(95*rangeScale/9)+1,[&](int i,int j){
  woodland::Patch site;
  if(!woodland::patchAt(i,j,1,site,95*rangeScale,X,Y,true))return;
  if(!site.rock&&stand::live&&gpu)return; // public/trees.js has it
  interaction::Record selected{2,site.x,site.y};
  U id=site.id;float x=site.x,y=site.y,d=root(sq(x-X)+sq(y-Y));
  float k=site.size*sm(36,14,h)*sm(95,48,d/rangeScale);
  if(k<.005f)return;
  space({x,y,groundAt(x,y)-.14f*k},id%60,k,d);
  if(site.rock&&boulders::carded()&&!shadowPass)return;
  if(!site.rock){
   V green=mix(rgb(0x235834),rgb(0x89903f),rand1(id+6));
   green=succession::foliage(green,id,x,y,site.z,succession::Shrub);
   green=mix(green,rgb(0x48705c),winterCover(x,y)*.76f);
   float fruit=sm(21,12,d/detailScale);
   if(id%7==2){
    for(int j=0;j<12;j++){
     float a=j*2.4f,l=.26f+.53f*rand1(id+j+11);
     V p=pos(.13f*cos1(a),.13f*sin1(a),.05f),w=axisY*(.045f*cos1(a))-axisX*(.045f*sin1(a));
     V q=pos(.42f*cos1(a),.42f*sin1(a),l);
     surface(p-w,p+w,q,green*(.77f+.05f*j));
     if(j%3==0)rod(q,q+axisZ*.13f,.026f*k,.009f*k,rgb(0xdaba73),3);
    }
   }else{
    oval(pos(0,0,.34f),{.58f,.53f,.55f},green,5);
    for(int j=0;j<4;j++){
     V tip=pos(.53f*cos1(j*2.4f),.46f*sin1(j*2.4f),.41f+.2f*rand1(id+j+95));
     oval(tip,{.38f,.39f,.32f},green*(.73f+.14f*j),4);
     if(fruit>.01f&&id%7)oval(tip+axisZ*.31f,V{.057f,.061f,.052f}*fruit,rgb(0xe84638),4);
    }
   }
  }else if(planet::barren()){
   V rock=mix(planet::tint,rgb(0x342c42),.36f+.4f*rand1(id+55));
   const auto lie=woodland::restOf(site,1);const float f=k/site.size;
   const int first=count;
   boulders::draw(V{x-modelTile.x,y-modelTile.y,groundAt(x,y)}+V{0,0,.04f*k},lie.wide*f,lie.tall*f,lie.shape,{rock,rock*1.08f,0},!gpu?0:d<14?3:d<40?2:1,lie.dx,lie.dy);
   boulders::grain(first);
   if(id%4==0&&!clearing::plain)for(int j=0;j<3;j++){
    V base=pos(.34f*j-.34f,.1f*sin1(id%23+j),.35f);
    rod(base,base+axisZ*(.33f+.38f*rand1(id+7+j))+axisX*((j-1)*.15f),k*.14f,.012f,planet::kind==2?rgb(0xfbb664):rgb(0x87d8ee),5);
   }
  }else{
   const auto lie=woodland::restOf(site,1);const float f=k/site.size,years=ages::since(0);
   woodland::stone(V{x-modelTile.x,y-modelTile.y,groundAt(x,y)},lie.wide*f,lie.tall*f,id,winterCover(x,y,terrainZ(x,y)),years,years>0?1-dryland(x,y):0,d<(gpu?22:9)?1:0,lie.dx,lie.dy);
  }
 });
 if(planet::barren()||(!params[131]&&mx(ab(X),ab(Y))+30*root(rangeScale)<560&&winterCover(X,Y)>.999f))return;
 if(thatch::live&&gpu)return; // the graphics card draws the field (sward.h)
 int cx=fl(X*2),cy=fl(Y*2);
 float scale=root(rangeScale);
 // A sparse fringe extends the grass silhouette. Every clump has its
 // own stable fade distance, including across retained terrain batches.
 int r=int(58*scale)+1;
 for(int j=cy-r;j<=cy+r;j++)for(int i=cx-r;i<=cx+r;i++){
  U id=seed(i,j);
  // A half-metre lattice can round to the same row four times near
  // the edge of the chart. Jitter in tile space before any float cast.
  float east=(i-cx+rand1(id+1))*.5f-(X*2-cx)*.5f;
  float north=(j-cy+rand1(id+2))*.5f-(Y*2-cy)*.5f;
  float x=X+east,y=Y+north;
  float d2=sq(east)+sq(north);
  // Thin the outer fringe independently of where the curved inner
  // blades simplify. The fade still reaches zero at the same radius.
  float fine=d2/sq(detailScale);
  d2/=rangeScale;
  float end=19+10*sq(rand1(id+163));
  if(count>vertexLimit-96500)return;
  // A stripped basin has no grass. Reject that inexpensive mask before
  // asking for natural drainage and collision at every blade.
  if(d2>end*end||!grassGround(x,y))continue;
  float z=drawHeight(double(X)+east,double(Y)+north);
  if(!visibleCam(modelCam({east,north,z}),.7f))continue;
  float w=sm(.1f,.35f,land(x,y))*sm(end*end,79,d2)*sm(535,260,z)*sm(36,9+9*rand1(id+81),h);
  Habitat hb=habitat(x,y);
  if(hb.w>.5f){
   if(stream(hb)<.3f||hb.kind==4)continue;
   if(hb.kind==1||hb.kind==7)w*=rand1(id+17)<.09f?.54f:0;
  }
  if(hb.w<.5f&&district::ready){
   // Thin out ground plants on bare soil, ice and exposed rock. Use
   // one patch threshold per clump, rather than scaling blades to zero.
   auto a=district::weatherAt(x,y);
   float bare=mx(polar(y),sm(frostLine(y)-320,frostLine(y)+120,a.elevation));
   float growth=mix(1,(1-bare)*(.013f+.987f*sm(.055f,.405f,a.wet)),district::earthWeight(x,y));
   growth*=1-.93f*district::weight(x,y);
   if(rand1(id+31)>growth)continue;
  }
  w*=1-winterCover(x,y,z);
  if(w<.001f)continue;
  // Irregular drifts of dense and open ground, independent of the
  // chart axes. Fine jitter is retained even at continental distances.
  float patch=noise(.221f*x+.157f*y,.221f*y-.157f*x);
  float growth=sm(.19f,.83f,patch+.32f*(rand1(id+38)-.5f));
  if(rand1(id+90)>.56f+.58f*growth)continue;
  // Fields on warm ground stay green when wild grass has died back.
  float shoots=succession::shoots(x,y,z,succession::Grass);
  if(shoots<.8f&&(farmland::meadow(x,y)||townland::meadow(x,y)))shoots=.8f;
  w*=succession::plant(id,x,y,0)*shoots*mix(.3f,1,grazing::height(x,y));
  if(w<.001f)continue;
  if(thatch::lawnCount)w*=1-.7f*thatch::cropped(x,y);
  if(thatch::trimThick<1&&rand1(id+47)>thatch::trimThick)continue;
  w*=thatch::trimTall;
  float len=w*(.09f+.36f*rand1(id+3))*(.57f+.72f*growth);
  float sway=guard?0:.15f*sin1(T*2.1f+.37f*x+y*.64f);
  V tint1=mix(rgb(0x417a32),rgb(0xbada53),rand1(id+9));
  if(hb.kind==3||hb.kind==5||hb.kind==6)tint1=mix(rgb(0x97742e),rgb(0xf3cc66),rand1(id+9));
  tint1=succession::foliage(tint1,id,x,y,z,succession::Grass);
  if(hb.kind==2&&stream(hb)<3)len*=3;
  if(!shadowPass&&sq(east)+sq(north)<144&&woodland::tuftCount<512){
   auto p=woodland::tufts[woodland::tuftCount++];
   p[0]=x;p[1]=y;p[2]=z;p[3]=len;
  }
  int blades=quick?4:compact?8:10;
  for(int k=0;k<blades;k++){
   float strand=k<3?1:sm(372,96,fine);
   if(strand<.02f)break;
   float a=id%100+2.4f*k,u=cos1(a),v=sin1(a);
   V p={east+.115f*u,north+.115f*v,z-.045f};
   float l=len*(.45f+.64f*rand1(id+11+k))*strand,w0=.019f*w*strand;
   V top=p+V{l*(.35f*u+sway),l*.33f*v,l};
   V edge={-v*w0,u*w0,0};
   U tip=pack(tint1*1.34f);
   // Store tip length in the otherwise opaque grass attribute so the
   // vertex shader can bend each blade continuously between refreshes.
   if(guard)tip=(tip&0xffffff)|(U(mn(254,l*120))<<24);
   // Curved, tapered ribbons near the eye. Keep a single triangle for
   // distant blades. The bend shrinks to zero at the shared silhouette.
   if(!quick&&fine<30&&l>.07f){
    float wind=sm(30,5,fine),width=.48f+.17f*wind;
    V mid=mix(p,top,.52f)-V{u,v,-.26f}*(wind*l*.129f);
    V a=modelCam(p+edge),b=modelCam(p-edge);
    V c=modelCam(mid+edge*width),d=modelCam(mid-edge*width);
    U base=pack(tint1*.77f),blade=pack(tint1*1.025f);
    if(guard)blade=(blade&0xffffff)|(U(mn(254,l*49))<<24);
    tri(a,b,c,base,base,blade);tri(b,d,c,base,blade,blade);tri(c,d,modelCam(top),blade,blade,tip);
   }else tri(modelCam(p+edge),modelCam(p-edge),modelCam(top),pack(tint1*.77f),pack(tint1*.79f),tip);
  }
  if(rand1(id+122)<.045f+.39f*growth*growth&&fine<232){
   float a=sm(232,83,fine)*w*(.87f+.41f*rand1(id+87));
   float turn=TAU*rand1(id+62),lean=.26f*rand1(id+74);
   V top={east+(sway+lean*cos1(turn))*len,north+lean*sin1(turn)*len,z+len*1.13f};
   V stem={east,north,z-.08f};
   rod(stem,top,.007f*a,.004f*a,rgb(0x66862a),3);
   V petals=rgb((id&3)==0?0xff8334:(id&3)==1?0xfff9df:(id&3)==2?0xffcd34:0xa799ff);
   int lobes=5+int(id%3);
   for(int k=0;k<lobes;k++){
    float angle=turn+TAU*k/lobes;
    V d={cos1(angle),sin1(angle),.28f+.35f*rand1(id+200+k)},l={d.y,-d.x,0};
    V left=top+(d*.046f+l*.021f)*a,right=top+(d*.046f-l*.021f)*a;
    V fold=top+(d*.064f+V{0,0,.014f})*a;
    face(top,left,fold,pack(petals));face(top,fold,right,pack(petals*.83f));
   }
   rod(top,top+V{0,0,.022f*a},.019f*a,.011f*a,rgb(0xffba35),5);
  }
 }

}
#include "sward.h"
// Each quadruped is posed in a local anatomical frame. Bend knees and hocks
// separately and plant the feet on the elevation sampled under each hoof.
float resting=0,feeding=0,loft=-1,strideWeight=1,headTurn=0;
float angleOf(float y,float x){
 float a=ab(x),b=ab(y),u=mn(a,b)/mx(.0001f,mx(a,b)),r=u*(.9724f-.1919f*u*u);
 if(b>a)r=PI*.5f-r;
 if(x<0)r=PI-r;
 return y<0?-r:r;
}
#include "farmland-view.h"
#include "encounters.h"
#include "sexes.h"
#include "gait.h"
// Stance moves backward by the distance the body advanced. The toe
// leaves the ground only on the return stroke, in a four-beat walk
// that converges toward diagonal pairs at a trot.
struct Paw{float reach,lift;};
Paw footfall(float phase,int fore,int side,float weight,float run){
 float t=phase*(3.25f/TAU)+(side>0?.5f:0)+(fore>0?.26f+.24f*run:0);
 t-=fl(t);
 // At speed shorten stance and let the hind feet lift a little earlier.
 // The return stroke joins the planted translation at matching velocity.
 float stance=.62f-.12f*run;
 float swing=sat((t-stance)/(1-stance)),lift=4*swing*(1-swing);
 return {(.5f*stance-t+sq(swing)*(3-2*swing))*(.84f+.26f*run)*weight,
         (.105f+.056f*run)*sq(lift)*weight*(1+(fore<0?.43f:.19f)*(.5f-swing))};
}
#include "anatomy.h"
#include "pelagic.h"
#include "fauna.h"
#include "fauna-roster.h"
void beast(int type,float x,float y,float heading,float k,float phase,U id){
 float z=bonds::ground(x,y),d=root(sq(x-X)+sq(y-Y));
 if(d>wildlifeView::rigRange(154)||(!bonds::active&&z>terrainZ(x,y)+1.5f)||!visible({x,y,z+k*.85f},k*1.6f))return;
 bonds::Capture record(id,type,x,y,k,heading);
 if(record.skip)return;
 const auto self=sexes::seen(id,type,k);
 bool silver=type==26,stag=type==1||silver,deer=type<2||silver,bison=type==2,fox=type==3,wolf=type==4,bear=type==5,hare=type==6,horse=type==7,sheep=type==8,boar=type==9;
 if(!bonds::active&&d<43&&visible({x,y,z+k*.75f},.1f))seen|=1<<type;
 float growth=bonds::ridden()?1:(bonds::wide()?1:wildlifeView::rigSize(154,100,d))*sm(210,100,h);
 k*=growth;if(k<.002f)return;
 constexpr U coat[]={0xc57b42,0xb46b31,0x704328,0xd95b21,0x858886,0x613822,0x998171,0x92512c,0xe1dbc0,0x674335};
 V fur=rgb(silver?0xdce6f5:coat[type]),cream=rgb(0xf5dfb4),black=rgb(0x231b1a),dark=fur*.55f;
 const bool alien=planet::id&&(fox||hare);
 if(alien){
  fur=mix(planet::kind==2?rgb(0x328899):rgb(0x644fa4),hare?rgb(0xafffbe):rgb(0x62decb),.22f+.42f*rand1(id));
  cream=rgb(0xecffb5);dark=fur*.54f;
 }
 bool trained=!beasts::has(type)&&!foldBody&&!bonds::ridden()&&(type==0||type==1)&&gaitModel::active&&d<42;
 gaitModel::Motion *walk=nullptr;
 if(trained){
  U key=encounter::identity(id);
  walk=&gaitModel::step(key,x,y,k,heading);heading=walk->yaw;
 }
 LocalRig tile;space({x,y,z},heading,k,d);
 if(!alien&&beasts::draw({type,x,y,z,heading,k,phase,d,id,self}))return;
 float lod=d/bonds::detail();
 if(lod>42||(params[144]==2&&lod>25)){
  float back=deer?.98f:horse?.96f:fox||wolf?.59f:hare?.32f:.69f;
  oval(pos(0,0,back),{hare?.339f:fox?.537f:.62f,hare?.135f:.255f,bison?.358f:hare?.145f:.29f},fur,4);
  oval(pos(hare?.29f:.61f,0,back+(deer||horse?.39f:.05f)),V{.26f,.19f,.23f}*(hare?.56f:1),dark,4);
  if(hare||fox||wolf)for(int j=-1;j<=1;j+=2)rod(pos(hare?.26f:.58f,j*.083f,back+.13f),pos(hare?.19f:.55f,j*.105f,back+.42f),k*.073f,0,dark,3);
  if(bison)oval(pos(.29f,0,back+.14f),{.33f,.31f,.36f},dark,4);
  if(deer||horse)rod(pos(.35f,0,back),pos(.61f,0,back+.39f),k*.17f,k*.13f,fur,4);
  if(deer&&self.horn>.3f)for(int j=-1;j<=1;j+=2)rod(pos(.58f,j*.06f,back+.52f),pos(.58f,j*.06f,back+.52f)+(axisX*-.2f+axisY*(j*.4f)+axisZ*.75f)*(self.horn/k),k*.05f,k*.02f,dark,3);
  for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2)rod(pos(i*(hare?.21f:.37f),j*.14f,back),pos(i*(hare?.21f:.37f)+i*j*.13f*sin1(phase*3.25f)*(bonds::active?bonds::active[8]:strideWeight),j*.14f,.02f),k*.083f,k*.044f,dark,3);
  return;
 }
 int n=lod<38?8:5;
 if((type==0||type==1)&&lod>9&&params[144]!=1)n=lod>21?4:6;
 float gait=bonds::active?bonds::active[8]:strideWeight;
 anatomy::Expression expression(id,type);
 float run=sm(.64f,1,gait),breath=expression.breath;
 if(walk)gait=walk->weight*(1-resting);
 float back=(deer?.98f:horse?.96f:fox||wolf?.59f:hare?.32f:.69f)*(1-.41f*resting);
 back+=.016f*gait*sin1(walk?walk->phase*TAU*2:phase*6.5f)+.0085f*breath*(1-gait);
 float belly=(deer?.24f:horse?.29f:fox||wolf?.16f:hare?.21f:.345f)*(1-.29f*encounter::fatigue);
 bool close=lod<18&&!crowdLOD,muscle=close&&lod<(params[144]==2?5:10);
 float len=hare?.339f:horse?.658f:fox?.537f:.59f;
 if(hare)back+=gait*.151f*sq(mx(0,sin1(phase*3.25f)));
 float hip=len*.66f;
 float brace=catchStep(encounter::identity(id),x,y,z,k,d);
 contact(x,y,len*k*1.5f,.47f*k,d,z,rgb(0x444527),true);
 for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2){
  Paw step=walk?Paw{}:footfall(phase,i,j,gait,run);
  if(hare)step=footfall(phase,i,1,gait,.98f);
  float b=hip*i+step.reach*(hare?.56f:1),thick=bear||bison?.119f:horse?.084f:fox?.05f:deer?.046f:.066f;
  V cycle={};
  if(walk){
   cycle=gaitModel::pose(walk->phase+(i>0?.23f:0)+(j>0?.5f:0));
   b=hip*i+cycle.x*gait;
  }
  V heel=pos(b+.093f*brace*i,j*(.128f+.073f*brace),.06f);
  if(!foldBody)heel.z=legSupport(heel.x,heel.y,z,k*.215f)+k*(.036f+(walk?gait*mx(0,cycle.y):step.lift));
  V knee=pos((hip-.071f)*i+step.reach*.45f-i*step.lift*.4f,j*.136f,back*.45f+.42f*step.lift);
  if(walk)knee=pos(hip*i+cycle.x*gait*.5f-i*mix(.071f,cycle.z-cycle.x*.5f,gait),j*.136f,back*.48f+cycle.y*gait*.6f);
  V shoulder=pos(hip*i,j*.116f,back);
  if(foldBody>0){
   care::fold(i,j,shoulder,back,knee,heel);
  }
  care::segment(i,j,0,shoulder,knee);
  if(muscle)figure::limb(shoulder,knee,axisX,k*thick*1.62f,k*thick*.98f,1.07f,k*thick*(i<0?-.34f:.10f),fur,fur,9);
  else rod(shoulder,knee,k*thick*1.65f,k*thick,fur,5);
  care::segment(i,j,1,knee,heel);
  if(muscle)figure::limb(knee,heel,axisX,k*thick*.98f,k*thick*.66f,1.02f,k*thick*-.12f,fur,fox||wolf||horse?mix(dark,black,.8f):dark,8);
  else rod(knee,heel,k*thick,k*thick*.67f,dark,5);
  if(close&&!muscle&&(fox||wolf||horse))rod(mix(knee,heel,.43f),heel,k*thick*.89f,k*thick*.81f,mix(dark,black,.8f),6);
  oval(heel+axisX*.016f,{bear?.123f:hare?.116f:.078f,bear?.098f:.058f,.049f},hare?cream:black,5);
  care::finishLeg();
  if(close){
   if(hare&&i<0)oval(mix(shoulder,knee,.25f)+axisY*(j*.033f),{.15f,.104f,.196f},fur,7);
   if(bear||fox||wolf)for(int toe=-1;toe<=1;toe++)oval(heel+axisX*.074f+axisY*(toe*.039f),{.042f,.024f,.032f},dark,5);
  }
  oval(pos(hip*i,j*.106f,back-.065f),{.134f,.096f,belly*1.09f},fur*.94f,5);
 }
 if(close){
  anatomy::Skin body(true);
  for(int i=0;i<=16;i++){
   float u=(i-8)*.125f,v=root(mx(0,1-sq(u*u)));
   float waist=(fox||wolf||horse)?.77f+.23f*sm(-.4f,.36f,u):1;
   // A shallow wave runs from hips to shoulders with the stride. It fades
   // toward the neck, so the head and collar stay steady.
   float ripple=gait*(1-.55f*ab(u)),beat=(walk?walk->phase*TAU:phase*3.25f);
   float swayY=(hare?.008f:.021f)*ripple*sin1(beat-1.7f*u),swayZ=.013f*ripple*sin1(2*beat+1.4f*u);
   body.section(pos(u*len,swayY,back+swayZ+belly*(1-waist)*.61f),v*(.204f+belly*.22f)*waist*(1+.013f*breath*(1-gait)),v*belly*waist,[&](float z,bool){
    if(z<-.68f&&(deer||fox||wolf||hare))return cream;
    if(stag&&u>.315f)return dark;
    if(wolf&&z>.1f+.33f*u)return rgb(0x485057);
    if(silver&&u<-.44f)return rgb(0xadc7d8);
    if(boar&&z>.6f)return dark;
    return fur;
   });
  }
  if(deer)oval(pos(-.536f,0,back+.02f),{.089f,.176f,.165f},cream,7);
  if(boar||bison)for(int i=-4;i<=5;i++){
   float u=len*i*.15f;
   V p=pos(u,0,back+belly*.84f);
   rod(p,p-axisX*.111f+axisZ*(.073f+.031f*sin1(i*4)),.084f*k,0,dark,5);
  }
 }else oval(pos(0,0,back),{len,.204f+belly*.22f,belly},fur,n+2);
 if(deer||horse){
  oval(pos(-.37f,0,back+.012f),{.22f,.211f,.245f},fur,n);
  oval(pos(0,0,back-.143f),{.345f,.161f,.105f},cream*.92f,n);
  if(!stag&&!horse&&self.young()&&(d<12||params[144]==1))for(int i=0;i<9;i++)for(int j=-1;j<=1;j+=2){
   float ax=-.415f+i*.074f;
   const float up=.30f+.22f*(i&1),edge=root(1-sq(sq(ax/len)));
   oval(pos(ax,j*(.204f+belly*.22f)*edge*root(1-up*up),back+belly*edge*up),{.026f,.012f,.022f},cream,5);
  }
 }
 if(lod<17&&!crowdLOD){
  if(sheep)for(int i=0;i<6;i++)oval(pos(-.365f+i*.14f,0,back+.138f),{.189f,.283f,.254f},fur*(.938f+.083f*rand1(i)),6);
  if(fox||wolf)oval(pos(.29f,0,back-.039f),{.198f,.187f,.202f},cream,7);
  if(hare)oval(pos(-len,0,back+.054f),{.111f,.11f,.11f},cream,7);
 }
 if(bison||bear)oval(pos(.31f,0,back+.09f),V{.367f,.346f,.42f}*(bison?self.male()?1:.9f:1),dark,n);
 if(lod<14&&!crowdLOD)sexes::marks(self,type,-len*(fox||wolf||bear?.95f:.62f),back-belly*(fox||wolf||bear?.36f:.90f),len,k,fur);
 // Per-pet idle cues arrive in the collar scratch slots before band()
 // writes its output. Deliberately keep footfalls and gaze independent.
 float browse=bonds::active?sat(bonds::active[11]):feeding;
 float glance=bonds::active?mx(-.25f,mn(.25f,bonds::active[12])):headTurn;
 {
  auto look=encounter::gaze(x,y,heading,id);if(foldBody)look.angle=0;
  encounter::Neck neckPose(len*.73f,look.angle);
  browse*=1-.78f*look.weight;glance*=1-.91f*look.weight;
  float graze=(deer||horse)&&!silver?.87f*browse:0;
  float neck=deer||horse?.59f:hare?.21f:.133f;
  float bend=.26f+.053f*sin1(phase*3.25f)*gait+.045f*breath+1.94f*graze+(fox||wolf?.57f*browse:0)+.064f*browse*sin1(5.1f*T+phase);
  V shoulder=pos(len*.73f,0,back+.045f);
  float lay=(rollBody>0?1.f:-1.f)*sm(.05f,1.f,foldBody);
  bend+=foldBody*(.58f+.19f*flail);
  float droop=lay*(stag?-.07f:.15f);
  V head=pos(len*.78f+neck*sin1(bend)*cos1(droop),glance-neck*sin1(droop),back+neck*cos1(bend)*cos1(droop));
  if(encounter::drinking){
   float dip=deer||horse?.34f:.16f;
   head.z=mix(head.z,z+k*(dip+.021f*sin1(T*5.3f+phase)),browse);
  }else if(encounter::feedingPrey)head=head-axisZ*(browse*back*.7f);
  if(bear||bison)head=head+axisX*.191f+axisZ*.039f;
  if(alien){
   // Couple the luminous feelers to the moving skull, even at rest.
   V lens=head+axisX*.094f;
   oval(lens,{.222f,.216f,.206f},fur,8);
   for(int side=-1;side<=1;side+=2){
    V eye=lens+axisX*.147f+axisY*(side*.115f)+axisZ*.031f;
    oval(eye,{.092f,.083f,.114f},rgb(0x102539),7);
    oval(eye+axisX*.071f+axisZ*.036f,{.028f,.028f,.028f},cream,5);
    V tip=lens+axisY*(.22f*side)+axisZ*(.44f+.04f*sin1(T*4+phase+side));
    rod(lens,tip,.023f*k,.01f*k,dark,5);oval(tip,{.054f,.054f,.054f},cream,5);
   }
  }
  float baseWidth=(horse?.214f:.16f)*k,tipWidth=(horse?.141f:.102f)*k;
  rod(shoulder,head,baseWidth,tipWidth,stag?fur*.74f:fur,7);
  if(close&&horse)for(int i=0;i<11;i++){
   V p=mix(shoulder,head,i*.089f)-axisX*.123f;
   rod(p,p-axisX*(.13f+.048f*sin1(i*4.3f))-axisZ*.087f+axisY*(.025f*sin1(T*2+i)),k*.092f,0,black,5);
  }
  if(close&&(bison||wolf||(deer&&(silver||self.male()&&self.grown>.6f))))for(int i=-2;i<=2;i++){
   V p=head-axisZ*.114f+axisY*(i*.051f);
   rod(p,p-axisZ*((bison?.323f:.213f)-ab(i)*.048f)-axisX*.072f,.081f*k,0,wolf?cream:dark,6);
  }
  if(deer||horse)rod(shoulder+axisX*.104f,head+axisX*(.083f-.04f*graze),k*.083f,k*.05f,cream,5);
  bonds::neckBand(shoulder,head,baseWidth,tipWidth,k,.64f);
  V muzzle=head+axisY*(glance*.78f)+axisX*((horse?.245f:hare?.136f:boar?.264f:.201f)-.086f*graze)+axisZ*((horse?-.165f:-.081f)-.133f*graze);
  float brow=bison?.235f:hare?.182f:deer||horse?.168f:.177f;
  float cheek=bison?.181f:hare?.148f:deer||horse?.123f:.14f;
  oval(head,{brow,cheek,bison?.256f:brow},bison?dark:fur,n);
  rod(head,muzzle,.122f*k,(boar||horse?.096f:.072f)*k,bear?rgb(0xb68057):fur,7);
  if(horse)rod(head+axisX*.104f,muzzle+axisZ*.05f,.038f*k,.026f*k,cream);
  if(bear)oval(muzzle-axisX*.066f,{.136f,.131f,.109f},rgb(0xad784e),7);
  oval(muzzle+axisX*.043f,{hare?.028f:.068f,boar?.1f:.075f,boar?.073f:.049f},boar?rgb(0xb77966):hare?rgb(0xa76261):black,6);
  for(int j=-1;j<=1;j+=2){
   float flick=expression.twitch(j)*.063f+.016f*gait*sin1(phase*6.5f-.76f);
   U who=bonds::active?bonds::identity(bonds::active):bonds::key(id,type);
   float length=.91f+.18f*rand1(who+803);
   V ear=head+axisY*(j*(.192f+flick))+axisX*(-.144f+.51f*glance*j)+axisZ*((hare?.41f:.198f)*length-flick);
   if(!bear)rod(head+axisY*(j*.057f)+axisZ*.073f,ear,(hare?.084f:.071f)*k,.006f*k,fox||wolf?black:fur,6);
   if(close){
    if(hare||fox||wolf||deer){
     // Soft paired muzzle pads frame the nose, even while grazing.
     V pad=muzzle-axisX*(hare?.012f:.048f)+axisY*(j*.052f)-axisZ*.035f;
     oval(pad,{hare?.059f:.084f,.061f,.053f},cream,6);
    }
    if(bear)oval(head+axisX*.056f+axisY*(.134f*j)+axisZ*.143f,{.04f,.052f,.051f},rgb(0xb57760),6);
    if(sheep||bison){
     V wool=head+axisX*.04f+axisY*(.057f*j)+axisZ*(bison?.178f:.142f);
     oval(wool,{.118f,.086f,.081f},sheep?cream:fur,6);
    }
    if(boar||horse)oval(muzzle+axisX*.095f+axisY*(j*.044f),{.019f,.022f,.018f},rgb(0x130c0b),5);
    if(hare||fox||wolf)for(int i=-1;i<=1;i++){
     V p=muzzle+axisY*(j*.056f);
     rod(p,p+axisY*(.143f*j)+axisZ*(.041f*i)-axisX*.047f,k*.005f,0,cream,4);
    }
    if(fox||wolf||deer)rod(head+axisY*(j*.075f)+axisZ*.092f+axisX*.046f,ear+axisX*.009f,.051f*k,0,fox?cream:rgb(0xcf8871));
   }
   if(lod<16&&!crowdLOD){
    if(hare)rod(head+axisY*(.08f*j)+axisZ*.086f+axisX*.052f,ear+axisX*.018f-axisZ*.05f,.042f*k,.008f*k,rgb(0xc4766e),5);
    if(bear)oval(head+axisY*(.134f*j)+axisZ*.139f,{.085f,.084f,.082f},dark,6);
    if(fox||wolf)oval(head+axisY*(j*.102f)+axisX*.061f-axisZ*.03f,{.089f,.055f,.056f},cream,6);
    if(boar&&self.horn>0)sexes::curved(muzzle+axisY*(.066f*j)-axisX*.02f,axisY*(j*.55f)+axisZ*.6f,axisZ*.7f-axisX*.55f,self.horn/k*.9f,1.7f,(.016f+.018f*self.grown)*k,cream,cream,5);
   }
   V eye=head+axisY*(j*cheek*.863f)+axisZ*.042f+axisX*(brow*.49f);
   if(close&&(fox||wolf||deer||boar)){
    V brow=eye+axisZ*.059f-axisX*.028f;
    oval(brow,{.043f,.023f,.016f},boar?fur:cream,5);
   }
   anatomy::eye(eye,j,hare?.05f:bison||bear?.047f:.039f,wolf?rgb(0xd4a358):silver?rgb(0x32deec):rgb(0x77432a),close,expression.blink,.735f,.591f);
   if(deer&&self.horn>0){
    V root=head+axisZ*.093f+axisY*(j*.053f);
    V horn=rgb(silver?0x47ffed:0x694427);
    sexes::antler(root,j,self,k,horn,silver?rgb(0xb2fffa):rgb(0xd8c49c),close,stag);
    if(silver&&close){
     V tip=root+(axisX*-.36f+axisY*(j*.47f)+axisZ*.86f)*(self.horn/k);
     winter::jewel(tip,k*(.047f+.012f*cos1(T*4)),0x9afffb);
     for(int i=0;i<6;i++){
      float a=i*TAU/6+T*.65f;
      winter::jewel(tip+axisX*(.17f*cos1(a))+axisY*(.15f*sin1(a))+axisZ*(.12f*sin1(2*a)),.018f*k,0xb2fffa);
     }
    }
   }
   if((bison||sheep)&&self.horn>0){
    V a=head+axisY*(j*.139f);
    const float size=self.horn/k;
    // Rams curl a full turn. Ewes carry a short sweep, back over the neck.
    if(sheep)sexes::curved(a+axisZ*.05f,axisZ*.62f-axisX*.42f+axisY*(j*.30f),axisX*-.35f-axisZ*.75f+axisY*(j*.42f),size*.62f,self.male()?2.1f+1.1f*self.grown:1.1f,k*(self.male()?.052f+.045f*self.grown:.034f),cream*.83f,cream,close?12:5,.10f);
    else sexes::curved(a,axisY*(j*.95f)+axisZ*.1f,axisZ*.95f+axisX*.12f,size*.95f,1.75f,k*(self.male()?.078f:.052f),rgb(0x4a4038),rgb(0xcdbb97),close?6:3);
   }
  }
 }
 V end=pos(-len,0,back+.08f);
 if(fox||wolf){
  float wag=T*2.24f+expression.seed*TAU;
  V p=end;
  int sections=close?6:2;
  for(int i=1;i<=sections;i++){
   float u=float(i)/sections;
   auto radius=[](float t){return .068f-.059f*t+.091f*sin1(t*PI);};
   V q=end-axisX*(.553f*u)+axisY*(.218f*u*sin1(wag-1.43f*u))
     -axisZ*((.255f-.093f*gait)*u+.057f*sin1(u*PI));
   rod(p,q,k*radius((i-1.f)/sections),k*radius(u),u>.63f?(fox?cream:dark):fur,7);
   p=q;
  }
 }else if(horse||bison||boar){
  for(int i=-1;i<=1;i++){
   V p=end+axisY*(.034f*i);
   for(int n=1;n<=5;n++){
    float u=n*.2f;
    V q=end-axisX*(.186f*u+.046f*sin1(u*PI))+axisY*(.035f*i+u*.122f*sin1(T*2+u*3))-axisZ*((horse?.749f:.427f)*u);
    rod(p,q,k*(horse?.067f:.021f),k*(horse?.063f*(1.12f-u):.015f),black,4);p=q;
   }
  }
 }else rod(end,end-axisX*(fox||wolf?.4f:.16f)+axisY*((fox||wolf?.18f:.057f)*sin1(phase*1.8f+T*3.6f))+axisZ*(horse?-.66f:fox||wolf?-.23f:.12f),k*.088f,.02f*k,horse?black:deer||hare?cream:fur,6);
}
// Give animals in a public swimming pen a surfacing interval for viewing.
// Only the rig moves. Depth, buoyancy and the pond itself stay in runoff.
float cruise(float x,float y,float scale,float phase){
 float dive=diveLevel(x,y,scale,phase);
 if(bonds::active&&bonds::active[10]==-3&&commons::which(x,y)==0)
  return mix(-.08f*scale,dive,sm(.34f,.98f,sin1(phase*.42f)));
 return dive;
}
void dolphin(float x,float y,float a,float t,U id){
 float d=root(sq(x-X)+sq(y-Y)),k=wildlifeView::rigSize(154,93,d)*sm(210,100,h);
 V p={x,y,(bonds::active?bonds::ground(x,y):freeSurface(x,y))+cruise(x,y,1,t)};
 if(k<.01f||!visible(p,2))return;
 bonds::Capture record(id,12,x,y,k,a);if(record.skip)return;
 LocalRig tile;space(p,a,k,d);
 if(!bonds::active&&d<50)seen|=4096;
 if(beasts::draw({12,x,y,p.z,a,k,t,d,id,sexes::seen(id,12,k)}))return;
 p=origin;
 anatomy::swim(12,k,t,d,rgb(0x427994),rgb(0xc0e4e7));
}
#include "avian.h"
#include "migrations.h"
#include "zoo.h"
#include "lives.h"
#include "wild-view.h"
#include "recipe.h"
#include "companions.h"
#include "angling-catch.h"
#include "content.h"
#include "outposts.h"
#include "shelters.h"
namespace orchard { void indexBeds(); bool seek(double,double,float,double&,double&,float&,bool=false); }
namespace solid {
struct Shape{double x,y;float z,dx,dy,dz,r,q,len,wid,sn,cs;};
int refuses(double,double,double,double,float,float,bool,bool plants=true);
extern "C" int hits(double,double,float,float,int);
}
namespace flow {
struct Here{V air,water;float top,wet,thick;V mass;float deep,heavy;};
const Here &at(double,double,float,float);
V drift(const Here&,float,float);
V push(const Here&,float,V,float);
}
#include "nature.h"
#include "wild-signs.h"
#include "deep-life.h"
void fauna(){
 if(!planet::id&&h<64)winter::hunt();
 nature::draw();
 if(h<210)marine::draw();
}
#include "landing.h"
// Reuse the triangles already projected by the current chase camera,
// including the articulated jacks. Keep the stencil across cached frames.
namespace wash {
 constexpr int width=896,height=576;
 U cover[width*height];
 API(washMask) U* coverageMask(){return cover;}
 void silhouette(int start){
  memset(cover,0,sizeof cover);
  auto project=[](V p){
   float k=fov/mx(.055f,p.z);
   return V{width*(.5f+p.x*k/W),height*(.5f-p.y*k/H),0};
  };
  for(int i=start;i+2<count;i+=3){
   V a=project(verts[i].p),b=project(verts[i+1].p),c=project(verts[i+2].p);
   auto sort=[](V& p,V& q){if(p.y>q.y){V t=p;p=q;q=t;}};
   sort(a,b);sort(a,c);sort(b,c);
   if(c.y-a.y<.0001f)continue;
   auto edge=[](V p,V q,float y){return mix(p.x,q.x,(y-p.y)/mx(.00001f,q.y-p.y));};
   int end=mn(height,fl(c.y+.5f));
   for(int y=mx(0,fl(a.y+.5f));y<end;y++){
    float l=edge(a,c,y+.5f),r=y+.5f<b.y?edge(a,b,y+.5f):edge(b,c,y+.5f);
    int x=mx(0,fl(mn(l,r))),last=mn(width,fl(mx(l,r))+1);
    if(last>x)memset(cover+y*width+x,255,4*(last-x));
   }
  }
 }
}
#include "cockpit.h"
static float nozzleTilt,driveGlow;
API(vectorDrive) void vectorDrive(float angle,float power){
 nozzleTilt=angle;driveGlow=power;
}
// The player's own craft may be the drop pod. Its hull lies behind the ship's
// in `craft`. Friends always arrive in the ship. See public/drop-pod.js.
static int podFirst,podCount;
API(dropPod) void dropPod(int first,int size){podFirst=first;podCount=first+size<=140000?size:0;}
void spaceship(float x,float y,float z,float a,bool chase=false,bool guest=false,float altitude=0,float *flightPose=nullptr){
 float d=root(sq(x-X)+sq(y-Y));
 if(d>1600||(!shadowPass&&!visible({x,y,z},12)))return;
 if(quick&&!shadowPass&&!chase){
  V p=toCam({x,y,z});
  if(p.z< -10||ab(p.x)>p.z*aspect+10*root(1+aspect*aspect)||ab(p.y)>p.z*viewScale+10*root(1+viewScale*viewScale))return;
 }
 V r=norm({cos1(a),-sin1(a),0}),f={-r.y,r.x,0},u={0,0,1};
 V base={x,y,z};
 if(chase){
  auto axis=[](int i){return right*params[i]+up*params[i+1]+front*params[i+2];};
  base=eye+axis(100);
  r=axis(103);f=axis(106);u=axis(109);
  if(!params[20])base.z+=sm(60,6,h)*(elevation(base.x,base.y)-elevation(X,Y));
 }
 fade=chase?0:mix(fog(d),1,sm(1150,1600,d));
 V gearOffset=chase?right*params[100]+up*params[101]+front*params[102]+V{0,0,eye.z}:V{x-X,y-Y,z};
 if(!chase&&!guest)gearOffset={params[17],params[18],z};
 int maskStart=count;
 landing::draw(gearOffset,r,f,u,chase?params[22]:altitude,d,guest);
 // The tagged hull is immutable. Above the dust silhouette pass the
 // flight shader can transform the exact same hull, including the jets.
 if(flightPose&&chase&&!shadowPass&&params[22]>=39){
  float pose[16]={r.x,r.y,r.z,cos1(nozzleTilt),f.x,f.y,f.z,sin1(nozzleTilt),
                  u.x,u.y,u.z,sat(2.6f*driveGlow),sun.x,sun.y,sun.z,1};
  memcpy(flightPose,pose,sizeof pose);
  return;
 }
 // Apply tiny hull offsets only after removing the camera position.
 if(!shadowPass){
  if(chase)base=right*params[100]+up*params[101]+front*params[102];
  else base={gearOffset.x,gearOffset.y,base.z-eye.z};
 }
 // In software, reuse the lighting of the parked hull across small
 // viewpoint changes. Reproject its original vertices on every step.
 static Vert body[140000];
 static int bodyCount;
 static V lastEye,lastLight;
 static float lastHeading,lastWet;
 float open=chase||guest?0:grove::pilot[16];
 cockpit::Bay bay(base,r,f,u,open);
 if(open>0)bay.interior();
 const bool pod=!guest&&podCount;
 const int from=pod?podFirst:0,till=pod?podFirst+podCount:nHull;
 bool parked=quick&&!gpu&&!chase&&!shadowPass&&!open;
 if(parked&&bodyCount==till&&lastHeading==a&&ab(lastWet-wet)<.05f&&
    dot(lastLight-sun,lastLight-sun)<.0001f&&dot(lastEye-base,lastEye-base)<9){
  for(int i=from;i+2<till;i+=3){
   if(craft[i].gear)continue;
   auto p=body+i;
   tri(projectRay(base+p[0].p),projectRay(base+p[1].p),projectRay(base+p[2].p),p[0].c,p[1].c,p[2].c);
  }
  return;
 }
 // Rotate the tagged exhaust collar, vanes and normals around the
 // same transverse axle as the orbital shader. The fixed ball seals it.
 float angle=chase?nozzleTilt:guest&&altitude>45?0:TAU*.25f;
 V jetF=f*cos1(angle)+u*sin1(angle),jetU=u*cos1(angle)-f*sin1(angle);
 V swivel=(f-jetF)*(-4.0f)+(u-jetU)*.11f;
 auto point=[&](const Hull& v){
  return v.nozzle?(r*v.x+jetF*v.y+jetU*v.z)*.00025f+swivel:(r*v.x+f*v.y+u*v.z)*.00025f;
 };
 if(parked){bodyCount=till;lastEye=base;lastHeading=a;lastLight=sun;lastWet=wet;}
 for(int i=from;i+2<till;i+=3){
  if(craft[i].gear)continue;
  if(open>0&&bay.cut(i))continue;
  if(shadowPass&&!chase){
   auto vertex=[&](int k){
    auto &v=craft[k];
    return base+point(v);
   };
   castFace(vertex(i),vertex(i+1),vertex(i+2));continue;
  }
  V pts[3];U colors[3];
  for(int j=0;j<3;j++){
   Hull &v=craft[i+j];
   V p=base+point(v)*sm(1600,1300,d);
   V n=(r*v.nx+(v.nozzle?jetF:f)*v.ny+(v.nozzle?jetU:u)*v.nz)*(1/127.f);
   pts[j]=shadowPass?p:projectRay(p);
   float k=sat(dot(n,sun)*.65f+.34f+n.z*.27f);
   V col=V{float(v.r),float(v.g),float(v.b)};
   if(v.b>v.r&&v.a>0)col=mix(V{14,64,86},V{114,238,255},chase?(v.nozzle?sat(2.6f*driveGlow):sm(0,6,params[22])):0);
   col=light(col,k)+V{31,50,74}*sq(1-ab(dot(n,norm(shadowPass?eye-p:p))));
   colors[j]=pack(mix(col,haze,fade));
   if(parked)body[i+j]={p-base,colors[j]};
  }
  if(shadowPass){castFace(pts[0],pts[1],pts[2]);continue;}
  tri(pts[0],pts[1],pts[2],colors[0],colors[1],colors[2]);
 }
 if(chase&&!shadowPass&&params[22]<39)wash::silhouette(maskStart);
}
extern float incr[PIX];
#include "giants.h"
// What the player's hands hold beyond the drawing options, for their friends.
API(heldState) float* heldState(){
 static float now[5];
 now[0]=grove::woodTool;now[1]=grove::toolBite;
 now[2]=grove::strokes.down;now[3]=grove::strokes.low;now[4]=grove::longBlade;
 return now;
}
// Crew members wear the same suit, hands and tools as the local pilot. Lend
// them the rig for one pass, then put every borrowed value back.
struct CrewStep {float x,y,at,phase,strike,was;};
CrewStep crewSteps[11];
bool crewRig(int i,float x,float y,float z,const float *q,const float *kit,float brace,const float *held){
 using grove::pilot;namespace equipment=grove::equipment;
 NearSide side;
 auto &s=crewSteps[i];
 float dt=T-s.at,moved=root(sq(x-s.x)+sq(y-s.y));
 if(dt<0||dt>.6f||moved>6){s={x,y,T,rand1(i+91)*TAU,-9,0};}
 else if(dt>0){
  // Count the ground actually covered, so the boots keep up with the body.
  s.phase+=mn(14*dt,moved*2.23f);s.phase-=TAU*fl(s.phase/TAU);
  if(kit[2]>.02f&&s.was<=.02f&&T-s.strike>.42f)s.strike=T;
  s.was=kit[2];s.x=x;s.y=y;s.at=T;
 }
 portrait::Restore a(pilot);portrait::Restore b(params);portrait::Restore c(lamps::source);portrait::Restore d(portable::task[0]);
 portrait::Restore e(equipment::kit);portrait::Restore g(grove::sawing);portrait::Restore t(grove::instrument);
 portrait::Restore w(grove::woodTool);portrait::Restore long_(grove::longBlade);portrait::Restore clock(T);
 portrait::Restore hose(carry::nozzle.mode);portrait::Restore box(carry::cargo);
 carry::nozzle.mode=carry::cargo.mode=0;
 memset(pilot,0,sizeof pilot);memset(equipment::kit,0,sizeof equipment::kit);
 constexpr int borrowed[]={115,116,117,118,180,181,182,248,249,250,254};
 for(int j:borrowed)params[j]=0;
 portable::task[0]=0;grove::sawing[9]=0;grove::woodTool=0;
 V r=norm(V{::right.x,::right.y,0});
 float turn=q[3]-angleOf(-r.y,r.x),speed=q[4];
 // The rig hangs on the exact eye, so it takes the exact way to the friend.
 const float offX=cameraTail.x-q[0],offY=cameraTail.y-q[1];
 pilot[0]=pilot[4]=1;pilot[1]=offX;pilot[2]=offY;
 const int mode=held[0];
 const float raised=mode==summits::Saddled?held[2]-1.72f:mode==summits::Crouched?-.62f*held[1]:0;
 pilot[3]=eye.z-z-1.72f-raised;
 pilot[5]=s.phase;pilot[6]=speed;pilot[11]=turn-TAU*fl(turn/TAU+.5f);
 int armor=kit[1],tool=kit[0];
 const int outfit=grove::styleIndex(armor>>3);
 pilot[40]=(outfit&&outfit<11?outfit:11)+kit[1]-armor;pilot[33]=.42f*brace;
 const equipment::Finish copper={0xc98a4a,0x7a4224,1};
 if(armor&1)equipment::kit[equipment::Head]=copper;
 if(armor&2)equipment::kit[equipment::Torso]=copper;
 if(armor&4)equipment::kit[equipment::Boots]=copper;
 float under=z-footing(x,y,z+.4f);
 if(mode==summits::Swimming){pilot[36]=1;pilot[37]=T*2.4f+s.phase*.6f;}else if(mode==summits::Saddled){pilot[6]=0;pilot[19]=held[1];pilot[29]=raised;}
 else if(mode==summits::Seated){pilot[5]=pilot[6]=0;pilot[17]=held[1];pilot[20]=held[2];pilot[12]=held[3];pilot[21]=held[4];}
 else if(under>.22f){pilot[7]=sat(under/.34f);pilot[35]=.2f;}
 else{
  pilot[23]=1;
  float stride=sm(.17f,4,speed),fx=sin1(q[3]),fy=cos1(q[3]);
  for(int k=-1;k<=1;k+=2){
   float *p=pilot+(k<0?27:30),swing=k*sin1(s.phase)*stride,lift=mx(0,k*cos1(s.phase)*stride);
   const float duck=mode==summits::Crouched?held[1]:0,still=duck*(1-sm(.1f,1.6f,speed));
   p[0]=k*(.125f+.05f*duck+.03f*still);p[1]=-.01f+.34f*swing-k*.09f*still;
   float u=x+fy*p[0]+fx*p[1],v=y-fx*p[0]+fy*p[1];
   p[2]=supportAt(u-modelTile.x,v-modelTile.y,z,.24f)-z-1.609f-raised+.18f*lift;
  }
 }
 if(mode==summits::Crouched)pilot[47]=held[1];
 if(mode==summits::Winged){
  pilot[41]=1;
  if(held[1]>0){pilot[10]=held[1];pilot[11]+=held[2];pilot[12]=held[3];}
 }
 float strike=(T-s.strike)/.5f;if(strike>1)strike=1;
 if(mode==summits::Saddled||mode==summits::Seated);
 else if(tool==1){params[182]=1;params[181]=strike;}
 else if(tool==2||tool==3||tool==5||(tool>=7&&tool<=9)){params[248]=tool;params[249]=tool==5?0:strike;}
 // Rides in the fraction of the tool number, below a borrowed look.
 const float fine=kit[0]*16384;grove::longBlade=tool==2&&fine-fl(fine)>.12f&&fine-fl(fine)<.4f;
 params[180]=mode==summits::Saddled||mode==summits::Seated?0:kit[4];
 float tilt=kit[3];
 // With the friend's own body at hand none of the above has to be guessed.
 if(const float *b=summits::friendBody[i];b[4]>0){
  const float outfit=pilot[40],lands=pilot[33];
  memcpy(pilot,b,sizeof pilot);
  pilot[1]=offX;pilot[2]=offY;pilot[3]=eye.z-z-b[1];pilot[40]=outfit;
  pilot[33]=mx(b[33],lands);
  // The canopy keeps its own bearing. Everyone else turns with the body.
  const float face=turn+b[11];
  pilot[11]=face-TAU*fl(face/TAU+.5f);
  const float *held=b+summits::BodyTool,*blade=b+summits::BodySaw;
  constexpr int options[]={180,181,182,248,249,250};
  for(int j=0;j<6;j++)params[options[j]]=held[j];
  memcpy(grove::instrument,held+6,5*sizeof(float));
  grove::woodTool=held[11];
  grove::guestDown=b[summits::BodyMore];grove::guestLow=b[summits::BodyMore+1];grove::longBlade=b[summits::BodyMore+2]>0;
  memcpy(grove::sawing,blade,sizeof grove::sawing);
  tilt=b[2];
  // What both arms hold, ahead of and beside the friend.
  if(const float *grip=b+summits::BodyGrip;grip[3]>0){
   const float fx=sin1(q[3]),fy=cos1(q[3]);
   carry::cargo={x+fx*grip[0]+fy*grip[1],y+fy*grip[0]-fx*grip[1],z+grip[2],grip[3],grip[4],grip[5],grip[6]};
  }
 }
 T+=i*1.7f;
 figure::plain=sq(x-X)+sq(y-Y)>sq(params[144]==2?6:11);
 grove::guestStance=true;grove::guestPitch=mx(-1.1f,mn(1.1f,tilt));
 grove::handGeometry();
 grove::guestStance=figure::plain=false;grove::guestDown=grove::guestLow=0;
 return true;
}
#include "dragon.h"
namespace dive {void guest(const float *);}
void explorers(){
 raceway::markers();
 for(int i=0;i<int(grove::garage::pieceRow[0])&&i<grove::garage::pieceMost;i++){
  const float *q=grove::garage::pieceRow+1+grove::garage::pieceSize*i;
  V center={q[1],q[2],q[3]};
  if(!visible(center,(q[0]>=grove::garage::modelPart?q[10]:mx(1.3f,q[10]*1.7f))+ab(q[19])+ab(q[20])))continue;
  Tailed exact(q[19],q[20]);LocalRig rig;space(center,0,1,root(sq(q[1]-X)+sq(q[2]-Y)));
  Supple soft;supple=false;
  grove::garage::piece(pos(0,0,0),q);
 }
 for(int i=0;i<grove::fleet.n&&i<12;i++){
  const float* car=grove::fleet.rig[i];
  V center={car[1],car[2],car[3]};
  if(!visible(center,5))continue;
  float d=root(sq(X-center.x)+sq(Y-center.y));
  Tailed exact(grove::fleetTails[i][0],grove::fleetTails[i][1]);LocalRig rig;space(center,PI*.5f-car[5],1,d);
  if(i<6&&d<155)grove::buggy(pos(0,0,1.89f),car);
  else rod(pos(-1.9f,0,.75f),pos(1.9f,0,.75f),1,.78f,rgb(car[22]?0xd76431:0xc1c7c9),6);
 }
 for(int i=0;i<int(params[25])&&i<11;i++){
  float* q=params+26+6*i;
  float x=X+q[0],y=Y+q[1],z=elevation(x,y)+q[2],d=root(sq(q[0])+sq(q[1]));
  if(q[5]<1){spaceship(x,y,freeSurface(x,y)+q[2]+landing::ride(x,y,q[3],q[2]),q[3],false,true,q[2]);continue;}
  const auto car=grove::guestCars[i];
  if(!visible({x,y,z+.9f},car[0]?3.6f:2.f)||d<.3f)continue;
  // Friends come measured from the eye, and X+q[0] is rounded.
  Tailed exact((X-x)+q[0],(Y-y)+q[1]);
  if(car[0]==5){
   if(d<180){LocalRig hull;space({x,y,z+1.89f},0,1,d);dive::guest(car);}
   continue;
  }
  const float *held=summits::held[i];
  if(held[0]==summits::Saddled&&d>=15)z+=held[2]-1.72f;
  LocalRig local;space({x,y,z},PI*.5f-q[3],1,d);
  if(car[0]==2){
   if(d<180)grove::buggy(pos(0,0,1.89f),car);
   else {
    // Keep the distant vehicle silhouette without drawing four suspensions.
    V c=rgb(car[22]?0xed3121:0xc1c7c9);
    rod(pos(-1.9f,0,.86f),pos(1.9f,0,.86f),1.1f,.87f,c,5);
   }
   continue;
  }
  auto kit=summits::kit[i];int tool=kit[0],armor=kit[1];
  grove::people::chosen=int(mx(0,mn(999,grove::people::faces[i])))%grove::people::Crew;
  grove::people::disguise(i+1);
  const auto &person=grove::people::guise?grove::people::guise->look:grove::people::crew[grove::people::chosen];grove::guestLivery=grove::people::wear(person);
  V suit=rgb(person.coat),blue=rgb(person.trousers),boot=rgb(person.boots);
  float swing=sin1(T*12)*sm(0,5,q[4]);
  int style=grove::styleIndex(armor>>3);
  if(style){auto skin=grove::livery(style);suit=rgb(skin.shell);blue=rgb(skin.cloth);boot=rgb(skin.sole);}
  float brace=catchStep(0xf2010000u+i,x,y,z,1,d);
  if(d<(params[144]==2?15:34)*detailScale&&count<vertexLimit-62000){crewRig(i,x,y,z,q,kit,brace,held);continue;}
  portrait::Restore own(grove::pilot[40]);grove::pilot[40]=kit[1];
  if(armor&2)blue=rgb(0xbd722c);
  if(armor&4)boot=rgb(0x865136);
  float swingTool=kit[2];
  if(tool){
   V hand=pos(.14f,-.31f,1.05f);
   V aim=axisX*cos1(kit[3])-axisZ*sin1(kit[3]);
   if(tool==5){
    V p=pos(.2f,-.25f,1.39f);rod(p-aim*.27f,p+aim*1.23f,.062f,.033f,boot,7);
    rod(p+axisZ*.11f,p+axisZ*.11f+aim*.4f,.055f,.062f,suit,6);
   }else if(tool<3){
    V p=hand+axisZ*(.72f-.51f*swingTool)+axisX*(.2f+.62f*swingTool)+axisY*(tool==1?.44f*swingTool-.12f:0);
    rod(hand,p,.032f,.025f,tool==1?rgb(0x7d5136):suit,6);
    if(tool==1)rod(p,p+axisX*.22f,.056f,.12f,blue);
   }
   if(kit[4]){V p=pos(.33f,.3f,1.44f);rod(pos(0,.31f,.78f),p,.029f,.043f,boot);grove::flame(p,.15f,.45f);}
  }
  // Beyond the full rig a friend is still the same person, on a simple gait.
  auto &doll=grove::person::doll;doll.start(style?style:11);
  doll.whole=true;doll.eyes=pos(0,0,1.72f);doll.hips=pos(-.08f,0,.90f);doll.across=axisY*-1;doll.up=axisZ;doll.gaze=axisX;doll.pace=swing;doll.sit=0;
  for(int j=-1;j<=1;j+=2){
   const int k=j>0; // +1 is their left
   V foot=pos(swing*.29f*j,j*.115f,.111f);
   if(d<38)foot.z=legSupport(foot.x,foot.y,z,.19f)+.111f+.13f*mx(0,cos1(T*12)*j)*sm(0,5,q[4]);
   doll.leg[k]=true;doll.hip[k]=pos(-.08f,j*.108f,.90f);doll.ankle[k]=foot;doll.toe[k]=axisX;doll.level_[k]=axisY*-1;
   doll.knee[k]=mix(foot,doll.hip[k],.5f)+axisX*(.087f+.11f*brace);
   V hand=pos(-swing*.29f*j+.04f,j*.30f,.90f);
   if(j<0&&tool)hand=pos(.14f,-.31f,1.05f);
   hand=hand+axisY*(j*.16f*brace)+axisZ*(.13f*brace);
   doll.arm[k]=true;doll.shoulder[k]=pos(0,j*.235f,1.40f);doll.wrist[k]=hand;
   doll.elbow[k]=mix(doll.shoulder[k],hand,.52f)-axisX*(.115f+.06f*swing*j);
   oval(hand+norm(hand-doll.elbow[k])*.05f,{.040f,.038f,.050f},rgb(grove::skinTone(style?style:11,kit[1])&0xffffff));
  }
  doll.finish(d<45?1:0);
  if(armor&1)oval(pos(0,0,1.70f),{.165f,.150f,.185f},rgb(0xc49458),9);
  if(armor&2)rod(pos(0,0,1.08f),pos(0,0,1.44f),.185f,.215f,rgb(0xbd722c),8);
 }
}
#include "weather-field.h"
// The graphics card paints the everyday clouds itself (public/enhanced.js).
bool openAir;
API(openAir) void airOpen(int on){if(openAir!=(on>0)){openAir=on>0;viewChanged=true;}}
// A colour over the whole sky and its haze (public/sky-mood.js): brighter low
// down, as a sky that burns or lies under soot is. With `narrow` it glows from
// one side only, low over the land there.
namespace mood {V tone={},side={};float share=0,narrow=0;bool fresh=false;
API(skyMood) void skyMood(float r,float g,float b,float much,float east,float north,float one){
 tone={r,g,b};share=much;side={east,north,0};narrow=one;fresh=true;
}
V over(V sky,V d){
 if(share<=0)return sky;
 float flat=root(d.x*d.x+d.y*d.y),there=flat>.001f?sm(.25f,1,dot(d,side)/flat)*sm(.62f,-.02f,d.z):0;
 return mix(sky,tone*(1.12f-.42f*sm(0,.7f,d.z)),share*mix(1,there,narrow));
}
V all(V air){return share>0?mix(air,tone*1.12f,share*(1-.85f*narrow)):air;}
}
V clearSky(V d);
V skyAt(float x,float y){V d=norm(front+right*x+up*y);return mood::over(clearSky(d),d);}
V clearSky(V d){
 if(planet::barren()){
  float glow=sat(dot(d,grove::star));
  V zenith=planet::kind==1||planet::kind==3?rgb(0x030510):mix(planet::tint,rgb(0x181b44),.7f);
  return mix(haze,zenith,sm(-.04f,.47f,d.z))+rgb(0xffefc7)*sm(.991f,1,glow);
 }
 if(d.z<-.041f)return haze;
 float t=mx(.005f,d.z),day=sat(dot(d,grove::star)),glow=sq(sq(sq(day)));
 V sky=mix(rgb(0xf5fbff),rgb(0x1876c0),sm(-.12f,.65f,t));
 sky=mix(sky,rgb(0x133e84),sm(.48f,1,t));

 float density=0,light=.55f;
 float alpha=openAir?0:cloudfield::through(d,density,light);
 if(alpha>0){
  V cloudLight=mix(rgb(0x546f95),rgb(0xfffcf6),light)+V{69,45,24}*(glow*(1-.5f*density));
  sky=mix(sky,cloudLight,alpha);
 }
 sky=sky+V{164,98,38}*glow+V{255,222,155}*sq(sq(sq(glow)));
 sky=mix(sky,mix(rgb(0x8593a1),rgb(0x27384e),sm(.39f,.86f,density)),wet*.84f);
 sky=sky+V{79,98,125}*weather::pulse();
 if(params[134]==5)sky=mix(sky,rgb(0xe5aa73),weather::frontVolume?.1f*(1-weather::lifted):.12f*(1-weather::lifted)+.81f*weather::dust());
 if(params[170]){
  V night=mix(rgb(0x283b63),rgb(0x060d27),sm(.04f,.82f,t));
  night=night+V{15,18,29}*alpha;
  sky=mix(night,sky,grove::daylight);
  sky=sky+V{151,55,12}*(grove::dusk*sm(.58f,0,t)*(.3f+.7f*day));
 }
 V rim=mix(haze,sky,sm(-.041f,.175f,d.z));
 float along=sm(.76f,1.f,day)*sm(.29f,.002f,ab(t));
 return rim+V{113,49,9}*(grove::dusk*along*(1-wet))+V{270,178,81}*(sm(.9995f,.99995f,day)*sm(-.012f,.016f,grove::star.z)*(1-wet));
}
int landStart,landEnd,blockEnd;
API(blockEnd) int blockStop(){return blockEnd;}
// The sky chart supplies the topocentric Moon in the current camera frame.
// Use depth-tested sky geometry so the same ridges, foliage and structures
// occlude it as any other solid object, on both surface renderers.
static U moonPixels[192*192];
static V lunarRay;
static float lunarRadius;
API(moonDisc) U* moonDisc(float x,float y,float z,float radius){
 lunarRay={x,y,z};lunarRadius=radius;return moonPixels;
}
void moonSky(){
 V ray=lunarRay;
 if(lunarRadius<=0||ray.z<=.05f)return;
 V local=right*ray.x+up*ray.y+front*ray.z;
 float density=0,illum=0;
 float path=cloudfield::through(local,density,illum);
 V sky=skyAt(ray.x/ray.z,ray.y/ray.z);
 float trans=(1-sat(path))*(1-wet*.84f)*(1-grove::daylight*.42f);
 constexpr int rings=23,segments=88;
 V prev[segments+1];
 U col[segments+1];
 // One depth wherever it stands in the view. Nearer towards the corners, it
 // would share the depth of the clouds hung in front of it and break into dots.
 float away=38500/ray.z;
 V centre=ray*away;
 for(int j=0;j<=rings;j++){
  V a={},b={};U ca=0,cb=0;
  float r=float(j)/rings;
  for(int i=0;i<=segments;i++){
   float t=(i%segments)*(TAU/segments);
   float x=cos1(t)*r,y=sin1(t)*r;
   V pos=centre+V{x,y,0}*(away*lunarRadius);
   // The last sample is just inside the antialiased limb.
   U tex=moonPixels[int(96-y*95)*192+int(96+x*95)];
   U c=pack(mix(sky,unpack(tex),trans));
   if(j&&i){
    emit(a,b,pos,ca,cb,c);
    if(j>1)emit(pos,prev[i],a,c,col[i],ca);
   }
   if(j){a=prev[i];ca=col[i];}
   b=pos;cb=c;prev[i]=pos;col[i]=c;
  }
 }
}
void nightSky(){
 if(!params[170])return;
 moonSky();
 if(grove::daylight>.98f)return;
 float t=params[175],c=cos1(t),s=sin1(t),amount=(1-grove::daylight)*(1-wet*.97f);
 for(int j=1;j<=2200;j++){
  float a=j*2.399963f,z=1-j/1100.f,r=root(mx(0,1-z*z));
  V d={r*cos1(a),r*sin1(a),z};
  float u=d.x*c+d.z*s;d.z=d.z*c-d.x*s;d.x=u;
  if(d.z<.015f)continue;
  V p={dot(d,right),dot(d,up),dot(d,front)};
  if(p.z<0||ab(p.x)>p.z*aspect+.06f||ab(p.y)>p.z*viewScale+.06f)continue;
  // A star fades into the sky behind it. A dark colour of its own would leave
  // black dots at dawn.
  V back=skyAt(p.x/mx(p.z,.05f),p.y/mx(p.z,.05f));
  p=p*(43000/mx(p.z,.05f));
  float intensity=amount*sm(0,.17f,d.z);
  float l=rand1(j+312);
  U color=pack(mix(back,V{214,232,255},intensity*(.26f+.74f*l)));
  float w=p.z*(.0011f+.00165f*l);
  emit(p+V{0,w,0},p+V{-w,-w*.58f,0},p+V{w,-w*.58f,0},color,color,color);
 }
}
void sky(){
 // Clear air needs a smooth gradient and a sun disc, not a full
 // cumulus mesh. Cull the sky above a downward-facing frustum.
 if(front.z+ab(right.z)*aspect+ab(up.z)*viewScale<-.35f&&h<4000){
  V a={-aspect*70500,-viewScale*70500,70000},b={-a.x,a.y,a.z},c={a.x,-a.y,a.z},d={b.x,c.y,a.z};
  U col=pack(haze);emit(a,b,d,col,col,col);emit(d,c,a,col,col,col);return;
 }
 bool clearAir=cloud<-.95f&&h>300;
 int nx=clearAir?54:quick?68:compact?98:126,ny=clearAir?34:quick?42:compact?60:78;
 // The very fine curl texture is under-sampled on a distant bank.
 // Filter the existing samples across both axes before triangulation.
 // This removes the diagonal lattice without extra cloud ray marches.
 V lines[3][141],raw[141];
 Grid row[141]={},prev={};
 auto height=[&](int j){return (j*2.f/ny-1)*viewScale*1.01f;};
 auto width=[&](int i){return (i*2.f/nx-1)*aspect*1.01f;};
 auto line=[&](int j){
  for(int i=0;i<=nx;i++)raw[i]=skyAt(width(i),height(j));
  for(int i=0;i<=nx;i++)
   lines[j%3][i]=(i==0||i==nx||clearAir)?raw[i]:raw[i]*.56f+(raw[i-1]+raw[i+1])*.22f;
 };
 line(0);
 for(int j=0;j<=ny;j++){
  if(j<ny)line(j+1);
  Grid old={};
  for(int i=0;i<=nx;i++){
   float x=width(i),y=height(j);
   V p=V{x,y,1}*70000;
   V color=lines[j%3][i];
   if(j&&j<ny&&!clearAir)color=color*.56f+(lines[(j+2)%3][i]+lines[(j+1)%3][i])*.22f;
   Grid q={p,color,{}};
   Grid a=row[i];
   if(i&&j){
    emit(old.p,a.p,p,pack(old.col),pack(a.col),pack(q.col));
    emit(p,prev.p,old.p,pack(q.col),pack(prev.col),pack(old.col));
   }
   old=a;prev=q;row[i]=q;
  }
 }
}
struct Point{float x,y,z;V color;float tag;};
V unpack(U c){return {float(c&255),float(c>>8&255),float(c>>16&255)};}
Point project(Vert a){
 float z=1/a.p.z;
 return {W*.5f+a.p.x*fov*z,H*.5f-a.p.y*fov*z,z,unpack(a.c),float(a.c>>24)};
}
float incr[PIX];
U cached[PIX],sward[2048*2048];
API(grass) U* grass(){return sward;}
// Two fine fibres per original texel. Generate the narrow, oriented
// blades once on device so the network payload remains unchanged.
API(weaveGrass) void weaveGrass(){
 for(U i=0;i<380000;i++){
  U id=hash(i+107),x=id&2047,y=(id>>11)&2047;
  int len=2+int((id>>22)&7),dx=int(hash(id)&7)-3;
  float contrast=.71f+rand1(id+4)*.53f;
  for(int j=0;j<len;j++){
   U &pixel=sward[((x+j*dx/5)&2047)+(((y+j)&2047)<<11)];
   float t=contrast+.14f*j/len;
   pixel=pack(unpack(pixel)*t);
  }
 }
}
void drawShip(){
 if(params[16]==2)spaceship(X,Y,Z,0,true);
 else if(params[16]>0){
  float x=params[114]?params[112]:X+params[17],y=params[114]?params[113]:Y+params[18];
  spaceship(x,y,landing::parkedZ(x,y,params[19])+params[100],params[19]);
 }
}
U shadowSequence;
API(shadowVersion) U shadowVersion(){return shadowSequence;}
// Everything but the ship and moving timber, for both shadow paths.
void castPlants(){
 woodland::draw();
 planted([](Fir p,U id,int){if(sq(p.x-X)+sq(p.y-Y)<12100)pine(p.x,p.y,p.h,id);return false;});
 int cx=fl(X/19),cy=fl(Y/19);
 for(int j=cy-6;j<=cy+6;j++)for(int i=cx-6;i<=cx+6;i++){
  Fir p;if(firAt(i,j,p))pine(p.x,p.y,p.h,seed(i,j));
 }
}
void castBuildings(){
 if(!params[131])winter::square();
 masonry();commons::draw();metro::draw();quarter::draw();
}
void castShip(){
 if(params[16]==2||sq(params[17])+sq(params[18])<10000)drawShip();
 dragon::draw();
}
// Trees past the collected plants are drawn as instances, in view only.
// Stand in for each with a plain cone or crown, wide enough to read at the
// coarse scale of the farthest map.
void castStands(bool moved){
 using namespace casters;
 static U stamp;
 if(!moved&&stamp==walkTrees::stamp)return;
 stamp=walkTrees::stamp;begin(Stands);
 for(int i=0;i<walkTrees::size;i++){
  auto &e=walkTrees::entries[i];V b=e.site.base;float r=e.site.height;
  if(h<=64&&sq(b.x-X)+sq(b.y-Y)<sq(96))continue;
  bool fir=e.group%walkTrees::families<walkTrees::variants;
  float w=r*(fir?.21f:.31f)*e.site.width,mid=b.z+r*(fir?.13f:.6f);
  V top={b.x,b.y,b.z+r},low={b.x,b.y,b.z+r*(fir?0:.26f)};
  for(int k=0;k<6;k++){
   float p=k*TAU/6,q=(k+1)*TAU/6;
   V u={b.x+w*cos1(p),b.y+w*sin1(p),mid},v={b.x+w*cos1(q),b.y+w*sin1(q),mid};
   add(u,v,top,{});if(!fir)add(v,u,low,{});
  }
 }
 active=false;
}
// Collect silhouettes for the WebGL maps. Travel refreshes plants and
// buildings on different frames. The ship, a falling tree and a carried log
// replace only their own short range.
void collectCasters(){
 using namespace casters;
 struct Pose {float x,y,season;V light;U rev,trees;int held;};
 static Pose made[Moving];static U wood;static V ship;static bool moving;
 bool moved=ab(X-x)>1500||ab(Y-y)>1500;
 if(moved){x=fl(X);y=fl(Y);}
 castStands(moved);
 if(h>64){params[125]=params[126]=-1.e8f;return;}
 params[125]=params[126]=0;
 if(moved)for(auto &p:made)p.season=-1;
 int due=-1;float worst=81;U edited=0;
 for(int i=0;i<Moving;i++){
  auto &p=made[i];V d=sun-p.light;
  float gone=sq(X-p.x)+sq(Y-p.y);
  if(gone>900||p.season!=params[131]||p.trees!=grove::treeStamp+garden::stamp||p.held!=framewood::held||dot(d,d)>.002f||
     (p.rev!=revision&&!bedCache::onlyTilled(p.rev)))edited|=1u<<i;
  if(gone>worst){worst=gone;due=i;}
 }
 const int emitted=count;
 shadowPass=true;
 for(int i=0;i<Moving;i++)if(edited?edited>>i&1:i==due){
  begin(i);
  if(i==Plants)castPlants();
  else if(i==Buildings){castBuildings();rooms::draw();sanctuary::galleries();keeps::draw();}
  else framewood::draw();
  made[i]={X,Y,params[131],sun,revision,grove::treeStamp+garden::stamp,framewood::held};
 }
 bool action=params[188]||params[255]||params[16]==2;
 V at=params[16]?V{params[16],params[17]+X,params[18]+Y}:V{},d=at-ship;
 // What a game put here moves often. Ten times a second is enough for that.
 static U pieces;static float drawnAt;
 const U now=grove::garage::shadeKey();const bool shifted=(now!=pieces||outposts::flashed)&&ab(T-drawnAt)>.1f;
 if(wood!=grove::woodStamp||dot(d,d)>.015f||action||moving||shifted||parts[Moving].stamp==0){
  begin(Moving);castShip();grove::action();framewood::fittings::draw();grove::garage::castPieces();outposts::castFolk();
  wood=grove::woodStamp;ship=at;moving=action;pieces=now;drawnAt=T;
 }
 shadowPass=active=false;
 // A few decorations write straight to the picture. They cast nothing.
 count=emitted;
}
void cast(){
 if(gpu){collectCasters();return;}
 static int lastHeld=-1;
 static U rev,wood,groveRev;static float baseShade[512*512];static float px,py,shipX,shipY,heading,season;static V lastSun;
 float sx=params[16]==1?X+params[17]:1e9f,sy=params[16]==1?Y+params[18]:1e9f;
 float ax=X-Z*sun.x/sun.z,ay=Y-Z*sun.y/sun.z;
 if(h>64){params[125]=params[126]=-1.e8f;return;}
 if(lastHeld==framewood::held&&params[16]!=2&&!params[188]&&!params[255]&&ab(lastSun.x-sun.x)+ab(lastSun.y-sun.y)+ab(lastSun.z-sun.z)<.004f&&(rev==revision||bedCache::onlyTilled(rev))&&groveRev==grove::treeStamp+garden::stamp&&season==params[131]&&ab(ax-px)<5&&ab(ay-py)<5&&
    ab(shipX-sx)<.12f&&ab(shipY-sy)<.12f&&heading==params[19]){
  params[125]=lightX;params[126]=lightY;
  if(wood!=grove::woodStamp){
   // Restore the unchanged ground, buildings, trees and parked ship.
   // Composite just the new timber silhouettes into this same depth map.
   wood=grove::woodStamp;++shadowSequence;
   memcpy(shade,baseShade,sizeof shade);
   shadowPass=true;grove::action();framewood::fittings::draw();shadowPass=false;
  }
  return;
 }
 lastHeld=framewood::held;
 lastSun=sun;groveRev=grove::treeStamp+garden::stamp;rev=params[16]==2?0:revision;season=params[131];px=ax;py=ay;shipX=sx;shipY=sy;heading=params[19];
 ++shadowSequence;
 lightX=params[125]=fl((X-Z*sun.x/sun.z)*6)-256;
 lightY=params[126]=fl((Y-Z*sun.y/sun.z)*6)-256;
 for(int i=0;i<512*512;i++)shade[i]=-10000;
 if(h>64)return;
 shadowPass=true;
 castPlants();castBuildings();
 castShip();
 memcpy(baseShade,shade,sizeof shade);wood=grove::woodStamp;
 grove::action();framewood::fittings::draw();shadowPass=false;
}
int cutX,cutY;
// Sunlit dust in a shaft. Integrate a soft column only over the visible
// part of the ray, up to the first rock or the water, never through walls.
V skylight;float skylightPower;
API(caveGlow) float* caveGlow(){return &skylight.x;}
API(caveStrength) float caveStrength(){return skylightPower;}
void locateSkylight(){
 skylightPower=0;
 if(h>118)return;
 auto s=hollows::site(X,Y);if(!hollows::zone(s)||s.y<0||s.y>=hollows::length)return;
 const auto &p=hollows::survey(s);
 if(!p.window||ab(p.dy)>67)return;
 s.y+=6-p.dy;
 const auto &r=hollows::survey(s);
 float dx=r.centre+r.shaft*r.dir-s.x,dy=6-p.dy;
 if(sq(dx)+sq(dy)>62*62)return;
 skylight={dx,dy,r.level-Z};
 float top=countryRock(X+dx,Y+dy);
 skylightPower=sm(top,top-3,Z)*sm(r.level-1.1f,r.level+.23f,Z)*sm(62,42,root(dx*dx+dy*dy));
}
float radiance(V end){
 float x=end.x+.146f*end.z,y=end.y-.072f*end.z;
 float u=skylight.x+3.12f+.146f*skylight.z,v=skylight.y-1.55f-.072f*skylight.z;
 float k=(x*u+y*v)/(.001f+x*x+y*y),s=sat(k);
 float d=sq(x*s-u)+sq(y*s-v);
 float l=s*end.z-skylight.z,wide=1+sm(21,1,l)*.62f;
 float light=sm(31*wide,0,d)+.33f*sm(108*wide,0,d);
 float shaft=sm(0,16,l)*.42f+.58f;
 return skylightPower*light*shaft*sm(-2,.15f,l)*sm(0,5,root(dot(end,end)))*sm(-.22f,.22f,k)*sm(1.28f,.78f,k);
}
// The survey belongs only on visible land. Use a distinct temporary
// coverage tag, just like the selection outline. Cached backgrounds retain
// it and any closer geometry replaces it during the ordinary depth test.
bool surveying=false;
U soilBits[(PIX+31)/32];
API(soilView) U* soilView(int enabled){
 if(surveying!=bool(enabled)){stored=false;surveying=enabled;}
 return soilBits;
}
// Depth is reciprocal metres and nothing closer than .055 is drawn, so this
// puts the hands and tools in front of everything and keeps their own order.
constexpr float nearer=20;
template<bool flatPass=false> void raster(int start,int end){
 bool illumination=lamps::active();
 const float *car=grove::pilot;
 const bool driving=params[128]&&car[0]==2;
 const float forwardX=driving?sin1(car[5]):0,forwardY=driving?cos1(car[5]):0;
 for(int v=start;v<end;v+=3){
  Point a=project(verts[v]),b=project(verts[v+1]),c=project(verts[v+2]);
  if(v>=grove::inFront){a.z+=nearer;b.z+=nearer;c.z+=nearer;}
  if(quick){
   float x0=mn(a.x,mn(b.x,c.x)),x1=mx(a.x,mx(b.x,c.x));
   float y0=mn(a.y,mn(b.y,c.y)),y1=mx(a.y,mx(b.y,c.y));
   if(x1<.499f||x0>W-.499f||y1<.5f||y0>H-.5f||
      fl(y0+.5f)==fl(y1+.5f)||fl(x0+.499f)==fl(x1+.501f))continue;
  }
  // A card carries three different corners of the same atlas entry.
  // Test before sorting and decode after sorting for barycentric UVs.
  int mask=int(a.tag)-80;
  bool crown=v>=blockEnd&&U(mask)<128&&(int(b.tag)>>2)==(int(a.tag)>>2)&&
    (int(c.tag)>>2)==(int(a.tag)>>2)&&a.tag!=b.tag&&a.tag!=c.tag&&b.tag!=c.tag;
  auto swap=[](Point &p,Point &q){Point u=p;p=q;q=u;};
  if(a.y>b.y)swap(a,b);if(a.y>c.y)swap(a,c);if(b.y>c.y)swap(b,c);
  float area=(b.x-a.x)*(c.y-a.y)-(c.x-a.x)*(b.y-a.y);
  if(ab(area)<.003f||c.y<0||a.y>H)continue;
  float sy0=(c.x-a.x)/(c.y-a.y);
  float bX=(c.y-a.y)/area,cX=-(b.y-a.y)/area;
  float bY=-(c.x-a.x)/area,cY=(b.x-a.x)/area;
  float dz=(b.z-a.z)*bX+(c.z-a.z)*cX;
  V dx=(b.color-a.color)*bX+(c.color-a.color)*cX;
  float ddy=(b.z-a.z)*bY+(c.z-a.z)*cY;
  V dy=(b.color-a.color)*bY+(c.color-a.color)*cY;
  // Slope of this face in the shadow map. Compare all taps to their
  // own point on the wall so grazing light cannot stripe flat masonry.
  V bias={};
  if(v>=landEnd&&v<blockEnd){
   auto n=cross(verts[v+1].p-verts[v].p,verts[v+2].p-verts[v].p);
   V N=right*n.x+up*n.y+front*n.z;
   float d=dot(N,sun);
   if(ab(d)>.0000001f)bias=N*(-sun.z/(6*d));
  }
  U ink=verts[v].c;
  bool karstLake=v>=landEnd&&v<blockEnd&&(ink>>24)>=210&&(ink>>24)<=214;
  bool rockFace=v>=landEnd&&v<blockEnd&&(ink>>24)>=216&&(ink>>24)<=252;
  float tagX=(b.tag-a.tag)*bX+(c.tag-a.tag)*cX;
  float tagY=(b.tag-a.tag)*bY+(c.tag-a.tag)*cY;
  bool wave=v>=blockEnd&&(ink>>24)>=10&&(ink>>24)<=50;
  // All three vertices of a dust wisp have the same tint, but it
  // still transmits light. Preserve opacity even on the fast CPU path.
  bool funnel=(ink>>24)>=52&&(ink>>24)<=62&&v>=blockEnd&&(params[134]==6||params[134]==5);
  bool flat=quick&&!wave&&!funnel&&v>=blockEnd&&ink==verts[v+1].c&&ink==verts[v+2].c;
  U solid=(ink>>24)==64&&illumination?ink&0xffffff:ink|0xff000000;
  bool selected=interaction::used&&interaction::selected(v);
  if(selected)solid=(solid&0xffffff)|0xfe000000;
  for(int side=0;side<2;side++){
   Point u=side?b:a,t=side?c:b;
   int low=mx(0,fl(u.y+.5f)),high=mn(H,fl(t.y+.5f));
   if(low>=high)continue;
   float sy1=(t.x-u.x)/(t.y-u.y);
   for(int j=low;j<high;j++){
    float y=(j+.5f)-a.y;
    float x0=a.x+sy0*y,x1=u.x+sy1*((j+.5f)-u.y);
    int x=mx(0,fl(mn(x0,x1)+.499f)),last=mn(W,fl(mx(x0,x1)+.501f));
    if(last<=x)continue;
    float z=a.z+dz*(x+.5f-a.x)+ddy*y;
    int k=j*W+x;
    if(crown){
     int ta=int(a.tag),tb=int(b.tag),tc=int(c.tag);
     float l=bX*(x+.5f-a.x)+bY*y,r=cX*(x+.5f-a.x)+cY*y;
     for(;x<last;x++,k++,z+=dz,l+=bX,r+=cX){
      if(z<=depth[k])continue;
      float f=1-l-r;
      int i=int(32*((ta&1)*f+(tb&1)*l+(tc&1)*r));
      int j=int(16*((ta&2)*f+(tb&2)*l+(tc&2)*r));
      if(U(i)>=32||U(j)>=32)continue;
      B value=crownImages::atlas[mask>>2][j][i];
      if(!value)continue;
      image[k]=pack(a.color*(value/195.f));depth[k]=z;
     }
     continue;
    }
    if(flatPass||flat){
     for(;x<last;x++,k++,z+=dz)if(z>depth[k]){depth[k]=z;image[k]=solid;}
     continue;
    }
    V col=a.color+dx*(x+.5f-a.x)+dy*y;
    // Every fragment along a scanline shares this part of its world ray.
    bool litSurface=v>=landStart&&v<blockEnd;
    V line=litSurface?front+up*((H*.5f-j-.5f)/fov):V{};
    for(;x<last;x++,k++,col=col+dx,z+=dz){
     if(z<=depth[k])continue;

     V paint=col;
     if(regolith::active&&v<landEnd)
      paint=regolith::soil(paint,line+right*((x+.5f-W*.5f)/fov),z);
     else if(litSurface&&z>.00023f&&(v<landEnd||((verts[v].c>>31)&&z>.015625f))){
      float dist=1/z;
      V local=(line+right*((x+.5f-W*.5f)/fov))*dist+cameraTail,loc=eye+local;
      if(v<landEnd){
      {
       int a=int(fl((eye.x-cutX)+local.x/chartEast))+256,b=int(fl((eye.y-cutY)+local.y))+256;
       if(U(a)<512&&U(b)<512&&cuts[a+512*b])continue;
      }
      if(!planet::id&&loc.x< -1800&&loc.x> -5400&&ab(loc.y)<1800&&loc.z>28&&dist<1100){
       float b=loc.z+.031f*loc.x+1.6f*sin1(.047f*loc.y)+.24f*sin1(.31f*loc.x+.16f*loc.y);
       float layer=.10f*sin1(b*1.4f)+.055f*sin1(b*4)+.25f*sm(.81f,.98f,sin1(b*.62f));
       float w=sm(1100,410,dist)*sm(29,46,loc.z)*sm(1800,1200,mx(ab(loc.x+3600),ab(loc.y)));
       paint=paint*(1+w*layer)+V{32,12,2}*w;
      }
      if(!planet::id&&loc.z>85){
      float zone=mx(ab(loc.x),ab(loc.y));
      float wild=mx(sm(1840,2290,mn(ab(loc.x-7200),ab(loc.x)+5400)),sm(1830,2210,ab(loc.y)));
      wild=mn(wild,sm(5400,5950,zone));
      float textureZone=mx(1-sm(1220,1800,zone),wild)*(1-district::earthWeight(loc.x,loc.y))*(1-district::weight(loc.x,loc.y));
      if(textureZone>0){
       V detail=geology::field(loc.x,loc.y,[](float x,float y){
       float u=x*.25f,v=y*.25f;
       int i=fl(u),j=fl(v);
       auto tex=[](int i,int j){return unpack(stone[(i&2047)+((j&2047)<<11)]);};
       return mix(mix(tex(i,j),tex(i+1,j),u-i),mix(tex(i,j+1),tex(i+1,j+1),u-i),v-j);
       });
       float f=sm(210,455,loc.z)*(.42f+.46f*sm(8,88,dist))*textureZone;
       float relief=(detail.x+detail.y+detail.z)/420.f;
       paint=paint*(1+sm(85,180,loc.z)*textureZone*(1-f)*.38f*(relief-.79f));
       paint=mix(paint,mix(detail,haze,fog(dist)),f);
      }
      }
      if(!quick&&dist>65&&dist<6200){
       // World-anchored fine albedo between the trees and the aerial map.
       float grain=noise(loc.x*.12f,loc.y*.12f)+.51f*noise(loc.x*.032f,loc.y*.032f)-.755f;
       paint=paint*(1+.23f*grain*sm(65,225,dist)*sm(6200,1800,dist));
      }
      }
      float tag=rockFace?a.tag+(x+.5f-a.x)*tagX+y*tagY:255;
      float margin=rockFace?sm(240,252,tag):1;
      if(driving&&dist<28){
       float u=local.x+car[1],w=local.y+car[2],l=u*forwardX+w*forwardY,r=u*forwardY-w*forwardX;
       float gap=car[6]*l+car[7]*r-local.z-car[3]-1.89f;
       float shade=sm(3.2f,1.98f,ab(l))*sm(1.61f,.68f,ab(r))*sm(2.2f,0,gap)*sm(-.8f,-.12f,gap);
       paint=paint*(1-.47f*shade);
      }
      if(karstLake){
       float speed=.07f+.55f*((ink>>24)-210)*.25f;
       float x=(int(eye.x)&1023)+(eye.x-int(eye.x))+local.x,y=loc.y;
       float bend=noise(x*1.37f+.13f*T,y*1.61f-T*speed)-.5f;
       float r=noise(x*2.75f+T*.16f+bend,(y-T*speed)*4.4f+bend*.8f);
       float wave=noise(x*5.35f+1.41f*r,(y+T*.19f)*11.7f+bend);
       float angle=sm(.75f,.02f,ab(local.z)/dist);
       float glitter=sm(.69f,.97f,r*.58f+wave*.42f);
       float mirror=sm(.36f,.86f,noise(local.x*.12f+2*bend+wave*.48f,local.y*.17f+wave*.43f));
       float shaft=skylightPower*sm(53,0,sq(local.x-skylight.x)+sq(local.y-skylight.y));
       paint=paint*(.78f+.24f*wave+.27f*r-.35f*mirror*angle)+V{124,174,192}*(glitter*(.26f+.58f*angle)+angle*(.028f+.107f*mirror)+shaft*(.36f+.45f*r));
      }
      if(dist<76&&margin>0&&!karstLake){
      float u=(eye.x-int(eye.x)+local.x)*214,v=(eye.y-int(eye.y)+local.y)*214;
      int i=fl(u),j=fl(v),ix=i+(int(eye.x)&1023)*214,iy=j+(int(eye.y)&1023)*214;
      auto tex=[](int a,int b){return float(sward[(a&2047)+((b&2047)<<11)]&255);};
      float detail=mix(mix(tex(ix,iy),tex(ix+1,iy),u-i),mix(tex(ix,iy+1),tex(ix+1,iy+1),u-i),v-j)-110.f;
      float strength=sm(76,7,dist);
      paint=paint*(1+detail*.0035f*strength*margin);
      }
      if(rockFace&&dist<52&&margin<1){
       float u=(int(eye.x)&1023)+(eye.x-int(eye.x))+local.x;
       float v0=(int(eye.y)&1023)+(eye.y-int(eye.y))+local.y;
       float p=rockNoise<544,464>(.53125f*u+.31f*loc.z,.453125f*v0-.32f*loc.z)-.5f;
       float grain=rockNoise<6464,7296>(6.3125f*u-4.5f*loc.z,7.125f*v0+4.8f*loc.z)-.5f;
       float band=loc.z*6.7f+(TAU/1024)*(58*u+38*v0)+2.1f*p+.62f*grain;
       float layer=.095f*sin1(.5f*band)-.174f*sm(.75f,1,cos1(band));
       float grit=rockNoise<43008,39936>(42*u+27*loc.z,39*v0-24*loc.z)-.5f;
       paint=paint*(1+(1-margin)*sm(52,10,dist)*(.23f*p+.31f*grain+layer+.32f*grit*sm(17,3,dist)));
      }
      if(skylightPower>0&&(rockFace||karstLake))paint=paint+V{66,106,125}*radiance(local);
      if(dist<64&&(verts[v].c>>31)&&!karstLake){
       float d=occlusion({eye.x,eye.y,loc.z},dist,local,bias)*(v>=landEnd?.68f:1.f);
       if(rockFace)d*=sat((tag-216)/24);
       paint=paint*V{1-.59f*d,1-.49f*d,1-.32f*d};
      }
     }
     // Follow the same per-vertex transparency as WebGL. A flat
     // first-corner opacity makes the metre grid visible from above.
     if(wave&&depth[k]>0){
      float alpha=a.tag+(x+.5f-a.x)*tagX+y*tagY;
      paint=mix(unpack(image[k]),paint,sat((alpha-10)/40));
     }
     if(funnel){
      const float weight=sm(.4f,3,1/z);
      if(weight<.01f)continue;
      float density=a.tag+(x+.5f-a.x)*tagX+y*tagY-52;
      paint=mix(unpack(image[k]),paint,weight*(.13f+.065f*mx(0,mn(density,10))));
     }
     depth[k]=z;
     image[k]=(ink>>24)==64&&illumination?pack(paint)&0xffffff:pack(paint);
     if(surveying&&v>=landStart&&v<landEnd)image[k]=(image[k]&0xffffff)|0xfd000000;
     if(selected)image[k]=(image[k]&0xffffff)|0xfe000000;
    }
   }
  }
 }
}
#include "rockmesh.h"
// Gather the faces one lamp can reach, relative to its flame. The transient
// index store is idle between uploads. Cave walls come from the rock shell.
API(lampPoints) V* lampPoints(){return (V*)image;}
API(rockVersion) U rockVersion(){return strata::stonework::bake;}
API(lampCasters) int lampCasters(double x,double y,double z){
 constexpr int most=390000;constexpr float reach=14;
 V *out=(V*)image;int n=0;
 V at={float(x-casters::x),float(y-casters::y),float(z)};
 auto face=[&](V a,V b,V c){
  if(n>most||mn(a.x,mn(b.x,c.x))>reach||mx(a.x,mx(b.x,c.x))<-reach||mn(a.y,mn(b.y,c.y))>reach||mx(a.y,mx(b.y,c.y))<-reach||
     mn(a.z,mn(b.z,c.z))>reach||mx(a.z,mx(b.z,c.z))<-reach)return;
  out[n++]=a;out[n++]=b;out[n++]=c;
 };
 for(int k=0;k<casters::Stands;k++){
  auto r=casters::parts[k];
  for(int i=r.start;i<r.start+r.count;i+=3)face(casters::points[i]-at,casters::points[i+1]-at,casters::points[i+2]-at);
 }
 using namespace strata::stonework;
 if(retained.valid){
  V shift=(retained.eye-V{float(x),float(y),float(z)})+retained.tail;
  for(int j=0;j<nf;j++){
   auto f=faces[j];
   V a=nodes[f.a].adj+shift,b=nodes[f.b].adj+shift,c=nodes[f.c].adj+shift,d=nodes[f.d].adj+shift;
   face(a,b,c);face(c,d,a);
  }
 }
 return n;
}
#include "orchard.h"

#include "underground.h"
#include "solids.h"
#include "lens.h"
#include "slides.h"
#include "flows.h"
#include "guide.h"
#include "water-gauge.h"
#include "hydraulics.h"
#include "hiding.h"
#include "surface.h"
#include "water-pass.h"
#include "overhead.h"
#include "software.h"
#include "walk-raster.h"
#include "abyss.h"
#include "submarine.h"
#include "greens.h"
API(distanceHaze) void distanceHaze(int on,int chart){
 bool next=on==2||chart;
 if(next!=surveyView)viewChanged=true;
 surveyView=next;
 if(mapLens!=(on==2)||shipView!=(on>=3))viewChanged=true;
 shipView=on>=3;aerial=on==1||on==3;mapLens=on==2;
}
float key[22],cachedPose[13];
int savedPart,staticEnd,afterPets;
API(herdEnd) int herdEnd(){return afterPets;}
API(reused) int reused(){return savedPart;}
API(stillEnd) int stillEnd(){return staticEnd;}
API(prepareFrame) int prepareFrame(int width,int height,int hardware,int hullCount){
 dynamicBase=0;vertexLimit=CAP;bodyChip::begin();toolkit::begin();hiding::seat.on=false;
 interaction::recording=true;
 interaction::used=0;
 W=width;H=height;gpu=hardware;nHull=hullCount;count=0;fleeting::n=0;seen=0;grove::inFront=grove::Nothing;
 flightStream=hardware==4;
 bool stream=flightStream||(hardware==2&&params[128]&&params[16]!=2&&params[2]<210);
 compact=((stream&&!flightStream)||(!gpu&&params[128]))&&params[144]!=1;
 quick=compact&&(params[144]==2||!gpu);
 X=params[0];Y=params[1];h=params[2];T=params[3];wet=params[4];cloud=params[5];
 woodland::updateParking();
 cloudfield::origin();
 Z=(params[20]?params[21]:elevation(X,Y))+h;
 cameraTail={params[241],params[242],0};
 notice::begin();eye={X,Y,Z};locateSkylight();viewScale=params[6]*.5f;aspect=viewScale*W/H;fov=H/(2*viewScale);
 right={params[7],params[8],params[9]};up={params[10],params[11],params[12]};front={params[13],params[14],params[15]};
 grove::daylight=params[170]?params[174]:1;
 grove::dusk=params[170]?params[179]:0;
 grove::star=params[170]?V{params[171],params[172],params[173]}:norm(sun);
 static V previousSun={};static int lightingTick=-1;static float priorAction=0;bool changedLight=false;
 static bool priorHaze=true,priorClear=false;
 if(viewChanged||priorHaze!=aerial||priorClear!=(cloud<-.95f)){
  viewChanged=false;
  priorHaze=aerial;priorClear=cloud<-.95f;
  changedLight=true;stored=false;batches::invalidate();
 }
 if(params[170]){
  int tick=fl(params[175]*190);
  static int lastFalls;
  if(params[255]||lastFalls){changedLight=true;stored=false;lastFalls=params[255];}
  if(dot(previousSun-grove::star,previousSun-grove::star)>.00000024f||tick!=lightingTick||params[188]!=priorAction||(params[188]&&params[187]<grove::fallSeconds(params[185])+.08f)){
   priorAction=params[188];changedLight=true;
   previousSun=grove::star;lightingTick=tick;stored=false;sun={params[176],params[177],params[178]};
  }
  params[209]=sun.x/sun.z;params[210]=sun.y/sun.z;
 }
 haze=mix(rgb(0xc1d9ea),rgb(0x798b9b),wet)+V{48,60,76}*(stream?0:weather::pulse());
 if(params[170])haze=mix(rgb(0x30405d),haze,grove::daylight)+V{131,49,8}*grove::dusk;
 dustDensity=weather::frontVolume?0:.026f*weather::dust()*(weather::covered(X,Y,params[21]+h)?.08f:1);
 if(planet::barren())haze=planet::airless()?rgb(0x05060b):mix(planet::tint,rgb(0xfce4bc),.42f);
 if(mood::fresh){mood::fresh=false;changedLight=true;stored=false;}
 if(mood::share>0)haze=mood::all(haze);
 if(params[134]==5)haze=mix(haze,rgb(0xe09a61),weather::frontVolume?.1f*(1-weather::lifted):.14f*(1-weather::lifted)+.84f*weather::dust());
 static float pose[23],lastPose,wetAt,profile;static U rev;
 dive::active=dive::requested&&hardware!=3;
 if(dive::active){
  // The camera is inside the ocean volume. The dry-land mesh above
  // the pilot would block visibility through the real water column.
  savedPart=staticEnd=landStart=landEnd=blockEnd=0;
  lastPose=-1e9f;stored=false;params[123]=Z;
  batches::invalidate();software::reset();guard=0;
  memset(zoo::logbook,0,sizeof zoo::logbook);
  care::targetCount=bonds::nPub=bonds::nWild=bonds::nItems=bonds::nLocal=bonds::nPets=0;
  if(!gpu)for(int i=0;i<W*H;i++){depth[i]=0;image[i]=0xff000000;}
  return 0;
 }
 if(hardware==3){params[123]=Z;rev=0;lastPose=-1e9f;stored=false;return 0;}
 static int lastHeld=-1;
 if(lastHeld!=framewood::held){
  lastHeld=framewood::held;lastPose=-1e9f;stored=false;
  batches::batch[batches::Blocks].valid=false;
 }
 if(quarter::moved){changedLight=true;stored=false;}
 if(grove::relight){++strata::bakedLamps;grove::relight=false;batches::batch[batches::Blocks].valid=false;changedLight=true;}
 strata::depths::tick();
 if(strata::depths::stale||strata::depths::cramped){strata::depths::stale=strata::depths::cramped=false;strata::stonework::restitch=true;batches::batch[batches::Blocks].valid=false;changedLight=true;}
 if(strata::stonework::unsettled()){strata::stonework::retained.valid=false;batches::batch[batches::Blocks].valid=false;changedLight=true;}
 static U waterEpoch;
 // The separate metre wave pass follows every change. Coalesce updates
 // of the opaque bed under it (sub-centimetre pool rise per refresh).
 // Camera movement, lighting, edits and revision changes remain immediate.
 static float bedTime;
 waterPass::nextFrame(stream);
 if(waterPass::live)waterEpoch=0;
 else if(waterEpoch!=runoff::bedVersion()&&(T<bedTime||T-bedTime>=.096f||!waterEpoch||
    (!regions::active&&!runoff::movingCount&&!runoff::river::lake::previous&&!runoff::river::lake::filling()&&!runoff::reach::active))){
  waterEpoch=runoff::bedVersion();bedTime=T;changedLight=true;stored=false;batches::batch[batches::Land].valid=false;
 }
 static U lastWood,lastTrees,lastBrush;
 if(lastWood!=grove::woodStamp||lastTrees!=grove::treeStamp||lastBrush!=woodland::brushStamp){
  lastWood=grove::woodStamp;lastTrees=grove::treeStamp;lastBrush=woodland::brushStamp;
  changedLight=true;
 }
 // Even a stationary view needs new depth while the lid swings.
 static float lastDoor;
 if(grove::pilot[16]!=lastDoor){changedLight=true;stored=false;lastDoor=grove::pilot[16];}
 bool skip=gpu&&params[245]<.01f&&!changedLight&&!params[243]&&profile==params[144]&&rev==revision&&params[16]!=2&&T>=lastPose&&T-lastPose<.25f&&pose[20]==W&&pose[21]==H&&pose[22]==Z&&params[131]==params[133]&&params[140]==params[134]&&ab(wet-wetAt)<.04f;
 if(skip)for(int i=0;i<20;i++)if(i!=3&&i!=4&&i!=5&&pose[i]!=params[i])skip=false;
 bool reuse=!weather::swaying()&&params[245]<.01f&&!params[243]&&profile==params[144]&&params[140]==params[134]&&params[133]==params[131]&&Z==params[123]&&stored&&!gpu&&key[20]==W&&key[21]==H&&ab(T-key[3])<.46f;
 for(int i=0;i<20;i++)if(i!=3&&i!=4&&i!=5&&params[i]!=key[i])reuse=false;
 // When hovering, redraw only dynamic objects if the camera, ship and gear
 // are stationary. Voxel edits invalidate stored even at the same pose.
 if(reuse&&params[16]==2){
  if(cachedPose[12]!=params[22])reuse=false;
  for(int i=0;i<12;i++)if(cachedPose[i]!=params[100+i])reuse=false;
 }
 savedPart=0;
 bool small=!gpu&&quick&&h<210&&params[16]!=2&&W*H<=software::pixels;
 if(!small)software::reset();
 cutX=fl(X);cutY=fl(Y);
 if(stream){
  batches::draw();staticEnd=batches::dynamicStart;
  // Do not pass retained ranges to the immediate flight renderer.
  lastPose=-1e9f;stored=false;
 }else{
 if(!small){batches::invalidate();quarter::moved=quarter::scorched=false;}
 if(skip){count=savedPart=staticEnd;}else if(reuse){
  // The cached pixels already include all opaque layers. A hardware
  // pass at this pose may have left its terrain ranges in the globals.
  // Do not shade the new foreground vertices as soil or stone.
  landStart=landEnd=blockEnd=0;
  for(int i=0;i<W*H;i++){image[i]=cached[i];depth[i]=incr[i];}
 }else{
  profile=params[144];params[140]=params[134];params[133]=params[131];params[123]=Z;
  bool direct=!(small&&software::scene());
  if(direct){
  sky();nightSky();landStart=count;terrain();landEnd=count;
  masonry();blockEnd=count;
  // Submit the hull before the optional scenery. Large stands previously
  // reached CAP first, dropping the entire ship or just its far wing.
  drawShip();rooms::draw();sanctuary::galleries();commons::draw();metro::draw();metro::drawLoads();quarter::draw();farmland::rowsDraw();highways::draw();keeps::draw();
  if(!gpu)walkTrees::begin();
  if(h<treeCeiling())forestScene();
  walkTrees::collecting=false;
  if(h<36){flora();farmland::cropDraw();}
  winter::square();
  cast();
  }
  if(gpu){
   staticEnd=count;lastPose=T;wetAt=wet;rev=revision;
   memcpy(pose,params,20*sizeof(float));pose[20]=W;pose[21]=H;pose[22]=Z;
  }else rev=0;
  if(!gpu){
   if(direct){
   U clear=pack(haze);
   for(int i=0;i<W*H;i++){depth[i]=0;image[i]=clear;}
   if(quick){
    raster(landEnd,count);raster(landStart,landEnd);raster(0,landStart);
   }else raster(0,count);
   }
   walkTrees::paint();
   for(int i=0;i<W*H;i++){cached[i]=image[i];incr[i]=depth[i];}
   for(int i=0;i<20;i++)key[i]=params[i];key[20]=W;key[21]=H;
   if(params[16]==2){
    for(int i=0;i<12;i++)cachedPose[i]=params[100+i];
    cachedPose[12]=params[22];
   }
   count=0;landEnd=blockEnd=0;stored=true;
  }
 }
 }
 hiding::settle(!stream||batches::ranges[batches::Blocks][0]>=0,stream&&batches::insideRock);
 memset(zoo::logbook,0,sizeof zoo::logbook);
 interaction::used=0;
 care::targetCount=0;bonds::nPub=0;bonds::nWild=0;bonds::nItems=0;bonds::nLocal=0;bonds::nPets=mn(bonds::MAX,params[130]);
 if(!gpu)rev=0;
 dynamicBase=gpu?staticEnd:0;
 vertexLimit=dynamicBase+CAP;
 return count;
}
// The regular and instrumented paths execute these exact same passes.
// The profiler brackets individual calls without introducing clock imports.
#include "water.h"
#include "grain.h"
int titanBegin,titanEnd;
API(titanFirst) int titanFirst(){return titanBegin;}
API(titanLimit) int titanLimit(){return titanEnd;}
namespace crossing {
 V post;
 bool near;
 API(streetSign) float sign(float x,float y){
  near=(x||y)&&!modified(fl(x),fl(y))&&waterDepth(x,y)<.05f&&!woodland::builtOver(x,y);
  if(!near)return -1e8f;
  post={x,y,terrainZ(x,y)};
  return post.z;
 }
 void draw(){
  if(!near||h>85||sq(X-post.x)+sq(Y-post.y)>112*112)return;
  auto p=post;
  p.z=groundAt(p.x,p.y);
  float d=root(dot(p-eye,p-eye));
  space(p,0,1,d);
  rod(p-V{0,0,.14f},p+V{0,0,2.42f},.069f,.048f,rgb(0xa67845),6);
  for(int k=0;k<2;k++){
   V a=p+V{0,0,1.97f+k*.32f},b=k?V{.74f,0,0}:V{0,.74f,0};
   rod(a-b,a+b,.156f,.156f,rgb(0xe2ce98),4);
   rod(a-b*.97f,a+b*.97f,.161f,.161f,rgb(0x167069),4);
  }
 }
}
API(visualPass) int visualPass(int id){
 if(dive::active){
  if(id==1)dive::draw();
  return count;
 }
 switch(id){
  case 0: if(h<210||wildlifeView::enabled()){Supple rig;bonds::draw();}afterPets=count;break;
  case 1: if(h<210||wildlifeView::enabled()){Supple rig;fauna();}break;
  case 2: commons::moving();farmland::moving();crossing::draw();{Supple rig;if(params[247])outposts::render();explorers();}dragon::draw();break;
  case 3: titanBegin=count;if(params[252]||params[253]){Supple rig;summits::draw();}titanEnd=count;break;
  case 4: hollows::draw();rubble();seismic::render();fleet::render();spectacle::draw();wildfire::draw();slides::draw();break;
  // The volumes are small from high up, so they cost little there.
  case 5: weather::twister.on=0;if(h<=(weather::volume?9000:1200)&&params[134]==6)weather::cyclone();weather::hurricane();break;
  case 6: weather::describeFront();if(h<=1200&&params[134]==5)weather::haboob();break;
  case 7:{
   const int from=count;
   if(h<=1200){
    if(params[134]==4||params[134]==6&&weather::breadth>.4f)weather::lightning();
    weather::rain();
   }
   winter::flurry();fleeting::add(from,count);break;
  }
  case 8: stand::retire(stand::moving);stand::part=stand::moving;framewood::fittings::draw();boulders::hands=0;if(params[170]){grove::action();grove::fires();portable::draw();goods::draw();plumbingArt::draw();station::draw();orchard::draw();care::draw();angling::draw();}orchard::guests();lamps::lenses();break;
  case 9: strata::flowstone::channels();tide::draw();if(params[170]&&count<vertexLimit-30000)grove::hands();break;
 }
 return count;
}
API(rasterPass) void rasterPass(int a,int b){if(!gpu&&b>a)raster(a,b);}
float submerged;
API(waterEye) void waterEye(float depth){submerged=depth;}
API(finishFrame) int finishFrame(){
 interaction::recording=false;
 if(!gpu){
  // Light, water and smoke read the depth next, so give it back in metres.
  if(grove::inFront<count)for(int i=0;i<W*H;i++)if(depth[i]>nearer)depth[i]-=nearer;
  if(surveying){
   for(int i=0;i<W*H;i+=32){
    U mask=0;
    for(int k=i;k<i+32&&k<W*H;k++)if((image[k]>>24)==253){
     mask|=1u<<(k-i);image[k]|=0xff000000;
    }
    soilBits[i/32]=mask;
   }
  }
  interaction::finish();
  // Apply local lighting after the cached and moving depth layers agree.
  if(!dive::active&&lamps::active()){
   V tint=mix(V{.15f,.235f,.405f},V{1,1,1},params[174])+V{.23f,.05f,-.06f}*params[179];
   lamps::apply(tint,true,batches::live&&batches::insideRock);
  }
  if(submerged>0){
   float light=(.26f+.74f*grove::daylight)/(1+.049f*submerged);
   float transition=sm(0,.4f,submerged);
   // Depth buffer stores reciprocal metres. Use it directly so this
   // fallback needs no ray march or second framebuffer.
   for(int row=0;row<H;row++){
    float u=front.z+up.z*((H*.5f-row)/fov);
    V fog=mix(rgb(0x05263f),rgb(0x188897),sm(-.6f,.8f,u))*light;
    for(int i=row*W;i<(row+1)*W;i++){
     float d=depth[i];if(d>2.6f)continue;
     V c=unpack(image[i]);
     V atten={d/(d+.22f),d/(d+.068f),d/(d+.045f)};
     image[i]=pack(mix(c,fog+(c*V{.78f,.99f,1}-fog)*atten,transition));
    }
   }
  }
 }
 return seen;
}
API(render) int render(int w,int hgt,int hardware,int hullCount){
 prepareFrame(w,hgt,hardware,hullCount);
 for(int i=0;i<10;i++)visualPass(i);
 if(!gpu)raster(0,count);
 return finishFrame();
}
// Share the actual terrain rings, camera and depth buffer across solid
// worlds. No separate floating layer for the hull or the explorer.
API(surfaceCrew) void surfaceCrew(int width,int height,int hullCount,U id,int kind,int east,int north){
 if(width<=0||height<=0||width>PIX/height)return;
 V oldSun=sun;
 // This pass owns the terrain lattice and framebuffer until Earth returns.
 batches::invalidate();flightStream=false;
 W=width;H=height;gpu=0;nHull=hullCount;count=0;dynamicBase=0;vertexLimit=CAP;grove::inFront=grove::Nothing;
 quick=compact=stored=shadowPass=false;guard=0;
 regolith::active=true;regolith::frame(id,east,north);regolith::kind=kind;
 regolith::pigment={params[115],params[116],params[117]};
 X=params[0];Y=params[1];h=params[2];Z=params[21]+h;T=params[3];wet=0;cloud=-1;
 chartEast=params[118];modelTile=modelTail=cameraTail={};
 eye={X,Y,Z};viewScale=params[6]*.5f;aspect=viewScale*W/H;fov=H/(2*viewScale);
 right={params[7],params[8],params[9]};up={params[10],params[11],params[12]};front={params[13],params[14],params[15]};
 sun={params[171],params[172],params[173]};
 landStart=landEnd=blockEnd=0;
 bool bare=kind==1||kind==3;
 float daylight=sm(-.27f,.3f,sun.z);
 V oldHaze=haze;
 haze=bare?V{15,18,28}:mix(V{50,36,46},mix(regolith::pigment,V{246,216,199},.66f),.52f+.48f*daylight);
 V zenith=bare?V{2,4,12}:mix(V{21,21,43},kind==11?V{68,133,198}:regolith::pigment*.62f,daylight);
 for(int j=0;j<H;j++){
  V ray=front+up*((H*.5f-j-.5f)/fov);
  U col=pack(mix(haze,zenith,sm(-.035f,.6f,ray.z)));
  for(int k=j*W;k<(j+1)*W;k++){image[k]=col;depth[k]=0;}
 }
 landing::offworld=true;
 terrain();landEnd=blockEnd=count;
 if(params[16]==2)spaceship(X,Y,Z,0,true);
 else if(params[16]==1)spaceship(params[112],params[113],params[119]+landing::deployed,params[19]);
 landing::offworld=false;
 auto p=grove::pilot;
 if(p[0]&&(p[4]||front.z<-.42f)){
  fade=0;grove::Motion motion;grove::legs(eye-V{p[1],p[2],p[3]},motion);
 }
 lamps::lenses();
 raster(0,count);
 if(lamps::ship())lamps::apply({1,1,1},false);
 // No suspended air on the Moon. Reveal the orbital landscape through
 // the outer mesh rings, and stars through empty pixels. Evaluate the
 // footprint in chart space so the shorter polar axis also feathers.
 if(kind==1){
  const float edge=sq(chartEdge()),blend=sm(8200,1900,h);
  for(int j=0;j<H;j++){
   V row=front+up*((H*.5f-j-.5f)/fov);
   for(int i=0;i<W;i++){
    int k=j*W+i;
    if(depth[k]<=0){image[k]=0;continue;}
    if(depth[k]>1.f/300)continue; // cabin, gear, suit and nearby ground
    V p=(row+right*((i+.5f-W*.5f)/fov))*(1/depth[k]);
    float r2=(sq(p.x/chartEast)+sq(p.y))*edge;
    float weight=blend*(1-sm(.16f,.94f,r2));
    image[k]=(image[k]&0xffffff)|(U(255*weight+.5f)<<24);
   }
  }
 }
 regolith::active=false;haze=oldHaze;sun=oldSun;chartEast=1;
}
// The explorer and the held tool alone, over clear pixels. The orbital
// view has no surface mesh to share a depth buffer with, so draw only the
// box they cover. Oversample it within the pixel budget for smooth edges.
// Returns left, top, width and height in view pixels, then the raster size.
API(suitLayer) float* suitLayer(int width,int height,int budget){
 static float box[6];
 box[2]=box[3]=box[4]=box[5]=0;
 if(width<=0||height<=0||budget>PIX)return box;
 const int oldW=W,oldH=H,oldCount=count,oldLimit=vertexLimit,oldLand=landStart,oldEnd=landEnd,oldBlock=blockEnd,oldUsed=interaction::used;
 const bool oldGpu=gpu,oldQuick=quick,oldCompact=compact;
 const float oldX=X,oldY=Y,oldZ=Z,oldh=h,oldT=T,oldFov=fov,oldAspect=aspect,oldScale=viewScale,oldGuard=guard,oldFade=fade,oldEast=chartEast;
 const float oldDay=grove::daylight,oldDusk=grove::dusk;
 const V oldEye=eye,oldRight=right,oldUp=up,oldFront=front,oldSun=sun,oldTail=cameraTail,oldTile=modelTile,oldModel=modelTail;
 float oldLamps[20];
 for(int i=0;i<20;i++){oldLamps[i]=lamps::source[i];lamps::source[i]=0;}
 // Retained ground geometry stays in place below the dynamic tail.
 const int first=dynamicBase;
 W=width;H=height;gpu=quick=compact=false;guard=0;count=first;vertexLimit=first+CAP;
 landStart=landEnd=blockEnd=first;interaction::used=0;
 X=params[0];Y=params[1];h=params[2];Z=params[21]+h;T=params[3];
 chartEast=1;modelTile=modelTail=cameraTail={};
 eye={X,Y,Z};viewScale=params[6]*.5f;aspect=viewScale*W/H;fov=H/(2*viewScale);
 right={params[7],params[8],params[9]};up={params[10],params[11],params[12]};front={params[13],params[14],params[15]};
 sun={params[176],params[177],params[178]};
 grove::daylight=params[174];grove::dusk=params[179];airGone=params[175];
 grove::hands();
 float x0=W,x1=0,y0=H,y1=0;
 for(int i=first;i<count;i++){
  V p=verts[i].p;float k=fov/p.z,x=W*.5f+p.x*k,y=H*.5f-p.y*k;
  x0=mn(x0,x);x1=mx(x1,x);y0=mn(y0,y);y1=mx(y1,y);
 }
 x0=mx(0,fl(x0)-2);y0=mx(0,fl(y0)-2);x1=mn(W,fl(x1)+3);y1=mn(H,fl(y1)+3);
 if(count>first&&x1>x0&&y1>y0){
  const float w=x1-x0,v=y1-y0,s=mn(2,root(budget/(w*v)));
  // Shear the box to the middle of a smaller frame at the same depth.
  const float dx=(W*.5f-x0-w*.5f)/fov,dy=(H*.5f-y0-v*.5f)/fov;
  for(int i=first;i<count;i++){V &p=verts[i].p;p.x+=p.z*dx;p.y-=p.z*dy;}
  const float lens=fov;
  W=mx(1,fl(w*s));H=mx(1,fl(v*s));fov*=s;
  for(int i=0;i<W*H;i++){image[i]=0;depth[i]=0;}
  raster(first,count);
  // Emissive pixels carry no alpha while local lights are active.
  const bool lit=lamps::active();
  const V tint=mix(V{.15f,.235f,.405f},V{1,1,1},params[174])+V{.23f,.05f,-.06f}*params[179];
  const V flame=lamps::source[15]?lamps::point(12):front*.66f-right*.3f;
  if(lit)for(int j=0;j<H;j++){
   const V row=front+up*((height*.5f-y0-(j+.5f)/s)/lens);
   for(int i=0;i<W;i++){
    const int k=j*W+i;
    if(depth[k]<=0)continue;
    if(image[k]>>24){
     V c=unpack(image[k]),result=c*tint;
     if(params[180]){
      V a=(row+right*((x0+(i+.5f)/s-width*.5f)/lens))*(1/depth[k])-flame;
      const float heat=mn(2.6f,params[180]*lamps::fire(dot(a,a)))*(1-.72f*tint.x);
      result=result+(c+V{17,17,17})*V{.84f,.50f,.21f}*heat;
      result={lamps::shoulder(result.x),lamps::shoulder(result.y),lamps::shoulder(result.z)};
     }
     image[k]=pack(result);
    }
    image[k]|=0xff000000;
   }
  }
  box[0]=x0;box[1]=y0;box[2]=W/s;box[3]=H/s;box[4]=W;box[5]=H;
 }
 for(int i=0;i<20;i++)lamps::source[i]=oldLamps[i];
 W=oldW;H=oldH;count=oldCount;vertexLimit=oldLimit;landStart=oldLand;landEnd=oldEnd;blockEnd=oldBlock;interaction::used=oldUsed;
 gpu=oldGpu;quick=oldQuick;compact=oldCompact;
 X=oldX;Y=oldY;Z=oldZ;h=oldh;T=oldT;fov=oldFov;aspect=oldAspect;viewScale=oldScale;guard=oldGuard;fade=oldFade;chartEast=oldEast;
 grove::daylight=oldDay;grove::dusk=oldDusk;airGone=0;
 eye=oldEye;right=oldRight;up=oldUp;front=oldFront;sun=oldSun;cameraTail=oldTail;modelTile=oldTile;modelTail=oldModel;
 return box;
}
API(first) int first(){return landStart;}
API(last) int last(){return landEnd;}
API(survey) int survey(){return seen;}
#include "champions.h"

// Commit the complete surveyed course in one revision. Coordinates and
// end grades are stored in the edit journal, independent of the camera.
API(drawRiver) int drawRiver(int n,int radius,int topCm,int bottomCm){
 using namespace drawn;
 if(n<2||n>points||radius<3||radius>12000||drawn::count>=limit||
    topCm<=bottomCm||topCm>1500000||bottomCm< -1500000)return 0;
 for(int i=0;i<2*n;i++)if(ab(pen[i])>(i%2?16000000:30000000))return 0;
 Course r{};
 r.begin=r.end=drawn::used;r.r=radius;r.span=mx(32,mn(5500,3*r.r));
 r.head=topCm*.01f;r.mouth=bottomCm*.01f;
 float x=pen[0],y=pen[1];
 r.west=r.east=x;r.south=r.north=y;
 auto point=[&](float a,float b){
  float d=root(sq(a-x)+sq(b-y));
  if(d<.25f||r.end==capacity)return;
  drawn::line[r.end++]={x,y,(a-x)/d,(b-y)/d,r.length,d};
  x=a;y=b;r.length+=d;
  r.west=mn(x,r.west);r.east=mx(x,r.east);
  r.south=mn(y,r.south);r.north=mx(y,r.north);
 };
 if(drawn::used+2*n-3>capacity)return 0;
 // Cut the corners while retaining both tie-in points.
 for(int i=2;i<2*n-2;i+=2){
  point(mix(pen[i],pen[i-2],.19f),mix(pen[i+1],pen[i-1],.19f));
  point(mix(pen[i],pen[i+2],.19f),mix(pen[i+1],pen[i+3],.19f));
 }
 point(pen[2*n-2],pen[2*n-1]);
 if(r.length<mx(6,2*r.r)||r.length>2000000)return 0;
 float pad=r.r+r.span;
 r.west-=pad;r.south-=pad;r.east+=pad;r.north+=pad;
 rivers[drawn::count++]=r;drawn::used=r.end;++drawn::epoch;
 ++revision;bedCache::last=bedCache::baseline=revision;stored=false;
 runoff::interrupt();
 for(int i=0;i<runoff::tiles;i++){
  auto &t=runoff::tile[i];
  if(!r.contains(8*t.x,8*t.y,8))continue;
  for(int j=0;j<64;j++){
   if(drawn::sample(8*t.x+(j&7),8*t.y+(j>>3)).id!=drawn::count-1)continue;
   auto &cell=runoff::cells[64*i+j];
   cell.depth=-1;cell.axisKnown=false;
   t.dirty=runoff::pending=true;
  }
 }
 ++runoff::layout;++runoff::epoch;
 return 1;
}
