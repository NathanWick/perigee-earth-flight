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
U ruined[limit];
API(giantRuin) U* ruinData(){return ruined;}
// A limb that has come off takes a slot behind the walking guardians. Its row
// says where the old body would stand if it had fallen with the limb, and
// this says which part it is, how that body is turned (x, y, z, w) and how
// much dust still rolls away from the landing.
float lies[limit][6];
API(giantLies) float* lieData(){return lies[0];}
struct Region {
 int i,j,from;
 // The face and the crown are both the head, drawn one after the other.
 Region(int id,int part):i(id),j(part),from(count){if(!afterPart[i][j])firstPart[i][j]=count;}
 ~Region(){
  afterPart[i][j]=count;
  // A ruined limb goes dark and its lights go out.
  if(ruined[i]>>j&1)for(int n=from;n<count;n++){
   U c=verts[n].c;
   // On the ground it is a rock like any other, only a little scorched.
   const U dim=lies[i][0]?(c>>1&0x7f7f7f)+(c>>2&0x3f3f3f):(c>>2&0x3f3f3f)+(c>>4&0xf0f0f);
   verts[n].c=dim|(c>>24==0x40?0xff000000:c&0xff000000);
  }
 }
};
// Where a rider sits: the front point of the crown and a top on either
// shoulder. Metres at size one, without lean and bob, so the page can add the
// pose of the moment and stay with a walking guardian between frames.
float seats[limit][3][3];
API(titanSeats) float* titanSeats(){return seats[0][0];}
void seat(int id,int i,V p){
 float *q=bodies[id],w=1/(q[3]*q[3]);p=p-pos(0,0,0);
 seats[id][i][0]=dot(p,axisX)*w-q[11];seats[id][i][1]=dot(p,axisY)*w;seats[id][i][2]=dot(p,axisZ)*w-q[10];
}
API(scopePart) int scopePart(){return struckPart;}
API(giantBuffer) float* bodyData(){return bodies[0];}
API(stoneBuffer) float* shotData(){return shots[0];}
API(crewKit) float* kitData(){return kit[0];}
// How each friend holds their body, set with `stance` in session.js.
enum Held {Upright,Crouched,Swimming,Saddled,Winged,Seated,Climbing};
float held[11][5];
API(crewStances) float* heldData(){return held[0];}
float k,age,throb;
V soil=rgb(0x8c7a64);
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
// Soft particles of dust, spray and cloud. The renderer reads alpha 1 to 9 as
// optical depth, so the rim of each one fades away completely.
struct Puff {V p;float r,thick;V col;};
Puff puffs[260];int puffed=0;
void puff(V p,float r,float thick,V col){if(gpu&&puffed<260&&thick>.02f)puffs[puffed++]={p,r,thick,col};}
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
  if(pulse>0){
   // A wall of dust rolls outward for many seconds. Its height and its
   // slowness are the clearest measure of the weight above it.
   float u=1-pulse,spread=1-sq(1-u),fadeOut=sm(1,.45f,u)*sm(0,.05f,u);
   int n=farRig?7:15;
   for(int j=0;j<n;j++){
    float a=TAU*j/n+rand1(j+12)*.5f,f=rand1(j+31);
    float r=96+(150+95*f)*spread;
    V p=base+axisX*(28+r*1.12f*cos1(a))+axisY*(r*sin1(a))+axisZ*(12+(26+58*f)*root(u));
    puff(p,k*(38+(58+44*f)*spread),.62f*fadeOut,mix(soil,sand,.35f*f));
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
#include "titan-steel.h"
#include "titan-body.h"
void colossus(float *q,int id){
 float t=q[6],hit=sm(.7f,0,q[7]),death=q[8];
 float sink=sm(0,5.3f,death)*1130;
 k=q[3];age=T;float x=q[0],y=q[1],z=q[2],d=root(sq(x-X)+sq(y-Y));
 low=d>1180*k||params[144]==2;
 farRig=d>4200*k&&!params[254];
 if(d>12000||death>=6.7f||!visible({x,y,z+450*k},1850*k))return;
 space({x,y,z-sink*k},q[4],k,d);
 // The surface shader adds the air in front of a guardian by height, and
 // the mist it arrives from. Other views fade its colors here instead.
 bool shaded=gpu&&h<3600;
 fade=shaded?0:sat(fog(d)*.42f+sm(8300,12000,d)*.97f+(1-sm(0,1,q[12]))*.985f);
 const float veil=fade;
 float pulse=.5f+.5f*sin1(t*2.5f),bob=q[10],lean=q[11];
 bool rock=q[5]==0,metal=q[5]==2,bell=q[5]==3;
 Stance stance={q,id,t,q[9],bob,lean,hit,death<0,pos(lean,0,775+bob),pos(lean+(rock?23:79),0,(metal?864:853)+bob)};
 V primary=metal?rgb(0x738b9c):mix(rock?rgb(0x6d6860):rgb(0x40575a),rgb(0xe0a171),hit*.46f),dark=metal?rgb(0x1c2a35):rock?rgb(0x25211f):rgb(0x0e1719);
 if(bell){primary=mix(rgb(0x5a6064),rgb(0xffc27a),hit*.46f);dark=rgb(0x25292c);}
 V glow=metal||bell?rgb(0xffb441):rock?V{255,111+73*pulse,30}:V{69,208+45*pulse,246};
 start[id]=count;
 memset(afterPart[id],0,sizeof afterPart[id]);
 if(id<boned)memset(bones[id],0,sizeof bones[id]);
 if(rock)cairn(stance);else if(metal)beacon(stance);else if(bell)bellwether(stance);else vesper(stance);
 {Region faceRegion(id,1);
 int from=count;V top=stance.head+axisZ*(metal?153:164);if(bell)vane(top,id,death<0);else crown(top,id,death<0);bind(id,from,SKULL,stance.head);}
 int trail=count;
 // The tail is one tapering body beneath the footholds.
 {
  Coat hide={rock?STONE:metal||bell?PLATE:SCALE,primary*(rock?.9f:.96f),dark,rgb(0xe6eef7),rock?30.f:metal||bell?0.f:17.f,rock?.75f:0.f,8};
  Ring r[17];int n=0;
  for(int j=0;j<=18;j+=farRig?3:j<16?2:1){float *s=ridges[id][j],w=s[3];
   // Bellwether trails a flat iron ramp, not a heavy tail.
   if(bell)r[n++]={pos(s[0],s[1],s[2]-w*.47f),w*.98f,w*.43f};else
   r[n++]={pos(s[0],s[1],s[2]-w*1.02f),w*1.13f,w*.98f};}
  for(int from=0;from+1<n;from+=5){
   // Overlap by one ring on each side so the curve stays continuous.
   int a=mx(0,from),m=mn(n-a,6);hide.salt=8+from;if(m>1)skin(r+a,m,axisY,20,m*7,hide);
  }
 }
 if(!rock&&!metal&&!bell)sierra(stance);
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
  for(int side=-1;side<=1;side+=2){
   V l=a+A*(w*side*.47f),m=b+B*(v*side*.47f);
   V u=a+A*(w*side)-axisZ*(w*.62f),z=b+B*(v*side)-axisZ*(v*.62f);
   surface(a,b,l,col);surface(l,b,m,col);
   surface(l,m,u,col*.85f);surface(u,m,z,col*.85f);
   if(refine>.001f){
    V p=mix(l,u,.47f);
    if(metal||bell)beam(l,m,4,4,bell?rgb(0xa3a9ac):rgb(0xe17b3e),4);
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
 bind(id,trail,TRUNK,pos(lean,0,bob));
 fade=veil;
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
// The same limb, drawn by the same code that drew it on the shoulder.
void fallen(float *q,int id){
 const float *l=lies[id],x=l[1],y=l[2],z=l[3],w=l[4];
 V at={q[0],q[1],q[2]};k=q[3];age=T;
 // The middle of the limb, for distance and the edge of the view.
 V mid=at+(V{2*(x*z+w*y),2*(y*z-w*x),1-2*(x*x+y*y)})*(560*k);
 const float d=root(sq(mid.x-X)+sq(mid.y-Y));
 low=d>1180*k||params[144]==2;farRig=d>4200*k&&!params[254];
 if(d>12000||!visible(mid,900*k))return;
 space(at,0,k,d);
 axisX=V{1-2*(y*y+z*z),2*(x*y+w*z),2*(x*z-w*y)}*k;
 axisY=V{2*(x*y-w*z),1-2*(x*x+z*z),2*(y*z+w*x)}*k;
 axisZ=V{2*(x*z+w*y),2*(y*z-w*x),1-2*(x*x+y*y)}*k;
 fade=gpu&&h<3600?0:sat(fog(d)*.42f+sm(8300,12000,d)*.97f);
 start[id]=count;
 memset(afterPart[id],0,sizeof afterPart[id]);
 if(id<boned)memset(bones[id],0,sizeof bones[id]);
 const float bob=q[10],lean=q[11];
 Stance s={q,id,q[6],q[9],bob,lean,0,false,pos(lean,0,775+bob),pos(lean,0,860+bob),int(l[0])};
 const int kind=int(q[5])&3;
 if(!kind)cairn(s);else if(kind==2)beacon(s);else if(kind==3)bellwether(s);else vesper(s);
 stop[id]=count;
 if(gpu)for(int i=start[id];i<count;i++)if((verts[i].c>>24)==255)
  verts[i].c=(verts[i].c&0xffffff)|(U(66+id)<<24);
 if(l[5]>0){
  const Reach r=armOf(s,l[0]==2?1:-1);
  const float u=1-l[5],spread=1-sq(1-u),out=sm(1,.45f,u)*sm(0,.05f,u);
  for(int j=0,n=farRig?9:24;j<n;j++){
   const float a=TAU*rand1(j+12),f=rand1(j+31),g=(j+.5f)/n*2;
   V p=g<1?mix(r.a,r.b,g):mix(r.b,r.c,(g-1)*1.3f);p=p+modelTile;p.z=elevation(p.x,p.y);
   const float reach=k*(60+(190+120*f)*spread);
   p=p+V{cos1(a)*reach,sin1(a)*reach,k*(12+(34+70*f)*root(u))}-modelTile;
   puff(p,k*(44+(70+50*f)*spread),.66f*out,mix(soil,sand,.35f*f));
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
// What lives around a guardian: cloud caught on its shoulders, birds that
// nest in it and the snow, dust or steam it sheds. None of it stops a shot.
void company(float *q,int id){
 float death=q[8],t=T+id*37.f;
 k=q[3];age=T;V at={q[0],q[1],q[2]};
 if(k<.5f)return; // clouds and flocks belong to the ones as tall as weather
 float d=root(sq(at.x-X)+sq(at.y-Y));
 farRig=d>4200*k;
 float still=(1-sm(0,3,death))*sm(.3f,1,q[12]);
 space(at,q[4],k,d);
 float sky=(1-sm(7000,9500,d))*still;
 // Cloud streams past level with the wind, so it stays put while the body
 // walks through it.
 for(int j=0;j<(farRig?9:18)&&sky>.02f;j++){
  float f=rand1(j*3+id+7),g=rand1(j*5+id+91),u=t*.006f*(.7f+.6f*g)+f;u-=fl(u);
  float a=TAU*rand1(j+300+id),r=k*(270+210*g);
  V p=origin+V{cos1(a)*r+k*(u-.5f)*760,sin1(a)*r+k*(u-.5f)*240,k*(j%3==0?905+70*f:j%3==1?600+90*f:760+80*g)};
  puff(p,k*(120+90*f),(.30f+.22f*wet)*sm(0,.2f,u)*sm(1,.8f,u)*sky,{226,233,241});
 }
 // Ground mist gathers in the lee of its feet.
 for(int j=0;j<6&&sky>.02f;j++){
  float f=rand1(j+id+51),a=TAU*j/6+t*.01f;
  puff(origin+V{cos1(a)*k*330,sin1(a)*k*330,k*(34+30*f)},k*(130+70*f),.17f*sky,{214,223,231});
 }
 if(farRig||still<.9f)return;
 // A skein of large birds circles far below the crown.
 fade=sat(fog(d)*.5f);
 U ink=tint(rgb(0x171a1f),.3f);
 for(int j=0;j<34;j++){
  float f=rand1(j+id*50+700),g=rand1(j+id*50+820);
  float a=t*(.055f+.03f*g)*(j%3?1:-1)+TAU*f,r=k*(350+170*g+30*sin1(t*.2f+j));
  V c=origin+V{cos1(a)*r,sin1(a)*r,k*(540+330*rand1(j+900)+22*sin1(t*.31f+j*2))};
  float way=j%3?1:-1;V f1={-sin1(a)*way,cos1(a)*way,0},l={cos1(a),sin1(a),.25f};
  float flap=sin1(t*(2.6f+g)+j)*(sin1(t*.4f+j)>-.2f?1.f:.15f),span=6.5f+3*g;
  for(int s=-1;s<=1;s+=2)face(c+f1*2.2f,c-f1*2.4f,c+l*(s*span)+V{0,0,flap*span*.55f}-f1*1.6f,ink);
 }
}
void draw(){
 int n=mn(limit,params[252]);
 for(int i=0;i<n;i++){
  start[i]=stop[i]=gem[i]=endGem[i]=-1;
  if(lies[i][0])fallen(bodies[i],i);else colossus(bodies[i],i);
 }
 for(int i=0;i<mn(28,params[253]);i++)projectile(shots[i]);
 last=count;
 for(int i=0;i<n;i++)if(start[i]>=0&&!lies[i][0])company(bodies[i],i);
 drawPuffs();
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
