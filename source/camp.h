float angleOf(float y,float x);
namespace shelters {void draw(int,float,float,U,float);}
namespace grove {
// Populated by visible local territories. Reuse the same cut journal,
// stump and swept axe contact as the procedural forest.
struct NestTree{Fir p;U id;float time,cx,cy;int type;};
NestTree perches[128];
void perchAt(float x,float y,U id,float cx,float cy,int type){
 if(sq(x-X)+sq(y-Y)>144)return;
 U slot=hash(id)&127;
 for(int j=0;j<6;j++){
  auto &p=perches[(slot+j)&127];
  if(!p.p.h||p.id==id||ab(T-p.time)>1){p={{x,y,3.16f},id,T,cx,cy,type};return;}
 }
}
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
  if(p.h>4&&biome.kind==1&&biome.w>rand1(id+72))return;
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
 for(auto &t:perches)if(t.p.h&&ab(T-t.time)<1)check(t.p,t.id);
 if(festive){check({-6.18f,11.8f,7.42f},12);check({6.18f,11.8f,7.42f},24);}
 int n=0;for(auto t:trees)check(t,hash(n++*991));
 int a=fl(x/19),b=fl(y/19);
 for(int i=a-1;i<=a+1;i++)for(int j=b-1;j<=b+1;j++){
  Fir t;if(firAt(i,j,t))check(t,seed(i,j));
 }
 return best<1e5f;
}
void timber(V a,V b,float r,U bark=0x673822){
 V u=norm(b-a);
 rod(a,b,r,r*.97f,rgb(bark),9);
 for(int i=-1;i<=1;i+=2){
  V end=i<0?a:b;
  rod(end,end+u*(i*.003f),r*.95f,0,rgb(0xe7aa61),10);
  rod(end+u*(i*.004f),end+u*(i*.007f),r*.64f,0,rgb(0xb87540),9);
  rod(end+u*(i*.008f),end+u*(i*.011f),r*.46f,0,rgb(0xffc277),8);
 }
}
float stopAngle(V rootPoint,V axis,float radius,float span){
 // Find the first trunk contact along the slope, including uphill ridges.
 float slope=-1.4f;
 for(int j=2;j<=12;j++){
  float r=span*j/12;
  V p=rootPoint+axis*r;
  slope=mx(slope,(terrainZ(p.x,p.y)+mn(radius,.25f)-rootPoint.z)/r);
 }
 float stop=PI*.5f-1.045f*slope/(1+.28f*slope*slope);
 stop=mx(.39f,mn(2.51f,stop));
 return stop;
}
void treeAction(float *guest=nullptr){
 if(!params[188]||h>50)return;
 float kerf=atHeight(params[183],params[184]);if(params[185]<=kerf)return;
 float x=params[183],y=params[184],ht=params[185],z=shadowPass?terrainZ(x,y):groundAt(x,y),t=params[187];
 if(sq(x-X)+sq(y-Y)>100*100)return;
 U id=U(params[186])+(U(params[169])<<16);
 bool falling=params[188]==2;
 V axis={cos1(params[189]),sin1(params[189]),0},side={axis.y,-axis.x,0};
 V rootPoint={x,y,z+kerf};
 float radius=ht*.022f,impact=fallSeconds(ht),span=mx(.2f,ht-kerf);
 float stop=falling?stopAngle(rootPoint,axis,radius,span):0;
 if(!falling||t<impact){
  float q=sat(t/impact);
  // Increasing torque, followed by a small damped compression at contact.
  float angle=falling?stop*(.16f*q+.41f*q*q+.43f*q*q*q):.028f*sin1(30*t)*sq(1-sat(t/.6f));
  sine=sin1(angle);cosine=cos1(angle);pivot=rootPoint;dir=axis;
  severed=falling;bend=true;
  // Keep the same nest, fork and leaves during both the shake and fall.
  bool drawn=false;
  if(ht<4)for(auto &p:perches){
   if(!p.p.h||p.id!=id||ab(p.p.x-x)+ab(p.p.y-y)>.05f)continue;
   shelters::draw(p.type,p.cx,p.cy,id,1);drawn=true;break;
  }
  if(!drawn)pineModel(x,y,ht,id,terrainZ(x,y));
  bend=severed=false;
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
  if(a<1.22f)timber(b,e,r,logBark(x,y,ht,params[186],params[169]));
 }
}
// Positions are computed once at felling, using the same terrain stop
// angle and random offsets as the last sample of the bounce.
float loot[128][9];int lootCount;
API(lootBuffer) float* lootBuffer(){return loot[0];}
API(lootSize) void lootSize(int n){lootCount=mn(128,n);}
API(splitPose) void splitPose(float x,float y,float ht,float angle,int n){
 float kerf=atHeight(x,y),r=mn(.25f,ht*.022f),span=mx(.2f,ht-kerf),len=span/mx(1,n);
 V axis={cos1(angle),sin1(angle),0},side={axis.y,-axis.x,0},base={x,y,groundAt(x,y)+kerf};
 float f=sin1(stopAngle(base,axis,ht*.022f,span));
 for(int i=0;i<n&&i<128;i++){
  V c=base+axis*(f*(i+.5f)*len+.25f*i)+side*(2*rand1(i+6)-1);
  V v=norm(axis+side*((rand1(i+14)-.5f)*.57f))*(len*.467f);
  V b=c-v,e=c+v;
  float *p=loot[i];p[0]=b.x;p[1]=b.y;p[2]=terrainZ(b.x,b.y)+r;
  p[3]=e.x;p[4]=e.y;p[5]=terrainZ(e.x,e.y)+r;p[6]=r;p[7]=p[8]=0;
 }
}
void drawLoot(){
 if(h>55||shadowPass)return;
 for(int i=0;i<lootCount;i++){
  float *p=loot[i];V b={p[0],p[1],p[2]},e={p[3],p[4],p[5]};
  float r=p[6],u=p[7],len=root(dot(e-b,e-b));int kind=int(p[8]);
  if(!visible((b+e)*.5f,len+1)&&u<=0)continue;
  space(b,0,1,root(sq(b.x-X)+sq(b.y-Y)));
  if(u<0){
   float bounce=.34f*ab(sin1(PI*2*u))*(-u);
   b.z+=bounce;e.z+=bounce;u=0;
  }
  if(u>0){
   float pull=sm(0,.78f,u),pack=sm(.69f,1,u),shrink=sm(0,.54f,u);
   float depth=1.24f-.33f*pack;
   V grip=eye+front*depth+right*(mn(.91f,aspect)*depth*(.37f+.17f*pack))
         -up*(viewScale*depth*(.34f+1.55f*pack));

   V mid=mix((b+e)*.5f,grip,pull);
   mid.z+=sin1(PI*mn(1,u/.78f))*mn(.76f,.31f+.085f*len);
   V arm=right*(mn(.31f,aspect*.53f)*depth)+up*.071f+front*.036f;
   // Turn a solid section at a constant aspect ratio, even if its
   // original axis happens to point back along the forearm.
   V start=(e-b)*.5f;
   float from=root(dot(start,start)),to=root(dot(arm,arm));
   V turn=mix(start*(1/from),arm*(1/to),pull);
   if(dot(start,arm)<-.8f*from*to)turn=turn+up*(sin1(PI*pull)*.65f);
   // Shrink before passing the near plane. A full-size end cap
   // used to fill the frame and flash as it crossed the camera.
   V half=norm(turn)*mix(from,mn(from,to),shrink);
   b=mid-half;e=mid+half;
   r=mix(r,mn(r,.083f),shrink);
  }
  if(kind<=0){
   if(p[7]==0&&len<1.1f&&!shadowPass){
    V mid=(b+e)*.5f;
    contact(mid.x,mid.y,.391f,.264f,root(sq(mid.x-X)+sq(mid.y-Y)),mid.z-r,rgb(0x373b24));
   }
   int start=count;
   timber(b,e,r,kind<0?U(-kind):0x673822);
   // Ease out of ground shadow reception as timber approaches the
   // hand. Day/night ambient and nearby torchlight still apply.
   if(u>0&&gpu){
    U tag=U(155+34*(1-sm(.05f,.63f,u)))<<24;
    for(int i=start;i<count;i++)verts[i].c=(verts[i].c&0xffffff)|tag;
   }
  }
  else{
   V c=(b+e)*.5f,stone=kind==1?rgb(0xfe9652):kind==2?rgb(0xc5d8ef):rgb(0x7cf6dd);
   oval(c,{r,r*.89f,r*.81f},stone*.65f,6);
   for(int j=0;j<4;j++){
    V dir={cos1(j*2.4f)*r,sin1(j*2.4f)*r,r*(j%2?.66f:1.24f)};
    rod(c,c+dir,r*.56f,.01f,stone*(.93f+.19f*j),5);
   }
  }
 }
}
// A settled stem has one transform for bark, branches, crown and shadows.
// Client supplies nearby pieces only. Rows also describe posts and sills.
float stems[256][16];int stemCount;
API(stemData) float* stemData(){return stems[0];}
API(stemSize) void stemSize(int n,int changed){
 stemCount=mn(256,mx(0,n));
 if(changed){stored=false;++revision;}
}
// A hewn plank with sapwood edges, growth lines and two rope lashings.
void deckPlank(V a,V b,bool preview,bool linked){
 LocalRig local;
 if(shadowPass)modelTile={};
 a=a-modelTile;b=b-modelTile;
 V along=norm(b-a),side={-along.y,along.x,0},up={0,0,1};
 float length=root(dot(b-a,b-a));
 auto at=[&](float f,float y,float z){return mix(a,b,f)+side*y+up*z;};
 auto quad=[](V a,V b,V c,V d,V col){surface(a,b,c,col);surface(a,c,d,col);};
 V sap=rgb(0xd49a59),bark=rgb(0x693a21),top=preview?rgb(0xdeb679):rgb(0xc58a49);
 V rim=preview?rgb(linked?0xffcc66:0x60e6ca):sap;
 for(int i=-1;i<=1;i+=2){
  float u=i*.36f,v=i*.316f;
  quad(at(0,u,-.119f),at(1,u,-.119f),at(1,u,.074f),at(0,u,.074f),bark);
  quad(at(0,u,.074f),at(1,u,.074f),at(1,v,.12f),at(0,v,.12f),rim);
  float f=i<0?0:1;
  quad(at(f,-.36f,-.119f),at(f,.36f,-.119f),at(f,.36f,.076f),at(f,-.36f,.076f),sap);
  quad(at(f,-.36f,.076f),at(f,.36f,.076f),at(f,.316f,.12f),at(f,-.316f,.12f),rim);
 }
 quad(at(0,.36f,-.119f),at(1,.36f,-.119f),at(1,-.36f,-.119f),at(0,-.36f,-.119f),bark);
 for(int i=0;i<6;i++){
  float y=-.316f+.632f*i/6;
  quad(at(0,y,.12f),at(1,y,.12f),at(1,y+.632f/6,.12f),at(0,y+.632f/6,.12f),top*(.91f+.14f*rand1(i+54)));
  if(!shadowPass){
   y+=.025f+.046f*rand1(i+14);
   float t=.32f*rand1(i+42);
   surface(at(t,y,.121f),at(t+.62f,y+.015f,.121f),at(t+.18f,y+.013f,.121f),top*.71f);
  }
 }
 if(!shadowPass)for(int k=0;k<2;k++){
  float f=k?.81f:.19f;
  for(int j=-1;j<=1;j++){
   float t=f+.036f*j/mx(.4f,length);
   rod(at(t,-.374f,.135f),at(t,.374f,.135f),.022f,.022f,j==0?rgb(0x654531):rgb(0xe1bd86),6);
  }
  for(int j=-1;j<=1;j+=2)
   rod(at(f,j*.362f,.14f),at(f,j*.362f,-.107f),.051f,.051f,rgb(0xb3925d),5);
 }
}
void drawStems(){
 if(!stemCount||h>320)return;
 for(int j=0;j<stemCount&&count<CAP-6500;j++){
  auto p=stems[j];V a={p[0],p[1],p[2]},b={p[3],p[4],p[5]};
  float r=p[6],len=root(dot(b-a,b-a)),d=root(sq(X-a.x)+sq(Y-a.y));
  int stage=int(p[8]);
  if(stage>=5&&shadowPass)continue;
  if(d>210||len<.005f||(!shadowPass&&!visible((a+b)*.5f,len*.72f+2)))continue;
  if(stage==8){
   if(p[14]>0&&p[14]<1){
    V c=mix(a,b,p[14]),v=norm(b-a)*.026f;
    space(a,0,1,d);rod(c-v,c+v,r+.024f,r+.024f,rgb(0xffcf52),16);
   }
   continue;
  }
  if(stage==6||stage==7){space(a,0,1,d);deckPlank(a,b,stage==7,p[15]>.5f);continue;}
  if(stage<3&&d<96){
   float x=p[9],y=p[10],z=shadowPass?terrainZ(x,y):groundAt(x,y);
   V v=(b-a)*(1/len);
   sine=root(v.x*v.x+v.y*v.y);cosine=v.z;
   dir={v.x/mx(.001f,sine),v.y/mx(.001f,sine),0};
   pivot={x,y,z+atHeight(x,y)};restShift=a-pivot;
   bend=severed=true;trim=stage;
   pineModel(x,y,p[11],U(p[12])+(U(p[13])<<16),terrainZ(x,y));
   trim=0;bend=severed=false;restShift={};
  }else{
   space(a,0,1,d);
   if(stage==5){
    // Keep the bark and grain lit like the settled piece. Limit the
    // placement indicator to the collars instead of tinting the whole log.
    V tint=rgb(p[15]>.5f?0xffbd55:0x79cbb7);
    timber(a,b,r,U(p[7]));
    V cap=(b-a)*(.033f/len);
    rod(a-cap,a,r*1.06f,r*1.06f,tint,9);rod(b,b+cap,r*1.06f,r*1.06f,tint,9);
   }else{
    timber(a,b,r,U(p[7]));
    // The preview lives on the same axis as the split, including posts.
    if(!shadowPass&&p[14]>0&&p[14]<1){
     V center=a+(b-a)*p[14],u=(b-a)*(mn(.028f,len*.025f)/len);
     rod(center-u,center+u,r+.012f,r+.012f,rgb(0x4e2615),12);
     rod(center-u*.57f,center+u*.57f,r+.019f,r+.019f,rgb(0xffcd54),12);
    }
   }
  }
 }
}
void action(){
 treeAction();drawLoot();drawStems();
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
// Resolve continuous ground and partial blocks, then the same air runs
// used for the excavated and generated cavern walls.
API(torchSolid) int torchSolid(float x,float y,float z){
 int i=fl(x),j=fl(y);
 if(auto c=lookup(i,j)){
  int h=fl(z),m=c->get(h);
  return m&&z-h>=bottomAt(m,x-i,y-j)&&z-h<topAt(m,x-i,y-j);
 }
 z-=runoff::floorShift(x,y);
 if(!strata::cut(x,y)&&!hollows::tube(i+.5f,j+.5f)&&z>strata::skin(x,y)-4)
  return z<=strata::skin(x,y);
 auto col=strata::section(i,j,strata::band(z));
 for(int n=0;n<col.n;n++){
  auto a=col.air[n];
  float base=n==col.n-1&&!col.breach?strata::skin(x,y):col.base(a,y);
  if(z>base&&z<a.hi)return 0;
 }
 return 1;
}
float fixtures[1+32*6];
API(torchBuffer) float* torchBuffer(){return fixtures;}
void fires(){
 // Lights use the nearest four emitters. Mounts remain visible beyond that.
 for(int j=0;j<mn(32,fixtures[0]);j++){
  auto p=fixtures+1+6*j;
  V base={p[0],p[1],p[2]},arm={p[3],p[4],p[5]};
  if(!visible(base,1.6f))continue;
  space(base,0,1,root(dot(base-eye,base-eye)));
  rod(base-arm*.075f,base+arm*.92f,.042f,.049f,rgb(0x985733),7);
  rod(base-arm*.038f,base+arm*.13f,.086f,.069f,rgb(0x544439),8);
  rod(base+arm*.73f,base+arm,.072f,.08f,rgb(0x482c20),7);
  rod(base+arm*.80f,base+arm*.85f,.075f,.076f,rgb(0xdb9348),7);
  flame(base+arm,.43f,base.x+base.y*.23f);
 }
 for(int j=0;j<int(params[192])&&j<4;j++){
  auto v=params+193+4*j;
  if(v[3]<0)continue; // Steady exhibit lamp shares the light list only.
  V c={v[0],v[1],v[2]};
  float d=root(dot(c-eye,c-eye));if(!visible(c,2))continue;
  space(c,0,1,d);
  if(v[3]>1.9f){
   rod(pos(0,0,-.25f),pos(0,0,.94f),.04f,.059f,rgb(0x99512d),7);
   rod(pos(0,0,.74f),pos(0,0,.98f),.081f,.087f,rgb(0x492328),7);
   flame(pos(0,0,.99f),.48f,c.x);continue;
  }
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
API(grassland) int grassland(int a,int b){
 float x=a+.5f,y=b+.5f,z=terrainZ(x,y);int k=habitat(x,y).kind;
 return (k==0||k==3||k==5||k==6)&&z<200&&!modified(a,b)&&shoreDistance(x,y)>1
  &&ab(elevation(x,y)-z)<.18f&&ab(terrainZ(x+1,y)-z)<.32f&&ab(terrainZ(x,y+1)-z)<.32f;
}
API(findStump) int findStump(float x,float y,float yaw,float feet){
 if(!total)return 0;
 float best=3.21f;
 for(int a=fl(x)-4;a<=fl(x)+4;a++)for(int b=fl(y)-4;b<=fl(y)+4;b++){
  auto &p=cell(a,b);if(!p.used||p.removed)continue;
  float u=a+.5f-x,v=b+.5f-y,d=root(u*u+v*v);
  float f=(u*sin1(yaw)+v*cos1(yaw))/mx(.01f,d);
  if(d>best||(d>.9f&&f<.63f)||ab(terrainZ(a+.5f,b+.5f)-feet)>1.85f)continue;
  params[165]=p.height>0&&p.height<=.5f?1:2;params[164]=p.chipped;params[162]=a+.5f;params[163]=b+.5f;params[167]=1;params[168]=d;best=d;
 }
 return best<3.21f;
}
void swingPose(float t,float hit,bool axe,V o,V front,V right,V up,float bob,V &g,V &axis,V &edge,V &cuff){
 auto at=[&](float a,float b,float depth){
  return o+front*depth+right*(a*depth*mn(.96f,aspect>0?aspect:.96f))+up*(b*depth*(viewScale>0?viewScale:.6175f));
 };
  float wind=sm(0,hit*.49f,t)*(1-sm(hit*.49f,hit,t));
  float drive=sm(hit*.49f,hit,t)*(1-sm(hit+.09f,.99f,t));
  float follow=sm(hit,hit+.17f,t)*(1-sm(hit+.17f,.98f,t));
  g=at(.45f+.067f*wind-.29f*drive,-.74f+.23f*wind+.36f*drive-.37f*follow+bob,.5f+.17f*drive);
  cuff=at(.73f+.05f*wind-.34f*drive,-1.34f+.36f*wind+.46f*drive-.32f*follow,.36f+.08f*drive);

  float ready=axe?1.01f:.88f,contact=axe?.58f:.315f;
  float a=ready+(1.68f-ready)*wind+(contact-ready)*drive-(contact+.32f)*follow;
  // Turn the right-hand axe inward at rest. Keep the strike on target.
  float restSide=(.45f*cos1(a)+(axe?-.071f:.045f))*mn(.96f,aspect);
  float hitSide=-.20f*mn(.96f,aspect);
  axis=norm(up*sin1(a)+front*cos1(a)+right*(restSide+(hitSide-restSide)*drive));
  V bit=front*sin1(a)-up*cos1(a)+right*((axe?-.19f:.22f)*(1-drive)+.055f*drive);
  edge=norm(bit-axis*dot(axis,bit));

}
// Sweep the full bit in world space. Perspective reach assist scales depth
// about the eye, so the projected cutting edge follows the visible swing.
API(axeContact) float axeContact(float x,float y,float z,float yaw,float pitch,float tx,float ty,float height){
 float dx=tx-x,dy=ty-y,d=root(dx*dx+dy*dy),floor=terrainZ(tx,ty);
 if(d>3.26f)return -1;
 V f={sin1(yaw)*cos1(pitch),cos1(yaw)*cos1(pitch),-sin1(pitch)};
 V r={cos1(yaw),-sin1(yaw),0},u=cross(r,f);
 float hit=.218f/.502f,bob=.014f*sin1(T*2)+.026f*sat(params[129]*.28f)*sin1(T*9);
 for(int i=0;i<=36;i++){
  V hand,axis,edge,cuff;
  swingPose(hit-.105f+i*.005f,hit,true,{},f,r,u,bob,hand,axis,edge,cuff);
  for(int j=-4;j<=4;j++){
   V p=hand+axis*(.522f+j*.02375f)+edge*.17f;
   float reach=mx(.02f,root(p.x*p.x+p.y*p.y));
   float radius=.02227f*height*girth(tx,ty,height);
   if(reach<.86f*mn(1.f,d))continue;
   p=p*mn(3.35f,mx(.08f,(d-radius*.74f)/reach));
   float h=z+p.z-floor;
   if(h<.18f||h>(height<4?1.f:mn(3.6f,height-.3f)))continue;
   radius=mix(radius,.013f,(h+.45f)/(height+.45f))+.025f;
   if(sq(dx-p.x)+sq(dy-p.y)>sq(radius))continue;
   params[124]=angleOf(dy-p.y,dx-p.x);return h;
  }
 }
 return -1;
}
float pilot[10];
API(playerPose) float* playerPose(){return pilot;}
void legs(V o){
 V r=norm(V{right.x,right.y,0}),f={-r.y,r.x,0},u={0,0,1};
 V suit=rgb(0x274255),panel=rgb(0x85aab2),dark=rgb(0x112435),gold=rgb(0xec803c);
 float stride=sm(.17f,4,pilot[6]);
 V hip=o-u*.82f-f*.089f;
 for(int k=-1;k<=1;k+=2){
  V a=hip+r*(k*.125f);
  float phase=sin1(pilot[5])*stride*k,upstep=mx(0,k*cos1(pilot[5]))*stride;
  V b=a-u*.37f+f*(.125f+.155f*phase+.13f*upstep+.09f*pilot[7]);
  V c=a-u*(.789f-.18f*upstep-.105f*pilot[7])+f*(.07f+.34f*phase);
  rod(a,b,.127f,.098f,suit,7);rod(b,c,.107f,.072f,dark,7);
  rod(mix(b,c,.16f),mix(b,c,.66f),.109f,.096f,panel,7);
  rod(b,b+f*.105f,.115f,.084f,gold,7);
  rod(c-f*.063f,c+f*.19f,.103f,.087f,dark,7);
  rod(c+f*.153f,c+f*.208f,.092f,.076f,suit,7);
  if(pilot[4]&&k==-1&&params[180]==0){
   V a=o+r*(k*.296f)-u*.294f,b=a-u*.31f-f*(.05f+.12f*phase);
   rod(a,b,.11f,.085f,suit,7);rod(b,b+f*(.21f-.165f*phase)-u*.222f,.084f,.06f,panel,7);
  }
 }
 if(!pilot[4])return;
 rod(hip,o-u*.26f,.21f,.287f,suit,9);
 rod(hip,hip+u*.109f,.245f,.228f,dark,9);
 rod(o-u*.33f-r*.316f,o-u*.33f+r*.316f,.125f,.125f,panel,8);
 V back=o-f*.228f;
 rod(back-u*.695f,back-u*.275f,.174f,.177f,dark,7);
 for(int i=0;i<3;i++)rod(back-u*(.411f+.062f*i),back-u*(.433f+.062f*i),.18f,.18f,i?panel:gold,7);
 oval(o-u*.075f,{.176f,.174f,.213f},panel,9);
 oval(o+f*.081f-u*.053f,{.154f,.152f,.124f},rgb(0x12374b),8);
 rod(o-u*.236f,o-u*.20f,.156f,.156f,gold,9);
}
void hands(){
 if(!params[128])return;
 LocalRig tile;modelTail=cameraTail;
 V body=eye-modelTile-V{pilot[1],pilot[2],pilot[3]};
 space(eye,0,1,0);
 if(pilot[0]&&(pilot[4]||front.z<-.42f))legs(body);
 auto at=[&](float a,float b,float depth){
  return body+front*depth+right*(a*depth*mn(aspect,.96f))+up*(b*depth*viewScale);
 };
 float bob=.014f*sin1(T*2)+.026f*sat(params[129]*.28f)*sin1(T*9);
 space(eye,0,1,0);
 auto glove=[&](V hand,V wrist){
  if(pilot[4]){
   float k=dot(hand-body,right)>0?1.f:-1.f;
   V shoulder=body+right*(k*.286f)-V{0,0,.294f};
   wrist=mix(shoulder,hand,.47f)+right*(.095f*k)-V{0,0,.104f};
   rod(shoulder,wrist,.112f,.075f,rgb(0x294458),7);
  }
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
  swingPose(t,hit,params[248]!=2,body,front,right,up,bob,g,axis,edge,cuff);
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
 }else if(params[248]>=7&&params[248]<=10){
  V g,u,bit,cuff;stroke(params[249],.164f/.49f,g,u,bit,cuff);
  V end=g+u*.59f,across=norm(cross(u,bit)),wood=rgb(0xb87b42);
  rod(g-u*.16f,end,.021f,.036f,wood,8);
  if(params[248]==7){
   for(int k=-1;k<=1;k+=2){
    V p=end+bit*(k*.16f)-u*.023f;
    rod(end,p,.058f,.041f,rgb(0x71432c),6);
    rod(p,end+bit*(k*.295f)-u*.12f,.042f,.006f,rgb(0xd6a169),6);
   }
  }else if(params[248]==8){
   for(int k=-2;k<=2;k++){
    V p=end+across*(k*.049f);
    rod(p-u*.12f,p+u*(.184f-.017f*k*k),.034f,.026f,wood*(1+.059f*k),5);
   }
  }else if(params[248]==9)flame(end,.19f,0);
  else timber(g-u*.13f,end,.068f);
  glove(g,cuff);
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
   U color=pack(rgb(pilot[9]?(j<0?0x9e5e2d:0xe5b16e):(j<0?0x71a1bd:0xe0f8ff)));
   face(a,b,c,color);face(b,d,c,color);face(d,b,tip,color);
  }
  rod(base+v*.018f,neck+v*.014f,.005f,.002f,rgb(0x6afff4),5);
  glove(g,cuff);
 }else if(params[248]==3){
  float dip=sm(0,.48f,params[249])*(1-sm(.48f,1,params[249]));
  V p=at(.52f-.29f*dip,-.61f+bob+.19f*dip,.55f+.23f*dip),cap=norm(up+front*(.19f+1.22f*dip));
  V bottom=p-cap*.103f,rim=p+cap*.115f,side=norm(cross(cap,right));
  rod(bottom,rim,.084f,.106f,rgb(0x7794a4),18);
  rod(rim-cap*.01f,rim+cap*.005f,.111f,.111f,rgb(0xffd398),18);
  rod(bottom,bottom+cap*.012f,.089f,.089f,rgb(0x324459),18);
  rod(rim,rim-cap*.06f,.103f,.092f,rgb(0x2d4253),16);
  rod(rim-cap*(params[250]?.012f:.06f),rim-cap*(params[250]?.013f:.061f),.101f,0,rgb(params[250]?0x41d5ef:0x172b38),18);
  V point=p-side*.09f;
  for(int i=1;i<=10;i++){
   float t=.314159f*i;
   V next=p-side*(.09f*cos1(t))+cap*(.17f*sin1(t));
   rod(point,next,.006f,.006f,rgb(0xddac6b),5);point=next;
  }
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
  block(-.067f,.047f,.052f,.056f,rgb(pilot[8]?0x9a582b:0x395167));
  block(.047f,.122f,.056f,.086f,rgb(pilot[8]?0xba7c42:0x647f90));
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
