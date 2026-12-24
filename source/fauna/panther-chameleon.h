#pragma once
#include "green-iguana.h"
// Panther chameleon. A tall, flat-sided body with an arched back on thin legs,
// a low casque, turret eyes that look about on their own, feet like tongs and
// a tail rolled into a spiral. It goes in small surges, and shoots its tongue
// at food. Males are turquoise and green with red bars, females peach.
namespace beasts {
// A tail that rolls up downwards, in one skin with the trunk. Used as
// CrocodileSkin is, with the same count of u. The coil has `turns` turns, from
// r0 across to r1. straight is the share of the tail before it starts.
struct ChameleonSkin {const Beast &b;Dye paint;const Station *tail;int n;float straight,turns,rise;int rows;};
void chameleonSew(const void *own,bool,bool,bool,bool){
 const ChameleonSkin &q=*(const ChameleonSkin*)own;const Beast &b=q.b;const int m=q.rows,S=sleeve.sides,total=sleeve.n+m;
 for(int r=sleeve.n-1;r>=0;r--){sleeve.share[r+m]=0;for(int i=0;i<=S;i++){sleeve.p[r+m][i]=sleeve.p[r][i];sleeve.at[r+m][i]=sleeve.at[r][i];}}
 V c[2]={};for(int r=0;r<2;r++)for(int i=0;i<S;i++)c[r]=c[r]+sleeve.p[m+r][i]*(1.f/S);
 float at[10],W[10],Up[10],Dn[10];
 for(int i=0;i<q.n;i++){at[i]=q.tail[i].x;W[i]=q.tail[i].w;Up[i]=q.tail[i].up;Dn[i]=q.tail[i].down;}
 const float len=at[q.n-1],first=angleOf(dot(c[1]-c[0],axisZ),dot(c[1]-c[0],axisX));
 V p=c[0],old=p;constexpr int fine=4;
 for(int r=m-1;r>=0;r--){
  float v=0;
  for(int e=1;e<=fine;e++){
   v=(m-1-r+float(e)/fine)/m;
   // It bends ever more sharply towards the tip.
   const float w=sat((v-q.straight)/(1-q.straight)),a=mix(first,q.rise,sm(0,.22f,v))+TAU*q.turns*(.55f*w+.45f*w*w*w);
   const float s=.10f*sm(0,.3f,v)*(1-w)*b.move.wave(1,.6f-.3f*v)+.05f*w;
   p=p+(axisX*(-cos1(a)*cos1(s))+axisY*sin1(s)-axisZ*(sin1(a)*cos1(s)))*(len/(m*fine));
  }
  const V along=norm(old-p),side=norm(axisY-along*dot(axisY,along)),up=cross(along,side);const float x=v*len;
  sleeve.n=r;ring(p,side*b.k,up*b.k,curve(W,at,q.n,x),curve(Up,at,q.n,x),curve(Dn,at,q.n,x),{-v,b.plan.body[0].x-x,0,b.plan.body[0].z,0,0});
  old=p;
 }
 sleeve.n=total;stitch(q.paint);
}
// A foot like tongs: toes grown together in two bundles that face each other,
// three on one side and two on the other. r is the half width of the ankle.
void chameleonFoot(const Beast &b,float r,int side,bool fore,float len,V skin,V claw){
 if(crowdLOD>1)return;
 for(int g=0;g<2;g++){
  const float a=side*(g?3.75f:.62f),c=cos1(a),s=sin1(a),l=len*(g?.86f:1);
  auto on=[&](float x,float y,float z){return pos(x*c-y*s,x*s+y*c,z);};
  const V p[]={on(-.2f*r,0,1.25f*r),on(.42f*l,0,1.35f*r),on(.80f*l,0,.85f*r),on(l,0,.55f*r)};
  const float R[]={.80f*r,1.02f*r,1.08f*r,.66f*r};
  hose(p,R,4,[&](const Spot &q){return skin*(q.top>-.2f?1.04f:.8f);},b.close?7:b.near?6:b.far?3:4,.74f);
  if(!b.near)continue;
  Fans f(4);const int n=(g>0)==fore?3:2;const V out=norm(on(1,0,-.45f)-origin);
  for(int i=0;i<n;i++)crocodileScale(f,on(l*.99f,(i-.5f*(n-1))*(1.35f/n)*r,.50f*r),out,axisZ,b.k*.0052f,b.k*.0048f,b.k*.019f,b.k*.004f,claw,claw*.6f);
 }
}
// One turret eye: a scaly cone whose tip is a small round opening. dir is
// where it looks, open how wide the lids are. Give at in the head's axes.
void chameleonEye(const Beast &b,V at,V dir,float r,float open,Dye paint,V iris){
 const float k=b.k;const V c=pos(at.x,at.y,at.z),X=axisX,Y=axisY,Z=axisZ,out=norm(dir),up=norm(norm(Z)-out*dot(norm(Z),out));
 static constexpr float at1[]={-.5f,0,.42f,.74f,.96f,1.06f},w[]={.84f,1,.93f,.70f,.44f,.31f};V p[6];float R[6];
 for(int i=0;i<6;i++){p[i]=c+out*(k*r*at1[i]);R[i]=r*w[i];}
 hose(p,R,6,paint,b.close?14:b.near?10:6,1,up*k);
 axisX=out*k;axisZ=up*k;axisY=cross(up,out)*k;origin=c;
 const float h=mx(.10f,open);
 if(b.near){oval(pos(1.02f*r,0,0),{.235f*r,.345f*r,.345f*r*h},iris,10);oval(pos(1.13f*r,0,0),{.170f*r,.215f*r,.215f*r*h},rgb(0x0d0a0b),9);
  oval(pos(1.265f*r,.06f*r,.085f*r*h),{.04f*r,.062f*r,.062f*r*h},rgb(0xffffff),5);}
 else oval(pos(1.06f*r,0,0),{.18f*r,.21f*r,.21f*r*h},rgb(0x17110f),6);
 axisX=X;axisY=Y;axisZ=Z;
}
void draw70(const Call &a){
 const float kit=1-sm(.10f,.34f,a.self.age),bull=a.self.male()?1-kit:0;
 const Station body[]={
  {-.355f,.292f,.044f,.056f,.054f},{-.27f,.312f,.064f,.100f,.088f},{-.13f,.326f,.079f,.152f,.126f},{.02f,.332f,.083f,.168f,.136f},{.16f,.336f,.076f,.146f,.124f},
  {.26f,.346f,.064f,.108f,.100f},{.33f,.360f,.059f,.096f,.084f},{.385f,.372f,.057f,.092f,.074f}};
 const Station end[]={{0,0,.044f,.056f,.054f},{.10f,0,.034f,.042f,.040f},{.24f,0,.026f,.030f,.029f},{.45f,0,.019f,.021f,.020f},{.70f,0,.011f,.012f,.012f},{.84f,0,.005f,.006f,.006f}};
 // To eat it stops a tongue's length away. To drink it comes to the water.
 const bool sip=encounter::drinking;
 const Plan plan={body,6,8,
  {-.245f,.046f,.292f,.172f,.158f,.040f,.06f,{.039f,.024f,.019f,.0140f,.017f},1.15f,.095f,.62f},
  {.195f,.046f,.290f,.165f,.155f,.038f,0,{.035f,.023f,.018f,.0140f,.017f},1.15f,.090f,.62f},
  Way::Scurry,.1f,.06f,sip?.23f:.52f,sip?.95f:.72f,.12f,.035f};
 Beast b=begin(70,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 const float own=TAU*b.idle.seed,k=b.k,go=b.move.go;const V home=origin;
 // Two surges a stride with a tremble in them. The feet follow the same
 // clock and the body moves on by as much, so a planted foot stays put.
 if(foldBody<=0){
  const float t=TAU*(b.move.cycle-fl(b.move.cycle)),late=(.046f*sin1(2*t)+.009f*sin1(6*t))*(1-.6f*b.move.trot)*b.ride;
  origin=origin+axisX*(late*b.move.sweep/b.move.duty);b.move.cycle+=late;
  b.pitch+=b.ride*(.035f*b.move.wave(2,.2f)+.014f*sin1(T*.9f+own)*(1-go));b.bob+=b.ride*.006f*b.move.wave(2,.45f);
 }
 b.drop*=.80f;
 struct Coat {V high,low,bar,rim,line,belly;};
 static const Coat male={rgb(0x12a596),rgb(0x46b04a),rgb(0xc9301f),rgb(0xee8a2b),rgb(0xd6f2e4),rgb(0xa8d98a)},
  female={rgb(0xe29a78),rgb(0xeeb394),rgb(0xc06c4c),rgb(0xd5835f),rgb(0xfbe3d2),rgb(0xf6d5bd)},
  young={rgb(0xa39a78),rgb(0xb4ae8a),rgb(0x7c6448),rgb(0x957d5c),rgb(0xe6e0c4),rgb(0xd8d1b2)};
 const Coat &g=a.self.male()?male:female;
 // Its colours glow and fade over half a minute.
 const float glow=.5f+.5f*sin1(T*.21f+own),lit=mix(.90f,1.10f,glow);
 const V high=mix(g.high,young.high,kit)*mix(1.06f,.95f,glow),low=mix(g.low,young.low,kit),bar=mix(g.bar,young.bar,kit)*mix(.84f,1.14f,glow),rim=mix(g.rim,young.rim,kit)*lit,pale=mix(g.line,young.line,kit),belly=mix(g.belly,young.belly,kit),ink=rgb(0x2a211c);
 const float strong=mix(mix(.62f,.95f,bull),.55f,kit);const bool far=b.far;
 auto coat=[&](const Spot &s){
  V c=mix(low,high,edge(-.55f,.45f,s.top));
  if(s.u<0){
   const float w=far?.45f:edge(-.35f,.55f,cos1(TAU*8*s.u));
   return mix(c,mix(rim,bar,.6f*w),strong*w*.9f);
  }
  c=mix(c,belly,.85f*edge(-.60f,-.95f,s.top));
  // Red bars with orange edges, spaced to fall on the rings of the skin.
  const float w=crowdLOD>1?-.1f:cos1(TAU*((far?4:6)*s.u)),in=edge(-.92f,-.55f,s.top)*edge(.93f,.82f,s.u);
  c=mix(c,rim,strong*in*edge(-.40f,.25f,w));c=mix(c,bar,strong*in*edge(.15f,.80f,w));
  // A pale line along the flank, broken by the bars.
  c=mix(c,pale,(b.near?.68f:far?.25f:.5f)*edge(.40f,.02f,ab(s.top))*edge(.55f,-.2f,w)*edge(.04f,.12f,s.u)*edge(.86f,.76f,s.u));
  return mix(c,mix(high,low,.45f),edge(.82f,1.f,s.u));
 };
 // The tail rolls up tight at rest and loosens in a walk.
 const float roll=(crowdLOD>1?.7f:far?1.35f:1.95f)*(1-.34f*go)*(1+.04f*sin1(T*.45f+own)+.05f*b.rest);
 const ChameleonSkin skin{b,coat,end,6,.24f,roll,mix(.12f,-.62f,b.rest),b.close?34:b.near?28:crowdLOD>1?4:b.far?14:19};
 {const bool close=b.close;b.close=false;hide(b,a.x,a.y,a.heading,a.id,Dye(&skin,chameleonSew));b.close=close;}
 const int m=skin.rows,rings=sleeve.n-1-m;
 if(b.near){
  iguanaCrest(b,m,{.95f,-.30f,1.06f,b.close?.0095f:.013f,.35f,.05f,b.close?32:26},[&](float u){
   static constexpr float at[]={-.3f,0,.4f,.8f,1},h[]={.005f,.011f,.019f,.020f,.012f};return mix(1,.6f,kit)*curve(h,at,5,u);
  },mix(high,low,.4f),mix(pale,rim,.35f));
  // Loose dots between the bars.
  Fans f(4);
  for(int i=0;i<(b.close?14:10);i++)for(int j=-1;j<=1;j+=2){
   const float u=(int(i%5)+.5f+.34f*(rand1(U(i*7+j+3))-.5f))/6,t=.30f+1.05f*rand1(U(i*5+j*2+9))-(i&1?1.f:0.f);
   const CrocodilePlace o=crocodileOn(m+rings*u,PI*.5f+j*(PI*.5f-t));const float r=k*(.0055f+.004f*rand1(U(i*3+j+1)));
   crocodileScale(f,o.p,o.n,o.along,r,r,k*.0022f,0,mix(low,rim,.35f*strong),mix(rim,bar,.3f));
  }
 }
 auto limb=[&](const Spot &s,int,int){
  V c=mix(low,high,edge(-.5f,.5f,s.top));
  return mix(c,mix(rim,bar,.35f),strong*.75f*edge(.1f,.8f,sin1(s.u*26+own))*edge(.16f,.3f,s.u));
 };
 {
  // It rests as it stands, only lower: the feet keep their grip.
  const float rest=b.rest;b.rest=0;if(b.close)b.legSides=7;
  legs(b,coat,limb,[&](int i,int j,const Leg &l){chameleonFoot(b,l.r[4]*1.12f,j,i>0,.066f,mix(low,high,.5f)*.94f,ink);});
  b.rest=rest;
 }
 // Aim, shoot, pull in, chew.
 const float meal=foldBody>0||sip?0:b.eat,beat=T*.42f+b.idle.seed,q=beat-fl(beat);
 const float shot=meal*sm(.46f,.51f,q)*(1-sm(.57f,.74f,q)),chew=meal*sm(.76f,.80f,q)*(1-sm(.94f,1.f,q));
 const float gape=foldBody>0?.04f:.30f*meal*sm(.32f,.46f,q)*(1-sm(.70f,.78f,q))+.07f*chew*(1+sin1(T*14))+.05f*(sip?b.eat:0);
 b.headYaw+=.05f*b.move.wave(1,.10f);b.headAngle+=.05f*b.rest;
 {
  Head head(b);
  const float big=mix(mix(1.04f,1.12f,bull),1.24f,kit),tall=mix(mix(.86f,1,bull),.70f,kit);
  axisX=axisX*(big*(1-.06f*kit));axisY=axisY*big;axisZ=axisZ*big;b.k*=big;
  // The casque is the raised back of the skull.
  Station upper[]={{-.072f,.064f,.012f,.028f,.045f},{-.044f,.044f,.042f,.056f,.075f},{.0f,.025f,.062f,.076f,.062f},{.05f,.012f,.066f,.078f,.050f},{.10f,.004f,.058f,.060f,.040f},{.15f,-.005f,.046f,.041f,.030f},{.192f,-.012f,.035f,.027f,.022f},{.212f,-.016f,.018f,.014f,.012f}};
  for(int i=0;i<4;i++){upper[i].up*=tall;upper[i].z=i<3?upper[i].z*tall:upper[i].z;}
  static constexpr Station lower[]={{-.070f,-.028f,.044f,.030f,.048f},{-.02f,-.034f,.061f,.026f,.052f},{.05f,-.035f,.062f,.018f,.040f},{.12f,-.034f,.049f,.010f,.027f},{.170f,-.033f,.038f,.007f,.019f},{.206f,-.031f,.019f,.005f,.010f}};
  const V face=mix(high,low,.45f),lip=mix(face,mix(pale,rgb(0xf0d070),.5f*bull),.5f);
  iguanaJaws(b,upper,8,lower,6,gape,{-.03f,0,-.03f},[&](const Spot &s){
   V c=mix(face,rim,strong*.55f*edge(.50f,.70f,blot(s.x,s.y,s.z,.035f,9)));
   c=mix(c,high*.86f,.6f*edge(.3f,.8f,s.top));c=mix(c,lip,edge(-.15f,-.6f,s.top)*edge(.0f,.06f,s.x));
   return mix(c,rgb(0xb0584e),edge(-.74f,-.94f,s.top)*edge(-.02f,.04f,s.x));
  },[&](const Spot &s){return mix(mix(mix(face,belly,.30f),lip,edge(.1f,.6f,s.top)),rgb(0xd98078),edge(.78f,.95f,s.top));});
  if(b.near){
   // Ridges run from the snout over the eyes and meet at the casque's point.
   for(int j=-1;j<=1;j+=2){
    const V p[]={pos(.205f,j*.016f,-.002f),pos(.150f,j*.036f,.020f),pos(.095f,j*.043f,.052f),pos(.040f,j*.044f,.078f*mix(.9f,1,tall)),pos(-.02f,j*.036f,.096f*tall),pos(-.074f,j*.003f,.092f*tall)};
    static constexpr float R[]={.004f,.0060f,.0070f,.0065f,.0070f,.004f};
    hose(p,R,6,[&](const Spot &s){return mix(face,mix(pale,rim,.6f),.20f+.40f*edge(.0f,.6f,s.top));},b.close?6:4);
   }
   // A row of small spines hangs under the chin.
   Fans f(4);const float s=sin1(gape),c=cos1(gape);
   for(int i=0;i<7;i++){
    const float x=.165f-.026f*i,z=-.045f-.040f*sm(0,5,i),X=x+.03f,Z=z+.03f;
    iguanaSpine(f,pos(-.03f+X*c+Z*s,0,-.03f+Z*c-X*s),axisZ*-1.f,axisX,b.k*.008f,b.k*.013f,b.k*.004f,mix(face,belly,.5f),pale);
   }
  }
  if(crowdLOD<2)for(int j=-1;j<=1;j+=2){
   // Each eye jumps from one thing to the next by itself. Both look ahead
   // when it takes aim.
   const float t=T*.55f+own+(j>0?.43f:0),n=fl(t),s=sm(0,.24f,t-n);
   auto pick=[&](int i,int w){return rand1(U(int(n)+i)*31u+U(j+2)*7u+U(w)*101u+a.id*13u);};
   const float still=foldBody>0?0:(1-b.rest)*(1-meal);
   const float yaw=mix(.42f,1.30f,1-meal)+still*1.0f*(mix(pick(0,1),pick(1,1),s)-.5f),lift=mix(.10f,.02f,meal)+still*.8f*(mix(pick(0,2),pick(1,2),s)-.5f);
   const V dir=norm(axisX)*(cos1(yaw)*cos1(lift))+norm(axisY)*(j*sin1(yaw)*cos1(lift))+norm(axisZ)*sin1(lift);
   const float open=foldBody>0?.1f:b.idle.blink*(1-.8f*b.rest);
   const V keep=origin;
   chameleonEye(b,{.074f,j*.050f,.026f},dir,.043f*(1+.08f*kit),open,[&](const Spot &p){
    // Rays run in to the opening.
    const float ray=b.near?edge(-.2f,.7f,cos1(7*angleOf(p.top,p.side))):.4f;
    V c=mix(face,mix(rim,bar,.5f),strong*.75f*ray*edge(.25f,.5f,p.u));return mix(c,mix(rim,pale,.45f),edge(.86f,.97f,p.u));
   },rgb(0xd99a35));
   origin=keep;
  }
  if(b.near){
   // The tongue lies in the mouth until it is shot out.
   const float x=.150f+.40f*shot,w=.6f+.4f*sat(shot*4),z=-.031f-.010f*sat(shot*3);
   const V p[]={pos(.03f,0,-.031f),pos(mix(.03f,x,.45f),0,z),pos(x-.030f,0,z),pos(x-.012f,0,z),pos(x+.004f,0,z)};
   const float R[]={.008f,.0075f*w,.009f*w,.0165f*w,.010f*w};
   hose(p,R,5,[&](const Spot &s){return mix(rgb(0xd5737a),rgb(0xf0a3a0),edge(.8f,1.f,s.u));},7);
   for(int j=-1;j<=1;j+=2)oval(pos(.190f,j*.0305f,-.004f),{.0045f,.0035f,.0040f},ink,5);
  }
  b.k/=big;
 }
 origin=home;
}
}
