#pragma once
#include "green-iguana.h"
#include "corn-snake.h"
// Gila monster. A heavy low lizard, black with broken salmon bands, its back
// a mosaic of round beads. Blunt black-faced head, short fat tail.
namespace beasts {
// Beads side by side over a skin in the sleeve. Row and turn as in
// crocodileOn(): `lines` rings of `cols` beads from row0 to row1 and from
// t0 to t1. shade(row,turn,colour) gives a bead's colour, false leaves it out.
struct GilaMonsterBeads {float row0,row1,t0,t1;int lines,cols;float high;};
template<class F> void gilaMonsterBeads(const Beast &b,const GilaMonsterBeads &q,F shade){
 Fans f(4);const int S=sleeve.sides;const float step=(q.row1-q.row0)/q.lines,span=(q.t1-q.t0)/q.cols;
 for(int e=0;e<q.lines;e++){
  const float row=q.row0+step*(e+.5f);const int r=int(mx(0,mn(sleeve.n-2,fl(row))));const float g=row-r;
  auto mid=[&](int r){V c={};for(int i=0;i<S;i++)c=c+sleeve.p[r][i];return c*(1.f/S);};
  const V along=mid(r+1)-mid(r),wide=mix(sleeve.p[r][0]-sleeve.p[r][S/2],sleeve.p[r+1][0]-sleeve.p[r+1][S/2],g);
  // Beads touch: every other ring is moved by half a bead.
  const float len=root(dot(along,along))*step,w=.25f*root(dot(wide,wide))*span;
  for(int i=0;i<q.cols;i++){
   const float t=q.t0+span*(i+(e&1?.75f:.25f));V c;
   if(!shade(row,t,c))continue;
   const CrocodilePlace o=crocodileOn(row,t);
   crocodileScale(f,o.p+o.n*(b.k*.002f),o.n,o.along,len,w,b.k*q.high,0,c*.80f,c);
  }
 }
}
void draw66(const Call &a){
 const float kit=1-sm(.10f,.34f,a.self.age),bull=a.self.male()?1-kit:0;
 static constexpr Station body[]={
  {-.47f,.202f,.104f,.086f,.092f},{-.36f,.210f,.144f,.116f,.126f},{-.16f,.213f,.176f,.137f,.150f},{.08f,.213f,.178f,.137f,.150f},{.27f,.213f,.150f,.123f,.134f},
  {.37f,.212f,.122f,.104f,.108f},{.45f,.211f,.112f,.092f,.092f},{.51f,.209f,.113f,.083f,.085f}};
 // A sausage: it keeps its width and ends blunt.
 static constexpr Station end[]={{0,.202f,.104f,.086f,.092f},{.10f,.172f,.088f,.077f,.083f},{.24f,.126f,.086f,.076f,.082f},{.36f,.095f,.078f,.069f,.074f},{.45f,.073f,.060f,.054f,.057f},{.51f,.058f,.034f,.032f,.034f},{.535f,.052f,.012f,.012f,.012f}};
 Plan plan={body,5,8,
  {-.335f,.112f,.180f,.128f,.112f,.052f,.08f,{.066f,.053f,.043f,.036f,.037f},1.18f,.150f,.70f},
  {.250f,.114f,.180f,.122f,.108f,.050f,0,{.062f,.050f,.041f,.035f,.036f},1.18f,.150f,.70f},
  Way::Scurry,.1f,.06f,.20f,.55f,.35f,.115f};
 Beast b=begin(66,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 for(int i=0;i<2;i++){Leg &l=i?plan.fore:plan.hind;l.splay+=.05f*b.rest;if(foldBody>0)l.y=.17f;}
 const float own=TAU*b.idle.seed;const bool far=b.far;const U coatSeed=U(b.idle.seed*16);
 const V salmon=mix(mix(rgb(0xee8a62),rgb(0xf08250),bull),rgb(0xf79a5c),kit),pale=rgb(0xf8bd9c),ink=rgb(0x2a2123),slate=rgb(0x4a3c3b);
 // Above 0 the skin is salmon. side and top as in Spot. Dark saddles, broken
 // by blotches in a grown one, nearly whole in a young one.
 auto mark=[&](float u,float x,float side,float top){
  const float n=blot(x,.17f*side,.17f*top,.075f,coatSeed)-.5f;
  const float bar=sin1(TAU*x/(u<0?.165f:.205f)+.6f*own+1.6f*n);
  return bar*mix(.55f,.95f,mx(kit,.6f*edge(-.1f,-.4f,u)))+mix(3.4f,1.2f,kit)*n+.10f-1.4f*edge(.90f,1.f,u);
 };
 auto coat=[&](const Spot &s){
  if(!b.near){
   // One ring dark, the next one light.
   const float v=cos1(PI*s.u*(s.u<0?far?4:8:!far?12:crowdLOD>1?5:8))+(far?0:5.5f*(blot(s.x,.17f*s.side,.17f*s.top,.11f,coatSeed)-.5f));
   return mix(mix(ink,salmon,(far?.12f:0)+(far?.68f:.95f)*sat((far?.5f:.25f)+v)),ink,edge(.84f,.97f,s.u));
  }
  V c=mix(ink,salmon,edge(-.12f,.12f,mark(s.u,s.x,s.side,s.top)));
  return mix(c,mix(c,pale*.9f,.45f),edge(-.45f,-.85f,s.top));
 };
 const int seen=crowdLOD;if(far)crowdLOD=2;
 const CrocodileSkin skin{b,coat,end,7,.40f,1.5f*(b.idle.seed-.5f),b.close?11:b.near?10:far?4:8};
 crowdLOD=seen;
 {const bool close=b.close;b.close=false;hide(b,a.x,a.y,a.heading,a.id,Dye(&skin,crocodileSew));b.close=close;}
 if(b.near){
  const int m=skin.rows,rings=sleeve.n-1-m;
  auto shade=[&](float row,float t,V &c){
   const int r=int(row);const float x=mix(sleeve.at[r][0].x,sleeve.at[r+1][0].x,row-r),u=row<m?row/m-1:(row-m)/rings;
   const float v=mark(u,x,cos1(t),sin1(t)),tone=.90f+.2f*rand1(U(row*37)*31+U(t*50+99));
   c=v>0?mix(salmon,pale,.45f*sat(v-.25f))*tone:mix(ink,slate,.45f*tone);
   return true;
  };
  constexpr float t0=-.38f;
  gilaMonsterBeads(b,{.5f,float(m),t0,PI-t0,b.close?13:11,b.close?8:7,.010f},shade);
  gilaMonsterBeads(b,{float(m),m+rings*.985f,t0,PI-t0,b.close?27:23,b.close?9:8,.011f},shade);
 }
 auto limb=[&](const Spot &s,int i,int j){
  const float n=blot(s.u*.45f+i*.7f,.06f*s.side*j,.06f*s.top+j,.07f,coatSeed);
  return mix(mix(ink,slate,.25f),salmon,(far?.25f:.9f)*edge(.57f,.64f,n)*edge(.80f,.62f,s.u));
 };
 static constexpr IguanaFoot hind={{-.55f,-.22f,.06f,.34f,.80f},{.72f,.92f,1,.95f,.75f},.068f,.0125f,.026f,0},fore={{-.72f,-.36f,.0f,.36f,.72f},{.75f,.95f,1,.95f,.75f},.060f,.0125f,.026f,0};
 {
  const bool close=b.close;b.close=false;if(far)crowdLOD=2;if(!b.near)b.legSides=3;else b.legSides=6;
  iguanaLegs(b,coat,limb,hind,fore,.40f,.22f,mix(ink,slate,.45f),rgb(0xb79a86));
  b.close=close;crowdLOD=seen;
 }
 // A meal: two bites, then the head goes up and a lump slides down the throat.
 const float beat=T*.40f+b.idle.seed,at=beat-fl(beat);
 auto hump=[&](float from,float to){return at>from&&at<to?sq(sin1(PI*(at-from)/(to-from))):0.f;};
 const float food=encounter::drinking||foldBody>0?0:b.eat,gulp=food*hump(.50f,1.f);
 const float gape=foldBody>0?.06f:food*(.42f*(hump(.02f,.22f)+hump(.24f,.44f))+.16f*hump(.52f,.72f))+(encounter::drinking?.06f*b.eat*(1+sin1(5*T)):0);
 b.headAngle-=.42f*gulp+.35f*gape;b.headYaw-=.12f*b.move.wave(1,-.03f);
 {
  Head head(b);
  const float big=mix(mix(1.04f,1.11f,bull),1.24f,kit);axisX=axisX*(big*(1-.08f*kit));axisY=axisY*big;axisZ=axisZ*big;b.k*=big;
  static constexpr Station upper[]={{-.105f,.000f,.096f,.072f,.050f},{-.045f,.006f,.123f,.079f,.046f},{.02f,.008f,.127f,.078f,.046f},{.08f,.003f,.112f,.069f,.044f},{.13f,-.002f,.093f,.058f,.037f},{.17f,-.007f,.071f,.046f,.031f},{.200f,-.012f,.046f,.032f,.024f},{.214f,-.016f,.022f,.016f,.013f}};
  Station lower[]={{-.115f,-.045f,.094f,.030f,.044f},{-.04f,-.042f,.122f,.030f,.050f},{.03f,-.042f,.113f,.024f,.042f},{.09f,-.043f,.092f,.014f,.031f},{.15f,-.041f,.067f,.010f,.021f},{.198f,-.037f,.030f,.007f,.012f}};
  // The lump under the tongue, on its way back.
  for(int i=0;i<4;i++)lower[i].down+=.025f*food*hump(.50f+.07f*(3-i),.79f+.07f*(3-i));
  auto crown=[&](float x,float side,float top){return 2.6f*(blot(x,.12f*side,.12f*top,.055f,coatSeed+3)-.5f)+.30f-1.6f*edge(-.02f,.08f,x);};
  const V mouth=rgb(0xd98c86);
  auto top=[&](const Spot &s){
   V c=mix(ink,salmon,far?0:edge(-.1f,.1f,crown(s.x,s.side,s.top))*edge(-.3f,.0f,s.top));
   return mix(c,far?ink:mouth*.6f,edge(-.70f,-.92f,s.top)*edge(-.06f,.0f,s.x));
  };
  if(far)iguanaJaws(b,upper,8,lower,6,0,{},top,top);
  else{
   shell(b,upper,8,top,b.near?12:10,12,.25f);
   if(b.near){
    const float n=sleeve.n-1;
    gilaMonsterBeads(b,{.3f,n*.66f,.12f,PI-.12f,b.close?9:7,b.close?7:6,.0070f},[&](float row,float t,V &c){
     const int r=int(row);const float x=mix(sleeve.at[r][0].x,sleeve.at[r+1][0].x,row-r),tone=.90f+.2f*rand1(U(row*37)*31+U(t*50));
     c=salmon*tone;return crown(x,cos1(t),sin1(t))>0;
    });
   }
   const V o=origin,X=axisX,Z=axisZ;const float c=cos1(gape),s=sin1(gape);constexpr float hx=-.05f,hz=-.03f;
   axisX=X*c-Z*s;axisZ=Z*c+X*s;origin=o+(X*hx+Z*hz)-(axisX*hx+axisZ*hz);
   shell(b,lower,6,[&](const Spot &q){
    const V v=mix(ink,mix(salmon,pale,.4f),.8f*edge(.05f,-.03f,q.x)*edge(.42f,.56f,blot(q.x,q.y,q.z,.05f,7)));
    return mix(v,mouth,edge(.80f,.95f,q.top));
   },b.near?9:6,12);
   origin=o;axisX=X;axisZ=Z;
   if(b.near)almond(b,{.092f,.0895f,.034f},.0200f*(1+.12f*kit),rgb(0x5b3a26),slate,.34f,.62f,-.04f);
  }
  if(b.near){
   for(int j=-1;j<=1;j+=2){
    oval(pos(-.050f,j*.121f,-.004f),{.011f,.007f,.018f},ink*.5f,7);
    oval(pos(.193f,j*.036f,.006f),{.0065f,.0050f,.0055f},ink*.35f,5);
   }
   cornSnakeTongue(b,.205f,-.034f,.15f,rgb(0x5a2f48));
  }
  b.k/=big;
 }
}
}
