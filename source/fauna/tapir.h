#pragma once
#include "zebra.h"
// Malayan tapir. A barrel on short legs with a back that arches over the rump,
// black with a pale saddle, a deep convex head that runs out into a short soft
// trunk, and round ears with white tips. A calf is dark brown with rows of
// cream stripes and spots.
namespace beasts {
// Rows of short stripes and spots, laid on the skin drawn last.
void tapirMarks(const Beast &b,V cream){
 const int S=sleeve.sides,N=sleeve.n;static constexpr float turn[]={76,50,25,1,-23};
 Fans fans(6);
 for(int j=0;j<2;j++)for(int e=0;e<5;e++)for(int n=0;n<10;n++){
  const U o=U(e*61+n*17+j*7);const float g=(j?180-turn[e]:turn[e])*S/360+S,wave=.10f*sin1(n*1.1f+e);
  const bool spot=rand1(o)<(e>2?.6f:.35f);
  const float at=(.07f+.80f*(n+.5f+.4f*(rand1(o+1)-.5f)+.3f*(e&1))/10)*(N-1),half=(spot?.012f:mix(.024f,.033f,rand1(o+2)))*N,wide=b.k*(spot?.014f:.011f);
  auto skin=[&](float r,V &out){
   const int q=int(mn(N-2,mx(0,fl(r)))),i=int(g+wave);const float u=r-q,v=g+wave-i;
   auto row=[&](int p){return mix(sleeve.p[p][i%S],sleeve.p[p][i%S+1],v);};
   V c={};for(int s=0;s<S;s++)c=c+sleeve.p[q][s]*(1.f/S);
   const V p=mix(row(q),row(q+1),u);out=norm(p-c);return p+out*(.005f*b.k);
  };
  V out;const V mid=skin(at,out);bodyChip::Knot *rim=fans.add({mid+out*(.002f*b.k),out,cream});
  for(int i=0;i<=6;i++){
   const float a=TAU*(i%6)/6;V up;const V p=skin(at+half*cos1(a),up),along=norm(skin(at+.5f,up)-skin(at-.5f,up)),side=norm(cross(along,out)*-1.f);
   rim[i]={p+side*(wide*sin1(a)),up,cream*.96f};
  }
 }
}
// Splayed toes, each in a small hoof of its own: three behind, four in front,
// where the outer one is small and sits higher.
void tapirFoot(const Beast &b,const Leg &l,int fore,int j,V skin,V horn){
 const float r=l.r[4]*1.06f;
 if(!b.near){rod(pos(0,0,1.1f*r),pos(.22f*r,0,0),b.k*r*.90f,b.k*r*1.04f,mix(skin,horn,.35f),b.far?4:5);return;}
 const Station pad[]={{-1.0f*r,.55f*r,.50f*r,.45f*r,.52f*r},{-.35f*r,.75f*r,.86f*r,.75f*r,.72f*r},{.40f*r,.62f*r,.86f*r,.62f*r,.58f*r},{.95f*r,.45f*r,.55f*r,.35f*r,.40f*r}};
 shell(b,pad,4,[&](const Spot &){return skin;},4,8);
 static constexpr float A[]={-.72f,0,.72f,1.45f},W[]={.36f,.44f,.36f,.27f};
 for(int i=0;i<(fore>0?4:3);i++){
  const float c=cos1(A[i]),s=sin1(A[i])*j,w=W[i]*r,z=i==3?.24f*r:0,far=(i==1?.92f:i==3?.62f:.80f)*r;
  const V d=axisX*c+axisY*s,side=axisY*c-axisX*s;
  open(6);
  const float at[]={-.35f,.25f,.62f},h[]={.86f,.52f,0},wide[]={.80f,1.0f,1.16f},deep[]={.8f,1.05f,1.35f};
  for(int e=0;e<3;e++)ring(origin+d*(far+at[e]*w)+axisZ*(h[e]*.95f*r+z),side,norm(d)*b.k+axisZ*(e==2?0:-.35f),w*wide[e],w*deep[e],w*.85f,{e*.5f,0,0,0,0,0});
  stitch([&](const Spot &q){return mix(skin,horn,sm(.1f,.6f,q.u));});
 }
}
// Round upright ears. The white rim is broadest at the tip.
void tapirEar(const Beast &b,float size,V outer,V inner,V white){
 for(int j=-1;j<=1;j+=2){
  const float t=b.idle.twitch(j),k=b.k,back=.03f*b.move.gallop+.004f*b.move.wave(2,.1f*j);
  const V p=pos(-.050f,j*.078f,.082f),q=pos(-.075f-back-.02f*t,j*(.140f+.018f*t)*mix(1,size,.5f),(.215f-.010f*t)*mix(1,size,.6f)),f=norm(q-p);
  const float len=root(dot(q-p,q-p))/k,w=.058f*size;
  if(b.far){const V m=mix(p,q,.62f);rod(p,m,k*w*.6f,k*w*.8f,outer,3);if(crowdLOD<2)rod(m,q,k*w*.8f,k*w*.4f,white,3);continue;}
  V face=norm(axisX)*.66f+norm(axisY)*(j*.75f);face=norm(face-f*dot(face,f));const V side=cross(face,f);
  static constexpr float at[]={0,.25f,.55f,.80f,.94f,1},wide[]={.60f,.88f,1,.80f,.46f,.10f};
  const int n=b.close?8:5;open(b.close?10:6);
  for(int i=0;i<=n;i++){
   const float u=float(i)/n,s=curve(wide,at,6,u)*w;
   ring(p+f*(k*len*u)-face*(k*.36f*w*sin1(PI*mn(1,u*.95f))*.5f),side*k,face*k,s,s*mix(.10f,.03f,u),s*mix(.55f,.35f,u),{u,0,0,0,0,0});
  }
  stitch([&](const Spot &s){return mix(mix(outer,inner,sm(-.05f,.35f,s.top)*sm(1,.8f,ab(s.side))),white,sm(.66f,.78f,s.u+.22f*sm(.7f,1,ab(s.side))));});
 }
}
void draw25(const Call &a){
 const bool calf=a.self.young(),bull=a.self.male()&&!calf;
 // From the rump to the skull: x, z, half width, up, down.
 Station body[]={
  {-.655f,.660f,.070f,.085f,.130f},{-.600f,.655f,.150f,.175f,.215f},{-.450f,.645f,.218f,.262f,.268f},{-.170f,.625f,.258f,.295f,.288f},
  {.100f,.600f,.260f,.290f,.268f},{.320f,.595f,.236f,.268f,.245f},{.460f,.610f,.202f,.238f,.222f},
  {.590f,.640f,.162f,.194f,.194f},{.700f,.668f,.122f,.132f,.146f}};
 if(calf)for(Station &s:body){s.x*=.82f;s.w*=.76f;s.up*=.84f;s.down*=.74f;if(s.x>.45f)s.z+=.03f;}
 else if(!bull){body[3].down*=1.05f;body[4].down*=1.06f;body[3].w*=1.04f;body[4].w*=1.03f;}
 else{body[6].w*=1.05f;body[7].w*=1.07f;}
 // With its mouth down the nape flattens, so the crown lies over it.
 const float graze=bonds::active?sat(bonds::active[11]):feeding;
 body[7].up*=1-.20f*graze;body[8].up*=1-.42f*graze;body[8].w*=1-.14f*graze;
 const float l=calf?.82f:1,p=calf?.76f:1,big=calf?1.0f:1.06f;
 Plan plan={body,7,9,
  {-.410f*l,.128f*p,.610f,.255f,.230f,.175f,.14f,{.142f*p,.092f*p,.054f*p,.044f*p,.055f*p},1.22f,.01f},
  {.300f*l,.132f*p,.560f,.215f,.205f,.180f,0,{.126f*p,.088f*p,.060f*p,.049f*p,.057f*p},1.40f,.01f},
  // The trunk picks up the food, so the lips stay a little above the ground.
  Way::Hoof,.24f,.46f,.385f*big,1.0f,.14f};
 Beast b=begin(25,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 // It plods with its nose near the ground. The neck turns as a whole, so its
 // length and with it the skin stay the same.
 const float low=.42f*b.move.go*(1-.75f*b.move.trot);
 for(int i=7;i<9;i++){
  const float x=body[i].x-body[6].x,z=body[i].z-body[6].z,c=cos1(low),s=sin1(low);
  body[i].x=body[6].x+x*c+z*s;body[i].z=body[6].z+z*c-x*s;
 }
 plan.headDown+=.8f*low;
 const V black=calf?rgb(0x4b3526):rgb(0x2b282b),grey=calf?rgb(0x5d432f):rgb(0x4b474b),pale=rgb(0xe4ded0),dust=rgb(0xb7ad9c),white=rgb(0xf1ece0),cream=rgb(0xe9d5aa),horn=rgb(0x5d524b);
 auto dark=[&](const Spot &s){
  V c=mix(black,grey,.55f*sm(.1f,1,s.top));
  if(calf){
   c=mix(c,cream,.35f*sm(-.45f,-1,s.top));
   if(!b.near)c=mix(c,cream,.30f*sm(-.45f,.0f,s.top)*sm(1,.85f,s.top));
  }
  return c;
 };
 auto light=[&](const Spot &s){
  return mix(pale,dust,.55f*sm(-.2f,-.95f,s.top)+.15f*sm(.7f,1,s.top));
 };
 auto front=[&](const Spot &s){return s.x-.105f+.045f*s.top-.012f*sin1(7*s.top+2*s.side);};
 auto coat=[&](const Spot &s){return calf||front(s)>0?dark(s):light(s);};
 if(calf)hide(b,a.x,a.y,a.heading,a.id,coat);
 // The saddle is cut along its own edge, so it stays sharp.
 else hide(b,a.x,a.y,a.heading,a.id,zebraSkin([&](const Spot &s){return ZebraBand{mx(.27f,mn(1.22f,.75f+.6f*front(s))),.5f};},dark,light));
 if(calf&&b.near)tapirMarks(b,cream);
 if(b.close)b.legSides=8;
 // The black of a hind leg ends in a clear line across the thigh.
 auto thigh=[&](float z){return sm(.585f,.555f,z);};
 legs(b,[&](const Spot &s){return calf||s.x>0?coat(s):mix(light(s),black,thigh(s.z));},[&](const Spot &s,int i,int){
  const V c=mix(black,grey,.35f*sm(.35f,.55f,s.u)*sm(.95f,.7f,s.u)+.2f*s.top);
  return i<0&&!calf?mix(pale,c,thigh(s.z)):c;
 },[&](int i,int j,const Leg &g){tapirFoot(b,g,i,j,black,horn);});
 // A stub of a tail.
 tail(b,{.11f*l,-.95f,-.35f,.026f*p,.018f*p,.45f,.22f,1.9f},[&](const Spot &s){return calf?black:mix(pale,black,sm(.1f,.5f,s.u));});
 const V ground=origin,rise=axisZ;
 {
  Head head(b);axisX=axisX*big;axisY=axisY*big;axisZ=axisZ*big;b.k*=big;const float k=b.k;
  // Skull and trunk are one skin: a high crown, a long convex nose, then the
  // trunk, which hangs past the lips.
  static constexpr int M=7,most=32;
  static constexpr float X[M]={-.140f,-.060f,.030f,.110f,.185f,.250f,.298f},Z[M]={-.010f,.004f,.004f,-.010f,-.026f,-.042f,-.056f},
   W[M]={.127f,.135f,.128f,.105f,.085f,.071f,.062f},Up[M]={.126f,.143f,.134f,.110f,.090f,.074f,.061f},Dn[M]={.146f,.155f,.154f,.134f,.102f,.069f,.046f};
  const int first=b.close?11:b.near?8:b.far?(crowdLOD>1?2:4):5,n=b.close?9:b.near?6:b.far?2:4,N=first+n;
  const float len=calf?.085f:.118f,step=len/n,seed=TAU*b.idle.seed,eat=foldBody>0?0:b.eat,sip=encounter::drinking?1:0;
  const float sniff=foldBody>0?0:sm(.25f,.85f,sin1(T*.83f+seed))*(1-eat)*(1-b.rest)*(1-.6f*b.move.go);
  // Eating, it feels about ahead, then folds the leaves back to the lips.
  const float bring=sm(-.7f,.8f,sin1(T*1.7f+seed))*eat*(1-sip);
  V P[most];float w[most],u[most],d[most];
  for(int i=0;i<=first;i++){const float x=mix(X[0],X[M-1],float(i)/first);P[i]=pos(x,0,curve(Z,X,M,x));w[i]=curve(W,X,M,x);u[i]=curve(Up,X,M,x);d[i]=curve(Dn,X,M,x);}
  float above=dot(P[first]-ground,rise)/dot(rise,rise);
  for(int i=1;i<=n;i++){
   const float v=float(i)/n,m=v-.5f/n;
   float q=.42f+.95f*m+.10f*b.move.wave(2,.1f-.3f*m)*m+.05f*sin1(T*1.1f+seed-m);
   q-=sniff*m*(1.9f+.16f*sin1(T*9+seed-2*m));
   q=mix(q,mix(.30f-1.5f*m,.6f+1.5f*m,bring),eat*(1-sip));q=mix(q,.30f-1.8f*m,eat*sip);
   const float r=mix(W[M-1],calf?.036f:.040f,sm(0,1,v))*(b.close?1+.022f*sin1(TAU*3*v):1);
   if(foldBody<=0){
    // The nearer the ground, the flatter it lies, always with its tip ahead.
    const float l=mx(-.5f,(above-r*big)*.4f/(step*big)),h=b.headAngle;
    if(l<1)q=mn(q,angleOf(l,root(1-l*l))-h);else q=mn(q,PI*.5f+5*(l-1)-h);
    above-=sin1(q+h)*step*big;
   }
   const float side=m*(.16f*sin1(T*.7f+seed)+.25f*sniff*sin1(T*2.3f+seed)+.55f*eat*(1-sip)*(1-bring)*sin1(T*1.7f+2*seed)+.10f*b.move.wave(1,.2f));
   V to=P[first+i-1]+(axisX*(cos1(q)*cos1(side))-axisZ*(sin1(q)*cos1(side))+axisY*sin1(side))*step;
   if(foldBody<=0)to=to+rise*mx(0,r*big*.95f-dot(to-ground,rise)/dot(rise,rise));
   P[first+i]=to;w[first+i]=r;u[first+i]=r*.92f;d[first+i]=r*mix(.74f,.86f,v);
  }
  open(b.close?14:b.near?10:b.far?5:7);
  for(int i=0;i<=N;i++){
   const V f=norm(P[int(mn(N,i+1))]-P[int(mx(0,i-1))]),side=norm(axisY-f*dot(axisY,f)),top=cross(f,side);
   const float x=i<=first?mix(X[0],X[M-1],float(i)/first):X[M-1]+step*(i-first);
   ring(P[i],side*k,top*k,w[i],u[i],d[i],{float(i)/N,x,0,0,0,0});
   // At the back it is lit as the neck is.
   sleeve.share[i]=1-sm(-.04f,.07f,x);
   for(int e=0;e<=sleeve.sides;e++){const Spot &q=sleeve.at[i][e];sleeve.under[i][e]=norm(norm(axisY)*(q.side/w[i])+norm(axisZ)*(q.top/(q.top>0?u[i]:d[i]))+norm(axisX)*(.3f/w[i]));}
  }
  stitch([&](const Spot &s){
   V c=dark(s);
   c=mix(c,grey,(calf?.2f:.45f)*sm(.10f,.24f,s.x)*sm(-.7f,.2f,s.top)+.35f*sm(.06f,0,ab(s.x-.06f))*sm(.4f,.1f,ab(s.top+.35f)));
   if(calf)c=mix(c,cream,.35f*sm(-.35f,-.9f,s.top)*sm(.02f,.10f,s.x));
   // Creases cross the trunk.
   return c*(b.close?1+.09f*sin1(TAU*(s.x-X[M-1])/len*3)*sm(.25f,.31f,s.x):1);
  });
  if(b.near){
   const V f=norm(P[N]-P[N-1]),side=norm(axisY-f*dot(axisY,f)),top=cross(f,side);const float r=w[N];
   for(int j=-1;j<=1;j+=2){const V c=P[N]+f*(.36f*r*k)+side*(j*.42f*r*k)+top*(.05f*r*k);rod(c-f*(.25f*r*k),c+f*(.05f*r*k),k*r*.30f,k*r*.24f,rgb(0x120e10),b.close?7:5);}
   // The lower jaw is narrow and chews.
   const float chew=.010f*bring*(1+sin1(9*T+seed));
   Station jaw[]={{-.01f,-.080f,.074f,.030f,.050f},{.12f,-.108f,.072f,.036f,.046f},{.20f,-.105f,.053f,.030f,.034f},{.255f,-.099f,.040f,.020f,.025f},{.278f,-.097f,.024f,.012f,.014f}};
   for(Station &s:jaw)s.z-=chew*s.x*4;
   const V lip=mix(grey,rgb(0xa8958c),.45f);
   shell(b,jaw,5,[&](const Spot &s){return mix(mix(black,grey,.4f),lip,sm(.17f,.26f,s.x));},7,10);
   static constexpr V lips[]={{.283f,.034f,-.100f},{.240f,.058f,-.098f},{.185f,.074f,-.100f},{.130f,.090f,-.100f}};
   for(int i=0;i<3;i++)line(b,lips[i],lips[i+1],.0035f,rgb(0x151113));
  }
  if(crowdLOD<2)almond(b,{.108f,.083f,.030f},b.near?.0245f:.014f,rgb(0x5b3a24),mix(black,grey,.6f),.46f,.66f,.02f);
  tapirEar(b,calf?1.06f:1,black,mix(black,rgb(0x8d7470),.5f),white);
  b.k=a.k;
 }
 if(bull)sexed(b,-.50f,.42f,.4f,black);
}
}
