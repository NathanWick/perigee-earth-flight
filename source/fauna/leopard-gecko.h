#pragma once
#include "bearded-dragon.h"
// Leopard gecko. A soft low body, a wide smiling head with real eyelids, and a
// plump ringed tail that stores its food. Grown ones are pale yellow with
// spots, young ones wear dark bands. Other geckos take their pelt, spots,
// smile, tongue and feet from here.
namespace beasts {
// Loose spots on the skin in the sleeve, nu along it by nt across, each a
// little out of line. u and t as in beardedDragonOn. seed is the animal's own.
struct LeopardGeckoSpots {float u0,u1,t0,t1;int nu,nt;float size;};
void leopardGeckoSpots(const Beast &b,int rows,const LeopardGeckoSpots &q,U seed,V middle,V rim){
 const int sides=b.near?6:5;Fans f(sides);
 for(int i=0;i<q.nu;i++)for(int j=0;j<q.nt;j++){
  const U s=seed+U(i*37+j*101);
  const float u=mix(q.u0,q.u1,(i+.5f+.7f*(rand1(s)-.5f))/q.nu),t=mix(q.t0,q.t1,(j+(i&1?.72f:.28f)+.5f*(rand1(s+1)-.5f))/q.nt);
  const CrocodilePlace o=beardedDragonOn(rows,u,t);const V side=cross(o.n,o.along);
  const float r=b.k*q.size*mix(.50f,1.30f,rand1(s+2));
  auto *k=f.add({o.p+o.n*(b.k*.0055f),o.n,middle});
  for(int e=0;e<=sides;e++){
   const float a=TAU*(e%sides)/sides,w=r*mix(.78f,1.2f,rand1(s+3+U(e%sides)));
   k[e]={o.p+o.n*(b.k*.0025f)+o.along*(w*1.12f*cos1(a))-side*(w*sin1(a)),o.n,rim};
  }
 }
}
// The skin itself. Give it to CrocodileSkin or to a jaw as Dye(&pelt,
// leopardGeckoSew). The tail has a crease at every third ring when plump is
// above 0, and its tip lifts and quivers with alert. spots may be null.
struct LeopardGeckoPelt {const Beast &b;Dye coat;int rows;float plump,alert;const LeopardGeckoSpots *spots;int n;V middle,rim;};
void leopardGeckoSew(const void *own,bool capA,bool capB,bool,bool){
 const LeopardGeckoPelt &q=*(const LeopardGeckoPelt*)own;const float seed=q.b.idle.seed;
 for(int r=0;r<q.rows;r++){
  const float v=float(q.rows-r)/q.rows;V c={};for(int i=0;i<sleeve.sides;i++)c=c+sleeve.p[r][i]*(1.f/sleeve.sides);
  const float g=(q.rows-r)%3?1+q.plump*.4f:1-q.plump;
  const V off=(axisY*(.060f*sin1(T*10-4.5f*v+TAU*seed))+axisZ*.085f)*(q.alert*v*v);
  for(int i=0;i<=sleeve.sides;i++)sleeve.p[r][i]=c+(sleeve.p[r][i]-c)*g+off;
 }
 stitch(q.coat,capA,capB);
 for(int i=0;i<q.n;i++)leopardGeckoSpots(q.b,q.rows,q.spots[i],U(seed*9973)+U(i*577),q.middle,q.rim);
}
// A big eye with an upright slit. Eyeball and both lids are one skin: the
// opening flattens to a line when it shuts. Without lids it never does.
void leopardGeckoEye(const Beast &b,V at,float r,V iris,V lid,float ahead,float slit=.25f,bool lids=true){
 if(crowdLOD>1)return;
 const float k=b.k*r,open1=!lids?1:foldBody>0?.06f:mn(b.idle.blink,1-.95f*sm(.6f,1,b.rest)*sm(.2f,.6f,sin1(T*.21f+TAU*b.idle.seed))),h=mx(.05f,open1);
 const V ink=rgb(0x17100f);
 for(int j=-1;j<=1;j+=2){
  const V c=pos(at.x,j*at.y,at.z);
  if(!b.near){oval(c,{r*.8f,r*.8f,r*.8f},ink,6);continue;}
  const V out=norm(norm(axisX)*ahead+norm(axisY)*(j*root(1-ahead*ahead))),up=norm(norm(axisZ)-out*dot(norm(axisZ),out)),side=cross(up,out);
  auto on=[&](float x,float z,float R){return c+side*(k*x)+up*(k*z)+out*(k*root(mx(0,R*R-x*x-z*z)));};
  static constexpr float A[]={1.55f,1.18f,1.07f,.90f,.45f,.10f},R[]={1.00f,1.12f,1.01f,1,1,1};const V C[]={lid,lid*.97f,ink,iris*.72f,iris,iris*1.08f};
  ::beasts::open(b.close?12:9);
  for(int i=0;i<6;i++){
   const float w=R[i]*sin1(A[i]),g=i<1?1:i<3?mx(.10f,h):h,z=i<1?0:-.30f*(1-h);ring(c,side*k,up*k,w,w*g,w*g,{float(i),0,0,0,0,0});
   for(int e=0;e<=sleeve.sides;e++){V &p=sleeve.p[i][e];const V d=p-c;p=on(dot(d,side)/k,dot(d,up)/k+z,R[i])-out*(i?0:.55f*k);}
  }
  stitch([&](const Spot &s){return C[int(s.u+.5f)];},false,false);
  Fans f(6);
  auto disc=[&](float x,float z,float w,float t,float lift,V col){
   auto *q=f.add({on(x,z,lift+.01f),norm(up+out*.4f),col});
   for(int i=0;i<=6;i++){const float a=TAU*(i%6)/6;q[i]={on(x+w*sin1(a),z+t*cos1(a),lift),norm(up+out*.4f),col};}
  };
// The slit is two halves, so that it bends with the ball.
  const float w=slit*sm(.05f,.7f,h),low=-.30f*(1-h);
  static constexpr float sx[]={0,.72f,1,-1,-.72f,0},sz[]={.74f,.42f,0,0,.42f,.74f};
  for(int g=-1;g<=1;g+=2){
   auto *q=f.add({on(0,low+g*.34f*h,1.05f),norm(up+out*.4f),ink});
   for(int i=0;i<=6;i++){const int e=i%6;q[i]={on(g*w*sx[e],low+g*h*sz[e],1.045f),norm(up+out*.4f),ink};}
  }
  disc(.24f*j,.36f*h-.30f*(1-h),.17f*h,.19f*h,1.09f,rgb(0xffffff));
  disc(-.26f*j,-.36f*h-.30f*(1-h),.08f*h,.08f*h,1.08f,rgb(0xdfe9f4));
 }
}
// The line of the mouth, once round the snout on the upper jaw in the sleeve.
// low is where it runs, corner where it ends, as angles; back its u there.
void leopardGeckoSmile(float back,float low,float corner,float r,V col){
 V p[10];float R[10];
 for(int i=0;i<10;i++){
  const float s=ab(i-4.5f)/4.5f,t=mix(low,corner,sm(.60f,1.05f,s));
  const CrocodilePlace o=beardedDragonOn(0,mix(.985f,back,(s-.11f)/.89f),i<5?t:PI-t);
  p[i]=o.p;R[i]=r*(1-.45f*s*s);
 }
 hose(p,R,10,[&](const Spot&){return col;},4);
}
// A broad tongue that runs along a path of five places as out goes from 0 to
// 1. The first place is its root in the mouth.
void leopardGeckoTongue(const V *way,float out,float wide,V col){
 V p[5];float r[5];
 for(int i=0;i<5;i++){
  const float s=4*(.04f+.96f*out)*i/4,f=mn(3,fl(s));const int e=int(f);const V &q=way[e],&w=way[e+1];const float u=s-f;
  p[i]=pos(mix(q.x,w.x,u),mix(q.y,w.y,u),mix(q.z,w.z,u));r[i]=wide*(i==4?.62f:i==3?1.12f:.9f);
 }
 hose(p,r,5,[&](const Spot &s){return col*(s.top>0?1.05f:.9f);},5,.42f);
}
// A small foot: a palm and five toes, each one low mound of six faces. pad
// widens the tips, for geckos that climb. Lengths in rig units.
struct LeopardGeckoFoot {float a[5],l[5],len,wide,pad;};
void leopardGeckoFoot(const Beast &b,float r,int side,const LeopardGeckoFoot &q,V skin,V tip){
 if(crowdLOD>1)return;
 if(!b.near){rod(pos(-.6f*r,0,.5f*r),pos(.8f*q.len,side*.12f*q.len,.2f*r),b.k*r*.8f,b.k*r*.45f,skin*.95f,b.far?3:4);return;}
 Fans f(6);const V up=norm(axisZ);
 auto mound=[&](float x,float y,float a,float l,float foot,float w,float end,float high,float at,V one,V two){
  const float c=cos1(a),s=sin1(a);
  auto on=[&](float e,float n,float z){return pos(x+e*c-n*s,y+e*s+n*c,z);};
  const float E[]={l,l*.86f,l*.12f,0,l*.12f,l*.86f},N[]={0,-end,-w,0,w,end};
  auto *k=f.add({on(l*at,0,high),up,mix(one,two,.3f)});
  for(int i=0;i<=6;i++){const int e=i%6;k[i]={on(E[e],N[e],e==3?foot:.002f),norm(up*.7f+norm(axisX*(c*(e==3?-1.f:e%5?0.f:1.f)-s*(N[e]>0?1.f:N[e]<0?-1.f:0))+axisY*(s*(e==3?-1.f:e%5?0.f:1.f)+c*(N[e]>0?1.f:N[e]<0?-1.f:0)))),e%5?one:two};}
 };
 mound(-1.25f*r,0,0,2.7f*r,.9f*r,1.02f*r,.95f*r,1.35f*r,.42f,skin,skin);
 for(int j=0;j<5;j++)mound(.25f*r,side*(j-2)*.30f*r,q.a[j]*side,q.l[j]*q.len,.75f*r,q.wide,q.wide*mix(.92f,2.1f,q.pad),q.wide*mix(1.9f,1.5f,q.pad),mix(.35f,.7f,q.pad),skin,tip);
}
void draw67(const Call &a){
 const float kit=1-sm(.10f,.34f,a.self.age),bull=a.self.male()?1-kit:0;
 Station body[]={
  {-.37f,.200f,.072f,.070f,.066f},{-.27f,.213f,.102f,.106f,.108f},{-.10f,.222f,.133f,.124f,.146f},{.08f,.224f,.131f,.122f,.142f},{.22f,.232f,.108f,.106f,.112f},
  {.31f,.246f,.090f,.086f,.086f},{.38f,.260f,.086f,.077f,.076f},{.44f,.272f,.088f,.072f,.072f}};
 Station end[]={{0,.200f,.072f,.070f,.066f},{.07f,.186f,.062f,.057f,.057f},{.18f,.158f,.088f,.077f,.076f},{.32f,.112f,.101f,.088f,.086f},{.48f,.076f,.084f,.073f,.071f},{.64f,.046f,.052f,.046f,.044f},{.78f,.024f,.022f,.021f,.020f},{.86f,.012f,.005f,.006f,.006f}};
 for(int i=2;i<7;i++){const float g=mix(1,.72f,kit);end[i].w*=g;end[i].up*=g;end[i].down*=g;}
 Plan plan={body,5,8,
  {-.255f,.080f,.192f,.150f,.142f,.036f,.10f,{.046f,.031f,.021f,.0155f,.018f},1.15f,.185f,.80f},
  {.215f,.080f,.200f,.140f,.138f,.036f,0,{.038f,.027f,.019f,.0145f,.017f},1.12f,.165f,.80f},
  Way::Scurry,.1f,.10f,.25f,.80f,.2f,.10f};
 Beast b=begin(67,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 // Flat on its belly, with its chin down and its feet out at the sides.
 plan.hind.splay+=.125f*b.rest;plan.fore.splay+=.125f*b.rest;plan.hind.sprawl-=.45f*b.rest;plan.fore.sprawl-=.45f*b.rest;
 body[5].z-=.020f*b.rest;body[6].z-=.055f*b.rest;body[7].z-=.085f*b.rest;
 const float own=TAU*b.idle.seed,go=b.move.go,meal=bonds::active?sat(bonds::active[11]):feeding,alive=foldBody>0?0.f:1.f;
 const float alert=alive*(1-b.rest)*mx(meal*(encounter::drinking?0.f:1.f),encounter::gaze(a.x,a.y,a.heading,a.id).weight*(1-.7f*go));
 // It stalks low, and leans into each step.
 b.bob-=.012f*go*b.ride;b.pitch-=.03f*go*b.ride;
 const V yellow=mix(rgb(0xf7d493),rgb(0xf8d67c),kit),white=rgb(0xfbf3e2),ink=mix(rgb(0x3d2a26),rgb(0x4b2c33),kit),lilac=rgb(0xcdb0a6);
 const bool far=b.far;
 auto coat=[&](const Spot &s){
  const float n=b.near?blot(s.x,s.y,s.z,.07f,3):.5f;
  if(s.u<0){
   const float v=-s.u,band=cos1(TAU*3*(v-.25f)),dark=far?.4f:edge(-.15f,.45f,band);
   const V c=mix(mix(yellow,white,.75f*sm(0,.2f,v)),mix(yellow,white,.6f),kit);
   return mix(c,mix(lilac,ink,mix(.30f,1,kit)),dark*mix(.55f,.95f,kit)*mix(edge(-.8f,.2f,s.top),1,sm(.45f,.8f,v)));
  }
  V c=mix(yellow,mix(yellow,white,.45f),edge(.4f,.7f,n));
  const float bar=cos1(TAU*(s.u-.155f)/.335f);
  c=mix(c,lilac,(1-kit)*.38f*edge(.1f,.8f,bar));
  c=mix(c,ink,.94f*kit*edge(-.05f,.35f,bar)*edge(.96f,.90f,s.u));
  const float low=mix(edge(.195f,.120f,s.z),edge(-.05f,-.55f,s.top),edge(.70f,.80f,s.u));
  return mix(c,white,.95f*low);
 };
 // Around the back from flank to flank, then the nape, then the tail.
 static constexpr LeopardGeckoSpots spots[]={{.02f,.76f,.12f,PI-.12f,8,5,.0195f},{.78f,.97f,.35f,PI-.35f,2,4,.0135f},{-.04f,-.88f,.25f,PI-.25f,6,3,.0185f}},
  few[]={{.05f,.90f,.3f,PI-.3f,5,3,.022f}},crown[]={{.12f,.62f,.42f,PI-.42f,4,3,.0120f}};
 const bool plain=kit>.98f||crowdLOD||far;const V rim=mix(ink,yellow,.22f);
 const int seen=crowdLOD;if(far)crowdLOD=2;
 const int rows=b.near?18:far?4:7;
 const LeopardGeckoPelt pelt{b,coat,rows,b.near?.075f:0,alert,b.near?spots:few,plain?0:b.near?3:1,ink,rim};
 const CrocodileSkin skin{b,Dye(&pelt,leopardGeckoSew),end,8,.42f,1.5f*(b.idle.seed-.5f),rows};
 {const bool close=b.close;b.close=false;hide(b,a.x,a.y,a.heading,a.id,Dye(&skin,crocodileSew));b.close=close;}
 crowdLOD=seen;
 auto limb=[&](const Spot &s,int,int j){
  V c=mix(mix(yellow,white,.35f),lilac,.25f*edge(.3f,.7f,s.u));
  c=mix(c,ink,mix(.38f,.45f,kit)*edge(.35f,.9f,sin1(s.u*31+own))*edge(.18f,.3f,s.u)*edge(-.4f,.3f,s.top));
  return mix(c,white,.6f*edge(-.1f,-.8f,s.side*j));
 };
 static constexpr LeopardGeckoFoot hind={{-.55f,-.18f,.12f,.45f,1.05f},{.62f,.88f,1,.96f,.70f},.078f,.0088f,0},fore={{-.85f,-.40f,.0f,.40f,.85f},{.70f,.93f,1,.93f,.70f},.062f,.0086f,0};
 {
  const bool close=b.close;b.close=false;if(far)crowdLOD=2;if(!b.near)b.legSides=3;
  const float rest=b.rest;b.rest=0;if(b.near)b.legSides=5;
  const V sole=mix(yellow,white,.35f)*.95f;
  legs(b,coat,limb,[&](int i,int j,const Leg &l){
   const V X=axisX,Y=axisY;const float t=j*(i>0?.25f:.40f),c=cos1(t),s=sin1(t);
   axisX=X*c+Y*s;axisY=Y*c-X*s;
   leopardGeckoFoot(b,l.r[4]*1.1f,j,i>0?fore:hind,sole,mix(sole,lilac,.35f));
   axisX=X;axisY=Y;
  });
  b.rest=rest;b.close=close;crowdLOD=seen;
 }
 // Every eleven seconds or so it licks its lips, or its own eye.
 const bool sip=encounter::drinking;
 const float beat=T/11+b.idle.seed,q=beat-fl(beat);const U turn=U(fl(beat))*31u+a.id*13u;
 const float calm=alive*(1-meal)*(1-.8f*go),lick=calm*sm(.02f,.055f,q)*(1-sm(.095f,.13f,q)),lap=sip?b.eat*sm(.1f,.9f,sin1(7*T+own)):0;
 const float left=rand1(turn)>.5f?1.f:-1.f,high=rand1(turn+5)>.4f?1.f:.25f;
 const float gape=alive<1?.05f:sip?.09f*b.eat:.26f*b.eat*sm(-.2f,.9f,sin1(5.1f*T+own))+.13f*lick;
 b.headAngle-=.35f*gape*(1-b.eat);b.headYaw+=.07f*b.move.wave(1,.10f);
 {
  Head head(b);
  const float big=mix(mix(1.02f,1.09f,bull),1.20f,kit);axisX=axisX*(big*(.87f-.05f*kit));axisY=axisY*big;axisZ=axisZ*big;b.k*=big;
  static constexpr Station upper[]={{-.125f,.000f,.056f,.050f,.045f},{-.065f,.008f,.104f,.069f,.046f},{.01f,.013f,.128f,.075f,.048f},{.07f,.013f,.122f,.074f,.048f},{.13f,.005f,.099f,.059f,.042f},{.185f,-.002f,.080f,.047f,.036f},{.227f,-.008f,.060f,.036f,.029f},{.252f,-.013f,.033f,.021f,.018f}},
   lower[]={{-.125f,-.028f,.054f,.026f,.040f},{-.05f,-.036f,.106f,.026f,.050f},{.02f,-.038f,.121f,.022f,.044f},{.09f,-.040f,.108f,.014f,.034f},{.16f,-.040f,.080f,.010f,.024f},{.216f,-.038f,.058f,.008f,.017f},{.244f,-.036f,.029f,.006f,.010f}};
  const V face=mix(mix(yellow,white,.12f),mix(ink,yellow,.14f),kit),lip=mix(white,yellow,.15f),pink=rgb(0xe9949a),line=mix(ink,face,.15f);
  auto top=[&](const Spot &s){
   V c=mix(face,lip,mix(.8f,.92f,kit)*edge(.05f,-.42f,s.top));
   // Young ones have a pale band round the nape.
   c=mix(c,mix(yellow,white,.4f),kit*edge(-.045f,-.075f,s.x));
   return mix(c,pink*.6f,edge(-.88f,-.97f,s.top)*edge(-.02f,.05f,s.x));
  };
  auto under=[&](const Spot &s){return mix(lip,pink,edge(.72f,.92f,s.top));};
  struct Top {LeopardGeckoPelt pelt;bool near;V line;} skull={{b,top,0,0,0,crown,plain||!b.near?0:1,ink,mix(ink,face,.22f)},b.near,line};
  iguanaJaws(b,upper,8,lower,7,gape,{-.05f,0,-.03f},Dye(&skull,[](const void *o,bool x,bool y,bool,bool){
   const Top &q=*(const Top*)o;leopardGeckoSew(&q.pelt,x,y,false,false);
   if(q.near)leopardGeckoSmile(.24f,-.80f,-.05f,.0046f,q.line);
  }),under);
  if(b.near){
   const float s=left,e=high;
   const V way[]={{.13f,0,-.030f},{.215f,s*.050f,-.022f},{.200f,s*.090f,-.006f+.012f*e},{.165f,s*(.104f+.006f*e),.006f+.034f*e},{.118f,s*(.116f+.004f*e),-.004f+.056f*e}},
    dip[]={{.13f,0,-.030f},{.21f,0,-.032f},{.25f,0,-.040f},{.275f,0,-.052f},{.29f,0,-.068f}};
   leopardGeckoTongue(sip?dip:way,sip?lap:lick,.020f,pink);
   for(int j=-1;j<=1;j+=2){
    oval(pos(-.050f,j*.107f,.008f),{.010f,.007f,.016f},mix(face,ink,.65f),6);
    oval(pos(.228f,j*.032f,.004f),{.0055f,.0045f,.0048f},ink,5);
   }
   b.idle.blink=mn(b.idle.blink,1-.9f*lick*edge(.5f,1.f,high));
  }
  if(!far)leopardGeckoEye(b,{.090f,.081f,.041f},b.near?.040f*(1+.08f*kit):.022f,rgb(0xdcb274),mix(mix(yellow,white,.6f),face,.35f),.42f);
  b.k/=big;
 }
}
}
