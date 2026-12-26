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
 live=value;++grove::treeStamp;stored=false;metro::modelled=live;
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
// Then bushes and ferns, those along the city's streets, and the garden beds.
// Last the giant redwoods, which show from much farther away.
enum Layer {Dense,Canopy,Lattice,City,Brush,Shrubbery,Beds,Giants};
constexpr int squares[]={160,320,640,0,36,0,0,640};
// The giants have a shape of their own, after those of the trees and bushes.
constexpr int Redwood=32;
int shapeOf(int kind,U id,float x,float y){return !kind&&sequoia::owns(id,x,y)?Redwood:kind;}
API(standSquare) int square(int layer){return squares[layer];}
bool dead(U id,float x,float y){return history::dead(x,y)||succession::snag(id,x,y);}
// `dead` counts the years since the tree died.
V bark(int kind,float ht,U id,float dead,bool burnt){
 constexpr U tones[]={0x6d4a35,0x5d8a55,0x8a6e4c,0x7a5a41,0x66503d,0x84684b,0x6e5b4b,0x8d7354,0x7d4f38,0x94795a,0xc9c7ad,0xe4e0d2,0x8b7560,0x64523c,0x8f8a7f,0x63503f};
 if(burnt)return rgb(0x2b2320)*(.85f+.3f*rand1(id+7));
 if(dead>=0)return succession::deadwood(id,dead);
 V c=rgb(kind==Redwood?0x8a4a33:grove::redwood(ht)?0x84432e:tones[kind]);
 return c*(.88f+.24f*rand1(id+7));
}
bool standing(Fir t,U id,float z){
 if(grove::gone(t.x,t.y)||grove::active(t.x,t.y)||woodland::blocked(t,z))return false;
 if(grove::marked&&grove::cutLayers(t.x,t.y))return false;
 return !(hollows::near(t.x,t.y)&&rockCover(t.x,t.y)<=0);
}
bool evergreen(int kind){return !kind||kind==1||kind==2||kind==7||kind==8||kind==9||kind==15;}
// Leaves turn brown and drop, then the soil takes the wood.
void lay(Site &s,Fir t,U id,float z,const history::Fate &f){
 const float a=ab(f.dx),b=ab(f.dy),q=mn(a,b)/mx(.0001f,mx(a,b));
 float turn=q*(.785398f+.273f*(1-q));
 if(b>a)turn=PI*.5f-turn;
 if(f.dx<0)turn=PI-turn;
 s.turn=f.dy<0?-turn:turn;
 const auto bed=restOf(t.x,t.y,f.dx,f.dy,t.h);
 const float own=pace(id);
 s.leaf=withering(s.leaf,id,f.laid*own);
 if(s.leafy>0)s.leafy*=1-sm(8,17,f.laid*own);
 s.z+=bed.z-z-.09f*t.h*sm(.55f,1,f.laid/f.lies);
 s.snow=4+2*float(fl(15*s.snow+.5f))+1.9f*(bed.slope/3+.5f);
 if(f.laid<1&&weather::struck(t.x,t.y)<6)s.snow+=64;
}
// A tree that came down lies with its top the way `turn` points. The slope of
// its trunk travels in the slot of the snow, which then starts at 4: two for
// each fifteenth of snow, and the slope from -1.5 to 1.5 in between. 64 more
// say that it is about to fall.
Site describe(Fir t,U id,float z,int kind,float reach,const history::Fate *fallen=nullptr){
 // Broken by a blast: it stands there and turns brown before it is bare.
 const history::Fate own=fallen?history::Fate{}:history::tree(t.x,t.y,id);
 const float broken=fallen?-1:own.withered*pace(id);
 // One that was picked up or cut where it lay stays as brown or black as it was.
 const bool down=own.laid>=0,ashen=down&&own.charred;
 const bool gone=fallen?fallen->charred:ashen||dead(id,t.x,t.y)&&(broken<0||broken>=30);
 const float full=fallen?1:succession::treeScale(id,t.x,t.y);
 const bool burnt=fallen?fallen->charred:ashen||history::charred(t.x,t.y);
 Site s;
 const int shape=shapeOf(kind,id,t.x,t.y);
 s.z=z;s.h=t.h;s.turn=turn(id);s.kind=shape;
 s.width=variation::spread(id);s.girth=grove::girth(t.x,t.y,t.h)*(shape==Redwood?.5f:1);s.reach=reach;
 s.leaf=treeLeaf(kind,id,t.x,t.y,z);
 s.snow=winterCover(t.x,t.y,z);
 s.leafy=gone||weather::bare(t.x,t.y)?-1-(burnt):succession::leafing(kind,id,t.x,t.y,z);
 if(down){
  const float days=own.laid*pace(id);
  s.leaf=withering(s.leaf,id,days);if(s.leafy>0)s.leafy*=1-sm(8,17,days);
 }
 // Snow on the ground finds the leaves already down.
 if(s.leafy>0&&s.leafy<=1&&!evergreen(kind))s.leafy*=1-.86f*s.snow;
 const V wood=bark(shape,t.h,id,gone?fallen?0:succession::deadFor(id,t.x,t.y):-1,burnt);
 s.bark=float(pack(wood)&0xffffff);
 s.pick=.999f*rand1(id+583)+(!gone&&full<.5f?2:0);
 if(broken>=0&&!gone){if(s.leafy>0)s.leafy*=1-sm(12,30,broken);}
 if(fallen)lay(s,t,id,z,*fallen);
 return s;
}
void put(Fir t,U id,float z,int kind,float reach,double west,double south,const history::Fate *fallen=nullptr){
 if(filled>=most)return;
 Site s=describe(t,id,z,kind,reach,fallen);
 s.x=float(t.x-west);s.y=float(t.y-south);
 sites[filled++]=s;
}
// The tree that something pressed down here, as it was on that day. `t` has the
// size of today's sapling, or its full size where `tended`.
bool pressed(Fir &t,U id,float z,history::Fate &f,bool tended=false){
 if(history::quiet()||(grove::total&&grove::cell(fl(t.x),fl(t.y)).used))return false;
 f=history::tree(t.x,t.y,id);
 if(f.laid<0||modified(fl(t.x),fl(t.y))||(hollows::near(t.x,t.y)&&rockCover(t.x,t.y)<=0))return false;
 if(!tended)t.h*=succession::fallenScale(id,f,t.x,t.y)/succession::treeScale(id,t.x,t.y);
 if(grove::giant(t.h))t.h=fl(t.h+.5f);
 return !woodland::blocked(t,z);
}
// Trees that lie about since something knocked them over, for the page to
// choose from (public/camp.js). Rows of 9: place, height of the foot, height of
// the tree, two halves of its id, which way it fell, and its slope.
constexpr int strewnRows=64;
float strewnList[1+strewnRows*9];
API(strewnNear) float* strewnNear(float x,float y,float reach){
 float away[strewnRows];int n=0;
 if(!history::quiet())woodland::every(x,y,reach,[&](Fir t,U id){
  if(ab(t.x-x)>reach||ab(t.y-y)>reach)return false;
  history::Fate f;const float z=terrainZ(t.x,t.y);
  // One that the blast has yet to reach still stands.
  if(!pressed(t,id,z,f)||t.h<1.5f||weather::struck(t.x,t.y)<3)return false;
  // A thick wood has more than fit, so the trunks nearest to the place stay.
  const float along=mn(t.h,mx(0.f,(x-t.x)*f.dx+(y-t.y)*f.dy)),u=x-t.x-along*f.dx,w=y-t.y-along*f.dy,d=u*u+w*w;
  int k=n;
  if(n<strewnRows)n++;
  else{
   k=0;
   for(int i=1;i<n;i++)if(away[i]>away[k])k=i;
   if(d>=away[k])return false;
  }
  away[k]=d;
  float *v=strewnList+1+9*k;
  v[0]=t.x;v[1]=t.y;v[3]=t.h;v[4]=id&65535;v[5]=id>>16;v[6]=f.dx;v[7]=f.dy;
  return false;
 });
 for(int k=0;k<n;k++){
  float *v=strewnList+1+9*k;
  const auto bed=restOf(v[0],v[1],v[6],v[7],v[3]);
  v[2]=bed.z;v[8]=bed.slope;
 }
 strewnList[0]=n;
 return strewnList;
}
// Bushes and ferns are kinds of their own, after the 16 trees. Their sites are
// the ones that a walker wades through and a blade clears (woodland::patchAt),
// so only the look is decided here: by climate, height and the patch they grow in.
enum Shrub {Fern=16,Hazel,Berry,Box,Sage,Juniper,Blossom};
int shrubKind(U id,float x,float y,float z,bool large){
 const Habitat b=habitat(x,y);
 const float one=rand1(id+2203),patch=noise(x*.031f+57,y*.031f-13)+.24f*(rand1(id+2204)-.5f);
 const float dry=mx(dryland(x,y),b.kind==1?b.w:b.kind==3||b.kind==5?.62f*b.w:0);
 if(one<sm(.25f,.6f,dry))return rand1(id+2205)<.88f?Sage:Juniper;
 const float high=mx(sm(230,370,z),b.kind==4?.6f*b.w:0);
 if(rand1(id+2206)<.72f*high)return patch<.62f?Juniper:Berry;
 // Shade and damp soil belong to the ferns.
 if(!large&&(id%3==0||patch<.40f))return Fern;
 return patch<.47f?Hazel:patch<.60f?Berry:patch<.70f?Box:rand1(id+2207)<.55f?Blossom:Hazel;
}
// Share of the year that has passed, counted from midwinter on either side of
// the equator.
float turnOfYear(float y){return ages::phase(regions::day+(33.31f+y*recipe::degrees<0?183.f:0.f)+11,ages::year);}
// The colour of flowers or berries, or 0 outside their weeks.
float jewels(int kind,U id,float y){
 constexpr U petals[]={0xf2c53c,0xe58fb4,0xf4eef0,0xb48ae0,0xf0a24a,0xdb5a70},fruits[]={0xc62a30,0x3a4a8c,0xc62a30,0x28233c};
 const float t=turnOfYear(y)+.05f*(rand1(id+2211)-.5f);
 if(kind==Blossom)return t>.24f&&t<.62f?float(petals[(id>>5)%6]):0;
 if(kind==Berry)return t>.47f&&t<.86f?float(fruits[(id>>5)&3]):0;
 return 0;
}
void bush(float x,float y,float z,float h,float width,U id,int kind,float reach,double west,double south,bool burnt=false,float bloom=-1,bool dead=false){
 if(filled>=most)return;
 Site &s=sites[filled++];
 s={};
 s.x=float(x-west);s.y=float(y-south);s.z=z;s.h=h;s.turn=TAU*rand1(id+41);s.width=width;s.reach=reach;s.kind=kind;
 constexpr U tones[][2]={{0x6f9f3d,0x3f7a3f},{0x5b8a35,0x86a544},{0x3f7440,0x6a8f3e},{0x2f6236,0x456f36},{0x8f9d82,0x7d8a5e},{0x3d6a50,0x5a7a52},{0x4c8040,0x7da04a}};
 V leaf=mix(rgb(tones[kind-Fern][0]),rgb(tones[kind-Fern][1]),rand1(id+38));
 const bool firm=kind==Box||kind==Juniper||kind==Sage;
 // Evergreens keep their colour, the others turn with the season.
 s.leaf=succession::foliage(leaf,id,x,y,z,firm||kind==Fern?succession::Tree:succession::Shrub,0);
 if(kind==Fern&&climate::enabled){
  // Bracken: the fronds go brown and stay where they are.
  const auto sky=succession::response(x,y,z);
  const float cold=mx(sm(11.4f,9.9f,sky.hours+rand1(id+848)-.5f),sm(9,2,sky.temperature));
  s.leaf=mix(s.leaf,mix(rgb(0x9a6b38),rgb(0xb8874a),rand1(id+764)),.92f*cold);
 }
 s.snow=winterCover(x,y,z);
 s.leafy=burnt?-2:firm||kind==Fern?1:succession::leafing(kind==Berry?4:6,id,x,y,z);
 if(s.leafy>0&&s.leafy<1)s.leafy*=1-.86f*s.snow;
 // Dead fronds stay on a fern. Any other bush is bare down to its twigs.
 if(dead){s.leaf=rgb(0x7b5a34)*(.85f+.3f*rand1(id+764));if(kind!=Fern)s.leafy=0;}
 constexpr U barks[]={0x6a5a3c,0x7a6248,0x6b4a3a,0x6d5a44,0x857866,0x7a5a45,0x73604c};
 s.bark=float(pack(burnt?rgb(0x2b2320):dead?rgb(0xa39786)*(.85f+.3f*rand1(id+7)):rgb(barks[kind-Fern])*(.85f+.3f*rand1(id+7)))&0xffffff);
 // Bushes have no trunk. Its slot carries the colour of what they bear.
 s.girth=s.leafy>.5f?bloom>=0?bloom:jewels(kind,id,y):0;
 if(s.girth>0)s.girth=float(pack(rgb(U(s.girth)))&0xffffff);
 s.pick=.66f*rand1(id+583);
}
// Lists the bush of a patch, seen from the corner of its square.
float breadth(U id,int kind){return variation::spread(id)*(kind==Juniper?1.35f:kind==Fern?1.15f:1);}
int grow(const woodland::Patch &p,int layer,double west,double south){
 const int kind=shrubKind(p.id,p.x,p.y,p.z,layer);
 const bool fern=kind==Fern,low=kind==Juniper;
 const float h=p.size*(fern?.82f:low?.72f:1.05f)*variation::depth(p.id);
 bush(p.x,p.y,p.z-.03f*h,h,breadth(p.id,kind),p.id,kind,(layer?150:95)+90*rand1(p.id+2209),west,south,false,-1,succession::shrubDead(p.id,p.x,p.y)>=0);
 return kind;
}
void brush(int i,int j){
 constexpr int side=squares[Brush];
 const double west=double(i)*side,south=double(j)*side;
 const float cx=float(west)+side*.5f,cy=float(south)+side*.5f;
 for(int layer=0;layer<2;layer++){
  const int step=layer?9:3,n=side/step;
  // A site can stand anywhere in its cell, and every cell belongs to one square.
  for(int v=0;v<n;v++)for(int u=0;u<n;u++){
   woodland::Patch p;
   if(!woodland::patchAt(i*n+u,j*n+v,layer,p,side*2,cx,cy,false)||p.rock||p.size<.05f)continue;
   grow(p,layer,west,south);
  }
 }
}
// What the info of a plant says comes from the very site that is drawn: kind,
// share of the leaves (-1 a dead tree, -2 burnt), years lived, years since it died
// (-1 alive), days since a blast broke it (-1 if none did), whether a storm took
// the leaves, height, and whether it is evergreen.
float about[8];
API(standTree) float* aboutTree(float x,float y,float h,U id){
 const float z=terrainZ(x,y);const int kind=treeKind(x,y,h,id,z);
 const Site s=describe({x,y,h},id,z,kind,0);
 about[0]=kind;about[1]=s.leafy;about[2]=succession::lived(id,x,y);about[3]=succession::deadFor(id,x,y);
 about[4]=history::tree(x,y,id).withered;about[5]=weather::bare(x,y);about[6]=h;about[7]=evergreen(kind);
 return about;
}
API(standBush) float* aboutBush(int i,int j,int layer){
 woodland::Patch p;const float step=layer?9:3;
 if(!woodland::patchAt(i,j,layer,p,20,(i+.5f)*step,(j+.5f)*step,false)||p.rock)return nullptr;
 // A spare slot past the list that is being collected.
 Site kept=sites[most-1];const int n=filled;
 filled=most-1;const int kind=grow(p,layer,0,0);filled=n;
 const Site s=sites[most-1];sites[most-1]=kept;
 about[0]=kind;about[1]=s.leafy;about[2]=mn(succession::plantAge(p.id,p.x,p.y,1),succession::shrubEnd(p.id))*ages::life(ages::Shrub,p.id);
 about[3]=succession::shrubDead(p.id,p.x,p.y);about[4]=-1;about[5]=0;about[6]=s.h;about[7]=kind==Fern||kind==Box||kind==Sage||kind==Juniper;
 return about;
}
// Garden plants of Pinecrest and the zoo houses. Fire leaves their bare stems.
constexpr float beds[]={-80,-90,440,180}; // west, south, width, depth
API(standBeds) const float* bedArea(){return beds;}
// What grows from plant `n` of the gardens: its kind, how wide it is and what it bears.
struct Tended {U id;int kind;float width,bloom;};
Tended tended(int n){
 const U id=hash(U(n)*7919u+17);
 if(n>=garden::manor)return {id,id%3?Hazel:Fern,1.2f,0};
 const bool front=n%garden::perSide<20;
 return {id,front?Blossom:garden::bed(n).k%2?Box:Hazel,.98f,front?float(n%2?0xffae44:0xe76858):0};
}
void bedding(){
 if(planet::id||!framewood::townEnd)return;
 for(int n=0;n<garden::manor;n++){
  const auto t=garden::bed(n);
  if(garden::gone(n)||impactArea(t.p.x,t.p.y,.75f))continue;
  const auto g=tended(n);
  bush(t.p.x,t.p.y,t.p.z-.86f*t.r,1.72f*t.r,g.width,g.id,g.kind,240,beds[0],beds[1],garden::burnt(t),g.bloom);
 }
 if(sanctuary::open())for(int h=0;h<sanctuary::houses;h++){
  if(framewood::habitatDestroyed(h))continue;
  for(int q=0;q<8;q++){
   garden::Plant t;
   // The fourth on each side is the crown of a small tree.
   if(q%4==3||!sanctuary::planting(h,q,t)||garden::gone(t.n)||impactArea(t.p.x,t.p.y,.75f))continue;
   const auto g=tended(t.n);
   bush(t.p.x,t.p.y,t.p.z,1.15f*t.r,g.width,g.id,g.kind,90,beds[0],beds[1],garden::burnt(t),g.bloom);
  }
 }
}
// A bush that came out of the ground with its roots, as a loose thing of
// public/field-items.js. `code` holds its kind, 8 for a plant of a garden,
// whose id is its number there, 16 for a dead one and 32 for one of the large
// squares of the wild.
struct Pulled {float code,height,low,high,foot;};
API(pullBush) Pulled* pulled(int i,int j,int layer){
 static Pulled out;garden::Plant t;const int n=layer?-1:garden::number(i,j);
 if(n>=0){
  if(n>=garden::manor+8*sanctuary::houses||garden::gone(n))return nullptr;
  if(n<garden::manor){t=garden::bed(n);out={float(tended(n).kind-Fern+8),1.72f*t.r,float(n),0,t.p.z-.86f*t.r};}
  else if(sanctuary::planting((n-garden::manor)/8,(n-garden::manor)%8,t))out={float(tended(n).kind-Fern+8),1.15f*t.r,float(n),0,t.p.z};
  else return nullptr;
  return &out;
 }
 woodland::Patch p;const float step=layer?9:3;
 if(!woodland::patchAt(i,j,layer,p,20,(i+.5f)*step,(j+.5f)*step,false)||p.rock)return nullptr;
 Site kept=sites[most-1];const int before=filled;
 filled=most-1;const int kind=grow(p,layer,0,0);filled=before;
 out={float(kind-Fern+(succession::shrubDead(p.id,p.x,p.y)>=0?16:0)+(layer?32:0)),sites[most-1].h,float(p.id&65535),float(p.id>>16),sites[most-1].z};
 sites[most-1]=kept;
 return &out;
}
// Those near the player, for public/trees.js, in the frame's own rows.
Site pulls[128];int pullCount;
Site pulledSite(const float *p){
 const int code=int((p[3]-portable::Shrub)*64+.5f);U id=__builtin_bit_cast(U,p[9]);
 int kind=Fern+code%8;float width=breadth(id,kind),bloom=-1;
 if(code&8){const auto g=tended(int(id));id=g.id;width=g.width;bloom=g.bloom;}
 Site kept=sites[most-1];const int before=filled;
 filled=most-1;bush(p[0],p[1],p[2],p[5],width,id,kind,200,0,0,false,bloom,code&16);filled=before;
 Site s=sites[most-1];sites[most-1]=kept;
 s.x+=p[7];s.y+=p[8];s.turn+=p[4];
 return s;
}
API(standPulls) Site* pullData(){return pulls;}
API(standPullCount) int gatherPulls(){
 pullCount=0;
 for(int i=0;i<portable::used;i++)if(int(portable::rows[i][3])==portable::Shrub)pulls[pullCount++]=pulledSite(portable::rows[i]);
 return pullCount;
}
// The bushes along the houses of one block, and what grows in its planters.
void shrubbery(int i,int j){
 if(U(i)>=U(metro::columns)||U(j)>=U(metro::rows)||!metro::ready)return;
 auto &q=metro::scene(i,j);
 const double west=double(i)*metro::pitchX+metro::west,south=double(j)*metro::pitchY+metro::south;
 for(int k=0;k<q.things;k++){
  auto &t=q.list[k];
  if(!metro::leafy(q,t))continue;
  auto &p=q.items[t.first+t.count-1];
  const U id=hash(seed(fl(p.x*4),fl(p.y*4))^0x51e6u);
  const bool tub=t.what==metro::Planter;const float r=mn(p.hx,p.hy),l=tub?mx(p.hx,p.hy)-r:0;
  for(int n=0;n<(tub?3:1);n++){
   const float a=tub?l*(n-1):0;
   bush(p.x+(p.hx>p.hy?a:0),p.y+(p.hx>p.hy?0:a),mx(p.z-p.hz,metro::ground)-.02f,p.z+p.hz-mx(p.z-p.hz,metro::ground),(tub?.86f*r:(p.hx+p.hy)*.5f)/(.62f*2*p.hz),id+n*977,tub?Blossom:Box,260,west,south);
  }
 }
}
// Changes whenever a bush may have been cleared, burnt, covered, or grown.
API(standBrushStamp) U brushVersion(int layer){
 U k=hash(U(int(40*snowSeason())*131+int(50*climate::declination)*17)^overhead::stockKey()^U(planet::id<<8));
 if(layer==Shrubbery)return hash(k^metro::brokenVersion*131u^U(metro::era())<<20^U(damage::count));
 return hash(k^(layer==Beds?garden::stamp*77u^grove::woodStamp^U(framewood::townEnd!=0)<<30:woodland::brushStamp*77u^grove::woodOverlay^U(tracks::entries+tracks::pointer+tracks::serial*131)<<9)^U(turnOfYear(0)*40)<<24);
}
// Everything standing in one square. The answer depends on the world and the
// date alone, never on the camera, so a square is asked for once. A square can
// take several milliseconds, so it may be collected a few rows per call.
API(standStamp) U version();
struct Pending{int layer,i,j,row;U key;} pending={-1,0,0,0,0};
API(giantsWithin) int giantsWithin(float x,float y,float reach){
 return !planet::barren()&&(!blank::kind||sequoia::everywhere())&&sequoia::range(x,y,reach);
}
// The number of trees, or -1 while rows are left.
int collect(int layer,int i,int j,int rows){
 const U key=version();
 if(pending.layer!=layer||pending.i!=i||pending.j!=j||pending.key!=key||!pending.row){pending={layer,i,j,0,key};filled=0;}
 const int from=pending.row;pending.row=0;
 if(planet::barren())return 0;
 if(layer==Giants){
  const int side=squares[Giants];const double west=double(i)*side,south=double(j)*side;
  sequoia::visit(float(west)+side*.5f,float(south)+side*.5f,side*.5f,[&](Fir t,U id){
   if(t.x<west||t.x>=west+side||t.y<south||t.y>=south+side)return false;
   const float z=terrainZ(t.x,t.y);
   history::Fate fate;const bool fell=pressed(t,id,z,fate);
   if(fell||standing(t,id,z))put(t,id,z,0,rand1(id+963)<.3f?5200:1900+1100*rand1(id+964),west,south,fell?&fate:nullptr);
   return false;
  });
  return filled;
 }
 if(layer>=Brush){if(layer==Brush)brush(i,j);else if(layer==Beds)bedding();else shrubbery(i,j);return filled;}
 if(layer==City){
  const metro::Sprout *list;const int n=metro::distant(i,j,list);
  for(int k=0;k<n;k++){
   auto &q=list[k];Fir t{q.x,q.y,mx(4,q.h)};
   history::Fate fate;const bool fell=pressed(t,seed(fl(t.x),fl(t.y)),metro::ground,fate,true);
   if(fell||!grove::gone(t.x,t.y))put(t,0x91000000u|(seed(fl(t.x),fl(t.y))&0xffffff),metro::ground,q.kind,1100,double(i)*metro::pitchX+metro::west,double(j)*metro::pitchY+metro::south,fell?&fate:nullptr);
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
   if(!e)continue;
   Fir low=e->tree;history::Fate fate;
   const bool fell=pressed(low,e->id,e->ground,fate);
   if(!fell&&!standing(e->tree,e->id,e->ground))continue;
   if(!e->species)e->species=1+treeKind(e->tree.x,e->tree.y,e->tree.h,e->id,e->ground);
   const float r=rand1(e->id+74);
   put(low,e->id,e->ground,e->species-1,tall?(rand1(e->id+963)>.33f?620+330*r:900+650*r):380+260*r,west,south,fell?&fate:nullptr);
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
  history::Fate fate;const bool fell=pressed(p,id,v.z,fate);
  if(!fell&&!standing(p,id,v.z))continue;
  if(!v.species)v.species=1+treeKind(p.x,p.y,p.h,id,v.z);
  const float tier=rand1(id^0xfe101u);
  put(p,id,v.z,v.species-1,tier<.115f?2240:710+1510*sq(tier),west,south,fell?&fate:nullptr);
 }
 if(end<=last){pending.row=end-first;return -1;}
 auto single=[&](Fir p,U id,bool tended=false){
  if(!inside(p))return;
  const float z=terrainZ(p.x,p.y);
  history::Fate fate;const bool fell=pressed(p,id,z,fate,tended);
  if(fell||standing(p,id,z))put(p,id,z,treeKind(p.x,p.y,p.h,id,z),2240,west,south,fell?&fate:nullptr);
 };
 for(int n=0;n<woodland::grounds::used;n++){auto &q=woodland::grounds::plants[n];single(woodland::grounds::current(q),q.id,q.street);}
 planted([&](Fir p,U id,int){single(p,id);return false;});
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
struct Crown {Site site;V pivot;float sine;V dir;float cosine;V shift;float trim;float fallen,tip,part,x,y,foot,pad[2];};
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
// The standing tree or the bush under the crosshair, or null.
API(standTarget) float* target(){
 static float at[3];
 at[2]=interaction::kind;
 if(interaction::kind==2){at[0]=interaction::x;at[1]=interaction::y;return at;}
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
 const bool burnt=history::charred(x,y);
 const auto t=trunk(kind,ht);const int shape=shapeOf(kind,id,x,y);
 const float wood=ht*grove::girth(x,y,ht);
 fade=fog(d);
 grove::roots=a;
 const V low={u,v,z-.08f*ht},top={u+cos1(a)*t.lean*ht,v+sin1(a)*t.lean*ht,z+t.top*ht};
 // The giants have the stringy bark of cedars.
 grove::barkKind=shape==Redwood?8:kind;
 if(shape==Redwood&&grove::giant(ht))grove::folds={ht,int(3*.999f*rand1(id+583))};
 grove::trunk(low,top,wood*t.low,wood*t.high,bark(shape,ht,id,succession::deadFor(id,x,y),burnt),7,z,d,stump);
 grove::barkKind=-1;grove::roots=-.14f;grove::folds={};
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
 // The ground under both ends of a tree that lies down or is carried, which can
 // be far from where it grew.
 c.tip=c.foot=0;
 if(c.fallen==2){
  const V foot=c.pivot+c.shift,tip=foot+c.dir*(ht*.7f);
  c.foot=groundAt(x+foot.x,y+foot.y)-z;c.tip=groundAt(x+tip.x,y+tip.y)-z;
 }
}
// Stumps, cut trees and winter lights around the player. Everything else that
// stands is on the graphics card already.
void near(){
 constexpr float reach=126;
 auto one=[&](Fir p,U id,float z,float reach=126){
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
 // A cut in a giant, or its stump, shows across the whole valley.
 if(grovePart::owns(0,1)&&(grove::total||grove::marked))sequoia::visit(X,Y,1600,[&](Fir p,U id){one(p,id,terrainZ(p.x,p.y),1600);return false;});
 woodland::grounds::each([&](Fir p,U id){
  if(grovePart::owns(fl(p.x/woodland::spacing),fl(p.y/woodland::spacing))&&sq(p.x-X)+sq(p.y-Y)<reach*reach)one(p,id,terrainZ(p.x,p.y));
 });
 planted([&](Fir p,U id,int row){if(grovePart::owns(4*row,0))one(p,id,terrainZ(p.x,p.y));return false;});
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

// Without a graphics card for the models it is drawn like the wild ones there.
void portable::shrub(const float *p){
 if(stand::live&&gpu)return;
 const auto s=stand::pulledSite(p);const U id=__builtin_bit_cast(U,p[9]);
 const float d=root(sq(p[0]-X)+sq(p[1]-Y));
 LocalRig tile;modelTail={p[7],p[8],0};
 const int code=int((p[3]-Shrub)*64+.5f),n=int(id),kind=s.kind;
 if(code&8){
  // A bed's stands on the ground, a zoo deck's is half sunk in it.
  const bool deck=n>=garden::manor;const float r=s.h/(deck?1.15f:1.72f);garden::Plant t={};
  if(deck)sanctuary::planting((n-garden::manor)/8,(n-garden::manor)%8,t);else t=garden::bed(n);
  space({p[0],p[1],p[2]+(deck?0:.86f*r)},p[4],1,d);
  rooms::shrub(origin,r,t.k);
  if(!deck&&n%garden::perSide<20)oval(origin+V{0,0,.57f},{.2f,.19f,.18f},rgb(U(n%garden::perSide%4%2?0xffae44:0xe76858)),5);
  return;
 }
 const float size=s.h/((kind==stand::Fern?.82f:kind==stand::Juniper?.72f:1.05f)*variation::depth(id));
 if(code&32){space({p[0],p[1],p[2]-.11f*size},id%60+p[4],size,d);woodland::stately(size,id,d,p[0],p[1],p[2]);}
 else{space({p[0],p[1],p[2]-.04f*size},id%100+p[4],1,d);woodland::lowly(size,id,d,p[0],p[1],p[2],s.snow);}
}
