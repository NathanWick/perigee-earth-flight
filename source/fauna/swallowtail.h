#pragma once
#include "blue-morpho.h"
// Tiger swallowtail. Yellow with black stripes and a black border that holds
// yellow half-moons, blue dust and an orange spot, and a tail on each hind wing.
namespace beasts {
// A band on the spread wing: from x,y to x1,y1, bent sideways by bow, with its
// half width at the start, the middle and the end.
struct SwallowtailBand {float x,y,x1,y1,bow,w[3];V col;};
// Lays bands on one face of a wing that morphoWings has drawn, bent as it is.
// at(place) gives the wing: see swallowtailWing.
struct SwallowtailWing {
 const MorphoFly &f;const MorphoWing &q;int side,face;float k,c,s,arch,beat,sway;V out,up,hinge;int n=0;
 SwallowtailWing(const Beast &b,const MorphoFly &f,const MorphoWing &q,int hind,int side,int face):f(f),q(q),side(side),face(face),k(b.k){
  const float a=f.angle[hind],turn=hind?0:f.sweep;c=cos1(turn);s=sin1(turn);
  arch=mix(.07f,.012f,sm(.7f,1.4f,a));beat=f.speed[hind];sway=0;
  out=axisY*(side*cos1(a))+axisZ*sin1(a);up=axisZ*cos1(a)-axisY*(side*sin1(a));hinge=pos(q.x,side*q.out,.040f);
 }
 V at(float x,float y)const{
  x=(x-q.x)*f.size;y=(y-q.out)*f.size;const float h=x*c+y*s,w=y*c-x*s,tail=mx(0,-.62f-h);
  return hinge+axisX*h+out*w+up*(q.lift*sm(0,.2f,w)-w*w*(arch+.17f*beat*(1+.9f*mx(0,-h)))-.7f*arch*h*h+sway*tail*tail);
 }
 void place(float u,float z,float &x,float &y)const{
  const MorphoRim r=morphoRim(q,u);const float e=r.border-f.wide,v=z<1?z*e:e+(z-1)*(1-e);
  x=mix(q.x,r.x,v);y=mix(q.out,r.out,v);
 }
 // A mark along the rim, half as long as du, z from the hinge.
 SwallowtailBand along(float u,float z,float du,float bow,float w,V col)const{
  SwallowtailBand m={0,0,0,0,bow,{0,w,0},col};place(u-du,z,m.x,m.y);place(u+du,z,m.x1,m.y1);return m;
 }
 void add(const SwallowtailBand &m,int seg,float off){
  const float lx=m.x1-m.x,ly=m.y1-m.y,l=1/mx(1e-4f,root(lx*lx+ly*ly));
  for(int j=0;j<2;j++)for(int e=0;e<=seg;e++){
   const float t=float(e)/seg,w=t<.5f?mix(m.w[0],m.w[1],root(2*t)):mix(m.w[2],m.w[1],root(2-2*t));
   const float o=m.bow*4*t*(1-t)+((j>0)==(side*face<0)?-w:w),x=m.x+lx*t-ly*l*o,y=m.y+ly*t+lx*l*o;
   const V p=at(x,y),d=norm(cross(at(x+.02f,y)-p,at(x,y+.02f)-p))*float(side*face);
   morphoNet[n++]={p+d*(k*(off+.010f*ab(beat))),norm(d*.55f+norm(f.Z)*.6f),m.col};
  }
 }
 void lay(int seg){if(n)morphoLay(seg,n/(seg+1)-1,true,false);n=0;}
};
void draw84(const Call &a){
 static constexpr MorphoRim fore[]={{.33f,.28f,.96f},{.43f,.56f,.96f},{.46f,.86f,.95f},{.42f,1.10f,.87f},{.31f,1.20f,.82f},{.15f,1.11f,.80f},{0,.97f,.79f},{-.13f,.83f,.79f},{-.22f,.68f,.82f},{-.19f,.44f,.93f},{-.07f,.20f,.97f}};
 static constexpr MorphoRim hind[]={{.06f,.25f,.96f},{.04f,.47f,.90f},{-.06f,.65f,.80f},{-.21f,.735f,.72f},{-.37f,.74f,.67f},{-.53f,.68f,.66f},{-.67f,.56f,.71f},{-.73f,.39f,.74f},{-.68f,.23f,.82f},{-.45f,.10f,.95f},{-.22f,.05f,.97f}};
 constexpr V none={};
 // The tiger stripes: four on the fore wing, one that runs on over the hind one.
 static constexpr SwallowtailBand stripes[]={{.305f,.27f,-.13f,.33f,.01f,{.036f,.030f,.022f},none},{.39f,.50f,.06f,.57f,.015f,{.046f,.036f,.010f},none},{.425f,.70f,.17f,.73f,.01f,{.040f,.030f,.008f},none},{.43f,.88f,.25f,.89f,.01f,{.036f,.026f,.008f},none},
  {.04f,.31f,-.56f,.24f,-.03f,{.026f,.022f,.012f},none}};
 Beast b=loose(a);
 const bool male=a.self.male(),rider=a.mounted||bonds::ridden();
 if(loft>=0&&loft<.12f&&a.d<18)contact(a.x,a.y,.45f*a.k,.32f*a.k,a.d,a.z,rgb(0x3c4833),true);
 constexpr float tempo=11.5f;
 MorphoFly f=morphoFly(a,b,.285f,tempo);
 f.size=(male?.98f:1.05f)*(1-.07f*(1-a.self.grown));
 // A quick flutter, then a glide on wings held a little up.
 const float own=TAU*b.idle.seed,still=mx(b.rest,foldBody);
 float t=a.phase*tempo+1.5f*T+own;t+=.12f*sin1(t);
 const float glide=.92f*sm(.15f,.7f,sin1(.15f*t));
 // It sits with closed wings and opens them now and then. While it drinks they
 // are half up and tremble.
 const float shut=foldBody>0?1.53f:mix(1.53f,.42f,sm(.45f,1,sin1(T*.45f+own)));
 const float feed=rider||foldBody>0?0:b.eat;
 for(int i=0;i<2;i++){
  const float p=t-.22f*i;
  f.angle[i]=mix(mix(mix(-.48f,rider?1.10f:1.38f,.5f+.5f*cos1(p)),.28f+.03f*sin1(T*2.3f+own),glide),shut,still);
  f.angle[i]=mix(f.angle[i],.95f-.10f*i+.07f*sin1(T*15-.5f*i),feed);
  f.speed[i]=-sin1(p)*(1-glide)*(1-still)*(1-feed);
 }
 f.angle[1]=mn(f.angle[1],f.angle[0]+.02f);
 f.sweep=mix(.10f*sin1(t)*(1-glide)+.06f*glide,-.26f*sm(.6f,1.4f,shut)*(1-feed),still);
 const V ink=rgb(0x14121a),gold=male?rgb(0xf5bc12):rgb(0xf2ae14),pale=rgb(0xefc55c),moon=rgb(0xf6d680),blue=male?rgb(0x3f74d8):rgb(0x4f95ff),spot=rgb(0xff6a1e);
 // The hind rim is scalloped where there are enough places along it.
 MorphoRim wavy[23];
 MorphoWing wings[]={{.13f,.04f,fore,11,nullptr,0,nullptr,0,nullptr,0,0,nullptr,.010f},{0,.04f,hind,11,nullptr,0,nullptr,0,nullptr,0,0,nullptr,-.010f}};
 if(b.close){
  for(int i=0;i<23;i++){wavy[i]=morphoRim(wings[1],i/22.f);if(i>5&&i<19&&i%3==1){wavy[i].x*=.955f;wavy[i].out*=.955f;}}
  wings[1].rim=wavy;wings[1].rims=23;
 }
 morphoWings(b,f,wings,[&](const Spot &s){
  const bool top=s.top>0,hindWing=s.side<0;
  if(s.z>1.02f||(!hindWing&&s.u<.02f))return ink;
  V c=top?gold*(.92f+.12f*morphoFace):mix(rgb(0xeebf4c),pale,sm(.1f,.9f,s.z));
  // Black dust at the root, and along the body on the hind wing.
  c=mix(c,rgb(0x3a2410),.75f*sm(.22f,-.05f,s.z));
  if(hindWing)c=mix(c,ink,.9f*sm(.93f,.99f,s.u));
  return b.near?c:c*.94f;
 },ink,pale);
 if(crowdLOD<2)for(int side=-1;side<=1;side+=2)for(int h=0;h<2;h++)for(int face=-1;face<=1;face+=2){
  SwallowtailWing w(b,f,wings[h],h,side,face);
  const bool top=face>0;
  if(h){
   // The tail: a slender stalk with a spoon at its end. It trails the beat.
   w.sway=mix(1.5f*sin1(t-1.3f)*(1-glide)*(1-feed),.12f*sin1(T*1.7f+own),still);
   const SwallowtailBand stalk={-.55f,.545f,-.86f,.645f,.012f,{.085f,.022f,.022f},ink},spoon={-.85f,.642f,-1.05f,.685f,0,{.022f,.040f,0},ink};
     if(b.far)w.add({-.55f,.545f,-1.05f,.685f,0,{.05f,.03f,.03f},ink},1,.002f);
   else{w.add(stalk,b.close?8:2,.002f);w.lay(b.close?8:2);w.add(spoon,b.close?4:2,.002f);w.lay(b.close?4:2);}
   w.lay(1);w.sway=0;
  }
  if(crowdLOD||b.far)continue;
  int seg=b.close?4:b.near?2:1;
  for(int i=h?4:0;i<(h?5:4);i++){SwallowtailBand m=stripes[i];m.col=ink;w.add(m,seg,.012f);}
  w.lay(seg);
  seg=b.close?3:2;
  // Half-moons, then blue dust inside them, then the orange spots.
  if(b.near&&!h){for(int i=0;i<8;i++)w.add(w.along(.375f+.058f*i,1.62f,.021f,.004f,.014f,moon),2,.012f);w.lay(2);}
  if(h){
   if(b.near)for(int i=0;i<6;i++)w.add(w.along(.265f+.136f*i-.03f*(i>2),1.70f,.043f,.012f,.021f,i==5&&top?spot:moon),seg,.012f);
   const float broad=male&&top?.018f:.030f;const V dust=blue*(top?1:.9f);
   if(b.near)for(int i=0;i<5;i++)w.add(w.along(.312f+.104f*i,1.36f,.049f,.012f,broad*(i==4?1.2f:1),dust),seg,.012f);
   else{SwallowtailBand m=w.along(.50f,1.36f,.23f,-.19f,broad,dust);m.w[0]=m.w[2]=.6f*broad;w.add(m,3,.012f);w.lay(3);}
   w.add(w.along(.815f,1.22f,.050f,.014f,.036f,spot),seg,.014f);
  }
  w.lay(seg);
  // Fine black veins.
  if(b.close&&top)for(int i=0;i<4;i++){
   SwallowtailBand m={0,0,0,0,0,{.002f,.006f,.007f},ink};const float u=(h?.27f:.46f)+(h?.125f:.088f)*i;
   w.place(u,.42f,m.x,m.y);w.place(u,1.02f,m.x1,m.y1);w.add(m,1,.009f);
  }
  w.lay(1);
 }
 // No long hair, which would hide the stripes along the body.
 Beast plain=b;plain.close=false;
 morphoBody(plain,f,{ink,ink,rgb(0x1c1716),rgb(0xb8953c),false,.42f},[&](const Spot &s){
  return mix(mix(ink,rgb(0x2a2420),sm(-.05f,.05f,s.x)),rgb(0xc79a28),b.near?0:sm(.5f,-.1f,s.top)*sm(.30f,.24f,s.x));
 });
 if(crowdLOD||!b.near)return;
 // Two yellow stripes on each side: x, height and radius of the body there.
 static constexpr float line[][3]={{-.44f,-.054f,.018f},{-.38f,-.043f,.037f},{-.24f,-.020f,.052f},{-.10f,-.002f,.048f},{-.03f,.004f,.055f},{.07f,.010f,.086f},{.17f,.010f,.076f},{.225f,.008f,.050f},{.29f,.006f,.058f}};
 int n=0;
 for(int j=-1;j<=1;j+=2)for(int low=0;low<2;low++)for(int e=0;e<2;e++)for(const auto &q:line){
  const float g=(low?-1.02f:-.10f)+((e>0)==(j>0)?-1:1)*(low?.17f:.27f);const V o=axisY*(j*cos1(g))+axisZ*sin1(g);
  morphoNet[n++]={pos(q[0],0,q[1])+o*(q[2]+.004f),norm(o),rgb(0xf2c230)};
 }
 morphoLay(8,n/9-1,true,false);
}
}
