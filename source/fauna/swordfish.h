#pragma once
// Swordfish. A round, stiff body, deepest behind the head, a flat sword a
// third of its length, a big blue eye, a tall sickle of a fin far forward, one
// keel on each side of the tail root and a wide crescent. No pelvic fins.
#include "dolphin.h"
namespace beasts {
// A fish's eye without lids: one low dome with a dark pupil, a coloured ring
// and a rim. (x,y,z) is its middle on the skin, tilt turns it up.
void swordfishEye(const Beast &b,V at,float r,V iris,V rim,float ahead=.24f,float tilt=.34f){
 if(b.far)return;
 for(int j=-1;j<=1;j+=2){
  const V c=pos(at.x,j*at.y,at.z);
  if(!b.near){oval(c,{r*.75f,r*.4f,r*.75f},mix(iris,rgb(0x0b1018),.8f),5);continue;}
  const V out=norm(norm(axisX)*ahead+norm(axisY)*float(j)+norm(axisZ)*tilt),up=norm(axisZ-out*dot(axisZ,out)),side=cross(up,out);
  static constexpr float wide[]={1.14f,1.f,.90f,.86f,.54f,.50f};
  const V ink=rgb(0x0a0d14),col[]={rim,ink,ink,iris*.62f,iris*1.25f,ink};
  open(b.close?11:8);
  for(int i=0;i<6;i++){
   const float w=r*wide[i],h=r*(i?.50f*root(1.02f-sq(wide[i]))+.06f:-.34f);
   ring(c+out*(b.k*h),side*b.k,up*b.k,w,w,w,{float(i),0,0,0,0,0});
  }
  stitch([&](const Spot &s){return col[int(s.u+.5f)];},false);
  oval(c+out*(b.k*r*.52f)+up*(b.k*r*.36f)+axisX*(r*.26f),{r*.19f,r*.08f,r*.19f},rgb(0xffffff),6);
 }
}
void draw40(const Call &a){
 Beast b=loose(a);
 // Tail to snout. The brow slopes down into the sword.
 Station body[]={
  {-.97f,.006f,.020f,.026f,.024f},{-.90f,.006f,.040f,.034f,.032f},{-.80f,.006f,.044f,.048f,.046f},{-.64f,.004f,.072f,.088f,.086f},
  {-.42f,.002f,.114f,.146f,.142f},{-.18f,0,.148f,.192f,.180f},{.06f,0,.168f,.220f,.200f},{.26f,0,.172f,.222f,.202f},
  {.42f,0,.162f,.202f,.186f},{.56f,-.002f,.138f,.160f,.146f},{.67f,-.004f,.110f,.114f,.094f},{.76f,-.006f,.082f,.074f,.050f},
  {.84f,-.006f,.058f,.041f,.026f},{.90f,-.006f,.044f,.024f,.016f}};
 // Far away the jaw is part of the body.
 if(b.far){body[9].down=.174f;body[10].down=.128f;body[11].down=.082f;}
 const float young=1-a.self.grown,cow=a.self.male()?0:a.self.grown,own=TAU*b.idle.seed,rest=b.rest*(1-foldBody);
 const float bite=encounter::drinking||foldBody>0?0:b.eat,eyeSize=b.near?1:.8f;
 const V ax=axisX,ay=axisY,az=axisZ;
 float turn=dolphinTilt(a,.8f);
 // Feeding, it slashes: the whole fish swings, the head furthest.
 const float slash=bite*sin1(4.4f*T+own);
 {
  // Resting, it basks a little on its side.
  const float y=.13f*slash,r=.20f*rest+.10f*slash,c=cos1(y),s=sin1(y);
  const V side=axisY*c-axisX*s;axisX=axisX*c+axisY*s;
  axisY=side*cos1(r)+axisZ*sin1(r);axisZ=axisZ*cos1(r)-side*sin1(r);
 }
 turn=.6f*turn+.30f*slash;
 // Only the last half bends, with quick short beats.
 Fish f(b,body,14,{a.phase*5.3f,.95f,.150f*(1+.25f*b.move.gallop)*(1-.5f*rest),-.02f,2.1f,false,turn},
  1-.10f*young+.05f*cow,1-.06f*young,1-.08f*young+.06f*cow);
 const V back=rgb(0x1f3149),bronze=rgb(0x66605a),steel=rgb(0x6f8ba1),silver=rgb(0xd3dde0),belly=rgb(0xeef1ec),
  dark=rgb(0x18222f),gum=rgb(0x54474e);
 // Dark blue, a bronze gleam below it, then silver. The flank flashes where
 // the beat turns it to the light.
 auto metal=[&](const Spot &s){
  const float h=s.top+.06f*(blot(s.x,s.y,s.z,.10f)-.5f)+.22f*sm(.55f,.95f,s.x);
  V c=mix(belly,silver,sm(-.80f,-.35f,h));
  c=mix(c,steel,sm(-.34f,.10f,h));
  c=mix(c,bronze,sm(.05f,.38f,h));
  c=mix(c,back,sm(.32f,.74f,h));
  // Young ones wear faint bars.
  if(young>.3f&&s.x<.45f)c=c*(1-.13f*young*sm(.1f,.7f,sin1(26*s.x+own))*sm(-.5f,0,h));
  const float gleam=sm(-.42f,-.12f,h)*sm(.34f,.02f,h);
  return mix(c,rgb(0xf4f6f0),gleam*(.34f+.22f*s.side*sin1(f.s.phase+2.1f*s.x)));
 };
 f.skin([&](const Spot &s){return s.x>.61f&&s.top<-.62f?b.far?steel:gum:metal(s);},25,20);
 const float gap=.012f+.24f*bite*(.6f+.4f*sin1(4.4f*T+own+1.2f))+.008f*b.idle.breath;
 {
  FishFrame head(f,.66f);
  // The sword: wide, flat and stiff, with sharp edges.
  static constexpr Station sword[]={{.78f,-.006f,.060f,.026f,.014f},{.88f,-.006f,.051f,.022f,.014f},{1.04f,-.004f,.041f,.015f,.012f},
   {1.26f,0,.032f,.011f,.010f},{1.48f,.005f,.021f,.008f,.007f},{1.58f,.008f,.011f,.005f,.005f},{1.61f,.009f,.003f,.002f,.002f}};
  if(b.far)rod(pos(.80f,0,-.004f),pos(1.61f,0,.009f),b.k*.036f,0,rgb(0x55616f),3);
  else shell(b,sword,7,[&](const Spot &s){return mix(mix(rgb(0x8d9297),mix(back,rgb(0x3f4d62),sm(.80f,1.15f,s.x)),sm(-.25f,.45f,s.top)),rgb(0x9fa9b0),.35f*sm(.75f,1,ab(s.side)));},9,8);
  // The short pointed lower jaw. Its corner lies behind the eye.
  Station jaw[]={{.46f,-.085f,.110f,.030f,.088f},{.55f,-.086f,.114f,.030f,.075f},{.64f,-.078f,.097f,.022f,.052f},{.73f,-.062f,.066f,.014f,.028f},{.81f,-.046f,.036f,.009f,.015f},{.86f,-.038f,.010f,.005f,.006f}};
  for(Station &s:jaw){s.z-=mx(0,s.x-.53f)*gap;s.down*=1+.10f*cow;}
  if(!b.far)shell(b,jaw,6,[&](const Spot &s){return s.x>.53f&&s.top>.45f?gum:mix(silver,belly,sm(.1f,-.6f,s.top));},8,10);
  // Low on the cheek, large and deep blue.
  const V e=f.rest(.625f,.20f);
  swordfishEye(b,{e.x,e.y-.016f,e.z},.055f*(1+.22f*young)*eyeSize,rgb(0x2a72bd),rgb(0x8d9aa3));
 }
 if(!b.far)for(int j=-1;j<=1;j+=2)f.slit(.375f,.50f,-.80f,j,.0065f+.0012f*b.idle.breath,rgb(0x33414f),.055f,.05f,.003f,7);
 auto fin=[&](const Spot &s){return mix(mix(back,dark,sm(.1f,.9f,s.u)),bronze,.30f*sm(.2f,1.f,s.side)*(1-s.u));};
 if(crowdLOD<2)for(int j=-1;j<=1;j+=2){
  // Long breast fins, set low and held down and out. They only trim.
  const float trim=.022f*sin1(f.s.phase*.4f+.6f*j)+.010f*b.idle.breath;
  f.fin({{.33f,.09f,-.125f},{.24f,.28f,-.215f},{-.11f,.42f,-.330f},{.05f,.27f,-.235f},{.19f,.08f,-.145f},.017f,{0,0,trim}},j,
   [&](const Spot &s){return mix(rgb(0x3b4a5c),dark,s.u)*(s.top>0?1.f:1.25f);},6,8);
  // The keel.
  if(b.near)f.fin({{-.70f,.030f,.006f},{-.80f,.082f,.006f},{-.935f,.098f,.006f},{-.965f,.060f,.006f},{-.985f,.005f,.006f},.012f},j,[&](const Spot &){return back*1.15f;},4,6);
 }
 // With a rider the first fin stands behind the saddle.
 const float e=a.mounted?-.50f:0,g=a.mounted?-.055f:0,tall=1-.12f*young;
 f.fin({{.36f+e,0,.150f+g},{.25f+e,0,.44f*tall+g},{.01f+e,0,.575f*tall+g},{.10f+e,0,.33f+g},{.10f+e,0,.165f+g},.020f,f.drag(e,.15f)},1,fin,8,8);
 if(b.near)f.fin({{-.72f,0,.045f},{-.76f,0,.085f},{-.835f,0,.108f},{-.80f,0,.07f},{-.80f,0,.035f},.007f},1,fin,3,6);
 if(crowdLOD<2)f.fin({{-.38f,0,-.115f},{-.45f,0,-.22f},{-.60f,0,-.300f},{-.54f,0,-.19f},{-.55f,0,-.085f},.012f},1,fin,5,6);
 if(b.near)f.fin({{-.71f,0,-.045f},{-.75f,0,-.080f},{-.825f,0,-.100f},{-.79f,0,-.07f},{-.79f,0,-.035f},.007f},1,fin,3,6);
 // The crescent. Its tips trail behind the beat.
 const V trail=f.drag(-1.02f,.40f);
 for(int j=-1;j<=1;j+=2)
  f.fin({{-.89f,0,.006f-.012f*j},{-.97f,0,.21f*j},{-1.25f,0,.46f*j},{-1.06f,0,.19f*j},{-1.035f,0,.006f-.03f*j},.022f,trail},1,fin,8,8);
 bonds::band(f.place({.14f,0,0}),f.place({.40f,0,0}),.222f*b.k,b.k,.54f);
 axisX=ax;axisY=ay;axisZ=az;
}
}
