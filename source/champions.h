// The hall is baked once. The actual party and opponents remain articulated,
// depth-tested models. The Earth simulation owns these buffers again on exit.
namespace champions {
float data[42][10],scale[zoo::total],floorZ[zoo::total];
API(champions) float* roster(){return data[0];}
void knight(int type,float wind,float beat){
 bool hero=type==-1,witch=type==-3,brute=type==-4;
 V metal=rgb(hero?0xa5cdd1:witch?0x6e4684:brute?0x88424a:0x615873),joint=rgb(0x19182b);
 V trim=rgb(hero?0xffbc4b:0xd89348),cloth=rgb(hero?0x008c93:witch?0x582689:0xb82134);
 V glow=rgb(hero?0x6effff:witch?0xfe69ff:0xff6a32);
 float chest=1.18f+.033f*sin1(beat),d=brute?.48f:.34f;
 V hip=pos(0,0,.73f),neck=pos(.05f+wind*.17f,0,chest+.28f);
 for(int s=-1;s<=1;s+=2){
  float dx=s*(.14f+.09f*wind);
  V knee=pos(.12f+dx,s*.17f,.43f),foot=pos(dx,s*.19f,.12f);
  rod(hip,knee,.155f,.113f,joint,8);rod(knee,foot,.14f,.117f,metal,8);
  oval(foot+axisX*.063f,{.218f,.13f,.125f},joint);
  oval(knee,{.142f,.141f,.15f},trim,6);
  V edge=neck+axisY*(s*d);
  for(int j=0;j<5;j++){
   float a=j*.2f;
   V f=pos(-.63f+.09f*cos1(beat+a*2),s*(.61f-.12f*a),.13f+a*.36f);
   face(edge,edge-axisY*(s*d*1.03f),f,pack(cloth));
   face(edge-axisY*(s*d*1.03f),f,f-axisY*(.62f*s),pack(cloth*.76f));
  }
 }
 if(witch){
  rod(pos(0,0,.08f),neck,.57f,.22f,cloth,12);
  rod(pos(0,0,.112f),pos(0,0,.175f),.575f,.567f,trim,12);
 }else{
  rod(hip,neck,.26f,d+.045f,metal,10);
  rod(hip,hip+axisZ*.13f,.32f,.295f,trim,10);
  for(int i=0;i<3;i++)oval(mix(hip,neck,.38f+.22f*i),{.32f,d,.154f},metal*(.84f+.12f*i));
 }
 V head=neck+axisZ*.265f;
 oval(head,{.256f,.292f,.302f},witch?cloth:metal,9);
 oval(head+axisX*.166f,{.136f,.261f,.178f},joint,8);
 rod(head,head+axisZ*.067f,.314f,.31f,trim,11);
 for(int s=-1;s<=1;s+=2){
  V horn=head+axisY*(s*.21f)+axisZ*.067f;
  if(!hero&&!witch){
   V b=horn+axisY*(s*.24f)+axisZ*.09f;
   rod(horn,b,.12f,.083f,trim,7);rod(b,b+axisZ*.34f+axisX*.11f,.09f,.002f,rgb(0xffdfac),7);
  }
  oval(head+axisX*.28f+axisY*(s*.103f)-axisZ*.03f,{.034f,.079f,.043f},glow,5);
  V shoulder=neck+axisY*(s*d)-axisZ*.12f,elbow=shoulder+axisY*(s*.18f)-axisZ*.3f;
  V hand=elbow+axisX*(.32f+(s<0?.58f:.19f)*wind)+axisZ*(s<0?.16f-.23f*wind:-.13f);
  rod(shoulder,elbow,.175f,.117f,joint,7);rod(elbow,hand,.142f,.11f,metal,8);
  oval(shoulder,{.255f,.232f,.239f},metal,8);
  rod(shoulder,shoulder+axisZ*.068f,.268f,.24f,trim,8);
  oval(hand,{.132f,.133f,.133f},joint);
  if(s<0){
   V u=axisX*(.18f+.8f*wind)+axisZ*(1-.82f*wind);
   rod(hand-u*.23f,hand+u*.19f,.042f,.044f,trim,8);
   if(witch){
    rod(hand-u*1.12f,hand+u*1.1f,.043f,.044f,trim,8);
    oval(hand+u*1.08f,{.183f,.183f,.25f},glow,7);
   }else{
    V base=hand+u*.17f;
    rod(base-axisY*.26f,base+axisY*.26f,.056f,.056f,trim,6);
    rod(base,base+u*.79f,.107f,.069f,rgb(0xb3defa),5);rod(base+u*.789f,base+u*1.04f,.069f,.001f,rgb(0xf6fcff),5);
   }
  }else if(!witch){
   V dir=axisX+axisY*.41f;
   rod(hand,hand+dir*.155f,.43f,.42f,trim,10);
   rod(hand+dir*.157f,hand+dir*.18f,.351f,.34f,cloth,10);
   oval(hand+dir*.18f,{.12f,.154f,.154f},trim);
  }
 }
 if(hero)for(int j=0;j<6;j++)oval(head-axisX*(j*.09f)+axisZ*(.36f-.013f*j*j),{.119f,.062f,.136f},cloth,6);
 if(witch)rod(head+axisZ*.12f,head+axisZ*.64f-axisX*.15f,.278f,0,cloth,8);
}
void drake(float wind,float beat){
 V hide=rgb(0x962037),ridge=rgb(0xf89a41),scale=rgb(0x480e2e);
 V hip=pos(-.18f,0,.58f),neck=pos(.28f,0,.97f),head=pos(.52f+.41f*wind,0,1.68f-.51f*wind+.055f*sin1(beat));
 oval(hip,{.68f,.39f,.45f},hide,9);
 rod(hip,neck,.52f,.346f,hide,10);rod(neck,head,.34f,.19f,hide,10);
 oval(head,{.43f,.31f,.29f},hide,9);
 oval(head+axisX*.35f-axisZ*.06f,{.33f,.217f,.152f},scale,8);
 for(int s=-1;s<=1;s+=2){
  V shoulder=neck+axisY*(s*.2f),peak=shoulder+axisY*(s*.68f)+axisZ*(.84f+.18f*sin1(beat));
  V tip=peak+axisY*(s*.62f)-axisX*.42f-axisZ*.58f;
  rod(shoulder,peak,.12f,.074f,hide);rod(peak,tip,.074f,.006f,ridge);
  V p=tip;
  for(int j=1;j<=4;j++){
   V q=tip-axisY*(s*j*.186f)-axisX*(.21f*j)-axisZ*(.149f*j);
   face(peak,p,q,pack(j%2?rgb(0xe34522):rgb(0xb9361f)));
   face(peak,q,shoulder,pack(scale));rod(peak,q,.039f,.01f,hide);p=q;
  }
  V ear=head+axisY*(s*.19f);
  rod(ear,ear-axisX*.57f+axisZ*.44f+axisY*(s*.16f),.109f,.002f,ridge,7);
  oval(ear+axisX*.21f+axisY*(s*.062f),{.098f,.073f,.063f},rgb(0xffdf31));
  for(int j=-1;j<=1;j+=2){
   V foot=pos(j*.49f,s*.42f,.119f);
   rod(hip,foot,.236f,.103f,hide,7);oval(foot,{.235f,.17f,.141f},scale,6);
  }
 }
 V p=hip;
 for(int j=0;j<11;j++){
  float t=(j+1)*.09f;
  V q=pos(-.22f-1.1f*sin1(t*2.5f),.78f*t*t+.21f*t*sin1(beat+t),.62f-.42f*t);
  rod(p,q,.21f*(1.1f-t),.21f*(1-t),hide);p=q;
 }
}
API(hallRender) int drawHall(int width,int height,int n,float now){
 if(width<1||height<1||width*height>PIX||n<0||n>42)return 0;
 V priorSun=sun;
 bool old=gpu;
 W=width;H=height;gpu=false;quick=true;count=0;X=0;Y=-5;Z=1;T=now;
 right={1,0,0};up={0,0,1};front={0,1,0};eye={0,-5,1};cameraTail=modelTail=modelTile={};
 hallPass=true;guard=32;aspect=1;viewScale=1;fov=width*(1740.f/1728);sun={-.46f,-.54f,.7f};
 landStart=landEnd=blockEnd=0;stored=false;batches::invalidate();software::reset();
 int total=bonds::nPets;
 float saved[16],tx=bonds::tails[0][0],ty=bonds::tails[0][1];memcpy(saved,bonds::pets[0],64);
 bonds::tails[0][0]=bonds::tails[0][1]=0;
 for(int i=0;i<n;i++){
  float *r=data[i],a=r[3],s=r[4],beat=r[5],wind=r[6];
  int type=r[0],start=count;
  float z0=0;
  if(zoo::enabled(type)){
   bonds::nPets=1;
   float p[]={0,0,float(type),0,0,a,1,beat,.28f+wind*.72f,0,-3,0,0,0,-1,0};
   memcpy(bonds::pets[0],p,64);bonds::draw();
   if(count==start)continue;
   if(!scale[type]){
    float low=1000,high=-1000,side=0;
    for(int j=start;j<count;j++){V p=verts[j].p;low=mn(low,p.y);high=mx(high,p.y);side=mx(side,sq(p.x)+sq(p.z-5));}
    scale[type]=mn(1.78f/mx(.001f,high-low),1.27f/mx(.001f,root(side)));floorZ[type]=low+1;
   }
   s*=scale[type];z0=floorZ[type];
  }else{
   space({0,0,0},a,s,0);
   if(type==-5)drake(wind,beat);else knight(type,wind,beat);
   s=1;
  }
  for(int j=start;j<count;j++){
   Vert &v=verts[j];
   float x=r[1]+v.p.x*s,y=r[2]+(v.p.z-5)*s+24,z=(v.p.y+1-z0)*s+r[7]-20;
   const float cs=.77275f,sn=.63474f;
   v.p={x,sn*y+cs*z,cs*y-sn*z};
   V color=unpack(v.c)*V{1.13f,1.04f,1.08f};
   v.c=pack(mix(color,rgb(0xffdeb8),r[8]));
  }
 }
 hallPass=false;guard=0;bonds::nPets=total;memcpy(bonds::pets[0],saved,64);bonds::tails[0][0]=tx;bonds::tails[0][1]=ty;
 for(int j=0;j<W*H;j++){image[j]=0;depth[j]=0;}
 raster(0,count);sun=priorSun;gpu=old;
 return count/3;
}
}
