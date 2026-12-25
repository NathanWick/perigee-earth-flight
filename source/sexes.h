#pragma once
#include "lives.h"
// Male or female, how grown, and what it carries on its head. All of it
// follows from an animal's identity, its species and its size, so nothing is
// saved and every player, corpse, pet and score sees the same individual.
// The species' ways are data: `life` in its record, docs/casts.md.
namespace sexes {
using lives::Horn;
enum { Female, Male, Both };
// Before this part of a life an animal is one of the young.
constexpr float infancy=.24f,adulthood=.62f,birthSize=.57f;
struct Traits{
 int sex=Female;
 float full=1;     // Size when grown, in the units of a rig's scale.
 float grown=1;    // How far along its own growth it is, 0 to 1.
 float age=1;      // Part of a life. A lower bound once it is grown.
 float quality=1;  // How good a head of horns it was born to carry.
 float horn=0;     // Length in metres on this animal, along the curve.
 int left=0,right=0; // Antler points on each side.
 bool male()const{return sex==Male;}
 bool young()const{return age<infancy;}
};
const lives::Sexes &row(int t){return lives::all[t].sexes;}
bool known(int t){return t>=0&&t<int(sizeof(lives::all)/sizeof(*lives::all));}
int sexOf(U key,int t){
 const float males=row(t).males;
 return males<0?Both:rand1(key^0x5ec51d3bu)<males?Male:Female;
}
float stop(U key,int t){return sexOf(key,t)==Male?row(t).grow:.38f;}
// Full size of this individual. Its build does not depend on its age.
float fullSize(U key,int t){
 const auto &s=row(t);
 return lives::all[t].scale*(sexOf(key,t)==Male?s.male:s.female)*(.93f+.14f*rand1(key^0x2b90c4u));
}
// Fast at first, then slower. A male that keeps growing passes the female
// that was as big as he was at the same age.
float sizeAt(U key,int t,float age){
 const float u=sat(age/stop(key,t));
 return fullSize(key,t)*(birthSize+(1-birthSize)*(1-sq(1-u)));
}
int posedSex=-1;float posedGrowth=1;
// For portraits and tests: show every rig as this sex and age.
API(poseSex) void poseSex(int sex,float grown){posedSex=sex;posedGrowth=grown;}
Traits of(U key,int t,float k,bool adult=false){
 Traits r;if(!known(t))return r;
 const auto &s=row(t);
 r.sex=sexOf(key,t);r.full=fullSize(key,t);
 const float share=sat((k/r.full-birthSize)/(1-birthSize));
 r.grown=adult||share>.995f?1:1-root(1-share);
 float last=stop(key,t);
 if(posedSex>=0){r.sex=posedSex;r.grown=posedGrowth;last=r.sex==Male?s.grow:.38f;}
 r.age=r.grown*last;
 r.quality=posedSex>=0?1:.66f+.40f*rand1(key^0x71a9e5u);
 const float reach=r.sex==Male?s.maleHorn:s.femaleHorn;
 if(reach>0&&!r.young()){
  // Tusks and horns lengthen with the body. Antlers come late.
  const bool tines=s.horn==Horn::antler||s.horn==Horn::rack;
  const float h=tines?mix(.22f,1,sm(.3f,1,r.grown)):mix(.3f,1,sm(.2f,1,r.grown));
  r.horn=reach*h*r.quality*(tines||s.horn==Horn::ivory||s.horn==Horn::ram?1:.5f+.5f/mx(.5f,r.quality));
  if(tines){
   const float most=s.points*reach/mx(.01f,s.maleHorn);
   // A yearling carries a spike or a fork. No two sides are quite alike.
   const float p=1+(most-1)*sm(.32f,1,r.grown)*mn(1.06f,r.quality);
   r.left=int(mx(1,mn(8,p+.85f*rand1(key^0x11d5u))));
   r.right=int(mx(1,mn(8,p+.85f*rand1(key^0x9e27u))));
  }
 }
 return r;
}
// The animal a rig is about to draw. Herds and pens have no identity of
// their own and send one in the breed list. They are grown animals.
U breeds[4097];
API(petBreeds) U* petBreeds(){return breeds;}
Traits seen(U id,int t,float k){
 if(!bonds::active)return of(bonds::key(id,t),t,k);
 if(U own=bonds::identity(bonds::active))return of(own,t,k);
 const U slot=U((bonds::active-bonds::pets[0])/16);
 return of(breeds[slot]?breeds[slot]:0x51ce3u+slot,t,k,true);
}
float result[9];
API(wildTraits) float* traits(U key,int t,float k,int adult){
 if(!known(t)||!(k>0))return nullptr;
 const Traits r=of(key,t,k,adult);
 const float values[]={float(r.sex),r.grown,r.age,r.horn,float(r.left),float(r.right),r.full,float(r.young()),r.quality};
 for(int i=0;i<9;i++)result[i]=values[i];
 return result;
}
// The size of an animal of this identity at an age, for one that is born,
// hatched or placed.
API(wildSize) float wildSize(U key,int t,float age){return known(t)?sizeAt(key,t,age):1;}

// Everything below is drawn in the rig's own axes: ahead, to the side, up.
// Beam curves back, out and up, then the tip turns in. Tines rise from its
// front. The last two or three share the crown.
void antler(V burr,int j,const Traits &a,float k,V horn,V tip,bool close,bool sweep){
 const int n=j<0?a.left:a.right;
 // Metres over the scale of the body: the rig's axes carry the scale.
 const float len=a.horn/mx(.05f,k);
 auto along=[&](float u){
  // Elk antlers lie back over the shoulders. Deer antlers stand up.
  const float back=(sweep?.62f:.36f)*sin1(2.1f*u),out=.54f*sin1(1.75f*u),up=(sweep?.66f:.74f)*u+.10f*u*u;
  return burr+(axisX*-back+axisY*(j*out)+axisZ*up)*len;
 };
 const int steps=close?7:3;
 const float thick=k*(.020f+.021f*len);
 V p=burr;
 // A burr of rough bone at the base.
 if(close)oval(burr+axisZ*.012f,V{1,1,.6f}*(.026f+.02f*len),horn*.8f,6);
 for(int i=1;i<=steps;i++){
  const float u=float(i)/steps;V q=along(u);
  rod(p,q,thick*(1-.62f*(u-1.f/steps)),thick*(i==steps&&n<2?.05f:1-.62f*u),mix(horn,tip,.55f*sq(u)),close?6:4);
  p=q;
 }
 // The beam's own end is a point too.
 V end=along(1),dir=norm(end-along(.86f));
 rod(end,end+(axisX*dot(dir,norm(axisX))+axisY*dot(dir,norm(axisY))+axisZ*dot(dir,norm(axisZ)))*(.15f*len),thick*.38f,thick*.03f,tip,close?5:3);
 for(int i=0;i<n-1;i++){
  // Brow, bez, trez, then the crown.
  const float f=n<3?.10f+.5f*i:float(i)/(n-1.f),u=.045f+.89f*root(f*f*(.6f+.4f*f))*(n<3?1:1.02f);
  V start=along(mn(.96f,u));
  const float size=len*(i==0?.46f:i==1?.36f:.40f-.022f*i)*(i>=n-2&&n>4?.85f:1);
  const float open=i>=n-2&&n>4?(i==n-2?.55f:-.35f):.16f;
  V mid=start+(axisX*(.62f-.35f*u)+axisY*(j*open*.5f)+axisZ*(.30f+.25f*u))*size;
  V top=mid+(axisX*(.16f-.12f*u)+axisY*(j*open*.35f)+axisZ*.60f)*size;
  const float r=thick*(.80f-.24f*u);
  if(close){rod(start,mid,r,r*.72f,mix(horn,tip,.25f),5);rod(mid,top,r*.72f,r*.05f,tip,5);}
  else rod(start,top,r,r*.1f,tip,3);
 }
}
// A plain curved horn: thick at the skull, swept by a turning angle.
void curved(V root,V out,V back,float len,float turn,float r,V base,V tip,int steps,float ridges=0){
 V p=root;const float bit=len/steps;
 for(int i=0;i<steps;i++){
  const float a=turn*(i+.5f)/steps,u=float(i)/steps,v=float(i+1)/steps;
  V q=p+(out*cos1(a)+back*sin1(a))*bit;
  V c=mix(base,tip,v);
  rod(p,q,r*(1-.9f*u)*(1+ridges*(i&1)),r*(1-.9f*v),ridges&&i&1?c*.82f:c,6);
  p=q;
 }
}
// What a field guide would show from behind: a male's sack and sheath, a
// female's udder. Plain shapes under the tail and belly, seen up close.
void marks(const Traits &a,int t,float hind,float belly,float gap,float k,V skin){
 const auto &s=row(t);
 if(a.sex==Male&&s.sack>0&&!a.young()){
  const float g=1.45f*s.sack*(.45f+.55f*sm(.35f,1,a.grown));
  const V c=mix(skin,rgb(0x6d4f49),.45f);
  for(int j=-1;j<=1;j+=2)oval(pos(hind,j*.026f*g,belly-.045f*g),{.036f*g,.034f*g,.062f*g},c,7);
  rod(pos(hind,0,belly+.05f),pos(hind,0,belly-.01f*g),k*.042f*g,k*.034f*g,c,6);
  rod(pos(hind+gap*.42f,0,belly+.035f),pos(hind+gap*.72f,0,belly+.012f),k*.030f*g,k*.018f*g,mix(skin,c,.3f),6);
 }
 if(a.sex==Female&&s.udder>0&&a.grown>.8f){
  const float g=s.udder;
  const V c=mix(skin,rgb(0xd99c8c),.62f);
  oval(pos(hind+.055f,0,belly+.028f-.055f*g),{.052f+.085f*g,.045f+.075f*g,.035f+.075f*g},c,8);
  for(int j=-1;j<=1;j+=2)for(int i=0;i<(t==116||t==117||t==0||t==1||t==2?2:1);i++){
   V base=pos(hind+.03f+.075f*g*i+.02f*(1-i),j*(.018f+.036f*g),belly-.02f-.095f*g);
   rod(base,base-axisZ*(.018f+.035f*g),k*(.008f+.010f*g),k*(.005f+.006f*g),c*.86f,5);
  }
 }
}
}
