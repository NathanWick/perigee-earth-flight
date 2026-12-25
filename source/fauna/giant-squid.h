#pragma once
// Giant squid. A long torpedo of a mantle with two small round fins at its very
// end, eyes like dinner plates, eight thick arms with two rows of suckers and
// two thin tentacles that end in a club. Mantle, head, eyes and funnel come
// from reefSquid(). The arms are its own.
#include "reef-squid.h"
namespace beasts {
// Its coat. It also notes how the body is held, for the arms.
template<class F> struct GiantSquidCoat {
 F paint;mutable V at[4]={};
 V operator()(const Spot &s)const{return paint(s);}
 static void sew(const void *o,bool a,bool c,bool d,bool e){
  const GiantSquidCoat &q=*(const GiantSquidCoat*)o;
  if(sleeve.at[0][0].x<-.5f){q.at[0]=origin;q.at[1]=axisX;q.at[2]=axisY;q.at[3]=axisZ;}
  stitch(Dye(q),a,c,d,e);
 }
};
void draw141(const Call &a){
 static constexpr Station mantle[]={{-.95f,.006f,.010f,.010f,.010f},{-.92f,.006f,.030f,.028f,.028f},{-.84f,.004f,.066f,.062f,.062f},{-.70f,0,.108f,.106f,.102f},{-.50f,0,.143f,.144f,.138f},
  {-.28f,0,.157f,.160f,.152f},{-.10f,0,.152f,.156f,.148f},{-.01f,0,.144f,.148f,.140f},{.022f,0,.134f,.138f,.130f},{.03f,0,.100f,.100f,.096f}};
 static constexpr Station head[]={{-.03f,0,.092f,.090f,.088f},{.04f,0,.102f,.098f,.098f},{.12f,0,.120f,.106f,.108f},{.20f,-.002f,.112f,.098f,.102f},{.27f,-.006f,.094f,.090f,.092f},{.31f,-.008f,.070f,.070f,.072f}};
 static constexpr float fin[]={.006f,.075f,.118f,.132f,.124f,.092f,.045f,.004f},bundle[]={.9f,.9f,.9f,.9f},stub[]={.2f,.2f,.2f,.2f};
 Beast b=loose(a);const Move &m=b.move;const float k=b.k,own=TAU*b.idle.seed,dead=foldBody>0?1.f:0.f,live=1-dead,young=1-a.self.grown;
 const auto seen=encounter::gaze(a.x,a.y,a.heading,a.id);
 const float jet=a.mounted||bonds::ridden()||!(a.swimming||posing)?0:live*sm(2.05f,2.9f,m.speed/root(.25f*k)),calm=1-jet,rest=b.rest*calm,eat=b.eat*live*calm;
 const float watch=seen.weight*live*calm*(1-eat),strike=eat*sq(.5f+.5f*sin1(T*1.7f+own));
 const V copper=mix(rgb(0xa23a28),rgb(0xbd8271),.55f*dead+.25f*young),deep=mix(rgb(0x641c1c),copper,.6f*dead+.2f*young),silver=rgb(0xd3d0cf),blush=rgb(0xd3a596);
 auto coat=[&](const Spot &s){
  V c=mix(copper,deep,(.25f+.55f*edge(.40f,.62f,blot(s.x,s.y,s.z,.12f)))*edge(-.1f,.8f,s.top));
  // The red skin lies over silver, which shows along the flank and in flecks.
  c=mix(c,silver,(.50f+.14f*live*sin1(7*s.x-T*.35f+own))*edge(.75f,.15f,s.top)*edge(-.95f,-.25f,s.top)*edge(.14f,-.02f,s.x));
  c=mix(c,silver,.45f*edge(.56f,.68f,blot(s.x*.6f,s.y,s.z,.07f,2)));
  return mix(c,blush,.60f*edge(-.35f,-.95f,s.top));
 };
 auto limb=[&](const Spot &s){
  const bool tent=s.x>7.5f;
  const V c=mix(mix(copper,deep,.30f+.25f*sin1(8*s.u+1.7f*s.x)),blush,tent?.45f+.25f*edge(.7f,.85f,s.u):.30f*edge(.6f,1,s.u));
  return mix(c,mix(blush,silver,.35f),.80f*edge(.05f,-.6f,s.top));
 };
 const GiantSquidCoat<decltype(coat)> skin{coat};Dye skinDye(skin),armDye(limb);skinDye.sew=skin.sew;
 // Only the bundle of a squid in a crowd is used from there.
 if(!b.far)armDye.sew=[](const void*,bool,bool,bool,bool){};
 const float crown=.064f;
 reefSquid(a,{mantle,10,head,6,.300f,{-.94f,-.60f,fin,8,4.2f,.50f,.010f},.135f,.080f,.66f,.62f,crowdLOD>1?bundle:stub,b.far?.036f:0,crown,.5f,.12f,.1f,0,0,
   rgb(0xe3d3b0),mix(copper,silver,.45f),rgb(0xc98672),rgb(0xf6e8d8),silver,deep},skinDye,
  [&](const Spot &s){return mix(mix(copper,deep,.35f-.3f*s.side),silver,.15f+.45f*sq(s.side));},armDye);
 if(crowdLOD>1)return;
 const V O=origin,X=axisX,Y=axisY,Z=axisZ;origin=skin.at[0];axisX=skin.at[1];axisY=skin.at[2];axisZ=skin.at[3];
 {
  const float f=1+.12f*young,look=calm*live*mx(-.5f,mn(.5f,.5f*seen.angle+headTurn));
  const Fish face(b,head,6,{0,.5f,0,-.1f,1,false,look},f,f,f);
  // From further off the eye is still a dark plate with a pale rim.
  if(!b.near)for(int j=-1;j<=1;j+=2){
   const V e=face.place({.135f,j*.122f,.012f}),o=norm(axisY*float(j)+axisX*.2f+axisZ*.1f);const float s=.080f*(1+.22f*young);const int n=b.far?6:8;
   oval(e+o*(k*s*.30f),{s*.94f,s*.50f,s*.94f},rgb(0xd8bfa6),n);oval(e+o*(k*s*.64f),{s*.70f,s*.36f,s*.70f},anatomy::ink,n);
  }
  Fans cups(5);
  for(int j=0;j<10;j++){
   static constexpr float az[]={.38f,1.15f,1.95f,2.76f,2.36f},reach[]={.80f,.90f,.98f,.92f,1.50f},curl[]={1.5f,-1.1f,.9f,1.7f,-1.5f,1.2f,-1.3f,-.8f,0,0};
   const bool tent=j>7;const int side=j&1?-1:1,pair=j/2;const float pace=own+1.9f*j,ry=side*sin1(az[pair]),rz=cos1(az[pair]);
   // It eats with its tentacles: they shoot out and come back.
   const float len=reach[pair]*(1-.22f*young)*(tent?1-.35f*eat+.85f*strike:1);
   const float open0=(.05f+.85f*watch+.40f*eat+.22f*dead)*(tent?.35f:1)*calm,bend=curl[j]*(calm*(1-eat)*(.8f+.35f*live*sin1(T*.5f+pace)))-(tent?0:1.5f*eat);
   const float droop=.11f*(1-1.6f*rest)*calm*(1-.7f*strike);
   const int n=tent?b.close?20:b.near?14:b.far?8:13:b.close?13:b.far?6:10;V p[24];float r[24];
   float x=head[5].x-.075f,out=crown*(tent?.7f:1);const float step=len/(n-1);
   for(int i=0;i<n;i++){
    const float u=float(i)/(n-1);
    if(i){
     const float v=u-.5f/(n-1),g=open0*(1.5f-1.7f*v)-.03f+bend*v*v*v+live*.12f*v*sin1(T*.9f+pace+TAU*m.cycle-4*v);
     x+=step*cos1(g);out+=step*sin1(g);
    }
    // They wave to the side too, later towards the tip.
    const float sway=live*.035f*u*(tent?1.5f*(1-strike):1)*sin1(T*.8f+1.7f*pace+TAU*m.cycle-3.5f*u);
    p[i]=face.place({x,ry*out+rz*sway,face.middle(head[5].x)+rz*out-ry*sway-droop*len*u*u});
    r[i]=tent?.0165f-.005f*sm(0,.4f,u)+.022f*sm(.74f,.85f,u)*sm(1.02f,.86f,u)-.007f*sm(.94f,1,u):.037f*(pair==0?.9f:1)*(1-.90f*u*root(u))*(.55f+.45f*sm(0,.09f,u));
   }
   octopusLimb(b,cups,p,r,n,axisY*ry+axisZ*rz,j,limb,tent?b.close?6:b.near?5:3:b.close?6:b.near?5:b.far?3:4,tent?8:11,tent?.77f:.09f,.95f,rgb(0xf6e8d8),rgb(0xc98672));
  }
 }
 origin=O;axisX=X;axisY=Y;axisZ=Z;
}
}
