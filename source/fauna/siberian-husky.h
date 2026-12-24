#pragma once
#include "grey-wolf.h"
// Siberian husky. Compact and plush, a dark cape over white, a masked face,
// blue eyes and a brush curled over the back.
//
// For other dogs: fill in a HuskyHead and call huskyHead() inside a Head
// scope. It draws skull, a jaw that opens, tongue, lips, cheek fur, eyes, nose
// and upright ears. Set earWide to 0 to add your own ears. huskyTufts() lays
// rows of fur on whatever skin greyWolfSkin holds: call huskySkin() first.
namespace beasts {
// How far the mouth hangs open, 0 to 1. It pants on the move, and now and then
// when it stands. The mouth is shut for a meal, for sleep and in death.
float huskySmile(const Beast &b){
 if(foldBody>0)return 0;
 const float now=sm(-.15f,.55f,sin1(T*.23f+TAU*b.idle.seed));
 return mx(now*.8f,b.move.go*(.55f+.45f*mx(b.move.trot,b.move.gallop)))*(1-b.eat)*(1-.75f*b.rest);
}
// Takes the skin just drawn, with places filled in half way between its corners,
// so tufts on a coarse trunk still get the right colour.
void huskySkin(const Beast &b){
 GreyWolfSkin &g=greyWolfSkin;g.take(b);
 if(sleeve.sides*2>=sidesMost||sleeve.n*2>ringsMost)return;
 const int N=sleeve.n,S=sleeve.sides;g.n=N*2-1;g.sides=S*2;
 auto half=[](const Spot &p,const Spot &q){return Spot{.5f*(p.u+q.u),.5f*(p.x+q.x),.5f*(p.y+q.y),.5f*(p.z+q.z),.5f*(p.side+q.side),.5f*(p.top+q.top)};};
 for(int r=0;r<g.n;r++)for(int i=0;i<=g.sides;i++){
  const int a=r/2,c=(r+1)/2,e=i/2,f=(i+1)/2;
  g.p[r][i]=mix(mix(sleeve.p[a][e],sleeve.p[a][f],.5f),mix(sleeve.p[c][e],sleeve.p[c][f],.5f),.5f);
  g.spot[r][i]=half(half(sleeve.at[a][e],sleeve.at[a][f]),half(sleeve.at[c][e],sleeve.at[c][f]));
 }
}
// Rows of tufts from u0 to u1 along the skin. mid is where round the body they
// are centred (.25 is the top) and arc how much of the way round they reach.
template<class Paint> void huskyTufts(float u0,float u1,int rows,int round,float mid,float arc,float way,float len,float w,float lift,Paint paint,int salt=0,float tuck=0){
 const float last=greyWolfSkin.n-1.f;
 for(int j=0;j<rows;j++)for(int i=0;i<round;i++){
  const float e=rand1(salt+j*31+i*7+5),v=rand1(salt+j*17+i*13+3);
  const float u=mix(u0,u1,rows>1?j/(rows-1.f):.5f)+(v-.5f)*.35f*(u1-u0)/rows;
  // tuck shortens the ones in the fold of the throat when the neck bends.
  const float q=mid+((i+.5f*(j&1)+.25f)/round-.5f)*arc,fold=1-tuck*sm(.2f,-.5f,sin1(TAU*q));
  greyWolfTuft(u*last,q,way,len*fold*(.80f+.40f*e),w*mix(.3f,1,fold),lift*fold*(.65f+.7f*v),(e-.5f)*.04f,.93f+.11f*v,paint);
 }
}
void huskyEye(const Beast &b,V at,float r,V iris,V lid,float ahead,float pupil,float slant=.20f){almond(b,at,r,iris,lid,ahead,pupil,slant);}
// Small thick triangles, furred inside, that lie back in a gallop.
void huskyEar(const Beast &b,V base,V tip,float w,V outer,V inner,float forward=.82f){
 static constexpr float at[]={0,.25f,.5f,.75f,.92f,1},wide[]={1,.93f,.72f,.43f,.20f,.06f};
 for(int j=-1;j<=1;j+=2){
  const float t=b.idle.twitch(j),back=b.move.gallop+.35f*b.eat,tall=tip.z-base.z,k=b.k;
  const V p=pos(base.x,j*base.y,base.z),q=pos(tip.x-.38f*back*tall-.18f*t*w,j*(tip.y+.35f*t*w),tip.z-.12f*back*tall-.12f*t*w);
  const V f=norm(q-p);V face=axisX*(forward/k)+axisY*(j*root(1-forward*forward)/k);face=norm(face-f*dot(face,f));
  if(b.far){rod(p,q,k*w*.8f,0,outer,3);continue;}
  const V side=cross(face,f);const int n=b.close?5:4;
  open(b.close?8:6);
  for(int i=0;i<=n;i++){const float u=float(i)/n,s=w*curve(wide,at,6,u);ring(mix(p,q,u),side*k,face*k,s,-.10f*s,.58f*s,{u,0,0,0,0,0});}
  stitch([&](const Spot &s){return mix(outer,inner*mix(.70f,1,s.u),edge(.15f,.55f,s.top)*edge(1,.80f,s.u));});
 }
}
struct HuskyHead {
 Station skull[8];              // Muzzle without the lower jaw.
 V hinge;float jaw,jawWide,jawDeep; // Corner of the mouth, then length, half width and depth.
 V eye;float eyeR;V iris,lid;float ahead=.88f,pupil=.42f; // pupil and iris are angles on the ball.
 V nose;float noseW,noseH;      // y of nose isn't used.
 V earBase,earTip;float earWide;V earOut,earIn;
 float cheek;                   // Length of the cheek fur.
 V lips,chin;
 int rings=12,sides=24; // A multiple of 8 keeps a corner on the middle line, for a blaze.
};
// The lower jaw with its tongue. gape opens it, out lets the tongue hang.
void huskyJaw(const Beast &b,const HuskyHead &h,float gape){
 if(!b.near)return;
 const V o=origin,x=axisX,z=axisZ;
 const float pant=gape*.03f*sin1(T*12+TAU*b.idle.seed),a=.02f+.36f*gape+pant,l=h.jaw,w=h.jawWide,d=h.jawDeep;
 origin=pos(h.hinge.x,0,h.hinge.z);axisX=x*cos1(a)-z*sin1(a);axisZ=z*cos1(a)+x*sin1(a);
 const Station bone[]={{-.20f*l,-.30f*d,w*.96f,.30f*d,.70f*d},{.10f*l,-.22f*d,w,.34f*d,.86f*d},{.50f*l,-.16f*d,w*.86f,.34f*d,.80f*d},{.84f*l,-.08f*d,w*.70f,.34f*d,.66f*d},{l,0,w*.42f,.24f*d,.36f*d}};
 const V gum=rgb(0x7a3238);
 shell(b,bone,5,[&](const Spot &s){
  V c=mix(h.chin,h.lips,edge(-.30f,.02f,s.top));
  return mix(c,gum,edge(.45f,.8f,s.top));
 },6,8);
 // The tongue lies in the jaw, and slides out over the front teeth.
 const float out=sm(.35f,.9f,gape);constexpr int n=7;V p[n];float r[n];
 V at=pos(.12f*l,0,.10f*d);p[0]=at;
 const float step=l*mix(.74f,1.42f,out)/(n-1);float run=.12f*l;
 for(int i=0;i<n;i++){
  const float u=i/(n-1.f);
  if(i){
   run+=step;const float bow=sm(.80f*l,1.22f*l,run)*1.15f*out-.16f*(1-u);
   at=at+(axisX*cos1(bow)-axisZ*sin1(bow))*step+axisY*(.004f*out*u*b.move.wave(2,.2f));p[i]=at;
  }
  r[i]=w*mix(.62f,.74f,u)*root(1-.80f*sq(sq(u))*u);
 }
 hose(p,r,n,[&](const Spot &s){return mix(rgb(0xd9737c),rgb(0xc05863),edge(.55f,.95f,s.top)*edge(.6f,.1f,ab(s.side)));},b.close?7:5,.22f);
 origin=o;axisX=x;axisZ=z;
}
template<class Paint> void huskyHead(const Beast &b,HuskyHead h,float gape,Paint paint){
 // Without a jaw of its own the muzzle reaches down to the chin.
 if(!b.near)for(int i=4;i<8;i++)h.skull[i].down+=h.jawDeep*(i<7?.75f:.3f);
 shell(b,h.skull,8,paint,h.rings,h.sides);
 if(b.near){
  greyWolfSkin.take(b);
  const GreyWolfSkin &m=greyWolfSkin;const int steps=b.close?9:4;
  // Dark lips along the lower edge of the muzzle, back to the cheek.
  for(int j=-1;j<=1;j+=2){
   Corner A,B;
   for(int i=0;i<=steps;i++){
    const float u=float(i)/steps,x=mix(h.skull[7].x-.003f,h.hinge.x-.012f,u);
    int g=0;while(g<m.n-2&&m.spot[g+1][0].x<x)g++;
    const float r=g+sat((x-m.spot[g][0].x)/mx(1e-4f,m.spot[g+1][0].x-m.spot[g][0].x));
    const float low=-.105f+.030f*sm(.6f,1,u),wide=.055f*(1-.75f*u);
    const float p=j>0?low:.5f-low,q=j>0?low-wide:.5f-low+wide;
    Corner C=bead(m.at(r,p)+m.out(r,p)*(b.k*.0016f),sheen(m.out(r,p),h.lips)),D=bead(m.at(r,q)+m.out(r,q)*(b.k*.0016f),sheen(m.out(r,q),h.lips));
    if(i){soft(A,B,C);soft(B,D,C);}
    A=C;B=D;
   }
  }
  if(h.cheek>0){
   const int rows=2,each=b.close?4:2;
   for(int j=-1;j<=1;j+=2)for(int r=0;r<rows;r++)for(int i=0;i<each;i++){
    const float e=rand1(r*9+i*5+77),v=mix(-.21f,.05f,(i+.4f*(r&1))/(each-.6f)),q=j>0?v:.5f-v;
    greyWolfTuft(mix(.10f,.32f,float(r)/(rows-1))*(m.n-1),q,-1,h.cheek*(.85f+.3f*e),b.close?.024f:.034f,h.cheek*(.20f+.12f*e),-j*.03f,.90f+.14f*e,paint);
   }
  }
  huskyJaw(b,h,gape);
 }
 huskyEye(b,h.eye,h.eyeR,h.iris,h.lid,h.ahead,h.pupil);
 nose(b,h.nose.x,h.nose.z,h.noseW,h.noseH,rgb(0x1b191b));
 if(h.earWide>0)huskyEar(b,h.earBase,h.earTip,h.earWide,h.earOut,h.earIn);
}
void draw100(const Call &a){
 const float pup=1-sm(.10f,.34f,a.self.age),heft=mix(a.self.male()?1.f:.92f,.90f,pup),low=.15f*pup;
 static constexpr Station grown[]={
  {-.475f,.700f,.080f,.070f,.085f},{-.41f,.712f,.135f,.118f,.145f},{-.29f,.712f,.156f,.126f,.196f},{-.10f,.702f,.158f,.130f,.216f},
  {.09f,.690f,.166f,.142f,.256f},{.27f,.695f,.166f,.152f,.268f},
  {.355f,.745f,.160f,.150f,.206f},{.42f,.805f,.152f,.138f,.176f},{.485f,.868f,.136f,.118f,.154f},{.545f,.918f,.116f,.106f,.118f}};
 Station body[10];
 for(int i=0;i<10;i++){
  body[i]=grown[i];body[i].z-=low;
  const float n=i>5?1:i==5?.5f:0,f=mix(1,heft,n);
  body[i].w*=f;body[i].up*=f;body[i].down*=mix(f,.80f,i>3?.6f*pup:0);
  body[i].x=body[i].x*(1-.12f*pup)-.02f*pup*n;
 }
 const float hs=(.705f-low)/.705f,fs=(.665f-low)/.665f,bone=1+.14f*pup;
 Plan plan={body,6,10,
  {-.305f*(1-.1f*pup),.078f,.705f-low,.285f*hs,.290f*hs,.190f*hs,.23f,{.104f,.066f*bone,.039f*bone,.032f*bone,.036f*bone},1.55f},
  {.222f*(1-.15f*pup),.084f,.665f-low,.245f*fs,.285f*fs,.150f*fs,.0f,{mix(.082f,.068f,pup),.053f*bone,.039f*bone,.034f*bone,.036f*bone},mix(1.65f,1.5f,pup)},
  Way::Paw,.62f,.17f,mix(.255f,.200f,pup),1.0f};
 Beast b=begin(100,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 for(int i=6;i<10;i++){const float f=sq((i-5)*.25f)*(b.move.go*.35f+b.move.gallop*.65f);body[i].z-=.075f*f;body[i].x+=.025f*f;}
 if(b.close)b.legSides=7;
 if(b.far){plan.hind.r[0]*=.80f;plan.hind.y*=.9f;plan.fore.r[0]*=.72f;plan.fore.y*=.70f;}
 // From nearly black to wolf grey, each its own.
 const float pale=.65f*b.idle.seed;
 const V dark=mix(rgb(0x2a2b31),rgb(0x5c5f67),pale),grey=mix(rgb(0x6b6d74),rgb(0x92959b),pale),white=rgb(0xe3dfd7),black=rgb(0x1b191b);
 auto coat=[&](const Spot &s){
  // The cape reaches lowest over the shoulder. White comes up the neck.
  const float t=s.top+.30f*(blot(s.x*.8f,s.y,s.z,.07f)-.5f);
  const float h=-.05f-.28f*edge(.0f,.16f,s.x)*edge(.33f,.24f,s.x)+.34f*edge(.27f,.40f,s.x)-.10f*edge(-.15f,-.30f,s.x);
  V c=mix(white,grey,edge(h-.34f,h-.02f,t));
  c=mix(c,dark,edge(h-.02f,h+.34f,t));
  return c*(.92f+.16f*blot(s.x*.5f,s.y,s.z,.05f,3));
 };
 // The throat gives way when the neck bends down.
 const float dine=bonds::active?sat(bonds::active[11]):feeding;
 for(int i=5;i<8;i++)body[i].down*=1-(i==6?.32f:.24f)*dine;
 // The fur hides the edges of a plainer trunk.
 const bool closeUp=b.close;b.close=false;hide(b,a.x,a.y,a.heading,a.id,coat);b.close=closeUp;
 if(b.near){
  huskySkin(b);const float f=(1-.40f*pup)*heft;const bool c=b.close;
  huskyTufts(.70f,.985f,c?5:3,c?9:6,.25f,1,-1,.120f*f,c?.037f:.056f,.022f*f,coat,0,.85f*b.eat);
  huskyTufts(.08f,.66f,c?5:3,c?5:4,.25f,.68f,-1,.120f*f,c?.036f:.054f,.010f,coat,91);
  // Feathered chest and belly.
  huskyTufts(.38f,.68f,c?3:1,3,.75f,.22f,-1,.11f*f,c?.036f:.046f,.012f,coat,37,.9f*b.eat);
 }
 bool taken=false;
 auto limb=[&](const Spot &s,int i,int j){
  if(b.near&&!taken){greyWolfSkin.take(b);taken=true;}
  const float out=edge(-.35f,.45f,s.side*j);
  V c=mix(dark,grey,edge(i>0?.0f:.10f,i>0?.16f:.26f,s.u));
  c=mix(c,white,mx(1-out,edge(i>0?.10f:.20f,i>0?.30f:.42f,s.u+.04f*s.top*i)));
  return c*(.94f+.12f*blot(s.x,s.y,s.z,.05f,3));
 };
 legs(b,coat,limb,[&](int i,int j,const Leg &l){
  Beast plain=b;plain.close=false;greyWolfPaw(plain,l,white,black);
  if(b.close)for(int e=0;e<4;e++){
   const float y=(e-1.5f)*.5f,r=l.r[4]*1.40f;
   rod(pos((1.50f-.42f*y*y)*r,y*.92f*r,.34f*r),pos((1.74f-.42f*y*y)*r,y*.95f*r,.05f*r),b.k*.10f*r,0,black,3);
  }
  if(!b.near)return;
  auto paint=[&](const Spot &s){return limb(s,i,j);};
  const int h=greyWolfSkin.n-2,rows=2;
  for(int q=0;q<rows;q++)for(int e=0;e<3;e++){
   const float v=rand1(q*7+e*15+i+23),out=(e+.5f*(q&1))/3*.42f-.30f;
   greyWolfTuft(mix(.10f,i>0?.38f:.50f,float(q)/(rows-1))*h+.4f*v,j>0?out:.5f-out,1,(i>0?.080f:.105f)*(1-.4f*pup)*(1-.6f*b.rest),b.close?.026f:.040f,.007f+.007f*v+(e?0:.009f),0,.94f+.12f*v,paint);
  }
  taken=false;
 });
 // Curled over the back, its white underside turned out. It opens in a gallop.
 auto brush=[&](const Spot &s){
  V c=mix(dark,grey,edge(.45f,-.05f,s.top));
  c=mix(c,white,edge(-.12f,-.62f,s.top));
  return mix(c,white,edge(.88f,.97f,s.u));
 };
 const float loosen=b.move.gallop;
 tail(b,{mix(.62f,.34f,pup),mix(mix(1.15f,.70f,pup),-.30f,loosen),mix(mix(3.3f,1.5f,pup),.55f,loosen),.045f,mix(.074f,.050f,pup),.40f,.16f,2.4f},brush);
 if(b.near){
  greyWolfSkin.take(b);
  huskyTufts(.10f,.92f,b.close?5:3,b.close?6:4,.25f,1,1,.105f*(1-.4f*pup),b.close?.037f:.048f,.022f*(1-.5f*pup),brush,61);
 }
 {
  Head head(b);
  static constexpr Station dog[]={{-.100f,.004f,.092f,.068f,.096f},{-.030f,.020f,.136f,.098f,.120f},{.044f,.022f,.134f,.094f,.120f},{.096f,-.002f,.100f,.068f,.086f},{.130f,-.024f,.073f,.051f,.048f},{.176f,-.031f,.063f,.048f,.038f},{.216f,-.034f,.055f,.043f,.033f},{.240f,-.035f,.039f,.032f,.024f}};
  static constexpr Station cub[]={{-.108f,.004f,.094f,.088f,.098f},{-.036f,.026f,.148f,.126f,.130f},{.042f,.028f,.152f,.120f,.132f},{.094f,.000f,.116f,.082f,.092f},{.124f,-.030f,.080f,.052f,.044f},{.152f,-.040f,.066f,.044f,.032f},{.174f,-.043f,.055f,.038f,.027f},{.187f,-.044f,.038f,.028f,.020f}};
  HuskyHead h;const float broad=mix(a.self.male()?1.f:.95f,1,pup);
  for(int i=0;i<8;i++){
   const Station &p=dog[i],&q=cub[i];
   h.skull[i]={mix(p.x,q.x,pup),mix(p.z,q.z,pup),mix(p.w*broad,q.w,pup),mix(p.up,q.up,pup),mix(p.down,q.down,pup)};
  }
  auto at=[&](V p,V q){return mix(p,q,pup);};
  h.hinge=at({.102f,0,-.060f},{.095f,0,-.063f});h.jaw=mix(.124f,.080f,pup);h.jawWide=mix(.058f*broad,.060f,pup);h.jawDeep=mix(.037f,.030f,pup);
  h.eye=at({.087f,.064f*broad,.034f},{.103f,.076f,.024f});h.eyeR=mix(.0275f,.0325f,pup);
  h.iris=rgb(0x86c3ee);h.lid=white*.92f;h.ahead=mix(.88f,.85f,pup);h.pupil=mix(.38f,.46f,pup);
  h.nose=at({.242f,0,-.015f},{.189f,0,-.028f});h.noseW=mix(.0275f,.024f,pup);h.noseH=mix(.0225f,.019f,pup);
  h.earBase=at({-.022f,.070f,.076f},{-.026f,.090f,.100f});h.earTip=at({-.030f,.092f,.212f},{-.030f,.118f,.200f});h.earWide=.060f;
  h.earOut=dark;h.earIn=mix(white,rgb(0xd9b5a8),.35f);
  h.cheek=.085f*(1-.4f*pup)*heft;h.lips=black;h.chin=white;
  const float browX=h.eye.x;
  auto face=[&](const Spot &s){
   const float y=ab(s.y),x=s.x-browX;
   // A dark cap that ends above the eyes and runs back past the cheek.
   float cap=edge(.005f,-.035f,x+.25f*y)*edge(-.30f,.12f,s.top-1.6f*x-.12f);
   // The point of the cap runs down between the eyes to the bridge.
   cap=mx(cap,edge(.036f,.006f,y)*edge(.080f,.015f,x)*edge(.4f,.7f,s.top));
   V c=mix(white,mix(grey,dark,edge(.3f,.9f,cap)),cap);
   return c*(.95f+.10f*blot(s.x,s.y,s.z,.04f));
  };
  huskyHead(b,h,huskySmile(b),face);
 }
 sexed(b,-.44f,.59f-low,.62f,white*.9f);
}
}
