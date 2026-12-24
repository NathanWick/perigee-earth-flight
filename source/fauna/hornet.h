#pragma once
#include "honeybee.h"
// European hornet. A long smooth body, chestnut in front and yellow behind with
// brown bands and drops, a wasp waist, a big yellow face with C-shaped eyes and
// strong jaws, and narrow amber wings.
namespace beasts {
void draw81(const Call &a){
 Beast b=loose(a);
 const bool male=a.self.male(),dead=foldBody>0;const float kid=1-a.self.grown,own=TAU*b.idle.seed,k=b.k;
 const float air=dead?0:1-b.rest,eat=dead?0:sat(b.eat),alarm=dead?0:encounter::gaze(a.x,a.y,a.heading,a.id).weight*(1-eat);
 // It flies straighter than a bee: half the bobbing, and nose down at speed.
 if(!a.mounted&&!bonds::ridden())origin=origin-axisZ*(air*.5f*(.055f*sin1(T*2.6f+own)+.022f*sin1(T*5.9f+own)))-axisY*(air*.04f*sin1(T*1.3f+own));
 {const float d=.14f*air*sat(b.move.speed*.3f);const V x=axisX;axisX=x*cos1(d)-axisZ*sin1(d);axisZ=axisZ*cos1(d)+x*sin1(d);}
 Station rear[]={{-.97f,.225f,.010f,.010f,.010f},{-.93f,.230f,.050f,.045f,.048f},{-.82f,.245f,.112f,.100f,.108f},{-.66f,.264f,.156f,.142f,.150f},{-.48f,.280f,.174f,.158f,.166f},{-.34f,.286f,.160f,.146f,.150f},{-.265f,.286f,.112f,.104f,.104f},{-.215f,.284f,.040f,.040f,.040f},{-.150f,.282f,.034f,.034f,.034f}};
 // A male's tail is blunt. Watched, it curls the sting end under.
 if(male){rear[0].w=.045f;rear[0].up=rear[0].down=.040f;rear[1].w=.085f;rear[1].up=rear[1].down=.075f;}
 const float curl=.02f+.02f*(dead?0:sin1(T*1.2f+own))+.13f*alarm;
 for(Station &s:rear)s.z-=curl*sq(sat((-.40f-s.x)/.57f));
 static constexpr Station thorax[]={{-.185f,.282f,.034f,.034f,.034f},{-.155f,.280f,.092f,.088f,.088f},{-.070f,.277f,.146f,.150f,.132f},{.040f,.275f,.166f,.165f,.145f},{.140f,.278f,.150f,.145f,.132f},{.210f,.284f,.096f,.090f,.090f},{.245f,.288f,.045f,.045f,.045f}};
 static constexpr Station head[]={{.225f,.292f,.040f,.035f,.040f},{.255f,.290f,.126f,.100f,.118f},{.310f,.282f,.166f,.122f,.150f},{.370f,.274f,.154f,.116f,.158f},{.420f,.262f,.112f,.092f,.138f},{.448f,.252f,.058f,.055f,.090f}};
 static constexpr float cut[]={-.93f,-.895f,-.860f,-.775f,-.725f,-.610f,-.545f,-.425f,-.340f,-.310f};
 static constexpr RedKingCrabLeg legs[]={
  {{.150f,.080f,.180f},{.300f,.120f,.020f},{.400f,.270f,.004f},.19f,.20f,.13f,.25f,.006f,.35f,{.032f,.026f,.023f,.021f,.020f,.016f,.013f,.007f},0,{.1f,.5f,1}},
  {{.050f,.090f,.165f},{-.100f,.180f,-.030f},{.030f,.460f,.004f},.22f,.23f,.15f,.25f,.006f,.35f,{.034f,.026f,.023f,.021f,.020f,.016f,.013f,.007f},0,{0,.5f,1}},
  {{-.050f,.085f,.165f},{-.560f,.170f,-.050f},{-.440f,.400f,.004f},.27f,.29f,.19f,.25f,.006f,.35f,{.036f,.028f,.024f,.022f,.022f,.018f,.014f,.007f},0,{-.1f,.5f,1}}};
 static constexpr HoneybeeFuzz fuzz[]={{1,-.10f,.20f,30,.034f,.012f}};
 // At rest each wing is folded lengthwise to half its breadth.
 HoneybeeRow fore[7],hind[6];const float open=mix(.50f,.88f,air);
 for(int i=0;i<7;i++){fore[i]=honeybeeFore[i];fore[i].trail*=open;}
 for(int i=0;i<6;i++){hind[i]=honeybeeHind[i];hind[i].trail*=open;}
 const HoneybeeWing wings[]={{{.055f,.100f,.415f},.86f,fore,7,honeybeeForeVein,9,{-.94f,.27f,-.02f},{.20f,.90f,-.35f},0},
  {{-.035f,.095f,.402f},.60f,hind,6,honeybeeHindVein,4,{-.93f,.30f,-.02f},{.20f,.90f,-.35f},.18f}};
 HoneybeeKind q={rear,9,thorax,7,head,6,{-.200f,0,.284f},{.240f,0,.288f},cut,10,
  {.342f,.128f,.302f},{.070f,.053f,.116f},0x4a1d10,
  {{.432f,.036f,.318f},{.490f,.110f,.425f},{male?.78f:.690f,.200f,.350f}},.0145f,{.425f,0,.130f},0,0,
  legs,wings,2,fuzz,1,0xd9a55c,0x7a4520,male?0:.035f+.045f*alarm};
 q.tempo=41;
 const V yellow=mix(rgb(0xf2b126),rgb(0xecca7c),.6f*kid),brown=mix(rgb(0x43190e),rgb(0x7a4a30),.5f*kid),chestnut=mix(rgb(0x84351a),rgb(0xa8663c),.5f*kid);
 const HoneybeePose P=honeybee(a,b,q,[&](const Spot &s){
  if(s.u<.5f){
   if(b.far)return mix(mix(yellow,brown,.28f),chestnut,sm(-.52f,-.34f,s.x));
   const int i=honeybeeBand(cut,10,s.x);
   return (i&1||!i?yellow:mix(brown,chestnut,sm(-.60f,-.33f,s.x)))*(1+.10f*s.top);
  }
  if(s.u<1.5f){
   // Two chestnut lines run along a darker back.
   const V c=mix(chestnut,brown,sm(.62f,.90f,s.top)*sm(-.10f,-.04f,s.x)*sm(.19f,.12f,s.x));
   return mix(c,brown,.6f*sm(-.3f,-.9f,s.top));
  }
  return mix(yellow,chestnut,mx(sm(.42f,.31f,s.x)*sm(.15f,.7f,s.top),sm(.27f,.24f,s.x)));
 },[&](const Spot &s,int,int){return mix(mix(chestnut,brown,.35f-.35f*s.top),mix(chestnut,yellow,.45f),sm(1.8f,3.2f,s.u));});
 if(!b.near)return;
 {
  // Drops and a middle point hang from each brown band.
  RedKingCrabOn on(P.rear);const RedKingCrabShell skin(rear,9);Fans fans(6);
  static constexpr float at[][2]={{-.725f,.060f},{-.545f,.080f},{-.340f,.095f},{-.860f,.045f}};
  static constexpr float drop[][2]={{.15f,0},{-.35f,.72f},{-.80f,.80f},{-1,0},{-.80f,-.80f},{-.35f,-.72f},{.15f,0}};
  for(int i=0;i<(b.close?4:3);i++)for(int j=-2;j<=2;j++){
   const float x=at[i][0]-(i==3?.036f:i==2?.088f:.052f),l=at[i][1],mid=PI*.5f+j*.62f,w=j?.17f:.22f;
   auto knot=[&](float u,float v){return bodyChip::Knot{skin.on(x+l*u,mid+w*v,.004f),skin.normal(x,mid),brown};};
   auto *rim=fans.add(knot(-.5f,0));for(int e=0;e<7;e++)rim[e]=knot(drop[e][0],drop[e][1]*(j?1:.6f));
  }
 }
 RedKingCrabOn on(P.head);
 // It chews in bouts at rest and all through a meal.
 const float chew=dead?0:mx(eat,(1-air)*sm(-.1f,.5f,sin1(T*.7f+own))),bite=.030f*chew*(.5f+.5f*sin1(T*6.5f+own))+.02f*alarm;
 for(int j=-1;j<=1;j+=2){
  // A yellow bay in the front of the eye makes it a C.
  oval(pos(.386f,.128f*j,.318f),{.034f,.047f,.029f},yellow,b.close?7:5);
  const V J[]={pos(.385f,(.078f+.3f*bite)*j,.165f),pos(.432f,(.070f+bite)*j,.112f),pos(.446f,(.010f+bite)*j,.080f)};
  static constexpr float R[]={.036f,.036f,.032f,.012f};
  redKingCrabLimb(b,J,R,2,axisX,[&](const Spot &s){return mix(mix(yellow,chestnut,.35f),brown,sm(1.f,1.7f,s.u));},b.close?6:4,2);
 }
}
}
