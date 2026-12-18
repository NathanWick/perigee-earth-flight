namespace grove {
// Query the actual forest cache. Return the nearest trunk within reach,
// scoring the view direction but ignoring the pitch of the camera.
// Filter a landing candidate against actual trunk footprints, including
// the two seasonal trees. No terrain edits or effects during probes.
API(treeSpan) int treeSpan(float x,float y,float yaw){
 float sy=sin1(yaw),cy=cos1(yaw);
 auto obstruct=[&](Fir p){
  float dx=p.x-x,dy=p.y-y;
  if(dx*dx+dy*dy>84||gone(p.x,p.y)||modified(fl(p.x),fl(p.y)))return false;
  float r=dx*cy-dy*sy,t=dx*sy+dy*cy;
  if(sq(r/2.6f)+sq((t-.25f)/6.f)>=1&&sq(r/8.1f)+sq((t+2.12f)/2.81f)>=1)return false;
  contactCell[0]=fl(p.x);contactCell[1]=fl(p.y);contactCell[3]=-3;
  return true;
 };
 if(ab(x)<65&&ab(y)<90){
  for(auto p:trees)if(obstruct(p))return 1;
  if(!params[131]&&(obstruct({-6.18f,11.8f,7.42f})||obstruct({6.18f,11.8f,7.42f})))return 1;
 }
 for(int j=fl((y-10)/19);j<=fl((y+10)/19);j++)
 for(int i=fl((x-10)/19);i<=fl((x+10)/19);i++){
  Fir p;if(firAt(i,j,p)&&obstruct(p))return 1;
 }
 return 0;
}
API(findTree) int findTree(float x,float y,float angle,float feet,int festive){
 float best=1e6f;
 auto check=[&](Fir p,U id){
  float u=p.x-x,v=p.y-y,d2=u*u+v*v;
  if(d2>5.f*5.f||gone(p.x,p.y)||modified(fl(p.x),fl(p.y)))return;
  float z=terrainZ(p.x,p.y);
  if(ab(feet-z)>2.4f)return;
  auto biome=habitat(p.x,p.y);
  if(biome.kind==1&&biome.w>rand1(id+72))return;
  float d=root(d2),f=(u*sin1(angle)+v*cos1(angle))/mx(.01f,d);
  float score=d+(1-f)*7+(d>3.2f&&f<.94f?1.6f:0);
  if(score>=best)return;
  for(int i=1;i<6;i++){
   float a=x+u*(i/6.f),b=y+v*(i/6.f);
   if(modified(fl(a),fl(b))&&elevation(a,b)>feet+.8f)return;
  }
  best=score;params[162]=p.x;params[163]=p.y;params[164]=p.h;params[165]=id&65535;
  params[166]=id>>16;params[167]=f;params[168]=d;
 };
 if(festive){check({-6.18f,11.8f,7.42f},12);check({6.18f,11.8f,7.42f},24);}
 int n=0;for(auto t:trees)check(t,hash(n++*991));
 int a=fl(x/19),b=fl(y/19);
 for(int i=a-1;i<=a+1;i++)for(int j=b-1;j<=b+1;j++){
  Fir t;if(firAt(i,j,t))check(t,seed(i,j));
 }
 return best<1e5f;
}
void timber(V a,V b,float r){
 V u=norm(b-a);
 rod(a,b,r,r*.97f,rgb(0x673822),9);
 for(int i=-1;i<=1;i+=2){
  V end=i<0?a:b;
  rod(end,end+u*(i*.003f),r*.95f,0,rgb(0xe7aa61),10);
  rod(end+u*(i*.004f),end+u*(i*.007f),r*.64f,0,rgb(0xb87540),9);
  rod(end+u*(i*.008f),end+u*(i*.011f),r*.46f,0,rgb(0xffc277),8);
 }
}
void stump(float x,float y,float height,float d){
 if(d>120)return;
 float z=terrainZ(x,y);
 fade=fog(d);
 timber({x,y,z-.12f},{x,y,z+.38f},height*.024f);
}
void treeAction(float *guest=nullptr){
 if(!params[188]||h>50)return;
 float x=params[183],y=params[184],ht=params[185],z=terrainZ(x,y),t=params[187];
 if(sq(x-X)+sq(y-Y)>100*100)return;
 U id=U(params[186])+(U(params[169])<<16);
 bool falling=params[188]==2;
 V axis={cos1(params[189]),sin1(params[189]),0},side={axis.y,-axis.x,0};
 V rootPoint={x,y,z+.36f};
 float radius=ht*.022f;
 if(!falling||t<1.46f){
  float q=sat(t/1.32f);
  float angle=falling?1.502f*q*q-.048f*sm(1.32f,1.44f,t):.038f*sin1(30*t)*sq(1-sat(t/.6f));
  sine=sin1(angle);cosine=cos1(angle);pivot=rootPoint;dir=axis;
  bend=true;pineModel(x,y,ht,id,z);bend=false;
 }
 if(shadowPass)return;
 space(rootPoint,0,1,0);
 if(t<.59f)for(int i=0;i<12;i++){
  V p=rootPoint-axis*(radius+t*(.5f+rand1(i+5)*2))+side*((rand1(i+2)-.5f)*t*5);
  p.z+=.72f+t*(1+rand1(i+30)*2.5f)-4.91f*t*t;
  if(p.z>z)rod(p,p+side*.068f,.023f,.007f,rgb(0xf2b66e),3);
 }
 if(!falling||t<1.46f)return;
 float a=t-1.46f,r=mn(.25f,radius);
 if(r<=.001f)return;
 int n=int(params[190]);float len=(ht-.7f)/mx(1,n);
 for(int i=0;i<n;i++){
  float k=sm(0,.57f,a);
  V c=rootPoint+axis*((i+.5f)*len+.25f*k*i)+side*(k*(rand1(i+6)-.5f)*2);
  float ground=terrainZ(c.x,c.y)+r;
  c.z=mix(rootPoint.z+.064f*(i+.5f)*len,ground,k)+.31f*ab(sin1(10*a))*sq(1-sat(a/1.22f));
  V v=norm(axis+side*((rand1(i+14)-.5f)*k*.57f));
  V b=c-v*(len*.467f),e=c+v*(len*.467f);
  b.z+=k*(terrainZ(b.x,b.y)+r-ground);e.z+=k*(terrainZ(e.x,e.y)+r-ground);
  // Keep each log solid through the bounce, then lift, turn and tuck
  // it under the right arm. The log leaves the frame before retirement.
  float u=sat((a-.80f-.36f*i/mx(1,n-1))/.72f);
  if(u>=1)continue;
  if(u>0){
   float pull=sm(0,.78f,u),pack=sm(.69f,1,u);
   float depth=1.24f-.33f*pack;
   V grip=eye+front*depth+right*(mn(.91f,aspect)*depth*(.37f+.17f*pack))
         -up*(viewScale*depth*(.34f+1.55f*pack));
   if(guest)grip={guest[10],guest[11],guest[12]+1.16f};
   V mid=mix((b+e)*.5f,grip,pull);
   mid.z+=sin1(PI*mn(1,u/.78f))*mn(1.84f,.53f+.105f*len*(i+1));
   V arm=right*(mn(.31f,aspect*.53f)*depth)+up*.071f+front*.036f;
   // Turn a solid section at a constant aspect ratio, even if its
   // original axis happens to point back along the forearm.
   V start=(e-b)*.5f;
   float from=root(dot(start,start)),to=root(dot(arm,arm));
   V turn=mix(start*(1/from),arm*(1/to),pull);
   if(dot(start,arm)<-.8f*from*to)turn=turn+up*(sin1(PI*pull)*.65f);
   V half=norm(turn)*mix(from,to,pull);
   b=mid-half;e=mid+half;
   timber(b,e,mix(r,.085f,pull));
  }else timber(b,e,r);
 }
}
void action(){
 treeAction();
 if(!params[255])return;
 float copy[10];memcpy(copy,params+183,9*sizeof(float));copy[9]=params[169];
 for(int j=0;j<int(params[255]);j++){
  float *guest=falls[j];memcpy(params+183,guest,9*sizeof(float));params[169]=guest[9];
  treeAction(guest);
 }
 memcpy(params+183,copy,9*sizeof(float));params[169]=copy[9];
}
void flame(V p,float size,float seedValue){
 int start=count;
 // Small tongues of flame and drifting embers remain lit after dusk.
 for(int i=0;i<11;i++){
  float a=i*2.4f+seedValue,s=.3f*root(i/11.f);
  V b=p+V{s*sin1(a),s*cos1(a),0}*size;
  float flick=sin1(T*8.4f+2*a)*.10f+sin1(T*15+a)*.055f;
  V tip=p+V{.06f*sin1(T*4+i)+s*sin1(a),.085f*cos1(T*5+i),.98f-1.55f*s+flick}*size;
  V m=mix(b,tip,.62f)+V{.07f*sin1(T*8+a),.03f,0}*size;
  rod(b,m,.175f*size,.091f*size,rgb(i%2?0xffb321:0xff6520)*1.75f,5);
  rod(m,tip,.093f*size,.002f,rgb(0xff4714)*1.62f,5);
  rod(b,mix(b,m,.68f),.182f*size,.078f*size,rgb(0xffdf63)*1.6f,5);
 }
 for(int i=0;i<15;i++){
  float t=T*(.5f+rand1(i)*.39f)+rand1(i+33);t-=fl(t);
  V c=p+V{.24f*sin1(i*7+t*3)+.19f*t,.26f*cos1(i*3+t*5),.18f+t*1.58f}*size;
  rod(c,c+V{.009f,0,.055f}*size,size*.017f*(1-t),.001f,rgb(0xffab42)*1.65f,3);
 }
 for(int j=start;j<count;j++)verts[j].c=(verts[j].c&0xffffff)|0x40000000;
}
void fires(){
 for(int j=0;j<int(params[192])&&j<4;j++){
  auto v=params+193+4*j;
  if(v[3]<0)continue; // Steady exhibit lamp shares the light list only.
  V c={v[0],v[1],v[2]};
  float d=root(dot(c-eye,c-eye));if(!visible(c,2))continue;
  space(c,0,1,d);
  for(int i=0;i<12;i++){
   float a=i*TAU/12;
   oval(pos(.65f*sin1(a),.65f*cos1(a),.08f),{.185f,.184f,.13f+.05f*rand1(i)},rgb(0x64616a)*(.63f+.58f*rand1(i+25)),5);
  }
  for(int j=0;j<3;j++)for(int side=-1;side<=1;side+=2){
   V a=j%2?V{1,0,0}:V{0,1,0},p=pos(0,0,.09f+.12f*j)+V{a.y,a.x,0}*(side*.19f);
   timber(p-a*.43f,p+a*.43f,.087f);
  }
  flame(pos(0,0,.34f),1,c.x);
 }
}
void hands(){
 if(!params[128]||(!params[180]&&!params[182]&&!params[248]))return;
 LocalRig tile;modelTail=cameraTail;
 auto at=[](float a,float b,float depth){
  return (eye-modelTile)+front*depth+right*(a*depth*mn(aspect,.96f))+up*(b*depth*viewScale);
 };
 float bob=.014f*sin1(T*2)+.026f*sat(params[129]*.28f)*sin1(T*9);
 space(eye,0,1,0);
 auto glove=[&](V hand,V wrist){
  rod(wrist,hand,.073f,.049f,rgb(0x274456),9);
  rod(mix(wrist,hand,.75f),hand,.059f,.052f,rgb(0xac5827),10);
  oval(hand,{.053f,.054f,.061f},rgb(0x633a27),8);
  for(int i=0;i<4;i++){
   V q=hand+up*(.012f*(i-1.5f))-front*.029f;
   rod(q-right*.023f,q+right*.023f,.012f,.012f,rgb(0xa46b40),7);
  }
 };
 if(params[248]==5&&params[254]){modelTail={};return;}
 if(params[180]){
  V g=at(-.59f,-.81f+bob,.44f),p=at(-.68f,-.02f+bob,.55f);
  rod(g+(g-p)*.34f,p,.022f,.027f,rgb(0x96542a),7);
  for(int i=0;i<6;i++)rod(mix(g,p,.68f+i*.05f),mix(g,p,.73f+i*.05f),.037f+i*.004f,.039f+i*.004f,rgb(i%2?0x4b3427:0xc8762e),9);
  glove(g,at(-.76f,-1.46f,.29f));
  flame(p,.16f,0);
 }
 if(params[248]==5){
  const float kick=params[249];
  V g=at(.57f,-.93f+bob,.48f)-front*(.058f*kick),tip=at(.184f,-.182f+bob*.53f+kick*.225f,1.73f);
  V axis=norm(tip-g),side=norm(cross(axis,up)),top=norm(cross(side,axis));
  auto part=[&](float a,float b,float radius,V col,int n=8){rod(g+axis*a,g+axis*b,radius,radius,col,n);};
  V body=rgb(0x263747),bright=rgb(0xc38d55),dark=rgb(0x0e1825);
  part(-.32f,.51f,.086f,body);part(.51f,1.18f,.027f,dark);
  for(int j=0;j<13;j++)part(.34f+j*.041f,.363f+j*.041f,.059f,j%3?body:bright);
  part(1.16f,1.31f,.049f,body);part(1.27f,1.29f,.053f,bright);
  rod(g+axis*.18f,g+axis*.119f-top*.239f,.068f,.057f,dark,4);
  V mount=g+top*.119f;
  rod(mount,mount+axis*.451f,.052f,.058f,dark,10);
  for(int i=0;i<2;i++){
   V p=mount+axis*(i*.345f);
   rod(p,p+axis*.094f,.074f,.077f,body,12);rod(p,p+axis*.016f,.079f,.079f,bright,12);
  }
  rod(mount,mount-axis*.012f,.07f,0,rgb(0x1b7080),12);
  rod(mount+axis*.21f,mount+axis*.21f+top*.09f,.046f,.038f,body,10);
  glove(g+axis*.54f-side*.051f-top*.061f,at(-.12f,-1.52f,.41f));
  glove(g-top*.09f,at(.86f,-1.49f,.32f));
 }else if(params[248]==2){
  float t=params[249],sweep=sm(.14f,.54f,t)*(1-sm(.54f,1,t)),wind=sm(0,.16f,t)*(1-sm(.16f,.36f,t));
  V g=at(.49f+.14f*wind-.63f*sweep,-.82f+bob+.51f*sweep,.51f+.19f*sweep);
  V tip=at(.73f+.27f*wind-1.55f*sweep,.54f+bob+.36f*wind-.48f*sweep,1.14f);
  V u=norm(tip-g),side=norm(cross(u,front)),v=norm(cross(u,side));
  V base=g+u*.145f,neck=mix(base,tip,.76f),gold=rgb(0xecac48);
  rod(g-u*.15f,base,.024f,.025f,rgb(0x392837),8);
  rod(base-side*.124f,base+side*.124f,.021f,.021f,gold,6);
  oval(g-u*.145f,{.036f,.036f,.036f},gold,6);
  for(int j=-1;j<=1;j+=2)for(int k=-1;k<=1;k+=2){
   V a=base+side*(.043f*j),b=neck+side*(.031f*j),c=base+v*(.017f*k),d=neck+v*(.012f*k);
   U color=pack(rgb(j<0?0x71a1bd:0xe0f8ff));
   face(a,b,c,color);face(b,d,c,color);face(d,b,tip,color);
  }
  rod(base+v*.018f,neck+v*.014f,.005f,.002f,rgb(0x6afff4),5);
  glove(g,at(.72f-.63f*sweep,-1.3f,.35f));
 }else if(params[248]==3){
  V p=at(.61f,-.65f+bob,.55f);
  oval(p,{.098f,.076f,.123f},rgb(params[250]?0x45cedf:0x889cab),9);
  rod(p+up*.085f,p+up*.15f,.053f,.039f,rgb(0xbb833c),8);
  glove(p-up*.062f,at(.76f,-1.42f,.39f));
 }else if(params[182]){
  float t=params[181],lift=sm(0,.27f,t)*(1-sm(.27f,.48f,t)),chop=sm(.28f,.49f,t)*(1-sm(.49f,.99f,t));
  V g=at(.56f-.29f*chop,-.87f+bob+.19f*lift,.46f+.21f*chop);
  V p=at(.67f+.1f*lift-.54f*chop,.07f+.5f*lift-.46f*chop+bob,.73f+.28f*chop);
  V u=norm(p-g),d=norm(cross(u,front));
  rod(g-u*.14f,p+u*.05f,.021f,.027f,rgb(0xc28245),9);
  rod(g-u*.12f,g+u*.11f,.026f,.026f,rgb(0x503126),9);
  V n=norm(cross(u,d));
  auto block=[&](float x,float y,float h1,float h2,V color){
   for(int j=-1;j<=1;j+=2){
    V a=p+d*x-u*h1+n*(j*.027f),b=p+d*x+u*h1+n*(j*.027f);
    V c=p+d*y-u*h2+n*(j*.014f),e=p+d*y+u*h2+n*(j*.014f);
    surface(a,b,c,color);surface(c,b,e,color);
    V f=p+d*x+u*(j*h1),q=p+d*y+u*(j*h2);
    surface(f-n*.027f,f+n*.027f,q-n*.014f,color);surface(q-n*.014f,f+n*.027f,q+n*.014f,color);
   }
  };
  block(-.067f,.047f,.052f,.056f,rgb(0x395167));
  block(.047f,.129f,.056f,.081f,rgb(0x627c8c));
  block(.129f,.155f,.081f,.083f,rgb(0xe4eff0));
  glove(g,at(.78f,-1.47f,.31f));
 }
 modelTail={};
}
}
