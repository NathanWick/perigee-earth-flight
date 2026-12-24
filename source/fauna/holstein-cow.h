#pragma once
// Holstein cow. A tall, angular dairy frame with a straight back, hip bones
// that show and a deep belly, in black patches cut cleanly into white.
#include "zebra.h"
namespace beasts {
// One coat for trunk, legs and head. It shapes the bones under the skin, then
// cuts every face that the edge of a patch runs through, so edges stay sharp.
struct HolsteinSkin {
 const Beast *b;int part;     // 0 trunk and neck, 1 leg, 2 head.
 U who;float bony,wrap,chew,face; // face scales the length of the head.
 V black,white,pink;
 // Above 0 is black. It reads only the resting body, never a breath.
 float patch(const Spot &s)const{
  const float r=rand1(who^0x71u);
  if(part==2){
   // A blaze down the middle that widens over the muzzle. Some faces are paler.
   const float x=s.x/face,n=blot(s.x,s.y,s.z,.07f,who%89)-.5f;
   const float blaze=.020f+.022f*r+.050f*sm(.19f,.33f,x)+.014f*sm(.13f,.02f,x)-.05f*sm(.02f,-.05f,x);
   return ab(s.y)+.10f*sat(-s.top)-blaze+.075f*n;
  }
  const Spot q=part?onTrunk(*b,s):s;
  float f=blot(q.x,q.side*.24f,q.top*.30f,.27f,who%97)-.545f+.10f*r;
  f+=.16f*sm(.48f,.80f,q.x)-.20f*sm(-.50f,-.95f,q.top)*sm(.75f,.5f,q.x);
  return part?f-.45f*sm(.66f,.40f,s.z+.10f*(r-.5f)):f;
 }
 V colour(const Spot &s,bool dark)const{
  V c=dark?black*(1+.16f*sat(s.top)):mix(white,pink,part==1?0:.16f*edge(-.55f,-1.f,s.top));
  if(part==2)c=mix(c,pink,edge(.335f,.362f,s.x/face)*(1-.25f*sat(s.top)));
  // Dark between the toes.
  if(part==1&&!b->far)c=mix(c,rgb(0x57493f),edge(.075f,.045f,s.z));
  return c;
 }
 void shape()const{
  const float k=root(dot(axisZ,axisZ));
  for(int r=0;r<sleeve.n;r++){
   V c={};for(int i=0;i<sleeve.sides;i++)c=c+sleeve.p[r][i];c=c*(1.f/sleeve.sides);
   for(int i=0;i<=sleeve.sides;i++){
    const Spot &s=sleeve.at[r][i];V &p=sleeve.p[r][i];
    if(part==2){
     // The jaw goes round sideways when it chews the cud.
     const float jaw=sm(-.15f,-.6f,s.top)*sm(.04f,.22f,s.x);
     p=p+axisY*(chew*.013f*jaw)-axisZ*(ab(chew)*.007f*jaw);continue;
    }
    auto bump=[&](float x,float t,float w,float h){return mx(0,1-sq((s.x-x)/w)-sq((s.top-t)/h));};
    // Hip bones, pin bones, the hollow of the flank, the spine.
    float d=bony*(.048f*bump(-.36f*wrap,.66f,.11f,.27f)+.034f*bump(-.60f*wrap,.72f,.07f,.35f)-.034f*bump(-.19f*wrap,.62f,.13f,.42f)+.010f*sm(.93f,1,s.top)*sm(.55f,.05f,s.x));
    // The dewlap is a fold of the same skin, from the throat to the brisket.
    const float fold=sm(-.80f,-.98f,s.top)*sm(.34f,.50f,s.x)*sm(.93f,.72f,s.x)*(1-.8f*b->eat);
    d+=.050f*fold*wrap;
    p=p+norm(p-c)*(d*k)+axisY*(.022f*fold*b->move.wave(1,.1f));
   }
  }
 }
 operator Dye()const{return {this,[](const void *o,bool a,bool b,bool c,bool d){((const HolsteinSkin*)o)->sew(a,b,c,d);}};}
 ONE_COPY void sew(bool capA,bool capB,bool ghostA,bool ghostB)const{
  if(part!=1)shape();
  const int N=sleeve.n,S=sleeve.sides;if(N<2)return;
  struct Place {V p,n;Spot s;float f;Corner c;};
  static Place row[2][sidesMost];
  auto finish=[&](Place &q){
   q.f=patch(q.s);
   if(crowdLOD>1&&part==1){const float e=edge(-.04f,.04f,q.f);q.c=bead(q.p,sheen(q.n,mix(colour(q.s,false),colour(q.s,true),e)),q.n);q.f=1;}
   else q.c=bead(q.p,sheen(q.n,colour(q.s,q.f>0)),q.n);
  };
  auto tri=[&](const Place &a,const Place &b,const Place &c){
   const bool x=a.f>0,y=b.f>0,z=c.f>0;
   if(x==y&&y==z){soft(a.c,b.c,c.c);return;}
   const Place &o=y==z?a:x==z?b:c,&p=y==z?b:x==z?c:a,&q=y==z?c:x==z?a:b;
   Corner m[2],n[2];
   for(int e=0;e<2;e++){
    const Place &w=e?q:p;const float t=o.f/(o.f-w.f);const V at=mix(o.p,w.p,t),up=norm(mix(o.n,w.n,t));
    m[e]=bead(at,sheen(up,colour(o.s,o.f>0)),up);n[e]=bead(at,sheen(up,colour(w.s,w.f>0)),up);
   }
   soft(o.c,m[0],m[1]);soft(n[0],p.c,q.c);soft(n[0],q.c,n[1]);
  };
  auto centre=[&](int r){V c={};for(int i=0;i<S;i++)c=c+sleeve.p[r][i];return c*(1.f/S);};
  auto swell=[&](int r,int in){
   const V c=centre(r),d=c-centre(in),e=sleeve.p[r][0]-c;const float l=root(mx(1e-12f,dot(d,d)));
   return c+d*(mn(1.2f,.42f*root(dot(e,e))/l));
  };
  const V tipA=swell(0,1),tipB=swell(N-1,N-2);
  for(int r=0;r<N;r++){
   Place *now=row[r&1],*old=row[!(r&1)];
   for(int i=0;i<=S;i++){
    const V round=sleeve.p[r][(i+1)%S]-sleeve.p[r][(i+S-1)%S];
    const V along=(r<N-1?sleeve.p[r+1][i%S]:capB?tipB:sleeve.p[r][i%S])-(r?sleeve.p[r-1][i%S]:capA?tipA:sleeve.p[r][i%S]);
    V n=norm(cross(along,round)*-1.f);
    if(sleeve.share[r]>0)n=norm(mix(n,sleeve.under[r][i],sleeve.share[r]));
    now[i].p=sleeve.p[r][i];now[i].n=n;now[i].s=sleeve.at[r][i%S];finish(now[i]);
   }
   if(r>int(ghostA)&&r<N-int(ghostB))for(int i=0;i<S;i++){tri(old[i],old[i+1],now[i]);tri(old[i+1],now[i+1],now[i]);}
   if((!r&&capA)||(r==N-1&&capB)){
    Place t;t.p=r?tipB:tipA;t.n=norm(t.p-centre(r?N-2:1));t.s=now[0].s;
    t.s.y=(t.s.y+now[S/2].s.y)*.5f;t.s.z=(t.s.z+now[S/2].s.z)*.5f;t.s.side=t.s.top=0;finish(t);
    for(int i=0;i<S;i++)if(r)tri(now[i],now[i+1],t);else tri(t,now[i+1],now[i]);
   }
  }
 }
};
void draw117(const Call &a){
 const bool calf=a.self.young(),bull=a.self.male()&&!calf;
 const float grown=calf?0:sm(.35f,.9f,a.self.grown);
 Station body[]={
  // x, z, half width, up, down
  {-.665f,.92f,.062f,.090f,.140f},{-.605f,.91f,.140f,.175f,.215f},{-.44f,.89f,.202f,.232f,.300f},{-.20f,.86f,.242f,.262f,.368f},
  {.05f,.85f,.254f,.272f,.360f},{.27f,.86f,.212f,.264f,.335f},{.43f,.87f,.160f,.256f,.300f},
  // neck
  {.60f,.940f,.108f,.192f,.215f},{.77f,1.030f,.084f,.125f,.150f},{.905f,1.105f,.077f,.094f,.110f}};
 const float shrt=calf?.86f:1;
 for(int i=0;i<10;i++){
  Station &s=body[i];s.x*=shrt;
  if(calf){s.w*=i>6?.92f:.80f;s.down*=i>6?.86f:.74f;if(i>5)s.up*=1.06f;}
  if(bull){const float f=sm(.1f,.5f,s.x);s.w*=1.04f+.36f*f;s.down*=mix(.93f,1.12f,f);s.up*=i>6?1.38f:1+.05f*f;}
 }
 const float slim=calf?1.12f:1,thick=bull?1.12f:1,narrow=calf?.86f:1;
 const Plan plan={body,7,10,
  // joint x, y, z, three bones, lean, half widths, depth
  {-.45f*shrt,.112f*narrow,.87f,.28f,.325f,.35f,.13f,{.106f*thick,.070f*thick,.043f*slim,.029f*slim,.036f*slim},1.75f},
  {.315f*shrt,.108f*narrow,.80f,.245f,.295f,.287f,.0f,{.104f*thick,.070f*thick,.044f*slim,.029f*slim,.037f*slim},1.80f},
  Way::Hoof,.30f,.62f,calf?.33f:.39f,1.28f,.32f};
 Beast b=begin(117,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 const U who=encounter::identity(a.id);
 // It chews the cud while it stands or lies, with a pause to swallow.
 const float time=T*4.6f+TAU*b.idle.seed,cud=(1-b.move.go)*(foldBody>0?0:1)*sm(-.75f,-.35f,sin1(T*.31f+TAU*b.idle.seed));
 const V pink=rgb(calf?0xd6a29a:0xc4988f),dark=rgb(0x262329);
 HolsteinSkin coat{&b,0,who,bull?.45f:calf?.6f:1.f,shrt,0,calf?.88f:1.05f,dark,rgb(0xf3eee5),pink};
 hide(b,a.x,a.y,a.heading,a.id,coat);
 b.legSides=int(mn(7,b.legSides));
 HolsteinSkin limb=coat;limb.part=1;
 zebraLegs(b,[&](int,int){return limb;},[&](int,int,const Leg &l){Beast c=b;c.close=false;hoof(c,l,true,rgb(0x57493f),rgb(0xcdb9a8));});
 // The udder hangs between the thighs and swings a little with the steps.
 if(!a.self.male()&&grown>.5f&&!b.far){
  const V o=origin;origin=trunk(b,-.30f,.60f)-axisX*-.30f-axisZ*.60f+axisY*(.012f*b.move.wave(1,.15f));
  const float g=grown,flat=1-.45f*b.rest;
  const Station bag[]={{-.475f,.63f,.045f,.05f,.05f},{-.43f,.60f,.112f,.08f,.145f*g},{-.33f,.58f,.132f,.08f,.170f*g*flat},{-.22f,.575f,.114f,.08f,.135f*g*flat},{-.12f,.575f,.060f,.05f,.050f}};
  const V skin=rgb(0xdfaaa0);
  shell(b,bag,5,[&](const Spot &s){return mix(skin,rgb(0xe9c8bb),edge(-.2f,.3f,s.top))*(1-.10f*edge(.25f,0,ab(s.side))*edge(-.4f,-.9f,s.top));},6,10);
  if(b.near&&b.rest<.3f)for(int j=-1;j<=1;j+=2)for(int i=0;i<2;i++){
   const V t=pos(-.40f+.15f*i,j*.062f,.480f-.035f*g+.022f*i);
   const V c[]={t,t-axisZ*.052f+axisY*(j*.004f)};const float w[]={.018f,.010f};
   hose(c,w,2,[&](const Spot &s){return skin*(.96f-.10f*s.u);},5);
  }
  origin=o;
 }
 {
  // A thin tail that hangs, and now and then swats at a fly.
  const float swat=sm(.55f,.95f,sin1(T*.53f+TAU*b.idle.seed*3))*(1-b.move.gallop)*(1-b.rest)*(foldBody>0?0:1);
  Tail t={calf?.52f:.66f,-1.02f,-.50f,.030f,.013f,.8f,.07f+.42f*swat,2.6f};
  t.rise+=1.1f*b.move.gallop;
  const Spot root0={0,body[1].x,0,1.f,.3f,.95f};const V top=coat.patch(root0)>0?dark:coat.white;
  Beast thin=b;thin.close=false;
  const V end=tail(thin,t,[&](const Spot &s){return mix(top,coat.white,edge(.45f,.60f,s.u));});
  const float beat=T*2.6f+TAU*b.idle.seed-2.6f,lie=mx(b.rest,mx(.9f*b.move.gallop,sat(foldBody)));
  const V fall=axisZ*(-1.f+.95f*lie)-axisX*(.10f+.8f*lie)+axisY*((.10f+.6f*swat)*sin1(beat)*(1-lie));
  for(int i=b.near?-1:0;i<=(b.near?1:0);i++)
   lock(end+axisZ*.03f,fall+axisY*(.24f*i),fall+axisY*(.05f*i),(calf?.14f:.23f)-.03f*(i&1),b.near?.030f:.045f,coat.white*(i?.93f:1),3);
 }
 {
  Head head(b);const float f=coat.face,big=(calf?1.10f:1.06f)*(bull?1.15f:1);
  HolsteinSkin mask=coat;mask.part=2;mask.chew=cud*sin1(time);
  // Broad between the eyes, long and slightly dished, with a wide muzzle.
  Station skull[]={{-.075f,-.004f,.046f,.050f,.066f},{-.020f,.008f,.082f,.076f,.104f},{.055f,.012f,.100f,.079f,.124f},{.130f,.002f,.092f,.066f,.118f},
   {.210f,-.012f,.069f,.054f,.088f},{.285f,-.020f,.066f,.050f,.070f},{.350f,-.025f,.077f,.053f,.064f},{.392f,-.030f,.071f,.047f,.056f},{.410f,-.032f,.048f,.032f,.040f}};
  for(Station &s:skull){s.x*=f;s.w*=big;s.up*=calf?1.12f:1.06f;s.down*=1.04f;}
  shell(b,skull,9,mask,14,14);
  auto on=[&](float x,float y,float z){return mask.patch({0,x,y,z,.9f,.3f})>0;};
  // Big dark eyes with lashes.
  const V e={.098f*f,.088f*big,.030f};const float r=calf?.033f:.031f;
  almond(b,e,r,rgb(0x3b2317),on(e.x,e.y,e.z)?rgb(0x373238):rgb(0xd9c3b6),.26f,.56f,.10f);
  if(b.close)for(int j=-1;j<=1;j+=2)for(int i=-2;i<=2;i+=2){
   const float o=foldBody>0?.1f:b.idle.blink;
   const V p=pos(e.x+.0085f*i+.007f,j*(e.y+r*.92f),e.z+r*(mix(-.40f,.76f,o)-.07f*i*i));
   rod(p,p+axisX*(.004f*i+.003f)+axisY*(j*.012f)+axisZ*(-.004f+.009f*o),b.k*.0020f,0,rgb(0x171315),3);
  }
  // Wide nostrils and the lips.
  if(b.near)for(int j=-1;j<=1;j+=2)oval(pos(.392f*f,j*.043f*big,-.014f),{.017f,.016f,.012f},rgb(0x3a2526),6);
  const float shift=mask.chew*.010f;
  if(b.near)for(int j=-1;j<=1;j+=2){
   const V p=pos(.394f*f,j*.020f+shift,-.055f),q=pos(.345f*f,j*.069f*big+shift,-.052f),w=pos(.275f*f,j*.061f*big+shift,-.052f);
   rod(p,q,b.k*.0036f,b.k*.0036f,rgb(0x6b4746),4);rod(q,w,b.k*.0036f,b.k*.002f,rgb(0x6b4746),4);
  }
  // Ears held out to the sides, a little below the poll.
  ear(b,{-.018f,.070f*big,.040f},{-.050f,.225f*big,.030f},.050f,on(-.02f,.08f,.04f)?dark:coat.white,rgb(0xd2a79c),.25f,.40f,.62f);
  // Hair on the poll falls towards the brow.
  if(b.close)for(int i=-1;i<=1;i++)
   lock(pos(-.030f,i*.022f,.074f),axisX*.7f+axisZ*.5f+axisY*(.3f*i),axisX-axisZ*.35f+axisY*(.2f*i),.085f,.022f,on(-.03f,0,.07f)?dark*1.3f:coat.white,2);
  if(a.self.horn>0&&!calf&&!b.far)for(int j=-1;j<=1;j+=2){
   const float len=mn(.17f,a.self.horn/mx(.05f,a.k)),h=bull?.022f:.017f;V p[5];float w[5];p[0]=pos(-.012f,j*.058f*big,.066f);w[0]=h;
   for(int i=1;i<5;i++){const float q=.15f+1.35f*i/4;p[i]=p[i-1]+(axisY*(j*cos1(q))+axisZ*(sin1(q)*.8f)+axisX*.38f)*(len/4);w[i]=h*(1-.9f*sq(i/4.f));}
   hose(p,w,5,[&](const Spot &s){return mix(rgb(0xd8c9ae),rgb(0x4a4040),edge(.55f,.95f,s.u));},b.close?6:4);
  }
 }
 if(bull)sexed(b,-.40f,.60f,.6f,pink);
}
}
