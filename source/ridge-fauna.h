// The same local-frame rig serves residents, roaming animals and mounts.
// Dimensions are normalized by the catalogue size. Seat heights match the
// companion back table. Every leg uses the ordinary gait and wound handles.
if(f==badger||f==unicorn||f==dragon){
 const bool burrow=f==badger,horse=f==unicorn,drake=f==dragon;
 anatomy::Expression expression(seed,t);
 float air=drake&&!foldBody?(mounted?1:loft<0?1:sm(.01f,.81f,loft)):0;
 float move=strideWeight*(1-air),stride=move*sin1(phase*6.5f);
 float breath=.009f*expression.breath;
 float back=(burrow?.266f:horse?.84f:.621f)+breath+.014f*stride;
 float turn=(mounted&&drake?-headTurn:headTurn)*.43f;
 V dark=rgb(0x17344e),gold=rgb(0xf6ad37),amber=rgb(0xffdf85),sea=rgb(0x36ced0);
 V violet=rgb(0x895ac5),rose=rgb(0xe5679d),soot=rgb(0x332936);
 float belly=burrow?.194f:horse?.24f:.259f;
 float len=burrow?.54f:horse?.687f:.63f;
 float waist=burrow?.296f:horse?.217f:.189f;
 anatomy::Skin skin(close);
 int n=close?16:8;
 for(int i=0;i<=n;i++){
  float u=2.f*i/n-1,b=root(mx(0,1-sq(u*u)));
  float swell=1+(horse?.14f:drake?.23f:0)*u*u;
  skin.section(pos(len*u,0,back),waist*b*swell,belly*b,[&](float h,bool){
   if(burrow)return h<-.48f?soot:h>.68f?mix(c,m,.32f):h>.11f?c:mix(c,soot,.43f);
   if(horse)return mix(c,m,sat(.09f-h*.29f));
   return h<-.6f?m:h<-.26f?sea*.71f:h<.54f?c:mix(c,dark,.56f);
  });
 }
 if(close&&!drake)sexes::marks(self,t,-len*.62f,back-belly*.8f,len,k,horse?c:soot);
 for(int j=-1;j<=1;j+=2)for(int i=-1;i<=1;i+=2){
  auto step=footfall(phase,i,j,move,sm(.62f,1,move));
  float u=i*len*.584f,v=j*waist*.68f;
  V base=pos(u,v,back-.025f);
  V foot=pos(u+step.reach*(burrow?.51f:1.04f)+i*.086f*catchWeight,v+j*.038f*catchWeight,.052f+step.lift*(burrow?.53f:1));
  if(!foldBody&&air<1&&lod<24)foot.z+=(legSupport(foot.x,foot.y,z,k*.18f)-origin.z)*(1-air);
  V knee=mix(base,foot,.52f)-axisX*(i*(burrow?.051f:.11f)+i*.41f*step.lift);
  if(drake){
   knee=mix(knee,pos(u+i*.06f,j*.248f,back-.17f),air);
   foot=mix(foot,pos(u-.248f,j*.173f,back-.277f),air);
  }
  if(foldBody)care::fold(i,j,base,back,knee,foot);
  V fur=burrow?soot:horse?c:dark;
  float r=burrow?.091f:horse?.088f:.103f;
  if(lod<23)oval(mix(base,knee,.25f),{r*1.46f,r*1.13f,r*1.7f},burrow?soot:c,6);
  care::segment(i,j,0,base,knee);
  tube(base,knee,r,r*.57f,fur);
  care::segment(i,j,1,knee,foot);
  tube(knee,foot,r*.61f,r*(burrow?.73f:.401f),horse?mix(c,m,.43f):fur);
  oval(foot+axisX*.027f,{horse?.077f:.102f,r*.78f,.056f},horse?gold:fur,6);
  if(close&&!horse)for(int q=-1;q<=1;q++){
   V claw=foot+axisY*(q*.04f);
   tube(claw+axisX*.089f,claw+axisX*(burrow&&i>0?.194f:.154f)-axisZ*.034f,.019f,0,amber);
  }
  care::finishLeg();
 }
 if(burrow){
  // Broad silver mantle, contrasting tear patches and long digging claws.
  float h=back+.022f-.103f*feeding+.016f*sin1(phase*3);
  ball(-.522f,.035f*wave,back-.021f,.173f,.096f,.071f,c);
  ball(.474f,turn,h,.271f,.205f,.174f,m);
  ball(.694f,turn,h-.041f,.158f,.108f,.093f,m);
  ball(.832f,turn,h-.03f,.054f,.074f,.051f,ink);
  ball(.462f,turn,h+.164f,.205f,.048f,.023f,milk);
  for(int j=-1;j<=1;j+=2){
   float ear=h+.123f+.017f*expression.twitch(j);
   ball(.396f,turn+.162f*j,ear,.072f,.061f,.087f,soot);
   ball(.434f,turn+.173f*j,ear,.042f,.048f,.061f,m);
   tube(pos(.42f,turn+.122f*j,h+.091f),pos(.754f,turn+.07f*j,h-.032f),.099f,.047f,soot);
   ball(.489f,turn+.187f*j,h-.026f,.123f,.039f,.071f,soot);
   anatomy::eye(pos(.628f,turn+.143f*j,h+.053f),j,.037f,gold,close,expression.blink);
  }
  tag(.318f,back,.217f);
  return;
 }
 if(horse){
  float h=back+.515f-.79f*feeding-.014f*stride;
  V root=pos(.381f,0,back),poll=pos(.612f+.132f*feeding,turn,h);
  V muzzle=poll+axisX*.299f-axisZ*.214f;
  tube(root,poll,.226f,.132f,c);
  oval(poll,{.205f,.139f,.171f},c,8);
  tube(poll,muzzle,.139f,.092f,c);
  oval(muzzle,{.116f,.099f,.084f},mix(milk,rose,.28f),7);
  for(int j=-1;j<=1;j+=2){
   V ear=poll+axisY*(j*.083f);
   V tip=ear-axisX*.054f+axisY*(j*.048f)+axisZ*(.316f+.042f*expression.twitch(j));
   tube(ear+axisZ*.081f,tip,.063f,.006f,c);
   if(close)tube(ear+axisX*.041f+axisZ*.133f,tip,.029f,.002f,rose);
   anatomy::eye(poll+axisX*.108f+axisY*(j*.113f)+axisZ*.033f,j,.04f,violet,close,expression.blink);
   oval(muzzle+axisX*.083f+axisY*(j*.059f)+axisZ*.026f,{.023f,.018f,.015f},soot,5);
  }
  // A spiral raised edge follows the taper of the horn.
  V base=poll+axisX*.13f+axisZ*.132f,tip=base+axisX*.24f+axisZ*.396f;
  tube(base,tip,.055f,0,gold);
  if(close){
   V last=base+axisY*.055f;
   for(int i=1;i<=30;i++){
    float u=i/30.f;
    V point=mix(base,tip,u)+(axisY*cos1(23*u)+(axisX*.859f-axisZ*.516f)*sin1(23*u))*(.055f*(1-u));
    tube(last,point,.012f*(1.04f-u),.01f*(1-u),milk);last=point;
   }
  }
  V locks[]={sea,m,violet,rose,amber};
  for(int n=0;n<7;n++){
   float u=n/6.f;
   V start=mix(poll,root,u)-axisX*(.1f+.047f*u)+axisZ*.119f;
   V mid=start-axisX*.113f+axisY*(.063f*sin1(T*3.4f-3*u));
   V end=mid-axisX*.097f-axisZ*(.178f+.09f*u)+axisY*(.055f*sway);
   tube(start,mid,.103f,.086f,locks[n%5]);tube(mid,end,.086f,0,locks[n%5]);
  }
  for(int i=-2;i<=2;i++){
   V last=pos(-.594f,i*.027f,back+.09f);
   for(int j=1;j<=6;j++){
    float u=j/6.f;
    V point=pos(-.594f-u*(.46f+.264f*move)-.19f*sin1(2.8f*u),i*.043f+.132f*u*sin1(2*T-2*u),
     back+.09f-.715f*u+.057f*i*u+.16f*move*u+.092f*sin1(T*3-5*u)*u);
    tube(last,point,.057f*(1.17f-.6f*u),j==6?0:.058f*(1-.6f*u),locks[i+2]);last=point;
   }
  }
  bonds::neckBand(root,poll,.219f*k,.133f*k,k,.52f);
  return;
 }
 // Four membrane fingers, a folded wrist at rest and a lagging tip
 // transfer the downstroke from the shoulders out to the trailing edge.
 float beat=5.12f*T+expression.seed*TAU;
 float stroke=sin1(beat),tipStroke=sin1(beat-.71f);
 float open=air*(.94f+.057f*tipStroke);
 float pitch=back+.17f;
 for(int j=-1;j<=1;j+=2){
  V shoulder=pos(.294f,j*.13f,pitch);
  V elbow=pos(mix(.11f,.167f,air),j*(.26f+.403f*open),pitch+.127f+air*.194f*stroke);
  V wrist=pos(.29f+.121f*open,j*(.318f+.769f*open),pitch+.331f+air*(.431f*sin1(beat-.22f)-.162f));
  V thumb=wrist+axisX*.143f+axisY*(j*.043f)+axisZ*.045f;
  tube(shoulder,elbow,.105f,.079f,dark);
  tube(elbow,wrist,.079f,.056f,c);
  tube(wrist,thumb,.052f,0,amber);
  V finger[]={
   pos(-.79f+.726f*open,j*(.341f+1.956f*open),pitch+.065f+air*(.147f+.712f*tipStroke)),
   pos(-.798f+.332f*open,j*(.326f+1.488f*open),pitch-.041f+air*(.167f+.603f*tipStroke)),
   pos(-.711f-.087f*open,j*(.317f+1.044f*open),pitch-.154f+air*(.231f+.47f*tipStroke)),
   pos(-.592f-.279f*open,j*(.289f+.518f*open),pitch-.215f+air*(.219f+.272f*tipStroke)),
   pos(-.398f,j*.149f,back-.025f)
  };
  auto panel=anatomy::vane;
  panel(elbow,shoulder,finger[4],c);
  panel(wrist,elbow,finger[4],mix(c,sea,.36f));
  for(int i=0;i<4;i++){
   V base=wrist,q=finger[i],r=finger[i+1];
   V joint=mix(base,q,.53f)+axisZ*(.055f+.034f*stroke)*air;
   V notch=mix(mix(q,r,.5f),base,i==3?.234f:.148f);
   V rim=mix(base,notch,.877f),center=mix(base,rim,.39f)+axisZ*.043f;
   V web=i<2?m:mix(m,sea,.24f*(i-1));
   for(int edgeIndex=0;edgeIndex<2;edgeIndex++){
    V point=edgeIndex?r:q;
    V edge=mix(base,point,.894f);
    panel(base,edge,center,mix(web,c,.36f));
    panel(center,edge,rim,web);
    panel(edge,rim,notch,dark);
    panel(notch,point,edge,dark);
    if(close)panel(edge,mix(edge,rim,.87f),mix(edge,point,.37f),amber);
   }
   tube(wrist,joint,i?.033f:.055f,i?.019f:.034f,dark);
   tube(joint,q,i?.019f:.034f,.005f,dark);
   if(close)tube(q,mix(wrist,q,1.055f),.014f,0,amber);
  }
 }
 // Swept neck with a segmented ventral plate, short crown tines and
 // cheek fins. The narrow central sight line clears the mounted camera.
 float h=back+.403f+.032f*stroke*air-.32f*feeding;
 V chest=pos(.378f,0,back+.058f),throat=pos(.678f,turn*.47f,h-.129f),head=pos(.897f,turn,h);
 V nose=head+axisX*.318f-axisZ*.068f;
 tube(chest,throat,.212f,.154f,c);tube(throat,head,.154f,.131f,c);
 tube(chest-axisZ*.151f,throat-axisZ*.113f,.097f,.071f,m);
 tube(throat-axisZ*.113f,head-axisZ*.113f,.071f,.064f,m);
 oval(head,{.244f,.196f,.181f},c,sides);
 tube(head,nose,.147f,.089f,c);
 oval(nose,{.077f,.106f,.074f},mix(c,sea,.56f),sides);
 V jaw=head-axisZ*.093f;
 tube(jaw,nose-axisZ*.058f,.141f,.089f,dark);
 tube(jaw-axisZ*.054f,nose-axisZ*.111f,.094f,.051f,m);
 for(int j=-1;j<=1;j+=2){
  V base=head+axisY*(.126f*j)+axisZ*.084f;
  V bend=base-axisX*.193f+axisY*(j*.114f)+axisZ*.083f;
  V horn=bend-axisX*.173f+axisY*(j*.016f)+axisZ*.127f;
  tube(base,bend,.068f,.044f,amber);tube(bend,horn,.044f,0,gold);
  if(close)tube(bend,bend+axisY*(.061f*j)+axisZ*.081f,.023f,0,amber);
  V cheek=head+axisY*(.172f*j);
  for(int i=0;i<3;i++){
   V frill=cheek-axisX*(.193f+.044f*i)+axisY*(.142f*j)-axisZ*(.113f-i*.09f);
   fin(cheek-axisZ*.082f,frill,cheek+axisZ*.082f,i==1?gold:sea);
   tube(cheek,frill,.034f,0,dark);
  }
  V eye=cheek+axisX*.113f+axisZ*.042f-axisY*(.027f*j);
  anatomy::eye(eye,j,.054f,gold,close,expression.blink,.496f);
  tube(base,eye+axisX*.054f+axisZ*.039f,.042f,.019f,sea);
  oval(nose+axisX*.036f+axisY*(j*.056f)+axisZ*.049f,{.021f,.016f,.012f},ink,5);
  if(close)for(int i=0;i<3;i++){
   V tooth=mix(jaw,nose-axisZ*.062f,.49f+.191f*i)+axisY*(j*(.116f-.009f*i));
   tube(tooth,tooth-axisZ*.044f,.013f,0,milk);
  }
 }
 // Follow the tail from the pelvis to the split stabilizing fin.
 V last=pos(-.419f,0,back),prev=last;
 int joints=lod<25?14:8;
 for(int i=1;i<=joints;i++){
  float u=i/float(joints),r=.132f*(1-u)+.023f;
  V p=pos(-.419f-1.522f*u,.3f*u*sin1(T*2.29f-u*3.86f),back-.267f*sin1(3.1416f*u)+.133f*u*sin1(beat-3*u));
  tube(last,p,r+.132f/joints,r,i%2?c:mix(c,sea,.22f));
  if(i%2&&i<joints-2)tube(last+axisZ*(r*.76f),last-axisX*.112f+axisZ*(r+.121f-.056f*u),r*.43f,0,m);
  if(i==joints)for(int j=-1;j<=1;j+=2){
   V tip=p+axisY*(j*.231f)+axisX*.011f+axisZ*.027f;
   anatomy::vane(prev,tip,p,m);anatomy::vane(prev,prev+axisX*.095f,tip,dark);
  }
  prev=last;last=p;
 }
 bonds::neckBand(chest,throat,.213f*k,.157f*k,k,.57f);
 return;
}
