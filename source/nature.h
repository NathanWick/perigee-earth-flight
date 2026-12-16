// A territory is identified by species and world coordinates. Its clock
// continues when no one is watching. No global population ticks are needed.
namespace nature {
using namespace lives;
struct Site{float x,y;U id;};
constexpr int N=zoo::total;
Site places[N];
bool ready=false;
float now;
constexpr float east[]={0,-3600,3600,0,0,-3600,3600,3600,-3600,7200};
constexpr float north[]={0,0,0,-3600,3600,-3600,3600,-3600,3600,0};
float sizeOf(int t){
 constexpr float k[]={1,1.19f,1.55f,.8f,1,1.34f,.54f,1.42f,.97f,.87f,1,.115f,1,1.7f,1.58f,1.36f,1.24f,1.03f,1.45f,1.61f,1.13f,.4f,.68f,.119f,1,1.22f,1.36f};
 return t<27?k[t]:zoo::animals[t-27].size;
}
bool swims(int t){return t==12||t==24||(t>=27&&t<=58)||t==77;}
bool flies(int t){return t==10||t==11||(t>=21&&t<=23)||(t>=79&&t<=86)||(t>=126&&t<=131);}
bool riverbank(int t){return t==17||t==18||t==65||t==73||t==76||t==85||t==86||t==124||t==125||t==133||t==134;}
bool suitable(int t,float x,float y){
 float r=shoreDistance(x,y);
 if(swims(t))return r<-.26f-.62f*sizeOf(t)||land(x,y)<.1f;
 if(riverbank(t)&&r<9998)return r>=-.22f&&r<5.5f;
 return r>.12f&&land(x,y)>.16f;
}
int groupSize(int t,U id){
 auto p=all[t];return p.lo+int(hash(id+471)%U(p.hi-p.lo+1));
}
Site choose(int t){
 int area=all[t].area;
 float x=east[area],y=north[area],u=0,v=0;
 U id=hash(0x7ac835u+U(t)*101);
 // Signature territories by each trailhead. The rest are distributed
 // along the banks, grassland and woodland surrounding that trail.
 switch(t){
 case 0:u=-7;v=16;break;
 case 1:u=-3;v=16;break;
 case 2:u=-5;v=27;break;
 case 3:u=9;v=7;break;
 case 4:u=36;v=10;break;
 case 7:u=30;v=61;break;
 case 10:u=20;v=17;break;
 case 11:u=7;v=9;break;
 case 13:u=-14;v=9;break;
 case 14:u=16;v=19;break;
 case 15:u=1;v=7;break;
 case 16:u=24;v=8;break;
 case 17:u=-19.4f;v=2;break;
 case 18:u=25;v=5;break;
 case 19:u=6;v=-72;break;
 case 20:u=84;v=13;break;
 case 21:u=5;v=44;break;
 case 22:u=-11;v=23;break;
 case 23:u=3;v=6;break;
 case 24:u=-3;v=3;break;
 case 25:u=-14;v=12;break;
 case 26:u=-60;v=18;break;
 case 27:u=-2;v=10;break;
 case 28:u=10;v=16;break;
 case 29:u=-16;v=22;break;
 case 31:u=1.75f;v=5.8f;break;
 case 33:u=-6;v=14;break;
 case 35:u=4;v=8;break;
 case 79:u=-18;v=12;break;
 case 101:u=11;v=9;break;
 case 104:u=-10;v=6;break;
 default:{
  float a=t*2.39996f,d=18+51*rand1(id);
  u=d*cos1(a);v=d*sin1(a);
  if(area==9){u*=1.45f;v=26+rand1(id+85)*102;}
  if(area==7)v-=85;
  if(!area){v=-16-30*rand1(id+45);u=15+30*rand1(id+51);}
 }
 }
 // Search for a legal patch once, independent of camera and time.
 for(int j=0;j<180;j++){
  float a=2.39996f*j,d=j*.55f,px=x+u+cos1(a)*d,py=y+v+sin1(a)*d;
  if((swims(t)||riverbank(t))&&j>28){
   float w=v+83*(rand1(id+17*j)-.5f);
   py=y+w;px=x+bend(w)*(area==2?.63f:area==8?.55f:area==4?.48f:1)+(rand1(id+33*j)-.5f)*50;
   if(area==9){px=x+u;py=y+2+16*rand1(id+j);}
  }
  if(!suitable(t,px,py)||modified(fl(px),fl(py)))continue;
  if(ab(terrainZ(px+.6f,py)-terrainZ(px-.6f,py))>1.15f)continue;
  return {px,py,id};
 }
 return {x+u,y+v,id};
}
void init(){
 if(ready)return;
 for(int t=0;t<N;t++)places[t]=choose(t);
 ready=true;
}
API(territory) int territory(int t){
 if(t<0||t>=N)return 0;
 init();Site p=places[t];params[150]=p.x;params[151]=p.y;params[152]=sizeOf(t);
 params[153]=all[t].radius;params[154]=groupSize(t,p.id);params[155]=suitable(t,p.x,p.y);
 return 1;
}
void salmon(float x,float y,float a,float phase,U id){
 float pulse=mx(0,sin1(phase*1.8f));
 V p={x,y,terrainZ(x,y)+pulse*pulse*.43f};
 if(!visible(p,.91f))return;
 bonds::Capture fish(id,24,x,y,1,a);if(fish.skip)return;
 if(sq(x-X)+sq(y-Y)<2025)seen|=1<<24;
 space(p,a,1,20);
 oval(p,{.41f,.078f,.112f},rgb(0xf77554),6);
 rod(p,pos(.42f,0,0),.105f,.035f,rgb(0x627872),5);
 face(pos(-.32f,0,0),pos(-.59f,0,.17f),pos(-.59f,0,-.17f),pack(rgb(0x844133)));
}
// Local sunlight controls the length of each
// excursion. Each family keeps a shared pace and individual feeding pauses.
struct Routine{V center;float travel,rest,eat,heading;int action;};
Routine route(int t,Site p,float time){
 auto a=all[t];
 float daylight=params[170]?params[173]:sin1(time*TAU/240+.45f),shift=.15f*(rand1(p.id)-.5f);
 float awake=a.active==night?sm(.25f,-.49f,daylight+shift):a.active==day?sm(-.27f,.45f,daylight+shift):a.active==dawn?sm(.88f,.28f,ab(daylight+shift)):1;
 bool migrant=swims(t)&&(a.home==range||a.home==shoal);
 float per=42+24*rand1(p.id+18);
 float cycle=time/per+rand1(p.id+11);cycle-=fl(cycle);
 float out=sm(.1f,.41f,cycle)*sm(.94f,.69f,cycle);
 float drive=migrant?.72f+.28f*out:out*(.14f+.86f*awake);
 float eat=sm(.35f,.5f,cycle)*sm(.74f,.59f,cycle)*awake;
 float rest=migrant?0:1-sm(.05f,.32f,drive);
 float a0=rand1(p.id+401)*TAU;
 float path=time*(swims(t)?.112f:.073f)+a0;
 float radius=a.radius*drive;
 V center={p.x+radius*cos1(path)*.76f,p.y+radius*sin1(path)*.61f,0};
 if(t==1&&p.id==45121){center={p.x+.61f*cos1(time*.2f),p.y+.8f*sin1(time*.18f),0};}
 if(t==26){center={p.x+3*cos1(time*.12f),p.y+2*sin1(time*.12f),0};rest=0;}
 if(t==16&&p.id==places[16].id&&drive>.31f){
  // The pride patrols the zebra feeding grounds.
  center=mix(center,V{places[15].x+7*cos1(path),places[15].y+6*sin1(path),0},drive*.83f);
 }
 int act=rest>.65f?0:eat>.23f?2:cycle>.7f&&!migrant?3:1;
 return {center,drive,rest,eat,path+PI*.5f,act};
}
API(scout) void scout(int t,float time){
 if(!territory(t))return;
 Routine r=route(t,places[t],time);
 if(flies(t)&&sizeOf(t)<.5f&&wet>.55f){
  r.rest=mx(r.rest,sm(.55f,.94f,wet));
  r.center=mix(r.center,V{places[t].x,places[t].y,0},r.rest);
 }
 float x=r.center.x,y=r.center.y;
 if(!suitable(t,x,y)||modified(fl(x),fl(y))){x=places[t].x;y=places[t].y;}
 params[159]=x;params[160]=y;
 params[161]=flies(t)?mix(shelters::perch(t)+.18f,t==10?13.7f:sizeOf(t)>.36f?3.7f:1.12f,1-r.rest):0;
}
// The route planner can change its mind when a path meets a column or
// a player approaches. Ease a persistent world-space pose toward the new
// goal. Never use the viewer's yaw or velocity as a position offset.
struct Track { U key; float x,y,yaw,stamp,phase; };
Track history[4096];
void followPath(U key,float &x,float &y,float &yaw,float &phase,float travel,float speed){
 U slot=hash(key)&4095;
 for(U j=0;j<8;j++){
  U i=(hash(key)+j)&4095;
  if(history[i].key==key){slot=i;break;}
  if(history[i].stamp<history[slot].stamp)slot=i;
 }
 auto &o=history[slot];
 float dt=T-o.stamp,dx=x-o.x,dy=y-o.y,d2=dx*dx+dy*dy;
 if(o.key!=key||dt<0||dt>.65f||d2>625)o={key,x,y,yaw,T,rand1(key)*TAU};
 else if(dt>.00001f){
  float d=root(d2),w=mn(dt*11/(1+dt*11),speed*dt/mx(.001f,d));
  float a=o.x+w*dx,b=o.y+w*dy;
  if(!modified(fl(a),fl(b))){o.x=a;o.y=b;}
  float delta=yaw-o.yaw;
  o.yaw+=(delta-TAU*fl(.5f+delta/TAU))*mn(.95f,dt*6);
  o.phase+=mn(dt*5,d*w*1.44f)+dt*(.09f+.16f*travel);
  o.stamp=T;
 }
 x=o.x;y=o.y;yaw=o.yaw;phase=o.phase;
}
void colony(int t,Site p,bool primary){
 float d2=sq(X-p.x)+sq(Y-p.y);
 if(d2>sq(114+all[t].radius))return;
 auto a=all[t];float k=sizeOf(t);
 bool water=swims(t),air=flies(t),bank=riverbank(t);
 int n=groupSize(t,p.id);
 bool tracked=primary&&int(params[147])==t+1;
 if(h<65)shelters::draw(t,p.x,p.y,p.id,k);
 // Distant colonies update on staggered ticks. Interpolate their root
 // motion between anchors, keeping close animals and tracking live.
 float sampleTime=now;
 Routine r;
 if(!tracked&&d2>sq(45+a.radius)&&params[145]!=3){
  struct Entry{U id;int t;float from;Routine left,right;};
  static Entry table[512];
  auto &entry=table[hash(p.id)&511];
  float span=params[144]==2?.16f:.1f;
  float phase=rand1(p.id);
  sampleTime=(fl(now/span+phase)-phase)*span;
  if(entry.id!=p.id||entry.t!=t||entry.from!=sampleTime){
   Routine left=entry.id==p.id&&entry.t==t&&ab(entry.from+span-sampleTime)<.0001f?entry.right:route(t,p,sampleTime);
   entry={p.id,t,sampleTime,left,route(t,p,sampleTime+span)};
  }
  float u=sat((now-sampleTime)/span);
  r=entry.left;r.center=mix(r.center,entry.right.center,u);
  r.rest=mix(r.rest,entry.right.rest,u);r.eat=mix(r.eat,entry.right.eat,u);
  r.heading=mix(r.heading,entry.right.heading,u);
 }else r=route(t,p,now);
 float spread=mx(.28f,mn(2.8f,k*1.55f))*(water?.67f:1);
 float influence=0;
 if((t>=13&&t<=15)&&!water){
  V hunter=route(16,places[16],now).center,delta=r.center-hunter;
  influence=sm(21,4,root(dot(delta,delta)));
  if(influence>.01f)r.center=r.center+norm(delta)*(influence*8);
 }
 // Individuals head for food, return to their shelter, and rest. During
 // bad weather flying insects stay sheltered rather than circling overhead.
 if(air&&k<.5f&&wet>.55f){
  r.rest=mx(r.rest,sm(.55f,.94f,wet));
  r.center=mix(r.center,V{p.x,p.y,0},r.rest);
  if(r.rest>.7f)r.action=5;
 }
 int live=0;
 for(int i=0;i<n;i++){
  U id=hash(p.id+4117*i);
  float birth=rand1(id+5),age=now/660+birth;age-=fl(age);
  bool young=i>0&&!water&&!air&&k>.45f&&age<.25f;
  float size=k*(i?.85f+.19f*rand1(id):1)*(young?.55f+.45f*sm(0,.25f,age):1);
  float phase=now*(.78f+rand1(id+1)*.21f)+birth*TAU;
  float a0=rand1(p.id+401)*TAU;
  float spreadAngle=i*2.39996f+a0+(1-r.rest)*.28f*sin1(phase*.39f);
  float radius=spread*root(i+.14f)*(young?.6f:1)*mix(1.21f,.77f,r.rest);
  if(n==1||(!i&&p.id==45121))radius=0;
  if(a.home==den||a.home==lives::lodge||a.home==lives::rock||a.home==burrow)radius+=r.rest*(.49f+k*.56f);
  if(t==26)radius=0;
  if(air&&shelters::perch(t)>0&&r.rest>.04f)radius*=1-.51f*r.rest;
  if(p.id==45121&&i>0)radius*=1.5f;
  float x=r.center.x+radius*cos1(spreadAngle),y=r.center.y+radius*sin1(spreadAngle);
  float motion=1-r.rest;
  float facing=r.heading+.21f*sin1(phase*.8f);
  float alarm=0;
  if(!water&&t!=26&&a.home!=lives::lodge){
   auto avoid=[&](float u,float v,float speed){
    float dx=x-u,dy=y-v,dist=root(dx*dx+dy*dy);
    float pressure=sm(mn(4,k*2.8f)+mn(8,.51f*speed),.1f,dist);
    if(pressure<=0)return;
    x+=dx*pressure*3/mx(.3f,dist);y+=dy*pressure*3/mx(.3f,dist);
    facing=angleOf(dy,dx);alarm=mx(alarm,pressure);
   };
   if(params[128])avoid(X,Y,params[129]);
   for(int j=0;j<int(params[25]);j++){
    float *q=params+26+j*6;if(q[5]>0)avoid(X+q[0],Y+q[1],q[4]);
   }
  }
  // Keep schools submerged and shoreline colonies within the bank.
  if(bank||water||shoreDistance(x,y)<0||modified(fl(x),fl(y))){
   float u=x-p.x,v=y-p.y;
   for(int j=0;j<9;j++){
    if(suitable(t,x,y)&&!modified(fl(x),fl(y)))break;
    float f=1-(j+1)/9.f;x=p.x+u*f;y=p.y+v*f;
   }
  }
  if(modified(fl(x),fl(y))||(!air&&!suitable(t,x,y)))continue;
  if(i&&alarm==0&&r.rest>.75f)facing=spreadAngle;
  if(!air&&!water)followPath(bonds::key(id,t),x,y,facing,phase,motion,6+mn(6,k*4));
  if(!tracked&&count>CAP-50000)break;
  float d=root(sq(x-X)+sq(y-Y));
  float perch=shelters::perch(t);
  float flight=air?mix(perch+.18f+.05f*sin1(phase),k>.36f?3.7f+1.17f*sin1(phase*.77f):1.12f+.29f*sin1(phase*2),motion):0;
  if(t==10)flight+=10*motion;
  int action=alarm>.01f||influence>.1f?4:r.action;
  bool claimed=false;
  for(int j=0;j<bonds::nPets&&bonds::identity(bonds::pets[j]);j++)if(bonds::identity(bonds::pets[j])==bonds::key(id,t)){claimed=true;break;}
  if(claimed)continue;
  if(tracked&&!live){
   params[148]=x;params[149]=y;params[156]=elevation(x,y)+flight+(water?.27f:.85f)*size;
   params[157]=action;
  }
  live++;
  if(d>91||!visible({x,y,elevation(x,y)+flight+.6f*size},size*2.35f+1))continue;
  resting=r.rest*(1-alarm);feeding=r.eat*(1-alarm);
  loft=air?flight:-1;
  crowdLOD=d>33||count>540000?2:d>17?1:0;
  // Do not scale an unbounded phase by a fluctuating rest weight.
  size*=sm(91,63,d);
  if(t>=27)zoo::show(t,x,y,facing,phase,size,id);
  else if(t<10||t==26)beast(t,x,y,facing,size,phase,id);
  else if(t==12)dolphin(x,y,facing,phase,id);
  else if(t==24)salmon(x,y,facing,phase,id);
  else if(air)migration::wings(x,y,elevation(x,y)+flight,facing,size,motion*sin1(phase*(k<.35f?17:6)),t,id);
  else migration::creature(t,x,y,facing,size,phase,mx(motion*.55f,mx(alarm,influence)),id);
  resting=feeding=0;loft=-1;crowdLOD=0;
 }
 if(tracked)params[158]=live;
}
void draw(){
 init();now=params[127]?params[127]:T;migration::clock=now;
 params[158]=0;
 Habitat b=habitat(X,Y);
 if((b.kind==1||b.kind==2||b.kind==4||b.kind==8||b.kind==7)&&ab(b.x)<415&&ab(b.y)<1140)migration::currents(b);
 // A wintering family on the village green, plus the rare summer
 // encounter on the north summit.
 colony(1,{-2.1f,8.7f,45121},false);
 colony(26,{18,1558,9173},false);
 int focus=int(params[147])-1;
 if(focus>=0&&focus<N)colony(focus,places[focus],true);
 for(int i=0;i<N;i++)if(i!=focus)colony(i,places[i],true);
 // Stable satellite territories throughout the contiguous reserve regions.
 int a=fl(X/41),c=fl(Y/41);
 for(int i=a-3;i<=a+3;i++)for(int j=c-3;j<=c+3;j++){
  U id=seed(i,j)^0xa957e1u;
  float x=(i+.14f+.72f*rand1(id))*41,y=(j+.14f+.72f*rand1(id+3))*41;
  if(sq(X-x)+sq(Y-y)>123*123||modified(fl(x),fl(y)))continue;
  Habitat area=habitat(x,y);
  if(sq(area.x)+sq(area.y)<sq(area.kind==9?174:88))continue;
  int which=land(x,y)<.1f?9:area.kind;
  for(int m=0;m<N;m++){
   int t=(id%N+m*37)%N;
   if(t==26||all[t].area!=which||all[t].home==lives::lodge||!suitable(t,x,y))continue;
   if(which==9&&land(x,y)<.1f&&!swims(t))continue;
   colony(t,{x,y,id},false);break;
  }
 }
}
}
