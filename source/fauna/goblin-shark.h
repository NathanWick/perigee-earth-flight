#pragma once
// Goblin shark. A soft, flabby body in pinkish grey with bluish fins, a long
// flat blade of a snout, and jaws full of needles that shoot out from under it.
#include "blacktip-reef-shark.h"
namespace beasts {
// One jaw: six stations from the throat to the tip. slide pushes it out and
// stretches the skin behind it, open turns it down on its hinge.
struct GoblinSharkJaw {
 Station s[6];
 GoblinSharkJaw(const Station *q,float slide,float open){
  for(int i=0;i<6;i++){
   s[i]=q[i];const float g=sm(.50f,.67f,q[i].x);
   s[i].x+=.225f*slide*g;s[i].z-=.034f*slide*g+open*mx(0,q[i].x-.54f);
  }
 }
 // A place on its rim, up on the lower jaw and down on the upper. t counts stations.
 V rim(float t,int j,float up)const{
  static constexpr float at[]={0,1,2,3,4,5};float v[4][6];
  for(int i=0;i<6;i++){v[0][i]=s[i].x;v[1][i]=s[i].w;v[2][i]=s[i].z;v[3][i]=up>0?s[i].up:s[i].down;}
  return pos(curve(v[0],at,6,t),j*.90f*curve(v[1],at,6,t),curve(v[2],at,6,t)+up*.40f*curve(v[3],at,6,t));
 }
};
void draw142(const Call &a){
 Beast b=loose(a);
 // From .64 on this is the snout, flat as a paddle.
 static constexpr Station body[]={
  {-.95f,.050f,.014f,.026f,.024f},{-.82f,.034f,.032f,.050f,.046f},{-.62f,.014f,.060f,.088f,.082f},{-.40f,.004f,.098f,.136f,.130f},
  {-.15f,0,.140f,.194f,.180f},{.08f,0,.164f,.219f,.200f},{.28f,0,.163f,.207f,.192f},{.42f,.004f,.150f,.182f,.170f},
  {.53f,.012f,.134f,.156f,.138f},{.61f,.024f,.117f,.128f,.094f},{.68f,.040f,.098f,.094f,.054f},{.75f,.052f,.084f,.060f,.032f},
  {.83f,.058f,.078f,.036f,.020f},{.91f,.060f,.071f,.024f,.014f},{.99f,.060f,.054f,.017f,.010f},{1.05f,.059f,.032f,.012f,.008f},{1.085f,.058f,.010f,.005f,.004f}};
 const bool male=a.self.male();const float young=1-a.self.grown,cow=male?0:a.self.grown,own=b.idle.seed,rest=b.rest;
 // The catch: out in a third of a second, a short hold, then slowly back.
 float c=T/2.3f+own;c-=fl(c);
 const float meal=encounter::drinking||foldBody>0?0:b.eat;
 const float slide=meal*sm(0,.16f,c)*(1-sm(.26f,.64f,c)),gape0=meal*sm(0,.15f,c)*(1-sm(.17f,.31f,c));
 const float yaw=a.mounted||foldBody>0?0:.32f*encounter::gaze(a.x,a.y,a.heading,a.id).angle;
 // A lazy swimmer: slow beats, and the bend runs through the whole body.
 Fish f(b,body,17,{a.phase*2.3f,.95f,.155f*(1+.12f*b.move.gallop)*(1-.4f*rest),.40f,3.5f,false,mx(-.32f,mn(.32f,yaw))},
  1-.10f*young+.06f*cow,1-.04f*young,1-.10f*young+.08f*cow);
 // Its loose belly follows a little late.
 for(int i=2;i<9;i++)f.Dn[i]*=1+.035f*sin1(f.s.phase*2-.8f*i)*(1-foldBody)+.012f*b.idle.breath;
 const V back=mix(rgb(0xa5868c),rgb(0xc4a3a4),young),flank=mix(rgb(0xcfa9a7),rgb(0xe2c4bf),young),belly=rgb(0xead8d0),
  blush=rgb(0xd3817f),blue=rgb(0x66799b),gum=rgb(0xc4686c),slot=rgb(0x7d464e),ivory=rgb(0xfffdf0),
  gape=b.near?rgb(0x7a3440):rgb(0xb07a78);
 auto skin=[&](float x,float y,float z,float top){
  V v=top>0?mix(flank,back,sm(.05f,.95f,top)):mix(flank,belly,sm(0,.75f,-top));
  // Blood shows through at the gills and along the snout.
  v=mix(v,blush,.34f*sm(.13f,.03f,ab(x-.43f))*sm(.75f,.2f,ab(top))+.20f*sm(.72f,1.04f,x));
  return v*(.95f+.09f*blot(x,y,z,.10f));
 };
 f.skin([&](const Spot &s){return skin(s.x,s.y,s.z,s.top);},38,20);
 if(!b.far){
  static constexpr Station lower[]={{.41f,-.060f,.080f,.040f,.050f},{.54f,-.092f,.113f,.038f,.056f},{.64f,-.071f,.102f,.024f,.044f},{.71f,-.037f,.079f,.014f,.034f},{.765f,-.013f,.052f,.010f,.025f},{.797f,.000f,.016f,.006f,.010f}},
   upper[]={{.48f,-.050f,.100f,.040f,.040f},{.58f,-.050f,.104f,.036f,.036f},{.66f,-.022f,.090f,.034f,.031f},{.725f,.002f,.069f,.027f,.026f},{.775f,.016f,.043f,.018f,.019f},{.800f,.020f,.012f,.008f,.009f}};
  FishFrame head(f,.66f);
  const GoblinSharkJaw low(lower,slide,.008f*b.idle.breath+.62f*gape0),high(upper,slide,-.05f*slide);
  shell(b,low.s,6,[&](const Spot &s){return s.top>.30f&&s.u>.3f?gape:mix(mix(belly,flank,mix(1.f,.35f,sm(.25f,.55f,s.u)))*.96f,gum,.75f*sm(-.35f,.1f,s.top)*sm(.12f,.38f,s.u));},12,14);
  if(b.near){
   shell(b,high.s,6,[&](const Spot &s){return s.top<-.55f?gape:mix(flank,gum,.80f*sm(.15f,.5f,s.u));},10,14);
   // Needles, longest in front, leaning out over the lips.
   const int n=b.close?8:5;
   for(int j=-1;j<=1;j+=2)for(int e=0;e<2;e++)for(int i=0;i<n;i++){
    const float t=1.75f+3.05f*(i+.5f*e+.2f)/n,up=e?1:-1;const V p=(e?low:high).rim(t,j,up);
    rod(p,p+axisZ*(up*(.012f+.0048f*t+.006f*(i&1))*(.75f+.45f*slide))+axisX*(.004f+.004f*(i&1))+axisY*(j*.007f),b.k*.0038f,0,ivory,4);
   }
   for(int j=-1;j<=1;j+=2)oval(f.on(.800f,-.55f,j),{.012f,.007f,.005f},slot,6);
  }
 }
 {
  FishFrame head(f,.66f);
  const float r=.021f*(1+.25f*young);
  blacktipReefSharkEye(b,{.668f,f.rest(.668f,.42f).y-.004f,.080f},r,r,rgb(0x2c3547),mix(flank,blush,.35f),.5f,.26f);
 }
 if(!b.far)for(int j=-1;j<=1;j+=2)for(int i=0;i<5;i++)
  f.slit(.375f+.031f*i,.26f-.02f*i,-.44f,j,.0046f+.0014f*b.idle.breath,slot,.013f,.010f);
 // Small round fins, pink at the root and bluish to the edge.
 auto fin=[&](const Spot &s){return mix(skin(s.x,s.y,s.z,.25f),blue,.92f*sm(.02f,.62f,s.u)+.12f*sm(0,-1.f,s.side));};
 const bool all=crowdLOD<2;
 for(int j=-1;j<=1;j+=2){
  const float trim=.022f*sin1(f.s.phase*.5f+.6f*j)+.010f*b.idle.breath-.035f*rest;
  f.fin({{.38f,.10f,-.090f},{.32f,.285f,-.150f},{.19f,.305f,-.172f},{.05f,.320f,-.182f},{.15f,.09f,-.115f},.018f,{0,0,trim}},j,fin,9,10);
  if(all)f.fin({{-.25f,.045f,-.100f},{-.29f,.145f,-.185f},{-.40f,.155f,-.200f},{-.51f,.160f,-.205f},{-.46f,.030f,-.075f},.012f,{0,0,.4f*trim}},j,fin,7,8);
  if(male&&a.self.grown>.6f&&b.near)rod(f.place({-.39f,j*.026f,-.112f}),f.place({-.53f,j*.028f,-.112f}),b.k*.013f,b.k*.008f,belly*.92f,5);
 }
 // With a rider the first fin stands behind the saddle.
 const float e=a.mounted?-.30f:0,g=a.mounted?-.030f:0;
 f.fin({{.10f+e,0,.18f+g},{.05f+e,0,.345f+g},{-.07f+e,0,.348f+g},{-.18f+e,0,.340f+g},{-.13f+e,0,.150f+g},.018f,f.drag(-.1f+e,.3f)},1,fin,8,10);
 if(all){
  f.fin({{-.43f,0,.105f},{-.47f,0,.232f},{-.57f,0,.232f},{-.67f,0,.224f},{-.62f,0,.070f},.012f,f.drag(-.6f,.25f)},1,fin,7,8);
  f.fin({{-.50f,0,-.080f},{-.55f,0,-.205f},{-.67f,0,-.205f},{-.79f,0,-.190f},{-.73f,0,-.030f},.012f,f.drag(-.65f,.25f)},1,fin,7,8);
 }
 // The long low tail: one lobe, with hardly any below.
 const V trail=f.drag(-1.05f,.40f);
 f.fin({{-.79f,0,.072f},{-1.16f,0,.185f},{-1.62f,0,.330f},{-1.12f,0,-.105f},{-.81f,0,-.004f},.022f,trail},1,fin,14,12);
 bonds::band(f.place({.13f,0,0}),f.place({.39f,0,0}),.222f*b.k,b.k,.54f);
}
}
