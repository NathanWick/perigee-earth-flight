#pragma once
#include "raccoon.h"
// American badger. Low, wide and flat, with long grizzled fur that hangs as a
// skirt, a wedge of a head with black badges, and long digging claws.
namespace beasts {
// The white stripe: a ribbon with ragged edges along the top of the skin that
// was drawn last, from ring `from` to `to`. w is its half width at each end.
void americanBadgerStripe(const Beast &b,int from,int to,float w0,float w1,float lift,V col,bool shag){
 const int S=sleeve.sides,N=int(mn(to,sleeve.n-1));const float k=b.k,at=S*.25f;const int i=int(at);
 Corner old[3],now[3];
 for(int r=from;r<=N;r++){
  const V p=mix(sleeve.p[r][i],sleeve.p[r][i+1],at-i);
  const int e=int(mn(r+1,sleeve.n-1)),o=int(mx(0,r-1));
  const V l=sleeve.p[e][i]-sleeve.p[o][i],side=norm(sleeve.p[r][i-1]-sleeve.p[r][S/2-i+1]),out=norm(cross(l,side));
  const float v=float(r-from)/mx(1,N-from),w=mix(w0,w1,v);
  for(int g=0;g<3;g++){
   const float j=g-1.f;
   now[g]=bead(p+out*(k*(lift-.45f*w*ab(j)))+side*(k*w*j),sheen(norm(out+side*(.4f*j)),col*(g==1?1.f:.93f)));
  }
  if(r>from)for(int g=0;g<2;g++){soft(old[g],now[g+1],now[g]);soft(old[g],old[g+1],now[g+1]);}
  for(int g=0;g<3;g++)old[g]=now[g];
  if(shag&&r>from)for(int g=0;g<4;g++){
   const float n=rand1(U(r*37+g*11)),j=(g-1.5f)*.62f;
   const V root0=p+out*(k*(lift-.002f))+side*(k*w*j),d=norm(norm(l)*-1.f+side*(.5f*j+.5f*(n-.5f))+out*.10f),c=side*(k*.009f);
   soft(bead(root0-c,sheen(out,col)),bead(root0+c,sheen(out,col)),bead(root0+d*(k*(.030f+.022f*n)),sheen(out,col*.97f)));
  }
 }
}
// Broad feet that turn in. The front claws are as long as the foot.
void americanBadgerPaw(const Beast &b,float r,bool hind,int side,V fur,V claw){
 if(crowdLOD>1){rod(pos(-r,0,.55f*r),pos(1.4f*r,0,.40f*r),b.k*.85f*r,b.k*.8f*r,fur,3);return;}
 const V X=axisX,Y=axisY;const float in=(hind?-.12f:-.38f)*side;
 axisX=X*cos1(in)+Y*sin1(in);axisY=Y*cos1(in)-X*sin1(in);
 const float heel=hind?-1.7f*r:-1.05f*r,ball=hind?1.1f*r:.95f*r;
 const Station s[]={{heel,.44f*r,.60f*r,.44f*r,.44f*r},{mix(heel,ball,.45f),.60f*r,1.02f*r,.74f*r,.60f*r},{ball,.46f*r,1.12f*r,.50f*r,.46f*r},{ball+.40f*r,.36f*r,.90f*r,.26f*r,.34f*r}};
 shell(b,s,4,[&](const Spot &q){return fur*mix(.70f,1.05f,sm(-.8f,.3f,q.top));},4,b.close?8:7);
 if(b.near)for(int j=0;j<5;j++){
  const float o=j-2.f,v=o*.42f*r,u=ball+(.36f-.07f*o*o)*r,l=(hind?.70f:1.75f-.11f*o*o)*r;
  oval(pos(u,v,.36f*r),{.42f*r,.25f*r,.34f*r},fur*(j&1?.95f:1.10f),4);
  // They bow over and end on the soil.
  const V p[]={pos(u+.24f*r,v,.46f*r),pos(u+.24f*r+.55f*l,v*1.06f,.50f*r),pos(u+.24f*r+l,v*1.04f,.05f*r)};
  const float w[]={.170f*r,.150f*r,.03f*r};
  hose(p,w,3,[&](const Spot &q){return mix(claw*.72f,claw*1.08f,edge(.0f,.45f,q.u))*(q.top<0?.8f:1);},b.close?4:3,1.2f);
 }
 axisX=X;axisY=Y;
}
void draw137(const Call &a){
 const float kit=1-sm(.10f,.34f,a.self.age),heft=mix(a.self.male()?1.f:.92f,.88f,kit),shorter=1-.17f*kit;
 static constexpr Station grown[]={
  {-.47f,.300f,.075f,.060f,.095f},{-.41f,.302f,.152f,.108f,.155f},{-.28f,.300f,.206f,.138f,.188f},{-.08f,.298f,.222f,.146f,.196f},
  {.10f,.298f,.210f,.142f,.192f},{.24f,.302f,.182f,.128f,.176f},
  {.33f,.312f,.158f,.112f,.150f},{.42f,.326f,.122f,.088f,.108f}};
 // Resting, it spreads out flat.
 Station body[8];const float lie=foldBody>0?0:resting;
 for(int i=0;i<8;i++){
  body[i]=grown[i];body[i].x*=shorter;body[i].w*=heft*(1+.13f*lie);body[i].up*=1-.14f*lie;body[i].down*=1-.30f*lie;
  if(i>4)body[i].z+=.009f*(i-4)*kit;
  // Without its fur drawn, the outline has to carry it.
  if(a.d>12*bonds::detail()){body[i].w+=.014f;body[i].down+=.014f;}
 }
 Plan plan={body,6,8,
  {-.29f*shorter,.118f*heft,.255f,.115f,.105f,.060f,.14f,{.095f,.066f,.042f,.036f,.040f},1.35f,.014f},
  {.205f*shorter,.112f*heft,.250f,.105f,.105f,.055f,0,{.088f,.066f,.050f,.043f,.045f},1.30f,.012f},
  Way::Paw,.55f,.30f,.242f,1.0f,.22f,.012f};
 if(a.d>12*bonds::detail())plan.hind.r[0]=plan.fore.r[0]=.074f;
 Beast b=begin(137,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 plan.fore.y*=1-.15f*b.rest;plan.hind.y*=1-.25f*b.rest;
 const Move real=b.move;const bool close=b.close,far=b.far;
 // Standing, it now and then digs with one hand after the other. Eating, always.
 const float calm=(1-sat(8*real.go))*(1-b.rest)*(foldBody>0?0.f:1.f),idle=calm*sm(.35f,.85f,sin1(T*.17f+TAU*b.idle.seed));
 const float beat=T*1.15f+b.idle.seed;
 b.pitch-=.10f*idle;b.bob+=.006f*idle*sin1(2*TAU*beat);
 const V silver=mix(rgb(0x958d80),rgb(0x99907f),kit),dark=rgb(0x4a423b),pale=rgb(0xd8cebb),buff=rgb(0xb7a585),
  black=rgb(0x231d1c),white=rgb(0xf0e9dc),foot=rgb(0x332a27),horn=rgb(0xd9c8a4);
 const float mixed=b.near?1:0,neck=body[5].x;
 auto coat=[&](const Spot &s){
  const float n=mixed*(blot(s.x,s.y,s.z,.10f,3)-.5f);
  V c=mix(silver,dark,.42f*edge(.35f,1.f,s.top+.7f*n));
  c=mix(c,mix(buff,pale,.45f),.75f*edge(.31f,.19f,s.z+.06f*n));
  // The nape is dark beside the stripe, the throat white.
  const float up=edge(neck-.06f,neck+.10f,s.x);
  c=mix(c,dark*.8f,.75f*up*edge(.55f,.85f,s.top));
  c=mix(c,white,.75f*up*edge(-.35f,-.75f,s.top));
  return c*(1+.35f*mixed*(blot(s.x*.6f,s.y,s.z,.045f)-.5f));
 };
 // Each hair is banded, so pale and dark tips lie side by side.
 auto hair=[&](const Spot &s){
  const float n=blot(s.x*.7f,s.y,s.z,.018f)-.5f;
  return mix(coat(s),n>0?pale:dark,mn(n>0?.60f:.55f,2.6f*ab(n)));
 };
 const V O=origin,Y=axisY,Z=axisZ;
 {
  // The body rolls from side to side over its feet.
  const float roll=.105f*real.wave(1,.02f)*b.ride*(1-.8f*real.gallop),c=cos1(roll),s=sin1(roll);
  axisY=Y*c+Z*s;axisZ=Z*c-Y*s;origin=O+Z*.24f-axisZ*.24f;
 }
 b.close=false;b.far=far&&crowdLOD>1;hide(b,a.x,a.y,a.heading,a.id,coat);b.far=far;
 {
  const int N=sleeve.n;const float flatter=1-.45f*b.rest;
  if(b.near){
   brownBearFur(b,1,N-3,-1,close?.100f:.11f,close?.0265f:.040f,.09f,.40f,[&](const Spot &s){return (s.top<-.55f&&s.x>-.36f)||(s.top>.93f&&s.x>neck-.04f)?V{-1,0,0}:hair(s);},close);
   // The rump is too round for rows of fur: tufts of its own hang over it.
   for(int g=0;g<3;g++)for(int i=0;i<sleeve.sides;i++){
    const float n=rand1(U(g*41+i*7));const int o=i+1;const V c=mix(sleeve.p[0][i],sleeve.p[1][i],.05f+.42f*g),e=mix(sleeve.p[0][o],sleeve.p[1][o],.05f+.42f*g);
    const V out=norm(norm(c-trunk(b,body[1].x+.06f,.30f))-axisX*(.6f/b.k)),m=mix(c,e,g&1?.5f:0.f),d=norm(out*.35f-axisZ*(1/b.k)),side=norm(cross(d,out))*(b.k*.026f);
    const V col=hair(sleeve.at[1][i]);
    soft(bead(m-side,sheen(out,col)),bead(m+side,sheen(out,col)),bead(m+d*(b.k*(.075f+.03f*n)),sheen(out,col*(.95f+.12f*n))));
   }
   // The skirt.
   brownBearFur(b,3,N-4,-1,.13f*flatter,close?.024f:.034f,.42f,1.5f,[&](const Spot &s){return s.top>-.20f||s.top<-.85f?V{-1,0,0}:mix(hair(s),pale,.25f);},close);
  }
  // Further off one light layer keeps the outline ragged.
  else if(!far&&!crowdLOD)brownBearFur(b,1,N-3,-1,.11f,.040f,.06f,.7f,[&](const Spot &s){return s.top<-.8f||(s.top>.9f&&s.x>neck-.04f)?V{-1,0,0}:mix(coat(s),pale,.16f*blot(s.x,s.y,s.z,.03f));});
  if(crowdLOD<2)americanBadgerStripe(b,int(N*.70f),N-1,.004f,.021f,b.near?.017f:.006f,white,close);
 }
 origin=O;axisY=Y;axisZ=Z;
 b.headYaw+=.10f*real.wave(1,.30f)*(1-b.eat);
 b.headAngle+=.22f*idle*(1-b.eat)+.03f*idle*sin1(TAU*beat);
 auto limb=[&](const Spot &s,int,int){return mix(mix(silver,buff,.4f),foot,edge(.30f,.56f,s.u))*(.88f+.24f*blot(s.x,s.y,s.z,.035f));};
 bool furred=false;b.close=false;if(close)b.legSides=7;
 const float busy=mx(idle,calm*b.eat*(encounter::drinking?0:1));
 legs(b,coat,[&](const Spot &s,int i,int j){
  if(!furred&&close){
   furred=true;
   brownBearFur(b,1,sleeve.n-4,1,.075f,.027f,.14f,.25f,[&](const Spot &q){
    if(q.side*j<-.05f||(q.top>.4f&&q.u>.12f))return V{-1,0,0};
    return mix(hair(onTrunk(b,q)),limb(q,i,j),sm(.08f,.30f,q.u));
   });
  }
  return limb(s,i,j);
 },[&](int i,int j,const Leg &l){
  b.close=close;furred=false;
  americanBadgerPaw(b,l.r[4],i<0,j,foot,horn);
  b.close=false;
  // The forelegs come after the hind ones.
  if(i<0&&j>0&&calm>0){b.move.cycle=beat;b.move.go=2.6f*busy;b.move.sweep=.13f*busy;b.move.duty=.52f;}
 });
 b.move=real;
 auto brush=[&](const Spot &s){return mix(mix(silver,buff,.6f),dark,.55f*edge(.5f,1.f,s.u))*(.92f+.10f*s.top);};
 tail(b,{mix(.20f,.15f,kit),-.55f+.35f*real.trot+.3f*real.gallop,.10f,.048f,.050f,.45f,.14f,1.5f},brush);
 if(close)brownBearFur(b,1,sleeve.n-1,1,.080f,.028f,.28f,.12f,[&](const Spot &s){return mix(brush(s),pale,.5f*blot(s.x*9,s.side,s.top,.5f));});
 b.close=close;
 {
  Head head(b);
  const float big=mix(a.self.male()?1.10f:1.02f,1.16f,kit),k=b.k;axisX=axisX*(big*(1-.14f*kit));axisY=axisY*big;axisZ=axisZ*big;b.k*=big;
  // Flat and wide between the ears, then a wedge that turns up at the tip.
  static constexpr Station skull[]={{-.090f,-.005f,.088f,.066f,.080f},{-.040f,.003f,.130f,.082f,.100f},{.020f,.000f,.142f,.080f,.104f},{.072f,-.011f,.124f,.071f,.092f},{.114f,-.024f,.091f,.055f,.070f},{.152f,-.033f,.066f,.043f,.053f},{.190f,-.034f,.052f,.037f,.043f},{.218f,-.030f,.041f,.031f,.034f},{.232f,-.027f,.026f,.022f,.023f}};
  auto face=[&](const Spot &s){
   const float x=s.x,n=.05f*(blot(s.x,s.y,s.z,.022f)-.5f);
   V c=mix(white,silver,.8f*edge(-.035f,-.085f,x+n));
   // The dark cap runs from the nose through the eyes and narrows behind them.
   const float line=mix(mix(.76f,.16f,edge(.048f,.106f,x)),.42f,edge(.12f,.19f,x))+n;
   c=mix(c,mix(foot,dark,.35f*edge(.05f,-.05f,x)),edge(line-.07f,line+.07f,s.top));
   // The badge: an upright crescent in front of each ear.
   const float mid=.022f+.030f*sq(s.top+.05f);
   return mix(c,black,edge(.036f,.022f,ab(x-mid+n*.2f))*edge(.62f,.50f,s.top)*edge(-.78f,-.60f,s.top));
  };
  b.close=crowdLOD<2;const int fine=b.near?18:far?9:14;shell(b,skull,9,face,fine,fine);b.close=close;
  const int N=sleeve.n;
  if(crowdLOD<2)americanBadgerStripe(b,int(N*.12f),int(N*.90f),.019f,.007f,.005f,white,false);
  if(close)brownBearFur(b,2,N/2-1,-1,.042f,.0105f,.16f,.25f,[&](const Spot &s){return s.top>.90f||s.top<-.9f||s.x>.055f?V{-1,0,0}:face(s);},true);
  if(crowdLOD<2)almond(b,{.108f,.081f,.006f},mix(.0170f,.0190f,kit),rgb(0x3a2415),foot,.62f,.74f,.14f);
  if(crowdLOD<2)nose(b,.235f,-.020f,.0240f,.0190f,black);
  line(b,{.226f,.020f,-.047f},{.188f,.044f,-.063f},.0028f,black);line(b,{.188f,.044f,-.063f},{.135f,.072f,-.074f},.0026f,black);
  whiskers(b,.186f,.048f,-.044f,.075f,pale,2);
  if(crowdLOD<2)raccoonEar(b,{-.022f,.112f,.038f},{-.032f,.140f,.080f},.036f,white,black*1.2f,mix(dark,buff,.35f));
  b.k=k;
 }
 sexed(b,-.36f,.14f,.35f,mix(silver,dark,.4f));
}
}
