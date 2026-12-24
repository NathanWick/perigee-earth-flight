#pragma once
#include "bison.h"
#include "giraffe.h"
// Alpaca. A small camel in a deep soft fleece: a round body, an upright woolly
// neck, a short face under a mop of wool, spear-shaped ears, two-toed feet.
// Each one is white, cream, fawn or light brown.
namespace beasts {
// Raises the skin in the sleeve into soft lumps of wool. rows is the length of
// a lump in rings, cols how many go round. Each place keeps its own height,
// from 0 in a crease to 1, in Spot::y for the paint.
void alpacaFluff(const Beast &b,float rows,int cols,U seed,float (*deep)(const Spot&)){
 const int S=sleeve.sides;const V shake=axisZ*(.35f*b.move.wave(2,.35f)*(b.move.trot+b.move.gallop));
 for(int r=0;r<sleeve.n;r++){
  V c={};for(int i=0;i<S;i++)c=c+sleeve.p[r][i]*(1.f/S);
  for(int i=0;i<=S;i++){
   Spot &s=sleeve.at[r][i];
   if(b.far){s.y=.85f;continue;}
   const float u=r/rows,v=float(i%S)*cols/S;const int m=int(fl(u));float near=1;
   for(int e=m-1;e<=m+1;e++){
    const float w=v-.5f*(e&1);const int n=int(fl(w));
    for(int g=n-1;g<=n+1;g++){
     const U h=hash(seed+U((e+2)*41+(g+cols)%cols)*2654435u);
     near=mn(near,sq(u-e-.25f-.5f*rand1(h))+sq(w-g-.25f-.5f*rand1(h^0x35u)));
    }
   }
   // Crimp: every small tuft stands a little higher or lower.
   s.y=sat(1-1.15f*near+.42f*(rand1(hash(seed+U(r*67+i%S)*7919u))-.5f));
   const float d=deep(s)*(s.y-.55f);
   sleeve.p[r][i]=sleeve.p[r][i]+norm(sleeve.p[r][i]-c)*(d*b.k)+shake*d;
  }
 }
}
// A coat for hide, shell and tail that grows this wool. body lays finer rings
// along trunk and neck than hide does.
struct AlpacaFleece {
 const Beast &b;Dye coat;float rows;int cols;float (*deep)(const Spot&);bool body=false;
 void sew(bool capA,bool capB)const{
  if(body&&!crowdLOD){
   const RedDeerSkin skin(b);const float full=skin.at[skin.n-1];
   const int n=b.close?34:b.near?31:b.far?12:28;
   open(b.close?20:b.near?16:b.far?8:15);
   for(int i=0;i<=n;i++){
    const float t=float(i)/n;const auto p=skin(t);
    ring(p.centre,p.side*b.k,p.up*b.k,p.w,p.high,p.low,{t,curve(skin.X,skin.at,skin.n,t*full),0,curve(skin.Z,skin.at,skin.n,t*full),0,0},p.flat);
   }
   alpacaFluff(b,n/13.f,cols,7,deep);
  }else alpacaFluff(b,rows,cols,3,deep);
  stitch(coat,capA,capB);
 }
 operator Dye()const{return {this,[](const void *o,bool p,bool q,bool,bool){((const AlpacaFleece*)o)->sew(p,q);}};}
};
// Two soft toes side by side, each with a nail in front.
void alpacaFoot(const Beast &b,const Leg &l,V fur,V nail){
 if(!b.near){hoof(b,l,true,mix(fur,nail,.4f),fur);return;}
 const float r=l.r[4];const V o=origin,Y=axisY;
 for(int j=-1;j<=1;j+=2){
  // The toes spread a little.
  origin=o+Y*(j*.56f*r);
  const Station toe[]={{-.95f*r,.55f*r,.40f*r,.42f*r,.54f*r},{-.1f*r,.74f*r,.60f*r,.80f*r,.73f*r},{1.0f*r,.52f*r,.54f*r,.52f*r,.51f*r},{1.65f*r,.40f*r,.40f*r,.32f*r,.39f*r}};
  shell(b,toe,4,[&](const Spot &s){return mix(fur,nail,.8f*edge(-.5f,-.9f,s.top));},3,6);
  rod(pos(1.40f*r,0,.55f*r),pos(2.0f*r,j*.05f*r,.18f*r),b.k*.36f*r,b.k*.18f*r,nail,4);
 }
 origin=o;
}
void draw119(const Call &a){
 const bool cria=a.self.young(),male=a.self.male()&&!cria;
 const U who=encounter::identity(a.id);
 Station body[]={
  // x, z, half width, up, down
  {-.510f,.745f,.090f,.100f,.150f},{-.450f,.755f,.172f,.170f,.225f},{-.300f,.755f,.226f,.218f,.245f},{-.090f,.750f,.250f,.238f,.262f},
  {.120f,.750f,.248f,.238f,.268f},{.280f,.775f,.218f,.215f,.265f},{.395f,.840f,.160f,.185f,.225f},
  // neck
  {.462f,.965f,.130f,.145f,.165f},{.502f,1.080f,.115f,.122f,.138f},{.530f,1.190f,.107f,.112f,.121f},{.550f,1.285f,.102f,.106f,.111f},{.566f,1.365f,.096f,.100f,.098f}};
 if(cria)for(int i=0;i<12;i++){
  // Its first coat is short, so it looks slim and long in the leg.
  Station &s=body[i];s.w*=.80f;s.down*=.76f;if(i<7)s.x*=.88f;else{s.x-=.05f;s.up*=.82f;}
 }
 if(male)for(int i=6;i<12;i++){body[i].w*=1.07f;body[i].down*=1.08f;}
 // With its head down the wool over the withers lies flatter,
 const float low=foldBody>0?0:bonds::active?sat(bonds::active[11]):feeding;
 // and the neck starts further down, in line with the back.
 for(int i=6;i<12;i++){
  body[i].z-=.080f*low;
  if(i>6){body[i].z-=.045f*low;body[i].x+=.030f*low;}
  if(i<9){body[i].up*=1-.18f*low;body[i].down*=1-.24f*low;}
 }
 Plan plan={body,7,12,
  // joint x, y, z, three bones, lean, half widths, depth
  {-.285f,.112f,.73f,.275f,.27f,.225f,.10f,{.112f,.086f,.057f,.030f,.032f},1.25f},
  {.235f,.108f,.71f,.265f,.255f,.21f,.0f,{.104f,.080f,.060f,.030f,.032f},1.25f},
  Way::Pace,.30f,.20f,.265f,1.22f,.12f};
 Leg *both[]={&plan.hind,&plan.fore};
 for(Leg *l:both){
  if(cria){l->x*=.88f;l->y*=.80f;for(int i=0;i<3;i++)l->r[i]*=.74f;}
  if(!foldBody&&resting>0){
   // It rests with its legs folded right under the fleece.
   const float r=resting;l->upper-=.08f*r;l->middle-=.07f*r;l->cannon-=.05f*r;l->sprawl=-.34f*r;l->y-=.03f*r;l->x-=(l==&plan.fore?.09f:-.03f)*r;
  }
 }
 Beast b=begin(119,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 // White, cream, fawn, light brown.
 static constexpr U Wool[]={0xf3ede2,0xe9d6b4,0xcb9c68,0xa87750},Face[]={0xefe4d6,0xe6d0ac,0xc8986a,0x9d6d49},Skin[]={0x8c7468,0x6e5648,0x4b3730,0x3a2b27};
 const int kind=hash(who^0x77u)&3;
 const V wool=rgb(Wool[kind])*(.96f+.07f*rand1(who^0x1du)),face=rgb(Face[kind]),skin=rgb(Skin[kind]),pale=mix(wool,rgb(0xfff6e6),.45f),ink=rgb(0x231b1a);
 // Creases are deeper in colour, the tips of the wool are bleached.
 auto coat=[&](const Spot &s){
  const float h=sat(s.y);
  V c=mix(wool*V{.83f,.79f,.73f},mix(wool,pale,.5f),edge(.35f,.95f,h));
  c=mix(c,pale,.35f*edge(-.5f,-.95f,s.top));
  return c*(.95f+.10f*blot(s.x,s.side*.2f,s.z,.05f,who&7));
 };
 hide(b,a.x,a.y,a.heading,a.id,AlpacaFleece{b,coat,2,10,[](const Spot &s){return .058f*sm(0,.07f,s.u)*mix(1,.62f,sm(.55f,.72f,s.u));},true});
 plan.fore.upper-=.5f*b.dip;plan.fore.middle-=.3f*b.dip;
 if(b.close)b.legSides=9;
 int drawn=0;
 legs(b,coat,[&](const Spot &s,int i,int j){
  // The first colour of a leg is asked for when its upper rings are ready.
  const int leg=1<<((i+1)+(j+1)/2);
  if(!(drawn&leg)){drawn|=leg;alpacaFluff(b,b.close?2.f:1.4f,5,U(leg)*911u,[](const Spot &q){return .042f*sm(.10f,.24f,q.u)*sm(.68f,.56f,q.u);});}
  // Short smooth hair below knee and hock.
  Spot q=s;q.y=mix(s.y,.5f,edge(.48f,.62f,s.u));
  return mix(coat(q),face*.96f,edge(.62f,.80f,s.u));
 },[&](int,int,const Leg &l){alpacaFoot(b,l,face*.90f,skin*.8f);});
 {
  Tail t={cria?.13f:.18f,-.75f,-.75f,.050f,.056f,.40f,.14f,1.7f};
  t.rise+=1.2f*b.move.gallop;
  Beast plain=b;plain.close=false;
  tail(plain,t,AlpacaFleece{b,coat,2,3,[](const Spot&){return .030f;}});
 }
 {
  // Standing at ease it lifts its chin to hum, and tips its head.
  const float calm=(1-b.move.go)*(1-b.eat)*(1-b.rest*.5f)*(foldBody>0?0:1),slow=sin1(.43f*T+TAU*b.idle.seed);
  const float hum=calm*sm(.45f,1,ab(slow)),tip=.24f*hum*(slow>0?1:-1);
  b.headAngle-=.10f*hum+.012f*hum*sin1(9*T);
  Head head(b);
  const V Y=axisY,Z=axisZ;axisY=Y*cos1(tip)+Z*sin1(tip);axisZ=Z*cos1(tip)-Y*sin1(tip);
  // A large head for its size.
  const float k=b.k,big=cria?1.06f:1.13f;b.k*=big;axisX=axisX*big;axisY=axisY*big;axisZ=axisZ*big;
  // Woolly cheeks, then a short smooth muzzle.
  Station skull[]={{-.085f,-.005f,.066f,.066f,.074f},{-.020f,.012f,.096f,.088f,.100f},{.045f,.012f,.096f,.080f,.098f},{.100f,-.004f,.074f,.060f,.080f},{.145f,-.018f,.058f,.048f,.062f},{.190f,-.026f,.053f,.043f,.053f},{.220f,-.029f,.044f,.035f,.043f}};
  if(cria)for(Station &s:skull){s.w*=.95f;if(s.x>.06f)s.x=.06f+(s.x-.06f)*.88f;}
  const float lip=skull[6].x;
  shell(b,skull,7,AlpacaFleece{b,[&](const Spot &s){
   V c=mix(coat(s),face,edge(.03f,.10f,s.x));
   c=mix(c,pale,.5f*edge(.09f,.16f,s.x)*edge(.4f,-.5f,s.top));
   return mix(c,skin,.75f*edge(lip-.045f,lip-.005f,s.x)*edge(-.8f,.1f,s.top));
  },3,7,[](const Spot &s){return .034f*sm(.07f,-.02f,s.x);}},12,13);
  almond(b,{.074f,.070f,.018f},cria?.031f:.029f,rgb(0x3a2115),mix(face,skin,.25f),.34f,.60f,.10f);
  giraffeLashes(b,.074f,.070f,.018f,.027f,.30f);
  if(b.near)for(int j=-1;j<=1;j+=2)oval(pos(lip+.004f,j*.020f,-.016f),{.010f,.0095f,.0055f},ink,6);
  // The split upper lip and the mouth.
  line(b,{lip+.016f,.001f,-.026f},{lip+.010f,.001f,-.052f},.0024f,ink);
  line(b,{lip+.015f,.002f,-.049f},{lip,.041f,-.049f},.0026f,ink);line(b,{lip,.041f,-.049f},{lip-.024f,.050f,-.049f},.0026f,ink);line(b,{lip-.024f,.050f,-.049f},{lip-.070f,.058f,-.044f},.0024f,mix(skin,ink,.4f));
  ear(b,{-.030f,.062f,.075f},{-.045f,.098f,.252f},.036f,mix(wool,face,.6f),mix(pale,rgb(0xd9a594),.45f),0,.35f,.55f);
  // The topknot.
  const float g=cria?.72f:male?1.08f:1;
  Station mop[]={{-.095f,.050f,.040f,.036f,.040f},{-.045f,.070f,.074f*g,.074f*g,.040f},{.020f,.078f,.080f*g,.080f*g,.040f},{.075f,.072f,.066f*g,.060f*g,.040f},{.112f,.058f,.040f*g,.034f*g,.036f}};
  shell(b,mop,5,AlpacaFleece{b,coat,3,6,[](const Spot&){return .044f;}},10,12);
  if(b.near)for(int i=0;i<(b.close?9:5);i++){
   const float v=(i/(b.close?8.f:4.f)-.5f)*2;const int r=i&1;
   bisonTuft(pos(.066f+.016f*r-.034f*v*v,v*.062f,.104f-.024f*v*v-.008f*r),axisX+axisY*(v*.4f),axisX*.35f-axisZ+axisY*(v*.35f),(.078f+.010f*r)*g,.036f,mix(wool,pale,.25f+.35f*r));
  }
  b.k=k;
 }
 sexed(b,-.34f,.56f,.5f,face);
}
}
