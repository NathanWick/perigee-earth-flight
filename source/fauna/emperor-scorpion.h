#pragma once
#include "red-king-crab.h"
// Emperor scorpion. Glossy blue-black, with broad rough reddish claws, a head
// plate with two small eyes, seven plates along the back and a tail of five
// segments that ends in a bulb and a sting. Other scorpions fill in a kind.
namespace beasts {
struct EmperorScorpionKind {
 const Station *head;int heads;    // The head plate and
 const Station *back;int backs;    // the seven plates behind it, both tail to nose.
 const RedKingCrabLeg *legs;       // Four pairs.
 RedKingCrabClaw claw;
 V hand;float turn;                // Where the left wrist is held, and how far the claw turns in.
 float tail[6],girth[6];           // Length and half width of its five segments and the sting's bulb.
 float raise[6];                   // How steeply each of them stands: 0 back, PI/2 up, PI ahead.
 float rough;                      // Length of the grains on the claws, 0 for smooth ones.
 V shell,gloss,skin,belly,palm,tips,leg,bulb,sting;
};
void emperorScorpion(const Call &a,const EmperorScorpionKind &q){
 Beast b=loose(a,.42f);const float k=b.k;const bool dead=foldBody>0;
 if(!a.swimming)contact(a.x,a.y,.55f*k,.36f*k,a.d,a.z,rgb(0x3c4833),true);
 const float own=TAU*b.idle.seed,go=b.move.go,rest=dead?0:b.rest,eat=dead?0:b.eat*(1-go)*(1-rest);
 const float alarm=dead?0:encounter::gaze(a.x,a.y,a.heading,a.id).weight*(1-eat);
 const RedKingCrabFrame f=redKingCrabStand(b,dead?.04f:.140f*rest+.030f*eat-.012f*alarm*(1-rest),.07f*eat-.05f*alarm*(1-rest));
 Fans fans(b.close?4:3);
 Beast lean=b;lean.close=false; // Limbs keep the simpler section, so eight legs stay light.
 Beast plain=lean;plain.far=!b.near;
 // Light lies along the top of every hard part.
 auto gloss=[&](V c,float top){return mix(c,q.gloss,.62f*edge(.66f,1.f,top));};
 {
  RedKingCrabOn on(f);
  const RedKingCrabShell back(q.back,q.backs);
  const float x0=q.back[0].x,x1=q.back[q.backs-1].x;
  auto plate=[&](const Spot &s,float hard){
   // Soft skin shows between the plates and along the sides.
   const V top=mix(q.skin,gloss(q.shell,s.top),hard);
   return mix(mix(q.belly,q.shell,.25f*hard),mix(q.skin,top,edge(-.30f,.12f,s.top)),edge(-.75f,-.35f,s.top));
  };
  const float h0=q.head[0].x,h1=q.head[q.heads-1].x,ex=mix(h0,h1,.56f),hw=q.head[q.heads/2].w;
  if(b.far){
   Station all[14];int n=0;for(int i=0;i<q.backs-1;i++)all[n++]=q.back[i];for(int i=1;i<q.heads;i++)all[n++]=q.head[i];
   const RedKingCrabShell whole(all,n);whole.strap(b,h0+.03f);whole.draw(b,[&](const Spot &s){return plate(s,1);});
  }
  else{
   static constexpr float at[]={.04f,.30f,.84f,1},out[]={.014f,.009f,.001f,-.010f};
   open(b.close?14:b.near?10:6);
   for(int i=6;i>=0;i--)for(int e=0;e<4;e++){
    if(e==1||!b.near&&e==2)continue;
    const float u=(i+1-at[e])/7;
    back.hoop(mix(x1,x0,u*(.78f+.22f*u)),out[e]);
    for(int h=0;h<=sleeve.sides;h++)sleeve.at[sleeve.n-1][h].u=e<3;
   }
   stitch([&](const Spot &s){return plate(s,s.u);});
  }
  // A furrow down the head plate, and the low mound that carries the eyes.
  const RedKingCrabBump bumps[]={{ex,0,.045f,.045f,.026f},{mix(h0,h1,.22f),0,.07f,.030f,-.020f},{mix(h0,h1,.95f),0,.05f,.035f,-.022f},{mix(h0,h1,.30f),.55f*hw,.09f,.4f*hw,.012f}};
  const RedKingCrabShell head(q.head,q.heads,bumps,4);
  if(!b.far)head.strap(b,h0+.03f);
  if(!b.far)head.draw(b,[&](const Spot &s){
   V c=gloss(q.shell,s.top)*(1-.35f*sat(-head.swell(s.x,s.y)*50));
   return mix(q.belly,c,edge(-.60f,-.10f,s.top));
  },8,14);
  for(int j=-1;j<=1;j+=2){
   if(crowdLOD<2&&!b.far){
    const V e=head.on(ex,PI/2-.13f*j);
    redKingCrabEye(plain,e-axisZ*.014f,e+axisY*(.012f*j)+axisZ*.001f,b.near?.024f:.018f,mix(q.shell,q.bulb,.3f),rgb(0x120d0c));
   }
   if(!b.near)continue;
   // Two of the tiny eyes at each front corner, and the jaws, which work as it eats.
   if(b.close)for(int i=0;i<2;i++){const float x=h1-.030f-.026f*i,t=PI/2-j*(1.12f+.04f*i);redKingCrabThorn(fans,head.on(x,t),head.normal(x,t),.010f,.012f,q.sting,q.gloss);}
   const float w=q.head[q.heads-1].w,z=q.head[q.heads-1].z,chew=eat*.012f*sin1(T*6+j*1.57f);
   const V p[]={pos(h1-.04f,.42f*w*j,z-.005f),pos(h1+.020f+chew,.45f*w*j,z),pos(h1+.055f+chew,.42f*w*j,z-.012f),pos(h1+.085f+chew,.20f*w*j,z-.045f)};
   const float r[]={.36f*w,.36f*w,.24f*w,.004f};
   hose(p,r,4,[&](const Spot &s){return mix(gloss(mix(q.palm,q.bulb,.15f),s.top*.8f),q.sting,edge(.65f,1,s.u));},b.close?7:5);
  }
 }
 // ---- Tail: carried over the back, laid down in a loose curl at rest.
 {
  const Station &e=q.back[0];const float low=origin.z+.8f*q.girth[4]*k;const float hand=b.idle.seed<.5f?1:-1;
  V J[8],d={},in={};J[0]=f.at({e.x+.03f,0,e.z});
  const float up=1/k,lift=dead?.55f:bonds::ridden()?.62f:mix(1.f,.88f,go)-.05f*eat;
  float yaw=0;const bool flat=b.far;
  for(int i=0;i<6;i++){
   const float lag=.07f*i,s=dead?0:.050f*b.move.wave(1,.1f-lag)+.022f*(1-go)*sin1(T*.8f+own-.45f*i)*(1-.6f*rest);
   const float pitch=mix(q.raise[i]*lift+alarm*(.26f-.14f*i)+(dead?0:.020f*(1-go)*sin1(T*1.1f+own-.4f*i)+.03f*b.move.wave(2,-lag)),i?0:-.45f,rest*(1-.35f*alarm));
   yaw+=s+hand*rest*(i?.50f:.12f);
   const V back0=axisX*(-cos1(yaw)*up)+axisY*(sin1(yaw)*up);
   d=back0*cos1(pitch)+axisZ*(sin1(pitch)*up);in=back0*-sin1(pitch)+axisZ*(cos1(pitch)*up);
   if(i==5)break;
   J[i+1]=J[i]+d*(q.tail[i]*k);
   if(!dead)J[i+1].z=mx(J[i+1].z,low);
  }
  float r[10];for(int i=0;i<5;i++){r[2*i]=q.girth[i]*.88f;r[2*i+1]=q.girth[i];}
  static constexpr RedKingCrabSpine keel[]={{.80f,1.0f,.020f},{.80f,2.14f,.020f},{1.80f,1.0f,.022f},{1.80f,2.14f,.022f},{2.80f,1.0f,.022f},{2.80f,2.14f,.022f},{3.82f,1.0f,.020f},{3.82f,2.14f,.020f},{4.4f,-1.0f,.016f},{4.4f,-2.14f,.016f},{4.75f,-1.0f,.016f},{4.75f,-2.14f,.016f}};
  const V span=J[5]-J[0];
  auto coat=[&](const Spot &s){
   const float joint=ab(s.u-fl(s.u+.5f));
   return mix(gloss(q.shell,mx(s.top,-s.top)),q.skin,b.near&&s.u<4.9f?.55f*edge(.08f,.01f,joint):0);
  };
  if(flat){const V K[]={J[0],J[1],J[3],J[4],J[5]};const float R[]={r[0],r[1],r[2],r[4],r[5],r[6],r[7],r[9]};redKingCrabLimb(b,K,R,4,cross(axisY,span),coat,3,1);}
  else redKingCrabLimb(b,J,r,5,cross(axisY,span),coat,b.near?6:5,b.near?3:1,.95f,0,b.close?&fans:nullptr,keel,12,q.shell,q.skin);
  // Watched, it stands straighter and higher. The bulb swells outward, and the sting hooks back out again.
  static constexpr float P[][3]={{-.06f,0,.42f},{.12f,.10f,.84f},{.32f,.16f,1},{.50f,.10f,.80f},{.62f,-.02f,.42f},{.74f,-.08f,.25f},{.88f,-.02f,.15f},{1,.18f,.03f}};
  V p[8];float w[8];int n=0;const float L=q.tail[5],G=q.girth[5];
  for(int i=0;i<8;i++)if(b.near||(b.far?i%3==(i==7):!(i&1)||i==7)){p[n]=J[5]+d*(k*L*P[i][0])-in*(k*G*1.4f*P[i][1]);if(!dead)p[n].z=mx(p[n].z,origin.z+G*k*P[i][2]);w[n++]=G*P[i][2];}
  hose(p,w,n,[&](const Spot &s){return mix(gloss(q.bulb,.75f*ab(s.top)),q.sting,edge(.55f,.80f,s.u));},b.close?8:b.near?6:b.far?3:4,1,axisY);
 }
 // ---- Legs and claws
 redKingCrabLegs(lean,f,q.legs,4,[&](const Spot &s,int,int){
  V c=gloss(mix(q.shell,q.leg,sat(.25f+.25f*s.u)),s.top);
  const float joint=ab(s.u-fl(s.u+.5f));
  return b.near&&s.u>.5f&&s.u<3.5f?mix(c,q.skin,.45f*edge(.09f,.01f,joint)):c;
 },{0,.05f,.085f,.24f});
 for(int j=-1;j<=1;j+=2){
  const RedKingCrabClaw &c=q.claw;
  const float L=c.palm+c.finger,own2=own+(j>0?0:2.4f),pick=sin1(T*1.5f+own2),lift=sm(-.35f,.55f,pick);
  const float idle=.012f*sin1(T*.6f+own2),step=.014f*b.move.wave(1,j*.25f),nose=q.head[q.heads-1].x;
  V wrist=f.at({q.hand.x+idle+step-.04f*alarm,q.hand.y+.05f*alarm,q.hand.z+idle+.06f*alarm-.02f*rest},j),aim=norm(f.X-f.Y*((q.turn-.15f*alarm)*j)+f.Z*(-.10f+.22f*alarm+.08f*rest));
  float gape=.16f+.13f*sin1(T*.55f+own2)+.32f*alarm+.15f*b.idle.twitch(j)-.10f*rest;
  if(eat>.001f){
   // Down to the food, then up to the mouth, one claw after the other.
   const V way=norm(mix(f.X*.40f-f.Y*(.42f*j)-axisZ*.75f,f.X*-.35f-f.Y*(.95f*j)-f.Z*.12f,lift));
   const V hold=mix(pos(nose+.30f,.08f*j,.020f),f.at({nose+.10f,.015f,q.head[0].z-.05f},j),lift)+axisZ*(.16f*lift*(1-lift));
   wrist=mix(wrist,hold-way*(k*L),eat);aim=mix(aim,way,eat);
   gape=mix(gape,.10f+.40f*sm(-.5f,-.95f,pick),eat);
   if(b.near)oval(hold-way*(k*.02f),{.024f*eat,.020f*eat,.018f*eat},rgb(0xc9a071),5);
  }
  if(dead){wrist=f.at({q.hand.x-.08f,q.hand.y*.8f,q.hand.z-.08f},j);aim=f.X*.6f-f.Y*(.7f*j)-f.Z*.3f;gape=.3f;}
  redKingCrabClaw(lean,f,c,j,wrist,aim,gape,[&](const Spot &s){
   // top is an edge of the hand, side its upper or lower face.
   if(s.u<2)return gloss(mix(q.shell,q.palm,.35f*s.u),s.top);
   const V h=mix(q.palm,q.gloss,.30f*edge(.5f,1,ab(s.side)));
   return mix(h,q.tips,s.u>4?edge(4.15f,4.8f,s.u):edge(2.9f,3.7f,s.u));
  },{.1f,.9f,.35f});
  if(!b.close||q.rough<=0)continue;
  // Coarse grains in rows over the top of the hand.
  const V A=norm(aim);V d=wrist-f.at(c.root,j);const float len=root(dot(d,d)),far=.985f*k*(c.upper+c.lower);
  if(len>far)wrist=wrist+d*(far/len-1);
  const V up=norm(f.Z-A*(dot(f.Z,A)/dot(A,A))),out=norm(cross(up,A));
  for(int i=0;i<16;i++){
   const float u=.20f+.19f*(i/4)+.04f*(i&1),v=(i%4-1.5f)*.50f+.10f*sin1(5*i),fat=.55f+.45f*sin1(PI*mn(1,.12f+u*.85f)),z=root(mx(0,1-v*v));
   redKingCrabThorn(fans,wrist+A*(k*c.palm*u)+out*(k*c.deep*fat*v)+up*(k*c.wide*fat*z*.97f),up*z+out*(v*.8f)+A*.25f,q.rough,q.rough*.62f,q.palm*.9f,mix(q.palm,q.gloss,.55f));
  }
 }
}
void draw98(const Call &a){
 const bool male=a.self.male();const float kid=1-sm(.10f,.40f,a.self.age),fat=male?.94f:1.08f;
 static constexpr Station head[]={{.085f,.300f,.165f,.090f,.090f},{.15f,.302f,.200f,.112f,.105f},{.25f,.302f,.192f,.112f,.105f},{.33f,.300f,.168f,.098f,.092f},{.40f,.296f,.138f,.076f,.072f},{.425f,.292f,.115f,.052f,.052f}};
 Station back[]={{-.520f,.292f,.070f,.050f,.050f},{-.460f,.292f,.115f,.076f,.070f},{-.36f,.294f,.178f,.104f,.100f},{-.22f,.296f,.215f,.124f,.118f},{-.06f,.298f,.218f,.126f,.120f},{.06f,.300f,.196f,.112f,.110f},{.130f,.300f,.160f,.090f,.095f}};
 for(int i=1;i<6;i++)back[i].w*=fat;
 static constexpr RedKingCrabLeg legs[]={
  {{.315f,.120f,.245f},{.52f,.46f,0},{.52f,.50f,0},.23f,.25f,.15f,.34f,.020f,.32f,{.042f,.040f,.036f,.036f,.029f,.022f,.019f,.004f},.008f},
  {{.230f,.140f,.240f},{.27f,.60f,0},{.28f,.62f,0},.25f,.29f,.17f,.34f,.022f,.32f,{.044f,.042f,.038f,.038f,.030f,.023f,.020f,.004f},.008f},
  {{.145f,.145f,.240f},{-.06f,.65f,0},{-.05f,.66f,0},.27f,.31f,.18f,.34f,.022f,.32f,{.046f,.044f,.038f,.038f,.030f,.023f,.020f,.004f},.008f},
  {{.065f,.140f,.245f},{-.42f,.60f,0},{-.42f,.60f,0},.31f,.35f,.20f,.34f,.024f,.32f,{.048f,.046f,.040f,.040f,.031f,.024f,.021f,.004f},.008f}};
 const V black=mix(rgb(0x0b0f19),rgb(0x47454c),.50f*kid);
 const EmperorScorpionKind q={head,6,back,7,legs,
  {{.340f,.100f,.270f},.250f,.230f,.270f,.235f,.088f,.150f,{.046f,.056f,.058f,.062f},PI/2},{.520f,.335f,.285f},.34f,
  {.120f,.130f,.140f,.155f,.200f,.250f},{.070f,.066f,.063f,.061f,.058f,.070f},{.62f,1.28f,1.92f,2.50f,2.98f,4.25f},.016f,
  black,rgb(0x46597a),rgb(0x51474a),rgb(0x2a2226),mix(rgb(0x331a1d),rgb(0x6a443e),.5f*kid),rgb(0x120c0f),mix(rgb(0x1a141b),rgb(0x665450),.5f*kid),rgb(0x542414),rgb(0x1c0b09)};
 emperorScorpion(a,q);
}
}
