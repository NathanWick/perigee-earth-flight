#include "moon-craters.h"
// Impact craters in the ground of the Moon. Those wider than 0.252% of the
// Moon are the real ones, in their real places, so that they sit under the
// photograph drawn from space. Smaller ones come from nested lattices: each
// cell holds at most one, a pure function of its address, and the shares
// follow the count of the real Moon. Bowls, rims and ejecta are real relief:
// feet, digging, landing and the drawn ground all read it. public/regolith.js
// repeats this in GLSL for the orbital view. Change both together, then run
// source/test-craters.mjs.
namespace craters {
constexpr int LAYERS=10,TILE=13,COARSEST=16;
// 1 is the ground of builds 273 to 285, kept under what was built on it.
int edition=2;
int layers(){return edition==2?10:5;}
int cellBits(int layer){return COARSEST-(edition==2?1:2)*layer;}
// The part of the cells that hold a crater. The last share continues a mix
// where half the width means four times as many.
float share(int layer){return edition!=2?.95f:layer==0?.935f:layer==1?.62f:layer==2?.412f:.42f;}
U scatter(U x,U y){
 U n=x*1597334677u^y*3812015801u;
 n=(n^(n>>15))*2246822519u;return n^(n>>13);
}
struct Address {int cell;float at;};
// Whole tiles stay in integers. Only the offset inside a cell is a float.
Address locate(int tile,float local,int bits){
 if(bits>=TILE){
  int q=bits-TILE;
  float u=(float(tile&((1<<q)-1))*(1<<TILE)+local)/float(1<<bits);
  int i=fl(u);return {(tile>>q)+i,u-i};
 }
 float u=local/float(1<<bits);
 int i=fl(u);return {int(U(tile)<<(TILE-bits))+i,u-i};
}
float rounded(float a,float b,float k){
 float h=mx(k-ab(a-b),0);
 return mn(a,b)-h*h/(4*k);
}
// t is the distance from the middle in crater radii.
float hollow(float r){
 if(r<2000)return .34f*r;
 if(r<16000)return 680+.06f*(r-2000);
 // Wide craters are shallow for their size, and basins filled with lava.
 return r<150000?1520*root(root(r*(1.f/16000))):2660*root(150000/r);
}
float profile(float t,float r,float age,float depth){
 depth*=age;
 float lip=depth*.27f;
 float broad=sm(1800,7000,r),floor=.6f*broad;
 float s=mx(0,t-floor)/(1-floor),e=mx(0,2-t);
 float bowl=-depth+(depth+lip)*s*s,skirt=lip*e*e*e;
 float z=rounded(bowl,skirt,depth*(.42f-.36f*age));
 // The floor of a very large crater rebounds into a central mountain.
 float peak=mx(0,1-sq(t/.24f));
 return z+broad*(1-sm(200000,500000,r))*.5f*depth*peak*peak;
}
struct Pit {float x,y,r,age,a,b,shrink,depth;};
// The craters that reach one patch of ground, in metres from its corner.
// Terrain is sampled in coherent sweeps, so nearly every query finds its
// patches ready and most of those are empty.
struct Patch {bool ready;int i,j,n;Pit pits[4];};
Patch patches[LAYERS][8][8];
void survey(Patch &out,int layer,int i,int j,int span){
 const int bits=cellBits(layer),split=TILE-span;
 const float filled=share(layer);
 const float size=1<<bits,reach=1<<span;
 // Address of the middle of the patch. Patches never straddle half a cell.
 int east=i>>split,north=j>>split;
 float x=((i&((1<<split)-1))+.5f)*reach,y=((j&((1<<split)-1))+.5f)*reach;
 out.ready=true;out.i=i;out.j=j;out.n=0;
 auto row=locate(north,y,bits);
 int above=row.at>=.5f;
 for(int v=row.cell-1+above;v<=row.cell+above;v++){
  // The chart squeezes longitude toward the poles. Widen the cells of a
  // row by a power of two and craters stay round all the way there.
  float shrink=mx(.18f,cos1((v+.5f)*(size/6371000)));
  int wide=shrink>.999f?0:shrink>=.5f?1:shrink>=.25f?2:3;
  auto column=locate(east,x,bits+wide);
  int right=column.at>=.5f;
  for(int u=column.cell-1+right;u<=column.cell+right;u++){
   U h=scatter(U(u)+U(layer)*(edition==2?2654435769u:65536u),U(v)),k=h*2654435761u;k^=k>>15;
   if((k>>22)*(1.f/1023)>filled*(1<<wide)*shrink)continue;
   float pick=(k&1023)*(1.f/1023);
   float r=size*(edition==2?.1225f/root(1-.75f*pick):.055f+.19f*pick*(layer<3?1:pick));
   float dx=(u-column.cell-column.at+(h&1023)*(1.f/1023))*size*(1<<wide);
   float dy=(v-row.cell-row.at+((h>>10)&1023)*(1.f/1023))*size;
   if(mx(0,ab(dx)-reach*.5f)*shrink>2.1f*r||ab(dy)-reach*.5f>2.1f*r)continue;
   out.pits[out.n++]={dx+reach*.5f,dy+reach*.5f,r,.3f+.7f*((h>>20)&1023)*(1.f/1023),
    ((k>>10)&31)*(1.f/31)-.5f,((k>>15)&31)*(1.f/31)-.5f,shrink,hollow(r)};
  }
 }
}
// The real craters. MOON_CRATERS holds longitude, latitude and the root of the
// radius of each as shares of 65536. The Moon of the game is as wide as its Earth, so they
// are 3.67 times as wide as the real ones and as large a part of the view.
constexpr int REACHED=360000,AROUND=40030174,CELLS=128,BANDS=64,LONGEST=64;
struct Site {int x,y;float r,age,a,b,shrink,depth;};
Site site(int i){
 const auto *s=MOON_CRATERS+3*i;
 U k=U(i+1)*2654435761u;k^=k>>15;k*=2246822519u;k^=k>>13;
 Site out;
 out.x=int((long long)s[0]*AROUND>>16)-AROUND/2;
 out.y=int((long long)s[1]*(AROUND/2)>>16)-AROUND/4;
 out.r=4600000*sq(s[2]*(1.f/65535));
 out.age=.5f+.5f*(k&1023)*(1.f/1023);
 out.a=((k>>10)&31)*(1.f/31)-.5f;out.b=((k>>15)&31)*(1.f/31)-.5f;
 out.shrink=mx(.18f,cos1(out.y*(1.f/6371000)));
 out.depth=hollow(out.r);
 return out;
}
// Which craters reach each cell of a coarse chart of the Moon.
unsigned short reachList[REACHED];
int reachStart[CELLS*BANDS+1];
template<class F> void cover(int i,F visit){
 auto s=site(i);
 const float cell=float(AROUND)/CELLS,reach=2.3f*s.r;
 float edge=mx(.18f,cos1(mn(1.5f,ab(float(s.y))/6371000+reach/6371000)));
 int half=int(reach/(edge*cell))+1,row=fl((s.y+AROUND/4)/cell),tall=int(reach/cell)+1,column=fl((s.x+AROUND/2)/cell);
 if(2*half+1>CELLS)half=CELLS/2-1;
 for(int v=row-tall;v<=row+tall;v++)if(v>=0&&v<BANDS)
  for(int u=column-half;u<=column+half;u++)visit(v*CELLS+(u&(CELLS-1)));
}
void chart(){
 static bool done;
 if(done)return;
 done=true;
 for(int i=0;i<MOON_CRATER_COUNT;i++)cover(i,[](int c){reachStart[c+1]++;});
 for(int c=0;c<CELLS*BANDS;c++)reachStart[c+1]+=reachStart[c];
 static int filled[CELLS*BANDS];
 for(int i=0;i<MOON_CRATER_COUNT;i++)cover(i,[i](int c){
  int at=reachStart[c]+filled[c]++;
  if(at<REACHED)reachList[at]=(unsigned short)i;
 });
}
struct Region {bool ready;int i,j,n;float cosine,sine;Pit pits[LONGEST];};
Region regions[16][16];
int longest;
void survey(Region &out,int i,int j){
 chart();
 out.ready=true;out.i=i;out.j=j;out.n=0;
 const int size=1<<TILE,x=i*size,y=j*size;
 out.cosine=cos1((y+size/2)*(1.f/6371000));out.sine=sin1((y+size/2)*(1.f/6371000));
 const float cell=float(AROUND)/CELLS;
 int row=fl((y+size/2+AROUND/4)/cell),column=int(fl((x+size/2+AROUND/2)/cell))&(CELLS-1);
 row=row<0?0:row>=BANDS?BANDS-1:row;
 int c=row*CELLS+column;
 const float here=mx(.18f,out.cosine);
 for(int n=reachStart[c];n<reachStart[c+1]&&n<REACHED;n++){
  auto s=site(reachList[n]);
  int dx=s.x-x,dy=s.y-y;
  if(dx>AROUND/2)dx-=AROUND;else if(dx<-AROUND/2)dx+=AROUND;
  float squeeze=here*s.shrink;
  float a=mx(0,ab(float(dx)-size*.5f)-size*.5f),b=mx(0,ab(float(dy)-size*.5f)-size*.5f);
  if(.97f*squeeze*a*a+b*b>5.3f*s.r*s.r)continue;
  if(out.n<LONGEST)out.pits[out.n++]={float(dx),float(dy),s.r,s.age,s.a,s.b,s.shrink,s.depth};
  if(out.n>longest)longest=out.n;
 }
}
// Slumped walls and rubble keep the rim from being a perfect circle.
float ring(const Pit &p,float c,float s){
 return 1+.10f*(p.a*(c*c-s*s)+p.b*2*c*s)+.05f*(p.b*c*(c*c-3*s*s)+p.a*s*(3*c*c-s*s));
}
float landmarks(int east,int north,float x,float y){
 int u=fl(x/(1<<TILE)),v=fl(y/(1<<TILE)),i=east+u,j=north+v;
 auto &region=regions[j&15][i&15];
 if(!region.ready||region.i!=i||region.j!=j)survey(region,i,j);
 x-=u*(1<<TILE);y-=v*(1<<TILE);
 float turn=(y-(1<<(TILE-1)))*(1.f/6371000);
 float here=mx(.18f,region.cosine*(1-.5f*turn*turn)-region.sine*turn),z=0;
 for(int n=0;n<region.n;n++){
  const auto &p=region.pits[n];
  float squeeze=root(here*p.shrink),dx=(x-p.x)*squeeze,dy=y-p.y,d2=dx*dx+dy*dy;
  if(d2>=5.3f*p.r*p.r)continue;
  float d=root(d2),t=d/(p.r*ring(p,dx/mx(d,.001f),dy/mx(d,.001f)));
  if(t<2)z+=profile(t,p.r,p.age,p.depth);
 }
 return z;
}
float relief(int east,int north,float x,float y){
 float z=edition==2?landmarks(east,north,x,y):0;
 for(int layer=0;layer<layers();layer++){
  const int bits=cellBits(layer),span=bits>TILE?TILE:bits-1;
  const float reach=1<<span;
  int u=fl(x/reach),v=fl(y/reach);
  int i=int(U(east)<<(TILE-span))+u,j=int(U(north)<<(TILE-span))+v;
  auto &patch=patches[layer][j&7][i&7];
  if(!patch.ready||patch.i!=i||patch.j!=j)survey(patch,layer,i,j,span);
  for(int n=0;n<patch.n;n++){
   const auto &p=patch.pits[n];
   float dx=(x-u*reach-p.x)*p.shrink,dy=y-v*reach-p.y,d2=dx*dx+dy*dy;
   if(d2>=4.4f*p.r*p.r)continue;
   float d=root(d2),t=d/(p.r*ring(p,dx/mx(d,.001f),dy/mx(d,.001f)));
   if(t<2)z+=profile(t,p.r,p.age,p.depth);
  }
 }
 return z;
}
void choose(int kind){
 edition=kind;
 for(auto &layer:patches)for(auto &row:layer)for(auto &p:row)p.ready=false;
}
API(moonCraters) const unsigned short* catalog(){return MOON_CRATERS;}
API(moonCraterCount) int siteCount(){return MOON_CRATER_COUNT;}
API(moonCrowding) int crowding(){chart();return longest*1000000+reachStart[CELLS*BANDS];}
}
