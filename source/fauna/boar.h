#pragma once
#include "bison.h"
#include "brown-bear.h"
// Wild boar. A wedge: high heavy shoulders, narrow hips, hardly any neck, and
// a third of its length is head. Coarse bristles, with a crest on the spine.
namespace beasts {
// Pale stripes of a piglet: ribbons that lie on the skin drawn last.
void boarStripes(const Beast &b,V col){
 const int S=sleeve.sides,N=sleeve.n;
 const float turn[]={70,32,-5};
 for(int j=0;j<2;j++)for(int e=0;e<3;e++){
  int i=int(fl(turn[e]*S/360+.001f));if(j)i=S/2-1-i;
  i=(i+S)%S;
  const int from=int(N*(.05f+.02f*e)),to=int(N*(e==2?.74f:.88f));
  Corner row[2][2];
  for(int r=from;r<=to;r++){
   const V p=sleeve.p[r][i],q=sleeve.p[r][i+1];V c={};
   for(int o=0;o<S;o++)c=c+sleeve.p[r][o]*(1.f/S);
   const V out=norm(mix(p,q,.5f)-c);
   const float v=float(r-from)/(to-from),w=.25f*root(mx(0,1-sq(sq(2*v-1)))),at=.5f+.14f*sin1(r*.45f+e*2);
   for(int o=0;o<2;o++)row[r&1][o]=bead(mix(p,q,at+(o?w:-w))+out*(.011f*b.k),sheen(out,col));
   if(r==from)continue;
   const Corner *l=row[!(r&1)],*n=row[r&1];
   soft(l[0],l[1],n[0]);soft(l[1],n[1],n[0]);
  }
 }
}
void draw9(const Call &a){
 const bool pig=a.self.young(),male=a.self.male()&&!pig;
 Station body[]={
  // x, z, half width, up, down
  {-.62f,.74f,.055f,.075f,.120f},{-.55f,.74f,.120f,.140f,.180f},{-.39f,.74f,.165f,.205f,.225f},{-.14f,.735f,.196f,.280f,.265f},
  {.08f,.735f,.214f,.345f,.295f},{.25f,.75f,.212f,.380f,.305f},{.39f,.77f,.190f,.335f,.280f},
  // neck
  {.51f,.795f,.166f,.235f,.240f},{.61f,.805f,.142f,.165f,.190f}};
 for(Station &s:body){
  const float f=sm(-.3f,.25f,s.x);
  if(pig){s.x*=.88f;s.up*=mix(.98f,.65f,f);s.down*=mix(.96f,.80f,f);s.w*=mix(.94f,.80f,f);s.z-=.10f;if(s.x>.4f){s.w*=1.12f;s.up*=1.22f;}}
  else if(!male){s.up*=1-.07f*f;s.w*=1-.08f*f;s.down*=1-.03f*f;}
 }
 const float leg=pig?.84f:1;
 const Plan plan={body,7,9,
  {pig?-.36f:-.40f,.092f,pig?.59f:.70f,.27f*leg,.28f*leg,.20f*leg,.15f,{pig?.078f:.108f,pig?.042f:.066f,pig?.029f:.036f,.022f,.031f},1.6f},
  {pig?.21f:.25f,pig?.080f:.108f,pig?.57f:.68f,.25f*leg,.27f*leg,.19f*leg,.0f,{pig?.072f:.112f,pig?.040f:.072f,pig?.028f:.036f,.023f,.031f},1.5f},
  Way::Hoof,.42f,.56f,pig?.35f:.46f,1.18f,.12f};
 // Short quick steps: a quarter more of them, each that much shorter.
 constexpr float quick=1.25f;const int held=posing;const float c0=posedCycle,v0=posedSpeed;
 if(!held&&foldBody<=0){
  const Move m=moving(encounter::identity(a.id),a.x,a.y,a.k,a.phase,plan.hind.z,plan.way);
  posing=1;posedCycle=m.cycle*quick;posedSpeed=m.speed/root(mx(.02f,plan.hind.z*a.k));
 }
 Beast b=begin(9,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 if(posing!=held)b.move.sweep/=quick;
 posing=held;posedCycle=c0;posedSpeed=v0;
 const V brown=pig?rgb(0x67503d):male?rgb(0x4e3d31):rgb(0x5c4636),dark=pig?rgb(0x3d2d22):rgb(0x2b211c),grey=pig?rgb(0x89705a):rgb(0x8a7660),
  black=rgb(0x1d1817),cream=rgb(0xbfa582),snout=pig?rgb(0x8c6259):rgb(0x6c4f49);
 auto coat=[&](const Spot &s){
  const float n=blot(s.x,s.y,s.z,.08f)-.5f;
  V c=mix(brown,dark,.75f*edge(.0f,-.85f,s.top+.4f*n));
  // Greyed tips on the flanks, dark along the spine.
  c=mix(c,grey,.42f*edge(-.1f,.45f,s.top+.8f*n)*edge(.95f,.6f,s.top));
  c=mix(c,dark,(pig?.6f:.7f)*edge(b.near?.86f:.62f,b.near?.97f:.95f,s.top));
  if(pig&&!b.near)c=mix(c,cream,.55f*edge(.22f,.05f,ab(s.top-.55f)));
  return c*(.92f+.16f*blot(s.x,s.y,s.z,.06f));
 };
 const bool close=b.close;if(!pig)b.close=false;
 // Further off the crest is part of the outline.
 if(!b.near&&!pig)for(int i=2;i<8;i++)body[i].up+=male?.055f:.040f;
 hide(b,a.x,a.y,a.heading,a.id,coat);
 if(pig){
  if(!b.far&&!crowdLOD)boarStripes(b,cream);
  // Short fluff between the stripes.
  if(close)brownBearFur(b,1,sleeve.n-3,-1,.050f,.022f,.10f,.2f,[&](const Spot &s){
   return s.top<-.6f||ab(s.top-.94f)<.03f||ab(s.top-.5f)<.05f||ab(s.top+.17f)<.05f?V{-1,0,0}:coat(s);});
 }else if(b.near){
  const int N=sleeve.n;
  // In front of the shoulders the skin rises towards the rear, so there the
  // bristles have to stand off further to clear it.
  const int hump=N*13/20;
  for(int i=0;i<2;i++)brownBearFur(b,i?hump+1:1,i?N-3:hump,-1,close?.095f:.11f,close?.022f:.036f,i?.85f:.17f,.35f,[&](const Spot &s){return s.top<-.86f?V{-1,0,0}:coat(s)*(1+(s.x>.2f?.45f:.24f)*blot(s.x,s.y,s.z,.03f));},close);
  // The crest: stiff long bristles, longest over the shoulders.
  auto crest=[&](const Spot &s){return s.top<.8f?V{-1,0,0}:mix(dark,brown,.35f*blot(s.x,s.y,s.z,.05f));};
  brownBearFur(b,3,N-5,-1,male?.15f:.12f,.026f,.55f,0,crest);
  brownBearFur(b,N*2/5,N-5,-1,male?.21f:.16f,.024f,.85f,0,crest,close);
  brownBearFur(b,N-5,N-3,-1,.085f,.024f,1.1f,0,crest);
 }
 // Rooting: the snout shoves ahead and up through the soil.
 if(b.eat>0&&!encounter::drinking&&!encounter::feedingPrey){
  const float s=sin1(3.4f*T+TAU*b.idle.seed)*b.eat;
  b.joint=b.joint+axisX*(.022f*s);b.headAngle-=.05f*s;
 }
 auto limb=[&](const Spot &s,int,int){return mix(brown,pig?dark:black,edge(.15f,.55f,s.u)*.9f)*(.90f+.20f*blot(s.x,s.y,s.z,.05f));};
 bool furred=false;if(close)b.legSides=8;
 legs(b,coat,[&](const Spot &s,int i,int j){
  // Bristles over thigh and shoulder, while their skin is still at hand.
  if(!furred&&b.near&&!pig){
   furred=true;
   brownBearFur(b,1,sleeve.n-2,1,close?.080f:.10f,close?.022f:.034f,.12f,.25f,[&](const Spot &q){
    if(q.side*j<-.35f||q.u>.56f)return V{-1,0,0};
    return mix(coat(onTrunk(b,q)),limb(q,i,j),sm(.06f,.24f,q.u));
   },close);
  }
  return limb(s,i,j);
 },[&](int,int,const Leg &l){
  furred=false;b.close=close;hoof(b,l,true,black,dark,pig?.85f:1);
  // Dew claws behind the pastern.
  if(b.near)for(int j=-1;j<=1;j+=2)rod(pos(-.022f,j*.017f,.078f),pos(-.050f,j*.022f,.040f),b.k*.012f,b.k*.005f,black,4);
  b.close=close&&pig;
 });
 b.close=false;
 Tail t={pig?.24f:.33f,-1.15f,-.25f,.017f,.009f,.8f,.22f,2.6f};
 t.rise+=.35f*b.move.trot+1.5f*b.move.gallop; // Held up when it runs.
 const V end=tail(b,t,[&](const Spot &s){return mix(brown,dark,edge(.2f,.8f,s.u));});
 b.close=close;
 if(b.near){
  const V d=norm(axisZ*(-1+1.6f*b.move.gallop)-axisX*(.2f+.5f*b.move.gallop));
  for(int i=-1;i<=1;i++)bisonTuft(end-d*(.02f*b.k),d+norm(axisY)*(.16f*i),d-norm(axisZ)*.2f,pig?.07f:.13f,.016f,black);
 }
 {
  Head head(b);
  // One long wedge from the high poll to the snout, with an almost straight brow.
  Station skull[]={{-.12f,.0f,.105f,.125f,.135f},{-.03f,.015f,.146f,.156f,.168f},{.07f,.010f,.142f,.134f,.166f},{.17f,-.012f,.113f,.098f,.134f},{.26f,-.026f,.086f,.077f,.110f},{.34f,-.034f,.069f,.063f,.086f},{.41f,-.036f,.060f,.057f,.067f},{.445f,-.034f,.056f,.056f,.054f}};
  const float size=pig?.86f:male?1:.95f;
  for(Station &s:skull){if(pig&&s.x>.12f)s.x=.12f+(s.x-.12f)*.72f;s.x*=size;s.z*=size;s.w*=size;s.up*=size;s.down*=size;}
  const float tip=skull[7].x,q=size;
  auto mask=[&](const Spot &s){
   V c=mix(brown,dark,.55f*edge(.3f,.95f,s.top)*edge(.24f,.05f,s.x));
   // Grey cheeks, then a dark muzzle.
   c=mix(c,grey,.50f*edge(.75f,.1f,ab(s.top+.25f))*edge(.02f,.12f,s.x)*edge(tip*.72f,tip*.45f,s.x));
   c=mix(c,dark,(pig?.35f:.65f)*edge(tip*.55f,tip*.85f,s.x));
   return c*(.88f+.24f*blot(s.x,s.y,s.z,.04f));
  };
  shell(b,skull,8,mask,14,14);
  if(close&&!pig)brownBearFur(b,2,7,-1,.075f,.020f,.22f,.30f,mask);
  almond(b,{(pig?.150f:.178f)*q,(pig?.104f:.098f)*q,.040f*q},pig?.024f:.021f,rgb(0x5a3519),dark,.42f,.62f,.16f);
  // The snout ends in a flat round disc of bare skin.
  {
   const float z=-.034f*q,r=.064f*q;
   open(close?14:b.near?10:6);
   const float X[]={-.022f,.004f,.017f,.020f},R[]={.80f,1.02f,.98f,.72f};
   for(int i=0;i<4;i++)ring(pos(tip+X[i],0,z),axisY,axisZ-axisX*.14f,r*R[i],r*R[i]*1.04f,r*R[i]*.92f,{i/3.f,0,0,0,0,0});
   stitch([&](const Spot &s){return mix(dark,snout,edge(.1f,.6f,s.u))*(1+.10f*s.top);},false,true);
   if(b.near)for(int j=-1;j<=1;j+=2)oval(pos(tip+.021f,j*.024f*q,z+.002f),{.009f,.012f*q,.017f*q},black*.6f,7);
  }
  const V lips[]={{tip-.012f,.034f*q,-.080f*q},{tip*.80f,.052f*q,-.088f*q},{tip*.60f,.074f*q,-.092f*q},{tip*.47f,.094f*q,-.078f*q}};
  for(int i=0;i<3;i++)line(b,lips[i],lips[i+1],.0050f,black);
  ear(b,{-.020f*q,.088f*q,.115f*q},{-.066f*q,.138f*q,.245f*q},.052f*q,mix(brown,dark,.45f),mix(brown,grey,.12f),0,.38f,.62f);
  if(male&&a.self.horn>0&&!b.far){
   // Lower tusks curve out and up over the lip, the upper ones are stubs.
   const float len=mx(.07f,mn(.135f,a.self.horn/mx(.05f,a.k)));const int n=close?6:4;
   for(int j=-1;j<=1;j+=2)for(int e=0;e<(b.near?2:1);e++){
    V p[6];float w[6];const float l=e?len*.45f:len,r=e?.013f:.0145f;
    p[0]=pos(e?.290f:.332f,j*(e?.068f:.062f),e?-.078f:-.098f);w[0]=r;
    for(int i=1;i<n;i++){
     const float v=(i-.5f)/(n-1),u=.35f+1.75f*v;
     p[i]=p[i-1]+(axisY*(j*cos1(u))+axisZ*sin1(u)-axisX*(.55f*v))*(l/(n-1));w[i]=r*(1-.88f*sq(float(i)/(n-1)));
    }
    hose(p,w,n,[&](const Spot &s){return mix(rgb(0xb79f78),rgb(0xf0e6cc),edge(.0f,.45f,s.u));},close?7:5);
   }
  }
 }
 sexed(b,-.44f,.60f,.5f,dark*.6f);
}
}
