// Only independently existing rangers and sentinels use this pass.
namespace outposts {
float objects[64][8],pose[64][3],phase[64];
API(trailPhases) float* trailPhases(){return phase;}
API(trailGestures) float* trailGestures(){return pose[0];}
API(trailObjects) float* trailBuffer(){return objects[0];}
int speaking=-1;
API(targetRanger) void targetRanger(int i){speaking=i;}
namespace people=grove::people;
using people::Look;
// Mira keeps the springs, Rowan the wildlife and Ivo the summits. Sentinels
// guard the crowns and never smile.
constexpr Look folk[]={
 {0xb98263,0x2a1c1a,0x4b2f26,0x8a5a2c,0xb32f35,0x2c3248,0x3a4260,0x2c3350,0x2e2230,0xffb937,people::Cropped,people::Helmet,1,1},
 {0x9a5f41,0x2b1a18,0x6b3a24,0x6b3f1f,0xff7d22,0xffe6b8,0x12a39c,0x34507e,0x6b3d26,0x1f8f9a,people::Braids,people::Brim,0,0},
 {0xf0bd98,0xa9481f,0xe07b35,0x4f8f55,0x1f9a58,0xffc94f,0xfff1d6,0x6a4b34,0x55301f,0xffb52e,people::Curls,people::Knit,2,1},
 {0xe2a681,0xc9ccd4,0xffffff,0x4d86b8,0x6a4fd0,0xffd0b4,0xf6f0e6,0x2f4478,0x4a2f3a,0xff8d5c,people::Swept,people::Goggles,3,.55f}
};
// Everyone else comes from public/characters.js as one row of numbers: ten
// colours, hair, hat, beard, build, then proportions and gear. wears[slot] is
// that row plus one, and zero keeps the look that belongs to the kind.
constexpr int Wardrobe=128,Row=32;
float wardrobe[Wardrobe][Row];int wears[64];
API(castLooks) float* castLooks(){return wardrobe[0];}
API(castWears) int* castWears(){return wears;}
enum Gear {Spear,Satchel,Binoculars,Rope,None};
struct Outfit {Look look;people::Shape shape;float height,head,wide,tall,legs,hem,open,smile;int gear;bool troll;};
Outfit outfit(const float *q){
 auto col=[&](int i){return U(mx(0,mn(16777215,q[i])));};
 auto in=[&](int i,float a,float b){return q[i]>=a?mn(b,q[i]):a;};
 return {{col(0),col(1),col(2),col(3),col(4),col(5),col(6),col(7),col(8),col(9),int(in(10,0,people::Jagged)),int(in(11,0,people::Hood)),int(in(12,0,3)),in(13,0,1)},
  {in(18,.6f,2.2f),in(19,.6f,1.6f),in(21,0,1),in(22,.02f,.8f)},in(14,.35f,1.8f),in(15,.6f,2.4f),in(16,.7f,1.5f),in(17,.7f,1.5f),in(20,.45f,1.3f),-in(22,.02f,.8f),in(23,0,.6f),in(25,-1,1),int(in(24,0,None)),q[26]>.5f};
}
}
namespace people=grove::people;
#include "trolls.h"
namespace outposts {trolls::Look masks[12];}
namespace grove {namespace people {
void mask(const Frame &h,V gaze,float pace,int detail){
 trolls::fine=detail>1?2:1;
 Frame g=h;const float s=.62f/1.13f;
 g.s*=s;g.p=h.at(0,-.01f,.015f);
 trolls::Mood m={gaze,sm(.985f,.998f,cos1(T*1.17f+chosen)),.10f+.04f*sin1(T*1.7f),0,0,.6f*sin1(T*2.1f)+1.2f*pace};
 trolls::head(outposts::masks[guise-guises],g,m);
}
}}
namespace outposts {
// Dress a player as somebody. Row is one plus a wardrobe row, or minus the
// kind of a person who wears an original village outfit, or zero for nobody.
API(wearLook) void wearLook(int slot,int row){
 if(slot<0||slot>11)return;
 people::Guise g={};
 trolls::Look t={};
 if(row>0&&row<=Wardrobe){
  const Outfit o=outfit(wardrobe[row-1]);const Look &l=o.look;
  // The rig's arms stay where they are, so very wide or narrow shoulders and
  // coats are held close to them.
  g={true,o.troll,l,o.shape,o.head,o.wide,o.tall,-mn(.3f,-o.hem),o.open,o.smile};
  g.shape.shoulders=mx(.9f,mn(1.15f,g.shape.shoulders));
  t={l.skin,l.hair,l.streak,l.iris,l.coat,l.lining,l.shirt,l.trousers,l.boots,l.trim,1,1};
 }else if(row<=-3&&row>=-6){
  g={true,trolls::village!=0,folk[-row-3],{},1.06f,1,1,-.13f,.3f,row==-3?-.25f:.6f};
  t=trolls::folk[-row-3];
 }
 if(g.mask){
  g.look={t.skin,t.hair,t.paint,t.iris,t.tunic,t.scarf,t.hem,t.tunic,0x4a2436,0xf5ae40,people::Bald,people::Bare,0,.8f};
  masks[slot]=t;
 }
 people::guises[slot]=g;
}
// In a crowd the full figure starts closer, so a busy street costs about as
// much as a small group. Ten people or fewer change nothing.
float crowding=1;
void resident(int i,int kind,const Outfit *own,float x,float y,float z,float heading,float grow,float d,bool fallen,float stride,V viewer){
 const int gear=own?own->gear:kind-3;
 const bool guard=gear==Spear;const Look &l=own?own->look:folk[kind-3];
 const float legs=own?own->legs:1,big=own?own->head:1,tall=own?own->height:1;
 const int detail=d<people::closeUp()*1.15f?2:d<48*detailScale*crowding?1:0;
 NearSide visible;
 figure::plain=d>11;
 if(own?own->troll:trolls::village){
  const trolls::Look mine={l.skin,l.hair,l.streak,l.iris,l.coat,l.lining,l.shirt,l.trousers,l.boots,l.trim,1,.92f+.22f*l.build};
  trolls::draw(own?mine:trolls::folk[kind-3],i,own?mn(gear,3)+3:kind,pose[i],phase[i],x,y,z,grow,d,fallen,stride,viewer,fallen?0:catchStep(0xf4010000u+i,x,y,z,grow,d),detail);
  figure::plain=false;return;
 }
 if(own)kind=4+i*5%23; // From here on only a personal rhythm.
 people::Bold larger;people::Shaped mine(own?own->shape:people::Shape{});
 float t=fallen?0:T,gait=fallen?0:stride,cycle=phase[i],still=1-gait;
 float lift=fallen?0:pose[i][0],signal=fallen?0:pose[i][1],duck=fallen?0:pose[i][2];
 float pace=sin1(cycle)*gait,step=cos1(cycle)*gait;
 float breath=fallen?0:sin1(t*1.9f+kind);
 float brace=fallen?0:catchStep(0xf4010000u+i,x,y,z,grow,d);
 // Weight drifts from one leg to the other. The hips lead and the chest answers.
 float lean=still*(1-duck)*sm(-.5f,.5f,sin1(t*.37f+kind*1.9f))-.5f*still;if(fallen)lean=0;
 float bob=.028f*pace*pace-.022f*gait-duck*.27f-.012f*brace;
 V r=axisY*-1,f=axisX,u=axisZ;
 V hip=pos(-.01f-.05f*duck,.046f*lean+.022f*step,.925f*legs+bob);
 V spine=norm(u+f*(.075f*gait+.30f*duck-.05f*signal)-r*(-.055f*lean));
 float turn=-.19f*pace+.12f*lean;
 V chestR=norm(r*cos1(turn)+f*sin1(turn)),pelvisR=norm(r*cos1(turn*.7f)-f*sin1(turn*.7f));
 V chestF=norm(cross(spine,chestR));
 people::Frame body={hip,norm(cross(chestF,spine)),chestF,spine,1};
 body.r=body.r*root(dot(axisX,axisX));body.f=body.f*root(dot(axisX,axisX));body.u=body.u*root(dot(axisX,axisX));
 if(!fallen)contact(x,y,.36f,.26f,d,z,rgb(0x464635),true);
 for(int j=-1;j<=1;j+=2){ // +1 is the person's left
  float swing=mx(0,j*step),fore=.30f/tall*mn(1,legs*1.1f)*j*pace;
  V boot=pos(fore+(j>0?.02f:-.015f)*still,j*(.108f+.030f*still),.092f+swing*swing*.15f);
  if(d<32&&!fallen)boot.z=legSupport(boot.x,boot.y,z,.19f)+.092f*grow+swing*swing*.15f*grow;
  float roll=grove::bootRoll(.34f*j*pace-.01f,fallen?0:sat(gait*1.4f));
  V ahead=norm(f-r*(.22f*j*still)),toe=ahead*cos1(roll)+norm(u)*sin1(roll);
  if(roll<0)boot=boot+u*(-.13f*sin1(roll));
  V top=hip-pelvisR*(.088f*j)*grow+u*(-.035f);
  V knee=people::bent(top,boot,.432f*legs*grow,ahead-r*(.10f*j));
  people::leg(l,top,knee,boot,toe,norm(r),detail);
 }
 float smile=own?own->smile*(.7f+.3f*sm(9,4,d)*still)+.3f*signal:guard?-.25f:.45f+.55f*mx(signal,sm(9,4,d)*still);
 V crown=body.at(0,.014f+.03f*gait,.768f+.205f*(big*(own?own->tall:1)-1)+.004f*breath);
 // Look at whoever is close by. Otherwise glance around the green.
 float near=fallen?0:sm(guard?22.f:14.f,guard?16.f:9.f,d);
 float glance=still*(.5f*sin1(.41f*t+kind)*sm(.1f,.8f,sin1(t*.23f+kind*2)));
 V idle=norm(chestF*cos1(glance)+chestR*sin1(glance)),gaze=people::regard(crown,viewer,norm(f),norm(r),norm(u),1);
 V see=norm(mix(idle,gaze,near)),turned=norm(mix(norm(f),see,.80f));
 people::Frame head;head.p=crown;head.s=1.35f*grow*big;
 head.u=norm(spine-turned*dot(spine,turned)+norm(chestR)*(.075f*sin1(t*.31f+kind)*still+.14f*signal));
 head.f=norm(turned-head.u*dot(turned,head.u));head.r=norm(cross(head.f,head.u));
 if(own){head.r=head.r*own->wide;head.u=head.u*own->tall;}
 float shut=fallen?1:sm(.988f,.998f,cos1(t*(1.13f+.071f*kind)+kind*2.17f));
 people::clothes(l,body,head.at(0,-.022f,-.080f),own?own->hem:guard?-.10f:gear==Satchel?-.17f:-.13f,own?own->open:guard?.02f:gear==Rope?.14f:.34f,pace,detail);
 people::head(l,head,see,mx(shut,duck*.3f),smile,.5f*pace+.12f*sin1(t*1.3f+kind),detail);
 for(int j=-1;j<=1;j+=2){
  V side=body.r*float(-j);
  V shoulder=body.at(-j*(.202f+.034f*l.build)*people::shape.shoulders,-.008f-j*.020f*pace,.432f+.006f*breath+.03f*mx(lift,j>0?signal:0));
  // Arms hang with a soft elbow and swing against the legs.
  V hand=body.at(-j*((.318f+.024f*l.build)*people::shape.shoulders+.085f*people::shape.belly),.055f+.012f*breath-j*.31f*pace,-.075f+.07f*pace*pace+.04f*gait);
  V pole=body.f*-1+side*.45f,palm=side*-1+body.f*.15f,handle={};float curl=.42f,radius=.02f;
  if(!guard&&still>0&&!fallen){
   V rest=hand;
   if(gear==Satchel&&j<0){rest=body.at(.232f,.050f,.060f);pole=side*1.2f-body.f*.5f;curl=mix(.42f,.75f,still);}
   if(gear==Binoculars&&j<0){rest=body.at(.112f,.236f,.185f+.004f*breath);curl=.9f;palm=body.f*-1;pole=side*.9f-body.u*.8f;}
   if(gear==Binoculars&&j>0){rest=body.at(-.108f,.238f,.178f+.004f*breath);curl=.9f;palm=body.f*-1;pole=side*.9f-body.u*.8f;}
   hand=mix(hand,rest,still*(1-duck));
  }
  if(gear==Rope&&j<0&&!fallen){ // walking pole, planted at rest and swung in step
   V tip=pos(.27f+.12f*pace,-.38f,.02f);
   hand=mix(pos(.30f+.05f*pace,-.36f,1.02f-.925f*(1-legs)+bob),hand,.15f);
   handle=norm(hand-tip);radius=.014f;
   rod(tip,hand+handle*(.10f*grow),.010f*grow,.013f*grow,rgb(0xc8d0da),detail>1?8:5);
   rod(hand-handle*(.055f*grow),hand+handle*(.085f*grow),.017f*grow,.019f*grow,rgb(0x2a2630),detail>1?9:5);
   if(detail)rod(tip+handle*(.07f*grow),tip+handle*(.078f*grow),.042f*grow,.030f*grow,rgb(l.trim),9);
  }
  if(guard&&j<0){
   hand=mix(hand,body.at(.27f,.20f+.04f*pace,.03f),fallen?0:.8f);handle=norm(body.f*.72f+body.u*.52f+body.r*.1f);radius=.017f;
  }
  hand=hand+side*(brace*.15f)+u*(brace*.16f);
  float raise=mx(lift,j>0?signal:0);
  if(raise>.001f){
   V high=body.at(-j*(.44f+.085f*signal*sin1(t*7.4f)),.12f,.735f+.02f*cos1(t*14.8f));
   hand=mix(hand,high,raise);pole=mix(pole,side*1.1f-body.u*.7f,raise);palm=mix(palm,body.f,raise);curl=mix(curl,.04f,raise);if(raise>.3f)handle={};
  }
  V elbow=people::bent(shoulder,hand,.292f*grow,pole);
  // A raised palm keeps its fingers up while the forearm rocks.
  people::arm(l,shoulder,elbow,hand,norm(side),j,palm,curl,handle,radius*grow,detail,guard);
  if(guard&&j<0){
   V p=hand+handle*(.075f*grow);
   rod(p-norm(chestR)*(.095f*grow),p+norm(chestR)*(.095f*grow),.016f*grow,.016f*grow,rgb(l.trim),7);
   rod(hand-handle*(.12f*grow),hand-handle*(.085f*grow),.026f*grow,.020f*grow,rgb(l.trim),8);
   rod(p,p+handle*(.62f*grow),.030f*grow,.022f*grow,rgb(0xcfd8e2),4);rod(p+handle*(.62f*grow),p+handle*(.76f*grow),.022f*grow,.001f,rgb(0xe6edf4),4);
  }
 }
 if(!detail){figure::plain=false;return;}
 V x0=axisX,y0=axisY,z0=axisZ;axisX=body.f;axisY=body.r;axisZ=body.u;
 const V hide=rgb(l.boots),brass=rgb(l.trim),ink=rgb(0x2a2630);
 // Straps and gear lie on the deeper chest.
 auto chest=[](float a,float b,float c){return V{a*(ab(a)<.19f?1.10f:1),b*(c>.17f?1.12f:1.04f)+(b>0?.006f:0),c};};
 auto at=[&](float a,float b,float c){const V p=chest(a,b,c);return body.at(p.x,p.y,p.z);};
 auto strap=[&](V a,V b,V c,float w,V col){V p[5]={a,mix(mix(a,b,.5f),b,.3f),b,mix(b,mix(b,c,.5f),.7f),c};float s[]={w,w,w,w,w};people::strand(p,s,5,col,col,6);};
 if(guard){
  for(int k=-1;k<=1;k+=2){
   oval(at(.258f*k,-.006f,.462f),{.082f,.088f,.062f},ink,11);
   oval(at(.266f*k,-.006f,.480f),{.066f,.072f,.054f},brass,10);
  }
  people::sheet(body,people::passing,12,5,chest(0,.10f,.2f),[&](int a,int b,V &c,float){
   float s=a/6.f-1,v=b/5.f;c=rgb(0x7a2228)*(1-.10f*v+.07f*sin1(a*2.1f));
   return chest(s*(.20f+.10f*v),-.135f-.07f*v-.03f*sq(s)*(1-2*v)-.05f*gait*v+.012f*v*sin1(a*2.1f+t*2),.50f-.98f*v);
  },false);
 }else if(gear==Satchel){ // Water bottle, satchel and its strap
  strap(at(.15f,.120f,.470f),at(-.02f,.180f,.235f),at(-.185f,.070f,.015f),.0135f,hide);
  strap(at(.15f,.02f,.480f),at(.02f,-.150f,.27f),at(-.190f,-.050f,.020f),.0135f,hide);
  oval(at(-.236f,.010f,-.050f),{.092f,.046f,.080f},hide,11);
  oval(at(-.250f,.012f,-.022f),{.095f,.043f,.056f},hide*1.22f,11);
  oval(at(-.294f,.014f,-.052f),{.014f,.008f,.014f},rgb(0xe3b04b),7);
  V p=at(.196f,-.085f,-.06f);
  rod(p-body.u*.075f,p+body.u*.070f,.036f*grow,.036f*grow,rgb(0x2aa7b5),11);rod(p+body.u*.070f,p+body.u*.090f,.036f*grow,.018f*grow,rgb(0x2aa7b5),11);rod(p+body.u*.090f,p+body.u*.115f,.019f*grow,.017f*grow,ink,9);
 }else if(gear==Binoculars){ // Binoculars held ready and a field scarf
  for(int k=-1;k<=1;k+=2){
   V p=at(.042f*k,.225f,.205f+.004f*breath);
   rod(p-body.u*.052f,p+body.u*.010f,.031f*grow,.026f*grow,ink,11);rod(p+body.u*.010f,p+body.u*.050f,.020f*grow,.022f*grow,ink,10);
   rod(p-body.u*.056f,p-body.u*.050f,.033f*grow,.033f*grow,brass,11);
   strap(p+body.u*.03f,at(.085f*k,.165f,.38f),at(.088f*k,.02f,.545f),.0060f,hide);
  }
  oval(at(0,.226f,.200f+.004f*breath),{.018f,.030f,.020f},ink,8);
 }else if(gear==Rope){ // Coiled rope over a small summit pack
  for(int k=-1;k<=1;k+=2){strap(at(.125f*k,-.10f,.480f),at(.128f*k,.085f,.480f),at(.132f*k,.150f,.350f),.0165f,ink);strap(at(.132f*k,.150f,.350f),at(.160f*k,.120f,.200f),at(.170f*k,-.08f,.130f),.0165f,ink);};
  oval(at(0,-.205f,.270f),{.088f,.142f,.190f},rgb(0xd9603f),12);
  oval(at(0,-.262f,.190f),{.060f,.105f,.085f},rgb(0xb84c35),10);
  oval(at(0,-.190f,.450f),{.072f,.150f,.052f},rgb(0x33405c),11);
  V last={};
  for(int k=0;k<=30;k++){float g=TAU*k/10.f;V p=at(.115f*sin1(g),-.292f-.006f*(k/10),.300f+.090f*cos1(g)+.012f*(k/10));if(k)rod(last,p,.0125f*grow,.0125f*grow,rgb(k%2?0xf2c14e:0xe9e2cf),6);last=p;}
 }
 axisX=x0;axisY=y0;axisZ=z0;figure::plain=false;
}
void render(){
 int crowd=0;
 for(int i=0;i<int(params[247])&&i<64;i++)crowd+=sq(X-objects[i][1])+sq(Y-objects[i][2])<sq(48);
 crowding=crowd>10?10.f/crowd:1;
 for(int i=0;i<int(params[247])&&i<64;i++){
  auto q=objects[i];int kind=q[0];
  float x=q[1],y=q[2],z=q[3],d=root(sq(X-x)+sq(Y-y)),a=q[4];
  if(count>vertexLimit-36000||!visible({x,y,z+2},7))continue;
  const int worn=wears[i];Outfit own;if(worn>0&&worn<=Wardrobe)own=outfit(wardrobe[worn-1]);
  float grow=sm(310,219,d)*sm(320,190,h);
  if(grow<.01f)continue;
  if(worn>0&&worn<=Wardrobe)grow*=own.height;
  LocalRig tile;const V gazeAt=eye-modelTile;modelTail={q[6],q[7],0};
  int start=count;bool fallen=q[5]<0;
  // How fast the limbs go: at rest, in the stride, or waving.
  const float stir=mx(fallen?.05f:.25f,mx(4.9f*mx(0,q[5]),fallen?0:2*mx(pose[i][0],mx(pose[i][1],pose[i][2]))));
  const U key=care::people[i];const bool plain=key&&i!=speaking&&!care::reacting(key);
  // A person who has fallen, speaks or wears a cut is fitted to triangles.
  // Parts for the graphics card are cheap to pose, so those never wait.
  bodyChip::Open parts(kind>=3&&!fallen&&i!=speaking&&!care::marked(key),false);
  notice::Skin skin(key^0x6d1f0000u,U(kind)*512+U(worn)+4096u*care::cursor,toCam({x,y,z})+projectRay(geographic(modelTail)),a,
   plain&&bodyChip::wearing<-1?notice::wait(stir,notice::distance(x,y,z+1)):0);
  if(skin.held)skin.place();
  else{
   if(fallen)rollBody=-q[5];
   space({x,y,z},a,grow,d);
   rollBody=0;
   if(kind>=3)resident(i,kind,worn>0&&worn<=Wardrobe?&own:nullptr,x,y,z,a,grow,d,fallen,q[5],gazeAt);
   if(kind>=3)care::marks(start,care::people[i],true,toCam({x,y,z}),
     projectRay({cos1(a),sin1(a),0}),projectRay({-sin1(a),cos1(a),0}),projectRay({0,0,1}),grow);
   if(fallen)settleRig(start,x,y,1,z);
   if(i==speaking&&!fallen)bonds::tint(start);
  }
  modelTail={};
 }
}
}
