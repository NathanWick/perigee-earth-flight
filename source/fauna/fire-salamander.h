#pragma once
#include "leopard-gecko.h"
// Fire salamander. Glossy black and plump, with grooves down its flanks, a
// broad round head, a round tail and short legs on soft toes: four in front,
// five behind. Its yellow is broken stripes on some and blotches on others,
// and no two are alike. Newts and other salamanders take their pelt from here.
namespace beasts {
// A patch with an uneven edge that lies on the skin in the sleeve. u and t as
// in beardedDragonOn, len and wide half its size in rig units, full the length
// of the part it lies on. parts is 1 for a small one, 2 for a large one.
struct FireSalamanderBlots {
 const Beast &b;int rows;V middle,rim;float lift=.0082f;Fans f{6};
 void lay(float u,float t,float len,float wide,float full,U seed,int parts){
  const CrocodilePlace o=beardedDragonOn(rows,u,t);const V d=o.p-beardedDragonOn(rows,u,t+PI).p;
  const float r=.5f*root(dot(d,d))/b.k,du=len/full,dt=mn(.72f,wide/mx(.004f,r)),own=TAU*rand1(seed),more=TAU*rand1(seed+1);
  for(int g=0;g<parts;g++){
   auto *k=f.add({o.p+o.n*(b.k*lift*1.5f),o.n,middle});
   for(int e=0;e<7;e++){
    const float a=TAU*float((e+6*g)%(6*parts))/(6*parts),w=1+.17f*sin1(2*a+own)+.16f*sin1(3*a+more);
    const CrocodilePlace q=beardedDragonOn(rows,u+du*w*cos1(a),t+dt*w*sin1(a));
    k[e]={q.p+q.n*(b.k*lift),q.n,rim};
   }
  }
 }
};
// Grooves on the flanks and the yellow of back and tail. stripes is 1 for two
// broken stripes, 0 for loose blotches. Give it as Dye(&pelt,fireSalamanderSew).
struct FireSalamanderPelt {const Beast &b;Dye coat;int rows;U seed;float stripes;V middle,rim;};
void fireSalamanderSew(const void *own,bool capA,bool capB,bool,bool){
 const FireSalamanderPelt &q=*(const FireSalamanderPelt*)own;const Beast &b=q.b;
 if(b.near)for(int r=q.rows+1;r<sleeve.n-6;r+=2){
  V c={};for(int i=0;i<sleeve.sides;i++)c=c+sleeve.p[r][i]*(1.f/sleeve.sides);
  for(int i=0;i<=sleeve.sides;i++)sleeve.p[r][i]=c+(sleeve.p[r][i]-c)*(1-.040f*ab(sleeve.at[r][i].side));
 }
 stitch(q.coat,capA,capB);
 if(b.far)return;
 FireSalamanderBlots blots{b,q.rows,q.middle,q.rim};
 const int n=b.near?13:7;
 for(int j=0;j<2;j++){
  for(int i=0;i<n;i++){
   const U s=q.seed+U(i*53+j*811);const float v=(i+.5f+.5f*(rand1(s)-.5f))/n,x=mix(.88f,-.80f,v);
   if(rand1(s+1)<.13f)continue;
   const float thin=x<0?mix(1,.55f,-x):sm(1.05f,.6f,x)*.5f+.5f,big=rand1(s+2),out=mix(mix(.10f,1.05f,rand1(s+3)),mix(.50f,.80f,rand1(s+3)),q.stripes);
   blots.lay(x,PI*.5f+(j?out:-out),mix(mix(.024f,.052f,big),mix(.040f,.082f,big),q.stripes)*mix(1,.8f,1-thin),mix(mix(.022f,.050f,big),mix(.021f,.036f,big),q.stripes)*thin,x<0?.78f:.86f,s+4,b.near?2:1);
  }
  if(b.near)for(int i=0;i<4;i++){
   const U s=q.seed+U(i*71+j*977+5000);const float t=mix(-.45f,.20f,rand1(s)),r=mix(.012f,.026f,rand1(s+1));
   blots.lay(mix(.15f,.60f,(i+rand1(s+2))/4),j?PI-t:t,r*1.2f,r,.86f,s+3,1);
  }
 }
}
void draw78(const Call &a){
 const U id=encounter::identity(a.id);const float kit=1-sm(.10f,.34f,a.self.age);const bool male=a.self.male();
 const float plump=mix(male?.94f:1.07f,.88f,kit),tone=rand1(id+781),stripes=sm(.35f,.60f,rand1(id+782));
 Station body[]={
  {-.36f,.198f,.066f,.066f,.064f},{-.27f,.212f,.096f,.106f,.104f},{-.10f,.222f,.134f,.124f,.152f},{.07f,.224f,.134f,.123f,.152f},{.20f,.228f,.114f,.108f,.128f},
  {.29f,.238f,.092f,.088f,.090f},{.36f,.248f,.101f,.080f,.082f},{.42f,.256f,.114f,.074f,.082f}};
 for(int i=1;i<5;i++){body[i].w*=plump;body[i].down*=mix(1,plump,.6f);}
 // Round and thick, with a blunt tip. A male has a swelling at its root.
 const float vent=male?.010f*(1-kit):0;
 Station end[]={{0,.198f,.066f,.066f,.064f},{.08f,.180f,.062f+vent,.060f,.060f+vent},{.24f,.128f,.057f,.056f,.055f},{.42f,.080f,.047f,.047f,.046f},{.60f,.048f,.034f,.034f,.034f},{.73f,.028f,.021f,.021f,.021f},{.80f,.018f,.008f,.008f,.008f}};
 Plan plan={body,5,8,
  {-.245f,.080f,.190f,.140f,.128f,.034f,.10f,{.052f,.039f,.030f,.024f,.026f},1.15f,.195f,.90f},
  {.205f,.082f,.198f,.128f,.124f,.034f,0,{.046f,.036f,.028f,.023f,.025f},1.12f,.175f,.90f},
  Way::Scurry,.1f,.10f,.25f,.80f,.05f,.13f};
 Beast b=begin(78,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 // At rest it lies flat, chin on the ground and feet out at the sides.
 plan.hind.splay+=.125f*b.rest;plan.fore.splay+=.125f*b.rest;plan.hind.sprawl-=.75f*b.rest;plan.fore.sprawl-=.75f*b.rest;plan.hind.z-=.045f*b.rest;plan.fore.z-=.045f*b.rest;
 body[5].z-=.020f*b.rest;body[6].z-=.050f*b.rest;body[7].z-=.075f*b.rest;
 const float own=TAU*b.idle.seed,go=b.move.go,alive=foldBody>0?0.f:1.f;const bool far=b.far;
 b.bob-=.010f*go*b.ride;
 const V ink=rgb(0x101118),gloss=mix(rgb(0x464e64),rgb(0x535d77),kit),sun1=mix(rgb(0xffd21a),rgb(0xffb916),tone),rim=sun1*.93f;
 // The black shines along the shoulders of the back, and is duller below.
 auto shine=[&](const Spot &s){return mix(mix(ink,gloss,.75f*edge(.25f,.80f,s.top)*edge(1.06f,.88f,s.top)),rgb(0x23242d),edge(-.3f,-.9f,s.top));};
 auto coat=[&](const Spot &s){
  const V c=shine(s);
  return far?mix(c,sun1,edge(.2f,.75f,s.top)*(.52f+.30f*sin1(s.x*19+(s.side>0?own:2*own)))):c;
 };
 const int seen=crowdLOD;if(far)crowdLOD=2;
 const int rows=b.near?15:far?4:7;
 const FireSalamanderPelt pelt{b,coat,rows,id,stripes,sun1,rim};
 const CrocodileSkin skin{b,Dye(&pelt,fireSalamanderSew),end,7,a.swimming?.85f:.50f,1.9f*(b.idle.seed-.5f),rows};
 {const bool close=b.close;b.close=false;hide(b,a.x,a.y,a.heading,a.id,Dye(&skin,crocodileSew));b.close=close;}
 crowdLOD=seen;
 bool done=false;
 auto limb=[&](const Spot &s,int i,int j){
  // The skin of the leg is ready at its first corner: its patches go on now.
  if(s.u>.2f)done=false;
  else if(!done&&b.near){
   done=true;FireSalamanderBlots blots{b,0,sun1,rim,.0062f};const U own=id+U(40*i+9*j+900);const float t=j>0?0:PI;
   blots.lay(.25f+.08f*rand1(own),t+.5f*(rand1(own+1)-.5f),.030f,.024f,.30f,own+2,2);
   if(rand1(own+5)>.4f)blots.lay(.68f,t+.8f*(rand1(own+6)-.5f),.018f,.014f,.30f,own+7,1);
  }
  return mix(ink,gloss,.42f*edge(-.1f,.9f,s.side*j));
 };
 // The first toe in front has no length: it has four there.
 static constexpr LeopardGeckoFoot hind={{-.62f,-.22f,.12f,.46f,.95f},{.60f,.86f,1,.94f,.66f},.092f,.0095f,.30f},fore={{0,-.55f,-.10f,.35f,.80f},{.05f,.80f,1,.95f,.68f},.080f,.0095f,.30f};
 {
  const bool close=b.close;b.close=false;if(far)crowdLOD=2;if(!b.near)b.legSides=3;
  const float rest=b.rest;b.rest=0;if(b.near)b.legSides=6;
  const V sole=mix(ink,gloss,.35f);
  legs(b,shine,limb,[&](int i,int j,const Leg &l){
   const V X=axisX,Y=axisY;const float t=j*(i>0?.20f:.35f),c=cos1(t),s=sin1(t);
   axisX=X*c+Y*s;axisY=Y*c-X*s;
   leopardGeckoFoot(b,l.r[4]*1.05f,j,i>0?fore:hind,sole,mix(sole,gloss,.6f));
   axisX=X;axisY=Y;
  });
  b.rest=rest;b.close=close;crowdLOD=seen;
 }
 // Its throat beats while it sits. A bite is a flick of the tongue, then a
 // gulp that pulls the eyes in.
 const bool sip=encounter::drinking;const float bite=T*.62f+b.idle.seed,q=bite-fl(bite),eat=sip?0:b.eat*alive;
 const float flick=eat*sm(.05f,.20f,q)*(1-sm(.24f,.42f,q)),gulp=eat*sm(.46f,.58f,q)*(1-sm(.66f,.86f,q));
 const float beat=alive*((1-go)*(.5f+.5f*sin1(T*8.6f+own))*(.6f+.4f*sin1(T*.7f+own)));
 const float gape=alive<1?.04f:.30f*flick+.05f*(sip?b.eat:0);
 b.headAngle-=.3f*gape*(1-b.eat);b.headYaw+=.13f*b.move.wave(1,.08f);
 {
  Head head(b);
  const float big=mix(male?1.03f:1.f,1.18f,kit);axisX=axisX*(big*.83f);axisY=axisY*big;axisZ=axisZ*big;b.k*=big;
  static constexpr Station upper[]={{-.125f,.000f,.070f,.054f,.046f},{-.065f,.006f,.116f,.067f,.048f},{.00f,.010f,.131f,.071f,.048f},{.06f,.010f,.124f,.068f,.047f},{.12f,.006f,.114f,.060f,.042f},{.175f,.001f,.099f,.050f,.037f},{.216f,-.005f,.077f,.038f,.030f},{.238f,-.010f,.046f,.024f,.020f}};
  Station lower[]={{-.125f,-.026f,.070f,.026f,.046f},{-.05f,-.034f,.116f,.026f,.048f},{.02f,-.038f,.124f,.022f,.042f},{.09f,-.040f,.110f,.014f,.034f},{.155f,-.040f,.096f,.010f,.026f},{.205f,-.038f,.074f,.008f,.019f},{.231f,-.036f,.042f,.006f,.011f}};
  static constexpr float bag[]={.8f,1,.8f,.35f,0,0,0};
  for(int i=0;i<7;i++){lower[i].down+=bag[i]*(.011f*beat+.022f*gulp);lower[i].w+=.010f*bag[i]*gulp;}
  const V pink=rgb(0xe08a92);
  auto top=[&](const Spot &s){return mix(mix(ink,gloss,.62f*edge(.0f,.85f,s.top)),pink*.55f,edge(-.88f,-.97f,s.top)*edge(-.02f,.05f,s.x));};
  auto under=[&](const Spot &s){return mix(mix(rgb(0x23242d),gloss,.3f*edge(-.6f,.1f,s.top)),pink,edge(.86f,.97f,s.top));};
  struct Top {const Beast &b;Dye paint;V middle,rim,lip;U seed;} skull={b,top,sun1,rim,mix(gloss,rgb(0x9aa3b8),.35f),id};
  iguanaJaws(b,upper,8,lower,7,gape,{-.05f,0,-.03f},Dye(&skull,[](const void *o,bool x,bool y,bool,bool){
   const Top &q=*(const Top*)o;stitch(q.paint,x,y);if(q.b.far)return;
   // Yellow glands behind the eyes, and yellow brows.
   {FireSalamanderBlots blots{q.b,0,q.middle,q.rim};
   for(int j=0;j<2;j++){
    const float t=.66f+.12f*rand1(q.seed+j+30);
    blots.lay(.27f,j?PI-t:t,.062f,.034f,.40f,q.seed+j+31,q.b.near?2:1);
    if(q.b.near)blots.lay(.60f,j?PI-1.18f:1.18f,.034f,.017f,.40f,q.seed+j+33,1);
   }}
   if(q.b.near)leopardGeckoSmile(.26f,-.72f,-.08f,.0042f,q.lip);
  }),under);
  if(b.near){
   static const float way[][2]={{.12f,-.030f},{.21f,-.030f},{.255f,-.036f},{.285f,-.044f},{.310f,-.054f}};
   V path[5];for(int i=0;i<5;i++)path[i]={way[i][0],0,way[i][1]};
   leopardGeckoTongue(path,flick,.024f,pink);
   for(int j=-1;j<=1;j+=2)oval(pos(.222f,j*.034f,.004f),{.005f,.005f,.0045f},rgb(0x07070b),5);
   b.idle.blink=mn(b.idle.blink,1-.8f*gulp);
  }
  if(!far)leopardGeckoEye(b,{.088f,.092f,.040f-.008f*gulp},b.near?.040f*(1+.10f*kit):.022f,rgb(0x33241e),mix(ink,gloss,.8f),.42f,.60f);
  b.k/=big;
 }
}
}
