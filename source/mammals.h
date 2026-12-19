// Companion silhouettes use the same ground support, collar, look and
// footfall transforms as the original catalogue rigs.
if(f>=dog&&f<=hedgehog){
 const bool canine=f==dog,feline=f==cat,domestic=feline&&t<=106,stock=f==cow||f==goat||f==alpaca;
 const bool corgi=t==103,fennec=t==135,red=t==111,giant=t==112,coon=t==113,kat=t==136;
 bool hog=f==hedgehog,fluff=f==alpaca,big=giant||f==bear||f==cow,mask=f==panda;
 bool small=domestic||fennec||corgi||red||coon||kat;
 float breath=.012f*sin1(T*2.7f+phase);
 float h=(hog?.243f:corgi?.37f:small||f==pig?.46f:stock?.69f:big?.61f:.563f)*(1-.32f*resting);
 float back=h+.021f*strideWeight*sin1(phase*6.5f)+breath;
 float neck=(hog?.224f:kat?1.02f:fluff?1.24f:stock?.908f:big?.794f:back+.215f)*(1-.12f*resting)-feeding*(hog?.04f:.194f)+breath;
 float nose=kat?.215f:hog?.377f:fluff?.422f:.506f;
 float len=kat?.31f:big?.617f:corgi?.617f:small?.476f:.557f;
 float w=big?.347f:kat?.174f:hog?.314f:feline?.221f:.263f;
 float belly=big?.341f:hog?.271f:kat?.254f:feline?.226f:.263f;
 float head=big?.298f:small?.254f:hog?.178f:.223f;
 V cream=rgb(0xffefd0),espresso=rgb(0x321f21),blush=rgb(0xd78074);
 V leg=red||giant?espresso:coon?m:c;
 V chin=t==106||f==bear?m:hog?m:cream;
 V face=hog?m:c;
 bool near=d<13&&!crowdLOD;
 ball(0,0,back,len,w,belly,c);
 if(kat)ball(.128f,0,.605f,.195f,.17f,.38f,c);
 if(!hog){
  if(giant||f==bear)ball(.316f,0,back+.024f,.31f,w*1.04f,belly*1.05f,leg);
  if(fluff||t==116)for(int i=0;i<5;i++)ball(-.398f+i*.193f,0,back+.104f,.212f,w*1.037f,.207f,c*(.94f+.03f*i));
  if(!giant&&f!=bear&&f!=pig&&t!=117){
   ball(.276f,0,back-.058f,.218f,w*.88f,belly*.86f,chin);
   ball(.082f,0,back-.147f,len*.64f,w*.755f,belly*.492f,chin);
  }
  for(int j=-1;j<=1;j+=2){
   if(t==117)for(int i=0;i<3;i++)ball(-.36f+.31f*i,j*w*(i==1?.76f:.61f),back+.115f*sin1(i*3.8f+j),.188f,.113f,.164f,m);
   if((t==104||t==108)&&!crowdLOD)for(int i=-2;i<=2;i++){
    float u=i*.149f;
    V p=pos(u,j*w*.28f,back+belly*(.92f-.056f*i*i));
    V q=pos(u+.045f,j*w*(.995f-.048f*i*i),back+.007f);
    fin(p-axisX*.041f,p+axisX*.04f,q+axisY*(j*.046f),m);
    tube(p,q,.036f,.019f,m);
   }
   if((t==107||t==109||t==110)&&!crowdLOD)
    for(int i=0;i<12;i++){
     float u=-.345f+(i%6)*.13f,hh=i/6*.135f-.029f+.036f*sin1(i*71);
     ball(u,j*w*.956f*root(mx(.03f,1-sq(u/len)-sq(hh/belly))),back+hh,.032f,.024f,.034f,m);
    }
  }
 }else if(near){
  for(int i=0;i<22;i++){
   float l=-.365f+.141f*(i%5),a=.97f*sin1(i*2.33f),b=root(1-sq(l/len));
   V p=pos(l,a*w*b,back+belly*b*root(1-a*a));
   tube(p-axisZ*.047f,p-axisX*.091f+axisZ*.044f,.069f,.006f,i%3?c*1.31f:m);
  }
 }
 {
  auto look=encounter::gaze(x,y,a,seed);
  encounter::Neck neckPose(.2f,foldBody?0:look.angle);
  V muzzle=pos(nose,0,neck);
  tube(pos(.216f,0,back),muzzle,kat?.128f:big?.261f:.188f,fluff?.125f:head*.67f,c);
  ball(nose,0,neck,head,head*1.035f,head*.956f,face);
  if(fluff)ball(nose-.06f,0,neck+.168f,.21f,.223f,.118f,c*1.085f);
  float l=f==pig?.244f:feline?.158f:mask?.193f:stock?.258f:hog?.188f:.252f;
  V noseColor=f==pig||t==117?blush:domestic?rgb(0xa6524b):ink;
  if(t==101)noseColor=espresso;
  float ex=nose+head*.754f,ey=head*.61f,ez=neck+.03f;
  for(int j=-1;j<=1;j+=2){
   if(mask||t==100||t==106||t==102){
    V patch=red||t==100?milk:espresso;
    ball(ex-.036f,j*ey,ez-.012f,.07f,head*.453f,head*(coon?.297f:.419f),patch);
    if(red||coon)ball(ex-.034f,j*ey,ez+.071f,.067f,.092f,.036f,milk);
   }
   if(j==1&&(t==102||corgi))ball(nose+head*.8f,0,neck+.045f,.053f,.046f,.128f,milk);
   if(feline||canine||red)ball(nose+l*.85f,j*.061f,neck-.058f,.093f,.088f,.071f,chin);
   if(!hog){
    V base=pos(nose-.05f,j*head*.61f,neck+head*.55f);
    float flick=.038f*sin1(T*2+phase+j);
    if(t==101){
     ball(nose-.049f,j*.219f,neck-.007f,.11f,.075f,.198f,c*.781f);
    }else if(mask||f==bear||(feline&&!domestic)){
     V ear=base+axisZ*.075f+axisY*(j*.043f);
     oval(ear,{.094f,.111f,.112f},red?milk:giant||kat?leg:f==bear?c:m,7);
     if(near)oval(ear+axisX*.061f,{.042f,.072f,.072f},red?espresso:face*.59f,6);
    }else{
     float height=fennec?.45f:fluff?.325f:corgi?.267f:stock?.083f:.187f;
     V tip=base+axisY*(j*((stock?.198f:.103f)+flick))+axisZ*height;
     tube(base,tip,fennec?.146f:.105f,.016f,c);
     if(near)fin(base+axisX*.109f-axisY*.064f,base+axisX*.109f+axisY*.064f,tip+axisX*.012f,stock?m:blush);
     if(f==cow||f==goat){
      V tip=base+axisY*(j*(f==goat?.066f:.23f))+axisZ*.139f;
      tube(base,tip,.066f,.045f,milk);
      tube(tip,tip+axisZ*(f==goat?.231f:.126f)-axisX*.09f,.045f,.004f,f==goat?m:milk);
     }
    }
   }
   if(near&&domestic)for(int n=-1;n<=1;n++)
    tube(pos(nose+.205f,j*.101f,neck-.051f),pos(nose+.17f,j*.355f,neck-.039f+.04f*n),.007f,.002f,cream);
  }
  if(!(canine||feline||red))ball(nose+l*.695f,0,neck-.071f,l*.731f,stock?.16f:hog?.098f:.143f,stock?.13f:.096f,f==pig?c:chin);
  float tip=nose+l*(feline?1.37f:canine?1.154f:red?1.26f:1.33f);
  ball(tip,0,neck-.041f,f==pig?.076f:.052f,stock||f==pig?.117f:hog?.042f:.062f,stock||f==pig?.075f:.043f,noseColor);
  if(f==pig||stock)for(int j=-1;j<=1;j+=2)ball(tip+(stock?.043f:.061f),j*.047f,neck-.033f,.016f,.018f,.021f,espresso);
  if(f==goat)tube(pos(nose+.1f,0,neck-.17f),pos(nose+.146f,0,neck-.372f),.083f,0,m);
  if(near&&canine&&t!=135)ball(nose+.236f,0,neck-.126f,.062f,.047f,.061f,blush);
  float offset=mask||t==100||t==106||t==102?.032f:.006f;
  if(t==100||feline)for(int j=-1;j<=1;j+=2)ball(ex+offset-.012f,j*ey,ez,.06f,.06f,.061f,t==100||t==106?rgb(0x62c4ef):rgb(0xf4bd49));
  eyes(ex+offset,ey,ez,hog?.039f:mask||small?.051f:.046f);
  tag(nose-.1f,neck-.116f,head*.85f);
 }
 for(int j=-1;j<=1;j+=2)for(int i=-1;i<=1;i+=2){
  if(kat&&i==1){
   tube(pos(.175f,j*.148f,.69f),pos(.326f,j*.088f,.46f),.066f,.039f,leg);continue;
  }
  auto step=footfall(phase,i,j,strideWeight,sm(.62f,1,strideWeight));
  float u=i*len*.597f,v=j*w*.647f,shift=step.reach*(hog?.29f:.86f);
  V base=pos(u,v,back),foot=pos(u+shift,v,.057f+step.lift);
  foot.z+=supportAt(foot.x,foot.y,z,k*.18f)-z;
  V knee=mix(base,foot,.55f)-axisX*(i*.054f);
  float thick=big?.158f:hog?.084f:stock?.094f:.109f;
  V sock=stock?espresso:canine||domestic?chin:leg;
  tube(base,knee,thick,thick*.71f,leg);tube(knee,foot,thick*.71f,thick*.565f,canine?chin:leg);
  oval(foot+axisX*.031f,{big?.145f:.109f,thick*.756f,.067f},sock,6);
 }
 if(hog||giant||corgi||f==bear){if(!hog)ball(-len,0,back,.104f,.087f,.079f,c);return;}
 V p=pos(-len*.833f,0,back+.069f);
 float wag=canine?.28f*sin1(phase+T*3.83f):.181f*sin1(phase+T*1.64f);
 for(int i=1;i<=7;i++){
  float u=i/7.f,bend=sin1(u*2.6f),r=red||coon||fennec?.112f+.047f*bend:stock||f==pig?.026f:canine?.086f:.053f;
  V q=pos(-len*.833f-(stock?.177f:canine?.418f:.754f)*u,wag*u,back+.069f+(stock?-.45f*u:canine?.39f*bend:feline?.38f*u:kat?-.451f*u:-.204f*bend));
  if(f==pig)q=pos(-len-.046f*u,.072f*sin1(8*u),back+.11f+.072f*cos1(8*u));
  V color=(red||coon||t==104||t==108)&&i%2==0?(red?rgb(0xe99350):m):canine&&i>=6?milk:c;
  tube(p,q,r,i==7?.009f:r,color);p=q;
 }
 return;
}
