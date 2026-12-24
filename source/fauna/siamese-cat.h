#pragma once
// Siamese cat. Long and tubular on fine legs, with a wedge of a head that runs
// straight out into very large ears, slanted blue eyes, and dark points on a
// cream coat. Kittens are nearly white and only smudged at the tips.
#include "tabby-cat.h"
namespace beasts {
void draw106(const Call &a){
 const bool kitten=a.self.young(),tom=a.self.male()&&!kitten;
 Station body[]={
  {-.520f,.572f,.024f,.028f,.034f},{-.500f,.571f,.050f,.052f,.066f},{-.455f,.566f,.078f,.080f,.102f},{-.335f,.560f,.098f,.098f,.138f},{-.170f,.555f,.090f,.100f,.112f},
  {.020f,.548f,.091f,.104f,.118f},{.200f,.545f,.097f,.115f,.142f},{.310f,.562f,.088f,.108f,.132f},
  {.385f,.622f,.072f,.088f,.102f},{.442f,.697f,.064f,.072f,.082f},{.480f,.765f,.061f,.062f,.068f}};
 Plan plan={body,8,11,
  {-.325f,.044f,.565f,.224f,.246f,.158f,.42f,{.070f,.045f,.024f,.021f,.025f},1.42f,-.010f},
  {.245f,.045f,.530f,.204f,.214f,.120f,.0f,{.044f,.032f,.024f,.022f,.026f},1.20f,-.010f},
  Way::Paw,1.f,.12f,.20f,.95f,.05f};
 if(kitten){
  // Short in the back and round in the belly, all head and ears.
  static constexpr Station little[]={
   {-.418f,.536f,.024f,.028f,.036f},{-.400f,.535f,.052f,.054f,.072f},{-.360f,.531f,.080f,.082f,.110f},{-.275f,.522f,.101f,.102f,.152f},{-.140f,.512f,.108f,.108f,.166f},
   {.020f,.506f,.108f,.112f,.164f},{.145f,.508f,.103f,.118f,.158f},{.240f,.530f,.092f,.112f,.138f},
   {.305f,.585f,.079f,.096f,.112f},{.350f,.645f,.073f,.080f,.092f},{.380f,.700f,.070f,.068f,.076f}};
  for(int i=0;i<11;i++)body[i]=little[i];
  plan.hind={-.250f,.046f,.530f,.208f,.228f,.146f,.40f,{.072f,.049f,.029f,.026f,.030f},1.38f,-.004f};
  plan.fore={.190f,.047f,.500f,.194f,.204f,.114f,.0f,{.047f,.036f,.029f,.027f,.031f},1.20f,-.004f};
  plan.headLength=.21f;
 }else if(tom)for(int i=7;i<11;i++)body[i].w*=1.10f;
 Beast b=begin(106,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 const float calm=1-b.move.go;
 // Walking, it sets its feet nearly in one line.
 if(!b.far){plan.hind.splay-=.006f*b.move.go;plan.fore.splay-=.008f*b.move.go;}
 else for(int i=0;i<2;i++){Leg *l=i?&plan.fore:&plan.hind;l->r[0]*=.62f;l->r[1]*=1.10f;l->r[2]*=1.15f;l->r[3]*=1.15f;l->deep=1.45f;}
 // Lying down, the knee folds low against the flank.
 {Leg &l=plan.hind;const float f=b.rest;l.upper*=1-.32f*f;l.middle*=1-.26f*f;l.y*=1-.80f*f;l.r[0]*=1-.40f*f;l.r[1]*=1-.30f*f;l.deep*=1-.25f*f;}
 // Now and then a slow blink.
 b.idle.blink=mn(b.idle.blink,1-.92f*calm*sm(.90f,.985f,sin1(T*.55f+TAU*b.idle.seed)));
 const V cream=kitten?rgb(0xfaf0e0):rgb(0xf3e4cb),fawn=kitten?rgb(0xf3e8d8):rgb(0xd2b38c),seal=kitten?rgb(0xa88d7b):rgb(0x3b2821);
 auto coat=[&](const Spot &s){
  // Warm along the back and over the haunches, palest on chest and belly.
  const float back=edge(-.25f,1.f,s.top+.8f*(blot(s.x,s.y*.6f,s.z,.16f)-.5f));
  return mix(cream,fawn,(.78f*back+.20f*edge(.25f,.0f,s.u))*edge(1.05f,.70f,s.u));
 };
 const bool close=b.close,near=b.near;b.close=false;
 hide(b,a.x,a.y,a.heading,a.id,coat);
 b.close=close;
 legs(b,coat,[&](const Spot &s,int i,int){
  const V c=s.u<.45f?mix(coat(onTrunk(b,s)),mix(cream,fawn,.30f),edge(.14f,.40f,s.u)):mix(cream,fawn,.30f);
  return mix(c,seal,edge(i>0?.46f:.42f,.90f,s.u+.03f*s.top));
 },[&](int,int,const Leg &l){tabbycatPaw(b,l,seal,.96f);});
 if(near)for(int j=-1;j<=1;j+=2){
  // A round haunch closes over the folded knee. Standing, it is shut away inside.
  const float f=mx(.01f,b.rest),x=plan.hind.x+.012f,z=plan.hind.z-.035f;const V o=origin;
  const Station egg[]={{-.105f*f,-.010f*f,.018f*f,.030f*f,.030f*f},{-.070f*f,0,.066f*f,.076f*f,.070f*f},{.0f,0,.076f*f,.096f*f,.088f*f},{.070f*f,-.012f*f,.050f*f,.070f*f,.066f*f},{.108f*f,-.022f*f,.018f*f,.028f*f,.028f*f}};
  origin=trunk(b,x,z)+axisY*(j*.092f*f);
  shell(b,egg,5,[&](const Spot &s){return coat(onTrunk(b,Spot{0,x+s.x,float(j),z+s.z,0,0}));},6,9);
  origin=o;
 }
 // Straight up when it trots along, a slack whip when it strolls.
 b.near=!b.far;
 tabbycatTail(b,kitten?.50f:.80f,kitten?.025f:.024f,kitten?.015f:.0125f,mx((kitten?1.f:.92f)*calm,.95f*sm(.02f,.22f,b.move.trot)),[&](const Spot &s){
  return mix(mix(cream,fawn,.6f),seal,edge(-.02f,.24f,s.u));
 });
 b.near=near;
 {
  Head head(b);const float w=tom?1.07f:1.f,size=kitten?1.16f:1.04f,whole=b.k;
  axisX=axisX*size;axisY=axisY*size;axisZ=axisZ*size;b.k*=size;
  const Station skull[]={{-.100f,.004f,.046f,.050f,.052f},{-.066f,.010f,.078f*w,.076f,.076f},{-.012f,.014f,.100f*w,.092f,.088f},{.042f,.008f,.098f*w,.084f,.088f},
   {.088f,-.008f,.084f*w,.066f,.082f},{.122f,-.026f,.065f,.047f,.068f},{.150f,-.040f,.051f,.034f,.052f},{.170f,-.049f,.041f,.027f,.040f},{.182f,-.053f,.026f,.018f,.026f}};
  shell(b,skull,9,[&](const Spot &s){
   // The mask is darkest on the muzzle and fades over brow and cheek, with
   // two faint lines that reach up to the ears.
   const float y=ab(s.y),trace=.35f*edge(.030f,.010f,ab(y-.055f))*edge(.02f,.06f,s.z);
   const float mask=mx(edge(kitten?.10f:.015f,kitten?.20f:.115f,s.x+.25f*mx(0,-s.z)-.35f*mx(0,y-.050f)),trace*edge(-.06f,.02f,s.x));
   return mix(mix(cream,fawn,.22f),seal,mask);
  },13,20);
  if(b.near){
   for(int j=-1;j<=1;j+=2)oval(pos(.162f,j*.022f,-.064f),{.028f,.028f,.021f},seal*1.10f,b.close?7:6);
   oval(pos(.153f,0,-.085f),{.024f,.024f,.016f},seal,6);
   if(b.close){
    const V dark=seal*.45f;
    line(b,{.189f,.0005f,-.052f},{.191f,.001f,-.069f},.0016f,dark);
    line(b,{.191f,.001f,-.069f},{.184f,.018f,-.077f},.0018f,dark);
    line(b,{.184f,.018f,-.077f},{.166f,.038f,-.075f},.0016f,dark);
   }
  }
  const V blue=kitten?rgb(0x78abe6):rgb(0x3a80e6);
  if(b.near)almond(b,{.093f,.047f,.004f},.036f,blue,mix(seal,cream,kitten?.45f:.08f),.76f,.36f,.27f);
  else if(!b.far)for(int j=-1;j<=1;j+=2)oval(pos(.107f,j*.056f,.006f),{.016f,.013f,.014f},blue*.65f,5);
  nose(b,.183f,-.046f,.0150f,.0108f,kitten?rgb(0xb98a80):rgb(0x2c1c19),.5f);
  whiskers(b,.172f,.041f,-.062f,.15f,rgb(0xfffaf0));
  tabbycatEar(b,{-.010f,.070f,.050f},{-.028f,.168f,kitten?.200f:.222f},.075f,seal,mix(seal,rgb(0xd99a8c),.62f),mix(cream,seal,.35f));
  b.k=whole;
 }
 sexed(b,-.445f,.490f,.45f,mix(cream,fawn,.6f));
}
}
