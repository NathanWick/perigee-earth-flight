// The trees that a graphics card draws. public/trees.js grows the models and
// keeps every tree around the player on the card. The engine only answers
// where trees stand, what they are and how the date finds them. It still draws
// what it alone knows: stumps, axe cuts and the trunks of falling trees. Their
// branches and leaves are handed over as poses.
namespace overhead {U stockKey();}
namespace stand {
bool live;
API(standOn) void on(int value){
 if(live==!!value)return;
 live=value;++grove::treeStamp;stored=false;
}
// Position from the corner of the square, in chart metres. `reach` is how far
// the tree is worth drawing at the normal render distance. `pick` chooses among
// the shapes of a kind, and saplings add 2 to it.
struct Site {float x,y,z,h;V leaf;float turn;float width,girth,reach,kind;float snow,leafy,bark,pick;};
constexpr int most=4096;
Site sites[most];int filled;
API(standSites) Site* siteData(){return sites;}
// Dense undergrowth, the canopy of taller trees, the original wide lattice
// with every planted tree, and the city's far blocks.
enum Layer {Dense,Canopy,Lattice,City};
constexpr int squares[]={160,320,640};
API(standSquare) int square(int layer){return squares[layer];}
bool dead(U id,float x,float y){return regions::cover(x,y)==2||succession::snag(id,x,y);}
V bark(int kind,float ht,U id,bool dead,bool burnt){
 constexpr U tones[]={0x6d4a35,0x5d8a55,0x8a6e4c,0x7a5a41,0x66503d,0x84684b,0x6e5b4b,0x8d7354,0x7d4f38,0x94795a,0xc9c7ad,0xe4e0d2,0x8b7560,0x64523c,0x8f8a7f,0x63503f};
 if(burnt)return rgb(0x2b2320)*(.85f+.3f*rand1(id+7));
 if(dead)return rgb(0x8d857a)*(.85f+.25f*rand1(id+7));
 V c=rgb(grove::redwood(ht)?0x84432e:tones[kind]);
 return c*(.88f+.24f*rand1(id+7));
}
bool standing(Fir t,U id,float z){
 if(grove::gone(t.x,t.y)||grove::active(t.x,t.y)||woodland::blocked(t,z))return false;
 if(grove::marked&&grove::cutLayers(t.x,t.y))return false;
 return !(hollows::near(t.x,t.y)&&rockCover(t.x,t.y)<=0);
}
bool evergreen(int kind){return !kind||kind==1||kind==2||kind==7||kind==8||kind==9||kind==15;}
Site describe(Fir t,U id,float z,int kind,float reach){
 const bool gone=dead(id,t.x,t.y);
 const float full=succession::treeScale(id,t.x,t.y);
 Site s;
 s.z=z;s.h=t.h;s.turn=turn(id);s.kind=kind;
 s.width=variation::spread(id);s.girth=grove::girth(t.x,t.y,t.h);s.reach=reach;
 s.leaf=treeLeaf(kind,id,t.x,t.y,z);
 s.snow=winterCover(t.x,t.y,z);
 s.leafy=gone||weather::bare(t.x,t.y)?-1-(regions::cover(t.x,t.y)==2):succession::leafing(kind,id,t.x,t.y,z);
 // Snow on the ground finds the leaves already down.
 if(s.leafy>0&&s.leafy<=1&&!evergreen(kind))s.leafy*=1-.86f*s.snow;
 const V wood=bark(kind,t.h,id,gone,regions::cover(t.x,t.y)==2);
 s.bark=float(pack(wood)&0xffffff);
 s.pick=.999f*rand1(id+583)+(!gone&&full<.5f?2:0);
 return s;
}
void put(Fir t,U id,float z,int kind,float reach,double west,double south){
 if(filled>=most)return;
 Site s=describe(t,id,z,kind,reach);
 s.x=float(t.x-west);s.y=float(t.y-south);
 sites[filled++]=s;
}
// Everything standing in one square. The answer depends on the world and the
// date alone, never on the camera, so a square is asked for once. A square can
// take several milliseconds, so it may be collected a few rows per call.
API(standStamp) U version();
struct Pending{int layer,i,j,row;U key;} pending={-1,0,0,0,0};
// The number of trees, or -1 while rows are left.
int collect(int layer,int i,int j,int rows){
 const U key=version();
 if(pending.layer!=layer||pending.i!=i||pending.j!=j||pending.key!=key||!pending.row){pending={layer,i,j,0,key};filled=0;}
 const int from=pending.row;pending.row=0;
 if(planet::barren())return 0;
 if(layer==City){
  const metro::Sprout *list;const int n=metro::distant(i,j,list);
  for(int k=0;k<n;k++){
   auto &q=list[k];Fir t{q.x,q.y,mx(4,q.h)};
   if(!grove::gone(t.x,t.y))put(t,0x91000000u|(seed(fl(t.x),fl(t.y))&0xffffff),metro::ground,q.kind,1100,double(i)*metro::pitchX+metro::west,double(j)*metro::pitchY+metro::south);
  }
  return filled;
 }
 const int side=squares[layer];
 const double west=double(i)*side,south=double(j)*side;
 if(layer!=Lattice){
  const bool tall=layer==Canopy;
  const int step=tall?2:1,n=side/woodland::spacing;
  const int end=from+step*rows;
  for(int v=from;v<mn(n,end);v+=step)for(int u=0;u<n;u+=step){
   int a=i*n+u,b=j*n+v;
   if(tall){
    U bits=hash(seed(a>>1,b>>1)^0x725acfu);
    a+=int(bits&1);b+=int((bits>>1)&1);
   }else if(woodland::peak(a,b))continue;
   auto *e=woodland::at(a,b);
   if(!e||!standing(e->tree,e->id,e->ground))continue;
   if(!e->species)e->species=1+treeKind(e->tree.x,e->tree.y,e->tree.h,e->id,e->ground);
   const float r=rand1(e->id+74);
   put(e->tree,e->id,e->ground,e->species-1,tall?(rand1(e->id+963)>.33f?620+330*r:900+650*r):380+260*r,west,south);
  }
  if(end<n){pending.row=end;return -1;}
  return filled;
 }
 auto inside=[&](Fir p){return p.x>=west&&p.x<west+side&&p.y>=south&&p.y<south+side;};
 const int first=fl(float(south/19))-1,last=fl(float((south+side)/19))+1,end=mn(first+from+rows,last+1);
 for(int b=first+from;b<end;b++)
 for(int a=fl(float(west/19))-1;a<=fl(float((west+side)/19))+1;a++){
  Fir p;if(!naturalFirAt(a,b,p)||!inside(p))continue;
  auto &v=forestCell(a,b);const U id=seed(a,b),rev=bedCache::at(p.x,p.y);
  if(v.rev!=rev){v.rev=rev;v.z=terrainZ(p.x,p.y);v.species=0;}
  if(!standing(p,id,v.z))continue;
  if(!v.species)v.species=1+treeKind(p.x,p.y,p.h,id,v.z);
  const float tier=rand1(id^0xfe101u);
  put(p,id,v.z,v.species-1,tier<.115f?2240:710+1510*sq(tier),west,south);
 }
 if(end<=last){pending.row=end-first;return -1;}
 auto single=[&](Fir p,U id){
  if(!inside(p))return;
  const float z=terrainZ(p.x,p.y);
  if(standing(p,id,z))put(p,id,z,treeKind(p.x,p.y,p.h,id,z),2240,west,south);
 };
 woodland::grounds::each(single);
 for(int k=0;k<int(sizeof(trees)/sizeof(Fir));k++)single(trees[k],hash(k*991));
 if(!params[131]){single({-6.18f,11.8f,7.42f},12);single({6.18f,11.8f,7.42f},24);}
 return filled;
}
API(standFill) int fill(int layer,int i,int j){pending.layer=-1;return collect(layer,i,j,1<<20);}
API(standPart) int fillPart(int layer,int i,int j){return collect(layer,i,j,2);}
// Changes whenever a standing tree may have been cut, marked, moved, burnt,
// covered or grown. A fall in progress counts by the trees it involves.
API(standStamp) U version(){
 U k=hash(grove::treeStamp^revision*31u);
 k=hash(k^U(int(params[255])*4+(params[188]?1:0))^(params[188]?seed(fl(params[183]),fl(params[184])):0));
 for(int i=0;i<int(params[255])&&i<12;i++)k=hash(k^seed(fl(grove::falls[i][0]),fl(grove::falls[i][1])));
 // The season and the age of the trees move slowly. Steps this small do not show.
 k=hash(k^U(int(40*snowSeason())*131+int(50*climate::declination)*17)^overhead::stockKey());
 return hash(k^U(int(params[131]))^U(planet::id<<8));
}
// Branches and leaves of a tree whose trunk the engine has drawn itself.
struct Crown {Site site;V pivot;float sine;V dir;float cosine;V shift;float trim;float fallen,slope,part,x,y,pad[3];};
constexpr int crownLimit=512;
Crown crowns[crownLimit];int crownCount,part;
constexpr int moving=99;
API(standCrowns) Crown* crownData(){return crowns;}
API(standCrownCount) int crownTotal(){return crownCount;}
// How much farther trees show than at the ordinary distance.
API(standReach) float farther(){return treeReach()/2240;}
void retire(int which){
 int n=0;
 for(int k=0;k<crownCount;k++)if(int(crowns[k].part)!=which)crowns[n++]=crowns[k];
 crownCount=n;
}
// The standing tree under the crosshair, or null.
API(standTarget) float* target(){
 static float at[2];
 if(interaction::kind!=1||grove::cutLayers(interaction::x,interaction::y))return nullptr;
 at[0]=interaction::x;at[1]=interaction::y;return at;
}
// Mark bark so that the surface shader can give it the grain of the standing
// trunks. Freshly cut wood keeps its own colour.
void grain(int start,int kind){
 for(int k=start;k<count;k++)verts[k].c=(verts[k].c&0xfcfcfc)|(78u<<24)|U(kind&3)|(U(kind>>2&3)<<8);
}
// Lay the bark of a cut log around it. Every corner carries its place: up to
// eight columns before the picture repeats, the kind of bark, and how far along
// the log it is. `far` tells which corners of the two triangles are at the end.
void wrap(int start,U bark,int column,int sides,float length,bool far){
 if(!live||shadowPass||count!=start+3)return;
 constexpr float steps[]={0,.25f,.5f,.75f,1,1.5f,2,2.5f,3,4,5,6,8,10,13,17};
 const U kind=bark==0xcac6aa?2:bark==0x755137||bark==0x863f2a?3:bark==0x693c25?1:0;
 U end=1;while(end<15&&ab(steps[end+1]-length)<ab(steps[end]-length))end++;
 const int half=sides/2,first=(column-1)%half;
 for(int k=0;k<3;k++){
  const bool next=far?k!=0:k==1,tail=far?k!=1:k==2;
  const U bits=U((first+next)*8/half)|kind<<4|(tail?end:0)<<6;
  U &c=verts[start+k].c;
  c=(c&0xf0f8f8)|79u<<24|(bits&7)|(bits>>3&7)<<8|(bits>>6)<<16;
 }
}
void draw(float x,float y,float ht,U id,int kind,float d,float z,bool stump){
 LocalRig rig;
 if(grove::bend)grove::pivot=grove::pivot+(rig.oldTile-modelTile);
 const float u=x-modelTile.x,v=y-modelTile.y,a=turn(id);
 const bool burnt=regions::cover(x,y)==2,gone=burnt||succession::snag(id,x,y);
 const auto t=trunk(kind);
 const float wood=ht*grove::girth(x,y,ht);
 fade=fog(d);
 grove::roots=a;
 const V low={u,v,z-.08f*ht},top={u+cos1(a)*t.lean*ht,v+sin1(a)*t.lean*ht,z+t.top*ht};
 grove::barkKind=kind;
 grove::trunk(low,top,wood*t.low,wood*t.high,bark(kind,ht,id,gone,burnt),7,z,d,stump);
 grove::barkKind=-1;grove::roots=-.14f;
 if(shadowPass||crownCount>=crownLimit)return;
 auto &c=crowns[crownCount++];
 c.site=describe({x,y,ht},id,z,kind,2240);
 c.site.x=c.site.y=0;c.x=x;c.y=y;c.part=part;
 // A stump has no branches. Its place still lays out its bark.
 if(stump){c.fallen=-1;return;}
 c.trim=grove::trim;c.fallen=grove::bend?grove::severed?2:1:0;
 const V root={u,v,z};
 c.pivot=grove::bend?grove::pivot-root:V{0,0,0};
 c.sine=grove::bend?grove::sine:0;c.cosine=grove::bend?grove::cosine:1;
 c.dir=grove::bend?grove::dir:V{1,0,0};
 c.shift=grove::bend?grove::restShift:V{};
 // The ground under the crown of a tree that lies down.
 c.slope=0;
 if(c.fallen==2){
  const V tip=c.pivot+c.shift+c.dir*(ht*.7f*c.sine);
  c.slope=(groundAt(x+tip.x,y+tip.y)-z);
 }
}
// Stumps, cut trees and winter lights around the player. Everything else that
// stands is on the graphics card already.
void near(){
 constexpr float reach=126;
 auto one=[&](Fir p,U id,float z){
  const float d2=sq(p.x-X)+sq(p.y-Y);
  if(d2>reach*reach)return;
  if(grove::gone(p.x,p.y)){pine(p.x,p.y,p.h,id,z);return;}
  if(grove::active(p.x,p.y)||woodland::blocked(p,z))return;
  if(grove::marked&&grove::cutLayers(p.x,p.y)){pineModel(p.x,p.y,p.h,id,z);return;}
  if(!params[131]&&d2<110*110&&!treeKind(p.x,p.y,p.h,id,z)&&!dead(id,p.x,p.y))winter::ornaments(p.x,p.y,z,p.h,id,root(d2));
 };
 const int cx=fl(X/woodland::spacing),cy=fl(Y/woodland::spacing),r=int(reach/woodland::spacing)+1;
 for(int j=-r;j<=r;j++)for(int i=-r;i<=r;i++)if(grovePart::owns(cx+i,cy+j))
  if(auto e=woodland::at(cx+i,cy+j))one(e->tree,e->id,e->ground);
 const int bx=fl(X/19),by=fl(Y/19);
 for(int j=-7;j<=7;j++)for(int i=-7;i<=7;i++)if(grovePart::owns(2*(bx+i),2*(by+j))){
  Fir p;if(naturalFirAt(bx+i,by+j,p))one(p,seed(bx+i,by+j),terrainZ(p.x,p.y));
 }
 woodland::grounds::each([&](Fir p,U id){
  if(grovePart::owns(fl(p.x/woodland::spacing),fl(p.y/woodland::spacing))&&sq(p.x-X)+sq(p.y-Y)<reach*reach)one(p,id,terrainZ(p.x,p.y));
 });
 for(int k=0;k<int(sizeof(trees)/sizeof(Fir));k++)if(grovePart::owns(4*k,0))one(trees[k],hash(k*991),terrainZ(trees[k].x,trees[k].y));
 if(!params[131]&&grovePart::part<1){one({-6.18f,11.8f,7.42f},12,terrainZ(-6.18f,11.8f));one({6.18f,11.8f,7.42f},24,terrainZ(6.18f,11.8f));}
}
// Lamps throw shadows from collected faces. A plain stem is enough there. The
// sun's maps are drawn from the real models instead.
bool shade(Fir t,U id,float z){
 if(!live||!shadowPass||grove::bend)return false;
 LocalRig rig;
 const V a={t.x-modelTile.x,t.y-modelTile.y,z-.1f};
 rod(a,a+V{0,0,.6f*t.h},.024f*t.h,.013f*t.h,rgb(0x604030),5);
 return true;
}
}
