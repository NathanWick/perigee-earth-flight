// Giant redwoods and sequoias: 48 to 86 m tall, on trunks 4 to 8 m thick. They
// are trees like all others. `woodland::every` hands them to whoever asks for
// the trees around a place, so they are solid, cut, burnt, lifted and landed on
// by the same code. Only what comes with their size is kept here: where they
// grow, how big they get, and how much room ordinary trees leave them.
//
// A giant is told from its height. No other tree is taller than 21 m, and the
// height of a giant is a whole number of metres. That is also how a felled one
// is saved (fellWhole in public/camp.js): heights of 1 to 99 cm mean nothing
// for a tree, so there they count metres instead.
namespace sequoia {
constexpr int spacing=23,width=256;
struct Site {int i,j;unsigned short state;Fir tree;U id,rev;float ground;};
Site sites[width*width];
// How thickly they stand here, 0 to 1. They grow in California alone, in the two
// places where real ones do: a strip of foggy coast from Big Sur to the Oregon
// line, and groves on the western slope of the Sierra Nevada.
// A planet built to be a redwood world has them everywhere.
bool everywhere(){return blank::kind==blank::Built&&recipe::kind==recipe::Redwoods;}
bool range(float x,float y,float reach=0){return everywhere()|| x-reach<-560000&&x+reach>-1240000&&y+reach>230000&&y-reach<1010000;}
float country(float x,float y){
 if(everywhere())return 1;
 if(!range(x,y))return 0;
 constexpr float step=.000008993216f;
 const float lat=33.31f+y*step,lon=-111.7462f+x*(step/.835711526f);
 // Longitude of the shore, and of the middle of the groves, by latitude.
 constexpr float shore[][2]={{35.8f,-121.3f},{36.3f,-121.85f},{37.1f,-122.25f},{37.8f,-122.55f},{38.3f,-123.05f},{38.95f,-123.7f},{39.6f,-123.78f},{40.3f,-124.3f},{41,-124.12f},{42.2f,-124.3f}};
 constexpr float slope[][2]={{35.8f,-118.58f},{36.6f,-118.85f},{37.5f,-119.6f},{38.3f,-120.3f},{39.1f,-120.6f}};
 auto line=[&](const float (*v)[2],int n){
  int k=1;while(k<n-1&&v[k][0]<lat)k++;
  return mix(v[k-1][1],v[k][1],(lat-v[k-1][0])/(v[k][0]-v[k-1][0]));
 };
 const float coast=lon-line(shore,10),hills=ab(lon-line(slope,5));
 const float fog=sm(35.85f,36.1f,lat)*sm(42,41.9f,lat)*sm(0,.03f,coast)*sm(.52f,.36f,coast);
 const float grove=sm(35.8f,35.9f,lat)*sm(39.1f,38.9f,lat)*sm(.2f,.12f,hills);
 // Woods of them on the coast, islands in the ordinary forest in the hills.
 return mx(fog*sm(.30f,.50f,noise(.0031f*x+17,.0029f*y+5)),grove*sm(.52f,.62f,noise(.0023f*x+71,.0021f*y+9)));
}
// Outside the part of the map that holds California there is nothing to ask.
bool none(float x,float y){
 return planet::barren()||blank::kind&&!everywhere()||!range(x,y);
}
// The radius of the trunk at the soil, without its roots.
float foot(float x,float y,float ht){return .0223f*ht*grove::girth(x,y,ht);}
bool populate(Site &p){
 const U k=hash(seed(p.i,p.j)^0x5e901au);
 const float x=spacing*(p.i+.18f+.64f*rand1(k+1)),y=spacing*(p.j+.18f+.64f*rand1(k+2));
 if(rand1(k+3)>=.74f*country(x,y)||!woodland::site(x,y))return false;
 const auto b=habitat(x,y);
 if(b.w>.25f&&(b.kind==4||b.kind==1)||stream(b)<7)return false;
 if(ponds::bank(x,y)<7||land(x,y)<.8f||sample(x,y)>1500)return false;
 // It needs even ground under all of its foot, and none of the water.
 const float z=terrainZ(x,y);
 for(int n=0;n<8;n++){
  const float u=x+5*cos1(n*TAU/8),v=y+5*sin1(n*TAU/8);
  if(ab(terrainZ(u,v)-z)>2.4f||waterDepth(u,v)>.02f||commons::which(u,v)>=0||highways::lane(u,v)||raceway::lane(u,v))return false;
 }
 // Most are tall, and a few stand out above the rest.
 p.tree={x,y,float(fl(48+26*root(rand1(k+4))+12*sm(.8f,1,rand1(k+5))+.5f))};
 return true;
}
Site *at(int i,int j){
 auto &p=sites[(U(i)&(width-1))+width*(U(j)&(width-1))];
 const int base=(district::ready?3:1)+(raceway::enabled?4:0)+8*watershed::mark();
 if(p.i!=i||p.j!=j||p.state<base||p.state>base+1){
  p.i=i;p.j=j;p.rev=0;p.id=0x92000000u|(hash(seed(i,j)^0x5e901au)&0xffffff);
  p.state=base+int(populate(p));
 }
 return p.state==base?nullptr:&p;
}
// A young one is an ordinary tree at first.
float today(const Site &p){
 const float h=p.tree.h*succession::treeScale(p.id,p.tree.x,p.tree.y);
 return h>21?float(fl(h+.5f)):h;
}
// Whether this identity at this very place is a giant, old or young.
bool owns(U id,float x,float y){
 if(id>>24!=0x92||none(x,y))return false;
 const auto p=at(fl(x/spacing),fl(y/spacing));
 return p&&p->id==id&&ab(p->tree.x-x)+ab(p->tree.y-y)<.05f;
}
// Trees that would stand in its roots make room.
bool crowds(float x,float y){
 if(none(x,y))return false;
 for(int j=fl((y-10)/spacing);j<=fl((y+10)/spacing);j++)for(int i=fl((x-10)/spacing);i<=fl((x+10)/spacing);i++)
  if(auto p=at(i,j))if(sq(p->tree.x-x)+sq(p->tree.y-y)<sq(1.7f*foot(p->tree.x,p->tree.y,p->tree.h)+2.2f))return true;
 return false;
}
// Calls test(tree, id) for every giant whose trunk comes within reach.
template<typename Test> bool visit(float x,float y,float reach,Test test){
 reach+=6;
 if(none(x,y))return false;
 for(int j=fl((y-reach)/spacing);j<=fl((y+reach)/spacing);j++)for(int i=fl((x-reach)/spacing);i<=fl((x+reach)/spacing);i++){
  auto p=at(i,j);if(!p||ab(p->tree.x-x)>reach||ab(p->tree.y-y)>reach)continue;
  const Fir t{p->tree.x,p->tree.y,today(*p)};
  if(!woodland::blocked(t)&&test(t,p->id))return true;
 }
 return false;
}
}
// The height of the giant that belongs to this square of the lattice, or 0.
API(giantSpot) float giantSpot(float x,float y){auto p=sequoia::at(fl(x/sequoia::spacing),fl(y/sequoia::spacing));return p?p->tree.h:0;}
