#pragma once
// Eastern box turtle. A high brown dome with yellow rays on every plate, a low
// keel, a hooked beak and orange scales on the front legs. It walks slowly and
// stretches its neck to look about. To rest it draws everything in, closes the
// belly plate against the shell, and peeps out now and then.
#include "gala-pagos-tortoise.h"
namespace beasts {
// Bright rays from the middle of each plate, and a blotch on each border plate.
// A young one has only a small spot in the middle.
void boxTurtlePattern(const Beast &b,const GreenSeaTurtleShell &q,const TortoiseRings &m,float pup,V light,V deep){
 static constexpr float A[]={1,.72f,.30f,0,.30f,.72f,1},B[]={0,-1,-.70f,0,.70f,1,0};
 const U own=U(b.idle.seed*9973);
 Fans fans(6);
 for(int i=0;i<13;i++){
  const int c=m.n[i],rays=i<5?8:7;if(c<3)continue;
  const V o=m.mid[i];
  for(int r=0;r<rays;r++){
   auto any=[&](int n){return rand1(own+U(i*97+r*13+n));};
   const float e=(r+.5f+.4f*(any(0)-.5f))*c/rays;const int f=int(e);
   const V d=mix(m.rim[i][f%c],m.rim[i][(f+1)%c],e-f)-o;
   // Some rays are broken off to a blotch at the edge.
   const float from=mix(any(1)<.22f?.52f:.12f+.14f*any(2),0,pup),to=mix(.78f+.12f*any(3),.30f,pup),wide=(.15f+.12f*any(4))*(1+1.7f*pup);
   const V col=mix(light,deep,.7f*any(5));
   auto knot=[&](float u,float v,V c){
    const float t=mix(from,to,u),w=v*wide*mix(from,to,.25f+.6f*u),x=o.x+d.x*t-d.y*w,y=o.y+d.y*t+d.x*w;
    const V p=q.on(x,y),n=q.normal(x,y);return bodyChip::Knot{pos(p.x,p.y,p.z)+n*(b.k*(q.bulge*(1-t*t)+.0022f)),n,c};
   };
   bodyChip::Knot *k=fans.add(knot(.55f,0,col));
   for(int j=0;j<7;j++)k[j]=knot(A[j],B[j],mix(col,deep,.35f));
  }
 }
 for(int i=0;i<25;i++){
  // Bars and blotches of all sizes, most of them leaning, wide at the rim.
  const float tone=rand1(own+U(i*31+7)),tall=mix(.30f+.58f*rand1(own+U(i*17+3)),.32f,pup),lean=(rand1(own+U(i*23+5))-.5f)*.11f;
  auto knot=[&](float u,float v,V c){
   const float a=TAU*i/25+lean*(u-.4f)+v*(.034f+.052f*tone);const V p=mix(q.at(1,a),q.at(.865f,a),mix(.05f,tall,u)),n=norm(q.normal(p.x,p.y)+axisX*cos1(a)*.4f+axisY*sin1(a)*.4f);
   return bodyChip::Knot{pos(p.x,p.y,p.z)+n*(b.k*.0025f),n,c};
  };
  bodyChip::Knot *k=fans.add(knot(.45f,0,mix(light,deep,.5f*tone)));
  for(int j=0;j<7;j++)k[j]=knot(1-A[j],j%3?B[j]:.35f*(tone-.5f),mix(light,deep,.3f+.5f*tone));
 }
}
struct BoxTurtleCoat {V dark,mark,pale,horn,iris;};
ONE_COPY void boxTurtleHead(const Beast &from,float size,const BoxTurtleCoat &c){
 Beast b=from;Head head(b);
 axisX=axisX*size;axisY=axisY*size;axisZ=axisZ*size;b.k*=size;
 static constexpr Station skull[]={{-.055f,-.004f,.066f,.060f,.060f},{.000f,.004f,.082f,.074f,.068f},{.055f,.008f,.088f,.078f,.070f},{.105f,.004f,.080f,.070f,.066f},{.145f,-.003f,.062f,.057f,.058f},{.172f,-.010f,.045f,.046f,.047f},{.190f,-.016f,.028f,.033f,.034f},{.198f,-.022f,.012f,.018f,.018f}};
 shell(b,skull,8,[&](const Spot &s){
  const V v=mix(c.pale,b.near?c.dark:mix(c.dark,c.mark,.55f),sm(-.45f,.05f,s.top));
  return mix(v,c.horn,sm(.74f,.88f,s.u)*sm(-.60f,-.25f,s.top));
 },11,13);
 if(b.near){
  // Yellow and orange scales, no two alike, over the crown and the cheeks.
  static constexpr float S[][4]={{.18f,1.571f,.060f,.24f},{.34f,1.571f,.065f,.22f},{.52f,1.571f,.060f,.20f},{.26f,1.08f,.060f,.17f},{.43f,1.06f,.055f,.16f},{.60f,1.20f,.050f,.16f},
   {.14f,.62f,.055f,.20f},{.28f,.56f,.055f,.16f},{.20f,.12f,.065f,.17f},{.36f,.10f,.060f,.13f},{.11f,-.30f,.050f,.18f},{.27f,-.36f,.070f,.16f},{.44f,-.42f,.065f,.14f}};
  const U own=U(b.idle.seed*9973);
  {
   Fans fans(6);
   for(int i=0;i<13;i++)for(int j=i<3?1:-1;j<=1;j+=2){
    const float *q=S[i];const V v=mix(c.mark,c.pale,rand1(own+U(i*5)));
    greenSeaTurtleScale(fans,q[0],j>0?q[1]:PI-q[1],q[2],q[3],.0024f*b.k,v,mix(v,c.dark,.30f));
   }
  }
  const float last=sleeve.n-1;
  for(int j=-1;j<=1;j+=2){
   auto skin=[&](float u,float turn){return crocodileOn(last*u,j>0?turn:PI-turn).p;};
   static constexpr float lip[][2]={{.975f,-.85f},{.90f,-.50f},{.78f,-.40f},{.64f,-.44f},{.52f,-.32f}};
   for(int i=0;i<4;i++)rod(skin(lip[i][0],lip[i][1]),skin(lip[i+1][0],lip[i+1][1]),b.k*.0034f,b.k*(i<3?.0034f:.001f),c.dark*.45f,4);
   oval(skin(.935f,.95f),{.005f,.005f,.0045f},anatomy::ink,5);
  }
  // The hook of the upper beak.
  rod(pos(.182f,0,-.020f),pos(.193f,0,-.053f),b.k*.024f,b.k*.006f,mix(c.horn,c.pale,.4f),8);
 }
 if(!b.far)almond(b,{.103f,b.near?.0560f:.070f,.022f},b.near?.0270f:.019f,c.iris,mix(c.dark,c.mark,.35f),.36f,.50f,-.14f);
}
constexpr float boxTurtleRim[]={.425f,.430f,.432f,.422f,.405f,.394f,.390f,.392f,.402f,.420f,.446f,.468f,.476f};
constexpr float boxTurtleEdge[]={.338f,.328f,.300f,.272f,.254f,.246f,.242f,.240f,.238f,.236f,.236f,.240f,.244f};
constexpr TortoiseLimb boxTurtleLimbs[]={
 {{-.265f,.165f,.210f},-.315f,.255f,.140f,.140f,{.086f,.082f,.066f,.056f,.066f},1.10f,{-.12f,.10f,.26f},{-.23f,.12f,.120f},4,.032f,3,3},
 {{.225f,.170f,.275f},.325f,.275f,.165f,.160f,{.088f,.078f,.064f,.055f,.066f},1.04f,{.14f,.11f,.27f},{.21f,.13f,.130f},5,.034f,6,3}};
void draw60(const Call &a){
 Beast b=loose(a,.24f);
 const bool dead=foldBody>0,male=a.self.male();
 const float pup=1-sm(.15f,.55f,a.self.grown),k=b.k,own=TAU*b.idle.seed;
 if(dead)b.rest=b.eat=0;
 b.ride=a.mounted||bonds::ridden()?.45f:1;
 b.move.trot=0; // It never does more than walk.
 // The head dips under the border and goes in first, then the shell comes down.
 const float hid=sm(0,.65f,b.rest),in=sm(.25f,1,b.rest),stand=1-in,dip=.12f*sin1(PI*hid);
 b.rest=in;
 if(!a.swimming&&!dead&&a.d<92)contact(a.x,a.y,.46f*k,.40f*k,a.d,a.z,rgb(0x444527),true);
 const float stretch=dead?0:sm(.2f,.8f,sin1(T*.31f+own))*(1-.7f*b.move.go)*(1-b.eat)*(1-hid);
 // Shut in its shell it looks out while its eyes are open.
 const float peep=dead?0:sm(.9f,1,in)*sm(.35f,.75f,-sin1(T*.21f+own));
 const float warm=rand1(U(b.idle.seed*9973)+3);
 const V brown=mix(rgb(0x3b291b),rgb(0x54422f),pup),umber=mix(rgb(0x5a3d22),rgb(0x6d573c),pup);
 const V light=mix(rgb(0xf6c244),rgb(0xefa533),warm),deep=mix(rgb(0xd98a26),rgb(0xc8701f),warm);
 const float gay=male?1:.55f;
 const BoxTurtleCoat coat={mix(rgb(0x4d3a28),rgb(0x5f3d22),gay),mix(rgb(0xb98336),rgb(0xe8862a),gay),mix(rgb(0xd9b668),rgb(0xf7c554),gay),rgb(0xa98d58),male&&!pup?rgb(0xc2301c):rgb(0x8a5526)};
 const TortoiseSkin limb={mix(coat.dark,umber,.4f),rgb(0x33261b),mix(coat.mark,coat.pale,.35f),rgb(0x4a3a2a)};
 static constexpr float under=.135f;
 // Closing, the belly plate rises in front and behind to meet the border.
 const GreenSeaTurtleShell shape={boxTurtleRim,boxTurtleEdge,(male?.640f:.655f)-.02f*pup+.003f*b.idle.breath*(1-b.move.go),under,.62f,.42f,.014f,.024f,mix(.80f,.50f,in)};
 TortoiseHips hips;V root;
 // Folding, the elbows stay in under the border.
 TortoiseLimb limbs[]={boxTurtleLimbs[0],boxTurtleLimbs[1]};
 for(TortoiseLimb &l:limbs){const float s=1-.5f*sm(0,.4f,in);l.upper*=s;l.lower*=s;}
 {
  TortoiseFrame frame(b,under,stretch);
  // A little more roll than its large cousin, and it tips up to peep.
  TortoiseFrame sway(.012f*peep,.06f*peep,.022f*b.move.wave(1,.05f)*b.ride*stand);
  static TortoiseRings rings;for(int &n:rings.n)n=0;
  greenSeaTurtleShell(b,shape,[&](const Spot &s){
   const float n=blot(s.x+own,s.y,s.z,.15f)-.5f;
   if(s.top<0){
    // Horn below. The gaps for head and legs are dark while it is open.
    const float gap=sm(.80f,.84f,s.u)*sm(.10f,.24f,ab(s.x))*mx(stand,s.x>0?.85f*peep:0);
    return mix(mix(mix(rgb(0xb08a4c),brown,.35f+1.1f*n),umber,.5f*sm(.8f,1,s.u)),brown*.45f,gap);
   }
   if(s.top>19.f){
    const V c=mix(brown,umber,s.side>-.5f?.7f+n:.2f);
    return b.near?mix(c,brown*.6f,.75f*s.u):mix(c,light,s.side>-.5f&&int(s.top)&1?.75f:.05f);
   }
   if(b.near)rings.see(s);
   const V c=mix(umber,brown,sm(0,.6f,s.u)*(.7f+.3f*s.side))*(1+.4f*n);
   if(b.near)return mix(c,brown*.5f,.9f*sm(.91f,1,s.u));
   return mix(mix(c,mix(light,deep,.4f),(s.side>0?b.far?.38f:.95f:.05f)*mix(1,.35f,pup)*sm(0,.5f,s.u)*(1-sm(.82f,1,s.u))),brown,.5f*sm(.8f,1,s.u));
  });
  if(b.near){
   boxTurtlePattern(b,shape,rings,pup,light,deep);
   // The keel, light on each plate and dark in the seams.
   static constexpr float K[]={.50f,.345f,.16f,-.03f,-.22f,-.40f,-.58f};V c[7];float r[7];
   for(int i=0;i<7;i++){
    const V p=shape.on(K[i]*shape.rim[K[i]<0?12:0],0);
    c[i]=pos(p.x,p.y,p.z+(i&1?shape.bulge:-.002f)-.004f);r[i]=i%6?mix(.013f,.017f,pup):.004f;
   }
   hose(c,r,7,[&](const Spot &s){return mix(brown,light,.85f*sq(sin1(3*PI*s.u)));},6);
   // Seams of the belly plate; the one across is its hinge.
   auto seam=[&](float x,float y,float X,float Y,float r){rod(pos(x,y,under+.04f*in),pos(X,Y,under+.04f*in),k*r,k*r,brown*.55f,3);};
   seam(.05f,-.17f,.05f,.17f,.006f);seam(-.19f,0,.17f,0,.003f);seam(-.11f,-.12f,-.11f,.12f,.003f);
  }
  if(!b.far){
   const float l=male?mix(.05f,.10f,a.self.grown):.045f,w=.03f*sin1(T*.6f+own)*(dead?0:1),t=.24f*in;
   const V c[]={pos(-.36f+.6f*t,0,.215f+.3f*t),pos(-.455f+t,.3f*w,.195f+.3f*t),pos(-.47f-.4f*l+t,.6f*w,.185f-.5f*l+.4f*t),pos(-.47f-.7f*l+t,w,.170f-l+.6f*t)};const float r[]={.044f,.036f,male?.026f:.020f,.006f};
   hose(c,r,4,[&](const Spot &s){return mix(limb.skin,limb.fold,.5f*sm(.2f,-.6f,s.top));},b.near?7:4);
  }
  hips=tortoiseHips(b,limbs);root=pos(mix(.20f,.02f+.12f*peep,hid),0,mix(.245f,.30f-.05f*peep,hid));
 }
 TortoiseReach poses[]={
  {{.530f,0,.400f},{.045f,0,.130f},.06f},{{.520f,0,.520f},{.010f,0,.150f},-.10f},{{.585f,0,.165f},{.120f,0,-.050f},.82f},
  {mix(V{.100f,0,.215f},V{.300f,0,.122f},peep),{.050f,0,.005f},-.02f-.08f*peep},{{.540f,0,.250f},{.090f,0,.010f},.15f}};
 for(TortoiseReach &p:poses)p.joint.z-=dip;
 tortoiseLegs(b,limbs,hips,limb,a.swimming);
 b.rest=hid;
 tortoiseNeck(b,a,root,poses,stretch,.084f,.069f,[&](const Spot &s){
  // Broken yellow stripes along it, paler under the throat.
  const float line=sm(.25f,.75f,sin1(5*angleOf(s.top,s.side)+1.3f)*sin1(38*s.x+2*s.side+own)+.35f*sm(.1f,-.6f,s.top));
  return mix(coat.dark,mix(coat.mark,coat.pale,.5f),b.near?.85f*line:.45f);
 });
 boxTurtleHead(b,1.10f*(1+.20f*pup),coat);
}
}
