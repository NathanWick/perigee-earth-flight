#pragma once
// Green anaconda: the corn snake's spine and skin at a larger measure, so its
// bends are wide and slow. Very heavy, with a small head and round blotches.
#include "emerald-tree-boa.h"
namespace beasts {
// A round mark on the skin: its place, how far it reaches along the body and
// around it, and the colour of its heart and its rim.
struct GreenAnacondaDot {float s,turn,along,round;V heart,rim;};
template<class F> void greenAnacondaDots(const Beast &b,int n,int faces,F dot){
 const int rows=b.near?4:2;
 auto knot=[&](int i,int j){
  const GreenAnacondaDot d=dot(j/rows);const int e=b.near?j&3:j&1?3:0;const float r=e==0?0:e==3?1:.52f,t=TAU*(i%faces)/faces;
  // No two are quite the same shape.
  const float f=r*(1+.10f*sin1(2*t+d.s*31)+.05f*sin1(3*t+d.s*17));
  const CornSnakePlace o=cornSnakeOn(d.s+d.along*f*cos1(t),d.turn+d.round*f*sin1(t));const V N=norm(o.n);
  return bodyChip::Knot{o.p+N*((b.near?e==3?.0048f:.0072f:.011f)*b.k),N,e<2?d.heart:d.rim};
 };
 if(bodyChip::grid(faces,rows*n-1,knot,true))return;
 for(int j=0;j<rows*n;j+=2)for(int i=0;i<faces;i++){
  auto at=[&](int x,int y){const auto k=knot(x,y);return bead(k.p,sheen(k.n,k.col),k.n);};
  const Corner p=at(i,j),q=at(i+1,j),r=at(i,j+1),s=at(i+1,j+1);soft(p,q,r);soft(q,s,r);
 }
}
void draw65(const Call &a){
 const bool young=a.self.young(),male=a.self.male();
 Beast b=loose(a,.32f);
 const U who=encounter::identity(a.id);const float own=b.idle.seed,rest=foldBody>0?0:sm(0,1,b.rest),kept=b.k;
 constexpr float big=1.6f;constexpr int N=cornSnakeNodes;
 const V X=axisX,Y=axisY,Z=axisZ;axisX=X*big;axisY=Y*big;axisZ=Z*big;b.k*=big;
 // Females are the heavy ones. The young are still slender.
 const float f=young?.86f:male?.96f:1.04f,full=2.45f;
 const float size[][3]={{0,.043f,.066f},{.16f,.050f,.086f},{.42f,.074f*f,.132f*f},{.80f,.100f*f,.186f*f},{1.22f,.110f*f,.204f*f},{1.62f,.098f*f,.182f*f},{1.95f,.064f*f,.122f*f},{2.22f,.033f,.064f},{full,.007f,.014f}};
 CornSnakePlan plan{size,9,full,.90f};plan.hand=rand1(who+31)<.5f?1:-1;
 plan.sway=.150f;plan.coil=.205f;plan.pitch=.050f;plan.raise=.030f;plan.front=.50f;
 Call slow=a;slow.phase/=big;
 CornSnakeSpine &o=cornSnakeSpine;
 {
  // The collar waits until the neck lies where it stays.
  float *mine=bonds::active,was=mine?mine[10]:0;if(mine)mine[10]=-9;
  cornSnakeLay(b,slow,plan);if(mine)mine[10]=was;
 }
 // At rest it lies in a heap: the front half climbs onto the hind half, and the
 // head comes to lie on top.
 const float in=-plan.hand*2.0f*rest,step=full/(N-1);
 emeraldTreeBoaBend(16,0,in);
 for(int i=0;i<N;i++){
  const float s=i*step;
  // Muscles tighten in slow waves that run back along the body as it pulls.
  if(foldBody<=0)o.w[i]*=1+.035f*b.move.go*sin1(slow.phase*2.55f+s*7)*sm(.2f,.7f,s);
 }
 // Whatever crosses a part that lies lower is lifted onto it, and slopes gently
 // down on both sides.
 if(rest>0){
  float lift[N];const V U=norm(axisZ);
  for(int i=N-1;i>=0;i--){
   lift[i]=0;
   for(int j=i+13;j<N;j++){
    V d=o.p[i]-o.p[j];d=d-U*dot(d,U);const float room=(o.w[i]+o.w[j])*b.k;
    lift[i]=mx(lift[i],(lift[j]+.84f*o.h[j])*sm(room,room*.45f,root(dot(d,d))));
   }
   if(i<N-1)lift[i]=mx(lift[i],lift[i+1]-.85f*step);
  }
  for(int i=1;i<N;i++)lift[i]=mx(lift[i],lift[i-1]-.85f*step);
  for(int e=0;e<4;e++){float was=lift[0];for(int i=0;i<N;i++){const float now=lift[i];lift[i]=(was+2*now+lift[i<N-1?i+1:i])*.25f;was=now;}}
  for(int i=0;i<N;i++)o.p[i]=o.p[i]+axisZ*(rest*lift[i]);
 }
 for(int i=0;i<N;i++){
  const V d=norm(o.p[i?i-1:0]-o.p[i<N-1?i+1:i]),l=norm(o.side[i]-d*dot(o.side[i],d));o.side[i]=l*b.k;o.up[i]=cross(d,l)*b.k;
 }
 b.joint=o.p[0];
 V color;if(bonds::collared(color))bonds::band(o.p[11],o.p[7],o.h[9]*.62f*b.k,b.k,.5f);
 const V olive=mix(rgb(0x5f6b2c),rgb(0x6d6a31),own)*(young?1.08f:1),flank=mix(olive,rgb(0x9a9244),.45f),belly=rgb(0xd9c878),ink=rgb(0x15170f),gold=rgb(0xd9ab35),low=mix(flank,belly,.6f);
 // Further off the shared skin mixes these two lines in the gaps only.
 const V side=b.near?flank:mix(flank,low,.75f),under=b.near?belly:mix(belly,low,.75f);
 constexpr int spots=14;const float P=full/spots;
 if(!b.far&&!crowdLOD){
  const float rim=b.near?.1f:0;
  const CornSnakeBand plain[]={
   {0,.3f,rim,olive*.84f,olive*.84f,olive*.84f},{.45f,.3f,rim,olive*.9f,olive*.9f,olive*.9f},{.85f,.3f,rim,olive,olive,olive},{1.15f,.3f,rim,mix(olive,flank,.4f),mix(olive,flank,.4f),mix(olive,flank,.4f)},
   {1.42f,.3f,rim,side,side,side},{1.78f,.3f,rim,low,low,low},{2.10f,.3f,rim,under,under,under},{2.45f,.3f,rim,belly,belly,belly},{PI,.3f,rim,belly,belly,belly}};
  cornSnakeSkin(b,plain,b.near?6:7,who,0);
  // Two rows of black blotches take turns along the back, now and then
  // touching. Lower down are smaller ones with a yellow heart.
  auto fit=[&](float s){return o.h[int(mn(N-1,s/step))]*5;};
  greenAnacondaDots(b,2*spots-2,b.close?9:b.near?8:6,[&](int i){
   const float s=P*(.5f*i+.62f),r=rand1(who+i*5),w=mx(.45f,mn(1,fit(s)));const int j=i&1?1:-1;
   return GreenAnacondaDot{s,j*(.40f+.12f*r),(.062f+.016f*r)*w,.50f+.10f*rand1(who+i*11),ink,ink};
  });
  greenAnacondaDots(b,b.near?18:14,b.close?7:b.near?6:5,[&](int i){
   const float s=P*((i/2)*(b.near?1.15f:1.4f)+1.6f+.3f*rand1(who+i*13)),w=mx(.5f,mn(1,fit(s)));const int j=i&1?1:-1;
   return GreenAnacondaDot{s,j*(1.44f+.14f*rand1(who+i*7)),.040f*w,.27f,gold,ink};
  });
 }else{
  const V dark=mix(ink,olive,.2f),mid=mix(olive,flank,.4f);
  const CornSnakeBand band[]={
   {0,.28f,0,dark,dark,olive*.84f},{.45f,.26f,0,dark,dark,olive*.9f},{.85f,.16f,0,ink,ink,olive},{1.15f,.10f,0,mid,mid,mid},
   {1.42f,.34f,0,side,side,side},{1.78f,.34f,0,low,low,mix(low,ink,.45f)},{2.10f,.3f,0,under,under,under},{2.45f,.3f,0,belly,belly,belly},{PI,.3f,0,belly,belly,belly}};
  cornSnakeSkin(b,band,spots,who);
 }
 {const float c=cos1(in),s=sin1(in);axisX=X*c+Y*s;axisY=Y*c-X*s;axisZ=Z;}
 b.k=kept;
 {
  Head head(b);
  const float g=young?1.58f:male?1.44f:1.48f;axisX=axisX*g;axisY=axisY*g;axisZ=axisZ*g;b.k*=g;
  // Long and low, hardly wider than the neck. The brow is the highest place.
  static constexpr Station skull[]={{-.055f,-.004f,.049f,.040f,.028f},{0,0,.060f,.046f,.029f},{.050f,.003f,.069f,.049f,.028f},{.100f,.004f,.066f,.050f,.026f},{.150f,.002f,.054f,.045f,.023f},{.200f,-.005f,.043f,.033f,.020f},{.240f,-.011f,.034f,.024f,.016f},{.258f,-.015f,.023f,.015f,.011f},{.265f,-.018f,.011f,.007f,.006f}};
  static constexpr Station whole[]={{-.055f,-.004f,.049f,.040f,.042f},{.050f,.003f,.069f,.049f,.048f},{.150f,.002f,.054f,.045f,.040f},{.240f,-.011f,.034f,.024f,.028f},{.265f,-.018f,.018f,.012f,.014f}};
  const V crown=olive*.74f,lip=mix(flank,belly,.35f),stripe=mix(rgb(0xe08a26),gold,own*.6f);
  auto face=[&](const Spot &s){
   const V c=mix(mix(mix(olive*.88f,crown,edge(.05f,.40f,s.u)),olive,edge(.95f,.4f,s.top)),lip,edge(.02f,-.40f,s.top));
   return b.near?c:mix(c,stripe,.8f*edge(.45f,.1f,ab(s.top-.35f))*edge(.55f,.4f,s.u));
  };
  if(!b.near)shell(b,whole,5,face,8,12);
  else{
   // It opens very wide: the skull tips back while the jaw drops.
   const float gape=foldBody>0?.05f:encounter::drinking?b.eat*(.06f+.05f*sin1(5*T)):b.eat*(.42f+.20f*sin1(1.7f*T+TAU*own));
   const V p=origin,x=axisX,z=axisZ;auto tip=[&](float t){const float c=cos1(t),s=sin1(t);axisX=x*c-z*s;axisZ=z*c+x*s;};
   tip(gape*.65f);origin=p-z*.020f;
   static constexpr Station jaw[]={{-.055f,0,.047f,.012f,.022f},{0,0,.059f,.014f,.028f},{.050f,0,.067f,.014f,.029f},{.140f,0,.053f,.012f,.023f},{.215f,0,.037f,.009f,.016f},{.246f,0,.018f,.005f,.008f}};
   shell(b,jaw,6,[&](const Spot &s){return s.top>.6f?rgb(0xdb9a92):belly*(s.top>-.2f?.90f:1);},6,10);
   origin=p;tip(-gape*.35f);
   shell(b,skull,9,face,9,14);
   // Behind the eye an orange stripe over a black one, down to the jaw.
   static constexpr CornSnakeRow orange[]={{-.050f,1.02f,1.40f},{.030f,.96f,1.36f},{.085f,.88f,1.26f},{.128f,.90f,1.14f}},black[]={{-.050f,1.40f,1.74f},{.030f,1.36f,1.72f},{.085f,1.26f,1.62f},{.128f,1.14f,1.50f}};
   for(int j=-1;j<=1;j+=2){
    cornSnakeMark(b,skull,9,orange,4,stripe,j,.0028f);cornSnakeMark(b,skull,9,black,4,ink,j,.0028f);
    oval(pos(.243f,j*.0145f,.0105f),{.0058f,.0042f,.0032f},ink,5);   // Nostrils point up.
    oval(pos(.150f,j*.0330f,.0370f),{.034f,.0150f,.0075f},crown,b.close?6:5); // Brow.
   }
  }
  cornSnakeEye(b,{.155f,.0350f,.0250f},.0195f,rgb(0xb98a3a),ink,.32f,.45f);
  cornSnakeTongue(b,.258f,-.024f,.11f,rgb(0x2a2024));
 }
 axisX=X;axisY=Y;axisZ=Z;
}
}
