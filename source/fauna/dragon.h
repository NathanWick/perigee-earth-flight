#pragma once
#include "komodo-dragon.h"
// Dragon. A strong four-legged body on a big cat's legs, a long arched neck, a
// horned head with golden slit eyes, spines from nape to tail, a leaf at the
// end of the tail and wide leathery wings on four long fingers. Some are deep
// green and some crimson. It flies wherever it is off the ground, also with a
// rider, whose seat stays where it is.
namespace beasts {
// How far one that stands spreads its wings and opens its jaws, for a stretch.
inline float dragonStretch=0;
// How the wings stand. open is 0 folded to 1 spread. arm, hand and tip are how
// far each part is raised, each a little later than the one before. bent draws
// the wing in on the way up, press is the air under the skin.
struct DragonWings {float open,arm,hand,tip,bent,press,size;V bone,skin,inside,claw,root;};
void dragonWings(const Beast &b,const DragonWings &q){
 const float s=q.size,o=q.open;
 static constexpr float A[]={.26f,.76f,1.20f,1.62f},L[]={1.36f,1.32f,1.14f,.92f};
 auto way=[&](V shut,float a,float e){return norm(mix(shut,V{-sin1(a),cos1(a)*cos1(e),cos1(a)*sin1(e)},o));};
 const V upper=way({-.80f,.34f,mix(.42f,.16f,b.rest)},.38f+.10f*q.bent,q.arm),fore=way({.80f,.08f,mix(.50f,.24f,b.rest)},-.42f+.18f*q.bent,.55f*q.arm+.45f*q.hand);
 const V elbow=upper*(.44f*s),wrist=elbow+fore*(.60f*s),hip={-.55f,.00f,-.07f};
 // Out of the upper side of the wing: to the side while it is folded.
 const V up=norm(mix(V{0,1,.15f},V{0,-sin1(q.hand),cos1(q.hand)},o)),sag=norm(mix(V{.35f,.25f,1},V{0,-sin1(q.hand),cos1(q.hand)},o));
 V dir[4];for(int i=0;i<4;i++)dir[i]=way({-.90f,.02f-.02f*i,-.56f+.075f*i},A[i]+.12f*q.bent,q.hand);
 const float curl=mix(.08f,q.tip-.10f,o);
 auto finger=[&](int i,float u){return wrist+dir[i]*(L[i]*s*u)+sag*(L[i]*s*curl*u*u*(1-.15f*i));};
 for(int j=-1;j<=1;j+=2){
  const V base=trunk(b,.20f,.80f)+axisY*(j*.115f);const float k=b.k;
  auto on=[&](V p){return base+axisX*p.x+axisY*(j*p.y)+axisZ*p.z;};
  // The skin: rows from the first finger to the flank, each once around from
  // the bone over the upper side to the edge and back underneath.
  const int each=b.near?3:b.far?1:2,rows=each*5;
  open(b.close?10:b.near?8:b.far?4:6);const int S=sleeve.sides,half=S/2;const float thin=b.near?.005f:.013f;
  for(int r=0;r<=rows;r++){
   const int p=int(mn(3,r/each));const float w=p<3?float(r-p*each)/each:float(r-3*each)/(2*each),mid=sin1(PI*w);
   for(int i=0;i<=S;i++){
    const int e=i%S,at=e<=half?e:S-e;const bool top=j>0?e<=half:e>=half||!e;
    // The free edge is cut out between the fingers.
    const float u=float(at)/half*(1-mix(.12f,p<3?.17f:.26f,o)*mid);
    V c;
    if(p<3)c=mix(finger(p,u),finger(p+1,u),w);
    else c=mix(w<.5f?mix(wrist,elbow,2*w):mix(elbow,V{0,0,0},2*w-1),mix(finger(3,1),hip,w),u)+(finger(3,u)-mix(wrist,finger(3,1),u))*(1-w);
    c=c+up*((q.press*o-.030f*(1-o))*s*mid*sin1(PI*mn(1,.15f+.85f*u))+(at&&at<half?top?thin:-thin:0));
    sleeve.p[r][i]=on(c);sleeve.at[r][i]={u,p+w,0,0,at&&at<half?top?1.f:-1.f:0,mid};
   }
   sleeve.share[r]=0;
  }
  sleeve.n=rows+1;
  stitch([&](const Spot &t){
   V c=mix(q.skin,q.inside,t.side<0?1:t.side>0?0:.5f);
   // Darker by the bones, and light through the thin middle of each field.
   c=c*mix(.74f,1.10f,t.top*sm(0,.5f,t.u));
   return mix(c,q.bone,.55f*sm(.90f,1.f,t.u)*(1-t.top)+.45f*sm(.22f,0,t.u));
  },false,false);
  if(crowdLOD>1)continue;
  // Upper arm and forearm in one, with the wrist's claw.
  {
   V c[]={on(V{.05f,-.085f,-.11f}),on(upper*(.17f*s)),on(mix(upper*(.36f*s),elbow+fore*(.05f*s),.35f)),on(elbow+fore*(.07f*s)),on(elbow+fore*(.24f*s)),on(elbow+fore*(.50f*s)),on(wrist),on(wrist+dir[0]*(.10f*s))};
   const float R[]={.046f,.078f,.056f,.052f,.056f,.036f,.040f,.026f};float r[8];for(int i=0;i<8;i++)r[i]=R[i]*mix(1,s,.7f);
   hose(c,r,8,[&](const Spot &t){return mix(q.root,q.bone,sm(.08f,.30f,t.u))*mix(.80f,1.12f,sm(-.5f,.7f,t.top));},b.near?6:4);
  }
  if(b.near){
   const V d=norm(V{.75f,.15f,.45f}),c[]={on(wrist),on(wrist+d*(.055f*s)+axisZ*0.f),on(wrist+d*(.10f*s)+V{.03f,0,-.012f}*s)};const float r[]={.026f*s,.018f*s,.001f};
   hose(c,r,3,[&](const Spot &t){return t.u>.2f?q.claw:q.bone;},5);
  }
  for(int i=0;i<4;i++){
   const int n=b.near?5:3;V c[5];float r[5];
   for(int e=0;e<n;e++){const float u=float(e)/(n-1);c[e]=on(finger(i,u*1.02f));r[e]=s*mix(i?.019f:.025f,.004f,root(u))*(b.near?1:1.3f);}
   hose(c,r,n,[&](const Spot &t){return mix(q.bone,q.skin,.30f*t.u);},3);
  }
 }
}
// A horn that sweeps back and then up again, ringed at the root.
void dragonHorn(const Beast &b,V root0,V back,V rise,float len,float r,V foot,V tip,bool small=false){
 const int n=small?4:b.close?7:b.near?5:crowdLOD>1?2:3;V c[7];float w[7];
 for(int i=0;i<n;i++){const float u=float(i)/(n-1);c[i]=root0+back*(len*u*(1-.18f*u))+rise*(len*(.05f*u+.30f*u*u*u));w[i]=r*(1-.94f*u*(.45f+.55f*u))*(b.close&&i&1?1.07f:1);}
 hose(c,w,n,[&](const Spot &t){return mix(foot,tip,sm(.05f,.8f,t.u));},small?4:b.close?8:b.near?6:4);
}
void draw139(const Call &a){
 const float kit=1-sm(.10f,.40f,a.self.age),bull=a.self.male()?1-kit:0,heft=mix(mix(.94f,1.04f,bull),.90f,kit);
 const bool rider=a.mounted||bonds::ridden();
 // Off the ground it flies. high is how far below it the ground lies.
 const float gap=rider?(a.z-footing(a.x,a.y,a.z+.1f))/a.k:0,motion=strideWeight;
 const float air=foldBody>0?0:rider?sm(.01f,.22f,gap):loft<0?1:sm(.01f,.81f,loft);
 const float high=rider?sm(.27f,1.1f,gap):air;
 const float seed=anatomy::Expression(a.id,a.t).seed,own=TAU*seed,meal=(bonds::active?sat(bonds::active[11]):feeding)*(1-air);
 // The world calls every landed flier at rest. This one lies down only now and
 // then, and a companion when it is told to.
 const float before=resting;
 resting=foldBody>0?0:(1-sm(0,.35f,air))*(bonds::active?sat(-bonds::active[11]):sm(.3f,.62f,sin1(T*.043f+own))*(1-sm(.03f,.2f,motion))*(1-meal));
 const float rest=resting;
 const float beat=5.12f*T+own,glide=sm(-.1f,.8f,sin1(T*.61f+own))*sm(.5f,1.f,motion),amp=mix(1,.42f,glide)*air,lift=sin1(beat);
 const float yawn=rest*sm(.90f,.98f,sin1(T*.23f+own));
 Station body[]={
  {-.47f,.700f,.094f,.098f,.108f},{-.35f,.680f,.150f,.176f,.180f},{-.15f,.655f,.166f,.217f,.196f},{.07f,.648f,.184f,.230f,.246f},{.25f,.664f,.192f,.236f,.276f},{.38f,.722f,.156f,.206f,.236f},
  {.500f,.840f,.110f,.144f,.160f},{.595f,.985f,.087f,.110f,.116f},{.675f,1.125f,.076f,.090f,.094f},{.775f,1.240f,.071f,.080f,.084f},{.885f,1.300f,.070f,.076f,.080f}};
 Station end[]={{0,.700f,.094f,.098f,.108f},{.18f,.620f,.080f,.088f,.092f},{.42f,.470f,.062f,.070f,.072f},{.75f,.300f,.043f,.050f,.050f},{1.08f,.195f,.029f,.034f,.034f},{1.38f,.165f,.018f,.022f,.022f},{1.58f,.190f,.009f,.011f,.011f}};
 // In flight neck and tail stretch out. Lying down, both come to the ground.
 static constexpr float FX[]={.525f,.660f,.790f,.915f,1.030f},FZ[]={.795f,.870f,.935f,.980f,1.000f},RX[]={.520f,.660f,.790f,.910f,1.020f},RZ[]={.705f,.630f,.555f,.515f,.505f},LZ[]={.700f,.470f,.250f,.070f,.040f,.026f,.016f},TZ[]={.700f,.680f,.655f,.640f,.640f,.655f,.675f};
 for(int i=0;i<5;i++){
  Station &s=body[6+i];const float e=air;
  s.x=mix(mix(s.x,FX[i],e),RX[i],rest);s.z=mix(mix(s.z,FZ[i]+(rider?.01f:.02f)*i*.25f*amp*lift,e),RZ[i]+.05f*(i+1)*yawn,rest);
  if(kit>0){s.x-=.020f*(i+1)*kit;s.z-=.026f*(i+1)*kit*(1-rest);}
 }
 for(int i=0;i<11;i++){body[i].w*=heft;if(i>5){const float t=1+.10f*bull-.02f*kit;body[i].w*=t;body[i].up*=t;}else body[i].down*=mix(1,.93f,kit);}
 for(int i=0;i<7;i++){const float u=i/6.f;end[i].w*=heft;end[i].z=mix(end[i].z,TZ[i]+.13f*u*amp*sin1(beat-1.2f-2.6f*u),air);end[i].z=mix(end[i].z,LZ[i],rest);end[i].x*=mix(1,.86f,kit);}
 // Bent far down, the front of the chest gives way instead of folding.
 for(int i=4;i<8;i++)body[i].down*=1-(i==4?.10f:.32f)*mx(rest,.8f*meal);
 Plan plan={body,6,11,
  {-.29f,.098f,.620f,.262f,.252f,.170f,.20f,{.128f,.076f,.047f,.037f,.043f},1.38f,.022f,.10f},
  {.235f,.112f,.610f,.240f,.228f,.182f,0,{.108f,.068f,.048f,.038f,.043f},1.28f,.026f,.16f},
  Way::Paw,.30f,mix(mix(.42f,.10f,air),.02f,rest),.36f,1.05f,.18f,.035f*(1-air)};
 Leg *const pair[]={&plan.hind,&plan.fore};
 for(Leg *l:pair)for(float &r:l->r)r*=mix(mix(.94f,1.04f,bull),1.10f,kit);
 // Nothing touches the ground in the air, so no shadow lies under the feet.
 Beast b=begin(139,plan,a.self,a.x,a.y,a.z,a.k,a.phase,air>.25f?mx(a.d,93):a.d,a.id);
 b.lod=a.d/bonds::detail();b.detail();b.legSides=b.close?8:b.near?6:crowdLOD>1?3:b.far?4:5;
 const float land=1-air,k=b.k,alive=foldBody>0?0:1;
 b.move.go*=land;b.move.trot*=land;b.move.gallop*=land;b.bob*=land;b.pitch*=land;b.arch*=land;b.brace*=land;
 if(!rider)b.bob-=.035f*amp*sin1(beat-.4f);
 const bool red=seed>.5f;
 const V hide0=mix(red?rgb(0x9c2a2b):rgb(0x2b7a50),red?rgb(0xb8433a):rgb(0x459a62),kit),dark=red?rgb(0x4c1420):rgb(0x123c33),lit=red?rgb(0xcf5a3e):rgb(0x6cab5c),plate=red?rgb(0xe8c48c):rgb(0xe2d596),horn=red?rgb(0x3b2a2a):rgb(0x8c7350),bone=red?rgb(0xcdb591):rgb(0xefe0b8),ink=rgb(0x16110f);
 auto coat=[&](const Spot &s){
  const float n=blot(s.x,s.y,s.z,.075f,3),f=blot(s.x,s.y,s.z,.035f,8);
  V c=mix(hide0,dark,.55f*edge(.25f,1.f,s.top)+.30f*edge(.5f,.72f,n));
  c=mix(c,lit,.42f*edge(.55f,.78f,f)*edge(.9f,.3f,s.top)+.22f*edge(.35f,-.2f,s.top));
  if(s.u<0)c=mix(c,dark,.45f*edge(.1f,.8f,sin1(s.u*44))*edge(-.7f,.2f,s.top)+.3f*edge(-.5f,-1.f,s.u));
  else c=mix(c,dark,.34f*edge(.35f,.85f,sin1(s.u*46+1.5f*n))*edge(-.1f,.5f,s.top));
  // Pale underneath, from the chin to the first half of the tail.
  const float under=s.u<0?edge(-.45f,-.85f,s.top)*edge(-.85f,-.3f,s.u):s.u<.52f?edge(.505f,.445f,s.z):edge(-.45f,-.80f,s.top);
  return mix(c,mix(plate,hide0,.18f),.85f*under);
 };
 V color;const float turned=(seed>.5f?1:-1)*rest*alive,side=bonds::collared(color)?0:.16f*turned;
 const V shift=axisY*side;
 const CrocodileSkin skin{b,coat,end,7,mix(.42f,.10f,air),3.f*turned+.5f*(seed-.5f),b.close?17:b.near?14:crowdLOD>1?3:b.far?5:9};
 {
  const KomodoSkin all{skin,shift,.55f};const bool close=b.close;b.close=false;
  hide(b,a.x,a.y,a.heading,a.id,Dye(&all,komodoSew));b.close=close;b.joint=b.joint+shift;
 }
 // The last ring of the tail, for the leaf.
 V tip={},from={};for(int i=0;i<sleeve.sides;i++){tip=tip+sleeve.p[0][i]*(1.f/sleeve.sides);from=from+sleeve.p[1][i]*(1.f/sleeve.sides);}
 if(crowdLOD<2){
  const float tall=mix(mix(.060f,.082f,bull),.034f,kit),seat=rider?.12f:.50f;
  iguanaCrest(b,skin.rows,{.965f,-.93f,.93f,b.close?.021f:b.near?.028f:.055f,.62f,.05f,b.close?27:b.near?20:b.far?6:11},[&](float u){
   const float at[]={-.95f,-.5f,0,.12f,.30f,.48f,.62f,.85f,1},h[]={.34f,.66f,.90f,seat+.2f,seat,seat+.2f,.95f,1,.55f};
   return tall*curve(h,at,9,u);
  },mix(dark,horn,.35f),mix(horn,bone,.55f));
 }
 if(b.near){
  // Broad plates under throat, belly and tail. Each lies over the next one.
  Fans f(6);const int n=b.close?28:18;const float fold=1-.8f*mx(b.eat,rest);
  for(int i=0;i<n;i++){
   const float v=(i+.5f)/n,u=mix(.93f,-.42f,v),du=.70f*1.35f/n,wide=u>0?mix(.62f,.74f,sm(.6f,.3f,u)):mix(.60f,.34f,-2*u);
   const float keep=mix(fold,1,mx(sm(.62f,.72f,u),sm(.42f,.32f,u)));auto put=[&](float x,float y,float up,V c){const CrocodilePlace o=beardedDragonOn(skin.rows,u+x*du,-PI*.5f+y*wide);return bodyChip::Knot{o.p+o.n*(k*up*keep),norm(o.n+o.along*(x*-.35f)),c};};
   const V c=plate*(.96f+.08f*(i&1)),low=mix(plate,hide0,.42f)*.86f;auto *m=f.add(put(0,0,.013f,c));
   static constexpr float X[]={1,1,1,-1,-1,-1,1},Y[]={-.8f,0,.8f,1,0,-1,-.8f};
   for(int e=0;e<7;e++)m[e]=put(X[e],Y[e],X[e]>0||Y[e]?-.005f:.014f,X[e]>0?low:mix(c,low,Y[e]?.6f:.1f));
  }
 }
 if(b.close){
  // Raised shields on both sides of the spine and over the shoulders.
  static constexpr BeardedDragonRow rows[]={{.86f,1.00f,-.40f,1.00f,21,.0400f,.013f,1.6f,.6f},{.54f,.46f,.02f,.46f,11,.0420f,.012f,1.6f,.6f}};
  beardedDragonSpikes(b,skin.rows,rows,2,1,mix(hide0,dark,.60f),mix(hide0,lit,.45f));
 }
 if(crowdLOD<2){
  // The leaf: broad in the middle, on edge, with a ridge along it.
  const V d=norm(tip-from),flat=norm(axisZ*.85f+axisY*.5f),wide=norm(flat-d*dot(flat,d)),thin=cross(d,wide);const float g=mix(1,.75f,kit)*k;
  static constexpr float X[]={-.05f,.03f,.10f,.20f,.32f},W[]={.008f,.060f,.092f,.062f,.002f};
  open(b.near?8:4);
  for(int i=0;i<5;i++){if(b.far&&i==1)continue;V p=tip+d*(X[i]*g);const float low=mx(0,W[i]*.8f-(dot(p-origin,axisZ)/dot(axisZ,axisZ)))*alive*land;ring(p+axisZ*low,wide*g,thin*g,W[i],.012f,.012f,{i/4.f,0,0,0,0,0});}
  stitch([&](const Spot &s){return mix(mix(dark,horn,.4f),red?lit:mix(lit,plate,.3f),.75f*ab(s.top)*sm(0,.3f,s.u));});
 }
 auto limb0=[&](const Spot &s){
  V c=mix(hide0,dark,.18f+.55f*sm(.45f,1.f,s.u)+.25f*edge(.5f,.75f,blot(s.x+s.z,s.y,s.z,.05f)));
  return mix(c,lit,.30f*edge(.1f,.8f,sin1(s.u*52))*edge(.25f,.4f,s.u));
 };
 {
  // On the ground it steps like a cat. In the air the hind legs trail and the
  // forelegs are drawn up. Close to the ground all four reach down for it.
  // legs() goes through hind right, hind left, fore right, fore left: after
  // the first place of one leg is painted, the next one is made ready.
  const Move walk=b.move;const float level=b.z;int ready=-9;
  plan.hind.lean=mix(plan.hind.lean,mix(.1f,-1.5f,high),air);
  auto prepare=[&](int i,int j){
   if(air<=0)return;
   const Foot g=foot(walk,i,j,i>0?plan.fore.z:plan.hind.z);const float sway=.02f*sin1(beat-1.1f+.6f*j+i);
   const float reach=mix(g.reach,(i>0?mix(.03f,.07f,high):mix(-.06f,-.44f,high))+sway,air),up=mix(g.lift,(i>0?mix(-.03f,.32f,high):mix(-.05f,.35f,high))+sway,air);
   Move &m=b.move;m.trot=m.gallop=0;m.duty=1;m.sweep=4*reach;m.cycle=.25f+(i>0?j>0?.25f:.75f:j>0?0:.5f);
   b.z=origin.z+(up+.22f*air)*k;
  };
  prepare(-1,-1);
  // In the thick of a crowd the legs end without feet.
  if(crowdLOD>1)plan.way=Way::Scurry;
  const bool close=b.close;b.close=false;b.legSides=close?7:b.legSides;
  legs(b,coat,[&](const Spot &s,int i,int j){
   const int now=i*2+j;if(now!=ready){ready=now;if(j<0)prepare(i,1);else if(i<0)prepare(1,-1);}
   return limb0(s);
  },[&](int i,int j,const Leg &l){
   if(crowdLOD>1)return;
   const V O=origin,X=axisX,Y=axisY,Z=axisZ;const float t=j*(i>0?.10f:.16f)*land,c=cos1(t),s=sin1(t),h=mx(.012f,l.r[4]*.55f),fall=(i>0?1.25f:mix(.5f,1.95f,high))*air,fc=cos1(fall),fs=sin1(fall);
   const V x=X*c+Y*s;axisY=Y*c-X*s;axisX=x*fc-Z*fs;axisZ=Z*fc+x*fs;origin=O+Z*h-axisZ*h;
   const V toe=mix(hide0,dark,.70f);
   if(b.near)crocodileFoot(b,l.r[4]*1.22f,4,mix(.52f,.22f,air),.072f,false,toe,bone);
   else{const float r=l.r[4];rod(pos(-r,0,.8f*r),pos(2.3f*r,0,.45f*r),k*r,k*r*.8f,toe,b.far?3:4);}
   origin=O;axisX=X;axisY=Y;axisZ=Z;
  });
  b.move=walk;b.z=level;b.close=close;
 }
 {
  const float half=foldBody>0?.12f:0;
  DragonWings w={mx(half,sm(0,1,air)),.11f+.52f*amp*lift,.05f+.62f*amp*sin1(beat-.70f),.34f*amp*sin1(beat-1.35f),mx(0,sin1(beat+1.2f))*amp,(-.02f-.10f*sin1(beat+1.35f))*amp+.035f*air,mix(1,.80f,kit)};
  w.arm+=.05f*b.idle.breath*land;
  if(dragonStretch>0){w.open=mx(w.open,dragonStretch);w.arm+=.30f*dragonStretch*land;w.hand+=.16f*dragonStretch*land;}
  w.bone=mix(hide0,dark,.55f);w.skin=red?rgb(0x8d2f2c):rgb(0x4a7a48);w.inside=red?rgb(0xd98a4c):rgb(0xd2ab58);w.claw=bone;w.root=mix(hide0,dark,.25f);
  dragonWings(b,w);
 }
 // It holds its food down and tears: a quick jerk back, then a new hold.
 const float bite=T*.62f+seed,part=bite-fl(bite),tear=encounter::drinking?0:b.eat*alive*land*sm(0,.30f,part)*(1-sm(.36f,.9f,part));
 const float gape=!alive?.08f:(encounter::drinking?.05f:.22f+.10f*sin1(5.1f*T+own)-.17f*tear)*b.eat+(.06f*air+.5f*mx(yawn,dragonStretch*land))*(1-b.eat);
 b.headAngle-=.30f*tear+.45f*gape*(1-b.eat)+.30f*yawn;b.headYaw+=.22f*tear*sin1(2.1f*fl(bite)+own)+.55f*turned;
 {
  Head head(b);
  const float big=mix(mix(1.02f,1.10f,bull),1.34f,kit);axisX=axisX*(big*(1-.14f*kit));axisY=axisY*big;axisZ=axisZ*big;b.k*=big;
  static constexpr Station upper[]={{-.105f,-.002f,.062f,.060f,.060f},{-.04f,.010f,.090f,.080f,.060f},{.03f,.015f,.098f,.080f,.048f},{.09f,.006f,.083f,.064f,.042f},{.15f,-.006f,.063f,.048f,.034f},{.215f,-.014f,.054f,.041f,.031f},{.275f,-.015f,.056f,.043f,.032f},{.318f,-.021f,.046f,.036f,.029f},{.345f,-.031f,.021f,.017f,.015f}};
  static constexpr Station lower[]={{-.09f,-.050f,.066f,.022f,.044f},{-.02f,-.053f,.087f,.026f,.046f},{.06f,-.053f,.074f,.021f,.036f},{.14f,-.051f,.054f,.013f,.028f},{.22f,-.050f,.046f,.011f,.025f},{.28f,-.049f,.040f,.010f,.022f},{.314f,-.047f,.018f,.006f,.010f}};
  const V face=mix(hide0,lit,.12f),gum=rgb(0x9c3f3f),brow=mix(hide0,dark,.55f);
  iguanaJaws(b,upper,9,lower,7,gape,{-.05f,0,-.035f},[&](const Spot &s){
   V c=mix(face,dark,.55f*edge(.35f,1.f,s.top)+.25f*edge(.5f,.74f,blot(s.x,s.y,s.z,.035f,9)));
   c=mix(c,lit,.45f*edge(.05f,-.45f,s.top)*edge(-.04f,.06f,s.x));
   return mix(c,ink,.7f*edge(-.74f,-.94f,s.top)*edge(-.05f,.02f,s.x));
  },[&](const Spot &s){return mix(mix(mix(face,lit,.3f),plate,.85f*edge(-.15f,-.65f,s.top)),gum,edge(.78f,.95f,s.top));});
  if(!b.far)crocodileEye(b,{.088f,.0735f,.030f},b.near?.0285f*(1+.22f*kit):.014f,rgb(0xf2ae2e),brow,.36f,.24f);
  // The horns, and behind the jaw a fan of short ones.
  const float len=mix(mix(.24f,.44f,bull),.075f,kit);const V back=norm(axisX*-.95f+axisZ*.14f)*b.k,rise=axisZ;
  for(int j=-1;j<=1;j+=2){
   dragonHorn(b,pos(-.035f,j*.050f,.062f),norm(back+axisY*(j*.30f))*b.k,rise,len,mix(mix(.027f,.034f,bull),.020f,kit),horn,bone);
   if(!b.near)continue;
   for(int i=0;i<3;i++){
    const V o=pos(-.050f-.004f*i,j*(.074f+.004f*i),.020f-.036f*i);const V d=norm(axisX*-.85f+axisY*(j*(.55f+.1f*i))+axisZ*(.35f-.32f*i))*b.k;
    dragonHorn(b,o,d,rise*.3f,mix(mix(.085f,.11f,bull),.035f,kit)*(1-.16f*i),.0150f,mix(brow,horn,.5f),bone,true);
   }
   // Brow, nostril with embers deep inside, and the corner of the mouth.
   const V b0[]={pos(.128f,j*.054f,.042f),pos(.096f,j*.076f,.063f),pos(.045f,j*.084f,.069f),pos(-.020f,j*.090f,.078f)};const float br[]={.006f,.0125f,.0155f,.002f};
   hose(b0,br,4,[&](const Spot &t){return mix(brow,horn,sm(.6f,1.f,t.u));},6);
   oval(pos(.298f,j*.030f,.016f),{.025f,.019f,.016f},mix(face,dark,.40f),8);
   oval(pos(.312f,j*.0385f,.0185f),{.0095f,.0085f,.0075f},mix(ink,rgb(0xff8a2a),alive*(.18f+.30f*sm(.2f,1.f,b.idle.breath))),6);
  }
  if(b.near){
   Fans f(4);const V foot=rgb(0xd8c79c),tooth=rgb(0xfaf3dd);
   static constexpr float X[]={.100f,.135f,.170f,.205f,.240f,.276f,.305f},Z[]={.55f,.75f,.9f,.75f,1.f,1.45f,.8f};
   for(int i=0;i<7;i++)for(int j=-1;j<=1;j+=2)
    crocodileScale(f,pos(X[i],j*crocodileWide(upper,9,X[i])*.88f,-.040f),norm(axisZ*-1.f+axisY*(.16f*j)),axisX,b.k*.0085f*Z[i],b.k*.0070f*Z[i],b.k*.026f*Z[i],b.k*.004f,foot,tooth);
   // Two fangs of the lower jaw stand outside the lip, and small scales run
   // down the bridge of the nose.
   for(int j=-1;j<=1;j+=2)crocodileScale(f,pos(.255f,j*.0500f,-.052f),norm(axisZ+axisY*(.15f*j)),axisX,b.k*.0085f,b.k*.0070f,b.k*.030f,b.k*.004f,foot,tooth);
   for(int i=0;i<4;i++)crocodileScale(f,pos(.265f-.050f*i,0,.025f+.0105f*i+.006f*(i>2)),norm(axisZ),axisX,b.k*.018f,b.k*.012f,b.k*(.020f-.002f*i),b.k*.012f,brow,horn);
  }
  b.k/=big;
 }
 resting=before;
}
}
