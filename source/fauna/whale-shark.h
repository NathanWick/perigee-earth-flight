#pragma once
// Whale shark. A long heavy body behind a broad flat head, with the mouth right
// across the front, three ridges along each flank and a net of pale spots.
#include "great-white-shark.h"
#include "dolphin.h"
namespace beasts {
// From above the front of the head is a wide, shallow curve: how far the skin
// at x stands back at its sides.
float whaleSharkCurl(const Fish &f,float x){const float e=f.X[f.n-1];return .085f*sq(sm(e-.20f,e,x));}
// The body and the inside of the mouth in one skin: it runs up to the lips and
// back in. The last Station is the lip. Spot.u is over 1 inside the mouth.
template<class Paint,class Seam> void whaleSharkSkin(const Fish &f,Paint paint,Seam seam,int rows,int half){
 const Beast &b=f.b;
 if(!b.close){rows=b.near?rows*3/4:crowdLOD>1?5:b.far?9:rows/2;half=b.near?half*3/4:crowdLOD>1?3:b.far?4:half*3/5;}
 static constexpr float in[4][3]={{.014f,.95f,.92f},{.07f,.90f,.90f},{.17f,.78f,.74f},{.27f,.50f,.42f}};
 const int inner=b.near?4:crowdLOD?1:2,low=int(mx(1,half*.42f));
 open(2*half);sleeve.sides=2*half;
 const float lip=f.X[f.n-1];
 for(int r=0;r<=rows+inner;r++){
  const int k=r-rows-1;const float left=mx(0,1-float(r)/rows);
  const float x=mix(lip,f.X[0],left*root(left)),deep=k<0?0:in[k][0],w=f.width(x)*(k<0?1:in[k][1]),tall=k<0?1:in[k][2];
  const float z=f.middle(x),up=f.above(x)*tall,dn=f.below(x)*tall,v=mx(-.93f,mn(.93f,seam(x))),at=angleOf(v,root(1-v*v));
  const float curl=whaleSharkCurl(f,x);
  for(int i=0;i<=2*half;i++){
   const int e=i>half?2*half-i:i;
   const float g=e<=low?mix(-.25f*TAU,at-.018f,float(e)/low):mix(at+.018f,.25f*TAU,float(e-low-1)/(half-low-1));
   const float c=e==0||e==half?0:cos1(g)*(i>half?-1:1),s=e==0?-1:e==half?1:sin1(g);
   const V o={x-deep-curl*c*c-(s<0?-.14f*s*curl:0),w*c,z+s*(s>0?up:dn)};
   sleeve.p[r][i]=f.place(o);sleeve.at[r][i]={k<0?1-left:2.f+k,o.x,o.y,o.z,c,s};
  }
  sleeve.n++;
 }
 stitch(paint);
}
// A short stretch of the body, to lay many marks on at little cost. u runs along
// it from 0 to 1, g is the angle up from the side.
struct WhaleSharkSlice {
 struct Cut {V c,d,l,u;float z,w,up,dn,curl;} cut[2];float len;
 WhaleSharkSlice(const Fish &f,float x,float l):len(l){for(int i=0;i<2;i++){Cut &q=cut[i];const float at=x+(i-.5f)*len;f.frame(at,q.c,q.d,q.l,q.u);q.curl=whaleSharkCurl(f,at);q.z=f.middle(at);q.w=f.width(at);q.up=f.above(at);q.dn=f.below(at);}}
 V at(float u,float g,int j,float lift)const{
  const float c=cos1(g),s=sin1(g);V p[2];
  for(int i=0;i<2;i++){const Cut &q=cut[i];p[i]=q.c-q.d*(q.curl*c*c)+q.l*(j*c*(q.w+lift))+q.u*(q.z+s*((s>0?q.up:q.dn)+lift));}
  return p[0]+(p[1]-p[0])*u;
 }
 // An oval mark, long and high its half sizes in metres.
 void mark(Fans &fans,float dx,float g,int j,float high,float wide,float lift,V col)const{
  const float turn=high/mx(.03f,.5f*(cut[0].w+cut[0].up)),u=.5f+dx/len;
  const V m=at(u,g,j,lift),n=norm(at(u,g,j,lift+.05f)-m);
  bodyChip::Knot *q=fans.add({m,n,col});
  for(int i=0;i<=fans.faces;i++){const float a=j*TAU*(i%fans.faces)/fans.faces;q[i]={at(u+wide/len*cos1(a),g+j*turn*sin1(a),j,lift*.8f),n,col*.95f};}
 }
};
// A round mark on a fin drawn by Fish::fin: v from root to tip, t from the back
// edge (0) to the front one, face 1 or -1.
void whaleSharkFinDot(const Fish &f,Fans &fans,const FishFin &q,int j,float v,float t,int face,float r,V col){
 auto at=[&](float v,float t){
  const V a=mix(mix(q.front,q.lead,v),mix(q.lead,q.tip,v),v),c=mix(mix(q.back,q.trail,v),mix(q.trail,q.tip,v),v);
  V p=mix(c,a,t);p.y*=j;return p+q.sway*(v*v);
 };
 const V p=at(v,t),X=norm(at(v,t+.05f)-p),Y0=at(v+.03f,t)-p,Y=norm(Y0-X*dot(Y0,X)),N=cross(X,Y)*float(face);
 const float c=2*t-1,h=q.thick*(1-.86f*v)*root(1-c*c)*(.68f+.32f*c)+.0035f;
 const V m=f.place(p+N*h),n=norm(f.place(p+N*(h+.05f))-m);
 bodyChip::Knot *k=fans.add({m,n,col});
 for(int i=0;i<=fans.faces;i++){const float a=face*TAU*(i%fans.faces)/fans.faces;k[i]={f.place(p+N*h+X*(r*cos1(a))+Y*(r*sin1(a))),n,col*.95f};}
}
void draw29(const Call &a){
 Beast b=loose(a);
 b.idle.blink=1; // It has no lids.
 const bool male=a.self.male();const float grown=a.self.grown,young=1-grown,cow=male?0:grown,own=TAU*b.idle.seed;
 const float turn=dolphinTilt(a,.45f);
 const float meal=encounter::drinking||foldBody>0?0:b.eat,bite=meal*(.80f+.20f*sin1(1.5f*T+own));
 // It hangs a little tail-down to filter.
 if(!a.mounted&&!bonds::ridden()){const float p=.20f*meal;const V x=axisX,z=axisZ;axisX=x*cos1(p)+z*sin1(p);axisZ=z*cos1(p)-x*sin1(p);}
 Station body[]={
  {-1.00f,.030f,.022f,.030f,.030f},{-.93f,.026f,.040f,.038f,.036f},{-.84f,.020f,.058f,.052f,.048f},{-.68f,.012f,.088f,.090f,.084f},
  {-.45f,.004f,.146f,.158f,.146f},{-.20f,0,.206f,.224f,.200f},{.06f,0,.240f,.260f,.230f},{.28f,0,.250f,.257f,.234f},
  {.48f,0,.250f,.230f,.216f},{.64f,0,.247f,.206f,.190f},{.78f,-.004f,.241f,.178f,.158f},{.88f,-.008f,.232f,.149f,.126f},
  {.95f,-.012f,.217f,.116f,.096f},{.985f,-.014f,.203f,.078f,.064f},{1.f,-.015f,.192f,.013f,.013f}};
 const float gape=bite+.03f*(.5f+.5f*b.idle.breath)*(1-foldBody);
 for(Station &s:body){
  const float e=sm(.66f,1.f,s.x),lip=s.x>.99f?1.f:0.f;
  s.up+=gape*e*(.030f+.060f*lip);s.down+=gape*e*(.135f+.045f*lip);s.w+=.012f*gape*e;
 }
 const float tempo=a.phase*1.65f;
 // One long, slow stroke after another.
 Fish f(b,body,15,{tempo+.25f*sin1(tempo*.56f),1.f,.165f*(1+.2f*b.move.gallop),.34f,2.3f,false,a.mounted?0:.6f*turn},
  1-.08f*young+.04f*cow,1,1-.05f*young+.05f*cow);
 const V back=rgb(0x2f4a5b),flank=rgb(0x4d6d7f),white=rgb(0xeff1ea),spot=rgb(0xd9e4dc),slot=rgb(0x1d2c36),throat=rgb(0x3a2a30),pad=rgb(0x9a7f80);
 auto seam=[&](float x){
  return -.34f+.28f*sm(.60f,.95f,x)+.12f*sm(-.30f,-.70f,x)-.45f*sm(-.76f,-.95f,x)+(.035f*sin1(17*x+own)+.025f*sin1(31*x+2.3f*own))*sm(.9f,.6f,x);
 };
 auto coat=[&](float x,float y,float z,float top){return mix(flank,back,sm(-.25f,.75f,top))*(.93f+.14f*blot(x,y,z,.12f));};
 whaleSharkSkin(f,[&](const Spot &s){
  // Pale pads of the filter ring the throat.
  if(s.u>1)return s.u<2.5f?mix(throat,pad,.35f*meal):mix(throat,pad,s.u<3.5f?.5f*meal:0.f);
  if(s.top<seam(s.x))return white*(.95f+.06f*blot(s.x,s.y,s.z,.13f));
  // Far off the spots melt into a lighter flank.
  return mix(coat(s.x,s.y,s.z,s.top),spot,b.near?0:b.far?.13f:.05f);
 },seam,26,10);
 // Three ridges. The lowest one runs out into the keel of the tail.
 if(!b.far){
  static constexpr float ridge[3][4]={{1.02f,.90f,-.62f,.50f},{.60f,.42f,-.80f,.48f},{.22f,0,-.97f,.44f}};
  const int rows=b.close?8:b.near?7:6;
  for(int j=-1;j<=1;j+=2)for(int i=b.near?0:2;i<3;i++){
   const float *q=ridge[i];open(4);
   for(int r=0;r<=rows;r++){
    const float t=float(r)/rows,x=mix(q[2],q[3],t),g=mix(q[1],q[0],sm(0,.7f,t)),show=sm(0,.12f,t)*sm(1,.8f,t);
    const float high=(.011f+(i==2?.022f*sm(-.62f,-.90f,x):0))*show,wide=.012f/mx(.05f,f.width(x));
    for(int e=0;e<=4;e++){
     const int m=e%4;const float h=g+(m==0?-j:m==2?j:0)*wide;
     sleeve.p[r][e]=f.on(x,sin1(h),j,m==1?high:m==3?-.016f:-.002f);sleeve.at[r][e]={t,x,0,0,m==1?1.f:0.f,sin1(g)};
    }
    sleeve.n++;
   }
   stitch([&](const Spot &s){return mix(coat(s.x,.2f,.1f,s.top),spot,.26f*s.side);});
  }
 }
 if(!b.far)for(int j=-1;j<=1;j+=2)for(int i=0;i<5;i++)
  f.slit(.455f+.040f*i,.34f-.03f*i,-.60f,j,.0050f+.0012f*b.idle.breath+.005f*bite,mix(slot,back,.25f),.014f,.012f,.004f,5);
 if(!b.far){
  FishFrame head(f,.80f);
  const V o=f.rest(.815f,-.10f);
  if(b.near){
   eye(b,.815f,o.y-.014f,o.z,.0225f*(1+.35f*young),rgb(0x23303a),flank*.75f,1,.22f,.75f);
   for(int j=-1;j<=1;j+=2){
    const V s=f.rest(.755f,.03f,j);oval(pos(s.x,s.y,s.z),{.011f,.005f,.009f},slot,6); // The spiracle.
    // Nostrils on the upper lip.
    const V n=f.rest(.965f,.50f,j);oval(pos(n.x-.75f*whaleSharkCurl(f,.965f),n.y,n.z),{.012f,.010f,.006f},slot,6);
   }
  }else for(int j=-1;j<=1;j+=2)oval(pos(.815f,j*(o.y-.006f),o.z),{.018f,.012f,.018f},slot,5);
 }
 const float live=1-foldBody,slow=f.s.phase*.5f;
 const V trail=f.drag(-1.05f,.40f);
 const float e=a.mounted||bonds::ridden()?-.24f:0,g=.30f*e;
 // First the ones a crowd keeps.
 const FishFin wing={{.42f,.18f,-.130f},{.30f,.44f,-.19f},{-.04f,.66f,-.30f},{.05f,.40f,-.215f},{.12f,.17f,-.150f},.030f,{0,0,live*(.035f*sin1(slow)-.03f*b.rest)}};
 const FishFin sail={{.06f+e,0,.20f+g},{-.07f+e,0,.40f+g},{-.27f+e,0,.475f+g},{-.20f+e,0,.33f+g},{-.27f+e,0,.150f+g},.032f,f.drag(-.2f+e,.25f)};
 const FishFin upper={{-.84f,0,.030f},{-1.01f,0,.29f},{-1.33f,0,.56f+.03f*young},{-1.13f,0,.23f},{-1.09f,0,.005f},.030f,trail};
 const FishFin under={{-.84f,0,.020f},{-.98f,0,-.18f},{-1.21f,0,-.36f+.04f*young},{-1.13f,0,-.13f},{-1.09f,0,.060f},.028f,trail};
 auto dark=[&](const Spot &s){return mix(coat(s.x,s.y,s.z,.35f),back*.9f,.6f*sm(.5f,1.f,s.u));};
 for(int j=-1;j<=1;j+=2)f.fin(wing,j,[&](const Spot &s){return s.top>.01f?dark(s):mix(white,flank,.55f*sm(.75f,1.f,s.u));},7,8);
 f.fin(sail,1,dark,7,8);f.fin(upper,1,dark,8,8);f.fin(under,1,dark,7,8);
 if(crowdLOD<2){
  for(int j=-1;j<=1;j+=2){
   f.fin({{-.30f,.09f,-.125f},{-.38f,.14f,-.18f},{-.48f,.17f,-.215f},{-.45f,.10f,-.175f},{-.44f,.05f,-.110f},.014f},j,[&](const Spot &s){return s.top>0?flank:white;},5,6);
   if(male&&grown>.6f&&b.near)rod(f.place({-.40f,j*.036f,-.136f}),f.place({-.54f,j*.030f,-.116f}),b.k*.015f,b.k*.010f,mix(flank,white,.6f),5);
  }
  f.fin({{-.50f,0,.110f},{-.57f,0,.19f},{-.67f,0,.215f},{-.63f,0,.155f},{-.65f,0,.075f},.013f},1,dark,5,6);
  f.fin({{-.55f,0,-.090f},{-.62f,0,-.15f},{-.70f,0,-.175f},{-.67f,0,-.12f},{-.68f,0,-.055f},.011f},1,[&](const Spot &){return mix(flank,white,.35f);},4,6);
 }
 // Bars and rows of spots take turns along the flank. Each shark has its own.
 if(crowdLOD<2){
  const float lift=b.near?.0042f:b.far?.012f:.008f,big=b.near?1:b.far?1.6f:1.2f;const U id=encounter::identity(a.id);
  auto odd=[&](int i){return rand1(id+U(i)*7919u)-.5f;};
  static constexpr float line[4]={1.27f,.79f,.40f,.03f};
  if(b.near){
   Fans bars(4);
   for(int c=0;c<13;c++){
    const float x=-.70f+.092f*c;const WhaleSharkSlice cut(f,x,.03f);
    for(int j=-1;j<=1;j+=2)for(int i=0;i<4;i++)if(i<3||c<11)
     cut.mark(bars,.010f*odd(c*8+i*2+j),line[i]*(i?1:.97f),j,.17f*f.width(x)*(1+.5f*odd(c+40*i+j)),.0062f,lift,spot);
   }
  }
  Fans dots(b.near?5:4);
  for(int c=0;c<13;c+=crowdLOD?3:b.far?2:1){
   const float x=-.654f+.092f*c;const WhaleSharkSlice cut(f,x,.03f);
   for(int j=-1;j<=1;j+=2)for(int i=crowdLOD?1:0;i<4;i++)if(i<3||c<11){
    const int n=300+c*8+i*2+j;const float r=big*(.0055f+.034f*f.width(x))*(1+.35f*odd(n));
    cut.mark(dots,.022f*odd(n+200),line[i]+.10f*odd(n+400),j,r,r,lift,spot);
   }
  }
  // The head is peppered with small ones.
  if(!b.far&&!crowdLOD)for(int c=0;c<10;c+=b.near?1:2){
   const float x=.535f+.046f*c;const WhaleSharkSlice cut(f,x,.03f);
   for(int j=-1;j<=1;j+=2)for(int i=0;i<(b.close?6:4);i++){
    const float h=1.36f-(b.close?.215f:.32f)*(i+.5f*(c&1));const int n=900+c*16+i*2+j;
    // None over the gills or the eye.
    if((x<.66f&&h<.50f)||(x>.75f&&x<.86f&&h<.18f))continue;
    const float r=big*.0072f*(1+.5f*odd(n));
    cut.mark(dots,.020f*odd(n+200),h+.08f*odd(n+400),j,r,r,lift,spot);
   }
  }
  if(b.near){
   static constexpr float on[7][2]={{.28f,.66f},{.30f,.34f},{.46f,.55f},{.60f,.72f},{.62f,.36f},{.76f,.55f},{.16f,.50f}};
   for(int j=-1;j<=1;j+=2)for(int i=0;i<7;i++){
    const float v=on[i][0],t=on[i][1],r=.0095f*(1.1f-.5f*v);
    whaleSharkFinDot(f,dots,wing,j,v,t,-j,r,spot);
    whaleSharkFinDot(f,dots,sail,1,mx(.34f,v),t,j,r,spot);
    whaleSharkFinDot(f,dots,upper,1,mx(.26f,v),t,j,r*.8f,spot);
   }
  }
 }
 bonds::band(f.place({.13f,0,0}),f.place({.39f,0,0}),.268f*b.k,b.k,.54f);
}
}
