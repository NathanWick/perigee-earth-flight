#pragma once
#include "giraffe.h"
#include "bison.h"
// Llama. A straight back, a tall upright neck, long ears bent like bananas, a
// narrow muzzle with a split lip. Shaggy wool on the trunk and the base of the
// neck, short hair on head and shins, two padded toes. No two wear one coat.
namespace beasts {
// A long ear, wide low down, that bows out and curves in again at the tip. The
// hollow turns about its length.
void llamaEar(const Beast &b,V base,float len,float w,V outer,V inner){
 const float k=b.k;
 for(int j=-1;j<=1;j+=2){
  const float t=b.idle.twitch(j),lay=.75f*b.move.gallop+.35f*foldBody;
  const float turn=.35f+.45f*sin1(.43f*T+TAU*b.idle.seed+j*1.3f)*(1-b.move.gallop)+.5f*t+1.1f*lay;
  const V p=pos(base.x,j*base.y,base.z),X=axisX*(1/k),Y=axisY*(j/k),Z=axisZ*(1/k);
  const V up=norm(Z-X*(.10f+lay)),out=norm(Y-X*.12f);
  auto at=[&](float u){return p+(up*(u*(1-.06f*u))+out*(.74f*u-.76f*u*u+.12f*t*u)+X*(.10f*u*u))*(len*k);};
  if(b.far){const V m=at(.55f);rod(p,m,k*w*.8f,k*w*.7f,outer,3);rod(m,at(1),k*w*.7f,0,outer,3);continue;}
  const int n=b.close?8:4;open(b.close?10:6);
  for(int i=0;i<=n;i++){
   const float u=float(i)/n;const V d=norm(at(u+.05f)-at(u-.05f));
   V face=X*cos1(turn)+Y*sin1(turn);face=norm(face-d*dot(face,d));const V side=cross(face,d);
   static constexpr float U[]={0,.15f,.42f,.75f,1},S[]={.60f,.95f,1,.66f,.05f};
   const float s=w*curve(S,U,5,u);
   ring(at(u)-face*(k*.22f*w*sin1(PI*u)),side*k,face*k,s,s*mix(.30f,.06f,u),s*.46f,{u,0,0,0,0,0});
  }
  stitch([&](const Spot &s){return mix(outer,inner,sm(.2f,.7f,s.top)*sm(1.f,.82f,s.u)*sm(.98f,.72f,ab(s.side)));});
 }
}
// One flat pointed lock: root, middle and tip on the left and right, lit as a
// soft rounded strand of the coat it lies on.
void llamaLock(V root0,V mid,V tip,V n,float r,V col){
 const V l=norm(tip-root0),side=norm(cross(n,l)),a=norm(n+side*.26f),z=norm(n-side*.26f);
 const Corner p=bead(root0+side*(r*.8f),sheen(a,col*.90f),a),q=bead(root0-side*(r*.8f),sheen(z,col*.90f),z),
  u=bead(mid+side*r,sheen(a,col*.98f),a),v=bead(mid-side*r,sheen(z,col*.98f),z),e=bead(tip,sheen(n,col*1.05f),n);
 soft(p,u,q);soft(q,u,v);soft(u,e,v);
}
// Two toes, each a nail in front of a soft leathery pad.
void llamaFoot(const Beast &b,const Leg &l,V pad,V hair,V nail){
 const float r=l.r[4];
 if(!b.near){rod(pos(-.1f*r,0,1.9f*r),pos(.35f*r,0,.5f*r),b.k*r,b.k*r*1.25f,pad,5);return;}
 const V o=origin;
 for(int j=-1;j<=1;j+=2){
  origin=o+axisY*(j*.60f*r)+axisX*(.10f*r);
  const Station s[]={{-1.15f*r,.55f*r,.42f*r,.45f*r,.52f*r},{-.35f*r,.92f*r,.70f*r,1.05f*r,.90f*r},{.60f*r,.72f*r,.68f*r,.78f*r,.70f*r},{1.45f*r,.42f*r,.42f*r,.42f*r,.40f*r}};
  shell(b,s,4,[&](const Spot &q){return mix(pad,hair,sm(.0f,.6f,q.top)*sm(1.1f*r,.3f*r,q.x));},b.close?3:4,b.close?6:7);
  rod(pos(1.05f*r,0,.80f*r),pos(1.95f*r,j*.05f*r,.22f*r),b.k*r*.36f,b.k*r*.12f,nail,4);
 }
 origin=o;
}
void draw120(const Call &a){
 const bool cria=a.self.young(),male=a.self.male()&&!cria;
 Station body[]={
  // x, z, half width, up, down
  {-.505f,.905f,.062f,.075f,.120f},{-.450f,.900f,.138f,.158f,.190f},{-.290f,.880f,.182f,.202f,.230f},{-.060f,.868f,.196f,.212f,.250f},
  {.140f,.866f,.196f,.214f,.268f},{.290f,.880f,.176f,.212f,.280f},{.400f,.930f,.138f,.172f,.250f},
  // neck
  {.478f,1.055f,.110f,.138f,.165f},{.530f,1.200f,.092f,.112f,.126f},{.565f,1.350f,.074f,.086f,.094f},{.592f,1.490f,.060f,.068f,.074f},{.622f,1.605f,.055f,.058f,.062f}};
 if(male)for(int i=6;i<12;i++){body[i].w*=1.08f;body[i].up*=1.07f;body[i].down*=1.08f;}
 if(cria){
  // All legs: a slight body with less wool, and a shorter neck.
  for(int i=0;i<7;i++){body[i].x*=.86f;body[i].w*=.82f;body[i].down*=.76f;}
  for(int i=7;i<12;i++){Station &s=body[i];s.x=.344f+(s.x-.400f)*.84f;s.z=.930f+(s.z-.930f)*.82f;s.w*=.88f;s.up*=.86f;s.down*=.84f;}
 }
 Plan plan={body,7,12,
  // joint x, y, z, three bones, lean, half widths, depth
  {-.340f,.104f,.90f,.31f,.335f,.32f,.13f,{.106f,.070f,.037f,.0250f,.0310f},1.75f},
  {.265f,.100f,.85f,.275f,.300f,.300f,.0f,{.096f,.058f,.037f,.0250f,.0310f},1.60f},
  Way::Pace,.34f,.27f,.335f,1.30f,.30f};
 if(cria){
  plan.hind.x*=.86f;plan.fore.x*=.86f;plan.hind.y*=.88f;plan.fore.y*=.88f;plan.headLength=.285f;
  plan.hind.r[0]*=.80f;plan.fore.r[0]*=.80f;plan.hind.r[1]*=.90f;plan.fore.r[1]*=.90f;
 }
 if(!foldBody&&resting>0){
  // Kushed, all four legs are folded under the trunk.
  Leg &h=plan.hind,&f=plan.fore;const float r=resting;
  h.upper-=.05f*r;h.middle-=.08f*r;h.cannon-=.09f*r;h.sprawl=-.34f*r;h.deep-=.25f*r;h.y-=.016f*r;
  f.x-=.05f*r;f.upper-=.09f*r;f.middle-=.08f*r;f.cannon-=.11f*r;f.sprawl=-.34f*r;
 }
 Beast b=begin(120,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 const Move &m=b.move;const U who=encounter::identity(a.id);
 {
  // The tall neck swings a little against the steps.
  const float swing=(.030f*m.wave(2,.10f)*(1-m.gallop)+.10f*m.wave(1,.02f)*m.gallop+.16f*m.gallop)*b.ride,c=cos1(swing),s=sin1(swing);
  for(int i=7;i<12;i++){
   const float x=body[i].x-body[6].x,z=body[i].z-body[6].z;
   body[i].x=body[6].x+x*c+z*s;body[i].z=body[6].z+z*c-x*s;
  }
 }
 // Four coats: white with patches, brown, dark with a white face, and grey
 // white with near black patches.
 const int kind=int(hash(who^0x11a3au)>>7&3);const U seed=who&31;
 const V white=rgb(0xf2e8d8),brown=rgb(0x96592f),dark=rgb(0x43302a),black=rgb(0x241c1b);
 const bool pied=kind==0||kind==3;
 const V fur=(pied?white:kind==1?brown:dark)*(.95f+.10f*rand1(who^0x6du)),mark=kind==0?rgb(0x9a5c31):dark;
 const V soft0=pied?rgb(0xe6d6bd):kind==1?rgb(0xc08d5c):rgb(0x5a4136);
 auto patchy=[&](float x,float y,float z,float over){return pied?edge(.50f,.565f,blot(x,y,z,.30f,seed)+over):0.f;};
 auto coat=[&](const Spot &q){
  // The neck swings, so its marks go by the way along it.
  Spot s=q;if(s.u>.56f){const float f=(s.u-.55f)/.45f;s.x=.40f+.22f*f;s.z=.93f+.68f*f+.12f*s.top;}
  V c=mix(fur,soft0,.8f*edge(-.25f,-.9f,s.top));
  if(!pied)c=mix(c,soft0,.35f*edge(.5f,1,s.top));
  c=mix(c,mark,patchy(s.x,s.y,s.z,.05f*s.top));
  if(kind==2)c=mix(c,white,edge(.93f,.97f,s.u+.02f*s.top)*.9f);
  // Clumps of wool, darker in the partings.
  return c*mix(1,.84f+.30f*blot(s.x*1.25f,s.y,s.z*.6f,.085f),edge(.84f,.74f,s.u));
 };
 {
  // The locks hide most of this skin, so it can be plainer.
  const bool close=b.close;b.close=false;hide(b,a.x,a.y,a.heading,a.id,coat);b.close=close;
 }
 plan.fore.upper-=.35f*b.dip;plan.fore.middle-=.2f*b.dip;
 const V skinny=rgb(0x4d4039),shin=pied?fur:kind==1?rgb(0x7b4625):rgb(0x2f2321);
 auto shank=[&](const Spot &s,int i,int){
  V c=mix(fur,shin,edge(.3f,.6f,s.u));
  c=mix(c,mark,patchy(s.x,s.y,s.z,0)*edge(.75f,.5f,s.u));
  if(kind==1)c=mix(c,soft0,.5f*edge(.0f,-.9f,s.top));
  return c*(1-.07f*(i<0?edge(.1f,-.8f,s.top):0));
 };
 Beast plain=b;plain.close=false;if(b.close)plain.legSides=8;
 legs(plain,coat,shank,[&](int,int,const Leg &l){llamaFoot(b,l,skinny,shin,black);});
 if(!crowdLOD){
  // Locks hang from a parting along the back, and down the lower neck.
  const RedDeerSkin skin(b);const float full=skin.at[skin.n-1],base=skin.at[6]/full,size=cria?.60f:1;
  auto shag=[&](float t,float g,int j,float len,float r,U h){
   // Down the flank, or down the length of the neck.
   const bool neck=t>base;len*=size*(.80f+.40f*rand1(h^0x3cu));
   // The fold of the throat has no room for long locks.
   if(neck)len*=1-.65f*b.eat*sm(.1f,-.8f,g);
   const float sway=.012f*m.wave(2,-.3f*t)+.003f*sin1(1.4f*T+TAU*(b.idle.seed+t));
   const auto p=skin(t);
   const float turn=neck?0:.5f*len/(.5f*(p.w+(g>0?p.high:p.low))),along=neck?.5f*len/full:.012f;
   V n,o;const V root0=skin.on(p,j>0?g:PI-g,n)-n*(.012f*b.k);
   const V mid=skin.on(skin(t-along),j>0?g-turn:PI-g+turn,o)+o*(.016f*b.k);
   V go=norm(norm(mid-root0)+(neck?V{}:axisZ*(-.45f*(1-b.rest)/b.k))-p.along*(.15f+4*sway));
   const float at=t*full,c=cos1(g)*j,s=sin1(g);
   const Spot q={t,curve(skin.X,skin.at,skin.n,at),c*p.w,curve(skin.Z,skin.at,skin.n,at)+s*(s>0?p.high:p.low),c,s};
   llamaLock(root0,mid,mid+go*(.55f*len*b.k)+o*(.004f*b.k),norm(n+o+p.along*(neck?.8f:.25f)),r*(.6f+.4f*size)*b.k,coat(q)*(.95f+.10f*rand1(h)));
  };
  const int cols=b.close?16:b.far?7:12,rows=b.close?7:b.far?2:4;
  for(int j=-1;j<=1;j+=2){
   for(int e=0;e<rows;e++)for(int i=0;i<cols;i++){
    const U h=hash(U(i*7+e*61+(j>0?401:0)+13));const float v=float(e)/(rows-1);
    shag(mix(.026f,base-.01f,(i+.5f*(e&1)+.5f*rand1(h^7u))/cols),mix(1.22f,-.62f,v)+.16f*(rand1(h^9u)-.5f),j,mix(.15f,.18f,v)*(1-.45f*b.rest*v),b.close?.033f:b.far?.095f:.058f,h);
   }
   const int up=b.close?8:b.far?2:5,round=b.close?7:b.far?2:5;
   for(int e=0;e<up;e++)for(int i=0;i<round;i++){
    const U h=hash(U(i*5+e*83+(j>0?977:0)+3));
    shag(mix(base+.02f,.81f,(e+.6f*rand1(h))/up),mix(-1.5f,e*4<up?.75f:1.40f,(i+.2f+.5f*(e&1))/round),j,.14f,b.close?.026f:b.far?.085f:.046f,h);
   }
  }
  // The rump has its own fall of wool under the tail.
  if(b.near)for(int e=0;e<3;e++)for(int i=-2;i<=2;i++){
   const float y=(i+.35f*((e&1)*2-1))*.048f*(cria?.8f:1),z=1.02f-.085f*e;
   auto at=[&](float h,float out){return trunk(b,body[0].x-.022f-out+3.8f*y*y+2.6f*sq(h-.90f),h)+axisY*y;};
   const V n=norm(axisX*-1.f+axisY*(6*y)+axisZ*(3*(z-.90f)));
   llamaLock(at(z,-.012f),at(z-.07f*size,.012f),at(z-.15f*size,.016f),n,(b.close?.036f:.040f)*b.k,coat({0,-.5f,y,z,0,0})*(.95f+.05f*((i+e)&1)));
  }
 }
 {
  // Carried up from the rump, then over in a bow.
  Tail t={cria?.17f:.25f,.75f,-2.5f,.040f,.040f,.45f,.14f,2.3f};
  t.rise+=.35f*m.gallop;
  const V tone=mix(fur,mark,patchy(-.5f,0,.95f,0));
  const V end=tail(b,t,[&](const Spot &s){return tone*(1.02f-.10f*s.u);});
  if(b.near)for(int i=0;i<(b.close?5:3);i++){
   const float w=TAU*i/(b.close?5:3);const V out=axisY*cos1(w)+axisX*sin1(w);
   bisonTuft(end+out*.012f+axisZ*.03f,axisZ*-1.f-axisX*.35f+out*.35f,axisZ*-1.f+out*.1f,cria?.07f:.11f,.026f,tone*(.92f+.05f*(i%3)));
  }
 }
 {
  Head head(b);
  Station skull[]={{-.078f,-.012f,.044f,.045f,.060f},{-.020f,.010f,.072f,.068f,.083f},{.049f,.013f,.077f,.068f,.088f},{.120f,.002f,.061f,.055f,.075f},{.195f,-.012f,.047f,.043f,.058f},{.262f,-.020f,.042f,.037f,.049f},{.308f,-.025f,.037f,.031f,.039f},{.330f,-.030f,.024f,.021f,.025f}};
  if(cria)for(int i=0;i<8;i++){Station &s=skull[i];if(s.x>.05f)s.x=.05f+(s.x-.05f)*.80f;if(i<4){s.w*=1.05f;s.up*=1.10f;}}
  const float lip=skull[7].x;
  const V face=kind==2?white:fur,ink=mix(skinny,black,.5f),ears=pied?mix(fur,mark,rand1(who^0x91u)>.4f?.9f:0.f):fur;
  auto look=[&](const Spot &s){
   V c=mix(face,soft0,(kind==2?0.f:.6f)*edge(-.2f,-.9f,s.top));
   // Dark hair from the neck runs up over the poll.
   if(kind==2)c=mix(c,fur,edge(.02f,-.05f,s.x+.03f*s.top));
   c=mix(c,mark,patchy(s.x+.6f,s.y,s.z+1.6f,.03f)*edge(.135f,.10f,s.x));
   return mix(c,mix(c,ink,.72f),edge(lip-.075f,lip-.015f,s.x)*edge(-.9f,.1f,s.top));
  };
  shell(b,skull,8,look,15,13);
  const float ey=cria?.066f:.0635f,er=cria?.032f:.0285f;
  almond(b,{.067f,ey,.029f},er,rgb(0x3c2517),look({0,.062f,ey,.050f,.9f,.45f})*.88f,.30f,.62f,.10f);
  giraffeLashes(b,.067f,ey,.029f,er,.30f);
  const V muzzle=mix(face,ink,.72f);
  if(b.near){
   // The upper lip is split: two lobes with a dark parting, over the lower.
   for(int j=-1;j<=1;j+=2){
    oval(pos(lip-.018f,j*.0170f,-.036f),{.029f,.0175f,.023f},muzzle,b.close?7:6);
    oval(pos(lip-.005f,j*.0195f,-.015f),{.014f,.0050f,.0080f},black,6);
   }
   oval(pos(lip-.044f,0,-.056f),{.036f,.025f,.014f},muzzle*.9f,6);
   rod(pos(lip+.010f,0,-.024f),pos(lip+.004f,0,-.050f),b.k*.0030f,b.k*.0030f,black,4);
  }
  line(b,{lip-.004f,.022f,-.055f},{lip-.105f,.043f,-.052f},.0028f,ink);
  llamaEar(b,{-.033f,.046f,.052f},cria?.155f:.185f,cria?.040f:.043f,ears,mix(rgb(0xb98f7c),ears,.22f));
  // A short tuft between the ears.
  if(b.near)for(int i=0;i<3;i++)bisonTuft(pos(-.038f,(i-1)*.026f,.054f),axisZ+axisX*.7f+axisY*((i-1)*.4f),axisX*.9f+axisZ*.1f,.065f,.022f,look({0,-.04f,0,.07f,0,1})*(1-.05f*(i&1)));
 }
 sexed(b,-.36f,.66f,.5f,fur);
}
}
