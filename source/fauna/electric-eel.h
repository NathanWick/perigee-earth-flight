#pragma once
// Electric eel. A thick grey-brown cylinder with an orange throat, a broad flat
// head and tiny eyes. It has no back fin and hardly bends: one long fin under
// the belly ripples and carries it forwards or backwards.
#include "moray-eel.h"
namespace beasts {
// Bends the laid spine behind s0 to one side, by `turn` radians at the tail.
void electricEelCurl(float s0,float turn){
 MorayEelSpine &o=morayEelSpine;constexpr int N=morayEelNodes;
 const V Z=norm(axisZ);
 auto spin=[&](V v,float c,float s){return v*c+cross(Z,v)*s+Z*(dot(Z,v)*(1-c));};
 V was=o.p[0],p=o.p[0];
 for(int i=1;i<N;i++){
  const float s=o.length*i/(N-1),t=turn*mx(0,s-s0)/(o.length-s0),c=cos1(t),e=sin1(t);
  const V d=o.p[i]-was;was=o.p[i];p=p+spin(d,c,e);o.p[i]=p;
  o.side[i]=spin(o.side[i],c,e);o.up[i]=spin(o.up[i],c,e);
 }
}
// A small round fin on each flank at s, sculling a little.
void electricEelPaddle(const Beast &b,float s,float turn,float len,float wide,float flap,Dye paint){
 if(b.far)return;
 const MorayEelPlace q=morayEelAt(s);const int rows=b.near?5:3;
 for(int j=-1;j<=1;j+=2){
  const V foot=morayEelOn(s,j*turn,-.012f,{}).p,out=q.side*float(j);
  const float a=.62f+flap*(j>0?1:.8f),c=cos1(a),e=sin1(a);
  const V dir=q.ahead*-c+out*e-q.up*.22f,face=q.ahead*e+out*c;
  const V across=q.up*.95f-q.ahead*.25f;
  open(b.close?8:4);
  for(int r=0;r<=rows;r++){const float u=float(r)/rows,w=wide*root(mx(.05f,1-sq(1.55f*u-.62f)));ring(foot+dir*(len*u),across,face,w,.0045f*(1-.7f*u),.0045f*(1-.7f*u),{u,s,0,0,0,0});}
  stitch(paint);
 }
}
void draw47(const Call &a){
 Beast b=loose(a,.22f);b.idle.blink=1; // No eyelids.
 const float own=b.idle.seed,grown=a.self.grown,young=sm(.45f,.10f,grown),male=a.self.male()?sm(.45f,.9f,grown):0;
 const float live=foldBody>0?0:1,rest=live*sm(0,1,b.rest),eat=live*b.eat,free=bonds::ridden()||a.mounted?0:live;
 // Now and then it lifts its head for a gulp of air.
 const float air=free*(1-rest)*(1-eat)*sm(.80f,.97f,sin1(T*.16f+TAU*own));
 float size[][4]={{0,.036f,.016f,.060f},{.010f,.058f,.027f,.060f},{.045f,.079f,.042f,.062f},{.09f,.090f,.055f,.066f},{.135f,.096f,.065f,.071f},{.18f,.098f,.077f,.078f},{.25f,.097f,.090f,.088f},
  {.36f,.096f,.100f,.100f},{.60f,.096f,.105f,.105f},{.95f,.092f,.103f,.102f},{1.30f,.081f,.097f,.094f},{1.62f,.062f,.083f,.078f},{1.86f,.040f,.064f,.056f},{1.98f,.023f,.044f,.036f},{2.016f,.008f,.018f,.014f}};
 for(auto &s:size){
  const float head=sm(.30f,.12f,s[0]);
  s[1]*=1+.07f*male*head-.13f*young*(1-head);
  for(int j=2;j<4;j++)s[j]*=1-.15f*young*(1-head);
 }
 MorayEelPlan plan{size,15,2.016f,1.f,.17f,.118f};
 plan.raise=.05f+.32f*air;plan.calm=.03f;plan.swing=.16f;plan.wave=2.6f;plan.curl=.62f;
 origin=origin+axisZ*(.030f*rest); // Room for the fin on the river bed.
 morayEelLay(b,a,plan);
 // The flat roof of the mouth, now that the head has found its height.
 for(int i=0;i<morayEelNodes;i++){const float s=2.016f*i/(morayEelNodes-1);morayEelSpine.l[i]=mn(morayEelSpine.l[i],.008f+.004f*sm(0,.04f,s)+.078f*sm(.09f,.26f,s));}
 // It curls round what it eats, and holds a slight bend when it hangs still.
 if(free)electricEelCurl(.42f,(own>.5f?1:-1)*(1.5f*eat+.22f*(1-b.move.go)*(1-eat)*sin1(T*.21f+TAU*own)));
 const V back=mix(mix(rgb(0x5d544a),rgb(0x4d4a45),own),rgb(0x69624d),young),flank=mix(back,rgb(0x8a7a63),.45f);
 const V fire=mix(rgb(0xd9702f),rgb(0xcf5526),.6f*male),fade=mix(rgb(0xb98455),flank,.25f),flesh=rgb(0xc98a72),ink=rgb(0x1f1b19);
 auto coat=[&](float s,float top){
  const float n=.5f+.25f*sin1(13*s+4*top+9*own)+.25f*sin1(29*s-7*top);
  // The orange climbs highest on the throat and thins out along the belly.
  const float line=mix(-.10f,-.62f,sm(.15f,1.05f,s))+.14f*(n-.5f);
  const V low=mix(fire,fade,sm(.45f,1.5f,s));
  return mix(low,mix(flank,back,sm(-.15f,.75f,top)),sm(line-.28f,line+.22f,top))*(.93f+.12f*n);
 };
 morayEelSkin(b,[&](const Spot &s){
  if(s.x<.125f&&s.top<-.45f)return flesh*.55f;
  return coat(s.x,s.x<.125f?mx(.05f,s.top):s.top);
 });
 // ---- The ripple runs back, slows, and at times runs forward for a while.
 morayEelSpine.beat=a.phase*12+live*(2.3f*T+9*sin1(.33f*T+own))+TAU*own;
 morayEelFin(b,2.016f,.27f,.060f*(1-.35f*rest),[&](const Spot &s){
  const V c=mix(mix(flank,fade,.35f),fire,.45f*sm(.75f,.25f,s.x));
  return s.top>.5f?mix(c,rgb(0xd0b088),.45f):c*.86f;
 },b.far?.2f:.58f,b.far?6:16);
 electricEelPaddle(b,.262f,1.72f,.085f,.042f,.18f*live*sin1(T*2.1f+TAU*own),[&](const Spot &s){return mix(flank,mix(flank,fire,.55f),sm(.3f,1,s.u))*1.1f;});
 if(b.near){
  Fans f(6);
  // A pit, a pore or a slit on the skin: r along the body, w round it.
  auto dot=[&](float s,float turn,float r,float w,V heart,V rim){
   const float g=1/morayEelAt(s).h;
   for(int j=-1;j<=1;j+=2){
    bodyChip::Knot *k=f.add(morayEelOn(s,j*turn,.0024f,heart));
    for(int i=0;i<=6;i++){const float q=TAU*(i%6)/6;k[i]=morayEelOn(s+r*cos1(q),j*turn+w*g*sin1(q),.0018f,rim);}
   }
  };
  dot(.020f,.72f,.0052f,.0066f,ink*.6f,mix(flank,ink,.35f)); // Nostrils.
  dot(.222f,1.75f,.006f,.034f,ink,mix(fire,ink,.45f));
  if(b.close){
   // Sense pits on the head, and a row of them down each flank.
   const V pore=mix(flank,rgb(0xd8c4a0),.28f);
   static constexpr float pit[][2]={{.040f,.40f},{.100f,.30f},{.105f,.92f},{.125f,.62f},{.150f,1.05f},{.165f,.38f},{.190f,.80f}};
   for(auto &p:pit)dot(p[0],p[1],.0042f,.0042f,ink,pore);
   for(int i=0;i<15;i++)dot(.30f+.092f*i,1.18f,.0050f,.0030f,pore,flank);
  }
 }
 // ---- Head.
 MorayEelHead head(.09f);
 const float bite=encounter::drinking?.3f:.5f+.5f*sin1(4.3f*T+TAU*own);
 const float gape=live?mix(.012f+.012f*b.idle.breath+.32f*air,.10f+.34f*bite,eat):.14f;
 morayEelEye(b,.078f,.066f*(1+.07f*male),.030f,.0115f+.003f*young,rgb(0x7d98ab),mix(back,ink,.55f),.50f);
 const V o=origin,X=axisX,Z=axisZ;const float c=cos1(gape),s=sin1(gape);
 origin=pos(-.140f,0,-.018f);axisX=X*c-Z*s;axisZ=Z*c+X*s;
 Station jaw[]={{-.06f,-.016f,.070f,.014f,.022f},{0,-.015f,.090f,.017f,.036f},{.05f,-.007f,.089f,.013f,.038f},{.095f,-.001f,.077f,.010f,.032f},{.125f,.002f,.058f,.009f,.024f},{.142f,.004f,.036f,.008f,.015f},{.149f,.004f,.013f,.004f,.007f}};
 for(Station &q:jaw)q.w*=1+.07f*male;
 shell(b,jaw,7,[&](const Spot &q){
  if(q.top>.5f)return q.x>.12f?mix(flesh,flank,.4f):flesh*.6f;
  return mix(coat(.14f-q.x,-.9f),mix(flank,back,.4f),sm(-.50f,.20f,q.top)*.75f);
 },b.close?10:7,b.close?12:8);
 origin=o;axisX=X;axisZ=Z;
}
}
