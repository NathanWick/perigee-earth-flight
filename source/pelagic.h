namespace anatomy {
// Half length, girth, depth, tail fork, dorsal height, pectoral reach.
// The salmon and dolphin use the same rig in the wild and as companions.
struct FishShape {float l,w,h,fork,dorsal,fin;};
constexpr FishShape silhouettes[]={
 {.95,.255,.285,.47,.34,.66}, // great white
 {.89,.196,.209,.41,.33,.59}, // hammerhead
 {1.05,.32,.26,.46,.26,.64},  // whale shark
 {.91,.181,.19,.39,.28,.54}, // blacktip
 {},{},{},{},
 {.49,.161,.288,.183,.072,.225}, // clown
 {.49,.122,.339,.223,.061,.19},  // tang
 {.44,.119,.38,.183,.055,.16},   // butterfly
 {.5,.191,.312,.244,.228,.54},   // lionfish
 {.43,.359,.37,.142,.079,.37},   // puffer
 {.814,.168,.215,.367,.29,.49},  // sword
 {.834,.136,.127,.212,.11,.283}, // barracuda
 {.604,.2,.244,.247,.064,.329},  // koi
 {.687,.146,.194,.226,.11,.264}, // trout
 {.51,.163,.332,.215,.116,.227}, // piranha
 {.718,.199,.171,.214,.135,.326}, // catfish
 {},{},
 {.97,.29,.311,.498,.49,.484}, // orca
 {1.09,.31,.32,.579,.105,.936}, // humpback
 {.91,.282,.299,.449,0,.435} // beluga
};
// A small raised scale or sucker follows the skin. Only the visible
// cap is needed, even on the densely spotted whale shark and octopus.
void spot(V center,V along,V across,V relief,V pigment){
 V last=center+along;
 for(int j=1;j<=7;j++){
  float a=j*TAU/7;
  V rim=center+along*cos1(a)+across*sin1(a);
  vane(last,rim,center+relief,pigment);last=rim;
 }
}
// fin: how tall the dorsal fin stands. A grown bull orca's is twice a cow's.
void swim(int t,float k,float phase,float distance,V c,V m,float fin=1){
 bool close=!crowdLOD&&distance<16*bonds::detail(),shark=(t>=27&&t<=30)||t==142||t==143,whale=(t>=48&&t<=50)||t==12||t==140;
 bool puff=t==39,lion=t==38,catfish=t==45;
 auto s=t==140?FishShape{1.16,.218,.219,.443,.087,.516}:
        t==142?FishShape{.974,.139,.162,.297,.162,.331}:
        t==143?FishShape{.94,.318,.337,.559,.4,.716}:
        t==12?FishShape{.934,.241,.254,.424,.246,.52}:
        t==24?FishShape{.445,.087,.135,.142,.087,.183}:silhouettes[t-27];
 s.dorsal*=fin;
 float L=s.l,W=s.w,H=s.h;
 // A travelling bend follows a short push and a longer glide. Hold the
 // forebody still so the eyes, gills and a mounted rider share one frame.
 float tempo=t==140?.93f:t==143?1.39f:t==49?1.52f:t==29?1.89f:t==12?2.76f:whale?2.06f:
  shark?(t==30?3.64f:2.85f):t==40||t==41?4.28f:lion?2.93f:puff?6.12f:t==42?3.54f:5.11f;
 float beat=phase*tempo+.32f*sin1(phase*tempo*.56f);
 float breath=sin1(phase*(whale?1.17f:2.12f));
 if(puff){W*=1+.061f*breath;H*=1+.061f*breath;}
 auto spine=[&](float u){
  float bend=sm(.18f,-1.61f,u)*(puff?.108f:t==40||t==41?.162f:whale?.238f:.276f);
  float wave=sin1(beat+2.83f*u)*bend*L;
  return pos(L*u+sq(wave)*.46f/L,whale?0:wave,whale?wave:0);
 };
 auto profile=[&](float u){
  float r=root(mx(0,1-u*u));
  if(t==29||t==28||catfish||t==49||t==140)r=mix(r,1,sm(.09f,.85f,u)*.61f);
  if(puff)return r;
  if(whale||shark||t==42||t==35||t==36||t==37){
   float fullness=t==50||t==48?.42f:t==29?.31f:.16f;
   r=mix(r,1,fullness*sm(.2f,.98f,u));
  }
  return r*(.58f+.42f*sm(-.93f,.19f,u))+.103f*sm(-.59f,-1,u);
 };
 V milkBlue=rgb(0xd4f7ff);
 auto hue=[&](float u,float h){
  if(t==35){
   float a=mn(mn(ab(u-.416f+.125f*h),ab(u+.07f+.094f*h*h)),ab(u+.66f));
   return a<.102f?m:a<.166f?ink:c;
  }
  if(t==36){
   bool stripe=h>.04f&&h<.74f&&(u<-.2f||h>.38f);
   if(sq((u+.267f)/.281f)+sq((h-.352f)/.214f)<1)stripe=false;
   return stripe?ink:h<-.63f?mix(c,milkBlue,.32f):c;
  }
  if(t==37)return ab(u-.56f+h*.19f)<.137f||u<-.685f?ink:c;
  if(lion)return sin1(19*u+1.56f*h)>.25f?m:c;
  if(t==42)return sin1(8.8f*u+2*h)+sin1(4.7f*h-2*u)>.48f?m:c;
  if(t==43&&ab(h)<.22f)return mix(c,m,.84f);
  if(t==40&&h<-.16f)return mix(m,c,.13f);
  if(shark&&h<-.26f+.116f*sin1(5.5f*u))return t==30?milkBlue:m;
  if(t==29&&h>.18f&&sin1(u*33)>.555f)return mix(c,m,.17f);
  if(t==30&&h>.51f)return mix(c,ink,.22f);
  if(t==140){
   // Marbled blue back, white pleats and a pale lower jaw.
   if(h<-.47f&&u>.067f)return mix(c,m,.7f+.2f*sin1(h*48+2*u));
   return mix(c,m,.095f+.087f*sin1(27*u+5*h)*cos1(15*h-9*u));
  }
  if(t==50)return mix(c,m,.48f*sm(.3f,-.91f,h));
  if(t==12&&h>.28f)return mix(c,ink,.18f);
  if(t==49&&h>.65f)return mix(c,m,.18f);
  if(t==41&&h>-.15f&&sin1(u*33+2*h)>.5f)return c*.57f;
  if(t==48)return h<-.47f+.41f*sm(-.29f,-.59f,u)*sm(-.84f,-.5f,u)?m:c;
  if(t==24&&u>.54f)return mix(rgb(0x47684d),m,.41f);
  if(h<-.33f)return t==44||t==49||t==12?m:mix(c,ivory,.82f);
  return mix(c,c*.7f,sm(.22f,.86f,h)*.7f);
 };
 Skin body(close);
 int steps=close? (t>=35&&t<=43?28:17):crowdLOD>1?7:12;
 for(int i=0;i<=steps;i++){
  float u=-1+2.f*i/steps,r=profile(u);
  body.section(spine(u),r*W,r*H,[&](float z,bool){return hue(u-1.f/steps,z);});
 }
 V nose=spine(1),tail=spine(-1),tip=spine(-1.18f);
 if(profile(1)>.01f)oval(nose-axisX*(.038f*L),{L*.07f,W*profile(1)*1.11f,H*profile(1)*1.08f},c,7);
 V fins=t==36?m:t==44?rgb(0xd4351f):t==42?ivory:t==24?rgb(0x763b37):c;
 // Flexible fork. Cetaceans drive the flukes vertically, fish sweep sideways.
 V base=spine(-.81f),end=spine(puff?-1.36f:-1.26f);
 for(int j=-1;j<=1;j+=2){
  V ray=(whale?axisY:axisZ)*(j*s.fork*(shark&&j<0?.61f:1));
  V extremity=end+ray-axisX*((shark&&j>0?.19f:.07f)*L);
  V notch=mix(tip,extremity,.64f)+axisX*(L*.054f);
  vane(base,tail+ray*.42f,extremity,fins);
  vane(base,extremity,notch,fins*.92f);vane(base,notch,t==35||puff?end:tip,fins*.85f);
  if(t==30||t==35)vane(mix(base,extremity,.75f),extremity,notch,ink);
  float side=j*W;
  V shoulder=pos(L*.35f,.84f*side,-H*.37f);
  float paddle=sin1(beat*(puff?1.64f:whale?.69f:.93f)+j*.23f);
  float reach=whale||shark?s.fin:mx(s.fin,1.51f*W);
  V finTip=pos(-L*(t==49?.57f:.22f)+L*.08f*paddle,reach*j,
    H*(-.74f+(shark?.173f:whale?.414f:.38f)*paddle));
  V elbow=mix(finTip,shoulder,.45f)+axisX*(.15f*L);
  V edge=t==30||t==35?ink:t==49?m:mix(fins,ivory,.18f);
  V trailing=mix(finTip,spine(-.15f),.42f)-axisX*(.094f*L);
  V inner=mix(elbow,finTip,.65f);
  vane(shoulder,elbow,inner,fins);vane(inner,finTip,trailing,edge);
  vane(shoulder,inner,trailing,t==49?m:fins*.92f);
  vane(shoulder,trailing,spine(-.15f),fins*.81f);
  if(close&&!shark&&!whale){
   for(int i=1;i<=3;i++)vane(shoulder,mix(elbow,trailing,i*.2f),mix(elbow,trailing,i*.2f+.04f),edge);
  }
  if(close&&t==49)for(int i=1;i<=5;i++)oval(mix(elbow,finTip,i*.155f),{.031f,.026f,.019f},m,5);
  if(lion)for(int i=0;i<7;i++){
   V spur=pos(.24f-.125f*i,j*(.55f-.016f*sq(i-3)),.08f-.065f*i+.047f*sin1(beat-.32f*i));
   feather(shoulder,spur,axisX*.093f,i%2?m:c);
  }
  if(shark&&close)for(int i=0;i<5;i++){
   float u=.31f+.045f*i;
   V g=pos(L*u,side*profile(u),0);
   rod(g+axisZ*(.25f*H),g-axisZ*(.384f*H)+axisX*.024f,k*.009f,k*.004f,ink,4);
  }
  if(close&&(t==29||t==43||puff||t==37)){
   int spots=t==29?32:t==37?1:14;
   for(int i=0;i<spots;i++){
    float u=t==37?-.435f:-.72f+1.32f*(i%8)/8.f,v=t==37?.4f:.11f+.188f*(i/8)+.095f*sin1(i*2.1f);
    float r=profile(u),size=t==37?.078f:t==43?.014f:.023f;
    V p=spine(u)+axisY*(side*r*root(1-v*v)*.966f)+axisZ*(H*r*v);
    if(t==37)oval(p,{size,.014f,size},ink,5);
    else{
     V out=axisY*(j*root(1-v*v))+axisZ*v;
     V across=axisZ*root(1-v*v)-axisY*(j*v);
     spot(p+out*.004f,axisX*size,across*size,out*.012f,puff?m:t==29?ivory:ink);
    }
   }
  }
  if(t==28)oval(pos(.795f,j*.251f,.042f),{.165f,.318f,.094f},c,8);
  if(catfish)for(int i=0;i<3;i++){
   V p=pos(.678f,.094f*j,-.048f),q=p+axisX*(.115f-.07f*i)+axisY*(j*.217f)-axisZ*(.036f*i);
   rod(p,q,.01f*k,.008f*k,m);rod(q,q-axisX*.15f+axisY*(j*.14f)-axisZ*(.066f+.025f*sin1(beat)),.008f*k,0,m);
  }
  if(t==48)oval(pos(.531f,.228f*j,.102f),{.163f,.04f,.071f},m,8);
  if(t==49&&close)for(int i=0;i<4;i++){
   float v=i*.14f;
   rod(pos(.15f,j*W*v,-H*root(1-v*v)),pos(.936f,j*W*v*.77f,-.206f*root(1-v*v)),.009f*k,.005f*k,c,4);
  }
  float u=t==48?.729f:t==12?.59f:t==29?.78f:t==50?.632f:puff?.562f:.648f;
  float size=whale?(t==12||t==50?.055f:.046f):t==28?.043f:shark?.047f:
    puff||t==35||t==36||t==37?.068f:t==41||t==24?.041f:.055f;
  V pupil=t==28?pos(.854f,.535f*j,.056f):pos(u*L,
    side*profile(u)*.974f-j*size*.32f,(whale?-.076f:.19f)*H);
  V iris=whale||shark?rgb(0x9cdbe9):t==44?rgb(0xff803d):t==36||puff?rgb(0x924823):rgb(0xffca72);
  eye(pupil,j,size,iris,close,whale?lid(.23f+t*.123f):1,.793f,.596f);
  // A curved lip follows the rounded cheek, rather than a straight line
  // joining two points inside the mesh. The two halves meet at the chin.
  if(close&&t!=28){
   auto lip=[&](float v){
    float a=mix(whale?.74f:shark?.724f:.805f,1,v);
    float corner=whale?-.203f:-.043f,drop=.198f*sm(0,.83f,v);
    float sideArc=profile(a)*(.962f-.088f*v)*sm(1.12f,.89f,v);
    return pos(L*a,side*sideArc,H*(corner-drop+.016f*breath));
   };
   V corner=lip(0);
   for(int i=1;i<=4;i++){
    V p=lip(i*.25f);
    rod(corner,p,k*.011f,k*.009f,ink,4);corner=p;
   }
   if(t==42||catfish){
    V end=corner-axisX*.077f+axisY*(.106f*j)-axisZ*(.075f+.017f*paddle);
    rod(corner,end,.011f*k,.002f*k,fins,4);
   }
   if(t==143||t==142)for(int i=0;i<10;i++){
    V tooth=lip(.08f+.084f*i);
    rod(tooth,tooth-axisZ*(t==143?.057f:.031f),k*(t==143?.018f:.007f),0,ivory,4);
   }
   if(t==44||t==41)for(int i=0;i<3;i++){
    V tooth=lip(.12f+.19f*i);
    rod(tooth,tooth-axisZ*(t==44?.024f:.014f),.011f*k,0,ivory,4);
   }
  }
 }
 if(t==142)oval(pos(.94f,0,.041f),{.331f,.077f,.025f},c,8);
 if(t==140){
  for(int j=-1;j<=1;j+=2)oval(pos(.622f,.025f*j,.212f),{.035f,.013f,.009f},ink,6);
 }
 if(s.dorsal>0){
  // Leave the saddle in front of the fin during a ride.
  float u=bonds::ridden()?-.49f:t==49||t==140?-.45f:.025f;
  V root=spine(u)+axisZ*(H*.74f),peak=root+axisZ*(s.dorsal+.26f*H)-axisX*(.14f*L);
  V fore=root+axisX*(.27f*L),aft=root-axisX*(.34f*L);
  V shoulder=mix(fore,peak,.76f)+axisX*(.094f*L);
  V dip=mix(aft,peak,.54f)+axisX*(.037f*L);
  V dorsal=t==36||t==35?ink:t==44?fins:c;
  surface(fore,aft,dip,dorsal);surface(fore,dip,shoulder,dorsal);
  surface(shoulder,dip,peak,mix(dorsal,ivory,.09f));
  if(shark||t==43||t==24||t==41){
   V fat=spine(-.62f)+axisZ*(profile(-.62f)*H*.83f);
   surface(fat+axisX*(.106f*L),fat-axisX*(.12f*L),fat+axisZ*(.44f*H)-axisX*(.068f*L),fins);
  }
  if(t==30)surface(mix(fore,peak,.67f),mix(aft,peak,.67f),peak+axisY*.005f,ink);
 }
 if(puff&&close)for(int i=0;i<54;i++){
  float u=sin1(i*1.83f)*.82f,q=profile(u);
  V v={L*u,W*q*cos1(i*2.4f),H*q*sin1(i*2.4f)};
  if(u>.37f&&ab(v.z)<.53f*H)continue;
  rod(spine(u)+axisY*(v.y*.91f)+axisZ*(v.z*.91f),spine(u)+axisX*(v.x*.14f)+axisY*(v.y*1.16f)+axisZ*(v.z*1.16f),k*.026f,0,ivory,4);
 }
 if(lion)for(int i=0;i<11;i++){
  float u=.56f-i*.127f;
  rod(pos(u*L,0,H*.46f),spine(u)-axisX*.09f+axisZ*(H*profile(u)+.224f+.025f*sin1(beat-u*2)),k*.032f,0,i%2?ivory:c,4);
 }
 if(t==12||t==50)oval(pos(L*.64f,0,.087f),{.307f,.218f,t==50?.237f:.195f},c,8);
 if(t==12||t==41)oval(nose-axisZ*.073f,{.246f,.105f,.059f},t==41?c:m,7);
 if(t==40)rod(nose-axisX*.063f,nose+axisX*.704f+axisZ*.049f,.062f*k,.003f*k,c,7);
 bonds::band(spine(.14f),spine(.41f),mx(H,W)*k*1.03f,k,.54f);
}
}
