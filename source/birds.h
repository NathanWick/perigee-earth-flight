if(avian::stands({t,self.male(),swimming,lod<11&&!crowdLOD,lod<20*bonds::detail()&&!crowdLOD,k,d,phase,resting,fly&&!foldBody&&loft>=0?sm(.07f,.51f,loft):0,U(seed)}))return;
if(f>=penguin&&f<=peacock){
 bool owlFace=f==owl,emperor=f==penguin,mallard=t==124,swan=t==125,hummer=t==130,puffin=t==131,fan=f==peacock;
 // Hens of the showy kinds wear brown or grey and no display.
 const bool drake=mallard&&self.male(),cock=fan&&self.male(),gorget=hummer&&self.male(),plain=(mallard||fan)&&!self.male();
 if(plain){c=mallard?rgb(0x96805d):rgb(0x857259);m=mallard?rgb(0xb7793a):rgb(0x6d5f4c);}
 bool toucanBill=t==128,king=t==129,near=lod<11&&!crowdLOD;
 anatomy::Expression expression(seed,t);
 // Fold the wrist back against the flank as the bird settles.
 float spread=fly&&!foldBody?(loft>=0?sm(.07f,.51f,loft):params[145]==3&&(owlFace||puffin)?0.f:1.f)*(1-sm(.31f,.92f,resting)):0;
 float cycle=phase*(hummer?16.f:owlFace?4.38f:5.58f)+T*(hummer?4.3f:1.26f);
 float breath=.014f*expression.breath,beat=sin1(cycle)*spread;
 float follow=sin1(cycle-.55f)*spread;
 float bank=(emperor?.053f:mallard?.027f:.01f)*strideWeight*sin1(phase*3.25f);
 origin=origin+axisY*bank;
 float h=(emperor?.538f:f==duck?.355f:fan?.526f:.422f)+breath-.114f*resting-.025f*beat;
 float neck=h+(swan?.818f:fan?.639f:emperor?.461f:f==duck?.327f:owlFace?.392f:.294f)-.104f*feeding+.013f*beat+.017f*strideWeight*sin1(phase*6.5f-.44f);
 float l=f==duck?.372f:emperor?.055f:owlFace?.101f:.238f;
 float w=owlFace?.323f:hummer?.198f:.268f,r=owlFace?.328f:hummer?.181f:emperor?.227f:.239f;
 V body=drake?rgb(0x887c67):c,bill=owlFace?rgb(0xd7a04b):king||hummer?ink:m;
 V breast=plain||(hummer&&!gorget)?mix(c,milk,plain?.3f:.72f):mallard?rgb(0x883e29):king?rgb(0xff922f):hummer?m:fan?rgb(0x0c649f):milk;
 V feet=owlFace||fan?rgb(0xcb9a56):m;
 float len=emperor?.269f:owlFace?.321f:swan?.603f:hummer?.338f:puffin?.307f:.472f;
 ball(0,0,h,len,w,emperor?.462f:owlFace?.347f:.269f,body);
 ball(len*.45f,0,h-.042f,len*.635f,w*.879f,emperor?.394f:owlFace?.289f:.22f,breast);
 if(owlFace&&near)for(int i=-2;i<=2;i++)ball(.29f-.022f*ab(i),i*.067f,h-.1f+.043f*ab(i),.021f,.022f,.034f,mix(body,rgb(0x916947),.53f));
 if(near){
  if(gorget)ball(.267f,0,h+.098f,.141f,.164f,.143f,rgb(0xef1556));
  if(emperor)ball(.141f,0,h+.235f,.129f,.196f,.134f,rgb(0xf6bb3f));
  if(drake)for(int j=-1;j<=1;j+=2)tube(pos(-.408f,0,h+.07f),pos(-.578f,.045f*j,h+.18f),.043f,.013f,ink);
  if(t==127)for(int i=0;i<15;i++){
   float x=i%5*.077f-.154f;
   ball(.316f-.0016f*sq(i%5-2),x,h+.141f-.101f*(i/5),.029f,.043f,.018f,m);
  }
 }
 if(swan){
  V prev=pos(.235f,0,h);
  for(int i=1;i<=7;i++){
   float u=i/7.f;V p=pos(.235f+.14f*u+.087f*sin1(TAU*u),0,mix(h,neck,u));
   tube(prev,p,.124f-.056f*u,.112f-.05f*u,c);
   if(i==5)bonds::neckBand(prev,p,k*(.124f-.056f*u),k*(.112f-.05f*u),k,.5f);
   prev=p;
  }
 }else{
  V start=pos(.102f,0,h),end=pos(l,0,neck);
  float base=fan?.124f:.203f,tip=fan?.088f:.143f;
  tube(start,end,base,tip,c);
  bonds::neckBand(start,end,k*base,k*tip,k,.58f);
 }
 if(drake)tube(pos(l-.146f,0,neck-.178f),pos(l-.084f,0,neck-.137f),.175f,.17f,milk);
 {
  auto glance=encounter::gaze(x,y,a,seed);
  encounter::Neck gaze(l,foldBody?0:glance.angle*(owlFace?1.36f:.8f));
  ball(l,0,neck,r,r*1.04f,r,c);
  float offset=owlFace?.044f:.017f;
  for(int j=-1;j<=1;j+=2){
   if(owlFace||puffin||toucanBill||king){
    V disk=owlFace&&t==127?rgb(0xe3e7ec):milk;
    ball(l+.58f*r,.415f*r*j,neck-.05f*r,.41f*r,.55f*r,.749f*r,disk);
    if(owlFace)ball(l+.875f*r,.422f*r*j,neck+.04f,.18f*r,.31f*r,.324f*r,t==127?rgb(0xe2a735):rgb(0x724628));
   }
   if(emperor)ball(l,r*.87f*j,neck-.087f,.095f,.048f,.087f,rgb(0xf4ab27));
   if(fan){
    V tip=pos(l-.094f,j*(.077f+.024f*expression.breath),neck+.346f);
    tube(pos(l,0,neck+.165f),tip,.012f,.026f,m);
    if(near)oval(tip,{.026f,.046f,.037f},rgb(0x0ca4cb),6);
   }
   if(near&&(mallard||emperor||hummer||fan)){
    V mark=pos(l+.037f,r*j*.896f,neck+.041f);
    V tone=fan||plain?milk:mallard?rgb(0x48af89):hummer?rgb(0x9af9c2):rgb(0xfad369);
    tube(mark,mark+axisX*.117f-axisY*(.043f*j)+axisZ*.016f,.011f,.024f,tone);
   }
  }
  for(int j=-1;j<=1;j+=2){
   float eyeX=l+(owlFace?1.f:puffin||toucanBill||king?.888f:.686f)*r;
   V e=pos(eyeX,(owlFace?.427f:.627f)*r*j,neck+offset);
   if(near&&swan)oval(e,{.069f,.043f,.067f},ink,7);
   if(near&&toucanBill)oval(e,{.073f,.065f,.071f},rgb(0x43ade4),7);
   if(king)tube(pos(l,.207f*j,neck+.022f),e,.046f,.028f,ink);
   if(t==126)tube(pos(l+.179f,.158f*j,neck+.127f),pos(l+.297f,0,neck-.092f),.068f,.011f,milk);
   if(near&&puffin)tube(e,e-axisZ*.085f-axisX*.051f,.034f,.008f,ink);
   anatomy::eye(e,j,owlFace?.081f:hummer?.043f:.055f,t==127?rgb(0xffbd21):owlFace?rgb(0x754029):rgb(0x293548),near,expression.blink,.74f,owlFace?.19f:.62f);
  }
  if(swan)ball(l+r,0,neck+.023f,.068f,.086f,.074f,ink);
  if(king)for(int i=-2;i<=2;i++)tube(pos(l-.081f,i*.051f,neck+.138f),pos(l-.283f,i*.053f,neck+.141f+.023f*i),.061f,.005f,c);
  if(owlFace)tube(pos(l+r*.94f,0,neck),pos(l+r*1.22f,0,neck-.116f),.055f,.006f,bill);
  else if(f==duck)ball(l+r+.086f,0,neck-.036f,.183f,.116f,.049f,bill);
  else if(toucanBill||puffin){
   float reach=toucanBill?.317f:.137f;
   ball(l+r+reach*.58f,0,neck+.008f,reach,.099f,.136f,bill);
   ball(l+r+reach*1.24f,0,neck-.024f,reach*.41f,.079f,.101f,puffin?rgb(0xff9828):ink);
   if(puffin)ball(l+r,0,neck,.07f,.113f,.117f,rgb(0xffc52f));
  }else tube(pos(l+r*.68f,0,neck),pos(l+r+(king||hummer?.432f:.195f),0,neck-.038f),hummer?.03f:.078f,.005f,bill);

 }
 for(int j=-1;j<=1;j+=2){
  float y=j*w*.858f;
  if(spread>0){
   float span=(hummer?.55f:owlFace?.82f:.706f)*spread;
   V shoulder=pos(.107f,y,h+.097f);
   V elbow=pos(-.081f,y+j*.46f*span,h+.104f+.114f*spread+.276f*beat);
   V tip=pos(-.368f+.093f*beat,y+j*span*(1-.17f*sq(follow)),h+.058f*spread+.537f*follow);
   V back=pos(-.291f,y,h-.059f);
   fin(shoulder,elbow,back,c);fin(elbow,tip,back,c*.88f);
   if(!crowdLOD)for(int n=0;n<5;n++){
    V end=mix(tip,back,n*.19f);
    V feather=end-axisX*(.183f*spread)-axisZ*(.046f*spread+.061f*beat);
    fin(end,feather,mix(tip,back,(n+1)*.19f),n%2?c*.83f:c);
   }
  }
  ball(-.082f,y,h,emperor?.109f:len*.78f,.081f,emperor?.318f:.177f,drake?rgb(0x514c40):body*.851f);
  if(mallard)ball(-.151f,y*1.26f,h+.03f,.148f,.033f,.076f,rgb(0x2f5797));
  if(near){
   V primary=emperor||puffin?ink:swan?milk:t==127?rgb(0xb9c7d6):king?rgb(0x1260ac):body*.76f;
   for(int i=0;i<6;i++){
    V start=pos(.137f,y,h+.087f-.03f*i);
    V end=emperor?pos(-.13f,y*1.35f,h-.35f+.024f*i):pos(-len-.11f+.024f*i,y*(1.03f+.04f*i),h+.187f-.049f*i+(swan?.17f:0));
    anatomy::feather(start,end,axisZ*.095f+axisY*(.036f*j),i%2?primary:mix(primary,body,.46f));
   }
  }
  if(spread<1){
   auto step=footfall(phase,1,j,strideWeight,.21f);
   float g=.51f*step.reach-.12f*spread,lift=step.lift*.77f+spread*(h-.041f);
   if(!foldBody&&!swimming&&d<32&&spread<.5f){
    V base=pos(.113f+g,j*.128f,0);
    lift+=(legSupport(base.x,base.y,z,k*.14f)-origin.z)/mx(k,.001f);
   }
   tube(pos(.009f,j*.11f,h),pos(.047f+g,j*.128f,.048f+lift),.046f,.03f,feet);
   ball(.113f+g,j*.128f,.047f+lift,.145f,.079f,.043f,feet);
   if(near)for(int i=-1;i<=1;i++){
    V toe=pos(.276f+g-.044f*ab(i),j*.128f+i*.079f,.022f+lift);
    tube(pos(.091f+g,j*.128f,.046f+lift),toe,.023f,.009f,feet);
    if(f==duck||emperor)fin(pos(.076f+g,j*.128f,.025f+lift),toe,pos(.276f+g,j*.128f,.021f+lift),feet);
   }
  }
  if(!emperor&&!fan)fin(pos(-.186f,0,h+.117f),pos(-len-.222f,j*.167f,h+.046f),pos(-len,0,h-.029f),body);
 }
 if(fan&&!cock)for(int i=-2;i<=2;i++)anatomy::vane(pos(-.30f,.04f*i-.05f,h+.02f),pos(-.30f,.04f*i+.05f,h+.02f),pos(-.86f,.07f*i,h-.10f),i%2?c:c*.8f);
 if(cock)for(int i=-7;i<=7;i++){
  float theta=i*(.196f+.011f*sin1(T*1.62f-.185f*ab(i)));
  V end=pos(-.601f,sin1(theta),.487f+cos1(theta));
  tube(pos(-.286f,0,.33f),end,.037f,.115f,m);
  oval(end,{.075f,.092f,.103f},rgb(0xd6af39),6);
  oval(end+axisX*.052f,{.055f,.065f,.069f},c,6);
  if(near){
   oval(end+axisX*.091f,{.024f,.036f,.042f},ink,5);
   V root=pos(-.286f,0,.33f);
   for(int n=0;n<5;n++){
    V q=mix(root,end,.31f+.115f*n),edge=axisY*cos1(theta)-axisZ*sin1(theta);
    for(int side=-1;side<=1;side+=2)fin(q,q+edge*(side*.145f)+(end-root)*.108f,q+(end-root)*.185f,n%2?m*.74f:m);
   }
  }
 }
 return;
}
