#pragma once
#include "leopard-gecko.h"
// Crested gecko. A wedge of a head with lashes over big eyes that never shut,
// a soft crest down each side of a cream back, toes like small spoons, and a
// thin tail with a flat tip that it curls up.
namespace beasts {
// A soft fringe on both sides of the skin: thin points close together, laid out
// as beardedDragonSpikes lays its thorns.
void crestedGeckoFringe(const Beast &b,int rows,const BeardedDragonRow &r,float grow,V foot,V tip){
 Fans f(4);
 for(int i=0;i<r.n;i++)for(int j=0;j<2;j++){
  const float v=(i+.5f)/r.n,t=mix(r.t0,r.t1,v),h=b.k*r.high*grow*mix(r.ends,1,sin1(PI*v)),l=b.k*r.foot;
  const CrocodilePlace o=beardedDragonOn(rows,mix(r.u0,r.u1,v),j?PI-t:t);
  crocodileScale(f,o.p,o.n,o.along,l,l*.42f,h,h*r.back,foot,tip);
 }
}
// The skin with its tail curled to one side: curl is the turn at the tip in
// radians, lift how high the tip is carried. crest may be null.
struct CrestedGeckoPelt {const Beast &b;Dye coat;int rows;float curl,lift;const BeardedDragonRow *crest;float grow;V foot,tip;};
void crestedGeckoSew(const void *own,bool capA,bool capB,bool,bool){
 const CrestedGeckoPelt &q=*(const CrestedGeckoPelt*)own;const int S=sleeve.sides;
 const V X=norm(axisX),Y=norm(axisY);
 auto middle=[&](int r){V c={};for(int i=0;i<S;i++)c=c+sleeve.p[r][i]*(1.f/S);return c;};
 V old=middle(q.rows),at=old;
 for(int r=q.rows-1;r>=0;r--){
  const float v=float(q.rows-r)/q.rows,a=q.curl*v*v*(.4f+.6f*v),c=cos1(a)-1,s=sin1(a);
  auto turn=[&](V d){const float x=dot(d,X),y=dot(d,Y);return d+X*(x*c-y*s)+Y*(x*s+y*c);};
  const V now=middle(r);at=at+turn(now-old);old=now;
  for(int i=0;i<=S;i++)sleeve.p[r][i]=at+turn(sleeve.p[r][i]-now)+axisZ*(q.lift*v);
 }
 stitch(q.coat,capA,capB);
 if(q.crest)crestedGeckoFringe(q.b,q.rows,*q.crest,q.grow,q.foot,q.tip);
}
void draw68(const Call &a){
 const float kit=1-sm(.10f,.34f,a.self.age),bull=a.self.male()?1-kit:0;
 Station body[]={
  {-.36f,.206f,.062f,.062f,.060f},{-.27f,.224f,.090f,.100f,.092f},{-.10f,.238f,.118f,.110f,.134f},{.08f,.240f,.116f,.108f,.132f},{.21f,.246f,.098f,.096f,.098f},
  {.30f,.258f,.076f,.077f,.076f},{.37f,.272f,.078f,.071f,.069f},{.43f,.284f,.088f,.071f,.068f}};
 // Males are thick at the root of the tail.
 Station end[]={{0,.206f,.062f,.062f,.060f},{.07f,.186f,.052f+.008f*bull,.050f,.050f+.012f*bull},{.18f,.140f,.036f,.037f,.036f},{.34f,.082f,.027f,.027f,.027f},{.54f,.036f,.020f,.019f,.019f},{.72f,.016f,.016f,.013f,.013f},{.82f,.010f,.031f,.008f,.008f},{.89f,.008f,.026f,.006f,.006f},{.92f,.007f,.006f,.004f,.004f}};
 Plan plan={body,5,8,
  {-.245f,.066f,.200f,.205f,.182f,.036f,.10f,{.048f,.035f,.024f,.0165f,.018f},1.15f,.240f,1.f},
  {.205f,.068f,.212f,.190f,.172f,.036f,0,{.040f,.030f,.021f,.0155f,.017f},1.12f,.225f,1.f},
  Way::Scurry,.1f,.10f,.25f,.80f,.2f,.10f};
 Beast b=begin(68,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 plan.hind.splay+=.06f*b.rest;plan.fore.splay+=.06f*b.rest;plan.hind.sprawl-=.45f*b.rest;plan.fore.sprawl-=.45f*b.rest;
 body[5].z-=.020f*b.rest;body[6].z-=.055f*b.rest;body[7].z-=.085f*b.rest;
 const float seed=b.idle.seed,own=TAU*seed,meal=bonds::active?sat(bonds::active[11]):feeding,alive=foldBody>0?0.f:1.f;
 Move &m=b.move;const float go=m.go;
 // In a hurry it breaks into a hop: hind feet together, then the forefeet,
 // for one stride in four. A planted foot keeps the speed of the ground.
 {
  const float q=m.cycle*.25f,f=4*(q-fl(q)),hop=m.trot*sm(0,.5f,f)*(1-sm(1.5f,2,f))*b.ride,d=mix(m.duty,.30f,hop);
  m.sweep*=d/m.duty;m.duty=d;m.gallop=hop;
  b.bob+=hop*(.030f+.055f*m.wave(1,.80f))-.014f*go*(1-hop)*b.ride;b.pitch+=.15f*hop*m.wave(1,.12f);
 }
 // Four colours: orange, red, cream and dark, each a little its own.
 const U who=encounter::identity(a.id);const int kind=int(4*rand1(who*7+68)),shade=int(rand1(who+681)*3);
 static constexpr U flanks[]={0xe08a3e,0xb9502f,0xe2b06a,0x66432f},backs[]={0xfbe3b2,0xf6d6a4,0xfdf1d2,0xd9b27c};
 const V side=mix(rgb(flanks[kind])*(.95f+.05f*shade),rgb(0xb9502f),.25f*kit),cream=rgb(backs[kind]),deep=side*.66f,belly=mix(cream,side,.22f);
 const bool far=b.far;
 auto coat=[&](const Spot &s){
  const float n=b.near?blot(s.x,s.y,s.z,.05f,3):.5f,w=b.near?blot(s.x,s.y,s.z,.10f,U(who&63)):.42f;
  V c=mix(side,deep,.45f*edge(.45f,.75f,n));
  if(s.u<0){
   const float v=-s.u;c=mix(c,cream,.70f*edge(.45f,.62f,w));
   c=mix(c,cream,.9f*edge(.35f,.75f,s.top)*sm(.45f,.05f,v));
   return mix(c,belly,.7f*edge(-.2f,-.7f,s.top));
  }
  // Cream flames climb the flank from below, and the back is cream.
  c=mix(c,cream,.80f*edge(.43f,.58f,w)*edge(.31f,.25f,s.z)*edge(.95f,.8f,s.u));
  const V top=mix(cream,side,.38f*edge(.52f,.72f,n));
  c=mix(c,top,edge(.52f,.68f,s.top+.16f*(w-.5f)));
  return mix(c,belly,edge(.200f,.140f,s.z)*edge(1,.8f,s.u)+edge(.8f,1,s.u)*edge(-.2f,-.6f,s.top));
 };
 const int seen=crowdLOD;if(far)crowdLOD=2;
 const int rows=b.near?21:far?5:9;
 static constexpr BeardedDragonRow crest={.985f,.66f,-.16f,.72f,26,.0185f,.0190f,.80f,.80f};
 const float way=seed>.5f?1.f:-1.f,tips=way*mix(2.4f+3.0f*b.rest+.30f*sin1(T*.45f+own),1.1f,go)*mix(.5f,1,alive);
 const V lash=mix(cream,side,.35f),end1=mix(cream,rgb(0xffffff),.2f);
 const CrestedGeckoPelt pelt{b,coat,rows,tips,.030f*go*alive,b.near?&crest:nullptr,mix(1,.7f,kit),mix(cream,side,.12f),cream};
 const CrocodileSkin skin{b,Dye(&pelt,crestedGeckoSew),end,9,.34f,way*.5f,rows};
 {const bool close=b.close;b.close=false;hide(b,a.x,a.y,a.heading,a.id,Dye(&skin,crocodileSew));b.close=close;}
 crowdLOD=seen;
 auto limb=[&](const Spot &s,int,int j){
  const float w=.5f+.5f*sin1(s.u*24+own);
  const V c=mix(mix(side,deep,.35f*(1-w)),cream,.65f*edge(.55f,.95f,w)*edge(.18f,.3f,s.u)*edge(-.5f,.3f,s.top));
  return mix(c,belly,.6f*edge(-.1f,-.8f,s.side*j));
 };
 static constexpr LeopardGeckoFoot hind={{-.80f,-.24f,.24f,.72f,1.40f},{.72f,.92f,1,.97f,.80f},.104f,.0082f,1},fore={{-1.10f,-.54f,.0f,.54f,1.10f},{.80f,.95f,1,.95f,.80f},.092f,.0080f,1};
 {
  const bool close=b.close;b.close=false;if(far)crowdLOD=2;if(!b.near)b.legSides=3;
  const float rest=b.rest;b.rest=0;if(b.near)b.legSides=5;
  const V sole=mix(side,cream,.18f),pad=mix(cream,side,.18f);
  legs(b,coat,limb,[&](int i,int j,const Leg &l){
   const V X=axisX,Y=axisY;const float t=j*(i>0?.30f:.45f),c=cos1(t),s=sin1(t);
   axisX=X*c+Y*s;axisY=Y*c-X*s;
   leopardGeckoFoot(b,l.r[4]*1.1f,j,i>0?fore:hind,sole,pad);
   axisX=X;axisY=Y;
  });
  b.rest=rest;b.close=close;crowdLOD=seen;
 }
 // Every nine seconds or so it wipes an eye with its tongue.
 const bool sip=encounter::drinking;
 const float beat=T/9+seed,q=beat-fl(beat);
 const float calm=alive*(1-meal)*(1-.8f*go),lick=calm*sm(.02f,.065f,q)*(1-sm(.12f,.165f,q)),lap=meal>0?b.eat*sm(.1f,.9f,sin1(5.1f*T+own)):0;
 const float left=rand1(U(fl(beat))*31u+who*13u)>.5f?1.f:-1.f;
 const float gape=alive<1?.05f:.09f*b.eat+.12f*lick;
 b.headAngle-=.35f*gape*(1-b.eat);b.headYaw+=.07f*m.wave(1,.10f);
 {
  Head head(b);
  const float big=mix(1.06f,1.20f,kit);axisX=axisX*(big*(1-.06f*kit));axisY=axisY*big;axisZ=axisZ*big;b.k*=big;
  static constexpr Station upper[]={{-.125f,.000f,.056f,.050f,.045f},{-.070f,.007f,.104f,.066f,.046f},{-.01f,.011f,.134f,.072f,.048f},{.05f,.011f,.124f,.070f,.048f},{.11f,.005f,.093f,.056f,.042f},{.165f,-.003f,.068f,.043f,.034f},{.210f,-.009f,.050f,.033f,.027f},{.234f,-.013f,.028f,.019f,.017f}},
   lower[]={{-.125f,-.028f,.054f,.026f,.040f},{-.06f,-.036f,.106f,.026f,.048f},{.0f,-.038f,.127f,.022f,.044f},{.07f,-.040f,.106f,.014f,.033f},{.14f,-.040f,.073f,.010f,.023f},{.200f,-.038f,.047f,.008f,.016f},{.226f,-.036f,.024f,.006f,.010f}};
  const V lip=mix(cream,side,.14f),pink=rgb(0xe9949a),ink=rgb(0x2b1a17);
  auto top=[&](const Spot &s){
   V c=mix(side,deep,.35f*edge(.48f,.75f,b.near?blot(s.x,s.y,s.z,.035f,5):.5f));
   c=mix(c,cream,.85f*edge(.60f,.80f,s.top)*edge(.105f,-.015f,s.x));
   c=mix(c,lip,.9f*edge(-.10f,-.55f,s.top));
   return mix(c,pink*.6f,edge(-.88f,-.97f,s.top)*edge(-.02f,.05f,s.x));
  };
  auto under=[&](const Spot &s){return mix(lip,pink,edge(.72f,.92f,s.top));};
  // The crest runs on over the back of the skull.
  static constexpr BeardedDragonRow nape={.10f,.70f,.47f,.62f,7,.0130f,.027f,.6f,.85f};
  struct Top {CrestedGeckoPelt pelt;V line;} skull={{b,top,0,0,0,b.near?&nape:nullptr,1,lash,end1},mix(ink,side,.35f)};
  iguanaJaws(b,upper,8,lower,7,gape,{-.05f,0,-.03f},Dye(&skull,[](const void *o,bool,bool,bool,bool){
   const Top &q=*(const Top*)o;stitch(q.pelt.coat);
   if(!q.pelt.crest)return;
   crestedGeckoFringe(q.pelt.b,0,*q.pelt.crest,1,q.pelt.foot,q.pelt.tip);
   leopardGeckoSmile(.24f,-.80f,-.02f,.0042f,q.line);
  }),under);
  const V at={.080f,.084f,.040f};const float r=.046f*(1+.06f*kit),ahead=.36f;
  if(b.near){
   const float s=left;
   const V wipe[]={{.12f,0,-.030f},{.212f,s*.046f,-.022f},{.198f,s*.094f,.002f},{.155f,s*.132f,.030f},{.095f,s*.148f,.052f}},
    dip[]={{.12f,0,-.030f},{.20f,0,-.032f},{.235f,0,-.040f},{.26f,0,-.052f},{.275f,0,-.068f}};
   leopardGeckoTongue(meal>0?dip:wipe,meal>0?lap:lick,.019f,pink);
   for(int j=-1;j<=1;j+=2){
    oval(pos(-.058f,j*.106f,.004f),{.009f,.007f,.014f},mix(side,ink,.6f),6);
    oval(pos(.213f,j*.028f,.004f),{.0052f,.0042f,.0046f},ink,5);
   }
   // Lashes stand on the rim of the eye, the longest over its middle.
   Fans f(4);
   for(int j=-1;j<=1;j+=2)for(int i=0;i<8;i++){
    const V out=norm(norm(axisX)*ahead+norm(axisY)*(j*root(1-ahead*ahead)));
    // The socket closes the back of the eye.
    if(!i)oval(pos(at.x,j*at.y,at.z)-out*(b.k*r*.62f),{r*1.03f,r*1.0f,r*1.03f},mix(side,cream,.20f),8);
    const V up=norm(norm(axisZ)-out*dot(norm(axisZ),out)),fore1=norm(norm(axisX)-out*dot(norm(axisX),out));
    const float t=mix(.95f,-1.15f,i/7.f);const V d=up*cos1(t)+fore1*sin1(t);
    crocodileScale(f,pos(at.x,j*at.y,at.z)+(d*.99f+out*.48f)*(b.k*r),norm(d+out*.75f),norm(fore1*cos1(t)-up*sin1(t)),b.k*.0100f,b.k*.0075f,b.k*mix(.040f,.024f,sq(i/3.5f-1)),b.k*.008f,lash,end1);
   }
  }
  if(!far)leopardGeckoEye(b,at,b.near?r:.024f,kind==3?rgb(0xcfa75c):rgb(0xe3ab3f),mix(side,cream,.20f),ahead,.19f,false);
  b.k/=big;
 }
}
}
