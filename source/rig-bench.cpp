// Isolated in-engine poses for CPU, mesh and planted-foot testing. Test build only.
#include "earth.cpp"
API(rigFrame) int rigFrame(float time,int n){
 count=0;X=0;Y=0;Z=1.72f;h=1.72f;T=time;W=960;H=540;
 eye={0,0,Z};viewScale=.6175f;aspect=1.0977778f;fov=H/1.235f;
 front={0,1,0};right={1,0,0};up={0,0,1};haze={193,217,234};
 params[21]=0;gpu=true;resting=feeding=0;
 for(int i=0;i<n;i++){
  float *pet=bonds::pets[i];pet[0]=i+1;pet[10]=-1;pet[8]=1;bonds::active=pet;
  float x=(i%8-4)*1.55f+time*.87f,y=13+float(i/8)*1.9f;
  beast(0,x,y,0,1,time*TAU/3.25f,0);
 }
 bonds::active=nullptr;
 return count/3;
}
#ifdef GAIT_REPLAY
API(testPose) void testPose(float t){
 auto v=gaitModel::pose(t);
 params[0]=v.x;params[1]=v.y;params[2]=v.z;
}
#endif
