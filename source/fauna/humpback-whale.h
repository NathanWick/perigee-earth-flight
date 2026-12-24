#pragma once
// Humpback whale. A stocky body with a pleated throat, bumps on a flat head,
// wing-long knobbly flippers, a stub of a fin on a hump and sawn flukes.
// The helpers here also serve other whales with pleats.
#include "orca.h"
namespace beasts {
// How far the back arches into a dive (0..1), and then how far the tail lifts.
// It keeps time with orcaRoll.
struct HumpbackDive {float arch=0,lift=0;};
HumpbackDive humpbackDive(const Call &a){
 if(foldBody>0||a.mounted||bonds::ridden())return {};
 const float t=a.phase*.42f+TAU*rand1(encounter::identity(a.id));
 return {sm(.1f,1.f,sin1(t-1.5f)),sm(.1f,1.f,sin1(t-2.4f))};
}
// The throat and lower jaw in one skin, from the navel to the chin. Its folds
// are real ones: every other column lies `deep` lower. Behind the mouth its
// upper edge is hidden in the body.
struct HumpbackThroat {
 const Fish &f;int n;float X[16],Z[16],W[16],Up[16],Dn[16];
 HumpbackThroat(const Fish &fish,const Station *q,int count):f(fish),n(count){
  for(int i=0;i<n;i++){X[i]=q[i].x;Z[i]=q[i].z;W[i]=q[i].w;Up[i]=q[i].up;Dn[i]=q[i].down;}
 }
 // g is the angle round the section: 0 left, a quarter up, three quarters down.
 V rest(float x,float g,float lift=0)const{
  const float c=cos1(g),s=sin1(g);
  return {x,c*(curve(W,X,n,x)+lift),curve(Z,X,n,x)+s*(curve(s>0?Up:Dn,X,n,x)+lift)};
 }
 // paint(Spot,fold): fold is 1 at the bottom of a groove.
 template<class Paint> void draw(Paint paint,int pleats,int rows,float deep)const{
  const Beast &b=f.b;const int lid=b.far?2:b.near?6:4;
  if(!b.close){rows=crowdLOD>1?3:b.far?5:b.near?rows*2/3:rows/2;pleats=crowdLOD>1?2:b.far?3:b.near?pleats*2/3:pleats/2;}
  const int S=lid+2*pleats;
  static bodyChip::Knot knot[24][48];
  for(int r=0;r<=rows;r++){
   const float t=float(r)/rows,x=mix(X[0],X[n-1],t-.06f*sin1(TAU*t));
   const float show=deep*sm(X[0],X[0]+.22f,x)*sm(X[n-1],X[n-1]-.14f,x);
   for(int i=0;i<=S;i++){
    const int e=i%S;const float g=e<=lid?.5f*TAU*e/lid:.5f*TAU+.5f*TAU*(e-lid)/(2*pleats),s=sin1(g);
    const float fold=e>lid&&(e-lid)&1&&!b.far?sm(-.12f,-.40f,s):0;
    const V o=rest(x,g,-show*fold);
    knot[r][i]={f.place(o),{},paint(Spot{t,o.x,o.y,o.z,cos1(g),s},fold*sm(0,.004f,show))};
   }
  }
  for(int r=0;r<=rows;r++)for(int i=0;i<=S;i++)
   knot[r][i].n=norm(cross(knot[r][(i+1)%S].p-knot[r][(i+S-1)%S].p,knot[int(mn(rows,r+1))][i].p-knot[int(mx(0,r-1))][i].p));
  if(bodyChip::grid(S,rows,[&](int i,int j){return knot[j][i];}))return;
  static Corner c[2][48];
  for(int r=0;r<=rows;r++){
   Corner *now=c[r&1],*was=c[~r&1];
   for(int i=0;i<=S;i++){const bodyChip::Knot &k=knot[r][i];now[i]=bead(k.p,sheen(k.n,k.col),k.n);}
   if(r)for(int i=0;i<S;i++){soft(was[i],was[i+1],now[i]);soft(was[i+1],now[i+1],now[i]);}
  }
 }
};
// A blade like Fish::fin, with knobs on every other row of its front edge and
// teeth along its back edge.
void humpbackBlade(const Fish &f,const FishFin &q,int j,float knob,float saw,Dye paint,int rows,int chord){
 const Beast &b=f.b;
 if(!b.close){rows=crowdLOD>1?2:b.far?4:b.near?rows*2/3:rows/2;chord=b.near?8:b.far?4:6;}
 auto way=[&](V a,V m,V c,float v){V p=mix(mix(a,m,v),mix(m,c,v),v);p.y*=j;return p;};
 open(chord);
 for(int r=0;r<=rows;r++){
  const float left=1-float(r)/rows,v=mn(.985f,1-left*root(root(left)));
  V lead=way(q.front,q.lead,q.tip,v),trail=way(q.back,q.trail,q.tip,v);
  const V across=lead-trail,ahead=norm(across);
  const float some=b.far?0:sm(.10f,.25f,v)*sm(1.f,.93f,v),bump=some*(r&1?.6f+.4f*sin1(r*2.3f):0);
  lead=lead+ahead*(knob*bump);trail=trail+ahead*(saw*some*(r&1?1.f:-.3f));
  const V m=(lead+trail)*.5f,wide=lead-trail;
  const V along=norm(way(q.front,q.lead,q.tip,mn(1,v+.05f))+way(q.back,q.trail,q.tip,mn(1,v+.05f))-way(q.front,q.lead,q.tip,mx(0,v-.05f))-way(q.back,q.trail,q.tip,mx(0,v-.05f)));
  V N=norm(cross(along,ahead));if(N.z<0)N=N*-1.f;
  const float thick=mx(.0015f,q.thick*(1-.80f*v));
  for(int i=0;i<=sleeve.sides;i++){
   const float a=-j*TAU*(i%sleeve.sides)/sleeve.sides,c=cos1(a),s=sin1(a);
   const V p=m+wide*(.5f*c)+N*(thick*s*(.68f+.32f*c));
   sleeve.p[r][i]=f.place(p+q.sway*(v*v));sleeve.at[r][i]={v,p.x,p.y,p.z,c,s};
  }
  sleeve.n++;
 }
 stitch(paint);
}
// A low dome on the skin at p: a bump, or a barnacle if its middle is dark.
// along is a direction on the skin.
void humpbackBump(Fans &fans,V p,V out,V along,float r,float high,V rim,V middle){
 const V a=norm(along),n=norm(out-a*dot(out,a)),c=cross(n,a);
 bodyChip::Knot *q=fans.add({p+n*high,n,middle});
 for(int i=0;i<=fans.faces;i++){
  const float g=-TAU*(i%fans.faces)/fans.faces;const V d=a*cos1(g)+c*sin1(g);
  q[i]={p+d*r-n*(.25f*high),norm(n*.6f+d),rim};
 }
}
void draw49(const Call &a){
 Beast b=loose(a);
 const float grown=a.self.grown,young=1-grown,cow=a.self.male()?0:grown;
 const float turn=dolphinTilt(a,.7f),blow=orcaRoll(a,.12f),own=TAU*b.idle.seed;
 const HumpbackDive dive=humpbackDive(a);
 auto sag=[&](float x){return -.17f*dive.arch*sq(x-.1f)+.24f*dive.lift*sq(mx(0,-.25f-x));};
 Station body[]={
  {-1.04f,0,.020f,.030f,.030f},{-.92f,.002f,.036f,.062f,.058f},{-.76f,.004f,.070f,.108f,.100f},{-.55f,.006f,.135f,.172f,.158f},
  {-.32f,.004f,.210f,.250f,.225f},{-.08f,0,.270f,.296f,.275f},{.16f,0,.302f,.312f,.300f},{.38f,0,.300f,.306f,.296f},
  {.56f,.002f,.270f,.256f,.250f},{.70f,.012f,.234f,.188f,.120f},{.82f,.022f,.198f,.132f,.060f},{.93f,.030f,.152f,.094f,.036f},
  {1.02f,.034f,.100f,.064f,.026f},{1.07f,.034f,.052f,.042f,.018f},{1.09f,.034f,.014f,.014f,.008f}};
 for(Station &s:body)s.z+=sag(s.x);
 const float tempo=a.phase*1.45f,wide=1+.05f*cow-.08f*young,deep=1-.05f*young;
 // A slow stroke, then a glide.
 Fish f(b,body,15,{tempo+.38f*sin1(tempo*.56f),1.05f,.165f*(1+.2f*b.move.gallop),.26f,2.2f,true,0},wide,1,deep);
 const V black=mix(rgb(0x20262d),rgb(0x3a444d),.6f*young),back=mix(rgb(0x2f3942),rgb(0x4c5963),.6f*young),white=rgb(0xeceeea),fold=rgb(0x4e4a50),shell=rgb(0xc9c6b4);
 // Some are nearly white below, others nearly black.
 const float pale=.25f+.6f*rand1(encounter::identity(a.id)+49);
 auto coat=[&](const Spot &s){
  const float low=sm(-.02f,-.26f,s.z-sag(s.x))*sm(-.62f,-.12f,s.x)*(1-.45f*sm(.75f,1.1f,s.x));
  const float m=blot(s.x+own,s.y,s.z,.10f);
  return mix(mix(black,back,sm(-.1f,.9f,s.top))*(.94f+.12f*m),white,sm(.52f,.72f,low*(.45f+.40f*pale)+.62f*(m-.5f)+.10f));
 };
 f.skin([&](const Spot &s){return s.x>.60f&&s.top<-.45f?black*.7f:coat(s);},31,18);
 // Feeding, the jaw drops and the throat fills.
 const float bite=encounter::drinking||foldBody>0?0:b.eat*(.60f+.40f*sin1(2.1f*T+own)),gap=.40f*bite+.004f*b.idle.breath;
 Station jaw[]={
  {-.12f,-.100f,.100f,.050f,.150f},{.02f,-.080f,.200f,.080f,.216f},{.20f,-.060f,.284f,.080f,.262f},{.40f,-.050f,.296f,.060f,.276f},
  {.58f,-.035f,.280f,.040f,.262f},{.74f,-.016f,.245f,.020f,.222f},{.88f,0,.200f,.014f,.170f},{1.f,.012f,.148f,.012f,.118f},
  {1.08f,.018f,.094f,.010f,.074f},{1.125f,.022f,.040f,.008f,.036f},{1.14f,.023f,.008f,.004f,.008f}};
 for(Station &s:jaw){
  s.z+=sag(s.x)-gap*mx(0,s.x-.50f);s.w*=wide;s.up*=deep;
  s.down*=deep*(1+.32f*bite*sm(-.1f,.4f,s.x)*sm(1.1f,.7f,s.x));
 }
 const HumpbackThroat throat(f,jaw,11);
 throat.draw([&](const Spot &s,float d){
  if(s.top>.2f&&s.x>.6f)return mix(black,rgb(0x9a6a6c),sm(.02f,.15f,bite));
  Spot q=s;q.z=-.045f+.25f*s.top+sag(s.x);
  return mix(coat(q),fold,.72f*d);
 },11,16,.013f);
 if(b.near){
  FishFrame head(f,.70f);
  // Baleen hangs from the upper lip, seen when the mouth opens.
  for(int j=-1;j<=1;j+=2){
   Corner p={},q={};
   for(int i=0;i<=9;i++){
    const float x=.64f+.043f*i;V o=f.rest(x,-.35f,j,-.012f),d=o;d.z-=mn(.115f,.75f*gap*(x-.50f))*sm(1.06f,.90f,x)+.002f;d.y*=.94f;
    const V n=norm(axisY*float(j)+axisX*.3f),hair=i&1?rgb(0x4a4a42):rgb(0x77715f);
    const Corner g=bead(pos(o.x,o.y,o.z),sheen(n,hair),n),h=bead(pos(d.x,d.y,d.z),sheen(n,hair*1.2f),n);
    if(i){if(j>0){soft(p,g,q);soft(q,g,h);}else{soft(p,q,g);soft(q,h,g);}}
    p=g;q=h;
   }
  }
  almond(b,{.585f,f.rest(.585f,.12f).y-.010f,f.rest(.585f,.12f).z},.021f*(1+.3f*young),rgb(0x4a3527),back*1.2f,.22f,.72f,.05f);
  // Two blowholes behind a low ridge.
  for(int j=-1;j<=1;j+=2)oval(pos(.625f,j*.017f,f.middle(.625f)+f.above(.625f)-.004f),{.017f,.005f+.006f*blow,.0045f},rgb(0x07090c),7);
 }
 if(b.near){
  Fans fans(6);const float k=b.k,big=.55f+.45f*grown;
  auto top=[&](float x,float h,int j,float r){humpbackBump(fans,f.on(x,h,j),f.on(x,h,j,.05f)-f.on(x,h,j),f.on(x+.01f,h,j)-f.on(x-.01f,h,j),r*k,.8f*r*k,back,back*1.7f);};
  auto low=[&](float x,float g,float r,float high,V rim,V mid){const V p=f.place(throat.rest(x,g));humpbackBump(fans,p,f.place(throat.rest(x,g,.05f))-p,f.place(throat.rest(x+.01f,g))-f.place(throat.rest(x-.01f,g)),r*k,high*k,rim,mid);};
  for(int i=0;i<6;i++)top(.70f+.062f*i,1.f,1,.018f-.0010f*i);
  for(int j=-1;j<=1;j+=2)for(int i=0;i<7;i++){
   top(.68f+.055f*i,.28f+.05f*sin1(i*2.6f),j,.0165f);
   if(i<5)top(.72f+.065f*i,.74f,j,.0140f);
   const float g=.30f+.10f*sin1(i*1.9f+j);
   if(i<6)low(.72f+.063f*i,j>0?-g:.5f*TAU+g,.0165f,.013f,back,back*1.7f);
  }
  // Barnacles gather on the chin and the lip of a grown whale.
  for(int i=0;i<14;i++){
   const float u=rand1(U(i)+900),v=rand1(U(i)+950);
   low(1.10f-.13f*u,.75f*TAU+(v-.5f)*1.9f,(.007f+.006f*v)*big*sm(.2f,.7f,grown),.006f*big*sm(.2f,.7f,grown),shell,shell*.45f);
  }
 }
 const float live=1-foldBody,slow=f.s.phase*.5f;
 for(int j=-1;j<=1;j+=2){
  // The flippers row like wings, one a little after the other, and steer.
  const float s=live*sin1(slow+.25f*j),c=live*cos1(slow+.25f*j),up=.19f*s-.05f*dive.arch-.22f*j*turn-.05f*b.rest;
  const float z=sag(.4f);
  humpbackBlade(f,{{.51f,.19f,-.160f+z},{.33f,.60f,-.250f+z},{-.10f,.80f,-.420f+z},{.07f,.51f,-.265f+z},{.29f,.18f,-.170f+z},.036f,
   {.07f*c-.16f*dive.arch+.12f*bite,-.10f*sq(s)-.05f*dive.arch,up}},j,.019f,.005f,[&](const Spot &q){
    const float m=blot(q.x+own,q.y,q.z,.09f);
    // White below and along the front edge, dark above with pale flecks.
    const float light=q.top<-.05f?1-.7f*sm(.62f,.74f,m)*sm(.8f,.3f,pale):mx(sm(.72f,.95f,q.side),.85f*sm(.64f,.74f,m+.16f*q.u-.05f));
    return mix(back,white,light*sm(.02f,.20f,q.u));
   },22,8);
  // Each has its own black and white under the flukes.
  const float x=-.88f;auto at=[&](float u,float y){return V{x-u*.37f,y*.43f,.003f+sag(x-u*.37f)};};
  humpbackBlade(f,{at(0,-.01f),at(.30f,.66f),at(1.06f,1),at(.84f,.44f),at(.64f,-.01f),.026f,f.drag(x-.22f,.38f)},j,.002f,.011f,[&](const Spot &q){
   if(q.top>-.05f)return mix(back,black,q.u);
   const float m=blot(q.x*1.3f+own,q.y,.3f,.13f)+.25f*(pale-.5f);
   return mix(black,white,sm(.40f,.52f,m)*sm(.94f,.82f,q.u)*sm(-.9f,-.6f,q.side)*sm(.04f,.16f,q.u));
  },16,8);
 }
 // A low, thick fin on a step of the back. Behind it, the knuckles of the tail.
 const float g=bonds::ridden()?-.10f:0;auto fin=[&](float x,float z){return V{x+g,0,z+.55f*g+sag(x+g)};};
 f.fin({fin(-.10f,.25f),fin(-.27f,.325f),fin(-.44f,.312f),fin(-.40f,.27f),fin(-.52f,.13f),.050f,{0,0,0}},1,[&](const Spot &s){return mix(back,black,s.u);},crowdLOD>1?6:9,10);
 if(b.near)f.crest(-.90f,-.52f,[](float u){return .011f*sq(sin1(TAU*2*u))*sm(0,.15f,u);},[&](const Spot &){return back;},12,.2f,.012f,false,0);
 bonds::band(f.place({.14f,0,0}),f.place({.40f,0,0}),.335f*b.k,b.k,.54f);
}
}
