// Offshore migrations use a sparse chart lattice, with independent routes
// for air-breathing mammals, open water predators and the midnight zone.
// The sonar reads exactly the same position, depth and identity as the mesh.
namespace marine {
constexpr int pitch=144;
struct Body{double x,y;float z,a,k,phase;int t;U id;};
bool paused(U id){
 if(bonds::unavailable(id))return true;
 for(int j=0;j<bonds::nPets&&bonds::identity(bonds::pets[j]);j++)
  if(bonds::identity(bonds::pets[j])==id)return true;
 return false;
}
bool whale(int t){return t==48||t==49||t==50||t==140;}
template<typename Visit>
void each(double x,double y,float z,float radius,int requested,Visit visit){
 if(planet::id||z>160||!coastReady||ocean::depth(x,y)<4)return;
 const int cx=fl(x/pitch),cy=fl(y/pitch),span=1+int((radius+49)/pitch);
 float clock=params[127]?params[127]:T;
 for(int j=cy-span;j<=cy+span;j++)for(int i=cx-span;i<=cx+span;i++){
  U cell=seed(i,j)^0xe4c635bu;
  for(int zone=0;zone<3;zone++){
   // A call search never evaluates the two deep layers.
   if(requested==-1&&(zone||z+radius< -90))break;
   if(!zone&&z+radius< -90)continue;
   U id=hash(cell+73159*zone);
   constexpr int surface[]={140,49,48,29,28,140,30,50,33,27,49,29};
   constexpr int twilight[]={141,142,143,142,51,143,141,52};
   constexpr int deep[]={141,142,51,52,141,51,142,52};
   int t=!zone?surface[id%12]:zone==1?twilight[id%8]:deep[id%8];
   // Northern ice-margin belugas and warm-water reef sharks occupy
   // different latitude bands. Classify the cell, not the observer.
   float lat=ocean::latitude((j+.5)*pitch);
   if(t==50&&lat<48)t=ab(lat)<30?29:49;
   if((t==30||t==33||t==29||t==28)&&ab(lat)>40)t=48;
   if(requested==-1&&!whale(t))continue;
   if(requested>=0&&requested!=t)continue;
   double u=(i+.29+.42*rand1(id+23))*pitch,v=(j+.29+.42*rand1(id+29))*pitch;
   if(sq(float(u-x))+sq(float(v-y))>sq(radius+52))continue;
   float k=t==140?10.8f:t==143?7.8f:t==141?5.65f:t==142?1.88f:t==49?6.2f:t==48?4.2f:t==29?4:nature::sizeOf(t);
   k*=.85f+.25f*rand1(id+13);
   // Sample surface habitat at the route anchor, before adding the
   // clock-driven patrol. A whale must not blink out each time it
   // crosses an old footprint, and no surface blast culls abyssal life.
   if(!zone&&impactArea(u,v,-k*(whale(t)?.18f:1.f)))continue;
   float arc=24+22*rand1(id+97),speed=whale(t)?3.2f:t==143?4.5f:t==51||t==52?.65f:1.93f;
   float a=clock*speed/arc+TAU*rand1(id+88),phase=clock+23*rand1(id+5);
   u+=arc*cos1(a);v+=arc*sin1(a);
   float dx=u-x,dy=v-y,d2=dx*dx+dy*dy;
   if(d2>sq(radius))continue;
   float depth=ocean::depth(u,v);
   if(depth<(zone==2?830:zone==1?125:mx(8,1.66f*k)))continue;
   float tide=.5f+.5f*sin1(phase*.064f),bottom=depth-k;
   float below=whale(t)?k*.178f+mn(bottom*.64f,57)*sm(.08f,1,tide):
               zone==0?k+mn(bottom*.6f,62)*(.2f+.73f*tide):
               zone==1?76+(mn(720,bottom)-76)*(.08f+.84f*rand1(id+118))+.52f*k*sin1(a):
               bottom-16-84*rand1(id+16)-9*tide;
   below=mn(bottom,mx(.18f*k,below));
   if(d2+sq(z+below)>sq(radius))continue;
   U key=bonds::key(id,t);
   if(!paused(key))visit(Body{u,v,-below,a+PI*.5f,k,phase,t,id});
  }
 }
}
float contact[6];
API(marineSearch) float* search(double x,double y,float z,int type,float radius){
 contact[0]=-1;
 float best=mn(1800,mx(0,radius));
 each(x,y,z,best,type,[&](Body p){
  float d=root(sq(float(p.x-x))+sq(float(p.y-y))+sq(p.z-z));
  if(d>best)return;
  best=d;contact[0]=p.t;contact[1]=p.x;contact[2]=p.y;contact[3]=p.z;contact[4]=p.k;contact[5]=d;
 });
 return contact;
}
void draw(){
 each(X,Y,Z,190,-2,[&](Body p){
  if(count>vertexLimit-50000)return;
  const U key=bonds::key(p.id,p.t);
  if(bonds::nWild<2048){
   int i=bonds::nWild++;
   bonds::wild[i]={key,p.t,float(p.x),float(p.y),p.z};
   bonds::sizes[i][0]=p.k;bonds::sizes[i][1]=p.a;
   bonds::trailXY(i,p.x,p.y);
  }
  float x=p.x,y=p.y;
  if(!visible({x,y,p.z},2.1f*p.k))return;
  V before=modelTail;
  modelTail=before+V{float(p.x-x),float(p.y-y),0};
  zoo::show(p.t,x,y,p.a,p.phase,p.k,p.id,p.z);
  modelTail=before;
 });
}
}
