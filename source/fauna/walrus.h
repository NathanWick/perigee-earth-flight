#pragma once
// Walrus. A heavy barrel of blubber that rises to a thick neck, a small square
// head with two bristling whisker pads, tusks, and four broad flippers. The
// front ones prop it up, the hind ones turn ahead under it on land.
#include "elephant.h"
#include "pig.h"
namespace beasts {
// One flipper: an arm from the shoulder to the wrist and a flat hand from
// there to the tip. out is where the arm's broad face looks, face the hand's.
struct WalrusFlipper {V heart,shoulder,wrist,tip,out,face;float r0,r1,palm,fan;bool hind;};
void walrusLimb(const Beast &b,int i,int j,const WalrusFlipper &q,float floor,Dye paint){
 const float k=b.k;const int arm=b.close?5:b.near?4:b.far?2:3,hand=b.close?4:b.near?3:b.far?1:2,all=arm+hand;
 auto path=[&](float t){
  constexpr float e=.42f;
  auto raw=[&](float v){return v<1?mix(q.shoulder,q.wrist,v):mix(q.wrist,q.tip,v-1);};
  V p=raw(t);
  if(ab(t-1)<e){const float u=(t-1+e)/(2*e);p=mix(mix(raw(1-e),q.wrist,u),mix(q.wrist,raw(1+e),u),u);}
  return p;
 };
 static constexpr float A[]={0,.45f,1,1.35f,1.8f,2};
 const float W[]={q.r0*.40f,mix(q.r0,q.r1,.45f),q.r1,q.palm,q.fan,q.fan*.80f},H[]={q.r0*.25f,mix(q.r0,q.r1,.6f)*.80f,q.r1*.62f,.036f,.020f,.010f};
 auto frame=[&](float t,V &c,V &side,V &top){
  c=path(t);const V d=norm(path(mn(2,t+.06f))-path(mx(0,t-.06f)));
  const V n=mix(q.out,q.face,sm(.55f,1.45f,t));top=norm(n-d*dot(n,d));side=cross(top,d);
  // Nothing goes into the ground.
  c.z=mx(c.z,floor+k*.8f*curve(H,A,6,t));
 };
 auto part=[&](int from,int to){
  open(b.close?9:b.near?8:b.far?4:6);
  for(int e=from;e<=to;e++){
   const float t=e<=arm?float(e)/arm:1+float(e-arm)/hand;V c,s,n;frame(t,c,s,n);
   const float h=curve(H,A,6,t);
   ring(c,s*k,n*k,curve(W,A,6,t),h,h*.8f,{t*.5f,float(i),float(j),0,0,0});
   // Near the shoulder it has the light of the flank it comes out of.
   const int row=sleeve.n-1;sleeve.share[row]=1-sm(.25f,.75f,t);
   for(int g=0;g<=sleeve.sides;g++)sleeve.under[row][g]=norm(norm(sleeve.p[row][g]-q.heart)+q.out*.9f);
  }
 };
 care::segment(i,j,0,q.shoulder,q.wrist);
 part(0,arm+1);stitch(paint,true,false,false,true);
 care::segment(i,j,1,q.wrist,q.tip);
 part(arm-1,all);stitch(paint,false,true,true,false);
 // Five fingers under the skin make ridges and a scalloped edge.
 if(b.near)for(int e=-2;e<=2;e++){
  const float o=e*.5f,far=q.hind?.10f+.10f*ab(o):.08f-.05f*o*j*(i>0?1:0);V c0,s0,n0,c1,s1,n1;
  frame(1.28f,c0,s0,n0);frame(1.97f,c1,s1,n1);
  const V p=c0+s0*(k*q.palm*.70f*o)+n0*(k*.020f),z=c1+s1*(k*q.fan*.84f*o)+n1*(k*.004f),end=z+norm(z-p)*(k*far*.6f);
  rod(p,z,k*.013f,k*.019f,paint(Spot{.86f,float(i),float(j),0,0,.5f}),4);
  rod(z,end,k*.019f,k*.007f,paint(Spot{.95f,float(i),float(j),0,0,.5f}),4);
 }
 care::finishLeg();
}
void draw134(const Call &a){
 const bool calf=a.self.young(),bull=a.self.male()&&!calf;
 const float rest=foldBody>0?0:resting,own=rand1(encounter::identity(a.id)^0x5a17u);
 float swim=a.swimming?sm(.25f,.60f,waterDepth(a.x,a.y)/a.k):0;
 // Some doze on the belly, some roll over on one side.
 float lean=a.mounted||bonds::ridden()||own<.36f?0:own<.68f?.95f:-.95f;
 lean*=rest;
 constexpr int N=9,T0=7;
 Station body[N]={
  // x, z, half width, up, down.
  {-.90f,.155f,.075f,.070f,.095f},{-.81f,.185f,.180f,.155f,.170f},{-.61f,.265f,.305f,.275f,.250f},{-.32f,.340f,.400f,.355f,.322f},
  {-.02f,.385f,.430f,.365f,.358f},{.26f,.445f,.420f,.355f,.362f},{.46f,.520f,.365f,.330f,.345f},
  // neck
  {.60f,.610f,.300f,.280f,.310f},{.71f,.690f,.232f,.224f,.245f}};
 if(calf)for(Station &s:body){s.x*=.86f;s.w*=.90f;if(s.x>.38f){s.w*=.90f;s.down*=.90f;}}
 else if(!bull)for(Station &s:body){const float f=sm(.1f,.6f,s.x);s.w*=.96f-.12f*f;s.up*=1-.05f*f;s.down*=1-.10f*f;}
 // Tusks are measured on this animal. They stay in proportion to the head.
 const float tusk=calf||a.self.horn<=0?0:mn(bull?.40f:.29f,.95f*a.self.horn/mx(.05f,a.k));
 const float cl=cos1(lean),sl=sin1(lean);
 // Lying down every part of it sinks to the ground. On its belly a tusker
 // props its head on the tusks.
 const float centre=mix(.385f,root(sq(.47f*sl)+sq(.36f*cl))+.012f,rest);
 for(int i=0;i<N;i++){
  Station &s=body[i];const float round=root(sq(s.w*1.08f*sl)+sq(s.down*cl))+.012f;
  float to=.385f+(round-centre)/mx(.5f,cl);
  if(i>=T0)to=mx(to,(tusk+.115f)*(i==T0?.82f:1)*(1-ab(lean)));
  s.z=mix(s.z,to,rest);
  s.z=mix(s.z,.385f+.12f*sm(.2f,.7f,s.x),.8f*swim);
 }
 const Plan plan{body,T0,N,
  {-.70f,.15f,.40f,.2f,.15f,.08f,0,{.12f,.1f,.09f,.08f,.08f}},{.36f,.30f,.50f,.2f,.2f,.1f,0,{.15f,.12f,.1f,.09f,.08f}},
  Way::Lumber,0,mix(mix(.17f,.12f,rest),-.02f,swim),.29f,1.42f,.10f,.05f*swim};
 Beast b=begin(134,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 const float k=b.k,floor=swim>.5f||foldBody>0?-1e6f:origin.z;
 Move &m=b.move;
 {
  // Short heavy steps. Each one heaves the chest up and drops it again, and
  // the blubber follows a moment later.
  const float most=.34f*m.go;m.trot*=.6f;m.gallop=0;if(m.sweep>most){m.duty*=most/mx(.01f,m.sweep);m.sweep=most;}
  const float land=b.ride*(1-swim),fast=.6f+.8f*m.trot;
  b.bob=land*fast*(.030f*m.go+.026f*m.wave(2,.10f))+(1-m.go)*(1-rest)*.004f*b.idle.breath+.03f*swim*sin1(T*.9f+TAU*own);
  b.pitch=land*fast*.050f*m.wave(2,.22f)+.05f*swim*m.wave(1);
  b.arch=land*fast*.050f*(m.go+m.wave(2,-.12f))*.5f;
  for(int i=1;i<N;i++){
   Station &s=body[i];const float f=land*fast*.050f*m.wave(2,-.10f-.55f*(s.x+.9f))+.012f*rest*b.idle.breath;
   s.up*=1+f;s.w*=1-.5f*f;s.down*=1-.4f*f;
  }
 }
 const V still=origin,Y=axisY,Z=axisZ;
 {
  const float r=lean+.055f*m.wave(1,.05f)*b.ride*(1-swim),c=cos1(r),s=sin1(r);
  const V o=origin+axisZ*centre;axisY=Y*c+Z*s;axisZ=Z*c-Y*s;origin=o-axisZ*.385f;
 }
 const V skin=calf?rgb(0x73574a):bull?rgb(0x9c715a):rgb(0x8b5e49),dark=calf?rgb(0x574039):bull?rgb(0x764c3a):rgb(0x694232),rose=bull?rgb(0xb98a72):skin*1.12f,bare=calf?rgb(0x4d3b37):rgb(0x6d4a3d),pad=calf?rgb(0xa98672):bull?rgb(0xd2b095):rgb(0xc29c81),ink=rgb(0x2a1b18);
 // Mottled hide, paler on the neck and shoulders of an old bull, and folds.
 auto coat=[&](const Spot &s){
  const float n=blot(s.x,s.y,s.z,.16f);
  V c=mix(skin,rose,edge(.45f,.95f,s.u+.35f*(n-.5f))*edge(-.7f,.3f,s.top)*.8f);
  c=mix(c,dark,.60f*edge(.05f,-.85f,s.top+.5f*(n-.5f)));
  c=mix(c,dark,.35f*edge(.16f,.03f,s.u));
  const float fold=sin1(41*s.x+4*sin1(3.7f*s.top+s.x*3)+5*n);
  return c*(.88f+.22f*blot(s.x*1.5f,s.y,s.z,.07f,2)+.065f*fold);
 };
 // It swings its head slowly while it stands.
 float *turn=bonds::active?bonds::active+12:&headTurn;const float before=*turn;
 if(foldBody<=0)*turn+=(.13f*sin1(T*.55f+TAU*own)*(1-m.go)+.07f*m.wave(1,.3f))*(1-rest);
 const float swung=*turn;
 hide(b,a.x,a.y,a.heading,a.id,coat);
 // A collar leaves its place in the same slot.
 if(*turn==swung)*turn=before;
 if(b.near){
  elephantCreases(b,2,16,15,.0060f,.85f,coat,1);
  elephantCreases(b,16,28,24,.0080f,1,coat,5);
 }
 if(bull&&b.near){
  // Knobs in the thick skin of the neck and chest.
  Fans knobs(6);const int R=sleeve.n,S=sleeve.sides,count=b.close?46:22;
  for(int e=0;e<count;e++){
   const float v=rand1(U(e*37+3)),h=rand1(U(e*53+11));const int r=int(R*mix(.60f,.93f,v)),i=int(h*S);
   const V p=mix(sleeve.p[r][i],sleeve.p[r+1][i+1],rand1(U(e*17+5))),d1=norm(sleeve.p[r+1][i]-sleeve.p[r][i]),d2=norm(sleeve.p[r][i+1]-sleeve.p[r][i]),out=norm(cross(d2,d1));
   if(sleeve.at[r][i].top<-.8f)continue;
   const float w=k*mix(.014f,.026f,rand1(U(e*71+1)));const V col=mix(coat(sleeve.at[r][i]),rose,.45f);
   bodyChip::Knot *rim=knobs.add({p+out*(.42f*w),out,col*1.05f});
   for(int g=0;g<=6;g++){const float t=TAU*(g%6)/6;const V q=d1*cos1(t)+cross(out,d1)*sin1(t);rim[g]={p+q*w-out*(.12f*w),norm(out+q*.9f),col*.88f};}
  }
 }
 // A place on the skin: along, and round from its left side (0) to its back.
 float X[N],P[4][N];for(int i=0;i<N;i++){X[i]=body[i].x;P[0][i]=body[i].z;P[1][i]=body[i].w;P[2][i]=body[i].up;P[3][i]=body[i].down;}
 auto on=[&](float x,float t,int j,float lift){
  const float s=sin1(t),c=cos1(t);
  return trunk(b,x,curve(P[0],X,N,x))+axisY*(j*c*(curve(P[1],X,N,x)*(1+.08f*rest)+lift))+axisZ*(s*(curve(P[s>0?2:3],X,N,x)+lift));
 };
 const float small=calf?.92f:bull?1:.95f,limp=mx(swim,mn(1,3*foldBody)),beat=a.phase*2.2f+T*.35f+TAU*own;
 auto limb=[&](const Spot &s){
  const float fold=sin1(TAU*s.u*13);
  return mix(coat({s.x>0?.62f:.2f,s.x*.4f,s.y*.4f,.35f,0,.20f}),bare,sm(.24f,.54f,s.u))*(1+.05f*s.top+.04f*fold*edge(.62f,.5f,s.u));
 };
 for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2){
  const bool fore=i>0;const Foot f=foot(m,i,j,.30f);const float len=calf?.88f:1;
  const float x=(fore?.37f:-.72f)*len;
  WalrusFlipper q;q.hind=!fore;
  q.r0=(fore?.150f:.105f)*small;q.r1=(fore?.098f:.070f)*small;q.palm=(fore?.110f:.092f)*small;q.fan=(fore?.118f:.150f)*small;
  q.heart=trunk(b,x,curve(P[0],X,N,x));q.shoulder=on(x,fore?-.22f:-.25f,j,fore?-.17f:-.11f);
  const V ahead=norm(axisX),left=norm(Y)*float(j),up=norm(Z);
  // Standing: the wrist bends and the hand lies flat, out and a little back.
  const float reach=f.reach*(1-swim),lift=.055f+f.lift*.9f;
  auto spot=[&](float u,float v,float h){V p=still+axisX*u+Y*(j*v)+Z*h;if(floor>-1e5f)p.z+=legSupport(p.x,p.y,a.z,k*.16f)-still.z;return p;};
  if(fore){
   q.wrist=spot((x+.03f+reach),.455f*small+.03f*b.brace,lift);
   q.tip=spot((x-.13f+reach),.455f*small+.225f,.018f+f.lift*.55f);
  }else{
   q.wrist=spot(x-.05f+.6f*reach,.235f*small,.060f+f.lift*.6f);
   q.tip=spot(x+.17f+.6f*reach,.235f*small+.215f,.016f+f.lift*.9f);
  }
  q.out=left;q.face=up;
  if(rest>0){
   // The hind feet swing round to the side. On its belly the hands slide back beside it. On its side the upper hand
   // hangs over the belly and the lower one comes out from under it.
   const float s=ab(lean)/.95f,low=lean*j<0?1.f:0.f;
   V w=on(x+(fore?.0f:-.08f),fore?-.62f:-.4f,j,.03f),t=fore?spot(x-.22f,.60f*small,.018f):spot(x-.20f,.34f*small,.016f);
   V face=up;
   if(s>0){
    const V w2=on(x+(fore?low>0?.02f:-.10f:-.13f),low>0?-1.0f:fore?-.42f:-.35f,j,.03f),t2=fore?on(x+(low>0?.10f:-.33f),low>0?-1.65f:-.78f,j,low>0?.13f:.035f):on(x-.13f,-.5f,j,.03f)-ahead*(k*.24f);
    w=mix(w,w2,s);t=mix(t,t2,s);face=norm(mix(face,low>0?up:norm(axisY)*float(j)-norm(axisZ)*(fore?.6f:.2f),s));
   }
   const float e=sm(0,1,rest),mid=e*(1-e);
   q.wrist=mix(q.wrist,w,e);q.tip=mix(q.tip,t,e)+left*(fore?0:k*.6f*mid);q.face=norm(mix(q.face,face,e)+ahead*(1.6f*mid));
  }
  if(limp>0){
   // In water the hands row and steer, and the hind feet scull from side to side.
   const float live=1-foldBody,go=.35f+.65f*m.go;
   V w,t,face;
   if(fore){
    const float s=sin1(beat+.5f*j)*go*live;
    w=on(x-.03f,-.42f+.10f*s,j,.055f);t=w-ahead*(k*(.20f-.05f*s))+left*(k*(.13f+.07f*s))-up*(k*(.07f+.09f*s));face=norm(left*.75f+up*.65f);
   }else{
    const float s=sin1(beat-.5f)*go*live,o=sin1(beat-1.4f)*go*live;
    w=trunk(b,-.93f*len,curve(P[0],X,N,-.88f*len))+axisY*(j*.075f+.05f*s);t=w-ahead*(k*.27f)+left*(k*.07f)+axisY*(.13f*o);face=norm(left+up*.35f);
   }
   q.wrist=mix(q.wrist,w,limp);q.tip=mix(q.tip,t,limp)+left*(fore?0:k*.6f*limp*(1-limp));q.face=norm(mix(q.face,face,limp));
  }
  walrusLimb(b,i,j,q,floor,limb);
 }
 // On its side the head rolls on, until the tusks lie along the ground.
 {
  Head head(b);
  if(lean){const float r=.45f*lean,c=cos1(r),s=sin1(r);const V y=axisY,z=axisZ;axisY=y*c+z*s;axisZ=z*c-y*s;}
  const float g=calf?1.02f:bull?1:.93f,chew=.012f*b.eat*(.5f+.5f*sin1(5.1f*T+TAU*own));
  // Flat crown, short broad snout, cut off square.
  Station skull[]={{-.15f,-.050f,.168f,.150f,.110f},{-.05f,-.002f,.194f,.170f,.160f},{.05f,.020f,.176f,.142f,.166f},{.13f,.004f,.152f,.116f,.140f},
   {.20f,-.012f,.136f,.094f,.112f},{.265f,-.016f,.112f,.078f,.090f},{.302f,-.018f,.062f,.046f,.052f}};
  for(Station &s:skull){s.x*=g;s.z*=g;s.w*=g;s.up*=g;s.down*=g;}
  const V face=mix(skin,rose,.55f);
  pigSkull(b,skull,7,[&](const Spot &s){
   const float n=blot(s.x+3,s.y,s.z,.07f);
   V c=mix(mix(coat({.97f,.70f+s.x,s.y,s.z,s.side,s.top}),face,sm(-.08f,.06f,s.x)),pad,.85f*sm(.12f,.25f,s.x));
   c=mix(c,dark,.40f*edge(-.3f,-.9f,s.top)*edge(.2f,.1f,s.x));
   return c*(.93f+.12f*n);
  });
  // Lower jaw, half hidden behind the whiskers.
  const Station jaw[]={{.02f*g,-.115f*g,.115f*g,.06f*g,.060f*g},{.11f*g,-.128f*g-chew,.100f*g,.05f*g,.052f*g},{.19f*g,-.128f*g-2*chew,.070f*g,.035f*g,.040f*g},{.225f*g,-.124f*g-2*chew,.030f*g,.018f*g,.020f*g}};
  if(crowdLOD<2)shell(b,jaw,4,[&](const Spot &s){return mix(face,dark,.35f)*(1-.25f*sm(.0f,.9f,s.top));},6,12);
  // Two thick cushions carry the whiskers.
  const V R{.098f*g,.100f*g,.092f*g};
  for(int j=-1;j<=1;j+=2){
   const V C=pos(.232f*g,j*.080f*g,-.056f*g);
   if(crowdLOD>1){if(j>0)oval(C-axisY*(.080f*g),{R.x,1.8f*R.y,R.z},pad,4);if(tusk>0)rod(C,C-axisZ*(tusk+.05f)+axisX*.03f,k*.032f,k*.010f,rgb(0xf2e6cc),3);continue;}
   oval(C,R,pad,b.close?12:b.near?9:5);
   if(tusk>0){
    const int n=b.close?9:b.near?6:3;V p[9];float r[9];
    const float r0=(bull?.036f:.022f)*mn(1,.5f+1.4f*tusk);p[0]=pos(.190f*g,j*.078f*g,-.088f*g);r[0]=r0;
    for(int e=1;e<n;e++){
     // They leave the jaw a little ahead and apart and curve back.
     const float v=(e-.5f)/(n-1),u=float(e)/(n-1),t=.30f-.52f*v,o=(bull?.17f:.05f)-(bull?.16f:.14f)*v;
     p[e]=p[e-1]+(axisX*sin1(t)-axisZ*cos1(t)+axisY*(j*o))*((tusk+.05f)/(n-1));r[e]=r0*(1-.70f*u*u*(.4f+.6f*u));
    }
    hose(p,r,n,[&](const Spot &s){return mix(rgb(0xcfae7c),rgb(0xf7eedb),sm(.08f,.55f,s.u))*(.97f+.04f*s.top);},b.close?9:b.near?6:4,1.22f,axisX);
   }
   if(b.near){
    // Stiff quills in rows. The outer and lower ones are longest.
    const int rows=b.close?6:3,cols=b.close?11:6;
    for(int e=0;e<rows;e++)for(int c=0;c<cols;c++){
     const float v=(e+.5f)/rows,u=(c+.5f*(e&1)+.25f)/cols,h=rand1(U(e*31+c*7+3)),az=mix(-.35f,1.62f,u),el=mix(.62f,-.95f,v);
     const V d{cos1(el)*cos1(az),j*cos1(el)*sin1(az),sin1(el)};
     const V p=C+axisX*(d.x*R.x*.97f)+axisY*(d.y*R.y*.97f)+axisZ*(d.z*R.z*.97f);
     const float l=(calf?.6f:1)*g*(.040f+.034f*u+.040f*v)*(.85f+.3f*h);
     const V w=norm(axisX*(d.x*.75f+.12f)+axisY*(d.y*.85f)+axisZ*(d.z*.4f-.80f+.10f*b.idle.twitch(j)));
     rod(p,p+w*(k*l),k*(b.close?.0042f:.0065f),0,mix(rgb(0xfbeedb),rgb(0xdcbf9f),h),3);
    }
    // Slanted nostrils high on the snout.
    oval(pos(.292f*g,j*.030f*g,.020f*g),{.016f*g,.012f*g,(.017f+.002f*b.idle.breath)*g},ink,b.close?8:5);
   }
  }
  if(b.near)oval(pos(.285f*g,0,-.070f*g),{.020f*g,.012f*g,.050f*g},mix(pad,dark,.45f),6);
  if(crowdLOD<2)almond(b,{.112f*g,.133f*g,.070f*g},(calf?.035f:.029f)*g,rgb(0x5b3423),mix(face,dark,.45f),.48f,.72f,.05f);
 }
 origin=still;axisY=Y;axisZ=Z;
}
}
