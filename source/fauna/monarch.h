#pragma once
#include "blue-morpho.h"
// Monarch. Orange wings with thick black veins and white dots in a black
// border, the same on both sides but paler below.
namespace beasts {
// The corners of a flat patch: six of them, or four for a small one. at(x,y)
// gives a corner, x and y from -1 to 1. Lay them with sides 2, or 1 for four.
template<class F> void monarchPatch(int &n,bool flip,bool small,F at){
 constexpr int six[]={0,1,2,5,4,3},four[]={0,1,3,2};
 for(int i=0;i<(small?4:6);i++){const float t=(small?TAU/4*four[i]:TAU/6*six[i])*(flip?-1:1);morphoNet[n++]=at(cos1(t),sin1(t));}
}
// Veins and dots on both sides of the wings that morphoWings has just drawn. It
// follows the same bend. A dot wider than .022 takes the colour patch. A
// butterfly that rests with closed wings and is marked below can use it too.
ONE_COPY void monarchMarks(const Beast &b,const MorphoFly &f,const MorphoWing *wings,float thick,float scent,V ink,V white,V patch){
 if(crowdLOD||b.far)return;
 const float k=b.k;
 for(int side=-1;side<=1;side+=2)for(int hind=0;hind<2;hind++){
  const MorphoWing &q=wings[hind];
  const float a=f.angle[hind],turn=hind?0:f.sweep,c=cos1(turn),s=sin1(turn),arch=mix(.07f,.012f,sm(.7f,1.4f,a));
  const V out=axisY*(side*cos1(a))+axisZ*sin1(a),up=axisZ*cos1(a)-axisY*(side*sin1(a)),hinge=pos(q.x,side*q.out,.040f);
  auto at=[&](float x,float y){
   x=(x-q.x)*f.size;y=(y-q.out)*f.size;const float h=x*c+y*s,w=y*c-x*s;
   return hinge+axisX*h+out*w+up*(q.lift*sm(0,.2f,w)-w*w*(arch+.17f*f.speed[hind]*(1+.9f*mx(0,-h)))-.7f*arch*h*h);
  };
  auto place=[&](float u,float z,float &x,float &y){
   const MorphoRim r=morphoRim(q,u);const float e=r.border-f.wide,v=z<1?z*e:e+(z-1)*(1-e);
   x=mix(q.x,r.x,v);y=mix(q.out,r.out,v);
  };
  for(int face=-1;face<=1;face+=2){
   const bool flip=side*face<0;
   auto knot=[&](float x,float y,float off,V col){
    const V p=at(x,y),n=norm(cross(at(x+.02f,y)-p,at(x,y+.02f)-p))*float(side*face);
    return bodyChip::Knot{p+n*(k*off),norm(n*.55f+norm(f.Z)*.6f),col};
   };
   int n=0;
   if(b.near)for(int i=0;i<q.nVeins;i++)for(int j=0;j<2;j++)for(int e=0;e<3;e++){
    const MorphoVein &v=q.veins[i];const float g=e*.5f,z=mix(v.z,v.z1,g),w=((j>0)==flip?-1.f:1.f)*thick*mix(1.05f,.85f,z);
    float x,y,x1,y1;place(mix(v.u,v.u1,g),z,x,y);place(mix(v.u,v.u1,g+.05f),mix(v.z,v.z1,g+.05f),x1,y1);
    const float l=w/mx(1e-4f,root(sq(x1-x)+sq(y1-y)));
    morphoNet[n++]=knot(x-(y1-y)*l,y+(x1-x)*l,.012f,ink);
   }
   if(n)morphoLay(2,2*q.nVeins-1,true,false);
   for(int small=0;small<2;small++){
   n=0;
   for(int i=0;i<q.nDots;i++){
    const MorphoDot &d=q.dots[i];if(!b.near&&d.r<.022f)continue;
    if((!b.near||d.r<.0135f)!=(small>0))continue;
    float x,y;place(d.u,d.z,x,y);
    const bool big=d.r>.022f;const float r=small?d.r*1.2f:d.r;
    // The large ones are longer along the wing.
    monarchPatch(n,flip,small,[&](float h,float w){return knot(x+h*r*(big?.75f:1),y+w*r*(big?1.35f:1),.013f,big&&face>0?patch:white);});
   }
   // The scent spot of a male, on a vein of the hind wing.
   if(hind&&face>0&&scent>0&&b.near&&!small){
    float x,y;place(.60f,.66f,x,y);
    monarchPatch(n,flip,false,[&](float h,float w){return knot(x+(h*1.5f+w*.3f)*scent,y+w*scent,.014f,ink);});
   }
   if(n)morphoLay(small?1:2,n/(small?2:3)-1,true,false);
   }
  }
 }
}
void draw23(const Call &a){
 static constexpr MorphoRim fore[]={{.34f,.28f,.95f},{.46f,.56f,.94f},{.50f,.84f,.86f},{.47f,1.05f,.74f},{.37f,1.15f,.72f},{.23f,1.09f,.78f},{.08f,.95f,.84f},{-.07f,.83f,.86f},{-.19f,.70f,.87f},{-.20f,.46f,.93f},{-.08f,.22f,.97f}};
 static constexpr MorphoRim hind[]={{.06f,.25f,.97f},{.04f,.46f,.94f},{-.06f,.66f,.89f},{-.21f,.77f,.86f},{-.37f,.79f,.85f},{-.52f,.72f,.85f},{-.63f,.57f,.85f},{-.66f,.39f,.87f},{-.58f,.21f,.92f},{-.36f,.09f,.96f},{-.18f,.05f,.97f}};
 static constexpr MorphoVein veins[]={{.17f,0,.24f,.60f},{.80f,0,.66f,.55f},{.24f,.60f,.27f,1.05f},{.24f,.60f,.66f,.55f},{.36f,.57f,.37f,1.05f},{.45f,.56f,.46f,1.05f},{.54f,.555f,.55f,1.05f},{.66f,.55f,.64f,1.05f},{.69f,.42f,.73f,1.05f},{.86f,.05f,.86f,1.05f}};
 static constexpr MorphoDot dots[]={{.27f,1.15f,.026f},{.325f,1.18f,.030f},{.385f,1.16f,.026f},{.33f,1.68f,.012f},{.39f,1.72f,.013f},
  {.43f,1.35f,.016f},{.50f,1.32f,.016f},{.57f,1.32f,.016f},{.64f,1.34f,.015f},{.71f,1.34f,.015f},{.45f,1.74f,.012f},{.52f,1.72f,.013f},{.59f,1.72f,.013f},{.66f,1.70f,.013f},{.73f,1.70f,.012f}};
 static constexpr MorphoDot low[]={{.22f,1.36f,.014f},{.30f,1.34f,.015f},{.38f,1.32f,.016f},{.46f,1.32f,.016f},{.54f,1.32f,.016f},{.62f,1.32f,.016f},{.70f,1.34f,.014f},
  {.26f,1.72f,.012f},{.34f,1.72f,.013f},{.42f,1.72f,.013f},{.50f,1.72f,.013f},{.58f,1.72f,.013f},{.66f,1.72f,.012f}};
 const MorphoWing wings[]={{.13f,.04f,fore,11,veins,10,dots,15,nullptr,0,0,nullptr,.010f},{0,.04f,hind,11,veins,10,low,13,nullptr,0,0,nullptr,-.010f}};
 constexpr float deep=.21f;
 Beast b=loose(a);
 const bool male=a.self.male(),rider=a.mounted||bonds::ridden();
 const float still=mx(b.rest,foldBody),own=TAU*b.idle.seed;
 if(!rider&&loft>=0&&loft<.12f&&a.d<18)contact(a.x,a.y,.45f*a.k,.32f*a.k,a.d,a.z-loft-deep*a.k,rgb(0x3c4833),true);
 // The origin is at the body already.
 MorphoFly f=morphoFly(a,b,0,13);f.lower=deep;
 f.wide=male?0:.02f;f.size=1-.07f*(1-a.self.grown);
 // Three strong beats, then a glide on wings held up in a V.
 float t=a.phase*13+1.5f*T+own;t+=.12f*sin1(t);
 const float glide=sm(-.05f,.5f,sin1(.16f*t));
 // At rest the wings are closed. Now and then they open a little to the sun.
 const float shut=foldBody>0?1.53f:mix(1.53f,.75f,sm(.55f,1,sin1(T*.45f+own)));
 for(int i=0;i<2;i++){
  const float p=t-.30f*i;
  f.angle[i]=mix(mix(mix(-.50f,rider?1.05f:1.35f,.5f+.5f*cos1(p)),.52f+.03f*sin1(T*2.3f+own),glide),shut,still);
  f.speed[i]=-sin1(p)*(1-glide)*(1-still);
 }
 f.sweep=mix(.10f*sin1(t)*(1-glide)+.05f*glide,-.30f*sm(.6f,1.4f,shut),still);
 if(!rider)origin=origin-f.Z*(.065f*sin1(t)*glide*(1-still));
 const V ink=rgb(0x121014),white=rgb(0xf8f4ea),orange=male?rgb(0xf2700f):rgb(0xdd6010);
 // monarchMarks draws the veins and dots of both sides.
 MorphoWing bare[]={wings[0],wings[1]};
 for(auto &q:bare)q.nVeins=q.nDots=0;
 morphoWings(b,f,bare,[&](const Spot &s){
  const bool top=s.top>0;
  V c=top?mix(orange*.80f,orange,sm(0,.6f,s.z)):s.side>0?mix(rgb(0xf08a30),rgb(0xeda75a),sm(.4f,1,s.z)*sm(.6f,.3f,s.u)):mix(rgb(0xe4954a),rgb(0xeba862),sm(.1f,.9f,s.z));
  // Too far for veins of their own, they still darken the wing.
  if(!b.near)c=c*.88f;
  if(!top&&s.side>0&&s.u<.42f&&s.z>1.5f)return rgb(0x6d4c2c);
  if(s.z>1.02f||(s.side>0&&s.u<.03f))return ink;
  return c;
 },ink,white);
 monarchMarks(b,f,wings,male?.0095f:.0135f,male?.024f:0,ink,white,rgb(0xf7a552));
 // No long hair, which would hide the dots.
 Beast plain=b;plain.close=false;
 morphoBody(plain,f,{ink,ink,rgb(0x2a1d18),rgb(0x2b2930),true,.40f},[&](const Spot &s){
  const V c=mix(rgb(0x1b181d),rgb(0x26232a),sm(-.05f,.04f,s.x));
  return s.x<-.05f?mix(c,rgb(0x8d8478),.5f*sm(.35f,.9f,sin1(s.x*62))*sm(.3f,-.5f,s.top)):c;
 });
 // White dots on head and thorax: along the body, around it from the left side
 // up, its radius there, and the size.
 if(!b.near)return;
 static constexpr float spots[][4]={{.315f,1.22f,.050f,.010f},{.275f,1.05f,.058f,.011f},{.235f,1.20f,.050f,.010f},{.20f,.35f,.064f,.013f},{.18f,1.05f,.076f,.011f},{.13f,-.10f,.083f,.015f},{.09f,-.60f,.087f,.016f},{.05f,.05f,.078f,.014f},{.16f,-.75f,.080f,.014f},{.01f,-.45f,.070f,.013f}};
 int n=0;
 for(const auto &q:spots)for(int j=-1;j<=1;j+=2){
  const V o=axisY*(j*cos1(q[1]))+axisZ*sin1(q[1]),l=axisZ*cos1(q[1])-axisY*(j*sin1(q[1])),c=pos(q[0],0,.009f)+o*(q[2]+.004f);
  monarchPatch(n,j>0,false,[&](float h,float w){return bodyChip::Knot{c+axisX*(h*q[3]*1.2f)+l*(w*q[3]),norm(o),white};});
 }
 morphoLay(2,n/3-1,true,false);
}
}
