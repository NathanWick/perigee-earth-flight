// Distances are metres. Local east, side and up axes follow each animal.
namespace migration {
constexpr U coats[]={0x938884,0xf6b853,0xede8db,0xc78238,0xff8591,0x587144,0xc98b44,0xb79571,0x222336,0xe91f14,0xff9921,0xfc7555,0x302a34};
float clock;
void creature(int t,float x,float y,float a,float scale,float phase,float speed,U signature){
 float d=root(sq(x-X)+sq(y-Y)),z=bonds::ground(x,y);
 if(d>315||!visible({x,y,z+1.5f},6)||(!bonds::active&&z>terrainZ(x,y)+1))return;
 float k=scale*sm(315,195,d)*sm(300,160,h);if(k<.01f)return;
 bonds::Capture record(signature,t,x,y,k,a);if(record.skip)return;
 if(!bonds::active&&d<55&&visible({x,y,z+.9f*k},.3f))seen|=1<<t;
 LocalRig tile;space({x,y,z},a,k,d);
 V fur=rgb(coats[t-13]),dark=fur*.6f,black=rgb(0x271f20),bone=rgb(0xffedc1);
 bool elephant=t==13,tall=t==14,zebra=t==15,lion=t==16,bird=t==17,croc=t==18,camel=t==19,goat=t==20,tapir=t==25;
 float back=bird?.98f:croc?.14f:tall?1.34f:elephant?.93f:lion||tapir?.59f:goat?.67f:.94f;
 float bulk=elephant?.61f:tall?.31f:bird?.153f:croc?.135f:.27f;
 float span=bird?.27f:goat?.46f:elephant?.85f:.68f;
 float width=elephant?.52f:bird?.13f:.227f;
 float thick=elephant?.128f:bird?.016f:.057f;
 float lift=tall?1.42f:camel?.54f:zebra?.36f:bird?.57f:goat?.32f:elephant?.17f:croc?0:.11f;
 float graze=(bird||zebra||camel||goat)?feeding*.84f:0;
 float cycle=sm(.62f,1,speed);
 back*=1-.35f*resting;back+=.017f*speed*sin1(phase*6.5f);
 V body=pos(0,0,back);
 bool near=d<49,mid=d<110;
 int n=near?7:4;
 contact(x,y,span*k,width*k*1.3f,d,z,rgb(0x594424));
 oval(body,{span,width,bulk},fur,n);
 for(int j=-1;j<=1;j+=2)for(int i=-1;i<=1;i+=2){
  if(bird&&i<0)continue;
  float hip=bird?0:i*span*.62f,side=width*j*.63f;
  auto step=footfall(phase,i,j,speed,cycle);
  V foot=pos(hip+step.reach,side,.04f);
  foot.z=supportAt(foot.x,foot.y,z,k*.215f)+(.026f+step.lift)*k;
  V joint=pos(hip+.055f*i+step.reach*.43f,side,back*.48f+.38f*step.lift);
  V leg=bird?rgb(0xd85355):zebra?black:dark;
  if(near){
   rod(pos(hip,side,back),joint,k*thick*1.48f,k*thick,bird?leg:fur,5);
   rod(joint,foot,k*thick,k*thick*.75f,leg,4);
   oval(foot,{thick*1.2f,thick,thick*.72f},black,4);
  }else rod(pos(hip,side,back),foot,k*thick*1.4f,k*thick*.82f,leg,3);
 }
 float radius=elephant?.4f:bird?.077f:lion?.226f:.16f;
 if(croc||lion||zebra||elephant||tall||camel){
  V tail=pos(-span-.28f,.14f*sin1(phase),croc?.06f:back-.32f);
  rod(pos(-span*.7f,0,back),tail,(croc?.18f:.036f)*k,k*.023f,dark,4);
  rod(tail,tail-axisX*(croc?.79f:.08f)-axisZ*(croc?0:.25f),k*.037f,.004f*k,black,4);
 }
 {
  auto look=encounter::gaze(x,y,a,signature);
  encounter::Neck neckPose(span*.62f,look.angle*(croc||elephant?.52f:1));
  graze*=1-.76f*look.weight;
  V head=pos(span+.17f+lift*.24f+graze*.37f,headTurn*(1-.91f*look.weight),mix(back+lift,.16f,graze)+.024f*sin1(phase+T*2.2f));
  V base=pos(span*.62f,0,back+.02f);
  if(bird){
   V curve=mix(base,head,.55f)-axisX*.105f;
   rod(base,curve,k*.043f,k*.032f,fur);rod(curve,head,k*.032f,k*.029f,fur);
  }else rod(base,head,k*bulk*.83f,k*radius*.74f,fur,5);
  if(bird)bonds::band(mix(base,head,.55f)-axisX*.105f,head,.061f*k,k,.41f);
  else bonds::band(base,head,k*(elephant?.48f:lion?.32f:tall?.194f:croc?.19f:.176f),k,.65f);
  if(lion)oval(head-axisX*.08f,{.26f,.29f,.328f},rgb(0x74391d),n);
  oval(head,{radius*.98f,radius*.915f,radius},fur,n);
  V mouth=head+axisX*(croc?.56f:bird?.143f:elephant?.27f:.235f)-axisZ*(elephant?.31f:.071f);
  if(elephant){
   V end=mouth+axisZ*(-.57f)+axisY*(.16f*sin1(phase*1.4f));
   rod(head,mouth,.19f*k,.107f*k,dark);rod(mouth,end,.11f*k,.059f*k,dark);rod(end,end+axisX*.14f,.06f*k,.04f*k,dark);
  }else rod(head,mouth,k*radius*.78f,k*radius*(bird?.21f:.45f),bird||zebra?black:dark,5);
  for(int j=-1;j<=1;j+=2){
   if(elephant){
    oval(head+axisY*(.39f*j)-axisX*.17f,{.122f,.31f,.449f},dark,n);
    rod(head+axisY*(.16f*j)-axisZ*.18f,mouth+axisY*(.21f*j)+axisX*.36f,.065f*k,0,bone,6);
   }else if(!bird&&!croc){
    rod(head+axisY*(.07f*j),head+axisY*(.18f*j)+axisZ*.225f,.067f*k,.014f*k,fur,4);
   }
   if(tall||goat){
    V horn=head+axisY*(j*.077f)+axisZ*(goat?.48f:.26f);
    rod(head,horn,(goat?.08f:.025f)*k,.022f*k,black);
    if(goat)rod(horn,horn-axisX*.29f-axisZ*.15f,.041f*k,0,black);
   }
   if(!mid)continue;
   V eye=head+axisY*(radius*.845f*j)+axisX*(radius*.42f)+axisZ*.028f;
   oval(eye,{.024f,.024f,.025f},black,4);
   if(!bird&&d<15&&!crowdLOD){
    oval(eye+axisY*(.016f*j)+axisZ*.012f,{.009f,.009f,.009f},bone,5);
    if(lion)oval(mouth+axisY*(.052f*j)-axisZ*.018f,{.074f,.069f,.054f},bone,6);
    if(tall)oval(head+axisZ*.244f+axisY*(.08f*j),{.044f,.04f,.043f},dark,5);
    if(croc)for(int u=1;u<=5;u++){
     V p=head+axisX*(u*.093f)+axisY*(j*(.122f-.012f*u));
     rod(p,p-axisZ*.055f,.014f*k,.001f*k,bone,4);
    }
   }
   if(tall)for(int u=0;u<9;u++){
      V p=mix(base,head,(u+1)*.1f);
      oval(p+axisY*(j*(.22f-.01f*u)),{.072f,.033f,.063f},rgb(0x944619),4);
   }
  }
 }
 if(camel)oval(pos(-.12f,0,back+.18f),{.34f,.218f,.35f},fur,n);
 for(int j=-1;j<=1;j+=2){
  if(tapir)oval(body+axisY*(j*.15f),{.257f,.095f,.266f},bone,5);
  if(!mid)continue;
  if(tall||zebra){
   for(int u=0;u<9;u++){
    float x=u*.125f-.51f;
    float edge=root(1-sq(x/span));
    V l=pos(x,width*edge*j,back);
    if(tall){
     oval(l+axisZ*(.064f*sin1(u*4)),{.056f,.021f,.094f},rgb(0xa7511d),4);
    }else{
     for(int r=-1;r<=1;r+=2)rod(l,pos(x+.038f,j*width*edge*.55f,back+r*bulk*edge*.82f),k*.035f,k*.022f,black,4);
    }
   }
  }
  if(bird)oval(pos(-.08f,.1f*j,back),{.207f,.054f,.089f},rgb(0xe34358),5);
 }
}
}
namespace migration {
void wings(float x,float y,float z,float a,float k,float flap,int type,U signature){
 V p={x,y,z};
 float d=root(sq(x-X)+sq(y-Y)+sq(z-Z));
 if(!visible(p,2)||d>520)return;
 bool butterfly=type==23||type==11,parrot=type==22;
 k*=sm(520,310,d)*sm(290,135,h);
 if(k<.002f)return;
 bonds::Capture record(signature,type,x,y,k,a);if(record.skip)return;
 if(!bonds::active&&d<(butterfly?21:130))seen|=1<<type;
 LocalRig tile;space(p,a,k,d);p=origin;
 bonds::band(p,pos(.44f,0,0),.14f*k,k,.54f);
 V c=rgb(type==10?0x432d23:type==11?0xff9632:coats[type-13]);
 if(d<65&&!butterfly){
  oval(p,{.47f,.116f,.135f},c,4);
  if(d<24){
   oval(pos(.348f,0,.06f),{.154f,.143f,.146f},type==10?rgb(0xfff6d9):c,7);
   for(int j=-1;j<=1;j+=2)oval(pos(.418f,.115f*j,.094f),{.034f,.024f,.031f},rgb(0x161627),6);
  }
  rod(pos(.33f,0,0),pos(.62f,0,-.02f),.096f*k,.01f*k,rgb(0xffbd38),4);
  rod(pos(-.32f,0,0),pos(-1.1f,0,-.32f),.112f*k,.013f*k,parrot?rgb(0x1843ab):c,3);
 }
 for(int j=-1;j<=1;j+=2){
  V v=pos(-.23f,0,0),u=pos(.31f,0,0);
  V elbow=pos(.18f,j*.56f,.13f+.3f*flap),tip=pos(-.27f,j*(1.13f-.22f*ab(flap)),flap*.87f);
  if(foldBody){
   float bend=foldBody*(1.47f+.08f*flail);
   elbow=pos(.18f-.56f*sin1(bend),j*(.08f+.48f*cos1(bend)),.13f);
   tip=pos(-.27f-.7f*sin1(bend),j*(.09f+1.04f*cos1(bend)),.08f);
  }
  face(u,v,elbow,pack(mix(c,haze,fade)));
  face(elbow,tip,v,pack(mix(parrot?rgb(0x1863e1):butterfly?rgb(0x302329):c*.7f,haze,fade)));
  if(!foldBody&&(parrot||butterfly))face(elbow,tip,pos(.44f,.79f*j,.65f*flap),pack(parrot?rgb(0xffcc17):c));
 }
}
void currents(Habitat b){
 // Moving flecks and slender ribbons of foam follow the centreline downhill.
 float x0=X-b.x,y0=Y-b.y;
 int cy=fl(b.y/4);
 float flow=clock*1.24f;
 for(int row=cy-55;row<=cy+55;row++)for(int i=0;i<30;i++){
  U id=seed(i,row+int(fl(flow/4)));
  float y=row*4+rand1(id)*4-(flow-fl(flow/4)*4);
  float x=bend(y)*(b.kind==2?.63f:b.kind==8?.55f:b.kind==4?.48f:1)+(rand1(id+7)-.5f)*48;
  if(b.kind==7)x*=2;
  float shore=stream({b.kind,x,y,1});
  if(shore>-.5f)continue;
  x+=x0;y+=y0;
  float d=root(sq(x-X)+sq(y-Y));
  if(d>220||modified(fl(x),fl(y)))continue;
  // Current flecks belong to moving water. They must not cross a dry
  // channel, a raised wall, or a still pool behind a dam.
  auto water=runoff::sample(x,y);
  if(water.depth>=0&&(water.depth<.18f||ab(water.lift)>.075f))continue;
  V p={x,y,groundAt(x,y)+.046f};
  if(!visible(p,2))continue;
  float k=sm(220,115,d)*(.23f+.77f*sq(sin1(id%99+clock*1.18f)));
  V edge={.14f*k,0,0},along={.26f*cos1(.007f*(y-y0))*k,.7f*k,0};
  V col=mix(rgb(0x4fa9b3),rgb(0xc6fffa),rand1(id+2)*.77f+.21f*sm(-6,0,shore));
  face(p+edge,p+along,p-edge,pack(col));face(p-edge,p-along,p+edge,pack(col*.86f));
 }
}
}
