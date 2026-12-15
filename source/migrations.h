// Distances are metres. Local east, side and up axes follow each animal.
namespace migration {
constexpr U coats[]={0x938884,0xf6b853,0xede8db,0xc78238,0xff8591,0x587144,0xc98b44,0xb79571,0x222336,0xe91f14,0xff9921,0xfc7555,0x302a34};
float clock;
void creature(int t,float x,float y,float a,float scale,float phase,float speed,U signature){
 float d=root(sq(x-X)+sq(y-Y)),z=bonds::ground(x,y);
 if(d>315||!visible({x,y,z+1.5f},6)||(!bonds::active&&z>terrainZ(x,y)+1))return;
 float k=scale*sm(315,195,d)*sm(300,160,h);if(k<.01f)return;
 bonds::Capture record(signature,t,x,y,k,a);if(record.skip)return;
 if(d<55&&visible({x,y,z+.9f*k},.3f))seen|=1<<t;
 space({x,y,z},a,k,d);
 V fur=rgb(coats[t-13]),dark=fur*.6f,black=rgb(0x271f20),bone=rgb(0xffedc1);
 bool elephant=t==13,tall=t==14,zebra=t==15,lion=t==16,bird=t==17,croc=t==18,camel=t==19,goat=t==20,tapir=t==25;
 float back=bird?.98f:croc?.14f:tall?1.34f:elephant?.93f:lion||tapir?.59f:goat?.67f:.94f;
 float bulk=elephant?.61f:tall?.31f:bird?.153f:croc?.135f:.27f;
 float span=bird?.27f:goat?.46f:elephant?.85f:.68f;
 float width=elephant?.52f:bird?.13f:.227f;
 float thick=elephant?.128f:bird?.016f:.057f;
 float lift=tall?1.42f:camel?.54f:zebra?.36f:bird?.57f:goat?.32f:elephant?.17f:croc?0:.11f;
 float graze=(bird||zebra||camel||goat)?sm(.54f,.95f,sin1(phase*.37f))*(1-speed):0;
 float gait=sin1(phase*3.2f)*(.045f+.166f*speed);
 V body=pos(0,0,back);
 bool near=d<49,mid=d<110;
 int n=near?7:4;
 contact(x,y,span*k,width*k*1.3f,d,z,rgb(0x594424));
 oval(body,{span,width,bulk},fur,n);
 for(int j=-1;j<=1;j+=2)for(int i=-1;i<=1;i+=2){
  if(bird&&i<0)continue;
  float hip=bird?0:i*span*.62f,side=width*j*.63f;
  V foot=pos(hip+gait*i*j,side,.04f);
  foot.z=elevation(foot.x,foot.y)+(.026f+.135f*speed*mx(0,cos1(phase*3.2f)*i*j))*k;
  V joint=pos(hip+.055f*i,side,back*.48f);
  V leg=bird?rgb(0xd85355):zebra?black:dark;
  if(near){
   rod(pos(hip,side,back),joint,k*thick*1.48f,k*thick,bird?leg:fur,5);
   rod(joint,foot,k*thick,k*thick*.75f,leg,4);
   oval(foot,{thick*1.2f,thick,thick*.72f},black,4);
  }else rod(pos(hip,side,back),foot,k*thick*1.4f,k*thick*.82f,leg,3);
 }
 float radius=elephant?.4f:bird?.077f:lion?.226f:.16f;
 V head=pos(span+.17f+lift*.24f+graze*.37f,0,mix(back+lift,.16f,graze)+.026f*sin1(phase));
 V base=pos(span*.62f,0,back+.02f);
 if(bird){
  V curve=mix(base,head,.55f)-axisX*.105f;
  rod(base,curve,k*.043f,k*.032f,fur);rod(curve,head,k*.032f,k*.029f,fur);
 }else rod(base,head,k*bulk*.83f,k*radius*.74f,fur,5);
 if(bird)bonds::band(mix(base,head,.55f)-axisX*.105f,head,.061f*k,k,.41f);
 else bonds::band(base,head,k*(elephant?.48f:lion?.32f:tall?.194f:croc?.19f:.176f),k,.65f);
 if(lion)oval(head-axisX*.08f,{.26f,.29f,.328f},rgb(0x74391d),n);
 if(camel)oval(pos(-.12f,0,back+.18f),{.34f,.218f,.35f},fur,n);
 oval(head,{radius*.98f,radius*.915f,radius},fur,n);
 V mouth=head+axisX*(croc?.56f:bird?.143f:elephant?.27f:.235f)-axisZ*(elephant?.31f:.071f);
 if(elephant){
  V end=mouth+axisZ*(-.57f)+axisY*(.16f*sin1(phase*1.4f));
  rod(head,mouth,.19f*k,.107f*k,dark);rod(mouth,end,.11f*k,.059f*k,dark);rod(end,end+axisX*.14f,.06f*k,.04f*k,dark);
 }else rod(head,mouth,k*radius*.78f,k*radius*(bird?.21f:.45f),bird||zebra?black:dark,5);
 if(croc||lion||zebra||elephant||tall||camel){
  V tail=pos(-span-.28f,.14f*sin1(phase),croc?.06f:back-.32f);
  rod(pos(-span*.7f,0,back),tail,(croc?.18f:.036f)*k,k*.023f,dark,4);
  rod(tail,tail-axisX*(croc?.79f:.08f)-axisZ*(croc?0:.25f),k*.037f,.004f*k,black,4);
 }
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
  if(tapir)oval(body+axisY*(j*.15f),{.257f,.095f,.266f},bone,5);
  if(!mid)continue;
  oval(head+axisY*(radius*.845f*j)+axisX*(radius*.42f)+axisZ*.028f,{.024f,.024f,.025f},black,4);
  if(tall||zebra){
   for(int u=0;u<9;u++){
    float x=u*.125f-.51f;
    float edge=root(1-sq(x/span));
    V l=pos(x,width*edge*j,back);
    if(tall){
     oval(l+axisZ*(.064f*sin1(u*4)),{.056f,.021f,.094f},rgb(0xa7511d),4);
     V p=mix(base,head,(u+1)*.1f);
     oval(p+axisY*(j*(.22f-.01f*u)),{.072f,.033f,.063f},rgb(0x944619),4);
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
 bool butterfly=type==23,parrot=type==22;
 k*=sm(520,310,d)*sm(290,135,h);
 if(k<.002f)return;
 bonds::Capture record(signature,type,x,y,k,a);if(record.skip)return;
 if(d<(butterfly?21:130))seen|=1<<type;
 space(p,a,k,d);
 bonds::band(p,pos(.44f,0,0),.14f*k,k,.54f);
 V c=rgb(coats[type-13]);
 if(d<65&&!butterfly){
  oval(p,{.47f,.116f,.135f},c,4);
  rod(pos(.33f,0,0),pos(.62f,0,-.02f),.096f*k,.01f*k,rgb(0xffbd38),4);
  rod(pos(-.32f,0,0),pos(-1.1f,0,-.32f),.112f*k,.013f*k,parrot?rgb(0x1843ab):c,3);
 }
 for(int j=-1;j<=1;j+=2){
  V v=pos(-.23f,0,0),u=pos(.31f,0,0);
  V elbow=pos(.18f,j*.56f,.13f+.3f*flap),tip=pos(-.27f,j*(1.13f-.22f*ab(flap)),flap*.87f);
  face(u,v,elbow,pack(mix(c,haze,fade)));
  face(elbow,tip,v,pack(mix(parrot?rgb(0x1863e1):butterfly?rgb(0x302329):c*.7f,haze,fade)));
  if(parrot||butterfly)face(elbow,tip,pos(.44f,.79f*j,.65f*flap),pack(parrot?rgb(0xffcc17):c));
 }
}
void flock(float x,float y,int n,int type){
 float t=clock;
 bool tiny=type==23;
 for(int i=0;i<n;i++){
  U id=hash(i*13+type);
  float a=t*(tiny?.45f:.19f)+i*.0037f;
  // A travelling wave through the flock changes its width and altitude.
  float wave=sin1(i*.009f+t*.66f);
  if(!tiny)a+=.38f*wave;
  float r=tiny?3+rand1(id)*15:20+rand1(id)*34;
  float u=x+sin1(a)*r+(rand1(id+9)-.5f)*r;
  float v=y+cos1(a)*r*.62f+(rand1(id+2)-.5f)*r;
  float z=tiny?1.65f+sin1(t*2+i)*.82f+rand1(id+4)*2:22+8*sin1(a*4)+wave*5+rand1(id+4)*12;
  wings(u,v,terrainZ(u,v)+z,-a,tiny?.103f:type==22?.64f:.408f,sin1(t*(tiny?17:8)+i*3.4f),type,seed(fl(x),fl(y))+i);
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
  V p={x,y,groundAt(x,y)+.046f};
  if(!visible(p,2))continue;
  float k=sm(220,115,d)*(.23f+.77f*sq(sin1(id%99+clock*1.18f)));
  V edge={.14f*k,0,0},along={.26f*cos1(.007f*(y-y0))*k,.7f*k,0};
  V col=mix(rgb(0x4fa9b3),rgb(0xc6fffa),rand1(id+2)*.77f+.21f*sm(-6,0,shore));
  face(p+edge,p+along,p-edge,pack(col));face(p-edge,p-along,p+edge,pack(col*.86f));
 }
}
void school(Habitat b){
 float t=clock;
 for(int i=0;i<100;i++){
  float a=t*1.81f+19.88f*i;
  float y=Y-b.y+sin1(t*.059f+i)*134;
  float x=X-b.x+bend(y-Y+b.y)*(b.kind==2?.63f:b.kind==8?.55f:b.kind==4?.48f:1)+sin1(t*.71f+i*3)*6;
  float leap=sin1(a);
  if(leap<-.19f||sq(x-X)+sq(y-Y)>10000)continue;
  V p={x,y,terrainZ(x,y)+leap*.79f};
  if(!visible(p,.85f))continue;
  bonds::Capture fish(b.kind*1000+i,24,x,y,1,1.57f);if(fish.skip)continue;
  if(sq(x-X)+sq(y-Y)<2025)seen|=1<<24;
  space(p,cos1(t*.059f+i)>0?1.57f:-1.57f,1,32);
  axisX=norm(axisX+axisZ*(cos1(a)*1.3f));axisZ=cross(axisX,axisY);
  oval(p,{.41f,.069f,.102f},rgb(0xf77554),5);
  rod(p,pos(.42f,0,0),.105f,.035f,rgb(0x627872),5);
  face(pos(-.32f,0,0),pos(-.59f,0,.17f),pos(-.59f,0,-.17f),pack(rgb(0x844133)));
 }
}
void herd(int type,float x,float y,int n,float radius,float scale,bool run=false){
 if(sq(x-X)+sq(y-Y)>sq(315+radius))return;
 float t=clock;
 for(int i=0;i<n;i++){
  U id=hash(i+type*1009);
  float a=(run?.116f:.035f)*t+i*2.39996f;
  float r=radius*root((i+.42f)/n);
  float u=x+sin1(a)*r,v=y+cos1(a)*r*.73f;
  float phase=t*(run?2.63f:.84f)+i*23.38f;
  float threat=0;
  if(type==15||type==14){
   // A pride patrols the river side of the savanna. Herds fan out as it passes.
   float dx=u-26*sin1(t*.055f),dy=v+3588-12*cos1(t*.055f);
   float dist=root(dx*dx+dy*dy);
   threat=sm(25,5,dist);
   u+=dx*threat*12/mx(1,dist);v+=dy*threat*12/mx(1,dist);
  }
  // React to runners and to nearby crew on foot, keeping the ship camera
  // independent from wildlife movement.
  auto avoid=[&](float px,float py,float speed){
   float dx=u-px,dy=v-py,dist=root(dx*dx+dy*dy);
   float pressure=sm(5+mn(9,.7f*speed),0,dist);
   if(pressure<=0)return;
   float push=pressure*(type==13?2.8f:5.5f);
   u+=dx*push/mx(.4f,dist);v+=dy*push/mx(.4f,dist);
   threat=mx(threat,pressure);
  };
  if(params[128])avoid(X,Y,params[129]);
  for(int j=0;j<int(params[25]);j++){
   float *p=params+26+6*j;
   if(p[5]>0)avoid(X+p[0],Y+p[1],p[4]);
  }
  Habitat area=habitat(u,v);
  if(area.kind==2&&(type==17||type==18)&&radius>=20){
   float r=stream(area);
   if(r>0)u-=(area.x>.63f*bend(area.y)?1:-1)*(r-.6f*mn(3,r));
  }
  float water=stream(habitat(u,v));
  float steep=ab(terrainZ(u+.6f,v)-terrainZ(u-.6f,v))+ab(terrainZ(u,v+.6f)-terrainZ(u,v-.6f));
  float fit=sm(1.7f,.94f,steep)*(type==17||type==18?sm(6,3,water):sm(0,2,water));
  if(fit<.01f)continue;


  float size=fit*scale*(.85f+.27f*rand1(id))*(i%8==4?.61f:1);
  U sign=id^seed(fl(x/107),fl(y/107));
  if(type==16)sign=id;
  if(type<10)beast(type,u,v,-a,size,phase,sign);
  else creature(type,u,v,-a,size,phase,run?1:.28f+.72f*threat,sign);
 }
}
void draw(){
 // Shared clock keeps migrations aligned for players in a crew.
 clock=params[127]?params[127]:T;
 Habitat b=habitat(X,Y);
 float x=X-b.x,y=Y-b.y;
 if(!b.kind){
  if(ab(X)<520&&ab(Y)<500)flock(0,106,320,21);
  return;
 }
 if(b.kind==1||b.kind==2||b.kind==4||b.kind==8||b.kind==7){
  if(ab(b.x)<415&&ab(b.y)<1140)currents(b);
  if(b.kind!=7&&ab(b.y)<1140)school(b);
 }
 if(ab(b.x)<510&&ab(b.y)<510)switch(b.kind){
 case 1:herd(20,x+98,y+5,16,21,1.14f);flock(x,y+84,350,21);break;
 case 2:herd(17,x+2,y+6,111,37,1.13f);herd(18,x-3,y+1,9,21,1.55f);flock(x,y+39,88,22);break;
 case 3:herd(13,x-16,y+6,14,24,1.78f);herd(14,x+13,y+17,18,28,1.75f);herd(15,x,y+23,66,57,1.38f);
  herd(16,x+26*sin1(clock*.055f),y+12+12*cos1(clock*.055f),5,8,1.19f);flock(x,y+57,490,21);break;
 case 4:herd(20,x+43,y+4,15,18,1.28f);herd(4,x-42,y-8,8,17,1);break;
 case 5:herd(2,x,y+40,68,59,1.62f,true);herd(7,x+23,y+70,35,63,1.43f,true);flock(x,y+50,1100,21);break;
 case 6:herd(1,x,y+15,11,22,1.18f);herd(3,x-6,y+8,4,9,.79f);flock(x,y,305,23);break;
 case 7:herd(19,x,y-86,14,17,1.68f);flock(x,y-10,230,21);break;
 case 8:herd(25,x+3,y-12,10,23,1.22f);flock(x,y+33,125,22);break;
 }
 // Satellite groups continue throughout each watershed beyond the lookouts.
 constexpr int guild[9][3]={{0,0,0},{20,3,20},{17,25,18},{15,14,13},{20,4,8},{2,7,2},{1,3,6},{19,19,3},{25,9,22}};
 int cx=fl(X/107),cy=fl(Y/107);
 for(int i=cx-3;i<=cx+3;i++)for(int j=cy-3;j<=cy+3;j++){
  U id=seed(i,j);
  float px=(i+rand1(id))*107,py=(j+rand1(id+1))*107;
  Habitat a=habitat(px,py);
  if(!a.kind||a.kind==9||a.w<rand1(id+5)||sq(a.x)+sq(a.y)<10000||rand1(id+3)>.67f)continue;
  int t=guild[a.kind][id%3];
  if(t==22)flock(px,py,14,22);
  else herd(t,px,py,3+id%7,19,t==14||t==13||t==2?1.63f:t==3||t==6?.72f:1.2f);
 }
}
}
