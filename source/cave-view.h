// Cave entrances seen from the air. The rock shell follows the real metre
// columns of a mouth and pins its rim to the drawn ground. Terrain rings
// away from the eye are 2 to 64 m wide, so that rim used to hang over the
// ground or sink below it. Keep the ground around the nearest mouth on its
// own metre grid, and stain the opening itself for views beyond the shell.
// Only the picture changes. Collision, caves and saves never read this.
namespace caveView {
constexpr int half=52,front=68,back=56; // metres either side, outside, inside
constexpr float shellHeight=430;         // the rock shell retires above this
constexpr int side=128;
struct Node {
 int x,y;U rev,flow,excluded;
 float z,cover,hole,drop,until,season;
 bool open;U tones;
 runoff::Sample water;WaterPaint paint[2];Surface tone[2];
};
Node nodes[side][side];
struct Place {bool any;double x,y;float turn;};
Place place;
float strength;int span=1,cursor;
constexpr int total=(2*half+1)*(front+back+1);
bool same(Place a,Place b){return a.any==b.any&&a.x==b.x&&a.y==b.y&&a.turn==b.turn;}
// The entrance nearest to a chart position. Both ends of a cave open out.
Place nearest(double x,double y){
 if(planet::id||regolith::active)return {};
 auto s=hollows::site(x,y);
 if(ab(s.x)>1500||s.y<-1500||s.y>hollows::length+1500)return {};
 bool far=s.y>hollows::length*.5f;
 // Resolve the anchor from its survey cell. Subtracting a float offset
 // from a distant easting can land on a neighbouring metre.
 auto m=hollows::mouth(s.i,s.j);
 return {true,m.x,m.y+(far?double(hollows::length):0.),far?-1.f:1.f};
}
// Distance along the ground to the opening, in both chart axes.
float away(double x,double y){return place.any?mx(ab(float(x-place.x)),ab(float(y-place.y))):1e8f;}
float weight(int x,int y){
 if(strength<=0)return 0;
 float u=ab(float(x-place.x)),t=float(y-place.y)*place.turn;
 return strength*sm(half,half-10,u)*sm(-front,14-front,t)*sm(back,back-10,t);
}
bool overlaps(int x,int y,int size){
 if(strength<=0)return false;
 float u=float(x-place.x),v=float(y-place.y);
 float lo=place.turn>0?-front:-back,hi=place.turn>0?back:front;
 return u<half&&u+size>-half&&v<hi&&v+size>lo;
}
Node& node(int x,int y){
 auto &n=nodes[y&(side-1)][x&(side-1)];
 U rev=bedCache::at(x,y);
 bool fresh=!n.open||n.x!=x||n.y!=y||bedCache::dirty(x,y,n.rev,rev);
 n.rev=rev;
 if(fresh){
  n.x=x;n.y=y;n.open=true;n.excluded=0;
  // Count the real breakthroughs around this corner.
  int air=0;n.drop=0;
  for(int j=-1;j<=0;j++)for(int i=-1;i<=0;i++){
   float a=x+i+.5f,b=y+j+.5f;
   if(!hollows::tube(a,b)||strata::cover(a,b)>=0)continue;
   air++;n.drop+=strata::skin(a,b)-strata::ground(a,b);
  }
  n.hole=air*.25f;if(air)n.drop/=air;
 }
 U flow=runoff::tiles||runoff::reach::count||runoff::flood::used||regions::active?runoff::stamp(x,y,n.excluded):0;
 if(fresh||flow!=n.flow){
  n.flow=flow;n.water=runoff::sample(x,y);
  n.z=strata::skin(x,y)+n.water.lift;
  n.cover=chartWater(x,y,n.water);n.tones=0;
 }
 return n;
}
V color(Node &n,float canopy){
 if(T>=n.until||T+8<n.until||n.season!=snowSeason()){n.tones&=~12u;n.until=T+4+3*rand1(seed(n.x,n.y));n.season=snowSeason();}
 V out={};
 for(int k=0;k<2;k++){
  float share=k?canopy:1-canopy;
  if(share<=0)continue;
  if(!(n.tones&(1u<<k))){
   n.paint[k]=groundPaint(n.x,n.y,n.z-n.water.lift,k,0,n.water);
   n.tones=(n.tones|1u<<k)&~(4u<<k);
  }
  if(!(n.tones&(4u<<k))){n.tone[k]=n.paint[k].shade(n.x,n.y,n.z,0,n.water);n.tones|=4u<<k;}
  out=out+n.tone[k].lit()*share;
 }
 return out;
}
// Survey a few cells between frames on the way in.
int warm(int amount){
 int left=amount;
 for(;place.any&&cursor<total&&left>0;cursor++,left--){
  int i=cursor%(2*half+1)-half,j=cursor/(2*half+1);
  int t=place.turn>0?j-front:j-back;
  auto &n=node(int(place.x)+i,int(place.y)+t);
  color(n,.5f); // bare and wooded, or the first look computes them all
 }
 return amount-left;
}
float distance(){
 if(!place.any)return 1e8f;
 float dx=float(X-place.x)*chartEast,dy=float(Y-place.y);
 return root(dx*dx+dy*dy+h*h);
}
// Once per terrain rebuild, before the retained rings are considered.
void begin(){
 Place now=nearest(double(X)+cameraTail.x,double(Y)+cameraTail.y);
 if(!same(now,place)){place=now;cursor=0;}
 float d=distance();
 strength=0;
 if(d>=1500)return;
 // A jump straight to the entrance cannot wait for the background survey.
 warm(!gpu||d<330?total:2200);
 if(cursor<total)return;
 strength=sm(1400,950,d);
 // The shell needs the full metre grid. It is long gone at this range.
 span=d<620?1:2;
}
// Near rings hand over to the shell, whose open rock is really there.
Grid vertex(int x,int y,Grid parent){
 float k=weight(x,y);
 if(k<=0)return parent;
 auto &n=node(x,y);
 float dx=(x-X)*chartEast,dy=y-Y,d2=dx*dx+dy*dy,d=root(d2);
 float canopy=mx(sm(125,355,d/mn(rangeScale,1.25f)),sm(580,1600,h/mn(1,rangeScale)));
 V col=color(n,canopy);
 // Dune ripples are two metres long. On this grid they alternate from row
 // to row, and from a distance that reads as ribbing. Average them out.
 float calm=.5f*sm(30,90,root(d2+h*h));
 if(calm>0)col=mix(col,(color(node(x,y-1),canopy)+color(node(x,y+1),canopy))*.5f,calm);
 float opening=n.hole*sm(70,170,root(d2+h*h));
 // The low arch is in shade. Soil lines the taller lip above it.
 if(opening>0)col=mix(col,mix(rgb(0x221e1f),rgb(0x6d4a30),sm(5,10,n.drop)),.94f*opening);
 parent.cover=mix(parent.cover,n.cover,k);
 parent.local.z=mix(parent.local.z,n.z-d2/12742000,k);
 parent.p=terrainCam(parent.local);
 parent.col=mix(parent.col,mix(col,haze,mapLens?0:fog(d)),k);
 return parent;
}
// Triangles as drawn, for the pinned rim and for things standing on it.
// The retained outer rings keep no vertices, so read the survey itself.
bool read(double x,double y,float &z){
 if(strength<1||span>1)return false;
 int i=__builtin_floor(x),j=__builtin_floor(y);
 float u=x-i,v=y-j;
 if(weight(i,j)<1||weight(i+1,j+1)<1||weight(i+1,j)<1||weight(i,j+1)<1)return false;
 float a=node(i,j).z,d=node(i+1,j+1).z,b=node(i+(u>=v),j+(v>u)).z;
 z=a+mn(u,v)*(d-a)+ab(u-v)*(b-a);
 return true;
}
}
