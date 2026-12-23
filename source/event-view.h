// Event geometry lives in the opaque world pass. A hill or roof can
// obscure the meteor, ejecta or smoke from the chosen vantage point.
namespace spectacle {
// The software path uses the same reciprocal depth as the surface pass.
API(eventDepth) float* eventDepth(){return depth;}
struct Body {int kind;float age,r,range,water;V centre,path,carrier;};
// Each update replaces the whole set. Never retain fragments from an
// interrupted shower or draw duplicate geometry in a different world.
constexpr int showerLimit=48;
Body bodies[showerLimit];
// Set when the page draws blasts as volumes. The splash sheet and the hoop
// are the plain picture of them. Thrown rocks stay solid either way.
bool volumes=false;
API(blastVolume) void blastVolume(int on){volumes=on;}
// Haze after a distance, then the colours of the air and of the ground there.
API(blastAir) float* blastAir(float x,float y){
 static float out[7];
 V air=haze*(1/255.f),soil=colorAt(x,y,terrainZ(x,y),1,0).lit()*(1/255.f);
 out[0]=fog(1000);out[1]=air.x;out[2]=air.y;out[3]=air.z;out[4]=soil.x;out[5]=soil.y;out[6]=soil.z;
 return out;
}
API(showerCapacity) int showerCapacity(){return showerLimit;}
int total;
API(showerPose) void showerPose(float x,float y,float z,float dx,float dy,float dz,float radius,float t,float travel,float depth,int type){
 if(total>0&&total<showerLimit)bodies[total++]={type==2||type==3?type:1,t,radius,travel,depth,{x,y,z},{dx,dy,dz}};
}
API(eventPose) void eventPose(int type,float x,float y,float z,float dx,float dy,float dz,float radius,float t,float travel,float depth){
 total=type?1:0;
 bodies[0]={type,t,radius,travel,depth,{x,y,z},{dx,dy,dz}};
}
// Attach to the just submitted body. Each member of a formation has
// its own ground datum and follows its own world-space trajectory.
API(eventPlane) void eventPlane(float along,float heading,float opening){
 if(total&&bodies[total-1].kind==2)bodies[total-1].carrier={along,heading,opening};
}
// Closed incandescent shell. The leading face is hot and compressed.
// Further back, corrugated rings stretch into the turbulent wake.
U hot(V c){return (pack(c)&0xffffff)|0x40000000;}
void entry(V head,V dir,float w,float t,bool small){
 V side=norm(cross(dir,{0,0,1})),normal=cross(dir,side);
 const int slices=small?6:16;
 V last[16],ring[16];
 const float along[]={-.92f,-.6f,-.14f,.48f,1.35f,2.55f,4.65f};
 const float radii[]={0,.78f,1,.92f,.82f,.52f,0};
 const U colors[]={0xfffff3,0xfff6ca,0xffcc61,0xff9026,0xff7223,0xfc5417,0xb43512};
 for(int row=0;row<7;row++){
  for(int j=0;j<slices;j++){
   float a=TAU*j/slices+.16f*row+.33f*t;
   float flicker=sin1(3*a+6*t-row*1.6f)+.5f*sin1(7*a-9*t);
   V lateral=side*cos1(a)+normal*sin1(a);
   float height=radii[row]*(1+(.036f+.035f*row)*flicker);
   ring[j]=head+(dir*(along[row]+(row==6?.32f*sin1(9*t):.12f*row*height*flicker))+lateral*height)*w;
  }
  if(row)for(int j=0;j<slices;j++){
   int k=(j+1)%slices;
   float streak=.5f+.5f*sin1(3*TAU*j/slices-row*.94f+6*t);
   V base=mix(rgb(colors[row]),rgb(colors[row-1]),streak);
   V c=mix(base,rgb(0xffed88),row>2?.66f*sq(streak):0);
   if(row>1)face(last[j],ring[j],last[k],hot(c));
   if(row<6)face(last[k],ring[j],ring[k],hot(mix(base,c,.55f)));
  }
  for(int j=0;j<slices;j++)last[j]=ring[j];
 }
 // Small chips decelerate away from the core, shedding shorter streaks.
 // Shrink at both ends of each lifetime so recycling cannot pop.
 for(int i=0;i<(small?4:34);i++){
  float a=TAU*rand1(i+131),phase=rand1(i+83)+t*(.46f+.67f*rand1(i+293));
  float u=phase-fl(phase),size=w*(.035f+.095f*rand1(i+652))*sm(0,.13f,u)*sm(1,.7f,u);
  V spread=side*cos1(a)+normal*sin1(a);
  V p=head+(dir*(.3f+(4+16*rand1(i+88))*u)+spread*(.8f+u*(.6f+3*rand1(i+239))))*w;
  V tip=p+dir*(size*(3+11*rand1(i+172)));
  U bright=hot(mix(rgb(0xffffb0),rgb(0xff6c1c),u));
  face(p-normal*size,tip,p+normal*size,bright);
  face(p-side*size,tip,p+side*size,bright);
 }
}
// The splash is a spreading sheet that breaks into falling droplets.
// On dry ground it is a lower, slower skirt of entrained dust.
void eject(V origin,float t,bool sea,float r,int particles){
 if(t<=0||t>=6)return;
 const int n=particles<24?16:64;
 V base[64],crest[64];
 float expansion=1-1/(1+2.1f*t);
 for(int j=0;j<n;j++){
  float a=TAU*j/n,noise=.52f*rand1(j+243)+.24f*sin1(5*a)+.24f*sin1(11*a);
  V radial={cos1(a),sin1(a),0};
  float lift=(sea?.24f:.11f)*r*(1+.93f*noise)*expansion*sm(sea?2.3f:3.1f,.28f,t);
  base[j]=origin+radial*(r*expansion*(1.22f+.12f*noise))-V{0,0,.028f*r};
  crest[j]=base[j]+radial*(lift*.75f)+V{0,0,lift};
 }
 if(!volumes||particles<24)for(int j=0;j<n;j++){
  int k=(j+1)%n;
  V col=mix(sea?rgb(0xb9efff):rgb(0xc1986a),rgb(0xffde91),sm(.7f,0,t));
  surface(base[j],crest[j],base[k],col);
  surface(crest[j],crest[k],base[k],col);
 }
 for(int j=0;j<particles;j++){
  float a=TAU*rand1(j+78),speed=root(r*9.81f)*(.38f+1.13f*rand1(j+144));
  float life=sm(6,3,t),v=speed*(sea?1.68f:1.08f);
  V radial={cos1(a),sin1(a),0},up={0,0,1};
  V p=origin+radial*(speed*t)+up*((v-4.905f*t)*t);
  if(p.z<origin.z)continue;
  float w=r*(.005f+.016f*rand1(j+468))*life*expansion;
  V tail=p-(radial*speed+up*(v-9.81f*t))*(.034f+rand1(j+81)*.15f)*life;
  V color=sea?rgb(0xd3f6ff):mix(rgb(0x593224),rgb(0xff9b24),sm(4,0,t)*rand1(j+149));
  rod(p,tail,w,0,color,4);
  if(!sea&&j%3==0)oval(p,V{1,.81f,1.13f}*(w*1.6f),color,5);
 }
}
// A short-lived, expanding condensation collar. The bright inner lip
// moves out ahead of the ground debris, clipping naturally into hills.
void pressure(V origin,float t,float r){
 constexpr float life=1.3f;
 if(t<.015f||t>=life)return;
 float roll=sm(0,.14f,t)*sm(life,.23f,t);
 float radius=343*t,w=mn(.064f*r,.03f*radius)*roll;
 V lastA={},lastB={};
 for(int j=0;j<=104;j++){
  float a=TAU*j/104;
  V run={cos1(a),sin1(a),0};
  V p=origin+run*radius+V{0,0,mn(.22f*r,radius*.19f)+w*(sin1(8*a)+.4f*sin1(23*a))};
  V inner=p-run*(1.5f*w)+V{0,0,w*(1+.46f*sin1(12*a))};
  if(j){
   U color=hot(mix(rgb(0xb6c8d1),rgb(0xfff8df),roll));
   face(lastA,p,inner,color);face(inner,lastB,lastA,color);
  }
  lastA=p;lastB=inner;
 }
}
// Local axes are right, forward and up. The camera and guide use these
// same offsets from the impact point, including the instant of release.
// A light aircraft jumps up, then settles into a climb. The same path is
// heard in world-events.js, `aircraft`.
inline float climbing(float t){return t<4?2*mx(t,0)*mx(t,0):32+16*(t-4);}
void flyover(V base,const Body &body){
 float height=body.range,t=body.age;
 V offsets=body.path,carrier=body.carrier;
 V f={0,carrier.y,0},u={0,0,1};
 V c=base+V{0,carrier.x,height+climbing(t)};
 fade=fog(root(dot(c-eye+modelTile,c-eye+modelTile))*.35f);
 V top=rgb(0xa2b7c5),dark=rgb(0x25354b),mid=rgb(0x526b81),stripe=rgb(0xf3b74c);
 rod(c-f*23+u*2,c-f*6,.9f,3.4f,mid,10);
 rod(c-f*6,c+f*15,3.4f,3.1f,top,10);
 rod(c+f*15,c+f*21,3.1f,.9f,mid,10);
 oval(c+f*15+u*2,{2.35f,3.8f,1.75f},dark,8);
 rod(c-f*23+u*2,c-f*26+u*9,2.2f,.7f,mid,5);
 rod(c-f*26+u*9,c-f*26+u*10,.77f,.68f,stripe,5);
 for(int sign=-1;sign<=1;sign+=2){
  V side={float(sign),0,0};
  auto wing=[&](V p,float span,float chord,float sweep){
   V tip=p+side*span-f*sweep;
   V a=p+f*chord,b=p-f*chord,d=tip+f*(chord*.24f),e=tip-f*(chord*.24f);
   for(int j=-1;j<=1;j+=2){
    V m=p+u*(.22f*chord*j);
    surface(a,d,m,top);surface(d,e,m,mid);surface(m,e,b,mid);
   }
   rod(tip-f*(chord*.22f),tip+f*(chord*.22f),.43f,.4f,stripe,5);
   oval(tip,{.48f,.48f,.48f},rgb(sign<0?0xff4834:0x47ffbc),5);
  };
  wing(c+u,34,6,12);wing(c-f*21+u*2,11,2.6f,5);
  for(int j=0;j<2;j++){
   V jet=c+side*(10.f+8*j)-f*(2.8f+3*j)-u;
   rod(jet-f*4,jet+f*4,1.2f,1.7f,mid,8);
   rod(jet+f*4,jet+f*4.25f,1.72f,1.43f,dark,8);
   rod(jet-f*4,jet-f*4.6f,1.2f,.96f,dark,8);
  }
 }
 if(t>=0||offsets.z>=height)return;
 float open=carrier.z,fall=height-offsets.z;
 V load=base+offsets;
 V axis=norm(f*(.98f-.93f*open)-u*sm(0,14,fall)+V{.115f*open*sin1(6*t),0,0});
 V clasp=load-axis*5;
 rod(load-axis*4,load+axis*2,1.5f,2.05f,dark,9);
 rod(load+axis*2,load+axis*4,2.05f,.38f,stripe,9);
 rod(load-axis*4,clasp,1.5f,2.f,mid,6);
 rod(load+axis*.7f,load+axis*1.4f,2.08f,2.08f,rgb(0xfff0d1),8);
 if(open<.002f)return;
 // Inflate pleated panels from the attachment point. Ribs and guy
 // lines share their rim vertices so the lines cannot drift loose.
 V up=norm(u-f*(.31f-.16f*open)+V{.1f*sin1(6*t),0,0});
 V right=norm(cross(up,f)),along=cross(right,up);
 V hub=clasp+up*(18*root(open));
 float span=13*open*(1+.06f*sin1(open*PI));
 V prev[4]={};
 for(int i=0;i<=24;i++){
  float a=TAU*(i%24)/24;
  V run=right*cos1(a)+along*sin1(a);
  float billow=(i&1)?.09f:0;
  V rim=hub+run*(span*(1+billow))+up*(span*(billow+.035f*sin1(3*a+7*t)));
  V row[]={rim,hub+run*(span*(.81f+billow))+up*(span*.43f),
           hub+run*(span*.44f)+up*(span*(.65f+billow*.48f)),hub+up*(span*.71f)};
  if(i){
   V cloth=rgb(((i-1)/2)%3?0xfff4cb:0xf16129)*((i&1)?.93f:1.09f);
   for(int j=0;j<3;j++){
    face(prev[j],row[j],prev[j+1],hot(cloth*(.68f+.16f*j)));
    if(j<2)face(row[j],row[j+1],prev[j+1],hot(cloth*(.76f+.12f*j)));
   }
   if(!(i&1))rod(clasp,rim,.145f,.105f,rgb(0xf5edd9),3);
  }
  for(int j=0;j<4;j++)prev[j]=row[j];
 }
}
// Specialise a single known event for renderers without a live world.
// This avoids linking unrelated fire, weather and water simulation state.
template<int fixedKind=0> void drawBody(const Body &body,bool fragment){
 if(count>vertexLimit-20000)return;
 int kind=fixedKind?fixedKind:body.kind;float age=body.age,r=body.r,range=body.range,water=body.water;
 V centre=body.centre,path=body.path;
 V up={0,0,1},fire=rgb(0xff9c34),core=rgb(0xfff9d6);
 float t=age;
 Placed site;
 space(centre,0,1,0);fade=0;
 V origin=centre-modelTile;
 if(kind==2&&range>0&&body.carrier.y!=0){
  flyover(origin,body);
  fade=0;
 }
 if(t<0){
  if(kind!=1)return;
  if(fragment&&!visible(centre+path*range,5*r))return;
  entry(origin+path*range,path,r*.14f,t,fragment&&total>8);
  return;
 }
 if(kind==1||kind==2){
  const bool small=fragment&&total>8;
  if(small&&(t>6||!visible(centre,5*r)))return;
  // Nuclear fronts use the depth-clipped atmospheric pass, including
  // the approach to the viewer. Don't draw a second opaque hoop.
  if(!small&&kind==1&&!volumes)pressure(origin,t,r);
  eject(origin,t,water>=.3f,r,small?12:fragment?64:220);
  return;
 }
 if(kind!=3||t>18)return;
 float growth=1-1/(1+2*t),size=r*growth*sm(18,14,t);
 origin.z=terrainZ(centre.x,centre.y);
 for(int j=0;j<58;j++){
  float a=TAU*rand1(j+10),lift=t*.2f+rand1(j+179);
  lift-=fl(lift);
  float height=lift*2.4f,radius=.15f+.43f*lift;
  float width=(.095f+.23f*rand1(j*17+238))*size;
  V p=origin+V{cos1(a)*radius+.18f*lift,sin1(a)*radius,height}*size;
  float heat=sm(.6f,0,lift);
  V smoke=mix(rgb(0x453c3a),rgb(0xb3a499),.67f*lift+.2f*rand1(j+54));
  oval(p,V{1,1,1.18f}*width,mix(smoke,mix(fire,core,heat),heat),7);
 }
 for(int j=0;j<72;j++){
  float a=TAU*rand1(j+77),speed=root(r*9.81f)*(.46f+.99f*rand1(j+144));
  float dt=t+6*rand1(j+266);
  dt-=6*fl(dt/6);
  V p=origin+V{cos1(a)*.72f,sin1(a)*.72f,1.39f}*(speed*dt)-up*(4.905f*dt*dt);
  if(p.z<origin.z)continue;
  oval(p,V{1,1,1.26f}*(size*.026f),j%3?fire:rgb(0x492c28),5);
 }
}
void draw(){
 for(int i=0;i<total;i++)drawBody(bodies[i],i>0);
}
}
