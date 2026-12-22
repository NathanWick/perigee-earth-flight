// The two revelers share a metre-scale puppet rig. All motion is sampled
// from the film clock. A cut, seek or replay needs no pose history.
namespace cinecast {
constexpr V gold=rgb(0xf5ae40),bronze=rgb(0xab5628),bone=rgb(0xffe3a1),
 black=rgb(0x1c1024),red=rgb(0xb52e29),jade=rgb(0x468878),amethyst=rgb(0x86518b),
 wood=rgb(0x7b3220),honey=rgb(0xcf6927),leather=rgb(0x472234),indigo=rgb(0x2b284f);
struct Frame{
 V o,r,f,u;
 Frame(V p,float a=0,float h=0):o(p){
  r={cos1(a),sin1(a),0};
  f={sin1(a)*cos1(h),-cos1(a)*cos1(h),sin1(h)};
  u=cross(f,r);
 }
 V at(float x,float y,float z)const{return o+r*x+f*y+u*z;}
 void axes()const{axisX=r;axisY=f*(-1);axisZ=u;}
};
void gem(V p,V radii,V col){oval(p,radii,col,10);}
void beam(V a,V b,float w,float h,V col){rod(a,b,w,h,col,8);}
void shadow(V p,float x,float y,float strength=1){
 // The fast cinematic raster uses one color per face. Concentric bands
 // keep a penumbra in that mode, with feet a little above the body shade.
 p.z=x<.3f?.016f:.012f;
 V floor=rgb(x<.3f?0x48333c:0x655358),dark=rgb(0x281b24);
 for(int n=0;n<5;n++){
  float lo=n*.2f,hi=lo+.2f;
  U tint=pack(mix(floor,dark,strength*(1-sq(.5f*(lo+hi)))));
  V a=p+V{x*lo,0,0},b=p+V{x*hi,0,0};
  for(int i=1;i<=22;i++){
   V edge={x*cos1(TAU*i/22),y*sin1(TAU*i/22),0};
   V c=p+edge*hi,d=p+edge*lo;
   face(a,b,c,tint);
   if(n)face(a,c,d,tint);
   a=d;b=c;
  }
 }
}
V joint(V a,V b,float len,V pole){
 V d=b-a,n=norm(d);
 return mix(a,b,.5f)+norm(pole-n*dot(n,pole))*root(mx(.0004f,sq(len)-dot(d,d)*.25f));
}
// Layered painted wooden mask. The carved lower jaw hinges with the
// spoken beats. The pupils and amber rims move beneath separate brows.
void mask(Frame g,float t,float jaw,float shock,float roar,bool rival){
 g.axes();
 auto p=[&](float x,float y,float h){return g.at(x,y,h);};
 V skin=rival?amethyst:jade,paint=rival?indigo:wood,edge=rival?rgb(0xc175af):honey;
 V hair=rival?rgb(0x332360):rgb(0x22233c);
 float blink=1;
 for(int k=0;k<4;k++){
  float a=k==0?1.73f:k==1?4.92f:k==2?8.09f:14.21f;
  blink*=1-.95f*sm(.097f,.012f,ab(t-a));
 }
 gem(g.o,{.341f,.301f,.351f},skin);
 gem(p(0,.127f,.027f),{.369f,.229f,.354f},paint);
 // Layered crown and offset locks around the back of the head.
 for(int j=-3;j<=3;j++){
  float x=j*.085f,h=.321f-.011f*j*j;
  V a=p(x,-.016f,h),b=p(x*1.24f,-.163f,h+.053f+.028f*cos1(j*3.1f));
  beam(a,b,.089f,.073f,hair);
  beam(b,p(x*1.31f,-.338f,h-.116f+.035f*sin1(t*4+j)),.073f,0,hair);
 }
 float gape=.029f+.135f*jaw+.036f*shock;
 V chin=p(0,.226f,-.228f-gape);
 gem(chin,{.283f,.172f,.123f},skin);
 gem(p(0,.345f,-.185f-.63f*gape),{.247f,.079f,.069f+.583f*gape},black);
 gem(p(0,.391f,-.223f-gape),{.123f,.045f,.029f},red);
 for(int i=-2;i<=2;i++){
  V tooth=p(.061f*i,.421f,-.133f-.005f*ab(i));
  beam(tooth,tooth-g.u*(.054f+.018f*(i&1)),.03f,.016f,bone);
  if(jaw>.08f||shock>.1f){
   V q=p(i*.051f,.414f,-.245f-gape);
   beam(q,q+g.u*.046f,.023f,.009f,bone);
  }
 }
 for(int j=-1;j<=1;j+=2){
  // Upturned pointed ears and articulated earrings.
  V base=p(j*.261f,.01f,.006f);
  V point=p(j*.567f,-.14f,.129f+.064f*shock+.015f*sin1(t*4+j));
  beam(base,point,.143f,.008f,skin);
  beam(base+g.f*.092f,point,.061f,.001f,rival?red:rgb(0xd08965));
  V stud=p(j*.382f,.055f,-.036f);
  gem(stud,{.041f,.035f,.041f},gold);
  V pendant=stud-g.u*.167f+g.r*(.028f*sin1(6*t+j));
  beam(stud,pendant,.012f,.01f,bronze);
  gem(pendant,{.031f,.03f,.058f},rival?gold:rgb(0x44dccc));
  // Curved horns with ridged gold sockets and pale tips.
  V a=p(j*.277f,0,.217f);
  V b=p(j*(rival?.391f:.487f),-.044f,.248f);
  V c=p(j*(rival?.46f:.562f),-.093f,rival?.438f:.383f);
  V tip=p(j*(rival?.37f:.511f),rival?-.28f:.002f,rival?.651f:.555f);
  beam(a,b,.124f,.086f,bronze);beam(b,c,.088f,.06f,gold);beam(c,tip,.061f,0,bone);
  for(int k=0;k<3;k++){
   float u=k*.241f,r=.136f-.035f*u;
   beam(mix(a,b,u),mix(a,b,u+.095f),r,r-.003f,k?gold:black);
  }
  // The cheek facets and painted streaks turn with the skull.
  V face=p(.291f*j,.245f,-.072f);
  gem(face,{.103f,.073f,.127f},edge);
  for(int k=0;k<3;k++){
   V q=face+g.f*.073f-g.u*(k*.035f);
   beam(q+g.r*(j*.053f),q-g.r*(j*.041f)-g.u*.027f,.013f,.006f,k==1?bone:red);
  }
  V tusk=p(j*.199f,.397f,-.246f-gape);
  V mid=tusk+g.u*.091f+g.r*(j*.033f)+g.f*.035f;
  beam(tusk,mid,.045f,.033f,bone);
  beam(mid,mid+g.u*.078f-g.r*(j*.016f),.034f,0,bone);
  V eye=p(j*.153f,.331f,.06f);
  float lid=(.069f+.044f*shock+.012f*roar)*blink;
  gem(eye,{.136f,.061f,.121f},black);
  gem(eye+g.f*.027f,{.116f,.054f,lid},rival?rgb(0x34facc):rgb(0xff7621));
  V pupil=eye+g.f*.067f-g.r*(shock*.036f)+g.u*(shock*.037f);
  gem(pupil,{.069f,.024f,lid*.78f},rival?rgb(0xa7fff1):rgb(0xffed62));
  gem(pupil+g.f*.014f,{.023f,.014f,lid*.69f},black);
  gem(pupil+g.f*.029f+g.r*.021f+g.u*(lid*.41f),{.011f,.009f,.011f*blink},rgb(0xffffff));
  V inner=p(j*.042f,.405f,.094f+.138f*shock+.015f*roar);
  V outer=p(j*.317f,.32f,.208f+.035f*shock-.04f*roar);
  beam(inner,outer,.054f,.041f,hair);
  beam(inner+g.u*.041f,outer+g.u*.034f,.022f,.013f,gold);
 }
 // A geometric sun inlay, central nose ridge and nostrils.
 V sun=p(0,.355f,.26f);
 for(int j=0;j<7;j++){
  V ray=g.r*cos1(j*TAU/7)+g.u*sin1(j*TAU/7);
  beam(sun+ray*.063f,sun+ray*.105f,.012f,.005f,gold);
 }
 gem(sun,{.066f,.037f,.066f},gold);
 gem(sun+g.f*.028f,{.043f,.022f,.043f},rival?red:rgb(0x18afa7));
 beam(p(0,.333f,.176f),p(0,.423f,-.077f),.043f,.063f,edge);
 gem(p(0,.416f,-.077f),{.128f,.099f,.069f},skin);
 for(int j=-1;j<=1;j+=2)gem(p(j*.064f,.501f,-.094f),{.026f,.016f,.021f},black);
}
// A wood-and-brass boar effigy. A visible socket on the underside fits
// the ferrule of the staff. No part of the carving changes size in flight.
void carving(V center,V up){
 Frame g(center);
 g.u=up;g.f={0,-1,0};g.r=cross(g.u,g.f);g.axes();
 auto p=[&](float x,float y,float h){return g.at(x,y,h);};
 beam(p(0,0,-.309f),p(0,0,-.165f),.105f,.175f,bronze);
 beam(p(0,0,-.302f),p(0,0,-.264f),.115f,.12f,gold);
 gem(center,{.264f,.198f,.227f},honey);
 for(int j=-1;j<=1;j+=2){
  beam(p(.145f*j,0,.084f),p(.292f*j,-.05f,.357f),.099f,0,wood);
  beam(p(.149f*j,.062f,.085f),p(.281f*j,.014f,.33f),.06f,0,red);
  gem(p(.14f*j,.16f,.048f),{.063f,.031f,.058f},black);
  gem(p(.145f*j,.187f,.048f),{.028f,.012f,.031f},gold);
  beam(p(.069f*j,.208f,.102f),p(.201f*j,.131f,.181f),.029f,.006f,wood);
  V a=p(.114f*j,.229f,-.139f),b=p(.221f*j,.248f,-.056f);
  beam(a,b,.041f,.031f,bone);beam(b,b+up*.107f-g.r*(.015f*j),.031f,0,bone);
  beam(p(.229f*j,.119f,-.03f),p(.14f*j,.156f,-.142f),.031f,.014f,red);
 }
 gem(p(0,.226f,-.051f),{.148f,.079f,.103f},wood);
 for(int j=-1;j<=1;j+=2)gem(p(.061f*j,.301f,-.052f),{.021f,.012f,.034f},black);
 gem(p(0,.178f,.141f),{.042f,.022f,.044f},rgb(0x62efd8));
 for(int i=-1;i<=1;i++)beam(p(.044f*i,0,.152f),p(.063f*i,-.038f,.304f-.038f*ab(i)),.046f,0,red);
}
struct Prop{
 V grip,shaft,boar,carvingUp,left;
 float take,grab,release;
};
Prop props(float t,float x){
 float pick=sm(4.13f,5.42f,t),low=sm(5.55f,6.12f,t)-sm(6.16f,7.08f,t);
 float rise=sm(8.52f,9.61f,t),panic=sm(11.61f,12.29f,t),run=sm(15,15.48f,t);
 float lift=sm(6.18f,7.43f,t),align=sm(7.1f,7.71f,t),snap=sm(7.7f,8.04f,t);
 float shudder=.038f*sin1(t*21)*rise*(1-panic);
 V grip=mix(V{-.48f,-.76f,.064f},V{-.374f,-.77f,1.225f},pick);
 grip.z-=low*.44f;
 grip=mix(grip,{-.549f+shudder,-.49f,2.093f+shudder},rise);
 grip=mix(grip,{-.79f,.028f,1.061f},panic);
 grip=mix(grip,{-.535f,.018f,1.067f+.184f*sin1(13*t)},run);grip.x+=x*run;
 float angle=.272f*pick-.83f*low+1.371f*rise+.71f*panic-.55f*run+.043f*sin1(t*14)*rise;
 V shaft={cos1(angle),0,sin1(angle)};
 V socket=grip+shaft*.86f;
 // The socket moves over the exposed tip, then slides down the shaft.
 V boar=mix({.79f,-.74f,.318f},socket+shaft*(.552f-.249f*snap),lift);
 float turn=PI*.5f+(angle-PI*.5f)*align;
 V up={cos1(turn),0,sin1(turn)};
 V palm=boar+V{.194f,-.103f,-.096f};
 Frame standard({});standard.axes();
 if(pick<1)shadow(grip,.96f,.121f,(1-pick)*.78f);
 if(lift<1)shadow({.79f,-.74f,0},.33f,.231f,(1-lift)*.8f);
 beam(grip-shaft*.86f,socket,.062f,.046f,wood);
 for(int n=0;n<7;n++){
  V a=grip+shaft*(.047f*n-.153f);
  beam(a,a+shaft*.044f,.071f,.07f,n&1?bronze:honey);
 }
 for(int n=-1;n<=1;n+=2){
  V a=grip+shaft*(n*.753f);
  beam(a,a+shaft*(n*.067f),.069f,.069f,gold);
 }
 beam(socket-shaft*.04f,socket+shaft*.019f,.058f,.044f,bone);
 V tie=grip+shaft*.654f;
 V flag=tie+V{.054f*sin1(t*4),.031f,-.297f}*pick;
 if(pick>.01f){
  V edge=tie+shaft*.066f,q=flag+V{.12f+.066f*sin1(t*8),0,-.113f};
  surface(tie,edge,flag,red);surface(edge,q,flag,red);
  beam(flag,q,.019f,.01f,gold);
 }
 carving(boar,up);
 return {grip,shaft,boar,up,palm,sm(3.24f,4.13f,t),sm(5.52f,6.18f,t),sm(8.04f,8.48f,t)};
}
float travel(float t){return -2.2f+2.2f*sm(-.38f,3.19f,t)+2.36f*sm(15.08f,17.92f,t);}
float yDrift(float t){return .46f*(1-sm(0,2.97f,t))+.57f*sm(15.44f,18,t);}
float speech(float t,float at,float length){
 return sm(at,at+length*.28f,t)*sm(at+length,at+length*.63f,t);
}
void player(float t,bool rival,const Prop& item){
 float panic=sm(11.51f,11.89f,t);
 float rush=sm(15.08f,15.58f,t);
 float yell=sm(8.5f,9.34f,t)*(1-sm(11.31f,11.66f,t));
 float grab=sm(3.03f,4.11f,t)-sm(4.17f,5.43f,t);
 float grab2=sm(5.55f,6.18f,t)-sm(6.19f,7.39f,t);
 float bend=grab+grab2;
 float walk=1-sm(2.23f,3.02f,t);
 float blink=speech(t,11.5f,.64f);
 float bounce=sin1(11*t);
 float rootX=travel(t),rootY=yDrift(t);
 float yaw=.82f*walk-.24f*grab+.41f*grab2-.37f*panic+1.61f*rush;
 float bob=.022f*sin1(t*3.02f)+.044f*walk*sin1(13.66f*t)+rush*.062f*sin1(19.14f*t);
 float fear=panic*(1-rush);
 if(rival){
  rootX=2.6f+.39f*sm(11.48f,12.04f,t)+.82f*rush;
  rootY=1.6f+.39f*fear+.74f*rush;
  yaw=-.69f-.32f*panic+1.5f*rush;
  bend=.21f*sm(3.2f,4.44f,t)*(1-sm(7,8,t))+.37f*panic+.49f*rush;
  bob=.035f*sin1(t*3)+.26f*speech(t,9.22f,.63f)+.28f*blink;
  walk=0;
 }
 float size=rival?.82f:1;
 // Character coordinates are scaled together, including arm targets.
 // Frames stay in world metres, so the staff grip needs no second pose.
 V ground={rootX,rootY,0};
 shadow(ground,rival?.58f:.751f,rival?.339f:.442f,.71f);
 Frame base(ground,yaw);
 V hip=base.at(0,-.084f*bend,size*(.875f-.399f*bend+bob));
 V chest=hip+base.f*(size*(.39f*bend+.111f*rush-.072f*blink))+V{0,0,size*(.393f-.132f*bend)};
 V neck=chest+base.f*(size*(.041f+.113f*bend))+V{0,0,size*(.207f-.094f*bend)};
 V skull=neck+base.f*(size*(.145f+.09f*bend-.061f*fear))+V{0,0,size*(.305f-.084f*bend+.048f*yell+.033f*blink)};
 V skin=rival?amethyst:jade,scarf=rival?gold:red;
 float cycle=t/.92f+mx(t-15,0)*.575f;
 base.axes();
 for(int j=-1;j<=1;j+=2){
  float step=cycle+(j<0?.5f:0),phase=step-fl(step);
  float stride=sm(.52f,1,phase),duration=t<15?.92f:.602f;
  float start=t+(.235f-phase)*duration;
  float weight=walk+rush;
  float dx=mix(travel(start),travel(start+duration),stride)-rootX;
  float dy=mix(yDrift(start),yDrift(start+duration),stride)-rootY;
  float lift=4*stride*(1-stride)*weight;
  V leg=hip+base.r*(j*.183f*size);
  V ankle=base.at(j*(.247f+.051f*bend)*size,.016f,size*(.107f+lift*.14f));
  ankle=ankle+V{dx,dy,0}*(rival?.22f*rush:weight);
  if(rival)ankle.z+=.17f*(blink+speech(t,9.22f,.63f));
  V knee=joint(leg,ankle,.421f*size,base.f+base.r*(j*.39f));
  beam(leg,knee,.159f*size,.111f*size,indigo);
  beam(knee,ankle,.116f*size,.093f*size,skin);
  gem(knee,V{.131f,.129f,.149f}*size,leather);
  beam(mix(knee,ankle,.54f),ankle,.144f*size,.131f*size,leather);
  beam(mix(knee,ankle,.51f),mix(knee,ankle,.607f),.152f*size,.15f*size,gold);
  gem(ankle+base.f*(.058f*size),V{.15f,.198f,.114f}*size,leather);
  for(int n=-1;n<=1;n++){
   V toe=ankle+base.f*(.192f*size)+base.r*(n*.06f*size);
   beam(toe,toe+base.f*(.101f*size)-base.u*(.041f*size),.041f*size,.005f,bone);
  }
  shadow(ankle,.212f*size,.19f*size,.91f-.3f*lift);
 }
 // Bell-shaped tunic with a layered mantle, crossed belts, buckle and mail.
 beam(hip-base.u*(.144f*size),chest,.358f*size,.335f*size,rival?wood:indigo);
 gem(chest,V{.437f,.271f,.299f}*size,skin);
 beam(hip+base.u*(.153f*size),hip-base.u*(.078f*size),.298f*size,.391f*size,leather);
 for(int i=0;i<9;i++){
  float a=i*TAU/9;
  V out=base.r*sin1(a)+base.f*cos1(a);
  V side=base.r*cos1(a)-base.f*sin1(a);
  V a0=hip+out*(.32f*size)+base.u*(.073f*size);
  V tip=hip+out*(.419f*size)-base.u*((.206f+.035f*sin1(3*i+t))*size);
  surface(a0-side*(.154f*size),a0+side*(.154f*size),tip,i&1?red:bronze);
  gem(mix(a0,tip,.86f),V{.019f,.019f,.026f}*size,gold);
 }
 for(int j=-1;j<=1;j+=2){
  V a=chest+base.r*(j*.281f*size)+base.f*(.208f*size)+base.u*(.139f*size);
  V b=hip-base.r*(j*.213f*size)+base.f*(.248f*size);
  V middle=mix(a,b,.5f)+base.f*(.096f*size);
  beam(a,middle,.062f*size,.061f*size,leather);
  beam(middle,b,.061f*size,.054f*size,leather);
 }
 V buckle=mix(chest,hip,.35f)+base.f*(.352f*size);
 gem(buckle,V{.107f,.043f,.107f}*size,gold);
 gem(buckle+base.f*(.036f*size),V{.064f,.016f,.064f}*size,rival?red:jade);
 beam(chest,neck,.214f*size,.206f*size,skin);
 gem(neck,V{.392f,.317f,.152f}*size,scarf);
 gem(neck-base.u*(.073f*size)+base.f*(.041f*size),V{.364f,.302f,.074f}*size,scarf*.82f);
 for(int j=-1;j<=1;j+=2){
  // Secondary silhouette. The small accomplice raises membranous
  // ear-wings to cheer, then wraps them around its shoulders.
  if(rival){
   V a=chest-base.f*.124f+base.r*(j*.15f);
   V corner=a+base.r*(j*(.421f+.17f*yell-.18f*fear))-base.f*.31f+base.u*(.54f+.16f*bounce*yell);
   V tip=corner+base.r*(j*.389f)-base.u*(.22f+.11f*panic);
   beam(a,corner,.053f,.043f,skin);beam(corner,tip,.043f,0,skin);
   V end=tip;
   for(int i=1;i<=4;i++){
    V q=mix(tip,a,.25f*i)-base.u*(.28f+.03f*sin1(t*6+i));
    surface(corner,end,q,i&1?indigo:leather);beam(corner,q,.019f,.004f,skin);end=q;
   }
  }
  V shoulder=chest+base.r*(j*.367f*size);
  V palm=shoulder+base.r*(j*.211f*size)+base.f*(size*(.109f-j*walk*.268f*sin1(cycle*TAU)))-
   base.u*(size*(.664f-.16f*bend));
  V gripAxis=base.r;
  float clench=0;
  if(!rival){
   if(j<0){
    palm=mix(palm,item.grip,item.take);clench=item.take;
    gripAxis=norm(mix(base.r,item.shaft,item.take));
   }else{
    V release=shoulder+base.r*.368f+base.f*.352f+base.u*(.32f*yell-.29f-.228f*rush);
    release=release+base.f*(.16f*rush*sin1(12*t));
    palm=mix(mix(palm,item.left,item.grab),release,item.release);
    clench=item.grab*(1-item.release);
   }
  }else{
   float cheer=sm(7.83f,9.1f,t)*(1-panic);
   V hand=skull+base.r*(j*(.431f+.108f*cheer))+base.f*.229f+base.u*(.121f*cheer-.105f+.089f*bounce);
   palm=mix(palm,hand,sat(.33f*sm(3,4,t)+cheer+panic));
  }
  V elbow=joint(shoulder,palm,.438f*size,base.r*(j*.87f)-base.u*.38f-base.f*.48f);
  V wrist=mix(elbow,palm,.78f);
  gem(shoulder,V{.181f,.183f,.176f}*size,skin);
  beam(shoulder,elbow,.141f*size,.097f*size,skin);
  gem(elbow,V{.111f,.11f,.111f}*size,skin);
  beam(elbow,wrist,.124f*size,.097f*size,leather);
  beam(mix(elbow,wrist,.66f),mix(elbow,wrist,.87f),.123f*size,.114f*size,gold);
  beam(wrist,palm,.091f*size,.066f*size,skin);
  gem(palm,V{.115f,.101f,.099f}*size,skin);
  V curl=norm(cross(gripAxis,base.f));
  for(int k=-1;k<=1;k++){
   V a=palm+gripAxis*(k*.067f*size)+base.f*(.064f*size);
   V b=a+base.f*(.042f*size)-curl*(.061f*size);
   V tip=b-base.f*((.023f+.054f*clench)*size)-curl*(.038f*size);
   beam(a,b,.039f*size,.033f*size,skin);beam(b,tip,.033f*size,.019f*size,skin*.81f);
  }
  V thumb=palm+base.f*(.061f*size)+curl*(.082f*size);
  beam(palm,thumb,.041f*size,.036f*size,skin);
 }
 float shout=yell*(.926f+.071f*sin1(31*t));
 float vowels=.82f*speech(t,11.82f,.55f)+.77f*speech(t,13.86f,.337f)
  +.56f*speech(t,14.21f,.31f)+.96f*speech(t,14.53f,.565f);
 float jaw=rival?.08f+.41f*yell+.44f*panic:.064f+shout+vowels+.19f*rush;
 // Follow the falling light across the insert. Swing back toward the
 // companion to shout a warning, keeping the eyes fixed upward.
 float look=.64f+.92f*(sm(12.44f,13.09f,t)-sm(13.21f,13.94f,t))-.129f*sm(14.1f,14.83f,t);
 float turn=yaw-.24f*grab+.11f*grab2+.32f*(sm(6.29f,7.37f,t)-sm(8.09f,8.73f,t))-look*fear;
 float tilt=-.43f*bend+.29f*yell+.538f*fear+.143f*rush+.02f*sin1(3.4f*t)+.051f*vowels;
 if(rival){turn=yaw-.27f;tilt=.12f+.246f*yell+.37f*fear;}
 Frame face(skull,turn,tilt);
 if(rival){face.r=face.r*size;face.f=face.f*size;face.u=face.u*size;}
 mask(face,t,jaw,panic,yell,rival);
}
void draw(float t){
 if(t>=18)return;
 Prop item=props(t,travel(t));
 player(t,true,item);
 player(t,false,item);
 Frame upright({});upright.axes();
}
}
