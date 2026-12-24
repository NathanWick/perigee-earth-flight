#pragma once
#include "raccoon.h"
// Meerkat. It stands guard on its hind legs, tail propped behind and hands
// hanging at the chest, and looks about. To run, dig or drink it drops to all
// fours, tail up. To rest it sits on its rump with the belly to the sun.
namespace beasts {
// The back as a chain from rump to skull: length of each piece, its angle above
// level on all fours, upright and sitting, then the section at its end.
struct MeerkatLink {float len,four,up,sit,w,top,down;};
constexpr MeerkatLink meerkatBack[]={
 {0,0,0,0,.034f,.032f,.036f},{.050f,.55f,1.05f,2.1f,.088f,.078f,.090f},{.105f,.20f,1.32f,2.0f,.122f,.100f,.118f},
 {.150f,.08f,1.40f,1.85f,.132f,.104f,.142f},{.150f,-.02f,1.52f,1.62f,.117f,.098f,.124f},{.150f,-.08f,1.60f,1.36f,.103f,.090f,.104f},
 {.130f,-.02f,1.56f,1.22f,.096f,.080f,.092f},{.070f,.42f,1.48f,1.25f,.075f,.068f,.076f},{.070f,.62f,1.42f,1.30f,.063f,.060f,.064f},{.065f,.62f,1.36f,1.25f,.061f,.059f,.061f}};
constexpr int meerkatAll=10,meerkatTrunk=7;
struct MeerkatCoat {
 V tan,dark,band,pale;bool fine;
 // stripe is how far this place lies inside one of the bands over the back.
 V at(const Spot &s,float stripe)const{
  const float n=fine?blot(s.u*.94f,s.side*.12f,s.top*.12f,.024f)-.5f:0,h=s.top+.25f*n;
  V c=mix(tan,dark,.50f*edge(.0f,.95f,h)*edge(1.f,.7f,s.u)+.12f);
  c=mix(c,band,.62f*stripe*edge(-.15f,.45f,h)*edge(.10f,.18f,s.u)*edge(.66f,.52f,s.u));
  c=mix(c,pale,edge(-.38f,-.80f,h));
  c=mix(c,pale,.7f*edge(.70f,.88f,s.u)*edge(.1f,-.5f,h));
  return c*(1+.60f*n);
 }
};
// The bands are narrower than the rows of a trunk, so its skin is cut again
// with rows on both sides of every edge.
void meerkatSew(const void *own,bool,bool,bool,bool){
 const MeerkatCoat &q=*(const MeerkatCoat*)own;
 static Sleeve old;const int n=sleeve.n,O=sleeve.sides,S=int(mn(14,O));
 for(int r=0;r<n;r++)for(int i=0;i<=O;i++){old.p[r][i]=sleeve.p[r][i];old.at[r][i]=sleeve.at[r][i];}
 sleeve.n=0;sleeve.sides=S;
 auto row=[&](float u,float stripe){
  const float t=mn(n-1.001f,u*(n-1));const int a=int(t),r=sleeve.n++;sleeve.share[r]=0;
  for(int i=0;i<=S;i++){
   const float g=float(i)*O/S;const int c=int(mn(O-1,g));const float v=g-c;
   sleeve.p[r][i]=mix(mix(old.p[a][c],old.p[a][c+1],v),mix(old.p[a+1][c],old.p[a+1][c+1],v),t-a);
   Spot s=old.at[a][c];const Spot &e=old.at[a][c+1];s.side=mix(s.side,e.side,v);s.top=mix(s.top,e.top,v);s.u=u;s.x=stripe;sleeve.at[r][i]=s;
  }
 };
 for(int i=0;i<3;i++)row(.040f*i,0);
 for(int i=0;i<20;i++)for(int e=0;e<2;e++)row(.115f+.026f*(i+.16f+.68f*e),float(i&1));
 for(int i=0;i<=6;i++)row(.65f+.058f*i,0);
 stitch([&](const Spot &s){return q.at(s,s.x);});
}
// The trunk as it is posed now, to seat the legs in it.
struct MeerkatTrunk {
 V c[meerkatTrunk];const Station *s;float k;
 // Presses a place onto the skin where it stands out of it, and says where on
 // the coat that is.
 V flush(V p,float keep,V &normal,Spot &q)const{
  int best=0;float at=0,least=1e9f;
  for(int i=0;i<meerkatTrunk-1;i++){
   const V d=c[i+1]-c[i],o=p-c[i];const float u=sat(dot(o,d)/dot(d,d));const V e=o-d*u;
   if(dot(e,e)<least){least=dot(e,e);best=i;at=u;}
  }
  const Station &a=s[best],&b=s[best+1];const V side=norm(axisY),up=norm(cross(c[best+1]-c[best],side)),o=p-mix(c[best],c[best+1],at);
  const float y=dot(o,side)/k,z=dot(o,up)/k,w=mix(a.w,b.w,at),h=z>0?mix(a.up,b.up,at):mix(a.down,b.down,at),far=root(mx(1e-6f,sq(y/w)+sq(z/h)));
  float l=0,all=0;for(int i=1;i<meerkatAll;i++){all+=meerkatBack[i].len;if(i<=best)l+=meerkatBack[i].len;else if(i==best+1)l+=at*meerkatBack[i].len;}
  q.u=l/all;q.side=y/w/far;q.top=z/h/far;
  normal=norm(side*(y/(w*w))+up*(z/(h*h)));
  if(far<=.97f)return p;
  const float to=(.97f+(far-.97f)*keep)/far-1;
  return p+side*(y*to*k)+up*(z*to*k);
 }
};
// A slim foot: a narrow sole and four toes that end in long claws.
void meerkatPaw(const Beast &b,float r,float sole,float claws,V fur,V claw){
 const Station s[]={{-sole*r,.60f*r,.62f*r,.56f*r,.60f*r},{0,.66f*r,.98f*r,.58f*r,.64f*r},{.95f*r,.48f*r,.92f*r,.38f*r,.44f*r}};
 shell(b,s,3,[&](const Spot &q){return fur*mix(.78f,1,sm(-.8f,.1f,q.top));},3,7);
 if(!b.near)return;
 for(int j=0;j<4;j++){
  const float y=(j-1.5f)*.50f*r,x=(.75f-.10f*sq(j-1.5f))*r;
  const V p[]={pos(x,y,.45f*r),pos(x+.75f*r,y*1.12f,.48f*r),pos(x+1.05f*r,y*1.15f,.36f*r),pos(x+(1.1f+claws)*r,y*1.18f,.04f*r)};
  const float w[]={.27f*r,.29f*r,.15f*r,.02f*r};
  hose(p,w,4,[&](const Spot &q){return mix(fur*(.90f+.12f*q.top),claw,edge(.45f,.55f,q.u));},b.close?4:3);
 }
}
void draw136(const Call &a){
 const float pup=1-sm(.10f,.34f,a.self.age),heft=mix(a.self.male()?1.f:.93f,.98f,pup),tall=1-.13f*pup;
 Station body[meerkatAll]={{-.4f,.3f,.1f,.1f,.1f},{0,.3f,.1f,.1f,.1f},{0,.3f,.1f,.1f,.1f},{0,.3f,.1f,.1f,.1f},{0,.3f,.1f,.1f,.1f},{0,.3f,.1f,.1f,.1f},{.3f,.3f,.1f,.1f,.1f}};
 Plan plan={body,meerkatTrunk,meerkatAll,
  {-.26f,.070f,.375f,.185f,.195f,.125f,0,{.070f,.046f,.027f,.023f,.025f},1.35f},
  {.27f,.058f,.350f,.160f,.165f,.060f,0,{.048f,.034f,.024f,.021f,.023f},1.25f},
  Way::Paw,.8f,.25f,.20f,1.15f,.05f};
 Beast b=begin(136,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 const Move &m=b.move;const float k=b.k,rest=b.rest;if(b.close)b.legSides=7;
 const auto look=encounter::gaze(a.x,a.y,a.heading,a.id);
 float eat=bonds::active?sat(bonds::active[11]):feeding;
 if(!encounter::drinking&&!encounter::feedingPrey)eat*=1-.8f*look.weight;
 // Ridden, it stays upright so that the saddle keeps its height.
 const float up=foldBody>0||a.swimming?0:a.mounted||bonds::ridden()?1:(1-m.go)*(1-sm(0,.6f,eat)),calm=up*(1-m.go)*(1-rest);
 // Now and then it rises onto its toes to see further.
 const float tip=calm*sm(.45f,.80f,sin1(T*.37f+TAU*b.idle.seed));
 b.drop=0;b.arch*=1-up;b.pitch*=1-up;
 auto pose=[&](float four,float high,float sit){return mix(mix(four,high,up),sit,rest);};
 {
  // Lay the back out from the hips.
  body[2].x=pose(-.27f,-.09f,-.13f);body[2].z=pose(.400f,.375f+.030f*tip,.112f)*mix(1,tall,1-rest);
  float x=body[2].x,z=body[2].z;
  auto turn=[&](const MeerkatLink &l){return pose(l.four+.10f*m.gallop,l.up,l.sit);};
  for(int i=3;i<meerkatAll;i++){const float g=turn(meerkatBack[i]),l=meerkatBack[i].len*tall;body[i].x=x+=l*cos1(g);body[i].z=z+=l*sin1(g);}
  x=body[2].x;z=body[2].z;
  for(int i=1;i>=0;i--){const float g=turn(meerkatBack[i+1]),l=meerkatBack[i+1].len*tall;body[i].x=x-=l*cos1(g);body[i].z=z-=l*sin1(g);}
  for(int i=0;i<meerkatAll;i++){const auto &l=meerkatBack[i];body[i].w=l.w*heft;body[i].up=l.top;body[i].down=l.down*(1+.10f*pup*(i<6));}
 }
 const float size=mix(a.self.male()?1.21f:1.16f,1.34f,pup);plan.headLength=.215f*size;
 plan.headDown=pose(.30f,.10f-.05f*tip,-.05f);
 MeerkatCoat coat={mix(rgb(0xb0936b),rgb(0xa89478),pup),rgb(0x75603f),rgb(0x48341f),rgb(0xddcfb2),b.near};
 const V black=rgb(0x1d1716),claw=rgb(0x2e2622),sand=mix(coat.tan,coat.pale,.30f);
 auto plain=[&](const Spot &s){return coat.at(s,.45f);};
 hide(b,a.x,a.y,a.heading,a.id,!b.far&&!crowdLOD?Dye(&coat,meerkatSew):Dye(plain));
 // ---- Legs
 MeerkatTrunk in;in.s=body;in.k=k;for(int i=0;i<meerkatTrunk;i++)in.c[i]=trunk(b,body[i].x,body[i].z);
 const V ahead=norm(axisX),left=norm(axisY),sky=norm(axisZ);
 const float dig=encounter::drinking||encounter::feedingPrey?0:eat*(1-m.go)*sm(-.5f,.1f,sin1(T*1.3f+TAU*b.idle.seed));
 for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2){
  const bool fore=i>0;const Leg &l=fore?plan.fore:plan.hind;
  const Foot f=foot(m,i,j,l.z);const float stand=mx(.012f,l.r[4]*.55f);
  const V hip=(fore?mix(in.c[5],in.c[6],.90f):in.c[2])+left*(j*l.y*k);
  const float hx=dot(hip-origin,ahead)/k;
  // Scrabbling hands take turns.
  const float scoop=T*13+(j>0?PI:0),lift=fore?dig*.045f*(1+sin1(scoop)):0;
  V sole=pos(fore?hx+.015f+f.reach+dig*(.06f+.055f*cos1(scoop)):hx+pose(.01f,.075f,.33f)+f.reach,j*(l.y*(1-.3f*m.trot*(1-up))+(fore?0:pose(0,.012f,.075f))),stand+f.lift+lift);
  if(!foldBody)sole.z+=legSupport(sole.x,sole.y,b.z,k*.22f)-origin.z;
  const float lean=(fore?.05f:pose(.36f,1.12f-.42f*tip,1.05f))-f.fold*(fore?1.1f:.9f);
  V hock=sole+(sky*cos1(lean)-ahead*sin1(lean))*(l.cannon*k);
  const float hang=fore?mx(up,rest):0;
  if(hang>0){
   // Arms folded at the sides, wrists limp. They sway a little with breath.
   const float sway=.006f*b.idle.breath+.012f*m.wave(1,j*.25f);
   const V wrist=hip+(ahead*(.125f+sway)-sky*(.175f-.02f*b.idle.twitch(j))-left*(j*.012f))*k;
   hock=mix(hock,wrist,hang);sole=mix(sole,wrist+(ahead*.55f-sky*.80f)*(l.cannon*k),hang);
  }
  V bent=bendAt(hip,hock,l.upper*k*tall,l.middle*k*tall,(fore?ahead*-1.f:ahead)+left*(j*(fore?.12f+.25f*hang:.15f+.55f*rest))+sky*(fore?0:.6f*rest));
  if(foldBody>0){V knee,end;care::fold(i,j,hip,l.z,knee,end);bent=knee;sole=end;hock=mix(knee,end,.42f)-axisX*(.05f*l.z);}
  care::segment(i,j,0,hip,hock);
  const V J[4]={hip,bent,hock,sole};
  auto path=[&](float t){
   const int s=int(mn(2,fl(t)));const float u=t-s;V p=mix(J[s],J[s+1],u);
   auto bow=[&](int c,float e){p=p+((J[c-1]-J[c])+(J[c+1]-J[c]))*(.06f*e*e);};
   if(u<.24f&&s>0)bow(s,(.24f-u)/.24f);
   if(u>.76f&&s<2)bow(s+1,(u-.76f)/.24f);
   return p;
  };
  const float *r=l.r,T0[]={0,.14f,.48f,1,1.45f,2,2.5f,3},R0[]={r[0]*.62f,r[0]*.88f,mix(r[0],r[1],.28f),r[1],mix(r[1],r[2],.5f),r[2]*1.05f,r[3],r[4]};
  const int each=b.close?5:b.near?3:crowdLOD>1?1:2;
  auto part=[&](int from,int to){
   open(b.legSides);
   for(int e=from;e<=to;e++){
    const float t=float(e)/each,w=curve(R0,T0,8,t)*mix(1,heft,.5f),h=w*mix(l.deep,1.08f,sm(.4f,1.4f,t));
    const V d=norm(path(mn(3,t+.04f))-path(mx(0,t-.04f))),s=norm(left-d*dot(left,d)),front=cross(d,s);
    const V c=path(t)-left*(j*k*sq(mx(0,1-t/.42f))*(.3f*l.y+.55f*r[0]));
    ring(c,s*k,front*k,w,h,h*(fore?1.04f:1.12f),{t/3,0,0,0,0,0});
    const int n=sleeve.n-1;
    if(t<1){for(int g=0;g<=sleeve.sides;g++){Spot q={};sleeve.p[n][g]=in.flush(sleeve.p[n][g],sm(.05f,.95f,t),sleeve.under[n][g],q);sleeve.at[n][g].x=q.u;sleeve.at[n][g].y=q.side;sleeve.at[n][g].z=q.top;}
     sleeve.share[n]=1-sm(.25f,.95f,t);}
   }
  };
  auto paint=[&](const Spot &s){
   const V c=mix(mix(coat.tan,coat.dark,.22f),sand,edge(.2f,.55f,s.u))*(b.near?.90f+.2f*blot(s.u*.4f,s.side*.05f,s.top*.05f,.03f,2):1);
   return s.u<.32f?mix(plain({s.x,0,0,0,s.y,s.z}),c,sm(.10f,.32f,s.u)):c;
  };
  part(0,each*2+1);stitch(paint,true,false,false,true);
  care::segment(i,j,1,hock,sole);
  part(each*2-1,each*3);stitch(paint,false,true,true,false);
  if(crowdLOD<2){
   const V o=origin,x=axisX,z=axisZ;
   const float g=foldBody>0?-.6f:fore?mix(-.75f*f.fold-dig*.5f*(1+sin1(scoop)),-1.15f,hang):-.75f*f.fold+.55f*rest;
   axisX=(x*cos1(g)+z*sin1(g))*(fore?1.10f:1.35f);axisZ=z*cos1(g)-x*sin1(g);origin=sole-axisZ*stand;
   meerkatPaw(b,l.r[4]*1.2f,fore?.8f:1.3f,fore?1.35f:.55f,sand,claw);
   origin=o;axisX=x;axisZ=z;
  }
  care::finishLeg();
 }
 // A thin tail: a prop behind it on guard, a mast when it runs.
 tail(b,{.60f*mix(1,.82f,pup),pose(mix(.15f,1.05f,m.go),-.80f,-.3f),pose(.35f,.75f,.2f),.040f,.021f,.45f,mix(.12f,.03f,calm),1.1f},[&](const Spot &s){
  return mix(mix(coat.tan,mix(coat.dark,coat.tan,.4f),edge(-.2f,.8f,s.top)),black,edge(.74f,.86f,s.u));});
 // ---- Head
 {
  // Quick turns with a long look after each.
  const float s=sin1(T*.62f+TAU*b.idle.seed)+.45f*sin1(T*.37f+9*b.idle.seed);
  b.headYaw+=mx(calm,.35f*rest)*(1-look.weight)*.95f*(sm(-.75f,-.30f,s)+sm(.30f,.75f,s)-1);
  Head head(b);
  axisX=axisX*(size*(1-.12f*pup));axisY=axisY*size;axisZ=axisZ*size;b.k*=size;
  static constexpr Station skull[]={{-.075f,.004f,.050f,.046f,.052f},{-.035f,.014f,.082f,.070f,.074f},{.015f,.016f,.095f,.078f,.084f},{.062f,.006f,.083f,.066f,.073f},
   {.103f,-.013f,.058f,.047f,.054f},{.143f,-.027f,.037f,.031f,.037f},{.178f,-.032f,.025f,.023f,.026f},{.198f,-.033f,.013f,.014f,.016f}};
  const V eyeAt={.088f,.057f,.016f};
  auto face=[&](const Spot &s){
   const float n=b.near?blot(s.x,s.y,s.z,.022f)-.5f:0;
   V c=mix(mix(coat.tan,coat.dark,.35f*edge(.3f,.9f,s.top)),coat.pale,edge(.25f,-.25f,s.top+.8f*n-.5f*edge(.03f,.12f,s.x)));
   c=mix(c,mix(coat.dark,coat.tan,.4f),.6f*edge(.12f,.17f,s.x)*edge(.1f,.8f,s.top));
   // Dark patches round the eyes, longer towards the cheek.
   const float u=s.x-eyeAt.x,v=s.z-eyeAt.z,e=root(sq((u+.4f*v)/.036f)+sq((v-.25f*u)/.029f));
   c=mix(c,black*1.5f,edge(1.15f,.80f,e)*edge(.3f,.5f,ab(s.side)));
   return c*(1+.5f*n);
  };
  shell(b,skull,8,face,15,18);
  almond(b,eyeAt,mix(.0190f,.0205f,pup),rgb(0x4d2e18),black*1.4f,.66f,.70f,.12f);
  nose(b,.199f,-.027f,.0150f,.0125f,black);
  line(b,{.196f,.003f,-.045f},{.176f,.020f,-.050f},.0024f,black);line(b,{.176f,.020f,-.050f},{.142f,.034f,-.046f},.0024f,black);
  whiskers(b,.160f,.028f,-.036f,.075f,black*2,2);
  if(crowdLOD<2)raccoonEar(b,{-.020f,.080f,.014f},{-.036f,.112f,.056f},.030f,black*1.5f,black*1.2f,black*1.9f);
  b.k=k;
 }
}
}
