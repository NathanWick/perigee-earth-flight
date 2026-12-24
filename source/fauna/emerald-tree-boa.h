#pragma once
// Emerald tree boa: the corn snake's body, heavy in the middle, with a blunt
// head, a grasping tail and white lightning along the back.
#include "corn-snake.h"
namespace beasts {
// Turns the spine from node `from` to its end at `to`, more and more, about up.
ONE_COPY void emeraldTreeBoaBend(int from,int to,float angle){
 CornSnakeSpine &o=cornSnakeSpine;const V z=norm(axisZ);const int way=to>from?1:-1;V was=o.p[from];
 for(int i=from+way;;i+=way){
  const float a=angle*sq(float(i-from)/(to-from)),c=cos1(a),s=sin1(a);
  auto turn=[&](V v){return v*c+cross(z,v)*s+z*(dot(z,v)*(1-c));};
  const V step=o.p[i]-was;was=o.p[i];
  o.p[i]=o.p[i-way]+turn(step);o.side[i]=turn(o.side[i]);o.up[i]=turn(o.up[i]);
  if(i==to)break;
 }
}
// White zigzag: a bent stroke over the spine, left and right in turn, each with
// a spike down the flank. Every stroke has its own size, so the line is broken.
ONE_COPY void emeraldTreeBoaBolts(const Beast &b,U seed,V col){
 static constexpr float stroke[][2]={{0,.20f},{0,.50f},{.22f,.40f},{.60f,.02f},{.46f,-.34f},{.02f,.02f},{-.40f,-.30f},{-.56f,-.02f}},spike[][2]={{0,.62f},{.20f,.38f},{0,.36f},{-.20f,.38f},{-.09f,.72f},{0,1.10f},{.09f,.72f}};
 constexpr int n=18;const float P=(cornSnakeSpine.length-.42f)/n;
 for(int g=0;g<(b.near?2:1);g++){
  Fans f(6);
  for(int i=0;i<n;i++){
   const float size=.60f+.45f*rand1(seed+i*5),tall=g?.35f+.75f*rand1(seed+i*11):1,lean=.7f*rand1(seed+i*17)-.35f;const int j=i&1?1:-1;
   auto at=[&](const float *q){
    const CornSnakePlace o=cornSnakeOn(.07f+P*(i+.5f+q[0]*size+lean*mx(0,q[1]-.4f)),j*(q[1]>.4f?.4f+(q[1]-.4f)*tall:q[1]));
    return bodyChip::Knot{o.p+norm(o.n)*(.0045f*b.k),o.n,col};
   };
   const float (*q)[2]=g?spike:stroke;const int m=g?6:7;
   bodyChip::Knot *rim=f.add(at(q[0]));
   for(int e=0;e<=6;e++){const int c=e%m;rim[j<0?6-e:e]=at(q[1+c]);}
  }
 }
}
void draw63(const Call &a){
 const bool young=a.self.young(),male=a.self.male();
 Beast b=loose(a,.21f);
 const U who=encounter::identity(a.id);const float own=b.idle.seed,big=young?.88f:male?.97f:1.02f;
 const float size[][3]={{0,.049f,.070f},{.20f,.050f,.094f},{.60f,.080f*big,.165f*big},{1.10f,.098f*big,.212f*big},{1.62f,.097f*big,.210f*big},{2.08f,.066f*big,.142f*big},{2.46f,.031f,.064f},{2.90f,.007f,.014f}};
 CornSnakePlan plan{size,8,2.90f,.90f};
 plan.sway=.18f;plan.coil=.21f;plan.pitch=.215f;plan.raise=.10f;plan.front=.46f;plan.hand=rand1(who+31)<.5f?1:-1;
 {
  // The collar waits until the neck lies where it stays.
  float *own=bonds::active,kept=own?own[10]:0;if(own)own[10]=-9;
  cornSnakeLay(b,a,plan);
  if(own)own[10]=kept;
 }
 CornSnakeSpine &o=cornSnakeSpine;
 // At rest the neck winds on inwards, and the head lies in the middle. Under
 // way the end of the tail keeps feeling for something to hold.
 const float rest=foldBody>0?0:b.rest,in=-plan.hand*2.9f*rest,hook=foldBody>0?1.2f:.4f*rest+(1-rest)*(1-.55f*b.move.go)*(2.1f+.5f*sin1(T*.43f+TAU*own));
 emeraldTreeBoaBend(12,0,in);emeraldTreeBoaBend(54,cornSnakeNodes-1,plan.hand*hook);b.joint=o.p[0];
 V color;if(bonds::collared(color))bonds::band(o.p[12],o.p[8],o.h[10]*.62f*b.k,b.k,.5f);
 // Adults are green, some a little bluer. The young are orange to brick red.
 const V green=young?mix(rgb(0xd9571c),rgb(0xb9301a),own):mix(rgb(0x1c9a3e),rgb(0x0f8f50),own),back=green*.84f,white=young?rgb(0xfff0cf):rgb(0xf2f7e6);
 const V belly=young?rgb(0xf0b04e):rgb(0xecd94c),low=mix(green,belly,b.far?.28f:.58f),flank=mix(green,belly,b.near?.16f:b.far?.25f:.47f),under=b.near?belly:mix(green,belly,.68f),top=b.far?mix(green,white,.40f):back,line=b.far?mix(green,white,.14f):back,side=mix(back,green,.6f);
 const float rim=b.near?.10f:0;
 const CornSnakeBand band[]={
  {0,.20f,rim,top,line,line},{.45f,.20f,rim,back,back,back},{.85f,.20f,rim,side,side,side},{1.15f,.20f,rim,green,green,green},
  {1.42f,.20f,rim,flank,flank,flank},{1.78f,.20f,rim,low,low,low},{2.10f,.20f,rim,under,under,belly},{2.45f,.20f,rim,belly,belly,belly},{PI,.20f,rim,belly,belly,belly}};
 cornSnakeSkin(b,band,b.near?10:11,who);
 if(!b.far&&!crowdLOD)emeraldTreeBoaBolts(b,who,white);
 const V X=axisX,Y=axisY;{const float c=cos1(in),s=sin1(in);axisX=X*c+Y*s;axisY=Y*c-X*s;}
 {
  Head head(b);
  const float f=young?1.20f:1.10f;axisX=axisX*f;axisY=axisY*f;axisZ=axisZ*f;b.k*=f;
  // Swollen jaws behind the eyes, then a deep square snout.
  static constexpr Station skull[]={{-.050f,-.004f,.043f,.038f,.026f},{0,.002f,.068f,.053f,.030f},{.050f,.004f,.085f,.060f,.031f},{.100f,.002f,.081f,.056f,.029f},{.150f,0,.066f,.050f,.027f},{.205f,-.002f,.059f,.047f,.025f},{.245f,-.004f,.052f,.040f,.022f},{.264f,-.006f,.038f,.027f,.015f},{.272f,-.008f,.018f,.012f,.008f}};
  static constexpr Station whole[]={{-.050f,-.004f,.043f,.038f,.040f},{.050f,.004f,.085f,.060f,.055f},{.150f,0,.066f,.050f,.045f},{.245f,-.004f,.052f,.040f,.035f},{.272f,-.008f,.034f,.024f,.022f}};
  const V lip=mix(belly,white,.35f);
  auto face=[&](const Spot &s){return mix(mix(back,green,edge(.95f,.55f,s.top)),lip,edge(-.05f,-.45f,s.top));};
  if(!b.near)shell(b,whole,5,face,8,12);
  else{
   shell(b,skull,9,face,9,14);
   const float gape=foldBody>0?.05f:encounter::drinking?b.eat*(.06f+.05f*sin1(5*T)):b.eat*(.24f+.14f*sin1(2.3f*T+TAU*own)),c=cos1(gape),s=sin1(gape);
   // Heat pits: dark slots between the scales of both lips.
   auto pits=[&](const Station *q,int n,float from,float to,float t0,float t1){
    if(b.close)for(int i=0;i<5;i++){const float x=mix(from,to,i/4.f);const CornSnakeRow r[]={{x,t0,t1},{x+.011f,t0+.04f,t1-.04f}};for(int j=-1;j<=1;j+=2)cornSnakeMark(b,q,n,r,2,mix(green,rgb(0x101a10),.55f),j,.0015f);}
   };
   pits(skull,9,.085f,.238f,1.85f,2.25f);
   const V p=origin,x=axisX,z=axisZ;axisX=x*c-z*s;axisZ=z*c+x*s;origin=p-z*.022f;
   static constexpr Station jaw[]={{-.050f,0,.041f,.012f,.018f},{0,0,.067f,.014f,.030f},{.050f,0,.082f,.014f,.034f},{.150f,0,.062f,.013f,.028f},{.235f,.001f,.049f,.011f,.022f},{.258f,.002f,.024f,.006f,.010f}};
   shell(b,jaw,6,[&](const Spot &s){return s.top>.6f?rgb(0xe3a49a):lip*(s.top>-.2f?.92f:1);},6,10);
   origin=p;axisX=x;axisZ=z;
   for(int j=-1;j<=1;j+=2)oval(pos(.256f,j*.030f,.008f),{.005f,.005f,.005f},rgb(0x10180f),5);
  }
  const V iris=young?rgb(0xe8b850):rgb(0xd8cf6a);
  cornSnakeEye(b,{.165f,.0465f,.020f},.0225f,iris,green*.45f,.30f,.35f);
  // The brow comes down over the eye.
  if(b.near)for(int j=-1;j<=1;j+=2)oval(pos(.157f,j*.0415f,.0370f),{.040f,.0190f,.0085f},mix(back,green,.4f),b.close?6:5);
  if(b.near)for(int j=-1;j<=1;j+=2)oval(pos(.1715f,j*.0655f,.0215f),{.0036f,.0040f,.0150f},rgb(0x0c0909),6);
  cornSnakeTongue(b,.264f,-.018f,.12f,rgb(0x2a2024));
 }
 axisX=X;axisY=Y;
}
}
