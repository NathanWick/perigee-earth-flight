// Where a bird of the air is at any moment, worked out straight from the
// clock. A flock takes off from its home, climbs to a height that suits its
// kind, travels or circles there and comes down again. Nobody plays the time
// in between, so a far flock, a near one and another player's agree. Close
// birds steer along this path with real turns and speeds (fly in minds.h).
namespace skyway {
constexpr float dive=1.5f; // Steepest part of a smooth climb, against its mean.
bool lives(int t){return t>=0&&t<N&&all[t].wings.style!=lives::Wings::ground;}
struct Leg{bool up;float s,span,top;U id;};
float climb(const lives::Wings &w){return w.style==lives::Wings::soar?6.f:4.2f;}
float sink(const lives::Wings &w){return w.style==lives::Wings::soar?9.f:5.5f;}
Leg leg(int t,U home,float time){
 const auto &w=all[t].wings;
 const float length=.85f+.3f*rand1(home+91),cycle=(w.aloft+w.rest)*length;
 const float n=time/cycle+rand1(home+92),turn=fl(n);
 Leg q;q.id=hash(home^(U(int(turn))*977u+0x51u));q.span=w.aloft*length;
 q.s=(n-turn)*cycle-w.rest*length;q.up=q.s>0;
 // As high as its kind goes, and no higher than it can climb and leave.
 q.top=mn(mix(w.low,w.high,rand1(q.id+3)),.85f*q.span/(dive/climb(w)+dive/sink(w)));
 return q;
}
// How far the flock has left the ground behind, 0 to 1.
float away(const Leg &q,float s){return sm(0,mn(12,.3f*q.span),s)*sm(q.span,q.span-mn(18,.35f*q.span),s);}
// Metres from home at `s` seconds after take-off.
V along(int t,const Leg &q,float s){
 if(s<=0||s>=q.span)return {};
 const auto &w=all[t].wings;
 const float a0=TAU*rand1(q.id+5),hand=rand1(q.id+6)<.5f?-1.f:1.f,out=away(q,s);
 const float rise=mx(3,dive*q.top/climb(w)),fall=mx(3,dive*q.top/sink(w));
 V p;
 if(w.style==lives::Wings::soar){
  // Round and round in rising air that drifts over the country.
  const float r=mix(1.9f,3.1f,rand1(q.id+7))*w.pace,a=a0+hand*w.pace*s/r;
  p={w.loop*cos1(a0+.021f*s)+r*cos1(a),w.loop*sin1(1.7f*a0+.017f*s)+r*sin1(a),0};
 }else if(w.style==lives::Wings::cloud){
  const float a=a0+hand*.72f*w.pace*s/w.loop,b=2.7f*a+1.3f;
  p={w.loop*cos1(a)+.26f*w.loop*cos1(b),w.loop*.86f*sin1(a)+.26f*w.loop*sin1(b),0};
 }else{
  const float a=a0+hand*w.pace*s/w.loop,r=w.loop*(1+.22f*sin1(.61f*a+a0));
  p={r*cos1(a),.9f*r*sin1(a),0};
 }
 p.x*=out;p.y*=out;
 p.z=q.top*sm(0,rise,s)*sm(q.span,q.span-fall,s)*(1+(w.style==lives::Wings::soar?.03f:.10f)*sin1(.31f*s+a0));
 return p;
}
// The same for one member. It keeps its place in the formation, which comes
// together at the ends, where everyone uses the same air.
V place(int t,const Leg &q,int i,float k,float s){
 const auto &w=all[t].wings;
 const float rank=float((i+1)/2),wing=i&1?-1.f:1.f;
 if(w.style==lives::Wings::soar){
  V p=along(t,q,s-3.2f*i);p.z+=.07f*q.top*i*away(q,s-3.2f*i);return p;
 }
 if(w.style==lives::Wings::cloud){
  // A loose ball that folds through itself while it travels.
  const float late=s-.10f*i,open=away(q,late),r=(1+1.35f*root(float(i)))*(1+.35f*sin1(.5f*late));
  V p=along(t,q,late);
  p.x+=open*r*cos1(2.4f*i+.62f*late);p.y+=open*r*sin1(2.4f*i+.62f*late);p.z+=open*.75f*r*sin1(1.7f*i+.83f*late);
  return p;
 }
 // Behind and beside the one in front, clear of its wake.
 const float late=s-(.8f+1.3f*k)*rank/w.pace;
 V p=along(t,q,late),n=along(t,q,late+.2f)-p;
 const float d=root(sq(n.x)+sq(n.y));
 if(d>.001f){const float r=wing*rank*(1.1f+1.5f*k)*away(q,late)/d;p.x-=n.y*r;p.y+=n.x*r;}
 p.z+=.35f*k*rank*away(q,late);
 return p;
}
// One bird now, in metres on the chart and above sea level. `x`, `y` is where
// it stands between flights and `roost` the height of its branch, or 0.
struct Course{bool has=false,up=false;double x,y,homeX,homeY;float z,homeZ,vx,vy,vz,low;bool branch;};
Course course;
// The height of the land under a home hardly ever changes. A colony asks for
// it many times in every frame, so remember it for a second.
struct Spot{float x,y,z,at;U edits;} spots[512];
float homeLand(float x,float y,U id){
 Spot &s=spots[id&511];
 if(s.x!=x||s.y!=y||s.edits!=::revision+1||T<s.at||T-s.at>1)s={x,y,elevation(x,y),T,::revision+1};
 return s.z;
}
// Waterfowl swim, walk and feed like other animals between their flights, and
// take to the air once they are no longer chicks.
bool fowl(int t){return lives(t)&&!flies(t);}
bool grown(int t,float age){return lives(t)&&(flies(t)||age>.3f);}
// Where one of them comes down: its own place in the group, on shallow water
// if the home has any, or else on the bank.
struct Shore{U id;float homeX,homeY,x,y,at;U edits;} shores[1024];
const Shore &shore(int t,const Site &p,int i,float k){
 const U id=hash(p.id+4117u*i+t);
 Shore &s=shores[id&1023];
 if(s.id==id&&s.homeX==p.x&&s.homeY==p.y&&s.edits==::revision+1&&T>=s.at&&T-s.at<20)return s;
 s={id,p.x,p.y,p.x,p.y,T-3*rand1(id),::revision+1};
 const float turn=TAU*rand1(p.id+401),own=i*2.39996f+turn,apart=(.4f+1.1f*k)*root(float(i));
 bool dry=false;
 for(int j=0;j<26;j++){
  // The whole group tries the same places, so it stays together.
  const float a=turn+j*2.39996f,r=j?1.6f*root(float(j)):0,close=1-.03f*j;
  const float x=p.x+r*cos1(a)+close*apart*cos1(own),y=p.y+r*sin1(a)+close*apart*sin1(own);
  if(commons::which(x,y)>=0||modified(fl(x),fl(y)))continue;
  // As deep as they may walk in, and for a swimmer deep enough to float.
  const float depth=waterDepth(x,y);
  const bool wet=depth>(t==17?.05f:.26f*k)&&depth<mx(.36f,.54f*k)&&land(x,y)>.14f;
  if(wet||!dry&&depth<.02f&&suitable(t,x,y)){s.x=x;s.y=y;dry=true;}
  if(wet)break;
 }
 return s;
}
Course chart(int t,const Site &p,int i,float k,float awake,float time,float x,float y){
 Course c;c.has=true;c.low=all[t].wings.low;
 // The group sits along the branch that carries the nest, leader at the tip.
 const float height=shelters::livesInTree(t)?shelters::perch(t,p.id):0;
 c.branch=height>0&&i<6;
 float z;
 if(c.branch){
  const auto &b=shelters::hosts[hash(p.id)&1023];
  const float a=TAU*rand1(p.id+401),r=minds::dist(b.tree.x-p.x,b.tree.y-p.y),step=mn(.34f*i,r*.8f);
  c.homeX=p.x-step*cos1(a);c.homeY=p.y-step*sin1(a);
  z=homeLand(p.x,p.y,p.id)+height+(i?-.12f-.65f*(step+.22f)/(r+.22f):.03f);
 }else if(fowl(t)){
  const Shore &s=shore(t,p,i,k);
  c.homeX=s.x;c.homeY=s.y;z=homeLand(s.x,s.y,s.id)+mx(0,waterDepth(s.x,s.y));
 }else{
  if(waterDepth(x,y)>.03f||modified(fl(x),fl(y))){x=p.x;y=p.y;}
  c.homeX=x;c.homeY=y;z=homeLand(x,y,p.id+19*i+7);
 }
 c.homeZ=z;c.x=c.homeX;c.y=c.homeY;c.z=z;c.vx=c.vy=c.vz=0;
 // Nobody sets out in the dark, or small in a downpour.
 const float calm=sm(.22f,.5f,awake)*(1-(k<.5f?1.f:.7f)*sm(.5f,.8f,wet))*(weather::dust()>.4f?0:1);
 const Leg q=leg(t,p.id,time);
 if(!q.up||calm<.05f)return c;
 const V a=place(t,q,i,k,q.s),b=place(t,q,i,k,q.s+.25f);
 c.up=a.z>.02f||b.z>.02f;
 c.x+=a.x*calm;c.y+=a.y*calm;c.z+=a.z*calm;
 c.vx=(b.x-a.x)*4*calm;c.vy=(b.y-a.y)*4*calm;c.vz=(b.z-a.z)*4*calm;
 return c;
}
// The surface a bird must stay above: the ground, or the water on it.
float surface(float x,float y){return elevation(x,y)+mx(0,waterDepth(x,y));}
// A hill that rises into the path lifts the path.
float clear(const Course &c,float land){
 const float over=mn(.5f*c.low,c.z-c.homeZ);
 return mx(c.z,land+mx(0,waterDepth(c.x,c.y))+over);
}
// How high above the land the bird is there.
float height(const Course &c){
 if(!c.up)return mx(0,c.homeZ-homeLand(c.homeX,c.homeY,U(int(c.homeX*7))*31u+U(int(c.homeY*7))));
 const float land=elevation(c.x,c.y);
 return mx(0,clear(c,land)-land);
}
// Pose of a bird that nobody is simulating, from its path alone.
avian::Pose pose(int t,const Course &c,U id,float bank=0){
 avian::Pose p;p.timed=true;p.bank=bank;
 const auto &w=all[t].wings;
 p.rise=c.vz;
 p.effort=!c.up?0:w.style==lives::Wings::soar?(c.z-c.homeZ<25&&c.vz>0?1:sm(.86f,.95f,sin1(T*.45f+TAU*rand1(id+4)))):
  w.style==lives::Wings::cloud?.55f+.45f*sm(-.5f,.1f,sin1(T*4.1f+TAU*rand1(id+4))):sm(-3.5f,-1.f,c.vz);
 return p;
}
float turning(const Course &c,const Course &n,float dt){
 return minds::wrap(angleOf(n.vy,n.vx)-angleOf(c.vy,c.vx))/dt;
}
}
