#pragma once
// American bullfrog. Big, squat and heavy, olive with brown blotches, barred
// hind legs, a very wide mouth and golden eyes. The eardrum behind the eye is
// larger than the eye in a male, whose yellow throat swells when he calls.
#include "dart-frog.h"
namespace beasts {
// The trunk's skin, with what lies on the side of the head: the eardrum, the
// fold around it and the end of the mouth.
struct BullfrogCoat {
 DartFrogPelt pelt;float ear;V skin,drum,lip; // ear is the drum's half width.
 operator Dye()const{return {this,[](const void *o,bool a,bool b,bool,bool){((const BullfrogCoat*)o)->sew(a,b);}};}
 void sew(bool a,bool b)const{
  pelt.sew(a,b);
  const int S=sleeve.sides;if(S<8)return;
  const float k=pelt.k;const DartFrogSpots on{k,0,{}};
  constexpr float X=.226f,turn=.10f;
  // How the fold runs from the eye over and behind the drum to the shoulder,
  // and the mouth from below the eye to below the drum: along, around, half width.
  static constexpr float path[2][6][3]={{{.270f,.62f,.008f},{.225f,.60f,.015f},{.180f,.48f,.018f},{.152f,.22f,.019f},{.140f,-.10f,.016f},{.130f,-.38f,.004f}},
   {{.285f,-.160f,.002f},{.268f,-.20f,.004f},{.248f,-.30f,.005f},{.220f,-.39f,.005f},{.190f,-.45f,.004f},{.168f,-.52f,.002f}}};
  V line[2][2][6],mid[2],along[2],up[2];
  for(int s=0;s<2;s++){
   auto at=[&](float x,float t){
    int r=0;while(r<sleeve.n-2&&x>sleeve.at[r+1][0].x)r++;
    const float x0=sleeve.at[r][0].x,x1=sleeve.at[r+1][0].x;
    return on.on(r+sat((x-x0)/mx(1e-4f,x1-x0)),S*(s?.5f-t/TAU:t/TAU));
   };
   for(int l=0;l<2;l++)for(int i=0;i<6;i++)line[s][l][i]=at(path[l][i][0],path[l][i][1]);
   mid[s]=at(X,turn);along[s]=norm(at(X+.05f,turn)-at(X-.05f,turn));
   const V rise=at(X,turn+.3f)-at(X,turn-.3f);up[s]=norm(rise-along[s]*dot(rise,along[s]));
  }
  const bool fine=S>10;
  for(int s=0;s<2;s++){
   const V out=norm(cross(along[s],up[s])*(s?1.f:-1.f));
   static constexpr float R[]={1.12f,1,.86f,.34f},H[]={-.012f,.009f,.004f,.010f};
   open(fine?10:5);
   for(int i=fine?0:2;i<4;i++)ring(mid[s]+out*(k*H[i]),along[s]*(s?k:-k),up[s]*k,ear*R[i],ear*R[i],ear*R[i],{float(i)});
   stitch([&](const Spot &q){return q.u>2.5f?drum*1.25f:q.u>1.5f?drum:drum*.62f;},false,true);
   if(!fine)continue;
   // A collar lies where the fold would be.
   V band;for(int l=bonds::collared(band);l<2;l++){
    float r[6];for(int i=0;i<6;i++)r[i]=path[l][i][2];
    hose(line[s][l],r,6,[&](const Spot &q){return l?lip:skin*(1+.12f*q.top);},l?3:4);
   }
  }
 }
};
// A dark bar over the upper half of a leg, at row r. Its corners sit on the
// columns of the skin, so it lies flat on every face.
void bullfrogBar(DartFrogSpots &d,float r,float wide){
 const float c=float(int(sleeve.sides*.25f+.5f));const V in=(d.on(r,0)+d.on(r,sleeve.sides*.5f))*.5f;
 for(int g=-1;g<=1;g+=2){
  const float U[]={0,wide,.8f*wide,0,-.8f*wide,-wide,0},W[]={0,0,1,1.9f,1,0,0};
  auto at=[&](float u,float w){const V p=d.on(r+u,c+g*w),n=norm(p-in);return bodyChip::Knot{p+n*(d.k*.004f),n,d.col};};
  const auto m=at(0,1),e=at(wide,1),f=at(0,1.9f);const bool turn=dot(cross(e.p-m.p,f.p-m.p),m.n)<0;
  auto *rim=d.fans.add(m);for(int i=0;i<7;i++)rim[i]=at(U[turn?i:6-i],W[turn?i:6-i]);
 }
}
// A foot with tapering toes and no pads, joined by webs behind. The way it
// points follows from the bone above it, as redEyedTreeFrog() holds them.
void bullfrogFoot(const RedEyedTreeFrogLimb &l,V heel,V A,bool fore,int j,float k,int fine,V skin){
 static constexpr float T[2][5]={{-.62f,-.30f,0,.30f,.62f},{-.95f,-.35f,.22f,.80f}},L[2][5]={{.52f,.70f,.88f,1,.80f},{.80f,.86f,1,.82f}};
 const V X=norm(axisX),Y=norm(axisY),Z=norm(axisZ),v=norm(heel-A);
 const float h=dot(v,X),y=dot(v,Y),turn=angleOf(dot(v,Z),root(h*h+y*y)*(h<0?-1.f:1.f))-(fore?2.285f:2.906f),yaw=.30f*(1+turn/(.95f*PI));
 const V one=X*cos1(yaw)+Y*(j*sin1(yaw)),F=one*cos1(turn)+Z*sin1(turn),N=Z*cos1(turn)-one*sin1(turn);
 const int n=fore?4:5;V tip[5];
 for(int i=0;i<n;i++){
  const V d=(F*cos1(T[fore][i])+Y*(j*sin1(T[fore][i])))*(k*l.toe*L[fore][i]);tip[i]=A+d*.86f-N*(k*.006f);
  if(fine<6){if(i)rod(A,A+d-N*(k*.010f),k*.015f,k*.009f,skin,3);continue;}
  const V p[]={A+d*.04f,A+d*.55f+N*(k*.004f),A+d-N*(k*.009f)};const float w[]={.019f,.0135f,.0065f};
  hose(p,w,3,[&](const Spot &s){return skin*(s.top<-.3f?.84f:1.f);},4,.55f,N);
 }
 if(fore||fine<6)return;
 // The web is seen from both sides, because a stretched foot shows its sole.
 Fans f(2);
 for(int g=-1;g<=1;g+=2)for(int i=0;i<n-1;i++){
  const V m=N*float(g),lie=m*(k*.002f);const bool turned=(j>0)!=(g<0);
  auto *rim=f.add({A+lie,m,skin*.80f});
  for(int e=0;e<3;e++){const int w=turned?2-e:e;rim[e]={(w==1?mix(mix(tip[i],tip[i+1],.5f),A,.12f):tip[w?i+1:i])+lie,m,skin*.72f};}
 }
}
void draw76(const Call &a){
 const U id=encounter::identity(a.id);const float tone=rand1(id+761);
 const bool male=a.self.male();const float kid=1-sm(.10f,.34f,a.self.age),heft=male?.96f:1.05f;
 Station body[]={{-.480f,-.040f,.022f,.022f,.022f},{-.452f,-.030f,.105f,.080f,.070f},{-.370f,-.010f,.182f,.146f,.122f},{-.250f,.002f,.236f,.198f,.176f},{-.100f,.006f,.262f,.214f,.212f},
  {.050f,.002f,.256f,.198f,.212f},{.170f,0,.238f,.166f,.186f},{.270f,-.002f,.230f,.138f,.150f},{.360f,-.010f,.200f,.108f,.116f},{.435f,-.020f,.152f,.078f,.084f},{.480f,-.028f,.094f,.050f,.054f},{.498f,-.032f,.040f,.022f,.024f},{.502f,-.033f,.010f,.007f,.007f}};
 for(Station &s:body)if(s.x<.1f)s.w*=heft;
 const V olive=mix(rgb(0x667a2e),rgb(0x756534),.85f*tone),green=mix(rgb(0x739a36),olive,.25f),brown=mix(rgb(0x3f4a1e),rgb(0x43361c),tone);
 const V cream=rgb(0xe4dab6),grey=rgb(0x9c9a80),throat=male&&kid<.5f?rgb(0xf0cf3e):cream;
 const RedEyedTreeFrogLook look={body,13,
  {{-.310f,.125f,-.030f},.345f,.350f,.190f,{-.02f,.390f,0},{-.06f,.370f,0},{-.05f,.340f,0},{.090f,.116f,.074f,.076f,.036f,.031f,.028f},
   0,.250f,.030f,{},{},0},
  {{.140f,.175f,-.070f},.180f,.195f,.050f,{.275f,.275f,0},{.250f,.265f,0},{.22f,.235f,0},{.066f,.060f,.044f,.048f,.030f,.026f,.024f},
   0,.135f,.030f,{},{},0},
  .268f,.28f,{.318f,.128f,.098f},.070f*(1+.16f*kid)*(a.d>12?.85f:1),.42f,.24f,{},mix(olive,green,.5f),mix(olive,rgb(0xa89a5c),.35f),brown,rgb(0x3a4218),rgb(0xe39a98),nullptr,0,.110f};
 auto paint=[&](const Spot &s){
  const float head=sm(.12f,.30f,s.x);
  // The jaw is the greenest part. Below it the throat, then a mottled belly.
  V c=mix(olive,green,head);c=c*(1+.10f*edge(.4f,1,s.top)-.12f*edge(.2f,-.4f,s.top)*(1-head));
  const float spot=edge(.1f,.7f,sin1(s.x*47+3*s.side)*sin1(s.side*7+s.x*21+TAU*tone));
  const V low=mix(mix(cream,grey,spot),mix(throat,grey,male?0:.45f*spot),sm(.06f,.20f,s.x));
  return mix(c,low,edge(mix(-.42f,-.26f,head),mix(-.78f,-.46f,head),s.top));
 };
 const BullfrogCoat worn{{paint,mix(olive,brown,.85f),a.k,id,5,4,.024f,.055f,.27f},male?mix(.062f,.042f,kid):.044f,mix(olive,green,.55f),mix(rgb(0x8a6f38),olive,.35f),rgb(0x35401a)};
 bool done=false;V bone[4][2];int thigh=0,shins=0;
 redEyedTreeFrog(a,look,worn,[&](const Spot &s,int i,int j){
  const int leg=(i>0)*2+(j>0);
  if(s.u<.1f)thigh=sleeve.sides;
  // The last bone, from which its foot is drawn at the end.
  else if(sleeve.n==3&&!(shins>>leg&1)){
   shins|=1<<leg;
   for(int e=0;e<2;e++){V c={};for(int n=0;n<sleeve.sides;n++)c=c+sleeve.p[e*2][n];bone[leg][e]=c*(1.f/sleeve.sides);}
  }
  if(s.u>.1f)done=false;
  // The first corner of a thigh: the skin is ready, so its bars go on now.
  else if(!done&&sleeve.sides>=7){
   done=true;DartFrogSpots bars{a.k,id,mix(olive,brown,.8f)};const int n=i>0?3:6;
   for(int e=0;e<n;e++)bullfrogBar(bars,(sleeve.n-1)*(i>0?.36f+.23f*e:.17f+.145f*e),i>0?.30f:.33f);
  }
  const V c=mix(cream,olive,edge(-.75f,-.25f,s.top));
  return c*(1+.08f*s.top);
 },mix(rgb(0xd8b43c),rgb(0xc99a34),tone));
 for(int n=0;n<4;n++)if(shins>>n&1)bullfrogFoot(n>1?look.fore:look.hind,bone[n][0],bone[n][1],n>1,n&1?1:-1,a.k,thigh,look.digit);
}
}
