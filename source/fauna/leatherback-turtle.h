#pragma once
// Leatherback turtle. The largest turtle: a teardrop of leathery skin with
// seven ridges and no plates, very long flippers without claws, a thick neck
// that hardly bends and a big head with a notched beak.
#include "green-sea-turtle.h"
namespace beasts {
// Pale flecks on the skin in the sleeve. place(i,u,turn) says where the i-th is.
template<class F> void leatherbackFlecks(const Beast &b,int n,float size,V one,V two,const F &place){
 Fans fans(5);
 for(int i=0;i<n;i++){
  float u,turn;place(i,u,turn);
  const CrocodilePlace o=crocodileOn((sleeve.n-1)*u,turn);
  const V side=cross(o.along,o.n),col=mix(one,two,rand1(U(i*7+3)));
  const float r=b.k*size*(.55f+.8f*rand1(U(i*5+1))),lift=.0022f*b.k,tall=.6f+.8f*rand1(U(i*3+2));
  bodyChip::Knot *k=fans.add({o.p+o.n*(lift*1.5f),o.n,col});
  for(int e=0;e<6;e++){const float a=TAU*(e%5)/5+i;k[e]={o.p+o.along*(r*tall*cos1(a))+side*(r*sin1(a))+o.n*lift,o.n,col};}
 }
}
// Tail to skull: along, height of the outer ridge, half width, up, down.
constexpr Station leatherbackBody[]={{-.680f,.150f,.004f,.006f,.006f},{-.590f,.166f,.052f,.042f,.034f},{-.430f,.186f,.165f,.106f,.092f},{-.210f,.206f,.275f,.166f,.146f},{.030f,.220f,.345f,.200f,.182f},{.230f,.226f,.362f,.200f,.194f},{.380f,.228f,.322f,.180f,.184f},{.480f,.230f,.232f,.148f,.156f},{.560f,.230f,.165f,.118f,.128f},{.660f,.230f,.134f,.104f,.106f},{.740f,.230f,.118f,.098f,.098f}};
constexpr float leatherbackWing[][3]={{0,.085f,-.090f},{.18f,.088f,-.116f},{.36f,.076f,-.118f},{.52f,.080f,-.096f},{.68f,.060f,-.086f},{.84f,.014f,-.082f},{.95f,-.038f,-.086f},{1,-.070f,-.082f}};
constexpr float leatherbackRudder[][3]={{0,.060f,-.070f},{.30f,.070f,-.090f},{.62f,.086f,-.120f},{.85f,.066f,-.120f},{.96f,.030f,-.085f},{1,-.010f,-.045f}};
void draw58(const Call &a){
 Beast b=loose(a,.27f);
 const float pup=1-sm(.15f,.55f,a.self.grown),k=b.k,own=TAU*b.idle.seed;
 const bool ridden=a.mounted||bonds::ridden(),dead=foldBody>0,swim=!dead&&(a.swimming||ridden&&waterDepth(a.x+modelTail.x,a.y+modelTail.y)>.3f*k),land=!swim&&!dead;
 if(land&&a.d<92)contact(a.x,a.y,.66f*k,.38f*k,a.d,a.z,rgb(0x444527),true);
 const Move &m=b.move;
 const float ease=ridden?.4f:1,rest=dead?0:b.rest,eat=dead?0:b.eat*(1-rest),still=1-m.go;
 // In water it never glides: long slow beats, one after another. On land both
 // front flippers reach ahead together, press, and drag the body on.
 const float beat=1.2f*a.phase+own+.30f*sin1(T*.6f+own),power=ease*mix(.50f,1,m.go)*(1-.6f*rest);
 const Foot fore=foot(m,1,1,.30f),hind=foot(m,-1,1,.20f);
 const float press=land&&fore.down?m.go*sin1(PI*sat(.5f-fore.reach/mx(.02f,m.sweep))):0;
 const float lift=swim?-.026f*power*sin1(beat-.5f):land?.030f*press*ease-.022f:0;
 const float pitch=swim?.050f*power*sin1(beat+.9f):land?.070f*press*ease:0;
 const V ink=mix(rgb(0x1c2632),rgb(0x171c23),pup),slate=mix(rgb(0x42566a),rgb(0xc9d0d2),pup),white=rgb(0xd5dbdc),pink=rgb(0xd79a9c);
 // Pale and pink underneath, clouded with ink.
 auto under=[&](const Spot &s){return mix(mix(white,pink,.55f*blot(s.x+own,s.y,s.z,.13f)),ink,.75f*sm(.45f,.62f,blot(s.x,s.y+own,s.z,.10f,3)));};
 const float look=dead?0:mx(-.7f,mn(.7f,.7f*encounter::gaze(a.x,a.y,a.heading,a.id).angle+.9f*(bonds::active?mx(-.25f,mn(.25f,bonds::active[12])):headTurn)));
 const float nod=swim?.05f*sin1(beat-1.2f)*power:.10f*press,chew=.05f*sin1(3.6f*T+own);
 const float raise=dead?-.35f:mix(mix(.12f+nod+.04f*sin1(T*.45f+own)*still,-.40f,rest),-.55f+chew,eat);
 const float cp=cos1(pitch),sp=sin1(pitch);
 auto body=[&](float x,float y,float z){return V{x*cp-z*sp,y,z*cp+x*sp+lift};};
 // The neck is one skin with the back, and bends more towards the skull.
 auto bent=[&](float x,float y,float z){const float e=sq(sat((x-.40f)/.34f));return pos(x,y+.17f*e*sin1(.6f*look),z+.18f*e*sin1(raise));};
 V throat,nape;
 {
  GreenSeaTurtleTilt tilt(lift,pitch);
  constexpr int n=sizeof(leatherbackBody)/sizeof(Station);
  float at[n],X[n],Z[n],W[n],Up[n],Dn[n];
  for(int i=0;i<n;i++){const Station &s=leatherbackBody[i];at[i]=i;X[i]=s.x;Z[i]=s.z;W[i]=s.w;Up[i]=s.up+.003f*b.idle.breath*still;Dn[i]=s.down;}
  // Columns lie on the ridges and between them, so every ridge stays sharp.
  const bool herd=crowdLOD>1;
  const int per=b.close?3:b.far?1:2,rows=b.close?20:b.near?16:b.far?herd?4:7:11,top=6*per;
  open(8);sleeve.sides=herd?5:top+(b.near?5:b.far?2:3);
  static constexpr float R[]={0,.70f,1.16f,PI*.5f,PI-1.16f,PI-.70f,PI,PI};
  for(int r=0;r<=rows;r++){
   const float v=(n-1.f)*r/rows,x=curve(X,at,n,v),z=curve(Z,at,n,v),w=curve(W,at,n,v),u=curve(Up,at,n,v),d=curve(Dn,at,n,v);
   const float ridge=sm(.50f,.36f,x)*sm(-.68f,-.45f,x);
   for(int i=0;i<=sleeve.sides;i++){
    const int c=i%sleeve.sides,g=c/per,e=c%per;const bool back=c<=top,crest=back&&!e;
    const float A=herd?TAU*c/5:back?mix(R[g],R[g+1],per<3?.5f*e:e==0?0:e==1?.24f:.76f):PI*(1+float(c-top)/(sleeve.sides-top));
    const float out=ridge*(crest?.017f+(b.close&&(r&1)?.005f:0):back&&per>1?-.004f:0),s=cos1(A),t=sin1(A);
    const float y=s*(w+out),h=z+t*((t>0?u:d)+(t>0?out:0));
    sleeve.p[r][i]=bent(x,y,h);sleeve.at[r][i]={float(r)/rows,x,y,h,per>1?crest?ridge:0:.4f*ridge,t};
   }
   sleeve.share[r]=0;sleeve.n++;
  }
  stitch([&](const Spot &s){
   const V c=mix(ink,slate,.8f*s.side+.16f*blot(s.x+own,s.y,0,.12f));
   return mix(c,under(s),sm(-.12f,-.75f,s.top)*.9f);
  },!herd,!herd);
  // Flecks thicken towards the outer ridges, the shoulders and the neck.
  if(b.near)leatherbackFlecks(b,b.close?75:40,.0088f,white*.78f,pink*.80f,[&](int i,float &u,float &turn){
   const float q=rand1(U(i*11+5)),e=.48f*q*q;u=.10f+.86f*root(rand1(U(i*13+7)));turn=TAU*top/sleeve.sides*(i&1?e:1-e);
  });
  throat=bent(.585f,0,.225f);nape=bent(.700f,0,.228f);b.joint=bent(.735f,0,.230f);
  if(!b.far){
   // Only an old male's tail reaches past the point of the back.
   const float l=mix(.10f,.30f,a.self.male()?a.self.grown:0),w=.05f*sin1(T*.6f+own)*(1-foldBody);
   const V c[]={pos(-.42f,0,.135f),pos(-.52f,.2f*w,.125f),pos(-.52f-.5f*l,.5f*w,.108f),pos(-.52f-l,w,.088f)};const float r[]={.070f,.054f,.036f,.006f};
   hose(c,r,4,[&](const Spot &s){return mix(mix(white,pink,.4f),ink,sm(-.7f,-.1f,s.top));},b.near?7:4);
  }
 }
 bonds::band(throat,nape,.150f*k,k,.62f);
 auto fin=[&](const Spot &s){
  const V low=mix(under(s),ink,.35f+.5f*sm(.25f,.7f,s.u)),c=mix(low,mix(ink,slate,.22f*(1-pup)),sm(-.3f,.15f,s.top));
  return mix(c,white,(.12f+.6f*pup)*sm(.80f,1,ab(s.side)));
 };
 const float big=1+.10f*pup;
 for(int j=-1;j<=1;j+=2){
  const float mirror=j*.05f*sin1(T*.5f+own);
  GreenSeaTurtleFin wing={body(.335f,j*.175f,.180f),.980f*big,{},{},{},.080f,leatherbackWing,8},rudder={body(-.355f,j*.105f,.145f),.420f*big,{},{},{},.042f,leatherbackRudder,6};
  auto set=[](float *p,float x,float y){p[0]=x;p[1]=y;};
  if(swim){
   const float s=sin1(beat),v=cos1(beat);
   set(wing.sweep,.26f-.20f*power*v+.55f*rest,.66f-.32f*power*cos1(beat-.6f)+.7f*rest);
   set(wing.flap,-.06f+.30f*power*s,.02f+1.02f*power*sin1(beat-.8f)+mirror);
   set(wing.twist,.18f*power*v,.55f*power*cos1(beat-.5f));
   set(rudder.sweep,1.05f+.05f*s,1.20f+mirror);
   set(rudder.flap,-.05f+.10f*power*sin1(beat-1.6f),-.06f+.18f*power*sin1(beat-2.2f)+mirror);
   set(rudder.twist,.10f,.05f);
  }else{
   const float turn=land?-fore.reach*1.5f*ease:0,high=land?fore.lift*ease:0,kick=land?-hind.reach*1.5f*ease:0,up=land?hind.lift*ease:0;
   set(wing.sweep,.40f+turn+.55f*rest,1.02f+.75f*turn+.50f*rest);
   set(wing.flap,dead?-.10f:-.36f+2.2f*high,dead?.05f:.08f+2.6f*high);
   set(wing.twist,.10f,.04f);
   set(rudder.sweep,1.00f+kick+.12f*rest,1.16f+kick+.12f*rest);
   set(rudder.flap,dead?0:-.32f+2*up,.02f+2*up);
   set(rudder.twist,.05f,0);
  }
  for(int i=-1;i<=1;i+=2){
   const GreenSeaTurtleFin &q=i>0?wing:rudder;const float s=q.sweep[0],f=q.flap[0],l=.6f*q.len;
   care::segment(i,j,0,pos(q.root.x,q.root.y,q.root.z),pos(q.root.x-l*sin1(s)*cos1(f),q.root.y+j*l*cos1(s)*cos1(f),q.root.z+l*sin1(f)));
   if(i>0||crowdLOD<2)greenSeaTurtleFin(b,q,j,land?.004f:-9,fin,i>0?9:5,i>0?10:8);
   if(b.near)leatherbackFlecks(b,(i>0?18:6)/(b.close?1:2),.0065f,white*.8f,pink*.8f,[&](int e,float &u,float &turn){
    u=(i>0?.16f:.30f)+.72f*sq(rand1(U(e*11+i+9)));turn=(j>0?-1:1)*(.5f+2.1f*rand1(U(e*13+i+4)));
   });
   care::finishLeg();
  }
 }
 b.headYaw=look;b.headAngle=dead?.10f:mix(mix(.06f-.5f*nod,.10f,rest),(land?.22f:.50f)-2*chew,eat);
 Head head(b);
 const float size=1.18f*(1+.20f*pup);axisX=axisX*size;axisY=axisY*size;axisZ=axisZ*size;b.k*=size;
 static constexpr Station skull[]={{-.060f,.000f,.085f,.072f,.074f},{.000f,.004f,.106f,.087f,.082f},{.060f,.006f,.108f,.092f,.080f},{.115f,.002f,.096f,.086f,.074f},{.165f,-.006f,.076f,.070f,.066f},{.205f,-.014f,.055f,.053f,.054f},{.232f,-.020f,.035f,.036f,.033f},{.243f,-.024f,.015f,.016f,.014f}};
 shell(b,skull,8,[&](const Spot &s){
  V c=mix(mix(ink,slate,.18f*(1-pup)),under(s),.85f*sm(-.25f,-.60f,s.top));
  // The pink spot on the crown, above the eye that never closes.
  return mix(c,pink,.9f*sm(.046f,.018f,root(sq(s.x-.075f)+sq(s.y*1.25f)+(s.top<0?1:0))));
 },10,13);
 if(b.near){
  leatherbackFlecks(b,b.close?26:14,.0066f,white*.8f,pink*.85f,[&](int i,float &u,float &turn){
   const float q=-.75f+1.75f*rand1(U(i*17+5));u=.12f+.66f*rand1(U(i*13+2));turn=i&1?q:PI-q;
  });
  const float last=sleeve.n-1;
  for(int j=-1;j<=1;j+=2){
   auto skin=[&](float u,float turn){return crocodileOn(last*u,j>0?turn:PI-turn).p;};
   // The lip climbs to a notch in the middle, between two pale points.
   static constexpr float lip[][2]={{.985f,1.50f},{.965f,-.05f},{.90f,-.40f},{.78f,-.36f},{.64f,-.42f},{.52f,-.30f}};
   for(int i=0;i<5;i++)rod(skin(lip[i][0],lip[i][1]),skin(lip[i+1][0],lip[i+1][1]),b.k*.0034f,b.k*(i<4?.0034f:.001f),ink*.45f,4);
   const V tip=skin(.955f,-.02f);rod(tip,tip+axisX*.002f-axisZ*.015f,b.k*.0095f,b.k*.0030f,mix(white*.72f,ink,.25f),5);
   oval(skin(.90f,1.10f),{.0055f,.0045f,.0045f},anatomy::ink,5);
  }
 }
 if(!b.far)almond(b,{.122f,b.near?.0790f:.088f,.024f},(b.near?.0265f:.021f)*(1+.12f*pup),rgb(0x2a211d),slate*.7f,.36f,.92f,-.22f);
}
}
