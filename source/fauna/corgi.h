#pragma once
#include "siberian-husky.h"
// Pembroke Welsh corgi. A long, deep body on very short legs, a foxy head with
// a flat skull and big round-tipped ears, white below and pale trousers behind.
namespace beasts {
void draw103(const Call &a){
 const float pup=1-sm(.10f,.34f,a.self.age),heft=mix(a.self.male()?1.f:.93f,.95f,pup),low=.055f*pup;
 static constexpr Station grown[]={
  {-.505f,.425f,.092f,.078f,.115f},{-.450f,.424f,.152f,.118f,.178f},{-.340f,.424f,.178f,.128f,.232f},{-.120f,.420f,.168f,.126f,.246f},
  {.110f,.414f,.176f,.136f,.276f},{.285f,.420f,.178f,.142f,.278f},
  {.350f,.468f,.172f,.144f,.226f},{.402f,.522f,.160f,.136f,.184f},{.450f,.576f,.148f,.120f,.162f},{.492f,.622f,.130f,.112f,.134f}};
 Station body[10];
 for(int i=0;i<10;i++){
  body[i]=grown[i];body[i].z-=low;
  const float n=i>5?1:i==5?.5f:0,f=mix(1,heft,n);
  body[i].w*=f*(1+.04f*pup);body[i].up*=f;body[i].down*=f*(1-.14f*pup);
  body[i].x*=1-.20f*pup;
 }
 const float hs=(.42f-low)/.42f,fs=(.385f-low)/.385f,bone=1+.10f*pup;
 Plan plan={body,6,10,
  {-.335f*(1-.2f*pup),.092f,.42f-low,.165f*hs,.170f*hs,.118f*hs,.20f,{.112f,.074f*bone,.044f*bone,.037f*bone,.040f*bone},1.40f},
  {.225f*(1-.2f*pup),.098f,.385f-low,.150f*fs,.155f*fs,.105f*fs,0,{.088f,.060f*bone,.046f*bone,.041f*bone,.041f*bone},1.45f},
  Way::Paw,.50f,.12f,mix(.262f,.205f,pup),1.0f};
 // The whole trunk swings with its quick steps, the rump most of all.
 plan.wriggle=.032f;
 Beast b=begin(103,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 b.bob+=.012f*b.ride*b.move.wave(2,.62f)*b.move.trot*(1-b.move.gallop);
 for(int i=6;i<10;i++){const float f=sq((i-5)*.25f)*(b.move.go*.3f+b.move.gallop*.7f);body[i].z-=.055f*f;body[i].x+=.020f*f;}
 if(b.close)b.legSides=7;
 if(!b.near){plan.hind.r[0]*=.80f;plan.hind.y*=.88f;plan.fore.r[0]*=.72f;plan.fore.y*=.78f;}
 plan.hind.r[0]*=1-.38f*b.rest;plan.hind.y*=1-.60f*b.rest;
 // From pale fawn to deep red, each its own.
 const float s0=b.idle.seed;
 const V red=mix(mix(rgb(0xc47635),rgb(0xb9602a),s0),rgb(0xb27a48),.45f*pup),deep=mix(red,rgb(0x7e3f1c),.42f),
  cream=rgb(0xe2bd8c),white=rgb(0xebe4d8),black=rgb(0x1d191a);
 auto coat=[&](const Spot &s){
  const float x=s.x/(1-.20f*pup),t=s.top+.30f*(blot(s.x*.7f,s.y,s.z,.07f)-.5f);
  V c=mix(red,deep,.55f*edge(.35f,.95f,t));
  c=mix(c,cream,.35f*edge(.05f,-.45f,t));
  // A paler band behind the shoulders, and pale trousers.
  c=mix(c,cream,.28f*edge(.02f,.10f,x)*edge(.22f,.13f,x)*edge(-.2f,.4f,t));
  c=mix(c,cream*1.04f,.85f*edge(-.40f,-.485f,x-.05f*t)*edge(.75f,.2f,t));
  // White belly, and a bib that widens up the front of the neck.
  c=mix(c,white,edge(-.52f,-.78f,t));
  c=mix(c,white,edge(.24f,.36f,x)*edge(-.02f-.9f*mx(0,.47f-x),-.34f-.9f*mx(0,.47f-x),t));
  return c*(.93f+.14f*blot(s.x*.5f,s.y,s.z,.05f,3));
 };
 const float dine=bonds::active?sat(bonds::active[11]):feeding;
 for(int i=5;i<8;i++)body[i].down*=1-(i==6?.30f:.22f)*dine;
 const bool closeUp=b.close;b.close=false;hide(b,a.x,a.y,a.heading,a.id,coat);b.close=closeUp;
 if(b.near){
  huskySkin(b);const float f=(1-.30f*pup)*heft;const bool c=b.close;
  huskyTufts(.70f,.985f,c?4:3,c?8:6,.25f,1,-1,.100f*f*(1-.35f*b.eat),c?.036f:.054f,.015f*f*(1-.6f*b.eat),coat,0,.9f*b.eat);
  huskyTufts(.16f,.62f,c?4:3,4,.25f,.66f,-1,.095f*f,c?.034f:.052f,.006f,coat,91);
  huskyTufts(.38f,.66f,c?3:1,3,.75f,.24f,-1,.085f*f,c?.034f:.044f,.008f,coat,37,.9f*b.eat);
  // The full rump.
  huskyTufts(.045f,.13f,c?3:2,c?7:6,.25f,1,-1,.085f*f,c?.036f:.052f,.020f*f,coat,53);
 }
 bool taken=false;
 auto limb=[&](const Spot &s,int i,int j){
  if(b.near&&!taken){greyWolfSkin.take(b);taken=true;}
  const float in=edge(.25f,-.45f,s.side*j);
  V c=mix(red,cream,i>0?.25f*edge(.1f,.3f,s.u):.80f*mx(edge(-.10f,-.75f,s.top),b.near?0:.35f));
  c=mix(c,white,mx(in,edge(i>0?.24f:.38f,i>0?.42f:.56f,s.u+(i>0?.05f:.09f)*s.top)));
  return c*(.95f+.10f*blot(s.x,s.y,s.z,.05f,3));
 };
 legs(b,coat,limb,[&](int i,int j,const Leg &l){
  greyWolfPaw(b,l,white,rgb(0x5a4a42));
  if(!b.near)return;
  auto paint=[&](const Spot &s){return limb(s,i,j);};
  const int h=greyWolfSkin.n-2;
  for(int q=0;q<2;q++)for(int e=0;e<2;e++){
   const float v=rand1(q*7+e*15+i+23),out=(e+.5f*(q&1))/2*.42f-.30f;
   greyWolfTuft(mix(i>0?.24f:.12f,i>0?.40f:.46f,float(q))*h+.4f*v,j>0?out:.5f-out,1,(i>0?.050f:.075f)*(1-.3f*pup)*(1-.6f*b.rest),b.close?.026f:.040f,.005f+.006f*v+(e||i>0?0:.010f),0,.95f+.10f*v,paint);
  }
  taken=false;
 });
 // Lying, the haunch is one soft bulge.
 if(b.rest>.02f)for(int j=-1;j<=1;j+=2)oval(trunk(b,plan.hind.x+.050f,.335f-low)+axisY*(j*.121f),{.170f*b.rest,.088f*b.rest,.135f*b.rest},red*.94f,b.close?12:7);
 // A stump of a tail, all fluff.
 auto stump=[&](const Spot &s){return mix(red,cream,edge(.35f,-.35f,s.top)*.9f);};
 tail(b,{.105f,.35f,.5f,.046f,.044f,.45f,.38f,9.f},stump);
 if(b.near){greyWolfSkin.take(b);huskyTufts(.15f,.75f,2,b.close?6:4,.25f,1,1,.050f,b.close?.026f:.036f,.012f,stump,61);}
 {
  Head head(b);
  // Flat and broad between the ears, full cheeks, a tapering muzzle.
  static constexpr Station dog[]={{-.100f,.004f,.094f,.064f,.092f},{-.032f,.018f,.140f,.086f,.114f},{.040f,.018f,.138f,.084f,.116f},{.090f,-.004f,.102f,.066f,.084f},{.124f,-.024f,.070f,.048f,.046f},{.164f,-.032f,.061f,.042f,.036f},{.200f,-.036f,.051f,.037f,.031f},{.222f,-.037f,.033f,.027f,.022f}};
  static constexpr Station cub[]={{-.108f,.004f,.098f,.086f,.098f},{-.036f,.022f,.152f,.116f,.126f},{.040f,.024f,.154f,.112f,.128f},{.090f,-.002f,.116f,.080f,.090f},{.120f,-.030f,.076f,.050f,.043f},{.146f,-.040f,.060f,.042f,.032f},{.167f,-.043f,.049f,.035f,.027f},{.180f,-.044f,.035f,.026f,.020f}};
  HuskyHead h;const float big=1.13f,broad=mix(a.self.male()?1.f:.95f,1,pup);
  for(int i=0;i<8;i++){
   const Station &p=dog[i],&q=cub[i];
   h.skull[i]={mix(p.x,q.x,pup),mix(p.z,q.z,pup),mix(p.w*broad,q.w,pup),mix(p.up,q.up,pup),mix(p.down,q.down,pup)};
   Station &e=h.skull[i];e.x*=big;e.z*=big;e.w*=big;e.up*=big;e.down*=big;
  }
  auto at=[&](V p,V q){return mix(p,q,pup)*big;};
  h.hinge=at({.092f,0,-.060f},{.088f,0,-.062f});h.jaw=big*mix(.114f,.080f,pup);h.jawWide=big*mix(.052f*broad,.054f,pup);h.jawDeep=big*mix(.034f,.029f,pup);
  h.eye=at({.086f,.063f*broad,.024f},{.092f,.074f,.014f});h.eyeR=mix(.0310f,.0345f,pup);
  h.nose=at({.224f,0,-.018f},{.182f,0,-.029f});h.lips=black;h.chin=white;
  auto face=[&](const Spot &s){
   const float y=ab(s.y)/big,x=s.x/big-.088f;
   V c=mix(red,deep,.35f*edge(.3f,.95f,s.top)*edge(.0f,-.06f,x));
   // White muzzle, lower cheeks and throat, and a blaze between the eyes.
   float w=edge(.030f,.062f,x-.10f*s.top+.02f);
   w=mx(w,edge(-.38f,-.62f,s.top-.8f*mx(0,x)));
   w=mx(w,edge(.034f,.010f,y-.10f*mx(0,x))*edge(-.115f,-.06f,x)*edge(.3f,.6f,s.top));
   return mix(c,white,w)*(.96f+.08f*blot(s.x,s.y,s.z,.04f));
  };
  // It smiles whenever its mouth isn't busy.
  const float smile=foldBody>0?0:mx(huskySmile(b),.56f*(1-b.eat)*(1-b.rest));
  if(!b.near)for(int i=4;i<8;i++)h.skull[i].down+=h.jawDeep*(i<7?.75f:.3f);
  shell(b,h.skull,8,face,10,24);
  if(b.near){
   greyWolfSkin.take(b);const GreyWolfSkin &m=greyWolfSkin;const int steps=b.close?8:4;
   // Lips that turn up at the corner, then the cheek fur.
   for(int j=-1;j<=1;j+=2){
    Corner A,B;
    for(int i=0;i<=steps;i++){
     const float u=float(i)/steps,q=mix(.985f,.60f,u)*(m.n-1),v=-.105f+.045f*sm(.55f,1,u),w=v-.050f*(1-.75f*u);
     auto on=[&](float e){e=j>0?e:.5f-e;const V o=m.out(q,e);return bead(m.at(q,e)+o*(b.k*.0018f),sheen(o,black));};
     const Corner C=on(v),D=on(w);
     if(i){soft(A,B,C);soft(B,D,C);}
     A=C;B=D;
    }
    huskyTufts(.12f,.34f,2,b.close?3:2,j>0?-.07f:.57f,.26f,-1,.070f*(1-.35f*pup)*heft,b.close?.027f:.036f,.014f,face,77);
   }
   huskyJaw(b,h,smile);
  }
  // Round, level eyes look kinder than a husky's slanting ones.
  almond(b,h.eye,h.eyeR,rgb(0x5e361d),red*.95f,.93f,.60f,-.14f);
  nose(b,h.nose.x,h.nose.z,big*mix(.0260f,.0230f,pup),big*mix(.0205f,.0180f,pup),black);
  ear(b,at({-.020f,.080f,.056f},{-.022f,.092f,.080f}),at({-.022f,.132f,.222f},{-.024f,.150f,.258f}),big*mix(.068f,.076f,pup),red*.95f,mix(cream,rgb(0xd99c86),.45f),-1,.25f,.84f);
 }
 sexed(b,-.44f*(1-.2f*pup),.270f-low,.55f,cream);
}
}
