#pragma once
#include "bearded-dragon.h"
// Komodo dragon. A heavy grey-brown monitor on bowed legs: a long neck with
// loose folds of skin, a long flat blunt head, a tail flattened from the side
// and a yellow forked tongue. The young are dark with yellow-green bands.
namespace beasts {
// The skin of a crocodileSew with the neck pushed aside: shift is how far the
// skull moves, neck is where the neck begins, counted as u.
struct KomodoSkin {const CrocodileSkin &skin;V shift;float neck;};
void komodoSew(const void *own,bool,bool,bool,bool){
 const KomodoSkin &q=*(const KomodoSkin*)own;
 for(int r=0;r<sleeve.n;r++){
  const float f=sm(q.neck,1.f,sleeve.at[r][0].u);
  for(int i=0;i<=sleeve.sides;i++)sleeve.p[r][i]=sleeve.p[r][i]+q.shift*f;
 }
 crocodileSew(&q.skin,true,true,false,false);
}
// A roll of loose skin from (u0,t0) to (u1,t1), t as in beardedDragonSpikes.
// A round one hangs from side to side under the throat, and u1 is its middle.
struct KomodoFold {float u0,t0,u1,t1,wide;bool round;};
void komodoFolds(int rows,const KomodoFold *q,int count,float size,Dye coat){
 constexpr int n=8,most=12;static V p[most][n],up[most];static Spot at[most][n];float wide[most];int made=0;
 for(int e=0;e<count;e++)for(int j=0;j<(q[e].round?1:2);j++){
  if(made==most)break;
  for(int i=0;i<n;i++){
   const float v=float(i)/(n-1),t=mix(q[e].t0,q[e].round?-PI-q[e].t0:q[e].t1,v),u=mix(q[e].u0,q[e].u1,q[e].round?sin1(PI*v):v),turn=j?PI-t:t;
   const CrocodilePlace o=beardedDragonOn(rows,u,turn);
   p[made][i]=o.p;if(!i)up[made]=o.n;
   const int S=sleeve.sides;at[made][i]=sleeve.at[int(mn(sleeve.n-1,rows+(sleeve.n-1-rows)*u+.5f))][(int(fl(turn*S/TAU+.5f))+2*S)%S];
  }
  wide[made++]=q[e].wide*size;
 }
 for(int e=0;e<made;e++){
  float r[n];for(int i=0;i<n;i++)r[i]=wide[e]*root(mx(.01f,sin1(PI*i/(n-1))));
  hose(p[e],r,n,[&](const Spot &s){
   return coat(at[e][int(s.u*(n-1)+.5f)])*mix(1,mix(.58f,1.12f,sm(-.1f,.9f,s.top)),sm(0,.2f,s.u)*sm(1,.8f,s.u));
  },6,.85f,up[e]);
 }
}
void draw71(const Call &a){
 const float kit=1-sm(.10f,.34f,a.self.age),bull=a.self.male()?1-kit:0,heft=mix(mix(.93f,1.04f,bull),.80f,kit);
 Station body[]={
  {-.42f,.236f,.096f,.088f,.092f},{-.30f,.238f,.124f,.106f,.114f},{-.12f,.230f,.148f,.116f,.130f},{.08f,.232f,.146f,.117f,.130f},{.25f,.240f,.124f,.110f,.118f},
  {.36f,.256f,.100f,.091f,.114f},{.47f,.276f,.086f,.076f,.102f},{.58f,.296f,.083f,.069f,.080f}};
 Station end[]={{0,.236f,.096f,.088f,.092f},{.15f,.206f,.073f,.083f,.084f},{.40f,.140f,.045f,.067f,.066f},{.70f,.078f,.026f,.052f,.050f},{.96f,.046f,.015f,.035f,.034f},{1.16f,.022f,.008f,.018f,.017f},{1.27f,.008f,.003f,.005f,.005f}};
 for(Station &s:body){s.w*=heft;s.down*=mix(1,.92f,kit);}
 for(Station &s:end)s.w*=heft;
 Plan plan={body,5,8,
  {-.29f,.100f*heft,.225f,.168f,.158f,.050f,.08f,{.080f,.053f,.037f,.025f,.029f},1.25f,.215f,.95f},
  {.235f,.102f*heft,.225f,.158f,.150f,.046f,0,{.068f,.048f,.034f,.024f,.028f},1.20f,.200f,.95f},
  Way::Scurry,.1f,.08f,.26f,.62f,.12f,.085f};
 Leg *const pair[]={&plan.hind,&plan.fore};
 for(Leg *l:pair)for(float &r:l->r)r*=mix(mix(.95f,1.03f,bull),.84f,kit);
 Beast b=begin(71,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 const float own=TAU*b.idle.seed,k=b.k,go=b.move.go,alive=foldBody>0?0:1,meal=bonds::active?sat(bonds::active[11]):feeding;
 // The faster it goes, the higher it carries its belly and the closer its
 // feet come in. A rider's seat stays where it is.
 const float high=(.35f*go+.65f*b.move.trot*go)*(b.ride<1?.3f:1);
 b.bob+=.050f*high;
 for(Leg *l:pair){l->splay+=.12f*b.rest-.105f*high;if(!alive)l->y=.17f;l->sprawl-=.35f*high;}
 // Resting, chin and belly lie on the ground. Now and then it looks up.
 const float chin=b.rest*alive*(1-sm(.6f,.95f,sin1(T*.15f+own))),low=.030f*go*(1-meal);
 static constexpr float hang[]={.16f,.55f,1};
 for(int i=0;i<3;i++){body[5+i].z-=hang[i]*(.125f*chin+low);body[5+i].up*=mix(1,.92f,kit);}
 // It tears at its food: a quick jerk back, then it takes a new hold.
 const float beat=T*.62f+b.idle.seed,part=beat-fl(beat),tear=encounter::drinking?0:meal*alive*sm(.0f,.30f,part)*(1-sm(.36f,.90f,part));
 b.pitch+=.05f*tear;
 V color;const float sway=bonds::collared(color)?0:.040f*b.move.wave(1,.02f);
 const V shift=axisY*(sway+.022f*tear*sin1(2.1f*fl(beat)+own))-axisX*(.050f*tear)+axisZ*(.030f*tear);
 const V grey=mix(mix(rgb(0x746a58),rgb(0x77654d),.6f*(1-bull)),rgb(0x57523a),kit),dark=mix(rgb(0x3f3a32),rgb(0x25241d),kit),rust=mix(rgb(0x8d6a4a),rgb(0x6e6236),kit),dust=mix(rgb(0xa79a80),rgb(0xc3b660),kit),lime=rgb(0xc2c052),ink=rgb(0x14110f);
 const bool far=b.far;
 auto coat=[&](const Spot &s){
  const float n=blot(s.x,s.y,s.z,.085f,3),f=blot(s.x,s.y,s.z,.045f,8);
  V c=mix(grey,dark,.65f*edge(.47f,.70f,n));
  c=mix(c,rust,.62f*edge(.54f,.32f,n)*edge(.75f,.0f,s.top));
  c=mix(c,dust,.34f*edge(.55f,.78f,f)+.16f*edge(.3f,1.f,s.top));
  if(s.u<0){
   const float band=far?.5f:edge(-.35f,.35f,sin1(-s.u*TAU*7+.8f));
   c=mix(c,mix(dark,lime,band),.85f*kit*sm(0,.08f,-s.u));
   return mix(c,dark,(1-kit)*(.28f*(1-band)+.25f*edge(-.5f,-1.f,s.u)));
  }
  // Belly and throat are paler, with dust from the ground.
  c=mix(c,mix(dust,grey,.35f),.62f*edge(.165f,.115f,s.z)*edge(.80f,.65f,s.u)+.45f*edge(-.35f,-.9f,s.top)*edge(.65f,.80f,s.u));
  c=mix(c,mix(dark,grey,.25f),.55f*kit*edge(-.2f,.2f,s.top));
  return mix(c,mix(grey,dust,.28f),.7f*(1-kit)*edge(.82f,1.f,s.u));
 };
 const int seen=crowdLOD;if(far)crowdLOD=2;
 const CrocodileSkin skin{b,coat,end,7,.50f,1.5f*(b.idle.seed-.5f),b.close?21:b.near?15:far?4:7};
 crowdLOD=seen;
 {
  const KomodoSkin all{skin,shift,.60f};const bool close=b.close;b.close=false;
  hide(b,a.x,a.y,a.heading,a.id,Dye(&all,komodoSew));b.close=close;b.joint=b.joint+shift;
 }
 if(b.near){
  if(kit>.05f){
   // Yellow-green eyespots in rows across the back of a young one.
   BeardedDragonMark spots[24];int n=0;
   for(int r=0;r<8;r++)for(int c=0;c<3;c++){
    const float w=rand1(U(r*7+c*3+2));
    spots[n++]={.07f+.105f*r+.02f*(c&1)+.018f*(w-.5f),1.22f-.52f*c+.10f*(w-.5f),.014f+.013f*w,.12f+.11f*w};
   }
   beardedDragonMarks(b,skin.rows,spots,n,lime,mix(lime,dark,1-.65f*kit),.003f*kit);
  }
  // Pleats at the throat, in front of the shoulders and along the flanks.
  static constexpr KomodoFold folds[]={
   {.925f,.05f,.900f,0,.0120f,true},{.860f,.40f,.830f,0,.0160f,true},{.795f,.65f,.755f,0,.0190f,true},{.730f,.95f,.690f,0,.0200f,true},{.170f,-.10f,.560f,-.16f,.0170f,false}};
  komodoFolds(skin.rows,folds,5,mix(mix(.95f,1.12f,bull),.45f,kit),coat);
 }
 auto limb=[&](const Spot &s,int,int j){
  V c=mix(grey,dark,.25f+.45f*edge(.45f,.75f,blot(s.x+s.z,s.y,s.z,.06f)));
  c=mix(c,lime,.55f*kit*edge(.3f,.8f,sin1(s.u*34+own))*edge(.2f,.35f,s.u));
  return mix(c,dust,.30f*edge(-.2f,-.9f,s.side*j));
 };
 static constexpr IguanaFoot hind={{-.42f,-.16f,.10f,.36f,.95f},{.62f,.85f,1,.95f,.72f},.088f,.0135f,.036f,0},fore={{-.72f,-.34f,.0f,.34f,.76f},{.78f,.95f,1,.95f,.80f},.066f,.0135f,.036f,0};
 {
  const bool close=b.close;b.close=false;if(far)crowdLOD=2;if(!b.near)b.legSides=4;
  if(close)b.close=true;
  iguanaLegs(b,coat,limb,hind,fore,.34f,.12f,mix(grey,dark,.55f),ink);
  b.close=close;crowdLOD=seen;
 }
 // It chews with its head down, and pants a little in the sun.
 const float pant=b.rest*alive*sm(.4f,.9f,sin1(T*.17f+own+2)),gape=!alive?.08f:(encounter::drinking?.05f:.16f+.08f*sin1(5.1f*T+own)-.12f*tear)*b.eat+.20f*pant*(1-b.eat);
 b.headAngle-=.34f*tear+.45f*gape*(1-b.eat);b.headYaw+=.15f*b.move.wave(1,.07f)+.20f*tear*sin1(2.1f*fl(beat)+own);
 {
  const V down=norm(axisZ)*-1.f;
  Head head(b);
  const float big=mix(mix(.98f,1.07f,bull),1.14f,kit);axisX=axisX*(big*(1-.13f*kit));axisY=axisY*big;axisZ=axisZ*big;b.k*=big;
  static constexpr Station upper[]={{-.13f,-.004f,.052f,.036f,.036f},{-.05f,.007f,.079f,.054f,.044f},{.02f,.011f,.080f,.053f,.043f},{.07f,.008f,.069f,.050f,.038f},{.12f,.003f,.058f,.043f,.033f},{.17f,.000f,.054f,.040f,.030f},{.215f,-.002f,.050f,.037f,.028f},{.250f,-.006f,.037f,.028f,.022f},{.268f,-.011f,.017f,.013f,.011f}};
  static constexpr Station lower[]={{-.11f,-.036f,.070f,.030f,.048f},{-.04f,-.036f,.079f,.028f,.046f},{.03f,-.037f,.069f,.020f,.036f},{.10f,-.036f,.054f,.011f,.025f},{.18f,-.034f,.049f,.009f,.020f},{.235f,-.032f,.034f,.007f,.014f},{.257f,-.031f,.016f,.004f,.007f}};
  const V face=mix(mix(grey,dust,.24f),mix(grey,dark,.35f),kit),lip=mix(mix(face,dust,.55f),lime,.35f*kit),gum=rgb(0xc98a80);
  iguanaJaws(b,upper,9,lower,7,gape,{-.05f,0,-.03f},[&](const Spot &s){
   V c=mix(face,dark,.34f*edge(.50f,.75f,blot(s.x,s.y,s.z,.035f,9)));
   c=mix(c,lip,edge(.05f,-.50f,s.top)*edge(-.06f,.04f,s.x));
   c=mix(c,lime,.40f*kit*edge(.3f,.8f,sin1(s.x*60)));
   return mix(c,ink,.75f*edge(-.70f,-.92f,s.top)*edge(-.07f,.0f,s.x));
  },[&](const Spot &s){return mix(mix(mix(lip,face,.45f*edge(-.8f,.1f,s.top)),coat({.97f,0,0,.2f,s.side,s.top}),edge(.03f,-.06f,s.x)),gum,edge(.80f,.95f,s.top));});
  const V brow=mix(face,dark,.08f);
  if(b.near){
   for(int j=-1;j<=1;j+=2){
    // Brow, ear and nostril.
    oval(pos(.040f,j*.052f,.038f),{.066f,.020f,.0140f},brow,9);
    oval(pos(-.060f,j*.0785f,.008f),{.010f,.006f,.016f},ink,7);
    oval(pos(.228f,j*.038f,.012f),{.0105f,.0060f,.0070f},ink,6);
   }
   // The tongue slips out, waves up and down, and slips back in.
   const float t=T*.42f+b.idle.seed*3,v=t-fl(t),out=alive*(1-b.eat)*sm(.0f,.13f,v)*(1-sm(.30f,.43f,v)),bow=.30f*sin1(T*9.f)*out,l=.012f+.150f*out;
   const V yellow=rgb(0xe3b13c);auto on=[&](float x,float y){return pos(.236f+l*x,y*out,-.034f-l*(.25f*x*x)+l*bow*x*x);};
   const V stem[]={on(-.3f,0),on(.30f,0),on(.62f,0)};const float w[]={.0085f,.0080f,.0070f};
   hose(stem,w,3,[&](const Spot&){return yellow;},5,.5f);
   for(int j=-1;j<=1;j+=2){
    const V fork[]={on(.56f,j*.003f),on(.80f,j*.014f),on(1,j*.034f)};const float r[]={.0052f,.0042f,.0008f};
    hose(fork,r,3,[&](const Spot&){return yellow;},4,.6f);
    // Drool on the lips: longer while it eats or pants.
    const float drip=mx(.0f,1-kit)*alive*(.004f+.050f*mx(b.eat*(encounter::drinking?0:1),pant)*(.6f+.4f*sin1(T*.9f+j+own)));
    const V o=pos(j>0?.150f:.095f,j*(j>0?.041f:.047f),-.038f);const V s[]={o,o+down*(drip*.6f*b.k),o+down*(drip*b.k)};
    const float d[]={.0022f,.0011f,.0026f};hose(s,d,3,[&](const Spot&){return rgb(0xccd0c2);},4);
   }
  }
  if(!far)almond(b,{.066f,.0635f,.026f},b.near?.0205f*(1+.18f*kit):.012f,rgb(0x6f4722),brow,.34f,.52f,.02f);
  b.k/=big;
 }
}
}
