#pragma once
#include "seven-spot-ladybird.h"
// Hercules beetle. Olive wing cases with black spots, a black neck plate and
// strong hooked legs. The male carries a long horn on the plate, golden hair
// under it, and a shorter one on the head that closes against it. The female
// has no horns and is darker and rough.
namespace beasts {
// A streak of light high on each side of polished black armour.
V herculesBeetlePolish(V ink,float side,float top){return ink+rgb(0x55586a)*(.50f*sm(.90f,1,top*.87f+.5f*ab(side)));}
// One horn, given as x, z and half width, foot to tip.
void herculesBeetleHorn(const Beast &b,const V *q,int n,V ink,bool hairy){
 V p[8];float r[8];int m=0;
 for(int i=0;i<n;i++)if(b.near||!(i%(b.far?hairy?4:n:2))||i==n-1){p[m]=pos(q[i].x,0,q[i].y);r[m++]=q[i].z;}
 hose(p,r,m,[&](const Spot &s){
  const V c=herculesBeetlePolish(mix(ink,rgb(0x3a221a),.5f*sm(.75f,1,s.u)),s.side,s.top);
  // From afar the hair is only a golden underside.
  return mix(sevenSpotLadybirdShine(c,axisY*s.side+axisZ*s.top,.5f),rgb(0xb07a2c),hairy?.8f*sm(-.45f,-.8f,s.top)*sm(.10f,.25f,s.u)*sm(.95f,.8f,s.u):0);
 },b.close?10:b.near?7:b.far?4:5,1.12f,axisZ);
}
void draw88(const Call &a){
 Beast b=loose(a,.2f);const bool male=a.self.male(),dead=foldBody>0;const float kid=1-a.self.grown,own=TAU*b.idle.seed;
 static constexpr Station belly[]={{-.510f,.240f,.02f,.02f,.02f},{-.47f,.235f,.130f,.09f,.060f},{-.32f,.225f,.230f,.18f,.110f},{-.10f,.220f,.255f,.21f,.130f},{.10f,.220f,.245f,.20f,.125f},{.28f,.235f,.170f,.13f,.085f}};
 static constexpr Station lid[]={{-.565f,.236f,.000f,.000f,.000f},{-.548f,.233f,.100f,.082f,.022f},{-.490f,.227f,.190f,.166f,.040f},{-.380f,.221f,.262f,.246f,.052f},{-.220f,.217f,.292f,.292f,.058f},{-.050f,.217f,.288f,.303f,.056f},{.050f,.220f,.264f,.288f,.050f},{.100f,.224f,.225f,.250f,.045f},{.125f,.230f,.150f,.170f,.040f}};
 static constexpr Station plate[]={{.050f,.250f,.215f,.215f,.060f},{.085f,.250f,.262f,.258f,.085f},{.170f,.250f,.276f,.268f,.105f},{.265f,.252f,.246f,.244f,.105f},{.340f,.258f,.186f,.196f,.090f},{.385f,.265f,.115f,.130f,.060f}};
 static constexpr Station skull[]={{.330f,.262f,.075f,.065f,.060f},{.375f,.258f,.118f,.090f,.085f},{.440f,.250f,.114f,.084f,.085f},{.495f,.238f,.082f,.058f,.066f},{.530f,.228f,.055f,.034f,.042f},{.542f,.224f,.030f,.018f,.024f}};
 static constexpr RedKingCrabLeg legs[]={
  {{.245f,.165f,.195f},{.470f,.430f,.030f},{.380f,.300f,.030f},.250f,.235f,.120f,.22f,.008f,.45f,{.046f,.040f,.028f,.030f,.026f,.033f,.017f,.012f},.012f,{.25f,.4f,1}},
  {{.050f,.185f,.180f},{.040f,.560f,.030f},{.020f,.350f,.030f},.260f,.250f,.130f,.22f,.008f,.45f,{.048f,.041f,.029f,.030f,.026f,.034f,.017f,.012f},.012f,{0,.4f,1}},
  {{-.100f,.180f,.180f},{-.390f,.490f,.030f},{-.300f,.320f,.030f},.280f,.280f,.140f,.22f,.008f,.45f,{.051f,.043f,.031f,.031f,.027f,.036f,.017f,.012f},.012f,{-.2f,.4f,1}}};
 static constexpr HoneybeeWing wing[]={{{.060f,.120f,.400f},.98f,sevenSpotLadybirdRow,7,sevenSpotLadybirdVein,4,{-.97f,.02f,-.16f},{.10f,.97f,-.18f},0}};
 // The head horn comes up when it is watched, and now and then by itself.
 const float still=dead?0:(1-b.eat)*(1-b.move.go)*(1-b.rest);
 const float raise=dead?0:.20f*mx((1-b.eat)*encounter::gaze(a.x,a.y,a.heading,a.id).weight,.7f*still*sm(.55f,.95f,sin1(T*.5f+own)))-.18f*b.eat;
 auto up=[&](float x,float z){return z+(x-.36f)*raise;};
 Station head[6];for(int i=0;i<6;i++){head[i]=skull[i];head[i].z=up(head[i].x,head[i].z);}
 auto at=[&](V v){v.z=up(v.x,v.z);return v;};
 SevenSpotLadybirdKind q{belly,6,lid,9,plate,6,head,6,{.360f,0,.255f},{.090f,.130f,.420f},legs,wing,0x9a7d48,0x5a3a20,
  at({.425f,.098f,.272f}),{.036f,.032f,.040f},0x2a1c18,{at({.465f,.075f,.250f}),at({.520f,.135f,.285f}),at({.590f,.165f,.262f})},.0105f,.021f,at({.525f,0,.195f}),0xd98a35,.190f};
 q.gloss=male?.50f:.16f;q.seam=.30f;q.gait={0,.05f,.065f,.30f};q.crouch=.10f;q.lift=.80f;
 // Fresh ones are still brown.
 const V ink=mix(rgb(0x17151a),rgb(0x4a2a1c),.6f*kid),olive=mix(rgb(0x9c9444),rgb(0xa8743a),.5f*kid),bark=rgb(0x35261d);
 V toe[6],shin[6],way[6];U got=0;
 Beast plain=b;plain.close=false;
 const SevenSpotLadybirdPose P=sevenSpotLadybird(a,plain,q,[&](const Spot &s){
  if(s.u>3.5f)return rgb(0x5d4423);
  const float rough=sin1(61*s.x+3*sin1(37*s.y))*sin1(47*s.y+23*s.x);
  if(s.u>.5f)return s.u>2.5f?ink:male?herculesBeetlePolish(ink,s.side/root(sq(s.side)+sq(s.top)+1e-6f),s.top):mix(ink,bark,.5f+.4f*rough);
  // Dark along the front, the seam and the rim.
  const float dark=mx(sm(.02f,.09f,s.x),mx(sm(.86f,1,s.side),.6f*sm(.09f,0,s.side)));
  if(male)return mix(olive*(1+.05f*rough),ink,.9f*dark);
  return mix(mix(olive*.62f,bark,sm(-.42f,-.06f,s.x+.05f*rough))*(1+.16f*rough),ink,.8f*dark);
 },[&](const Spot &s,int i,int j){
  // The finished skin of a leg tells where its foot and its shin end.
  const int e=2*i+(j>0);
  if(b.near&&i<3&&j&&!(got>>e&1)&&sleeve.n>3){
   auto mid=[&](int r){V c={};for(int v=0;v<sleeve.sides;v++)c=c+sleeve.p[r][v];return c*(1.f/sleeve.sides);};
   const int n=sleeve.n-1;toe[e]=mid(n);way[e]=norm(toe[e]-mid(n-1));
   int r=n;while(r&&sleeve.at[r][0].u>2.95f)r--;
   shin[e]=mid(r);got|=1u<<e;
  }
  return mix(ink,rgb(0x3c2a24),.35f*sat(s.top)+.5f*sm(3,3.6f,s.u));
 });
 if(b.near){
  // Two hooks on every foot, and thorns where the shin ends.
  Fans fans(3);const V tip=rgb(0x4a3026),Z=norm(axisZ);
  for(int e=0;e<6;e++)if(got>>e&1){
   V out=way[e]-Z*dot(way[e],Z);out=norm(out+axisY*(.02f*(e&1?1:-1)));const V side=cross(Z,out);
   for(int j=-1;j<=1;j+=2){
    redKingCrabThorn(fans,toe[e],out+side*(.75f*j)-Z*.42f,.062f,.012f,ink,tip);
    redKingCrabThorn(fans,shin[e]+side*(.018f*j*b.k),way[e]+side*(.9f*j)+out*.3f,.055f,.012f,ink,tip);
   }
  }
 }
 if(crowdLOD<2){
  // Black spots, in other places on each case and each beetle.
  static constexpr V spots[]={{-.040f,.62f,.040f},{-.215f,.40f,.034f},{-.330f,.92f,.037f},{-.150f,1.12f,.030f},{-.105f,.12f,.026f},{-.420f,.48f,.024f},{-.270f,1.30f,.018f},{-.060f,1.20f,.018f}};
  const RedKingCrabShell dome(lid,9);
  for(int e=0;e<2;e++){
   RedKingCrabOn on(P.lid[e]);
   for(int i=0;i<(b.far?2:b.near?8:6);i++){
    const V s=spots[i];const float w=sin1(own*3+i*2.4f+e*1.7f),v=sin1(own*5+i*1.3f+e*2.9f),t=s.y+.10f*v,r=s.z*(1+.25f*w);
    sevenSpotLadybirdMark(dome,s.x+.022f*w,e?PI-t:t,r*(1.15f+.2f*v),r,ink,q.gloss*.7f,b.near?8:b.far?4:6,.5f*v,-9,9,b.far?.012f:b.near?.006f:.012f);
   }
  }
 }
 if(!male)return;
 const float big=1-.55f*kid;
 V high[]={{.215f,.400f,.112f},{.325f,.455f,.088f},{.440f,.525f,.062f},{.570f,.578f,.050f},{.710f,.600f,.044f},{.850f,.585f,.039f},{.970f,.532f,.031f},{1.045f,.468f,.007f}};
 V low[]={{.400f,.285f,.062f},{.480f,.322f,.046f},{.580f,.338f,.035f},{.690f,.345f,.030f},{.795f,.372f,.026f},{.870f,.418f,.019f},{.905f,.462f,.005f}};
 for(V &v:high){v.x=.215f+(v.x-.215f)*big;v.y=.400f+(v.y-.400f)*big;}
 for(V &v:low){v.x=.400f+(v.x-.400f)*big;v.y=up(v.x,.285f+(v.y-.285f)*big);}
 {
  RedKingCrabOn on(P.body);herculesBeetleHorn(b,high,8,ink,true);
  if(b.near){
   Fans fans(3);const float k=b.k;const V X=norm(axisX),Y=norm(axisY),Z=norm(axisZ);
   for(int j=-1;j<=1;j+=2)redKingCrabThorn(fans,pos(high[4].x,j*.034f,high[4].y-.012f),Y*(1.f*j)+X*.5f-Z*.35f,.055f,.020f,ink,ink);
   // A brush of hair in three rows.
   const int n=b.close?84:30;
   for(int i=0;i<n;i++){
    const float u=.9f+4.9f*(i+.5f)/n,f=u-fl(u),y=(i%3-1)*.55f;const V c=mix(high[int(u)],high[int(u)+1],f);
    const V o=pos(c.x,y*c.z,c.y-c.z*(1.04f-.35f*y*y)),d=norm(Z*-1.f+X*(.45f+.2f*sin1(7*i))+Y*(.5f*y)),e=norm(cross(d,Y));
    const float l=k*.036f*(.72f+.35f*rand1(U(i+9)))*sm(6.1f,4.6f,u),w=k*.027f;const V g=mix(rgb(0xc8892e),rgb(0xe0ae52),rand1(U(i+70)));
    const V out=norm(Y*(y+.01f)-Z*.4f);
    auto *rim=fans.add({o+d*l,out,g*1.1f});rim[0]={o+e*w,out,g*.8f};rim[1]={o+Y*w,out,g*.8f};rim[2]={o-e*w,out,g*.8f};rim[3]={o-Y*w,out,g*.8f};
   }
  }
 }
 if(crowdLOD>1)return;
 RedKingCrabOn on(P.head);herculesBeetleHorn(b,low,7,ink,false);
 if(b.near){
  Fans fans(4);
  for(int i=0;i<2;i++){const V c=low[i?4:3];redKingCrabThorn(fans,pos(c.x,0,c.y+c.z*.8f),axisZ+axisX*.35f,.042f-.010f*i,.017f,ink,ink);}
 }
}
}
