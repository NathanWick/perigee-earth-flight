#pragma once
// Jaguar. Barrel chest on short thick legs, a massive broad head carried level
// with the back, and big broken rosettes with small spots inside them.
#include "snow-leopard.h"
namespace beasts {
// One rosette on the skin in greyWolfSkin: a ring of n corners that breaks
// here and there, a darker middle, and small spots in it.
void jaguarRosette(float r,float i,float size,float tall,V ink,V rim,V fill,U seed,int n,int dots,float off){
 const GreyWolfSkin &s=greyWolfSkin;const float k=s.k;
 const V dr=s.at(r+.7f,i)-s.at(r-.7f,i),di=s.at(r,i+.03f)-s.at(r,i-.03f);
 const float L=1.4f*k/mx(.014f*k,root(dot(dr,dr))),A=.06f*k/mx(.010f*k,root(dot(di,di))),turn=TAU*rand1(seed);
 auto at=[&](float t,float e,V col){
  const float a=r+e*cos1(t)*L,b=i+e*tall*sin1(t)*A;const V o=s.out(a,b);
  return bead(s.at(a,b)+o*(k*off),sheen(o,col));
 };
 const Corner heart=at(0,0,fill);Corner last[3]={};
 for(int j=0;j<=n;j++){
  const int e=j%n;const float t=turn+TAU*(e+.35f*(rand1(seed+e*5+1)-.5f))/n,wide=size*(.88f+.26f*rand1(seed+e*7+2));
  const float in=wide*(rand1(seed+e*11+5)>.27f?.52f+.18f*rand1(seed+e*3+4):.92f);
  const Corner now[3]={at(t,wide,rim),at(t,in,ink),at(t,in,fill)};
  if(j){soft(last[1],now[0],last[0]);soft(last[1],now[1],now[0]);soft(heart,now[2],last[2]);}
  for(int q=0;q<3;q++)last[q]=now[q];
 }
 for(int j=0;j<dots;j++){
  const float t=turn+TAU*(j+.4f*rand1(seed+j+31))/dots,e=dots>1?size*.27f:size*.08f;
  snowleopardMark(r+e*cos1(t)*L,i+e*tall*sin1(t)*A,0.0080f+.003f*rand1(seed+j+41),.9f,0,ink,ink,t,4,off+.002f);
 }
}
// The skin of the trunk before it is sewn. The shoulder blade over the leg
// that carries the weight stands up, and sinks as that leg swings.
struct JaguarHide {const Beast *b;Dye coat;};
void jaguarSew(const void *own,bool a,bool c,bool d,bool e){
 const JaguarHide &h=*(const JaguarHide*)own;const Beast &b=*h.b;const Move &m=b.move;
 const float x=b.plan.fore.x+.02f,late=mix(-.32f,-.48f,m.trot);
 for(int r=0;r<sleeve.n;r++)for(int i=0;i<=sleeve.sides;i++){
  const Spot &s=sleeve.at[r][i];
  const float on=edge(.17f,.0f,ab(s.x-x))*edge(.30f,.72f,s.top)*edge(.10f,.45f,ab(s.side));
  sleeve.p[r][i]=sleeve.p[r][i]+axisZ*(on*(.012f+.028f*m.wave(1,late+(s.side>0?0:.5f))*(1-m.gallop)));
 }
 stitch(h.coat,a,c,d,e);
}
void draw109(const Call &a){
 const bool cub=a.self.young(),tom=a.self.male()&&!cub;
 Station body[]={
  {-.585f,.655f,.056f,.060f,.080f},{-.515f,.662f,.128f,.118f,.160f},{-.36f,.655f,.168f,.148f,.205f},{-.12f,.638f,.168f,.164f,.240f},
  {.12f,.628f,.184f,.182f,.254f},{.30f,.636f,.190f,.190f,.256f},{.42f,.668f,.174f,.174f,.224f},{.505f,.702f,.154f,.158f,.188f},{.575f,.732f,.142f,.140f,.156f}};
 Plan plan={body,6,9,
  {-.36f,.082f,.640f,.268f,.265f,.175f,.36f,{.108f,.088f,.056f,.050f,.052f},1.42f,.020f},
  {.275f,.100f,.610f,.250f,.248f,.142f,.0f,{.100f,.083f,.066f,.058f,.057f},1.38f,.026f},
  Way::Paw,.72f,.18f,.310f,1.0f,.14f};
 if(cub){
  // Short in the back, round in the belly, thick in the leg.
  const Station small[]={{-.47f,.655f,.055f,.060f,.080f},{-.41f,.662f,.124f,.112f,.155f},{-.28f,.654f,.156f,.144f,.212f},{-.08f,.642f,.164f,.160f,.236f},
   {.11f,.636f,.166f,.168f,.230f},{.24f,.645f,.160f,.168f,.216f},{.33f,.680f,.146f,.152f,.182f},{.395f,.725f,.132f,.134f,.150f},{.45f,.768f,.118f,.114f,.124f}};
  for(int i=0;i<9;i++)body[i]=small[i];
  plan.hind.x=-.28f;plan.fore.x=.20f;
 }else if(!tom)for(int i=3;i<9;i++)body[i].w*=.93f;
 Beast b=begin(109,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 // It stalks with its head below its shoulders.
 for(int i=6;i<9;i++){const float f=sq((i-5)/3.f)*b.move.go*(1-.5f*b.move.gallop);body[i].z-=.085f*f;body[i].x+=.022f*f;}
 const bool close=b.close,near=b.near;
 const V gold=cub?rgb(0xcf9c58):rgb(0xdba656),back=cub?rgb(0xa87a42):rgb(0xbb8338),cream=rgb(0xf8ecd6),ink=cub?rgb(0x2c2019):rgb(0x1e1511),rust=rgb(0x9a682c);
 const U who=encounter::identity(a.id);
 auto coat=[&](const Spot &s){
  const float n=blot(s.x,s.y,s.z,.13f)-.5f,neck=edge(.70f,.88f,s.u);
  V c=mix(gold,back,.70f*edge(.15f,1.f,s.top+.3f*n));
  return mix(c,cream,.95f*edge(mix(-.42f,-.25f,neck),mix(-.86f,-.75f,neck),s.top+.2f*n));
 };
 b.close=false;
 const JaguarHide own{&b,coat};
 hide(b,a.x,a.y,a.heading,a.id,Dye(&own,jaguarSew));
 greyWolfSkin.take(b);
 {
  const float last=greyWolfSkin.n-1.f,full=cub?1.10f:1.34f,off=b.far?.012f:.0065f;
  // Rows from the spine down to the belly, each set between the last.
  const float place[]={0,.092f,.178f,.262f,.336f,.420f},size[]={.030f,.047f,.054f,.048f,.027f,.026f};
  for(int j=-1;j<=1;j+=2)for(int row=0;row<(crowdLOD>1?3:b.far?4:near?6:5);row++){
   if(row==0&&j>0)continue;
   const float gap=(row==0?.088f:row<4?.120f:.088f)*(cub?.88f:1)*(crowdLOD>1?1.7f:1);
   for(int e=0;e<int(full/gap);e++){
    const U h=hash(who+U(e*37+row*101+(j+1)*577));const float r1=rand1(h),r2=rand1(h+3),r3=rand1(h+7);
    const float u=(.055f+gap*(e+.5f*(row&1)+.34f*(r1-.5f)))/full;
    if(u>.94f)break;
    // Under thigh and shoulder the leg carries its own.
    if(row>3&&(u<.30f||u>.54f&&u<.70f))continue;
    const bool neck=u>.75f;
    const float q=place[row]+.024f*(r3-.5f),big=size[row]*(.86f+.28f*r2)*(cub?.84f:1)*(crowdLOD>1?1.25f:1);
    if(row>0&&row<4&&!neck&&near)jaguarRosette(u*last,.25f-j*q,big,.92f,ink,mix(ink,rust,.25f),mix(gold,rust,.42f),h,close?r2<.4f?7:8:6,close?1+int(2.2f*r3):0,off);
    else snowleopardMark(u*last,.25f-j*q,row==0?big*1.45f:big*(neck&&row<4?.50f:row<4?.82f:1),row==0?.48f:.85f,!near&&!b.far&&row&&row<4&&!neck?.45f:0,mix(ink,rust,near?0:.2f),mix(ink,back,.28f),6*r1+j,near?5:4,off);
   }
  }
 }
 if(close)b.legSides=8;
 bool taken=false;
 auto limb=[&](const Spot &s,int,int j){
  if(!taken){
   // The top of the limb dives under the flank, so it comes out in a clean line.
   for(int r=0;r<sleeve.n;r++){
    const float in=sq(mx(0,1-sleeve.at[r][0].u/.23f));
    for(int e=0;e<=sleeve.sides;e++)sleeve.p[r][e]=sleeve.p[r][e]-axisY*(j*.045f*in);
   }
   greyWolfSkin.take(b);taken=true;
  }
  const V c=mix(gold,cream,.30f*edge(.45f,.95f,s.u));
  return mix(c,cream,.66f*edge(.0f,-.85f,s.side*j)*edge(.15f,.38f,s.u));
 };
 legs(b,coat,limb,[&](int i,int j,const Leg &l){
  const float outer=j>0?0:.5f;
  // Rosettes on the haunch, big solid spots below, small ones to the toes.
  auto spots=[&](int rows,int round,float from,float to,float size,int seed){
   const float last=greyWolfSkin.n-1.f;
   for(int q=0;q<rows;q++)for(int e=0;e<round;e++){
    const U h=hash(who+U(q*53+e*211+(i+1)*907+(j+1)*1301+seed));const float r1=rand1(h),r2=rand1(h+5);
    const float v=mix(from,to,(q+.33f*e+.25f*(r2-.5f))/rows),p=outer+j*((e-.5f*(round-1)+.5f*(q&1)-.25f)*.155f+.03f*(r1-.5f)),big=size*(1-.35f*q/rows)*(.85f+.3f*r2);
    if(q<(close?2:1)&&seed==0&&near&&i<0&&e<2)jaguarRosette(v*last,p,big*1.25f,.9f,ink,ink,mix(gold,rust,.42f),h,close?7:6,0,.006f);
    else snowleopardMark(v*last,p,big,.80f,0,ink,mix(ink,back,.25f),6*r1,close&&seed==0?5:4,b.far?.008f:.005f);
   }
  };
  spots(b.far?2:close?5:3,b.far?1:3,i>0?.17f:.13f,.95f,i>0?.027f:.032f,0);
  if(close){greyWolfSkin.take(b);spots(2,2,.12f,.85f,.016f,77);}
  taken=false;
  b.close=close;lionPaw(b,l,mix(gold,cream,.34f),ink,.97f);b.close=false;
 });
 b.close=close;
 // Bands sit on whole rings, so their edges stay where they are. Near the root
 // they are only saddles over the top.
 const int bands=cub?6:7,each=close&&!cub?3:2;
 snowleopardTail(b,cub?.46f:.62f,cub?.040f:.046f,cub?.034f:.038f,bands,[&](const Spot &s){
  const int ring0=int(s.u*bands*each+.5f),part=ring0%each;
  V c=mix(gold,cream,.85f*edge(.2f,-.6f,s.top));
  const float mark=part==0?0:mix(edge(-.1f,.5f,s.top),1,edge(.40f,.62f,s.u));
  return mix(c,ink,.94f*mx(mark,edge(.88f,.90f,s.u)));
 });
 {
  // A wide brow, heavy jaw muscles, a short deep muzzle.
  Head head(b);const float large=cub?1.28f:tom?1.29f:1.18f,whole=b.k;
  axisX=axisX*large;axisY=axisY*large;axisZ=axisZ*large;b.k*=large;
  Station skull[]={{-.100f,.0f,.090f,.082f,.094f},{-.045f,.012f,.140f,.108f,.124f},{.030f,.016f,.155f,.108f,.136f},{.090f,.004f,.141f,.090f,.132f},
   {.130f,-.014f,.113f,.068f,.117f},{.170f,-.026f,.103f,.057f,.108f},{.206f,-.032f,.095f,.050f,.101f},{.230f,-.037f,.064f,.033f,.078f}};
  if(cub)for(int i=4;i<8;i++)skull[i].x-=.007f*(i-3);
  const float tip=skull[7].x,ex=.119f,ey=.073f,ez=.034f;
  shell(b,skull,8,[&](const Spot &s){
   const float y=ab(s.y);
   V c=mix(gold,back,.55f*edge(.40f,.95f,s.top)*edge(.16f,.02f,s.x));
   // Pale over and under the eyes, on the lips, the jaw and the chin.
   c=mix(c,cream,.70f*edge(.075f,.040f,root(sq(s.x-ex)+sq(y-ey)+sq(s.z-ez)))*edge(.025f,.05f,y));
   c=mix(c,cream,.95f*edge(tip-.105f,tip-.060f,s.x)*edge(.45f,.02f,s.top));
   return mix(c,cream,.92f*edge(-.25f,-.62f,s.top));
  },13,14);
  greyWolfSkin.take(b);
  if(near){
   // Small spots on the brow, rows of them over the cheeks.
   const float last=greyWolfSkin.n-1.f;
   static constexpr float dots[][4]={{.52f,.030f,.009f,.7f},{.46f,.080f,.012f,.6f},{.41f,.028f,.012f,.7f},{.36f,.110f,.014f,.7f},{.32f,.055f,.013f,.8f},{.24f,.020f,.015f,.8f},{.22f,.105f,.016f,.7f},
    {.42f,.245f,.013f,.5f},{.36f,.300f,.015f,.5f},{.31f,.225f,.015f,.6f},{.25f,.290f,.016f,.6f},{.47f,.320f,.011f,.6f}};
   for(int j=-1;j<=1;j+=2)for(int i=0;i<12;i+=close?1:2){
    const float e=rand1(who+U(i*19+j+3));
    snowleopardMark((dots[i][0]+.025f*(e-.5f))*last,.25f-j*dots[i][1],dots[i][2]*(.85f+.35f*e),dots[i][3],0,ink,mix(ink,back,.25f),6*e,close?5:4,.003f);
   }
  }
  almond(b,{ex,ey,ez},cub?.036f:.032f,cub?rgb(0x8fa9a0):rgb(0xdcae3c),mix(gold,cream,.35f),.80f,cub?.50f:.42f,.10f);
  if(close)line(b,{ex+.022f,ey-.018f,ez-.012f},{ex+.040f,ey-.022f,ez-.032f},.0050f,ink);
  const V leather=rgb(0x9a6257);
  oval(pos(tip-.002f,0,-.021f),{.025f,.040f,.022f},leather,close?7:5);
  if(near)for(int j=-1;j<=1;j+=2)rod(pos(tip+.006f,j*.020f,-.029f),pos(tip+.018f,j*.017f,-.028f),b.k*.0085f,b.k*.006f,ink,4);
  const V lips[]={{tip+.013f,.0015f,-.038f},{tip+.015f,.002f,-.078f},{tip+.003f,.043f,-.094f},{tip-.030f,.074f,-.090f},{tip-.078f,.092f,-.070f}};
  if(near)for(int i=0;i<4;i++)line(b,lips[i],lips[i+1],i>2?.0065f:.0042f,ink);
  whiskers(b,tip-.022f,.072f,-.058f,.14f,rgb(0xfffaf0));
  // Small round ears, black behind with a pale spot.
  const V foot={-.018f,.098f,.072f},top={-.030f,.144f,cub?.142f:.134f};const float wide=cub?.050f:.043f;
  lionEar(b,foot,top,wide,ink,rgb(0xe8cda2));
  if(near)for(int j=-1;j<=1;j+=2){
   const float tw=b.idle.twitch(j)*wide;
   const V p=pos(foot.x,j*foot.y,foot.z),q=pos(top.x-.03f*b.move.gallop-.12f*tw,j*(top.y+.3f*tw),top.z-.1f*tw),f=norm(q-p);
   V face=norm(axisX*.84f+axisY*(j*.52f));face=norm(face-f*dot(face,f));
   const V X=axisX,Y=axisY,Z=axisZ;axisX=face*b.k;axisY=cross(f,face)*b.k;axisZ=f*b.k;
   oval(mix(p,q,.58f)-face*(b.k*wide*.62f),{wide*.14f,wide*.46f,wide*.36f},cream,5);
   axisX=X;axisY=Y;axisZ=Z;
  }
  b.k=whole;
 }
 sexed(b,-.455f,.525f,.55f,mix(gold,cream,.5f));
}
}
