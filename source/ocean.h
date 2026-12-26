// The river solver operates on the surface head. A distinct bathymetric
// datum lets vessels use the full ocean column without moving that head,
// the coast mask or a single stored litre on shore.
extern float X,Y,Z;
namespace ocean {
// Metres in a degree on the Earth. `recipe::scale` is a built world's share.
constexpr double north=111194.92664455874,east=92926.88183850632;
struct Site{double x,y;float z,yaw;};
// Chart metres, depth survey at the arrival point, clockwise heading.
constexpr Site sites[]={
 {23635042,-2439728,-10935,0},    // Challenger Deep, Mariana Trench
 {23977570,-5583097,-16,.25f},    // Great Barrier Reef, east of Cairns
 {5742816,936539,-3821,.44f},     // RMS Titanic
 {8879480,1652234,-4791,1.01f},   // Bismarck
 {-4044531,-1600095,-975,0}       // Kamaʻehuakanaloa, Hawaiian hotspot
};
API(oceanSites) const Site *locations(){return sites;}
constexpr B bathymetry[360][720]={
#include "ocean-grid.inc"
};
float latitude(double y){return y/(north*recipe::scale)+33.31;}
// Metres of depth in the maps, or from the settings of a built world.
int mapped(int j,int i){return blank::kind?recipe::deep[720*j+i]:bathymetry[j][i];}
float reference(double x,double y){
 double a=2*(x/(east*recipe::scale)+68.2538)-.5;
 float b=mx(0,mn(358.99997f,2*(latitude(y)+90)-.5f));
 int i=__builtin_floor(a),j=int(b);
 float u=a-i,v=b-j;
 i=(i%720+720)%720;
 int k=(i+1)%720;
 auto read=[](int j,int i){const float d=mapped(j,i);return d*d/6;};
 return mix(mix(read(j,i),read(j,k),u),mix(read(j+1,i),read(j+1,k),u),v);
}
// Fixed chart lattice. Keep the fractional part of local metres until
// after reducing large Pacific coordinates to a cell and a remainder.
float detail(double x,double y,double span){
 x/=span;y/=span;
 int i=__builtin_floor(x),j=__builtin_floor(y);
 float u=sm(0,1,x-i),v=sm(0,1,y-j);
 return mix(mix(seed(i,j),seed(i+1,j),u),mix(seed(i,j+1),seed(i+1,j+1),u),v)*(1.f/4294967296.f)-.5f;
}
float radius(double x,double y,const Site &s){
 return root(sq(x-s.x)+sq(y-s.y));
}
bool sea(double x,double y){
 return !planet::id&&coastReady&&ab(latitude(y))<89.99f&&land(x,y)<.12f;
}
bool submerged(){return Z<-.04f&&sea(X,Y);}
// The Australian shelf follows the reef province from Torres Strait
// through the Coral Sea. The barrier is interrupted by tidal passages.
float barrier(double x,double y){
  if(blank::kind)return 0;
 float lat=latitude(y);
 if(lat> -9.5f||lat< -25)return 0;
 float south=-lat-16.9f;
 float axis=146.28f+south*(south<0?.44f:.84f)+.1f*sin1(south*1.9f);
 float lon=x/east-111.7462;
 lon-=360*fl((lon-axis+180)/360);
 return sm(1.06f,.25f,ab(lon-axis))*sm(9.5f,12,-lat)*sm(25,23,-lat);
}
struct Cone{float r,height;};
Cone seamount(double x,double y){
 constexpr int span=96000;
 int a=__builtin_floor(x/span),b=__builtin_floor(y/span);
 U id=seed(a,b);
 if(rand1(id)>.26f)return {1e6f,0};
 float u=x-(a+.25+.5*rand1(id+1))*span,v=y-(b+.25+.5*rand1(id+2))*span;
 return {root(u*u+v*v),.3f+.65f*rand1(id+3)};
}
float vent(double x,double y){
 float d=radius(x,y,sites[4]);
 if(d<900&&!blank::kind)return sm(900,40,d);
 return sm(350,40,seamount(x,y).r);
}
float depth(double x,double y){
 if(planet::id||!coastReady||ab(latitude(y))>=89.99f)return 0;
 float coast=land(x,y);
 if(coast>=.12f)return 0;
 if(blank::bare())return blank::depth(x,y);
 float ref=reference(x,y),d=mx(14,ref);
 // Relief below the atlas spacing. Folded ridges, an eroded cone and
 // nested basalt terraces break up the broad surveyed abyssal plains.
 float ridge=1-ab(2*detail(x+.41*y,y-.41*x,13200));
 float relief=sm(70,1300,d);
 d+=relief*(380*(ridge-.5f)+185*detail(x,y,1560)+49*detail(x,y,240));
 auto cone=seamount(x,y);
 if(cone.r<21000&&relief>0){
  float side=sat(1-cone.r/21000);
  d*=1-cone.height*side*side*relief;
  d+=sm(930,0,cone.r)*165;
 }
 float reefBelt=barrier(x,y);
 if(reefBelt>0)d=mix(d,28+28*detail(x,y,3800)+10*detail(x,y,230),reefBelt);
 float texture=detail(x,y,32)*5+detail(x,y,7)*1.35f+detail(x,y,1.9)*.39f;
 d+=texture;
 // Long, narrow subduction channel. The steep inner walls include
 // stepped scarps. At the sounding its measured depth fixes the datum.
 float u=x-sites[0].x,v=y-sites[0].y;
 if(!blank::kind&&ab(u)<245000&&ab(v)<125000){
  float cross=ab(v+.1f*u+5500*sin1(u/54000));
  float inner=sm(245000,4000,ab(u))*sm(85000,1200,cross);
  float wall=sm(25,1200,cross);
  float inset=10935-2400*sm(0,17500,cross)-370*wall;
  float side=sm(8,210,cross);
  inset-=side*(64+19*detail(x,y,43))+sm(25,7000,ab(u))*115;
  // A transverse fissure cuts into the otherwise broad sediment bed.
  // Narrow scarps rise on either side of the approach to the sounding.
  float gully=ab(u-.18f*v-4*sin1(v*.027f));
  float cliff=sm(10,42,gully)*sm(165,51,gully)*sm(550,120,ab(v));
  inset-=cliff*(42+13*detail(x,y,17)+4*detail(x,y,5));
  d=mix(d,inset+texture*sm(0,30,root(u*u+v*v)),inner);
 }
 if(!blank::kind)for(int i=1;i<=4;i++){
  auto &s=sites[i];
  float dx=x-s.x,dy=y-s.y;
  float reach=i==4?22500:i==1?1600:5600;
  if(ab(dx)>=reach||ab(dy)>=reach)continue;
  float r=root(dx*dx+dy*dy),bed=-s.z;
  if(i==4){
   // Summit caldera, rim and flank of a submarine shield volcano.
   bed+=2950*sm(380,17000,r)-74*sm(12,190,r)*sm(920,180,r);
   bed+=sm(0,32,r)*(texture*2+13*detail(x,y,82));
  }else if(i==1){
   bed+=sm(0,27,r)*(texture*1.16f+7*detail(x,y,80));
  }else{
   // A low-gradient sediment apron supports the full length of a hull.
   bed+=sm(0,26,r)*(texture*.09f+sm(225,1800,r)*(texture+17*detail(x,y,270)));
  }
  d=mix(d,bed,sm(reach,i==4?11000:i==1?160:250,r));
 }
 if(atoll::near(x,y,9000))d=atoll::depth(x,y,d);
 d=quarter::depth(x,y,d);
 return mx(0,mn(11000,d))*sm(.12f,.004f,coast);
}
float floor(double x,double y){return -depth(x,y);}
float habitat(double x,double y,float d){
 float thermal=sm(37,22,ab(latitude(y)));
 float shelf=sm(.4f,3,d)*sm(68,23,d);
 return thermal*shelf*mx(barrier(x,y),sm(-.18f,.31f,detail(x,y,231)));
}
float reef(double x,double y){return habitat(x,y,depth(x,y));}
API(oceanDepth) float oceanDepth(double x,double y){return depth(x,y);}
API(oceanFloor) float oceanFloor(double x,double y){return floor(x,y);}
float data[12];
API(oceanAt) float* oceanAt(double x,double y,float z){
 float d=depth(x,y),h=mn(d,mx(0,-z)),lat=ab(latitude(y));
 float tropical=sm(73,8,lat),heat=vent(x,y)*sm(35,1,d-h);
 float temp=mix(-1.4f,29,tropical),deep=mix(-1,2.15f,sm(76,43,lat));
 float thermocline=1/(1+sq(h/mix(170,325,tropical)));
 float salinity=34.2f+1.6f*sm(22,0,ab(lat-24));
 float extinction=h*(.022f+.009f*sm(400,30,d));
 float light=1/sq(sq(1+.25f*extinction));
 float slope=d?root(sq(depth(x+2,y)-depth(x-2,y))+sq(depth(x,y+2)-depth(x,y-2)))*.25f:0;
 float speed=.075f+.72f*sm(1500,0,h),a=4*detail(x,y,120000)+latitude(y)*.33f;
 float sample[]={d,-d,d+z,mix(deep,temp,thermocline)+heat*13,light,1+h/10.06f,salinity,
  habitat(x,y,d),d?vent(x,y):0,slope,speed*sin1(a),speed*cos1(a)};
 memcpy(data,sample,sizeof sample);
 return data;
}
void mesh();
}
