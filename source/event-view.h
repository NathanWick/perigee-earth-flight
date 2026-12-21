// Event geometry lives in the opaque world pass. A hill or roof can
// obscure the meteor, ejecta or smoke from the chosen vantage point.
namespace spectacle {
int kind;float age,r,range,water;V centre,path;
API(eventPose) void eventPose(int type,float x,float y,float z,float dx,float dy,float dz,float radius,float t,float travel,float depth){
 range=travel;water=depth;
 kind=type;centre={x,y,z};path={dx,dy,dz};r=radius;age=t;
}
void draw(){
 if(!kind||count>CAP-20000)return;
 V up={0,0,1},fire=rgb(0xff9c34),core=rgb(0xfff9d6);
 float t=age;
 space(centre,0,1,0);fade=0;
 V origin=centre-modelTile;
 if(t<0){
  if(kind!=1)return;
  V head=origin+path*range,dir=path;
  float w=r*.18f;
  V side=norm(cross(dir,up));
  for(int j=0;j<10;j++){
   float a=TAU*j/10;
   V radial=side*cos1(a)+cross(dir,side)*sin1(a);
   V tail=head+dir*(w*(5+21*rand1(j+89)));
   rod(head+radial*w*.73f,tail+radial*w*1.62f,.48f*w,.02f*w,mix(fire,core,rand1(j+87)),6);
  }
  oval(head,{w,w,w},core,9);
  return;
 }
 if(kind==4){
  // A moving fire line avoids open water and rain.
  if(wet>.25f)return;
  for(int j=0;j<94;j++){
   float a=TAU*rand1(j+57),d=r*sat(t/12)*(.77f+.23f*rand1(j+338));
   V p=centre+V{cos1(a),sin1(a),0}*d;
   if(waterDepth(p.x,p.y)>.05f)continue;
   p.z=terrainZ(p.x,p.y);p=p-modelTile;
   float u=.5f+.5f*sin1(8*t+j*5.1f),size=mn(5,r*.055f)*sm(16,11,t);
   rod(p,p+V{.3f,0,1+1.5f*u}*size,size*.4f,.04f,mix(fire,core,u),5);
   if(j%2==0)oval(p+up*(size*3),V{1,1,1.6f}*size,rgb(0x62504b),5);
  }
  return;
 }
 if(kind!=1&&kind!=2&&kind!=3)return;
 bool vent=kind==3,burst=kind==2;
 if(t>(vent?18:13))return;
 float growth=1-1/(1+2*t),size=r*growth*sm(vent?18:13,vent?14:8,t);
 if(vent)origin.z=terrainZ(centre.x,centre.y);
 // A short expanding skirt of spray or dust at the contact point.
 // Keep it in the depth-tested pass with the existing plume and ejecta.
 if(kind==1&&t>0&&t<5){
  bool sea=water>=.3f;
  for(int j=0;j<36;j++){
   float a=TAU*j/36,spread=r*(1-1/(1+1.9f*t));
   V radial={cos1(a),sin1(a),0};
   float width=spread*(.14f+.14f*rand1(j+730))*sm(5,1,t);
   V centreP=origin+radial*(spread*(1.36f+.22f*rand1(j+503)))+up*(width*.42f);
   V tint=sea?rgb(0xd3f3ff):mix(rgb(0x97745a),rgb(0xe1c498),rand1(j+54));
   oval(centreP,V{1,1,sea?1.7f:1}*width,mix(tint,core,sm(.55f,0,t)),6);
  }
 }
 // Rising plume with a column, rolling cap and ground-level dust.
 for(int j=0;j<58;j++){
  float a=TAU*rand1(j+10),u=rand1(j+179),lift=vent?t*.2f+u:u;
  if(vent)lift-=fl(lift);
  float height=lift*(burst?3.6f:2.4f),radius=(burst?.17f+.8f*sm(.66f,.83f,lift):.15f+.43f*lift);
  float width=(.095f+.23f*rand1(j*17+238))*size;
  V p=origin+V{cos1(a)*radius+.18f*lift,sin1(a)*radius,height}*size;
  float heat=vent?sm(.6f,0,lift):sm(burst?5:2.3f,0,t)*(.65f+.35f*u);
  V smoke=mix(rgb(0x453c3a),rgb(0xb3a499),.67f*lift+.2f*rand1(j+54));
  if(kind==1&&water>=.3f)smoke=mix(rgb(0x7a9cad),rgb(0xf2fbff),lift);
  oval(p,V{1,1,1.18f}*width,mix(smoke,mix(fire,core,heat),heat),7);
 }
 for(int j=0;j<72;j++){
  float a=TAU*rand1(j+77),speed=root(r*9.81f)*(.46f+.99f*rand1(j+144));
  float dt=vent?t+6*rand1(j+266):t;
  if(vent)dt-=6*fl(dt/6);
  V p=origin+V{cos1(a)*.72f,sin1(a)*.72f,1.39f}*(speed*dt)-up*(4.905f*dt*dt);
  if(p.z<origin.z)continue;
  oval(p,V{1,1,1.26f}*(size*.026f),j%3?fire:rgb(0x492c28),5);
 }
}
}
