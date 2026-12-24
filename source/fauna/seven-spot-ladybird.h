#pragma once
#include "honeybee.h"
// Seven-spot ladybird. A glossy red dome with a seam and seven black spots,
// white corners on the black neck plate, and short black legs. The first of
// the beetles: others fill in a SevenSpotLadybirdKind, call
// sevenSpotLadybird(), and add horns, stripes and marks inside
// RedKingCrabOn on(pose.head), (pose.body) or (pose.lid[0 or 1]).
namespace beasts {
struct SevenSpotLadybirdKind {
 // Stations from tail to head on the resting body. lid is the pair of closed
 // wing cases: z is the height of their rim, down how far it curls under.
 const Station *belly;int bellies;
 const Station *lid;int lids;
 const Station *plate;int plates; // The shield behind the head.
 const Station *head;int heads;
 V neck,hinge;                    // Where the head turns, and the left case.
 const RedKingCrabLeg *leg;       // Three pairs, front pair first.
 const HoneybeeWing *wing;U glass,veins;
 V eyeAt,eyeSize;U eye;
 V feeler[3];float feelerWide,club; // Foot, elbow and tip, half widths.
 V mouth;U food;                  // What it holds when it eats.
 float strap;                     // Place of a tame one's collar on the plate.
 float crouch=.09f;               // How far it sinks at rest.
 float swing=1.10f,lift=.92f;     // Open cases: outward and up, in radians.
 float gloss=.55f,seam=.35f;      // Shine, and how dark the seam is.
 int cols=8;                      // Faces across a case close by.
 bool shows=true;                 // Now and then it opens its wings standing.
 RedKingCrabGait gait={0,.05f,.075f,.30f};
};
struct SevenSpotLadybirdPose {RedKingCrabFrame body,head,lid[2];float open;};
// The colour with a soft window of light high on each side.
V sevenSpotLadybirdShine(V col,V n,float gloss){
 const float k=1/root(dot(axisZ,axisZ)),x=dot(n,axisX)*k,y=ab(dot(n,axisY))*k,z=dot(n,axisZ)*k;
 const float l=sat(.30f*x+.50f*y+.81f*z);
 return col*(.90f+.16f*z)+V{255,255,255}*(gloss*(.10f*sq(sq(l))+.50f*sm(.955f,.992f,l)));
}
// A round or long mark that follows a shell: its place, half sizes in rig
// units along and around, and its slant. from and to cut it off, as at a seam.
void sevenSpotLadybirdMark(const RedKingCrabShell &s,float x,float turn,float rx,float ry,V col,float gloss,int sides=14,float slant=0,float from=-9,float to=9,float off=.007f){
 const float e=.02f,k=1/root(dot(axisZ,axisZ));
 auto size=[&](V d){return mx(.01f,root(dot(d,d))*k/(2*e));};
 const float gx=size(s.on(x+e,turn)-s.on(x-e,turn)),gt=size(s.on(x,turn+e)-s.on(x,turn-e));
 for(int j=0;j<2;j++)for(int i=0;i<=sides;i++){
  const float a=-TAU*(i%sides)/sides,u=j*ry*cos1(a),v=j*rx*sin1(a);
  const float t=mx(from,mn(to,turn+(u*cos1(slant)+v*sin1(slant))/gt)),g=x+(v*cos1(slant)-u*sin1(slant))/gx;
  const V n=s.normal(g,t);morphoNet[j*(sides+1)+i]={s.on(g,t,j?off*.6f:off),n,sevenSpotLadybirdShine(col,n,gloss)};
 }
 morphoLay(sides,1,true,true);
}
// One wing case, j 1 the left. Its paint gets u 0 outside and 4 inside, side
// 0 on the seam to 1 at the rim, and the place on the closed body.
ONE_COPY void sevenSpotLadybirdLid(const Beast &b,const SevenSpotLadybirdKind &q,const RedKingCrabShell &s,int j,Dye coat){
 const float x0=s.x[0],len=s.x[s.n-1]-x0;
 for(int in=0;in<(b.far?1:2);in++){
  const int cols=in?b.near?4:2:b.close?q.cols:b.near?6:b.far?crowdLOD>1?2:3:4,rows=in?b.near?6:3:b.close?11:b.near?9:b.far?crowdLOD>1?3:4:6;
  const bool flip=(j>0)!=(in>0);
  for(int r=0;r<=rows;r++)for(int c=0;c<=cols;c++){
   // The first column is the seam, a narrow groove.
   const bool cut=b.near&&!in,dip=cut&&!c&&r;const float v=cut?c?.03f+.97f*(c-1)/(cols-1):0:float(c)/cols;
   const float t=PI*.5f-v*(PI*.5f+.55f),x=x0+len*(1-cos1(PI*.5f*r/rows)),turn=j>0?t:PI-t;
   const V p=s.on(x,turn,in?-.014f:dip?-.012f:!b.near&&r==rows?.05f:0);V n=s.normal(mx(x0+.006f,x),turn);
   const float h=curve(s.z,s.x,s.n,x);
   V col=coat({in?4.f:0.f,x,curve(s.w,s.x,s.n,x)*cos1(turn),h+curve(s.up,s.x,s.n,x)*sin1(t),v,sin1(t)});
   if(in)n=n*-1.f;else{if(dip)col=col*q.seam;col=sevenSpotLadybirdShine(col,n,q.gloss);}
   morphoNet[r*(cols+1)+(flip?cols-c:c)]={p,n,col};
  }
  morphoLay(cols,rows,false,false);
 }
}
// Any beetle. coat paints by s.u: 0 the cases, 1 the neck plate, 2 the head,
// 3 the belly and 4 the inside of a case.
ONE_COPY SevenSpotLadybirdPose sevenSpotLadybird(const Call &a,Beast &b,const SevenSpotLadybirdKind &q,Dye coat,LegDye limb){
 const float own=TAU*b.idle.seed,k=b.k;const bool dead=foldBody>0,rider=a.mounted||bonds::ridden();
 const float go=dead?0:b.move.go,eat=dead?0:sat(b.eat),calm=dead?0:(1-go)*(1-eat);
 if(a.d<18)contact(a.x,a.y,.45f*k,.36f*k,a.d,a.z,rgb(0x3c4833),true);
 // It opens for a while standing, or when it runs for its life.
 const float hurry=dead||rider||b.far?0:sm(4,6,b.move.speed/root(.2f*k));
 const float show=q.shows&&!rider&&!b.far?calm*(1-b.rest)*sm(.50f,.93f,sin1(T*.28f+own)):0;
 SevenSpotLadybirdPose P;P.open=mx(hurry,show);
 const float cases=sat(1.6f*P.open),air=sat(1.6f*P.open-.6f);
 P.body=redKingCrabStand(b,dead?0:q.crouch*b.rest-.03f*P.open,.09f*eat-.10f*P.open);
 const float bite=eat*sin1(T*9);
 P.head=honeybeeTurn(P.body,q.neck,.32f*eat+.05f*bite+.12f*b.rest+(dead?.3f:0),(1-eat)*(.09f*sin1(T*.8f+own)*(1-b.rest)+.3f*headTurn));
 const V ink=limb({0,0,0,0,0,1},0,1);
 auto part=[&](int i){return [&coat,&q,i](Spot s){s.u=i;const float t=1/root(sq(s.side)+sq(s.top)+1e-6f);return sevenSpotLadybirdShine(coat(s),axisY*(s.side*t)+axisZ*(s.top*t),q.gloss*(i<3?.6f:0));};};
 {
  RedKingCrabOn on(P.body);
  shell(b,q.belly,q.bellies,part(3),7,10);
  const RedKingCrabShell plate(q.plate,q.plates);plate.strap(b,q.strap);
  plate.draw(b,part(1),b.near?9:7,b.near?16:14);
 }
 // The cases swing out and up on their hinges.
 const RedKingCrabShell lid(q.lid,q.lids);const V hinge=q.hinge;
 for(int e=0;e<2;e++){
  const int j=e?-1:1;const RedKingCrabFrame &f=P.body;RedKingCrabFrame &g=P.lid[e];
  // Closed, they breathe a little.
  const float out=q.swing*cases,up=q.lift*cases+(dead?0:.006f*b.idle.breath*(1-cases));
  const V side=f.Y*float(j),x=f.X*cos1(out)-side*sin1(out);
  g.X=x*cos1(up)-f.Z*sin1(up);g.Z=f.Z*cos1(up)+x*sin1(up);g.Y=(side*cos1(out)+f.X*sin1(out))*float(j);
  g.o=f.at(hinge,j)-g.X*hinge.x-g.Y*(j*hinge.y)-g.Z*hinge.z;
  RedKingCrabOn on(g);sevenSpotLadybirdLid(b,q,lid,j,coat);
 }
 if(!b.far){
  // Folded short under the cases, long when they beat.
  HoneybeeWing wing=q.wing[0];wing.span*=mix(.46f,1,air);
  HoneybeeRow row[14];for(int i=0;i<wing.rows;i++){row[i]=wing.row[i];row[i].lead*=mix(.6f,1,air);row[i].trail*=mix(.6f,1,air);}
  wing.row=row;
  HoneybeeKind w{};w.abdomen=q.lid;w.nAbdomen=q.lids;w.wing=&wing;w.wings=1;w.glass=q.glass;w.veins=q.veins;w.lift=.16f;w.flies=false;
  const bool fast=hurry>show;
  honeybeeWings(b,w,P.body,air,fast?T*46+own:T*7+own,fast?.8f:.22f,[&](const Spot&){return ink;});
 }
 {
  RedKingCrabOn on(P.head);
  shell(b,q.head,q.heads,part(2),7,b.near?14:12);
  for(int j=-1;j<=1;j+=2){
   if(b.far)continue;
   honeybeeEye(b,pos(q.eyeAt.x,j*q.eyeAt.y,q.eyeAt.z),q.eyeSize,axisY*float(j)+axisX*.75f+axisZ*.25f,rgb(q.eye));
   // Short feelers with a club, tapping as it walks, laid back at rest.
   const float tap=(.035f*sin1(T*mix(2.6f,7,go)+own+1.9f*j)+.05f*b.idle.twitch(j))*(1-.8f*b.rest)*(dead?0:1);
   const V F=q.feeler[0],E=q.feeler[1]+V{0,.3f*tap,.4f*tap},G=q.feeler[2]+V{-.05f*b.rest,.04f*b.rest+.3f*tap,tap-.05f*b.rest-.04f*eat};
   const float r=q.feelerWide,c=q.club;
   const V p[]={pos(F.x,j*F.y,F.z),pos(E.x,j*E.y,E.z),pos(mix(E.x,G.x,.62f),j*mix(E.y,G.y,.62f),mix(E.z,G.z,.62f)),pos(mix(E.x,G.x,.84f),j*mix(E.y,G.y,.84f),mix(E.z,G.z,.84f)),pos(G.x,j*G.y,G.z)};
   const float R[]={r*1.2f,r,r*.9f,c,c*.55f};
   hose(p,R,5,[&](const Spot &){return ink*1.25f;},b.near?5:3);
   if(!b.near)continue;
   // Little mouth feelers that work while it eats.
   const V m=q.mouth;const float w=.010f*bite*j+.004f*sin1(T*3+j);
   const V o[]={pos(m.x-.03f,j*.045f,m.z+.02f),pos(m.x+.025f,j*(.058f+w),m.z-.012f),pos(m.x+.035f+w,j*(.034f+w),m.z-.05f)};
   const float O[]={r,r*.9f,r*1.5f};hose(o,O,3,[&](const Spot &){return ink*1.4f;},4);
  }
  if(b.near){const float s=encounter::drinking?0:.036f*eat;oval(pos(q.mouth.x+.045f,0,q.mouth.z-.045f+.006f*bite),{s*1.2f,s,s},rgb(q.food),6);}
 }
 if(b.far){
  // Flat legs with one knee, or none in a herd.
  int m=0;const int bones=crowdLOD>1?1:2;const V up=norm(axisZ);
  for(int i=0;i<3;i++)for(int j=-1;j<=1;j+=2){
   const V s=mix(q.leg[i].stand,q.leg[i].sleep,b.rest),h=P.body.at(q.leg[i].root,j),t=dead?P.body.at({s.x*.7f,s.y*.7f,.02f},j):pos(s.x,j*s.y,s.z),w=(axisX+axisY*(.8f*j))*.024f;
   const V J[]={h,bones>1?mix(h,t,.62f)+axisZ*.05f:t,t};
   for(int g=0;g<bones;g++)for(int e=-1;e<=1;e+=2)for(int v=0;v<4;v++)morphoNet[m++]={J[g+v/2]+w*float(v&1?e:-e),up,ink};
  }
  morphoLay(1,m/2-1,true,false);
 }else{Beast l=b;l.close=false;l.far=!b.near;redKingCrabLegs(l,P.body,q.leg,3,limb,q.gait);}
 return P;
}
// The hind wings of a beetle: broad, with a few strong veins.
constexpr HoneybeeRow sevenSpotLadybirdRow[]={{0,.020f,-.040f},{.14f,.035f,-.120f},{.35f,.045f,-.215f},{.58f,.045f,-.245f},{.78f,.030f,-.215f},{.92f,-.010f,-.160f},{1,-.060f,-.110f}};
constexpr HoneybeeVein sevenSpotLadybirdVein[]={{0,.1f,.45f,.03f,.013f},{.45f,.03f,.75f,.06f,.010f},{.05f,.5f,.62f,.40f,.007f},{.05f,.8f,.50f,.80f,.006f},{.52f,.05f,.62f,.40f,.006f},{.62f,.40f,.86f,.55f,.005f}};
constexpr HoneybeeWing sevenSpotLadybirdWing[]={{{.080f,.130f,.455f},1.0f,sevenSpotLadybirdRow,7,sevenSpotLadybirdVein,6,{-.97f,.02f,-.16f},{.10f,.97f,-.18f},0}};
void draw87(const Call &a){
 Beast b=loose(a,.2f);const float kid=1-a.self.grown;
 static constexpr Station belly[]={{-.47f,.235f,.02f,.02f,.02f},{-.43f,.230f,.150f,.09f,.06f},{-.28f,.220f,.285f,.18f,.105f},{-.08f,.215f,.335f,.21f,.125f},{.10f,.215f,.290f,.20f,.115f},{.22f,.230f,.170f,.13f,.080f}};
 static constexpr Station lid[]={{-.520f,.220f,.000f,.000f,.000f},{-.505f,.219f,.105f,.092f,.020f},{-.450f,.216f,.215f,.195f,.040f},{-.340f,.212f,.325f,.312f,.055f},{-.190f,.210f,.392f,.386f,.060f},{-.050f,.210f,.402f,.398f,.060f},{.080f,.212f,.362f,.362f,.055f},{.160f,.216f,.292f,.296f,.045f},{.205f,.220f,.150f,.160f,.040f}};
 static constexpr Station plate[]={{.120f,.245f,.235f,.215f,.050f},{.160f,.245f,.275f,.246f,.075f},{.220f,.245f,.288f,.226f,.090f},{.290f,.245f,.262f,.175f,.090f},{.340f,.248f,.225f,.130f,.080f},{.362f,.252f,.150f,.080f,.050f}};
 static constexpr Station head[]={{.300f,.265f,.080f,.060f,.060f},{.330f,.262f,.150f,.092f,.090f},{.385f,.255f,.160f,.096f,.100f},{.435f,.243f,.132f,.080f,.090f},{.470f,.230f,.085f,.050f,.062f},{.485f,.224f,.035f,.022f,.030f}};
 static constexpr RedKingCrabLeg legs[]={
  {{.190f,.150f,.175f},{.330f,.400f,.004f},{.225f,.175f,.004f},.200f,.185f,.085f,.25f,.006f,.35f,{.030f,.028f,.026f,.024f,.023f,.019f,.015f,.008f},.006f,{.25f,.4f,1}},
  {{.030f,.190f,.165f},{.030f,.500f,.004f},{.020f,.215f,.004f},.215f,.195f,.090f,.25f,.006f,.35f,{.031f,.028f,.026f,.024f,.023f,.019f,.015f,.008f},.006f,{0,.4f,1}},
  {{-.120f,.180f,.165f},{-.290f,.455f,.004f},{-.180f,.185f,.004f},.225f,.205f,.095f,.25f,.006f,.35f,{.032f,.029f,.026f,.024f,.023f,.019f,.015f,.008f},.006f,{-.2f,.4f,1}}};
 SevenSpotLadybirdKind q{belly,6,lid,9,plate,6,head,6,{.300f,0,.250f},{.150f,.150f,.400f},legs,sevenSpotLadybirdWing,0xb9b3a4,0x5a4632,
  {.408f,.128f,.280f},{.062f,.052f,.066f},0x241b22,{{.440f,.050f,.300f},{.505f,.100f,.350f},{.590f,.150f,.360f}},.0105f,.021f,{.470f,0,.190f},0x9fc26a,.200f};
 // Fresh out of the pupa it is yellow and its spots are still faint.
 const V red=mix(rgb(0xd81e12),rgb(0xeda03a),.8f*kid),ink=rgb(0x17141b),milk=rgb(0xf6f0e2),spot=mix(ink,red*.6f,.45f*kid);
 const SevenSpotLadybirdPose P=sevenSpotLadybird(a,b,q,[&](const Spot &s){
  if(s.u>3.5f)return red*.42f;
  // Deeper towards the rim.
  if(s.u<.5f)return mix(red,red*.62f,sm(.45f,1.f,s.side));
  return ink;
 },[&](const Spot &s,int,int){return mix(ink,rgb(0x3a2a26),.4f*s.top+.6f*sm(3,3.6f,s.u));});
 if(crowdLOD>1)return;
 const int n=b.close?14:b.near?12:b.far?5:7;const RedKingCrabShell dome(lid,9),shield(plate,6),face(head,6);
 for(int e=0;e<2;e++){
  RedKingCrabOn on(P.lid[e]);
  auto mark=[&](float x,float t,float r,float from,float to){sevenSpotLadybirdMark(dome,x,e?PI-t:t,r,r*.94f,spot,q.gloss,n,0,from,to,b.far?.02f:b.near?.007f:.013f);};
  // The seventh spot is shared: each case has its half, pale beside it.
  const float s=PI*.5f,from=e?s:-9,to=e?9:s;
  if(b.near)sevenSpotLadybirdMark(dome,.115f,e?s+.24f:s-.24f,.030f,.044f,milk,q.gloss,n,0,from,to,.005f);
  mark(.060f,s,.078f,from,to);
  mark(-.020f,.52f,.066f,-9,9);mark(-.170f,1.02f,.080f,-9,9);mark(-.345f,.70f,.066f,-9,9);
 }
 for(int j=-1;j<=1;j+=2){
  auto at=[&](float t){return j>0?t:PI-t;};
  {RedKingCrabOn on(P.body);sevenSpotLadybirdMark(shield,.282f,at(.30f),.060f,.078f,milk,q.gloss*.5f,b.far?4:n,0,-9,9,b.near?.010f:.018f);}
  if(b.near){RedKingCrabOn on(P.head);sevenSpotLadybirdMark(face,.400f,at(1.05f),.020f,.024f,milk,0,10,0,-9,9,.007f);}
 }
}
}
