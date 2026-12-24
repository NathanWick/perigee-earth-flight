#pragma once
// Great white shark. A heavy spindle with a blunt cone of a snout, a mouth slung
// under it, long sickle pectorals and a nearly even crescent tail.
#include "fish-body.h"
namespace beasts {
void draw27(const Call &a){
 Beast b=loose(a);
 b.idle.blink=1; // It doesn't blink.
 // Behind the mouth's corner the body is whole. Ahead of it the lower jaw is
 // a piece of its own.
 static constexpr Station body[]={
  {-1.00f,.018f,.030f,.032f,.030f},{-.93f,.016f,.066f,.040f,.038f},{-.84f,.012f,.068f,.050f,.048f},{-.70f,.006f,.076f,.084f,.080f},
  {-.48f,.002f,.128f,.156f,.150f},{-.22f,0,.194f,.236f,.215f},{.05f,0,.234f,.284f,.252f},{.24f,0,.240f,.284f,.258f},
  {.42f,.002f,.226f,.256f,.236f},{.56f,.006f,.202f,.222f,.198f},{.67f,.012f,.170f,.184f,.146f},{.78f,.022f,.128f,.138f,.092f},
  {.88f,.032f,.084f,.088f,.062f},{.95f,.038f,.046f,.047f,.040f},{.985f,.040f,.016f,.017f,.016f}};
 const bool male=a.self.male();const float young=1-a.self.grown,cow=male?0:a.self.grown;
 const float yaw=a.mounted||foldBody>0?0:.30f*encounter::gaze(a.x,a.y,a.heading,a.id).angle;
 const float tempo=a.phase*2.85f;
 // A push, then a longer glide.
 Fish f(b,body,15,{tempo+.32f*sin1(tempo*.56f),.95f,.185f*(1+.15f*b.move.gallop),.18f,2.7f,false,mx(-.28f,mn(.28f,yaw))},
  1-.12f*young+.05f*cow,1-.05f*young,1-.08f*young+.08f*cow);
 const V back=rgb(0x46545f),flank=rgb(0x6f7f89),white=rgb(0xf0f2ec),black=rgb(0x20262c),gum=rgb(0x9d7f82),gape=b.far?rgb(0xa9a2a2):b.near?rgb(0x4a2a30):rgb(0x7d6569),slot=rgb(0x2b343c),ivory=rgb(0xfffdf2);
 const float own=TAU*b.idle.seed;
 // The ragged line between grey and white. It differs on every shark.
 auto seam=[&](float x){
  float v=-.14f-.20f*sm(.62f,.92f,x)-.16f*sm(.40f,.10f,x)+.30f*sm(-.15f,-.42f,x)-.34f*sm(-.45f,-.75f,x)-.60f*sm(-.76f,-.92f,x);
  return v+(.050f*sin1(19*x+own)+.032f*sin1(33*x+2.3f*own)+.05f*sin1(9*x+1.7f*own))*sm(.95f,.6f,x);
 };
 auto grey=[&](float x,float y,float z,float top){
  return mix(flank,back,sm(-.05f,.80f,top))*(.93f+.14f*blot(x,y,z,.11f));
 };
 f.skin([&](const Spot &s){
  if(s.top>seam(s.x))return grey(s.x,s.y,s.z,s.top);
  // The roof of the mouth, inside the arc of the upper teeth.
  const float mouth=sq((s.x-.62f)/.205f)+sq(s.y/.128f);
  if(s.x>.60f&&s.top<-.5f&&mouth<.95f)return gape;
  return white*(.96f+.05f*blot(s.x,s.y,s.z,.13f));
 },42,22,seam);
 const float bite=encounter::drinking?0:b.eat*(.62f+.38f*sin1(5.1f*T+own));
 const float gap=.016f+.30f*bite+.010f*b.idle.breath;
 {
  FishFrame head(f,.62f);
  Station jaw[]={{.46f,-.095f,.130f,.050f,.108f},{.56f,-.108f,.150f,.048f,.094f},{.66f,-.112f,.138f,.026f,.076f},{.735f,-.108f,.106f,.014f,.058f},{.79f,-.101f,.066f,.010f,.040f},{.822f,-.095f,.022f,.007f,.018f}};
  for(Station &s:jaw)s.z-=mx(0,s.x-.56f)*gap;
  shell(b,jaw,6,[&](const Spot &s){return s.x>.60f&&s.top>.35f?gape:white*.98f;},12,16);
  if(b.near){
   // Along each half of the jaws from the corner (0) to the middle (1).
   auto lip=[&](float e,int j,bool lower){
    const float c=cos1(e*PI*.5f),s=sin1(e*PI*.5f),x=(lower?.625f:.622f)+(lower?.180f:.212f)*s,y=(lower?.122f:.132f)*c;
    float z;
    if(lower)z=-.110f+.035f*s-mx(0,x-.56f)*gap;
    else z=f.middle(x)-f.below(x)*root(mx(0,1-sq(mn(.98f,y/f.width(x)))));
    return pos(x,j*y,z);
   };
   const int steps=b.close?6:4,teeth=b.close?7:4;
   for(int j=-1;j<=1;j+=2)for(int low=0;low<2;low++){
    for(int i=0;i<steps;i++)rod(lip(float(i)/steps,j,low),lip(float(i+1)/steps,j,low),b.k*.0055f,b.k*.0055f,gum,4);
    for(int i=0;i<teeth;i++){
     const float e=(i+.6f)/teeth;const V p=lip(e,j,low);
     rod(p,p+axisZ*((low?1.f:-1.f)*(.020f+.012f*e))-axisX*.006f,b.k*(low?.0065f:.010f),0,ivory,4);
    }
   }
   for(int j=-1;j<=1;j+=2)oval(pos(.905f,j*.052f,-.004f),{.013f,.006f,.008f},black,5);
  }
  // Black, large for a shark, set where the head turns to the side.
  eye(b,.765f,f.rest(.765f,.27f).y-.017f,.060f,.030f*(1+.32f*young),rgb(0x10151d),flank*.8f,1,.34f,.8f);
 }
 if(b.near||!b.far)for(int j=-1;j<=1;j+=2)for(int i=0;i<5;i++)
  f.slit(.385f+.034f*i,.32f-.02f*i,-.58f,j,.0052f+.0010f*b.idle.breath,slot,.016f,.012f);
 const float beat=f.s.phase;
 for(int j=-1;j<=1;j+=2){
  // Pectorals: grey above, white below with a black tip. They trim, not flap.
  const float trim=.030f*sin1(beat*.5f+.5f*j)+.012f*b.idle.breath;
  f.fin({{.40f,.17f,-.125f},{.26f,.42f,-.18f},{-.09f,.685f,-.285f},{.06f,.40f,-.20f},{.13f,.16f,-.150f},.026f,{0,0,trim}},j,[&](const Spot &s){
   if(s.top>.01f)return mix(grey(s.x,s.y,s.z,.35f),back,.5f*sm(.5f,1.f,s.u));
   return mix(white,black,sm(.80f,.90f,s.u));
  },10,10);
  f.fin({{-.33f,.07f,-.125f},{-.41f,.12f,-.19f},{-.50f,.155f,-.215f},{-.48f,.09f,-.18f},{-.47f,.045f,-.115f},.013f},j,[&](const Spot &s){return s.top>0?mix(flank,white,.25f):white;},5,8);
  if(male&&a.self.grown>.6f&&b.near)rod(f.place({-.41f,j*.032f,-.138f}),f.place({-.56f,j*.030f,-.128f}),b.k*.017f,b.k*.010f,white*.86f,5);
 }
 // With a rider the first fin stands behind the saddle.
 const float e=a.mounted?-.40f:0,g=a.mounted?-.055f:0;
 auto dark=[&](const Spot &s){return mix(grey(s.x,s.y,s.z,.6f),back*.85f,.6f*sm(.55f,1.f,s.u)+.3f*sm(-.2f,-1.f,s.side));};
 f.fin({{.20f+e,0,.20f+g},{.06f+e,0,.46f+g},{-.13f+e,0,.60f+g},{-.06f+e,0,.35f+g},{-.12f+e,0,.215f+g},.030f,f.drag(-.2f+e,.3f)},1,dark,9,10);
 f.fin({{-.62f,0,.080f},{-.68f,0,.13f},{-.74f,0,.150f},{-.70f,0,.11f},{-.72f,0,.070f},.010f},1,dark,4,6);
 f.fin({{-.66f,0,-.070f},{-.72f,0,-.12f},{-.78f,0,-.140f},{-.74f,0,-.10f},{-.76f,0,-.055f},.010f},1,[&](const Spot &){return mix(flank,white,.5f);},4,6);
 // The crescent. Its tips trail behind the sweep of the tail.
 const V trail=f.drag(-1.05f,.42f);
 f.fin({{-.82f,0,.020f},{-1.01f,0,.20f},{-1.30f,0,.52f},{-1.14f,0,.21f},{-1.075f,0,-.020f},.030f,trail},1,dark,9,10);
 f.fin({{-.82f,0,.005f},{-.99f,0,-.15f},{-1.22f,0,-.42f},{-1.13f,0,-.16f},{-1.075f,0,.040f},.030f,trail},1,dark,8,10);
 bonds::band(f.place({.13f,0,0}),f.place({.39f,0,0}),.293f*b.k,b.k,.54f);
}
}
