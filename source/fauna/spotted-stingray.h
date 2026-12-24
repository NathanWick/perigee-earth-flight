#pragma once
// Blue-spotted ribbontail ray. A rounded disc whose rim ripples from front to
// back while the middle stays level. Eyes and breathing holes sit on top, mouth
// and gills underneath. At rest it lies flat with the rim tucked down.
#include "manta-ray.h"
namespace beasts {
constexpr float spottedStingrayCut[][6]={
 {0,.625f,-.600f,.010f,.140f,.056f},{.08f,.619f,-.598f,.010f,.139f,.055f},{.18f,.602f,-.592f,.010f,.132f,.052f},{.30f,.574f,-.576f,.009f,.112f,.045f},
 {.42f,.534f,-.550f,.007f,.084f,.036f},{.54f,.482f,-.514f,.005f,.060f,.028f},{.64f,.428f,-.476f,.002f,.044f,.022f},{.73f,.370f,-.430f,0,.032f,.017f},
 {.818f,.302f,-.368f,0,.022f,.013f},{.907f,.212f,-.278f,0,.014f,.010f},{.96f,.125f,-.190f,0,.010f,.008f},{.995f,-.024f,-.042f,0,.005f,.004f}};
// Yellow eyes on low mounts, with a pupil that a flap from above makes a
// crescent. in draws them back into the head.
ONE_COPY void spottedStingrayEyes(const Beast &b,const MantaRay &q,float x,float y,float r,float in,V iris,V skin){
 if(crowdLOD>1)return;
 const V ink=rgb(0x14100e);const float k=b.k;
 for(int j=-1;j<=1;j+=2){
  const V X=norm(axisX),Y=norm(axisY)*float(j),Z=norm(axisZ),c=q.on(x,j*y,1)+Z*(k*r*(b.far?-.3f:.36f-in)),out=norm(X*.36f+Y*.86f+Z*.30f);
  if(!b.far)oval(c-Y*(k*r*.50f)-X*(k*r*.25f)-Z*(k*r*.12f),{r*1.85f,r*1.30f,r*1.14f},skin,b.close?10:b.near?8:5);
  if(!b.near){
   oval(c+out*(k*r*.35f),{r*.72f,r*.72f,r*.66f},b.far?mix(iris,ink,.7f):iris,b.far?4:5);
   if(!b.far)oval(c+out*(k*r*.80f),{r*.38f,r*.38f,r*.36f},ink,5);
   continue;
  }
  const V side=norm(cross(axisZ,out)),up=cross(out,side);
  constexpr float A[]={1.62f,1.20f,1.14f,1.02f,.62f,.55f};const V C[]={skin,skin*.75f,ink,iris,mix(iris,rgb(0xfff2b8),.5f),ink};
  open(b.close?12:8);
  for(int i=0;i<6;i++){
   const float w=r*sin1(A[i]);
   ring(c+out*(k*r*cos1(A[i])),side*k,up*k,w,i>3?w*.62f:w,w,{float(i),0,0,0,0,0});
  }
  stitch([&](const Spot &s){const int i=int(s.u);return i==3||i==4?C[i]*(1-.16f*s.top):C[i];},false);
  oval(c+(out*.88f+up*.34f+side*.22f)*(k*r),{r*.15f,r*.15f,r*.15f},rgb(0xffffff),5);
 }
}
// A stout tail with a blue stripe along each side and a low fold of skin under
// its rear half. The narrow faces at each side carry the stripe.
ONE_COPY void spottedStingrayTail(const Beast &b,float len,float beat,float swing,float lie,V top,V under,V blue){
 constexpr float R0[]={.030f,.040f,.032f,.025f,.018f,.003f},U[]={0,.14f,.35f,.6f,.85f,1};
 constexpr float turn[]={-.26f,.26f,.40f,1.571f,2.74f,2.88f,3.40f,3.54f,4.712f,5.88f};
 const int n=b.close?14:b.near?10:crowdLOD>1?3:b.far?4:6,S=b.near?10:4;
 auto mid=[&](float u){
  const float d=swing*len*u;
  return V{-.36f-len*u,d*sin1(.5f*beat-2.6f*u),mix(.012f+.25f*d*sin1(beat-2.2f*u)-.03f*u,.012f-.045f*sm(0,.25f,u),lie)};
 };
 open(S);sleeve.sides=S;
 for(int r=0;r<n;r++){
  const float u=float(r)/(n-1),w=curve(R0,U,6,u);const V c=mid(u);
  for(int i=0;i<=S;i++){
   const float a=S>4?turn[i%S]:TAU*(i%S)/S,s=sin1(a),y=-w*cos1(a),fold=s<-.95f?1+1.5f*sm(.40f,.62f,u)*(1-.6f*lie):1;
   sleeve.p[r][i]=pos(c.x,c.y+y,c.z+w*.86f*s*fold);
   sleeve.at[r][i]={u,c.x,y,0,S>4?i%S<2||i%S==5||i%S==6?1.f:0.f:.6f*(1-ab(s)),s};
  }
  sleeve.share[r]=0;sleeve.n++;
 }
 stitch([&](const Spot &s){return mix(mix(under,top,sm(-.9f,-.2f,s.top)),blue,mx(s.side*sm(.12f,.20f,s.u),sm(.90f,.97f,s.u)));},false);
 if(!b.near)return;
 // The sting lies on the tail and points back.
 const V p=mid(.50f),e=mid(.61f);
 rod(pos(p.x,p.y,p.z+.018f),pos(e.x,e.y,e.z+.025f),b.k*.0085f,b.k*.001f,rgb(0xd8c69c),5);
}
void draw34(const Call &a){
 Beast b=loose(a);
 const bool still=a.mounted||bonds::ridden();
 const float live=foldBody>0?0:1,rest=b.rest*live,eat=b.eat*live,young=1-a.self.grown,own=TAU*b.idle.seed;
 dolphinTilt(a,.55f);
 const float tempo=a.phase*3.28f,beat=tempo+.25f*sin1(tempo*.31f+own),power=live*(1-.94f*rest)*(1-.45f*eat)*(1+.25f*b.move.gallop)*(still?.8f:1);
 const V O=origin,X=axisX,Z=axisZ;
 // Down on the sand its belly touches the ground. It feeds nose down.
 {const float p=.10f*eat*(1-rest),c=cos1(p),s=sin1(p);origin=origin+axisZ*(.060f*mx(rest,1-live)+(still?0:.008f*power*sin1(beat*.5f)));axisX=X*c-Z*s;axisZ=Z*c+X*s;}
 const V sand=rgb(0xab8b50),brown=rgb(0x806239),gold=rgb(0xc4a667),blue=rgb(0x1c86f2),white=rgb(0xf6f1e4),hem=rgb(0xcdb58a),ink=rgb(0x2b211a);
 const MantaRayKind kind={spottedStingrayCut,12,a.self.male()?.535f:.560f,.20f,.24f,.9f,7.4f,0,{}};
 // The round disc needs no finer skin than it has at 8 m.
 Beast plain=b;plain.close=false;
 MantaRay ray(plain,kind,beat,power,-.085f*mx(rest,.6f*eat)-.05f*(1-live)+.010f*live*b.idle.breath,0);
 ray.skin([&](const Spot &s){
  const float n=blot(s.x+own,s.y,0,.10f),r=root(sq(s.x/.61f)+sq(s.y/kind.span));
  if(s.top<0)return mix(white*(.96f+.06f*n),hem,.7f*sm(.80f,.98f,r));
  const V c=mix(mix(sand,brown,.60f*sm(.75f,.15f,r)*(.55f+.6f*n)),gold,.55f*sm(.70f,1,r));
  return s.top>0?c*(.93f+.14f*n):mix(c,hem,.5f);
 });
 const float ex=.375f,ey=.128f;
 if(crowdLOD<2){
  Fans f(6);const U who=encounter::identity(a.id);
  // Blue spots, large in the middle and small towards the rim.
  const int spots=b.close?62:b.near?50:b.far?10:22;
  for(int i=0;i<spots;i++){
   const U h=hash(who*41+i);
   const float r=.90f*root((i+.5f)/spots),t=2.39996f*i+own+.35f*(rand1(h)-.5f),x=.60f*r*cos1(t),y=kind.span*r*sin1(t);
   if(sq((x-ex+.05f)/.12f)+sq((ab(y)-ey)/.07f)<1)continue;
   const float R=mix(.030f,.014f,sm(.1f,.95f,r))*(.72f+.55f*rand1(h+1))*(b.close?1:b.near?1.06f:b.far?1.9f:1.3f);
   ray.mark(f,x,y,1,R*1.10f,R,TAU*rand1(h+2),blue,.005f);
  }
  if(b.near)for(int j=-1;j<=1;j+=2){
   // Breathing holes behind the eyes open and close with each breath.
   ray.mark(f,ex-.105f,j*(ey+.004f),1,.046f,.031f,-.35f*j,mix(sand,brown,.7f),.004f);
   ray.mark(f,ex-.102f,j*(ey+.006f),1,.034f,.017f+.005f*b.idle.breath*live,-.35f*j,ink,.008f);
   for(int i=0;i<5;i++)ray.mark(f,.265f-.045f*i,j*(.135f-.010f*sq(i-1.f)*.5f),-1,.024f,.0055f+.0015f*b.idle.breath*live,j*1.35f,ink,.005f);
  }
  if(b.near){
   ray.mark(f,.432f,0,-1,.022f,.052f,0,hem,.005f);
   ray.mark(f,.405f,0,-1,.009f+.008f*eat*(.5f+.5f*sin1(5*T+own)),.040f,0,ink,.008f);
  }
 }
 spottedStingrayEyes(b,ray,ex,ey,.044f*(1+.18f*young),.45f*(1-b.idle.blink)*live+.25f*(1-live),rgb(0xf5c832),mix(sand,gold,.15f));
 mantaRayStrap(ray,.14f,.24f);
 spottedStingrayTail(b,1.28f,beat,live*(still?.04f:.09f)*(1-.6f*rest),mx(rest,1-live),mix(sand,brown,.35f),white,blue);
 static constexpr Station line[]={{-1,0,.01f,.01f,.01f},{1,0,.01f,.01f,.01f}};
 Fish fins(b,line,2,{0,1,0});
 // Pelvic fins beside the root of the tail.
 const float dip=-.030f*mx(rest,1-live);
 if(!b.far)for(int j=-1;j<=1;j+=2)fins.fin({{-.44f,.13f,.006f},{-.60f,.25f,.004f},{-.735f,.150f,dip},{-.70f,.06f,.002f},{-.53f,.02f,.006f},.014f,{0,0,.012f*power*sin1(beat-5)}},j,[&](const Spot &s){return s.top<0?white:mix(sand,gold,.6f*s.u);},5,8);
 if(b.near&&a.self.male()&&a.self.grown>.6f)for(int j=-1;j<=1;j+=2)rod(pos(-.54f,j*.050f,-.018f),pos(-.745f,j*.062f,-.020f),b.k*.015f,b.k*.009f,mix(hem,sand,.6f),6);
 origin=O;axisX=X;axisZ=Z;
}
}
