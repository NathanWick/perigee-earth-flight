#pragma once
#include "lion.h"
#include "tabby-cat.h"
// Cheetah. Long thin legs, deep chest, waist drawn up like a greyhound's, a
// small round head with tear lines, solid spots and a ringed tail.
namespace beasts {
// The last skin that was drawn, kept while its spots are laid on it. Reading
// the drawn corners holds every spot to the skin, however far the back bends.
struct CheetahSkin {V p[32][sidesMost];Spot at[32][sidesMost];int n=0,sides=0;};
CheetahSkin cheetahHide,cheetahLimb;
void cheetahKeep(CheetahSkin &c){
 c.n=int(mn(32,sleeve.n));c.sides=sleeve.sides;
 for(int r=0;r<c.n;r++)for(int i=0;i<=c.sides;i++){c.p[r][i]=sleeve.p[r][i];c.at[r][i]=sleeve.at[r][i];}
}
// Where a place on that skin is: r counts rings along it, e sides around it.
struct CheetahPlace {V p,out;Spot at;float along,round;};
CheetahPlace cheetahPlace(const CheetahSkin &c,float r,float e,float off){
 r=mx(0,mn(c.n-1.001f,r));e-=c.sides*fl(e/c.sides);
 const int a=int(r),i=int(mn(c.sides-1,e));const float u=r-a,v=e-i;
 const V p=mix(c.p[a][i],c.p[a][i+1],v),q=mix(c.p[a+1][i],c.p[a+1][i+1],v),d=q-p,g=mix(c.p[a][i+1]-c.p[a][i],c.p[a+1][i+1]-c.p[a+1][i],u);
 const V out=norm(cross(d,g)*-1.f);
 const Spot &s=c.at[a][i],&t=c.at[a+1][i],&f=c.at[a][i+1];
 Spot w=s;w.u=mix(s.u,t.u,u);w.x=mix(s.x,t.x,u);w.side=mix(s.side,f.side,v);w.top=mix(s.top,f.top,v);
 return {mix(p,q,u)+out*off,out,w,root(dot(d,d)),root(dot(g,g))};
}
// One spot, bent over the skin. Its outline is a little uneven.
void cheetahDot(const CheetahSkin &c,float r,float e,float size,float off,V col,int n,U seed){
 const float k=root(dot(axisZ,axisZ));
 const CheetahPlace m=cheetahPlace(c,r,e,0);
 const float du=size*k/mx(1e-5f,m.along),dv=size*k/mx(1e-5f,m.round),turn=TAU*rand1(seed);
 Corner q[6];
 for(int i=0;i<n;i++){
  const float a=turn+TAU*i/n,w=.88f+.28f*rand1(seed+i*7+1);
  const CheetahPlace s=cheetahPlace(c,r+du*w*1.10f*cos1(a),e+dv*w*sin1(a),off*k);
  q[i]=bead(s.p,sheen(s.out,col));
 }
 for(int i=1;i<n-1;i++)soft(q[0],q[i],q[i+1]);
}
// A dark line on the skin of the head, on both sides of it. x is the place
// along the skull, a the angle from its left side, up is more.
struct CheetahMark {float x,a,w;};
void cheetahLine(const CheetahSkin &c,const CheetahMark *m,int n,V col){
 const float k=root(dot(axisZ,axisZ));
 for(int j=0;j<2;j++){
  V p[10],o[10];
  for(int i=0;i<n;i++){
   int r=0;while(r<c.n-2&&c.at[r+1][0].x<m[i].x)r++;
   const float u=sat((m[i].x-c.at[r][0].x)/mx(1e-5f,c.at[r+1][0].x-c.at[r][0].x)),e=(j?.5f-m[i].a/360:m[i].a/360)*c.sides;
   const CheetahPlace s=cheetahPlace(c,r+u,e,.0022f*k);p[i]=s.p;o[i]=s.out;
  }
  Corner last[2]={};
  for(int i=0;i<n;i++){
   const V d=norm(p[int(mn(n-1,i+1))]-p[int(mx(0,i-1))]),s=norm(cross(o[i],d))*(k*m[i].w);
   const Corner now[2]={bead(p[i]+s,sheen(o[i],col)),bead(p[i]-s,sheen(o[i],col))};
   if(i){soft(last[0],last[1],now[0]);soft(last[1],now[1],now[0]);}
   last[0]=now[0];last[1]=now[1];
  }
 }
}
// A long tail that hangs in a slow curve, and in a gallop swings out as a
// counterweight. The end has dark rings and a white tip.
void cheetahTail(const Beast &b,float len,float r0,float r1,V fur,V under,V dark,V white){
 const Station &s=b.plan.body[0];const Move &m=b.move;const float k=b.k;
 constexpr int N=12;V c[N];float at[N],X[N],Y[N],Z[N];
 const float time=T*1.1f+TAU*b.idle.seed,run=m.gallop;
 c[0]=trunk(b,s.x+.9f*s.up,s.z+.25f*s.up);
 for(int i=1;i<N;i++){
  const float v=(i-.5f)/(N-1);
  const float low=-1.12f+.25f*sm(0,.3f,v)+1.25f*sm(.45f,1,v)+.05f*sin1(time*.7f-2*v)+.06f*m.wave(2,-.4f*v)+.35f*m.trot;
  const float fly=.05f-.35f*sm(.1f,.6f,v)+.60f*sm(.5f,1,v)+.26f*m.wave(1,-.45f*v);
  float a=mix(low,fly,run),w=.16f*sin1(time-2.2f*v)*(.25f+v)*(1-run)+.16f*m.wave(1,-.35f*v)*(1-run)+.55f*run*m.wave(1,.15f-.40f*v)*(.4f+v);
  if(b.rest>0){a=mix(a,-1.05f*sm(.4f,0,v),b.rest);w=mix(w,(b.idle.seed>.5f?1:-1)*1.7f*sm(.15f,1,v),b.rest);}
  if(foldBody>0){a=mix(a,-.2f,foldBody);w=mix(w,.4f*v,foldBody);}
  c[i]=c[i-1]+(axisX*(-cos1(a)*cos1(w))+axisY*(sin1(w)*cos1(a))+axisZ*sin1(a))*(len/(N-1));
  if(!foldBody){const float low=dot(c[i]-origin,axisZ)/dot(axisZ,axisZ)-r1*1.05f;if(low<0)c[i]=c[i]-axisZ*low;}
 }
 for(int i=0;i<N;i++){at[i]=float(i)/(N-1);X[i]=c[i].x;Y[i]=c[i].y;Z[i]=c[i].z;}
 // Two rings of corners at each border keep the colours apart.
 static constexpr float cut[]={.575f,.625f,.685f,.745f,.80f,.875f,.925f};
 V p[24];float r[24],U0[24];int n=0;
 auto put=[&](float u){
  U0[n]=u;p[n]={curve(X,at,N,u),curve(Y,at,N,u),curve(Z,at,N,u)};
  r[n++]=mix(r0,r1,sm(0,.35f,u))*(1+.12f*sm(.55f,.85f,u))*root(mx(.05f,1-sq(sq(mx(0,u-.80f)/.2f))));
 };
 const int plain=b.close?7:b.near?5:3;
 for(int i=0;i<plain;i++)put(.55f*i/plain);
 for(float v:cut){if(b.near)put(v-.006f);put(v+(b.near?.006f:0));}
 put(.965f);put(1);
 hose(p,r,n,[&](const Spot &q){
  int band=0;for(float v:cut)if(q.u>v)band++;
  if(band==7)return white;
  if(band&1)return dark;
  return mix(under,fur,edge(-.7f,.0f,q.top));
 },b.close?8:b.near?6:4);
 if(!b.near)return;
 cheetahKeep(cheetahLimb);
 // Spots on its upper side, down to the first ring.
 for(int i=0;i<plain*2-1;i++)for(int j=0;j<2;j++){
  const U h=hash(i*13+j*5+71);
  cheetahDot(cheetahLimb,.75f+i*.5f+.2f*rand1(h),cheetahLimb.sides*(.25f+(j?.13f:-.13f)+.05f*(rand1(h+1)-.5f)),.0085f,.003f,dark,b.close?5:4,h);
 }
}
void draw110(const Call &a){
 const bool cub=a.self.young(),male=a.self.male()&&!cub;
 const float broad=male?1.05f:cub?1.f:.97f;
 Station body[]={
  {-.505f,.842f,.048f,.043f,.055f},{-.462f,.830f,.087f,.076f,.093f},{-.365f,.808f,.115f,.104f,.150f},{-.205f,.812f,.097f,.098f,.122f},{-.050f,.792f,.099f,.116f,.142f},
  {.115f,.760f,.119f,.156f,.204f},{.250f,.752f,.119f,.180f,.214f},{.355f,.786f,.101f,.150f,.184f},
  {.445f,.858f,.081f,.106f,.128f},{.522f,.932f,.071f,.081f,.094f},{.580f,.984f,.067f,.066f,.074f}};
 Plan plan={body,8,11,
  {-.338f,.058f,.800f,.318f,.330f,.222f,.40f,{.083f,.051f,.029f,.025f,.029f},1.62f,.004f},
  {.235f,.062f,.735f,.285f,.315f,.180f,.0f,{.062f,.042f,.031f,.0255f,.030f},1.75f,.004f},
  Way::Paw,1.f,.10f,.225f,1.02f,.08f};
 if(cub){
  // Short and round in the body with thick legs.
  static constexpr Station small[]={{-.410f,.815f,.036f,.040f,.055f},{-.375f,.808f,.082f,.074f,.112f},{-.295f,.792f,.118f,.108f,.172f},{-.165f,.785f,.116f,.112f,.168f},{-.040f,.772f,.120f,.125f,.182f},
   {.095f,.750f,.126f,.155f,.202f},{.205f,.752f,.122f,.165f,.200f},{.290f,.786f,.106f,.140f,.172f},{.360f,.846f,.090f,.106f,.128f},{.415f,.905f,.083f,.084f,.098f},{.455f,.950f,.079f,.070f,.080f}};
  for(int i=0;i<11;i++)body[i]=small[i];
  plan.hind.x=-.270f;plan.fore.x=.190f;plan.headLength=.27f;
  for(int i=1;i<5;i++){plan.hind.r[i]*=1.16f;plan.fore.r[i]*=1.16f;}
 }else for(int i=2;i<11;i++){body[i].w*=i>4?broad:1;if(male&&i>7)body[i].up*=1.07f;}
 Beast b=begin(110,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 // The back folds and opens further than in any other cat, and the feet
 // reach further with it. Contact lasts as much longer, so none slides.
 b.arch*=1.30f;
 {const float more=1+.14f*b.move.gallop;b.move.sweep*=more;b.move.duty*=more;}
 if(b.close)b.legSides=8;
 const V gold=cub?rgb(0xc79a5e):rgb(0xdca35a),back=cub?rgb(0x9d8763):rgb(0xc98a41),cream=cub?rgb(0xd9c6a4):rgb(0xfaead0),dark=rgb(0x2b1c14),ink=rgb(0x1d1411);
 const V mantle=rgb(0xc9c2b4),smoke=rgb(0x857a6c);
 auto coat=[&](const Spot &s){
  const float n=blot(s.x,s.y,s.z,.13f)-.5f,neck=edge(.68f,.80f,s.u);
  V c=mix(gold,back,.65f*edge(.35f,1.f,s.top+.3f*n));
  c=mix(c,cream,.35f*edge(.2f,-.5f,s.top));
  // The pale belly ends before the thighs, whose skin goes on from the flank.
  const float haunch=edge(-.20f,-.29f,s.x)+.7f*edge(.10f,.17f,s.x)*edge(.34f,.27f,s.x);
  c=mix(c,cream,mix(1,.85f,neck)*edge(mix(-.50f,-.50f,neck)-.34f*haunch,mix(-.86f,-.88f,neck)-.12f*haunch,s.top+.12f*n));
  if(cub)c=mix(c,mix(smoke,mantle,.4f),.85f*edge(.25f,.70f,s.top+.2f*n));
  return c*(.96f+.08f*blot(s.x,s.y,s.z,.07f));
 };
 hide(b,a.x,a.y,a.heading,a.id,coat);
 cheetahKeep(cheetahHide);
 const int dots=b.close?5:4;const float off=b.close?.0042f:b.near?.006f:.010f;
 {
  // Staggered rows, evenly spaced on the resting skin.
  const CheetahSkin &c=cheetahHide;float full=0;
  for(int i=1;i<plan.all;i++)full+=root(sq(body[i].x-body[i-1].x)+sq(body[i].z-body[i-1].z));
  const float space=b.close?.0520f:b.near?.064f:.070f;const int rows=int(full/space);
  for(int i=1;i<rows;i++){
   const float r0=(c.n-1)*(i+.1f)/rows;const int near0=int(r0);float girth=0;
   for(int e=0;e<c.sides;e++)girth+=root(sq(c.at[near0][e+1].y-c.at[near0][e].y)+sq(c.at[near0][e+1].z-c.at[near0][e].z));
   const int m=int(mx(5,girth/space+.5f));
   for(int j=0;j<m;j++){
    const U h=hash(i*131+j*17+3);
    const float r=r0+(c.n-1)*.40f*(rand1(h)-.5f)/rows,e=c.sides*(j+.5f*(i&1)+.42f*(rand1(h+1)-.5f))/m;
    const Spot s=cheetahPlace(c,r,e,0).at;const float neck=sm(.68f,.85f,s.u);
    if(s.top<mix(-.72f,-.45f,neck)||(cub&&s.top>.25f))continue;
    // The skin is short over the withers, where the neck rises.
    if(!cub&&s.top>.22f&&s.x>.24f&&s.x<.46f&&i%3)continue;
    const float size=(.0135f+.0045f*rand1(h+2))*mix(1,.68f,neck)*(b.close?1:b.near?1.15f:1.28f);
    cheetahDot(c,r,e,size,off,cub?mix(dark,back,.25f):dark,dots,h);
   }
  }
 }
 int held=0;
 // Spots of one part of a leg, from t0 to t1: 0 the hip, 1 the knee, 2 the hock.
 auto legDots=[&](const CheetahSkin &c,int i,int j,float t0,float t1){
  const float from=c.at[0][0].u*3,to=c.at[c.n-1][0].u*3;
  for(int g=0;g<18;g++){
   const float t=.46f+g*.145f;if(t<t0||t>=t1||(b.far&&(t>1.6f||g%2)))continue;
   const int m=(t<.75f?9:t<1.15f?8:t<1.7f?5:4)-(b.close?0:b.near?1:3);
   for(int e=0;e<m;e++){
    const U h=hash(g*41+e*11+i*5+j*3+900);
    const float at=c.sides*(e+.5f*(g&1)+.4f*(rand1(h)-.5f))/m,r=(t+.05f*(rand1(h+1)-.5f)-from)/(to-from)*(c.n-1);
    if(cheetahPlace(c,r,at,0).at.side*j<(b.far?.1f:-.30f))continue;
    const float size=mix(.0155f,.0070f,sm(.4f,2.5f,t))*(.85f+.3f*rand1(h+2));
    cheetahDot(c,r,at,size,off*1.35f,cub?mix(dark,back,.3f):dark,dots,h);
   }
  }
 };
 legs(b,[&](const Spot &s){return coat(s)*1.03f;},[&](const Spot &s,int i,int j){
  const int key=(i+1)*2+j+2;
  if(key!=held&&sleeve.at[0][0].u<.001f){held=key;cheetahKeep(cheetahLimb);}
  V c=mix(mix(gold,back,.12f),cream,.40f*edge(-.1f,-.95f,s.top)*edge(.15f,.5f,s.u));
  if(b.far)c=mix(c,dark,.08f*edge(.8f,.5f,s.u));
  c=mix(c,cream,.80f*edge(.1f,-.8f,s.side*j)*edge(.10f,.35f,s.u));
  return mix(c,cream,.30f*edge(.72f,.95f,s.u));
 },[&](int i,int j,const Leg &l){
  legDots(cheetahLimb,i,j,0,1.95f);
  {cheetahKeep(cheetahLimb);legDots(cheetahLimb,i,j,1.95f,2.65f);}
  lionPaw(b,l,mix(gold,cream,.40f),dark,cub?1.02f:.98f);
 });
 cheetahTail(b,cub?.50f:.74f,cub?.036f:.034f,cub?.030f:.024f,gold,cream,dark,rgb(0xfff8ea));
 const float ground=b.z+.012f*b.k;
 if(cub){
  // The long pale mantle of a cub, from the nape to the rump.
  const CheetahSkin &c=cheetahHide;const int rows=b.close?14:b.near?9:6,wide=b.close?9:b.near?6:4;
  for(int i=0;i<rows;i++)for(int j=0;j<wide;j++){
   const U h=hash(i*53+j*7+401);const float r1=rand1(h),r2=rand1(h+1),r3=rand1(h+2);
   const float u=mix(.10f,.985f,sat((i+.9f*(r1-.5f))/(rows-1.f))),v=(j+.5f*(i&1)-.25f+.9f*(r2-.5f))/(wide-1.f)-.5f;
   const float e=c.sides*(.25f+.36f*v);
   const CheetahPlace p=cheetahPlace(c,u*(c.n-1),e,0),q=cheetahPlace(c,u*(c.n-1)-1,e,0);
   const V along=norm(q.p-p.p),side=norm(cross(p.out,along));
   const float puff=.05f*sin1(T*1.1f+TAU*r1)+.14f*b.move.wave(2,.3f*u),part=1.1f*(r3-.5f);
   const V tip=mix(mantle,smoke,sat(.45f*r1+1.6f*sq(v)-.15f));
   lionTuft(p.p-p.out*(.006f*b.k),along+p.out*(.75f+.4f*r2+puff)+side*part,along+p.out*(.10f+.3f*r3)+side*(part*.5f)-axisZ*(ab(v)*.9f/b.k),p.out,(.070f+.065f*r2)*mix(.9f,1.1f,u)*(1-.5f*ab(v)),b.close?.030f:.046f,tip*.84f,tip,b.k,ground,2,.9f*(r1-.5f));
  }
 }
 {
  Head head(b);const float large=cub?1.30f:male?1.18f:1.14f,whole=b.k;
  axisX=axisX*large;axisY=axisY*large;axisZ=axisZ*large;b.k*=large;
  // Domed brow, short muzzle, small jaw.
  Station skull[]={{-.082f,.002f,.046f,.046f,.052f},{-.046f,.011f,.077f,.071f,.074f},{.004f,.016f,.090f,.084f,.084f},{.054f,.013f,.090f,.079f,.084f},{.094f,.002f,.077f,.064f,.077f},
   {.126f,-.013f,.060f,.046f,.064f},{.156f,-.021f,.051f,.037f,.055f},{.180f,-.026f,.043f,.031f,.046f},{.197f,-.029f,.027f,.019f,.030f}};
  if(cub)for(int i=5;i<9;i++)skull[i].x-=.009f*(i-4);
  const float n0=skull[8].x;
  shell(b,skull,9,[&](const Spot &s){
   V c=mix(gold,back,.55f*edge(.55f,.95f,s.top)*edge(.13f,.04f,s.x));
   if(cub)c=mix(c,mantle,.75f*edge(.5f,.9f,s.top)*edge(.07f,.0f,s.x));
   // Pale round the eyes, on the lips, cheeks and throat.
   c=mix(c,cream,.70f*edge(.050f,.026f,root(sq(s.x-.098f)+sq(ab(s.y)-.052f)+sq(s.z-.018f))));
   c=mix(c,cream,edge(n0-.075f,n0-.035f,s.x)*edge(.45f,.05f,s.top));
   return mix(c,cream,.95f*edge(-.12f,-.55f,s.top));
  },14,16);
  cheetahKeep(cheetahHide);
  const float shift=n0-.197f;
  if(b.near){
   for(int j=-1;j<=1;j+=2)oval(pos(n0-.019f,j*.021f,-.044f),{.027f,.026f,.021f},cream,b.close?6:5);
   // Tear lines, from the inner corner of the eye to the corner of the mouth.
   const CheetahMark tear[]={{.122f+shift*.3f,50,.0034f},{.132f+shift*.5f,40,.0050f},{.141f+shift*.7f,24,.0052f},{.146f+shift,6,.0054f},{.143f+shift,-12,.0054f},{.132f+shift,-28,.0042f}};
   cheetahLine(cheetahHide,tear,6,ink);
   const CheetahMark lip[]={{.178f+shift,-52,.0024f},{.160f+shift,-42,.0028f},{.143f+shift,-35,.0028f},{.126f+shift,-30,.0016f}};
   cheetahLine(cheetahHide,lip,4,ink);
   line(b,{n0+.004f,.0005f,-.036f},{n0+.006f,.001f,-.052f},.0018f,ink);
   line(b,{n0+.006f,.001f,-.052f},{n0-.004f,.022f,-.064f},.0020f,ink);
   line(b,{n0-.004f,.022f,-.064f},{n0-.022f,.040f,-.060f},.0018f,ink);
  }
  if(b.close){
   // Small spots on the brow and cheeks.
   const CheetahSkin &c=cheetahHide;
   for(int i=0;i<6;i++)for(int j=0;j<9;j++){
    const U h=hash(i*19+j*3+611);const float e=c.sides*(.25f+(j-4+.5f*(i&1))*.068f+.02f*(rand1(h)-.5f)),r=(c.n-1)*(.18f+.072f*i+.02f*(rand1(h+1)-.5f));
    const Spot s=cheetahPlace(c,r,e,0).at;
    if(s.top<-.25f||(s.x>.055f&&s.top<.72f)||(cub&&s.x<.03f&&s.top>.4f))continue;
    cheetahDot(c,r,e,.0045f+.0018f*rand1(h+2),.0022f,dark,4,h);
   }
  }
  tabbycatEyes(b,{.113f,.0555f,.021f},{.84f,.44f,.32f},cub?.0265f:.0240f,cub?rgb(0x9a7a3c):rgb(0xd48a26),mix(ink,back,.40f),.56f);
  oval(pos(n0+.001f,0,-.021f),{.0115f,.0175f,.0125f},ink,b.close?7:5);
  if(b.close)oval(pos(n0+.006f,0,-.0155f),{.0040f,.0075f,.0028f},mix(ink,rgb(0xffffff),.35f),5);
  whiskers(b,n0-.012f,.040f,-.042f,.095f,rgb(0xfffaf0));
  lionEar(b,{-.014f,.063f,.056f},{-.024f,.098f,.112f},.037f,mix(ink,back,.18f),cream);
  b.k=whole;
 }
 sexed(b,-.415f,.715f,.50f,mix(gold,cream,.4f));
}
}
