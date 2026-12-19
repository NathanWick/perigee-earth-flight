#include "animals.h"
namespace zoo {
U logbook[5];
API(discoveries) U* discoveries(){return logbook;}
void show(int t,float x,float y,float a,float phase,float k,U seed){
 if(t<27||t>=total)return;
 LocalRig tile;
 auto animal=animals[t-27];Rig f=animal.rig;
 float d=root(sq(X-x)+sq(Y-y));
 if(d>(bonds::extended?155:88)||k<.01f)return;
 bool afloat=f<=seaTurtle||f==seal||f==axolotl||f==gator;
 bool fly=(f>=bee&&f<=dragonfly)||(f>=owl&&f<=bird);
 float ground=bonds::ground(x,y);
 if(!bonds::active&&modified(fl(x),fl(y)))return;
 float z=ground;
 float wave=sin1(phase*3),sway=sin1(phase*5);
 bool swimming=afloat&&waterDepth(x,y)>0;
 if(swimming)z=(bonds::active?ground:freeSurface(x,y))+diveLevel(x,y,k,phase);
 if(fly)z+=loft>=0?loft:1.44f+.29f*wave;
 if(f==frog)z+=.43f*mx(0,wave)*strideWeight;
 if(!visible({x,y,z+k*.3f},k*1.76f))return;
 bonds::Capture capture(seed,t,x,y,k,a);if(capture.skip)return;
 if(!bonds::active&&d<36&&visible({x,y,z+k*.34f},k*.45f))logbook[t/32]|=1u<<(t%32);
 if(!bonds::active&&!bonds::extended)k*=sm(88,51,d);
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
 if((!fly||loft>=0&&loft<.12f)&&!swimming&&d<18)contact(x,y,.45f*k,.32f*k,d,z,rgb(0x3c4833));
#include "frogs.h"
 if(f==octopus||f==jelly||f==squid){
  ball(-.08f,0,.2f,f==jelly?.434f:.33f,f==jelly?.437f:.32f,f==squid?(t==53?.56f:.392f):f==jelly?.223f:.37f,c);
  if(f==jelly)ball(-.08f,0,.113f,.43f,.436f,.093f,m);
  if(f==squid)for(int j=-1;j<=1;j+=2)fin(pos(0,0,.7f),pos(-.18f,j*.46f,.57f),pos(0,0,.16f),m);
  if(f!=jelly)eyes(.216f,.155f,.22f,.083f);
  for(int j=0;j<8;j++){
   float b=TAU*j/8;
   V prev=pos(.1f*cos1(b),.1f*sin1(b),.08f);
   int sections=crowdLOD?3:6;
   for(int i=1;i<=sections;i++){
    float u=float(i)/sections,r=.13f+u*(f==jelly?.27f:.66f),q=b+u*.64f*sin1(phase*3+j+4*u);
    V p=pos(r*cos1(q),r*sin1(q),.09f-.24f*u+.19f*u*sin1(phase*4+j+5*u));
    if(f==jelly)p=pos(-.08f+.266f*cos1(b)+u*.071f*wave,.266f*sin1(b)+.056f*sin1(7*u+phase+j),.1f-u*(t==51?.458f:.831f));
    float r0=f==jelly?.034f:.12f;
    tube(prev,p,r0*(1.17f-u),r0*(1.04f-u),i==4?m:c);prev=p;
   }
   ball(.29f*cos1(b),.29f*sin1(b),.25f,.045f,.045f,.05f,m);
  }
  tag(0,.13f,.348f);return;
 }
 if(f==ray){
  ball(0,0,0,.61f,.47f,.14f,c);eyes(.4f,.15f,.114f,.055f);
  for(int j=-1;j<=1;j+=2){
   V w=pos(-.19f,1.08f*j,.34f*wave);
   if(t==33)tube(pos(.451f,.206f*j,.036f),pos(.831f,.251f*j,.116f),.103f,.026f,c);
   if(t==34&&!crowdLOD)for(int i=0;i<5;i++)ball(i*.143f-.28f,j*(.21f+.052f*sin1(i*5)),.113f,.035f,.035f,.015f,m);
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
  if(d<9&&!crowdLOD){
   if(t==62)for(int i=0;i<4;i++)ball(-1-i*.047f,0,.045f,.036f,.046f,.045f,rgb(0xdbc183));
   if(t==45)for(int j=-1;j<=1;j+=2)tube(prev+axisX*.12f,prev+axisY*(.32f*j)+axisX*.22f-axisZ*.11f,.014f,.003f,m);
   if(f!=eel){
    V tip=prev+axisX*(.22f+.06f*sin1(8*T));
    tube(prev,tip,.013f,.009f,rgb(0xda3150));
    for(int j=-1;j<=1;j+=2)tube(tip,tip+axisX*.066f+axisY*(.023f*j),.009f,0,rgb(0xdf2854));
   }
  }
  if(f==cobra)oval(prev-axisZ*.13f,{.16f,.24f,.27f},m,7);
  oval(prev,{.171f,.12f,.107f},c,7);
  for(int j=-1;j<=1;j+=2)oval(prev+axisX*.095f+axisY*(j*.08f)+axisZ*.048f,{.03f,.03f,.03f},ink,5);
  bonds::band(prev-axisX*.1f,prev,.12f*k,k,.25f);return;
 }
 if(f<=whale){
  bool big=f<=whaleShark||f==whale,round=f==puff;
  bool slim=f==sword||t==43;
  float l=big?.87f:slim?.713f:t==37?.404f:.52f,r=round?.384f:big?.265f:.185f,b=big?.26f:slim?.179f:t==37?.383f:.30f;
  ball(0,0,0,l,r,b,c);
  ball(.11f,0,-b*.5f,l*.74f,r*.89f,b*.52f,big?milk:m);
  if(f==hammer)ball(.71f,0,.03f,.158f,.49f,.105f,c);
  eyes(l*.77f,f==hammer?.46f:r*.59f,.083f,.047f);
  if(t==50)ball(.536f,0,.072f,.31f,.25f,.241f,c);
  if(t==40)tube(pos(.35f,0,0),pos(1.35f,0,.06f),.06f,.003f,c);
  V tail=pos(-l*1.19f,.25f*sway,.045f*wave);
  tube(pos(-l*.41f,0,0),tail,.19f,.064f,c);
  if(t!=50)fin(pos(.24f,0,b*.65f),pos(-.18f,0,b+(big?.37f:.145f)),pos(-.31f,0,b*.65f),t==36?ink:c);
  if(t==30)fin(pos(-.19f,0,b+.24f),pos(-.18f,0,b+.37f),pos(-.073f,0,b+.241f),ink);
  for(int j=-1;j<=1;j+=2){
   V tip=f==whale?axisY*(.46f*j):axisZ*(j*(big?.43f:.28f));
   fin(tail+axisX*.15f,tail-axisX*.25f+tip,tail-axisX*.16f,big?c:m);
   fin(pos(.32f,0,0),pos(-.25f,j*(big?.63f:.36f),-.16f+.07f*wave),pos(-.14f,0,0),c);
   if(t==36||t==43)ball(-.106f,j*r*.882f,.02f,.31f,.026f,.052f,t==36?ink:m);
   if(t==42)for(int i=0;i<3;i++)ball(.286f*i-.275f,j*r*(i==1?.811f:.64f),.083f*sin1(i*6.92f),.112f,.054f,.133f,m);
   if(t==48)ball(.34f,j*.21f,.1f,.16f,.035f,.06f,m);
   if(f==whaleShark||round)for(int n=0;n<9;n++)ball(.51f*l*cos1(n),j*r*.74f,.13f+.065f*sin1(3.6f*n),.034f,.034f,.034f,m);
  }
  if(t==35||t==37||f==spiny)for(int i=-1;i<2;i++)ball(i*.256f,0,0,.044f,.193f-.026f*ab(i),.313f-.04f*ab(i),m);
  if(f==spiny||round)for(int i=0;i<11;i++)tube(pos(.37f-i*.07f,0,.14f),pos(.28f-i*.081f,0,.44f),.047f,0,m);
  tag(.21f,0,b*1.04f);return;
 }
 if(f==crab||(f>=bee&&f<=snail)){
  bool av=f==spider||f==scorpion||f==crab;
  bool tiny=f==dragonfly||f==flutter,beet=f==beetle;
  ball(-.12f,0,.29f,tiny?.481f:.39f,tiny?.083f:f==crab?.405f:av?.27f:.235f,tiny?.092f:beet?.281f:.24f,c);
  if(f==ant)ball(-.483f,0,.341f,.225f,.187f,.197f,m);
  if(t==88)tube(pos(.21f,0,.431f),pos(.64f,0,.625f),.065f,.009f,c);
  if(f==dragonfly)tube(pos(-.341f,0,.29f),pos(-1.096f,0,.274f),.083f,.017f,c);
  if(t==96)ball(-.187f,0,.513f,.083f,.067f,.03f,m);
  ball(.27f,0,.28f,tiny?.143f:.21f,tiny?.119f:.186f,tiny?.123f:.18f,f==crab?c:m);
  if(f!=snail)eyes(tiny?.36f:.42f,tiny?.08f:.111f,.333f,t==95?.099f:.069f);
  if(f==bee)for(int i=0;i<3;i++)ball(-.28f+i*.14f,0,.29f,.051f,.239f,.25f,m);
  if(f==snail){ball(-.17f,0,.48f,.32f,.29f,.34f,m);ball(0,0,.11f,.52f,.16f,.12f,c);}
  for(int j=-1;j<=1;j+=2){
   if(!av&&f!=dragonfly)tube(pos(.3f,j*.08f,.38f),pos(.54f,.29f*j,.69f),.023f,.013f,ink);
   if(f==snail&&!crowdLOD){
    V p=pos(-.174f,.293f*j,.476f);
    for(int l=1;l<=16;l++){
     float u=l*.58f,r=l*.014f;
     V q=pos(-.174f+r*cos1(u),(.293f-r*r*1.32f)*j,.476f+r*sin1(u));
     tube(p,q,.019f,.021f,c);p=q;
    }
   }
   if(f==snail)ball(.54f,.29f*j,.69f,.05f,.05f,.05f,ink);
   else for(int i=0;i<(av?4:3);i++){
    float x=i*.2f-.29f;
    V knee=pos(x*1.41f,j*.38f,.33f+.08f*sin1(phase*7+i*3+j));
    tube(pos(x,0,.24f),knee,.041f,.036f,c);tube(knee,pos(x*1.7f+.06f*sway,j*.62f,0),.039f,.014f,m);
   }
   if(fly)for(int i=0;i<2;i++){
    float w=f==flutter?.87f:f==dragonfly?.951f:.62f;
    V wing=pos(.16f-i*.46f,j*w,.39f+.45f*(1-resting)*sin1(phase*13+i*.27f));
    V mid=pos(.18f-i*.31f,.06f*j,.38f);
    if(f==flutter){
     V a=wing-axisX*.253f,b=wing+axisX*.242f;
     fin(mid,a,b,c);fin(a,b,wing+axisY*(j*.18f),m);
     if(!crowdLOD)oval(mix(mid,wing,.75f),{.082f,.071f,.054f},m,5);
     continue;
    }
    fin(mid,wing-axisX*.24f,wing+axisX*.21f,rgb(0xbeeffe));
    fin(wing-axisX*.24f,wing+axisX*.21f,wing+axisY*(j*.18f),m);
   }
   if(f==beetle)for(int i=0;i<3;i++)ball(i*.15f-.28f,j*.13f,.48f,.045f,.045f,.06f,m);
   if(t==93)tube(pos(-.328f,0,.29f),pos(-.543f,.25f*j,.57f),.114f,.038f,m);
   if(f==crab||f==scorpion||t==92){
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
#include "mammals.h"
#include "birds.h"
#include "reptiles.h"
}
}
