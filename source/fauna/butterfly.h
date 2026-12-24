#pragma once
#include "blue-morpho.h"
// Fritillary: orange with black spots and veins, silver under the hind wings.
// A relative fills in its own ButterflyLook and calls butterflyFlutter.
namespace beasts {
// Spots under a wing, with a darker ring when edge is above 0.
struct ButterflySpots {const MorphoDot *at;int n;V fill,ring;float edge;};
struct ButterflyLook {
 const MorphoWing *wings;   // Fore and hind. The best dots first: far off only a few are drawn.
 ButterflySpots under[2];
 V top,base,border;         // Above: the colour, what it turns to at the body, the rim.
 V foreUnder,tipUnder;      // Below the fore wing, and at its tip.
 V hindUnder,baseUnder;     // Below the hind wing, and near the body.
 V rimUnder;                // The rim below.
 V chequer;float chequers;  // Pale marks along the rim, and how strong they are.
 V glow;float glows;        // Seen from further off, a pale row below the hind wing.
 V vein,mark;
 V back,fur,belly;          // Abdomen, chest, underside.
 MorphoBody body;
 float tempo,wide,size;     // Pace of the beat, extra border, size of the wings.
};
// The same places on the wing as in morphoWings, seen from below.
ONE_COPY void butterflyUnder(const MorphoFly &f,const MorphoWing &q,int hind,int side,int sides,const ButterflySpots &s){
 const float a=f.angle[hind],turn=hind?0:f.sweep,c=cos1(turn),e=sin1(turn),k=root(dot(axisZ,axisZ));
 const V out=axisY*(side*cos1(a))+axisZ*sin1(a),up=axisZ*cos1(a)-axisY*(side*sin1(a)),hinge=pos(q.x,side*q.out,.040f);
 const float arch=mix(.07f,.012f,sm(.7f,1.4f,a));
 auto at=[&](float x,float y){
  x=(x-q.x)*f.size;y=(y-q.out)*f.size;
  const float h=x*c+y*e,w=y*c-x*e;
  return hinge+axisX*h+out*w+up*(q.lift*sm(0,.2f,w)-w*w*(arch+.17f*f.speed[hind]*(1+.9f*mx(0,-h)))-.7f*arch*h*h);
 };
 int n=0;
 for(int i=0;i<s.n;i++)for(int layer=s.edge>0?0:1;layer<2;layer++){
  const MorphoRim r=morphoRim(q,s.at[i].u);const float v=s.at[i].z*(r.border-f.wide);
  const float x0=mix(q.x,r.x,v),y0=mix(q.out,r.out,v);
  for(int j=0;j<2;j++)for(int m=0;m<=sides;m++){
   const float t=TAU*(m%sides)/sides*side,w=j?s.at[i].r*(layer?1:1+s.edge):0,x=x0-w*sin1(t),y=y0+w*cos1(t);
   const V p=at(x,y),d=norm(cross(at(x+.02f,y)-p,at(x,y+.02f)-p))*float(-side);
   morphoNet[n++]={p+d*(k*(.010f+.004f*layer)),norm(d*.55f+norm(f.Z)*.6f),layer?s.fill:s.ring};
  }
 }
 if(n)morphoLay(sides,n/(sides+1)-1,true,true);
}
ONE_COPY void butterflyFlutter(const Call &a,const ButterflyLook &q){
 // The place is at body height. The feet are .21 lower.
 constexpr float stand=.21f;
 Beast b=loose(a);
 if(loft>=0&&loft<.12f&&a.d<18)contact(a.x,a.y,.45f*a.k,.32f*a.k,a.d,a.z-stand*a.k,rgb(0x3c4833),true);
 MorphoFly f=morphoFly(a,b,0,q.tempo);
 f.lower=stand;f.wide=q.wide;f.size=q.size*(1-.07f*(1-a.self.grown));
 // The fore wing lies on the hind one and takes it down along.
 f.angle[1]=mn(f.angle[1],f.angle[0]+.02f);f.speed[1]=f.speed[0];
 MorphoWing wings[]={q.wings[0],q.wings[1]};
 if(!b.near){wings[0].nDots=int(mn(6,wings[0].nDots));wings[1].nDots=int(mn(4,wings[1].nDots));}
 morphoWings(b,f,wings,[&](const Spot &s){
  const bool fore=s.side>0,under=s.top<0;const float rim=sm(1.02f,1.09f,s.z);
  const float wave=.5f+.5f*cos1(s.u*TAU*5.5f);
  V c=under?fore?mix(q.foreUnder,q.tipUnder,sm(.55f,1,s.z)*sm(.75f,.45f,s.u)):mix(q.baseUnder,q.hindUnder,sm(.2f,.95f,s.z))
           :mix(q.base,q.top,sm(-.35f,.50f,s.z))*(.90f+.16f*morphoFace);
  if(under&&!fore&&!b.near&&!b.far)c=mix(c,q.glow,q.glows*(.5f+.5f*cos1(s.u*TAU*5))*sm(.8f,1,s.z));
  // The rim is chequered, and darkest at its very edge.
  const V dark=mix(under?q.rimUnder:q.border,q.chequer,q.chequers*wave*sm(1.6f,1.1f,s.z));
  return mix(c,dark,rim);
 },q.vein,q.mark);
 if(b.near)for(int side=-1;side<=1;side+=2)for(int i=0;i<2;i++)butterflyUnder(f,wings[i],i,side,b.close&&i?7:6,q.under[i]);
 morphoBody(b,f,q.body,[&](const Spot &s){
  const float chest=sm(-.07f,.03f,s.x);
  const V c=mix(q.back*(.84f+.32f*(.5f+.5f*sin1(s.x*62))),q.fur,chest);
  return mix(c,q.belly,.75f*sm(-.25f,-.85f,s.top));
 });
}
void draw11(const Call &a){
 static constexpr MorphoRim fore[]={{.34f,.30f,.97f},{.45f,.58f,.96f},{.49f,.84f,.95f},{.46f,1.04f,.93f},{.36f,1.12f,.92f},{.21f,1.05f,.92f},{.06f,.965f,.92f},{-.06f,.87f,.92f},{-.15f,.74f,.92f},{-.17f,.53f,.94f},{-.10f,.26f,.97f}};
 static constexpr MorphoRim hind[]={{.06f,.26f,.97f},{.06f,.47f,.95f},{0,.65f,.92f},{-.12f,.765f,.91f},{-.28f,.80f,.91f},{-.44f,.745f,.91f},{-.57f,.61f,.91f},{-.63f,.43f,.91f},{-.58f,.24f,.93f},{-.40f,.10f,.96f},{-.22f,.05f,.98f}};
 static constexpr MorphoVein veins[]={{.20f,0,.27f,.50f},{.75f,0,.66f,.48f},{.27f,.50f,.66f,.48f},{.34f,.49f,.38f,1},{.45f,.48f,.47f,1},{.55f,.48f,.57f,1},{.66f,.48f,.70f,1},{.72f,.25f,.83f,1}};
 // Rows of round spots, a broken band inside them, and marks in the cell.
 static constexpr MorphoDot dots[]={{.42f,.62f,.034f},{.57f,.80f,.029f},{.71f,.80f,.032f},{.61f,.63f,.037f},{.73f,.56f,.034f},{.36f,.42f,.032f},{.42f,.82f,.026f},{.50f,.80f,.029f},{.64f,.80f,.032f},{.78f,.80f,.028f},{.42f,.27f,.029f}};
 static constexpr MorphoDot low[]={{.35f,.79f,.030f},{.55f,.79f,.030f},{.46f,.52f,.032f},{.24f,.80f,.026f},{.45f,.79f,.030f},{.65f,.79f,.030f},{.31f,.54f,.030f},{.61f,.54f,.030f}};
 static constexpr MorphoDot silver[]={{.21f,.86f,.030f},{.32f,.87f,.035f},{.43f,.87f,.037f},{.54f,.87f,.037f},{.65f,.87f,.034f},{.25f,.55f,.038f},{.42f,.54f,.044f},{.60f,.55f,.040f},{.43f,.25f,.032f}};
 static constexpr MorphoDot below[]={{.50f,.80f,.026f},{.60f,.80f,.030f},{.70f,.80f,.030f},{.36f,.66f,.031f},{.50f,.60f,.034f},{.66f,.58f,.036f},{.37f,.40f,.031f}};
 const MorphoWing wings[]={{.13f,.04f,fore,11,veins,8,dots,11,nullptr,0,0,nullptr,.010f},{0,.04f,hind,11,veins,8,low,8,nullptr,0,0,nullptr,-.010f}};
 // A female is browner, with a darker rim and larger wings.
 const bool male=a.self.male();
 const V ink=rgb(0x1f130d);
 butterflyFlutter(a,{wings,{{below,7,ink,ink,0},{silver,9,rgb(0xbccad2),rgb(0x574a20),.32f}},
  male?rgb(0xf5801c):rgb(0xdd8434),male?rgb(0x8a4517):rgb(0x65502c),rgb(0x2a1810),
  rgb(0xe07f2c),rgb(0xb09144),rgb(0xb98a3e),rgb(0x5c6a34),rgb(0x6b4a22),
  male?rgb(0xf08a2a):rgb(0xe0a45c),.75f,rgb(0xc6d2d6),.6f,male?rgb(0x3a1c0c):rgb(0x4a3018),ink,
  rgb(0x4a3020),rgb(0x8a6232),rgb(0xc7a870),
  {rgb(0x6a4424),rgb(0x1c1410),rgb(0x4d3420),rgb(0xa9783c)},
  13.5f,male?0:.03f,male?.97f:1.02f});
}
}
