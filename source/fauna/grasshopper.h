#pragma once
#include "carpenter-ant.h"
// Grasshopper. Green, or now and then brown, with a saddle-shaped neck shield,
// a long face, straight speckled wing covers and huge hind legs. It crawls with
// planted feet, leaps when in a hurry, and sings with its thighs on its wings.
namespace beasts {
// One leap, over a stride: height and slope of the body, nose up above 0.
constexpr float grasshopperWhen[]={0,.12f,.30f,.42f,.56f,.72f,.88f,1};
constexpr float grasshopperRise[]={-.03f,-.06f,.20f,.39f,.47f,.34f,.05f,-.03f};
constexpr float grasshopperTilt[]={.02f,.12f,.35f,.30f,.06f,-.14f,-.10f,.02f};
// Where a toe is at moment t of a leap that covers far. Pair 2 are the hind legs.
V grasshopperToe(const RedKingCrabFrame &f,const RedKingCrabLeg &l,int pair,float t,float far){
 const bool hind=pair==2;const float duty=mn(hind?.34f:.24f,(hind?.80f:.30f)/mx(.1f,far)),land=hind?.31f-duty:.87f;
 const V at=l.stand;const float k2=1/dot(axisZ,axisZ),front=at.x+(hind?.10f:.13f);
 float s=t-land;s-=fl(s);
 if(s<duty)return {front-far*s,at.y,at.z};
 s=(s-duty)/(1-duty);
 // Hind legs trail out straight behind, the others hang folded.
 V d=f.at(hind?V{l.root.x-1.19f,.20f,.17f}:V{at.x-.10f,.72f*at.y,.085f})-origin;
 d={dot(d,axisX)*k2,ab(dot(d,axisY))*k2,dot(d,axisZ)*k2};
 const V left={front-far*duty,at.y,at.z},down={front,at.y,at.z};
 return mix(mix(left,d,sm(0,hind?.18f:.30f,s)),down,sm(hind?.42f:.55f,1,s));
}
// A thin line on a surface with normal n, always facing out. Lay them all at once.
void grasshopperLine(int &m,V a,V z,V n,float wa,float wz,V col){
 if(m>630){morphoLay(1,m/2-1,true,false);m=0;}
 const V w=norm(cross(z-a,n));
 morphoNet[m++]={a-w*wa,n,col};morphoNet[m++]={a+w*wa,n,col};morphoNet[m++]={z-w*wz,n,col};morphoNet[m++]={z+w*wz,n,col};
}
void grasshopperLay(int m){if(m)morphoLay(1,m/2-1,true,false);}
// The pair of closed wing covers, a steep roof over the abdomen: place along
// the body, height of the ridge, half width, and how far the side hangs down.
struct GrasshopperWing {
 static constexpr int n=9;float at[n],x[n],z[n],w[n],h[n];
 GrasshopperWing(float len){
  static constexpr float R[n][4]={{.090f,.388f,.126f,.105f},{-.020f,.392f,.140f,.125f},{-.150f,.389f,.139f,.130f},{-.300f,.379f,.128f,.126f},{-.450f,.363f,.108f,.117f},{-.590f,.346f,.084f,.102f},{-.690f,.332f,.058f,.080f},{-.750f,.320f,.030f,.045f},{-.775f,.312f,.004f,.008f}};
  for(int i=0;i<n;i++){at[i]=i/(n-1.f);x[i]=.09f+(R[i][0]-.09f)*len;z[i]=R[i][1];w[i]=R[i][2];h[i]=R[i][3];}
 }
 // u from the shield to the tip, v from the ridge to the lower edge.
 V on(float u,float v,int j)const{
  const float s=sin1(v*PI*.5f),c=1-cos1(v*PI*.5f);
  return pos(curve(x,at,n,u),j*curve(w,at,n,u)*mix(v,s,.6f),curve(z,at,n,u)-curve(h,at,n,u)*mix(v,c,.6f));
 }
 V normal(float u,float v,int j)const{return norm(cross(on(u,v+.05f,j)-on(u,v-.05f,j),on(u-.03f,v,j)-on(u+.03f,v,j))*float(-j));}
};
void draw93(const Call &a){
 Beast b=loose(a,.9f);const Move &m=b.move;
 const float own=TAU*b.idle.seed,k=b.k,kid=1-sm(.10f,.55f,a.self.grown);
 const bool dead=foldBody>0,male=a.self.male(),ridden=a.mounted||bonds::ridden();
 if(!a.swimming)contact(a.x,a.y,.62f*k,.32f*k,a.d,a.z,rgb(0x3c4833),true);
 static constexpr Station tail[]={{-.625f,.285f,.014f,.014f,.014f},{-.590f,.280f,.046f,.042f,.046f},{-.480f,.268f,.076f,.066f,.080f},{-.330f,.256f,.097f,.080f,.102f},{-.180f,.250f,.111f,.088f,.120f},{-.060f,.250f,.115f,.090f,.124f},{.000f,.250f,.080f,.070f,.090f}};
 static constexpr Station chest[]={{-.135f,.250f,.060f,.060f,.060f},{-.100f,.250f,.116f,.100f,.128f},{.000f,.254f,.133f,.115f,.146f},{.100f,.260f,.130f,.115f,.138f},{.200f,.275f,.112f,.105f,.115f},{.270f,.290f,.086f,.085f,.085f},{.330f,.300f,.050f,.060f,.060f}};
 static constexpr Station cover[]={{-.060f,.258f,.145f,.143f,.155f},{.060f,.262f,.146f,.139f,.148f},{.160f,.272f,.136f,.128f,.135f},{.250f,.290f,.124f,.122f,.112f},{.315f,.302f,.112f,.114f,.100f}};
 // The face hangs straight down: x is measured down from the neck, z ahead.
 static constexpr Station skull[]={{-.128f,.072f,.030f,.026f,.030f},{-.112f,.074f,.066f,.056f,.055f},{-.065f,.082f,.095f,.086f,.082f},{.000f,.088f,.099f,.093f,.092f},{.065f,.092f,.090f,.080f,.088f},{.125f,.093f,.075f,.060f,.070f},{.168f,.090f,.056f,.042f,.050f},{.186f,.086f,.030f,.022f,.028f}};
 static constexpr float cut[]={-.545f,-.475f,-.400f,-.320f,-.235f,-.150f};
 static constexpr RedKingCrabLeg walk[]={
  {{.205f,.085f,.195f},{.400f,.245f,.004f},{.400f,.235f,.004f},.185f,.200f,.105f,.20f,.003f,.9f,{.034f,.026f,.019f,.018f,.017f,.014f,.012f,.008f},.008f,{.15f,.7f,1}},
  {{.060f,.100f,.175f},{.110f,.365f,.004f},{.110f,.345f,.004f},.195f,.210f,.110f,.20f,.003f,.9f,{.035f,.026f,.019f,.018f,.017f,.014f,.012f,.008f},.008f,{0,.7f,1}},
  {{-.070f,.140f,.240f},{-.470f,.265f,.006f},{-.660f,.330f,.006f},.575f,.590f,.140f,.10f,0,2.2f,{.026f,.020f,.023f,.019f,.018f,.020f,.017f,.009f},.006f,{-.5f,0,1}}};
 // ---- Pose
 const float leap=dead?0:sm(.75f,1.15f,m.speed/root(.9f*k)),calm=ridden?.3f:1,crawl=m.go*(1-leap);
 const float far=m.sweep/(mx(.05f,m.duty)*mx(.05f,m.go)),t=m.cycle-fl(m.cycle),big=mn(1,far/1.6f)*calm;
 auto over=[&](const float *v){return curve(v,grasshopperWhen,8,t)*leap;};
 const float still=dead?0:1-m.go,rest=dead?0:b.rest,eat=dead?0:sat(b.eat)*still,calmly=still*(1-eat);
 const bool drinks=encounter::drinking;
 // It sings in bouts with both thighs, and between them sways to judge a jump.
 const float bout=T*.42f+own,sing=ridden?0:calmly*(male?1:.45f)*sm(.25f,.60f,sin1(bout)),saw=sin1(T*21+own);
 const float peer=calmly*(1-rest)*sm(-.45f,-.8f,sin1(bout))*sin1(T*1.9f+own);
 Beast s=b;s.move.go=crawl;s.move.sweep*=1-leap;
 HoneybeePose P;
 P.body=redKingCrabStand(s,dead?.06f:.085f*rest+.030f*eat-over(grasshopperRise)*big,.11f*eat-over(grasshopperTilt)*mix(.3f,1,calm)-.05f*(1-eat)*(1-rest));
 P.body.o=P.body.o+axisY*(.045f*peer);
 const float pump=dead?0:sin1(T*2.6f+own);
 P.rear=honeybeeTurn(P.body,{-.06f,0,.25f},.020f*pump+.035f*m.wave(2)*(1-leap)+(dead?-.12f:.04f*rest),0,1+.012f*pump);
 const V neck={.285f,0,.300f};
 P.head=honeybeeTurn(P.body,neck,.24f*eat+.10f*rest+.9f*over(grasshopperTilt)*calm+(dead?.3f:.03f*pump*eat),(1-eat)*(.13f*calmly*(sm(-.2f,.2f,sin1(T*.83f+own))-.5f)+.3f*headTurn)-.10f*peer,1+.14f*kid);
 P.head.o=P.body.at(neck);
 // ---- Colours
 const bool brown=b.idle.seed>.72f;
 auto tint=[&](U green,U earth){return mix(rgb(brown?earth:green),rgb(brown?0xb99a6a:0xa9cf56),.35f*kid);};
 const V skin=tint(0x7fae35,0x8f6c40),light=tint(0xc6d07a,0xcdb283),deep=tint(0x466f22,0x553c22),wood=rgb(brown?0x86643c:0x7d5a35),ink=rgb(0x2b2015),red=mix(rgb(0xc23a22),rgb(0xc98a4a),.4f*kid);
 auto coat=[&](const Spot &e){return mix(mix(skin,deep,.25f*sm(.4f,1,e.top)),light,.8f*sm(.02f,-.75f,e.top))*(1+.06f*sin1(43*e.x+5*e.top));};
 // From afar a few rings are enough.
 static constexpr Station lean[]={chest[0],chest[2],chest[3],chest[6]},plain[]={tail[0],tail[2],tail[4],tail[6]};
 const RedKingCrabShell trunk0(b.far?lean:chest,b.far?4:7),shield(cover,5),face(skull,8);
 const GrasshopperWing wing(mix(1.f,.34f,kid));
 {
  RedKingCrabOn on(P.rear);
  auto rings=[&](const Spot &e){
   // Every plate darkens towards its rear edge, which lies over the next one.
   int i=0;while(i<6&&e.x>cut[i])i++;
   const float edge=b.near&&i?sm(.034f,.0f,e.x-cut[i-1]):.12f;
   return mix(mix(coat(e),rgb(brown?0xb07a3c:0xc7b144),.35f*sm(-.30f,-.60f,e.x)),deep,.75f*edge);
  };
  const RedKingCrabShell rear(b.far?plain:tail,b.far?4:7);
  if(!b.near)carpenterAntSkin(b,rear,12,rings);
  else{
   open(8);rear.hoop(-.620f);rear.hoop(-.590f);
   for(float x:cut){rear.hoop(x-.004f,-.003f);rear.hoop(x+.004f,.004f);}
   rear.hoop(-.060f);rear.hoop(0);stitch(rings);
  }
  // The female's short digging prongs. A male's tail ends in a blunt keel.
  if(b.near)for(int j=-1;j<=1;j+=2)rod(pos(-.60f,.018f*j,male?.262f:.285f),male?pos(-.650f,.006f*j,.302f):pos(-.685f,.016f*j,.285f+.030f*j),k*(male?.030f:.018f),k*(male?.016f:.004f),male?skin:deep,b.close?5:4);
 }
 {
  RedKingCrabOn on(P.body);
  shield.strap(b,.175f);
  carpenterAntSkin(b,trunk0,9,coat);
  // Wing covers, each in one sheet with an inner face.
  const int across=b.near?4:crowdLOD>1?1:2,along=b.near?8:b.far?2:4;
  for(int j=-1;j<=1;j+=2)for(int in=0;in<(b.near?2:1);in++){
   const bool flip=(j>0)==(in>0);const int cols=in?1:across,rows=in?4:along;
   for(int r=0;r<=rows;r++)for(int i=0;i<=cols;i++){
    const float u=float(r)/rows,v=float(i)/cols;const V n=wing.normal(mn(u,.95f),mx(.04f,v),j)*(in?-1.f:1.f);
    const V c=mix(mix(mix(wood,skin,.75f*sm(.30f,.0f,v)*sm(1.f,.6f,u)),skin,.8f*kid),light,.30f*sm(.35f,.5f,v)*sm(.75f,.5f,v))*(1.03f-.16f*sm(.7f,1,v)+.05f*sin1(37*u+5*i));
    morphoNet[r*(cols+1)+(flip?cols-i:i)]={wing.on(u,v,j)+n*(in?.006f*k:0),n,in?c*.6f:c};
   }
   morphoLay(cols,rows,false,false);
  }
  if(b.near){
   // Fine spots in uneven rows, different on every animal.
   Fans spots(4);const float full=1-kid;
   for(int j=-1;j<=1;j+=2)for(int i=0;i<(b.close?12:8);i++){
    const float u=.17f+.76f*rand1(U(i*5+(j>0)+int(own*999))),v=.30f+.62f*(i%4+.7f*rand1(U(i*11+3+(j>0))))/4;
    const float r=(.008f+.006f*rand1(U(i*17+1)))*(b.close?1:1.3f)*full;const V n=wing.normal(u,v,j),c=wing.on(u,v,j)+n*(.004f*k),e=norm(axisX-n*dot(axisX,n)),w=cross(n,e),col=mix(wood,ink,.72f);
    auto *rim=spots.add({c,n,col});for(int g=0;g<=4;g++){const float q=-TAU*(g%4)/4;rim[g]={c+(e*(cos1(q)*2.3f)+w*sin1(q))*(k*r),n,col};}
   }
  }
  // The saddle: an open sheet over the shoulders with a point behind and a
  // rounded flap on each side.
  const int arc=b.close?11:b.near?10:b.far?4:6,deepest=b.near?4:b.far?1:2;const float low=-.42f;
  auto place=[&](float v,float u,float out){
   const float turn=mix(low,PI-low,v),top=sin1(turn),flap=sq(sq(2*v-1)),keel=.004f*sq(sq(sq(mx(0,top))));
   const float back=mix(.055f,-.050f,sm(.45f,1,top))+.10f*flap,front=.312f-.055f*flap;
   return shield.on(mix(front,back,u),turn,out+keel+.010f*sq(sq(2*u-1)));
  };
  for(int r=0;r<=deepest;r++)for(int i=0;i<=arc;i++){
   const float v=float(i)/arc,u=float(r)/deepest,top=sin1(mix(low,PI-low,v));
   const V n=norm(cross(place(v+.03f,u,0)-place(v-.03f,u,0),place(v,u+.05f,0)-place(v,u-.05f,0))*-1.f);
   V c=mix(mix(skin,deep,.22f*sm(.55f,1,top)),light,.75f*mx(sm(.12f,.0f,v),sm(.88f,1,v)));
   c=mix(c,light,.55f*sm(.22f,.0f,ab(top-.62f)));
   morphoNet[r*(arc+1)+arc-i]={place(v,u,.003f),n,c};
  }
  morphoLay(arc,deepest,false,false);
  if(b.near){
   int q=0;
   auto line=[&](float v,float u,float v1,float u1,float w,V c){
    const V p=place(v,u,.006f),z=place(v1,u1,.006f),o=P.body.at({.15f,0,.27f});V n=(p+z)*.5f-o;n=norm(n-axisX*(dot(n,axisX)/(k*k)));
    grasshopperLine(q,p,z,n,k*w,k*w,c);
   };
   // Three grooves across the back, and a dark bar on each cheek of the saddle.
   for(int g=0;g<3;g++)for(int i=0;i<5;i++){const float e=5,f=.24f+.52f*i/e;line(f,.30f+.17f*g,f+.52f/e,.30f+.17f*g,.0032f,mix(skin,deep,.75f));}
   for(int j=0;j<2;j++)for(int i=0;i<3;i++){const float f=.205f;line(j?1-f:f,.04f+.25f*i,j?1-f:f,.04f+.25f*(i+1),.012f-.002f*i,mix(deep,ink,.55f));}
   // Seams of the chest above the middle and hind legs.
   for(int j=0;j<2;j++)for(int g=0;g<2;g++)for(int i=0;i<2;i++){
    auto at=[&](float e){const float turn=mix(.05f,-.85f,e);return trunk0.on(.045f-.095f*g+.045f*e,j?turn:PI-turn,.004f);};
    const V p=at(i/2.f),z=at((i+1)/2.f);V n=axisY*(j?1.f:-1.f)-axisZ*(.25f*i);grasshopperLine(q,p,z,norm(n),k*.005f,k*.005f,deep);
   }
   grasshopperLay(q);
  }
 }
 // ---- Head
 RedKingCrabFrame F=honeybeeTurn(P.head,{0,0,0},1.45f);
 const float chew=eat*(drinks?.3f:1)*(.5f+.5f*sin1(T*9+own))+.12f*calmly*(.5f+.5f*pump);
 {
  RedKingCrabOn on(F);
  carpenterAntSkin(b,face,11,[&](const Spot &e){
   // A pale face with two ridges, darker cheeks and a dark bar below the eye.
   const float front=sm(.35f,.75f,e.top),ridge=front*sm(.18f,.0f,ab(ab(e.side)-.32f));
   V c=mix(skin,light,.45f*front+.45f*sm(.05f,.15f,e.x)+.35f*ridge);
   return mix(c,deep,.50f*sm(.20f,.0f,ab(e.top-.12f))*sm(.02f,.05f,e.x)*sm(.15f,.10f,e.x)+.3f*sm(-.06f,-.11f,e.x));
  });
  if(b.near){
   oval(pos(.170f,0,.128f),{.026f,.038f,.014f},mix(skin,light,.6f),6);
   for(int j=-1;j<=1;j+=2){
    oval(pos(.188f,j*(.022f+.020f*chew),.098f),{.030f,.024f,.030f},mix(ink,wood,.35f),5);
    const float w=sin1(T*5.3f+own+1.8f*j)*(.25f+.75f*eat);
    rod(pos(.150f,.052f*j,.070f),pos(.226f+.016f*w,j*(.050f-.012f*chew),.120f+.012f*w),k*.009f,k*.005f,mix(skin,wood,.45f),4);
   }
  }
  if(eat>.001f&&!drinks&&!b.far){
   // A blade of grass, pulled in from one side.
   const float w=.03f*sin1(T*9+own),pull=.05f*sin1(T*1.1f+own);V p[5];static constexpr float R[]={.016f,.019f,.017f,.012f,.003f};
   for(int i=0;i<5;i++){const float u=i/4.f;p[i]=pos(.200f-.05f*u+.10f*u*u+w*u,.02f+(.34f+pull)*u*eat,.115f+.09f*u);}
   hose(p,R,5,[&](const Spot &e){return mix(rgb(0x5f9a2c),rgb(0x9cc650),.5f+.5f*e.top);},b.close?5:4,.3f);
  }
 }
 {
  RedKingCrabOn on(P.head);
  const V iris=rgb(brown?0x4a2c18:0x5b2f1a);
  Fans discs(6);
  for(int j=-1;j<=1;j+=2){
   if(b.far){
    // From afar an eye is a flat patch on the cheek.
    if(crowdLOD>1)continue;
    const V n=norm(axisY*float(j)+axisX*.30f),c=pos(.088f,.096f*j,.045f),e=cross(norm(axisZ),n)*.024f,g=norm(axisZ)*.046f;
    auto *rim=discs.add({c,n,iris*1.35f});
    for(int i=0;i<=6;i++){const float t=-TAU*(i%6)/6;rim[i]={c+(e*cos1(t)+g*sin1(t))*k,n,iris*1.35f};}
    continue;
   }
   honeybeeEye(b,pos(.108f,.080f*j,.045f),{.046f,.036f,.062f},axisY*float(j)+axisX*.55f+axisZ*.22f,iris);
   // Short feelers. They search one after the other, and lie back in the air.
   const float w=sin1(T*2.3f+own+1.7f*j)*(1-.6f*m.go)*(dead?0:1),up=dead?-.10f:.115f+.035f*w-.09f*rest-.05f*eat;
   const V A=pos(.170f,.030f*j,.050f),C=pos(.375f-.05f*leap,j*(.120f+.030f*w),.075f+up);
   const V p[]={A,mix(A,C,.18f)+axisZ*.018f,mix(A,C,.58f)+axisZ*.028f,C};static constexpr float R[]={.0125f,.0085f,.0100f,.0080f};
   if(b.near)hose(p,R,4,[&](const Spot &e){return mix(mix(skin,wood,.6f),ink,.65f*sm(.3f,1,e.u));},b.close?5:4);
   else rod(p[0],p[3],k*.010f,k*.010f,mix(wood,ink,.3f),3);
  }
 }
 // ---- Legs
 RedKingCrabLeg legs[]={walk[0],walk[1],walk[2]};
 if(leap>0)for(int i=0;i<3;i++)legs[i].stand=mix(legs[i].stand,grasshopperToe(P.body,walk[i],i,t,far),leap);
 const V high={-.400f+.020f*saw,.215f,.085f+.028f*saw};
 legs[2].stand=mix(legs[2].stand,high,sing);legs[2].sleep=mix(legs[2].sleep,high,sing);
 V J[2][4];
 const V Z=norm(axisZ);
 if(crowdLOD>1){
  int q=0;const V side=axisX*.022f;
  for(int i=0;i<3;i++)for(int j=-1;j<=1;j+=2){
   const V h=P.body.at(legs[i].root,j),e=pos(legs[i].stand.x+(i<2?.10f*(1-leap)*m.wave(1,.5f*((i+(j>0))&1)):0),j*legs[i].stand.y,legs[i].stand.z);
   const V n=i<2?e:bendAt(h,e,.575f*k,.62f*k,axisZ-axisX*.5f);
   for(int g=0;g<(i<2?1:2);g++)for(int f=-1;f<=1;f+=2){
    const V w=side*(i<2?1:g?.9f:2.6f)*float(f),col=g?red:skin;
    morphoNet[q++]={(g?n:h)-w,Z,col};morphoNet[q++]={(g?n:h)+w,Z,col};morphoNet[q++]={(g?e:n)-w*.5f,Z,col};morphoNet[q++]={(g?e:n)+w*.5f,Z,col};
   }
  }
  grasshopperLay(q);return;
 }
 U got=0;s.close=false;
 redKingCrabLegs(s,P.body,legs,3,[&](const Spot &e,int i,int j){
  const int h=j>0;
  if(i==2&&!(got>>h&1)){
   // The finished skin of a hind leg tells where its joints are.
   const int n=sleeve.n-1,step=n/4,r[]={0,b.far?1:step,b.far?2:3*step,n};
   for(int g=0;g<4;g++){V c={};for(int v=0;v<sleeve.sides;v++)c=c+sleeve.p[r[g]][v];J[h][g]=c*(1.f/sleeve.sides);}
   got|=1u<<h;
  }
  if(i<2)return mix(mix(skin,light,.35f-.3f*e.top),wood,.5f*sm(2.2f,3.4f,e.u));
  if(e.u<.6f)return skin;
  const V c=mix(red,light,.75f*sm(1.10f,1.18f,e.u)*sm(1.36f,1.26f,e.u));
  return mix(mix(ink,c,sm(1.04f,1.12f,e.u)),mix(red,wood,.5f),sm(2.9f,3.2f,e.u));
 },{0,.05f,.075f,.36f});
 int q=0;Fans thorns(3);
 for(int h=0;h<2;h++){
  const int j=h?1:-1;const V A=J[h][0],B=J[h][1],d=norm(B-A),side=norm(axisY-d*dot(axisY,d)*1.f)*-1.f,top=cross(d,side),out=side*float(-j);
  // The thigh: thick near the body, thin before the knob of the knee.
  static constexpr float R[][4]={{.00f,.026f,.036f,.036f},{.07f,.040f,.070f,.066f},{.20f,.049f,.094f,.086f},{.42f,.043f,.083f,.075f},{.70f,.026f,.046f,.042f},{.86f,.021f,.033f,.031f},{.95f,.028f,.041f,.037f},{1.035f,.018f,.024f,.021f}};
  care::segment(-1,j,0,A,B);
  open(b.close?9:b.near?8:b.far?3:6);
  for(int i=b.far;i<8;i+=b.near||!i?1:b.far?3:2)ring(mix(A,B,R[i][0]),side*k,top*k,R[i][1],R[i][2],R[i][3],{R[i][0],0,0,0,0,0});
  stitch([&](const Spot &e){
   const float outer=sm(.1f,.7f,-j*e.side);
   V c=mix(mix(skin,light,.42f*outer+.45f*sm(-.4f,-.9f,e.top)),deep,.45f*sm(.55f,.95f,e.top));
   return mix(c,ink,.80f*sm(.89f,.95f,e.u));
  },true,!b.far);
  if(!b.near){care::finishLeg();continue;}
  // Herringbone on the outer face, between an upper and a lower rib.
  auto on=[&](float u,float v){
   int i=0;while(i<6&&u>R[i+1][0])i++;const float f=(u-R[i][0])/(R[i+1][0]-R[i][0]);
   auto of=[&](int e){return mix(R[i][e],R[i+1][e],f);};
   return mix(A,B,u)+(top*(v*of(v>0?2:3))+out*(root(mx(0,1-v*v))*of(1)+.0035f))*k;
  };
  const int many=b.close?9:7;const V mark=mix(deep,ink,.25f);
  for(int i=0;i<many;i++)for(int v=-1;v<=1;v+=2){
   const float u=.20f+.60f*i/(many-1);const V p=on(u+.035f,0),c=on(u,.36f*v),z=on(u-.045f,.70f*v);
   grasshopperLine(q,p,c,norm(out+top*(.2f*v)),k*.0055f,k*.0055f,mark);grasshopperLine(q,c,z,norm(out+top*(.5f*v)),k*.0055f,k*.0040f,mark);
  }
  for(int i=0;i<4;i++)for(int v=-1;v<=1;v+=2)grasshopperLine(q,on(.12f+.18f*i,.74f*v),on(.30f+.18f*i,.74f*v),norm(out+top*(.7f*v)),k*.005f,k*.005f,light);
  // Two rows of thorns down the back of the shin.
  const V E=J[h][2],w=norm(E-B),back=norm(cross(w,side))*-1.f;
  for(int i=0;i<(b.close?6:4);i++)for(int v=-1;v<=1;v+=2){
   const float u=.34f+.62f*i/(b.close?5:3);
   redKingCrabThorn(thorns,mix(B,E,u)+back*(k*.014f)+side*(k*.008f*v),back+side*(.55f*v)+w*.55f,.048f,.0095f,light,ink);
  }
  care::finishLeg();
 }
 grasshopperLay(q);
}
}
