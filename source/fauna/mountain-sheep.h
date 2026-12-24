#pragma once
#include "red-deer.h"
// Bighorn sheep. A deep, stocky climber with a grey-brown coat, a white rump
// and muzzle, and white down the back of its legs. The ram carries heavy
// ridged horns that curl back, down and forward again.
namespace beasts {
// One horn. It turns by `turn` over its length and leans away from the cheek.
void mountainSheepHorn(const Beast &b,int j,float len,float r,bool ram){
 const int n=ram?b.close?24:b.near?17:b.far?9:12:b.close?8:b.near?6:4;
 const float start=ram?2.86f:2.62f,turn=ram?5.5f*mn(1,.35f+.68f*len):1.0f;
 static constexpr float U[]={0,.18f,.45f,.72f,1},Y[]={.058f,.122f,.186f,.196f,.232f};
 V p[25];float w[25],x=ram?.020f:.004f,z=ram?.062f:.066f;
 for(int i=0;i<n;i++){
  const float u=float(i)/(n-1);
  if(i){
   // Tighter towards the tip.
   const float v=(i-.5f)/(n-1),a=start+turn*(v*.88f+.12f*v*v);
   x+=cos1(a)*len/(n-1);z+=sin1(a)*len/(n-1);
  }
  p[i]=pos(x,j*(ram?curve(Y,U,5,u)*mix(.72f,1,sat(len)):.044f+.075f*u),z);
  // Rough rings of growth, then a blunt worn tip.
  const float ridge=b.near&&i&&i<n-2?(i&1?.045f:-.045f)*(.6f+.8f*rand1(hash(unsigned(i*7+3)))):0;
  w[i]=r*(ram?1-.76f*u*root(u):1-.85f*u*u)*(1+ridge);
 }
 const V pale=rgb(0xb79b74),dark=rgb(0x6f573f);
 hose(p,w,n,[&](const Spot &s){
  const int i=int(s.u*(n-1)+.5f);
  V c=mix(mix(dark,pale,edge(0,.30f,s.u)),dark,ram?.35f*edge(.8f,1,s.u):.5f*edge(.4f,1,s.u));
  return b.near&&!(i&1)?c*.74f:c;
 },b.close?7:b.near?6:4,ram?1.16f:1.3f);
}
void draw8(const Call &a){
 const bool lamb=a.self.young(),ram=a.self.male()&&!lamb;
 // How much of the ram's bulk it has.
 const float g=ram?sm(.2f,.9f,a.self.grown):0;
 Station body[]={
  // x, z, half width, up, down
  {-.590f,.890f,.075f,.085f,.130f},{-.525f,.900f,.150f,.140f,.215f},{-.37f,.890f,.192f,.174f,.262f},{-.12f,.865f,.218f,.187f,.308f},
  {.09f,.860f,.222f,.205f,.332f},{.26f,.865f,.202f,.214f,.340f},{.395f,.900f,.156f,.190f,.285f},
  // neck
  {.485f,.995f,.118f,.150f,.192f},{.562f,1.100f,.096f,.112f,.142f},{.625f,1.205f,.078f,.082f,.098f}};
 if(ram){
  static constexpr float W[]={.006f,.026f,.040f,.034f,.018f},D[]={.010f,.024f,.036f,.034f,.016f};
  for(int i=0;i<5;i++){Station &s=body[5+i];s.w+=W[i]*g;s.down+=D[i]*g;s.up+=D[i]*.45f*g;}
 }
 if(lamb){
  // Light and short, on long legs.
  for(int i=0;i<10;i++){Station &s=body[i];s.x*=.90f;s.w*=i<7?.84f:.88f;s.down*=i<7?.74f:.80f;if(i>6)s.up*=.86f;}
 }
 // Grazing, it stretches its short neck to reach the ground.
 const float low=bonds::active?sat(bonds::active[11]):feeding;
 for(int i=7;i<10;i++){body[i].x+=(body[i].x-body[6].x)*.64f*low;body[i].z+=(body[i].z-body[6].z)*.64f*low;}
 body[6].down*=1-.22f*low;body[7].down*=1-.24f*low;body[8].down*=1-.12f*low;
 Plan plan={body,7,10,
  // joint x, y, z, three bones, lean, half widths, depth
  {-.365f,.121f,.905f,.33f,.37f,.285f,.18f,{.117f,.078f,.047f,.0285f,.034f},1.60f},
  {.265f,.124f,.850f,.300f,.320f,.265f,.0f,{.110f,.062f,.045f,.0280f,.034f},1.65f},
  Way::Hoof,.44f,.50f,.318f,1.25f,.30f};
 if(lamb)for(int e=0;e<2;e++){Leg &l=e?plan.fore:plan.hind;l.x*=.90f;l.y*=.86f;for(int i=0;i<5;i++)l.r[i]*=i?.90f:.78f;}
 if(!foldBody&&resting>0){
  // Folded, the bones slope away under the body, so they show shorter.
  Leg &h=plan.hind,&f=plan.fore;const float r=resting;
  h.z+=.04f*r;h.upper-=.05f*r;h.middle-=.08f*r;h.cannon-=.06f*r;h.sprawl=-.34f*r;h.deep-=.25f*r;h.y-=.016f*r;
  f.z+=.04f*r;f.upper-=.08f*r;f.middle-=.06f*r;f.cannon-=.04f*r;f.sprawl=-.34f*r;
 }
 Beast b=begin(8,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 if(b.close)b.legSides=8;
 const V fur=rgb(lamb?0x9d8b74:ram?0x7d6b5a:0x8e7d6b),back=rgb(lamb?0x7d6650:0x615143),deep=rgb(lamb?0x86705a:0x52443a),
  white=rgb(0xeee7da),black=rgb(0x26201e);
 float patch=1;
 auto coat=[&](const Spot &s){
  V c=mix(fur,back,edge(.45f,1,s.top)*.55f);
  // Darker on chest, throat and low flank, white between the hind legs.
  c=mix(c,deep,.55f*edge(.10f,.42f,s.x)*edge(.35f,-.6f,s.top));
  c=mix(c,white,edge(-.70f,-.95f,s.top)*edge(.20f,-.05f,s.x));
  // The white rump, parted by a dark line that runs down to the tail.
  const float rump=s.x*(lamb?1.11f:1)-.065f*(1-sq(s.top));
  c=mix(c,back*.85f,.18f*edge(-.43f,-.48f,rump));
  c=mix(c,white,edge(-.485f,-.53f,rump)*edge(.98f,.84f,s.top)*patch);
  return c*(.93f+.14f*blot(s.x,s.y,s.z,.10f));
 };
 hide(b,a.x,a.y,a.heading,a.id,coat);
 plan.fore.upper-=.50f*b.dip;plan.fore.middle-=.25f*b.dip;
 // A thigh that swings far ahead takes no rump white onto the flank.
 patch=1-b.move.gallop;
 legs(b,coat,[&](const Spot &s,int i,int){
  V c=mix(fur,deep,edge(.25f,.65f,s.u)*.9f);
  // A clean white line down the back of every leg.
  c=mix(c,white,.95f*(1-.6f*b.rest)*(i<0?edge(-.20f,-.66f,s.top)*edge(.02f,.12f,s.u)*(1-b.move.gallop*edge(.42f,.25f,s.u)):edge(-.30f,-.68f,s.top)*edge(.30f,.45f,s.u)));
  return c;
 },[&](int,int,const Leg &l){
  hoof(b,l,true,black,deep);});
 Tail t={.125f,-.95f,-.35f,.030f,.024f,.35f,.18f,2.7f};
 t.rise+=1.1f*b.move.gallop;
 // The tail is too small to need every ring.
 const bool close=b.close;b.close=false;
 tail(b,t,[&](const Spot &s){return mix(back*.8f,deep*.7f,s.u);});
 b.close=close;
 {
  Head head(b);
  // A broad brow, a straight nose and a narrow mouth.
  Station skull[]={{-.080f,-.006f,.046f,.050f,.062f},{-.015f,.012f,.080f,.074f,.090f},{.055f,.012f,.088f,.073f,.100f},{.130f,-.004f,.068f,.056f,.084f},{.210f,-.017f,.055f,.046f,.064f},{.275f,-.023f,.051f,.042f,.054f},{.310f,-.026f,.043f,.034f,.042f}};
  if(lamb)for(Station &s:skull){if(s.x>.055f)s.x=.055f+(s.x-.055f)*.80f;s.w*=1.10f;s.up*=1.14f;s.down*=1.06f;}
  if(ram)for(Station &s:skull){s.w*=1+.08f*g;s.up*=1+.06f*g;s.down*=1+.08f*g;}
  const float lip=skull[6].x;
  shell(b,skull,7,[&](const Spot &s){
   V c=mix(fur,back,edge(.2f,.9f,s.top)*.45f);
   c=mix(c,deep,.35f*edge(.10f,.19f,s.x));
   // White muzzle, chin and a pale ring behind the eye.
   c=mix(c,white,edge(lip-.105f,lip-.065f,s.x-.02f*s.top));
   c=mix(c,white,.75f*edge(-.55f,-.9f,s.top)*edge(.02f,.12f,s.x));
   return mix(c,white,.30f*edge(.045f,.0f,ab(s.x-.045f))*edge(.4f,.0f,ab(s.top-.1f)));
  },13,13);
  almond(b,{.092f,lamb?.077f:ram?.073f:.069f,.026f},lamb?.032f:.030f,lamb?rgb(0x6b4423):rgb(0xb98336),back,.30f,.62f,.12f);
  nose(b,lip+.006f,-.012f,.029f,.020f,rgb(0x4a3d38),.50f);
  line(b,{lip+.003f,.008f,-.046f},{lip-.055f,.0490f,-.046f},.0030f,deep);
  ear(b,{-.030f,.068f,ram?.004f:.026f},{ram?-.100f:-.075f,.190f,ram?-.010f:.055f},.036f,fur,rgb(0xd9c3ab),0,.35f,.5f);
  if(a.self.horn>0){
   const float len=a.self.horn/mx(.05f,a.k);
   for(int j=-1;j<=1;j+=2)mountainSheepHorn(b,j,ram?mn(1.05f,len):mn(.22f,len),ram?.030f+.046f*mn(1,len):.023f,ram);
  }
 }
 sexed(b,-.43f,.640f,.6f,fur);
}
}
