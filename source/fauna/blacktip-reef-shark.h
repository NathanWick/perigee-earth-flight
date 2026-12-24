#pragma once
// Blacktip reef shark. Small and slim, with a short round snout and every fin
// dipped in black. A white wedge runs forward along its sandy flank.
#include "fish-body.h"
namespace beasts {
// A dipped fin: the colour changes at u = at, between two rows of corners laid
// close together there. slant moves the border out at the front edge.
struct BlacktipReefSharkDip {
 Dye base,dip;float at,slant;
 operator Dye()const{return {this,[](const void *o,bool a,bool b,bool c,bool d){
  const auto &q=*(const BlacktipReefSharkDip*)o;
  int r=1;while(r<sleeve.n-3&&sleeve.at[r+1][0].u<q.at)r++;
  for(int i=0;i<=sleeve.sides;i++){
   V p[2];Spot s[2];
   for(int e=0;e<2;e++){
    const float u=q.at+q.slant*sleeve.at[r][i].side+(e?.008f:-.008f);
    int g=0;while(g<sleeve.n-2&&sleeve.at[g+1][i].u<u)g++;
    const Spot &m=sleeve.at[g][i],&n=sleeve.at[g+1][i];const float v=sat((u-m.u)/(n.u-m.u));
    p[e]=mix(sleeve.p[g][i],sleeve.p[g+1][i],v);
    s[e]={u,mix(m.x,n.x,v),mix(m.y,n.y,v),mix(m.z,n.z,v),m.side,m.top};
   }
   for(int e=0;e<2;e++){sleeve.p[r+e][i]=p[e];sleeve.at[r+e][i]=s[e];}
  }
  stitch([&](const Spot &s){return s.u>q.at+q.slant*s.side?q.dip(s):q.base(s);},a,b,c,d);
 }};}
};
// An oval eye with an upright slit. Call it inside a FishFrame. at is on the
// left, w and h are half its length and height.
void blacktipReefSharkEye(const Beast &b,V at,float w,float h,V iris,V rim,float slit=.17f,float ahead=.22f){
 if(crowdLOD>1)return;
 const V ink=rgb(0x0d0c0d);
 if(!b.near){oval(pos(at.x,at.y,at.z),{w*.8f,h*.4f,h*.75f},ink,5);oval(pos(at.x,-at.y,at.z),{w*.8f,h*.4f,h*.75f},ink,5);return;}
 // How far out, how long and how high each ring is.
 static constexpr float R[][3]={{-.35f,1.30f,1.32f},{.16f,1.12f,1.14f},{.22f,1.01f,1.01f},{.25f,.96f,.95f},{.27f,.93f,.92f},{.47f,.50f,.80f},{.49f,1,.77f},{.52f,.4f,.40f}};
 for(int j=-1;j<=1;j+=2){
  const V c=pos(at.x,j*at.y,at.z),out=norm(norm(axisX)*ahead+norm(axisY)*(j*root(1-ahead*ahead))+norm(axisZ)*.12f);
  const V up=norm(axisZ-out*dot(axisZ,out)),along=cross(up,out);
  open(b.close?10:8);
  for(int i=0;i<8;i++){
   const float x=w*(i<5?R[i][1]:i==5?slit*1.25f:slit*R[i][1]),z=h*R[i][2];
   ring(c+out*(b.k*h*R[i][0]),along*b.k,up*b.k,x,z,z,{float(i),0,0,0,0,0});
  }
  stitch([&](const Spot &s){return s.u<1.5f?rim:s.u<3.5f||s.u>5.5f?ink:iris*(1-.20f*s.top);},false);
  oval(c+out*(b.k*h*.50f)+up*(b.k*h*.38f)+norm(axisX)*(b.k*w*.30f),{h*.17f,h*.12f,h*.17f},rgb(0xffffff),5);
 }
}
void draw30(const Call &a){
 Beast b=loose(a);
 // Behind the corner of the mouth the body is whole. Ahead of it the lower jaw
 // is a piece of its own.
 static constexpr Station body[]={
  {-1.00f,.020f,.007f,.012f,.012f},{-.93f,.016f,.046f,.036f,.034f},{-.84f,.012f,.050f,.046f,.042f},{-.70f,.006f,.058f,.070f,.062f},
  {-.48f,.002f,.088f,.116f,.100f},{-.22f,0,.126f,.164f,.138f},{.05f,0,.150f,.188f,.158f},{.25f,0,.155f,.190f,.160f},
  {.45f,.002f,.148f,.172f,.148f},{.60f,.006f,.136f,.146f,.122f},{.72f,.010f,.122f,.120f,.088f},{.82f,.016f,.104f,.094f,.058f},
  {.90f,.022f,.080f,.066f,.044f},{.95f,.026f,.054f,.042f,.032f},{.98f,.028f,.022f,.018f,.015f}};
 const bool male=a.self.male();const float young=1-a.self.grown,cow=male?0:a.self.grown;
 const float own=TAU*b.idle.seed,tempo=a.phase*3.64f;
 const float chew=encounter::drinking?0:b.eat*(.6f+.4f*sin1(5.1f*T+own));
 // It shakes its head over a meal.
 const float yaw=a.mounted||foldBody>0?0:.38f*encounter::gaze(a.x,a.y,a.heading,a.id).angle+.10f*b.eat*sin1(4.3f*T+own);
 // Supple: the wave starts near the gills and only a short glide follows.
 Fish f(b,body,15,{tempo+.20f*sin1(tempo*.5f),.95f,.205f*(1+.15f*b.move.gallop)*(1-.35f*b.rest),.36f,3.5f,false,mx(-.38f,mn(.38f,yaw))},
  1-.10f*young+.05f*cow,1-.03f*young,1-.08f*young+.10f*cow);
 const V back=rgb(0x7d6b50),flank=rgb(0xab9872),white=rgb(0xf6f1e4),black=rgb(0x1b191b),slot=rgb(0x4c4032),
  gape=b.near?rgb(0x6b3c40):b.far?white:rgb(0xa58a82),gum=rgb(0xa8877a);
 auto sand=[&](float x,float y,float z,float top){return mix(flank,back,sm(-.05f,.85f,top))*(.95f+.10f*blot(x,y,z,.09f));};
 auto seam=[&](float x){
  return -.36f+.10f*sm(.45f,.80f,x)+.22f*sm(-.10f,-.42f,x)-.30f*sm(-.50f,-.85f,x)+(.03f*sin1(17*x+own)+.02f*sin1(31*x+2*own))*sm(.9f,.6f,x);
 };
 f.skin([&](const Spot &s){
  if(s.top>seam(s.x))return sand(s.x,s.y,s.z,s.top);
  // The roof of the mouth, inside the arc of the upper lip.
  if(s.x>.67f&&s.top<-.5f&&sq((s.x-.685f)/.165f)+sq(s.y/.104f)<.95f)return gape;
  return white*(.97f+.04f*blot(s.x,s.y,s.z,.13f));
 },28,18,seam);
 // The white wedge: out of the belly over the pelvic fins, to a point
 // under the first back fin.
 if(crowdLOD<2)for(int j=-1;j<=1;j+=2){
  const int n=b.close?14:b.near?10:5;Corner p={},q={};
  for(int i=0;i<=n;i++){
   const float t=float(i)/n,x=mix(-.62f,.26f,t),hi0=mix(seam(x),.16f,sm(0,.50f,t))+.010f*sin1(21*x+own),lo0=mix(seam(x)-.05f,hi0-.004f,sm(.12f,1,t));
   const V lo=f.on(x,lo0,j,.003f),hi=f.on(x,hi0,j,.003f),out=norm((lo+hi)*.5f-f.place({x,0,f.middle(x)}));
   const Corner g=bead(lo,sheen(out,white)),e=bead(hi,sheen(out,white));
   if(i){if(j>0){soft(p,g,q);soft(q,g,e);}else{soft(p,q,g);soft(q,e,g);}}
   p=g;q=e;
  }
 }
 const float gap=.42f*chew+.008f*b.idle.breath;
 if(!b.far){
  FishFrame head(f,.72f);
  Station jaw[]={{.54f,-.058f,.085f,.030f,.066f},{.62f,-.066f,.100f,.030f,.054f},{.70f,-.064f,.094f,.020f,.042f},{.77f,-.055f,.076f,.011f,.032f},{.82f,-.045f,.050f,.008f,.022f},{.850f,-.040f,.018f,.005f,.010f}};
  for(Station &s:jaw)s.z-=mx(0,s.x-.60f)*gap;
  shell(b,jaw,6,[&](const Spot &s){return s.x>.67f&&s.top>.35f?gape:white*.98f;},8,12);
  if(b.near){
   // Along the jaws, from the left corner (-1) round the front to the right.
   auto lip=[&](float e,bool lower){
    const float c=cos1(e*PI*.5f),s=sin1(e*PI*.5f),x=.685f+(lower?.155f:.165f)*c,y=-(lower?.094f:.106f)*s;
    return pos(x,y,lower?-.056f+.022f*c-(x-.60f)*gap:f.middle(x)-f.below(x)*root(mx(0,1-sq(mn(.98f,y/f.width(x))))));
   };
   for(int low=0;low<2;low++){
    V p[11];float r[11];
    for(int i=0;i<11;i++){p[i]=lip(i/5.f-1,low);r[i]=.0042f;}
    hose(p,r,11,[&](const Spot&){return gum;},4);
    // Its small teeth only show when it bites.
    for(int i=0;i<8;i++){const V o=lip((i+.5f)/4-1,low);rod(o,o+axisZ*((low?1.f:-1.f)*(.004f+.020f*chew)),b.k*.0055f,0,white,3);}
   }
   for(int j=-1;j<=1;j+=2)oval(pos(.918f,j*.050f,.000f),{.012f,.006f,.007f},slot,6);
  }
 }
 {
  FishFrame head(f,.80f);
  blacktipReefSharkEye(b,{.800f,f.rest(.800f,.20f).y-.004f,.040f},.031f*(1+.22f*young),.024f*(1+.22f*young),rgb(0xb09a62),flank*.80f);
 }
 if(!b.far)for(int j=-1;j<=1;j+=2)for(int i=0;i<5;i++)
  f.slit(.43f+.032f*i,.24f-.02f*i,-.50f,j,.0038f+.0010f*b.idle.breath,slot,.012f,.012f);
 auto dark=[&](const Spot&){return black;};
 auto top=[&](const Spot &s){return sand(s.x,s.y,s.z,.45f);};
 const int small=b.far?9:6; // A dipped fin needs four rows.
 const float beat=f.s.phase;
 for(int j=-1;j<=1;j+=2){
  // The pectorals trim and bank. They don't flap.
  const float trim=.028f*sin1(beat*.5f+.5f*j)+.010f*b.idle.breath-.03f*b.rest;
  auto wing=[&](const Spot &s){return s.top>.01f?top(s):white;};
  f.fin({{.47f,.10f,-.080f},{.38f,.30f,-.125f},{.06f,.50f,-.205f},{.18f,.27f,-.145f},{.23f,.10f,-.100f},.018f,{0,0,trim}},j,BlacktipReefSharkDip{wing,dark,.76f,.03f},9,8);
  if(!b.far)f.fin({{-.28f,.050f,-.090f},{-.34f,.10f,-.150f},{-.45f,.140f,-.180f},{-.41f,.08f,-.140f},{-.42f,.030f,-.080f},.010f},j,BlacktipReefSharkDip{wing,dark,.70f,.03f},small,8);
  if(male&&a.self.grown>.6f&&b.near)rod(f.place({-.36f,j*.024f,-.098f}),f.place({-.50f,j*.024f,-.092f}),b.k*.012f,b.k*.007f,white*.88f,5);
 }
 // With a rider the first fin stands behind the saddle.
 const float e=a.mounted?-.34f:0,g=a.mounted?-.030f:0;
 // Pale under the black, as if the dye had run.
 auto pale=[&](const Spot &s){return mix(top(s),white,.70f*sm(.22f,.56f,s.u));};
 f.fin({{.21f+e,0,.13f+g},{.11f+e,0,.37f+g},{-.10f+e,0,.460f+g},{-.02f+e,0,.27f+g},{-.10f+e,0,.140f+g},.020f,f.drag(-.1f+e,.3f)},1,BlacktipReefSharkDip{pale,dark,.60f,-.04f},9,8);
 if(crowdLOD<2)f.fin({{-.54f,0,.070f},{-.60f,0,.160f},{-.71f,0,.190f},{-.66f,0,.120f},{-.71f,0,.050f},.009f,f.drag(-.65f,.2f)},1,BlacktipReefSharkDip{pale,dark,.58f,0},small,8);
 if(!b.far)f.fin({{-.55f,0,-.060f},{-.61f,0,-.135f},{-.73f,0,-.170f},{-.68f,0,-.100f},{-.72f,0,-.040f},.009f,f.drag(-.65f,.2f)},1,BlacktipReefSharkDip{[&](const Spot&){return white;},dark,.62f,0},small,8);
 // The long upper lobe and the short lower one trail behind the sweep.
 const V trail=f.drag(-1.05f,.42f);
 f.fin({{-.84f,0,.030f},{-1.05f,0,.185f},{-1.41f,0,.420f},{-1.20f,0,.150f},{-1.06f,0,-.010f},.022f,trail},1,
  BlacktipReefSharkDip{[&](const Spot &s){return mix(top(s),black,sm(-.70f,-.95f,s.side)*sm(.1f,.3f,s.u));},dark,.80f,0},9,8);
 f.fin({{-.84f,0,.005f},{-.95f,0,-.140f},{-1.14f,0,-.330f},{-1.10f,0,-.130f},{-1.06f,0,.040f},.022f,trail},1,BlacktipReefSharkDip{pale,dark,.56f,0},9,8);
 bonds::band(f.place({.13f,0,0}),f.place({.39f,0,0}),.196f*b.k,b.k,.54f);
}
}
