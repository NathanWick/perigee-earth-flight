#pragma once
#include "brown-bear.h"
// Giant panda. A barrel of thick white fur on short black legs, a black band
// over the shoulders, a very broad round skull, and eye patches that slant
// down and out. It walks with its toes turned in and rolls from side to side.
namespace beasts {
// The skin shell() draws through eight stations, for things that lie on it.
struct GiantPandaSkin {
 float at[8],X[8],Z[8],W[8],Up[8],Dn[8];
 explicit GiantPandaSkin(const Station *s){
  for(int i=0;i<8;i++){at[i]=i?at[i-1]+root(sq(s[i].x-s[i-1].x)+sq(s[i].z-s[i-1].z)):0;X[i]=s[i].x;Z[i]=s[i].z;W[i]=s[i].w;Up[i]=s[i].up;Dn[i]=s[i].down;}
 }
 // t is the way along it from the back, a the angle up from the left side.
 V rest(float t,float a)const{
  const float e=sin1(a);
  return {curve(X,at,8,t),curve(W,at,8,t)*cos1(a),curve(Z,at,8,t)+e*curve(e>0?Up:Dn,at,8,t)};
 }
 V out(float t,float a)const{return norm(cross(rest(t,a+.04f)-rest(t,a-.04f),rest(t+.006f,a)-rest(t-.006f,a)));}
 // The place reached from t0, a0 by going l up a line that leans inwards by
 // `slant` as seen from the front, and w across it.
 void reach(float t0,float a0,float slant,float l,float w,float &t,float &a)const{
  const V p=(rest(t0+.006f,a0)-rest(t0-.006f,a0))*(1/.012f),q=(rest(t0,a0+.04f)-rest(t0,a0-.04f))*(1/.08f),n=norm(cross(q,p));
  const V aim={0,-sin1(slant),cos1(slant)},up=norm(aim-n*dot(aim,n)),go=up*l+cross(up,n)*w;
  const float pp=dot(p,p),qq=dot(q,q),pq=dot(p,q),gp=dot(go,p),gq=dot(go,q),e=1/mx(1e-8f,pp*qq-pq*pq);
  t=t0+(gp*qq-gq*pq)*e;a=a0+(gq*pp-gp*pq)*e;
 }
 float along(float x)const{int i=0;while(i<6&&x>X[i+1])i++;return mix(at[i],at[i+1],sat((x-X[i])/(X[i+1]-X[i])));}
};
// An egg of dark fur on the skull. The narrow end is up by the brow, the wide
// one hangs towards the cheek, and its rim is ragged like fur.
void giantPandaPatch(const Beast &b,const GiantPandaSkin &g,float x,float a,float slant,float len,float wide,V col){
 const float t0=g.along(x);
 const int n=b.close?18:b.near?12:8,rows=b.close?3:2;
 for(int j=-1;j<=1;j+=2){
  Corner prev[6],cur[6];
  for(int i=0;i<=n;i++){
   const float q=TAU*(i%n)/n,u=cos1(q),v=sin1(q);
   const float rag=b.close?(i&1?1.07f:.95f)+.05f*rand1(U(i%n+91)):1;
   for(int e=0;e<=rows;e++){
    const float f=float(e)/rows*(e==rows?rag:1),l=len*u*f,w=wide*v*f*(1-.20f*u);
    float t,h;g.reach(t0,a,slant,l,w,t,h);
    const V p=g.rest(t,h),o=g.out(t,h),m=norm(axisX*o.x+axisY*(j*o.y)+axisZ*o.z);
    const float proud=e==rows?.0015f:.0055f;
    cur[e]=bead(pos(p.x+o.x*proud,j*(p.y+o.y*proud),p.z+o.z*proud),sheen(m,col*(e==rows?1.25f:1)),m);
    if(i&&e){soft(prev[e-1],cur[e-1],cur[e]);if(e>1)soft(prev[e-1],cur[e],prev[e]);else soft(prev[0],cur[1],prev[1]);}
   }
   for(int e=0;e<=rows;e++)prev[e]=cur[e];
  }
 }
}
// Plush on the skin drawn last: short flat tufts, one to a place, with nearly
// the light of the skin itself. flow -1 lays them towards the first ring. A
// colour below zero leaves one out.
template<class Paint> void giantPandaPlush(const Beast &b,int from,int to,int flow,float len,float wide,float lift,Paint paint){
 const int S=sleeve.sides,N=sleeve.n;const float k=b.k;
 for(int q=int(mx(from,1));q<=to&&q<N-1;q++){
  V c={};for(int i=0;i<S;i++)c=c+sleeve.p[q][i];
  c=c*(1.f/S);
  for(int i=0;i<S;i++){
   const V col=paint(sleeve.at[q][i]);if(col.x<0)continue;
   const float vary=rand1(U(q*131+i*17+7)),e=.5f*(q&1)+.3f*(vary-.5f),g=e<0?-e:e;const int o=e<0?(i+S-1)%S:i+1;
   const V p=mix(sleeve.p[q][i],sleeve.p[q][o],g),back=mix(sleeve.p[q+flow][i],sleeve.p[q+flow][o],g);
   const V out=norm(p-c),along=norm(back-p-axisZ*(.012f));
   const float l=len*(.75f+.5f*vary)*(flow<0&&q<8?.30f+.09f*q:1)*k,w=wide*k*(.85f+.3f*vary);
   V d=norm(along+cross(along,out)*(.35f*(vary-.5f)));d=norm(d-out*dot(d,out)+out*lift);
   const V side=norm(cross(d,out)),root0=p-d*(.35f*l)+out*(.002f*k);
   soft(bead(root0-side*w,sheen(norm(out-side*.2f),col)),bead(root0+side*w,sheen(norm(out+side*.2f),col)),bead(p+d*(.65f*l),sheen(norm(out+d*.10f),col*(.97f+.07f*vary))));
  }
 }
}
// A broad flat foot, shorter in the heel than a brown bear's, five round toes
// deep in fur and short claws.
void giantPandaPaw(const Beast &b,float r,bool hind,V fur,V claw){
 const float heel=hind?-1.35f*r:-1.05f*r,ball=hind?1.10f*r:1.f*r;
 const Station s[]={{heel,.48f*r,.52f*r,.50f*r,.46f*r},{heel*.5f,.64f*r,.94f*r,.80f*r,.64f*r},{.30f*r,.62f*r,1.14f*r,.80f*r,.62f*r},{ball,.46f*r,1.20f*r,.54f*r,.46f*r},{ball+.32f*r,.38f*r,1.02f*r,.30f*r,.36f*r}};
 shell(b,s,5,[&](const Spot &q){return fur*mix(.70f,1,sm(-.8f,.1f,q.top));},5,b.close?9:8);
 if(!b.near)return;
 for(int j=0;j<5;j++){
  const float o=j-2.f,v=o*.45f*r,u=ball+(.40f-.075f*o*o)*r;
  open(5);
  ring(pos(u-.12f*r,v,.36f*r),axisY,axisZ,.27f*r,.36f*r,.34f*r,{0,0,0,0,0,0});
  ring(pos(u+.22f*r,v,.31f*r),axisY,axisZ,.25f*r,.28f*r,.29f*r,{1,0,0,0,0,0});
  stitch([&](const Spot &q){return fur*mix(.75f,j&1?1.04f:1.14f,sm(-.6f,.5f,q.top));},false,true);
  rod(pos(u+.26f*r,v,.40f*r),pos(u+(hind?.60f:.72f)*r,v*1.05f,.10f*r),b.k*.095f*r,0,claw,3);
 }
}
// A thick round ear with a shallow bowl in front, as wide as it is tall.
void giantPandaEar(const Beast &b,V foot,V tip,float w,V fur,V bowl){
 for(int j=-1;j<=1;j+=2){
  const float t=b.idle.twitch(j),k=b.k;
  const V p=pos(foot.x,j*foot.y,foot.z),q=pos(tip.x-.15f*t*w,j*(tip.y+.25f*t*w),tip.z),f=norm(q-p);
  V face=norm(axisX*.86f+axisY*(j*.50f));face=norm(face-f*dot(face,f));const V side=cross(face,f);
  const int n=b.close?6:b.near?5:3;open(b.close?8:b.near?7:5);
  for(int i=0;i<=n;i++){
   const float u=.985f*(1-sq(1-float(i)/n)),s=w*root(1-sq((u-.42f)/.58f));
   ring(mix(p,q,u)-face*(k*.10f*w*sin1(PI*u)),side*k,face*k,s,.18f*s,.50f*s,{u,0,0,0,0,0});
  }
  stitch([&](const Spot &s){return mix(fur,bowl,edge(.3f,.8f,s.top)*edge(.95f,.7f,s.u));});
 }
}
void draw112(const Call &a){
 const bool cub=a.self.young(),boar=a.self.male()&&!cub;
 static constexpr Station male[]={
  {-.57f,.585f,.135f,.140f,.175f},{-.50f,.585f,.232f,.226f,.264f},{-.34f,.580f,.284f,.292f,.312f},{-.11f,.570f,.302f,.322f,.336f},
  {.10f,.575f,.282f,.322f,.322f},{.25f,.590f,.252f,.302f,.290f},{.36f,.610f,.218f,.260f,.255f},
  {.45f,.640f,.176f,.200f,.205f},{.53f,.665f,.145f,.145f,.155f}};
 static constexpr Station female[]={
  {-.54f,.585f,.130f,.138f,.170f},{-.475f,.586f,.224f,.224f,.255f},{-.33f,.582f,.274f,.286f,.300f},{-.11f,.574f,.290f,.312f,.324f},
  {.09f,.580f,.254f,.312f,.288f},{.23f,.594f,.224f,.285f,.260f},{.34f,.615f,.192f,.236f,.228f},
  {.43f,.645f,.160f,.184f,.188f},{.50f,.670f,.132f,.136f,.142f}};
 static constexpr Station small[]={
  {-.42f,.562f,.125f,.130f,.155f},{-.36f,.562f,.210f,.212f,.235f},{-.24f,.560f,.254f,.265f,.275f},{-.06f,.558f,.262f,.278f,.288f},
  {.09f,.570f,.226f,.262f,.245f},{.20f,.592f,.200f,.235f,.222f},{.28f,.622f,.174f,.200f,.196f},
  {.35f,.665f,.150f,.160f,.166f},{.41f,.700f,.130f,.130f,.138f}};
 static constexpr Plan plans[]={
  {male,7,9,{-.33f,.150f,.54f,.250f,.225f,.095f,.08f,{.158f,.120f,.092f,.086f,.088f},1.12f},
   {.23f,.145f,.55f,.235f,.245f,.095f,.0f,{.148f,.118f,.098f,.092f,.092f},1.35f},Way::Lumber,.40f,.42f,.265f,1.05f,.08f,.035f},
  {female,7,9,{-.32f,.144f,.54f,.250f,.225f,.095f,.08f,{.150f,.113f,.086f,.080f,.083f},1.12f},
   {.21f,.136f,.55f,.235f,.245f,.095f,.0f,{.138f,.110f,.091f,.086f,.087f},1.35f},Way::Lumber,.40f,.42f,.26f,1.05f,.08f,.035f},
  {small,7,9,{-.23f,.130f,.50f,.225f,.210f,.095f,.08f,{.130f,.098f,.075f,.071f,.077f},1.12f},
   {.18f,.124f,.51f,.215f,.225f,.095f,.0f,{.122f,.094f,.077f,.074f,.079f},1.3f},Way::Lumber,.45f,.30f,.245f,1.05f,.06f,.045f}};
 Beast b=begin(112,plans[cub?2:boar?0:1],a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 const V white=cub?rgb(0xe2dccf):rgb(0xdcd5c5),dingy=rgb(0xbda98a),black=rgb(0x242023),rust=rgb(0x33261f),horn=rgb(0x6f665b),ink=rgb(0x141113);
 const float long1=cub?.75f:1;
 auto pale=[&](const Spot &s){
  const float n=blot(s.x,s.y,s.z,.12f)-.5f;
  V c=mix(white,dingy,(cub?.22f:.50f)*edge(.10f,-.95f,s.top+.7f*n));
  return c*(.95f+.09f*blot(s.x,s.y,s.z,.05f));
 };
 auto night=[&](const Spot &s){return mix(black,rust,.55f*blot(s.x,s.y,s.z,.10f))*(.90f+.25f*blot(s.x,s.y,s.z,.05f));};
 auto coat=[&](const Spot &s){
  // The band is narrow on the withers and spreads down to legs and chest.
  const float n=.022f*(blot(s.x,s.y,s.z,.07f)-.5f),low=.5f-.5f*s.top;
  const float back=long1*(.125f-.10f*low)+n,front=long1*(.275f+.24f*low)+n;
  return mix(pale(s),night(s),edge(back-.012f,back+.012f,s.x)*edge(front+.012f,front-.012f,s.x));
 };
 // A tuft is black or white, never grey.
 auto tuft=[&](const Spot &s){const V c=coat(s);return c.x>.62f*white.x?pale(s):night(s);};
 const bool close=b.close,far=b.far;
 // It rolls its weight from side to side. The feet stay where they are.
 const V O=origin,Y=axisY,Z=axisZ;
 {
  const float roll=.055f*b.move.wave(1,.02f)*b.ride*(1-.5f*b.move.gallop),c=cos1(roll),s=sin1(roll);
  axisY=Y*c+Z*s;axisZ=Z*c-Y*s;origin=O+Z*.5f-axisZ*.5f;
 }
 // Far off the band needs a few more rings.
 b.far=far&&crowdLOD>1;
 hide(b,a.x,a.y,a.heading,a.id,coat);b.far=far;
 if(b.near)giantPandaPlush(b,1,sleeve.n-3,-1,close?.085f:.115f,close?.038f:.058f,.09f,[&](const Spot &s){return s.top<-.60f&&s.u<.7f?V{-1,0,0}:tuft(s);});
 origin=O;axisY=Y;axisZ=Z;b.close=false;
 // The head swings against the shoulders.
 b.headYaw+=.09f*b.move.wave(1,.30f)*(1-b.eat);
 auto limb=[&](const Spot &s,int,int){return night(s);};
 // The black of the hind leg ends in a clear line across the thigh.
 auto thigh=[&](const Spot &s){const float n=.05f*(blot(s.x,s.y,s.z,.07f)-.5f),z=b.plan.hind.z;return s.x<0?mix(pale(s),night(s),edge(z*.95f+n,z*.89f+n,s.z)):night(s);};
 bool furred=false;if(close)b.legSides=7;
 legs(b,thigh,[&](const Spot &s,int i,int j){
  if(!furred&&close){
   furred=true;
   giantPandaPlush(b,1,sleeve.n-2,1,.080f,.040f,.12f,[&](const Spot &q){
    if(q.side*j<-.05f||q.u<.10f)return V{-1,0,0};
    return q.u<.24f?mix(thigh(onTrunk(b,q)),night(q),sm(.06f,.24f,q.u)):night(q);
   });
  }
  return limb(s,i,j);
 },[&](int i,int j,const Leg &l){
  b.close=close;furred=false;
  if(close)giantPandaPlush(b,1,2,1,.065f,.036f,.12f,[&](const Spot &s){return limb(s,i,j);});
  // Toes turned in, more so on the forefeet.
  const V X=axisX,Yy=axisY;const float in=j*(i>0?.42f:.20f),c=cos1(in),s=sin1(in);
  axisX=X*c-Yy*s;axisY=Yy*c+X*s;
  giantPandaPaw(b,l.r[4]*(i<0?.90f:.94f),i<0,black,horn);
  axisX=X;axisY=Yy;b.close=false;
 });
 tail(b,{.14f,-1.05f,-.25f,.060f,.062f,.45f,.10f,1.4f},[&](const Spot &){return white*.96f;});
 if(close)giantPandaPlush(b,2,sleeve.n-2,1,.07f,.034f,.2f,[&](const Spot &){return white*.96f;});
 b.close=close;
 {
  Head head(b);
  const float big=cub?1.12f:1.07f;axisX=axisX*big;axisY=axisY*big;axisZ=axisZ*big;
  // High forehead, cheeks full of chewing muscle, a short blunt muzzle.
  static constexpr Station adult[]={{-.140f,-.005f,.115f,.105f,.120f},{-.075f,.016f,.205f,.155f,.175f},{.015f,.016f,.232f,.172f,.198f},{.090f,-.004f,.205f,.152f,.185f},{.140f,-.036f,.148f,.106f,.135f},{.180f,-.060f,.098f,.066f,.088f},{.218f,-.068f,.078f,.056f,.066f},{.244f,-.070f,.050f,.040f,.046f}};
  static constexpr Station round[]={{-.140f,.002f,.118f,.115f,.120f},{-.070f,.022f,.204f,.168f,.172f},{.012f,.026f,.226f,.188f,.194f},{.080f,.006f,.200f,.164f,.180f},{.125f,-.026f,.146f,.112f,.130f},{.158f,-.054f,.090f,.064f,.084f},{.190f,-.062f,.070f,.050f,.060f},{.210f,-.064f,.044f,.035f,.040f}};
  auto face=[&](const Spot &s){
   V c=mix(white,dingy,.38f*edge(-.25f,-.95f,s.top)+.22f*edge(.15f,.21f,s.x));
   return c*(.96f+.08f*blot(s.x,s.y,s.z,.05f));
  };
  const Station *bone=cub?round:adult;const GiantPandaSkin skin(bone);
  // The patches need a round skull below them, also far off.
  if(b.near)shell(b,bone,8,face,14,16);
  else{b.close=true;shell(b,bone,8,face,far?5:8,far?7:10);b.close=close;}
  if(b.close)giantPandaPlush(b,2,7,-1,.095f,.044f,.14f,face);
  const float px=cub?.098f:.108f,pa=.47f;
  giantPandaPatch(b,skin,px,pa,.62f,.070f,.047f,black*.9f);
  // The eye sits on the skin, in the upper part of its patch.
  float et,ea;skin.reach(skin.along(px),pa,.62f,.014f,0,et,ea);const float r=cub?.0310f:.0270f;const V e=skin.rest(et,ea),o=skin.out(et,ea);
  if(!far)eye(b,e.x-o.x*r*.35f,e.y-o.y*r*.35f,e.z-o.z*r*.35f,r,rgb(0x3a2012),black*1.5f,1,.78f,.70f);
  const float tip=cub?.210f:.244f,w=cub?.036f:.043f;
  nose(b,tip-.002f,-.046f,w,w*.66f,ink);
  // Lips run along the lower side of the muzzle to the cheek.
  if(b.near){
   V last={};
   for(int i=0;i<5;i++){
    const float u=i/4.f,t=skin.along(mix(tip-.004f,tip-.072f,u)),h=-.95f+.95f*u-.35f*u*u;const V p=skin.rest(t,h)+skin.out(t,h)*.001f;
    if(i)line(b,last,p,.0042f-.0020f*u,ink);last=p;
   }
   rod(pos(tip+.008f,0,-.062f),pos(tip+.002f,0,-.102f),b.k*.004f,b.k*.004f,ink,4);
  }
  const float g=cub?1.08f:1,ez=cub?.140f:.122f;
  if(b.far)for(int j=-1;j<=1;j+=2)oval(pos(-.030f,j*.168f,ez+.055f),{.034f,.062f,.062f},black,6);
  else giantPandaEar(b,{-.020f,.140f,ez},{-.030f,.140f+.050f*g,ez+.098f*g},.070f*g,black,rust*1.15f);
 }
 sexed(b,-.46f,.40f,.5f,mix(white,dingy,.6f));
}
}
