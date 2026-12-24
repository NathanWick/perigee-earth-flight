#pragma once
// Atlantic blue crab. A wide flat olive shell with a long spike on each side,
// slim blue claws, three pairs of walking legs, and a last pair flattened
// into paddles. It walks sideways while it faces forward.
#include "red-king-crab.h"
namespace beasts {
// A swimming leg on side j: two arm pieces, then a flat blade.
void blueCrabPaddle(const Beast &b,const RedKingCrabFrame &f,int j,float beat,float fold,Dye paint){
 const float k=b.k;
 const V J[]={f.at({-.165f,.180f,.325f},j),f.at({-.290f,mix(.400f,.330f,fold),.400f-.05f*fold+.03f*beat},j),f.at({-.385f,mix(.520f,.400f,fold),.335f-.10f*fold+.05f*beat},j)};
 static constexpr float R[]={.048f,.042f,.038f,.040f};
 if(!b.far)redKingCrabLimb(b,J,R,2,norm(f.Z),paint,b.close?6:b.near?5:3,b.near?3:1);
 // The blade twists as it sculls.
 const V way=norm(f.X*-.62f+f.Y*(j*(.70f-.45f*fold))+f.Z*(.10f+.42f*beat-.25f*fold));
 static constexpr float at[]={0,.04f,.10f,.17f,.25f,.31f,.345f},wide[]={.030f,.052f,.056f,.080f,.088f,.058f,.016f};
 V p[7];float r[7];int n=0;
 if(b.far){p[0]=J[0];r[0]=.04f;n=1;}
 for(int i=0;i<7;i++)if(b.near||(b.far?i==5:!(i&1))){p[n]=J[2]+way*(k*(at[i]-.01f))-f.Z*(.10f*at[i]*at[i]/.4f);r[n++]=wide[i];}
 hose(p,r,n,[&](const Spot &s){Spot q=s;q.u=2+s.u;return paint(q);},b.near?6:3,.20f,f.Z+f.X*(.55f*beat+.25f));
}
void draw56(const Call &a){
 Beast b=loose(a,.45f);const float k=b.k;const bool dead=foldBody>0;
 if(!a.swimming)contact(a.x,a.y,.50f*k,.56f*k,a.d,a.z,rgb(0x3c4833),true);
 const float kid=1-sm(.10f,.40f,a.self.age),own=TAU*b.idle.seed,rest=dead?0:b.rest,still=(1-b.move.go)*(1-rest),eat=dead?0:b.eat*still;
 const bool male=a.self.male();
 // Someone who comes near is met with raised, open claws.
 const auto look=encounter::gaze(a.x,a.y,a.heading,a.id);
 const float alarm=dead?0:sat(look.weight)*still*(1-eat);
 // Walking, it turns one side to the way it goes and keeps facing off it.
 const float turn=(b.idle.seed>.5f?1.32f:-1.32f)*(dead?0:b.move.go);
 const float ct=cos1(turn),st=sin1(turn);
 RedKingCrabFrame ways{origin,axisX*ct+axisY*st,axisY*ct-axisX*st,axisZ};
 const RedKingCrabOn sideways(ways);
 static constexpr Station body[]={{-.265f,.352f,.120f,.030f,.040f},{-.235f,.354f,.175f,.066f,.066f},{-.165f,.356f,.305f,.094f,.090f},{-.080f,.358f,.455f,.108f,.104f},{-.010f,.360f,.555f,.110f,.106f},{.045f,.362f,.572f,.106f,.102f},
  {.105f,.364f,.510f,.096f,.094f},{.165f,.366f,.392f,.080f,.080f},{.215f,.368f,.240f,.060f,.062f},{.250f,.370f,.120f,.034f,.040f}};
 static constexpr RedKingCrabBump bumps[]={{.100f,.05f,.075f,.150f,.012f},{-.110f,0,.080f,.100f,.012f},{-.030f,.270f,.100f,.120f,.014f},{.018f,.110f,.026f,.130f,-.013f},{-.105f,.150f,.080f,.024f,-.010f}};
 // Eight teeth a side along the front edge, then the long spike.
 static constexpr RedKingCrabSpine teeth[]={{.082f,.06f,.082f},{.112f,.06f,.080f},{.138f,.06f,.077f},{.160f,.07f,.073f},{.180f,.08f,.069f},{.198f,.09f,.064f},{.215f,.10f,.060f},{.236f,.20f,.060f}};
 static constexpr RedKingCrabLeg legs[]={
  {{.125f,.265f,.305f},{.36f,.82f,0},{.40f,.88f,0},.31f,.34f,.19f,.28f,.016f,.32f,{.039f,.033f,.030f,.034f,.028f,.022f,.021f,.003f},.012f},
  {{.020f,.300f,.300f},{.03f,.90f,0},{.03f,.97f,0},.33f,.36f,.20f,.28f,.016f,.32f,{.040f,.034f,.031f,.035f,.029f,.022f,.021f,.003f},.012f},
  {{-.085f,.265f,.305f},{-.29f,.84f,0},{-.33f,.89f,0},.31f,.34f,.19f,.28f,.016f,.32f,{.038f,.032f,.029f,.033f,.027f,.021f,.020f,.003f},.012f}};
 const V olive=mix(rgb(0x59623a),rgb(0x7d8656),.6f*kid),dusk=rgb(0x3b4a3c),blue=mix(rgb(0x2a68cf),rgb(0x5b97dc),.45f*kid),sky=rgb(0x62a5ea),white=rgb(0xebe8da),joint=rgb(0xd98a5c),tips=male?rgb(0x7a86d8):rgb(0xdb3f2a);
 const RedKingCrabFrame f=redKingCrabStand(b,dead?.10f:.180f*rest+.035f*eat,.10f*eat-.16f*alarm);
 const RedKingCrabShell shell(body,10,bumps,5);
 Fans fans(b.near?4:3);
 {
  RedKingCrabOn on(f);
  shell.strap(b,.060f);
  shell.draw(b,[&](const Spot &s){
   const float h=shell.swell(s.x,s.y);
   V c=mix(olive,rgb(0x8a8450),sat(h*40));c=mix(c,dusk,sat(-h*60));
   c=c*(1+.09f*sin1(31*s.x+4*sin1(19*s.y))*sin1(27*s.y));
   if(b.near)c=mix(c,rgb(0x9a9a68),.55f*edge(.60f,.74f,blot(s.x,s.y,0,.045f)));
   c=mix(c,mix(olive,blue,.70f),edge(.55f,.05f,s.top));
   return mix(white,c,edge(-.42f,-.12f,s.top));
  },11,18);
  if(!b.far)shell.spines(fans,teeth,b.near?8:4,mix(olive,blue,.35f),mix(sky,white,.25f),1,.45f);
  for(int j=-1;j<=1;j+=2){
   const V p[]={pos(.040f,.520f*j,.362f),pos(.044f,.625f*j,.366f),pos(.062f,.730f*j,.376f),pos(.084f,.830f*j,.388f)};
   static constexpr float r[]={.054f,.036f,.021f,.002f};
   if(crowdLOD>1)continue;
   if(!b.near)redKingCrabThorn(fans,p[0],p[3]-p[0],.33f,.05f,olive,sky);
   else hose(p,r,4,[&](const Spot &s){return mix(mix(olive,blue,.45f+.35f*s.u),white,.65f*edge(.55f,1,s.u)+.5f*edge(-.2f,-.8f,s.top));},b.near?6:4,.8f);
  }
  if(b.near){
   // The tail folded under the belly: a slim spire or a broad dome.
   const float w=male?.050f:.135f;const V p[]={pos(-.215f,0,.330f),pos(-.232f,0,.296f),pos(-.195f,0,.268f),pos(-.120f,0,.252f),pos(-.010f,0,.254f)};
   const float r[]={male?.10f:w,male?.11f:w*1.1f,w*1.05f,w*.8f,w*.2f};
   hose(p,r,5,[&](const Spot &s){return mix(white,male?sky:joint,.22f+.2f*sq(sin1(5*PI*s.u)));},5,.20f,axisZ);
  }
  for(int j=-1;j<=1;j+=2){
   const float tw=.010f*sin1(T*1.1f+own+j)+.02f*b.idle.twitch(j);
   if(!b.far)redKingCrabEye(b,pos(.205f,.120f*j,.395f),pos(.262f,(.138f+tw)*j,.447f-.035f*rest+tw),.035f*(1+.25f*kid),mix(olive,sky,.4f),rgb(0x1f1b1c));
   if(!b.near)continue;
   // Short feelers.
   V p[4];float r[4];const float s=sin1(T*1.3f+own+1.7f*j),q=.5f*b.idle.twitch(-j)+.15f*sin1(T*2.3f+j);
   for(int i=0;i<4;i++){const float u=i/3.f;p[i]=pos(.235f+.16f*u,j*(.065f+.10f*u+.03f*s*u*u),.372f+.09f*u-.03f*u*u+.03f*q*u);r[i]=.009f*(1-.8f*u);}
   hose(p,r,4,[&](const Spot &e){return mix(blue,joint,e.u);},3);
   // Mouthparts: they work while it eats.
   const float chew=eat*.014f*sin1(T*6+j*1.57f);
   const V J[]={pos(.175f,.070f*j,.300f),pos(.238f,(.066f+chew)*j,.326f),pos(.246f,(.026f+chew)*j,.282f)};
   static constexpr float R[]={.030f,.028f,.024f,.010f};
   redKingCrabLimb(b,J,R,2,axisY*float(j),[&](const Spot &e){return mix(white,sky,.35f+.3f*e.top);},3,2);
  }
 }
 // Blue on top, white beneath, a touch of orange at the joints.
 auto coat=[&](const Spot &s,float end){
  V c=mix(blue,sky,.25f+.35f*s.top);c=mix(white,c,edge(-.95f,-.30f,s.top));
  const float near0=s.u-fl(s.u+.5f);
  if(b.near&&s.u>.5f&&s.u<end)c=mix(c,joint,.50f*edge(.10f,.01f,ab(near0)));
  return c;
 };
 Beast plain=b;plain.close=false;plain.far=!b.near;
 redKingCrabLegs(plain,f,legs,3,[&](const Spot &s,int,int){
  return mix(mix(coat(s,3.4f),olive,.45f*edge(1,0,s.u)),mix(blue,tips,.35f)*.72f,edge(3.3f,3.9f,s.u));
 },{-turn,.07f,.10f,.34f});
 const float swim=a.swimming?1.f:0.f;
 for(int j=-1;j<=1;j+=2){
  const float beat=dead?0:mix(.22f*sin1(T*.9f+own+j)+.5f*b.move.wave(1,.25f*j),sin1(T*7+.6f*j),swim);
  if(crowdLOD<2)blueCrabPaddle(b,f,j,beat,rest,[&](const Spot &s){V c=coat(s,1.5f);return s.u>2?mix(mix(c,sky,.45f),tips,.30f*edge(2.82f,3,s.u)):mix(c,olive,.35f*edge(1,0,s.u));});
  const float big=(j<0?1.f:.92f)*(male?1.f:.88f),own2=own+(j>0?0:2.4f);
  const RedKingCrabClaw c={{.170f,.215f,.330f},.270f,.140f,.200f*big,.205f*big,.050f*big,.066f*big,{.040f,.050f*big,.046f*big,.046f*big},.35f};
  const float L=c.palm+c.finger,pick=sin1(T*1.5f+own2),lift=sm(-.35f,.55f,pick);
  const float idle=.012f*sin1(T*.7f+own2),step=.012f*b.move.wave(1,j*.25f);
  // Folded before the face, or spread wide.
  V wrist=mix(f.at({.415f+idle+step,.440f,.330f+idle-.02f*rest},j),f.at({.400f,.560f,.500f+idle},j),alarm);
  V aim=norm(mix(f.X*.72f-f.Y*(.66f*j)-f.Z*(.20f-.10f*rest),f.X*.62f+f.Y*(.30f*j)+f.Z*.55f,alarm));
  float gape=mix(.14f+.08f*sin1(T*.8f+own2)+.25f*b.idle.twitch(j),.62f+.10f*sin1(T*1.9f+own2),alarm);
  if(eat>.001f){
   // Down to the food, then up to the mouth, one claw after the other.
   const V way=norm(mix(f.X*.35f-f.Y*(.50f*j)-axisZ*.80f,f.X*-.45f-f.Y*(.90f*j)-f.Z*.12f,lift));
   const V hold=mix(pos(.56f,.10f*j,.015f),f.at({.285f,.025f,.285f},j),lift)+axisZ*(.05f*4*lift*(1-lift));
   wrist=mix(wrist,hold-way*(k*L),eat);aim=mix(aim,way,eat);
   gape=mix(gape,.10f+.40f*sm(-.5f,-.95f,pick),eat);
  }
  if(dead){wrist=f.at({.38f,.36f,.27f},j);aim=f.X*.6f-f.Y*(.70f*j)-f.Z*.35f;gape=.3f;}
  auto hand=[&](const Spot &s){
   V q=coat(s,2.2f);
   if(s.u<2)return mix(q,olive,.40f*edge(1.9f,.2f,s.u)*edge(-.2f,.5f,s.top));
   // The hand is brightest at the wrist and along the fingers.
   q=mix(q,blue*.92f,.45f*edge(2.5f,3.1f,s.u));
   const float v=s.u>4?s.u-4:s.u-3;
   return mix(q,tips,edge(male?.70f:.25f,male?1.f:.72f,v));
    };
  if(b.far&&crowdLOD<2){
   aim=norm(aim);const V p[]={f.at(c.root,j),wrist,wrist+aim*(k*c.palm*.6f),wrist+aim*(k*L)};
   const float r[]={c.r[0],c.r[3],c.deep,.008f};
   hose(p,r,4,[&](const Spot &s){Spot q=s;q.u=4*s.u;return hand(q);},3);
  }else redKingCrabClaw(b,f,c,j,wrist,aim,gape,hand,{.1f,1.f,.45f});
 }
}
}
