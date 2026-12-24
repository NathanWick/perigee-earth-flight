#pragma once
// Bengal tiger. Long back, heavy forehand, low-carried broad head with a pale
// cheek ruff, and a ringed tail. The stripes are thin bands laid on the
// finished skin, so their edges stay sharp however few corners the skin has.
#include "lion.h"
#include "tabby-cat.h"
namespace beasts {
// The upper half of a leg, kept while its lower half is drawn.
Sleeve bengaltigerThigh,bengaltigerTrunk;
// A place on a drawn skin: u along it, as its Spots count it, and an angle
// around it. 0 is its left, a quarter turn its top.
struct BengaltigerPlace {V p,n;};
BengaltigerPlace bengaltigerOn(const Sleeve &s,float u,float angle,float lift){
 const int S=s.sides,N=s.n;const float first=s.at[0][0].u,last=s.at[N-1][0].u;
 const float r=mx(0,mn(N-1.001f,(u-first)/(last-first)*(N-1)));const int i=int(r);const float f=r-i;
 float a=angle/TAU;a=(a-fl(a))*S;const int j=int(mn(S-1,a));const float g=a-j;
 const V c=s.p[i][j],d=s.p[i][j+1],e=s.p[i+1][j],h=s.p[i+1][j+1];
 const V p=mix(mix(c,d,g),mix(e,h,g),f),mid=mix(mix(s.p[i][0],s.p[i][S/2],.5f),mix(s.p[i+1][0],s.p[i+1][S/2],.5f),f);
 V n=norm(cross(mix(e-c,h-d,g),mix(d-c,h-e,f)));if(dot(n,p-mid)<0)n=n*-1.f;
 return {p+n*lift,n};
}
float bengaltigerLight(V n){return 1.05f+sat(dot(n,sun)*.78f+.2f+n.z*.18f);}
// How much lighter the trunk is than a corner of the limb that lies on it.
// With this the shoulder and the thigh take the light of the flank they grow
// out of, so no edge shows between them.
float bengaltigerGain(const Beast &b,const Spot &rest,int r,int i){
 const Sleeve &l=bengaltigerThigh,&t=bengaltigerTrunk;const int S=l.sides;i%=S;
 const V along=l.p[int(mn(l.n-1,r+1))][i]-l.p[int(mx(0,r-1))][i],round=l.p[r][(i+1)%S]-l.p[r][(i+S-1)%S];
 const V own=norm(cross(along,round)*-1.f);
 const Spot q=onTrunk(b,rest);int e=0;while(e<t.n-2&&t.at[e+1][0].x<q.x)e++;
 const float f=sat((q.x-t.at[e][0].x)/mx(1e-4f,t.at[e+1][0].x-t.at[e][0].x));
 const V flank=bengaltigerOn(t,mix(t.at[e][0].u,t.at[e+1][0].u,f),angleOf(q.top,q.side),0).n;
 return mx(.7f,mn(1.7f,bengaltigerLight(flank)/bengaltigerLight(own)));
}
// One stripe. It runs round the skin from angle a0 to a1 while it drifts from
// u0 to u1. w is its half width in u, bow how far its middle swings out, and
// blunt keeps it wide at the start, the end or all along (1, 2, 3).
void bengaltigerStripe(const Beast &b,const Sleeve &s,float u0,float u1,float a0,float a1,float w,V col,float bow=0,int blunt=0,float seed=0){
 if(s.n<2)return;
 const float first=s.at[0][0].u,last=s.at[s.n-1][0].u;
 const float lift=b.k*(b.close?.004f:b.near?.006f:.012f),cell=TAU/s.sides;
 // Bend only where the skin has an edge, so that it never cuts through.
 float at[40];int n=0;at[n++]=0;
 const float from=a0/cell,to=a1/cell,sign=to>from?1.f:-1.f;
 for(float e=sign>0?fl(from)+1:-fl(-from)-1;(to-e)*sign>0&&n<38;e+=sign){const float v=(e-from)/(to-from);if(v>.03f&&v<.97f)at[n++]=v;}
 at[n++]=1;
 if(n==2){at[1]=.5f;at[2]=1;n=3;}
 Corner l={},r={};
 for(int i=0;i<n;i++){
  const float v=at[i],a=mix(a0,a1,v);
  const float head=(blunt&1)?1:root(sat(v/.30f)),end=(blunt&2)?1:root(sat((1-v)/.55f));
  const float wide=w*head*end*(1+.22f*sin1(7*v+seed*TAU));
  const float u=mix(u0,u1,v)+bow*sin1(PI*v)+w*.55f*sin1(5*v+seed*19);
  const BengaltigerPlace p=bengaltigerOn(s,mx(first,mn(last,u-wide)),a,lift),q=bengaltigerOn(s,mx(first,mn(last,u+wide)),a,lift);
  const Corner x=bead(p.p,sheen(p.n,col)),y=bead(q.p,sheen(q.n,col));
  if(i){if(i>1||blunt&1)soft(l,r,x);if(i<n-1||blunt&2)soft(r,y,x);}
  l=x;r=y;
 }
}
// The stripes of trunk and neck. Both sides differ, and every tiger has its own.
void bengaltigerStripes(const Beast &b,const Sleeve &s,U id,V ink,bool cub){
 const float own=rand1(id*7+3);
 auto lay=[&](int j,float u0,float u1,float g0,float g1,float w,float bow,int blunt,float seed){
  bengaltigerStripe(b,s,u0,u1,PI*.5f-j*g0,PI*.5f-j*g1,w,ink,bow,blunt,seed);
 };
 const int count=b.near?14:12;
 for(int i=0;i<count;i+=crowdLOD>1?2:1)for(int j=-1;j<=1;j+=2){
  const U h=hash(id*131+i*29+j*7+11);const float r1=rand1(h),r2=rand1(h+3),r3=rand1(h+5);
  const float base=.050f+.066f*i+.010f*(rand1(hash(id+i))-.5f);
  // Close and bold on the loins, few and short over the shoulder.
  const float front=sm(.50f,.60f,base),neck=sm(.74f,.80f,base);
  const float w=mix(.0105f,.0075f,front)*(.85f+.35f*r1),lean=.030f*(r2-.5f)-.012f;
  const float from=r3<.45f?.0f:.10f+.16f*r2;
  const int kind=int(mn(2,3*rand1(h+8)));
  if(front>.5f&&neck<.5f){
   lay(j,base,base+lean,from,.75f+.45f*r1,w,.004f,from==0,own+r1);
   if(b.near)lay(j,base+.03f,base+.026f,1.0f,1.0f+.6f*r2,w*.6f,.0f,0,r2);
   continue;
  }
  if(neck>.5f){lay(j,base,base-.014f,from,1.5f+.5f*r1,w*.9f,-.006f,from==0,r3);continue;}
  if(kind==0||b.far){
   // A pair that closes at both ends round a strip of orange.
   const float to=1.75f+.35f*r1;
   if(b.far)lay(j,base,base+lean,from,to,w*(crowdLOD>1?1.9f:1.35f),0,from==0,r1);
   else{lay(j,base,base+lean,from,to,w*.68f,.0125f,from==0,r1);lay(j,base,base+lean,from+.10f,to-.05f,w*.62f,-.0125f,0,r2);}
  }else if(kind==1){
   // One that forks low on the flank.
   const float at=.95f+.25f*r1;
   lay(j,base,base+lean*.5f,from,at+.35f,w*1.15f,.003f,from==0,r1);
   lay(j,base+lean*.5f+.004f,base+lean+.016f,at,2.05f+.2f*r2,w*.70f,.003f,0,r2);
   if(b.close)lay(j,base+lean*.5f-.004f,base+lean-.016f,at-.05f,1.80f+.2f*r3,w*.62f,-.003f,0,r3);
  }else{
   // One broken in two: the lower half starts beside the upper.
   lay(j,base,base+lean,from,1.25f+.2f*r1,w*1.05f,.005f,from==0,r1);
   lay(j,base+lean+.020f,base+lean+.008f,1.05f,2.20f+.2f*r2,w*.85f,-.004f,0,r3);
  }
  // Short wedges between them, and the ends that cross the pale belly.
  if(b.close&&r2>.60f)lay(j,base+.034f,base+.030f,.0f,.50f+.35f*r1,w*.60f,.002f,1,r2);
  if(b.near&&!(i&1))lay(j,base+.032f,base+.026f,1.65f+.2f*r1,2.70f,w*.65f,.0f,0,r1);
 }
}
// The stripes of one leg: upper holds hip to hock, the open sleeve the rest.
// q runs from the back of the leg (-1.57) over its outside (0) to the front.
void bengaltigerLeg(const Beast &b,int i,int j,U id,V ink){
 auto lay=[&](const Sleeve &s,float u0,float u1,float q0,float q1,float w,int blunt,float seed,float bow=0){
  const float a0=j>0?q0:PI-q0,a1=j>0?q1:PI-q1;
  bengaltigerStripe(b,s,u0,u1,a0,a1,w,ink,bow,blunt,seed);
 };
 const Sleeve &t=bengaltigerThigh;
 if(i<0){
  // Curved bars round the haunch, thinner ones down to the hock.
  for(int e=0;e<(b.far?4:6);e++){
   const float r=rand1(hash(id*17+e*5+j)),u=.185f+.050f*e+.014f*(r-.5f);
   if(b.far){lay(t,u+.03f*e,u+.03f*e-.02f,-1.7f,.7f,.014f,1,r);continue;}
   lay(t,u+.030f,u-.012f,-2.0f,(e&1?-.10f:.60f)+.5f*r,.0112f-.0008f*e,0,r,e<4?-.020f:-.010f);
   if(b.near&&e<5&&!(e&1))lay(t,u+.026f,u+.034f,-.30f,1.0f+.3f*r,.0065f,0,1-r,-.010f);
   // The inside of the thigh is barred too.
   if(b.close&&e>1)lay(t,u,u+.012f,2.4f,3.6f,.0085f,0,r);
  }
  if(b.near)for(int e=0;e<2;e++)lay(sleeve,.70f+.07f*e,.69f+.07f*e,-2.5f,-.7f,.0085f,0,.4f*e);
 }else{
  // Forelegs are nearly plain outside, and barred within.
  for(int e=0;e<4;e++){
   const float r=rand1(hash(id*23+e*5+j)),u=.27f+.085f*e+.02f*(r-.5f);
   if(b.close||e&1)lay(t,u,u+.016f,2.0f,3.9f+.4f*r,.0110f-.001f*e,0,r);
   if(b.near&&(e==0||e==2))lay(t,u+.02f,u-.01f,-1.7f,-.35f+.4f*r,.0085f,0,r);
  }
  if(b.near)lay(sleeve,.72f,.73f,2.2f,3.9f,.0085f,0,.3f);
 }
}
void draw108(const Call &a){
 const bool cub=a.self.young(),male=a.self.male()&&!cub;
 const float big=male?1.f:cub?0.f:.35f;
 const U id=encounter::identity(a.id);
 Station body[]={
  {-.660f,.728f,.040f,.042f,.050f},{-.635f,.728f,.084f,.082f,.108f},{-.565f,.722f,.130f,.124f,.165f},{-.420f,.712f,.156f,.146f,.198f},{-.170f,.698f,.148f,.156f,.192f},
  {.120f,.682f,.160f+.010f*big,.182f,.212f+.010f*big},{.315f,.692f,.160f+.014f*big,.186f+.006f*big,.224f+.012f*big},{.455f,.738f,.142f+.016f*big,.158f+.010f*big,.190f+.014f*big},
  {.555f,.790f,.130f+.014f*big,.138f+.008f*big,.158f+.012f*big},{.635f,.835f,.120f,.118f,.132f}};
 Plan plan={body,8,10,
  {-.420f,.076f,.725f,.312f,.300f,.195f,.36f,{.104f,.071f,.045f,.041f,.050f},1.90f,.012f},
  {.285f,.080f,.695f,.288f,.280f,.164f,.0f,{.085f,.068f,.054f,.049f,.058f},1.62f,.010f},
  Way::Paw,.85f,.16f,.330f,1.02f,.10f};
 if(cub){
  // Short in the back, round in the belly, thick in the leg.
  const Station small[]={{-.515f,.712f,.040f,.042f,.052f},{-.492f,.712f,.084f,.082f,.112f},{-.435f,.708f,.128f,.120f,.170f},{-.315f,.698f,.156f,.146f,.215f},{-.100f,.688f,.162f,.160f,.228f},
   {.120f,.684f,.160f,.172f,.222f},{.270f,.692f,.154f,.172f,.212f},{.370f,.735f,.134f,.146f,.176f},{.450f,.790f,.118f,.122f,.138f},{.515f,.840f,.104f,.104f,.112f}};
  for(int i=0;i<10;i++)body[i]=small[i];
  plan.hind.x=-.315f;plan.fore.x=.215f;plan.headLength=.34f;
  for(int i=1;i<5;i++){plan.hind.r[i]*=1.06f;plan.fore.r[i]*=1.06f;}
 }
 Beast b=begin(108,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 b.legSides=b.close?8:b.near?6:5;
 const V orange=cub?rgb(0xdf9a4c):rgb(0xd98232),back=cub?rgb(0xc47a35):rgb(0xbf6420),cream=rgb(0xfaf1e2),ink=cub?rgb(0x2a1d17):rgb(0x1b1310),pink=rgb(0xc9796c);
 auto coat=[&](const Spot &s){
  const float n=blot(s.x,s.y,s.z,.14f)-.5f;
  V c=mix(orange,back,.75f*edge(.10f,1.f,s.top+.3f*n));
  // White belly, and up the chest to the throat.
  const float neck=edge(.68f,.85f,s.u);
  return mix(c,cream,edge(mix(-.50f,-.15f,neck),mix(-.80f,-.62f,neck),s.top+.12f*n));
 };
 // The stripes carry the detail, so the skin below them can be a plainer one.
 const bool close=b.close;b.close=false;
 hide(b,a.x,a.y,a.heading,a.id,coat);
 b.close=close;
 bengaltigerTrunk=sleeve;
 bengaltigerStripes(b,sleeve,id,ink,cub);
 int leg=0,corner=0;float gain=1;
 legs(b,[&](const Spot &s){return coat(s)*gain;},[&](const Spot &s,int i,int j){
  // The first corner of a new leg: its whole upper half is ready now.
  const int now=(i+1)*2+j+2,round=sleeve.sides+1;
  if(now!=leg){
   leg=now;corner=0;
   // The top of the limb dives under the flank, so it comes out in a clean line.
   for(int r=0;r<sleeve.n;r++){
    const float in=sq(mx(0,1-sleeve.at[r][0].u/.23f));
    for(int e=0;e<round;e++)sleeve.p[r][e]=sleeve.p[r][e]-axisY*(j*.045f*in);
   }
   bengaltigerThigh=sleeve;
  }
  // Corners come row by row, with the closed end after the first row.
  gain=1;
  if(s.u<.40f&&corner!=round&&corner<=bengaltigerThigh.n*round){
   const int e=corner<round?corner:corner-1;
   gain=mix(bengaltigerGain(b,s,e/round,e%round),1,edge(.16f,.38f,s.u));
  }
  corner++;
  V c=mix(orange,back,.20f*edge(.3f,1.f,s.side*j)*edge(.4f,.1f,s.u));
  // Pale inside, but not where a folded haunch shows its front.
  c=mix(c,cream,.80f*edge(.0f,-.75f,s.side*j-.20f*s.top)*edge(.15f,.38f,s.u));
  return mix(c,cream,.55f*edge(.70f,.96f,s.u))*gain;
 },[&](int i,int j,const Leg &l){
  if(foldBody<=0||b.near)bengaltigerLeg(b,i,j,id,ink);
  lionPaw(b,l,mix(orange,cream,.72f),mix(ink,orange,.35f),cub?1.06f:1.f);
 });
 b.close=false;
 tabbycatTail(b,cub?.62f:.92f,cub?.042f:.045f,cub?.030f:.029f,0,[&](const Spot &s){return mix(mix(mix(orange,back,.5f*edge(-.2f,.8f,s.top)),cream,.85f*edge(.15f,-.55f,s.top)),ink,edge(.90f,.95f,s.u));});
 {
  b.close=close;
  const Sleeve &t=sleeve;const int rings=b.far?5:9;
  // Rings in twos, then a black tip.
  for(int i=0;i<rings;i++){
   const float v=float(i)/(rings-1),u=mix(.16f,.86f,v);
   const float w=mix(.012f,.021f,v);
   bengaltigerStripe(b,t,u,u,-PI*.5f,PI*1.5f,w,ink,0,3,.3f);
   if(b.close&&i<6)bengaltigerStripe(b,t,u+.040f,u+.040f,PI*.5f-1.5f,PI*.5f+1.5f,w*.45f,ink,0,0,.6f);
  }
  bengaltigerStripe(b,t,.975f,.975f,-PI*.5f,PI*1.5f,.035f,ink,0,3,0);
 }
 {
  Head head(b);const float large=cub?1.32f:male?1.17f:1.09f,whole=b.k;
  axisX=axisX*large;axisY=axisY*large;axisZ=axisZ*large;b.k*=large;
  // Broad and domed, wide at the cheeks, a deep square muzzle.
  Station skull[]={{-.100f,.000f,.082f,.080f,.088f},{-.040f,.012f,.136f,.108f,.120f},{.040f,.012f,.154f,.106f,.132f},{.105f,.002f,.134f,.088f,.124f},
   {.148f,-.012f,.106f,.070f,.114f},{.190f,-.020f,.098f,.061f,.112f},{.226f,-.026f,.088f,.053f,.108f},{.250f,-.033f,.060f,.036f,.084f}};
  for(int i=4;i<8;i++)skull[i].x-=(cub?.014f:.0f)*(i-3);
  const float tip=skull[7].x,ex=.120f,ey=cub?.080f:.077f,ez=.034f;
  shell(b,skull,8,[&](const Spot &s){
   const float y=ab(s.y);
   V c=mix(orange,back,.45f*edge(.45f,.95f,s.top)*edge(.14f,.02f,s.x));
   // White above the eyes, on the cheeks, the lips and the chin.
   c=mix(c,cream,.95f*edge(.055f,.020f,ab(s.x-.098f))*edge(.028f,.048f,y)*edge(.018f,.040f,s.z)*edge(.105f,.080f,s.z));
   c=mix(c,cream,.95f*edge(.004f,-.034f,s.z-.10f*edge(.10f,.0f,s.x)*edge(.09f,.13f,y)));
   c=mix(c,cream,.95f*edge(tip-.105f,tip-.060f,s.x)*edge(.45f,.05f,s.top));
   return c;
  },14,18);
  const Sleeve &t=sleeve;
  // u counts from the back of the skull to the nose. Angles from the top.
  auto mark=[&](float u0,float u1,float g0,float g1,float w,float bow=0,int blunt=0){
   for(int j=-1;j<=1;j+=2)bengaltigerStripe(b,t,u0,u1,PI*.5f-j*g0,PI*.5f-j*g1,w,ink,bow,blunt,.2f);
  };
  // Bars over the crown and brow, joined in the middle or broken off it.
  mark(.17f,.20f,0,.75f,.013f,.006f,1);
  mark(.27f,.26f,.12f,1.00f,.013f,.012f);
  mark(.36f,.345f,0,.66f,.013f,.012f,1);
  if(b.near){
   mark(.435f,.42f,.09f,.80f,.011f,.016f);
   mark(.500f,.480f,.0f,.40f,.010f,.010f,1);
   mark(.560f,.525f,.08f,.56f,.0085f,.010f);
   if(b.close)mark(.615f,.600f,.12f,.42f,.0065f,.006f);
   if(b.close)mark(.315f,.31f,.75f,1.15f,.009f,.004f);
  }
  // Curved bars from behind the eye down over the cheek.
  mark(.465f,.42f,1.50f,2.42f,.011f,-.022f);
  mark(.375f,.32f,1.38f,2.55f,.015f,-.022f);
  if(b.near)mark(.28f,.22f,1.25f,2.3f,.014f,-.014f);
  if(b.near)for(int j=-1;j<=1;j+=2)oval(pos(tip-.036f,j*.037f,-.062f),{.044f,.049f,.040f},cream,7);
  eye(b,ex,ey,ez,cub?.034f:.032f,cub?rgb(0x8fb0b8):rgb(0xe3ab35),mix(orange,ink,.20f),1,.80f,cub?.58f:.42f);
  // Black rims: the inner corner runs down towards the nose, the outer one up.
  line(b,{ex+.024f,ey-.017f,ez-.014f},{ex+.044f,ey-.022f,ez-.034f},.0055f,ink);
  line(b,{ex-.006f,ey+.027f,ez+.002f},{ex-.022f,ey+.036f,ez+.004f},.0050f,ink);
  oval(pos(tip-.002f,0,-.021f),{.024f,.039f,.021f},pink,b.close?8:5);
  if(b.near)for(int j=-1;j<=1;j+=2)rod(pos(tip+.006f,j*.020f,-.029f),pos(tip+.017f,j*.017f,-.028f),b.k*.008f,b.k*.006f,ink,4);
  const V lips[]={{tip+.011f,.0015f,-.038f},{tip+.013f,.002f,-.079f},{tip+.001f,.042f,-.094f},{tip-.032f,.071f,-.090f},{tip-.078f,.086f,-.074f}};
  for(int i=0;i<4;i++)line(b,lips[i],lips[i+1],.0042f,ink);
  whiskers(b,tip-.022f,.070f,-.058f,.15f,rgb(0xfffaf0),4);
  // Black backs with the white spot that tigers show behind.
  const V foot={-.018f,.090f,.070f},top={-.030f,.140f,cub?.146f:.150f};const float wide=cub?.055f:.048f;
  lionEar(b,foot,top,wide,ink,rgb(0xf3d3ac));
  if(b.near)for(int j=-1;j<=1;j+=2){
   const float tw=b.idle.twitch(j),run=.03f*b.move.gallop;
   const V p=pos(foot.x,j*foot.y,foot.z),q=pos(top.x-run-.12f*tw*wide,j*(top.y+.3f*tw*wide),top.z-.1f*tw*wide);
   const V f=norm(q-p);V face=norm(axisX*.84f+axisY*(j*.52f));face=norm(face-f*dot(face,f));const V side=cross(face,f);
   const V m=mix(p,q,.56f)-face*(b.k*wide*.66f);Corner heart=bead(m-face*(b.k*.004f),sheen(face*-1.f,cream)),last={};
   for(int i=0;i<=8;i++){
    const float g=TAU*(i%8)/8;
    const Corner c=bead(m+side*(b.k*wide*.40f*cos1(g))+f*(b.k*wide*.34f*sin1(g))+face*(b.k*wide*.10f*sq(cos1(g))),sheen(face*-1.f,cream));
    if(i)soft(heart,last,c);last=c;
   }
  }
  if(!b.far&&!crowdLOD){
   // The ruff: fur that stands off the cheek and points back and down.
   const int n=b.close?10:5,layers=1;const float len=male?.115f:cub?.065f:.085f;
   for(int j=-1;j<=1;j+=2)for(int e=0;e<layers;e++)for(int i=0;i<n;i++){
    const float r=rand1(hash(e*61+i*17+j*3+9)),g=mix(1.86f,2.80f,(i+.5f*e)/(n-.5f)),sn=sin1(g),cs=cos1(g);
    const V o=axisY*(j*sn)+axisZ*cs;
    const V p=pos(.012f-.040f*e,j*.147f*sn,.120f*cs+.010f);
    const V dir=o*.62f-axisX,fall=axisX*-.8f+o*.30f-axisZ*.75f;
    const bool black=e==0&&(i==2||i==5);
    const V c=black?ink:mix(orange,cream,edge(1.50f,1.85f,g));
    lionTuft(p,dir,fall,axisX*.35f+o,len*(.8f+.4f*r),b.close?.027f:.050f,black?cream*.9f:c*.96f,c,b.k,b.z+.012f*b.k,3,.3f*(r-.5f));
   }
  }
  b.k=whole;
 }
 sexed(b,-.585f,.600f,.55f,mix(orange,cream,.6f));
}
}
