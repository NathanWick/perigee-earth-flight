#pragma once
// Red-bellied piranha. A deep disc, steel grey with glittering scales, fire red
// from the throat to the anal fin, a blunt head and a heavy lower jaw that
// juts out under the snout. The young are pale silver with dark spots.
#include "rainbow-trout.h"
#include "blue-tang.h"
namespace beasts {
// A row of small triangular teeth along one jaw. at(x,j) is a place on its
// edge, up is 1 for teeth that point up and -1 for the upper jaw.
template<class At> void piranhaTeeth(const Beast &b,At at,const float *x,int n,float wide,float tall,float up){
 Fans fans(4);const V Z=norm(axisZ);
 for(int j=-1;j<=1;j+=2)for(int i=0;i<n;i++){
  const V c=at(x[i],j),d=norm(at(x[i]+.006f,j)-at(x[i]-.006f,j)),out=norm(cross(d,Z)*float(j)+Z*.5f);
  const float w=wide*b.k,h=tall*b.k*(1-.04f*i)*up;const V ivory=rgb(0xfffdf0),root0=rgb(0xe4d3b8);
  bodyChip::Knot *r=fans.add({c+Z*(.35f*h)+out*(.25f*w),out,ivory});
  const V tip=c+Z*h+out*(.10f*w),foot=c,front=c+d*(.5f*w),back=c-d*(.5f*w);
  const V rim[]={front,tip,back,foot};
  for(int e=0;e<=4;e++){const int g=j*up>0?e%4:(4-e)%4;r[e]={rim[g],out,g==1?ivory:root0};}
 }
}
void draw44(const Call &a){
 Beast b=loose(a);
 const V O=origin,X=axisX,Y=axisY,Z=axisZ;
 // Ahead of the mouth's corner this is only the upper jaw.
 static constexpr Station body[]={
  {-.470f,.004f,.012f,.058f,.056f},{-.430f,.004f,.021f,.058f,.055f},{-.370f,.004f,.034f,.080f,.076f},{-.270f,.002f,.058f,.172f,.152f},
  {-.150f,0,.084f,.270f,.222f},{-.020f,0,.108f,.322f,.256f},{.090f,0,.122f,.330f,.264f},{.190f,0,.128f,.304f,.253f},
  {.270f,-.002f,.124f,.254f,.226f},{.335f,-.006f,.113f,.202f,.172f},{.385f,-.012f,.100f,.162f,.088f},{.425f,-.020f,.086f,.128f,.050f},
  {.460f,-.027f,.069f,.090f,.030f},{.483f,-.032f,.049f,.055f,.022f},{.496f,-.034f,.020f,.022f,.012f}};
 static constexpr Station jaw[]={{.270f,-.128f,.092f,.020f,.082f},{.350f,-.124f,.108f,.022f,.081f},{.400f,-.108f,.102f,.020f,.076f},{.445f,-.092f,.088f,.019f,.068f},
  {.480f,-.080f,.069f,.018f,.057f},{.506f,-.071f,.046f,.017f,.042f},{.519f,-.065f,.018f,.013f,.020f}};
 static constexpr TroutFin
  dorsal={{.035f,0,.290f},{-.165f,0,.225f},{-.085f,0,.455f},{-.150f,0,.385f},{-.225f,0,.300f},6,.010f,.10f,0,.30f},
  fat={{-.318f,0,.115f},{-.358f,0,.080f},{-.374f,0,.152f},{-.398f,0,.150f},{-.402f,0,.112f},2,.008f,.25f,0,.15f},
  anal={{-.110f,0,-.215f},{-.372f,0,-.062f},{-.205f,0,-.345f},{-.285f,0,-.205f},{-.432f,0,-.112f},7,.010f,.10f,0,.25f},
  tail={{-.440f,0,.056f},{-.440f,0,-.050f},{-.645f,0,.196f},{-.592f,0,.006f},{-.640f,0,-.184f},8,.014f,0,.38f,.50f},
  breast={{.205f,.112f,-.105f},{.180f,.104f,-.150f},{.040f,.225f,-.165f},{.005f,.200f,-.215f},{.075f,.135f,-.235f},4,.007f,.5f,0,0},
  pelvic={{.055f,.048f,-.235f},{.005f,.038f,-.232f},{-.035f,.090f,-.325f},{-.070f,.070f,-.318f},{-.065f,.045f,-.275f},3,.006f,.25f,0,0};
 const bool still=a.mounted||foldBody>0,crowd=crowdLOD>1;
 const float young=sm(.45f,.10f,a.self.grown),male=a.self.male()?1-young:0,cow=1-male-young;
 const float own=b.idle.seed,go=b.move.go,fast=b.move.gallop,live=still?0:1,rest=live*b.rest;
 // Every few seconds it darts ahead with two quick beats and drifts back.
 const float at=T*.42f+7*own,beat=at-fl(at),nerve=live*(1-.8f*go)*(1-rest);
 const float dart=sm(0,.20f,beat)*sm(.55f,.24f,beat)*nerve,ahead=sm(0,.22f,beat)*sm(1,.26f,beat)*nerve;
 // It opens wide, snaps shut and shakes its head to tear.
 const float eat=encounter::drinking?0:live*b.eat,jaws=T*1.7f+own,bite=jaws-fl(jaws);
 const float open0=eat*sm(0,.45f,bite)*sm(.72f,.56f,bite),tear=eat*sin1(TAU*2*bite)*sm(.55f,.70f,bite)*sm(1,.85f,bite);
 const float look=live*mx(-.3f,mn(.3f,.35f*encounter::gaze(a.x,a.y,a.heading,a.id).angle));
 if(live>0){
  const float flick=(sm(-.25f,.25f,sin1(TAU*(.21f*T+own)))-.5f)*nerve,yaw=.22f*flick+.08f*tear,c=cos1(yaw),s=sin1(yaw);
  axisX=X*c+Y*s;axisY=Y*c-X*s;
  tangLean(.14f*flick+.05f*tear+.10f*rest,.20f*eat-.10f*open0+.10f*rest);
  origin=O+axisX*(.055f*ahead+.05f*eat*sm(.40f,.60f,bite)*sm(1,.65f,bite));
 }
 Fish f(b,body,15,{a.phase*5.6f+T*1.9f+TAU*(own+2*sm(0,.48f,beat)),.52f,(.075f+.10f*go+.03f*fast+.08f*dart)*(1-.4f*rest),.16f,3.0f,false,look+.06f*tear},
  1+.08f*cow-.06f*young,1-.03f*young,1+.05f*cow-.07f*young);
 // In a crowd the trunk stands in for the jaw.
 if(crowd)for(int i=10;i<14;i++)f.Dn[i]+=.085f;
 const V steel=mix(rgb(0x7f8f98),rgb(0xb9c4c2),young),back=mix(rgb(0x36454f),rgb(0x76878a),young),silver=rgb(0xc3cbc8),ink=rgb(0x171a1f);
 const V red=mix(mix(rgb(0xe8401a),rgb(0xe8622a),cow),rgb(0xe9b496),young),fire=mix(mix(rgb(0xf4691f),rgb(0xf58a35),cow),rgb(0xf3e6d8),young);
 auto coat=[&](const Spot &q){
  const float t=q.top;
  V col=mix(mix(silver,steel,sm(-.35f,.25f,t)),back,sm(.30f,.92f,t));
  // The red climbs to the cheek and sinks towards the anal fin.
  const float line=mix(-.88f,-.02f,sm(-.34f,.26f,q.x))-.16f*sm(.30f,.46f,q.x);
  col=mix(col,mix(fire,red,sm(-1,-.55f,t)),sm(line+.20f,line-.16f,t)*sm(-.40f,-.22f,q.x));
  col=mix(col,back,.45f*(1-young)*sm(.11f,.02f,ab(q.x-.115f))*sm(.34f,.05f,ab(t-.22f)));
  col=mix(col,ink,.55f*(1-young)*sm(-.40f,-.47f,q.x));
  return col*(.94f+.12f*blot(q.x,q.y,q.z,.05f));
 };
 const V gum=rgb(0x7a2f30);
 f.skin([&](const Spot &q){return b.near&&q.x>.39f&&q.x<.49f&&q.top<-.80f?gum:coat(q);},22,b.close?16:18);
 const float gap=-.02f+.50f*open0+.020f*b.idle.breath*live+.10f*foldBody,hinge=.350f;
 if(!crowd)troutJaw(f,jaw,7,hinge,gap,0,[&](const Spot &q){
  if(b.near&&q.x>.36f&&q.top>.80f)return gum;
  return mix(mix(fire,red,sm(-1,-.4f,q.top)),steel,.45f*sm(.44f,.52f,q.x)+.2f*sm(0,.6f,q.top));
 });
 // Far away a small red eye with a dark middle, and then only the middle.
 const V iris=mix(rgb(0xe2331c),rgb(0xe8a54a),young);const float eye0=.041f*(1+.22f*young);
 if(b.near)troutEye(f,.365f,.32f,eye0,iris,mix(steel,back,.45f),.50f,foldBody);
 else if(!crowd){
  FishFrame head(f,.365f);const V m=f.rest(.365f,.32f,1);
  for(int j=-1;j<=1;j+=2){
   if(!b.far)oval(pos(m.x,j*(m.y-.006f),m.z),{.034f,.016f,.034f},iris,7);
   oval(pos(m.x+.002f,j*m.y,m.z),{.019f,.018f,.019f},ink,b.far?4:6);
  }
 }
 static constexpr TroutPlace lip[]={{.478f,-.62f},{.455f,-.70f},{.43f,-.72f},{.405f,-.74f},{.380f,-.78f}};
 for(int j=-1;j<=1;j+=2){
  troutGill(f,{.295f,.225f,-.90f,.60f,.050f,.0065f},j,b.idle.breath,coat,mix(back,ink,.5f));
  if(b.near)troutLine(f,lip,5,j,.0075f,mix(back,steel,.35f));
 }
 if(b.near){
  static constexpr float low[]={.5180f,.5125f,.503f,.490f,.473f,.454f,.432f,.408f},high[]={.484f,.470f,.453f,.434f,.414f};
  FishFrame head(f,hinge);
  float jx[7],jz[7],jw[7],ju[7];for(int i=0;i<7;i++){jx[i]=jaw[i].x;jz[i]=jaw[i].z;jw[i]=jaw[i].w;ju[i]=jaw[i].up;}
  piranhaTeeth(b,[&](float x,int j){return pos(x,j*.84f*curve(jw,jx,7,x),curve(jz,jx,7,x)+.50f*curve(ju,jx,7,x)-(x-hinge)*gap);},low,8,.022f,.027f,1);
  piranhaTeeth(b,[&](float x,int j){const V p=f.rest(x,-.74f,j);return pos(p.x,p.y,p.z);},high,5,.018f,.022f,-1);
 }
 // The breast fins scull in turn, quicker than the tail, and close in a dash.
 const float scull=(1-.7f*go)*(1-foldBody)*(1-.5f*rest),tuck=.5f*go+.35f*fast+.25f*dart;
 auto glow=[&](const Spot &q){return mix(red,fire,.8f*q.u);};
 if(!b.far)for(int j=-1;j<=1;j+=2){
  const float w=T*4.6f+TAU*own+(j>0?0:PI);
  troutFin(f,breast,j,glow,V{.030f*cos1(w),.016f*sin1(w),.046f*sin1(w)}*scull,tuck);
  troutFin(f,pelvic,j,glow,V{0,.010f*sin1(w*.5f),.010f*cos1(w*.5f)}*scull,.7f*tuck);
 }
 const V slate=mix(rgb(0x4b545b),rgb(0x9aa6a4),young);
 auto web=[&](const Spot &q){return mix(slate,ink,.55f*q.u);};
 // A rider sits where the back fin begins, so there it moves behind and folds.
 TroutFin sail=dorsal;
 V *const pin[]={&sail.front,&sail.back,&sail.tip,&sail.pull,&sail.end};
 if(a.mounted)for(V *p:pin){p->x-=.10f;p->z-=.045f;}
 troutFin(f,sail,1,web,{0,0,0},mx(a.mounted?.6f:0,.5f*fast+.6f*foldBody+.2f*dart));
 troutFin(f,tail,1,[&](const Spot &q){return mix(mix(slate,silver,.45f*sm(.1f,.5f,q.u)),ink,mx(sm(.72f,.96f,q.u),.8f*sm(.25f,0,q.u)*(1-young)));});
 troutFin(f,anal,1,[&](const Spot &q){return mix(glow(q),ink,.75f*(1-.5f*young)*sm(.70f,1,q.u));},{0,0,0},.3f*fast);
 if(!b.far)troutFin(f,fat,1,web,{0,0,0},0,0);
 // Scales that catch the light, and the spots of the young.
 troutSpeckles(f,{-.41f,.31f,-.15f,.94f,.0060f,young>.02f?26:42},mix(mix(rgb(0xdfeef2),rgb(0xffe2a0),.3f),steel,.22f));
 if(young>.02f&&b.near){
  Fans fans(6);
  for(int j=-1;j<=1;j+=2)for(int i=0;i<13;i++){
   const float g=i*.618034f+.2f*j,x=-.36f+.048f*i,top=-.15f+.95f*(g-fl(g)),r=.020f+.005f*sin1(i*2.4f+j);
   const V p=f.rest(x,top,j),skin=coat({0,x,p.y,p.z,float(j),top}),dot=mix(skin,rgb(0x3c484d),.85f*young);
   troutMark(fans,f,x,top,j,r,r,dot,mix(skin,dot,.35f),.003f);
  }
 }
 tangCollar(f,.15f);
 origin=O;axisX=X;axisY=Y;axisZ=Z;
}
}
