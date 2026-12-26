#include "coachwork.h"
// Four suspension pickup points are measured in the simulation, including
// axle droop while airborne. Local X is forward and Y is the driver's right.
struct Fleet {float n; float rig[12][27];} fleet;
API(parkedRigs) float* parkedRigs(){return &fleet.n;}
// What a float leaves out of the place of each, east and north.
float fleetTails[12][2];
API(parkedTails) float* parkedTails(){return fleetTails[0];}
float guestCars[11][27];
API(crewCars) float* crewCars(){return guestCars[0];}
using coach::Finish;
namespace garage {
constexpr Finish black={rgb(0x141d27),.16f},rubber={rgb(0x1c2229)},chassis={rgb(0x0e151d)},
 steel={rgb(0x9aa7b0),.62f,.55f},dark={rgb(0x2c3742),.4f,.4f},chrome={rgb(0xd6dde0),.8f,.8f},
 glass={rgb(0x0f1c28),.95f},trim={rgb(0x243240),.2f},coil={rgb(0xe8902c),.25f},cushion={rgb(0x27303b),.06f},
 white={rgb(0xf4ffff),0,0,true},amber={rgb(0xffa52e),0,0,true},cyan={rgb(0x66fff0),0,0,true};
// Everything an individual vehicle needs to draw itself.
struct Rig {
 coach::Frame k;V f0,r0,up;const float *pilot;Finish tail;
 mutable int skip=0; // the side whose door has come off
 V at(float x,float y,float z)const{return k.at(x,y,z);}
 bool cabin()const{return !pilot[4];}
 void box(float x,float y,float z,float l,float w,float h,const Finish &c)const{coach::brick(at(x,y,z),k.f*l,k.r*w,k.u*h,c);}
 void pipe(V a,V b,float radius,const Finish &c,int n=7)const{coach::tube(a,b,radius,radius,c,n);}
 // One panel on each side. Points are given for the right-hand side.
 void pair(V a,V b,V c,V d,V out,const Finish &m,int strips=1)const{
  for(int s=-1;s<=1;s+=2){
   if(s==skip||skip==2)continue;
   auto p=[&](V q){return at(q.x,q.y*s,q.z);};
   coach::plate(p(a),p(b),p(c),p(d),k.turn({out.x,out.y*s,out.z}),m,strips);
  }
 }
 void deck(float x,float z,float w,float end,float rise,float width,const Finish &m,int strips=1)const{
  coach::plate(at(x,-w,z),at(end,-width,rise),at(end,width,rise),at(x,w,z),k.u,m,strips);
 }
 // A strip across the car, facing forward or back.
 void band(float x,float w,float low,float high,float lean,const Finish &m)const{
  coach::plate(at(x,-w,low),at(x,w,low),at(x+lean,w,high),at(x+lean,-w,high),k.f*(x>0?1:-1),m);
 }
};
enum Tread {Trail,Road,Farm,Steer};
bool bareWheel=false;
void wheel(const Rig &g,int j,Tread tread,const Finish &face,const Finish &cap){
 if(!bareWheel&&crumple::gone(j))return;
 // A wheel keeps its shape and moves back with the metal around it.
 struct Stiff{const crumple::Cage *cage=crumple::active;~Stiff(){crumple::active=cage;}} stiff;
 const float *pilot=g.pilot;const auto &k=g.k;
 float s=j%2?1:-1,a=j<2?1:-1;
 // Independent struts travel along the chassis normal. The legacy
 // grapple rig uses vertical chart-space arms and upright tyres.
 bool sprung=pilot[17]!=0;
 V axle=sprung?g.at(a*1.75f,s*1.128f,.518f+pilot[18+j]):
  k.o+g.f0*(a*1.75f)+g.r0*(s*1.128f)+g.up*pilot[10+j];
 float steer=j<2?pilot[8]:0,extra=tread==Farm?.196f:0;
 V right=sprung?k.r:g.r0,ahead=sprung?k.f:g.f0,rise=sprung?k.u:g.up;
 V side=(right*cos1(steer)-ahead*sin1(steer))*s,d=ahead*cos1(steer)+right*sin1(steer);
 if(crumple::active){V d=crumple::shift({a*1.75f,s*1.0f,.6f});axle=axle+k.f*(d.x*.7f)+k.r*(d.y*.7f);}
 crumple::active=nullptr;
 axle=axle+rise*extra;
 const float radius=.518f+extra,rim=tread==Road?.352f:tread==Farm?.43f:tread==Steer?.29f:.318f;
 V hub=axle-side*.14f;
 const bool dish=tread==Farm||tread==Steer;
 if(bareWheel);
 else if(dish){
  // Tractor axles are solid. A kingpin carries each steered wheel.
  coach::tube(g.at(a*1.75f,s*.28f,.74f),hub,.085f,.07f,dark,8,false);
  if(coach::fine&&j<2)g.pipe(hub-rise*.12f,hub+rise*.17f,.06f,dark,8);
 }else if(coach::fine){
  V top=g.at(a*1.75f,s*.75f,.98f);
  for(int t=-1;t<=1;t+=2)g.pipe(g.at(a*1.75f+t*.29f,s*.45f,.56f),hub,.04f,dark,5);
  coach::tube(hub,top,.034f,.034f,steel,6,false);
  coach::tube(mix(top,hub,.12f),mix(top,hub,.72f),.074f,.074f,coil,7);
 }
 const float crown=radius-(tread==Road?0:.02f),wall=radius-rim;
 const float tyre[][2]={{-.186f,rim},{-.203f,rim+.4f*wall},{-.186f,crown-.035f},{-.14f,crown},{.14f,crown},{.186f,crown-.035f},{.203f,rim+.4f*wall},{.188f,rim}};
 const int n=coach::near?32:coach::sides(tread==Farm?26:22);
 coach::lathe(axle,side,rise,tyre,8,n,&rubber);
 const float back[][2]={{-.12f,0},{-.186f,rim}};
 coach::lathe(axle,side,rise,back,2,n,&chassis);
 // A deep barrel with a bright lip, the brake disc behind the spokes.
 const float barrel[][2]={{.188f,rim},{.188f,rim-.022f},{.06f,rim-.05f},{.045f,rim*.62f},{.045f,0}};
 const Finish shades[]={dish?face:steel,dish?face:chassis,dish?face:chassis,dish?face:dark};
 coach::lathe(axle,side,rise,barrel,5,n,shades,true);
 const float centre[][2]={{.03f,.105f},{.155f,.088f},{.168f,.05f},{.168f,0}};
 coach::lathe(axle,side,rise,centre,4,coach::sides(12),&cap);
 auto spoke=[&](float angle,V &out,V &turn){out=rise*cos1(angle)+d*sin1(angle);turn=d*cos1(angle)-rise*sin1(angle);};
 const int arms=dish?8:tread==Road?10:7;
 for(int i=0;i<arms;i++){
  V out,turn;spoke(pilot[9]+i*TAU/arms,out,turn);
  if(dish){if(coach::fine)coach::tube(axle+out*.165f+side*.04f,axle+out*.165f+side*.082f,.022f,.02f,steel,6);continue;}
  // Flat aero petals on the trail wheel, paired blades on the road wheel.
  float lo=.075f,hi=rim-.024f,near=tread==Road?.017f:.034f,wide=tread==Road?.026f:.098f;
  V bend=tread==Road?turn*(i%2?.05f:-.05f):V{};
  V p=axle+out*lo+side*.158f,q=axle+out*hi+side*.178f+bend;
  coach::plate(p-turn*near,q-turn*wide,q+turn*wide,p+turn*near,side,face);
  if(coach::fine)for(int e=-1;e<=1;e+=2)
   coach::plate(p+turn*(near*e),q+turn*(wide*e),q+turn*(wide*e)-side*.07f,p+turn*(near*e)-side*.07f,turn*float(e),dark);
 }
 if(!coach::fine||tread==Road)return;
 const int lugs=tread==Farm?16:18;
 for(int i=0;i<lugs;i++)for(int e=-1;e<=1;e+=2){
  V out,turn;spoke(pilot[9]+(i+.25f*e)*TAU/lugs,out,turn);
  bool bars=tread!=Trail;
  V across=side*(bars?.1f:.094f)+turn*(bars?-.05f*e:.012f*e);
  coach::brick(axle+out*(radius-.018f)+side*(.1f*e),out*.018f,across,turn*(bars?.024f:.047f),rubber);
 }
}
// The dark inner arch keeps daylight out of the body above each wheel.
void well(const Rig &g,float x,const float (*arch)[2],int n,float in,float out,float ends=0){
 if(!ends)ends=out;
 for(int s=-1;s<=1;s+=2){
  for(int i=1;i<n;i++){
   auto a=arch[i-1],b=arch[i];
   V mid=g.k.f*(-(a[0]+b[0])*.5f)+g.k.u*(.5f-(a[1]+b[1])*.5f);
   coach::plate(g.at(x+a[0],in*s,a[1]),g.at(x+b[0],in*s,b[1]),g.at(x+b[0],(i==n-1?ends:out)*s,b[1]),g.at(x+a[0],(i==1?ends:out)*s,a[1]),mid,chassis);
   coach::plate(g.at(x+a[0],in*s,a[1]),g.at(x+b[0],in*s,b[1]),g.at(x+b[0],in*s,.5f),g.at(x+a[0],in*s,.5f),g.k.r*float(s),chassis);
  }
 }
}
// A seated figure in the expedition suit. Hands and boots are given for the
// right side and mirrored.
void driver(const Rig &g,V hip,V hand,V boot){
 constexpr Finish suit={rgb(0xe4e6df),.12f},cloth={rgb(0x10777d),.1f},sole={rgb(0x142934),.1f},gold={rgb(0xf0ae3e),.4f},visor={rgb(0x1a2c3a),.95f};
 const auto &k=g.k;
 auto p=[&](V q){return g.at(q.x,q.y,q.z);};
 V chest=hip+V{.1f,0,.36f},head=hip+V{.17f,0,.715f};
 coach::orb(k,p(hip+V{.0f,0,.06f}),{.17f,.185f,.16f},sole,10);
 coach::tube(p(hip+V{0,0,.05f}),p(chest),.155f,.19f,suit,10);
 coach::orb(k,p(chest),{.15f,.225f,.19f},suit,12);
 coach::brick(p(chest+V{.145f,0,-.02f}),k.f*.03f,k.r*.1f,k.u*.065f,cloth);
 coach::brick(p(chest+V{.177f,-.03f,0}),k.f*.004f,k.r*.035f,k.u*.02f,gold);
 coach::brick(p(chest+V{-.19f,0,0}),k.f*.075f,k.r*.14f,k.u*.19f,sole);
 coach::orb(k,p(head),{.175f,.165f,.175f},suit,14);
 coach::orb(k,p(head),{.183f,.171f,.181f},gold,18,.36f,.43f);
 coach::orb(k,p(head),{.186f,.174f,.184f},visor,18,.42f,1);
 coach::tube(p(head-V{.01f,0,.17f}),p(head-V{.01f,0,.135f}),.13f,.13f,gold,12);
 for(int s=-1;s<=1;s+=2){
  auto q=[&](V v){return g.at(v.x,v.y*s,v.z);};
  V shoulder=chest+V{.01f,.23f,.09f},elbow=mix(shoulder,hand,.48f)+V{-.04f,.07f,-.12f};
  V socket=hip+V{.03f,.11f,.02f},knee=mix(socket,boot,.5f)+V{.17f,.05f,.13f};
  coach::orb(k,q(shoulder),{.1f,.092f,.1f},cloth,9);
  coach::tube(q(shoulder),q(elbow),.074f,.062f,suit,8);
  coach::orb(k,q(elbow),{.064f,.064f,.064f},suit,8);
  coach::tube(q(elbow),q(hand),.06f,.048f,suit,8);
  coach::orb(k,q(hand),{.06f,.052f,.052f},sole,8);
  coach::tube(q(socket),q(knee),.105f,.084f,suit,8);
  coach::orb(k,q(knee),{.085f,.085f,.085f},suit,8);
  coach::tube(q(knee),q(boot),.082f,.064f,suit,8);
  coach::orb(k,q(boot+V{.05f,0,-.02f}),{.14f,.067f,.065f},sole,8);
 }
}
// Driver's view. Screens show speed and heading beneath the line of sight.
void console(const Rig &g,int style){
 const auto &k=g.k;const float *pilot=g.pilot;
 constexpr Finish screen={rgb(0x12324a),0,0,true},map={rgb(0x2f7d6a),0,0,true},road={rgb(0xf2d36b),0,0,true},dim={rgb(0x3c6c84),0,0,true},glow={rgb(0xffbb45),0,0,true};
 float speed=mn(1.f,ab(pilot[14])/90);
 auto panel=[&](float x,float y,float z,float w,float h,const Finish &c){
  coach::plate(g.at(x,y-w,z-h),g.at(x,y+w,z-h),g.at(x,y+w,z+h),g.at(x,y-w,z+h),k.f*-1.f,c);
 };
 // Navigation screen with a course line, then the instrument strip.
 g.box(.735f,.44f,1.62f,.012f,.17f,.103f,black);panel(.722f,.44f,1.62f,.158f,.091f,screen);
 panel(.72f,.38f,1.6f,.07f,.05f,map);panel(.72f,.53f,1.66f,.05f,.035f,map);
 V n=g.at(.717f,.42f,1.615f);float a=pilot[5];V dir=k.u*cos1(a)+k.r*sin1(a),wing=k.r*cos1(a)-k.u*sin1(a);
 coach::plate(n+dir*.026f,n-dir*.018f+wing*.017f,n-dir*.008f,n-dir*.018f-wing*.017f,k.f*-1.f,road);
 const float dx=style==2?.76f:.9f,dz=1.655f;
 g.box(dx+.012f,-.02f,dz-.003f,.012f,.23f,.034f,black);
 const int ticks=20;
 for(int i=0;i<ticks;i++){
  bool on=i<speed*ticks;
  panel(dx-.002f,-.22f+.4f*i/(ticks-1),dz,.0068f,on?.02f:.011f,on?i>14?glow:cyan:dim);
 }
 for(int s=-1;s<=1;s+=2){
  g.box(.71f,s*.76f,1.545f,.014f,.1f,.022f,black);
  for(int i=-1;i<=1;i++)panel(.695f,s*.76f,1.545f+.011f*i,.088f,.0022f,dim);
 }
 const float yoke=style==2?1.6f:1.555f;
 float turn=pilot[8]*1.8f;
 V span=k.r*cos1(turn)-k.u*sin1(turn),lift=k.u*cos1(turn)+k.r*sin1(turn),pivot=g.at(.51f,0,yoke);
 g.pipe(g.at(.8f,0,1.5f),pivot,.04f,black,8);
 coach::brick(pivot,k.f*.03f,span*.07f,lift*.045f,trim);
 coach::brick(pivot-k.f*.032f,k.f*.004f,span*.022f,lift*.012f,style==1?coil:steel);
 if(style==2){
  coach::hoop(pivot,span,lift,.2f,.017f,black,24,7);
  for(int s=-1;s<=1;s+=2)coach::brick(pivot+span*(.12f*s),k.f*.01f,span*.075f,lift*.018f,steel);
  coach::brick(pivot-lift*.12f,k.f*.01f,span*.018f,lift*.075f,steel);
  return;
 }
 // Squared yoke with thumb pads.
 V corner[]={span*.17f+lift*.09f,span*.205f+lift*.055f,span*.205f-lift*.06f,span*.165f-lift*.1f,span*-.165f-lift*.1f,span*-.205f-lift*.06f,span*-.205f+lift*.055f,span*-.17f+lift*.09f};
 for(int i=0;i<8;i++)if(i<7||style==0)coach::tube(pivot+corner[i],pivot+corner[(i+1)%8],.0185f,.0185f,style==1&&i%4==1?coil:black,8);
 for(int s=-1;s<=1;s+=2){
  coach::brick(pivot+span*(.13f*s)-lift*.005f,k.f*.012f,span*.075f,lift*.024f,trim);
  coach::brick(pivot+span*(.15f*s)-k.f*.014f,k.f*.003f,span*.02f,lift*.009f,steel);
 }
}
// What a lost hood leaves open: the bay, the motor and its hoses.
void bay(const Rig &g,float x,float z,float half,float wide){
 g.box(x,0,z-.3f,half,wide,.05f,chassis);
 g.box(x-half,0,z-.12f,.03f,wide,.22f,black);
 if(crumple::gone(crumple::Engine))return;
 g.box(x-.05f,0,z-.13f,.28f,.27f,.16f,steel);g.box(x-.05f,0,z+.04f,.2f,.2f,.04f,dark);
 g.pipe(g.at(x-.1f,-.55f,z-.15f),g.at(x-.1f,.55f,z-.15f),.1f,dark,9);
 g.pipe(g.at(x+.2f,-.4f,z-.1f),g.at(x-.2f,.3f,z+.04f),.03f,coil,6);
 g.pipe(g.at(x+.22f,.42f,z-.12f),g.at(x-.25f,.5f,z-.02f),.035f,rubber,6);
}
#include "garage-truck.h"
#include "garage-roadster.h"
#include "garage-tractor.h"
#include "garage-ski.h"
}
#include "pieces.h"
void buggy(V eyePoint,const float *pilot=grove::pilot){
 Supple body;supple=false;
 const float yaw=pilot[5],grade=pilot[6],bank=pilot[7];
 V f0={sin1(yaw),cos1(yaw),0},r0={cos1(yaw),-sin1(yaw),0},up={0,0,1};
 V f=norm(f0+up*grade),r=norm(r0+up*bank-f*dot(f,r0+up*bank)),u=cross(r,f);
 V origin=eyePoint-up*1.89f;
 // Stunts and rollovers turn the body about its centre of mass.
 if(pilot[22]!=4&&pilot[4]&&(pilot[25]!=0||pilot[26]!=0)){
  V pivot=origin+u*.94f;
  float p=pilot[26],b=pilot[25];
  f=f*cos1(p)+u*sin1(p);u=cross(r,f);
  r=r*cos1(b)+u*sin1(b);u=cross(r,f);
  origin=pivot-u*.94f;
 }
 axisX=f;axisY=r;axisZ=u;
 // A passenger car, in the shape and paint it has in the street. The page
 // draws it itself when there is a graphics card (metro.js).
 if(pilot[22]>=6){
  if(!gpu&&!shadowPass)motor::show(origin,f,r,u,int(pilot[22])-6,1,{},rgb(U(pilot[23])),root(dot(eyePoint-origin,eyePoint-origin)));
  return;
 }
 garage::Rig rig={{origin,f,r,u},f0,r0,up,pilot,{pilot[15]?rgb(0xff3a22):rgb(0xb3211c),.3f,0,pilot[15]!=0}};
 coach::begin(origin+u*.9f,!pilot[4]);
 const int kind=int(pilot[22]);
 // The rows of friends in a room carry no damage.
 int slot=pilot==grove::pilot?0:pilot>=fleet.rig[0]&&pilot<fleet.rig[0]+12*27?1+int(pilot-fleet.rig[0])/27:-1;
 struct Damage{~Damage(){crumple::active=nullptr;crumple::lost=0;}} damage;
 if(slot>=0&&crumple::cages[slot].on){
  crumple::active=&crumple::cages[slot];crumple::lost=int(crumple::cages[slot].lost);
  crumple::o=origin;crumple::f=f;crumple::r=r;crumple::u=u;
 }
 if(kind==4)garage::ski(rig);
 else if(kind==1)garage::roadster(rig);
 else if(kind==2||kind==3||kind==5)garage::tractor(rig,kind==3,kind==5);
 else garage::truck(rig);
}
