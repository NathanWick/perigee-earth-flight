// Weights are supplied by the browser only after digest and length checks.
// Expand a periodic regression into 128 samples once, then interpolate.
namespace gaitModel {
V weights[17],lookupTable[128];
bool active=false;
U applications=0;
API(gaitPtr) V* data(){return weights;}
API(gaitCount) U applied(){return applications;}
API(gaitEnable) int enable(int on){
 active=false;
 if(!on)return 0;
 for(int j=0;j<128;j++){
  float a=j*TAU/128;V p=weights[0];
  for(int k=1;k<=8;k++)p=p+weights[k]*sin1(k*a)+weights[8+k]*cos1(k*a);
  if(ab(p.x)>.38f||ab(p.y)>.16f||ab(p.z)>.5f)return 0;
  lookupTable[j]=p;
 }
 active=true;return 1;
}
V pose(float phase){
 float u=(phase-fl(phase))*128;int i=int(u);
 return mix(lookupTable[i&127],lookupTable[(i+1)&127],u-i);
}
struct Motion{U id;float x,y,t,phase,weight,yaw;};
Motion states[2048];
Motion& step(U id,float x,float y,float k,float heading){
 // A shared hash bucket must not reset two nearby animals every frame.
 U base=hash(id)&2047,slot=base;
 for(U j=0;j<8;j++){
  U candidate=(base+j)&2047;
  if(states[candidate].id==id){slot=candidate;break;}
  if(states[candidate].t<states[slot].t)slot=candidate;
 }
 auto &m=states[slot];
 float dt=T-m.t,dx=x-m.x,dy=y-m.y,d=root(dx*dx+dy*dy);
 if(m.id!=id||dt<0||dt>.6f||d>6)m={id,x,y,T,rand1(id),0,heading};
 else if(dt>.0001f){
  float speed=d/dt/mx(.18f,k),w=sat(speed*5);
  m.weight+=sat(14*dt)*(w-m.weight);
  m.phase+=mn(2.55f*dt,d/(.87f*mx(.18f,k)));m.phase-=fl(m.phase);
  // External displacement can be sideways. Never rotate the torso to match it.
  float delta=heading-m.yaw;
  m.yaw+=(delta-TAU*fl(delta/TAU+.5f))*sat(dt*(speed>.06f?10:2));
  m.x=x;m.y=y;m.t=T;
 }
 applications++;
 return m;
}
}
