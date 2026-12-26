// Fixed public grounds use the same section/interval math as player timber.
// Keep their addresses separate from the historical Pinecrest salvage IDs.
#include "farmland.h"
#include "townland.h"
extern U revision;
#include "adrift.h"
#include "heaps.h"
namespace commons {
constexpr int cells=12,grid=96,capacity=98304,maxLinks=393216,maxSites=16;
constexpr int cityGround=999,quarterGround=998;
struct Site {float x,y,z,w,d,margin;U color;};
Site sites[maxSites];
int nSites;
// Optional scenarios supply level pads and smoothly graded, straight
// road segments. Geometry, tree exclusion and surface colour share them.
struct Road {V a,d;float inv,r,margin,lift;U color;};
Road roads[8];
int nRoads;
API(groundsDistrict) int groundsDistrict(float x,float y,float z,float w,float d,float margin,U color){
 if(nSites>=maxSites||w<=0||d<=0||w>174||d>174||margin<=0)return -1;
 sites[nSites]={x,y,z,w,d,margin,color};
 return nSites++;
}
API(groundsRoad) int groundsRoad(float x,float y,float z,float u,float v,float h,float r,float margin,float lift,U color){
 float len2=sq(u-x)+sq(v-y);
 if(nRoads>=8||len2<1||r<=0||margin<=0)return 0;
 roads[nRoads++]={{x,y,z},{u-x,v-y,h-z},1/len2,r,margin,lift,color};
 return 1;
}
float offRoad(float x,float y,const Road &q,float &t){
 x-=q.a.x;y-=q.a.y;
 t=sat((x*q.d.x+y*q.d.y)*q.inv);
 return sq(x-t*q.d.x)+sq(y-t*q.d.y);
}
float roadLevel(const Road &q,float t){
 return q.a.z+t*q.d.z+q.lift*sq(sin1(t*PI));
}
float apron(float x,float y,const Site &s){return mx(ab(x-s.x)-s.w,ab(y-s.y)-s.d);}
B zones[cells*cells]; // index 0 is a public garden, 1 is a swimming basin
bool ready;
int head[maxSites][grid][grid],next[maxLinks],piece[maxLinks],links,size;
framewood::Timber parts[capacity];
int nextLot,activeLot;
bool dragonPlaced; // cleared with the grounds, set by dragon::install
// A building in public/kinds.js can be knocked down. Anything else only goes in a crater.
API(groundsGroup) int startGroup(int kind){
 activeLot=framewood::beginLot(nextLot,framewood::assemblyLimit,kind);
 return activeLot;
}
API(groundsEndGroup) void endGroup(){activeLot=0;}
API(groundsDestroyed) bool gone(int id){
 return id>=framewood::firstCivic&&id<nextLot&&framewood::lots[id].lost();
}
// The plan emits each enclosure or building consecutively. Bound short runs
// once for the camera and shadow passes, including the widest visible style.
constexpr int batch=32;
// Near walls and their opaque skyline stand-ins exchange as one block.
// The lift floor and landing gates move vertically within fixed XY bins.
enum Style { Structure, Rail, Furniture, Foliage, Trim, Skyline, Wall, Proxy, Moving, Inside, Detail, Hidden, Dome, Cone, Glass, Glow, Leaf };
// Glass is a pane and Glow a lamp globe. Both light up after dark.
// A Leaf belongs to a door and is drawn with the others (fittings-view.h).
// Hidden members carry the contact and roof plan of an animated resident.
constexpr float ranges[]={780,900,96,370,340,2200,180,2200,42,40,39,0,2200,2200,780,780,0};
// Keep the main fence runs, posts and facade bands across a whole
// district. Their tiny plaques and decorative joints retire sooner.
float memberRange(const framewood::Timber &q){
 if(q.style==Rail&&q.length<6&&q.w<3&&q.t<3&&(q.t||q.length<1))return 353;
 return ranges[q.style];
}
struct Building {V center;int begin,end;};
Building blocks[72];
int buildings,movable[2048],nMovable;
API(groundsBlock) void block(float x,float y,float z){
 if(buildings<72)blocks[buildings++]={{x,y,z},size,size};
}
API(groundsEndBlock) void endBlock(){
 if(buildings)blocks[buildings-1].end=size;
}
struct Bounds {V center;float radius,distance;};
Bounds bounds[capacity/batch];
float radius(const framewood::Timber& q){
 return root(sq(q.w)+sq(q.t)+sq(.5f*q.length));
}
float distance2(float x,float y,int s){return mx(ab(x-sites[s].x),ab(y-sites[s].y));}
int which(float x,float y){
 if(quarter::on&&!planet::id&&quarter::tame(x,y))return quarterGround;
 if(!ready)return -1;
 if(distance2(x,y,0)<174)return 0;
 if(distance2(x,y,1)<174)return 1;
 for(int i=2;i<nSites;i++)if(apron(x,y,sites[i])<0)return i;
 for(int i=0;i<nRoads;i++){
  float t;auto &q=roads[i];
  if(offRoad(x,y,q,t)<sq(q.r+3))return maxSites+i;
 }
 if(metro::inside(x,y))return cityGround;
 return -1;
}
int plot(float &x,float &y){
 float i=fl(x/26),j=fl(y/26);
 x-=(i+.5f)*26;y-=(j+.5f)*26;
 return (i< -6||i>=6||j< -6||j>=6)?0:zones[int(i+6)+12*int(j+6)];
}
float bank(float x,float y){
 if(!ready)return 9999;
 if(distance2(x,y,0)>=156)return mn(farmland::bank(x,y),townland::bank(x,y));
 x-=sites[0].x;y-=sites[0].y;
 if(plot(x,y)!=1)return 9999;
 // The very same signed bank feeds bathymetry, runoff and surface colour.
 return root(sq(x*.93f)+sq(y+.55f))-8.15f;
}
// A pool's bank is only defined inside its own pen. From the path or the
// next garden, look for the pens themselves.
bool poolWithin(float x,float y,float r){
 if(!ready||apron(x,y,sites[0])>r)return false;
 x-=sites[0].x;y-=sites[0].y;
 for(int k=0;k<cells*cells;k++)
  if(zones[k]==1&&sq(x-(k%cells-5.5f)*26)+sq(y-(k/cells-5.5f)*26)<sq(r+9))return true;
 return false;
}
float grade(float x,float y,float z){
 z=metro::grade(x,y,z);
 if(!ready)return z;
 float weight=0,level=z;
 for(int i=0;i<nSites;i++){
  auto &s=sites[i];
  float d=apron(x,y,s);
  if(d>=s.margin)continue;
  float a=sm(s.margin,0,d);
  if(a>weight){
   weight=a;level=i==farmland::site?farmland::level(x,y):s.z;
   if(auto *town=townland::at(i))level=town->level(x,y);
   if(!i)level-=.48f*sm(1.5f,0,bank(x,y));
   if(d<=0)return level;
  }
 }
 for(int i=0;i<nRoads;i++){
  float t;auto &q=roads[i];
  float d2=offRoad(x,y,q,t);
  if(d2>=sq(q.r+q.margin))continue;
  float a=sm(q.r+q.margin,q.r+2,root(d2));
  if(a>weight){weight=a;level=roadLevel(q,t);}
 }
 if(weight>0)return mix(z,level,weight);
 return z;
}
V landscape(float x,float y,V base){
 int k=which(x,y);
 if(k<0||impactArea(x,y))return base;
 if(k==quarterGround)return quarter::ground(x,y,base);
 // The dragon's site lies on the square and keeps its paving.
 if(k==cityGround||(k>1&&metro::inside(x,y)))return metro::paving(x,y)*(.9f+.18f*noise(x*.42f,y*.42f));
 if(k>=maxSites){
  float t;auto &q=roads[k-maxSites];
  float d=root(offRoad(x,y,q,t));
  return mix(rgb(q.color),base,sm(q.r-.4f,q.r+1.1f,d));
 }
 if(k==farmland::site)return farmland::soil(x,y,base);
 if(auto *town=townland::at(k))return town->soil(x,y,base);
 if(k>=2)return rgb(sites[k].color)*(.9f+.18f*noise(x*.42f,y*.42f));
 float d=distance2(x,y,k);
 x-=sites[k].x;y-=sites[k].y;
 V tint;
 if(!k){
  int zone=plot(x,y);
  constexpr U ground[]={0x76a34f,0xd8be87,0x95b858,0xe3b666,0x549250,0xa5c5c8,0x77aa58,0x81bb6b,0x6ea669};
  float path=sm(9.6f,10.7f,mx(ab(x),ab(y)));
  tint=mix(rgb(ground[zone]),rgb(0xebca91),path);
 }else{
  // The old town's level ground is a green now.
  tint=rgb(0x7ba653);
 }
 return mix(base,tint*(.89f+.19f*noise(x*.36f,y*.36f)),sm(174,162,d));
}
API(groundsStart) B* start(float x,float y,float z,float u,float v,float w){
 heaps::unsettle();size=links=buildings=nMovable=0;ready=false;
 nSites=nRoads=0;farmland::clear();townland::clear();framewood::closeLots(framewood::firstCivic,framewood::assemblyLimit);nextLot=framewood::firstCivic;activeLot=0;
 for(int i=0;i<framewood::doors::grounds;i++)framewood::doors::list[framewood::doors::village+i]={};
 framewood::doors::grounds=0;dragonPlaced=false;
 groundsDistrict(x,y,z,174,174,62,0);groundsDistrict(u,v,w,174,174,62,0);
 memset(head,0,sizeof head);
 return zones;
}
int cell(float v){return int(fl(v*.25f))+grid/2;}
// `reach` lists a member in every cell within so many metres of its middle,
// so that it may turn there without touching the index.
int put(int site,V a,V b,float w,float t,V side,U color,int style,float reach=0){
 V f=b-a,c=(a+b)*.5f;
 float len=root(dot(f,f));
 if(size>=capacity||len<.001f||U(site)>=nSites||U(style)>=sizeof(ranges)/sizeof(float))return 0;
 f=f*(1/len);
 if(!t)side=ab(f.z)>.9999f?V{1,0,0}:norm(cross({0,0,1},f));
 V n=norm(cross(f,side));
 auto &q=parts[size];
 q={a,b,f,cross(n,f),n,c,len,w,t,0,color,style,false};
 if(style==Moving){
  if(nMovable>=2048)return 0;
  movable[nMovable++]=size;
 }
 float dx=q.extent({1,0,0})+.001f,dy=q.extent({0,1,0})+.001f;
 q.attach(activeLot,dx,dy);
 dx=mx(dx,reach);dy=mx(dy,reach);
 if(style!=Foliage&&style!=Glow&&style!=Trim&&style!=Proxy&&style!=Detail){
  float px=c.x-sites[site].x,py=c.y-sites[site].y;
  for(int l=cell(px-dx);l<=cell(px+dx);l++)for(int m=cell(py-dy);m<=cell(py+dy);m++){
   if(U(l)>=grid||U(m)>=grid||links+1>=maxLinks)return 0;
   auto &first=head[site][l][m];
   next[++links]=first;piece[links]=size;first=links;
  }
 }
 return ++size;
}
API(groundsMember) int add(int site,float x,float y,float z,float u,float v,float h,float w,float t,float i,float j,float k,U color,int style){
 return put(site,{x,y,z},{u,v,h},w,t,{i,j,k},color,style);
}
// A door in a building's wall, from the middle of its threshold. (u,v) runs
// level along the wall, with the way in on its left. It begins open to the
// inside, as `state` 1, unless something stands there. See doors.h.
API(groundsDoor) int door(int site,float x,float y,float z,float u,float v,float half,float tall,int leaves,int hand,int slides,int state,U color){
 namespace doors=framewood::doors;
 if(doors::village+doors::grounds>=doors::limit||leaves<1||leaves>2||half<=0)return 0;
 auto &d=doors::list[doors::village+doors::grounds];
 d={{},{x,y,z},norm({u,v,0}),half,tall,color,leaves,hand<0?-1:1,slides!=0,0,0};
 for(int k=0;k<leaves;k++){
  V from,run;doors::place(d,k,0,from,run);from.z+=tall*.5f+.01f;
  const int id=put(site,from,from+run*d.contact(),tall*.5f-.02f,.05f,{0,0,1},color,Leaf,1.6f*d.width());
  if(!id){d={};return 0;}
  d.leaf[k]=parts+id-1;
 }
 ++doors::grounds;
 doors::pose(d,state);d.swing=float(state);
 return doors::village+doors::grounds;
}
// Only vertical travel is permitted, so these edits leave the spatial
// index and the static village buffers valid. Handles are one-based.
API(groundsPose) void pose(int id,float z,int show,U color){
 if(U(id-1)>=size)return;
 auto &q=parts[id-1];
 if(q.style!=Moving)return;
 q.removed=!show;
 q.center.z=z;q.a.z=z-q.length*.5f;q.b.z=z+q.length*.5f;
 q.tint=color;
}
void hang();
void measure(int from){
 for(int i=from;i<size;i+=batch){
  auto &b=bounds[i/batch];
  b={parts[i].center,0,0};
  for(int j=i;j<size&&j<i+batch;j++){
   auto &q=parts[j];
   V v=b.center-q.center;
   b.radius=mx(b.radius,root(dot(v,v))+radius(q));
   b.distance=mx(b.distance,memberRange(q));
  }
 }
}
API(groundsFinish) void finish(){
 measure(0);
 ready=true;++revision;heaps::settle();hang();
}
int local(float x,float y){
 int k=which(x,y);
 int link=U(k)>=nSites?0:head[k][cell(x-sites[k].x)][cell(y-sites[k].y)];
 while(link&&parts[piece[link]].lost())link=next[link];
 return link;
}
float floor(float x,float y,float below,float ground){
 ground=adrift::floor(x,y,below,heaps::floor(x,y,below,quarter::floor(x,y,below,fleet::floor(x,y,below,metro::floor(x,y,below,ground)))));
 for(int i=local(x,y);i;i=next[i]){
  float a,b;
  if(parts[piece[i]].interval(x,y,a,b)&&b<=below+.0001f)ground=mx(ground,b);
 }
 return ground;
}
float ceiling(float x,float y,float feet,float sky){
 sky=adrift::ceiling(x,y,feet,heaps::ceiling(x,y,feet,quarter::ceiling(x,y,feet,fleet::ceiling(x,y,feet,metro::ceiling(x,y,feet,sky)))));
 for(int i=local(x,y);i;i=next[i]){
  float a,b;
  if(parts[piece[i]].interval(x,y,a,b)&&b>feet+.001f)sky=mn(sky,a);
 }
 return sky;
}
// A floor lies on the ground here, so nothing grows.
bool floored(float x,float y,float z){
 if(adrift::floored(x,y,z))return true;
 for(int i=local(x,y);i;i=next[i]){
  float a,b;auto &q=parts[piece[i]];
  if(q.t&&q.style!=Leaf&&q.interval(x,y,a,b)&&a<z+.12f&&b>z+.04f)return true;
 }
 return false;
}
bool solid(float x,float y,float z){
 return ceiling(x,y,z,1e8f)<z+.0001f;
}
// Whether the leaves could stand open to this side without cutting through
// a counter, a shelf or a porch post.
bool roomFor(const framewood::doors::Door &d,int state){
 if(d.slides||!state)return true;
 for(int k=0;k<d.leaves;k++){
  V from,run;framewood::doors::place(d,k,float(state),from,run);
  for(int i=1;i<=3;i++){
   const V p=from+run*(.32f*i*d.width());float a,b;
   for(int l=local(p.x,p.y);l;l=next[l]){
    auto &q=parts[piece[l]];
    if(q.style!=Leaf&&q.interval(p.x,p.y,a,b)&&b>from.z+.16f&&a<from.z+d.tall-.1f)return false;
   }
  }
 }
 return true;
}
API(doorFits) int doorFits(int i,int state){auto *d=framewood::doors::find(i);return d&&(i<framewood::doors::village||roomFor(*d,state));}
// Once the furniture is in, a door that would stand in it hangs on its
// other end, or opens outwards.
void hang(){
 namespace doors=framewood::doors;
 for(int i=0;i<doors::grounds;i++){
  auto &d=doors::list[doors::village+i];
  if(!d.state||roomFor(d,d.state))continue;
  if(d.leaves==1){d.hand=-d.hand;if(roomFor(d,d.state)){doors::pose(d,d.state);continue;}d.hand=-d.hand;}
  if(roomFor(d,-d.state)){doors::pose(d,-d.state);d.swing=float(d.state);}
 }
}
}
// The building whose own wall, floor or roof fills this point.
API(houseAt) int houseAt(float x,float y,float z){
 if(int moved=adrift::at(x,y,z))return moved;
 if(int load=metro::loadAt(x,y,z))return load;
 auto fills=[&](const framewood::Timber &q){
  float a,b;return q.lot&&framewood::lots[q.lot].kind&&q.interval(x,y,a,b)&&a<=z&&b>=z;
 };
 for(int i=framewood::nearby(x,y);i;i=framewood::next[i])if(fills(framewood::parts[framewood::member[i]]))return framewood::parts[framewood::member[i]].lot;
 for(int i=commons::local(x,y);i;i=commons::next[i])if(fills(commons::parts[commons::piece[i]]))return commons::parts[commons::piece[i]].lot;
 return 0;
}
