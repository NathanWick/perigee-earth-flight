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
 float z=d<70?groundAt(x,y):terrainZ(x,y);
 fade=fog(d);
 auto *mark=d<50?findMark(fl(x),fl(y),false):nullptr;
 float radius=.02227f*height;
 V center={x,y,z+kerf};
 if(!mark){timber({x,y,z-.15f},center,radius*.94f);return;}
 V prev[4];
 for(int i=0;i<=sides;i++){
  int j=i%sides;
  float yaw=TAU*j/sides,bite=mark->depth[j];
  float half=mx(.002f,sm(0,.28f,bite)*.048f+mn(.27f,radius*.88f)*bite);
  V n={cos1(yaw),sin1(yaw),0},rim=center+V{0,0,.021f*sin1(yaw*5)};
  float r=mix(radius,.013f,(kerf+.45f)/(height+.45f));
  V p[4]={{x+n.x*radius,y+n.y*radius,z-.17f},rim+n*r-V{0,0,half},rim+n*(r*(1-.79f*bite))-V{0,0,.18f*half},rim+n*(r*(1-bite))};
  if(i){
   for(int k=0;k<3;k++){
    V c=rgb(k==0?0x70432a:k==1?0xffce82:0xcc782d);
    surface(prev[k],p[k],prev[k+1],c);surface(p[k],p[k+1],prev[k+1],c);
   }
   surface(center,prev[3],p[3],rgb(j%4?0xe9ae68:0xf3c779));
  }
  for(int k=0;k<4;k++)prev[k]=p[k];
 }
}
void treeAction(float *guest=nullptr){
 if(!params[188]||h>50||params[185]<=kerf)return;
 float x=params[183],y=params[184],ht=params[185],z=shadowPass?terrainZ(x,y):groundAt(x,y),t=params[187];
 if(sq(x-X)+sq(y-Y)>100*100)return;
 U id=U(params[186])+(U(params[169])<<16);
 bool falling=params[188]==2;
 V axis={cos1(params[189]),sin1(params[189]),0},side={axis.y,-axis.x,0};
 V rootPoint={x,y,z+kerf};
 float radius=ht*.022f,impact=fallSeconds(ht),span=mx(.2f,ht-kerf);
 // Find the first trunk contact along the slope, including uphill ridges.
 float slope=-1.4f;
 if(falling)for(int j=2;j<=12;j++){
  float r=span*j/12;
  V p=rootPoint+axis*r;
  slope=mx(slope,(terrainZ(p.x,p.y)+mn(radius,.25f)-rootPoint.z)/r);
 }
 float stop=PI*.5f-1.045f*slope/(1+.28f*slope*slope);
 stop=mx(.39f,mn(2.51f,stop));
 if(!falling||t<impact){
  float q=sat(t/impact);
  // Increasing torque, followed by a small damped compression at contact.
  float angle=falling?stop*(.16f*q+.41f*q*q+.43f*q*q*q):.028f*sin1(30*t)*sq(1-sat(t/.6f));
  sine=sin1(angle);cosine=cos1(angle);pivot=rootPoint;dir=axis;
  severed=falling;bend=true;pineModel(x,y,ht,id,z);bend=severed=false;
 }
 if(shadowPass)return;
 space(rootPoint,0,1,0);
 if(t<.59f)for(int i=0;i<12;i++){
  V p=rootPoint-axis*(radius+t*(.5f+rand1(i+5)*2))+side*((rand1(i+2)-.5f)*t*5);
  p.z+=t*(1+rand1(i+30)*2.5f)-4.91f*t*t;
  if(p.z>z)rod(p,p+side*.068f,.023f,.007f,rgb(0xf2b66e),3);
 }
 if(!falling||t<impact)return;
 float a=t-impact,r=mn(.25f,radius);
 if(r<=.001f)return;
 int n=int(params[190]);float len=span/mx(1,n);
 V landed=axis*sin1(stop)+V{0,0,cos1(stop)};
 for(int i=0;i<n;i++){
  float k=sm(0,.57f,a);
  V c=rootPoint+landed*((i+.5f)*len)+axis*(.25f*k*i)+side*(k*(rand1(i+6)-.5f)*2);
  float ground=terrainZ(c.x,c.y)+r;
  c.z=mix(c.z,ground,k)+.31f*ab(sin1(10*a))*sq(1-sat(a/1.22f));
  V v=norm(mix(landed,axis,k)+side*((rand1(i+14)-.5f)*k*.57f));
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
#include "handSnake.h"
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
 // The hand translates. The tool rotates as a rigid body in a near-sagittal
 // plane, crossing the sight line on the same frame as the gameplay hit.
 auto stroke=[&](float t,float hit,V& g,V& axis,V& edge,V& cuff){
  float wind=sm(0,hit*.49f,t)*(1-sm(hit*.49f,hit,t));
  float drive=sm(hit*.49f,hit,t)*(1-sm(hit+.09f,.99f,t));
  float follow=sm(hit,hit+.17f,t)*(1-sm(hit+.17f,.98f,t));
  g=at(.45f+.067f*wind-.29f*drive,-.74f+.23f*wind+.36f*drive-.37f*follow+bob,.5f+.17f*drive);
  cuff=at(.73f+.05f*wind-.34f*drive,-1.34f+.36f*wind+.46f*drive-.32f*follow,.36f+.08f*drive);
  bool axe=params[248]!=2;
  float ready=axe?1.01f:.88f,contact=axe?.58f:.315f;
  float a=ready+(1.68f-ready)*wind+(contact-ready)*drive-(contact+.32f)*follow;
  // Perspective converges toward the center. A neutral grip has to
  // follow the grip ray so the blade doesn't appear to point left.
  float restSide=(.45f*cos1(a)+.045f)*mn(.96f,aspect);
  float hitSide=-.20f*mn(.96f,aspect);
  axis=norm(up*sin1(a)+front*cos1(a)+right*(restSide+(hitSide-restSide)*drive));
  V bit=front*sin1(a)-up*cos1(a)+right*((axe?.95f:.22f)*(1-drive)+.055f*drive);
  edge=norm(bit-axis*dot(axis,bit));
 };
 if(params[248]==5&&params[254]){modelTail={};return;}
 if(params[180]){
  V g=at(-.59f,-.81f+bob,.44f),p=at(-.565f,-.07f+bob,.66f);
  rod(g+(g-p)*.34f,p,.022f,.027f,rgb(0x96542a),7);
  for(int i=0;i<6;i++)rod(mix(g,p,.68f+i*.05f),mix(g,p,.73f+i*.05f),.037f+i*.004f,.039f+i*.004f,rgb(i%2?0x4b3427:0xc8762e),9);
  glove(g,at(-.76f,-1.46f,.29f));
  flame(p,.16f,0);
 }
 if(params[248]==6){
  float size=mn(1.f,mn(aspect/.415f,viewScale/.55f));
  handSnake(at(.54f,-.69f+bob,.65f),size);
  modelTail={};return;
 }
 if(params[248]==5){
  const float kick=params[249];
  V g=at(.43f,-.89f+bob,.48f)-front*(.058f*kick),tip=at(.048f,-.062f+bob*.53f+kick*.225f,1.73f);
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
  V g,u,edge,cuff;
  stroke(params[249],.164f/.49f,g,u,edge,cuff);
  V tip=g+u*.855f,side=norm(cross(u,edge)),v=norm(cross(u,side));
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
  glove(g,cuff);
 }else if(params[248]==3){
  float dip=sm(0,.48f,params[249])*(1-sm(.48f,1,params[249]));
  V p=at(.52f-.29f*dip,-.61f+bob+.19f*dip,.55f+.23f*dip),cap=norm(up+front*(.19f+1.22f*dip));
  oval(p,{.098f,.076f,.123f},rgb(params[250]?0x45cedf:0x889cab),9);
  rod(p+cap*.056f,p+cap*.127f,.065f,.034f,rgb(0x436477),10);
  rod(p+cap*.117f,p+cap*.137f,.045f,.045f,rgb(0xd5ab63),10);
  rod(p+cap*.137f,p+cap*.162f,.031f,.034f,rgb(0xbb833c),8);
  glove(p-up*.062f,at(.76f,-1.42f,.39f));
 }else if(params[182]){
  V g,u,d,cuff;
  stroke(params[181],.218f/.502f,g,u,d,cuff);
  V p=g+u*.522f;
  rod(g-u*.14f,p+u*.05f,.021f,.027f,rgb(0xc28245),9);
  rod(g-u*.12f,g+u*.11f,.026f,.026f,rgb(0x503126),9);
  V n=norm(cross(u,d));
  auto block=[&](float x,float y,float h1,float h2,V color){
   float w0=x<0?.027f:x<.1f?.026f:x<.15f?.019f:.009f;
   float w1=y<.1f?.026f:y<.15f?.019f:y<.165f?.009f:.002f;
   for(int j=-1;j<=1;j+=2){
    V a=p+d*x-u*h1+n*(j*w0),b=p+d*x+u*h1+n*(j*w0);
    V c=p+d*y-u*h2+n*(j*w1),e=p+d*y+u*h2+n*(j*w1);
    surface(a,b,c,color);surface(c,b,e,color);
    V f=p+d*x+u*(j*h1),q=p+d*y+u*(j*h2);
    surface(f-n*w0,f+n*w0,q-n*w1,color);surface(q-n*w1,f+n*w0,q+n*w1,color);
   }
  };
  auto cap=[&](float x,float h,float w,V color){
   V q=p+d*x,across=n*w,rise=u*h;
   surface(q-across-rise,q+across-rise,q-across+rise,color);
   surface(q+across-rise,q+across+rise,q-across+rise,color);
  };
  cap(-.067f,.052f,.027f,rgb(0x425d72));
  block(-.067f,.047f,.052f,.056f,rgb(0x395167));
  block(.047f,.122f,.056f,.086f,rgb(0x647f90));
  block(.122f,.159f,.086f,.097f,rgb(0xc4d7df));
  block(.159f,.17f,.097f,.095f,rgb(0xeefaff));
  cap(.17f,.095f,.002f,rgb(0xf2fafa));
  rod(g+u*.105f,g+u*.123f,.029f,.029f,rgb(0xcf8e45),9);
  rod(p-u*.092f,p-u*.049f,.031f,.032f,rgb(0x33465a),9);
  glove(g,cuff);
 }
 modelTail={};
}
}
