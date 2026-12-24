#pragma once
#include "siberian-husky.h"
// Border collie. Lean and light, black with a white collar, chest, socks, tail
// tip and blaze. Folded ear tips. At a slow walk it creeps low, as if herding.
namespace beasts {
// Ears that stand half way up, then fold ahead and down. crease is for how
// long the ear stands, as part of its length.
void borderCollieEar(const Beast &b,V base,V lean,float len,float w,float crease,V outer,V inner){
 static constexpr float at[]={0,.25f,.5f,.72f,.9f,1},wide[]={1,.98f,.84f,.62f,.32f,.07f};
 for(int j=-1;j<=1;j+=2){
  const float t=b.idle.twitch(j),back=b.move.gallop*.7f+.3f*b.eat+.25f*b.rest,k=b.k;
  V p=pos(base.x,j*base.y,base.z);
  const V f=norm(axisX*(lean.x-.75f*back-.15f*t)+axisY*(j*(lean.y+.25f*back+.12f*t))+axisZ*lean.z);
  V face=axisX*.80f+axisY*(j*.60f);face=norm(face-f*dot(face,f));
  if(b.far){rod(p-f*(k*.02f),p+f*(k*len*crease),k*w*.95f,k*w*.35f,outer,3);continue;}
  const V side=cross(face,f);const int n=b.close?7:6;
  // Each ear folds a little differently.
  const float fold=2.35f+.25f*j*(b.idle.seed-.5f)-.35f*t,from=crease+.05f*j*(b.idle.seed-.5f);
  open(b.close?8:6);
  for(int i=0;i<=n;i++){
   const float u=float(i)/n,a=fold*sm(from-.14f,from+.16f,u),s=w*curve(wide,at,6,u);
   const V n1=face*cos1(a)-f*sin1(a);
   if(i)p=p+(f*cos1(a)+face*sin1(a))*(k*len/n);
   ring(p,side*k,n1*k,s,-.10f*s,mix(.55f,.26f,sm(.2f,.6f,u))*s,{u,0,0,0,0,0});
  }
  stitch([&](const Spot &s){return mix(outer,inner*mix(.7f,1,s.u),edge(.15f,.55f,s.top)*edge(.62f,.45f,s.u));});
 }
}
// The blaze: a white strip on the skull's own skin, from ring r1 on the muzzle
// up to a point at ring r0. half is its half width.
void borderCollieBlaze(const Beast &b,float r0,float r1,float half,V white){
 const GreyWolfSkin &m=greyWolfSkin;constexpr int n=10;const float one=1.f/m.sides;
 Corner row[2][5];
 for(int i=0;i<=n;i++){
  const float r=mx(r0,r1-.5f*i),v=(r-r0)/(r1-r0);
  const V d=m.at(r,.29f)-m.at(r,.21f);const float turn=root(dot(d,d))/(.08f*b.k);
  const float w=mn(.12f,(half*root(sat(2.6f*v))+.022f*sm(.60f,.85f,v)*(1-.8f*sm(.88f,1,v)))/turn),in=mn(w*.7f,one);
  const float P[]={-w,-in,0,in,w};
  for(int e=0;e<5;e++){
   const V o=m.out(r,.25f+P[e]);
   row[i&1][e]=bead(m.at(r,.25f+P[e])+o*(b.k*.0022f),sheen(o,white));
   if(i&&e){soft(row[!(i&1)][e-1],row[!(i&1)][e],row[i&1][e-1]);soft(row[!(i&1)][e],row[i&1][e],row[i&1][e-1]);}
  }
 }
}
void draw102(const Call &a){
 const float pup=1-sm(.10f,.34f,a.self.age),heft=mix(a.self.male()?1.f:.90f,.90f,pup),low=.15f*pup;
 static constexpr Station grown[]={
  {-.52f,.618f,.058f,.058f,.066f},{-.45f,.646f,.103f,.106f,.122f},{-.31f,.674f,.126f,.118f,.160f},{-.10f,.680f,.126f,.120f,.166f},
  {.10f,.672f,.134f,.128f,.208f},{.285f,.676f,.136f,.136f,.222f},
  {.365f,.722f,.136f,.134f,.184f},{.43f,.777f,.130f,.122f,.158f},{.495f,.836f,.117f,.104f,.136f},{.55f,.880f,.100f,.092f,.106f}};
 Station body[10];
 for(int i=0;i<10;i++){
  body[i]=grown[i];body[i].z-=low;
  const float n=i>5?1:i==5?.5f:0,f=mix(1,heft,n);
  body[i].w*=f*(1+.12f*pup);body[i].up*=f;body[i].down*=mix(f,.84f,i>3?.6f*pup:0);
  body[i].x=body[i].x*(1-.18f*pup)-.02f*pup*n;
 }
 const float hs=(.665f-low)/.665f,fs=(.628f-low)/.628f,bone=1+.24f*pup;
 Plan plan={body,6,10,
  {-.335f*(1-.16f*pup),.070f,.665f-low,.278f*hs,.285f*hs,.182f*hs,.30f,{.086f,.053f*bone,.031f*bone,.0255f*bone,.030f*bone},1.60f},
  {.226f*(1-.20f*pup),.072f,.628f-low,.232f*fs,.270f*fs,.143f*fs,0,{.066f,.043f*bone,.032f*bone,.027f*bone,.030f*bone},1.65f},
  Way::Paw,.80f,.18f,mix(.262f,.200f,pup),1.0f};
 Beast b=begin(102,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 // The herding creep: shoulders down, neck level, eyes ahead. Under a rider,
 // and at a trot, it carries itself higher.
 const float creep=a.mounted||a.swimming||foldBody>0?0:b.move.go*(1-b.move.trot)*(1-b.move.gallop)*(1-.7f*pup);
 b.dip=.055f*creep;plan.headDown-=.08f*creep;
 for(int i=6;i<10;i++){
  const float f=sq((i-5)*.25f)*(1-.4f*pup),g=.16f*creep+.045f*b.move.trot+.055f*b.move.gallop;
  body[i].z-=g*f;body[i].x+=.30f*g*f;
 }
 if(b.close)b.legSides=6;
 if(b.far){plan.hind.r[0]*=.80f;plan.hind.y*=.9f;plan.fore.r[0]*=.72f;plan.fore.y*=.70f;}
 const V black=mix(rgb(0x202127),rgb(0x2b2726),b.idle.seed),shine=rgb(0x3f4149),white=rgb(0xeae6de),ink=rgb(0x171517);
 auto coat=[&](const Spot &s){
  const float n=blot(s.x,s.y,s.z,.06f)-.5f,x=s.x/(1-.18f*pup)+.08f*n;
  V c=mix(black,shine,.55f*edge(.30f,.95f,s.top+n));
  // A collar round the neck that widens into the chest, and a white belly.
  const float from=s.top>0?.310f+.060f*s.top:.310f+.13f*s.top;
  float w=edge(from-.025f,from+.03f,x)*(1-edge(.47f,.52f,x)*edge(-.1f,.3f,s.top));
  if(!b.far)w=mx(w,edge(-.72f,-.92f,s.top+.2f*n));
  return mix(c,white,w)*(.94f+.12f*blot(s.x*.5f,s.y,s.z,.05f,3));
 };
 const float dine=bonds::active?sat(bonds::active[11]):feeding;
 for(int i=5;i<8;i++)body[i].down*=1-(i==6?.32f:.24f)*dine;
 // The fur hides the edges of a plainer trunk.
 const bool closeUp=b.close;b.close=false;hide(b,a.x,a.y,a.heading,a.id,coat);b.close=closeUp;
 const bool c=b.close;const float fur=(1-.35f*pup)*heft;
 if(b.near){
  huskySkin(b);
  huskyTufts(.68f,.985f,c?4:3,c?10:6,.25f,1,-1,.130f*fur,c?.034f:.052f,.024f*fur,coat,0,.85f*b.eat);
  huskyTufts(.08f,.64f,c?5:3,c?6:4,.25f,.72f,-1,.135f*fur,c?.036f:.052f,.020f*fur,coat,91);
  // Long feathers on chest and belly.
  huskyTufts(.20f,.70f,c?5:2,3,.75f,.26f,-1,.130f*fur,c?.030f:.042f,.034f*fur,coat,37,.9f*b.eat);
 }
 bool taken=false;
 auto limb=[&](const Spot &s,int i,int j){
  if(b.near&&!taken){greyWolfSkin.take(b);taken=true;}
  // White from the elbow down in front, from the hock down behind.
  const float n=.05f*(blot(s.x,s.y,s.z,.05f,3)-.5f)-.03f*s.top;
  const float up=i>0?.18f*edge(-.1f,.9f,s.top)+.10f*edge(.1f,-.7f,s.side*j):0;
  return mix(mix(black,shine,.25f),white,i>0?edge(.40f,.48f,s.u+n+up):edge(.58f,.67f,s.u+n))*(.94f+.12f*blot(s.x,s.y,s.z,.05f,3));
 };
 legs(b,coat,limb,[&](int i,int j,const Leg &l){
  Beast plain=b;plain.close=false;greyWolfPaw(plain,l,white,ink);
  if(!b.near)return;
  auto paint=[&](const Spot &s){Spot q=s;q.u=mn(q.u,i>0?.36f:.5f);return limb(q,i,j);};
  // Feathers behind the forearm, breeches behind the thigh.
  const int h=greyWolfSkin.n-2;
  for(int q=0;q<3;q++)for(int e=0;e<2;e++){
   const float v=rand1(q*7+e*15+i+23),out=-.32f+.14f*(e+.5f*(q&1));
   greyWolfTuft(mix(.10f,i>0?.46f:.52f,q*.5f)*h+.3f*v,j>0?out:.5f-out,1,(i>0?.085f:.115f)*fur*(1-.6f*b.rest),c?.022f:.036f,(.010f+.012f*v)*(1-.6f*b.rest),0,.94f+.12f*v,paint);
  }
  taken=false;
 });
 // Low behind the hocks with the tip turned up. It streams in a gallop.
 auto brush=[&](const Spot &s){return mix(mix(black,shine,.4f*edge(0,.9f,s.top)),white,b.near?edge(.70f,.80f,s.u):edge(.45f,.72f,s.u));};
 const float run=b.move.gallop,lift=.30f*b.move.trot*(1-run);
 tail(b,{mix(.64f,.36f,pup),mix(-1.32f+lift-.08f*creep,-.42f,run),mix(mix(2.05f,1.5f,pup)-lift,.55f,run),.036f,mix(.060f,.042f,pup),.30f,.13f,1.8f},brush);
 if(b.near){
  greyWolfSkin.take(b);
  huskyTufts(.12f,.86f,c?4:3,c?6:4,.25f,1,1,.115f*(1-.4f*pup),c?.032f:.046f,.018f*(1-.4f*pup),brush,61);
 }
 {
  Head head(b);
  static constexpr Station dog[]={{-.098f,.003f,.086f,.066f,.090f},{-.030f,.018f,.125f,.094f,.111f},{.042f,.020f,.124f,.091f,.109f},{.092f,-.002f,.096f,.068f,.082f},{.126f,-.023f,.069f,.050f,.046f},{.170f,-.031f,.059f,.046f,.038f},{.208f,-.035f,.052f,.041f,.034f},{.231f,-.037f,.037f,.031f,.025f}};
  static constexpr Station cub[]={{-.100f,.004f,.088f,.080f,.092f},{-.034f,.024f,.136f,.116f,.120f},{.040f,.026f,.138f,.110f,.120f},{.090f,.000f,.106f,.077f,.086f},{.120f,-.028f,.072f,.050f,.042f},{.150f,-.038f,.059f,.042f,.031f},{.174f,-.042f,.049f,.036f,.026f},{.188f,-.043f,.034f,.026f,.019f}};
  HuskyHead h;const float broad=mix(a.self.male()?1.f:.94f,1,pup);
  for(int i=0;i<8;i++){
   const Station &p=dog[i],&q=cub[i];
   h.skull[i]={mix(p.x,q.x,pup),mix(p.z,q.z,pup),mix(p.w*broad,q.w,pup),mix(p.up,q.up,pup),mix(p.down,q.down,pup)};
  }
  auto at=[&](V p,V q){return mix(p,q,pup);};
  h.hinge=at({.102f,0,-.057f},{.092f,0,-.059f});h.jaw=mix(.117f,.083f,pup);h.jawWide=mix(.055f*broad,.053f,pup);h.jawDeep=mix(.023f,.022f,pup);
  h.eye=at({.084f,.0610f*broad,.033f},{.096f,.070f,.022f});h.eyeR=mix(.0280f,.0310f,pup);
  h.iris=mix(rgb(0x86491f),rgb(0x6b4a35),pup);h.lid=black*1.35f;h.ahead=mix(.86f,.84f,pup);h.pupil=mix(.46f,.54f,pup);
  h.nose=at({.233f,0,-.019f},{.190f,0,-.028f});h.noseW=mix(.0265f,.0225f,pup);h.noseH=mix(.0205f,.0180f,pup);
  h.earWide=0;h.cheek=.066f*fur;h.lips=ink;h.chin=white;
  // How wide the blaze is, each its own.
  const float wide=rand1(U(b.idle.seed*65536)+5),half=mix(.007f,.024f,wide),stop=mix(.118f,.106f,pup);
  auto face=[&](const Spot &s){
   // White muzzle, lips and throat, black cheeks and crown.
   float w=edge(stop,stop+.030f,s.x+.012f*s.top+.026f*edge(.45f,.95f,s.top));
   w=mx(w,edge(-.55f,-.85f,s.top));
   if(!b.near)w=mx(w,edge(half+.022f,.004f,ab(s.y))*edge(.5f,.8f,s.top)*edge(-.03f,.03f,s.x));
   return mix(mix(black,shine,.35f*edge(.2f,.9f,s.top)),white,w)*(.95f+.10f*blot(s.x,s.y,s.z,.04f));
  };
  huskyHead(b,h,.75f*huskySmile(b),face);
  if(b.near){
   // greyWolfSkin still holds the skull.
   const float last=greyWolfSkin.n-1.f;
   borderCollieBlaze(b,last*mix(.34f,.17f,wide),last*mix(.72f,.74f,pup),half,white);
  }
  whiskers(b,mix(.190f,.155f,pup),mix(.050f,.050f,pup),mix(-.044f,-.050f,pup),.060f,white,2);
  borderCollieEar(b,at({-.018f,.074f,.072f},{-.020f,.086f,.092f}),{-.10f,.42f,1},mix(.162f,.125f,pup),mix(.050f,.047f,pup),.52f,black,mix(white,rgb(0xb98f86),.55f));
 }
 sexed(b,-.44f,.565f-low,.60f,black*1.2f);
}
}
