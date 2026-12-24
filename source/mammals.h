// Companion silhouettes use the same ground support, collar, look and
// footfall transforms as the original catalogue rigs.
if(f>=dog&&f<=hedgehog){
 const bool canine=f==dog,feline=f==cat,domestic=feline&&t<=106,stock=f==cow||f==goat||f==alpaca;
 const bool corgi=t==103,fennec=t==135,red=t==111,giant=t==112,coon=t==113,kat=t==136;
 bool hog=f==hedgehog,fluff=f==alpaca,big=giant||f==bear||f==cow,mask=f==panda;
 bool small=domestic||fennec||corgi||red||coon||kat;
 // Shoulder height, half length, width, chest depth, skull, muzzle,
 // tail length and upper leg radius. Indices match the persistent roster.
 struct Build {float h,l,w,b,r,nose,tail,leg;};
 constexpr Build forms[]={
  {.61,.548,.242,.258,.215,.534,.562,.096}, // husky
  {.592,.612,.251,.267,.216,.576,.683,.115}, // retriever
  {.593,.57,.221,.228,.205,.561,.662,.09}, // collie
  {.338,.619,.253,.236,.242,.602,0,.106}, // corgi
  {.442,.48,.2,.197,.213,.452,.701,.082}, // tabby
  {.467,.486,.187,.204,.221,.471,.747,.078}, // tuxedo
  {.519,.516,.162,.176,.186,.499,.859,.071}, // Siamese
  {.535,.612,.246,.239,.226,.603,1.031,.122}, // snow leopard
  {.631,.701,.266,.277,.249,.675,.899,.13}, // tiger
  {.564,.608,.281,.286,.254,.608,.669,.135}, // jaguar
  {.726,.674,.178,.226,.174,.674,1.006,.076}, // cheetah
  {.402,.486,.251,.227,.232,.464,.822,.106}, // red panda
  {.553,.572,.381,.376,.304,.472,0,.168}, // giant panda
  {.424,.536,.217,.196,.201,.509,.566,.092}, // raccoon
  {.648,.709,.31,.336,.223,.733,0,.144}, // polar
  {.603,.605,.352,.367,.258,.576,0,.161}, // black
  {.673,.643,.339,.327,.274,.644,.312,.141}, // Highland
  {.799,.718,.313,.356,.238,.737,.477,.114}, // Holstein
  {.661,.531,.246,.263,.202,.526,.196,.103}, // goat
  {.698,.473,.292,.319,.211,.412,.198,.114}, // alpaca
  {.792,.563,.232,.281,.181,.478,.251,.087}, // llama
  {.428,.618,.309,.316,.231,.564,.123,.098}, // pig
  {.242,.431,.312,.257,.164,.362,0,.081}, // hedgehog
  {.51,.49,.189,.19,.194,.489,.621,.078}, // fennec
  {.469,.292,.173,.244,.164,.224,.586,.079} // meerkat
 };
 auto build=forms[t>=135?t-112:t-100];
 anatomy::Expression expression(seed,t);
 float breath=.011f*expression.breath;
 float beat=phase*6.5f;
 float settle=sin1(beat-.62f)*strideWeight;
 float h=build.h*(1-.32f*resting),len=build.l,w=build.w,belly=build.b,head=build.r*(domestic||hog||kat?1.115f:small?1.083f:stock?1.031f:1.054f);
 float back=h+.021f*strideWeight*sin1(phase*6.5f)+breath;
 float neck=back+(hog?-.015f:kat?.555f:fluff?t==120?.667f:.508f:stock?.201f:t==114?.114f:f==pig?.064f:.196f);
 // Counter the shoulder rise to stabilize the gaze during each step.
 neck-=.014f*settle;
 neck-=feeding*(encounter::feedingPrey?neck-.21f:hog?.04f:.194f);
 float nose=build.nose;
 V cream=rgb(0xffefd0),espresso=rgb(0x321f21),blush=rgb(0xd78074);
 V leg=red||giant?espresso:coon?m:c;
 V chin=t==106||f==bear?m:hog?m:cream;
 V face=hog?m:c;
 bool near=lod<13&&!crowdLOD,muscle=near&&lod<(params[144]==2?5:9);
 if(near&&!hog){
  anatomy::Skin body(true);
  int steps=t==108||t==104?26:16;
  for(int i=0;i<=steps;i++){
   float u=i*2.f/steps-1,b=root(mx(0,1-sq(u*u)));
   float tuck=(t==110?.37f:feline||canine?.176f:.033f)*sm(-.94f,-.52f,u)*sm(.29f,-.47f,u);
   // The spine flexes with the stride and the ribs breathe at rest. Both fade
   // toward the neck, where the collar and gaze need a steady base.
   float ripple=strideWeight*(1-.55f*ab(u)),cycle=phase*3.25f;
   float swayY=(feline?.031f:hog?.010f:.021f)*ripple*sin1(cycle-1.7f*u),swayZ=.013f*ripple*sin1(2*cycle+1.4f*u);
   body.section(pos(len*u,swayY,back+swayZ+tuck*belly),w*b*(1-tuck)*(1+.014f*expression.breath*(1-strideWeight)),belly*b*(1-tuck),[&](float z,bool){
    if(t==108||t==104){
     if(z<-.54f)return cream;
     return sin1(u*22+1.79f*z+sin1(u*9))>z*-.47f+.26f?m:c;
    }
    if(t==117)return sin1(6*u+z*2)+sin1(z*5-3*u)>.24f?m:c;
    if(giant&&u>.224f)return leg;
    if(red&&z<-.14f)return espresso;
    if(t==100&&z<.26f-.42f*u)return milk;
    if(t==102&&u>.361f)return milk;
    if(t==105&&(z<-.71f||u>.53f&&z<.1f))return milk;
    if(kat||coon)return sin1(17*u)>0&&z>.4f?c*.6f:c;
    if(t==115||f==pig||giant||t==116)return c;
    return z<-.63f?mix(c,cream,.8f):c;
   });
  }
 }else ball(0,0,back,len,w,belly,c);
 if(kat){
  ball(.128f,0,back+.136f,.195f,.17f,.38f,c);
  if(near)ball(.215f,0,back+.127f,.121f,.136f,.317f,cream);
 }
 if(!hog){
  if(giant||f==bear)ball(.316f,0,back+.024f,.31f,w*1.04f,belly*1.05f,leg);
  if(fluff||t==116)for(int i=0;i<5;i++)ball(-.398f+i*.193f,0,back+.104f,.212f,w*1.037f,.207f,c*(.94f+.03f*i));
  if(!giant&&f!=bear&&f!=pig&&t!=117){
   ball(.276f,0,back-.058f,.218f,w*.88f,belly*.86f,chin);
   ball(.082f,0,back-.147f,len*.64f,w*.755f,belly*.492f,chin);
  }
  for(int j=-1;j<=1;j+=2){
   if(t==117&&!near)for(int i=0;i<3;i++)ball(-.36f+.31f*i,j*w*(i==1?.76f:.61f),back+.115f*sin1(i*3.8f+j),.188f,.113f,.164f,m);
   if((t==104||t==108)&&!near&&!crowdLOD)for(int i=-2;i<=2;i++){
    float u=i*.149f;
    V p=pos(u,j*w*.28f,back+belly*(.92f-.056f*i*i));
    V q=pos(u+.045f,j*w*(.995f-.048f*i*i),back+.007f);
    fin(p-axisX*.041f,p+axisX*.04f,q+axisY*(j*.046f),m);
    tube(p,q,.036f,.019f,m);
   }
   if((t==107||t==109||t==110)&&near)
    for(int i=0;i<24;i++){
     float u=-.78f+(i%8)*.211f+.044f*sin1(i*71),v=i/8*.39f-.212f+.073f*cos1(12*i);
     float r=t==110?.023f:.047f;
     float tuck=(t==110?.37f:.176f)*sm(-.94f,-.52f,u)*sm(.29f,-.47f,u);
     float edge=root(mx(.02f,1-sq(u*u)));
     float side=w*(1-tuck)*edge*root(1-v*v);
     V p=pos(u*len,j*side,back+belly*(tuck+(1-tuck)*edge*v));
     oval(p,{r,.019f,r*.94f},m,6);
     if(t!=110&&i%3)oval(p+axisY*(j*.014f),{.026f,.011f,.026f},c*.81f,5);
    }
   if(near&&(t==101||t==116||t==119||t==115))for(int i=0;i<10;i++){
    float u=i*.159f-.72f;
    V p=pos(u*len,j*w*.79f,back-.066f);
    tube(p,p-axisX*.066f-axisZ*(belly*(t==116?1.17f:.81f)+.033f*sin1(i*5)),.089f,0,c*(.881f+.126f*rand1(i)));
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
  if(fluff||t==116)ball(nose-.06f,0,neck+.168f,.21f,.223f,.118f,c*1.085f);
  float l=f==pig?.244f:feline?.158f:mask?.193f:stock?.258f:hog?.188f:.252f;
  V noseColor=f==pig||t==117?blush:domestic?rgb(0xa6524b):ink;
  if(t==101)noseColor=espresso;
  float ex=nose+head*.756f,ey=head*.652f,ez=neck+.041f;
  for(int j=-1;j<=1;j+=2){
   if(mask||t==100||t==106||t==102){
    V patch=red||t==100?milk:giant||t==102?ink:espresso;
    ball(ex-.036f,j*ey,ez-.012f,.07f,head*.453f,head*(coon?.297f:.419f),patch);
    if(red||coon)ball(ex-.034f,j*ey,ez+.071f,.067f,.092f,.036f,milk);
   }
   if(j==1&&(t==102||corgi))ball(nose+head*.8f,0,neck+.045f,.053f,.046f,.128f,milk);
   if(feline||canine||red)ball(nose+l*.85f,j*.061f,neck-.058f,.093f,.088f,.071f,chin);
   if(!hog){
    V base=pos(nose-.05f,j*head*.61f,neck+head*.55f);
    float flick=.062f*expression.twitch(j)+.016f*settle;
    if(t==101){
     V ear=base-axisX*(.022f+.028f*settle)+axisY*(j*(.079f+flick))-axisZ*(.144f+.025f*settle);
     oval(ear,{.114f,.082f,.198f},c*.74f,7);
     if(near)tube(base,ear-axisZ*.186f,.093f,.047f,c*.86f);
    }else if(mask||f==bear||(feline&&!domestic)){
     V ear=base+axisZ*(.075f-.5f*flick)+axisY*(j*(.043f+.73f*flick));
     oval(ear,{.094f,.111f,.112f},red?milk:giant||kat?leg:f==bear?c:m,7);
     if(near)oval(ear+axisX*.061f,{.042f,.072f,.072f},red?espresso:face*.59f,6);
    }else{
     float height=fennec?.397f:fluff?t==120?.294f:.18f:corgi?.241f:stock?.083f:t==106?.251f:.177f;
     V tip=base+axisY*(j*((stock?.198f:.103f)+flick))+axisZ*height;
     tube(base,tip,fennec?.146f:.098f,.016f,t==106?m:c);
     if(t==120)tube(tip,tip-axisY*(j*.065f)+axisZ*.066f,.022f,.002f,c);
     if(t==102)tube(tip,tip+axisX*.117f-axisZ*.088f,.052f,.009f,c);
     if(near)fin(base+axisX*.109f-axisY*.064f,base+axisX*.109f+axisY*.064f,tip+axisX*.012f,stock?m:blush);
     if((f==cow||f==goat)&&self.horn>0){
      const float size=self.horn/k;
      if(f==goat)sexes::curved(base+axisY*(-j*.03f),axisZ*.98f+axisY*(j*.12f),axisX*-1.f,size*1.1f,1.05f,k*(self.male()?.052f:.038f),m,ink,close?6:3,.1f);
      else sexes::curved(base,axisY*(j*.98f)+axisZ*.08f,axisZ*.9f-axisX*.25f,size*.8f,t==116?self.male()?.75f:1.35f:1.7f,k*(self.male()?.064f:.050f),milk,ink,close?7:3);
     }
    }
   }
   if(near){
    if(hog){
     V ear=pos(nose-.031f,j*.116f,neck+.122f+.02f*expression.twitch(j));
     oval(ear,{.054f,.064f,.058f},espresso,6);
     oval(ear+axisX*.039f,{.033f,.041f,.032f},blush,5);
    }
    if(feline||canine||mask||f==bear||stock){
     V edge=pos(ex-.037f,ey*j,ez+.068f);
     // Pale eyebrow arcs on dark coats and warm markings above pale eyes.
     V color=t==115||t==105||t==102||red||coon?cream:mix(face,espresso,.34f);
     tube(edge+axisX*.046f-axisY*(j*.029f),edge-axisX*.028f+axisY*(j*.047f)-axisZ*.008f,.016f,.009f,color);
    }
    if(t==110)tube(pos(ex,ey*j,ez-.013f),pos(nose+.174f,.097f*j,neck-.103f),.018f,.011f,ink);
    if(t==108||t==104)for(int i=0;i<3;i++){
     V p=pos(nose+head*(.08f+i*.21f),j*head*.65f,neck+head*(.732f-.117f*i));
     tube(p,p-axisX*.019f+axisY*(.078f*j)-axisZ*.107f,.029f,.002f,m);
    }
    if(red||t==102||corgi||t==105)tube(pos(ex,0,neck+.113f),pos(nose+.222f,0,neck-.03f),.05f,.033f,milk);
    if(coon||kat)tube(pos(ex-.032f,0,ez),pos(ex-.054f,ey*j,ez),.052f,.046f,espresso);
    if(t==116)for(int i=0;i<5;i++){
     V p=pos(nose+.116f,.049f*j*i,neck+.195f);
     tube(p,p+axisX*(.15f-.024f*i)-axisZ*(.203f+.04f*sin1(i*2)),.072f,0,c*(.9f+.064f*i));
    }
    if(t==117&&j==1)ball(nose+.063f,.165f,neck+.098f,.13f,.107f,.111f,m);
   }
   if(near&&(feline||fennec||red||coon))for(int n=-1;n<=1;n++)
    tube(pos(nose+.205f,j*.101f,neck-.051f),pos(nose+.17f,j*.355f,neck-.039f+.04f*n),.007f,.002f,cream);
  }
  if(!(canine||feline||red))ball(nose+l*.695f,0,neck-.071f,l*.731f,stock?.16f:hog?.098f:.143f,stock?.13f:.096f,f==pig?c:chin);
  float tip=nose+l*(feline?1.37f:canine?1.154f:red?1.26f:1.33f);
  ball(tip,0,neck-.041f,f==pig?.076f:.052f,stock||f==pig?.117f:hog?.042f:.062f,stock||f==pig?.075f:.043f,noseColor);
  if(f==pig||stock)for(int j=-1;j<=1;j+=2)ball(tip+(stock?.043f:.061f),j*.047f,neck-.033f,.016f,.018f,.021f,espresso);
  if(f==goat&&!self.young())tube(pos(nose+.1f,0,neck-.17f),pos(nose+.146f,0,neck-(self.male()?.372f:.292f)),self.male()?.083f:.056f,0,m);
  if(near&&canine&&!fennec){
   float pant=.5f+.5f*sin1(T*5.11f+TAU*expression.seed);
   ball(nose+.236f,0,neck-.126f,.061f,.047f,.044f+.023f*pant,blush);
  }
  float offset=mask||t==100||t==106||t==102?.032f:.006f;
  V iris=t==100||t==106?rgb(0x67c9fa):t==104?rgb(0x8cc247):feline?rgb(0xe3aa40):rgb(0x553021);
  float blink=expression.blink;
  for(int j=-1;j<=1;j+=2){
   float r=hog?.042f:mask||small?.056f:stock?.047f:.051f;
   anatomy::eye(pos(ex+offset,ey*j,ez),j,r,iris,near,blink,domestic?.595f:.723f,.5f);
   if(near&&(feline||canine||mask)){
    V lip=pos(tip-.016f,0,neck-.087f);
    tube(lip,lip+axisY*(j*.068f)-axisX*.05f-axisZ*.021f,.008f,.005f,espresso);
   }
  }
  bonds::neckBand(pos(.216f,0,back),muzzle,k*(kat?.128f:big?.261f:.188f),k*(fluff?.125f:head*.67f),k,.54f);
 }
 for(int j=-1;j<=1;j+=2)for(int i=-1;i<=1;i+=2){
  if(kat&&i==1){
   V hand=pos(.326f,j*.088f,back+.013f+.03f*j*settle);
   tube(pos(.175f,j*.148f,back+.221f),hand,.066f,.039f,leg);
   if(near)oval(hand,{.05f,.045f,.046f},espresso,6);
   continue;
  }
  auto step=footfall(phase,i,j,strideWeight,sm(.62f,1,strideWeight));
  float u=i*len*.597f,v=j*w*.647f,shift=step.reach*(hog?.29f:.86f);
  V base=pos(u,v,back),foot=pos(u+shift+i*.076f*catchWeight,v+j*.06f*catchWeight,.057f+step.lift);
  if(!foldBody)foot.z+=legSupport(foot.x,foot.y,z,k*.18f)-origin.z;
  V knee=mix(base,foot,.55f)-axisX*(i*(.054f+.57f*step.lift));
  if(foldBody)care::fold(i,j,base,back,knee,foot);
  float thick=build.leg;
  V sock=stock||f==pig||t==106?espresso:canine||domestic?chin:leg;
  if(near){
   if(feline||canine||f==bear||mask)for(int n=-1;n<=1;n++)oval(foot+axisX*.107f+axisY*(.036f*n),{.043f,.027f,.037f},sock*.891f,5);
  }
  care::segment(i,j,0,base,knee);
  // One continuous thigh and calf near the eye, with the bulk at the hip.
  if(muscle)figure::limb(base,knee,axisX,k*thick*1.16f,k*thick*.76f,1.12f,k*thick*(i<0?-.30f:.12f),leg,leg,9);
  else tube(base,knee,thick,thick*.71f,leg);
  care::segment(i,j,1,knee,foot);
  if(muscle)figure::limb(knee,foot,axisX,k*thick*.76f,k*thick*.56f,1.03f,k*thick*-.08f,leg,canine?chin:leg,8);
  else tube(knee,foot,thick*.71f,thick*.565f,canine?chin:leg);
  oval(foot+axisX*.031f,{big?.145f:.109f,thick*.756f,.067f},sock,6);
  care::finishLeg();
 }
 if(near&&!hog)sexes::marks(self,t,-len*(stock||f==pig?.68f:.95f),back-belly*(stock||f==pig?.88f:.34f),len,k,c);
 if(hog||giant||corgi||f==bear){if(!hog)ball(-len,0,back,.104f,.087f,.079f,c);return;}
 V p=pos(-len*.833f,0,back+.069f);
 float wagTime=T*(canine?4.31f:stock?1.55f:2.17f)+expression.seed*TAU;
 float sweep=canine?.319f:stock?.132f:.21f;
 for(int i=1;i<=7;i++){
  float u=i/7.f,bend=sin1(u*2.6f),r=red||coon||fennec?.112f+.047f*bend:stock||f==pig?.026f:canine||t==107?.095f:.053f;
  // Distal joints trail the tail base. This keeps the tip supple
  // even when a pet stops and the stride clock freezes.
  float wag=sweep*sin1(wagTime-u*1.51f)*u;
  V q=pos(-len*.833f-(build.tail)*u,wag,back+.069f+(stock?-.45f*u:t==100?.49f*sin1(u*3.09f):canine?t==101?-.134f*bend:.207f*bend:domestic?.491f*u:feline?-.306f*sin1(u*2.56f):kat?-.451f*u:-.204f*bend));
  if(f==pig)q=pos(-len-.046f*u,.072f*sin1(8*u),back+.11f+.072f*cos1(8*u));
  V color=(red||coon||t==104||t==108)&&i%2==0?(red?rgb(0xe99350):m):canine&&i>=6?milk:c;
  if(t==106)color=m;
  if(t==110||t==107||t==109)color=i>=3&&i%2?m:c;
  if(t==100)q=q+axisX*(.481f*u*u);
  if(domestic)q=q+axisX*(u*u*u*.163f)+axisZ*(.082f*u*sin1(wagTime-2*u));
  if(stock)q=q+axisZ*((.45f-build.tail)*u);
  tube(p,q,r,i==7?.009f:r,color);
  if(near&&(t==101||t==102||red))tube(p,q-axisZ*.113f,r*.79f,.009f,color);
  if(f==cow&&i==7)oval(q,{.06f,.068f,.098f},espresso,6);
  p=q;
 }
 return;
}
