// Retain the original 19 m tree lattice and all of its journal addresses.
// A finer population fills sheltered pockets, leaving ridges, verges,
// meadows, shorelines and the village flight corridor open.
namespace woodland {
// Trees supplied by a town or an enclosure have explicit locations.
// Index them separately from the generated plots. Both populations
// use the same felling journal, age, climate and construction filters.
namespace grounds {
constexpr int capacity=2048;
struct Plant {Fir tree;U id;int species,next;bool street;};
Plant plants[capacity];
int heads[capacity],used;
int slot(int i,int j){return seed(i,j)&(capacity-1);}
int species(float x,float y,U id){
 if(!used||id>>24!=0x91)return -1;
 for(int n=heads[slot(fl(x/16),fl(y/16))];n;n=plants[n-1].next){
  auto &p=plants[n-1];
  if(p.id==id&&p.tree.x==x&&p.tree.y==y)return p.species;
 }
 return -1;
}
API(clearGroundsTrees) void clearGroundsTrees(){
 if(!used)return;
 memset(heads,0,sizeof heads);used=0;metro::planted=false;stored=false;++grove::treeStamp;
}
API(groundsTree) int groundsTree(float x,float y,float height,int kind){
 if(used>=capacity||!(height>=4&&height<=21)||kind<0||kind>15)return 0;
 int &head=heads[slot(fl(x/16),fl(y/16))];
 for(int n=head;n;n=plants[n-1].next){
  auto t=plants[n-1].tree;
  if(fl(x)==fl(t.x)&&fl(y)==fl(t.y))return 0;
 }
 U id=0x91000000u|(seed(fl(x),fl(y))&0xffffff);
 plants[used]={{x,y,height},id,kind,head,false};head=++used;
 stored=false;++grove::treeStamp;
 return 1;
}
// Street trees come and go with the walker, after all fixed plantings.
void streets(const metro::Sprout *trees,int n){
 if(!trees){
  int kept=0;
  for(int k=0;k<used;k++)if(!plants[k].street)plants[kept++]=plants[k];
  if(kept==used)return;
  used=kept;memset(heads,0,sizeof heads);
  for(int k=0;k<used;k++){int &head=heads[slot(fl(plants[k].tree.x/16),fl(plants[k].tree.y/16))];plants[k].next=head;head=k+1;}
  stored=false;++grove::treeStamp;
  return;
 }
 for(int k=0;k<n;k++)if(groundsTree(trees[k].x,trees[k].y,mx(4,trees[k].h),trees[k].kind))plants[used-1].street=true;
}
Fir current(const Plant &p){
 auto t=p.tree;
 // The city tends its trees, so none of them is a sapling.
 if(!p.street)t.h*=succession::treeScale(p.id,t.x,t.y);
 return t;
}
template<typename Test> void each(Test test){
 for(int n=0;n<used;n++)test(current(plants[n]),plants[n].id);
}
template<typename Test> bool near(float x,float y,float reach,Test test){
 if(!used)return false;
 for(int j=fl((y-reach)/16);j<=fl((y+reach)/16);j++)
 for(int i=fl((x-reach)/16);i<=fl((x+reach)/16);i++)
  for(int n=heads[slot(i,j)];n;n=plants[n-1].next){
   auto &p=plants[n-1];
   if(fl(p.tree.x/16)!=i||fl(p.tree.y/16)!=j||
      sq(p.tree.x-x)+sq(p.tree.y-y)>sq(reach))continue;
   Fir t=current(p);
   if(!blocked(t)&&test(t,p.id))return true;
  }
 return false;
}
}
}
void metro::plantTrees(const Sprout *trees,int n){woodland::grounds::streets(trees,n);}
// Far shapes wear the colour that the ordinary tree will have.
U metro::leafTint(const Sprout &t){
 const V c=treeLeaf(t.kind,0x91000000u|(seed(fl(t.x),fl(t.y))&0xffffff),t.x,t.y,ground);
 auto part=[](float v){return U(mx(0,mn(255,v)));};
 return part(c.x)<<16|part(c.y)<<8|part(c.z);
}
bool metro::cutTree(float x,float y){return grove::gone(x,y);}
namespace woodland {
constexpr int spacing=5;
struct Plot{int i,j;Fir tree;U id,rev;float ground,mature;unsigned short state;B species;};
// One real plot per 10 m square also forms the distant canopy.
// Separate addressing keeps this sparse, longer view from thrashing
// the dense near cache. No secondary tree coordinates are invented.
Plot plots[256*256],peaks[256*256];
bool peak(int i,int j){
 U k=hash(seed(i>>1,j>>1)^0x725acfu);
 return (k&3)==((U(i)&1)+2*(U(j)&1));
}
float cover(float x,float y){
 float warp=16*(noise(.021f*x+64,.021f*y)-.5f);
 float gap=noise(.027f*(x+warp),.035f*(y-warp)+34);
 float fringe=noise(.084f*x+32,.067f*y+84);
 float belt=sm(170,95,ab(x))*sm(160,60,ab(y))*sm(45,62,ab(x));
 float density=mx(forest(x,y),.92f*belt);
 return sm(.26f,.82f,density)*sm(.24f,.62f,.76f*gap+.24f*fringe);
}
bool site(float x,float y){
 if(blank::bare()||commons::which(x,y)>=0||raceway::lane(x,y)||highways::lane(x,y)||(ab(x)<46&&ab(y)<62)||(ab(x)<12&&y>0&&y<168)||keeps::treeless(x,y)||ponds::bank(x,y)<.7f)return false;
 if(district::ready){
  if(district::weight(x,y)>.16f)return false;
  auto line=district::at(x,y);
  if(line.road<3||line.water<1)return false;
 }
 return true;
}
}
#include "sequoia.h"
namespace woodland {
bool populate(Plot &p){
 U id=p.id;
 float x=spacing*(p.i+.26f+.48f*rand1(id+1)),y=spacing*(p.j+.26f+.48f*rand1(id+2));
 if(!site(x,y)||sequoia::crowds(x,y))return false;
 float density=cover(x,y);
 auto b=habitat(x,y);
 if(b.w<=.25f&&b.river()&&stream(b)<2)return false;
 if(b.w>.25f){
  if(b.kind==4||b.kind==1||stream(b)<2||sq(b.x)+sq(b.y)<sq(38))return false;
  if(b.kind==2||b.kind==9||b.kind==6)density=mx(density,.81f*sm(.27f,.62f,noise(.025f*x,.024f*y)));
  else density*=.33f;
 }
 if(rand1(id+3)>.94f*density||land(x,y)<.67f||sample(x,y)>393)return false;
 if(ab(terrainZ(x+1,y)-terrainZ(x-1,y))+ab(terrainZ(x,y+1)-terrainZ(x,y-1))>1.8f)return false;
 for(int j=fl((y-3)/19);j<=fl((y+3)/19);j++)for(int i=fl((x-3)/19);i<=fl((x+3)/19);i++){
  Fir a;if(naturalFirAt(i,j,a)&&sq(a.x-x)+sq(a.y-y)<8)return false;
 }
 float age=rand1(id+4);
 p.tree={x,y,5.1f+age*(6.2f+6.5f*density)+1.7f*noise(x*.1f,y*.08f)};
 // Reserve 2046 cm for rare mature redwoods in dense stands. This
 // survives the 11-bit height field of an existing whole-trunk edit.
 if(density>.55f&&age>.90f&&rand1(id+607)<.35f)p.tree.h=20.46f;
 p.mature=p.tree.h;
 return true;
}
}
void ponds::clearWoods(){
 for(auto &p:woodland::plots)p.state=0;
 for(auto &p:woodland::peaks)p.state=0;
 for(auto &c:cells)c.state=0;
}
namespace woodland {
// Nearby placed timber from a pre-expansion world takes precedence.
bool builtOver(float x,float y,bool solid=false);
Plot *at(int i,int j){
 if(planet::barren())return nullptr;
 auto &p=peak(i,j)?peaks[((U(i)>>1)&255)+256*((U(j)>>1)&255)]:
                   plots[(U(i)&255)+256*(U(j)&255)];
 int base=(district::ready?3:1)+(raceway::enabled?4:0)+8*watershed::mark();
 if(p.i!=i||p.j!=j||p.state<base||p.state>base+1){
  p.rev=0;p.i=i;p.j=j;p.id=hash(seed(i,j)^0xa3719bu);
  p.state=base+int(populate(p));
 }
 if(p.state==base)return nullptr;
 p.tree.h=p.mature*succession::treeScale(p.id,p.tree.x,p.tree.y);
 auto t=p.tree;
 // Settled wood must not erase a journaled stump beneath it.
 U stamp=bedCache::at(t.x,t.y);
 if(p.rev!=stamp){
  p.ground=terrainZ(t.x,t.y);p.species=0;p.rev=stamp;
 }
 if(blocked(t,p.ground))return nullptr;
 return &p;
}
template<typename Test> bool visit(float x,float y,float reach,Test test){
 if(grounds::near(x,y,reach,test))return true;
 for(int j=fl((y-reach)/spacing);j<=fl((y+reach)/spacing);j++)
 for(int i=fl((x-reach)/spacing);i<=fl((x+reach)/spacing);i++)
  if(auto p=at(i,j))if(test(p->tree,p->id))return true;
 return false;
}
// Every tree that stands within reach, wherever it comes from: planted one by
// one, on the old 19 m grid, planted by a town, on a street, wild, or a giant. Calls
// test(tree, id) until it returns true. Trees slightly out of reach can be
// among them. Ones that a building or the player has displaced are not.
template<typename Test> bool every(float x,float y,float reach,Test test){
 if(planted([&](Fir t,U id,int){
  return ab(t.x-x)<=reach&&ab(t.y-y)<=reach&&!blocked(t)&&test(t,id);
 }))return true;
 for(int j=fl((y-reach)/19);j<=fl((y+reach)/19);j++)
 for(int i=fl((x-reach)/19);i<=fl((x+reach)/19);i++){
  Fir t;if(firAt(i,j,t)&&test(t,seed(i,j)))return true;
 }
 if(sequoia::visit(x,y,reach,test))return true;
 return visit(x,y,reach,test);
}
void draw(int allowance);
void floor();
}

// Travel uses the same live tree sites as drawing and harvesting.
API(groveCount) int groveCount(float x,float y){
 int n=0;
 woodland::visit(x,y,23,[&](Fir p,U){
  if(sq(p.x-x)+sq(p.y-y)<=529&&!grove::gone(p.x,p.y))++n;
  return n>=8;
 });
 return n;
}
API(dryness) float dryness(float x,float y){return dryland(x,y);}
