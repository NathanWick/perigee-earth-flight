// Shells, sprawled limbs, scutes and flippers.
bool turtle=f==seaTurtle||f==tortoise,marine=f==seaTurtle||f==seal,walrus=t==134;
bool gatorJaw=f==gator,frills=f==axolotl,near=lod<11&&!crowdLOD;
bool leather=t==58,box=t==60,crest=t==68,panther=t==70,monitor=t==71,bearded=t==72,fire=t==78;
anatomy::Expression expression(seed,t);
float back=(turtle?marine?.213f:.292f:f==seal?walrus?.381f:.313f:panther?.271f:.194f)+.009f*expression.breath;
float neck=back+(f==seal?.146f:turtle?.082f:.046f)-feeding*.062f+.014f*expression.breath+.014f*strideWeight*sin1(phase*6.5f-.38f);
float nose=turtle?box?.534f:.606f:gatorJaw?.489f:monitor?.677f:.521f;
float width=turtle?leather?.361f:.416f:f==seal?walrus?.413f:.331f:gatorJaw?.236f:panther?.131f:monitor?.193f:.177f;
V cream=rgb(0xfee6b2);
float length=f==seal?.695f:leather||monitor?.667f:panther?.435f:.564f;
float depth=turtle?(marine?.196f:.322f):f==seal?walrus?.376f:.314f:panther?.235f:.158f;
if(near&&!turtle){
 anatomy::Skin body(true);
 for(int i=0;i<=22;i++){
  float u=i/11.f-1,v=root(mx(0,1-u*u));
  body.section(pos(length*u,0,back),width*v,depth*v,[&](float z,bool){
   if(z<-.53f)return mix(c,milk,.43f);
   if(t==66)return sin1(17*u+3*z)+sin1(u*23-z*13)>.1f?m:c;
   if(fire)return sin1(u*12+z*3)>.53f?m:c;
   if(panther)return z<.06f?rgb(0x75d24b):sin1(16*u+z*2)>.44f?rgb(0x1061ac):c;
   if(crest&&z>.68f)return m;
   if(monitor&&z<-.14f)return mix(c,m,.53f);
   return c;
  });
 }
}else ball(0,0,back,length,width,depth,c);
ball(.026f,0,back-.095f,.502f,width*.934f,turtle?.11f:f==seal?.207f:.077f,turtle?m:mix(c,milk,.47f));
if(turtle){
 if(leather){
  for(int i=-3;i<=3;i++){
   V p=pos(-.623f,0,back+.067f);
   for(int j=-4;j<=5;j++){
    float u=j*.177f,r=root(1-u*u);
    V q=pos(length*u,width*r*i*.25f,back+depth*r*root(1-sq(i*.25f)));
    tube(p,q,.018f,.018f,mix(c,m,.61f));p=q;
   }
  }
 }else{
  for(int i=-2;i<=2;i++)for(int j=-1;j<=1;j++){
   float u=i*.177f,v=j*.208f;
   auto shell=[&](float a,float b){return pos(a,b,back+depth*root(mx(.01f,1-sq(a/length)-sq(b/width))));};
   V top=shell(u,v)+axisZ*.036f;
   V hue=box?mix(c,m,i%2?.32f:.66f):mix(c,m,j==0?.38f:.19f);
   if(near&&!box)hue=mix(hue,m,.11f+.085f*cos1(3*i+2*j));
   for(int l=0;l<6;l++){
    float a=l*TAU/6,b=a+TAU/6;
    V p=shell(u+.116f*sin1(a),v+.141f*cos1(a)),q=shell(u+.116f*sin1(b),v+.141f*cos1(b));
    anatomy::vane(top,p,q,hue);
    if(near){
     if(box)tube(top,p,.008f,.003f,m);
     else tube(p,q,.008f,.006f,c*.73f);
    }
   }
  }
 }
}else if(gatorJaw||t==69||bearded){
 for(int i=0;i<11;i++){
  float u=.343f-i*.084f;
  V ridge=pos(u,0,back+.124f-.065f*sq(u/.535f));
  tube(ridge,ridge-axisX*.04f+axisZ*(gatorJaw?.086f:.153f),.055f,.003f,m);
 }
}else if(!crowdLOD&&(t==67||t==133||frills))for(int i=0;i<15;i++){
 float u=i*.057f-.392f;
 float v=width*.575f*sin1(i*3.9f);
 float hgt=(f==seal?.31f:.154f)*root(mx(.05f,1-sq(u/.59f)-sq(v/width)));
 ball(u,v,back+hgt*.91f,.052f,.05f,.027f,m);
}
{
 auto look=encounter::gaze(x,y,a,seed);
 encounter::Neck pose(.21f,foldBody?0:look.angle*.62f);
 float w=frills?.281f:f==seal?walrus?.319f:.263f:turtle?.168f:monitor?.148f:.201f;
 tube(pos(.235f,0,back),pos(nose,0,neck),f==seal?.234f:.114f,w*.731f,c);
 ball(nose,0,neck,.211f,w,f==seal?.231f:.159f,c);
 ball(nose+.051f,0,neck-.051f,.161f,w*.94f,.096f,mix(c,milk,.48f));
 if(panther)tube(pos(nose-.072f,0,neck+.037f),pos(nose-.187f,0,neck+.291f),.161f,.019f,c);
 if(bearded||t==69){
  V p=pos(nose-.008f,0,neck-.062f);
  tube(p,p-axisX*.097f-axisZ*.174f,.131f,.009f,bearded?rgb(0x935030):m);
 }
 if(monitor){
  V p=pos(nose+.171f,0,neck-.031f),q=p+axisX*(.079f+.156f*sm(.1f,.9f,cos1(phase*1.7f+T*4.4f)));
  tube(p,q,.021f,.007f,rgb(0xf4aa6b));
  for(int j=-1;j<=1;j+=2)tube(q,q+axisY*(j*.037f)+axisX*.071f,.009f,0,m);
 }
 if(gatorJaw){
  ball(nose+.273f,0,neck-.071f,.423f,.164f,.064f,m);
  ball(nose+.277f,0,neck-.017f,.424f,.167f,.034f,ink);
  ball(nose+.272f,0,neck+.019f,.427f,.175f,.067f,c);
 }
 for(int j=-1;j<=1;j+=2){
  if(near&&(turtle||bearded||fire||t==69||t==67||t==66||monitor)){
   // Malar scale markings, continuing the actual shell or dorsal colors.
   for(int i=0;i<3;i++){
    float along=.064f-i*.061f;
    V color=turtle?mix(m,cream,.31f):i==1&&bearded?cream:m;
    ball(nose+along,w*j*(.925f+.048f*sin1(i*2)),neck-.019f+.013f*i,.031f,.017f,.021f,color);
   }
  }
  if(near&&(crest||bearded))for(int i=0;i<7;i++){
   V p=pos(nose+.12f-.045f*i,w*j*.642f,neck+(crest?.106f:-.054f));
   tube(p,p-axisX*.045f+axisY*(.09f*j)+axisZ*(crest?.061f:-.064f),.029f,0,m);
  }
  if(f==seal){
   ball(nose+.153f,.071f*j,neck-.024f,.143f,.112f,.09f,cream);
   if(walrus){
    const float l=self.horn/(.42f*k),r=self.male()?1.f:.72f;
    V p=pos(nose+.218f,.126f*j,neck-.023f),q=p+axisX*(.082f*l)-axisZ*(.181f*l);
    if(l>0){tube(p,q,.062f*r,.042f*r,milk);tube(q,q-axisX*(.014f*l)-axisZ*(.212f*l),.043f*r,.006f,milk);}
    if(near)for(int n=0;n<9;n++){
     V a=pos(nose+.242f,.026f*j*n,neck-.024f);
     tube(a,a+axisX*.056f-axisZ*.124f,.012f,.004f,cream);
    }
   }
   if(near)for(int i=-1;i<=1;i++)tube(pos(nose+.261f,.085f*j,neck-.018f),pos(nose+.231f,.325f*j,neck-.057f+i*.049f),.008f,.002f,cream);
  }
  if(gatorJaw){
   ball(nose+.592f,.078f*j,neck+.063f,.04f,.019f,.019f,ink);
   if(near)for(int q=0;q<6;q++){
    float u=.131f+q*.075f,v=j*(.162f-.031f*sq(q*.234f));
    tube(pos(nose+u,v,neck+.017f),pos(nose+u,v,neck-.049f),.024f,.001f,milk);
   }
  }
  if(frills)for(int i=0;i<3;i++){
   V start=pos(nose-.083f,w*.73f*j,neck+.007f);
   V end=pos(nose-.27f+i*.115f,j*(.514f-.027f*i),neck+.042f+.136f*i+.042f*sin1(T*4+i+j));
   tube(start,end,.052f,.027f,m);
   if(!crowdLOD)for(int n=1;n<=4;n++){
    V p=mix(start,end,n*.237f);
    tube(p,p+axisX*.057f+axisZ*.055f,.024f,.006f,m*1.27f);
   }
  }
  if(f==gecko||gatorJaw)ball(nose+.071f,j*w*.72f,neck+.083f,.091f,.081f,.081f,t==70?m:c);
 }
 for(int j=-1;j<=1;j+=2){
  bool raised=f==gecko||gatorJaw;
  V p=pos(nose+(raised?.126f:.145f),w*j*(raised?.863f:.631f),neck+(raised?.091f:.047f));
  if(panther){
   float scan=T*(1.97f+.37f*j)+expression.seed*TAU+j;
   p=p+axisX*(.029f*cos1(scan))+axisZ*(.018f*sin1(scan));
  }
  V iris=f==seal?rgb(0x653f2c):frills||fire?rgb(0x583347):panther?rgb(0xff7d31):rgb(0xe2ad37);
  bool lidless=crest||panther;
  anatomy::eye(p,j,raised?.061f:f==seal?.058f:frills?.046f:.052f,iris,near,lidless&&!foldBody?1:expression.blink,raised&&!fire?.478f:.748f,f==seal?.496f:.636f);
 }
 if(f==seal)ball(nose+.28f,0,neck+.022f,.053f,.081f,.044f,ink);
 if(frills||f==gecko||near&&turtle)for(int j=-1;j<=1;j+=2){
  tube(pos(nose+.215f,0,neck-.033f),pos(nose+.198f,j*.079f,neck-.013f),.008f,.006f,ink);
  if(near&&frills)ball(nose+.162f,j*.164f,neck-.013f,.024f,.044f,.019f,rgb(0xfa747e));
 }
 bonds::neckBand(pos(.235f,0,back),pos(nose,0,neck),k*(f==seal?.234f:.114f),k*w*.731f,k,.5f);
}
for(int j=-1;j<=1;j+=2)for(int i=-1;i<=1;i+=2){
 auto step=footfall(phase,i,j,strideWeight,sm(.62f,1,strideWeight));
 V base=pos(i*.31f,j*width*.61f,back);
 if(marine){
  float stroke=phase*3+(i>0?0.f:-1.26f)+.32f*expression.breath;
  V end=pos(i==1?.066f:-.834f,j*(i==1?.781f:.311f),.124f+(swimming?.159f*sin1(stroke):0));
  if(i==1)end=end+axisX*((leather?.211f:.135f)*cos1(stroke))+axisY*(j*(leather?.22f:.056f));
  if(near){
   V elbow=mix(base,end,.55f)+axisZ*(swimming?.071f*sin1(stroke+.65f):.042f);
   V edge=axisX*(i==1?.244f:.16f);
   anatomy::vane(base,elbow+edge,end,c);
   anatomy::vane(base,end,elbow-edge,c*.84f);
  }else anatomy::feather(base,end,axisX*(i==1?.244f:.16f),c);
  tube(base,end,.103f,.03f,c);oval(end,{.138f,.093f,.038f},c,5);
 }else{
  V knee=pos(i*.19f+step.reach*.22f,j*(width+.103f),back-.027f+step.lift*.53f);
  V foot=pos(i*.356f+step.reach*.48f,j*(width+.163f+.06f*catchWeight),.04f+step.lift);
  if(!swimming&&!foldBody&&d<32)foot.z+=legSupport(foot.x,foot.y,z,k*.11f)-origin.z;
  tube(base,knee,.097f,.066f,c);tube(knee,foot,.071f,.043f,c);
  oval(foot,{.109f,.072f,.044f},c,6);
  if(near)for(int n=-1;n<=1;n++){
   V toe=foot+axisX*(turtle?.108f:.137f)+axisY*(.061f*n)-axisZ*.027f;
   tube(foot,toe,.019f,.008f,turtle?cream:c);
   if(f==gecko&&!fire)oval(toe,{.029f,.024f,.013f},m,5);
  }
 }
}
if(!turtle&&!marine){
 V p=pos(-.37f,0,back);
 for(int i=1;i<=8;i++){
  float u=i/8.f;
  V q=pos(-.37f-u*(gatorJaw?1.21f:.883f),u*(.113f+.084f*strideWeight)*sin1(phase*2.84f-3*u+.67f*expression.breath),back-.13f*u);
  if(t==70)q=pos(-.482f-.32f*u-.194f*sin1(5.65f*u),.035f*sway*u,back+.178f*(1-cos1(5.65f*u)));
  float radius=t==67?.181f:monitor?.114f:panther?.089f:.146f;
  tube(p,q,radius*(1.128f-u),radius*(1.019f-u),i%2&&(f==gecko||t==66)?m:c);
  if(gatorJaw||t==69)for(int j=-1;j<=1;j+=2){
   V a=p+axisY*(.063f*j*(1-u));
   tube(a,a-axisX*.061f+axisZ*(.221f*(1.113f-u)),.037f,0,m);
  }
  if(frills)fin(p,q,q+axisZ*(.232f*(1-u)),m);
  p=q;
 }
}
