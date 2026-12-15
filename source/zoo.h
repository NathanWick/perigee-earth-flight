#include "animals.h"
namespace zoo {
U logbook[5];
API(discoveries) U* discoveries(){return logbook;}
void show(int t,float x,float y,float a,float phase,float k,U seed){
 if(t<27||t>=total)return;
 auto animal=animals[t-27];Rig f=animal.rig;
 float d=root(sq(X-x)+sq(Y-y));
 if(d>88||k<.01f)return;
 bool afloat=f<=squid||f==seaTurtle||f==seal;
 bool fly=(f>=bee&&f<=dragonfly)||(f>=owl&&f<=bird);
 float ground=bonds::ground(x,y);
 if(!bonds::active&&modified(fl(x),fl(y)))return;
 float z=ground;
 float wave=sin1(phase*3),sway=sin1(phase*5);
 bool swimming=afloat&&shoreDistance(x,y)<0;
 if(swimming)z+=k*((f==octopus||f==squid||f==jelly?.135f:f==seaTurtle||f==seal?-.08f:.059f)+.092f*wave);
 else if(afloat&&f!=seal&&f!=seaTurtle)z+=.28f*k+.69f+.10f*wave;
 if(fly)z+=1.44f+.29f*wave;
 if(f==frog)z+=.43f*mx(0,wave);
 if(!visible({x,y,z+k*.3f},k*1.76f))return;
 // Broken arcs of foam stay at the surface as the animal bobs.
 if(swimming&&d<28&&k>.36f){
  space({x,y,ground+.025f},a,k,d);
  float width=(f==ray||f==octopus?.69f:.35f)+.05f*wave;
  for(int j=-1;j<=1;j+=2)for(int i=0;i<10;i++){
   float u=i*.255f+.1f*wave,v=u+.258f;
   if(i==6||i==8)continue;
   V p=pos(.88f*cos1(u),j*width*sin1(u),0);
   V q=pos(.88f*cos1(v),j*width*sin1(v),0);
   V r=pos(.94f*cos1(v),j*(width+.027f)*sin1(v),0);
   face(p,q,r,pack(rgb(0x98e4de)));
  }
 }
 bonds::Capture capture(seed,t,x,y,k,a);if(capture.skip)return;
 if(d<36&&visible({x,y,z+k*.34f},k*.45f))logbook[t/32]|=1u<<(t%32);
 if(!bonds::active)k*=sm(88,51,d);
 space({x,y,z},a,k,d);
 V c=rgb(animal.color),m=rgb(animal.accent),ink=rgb(0x121729),milk=rgb(0xfaf5df);
 int sides=d>16?5:8;
 auto ball=[&](float l,float w,float h,float u,float v,float r,V color){oval(pos(l,w,h),{u,v,r},color,sides);};
 auto tube=[&](V a,V b,float r,float q,V color){rod(a,b,k*r,k*q,color,5);};
 auto fin=[&](V p,V q,V r,V color){surface(p,q,r,color);};
 auto eyes=[&](float l,float w,float h,float r){
  for(int j=-1;j<=1;j+=2){
   ball(l,j*w,h,r,r,r,ink);
   if(d<11)ball(l+r*.64f,j*(w+r*.54f),h+r*.49f,r*.36f,r*.36f,r*.36f,milk);
  }
 };
 auto tag=[&](float l,float h,float r){bonds::band(pos(l-.1f,0,h),pos(l+.1f,0,h),r*k,k,.5f);};
 if(d>34&&k<.8f){ball(0,0,.22f,.52f,.24f,.24f,c);return;}
 if(!fly&&!afloat&&d<18)contact(x,y,.45f*k,.32f*k,d,z,rgb(0x3c4833));
 if(f==octopus||f==jelly||f==squid){
  ball(-.08f,0,.2f,.33f,.32f,f==squid?.56f:.37f,c);
  if(f!=jelly)eyes(.216f,.155f,.22f,.083f);
  for(int j=0;j<8;j++){
   float b=TAU*j/8;
   V prev=pos(.1f*cos1(b),.1f*sin1(b),.08f);
   for(int i=1;i<=6;i++){
    float u=i/6.f,r=.13f+u*(f==jelly?.27f:.66f),q=b+u*.64f*sin1(phase*3+j+4*u);
    V p=pos(r*cos1(q),r*sin1(q),.09f-.24f*u+.19f*u*sin1(phase*4+j+5*u));
    tube(prev,p,(f==jelly?.035f:.12f)*(1.17f-u),.106f*(1.04f-u),i==4?m:c);prev=p;
   }
   ball(.29f*cos1(b),.29f*sin1(b),.25f,.045f,.045f,.05f,m);
  }
  tag(0,.13f,.348f);return;
 }
 if(f==ray){
  ball(0,0,0,.61f,.47f,.14f,c);eyes(.4f,.15f,.114f,.055f);
  for(int j=-1;j<=1;j+=2){
   V w=pos(-.19f,1.08f*j,.34f*wave);
   fin(pos(.62f,0,0),pos(-.57f,0,0),w,c);
   fin(pos(.62f,0,0),w,pos(.16f,j*.43f,.12f),m);
  }
  tube(pos(-.39f,0,0),pos(-1.46f,.23f*sway,.08f),.063f,.008f,c);tag(.18f,0,.31f);return;
 }
 if(f==snake||f==cobra||f==eel){
  V prev=pos(-1,0,0);
  for(int i=1;i<=19;i++){
   float u=i/19.f,b=sin1(PI*.81f*u),r=.105f*b+.012f;
   V p=pos(-1+1.82f*u,.215f*sin1(8*u-phase*4),r+(f==cobra?.59f*sm(.68f,1,u):0));
   tube(prev,p,r,r,i%3?c:m);prev=p;
  }
  if(f==cobra)oval(prev-axisZ*.13f,{.16f,.24f,.27f},m,7);
  oval(prev,{.171f,.12f,.107f},c,7);
  for(int j=-1;j<=1;j+=2)oval(prev+axisX*.095f+axisY*(j*.08f)+axisZ*.048f,{.03f,.03f,.03f},ink,5);
  bonds::band(prev-axisX*.1f,prev,.12f*k,k,.25f);return;
 }
 if(f<=whale){
  bool big=f<=whaleShark||f==whale,round=f==puff;
  float l=big?.87f:.52f,r=round?.384f:big?.265f:.185f,b=big?.26f:.30f;
  ball(0,0,0,l,r,b,c);
  ball(.11f,0,-b*.5f,l*.74f,r*.89f,b*.52f,big?milk:m);
  if(f==hammer)ball(.71f,0,.03f,.158f,.49f,.105f,c);
  eyes(l*.77f,f==hammer?.46f:r*.59f,.083f,.047f);
  if(f==sword)tube(pos(.35f,0,0),pos(1.35f,0,.06f),.06f,.003f,c);
  V tail=pos(-l*1.19f,.25f*sway,.045f*wave);
  tube(pos(-l*.41f,0,0),tail,.19f,.064f,c);
  fin(pos(.24f,0,b*.65f),pos(-.18f,0,b+.37f),pos(-.31f,0,b*.65f),c);
  for(int j=-1;j<=1;j+=2){
   V tip=f==whale?axisY*(.46f*j):axisZ*(j*(big?.43f:.28f));
   fin(tail+axisX*.15f,tail-axisX*.25f+tip,tail-axisX*.16f,big?c:m);
   fin(pos(.32f,0,0),pos(-.25f,j*(big?.63f:.36f),-.16f+.07f*wave),pos(-.14f,0,0),c);
   if(f==whale)ball(.34f,j*.21f,.1f,.16f,.035f,.06f,m);
   if(f==whaleShark||round)for(int n=0;n<9;n++)ball(.51f*l*cos1(n),j*r*.74f,.13f+.065f*sin1(3.6f*n),.034f,.034f,.034f,m);
  }
  if(!big&&!round)for(int i=-1;i<2;i++)ball(i*.256f,0,0,.044f,.193f-.026f*ab(i),.313f-.04f*ab(i),m);
  if(f==spiny||round)for(int i=0;i<11;i++)tube(pos(.37f-i*.07f,0,.14f),pos(.28f-i*.081f,0,.44f),.047f,0,m);
  tag(.21f,0,b*1.04f);return;
 }
 if(f==crab||(f>=bee&&f<=snail)){
  bool av=f==spider||f==scorpion||f==crab;
  ball(-.12f,0,.29f,.39f,av?.27f:.235f,.24f,c);
  ball(.27f,0,.28f,.21f,.186f,.18f,f==crab?c:m);eyes(.42f,.111f,.333f,.069f);
  if(f==bee||f==ant)for(int i=0;i<3;i++)ball(-.28f+i*.14f,0,.29f,.051f,.239f,.25f,m);
  if(f==snail){ball(-.17f,0,.48f,.32f,.29f,.34f,m);ball(0,0,.11f,.52f,.16f,.12f,c);}
  for(int j=-1;j<=1;j+=2){
   tube(pos(.3f,j*.08f,.38f),pos(.54f,.29f*j,.69f),.023f,.013f,ink);
   if(f==snail)ball(.54f,.29f*j,.69f,.05f,.05f,.05f,ink);
   else for(int i=0;i<(av?4:3);i++){
    float x=i*.2f-.29f;
    V knee=pos(x*1.41f,j*.38f,.33f+.08f*sin1(phase*7+i*3+j));
    tube(pos(x,0,.24f),knee,.041f,.036f,c);tube(knee,pos(x*1.7f+.06f*sway,j*.62f,0),.039f,.014f,m);
   }
   if(fly)for(int i=0;i<2;i++){
    float w=f==flutter?.87f:.71f;
    V wing=pos(.16f-i*.46f,j*w,.39f+.45f*sin1(phase*13+i*.27f));
    V mid=pos(.18f-i*.31f,.06f*j,.38f);
    fin(mid,wing-axisX*.24f,wing+axisX*.21f,f==flutter?c:rgb(0xbeeffe));
    fin(wing-axisX*.24f,wing+axisX*.21f,wing+axisY*(j*.18f),m);
   }
   if(f==beetle)for(int i=0;i<3;i++)ball(i*.15f-.28f,j*.13f,.48f,.045f,.045f,.06f,m);
   if(f==crab||f==scorpion||f==mantis){
    tube(pos(.2f,0,.25f),pos(.54f,.5f*j,.46f),.063f,.071f,c);
    for(int i=-1;i<=1;i+=2)tube(pos(.54f,.5f*j,.46f),pos(.83f,j*.5f,.5f+i*.1f),.113f,.018f,m);
   }
  }
  if(f==scorpion){
   V p=pos(-.27f,0,.26f);
   for(int i=0;i<=8;i++){V q=pos(-.23f-.39f*sin1(i*.45f),0,.62f-.36f*cos1(i*.45f));tube(p,q,.087f,.068f,c);p=q;}
   tube(p,p-axisZ*.25f,.094f,0,m);
  }
  tag(.14f,.29f,.218f);return;
 }
 bool turtle=f==seaTurtle||f==tortoise,low=f<=axolotl||f==seal,winged=f>=penguin&&f<=peacock;
 float back=low?.25f:winged?.49f:.568f,neck=f==alpaca?1.32f:winged?.948f:low?.34f:.83f;
 float nose=winged?.16f:low?.58f:.48f;
 if(f==frog||f==hedgehog){back=.28f;neck=.35f;nose=.37f;}
 if(f==seal)back=.29f;
 ball(0,0,back,winged?.31f:.545f,.285f,turtle?.39f:winged?.43f:.291f,c);
 if(turtle||f==hedgehog){
  for(int i=-2;i<=2;i++)ball(.168f*i,0,back+.16f,.044f,.28f-.027f*ab(i),.243f-.05f*ab(i),m);
 }else if(winged)ball(.175f,0,back,.161f,.22f,.31f,milk);
 else if(f!=seal)for(int i=-2;i<=2;i++)ball(i*.153f,0,back+.03f,.046f,.295f-.026f*ab(i),.28f-.037f*ab(i),m);
 tube(pos(.2f,0,back),pos(nose,0,neck),.201f,.158f,c);
 ball(nose,0,neck,.24f,.228f,.23f,f==owl?m:c);
 eyes(nose+.162f,.152f,neck+.052f,f==frog||f==owl?.077f:.043f);
 if(winged)tube(pos(nose+.16f,0,neck),pos(nose+(f==toucan?.78f:.47f),0,neck-.04f),.112f,.022f,m);
 else{
  float snout=f==gator?.75f:f==dog?.338f:.24f;
  ball(nose+snout*.73f,0,neck-.067f,snout*.69f,.144f,.11f,f==cat?milk:m);
  ball(nose+snout*1.35f,0,neck-.02f,.056f,.08f,.047f,f==pig?m:ink);
 }
 for(int j=-1;j<=1;j+=2){
  if(winged){
   V tip=pos(-.31f,j*(fly?.85f:.39f),back+(fly?.41f*sway:-.23f));
   fin(pos(.24f,j*.18f,back+.18f),tip,pos(-.27f,j*.12f,back),c);
   tube(pos(0,j*.12f,.38f),pos(.09f,j*.13f,.06f),.047f,.046f,m);
   ball(.13f,j*.13f,.054f,.146f,.066f,.042f,m);
  }else for(int i=-1;i<=1;i+=2){
   float shift=.109f*sin1(phase*3.8f+i*j*1.57f);
   V base=pos(i*.32f,j*.17f,back),foot=pos(i*.32f+shift,j*(low?.38f:.19f),.063f);
   if(f==seaTurtle||f==seal)foot=pos(i*.41f,j*.61f,.17f+.13f*sway);
   tube(base,foot,low?.124f:.104f,.062f,c);
   oval(foot,{.124f,.071f,.064f},m,5);
  }
  if(!winged&&!low){
   V ear=pos(nose-.024f,j*.14f,neck+.137f);
   if(f==panda||f==bear)oval(ear+axisZ*.055f,{.101f,.097f,.111f},m,6);
   else tube(ear,ear+axisY*(j*.093f)+axisZ*(f==goat||f==cow?.31f:.193f),.114f,.013f,m);
  }
  if(f==axolotl)for(int i=0;i<3;i++)tube(pos(.48f,.16f*j,.37f),pos(.25f+i*.134f,j*.47f,.43f+i*.064f),.055f,.017f,m);
 }
 if(!turtle&&!winged&&f!=frog){
  V p=pos(-.36f,0,back);
  for(int i=1;i<=5;i++){
   V q=pos(-.36f-i*(low?.21f:.117f),.225f*wave*i/5,back+i*(low?-.021f:.086f));
   tube(p,q,.028f*(6-i),.023f*(6-i),i%2?c:m);p=q;
  }
 }
 if(f==peacock)for(int i=-6;i<=6;i++){
  V end=pos(-.46f,sin1(i*.19f),.4f+cos1(i*.19f));
  tube(pos(-.32f,0,.32f),end,.036f,.119f,m);oval(end,{.057f,.085f,.09f},c,5);
 }
 tag(nose-.042f,neck-.09f,.234f);
}
void wild(){
 if(h>=100)return;
 float clock=params[127]?params[127]:T;
 auto roam=[&](int t,float x,float y,U id,float rad){
  auto a=animals[t-27];
  float p=clock*(.42f/(a.size+.65f))+id%91;
  x+=rad*sin1(p);y+=rad*.47f*cos1(p);
  if(a.rig<=squid||a.rig==seaTurtle){
   if(land(x,y)>.21f&&shoreDistance(x,y)>-.2f)return;
  }else if(shoreDistance(x,y)<-.5f&&a.rig!=seal&&a.rig!=crab&&a.rig!=duck&&a.rig!=dragonfly)return;
  show(t,x,y,-p,clock+id%199,a.size,id);
 };
 if(ab(X-7200)<112&&ab(Y)<115){
  int j=0;
  for(int t=27;t<total;t++)if(animals[t-27].area==9){
   int ix=j%5,row=j/5;
   float x=7200+(ix-2)*(3.6f+row*1.6f),y=6+row*6;
   if(t==27){x=7198;y=8;}
   if(t==31){x=7201.6f;y=5;}
   if(t==28){x=7208;y=10;}
   if(t==29){x=7191;y=13;}
   if(t==30){x=7203;y=13;}
   roam(t,x,y,56000+t,animals[t-27].size>1.2f?2.6f:.85f);j++;
  }
 }
 if(ab(X)<76&&ab(Y)<76){
  roam(104,1.55f,6.4f,290102,.63f);roam(101,-1.35f,12.5f,290103,.94f);
  roam(79,-1.4f,4.8f,290104,.81f);
 }
 int ix=fl(X/17),iy=fl(Y/17);
 for(int i=ix-5;i<=ix+5;i++)for(int j=iy-5;j<=iy+5;j++){
  U id=seed(i,j)^0x61e184u;
  float x=17*(i+.18f+.64f*rand1(id+1)),y=17*(j+.18f+.64f*rand1(id+2));
  if(sq(x-X)+sq(y-Y)>90*90||(ab(x)<44&&ab(y)<55))continue;
  Habitat b=habitat(x,y);
  bool water=stream(b)<0||land(x,y)<.16f;
  int area=land(x,y)<.16f?9:b.kind;
  int options[total],n=0;
  for(int t=27;t<total;t++){
   auto a=animals[t-27];bool swims=a.rig<=squid||a.rig==seaTurtle;
   if(a.area==area&&(water==swims||a.rig==crab||a.rig==seal||a.rig==duck))options[n++]=t;
  }
  if(!n)continue;
  int t=options[id%n];
  for(int k=0;k<(animals[t-27].size<.5f?3:1);k++)
   roam(t,x+1.1f*k,y-.8f*k,id+k,animals[t-27].size+.88f);
 }
}
}
