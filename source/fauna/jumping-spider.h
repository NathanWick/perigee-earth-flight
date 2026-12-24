#pragma once
#include "tarantula.h"
// Bold jumping spider. Compact, furry and black, with pale spots, two huge
// front eyes and shimmering green jaws. It turns its face to whoever watches.
namespace beasts {
// Paints one half of the body and has its own say when the skin is sewn.
struct JumpingSpiderSkin {
 bool head,spots,close;float yaw,nod,tip;V black,white;
 // The body's axes, turned by a part of the look around the neck.
 RedKingCrabFrame turned(float w)const{
  const float y=yaw*w,n=nod*w,t=tip*w;const V N={.02f,0,.27f};
  const V X=axisX*cos1(y)+axisY*sin1(y),Y=axisY*cos1(y)-axisX*sin1(y);
  RedKingCrabFrame f;f.X=X*cos1(n)+axisZ*sin1(n);const V Z=axisZ*cos1(n)-X*sin1(n);
  f.Y=Y*cos1(t)+Z*sin1(t);f.Z=Z*cos1(t)-Y*sin1(t);
  f.o=pos(N.x,0,N.z)-f.X*N.x-f.Z*N.z;return f;
 }
 V operator()(const Spot &s)const{
  V c=black*(.80f+.25f*s.top);
  if(head)return mix(c,white,.60f*edge(.27f,.33f,s.x)*edge(.31f,.25f,s.z)); // Pale hair under the eyes.
  c=mix(c,white,.50f*edge(-.205f,-.165f,s.x)*edge(.15f,.55f,s.top)*edge(-.125f,-.14f,s.x)); // Band at the front.
  return spots?c:mix(c,white,.45f*edge(.5f,1.f,s.top)*edge(.24f,.10f,ab(s.x+.36f)));
 }
 // A furry spot on the abdomen: two six-pointed patches, one turned.
 void spot(Fans &f,const RedKingCrabShell &q,float x,float y,float r,float wide)const{
  for(int e=0;e<1+(close&&r>.027f);e++){
   auto on=[&](float dx,float dy,float out){const float t=PI*.5f-(y+dy)/.20f;return bodyChip::Knot{q.on(x+dx,t,out),q.normal(x+dx,t),white};};
   auto *rim=f.add(on(0,0,.012f));
   for(int i=0;i<=6;i++){const float a=TAU*((i%6)+.5f*e)/6;rim[i]=on(r*cos1(a),r*wide*sin1(a),.005f);}
  }
 }
 void sew(const Station *s,int n)const{
  if(!head){
   stitch(Dye(*this));
   if(!spots)return;
   const RedKingCrabShell q(s,n);Fans f(6);
   spot(f,q,-.335f,0,.052f,1.25f);
   for(int j=-1;j<=1;j+=2){spot(f,q,-.445f,.075f*j,.028f,1.5f);if(close){spot(f,q,-.505f,.060f*j,.018f,1.6f);spot(f,q,-.30f,.165f*j,.026f,.8f);}}
   return;
  }
  // The face turns, the shoulders stay. Eyes and jaws follow on the new axes.
  for(int r=0;r<sleeve.n;r++){
   const RedKingCrabFrame f=turned(sm(-.08f,.11f,sleeve.at[r][0].x));
   for(int i=0;i<=sleeve.sides;i++){const Spot &e=sleeve.at[r][i];sleeve.p[r][i]=f.at({e.x,e.y,e.z});}
  }
  stitch(Dye(*this));
  const RedKingCrabFrame f=turned(1);origin=f.o;axisX=f.X;axisY=f.Y;axisZ=f.Z;
  if(!close)return;
  // Lashes over the eyes, and a tuft at each side of the brow.
  Fans hair(3),shine(5);
  for(int j=-1;j<=1;j+=2){
   // A soft second gleam low in the great eyes, as from a pale leaf.
   const V d=norm(axisX*.80f-axisZ*.52f+axisY*(.28f*j));
   redKingCrabThorn(shine,pos(.340f,.082f*j,.335f)+d*(.087f*root(dot(axisZ,axisZ))),d,.002f,.026f,rgb(0x34505a),rgb(0x6d97a0));
   for(int i=0;i<7;i++){
   const float a=.25f+.38f*i;const V d=axisY*(j*cos1(a))+axisZ*sin1(a);
   redKingCrabThorn(hair,pos(.335f,.082f*j,.335f)+d*.078f,d+axisX*.55f,.034f+.008f*(i&1),.008f,black,mix(black,white,.35f));
   }
  }
 }
};
void draw95(const Call &a){
 const Beast b=loose(a,.45f);const bool dead=foldBody>0;
 const float kid=1-sm(.10f,.40f,a.self.age),own=TAU*b.idle.seed;const bool male=a.self.male()&&kid<.5f;
 static constexpr Station full[]={{-.600f,.265f,.030f,.030f,.030f},{-.575f,.270f,.085f,.075f,.065f},{-.500f,.285f,.160f,.145f,.120f},{-.390f,.298f,.205f,.182f,.150f},
  {-.280f,.300f,.208f,.182f,.150f},{-.190f,.295f,.168f,.150f,.125f},{-.135f,.285f,.100f,.092f,.080f},{-.115f,.280f,.030f,.030f,.030f}};
 Station rear[8];for(int i=0;i<8;i++){rear[i]=full[i];if(male){rear[i].w*=.86f;rear[i].down*=.88f;}}
 static constexpr Station front[]={{-.145f,.265f,.055f,.045f,.045f},{-.115f,.270f,.125f,.095f,.080f},{-.040f,.285f,.185f,.155f,.105f},{.060f,.295f,.208f,.180f,.115f},
  {.160f,.300f,.212f,.182f,.115f},{.250f,.305f,.204f,.168f,.110f},{.310f,.308f,.182f,.142f,.095f},{.335f,.308f,.155f,.115f,.080f}};
 // Short and stout, the front pair heaviest.
 const float arm=male?1.12f:1;
 const RedKingCrabLeg legs[]={
  {{.215f,.150f,.245f},{.50f*arm,.40f,0},{.44f,.27f,0},.26f*arm,.25f*arm,.13f,.34f,.016f,.40f,{.064f,.066f,.062f,.064f,.056f,.046f,.044f,.030f},.008f,{0,.45f,1}},
  {{.120f,.172f,.235f},{.25f,.50f,0},{.19f,.38f,0},.23f,.23f,.12f,.34f,.016f,.40f,{.052f,.052f,.048f,.050f,.043f,.036f,.034f,.024f},.008f,{0,.45f,1}},
  {{.020f,.172f,.235f},{-.09f,.50f,0},{-.08f,.38f,0},.22f,.22f,.12f,.34f,.016f,.40f,{.050f,.050f,.046f,.048f,.042f,.035f,.033f,.024f},.008f,{0,.45f,1}},
  {{-.070f,.135f,.235f},{-.42f,.42f,0},{-.33f,.34f,0},.26f,.27f,.13f,.34f,.016f,.40f,{.054f,.053f,.049f,.051f,.044f,.037f,.034f,.024f},.008f,{0,.45f,1}}};
 static constexpr TarantulaEye eyes[]={{{.340f,.082f,.335f},{1,.13f,.06f},.080f},{{.305f,.172f,.355f},{.85f,.55f,.12f},.038f},{{.110f,.158f,.408f},{-.1f,.8f,.6f},.022f},{{.215f,.168f,.395f},{.3f,.8f,.5f},.013f}};
 const V black=mix(rgb(0x1d1b20),rgb(0x3a3230),.5f*kid),white=mix(rgb(0xf0ece2),rgb(0xe08a45),.8f*kid),snow=rgb(0xe9e4da);
 // Quick looks about, held for a while. Watched, it faces you and tilts.
 JumpingSpiderSkin face{true,!b.far,b.close,0,0,0,black,snow},back{false,!b.far,b.close,0,0,0,black,white};
 if(!dead&&crowdLOD<2){
  const auto look=encounter::gaze(a.x,a.y,a.heading,a.id);
  const float still=(1-b.rest)*(1-b.eat),free=still*(1-look.weight)*(1-.8f*b.move.go),s=sin1(T*.55f+own),t=sin1(T*.8f+1.7f*own);
  face.yaw=mx(-.42f,mn(.42f,look.angle*.95f+free*.30f*(sm(.30f,.42f,s)-sm(.30f,.42f,-s))));
  face.nod=still*(.05f+.12f*look.weight)-.10f*b.eat;
  face.tip=still*(.20f*look.weight+.13f*(1-b.move.go))*(sm(.25f,.45f,t)-sm(.25f,.45f,-t));
 }
 // It bounds along: the body springs, the feet stay down.
 const V ground=origin;
 if(!dead&&!b.far)origin=origin+axisZ*(.035f*(.4f+.6f*b.move.trot)*(b.move.go+b.move.wave(2,.1f)));
 TarantulaKind kind={rear,8,front,8,nullptr,0,legs,eyes,rgb(0x15110f),{-.125f,0,.275f},.050f,
  {.285f,.105f,.225f},{.47f,.12f,0},{.16f,.15f,.09f},{.034f,.038f,.040f,.043f,.044f,.045f,male?.054f:.046f,.030f},
  {.345f,.056f,.225f},.118f,.051f,.050f,rgb(0x77727a)};
 kind.crouch=.060f;kind.cock=.05f;kind.curious=1.25f;kind.strap=-.075f;kind.gait={0,.05f,.075f,.26f};
 // Feelers hang from the turned face, wave in turn and drum in bursts.
 auto feeler=[&](int j){
  const float s=face.yaw,drum=sm(.2f,.6f,sin1(T*.9f+own));
  kind.palm={.02f+.265f*cos1(s)-.105f*j*sin1(s),j*(.265f*sin1(s))+.105f*cos1(s),.225f+j*.105f*face.tip};
  kind.feel=V{.47f,.12f+.030f*sin1(T*1.9f+own+j),0}+V{(.018f*drum*sin1(T*11+1.6f*j)-.10f*j*s)*(1-b.rest),.30f*j*s,0};
 };
 Dye front0(face),rear0(back);
 static constexpr auto turnFace=[](const void *o,bool,bool,bool,bool){((const JumpingSpiderSkin*)o)->sew(nullptr,0);};
 static const Station *skin;skin=rear;
 front0.sew=turnFace;rear0.sew=[](const void *o,bool,bool,bool,bool){((const JumpingSpiderSkin*)o)->sew(skin,8);};
 tarantulaSpider(a,kind,rear0,front0,[&](const Spot &s,int i,int j){
  if(i==5)return mix(mix(rgb(0x0a4a42),rgb(0x2bb088),edge(-.3f,.8f,s.top)),rgb(0x2a6cb0),.55f*edge(.25f,.8f,s.side)); // Green, blue at the edge.
  if(i==3&&j>0)feeler(-1);
  if(i==4){if(j<0)feeler(1);return mix(black*1.3f,snow,.75f*edge(-.2f,.6f,s.top)*edge(.6f,1.6f,s.u));}
  const V c=black*(.9f+.25f*s.top);if(b.far)return c;
  const float at=s.u-fl(s.u);
  return mix(c,snow,(b.near?.85f:.45f)*edge(.11f,.02f,at)*edge(1.9f,2.f,s.u));
 });
 origin=ground;
}
}
