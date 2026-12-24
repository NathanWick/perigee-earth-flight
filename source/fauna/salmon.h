#pragma once
// Sockeye salmon on its way up to spawn. Red body, olive green head. The male
// has a humped back and jaws that hook towards each other, the female is
// slimmer and duller. The young are silver with dark marks along the side.
#include "rainbow-trout.h"
namespace beasts {
void draw24(const Call &a){
 Beast b=loose(a);
 // Ahead of the mouth's corner this is only the upper jaw.
 static constexpr Station form[]={
  {-.425f,0,.004f,.038f,.036f},{-.395f,0,.011f,.045f,.042f},{-.340f,0,.021f,.045f,.042f},{-.270f,0,.033f,.057f,.053f},
  {-.160f,0,.054f,.090f,.080f},{-.040f,0,.070f,.119f,.106f},{.070f,0,.079f,.133f,.120f},{.150f,0,.079f,.131f,.121f},
  {.210f,0,.076f,.120f,.114f},{.265f,0,.071f,.103f,.101f},{.320f,-.002f,.061f,.082f,.072f},{.365f,-.007f,.050f,.062f,.041f},
  {.405f,-.013f,.038f,.043f,.026f},{.433f,-.018f,.026f,.027f,.017f},{.448f,-.021f,.011f,.012f,.010f}};
 static constexpr Station chin[]={{.285f,-.052f,.051f,.018f,.046f},{.335f,-.056f,.050f,.010f,.029f},{.380f,-.055f,.041f,.005f,.024f},{.415f,-.047f,.031f,.004f,.019f},{.438f,-.040f,.020f,.004f,.013f},{.452f,-.035f,.009f,.004f,.007f}};
 static constexpr TroutFin
  dorsal={{.030f,0,.108f},{-.105f,0,.085f},{-.035f,0,.212f},{-.090f,0,.176f},{-.142f,0,.134f},6,.007f,.10f,0,.30f},
  fat={{-.255f,0,.048f},{-.285f,0,.042f},{-.284f,0,.088f},{-.312f,0,.096f},{-.322f,0,.074f},2,.006f,.25f,0,.15f},
  anal={{-.165f,0,-.066f},{-.282f,0,-.038f},{-.222f,0,-.148f},{-.262f,0,-.100f},{-.312f,0,-.074f},5,.006f,.12f,0,.20f},
  tail={{-.386f,0,.040f},{-.386f,0,-.036f},{-.565f,0,.142f},{-.474f,0,.004f},{-.562f,0,-.136f},8,.010f,0,.34f,.55f},
  breast={{.266f,.050f,-.070f},{.248f,.043f,-.090f},{.150f,.148f,-.118f},{.115f,.128f,-.149f},{.172f,.082f,-.148f},4,.005f,.6f,0,0},
  pelvic={{-.030f,.032f,-.086f},{-.060f,.024f,-.080f},{-.095f,.075f,-.142f},{-.122f,.057f,-.140f},{-.122f,.034f,-.117f},3,.004f,.25f,0,0};
 const bool crowd=crowdLOD>1,ridden=a.mounted&&bonds::ridden(),dead=foldBody>0;
 const float grown=a.self.grown,young=sm(.45f,.10f,grown),male=a.self.male()?sm(.45f,.85f,grown):0,hen=(1-male)*(1-young);
 const float own=TAU*b.idle.seed,go=b.move.go,fast=b.move.gallop;
 Station body[15],jaw[6];
 for(int i=0;i<15;i++){
  Station s=form[i];const float hook=mx(0,s.x-.36f)/.088f;
  // The hump stands highest right behind the head.
  s.up+=male*(.017f*sm(-.06f,.13f,s.x)+.006f*sm(.14f,.21f,s.x))*sm(.36f,.18f,s.x);
  s.z-=.024f*male*hook*hook;s.x+=.040f*male*hook;
  body[i]=s;
 }
 for(int i=0;i<6;i++){jaw[i]=chin[i];jaw[i].x-=.004f*male*i/5;jaw[i].z-=.013f*male*sm(0,3,i);}
 // It takes a bite with its nose a little up, again and again.
 const float bite=dead||encounter::drinking?0:b.eat*(.5f+.5f*sin1(4.4f*T+own));
 const float tip=dead||ridden?0:b.eat*.13f+.07f*bite,c=cos1(tip),s=sin1(tip);
 {const V x=axisX;axisX=x*c+axisZ*s;axisZ=axisZ*c-x*s;}
 const float yaw=ridden||dead?0:.22f*encounter::gaze(a.x,a.y,a.heading,a.id).angle;
 // Even at rest the tail beats against the current.
 Fish f(b,body,15,{a.phase*5.1f+T*2.6f+own,.44f,(.125f+.085f*go+.03f*fast)*(1-.35f*b.rest),.17f,4.0f,false,mx(-.25f,mn(.25f,yaw))},
  1-.10f*young,1-.10f*young,1-.14f*young-.03f*male);
 const V silver=rgb(0xc6d0d2),black=rgb(0x23271f),white=rgb(0xf2efe6),flesh=rgb(0x7c3f40);
 const V red=mix(mix(rgb(0xcb2a1c),rgb(0xb5483a),hen),silver,young),deep=mix(mix(rgb(0xa01c18),rgb(0x7f4636),hen),rgb(0x4c6a70),young);
 const V under=mix(mix(rgb(0xb8382c),rgb(0xc98470),hen),white,young);
 const V green=mix(mix(rgb(0x66803a),rgb(0x707a48),hen),rgb(0x9fb0ae),young),moss=mix(rgb(0x3f5229),rgb(0x4c6a70),young),pale=mix(rgb(0xc3c6a2),white,young);
 auto face=[&](const Spot &q){return mix(mix(pale,green,sm(-.80f,-.30f,q.top)),moss,sm(.40f,.95f,q.top));};
 auto coat=[&](const Spot &q){
  V col=mix(mix(under,red,sm(-.90f,-.40f,q.top)),deep,sm(.25f,.92f,q.top));
  col=mix(col,deep,(.22f+.33f*hen)*(1-young)*blot(q.x,q.y,q.z,.05f));
  return mix(col,face(q),sm(.262f,.282f,q.x-.030f*q.top*q.top))*(.95f+.10f*blot(q.x,q.y,q.z,.045f));
 };
 f.skin([&](const Spot &q){
  if(q.x>.375f&&q.x<.44f&&q.top<-.80f&&b.near)return flesh;
  return coat(q);
 },b.close?22:b.near?26:30,b.close?16:18);
 if(!crowd)troutJaw(f,jaw,6,.325f,-.02f+.40f*bite+.02f*b.idle.breath+.06f*foldBody,.50f*male,[&](const Spot &q){
  if(q.x>.37f&&q.top>.85f&&b.near)return flesh;
  return mix(pale,green,.25f+.45f*sm(.38f,.46f,q.x));
 });
 troutEye(f,.357f,.36f,.0205f*(1+.30f*young),rgb(0xd8b455),mix(green,moss,.5f),.58f,foldBody);
 static constexpr TroutPlace lip[]={{.428f,-.62f},{.405f,-.66f},{.38f,-.68f},{.355f,-.72f},{.332f,-.78f}};
 for(int j=-1;j<=1;j+=2){
  troutGill(f,{.335f,.264f,-.924f,.74f,.034f,.0045f},j,b.idle.breath+bite,[&](const Spot &q){return face(q);},mix(moss,black,.6f));
  if(b.near)troutLine(f,lip,5,j,.0042f,mix(moss,pale,.35f));
 }
 // Breast fins row in turn while it hovers and close when it hurries.
 const float still=(1-.75f*go)*(1-foldBody),tuck=.55f*go+.35f*fast;
 const V dusk=mix(mix(rgb(0x57332a),rgb(0x5c4a38),hen),rgb(0x8b9c9c),young),flush=mix(red,dusk,.30f);
 auto web=[&](const Spot &q){return mix(flush,dusk,.75f*sm(.2f,1.f,q.u));};
 auto low=[&](const Spot &q){return mix(web(q),pale,.5f*sm(.6f,1.f,q.side)*sm(.3f,.8f,q.u));};
 if(!crowd)for(int j=-1;j<=1;j+=2){
  const float w=T*2.9f+own+(j>0?0:2.4f);
  troutFin(f,breast,j,[&](const Spot &q){return mix(mix(green,dusk,.5f),dusk,q.u);},V{.020f*cos1(w),.008f*sin1(w),.028f*sin1(w)}*still,tuck);
  if(!b.far)troutFin(f,pelvic,j,low,V{0,.007f*sin1(w*.7f),.008f*cos1(w*.7f)}*still,.7f*tuck);
 }
 // A rider sits right in front of the back fin, so it folds.
 troutFin(f,dorsal,1,web,{0,0,0},mx(ridden?.7f:0,.5f*fast+.6f*foldBody));
 troutFin(f,tail,1,web);
 if(!b.far){troutFin(f,anal,1,low,{0,0,0},.3f*fast);troutFin(f,fat,1,web,{0,0,0},0,0);}
 if(young>.02f&&b.near){
  Fans fans(6);const V smoke=rgb(0x566a70);
  for(int j=-1;j<=1;j+=2)for(int i=0;i<8;i++){
   const float x=-.33f+.079f*i;
   troutMark(fans,f,x,.05f,j,.017f,.38f*f.above(x),mix(red,smoke,.85f*young),mix(red,smoke,.25f*young),.0025f);
  }
 }
 bonds::band(f.place({.06f,0,0}),f.place({.18f,0,0}),.140f*b.k,b.k,.54f);
}
}
