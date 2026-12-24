// One body for every bird that lives on the wing. A row of measurements says
// how a kind is built, and the pose comes from what it is doing: a wing opens
// from the flank feather by feather, folds on the upstroke, and holds still
// in a glide. Lengths are in units of the animal's size.
namespace avian {
struct Build{
 float len,wide,deep;        // Half length, half width and half depth of the body.
 float neck,head;            // From the breast to the skull, and its radius.
 float span,chord,point,slot;// One wing, its breadth, 0 round to 1 pointed, gaps at the tip.
 float tail,fan;             // Length, and half angle when it is spread.
 float sits,leg,beat;        // Lean at rest, leg, and how far a wing swings, in radians.
 float bill,high,droop;      // Bill: length, half height, and how far it curves down.
 float hz;                   // Wingbeats in a second.
 U back,belly,cap,covert,quill,under,rear,beak,foot,iris;
 float flat;bool spike;      // Bill: width against height, and an even taper to a point.
 float strap,step;           // Tail: width of its feathers if narrow, and how much longer the outer ones are.
 float hover;                // Lean of a body that hangs from its wings.
 bool trousers,web;          // Feathered legs, webbed toes.
 float claw,shank;           // Length of the toes, thickness of the leg.
 float soar=.13f;            // How far the wings rise into a V in a glide.
 float tucks=0;              // How far the feet sink into the belly in flight.
 float glow=0;               // Light through the wing seen from below, for pale birds.
 float sway=0;               // How far the end of a long tail trails behind the beat.
 U bar=0;                    // A band across the end of every flight feather, if any.
 float paddle=.45f;          // How open the toes stay in flight, 1 as on the ground.
 float hold=0;               // The effort at which the wings go still, for a kind that beats and glides.
 float trail=0;              // How far long legs reach out behind the body in flight.
 float draft=0;              // How much lower the body lies afloat than it stands.
};
// Where a sheet of feathers sits, for the colour of its underside.
enum Part{Arm,Fingers,Coverts,Tail};
// The head frame while a face is drawn. at() is in head radii from its middle.
struct Head{V middle;float r,k;bool near,fine;float blink;
 V at(float a,float b,float c)const{return middle+axisX*(a*r)+axisY*(b*r)+axisZ*(c*r);}
};
// The body frame, for whatever only one kind has. at() is in body units.
struct Body{V middle;float k,s,phase;bool near,fine;const Build &q;
 V at(float a,float b,float c)const{return middle+axisX*a+axisY*b+axisZ*c;}
};
struct Kind{
 Build build;
 V (*coat)(int part,float z,bool fine); // Skin: 0 rump to 7 breast, 8 neck, 9 to 13 head. z is -1 belly to 1 back.
 V (*bill)(float u,float z);            // u runs from the face to the tip.
 V (*feather)(int i,float u,bool primary);
 V (*cover)(int band,int i,bool hand);  // Band 0 is the leading edge.
 V (*below)(Part part,V top);
 V (*tail)(int i);
 void (*face)(const Head&);             // Eyes and marks.
 void (*extra)(const Body&);            // May be null.
};
}
#include "birds/eagle.h"
#include "birds/starling.h"
#include "birds/macaw.h"
#include "birds/barn-owl.h"
#include "birds/snowy-owl.h"
#include "birds/toucan.h"
#include "birds/kingfisher.h"
#include "birds/hummingbird.h"
#include "birds/puffin.h"
#include "birds/waterfowl.h"
namespace avian {
enum Look{Eagle,Starling,Macaw,BarnOwl,SnowyOwl,Toucan,Kingfisher,Hummingbird,Puffin,Drake,Duck,Swan,Flamingo,Looks};
constexpr Kind kinds[Looks]={eagle::kind,starling::kind,macaw::kind,barnOwl::kind,snowyOwl::kind,toucan::kind,kingfisher::kind,hummingbird::kind,puffin::kind,flight::drake::kind,flight::duck::kind,flight::swan::kind,flight::flamingo::kind};
int lookOf(int t){return t==10?Eagle:t==21?Starling:t==22?Macaw:t>=126&&t<=131?BarnOwl+t-126:t==124?Drake:t==125?Swan:t==17?Flamingo:-1;}
// These have a second shape for the ground and the water, see stands() below.
bool twoShapes(int look){return look>=Drake;}
// The coat of this one, for a kind whose sexes differ.
int dress(int look,U id,int t,float k){
 if(!twoShapes(look))return look;
 const auto self=sexes::seen(id,t,k);
 youth=look==Swan?1-sm(.20f,.56f,self.age):0;
 return look==Drake&&!self.male()?Duck:look;
}
// What the owner of the body knows about its flight. Portraits, pets and
// birds of another player leave most of it alone.
// `open` is how far one with two shapes has its wings out, and `above` its
// height over the water or the ground.
struct Pose{float effort=1,bank=0,rise=0,flare=0,tuck=0;bool timed=false,perched=false;float open=0,above=0;};
Pose pose;
float rate(int t){const int look=lookOf(t);return look<0?1:kinds[look].build.hz;}
// A turn at this speed leans the body this far. Left is positive in a turn
// and lowers the left wing.
float banked(float speed,float turn){return -mx(-1.05f,mn(1.05f,speed*turn/9.8f));}
// Where a wing is in its beat. One that nobody steps keeps its own time.
float beatAt(int look,float phase){return look<0||pose.timed?phase:T*TAU*kinds[look].build.hz+phase;}
// A bird that beats its wings all the time holds an effort of one.
bool flying(int t){return pose.open>.3f&&twoShapes(lookOf(t));}
// Afloat the body lies lower than it stands. A bird that has just left the
// water, or is about to touch it, is still that low.
float sunk(int look,float k,bool water){return water?kinds[look].build.draft*k*(1-sm(0,.9f*k,pose.above)):0;}
struct Posed{Pose old=pose;Posed(Pose p){pose=p;}~Posed(){pose=old;}};

// Roll the frame into a turn, about the body and not about the feet.
void tilt(float open){
 if(foldBody||pose.bank*open==0)return;
 const float a=pose.bank*open;const V side=axisY,top=axisZ;
 axisY=side*cos1(a)+top*sin1(a);axisZ=top*cos1(a)-side*sin1(a);
 origin=origin+(top-axisZ)*.4f;
}
// A thin sheet with a colour on each side. Daylight glows through from above.
float glow;
void sheet(V a,V b,V c,V over,V top,V below){
 V n=norm(cross(b-a,c-a));
 if(dot(n,over)<0){V q=b;b=c;c=q;n=n*-1.f;}
 if(shadowPass||completeRig||dot(n,(eye-modelTile)-a)>=0){surface(a,b,c,top);return;}
 face(a,c,b,tint(below,sat(.34f+glow+.30f*mx(0,dot(n,sun))+.12f*mx(0,-dot(n,sun)))));
}
// A vane with a rounded tip. `half` lies across it, in the plane of the wing.
// `band` colours the outer part, and `bend` lifts the far end.
void plume(V a,V b,V half,V over,V top,V below,bool fine,U band=0,V bend={}){
 V m=mix(a,b,.70f)+bend*.45f,r=a-half*.45f,l=a+half*.45f,p=m-half,q=m+half;
 if(!fine){sheet(r,q,b,over,top,below);sheet(r,b,p,over,top,below);return;}
 b=b+bend;
 const V mark=band?rgb(band):top,shade=band?mix(mark,below,.4f):below;
 V e=mix(m,b,.77f),u=e-half*.62f,v=e+half*.62f;
 sheet(r,l,q,over,top,below);sheet(r,q,p,over,top,below);
 sheet(p,q,v,over,mark,shade);sheet(p,v,u,over,mark,shade);sheet(u,v,b,over,top,below);
}
// Turn the frame up by an angle about the bird's own left side.
struct Lean{
 V x=axisX,z=axisZ;
 void to(float a){axisX=x*cos1(a)+z*sin1(a);axisZ=z*cos1(a)-x*sin1(a);}
 ~Lean(){axisX=x;axisZ=z;}
};

// A bird of a few pixels: a body, a tail and two wings that beat.
void mark(int look,float open,float phase){
 const Kind &kind=kinds[look];const Build &q=kind.build;glow=q.glow;
 const float s=sm(0,1,open),lift=.12f+q.beat*pose.effort*sin1(phase)*s;
 const V back=kind.coat(4,.8f,false),belly=kind.coat(4,-.8f,false),wing=kind.cover(1,1,true);
 const V m=origin+axisZ*(q.leg+q.deep),a=m-axisX*(q.len+.7f*q.tail),b=m+axisX*(q.len+q.head+.5f*q.neck);
 const V l=m+axisY*(1.15f*q.wide),r=m-axisY*(1.15f*q.wide),high=m+axisZ*q.deep,low=m-axisZ*q.deep;
 surface(a,high,l,back);surface(l,high,b,back);surface(a,r,high,back);surface(r,b,high,back);
 surface(a,l,low,belly);surface(l,b,low,belly);surface(a,low,r,belly);surface(r,low,b,belly);
 for(int j=-1;j<=1;j+=2){
  const V tip=mix(m-axisX*(.9f*q.len),m+axisX*(-.10f*q.span)+axisY*(j*q.span*cos1(lift))+axisZ*(q.span*sin1(lift)),s);
  sheet(m+axisX*(.6f*q.len),tip,m-axisX*(q.chord-.4f*q.len),axisZ,wing,kind.below(Arm,wing));
 }
}

// `open` runs from folded against the flank (0) to fully spread (1). The
// origin of the frame is on the ground below the bird.
void draw(int look,int type,float d,float k,U id,float open,float phase){
 const Kind &kind=kinds[look];const Build &q=kind.build;
 const bool near=crowdLOD<1,fine=near&&d<20*bonds::detail();
 Supple smooth;glow=q.glow;
 anatomy::Expression mood(id,type);
 const float s=open*open*(3-2*open),flying=foldBody?0:s;
 const float power=mx(0,(pose.effort-q.hold)/(1-q.hold))*flying,swing=sin1(phase),lift=mx(0,cos1(phase))*power;
 // The body leans up to climb and stands on its tail to land. A hummingbird
 // hangs from its wings.
 const float flight=mx(-.5f,mn(.32f,pose.rise*.05f))+mn(.95f,1.35f-q.hover)*pose.flare+q.hover;
 const float peck=(1-flying)*feeding;
 const float lean=mix(foldBody?.05f:q.sits*(1-.75f*peck)-.10f*strideWeight,flight,s);
 const float bob=.012f*mood.breath*(1-flying)-.05f*q.span*swing*power;
 const float stands=q.leg+.42f*q.len*sin1(mx(0,q.sits))+.50f*q.deep;
 V up=norm(axisZ),centre=origin+axisZ*((foldBody?q.deep:stands)+bob);
 const V covert=rgb(q.covert),foot=rgb(q.foot),back=rgb(q.back),belly=rgb(q.belly);
 Lean frame;
 frame.to(lean);
 const V ahead=axisX,above=axisZ,side=axisY;
 auto at=[&](float a,float b,float c){return centre+ahead*a+side*b+above*c;};
 // Out of the body at this place along the flank, so a folded wing lies on it.
 auto flank=[&](float a,float c,float out,int j){
  const float r=1-sq(a/(q.len*1.25f))-sq(c/(q.deep*1.15f));
  return at(a,j*(q.wide*root(mx(.05f,r))+out),c);
 };
 V skull,face;
 {
  // Tail end, belly, breast, neck and head are one skin along one curve.
  constexpr float along[]={0,.05f,.17f,.34f,.52f,.70f,.86f,1},
   girth[]={.05f,.26f,.56f,.86f,1,.99f,.84f,.66f};
  anatomy::Skin skin(fine);
  V p=at(-q.len,0,.12f*q.deep);
  const float gaze=lean*(1-.12f*s)*.12f-peck*.9f;
  const float ribs=1+.025f*mood.breath*(1-flying);
  float last=0;
  auto coat=[&](int part){return [&,part](float z,bool){return kind.coat(part,z,fine);};};
  for(int i=0;i<8;i++){
   const float bend=sm(.75f,1,along[i])*.22f;
   frame.to(mix(lean,gaze,bend));
   p=p+axisX*((along[i]-last)*2*q.len);last=along[i];
   skin.section(p,q.wide*girth[i],q.deep*girth[i]*ribs,coat(i));
  }
  const float turn=foldBody?0:headTurn*(1-.6f*flying);
  // A long neck rises from the breast and stretches forward as the bird gets up.
  const bool lengthy=q.neck>.25f;const float up=lengthy?1.2f*(1-s):0;
  frame.to(mix(lean,gaze,.5f)+up);
  if(lengthy)for(int i=0;i<2;i++){
   const float u=i?.62f:.30f;
   const float g=mix(q.wide*.40f,q.head*.72f,root(u));
   skin.section(p+axisX*(q.neck*u)+axisY*(turn*.25f*u),g,g*1.04f,coat(7+i));
  }
  p=p+axisX*q.neck+axisY*(turn*.25f);
  skin.section(p,lengthy?q.head*.72f:mx(q.wide*.46f,q.head*.80f),lengthy?q.head*.75f:mx(q.deep*.48f,q.head*.82f),coat(lengthy?9:8));
  // An upright bird carries its head over its breast, not out in front.
  const float rears=sm(.15f,.95f,lean);
  frame.to(gaze);p=p-axisX*(.62f*q.head*rears)+axisZ*(.42f*q.head*rears);
  constexpr float reach[]={.42f,.40f,.40f,.32f,.20f},round[]={.97f,1.02f,.90f,.62f,0};
  for(int i=0;i<5;i++){
   p=p+axisX*(q.head*reach[i])+axisY*(turn*.18f);
   skin.section(p,q.head*round[i],q.head*round[i]*(i==2?1.02f:1),coat(9+i));
   if(i==1)skull=p;
  }
  face=p;
  bonds::band(skull-axisX*(q.head*1.05f),skull-axisX*(q.head*.7f),q.head*1.02f*k,k,.5f);
 }
 // The head frame is still set. Bill, eyes and marks belong to it.
 {
  anatomy::Skin skin(fine);
  const V fx=axisX,fz=axisZ;const int n=q.bill>.4f?7:5;
  V p=face-axisX*(q.head*.34f)-axisZ*(q.head*.12f);
  if(!crowdLOD||q.high>.03f||q.bill>.4f)for(int i=0;i<=n;i++){
   const float u=float(i)/n,a=-q.droop*u*(.4f+.6f*u);
   axisX=fx*cos1(a)+fz*sin1(a);axisZ=fz*cos1(a)-fx*sin1(a);
   const float taper=q.spike?1-u:root(mx(0,1-u*u*u));
   if(i)p=p+axisX*((q.bill+q.head*.34f)/n);
   skin.section(p,q.high*q.flat*taper,q.high*taper,[&](float z,bool){return kind.bill(u,z);});
  }
  axisX=fx;axisZ=fz;
  if(crowdLOD<2)kind.face({skull,q.head,k,near,fine,mood.blink});
 }
 frame.to(lean);
 // Tail. It spreads to brake, to turn and to hang on a slow glide.
 {
  const int n=crowdLOD>1?3:near?7:5;
  const float wide=q.fan*mix(.22f,.55f+.45f*pose.flare+.30f*(1-power),flying);
  V root=at(-.86f*q.len,0,.16f*q.deep);
  // On the ground a long tail is carried clear of it. On a branch it hangs.
  const float drop=mx(0,dot(root-origin,frame.z)-.04f)/(q.tail+.14f*q.len);
  const float carried=pose.perched||foldBody?0:mx(0,sin1(lean)-drop)/cos1(lean);
  const float dip=(1-flying)*mx(.04f,carried)-.45f*pose.flare;
  const V bend=above*(q.sway*q.tail*power*sin1(phase-2.1f));
  for(int i=0;i<n;i++){
   const float u=n>1?2.f*i/(n-1)-1:0,a=u*wide;
   const float len=(q.tail+.14f*q.len)*(1+q.step*(q.strap>0?ab(u):u*u));
   V dir=ahead*(-cos1(a))+side*sin1(a)+above*(dip-.04f*ab(u));
   const V c=kind.tail(i);
   V a0=root+side*(u*.35f*q.wide);
   plume(a0,a0+dir*len,(side*cos1(a)+ahead*sin1(a))*((q.strap>0?q.strap:.62f*q.wide/n+len*wide*.55f/n)+.012f),above,c,kind.below(Tail,c),fine,0,bend);
  }
 }
 // Wings.
 const int inner=crowdLOD>1?2:near?fine?7:5:3,outer=crowdLOD>1?2:near?fine?9:6:4;
 const float fold=mn(1,.62f*lift+.75f*pose.tuck),sweepBeat=q.beat*power;
 const float raise=.10f+q.soar*(1-power)+.05f*q.slot+.25f*pose.flare;
 for(int j=-1;j<=1;j+=2){
  const float stroke=raise+sweepBeat*swing,late=raise*1.15f+sweepBeat*1.12f*sin1(phase-.62f)-.35f*lift;
  auto reach=[&](float sweep,float rise){return ahead*sin1(sweep)+side*(j*cos1(sweep)*cos1(rise))+above*(cos1(sweep)*sin1(rise));};
  const float arm=.43f*q.span,hand=.57f*q.span*(1-.10f*fold);
  V joint=at(.50f*q.len,j*.62f*q.wide,.45f*q.deep);
  V wrist=joint+reach(.24f+.10f*fold,stroke)*(arm*(1-.24f*fold));
  V point=reach(-.10f-.95f*fold-.22f*q.point,late),tip=wrist+point*hand;
  const float twist=.42f*power*cos1(phase);
  V aft=ahead*(-cos1(twist))-above*sin1(twist);
  V over=norm(cross(aft,wrist-joint))*float(-j);if(dot(over,above)<0)over=over*-1.f;
  V outerOver=norm(cross(aft,point))*float(-j);if(dot(outerOver,above)<0)outerOver=outerOver*-1.f;
  // The same points on a folded wing: wrist at the breast, quills along the
  // flank toward the tail, inner feathers over the back.
  const float a=q.len,z=q.deep,gap=.018f+.05f*q.wide;
  V tuckRoot=flank(.50f*a,.45f*z,gap*.4f,j),tuckWrist=flank(.66f*a,-.02f*z,gap,j),tuckTip=at(-1.02f*a-.25f*q.tail,j*.40f*q.wide,.12f*z);
  V R=mix(tuckRoot,joint,s),W=mix(tuckWrist,wrist,s),E=mix(tuckTip,tip,s);
  V O=mix(side*float(j),over,s),P=mix(side*float(j),outerOver,s);
  // A soft shell carries the closed wing and slips away as it opens.
  const float shell=1-sm(.02f,.45f,open);
  if(shell>.02f){
   oval(at(-.10f*a,j*.80f*q.wide,.10f*z),{.86f*a,.30f*q.wide*shell,.60f*z*(.6f+.4f*shell)},covert,fine?9:7);
  }
  const float load=1-.6f*lift;
  // Flight feathers of the arm, from the body outward.
  for(int i=0;i<inner;i++){
   const float u=(i+.5f)/inner;
   V lead=mix(joint,wrist,u),a1=lead+aft*(q.chord*.28f),b1=lead+aft*(q.chord*(1.02f-.10f*u))+side*(j*.03f*q.span*u);
   V a0=flank(mix(.05f,.40f,u)*a,mix(.62f,.34f,u)*z,gap,j),b0=flank(mix(-.62f,-.88f,u)*a,mix(.52f,.20f,u)*z,gap*1.4f,j);
   V from=mix(a0,a1,s),to=mix(b0,b1,s);
   V half=norm(cross(O,to-from))*mix(.16f*z,.84f*arm/inner,s);
   V c=kind.feather(i,u,false);
   plume(from,to,half,O,c,kind.below(Arm,c),fine,q.bar);
  }
  // Fingers of the hand fan from the wrist to the leading edge.
  for(int i=0;i<outer;i++){
   const float u=(i+.5f)/outer,w=.10f+.90f*root(u)*(.55f+.45f*u);
   V dir=norm(aft*(1-w)+point*w);
   const float full=mix(mn(1,.55f+1.05f*u)*(1-.16f*sm(.78f,1,u)*(1-q.slot)),u,q.point);
   const float len=mix(q.chord*.80f,hand*.64f,full);
   V a1=wrist+point*(hand*.40f*u)+aft*(q.chord*.20f*(1-u));
   V b1=a1+dir*len+outerOver*(q.slot*.17f*hand*u*u*load);
   V a0=flank(mix(.40f,.20f,u)*a,mix(.20f,-.18f,u)*z,gap*1.2f,j);
   V b0=mix(at(-.86f*a,j*.52f*q.wide,.22f*z),tuckTip,u)-above*(.05f*z*u);
   V from=mix(a0,a1,s),to=mix(b0,b1,s);
   const float broad=mix(.58f,.36f,q.slot*u)*mix(1.15f,.85f,u)*q.chord*(near?fine?.27f:.38f:.60f)*(crowdLOD>1?1.5f:1);
   V half=norm(cross(P,to-from))*mix(.13f*z,broad,s);
   V c=kind.feather(i,u,true);
   plume(from,to,half,P,c,kind.below(Fingers,c),fine,q.bar);
  }
  if(open<.08f)continue;
  // Coverts: a cambered cloth from the leading edge over the quill roots.
  const int n=crowdLOD>1?2:near?6:4;
  V prior[3]={};
  for(int i=0;i<=n;i++){
   const float v=float(i)/n,elbow=.5f;
   const bool out=v>elbow;const float u=out?(v-elbow)/(1-elbow):v/elbow;
   V lead=out?mix(W,mix(W,E,.62f),u):mix(R,W,u),top=out?P:O;
   const float wide=q.chord*(out?mix(.44f,.10f,u):mix(.50f,.44f,u))*mix(.45f,1,s);
   V b=mix(norm(ahead*-1.f),aft,s);
   V row[3]={lead,lead+b*(wide*.34f)+top*(.085f*q.chord*(1-.6f*v)),lead+b*wide+top*(.022f*q.chord)};
   if(i)for(int c=0;c<2;c++){
    const V tint=kind.cover(c,i,out),below=kind.below(Coverts,tint);
    sheet(prior[c],row[c],row[c+1],top,tint,below);sheet(prior[c],row[c+1],prior[c+1],top,tint,below);
   }
   for(int c=0;c<3;c++)prior[c]=row[c];
  }
  if(near)rod(R,W,.030f*q.span*k,.020f*q.span*k,mix(covert,back,.5f),5);
  if(near)rod(W,mix(W,E,.45f),.020f*q.span*k,.007f*q.span*k,covert,5);
 }
 if(kind.extra)kind.extra({centre,k,s,phase,near,fine,q});
 // Legs: planted, tucked under the tail in flight, reaching out to land.
 if(crowdLOD<2)for(int j=-1;j<=1;j+=2){
  V hip=at(-.12f*q.len,j*.46f*q.wide,-.62f*q.deep);
  auto step=footfall(phase,1,j,strideWeight,.21f);
  const float spread=mix(.40f,.62f,strideWeight)*q.wide;
  V stand=origin+frame.x*(.10f*q.len+(1-flying)*.30f*step.reach)+axisY*(j*spread)+frame.z*(.022f+.40f*step.lift);
  V trail=at(-.80f*q.len-q.trail,j*.30f*q.wide,(q.tucks-.62f)*q.deep),land=hip+frame.x*(q.leg*.55f)-frame.z*(q.leg*.95f);
  V toe=foldBody?at(-.45f*q.len,j*.5f*q.wide,-.9f*q.deep):mix(stand,mix(trail,land,pose.flare),s);
  V knee=mix(hip,toe,.45f)-ahead*(.10f*q.len*(1-.5f*s));
  const float r=q.shank;
  const float thigh=1-mn(1,1.6f*q.tucks)*s;
  if(near)oval(mix(hip,knee,.15f)+above*(.4f*(1-thigh)*q.deep),V{.16f*q.len,.27f*q.wide,.40f*q.deep}*thigh,q.trousers&&!q.web?mix(back,belly,.5f):belly,7);
  rod(mix(hip,knee,q.trail>0?0:.5f),knee,(q.trousers?.060f:.040f)*k,r*1.1f*k,q.trousers?mix(back,belly,.5f):foot,5);
  rod(knee,toe,r*k,r*k*.8f,foot,5);
  if(!near)continue;
  const float claw=mix(1,q.paddle,s*(1-pose.flare)),reach=q.claw*claw;
  V fx=mix(frame.x,ahead*-.9f,s*(1-pose.flare)),down=frame.z*(.018f+.05f*s);
  for(int i=-1;i<=2;i++){
   V way=i==2?fx*-.65f:fx*(1-.12f*i*i)+axisY*(.42f*i);
   V end=toe+way*reach-down*.6f;
   rod(toe,end,.018f*k*(r/.022f),.010f*k,foot,4);
   if(fine&&q.trousers)rod(end,end+way*.035f-frame.z*.022f,.010f*k,0,anatomy::ink,4);
   if(q.web&&i>-1&&i<2)surface(toe,end,toe+(fx*(1-.12f*(i-1)*(i-1))+axisY*(.42f*(i-1)))*reach-down*.6f,foot);
  }
 }
}
// One with two shapes, in the air. The frame is on the ground below it.
void soars(int t,float x,float y,float d,float k,U id,float phase){
 const int look=dress(lookOf(t),id,t,k);
 origin.z-=sunk(look,k,waterDepth(x,y)>.24f*k);
 tilt(pose.open);
 draw(look,t,d,k,id,pose.open,phase);
}
}
// The kinds that live on the ground or on the water have a shape of their own.
namespace avian {
struct Stand{
 int type;bool male,swimming,near,fine;
 float k,d,phase,rest,wings; // Size, distance, stride, lying down 0 to 1, wings open 0 to 1.
 U id;
};
}
#include "birds/flamingo.h"
#include "birds/mallard.h"
#include "birds/swan.h"
#include "birds/penguin.h"
#include "birds/peacock.h"
namespace avian {
bool stands(const Stand &s){
 Supple smooth;glow=0;
 switch(s.type){
  case 17:return flamingo::draw(s);
  case 123:return penguin::draw(s);
  case 124:return mallard::draw(s);
  case 125:return swan::draw(s);
  case 132:return peacock::draw(s);
 }
 return false;
}
}
