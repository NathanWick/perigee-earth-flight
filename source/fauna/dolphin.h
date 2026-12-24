#pragma once
// Bottlenose dolphin. A smooth spindle with a round melon, a short beak, a
// hooked fin halfway and level flukes that beat up and down.
#include "fish-body.h"
namespace beasts {
// Tips the whole body round its middle, so its depth stays the same: into a
// turn, and nose up or down with the dive. For whales too. Returns the turn.
float dolphinTilt(const Call &a,float bank=1.3f){
 if(foldBody>0||a.mounted||bonds::ridden())return 0;
 const float glance=bonds::active?bonds::active[12]:headTurn;
 const float turn=mx(-.4f,mn(.4f,glance+.35f*encounter::gaze(a.x,a.y,a.heading,a.id).angle));
 const float dive=bonds::active?0:diveLevel(a.x,a.y,1,a.phase+.1f)-diveLevel(a.x,a.y,1,a.phase);
 const float r=bank*turn+.05f*sin1(a.phase*.71f),p=mx(-.16f,mn(.16f,4*dive));
 const V x=axisX,y=axisY,z=axisZ;
 axisX=x*cos1(p)+z*sin1(p);
 const V u=z*cos1(p)-x*sin1(p);
 axisY=y*cos1(r)-u*sin1(r);axisZ=u*cos1(r)+y*sin1(r);
 return turn;
}
// Level flukes with a notch. x is their front, long and span their size. Their
// tips trail behind the beat.
void dolphinFlukes(const Fish &f,float x,float z,float len,float span,float thick,Dye paint){
 const V trail=f.drag(x-.6f*len,.38f);
 for(int j=-1;j<=1;j+=2)f.fin({{x,-.01f*span,z},{x-.42f*len,.62f*span,z},{x-1.04f*len,span,z},{x-.93f*len,.40f*span,z},{x-.66f*len,-.01f*span,z},thick,trail},j,paint,9,10);
}
// The line of the mouth, from its corner (z[0] at x0) to the tip at x1.
void dolphinSmile(const Fish &f,float x0,float x1,const float *z,int n,V col){
 if(!f.b.near)return;
 float at[8];for(int i=0;i<n;i++)at[i]=mix(x0,x1,float(i)/(n-1));
 const int steps=f.b.close?12:6;
 for(int j=-1;j<=1;j+=2){
  V p={};
  for(int i=0;i<=steps;i++){
   const float x=mix(x0,x1,float(i)/steps),h=curve(z,at,n,x),t=mn(.9f,ab(h-f.middle(x))/f.below(x));
   const V q=pos(x,j*(f.width(x)*root(1-t*t)+.001f),h);
   if(i)rod(p,q,f.b.k*(i==1?.0025f:.0045f),f.b.k*.0045f,col,4);
   p=q;
  }
 }
}
void draw12(const Call &a){
 Beast b=loose(a);
 const bool male=a.self.male();const float young=1-a.self.grown,bull=male?a.self.grown:0;
 const float turn=dolphinTilt(a);
 // A calf has a shorter beak.
 auto snub=[&](float x){return x>.95f?.95f+(x-.95f)*(1-.30f*young):x;};
 Station body[]={
  {-1.02f,0,.016f,.018f,.018f},{-.93f,0,.026f,.040f,.038f},{-.80f,.002f,.040f,.070f,.066f},{-.62f,.004f,.078f,.112f,.104f},
  {-.40f,.002f,.140f,.172f,.160f},{-.15f,0,.196f,.228f,.212f},{.12f,0,.220f,.250f,.238f},{.36f,0,.216f,.242f,.236f},
  {.56f,0,.192f,.216f,.212f},{.70f,0,.166f,.190f,.180f},{.80f,0,.142f,.170f,.146f},{.88f,0,.110f,.142f,.112f},
  {.93f,-.004f,.084f,.112f,.080f},{.96f,-.012f,.066f,.074f,.036f},{.985f,-.020f,.053f,.041f,.024f},{1.03f,-.026f,.045f,.030f,.018f},
  {1.08f,-.030f,.038f,.025f,.015f},{1.108f,-.032f,.025f,.016f,.011f},{1.12f,-.033f,.008f,.005f,.005f}};
 for(Station &s:body)s.x=snub(s.x);
 const float tempo=a.phase*2.76f;
 Fish f(b,body,19,{tempo+.32f*sin1(tempo*.56f),1.f,.175f*(1+.15f*b.move.gallop),.30f,2.4f,true,0},1+.03f*bull,1,1-.05f*young);
 const V cape=rgb(0x4a5560),flank=rgb(0x8896a0),belly=rgb(0xffe9de),dark=rgb(0x39424c),line=rgb(0x2c3239),gum=rgb(0xc98f8d);
 const float own=TAU*b.idle.seed;
 // The cape hangs lowest beside the fin. The belly narrows to the tail.
 auto coat=[&](const Spot &s){
  const float hang=.42f-.34f*sm(.55f,.05f,s.x)+.30f*sm(-.15f,-.65f,s.x)+.03f*sin1(7*s.x+own);
  const float low=-.36f-.12f*sm(.50f,.1f,s.x)-.50f*sm(-.20f,-.75f,s.x)+.22f*sm(.62f,.85f,s.x)+.02f*sin1(9*s.x+own);
  V c=mix(flank,cape,sm(hang-.20f,hang+.22f,s.top));
  // A darker band runs from the eye to the flipper.
  c=mix(c,cape,.32f*sm(.09f,.03f,ab(s.z+.03f+.32f*(.78f-s.x)))*sm(.44f,.52f,s.x)*sm(.82f,.76f,s.x));
  c=mix(belly,c,sm(low-.16f,low+.14f,s.top));
  if(b.near&&s.x>.95f)c=mix(c,gum,sm(-.70f,-.88f,s.top));
  return c*(1+.14f*sm(-.4f,-.95f,s.top)*sm(-.65f,-.3f,s.x))*(.97f+.06f*blot(s.x,s.y,s.z,.12f));
 };
 f.skin(coat,46,22);
 const float bite=encounter::drinking?0:b.eat*(.60f+.40f*sin1(5.1f*T+own)),gap=.36f*bite+.006f*b.idle.breath;
 {
  FishFrame head(f,.80f);
  Station jaw[]={{.76f,-.070f,.080f,.040f,.055f},{.85f,-.062f,.068f,.034f,.036f},{.91f,-.058f,.058f,.016f,.038f},{.96f,-.054f,.047f,.013f,.034f},
   {1.02f,-.050f,.037f,.010f,.032f},{1.08f,-.050f,.031f,.008f,.026f},{1.116f,-.048f,.020f,.005f,.016f},{1.13f,-.046f,.007f,.002f,.006f}};
  for(Station &s:jaw){s.x=snub(s.x);s.z-=mx(0,s.x-.84f)*gap;}
  shell(b,jaw,8,[&](const Spot &s){return mix(mix(belly*(1+.14f*sm(-.1f,-.8f,s.top)),flank,.45f*sm(-.35f,.3f,s.top)),gum,!b.near||s.x<.86f?0:sm(.72f,.95f,s.top));},14,16);
  static constexpr float smile[]={-.010f,-.034f,-.037f,-.036f,-.039f,-.039f};
  dolphinSmile(f,.850f,snub(1.112f),smile,6,line);
  almond(b,{.785f,f.rest(.785f,.06f).y-.013f,.012f},.024f*(1+.25f*young),rgb(0x3a2a22),mix(cape,flank,.35f),.22f,.72f,.05f);
  // The blowhole, a half moon on top.
  if(b.near)oval(pos(.735f,0,f.above(.735f)-.0035f),{.010f,.021f+.002f*b.idle.breath,.004f},line,7);
 }
 auto upper=[&](const Spot &s){return mix(cape,dark,.7f*sm(.2f,1.f,s.u));};
 for(int j=-1;j<=1;j+=2){
  // The flippers trim, and steer against each other in a turn.
  const float trim=.022f*sin1(f.s.phase*.5f+.4f*j)+.008f*b.idle.breath-.16f*j*turn;
  f.fin({{.53f,.13f,-.125f},{.42f,.31f,-.205f},{.17f,.395f,-.275f},{.25f,.25f,-.215f},{.36f,.12f,-.155f},.022f,{0,0,trim}},j,
   [&](const Spot &s){return s.top>0?upper(s):mix(flank,dark,.5f*s.u);},9,10);
  if(!b.near)continue;
  // Fold lines of a newborn, and the healed tooth marks of a grown bull.
  if(young>.55f)for(int i=0;i<6;i++)f.slit(.40f-.135f*i,.50f,-.50f,j,.0055f,mix(cape,flank,.72f),.015f);
  if(bull>.6f)for(int i=0;i<3;i++)f.slit(-.20f-.028f*i+.1f*j*b.idle.seed,.52f,.22f,j,.0025f,mix(cape,flank,.85f),.03f,.06f);
 }
 const float tall=.030f*bull-.02f*young;
 f.fin({{.20f,0,.215f},{.03f,0,.435f+tall},{-.215f,0,.465f+tall},{-.085f,0,.375f},{-.125f,0,.195f},.026f,f.drag(-.1f,.2f)},1,upper,9,10);
 dolphinFlukes(f,-.86f,.001f,.34f,.30f,.020f,upper);
 bonds::band(f.place({.19f,0,0}),f.place({.45f,0,0}),.256f*b.k,b.k,.5f);
}
}
