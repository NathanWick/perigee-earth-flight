#pragma once
#include "bison.h"
#include "polar-bear.h"
// Rocky Mountain goat. A deep narrow body under a thick cream coat, a hump of
// long hair over the shoulders, woolly breeches above slim legs, a long face
// with a beard, and short black horns on both sexes.
namespace beasts {
void draw118(const Call &a){
 const bool kid=a.self.young(),billy=a.self.male()&&!kid;
 Station body[]={
  // x, z, half width, up, down
  {-.500f,.640f,.055f,.060f,.110f},{-.440f,.650f,.125f,.150f,.190f},{-.300f,.655f,.166f,.208f,.225f},{-.080f,.645f,.180f,.245f,.245f},
  {.100f,.645f,.182f,.288f,.262f},{.230f,.665f,.174f,.323f,.283f},{.350f,.702f,.148f,.256f,.275f},
  // neck
  {.470f,.762f,.122f,.172f,.215f},{.570f,.828f,.100f,.124f,.158f},{.640f,.870f,.082f,.085f,.115f}};
 if(!billy)for(Station &s:body){
  const float f=sm(-.10f,.23f,s.x);
  s.w*=kid?.84f:.94f;s.up*=mix(1,kid?.80f:.94f,f);s.down*=kid?mix(.86f,.76f,f):.96f;
  if(kid){s.x*=.80f;if(s.x>.30f)s.z+=.02f;}
 }
 const float slim=kid?.80f:billy?1:.94f;
 Leg hind{-.310f,.092f,.640f,.250f,.255f,.180f,.16f,{.108f*slim,.088f*slim,.041f,.029f,.034f},1.55f};
 Leg fore{.215f,.096f,.600f,.235f,.235f,.165f,.0f,{.104f*slim,.084f*slim,.043f,.031f,.035f},1.45f};
 if(kid){hind.x*=.8f;fore.x*=.8f;hind.y=fore.y=.080f;}
 const Plan plan{body,7,10,hind,fore,Way::Hoof,.40f,.58f,kid?.27f:.32f,1.25f,.22f};
 Beast b=begin(118,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 // On rock it keeps each foot down for longer. It gallops in short high bounds.
 const float step=mix(mix(1.09f,1,b.move.trot),.80f,b.move.gallop);
 b.move.duty*=step;b.move.sweep*=step;
 b.bob+=b.ride*.035f*b.move.wave(1,.80f)*b.move.gallop;b.pitch*=1.25f;
 const V cream=kid?rgb(0xeeeae0):rgb(0xe8e1d0),warm=kid?rgb(0xe2d8c3):rgb(0xd6c6a4),shade=rgb(0xaaa89f),black=rgb(0x1b191c);
 auto coat=[&](const Spot &s){
  const float n=blot(s.x,s.y,s.z,.10f)-.5f;
  V c=mix(cream,warm,(billy?.60f:.38f)*edge(.60f,-.30f,s.top+.8f*n)*edge(.40f,-.45f,s.x+.4f*n));
  const float beside=edge(.20f,.08f,mn(ab(s.x-plan.hind.x),ab(s.x-plan.fore.x)))*edge(-.85f,-.45f,s.top);
  c=mix(c,shade,(.66f-.42f*beside)*edge(.0f,-.95f,s.top+.4f*n));
  // The hollow behind the shoulder and the side of the neck.
  c=mix(c,shade,.24f*edge(.13f,.0f,ab(s.x-.02f))*edge(.75f,.2f,s.top)*edge(-.7f,-.2f,s.top));
  return c*(.95f+.07f*blot(s.x,s.y,s.z,.05f));
 };
 const bool close=b.close;
 b.close=false;hide(b,a.x,a.y,a.heading,a.id,coat);
 const float hang=1-.75f*b.rest,size=kid?.62f:1;
 // A ridge of long hair stands from the nape over the hump to the loin.
 V crest[24];float at[24];int crests=0;
 for(int r=2;r<sleeve.n-1&&crests<24;r++){crest[crests]=sleeve.p[r][sleeve.sides/4];at[crests++]=sleeve.at[r][0].x;}
 if(b.near){
  const auto top=[&](const Spot &s){return s.top<-.88f?V{-1,0,0}:coat(s);};
  polarBearFur(b,1,sleeve.n-2,-1,.095f*size,close?.024f:.038f,.16f,.65f,top,close);
  // The longest hair hangs from the flanks, the chest and the throat.
  polarBearFur(b,2,sleeve.n-2,-1,.155f*size*hang,close?.027f:.040f,.16f,2.2f*hang,[&](const Spot &s){
   return s.top>.12f||s.top<-.80f?V{-1,0,0}:coat(s)*.97f;},close);
 }
 if(!b.far)for(int i=1;i<crests;i++){
  const float h=edge(-.40f,.05f,at[i])*(billy?1:.75f)*size;
  const V back=norm(crest[i-1]-crest[i]);
  // Less of it where the neck already climbs to the hump.
  const float up=mx(-.2f,.30f+.50f*h-1.5f*mx(0,dot(back,axisZ)/b.k)),v=rand1(U(i*7));
  {
   bisonTuft(crest[i]-axisZ*.018f+axisY*(.022f*(v-.5f)),back+axisZ*(up/b.k),back-axisZ*(.25f/b.k),(.125f+.060f*h)*(.8f+.4f*v),.036f,cream*(.96f+.06f*v));
  }
 }
 auto limb=[&](const Spot &s,int i,int j){
  V c=mix(cream,warm,(i<0?.34f:.20f)*edge(.70f,.15f,s.u));
  c=mix(c,shade,.48f*edge(.0f,-.9f,s.side*j)*edge(.95f,.4f,s.u));
  // Shade under the edge of the breeches.
  c=mix(c,shade,.45f*edge(.52f,.64f,s.u)*edge(.86f,.70f,s.u));
  return c*(.92f+.12f*blot(s.x,s.y,s.z,.05f));
 };
 bool furred=false;b.legSides=close?8:b.near?6:b.far?4:6;
 legs(b,coat,[&](const Spot &s,int i,int j){
  // The breeches get their hair while the skin of the thigh is still there.
  if(!furred&&!b.far){
   furred=true;const int n=sleeve.n;
   auto hair=[&](const Spot &q){return mix(coat(onTrunk(b,q)),limb(q,i,j),sm(.06f,.24f,q.u));};
   if(b.near)polarBearFur(b,2,n-3,1,.085f*size*(1-.5f*b.rest),close?.032f:.036f,.16f,.45f,[&](const Spot &q){return q.side*j<-.45f?V{-1,0,0}:hair(q);});
   polarBearFur(b,n-(b.near?5:4),n-(b.near?3:2),1,.135f*size*(1-.5f*b.rest),close?.025f:.036f,.24f,.5f*hang,hair,b.near);
  }
  return limb(s,i,j);
 },[&](int,int,const Leg &l){b.close=close;furred=false;hoof(b,l,true,black,mix(cream,shade,.6f),1.08f);b.close=false;});
 const V tip=tail(b,{kid?.07f:.09f,-.75f,-.35f,.034f,.026f,.5f,.16f,2.4f},coat);
 if(b.near)for(int i=-1;i<=1;i++)bisonTuft(tip+axisX*(.035f)+axisY*(.012f*i),axisX*-.6f-axisZ+axisY*(.25f*i),axisZ*-1.f,.085f*size,.026f,cream*.94f);
 b.close=close;
 {
  Head head(b);
  // Long and narrow with a straight profile. A kid's is short and round.
  Station skull[]={{-.095f,.000f,.062f,.066f,.078f},{-.035f,.012f,.080f,.084f,.092f},{.045f,.012f,.080f,.078f,.094f},{.115f,-.002f,.064f,.062f,.084f},
   {.195f,-.014f,.050f,.052f,.064f},{.265f,-.020f,.047f,.045f,.052f},{.315f,-.023f,.042f,.037f,.044f},{.335f,-.024f,.027f,.025f,.030f}};
  const float g=kid?1.14f:billy?1.08f:1.03f;
  auto along=[&](float x){return g*(kid&&x>.05f?.05f+(x-.05f)*.60f:x);};
  for(Station &s:skull){const float up=kid?mix(1.14f,1,sm(.05f,.20f,s.x)):1;s.x=along(s.x);s.z*=g;s.w*=g*up;s.up*=g*up;s.down*=g;}
  auto mask=[&](const Spot &s){
   V c=mix(cream,shade,.50f*edge(-.10f,-.9f,s.top));
   c=mix(c,warm,.35f*edge(along(.10f),along(.22f),s.x));
   c=mix(c,shade*.80f,.55f*edge(along(.285f),along(.33f),s.x));
   return c*(.94f+.09f*blot(s.x,s.y,s.z,.04f));
  };
  shell(b,skull,8,mask,14,14);
  if(close)polarBearFur(b,1,4,-1,.060f*size,.018f,.20f,.30f,mask,true);
  const V lid=mix(cream,rgb(0x5a514b),.30f);
  almond(b,{along(.088f),g*(kid?.0640f:.0600f),g*.026f},kid?.030f:.0255f,rgb(0x4a2a15),lid,.32f,.66f,.12f);
  nose(b,along(.328f),-.014f*g,.030f*g,.023f*g,black,.5f);
  // Black lips.
  const V lips[]={{.334f,.010f,-.049f},{.312f,.034f,-.044f},{.265f,.041f,-.044f},{.205f,.042f,-.046f}};
  for(int i=0;i<3;i++){const V p=lips[i],q=lips[i+1];line(b,{along(p.x),p.y*g,p.z*g},{along(q.x),q.y*g,q.z*g},i<2?.0052f:.0042f,black);}
  ear(b,{-.045f*g,.066f*g,.050f*g},{-.090f*g,.165f*g,.094f*g},.027f,cream,rgb(0xcdb9a8),0,.35f,.55f);
  const float h=b.headAngle;const V down=axisX*sin1(h)-axisZ*cos1(h),behind=axisX*-cos1(h)-axisZ*sin1(h);
  if(!kid){
   // The beard runs from the chin back along the jaw.
   const V fall=norm(down*(1-.75f*b.eat)+behind*(.18f+1.0f*b.eat));const float len=(billy?.170f:.125f)*(1-.4f*b.eat);
   const int n=close?7:b.near?6:b.far?1:3;
   // One soft mass with a ragged edge.
   if(b.near){
    const V p=pos(along(.170f),0,-.035f),c[]={p,p+fall*(.35f*len*b.k),p+fall*(.72f*len*b.k),p+fall*(1.12f*len*b.k)};const float w[]={.038f,.037f,.027f,.004f};
    hose(c,w,4,[&](const Spot &s){return mix(cream,warm,.45f)*(.98f-.12f*s.u);},close?8:6,2.1f,behind);
   }
   for(int i=0;i<n;i++){
    const float u=n>1?float(i)/(n-1):.6f,s=float(i%3-1);
    bisonTuft(pos(along(.105f+.145f*u),s*.024f,-.070f+.020f*u),fall+axisY*(.12f*s),fall+behind*.2f,len*(1.02f-1.3f*sq(u-.6f)),b.near?.027f:.045f,mix(cream,warm,.45f)*(.92f+.03f*(i%3)));
   }
  }
  // Slim black horns that rise from the crown and bend back a little.
  const float len=kid?.045f:mn(.25f,mx(.10f,.88f*a.self.horn/mx(.05f,a.k))),r=kid?.013f:billy?.023f:.017f;
  const int n=close?8:b.near?6:3;
  for(int j=-1;j<=1;j+=2){
   V p[8];float w[8];p[0]=pos(-.022f,j*.034f*g,.072f*g);w[0]=r;
   for(int i=1;i<n;i++){
    const float v=(i-.5f)/(n-1),q=1.95f+.85f*v;
    p[i]=p[i-1]+(axisX*cos1(q)+axisZ*sin1(q)+axisY*(j*(.10f+.16f*v)))*((len+(kid?.02f:.03f))/(n-1));w[i]=r*(1-.90f*sq(float(i)/(n-1)));
   }
   hose(p,w,n,[&](const Spot &s){return mix(rgb(0x3b3532),black,edge(.1f,.5f,s.u));},close?7:b.near?6:4);
  }
 }
 sexed(b,-.37f,.46f,.4f,mix(cream,shade,.8f));
}
}
