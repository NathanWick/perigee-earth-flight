#pragma once
#include "grey-wolf.h"
// Fennec fox. A small light fox under two enormous ears, with a short fine
// muzzle, dark eyes, furred feet and a full tail with a black tip.
namespace beasts {
// It sleeps rolled up in a ring. The straight lying body is bent sideways
// along its length: the trunk round, the neck tighter, the skull not at all.
struct FennecfoxCurl {
 float g,side;
 // Where a point x along the straight body goes, and which way it then faces.
 V path(float x,float &turn)const{
  static constexpr float from[]={-.07f,.22f,.38f},bend[]={4.1f,8.6f,0},back[]={-.07f,-.38f},tail[]={4.6f,3.9f};
  V p={-.07f,0,0};turn=0;
  const bool ahead=x>-.07f;const int n=ahead?3:2;
  for(int i=0;i<n;i++){
   const float a=ahead?from[i]:back[i],e=i==n-1?x:ahead?mn(x,from[i+1]):mx(x,back[i+1]),d=e-a;
   if(ahead?d<=0:d>=0)break;
   const float w=(ahead?bend:tail)[i]*g*d,m=turn+.5f*w,chord=ab(w)<.001f?d:d*sin1(.5f*w)/(.5f*w);
   p=p+V{cos1(m)*chord,sin1(m)*chord,0};turn+=w;
  }
  return p;
 }
 V place(V v,bool head=false)const{
  const V o=v-origin;const float e=1/dot(axisX,axisX),x=dot(o,axisX)*e,y=side*dot(o,axisY)*e;float a;V p=path(head?.40f:x,a);if(head)p=p+V{cos1(a),sin1(a),0}*(x-.40f);
  return v+axisX*(p.x-sin1(a)*y-x)+axisY*(side*(p.y+cos1(a)*y-y-.27f*g));
 }
 // The same for a corner that has already been turned to the camera.
 void cam(V &p,bool head=false)const{
  V w=right*p.x+up*p.y+front*p.z;w.x/=chartEast;
  p=modelCam(place(w+(::eye-modelTile)-(modelTail-cameraTail),head));
 }
 // The sun as a part sees it that will be turned later.
 V light(float x)const{float a;path(x,a);const V X=norm(axisX),Y=norm(axisY);const float u=dot(sun,X),v=side*dot(sun,Y),c=cos1(a),s=sin1(a);
  return sun+X*(u*c+v*s-u)+Y*(side*(v*c-u*s-v));}
};
// The ears: tall hollow leaves with a pale fringe. Each turns on its own.
void fennecfoxEars(const Beast &b,V base,V tip,float w,Dye skin,V hair){
 static constexpr float at[]={0,.18f,.42f,.68f,.88f,1},wide[]={.68f,.95f,1,.76f,.40f,.09f};
 for(int j=-1;j<=1;j+=2){
  const float t=b.idle.twitch(j),still=foldBody>0?0:1,k=b.k,tall=tip.z-base.z,back=mx(.55f*b.move.gallop,mx(.42f*b.rest,.20f*b.move.trot));
  // A slow swivel towards sounds, out of step with the other one.
  const float turn=still*(.50f*sm(-.2f,.8f,sin1(T*(.83f+.11f*j)+TAU*b.idle.seed+j*1.9f))-.12f)*(1-.7f*b.move.gallop)+.35f*t;
  const V p=pos(base.x-.022f*b.rest,j*base.y,base.z+.022f*b.rest),q=pos(tip.x-back*tall+.05f*tall*b.move.wave(1,.45f),j*(tip.y+.10f*turn*tall),tip.z-.30f*back*tall);
  const V f=norm(q-p);const float a=.62f+turn;
  V face=axisX*(cos1(a)/k)+axisY*(j*sin1(a)/k);face=norm(face-f*dot(face,f));const V side=cross(face,f);
  const int n=b.close?6:b.near?5:3;open(b.close?12:b.near?8:4);
  for(int i=0;i<=n;i++){
   const float u=float(i)/n,s=w*curve(wide,at,6,u);
   // Hollow in front, and bowed a little to the back.
   ring(mix(p,q,u)-face*(k*.10f*tall*sin1(PI*u)*.5f),side*k,face*k,s,-.30f*s,.62f*s,{u,0,0,0,0,0});
  }
  stitch(skin);
  if(!b.near)continue;
  greyWolfSkin.take(b);
  const int hairs=b.close?5:3;
  for(int e=0;e<2;e++)for(int i=0;i<hairs;i++){
   const float v=rand1(i*7+e*31+5),u=mix(.05f,.74f,(i+.3f*v)/hairs);
   greyWolfTuft(u*(greyWolfSkin.n-1),e?.452f:.048f,1,(.085f+.03f*v)*(tall/.32f),b.close?.009f:.018f,.018f,e?-.12f:.12f,1,[&](const Spot&){return hair;});
  }
 }
}
void draw135(const Call &a){
 const float kit=1-sm(.10f,.34f,a.self.age),heft=mix(a.self.male()?1.f:.93f,.92f,kit);
 static constexpr Station grown[]={
  {-.40f,.548f,.050f,.050f,.060f},{-.345f,.556f,.092f,.098f,.112f},{-.235f,.560f,.112f,.118f,.134f},{-.07f,.560f,.106f,.112f,.124f},
  {.08f,.556f,.108f,.117f,.146f},{.195f,.562f,.108f,.120f,.156f},
  {.258f,.597f,.106f,.112f,.148f},{.310f,.643f,.102f,.104f,.132f},{.354f,.690f,.094f,.090f,.112f},{.392f,.726f,.084f,.074f,.090f}};
 const float low=.13f*kit;
 Station body[10];
 for(int i=0;i<10;i++){
  body[i]=grown[i];const float n=i>5?1:i==5?.5f:0,f=mix(1,heft,n);body[i].z-=low;
  body[i].w*=f*(1+.14f*kit);body[i].up*=f;body[i].down*=f*(1-.08f*kit);body[i].x*=1-.20f*kit;
 }
 const float hs=(.50f-low)/.50f,fs=(.47f-low)/.47f,bone=1+.22f*kit;
 Plan plan={body,6,10,
  {-.262f*(1-.2f*kit),.056f,.50f-low,.198f*hs,.215f*hs,.140f*hs,.25f,{.062f,.038f*bone,.0205f*bone,.0175f*bone,.0205f*bone},1.62f},
  {.158f*(1-.2f*kit),.056f,.47f-low,.172f*fs,.200f*fs,.108f*fs,0,{.050f,.031f*bone,.0205f*bone,.0175f*bone,.0205f*bone},1.60f},
  Way::Paw,.95f,.20f,mix(.225f,.160f,kit),.95f};
 Beast b=begin(135,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 const FennecfoxCurl curl{foldBody>0?0:b.rest,b.idle.seed>.5f?1.f:-1.f};
 const bool rolled=curl.g>.001f;
 if(shadowPass&&b.rest>.5f){oval(pos(-.05f,0,.12f),{.37f,.36f,.12f},rgb(0xc9a878),10);return;}
 if(b.close)b.legSides=7;
 const int first=count,chip=bodyChip::wearing;if(rolled)bodyChip::wearing=-2;
 // It bounds on springs: more lift in the trot and the gallop than a big fox.
 b.bob+=b.ride*(.012f*b.move.wave(2,.62f)*b.move.trot*(1-b.move.gallop)+.040f*b.move.wave(1,.80f)*b.move.gallop);
 // The head comes forward on the move, and down to the ground in its sleep.
 for(int i=6;i<10;i++){const float f=sq((i-5)*.25f);body[i].z-=f*(.050f*b.move.go+.180f*b.rest);body[i].x+=.018f*f*b.move.go;}
 if(b.far){plan.hind.r[0]*=.80f;plan.hind.y*=.9f;plan.fore.r[0]*=.75f;plan.fore.y*=.75f;}
 plan.hind.r[0]*=1-.35f*b.rest;plan.fore.r[0]*=1-.35f*b.rest;plan.hind.y*=1-.6f*b.rest;plan.fore.y*=1-.60f*b.rest;
 const V sand=mix(rgb(0xcdac7c),rgb(0xc9b08c),kit),deep=mix(rgb(0xb08756),rgb(0xb0936c),kit),cream=rgb(0xe3d0ae),white=rgb(0xeee6d8),black=rgb(0x241c1b);
 auto coat=[&](const Spot &s){
  // Warm along the back, whitish below and down the front of the neck.
  const float n=.40f*(blot(s.x*.6f,s.y,s.z,.07f)-.5f),t=s.top+n;
  V c=mix(sand,deep,.75f*edge(.35f,.98f,t));
  c=mix(c,cream,.60f*edge(.05f,-.50f,t));
  c=mix(c,white,edge(-.55f,-.90f,t));
  c=mix(c,white,.9f*edge(.20f,.32f,s.x)*edge(.10f,-.45f,t));
  return c*(.93f+.14f*blot(s.x*.5f,s.y,s.z,.05f,3));
 };
 hide(b,a.x,a.y,a.heading,a.id,coat);
 V collar;const bool tagged=rolled&&bonds::collared(collar)&&!shadowPass;
 if(tagged){
  const V p=curl.place(V{bonds::active[11]-modelTile.x,bonds::active[12]-modelTile.y,bonds::active[13]});
  bonds::active[11]=p.x+modelTile.x;bonds::active[12]=p.y+modelTile.y;
 }
 if(b.near){
  greyWolfSkin.take(b);const float last=greyWolfSkin.n-1.f,fluff=1-.30f*kit;
  const int rows=b.close?4:3,round=b.close?8:7;
  for(int j=0;j<rows;j++)for(int i=0;i<round;i++){
   const float u=mix(.70f,.98f,float(j)/(rows-1)),q=(i+.5f*(j&1))/round,e=rand1(j*31+i*7+5),under=.5f-.5f*sin1(TAU*q);
   if(kit>.3f&&q>.1f&&q<.4f)continue;
   greyWolfTuft(u*last,q,-1,(.070f+.025f*e+.020f*under)*fluff*heft,b.close?.027f:.042f,(.007f+.007f*e+.012f*under)*heft,(e-.5f)*.03f,.95f+.10f*rand1(j*17+i*13+3),coat);
  }
  const int lines=b.close?4:3,across=b.close?4:3;
  for(int j=0;j<lines;j++)for(int i=0;i<across;i++){
   const float e=rand1(j*23+i*11+91),u=mix(.10f,.66f,(j+.4f*(e-.5f))/(lines-1)),q=.25f+((i+.5f*(j&1)+.25f)/across-.5f)*.76f;
   greyWolfTuft(u*last,q,-1,(.075f+.030f*e)*fluff,b.close?.024f:.040f,.005f+.005f*e,(e-.5f)*.03f,.95f+.10f*rand1(j*19+i*5+7),coat);
  }
 }
 auto limb=[&](const Spot &s,int,int){
  V c=mix(sand,cream,edge(.25f,.62f,s.u));
  c=mix(c,white,mx(.80f*edge(.50f,.90f,s.u),.6f*edge(.2f,-.6f,s.top)*edge(.2f,.4f,s.u)));
  return c*(.95f+.10f*blot(s.x,s.y,s.z,.05f,3));
 };
 legs(b,coat,limb,[&](int,int,const Leg &l){
  // Fur covers the toes and hides the claws.
  Beast plain=b;plain.close=false;Leg soft=l;soft.r[4]*=1.16f;greyWolfPaw(plain,soft,white*.97f,black);
 });
 if(b.rest>.02f)for(int j=-1;j<=1;j+=2){
  const float g=b.rest;
  oval(trunk(b,plan.hind.x+.050f,.530f-low)+axisY*(j*.080f),{.135f*g,.068f*g,.100f*g},mix(sand,deep,.25f),b.close?11:7);
  oval(trunk(b,plan.fore.x-.040f,.520f-low)+axisY*(j*.066f),{.095f*g,.054f*g,.084f*g},mix(sand,deep,.25f),b.close?10:6);
 }
 sexed(b,-.365f,.448f-low,.50f,cream);
 const V day=sun;
 bool smudge=true;
 auto brush=[&](const Spot &s){
  V c=mix(mix(sand,deep,.60f*edge(-.2f,.8f,s.top)),cream,.6f*edge(.1f,-.7f,s.top));
  // A dark smudge on top near the root, and the black tip.
  if(smudge)c=mix(c,black,.28f*edge(.12f,.18f,s.u)*edge(.32f,.24f,s.u)*edge(.3f,.9f,s.top));
  return mix(c,black,edge(.76f,.87f,s.u));
 };
 if(rolled)sun=curl.light(-.75f);
 tail(b,{mix(.66f,.40f,kit)*(1+mix(.24f,.65f,kit)*b.rest),-.72f+.50f*b.move.trot+.12f*b.move.gallop,.62f-.35f*b.move.gallop,.032f,mix(.092f,.060f,kit)*(1-.10f*b.rest),.24f,.14f*(1-.9f*b.rest),1.7f},brush);smudge=false;
 if(b.near){
  greyWolfSkin.take(b);const float last=greyWolfSkin.n-1.f;
  const int rows=b.close?4:3,round=b.close?6:5;
  for(int j=0;j<rows;j++)for(int i=0;i<round;i++){
   const float u=mix(.14f,.88f,float(j)/(rows-1)),e=rand1(j*13+i*29+41);
   greyWolfTuft(u*last,(i+.5f*(j&1))/round,1,(.085f+.035f*e)*(1-.4f*kit),b.close?.028f:.044f,(.010f+.010f*e)*(1-.3f*kit),(e-.5f)*.06f,.93f+.13f*rand1(j*7+i*3+61),brush);
  }
 }
 const int skullFrom=count;
 {
  Head head(b);
  if(rolled){const V X=axisX,Y=axisY,Z=axisZ;axisX=norm(cross(Y,V{0,0,1}));axisY=norm(cross(V{0,0,1},axisX));sun=day;sun=curl.light(.45f);axisX=X;axisY=Y;axisZ=Z;}
  // Broad cheeks run quickly into a short, very fine muzzle.
  static constexpr Station fox[]={{-.090f,.004f,.070f,.066f,.074f},{-.030f,.016f,.117f,.092f,.097f},{.032f,.014f,.115f,.086f,.097f},{.078f,-.008f,.080f,.058f,.072f},{.112f,-.027f,.047f,.038f,.047f},{.150f,-.036f,.033f,.030f,.035f},{.186f,-.041f,.026f,.024f,.027f},{.203f,-.043f,.018f,.017f,.019f}};
  static constexpr Station cub[]={{-.100f,.004f,.084f,.078f,.086f},{-.034f,.020f,.130f,.108f,.112f},{.034f,.018f,.130f,.102f,.112f},{.080f,-.008f,.096f,.068f,.087f},{.108f,-.031f,.058f,.041f,.056f},{.134f,-.041f,.043f,.032f,.041f},{.156f,-.045f,.034f,.026f,.032f},{.168f,-.046f,.023f,.018f,.022f}};
  Station skull[8];const float broad=mix(a.self.male()?1.f:.95f,1,kit),big=1.12f;
  for(int i=0;i<8;i++){
   const Station &p=fox[i],&q=cub[i];
   skull[i]={mix(p.x*big,q.x,kit),mix(p.z*big,q.z,kit),mix(p.w*broad*big,q.w,kit),mix(p.up*big,q.up,kit),mix(p.down*big,q.down,kit)};
  }
  auto at=[&](V p,V q){return mix(p*big,q,kit);};
  const V look=at({.079f,.0530f*broad,.015f},{.085f,.065f,.013f});
  auto face=[&](const Spot &s){
   const float x=s.x/mix(big,.84f,kit);
   V c=mix(sand,deep,.60f*edge(.40f,.95f,s.top)*edge(.13f,.03f,x));
   // Pale brows and cheeks, a brown streak from the eye to the muzzle.
   c=mix(c,white,.80f*edge(.045f,.020f,ab(ab(s.y)-.056f))*edge(.030f,.050f,x)*edge(.10f,.08f,x)*edge(.35f,.6f,s.top));
   c=mix(c,white,edge(.22f,-.16f,s.top-1.1f*mn(0,x-.03f)));
   c=mix(c,rgb(0x6f4a30),.70f*edge(.094f,.110f,x)*edge(.160f,.130f,x)*edge(.34f,.10f,ab(s.top-.38f)));
   return c*(.97f+.06f*blot(s.x,s.y,s.z,.04f));
  };
  shell(b,skull,8,face,14,12);
  if(b.near){
   greyWolfSkin.take(b);const GreyWolfSkin &m=greyWolfSkin;const int steps=b.close?7:4;
   for(int j=-1;j<=1;j+=2){
    // Dark lips on the muzzle's own skin.
    Corner A,B;
    for(int i=0;i<=steps;i++){
     const float u=float(i)/steps,r=mix(.985f,mix(.66f,.69f,kit),u)*(m.n-1),down=-.088f+.024f*sm(.7f,1,u),wide=.010f*(1-.75f*u);
     const float p=j>0?down:.5f-down,q=j>0?down-wide:.5f-down+wide;
     const Corner C=bead(m.at(r,p)+m.out(r,p)*(b.k*.0018f),sheen(m.out(r,p),black)),D=bead(m.at(r,q)+m.out(r,q)*(b.k*.0018f),sheen(m.out(r,q),black));
     if(i){soft(A,B,C);soft(B,D,C);}
     A=C;B=D;
    }
    // Cheek fur.
    for(int r=0;r<2;r++)for(int i=0;i<3;i++){
     const float e=rand1(r*9+i*5+77),v=mix(-.20f,.05f,(i+.4f*r)/2.4f);
     greyWolfTuft(mix(.14f,.36f,r)*(m.n-1),j>0?v:.5f-v,-1,(.066f+.020f*e)*(1-.25f*kit),b.close?.021f:.028f,.016f+.010f*e,-j*.03f,.96f+.07f*e,face);
    }
   }
  }
  almond(b,look,(b.near?1.f:.80f)*mix(.0335f,.0355f,kit),rgb(0x4a2a17),mix(sand,white,.35f),.74f,.72f,-.20f);
  nose(b,mix(.229f,.170f,kit),mix(-.034f,-.036f,kit),.0195f,.0165f,black);
  whiskers(b,mix(.185f,.140f,kit),.032f,-.048f,.085f*(1-.4f*kit),black,2);
  const V inner=rgb(0xd9ab8c),hair=white*1.04f;
  auto leaf=[&](const Spot &s){
   const V in=mix(inner*mix(.70f,1.05f,sm(0,.6f,s.u)),hair,edge(.55f,.93f,ab(s.side)));
   return mix(mix(mix(sand,deep,.35f),deep,.4f*s.u),in,edge(.1f,.5f,s.top)*edge(1,.94f,s.u));
  };
  fennecfoxEars(b,at({-.020f,.070f,.056f},{-.022f,.088f,.064f}),at({-.045f,.195f,.352f},{-.050f,.205f,.300f}),mix(.106f,.086f,kit),leaf,hair);
 }
 sun=day;
 bodyChip::wearing=chip;
 if(rolled&&!shadowPass){
  for(int i=first;i<count;i++)curl.cam(verts[i].p,i>=skullFrom);
  for(auto &f:care::legs)curl.cam(f.origin);
 }
}
}
