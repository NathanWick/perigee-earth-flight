#pragma once
// Galapagos giant tortoise. A huge high dome with worn growth rings that rises
// over the neck, a long wrinkled neck, a small blunt head and legs like an
// elephant's. It walks with its shell carried clear of the ground, stretches
// its neck up to look, and draws head and legs in to rest.
//
// The box turtle can share TortoiseFrame (a shell that lifts, leans, rolls and
// settles), tortoiseLegs (walking and drawing in), tortoiseNeck (reaching,
// grazing and drawing in), tortoiseHead, and TortoiseRings (growth rings).
#include "green-sea-turtle.h"
namespace beasts {
// The body's own axes while it is in scope: lift, front up, left side up.
struct TortoiseFrame {
 V o=origin,x=axisX,y=axisY,z=axisZ;
 TortoiseFrame(float lift,float pitch,float roll){
  origin=o+z*lift;axisX=x*cos1(pitch)+z*sin1(pitch);const V up=z*cos1(pitch)-x*sin1(pitch);
  axisY=y*cos1(roll)+up*sin1(roll);axisZ=up*cos1(roll)-y*sin1(roll);
 }
 // under is the height of the belly when it stands.
 TortoiseFrame(const Beast &b,float under,float stretch):TortoiseFrame(
  mix(b.ride*(.010f*b.move.go+.008f*b.move.wave(2,.1f)),.012f-under,b.rest),
  (.05f*stretch-.05f*b.eat+.014f*b.move.wave(2,.35f)*b.ride)*(1-b.rest),.034f*b.move.wave(1,.05f)*b.ride*(1-b.rest)){}
 ~TortoiseFrame(){origin=o;axisX=x;axisY=y;axisZ=z;}
};
// Growth rings on the plates of greenSeaTurtleShell. Call see() from its paint
// and draw() after it: it learns the outlines from the places it paints.
struct TortoiseRings {
 V mid[13],rim[13][28];int n[13]={};
 void see(const Spot &s){
  if(s.top<0||s.top>12.5f)return;
  const int i=int(s.top);
  if(s.u==0)mid[i]={s.x,s.y,s.z};else if(s.u==1&&n[i]<27)rim[i][n[i]++]={s.x,s.y,s.z};
 }
 void draw(const Beast &b,const GreenSeaTurtleShell &q,const float (*ring)[2],int rings,Dye paint){
  for(int i=0;i<13;i++)for(int r=0;r<rings;r++){
   const int c=n[i];if(c<3)continue;
   float area=0;
   for(int e=0;e<=c;e++){
    const V a=rim[i][e%c],d=rim[i][(e+1)%c];if(e<c)area+=(a.x-mid[i].x)*(d.y-mid[i].y)-(d.x-mid[i].x)*(a.y-mid[i].y);
    for(int j=0;j<2;j++){
     const float t=ring[r][j],x=mix(mid[i].x,a.x,t),y=mix(mid[i].y,a.y,t);const V p=q.on(x,y),m=q.normal(x,y);
     greenSeaTurtleKnots[j][e]={pos(p.x,p.y,p.z)+m*(b.k*(q.bulge*(1-t*t)+.0012f)),m,paint({t,p.x,p.y,p.z,j*2-1.f,float(i)})};
    }
   }
   greenSeaTurtleSheet(c,1,area>0);
  }
 }
};
// A leg like a pillar. hip is in the body's axes, the foot stands at x and y.
struct TortoiseLimb {
 V hip;float x,y;
 float upper,lower;
 float r[5];             // Half width at hip, above and below the knee, ankle, foot.
 float deep;             // Front to back, as a part of the width.
 V inside,rest;          // Hip and foot when drawn in.
 int toes;float claw;
 int rows,across;        // Scales on its front.
};
struct TortoiseSkin {V skin,fold,scale,claw;};
// limb[0] is the hind leg. hips come from tortoiseHips, inside the body's frame.
struct TortoiseHips {V at[4];};
TortoiseHips tortoiseHips(const Beast &b,const TortoiseLimb *limb){
 TortoiseHips h;
 for(int e=0;e<4;e++){const TortoiseLimb &l=limb[e/2];const V p=mix(l.hip,l.inside,b.rest);h.at[e]=pos(p.x,(e&1?1:-1)*p.y,p.z);}
 return h;
}
ONE_COPY void tortoiseLegs(const Beast &b,const TortoiseLimb *limb,const TortoiseHips &hips,const TortoiseSkin &c,bool afloat){
 const float k=b.k,in=b.rest;
 for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2){
  const TortoiseLimb &l=limb[i>0];const V hip=hips.at[(i>0)*2+(j>0)];
  const Foot f=foot(b.move,i,j,l.hip.z*1.5f);
  const float r=l.r[4],h=r*.75f,fold=.75f*f.fold*(1-in);
  V sole=pos(l.x+f.reach,j*l.y,f.lift),down=norm(axisZ*-cos1(fold)-axisX*sin1(fold));
  if(!afloat&&!foldBody)sole.z+=legSupport(sole.x,sole.y,b.z,k*.22f)-origin.z;
  sole=mix(sole,pos(l.rest.x,j*l.rest.y,l.rest.z),in);
  V ankle=sole-down*(h*k);
  // Elbows point back and out, knees ahead and out. Drawn in, they
  // fold up inside the shell.
  V knee=bendAt(hip,ankle,l.upper*k,l.lower*k,axisX*(i>0?-.7f:.8f)*(1-in)+axisY*(j*mix(i>0?.7f:.35f,i>0?.2f:-.8f,in))+axisZ*(i>0?in:.5f*in));
  if(foldBody>0){V end;care::fold(i,j,hip,l.upper+l.lower,knee,end);down=norm(end-knee);sole=end;ankle=sole-down*(h*k);}
  care::segment(i,j,0,hip,sole);
  const V bend=knee*1.7f-(hip+ankle)*.35f;
  static constexpr float at[]={0,.35f,.68f,1};
  const int rows=b.close?8:b.near?6:crowdLOD>1?2:3;
  open(b.close?11:b.near?9:b.far?4:6);
  V front=axisX,side=axisY;
  for(int e=0;e<=rows+(crowdLOD>1?2:3);e++){
   const float t=mn(1,float(e)/rows),foot=e-rows;
   V p=mix(mix(hip,bend,t),mix(bend,ankle,t),t),d=norm(mix(norm(mix(bend-hip,ankle-bend,t)),down,sm(.6f,1,t)));
   float w=curve(l.r,at,4,t),o=0;
   // The foot spreads a little over a flat sole.
   if(foot>0){p=sole-down*(k*(foot>1?.003f:h*.30f));w=foot>2?.2f*r:foot>1?.96f*r:r;o=foot>2?0:.10f*r;}
   side=norm(axisY-d*dot(axisY,d));front=cross(d,side);
   ring(p+front*(o*k),side*k,front*k,w,w*l.deep,w*l.deep,{(e+0.f)/(rows+3),0,0,0,0,0});
  }
  stitch([&](const Spot &s){
   const float grain=b.near?.10f*(rand1(U(int(s.u*40)*31+int(s.side*9+s.top*17+40)))-.5f):0;
   return mix(c.skin,c.fold,.55f*sm(.3f,-.8f,s.top)+.25f*sm(.35f,.05f,s.u))*(1+grain);
  });
  if(b.near){
   Fans fans(6);
   // Thick scales down the front, larger towards the foot.
   for(int a=0;a<l.rows;a++)for(int e=0;e<l.across;e++){
    const float v=(e-(l.across-1)*.5f)+(a&1?.25f:-.25f),u=.36f+.44f*(a+.5f)/l.rows,tone=rand1(U(a*13+e*5+i));
    greenSeaTurtleScale(fans,u,PI*.5f+v*.52f,(.24f+.03f*tone)/l.rows,.24f+.03f*tone,.005f*k,mix(c.skin,c.scale,.55f+.45f*tone),c.fold);
   }
   fans.draw();
   // Blunt claws along the front of the sole.
   Fans nails(4);
   for(int e=0;e<l.toes;e++){
    const float a=(2.f*e/(l.toes-1)-1)*.95f,s=sin1(a),q=cos1(a);const V out=front*q+side*s;
    const V p=sole+front*(k*r*(.10f+.90f*l.deep*q))+side*(k*r*.92f*s)-down*(k*l.claw*.50f);
    crocodileScale(nails,p,norm(out+down*.35f),down,l.claw*.50f*k,l.claw*.46f*k,l.claw*k,-.10f*l.claw*k,mix(c.claw,c.fold,.35f),c.claw,true);
   }
  }
  care::finishLeg();
 }
}
// Where the skull's joint is held, how the neck comes up to it, and how far
// the face looks down.
struct TortoiseReach {V joint,back;float angle;};
// reach holds five poses: carried, stretched up, eating, drawn in, dead. from
// is where the neck leaves the shell.
ONE_COPY void tortoiseNeck(Beast &b,const Call &a,V from,const TortoiseReach *reach,float stretch,float r0,float r1,Dye paint){
 const float k=b.k,own=TAU*b.idle.seed,in=b.rest,eat=b.eat*(1-in);const bool dead=foldBody>0;
 TortoiseReach p=reach[dead?4:0];
 auto to=[&](const TortoiseReach &q,float t){p={mix(p.joint,q.joint,t),mix(p.back,q.back,t),mix(p.angle,q.angle,t)};};
 float look=0;
 if(!dead){
  to(reach[1],stretch);to(reach[2],eat);to(reach[3],in);
  const float bite=eat*(encounter::drinking?.2f:1)*sin1(3.1f*T+own);
  p.joint.z+=.008f*bite+(1-in)*(1-eat)*(.007f*sin1(T*.6f+own)+.008f*b.move.wave(2,.3f));p.joint.x+=(1-in)*.012f*b.move.wave(2,.05f);p.angle+=.07f*bite;
  look=mx(-.9f,mn(.9f,.8f*encounter::gaze(a.x,a.y,a.heading,a.id).angle+1.1f*(bonds::active?mx(-.25f,mn(.25f,bonds::active[12])):headTurn)))*(1-in);
 }
 const V o=from-origin;const float e=1/dot(axisZ,axisZ),X=dot(o,axisX)*e,ca=cos1(.5f*look),sa=sin1(.5f*look);
 auto turned=[&](V q){const float x=q.x-X;return pos(X+x*ca-q.y*sa,q.y*ca+x*sa,q.z);};
 const V P[]={from,from+axisX*(.13f*(1-.6f*in)),turned(p.joint-p.back),turned(p.joint)};
 auto on=[&](float t){const float s=1-t;return P[0]*(s*s*s)+P[1]*(3*s*s*t)+P[2]*(3*s*t*t)+P[3]*(t*t*t);};
 V c[18];float r[18],at[18];const int n=b.close?17:b.near?11:crowdLOD>1?3:b.far?4:6;
 for(int i=0;i<n;i++){
  const float t=float(i)/(n-1);c[i]=on(t);at[i]=i?at[i-1]+root(dot(c[i]-c[i-1],c[i]-c[i-1]))/k:0;
  // Every other row is the bottom of a wrinkle.
  r[i]=mix(r0,r1,sm(0,.85f,t))*(b.near&&(i&1)?.955f:1.f);
 }
 hose(c,r,n,[&](const Spot &s){int row=0;while(row<n-1&&at[row]<s.x-.0005f)row++;return paint(s)*(b.near&&(row&1)?.86f:1.f);},b.close?13:b.near?10:b.far?4:6);
 bonds::band(on(.45f),on(.75f),mix(r0,r1,.85f)*1.08f*k,k,.5f);
 b.joint=P[3];b.headYaw=look;b.headAngle=p.angle;
}
// A small blunt head with a horny beak. at is its size.
ONE_COPY void tortoiseHead(const Beast &from,float size,const TortoiseSkin &c,V beak,V iris){
 Beast b=from;Head head(b);
 axisX=axisX*size;axisY=axisY*size;axisZ=axisZ*size;b.k*=size;
 static constexpr Station skull[]={{-.050f,-.004f,.060f,.056f,.056f},{.000f,.004f,.073f,.064f,.060f},{.050f,.009f,.081f,.069f,.062f},{.095f,.006f,.076f,.064f,.058f},{.135f,.000f,.063f,.054f,.052f},{.165f,-.005f,.050f,.043f,.045f},{.183f,-.009f,.034f,.030f,.032f},{.190f,-.012f,.014f,.014f,.015f}};
 shell(b,skull,8,[&](const Spot &s){
  const V v=mix(mix(c.skin,c.scale,.35f),c.skin,sm(-.5f,.1f,s.top));
  return mix(v,beak,sm(.70f,.82f,s.u)*sm(.75f,.35f,s.top));
 },12,13);
 if(b.near){
  static constexpr float S[][4]={{.20f,1.571f,.075f,.30f},{.37f,1.571f,.080f,.34f},{.55f,1.30f,.080f,.24f},{.70f,1.571f,.060f,.24f},{.28f,.88f,.070f,.26f},{.45f,.86f,.070f,.22f},{.20f,.36f,.065f,.22f},{.33f,.26f,.055f,.20f},{.22f,-.10f,.06f,.20f},{.36f,-.18f,.06f,.18f}};
  {
   Fans fans(6);
   for(int i=0;i<10;i++)for(int j=S[i][1]==1.571f?1:-1;j<=1;j+=2){
    const float *q=S[i];
    greenSeaTurtleScale(fans,q[0],j>0?q[1]:PI-q[1],q[2],q[3],.0030f*b.k,mix(c.skin,c.scale,.35f+.4f*rand1(U(i*5+1))),mix(c.skin,c.fold,.45f));
   }
  }
  const float last=sleeve.n-1;
  for(int j=-1;j<=1;j+=2){
   auto skin=[&](float u,float turn){return crocodileOn(last*u,j>0?turn:PI-turn).p;};
   static constexpr float lip[][2]={{.985f,-.40f},{.90f,-.36f},{.78f,-.36f},{.64f,-.42f},{.50f,-.34f}};
   for(int i=0;i<4;i++)rod(skin(lip[i][0],lip[i][1]),skin(lip[i+1][0],lip[i+1][1]),b.k*.0032f,b.k*(i<3?.0032f:.001f),c.fold*.45f,4);
   oval(skin(.925f,.95f),{.005f,.005f,.0045f},anatomy::ink,5);
  }
 }
 if(!b.far)almond(b,{.100f,b.near?.0515f:.066f,.024f},b.near?.0225f:.018f,iris,mix(c.skin,c.fold,.35f),.36f,.80f,-.06f);
}
constexpr float tortoiseRim[]={.520f,.518f,.505f,.482f,.452f,.426f,.412f,.412f,.422f,.442f,.472f,.505f,.525f};
constexpr float tortoiseDome[]={.425f,.405f,.352f,.305f,.278f,.264f,.258f,.254f,.250f,.246f,.240f,.232f,.228f};
constexpr float tortoiseFlat[]={.365f,.355f,.325f,.295f,.276f,.264f,.258f,.254f,.250f,.246f,.240f,.232f,.228f};
constexpr TortoiseLimb tortoiseLimbs[]={
 {{-.270f,.165f,.235f},-.320f,.250f,.130f,.130f,{.098f,.094f,.080f,.076f,.088f},1.08f,{-.13f,.11f,.215f},{-.325f,.210f,.004f},4,.028f,4,3},
 {{.300f,.190f,.265f},.365f,.285f,.160f,.160f,{.105f,.092f,.078f,.074f,.086f},1.02f,{.18f,.14f,.26f},{.355f,.235f,.004f},5,.028f,6,3}};
constexpr TortoiseReach tortoisePoses[]={
 {{.720f,0,.455f},{.075f,0,.120f},.10f},{{.665f,0,.665f},{.010f,0,.200f},-.04f},{{.770f,0,.160f},{.150f,0,-.060f},.92f},{{.355f,0,.125f},{.080f,0,.005f},.06f},{{.720f,0,.250f},{.110f,0,.010f},.15f}};
void draw59(const Call &a){
 Beast b=loose(a,.29f);
 const bool dead=foldBody>0,afloat=a.swimming;
 const float pup=1-sm(.15f,.55f,a.self.grown),k=b.k,own=TAU*b.idle.seed;
 if(dead)b.rest=b.eat=0;
 b.ride=a.mounted||bonds::ridden()?.45f:1;
 b.move.trot=0; // It never does more than walk.
 if(!afloat&&!dead&&a.d<92)contact(a.x,a.y,.54f*k,.44f*k,a.d,a.z,rgb(0x444527),true);
 // Now and then, standing, it stretches its neck up high.
 const float stretch=dead?0:sm(.35f,.85f,sin1(T*.23f+own))*(1-.8f*b.move.go)*(1-b.eat)*(1-b.rest);
 const V dark=mix(rgb(0x3c362d),rgb(0x25221e),pup),horn=mix(rgb(0x6b6252),rgb(0x47413a),pup),worn=mix(rgb(0x9a8f7a),rgb(0x7d6f57),pup);
 const TortoiseSkin hide={rgb(0x6c655a),rgb(0x3f3a33),rgb(0x8d8575),rgb(0x4a4238)};
 static constexpr float under=.170f;
 const GreenSeaTurtleShell shape={tortoiseRim,a.self.male()&&!pup?tortoiseDome:tortoiseFlat,.632f+.003f*b.idle.breath*(1-b.move.go),under,.46f,.10f,.018f,.034f,.70f};
 TortoiseHips hips;V root;
 {
  TortoiseFrame frame(b,under,stretch);
  static TortoiseRings rings;for(int &n:rings.n)n=0;
  greenSeaTurtleShell(b,shape,[&](const Spot &s){
   const float n=blot(s.x+own,s.y,s.z,.17f)-.5f;
   if(s.top<0)return mix(mix(horn,worn,.4f+n),dark*.6f,sm(.70f,.84f,s.u)*sm(.20f,.34f,ab(s.x)));
   if(s.top>19.f)return mix(mix(horn,worn,s.side>-.5f?.45f+.5f*n:.15f),dark,.75f*s.u);
   if(b.close)rings.see(s);
   // The oldest, middle part of each plate is rubbed pale and smooth.
   const V c=mix(worn,horn,sm(0,.75f,s.u)*(.80f+.20f*s.side));
   return mix(c,dark,sm(b.near?.91f:.78f,1,s.u)*(b.near?.9f:.55f))*(1+.30f*n);
  });
  if(b.close){
   static constexpr float ring[][2]={{.38f,.43f},{.56f,.61f},{.74f,.78f}};
   rings.draw(b,shape,ring,3,[&](const Spot &s){
    // Worn away in places.
    const float w=blot(s.x+own,s.y,s.z,.11f,3);
    return mix(mix(worn,horn,sm(0,.75f,s.u)*.9f),s.side<0?dark:horn,(s.side<0?.62f:.3f)*sm(.25f,.60f,w+.12f));
   });
  }
  if(!b.far){
   const float l=a.self.male()?mix(.05f,.10f,a.self.grown):.05f,w=.03f*sin1(T*.6f+own)*(1-foldBody);
   const V c[]={pos(-.40f,0,.215f),pos(-.485f,.3f*w,.200f),pos(-.50f-.3f*l,.6f*w+.03f*b.rest,mix(.190f-.45f*l,.190f,b.rest)),pos(-.50f-.45f*l,w+.08f*b.rest,mix(.180f-l,.172f,b.rest))};const float r[]={.050f,.042f,.028f,.009f};
   hose(c,r,4,[&](const Spot &s){return mix(hide.skin,hide.fold,.5f*sm(.2f,-.6f,s.top));},b.near?8:5);
  }
  hips=tortoiseHips(b,tortoiseLimbs);root=pos(mix(.36f,.22f,b.rest),0,.275f);
 }
 tortoiseLegs(b,tortoiseLimbs,hips,hide,afloat);
 tortoiseNeck(b,a,root,tortoisePoses,stretch,.102f,.067f,[&](const Spot &s){return mix(hide.skin,hide.scale,.35f*sm(.2f,-.7f,s.top));});
 tortoiseHead(b,1.04f*(1+.22f*pup),hide,mix(hide.fold,hide.scale,.35f),rgb(0x33231a));
}
}
