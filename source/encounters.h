// One contact shape for pets, followers and wildlife. Only the portion of
// a real footstep entering the animal's torso can produce displacement.
// No residual velocity, separation spring, goal change or camera input.
namespace encounter {
bool feedingPrey=false,drinking=false;float fatigue=0;
float dx,dy,elapsed,pz;
double px,py;
struct Pilot{double x,y;float z;} pilot;bool entered,grounded;
// Third-person pullback changes X,Y and h without moving the pilot.
API(contactPilot) void contactPilot(double x,double y,float z,int ground){
 pilot={x,y,z};entered=true;grounded=ground;
}
bool walking,footstep;
// Above 4 times normal speed the player travels through time and is not in
// the world: nothing notices, fears or goes for them (living-clock.js).
bool absent;
API(outOfTime) void outOfTime(int on){absent=on;}
void begin(){
 static double x,y;static float time;static bool foot,hadPilot;
 px=entered?pilot.x:X;py=entered?pilot.y:Y;pz=entered?pilot.z:Z-h;
 elapsed=T-time;dx=px-x;dy=py-y;
 bool ground=!absent&&(entered?grounded:params[128]&&h<2.25f);
 walking=ground&&foot&&elapsed>0&&elapsed<=.35f&&(dx||dy)&&
         dx*dx+dy*dy<=sq(elapsed*17+.025f);
 // Never infer an approach from a survey, camera orbit or a jump cut.
 footstep=walking&&entered&&hadPilot;
 hadPilot=entered;entered=false;
 x=px;y=py;time=T;foot=ground;
}
// Horizontal capsule with a short spine and rounded ends. Return the
// planar offset and distance, so the foot cycle can absorb a small step.
V contact(double x,double y,float a,float k,double px,double py,float ux,float uy,float dt){
 float f=cos1(a),g=sin1(a),length=mn(.78f,.34f*k),radius=mn(.79f,.21f+.265f*k);
 // Sweep the footstep against the spine. Even a fast step crossing
 // the centre keeps the entry normal and cannot pull an animal back.
 float travel=root(ux*ux+uy*uy);
 if(dt<=0||travel<.00001f)return {};
 int steps=1+int(mn(40,travel/(radius*.5f)));
 for(int i=1;i<=steps;i++){
  float remaining=1-float(i)/steps,u=(px-x)-ux*remaining,v=(py-y)-uy*remaining;
  float along=mx(-length,mn(length,u*f+v*g));
  float nx=along*f-u,ny=along*g-v,d=root(nx*nx+ny*ny);
  if(d>=radius||d<.00001f)continue;
  nx/=d;ny/=d;
  float inward=nx*ux+ny*uy;
  if(inward<=0)return {};
  float depth=radius-d+remaining*inward;
  float rate=2.5f+sm(.09f,.25f,depth)*mn(5,5/mx(.65f,k));
  float n=mn(mn(.42f,dt*rate),mn(inward,depth)*mn(1,1.05f/mx(1,k)));
  return {nx*n,ny*n,n};
 }
 return {};
}
API(brush) int brush(double x,double y,float a,float k,double px,double py,float ux,float uy,float dt){
 V n=contact(x,y,a,k,px,py,ux,uy,dt);
 if(n.z<=0)return 0;
 params[235]=n.x;params[236]=n.y;return 1;
}
U identity(U id){
 if(!bonds::active)return id;
 U owner=bonds::identity(bonds::active);
 if(owner)return owner;
 return 0x866ac000u+U((reinterpret_cast<__UINTPTR_TYPE__>(bonds::active)-reinterpret_cast<__UINTPTR_TYPE__>(bonds::pets))/64);
}
// Visual attention is independent of path planning and its random stream.
// The head occasionally follows a passing walker, then resumes feeding.
struct Look{U id;float t,angle,weight;};
Look looks[512];
Look gaze(float x,float y,float a,U id){
 if(feedingPrey||bonds::ridden()||sq(x-X)+sq(y-Y)>49)return {};
 U key=identity(id);
 float dist2=36,dx=0,dy=0;
 auto notice=[&](float u,float v,float z){
  float d=sq(u-x)+sq(v-y);
  if(d>=dist2||ab(origin.z-z)>2.1f)return;
  int samples=int(root(d)*1.5f);
  for(int j=1;j<samples;j++){
   float t=float(j)/samples;
   if(modified(fl(mix(x,u,t)),fl(mix(y,v,t))))return;
  }
  dist2=d;dx=u-x;dy=v-y;
 };
 if(params[128]&&!absent)notice(X,Y,Z-h);
 for(int j=0;j<int(params[25])&&j<11;j++){
  float *p=params+26+j*6;
  if(p[5]&&sq(X+p[0]-x)+sq(Y+p[1]-y)<dist2)
   notice(X+p[0],Y+p[1],elevation(X+p[0],Y+p[1])+p[2]);
 }
 float angle=angleOf(dy,dx)-a;
 angle-=TAU*fl(.5f+angle/TAU);
 float pulse=sin1(T*(.92f+.62f*rand1(key+17))+TAU*rand1(key));
 float interest=sm(-.17f,.55f,pulse)*sm(36,6,dist2)*sm(.01f,.21f,dist2)*sm(3.03f,2.22f,ab(angle));
 float target=interest*mx(-1.05f,mn(1.05f,angle));
 U index=hash(key)&511,slot=index;
 for(U j=0;j<4;j++){
  U i=(index+j)&511;
  if(looks[i].id==key){slot=i;break;}
  if(looks[i].t<looks[slot].t)slot=i;
 }
 auto &m=looks[slot];float dt=T-m.t;
 if(m.id!=key||dt<0||dt>.45f)m={key,T,0,0};
 else{
  float rate=mn(1,dt*5.4f);
  m.angle+=mx(-dt*2.7f,mn(dt*2.7f,(target-m.angle)*rate));
  m.weight+=rate*(interest-m.weight);m.t=T;
 }
 return m;
}
// Only affect neck, collar, ears, antlers and muzzle. Restore the torso
// coordinate system before generating any legs, tail or body markings.
struct Neck{
 V p=origin,x=axisX,y=axisY;
 Neck(float pivot,float yaw){
  if(!yaw)return;
  float c=cos1(yaw),s=sin1(yaw);
  axisX=x*c+y*s;axisY=y*c-x*s;
  origin=p+(x-axisX)*pivot;
 }
 ~Neck(){origin=p;axisX=x;axisY=y;}
};
}
