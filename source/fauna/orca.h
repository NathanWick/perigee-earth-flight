#pragma once
// Orca. A robust spindle with a blunt head, paddle flippers and sharp white
// marks. A bull's fin stands tall and straight, a cow's is low and hooked.
#include "dolphin.h"
namespace beasts {
// The body's skin with a sharp border. A crowd gets all its sides too.
template<class Paint,class Seam> void orcaSkin(const Fish &f,Paint paint,int rings,int sides,Seam seam){
 const int crowd=crowdLOD;
 crowdLOD=0;f.skin(paint,rings,sides,seam);crowdLOD=crowd;
}
// A sharp-edged mark on the left (j=1) or right skin: an ellipse round x and
// top (as in Spot), long and high its half sizes. slope raises its front, bend
// both its ends, taper widens the front. With j=0 it lies across the back at x,
// high is an angle, and bend brings its sides ahead.
struct OrcaMark {float x,top,len,high,slope=0,bend=0,taper=0;};
void orcaMark(const Fish &f,const OrcaMark &m,int j,Dye paint,int rows=4,int sides=20){
 const Beast &b=f.b;
 if(!b.close){rows=b.far?2:3;sides=b.near?14:crowdLOD>1?3:b.far?7:10;}
 open(sides);
 for(int r=0;r<rows;r++){
  const float s=1-float(r)/rows;
  for(int i=0;i<=sleeve.sides;i++){
   const float a=(j?-j:1)*TAU*(i%sleeve.sides)/sleeve.sides,p=s*cos1(a),q=s*sin1(a);
   const float h=m.high*(1+m.taper*p)*q,x=m.x+m.len*p+(j?0:m.bend*q*q),top=j?mx(-.99f,mn(.99f,m.top+m.slope*p+m.bend*p*p+h)):cos1(h);
   const int e=j?j:h<0?-1:1;const V o=f.rest(x,top,e);
   sleeve.p[r][i]=f.on(x,top,e,b.near?.005f:.010f);sleeve.at[r][i]={s,o.x,o.y,o.z,p,q};
  }
  sleeve.n++;
 }
 stitch(paint,false,true);
}
// Every so often a whale rolls: the head comes up for a breath, then dips.
// Call it after dolphinTilt. Returns how open the blowhole is.
float orcaRoll(const Call &a,float much=.13f){
 if(foldBody>0||a.mounted||bonds::ridden())return 0;
 const float t=a.phase*.42f+TAU*rand1(encounter::identity(a.id)),up=sm(.1f,1.f,sin1(t)),down=sm(.1f,1.f,sin1(t-1.5f));
 const float p=much*(up-down);const V x=axisX,z=axisZ;
 axisX=x*cos1(p)+z*sin1(p);axisZ=z*cos1(p)-x*sin1(p);
 return up*(1-down);
}
void draw48(const Call &a){
 Beast b=loose(a);
 const float grown=a.self.grown,young=1-grown,bull=a.self.male()?grown*grown:0;
 const float turn=dolphinTilt(a,.8f),blow=orcaRoll(a);
 static constexpr Station body[]={
  {-.97f,.004f,.020f,.026f,.026f},{-.88f,.002f,.034f,.058f,.054f},{-.74f,.002f,.064f,.102f,.096f},{-.55f,.003f,.124f,.166f,.152f},
  {-.32f,.002f,.200f,.244f,.216f},{-.08f,0,.258f,.298f,.258f},{.16f,0,.286f,.312f,.276f},{.38f,-.002f,.280f,.300f,.272f},
  {.56f,-.006f,.250f,.270f,.246f},{.70f,-.012f,.214f,.236f,.205f},{.80f,-.022f,.182f,.202f,.128f},{.88f,-.034f,.150f,.168f,.076f},
  {.94f,-.046f,.118f,.132f,.046f},{.98f,-.054f,.086f,.096f,.032f},{1.005f,-.060f,.056f,.060f,.022f},{1.018f,-.063f,.018f,.020f,.010f}};
 const float tempo=a.phase*2.06f;
 // A strong push, then a glide.
 Fish f(b,body,16,{tempo+.38f*sin1(tempo*.56f),1.f,.165f*(1+.2f*b.move.gallop),.26f,2.3f,true,0},1+.03f*bull,1,1-.04f*young);
 const V black=rgb(0x1a2027),back=rgb(0x232b34),gum=rgb(0xb87f82);
 // A calf's white is tinted orange.
 const V white=mix(rgb(0xf6f6f1),rgb(0xefae72),.72f*sm(.15f,1.f,young));
 const V grey=mix(rgb(0x7f8a95),back,.55f*young);
 const float own=TAU*b.idle.seed;
 const bool crowd=crowdLOD>1;
 // White from the chin to a point far behind, narrow between the flippers.
 auto seam=[&](float x){
  return -.42f-.30f*sm(.62f,.34f,x)+.10f*sm(.10f,-.12f,x)-.32f*sm(-.16f,-.46f,x)-.40f*sm(.72f,.80f,x);
 };
 auto coat=[&](const Spot &s){
  if(s.top<seam(s.x))return s.x>.77f?gum*(b.near?.75f:.4f):s.x<-.60f?black:white;
  const V c=mix(black,back,sm(-.1f,.9f,s.top));
  return crowd?mix(c,grey,sm(.5f,.8f,s.top)*sm(-.47f,-.40f,s.x)*sm(-.10f,-.17f,s.x)):c;
 };
 orcaSkin(f,coat,b.far?32:41,20,seam);
 const float bite=encounter::drinking?0:b.eat*(.60f+.40f*sin1(4.1f*T+own)),gap=.42f*bite+.005f*b.idle.breath,agape=mx(.1f,sm(.02f,.10f,gap));
 {
  FishFrame head(f,.74f);
  if(!crowd){
   Station jaw[]={{.60f,-.120f,.180f,.050f,.104f},{.70f,-.116f,.182f,.040f,.106f},{.78f,-.112f,.160f,.030f,.094f},{.86f,-.110f,.131f,.026f,.072f},
    {.92f,-.108f,.101f,.022f,.052f},{.96f,-.106f,.068f,.018f,.034f},{.984f,-.104f,.034f,.012f,.020f},{.994f,-.103f,.008f,.004f,.006f}};
   for(Station &s:jaw)s.z-=mx(0,s.x-.70f)*gap;
   shell(b,jaw,8,[&](const Spot &s){return b.near&&s.top>.6f&&s.x>.74f?mix(white,gum,sm(.1f,.5f,agape)):white;},12,16);
  }
  static constexpr float smile[]={-.112f,-.100f,-.090f,-.086f,-.086f,-.082f};
  dolphinSmile(f,.72f,1.008f,smile,6,rgb(0x0d1014));
  if(b.close)for(int j=-1;j<=1;j+=2)for(int i=0;i<7;i++){
   const float x=.78f+.028f*i,z=-.092f-.012f*(1-agape)-(x-.70f)*gap;const V p=pos(x,j*.86f*mix(.158f,.062f,sq(i/6.f)),z);
   rod(p,p+axisZ*(.026f*agape)-axisX*.005f,b.k*.0085f*agape,b.k*.002f*agape,rgb(0xfff8e6),4);
  }
  // The eye sits low, just ahead of the white patch.
  almond(b,{.745f,f.rest(.745f,-.04f).y-.012f,-.018f},.026f*(1+.25f*young),rgb(0x5a3b28),back*1.25f,.24f,.70f,.05f);
  if(b.near)oval(pos(.66f,0,f.above(.66f)-.018f),{.012f+.010f*blow,.026f,.006f},rgb(0x07090c),7);
 }
 // The grey saddle behind the fin, smoky at its rim, with an arm down each side.
 if(!crowd)orcaMark(f,{-.31f+.02f*sin1(own),0,.17f,1.05f,0,.13f,-.12f},0,[&](const Spot &s){return mix(grey,back,.8f*sm(.72f,1.f,s.u));},5,20);
 for(int j=-1;j<=1;j+=2){
  orcaMark(f,{.585f,.33f,crowd?.17f:.128f,crowd?.25f:.20f,-.09f,-.05f,-.18f},j,[&](const Spot &){return white;});
  // The side lobe of the belly's trident.
  if(!crowd)orcaMark(f,{-.27f,-.45f,.27f,.17f,-.34f,.02f,.10f},j,[&](const Spot &){return white;},4,20);
  // Broad paddles, larger on a bull. They steer against each other in a turn.
  const float big=1+.16f*bull-.06f*young,trim=.030f*sin1(f.s.phase*.5f+.4f*j)+.010f*b.idle.breath-.16f*j*turn;
  auto out=[&](float x,float y,float z){return V{.40f+(x-.40f)*big,.17f+(y-.17f)*big,-.15f+(z+.15f)*big};};
  f.fin({{.50f,.15f,-.150f},out(.44f,.42f,-.235f),out(.17f,.50f,-.330f),out(.02f,.44f,-.315f),{.25f,.14f,-.185f},.030f,{0,0,trim}},j,
   [&](const Spot &s){return mix(back,black,s.u);},crowd?6:9,10);
 }
 // With a rider the fin stands behind the saddle.
 const float e=bonds::ridden()?-.40f:0,g=e?-.075f:0;
 auto dorsal=[&](V cow,V tall){return mix(cow,tall,bull)+V{e,0,g};};
 const float calf=-.03f*young;
 f.fin({dorsal({.17f,0,.27f},{.20f,0,.27f}),dorsal({.03f,0,.52f+calf},{.03f,0,.70f}),dorsal({-.21f,0,.555f+calf},{-.12f,0,.82f}),
  dorsal({-.09f,0,.43f+calf},{-.150f,0,.60f}),dorsal({-.15f,0,.24f},{-.20f,0,.24f}),.032f,f.drag(-.1f,.15f)},1,
  [&](const Spot &s){return mix(back,black,s.u);},crowd?6:11,10);
 // White under the flukes, with a black edge.
 dolphinFlukes(f,-.86f,.003f,.38f,.44f+.03f*bull,.026f,[&](const Spot &s){
  return s.top<-.05f&&ab(s.side)<.9f?mix(white,black,sm(.80f,.96f,s.u)):black;});
 bonds::band(f.place({.14f,0,0}),f.place({.40f,0,0}),.318f*b.k,b.k,.54f);
}
}
