#pragma once
#include "giant-panda.h"
// Red panda. A long low body in thick rust fur, black below and on its short
// legs, a round white-marked face with wide pointed ears, and a ringed tail as
// long as the trunk. It walks with its toes turned in and its tail level.
namespace beasts {
// A mark on the skull whose border fades into the fur around it.
void redPandaMark(const Beast &b,const GiantPandaSkin &g,float x,float a,float slant,float len,float wide,V col,Dye fur){
 const float t0=g.along(x);const int n=b.close?16:8,rows=b.close?3:2;
 for(int j=-1;j<=1;j+=2){
  Corner old[4],now[4];
  for(int i=0;i<=n;i++){
   const float q=TAU*(i%n)/n,u=cos1(q),v=sin1(q),rag=i%n&1?1.06f:.94f;
   for(int e=0;e<=rows;e++){
    const float f=float(e)/rows*(e==rows?rag:1);
    float t,h;g.reach(t0,a,slant,len*u*f,wide*v*f,t,h);
    const V p=g.rest(t,h),o=g.out(t,h),m=norm(axisX*o.x+axisY*(j*o.y)+axisZ*o.z);
    const float off=e==rows?.0005f:.0045f;
    const V c=e==rows?mix(col,fur({0,p.x,j*p.y,p.z,cos1(h)*j,sin1(h)}),.85f):col;
    now[e]=bead(pos(p.x+o.x*off,j*(p.y+o.y*off),p.z+o.z*off),sheen(m,c),m);
    if(i&&e){
     if(j>0){soft(old[e-1],now[e-1],now[e]);if(e>1)soft(old[e-1],now[e],old[e]);else soft(old[0],now[1],old[1]);}
     else{soft(old[e-1],now[e],now[e-1]);if(e>1)soft(old[e-1],old[e],now[e]);else soft(old[0],old[1],now[1]);}
    }
   }
   for(int e=0;e<=rows;e++)old[e]=now[e];
  }
 }
}
// A large ear on the side of the skull: white rim, white fluff at the foot of
// the hollow, dark in the middle, rust behind.
void redPandaEar(const Beast &b,V base,V tip,float w,V back,V dark,V white){
 static constexpr float at[]={0,.22f,.5f,.75f,.92f,1},wide[]={.90f,1,.90f,.66f,.38f,.08f};
 for(int j=-1;j<=1;j+=2){
  const float t=b.idle.twitch(j),k=b.k,run=b.move.gallop;
  const V p=pos(base.x,j*base.y,base.z),q=pos(tip.x-.03f*run-.18f*t*w,j*(tip.y+.3f*t*w),tip.z-.02f*run-.12f*t*w),f=norm(q-p);
  V face=axisX*.84f+axisY*(j*.54f);face=norm(face-f*dot(face,f));const V side=cross(face,f);
  const int n=b.close?7:b.far?3:4;open(b.close?12:b.far?4:8);
  for(int i=0;i<=n;i++){
   const float u=float(i)/n,s=w*curve(wide,at,6,u);
   ring(mix(p,q,u),side*k,face*k,s,-.10f*s,.46f*s,{u,0,0,0,0,0});
  }
  stitch([&](const Spot &s){
   const float in=edge(.62f,.38f,ab(s.side)+.25f*s.u)*edge(.12f,.35f,s.u);
   return s.top>0?mix(white,dark,in):mix(white,back,edge(.05f,.6f,-s.top)*edge(.95f,.7f,s.u));
  });
 }
}
void draw111(const Call &a){
 // 1 for a cub, 0 once it has its grown shape.
 const float cub=1-sm(.10f,.34f,a.self.age),heft=mix(a.self.male()?1.f:.95f,.94f,cub),low=.05f*cub;
 static constexpr Station grown[]={
  {-.450f,.450f,.050f,.056f,.070f},{-.400f,.450f,.112f,.112f,.150f},{-.275f,.450f,.156f,.158f,.196f},{-.090f,.448f,.166f,.168f,.200f},
  {.090f,.442f,.156f,.160f,.192f},{.220f,.444f,.142f,.150f,.180f},
  {.300f,.470f,.134f,.136f,.162f},{.365f,.504f,.126f,.118f,.140f},{.420f,.536f,.112f,.100f,.116f}};
 Station body[9];
 for(int i=0;i<9;i++){body[i]=grown[i];body[i].z-=low;body[i].x*=1-.16f*cub;body[i].w*=heft;body[i].down*=heft;}
 const float s=1-low/.44f,l=1-.16f*cub;
 Plan plan={body,6,9,
  {-.275f*l,.080f,.440f-low,.195f*s,.180f*s,.105f*s,.12f,{.098f,.074f,.055f,.051f,.052f},1.30f},
  {.190f*l,.076f,.430f-low,.180f*s,.180f*s,.100f*s,0,{.088f,.067f,.055f,.051f,.052f},1.35f},
  Way::Paw,.65f,.24f,.235f,1.0f,.05f};
 Beast b=begin(111,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 // Walking, the head comes down to the line of the back.
 for(int i=6;i<9;i++)body[i].z-=.045f*sq((i-5)/3.f)*b.move.go+.075f*sq((i-5)/3.f)*b.rest;
 const V rust=mix(rgb(0xb04c20),rgb(0xa0765a),.55f*cub),deep=mix(rgb(0x85341a),rgb(0x7a5440),.55f*cub),gold=mix(rgb(0xcb8344),rgb(0xc09a74),.5f*cub),
  black=mix(rgb(0x231a19),rgb(0x3a2c28),.6f*cub),white=rgb(0xefe6d8),ink=rgb(0x141012);
 const bool close=b.close,far=b.far;
 auto red=[&](const Spot &s){
  const float n=blot(s.x,s.y,s.z,.08f)-.5f;
  V c=mix(mix(rust,gold,.45f*edge(.45f,-.3f,s.top+n)),deep,.6f*edge(.5f,1,s.top+n));
  return c*(.92f+.16f*blot(s.x*.6f,s.y,s.z,.045f,3));
 };
 // Black belly, chest and throat. The line climbs a little at each leg.
 auto coat=[&](const Spot &s){
  const float line=.368f-low+.030f*edge(.12f,.0f,ab(s.x-plan.fore.x))+.022f*edge(.12f,0,ab(s.x-plan.hind.x))+.55f*mx(0,s.x-.25f*l)+.04f*(blot(s.x,s.y,s.z,.06f)-.5f);
  return mix(red(s),black,edge(line+.012f,line-.012f,s.z));
 };
 // The weight rolls from side to side over feet that stay where they are.
 const V O=origin,Y=axisY,Z=axisZ;
 {
  const float roll=.060f*b.move.wave(1,.02f)*b.ride*(1-.6f*b.move.gallop),c=cos1(roll),e=sin1(roll);
  axisY=Y*c+Z*e;axisZ=Z*c-Y*e;origin=O+Z*.4f-axisZ*.4f;
 }
 b.close=false;
 hide(b,a.x,a.y,a.heading,a.id,coat);
 if(b.near)giantPandaPlush(b,1,sleeve.n-3,-1,close?.075f:.10f,close?.032f:.05f,.07f,[&](const Spot &s){return s.top<-.62f?V{-1,0,0}:coat(s);});
 origin=O;axisY=Y;axisZ=Z;
 b.headYaw+=.07f*b.move.wave(1,.30f)*(1-b.eat);
 if(close)b.legSides=7;
 // Folded up at rest, the haunch shows the rust of the flank.
 auto limb=[&](const Spot &s,int i,int){return mix(black*(.90f+.25f*blot(s.x,s.y,s.z,.05f)),red(s),b.rest*edge(i<0?.44f:.34f,.26f,s.u));};
 legs(b,coat,limb,[&](int i,int j,const Leg &l){
  const V X=axisX,Yy=axisY;const float in=j*(i>0?.45f:.22f)*(1-.6f*b.rest),c=cos1(in),e=sin1(in);
  axisX=X*c-Yy*e;axisY=Yy*c+X*e;
  giantPandaPaw(b,l.r[4]*.92f,i<0,black,rgb(0xb5a48c));
  axisX=X;axisY=Yy;
 });
 {
  // The tail: level behind it, streaming in a gallop, round the flank at rest.
  constexpr int most=25;V c[most];float r[most];const Move &m=b.move;
  const int n=close?most:b.near?19:crowdLOD>1?5:13;
  const float time=T*1.1f+TAU*b.idle.seed,full=mix(.76f,.55f,cub),fat=mix(.100f,.082f,cub),way=b.idle.seed>.5f?1:-1;
  c[0]=trunk(b,body[1].x+.03f,body[1].z+.045f);
  for(int i=0;i<n;i++){
   const float u=float(i)/(n-1),v=(i-.5f)/(n-1);
   r[i]=mix(.072f,fat,sm(0,.22f,u))*root(mx(.06f,1-sq(sq(mx(0,u-.72f)/.28f))));
   if(!i)continue;
   float e=-.20f+.34f*v+.05f*m.wave(2,-.4f*v)+.28f*m.gallop*(1-v)+.16f*m.wave(1,-.35f*v)*m.gallop;
   float w=(.05f+.20f*v)*sin1(time-2.2f*v)*(1-.5f*m.go)+.15f*m.wave(1,-.35f*v);
   if(b.rest>0){e=mix(e,-.75f*sm(.35f,0,v),b.rest);w=mix(w,way*2.95f*sm(-.05f,.50f,v)+.06f*sin1(time)*sm(.8f,1,v),b.rest);}
   if(foldBody>0){e=mix(e,-.22f,foldBody);w=mix(w,.4f*v,foldBody);}
   c[i]=c[i-1]+(axisX*(-cos1(e)*cos1(w))+axisY*(sin1(w)*cos1(e))+axisZ*sin1(e))*(full/(n-1));
   if(!foldBody){const float under=dot(c[i]-origin,axisZ)/dot(axisZ,axisZ)-r[i]*.92f;if(under<0)c[i]=c[i]-axisZ*under;}
  }
  auto rings=[&](const Spot &s){
   const float band=crowdLOD>1?.4f:edge(-.35f,.35f,sin1(TAU*(6*s.u-.55f)))*edge(.06f,.14f,s.u);
   V k=mix(mix(rust,deep,.40f),gold,band*(1-.35f*cub));
   return mix(k,black,.55f*edge(.92f,.98f,s.u))*mix(.86f,1.04f,sm(-.8f,.5f,s.top));
  };
  hose(c,r,n,rings,close?9:b.near?7:4);
  if(b.near)giantPandaPlush(b,1,sleeve.n-4,1,.055f,close?.030f:.042f,.09f,rings);
 }
 b.close=close;
 {
  Head head(b);
  const float big=mix(1.04f,1.13f,cub);axisX=axisX*big;axisY=axisY*big;axisZ=axisZ*big;
  // A broad round skull, full cheeks and a short blunt muzzle.
  static constexpr Station adult[]={{-.130f,.004f,.096f,.092f,.100f},{-.066f,.018f,.168f,.134f,.146f},{.006f,.018f,.196f,.150f,.162f},{.070f,.004f,.180f,.136f,.152f},{.116f,-.020f,.136f,.100f,.118f},{.152f,-.044f,.086f,.060f,.078f},{.186f,-.054f,.063f,.045f,.055f},{.208f,-.056f,.040f,.032f,.038f}};
  Station skull[8];
  for(int i=0;i<8;i++){skull[i]=adult[i];if(i>4)skull[i].x-=cub*.012f*(i-4);if(i<5)skull[i].up*=1+.08f*cub;}
  const float tip=skull[7].x;
  auto face=[&](const Spot &s){
   V c=mix(mix(rust,gold,.40f),deep,.35f*edge(.02f,-.08f,s.x));
   // Black throat, white muzzle and chin, paler towards the brow.
   c=mix(c,black,edge(-.45f,-.75f,s.top)*edge(.10f,.05f,s.x));
   c=mix(c,white,edge(tip-.080f,tip-.050f,s.x-.35f*mx(0,s.z+.02f)));
   // In a herd the white cheeks are only a colour of the skull.
   if(crowdLOD)c=mix(c,white,edge(.08f,.13f,ab(s.y))*edge(.0f,.04f,s.x)*edge(.05f,.0f,s.z));
   return c*(.95f+.10f*blot(s.x,s.y,s.z,.04f));
  };
  const GiantPandaSkin skin(skull);
  if(b.near)shell(b,skull,8,face,13,16);
  else{b.close=true;shell(b,skull,8,face,crowdLOD?crowdLOD>1?3:8:9,crowdLOD>1?5:12);b.close=close;}
  if(close)giantPandaPlush(b,2,7,-1,.065f,.034f,.13f,[&](const Spot &s){
   // No tufts over the white cheeks and brows.
   const float y=ab(s.y);
   return s.x>-.02f&&s.x<.125f&&(y>.115f&&s.z<.055f&&s.top>-.6f||y>.03f&&s.z>.05f&&s.x>.03f)?V{-1,0,0}:face(s);
  });
  if(!crowdLOD){
   redPandaMark(b,skin,.088f,-.10f,-.55f,.088f,.046f,white,face);
   redPandaMark(b,skin,.096f,.88f,.75f,.046f,.030f,white,face);
   if(b.near)redPandaMark(b,skin,.130f,-.08f,-.42f,.080f,.021f,deep*.85f,face);
  }
  const float ex=.128f-.006f*cub,r=mix(.0305f,.0320f,cub);
  {
   const V e=skin.rest(skin.along(ex),.70f),o=skin.out(skin.along(ex),.70f);
   if(!far)almond(b,{e.x-o.x*r*.36f,e.y-o.y*r*.36f,e.z-o.z*r*.36f},r,rgb(0x3c2113),deep*.8f,.74f,.66f,-.04f);
   else if(crowdLOD<2)for(int j=-1;j<=1;j+=2)oval(pos(e.x,j*e.y,e.z),{.014f,.018f,.018f},ink,4);
  }
  nose(b,tip+.002f,-.040f,.031f,.022f,ink);
  if(b.near){
   V last={};
   for(int i=0;i<4;i++){
    const float u=i/3.f,t=skin.along(mix(tip-.004f,tip-.062f,u)),h=-1.05f+.55f*u;const V p=skin.rest(t,h)+skin.out(t,h)*.001f;
    if(i)line(b,last,p,.0036f-.0016f*u,ink);
    last=p;
   }
   whiskers(b,tip-.020f,.050f,-.066f,.105f,white,3);
  }
  redPandaEar(b,{-.012f,.140f,.078f},{-.030f,.246f,.206f},.078f,deep,mix(black,deep,.6f),V{white.x*1.18f,white.y*1.12f,white.z*1.02f});
 }
 sexed(b,-.36f,.36f-low,.5f,black);
}
}
