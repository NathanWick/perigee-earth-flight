if(f==crab||(f>=bee&&f<=snail)){
 anatomy::Expression expression(seed,t);
 if(f==flutter){
  V base=origin;origin=pos(0,0,.285f);
  anatomy::butterfly(t,k,(1-resting)*sin1(phase*10+1.7f*T),close,c,t==83?rgb(0xa05354):m);
  origin=base;tag(.14f,.29f,.091f);return;
 }
 bool arachnid=f==spider||f==scorpion,claws=f==crab||f==scorpion;
 bool hopper=t==93,praying=t==92,wasp=t==81,bumble=t==80,bark=t==97;
 float pulse=sin1(phase*3+T),bodyH=praying?.39f:.282f;
 V dark=mix(c,ink,.57f),shell=t==89?rgb(0x10897f):c;
 if(f==snail){
  ball(.011f,0,.092f,.614f,.182f,.092f,c);
  tube(pos(.117f,0,.086f),pos(.449f,0,.21f),.144f,.099f,c);
  ball(.434f,0,.207f,.143f,.146f,.124f,c);
  ball(-.113f,0,.492f,.398f,.337f,.394f,m);
  for(int j=-1;j<=1;j+=2){
   V p=pos(-.113f,.331f*j,.49f);
   int n=close?36:15;
   for(int i=1;i<=n;i++){
    float u=float(i)/n,r=.357f*u;
    V q=pos(-.113f+r*cos1(15*u),j*.331f*root(1-sq(r/.391f)),.49f+r*sin1(15*u));
    tube(p,q,.018f+.039f*u,.019f+.039f*u,c);p=q;
   }
   V tip=pos(.603f+.071f*sin1(T*2+j),.186f*j,.538f+.036f*wave);
   tube(pos(.48f,.059f*j,.226f),tip,.036f,.019f,c);
   anatomy::eye(tip,j,.053f,dark,close);
   if(close){
    V cheek=pos(.541f,j*.076f,.207f);
    oval(cheek,{.034f,.035f,.029f},mix(c,m,.51f),5);
    tube(pos(.57f,0,.182f),cheek,.009f,.006f,dark);
   }
   tube(pos(.462f,.066f*j,.205f),pos(.641f,.114f*j,.22f),.021f,.016f,c);
  }
  tag(.34f,.194f,.138f);return;
 }
 if(f==bee||f==dragonfly||f==ant){
  bool odonate=f==dragonfly,ants=f==ant;
  float r=odonate?t==85?.071f:.088f:ants?t==90?.203f:.144f:wasp?.14f:bumble?.259f:.187f;
  V thorax=ants?c:odonate?t==85?rgb(0x59c351):c:wasp?ink:rgb(0xb47b2a);
  ball(.045f,0,.286f,.218f,r*.77f+.047f,r*.8f+.043f,thorax);
  tube(pos(-.438f,0,.285f),pos(.031f,0,.288f),.047f,.057f,dark);
  int n=odonate?10:7;
  for(int i=0;i<n;i++){
   float u=float(i)/n;
   float size=r*(odonate?.56f+.4f*u:.54f+.46f*sin1(PI*(u+.06f)));
   float h=.29f+(.068f+.028f*pulse)*(1-u);
   V hue=odonate?i%3==0?ink:c:ants?i%2?c:dark:bumble?i==0?milk:i==2||i==5?m:c:i%2?m:c;
   ball(-.149f-(odonate?t==85?.946f:.746f:ants||wasp?.53f:.42f)*(1-u),0,h,odonate?.093f:.118f,size,size,hue);
  }
  if(f==bee)tube(pos(-.51f,0,.351f),pos(wasp?-.938f:-.762f,0,.32f),.053f,0,ink);
  if(bumble&&close)for(int i=0;i<14;i++)ball(.03f+.135f*cos1(i),.157f*sin1(i),.378f+.034f*cos1(4*i),.086f,.084f,.079f,i%3?m:c);
 }else if(f==beetle){
  float len=t==89?.418f:.342f,w=t==87?.36f:.269f;
  ball(-.124f,0,.26f,len,w,t==87?.304f:.221f,shell);
  ball(.13f,0,.263f,.183f,w*.877f,.214f,t==87?ink:dark);
  for(int i=-1;i<=1;i+=2){
   ball(-.125f,.108f*i,.294f,len,w*.679f,t==87?.292f:.221f,shell);
   if(t==87){
    for(int l=0;l<3;l++)ball(-.272f+.133f*l,(.135f+.057f*(l==1))*i,.523f-.024f*ab(l-1),.064f,.06f,.061f,ink);
   }else if(t==89)for(int l=0;l<4;l++){
    float v=(.045f+l*.05f)*i;
    tube(pos(-.412f,v,.422f-.015f*l),pos(.035f,v,.492f-.016f*l),.016f,.006f,l%2?m:rgb(0x03e7bb));
   }
  }
  if(t==87)ball(.016f,0,.557f,.067f,.066f,.048f,ink);
  if(t==88){
   // Only the male carries the pincer.
   if(self.male()){
   V horn=pos(.661f,0,.663f);
   tube(pos(.094f,0,.37f),horn,.099f,.037f,ink);
   tube(horn,pos(.92f,0,.551f),.042f,0,ink);
   tube(pos(.266f,0,.291f),pos(.816f,0,.484f),.056f,.006f,ink);
   }
  }
 }else if(f==mantis){
  ball(-.214f,0,.282f,.437f,.146f,.146f,c);
  for(int j=-1;j<=1;j+=2)anatomy::feather(pos(.11f,0,.369f),pos(-.707f,.123f*j,.207f),axisY*.157f,j==1?c:mix(c,m,.33f));
 }else if(f==crab){
  ball(0,0,.261f,.369f,t==55?.46f:.556f,.211f,c);
  for(int i=0;i<11;i++){
   float v=TAU*i/11;
   V p=pos(.317f*cos1(v),.414f*sin1(v),.312f);
   tube(p,p+axisY*(.198f*sin1(v))+axisZ*(t==55?.115f:.019f),.056f,0,t==55?m:c);
  }
 }else if(f==scorpion){
  for(int i=0;i<5;i++)ball(.092f-.106f*i,0,.237f,.162f,(bark?.183f:.251f)-i*.012f,.126f,i%2?c:mix(c,m,.26f));
  V p=pos(-.35f,0,.254f);
  for(int i=1;i<=8;i++){
   float a=i*(bonds::ridden()?.365f:.49f);
   V q=pos(-.363f-.394f*sin1(a),.052f*wave*i*.125f,.642f-.39f*cos1(a));
   float w=bark?.072f:.099f;
   tube(p,q,w,w*.74f,c);oval(q,{w,w,w},i==8?m:c,6);p=q;
  }
  tube(p,p-axisZ*.19f+axisX*.073f,.063f,0,ink);
 }else{
  bool widow=t==96;
  float w=widow?.323f:t==94?.293f:.216f;
  ball(-.228f,0,.306f,.341f,w,w,c);
  if(widow)for(int j=-1;j<=1;j+=2){
   V p=pos(-.227f+.136f*j,0,.588f);
   tube(p,pos(-.227f,0,.632f),.077f,.015f,m);
  }
  if(t==94&&close)for(int i=0;i<20;i++){
   V p=pos(-.225f+.234f*cos1(i),.197f*sin1(i),.42f);
   tube(p,p-axisX*.046f+axisZ*(.132f+.064f*sin1(2*i)),.035f,0,i%4?c:m);
  }
 }
 float hx=praying?.438f:f==crab?.248f:.293f,hz=(praying?.714f:hopper?.411f:f==crab?.395f:.301f)+.018f*expression.breath;
 float head=t==95?.213f:praying?.161f:f==bee||f==beetle?.158f:.136f;
 if(f==mantis)tube(pos(.052f,0,.326f),pos(hx,0,hz),.086f,.054f,c);
 if(f!=crab)ball(hx,0,hz,head,head*1.12f,head,f==bee||f==beetle?ink:c);
 for(int j=-1;j<=1;j+=2){
  V eye=pos(hx+.73f*head,j*(f==crab?.196f:.694f*head),hz+.32f*head);
  if(f==crab)tube(pos(hx,.144f*j,.303f),eye,.035f,.026f,c);
  if(close){
   if(f==bee||t==87||f==spider||f==ant){
    V patch=f==spider||f==ant?mix(c,m,.48f):t==87?milk:wasp?c:rgb(0xffc752);
    oval(eye-axisX*.042f-axisZ*.033f,{.083f,.059f,.062f},patch,6);
   }
   if(f==scorpion||f==crab)oval(eye-axisZ*.03f,{.06f,.056f,.063f},m,6);
  }
  V iris=f==dragonfly?mix(dark,c,.47f):f==mantis?m:f==bee?rgb(0x644128):rgb(0x344564);
  anatomy::eye(eye,j,f==dragonfly?.102f:t==95?.105f:f==bee?.078f:.065f,iris,close,1,f==dragonfly?.59f:.753f,.533f);
  if(f==spider){
   ball(hx+.116f,.131f*j,hz+.035f,.047f,.046f,.044f,ink);
   tube(pos(hx,.077f*j,hz-.058f),pos(.472f,.089f*j,.126f),.061f,.012f,t==95?m:dark);
  }else if(!claws&&f!=dragonfly){
   V p=pos(hx+.171f,j*(.157f+.034f*expression.twitch(j)),hz+.161f+.029f*expression.breath);
   tube(pos(hx,.063f*j,hz+.024f),p,.021f,.012f,ink);
   tube(p,p+axisX*.153f+axisY*(.069f*j)+axisZ*(.049f+.078f*wave),.013f,.006f,ink);
  }
  int pairs=arachnid||f==crab?4:praying?2:3;
  for(int i=0;i<pairs;i++){
   float u=(i/(pairs-1.f)-.5f)*2;
   // An alternating tripod gait on land. Lift only on the return
   // stroke, so tips stay planted through the backward sweep.
   float theta=phase*5.1f+i*(pairs==4?PI*.68f:PI);
   float g=sin1(theta)*j*strideWeight,lift=sq(mx(0,cos1(theta)*j))*strideWeight;
   float span=t==94?.753f:t==55?.902f:t==96?.74f:f==ant?.519f:.472f;
   bool leap=hopper&&i==0;
   float thick=leap?.098f:t==94||t==55?.072f:t==96||f==dragonfly?.019f:.036f;
   V elbow=pos(leap?-.443f:u*.306f,j*span*.69f,leap?.622f:fly?.143f:arachnid?.464f:.337f);
   V toe=pos(u*span*.841f+g*.074f,span*j,.017f+.081f*lift+(fly?.053f:0));
   V ankle=mix(elbow,toe,.72f)+axisX*(.049f*u);
   tube(pos(u*.176f,.047f*j,.247f),elbow,thick,thick*.77f,c);
   tube(elbow,ankle,thick*.8f,thick*.49f,t==94||f==crab||t==89?m:dark);
   tube(ankle,toe,thick*.49f,.008f,dark);
   if(t==56&&i==0)oval(toe,{.156f,.094f,.042f},m,5);
  }
  if(f==dragonfly||f==bee){
   float span=f==dragonfly?t==85?1.05f:.899f:bumble?.6f:.687f;
   for(int i=0;i<2;i++){
    float angle=.23f+.69f*(1-resting)*sin1(phase*(f==bee?17:12)+T*4.2f-i*.49f);
    V a=pos(.112f-.16f*i,.081f*j,.332f),b=pos(.163f-.49f*i-(f==bee?.353f:0),j*span*cos1(angle),.358f+span*sin1(angle));
    V edge=axisX*(f==bee?.151f:t==86&&i?.179f:.116f);
    anatomy::feather(a,b,edge,rgb(0xb0ddec));
    if(close){
     tube(a,b,.013f,.006f,dark);tube(a,mix(a,b,.76f)+edge*.38f,.008f,.003f,c);
     oval(mix(a,b,.896f),{.042f,.03f,.02f},m,5);
    }
   }
  }
  if(claws||praying){
   float reach=t==98?.57f:t==55?.611f:.466f;
   V elbow=pos(.36f,reach*j,.387f),wrist=pos(.643f,j*reach,.434f+.061f*wave);
   tube(pos(.179f,0,.264f),elbow,.062f,.066f,c);
   if(praying){
    wrist=pos(.652f,.21f*j,.59f+.071f*pulse);
    tube(pos(.291f,.076f*j,.58f),wrist,.059f,.039f,c);
    tube(wrist,pos(.49f,.242f*j,.321f),.043f,.004f,m);
   }else{
    float r=bark?.071f:t==98?.154f:.113f;
    tube(elbow,wrist,.067f,r,c);oval(wrist,{.145f,r,r},c,6);
    for(int i=-1;i<=1;i+=2)tube(wrist+axisZ*(i*r*.48f),wrist+axisX*.242f+axisZ*(i*(.052f+.033f*pulse)),.057f,.009f,m);
   }
  }
 }
 tag(.14f,bodyH,.182f);return;
}
