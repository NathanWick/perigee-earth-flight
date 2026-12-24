namespace strata {
// Use integer cell addresses even when global eastings exceed float
// precision. The same columns supply collision and the rendered shell.
struct Probe {int x,y,layer;U rev;Column column;};
Probe probes[256];
float cap;
API(rockTop) float rockTop(){return cap;}
const Column& probe(int i,int j,float z){
 auto &v=probes[(i&15)+16*(j&15)];
 int k=band(z);
 U rev=bedCache::at(i,j);
 if(v.rev!=rev||v.x!=i||v.y!=j||v.layer!=k)
  v={i,j,k,rev,section(i,j,k)};
 return v.column;
}
#include "dig-preview.h"
API(rockStep) float rockStep(double x,double y,float z,float climb){
 int a=__builtin_floor(x),b=__builtin_floor(y);
 auto sample=[&](int i,int j,float rise,float &roof){
  const auto &c=probe(i,j,z);
  for(int n=c.n-1;n>=0;n--){
   auto r=c.air[n];
   float base=r.lo+r.grade*(mx(0,mn(1,float(y-j)))-.5f);
   if(n==c.n-1&&!c.breach){
    // The trailing shoulder is still outside when the eye enters a
    // cliff. Sample its own column instead of the hillside ahead.
    float sx=i+sat(float(x-i)),sy=j+sat(float(y-j));
    base=skin(sx,sy);
    // An interpolated slope must never become a floor inside a bore.
    if(n&&find(i,j))base=mx(base,c.air[n-1].hi);
   }
   if(z+rise<base-.001f||z>=r.hi)continue;
   roof=r.hi;
   return base;
  }
  return sky;
 };
 cap=sky;
 float floor=sample(a,b,climb,cap);
 if(floor>=sky||cap<mx(floor,z)+1.81f)return sky;
 // Overlap the adjacent columns touched by the player's shoulders.
 // The extra inset covers the smoothed, rounded edges of the mesh.
 // The shovel cuts 52 cm stairs. Use the same tolerance on a
 // standing shoulder, the downward sweep and the first flight tick.
 constexpr float radius=.35f,tread=.53f;
 float support=floor;
 for(int j=int(__builtin_floor(y-radius));j<=int(__builtin_floor(y+radius));j++)
 for(int i=int(__builtin_floor(x-radius));i<=int(__builtin_floor(x+radius));i++){
  if(a==i&&b==j)continue;
  float u=mx(0,ab(float(x-i)-.5f)-.5f),v=mx(0,ab(float(y-j)-.5f)-.5f);
  if(u*u+v*v>radius*radius)continue;
  float roof=sky;
  float lip=sample(i,j,mx(tread,climb),roof);
  if(lip>=sky)return sky;
  // A drop remains supported by its rim until the full footprint
  // clears it. Otherwise gravity can pull the shoulders into the
  // cliff and make every subsequent escape step fail the same probe.
  // Restrict rim support to excavations. Procedural cave mouths
  // already blend their shoulder columns into a walkable grade.
  // Only the grounded walking sweep requests a scramble. Lift the
  // leading foot at first contact, before the centre crosses the wall.
  // The minimum roof over the entire footprint still limits the lift.
  if(climb>1.03f&&lip>floor+tread){
   support=mx(support,lip);
  }else if(lip>floor+tread&&cut(x,y)){
   if(lip>z+.04f)return sky;
   support=mx(support,lip);
  }
  cap=mn(cap,roof);
 }
 return cap>=mx(support,z)+1.81f?support:sky;
}

// Leave the contour stencil and its guard ring inside the 128² address map.
constexpr int radius=60;
constexpr U caveDark=0x0a0b0d; // Where the light of the cave has faded out.
struct Cell {U rev;int x,y,layer;Column c;};
Cell window[128*128];
int slice,ox,oy;
Column& load(int i,int j){
 Cell &q=window[(i&127)+128*(j&127)];
 U rev=bedCache::at(i,j);
 if(q.rev!=rev||q.x!=i||q.y!=j||q.layer!=slice){
  q.x=i;q.y=j;q.layer=slice;q.rev=rev;
  q.c=section(i,j,slice);
 }
 return q.c;
}
float farDark(float d);
#include "flowstone.h"
// Open water uses a continuous bed, but a shaft has a vertical bank.
// Interpolating depth across that bank and adding it to the unsmoothed
// floor drops the eye through the mesh. Resolve the same absolute stage
// as tide::draw, in the air interval occupied by the swimmer.
float swimFloor,swimLine;
API(swimFloor) float getSwimFloor(){return swimFloor;}
API(swimLine) float getSwimLine(){return swimLine;}
API(swimBounds) int swimBounds(double x,double y,float feet){
 if(!active)return 0;
 int a=__builtin_floor(x),b=__builtin_floor(y);
 bool near=false;
 for(int j=b-1;j<=b+1&&!near;j++)for(int i=a-1;i<=a+1;i++)if(find(i,j)){near=true;break;}
 if(!near||modified(a,b))return 0;
 if(feet==sky)feet=terrainZ(x,y);
 // 34 cm of sidewall relaxation plus clearance for the near plane.
 constexpr float radius=.47f;
 cap=sky;swimFloor=-sky;swimLine=-sky;
 if(runoff::pending)runoff::update();
 for(int j=int(__builtin_floor(y-radius));j<=int(__builtin_floor(y+radius));j++)
 for(int i=int(__builtin_floor(x-radius));i<=int(__builtin_floor(x+radius));i++){
  const auto &c=probe(i,j,feet);
  bool centre=i==a&&j==b;
  int n=c.n-1;
  // A water source above a tunnel must never pull the camera through its roof.
  for(int t=0;t<c.n-1;t++)if(feet>=c.air[t].lo-1.04f&&feet<c.air[t].hi){n=t;break;}
  auto r=c.air[n];
  float floor=r.lo+r.grade*(sat(float(y-j))-.5f);
  float line=-sky;
  if(r.hi==sky){
   int k=runoff::index(i,j);
   if(k>=0){
    const auto &node=runoff::cells[k];
    auto f=runoff::sample(i,j);
    if(!c.breach)floor-=node.depth;
    if(f.depth>.001f)line=node.bed+f.depth;
   }else if(!c.breach){
    float depth=waterDepth(i,j);
    if(depth>.001f){line=freeSurface(i,j);floor=line-depth;}
   }
  }
  if(centre){
   auto *v=runoff::passage::at(i,j,feet);
   if(v&&(!v->external||v->extra>.005f)&&runoff::passage::top(*v)>v->n.bed+.005f)
    line=runoff::passage::top(*v);
   else if(!v&&r.hi<sky&&c.water>=-1&&c.line>floor&&c.line<r.hi)line=c.line;
   swimLine=line;
  }
  swimFloor=mx(swimFloor,floor);cap=mn(cap,r.hi);
 }
 return 1;
}

// What a face of rock looks like, for the metre-fine shell and for the same
// cave far off (cave-depths.h).
struct Grain {float strata,seam,band;};
Grain stoneGrain(float x,float y,float z){
 float strata=noise(.29f*x+.11f*y,.39f*z-.22f*y);
 float seam=noise(x*.88f-z*.21f,y*.81f+z*.69f);
 return {strata,seam,sin1(2.32f*z+.24f*x+.35f*y+strata*3+.51f*seam)};
}
// Eroded folds follow the vertical fractures across multiple layers.
float stoneFold(float x,float y,float z,V n){return sm(.65f,.15f,ab(n.z))*(noise(.46f*x+z*.043f,.49f*y+z*.092f)-.5f);}
float stoneRelief(Grain g,float fold){return (g.strata-.5f)*.37f+(g.seam-.5f)*.19f+fold*.53f+g.band*.062f;}
V stoneTone(Grain g,float fold,bool lava){
 return mix(lava?rgb(0x473737):rgb(0x525e6a),lava?rgb(0xa76a4b):rgb(0xc0ada0),sat(.15f+.61f*g.strata+.23f*g.band+.19f*g.seam+.68f*fold));
}
// Long throws illuminate the actual rock past the hand light range.
// Bake low-frequency bounce into the shared rock batch for both renderers.
V sconceGlow(V ink,float x,float y,float z,V n){
 for(int j=0;j<mn(32,grove::fixtures[0]);j++){
  auto a=grove::fixtures+1+6*j;
  V delta={a[0]+a[3]-x,a[1]+a[4]-y,a[2]+a[5]-z};
  float l=dot(delta,delta);
  if(l>=121)continue;
  float facing=sat(.42f+.67f*dot(delta,n)/root(.12f+l));
  // Soot above a lit sconce, warm grazing light on nearby ledges.
  float plume=sm(.04f,.7f,-delta.z)*sm(3.1f,.68f,-delta.z)*sm(1.1f,.16f,sq(delta.x)+sq(delta.y));
  ink=ink*(1-.42f*plume)+V{239,123,42}*(facing*sq(1-l/121)/(1+l*.085f));
 }
 return ink;
}
U bakedLamps; // rises when a fixture is lit, moved or put out
#include "cave-depths.h"
float farDark(float d){return depths::dark(d);}
// Sparse surface nets. Keep the save's air intervals, but contour all their
// crossings together. A vertex belongs to the entire neighbourhood of an
// edge, including the sky side of a hole and any passages below it.
namespace stonework {
constexpr int maxPoints=81920,maxFaces=90112;
constexpr int infinity=10000000;
struct Run {int lo,hi,next;float floor,roof,grade;};
struct Tile {int first;bool patch,whole,lava;float skin,line,water,light;};
struct Node {
 V p,adj,normal;
 int next;
 int x,y,k;
 float skin;
 U ink;
 int degree,supports;
 float bed;
 bool pin,lava;
};
// Welding uses integer heights. Preserve the physical interval separately:
// several ledges can round to the same metre in a carved pillar.
struct Face {int a,b,c,d;float bottom,top;};
Tile tiles[128*128];
Run runs[32768];
Node nodes[maxPoints];
Face faces[maxFaces];
struct Opening{int x,y;float skin;};
int countP;
Opening breaches[32768];
// An independent apron at the nearest portal fits inside the 512 m
// terrain mask. Never alias the eye grid when the approach exceeds 64 m.
Tile portalTiles[128*128];
int portalX,portalY;
bool approach;
int heads[128*128],nr,nn,nf,nq;
struct Address {int x,y;};
Address queue[32768]; // At least one run per queued column.
int extent;
bool bored; // a dug passage leads out of the surveyed cells
// Only edited passages need cells outside the local terrain stencil.
// Address those by their stable drill slot for the duration of this bake.
struct Extension {U stamp;Tile tile;};
Extension extensions[32768];
U bake;
Tile emptyTile;
bool deep;
// Camera turns should project an existing neighbourhood. Its cut mask,
// tessellated rock and daylight openings all come from the same air spans.
struct Neighbourhood {
 U rev,lamps;
 V eye,tail,light;
 int x,y,band;
 float aperture;
 bool valid;
 U ground;   // the terrain ring its rim was pinned to
 bool loose; // that ring was drawn before the last dig or a long jump
} retained;
// The rings are drawn after the rock, because they leave out what it covers.
// Right after a dig, or on arrival from afar, the rim is therefore set on the
// ground of a moment ago. Set it once more when the new ground is there.
bool unsettled(){return retained.valid&&retained.loose&&retained.ground!=drawnGround[firstRing];}
bool restitch; // the cave further off has a new shape to join
bool underground(){
 return params[128]&&Z<skin(X,Y)-2&&terrainCeiling(X,Y,Z)<9999;
}
float exitDistance(){
 auto &r=retained;
 if(!r.valid||r.rev!=revision||!params[128])return 0;
 V d=(eye-r.eye)+(cameraTail-r.tail);
 if(dot(d,d)>36||!underground())return 0;
 // Shafts admit daylight in a narrow cone. Keep the exterior warm
 // before it comes into view and keep the light itself in every frame.
 // The mouth of a gallery is loaded from 168 m away and shows as far.
 for(int j=0;j<countP;j++){
  auto k=breaches[j];
  V p={k.x+.5f-(X-r.x),k.y+.5f-(Y-r.y),k.skin-Z};
  V v=projectRay(p);
  float w=6+root(dot(p,p))*.28f;
  if(v.z> -w&&ab(v.x)<aspect*mx(0,v.z)+w&&ab(v.y)<viewScale*mx(0,v.z)+w)return 0;
 }
 if(r.aperture<50)return 53;
 return mx(0,r.aperture-root(dot(d,d)));
}

API(rockUsage) int usage(int faces){return faces?nf:nn;}
int index(int x,int y){return (x&127)+128*(y&127);}
bool eyeCell(int x,int y){return ab(x)<=radius&&ab(y)<=radius;}
bool localCell(int x,int y){return eyeCell(x,y)||(approach&&ab(x-portalX)<=radius&&ab(y-portalY)<=radius);}
Tile& tile(int x,int y){
 if(eyeCell(x,y))return tiles[index(x,y)];
 if(localCell(x,y))return portalTiles[index(x,y)];
 auto *d=find(ox+x,oy+y);
 if(!d)return emptyTile;
 auto &e=extensions[d-digs];
 if(e.stamp!=bake)e={bake,{}};
 return e.tile;
}
void begin(){
 for(auto &v:tiles)v.first=0,v.patch=false;
 for(int &v:heads)v=0;
 approach=bored=false;++bake;extent=radius;nr=nn=nf=nq=countP=0;
}
// Register only occupied depth bands. Even a long hole uses a single
// run. A closed roof keeps at least one sample of solid rock above it.
void gather(int x,int y,bool patch=false){
 if(modified(x+ox,y+oy))return;
 auto &t=tile(x,y);
 if(t.first&&(!patch||t.patch))return;
 const auto &c=load(x+ox,y+oy);
 bool queued=t.first;
 t.first=0;
 // The outer mesh only follows underground spans. Keep the surface
 // patch mask and aperture apron confined to the near terrain grid.
 bool near=localCell(x,y);
 bool aperture=near&&c.breach;
 // A bore through a steep bank can meet open air across a side face
 // while the entire column above it stays solid. Include the same
 // welded exterior apron as a shaft, without lowering the cliff top.
 if(near&&!aperture&&c.n>1&&find(x+ox,y+oy)){
  float roof=c.air[c.n-2].hi;
  for(int side=0;side<4;side++){
   int dx=(side==0)-(side==1),dy=(side==2)-(side==3);
   if(load(x+ox+dx,y+oy+dy).top().lo<roof-.001f){aperture=true;break;}
  }
 }
 patch|=aperture;
 if(patch){
  cuts[256+x+512*(256+y)]=255;
  t.patch=true;t.whole=!aperture;
 }
 t.lava=c.lava;t.skin=c.skin;t.line=c.line;t.water=c.water;t.light=c.light;
 int n=c.n-!patch;
 // Past 8,000 km neighbouring columns share a survey sample. On a cliff
 // that stood the apron up in tall thin sheets, two or three metres apart.
 // Whole ground takes the height drawn there. Its columns stay as they are.
 float level=c.top().lo;
 if(patch&&!c.breach&&ab(float(x+ox))>=8388608){
  level=drawHeight(double(x+ox)+.5,double(y+oy)+.5);
  if(c.n>1)level=mx(level,c.air[c.n-2].hi+.3f);
  t.skin=level;
 }
 for(int j=n-1;j>=0;j--){
  auto a=c.air[j];bool skyward=a.hi==sky;
  if(skyward)a.lo=level;
  if(!skyward){
   // A sealed, unmodified pocket below the gallery floor cannot
   // contribute visible faces from above that floor.
   if(!deep&&!cut(x+ox,y+oy)&&j+1<n&&a.hi<Z-7&&c.air[j+1].lo<Z+1)continue;
   if(!(approach&&near&&hollows::tube(x+ox+.5f,y+oy+.5f))&&(a.hi<Z-32||a.lo>Z+32&&(c.line< -1e6f||a.lo>Z+65)))continue;
   // The other bands are behind solid rock. An excavated column
   // always keeps its passages, including the view up a deep shaft.
   if(!deep&&!find(x+ox,y+oy)&&c.line< -1e6f&&!hollows::tube(x+ox+.5f,y+oy+.5f))continue;
  }
  int hi=skyward?infinity:int(fl(a.hi+.5f));
  if(j+1<c.n)hi=mn(hi,fl((j+2==c.n?level:c.air[j+1].lo)+.5f)-1);
  // An air run thinner than a metre may itself have been moved down
  // to keep its ceiling. Never weld the next exposed ledge through it.
  if(t.first)hi=mn(hi,runs[t.first].lo-1);
  int lo=mn(hi-1,fl(a.lo+.5f));
  if(nr>=32766)return;
  if(!queued&&!t.first)queue[nq++]={x,y};
  runs[++nr]={lo,hi,t.first,a.lo,a.hi,a.grade};
  t.first=nr;
 }
 if(aperture)breaches[countP++]={x,y,c.skin};
}
int add(int x,int y,int k,V centre,const Tile &t,bool pin=false){
 int &first=heads[index(x,y)];
 int a=first;
 while(a&&(nodes[a].k!=k||nodes[a].x!=x||nodes[a].y!=y))a=nodes[a].next;
 if(!a){
  if(nn==maxPoints-1)return 0;
  a=++nn;
  nodes[a]={{},{},{},first,x,y,k,0,0,0,0,0,false,false};
  first=a;
 }
 Node &v=nodes[a];
 v.p=v.p+centre;v.skin+=t.skin;v.degree++;
 v.pin|=pin;v.lava|=t.lava;
 return a;
}
void face(int a,int b,int c,int d,bool flip,float bottom,float top){
 if(!a||!b||!c||!d||nf==maxFaces)return;
 faces[nf++]=flip?Face{a,d,c,b,bottom,top}:Face{a,b,c,d,bottom,top};
}
bool offGround(){
 const auto &r=retained;
 V jump=eye-r.eye;
 if(r.loose||r.rev==revision&&dot(jump,jump)<256)return false;
 for(int a=0;a<nq;a++){
  auto [x,y]=queue[a];
  if(!localCell(x,y)||!tile(x,y).patch||!tile(x,y).whole)continue;
  if(ab(drawHeight(double(x+ox)+.5,double(y+oy)+.5)-load(x+ox,y+oy).skin)>1)return true;
 }
 return false;
}
// A corner of the apron that lies on the hillside as drawn: its outer edge, and
// any corner with unbroken ground on all four sides. Left on the columns, the
// apron climbs a cliff as a row of tall teeth. Only the ring that touches the
// opening bends away from the hill.
bool rim(int i,int j){
 const Tile *q[4]={&tile(i,j),&tile(i-1,j),&tile(i,j-1),&tile(i-1,j-1)};
 bool whole=true;
 for(auto t:q){if(!t->patch)return true;whole&=t->whole;}
 return whole;
}
float hill(int i,int j){return drawHeight(double(i)+ox,double(j)+oy);}
// The lowest level of a rim corner that belongs to the hillside. A pit much
// deeper than the hill is steep has a wall of its own below it. Pulled up to
// the rim, its floor would become a single sheet as tall as the pit.
float brink(int i,int j){
 float z=hill(i,j);
 return mn(z,mn(mn(hill(i-1,j),hill(i+1,j)),mn(hill(i,j-1),hill(i,j+1))))-3;
}
void cap(int x,int y,int k,float z,const Tile &t,bool roof,bool apron,float grade=0){
 V hit={x+.5f,y+.5f,z};
 auto corner=[&](int i,int j){
  int idx=add(i,j,k,hit,t,apron&&rim(i,j)&&k>=brink(i,j));
  if(!roof){
   auto &v=nodes[idx];
   v.supports++;v.bed+=z+(j-y-.5f)*grade;
  }
  return idx;
 };
 face(corner(x,y),corner(x+1,y),corner(x+1,y+1),corner(x,y+1),roof,z,z);
}
void strip(int x,int y,int dx,int dy,int lo,int hi,const Tile &t,float bottom,float top,bool apron=false){
 if(hi<=lo)return;
 int i=x+(dx>0),j=y+(dy>0),u=dy!=0,v=dx!=0;
 // Two steps of a steep apron share one point of ground at the rim. Every
 // level between them belongs there too, or the join is left open.
 const float a=apron&&rim(i,j)?brink(i,j):sky,b=apron&&rim(i+u,j+v)?brink(i+u,j+v):sky;
 // no height left between two points of the hillside
 if(lo>=a&&lo>=b)return;
 for(int z=lo;z<hi;){
  // Away from the eye compress long uninterrupted runs of rock.
  int end=z+1;
  // Neighbouring columns start at different heights. Unequal runs leave
  // slits between them, so keep an entrance seen from the air on metres.
  if((z<Z-40||z>Z+40)&&!(approach&&localCell(x,y)))end=mn(hi,z+1+int(ab(z-Z)*.08f));
  V hit={i+.5f*u,j+.5f*v,(z+end)*.5f};
  face(add(i,j,z,hit,t,z>=a),add(i+u,j+v,z,hit,t,z>=b),add(i+u,j+v,end,hit,t,end>=b),add(i,j,end,hit,t,end>=a),dx>0||dy<0,bottom,top);
  z=end;
  if(z>=a&&z>=b)return;
 }
}
// Cells that the survey of this frame has read, up to its rim.
bool gathered(int x,int y){
 const int rim=deep?54:radius;
 return ab(x)<rim&&ab(y)<rim||approach&&ab(x-portalX)<radius&&ab(y-portalY)<radius;
}
// Cells that the coarser rock further off leaves to this one. They overlap by
// three metres, and the seam lies where neither shows an edge. A dug passage is
// followed here to its very end, so that the face the laser meets is the face
// on the screen. The coarser rock keeps out of it at its own height, but not out
// of a natural passage that it only breaks into.
bool holds(int x,int y,float z){
 const int rim=(deep?54:radius)-3;
 if(ab(x)<rim&&ab(y)<rim||approach&&ab(x-portalX)<radius-3&&ab(y-portalY)<radius-3)return true;
 if(!active||ab(x)>extent+2||ab(y)>extent+2)return false;
 bool dug=false,open=false;
 for(int k=0;k<4;k++){
  const int i=x+(k&1),j=y+(k>>1);
  const auto &t=tile(i,j);
  if(!t.first){open=true;continue;}
  if(!dug&&find(ox+i,oy+j))for(int a=t.first;a;a=runs[a].next)dug|=runs[a].lo<z+2&&runs[a].hi>z-2;
 }
 if(!dug||!open)return dug;
 for(int k=0;k<4;k++){
  const int i=x+(k&1),j=y+(k>>1);
  if(tile(i,j).first)continue;
  const auto &c=load(ox+i,oy+j);
  for(int n=0;n<c.n;n++)if((c.air[n].hi!=sky||c.breach)&&c.air[n].lo<z+2&&c.air[n].hi>z-2)return false;
 }
 return true;
}
void connect(int x,int y){
 auto &t=tile(x,y);
 for(int a=t.first;a;a=runs[a].next){
  auto &r=runs[a];bool open=r.hi==infinity;
  cap(x,y,r.lo,r.floor,t,false,open,r.grade);
  if(!open)cap(x,y,r.hi,r.roof,t,true,false);
  for(int side=0;side<4;side++){
   int dx=side==0?1:side==1?-1:0,dy=side==2?1:side==3?-1:0;
   auto &q=tile(x+dx,y+dy);
   if(open&&!q.patch){
    // The drawn hill begins here, also over a pit that runs on past the last
    // loaded cell. Close the pit with a wall up to it.
    int i=x+(dx>0),j=y+(dy>0);
    strip(x,y,dx,dy,r.lo,int(__builtin_ceilf(mx(hill(i,j),hill(i+(dy!=0),j+(dx!=0))))),t,r.floor,sky,true);
    continue;
   }
   int z=r.lo;float bottom=-sky;
   for(int b=q.first;b&&z<r.hi;b=runs[b].next){
    auto &p=runs[b];
    // This wall is the solid space between the neighbour's air runs.
    strip(x,y,dx,dy,z,mn(p.lo,r.hi),t,bottom,p.floor,open&&p.hi==infinity);
    bottom=p.roof;
    if(p.hi>z)z=p.hi;
   }
   if(!open&&z<r.hi){
    // At a distant breakthrough the unedited hillside beyond the last
    // cut has no mesh tile. Only cap the part that is actually solid.
    // Where the fine rock ends, the passage runs on into the coarser one.
    const bool within=localCell(x+dx,y+dy);
    if(!q.first&&(!within||!gathered(x+dx,y+dy))){
     const auto &outside=load(ox+x+dx,oy+y+dy);
     for(int n=0;n<outside.n&&z<r.hi;n++){
      auto gap=outside.air[n];
      // Roofed air out there that nothing draws would show the sky and the
      // hills through the rock. Close it with the wall.
      if((gap.hi!=sky||within)&&!depths::covers(ox+x+dx,oy+y+dy,gap)){
       if(gap.hi!=sky&&gap.lo<r.hi&&gap.hi>z)depths::walls++;
       continue;
      }
      strip(x,y,dx,dy,z,mn(fl(gap.lo+.5f),r.hi),t,bottom,gap.lo);
      z=mx(z,fl(gap.hi+.5f));bottom=gap.hi;
     }
    }
    strip(x,y,dx,dy,z,r.hi,t,bottom,sky);
   }
  }
 }
}
void smooth(){
 // Average crossings, then relax the shared edge loops. Work in
 // metre offsets so the mesh stays precise at planetary coordinates.
 for(int i=1;i<=nn;i++){
  auto &v=nodes[i];
  v.skin/=v.degree;
  v.p=v.p*(1.f/v.degree);
  if(v.pin)v.p={float(v.x),float(v.y),drawHeight(double(v.x)+ox,double(v.y)+oy)};
  else if(v.supports==4)v.p={float(v.x),float(v.y),v.bed*.25f};
 }
 for(int step=0;step<2;step++){
  for(int j=0;j<nf;j++){
   auto f=faces[j];auto &a=nodes[f.a],&b=nodes[f.b],&c=nodes[f.c],&d=nodes[f.d];
   V e=a.p+c.p,g=b.p+d.p;
   a.adj=a.adj+g;c.adj=c.adj+g;
   b.adj=b.adj+e;d.adj=d.adj+e;
  }
  for(int i=1;i<=nn;i++){
   auto &v=nodes[i];
   if(!v.pin&&v.supports!=4){
    V avg=v.adj*(.5f/v.degree);
    // Limit relaxation near narrow seams and freshly opened roofs.
    V d=avg-v.p;
    v.p=v.p+d*(.56f/mx(1,root(dot(d,d))*1.8f));
   }
   v.adj={};
  }
 }
}
void shade(){
 for(int j=0;j<nf;j++){
  auto f=faces[j];auto &a=nodes[f.a],&b=nodes[f.b],&c=nodes[f.c],&d=nodes[f.d];
  V n=norm(cross(c.p-a.p,d.p-b.p));
  a.normal=a.normal+n;b.normal=b.normal+n;c.normal=c.normal+n;d.normal=d.normal+n;
 }
 for(int i=1;i<=nn;i++){
  auto &v=nodes[i];
  V n=norm(v.normal),p=v.p;
  float x=p.x+ox,y=p.y+oy,z=p.z;
  if(v.pin){
   auto at=[&](int i,int j){return drawHeight(double(v.x+i)+ox,double(v.y+j)+oy);};
   n=norm({at(-1,0)-at(1,0),at(0,-1)-at(0,1),2});
  }
  const Grain g=stoneGrain(x,y,z);
  const auto &local=tile(v.x,v.y);
  bool folded=!deep&&local.first&&local.line> -1e6f&&!find(v.x+ox,v.y+oy);
  float fold=folded?stoneFold(x,y,z,n):0;
  float wall=sm(.97f,.43f,n.z);
  // Weathering follows the rock rather than an individual cell.
  if(!v.pin&&v.supports!=4)p=p+n*stoneRelief(g,fold)*(.16f+.84f*wall);
  // Keep the empty space in a narrow dig open for the player's head.
  if(!v.pin){
   p.x=v.x+mx(-.34f,mn(.34f,p.x-v.x));
   p.y=v.y+mx(-.34f,mn(.34f,p.y-v.y));
  }
  V delta={p.x-(X-ox),p.y-(Y-oy),p.z-Z};
  V ray=geographic(delta-cameraTail);
  float d2=dot(ray,ray),depth=mx(0,v.skin-z);
  V col=stoneTone(g,fold,v.lava);
  // The exposed portion uses the same material as a terraformed slope.
  // A steep cliff can have a thick roof right beside the open air. Let
  // neighbouring breached columns admit light sideways through that lip.
  float exposure=sm(17,0,depth);
  if(countP&&!deep&&depth>.2f){
   for(int r=1;r<=6;r++){
    auto exposed=[&](int i,int j){
     if(!localCell(i,j))return false;
     auto &t=tile(i,j);
     return t.patch&&t.first&&runs[t.first].hi==infinity&&runs[t.first].floor<z+1;
    };
    if(exposed(v.x-r,v.y)||exposed(v.x+r,v.y)||exposed(v.x,v.y-r)||exposed(v.x,v.y+r)){
     exposure=mx(exposure,sm(7,0,r));break;
    }
   }
  }
  float faceDepth=mx(depth,-sculpt::offset(x,y));
  float grain=noise((x+.27f*z)*1.81f,(y-.47f*z)*1.81f);
  col=mix(col,exposedEarth(grain,faceDepth),sm(.1f,.91f,exposure));
  if(depth>.16f){
   float buried=mx(0,depth-sculpt::offset(x,y));
   int id=geology::deposit(x,y,z,buried);
   col=geology::facePigment(id,col,x,y,z,buried,n);
  }
  V sunlit=V{.87f,.9f,.95f}*(.29f+.71f*sat(dot(n,sun)*.73f+.33f));
  float incidence=sat(.45f-dot(n,ray)*.6f/root(.1f+d2));
  float occlusion=sat(.4f+.6f*root(dot(v.normal,v.normal))/v.degree);
  V bounce=V{.72f,.82f,1.f}*(.18f+.08f*n.z)+V{1,.86f,.69f}*((.22f+.42f*incidence)/(1+d2*.013f));
  V lit=col*mix(bounce,sunlit,exposure)*occlusion;
  if(!deep&&depth>.4f){
   auto &q=tile(v.x,v.y);
   if(q.first&&q.line> -1e6f){
    float bounce=sm(-12,1,q.water);
    lit=lit+flowstone::light(col,q.light,bounce,g.seam,z-q.line,n)*(sm(.4f,4,depth)*occlusion);
    lit=lit+V{9,15,23}*(sm(5,28,root(d2))*root(q.light));
   }
  }
  if(v.lava)lit=lit+V{28,7,1}*sat(n.z);
  float edge=v.pin?1:sm(2.35f,.05f,depth)*sm(-.45f,.66f,n.z)*sm(.2f,3.6f,v.supports);
  if(edge>0){
   V soil=colorAt(ox+p.x,oy+p.y,z,0).lit();
   float slope=v.pin?0:sm(.015f,.45f,1-n.z);
   lit=mix(lit,soil*(1+slope*(.22f*dot(n,sun)-.08f)),edge);
  }
  // 216..240 is a rock material tag and a daylight value. Sun
  // shadows stay on exposed rock and never project trees through a roof.
  // The upper half of the soil range is a hillside steep enough for bare rock,
  // which the ground shader carries on (alpine.js). A hole in level ground
  // has steep sides too, but nothing around it that they should match.
  float soilWeight=.5f*mx(edge,sm(.63f,1,exposure));
  if(v.pin)soilWeight+=.5f*sm(.42f,.85f,root(n.x*n.x+n.y*n.y)/n.z);
  U alpha=soilWeight>0?240+U(12*soilWeight+.5f):216+U(24*exposure+.5f);
  // It gets darker with distance, to the end of the furthest rock drawn. Any
  // blue there reads as evening sky.
  float mist=farDark(root(d2))*(1-exposure);
  V fog=rgb(caveDark);
  if(!deep&&!v.lava){
   float cool=sm(4,19,depth)*(.46f+.54f*incidence);
   lit=lit+V{4,11,14}*(cool*sm(15,43,root(d2)));
  }
  V ink=mix(lit,fog,mist);
  if(depth>1)ink=sconceGlow(ink,x,y,z,n);
  if(inspectEdits){
   if(edge>0)ink=soilInk(ink,x,y);
   // Inspect only man-made voids or deposits at this storey. A tunnel
   // beneath a natural ridge should never paint its intact roof.
   for(int j=-1;j<=0;j++)for(int i=-1;i<=0;i++){
    auto d=find(ox+v.x+i,oy+v.y+j);
    if(!d)continue;
    auto touches=[&](Span &s){return z>=s.lo-.25f&&z<=s.hi+.25f;};
    for(int k=0;k<d->n;k++)if(touches(d->gaps[k]))ink=mix(ink,rgb(0x389eff),.55f);
    for(int k=0;k<d->deposits;k++)if(touches(d->soil[k]))ink=mix(ink,rgb(0xffbb36),.55f);
   }
  }
  v.ink=(pack(ink)&0xffffff)|(alpha<<24);
  // The relaxation scratch vector is free after smoothing.
  v.normal=n;v.adj=ray;
 }
}
// Tangent-plane interpolation along shared edges. Density falls with
// distance. Two adjoining faces always choose the same edge midpoint.
struct Mid {V p;U ink;};
U halfTint(U a,U b){return (a&b)+(((a^b)&0xfefefefe)>>1);}
// Same tangent-plane subdivision for the renderer and tool ray.
V roundedEdge(V pa,V pb,V u,V v,const Node &a,const Node &b,V shift){
 V d=pb-pa,p=(pa+pb)*.5f;
 if(a.pin&&b.pin){
  // Halfway along an edge needs a double. Far from the start a float steps
  // by two metres and reads the ground beside it, which opens the join.
  p.z=drawHeight(.5*(a.x+b.x)+ox,.5*(a.y+b.y)+oy)-retained.eye.z;
 }else if(a.supports!=4||b.supports!=4){

  V bend=v*dot(v,d)-u*dot(u,d);
  p=p+bend*(.122f*sm(216,40,dot(p+shift,p+shift))/mx(1,root(dot(bend,bend))*.61f));
 }
 return p;
}
#include "rock-pick.h"
Mid half(const Node &a,const Node &b){
 V shift=(retained.eye-eye)+(retained.tail-cameraTail);
 V p=roundedEdge(a.adj,b.adj,a.normal,b.normal,a,b,shift);
 return {projectRay(p+shift),halfTint(a.ink,b.ink)};
}
void draw(bool reuse=false){
 if(!reuse){
 if(!nq)return;
 depths::walls=0;
 // The deep survey ends at 53 m and the surface survey at 59 m.
 // Continue through adjoining excavated cells before connecting faces.
 // Otherwise the last loaded air run acquires a solid end wall even
 // though the next cell is air and the laser can already reach past it.
 if(active&&params[128]&&chartEast==1){
  for(int a=0;a<nq;a++){
   auto [x,y]=queue[a];
   if(ab(x)<53&&ab(y)<53)continue;
   if(!find(ox+x,oy+y))continue;
   for(int side=0;side<4;side++){
    int i=x+(side==0)-(side==1),j=y+(side==2)-(side==3);
    auto *d=find(ox+i,oy+j);
    if(!d||!d->n||tile(i,j).first)continue;
    gather(i,j);
    if(tile(i,j).first){extent=mx(extent,mx(ab(i),ab(j)));bored=true;}
   }
  }
 }
 // Pull a narrow apron of the existing hillside into the mesh so
 // the underground and surface triangles can meet around a curved lip.
 for(int n=0;n<countP;n++){
  int x=breaches[n].x,y=breaches[n].y;
  for(int j=y-2;j<=y+2;j++)for(int i=x-2;i<=x+2;i++)
   if(localCell(i,j)&&!tile(i,j).patch)gather(i,j,true);
 }
 const bool loose=offGround();
 for(int a=0;a<nq;a++){
  connect(queue[a].x,queue[a].y);
 }
 smooth();shade();
 if(params[128]&&chartEast==1)indexFaces();
 // Reuse only a complete, aperture-aware neighbourhood. Moving through
 // the mouth rebuilds the apron immediately. Interior shading follows
 // the hand light in the live pass and diffuse bounce at metre intervals.
 float aperture=deep?52.f:59.f;
 for(int j=0;j<countP;j++){
  auto i=breaches[j];
  aperture=mn(aperture,root(sq(i.x)+sq(i.y))-2);
 }
 retained={revision,bakedLamps,eye,cameraTail,sun,ox,oy,slice,aperture,params[128]&&chartEast==1,drawnGround[firstRing],loose};
 }else if(countP){
  for(int a=0;a<nq;a++){
   auto [x,y]=queue[a];
   if(localCell(x,y)&&tile(x,y).patch)cuts[256+x+ox-cutX+512*(256+y+oy-cutY)]=255;
  }
 }
 // In a frame that also renews the land outside, or right after a dig, the
 // ground can fill the whole buffer, and the end of the cave used to be left
 // out. No forest is drawn from under rock, so the rock may use its part. Keep
 // the same room for what follows.
 const int limit=vertexLimit,start=count;
 depths::cramped=false;
 if(gpu&&underground())vertexLimit=CAP+groveBudget;
 V shift=(retained.eye-eye)+(retained.tail-cameraTail);
 for(int i=1;i<=nn;i++)nodes[i].p=projectRay(nodes[i].adj+shift);
 for(int j=0;j<nf;j++){
  auto f=faces[j];auto &a=nodes[f.a],&b=nodes[f.b],&c=nodes[f.c],&d=nodes[f.d];
  V core=(a.p+b.p+c.p+d.p)*.25f;
  // Reject the whole quad before edge subdivision or near clipping.
  float radius=mx(ab(a.p.z-core.z),mx(ab(b.p.z-core.z),mx(ab(c.p.z-core.z),ab(d.p.z-core.z))))+guard+1;
  if(core.z+radius<0)continue;
  if((a.pin||b.pin||c.pin||d.pin||dot(core,core)<324)&&core.z>-3-guard){
   Mid ab=half(a,b),bc=half(b,c),cd=half(c,d),da=half(d,a);
   core=(ab.p+bc.p+cd.p+da.p)*.25f;
   U tint=halfTint(ab.ink,cd.ink);
   auto corner=[&](const Node &v,Mid from,Mid to){
    tri(from.p,v.p,core,from.ink,v.ink,tint);
    tri(v.p,to.p,core,v.ink,to.ink,tint);
   };
   corner(a,da,ab);corner(b,ab,bc);corner(c,bc,cd);corner(d,cd,da);
  }else{
   tri(a.p,b.p,c.p,a.ink,b.ink,c.ink);
   tri(c.p,d.p,a.p,c.ink,d.ink,a.ink);
  }
 }
 depths::draw(holds,bored);
 if(!deep&&hollows::near(X,Y)){
  ++flowstone::stamp;
  for(int a=0;a<nq;a++){
   if(count>=vertexLimit-30000){depths::cramped=true;break;}
   if(!localCell(queue[a].x,queue[a].y))continue;
   int x=ox+queue[a].x,y=oy+queue[a].y;
   const auto &c=load(x,y);
   if(c.water> -2&&ab(c.line-Z)<57){
    auto *a=runoff::passage::at(x,y,c.line);
    // Once a chamber is wet the live mesh owns the exposed bank as
    // well. A cached apron at the original level would float over cuts.
    if(!cut(x,y)&&(!a||a->external||runoff::passage::untouched(*a)||c.water<=0)&&c.water>-2)flowstone::liquid(x,y);
   }
   U id=seed(x,y);
   if(c.water> -4&&c.water<.4f&&(id>>24)<59)flowstone::cobbles(x,y,c,id);
   if((id&255)>13||sq(x-X)+sq(y-Y)>3364)continue;
   auto s=hollows::site(x+.5f,y+.5f);
   if(!hollows::inside(s))continue;
   const V centre=gridOffset(x,y);
   flowstone::deposits(x,y,c,id,hollows::floor(s.y,s,0),[](int i,int j)->const Column&{return load(i,j);},
    [&](V p,float height,float width,U code,float light,bool lava){flowstone::spire(centre+p,height,width,code,light,lava);},true);
  }
 }
 // Drawing it again only helps where others had taken the room.
 if(start<CAP/4)depths::cramped=false;
 vertexLimit=mx(limit,mn(vertexLimit,count+30000));
}
}
void cell(int x,int y){
 // The retained volume includes side passages behind the eye.
 stonework::gather(x-ox,y-oy);
}
void mesh(){
 flowstone::drops=0;
 // Hold an entrance while its opening still reads from the air. Past this
 // the terrain carries its shade. Portal cells stay inside the cut mask.
 auto mouth=caveView::nearest(X,Y);
 const bool entrance=mouth.any&&h<caveView::shellHeight&&
  mx(ab(float(X-mouth.x)),ab(float(Y-mouth.y)))<168; // 24 m in, 60 m around: inside 256
 if(h>230&&!params[128]&&!entrance)return;
 auto &r=stonework::retained;
 V delta=(eye-r.eye)+(cameraTail-r.tail);
 float keep=r.aperture>8?3.8f:1.2f;
 if(r.valid&&params[128]&&chartEast==1&&r.rev==revision&&r.lamps==bakedLamps&&!stonework::restitch&&
    r.band==band(Z)&&dot(sun-r.light,sun-r.light)<.00016f&&dot(delta,delta)<keep*keep&&
    (r.aperture>8||(r.x==fl(X)&&r.y==fl(Y)))){
  ox=r.x;oy=r.y;slice=r.band;
  stonework::draw(true);return;
 }
 r.valid=false;stonework::restitch=false;
 ox=fl(X);oy=fl(Y);slice=band(Z);
 auto p=hollows::site(X,Y);
 bool in=hollows::zone(p);
 if(!in&&!active&&!entrance)return;
 // Only the two strata within sight of the eye are needed. A cavity
 // more than one band away is separated by solid rock.
 stonework::begin();
 bool &deep=stonework::deep;
 deep=Z<skin(X,Y)-2||cut(X,Y);
 if(deep&&(!in||Z<hollows::floor(p.y,p,1)-9)){
  for(int j=oy-53;j<=oy+53;j++)for(int i=ox-53;i<=ox+53;i++){
   Span a;
   bool possible=false;
   for(int k=slice-1;k<=slice+1&&!possible;k++)if(ab(k*48-19-Z)<56)possible=pocket(i,j,k,sky,a);
   if(possible||find(i,j)||hollows::tube(i+.5f,j+.5f))cell(i,j);
  }
  stonework::draw();return;
 }
 deep=false;
 // High over a gallery only its entrance and any excavations can show.
 if(in&&h>=caveView::shellHeight)in=false;
 if(in||entrance){
  // Load the lip and the first gallery before the eye grid reaches it.
  // Include both ends and oblique approaches. Keep nearby edits resident.
  if(entrance){
   using namespace stonework;
   portalX=int(mouth.x)-ox;
   portalY=int(mouth.y)+24*int(mouth.turn)-oy;
   approach=true;
   extent=radius+mx(ab(portalX),ab(portalY));
   for(auto &v:portalTiles)v.first=0,v.patch=false;
  }
  auto gatherRows=[&](int cx,int cy,bool extra){
  for(int j=cy-radius+1;j<cy+radius;j++){
   float y=j+.5f-(Y-p.y);
   if(y<0||y>=hollows::length)continue;
   float x=X-p.x+hollows::axis(y,p),r=hollows::width(y,p.id);
   float u=hollows::offset(y,p.id);
   auto s=p;s.y=y;
   const auto &row=hollows::survey(s);
   float limit=row.lip>.5f?126*row.dir:0;
   for(int i=row.giant?cx-radius+1:mx(cx-radius+1,fl(x+mn(limit,mn(0,u))-r-19));i<cx+radius&&(row.giant||i<x+mx(limit,mx(0,u))+r+19);i++){
    if(extra&&in&&ab(i-ox)<radius&&ab(j-oy)<radius)continue;
    if(mn(ab(i+.5f-x),ab(i+.5f-x-u))>=r){
     s.x=i+.5f-(X-p.x);
     if(!hollows::wing(s))continue;
    }
    cell(i,j);
   }
  }
  };
  if(in)gatherRows(ox,oy,false);
  if(stonework::approach)gatherRows(ox+stonework::portalX,oy+stonework::portalY,true);
 }
 if(h<=230||params[128])for(int a=0;a<active;a++){
  Drill &d=digs[a];if(!d.n||ab(d.x-ox)>=radius||ab(d.y-oy)>=radius)continue;
  if(!in||!hollows::tube(d.x+.5f,d.y+.5f))cell(d.x,d.y);
 }
 stonework::draw();
}
}
