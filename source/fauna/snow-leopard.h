#pragma once
// Snow leopard. Long and low, deep in the fur, with a short muzzle, wide paws
// and a tail as long as its body. The rosettes lie on the skin that was drawn
// last, so they bend with it. snowleopardMark can spot any other cat.
#include "grey-wolf.h"
#include "lion.h"
#include "tabby-cat.h"
namespace beasts {
// One mark on the skin in greyWolfSkin, at ring r and place i around it. size
// is its half length, tall its height as a part of that. hollow is the size of
// the open middle, 0 for a solid spot.
void snowleopardMark(float r,float i,float size,float tall,float hollow,V ink,V rim,float seed,int n,float off=.004f){
 const GreyWolfSkin &s=greyWolfSkin;const float k=s.k;
 const V dr=s.at(r+.7f,i)-s.at(r-.7f,i),di=s.at(r,i+.03f)-s.at(r,i-.03f);
 const float L=1.4f*k/mx(.014f*k,root(dot(dr,dr))),A=.06f*k/mx(.010f*k,root(dot(di,di)));
 const V o=s.out(r,i);
 auto at=[&](float t,float e,V col){
  const float a=r+e*cos1(t)*L,b=i+e*tall*sin1(t)*A;
  return bead(s.at(a,b)+o*(k*off),sheen(s.out(a,b),col));
 };
 Corner heart=bead(s.at(r,i)+o*(k*off),sheen(o,ink)),last[2]={};
 for(int j=0;j<=n;j++){
  const float t=TAU*(j%n)/n+seed*.7f,wob=1+.16f*sin1(2*t+seed*5)+.09f*sin1(3*t+seed*11);
  Corner now[2]={at(t,size*wob,rim),{}};
  // The ring is thick on one side and nearly breaks on the other.
  if(hollow>0)now[1]=at(t,size*wob*hollow*(1+.24f*sin1(t+seed*9)),ink);
  if(j){
   if(hollow>0){soft(last[1],now[0],last[0]);soft(last[1],now[1],now[0]);}
   else soft(heart,now[0],last[0]);
  }
  last[0]=now[0];last[1]=now[1];
 }
}
// The tail: thick to its round end, ringed with dark bands that stay open
// below. It hangs in a long curve with the tip turned up, streams out behind in
// a run and lies round the body at rest.
ONE_COPY void snowleopardTail(const Beast &b,float len,float r0,float r1,int bands,Dye paint){
 const Station &s=b.plan.body[1];const float k=b.k;const Move &m=b.move;
 const int each=b.close?3:2,n=bands*each+1;V c[40];float r[40];
 const float time=T*.95f+TAU*b.idle.seed,run=m.gallop;
 c[0]=trunk(b,s.x+.02f,s.z+s.up-r0*1.10f);r[0]=r0*1.05f;
 for(int i=1;i<n;i++){
  const float u=float(i)/(n-1),v=(i-.5f)/(n-1);
  const float hang=-.30f-.62f*sm(0,.25f,v)+.80f*sm(.30f,.72f,v)+.75f*sm(.70f,1.f,v)+.05f*sin1(time*.8f-3*v)+.09f*m.wave(2,-.45f*v);
  const float fly=.16f-.26f*sm(.1f,.5f,v)+.42f*sm(.5f,1.f,v)+.24f*m.wave(1,-.4f*v);
  float a=mix(hang,fly,run),w=(.08f+.34f*sq(v))*sin1(time-2.4f*v)*(1-.6f*run)+.20f*m.wave(1,-.40f*v)*(.3f+v);
  if(b.rest>0){a=mix(a,-1.05f*sm(.45f,.0f,v),b.rest);w=mix(w,(b.idle.seed>.5f?1:-1)*2.60f*sm(.10f,.95f,v)+.08f*sin1(time)*sm(.8f,1,v),b.rest);}
  if(foldBody>0){a=mix(a,-.22f,foldBody);w=mix(w,.45f*v,foldBody);}
  r[i]=mix(r0,r1,sm(0,.40f,u))*root(mx(.12f,1-sq(sq(mx(0,u-.70f)/.30f))));
  c[i]=c[i-1]+(axisX*(-cos1(a)*cos1(w))+axisY*(sin1(w)*cos1(a))+axisZ*sin1(a))*(len/(n-1));
  if(!foldBody){const float under=dot(c[i]-origin,axisZ)/dot(axisZ,axisZ)-r[i];if(under<0)c[i]=c[i]-axisZ*under;}
 }
 hose(c,r,n,paint,b.close?8:5);
}
void draw107(const Call &a){
 const bool cub=a.self.young(),tom=a.self.male()&&!cub;const float heft=tom?1.f:cub?1.f:.95f;
 Station body[]={
  {-.60f,.602f,.052f,.056f,.075f},{-.53f,.610f,.116f,.108f,.145f},{-.37f,.603f,.150f,.137f,.190f},{-.12f,.588f,.146f,.152f,.205f},
  {.13f,.582f,.152f,.158f,.205f},{.31f,.592f,.150f,.158f,.205f},{.42f,.628f,.137f,.146f,.182f},{.505f,.680f,.128f,.136f,.160f},{.575f,.728f,.118f,.118f,.132f}};
 Plan plan={body,6,9,
  {-.37f,.074f,.600f,.250f,.250f,.165f,.36f,{.094f,.070f,.048f,.045f,.056f},1.80f,.016f},
  {.27f,.080f,.575f,.235f,.235f,.135f,.0f,{.084f,.066f,.056f,.053f,.062f},1.60f,.022f},
  Way::Paw,.95f,.16f,.285f,1.0f,.10f};
 if(cub){
  // Short in the back, round in the belly, thick in the leg.
  const Station small[]={{-.47f,.602f,.055f,.060f,.080f},{-.41f,.610f,.120f,.108f,.150f},{-.28f,.602f,.148f,.136f,.200f},{-.08f,.590f,.154f,.150f,.222f},
   {.11f,.585f,.154f,.154f,.215f},{.24f,.595f,.146f,.154f,.200f},{.33f,.632f,.132f,.138f,.168f},{.395f,.682f,.120f,.122f,.136f},{.45f,.730f,.108f,.104f,.112f}};
  for(int i=0;i<9;i++)body[i]=small[i];
  plan.hind.x=-.28f;plan.fore.x=.20f;plan.headLength=.30f;
  for(int i=1;i<5;i++){plan.hind.r[i]*=1.06f;plan.fore.r[i]*=1.06f;}
 }else for(int i=4;i<9;i++)body[i].w*=heft;
 Beast b=begin(107,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 // It walks with its head low, near the line of its back.
 for(int i=6;i<9;i++){const float f=sq((i-5)/3.f);body[i].z-=.070f*f*b.move.go;body[i].x+=.020f*f*b.move.go;}
 if(b.far){plan.hind.r[0]*=.72f;plan.hind.y*=.85f;plan.fore.r[0]*=.70f;plan.fore.y*=.75f;}
 const bool wasClose=b.close;
 const V smoke=cub?rgb(0xada79d):rgb(0xaeaaa2),back=cub?rgb(0x8c867e):rgb(0x918d87),white=rgb(0xf1eee6),ink=rgb(0x35322f),soot=rgb(0x55504a);
 const U who=encounter::identity(a.id);
 auto coat=[&](const Spot &s){
  const float n=blot(s.x,s.y,s.z,.12f)-.5f;
  V c=mix(smoke,back,.75f*edge(.25f,1.f,s.top+.4f*n));
  c=mix(c,white,.95f*edge(-.15f,-.75f,s.top+.3f*n));
  c=mix(c,white,.55f*edge(.70f,.90f,s.u)*edge(.35f,-.25f,s.top));
  return c*(.94f+.12f*blot(s.x,s.y,s.z,.06f,3));
 };
 // The marks and the fur hide the coarser skin.
 b.close=false;hide(b,a.x,a.y,a.heading,a.id,coat);b.close=wasClose;
 greyWolfSkin.take(b);
 {
  const float last=greyWolfSkin.n-1.f,full=cub?1.06f:1.32f,off=b.far?.012f:.006f;
  const int n=b.close?6:b.near?5:4;
  // Rows from the spine down to the belly, each set between the last.
  const float place[]={0,.095f,.160f,.225f,.290f},size[]={.032f,.040f,.044f,.041f,.034f};
  const float gap=(cub?.092f:.102f)*(crowdLOD>1?1.6f:1);const int most=int(.94f*full/gap);
  for(int j=-1;j<=1;j+=2)for(int row=0;row<(b.far?3:b.close?5:4);row++)for(int e=0;e<most;e++){
   const U h=hash(who+U(e*37+row*101+(j+1)*577));const float r1=rand1(h),r2=rand1(h+3),r3=rand1(h+7);
   const float u=(.055f*full+gap*(e+.5f*(row&1)+.30f*(r1-.5f)))/full;
   if(u>(b.close?.95f:b.near?.86f:.74f))continue;
   // Hidden under thigh and shoulder: the leg carries its own there.
   if(row>3&&(u<.30f||u>.54f))continue;
   if(row==0&&j>0)continue; // One row on the spine.
   const bool neck=u>.70f,solid=neck||row==0||row==4||!b.near||!b.close&&row==3;
   const float big=size[row]*(neck?.62f:1)*(.86f+.28f*r2)*(cub?.86f:1)*(b.near?1:1.05f),q=place[row]+.022f*(r3-.5f);
   const V dark=mix(ink,soot,(row==4?.8f:.35f*r2)+(b.near?0:.35f));
   snowleopardMark(u*last,.25f-j*q,big*(row==0?1.30f:1.1f),row==0?.62f:.86f,solid?0:.54f,dark,mix(dark,back,solid?.42f:.30f),6*r1+j,solid&&b.close?6:solid?4:n,off);
  }
 }
 if(b.close){
  // Long hair on the chest and throat, and a fringe under the belly.
  const float last=greyWolfSkin.n-1.f,fluff=cub?.75f:1.f;
  const int rows=4,round=8;
  for(int j=0;j<rows;j++)for(int i=0;i<round;i++){
   const float e=rand1(j*31+i*7+5),q=.75f+((i+.5f*(j&1)+.25f)/round-.5f)*.56f;
   greyWolfTuft(mix(.76f,.985f,float(j)/(rows-1))*last,q,-1,(.095f+.035f*e)*fluff,.028f,(.012f+.014f*e)*fluff,(e-.5f)*.03f,.95f+.10f*rand1(j*17+i*13+3),coat);
  }
  const int line=6;
  for(int j=-1;j<=1;j+=2)for(int i=0;i<line;i++){
   const float e=rand1(i*23+91+j);
   greyWolfTuft(mix(.16f,.66f,(i+.5f*e)/line)*last,.75f+j*(.05f+.06f*e),-1,(.085f+.03f*e)*fluff,.026f,(.020f+.014f*e)*(1-b.rest),0,.97f,coat);
  }
  // The coat of the flank hangs over the top of each leg.
  for(int j=-1;j<=1;j+=2)for(int i=0;i<12;i++){
   const int each=6;const bool hind=i<each;const float v=(i%each+.5f)/each,e=rand1(i*41+j+19);
   greyWolfTuft((hind?mix(.17f,.33f,v):mix(.55f,.70f,v))*last,.75f+j*(.285f-.06f*sq(2*v-1)+.012f*e),-1,.040f,.036f,.016f+.006f*e,-j*(.085f+.02f*e),1,[&](const Spot &s){Spot q=s;q.top=mx(-.22f,q.top);return coat(q);});
  }
 }
 // Fewer rows down the leg, more corners round it.
 b.close=false;if(wasClose)b.legSides=8;
 bool taken=false;
 auto limb=[&](const Spot &s,int,int){
  if(!taken){greyWolfSkin.take(b);taken=true;}
  V c=mix(smoke,white,.30f*edge(.25f,.8f,s.u));
  return mix(c,white,.75f*edge(.1f,-.9f,s.top)*edge(.15f,.4f,s.u));
 };
 legs(b,coat,limb,[&](int i,int j,const Leg &l){
  // Outer side of thigh and forearm, then small spots down to the toes.
  const float outer=j>0?0:.5f,fwd=float(j);
  auto spots=[&](int rows,float from,float to,float size,float open0,float wide,int seed){
   const float last=greyWolfSkin.n-1.f;
   for(int q=0;q<rows;q++)for(int e=0;e<(wide>0?3:2);e++){
    const U h=hash(who+U(q*53+e*211+(i+1)*907+(j+1)*1301+seed));const float r1=rand1(h),r2=rand1(h+5);
    const float v=mix(from,to,(q+.33f*e)/rows),around=wide>0?(e-1+.5f*(q&1)-.25f)*wide:(e-.5f)*.20f;
    const float big=size*(1-.25f*q/rows)*(.92f+.3f*r2);const bool hollow=b.near&&q<(wasClose?2:1)&&open0>0;
    snowleopardMark(v*last,outer+fwd*(around+.03f*(r1-.5f)),big,.85f,hollow?open0:0,mix(ink,soot,.3f*r1+(b.near?.0f:.35f)),mix(soot,back,.40f),6*r1,b.close||wasClose?6:hollow?5:4,b.far?.008f:.005f);
   }
  };
  spots(b.far?1:wasClose?4:2,i>0?.24f:.22f,.95f,i>0?.029f:.034f,.50f,.15f,0);
  if(wasClose){greyWolfSkin.take(b);spots(2,.15f,.70f,.016f,0,0,77);}
  taken=false;
  b.close=wasClose;lionPaw(b,l,mix(smoke,white,.42f),soot,1.02f);b.close=false;
 });
 b.close=wasClose;
 // Bands sit on whole rings, so their edges stay where they are.
 const int bands=cub?7:9,each=b.close?3:2;
 auto brush=[&](const Spot &s){
  const float v=s.u*bands;const int ring0=int(v*each+.5f),part=ring0%each,band=ring0/each;
  const float under=edge(-.75f,-.15f,s.top+.15f*(band&1));
  V c=mix(smoke,white,.8f*edge(.2f,-.6f,s.top));
  const float mark=part==0?0:mix(under,1,edge(.75f,.95f,s.u));
  return mix(c,mix(soot,ink,s.u),(b.far?.8f:.92f)*mx(mark,edge(.955f,.975f,s.u)));
 };
 snowleopardTail(b,cub?.70f:1.04f,cub?.044f:.050f,cub?.056f:.068f,bands,brush);
 if(b.close){
  greyWolfSkin.take(b);
  // Each dark band ends in fur that lies over the pale one behind it.
  const int round=3;
  for(int j=0;j<bands-1;j++)for(int i=0;i<round;i++){
   const float e=rand1(j*13+i*29+41);
   greyWolfTuft(float(j*each+each-1),(i+.5f*(j&1))/round,1,.046f+.016f*e,.026f,.012f+.010f*e,(e-.5f)*.05f,1,brush);
  }
 }
 {
  // A high round brow, a short broad muzzle and a deep chin.
  Head head(b);const float large=cub?1.26f:tom?1.10f:1.05f,whole=b.k;
  axisX=axisX*large;axisY=axisY*large;axisZ=axisZ*large;b.k*=large;
  Station skull[]={{-.100f,.0f,.078f,.076f,.086f},{-.045f,.014f,.124f,.104f,.118f},{.030f,.020f,.138f,.108f,.126f},{.085f,.010f,.126f,.092f,.120f},{.125f,-.010f,.103f,.069f,.106f},{.163f,-.027f,.083f,.052f,.089f},{.196f,-.035f,.070f,.043f,.075f},{.216f,-.039f,.046f,.027f,.053f}};
  if(cub)for(int i=5;i<8;i++)skull[i].x-=.007f*(i-4);
  const float nose0=skull[7].x;
  const V at={.138f,.057f,.037f};
  auto face=[&](const Spot &s){
   const float y=ab(s.y);
   V c=mix(smoke,back,.55f*edge(.35f,.9f,s.top)*edge(.15f,.05f,s.x));
   // Pale round the eyes, on the lips and the cheeks.
   const float ring=root(sq(s.x-at.x)+sq(y-at.y)+sq(s.z-at.z));
   c=mix(c,white,.65f*edge(.072f,.045f,ring)*edge(.02f,.04f,y));
   c=mix(c,white,.95f*edge(nose0-.075f,nose0-.045f,s.x)*edge(.65f,.15f,s.top));
   c=mix(c,white,.90f*edge(-.05f,-.55f,s.top));
   return c*(.96f+.08f*blot(s.x,s.y,s.z,.05f));
  };
  shell(b,skull,8,face,13,15);
  greyWolfSkin.take(b);
  if(b.near){
   const float last=greyWolfSkin.n-1.f;
   // Small spots on the brow, streaks over the cheeks.
   const struct {float u,q,size,tall;} dots[]={{.50f,.035f,.011f,.6f},{.44f,.085f,.012f,.7f},{.38f,.030f,.013f,.7f},{.35f,.130f,.012f,.7f},{.29f,.075f,.014f,.7f},{.22f,.025f,.014f,.7f},
    {.40f,.235f,.017f,.40f},{.33f,.285f,.018f,.45f},{.27f,.215f,.016f,.5f},{.24f,.310f,.015f,.6f}};
   for(int j=-1;j<=1;j+=2)for(int i=0;i<10;i+=b.close?1:2){
    const float e=rand1(who+U(i*19+j+3));
    snowleopardMark((dots[i].u+.02f*(e-.5f))*last,.25f-j*dots[i].q,dots[i].size*(.9f+.3f*e),dots[i].tall,0,ink,mix(soot,smoke,.30f),6*e,b.close?5:4,.0025f);
   }
   // Full cheeks that sweep back over the neck.
   const int rows=b.close?2:1,each0=b.close?5:4;
   for(int j=-1;j<=1;j+=2)for(int r=0;r<rows;r++)for(int i=0;i<each0;i++){
    const float e=rand1(r*9+i*5+77),v=mix(-.20f,.05f,(i+.4f*(r&1))/(each0-.6f)),q=j>0?v:.5f-v;
    greyWolfTuft(mix(.20f,.36f,float(r))*last,q,-1,(.070f+.026f*e)*(cub?.8f:1),b.close?.022f:.030f,.016f+.012f*e,-j*.03f,.97f,face);
   }
   for(int j=-1;j<=1;j+=2)oval(pos(nose0-.026f,j*.031f,-.060f),{.040f,.039f,.031f},white,6);
  }
  tabbycatEyes(b,at,{.73f,.22f,.58f},cub?.035f:.031f,cub?rgb(0x84a7b3):rgb(0xa8be90),mix(ink,soot,.3f),cub?.54f:.42f);
  nose(b,nose0+.003f,-.027f,.026f,.0175f,rgb(0xa77a74),.5f);
  // The dark corner that runs down beside the nose.
  if(b.close)line(b,{.156f,.038f,.016f},{.176f,.034f,-.006f},.0045f,mix(ink,soot,.4f));
  if(b.close){
   const V lips[]={{nose0+.012f,.001f,-.044f},{nose0+.013f,.002f,-.070f},{nose0+.002f,.032f,-.086f},{nose0-.045f,.064f,-.078f}};
   for(int i=0;i<3;i++)line(b,lips[i],lips[i+1],.0030f,ink);
  }
  whiskers(b,nose0-.016f,.062f,-.058f,.17f,rgb(0xfffdf6));
  lionEar(b,{-.012f,.082f,.074f},{-.024f,.122f,cub?.142f:.136f},cub?.048f:.043f,mix(ink,soot,.6f),rgb(0xe4ddd2));
  b.k=whole;
 }
 sexed(b,-.515f,.480f,.55f,smoke);
}
}
