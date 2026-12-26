// Only independently existing rangers and sentinels use this pass.
namespace outposts {
float objects[64][8],pose[64][3],phase[64];
API(trailPhases) float* trailPhases(){return phase;}
API(trailGestures) float* trailGestures(){return pose[0];}
API(trailObjects) float* trailBuffer(){return objects[0];}
int speaking=-1;
API(targetRanger) void targetRanger(int i){speaking=i;}
namespace people=grove::people;namespace person=grove::person;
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
struct Outfit {
 Look look;people::Shape shape;float height,head,wide,tall,legs,hem,open,smile;int gear;bool troll;int face;float woman;
 person::Wear wear()const{return person::dress(look,shape,open,-hem,gear,face<0&&height<.74f&&!look.beard?11:face,woman);} // Small people are children.
};
// The four people of the first village, by kind.
person::Wear villager(int who){
 constexpr int faces[]={6,3,0,8};constexpr float open[]={.02f,.34f,.34f,.14f},hem[]={.10f,.17f,.13f,.13f};
 return person::dress(folk[who],{},open[who],hem[who],who,faces[who],who==1);
}
Outfit outfit(const float *q){
 auto col=[&](int i){return U(mx(0,mn(16777215,q[i])));};
 auto in=[&](int i,float a,float b){return q[i]>=a?mn(b,q[i]):a;};
 return {{col(0),col(1),col(2),col(3),col(4),col(5),col(6),col(7),col(8),col(9),int(in(10,0,people::Jagged)),int(in(11,0,people::Dome)),int(in(12,0,3)),in(13,0,1)},
  {in(18,.6f,2.2f),in(19,.6f,1.6f),in(21,0,1),in(22,.02f,.8f)},in(14,.35f,1.8f),in(15,.6f,2.4f),in(16,.7f,1.5f),in(17,.7f,1.5f),in(20,.45f,1.3f),-in(22,.02f,.8f),in(23,0,.6f),in(25,-1,1),int(in(24,0,person::Air)),q[26]>.5f,int(in(27,0,person::DollFace+1))-1,in(28,0,2)-1};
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
  person::guests[slot]=o.wear();
  t={l.skin,l.hair,l.streak,l.iris,l.coat,l.lining,l.shirt,l.trousers,l.boots,l.trim,1,1};
 }else if(row<=-3&&row>=-6){
  g={true,trolls::village!=0,folk[-row-3],{},1.06f,1,1,-.13f,.3f,row==-3?-.25f:.6f};
  t=trolls::folk[-row-3];
 }
 if(g.mask){
  g.look={t.skin,t.hair,t.paint,t.iris,t.tunic,t.scarf,t.hem,t.tunic,0x4a2436,0xf5ae40,people::Bald,people::Bare,0,.8f};
  masks[slot]=t;
 }
 if(g.on&&row<0)person::guests[slot]=villager(-row-3);
 people::guises[slot]=g;
}
// In a crowd the full figure starts closer, so a busy street costs about as
// much as a small group. Ten people or fewer change nothing.
float crowding=1;
enum Kept {Sits=2,Eats=3,Ducks=4}; // strides that are none
// While a flash lights the land (shadow-maps.js), those who are near throw a
// shadow like everything else, from a plain shape around the joints that they
// were last drawn with.
struct Silhouette {V tile,crown,neck,hips,shoulder[2],elbow[2],wrist[2],hip[2],knee[2],ankle[2];float size;};
Silhouette stood[24];int nearby;bool flashed;
API(flashFolk) void flashFolk(int on){flashed=on;}
void limb(V a,V b,float r,float end,V tile){
 const V way=norm(b-a),side=norm(cross(way,ab(way.z)<.9f?V{0,0,1}:V{1,0,0})),up=cross(way,side);
 for(int i=0;i<6;i++){
  const float p=i*TAU/6,q=(i+1)*TAU/6;
  const V u=side*cos1(p)+up*sin1(p),v=side*cos1(q)+up*sin1(q);
  castFace(a+u*r,a+v*r,b+v*end,tile);castFace(a+u*r,b+v*end,b+u*end,tile);
  castFace(a+u*r,a+v*r,a-way*(r*.8f),tile);castFace(b+u*end,b+v*end,b+way*(end*.8f),tile);
 }
}
void castFolk(){
 if(!flashed)return;
 for(int i=0;i<nearby;i++){
  const Silhouette &q=stood[i];const float s=q.size;
  limb(q.neck,q.crown,.085f*s,.10f*s,q.tile);limb(q.neck,q.hips,.15f*s,.16f*s,q.tile);
  for(int k=0;k<2;k++){
   limb(q.neck,q.shoulder[k],.07f*s,.07f*s,q.tile);limb(q.shoulder[k],q.elbow[k],.06f*s,.05f*s,q.tile);limb(q.elbow[k],q.wrist[k],.05f*s,.04f*s,q.tile);
   limb(q.hip[k],q.knee[k],.085f*s,.065f*s,q.tile);limb(q.knee[k],q.ankle[k],.065f*s,.055f*s,q.tile);
  }
 }
}
void resident(int i,int kind,const Outfit *own,float x,float y,float z,float heading,float grow,float d,bool fallen,float stride,V viewer){
 const int gear=own?own->gear:kind-3;
 const bool guard=gear==Spear;const Look &l=own?own->look:folk[kind-3];
 const float legs=own?own->legs:1,big=own?person::headSize(own->head):person::headSize(1),tall=own?own->height:1;
 const int detail=d<people::closeUp()*1.15f?2:d<48*detailScale*crowding?1:0;
 NearSide visible;
 figure::plain=d>11;
 if(own?own->troll:trolls::village){
  const trolls::Look mine={l.skin,l.hair,l.streak,l.iris,l.coat,l.lining,l.shirt,l.trousers,l.boots,l.trim,1,.92f+.22f*l.build};
  trolls::draw(own?mine:trolls::folk[kind-3],i,own?mn(gear,3)+3:kind,pose[i],phase[i],x,y,z,grow,d,fallen,stride,viewer,fallen?0:catchStep(0xf4010000u+i,x,y,z,grow,d),detail);
  figure::plain=false;return;
 }
 if(own)kind=4+i*5%23; // From here on only a personal rhythm.
 const person::Wear w=own?own->wear():villager(kind-3);
 const person::Joints j0=person::joints(w);
 const int level=detail;
 const person::Model *model=person::model(w,level);
 if(!model){figure::plain=false;return;}
 grow*=mix(1,1.06f,w.woman);axisX=axisX*mix(1,1.06f,w.woman);axisY=axisY*mix(1,1.06f,w.woman);axisZ=axisZ*mix(1,1.06f,w.woman);
 float t=fallen?0:T,gait=fallen?0:stride,cycle=phase[i],still=1-gait;
 float lift=fallen?0:pose[i][0],signal=fallen?0:pose[i][1],duck=fallen?0:pose[i][2];
 // Somebody at a table or down on the ground keeps to that (`pose` of a kind).
 const bool sits=!fallen&&gait>=Sits,eats=sits&&gait>=Eats&&gait<Ducks;
 if(sits){if(gait>=Ducks)duck=1;gait=0;still=1;}
 const float seat=sits&&duck<1?1:0,low=sits&&duck>=1?1:0;
 float pace=sin1(cycle)*gait,step=cos1(cycle)*gait;
 float breath=fallen?0:sin1(t*1.9f+kind);
 float brace=fallen?0:catchStep(0xf4010000u+i,x,y,z,grow,d);
 // Weight drifts from one leg to the other. The hips lead and the chest answers.
 float lean=still*(1-duck)*sm(-.5f,.5f,sin1(t*.37f+kind*1.9f))-.5f*still;if(fallen)lean=0;
 float bob=.024f*pace*pace-.026f*gait-duck*.27f-.012f*brace-.006f;
 person::Pose P;P.size=grow;
 V r=axisY*-1,f=axisX,u=axisZ;
 V hip=pos(-.01f-.05f*duck-.12f*low,.036f*lean+.018f*step,seat?.55f/tall:low?.40f*legs:j0.hips.z*legs+bob);
 // They lean into the wind like the player.
 const weather::Felt air=fallen||d>45?weather::Felt{}:weather::felt(x,y,z);
 V spine=norm(u+f*(.055f*gait+.30f*duck+.55f*low+seat*(.10f+(eats?.10f:0))-.04f*signal)-r*(-.045f*lean)-air.way*(air.push*(.24f+.05f*sin1(t*1.9f+kind))));
 float turn=-.17f*pace+.10f*lean;
 V chestR=norm(r*cos1(turn)+f*sin1(turn)),pelvisR=norm(r*cos1(turn*.7f)-f*sin1(turn*.7f)+u*(.045f*lean));
 V chestF=norm(cross(spine,chestR));chestR=norm(cross(chestF,spine));
 people::Frame body={hip,chestR*grow,chestF*grow,spine*grow,1};
 P.body=body;P.pelvisR=pelvisR;P.pelvisF=norm(cross(norm(u),pelvisR));
 if(!fallen)contact(x,y,.36f,.26f,d,z,rgb(0x464635),true);
 for(int j=-1;j<=1;j+=2){ // +1 is the person's left
  const int k=j>0;
  float swing=mx(0,j*step),fore=.31f/tall*mn(1,legs*1.1f)*j*pace;
  V boot=pos(fore+(j>0?.02f:-.015f)*still+seat*(.40f+.05f*j)*legs+low*(j>0?.16f:-.10f),j*(.092f+.030f*still),j0.ankle.z+swing*swing*.13f);
  if(d<32&&!fallen)boot.z=bootSupport(boot,f,z,.34f,swing,d)+j0.ankle.z*grow+swing*swing*.13f*grow;
  float roll=grove::bootRoll(.34f*j*pace-.01f,fallen?0:sat(gait*1.4f));
  V ahead=norm(f-r*(.20f*j*still)),toe=ahead*cos1(roll)+norm(u)*sin1(roll);
  if(roll<0)boot=boot+u*(-.12f*sin1(roll));
  const V top=hip-pelvisR*(j0.hip.x*j*grow);
  const float upper=person::span(j0.hip,j0.knee)*legs*grow,lower=person::span(j0.knee,j0.ankle)*legs*grow;
  P.hip[k]=top;P.toe[k]=norm(toe);P.kneeAhead[k]=norm(ahead-r*(.10f*j));
  P.knee[k]=person::bend(top,boot,upper,lower,P.kneeAhead[k]);P.ankle[k]=boot;
 }
 float smile=own?mn(1.1f,(own->smile+.25f)*(.8f+.2f*sm(9,4,d)*still)+.3f*signal):guard?-.25f:.45f+.55f*mx(signal,sm(9,4,d)*still);
 // A head sits on its neck. A large one grows up from there.
 const V rest=person::headRest(w),nape=person::visages[w.face].skull;
 const float size=big*grow;
 const V collar=body.at(0,rest.y+nape.y-j0.hips.y+.012f*gait,rest.z+nape.z-j0.hips.z+.003f*breath);
 // Look at whoever is close by. Otherwise glance around the green.
 float near=fallen?0:sm(guard?22.f:14.f,guard?16.f:9.f,d);
 float glance=still*(.5f*sin1(.41f*t+kind)*sm(.1f,.8f,sin1(t*.23f+kind*2)));
 V idle=norm(chestF*cos1(glance)+chestR*sin1(glance)),gaze=people::regard(collar+norm(u)*(.1f*grow),viewer,norm(f),norm(r),norm(u),1);
 V see=norm(mix(idle,gaze,near)),turned=norm(mix(norm(f),see,.80f));
 people::Frame head;head.s=size;
 head.u=norm(spine-turned*dot(spine,turned)+norm(chestR)*(.075f*sin1(t*.31f+kind)*still+.14f*signal));
 head.f=norm(turned-head.u*dot(turned,head.u));head.r=norm(cross(head.f,head.u));
 if(own){head.r=head.r*own->wide;head.u=head.u*own->tall;}
 head.p=collar-(head.f*nape.y+head.u*nape.z)*size;
 P.head=head;P.gaze=see;
 float shut=fallen?1:sm(.988f,.998f,cos1(t*(1.13f+.071f*kind)+kind*2.17f));
 P.blink=mx(shut,duck*.3f);P.smile=smile;
 V center[2],handle[2]={},palms[2];float curls[2],radius[2];
 for(int j=-1;j<=1;j+=2){
  const int k=j>0;
  V side=body.r*float(-j);
  const float far=j0.shoulder.x,drop=j0.shoulder.z-j0.hips.z;
  V shoulder=body.at(-j*far,j0.shoulder.y-j0.hips.y-j*.020f*pace,drop+.005f*breath+.03f*mx(lift,j>0?signal:0));
  const float upper=person::span(j0.shoulder,j0.elbow)*grow,lower=person::span(j0.elbow,j0.wrist)*grow,arm=(upper+lower)/grow;
  // Arms hang with a soft elbow and swing against the legs.
  V hand=body.at(-j*(far+.055f+.05f*w.heavy+.075f*w.shape.belly),.050f+.010f*breath-j*.30f*pace,drop-arm*.965f+.07f*pace*pace+.03f*gait);
  V pole=body.f*-1+side*.45f,palm=side*-1+body.f*.15f;float curl=.42f;radius[k]=.02f;
  if(!guard&&still>0&&!fallen){
   V rest=hand;
   if(gear==Satchel&&j<0){rest=body.at(.205f,.075f,.045f);pole=side*1.2f-body.f*.5f;curl=mix(.42f,.75f,still);}
   if(gear==Binoculars){rest=body.at(-j*.082f,j0.shoulder.y+.215f,drop-.250f+.004f*breath);curl=.9f;palm=body.f*-1;pole=side*.9f-body.u*.8f;}
   hand=mix(hand,rest,still*(1-duck));
   if(seat){
    // One hand by the bowl. The other goes between it and the mouth.
    const float bite=eats&&j<0?sm(-.2f,.75f,sin1(t*.9f+kind*2.1f)):0;
    hand=body.at(-j*mix(.17f,.05f,bite),mix(.34f,.16f,bite),mix(.20f,drop+.17f,bite));pole=side*.8f-body.u*.7f;palm=mix(body.u*-1,body.f*-1,bite);curl=.7f;
   }
   if(low){hand=body.at(-j*.10f,.10f,drop+.30f);pole=side*.9f+body.f*.5f;palm=body.f*-1;curl=.3f;}
  }
  if(gear==Rope&&j<0&&!fallen){ // walking pole, planted at rest and swung in step
   V tip=pos(.27f+.12f*pace,-.36f,.02f);
   hand=mix(pos(.28f+.05f*pace,-.33f,1.00f-.925f*(1-legs)+bob),hand,.15f);handle[k]=norm(hand-tip);radius[k]=.014f;
  }
  if(guard&&j<0){hand=mix(hand,body.at(.27f,.20f+.04f*pace,.03f),fallen?0:.8f);handle[k]=norm(body.f*.72f+body.u*.52f+body.r*.1f);radius[k]=.017f;}
  hand=hand+side*(brace*.15f)+u*(brace*.16f);
  float raise=mx(lift,j>0?signal:0);
  if(raise>.001f){
   V high=body.at(-j*(.40f+.085f*signal*sin1(t*7.4f)),.12f,drop+.26f+.02f*cos1(t*14.8f));
   hand=mix(hand,high,raise);pole=mix(pole,side*1.1f-body.u*.7f,raise);palm=mix(palm,body.f,raise);curl=mix(curl,.04f,raise);if(raise>.3f)handle[k]={};
  }
  P.shoulder[k]=shoulder;P.elbow[k]=person::bend(shoulder,hand,upper,lower,pole);P.wrist[k]=hand;P.elbowBack[k]=norm(pole);
  center[k]=hand+norm(hand-P.elbow[k])*(.052f*grow);palms[k]=palm;curls[k]=curl;radius[k]*=grow;
 }
 if(flashed&&d<40&&nearby<24){
  auto &q=stood[nearby++];q.tile=modelTile;q.size=grow;
  q.neck=collar;q.crown=collar+head.u*(.20f*size);q.hips=hip;
  for(int k=0;k<2;k++){q.shoulder[k]=P.shoulder[k];q.elbow[k]=P.elbow[k];q.wrist[k]=P.wrist[k];q.hip[k]=P.hip[k];q.knee[k]=P.knee[k];q.ankle[k]=P.ankle[k];}
 }
 person::Bone4 b[person::Bones];person::bones(w,j0,P,b);
 person::air={air.way,air.cloth*sm(17,11,d)};
 person::draw(*model,b,P.blink,P.smile);
 person::air={};
 for(int k=0;k<2;k++)person::hand(w,P.wrist[k],P.elbow[k],k?1:-1,palms[k],curls[k],handle[k],radius[k],grow,level);
 const V hold=handle[0],at=center[0];
 if(gear==Rope&&!fallen&&dot(hold,hold)>.1f){
  const V tip=pos(.27f+.12f*pace,-.36f,.02f);
  rod(tip,at+hold*(.10f*grow),.009f*grow,.012f*grow,rgb(0xc8d0da),detail>1?8:5);
  rod(at-hold*(.055f*grow),at+hold*(.085f*grow),.016f*grow,.018f*grow,rgb(0x2a2630),detail>1?9:5);
  if(detail)rod(tip+hold*(.07f*grow),tip+hold*(.078f*grow),.042f*grow,.030f*grow,rgb(l.trim),9);
 }
 if(guard&&dot(hold,hold)>.1f){
  V p=at+hold*(.075f*grow);
  rod(p-norm(chestR)*(.095f*grow),p+norm(chestR)*(.095f*grow),.016f*grow,.016f*grow,rgb(l.trim),7);
  rod(at-hold*(.12f*grow),at-hold*(.085f*grow),.026f*grow,.020f*grow,rgb(l.trim),8);
  rod(p,p+hold*(.62f*grow),.030f*grow,.022f*grow,rgb(0xcfd8e2),4);rod(p+hold*(.62f*grow),p+hold*(.76f*grow),.022f*grow,.001f,rgb(0xe6edf4),4);
 }
 figure::plain=false;
}
void render(){
 int crowd=0;nearby=0;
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
