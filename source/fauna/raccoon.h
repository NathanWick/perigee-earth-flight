#pragma once
#include "brown-bear.h"
// Raccoon. A stout hunched body with a high rump, grizzled grey fur, a black
// mask, a thick ringed tail and long-fingered hands that feel about.
namespace beasts {
// How dark the tail is at u, 0 root to 1 tip: six rings and a dark end.
constexpr float raccoonRings=6.5f;
// Crisp rings need rows on both sides of every edge, so the tail's skin is
// cut again before it is painted.
struct RaccoonTail {V pale,dark;bool tufts;const Beast *b;};
void raccoonTailSkin(const void *own,bool,bool,bool,bool){
 const RaccoonTail &q=*(const RaccoonTail*)own;
 static Sleeve old;const int n=sleeve.n,S=sleeve.sides,bands=int(2*raccoonRings),each=crowdLOD?1:2;
 for(int r=0;r<n;r++)for(int i=0;i<=S;i++){old.p[r][i]=sleeve.p[r][i];old.at[r][i]=sleeve.at[r][i];}
 sleeve.n=0;
 for(int g=0;g<bands;g++)for(int e=0;e<each;e++){
  const float u=(g+(each>1?.10f+.80f*e:.5f))/bands,t=mn(n-1.001f,u*(n-1));const int a=int(t),r=sleeve.n++;
  sleeve.share[r]=0;
  for(int i=0;i<=S;i++){
   sleeve.p[r][i]=mix(old.p[a][i],old.p[a+1][i],t-a);
   Spot s=old.at[a][i];s.u=u;s.x=float(g&1?0:1);sleeve.at[r][i]=s;
  }
 }
 auto paint=[&](const Spot &s){
  // The rings are weaker underneath. The first one is lost in the rump.
  const float d=s.x*(s.u<.05f?.35f:1)*mix(.72f,1,edge(-.9f,-.2f,s.top));
  return mix(q.pale*(.90f+.12f*s.top),q.dark,d);
 };
 stitch(paint);
 if(q.tufts)brownBearFur(*q.b,4,sleeve.n-1,1,.036f,.022f,.30f,.05f,[&](const Spot &s){return fl(s.u*bands*2)-2*fl(s.u*bands)>0||s.top<-.7f?V{-1,0,0}:paint(s);});
}
// A hand or a foot: a flat sole and five long separate fingers.
void raccoonPaw(const Beast &b,float r,bool hind,V fur,V skin){
 const float heel=hind?-2.3f*r:-.9f*r,ball=hind?1.5f*r:1.15f*r;
 const Station s[]={{heel,.38f*r,.50f*r,.42f*r,.38f*r},{mix(heel,ball,.35f),.60f*r,.84f*r,.72f*r,.58f*r},{mix(heel,ball,.75f),.44f*r,1.02f*r,.48f*r,.42f*r},{ball,.34f*r,.90f*r,.32f*r,.32f*r}};
 shell(b,s,4,[&](const Spot &q){return mix(fur,skin,.6f*edge(heel,ball,q.x))*mix(.72f,1,sm(-.8f,.1f,q.top));},3,b.close?7:6);
 if(!b.near)return;
 static constexpr float turn[]={-.62f,-.24f,.02f,.27f,.66f},size[]={.80f,1,1.08f,1,.72f};
 for(int j=0;j<5;j++){
  const float l=size[j]*(hind?1.45f:2.05f)*r,c=cos1(turn[j]),d=sin1(turn[j]),x=ball-(j%4?.15f:.75f)*r,y=(j-2)*.42f*r;
  const V p[]={pos(x,y,.42f*r),pos(x+.55f*l*c,y+.55f*l*d,.50f*r),pos(x+l*c,y+l*d,.13f*r)};
  const float w[]={.30f*r,.26f*r,.12f*r};
  hose(p,w,3,[&](const Spot &q){return mix(fur,skin,.8f)*(q.top>0?1.25f:.85f);},b.close?4:3);
 }
}
// Short round ears, dark behind and inside, with a pale edge.
void raccoonEar(const Beast &b,V base,V tip,float w,V pale,V dark,V inside){
 const float k=b.k;
 for(int j=-1;j<=1;j+=2){
  const float t=b.idle.twitch(j);
  const V p=pos(base.x,j*base.y,base.z),q=pos(tip.x-.25f*t*w-.03f*b.move.gallop,j*(tip.y+.3f*t*w),tip.z-.1f*t*w),f=norm(q-p);
  V face=axisX*(.78f/k)+axisY*(j*.60f/k);face=norm(face-f*dot(face,f));const V side=cross(face,f);
  const int n=b.close?5:b.far?3:4;open(b.close?8:b.far?5:7);
  for(int i=0;i<=n;i++){
   const float u=.99f*(1-sq(1-float(i)/n)),s=w*root(mx(0,1-sq((u-.36f)/.64f)));
   ring(mix(p,q,u)-face*(k*.16f*w*sin1(PI*u)),side*k,face*k,s,.10f*s,.45f*s,{u,0,0,0,0,0});
  }
  stitch([&](const Spot &s){
   const float rim=mx(edge(.70f,.90f,s.u),edge(.72f,.96f,ab(s.side))*edge(.05f,.3f,s.u));
   return mix(s.top>.1f?inside:dark,pale,rim);
  });
 }
}
void draw113(const Call &a){
 const float kit=1-sm(.10f,.34f,a.self.age),heft=mix(a.self.male()?1.f:.93f,.92f,kit);
 // The back climbs from low shoulders to a high round rump.
 static constexpr Station grown[]={
  {-.475f,.455f,.065f,.070f,.100f},{-.415f,.460f,.130f,.125f,.180f},{-.29f,.450f,.168f,.176f,.215f},{-.11f,.425f,.178f,.183f,.215f},
  {.07f,.405f,.165f,.165f,.195f},{.21f,.402f,.144f,.145f,.175f},
  {.28f,.425f,.128f,.125f,.150f},{.335f,.455f,.116f,.110f,.128f},{.38f,.480f,.102f,.094f,.104f}};
 Station body[9];const float shorter=1-.20f*kit;
 for(int i=0;i<9;i++){body[i]=grown[i];body[i].x*=shorter;body[i].w*=heft;if(i>5)body[i].z+=.02f*kit;}
 Plan plan={body,6,9,
  {-.29f*shorter,.088f*heft,.415f,.195f,.180f,.080f,.12f,{.098f,.072f,.038f,.031f,.036f},1.40f},
  {.185f*shorter,.080f*heft,.385f,.165f,.175f,.075f,0,{.076f,.054f,.035f,.029f,.033f},1.35f},
  Way::Pace,.80f,.34f,mix(.215f,.195f,kit),1.05f,.10f};
 Beast b=begin(113,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 // It walks like a pacer but folds its paws like a cat.
 plan.way=Way::Paw;
 for(int i=6;i<9;i++)body[i].z-=.018f*(i-5)*b.move.go*(1-.6f*b.move.gallop);
 plan.hind.y*=1-.45f*b.rest;plan.hind.r[0]*=1-.15f*b.rest;plan.fore.y*=1-.2f*b.rest;
 const V grey=mix(rgb(0x7d766b),rgb(0x81796f),kit),dark=rgb(0x38332f),pale=rgb(0xb9ae9b),warm=rgb(0x8f7d66),
  black=rgb(0x1c191a),white=rgb(0xe4ddd0),hand=rgb(0x292424);
 const float mixed=b.near?1:0;
 auto coat=[&](const Spot &s){
  const float m=mixed*(blot(s.x,s.y,s.z,.10f,3)-.5f);
  V c=mix(grey,dark,.80f*edge(.15f,1.f,s.top+.8f*m)*edge(.95f,.75f,s.u));
  c=mix(c,warm,.45f*edge(.72f,.86f,s.u)*edge(-.1f,.6f,s.top));
  c=mix(c,mix(warm,pale,.45f),.60f*edge(.36f,.25f,s.z+.06f*m));
  return c*(.94f+.45f*mixed*(blot(s.x*.6f,s.y,s.z,.05f)-.5f));
 };
 // Black-tipped and white-tipped hairs lie side by side.
 auto hair=[&](const Spot &s){
  const float n=blot(s.x*.8f,s.y,s.z,.020f)-.5f;
  return mix(coat(s),n>0?pale:dark,mn(n>0?.48f:.65f,2.4f*ab(n)));
 };
 const bool close=b.close,far=b.far;
 const V O=origin,Y=axisY,Z=axisZ;
 {
  // An ambling roll over feet that stay where they are.
  const float roll=.075f*b.move.wave(1,.02f)*b.ride*(1-.8f*b.move.gallop),c=cos1(roll),s=sin1(roll);
  axisY=Y*c+Z*s;axisZ=Z*c-Y*s;origin=O+Z*.36f-axisZ*.36f;
 }
 b.close=false;b.far=far&&crowdLOD>1;
 hide(b,a.x,a.y,a.heading,a.id,coat);b.far=far;
 if(b.near)brownBearFur(b,1,sleeve.n-3,-1,close?.092f:.10f,close?.0215f:.034f,.07f,.40f,[&](const Spot &s){return s.top<-.45f?V{-1,0,0}:hair(s);},close);
 origin=O;axisY=Y;axisZ=Z;
 b.headYaw+=.08f*b.move.wave(1,.30f)*(1-b.eat);
 auto limb=[&](const Spot &s,int i,int){
  V c=mix(mix(grey,dark,.35f),i>0?hand:mix(dark,grey,.30f),edge(.30f,i>0?.62f:.85f,s.u));
  return c*(.88f+.24f*blot(s.x,s.y,s.z,.035f));
 };
 bool furred=false;if(close)b.legSides=7;
 // Standing still, the hands pat the ground in turn: a slow small step of
 // their own. Food keeps them busy.
 const Move real=b.move;
 const float calm=(1-sat(8*real.go))*(1-b.rest)*(foldBody>0?0.f:1.f),busy=calm*mx(b.eat,.85f*sm(.45f,.9f,sin1(T*.19f+TAU*b.idle.seed)));
 legs(b,coat,[&](const Spot &s,int i,int j){
  if(!furred&&close){
   furred=true;
   brownBearFur(b,1,sleeve.n-5,1,.070f,.024f,.12f,.20f,[&](const Spot &q){
    if(q.side*j<-.05f||(q.top>.4f&&q.u>.12f))return V{-1,0,0};
    return mix(hair(onTrunk(b,q)),limb(q,i,j),sm(.06f,.24f,q.u));
   });
  }
  return limb(s,i,j);
 },[&](int i,int j,const Leg &l){
  b.close=close;furred=false;
  raccoonPaw(b,l.r[4],i<0,i<0?mix(dark,grey,.45f):hand,hand);
  b.close=false;
  // The forelegs come after the hind ones.
  if(i<0&&j>0&&calm>0){b.move.cycle=T*.60f+b.idle.seed;b.move.go=1.8f*busy;b.move.sweep=.10f*busy;b.move.duty=.45f;}
 });
 b.move=real;b.close=close;
 {
  const RaccoonTail skin{mix(pale,grey,.35f),black*1.15f,close,&b};
  tail(b,{mix(.48f,.36f,kit),-.62f+.25f*b.move.trot+.2f*b.move.gallop,.42f,.050f,mix(.092f,.074f,kit),.50f,.15f,1.3f},Dye(&skin,raccoonTailSkin));
 }
 {
  Head head(b);
  const float big=mix(a.self.male()?1.17f:1.10f,1.26f,kit),k=b.k;axisX=axisX*(big*(1-.16f*kit));axisY=axisY*big;axisZ=axisZ*big;b.k*=big;
  // Wide furry cheeks, a flat brow and a pointed snout.
  static constexpr Station skull[]={{-.085f,-.004f,.076f,.068f,.074f},{-.035f,.008f,.126f,.092f,.102f},{.022f,.006f,.140f,.092f,.110f},{.064f,-.008f,.114f,.076f,.093f},{.096f,-.028f,.074f,.051f,.066f},{.128f,-.041f,.049f,.037f,.047f},{.160f,-.047f,.037f,.031f,.035f},{.178f,-.048f,.024f,.022f,.024f}};
  auto face=[&](const Spot &s){
   const float x=s.x,n=.05f*(blot(s.x,s.y,s.z,.025f)-.5f);
   V c=mix(grey,dark,.45f*edge(.80f,1.f,s.top)+.3f*mixed*blot(s.x,s.y,s.z,.018f));
   // White over the eyes, round the cheeks and along the muzzle.
   const float line=mix(-.32f,.30f,sat((x-.005f)/.075f))+n,off=s.top-line;
   c=mix(c,white,edge(.80f,.62f,off)*edge(-.80f,-.66f,off)*edge(-.02f,.02f,x));
   c=mix(c,white,edge(.098f,.110f,x)*edge(.99f,.93f,s.top));
   c=mix(c,black,edge(mix(.38f,1.f,edge(.074f,.090f,x)),.26f,off)*edge(-.54f,-.42f,off)*edge(.0f,.018f,x)*edge(.114f,.098f,x));
   // A dark stripe from the forehead to the nose.
   c=mix(c,mix(dark,black,.6f),edge(.90f,.975f,s.top)*edge(.030f,.08f,x));
   return c;
  };
  // Far off the mask still needs its rings.
  b.close=crowdLOD<2;shell(b,skull,8,face,close?18:b.near?16:far?10:14,close?18:b.near?16:far?10:14);b.close=close;
  if(close)brownBearFur(b,3,9,-1,.046f,.013f,.20f,.2f,[&](const Spot &s){return (s.x>.050f||s.top>.55f||s.top<-.8f)?V{-1,0,0}:face(s);});
  almond(b,{.081f,.069f,.014f},mix(.0200f,.0212f,kit),rgb(0x3d2413),black*1.2f,.70f,.72f,.16f);
  nose(b,.179f,-.039f,.0205f,.0170f,black);
  line(b,{.172f,.024f,-.065f},{.142f,.041f,-.073f},.0030f,black);line(b,{.142f,.041f,-.073f},{.115f,.056f,-.072f},.0026f,black);
  whiskers(b,.148f,.038f,-.052f,.085f,white,2);
  raccoonEar(b,{-.030f,.090f,.050f},{-.036f,.120f,.124f},.045f,mix(white,pale,.4f),black*1.3f,mix(grey,dark,.85f));
  b.k=k;
 }
 sexed(b,-.38f,.30f,.35f,mix(grey,dark,.4f));
}
}
