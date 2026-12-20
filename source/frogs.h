// Body-space joints. Forearms brace while the long rear shanks fold
// forward against the haunches. Only unfold them during the hop.
if(f==frog){
 bool dart=t==74,tree=t==75,bull=t==76;
 anatomy::Expression expression(seed,t);
 float hop=sm(0,1,wave)*strideWeight;
 float chest=(bull?.335f:.375f)+.015f*expression.breath-.063f*resting;
 float width=bull?.386f:.325f;
 V throat=rgb(tree?0xfff3bb:dart?0x70dcf7:0xffd666);
 V digits=rgb(tree?0xff8527:dart?0x143a85:0x91a044);
 V rim=rgb(tree?0x46831e:dart?0x023991:0x385428);
 V iris=rgb(tree?0xf32c16:dart?0x16496e:0xf2b933);
 V side=rgb(tree?0x2186cc:dart?0x083cc5:0x748a37);
 bool near=lod<8&&!crowdLOD;
 ball(-.101f,0,.26f,.441f,width,.231f,c);
 ball(-.023f,0,.181f,.35f,width*.94f,.134f,throat);
 for(int j=-1;j<=1;j+=2){
  ball(-.092f,j*width*.81f,.245f,.302f,.073f,.103f,side);
  if(tree&&near)for(int i=0;i<3;i++){
   float u=i*.094f-.19f;
   tube(pos(u,width*j,.25f),pos(u+.031f,width*.94f*j,.323f),.015f,.021f,throat);
  }
  // Three point crouch: knee, heel, toes.
  V knee=pos(.014f-.28f*hop,.424f*j,.144f+.055f*hop);
  V heel=pos(-.58f-.24f*hop,.321f*j,.072f-.07f*hop);
  V ankle=pos(-.17f-.86f*hop,(.523f-.08f*hop)*j,.045f-.147f*hop);
  ball(-.248f-.139f*hop,.337f*j,.22f,.292f,.152f,.187f,c*.92f);
  tube(pos(-.34f,.285f*j,.26f),knee,.147f,.102f,c);
  tube(knee,heel,.083f,.053f,rim);
  tube(heel,ankle,.061f,.032f,c);
  if(near)for(int i=0;i<3;i++){
   float u=-.36f+.19f*i-.12f*hop;
   ball(u,(.44f-.043f*ab(i-1))*j,.323f,.043f,.029f,.039f,dart?ink:rim);
  }
  V elbow=pos(.12f,.391f*j,.167f),hand=pos(.371f+.116f*hop,.405f*j,.044f+.048f*hop);
  tube(pos(.18f,.21f*j,chest-.067f),elbow,.095f,.067f,c);
  tube(elbow,hand,.073f,.042f,c);
  for(int limb=0;limb<2;limb++){
   V wrist=limb?ankle:hand;
   oval(wrist,{.075f,.067f,.031f},digits,6);
   if(near)for(int toe=-1;toe<=1;toe++){
    V pad=wrist+axisX*((.139f-.025f*ab(toe))*(limb?1-2*hop:1))+axisY*(j*(.026f+toe*.098f))-axisZ*.016f;
    tube(wrist,pad,.024f,.014f,digits);
    oval(pad,{.035f,.029f,.021f},digits,6);
   }
  }
 }
 if(near&&!tree)for(int i=0;i<9;i++){
  float l=-.37f+i*.055f,w=.135f*sin1(i*4.52f);
  float z=.26f+.222f*root(mx(.02f,1-sq((l+.101f)/.441f)-sq(w/width)));
  oval(pos(l,w,z),{.046f,.051f,.019f},dart?ink:rim,6);
 }
 auto look=encounter::gaze(x,y,a,seed);
 encounter::Neck turn(.1f,look.angle*.52f);
 // Rounded jaw with a thin upturned mouth and a breathing throat.
 float chin=chest-.117f;
 float croak=sm(.39f,.91f,sin1(T*1.81f+expression.seed*TAU))*(1-hop);
 if(bull)ball(.34f,0,chin-.051f,.231f+.037f*croak,.281f+.061f*croak,.136f+.079f*croak,throat);
 if(near)for(int j=-1;j<=1;j+=2){
  for(int i=0;i<6;i++){
   float v=j*(.09f+.039f*i);
   ball(.258f-.014f*i,v,chest+.122f-.009f*i,.019f,.02f,.012f,dart?ink:tree?rgb(0x91d941):rim);
  }
  if(bull)tube(pos(.146f,.284f*j,chest+.054f),pos(-.39f,.191f*j,.392f),.029f,.013f,rgb(0xb6aa55));
 }
 float blink=expression.blink;
 ball(.277f,0,chin-.029f,.244f,width*.83f,.137f+.016f*sin1(T*3.1f),throat);
 ball(.31f,0,chin+.037f,.295f,width*1.05f,.095f,throat);
 ball(.315f,0,chin+.084f,.301f,width*1.053f,.068f,rim*.52f);
 ball(.304f,0,chest+.016f,.315f,width*1.084f,.135f,c);
 for(int j=-1;j<=1;j+=2){
  float w=j*width*.708f;
  ball(.283f,w,chest+.108f,.155f,.146f,.161f,c);
  ball(.345f,w*1.109f,chest+.132f,.116f,.113f,.123f,rim*.6f);
  ball(.366f,w*1.132f,chest+.137f,.109f,.103f,.113f*blink,iris);
  ball(.427f,w*1.254f,chest+.139f,tree?.046f:.064f,tree?.049f:.068f,(tree?.091f:bull?.041f:.076f)*blink,ink);
  if(near){
   ball(.459f,w*1.32f,chest+.139f+.036f*blink,.029f,.026f,.031f*blink,milk);
   // Freckled cheek and an upturned seam where the two jaws meet.
   for(int n=0;n<3;n++)ball(.47f-.026f*n,j*width*(.922f+.048f*n),chest+.024f+.009f*sin1(n*4),.018f,.019f,.014f,throat);
   tube(pos(.576f,j*.147f,chest-.034f),pos(.528f,j*.241f,chest-.013f),.009f,.005f,rim*.57f);
   ball(.565f,.092f*j,chest+.076f,.022f,.017f,.013f,rim*.55f);
   if(bull)ball(.124f,.348f*j,chest,.092f,.031f,.078f,rgb(0x9a8734));
  }
 }
 tag(.119f,.271f,.277f);return;
}
