#pragma once
// Western rattlesnake: a corn snake's spine and skin, much stouter, with a
// ringed tail and a rattle that it holds off the ground.
#include "corn-snake.h"
namespace beasts {
// The skin of one stretch of the spine, so the tail can have its own marks.
ONE_COPY void westernRattlesnakeSkin(const Beast &b,const CornSnakeSpine &o,float from,float to,const CornSnakeBand *band,int blotches,U seed){
 CornSnakeSpine &q=cornSnakeSpine;constexpr int N=cornSnakeNodes;
 for(int i=0;i<N;i++){
  const float t=mn(N-1.001f,mix(from,to,float(i)/(N-1))/o.length*(N-1));const int e=int(t);const float u=t-e;
  q.p[i]=mix(o.p[e],o.p[e+1],u);q.side[i]=mix(o.side[e],o.side[e+1],u);q.up[i]=mix(o.up[e],o.up[e+1],u);
  q.w[i]=mix(o.w[e],o.w[e+1],u);q.h[i]=mix(o.h[e],o.h[e+1],u);
 }
 q.length=to-from;cornSnakeSkin(b,band,blotches,seed);
}
void draw62(const Call &a){
 const bool young=a.self.young(),male=a.self.male();
 Beast b=loose(a,.19f);
 const U who=encounter::identity(a.id);const float own=b.idle.seed;
 // Someone wild and close by makes it coil up and buzz. A companion stays calm.
 const float fear=foldBody>0||bonds::active||bonds::ridden()||!params[128]?0:sm(16,7,sq(::X-a.x)+sq(::Y-a.y))*(1-b.eat);
 b.rest=mx(b.rest,fear*(1-sm(0,.5f,b.move.go)));
 const float slim=young?.90f:1,butt=male?1.88f:1.95f,full=2.20f;
 const float size[][3]={{0,.038f,.056f},{.09f,.046f,.076f},{.18f,.048f,.086f},{.40f,.070f*slim,.128f*slim},{.80f,.098f*slim,.178f*slim},{1.25f,.105f*slim,.190f*slim},{1.60f,.090f*slim,.166f*slim},{1.88f,.057f,.108f},{2.02f,.043f,.082f},{full,.029f,.054f}};
 CornSnakePlan plan{size,10,full,.86f};plan.hand=rand1(who+31)<.5f?1:-1;
 plan.sway=.15f;plan.coil=.13f;plan.pitch=.20f;plan.raise=.05f;plan.front=.60f;
 cornSnakeLay(b,a,plan);
 constexpr int N=cornSnakeNodes;static CornSnakeSpine o;o=cornSnakeSpine;
 const float coil=foldBody>0?0:sm(0,1,b.rest),step=full/(N-1),k=b.k;const V Up=norm(axisZ);
 {
  // Coiled, the neck is drawn back in an S. The collar has its place already,
  // so a neck with a collar stays straight.
  V color;const V *p=cornSnakeSpine.p;const int mid=int(plan.front/step),base=int(1.90f/step);
  const float bow=bonds::collared(color)?0:coil;
  for(int i=mid-1;i>=0;i--){
   const float v=1-float(i)/mid,t=-1.30f*plan.hand*bow*sin1(TAU*v*(.7f+.3f*v));const V d=p[i]-p[i+1];
   o.p[i]=o.p[i+1]+d*cos1(t)+cross(Up,d)*sin1(t)+Up*(.10f*k*bow/mid);
  }
  // The end of the tail bends up, and stands upright in the coil.
  if(foldBody<=0)for(int i=base+1;i<N;i++){
   const float v=float(i-base)/(N-1-base),t=mix(.80f*v,1.40f*sm(0,.6f,v),coil);V d=p[i]-p[i-1];d=norm(d-Up*dot(d,Up));
   o.p[i]=o.p[i-1]+(d*cos1(t)+Up*sin1(t))*(step*k);
  }
  for(int i=0;i<N;i++){
   const V d=norm(o.p[i?i-1:0]-o.p[i<N-1?i+1:i]);V l=o.side[i];
   // The side follows the turn of the neck.
   if(i<mid){l=cross(Up,d);if(dot(l,l)<1e-6f)l=o.side[i];}
   l=norm(l-d*dot(l,d));o.side[i]=l*k;o.up[i]=cross(d,l)*k;
  }
  b.joint=o.p[0];
 }
 // Sandy grey to brown, each one its own. Young ones have stronger marks.
 const V ground=mix(rgb(0x877b68),rgb(0x7f6b52),own),flank=mix(ground,rgb(0xaa9d82),.45f),cream=rgb(0xd8c9a2);
 const V dark=young?rgb(0x35210f):mix(rgb(0x432d1c),rgb(0x4b3621),own),ink=rgb(0x1a120d),pale=rgb(0xdccfaa),low=mix(flank,pale,.6f),spot=mix(dark,flank,.30f);
 const CornSnakeBand band[]={
  {0,.32f,.055f,dark*1.12f,cream,ground},{.45f,.31f,.055f,dark,cream,ground},{.85f,.25f,.060f,dark*.95f,cream,ground},{1.15f,.10f,.05f,cream,cream,mix(ground,flank,.5f)},
  {1.42f,.40f,.03f,flank,flank,cream},{1.78f,.33f,.05f,flank,cream*.95f,spot},{2.10f,.41f,.03f,low,low,cream},
  {2.45f,.30f,0,pale,pale,pale},{PI,.30f,0,pale,pale,pale}};
 CornSnakeBand ring[9];
 for(int i=0;i<9;i++){const V d=mix(ink,dark,.35f);ring[i]={band[i].turn,.24f,.02f,d,d,mix(cream,ground,i<6?.25f:.05f)};}
 westernRattlesnakeSkin(b,o,0,butt,band,9,who);
 // The tail is thin: half the faces do.
 Beast thin=b;thin.close=false;
 westernRattlesnakeSkin(thin,o,butt,full,ring,3,who+5);
 {
  // The rattle: loose rings of horn, one more for each shed skin.
  const int rings=crowdLOD>1?1:young||b.far?2:b.near?6:3,n=2*rings+1;V c[13];float r[13];
  const float len=young?.055f:.165f,buzz=fear*.016f*sin1(76*T);
  const V d=norm(o.p[N-1]-o.p[N-2]);
  for(int i=0;i<n;i++){
   const float v=float(i)/(n-1);
   c[i]=o.p[N-1]+(d*(k*(v*len-.006f)))+o.side[N-1]*(buzz*v)+o.up[N-1]*(.014f*v*v);
   r[i]=(young?.024f:.029f)*(1-.30f*v)*(i&1?1:i==n-1?.55f:.70f);
  }
  hose(c,r,n,[&](const Spot &s){return mix(rgb(0x5d4930),rgb(0xc4ab7c),.5f-.5f*cos1(TAU*rings*s.u));},b.close?6:b.far?3:5,1.35f,o.up[N-1]);
 }
 Head head(b);
 const float big=young?1.22f:1.06f;axisX=axisX*big;axisY=axisY*big;axisZ=axisZ*big;b.k*=big;
 // Wide at the back for the venom glands, on a narrow neck.
 static constexpr Station skull[]={{-.055f,-.004f,.044f,.036f,.024f},{-.015f,0,.068f,.042f,.026f},{.030f,.002f,.086f,.046f,.026f},{.075f,.003f,.084f,.046f,.025f},{.120f,.003f,.068f,.044f,.023f},{.160f,.001f,.055f,.038f,.021f},{.205f,-.004f,.045f,.030f,.019f},{.232f,-.008f,.032f,.021f,.014f},{.242f,-.012f,.017f,.010f,.008f}};
 static constexpr Station whole[]={{-.055f,-.004f,.044f,.036f,.040f},{.030f,.002f,.088f,.046f,.048f},{.085f,.003f,.082f,.046f,.045f},{.160f,.001f,.055f,.038f,.034f},{.240f,-.012f,.022f,.014f,.016f}};
 auto face=[&](const Spot &s){
  const V c=mix(mix(ground,flank,edge(.5f,-.1f,s.top)),pale,edge(-.10f,-.40f,s.top));
  // A darker crown, fading towards the snout.
  if(b.near)return mix(c,dark,.45f*edge(.55f,1,s.top)*edge(.55f,.15f,s.u));
  return mix(c,dark,.8f*edge(.35f,.1f,ab(s.top-.05f))*edge(.75f,.6f,s.u));
 };
 if(!b.near)shell(b,whole,5,face,9,12);
 else{
  shell(b,skull,9,face,9,12);
  const float gape=foldBody>0?.05f:encounter::drinking?b.eat*(.06f+.05f*sin1(6*T)):b.eat*(.24f+.15f*sin1(2.7f*T+TAU*own)),c=cos1(gape),s=sin1(gape);
  const V at=origin,X=axisX,Z=axisZ;axisX=X*c-Z*s;axisZ=Z*c+X*s;origin=at-Z*.018f;
  static constexpr Station jaw[]={{-.050f,0,.042f,.010f,.018f},{0,-.002f,.070f,.012f,.026f},{.040f,-.002f,.077f,.012f,.026f},{.100f,-.001f,.065f,.011f,.022f},{.170f,0,.049f,.009f,.016f},{.215f,.001f,.036f,.007f,.011f},{.231f,.002f,.018f,.004f,.006f}};
  shell(b,jaw,7,[&](const Spot &s){return s.top>.6f?mix(pale,rgb(0xd49488),sm(0,.3f,b.eat)):pale*(s.top>-.2f?.93f:1);},6,8);
  origin=at;axisX=X;axisZ=Z;
  // A dark stripe between two cream lines runs from the eye to the jaw.
  static constexpr CornSnakeRow line[]={{-.030f,1.30f,2.00f},{.035f,1.18f,1.92f},{.085f,1.02f,1.80f},{.140f,.95f,1.75f}},stripe[]={{-.030f,1.42f,1.86f},{.035f,1.30f,1.77f},{.085f,1.15f,1.66f},{.140f,1.08f,1.60f}};
  for(int j=-1;j<=1;j+=2){
   cornSnakeMark(b,skull,9,line,4,cream,j,.0040f);cornSnakeMark(b,skull,9,stripe,4,dark,j,.0062f);
   oval(pos(.232f,j*.0235f,.000f),{.0045f,.0045f,.0045f},ink,5);   // Nostril.
   oval(pos(.200f,j*.0445f,-.006f),{.0065f,.0035f,.0055f},ink,5);  // Heat pit.
   oval(pos(.146f,j*.0430f,.0300f),{.034f,.0180f,.0075f},ground*1.08f,6); // Brow scale.
  }
 }
 const float r=.0205f,out=.26f;const V eye={.152f,.0440f,.0120f};
 cornSnakeEye(b,eye,r,rgb(0xb98d3c)*(b.near?1:.6f),ink,out,.24f);
 // An upright slit, taller than the shared eye makes it.
 if(b.near)for(int j=-1;j<=1;j+=2)oval(pos(eye.x+r*.24f,j*(eye.y+r*.90f),eye.z+r*.12f),{r*.13f,r*.13f,r*.62f},ink,5);
 cornSnakeTongue(b,.236f,-.018f,.13f,rgb(0x6d2a35));
}
}
