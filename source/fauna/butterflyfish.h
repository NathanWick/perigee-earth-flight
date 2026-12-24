#pragma once
// Threadfin butterflyfish: a thin white disc, yellow behind, with fine lines
// in chevrons, a black band through the eye and a black spot on the back fin.
#include "clownfish.h"
#include "blue-tang.h"
namespace beasts {
// Fine lines on the skin, each straight from x0,z0 to x1,z1 and thin at its ends.
struct ButterflyfishLine {float x0,z0,x1,z1;};
ONE_COPY void butterflyfishLines(const Fish &f,const ButterflyfishLine *q,int n,float half,Dye paint){
 const Beast &b=f.b;const int steps=b.near?5:3;const float lift=b.near?.005f:.009f;
 for(int j=-1;j<=1;j+=2){
  auto at=[&](int i,int row)->bodyChip::Knot{
   const ButterflyfishLine &l=q[row/2];const float t=float(i)/steps,dx=l.x1-l.x0,dz=l.z1-l.z0,s=1/root(dx*dx+dz*dz);
   const float w=half*(b.near?1:1.5f)*(.25f+.75f*sm(0,.25f,t)*sm(1,.8f,t))*(row&1?-j:j);
   const float x=l.x0+dx*t-dz*s*w,z=l.z0+dz*t+dx*s*w,m=f.middle(x),top=mx(-.985f,mn(.985f,(z-m)/(z>m?f.above(x):f.below(x))));
   const V p=f.on(x,top,j,lift);V c,a,o,u;f.frame(x,c,a,o,u);
   const V N=norm(o*(j*root(1-top*top)/f.width(x))+u*(top/f.above(x)));
   return {p,N,paint({t,x,p.y,z,float(j),top})};
  };
  if(bodyChip::grid(steps,2*n-1,at,true))continue;
  for(int r=0;r<2*n;r+=2){
   Corner o[2];
   for(int i=0;i<=steps;i++){
    Corner c[2];for(int e=0;e<2;e++){const auto k=at(i,r+e);c[e]=bead(k.p,sheen(k.n,k.col),k.n);}
    if(i){soft(o[0],c[1],o[1]);soft(o[0],c[0],c[1]);}
    o[0]=c[0];o[1]=c[1];
   }
  }
 }
}
// Where a fin of clownfishFan stands at t along its root and u out to its edge.
V butterflyfishOnFan(const Fish &f,const ClownfishFan &q,float t,float u,float size,float y=0){
 static constexpr float seven[]={0,1/6.f,2/6.f,.5f,4/6.f,5/6.f,1};
 V p=mix(q.front,q.back,t);if(q.seat)p.z=f.middle(p.x)+q.seat*.9f*(q.seat>0?f.above(p.x):f.below(p.x));
 const float a=mix(q.fan0,q.fan1,t);V o=p+(q.ray*cos1(a)+q.across*sin1(a))*(curve(q.len,seven,7,t)*size*u);o.y+=y;
 // Below the rim the web is flat from its root on.
 return f.place(o+f.drag(p.x,q.flow*u*mx(u,q.rim)));
}
// The stiff spines in front of a back or belly fin, from t0 to t1. Their
// points stand out of the web.
void butterflyfishSpines(const Fish &f,const ClownfishFan &q,int n,float t0,float t1,float size,float out,V col){
 if(f.b.near)for(int i=0;i<n;i++){
  const float t=mix(t0,t1,float(i)/(n-1));
  rod(butterflyfishOnFan(f,q,t,.1f,size),butterflyfishOnFan(f,q,t,out,size),f.b.k*.0085f,f.b.k*.0015f,col,3);
 }
}
// A round spot on both faces of a fin.
void butterflyfishSpot(const Fish &f,const ClownfishFan &q,float t,float u,float dt,float du,float size,V col){
 const int n=f.b.near?10:5;const float y=f.b.near?.015f:.018f;
 for(int j=-1;j<=1;j+=2){
  const V N=norm(axisY)*float(j);const Corner m=bead(butterflyfishOnFan(f,q,t,u,size,j*y),sheen(N,col),N);Corner o={};
  for(int i=0;i<=n;i++){
   const float a=TAU*(i%n)/n;const Corner c=bead(butterflyfishOnFan(f,q,t+dt*cos1(a),u+du*sin1(a),size,j*y),sheen(N,col),N);
   if(i)j<0?soft(m,o,c):soft(m,c,o);
   o=c;
  }
 }
}
void draw37(const Call &a){
 Beast b=loose(a);
 const V O=origin,X=axisX,Y=axisY,Z=axisZ;
 const bool still=a.mounted||foldBody>0,crowd=crowdLOD>1;
 const float grown=a.self.grown,young=1-grown,cow=a.self.male()?0:grown,own=TAU*b.idle.seed,rest=still?0:b.rest;
 const float eat=still||encounter::drinking?0:b.eat,peck=eat*sq(mx(0,sin1(4.6f*T+own)));
 const float look=still?0:.6f*mx(-.4f,mn(.4f,encounter::gaze(a.x,a.y,a.heading,a.id).angle));
 // It turns in quick flicks and holds still between them, and picks at the
 // coral with a short jab. At rest it leans between the branches.
 const float flick=still?0:(sm(-.3f,.3f,sin1(.9f*T+own))-.5f)*(1-rest)*(1-eat)*(1-.7f*b.move.go);
 if(!still){
  const float yaw=.26f*flick+.4f*look,c=cos1(yaw),s=sin1(yaw);
  axisX=X*c+Y*s;axisY=Y*c-X*s;
  tangLean(.16f*flick+.03f*sin1(1.3f*T+own)+.32f*rest,.40f*eat+.10f*peck-.10f*rest);
  origin=origin+axisX*(.045f*peck);
 }
 static constexpr Station body[]={
  {-.500f,.004f,.010f,.062f,.060f},{-.455f,.006f,.021f,.068f,.066f},{-.400f,.006f,.034f,.118f,.108f},{-.320f,.004f,.052f,.212f,.190f},
  {-.200f,0,.075f,.310f,.275f},{-.060f,0,.092f,.366f,.322f},{.060f,0,.100f,.380f,.326f},{.170f,0,.102f,.362f,.304f},
  {.270f,-.004f,.096f,.306f,.258f},{.350f,-.012f,.086f,.232f,.200f},{.420f,-.024f,.071f,.146f,.142f},{.475f,-.036f,.053f,.086f,.092f},
  {.525f,-.048f,.037f,.055f,.060f},{.570f,-.056f,.027f,.041f,.041f},{.604f,-.060f,.021f,.030f,.029f},{.616f,-.061f,.008f,.010f,.010f}};
 const float beat=a.phase*3.6f,row=beat*.9f+2.9f*T+own;
 Fish f(b,body,16,{beat,.56f,.10f*(1+.8f*b.move.gallop)*(1-.5f*rest),.08f,2.6f,false,.6f*look+.25f*flick},(1+.10f*cow)*(1+.01f*b.idle.breath),1,1.05f+.04f*cow);
 const float dusk=.25f*rest;const V grey=rgb(0x8d8a78);
 const V white=mix(rgb(0xfbfaf2),grey,dusk),yellow=mix(rgb(0xffd012),grey,dusk),amber=mix(rgb(0xf7a80e),grey,dusk),ink=rgb(0x121016);
 auto coat=[&](const Spot &s){
  V c=mix(white,mix(yellow,amber,.6f*sm(-.30f,-.48f,s.x)),sm(.04f,-.20f,s.x-.42f*s.z));
  c=mix(c,yellow,.45f*sm(.80f,1.f,s.top));
  return c*(1-.09f*sm(-.4f,-1.f,s.top));
 };
 // The first three edges and the last only keep the outline from far away.
 static constexpr ClownfishEdge edges[]={{-.34f},{-.13f},{.09f,.03f},{.268f,.080f,.004f},{.336f,.092f,-.042f},{.505f}};
 clownfishSkin(f,edges,6,[&](const Spot &s){
  const int z=int(s.u+.5f);
  if(z==4)return ink;
  return z>4?mix(white,mix(yellow,amber,.3f),.30f*sm(.47f,.60f,s.x)+.35f*sm(.1f,.9f,s.top)):coat(s);
 },.02f,.095f,14);
 // Lines rise to the back fin, and others fall from the lowest of them.
 static constexpr ButterflyfishLine lines[]={
  {.220f,-.050f,-.140f,.276f},{.259f,-.007f,-.109f,.326f},{.298f,.036f,-.043f,.345f},{.322f,.092f,.034f,.353f},{.290f,.199f,.129f,.344f},
  {.199f,-.055f,-.024f,-.301f},{.159f,-.019f,-.088f,-.292f},{.119f,.017f,-.147f,-.276f},{.079f,.054f,-.203f,-.258f},{.039f,.090f,-.245f,-.225f},
  {-.001f,.126f,-.291f,-.194f},{-.041f,.162f,-.308f,-.134f},{-.081f,.198f,-.343f,-.092f}};
 if(!b.far)butterflyfishLines(f,lines,13,.0058f,[&](const Spot &s){return mix(rgb(0x5b5263),coat(s),b.near?.12f:.3f);});
 // Fins carry the disc on behind. The spines in front fold when it darts.
 static constexpr ClownfishFan dorsal={{.20f,0,0},{-.435f,0,0},{-.5f,0,.866f},{.866f,0,.5f},-.05f,-.86f,{.050f,.085f,.098f,.112f,.150f,.185f,.105f},.008f,.86f,1,.3f};
 static constexpr ClownfishFan anal={{-.06f,0,0},{-.435f,0,0},{-.5f,0,-.866f},{.866f,0,-.5f},-.10f,-.86f,{.045f,.085f,.115f,.140f,.160f,.165f,.095f},.008f,.86f,-1,.3f};
 static constexpr ClownfishFan caudal={{-.480f,0,.054f},{-.480f,0,-.046f},{-1,0,0},{0,0,1},.46f,-.46f,{.182f,.184f,.180f,.178f,.180f,.184f,.182f},.009f,.84f,0,.5f};
 const float fold=(a.mounted?.4f:1)*(1-.25f*b.move.gallop)*(1-.2f*rest);
 auto web=[&](const Spot &s){
  const V c=mix(coat({0,s.x,0,s.z,0,.5f}),amber,.45f*s.u*sm(-.1f,-.4f,s.x));
  return s.u>.86f?mix(c,white,.55f):c;
 };
 clownfishFan(f,dorsal,1,web,fold,13);
 clownfishFan(f,caudal,1,[&](const Spot &s){return s.u>.84f?mix(yellow,white,.75f):mix(yellow,amber,.7f*sm(.35f,.84f,s.u));},1,9);
 if(!crowd){
  clownfishFan(f,anal,1,web,fold,11);
  butterflyfishSpines(f,dorsal,9,.02f,.56f,fold,1.32f,mix(white,yellow,.35f));
  butterflyfishSpines(f,anal,3,.02f,.22f,fold,1.30f,mix(white,yellow,.5f));
  // The false eye. In a young one it is larger.
  butterflyfishSpot(f,dorsal,.80f,.56f,.044f*(1+.25f*young),.24f*(1+.2f*young),fold,ink);
  if(!b.far)for(int j=-1;j<=1;j+=2){
   // Breast fins scull in turn and fold back in a dart.
   ClownfishFan breast={{.215f,.096f,-.050f},{.200f,.094f,-.125f},{},{},.55f,-.55f,{.150f,.185f,.195f,.185f,.160f,.130f,.095f},.006f,.86f,0,0};
   clownfishScull(breast,row+(j>0?0:PI),still?.35f:mix(.80f,.38f,b.move.gallop),still?0:.36f*(1-.5f*rest));
   clownfishFan(f,breast,j,[&](const Spot &s){return mix(white,yellow,.55f-.35f*s.u);},1,7);
   static constexpr ClownfishFan belly={{.215f,.040f,-.250f},{.150f,.036f,-.270f},{-.72f,.14f,-.68f},{.68f,.05f,-.73f},.10f,-.22f,{.200f,.205f,.180f,.150f,.120f,.090f,.060f},.007f,.86f,0,.2f};
   clownfishFan(f,belly,j,[&](const Spot &s){return mix(white,yellow,.25f+.3f*s.u);},1,4,V{-.02f*b.move.go,0,.010f*sin1(row+j)});
   if(b.near)f.slit(.262f,.10f,-.70f,j,.0030f,rgb(0xb9b4ae),.030f,.02f);
  }
  // Grown ones trail a thread from the corner of the back fin.
  if(b.near&&grown>.5f){
   constexpr int n=6;V p[n];float r[n];
   for(int i=0;i<n;i++){const float t=float(i)/(n-1);p[i]=butterflyfishOnFan(f,dorsal,.835f,.80f+1.05f*t,fold)+axisZ*(-.05f*t*t)+axisY*(.018f*t*t*sin1(1.7f*T+own-2*t));r[i]=.0065f*(1-.75f*t);}
   hose(p,r,n,[&](const Spot&){return amber;},4);
  }
 }
 clownfishEye(f,.378f,.27f,.041f*(1+.25f*young),rgb(0x6d4a1c),ink,.24f,.60f);
 clownfishLips(f,{.622f,0,-.061f},.015f,.012f,.0075f,.001f+.002f*b.idle.breath+.012f*eat*(1-peck),mix(white,amber,.35f));
 tangCollar(f,.15f);
 origin=O;axisX=X;axisY=Y;axisZ=Z;
}
}
