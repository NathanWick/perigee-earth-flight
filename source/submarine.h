// A submerged camera uses the same projected vertices and depth buffer
// as the surface. Lighting is baked into those vertices for both renderers.
namespace dive {
bool requested,active;
API(diveView) void diveView(int on){requested=on;}
constexpr V yellow=rgb(0xffb025),steel=rgb(0x21384a),black=rgb(0x172435),
 white=rgb(0xd9e9e4),glass=rgb(0x357c98),bulb=rgb(0xfff4c6);
constexpr int resolution=144;
float shadows[resolution*resolution];
float daylight;
bool vessel,flood,lit;
V lamp,r,f,u;
V lampSpace(V p){
 V h=p-lamp;
 return {dot(h,r),dot(h,u),dot(h,f)};
}
V pixel(V p){
 float iz=1/p.z;
 return {resolution*(.5f+.48f*p.x*iz),resolution*(.5f+.48f*p.y*iz),iz};
}
// Rasterize a lamp-space inverse-depth image of the actual bottom,
// wreck faces and living scenery. Skip triangles behind the lamps.
void cast(int start){
 memset(shadows,0,sizeof shadows);
 for(int i=start;i<count;i+=3){
  V a=lampSpace(verts[i].p),b=lampSpace(verts[i+1].p),c=lampSpace(verts[i+2].p);
  if(mn(a.z,mn(b.z,c.z))<.12f||mn(a.z,mn(b.z,c.z))>88)continue;
  a=pixel(a);b=pixel(b);c=pixel(c);
  int x0=mx(0,fl(mn(a.x,mn(b.x,c.x)))),x1=mn(resolution-1,fl(mx(a.x,mx(b.x,c.x))));
  int y0=mx(0,fl(mn(a.y,mn(b.y,c.y)))),y1=mn(resolution-1,fl(mx(a.y,mx(b.y,c.y))));
  if(x0>x1||y0>y1)continue;
  V j=b-a,k=c-a;
  float area=j.x*k.y-k.x*j.y;
  if(ab(area)<.001f)continue;
  for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){
   float dx=x+.5f-a.x,dy=y+.5f-a.y;
   float s=(dx*k.y-dy*k.x)/area,t=(dy*j.x-dx*j.y)/area;
   if(s<0||t<0||s+t>1)continue;
   float &cell=shadows[y*resolution+x];
   cell=mx(cell,a.z+s*j.z+t*k.z);
  }
 }
}
float cone(V p){
 V q=lampSpace(p);
 if(q.z<.04f||q.z>86)return 0;
 V h=pixel(q);
 int x=fl(h.x),y=fl(h.y);
 if(U(x)>=resolution||U(y)>=resolution)return 0;
 float cutoff=sm(1,.094f,(sq(q.x)+sq(q.y*1.22f))/(.6f+sq(q.z)));
 if(!cutoff)return 0;
 float reach=sm(86,42,q.z)/(1+.00076f*sq(q.z));
 float shade=shadows[y*resolution+x]>h.z*1.048f+.001f?.1f:1;
 return reach*cutoff*shade;
}
V mist(V ray){
 V low=mix(rgb(0x030e1a),rgb(0x085674),daylight);
 V high=mix(rgb(0x09324b),rgb(0x70cbd9),daylight);
 return mix(low,high,sm(-.75f,1,dot(ray,{right.z,up.z,front.z})));
}
void illuminate(int start){
 if(lit&&!flood)cast(start);
 for(int i=start;i<count;i++){
  auto &v=verts[i];V p=v.p,paint=unpack(v.c);
  float d=root(dot(p,p)),beam=lit&&!flood?cone(p):0;
  V ambient=mix(V{.064f,.165f,.236f},V{.65f,.91f,.99f},daylight);
  V gain=flood?V{1.02f,1.04f,1.08f}:ambient+V{1.32f,1.24f,.973f}*beam;
  float veil=flood?sm(49,171,d)*.77f:sm(7,114,d);
  v.c=pack(mix(paint*gain,mist(p*(1/mx(.01f,d))),veil));
 }
}
void background(){
 constexpr float far=1700;
 for(int i=-6;i<6;i++){
  float a=aspect*far*1.01f,b=viewScale*far*.169f;
  V p={-a,b*i,far},q={a,b*i,far},e={-a,b*(i+1),far},g={a,b*(i+1),far};
  U lo=pack(mist(norm(mix(p,q,.5f)))),hi=pack(mist(norm(mix(e,g,.5f))));
  tri(p,q,e,lo,lo,hi);tri(e,q,g,hi,lo,hi);
 }
}
void ring(V center,V a,V b,float radius,float thickness,V color,int sides=14){
 V p=center+a*radius;
 for(int i=1;i<=sides;i++){
  float angle=TAU*i/sides;
  V q=center+(a*cos1(angle)+b*sin1(angle))*radius;
  rod(p,q,thickness,thickness,color);p=q;
 }
}
void pod(){
 const float *p=grove::pilot;
 if(!p[4]){
  // The forward port rim is mounted in cabin space.
  V cabin=origin+axisY*1.28f-axisZ*.12f;
  ring(cabin,axisX,axisZ,1.05f,.048f,steel,28);
  for(int j=-1;j<=1;j+=2)rod(pos(.48f*j,.61f,-.79f),pos(.73f*j,1.2f,-.82f),.05f,.046f,yellow);
  return;
 }
 oval(origin-axisZ*.12f,{1.02f,1.87f,.918f},yellow,18);
 oval(pos(0,1.09f,0),{.899f,.926f,.801f},glass,17);
 ring(pos(0,1.16f,0),axisX,axisZ,.873f,.045f,steel,18);
 for(int k=-1;k<=1;k+=2){
  float x=k*.89f;
  V a=pos(x,-1.19f,-.21f),b=pos(x,1.07f,-.21f);
  rod(a,b,.206f,.245f,steel,12);
  rod(b,b+axisY*.12f,.251f,.202f,yellow,12);
  rod(b+axisY*.12f,b+axisY*.134f,.19f,0,lit?bulb:glass,12);
  ring(a,axisX,axisZ,.192f,.028f,white);
  for(int j=0;j<3;j++){
   float t=p[9]+TAU*j/3;
   V c=a-axisY*.049f;
   rod(c,c+(axisX*cos1(t)+axisZ*sin1(t))*.156f,.028f,.056f,black,5);
  }
  for(int j=-1;j<=1;j+=2)
   rod(pos(k*.615f,j*.846f,-.46f),pos(k*.79f,j*1.02f,-1.065f),.052f,.047f,steel);
  rod(pos(k*.79f,-1.25f,-1.065f),pos(k*.79f,1.38f,-1.065f),.062f,.064f,white,8);
  rod(pos(k*.79f,1.38f,-1.065f),pos(k*.79f,1.53f,-.887f),.064f,.045f,white);
  V side=pos(k*.959f,.12f,.15f);
  ring(side,axisY,axisZ,.223f,.041f,white);
  rod(side,side+axisX*(k*.026f),.203f,0,glass,13);
  rod(pos(k*.49f,-.68f,.66f),pos(k*.49f,.62f,.66f),.042f,.042f,white);
  for(int j=-1;j<=1;j+=2)rod(pos(k*.49f,j*.62f,.66f),pos(k*.49f,j*.62f,.37f),.034f,.034f,white);
 }
 rod(pos(0,-.18f,.69f),pos(0,-.18f,.958f),.417f,.345f,yellow,12);
 rod(pos(0,-.18f,.958f),pos(0,-.18f,.989f),.36f,0,steel,12);
 rod(pos(0,-.59f,.51f),pos(0,-.59f,1.12f),.045f,.032f,black);
 oval(pos(0,-.59f,1.133f),{.083f,.083f,.071f},rgb(0xff5d2e),8);
 V hub=pos(0,-1.812f,-.07f);
 ring(hub,axisX,axisZ,.575f,.078f,steel,18);
 for(int j=0;j<5;j++){
  float t=TAU*j/5-p[9];
  V a=axisX*cos1(t)+axisZ*sin1(t),b=cross(axisY,a);
  rod(hub,hub+a*.452f+b*.091f,.056f,.091f,rgb(0xc78e43),6);
 }
 oval(hub,{.173f,.194f,.173f},white,8);
}
void bubbles(){
 const float *p=grove::pilot;
 for(int j=0;j<57;j++){
  U id=seed(j,179);
  float a=T*(.31f+.21f*rand1(id))+rand1(id+1);a-=fl(a);
  float drift=a*(.1f+mn(4,ab(p[12])*.26f));
  float x=(j%2?1:-1)*(.89f+.18f*sin1(j+T*2.5f));
  V c=pos(x,-1.36f-a*2.5f,-.16f+3.5f*a)+V{0,0,p[12]>0?-drift:drift};
  if(c.z>-.01f)continue;
  float radius=(.016f+.051f*rand1(id+3))*(1-.58f*a);
  ring(c,right,up,radius,.005f,rgb(0x86c4d8),6);
  oval(c+up*(radius*.7f),{.008f,.008f,.008f},white,4);
 }
}
void draw(){
 const float *p=grove::pilot;
 vessel=p[0]==5;lit=vessel&&p[10];flood=vessel&&p[11];
 daylight=flood?1:root(ocean::oceanAt(X,Y,Z)[4]);
 V center={-p[1],-p[2],-p[3]};
 float yaw=p[5],pitch=vessel?p[6]:0;
 V face={sin1(yaw),cos1(yaw),0};
 r=projectRay({face.y,-face.x,0});
 f=norm(projectRay(face+V{0,0,pitch-.193f}));u=cross(r,f);
 lamp=projectRay(center+face*1.3f-V{0,0,.22f});
 background();
 int start=count;
 ocean::mesh();abyss::draw();marine::draw();
 illuminate(start);
 if(vessel){
  LocalRig tile;space(eye,0,1,0);origin=origin+cameraTail+center;
  axisY=norm(face+V{0,0,pitch});axisX=norm(V{face.y,-face.x,p[7]});axisZ=norm(cross(axisX,axisY));
  pod();bubbles();
 }else grove::hands();
}
}
