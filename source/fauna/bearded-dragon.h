#pragma once
#include "green-iguana.h"
// Bearded dragon. A broad flat body the colour of sand, dark bands with pale
// ovals along the back, soft spikes down the flanks and round the head, and a
// throat that swells and turns black. Other lizards take their spikes, marks,
// head, tongue and waving arm from here.
namespace beasts {
// A place on the skin in the sleeve. rows is the tail's share of its rings: 0
// for a head, CrocodileSkin::rows for a body. u is as in paint().
CrocodilePlace beardedDragonOn(int rows,float u,float turn){return crocodileOn(u>0?rows+(sleeve.n-1-rows)*u:rows*(1+u),turn);}
// A row of n spikes or beads from (u0,t0) to (u1,t1) on both sides. t is the
// angle up from the widest line: PI/2 is the spine, -PI/2 the belly. long is
// half the foot of a spike, high its height, back how far it leans, as a share
// of that. ends is the height of the first and last one, as a share.
struct BeardedDragonRow {float u0,t0,u1,t1;int n;float foot,high,back,ends;};
void beardedDragonSpikes(const Beast &b,int rows,const BeardedDragonRow *q,int count,float grow,V foot,V tip){
 Fans f(4);const float less=b.close?1:b.near?.75f:.25f;
 for(int e=0;e<count;e++){
  const BeardedDragonRow &r=q[e];const int n=int(mx(2,r.n*less));
  for(int i=0;i<n;i++)for(int j=0;j<2;j++){
   const float v=(i+.5f)/n,t=mix(r.t0,r.t1,v),h=b.k*r.high*grow*mix(r.ends,1,sin1(PI*v))*(i&1?.78f:1),l=b.k*r.foot/mx(.6f,less);
   const CrocodilePlace o=beardedDragonOn(rows,mix(r.u0,r.u1,v),j?PI-t:t);
   crocodileScale(f,o.p,o.n,o.along,l,l*.8f,h,h*r.back,foot,tip);
  }
 }
}
// A flat oval mark on both sides, bent with the skin. u and t say where, du
// and dt are half its size in the same measures.
struct BeardedDragonMark {float u,t,du,dt;};
void beardedDragonMarks(const Beast &b,int rows,const BeardedDragonMark *q,int n,V middle,V rim,float lift=.004f){
 const int sides=b.near?6:4;Fans f(sides);
 for(int e=0;e<n;e++)for(int j=0;j<2;j++){
  auto on=[&](float x,float y,V c){
   const float t=q[e].t+y*q[e].dt;const CrocodilePlace o=beardedDragonOn(rows,q[e].u+x*q[e].du,j?PI-t:t);
   return bodyChip::Knot{o.p+o.n*(b.k*lift),o.n,c};
  };
  auto *k=f.add(on(0,0,middle));
  for(int i=0;i<=sides;i++){const float a=(j?-TAU:TAU)*(i%sides)/sides;k[i]=on(cos1(a),sin1(a),rim);}
 }
}
// The left forefoot goes where you say: reach ahead of the shoulder, out to the
// side and lift, in rig units. Give it to the leg paint: it is called with
// every place, and after the right foreleg is laid it sets the pose of the
// left one, which is always the last. raise is 0 to leave the leg alone.
struct BeardedDragonWave {
 Beast &b;Plan &plan;float raise,reach,out,lift,fold;bool set=false;
 void operator()(int i,int j){
  if(set||raise<=0||i<0||j>0)return;
  set=true;Move &m=b.move;Leg &l=plan.fore;const Foot now=foot(m,1,1,l.z);
  const float side=l.y*(1-.34f*mx(m.trot,m.gallop))+l.splay+out*raise;
  // foot() at six tenths of a step, solved backwards for this place.
  const float P=lift*raise/(l.z*.857f),Q=fold*raise/.893f,go=(.07f*Q-.3f*P)/.0085f,trot=(.38f*Q-1.75f*P)/(.0085f*go);
  m.gallop=2;m.trot=trot;m.go=go;m.duty=.5f;m.cycle=1.55f-.25f*trot;
  m.sweep=mix(now.reach,reach,raise)/.196f;
  l.splay=side-l.y*(1-.34f*mx(trot,2));plan.wriggle=0;
 }
};
// A tongue that slips out of the mouth and back: out is 0 to 1. Call it inside
// Head. at is its root, len how far it reaches.
void beardedDragonTongue(const Beast &b,V at,float len,float wide,float out,V col){
 if(!b.near)return;
 const float l=len*(.05f+.95f*out);
 const V p[]={pos(at.x,0,at.z),pos(at.x+.45f*l,0,at.z-.02f*l),pos(at.x+.82f*l,0,at.z-.20f*l),pos(at.x+l,0,at.z-.36f*l)};
 const float r[]={wide,wide,wide*1.15f,wide*.5f};hose(p,r,4,[&](const Spot&){return col;},5,.45f);
}
void draw72(const Call &a){
 const float kit=1-sm(.10f,.34f,a.self.age),bull=a.self.male()?1-kit:0;
 static constexpr Station body[]={
  {-.41f,.292f,.092f,.080f,.080f},{-.29f,.304f,.168f,.116f,.138f},{-.11f,.312f,.250f,.140f,.184f},{.07f,.316f,.248f,.140f,.186f},{.21f,.328f,.190f,.124f,.156f},
  {.31f,.350f,.124f,.102f,.106f},{.385f,.366f,.114f,.092f,.094f},{.44f,.376f,.112f,.086f,.084f}};
 static constexpr Station end[]={{0,.292f,.092f,.080f,.080f},{.12f,.246f,.082f,.066f,.068f},{.32f,.148f,.056f,.048f,.050f},{.58f,.066f,.036f,.033f,.035f},{.84f,.034f,.022f,.021f,.022f},{1.04f,.014f,.011f,.011f,.011f},{1.14f,.006f,.003f,.004f,.004f}};
 Plan plan={body,5,8,
  {-.28f,.110f,.275f,.205f,.180f,.055f,.08f,{.060f,.043f,.030f,.021f,.024f},1.10f,.220f,1.0f},
  {.215f,.112f,.285f,.185f,.170f,.050f,0,{.049f,.036f,.026f,.020f,.023f},1.10f,.205f,1.0f},
  Way::Scurry,.1f,.08f,.19f,.95f,.25f,.09f};
 Beast b=begin(72,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 plan.hind.splay+=.10f*b.rest;plan.fore.splay+=.05f*b.rest;
 const float own=TAU*b.idle.seed,go=b.move.go,meal=bonds::active?sat(bonds::active[11]):feeding,calm=foldBody>0?0:(1-sm(0,.12f,go))*(1-sat(4*meal))*b.ride;
 // Now and then the throat swells, and males bob their heads. At other times
 // it lifts an arm and waves it in a slow circle, females and young most.
 const float mood=sin1(T*.29f+own),puff=calm*sm(.35f,.75f,mood),nod=puff*mix(.25f,1,bull)*sin1(T*4.6f+own);
 const float greet=calm*sm(-.35f,-.8f,mood)*mix(1,.55f,bull),turn=T*2.1f+own;
 iguanaBask(b,.30f);b.pitch+=.06f*nod;
 const V sand=mix(mix(rgb(0xc9a56b),rgb(0xd29a58),bull),rgb(0xcdb083),kit),dark=mix(rgb(0x6b4a2c),rgb(0x553c28),kit),pale=mix(rgb(0xf0dcae),rgb(0xf6e8c6),kit),fire=rgb(0xd97f38),black=rgb(0x27201d);
 const bool far=b.far;
 auto coat=[&](const Spot &s){
  const float n=blot(s.x,s.y,s.z,.06f,3);
  V c=mix(sand,dark,.30f*edge(.52f,.75f,n));c=mix(c,pale,.22f*edge(.48f,.25f,n));
  if(s.u<0){
   const float band=far?.4f:edge(-.25f,.45f,sin1(-s.u*TAU*9+1.2f));
   return mix(mix(c,pale,.25f*(1-band)),dark,.62f*band*edge(-.9f,-.1f,s.top));
  }
  // Six dark bands over the back, a warm flush on the flanks of a male.
  const float bar=sin1(TAU*(s.u-.06f)/.125f-.5f*PI);
  c=mix(c,fire,.42f*bull*edge(.55f,.1f,ab(s.top)));
  c=mix(c,dark,mix(.55f,.68f,kit)*edge(.2f,-.7f,bar)*edge(.1f,.55f,s.top)*edge(.86f,.74f,s.u));
  return mix(c,pale,.85f*edge(.285f,.215f,s.z)*edge(.85f,.6f,s.u));
 };
 const int seen=crowdLOD;if(far)crowdLOD=2;
 const CrocodileSkin skin{b,coat,end,7,.55f,1.4f*(b.idle.seed-.5f),b.close?17:b.near?14:far?4:6};
 crowdLOD=seen;
 {const bool close=b.close;b.close=false;hide(b,a.x,a.y,a.heading,a.id,Dye(&skin,crocodileSew));b.close=close;}
 const V thorn=mix(sand,dark,.12f),point=mix(pale,sand,.15f);
 if(!far){
  static constexpr BeardedDragonMark ovals[]={{.115f,1.02f,.036f,.21f},{.240f,1.02f,.042f,.20f},{.365f,1.02f,.044f,.20f},{.490f,1.02f,.042f,.20f},{.615f,1.02f,.036f,.21f},{.725f,1.02f,.026f,.20f}};
  beardedDragonMarks(b,skin.rows,ovals,6,mix(pale,sand,.12f),mix(mix(pale,sand,.70f),dark,.10f));
  // Two rows on each flank, the upper one on along the tail, a ruff over the
  // nape, and short thorns on the back.
  static constexpr BeardedDragonRow rows[]={{.74f,-.02f,.02f,.0f,20,.0145f,.058f,.55f,.55f},{.70f,-.30f,.08f,-.28f,16,.0120f,.036f,.55f,.5f},{0,.05f,-.42f,.15f,10,.0115f,.030f,.8f,.5f},
   {.925f,-.25f,.925f,1.45f,7,.0130f,.044f,.5f,.8f},{.865f,-.30f,.865f,.55f,4,.0120f,.038f,.5f,.8f},{.72f,.62f,.05f,.62f,8,.0105f,.016f,.7f,.8f},{.70f,1.36f,.05f,1.36f,9,.0105f,.015f,.7f,.8f}};
  beardedDragonSpikes(b,skin.rows,rows,b.near?7:1,mix(1,.65f,kit),thorn,point);
 }
 BeardedDragonWave wave{b,plan,greet,.150f+.045f*cos1(turn),.0f,.200f+.045f*sin1(turn),.70f};
 auto limb=[&](const Spot &s,int i,int j){
  wave(i,j);
  V c=mix(sand,dark,.55f*edge(.2f,.8f,sin1(s.u*27+own))*edge(.2f,.4f,s.u));
  return mix(c,pale,.35f*edge(-.2f,-.9f,s.side*j));
 };
 static constexpr IguanaFoot hind={{-.40f,-.14f,.10f,.34f,.95f},{.50f,.75f,.95f,1,.66f},.110f,.0095f,.022f,0},fore={{-.75f,-.36f,.0f,.36f,.78f},{.70f,.92f,1,.94f,.72f},.080f,.0095f,.021f,0};
 {
  const Move move=b.move;const bool close=b.close;b.close=false;if(far)crowdLOD=2;if(!b.near)b.legSides=3;
  iguanaLegs(b,coat,limb,hind,fore,.40f,.25f,mix(sand,dark,.25f),rgb(0x3a2b20));
  b.move=move;b.close=close;crowdLOD=seen;
 }
 // It licks its food up, about twice a second.
 const float lick=sm(.1f,.9f,sin1(5.1f*T+own))*b.eat,gape=foldBody>0?.05f:(encounter::drinking?.05f:.10f+.12f*lick)*b.eat+.10f*puff+.22f*b.rest*calm*sm(.5f,.9f,sin1(T*.17f+own));
 b.headAngle-=.18f*nod+.10f*puff+.4f*gape*(1-b.eat);b.headYaw+=.05f*b.move.wave(1,.10f);
 {
  Head head(b);
  const float big=mix(mix(1,1.07f,bull),1.22f,kit);axisX=axisX*(big*(1-.08f*kit));axisY=axisY*big;axisZ=axisZ*big;b.k*=big;
  static constexpr Station upper[]={{-.105f,.002f,.098f,.062f,.040f},{-.05f,.010f,.126f,.070f,.040f},{.01f,.012f,.126f,.072f,.043f},{.065f,.008f,.101f,.066f,.046f},{.115f,.000f,.078f,.050f,.040f},{.155f,-.008f,.059f,.039f,.031f},{.187f,-.014f,.038f,.028f,.022f},{.203f,-.018f,.017f,.013f,.011f}};
  Station lower[]={{-.125f,-.045f,.088f,.030f,.046f},{-.05f,-.040f,.124f,.030f,.052f},{.02f,-.042f,.112f,.024f,.044f},{.08f,-.044f,.080f,.014f,.028f},{.14f,-.042f,.056f,.010f,.019f},{.188f,-.039f,.025f,.007f,.010f}};
  static constexpr float bag[]={.6f,1,.75f,.25f,0,0};
  for(int i=0;i<6;i++){lower[i].down+=.052f*puff*bag[i];lower[i].w+=.026f*puff*bag[i];}
  const V face=mix(sand,fire,.22f*bull),lip=mix(face,pale,.6f),beard=mix(mix(face,pale,.4f),black,mix(mix(.12f,.38f,bull),.05f,kit)+mix(.35f,.55f,bull)*puff);
  iguanaJaws(b,upper,8,lower,6,gape,{-.05f,0,-.03f},[&](const Spot &s){
   V c=mix(face,dark,.40f*edge(.50f,.75f,blot(s.x,s.y,s.z,.035f,9)));
   c=mix(c,lip,edge(-.05f,-.55f,s.top)*edge(-.06f,.02f,s.x));
   return mix(c,dark*.6f,.9f*edge(-.70f,-.92f,s.top)*edge(-.06f,.0f,s.x));
  },[&](const Spot &s){return mix(mix(lip,beard,edge(.13f,.05f,s.x)),rgb(0xd98f80),edge(.80f,.95f,s.top));});
  if(b.near){
   // Rows of spikes over the beard, from cheek to cheek.
   static constexpr BeardedDragonRow rows[]={{.20f,.15f,.20f,-1.35f,6,.0120f,.040f,.6f,.9f},{.34f,.10f,.34f,-1.35f,5,.0110f,.034f,.6f,.9f},{.48f,-.10f,.48f,-1.30f,4,.0100f,.024f,.6f,.9f}};
   beardedDragonSpikes(b,0,rows,3,mix(1,.6f,kit)*(1+.25f*puff),beard,mix(beard,pale,.45f*(1-.7f*puff)));
   beardedDragonTongue(b,{.10f,0,-.036f},.135f,.017f,lick,rgb(0xe08a86));
   for(int j=-1;j<=1;j+=2){
    // Ear drum and nostril.
    oval(pos(-.052f,j*.121f,.006f),{.012f,.007f,.016f},mix(face,dark,.75f),7);
    oval(pos(.180f,j*.029f,.000f),{.0060f,.0045f,.0050f},black,5);
   }
  }
  if(!far)almond(b,{.068f,.083f,.034f},b.near?.0235f*(1+.12f*kit):.014f,rgb(0xc98a2e),mix(face,dark,.18f),.32f,.44f,-.05f);
  b.k/=big;
 }
}
}
