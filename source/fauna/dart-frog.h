#pragma once
// Poison dart frogs. Small, slim and glossy, with a hump over the hips, black
// eyes and small round tips on free toes. Three kinds: the blue one with black
// spots, the yellow-banded one, and the strawberry frog in its blue jeans.
#include "red-eyed-tree-frog.h"
namespace beasts {
// Spots laid on whatever skin is in the sleeve now: row r and column t.
struct DartFrogSpots {
 float k;U seed;V col;Fans fans{6};
 V on(float r,float t)const{
  const int S=sleeve.sides,i=int(mx(0,mn(sleeve.n-2,fl(r)))),c=int(fl(t));const float u=r-i,v=t-c;
  const int a=((c%S)+S)%S,b=(a+1)%S;
  return mix(mix(sleeve.p[i][a],sleeve.p[i][b],v),mix(sleeve.p[i+1][a],sleeve.p[i+1][b],v),u);
 }
 // One spot of half width size. A large one is sewn from two halves.
 void lay(float r,float t,float size,int id,int parts){
  const V A=on(r+.4f,t)-on(r-.4f,t),B=on(r,t+.4f)-on(r,t-.4f);
  const int S=sleeve.sides,i=int(mx(0,mn(sleeve.n-1,r+.5f)));
  const V in=(sleeve.p[i][0]+sleeve.p[i][S/3]+sleeve.p[i][S*2/3])*(1.f/3);
  V n=norm(cross(B,A));const bool turn=dot(n,on(r,t)-in)<0;if(turn)n=n*-1.f;
  const float du=mn(1.2f,.8f*k*size/mx(1e-5f,root(dot(A,A)))),dv=mn(.95f,.8f*k*size/mx(1e-5f,root(dot(B,B))));
  const float own=TAU*rand1(seed+id),slim=mix(.72f,1,rand1(seed+id+97));
  for(int g=0;g<parts;g++){
   auto *rim=fans.add({on(r,t)+n*(k*.007f),n,col});
   for(int e=0;e<7;e++){
    const float w=TAU*float(((turn?6-e:e)+6*g)%(6*parts))/(6*parts),far=1+.15f*sin1(2*w+own)+.09f*sin1(3*w+2*own);
    rim[e]={on(r+du*far*cos1(w),t+dv*slim*far*sin1(w))+n*(k*.0035f),n,col};
   }
  }
 }
};
// The coat of the trunk: paint gives its colour, edges are places along the
// body where it changes sharply, and spots are strewn over back and flanks.
struct DartFrogPelt {
 Dye paint;V spot;float k;U seed;
 int rows,cols;float small,large,wide; // Spots along and around, their size, and how far down they reach.
 const float *edges=nullptr;int cuts=0;
 operator Dye()const{return {this,[](const void *o,bool a,bool b,bool,bool){((const DartFrogPelt*)o)->sew(a,b);}};}
 // Spare a few rows, give the skin a pair of rows at every edge, and let them all wander a
 // little, so that a band has a crisp and uneven border.
 void cut()const{
  static V old[24][sidesMost];static Spot rest[24][sidesMost];
  const int N=sleeve.n,S=sleeve.sides;if(N>24||S<8||(!cuts&&S<14))return;
  float x[24];for(int r=0;r<N;r++){x[r]=sleeve.at[r][0].x;for(int i=0;i<=S;i++){old[r][i]=sleeve.p[r][i];rest[r][i]=sleeve.at[r][i];}}
  int n=0,a=0,e=0;
  while(a<N||e<2*cuts){
   const float next=e<2*cuts?edges[e/2]+(e&1?.003f:-.003f):9;float v;
   // Some rows of the old skin aren't needed: three in the middle, and those
   // close to an edge.
   if(a&&a<N-1){bool by=S>13&&(a==5||a==8||a==11);for(int i=0;i<cuts;i++)by|=ab(x[a]-edges[i])<.034f;if(by){a++;continue;}}
   if(a<N&&x[a]<=next)v=x[a++];else{v=next;e++;}
   const float free=sm(x[0],x[0]+.10f,v)*sm(x[N-1],x[N-1]-.10f,v);
   for(int i=0;i<=S;i++){
    const float t=TAU*(i%S)/S,own=TAU*rand1(seed+5);
    const float at=v+(cuts?free:0)*(.020f*sin1(2*t+own)+.014f*sin1(3*t+2*own));
    int r=0;while(r<N-2&&at>x[r+1])r++;
    const float u=sat((at-x[r])/(x[r+1]-x[r]));
    sleeve.p[n][i]=mix(old[r][i],old[r+1][i],u);
    Spot q=rest[r][i];q.x=v;q.u=sat((v-x[0])/(x[N-1]-x[0]));q.z=mix(q.z,rest[r+1][i].z,u);sleeve.at[n][i]=q;
   }
   sleeve.share[n++]=0;
  }
  sleeve.n=n;
 }
 void sew(bool a,bool b)const{
  cut();stitch(paint,a,b);
  const int S=sleeve.sides;if(S<8||(S<11&&large<.03f))return;
  DartFrogSpots dots{k,seed,spot};
  for(int i=0;i<rows;i++)for(int j=0;j<cols;j++){
   const int id=i*cols+j;const float u=(i+.5f+.7f*(rand1(seed+id+300)-.5f))/rows,v=(j+.5f+.6f*(rand1(seed+id+400)-.5f)+.25f*(i&1?1:-1))/cols*2-1;
   const float x=mix(-.39f,.40f,u),head=sm(.12f,.24f,x);
   const float size=mix(small,large,rand1(seed+id+500))*(1-.35f*head)*(1-.35f*sq(v));
   int r=0;while(r<sleeve.n-2&&x>sleeve.at[r+1][0].x)r++;
   const float x0=sleeve.at[r][0].x,x1=sleeve.at[r+1][0].x;
   // On the head they keep to the crown between the eyes.
   dots.lay(r+sat((x-x0)/mx(1e-4f,x1-x0)),S*(.25f+v*mix(wide,.075f,head)),size,id,S<14||size<.030f?1:2);
  }
 }
};
void draw74(const Call &a){
 const U id=encounter::identity(a.id);const float pick=rand1(id+741),tone=rand1(id+742);
 const int kind=pick<.6f?0:pick<.8f?1:2; // Blue, banded, strawberry.
 const bool male=a.self.male();const float kid=1-sm(.10f,.34f,a.self.age),heft=male?.94f:1.05f;
 // The throat flutters fast while it sits.
 const float flutter=foldBody>0?0:.011f*(1-resting)*(1-strideWeight)*(.5f+.5f*sin1(T*12.4f+TAU*tone));
 Station body[]={{-.430f,-.036f,.020f,.020f,.020f},{-.405f,-.030f,.060f,.052f,.050f},{-.330f,-.010f,.104f,.104f,.088f},{-.220f,.008f,.132f,.141f,.118f},{-.100f,.012f,.143f,.150f,.132f},
  {.040f,.004f,.139f,.130f,.126f},{.150f,-.002f,.122f,.100f,.100f},{.240f,-.004f,.126f,.090f,.086f},{.320f,-.006f,.118f,.076f,.070f},{.390f,-.012f,.090f,.056f,.052f},{.426f,-.018f,.062f,.038f,.036f},{.440f,-.020f,.034f,.022f,.022f},{.446f,-.021f,.010f,.007f,.007f}};
 for(Station &s:body){if(s.x<.1f)s.w*=heft;s.down+=flutter*sm(.14f,.24f,s.x)*sm(.40f,.32f,s.x);}
 const V ink=rgb(0x11131c);
 static constexpr U dye[3][5]={ // Back, flank and belly, legs, feet, lips.
  {0x3f92ee,0x1c56c8,0x1c3fb4,0x18308c,0x0f2466},{0xf7c81c,0x1d1b1c,0xe9b41c,0x2a2622,0x2a1d08},{0xe2331c,0xcf3a22,0x2b4a9c,0x25407f,0x5e120c}};
 V back=rgb(dye[kind][0]),side=rgb(dye[kind][1]),leg=rgb(dye[kind][2]);const V foot=rgb(dye[kind][3]),lip=rgb(dye[kind][4]);
 if(!kind)back=mix(back,rgb(0x2a74e6),tone);
 if(kind==2)back=mix(back,rgb(0xee5a1c),.6f*tone);
 const float pad=male?.0225f:.0185f;
 const RedEyedTreeFrogLook look={body,13,
  {{-.300f,.052f,-.018f},.335f,.330f,.170f,{-.085f,.265f,0},{-.12f,.245f,0},{-.13f,.205f,0},{.056f,.070f,.044f,.041f,.026f,.022f,.019f},
   5,.165f,pad,{-.60f,-.28f,.02f,.30f,.64f},{.42f,.62f,.82f,1,.70f},0},
  {{.120f,.092f,-.045f},.190f,.200f,.050f,{.255f,.185f,0},{.225f,.180f,0},{.165f,.130f,0},{.040f,.035f,.027f,.028f,.019f,.017f,.016f},
   4,.125f,pad*1.05f,{-.72f,-.20f,.28f,.85f},{.70f,.78f,1,.74f},0},
  .345f,.29f,{.292f,.088f,.040f},.055f*(1+.16f*kid)*(a.d>12?.80f:1),.50f,.50f,{},back,foot,ink,lip,rgb(0xd98a90),nullptr,0,.030f};
 auto coat=[&](const Spot &s){
  V c=back;
  if(kind==1){
   // Black behind the head, over the hips and through the eyes, black below.
   const bool dark=s.x<-.335f||(s.x>-.215f&&s.x<-.075f)||(s.x>.045f&&s.x<.165f)||(s.x>.268f&&s.x<.338f);
   c=mix(dark?ink:back,side,edge(-.25f,-.55f,s.top));
  }else c=mix(back,side,edge(kind?-.2f:.45f,kind?-.8f:-.55f,s.top));
  return mix(c,rgb(0xffffff),.10f*edge(.55f,1,s.top));
 };
 static constexpr float edges[]={-.335f,-.215f,-.075f,.045f,.165f,.268f,.338f};
 static constexpr float table[3][5]={{5,4,.023f,.050f,.26f},{4,3,.012f,.024f,.16f},{7,4,.006f,.013f,.24f}};
 const float *q=table[kind];
 const DartFrogPelt pelt{coat,ink,a.k,id,int(q[0]),int(q[1]),q[2],q[3],q[4],edges,kind==1?7:0};
 bool done=false;
 redEyedTreeFrog(a,look,pelt,[&](const Spot &s,int i,int j){
  if(s.u>.1f)done=false;
  // The first corner of a thigh: the skin is ready, so its spots go on now.
  else if(!done&&sleeve.sides>=7){
   done=true;DartFrogSpots dots{a.k,id+U(60*i+20*j+200),ink};const float size=kind==2?.007f:.018f;
   for(int n=0;n<5;n++)dots.lay((sleeve.n-1)*(.20f+.15f*n),sleeve.sides*(.25f+(n%3-1)*.17f+.10f*(rand1(dots.seed+n+40)-.5f)),size*mix(.7f,1.35f,rand1(dots.seed+n+60)),n,1);
  }
  V c=leg;
  if(kind==2)c=mix(back,leg,i>0?edge(.30f,.48f,s.u):edge(.02f,.16f,s.u));
  c=mix(c,foot,edge(.72f,.98f,s.u));
  return c*(1+.10f*s.top);
 },rgb(0x20232d));
}
}
