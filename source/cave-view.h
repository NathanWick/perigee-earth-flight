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
 V calm[2],light;float settled; // even colour for distant views, already lit
};
Node nodes[side][side];
struct Place {bool any;double x,y;float turn;};
Place place;
float strength;int span=1,cursor;
constexpr int total=(2*half+1)*(front+back+1);
bool same(Place a,Place b){return a.any==b.any&&a.x==b.x&&a.y==b.y&&a.turn==b.turn;}
// The low arch is in shade. Soil lines the taller lip above it.
V shade(float drop){return mix(rgb(0x221e1f),rgb(0x6d4a30),sm(5,10,drop));}
bool opening(float x,float y,float &drop){
 if(!hollows::tube(x,y)||strata::cover(x,y)>=0)return false;
 drop=strata::skin(x,y)-strata::ground(x,y);return true;
}
// Overhead colour pages cover the terrain from 90 m up, and the approach
// survey follows them. They need the same opening. Average a wide texel.
V stain(V ground,float x,float y,int step){
 if(planet::id)return ground;
 auto s=hollows::site(x,y);
 float t=mn(s.y,hollows::length-s.y);
 if(ab(s.x)>40+step||t<-step||t>back+step)return ground;
 int n=step<2?1:step<8?2:4,air=0;V sum={};
 for(int j=0;j<n;j++)for(int i=0;i<n;i++){
  float drop;
  if(opening(x+((i+.5f)/n-.5f)*step,y+((j+.5f)/n-.5f)*step,drop)){air++;sum=sum+shade(drop);}
 }
 return air?mix(ground,sum*(1.f/air),.94f*air/(n*n)):ground;
}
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
// Far from the start a float cannot hold every metre. The rings blend the
// missing ones between two survey samples (terrainNode), so do the same, or
// this ground stands up to a metre and a half beside the drawn one.
float height(int x,int y){
 auto at=[&](int i){return strata::skin(i,y)+runoff::sample(i,y).lift;};
 U n=x<0?-x:x;int step=n<(1u<<24)?1:2,rest=x&(step-1);
 return rest?.5f*(at(x-rest)+at(x-rest+step)):at(x);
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
   float drop;
   if(opening(float(x+i)+.5f,float(y+j)+.5f,drop)){air++;n.drop+=drop;}
  }
  n.hole=air*.25f;if(air)n.drop/=air;
 }
 U flow=runoff::tiles||runoff::reach::count||runoff::flood::used||runoff::surge::active||runoff::boil::count||regions::active?runoff::stamp(x,y,n.excluded):0;
 if(fresh||flow!=n.flow){
  n.flow=flow;n.water=runoff::sample(x,y);
  n.z=height(x,y);
  n.cover=chartWater(x,y,n.water);n.tones=0;n.settled=-1;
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
// Dune ripples are two metres long. On this grid they alternate from row to
// row, and from a distance that reads as ribbing. Average them out once per
// refresh instead of on every terrain rebuild.
V even(Node &n,float canopy){
 V turn=sun-n.light;
 if(n.settled<0||T>=n.settled||T+8<n.settled||n.season!=snowSeason()||dot(turn,turn)>.0001f){
  Node &a=node(n.x,n.y-1),&b=node(n.x,n.y+1);
  for(int k=0;k<2;k++)n.calm[k]=color(n,k)*.5f+(color(a,k)+color(b,k))*.25f;
  n.light=sun;n.settled=T+4+3*rand1(seed(n.x,n.y)+1);
 }
 return mix(n.calm[0],n.calm[1],canopy);
}
// Survey a few cells between frames on the way in.
int warm(int amount){
 int left=amount;
 for(;place.any&&cursor<total&&left>0;cursor++,left--){
  int i=cursor%(2*half+1)-half,j=cursor/(2*half+1);
  int t=place.turn>0?j-front:j-back;
  auto &n=node(int(place.x)+i,int(place.y)+t);
  even(n,0); // or the first look colours them all at once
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
 // The shell needs the full metre grid under its rim. Beyond its reach a
 // cell of a few pixels carries the same shape and shade. Overhead, never go
 // coarser than the closest ring, which would show the plain hillside.
 const bool close=away(double(X)+cameraTail.x,double(Y)+cameraTail.y)<230;
 span=d<750?2:4;
 if(close)span=h<shellHeight+30?1:mn(span,mx(1,(1<<firstRing)/2));
}
// Near rings hand over to the shell, whose open rock is really there.
Grid vertex(int x,int y,Grid parent){
 float k=weight(x,y);
 if(k<=0)return parent;
 auto &n=node(x,y);
 float dx=(x-X)*chartEast,dy=y-Y,d2=dx*dx+dy*dy,d=root(d2);
 float canopy=mx(sm(125,355,d/mn(rangeScale,1.25f)),sm(580,1600,h/mn(1,rangeScale)));
 float calm=sm(30,90,root(d2+h*h));
 V col=calm<1?color(n,canopy):V{};
 if(calm>0)col=mix(col,even(n,canopy),calm);
 float dark=n.hole*sm(70,170,root(d2+h*h));
 if(dark>0)col=mix(col,shade(n.drop),.94f*dark);
 parent.cover=mix(parent.cover,n.cover,k);
 parent.local.z=mix(parent.local.z,n.z-d2/12742000,k);
 parent.p=terrainCam(parent.local);
 parent.col=mix(parent.col,mix(col,haze,mapLens?0:fog(d)),k);
 return parent;
}
bool fine(double x,double y){
 if(firstRing)return false;
 V c=corner[0];float u=(float(x-terrainOrigin.x)-c.x)/c.z,v=(float(y-terrainOrigin.y)-c.y)/c.z;
 return u>=0&&v>=0&&u<2*N&&v<2*N;
}
// Triangles as drawn, for the pinned rim and for things standing on it.
// The retained outer rings keep no vertices, so read the survey itself.
bool read(double x,double y,float &z){
 if(strength<1||span>1)return false;
 // Right around the eye the half-metre ring is what is drawn.
 if(fine(x,y))return false;
 int i=__builtin_floor(x),j=__builtin_floor(y);
 float u=x-i,v=y-j;
 if(weight(i,j)<1||weight(i+1,j+1)<1||weight(i+1,j)<1||weight(i,j+1)<1)return false;
 float a=node(i,j).z,d=node(i+1,j+1).z,b=node(i+(u>=v),j+(v>u)).z;
 z=a+mn(u,v)*(d-a)+ab(u-v)*(b-a);
 return true;
}
}
