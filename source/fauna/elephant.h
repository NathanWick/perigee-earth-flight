#pragma once
// African elephant. Column legs under a deep trunk, a back that dips behind
// the shoulders, a domed head, wide ears and a trunk that does the reaching.
#include "bison.h"
namespace beasts {
// Fine creases and dust in the skin, about 1 for plain skin.
float elephantSkin(const Spot &s){
 return .85f+.17f*blot(s.x,s.y,s.z,.10f)+.13f*blot(s.x*1.6f,s.y,s.z*.8f,.045f,3);
}
// Short dark creases on the skin that was drawn last, between ring `from` and
// `to`. round is how many of them run around the body, the rest run along it.
template<class Paint> void elephantCreases(const Beast &b,int from,int to,int count,float wide,float round,Paint paint,U seed){
 const int S=sleeve.sides,span=to-from;if(!b.close||span<4)return;
 for(int n=0;n<count;n++){
  const U o=seed*977+n*31;
  const bool across=rand1(o)<round;const int len=3;
  int r=from+int(rand1(o+1)*(across?span:span-len)),i=int(rand1(o+2)*S);
  V prev[2]={},old={};
  for(int e=0;e<=len;e++){
   const V p=mix(sleeve.p[r][i],sleeve.p[int(mn(to,r+1))][i],across?.5f*rand1(o+3+e):0);
   V c=(sleeve.p[r][0]+sleeve.p[r][S/2])*.5f;const V out=norm(p-c);
   const V next=across?sleeve.p[r][(i+1)%S]:sleeve.p[int(mn(to,r+1))][i],back=across?sleeve.p[r][(i+S-1)%S]:sleeve.p[int(mx(from,r-1))][i];
   const V d=norm(next-back),side=norm(cross(out,d)),at=p+out*(b.k*.0025f);
   const float w=e==0||e==len?0:b.k*wide;const V ends[2]={at-side*w,at+side*w};
   if(e){
    const V col=paint(sleeve.at[r][i])*.88f;
    const Corner A=bead(prev[0],sheen(old,col)),B=bead(prev[1],sheen(old,col)),C=bead(ends[0],sheen(out,col)),D=bead(ends[1],sheen(out,col));
    if(e>1)soft(A,C,B);
    if(e<len)soft(B,C,D);
   }
   prev[0]=ends[0];prev[1]=ends[1];old=out;
   if(across)i=(i+1)%S;else r++;
  }
 }
}
// A round foot on a cushion, with toenails along its front edge.
void elephantFoot(const Beast &b,const Leg &l,bool hind,V top,V skin,V nail){
 const float r=l.r[3]*1.10f,h=1.30f*r;
 if(b.far){
  open(b.legSides);
  ring(pos(0,0,h),axisY,axisX,.9f*r,.9f*r,.9f*r,{0,0,0,h,0,0});
  ring(pos(.05f*r,0,0),axisY,axisX,1.08f*r,1.13f*r,1.f*r,{1,0,0,0,0,0});
  stitch([&](const Spot &){return skin;},false,false);return;
 }
 // As many sides as the leg, so the two skins meet in a clean line. The first
 // ring only shapes the light.
 open(b.legSides);
 ring(pos(0,0,1.6f*h),axisY,axisX,.93f*r,.95f*r,.93f*r,{0,0,0,1.6f*h,0,0});
 ring(pos(0,0,h),axisY,axisX,.90f*r,.93f*r,.90f*r,{.1f,0,0,h,0,0});
 ring(pos(.02f*r,0,.55f*h),axisY,axisX,1.04f*r,1.10f*r,1.03f*r,{.4f,0,0,.55f*h,0,0});
 ring(pos(.06f*r,0,.17f*h),axisY,axisX,1.14f*r,1.21f*r,1.06f*r,{.8f,0,0,.17f*h,0,0});
 ring(pos(.06f*r,0,0),axisY,axisX,1.08f*r,1.13f*r,.99f*r,{1,0,0,0,0,0});
 stitch([&](const Spot &s){return mix(top,skin,sm(.1f,.7f,s.u))*mix(1,.74f,sm(.6f,1.f,s.u));},false,true,true);
 if(!b.near)return;
 // Each nail is a low dome.
 const int n=hind?3:4,rim=6;
 for(int i=0;i<n;i++){
  const float a=(i-(n-1)*.5f)*.54f;
  const V out=norm(axisX*cos1(a)+axisY*sin1(a)),side=norm(axisY*cos1(a)-axisX*sin1(a)),up=norm(axisZ);
  const float q=b.k*r;const V c=pos(.06f*r,0,.27f*r)+out*(1.17f*q);
  const Corner mid=bead(c+out*(.11f*q),sheen(norm(out+up*.3f),nail));Corner last={};
  for(int e=0;e<=rim;e++){
   const float t=TAU*(e%rim)/rim,u=cos1(t),v=sin1(t);const V m=norm(out*.6f+side*u*.7f+up*(v*.7f+.2f));
   const Corner now=bead(c+side*(u*.23f*q)+up*(v*(v>0?.23f:.25f)*q)-out*((.035f*u*u-.01f)*q),sheen(m,nail*.86f));
   if(e)soft(mid,last,now);last=now;
  }
 }
}
// One ear: a wide thin sheet that hangs from a line behind the cheek. open is
// the angle it stands off from the neck, in radians.
void elephantEar(const Beast &b,int j,float size,float spread,V outer,V inner){
 // Rows run from the folded top edge to the lobe.
 static constexpr float at[]={0,.16f,.36f,.58f,.80f,1};
 static constexpr float outX[]={.15f,.39f,.535f,.515f,.40f,.21f},outZ[]={.365f,.375f,.21f,-.06f,-.30f,-.43f};
 static constexpr float inZ[]={.29f,.22f,.12f,.02f,-.09f,-.20f};
 constexpr int R=12,C=8;
 const int rows=b.close?9:b.near?6:4,cols=b.close?6:b.near?4:3;
 static V p[R+1][C+1],n[R+1][C+1];static Corner front[R+1][C+1],rear[R+1][C+1];
 const float time=T*1.3f+TAU*b.idle.seed;
 auto place=[&](float u,float v){
  const float s=curve(outX,at,6,v)*u*size,z=mix(curve(inZ,at,6,v),curve(outZ,at,6,v),mix(u,root(u),.4f))*mix(1,size,.7f);
  // It stands out at its root and lies back towards its edge. The lobe lags.
  const float a=spread+.10f*sin1(time-1.6f*v-1.2f*u)*u;
  const float bulge=.10f*curve(outX,at,6,v)*sin1(PI*mn(1,u*1.05f))*size,wave=.030f*sin1(9.5f*v+.6f+TAU*b.idle.seed)*u*u+.010f*sin1(17*v+5*u)*u;
  const float c=cos1(a),d=sin1(a),o=bulge+wave;
  return pos(-.015f-.04f*v-s*c+o*d,j*(.205f-.02f*v+s*d+o*c),z);
 };
 for(int i=0;i<=rows;i++)for(int e=0;e<=cols;e++)p[i][e]=place(float(e)/cols,float(i-1)/(rows-1)<0?0:float(i-1)/(rows-1));
 // The top edge rolls over to the front.
 for(int e=0;e<=cols;e++){
  const float u=float(e)/cols,s=sm(.25f,.70f,u)*(1-.35f*sm(.8f,1.f,u)),c=cos1(spread),d=sin1(spread);
  p[0][e]=p[1][e]-axisZ*(.075f*s*size)+(axisX*d+axisY*(j*c))*(.024f*s*size+.002f);
 }
 for(int i=0;i<=rows;i++)for(int e=0;e<=cols;e++){
  V du=p[i][e<cols?e+1:e]-p[i][e?e-1:e],dv=p[i<rows?i+1:i][e]-p[i>1?i-1:1][e];
  if(i<2)dv=p[2][e]-p[1][e];
  V m=norm(cross(dv,du)*float(-j));
  const float c=cos1(spread),d=sin1(spread);if(dot(m,axisX*d+axisY*(j*c))<0)m=m*-1.f;
  n[i][e]=m;
  const float u=float(e)/cols,v=float(i)/rows,q=blot(u*.6f,v*.8f,.3f*j,.09f);
  const V col=mix(inner,outer,sm(.45f,1.f,u)*.7f+(i<2?.3f:0))*(.88f+.22f*q)*(i==rows||e==cols?.90f:1);
  front[i][e]=bead(p[i][e]+m*(.006f*b.k*(1-u*.7f)),sheen(m,col),m);
  rear[i][e]=bead(p[i][e]-m*(.006f*b.k*(1-u*.7f)),sheen(m*-1.f,outer*(.84f+.20f*q)),m*-1.f);
 }
 for(int i=0;i<rows;i++)for(int e=0;e<cols;e++){
  // The same turn for the whole sheet: only the side of the body changes it.
  if(j>0){
   soft(front[i][e],front[i+1][e],front[i][e+1]);soft(front[i][e+1],front[i+1][e],front[i+1][e+1]);
   soft(rear[i][e],rear[i][e+1],rear[i+1][e]);soft(rear[i][e+1],rear[i+1][e+1],rear[i+1][e]);
  }else{
   soft(front[i][e],front[i][e+1],front[i+1][e]);soft(front[i][e+1],front[i+1][e+1],front[i+1][e]);
   soft(rear[i][e],rear[i+1][e],rear[i][e+1]);soft(rear[i][e+1],rear[i+1][e],rear[i+1][e+1]);
  }
 }
 if(!b.close)return;
 // Veins branch from the root and show as faint ridges.
 for(int i=0;i<4;i++){
  V last={};
  for(int e=2;e<cols;e++){
   const float u=float(e)/cols,v=mx(1.f,mn(rows-.01f,1+(rows-1)*(mix(.36f+.06f*i,.12f+.25f*i,sm(.1f,.9f,u))+.02f*sin1(3.f*e+i*2))));
   const int q=int(v);const V p0=mix(p[q][e],p[q+1][e],v-q)+n[q][e]*(b.k*(.0035f+.003f*(1-u)));
   if(e>2)rod(last,p0,b.k*.0070f*(1.12f-u),b.k*.0070f*(1.12f-u-1.f/cols+.05f),mix(outer,inner,.5f)*.90f,3);
   last=p0;
  }
 }
}
// One thin hair, seen from both sides.
void elephantHair(V p,V d,V col){
 V w=norm(cross(d,axisY+axisX*.3f))*(root(dot(axisZ,axisZ))*.0042f);const V n=norm(d+axisZ*.03f);
 const Corner a=bead(p-w,sheen(n,col)),b=bead(p+w,sheen(n,col)),c=bead(p+d,sheen(n,col*1.12f));
 soft(a,b,c);soft(b,a,c);
}
void draw13(const Call &a){
 const bool calf=a.self.young(),bull=a.self.male()&&!calf;
 Station body[]={
  // x, z, half width, up, down. The back dips between hips and shoulders.
  {-.80f,1.17f,.070f,.110f,.150f},{-.74f,1.15f,.210f,.250f,.260f},{-.58f,1.11f,.345f,.415f,.390f},{-.32f,1.07f,.420f,.480f,.430f},
  {0,1.06f,.445f,.470f,.435f},{.26f,1.08f,.415f,.490f,.420f},{.46f,1.12f,.345f,.460f,.390f},
  // neck
  {.61f,1.18f,.275f,.375f,.350f},{.74f,1.24f,.215f,.290f,.270f}};
 if(calf)for(Station &s:body){
  // Shorter, rounder, and thin in the neck.
  s.x*=.84f;s.w*=.88f;s.down*=.90f;if(s.x>.45f){s.z-=.03f;s.up*=.94f;}
 }else if(!bull)for(Station &s:body){s.w*=.95f;if(s.x>.4f)s.up*=.97f;}
 const float slim=calf?.86f:bull?1:.93f,joint=body[8].z,nod=.20f;
 const Plan plan={body,7,9,
  {calf?-.40f:-.49f,.190f*mix(1,slim,.6f),1.00f,.41f,.365f,.18f,.015f,{.200f*slim,.142f*slim,.113f*slim,.113f*slim,.092f*slim},1.18f,.015f},
  {calf?.30f:.36f,.205f*mix(1,slim,.6f),1.02f,.405f,.385f,.18f,0,{.185f*slim,.142f*slim,.118f*slim,.116f*slim,.096f*slim},1.25f,.02f},
  // The trunk does the reaching, so the head hardly drops for a meal. This
  // length only says how low the head comes at that angle.
  Way::Lumber,0,.03f,(joint-.09f)/sin1(nod),nod,.12f};
 Beast b=begin(13,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 if(b.close)b.legSides=8;
 {
  // At any speed it walks: quicker, longer steps, and no gallop.
  Move &m=b.move;const float fast=mx(m.trot/.45f,m.gallop>0?1.f:0.f),duty=mix(.64f,.47f,sat(fast)),most=.86f*plan.fore.z*m.go;
  m.sweep*=duty/mx(.05f,m.duty);m.duty=duty;
  if(m.sweep>most){m.duty*=most/mx(.01f,m.sweep);m.sweep=most;}
  m.trot=.30f*sat(fast);m.gallop=0;
  b.bob=b.ride*(.011f+.012f*sat(fast))*m.wave(2,.10f)+.005f*b.idle.breath*(1-m.go)*(1-b.rest);
  b.pitch=.016f*b.ride*m.wave(1,.1f);b.arch=0;
 }
 const V grey=calf?rgb(0x857468):rgb(0x857c75),dust=calf?rgb(0xa5866a):rgb(0xa38f78),shade=calf?rgb(0x6b5b52):rgb(0x685f5b),pink=rgb(0xa98679),ink=rgb(0x2a2422),nail=rgb(0xc9b89f);
 auto coat=[&](const Spot &s){
  // Dust lies on the back. Folds run down the flank.
  const float powder=edge(.25f,.95f,s.top+.7f*(blot(s.x,s.y,s.z,.28f)-.5f));
  V c=mix(grey,dust,.75f*powder);
  c=mix(c,shade,.45f*edge(-.80f,-1.f,s.top));
  const float fold=sin1(34*s.x+5*sin1(3.1f*s.z)+6*blot(s.x,s.y,s.z,.2f))*edge(.8f,.1f,ab(s.top));
  return c*(elephantSkin(s)+.016f*fold);
 };
 hide(b,a.x,a.y,a.heading,a.id,coat);
 elephantCreases(b,4,25,28,.0050f,1,coat,1);
 // A calf still has soft reddish fuzz along its back.
 if(calf&&b.close)for(int i=0;i<100;i++){
  const float u=3+19.f*i/100,v=sleeve.sides*(.25f+.17f*(rand1(U(i*29+3))-.5f)*2);const int q=int(u),e=int(v);
  const V p=mix(mix(sleeve.p[q][e],sleeve.p[q+1][e],u-q),mix(sleeve.p[q][e+1],sleeve.p[q+1][e+1],u-q),v-e);
  elephantHair(p-axisZ*.006f,axisZ*.032f-axisX*.034f+axisY*(.02f*(rand1(U(i*7+1))-.5f)),rgb(0x9c6844));
 }
 auto limb=[&](const Spot &s,int=0,int=0){
  // Rings of slack skin at the knee and above the foot.
  const float ripple=sin1(TAU*(s.u*13+.15f*s.side))*edge(.25f,.40f,s.u);
  V c=mix(grey,shade,.45f*edge(.2f,.6f,s.u));
  c=mix(c,dust,.40f*edge(.72f,1.f,s.u));
  return c*(elephantSkin(s)+.055f*ripple);
 };
 const V sole=mix(mix(grey,shade,.45f),dust,.40f);
 legs(b,coat,limb,[&](int i,int j,const Leg &l){
  elephantCreases(b,1,sleeve.n-2,5,.0045f,1,[&](const Spot &){return sole;},U(20+i*2+j));
  elephantFoot(b,l,i<0,mix(mix(grey,shade,.45f),dust,.18f),sole,nail);
 });
 {
  Tail t={calf?.52f:.66f,-1.28f,-.10f,.040f,.017f,.75f,.16f,1.6f};
  t.rise+=.5f*b.move.trot;
  const V end=tail(b,t,[&](const Spot &s){return mix(grey,shade,edge(.2f,.9f,s.u))*(.95f+.06f*sin1(40*s.u));});
  if(!b.far){
   const V d=axisZ*-1.f-axisX*.12f;
   for(int i=0;i<(b.near?3:2);i++)bisonTuft(end+axisZ*(.05f-.015f*i),d+axisX*(.30f*((i&1)?1:-1))+axisY*(.12f*(i-1.f)),d,(calf?.10f:.17f)-.015f*i,.018f,ink*1.1f);
  }
 }
 // How far the trunk is on its way: 0 on the ground, 1 at the mouth.
 const float seed=b.idle.seed,eat=b.eat,turn=T*(.115f+.02f*seed)+seed,part=turn-fl(turn);
 const float bring=sm(.34f,.58f,part)*sm(.97f,.74f,part)*sm(.6f,1.f,eat);
 b.headAngle-=.16f*bring;
 const V ground=origin,rise=axisZ;
 {
  Head head(b);
  const float big=calf?1.02f:bull?1:.95f,h=b.headAngle;
  const V down=axisX*sin1(h)-axisZ*cos1(h),ahead=axisX*cos1(h)+axisZ*sin1(h);
  // Skull and trunk are one skin along one line: back of the head, crown,
  // brow, then down between the tusks.
  Station skull[]={{-.17f,.035f,.110f,.170f,.150f},{-.05f,.045f,.215f,.325f,.240f},{.09f,.045f,.246f,.385f,.270f},{.21f,.010f,.236f,.345f,.272f},{.315f,-.060f,.200f,.260f,.245f},{.390f,-.165f,.158f,.178f,.180f},{.430f,-.275f,.128f,.130f,.128f}};
  // A cow's brow is steeper. A calf's is round, with a small base of trunk.
  if(calf){for(Station &s:skull)s.w*=1.02f;skull[5].w*=.84f;skull[5].up*=.84f;skull[6].w*=.72f;skull[6].up*=.76f;skull[6].down*=.74f;}
  else if(!bull){skull[3].up*=1.03f;skull[6].w*=.93f;}
  for(Station &s:skull){s.x*=big;s.z*=big;s.w*=big;s.up*=big;s.down*=big;}
  constexpr int S=7,most=48;
  float at[S],X[S],Z[S],W[S],Up[S],Dn[S];
  for(int i=0;i<S;i++){at[i]=i?at[i-1]+root(sq(skull[i].x-skull[i-1].x)+sq(skull[i].z-skull[i-1].z)):0;X[i]=skull[i].x;Z[i]=skull[i].z;W[i]=skull[i].w;Up[i]=skull[i].up;Dn[i]=skull[i].down;}
  const int first=b.close?11:b.near?8:b.far?4:6,n=b.close?21:b.near?15:b.far?6:10;
  V p[most];float w[most],up[most],dn[most];
  for(int i=0;i<=first;i++){
   const float t=at[S-1]*i/first;p[i]=pos(curve(X,at,S,t),0,curve(Z,at,S,t));
   w[i]=curve(W,at,S,t);up[i]=curve(Up,at,S,t);dn[i]=curve(Dn,at,S,t);
  }
  const float len=calf?.74f:1.0f,step=len/n,r0=W[S-1],tip=calf?.034f:.047f,m=b.move.go;
  const float curl=sm(.2f,.95f,sin1(T*.43f+TAU*seed))*(1-eat)*(1-b.rest),size2=dot(rise,rise);
  // Height of the hanging trunk above the ground, before it folds to the mouth.
  float above=dot(p[first]-ground,rise)/size2;
  for(int i=1;i<=n;i++){
   const float u=(i-.5f)/n,start=sm(0,.22f,u);
   // Angles below level. Hanging: forward, straight down, the tip ahead again.
   float hang=1.30f+.36f*sm(.05f,.55f,u)-(.75f+.9f*curl)*sm(.60f,1,u)+.07f*b.move.wave(2,.1f-.4f*u)*u+.03f*sin1(T*.8f+TAU*seed-2*u);
   const float reach=1.18f+.40f*sm(.1f,.5f,u)-(encounter::drinking?.45f:.85f)*sm(.72f,1,u)+.05f*sin1(T*1.9f+TAU*seed)*u*(encounter::drinking?0:1);
   hang=mix(hang,reach,eat);
   float q=mix(1.22f+h,hang,start);
   if(foldBody>0)q=mix(1.22f,1.05f-.8f*u,start);
   const float v=float(i)/n,r=mix(r0,tip,root(v)*.35f+v*.65f)*(1+.012f*sin1(TAU*9*v)*(1-v));
   if(foldBody<=0){
    // The nearer the ground, the flatter it lies, always with its tip ahead.
    const float l=mx(-.5f,(above-r*.94f)*.30f/step);
    q=mn(q,l<1?angleOf(l,root(1-l*l)):PI*.5f+5*(l-1));
    above-=sin1(q)*step;
    // To the mouth: down, then folded back under the chin.
    const float fold=mix(1.22f,calf?.50f:.74f,sm(0,.2f,u))+3.35f*(calf?sm(.26f,.66f,u):sm(.28f,.68f,u))+h;
    q=mix(q,fold,bring)-4*bring*(1-bring)*sm(0,.15f,u); // It swings out ahead on the way, clear of the ground.
   }
   const float side=(.10f*sin1(T*.93f+TAU*seed-1.7f*u)*(1-.6f*eat)+.22f*sin1(T*.71f+TAU*seed)*eat*(encounter::drinking?.2f:1)+.10f*b.move.wave(1,.2f-.35f*u))*sm(.05f,.9f,u)*(1-bring)*(foldBody>0?0:1);
   V d=ahead*cos1(q)+down*sin1(q);d=d*cos1(side)+axisY*sin1(side);
   V to=p[first+i-1]+d*step;
   if(foldBody<=0)to=to+rise*mx(0,r*.9f-dot(to-ground,rise)/size2);
   p[first+i]=to;w[first+i]=r;up[first+i]=r*.96f;dn[first+i]=r*.92f;
  }
  const int N=first+n;const float k=b.k,full=at[S-1]+len;
  open(b.close?13:b.near?10:b.far?5:7);
  for(int i=0;i<=N;i++){
   const V d=norm(p[int(mn(N,i+1))]-p[int(mx(0,i-1))]),side=norm(axisY-d*(dot(axisY,d))),top=cross(d,side);
   const float far=i<=first?at[S-1]*i/first:at[S-1]+step*(i-first);
   ring(p[i],side*k,top*k,w[i],up[i],dn[i],{far/full,far,0,0,0,0},.10f);
  }
  const float brow=at[S-1];
  stitch([&](const Spot &s){
   const float t=sat((s.x-brow)/len);
   V c=mix(grey,dust,.70f*edge(.2f,.9f,s.top+.6f*(blot(s.x,s.y,s.z,.2f)-.5f))*edge(1.f,.1f,t));
   c=mix(c,shade,.45f*edge(-.2f,-.9f,s.top));
   c=mix(c,pink,.16f*edge(.0f,.5f,t)*blot(s.x,s.y,s.z,.07f));
   // Hollow temples, and the rings that cross the trunk.
   c=c*(1-.13f*edge(.42f,.12f,ab(s.top-.42f))*edge(.16f,.10f,ab(s.x-.36f)));
   const float ringed=edge(brow-.14f,brow+.05f,s.x)*edge(-.6f,.1f,s.top);
   return c*(elephantSkin(s)+.085f*sin1(TAU*s.x*(b.close?15.f:9.f)+.9f*s.side)*ringed);
  });
  elephantCreases(b,first-1,first+n/2,12,.0040f,1,[&](const Spot &){return grey;},7);
  if(b.near){
   // Two nostrils between a finger above and a finger below.
   const V d=norm(p[N]-p[N-1]),side=norm(axisY-d*dot(axisY,d)),top=cross(d,side);
   const V end=p[N]+d*(tip*.40f*k);
   for(int j=-1;j<=1;j+=2){
    rod(p[N]+top*(j*.62f*tip*k),end+top*(j*.62f*tip*k)+d*((j>0?.95f:.55f)*tip*k)-top*(j*.18f*tip*k),k*tip*.62f,k*tip*.16f,mix(shade,pink,.35f),b.close?7:5);
    rod(end+side*(j*.36f*tip*k)-d*(.1f*tip*k),end+side*(j*.36f*tip*k)+d*(.12f*tip*k),k*tip*.24f,k*tip*.20f,ink,5);
   }
  }
  {
   // The lower jaw: narrow, with a pointed lip behind the trunk.
   const float drop=.05f*bring+.012f*b.eat;
   Station jaw[]={{-.08f,-.08f,.150f,.10f,.11f},{.05f,-.150f,.172f,.10f,.105f},{.13f,-.210f-.3f*drop,.135f,.08f,.080f},{.195f,-.260f-.8f*drop,.080f,.055f,.048f},{.238f,-.285f-drop,.032f,.026f,.022f}};
   for(Station &s:jaw){s.x*=big;s.z*=big;s.w*=big;s.up*=big;s.down*=big;}
   shell(b,jaw,5,[&](const Spot &s){return mix(mix(grey,shade,.35f*edge(.2f,-.7f,s.top)),pink,.45f*edge(.17f,.26f,s.x))*elephantSkin(s);},6,9);
  }
  // Small eyes with heavy lids, low on the side of the head.
  eye(b,.262f*big,.212f*big,.020f*big,calf?.036f:.033f,rgb(0x8a5a2c),shade*1.05f,1,.30f,.60f);
  if(b.close)for(int j=-1;j<=1;j+=2)for(int i=0;i<4;i++){
   const V q=pos((.245f+.018f*i)*big,j*(.245f-.004f*i)*big,.045f*big);
   rod(q,q+axisX*(.012f*(i-.5f))+axisY*(j*.034f)-axisZ*.016f,k*.0035f,0,ink,3);
  }
  // Slow fans at rest, spread a little when it hurries.
  const float beat=T*1.15f+TAU*seed;
  for(int j=-1;j<=1;j+=2){
   const float fan=sq(.5f+.5f*sin1(beat+.25f*j))*sm(-.6f,.4f,sin1(T*.23f+TAU*seed));
   float open=.76f+.42f*fan+.22f*b.move.trot/.30f+.07f*b.move.wave(2,.1f)+.10f*b.idle.twitch(j)+.55f*mx(0,j*b.headYaw);
   if(foldBody>0)open=.35f;
   elephantEar(b,j,calf?.84f:bull?1:.96f,open,mix(grey,shade,.30f),mix(mix(grey,pink,.40f),dust,.12f));
  }
  if(a.self.horn>0&&!calf){
   const float grown=a.self.horn/mx(.05f,a.k),len=bull?mn(.64f,.64f*grown):mn(.40f,.60f*grown),r=(bull?.043f:.028f)*mn(1,.45f+.8f*grown);
   const int c=b.close?7:b.near?6:4;
   for(int j=-1;j<=1;j+=2){
    V q[10];float w[10];q[0]=pos(.315f*big,j*.108f*big,-.215f*big);w[0]=r;
    for(int i=1;i<c;i++){
     const float v=(i-.5f)/(c-1),e=.98f-1.25f*v,o=.26f-.34f*v;
     q[i]=q[i-1]+(axisX*(cos1(e)*cos1(o))-axisZ*(sin1(e)*cos1(o))+axisY*(j*sin1(o)))*((len+.10f)/(c-1));
     const float u=float(i)/(c-1);w[i]=r*(1-.88f*sq(u)*(.55f+.45f*u));
    }
    hose(q,w,c,[&](const Spot &s){return mix(rgb(0xd9c39a),rgb(0xf6ecd4),edge(.15f,.6f,s.u))*(.97f+.04f*s.top);},b.close?7:b.near?6:4);
    // Skin swells over the root of the tusk.
    const V d=norm(q[1]-q[0]);
    const V s[]={q[0]-d*(.17f*k)+axisZ*.03f,q[0]-d*(.06f*k),q[0]+d*(.035f*k),q[0]+d*(.075f*k)};
    const float g[]={r*1.0f,r*1.55f,r*1.42f,r*1.10f};
    if(!b.far)hose(s,g,4,[&](const Spot &s){return mix(grey,shade,.10f+.25f*s.u);},b.close?7:5);
   }
  }
  if(calf&&b.close)for(int i=0;i<110;i++){
   // And on its crown.
   const float u=.12f+.62f*((i*.618f)-fl(i*.618f)),a=(rand1(U(i*17+5))-.5f)*2.3f,t=at[S-1]*u;
   const float x=curve(X,at,S,t),z=curve(Z,at,S,t),e=at[S-1]*.02f;
   const V d=norm(axisX*(curve(X,at,S,t+e)-curve(X,at,S,t-e))+axisZ*(curve(Z,at,S,t+e)-curve(Z,at,S,t-e))),top=cross(d,norm(axisY));
   const V out=top*(cos1(a)*curve(Up,at,S,t))+norm(axisY)*(sin1(a)*curve(W,at,S,t)),q=pos(x,0,z)+out*(.98f*k);
   elephantHair(q,norm(out)*(.030f*k)-d*(.034f*k),rgb(0x9c6440));
  }
 }
 // The teats of a cow lie between her forelegs.
 sexed(b,.16f,.665f,.4f,grey);
}
}
