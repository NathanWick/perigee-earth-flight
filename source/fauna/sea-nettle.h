#pragma once
#include "moon-jellyfish.h"
// Sea nettle. A deep amber bell with 16 dark rays that widen towards a
// scalloped edge, 24 thin maroon tentacles and four long frilly cream arms.
namespace beasts {
// Four long arms with ruffled hems. They taper to a thread and pass each beat
// slowly down their length.
void nettleArms(const Medusa &m,float length,float wide,Dye paint,int rows){
 const Beast &b=m.b;const float len=length*(1-.42f*b.rest),z0=m.q.top-m.depth(0)+.01f;
 for(int h=0;h<4;h++){
  const float turn=.4f+TAU*h/4,reach=b.eat*(.62f+.38f*sin1(1.3f*T+h*1.7f));
  const V out=m.away(turn),along=m.away(turn+TAU*.25f);
  auto centre=[&](float v){
   const float t=m.beat-5.f*v+h*.9f;
   const float r=.045f+length*v*(.10f+.40f*b.rest+(.03f+.07f*v)*sin1(t)*m.force+.30f*reach*v);
   return pos(m.q.x,0,z0-len*v*(1+.04f*sin1(t+1)-.62f*reach*v))+out*r+along*(.10f*length*v*sin1(.8f*t+2*h)*(.4f+.6f*m.force));
  };
  open(4);
  for(int i=0;i<=rows;i++){
   const float v=float(i)/rows,ruff=1.4f*i+1.7f*h-.35f*m.beat;
   const V c=centre(v),d=norm(centre(v+.02f)-centre(v-.02f)),side=norm(along-d*dot(along,d)),face=cross(d,side);
   const float w=wide*sm(-.12f,.16f,v)*(1-.62f*v)*root(1.02f-v);
   for(int e=0;e<=4;e++){
    const float g=TAU*(e%4)/4,s=cos1(g),t=sin1(g);
    sleeve.p[i][e]=c+side*(b.k*w*s*(1+.32f*sin1(ruff+1.6f*s)))+face*(b.k*w*(.85f*s*s*cos1(ruff+1.6f*s)+.34f*t));
    sleeve.at[i][e]={v,0,float(h),0,s,t};
   }
   sleeve.share[i]=0;sleeve.n++;
  }
  stitch(paint,false,false);
 }
}
void draw52(const Call &a){
 Beast b=loose(a,.4f);
 const float young=1-a.self.grown;
 const bool male=a.self.male(),crowd=crowdLOD>1;
 // A deeper beat than the moon jelly's. It slows at rest and stops in death.
 const float turn=a.phase*2.81f+TAU*b.idle.seed,force=(1-foldBody)*(1-.6f*b.rest)*(a.mounted?.6f:1.12f);
 // From far away there are too few corners for 16 rays and notches.
 const int rays=crowd?5:b.far?8:16;
 const MedusaPlan plan={-.074f,.49f,.59f,{1.02f-.24f*b.rest,1.50f},{.22f,.62f},.09f,1.1f,16,b.far?0:.10f+.05f*young,1};
 Medusa m(b,plan,turn,force,a.mounted||foldBody>0?0:.42f*b.move.go);
 const V amber=mix(rgb(0xc46f16),rgb(0xe3a04c),.6f*young),gold=rgb(0xeeaa3a),ray=mix(rgb(0x83300f),amber,.35f*young);
 const V cream=rgb(0xfff0d2),fold=male?rgb(0xe8b98c):rgb(0xdba36c),maroon=rgb(0x7c1f26),white=rgb(0xffffff);
 auto skin=[&](const MedusaSpot &s){
  // Seen edge on the jelly is thicker and glows.
  V c=mix(amber,gold,.18f+.6f*s.rim*s.rim);
  if(!s.under)c=mix(c,cream,.30f*m.through(s.p,.12f));
  c=mix(c,ray,.88f*sm(-.45f+.7f*(1-s.u),1.f,cos1(rays*s.a))*sm(.10f,.34f,s.u));
  c=mix(c,ray,.30f*sm(.90f,1.f,s.u));
  if(s.under)return c*.86f;
  return mix(c,white,.30f*sm(.94f,1.f,dot(s.n,norm(sun))));
 };
 if(b.close)m.bell(skin,48,8,2);else if(b.far)m.bell(skin,crowd?10:16,3,1);else m.bell(skin,32,4,2);
 nettleArms(m,1.27f*(1-.4f*young),male?.080f:.090f,[&](const Spot &s){
  // Dark in the folds, pale along the hems, thinner and paler to the tip.
  V c=mix(fold,cream,sm(.15f,.9f,ab(s.side)));
  return mix(c,cream,.5f*s.u);
 },b.close?29:crowd?2:b.far?3:6);
 // A young one starts with 8 tentacles.
 const int hairs=crowd||young>.6f?8:b.far?12:24;
 m.fringe(hairs,.80f*(1-.35f*young),b.close?.0070f:b.far?.013f:.010f,5.f,.13f,maroon,mix(maroon,rgb(0xc4665a),.6f),b.close?12:crowd?1:b.far?3:5);
 m.collar();
}
}
