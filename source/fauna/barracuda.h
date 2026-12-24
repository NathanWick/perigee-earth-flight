#pragma once
// Great barracuda. A long silver torpedo with a pointed head, a lower jaw that
// juts past the upper one, long fangs, a large eye, two small back fins far
// apart and a dark forked tail with pale tips. It hangs almost still, then
// drives itself on with the tail alone while the front stays stiff.
#include "rainbow-trout.h"
namespace beasts {
// A six-sided patch that follows the curve of the skin. l is its half length,
// t its half height as a part of Spot.top, lean moves its upper end ahead.
template<class Paint> void barracudaBlot(Fans &fans,const Fish &f,float x,float top,int j,float l,float t,float lean,V col,float much,float rim,float soft,Paint skin){
 auto at=[&](float px,float pt,float m){
  const V r=f.rest(px,pt,j),p=f.on(px,pt,j,.0018f);
  return bodyChip::Knot{p,norm(f.on(px,pt,j,.02f)-p),mix(skin(Spot{0,r.x,r.y,r.z,float(j),pt}),col,m)};
 };
 auto *r=fans.add(at(x,top,much));
 for(int i=0;i<=fans.faces;i++){
  const float g=TAU*(i%fans.faces)/fans.faces,s=j*sin1(g),w=1+.24f*sin1(2.4f*(i%fans.faces)+90*x);
  r[i]=at(x+l*w*cos1(g)+lean*s,mx(-.98f,mn(.98f,top+t*w*s)),much*rim*(1-soft*ab(s)));
 }
}
void draw41(const Call &a){
 Beast b=loose(a);
 // Tail to snout. Ahead of the mouth's corner this is only the upper jaw.
 static constexpr Station form[]={
  {-.835f,0,.003f,.040f,.038f},{-.77f,0,.020f,.049f,.047f},{-.66f,0,.038f,.054f,.052f},{-.50f,0,.062f,.078f,.076f},
  {-.30f,0,.088f,.104f,.103f},{-.08f,0,.107f,.124f,.123f},{.14f,0,.114f,.130f,.129f},{.32f,0,.110f,.124f,.124f},
  {.46f,0,.101f,.112f,.114f},{.56f,-.002f,.091f,.099f,.098f},{.65f,-.004f,.080f,.080f,.052f},{.74f,-.006f,.058f,.058f,.034f},
  {.82f,-.010f,.042f,.040f,.024f},{.885f,-.015f,.028f,.024f,.015f},{.925f,-.019f,.010f,.009f,.007f}};
 static constexpr Station chin[]={{.49f,-.060f,.064f,.018f,.040f},{.60f,-.062f,.073f,.014f,.045f},{.70f,-.060f,.064f,.010f,.039f},
  {.80f,-.054f,.047f,.008f,.032f},{.88f,-.046f,.034f,.008f,.026f},{.94f,-.037f,.022f,.009f,.021f},{.972f,-.028f,.007f,.006f,.008f}};
 static constexpr TroutFin
  spiny={{.085f,0,.110f},{-.065f,0,.104f},{.000f,0,.262f},{-.075f,0,.185f},{-.105f,0,.128f},5,.007f,.10f,0,.10f},
  soft2={{-.375f,0,.075f},{-.505f,0,.058f},{-.480f,0,.222f},{-.500f,0,.108f},{-.590f,0,.088f},5,.007f,.15f,0,.25f},
  anal={{-.385f,0,-.072f},{-.510f,0,-.056f},{-.490f,0,-.212f},{-.508f,0,-.104f},{-.592f,0,-.086f},5,.007f,.15f,0,.25f},
  tail={{-.775f,0,.046f},{-.775f,0,-.044f},{-1.085f,0,.262f},{-.850f,0,.002f},{-1.080f,0,-.255f},9,.013f,0,.30f,.45f},
  breast={{.395f,.092f,-.052f},{.378f,.086f,-.088f},{.215f,.172f,-.092f},{.190f,.150f,-.130f},{.260f,.108f,-.138f},4,.006f,.35f,0,0},
  pelvic={{.130f,.046f,-.112f},{.088f,.038f,-.112f},{.022f,.082f,-.190f},{-.005f,.062f,-.184f},{.018f,.040f,-.148f},3,.005f,.2f,0,0};
 const bool dead=foldBody>0,ridden=a.mounted&&bonds::ridden(),crowd=crowdLOD>1;
 const float grown=a.self.grown,young=sm(.45f,.10f,grown),cow=a.self.male()?0:grown,own=TAU*b.idle.seed;
 // Its own measure of pace: move.gallop stays 0 for bodies without legs.
 const float go=sm(.04f,.60f,b.move.speed),fast=sm(.7f,2.8f,b.move.speed),rest=dead?0:b.rest,bite=dead||encounter::drinking?0:b.eat,chop=sin1(4.2f*T+own);
 // Hanging in the water it tips a little, up and down.
 const float tip=dead||ridden?0:(1-go)*.022f*sin1(.7f*T+own)+.05f*rest,c=cos1(tip),s=sin1(tip);
 {const V x=axisX;axisX=x*c+axisZ*s;axisZ=axisZ*c-x*s;}
 const float yaw=ridden||dead?0:.20f*encounter::gaze(a.x,a.y,a.heading,a.id).angle+.10f*bite*chop;
 // The front half never bends. The tail strokes are wide when it hurries.
 Fish f(b,form,15,{a.phase*4.3f+T*1.7f+own,.835f,(.040f+.105f*go+.045f*fast)*(1-.4f*rest),.02f,2.5f,false,mx(-.25f,mn(.25f,yaw))},
  1-.08f*young+.05f*cow,1-.05f*young,1-.10f*young+.06f*cow);
 const V back=mix(rgb(0x34474c),rgb(0x5d6544),young),steel=mix(rgb(0x7d949b),rgb(0x98a07c),young),silver=rgb(0xd0dadb),belly=rgb(0xf4f4ee),
  dark=rgb(0x26313a),black=rgb(0x1b2023),pink=rgb(0x74494c),ivory=rgb(0xfbf8ea);
 const V web=mix(dark,rgb(0x3d4a55),.35f);
 auto coat=[&](const Spot &q){
  const float t=q.top+.05f*(blot(q.x,q.y,q.z,.08f)-.5f);
  V col=mix(mix(belly,silver,sm(-.85f,-.30f,t)),steel,sm(.12f,.50f,t));
  col=mix(col,back,sm(.42f,.86f,t));
  // A bright streak where the flank faces the light.
  return mix(col,rgb(0xf3f8f7),.45f*sm(-.35f,-.05f,t)*sm(.28f,.02f,t));
 };
 f.skin([&](const Spot &q){
  if(q.x>.68f&&q.x<.91f&&q.top<-.80f&&b.near)return pink;
  return mix(coat(q),web,sm(-.67f,-.79f,q.x));
 },24,b.near&&!b.close?18:16);
 // The mouth opens and closes slowly with the breath. It never shuts fully.
 const float gap=.055f+.030f*sin1(1.5f*T+own)+bite*(.13f+.13f*chop)+.10f*foldBody;
 if(!crowd)troutJaw(f,chin,7,.58f,gap,0,[&](const Spot &q){
  if(q.x>.64f&&q.x<.95f&&q.top>.80f&&b.near)return pink;
  return mix(mix(belly,silver,sm(-.6f,.1f,q.top)),steel,.75f*sm(.80f,.97f,q.x));
 });
 if(b.near){
  // Uneven fangs: the longest at the front, a row behind them.
  static constexpr float up[][2]={{.893f,.036f},{.852f,.026f},{.810f,.015f},{.768f,.020f},{.722f,.013f}},
   low[][2]={{.942f,.027f},{.900f,.014f},{.852f,.019f},{.802f,.013f},{.752f,.016f}};
  FishFrame head(f,.80f);
  for(int j=-1;j<=1;j+=2)for(int i=0;i<5;i++){
   const float x=up[i][0],h=up[i][1],X=low[i][0],H=low[i][1],drop=(X-.58f)*gap;
   const V p=f.rest(x,-.62f,j);
   rod(pos(x,p.y*.96f,p.z+.004f),pos(x-.006f,p.y*.93f,p.z-h),.0062f*b.k,.0006f*b.k,ivory,b.close?4:3);
   const float w=mix(.017f,.052f,sat((.942f-X)/.20f));
   rod(pos(X,j*w,-.046f+.10f*mx(0,X-.85f)-drop),pos(X-.005f,j*w*.96f,-.040f+.10f*mx(0,X-.85f)+H-drop),.0060f*b.k,.0006f*b.k,ivory,b.close?4:3);
  }
 }
 troutEye(f,.635f,.36f,.0370f*(1+.13f*young)*(b.near?1:.75f),rgb(0xdcd5ae),mix(steel,back,.55f),.56f,foldBody);
 static constexpr TroutPlace lip[]={{.905f,-.55f},{.86f,-.58f},{.80f,-.60f},{.74f,-.62f},{.69f,-.64f},{.655f,-.70f}};
 static constexpr TroutPlace side[]={{.40f,.34f},{.28f,.24f},{.12f,.17f},{-.08f,.13f},{-.28f,.10f},{-.48f,.08f},{-.66f,.05f},{-.77f,.02f}};
 for(int j=-1;j<=1;j+=2){
  troutGill(f,{.545f,.420f,-.93f,.70f,.050f,.006f},j,b.idle.breath,coat,mix(back,black,.4f));
  if(b.near)troutLine(f,lip,6,j,.0060f,mix(back,steel,.45f));
  if(b.close)troutLine(f,side,8,j,.0022f,mix(steel,back,.45f),.002f);
 }
 if(!b.far&&!crowdLOD){
  // Slanted bars on the back, stronger while it rests, and a few black
  // blotches low on the rear flank, different on every fish.
  Fans fans(6);const U key=U(b.idle.seed*65536)*977u;
  const float bars=.52f+.30f*rest+.12f*young;
  for(int j=-1;j<=1;j+=2){
   const int n=b.close?18:b.near?17:11;
   for(int i=0;i<n;i++)barracudaBlot(fans,f,mix(-.62f,.37f,float(i)/(n-1)),.52f,j,.30f/n,.33f,-.018f,dark,bars,.72f,b.close?.85f:.25f,coat);
   for(int i=0;i<7;i++){
    const U q=key+U(i)*31u+U(j+1)*7919u;
    // The young wear a row of dark patches along the middle instead.
    if(young>.5f)barracudaBlot(fans,f,-.62f+.155f*i,.02f,j,.036f,.30f,0,dark,.62f,.35f,.6f,coat);
    else barracudaBlot(fans,f,-.64f+.100f*(i+.8f*rand1(q)),-.18f-.46f*rand1(q+3),j,.010f+.015f*rand1(q+5),.09f+.10f*rand1(q+7),.008f*(rand1(q+9)-.5f),black,.92f,.88f,0,coat);
   }
  }
 }
 const V clear=mix(steel,silver,.45f);
 auto tipped=[&](const Spot &q){return mix(web,belly,.85f*sm(.45f,1.f,q.side)*sm(.62f,1.f,q.u));};
 if(!crowd)for(int j=-1;j<=1;j+=2){
  // While it hangs the breast fins stroke slowly, in turn.
  const float w=T*2.1f+own+(j>0?0:2.6f),still=(1-.85f*go)*(1-foldBody),tuck=.6f*go+.3f*fast;
  if(!b.far)troutFin(f,breast,j,[&](const Spot &q){return mix(steel,clear,q.u);},V{.016f*cos1(w),.010f*sin1(w),.026f*sin1(w)}*still,tuck);
  if(!b.far)troutFin(f,pelvic,j,[&](const Spot &q){return mix(silver,belly,q.u);},V{0,.005f*sin1(w*.7f),.006f*cos1(w*.7f)}*still,.7f*tuck);
 }
 // The spiny fin folds at speed, and moves behind a rider.
 TroutFin sail=spiny;
 V *const at[]={&sail.front,&sail.back,&sail.tip,&sail.pull,&sail.end};
 if(ridden)for(V *p:at)p->x-=.14f;
 troutFin(f,sail,1,[&](const Spot &q){return mix(mix(back,steel,.4f),web,.8f*q.u);},{0,0,0},mx(ridden?.7f:.12f,.35f*go+.45f*fast+.6f*foldBody));
 troutFin(f,soft2,1,tipped);
 if(!b.far)troutFin(f,anal,1,tipped);
 troutFin(f,tail,1,[&](const Spot &q){return mix(web,belly,.90f*sm(.50f,.95f,ab(q.side))*sm(.60f,1.f,q.u));});
 bonds::band(f.place({.13f,0,0}),f.place({.33f,0,0}),.134f*b.k,b.k,.54f);
}
}
