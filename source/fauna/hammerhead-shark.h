#pragma once
// Scalloped hammerhead. A slim shark with a wide, flat wing of a head, an eye
// at each end of it, a tall sickle of a fin and a long upper tail lobe.
#include "fish-body.h"
namespace beasts {
// The wing of the head, half of it, middle to tip: how far out, front edge,
// back edge, half thickness, height.
constexpr float hammerheadWing[][5]={
 {0,.918f,.690f,.050f,.030f},{.030f,.930f,.690f,.049f,.030f},{.062f,.944f,.696f,.046f,.030f},{.095f,.943f,.712f,.041f,.031f},
 {.125f,.930f,.732f,.036f,.032f},{.148f,.916f,.744f,.032f,.033f},{.172f,.922f,.750f,.030f,.034f},{.205f,.922f,.750f,.027f,.036f},
 {.240f,.908f,.747f,.025f,.038f},{.268f,.889f,.742f,.024f,.039f},{.284f,.876f,.739f,.024f,.040f},{.302f,.881f,.735f,.026f,.041f},
 {.326f,.872f,.734f,.030f,.042f},{.341f,.850f,.746f,.025f,.042f}};
void draw28(const Call &a){
 Beast b=loose(a);
 b.idle.blink=1; // It doesn't blink.
 static constexpr Station body[]={
  {-.95f,.034f,.022f,.028f,.026f},{-.86f,.026f,.034f,.038f,.036f},{-.74f,.016f,.050f,.056f,.054f},{-.55f,.006f,.084f,.100f,.096f},
  {-.30f,0,.130f,.158f,.148f},{-.05f,0,.162f,.198f,.176f},{.14f,0,.172f,.209f,.184f},{.32f,.002f,.164f,.192f,.172f},
  {.46f,.008f,.148f,.158f,.146f},{.58f,.014f,.130f,.120f,.106f},{.68f,.022f,.112f,.084f,.066f},{.77f,.028f,.092f,.058f,.044f},
  {.85f,.030f,.060f,.034f,.028f},{.90f,.030f,.020f,.012f,.012f}};
 const bool male=a.self.male();const float young=1-a.self.grown,cow=male?0:a.self.grown;
 const float yaw=a.mounted||foldBody>0?0:.30f*encounter::gaze(a.x,a.y,a.heading,a.id).angle;
 const float tempo=a.phase*3.1f,own=TAU*b.idle.seed;
 const float phase=tempo+.28f*sin1(tempo*.56f),alive=1-foldBody;
 // Its head swings against the tail, and wide when it feeds.
 const float swing=alive*(.15f*sin1(phase+2.2f+.30f*sin1(T*.83f+own))+.10f*b.eat*sin1(3.1f*T+own));
 Fish f(b,body,14,{phase,.92f,.20f*(1+.15f*b.move.gallop)*(1-.4f*b.rest),.16f,3.0f,false,mx(-.28f,mn(.28f,yaw))+swing},
  1-.12f*young+.07f*cow,1-.03f*young,1-.10f*young+.10f*cow);
 const V back=rgb(0x5b574c),flank=rgb(0x8b8471),white=rgb(0xf2efe5),dusk=rgb(0x3b3a36),gum=rgb(0xa58884),slot=rgb(0x37352f),ivory=rgb(0xfffdf2);
 const V gape=b.far?rgb(0xb3aaa4):b.near?rgb(0x55333a):rgb(0x85706c);
 auto grey=[&](float x,float y,float z,float top){return mix(flank,back,sm(-.05f,.80f,top))*(.94f+.12f*blot(x,y,z,.12f));};
 auto seam=[&](float x){
  return -.20f-.12f*sm(.45f,.75f,x)+.16f*sm(-.15f,-.42f,x)-.25f*sm(-.45f,-.80f,x)+(.03f*sin1(17*x+own)+.02f*sin1(31*x+2.3f*own))*sm(.8f,.5f,x);
 };
 f.skin([&](const Spot &s){
  if(s.top>seam(s.x))return grey(s.x,s.y,s.z,s.top);
  if(s.x>.60f&&s.top<-.5f&&sq((s.x-.62f)/.125f)+sq(s.y/.088f)<.95f)return gape;
  return white*(.96f+.05f*blot(s.x,s.y,s.z,.13f));
 },34,22,seam);
 {
  FishFrame head(f,.76f);
  // The wing: one skin from tip to tip. Far away it takes fewer rows.
  static constexpr int few[]={0,2,5,7,10,12,13},least[]={0,2,7,13},herd[]={0,6,13};
  const int half=b.near?13:crowdLOD>1?2:b.far||crowdLOD?3:6,h=b.close?7:b.near?5:crowdLOD?2:3;
  open(2*h);sleeve.sides=2*h;
  for(int r=-half;r<=half;r++){
   const int i=r<0?-r:r;const float *w=hammerheadWing[half==13?i:half==6?few[i]:half==3?least[i]:herd[i]];
   const float y=(r<0?1:-1)*w[0]*(1-.03f*young),thick=w[3],mid=.5f*(w[1]+w[2]),chord=.5f*(w[1]-w[2]);
   for(int e=0;e<=2*h;e++){
    // Grey above and white below, with two rows close together between them.
    const int q=e%(2*h);
    const float g=q<h?mix(-.10f,PI+.10f,float(q)/(h-1)):mix(PI+.16f,TAU-.16f,float(q-h)/(h-1)),c=cos1(g),t=sin1(g);
    const float x=mid+chord*c,z=w[4]+thick*t*(.80f+.30f*c);
    sleeve.p[r+half][e]=pos(x,y,z);sleeve.at[r+half][e]={.5f+.5f*r/half,x,y,z,c,t};
   }
   sleeve.n++;
  }
  stitch([&](const Spot &s){return s.top>-.13f?mix(grey(s.x,s.y,s.z,.45f+.4f*s.top),flank,.35f*sm(.6f,1.f,s.side)):white*.98f;});
  // The mouth: a small arc behind the wing.
  const float bite=encounter::drinking?0:b.eat*(.62f+.38f*sin1(5.1f*T+own)),gap=.002f+.34f*bite+.010f*b.idle.breath;
  Station jaw[]={{.50f,-.062f,.092f,.040f,.078f},{.58f,-.060f,.092f,.032f,.058f},{.65f,-.052f,.076f,.018f,.040f},{.70f,-.044f,.052f,.010f,.027f},{.735f,-.038f,.016f,.006f,.012f}};
  for(Station &s:jaw)s.z-=mx(0,s.x-.54f)*gap;
  if(crowdLOD<2)shell(b,jaw,5,[&](const Spot &s){return s.x>.60f&&s.top>.35f?gape:white*.98f;},9,14);
  if(b.near)for(int j=-1;j<=1;j+=2){
   auto lip=[&](float e){
    const float c=cos1(e*PI*.5f),s=sin1(e*PI*.5f),x=.612f+.132f*s,y=.078f*c;
    return pos(x,j*y,f.middle(x)-f.below(x)*root(mx(0,1-sq(mn(.98f,y/f.width(x))))));
   };
   for(int i=0;i<4;i++)rod(lip(i*.25f),lip(i*.25f+.25f),b.k*.005f,b.k*.005f,gum,4);
   if(b.close)for(int i=0;i<6;i++){const V p=lip((i+.6f)/6);rod(p,p-axisZ*.012f,b.k*.0045f,0,ivory,3);}
   // A nostril by each eye, on the front edge.
   oval(pos(.880f,j*.284f,.036f),{.008f,.016f,.007f},slot,5);
  }
  // Eyes in the ends of the wing: a pale ring, a black middle, a wet shine.
  if(crowdLOD<2)for(int j=-1;j<=1;j+=2){
   const float r=.023f*(1+.22f*young),y=.349f*(1-.03f*young);
   if(!b.near){oval(pos(.803f,j*y,.042f),{r*.9f,.015f,r*.9f},anatomy::ink,5);continue;}
   oval(pos(.803f,j*y,.042f),{r,.0125f,r},rgb(0xa8935a),b.close?10:7);
   oval(pos(.803f,j*(y+.003f),.042f),{r*.68f,.0125f,r*.74f},rgb(0x14130f),b.close?9:6);
   oval(pos(.803f+r*.25f,j*(y+.012f),.042f+r*.32f),{r*.17f,.004f,r*.17f},rgb(0xffffff),4);
  }
 }
 if(!b.far)for(int j=-1;j<=1;j+=2)for(int i=0;i<5;i++)
  f.slit(.375f+.034f*i,.34f-.02f*i,-.50f,j,.0045f+.0010f*b.idle.breath,slot,.014f,.012f);
 const bool all=crowdLOD<2; // The small fins don't show in a crowd.
 for(int j=-1;j<=1;j+=2){
  // Short pectorals, grey above, white below with a dusky tip.
  const float trim=.022f*sin1(f.s.phase*.5f+.5f*j)+.010f*b.idle.breath-.03f*b.rest;
  f.fin({{.36f,.12f,-.095f},{.25f,.30f,-.135f},{.00f,.455f,-.205f},{.10f,.28f,-.150f},{.13f,.11f,-.110f},.020f,{0,0,trim}},j,[&](const Spot &s){
   if(s.top>.01f)return mix(grey(s.x,s.y,s.z,.35f),back,.5f*sm(.5f,1.f,s.u));
   return mix(white,dusk,sm(.74f,.90f,s.u));
  },9,10);
  if(all)f.fin({{-.28f,.05f,-.095f},{-.35f,.10f,-.145f},{-.42f,.125f,-.170f},{-.41f,.08f,-.135f},{-.41f,.035f,-.085f},.011f},j,[&](const Spot &s){return s.top>0?mix(flank,white,.25f):white;},5,8);
  if(male&&a.self.grown>.6f&&b.near)rod(f.place({-.36f,j*.026f,-.112f}),f.place({-.49f,j*.026f,-.112f}),b.k*.013f,b.k*.008f,white*.86f,5);
 }
 // With a rider the tall fin stands behind the saddle.
 const float e=a.mounted?-.42f:0,g=a.mounted?-.055f:0,tall=.60f-.03f*young;
 auto dark=[&](const Spot &s){return mix(grey(s.x,s.y,s.z,.6f),back*.85f,.5f*sm(.55f,1.f,s.u)+.25f*sm(-.2f,-1.f,s.side));};
 f.fin({{.30f+e,0,.15f+g},{.15f+e,0,.45f+g},{-.08f+e,0,tall+g},{.01f+e,0,.36f+g},{-.02f+e,0,.16f+g},.024f,f.drag(-.1f+e,.3f)},1,dark,10,10);
 // The second is low, with a long loose end behind.
 if(all){
 f.fin({{-.56f,0,.075f},{-.62f,0,.140f},{-.70f,0,.138f},{-.67f,0,.105f},{-.68f,0,.055f},.009f},1,dark,4,6);
 f.fin({{-.64f,0,.070f},{-.70f,0,.092f},{-.79f,0,.090f},{-.72f,0,.070f},{-.70f,0,.050f},.007f},1,dark,3,6);
 f.fin({{-.54f,0,-.065f},{-.62f,0,-.140f},{-.71f,0,-.150f},{-.66f,0,-.095f},{-.70f,0,-.030f},.009f},1,[&](const Spot &){return mix(flank,white,.45f);},4,6);
 }
 // The tail: a long upper lobe with a notch near its tip, and a short lower one.
 const V trail=f.drag(-1.0f,.42f);
 f.fin({{-.80f,0,.050f},{-1.00f,0,.17f},{-1.42f,0,.47f},{-1.12f,0,.15f},{-.985f,0,.000f},.024f,trail},1,dark,10,10);
 const float o=trail.y*.52f; // The blade has already swung this far where the small lobe leaves it.
 if(all)f.fin({{-1.22f,o,.325f},{-1.32f,o,.410f},{-1.372f,o,.378f},{-1.30f,o,.322f},{-1.235f,o,.282f},.007f,trail*.34f},1,dark,4,6);
 f.fin({{-.82f,0,.030f},{-.94f,0,-.10f},{-1.09f,0,-.235f},{-1.01f,0,-.08f},{-.99f,0,.050f},.022f,trail*.7f},1,dark,7,10);
 bonds::band(f.place({.13f,0,0}),f.place({.39f,0,0}),.212f*b.k,b.k,.54f);
}
}
