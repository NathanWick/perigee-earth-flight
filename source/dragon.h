// The resident of Clock Square: the dragon of source/fauna/dragon.h at the size
// of a house. It stands and looks about by itself, watches who comes near and
// stretches its wings now and then. Whoever mounts it flies it like any other
// animal (companions.ride), and until it is home again this place is empty.
// perch() in public/commons.js chooses the spot. It wants level ground.
namespace dragon {
constexpr float K=10;
constexpr U name=0xd2a60001u;
struct Joint {float x,y,z,r;};
// What can be touched, in the animal's own measures: x to the snout, y to the
// left wing, z up. Trunk, neck and tail in one line, then a hind and a fore leg.
constexpr Joint spine[]={{-1.70f,0,.16f,.03f},{-1.22f,0,.27f,.05f},{-.89f,0,.47f,.07f},{-.60f,0,.66f,.12f},{-.35f,0,.68f,.18f},{-.05f,0,.65f,.21f},{.25f,0,.67f,.24f},{.42f,0,.76f,.17f},{.60f,0,.98f,.11f},{.72f,0,1.18f,.09f},{.89f,0,1.30f,.08f}};
constexpr Joint limb[2][3]={{{-.29f,.12f,.56f,.09f},{-.33f,.14f,.26f,.045f},{-.27f,.14f,.015f,.045f}},{{.235f,.13f,.55f,.08f},{.22f,.15f,.27f,.045f},{.26f,.15f,.015f,.045f}}};
float px,py,pz,heading;int lot;
int first,last;
V place(V v){
 float a=cos1(heading),b=sin1(heading);
 return {px+a*v.x-b*v.y,py+b*v.x+a*v.y,pz+v.z};
}
API(dragonRange) int dragonRange(){return last-first;}
API(dragonHere) bool here(){return commons::dragonPlaced&&!planet::id&&commons::ready&&!commons::gone(lot);}
// Called inside a grounds group, so an impact removes the animal, its
// contact members and its shadow together, and undo restores all three.
API(groundsDragon) int install(int site,float x,float y,float z,float turn){
 px=x;py=y;pz=z;heading=turn;lot=commons::activeLot;commons::dragonPlaced=true;
 auto member=[&](const Joint &p,const Joint &q,int j,float r){
  const V a=place({K*p.x,K*p.y*j,K*p.z}),b=place({K*q.x,K*q.y*j,K*q.z});
  return commons::add(site,a.x,a.y,a.z,b.x,b.y,b.z,r*K,0,0,0,0,0x1d6b4c,commons::Hidden);
 };
 for(int i=1;i<int(sizeof(spine)/sizeof(Joint));i++)
  if(!member(spine[i-1],spine[i],1,.47f*(spine[i-1].r+spine[i].r)))return 0;
 for(auto &l:limb)for(int j=-1;j<=1;j+=2)for(int i=1;i<3;i++)
  if(!member(l[i-1],l[i],j,.47f*(l[i-1].r+l[i].r)))return 0;
 return 1;
}
// Somebody flies it, or it is on its way home.
API(dragonOut) void dragonOut(int out){if(commons::dragonPlaced&&lot)framewood::lots[lot].out=out;}
// The bearing of the head. Good to about a quarter of a degree.
float bearing(float y,float x){
 float a=ab(x),b=ab(y),t=mn(a,b)/mx(.0001f,mx(a,b));
 t=t*(.7854f+.273f*(1-t));
 if(b>a)t=PI*.5f-t;
 if(x<0)t=PI-t;
 return y<0?-t:t;
}
struct Gaze {float at=-1e9f,yaw=0;} gaze;
void look(){
 // Regard a nearby visitor. Otherwise look slowly around the square.
 float yaw=.42f*sin1(T*.23f)+.2f*sin1(T*.41f+2);
 const V to=V{X,Y,Z}-V{px,py,pz};
 const float a=cos1(heading),b=sin1(heading),x=to.x*a+to.y*b-.8f*K,y=to.y*a-to.x*b,flat=root(x*x+y*y);
 if(flat<34&&flat>.5f&&ab(to.z)<40&&(x>-2||ab(y)>ab(x)))yaw=mx(-1.25f,mn(1.25f,bearing(y,x)));
 const float dt=T-gaze.at;
 if(dt<0||dt>2)gaze.yaw=yaw;
 else gaze.yaw+=(yaw-gaze.yaw)*(1-1/(1+1.7f*dt));
 gaze.at=T;
}
void draw(){
 first=last=count;
 if(!here())return;
 const V center=place({-2,0,7});
 const float d=root(dot(eye-center,eye-center));
 if(d>(shadowPass?75:1400)||(!shadowPass&&!visible(center,24)))return;
 const float u=T-49*fl(T/49),limbs=u>4.8f&&u<18.2f?6:.9f;
 const V foot=toCam({px,py,pz})+projectRay(geographic(modelTail));
 notice::Skin skin(name,1,foot,heading,notice::wait(limbs,mx(0,d-22)));
 if(skin.held){skin.place();last=count;return;}
 if(!shadowPass)look();
 const float saved=fade,wide=riderBounds,oldLoft=loft,oldTurn=headTurn,oldRest=resting,oldFeed=feeding,oldStride=strideWeight;const int crowd=crowdLOD;
 // The slot a companion would have: awake, on its feet and not eating.
 float slot[16]={};slot[2]=139;slot[7]=K;slot[10]=-3;slot[12]=.25f*mx(-1.f,mn(1.f,gaze.yaw));
 float *const before=bonds::active;bonds::active=slot;
 riderBounds=true;loft=resting=feeding=strideWeight=0;headTurn=slot[12];
 crowdLOD=shadowPass||d>420*detailScale?2:d>150*detailScale?1:0;
 beasts::dragonStretch=shadowPass?0:sm(5,8.4f,u)*sm(18,14,u);
 LocalRig rig;space({px,py,pz},heading,K,d);
 beasts::draw({139,px,py,pz,heading,K,0,d*2.45f/K,name,sexes::seen(name,139,K)});
 beasts::dragonStretch=0;
 coat(first,139,px,py,pz,heading,K,name);
 bonds::active=before;fade=saved;riderBounds=wide;loft=oldLoft;headTurn=oldTurn;resting=oldRest;feeding=oldFeed;strideWeight=oldStride;crowdLOD=crowd;last=count;
}
}
