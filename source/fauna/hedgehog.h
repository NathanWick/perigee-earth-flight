#pragma once
#include "brown-bear.h"
#include "grey-wolf.h"
// European hedgehog. A dome of banded spines from brow to rump over a soft
// furry skirt, a long upturned wet snout, small round ears and short legs.
namespace beasts {
// Many slim pointed hairs. Each is thin at the root, widest at its dark band
// and thin again at the tip: two faces. Eight of them share one strip.
struct HedgehogQuills {
 static constexpr int most=1200,row=8;
 static bodyChip::Knot k[most][4];int n=0; // Root, right, left, tip.
 void add(V p,V d,V out,float len,float w,float band,V root0,V mid,V tip){
  if(n==most)draw();
  const V side=norm(cross(d,out)),m=p+d*(len*band);
  bodyChip::Knot *q=k[n++];
  q[0]={p,out,root0};q[1]={m+side*w,norm(out+side*.55f),mid};q[2]={m-side*w,norm(out-side*.55f),mid};q[3]={p+d*len,norm(out+d*.2f),tip};
 }
 void draw(){
  if(!n)return;
  const int strips=(n+row-1)/row;
  if(!bodyChip::grid(3*row-1,2*strips-1,[&](int i,int j){
   const int at=j/2*row+i/3;if(at>=n)return k[n-1][3];
   return k[at][i%3==0?0:i%3==2?3:1+(j&1)];
  },true))for(int e=0;e<n;e++){
   Corner c[4];for(int i=0;i<4;i++)c[i]=bead(k[e][i].p,sheen(k[e][i].n,k[e][i].col),k[e][i].n);
   soft(c[2],c[1],c[3]);soft(c[2],c[0],c[1]);
  }
  n=0;
 }
 ~HedgehogQuills(){draw();}
};
bodyChip::Knot HedgehogQuills::k[HedgehogQuills::most][4];
// How a patch of coat grows on greyWolfSkin: from u0 to u1 along it, between
// q0 and q1 of a turn from the middle of the back, on both sides.
struct HedgehogPatch {float u0,u1,q0,q1;int rows,across;float len,w,lift,sag,band,fan;};
ONE_COPY void hedgehogCoat(const Beast &b,HedgehogQuills &out,const HedgehogPatch &h,V root0,V mid,V tip,float mixed){
 const GreyWolfSkin &s=greyWolfSkin;const float k=b.k,last=s.n-1.f;
 for(int j=0;j<h.rows;j++){
  // Fewer round the rump, where the body closes, but closer rows.
  const float t=(j+.5f)/h.rows,v=h.u0<.05f?t*(.72f+.28f*t):t;
  const int n=int(mx(2,h.across*(h.u0<.1f?root(sm(-.06f,.26f,v)):1)));
  for(int i=0;i<n;i++)for(int g=-1;g<=1;g+=2){
   const U id=U(j*67+i*2+(g>0))*7+U(h.rows);const float e=rand1(id),f=rand1(id+3001),c=rand1(id+7013);
   const float r=mix(h.u0,h.u1,v+(e-.5f)/h.rows)*last,rump=h.u0<.05f?sm(.62f,.12f,v):0,q=.25f+g*mix(h.q0,h.q1+.075f*rump,(i+f)/n);
   const V p=s.at(r,q),o=s.out(r,q),back=norm(s.at(r-.6f,q)-s.at(r+.6f,q));
   V d=back+cross(o,back)*(h.fan*(1+.9f*rump)*(c-.5f))-axisZ*((h.sag+1.7f*rump)/k);
   d=norm(norm(d-o*dot(d,o))+o*(h.lift*(.45f+1.1f*f)));
   const float tone=1+mixed*(e-.5f);
   out.add(p-o*(.006f*k),d,o,h.len*k*(.75f+.5f*c),h.w*k,h.band,root0*tone,mid*tone,tip*(1+.4f*mixed*(f-.5f)));
  }
 }
}
void draw122(const Call &a){
 const float kit=1-sm(.10f,.34f,a.self.age),heft=mix(a.self.male()?1.02f:.97f,.94f,kit),lie=foldBody>0?0:resting;
 Station body[]={
  {-.425f,.220f,.050f,.055f,.070f},{-.390f,.228f,.135f,.139f,.145f},{-.285f,.250f,.222f,.192f,.190f},{-.120f,.265f,.264f,.215f,.212f},
  {.040f,.262f,.256f,.206f,.206f},{.170f,.250f,.220f,.180f,.183f},
  {.250f,.247f,.184f,.154f,.146f},{.310f,.247f,.150f,.126f,.122f},{.345f,.247f,.124f,.108f,.106f}};
 const float shorter=1-.10f*kit-.13f*lie;
 for(int i=0;i<9;i++){
  Station &s=body[i];s.x*=shorter;s.w*=heft*(1+.05f*lie);
  // Lying, it draws itself into half a ball, nose tucked in.
  s.up+=.045f*lie*(i>0&&i<6);if(i<3)s.down+=.030f*lie;if(i>5){s.z-=.022f*(i-5)*lie;s.x-=.012f*(i-5)*lie;}
 }
 Plan plan={body,6,9,
  {(-.225f+.09f*lie)*shorter,.130f*heft*(1-.35f*lie),.190f,.088f,.080f,.040f,.14f,{.066f,.046f,.034f,.030f,.032f},1.3f},
  {(.165f-.05f*lie)*shorter,.118f*heft*(1-.35f*lie),.185f,.085f,.080f,.038f,0,{.058f,.042f,.032f,.028f,.031f},1.25f},
  Way::Scurry,.2f,.14f+.42f*lie,.21f,.80f,.05f+.45f*lie};
 Beast b=begin(122,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 b.drop+=.024f*lie;for(int i=0;i<3;i++){plan.hind.r[i]*=1-.3f*lie;plan.fore.r[i]*=1-.3f*lie;}
 const bool close=b.close,near=b.near,far=b.far,tiny=crowdLOD>1;
 const V under=mix(rgb(0x3f2d21),rgb(0x7d6955),kit),fur=mix(rgb(0x8c7359),rgb(0xae9176),kit),pale=rgb(0xc4ae90),dark=rgb(0x4d382b),
  band=mix(rgb(0x37261c),rgb(0x6d5847),kit),cream=mix(rgb(0xe6d3ae),rgb(0xf1e6cf),kit),black=rgb(0x191415);
 auto line=[&](float u){return mix(.45f,-.30f,edge(.96f,.76f,u))-.55f*edge(.30f,.08f,u);};
 auto coat=[&](const Spot &s){
  const float n=tiny?0:blot(s.x,s.y,s.z,.035f)-.5f;
  const V spiny=near?mix(under,fur,.30f*edge(.5f,.1f,s.u)+.5f*n):mix(under,cream,.20f+.7f*n);
  return mix(mix(fur,pale,.35f*edge(-.5f,-.95f,s.top)),spiny,edge(-.10f,.06f,s.top-line(s.u)+.2f*n))*(1+.25f*n);
 };
 const V O=origin,Y=axisY,Z=axisZ;
 {
  // A quick low waddle over the feet.
  const float roll=.055f*b.move.wave(1,.02f)*b.ride,c=cos1(roll),s=sin1(roll);
  axisY=Y*c+Z*s;axisZ=Z*c-Y*s;origin=O+Z*.16f-axisZ*.16f;
 }
 b.close=false;b.near=!far;
 hide(b,a.x,a.y,a.heading,a.id,coat);
 b.close=close;b.near=near;
 // Spines rise a little when it rests, looks at someone or is on guard.
 const float alarm=mx(.75f*lie,foldBody>0?0.f:.8f*sat(encounter::gaze(a.x,a.y,a.heading,a.id).weight));
 const float lift=(.29f+.34f*alarm+.02f*b.idle.breath+.05f*b.move.wave(2,.2f))*b.ride,len=mix(.088f,.060f,kit);
 HedgehogQuills quills;
 const float wide=close?1.f:near?1.6f:far?2.1f:1.7f;
 if(!tiny){
  greyWolfSkin.take(b);
  const int rows=close?24:near?18:far?9:18,across=close?18:near?12:far?6:11;
  hedgehogCoat(b,quills,{.015f,.985f,0,.292f,rows,across,len,.0078f*wide,lift,.62f,.46f,2.5f},mix(under,cream,.35f),near?band:mix(band,cream,.17f),far?mix(cream,under,.35f):cream,.45f);
  if(!far)hedgehogCoat(b,quills,{.06f,.93f,.285f,.405f,close?15:9,close?5:3,.092f,.0140f*wide,.16f,1.3f,.40f,.8f},fur*.86f,fur,mix(fur,pale,.75f),.30f);
 }
 origin=O;axisY=Y;axisZ=Z;
 b.headYaw+=.09f*b.move.wave(1,.30f)*(1-b.eat)+.30f*lie*(b.idle.seed>.5f?1:-1);
 if(close)b.legSides=6;
 b.close=false;
 legs(b,[&](const Spot &){return mix(fur,dark,.3f);},[&](const Spot &s,int,int){return mix(fur,dark,mix(.30f,.80f,edge(.25f,.85f,s.u)))*(tiny?1:.86f+.28f*blot(s.x,s.y,s.z,.02f));},[&](int i,int,const Leg &l){
  if(near)brownBearPaw(b,l,i<0,mix(dark,fur,.25f),rgb(0xb59c80),.55f);else if(tiny)rod(pos(-.02f,0,.022f),pos(.05f,0,.016f),b.k*.034f,b.k*.024f,dark,3);
  else paw(b,l,dark,dark,1.1f);
 });
 b.close=close;
 {
  Head head(b);const float big=mix(1.04f,1.14f,kit),k=b.k;
  axisX=axisX*(big*(1-.12f*kit));axisY=axisY*big;axisZ=axisZ*big;b.k*=big;
  // Snuffling comes in bursts and only moves the end of the snout.
  const float sniff=foldBody>0?0:(1-.7f*b.rest)*sm(-.35f,.4f,sin1(T*.8f+TAU*b.idle.seed))*sin1(T*17)*.0035f;
  const Station skull[]={{-.075f,.004f,.098f,.090f,.090f},{-.025f,.008f,.120f,.102f,.106f},{.030f,.002f,.114f,.088f,.098f},{.078f,-.014f,.086f,.062f,.076f},
   {.120f,-.028f,.058f,.043f,.053f},{.156f,-.031f+.4f*sniff,.038f,.030f,.035f},{.188f,-.022f+sniff,.026f,.023f,.024f},{.200f,-.018f+sniff,.017f,.016f,.017f}};
  auto face=[&](const Spot &s){
   const float n=tiny?0:blot(s.x,s.y,s.z,.022f)-.5f;
   // Pale brow and cheeks, a darker mask from the eyes to the nose.
   V c=mix(mix(fur,pale,.62f),dark,.80f*edge(.030f,.100f,s.x+.05f*n)*edge(-.55f,.0f,s.top));
   c=mix(c,pale,.5f*edge(-.35f,-.8f,s.top));
   c=mix(c,under,edge(.02f,-.02f,s.x)*edge(.55f,.75f,s.top));
   return c*(1+.26f*n);
  };
  shell(b,skull,8,face,13,14);
  if(!tiny&&!far){
   greyWolfSkin.take(b);
   // The fringe over the brow, then soft cheek fur.
   hedgehogCoat(b,quills,{.12f,.385f,0,.165f,close?7:4,close?8:4,len*.85f/big,.0066f*wide,.55f+.35f*alarm,0,.46f,1.3f},mix(under,cream,.35f),band,cream,.45f);
   if(near)hedgehogCoat(b,quills,{.18f,.56f,.10f,.44f,close?7:4,close?5:4,.042f,.0085f*wide,.13f,0.35f,.40f,.8f},mix(fur,pale,.40f),mix(fur,pale,.50f),pale,.32f);
  }
  b.close=false;almond(b,{.088f,.060f,.012f},mix(.0188f,.0200f,kit),rgb(0x2b1a12),dark*.8f,.60f,.86f,-.14f);b.close=close;
  nose(b,.201f,-.016f+sniff,.0205f,.0180f,black);
  beasts::line(b,{.186f,.013f,-.042f},{.146f,.036f,-.055f},.0028f,dark*.6f);
  beasts::line(b,{.146f,.036f,-.055f},{.108f,.058f,-.056f},.0024f,dark*.6f);
  whiskers(b,.160f,.031f,-.034f,.060f,dark,3);
  if(far)for(int j=-1;j<=1;j+=2)oval(pos(.004f,j*.096f,.068f),{.014f,.026f,.032f},mix(fur,dark,.45f),5);
  else ear(b,{.012f,.088f,.046f},{.004f,.122f,.106f},.034f,mix(fur,dark,.45f),mix(fur,rgb(0xb98d78),.5f),1,.3f,.72f);
  b.k=k;
 }
}
}
