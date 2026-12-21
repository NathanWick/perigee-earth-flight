#include "animals.h"
namespace zoo {
U logbook[5];
API(discoveries) U* discoveries(){return logbook;}
void show(int t,float x,float y,float a,float phase,float k,U seed){
 if(t<27||t>=total)return;
 LocalRig tile;
 auto animal=animals[t-27];Rig f=animal.rig;
 float d=root(sq(X-x)+sq(Y-y));
 if(d>(bonds::extended?155:88)||k<.01f)return;
 bool afloat=f<=seaTurtle||f==seal||f==axolotl||f==gator;
 bool fly=(f>=bee&&f<=dragonfly)||(f>=owl&&f<=bird);
 float ground=bonds::ground(x,y);
 if(!bonds::active&&modified(fl(x),fl(y)))return;
 float z=ground;
 float wave=sin1(phase*3),sway=sin1(phase*5);
 bool mounted=bonds::ridden(),swimming=afloat&&!mounted&&waterDepth(x,y)>0;
 if(swimming)z=(bonds::active?ground:freeSurface(x,y))+diveLevel(x,y,k,phase);
 if(fly&&!mounted)z+=loft>=0?loft:1.44f+.29f*wave;
 if(f==frog&&!mounted)z+=.43f*mx(0,wave)*strideWeight;
 if(!visible({x,y,z+k*.3f},k*1.76f))return;
 bonds::Capture capture(seed,t,x,y,k,a);if(capture.skip)return;
 if(!bonds::active&&d<36&&visible({x,y,z+k*.34f},k*.45f))logbook[t/32]|=1u<<(t%32);
 if(!bonds::active&&!bonds::extended)k*=sm(88,51,d);
 space({x,y,z},a,k,d);
 float catchWeight=swimming||(fly&&z>ground+.07f)?0:catchStep(encounter::identity(seed),x,y,z,k,d);
 if(!foldBody&&!mounted&&(swimming||fly)){
  // Bank around the spine. Keep the contact point and seat stationary.
  float roll=swimming?.062f*sin1(phase*2.1f+.8f):.092f*sin1(phase*2.4f)*strideWeight;
  V side=axisY;
  axisY=side*cos1(roll)+axisZ*sin1(roll);
  axisZ=axisZ*cos1(roll)-side*sin1(roll);
 }
 V c=rgb(animal.color),m=rgb(animal.accent),ink=rgb(0x121729),milk=rgb(0xfaf5df);
 // Scale only visual thresholds. Spawning, discovery, contacts and
 // tracking above continue to measure the true distance.
 float lod=d/detailScale;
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
 if(lod>34&&k<.8f){ball(0,0,.22f,.52f,.24f,.24f,c);return;}
 if(!(mounted&&afloat)&&(!fly||loft>=0&&loft<.12f)&&!swimming&&d<18)contact(x,y,.45f*k,.32f*k,d,z,rgb(0x3c4833),true);
#include "frogs.h"
 const bool close=!crowdLOD&&lod<14;
#include "sea-life.h"
#include "invertebrates.h"
#include "mammals.h"
#include "birds.h"
#include "reptiles.h"
}
}
