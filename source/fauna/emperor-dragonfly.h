#pragma once
#include "honeybee.h"
// Emperor dragonfly. Apple-green thorax, a long sky-blue abdomen with a dark
// line along the top, eyes that meet over the head and four clear wings. A
// relative fills in an EmperorDragonflyLook and calls emperorDragonfly().
namespace beasts {
struct EmperorDragonflyLook {
 const Station *abdomen;int n;  // Up to 12 stations, tail to front.
 V thorax,side,rear,belly,line; // side is the lower half of the thorax, rear the top of the abdomen.
 U eye,crown,face,leg,shin,veins;
 V amber;float stain;           // Colour at the base of the wings, and how strong.
 float stripe=.34f;             // Half width of the line on the back, in radians. 0 for none.
 float span=1,clasp=.075f;      // Wing length, and that of the claspers on the tail.
};
constexpr float emperorDragonflyCut[]={-1.075f,-.945f,-.785f,-.615f,-.445f,-.290f};
// Only these stand out as plates, to save corners.
constexpr float emperorDragonflyPlate[]={-1.075f,-.615f,-.290f};
constexpr HoneybeeRow emperorDragonflyFore[]={{0,.015f,-.030f},{.10f,.030f,-.090f},{.28f,.040f,-.150f},{.50f,.036f,-.178f},{.70f,.030f,-.172f},{.86f,.015f,-.145f},{.95f,-.015f,-.115f},{1,-.055f,-.080f}};
constexpr HoneybeeRow emperorDragonflyHind[]={{0,.015f,-.070f},{.08f,.030f,-.205f},{.23f,.036f,-.262f},{.45f,.032f,-.250f},{.68f,.026f,-.205f},{.85f,.008f,-.155f},{.95f,-.020f,-.118f},{1,-.060f,-.085f}};
// Long veins, the cross veins between them and the dark cell near the tip.
struct EmperorDragonflyNet {
 HoneybeeVein v[32]={};int n=0;
 constexpr EmperorDragonflyNet(const HoneybeeRow *r){
  for(int i=0;i<7;i++){
   v[n++]={r[i].y,.02f,r[i+1].y,.02f,i<6?.0080f:.0045f};v[n++]={r[i].y,.50f,r[i+1].y,.50f,.0048f};
   if(i<5)v[n++]={r[i].y,.18f,r[i+1].y,.18f,.0055f};
   if(i)v[n++]={r[i].y,.02f,r[i].y,.97f,.0042f};
   if(i>1&&i<4){const float m=.5f*(r[i].y+r[i+1].y);v[n++]={m,.50f,m,.97f,.0038f};}
  }
  v[n++]={.880f,.10f,.945f,.10f,.017f};
 }
};
constexpr EmperorDragonflyNet emperorDragonflyForeNet(emperorDragonflyFore),emperorDragonflyHindNet(emperorDragonflyHind);
// It hangs still on one spot, then darts to the next and turns a little.
void emperorDragonflyHover(const Call &a,const Beast &b){
 const float own=TAU*b.idle.seed,air=a.mounted||bonds::ridden()||foldBody>0?0:1-b.rest;
 // honeybee() bobs and lifts the nose. Take most of that away again.
 origin=origin-axisZ*(air*.8f*(.055f*sin1(T*2.6f+own)+.022f*sin1(T*5.9f+own)))-axisY*(air*.05f*sin1(T*1.3f+own));
 const float t=T/1.9f+own,n=fl(t),u=sm(0,.11f,t-n);const U seed=U(b.idle.seed*9973);
 auto spot=[&](int e){return mix(rand1(seed+(U(int(n))&4095)*7+e),rand1(seed+(U(int(n)+1)&4095)*7+e),u)-.5f;};
 origin=origin+(axisX*spot(0)+axisY*spot(1)+axisZ*(.7f*spot(2)))*(.24f*air);
 const float yaw=.36f*spot(3)*air,nose=(1-b.rest)*(foldBody>0?0:.19f+.06f*sat(b.move.speed*.3f));V x=axisX;
 axisX=x*cos1(yaw)+axisY*sin1(yaw);axisY=axisY*cos1(yaw)-x*sin1(yaw);
 x=axisX;axisX=x*cos1(nose)-axisZ*sin1(nose);axisZ=axisZ*cos1(nose)+x*sin1(nose);
}
ONE_COPY void emperorDragonfly(const Call &a,const EmperorDragonflyLook &q){
 Beast b=loose(a);const float k=b.k,own=TAU*b.idle.seed;const bool dead=foldBody>0;
 emperorDragonflyHover(a,b);
 // The tip of the abdomen rises and sinks slowly at rest.
 Station tail[12];const float sway=dead?-.12f:.045f*b.rest*sin1(T*.9f+own)+.012f*(1-b.rest)*sin1(T*3+own);
 for(int i=0;i<q.n;i++){tail[i]=q.abdomen[i];tail[i].z+=sway*sq((q.abdomen[i].x+.10f)/1.08f);}
 static constexpr Station thorax[]={{-.175f,.268f,.045f,.040f,.045f},{-.140f,.268f,.090f,.080f,.090f},{-.050f,.268f,.128f,.122f,.128f},{.050f,.262f,.136f,.128f,.142f},{.140f,.258f,.118f,.098f,.122f},{.205f,.264f,.072f,.062f,.070f},{.245f,.272f,.038f,.034f,.036f}};
 static constexpr Station head[]={{.232f,.280f,.030f,.030f,.030f},{.262f,.278f,.080f,.070f,.080f},{.340f,.262f,.095f,.070f,.110f},{.410f,.245f,.086f,.072f,.100f},{.452f,.236f,.066f,.058f,.080f},{.474f,.230f,.028f,.026f,.036f}};
 RedKingCrabLeg legs[]={
  {{.150f,.050f,.155f},{.270f,.022f,.115f},{.330f,.190f,.004f},.15f,.15f,.09f,.25f,.004f,.30f,{.024f,.019f,.017f,.014f,.013f,.010f,.009f,.005f},0,{.5f,.6f,.7f}},
  {{.070f,.060f,.140f},{.215f,.022f,.085f},{.120f,.330f,.004f},.19f,.20f,.10f,.25f,.004f,.30f,{.025f,.020f,.017f,.014f,.013f,.010f,.009f,.005f},0,{.3f,.6f,.8f}},
  {{-.020f,.060f,.140f},{.140f,.022f,.060f},{-.190f,.310f,.004f},.23f,.24f,.11f,.25f,.004f,.30f,{.027f,.021f,.018f,.015f,.014f,.010f,.009f,.005f},0,{-.1f,.6f,.8f}}};
 // In flight the knees point outward and the shins meet below: a basket.
 for(auto &l:legs)l.pole=mix(V{.25f,1,-.05f},l.pole,b.rest);
 // honeybee() trails streaks behind its first pair. A pair without size hides them.
 static constexpr HoneybeeRow none[]={{0,0,0},{1,0,0}};
 const HoneybeeWing wings[]={{{0,0,.26f},.001f,none,2,nullptr,0,{0,1,0},{1,0,0},0},
  {{.075f,.070f,.372f},q.span,emperorDragonflyFore,8,emperorDragonflyForeNet.v,emperorDragonflyForeNet.n,{.10f,1,-.01f},{1,-.10f,.04f},0},
  {{-.075f,.070f,.368f},q.span*.95f,emperorDragonflyHind,8,emperorDragonflyHindNet.v,emperorDragonflyHindNet.n,{-.10f,1,-.03f},{1,.10f,.04f},2.1f}};
 const HoneybeeKind h={tail,q.n,thorax,7,head,6,{-.13f,0,.268f},{.225f,0,.270f},emperorDragonflyPlate,3,
  {.345f,.076f,.288f},V{.106f,.090f,.122f}*(b.far?1.35f:1),q.eye,{{.440f,.028f,.292f},{.462f,.040f,.318f},{.505f,.055f,.335f}},.0040f,{.440f,0,.180f},0,0,
  legs,wings+(b.near?0:1),b.near?3:2,nullptr,0,0xaac3c8,q.veins,0,0,27,.50f,.14f};
 const V face=rgb(q.face),leg=rgb(q.leg),shin=rgb(q.shin);
 V J[6][4]={};int last=-1;
 const HoneybeePose P=honeybee(a,b,h,[&](const Spot &s){
  if(s.u<.5f){
   V c=mix(q.rear,q.belly,sm(.05f,-.75f,s.top));
   // Further off the line on the back is part of the skin.
   return b.near||q.stripe<=0?c:mix(c,q.line,.75f*sm(.80f,1,s.top));
  }
  if(s.u<1.5f){
   V c=mix(q.thorax,q.side,sm(.25f,-.8f,s.top));
   c=c*(1-.30f*sq(sq(sin1(17*(s.x+.35f*s.z)+.4f))));
   return mix(c,q.thorax*.62f,.7f*sm(.86f,1,s.top)*sm(.12f,.06f,s.x));
  }
  return mix(mix(q.line,face,sm(.33f,.40f,s.x)),face*.70f,sm(.20f,.15f,s.z));
 },[&](const Spot &s,int i,int j){
  // Remember the joints: the spines stand between them.
  const int e=2*i+(j>0);
  if(b.near&&e!=last&&sleeve.n>12){
   last=e;for(int r=0;r<sleeve.n;r++)for(int g=1;g<=4;g++)if(ab(sleeve.at[r][0].u-g)<.02f){V c={};for(int v=0;v<sleeve.sides;v++)c=c+sleeve.p[r][v]*(1.f/sleeve.sides);J[e][g-1]=c;}
  }
  return mix(leg,shin,s.u>0?sm(.7f,1.2f,s.u):1);
 });
 if(crowdLOD>1)return;
 {
  RedKingCrabOn on(P.head);
  // The upper eyes, which touch along the middle.
  if(!b.far)for(int j=-1;j<=1;j+=2)oval(pos(.334f,.050f*j,.326f),{.088f,.066f,.094f},rgb(q.crown),6);
  if(b.near){const float e=mx(.01f,sat(b.eat));oval(pos(.480f,0,.165f),{.045f*e,.028f*e,.026f*e},rgb(0x4a4238),5);}
 }
 if(!b.near)return;
 {
  RedKingCrabOn on(P.rear);
  const Station &e=tail[0];
  for(int j=-1;j<=1;j+=2)rod(pos(e.x+.02f,j*.012f,e.z),pos(e.x-q.clasp,j*.030f,e.z+.008f),k*.010f,k*.013f,q.line,4);
  if(q.stripe>0){
   float X[12],Z[12],W[12],Up[12];for(int i=0;i<q.n;i++){X[i]=tail[i].x;Z[i]=tail[i].z;W[i]=tail[i].w;Up[i]=tail[i].up;}
   // Narrow in the middle of each segment, wide where it ends.
   int m=0;
   for(int i=0;i<7;i++){
    const float x0=i?emperorDragonflyCut[i-1]+.005f:tail[1].x,x1=i<6?emperorDragonflyCut[i]-.005f:-.165f;
    static constexpr float at[]={0,.10f,.32f,1},wide[]={2.9f,1.6f,.80f,.75f};
    for(int r=0;r<4;r++)for(int c=0;c<=2;c++){
     const float x=mix(x0,x1,at[r]),t=(c-1)*q.stripe*wide[r],w=curve(W,X,q.n,x)*1.07f+.005f,u=curve(Up,X,q.n,x)*1.07f+.005f;
     morphoNet[m++]={pos(x,-w*sin1(t),curve(Z,X,q.n,x)+u*cos1(t)),norm(axisZ*cos1(t)-axisY*sin1(t)),q.line};
    }
   }
   morphoLay(2,m/3-1,false,false);
  }
 }
 {
  // Spines along both sides of the shins.
  Fans fans(3);
  for(int e=0;e<6;e++)for(int i=0;i<(b.close?2:0);i++){
   const V p=J[e][0],m=J[e][2],t=J[e][3];const float u=(i+1)/3.f;
   const V c=u<.75f?mix(p,m,u/.75f):mix(m,t,(u-.75f)*2.f),d=norm(t-p),s=norm(cross(d,P.body.X+P.body.Z*.3f));
   redKingCrabThorn(fans,c,s*float(i&1?1:-1)+d*.5f,.042f,.0055f,shin,shin);
  }
 }
 if(q.stain<=0)return;
 // A wash of colour at the base of each wing, seen from above, on the same corners as the wing.
 const float amp=a.mounted||bonds::ridden()?.6f:1,time=T*h.tempo+a.phase*3+own;const V glass=rgb(h.glass);
 for(int j=-1;j<=1;j+=2)for(int e=0;e<2;e++){
  const HoneybeeWing &w=wings[e+1];const HoneybeeBlade s=honeybeeBlade(h,w,P.body,j,time,P.air,amp);
  {
   const V n=norm(norm(s.N)*.45f+norm(P.body.Z)*.7f);
   for(int r=0;r<3;r++)for(int i=0;i<=2;i++){
    const float y=w.row[r].y,c=mix(w.row[r].lead,w.row[r].trail,.5f*i);
    morphoNet[r*3+(j<0?2-i:i)]={s.o+s.D*(y*w.span)+s.C*c+s.N*(.05f*c*(i==1)-s.bend*y*y+(j>0?.006f:0)-.012f*(e+1))+norm(s.N)*(.003f*k),n,mix(glass,q.amber,q.stain*(r==0?1:r==1?e?.8f:.4f:0))};
   }
   morphoLay(2,2,false,false);
  }
 }
}
void draw85(const Call &a){
 const bool male=a.self.male();const float kid=1-a.self.grown;
 static constexpr Station slim[]={{-1.180f,.262f,.018f,.014f,.014f},{-1.160f,.262f,.040f,.028f,.028f},{-1.080f,.264f,.050f,.040f,.038f},{-.960f,.266f,.053f,.046f,.044f},{-.780f,.268f,.050f,.046f,.046f},{-.560f,.270f,.048f,.046f,.048f},{-.380f,.270f,.046f,.046f,.050f},{-.270f,.270f,.058f,.060f,.064f},{-.180f,.268f,.076f,.074f,.082f},{-.110f,.268f,.060f,.055f,.060f}};
 EmperorDragonflyLook q={slim,10,rgb(0x74b83a),rgb(0x9fcf5a),male?rgb(0x3d9fe0):rgb(0x5fa36a),male?rgb(0x7fc0e4):rgb(0x9dbb7c),male?rgb(0x15202c):rgb(0x3b2a1c),
  male?0x1c625cu:0x47803fu,male?0x296a8cu:0x3f7a5cu,0xb9c860,0x6b4a26,0x17130f,0x2b2620,rgb(0xb98f3c),male?.25f:.55f};
 // A young one is still pale.
 q.thorax=mix(q.thorax,rgb(0xb4c98a),.6f*kid);q.rear=mix(q.rear,rgb(0xa9bfa0),.6f*kid);q.line=mix(q.line,rgb(0x6b5a44),.6f*kid);
 if(!male){q.stripe=.46f;q.clasp=.055f;}
 emperorDragonfly(a,q);
}
}
