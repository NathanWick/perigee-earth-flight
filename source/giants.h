// World-space summit guardians. Draw after the static cache and against
// the same depth buffer as the valley, clouds, forest, manors and explorers.
namespace summits {
constexpr int limit=12;
float bodies[limit][16],shots[28][16],kit[11][5];
float soles[limit][2][4];
API(soleData) float* soleData(){return soles[0][0];}
float palms[limit][4],feet[limit][4],crosses[limit][25][3];
API(footData) float* footData(){return feet[0];}
API(crossData) float* crossData(){return crosses[0][0];}
API(handData) float* handData(){return palms[0];}
float ridges[limit][25][4];
API(ridgeData) float* ridgeData(){return ridges[0][0];}
int start[limit],stop[limit],gem[limit],endGem[limit],last;
// Mesh ranges keep limb identification accurate through the stride.
int firstPart[limit][6],afterPart[limit][6],struckPart;
struct Region {
 int i,j;
 Region(int id,int part):i(id),j(part){firstPart[i][j]=count;}
 ~Region(){afterPart[i][j]=count;}
};
API(scopePart) int scopePart(){return struckPart;}
API(giantBuffer) float* bodyData(){return bodies[0];}
API(stoneBuffer) float* shotData(){return shots[0];}
API(crewKit) float* kitData(){return kit[0];}
float k,age,throb;
bool low,farRig;
float range2(V p){V v=p-(eye-modelTile);return dot(v,v);}
int facets(V p,int n){
 float d=range2(p);
 return d>4200*4200?mn(n,5):d>2360*2360?mn(n,7):n;
}
V basalt=rgb(0x383436),slate=rgb(0x71675b),sand=rgb(0xcebb95),deep=rgb(0x16282b),teal=rgb(0x3a5a52);
void beam(V a,V b,float r,float t,V col,int sides=6){
 rod(a,b,k*r,k*t,col,facets((a+b)*.5f,sides));
}
void stone(V p,float a,float b,float h,V c,int n=6){
 // Smooth organic lobes. Share lighting at the ring vertices instead of
 // making every distant shoulder, jaw and knee a four-sided pyramid.
 float d2=range2(p),size=mx(a,mx(b,h))*k;
 if(size<.012f*root(d2)||n<5){oval(p,{a,b,h},c,facets(p,n));return;}
 int slices=facets(p,n+3),rows=slices>=10?7:slices>=7?5:4;
 V prev[8];U shade[8];
 for(int i=0;i<=slices;i++){
  float angle=i==slices?0:TAU*i/slices;
  V ring=axisX*(a*cos1(angle))+axisY*(b*sin1(angle));
  V normal=axisX*(cos1(angle)/a)+axisY*(sin1(angle)/b);
  V last={},corner={};U l=0,old=0;
  for(int j=0;j<=rows;j++){
   float t=PI*(float(j)/rows-.5f),z=sin1(t),u=cos1(t);
   float r=u*(1+.105f*z*z+.036f*u*sin1(3*angle+z*2));
   V v=modelCam(p+ring*r+axisZ*(h*z)),N=norm(normal*u+axisZ*(z/h));
   U color=tint(c*(.89f+.11f*z+.09f*u),sat(dot(N,sun)*.73f+.27f+N.z*.18f));
   if(i&&j){
    if(j>1)tri(corner,last,v,old,l,color);
    if(j<rows)tri(corner,v,prev[j],old,color,shade[j]);
   }
   if(i){corner=prev[j];old=shade[j];}
   prev[j]=last=v;shade[j]=l=color;
  }
 }
}
// Alpha 64 is the renderer's emissive channel.
void shine(int a){
 for(int i=a;i<count;i++)verts[i].c=(verts[i].c&0xffffff)|0x40000000;
}
void jewel(V a,V size,V color,int n=6){
 int from=count;float old=fade;fade*=.19f;
 oval(a,size,color,n);shine(from);fade=old;
}
void spire(V a,V b,float r,V col){
 int from=count;float old=fade;fade*=.36f;
 beam(a,b,r,0,col,5);shine(from);fade=old;
}
void crown(V p,int id,bool alive){
 gem[id]=count;V gold=rgb(0xffb13d);
 beam(p-axisZ*68,p-axisZ*42,65,60,rgb(0x6b4130),10);
 beam(p-axisZ*44,p-axisZ*37,63,65,gold,10);
 beam(p-axisZ*38,p-axisZ*34,65,56,rgb(0xffdf91),10);
 for(int i=0;i<7;i++){
  float a=i*TAU/7;
  V out=axisX*cos1(a)+axisY*sin1(a);
  V tip=p+out*85+axisZ*(i%2?16:29);
  beam(p+out*48-axisZ*50,tip,15,1,gold,5);
  if(alive&&!farRig)jewel(tip,{5,5,7},rgb(0xffb847));
 }
 if(alive){
  // Facet a floating ruby with a bright octagonal band and a white core.
  p=p+axisZ*18;V a=p+axisZ*58,b=p-axisZ*51;
  for(int i=0;i<8;i++){
   float u=i*TAU/8,v=(i+1)*TAU/8;
   V l=p+axisX*(cos1(u)*34)+axisY*(sin1(u)*34)+axisZ*8;
   V r=p+axisX*(cos1(v)*34)+axisY*(sin1(v)*34)+axisZ*8;
   U red=i%2?0xff263cff:0xff526eff;
   face(l,r,b,red);face(l,r,a,i%3?0xff65cdff:0xffd5fcff);
   V w=mix(l,r,.5f);
   face(l,r,w+axisZ*5,0xffdeffff);
  }
  shine(gem[id]);
 }
 endGem[id]=count;
}
// Palm, knuckles and thumb share the same local contact plane as the rider.
bool openPalm(int id,V shoulder,V elbow,V wrist,V body,V trim){
 float *q=palms[id],amount=q[3];
 if(amount<=0)return false;
 V top=mix(wrist+axisZ*34,pos(q[0],q[1],q[2]),amount);
 V heel=top-axisX*49-axisZ*38;
 V hinge=mix(elbow,mix(shoulder,heel,.54f)-axisX*95-axisY*87-axisZ*83,amount);
 beam(shoulder,hinge,83,60,body,9);stone(shoulder,98,92,92,trim);
 stone(hinge,77,74,76,trim);beam(hinge,heel,70,47,body,9);
 beam(mix(hinge,heel,.72f),mix(hinge,heel,.84f),63,61,trim,9);
 beam(top-axisZ*62,top,69,94,body,16);
 for(int i=0;i<16;i++){
  float a=i*.3926991f,b=a+.3926991f;
  V u=axisX*cos1(a)+axisY*sin1(a),v=axisX*cos1(b)+axisY*sin1(b);
  surface(top,top+u*94,top+v*94,body);
 }
 for(int j=0;j<4;j++){
  float h=j==1?112:j==2?98:j==0?88:68;
  V a=top+axisX*54+axisY*((j-1.5f)*40)-axisZ*27;
  V b=a+axisX*(h*.65f)+axisY*((j-1.5f)*6)+axisZ*10;
  V e=b+axisX*(h*.39f)+axisZ*(19+10*amount);
  beam(a,b,24,19,body,8);stone(b,20,20,20,trim);
  beam(b,e,19,15,body,7);stone(e,15,15,15,trim);
 }
 V a=top+axisY*59-axisZ*32,b=a+axisY*66+axisX*16;
 beam(a,b,34,27,body);stone(b,29,30,30,trim);
 beam(b,b+axisX*61+axisZ*67,27,18,body);
 return true;
}
void arm(int id,int side,bool rock,float wind,float t,V body,V accent){
 float sign=side;
 // The release point is also used by the ballistic path on every client.
 float lift=side==1?sm(0,1.45f,wind)*(1-sm(1.60f,2.65f,wind)):0;
 float fling=side==1?sm(.99f,1.6f,wind)*(1-sm(1.61f,2.65f,wind)):0;
 float swing=sin1(t+side*1.3f)*12-feet[id][side<0?0:2]*.72f;
 V a=pos(0,side*(rock?218:145),rock?675:576);
 V b=mix(pos(51+swing,side*(rock?297:208),rock?468:455),pos(-118+fling*205,side*313,805),lift);
 V c=mix(pos((rock?108:242)+swing,side*(rock?309:175),rock?291:428+swing),pos(-110+fling*313,side*248,955),lift);
 if(side<0&&openPalm(id,a,b,c,body,accent))return;
 beam(a,b,rock?114:74,rock?74:45,body,8);
 beam(b,c,rock?99:61,rock?74:42,body,8);
 stone(a,rock?149:90,rock?139:96,rock?129:97,body,8);
 stone(b,rock?92:63,rock?91:61,rock?102:65,accent);
 stone(c,rock?83:52,rock?77:48,rock?107:51,body,7);
 for(int j=-1;j<=1;j++){
  V f=c+axisY*(j*(rock?39:26))+axisX*(rock?44:29);
  beam(f,f+axisX*22-axisZ*(rock?107:59),rock?27:13,rock?18:0,rock?slate:sand);
 }
 if(side==1&&wind>0&&wind<1.6f){
  V d=c+axisZ*62;stone(d,52,49,55,slate,8);
  stone(d+axisX*25,27,34,47,basalt);
 }
}
// Shear the pad in the two axes of its locked bearing. The ankle and
// shin stay connected, while the sole spans a real area on the hillside.
struct Sole {
 V x=axisX,y=axisY,z=axisZ,base;
 float pulse;
 Sole(int id,int side,float foot){
  int i=side>0;float *pad=soles[id][i],*f=feet[id]+2*i;
  base=pos(f[0],f[1],foot);
  float a=cos1(pad[0]),b=sin1(pad[0]);pulse=pad[3];
  axisX=x*a+y*b+z*pad[1];axisY=y*a-x*b+z*pad[2];
 }
 void contact(bool metal,V color){
  // Heel, metatarsal pad, and three splayed digits with a buried lip.
  for(int j=0;j<5;j++){
   V p=base+axisX*(j==0?-60:j==1?39:j==3?156:141)+axisY*(j<2?0:(j-3)*58);
   V a=axisX*(j==0?78:j==1?105:39),b=axisY*(j==0?73:j==1?97:26);
   float h=j<2?(metal?27:62):30;int n=farRig?6:10;
   V side=a;
   for(int t=1;t<=n;t++){
    V dir=a*cos1(TAU*t/n)+b*sin1(TAU*t/n);
    V u=p+side-axisZ*7,v=p+dir-axisZ*7,r=p+side*.83f+axisZ*h,s=p+dir*.83f+axisZ*h;
    surface(u,v,r,color*.64f);surface(r,v,s,color*.83f);surface(p+axisZ*(h+7),r,s,color);
    surface(p-axisZ*7,v,u,color*.5f);side=dir;
   }
  }
  if(pulse>0&&!farRig){
   for(int j=0;j<19;j++){
    float a=2.4f*j,f=rand1(j+12),r=1+.47f*(1-pulse)+.27f*f;
    V p=base+axisX*(31+139*r*cos1(a))+axisY*(96*r*sin1(a))+axisZ*((12+f*41)*pulse*(1-pulse)*4);
    float h=(5+f*14)*pulse;
    oval(p,{h*1.7f,h*1.3f,h},mix(rgb(0x826143),haze,.32f+.18f*f),4);
   }
  }
 }
 ~Sole(){axisX=x;axisY=y;axisZ=z;}
};
float inspect[limit];
API(inspectData) float* inspectData(){return inspect;}
// Pitch only the face. The crown socket remains on the climbing frame.
struct Nod{
 V x=axisX,z=axisZ;
 Nod(int i,float t){
  float a=inspect[i]*(.87f+.052f*sin1(t*3));
  axisX=x*cos1(a)-z*sin1(a);axisZ=z*cos1(a)+x*sin1(a);
 }
 ~Nod(){axisX=x;axisZ=z;}
};
#include "beacon.h"
void colossus(float *q,int id){
 bool rock=q[5]==0;
 float t=q[6],hit=sm(.7f,0,q[7]),death=q[8],wind=q[9];
 float fall=sm(0,5.3f,death),sink=fall*1130;
 k=q[3];float x=q[0],y=q[1],z=q[2],d=root(sq(x-X)+sq(y-Y));
 low=d>1180*k||params[144]==2;
 farRig=d>3500*k&&!params[254];
 if(d>12000||death>=6.7f||!visible({x,y,z+450*k},1850*k))return;
 space({x,y,z-sink*k},q[4],k,d);
 fade=mn(.96f,fog(d)*.29f)+.77f*sm(8300,12000,d);fade=sat(fade);
 float pulse=.5f+.5f*sin1(t*2.5f),bob=q[10],lean=q[11];
 V primary=mix(rock?slate:teal,rgb(0xe0a171),hit*.46f),dark=rock?basalt:deep;
 V glow=rock?V{255,111+73*pulse,30}:V{69,208+45*pulse,246};
 start[id]=count;
 bool metal=q[5]==2;
 if(metal){
  primary=rgb(0x738b9c);dark=rgb(0x213849);glow=rgb(0xffb441);
  beacon(q,id,wind,t,bob,lean,hit,death);
 }else{
 for(int i=-1;i<=1;i+=2){
  Region leg(id,i<0?4:5);
  float *f=feet[id]+(i<0?0:2);float stride=f[0]/113,foot=q[i<0?14:15];
  V knee=pos(81+inspect[id]*55+i*29+stride*63,i*126,206+foot*.48f),ankle=pos(f[0],f[1],101+foot);
  beam(pos(-25,93*i,421),knee,128,96,primary,9);
  beam(knee,ankle,100,74,dark,8);stone(knee,111,102,134,primary,8);
  Sole pad(id,i,foot);pad.contact(false,dark);
  stone(ankle,149,100,96,dark,8);
  beam(ankle,ankle-axisZ*26,87,100,dark);
  if(!farRig)for(int j=0;j<4;j++){
   V p=mix(ankle,knee,.21f+j*.197f);
   stone(p+axisX*48,62,84,32,j%2?primary:dark,6);
  }
  for(int j=-1;j<=1;j++){
   V toe=pad.base+axisX*(j?125:142)+axisY*(j*55)+axisZ*37;
   stone(toe,49,32,36,primary,6);
   beam(toe+axisX*24,toe+axisX*63-axisZ*32,22,2,rock?basalt:sand,7);
  }
 }
 V belly=pos(-9,0,457+bob*.4f),chest=pos(lean,0,620+bob);
 stone(belly,173,185,255,dark,10);stone(chest,174,rock?256:178,185,primary,10);
 if(rock){
  // Fractured plates, strata, a glowing rift and tiny pines growing out of scree.
  for(int j=0;j<5;j+=farRig?2:1){
   float u=405+j*68+bob;
   for(int a=-1;a<=1;a+=2){
    V ledge=pos(119+lean*.5f,a*(64+j*10),u+8*a);
    stone(ledge,65,83+j*8,54,j%2?basalt:slate);
    beam(ledge-axisZ*23,ledge+axisZ*31,68,58,j%2?rgb(0x747581):rgb(0x545967));
    if(!low)spire(ledge+axisX*57-axisZ*17,ledge+axisX*72+axisY*(a*50)+axisZ*25,6,glow);
   }
  }
  for(int a=-1;a<=1;a+=2)for(int j=0;j<6;j++){
   if(farRig&&(j==1||j==4))continue;
   V p=pos(-68+(j%2)*92,a*(111+j*39),670+bob);
   float ht=103+rand1(j+543+a)*117;
   beam(p,p+axisY*(a*51)+axisZ*ht,88,7,slate*(.85f+.12f*j));
   if(!farRig)beam(p+axisY*(a*33)+axisZ*(ht*.68f),p+axisY*(a*51)+axisZ*ht,34,6,rgb(0xd2deeb));
   if(!low)for(int f=0;f<5;f++){
    V tree=p+axisX*(82+f*3)+axisY*(a*f*7)+axisZ*41;
    beam(tree,tree+axisZ*(18+rand1(f+j)*14),7,0,rgb(0x183c32),4);
   }
  }
 }else{
  for(int j=0;j<7;j++)stone(pos(133+lean*.36f,0,402+j*47+bob),51,117-j*3,47,teal*(1.3f-.07f*j));
 }
 {Region limb(id,2);arm(id,1,rock,wind,t,primary,dark);}
 {Region limb(id,3);arm(id,-1,rock,wind,t,primary,dark);}
 Region faceRegion(id,1);
 // Massive jaw, tusks, ridged brow and luminous recessed eyes.
 V neck=pos(lean,0,775+bob),head=pos(lean+(rock?23:79),0,853+bob);
 beam(chest,head,rock?154:139,94,dark,9);
 stone(neck,137,144,143,primary,8);stone(head,124,112,117,dark,9);
 { Nod tilt(id,t);
 V jaw=head+axisX*(rock?72:154)-axisZ*(47+8*pulse);
 stone(jaw,rock?55:107,86,43,primary,7);
 stone(head+axisX*(rock?80:140),rock?55:116,87,56,primary,8);
 for(int a=-1;a<=1;a+=2){
  V eye=head+axisX*119+axisY*(86*a)+axisZ*12;
  stone(eye-axisX*19,38,28,25,deep,8);
  float lid=sm(.996f,.976f,cos1(t*.91f+id*1.74f));
  jewel(eye+axisX*6,{18,21,3+12*lid},glow,8);
  if(!farRig){
   V iris=eye+axisX*21+axisY*(a*5);
   stone(iris,6,10,1+lid*11,deep,7);
   if(lid>.2f)jewel(iris+axisX*5+axisZ*(4*lid),{3,4,4*lid},rgb(0xffedd3));
   stone(eye-axisZ*34-axisX*9,19,36,16,mix(primary,sand,.23f),7);
  }
  if(!farRig)for(int j=0;j<4;j++){
   V cheek=head+axisX*(61-j*21)+axisY*(a*(89+j*6))-axisZ*(24+j*11);
   stone(cheek,44,29,27,j%2?primary:dark,7);
   beam(cheek,cheek-axisX*51+axisY*(a*28)-axisZ*24,21,1,primary);
  }
  beam(eye+axisZ*12+axisX*18,eye+axisY*(a*44)+axisZ*43-axisX*87,18,37,primary);
  beam(head+axisY*(a*78),head-axisX*128+axisY*(a*167)+axisZ*128,39,1,rock?slate:sand);
  if(!rock&&!farRig)for(int j=0;j<7;j++){
   V tooth=jaw+axisY*(a*71)+axisZ*34+axisX*(j*19-58);
   beam(tooth,tooth-axisZ*25,8,0,sand);
  }
 }
 }
 crown(head+axisZ*164,id,death<0);
 }
 // Each row has a level central foothold, sloping armor either
 // side and bright seams outlining the climbable dorsal plates.
 const int step=farRig?2:1;
 for(int j=step;j<=24;j+=step){
  float *r=ridges[id][j-step],*s=ridges[id][j];
  V a=pos(r[0],r[1],r[2]),b=pos(s[0],s[1],s[2]);
  float w=r[3],v=s[3];
  auto lateral=[&](int i){auto t=crosses[id][i];return axisX*t[0]+axisY*t[1]+axisZ*t[2];};
  V A=lateral(j-step),B=lateral(j);
  float refine=sm(700,280,root(range2((a+b)*.5f))/k);
  V col=primary*(.89f+.08f*sin1(j*57.2f));
  beam(a-axisZ*w,b-axisZ*v,w*1.06f,v*1.06f,dark,9);
  for(int side=-1;side<=1;side+=2){
   V l=a+A*(w*side*.47f),m=b+B*(v*side*.47f);
   V u=a+A*(w*side)-axisZ*(w*.62f),z=b+B*(v*side)-axisZ*(v*.62f);
   surface(a,b,l,col);surface(l,b,m,col);
   surface(l,m,u,col*.85f);surface(u,m,z,col*.85f);
   if(refine>.001f){
    V p=mix(l,u,.47f);
    if(metal)beam(l,m,4,4,rgb(0xe17b3e),4);
    else beam(p,p+(A*(w*side*.35f)+axisZ*(w*.58f)-axisX*(.33f*w))*refine,w*.27f*refine,.4f,rock?slate:deep,6);
    int first=count;
    beam(l,m,.29f,.32f,glow,4);shine(first);
   }
  }
  if(refine>.6f)for(int n=1;n<6;n++){
   float f=n/6.f; V p=mix(a,b,f)+axisZ*.035f;
   float span=mix(w,v,f)*.44f;
   V side=mix(A,B,f);beam(p-side*span,p+side*span,.069f,.063f,dark,4);
  }
 }
 stop[id]=count;
 if(gpu)for(int i=start[id];i<count;i++)if((verts[i].c>>24)==255)
  verts[i].c=(verts[i].c&0xffffff)|(U(66+id)<<24);
 if(death>=0&&death<6.7f){
  for(int i=0;i<92;i++){
   float a=i*2.4f,b=rand1(i+283),r=death*(51+81*b);
   V p=pos(cos1(a)*r,sin1(a)*r,994+sink+death*(132*b-55)-97*death*death);
   if(death<3.8f)stone(p,8+12*b,8+11*b,12+b*26,i%5?primary:rgb(0xffac41),4);
   if(death>.44f){float f=sm(6.7f,4,death)*sm(.44f,2,death),g=(34+87*b)*f;
    stone(pos(cos1(a)*r,sin1(a)*r,sink+g*.6f),g*1.7f,g*1.7f,g,mix(sand,haze,.26f));}
  }
 }
}
void projectile(float *q){
 V p={q[0],q[1],q[2]},landing={q[3],q[4],q[5]};
 float t=q[6],a=q[7],r=q[8];
 if(q[10]>0){
  k=1;space(p,0,1,0);fade=.02f;
  V last=p;int first=count;
  int n=low?16:30;
  for(int j=1;j<=n;j++){
   float u=float(j)/n,e=u*(1-u)*175;
   V point=mix(p,landing,u)+V{sin1(j*41+a),sin1(a+j*53),cos1(a+j*99)}*e;
   V bright=q[10]==2?rgb(0xe4ffff):rgb(0x87cbff);
   float power=q[10]==2?5:.59f;
   beam(last,point,power,power,bright,5);
   if(q[10]==2&&j%4==0)beam(point,point+V{62*sin1(a+j),-39,-67},2,.12f,rgb(0x4dceff));
   last=point;
  }
  shine(first);return;
 }
 if(t<0)return;
 float dist=root(sq(X-p.x)+sq(Y-p.y));
 k=1;low=dist>1200;
 space(p,a,1,dist);
 if(t<=1){
  stone(p,9,8.3f,8.6f,slate,8);
  for(int i=0;i<8;i++){
   V u=pos(5*cos1(i*2.4f),5*sin1(i*2.4f),sin1(a+i*2)*4);
   stone(u,4,4,5,basalt*(1.3f+.2f*sin1(i)),5);
   spire(u,u+axisZ*6,1.42f,rgb(0xff7739));
  }
  // Mark the fixed impact area in the actual ground plane.
  if(!q[11]&&sq(X-landing.x)+sq(Y-landing.y)<22500){
   V prev;
   for(int i=0;i<=44;i++){
    V v=landing+V{r*cos1(TAU*i/44),r*sin1(TAU*i/44),0};
    v.z=elevation(v.x,v.y)+.19f;
    if(i){int b=count;rod(prev,v,.13f,.13f,rgb(0xff6128),4);shine(b);}
    prev=v;
   }
  }
 }else{
  float elapsed=q[9],f=sm(1.9f,.4f,elapsed);
  for(int j=0;j<42;j++){
   float u=2.4f*j,b=rand1(j+45),r=(7+25*b)*elapsed;
   V v=landing+V{r*cos1(u),r*sin1(u),mx(0,elapsed*(9+b*24)-17*sq(elapsed))};
   float w=(.4f+b*1.6f)*f;
   if(f>.001f)stone(v,w,w,w*1.35f,j%3?basalt:sand);
  }
 }
}
void draw(){
 int n=mn(limit,params[252]);
 for(int i=0;i<n;i++){
  start[i]=stop[i]=gem[i]=endGem[i]=-1;
  colossus(bodies[i],i);
 }
 for(int i=0;i<mn(28,params[253]);i++)projectile(shots[i]);
 last=count;
}
// Intersect the actual view-space triangles, once per shot. Positive indices
// identify the jewel only. Negative hits on the shell provoke retaliation.
API(scopePick) int scopePick(){
 struckPart=0;float near=100000;int hit=-1;
 for(int i=0;i<last;i+=3){
  V a=verts[i].p,b=verts[i+1].p,c=verts[i+2].p;
  if((a.x>0&&b.x>0&&c.x>0)||(a.x<0&&b.x<0&&c.x<0)||
     (a.y>0&&b.y>0&&c.y>0)||(a.y<0&&b.y<0&&c.y<0))continue;
  float l=b.x*c.y-c.x*b.y,m=c.x*a.y-a.x*c.y,n=a.x*b.y-b.x*a.y,den=l+m+n;
  if(ab(den)<.00001f||l*den<0||m*den<0||n*den<0)continue;
  float z=(a.z*l+b.z*m+c.z*n)/den;
  if(z<near){near=z;hit=i;}
 }
 if(!gpu&&incr[(H/2)*W+W/2]>1/mx(.01f,near-2))return 0;
 for(int j=0;j<mn(limit,params[252]);j++)if(hit>=start[j]&&hit<stop[j]){
  if(hit>=gem[j]&&hit<endGem[j]){struckPart=1;return j+1;}
  for(int k=1;k<=5;k++)if(hit>=firstPart[j][k]&&hit<afterPart[j][k])struckPart=k;
  return -j-1;
 }
 return 0;
}
}
