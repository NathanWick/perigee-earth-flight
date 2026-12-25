#pragma once
// Megalodon. Far heavier than a great white: a barrel of a body, a broad blunt
// head with almost no snout, jaws as wide as the head and an old, scarred back.
#include "swordfish.h"
#include "whale-shark.h"
#include "barracuda.h"
namespace beasts {
// Moves the corners of a skin before it is sewn: shift(Spot) says how far.
template<class Shift> struct MegalodonForm {
 Dye base;const Shift &shift;
 operator Dye()const{return {this,[](const void *o,bool a,bool b,bool c,bool d){
  const auto &q=*(const MegalodonForm*)o;
  for(int r=0;r<sleeve.n;r++)for(int i=0;i<=sleeve.sides;i++)sleeve.p[r][i]=sleeve.p[r][i]+q.shift(sleeve.at[r][i]);
  stitch(q.base,a,b,c,d);
 }};}
};
template<class Shift> MegalodonForm<Shift> megalodonForm(Dye base,const Shift &shift){return {base,shift};}
// Broad triangular teeth along a jaw. lip(e,j) runs from the corner (0) to the
// middle (1), up is 1 for the lower jaw. in is how far a row stands behind the
// lip, lean how much it lies back. Both faces are drawn when backs is set.
template<class Lip> void megalodonTeeth(const Beast &b,Lip lip,int n,float tall,float up,float in,float lean,bool backs){
 Fans fans(b.near?6:4);
 const V Z=norm(axisZ),ivory=rgb(0xf6efdc),edge0=rgb(0xfffcf0),root0=rgb(0xa8947c);
 for(int j=-1;j<=1;j+=2)for(int i=0;i<n;i++){
  const float e=(i+.55f)/n,h=tall*b.k*(.62f+.38f*sm(0,.55f,e))*up;
  const V d=norm(lip(mn(1,e+.05f),j)-lip(e-.03f,j));V out=norm(cross(d,Z));
  if(dot(out,axisX+axisY*float(j))<0)out=out*-1.f;
  const V c=lip(e,j)-out*(in*b.k)-Z*(.10f*h),tip=c+Z*h-out*(lean*ab(h));const float w=ab(h)*.43f;
  // Front foot, front edge, tip, back edge, back foot, middle of the root.
  const V rim[]={c+d*w,mix(c+d*w,tip,.52f)+d*(.12f*w),tip,mix(c-d*w,tip,.52f)-d*(.05f*w),c-d*w,c+Z*(.14f*h)};
  static constexpr int four[]={0,2,4,5};
  for(int face=1;face>=(backs?-1:1);face-=2){
   const V n0=out*float(face),m=mix(c,tip,.40f)+n0*(.20f*w);
   auto *q=fans.add({m,n0,ivory});
   const bool turn=dot(cross(tip-rim[0],rim[4]-rim[0]),n0)>0;
   for(int k=0;k<=fans.faces;k++){
    const int g0=k%fans.faces,g1=turn?(fans.faces-g0)%fans.faces:g0,g=fans.faces==4?four[g1]:g1;
    q[k]={rim[g],n0,g==0||g>3?root0:edge0};
   }
  }
 }
}
void draw143(const Call &a){
 Beast b=loose(a);
 b.idle.blink=1; // It doesn't blink.
 const bool male=a.self.male(),free=!a.mounted&&!bonds::ridden();
 const float young=1-a.self.grown,cow=male?0:a.self.grown,own=TAU*b.idle.seed,live=1-foldBody;
 const float meal=encounter::drinking||foldBody>0?0:b.eat,shake=meal*sin1(4.1f*T+own);
 const float tempo=a.phase*1.95f,phase=tempo+.30f*sin1(tempo*.56f);
 float turn=dolphinTilt(a,.40f);
 if(free&&live>0){
  // It rolls a little against each stroke.
  const float r=.050f*sin1(phase+.9f)+.09f*shake;const V y=axisY,z=axisZ;
  axisY=y*cos1(r)+z*sin1(r);axisZ=z*cos1(r)-y*sin1(r);
 }
 // Ahead of the mouth's corner this is only the upper jaw.
 Station body[]={
  {-1.00f,.018f,.036f,.042f,.040f},{-.92f,.016f,.066f,.052f,.050f},{-.83f,.012f,.080f,.066f,.062f},{-.70f,.006f,.104f,.112f,.106f},
  {-.48f,.002f,.182f,.210f,.198f},{-.22f,0,.258f,.290f,.276f},{.05f,0,.300f,.324f,.316f},{.24f,0,.310f,.322f,.318f},
  {.42f,0,.302f,.302f,.292f},{.56f,.004f,.284f,.274f,.232f},{.67f,.010f,.260f,.242f,.172f},{.77f,.016f,.226f,.206f,.126f},
  {.86f,.022f,.180f,.162f,.096f},{.925f,.028f,.128f,.116f,.074f},{.965f,.031f,.078f,.070f,.048f},{.985f,.032f,.030f,.028f,.022f}};
 // The snout lifts as the jaws open.
 const float bite=meal*(.66f+.34f*sin1(3.0f*T+own)),lift=.20f*bite;
 for(Station &s:body)s.z+=lift*mx(0,s.x-.50f);
 // The whole rear body drives the stroke.
 Fish f(b,body,16,{phase,.95f,.170f*(1+.18f*b.move.gallop)*(1-.35f*b.rest),.30f,2.25f,false,a.mounted?0:.7f*turn+.24f*shake},
  1-.14f*young+.04f*cow,1-.04f*young,1-.10f*young+.05f*cow);
 const V back=rgb(0x4a4840),flank=rgb(0x8d836d),pale=rgb(0xece6d6),scar=rgb(0xa9a08e),dusk=rgb(0x2e2c28),gum=rgb(0xa06f6c),slot=rgb(0x26231f);
 const V gape=b.near?rgb(0x5a2a2c):rgb(0x74524c);
 // The border is ragged and different on every one.
 auto seam=[&](float x){
  const float v=-.20f-.22f*sm(.60f,.90f,x)-.10f*sm(.36f,.08f,x)+.30f*sm(-.12f,-.44f,x)-.42f*sm(-.46f,-.74f,x)-.45f*sm(-.76f,-.92f,x);
  return v+(.085f*sin1(12*x+own)+.060f*sin1(23*x+2.3f*own)+.035f*sin1(41*x+1.7f*own))*sm(.80f,.50f,x);
 };
 auto coat=[&](float x,float y,float z,float top){
  return mix(flank,back,sm(-.15f,.72f,top))*(.80f+.24f*blot(x,y,z,.15f)+.16f*blot(x,y,z,.06f));
 };
 auto mouth=[](float x,float y){return sq((x-.60f)/.250f)+sq(y/.205f);};
 auto skin=[&](const Spot &s){
  if(!crowdLOD&&s.x>.57f&&s.top<-.35f&&mouth(s.x,s.y)<.86f)return gape;
  if(s.top>seam(s.x))return coat(s.x,s.y,s.z,s.top);
  return pale*(.90f+.12f*blot(s.x,s.y,s.z,.12f));
 };
 // Brow, jaw muscle, a hollow for the eye, and the arched roof of the mouth.
 static constexpr float swell[][5]={{.775f,.50f,.075f,.17f,.020f},{.745f,.20f,.045f,.12f,-.006f},{.56f,-.12f,.090f,.30f,.016f},{.66f,.92f,.12f,.25f,-.010f}};
 auto shape=[&](const Spot &s){
  if(s.x<.40f)return V{0,0,0};
  float d=0;for(const auto &q:swell)d+=q[4]*mx(0,1-.5f*sq((s.x-q[0])/q[2])-.5f*sq((s.top-q[1])/q[3]));
  V o=(axisY*s.side+axisZ*s.top)*d;
  if(s.x>.57f&&s.top<-.35f)o=o+axisZ*(.055f*mx(0,1-mouth(s.x,s.y)));
  return o;
 };
 f.skin(megalodonForm(skin,shape),38,20,seam);
 const float ajar=(crowdLOD?.06f:.15f)+.012f*b.idle.breath*live+.10f*foldBody;
 {
  FishFrame head(f,.62f);
  const bool few=crowdLOD>0;
  auto lip=[&](float e,int j){
   const float c=cos1(e*PI*.5f),s=sin1(e*PI*.5f),x=.585f+.262f*s,y=.212f*c*(1-.14f*young);
   return pos(x,j*y,f.middle(x)-f.below(x)*root(mx(0,1-sq(mn(.98f,y/f.width(x)))))+.004f);
  };
  auto edge=[&](auto at){
   for(int j=-1;j<=1;j+=2){
    V p[7];float r[7];const int n=b.close?7:5;
    for(int i=0;i<n;i++){p[i]=at(float(i)/(n-1),j);r[i]=.0085f;}
    hose(p,r,n,[&](const Spot &){return gum;},4);
   }
  };
  if(b.near)edge(lip);
  if(!few){
   megalodonTeeth(b,lip,b.near?9:6,b.near?.066f:.075f,-1,.004f,.12f,b.near);
   if(b.close)megalodonTeeth(b,lip,6,.044f,-1,.030f,.55f,false);
  }
  // Nostrils, and the small pores of the snout.
  if(b.near)for(int j=-1;j<=1;j+=2){const V n=f.rest(.915f,-.18f,j);oval(pos(n.x,n.y,n.z),{.017f,.009f,.009f},slot,6);}
  {
   const V e=f.rest(.752f,.20f);
   swordfishEye(b,{e.x,e.y-(b.near?.002f:.008f),e.z},.0225f*(1+.32f*young),rgb(0x2b221b),dusk,.30f,.10f);
   if(b.far?crowdLOD<2:crowdLOD==1)for(int j=-1;j<=1;j+=2)oval(pos(e.x,j*(e.y-.006f),e.z),{.018f,.010f,.018f},slot,6);
  }
  // A heavy brow hangs over each eye.
  if(b.near)for(int j=-1;j<=1;j+=2){
   const V e=f.rest(.752f,.20f);
   f.fin({{.815f,e.y-.050f,e.z+.006f},{.795f,e.y+.010f,e.z+.022f},{.750f,e.y+.022f,e.z+.030f},{.715f,e.y+.022f,e.z+.034f},{.675f,e.y-.005f,e.z+.032f},.016f},j,[&](const Spot &s){return coat(s.x,s.y,s.z,.35f+.3f*s.top);},4,6);
  }
  // The lower jaw swings on its corners.
  const float q=ajar+.60f*bite,hx=.52f,hz=-.105f;
  const V h=pos(hx,0,hz),X=axisX,Z=axisZ;
  axisX=X*cos1(q)-Z*sin1(q);axisZ=Z*cos1(q)+X*sin1(q);origin=h-axisX*hx-axisZ*hz;
  Station jaw[]={{.42f,-.125f,.200f,.050f,.150f},{.53f,-.130f,.248f,.060f,.138f},{.64f,-.128f,.232f,.038f,.114f},{.73f,-.124f,.190f,.026f,.090f},{.80f,-.118f,.132f,.018f,.066f},{.845f,-.112f,.070f,.014f,.040f},{.862f,-.110f,.022f,.010f,.016f}};
  for(Station &s:jaw)s.w*=1-.14f*young;
  // Its floor is hollow, so the tooth row stands on a rim.
  auto low=[&](const Spot &s){return sq((s.x-.57f)/.260f)+sq(s.y/.200f);};
  auto dish=[&](const Spot &s){return axisZ*(s.x>.56f&&s.top>.2f?-.050f*mx(0,1-low(s)):0.f);};
  // Far off it still needs enough sides to close the mouth.
  Beast fine=b;fine.far=false;
  if(crowdLOD<2)shell(fine,jaw,7,megalodonForm([&](const Spot &s){return s.x>.55f&&s.top>.25f?gape:pale*(.92f+.08f*blot(s.x,s.y,s.z,.12f));},dish),11,14);
  auto rim=[&](float e,int j){
   const float c=cos1(e*PI*.5f),s=sin1(e*PI*.5f);
   return pos(.585f+.250f*s,j*.200f*c*(1-.14f*young),-.090f-.012f*s);
  };
  if(b.near)edge(rim);
  if(!few){
   megalodonTeeth(b,rim,b.near?9:6,b.near?.050f:.056f,1,.006f,.10f,b.near);
   if(b.close)megalodonTeeth(b,rim,6,.036f,1,.030f,.50f,false);
  }
 }
 if(!b.far)for(int j=-1;j<=1;j+=2)for(int i=0;i<5;i++)
  f.slit(.300f+.036f*i,.46f-.03f*i,-.68f,j,.0070f+.0016f*b.idle.breath,slot,.022f,.016f,b.near?.004f:.012f);
 // Old wounds: long rakes, and the arc of a rival's bite. The young have none.
 if(b.near&&a.self.grown>.5f){
  static constexpr float rake[][5]={{.10f,.86f,.56f,1,.13f},{.05f,.80f,.50f,1,.13f},{.00f,.74f,.46f,1,.12f},{-.42f,.55f,.10f,-1,.06f},{.62f,.88f,.62f,-1,.09f},{-.20f,.40f,.16f,-1,.17f},{-.26f,.34f,.12f,-1,.15f},{.70f,.76f,.58f,1,-.07f},{-.55f,.70f,.20f,1,.05f}};
  for(const auto &q:rake)f.slit(q[0],q[1],q[2],int(q[3]),.0050f,scar,.012f,q[4],.004f,b.close?7:4);
  Fans marks(5);
  for(int i=0;i<9;i++){const float g=-1.25f+.31f*i;barracudaBlot(marks,f,-.30f+.085f*sin1(g),.50f-.26f*cos1(g),1,.0085f,.030f,0,scar,.9f,.8f,0,skin);}
 }
 const bool all=crowdLOD<2;
 for(int j=-1;j<=1;j+=2){
  // Long broad breast fins, set low. They trim and don't flap.
  const float trim=live*(.026f*sin1(phase*.5f+.5f*j)+.012f*b.idle.breath-.03f*b.rest);
  f.fin({{.41f,.20f,-.175f},{.29f,.56f,-.255f},{-.10f,.800f,-.400f},{.02f,.50f,-.300f},{.07f,.18f,-.215f},.036f,{0,0,trim}},j,[&](const Spot &s){
   if(s.top>.01f)return mix(coat(s.x,s.y,s.z,.35f),back*.9f,.6f*sm(.4f,1.f,s.u));
   return mix(pale,dusk,.85f*sm(.72f,.95f,s.u));
  },8,8);
  if(!all)continue;
  f.fin({{-.33f,.09f,-.170f},{-.42f,.16f,-.25f},{-.53f,.200f,-.285f},{-.50f,.11f,-.235f},{-.48f,.055f,-.145f},.016f},j,[&](const Spot &s){return s.top>0?mix(flank,pale,.2f):pale;},5,8);
  // Broad keels run out along the tail root.
  if(!b.far)f.fin({{-.70f,.060f,.010f},{-.82f,.135f,.012f},{-.98f,.120f,.018f},{-1.01f,.075f,.018f},{-1.04f,.005f,.018f},.017f},j,[&](const Spot &s){return coat(s.x,s.y,s.z,.5f+.3f*s.top);},4,6);
  if(male&&a.self.grown>.6f&&b.near)rod(f.place({-.42f,j*.040f,-.185f}),f.place({-.60f,j*.036f,-.160f}),b.k*.020f,b.k*.012f,pale*.84f,6);
 }
 // With a rider the first fin stands behind the saddle.
 const float e=a.mounted?-.42f:0,g=a.mounted?-.060f:0;
 auto dark=[&](const Spot &s){return mix(coat(s.x,s.y,s.z,.6f),back*.72f,.65f*sm(.45f,1.f,s.u)+.3f*sm(-.2f,-1.f,s.side));};
 // The nick in its back edge is an old one too.
 auto nick=[&](const Spot &s){return axisX*(b.near&&young<.5f&&s.side<0?.075f*sq(s.side)*mx(0,1-ab(s.u-.555f)/.09f):0.f);};
 f.fin({{.24f+e,0,.24f+g},{.10f+e,0,.56f+g},{-.17f+e,0,.720f+g},{-.09f+e,0,.42f+g},{-.17f+e,0,.225f+g},.038f,f.drag(-.2f+e,.25f)},1,megalodonForm(dark,nick),12,8);
 if(all){
  f.fin({{-.59f,0,.110f},{-.67f,0,.20f},{-.75f,0,.215f},{-.70f,0,.15f},{-.74f,0,.080f},.013f},1,dark,4,6);
  f.fin({{-.63f,0,-.095f},{-.71f,0,-.18f},{-.79f,0,-.200f},{-.74f,0,-.14f},{-.77f,0,-.065f},.012f},1,[&](const Spot &){return mix(flank,pale,.35f);},4,6);
 }
 // A tall, nearly even crescent whose tips trail the sweep.
 const V trail=f.drag(-1.05f,.42f);
 f.fin({{-.83f,0,.026f},{-1.03f,0,.27f},{-1.35f,0,.65f},{-1.16f,0,.25f},{-1.085f,0,-.020f},.037f,trail},1,dark,8,8);
 f.fin({{-.83f,0,.006f},{-1.02f,0,-.22f},{-1.29f,0,-.54f},{-1.15f,0,-.21f},{-1.085f,0,.045f},.037f,trail},1,dark,8,8);
 bonds::band(f.place({.13f,0,0}),f.place({.39f,0,0}),.336f*b.k,b.k,.54f);
}
}
