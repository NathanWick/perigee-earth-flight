// Distances are metres. Local east, side and up axes follow each animal.
namespace migration {
constexpr U coats[]={0x938884,0xf6b853,0xede8db,0xc78238,0xff8591,0x587144,0xc98b44,0xb79571,0x222336,0xe91f14,0xff9921,0xfc7555,0x302a34};
float clock;
void creature(int t,float x,float y,float a,float scale,float phase,float speed,U signature){
 float d=root(sq(x-X)+sq(y-Y)),z=bonds::ground(x,y);
 if(d>wildlifeView::rigRange(315)||!visible({x,y,z+1.5f+(avian::pose.open>0?modelTail.z:0)},6)||(!bonds::active&&!avian::flying(t)&&z>terrainZ(x,y)+1))return;
 float k=scale*wildlifeView::rigSize(315,195,d)*sm(300,160,h);if(k<.01f)return;
 const auto self=sexes::seen(signature,t,scale);
 bonds::Capture record(signature,t,x,y,k,a);if(record.skip)return;
 if(!bonds::active&&d<55&&visible({x,y,z+.9f*k},.3f))seen|=1<<t;
 LocalRig tile;space({x,y,z},a,k,d);
 if(avian::flying(t))return avian::soars(t,x,y,d,k,signature,phase);
 if(beasts::draw({t,x,y,z,a,k,phase,d,signature,self}))return;
 float brace=catchStep(encounter::identity(signature),x,y,z,k,d);
 if(t==17&&avian::stands({t,self.male(),false,d<14&&!crowdLOD,d<20*bonds::detail()&&!crowdLOD,k,d,phase,resting,0,signature}))return;
 V fur=rgb(coats[t-13]),dark=fur*.6f,black=rgb(0x271f20),bone=rgb(0xffedc1);
 bool elephant=t==13,tall=t==14,zebra=t==15,lion=t==16,bird=t==17,croc=t==18,camel=t==19,goat=t==20,tapir=t==25;
 bool close=d<20*bonds::detail()&&!crowdLOD;
 float back=bird?.98f:croc?.14f:tall?1.34f:elephant?.93f:lion||tapir?.59f:goat?.67f:.94f;
 float bulk=elephant?.61f:tall?.31f:bird?.153f:croc?.135f:tapir?.341f:zebra||camel?.317f:.27f;
 float span=bird?.27f:goat?.46f:elephant?.85f:.68f;
 float width=elephant?.52f:bird?.13f:tapir?.294f:croc?.195f:.227f;
 float thick=elephant?.128f:bird?.016f:.057f;
 float lift=tall?1.42f:camel?.54f:zebra?.36f:bird?.57f:goat?.32f:elephant?.17f:croc?0:.11f;
 float graze=encounter::feedingPrey?feeding*.93f:(bird||zebra||camel||goat)?feeding*.84f:0;
 anatomy::Expression expression(signature,t);
 float cycle=sm(.62f,1,speed);
 back*=1-.35f*resting;back+=.017f*speed*sin1(phase*6.5f)+.012f*expression.breath;
 V body=pos(0,0,back);
 bool near=d<49*bonds::detail(),mid=d<110*bonds::detail();
 int n=near?7:4;
 contact(x,y,span*k,width*k*1.3f,d,z,rgb(0x594424),true);
 if(close){
  anatomy::Skin torso(true);
  int rings=zebra?32:18;
  for(int i=0;i<=rings;i++){
   float u=i*2.f/rings-1,r=root(mx(0,1-sq(u*u)));
   torso.section(body+axisX*(span*u),width*r,bulk*r,[&](float z,bool){
    if(tapir&&u>-.76f&&u<.17f)return bone;
    if(zebra&&sin1(29*u+1.55f*z)>-.17f)return black;
    if(tall&&sin1(17*u+z)+cos1(7*z+u*4)>.34f)return rgb(0xa35121);
    if(croc&&z>.35f&&i%2)return dark;
    return z<-.64f?mix(fur,bone,.41f):fur;
   });
  }
 }else oval(body,{span,width,bulk},fur,n);
 for(int j=-1;j<=1;j+=2)for(int i=-1;i<=1;i+=2){
  if(bird&&i<0)continue;
  float hip=bird?0:i*span*.62f,side=width*j*.63f;
  auto step=footfall(phase,i,j,speed,cycle);
  V foot=pos(hip+step.reach+i*.085f*brace,side+j*.067f*brace,.04f);
  foot.z=legSupport(foot.x,foot.y,z,k*.215f)+(.026f+step.lift)*k;
  V joint=pos(hip+.055f*i+step.reach*.43f,side,back*.48f+.38f*step.lift);
  if(croc){
   joint=pos(hip-i*.143f,j*.267f,.154f);
   foot=foot+axisY*(.224f*j)-axisX*(.51f*step.reach);
  }
  if(close&&!bird){
   oval(pos(hip,side,back-.048f),{.163f,thick*1.51f,bulk*.967f},elephant?fur:mix(fur,dark,.19f),6);
   if(elephant||lion)for(int n=-1;n<=1;n++)
    oval(foot+axisX*(thick*1.04f)+axisY*(n*.53f*thick),{thick*.41f,thick*.36f,thick*.316f},elephant?bone:dark,5);
   if(zebra)for(int r=0;r<4;r++)oval(mix(joint,pos(hip,side,back),.173f*r),{.093f,.093f,.036f},black,5);
  }
  V leg=bird?rgb(0xd85355):zebra?black:dark;
  if(near){
   rod(pos(hip,side,back),joint,k*thick*1.48f,k*thick,bird?leg:fur,5);
   rod(joint,foot,k*thick,k*thick*.75f,leg,4);
   oval(foot,{thick*1.2f,thick,thick*.72f},black,4);
  }else rod(pos(hip,side,back),foot,k*thick*1.4f,k*thick*.82f,leg,3);
 }
 float radius=elephant?.416f:bird?.096f:lion?.244f:croc?.166f:.181f;
 if(croc){
  V p=pos(-.463f,0,back);
  for(int i=1;i<=12;i++){
   float u=i/12.f;
   V q=pos(-.463f-u*1.28f,.161f*u*sin1(phase*2-4*u),back*(1-.81f*u));
   rod(p,q,k*.139f*(1.12f-u),k*.139f*(1.04f-u),fur);
   if(close)rod(p,p+axisZ*(.221f*(1.13f-u))-axisX*.091f,k*.058f,0,dark);
   p=q;
  }
 }else if(lion||zebra||elephant||tall||camel){
  float wag=T*1.87f+expression.seed*TAU;
  V tail=pos(-span-.28f,.143f*sin1(wag),back-.32f);
  rod(pos(-span*.7f,0,back),tail,(croc?.18f:.036f)*k,k*.023f,dark,4);
  V tuft=tail-axisX*.082f-axisZ*.229f+axisY*(.098f*sin1(wag-.95f));
  rod(tail,tuft,k*(zebra?.069f:.034f),.022f*k,black,4);
  if(lion||tall)oval(tuft,{.056f,.047f,.086f},black,6);
 }
 {
  auto look=encounter::gaze(x,y,a,signature);
  encounter::Neck neckPose(span*.62f,look.angle*(croc||elephant?.52f:1));
  graze*=1-.76f*look.weight;
  V head=pos(span+.17f+lift*.24f+graze*.37f,headTurn*(1-.91f*look.weight),mix(back+lift,.16f,graze)+.019f*expression.breath-.011f*speed*sin1(phase*6.5f-.56f));
  V base=pos(span*.62f,0,back+.02f);
  if(bird){
   V p=base;
   for(int i=1;i<=9;i++){
    float u=i/9.f;
    V q=mix(base,head,u)+axisX*(.096f*sin1(TAU*u)-.084f*sin1(PI*u));
    float start=k*(.052f-u*.02f),end=k*(.049f-u*.019f);
    rod(p,q,start,end,fur,6);
    if(i==6)bonds::neckBand(p,q,start,end,k,.5f);
    p=q;
   }
  }else{
   rod(base,head,k*bulk*.83f,k*radius*.74f,fur,7);
   if(close&&(tall||zebra||camel))for(int i=0;i<=13;i++){
    float u=i/14.f;
    V p=mix(base,head,u)-axisX*mix(bulk*.63f,radius*.58f,u);
    rod(p,p-axisX*(zebra?.166f:.125f)+axisZ*.046f,k*(tall?.069f:.046f),0,camel?dark:black,5);
   }
  }
  if(!bird)bonds::neckBand(base,head,k*bulk*.83f,k*radius*.74f,k,.65f);
  const bool maned=lion&&self.male()&&self.grown>.55f;
  if(maned){
   const float full=mix(.55f,1,sm(.55f,1,self.grown));
   oval(head-axisX*.08f,V{.26f,.29f,.328f}*full,rgb(0x74391d),n);
   if(close)for(int i=0;i<17;i++){
    V v=axisY*cos1(i*TAU/17)+axisZ*sin1(i*TAU/17);
    rod(head+v*.193f,head+v*((.352f+.044f*sin1(i*4))*full)-axisX*.164f,k*.112f*full,0,i%2?rgb(0x9d5423):rgb(0x64311e),6);
   }
  }
  oval(head,{radius*.98f,radius*.915f,radius},fur,n);
  V mouth=head+axisX*(croc?.56f:bird?.143f:elephant?.27f:.235f)-axisZ*(elephant?.31f:.071f);
  if(elephant){
   V p=head;
   for(int i=1;i<=12;i++){
    float u=i/12.f;
    V q=head+axisX*(.392f*sin1(u*2.24f)+.186f*sq(u*u))-axisZ*((.884f+.042f*sin1(T))*sin1(u*1.68f))+axisY*(.194f*u*sin1(T*1.21f+expression.seed*TAU-1.76f*u));
    rod(p,q,k*(.202f-.146f*u),k*(.186f-.137f*u),i%2?fur:fur*.91f,7);p=q;
   }
  }else if(croc){
   V p=mix(head,mouth,.51f);
   oval(p,{.331f,.114f,.068f},fur,n);oval(p-axisZ*.066f,{.334f,.106f,.032f},bone,n);
  }else if(tapir){
   rod(head,mouth,.107f*k,.066f*k,fur);
   rod(mouth,mouth-axisZ*.165f+axisX*(.043f+.047f*expression.breath),.066f*k,.041f*k,black);
  }else if(bird){
   rod(head,mouth,.063f*k,.039f*k,bone);
   rod(mouth,mouth-axisZ*.093f+axisX*.021f,.043f*k,.006f*k,black);
  }else{
   rod(head,mouth,k*radius*.78f,k*radius*.45f,zebra?black:dark,6);
   oval(mouth,{.095f,.089f,.076f},lion?bone:camel?rgb(0xdfb576):dark,7);
   oval(mouth+axisX*.072f,{.034f,.057f,.029f},black,6);
  }
  for(int j=-1;j<=1;j+=2){
   if(elephant){
    V ear=head+axisY*(.436f*j)-axisX*(.143f+.073f*sin1(T*2+phase));
    oval(ear,{.122f,.315f,.439f},dark,n);
    if(close)oval(ear+axisX*.057f,{.078f,.243f,.34f},rgb(0xaf8880),7);
    if(self.horn>0)sexes::curved(head+axisY*(.16f*j)-axisZ*.18f,axisX*.72f-axisZ*.62f+axisY*(j*.12f),axisX*.45f+axisZ*.85f,self.horn/scale*.62f,1.5f,k*(self.male()?.068f:.044f),bone,bone,close?8:4);
   }else if(!bird&&!croc){
    float flick=.051f*expression.twitch(j);
    if(lion||tapir){
     V ear=head+axisY*((lion?.189f:.152f)*j)+axisZ*(.181f-flick);
     oval(ear,{.08f,.084f,.089f},tapir?bone:fur,6);
     if(close)oval(ear+axisX*.051f,{.047f,.053f,.061f},dark,6);
    }else{
     V tip=head+axisY*((.201f+flick)*j)+axisZ*((camel?.189f:.24f)-flick);
     rod(head+axisY*(.07f*j),tip,.078f*k,.014f*k,fur,6);
     if(close)rod(head+axisX*.072f+axisY*(.105f*j)+axisZ*.073f,tip+axisX*.014f,.043f*k,.006f*k,zebra?black:rgb(0xb76146),5);
    }
   }
   if(tall&&self.horn>0){
    // A cow giraffe's are thin and tufted, a bull's thick and worn bare.
    V base=head+axisY*(j*.06f)+axisZ*.12f,top=base+(axisZ*.95f+axisY*(j*.10f)-axisX*.15f)*(self.horn/scale+.05f);
    const float r=self.male()?.040f:.024f;
    rod(base,top,r*k,r*.85f*k,fur*.8f,6);
    oval(top,V{1,1,.8f}*(r*1.25f),self.male()?fur*.7f:black,6);
   }
   if(goat){
    if(self.horn>0)sexes::curved(head+axisY*(j*.062f)+axisZ*.12f,axisZ*.96f-axisX*.12f+axisY*(j*.12f),axisX*-1.f+axisY*(j*.18f),self.horn/scale*.85f,1.75f,k*(self.male()?.034f+.036f*self.grown:.028f),dark*.8f,black,close?self.male()?13:7:4,.16f);
    if(self.male()&&self.grown>.5f){
     rod(mouth,mouth-axisZ*.152f,.044f*k,0,dark,5);
    }
   }
   if(!mid)continue;
   V eye=head+axisY*(radius*.845f*j)+axisX*(radius*.42f)+axisZ*.028f;
   if(croc)eye=eye+axisZ*.079f-axisY*(.049f*j);
   if(close&&(zebra||camel||tall||goat||lion||tapir||bird)){
    V patch=eye-axisX*(radius*.055f)-axisY*(radius*.009f*j);
    oval(patch,V{.342f,.145f,.291f}*radius,bird?bone:zebra?black:mix(fur,bone,.53f),6);
   }
   anatomy::eye(eye,j,bird?.024f:elephant?.064f:lion?.05f:.041f,goat||lion||croc?rgb(0xe9a436):rgb(0x64402a),close,expression.blink,.744f,.621f);
   if(close&&lion)for(int i=-1;i<=1;i++){
    V p=mouth+axisY*(j*.073f);
    rod(p,p+axisY*(j*.186f)+axisZ*(.043f*i),.006f*k,0,bone,4);
   }
   if(!bird&&d<15*bonds::detail()&&!crowdLOD){
    if(zebra||tall||camel||goat)oval(mouth+axisY*(j*.043f)+axisZ*.034f+axisX*.073f,{.019f,.015f,.014f},black,5);
    if(croc)oval(mouth+axisY*(j*.036f)+axisZ*.038f,{.023f,.017f,.016f},black,5);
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
 if(close&&!bird&&!croc)sexes::marks(self,t,-span*(lion?.95f:.62f),back-bulk*(lion?.36f:.90f),span,k,fur);
 if(camel)oval(pos(-.12f,0,back+.18f),{.34f,.218f,.35f},fur,n);
 for(int j=-1;j<=1;j+=2){
  if(!close&&tapir)oval(body+axisY*(j*.15f),{.257f,.095f,.266f},bone,5);
  if(!mid)continue;
  if(!close&&(tall||zebra)){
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
  if(bird){
   oval(pos(-.08f,.1f*j,back),{.207f,.054f,.089f},rgb(0xe34358),6);
   if(close)for(int i=0;i<5;i++)anatomy::feather(pos(.073f,.139f*j,back+.058f-.02f*i),
    pos(-.349f,.105f*j,back+.015f*i),axisZ*.035f,i%2?rgb(0xd93949):fur);
  }
 }
}
}
namespace migration {
void wings(float x,float y,float z,float a,float k,float flap,int type,U signature,float phase=0){
 V p={x,y,z};
 float d=root(sq(x-X)+sq(y-Y)+sq(z-Z));
 if(!visible(p,2)||d>520)return;
 bool butterfly=type==23||type==11,parrot=type==22;
 k*=sm(520,310,d)*sm(290,135,mn(h,ab(z-Z)));
 if(k<.002f)return;
 bonds::Capture record(signature,type,x,y,k,a);if(record.skip)return;
 if(!bonds::active&&d<(butterfly?21:130))seen|=1<<type;
 LocalRig tile;space(p,a,k,d);p=origin;
 if(beasts::draw({type,x,y,z,a,k,phase,d,signature,sexes::seen(signature,type,k)}))return;
 bonds::band(p,pos(.44f,0,0),.14f*k,k,.54f);
 V c=rgb(type==10?0x432d23:type==11?0xff9632:coats[type-13]);
if(const int look=avian::lookOf(type);look>=0){
 origin=origin-axisZ*.21f;
 avian::tilt(foldBody?0:1-resting);
 avian::draw(look,type,d,k,signature,foldBody?0:1-resting,avian::beatAt(look,phase));
 return;
}
#include "flight-plumage.h"
}
void currents(Habitat b){
 // Moving flecks and slender ribbons of foam follow the centreline downhill.
 float x0=X-b.x,y0=Y-b.y;
 int cy=fl(b.y/4);
 float flow=clock*1.24f;
 for(int row=cy-55;row<=cy+55;row++)for(int i=0;i<30;i++){
  U id=seed(i,row+int(fl(flow/4)));
  float y=row*4+rand1(id)*4-(flow-fl(flow/4)*4);
  float x=reserveAxis(b.kind,y)+(rand1(id+7)-.5f)*48;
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
