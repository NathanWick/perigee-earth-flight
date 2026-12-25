// World-space summit guardians. Draw after the static cache and against
// the same depth buffer as the valley, clouds, forest, manors and explorers.
namespace summits {
constexpr int limit=12;
float bodies[limit][16],shots[28][16],kit[11][5];
float soles[limit][4][4]; // two in front, and two behind for a body on four legs
API(soleData) float* soleData(){return soles[0][0];}
// The body in mid stride: hips shifted sideways, chest roll and turn, hip roll
// and turn, stride phase, pace, where the head looks, lift. Then what a Titan
// does with its body on purpose: how far it bends from the hips, how far the
// hips move ahead, and how far the waist turns. giants.js, gaitOf.
float gaits[limit][12];
API(gaitData) float* gaitData(){return gaits[0];}
// How one that doesn't walk holds its body, 96 numbers of its own choice
// (titan-worm.js, titan-wings.js). Kinds up to 3 have legs and leave it alone.
float shapes[limit][96];
API(shapeData) float* shapeData(){return shapes[0];}
constexpr bool legged(int kind){return kind<4;}
// What the arms and the head are doing. The left wrist as x, y, z in metres at
// size one around the actor and how much the arm obeys, then the right one.
// Then how tight each fist is, how far the head bows, how wide the mouth
// opens, how flat each hand lies on the ground, and how hard it looks at
// somebody. giants.js, `act`.
float acts[limit][16];
API(actData) float* actData(){return acts[0];}
// The frame of the actor itself, before a stride leans it.
V plainX,plainY,plainZ,ground;
// The open right hand: the middle of its palm around the actor, how much the
// arm obeys, and how steeply it lies ahead and to the left.
// Feet: ahead and left of both, the same for the hind ones, then how high the
// hind ones are lifted and how high the ground lies under them.
float palms[limit][6],feet[limit][12];
API(footData) float* footData(){return feet[0];}
API(handData) float* handData(){return palms[0];}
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
  // A kind without legs paints its own ruins: its colors may be a code.
  if(!legged(int(bodies[i][5])))return;
  // A ruined limb goes dark and its lights go out.
  if(ruined[i]>>j&1)for(int n=from;n<count;n++){
   U c=verts[n].c;
   // On the ground it is a rock like any other, only a little scorched.
   const U dim=lies[i][0]?(c>>1&0x7f7f7f)+(c>>2&0x3f3f3f):(c>>2&0x3f3f3f)+(c>>4&0xf0f0f);
   verts[n].c=(dim&~0x30303u)|(c&0x30303u)|(c>>24==0x40?0xff000000:c&0xff000000); // keeps its joint
  }
 }
};
API(scopePart) int scopePart(){return struckPart;}
API(giantBuffer) float* bodyData(){return bodies[0];}
API(stoneBuffer) float* shotData(){return shots[0];}
API(crewKit) float* kitData(){return kit[0];}
// How each friend holds their body, set with `stance` in session.js.
enum Held {Upright,Crouched,Swimming,Saddled,Winged,Seated};
float held[11][5];
API(crewStances) float* heldData(){return held[0];}
// A friend's whole body as their own game draws it (public/crew-motion.js): the
// slots of playerPose(), then the held tool and the saw. Slots 1 to 4 are the
// eye above the feet, the tilt of the head, nothing, and whether there is one.
constexpr int BodySlots=120,BodyTool=80,BodySaw=92,BodyMore=105,BodyGrip=108;
float friendBody[11][BodySlots];
API(crewBodies) float* friendData(){return friendBody[0];}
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
 if(imprint::walking&&r<14)return; // pipes and rails are stepped over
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
// A lump torn out of the ground: eight corners pushed out of square. `ink`
// gives a corner its color from its place, its normal and a number of its own.
template<class F> void lump(V p,V size,int salt,F ink){
 V v[8];U c[8];
 for(int i=0;i<8;i++){
  const V n=norm(V{i&1?1.f:-1.f,i&2?1.f:-1.f,i&4?.8f:-.8f}+V{rand1(salt+i)-.5f,rand1(salt+i*3+1)-.5f,rand1(salt+i*5+2)-.5f});
  const V at=p+V{n.x*size.x,n.y*size.y,n.z*size.z}*(k*(.8f+.5f*rand1(salt+i*7)));v[i]=modelCam(at);c[i]=ink(at,n,rand1(salt+i*11));
 }
 constexpr int side[6][4]={{0,1,3,2},{4,6,7,5},{0,4,5,1},{2,3,7,6},{0,2,6,4},{1,5,7,3}};
 for(auto &f:side){tri(v[f[0]],v[f[1]],v[f[2]],c[f[0]],c[f[1]],c[f[2]]);tri(v[f[0]],v[f[2]],v[f[3]],c[f[0]],c[f[2]],c[f[3]]);}
}
// Alpha 64 is the renderer's emissive channel.
void shine(int a){
 for(int i=a;i<count;i++)verts[i].c=(verts[i].c&0xffffff)|0x40000000;
}
// How much of a Titan's own light still comes through the haze. The surface
// shader fades the body over the same stretch (opacity in alpine.js).
float ember=1;
void jewel(V a,V size,V color,int n=6){
 if(imprint::walking)return;
 if(ember<=.01f)return;
 size=size*ember;
 int from=count;float old=fade;fade*=.19f;
 oval(a,size,color,n);shine(from);fade=old;
}
void spire(V a,V b,float r,V col){
 if(ember<=.01f)return;
 r*=ember;
 int from=count;float old=fade;fade*=.36f;
 beam(a,b,r,0,col,5);shine(from);fade=old;
}
// Soft particles of dust, spray and cloud. The renderer reads alpha 1 to 9 as
// optical depth, so the rim of each one fades away completely.
struct Puff {V p;float r,thick;V col;};
Puff puffs[260];int puffed=0;
void puff(V p,float r,float thick,V col){if(gpu&&!imprint::walking&&puffed<260&&thick>.02f)puffs[puffed++]={p,r,thick,col};}
// Shear the pad in the two axes of its locked bearing. The ankle and
// shin stay connected, while the sole spans a real area on the hillside.
struct Sole {
 V x=axisX,y=axisY,z=axisZ,base;
 float pulse;
 Sole(int id,int side,float foot,bool hind=false){
  int i=(side>0)+2*hind;float *pad=soles[id][i],*f=feet[id]+2*i;
  base=pos(f[0],f[1],foot);
  float a=cos1(pad[0]),b=sin1(pad[0]);pulse=pad[3];
  axisX=x*a+y*b+z*pad[1];axisY=y*a-x*b+z*pad[2];
 }
 void contact(bool metal,V color){
  // Heel, metatarsal pad, and three splayed digits with a buried lip.
  for(int j=0;j<5;j++){
   V p=base+axisX*(j==0?metal?-60:-46:j==1?39:j==3?156:141)+axisY*(j<2?0:(j-3)*58);
   V a=axisX*(j==0?metal?78:62:j==1?105:39),b=axisY*(j==0?metal?73:62:j==1?97:26);
   float h=j<2?(metal?27:34):26;int n=farRig?6:10;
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
    puff(p,k*(38+(58+44*f)*spread),.62f*fadeOut,mix(soil,sand,.3f+.5f*f));
   }
  }
 }
 ~Sole(){axisX=x;axisY=y;axisZ=z;}
};
float bowOf(int id){return -acts[id][10];}
// Pitch and turn of the head with all that sits on it.
struct Nod{
 V x=axisX,y=axisY,z=axisZ;
 Nod(int i){
  const float w=gaits[i][7],a=acts[i][10];const V f=x*cos1(w)+y*sin1(w);axisY=y*cos1(w)-x*sin1(w);
  axisX=f*cos1(a)-z*sin1(a);axisZ=z*cos1(a)+f*sin1(a);
 }
 ~Nod(){axisX=x;axisY=y;axisZ=z;}
};
#include "titan-steel.h"
#include "titan-body.h"
// How far a Titan can be seen from this height. sightAt in giants.js agrees.
// How far off the one that `titanApart` draws is. 0 while it draws none.
float apart=0;
float titanSight(){return mix(12000,18000,sm(100,1600,h));}
// From high up the air is clear, and they stay more than a shadow in it.
float titanHaze(float d){const float far=titanSight();return sm(.7f*far,.985f*far,d)*(1-.8f*flightClarity());}
// Puts the surface code of its slot on whatever a guardian has drawn.
void tagged(int id){
 stop[id]=count;
 if(gpu)for(int i=start[id];i<count;i++)if((verts[i].c>>24)==255)
  verts[i].c=(verts[i].c&0xffffff)|(U(66+id)<<24);
}
// A kind without legs. It draws itself in a frame that looks ahead and stands
// upright at its own place, and calls `crown` for its jewel. `shaded` says
// that the surface shader wants its place on the skin instead of a color.
void unlegged(float *q,int id){
 const float death=q[8];k=q[3];age=T;const float d=apart?apart:root(sq(q[0]-X)+sq(q[1]-Y));
 low=d>1180*k||params[144]==2;farRig=d>4200*k&&!params[254];
 if(d>titanSight()+1100*k||death>=13||!visible({q[0],q[1],q[2]},2100*k))return;
 space({q[0],q[1],q[2]},q[4],k,d);
 plainX=axisX;plainY=axisY;plainZ=axisZ;ground=origin;
 const bool shaded=gpu&&h<3600;
 fade=shaded?0:sat(fog(d)*.42f+titanHaze(d)*.97f+(1-sm(0,1,q[12]))*.985f);
 ember=shaded?1-sm(.62f,1,mx(titanHaze(d),1-sm(0,1,q[12]))):1;
 start[id]=count;memset(afterPart[id],0,sizeof afterPart[id]);
 if(q[5]==4)worm(q,id,shaded);else wings(q,id,shaded);
 tagged(id);
}
void colossus(float *q,int id){
 if(!legged(int(q[5])))return unlegged(q,id);
 float t=q[6],hit=sm(.7f,0,q[7]),death=q[8];
 float sink=sm(0,5.3f,death)*1130;
 k=q[3];age=T;float x=q[0],y=q[1],z=q[2],d=apart?apart:root(sq(x-X)+sq(y-Y));
 low=d>1180*k||params[144]==2;
 farRig=d>4200*k&&!params[254];
 if(d>titanSight()||death>=6.7f||!visible({x,y,z+450*k},1850*k))return;
 space({x,y,z-sink*k},q[4],k,d);
 plainX=axisX;plainY=axisY;plainZ=axisZ;ground=origin;
 // The surface shader adds the air in front of a guardian by height, and
 // the mist it arrives from. Other views fade its colors here instead.
 bool shaded=gpu&&h<3600;
 fade=shaded?0:sat(fog(d)*.42f+titanHaze(d)*.97f+(1-sm(0,1,q[12]))*.985f);
 ember=shaded?1-sm(.62f,1,mx(titanHaze(d),1-sm(0,1,q[12]))):1;
 const float veil=fade;
 float bob=q[10],lean=q[11];
 bool rock=q[5]==0,metal=q[5]==2,bell=q[5]==3;
 Stance stance={q,id,t,q[9],bob,lean,hit,death<0};
 stance.join();
 V primary=metal?rgb(0x738b9c):bell?rgb(0x474d50):mix(rock?rgb(0x6d6860):rgb(0x4d5558),rgb(0xe0a171),hit*.46f);
 start[id]=count;
 memset(afterPart[id],0,sizeof afterPart[id]);
 if(id<boned)memset(bones[id],0,sizeof bones[id]);
 if(rock)cairn(stance);else if(metal)beacon(stance);else if(bell)bellwether(stance);else vesper(stance);
 {Region faceRegion(id,1);Torso bent(id);Nod tilt(id);
 int from=count;V top=stance.head+axisZ*buildOf(stance).poll;if(bell)vane(top,id,death<0);else crown(top,id,death<0,stance);bind(id,from,SKULL,stance.head,bodyFrame());}
 fade=veil;
 tagged(id);
 // The jewel and pieces of the crown fly. The smoke is a blast (blast.js).
 if(death>=0&&death<3.8f){
  for(int i=0;i<92;i++){
   float a=i*2.4f,b=rand1(i+283),r=death*(51+81*b);
   V p=pos(cos1(a)*r,sin1(a)*r,994+sink+death*(132*b-55)-97*death*death);
   stone(p,8+12*b,8+11*b,12+b*26,i%5?primary:rgb(0xffac41),4);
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
 if(d>titanSight()||!visible(mid,900*k))return;
 space(at,0,k,d);
 axisX=V{1-2*(y*y+z*z),2*(x*y+w*z),2*(x*z-w*y)}*k;
 axisY=V{2*(x*y-w*z),1-2*(x*x+z*z),2*(y*z+w*x)}*k;
 axisZ=V{2*(x*z+w*y),2*(y*z-w*x),1-2*(x*x+y*y)}*k;
 fade=gpu&&h<3600?0:sat(fog(d)*.42f+titanHaze(d)*.97f);
 ember=gpu&&h<3600?1-sm(.62f,1,titanHaze(d)):1;
 start[id]=count;
 memset(afterPart[id],0,sizeof afterPart[id]);
 if(id<boned)memset(bones[id],0,sizeof bones[id]);
 const float bob=q[10],lean=q[11];
 Stance s={q,id,q[6],q[9],bob,lean,0,false};s.part=int(l[0]);
 const int kind=int(q[5]);
 if(!kind)cairn(s);else if(kind==2)beacon(s);else if(kind==3)bellwether(s);else vesper(s);
 tagged(id);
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
  k=1;space(p,0,1,0);fade=.02f;ember=1;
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
 // A blow to the ground, from the fist or the foot of a Titan. Before it
 // lands a ring marks the place. Then earth flies, and a wall of dust rolls
 // out that takes many seconds to settle.
 const float since=q[9],size=q[11];
 space(landing,a,size,root(sq(X-landing.x)+sq(Y-landing.y)));
 low=root(range2(landing-modelTile))>1500;
 if(since<0){
  if(sq(X-landing.x)+sq(Y-landing.y)>sq(700))return;
  const float near=sm(-4,0,since);
  V prev;
  for(int i=0;i<=56;i++){
   V v=landing+V{r*cos1(TAU*i/56),r*sin1(TAU*i/56),0};
   v.z=elevation(v.x,v.y)+.25f;v=v-modelTile;
   if(i&&i%4){int b=count;rod(prev,v,.16f+.2f*near,.16f+.2f*near,rgb(0xff6128),4);shine(b);}
   prev=v;
  }
  return;
 }
 const V at=landing-modelTile;const bool air=q[10]<0;
 for(int j=0;j<(low?18:54)&&since<7;j++){
  // Clods as big as houses, on true ballistic paths.
  const float u=2.4f*j,b=rand1(j+45),g=rand1(j+145),v=(16+44*b)*root(size),up=(26+46*g)*root(size)*(air?.35f:1),e=r*.45f;
  V p=at+V{cos1(u)*(e+v*since),sin1(u)*(e+v*since),up*since-4.905f*since*since};
  const float floor=elevation(p.x+modelTile.x,p.y+modelTile.y);
  if(p.z<floor-3)continue;
  const float w=size*(1.8f+8.5f*b*b)*(air?1.5f:1);
  const V tone=j%3?mix(soil,basalt,.2f):soil*.75f;
  lump(p,V{w,w*.86f,w*1.1f}*(1.15f/k),j*8,[&](V,V n,float g){return tint(tone*(.8f+.4f*g),sat(dot(n,sun)*.73f+.27f+n.z*.18f));});
 }
 if(since<13){
  const float u=since/13,spread=1-sq(1-u),out=sm(1,.4f,u)*sm(0,.03f,u);
  for(int j=0,n=low?10:26;j<n;j++){
   const float a=TAU*j/n+rand1(j+12)*.5f,f=rand1(j+31),ring=j%3?1:.45f,far=r*(.7f+(2.6f+1.5f*f)*spread*ring);
   V p=at+V{cos1(a)*far,sin1(a)*far,0};
   if(air)p.z=p.z+size*(30*f-90*u*u);else p.z=elevation(p.x+modelTile.x,p.y+modelTile.y)+size*(10+(34+125*f*(2-ring))*root(u));
   puff(p,size*((air?30:34)+(air?62:84)*spread*(.7f+.6f*f)),(air?.5f:.66f)*out,mix(soil,sand,.3f+.5f*f));
  }
 }
}
// What lives around a guardian, besides its clouds (titan-air.js): birds that
// nest in it and the snow, dust or steam it sheds. None of it stops a shot.
void company(float *q,int id){
 float death=q[8],t=T+id*37.f;
 k=q[3];age=T;V at={q[0],q[1],q[2]};
 if(k<.5f||!legged(int(q[5])))return; // clouds and flocks belong to the ones as tall as weather
 float d=root(sq(at.x-X)+sq(at.y-Y));
 farRig=d>4200*k;
 float still=(1-sm(0,3,death))*sm(.3f,1,q[12]);
 space(at,q[4],k,d);
 // Each footfall shakes loose earth and snow from high up. It falls as fast
 // as anything falls, which from there takes a long time.
 for(int i=0;i<2&&still>.5f;i++){
  float u=(1-soles[id][i][3])*7;if(u<.4f||u>6.5f)continue;
  for(int j=0;j<6;j++){
   float f=rand1(j+i*9+id*31),t=u-.8f*f,a=TAU*rand1(j+i*5+77);if(t<0)continue;
   float down=mn(620*k,4.9f*t*t);
   puff(origin+V{cos1(a)*k*(210+50*f),sin1(a)*k*(210+50*f),k*(690+90*f)-down},k*(9+7*t),.42f*sm(6.2f,3.5f,u),mix(soil,{226,233,241},q[5]==0?.7f:.25f));
  }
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
// Draws the Titan of one slot by itself, for a picture of the whole globe: seen
// from `far` metres along (x, y, z), in metres east, north and up around the
// point it stands on. The corners go behind everything drawn so far, where
// the next pass writes over them, and nothing else changes. Returns how many.
int apartFirst=0;
API(titanApartFirst) int titanApartFirst(){return apartFirst;}
API(titanApart) int titanApart(int id,float x,float y,float z,float far){
 float *q=bodies[id];
 portrait::Restore a(eye),b(right),c(up),d(front),e(cameraTail),f(modelTail),g(modelTile),i(sun);
 portrait::Restore j(chartEast),l(h),m(T),n(airGone),o(grove::daylight),r(grove::dusk),v(ember),w(fade),u(k),aged(age);
 portrait::Restore all(riderBounds),chip(gpu),less(low),afar(farRig);portrait::Restore dust(puffed),drawn(count),most(vertexLimit);
 portrait::Restore edge(guard),off(apart),wide(viewScale),broad(aspect),lens(fov);
 const V way=norm({x,y,z});
 modelTile={q[0],q[1],q[2]};modelTail=cameraTail={};chartEast=1;guard=0;riderBounds=true;gpu=1;apart=far;
 // Nothing of it is cut off, and it is as fine as in a window of common size.
 viewScale=aspect=2;fov=600;
 // The surface shader works only near the ground. From up here colors do.
 h=mx(params[2],3700);T=params[3];vertexLimit=mx(vertexLimit,mn(count+200000,CAP));
 sun={params[176],params[177],params[178]};grove::daylight=params[174];grove::dusk=params[179];airGone=0;
 eye=modelTile+way*far;front=way*-1;right=norm(ab(way.z)>.99f?V{1,0,0}:V{-way.y,way.x,0});up=norm(cross(right,front));right=cross(front,up);
 apartFirst=count;
 if(lies[id][0])fallen(q,id);else colossus(q,id);
 for(int i=apartFirst;i<count;i++){const V p=verts[i].p;verts[i].p=way*far+right*p.x+up*p.y+front*p.z;}
 return count-apartFirst;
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
