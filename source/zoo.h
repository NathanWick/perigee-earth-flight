#include "animals.h"
namespace zoo {
U logbook[5];
API(discoveries) U* discoveries(){return logbook;}
// Something the size of a house is seen from farther away.
float stature(float k){return mx(1,k/3.6f);}
void show(int t,float x,float y,float a,float phase,float k,U seed,float dive=1e6f){
 if(t<27||!enabled(t)&&!bonds::ridden())return;
 LocalRig tile;
 const auto self=sexes::seen(seed,t,k);
 auto animal=animals[t-27];Rig f=animal.rig;
 // Even at rest, pelagic fins scull to balance the body. Keep a small
 // individual clock independent of the stride and the path around a shoal.
 if(t>=140)phase+=.19f*sin1(T*1.67f+(seed&63));
 float d=root(sq(X-x)+sq(Y-y));
 if(d>wildlifeView::rigRange(dive<1e6f?198:bonds::wide()?155:88)*stature(k)||k<.01f)return;
 bool afloat=f<=seaTurtle||f==seal||f==axolotl||f==gator;
 bool fly=f==dragon||(f>=bee&&f<=dragonfly)||(f>=owl&&f<=bird);
 float ground=bonds::ground(x,y);
 if(!bonds::active&&modified(fl(x),fl(y)))return;
 float z=ground;
 float wave=sin1(phase*3),sway=sin1(phase*5);
 bool mounted=bonds::ridden(),swimming=afloat&&!mounted&&waterDepth(x,y)>0;
 if(dive<1e6f){swimming=true;z=dive;}
 // Ducks, swans and penguins sit on the water wherever it is too deep to stand.
 else if((f==duck||f==penguin)&&!avian::flying(t)&&!mounted&&!bonds::active&&waterDepth(x,y)>.24f*k){swimming=true;z=freeSurface(x,y);}
 else if(swimming)z=(bonds::active?ground:freeSurface(x,y))+cruise(x,y,k,phase);
 if(fly&&!mounted)z+=loft>=0?loft:1.44f+.29f*wave;
 if(f==frog&&!mounted)z+=.43f*mx(0,wave)*strideWeight;
 if(!visible({x,y,z+k*.3f+(avian::pose.open>0?modelTail.z:0)},k*(f==dragon?2.41f:1.76f)))return;
 bonds::Capture capture(seed,t,x,y,k,a);if(capture.skip)return;
 if(!bonds::active&&d<36&&visible({x,y,z+k*.34f},k*.45f))logbook[t/32]|=1u<<(t%32);
 if(dive<1e6f)k*=wildlifeView::rigSize(198,160,d);
 else if(!bonds::active&&!bonds::wide())k*=wildlifeView::rigSize(88,51,d);
 space({x,y,z},a,k,d);
 float catchWeight=beasts::has(t)||swimming||(fly&&z>ground+.07f)?0:catchStep(encounter::identity(seed),x,y,z,k,d);
 if(mounted&&f==dragon){
  // The chase camera orbits independently of the saddle. Roll the body
  // about the seat, keeping the rider planted even at full bank.
  float bank=mx(-.7f,mn(.7f,bonds::active[12]));
  V side=axisY,up=axisZ;
  axisY=side*cos1(bank)+up*sin1(bank);
  axisZ=up*cos1(bank)-side*sin1(bank);
  origin=origin+(up-axisZ)*.88f;
 }else if(!foldBody&&!mounted&&(swimming||fly)&&f!=duck&&f!=penguin&&avian::lookOf(t)<0){
  // Bank around the spine. Keep the contact point and seat stationary.
  float roll=swimming?.062f*sin1(phase*2.1f+.8f):.092f*sin1(phase*2.4f)*strideWeight;
  V side=axisY;
  axisY=side*cos1(roll)+axisZ*sin1(roll);
  axisZ=axisZ*cos1(roll)-side*sin1(roll);
 }
 V c=rgb(animal.color),m=rgb(animal.accent),ink=rgb(0x121729),milk=rgb(0xfaf5df);
 // Scale only visual thresholds. Spawning, discovery, contacts and
 // tracking above continue to measure the true distance.
 float lod=d/bonds::detail();
 int sides=lod>16?5:8;
 auto ball=[&](float l,float w,float h,float u,float v,float r,V color){oval(pos(l,w,h),{u,v,r},color,sides);};
 auto tube=[&](V a,V b,float r,float q,V color){rod(a,b,k*r,k*q,color,5);};
 auto fin=[&](V p,V q,V r,V color){surface(p,q,r,color);};
 auto eyes=[&](float l,float w,float h,float r){
  for(int j=-1;j<=1;j+=2){
   ball(l,j*w,h,r,r,r,ink);
   if(lod<11)ball(l+r*.64f,j*(w+r*.54f),h+r*.49f,r*.36f,r*.36f,r*.36f,milk);
  }
 };
 auto tag=[&](float l,float h,float r){bonds::band(pos(l-.1f,0,h),pos(l+.1f,0,h),r*k,k,.5f);};
 if(beasts::draw({t,x,y,z,a,k,phase,d,seed,self,swimming,mounted}))return;
 if(avian::flying(t))return avian::soars(t,x,y,d,k,seed,phase);
 if(const int look=avian::lookOf(t);look>=0&&!avian::twoShapes(look)){
  const float open=foldBody?0:loft>=0?sm(.05f,.55f,loft)*(1-sm(.31f,.92f,resting)):params[145]==3&&(f==owl||t==131)?0:1;
  if(open<.1f&&d<18)contact(x,y,.45f*k,.32f*k,d,z,rgb(0x3c4833),true);
  avian::tilt(open);
  avian::draw(look,t,d,k,seed,open,avian::beatAt(look,phase));
  return;
 }
 if(lod>34&&k<.8f){ball(0,0,.22f,.52f,.24f,.24f,c);return;}
 if(!(mounted&&afloat)&&(!fly||loft>=0&&loft<.12f)&&!swimming&&d<18)contact(x,y,.45f*k,.32f*k,d,z,rgb(0x3c4833),true);
#ifndef FAUNA_LOOK // The quick build of fauna-build.sh leaves the older rigs out.
#include "frogs.h"
 const bool close=!crowdLOD&&lod<14;
#include "ridge-fauna.h"
#include "sea-life.h"
#include "invertebrates.h"
#include "mammals.h"
#include "birds.h"
#include "reptiles.h"
#endif
}
}
