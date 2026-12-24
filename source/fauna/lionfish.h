#pragma once
// Red lionfish. Zebra bars, breast fins of separate feathery rays spread like
// wings, thirteen tall free spines, horns over the eyes, flaps by the mouth.
#include "blue-tang.h"
#include "clownfish.h"
#include "rainbow-trout.h"
namespace beasts {
// Many slim blades in one sheet: fin rays, spines, skin flaps. Each starts at
// root, runs len along dir and bends by bend. across is its broad side.
// wide holds its half width at five even places. With three faces it has a
// ridge, with two it is flat. shift moves its bars. All in rest coordinates.
struct LionfishBlade {V root,dir,across,bend;float len;const float *wide;float size;V dark,light;float shift=0;};
struct LionfishBlades {
 static constexpr int most=160;
 static bodyChip::Knot k[most][2][7];
 const Fish &f;int rows,n=0;
 LionfishBlades(const Fish &fish,int r):f(fish),rows(r){}
 void add(const LionfishBlade &q,int faces=2,float thick=.0035f){
  // Close by, rows lie in pairs so that each bar has a sharp edge.
  static constexpr float even[]={0,.25f,.5f,.75f,1},seven[]={0,.21f,.25f,.41f,.45f,.70f,1},five[]={0,.36f,.41f,.64f,1};
  if(n+faces>most)draw();
  const V N=norm(cross(q.across,q.dir));
  for(int i=0;i<rows;i++){
   float u=rows==7?seven[i]:rows==5?five[i]:float(i)/(rows-1);u+=q.shift*u*(1-u);
   const V p=q.root+q.dir*(q.len*u)+q.bend*(q.len*u*u),c=f.place(p);
   const V X=(f.place(p+q.across*.02f)-c)*50,Y=(f.place(p+N*.02f)-c)*50,x=norm(X),y=norm(Y);
   const float w=q.size*curve(q.wide,even,5,u),h=thick*(1.1f-u);
   const V col=(rows>4?i/2:i)&1?q.light:q.dark;
   for(int a=0;a<faces;a++)for(int e=0;e<2;e++){
    const float g=TAU*(a+e)/faces,co=cos1(g),si=faces==2?(a?-1.f:1.f):sin1(g);
    k[n+a][e][i]={c+X*(w*co)+Y*(h*si),norm(x*(faces==2?.35f*co:co*.6f)+y*si),col};
   }
  }
  n+=faces;
 }
 void draw(){
  if(n&&!bodyChip::grid(rows-1,2*n-1,[&](int i,int j){return k[j/2][j&1][i];},true))for(int a=0;a<n;a++){
   Corner c[2][7];
   for(int e=0;e<2;e++)for(int i=0;i<rows;i++){const bodyChip::Knot &q=k[a][e][i];c[e][i]=bead(q.p,sheen(q.n,q.col),q.n);}
   for(int i=1;i<rows;i++){soft(c[0][i-1],c[0][i],c[1][i-1]);soft(c[0][i],c[1][i],c[1][i-1]);}
  }
  n=0;
 }
 ~LionfishBlades(){draw();}
};
bodyChip::Knot LionfishBlades::k[LionfishBlades::most][2][7];
void draw38(const Call &a){
 Beast b=loose(a);
 const V O=origin,X=axisX,Y=axisY,Z=axisZ;
 b.idle.blink=1; // Fish have no lids.
 const bool male=a.self.male();
 const float grown=a.self.grown,young=1-grown,cow=male?0:grown,live=1-sat(foldBody),calm=b.rest*live,own=TAU*b.idle.seed;
 const float eat=b.eat*live,fast=b.move.gallop*live,gulp=eat*sm(.35f,1.f,sin1(2.6f*T+own));
 const float look=dolphinTilt(a,.5f);
 if(live>.99f&&!a.mounted){
  // It hangs in the water, rocks a little and tips its nose down to hunt.
  tangLean(.05f*sin1(.63f*T+own)+.10f*calm,.05f*sin1(.47f*T+2*own)+.20f*eat+.05f*gulp-.08f*calm);
  origin=origin+axisZ*(.014f*sin1(.81f*T+own))+axisX*(.030f*gulp);
 }
 static constexpr Station body[]={
  {-.520f,.030f,.010f,.068f,.066f},{-.46f,.030f,.026f,.072f,.070f},{-.36f,.032f,.050f,.106f,.100f},{-.22f,.036f,.086f,.186f,.160f},
  {-.06f,.038f,.120f,.258f,.202f},{.08f,.036f,.145f,.284f,.224f},{.20f,.030f,.158f,.268f,.228f},{.31f,.018f,.154f,.212f,.214f},
  {.39f,.004f,.139f,.176f,.184f},{.46f,-.006f,.117f,.118f,.152f},{.52f,-.008f,.096f,.080f,.118f},{.555f,-.006f,.074f,.052f,.084f},{.575f,-.004f,.036f,.026f,.042f}};
 const float beat=a.phase*2.9f;
 Fish f(b,body,13,{beat,.52f,.13f*(1+.6f*b.move.gallop)*(1-.5f*calm),.12f,2.6f,false,.8f*look},(1+.06f*cow)*(1+.012f*b.idle.breath*live),1,1+.05f*cow);
 const V red=mix(rgb(0x842f1e),rgb(0xa04a30),.5f*cow+.4f*young),dusk=rgb(0x551d18),cream=rgb(0xf7e6cf),rose=rgb(0xd98f72);
 // Dark and cream by turns, from the tail to the snout. Fewer from afar.
 static constexpr ClownfishEdge fine[]={
  {-.430f,.004f},{-.394f,.004f},{-.300f,.010f,.01f},{-.262f,.010f,.01f},
  {-.140f,.018f,.01f},{-.102f,.018f,.01f},{.030f,.020f},{.066f,.020f},{.112f,.018f,-.01f},{.146f,.016f,-.012f},
  {.236f,.010f,-.028f},{.268f,.008f,-.030f},{.312f,.004f,-.022f},{.336f,.004f,-.012f},{.440f,.004f,.004f},{.460f,.004f,.002f},{.512f},{.526f}},
  some[]={{-.45f},{-.40f},{-.28f,.01f},{-.23f,.01f},{-.12f,.016f},{-.07f,.016f},{.04f,.020f},{.09f,.020f},{.20f,.010f,-.02f},{.25f,.010f,-.03f},{.42f},{.46f}},
  few[]={{-.22f,.02f},{-.11f,.02f},{.17f,.01f,-.02f},{.26f,.01f,-.02f}};
 clownfishSkin(f,b.near?fine:b.far?few:some,b.near?18:b.far?4:12,[&](const Spot &s){
  const float low=sm(-.55f,-1.f,s.top);
  if(int(s.u+.5f)&1)return cream;
  return mix(mix(red,dusk,.65f*sm(.2f,1.f,s.top)),rose,.6f*low);
 },.044f,.13f,10);
 // The soft fins at the back are clear, with rows of dark spots.
 const V clear=mix(rgb(0xe9c9a4),cream,.45f);
 auto web=[&](const Spot &s){return mix(mix(red,clear,.55f),clear,sm(0,.35f,s.u));};
 static constexpr TroutFin sail={{-.17f,0,.17f},{-.40f,0,.10f},{-.27f,0,.40f},{-.48f,0,.42f},{-.52f,0,.20f},3,.015f,.1f,0,.35f};
 static constexpr TroutFin keel={{-.17f,0,-.08f},{-.38f,0,-.04f},{-.27f,0,-.31f},{-.46f,0,-.36f},{-.50f,0,-.13f},3,.015f,-.1f,0,.35f};
 static constexpr TroutFin tail={{-.49f,0,.085f},{-.49f,0,-.025f},{-.70f,0,.195f},{-.86f,0,.03f},{-.70f,0,-.135f},4,.016f,0,.25f,.45f};
 const float down=.25f*calm+.3f*fast+.7f*(1-live);
 troutFin(f,tail,1,web);
 if(crowdLOD<2){
  troutFin(f,sail,1,web,{0,0,0},down);
  if(!b.far)troutFin(f,keel,1,web,{0,0,0},down);
 }
 if(b.close){
  troutFinSpots(f,tail,1,3,2,.0085f,dusk);
  troutFinSpots(f,sail,1,2,2,.0085f,dusk,{0,0,0},down);
  troutFinSpots(f,keel,1,3,1,.0085f,dusk,{0,0,0},down);
 }
 // Half widths along a ray: a web near the root, then a free feather.
 static constexpr float feather[]={.40f,1,.72f,.62f,.16f},spine[]={1,.95f,.8f,.55f,.08f},leaf[]={.45f,1,.9f,.65f,.1f};
 const bool crowd=crowdLOD>1;
 {
  // The breast fins. They open wide to herd small fish, and fold for speed.
  static constexpr float seven[]={0,1/6.f,2/6.f,.5f,4/6.f,5/6.f,1},len[]={.44f,.56f,.61f,.60f,.54f,.45f,.34f};
  LionfishBlades rays(f,b.near?7:b.far?crowd?2:3:4);
  const int n=b.near?10:b.far?crowd?3:4:6;
  const float open=mix(.30f,.95f-.18f*calm+.34f*eat-.45f*fast,live),half=mix(.5f,1.08f-.25f*calm+.16f*eat-.40f*fast,live);
  for(int j=-1;j<=1;j+=2){
   ClownfishFan q={};
   clownfishScull(q,.9f*T+own+.6f*beat+(j>0?0:.9f),open,live*(.06f+.05f*b.move.go),.12f);
   for(int i=0;i<n;i++){
    const float t=float(i)/(n-1),g=half*(1.05f-1.95f*t),wave=sin1(1.3f*T+own-.55f*11*t+j);
    V d=q.ray*cos1(g)+q.across*sin1(g),e=q.across*cos1(g)-q.ray*sin1(g);
    V r=mix(V{.250f,.142f,.010f},V{.200f,.128f,-.125f},t),bend=V{-.16f,.02f+.035f*wave*live,-.05f};
    d.y*=j;e.y*=j;r.y*=j;bend.y*=j;
    const float l=curve(len,seven,7,t)*(1-.12f*young);
    rays.add({r,d,e,bend,l,feather,l*half*(b.near?.40f:.46f)/(n-1),i&1?red:mix(red,dusk,.6f),cream,i&1?.10f:-.10f});
   }
  }
 }
 LionfishBlades rest(f,b.near?5:b.far&&crowd?2:3);
 // Thirteen free spines, tallest in front of the middle. They are turned to
 // the left and right by turns, so they show from the front too.
 static constexpr float at[]={0,.15f,.4f,.75f,1},tall[]={.20f,.31f,.345f,.27f,.13f};
 const int n=b.far?crowd?3:4:b.near?13:9;
 for(int i=0;i<n;i++){
  const float t=float(i)/(n-1),x=.265f-.42f*t,g=mix(-.02f,.52f,t)+.55f*down-.10f*eat+.022f*sin1(.9f*T+own-.5f*i)*live;
  const V d={-sin1(g),0,cos1(g)},e={cos1(g)*.92f,i&1?.39f:-.39f,sin1(g)*.92f};
  rest.add({{x,0,f.middle(x)+.90f*f.above(x)},d,e,{-.10f,.02f*sin1(.7f*T+own+.4f*i)*live,0},curve(tall,at,5,t)+.03f,spine,b.far?.034f:b.near?.015f:.019f,red,cream,i%3*.14f-.14f},2,.006f);
 }
 if(!b.far)for(int j=-1;j<=1;j+=2){
  // Belly fins, then the horn and the flaps round the mouth.
  const int m=3;
  for(int i=0;i<m;i++){
   const float t=float(i)/(m-1),g=1.15f-.62f*t+.35f*fast-.15f*eat+.05f*sin1(.8f*T+own+j)*live;
   const V d=norm(V{-cos1(g),.38f*j,-sin1(g)}),e=norm(V{sin1(g),0,-cos1(g)});
   rest.add({{.165f-.035f*t,.060f*j,-.165f},d,e,{-.10f,0,.06f},.30f-.05f*t,feather,.026f,mix(red,dusk,.5f),cream});
  }
  if(!b.near)continue;
  struct Flap{float x,top;V d;float len,w;};
  static constexpr Flap flaps[]={{.405f,.86f,{.10f,.35f,1},.115f,.015f},{.540f,-.30f,{.25f,.55f,-1},.085f,.015f},{.455f,-.62f,{-.30f,.50f,-1},.080f,.016f}};
  for(int i=0;i<3;i++){
   const Flap &q=flaps[i];V d=norm(q.d);d.y*=j;
   const V o=f.rest(q.x,q.top,j,-.006f),e=norm(cross(V{0,1,0},d));
   rest.add({o,d,e,{-.22f,.10f*sin1(1.1f*T+own+i+j)*live,0},q.len*(i?1:1+.5f*young),leaf,q.w,red,i?rose:cream});
  }
 }
 clownfishEye(f,.392f,.50f,.040f*(1+.22f*young),rgb(0xb4583a),dusk,.30f,.60f);
 clownfishLips(f,{.592f,0,-.006f},.078f,.060f,.0125f,.004f+.003f*b.idle.breath*live+.050f*gulp,mix(red,rose,.18f));
 tangCollar(f,.10f);
 origin=O;axisX=X;axisY=Y;axisZ=Z;
}
}
