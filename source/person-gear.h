// What people carry on their bodies. Straps and packs find the cloth under
// them, so they fit any build. a=0 is ahead and positive to the right.
V cloak(float a,float z,float lift){
 const V o={0,.0f,z},d={sin1(a),cos1(a),0};return o+d*(reach(trunk,trunks,o,d,.13f)+lift);
}
void strap(const V *way,int n,float w,V col,int level){ // way: angle, height, lift
 V p[32],o[32];float ws[32],ts[32];const int many=level>1?4:2;int m=0;
 for(int i=0;i<n-1;i++)for(int k=0;k<many+(i==n-2);k++){
  const V q=mix(way[i],way[i+1],k/float(many));
  p[m]=cloak(q.x,q.y,.004f+q.z);o[m]={sin1(q.x),cos1(q.x),.0f};ws[m]=w;ts[m++]=.0042f;
 }
 lock(p,o,ws,ts,m,col,col,4,Chest);
}
void gear(const Wear &w,int level){
 if(w.gear==None)return;
 const Look &l=w.look;const Joints j=joints(w);const int fine=level>1?12:7;
 const V hide=rgb(l.boots),brass=rgb(l.trim),ink=rgb(0x2a2630);
 const float hips=j.hips.z,top=j.shoulder.z;
 if(w.gear==Spear){ // shoulder plates and a cape
  for(int k=-1;k<=1;k+=2){
   const V c={j.shoulder.x*k*1.04f,j.shoulder.y-.012f,top+.004f};
   int at=np;ball(c,{.080f,.082f,.058f},ink*1.25f,fine,ArmR+(k<0));ball(c+V{.010f*k,0,.018f},{.066f,.070f,.050f},brass,fine,ArmR+(k<0));
   for(;at<np;at++){P[at].bone[1]=Chest;P[at].weight[0]=P[at].weight[1]=127;P[at].weight[2]=1;P[at].bone[2]=Chest;}
  }
  const int n=level>1?12:6,m=level>1?6:3;if(!room((n+1)*(m+1),2*n*m))return;
  const int first=np;
  for(int b=0;b<=m;b++)for(int a=0;a<=n;a++){
   const float s=2.f*a/n-1,v=b/float(m),fold=sin1(a*2.1f);
   const int q=put({s*(.17f+.11f*v),cloak(PI-s*.9f,mx(hips+.02f,top-.02f-.4f*v),.014f).y*(1-v)-.17f*v-.05f*v*v+.014f*v*fold,top+.050f-(top-.18f)*v-.02f*sq(s)*(1-v)},norm(V{s*.4f+.25f*cos1(a*2.1f)*v,-1,.15f}),rgb(0x7a2228)*(1-.12f*v+.09f*fold),Chest);
   P[q].bone[1]=Pelvis;P[q].weight[1]=200*v;P[q].weight[0]=255-P[q].weight[1];
  }
  for(int b=0;b<m;b++)for(int a=0;a<n;a++){const int p=first+b*(n+1)+a,q=p+n+1;join(p,p+1,q+1);join(p,q+1,q);}
 }else if(w.gear==Satchel){ // water bottle, satchel and its strap
  const V front[]={{-.75f,top+.045f,0},{-.42f,top-.10f,0},{.10f,top-.24f,.002f},{.75f,hips+.10f,.004f},{1.25f,hips-.005f,.008f}};
  const V back[]={{-.95f,top+.045f,0},{-2.2f,top-.02f,0},{-2.8f,top-.16f,0},{-3.6f,top-.32f,.002f},{-4.7f,hips-.005f,.008f}};
  strap(front,5,.0125f,hide*1.15f,level);strap(back,5,.0125f,hide*1.15f,level);
  const V c=cloak(1.45f,hips-.02f,.040f)+V{0,0,-.060f};int at=np;
  ball(c,{.034f,.088f,.068f},hide*1.05f,fine,Pelvis);ball(c+V{.007f,0,.022f},{.034f,.092f,.050f},hide*1.35f,fine,Pelvis);
  ball(c+V{.040f,0,-.012f},{.006f,.011f,.011f},rgb(0xe3b04b),6,Pelvis);
  const V p=cloak(-2.0f,hips-.02f,.030f);
  const Turn q[]={{-.080f,.001f,.001f,0,rgb(0x1f8f9c)},{-.080f,.030f,.030f,0,rgb(0x2aa7b5)},{.045f,.031f,.031f,0,rgb(0x2aa7b5)},{.066f,.018f,.018f,0,rgb(0x2aa7b5)},{.066f,.017f,.017f,0,ink},{.086f,.016f,.016f,0,ink},{.087f,.001f,.001f,0,ink}};
  turned(p,{1,0,0},{0,1,0},{0,0,1},q,7,fine,Pelvis);(void)at;
 }else if(w.gear==Binoculars){ // held at the chest on their strap
  const float z=top-.215f,y=cloak(0,z,.050f).y;
  for(int k=-1;k<=1;k+=2){
   const V c={.030f*k,y,z};
   const Turn q[]={{-.050f,.001f,.001f,0,rgb(0x4a5870)},{-.050f,.022f,.022f,0,brass},{-.044f,.023f,.023f,0,brass},{-.044f,.022f,.022f,0,ink},{.004f,.019f,.019f,0,ink},{.010f,.014f,.014f,0,ink*1.3f},{.044f,.015f,.015f,0,ink*1.3f},{.045f,.001f,.001f,0,ink}};
   turned(c,{1,0,0},{0,1,0},{0,0,1},q,8,fine,Chest);
   const V s[]={{.20f*k,z+.05f,.030f},{.40f*k,z+.12f,.004f},{.62f*k,top-.01f,0},{.9f*k,top+.045f,0}};strap(s,4,.0065f,hide*1.2f,level);
  }
  ball({0,y,z},{.014f,.016f,.018f},ink*1.2f,7,Chest);
 }else if(w.gear==Air){ // the pack that holds a suit's air, its box on the chest and the hoses between
  const V white=rgb(l.coat),grey=rgb(l.lining),X={1,0,0},Y={0,1,0},Z={0,0,1};const float y=cloak(PI,top-.16f,0).y,z=cloak(0,top-.24f,.0f).y;
  auto box=[&](V c,V half,V col){
   const int m=16,first=np;if(!room(6*(m+1),10*m))return;
   const float zs[]={-1,-1,-.94f,.94f,1,1},ws[]={0,.93f,1,1,.93f,0};
   for(int r=0;r<6;r++)for(int i=0;i<=m;i++){
    const float g=TAU*(i+.5f)/m,s=sin1(g),k=cos1(g),e=ws[r]/mx(ab(s),ab(k));const float sx=mx(-1,mn(1,s*e*1.08f)),sy=mx(-1,mn(1,k*e*1.08f));
    put(c+X*(half.x*sx)+Y*(half.y*sy)+Z*(half.z*zs[r]),r<2?Z*-1.f:r>3?Z:norm(V{sq(s)*s,sq(k)*k,0}),col*(r<2?.7f:1),Chest);
   }
   for(int r=1;r<6;r++)for(int i=0;i<m;i++){const int p=first+(r-1)*(m+1)+i,q=p+m+1;join(p,p+1,q+1);join(p,q+1,q);}
  };
  const V c={0,y-.115f,top-.165f};
  box(c,{.225f,.115f,.300f},white*.97f);box(c+V{0,-.003f,.375f},{.215f,.095f,.066f},white*.90f);
  box({0,z+.055f,top-.235f},{.115f,.055f,.085f},grey);
  for(int k=-1;k<=1;k+=2){
   const V p[]={V{.215f*k,y-.05f,top-.34f},V{.27f*k,.02f,top-.40f},V{.17f*k,z+.085f,top-.36f},V{.055f*k,z+.030f,top-.275f}};const float r[]={.017f,.017f,.017f,.017f};tube(p,r,4,mix(grey,rgb(0x20242a),.35f),level>1?8:5,Chest);
   const V s[]={{2.6f*k,top+.02f,.010f},{1.8f*k,top+.055f,.010f},{.62f*k,top-.03f,.006f},{.40f*k,top-.17f,.006f}};strap(s,4,.022f,white*.8f,level);
   ball(V{.045f*k,z+.115f,top-.205f},{.014f,.008f,.014f},rgb(k>0?0xb5382e:0x3d6fb0),7,Chest);
  }
 }else if(w.gear==Rope||w.gear==Pack){
  const bool rope=w.gear==Rope;
  const V web=rope?ink:mix(ink,hide,.4f),bag=rope?rgb(0xd9603f):mix(rgb(l.trousers),rgb(l.lining),.28f),pocket=rope?rgb(0xb84c35):bag*.84f,roll=rope?rgb(0x33405c):rgb(l.coat)*.92f;
  for(int k=-1;k<=1;k+=2){
   const V s[]={{2.72f*k,top+.005f,.006f},{2.2f*k,top+.045f,.003f},{1.0f*k,top+.050f,.002f},{.62f*k,top-.045f,.001f},{.66f*k,top-.16f,.001f},{1.15f*k,top-.265f,.001f},{2.2f*k,top-.30f,.003f}};
   strap(s,7,.0160f,web,level);
   const V c=cloak(.62f*k,top-.115f,.008f);ball(c,{.017f,.006f,.010f},brass,6,Chest);
  }
  const float y=cloak(PI,top-.16f,0).y;
  const V X={1,0,0},Y={0,1,0},Z={0,0,1},c={0,y-.066f,top-.175f};
  // A soft box: square rounds from bottom to top.
  const float zs[]={-.190f,-.188f,-.170f,-.05f,.10f,.150f,.168f,.170f},ws[]={.002f,.095f,.118f,.128f,.120f,.105f,.070f,.002f};
  if(room(8*13,16*12)){
   const int n=12,first=np;
   for(int r=0;r<8;r++)for(int i=0;i<=n;i++){
    const float g=TAU*i/n,s=sin1(g),k=cos1(g),e=1/root(root(mx(1e-6f,sq(sq(s))+sq(sq(k)))));
    put(c+X*(ws[r]*s*e)+Y*(ws[r]*.58f*k*e)+Z*zs[r],norm(V{s*sq(s)*2+s*.4f,k*sq(k)*2+k*.4f,(r<2?-3.f:r>5?3.f:.1f*(zs[r]))}),bag*(.90f+.10f*(r>2)),Chest);
   }
   for(int r=1;r<8;r++)for(int i=0;i<n;i++){const int p=first+(r-1)*(n+1)+i,q=p+n+1;join(p,p+1,q+1);join(p,q+1,q);}
  }
  ball(c+V{0,-.070f,-.075f},{.086f,.034f,.078f},pocket,fine,Chest);
  ball(c+V{0,-.103f,-.045f},{.030f,.005f,.006f},brass,6,Chest);
  {const V p[]={c+V{-.135f,-.004f,.200f},c+V{.135f,-.004f,.200f}};const float r[]={.048f,.048f};tube(p,r,2,roll,fine,Chest);
   for(int k=-1;k<=1;k+=2){ball(p[k>0],{.012f,.047f,.047f},brass*.95f,fine,Chest);const V s[]={c+V{.070f*k-.007f,-.004f,.200f},c+V{.070f*k+.007f,-.004f,.200f}};const float g[]={.0505f,.0505f};tube(s,g,2,web,fine,Chest);}}
  if(rope){
   V p[24];float r[24];const int n=level>1?24:12;
   for(int turn=0;turn<2;turn++){for(int i=0;i<n;i++){const float g=TAU*i/(n-1);p[i]=c+V{.088f*sin1(g),-.100f-.012f*turn,.010f+.080f*cos1(g)+.010f*turn};r[i]=.0105f;}
    tube(p,r,n,rgb(turn?0xf2c14e:0xe9e2cf),level>1?6:4,Chest);}
  }else{
   const V b=c+V{.142f,.004f,-.075f};const Turn q[]={{-.080f,.001f,.001f,0,brass},{-.080f,.028f,.028f,0,brass},{.050f,.028f,.028f,0,brass},{.066f,.017f,.017f,0,ink},{.090f,.016f,.016f,0,ink},{.091f,.001f,.001f,0,ink}};turned(b,X,Y,Z,q,6,fine,Chest);
  }
 }
}
// What makes each of the ten outfits: ears and horns, hats and masks, scarves,
// wings and packs. Head places are in head space, the rest on the body.
void costume(const Wear &w,int level){
 const int id=w.costume;const Look &l=w.look;const Joints j=joints(w);const int fine=level>1?12:level?7:5;
 const V cloth=rgb(l.coat),shell=rgb(l.lining),ink=rgb(l.trousers),trim=rgb(l.trim);
 const float top=j.shoulder.z,hips=j.hips.z;const bool face=w.parts&Face;
 const V X={1,0,0},Y={0,1,0},Z={0,0,1};
 auto on=[&](float x,float y,float z){return V{x,y,z}+shift;};
 // A pointed shape: from a, through b, to the tip.
 auto spike=[&](V a,V b,V c,float r,float flat,V col,V tip,int bone,V out){
  const V p[]={a,mix(a,b,.6f),b,mix(b,c,.55f),c},o[]={out,out,out,out,out};const float ws[]={r*.85f,r,r*.86f,r*.5f,r*.04f},ts[]={r*flat*.85f,r*flat,r*flat*.8f,r*flat*.45f,r*.03f};
  lock(p,o,ws,ts,5,col,tip,level>1?8:level?6:4,bone);
 };
 if(face)for(int k=-1;k<=1;k+=2){
  if(id==1||id==5){ // fox and hare
   const bool hare=id==5;const V a=scalp(toward(.95f*k,.92f),-.010f)+shift;
   const V b=a+V{(hare?.014f:.022f)*k,-.012f,hare?.095f:.042f},c=b+V{(hare?.020f:.012f)*k,-.012f,hare?.080f:.052f};
   spike(a,b,c,hare?.026f:.036f,.42f,ink,ink,Head,{0,1,.1f});
   spike(a+V{0,.0105f,.006f},b+V{0,.0085f,0},c+V{0,.002f,-.014f},hare?.017f:.024f,.40f,shell,hare?shell:trim,Head,{0,1,.1f});
  }else if(id==4){ // antlers
   const V a=scalp(toward(1.2f*k,1.0f),-.006f)+shift,b=a+V{.060f*k,-.010f,.060f},c=b+V{.022f*k,-.004f,.080f};
   const V bark=rgb(0x75422a);const V p[]={a,mix(a,b,.5f)+V{.008f*k,0,-.006f},b,mix(b,c,.5f)+V{.010f*k,0,0},c};const float r[]={.0125f,.0115f,.0100f,.0078f,.0015f};
   tube(p,r,5,bark*1.25f,level>1?8:5,Head);
   for(int i=0;i<3;i++){const V o=i<2?mix(a,b,.45f+.5f*i):mix(b,c,.45f),e=o+V{(i==1?.040f:.006f)*k,.020f,.050f-.010f*i};const V q[]={o,mix(o,e,.5f)+V{.004f*k,.004f,-.004f},e};const float s[]={.0085f,.0065f,.001f};tube(q,s,3,mix(bark*1.25f,trim,.5f),level>1?6:4,Head);}
  }else if(id==9||id==3){ // ember horns, and small crystal ones
   const bool ember=id==9;const V a=scalp(toward(.80f*k,1.02f),-.006f)+shift,b=a+V{.040f*k,-.012f,ember?.040f:.030f},c=b+V{(ember?-.004f:.016f)*k,.004f,ember?.075f:.050f};
   spike(a,b,c,ember?.019f:.014f,.95f,ember?ink:trim,trim,Head,Y);
  }
  if(id==2||id==6||id==10){ // headphones
   const V c=scalp(norm(V{float(k),-.10f,-.24f}),-.006f)+shift;const V o=X*float(k);
   const Turn q[]={{0,.028f,.033f,0,ink},{.018f,.030f,.035f,0,ink},{.018f,.027f,.032f,0,shell},{.026f,.024f,.028f,0,shell},{.027f,.016f,.019f,0,trim},{.027f,.0003f,.0003f,0,trim}};
   turned(c,Y,Z,o,q,6,fine,Head);
  }
 }
 if(face&&(id==2||id==6||id==10)){
  V p[13],o[13];float ws[13],ts[13];const int n=level>1?12:6;
  for(int i=0;i<=n;i++){const float g=PI*(i/float(n))-PI*.5f;o[i]={sin1(g),0,cos1(g)};p[i]=scalp(norm(V{sin1(g),-.05f,cos1(g)+.05f}),id==6?.022f:.012f)+shift;ws[i]=.0085f;ts[i]=.0045f;}
  lock(p,o,ws,ts,n+1,ink,ink,level>1?6:4,Head);
 }
 if(face&&(id==2||id==8||id==9)){ // a mask over nose and mouth
  const int n=level>1?12:6,m=4;
  if(room((n+1)*(m+1),2*n*m)){
   const int first=np;
   for(int b=0;b<=m;b++)for(int a=0;a<=n;a++){
    const float s=2.f*a/n-1,v=b/float(m),g=s*1.30f;
    const float z=mix(-.024f-.012f*sq(s),-.105f+.040f*sq(s),v);const V d={sin1(g),cos1(g),0},o={0,.012f,z};
    const float r=reach(skull,skulls,o,d,.08f);
    const V n_=norm(V{d.x,d.y,.25f-.6f*v});put(o+d*(r+.006f+.010f*bump(s,.32f)*bump(v-.35f,.5f))+shift,n_,v<.15f||v>.95f?trim:mix(ink,shell,.10f+.12f*(1-ab(s))),Head);
   }
   for(int b=0;b<m;b++)for(int a=0;a<n;a++){const int p=first+b*(n+1)+a,q=p+n+1;join(p,q,q+1);join(p,q+1,p+1);}
  }
 }
 if(face&&id==7){ // a traveller's wide hat
  Wear h=w;h.look.hat=people::Brim;h.look.lining=0x78452d;hat(h,level);
 }
 if(face&&id==10){Wear h=w;h.look.hat=people::Cap;h.look.lining=l.coat;hat(h,level);
  for(int k=-1;k<=1&&level;k+=2){ // wide eyes on top
   const V c=scalp(toward(.62f*k,1.0f),.022f)+shift;ball(c,{.021f,.021f,.023f},shell,fine,Head);ball(c+V{.002f*k,.013f,.004f},{.015f,.010f,.016f},ink,fine,Head);ball(c+V{.002f*k,.0215f,.009f},{.004f,.003f,.005f},trim*1.3f,5,Head);
  }
 }
 if(!level)return;
 if(id==1||id==4||id==7||id==10){ // a scarf, with its end down the back
  const V col=id==7?rgb(0xc44237):shell;V p[17];float r[17];const int n=level>1?16:8;
  for(int ring=0;ring<2;ring++){
   for(int i=0;i<=n;i++){const float g=TAU*i/n;p[i]=V{(.078f-.006f*ring)*sin1(g),j.neck.y-.006f+(.084f-.006f*ring)*cos1(g),j.neck.z-.030f-.020f*cos1(g)+.026f*ring+.004f*sin1(3*g)};r[i]=.0225f-.003f*ring;}
   tube(p,r,n+1,col*(1-.08f*ring),level>1?8:5,Chest);
  }
  for(int k=0;k<2;k++){
   const V a={.020f*k-.01f,j.neck.y-.090f,j.neck.z-.030f},o[]={{0,-1,.1f},{0,-1,.1f},{0,-1,0},{0,-1,0},{0,-1,0}};const float y=cloak(PI,top-.15f,.016f).y;
   const V q[]={a,{.030f*k,y-.006f,top-.03f},{.050f*k+.010f,y-.010f,top-.15f},{.060f*k+.014f,y-.020f,top-.27f},{.075f*k+.016f,y-.035f,top-.36f+.05f*k}};const float ws[]={.022f,.034f,.038f,.040f,.036f},ts[]={.012f,.010f,.008f,.007f,.005f};
   const int at=np;lock(q,o,ws,ts,5,col,k?cloth:col*.86f,level>1?8:5,Chest);
   for(int i=at;i<np;i++)if(P[i].at.z<top-.2f){P[i].bone[1]=Pelvis;P[i].weight[1]=110;P[i].weight[0]=145;}
  }
 }
 // A slim pack with a glowing core. Wings, tanks or a tail hang from it.
 const float y=cloak(PI,top-.13f,0).y;const V c={0,y-.022f,top-.13f};
 const Turn pack[]={{-.13f,.001f,.001f,0,ink},{-.13f,.066f,.026f,0,ink},{-.10f,.086f,.036f,0,ink},{-.09f,.086f,.036f,0,shell},{.05f,.094f,.038f,0,shell},{.06f,.094f,.038f,0,ink},{.10f,.080f,.030f,0,ink},{.10f,.001f,.001f,0,ink}};
 turned(c,X,Y,Z,pack,8,fine,Chest);
 ball(c+V{0,-.036f,-.015f},{.030f,.010f,.030f},trim,fine,Chest);ball(c+V{0,-.043f,-.015f},{.017f,.007f,.017f},mix(trim,rgb(0xffffff),.7f)*1.2f,fine,Chest);
 for(int k=-1;k<=1;k+=2){
  const V root=c+V{.055f*k,-.020f,.03f};
  if(id==3||id==8||id==9){ // crystal wings
   for(int i=0;i<3;i++){
    const float far=(id==3?.46f:.30f)-.07f*i;const V a=root-Z*(.045f*i),b=a+V{far*.52f*k,-.09f-.02f*i,.16f-.13f*i},t=a+V{far*k,-.14f-.02f*i,.25f-.21f*i};
    spike(a,b,t,.048f-.006f*i,.22f,cloth,i==1?trim:shell,Chest,norm(V{-.25f*k,1,.15f}));
   }
  }else if(id==2||id==6){ // cylinders
   const V a=c+V{.062f*k,-.034f,-.02f};const Turn q[]={{-.175f,.001f,.001f,0,trim},{-.175f,.026f,.026f,0,trim},{-.135f,.040f,.040f,0,trim},{-.135f,.041f,.041f,0,shell},{.055f,.041f,.041f,0,shell},{.055f,.043f,.043f,0,ink},{.085f,.043f,.043f,0,ink},{.112f,.026f,.026f,0,ink},{.118f,.001f,.001f,0,ink}};
   turned(a,X,Y,Z,q,9,fine,Chest);
  }else{ // a short split cape
   const int n=5,m=level>1?6:3;if(!room((n+1)*(m+1),2*n*m))return;
   const int first=np;
   for(int b=0;b<=m;b++)for(int a=0;a<=n;a++){
    const float s=a/float(n),v=b/float(m),z=mix(top-.03f,hips-.20f-.06f*s,v);
    const int q=put({k*mix(.012f+.13f*s,.030f+.20f*s,v),cloak(PI,mx(hips+.05f,mix(top-.03f,hips-.1f,v)),.016f).y*(1-.10f*s)-.055f*v-.05f*v*v+.030f*sq(s)*(1-v)+.008f*v*sin1(a*2.3f),z},norm(V{.35f*k*s+.2f*cos1(a*2.3f)*v,-1,.12f}),v>.96f?trim:cloth*(1-.10f*v+.06f*sin1(a*2.3f)),Chest);
    P[q].bone[1]=Pelvis;P[q].weight[1]=210*sm(.15f,.8f,v);P[q].weight[0]=255-P[q].weight[1];
   }
   for(int b=0;b<m;b++)for(int a=0;a<n;a++){const int p=first+b*(n+1)+a,q=p+n+1;join(p,p+1,q+1);join(p,q+1,q);}
  }
 }
}
