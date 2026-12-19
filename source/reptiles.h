// Shells, sprawled limbs, scutes and flippers.
bool turtle=f==seaTurtle||f==tortoise,marine=f==seaTurtle||f==seal,walrus=t==134;
bool gatorJaw=f==gator,frills=f==axolotl,near=d<11&&!crowdLOD;
float back=(turtle?.259f:f==seal?.306f:.194f)+.007f*sin1(T*2+phase);
float neck=back+(f==seal?.146f:turtle?.082f:.046f)-feeding*.062f;
float nose=turtle?.601f:gatorJaw?.489f:.521f;
float width=turtle?.416f:f==seal?.331f:gatorJaw?.236f:.177f;
V cream=rgb(0xfee6b2);
ball(0,0,back,f==seal?.695f:.564f,width,turtle?(marine?.196f:.349f):f==seal?.314f:.158f,c);
ball(.026f,0,back-.095f,.502f,width*.934f,turtle?.11f:f==seal?.207f:.077f,turtle?m:mix(c,milk,.47f));
if(turtle){
 float lift=marine?.195f:.349f;
 for(int i=-1;i<=1;i++){
  float u=i*.249f;
  for(int j=-1;j<=1;j++){
   float v=j*.218f;
   float b=lift*root(mx(.02f,1-sq(u/.574f)-sq(v/.44f)));
   ball(u,v,back+b*.83f,.151f,.139f,lift*.236f,mix(c,m,i==0||j==0?.46f:.233f));
  }
 }
}else if(gatorJaw||t==69||t==72||t==70){
 for(int i=0;i<11;i++){
  float u=.343f-i*.084f;
  V ridge=pos(u,0,back+.124f-.065f*sq(u/.535f));
  tube(ridge,ridge-axisX*.04f+axisZ*(gatorJaw?.086f:.153f),.055f,.003f,m);
 }
}else if(!crowdLOD)for(int i=0;i<9;i++){
 float u=i*.084f-.358f;
 float v=width*.575f*sin1(i*3.9f);
 float hgt=(f==seal?.31f:.154f)*root(mx(.05f,1-sq(u/.59f)-sq(v/width)));
 ball(u,v,back+hgt*.91f,.052f,.05f,.027f,m);
}
{
 auto look=encounter::gaze(x,y,a,seed);
 encounter::Neck pose(.21f,foldBody?0:look.angle*.62f);
 float w=frills?.281f:f==seal?.255f:turtle?.146f:.195f;
 tube(pos(.235f,0,back),pos(nose,0,neck),f==seal?.234f:.114f,w*.731f,c);
 ball(nose,0,neck,.204f,w,f==seal?.211f:.145f,c);
 ball(nose+.051f,0,neck-.051f,.161f,w*.94f,.096f,mix(c,milk,.48f));
 if(gatorJaw){
  ball(nose+.273f,0,neck-.071f,.423f,.164f,.064f,m);
  ball(nose+.277f,0,neck-.017f,.424f,.167f,.034f,ink);
  ball(nose+.272f,0,neck+.019f,.427f,.175f,.067f,c);
 }
 for(int j=-1;j<=1;j+=2){
  if(f==seal){
   ball(nose+.153f,.071f*j,neck-.024f,.143f,.112f,.09f,cream);
   if(walrus)tube(pos(nose+.211f,.123f*j,neck-.04f),pos(nose+.253f,.153f*j,neck-.37f),.049f,.009f,milk);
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
   V end=pos(nose-.27f+i*.115f,j*(.514f-.027f*i),neck+.042f+.136f*i);
   tube(start,end,.052f,.027f,m);
   if(!crowdLOD)for(int n=1;n<=4;n++){
    V p=mix(start,end,n*.237f);
    tube(p,p+axisX*.057f+axisZ*.055f,.024f,.006f,m*1.27f);
   }
  }
  if(f==gecko||gatorJaw)ball(nose+.071f,j*w*.72f,neck+.083f,.091f,.081f,.081f,t==70?m:c);
 }
 eyes(nose+(f==gecko||gatorJaw?.126f:.145f),w*(gatorJaw||f==gecko?.863f:.631f),neck+(f==gecko||gatorJaw?.091f:.047f),f==gecko?.062f:frills?.033f:.047f);
 if(f==seal)ball(nose+.28f,0,neck+.022f,.053f,.081f,.044f,ink);
 if(frills||f==gecko)for(int j=-1;j<=1;j+=2)tube(pos(nose+.212f,0,neck-.033f),pos(nose+.198f,j*.079f,neck-.013f),.008f,.006f,ink);
 tag(nose-.051f,neck-.03f,w*1.01f);
}
for(int j=-1;j<=1;j+=2)for(int i=-1;i<=1;i+=2){
 auto step=footfall(phase,i,j,strideWeight,sm(.62f,1,strideWeight));
 V base=pos(i*.31f,j*width*.61f,back);
 if(marine){
  V end=pos(i==1?.066f:-.834f,j*(i==1?.781f:.311f),.124f+(swimming?.135f*wave:0));
  fin(base+axisX*.14f,end,base-axisX*.173f,c);
  tube(base,end,.103f,.03f,c);oval(end,{.138f,.093f,.038f},c,5);
 }else{
  V knee=pos(i*.19f,j*(width+.103f),back-.027f);
  V foot=pos(i*.356f+step.reach*.48f,j*(width+.163f),.04f+step.lift);
  tube(base,knee,.097f,.066f,c);tube(knee,foot,.071f,.043f,c);
  oval(foot,{.109f,.072f,.044f},c,6);
  if(!turtle&&near)for(int n=-1;n<=1;n++)tube(foot,foot+axisX*.121f+axisY*(.06f*n)-axisZ*.027f,.019f,.009f,c);
 }
}
if(!turtle&&!marine){
 V p=pos(-.37f,0,back);
 for(int i=1;i<=8;i++){
  float u=i/8.f;
  V q=pos(-.37f-u*(gatorJaw?1.21f:.883f),u*.186f*sin1(phase*2.84f+3*u),back-.13f*u);
  if(t==70)q=pos(-.482f-.32f*u-.194f*sin1(5.65f*u),.035f*sway*u,back+.178f*(1-cos1(5.65f*u)));
  tube(p,q,.146f*(1.128f-u),.146f*(1.019f-u),i%2&&f==gecko?m:c);
  if(frills)fin(p,q,q+axisZ*(.232f*(1-u)),m);
  p=q;
 }
}
