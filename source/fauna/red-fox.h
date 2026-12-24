#pragma once
#include "grey-wolf.h"
// Red fox. A long light body on thin black-stockinged legs, large ears, a
// narrow muzzle, and a brush nearly as long as the trunk.
namespace beasts {
// Slanting almond eyes in one smooth dome on the skull that greyWolfSkin holds:
// pupil, iris, dark rim. A blink squeezes them to a line in the fur.
// x is the place along the head, turn how far round it, r half the iris height.
void redFoxEyes(const Beast &b,float x,float turn,float r,V iris,V rim){
 const GreyWolfSkin &m=greyWolfSkin;const float k=b.k;
 const float open=foldBody>0?.10f:mn(b.idle.blink,1-.85f*sm(.75f,1,b.rest)*sm(.2f,.6f,sin1(T*.21f+TAU*b.idle.seed))),h=mx(.07f,open);
 float row=1;while(row<m.n-2&&m.place(row+1,0).x<x)row+=1;
 {const float x0=m.place(row,0).x,x1=m.place(row+1,0).x;row+=sat((x-x0)/mx(.001f,x1-x0));}
 const int n=b.close?12:10;
 for(int j=-1;j<=1;j+=2){
  const float p=j>0?turn:.5f-turn;
  const V out=norm(m.out(row,p)+norm(axisX)*.25f),up=norm(axisZ);
  const V d1=m.at(row+.5f,p)-m.at(row-.5f,p),d2=m.at(row,p+.04f)-m.at(row,p-.04f);
  const float ringLong=root(dot(d1,d1))/k,turnLong=root(dot(d2,d2))/(.08f*k);
  // u ahead, v up, in eye sizes. It follows the skull, so no corner sinks in.
  auto place=[&](float u,float v,float lift){
   v=v*h-.10f*u;const float a=row+u*r/ringLong,e=p+j*v*r/turnLong,d=u*u+v*v;
   return m.at(a,e)+m.out(a,e)*(k*r*(.09f+lift+.26f*mx(0,1-.45f*d)*(.3f+.7f*h)));
  };
  auto dot3=[&](float u,float v,float w,float t,float lift,V col,int q){
   const Corner mid=bead(place(u,v,lift),sheen(out*.4f+up*.75f,col));Corner last={};
   for(int i=0;i<=q;i++){const float a=TAU*(i%q)/q;const Corner e=bead(place(u+w*cos1(a),v+t*sin1(a),lift),sheen(out*.4f+up*.75f,col));if(i)soft(mid,last,e);last=e;}
  };
  const V ink=rgb(0x0b0809);
  dot3(0,0,.52f,.56f,0,ink,n);
  static constexpr float W[]={.52f,.57f,1.06f,1.12f,1.68f},H[]={.56f,.60f,.76f,.81f,.98f};
  Corner prev[5],cur[5];
  for(int i=0;i<=n;i++){
   const float a=TAU*(i%n)/n,co=cos1(a),si=sin1(a);
   // Light falls into the lower half of an iris, the lid shades the upper.
   const V tint=iris*(1.02f-.30f*si);
   for(int e=0;e<5;e++){
    const float sharp=e==4?1-.22f*co*co:1; // Pointed corners.
    cur[e]=bead(place(W[e]*co,H[e]*si*sharp,0),sheen(out*.4f+up*.75f,e==0?ink:e<3?tint*(e==2?.70f:1):rim));
   }
   if(i)for(int e=0;e<4;e++){soft(prev[e],prev[e+1],cur[e]);soft(prev[e+1],cur[e+1],cur[e]);}
   for(int e=0;e<5;e++)prev[e]=cur[e];
  }
  const float seen=open>.35f?1.f:.001f; // A closed eye keeps its glint at no size.
  dot3(.28f,.30f,.25f*seen,.20f*seen,.07f*seen,rgb(0xffffff),7);if(b.close)dot3(-.30f,-.40f,.10f*seen,.10f*seen,.06f*seen,rgb(0xdfe9f4),5);
 }
}
void draw3(const Call &a){
 // 1 for a kit, 0 once it has its grown shape.
 const float kit=1-sm(.10f,.34f,a.self.age),heft=mix(a.self.male()?1.f:.92f,.90f,kit);
 static constexpr Station grown[]={
  {-.56f,.612f,.050f,.048f,.058f},{-.49f,.620f,.090f,.094f,.104f},{-.35f,.624f,.101f,.106f,.114f},{-.12f,.622f,.093f,.103f,.099f},
  {.09f,.614f,.101f,.113f,.134f},{.275f,.617f,.103f,.120f,.156f},
  {.355f,.648f,.106f,.114f,.156f},{.420f,.692f,.104f,.106f,.144f},{.485f,.740f,.095f,.092f,.120f},{.545f,.780f,.079f,.070f,.090f}};
 const float low=.165f*kit;
 Station body[10];
 for(int i=0;i<10;i++){
  body[i]=grown[i];body[i].z-=low;
  const float n=i>5?1:i==5?.5f:0,f=mix(1,heft,n);
  body[i].w*=f*(1+.22f*kit);body[i].up*=f*(1+.06f*kit);body[i].down*=f*(1+.04f*kit-.10f*kit*n);
  body[i].x=body[i].x*(1-.29f*kit)-.01f*kit*n;
 }
 const float hs=(.63f-low)/.63f,fs=(.59f-low)/.59f,bone=1+.30f*kit;
 Plan plan={body,6,10,
  {-.385f*(1-.29f*kit),.054f,.63f-low,.250f*hs,.268f*hs,.177f*hs,.25f,{.059f,.037f*bone,.0215f*bone,.0180f*bone,.0215f*bone},1.62f},
  {.225f*(1-.32f*kit),.056f,.59f-low,.215f*fs,.250f*fs,.135f*fs,0,{.048f,.030f*bone,.0220f*bone,.0185f*bone,.0215f*bone},1.62f},
  Way::Paw,.85f,.22f,mix(.240f,.185f,kit),.95f};
 Beast b=begin(3,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 // Trotting, a fox lowers its head to the line of its back.
 for(int i=6;i<10;i++){const float f=sq((i-5)*.25f);body[i].z-=.075f*f*b.move.go;body[i].x+=.022f*f*b.move.go;}
 if(b.far){plan.hind.r[0]*=.80f;plan.hind.y*=.9f;plan.fore.r[0]*=.75f;plan.fore.y*=.75f;}
 // Lying, haunch and shoulder are drawn as one bulge each, below.
 plan.hind.r[0]*=1-.35f*b.rest;plan.fore.r[0]*=1-.35f*b.rest;plan.fore.r[1]*=1-.10f*b.rest;plan.hind.y*=1-.75f*b.rest;plan.fore.y*=1-.35f*b.rest;
 // A kit's first coat is a duller sandy brown.
 const V red=mix(rgb(0xc4622a),rgb(0xa06a42),.65f*kit),deep=mix(rgb(0x9c421c),rgb(0x7d5238),.65f*kit),
  gold=mix(rgb(0xd28a4c),rgb(0xb08a62),.6f*kit),white=mix(rgb(0xe9e0d2),rgb(0xd5c5ac),.5f*kit),black=rgb(0x211a1b),
  sock=mix(black,rgb(0x3b2c28),.6f*kit);
 auto coat=[&](const Spot &s){
  // Deepest red along the back and over the shoulders, white underneath.
  const float n=.45f*(blot(s.x*.6f,s.y,s.z,.07f)-.5f);
  V c=mix(red,deep,.75f*edge(.35f,.95f,s.top+n));
  c=mix(c,gold,.55f*edge(.20f,-.45f,s.top+n));
  c=mix(c,white,edge(-.62f,-.90f,s.top+n*.5f));
  // The white bib runs from the chin down between the forelegs.
  c=mix(c,white,edge(.24f,.40f,s.x+low*.4f)*edge(-.12f,-.52f,s.top+.5f*n));
  return c*(.90f+.20f*blot(s.x*.5f,s.y,s.z,.05f,3));
 };
 hide(b,a.x,a.y,a.heading,a.id,coat);
 if(b.near){
  greyWolfSkin.take(b);const float last=greyWolfSkin.n-1.f,fluff=1-.30f*kit;
  // A soft bib and collar, close to the body, then a little guard hair.
  const int rows=b.close?5:3,round=b.close?9:7;
  for(int j=0;j<rows;j++)for(int i=0;i<round;i++){
   const float u=mix(.72f,.985f,float(j)/(rows-1)),q=(i+.5f*(j&1))/round,e=rand1(j*31+i*7+5);
   if(kit>.3f&&q>.1f&&q<.4f)continue; // Its short nape folds too sharply for them.
   const float under=.5f-.5f*sin1(TAU*q);
   greyWolfTuft(u*last,q,-1,(.080f+.025f*e+.020f*under)*fluff*heft,b.close?.029f:.042f,(.007f+.007f*e+.010f*under)*heft,(e-.5f)*.03f,.94f+.12f*rand1(j*17+i*13+3),coat);
  }
  const int lines=b.close?4:3,across=b.close?4:3;
  for(int j=0;j<lines;j++)for(int i=0;i<across;i++){
   const float e=rand1(j*23+i*11+91),u=mix(.10f,.66f,(j+.4f*(e-.5f))/(lines-1)),q=.25f+((i+.5f*(j&1)+.25f)/across-.5f)*.70f;
   greyWolfTuft(u*last,q,-1,(.085f+.035f*e)*fluff,b.close?.024f:.040f,.004f+.004f*e+.005f*kit,(e-.5f)*.03f,.95f+.10f*rand1(j*19+i*5+7),coat);
  }
 }
 bool taken=false;
 auto limb=[&](const Spot &s,int i,int){
  if(b.near&&!taken){greyWolfSkin.take(b);taken=true;}
  V c=mix(red,gold,.35f*edge(.1f,.4f,s.u));
  c=mix(c,white,.45f*edge(-.1f,-.8f,s.top)*edge(.30f,.45f,s.u)*(i>0?.4f:1));
  // Black in front to the elbow, behind to the hock and up the shin.
  const float up=i>0?.44f-.06f*s.top:.60f-.10f*s.top;
  c=mix(c,sock,edge(up,up+.15f,s.u));
  return c*(.93f+.14f*blot(s.x,s.y,s.z,.05f,3));
 };
 legs(b,coat,limb,[&](int i,int j,const Leg &l){
  // Black toes on black feet: the plain paw is enough.
  Beast plain=b;plain.close=false;greyWolfPaw(plain,l,sock,black);
  if(b.close&&b.rest<.3f){
   auto paint=[&](const Spot &s){return limb(s,i,j);};
   const int h=greyWolfSkin.n-2,rows=2;
   for(int q=0;q<rows;q++)for(int e=0;e<2;e++){
    const float v=rand1(q*7+e*15+i+23),out=(e+.5f*(q&1))*.20f-.30f;
    greyWolfTuft(mix(.12f,i>0?.34f:.46f,float(q)/(rows-1))*h+.4f*v,j>0?out:.5f-out,1,(i>0?.055f:.075f),.018f,.004f+.005f*v+(e?0:.005f),0,.96f+.08f*v,paint);
   }
  }
  taken=false;
 });
 if(b.rest>.02f)for(int j=-1;j<=1;j+=2){
  const float g=b.rest;
  oval(trunk(b,plan.hind.x+.045f,.585f-low)+axisY*(j*.088f),{.140f*g,.070f*g,.108f*g},mix(red,deep,.20f),b.close?11:7);
  oval(trunk(b,plan.fore.x-.045f,.572f-low)+axisY*(j*.072f),{.105f*g,.058f*g,.092f*g},mix(red,deep,.20f),b.close?10:6);
 }
 auto brush=[&](const Spot &s){
  V c=mix(mix(red,deep,.75f*edge(-.1f,.8f,s.top)),gold,.6f*edge(.1f,-.7f,s.top));
  // Black-tipped hairs darken the outer half before the white tip.
  c=mix(c,black,.38f*edge(.30f,.62f,s.u)*edge(-.9f,.5f,s.top));
  return mix(c,white*1.05f,b.far?edge(.60f,.76f,s.u):edge(.69f,.76f,s.u));
 };
 // Level behind the back at every pace, and streaming in a gallop.
 tail(b,{mix(.70f,.36f,kit),-.62f+.30f*b.move.trot+.12f*b.move.gallop,.52f-.25f*b.move.gallop,.034f,mix(.108f,.070f,kit),.20f,.14f,1.5f},brush);
 if(b.near){
  greyWolfSkin.take(b);const float last=greyWolfSkin.n-1.f;
  const int rows=b.close?5:3,round=b.close?6:5;
  for(int j=0;j<rows;j++)for(int i=0;i<round;i++){
   const float u=mix(.14f,.80f,float(j)/(rows-1)),e=rand1(j*13+i*29+41);
   greyWolfTuft(u*last,(i+.5f*(j&1))/round,1,(.095f+.035f*e)*(1-.4f*kit),b.close?.034f:.046f,(.008f+.009f*e)*(1-.3f*kit),(e-.5f)*.06f,.94f+.12f*rand1(j*7+i*3+61),brush);
  }
 }
 {
  Head head(b);
  // Broad cheeks, a gentle stop and a fine pointed muzzle. A kit has a round
  // skull and a short snub one.
  static constexpr Station fox[]={{-.080f,.0f,.062f,.058f,.068f},{-.022f,.012f,.104f,.077f,.088f},{.034f,.010f,.101f,.071f,.088f},{.080f,-.008f,.068f,.050f,.066f},{.118f,-.024f,.043f,.036f,.045f},{.168f,-.033f,.034f,.030f,.036f},{.212f,-.038f,.027f,.025f,.029f},{.232f,-.040f,.019f,.018f,.021f}};
  static constexpr Station cub[]={{-.095f,.002f,.080f,.074f,.082f},{-.032f,.018f,.126f,.104f,.108f},{.032f,.018f,.128f,.099f,.110f},{.078f,-.006f,.094f,.066f,.086f},{.106f,-.030f,.058f,.041f,.056f},{.134f,-.040f,.044f,.032f,.041f},{.154f,-.043f,.035f,.027f,.033f},{.165f,-.044f,.024f,.019f,.023f}};
  Station skull[8];const float broad=mix(a.self.male()?1.f:.94f,1,kit),big=1.12f;
  for(int i=0;i<8;i++){
   const Station &p=fox[i],&q=cub[i];
   skull[i]={mix(p.x,big*q.x,kit),mix(p.z,big*q.z,kit),mix(p.w*broad,big*q.w,kit),mix(p.up,big*q.up,kit),mix(p.down,big*q.down,kit)};
  }
  auto at=[&](V p,V q){return mix(p,q*big,kit);};
  const float reach=mix(1,.80f,kit);
  auto face=[&](const Spot &s){
   const float x=s.x/reach;
   V c=mix(red,deep,.45f*edge(.3f,.95f,s.top)*edge(.12f,.02f,x));
   c=mix(c,gold,.35f*edge(.08f,.14f,x));
   // A dark smudge from the eye down the side of the muzzle.
   c=mix(c,black,.60f*edge(.092f,.115f,x)*edge(.190f,.150f,x)*edge(.36f,.08f,ab(s.top-.30f)));
   // White lips, chin and cheeks.
   c=mix(c,white*1.06f,edge(.10f,-.20f,s.top+.12f-1.1f*mn(0,x-.03f)));
   return c*(.95f+.10f*blot(s.x,s.y,s.z,.04f));
  };
  shell(b,skull,8,face,14,12);
  if(b.near){
   greyWolfSkin.take(b);
   // Dark lips, on the muzzle's own skin from the chin to the cheek.
   const GreyWolfSkin &m=greyWolfSkin;const int steps=b.close?7:4;
   for(int j=-1;j<=1;j+=2){
    Corner A,B;
    for(int i=0;i<=steps;i++){
     const float u=float(i)/steps,r=mix(.985f,mix(.63f,.67f,kit),u)*(m.n-1),down=-.088f+.024f*sm(.7f,1,u),wide=.011f*(1-.75f*u);
     const float p=j>0?down:.5f-down,q=j>0?down-wide:.5f-down+wide;
     const Corner C=bead(m.at(r,p)+m.out(r,p)*(b.k*.0018f),sheen(m.out(r,p),black)),D=bead(m.at(r,q)+m.out(r,q)*(b.k*.0018f),sheen(m.out(r,q),black));
     if(i){soft(A,B,C);soft(B,D,C);}
     A=C;B=D;
    }
   }
   // White cheek fur flares out to the sides.
   const float last=m.n-1.f;const int rows=2,each=3;
   for(int j=-1;j<=1;j+=2)for(int r=0;r<rows;r++)for(int i=0;i<each;i++){
    const float e=rand1(r*9+i*5+77),v=mix(-.20f,.05f,(i+.4f*(r&1))/(each-.6f)),q=j>0?v:.5f-v;
    greyWolfTuft(mix(.14f,.38f,float(r)/(rows-1))*last,q,-1,(.066f+.022f*e)*(1-.25f*kit),b.close?.021f:.028f,(.018f+.010f*e)*(1-.2f*kit),-j*.03f,.95f+.08f*e,face);
   }
  }
  const V look=at({.077f,.050f*broad,.020f},{.086f,.061f,.012f});
  if(b.near)redFoxEyes(b,look.x,mix(.092f,.055f,kit),mix(.0205f,.0275f,kit),mix(rgb(0xc98a2c),rgb(0x5c7389),kit),black);
  else eye(b,look.x,look.y,look.z,mix(.0225f,.0295f,kit),mix(rgb(0xc98a2e),rgb(0x7389a0),kit),red,mix(.62f,.85f,kit),mix(.89f,.86f,kit),mix(.52f,.64f,kit));
  nose(b,mix(.233f,.186f,kit),mix(-.026f,-.036f,kit),mix(.0190f,.0185f,kit),mix(.0165f,.0158f,kit),black);
  whiskers(b,mix(.185f,.155f,kit),mix(.030f,.043f,kit),mix(-.040f,-.052f,kit),.085f*(1-.4f*kit),black,2);
  greyWolfEar(b,at({-.016f,.056f,.050f},{-.018f,.080f,.066f}),at({-.028f,.098f,.196f},{-.030f,.122f,.158f}),mix(.056f,.050f,kit),black,mix(white,gold,.60f)*1.12f,.80f);
 }
 sexed(b,-.50f,.53f-low,.55f,red);
}
}
