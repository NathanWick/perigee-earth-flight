#pragma once
#include "siberian-husky.h"
// Golden retriever. Level back, deep chest, broad skull with a clear stop, a
// square muzzle, hanging ears, and long pale feathers under a wavy gold coat.
namespace beasts {
// A soft flap that folds over at its root and hangs beside the cheek. It keeps
// hanging down when the head goes down, and lifts with every bound.
// root0 is the left one's fold, len its length and w its half width.
void goldenRetrieverEar(const Beast &b,V root0,float len,float w,V outer,V inner){
 static constexpr float at[]={0,.2f,.45f,.72f,.90f,1},wide[]={.74f,.95f,1,.86f,.55f,.16f};
 const float k=b.k,g=mn(.95f,.55f*b.headAngle),hang=foldBody>0?.3f:g;
 const V X=axisX*(1/k),Z=axisZ*(1/k),down=X*sin1(hang)-Z*cos1(hang);
 const int n=b.close?6:b.near?5:3;
 for(int j=-1;j<=1;j+=2){
  const V out=axisY*(j/k);
  const float t=b.idle.twitch(j),fly=mx(0,.16f*t+.22f*b.move.trot*(1-b.move.gallop)*(1+b.move.wave(2,.30f))+.75f*b.move.gallop*(1+.6f*b.move.wave(1,.45f)));
  V c=pos(root0.x,j*(root0.y+(b.near?0:.022f)),root0.z);
  open(b.near?8:5);
  for(int i=0;i<=n;i++){
   const float u=float(i)/n,a=mix(.0f,1.66f,sm(-.12f,.46f,u))-fly*sm(0,.6f,u);
   const V f=norm(out*cos1(a)+down*sin1(a)-X*(.60f*b.move.gallop*u));
   V face=out*sin1(a)-down*cos1(a);face=norm(face-f*dot(face,f));
   if(i)c=c+f*(len*k/n);
   const float s=w*curve(wide,at,6,u);
   ring(c,cross(face,f)*k,face*k,s,.016f*mix(1,.5f,u),.009f,{u,0,0,0,0,0});
  }
  auto paint=[&](const Spot &s){return mix(inner,outer*mix(1.06f,.90f,s.u),edge(-.5f,-.1f,s.top));};
  stitch(paint);
  if(!b.near)continue;
  // Wavy hair over the flap, a little longer at its lower edge.
  greyWolfSkin.take(b);
  const int rows=2;
  for(int r=0;r<rows;r++)for(int i=0;i<3;i++){
   const float e=rand1(r*7+i*3+19);
   greyWolfTuft(mix(.52f,.80f,r/(rows-1.f))*n,.25f+(i-1+.3f*(r&1))*.13f,1,len*(.30f+.10f*e),w*.34f,.003f+.003f*e,0,.92f+.14f*e,paint);
  }
 }
}
void draw101(const Call &a){
 const float pup=1-sm(.10f,.34f,a.self.age),heft=mix(a.self.male()?1.f:.92f,.92f,pup),low=.17f*pup;
 static constexpr Station grown[]={
  {-.470f,.705f,.076f,.070f,.080f},{-.41f,.715f,.132f,.112f,.146f},{-.29f,.715f,.154f,.122f,.196f},{-.10f,.704f,.156f,.128f,.222f},
  {.09f,.692f,.172f,.142f,.268f},{.27f,.698f,.172f,.150f,.282f},
  {.350f,.750f,.156f,.142f,.220f},{.42f,.815f,.136f,.124f,.176f},{.485f,.880f,.118f,.107f,.144f},{.545f,.930f,.104f,.098f,.110f}};
 Station body[10];
 for(int i=0;i<10;i++){
  body[i]=grown[i];body[i].z-=low;
  const float n=i>5?1:i==5?.5f:0,f=mix(1,heft,n);
  body[i].w*=f*(1+.06f*pup);body[i].up*=f;body[i].down*=mix(f,.80f,i>3?.6f*pup:0);
  body[i].x=body[i].x*(1-.16f*pup)-.02f*pup*n;
 }
 const float hs=(.705f-low)/.705f,fs=(.665f-low)/.665f,bone=1+.16f*pup;
 Plan plan={body,6,10,
  {-.300f*(1-.14f*pup),.074f,.705f-low,.285f*hs,.290f*hs,.190f*hs,.24f,{.104f,.067f*bone,.041f*bone,.032f*bone,.037f*bone},1.55f},
  {.222f*(1-.18f*pup),.086f,.665f-low,.245f*fs,.285f*fs,.150f*fs,.0f,{mix(.084f,.070f,pup),.056f*bone,.043f*bone,.035f*bone,.038f*bone},mix(1.65f,1.5f,pup)},
  Way::Paw,.62f,.20f,mix(.275f,.205f,pup),1.0f};
 Beast b=begin(101,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 for(int i=6;i<10;i++){const float f=sq((i-5)*.25f)*(b.move.go*.30f+b.move.gallop*.70f);body[i].z-=.080f*f;body[i].x+=.025f*f;}
 if(b.close)b.legSides=7;
 if(b.far){plan.hind.r[0]*=.80f;plan.hind.y*=.9f;plan.fore.r[0]*=.72f;plan.fore.y*=.70f;}
 // From cream to red gold, each its own. Puppies are nearer cream.
 const float light=mx(.75f*pup,.55f*b.idle.seed);
 const V gold=mix(rgb(0xc98840),rgb(0xdfb67a),light),deep=mix(rgb(0xa9682c),rgb(0xcb9a5c),light),
  pale=mix(rgb(0xebc486),rgb(0xf2d8ab),light),black=rgb(0x1f1a1a);
 auto coat=[&](const Spot &s){
  const float n=.45f*(blot(s.x*.6f,s.y,s.z,.07f)-.5f),t=s.top+n;
  V c=mix(gold,deep,.75f*edge(.10f,.90f,t));
  // Paler on belly, breeches and down the front of the chest.
  c=mix(c,pale,.90f*edge(-.30f,-.85f,t));
  c=mix(c,pale,.60f*edge(.26f,.40f,s.x)*edge(.0f,-.60f,t));
  c=mix(c,pale,.45f*edge(-.36f,-.46f,s.x)*edge(.5f,-.2f,t));
  return c*(.87f+.26f*blot(s.x*.5f,s.y,s.z,.06f,3));
 };
 const float dine=bonds::active?sat(bonds::active[11]):feeding;
 for(int i=5;i<8;i++)body[i].down*=1-(i==6?.30f:.22f)*dine;
 // The hair hides the edges of a plainer trunk.
 const bool closeUp=b.close;b.close=false;hide(b,a.x,a.y,a.heading,a.id,coat);b.close=closeUp;
 const float plush=(1-.45f*pup)*mix(heft,1,pup);
 if(b.near){
  huskySkin(b);const bool c=b.close;
  // A frill round the neck. The back lies sleek.
  huskyTufts(.72f,.975f,c?4:3,c?6:5,.25f,1,-1,.115f*plush,c?.038f:.052f,.012f*plush,coat,0,.85f*b.eat);
  // Long feathers on the chest and under the belly.
  huskyTufts(.66f,.86f,c?3:2,c?5:3,.75f,.30f,-1,.150f*plush,c?.028f:.046f,.034f*plush,coat,37,.9f*b.eat);
  huskyTufts(.24f,.62f,c?6:3,c?3:2,.75f,.26f,-1,.115f*plush,c?.034f:.044f,.042f*plush*(1-.8f*b.rest),coat,53);
 }
 bool taken=false;
 auto limb=[&](const Spot &s,int i,int){
  if(b.near&&!taken){greyWolfSkin.take(b);taken=true;}
  V c=mix(gold,deep,.25f*edge(.1f,.8f,s.top)*edge(.5f,.2f,s.u));
  c=mix(c,pale,mx(.90f*edge(-.15f,-.75f,s.top)*edge(.16f,.30f,s.u),.55f*edge(.45f,.95f,s.u)));
  return c*(.94f+.12f*blot(s.x,s.y,s.z,.05f,3));
 };
 legs(b,coat,limb,[&](int i,int j,const Leg &l){
  Beast plain=b;plain.close=false;greyWolfPaw(plain,l,mix(gold,pale,.6f),black);
  if(b.close)for(int e=0;e<4;e++){
   const float y=(e-1.5f)*.5f,r=l.r[4]*1.40f;
   rod(pos((1.50f-.42f*y*y)*r,y*.92f*r,.34f*r),pos((1.66f-.42f*y*y)*r,y*.95f*r,.08f*r),b.k*.08f*r,0,rgb(0x3d302a),3);
  }
  if(!b.near)return;
  auto paint=[&](const Spot &s){return limb(s,i,j);};
  // Feathers hang from the back of the forearm, breeches from the thigh.
  const int h=greyWolfSkin.n-2,rows=b.close?4:3;
  for(int q=0;q<rows;q++)for(int e=0;e<3;e++){
   const float v=rand1(q*7+e*15+i+23),mid=1-sq(2*float(q)/(rows-1)-1);
   const float out=.75f+(e-1)*.085f+.03f*(q&1);
   greyWolfTuft(mix(i>0?.22f:.16f,i>0?.74f:.60f,float(q)/(rows-1))*h+.3f*v,out,1,(i>0?.085f:.110f)*plush*(1-.6f*b.rest),b.close?.028f:.036f,((i>0?.030f:.036f)+.018f*mid+.012f*v)*plush*(1-.7f*b.rest),0,.94f+.12f*v,paint);
  }
  taken=false;
 });
 // A level plume with a slight upward sweep. It wags when standing.
 auto brush=[&](const Spot &s){
  V c=mix(gold,deep,.55f*edge(.1f,.9f,s.top));
  return mix(c,pale,mx(.95f*edge(.15f,-.65f,s.top),.6f*edge(.75f,1,s.u)));
 };
 const float glad=foldBody>0?0:mix(.42f,.25f,b.move.go)*(1-.75f*b.rest)*(1-.5f*b.eat);
 Beast plain=b;plain.close=false;
 tail(plain,{mix(.56f,.34f,pup),mix(-.22f,.05f,pup),mix(.50f,.40f,pup),.040f,b.near?mix(.044f,.038f,pup):.070f*plush,.35f,glad,5.5f},brush);
 if(b.near){
  greyWolfSkin.take(b);const bool c=b.close;const float last=greyWolfSkin.n-1.f;
  huskyTufts(.08f,.80f,c?4:3,c?5:4,.25f,1,1,.110f*plush,c?.030f:.042f,.010f*plush,brush,61);
  // The plume hangs longest half way down the tail.
  const int rows=c?11:5;
  for(int i=0;i<rows;i++)for(int j=-1;j<=1;j++){
   const float u=(i+.3f*j)/(rows-1.f),e=rand1(i*5+j+71),bow=sin1(PI*(.14f+.74f*sat(u)));
   greyWolfTuft(mix(.10f,.80f,sat(u))*last,.75f+.07f*j,1,(.11f+.06f*bow)*plush,c?.038f:.056f,(.045f+.11f*bow)*(.85f+.3f*e)*plush*(1-.6f*b.rest),-.02f*j,.93f+.13f*e,brush);
  }
 }
 {
  Head head(b);
  static constexpr Station dog[]={{-.106f,.004f,.088f,.068f,.094f},{-.036f,.022f,.130f,.094f,.118f},{.040f,.024f,.131f,.091f,.114f},{.094f,.002f,.103f,.070f,.084f},{.128f,-.022f,.085f,.054f,.058f},{.176f,-.029f,.079f,.054f,.053f},{.220f,-.032f,.072f,.052f,.049f},{.247f,-.034f,.052f,.040f,.036f}};
  static constexpr Station cub[]={{-.108f,.004f,.094f,.088f,.098f},{-.036f,.026f,.146f,.124f,.130f},{.042f,.028f,.150f,.118f,.132f},{.094f,.000f,.118f,.082f,.094f},{.126f,-.030f,.085f,.054f,.048f},{.158f,-.039f,.073f,.047f,.036f},{.184f,-.042f,.061f,.041f,.031f},{.199f,-.043f,.042f,.030f,.022f}};
  const float broad=mix(a.self.male()?1.f:.94f,1,pup),big=mix(1.07f,1,pup);
  Station skull[8];
  for(int i=0;i<8;i++){
   const Station &p=dog[i],&q=cub[i];
   skull[i]={mix(p.x,q.x,pup)*big,mix(p.z,q.z,pup)*big,mix(p.w*broad,q.w,pup)*big,mix(p.up,q.up,pup)*big,mix(p.down,q.down,pup)*big};
   if(!b.near&&i>3)skull[i].down+=i<7?.028f:.010f;
  }
  auto at=[&](V p,V q){return mix(p,q,pup)*big;};
  const V look=at({.090f,.066f*broad,.030f},{.105f,.075f,.022f}),skin=mix(gold,deep,.6f);
  auto face=[&](const Spot &s){
   const float x=s.x-look.x;
   V c=mix(gold,deep,.40f*edge(.35f,.9f,s.top)*edge(.02f,-.06f,x));
   // Paler lips, cheeks and brows, then the dark edge of the mouth.
   c=mix(c,pale,.75f*edge(.25f,-.45f,s.top)*edge(-.12f,.04f,x));
   c=mix(c,pale,.35f*edge(.02f,.07f,x));
   c=c*(.95f+.10f*blot(s.x,s.y,s.z,.04f));
   return b.near?mix(c,black,edge(-.74f,-.92f,s.top)*edge(.01f,.04f,x)):c;
  };
  shell(b,skull,8,face,12,16);
  if(b.near){
   greyWolfSkin.take(b);
   for(int j=-1;j<=1;j+=2)for(int i=0;i<6;i++){
    const float e=rand1(i*5+77),v=-.20f+.07f*(i%3)+.03f*(i/3);
    greyWolfTuft((i<3?.14f:.33f)*(greyWolfSkin.n-1),j>0?v:.5f-v,-1,.080f*plush,b.close?.026f:.036f,.012f+.008f*e,-j*.03f,.92f+.12f*e,face);
   }
   // It nearly always smiles a little.
   HuskyHead h;h.hinge=at({.106f,0,-.068f},{.098f,0,-.065f});h.jaw=mix(.140f,.088f,pup);h.jawWide=mix(.070f*broad,.064f,pup);h.jawDeep=mix(.040f,.032f,pup);
   h.lips=black;h.chin=pale;
   huskyJaw(b,h,mx(huskySmile(b),.36f*(foldBody>0?0:(1-b.eat)*(1-b.rest))));
  }
  // Level eyes with a drooping outer corner look gentle.
  almond(b,look,mix(.0310f,.0325f,pup),rgb(0x432411),skin,mix(.92f,.89f,pup),.62f,-.22f);
  nose(plain,mix(.270f,.201f,pup),mix(-.014f,-.026f,pup),mix(.034f,.026f,pup),mix(.027f,.020f,pup),black);
  goldenRetrieverEar(b,at({.004f,.112f*broad,.078f},{.004f,.128f,.084f}),mix(.208f,.195f,pup),mix(.064f,.066f,pup),mix(gold,deep,.75f),mix(pale,rgb(0xb98468),.5f));
 }
 sexed(b,-.44f,.60f-low,.62f,pale*.9f);
}
}
