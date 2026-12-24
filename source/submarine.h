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
// Research submersible. The pilot sits inside an open-framed dome, where a
// pair of highlights stands in for the glass and keeps the view inside clear.
void pod(){
 using namespace grove::garage;
 namespace coach=grove::coach;using coach::Finish;
 constexpr Finish shell={yellow,.5f},frame={steel,.45f,.35f},ivory={white,.35f},blackout={black,.15f},
  bronze={rgb(0xc78e43),.6f,.5f},lens={rgb(0x7fa6b4),.8f},beam={bulb,0,0,true},gleam={rgb(0xc9f1f4),0,0,true},signal={rgb(0xff5d2e),.3f},glowing={rgb(0x4fd8c6),0,0,true},panelBlue={rgb(0x2f7fa3),0,0,true};
 const float *p=grove::pilot;
 Rig g={{origin,axisY,axisX,axisZ},axisY,axisX,axisZ,p,{}};
 const auto &k=g.k;const bool cabin=!p[4];
 coach::begin(origin,cabin);
 const Finish &headlight=lit?beam:lens;
 // Console and frame of the dome, also seen from the seat.
 g.box(1.25f,0,-.72f,.2f,.5f,.1f,blackout);
 V slope=norm(k.f*.55f+k.u*.8f),back=k.r;
 for(int s=-1;s<=1;s++){
  coach::brick(g.at(1.3f,s*.31f,-.58f),slope*.09f,back*.135f,cross(back,slope)*.012f,blackout);
  coach::plate(g.at(1.24f,s*.31f-.115f,-.635f),g.at(1.24f,s*.31f+.115f,-.635f),g.at(1.335f,s*.31f+.115f,-.505f),g.at(1.335f,s*.31f-.115f,-.505f),k.u-k.f,s?panelBlue:glowing);
 }
 for(int s=-1;s<=1;s+=2){
  g.pipe(g.at(1.05f,s*.27f,-.66f),g.at(1.0f,s*.27f,-.5f),.016f,frame,6);
  coach::orb(k,g.at(1.0f,s*.27f,-.48f),{.035f,.03f,.05f},signal,8);
 }
 if(cabin){
  V ringAt=origin+axisY*1.28f-axisZ*.12f;
  coach::hoop(ringAt,axisX,axisZ,1.05f,.05f,frame,32,8);
  coach::hoop(ringAt-axisY*.055f,axisX,axisZ,1.04f,.02f,blackout,32,6);
  for(int i=0;i<12;i++){float a=TAU*(i+.5f)/12;V d=axisX*cos1(a)+axisZ*sin1(a);coach::orb(k,ringAt+d*1.02f-axisY*.05f,{.018f,.018f,.018f},ivory,6);}
  for(int j=-1;j<=1;j+=2)g.pipe(g.at(.61f,.48f*j,-.79f),g.at(1.2f,.73f*j,-.82f),.05f,shell,8);
  return;
 }
 // Pressure hull with a dark waterline and a white service band.
 const V middle=g.at(.15f,0,-.02f),size={1.95f,.96f,.93f};
 coach::orb(k,middle,size,shell,26,-1,.22f);
 coach::orb(k,middle,size*1.006f,ivory,26,-.27f,-.19f);
 coach::orb(k,middle,size*1.008f,blackout,26,-.18f,-.165f);
 coach::orb(k,middle,size*1.008f,blackout,26,.05f,.065f);
 const float wall[][2]={{.02f,.88f},{.02f,0}};
 coach::lathe(g.at(.8f,0,-.02f),k.f,k.r,wall,2,coach::sides(26),&blackout);
 // Dome ring, two ribs and glancing highlights.
 V dome=g.at(.93f,0,-.02f);constexpr float R=.915f;
 coach::hoop(g.at(.82f,0,-.02f),k.r,k.u,.905f,.055f,frame,30,8);
 if(coach::fine)for(int i=0;i<16;i++){float a=TAU*i/16;coach::orb(k,g.at(.872f,.905f*cos1(a),-.02f+.905f*sin1(a)),{.014f,.02f,.02f},ivory,6);}
 for(int j=-1;j<=1;j+=2)coach::hoop(dome,k.f,norm(k.u*.8f+k.r*(.6f*j)),R,.017f,frame,24,5,-1.52f,1.52f);
 coach::orb(k,dome,{R,R,R},gleam,30,.13f,.5f,2.05f,.17f);
 coach::orb(k,dome,{R,R,R},gleam,30,.2f,.4f,2.31f,.06f);
 coach::orb(k,dome,{R,R,R},gleam,30,.16f,.46f,.93f,.12f);
 // Cabin floor, seat and pilot.
 g.box(1.08f,0,-.74f,.36f,.42f,.03f,frame);
 g.box(.98f,0,-.5f,.2f,.22f,.06f,cushion);
 coach::brick(g.at(.85f,0,-.14f),k.f*.04f,k.r*.21f,k.u*.32f,cushion);
 driver(g,{.96f,0,-.42f},{1.14f,.27f,-.44f},{1.36f,.2f,-.63f});
 for(int s=-1;s<=1;s+=2){
  // Ballast tank with a lamp at the bow and a ducted thruster aft.
  const float y=s*.92f;
  const float tank[][2]={{-1.02f,.1f},{-.95f,.17f},{.98f,.185f},{1.05f,.16f},{1.05f,0}};
  coach::lathe(g.at(0,y,-.3f),k.f,k.r,tank,5,coach::sides(16),&frame);
  for(int j=-1;j<=1;j+=2)coach::hoop(g.at(j*.55f,y,-.3f),k.r,k.u,.186f,.017f,shell,18,5);
  const float eye0[][2]={{0,.1f},{.05f,.2f},{.17f,.205f},{.17f,.175f},{.13f,.165f},{.13f,0}};
  const Finish parts[]={shell,shell,ivory,blackout,headlight};
  coach::lathe(g.at(1.04f,y,-.3f),k.f,k.r,eye0,6,coach::sides(18),parts,true);
  const float duct[][2]={{-.16f,.17f},{-.14f,.21f},{.12f,.2f},{.14f,.17f},{-.16f,.165f}};
  V fan=g.at(-1.22f,y,-.3f);
  coach::lathe(fan,k.f,k.r,duct,5,coach::sides(18),&ivory);
  for(int j=0;j<4;j++){
   float t=p[9]+TAU*j/4;V a=k.r*cos1(t)+k.u*sin1(t),w=cross(k.f,a);
   coach::sheet(fan+a*.03f-w*.03f,fan+a*.158f-w*.05f+k.f*.025f,fan+a*.158f+w*.05f-k.f*.025f,fan+a*.03f+w*.03f,k.f,bronze);
  }
  coach::orb(k,fan,{.07f,.045f,.045f},blackout,8);
  // Bent legs and landing skid.
  for(int j=-1;j<=1;j+=2)coach::tube(g.at(j*.7f,s*.6f,-.66f),g.at(j*.86f,s*.79f,-1.06f),.048f,.04f,frame,8);
  g.pipe(g.at(-1.2f,s*.79f,-1.07f),g.at(1.3f,s*.79f,-1.07f),.055f,ivory,9);
  coach::tube(g.at(1.3f,s*.79f,-1.07f),g.at(1.52f,s*.77f,-.9f),.055f,.04f,ivory,9);
  coach::orb(k,g.at(1.3f,s*.79f,-1.07f),{.056f,.056f,.056f},ivory,8);
  // Side port, handrail and stern plane.
  V side=g.at(.05f,s*.93f,.2f),out=norm(k.r*(1.f*s)+k.u*.2f),upward=norm(cross(k.f,out));
  coach::hoop(side,k.f,upward,.2f,.035f,ivory,20,6);
  const float pane[][2]={{.0f,.19f},{.03f,.12f},{.04f,0}};
  coach::lathe(side,out,k.f,pane,3,coach::sides(16),&grove::garage::glass);
  g.pipe(g.at(-.68f,s*.5f,.84f),g.at(.55f,s*.5f,.87f),.022f,ivory,6);
  for(int j=0;j<3;j++)g.pipe(g.at(-.66f+.6f*j,s*.5f,.845f+.012f*j),g.at(-.66f+.6f*j,s*.47f,.68f),.018f,ivory,5);
  coach::brick(g.at(-1.55f,s*.5f,0),k.f*.17f,k.r*.24f,k.u*.018f,shell);
 }
 // Hatch tower, sonar, mast and stern shroud.
 const float tower[][2]={{-.2f,.46f},{.1f,.4f},{.13f,.37f},{.13f,.33f},{.19f,.3f},{.215f,.2f},{.215f,0}};
 const Finish cap[]={shell,shell,blackout,ivory,ivory,ivory};
 coach::lathe(g.at(-.18f,0,.9f),k.u,k.f,tower,7,coach::sides(20),cap,true);
 coach::hoop(g.at(-.18f,0,1.13f),k.f,k.r,.1f,.014f,signal,14,5);
 g.pipe(g.at(-.74f,0,.75f),g.at(-.74f,0,1.13f),.022f,blackout,6);
 coach::orb(k,g.at(-.74f,0,1.14f),{.05f,.05f,.05f},signal,10);
 coach::orb(k,g.at(.45f,0,.9f),{.2f,.12f,.09f},blackout,12);
 V hub=g.at(-1.8f,0,-.02f);
 const float shroud[][2]={{-.15f,.5f},{-.13f,.56f},{.13f,.6f},{.16f,.57f},{.12f,.545f},{-.15f,.5f}};
 coach::lathe(hub,k.f,k.r,shroud,6,coach::sides(28),&frame);
 for(int j=0;j<4;j++){
  float t=TAU*(j+.5f)/4;V a=k.r*cos1(t)+k.u*sin1(t),w=cross(k.f,a);
  coach::brick(hub+a*.33f+k.f*.09f,a*.22f,w*.018f,k.f*.06f,shell);
 }
 for(int j=0;j<5;j++){
  float t=TAU*j/5-p[9];V a=k.r*cos1(t)+k.u*sin1(t),w=cross(k.f,a);
  coach::sheet(hub+a*.06f-w*.05f,hub+a*.5f-w*.1f+k.f*.05f,hub+a*.5f+w*.1f-k.f*.05f,hub+a*.06f+w*.05f,k.f,bronze);
 }
 coach::orb(k,hub,{.17f,.1f,.1f},ivory,12);
 // Folded sampling arm beneath the dome.
 V a=g.at(.78f,.42f,-.84f),b=g.at(1.38f,.5f,-.93f),c=g.at(1.72f,.26f,-.78f);
 coach::tube(a,b,.05f,.045f,frame,9);coach::tube(b,c,.042f,.034f,shell,9);
 coach::orb(k,b,{.065f,.065f,.065f},blackout,10);coach::orb(k,c,{.05f,.05f,.05f},blackout,9);
 for(int s=-1;s<=1;s+=2){V q=c+k.f*.07f+k.r*(.05f*s);coach::tube(c,q,.017f,.015f,ivory,6);coach::tube(q,q+k.f*.09f-k.r*(.03f*s),.015f,.007f,ivory,6);}
 // Sample basket.
 g.box(1.32f,-.32f,-.9f,.17f,.2f,.012f,frame);
 for(int s=-1;s<=1;s+=2){g.box(1.32f,-.32f+.2f*s,-.85f,.17f,.01f,.055f,frame);g.box(1.32f+.17f*s,-.32f,-.85f,.01f,.2f,.055f,frame);}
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
// A friend's submersible, seen from the surface or the shore.
void guest(const float *q){
 portrait::Restore held(grove::pilot);
 memcpy(grove::pilot,q,27*sizeof(float));
 const bool was=lit;lit=q[10];
 V face={sin1(q[5]),cos1(q[5]),0};
 axisY=norm(face+V{0,0,q[6]});axisX=norm(V{face.y,-face.x,q[7]});axisZ=norm(cross(axisX,axisY));
 pod();
 lit=was;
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
 ocean::mesh();abyss::draw();marine::draw();explorers();
 illuminate(start);
 if(vessel){
  LocalRig tile;space(eye,0,1,0);origin=origin+cameraTail+center;
  axisY=norm(face+V{0,0,pitch});axisX=norm(V{face.y,-face.x,p[7]});axisZ=norm(cross(axisX,axisY));
  pod();bubbles();
 }else grove::hands();
}
}
