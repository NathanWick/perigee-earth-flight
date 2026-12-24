#pragma once
// Reef manta. A broad diamond of a body whose wings beat as a wave from root
// to tip. Two lobes beside the wide front mouth are rolled up into horns while
// it travels and open into paddles that steer food in when it feeds.
//
// For its relatives: MantaRay holds a ray's posed disc, made from a MantaRayKind
// (outline, thickness and wave as tables). skin() draws it, mark() lays a spot
// or a slit on it, mantaRayTail() draws the whip, mantaRayStrap() the collar. rest coordinates: x ahead,
// y left, z up from the middle of the body.
#include "dolphin.h"
namespace beasts {
struct MantaRayKind {
 // Rows from the middle line to the tip of a wing: {how far out, 0 to 1,
 // front edge, back edge, height of the middle, thickness above, below}.
 const float (*cut)[6];int n;
 float span;            // Middle line to tip.
 float high,start;      // How far the tip beats, and where the wing begins to move.
 float lag,run;         // Radians the wave needs from root to tip, and per metre from front to back.
 float mouth;           // Half width of a mouth in the front edge, as part of the span. 0 for none.
 V gape;
 float (*seam)(float y)=nullptr; // A sharp border across the back: its x at y. Two columns of the skin keep to it.
};
struct MantaRay {
 const Beast &b;const MantaRayKind &q;
 float phase,power,rise,gape; // The beat, its strength, a steady lift of the wings, an open mouth 0 to 1.
 float at[16],col[5][16];
 MantaRay(const Beast &beast,const MantaRayKind &kind,float p,float strong,float lift=0,float open=0):b(beast),q(kind),phase(p),power(strong),rise(lift),gape(open){
  for(int i=0;i<q.n;i++){at[i]=q.cut[i][0];for(int e=0;e<5;e++)col[e][i]=q.cut[i][e+1];}
 }
 // 0 front edge, 1 back edge, 2 middle, 3 above, 4 below.
 float get(int e,float v)const{return curve(col[e],at,q.n,mn(1,v));}
 float lips(float v)const{return q.mouth>0?sm(q.mouth*1.22f,q.mouth*.72f,v):0;}
 // How high the wing is, out along it by y.
 float lift(float x,float y)const{
  const float v=y/q.span,g=mx(0,(v-q.start)/(1-q.start)),e=g*(.35f+.65f*g);
  return q.span*e*(q.high*power*sin1(phase-q.lag*v+q.run*x)+rise);
 }
 // Where a resting point is now. A raised wing doesn't grow longer.
 V place(V p)const{
  const float y=ab(p.y),j=p.y<0?-1:1,h=lift(p.x,y),d=(lift(p.x,y+.02f)-lift(p.x,mx(0,y-.02f)))*25,c=1/root(1+d*d);
  return pos(p.x,j*(y-.62f*h*h/(y+.15f)-d*c*p.z),h+c*p.z);
 }
 // On the resting skin. face is 1 for the back and -1 for the belly.
 V rest(float x,float y,int face,float off=0)const{
  const float v=ab(y)/q.span,a=get(0,v),z=get(1,v),m=lips(v),t=sat((a-x)/mx(.001f,a-z)),blunt=.34f*m;
  const float d=(t-.38f)/.62f,h=t<.38f?blunt+(1-blunt)*root(mx(0,1-sq(1-t/.38f))):1-d*root(d);
  return {x,y,get(2,v)+face*(get(face>0?3:4,v)*h+off)-(face<0?.105f*gape*m*sm(a-.42f,a,x):0)};
 }
 V on(float x,float y,int face,float off=0)const{return place(rest(x,y,face,off));}
 // Back and belly in one skin. The paint gets u from the middle (0) to the tip
 // (1), side from the front edge (1) to the back edge (-1), and top 1 on the
 // back, -1 on the belly and 0 on the edge between.
 ONE_COPY void skin(Dye paint)const{
  const int S=b.close?24:b.near?20:crowdLOD>1?4:b.far?6:12,H=S/2,rows=b.close?20:b.near?15:crowdLOD>1?4:b.far?6:9;
  const bool jaws=b.near&&q.mouth>0;
  open(S);sleeve.sides=S;
  for(int r=-rows;r<=rows;r++){
   // Closer together over the head.
   const float w=ab(float(r))/rows,v=mn(.995f,w*(.58f+.42f*w)),y=(r<0?1:-1)*v*q.span,a=get(0,v),z=get(1,v),m=lips(v);
   const int K=H*5/12;const float line=q.seam&&b.near?mx(.10f,mn(.60f,(a-q.seam(ab(y)))/mx(.01f,a-z))):0;
   for(int i=0;i<=S;i++){
    const int c=i%S,e=c>H?S-c:c,face=c>H?-1:1;
    float t=.5f-.5f*cos1(PI*e/H);
    if(line>0&&face>0&&e<H)t=e<=K?mix(t*(line/(.5f-.5f*cos1(PI*K/H))),line,e==K):mix(line+.028f,1,1-cos1(.5f*PI*(e-K-1)/(H-K-1)));
    V p=e==0||e==H?V{e?z:a,y,get(2,v)}:rest(mix(a,z,t),y,face);
    if(jaws&&m>0){
     V l;
     if(e<2){l=rest(a-(e?.05f:.17f),y,face);const float roof=rest(a,y,1).z-.006f,floor=rest(a,y,-1).z+.006f;l.z=e?face>0?roof:floor:.5f*(roof+floor);}
     else{const float g=.5f-.5f*cos1(PI*(e-2)/(H-2));l=rest(mix(a-(face<0?.030f:0),z,line>0&&face>0?e>K?t:line*(e-2)/(K-2):g),y,face);}
     p=mix(p,l,m);
    }
    sleeve.p[r+rows][i]=place(p);
    Spot s={v,p.x,p.y,p.z,1-2*t,e==0||e==H?0.f:float(face)};
    sleeve.at[r+rows][i]=s;
   }
   sleeve.share[r+rows]=0;sleeve.n++;
  }
  // Inside the mouth, asked for by its place in the ring.
  stitch([&](const Spot &s){
   const float m=lips(s.u);const V c=paint(s);
   if(m<=0||s.side<.5f)return c;
   return mix(c,q.gape,m*(b.near?sm(get(0,s.u)-.034f,get(0,s.u)-.046f,s.x)*(s.side>.95f):s.top==0?1.f:0.f));
  });
 }
 // A flat mark that follows the skin: an ellipse of half sizes len and wide,
 // turned by an angle from straight ahead. Six faces each, all from one Fans(6).
 // off lifts it from the skin: more for a long one over a hollow.
 void mark(Fans &f,float x,float y,int face,float len,float wide,float turn,V ink,float off=.0035f)const{
  const float c=cos1(turn),s=sin1(turn);
  auto knot=[&](float p,float r){
   const float X=x+p*c-r*s,Y=y+p*s+r*c;constexpr float e=.012f;
   const V n=norm(cross(on(X+e,Y,face)-on(X-e,Y,face),on(X,Y+e,face)-on(X,Y-e,face))*float(face));
   return bodyChip::Knot{on(X,Y,face,off),n,ink};
  };
  bodyChip::Knot *k=f.add(knot(0,0));
  for(int i=0;i<=6;i++){const float a=-face*TAU*(i%6)/6;k[i]=knot(len*cos1(a),wide*sin1(a));}
 }
};
// The collar of a tame one: a strap round the body at x, out to y each side,
// with its buckle underneath.
void mantaRayStrap(const MantaRay &q,float x,float y){
 V color;if(!bonds::collared(color))return;
 open(q.b.near?20:8);
 for(int r=0;r<4;r++){
  static constexpr float X[]={-.026f,-.021f,.021f,.026f};
  for(int i=0;i<=sleeve.sides;i++){
   const float a=TAU*(i%sleeve.sides)/sleeve.sides,s=sin1(a);
   sleeve.p[r][i]=q.on(x+X[r],y*cos1(a),s<0?-1:1,r%3?.013f:-.004f);
  }
  sleeve.share[r]=0;sleeve.n++;
 }
 stitch([&](const Spot &){return color;},false,false);
 const V p=q.on(x,0,-1,.016f);bonds::buckle(p,p.z+.45f*q.b.k,.024f);
}
// A whip of a tail from x back over len. It trails what the wings do.
ONE_COPY void mantaRayTail(const Beast &b,float x,float z,float len,float r0,float beat,float swing,Dye paint){
 const int n=b.close?13:b.near?9:crowdLOD>1?3:b.far?4:6;V p[13];float r[13];
 for(int i=0;i<n;i++){
  const float u=float(i)/(n-1);
  p[i]=pos(x-len*u,swing*len*u*sin1(.5f*beat-2.6f*u),z+.45f*swing*len*u*sin1(beat-2.2f*u)-.03f*len*u*u);
  r[i]=r0*(1-.90f*root(u));
 }
 hose(p,r,n,paint,b.close?8:b.near?6:4);
}
// The lobes beside the mouth: a sheet, rolled up lengthwise (open 0) or spread
// (open 1). u runs from root to tip, top is 1 outside and -1 inside.
ONE_COPY void mantaRayLobe(const Beast &b,V root0,float len,float wide,float open1,int j,Dye paint){
 const int rows=b.close?9:b.near?7:crowdLOD>1?2:b.far?3:4,h=b.close?6:b.near?5:b.far?2:3;
 open(2*h);sleeve.sides=2*h;
 const float roll=mix(4.9f,1.15f,open1),thick=.009f;
 for(int r=0;r<=rows;r++){
  const float u=float(r)/rows,w=wide*mix(.94f-.60f*u,.80f+.75f*u-.85f*u*u,open1)*root(mx(.006f,1-sq(sq(u)))),R=w/roll;
  const V c=root0+V{len*u*(1-.12f*open1*u),-len*u*u*mix(.16f,.42f,open1),-len*mix(.08f*u*u,.20f*u+.30f*u*u,open1)};
  const float lean=.30f*open1,cl=cos1(lean),sl=sin1(lean);
  for(int i=0;i<=2*h;i++){
   const int e=i%(2*h);const bool out=e<h;
   const float s=j*(out?float(e)/(h-1)-.5f:.5f-float(e-h)/(h-1)),a=roll*s,g=R+(out?1:-1)*mn(thick,.45f*R);
   const float y=g*cos1(a)-R*mix(.15f,.9f,open1),z=g*sin1(a);
   const V p={c.x,j*(c.y+y*cl+z*sl),c.z+z*cl-y*sl};
   sleeve.p[r][i]=pos(p.x,p.y,p.z);sleeve.at[r][i]={u,p.x,p.y,p.z,2*s*j,out?1.f:-1.f};
  }
  sleeve.share[r]=0;sleeve.n++;
 }
 stitch(paint);
}
constexpr float mantaRayCut[][6]={
 {0,.555f,-.450f,.012f,.128f,.092f},{.05f,.552f,-.500f,.012f,.126f,.090f},{.10f,.540f,-.485f,.012f,.119f,.085f},{.14f,.515f,-.410f,.011f,.107f,.076f},
 {.18f,.470f,-.345f,.009f,.086f,.063f},{.23f,.436f,-.300f,.006f,.070f,.052f},{.32f,.405f,-.245f,.002f,.052f,.040f},{.44f,.350f,-.195f,0,.037f,.029f},
 {.58f,.245f,-.165f,0,.025f,.020f},{.72f,.095f,-.170f,0,.016f,.013f},{.85f,-.075f,-.215f,0,.010f,.009f},{.94f,-.215f,-.285f,0,.006f,.005f},{1,-.325f,-.345f,0,.003f,.003f}};
float mantaRayShoulder(float y){return .325f-.75f*sq(mx(0,y-.14f))-.05f*sm(.16f,.08f,y);}
void draw33(const Call &a){
 Beast b=loose(a);
 b.idle.blink=1; // Its lids stay open.
 const bool still=a.mounted||bonds::ridden();
 const float live=foldBody>0?0:1,rest=b.rest*live,eat=encounter::drinking?.35f*b.eat:b.eat*live,young=1-a.self.grown,own=TAU*b.idle.seed;
 dolphinTilt(a,.9f);
 // A few strong beats, then smaller ones.
 const float tempo=a.phase*2.19f,beat=tempo+.22f*sin1(tempo+.6f),power=live*(.80f+.20f*sin1(tempo*.17f+own))*(1-.55f*rest)*(1+.12f*b.move.gallop);
 const V O=origin;
 // The body sinks as the wings rise.
 origin=origin-axisZ*((still?.006f:.030f)*power*sin1(beat-.9f));
 const V black=rgb(0x1d252d),slate=rgb(0x2f3b45),pale=rgb(0xb4bdbf),white=rgb(0xf4f3ee),hem=rgb(0x6d7880),ink=rgb(0x2a3036);
 const MantaRayKind kind={mantaRayCut,13,1.23f,.48f,.13f,1.75f,.75f,.128f,rgb(0x1c1417),mantaRayShoulder};
 const float gape=mx(eat*(.86f+.14f*sin1(T*1.3f+own)),.05f*b.idle.breath);
 MantaRay ray(b,kind,beat,power,.07f*live-.10f*rest,gape);
 ray.skin([&](const Spot &s){
  const float y=ab(s.y),n=blot(s.x+own,s.y,0,.13f);
  if(s.top<0){
   // White below, with a smoky hem along the back edge and at the tips.
   const float edge0=sm(-.45f,-.95f,s.side)*sm(.16f,.36f,s.u)+sm(.70f,.98f,s.u);
   return mix(white*(.96f+.06f*n),hem,.85f*sat(edge0*(.75f+.5f*n)));
  }
  V c=mix(black,slate,.55f*n+.30f*sm(.3f,.9f,s.u));
  // The shoulder marks: sharp in front, fading to the back, black between them.
  const float f=mantaRayShoulder(y),m=sm(f-.002f,f-.014f,s.x)*sm(f-.36f,f-.07f,s.x)*sm(.085f,.15f,y)*sm(.60f,.40f,y);
  c=mix(c,pale,.92f*m*(.80f+.4f*n));
  c=mix(c,pale,.45f*sm(.90f,1,s.u));
  return c;
 });
 mantaRayStrap(ray,.372f,.21f);
 if(b.near){
  Fans f(6);
  for(int j=-1;j<=1;j+=2)for(int i=0;i<5;i++)
   ray.mark(f,.315f-.052f*i,j*(.150f-.008f*i),-1,.062f-.004f*i,.0070f+.0015f*b.idle.breath,j*(1.36f+.05f*i),ink,.011f);
  // Dark spots on the belly, different on each one.
  const U who=encounter::identity(a.id);const int spots=b.close?18:9;
  for(int i=0;i<spots;i++){
   const U h=hash(who*37+i);const float v=i*.618034f-fl(i*.618034f),r=.011f+.015f*sq(rand1(h));
   ray.mark(f,.02f-.36f*(i+.5f)/spots+.05f*rand1(h+1),(v-.5f)*mix(.56f,.30f,float(i)/spots),-1,r*1.25f,r,TAU*rand1(h+2),ink);
  }
 }
 const float unroll=sm(0,1,eat);
 for(int j=-1;j<=1;j+=2)mantaRayLobe(b,{.470f,.170f,.004f},.285f*(1-.1f*young),.185f,unroll,j,[&](const Spot &s){
  return s.top>0?mix(black,slate,.6f*s.u):mix(mix(pale,hem,.5f),black,sm(.55f,.9f,s.u));
 });
 almond(b,{.427f,.206f,.036f},.038f*(1+.18f*young),rgb(0x4a3a2c),black,.30f,.74f,.05f);
 const float len=.92f*(1-.12f*young);
 mantaRayTail(b,-.40f,.018f,len,.030f,beat,live*(still?.05f:.10f),[&](const Spot &s){return mix(black,slate,.5f+.5f*s.top);});
 static constexpr Station line[]={{-1,0,.01f,.01f,.01f},{1,0,.01f,.01f,.01f}};
 Fish fins(b,line,2,{0,1,0});
 if(crowdLOD<2)fins.fin({{-.35f,0,.045f},{-.43f,0,.115f},{-.525f,0,.128f},{-.50f,0,.085f},{-.49f,0,.022f},.011f},1,[&](const Spot &s){return mix(black,slate,s.u);},5,8);
 if(b.near&&a.self.male()&&a.self.grown>.6f)for(int j=-1;j<=1;j+=2)rod(pos(-.40f,j*.052f,-.012f),pos(-.555f,j*.046f,-.020f),b.k*.015f,b.k*.009f,hem,6);
 origin=O;
}
}
