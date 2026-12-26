// Sparse, 1 m voxel columns. Unedited terrain keeps its continuous relief.
// A modified column can have separate floors, overhangs, roofs and tunnels.
// Extended cells use unused byte values. 0..14 and the original
// operation codes retain their meanings. No extra per-column storage.
int matOf(int v){return v<64?v:1+(v-64)/12;}
int formOf(int v){return v<64?0:1+(v-64)%12;}
int piece(int material,int form){return 64+12*(material-1)+form-1;}
bool partial(int m){return m>=64&&m<232&&formOf(m)<12&&(matOf(m)<=5||matOf(m)>=9);}
float sliceHeight(int form,float u,float v){
 if(form<4)return form*.25f;
 switch(form%4){case 0:return u;case 1:return v;case 2:return 1-u;default:return 1-v;}
}
float bottomAt(int m,float u,float v){
 int form=formOf(m);return form>=8?sliceHeight(form,u,v):0;
}
float topAt(int m,float u,float v){
 int form=formOf(m);return !form||form>=8?1:sliceHeight(form,u,v);
}
constexpr int MAXCOL=81920+16384,LOW=48,HIGH=80;
struct Column{
 int x,y,base,top,lo,hi;
 B cell[LOW+HIGH];
 int get(int z)const{return z<base-LOW?7:z>=top?0:cell[z-base+LOW];}
};
Column columns[MAXCOL];
int slots[262144],used;
bool stored;
namespace slides {float lift(double,double);}
namespace runoff {void regionalChange(int,int,int);namespace passage{void altered(int,int,int);}float floorShift(float,float);void reset();constexpr int anyReach=1<<30;void changed(int,int,int,int reach=anyReach);void touch(int,int);bool sealed(int,int);}
#include "tracks.h"
#include "history.h"

API(worldRevision) U worldRevision(){return revision;}
B cuts[512*512];
API(maskData) B* maskData(){return cuts;}
API(size) int size(){return used+framewood::total;}
int hashSlot(int x,int y){
 int i=seed(x,y)&262143;
 while(slots[i]){
  auto &c=columns[slots[i]-1];
  if(c.x==x&&c.y==y)break;
  i=(i+1)&262143;
 }
 return i;
}
Column* lookup(int x,int y){
 if(!used)return nullptr;
 int k=slots[hashSlot(x,y)];return k?columns+k-1:nullptr;
}
int natural(int x,int y){return int(fl(terrainZ(x+.5f,y+.5f)+.5f));}
namespace sanctuary {extern int last;}
namespace joinery {void reset();extern U mask[MAXCOL];}
namespace weather {void resetFoliage();}
namespace nature::minds{void clearHabits();}
API(resetWorld) void resetWorld(){
 nature::minds::clearHabits();
 weather::resetFoliage();damage::reset();metro::rebuild();heaps::clear();heaps::unsettle();
 drawn::clear();framewood::reset();runoff::reset();tracks::reset();sanctuary::last=0;joinery::reset();
 ++revision;strata::clear();sculpt::clear();memset(slots,0,sizeof slots);used=0;stored=false;
 memset(cuts,0,sizeof cuts);heaps::settle();
}
API(solidAt) int solidAt(int x,int y,int z){
 if(int wood=framewood::solid(x+.5f,y+.5f,z,1))return wood;
 auto c=lookup(x,y);return c?c->get(z):strata::solid(x,y,z+.5f)?7:0;
}
API(frameAt) int frameAt(float x,float y){return framewood::nearby(x,y)||commons::local(x,y)||heaps::near(x,y)||adrift::near(x,y)||metro::inside(x,y)||metro::near(x,y)||quarter::near(x,y)||fleet::aboard(x,y)||station::yard::nearby(x,y);}
API(modified) int modified(int x,int y){return lookup(x,y)!=nullptr||framewood::solid(x+.5f,y+.5f,-50,110);}
float terrainTop(float x,float y){
 auto c=lookup(fl(x),fl(y));const float heap=slides::lift(x,y);
 if(!c)return terrainZ(x,y)+runoff::floorShift(x,y)+heap;
 return c->top-1+topAt(c->get(c->top-1),x-c->x,y-c->y)+heap;
}
API(elevation) float elevation(float x,float y){return station::yard::contact<true>(x,y,1e8f,commons::floor(x,y,1e8f,framewood::floor(x,y,1e8f,highways::floor(x,y,1e8f,terrainTop(x,y)))));}
API(terrainFoot) float terrainFoot(float x,float y,float below){
 auto c=lookup(fl(x),fl(y));
 if(!c){
  float shift=runoff::floorShift(x,y)+slides::lift(x,y);
  return strata::foot(x,y,below-shift)+shift;
 }
 for(int k=mn(c->top-1,fl(below));k>=c->base-LOW;k--){
  int m=c->get(k);if(!m)continue;
  float z=k+topAt(m,x-c->x,y-c->y);
  if(z<=below+.0001f&&z>k+bottomAt(m,x-c->x,y-c->y))return z;
 }
 return c->base-LOW;
}
API(stockFloor) float stockFloor(float x,float y,float below){return framewood::floor(x,y,below,-1e9f);}
API(footing) float footing(float x,float y,float below){return station::yard::contact<true>(x,y,below,commons::floor(x,y,below,framewood::floor(x,y,below,highways::floor(x,y,below,terrainFoot(x,y,below)))));}
float terrainCeiling(float x,float y,float feet){
 auto c=lookup(fl(x),fl(y));
 if(!c)return strata::ceiling(x,y,feet-runoff::floorShift(x,y)-slides::lift(x,y));
 for(int k=int(mx(fl(feet+.001f),c->base-LOW));k<c->top;k++){
  int m=c->get(k);if(!m)continue;
  float hi=k+topAt(m,x-c->x,y-c->y),lo=k+bottomAt(m,x-c->x,y-c->y);
  if(hi>feet+.001f&&hi>lo)return lo;
 }
 return 10000;
}
API(ceiling) float ceiling(float x,float y,float feet){return station::yard::contact<false>(x,y,feet,commons::ceiling(x,y,feet,framewood::ceiling(x,y,feet,highways::ceiling(x,y,feet,terrainCeiling(x,y,feet)))));}
bool change(int x,int y,int z,int mat){
 int idx=hashSlot(x,y);
 if(!slots[idx]){
  int b=natural(x,y);
  if(used>=MAXCOL||z<b-LOW||z>=b+HIGH||(!mat&&z>=b))return false;
  tracks::registerColumn(used,x,y);
  Column &c=columns[used];slots[idx]=++used;
  c.x=x;c.y=y;c.base=c.top=c.lo=c.hi=b;
  bool tube=hollows::tube(x+.5f,y+.5f)||strata::active;
  for(int j=0;j<LOW+HIGH;j++){
   int level=b+j-LOW;
   c.cell[j]=j>=LOW||tube&&!strata::solid(x,y,level+.5f)?0:j<LOW-3?7:6;
  }
 }
 auto &c=columns[slots[idx]-1];
 if(z<c.base-LOW||z>=c.base+HIGH||c.get(z)==mat)return false;
 c.cell[z-c.base+LOW]=mat;
 if(z<c.base&&((!mat&&z+1<c.base)||strata::cut(x,y)||hollows::tube(x+.5f,y+.5f)))runoff::passage::altered(x,y,z);
 c.lo=mn(c.lo,z);c.hi=mx(c.hi,z+1);
 c.top=mx(c.top,z+1);
 while(c.top>c.base-LOW&&!c.get(c.top-1))c.top--;
 return true;
}
// Two wide to seal the seam between adjacent blocks. Never replace a building.
int embankment(int x,int y,int heading){
 if(U(heading)>3||used>MAXCOL-24)return 0;
 constexpr int east[]={0,1,0,-1},north[]={1,0,-1,0};
 int u=east[heading],v=north[heading],placed=0;
 for(int j=0;j<12;j++)for(int i=0;i<2;i++){
  int a=x+u*j+v*i,b=y+v*j-u*i;
  auto *c=lookup(a,b);
  int z=natural(a,b);
  if(c){
   if(c->top>z&&c->get(c->top-1)!=2)continue;
   z=mx(z,c->top);
  }
  if(change(a,b,z,2))placed++;
 }
 if(placed)runoff::changed(x+u*6,y+v*6,18);
 return placed;
}
#include "impact.h"
// A regional crater changes the analytic bed. A pre-existing voxel
// column would otherwise keep its old base, roof and collision in midair.
// Compact only when an occupied cell was hit. Rebuild both indexes
// without clearing unrelated footprints, stock IDs or player edits.
void craterColumns(int x,int y,int radius){
 int write=0;
 for(int i=0;i<used;i++){
  auto &c=columns[i];
  if(sq(c.x+.5f-x)+sq(c.y+.5f-y)<sq(float(radius)))continue;
  if(i!=write){
   columns[write]=c;
   joinery::mask[write]=joinery::mask[i];
  }
  ++write;
 }
 if(write==used)return;
 memset(joinery::mask+write,0,(used-write)*sizeof(U));
 used=write;
 memset(slots,0,sizeof slots);
 memset(tracks::buildings,0,sizeof tracks::buildings);
 for(int i=0;i<used;i++){
  auto &c=columns[i];
  slots[hashSlot(c.x,c.y)]=i+1;
  tracks::registerColumn(i,c.x,c.y);
 }
}
// A crater, burn, fill or grade of ordinary size changes only its footprint.
// Keep the same survey, water and edit path, but preserve distant cached
// samples. Name the place first: the survey for the stroke fills the caches.
// Fire and clearing take only what grows, so they change the ground's colour.
void footprint(int x,int y,int r,bool tint=false){
 if(tint&&r>=3&&r<=1500000){bedCache::brush(x,y,r+8,true,true);return;}
 if(r>=3&&r<=4096&&ab(float(x))<=30000000&&ab(float(y))<=16000000)bedCache::brush(x,y,int(r*damage::apron)+8,true);
 else bedCache::last=bedCache::baseline=revision;
}
// Craters that touch share their water, so a stroke can fill or drain any of
// those it is connected to. The change then has the reach of all of them.
void basins(int kind){
 if(kind>=47||bedCache::baseline==revision||regions::affectedCount<=int(kind==44))return;
 const auto &e=regions::list[regions::size-1];
 float west=e.x-e.r,east=e.x+e.r,south=e.y-e.r,north=e.y+e.r;
 for(int i=0;i<regions::affectedCount;i++){
  auto &s=regions::list[regions::affected[i]];
  west=mn(west,s.x-s.r);east=mx(east,s.x+s.r);south=mn(south,s.y-s.r);north=mx(north,s.y+s.r);
 }
 const float r=.5f*root(sq(east-west)+sq(north-south));
 if(r>8192)bedCache::baseline=revision;
 else bedCache::widen(fl((west+east)*.5f),fl((south+north)*.5f),int(r*damage::apron)+8);
}
// A surveyed grade must replay from the measured value even if the
// lake that supplied it has drained or the clock has advanced.
API(levelRegion) int levelRegion(int x,int y,int radius,int cm){
 if(cm < -1500000||cm>1500000)return 0;
 ++revision;footprint(x,y,radius);
 if(!regions::add(x,y,radius,46,cm*.01f,false))return 0;
 basins(46);
 stored=false;
 runoff::regionalChange(x,y,radius);
 return 1;
}
// The wind of an explosion with a crater of radius `r` reaches seven times as
// far. Call it right after the edit that made the crater, now and on replay.
API(blowDown) int blowDown(int x,int y,float r,int day){
 const int reach=int(mn(1500000,history::gale*r));
 if(reach<3)return 0;
 ++revision;footprint(x,y,reach,true);
 if(!regions::add(x,y,reach,regions::Gale,0,false))return 0;
 regions::fireDate(day);stored=false;
 return 1;
}
// Ground that slid away (44) or came to rest (45), with the day it did. Not a
// crater: nothing is scorched and no block breaks. Trees there fall the way it
// went, and the land grows over again. public/forge.js dates it by its id.
API(earthSlip) int earthSlip(int x,int y,int r,int kind,int day,float east,float north){
 if((kind!=44&&kind!=45)||r<3||r>400)return 0;
 ++revision;footprint(x,y,r);
 if(!regions::add(x,y,r,kind,0,false))return 0;
 regions::slipDate(day,east,north);
 basins(kind);stored=false;
 runoff::regionalChange(x,y,r);
 return 1;
}
API(edit) int edit(int x,int y,int z,int mat){
 // Every edit names its place, or the ground is worked out anew to the horizon.
 ++revision;
 if(mat==237){bedCache::brush(x,y,4);stored=false;metro::forget(x,y);return metro::smash(x,y,z);}
 if(mat==236){bedCache::brush(x,y,1,true);stored=false;return metro::raze(x+.5f,y+.5f)||heaps::raze(x+.5f,y+.5f);}
 if(mat>=20&&mat<=31)bedCache::brush(x,y,sculpt::brushRadius(z,mat)+3,true);
 else if((mat>=32&&mat<=35)||mat==38)bedCache::brush(x,y,mat==32||mat==38?6:z>=1000000?8:4);
 else if(mat==37||mat==39)bedCache::brush(x,y,mat==39?41:13);
 if(mat==39){stored=false;return strata::chamber(x,y,z);}
 if(mat>=44&&mat<=48){
  footprint(x,y,z<0?-z:z,mat>=47);
  // Negative radius tags the new fill falloff in the journal. Existing
  // positive stamps always replay the original field without migration.
  bool playerFill=mat==45&&z<0&&z>=-1500000;
  if(playerFill)z=-z;
  if(!regions::add(x,y,z,mat,terrainZ(x,y),playerFill))return 0;
  if(mat==44){damage::record(x,y,z);craterColumns(x,y,z);}
  basins(mat);
  stored=false;
  if(mat<47)runoff::regionalChange(x,y,z);
  return 1;
 }
 if(mat==19){
  if(z< -51200001||z>230400255)return 0;
  int n=sculpt::brush(x,y,z,mat);
  if(z==-51200001){
   // This tag changes the colour and ground cover only.
   bedCache::till(x,y);
   if(n)stored=false;
  }else{
   // Plow strokes overlap, so many land on soil that is already tilled.
   // Name the spot even then: a revision without one refreshes the world.
   bedCache::brush(x,y,n?6:0,true);
   if(n){stored=false;runoff::changed(x,y,4);}
  }
  return n;
 }
 if(mat==43){
  int r=z>=1000000?7:3;
  bedCache::brush(x,y,r+2,true);stored=false;
  int n=sculpt::brush(x,y,z,mat);
  if(n)runoff::changed(x,y,r);
  return n;
 }
 if(mat==38){if(z!=35&&z!=50)return 0;stored=false;int n=sculpt::brush(x,y,z,mat);if(n)runoff::changed(x,y,3);return n;}
 if(mat==37){stored=false;int n=sculpt::brush(x,y,0,mat);if(n)runoff::changed(x,y,10);return n;}
 if(mat==36){
  const int along=6*(z%2?z<2?1:-1:0),up=6*(z%2?0:z<2?1:-1);
  bedCache::brush(x+along,y+up,11);stored=false;return embankment(x,y,z);
 }
 if(mat>=40&&mat<=42){bedCache::brush(x,y,24);stored=false;return fracture::smash(x,y,z,mat);}
 if(mat>=20&&mat<=35){
  stored=false;
  // Water cells made for a scoop in a dry fill would bring back the pond or
  // sea that lies buried far below it, on top of the hill.
  bool sealed=mat==32&&runoff::sealed(x,y);
  int n=mat>=33?strata::excavate(x,y,z,mat):sculpt::brush(x,y,z,mat);
  if(n&&!sealed){
   if(mat<=32)runoff::changed(x,y,mat==32?3:sculpt::brushRadius(z,mat));
   else runoff::changed(x,y,z>=1000000?6:1);
  }
  return n;
 }
 bedCache::brush(x,y,mat==8?10:4);
 runoff::touch(x,y);
 if(partial(mat)){stored=false;return change(x,y,z,mat);}
 if(mat<0||mat>14||mat==6||mat==7)return 0;
 stored=false;
 if(mat!=8){
  bool done=change(x,y,z,mat);
  if(done&&shoreDistance(x,y)<2)runoff::changed(x,y,2);
  return done;
 }
 int total=0;
 for(int j=-5;j<=5;j++)for(int i=-5;i<=5;i++){
  int r=24-i*i-j*j;if(r<0)continue;
  int k=root(r);
  for(int a=-k;a<=k;a++)total+=change(x+i,y+j,z+a,0);
 }
 // An underground blast cannot destroy a house through intact rock.
 if(total){
  float dz=z+.5f-terrainZ(x+.5f,y+.5f);
  if(ab(dz)<5)damage::record(x+.5f,y+.5f,root(25-dz*dz));
  runoff::changed(x,y,6);
 }
 return total;
}
