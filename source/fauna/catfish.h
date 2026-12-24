#pragma once
// Channel catfish. Smooth grey-olive skin with a few dark spots, a pale belly,
// a broad flat head and eight barbels: two on the snout, two long ones at the
// corners of the mouth and four under the chin. It swims low and slowly and
// feels its way with them. Old males are dark with a heavy head, the young
// slim, silvery and more spotted.
//
// For relatives: catfishBarbel is one soft feeler on the head of any Fish,
// catfishSpine the stiff first ray of a TroutFin.
#include "rainbow-trout.h"
namespace beasts {
// From o it sets off towards `out` and ends at o+to. to and out are lengths in
// rest coordinates, y counts away from the middle.
struct CatfishBarbel {V o,out,to;float r;};
ONE_COPY void catfishBarbel(const Fish &f,const CatfishBarbel &q,int j,V sway,Dye paint){
 const Beast &b=f.b;const int n=b.far?3:q.r<.01f?5:b.close?8:6;V p[8];float r[8];
 for(int i=0;i<n;i++){
  const float u=float(i)/(n-1);
  V c=q.o+q.out*(2*u*(1-u))+q.to*(u*u)+sway*(u*u);c.y*=j;
  p[i]=pos(c.x,c.y,c.z);r[i]=q.r*(1-.80f*u)*(b.near?1:1.3f);
 }
 hose(p,r,n,paint,q.r<.01f?3:b.close?5:b.near?4:3);
}
ONE_COPY void catfishSpine(const Fish &f,const TroutFin &q,int j,float r,V col,V sway={0,0,0},float fold=0){
 if(!f.b.near)return;
 V p[4];float w[4];
 for(int i=0;i<4;i++){const float u=.86f*i/3;const V c=troutFinAt(q,1,u,j,sway,fold);p[i]=f.place(c+f.drag(c.x,q.flow*u*u));w[i]=r*(1-.75f*u);}
 hose(p,w,4,[&](const Spot&){return col;},5);
}
void draw45(const Call &a){
 Beast b=loose(a);
 const float grown=a.self.grown,young=sm(.45f,.10f,grown),male=a.self.male()?sm(.45f,.9f,grown):0,cow=a.self.male()?0:grown,live=1-sat(foldBody);
 const float own=TAU*b.idle.seed,go=b.move.go,fast=b.move.gallop,seat=a.mounted||bonds::ridden()?1:0,calm=b.rest*live*(1-seat),eat=b.eat*live*(1-seat);
 // Ahead of the mouth's corner this is only the upper jaw.
 Station body[]={
  {-.660f,.004f,.008f,.050f,.048f},{-.61f,.004f,.018f,.060f,.057f},{-.52f,.004f,.032f,.066f,.062f},{-.38f,.003f,.056f,.086f,.082f},
  {-.21f,0,.088f,.117f,.118f},{-.04f,0,.119f,.149f,.150f},{.10f,0,.141f,.171f,.166f},{.22f,0,.152f,.172f,.166f},
  {.34f,-.004f,.155f,.153f,.156f},{.44f,-.012f,.152f,.128f,.138f},{.53f,-.022f,.143f,.104f,.100f},{.60f,-.031f,.129f,.086f,.058f},
  {.66f,-.038f,.110f,.066f,.031f},{.70f,-.043f,.089f,.055f,.020f},{.724f,-.045f,.064f,.039f,.014f},{.737f,-.044f,.024f,.017f,.007f}};
 Station jaw[]={{.45f,-.090f,.100f,.026f,.054f},{.54f,-.096f,.114f,.018f,.044f},{.61f,-.091f,.104f,.010f,.036f},{.66f,-.083f,.081f,.008f,.029f},{.695f,-.075f,.060f,.007f,.020f},{.713f,-.069f,.018f,.005f,.010f}};
 for(Station &s:body)s.w*=1+.09f*male*sm(.30f,.50f,s.x);
 for(Station &s:jaw)s.w*=1+.09f*male;
 // Without a jaw of its own the head reaches down to the chin.
 const bool plain=b.far||crowdLOD>1;
 if(plain)for(Station &s:body)s.down+=.036f*sm(.48f,.60f,s.x)*sm(.745f,.69f,s.x);
 static constexpr TroutFin
  dorsal={{.215f,0,.158f},{.085f,0,.158f},{.110f,0,.352f},{.050f,0,.305f},{.010f,0,.212f},5,.010f,.10f,0,.15f},
  fat={{-.385f,0,.070f},{-.440f,0,.060f},{-.470f,0,.146f},{-.512f,0,.150f},{-.492f,0,.096f},2,.010f,.25f,0,.15f},
  anal={{-.170f,0,-.105f},{-.510f,0,-.050f},{-.235f,0,-.205f},{-.400f,0,-.232f},{-.560f,0,-.112f},7,.008f,.05f,0,.25f},
  tail={{-.605f,0,.056f},{-.605f,0,-.048f},{-.915f,0,.205f},{-.690f,0,.006f},{-.905f,0,-.190f},7,.013f,0,.38f,.55f},
  breast={{.385f,.120f,-.100f},{.330f,.110f,-.120f},{.205f,.318f,-.138f},{.120f,.265f,-.160f},{.200f,.150f,-.150f},4,.008f,.30f,0,0},
  pelvic={{-.060f,.050f,-.128f},{-.112f,.038f,-.118f},{-.150f,.128f,-.180f},{-.215f,.100f,-.186f},{-.195f,.050f,-.160f},3,.007f,.25f,0,0};
 // It feeds nose down and rests on its belly.
 {const float p=-.20f*eat,c=cos1(p),s=sin1(p);const V x=axisX;origin=origin+axisZ*(.05f*eat-.045f*calm);axisX=x*c+axisZ*s;axisZ=axisZ*c-x*s;}
 const float look=seat||foldBody>0?0:.26f*encounter::gaze(a.x,a.y,a.heading,a.id).angle;
 Fish f(b,body,16,{a.phase*3.6f+T*1.3f+own,.66f,(.095f+.065f*go+.03f*fast)*(1-.75f*calm),.30f,3.9f,false,
   mx(-.32f,mn(.32f,look+live*(1-seat)*((1-go)*.09f*sin1(.41f*T+own)+.16f*calm*(b.idle.seed>.5f?1:-1))))},
  (1-.10f*young+.05f*cow)*(1+.008f*b.idle.breath),1-.05f*young,1-.14f*young+.07f*cow);
 const V back=mix(mix(rgb(0x565b46),rgb(0x3f463f),.70f*male),rgb(0x737a68),young),flank=mix(mix(rgb(0x8f9276),rgb(0x737a6b),.65f*male),rgb(0xa9afa0),young);
 const V belly=mix(rgb(0xf4ecda),rgb(0xd9d8d0),.6f*male),ink=rgb(0x2b2d27),flesh=rgb(0xb87f78),lipCol=mix(mix(flank,belly,.45f),rgb(0xd6ab95),.35f);
 auto coat=[&](const Spot &q){
  const float t=q.top+.10f*sin1(9*q.x+own)*sm(.5f,.3f,q.x);
  // The white of the belly ends before the tail.
  const float low=mix(-.62f,-.34f,sm(-.45f,.10f,q.x));
  const V c=mix(mix(belly,flank,sm(low-.30f,low+.26f,t)),back,sm(.05f,.88f,t));
  // The skin runs out into the tail.
  return mix(c,mix(flank,back,.55f),.8f*sm(-.50f,-.62f,q.x))*(.94f+.12f*blot(q.x,q.y,q.z,.07f));
 };
 f.skin([&](const Spot &q){return q.x>.57f&&q.x<.72f&&q.top<-.80f&&b.near?flesh*.6f:coat(q);},17,18);
 // ---- Head. It sucks its food in with quick gulps.
 const float gulp=encounter::drinking?.25f:.5f+.5f*sin1(4.4f*T+own);
 const float gap=-.02f+.40f*eat*gulp+.020f*b.idle.breath*live+.09f*foldBody;
 if(!plain)troutJaw(f,jaw,6,.48f,gap,0,[&](const Spot &q){return q.x>.55f&&q.top>.85f&&b.near?flesh*.75f:mix(belly,mix(flank,lipCol,sm(.52f,.62f,q.x)),sm(-.75f,.25f,q.top));});
 troutEye(f,.580f,.44f,.0255f*(1+.30f*young),rgb(0xb0934a),coat({0,.58f,0,0,1,.44f}),.60f,foldBody);
 const V dark=mix(back,ink,.45f);
 const float still=(1-.6f*go)*live;
 if(b.near){
  static constexpr TroutPlace lip[]={{.7315f,-.45f},{.720f,-.60f},{.695f,-.66f},{.66f,-.68f},{.62f,-.70f},{.575f,-.74f},{.545f,-.80f}};
  static constexpr TroutPlace line[]={{.38f,.17f},{.22f,.12f},{.02f,.06f},{-.20f,.02f},{-.42f,0},{-.62f,0}};
  for(int j=-1;j<=1;j+=2){
   troutLine(f,lip,7,j,.0085f,lipCol);
   if(b.close)troutLine(f,line,6,j,.0026f,mix(flank,back,.5f),.002f);
  }
  Fans fans(6);
  for(int j=-1;j<=1;j+=2)troutMark(fans,f,.655f,.80f,j,.0075f,.0065f,ink,dark);
 }
 for(int j=-1;j<=1;j+=2){
  troutGill(f,{.480f,.385f,-.92f,.45f,.060f,.0070f},j,b.idle.breath*live,coat,mix(back,dark,.4f));
  if(crowdLOD>1)continue;
  FishFrame head(f,.60f);
  // The long pair sweeps in turn, forward over the bed when it feeds.
  const float w=1.15f*T+own+(j>0?0:2.3f),trail=mx(.75f*go,fast);
  const V feel=V{.075f*sin1(w)-.10f*trail+.16f*eat,.045f*cos1(.8f*w)-.09f*trail,.030f*sin1(1.3f*w)+.030f*trail+.035f*calm}*live;
  auto tone=[&](const Spot &q){return mix(mix(flank,back,.6f),dark,q.u);};
  catfishBarbel(f,{{.600f,.098f*(1+.09f*male),-.074f},{.085f,.150f,.030f},{-.190f,.255f,-.105f},.0135f},j,feel,tone);
  if(!b.near)continue;
  const V stir=feel*.35f;
  catfishBarbel(f,{{.665f,.045f,.004f},{.030f,.025f,.085f},{.005f,.085f,.115f},.0062f},j,stir,tone);
  // The chin's four ride on the lower jaw.
  for(int i=0;i<2;i++){
   const float x=i?.600f:.640f,y=i?.074f:.030f;
   catfishBarbel(f,{{x,y,-.112f-(x-.48f)*gap},{.012f,.020f,-.040f},{-.060f-.025f*i,.035f+.040f*i,-.060f},.0072f+.0010f*i},j,stir*(i?1:.7f),[&](const Spot &q){return mix(lipCol,mix(belly,flank,.5f),q.u);});
  }
 }
 // ---- Fins. The breast fins are held out flat and prop it up at rest.
 const V web0=mix(flank,back,.55f),web1=mix(flank,rgb(0xa39a7c),.5f),hem=mix(back,ink,.5f);
 auto web=[&](const Spot &q){return mix(mix(web0,web1,.7f*q.u),hem,.55f*sm(.72f,1.f,q.u));};
 auto pale=[&](const Spot &q){return mix(mix(belly,flank,.55f),web(q),.35f+.5f*q.u);};
 const float tuck=mn(.8f,(.35f*sm(.2f,1.f,go)+.35f*fast)*(1-calm));
 if(crowdLOD<2)for(int j=-1;j<=1;j+=2){
  const float w=T*1.7f+own+(j>0?0:2.4f);const V row=V{.022f*cos1(w),0,.034f*sin1(w)}*(still*(1-.85f*calm))+V{0,.02f,.012f}*calm;
  troutFin(f,breast,j,web,row,tuck);
  catfishSpine(f,breast,j,.0125f,mix(web0,belly,.25f),row,tuck);
  if(!b.far)troutFin(f,pelvic,j,pale,V{0,.008f*sin1(w*.7f),.010f*cos1(w*.7f)}*still,.6f*tuck);
 }
 // A rider sits where the back fin stands, so there it moves behind and folds.
 TroutFin sail=dorsal;
 V *const at[]={&sail.front,&sail.back,&sail.tip,&sail.pull,&sail.end};
 if(seat)for(V *p:at){p->x-=.36f;p->z-=.045f;}
 const float down=mx(.5f*seat,.40f*fast+.45f*calm+.6f*foldBody);
 troutFin(f,sail,1,web,{0,0,0},down);
 catfishSpine(f,sail,1,.0115f,mix(web0,belly,.18f),{0,0,0},down);
 troutFin(f,tail,1,web,{0,.014f*sin1(1.1f*T+own)*live,0});
 if(!b.far){troutFin(f,anal,1,pale,{0,0,0},.2f*fast);troutFin(f,fat,1,web,{0,0,0},0,0);}
 if(crowdLOD<1)troutSpeckles(f,{-.54f,.40f,-.22f,.80f,.0105f*(1-.15f*young),young>.02f?16:male>.5f?8:14},mix(ink,back,.18f));
 bonds::band(f.place({.10f,0,0}),f.place({.28f,0,0}),.18f*b.k,b.k,.54f);
}
}
