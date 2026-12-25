#pragma once
#include "seven-spot-ladybird.h"
// Jewel beetle. A long pointed body in polished metallic green, a copper-red
// stripe along each wing case that turns violet at a slant, big dark eyes at
// the corners of a short head, and saw-toothed feelers.
namespace beasts {
// How squarely a place on the current frame faces the eye. A crowd shares one
// picture, so there it is fixed.
float jewelBeetleFace(const Spot &s,float side,float top){
 if(crowdLOD)return .72f;
 const V n=norm(axisY*side+axisZ*(top+.001f)),p=pos(s.x,s.y,s.z);
 return sat(dot(n,norm(::eye-modelTile-p)));
}
// Half the width of a shell at x.
float jewelBeetleWide(const Station *s,int n,float x){int i=0;while(i<n-2&&x>s[i+1].x)i++;return mix(s[i].w,s[i+1].w,sat((x-s[i].x)/(s[i+1].x-s[i].x)));}
// Metal: gold seen squarely, then its own colour, then blue at a slant.
V jewelBeetleMetal(float face,V gold,V own,V slant){return mix(mix(slant,own,sm(.12f,.55f,face)),gold,.75f*sm(.70f,1.f,face));}
void draw89(const Call &a){
 Beast b=loose(a,.2f);const bool male=a.self.male(),dead=foldBody>0;const float kid=1-a.self.grown,own=TAU*b.idle.seed,wide=male?1.f:1.09f;
 static constexpr Station under[]={{-.760f,.235f,.02f,.02f,.02f},{-.70f,.232f,.062f,.050f,.045f},{-.50f,.225f,.145f,.12f,.090f},{-.25f,.220f,.198f,.17f,.125f},{0,.220f,.212f,.19f,.140f},{.20f,.225f,.200f,.17f,.130f},{.36f,.240f,.130f,.11f,.080f}};
 static constexpr Station cases[]={{-.830f,.240f,.000f,.000f,.000f},{-.812f,.239f,.036f,.032f,.012f},{-.730f,.234f,.092f,.090f,.026f},{-.580f,.226f,.158f,.166f,.040f},{-.380f,.220f,.215f,.238f,.050f},{-.150f,.218f,.242f,.286f,.054f},{.060f,.219f,.244f,.297f,.052f},{.160f,.222f,.226f,.272f,.046f},{.205f,.228f,.180f,.200f,.040f}};
 static constexpr Station shield[]={{.150f,.250f,.205f,.215f,.080f},{.180f,.250f,.236f,.246f,.105f},{.250f,.250f,.240f,.244f,.120f},{.350f,.250f,.215f,.214f,.120f},{.420f,.252f,.188f,.178f,.110f},{.445f,.254f,.150f,.135f,.090f}};
 static constexpr Station head[]={{.390f,.258f,.120f,.105f,.090f},{.430f,.256f,.162f,.138f,.120f},{.490f,.248f,.158f,.130f,.128f},{.545f,.234f,.118f,.098f,.110f},{.585f,.218f,.072f,.060f,.074f},{.602f,.210f,.034f,.028f,.036f}};
 Station belly[7],lid[9];
 for(int i=0;i<7;i++){belly[i]=under[i];belly[i].w*=wide;}
 for(int i=0;i<9;i++){lid[i]=cases[i];lid[i].w*=wide;}
 static constexpr float thick[]={.034f,.030f,.024f,.024f,.021f,.018f,.016f,.009f};
 RedKingCrabLeg legs[]={
  {{.290f,.150f,.170f},{.440f,.395f,.004f},{.400f,.250f,.004f},.205f,.190f,.090f,.25f,.006f,.35f,{},.006f,{.25f,.4f,1}},
  {{.060f,.175f,.160f},{.060f,.475f,.004f},{.050f,.290f,.004f},.215f,.205f,.095f,.25f,.006f,.35f,{},.006f,{0,.4f,1}},
  {{-.140f,.165f,.160f},{-.370f,.430f,.004f},{-.290f,.270f,.004f},.235f,.230f,.105f,.25f,.006f,.35f,{},.006f,{-.2f,.4f,1}}};
 for(auto &l:legs)for(int i=0;i<8;i++)l.r[i]=thick[i];
 // Standing, it now and then lifts both forelegs and draws its feelers through them.
 const float calm=dead?0:(1-b.move.go)*(1-sat(b.eat))*(1-b.rest),clean=b.far?0:calm*sm(.45f,.85f,-sin1(T*.28f+own)),rub=sin1(T*6+own);
 legs[0].stand=mix(legs[0].stand,V{.640f,.100f+.012f*rub,.150f+.045f*rub},clean);
 legs[0].pole=mix(legs[0].pole,V{0,1,-.15f},clean);
 static constexpr HoneybeeWing wing[]={{{.090f,.120f,.410f},.94f,sevenSpotLadybirdRow,7,sevenSpotLadybirdVein,6,{-.98f,.02f,-.14f},{.10f,.97f,-.18f},0}};
 // The kind's own feelers stay hidden in the head: these have teeth.
 constexpr V in={.47f,.03f,.25f};
 SevenSpotLadybirdKind q{belly,7,lid,9,shield,6,head,6,{.410f,0,.250f},{.140f,.150f,.420f},legs,wing,0x85857a,0x3a3024,
  {.487f,.128f,.268f},{.076f,.056f,b.near?.104f:.088f},b.near?0x22120fu:0x4a2e26u,{in,in,in},.006f,.006f,{.575f,0,.165f},0x7fae45,.270f};
 q.gloss=.62f;q.seam=.40f;q.cols=12;q.crouch=.10f;q.swing=.95f;q.lift=.72f;q.gait={0,.05f,.070f,.30f};
 const V green=mix(rgb(0x0fa83e),rgb(0x7fae3c),.5f*kid),gold=mix(rgb(0x62c42c),rgb(0xc9cf62),.5f*kid),blue=rgb(0x07877c);
 const V red=mix(rgb(0xab1c1e),rgb(0xc77a4a),.5f*kid),copper=rgb(0xcb4a24),violet=rgb(0x6a1c86);
 const float half=b.near?.135f:.16f,mid=b.far?.36f:.42f;
 // Only the cases need the finest net: it is turned on when they come.
 const bool close=b.close;b.close=false;
 const SevenSpotLadybirdPose P=sevenSpotLadybird(a,b,q,[&](const Spot &s){
  if(s.u<1.5f)b.close=close;else if(s.u<2.5f)b.close=false;
  if(s.u>3.5f)return rgb(0x3d3a22);
  const bool lidded=s.u<.5f;
  // On a case the lean follows from how far down its side the place lies.
  const float side=lidded?s.y/mx(.02f,jewelBeetleWide(lid,9,s.x)):s.side,f=jewelBeetleFace(s,side,s.top);
  V c=jewelBeetleMetal(f,gold,green,blue);
  if(lidded){
   const float r=ab(s.side-mid)/half,on=sm(1.25f,.65f,r);
   // Fine ribs, and gold where green turns to red.
   if(close)c=c*(1+.09f*sin1(PI*(s.side*11+.5f)));
   const V stripe=jewelBeetleMetal(f,copper,red,violet);
   if(b.near)c=mix(c,rgb(0xc9a024),.55f*sm(1.7f,1.1f,r)*(1-on));
   return mix(c,stripe,on);
  }
  if(s.u>2.5f)return s.top>0?mix(blue,rgb(0x1fb6a0),.6f*f):mix(rgb(0xb8622a),c,.35f+.35f*sin1(38*s.x));
  if(s.u<1.5f){
   const float r=ab(ab(s.side)-.56f)/.20f;
   if(b.near)c=mix(c,jewelBeetleMetal(f,copper,red,violet),.85f*sm(1.2f,.5f,r)*sm(.0f,.25f,s.top));
   return c;
  }
  return mix(c,copper,.35f*sm(.50f,.60f,s.x));
 },[&](const Spot &s,int,int){return !b.far&&s.u<=0&&s.top>=1?rgb(0x1d3f3a):mix(mix(rgb(0x0b7a4a),rgb(0x37b04a),b.far?0.f:.5f+.5f*s.top),rgb(0x1f4a3c),sm(2.9f,3.5f,s.u));});
 if(crowdLOD>1)return;
 RedKingCrabOn on(P.head);
 const float eat=dead?0:sat(b.eat),size=male?1.f:.88f;
 if(!b.far)for(int j=-1;j<=1;j+=2){
  const float tap=(.035f*sin1(T*mix(2.6f,7,b.move.go)+own+1.9f*j)+.05f*b.idle.twitch(j))*(1-.8f*b.rest)*(dead?0:1);
  const V F={.560f,.052f,.262f};V E={.625f,.095f,.318f+.3f*tap},G={.625f+.185f*size,.235f+.3f*tap-.05f*b.rest,.350f+tap-.09f*b.rest-.05f*eat};
  E=mix(E,V{.640f,.085f,.250f},clean);G=mix(G,V{.665f,.110f,.085f+.03f*rub},clean);
  auto at=[&](float u){const V p=u<.3f?mix(F,E,u/.3f):mix(E,G,(u-.3f)/.7f)+V{0,0,.035f*(1-clean)}*(4*(u-.3f)*(1-u));return pos(p.x,j*p.y,p.z);};
  const V ink=rgb(0x1d3f3a);V p[7];float r[7];const int n=b.near?7:3;
  for(int i=0;i<n;i++){const float u=float(i)/(n-1);p[i]=at(u);r[i]=mix(.014f,.007f,u);}
  hose(p,r,n,[&](const Spot &){return ink;},b.near?4:3);
  if(!b.near)continue;
  // A row of flat teeth along the front edge.
  Fans fans(3);
  for(int i=0;i<7;i++){
   const float u=.36f+.094f*i;const V d=norm(at(u+.02f)-at(u-.02f)),w=norm(cross(axisZ,d));
   redKingCrabThorn(fans,at(u),w*(-1.f*j)+d*.55f,.036f-.0016f*i,.015f,ink,ink*1.3f);
  }
 }
 if(!b.near)return;
 // A leaf held at the mouth, with a bite taken out of its edge.
 const float s=encounter::drinking?0:eat,chew=.008f*sin1(T*9);const V tip=pos(.600f,0,.160f+chew*s);
 for(int face=-1;face<=1;face+=2){
  const V N=norm(axisX*.55f+axisZ)*float(face);
  for(int i=0;i<=6;i++)for(int e=0;e<=2;e++){
   const float u=i/6.f,w=s*(i==1?.020f:.090f*root(sat(4*u*(1-u)))),v=face>0?e-1.f:1.f-e;
   const V p=tip+(axisX*(.22f*u)-axisZ*(.13f*u*u+.02f*u)+axisY*(w*v)+axisZ*(.25f*w*ab(v)))*s;
   morphoNet[i*3+e]={p+N*(.002f*b.k*s),N,mix(rgb(0x4f8f35),rgb(0xa9cc62),ab(v)<.5f?.7f:.12f*(i&1))};
  }
  morphoLay(2,6,false,false);
 }
}
}
