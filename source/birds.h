if(f>=penguin&&f<=peacock){
 bool owlFace=f==owl,emperor=f==penguin,mallard=t==124,swan=t==125,hummer=t==130,puffin=t==131,fan=f==peacock;
 bool toucanBill=t==128,king=t==129,near=d<11&&!crowdLOD;
 float breath=.012f*sin1(2.61f*T+phase),beat=sin1(phase*(hummer?21:5))*(1-resting);
 float h=(emperor?.538f:f==duck?.355f:fan?.526f:.422f)+breath-.114f*resting;
 float neck=h+(swan?.818f:fan?.639f:emperor?.461f:f==duck?.327f:owlFace?.392f:.294f)-.104f*feeding;
 float l=f==duck?.372f:emperor?.055f:owlFace?.101f:.238f;
 float w=owlFace?.323f:hummer?.198f:.268f,r=owlFace?.318f:hummer?.166f:emperor?.212f:.226f;
 V body=mallard?rgb(0x887c67):c,bill=owlFace?rgb(0xd7a04b):king||hummer?ink:m;
 V breast=mallard?rgb(0x883e29):king?rgb(0xff922f):hummer?m:fan?rgb(0x0c649f):milk;
 V feet=owlFace||fan?rgb(0xcb9a56):m;
 float len=emperor?.269f:owlFace?.321f:.472f;
 ball(0,0,h,len,w,emperor?.462f:owlFace?.347f:.269f,body);
 ball(len*.45f,0,h-.042f,len*.635f,w*.879f,emperor?.394f:owlFace?.289f:.22f,breast);
 if(owlFace&&near)for(int i=-2;i<=2;i++)ball(.29f-.022f*ab(i),i*.067f,h-.1f+.043f*ab(i),.021f,.022f,.034f,mix(body,rgb(0x916947),.53f));
 if(swan){
  V prev=pos(.235f,0,h);
  for(int i=1;i<=7;i++){
   float u=i/7.f;V p=pos(.235f+.14f*u+.087f*sin1(TAU*u),0,mix(h,neck,u));
   tube(prev,p,.124f-.056f*u,.112f-.05f*u,c);prev=p;
  }
 }else tube(pos(.102f,0,h),pos(l,0,neck),fan?.124f:.203f,fan?.088f:.143f,c);
 if(mallard)tube(pos(l-.146f,0,neck-.178f),pos(l-.084f,0,neck-.137f),.175f,.17f,milk);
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
   if(fan)tube(pos(l,0,neck+.165f),pos(l-.094f,j*.077f,neck+.346f),.012f,.032f,m);
  }
  eyes(l+(owlFace?1.f:puffin||toucanBill||king?.841f:.686f)*r,owlFace?.427f*r:.627f*r,neck+offset,owlFace?.071f:hummer?.034f:.049f);
  if(owlFace)tube(pos(l+r*.94f,0,neck),pos(l+r*1.22f,0,neck-.116f),.055f,.006f,bill);
  else if(f==duck)ball(l+r+.086f,0,neck-.036f,.183f,.116f,.049f,bill);
  else if(toucanBill||puffin){
   float reach=toucanBill?.317f:.137f;
   ball(l+r+reach*.58f,0,neck+.008f,reach,.099f,.136f,bill);
   ball(l+r+reach*1.24f,0,neck-.024f,reach*.41f,.079f,.101f,puffin?rgb(0xff9828):ink);
   if(puffin)ball(l+r,0,neck,.07f,.113f,.117f,rgb(0xffc52f));
  }else tube(pos(l+r*.68f,0,neck),pos(l+r+(king||hummer?.432f:.195f),0,neck-.038f),hummer?.03f:.078f,.005f,bill);
  tag(l-.019f,neck-.138f,r*.87f);
 }
 for(int j=-1;j<=1;j+=2){
  float y=j*w*.858f;
  if(!foldBody&&fly&&(loft<0||loft>.12f)&&resting<.84f){
   V shoulder=pos(.107f,y,h+.097f),elbow=pos(-.081f,y+j*.326f,h+.217f+.29f*beat),tip=pos(-.321f,y+j*.699f,h+.118f+.562f*beat);
   V back=pos(-.291f,y,h-.059f);
   fin(shoulder,elbow,back,c);fin(elbow,tip,back,c*.88f);
   if(!crowdLOD)for(int n=0;n<5;n++){
    V end=mix(tip,back,n*.19f);
    fin(end,end-axisX*.183f-axisZ*.046f,mix(tip,back,(n+1)*.19f),n%2?c*.83f:c);
   }
  }
  ball(-.082f,y,h,emperor?.109f:len*.78f,.081f,emperor?.318f:.177f,mallard?rgb(0x514c40):body*.851f);
  if(mallard)ball(-.151f,y*1.26f,h+.03f,.148f,.033f,.076f,rgb(0x2f5797));
  if(!fly||loft<.12f){
   float g=(fly?0:.093f*strideWeight*sin1(phase*6)*j),lift=mx(0,g);
   tube(pos(.009f,j*.11f,h),pos(.047f+g,j*.128f,.048f+lift),.046f,.03f,feet);
   ball(.113f+g,j*.128f,.047f+lift,.145f,.079f,.043f,feet);
  }
  if(!emperor&&!fan)fin(pos(-.186f,0,h+.117f),pos(-len-.222f,j*.167f,h+.046f),pos(-len,0,h-.029f),body);
 }
 if(fan)for(int i=-7;i<=7;i++){
  float theta=i*.202f;
  V end=pos(-.601f,sin1(theta),.487f+cos1(theta));
  tube(pos(-.286f,0,.33f),end,.037f,.115f,m);
  oval(end,{.075f,.092f,.103f},rgb(0xd6af39),6);
  oval(end+axisX*.052f,{.055f,.065f,.069f},c,6);
 }
 return;
}
