#pragma once
#include "emperor-dragonfly.h"
// Scarlet darter. Short and stout, with a broad flat abdomen. Males are red
// all over, females and young yellow-brown. It perches with its wings pushed
// forward and down and the abdomen raised, so it needs wings and a body of its
// own. Wing outlines, veins and flight come from the emperor.
namespace beasts {
void draw86(const Call &a){
 Beast b=loose(a);const float k=b.k,own=TAU*b.idle.seed;const bool dead=foldBody>0,rider=a.mounted||bonds::ridden();
 emperorDragonflyHover(a,b);
 // Now and then a quick dash ahead, and back to the same place.
 if(!rider&&!dead){const float t=T/3.1f+own,u=t-fl(t);origin=origin+(axisX*.42f+axisZ*.10f)*((1-b.rest)*(sm(.10f,.17f,u)-sm(.36f,.46f,u)));}
 const float red=a.self.male()?sm(.45f,.95f,a.self.grown):0;
 auto dye=[&](U m,U f){return mix(rgb(f),rgb(m),red);};
 const V back=dye(0xdc2a1c,0xb5853a),side=dye(0xb8221a,0xcda75c),chest=dye(0x9c2119,0x96692f),face=dye(0xe8502e,0xd9b45c),line=dye(0x3a0f10,0x4a3018),leg=dye(0xa62a1e,0x9a6c34),pale=dye(0xcf3524,0xeed9a0),amber=rgb(0xe08a1e);
 static constexpr Station rear[]={{-.915f,.262f,.020f,.014f,.014f},{-.890f,.262f,.046f,.028f,.028f},{-.820f,.264f,.078f,.044f,.042f},{-.680f,.266f,.114f,.058f,.052f},{-.500f,.268f,.128f,.068f,.060f},{-.340f,.270f,.123f,.076f,.068f},{-.220f,.270f,.104f,.080f,.078f},{-.150f,.268f,.086f,.078f,.080f},{-.100f,.268f,.060f,.055f,.060f}};
 static constexpr Station thorax[]={{-.175f,.268f,.050f,.042f,.050f},{-.140f,.268f,.104f,.086f,.100f},{-.050f,.266f,.146f,.126f,.142f},{.050f,.260f,.154f,.134f,.156f},{.140f,.258f,.132f,.104f,.134f},{.205f,.264f,.078f,.066f,.076f},{.245f,.272f,.038f,.034f,.036f}};
 static constexpr Station skull[]={{.232f,.280f,.030f,.030f,.030f},{.262f,.278f,.080f,.070f,.080f},{.340f,.262f,.098f,.070f,.110f},{.410f,.245f,.090f,.072f,.100f},{.452f,.236f,.070f,.058f,.080f},{.474f,.230f,.030f,.026f,.036f}};
 static constexpr float cut[]={-.850f,-.730f,-.580f,-.420f,-.270f};
 // At rest the abdomen points up into the sun, and slowly higher and lower.
 Station tail[9];float X[9],Z[9],Up[9];const float lift=dead?-.10f:b.rest*(.27f+.06f*sin1(T*.7f+own));
 for(int i=0;i<9;i++){tail[i]=rear[i];const float u=(-.10f-rear[i].x)/.815f;tail[i].z+=lift*u*(.45f+.55f*u);X[i]=rear[i].x;Z[i]=tail[i].z;Up[i]=rear[i].up;}
 RedKingCrabLeg legs[]={
  {{.150f,.055f,.150f},{.270f,.022f,.110f},{.340f,.200f,.004f},.15f,.15f,.09f,.25f,.004f,.30f,{.026f,.021f,.019f,.016f,.015f,.011f,.010f,.005f},0,{.5f,.6f,.7f}},
  {{.070f,.065f,.135f},{.215f,.022f,.080f},{.120f,.340f,.004f},.19f,.20f,.10f,.25f,.004f,.30f,{.027f,.022f,.019f,.016f,.015f,.011f,.010f,.005f},0,{.3f,.6f,.8f}},
  {{-.020f,.065f,.135f},{.140f,.022f,.055f},{-.180f,.320f,.004f},.23f,.24f,.11f,.25f,.004f,.30f,{.029f,.023f,.020f,.017f,.016f,.011f,.010f,.005f},0,{-.1f,.6f,.8f}}};
 for(auto &l:legs)l.pole=mix(V{.25f,1,-.05f},l.pole,b.rest);
 // Pushed forward and down, a little further from time to time.
 const float push=dead?0:.75f+.25f*sm(-.15f,.15f,sin1(T*.45f+own));
 // honeybee() trails streaks behind its first pair. A pair without size hides them.
 static constexpr HoneybeeRow none[]={{0,0,0},{1,0,0}};
 const HoneybeeWing wings[]={{{0,0,.26f},.001f,none,2,nullptr,0,{0,1,0},{1,0,0},0},
  {{.075f,.080f,.368f},.96f,emperorDragonflyFore,8,emperorDragonflyForeNet.v,emperorDragonflyForeNet.n,{.10f+.50f*push,1,-.32f*push},{1,-.10f-.50f*push,-.22f*push},0},
  {{-.075f,.080f,.364f},.91f,emperorDragonflyHind,8,emperorDragonflyHindNet.v,emperorDragonflyHindNet.n,{-.10f+.34f*push,1,-.36f*push},{1,.10f-.34f*push,-.22f*push},2.1f}};
 const HoneybeeKind h={tail,9,thorax,7,skull,6,{-.13f,0,.268f},{.225f,0,.270f},cut,5,
  {.345f,.078f,.288f},V{.106f,.090f,.122f}*(b.far?1.35f:1),red>.5f?0x86161cu:0x75562eu,{{.440f,.028f,.292f},{.462f,.040f,.318f},{.505f,.055f,.335f}},.0040f,{.440f,0,.180f},0,0,
  legs,wings+(b.near?0:1),b.near?3:2,nullptr,0,0xb7c9c8,red>.5f?0xa8352au:0x8a6a3au,0,0,27,.50f,.14f};
 const HoneybeePose P=honeybee(a,b,h,[&](const Spot &s){
  if(s.u<.5f){
   // Each segment is a little darker towards its end.
   const V c=mix(back,side*.85f,sm(.10f,-.8f,s.top))*(1-.16f*(honeybeeBand(cut,5,s.x)&1));return b.near?c:mix(c,line,.35f*sm(.85f,1,s.top));
  }
  if(s.u<1.5f)return mix(mix(back,chest,sm(.5f,-.7f,s.top))*(1-.22f*sq(sq(sin1(17*(s.x+.35f*s.z)+.4f)))),pale,.8f*sm(.86f,1,s.top));
  return mix(mix(line,face,sm(.33f,.40f,s.x)),face*.75f,sm(.20f,.15f,s.z));
 },[&](const Spot &s,int,int){return mix(leg,line,s.u>2.8f?.6f:0);});
 if(crowdLOD>1)return;
 {
  RedKingCrabOn on(P.head);
  // The upper eyes, which touch along the middle.
  if(!b.far)for(int j=-1;j<=1;j+=2)oval(pos(.334f,.050f*j,.326f),{.088f,.066f,.094f},dye(0x5e0f14,0x573219),6);
  if(b.near){const float e=mx(.01f,sat(b.eat));oval(pos(.480f,0,.165f),{.045f*e,.028f*e,.026f*e},rgb(0x4a4238),5);}
 }
 if(!b.near)return;
 {
  RedKingCrabOn on(P.rear);
  for(int j=-1;j<=1;j+=2)rod(pos(-.90f,j*.012f,Z[0]),pos(-.965f,j*.026f,Z[0]+.012f),k*.011f,k*.012f,chest,4);
  // The thin dark line on the back.
  for(int i=0;i<7;i++)for(int j=0;j<2;j++){
   const float x=i==0?-.890f:i<6?cut[i-1]:-.213f;
   morphoNet[2*i+j]={pos(x,(j?-1:1)*(.014f-.001f*i),curve(Z,X,9,x)+curve(Up,X,9,x)*1.015f+.003f),norm(axisZ),line};
  }
  morphoLay(1,6,false,false);
 }
 // Amber at the root of each wing, and the yellow cell near its tip.
 const float time=T*h.tempo+a.phase*3+own;const V glass=rgb(h.glass);
 for(int j=-1;j<=1;j+=2)for(int e=0;e<2;e++){
  const HoneybeeWing &w=wings[e+1];const HoneybeeBlade s=honeybeeBlade(h,w,P.body,j,time,P.air,rider?.6f:1);
  auto at=[&](float y,float c,float bow){return s.o+s.D*(y*w.span)+s.C*c+s.N*(bow-s.bend*y*y+(j>0?.006f:0)-.012f*(e+1));};
  const V up=norm(s.N),n=norm(up*.45f+norm(P.body.Z)*.7f);
  for(int r=0;r<3;r++)for(int i=0;i<=2;i++){
   const float c=mix(w.row[r].lead,w.row[r].trail,.5f*i);
   morphoNet[r*3+(j<0?2-i:i)]={at(w.row[r].y,c,.05f*c*(i==1))+up*(.003f*k),n,mix(glass,amber,r==0?.95f:r==1?e?.85f:.6f:e?.25f:0)};
  }
  morphoLay(2,2,false,false);
  for(int f=-1;f<=1;f+=2){
   for(int r=0;r<2;r++)for(int i=0;i<2;i++)morphoNet[2*r+(j*f<0?1-i:i)]={at(r?.955f:.865f,(r?-.018f:.012f)-.024f*i,0)+up*(.009f*k*f),n,rgb(0xe6b64a)};
   morphoLay(1,1,false,false);
  }
 }
}
}
