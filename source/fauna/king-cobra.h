#pragma once
#include "corn-snake.h"
// King cobra: a corn snake's spine whose front third stands up, with a hood.
namespace beasts {
// Lifts the front of the spine. rise is the steepest angle, span how much of
// the body leaves the ground, hood how far the ribs are spread.
ONE_COPY void kingCobraRise(Beast &b,float rise,float span,float hood){
 CornSnakeSpine &o=cornSnakeSpine;const float step=o.length/(cornSnakeNodes-1);const int M=int(1.25f/step);
 const V X=norm(axisX),Y=norm(axisY),Z=norm(axisZ);V flat[cornSnakeNodes],last=o.p[M];
 const float own=TAU*b.idle.seed,calm=(1-b.move.go)*(1-b.eat)*(foldBody>0?0:1);
 for(int i=M;i>=0;i--){
  const float s=i*step;const V d=i<M?o.p[i]-last:o.p[i]-o.p[i+1];last=o.p[i];
  const float up=dot(d,Z),along=root(mx(1e-10f,dot(d,d)-up*up)),up1=sm(span,span*.55f,s);
  // The raised part sways slowly, and swings less from side to side than the rest.
  const float yaw=b.headYaw*mix(.6f,1,b.rest)*sm(span,0,s)+.17f*calm*up1*sin1(T*.95f-1.6f*s+own),steady=.85f*up1*(1-b.rest)*(foldBody>0?0:1);
  const V h=flat[i]=norm(mix((d-Z*up)*(1/along),X*cos1(yaw)+Y*sin1(yaw),steady)+Y*(.17f*calm*up1*b.rest*sin1(T*.7f+own)));
  const float e=angleOf(up,along)+rise*sm(span,span*.70f,s)*sm(-.02f,mn(.30f,span*.45f),s);
  if(i<M)o.p[i]=o.p[i+1]+(h*cos1(e)+Z*sin1(e))*root(dot(d,d));
 }
 for(int i=0;i<M;i++){
  const float s=i*step,wide=hood*sm(-.03f,.24f,s)*sm(.86f,.30f,s);
  const V d=norm(o.p[i?i-1:0]-o.p[i+1]);V l=cross(Z,flat[i]);l=norm(l-d*dot(l,d));
  o.side[i]=l*b.k;o.up[i]=cross(d,l)*b.k;o.w[i]=mix(o.w[i],.195f,wide);o.h[i]*=1-.22f*wide;
 }
 b.joint=o.p[0];b.headYaw=angleOf(dot(flat[0],Y),dot(flat[0],X));b.headAngle=.10f+.26f*b.eat;
}
// Narrow pale chevrons with their points to the head, over a pale belly. They
// go on across the throat as dark bars.
ONE_COPY void kingCobraSkin(const Beast &b,V back,V pale,V throat,V belly){
 static constexpr float turns[]={0,.42f,.84f,1.18f,1.46f,1.70f,1.90f,2.45f,PI};
 const bool far=b.far||crowdLOD;const int skip=b.close?1:far?4:2,each=b.close?3:2,strips=far?22:19*each+1;
 const float L=cornSnakeSpine.length,P=L/19;
 auto knot=[&](int i,int row){
  const int e=row/2,end=row&1,c=e/each,part=far?0:e%each,j=ab(8-i*skip);const float turn=turns[j];
  const bool mark=!far&&part==each-1;
  // Counted from the tip of the tail.
  float t=far?float(e+end)*L/strips:mark?(c+.5f+(end?.11f:-.11f))*P:part==end&&!part?c?(c-.39f)*P:0:end&&part==each-2?(c+.39f)*P:c*P;
  if(!far&&e==strips-1&&end)t=L;
  const float s=mx(0,mn(L,L-t+(t>0&&t<L?.055f*turn*sm(0,.2f,L-t)*sm(0,.3f,t):0)));
  const V top=back*(1-.22f*sm(L*.55f,L,s)),low=mix(throat,belly,sm(.55f,1.25f,s));
  const bool middle=each==3&&(part==0?end:part==1&&!end);
  V col=j>5?low:mark?pale:top*(far?1.05f:middle?1.12f:.86f);
  if(mark&&j>5)col=mix(low,back*.6f,.65f*sm(.42f,.6f,s)*sm(1.5f,1.1f,s));
  const CornSnakePlace o=cornSnakeOn(s,i*skip<8?turn:-turn);
  return bodyChip::Knot{o.p,o.n,col};
 };
 const int sides=16/skip;if(bodyChip::grid(sides,2*strips-1,knot,true))return;
 auto made=[](const bodyChip::Knot &k){return bead(k.p,sheen(k.n,k.col),k.n);};
 for(int e=0;e<strips;e++){
  Corner r[2][17];for(int g=0;g<2;g++)for(int i=0;i<=sides;i++)r[g][i]=made(knot(i,2*e+g));
  for(int i=0;i<sides;i++){soft(r[0][i],r[0][i+1],r[1][i]);soft(r[0][i+1],r[1][i+1],r[1][i]);}
 }
}
void draw61(const Call &a){
 const bool young=a.self.young(),male=a.self.male();
 Beast b=loose(a,.19f);const float own=b.idle.seed,go=b.move.go,still=foldBody>0?0:1;
 static constexpr float size[][3]={{0,.060f,.092f},{.30f,.064f,.104f},{.80f,.078f,.148f},{1.45f,.092f,.190f},{2.15f,.084f,.178f},{2.80f,.050f,.106f},{3.20f,.024f,.050f},{3.50f,.005f,.010f}};
 CornSnakePlan plan{size,8,3.5f,1.40f};plan.raise=0;plan.coil=.15f;plan.pitch=.20f;plan.sway=.15f;plan.hand=rand1(encounter::identity(a.id)+31)<.5f?1:-1;
 // The collar waits until the neck stands where it belongs.
 V collar;const bool worn=bonds::collared(collar);float kept=0;
 if(worn){kept=bonds::active[10];bonds::active[10]=-4;}
 cornSnakeLay(b,a,plan);
 if(worn)bonds::active[10]=kept;
 // It stands tall and opens its hood when it stops, wider when it sees someone.
 const float alarm=encounter::gaze(a.x,a.y,a.heading,a.id).weight*still,up=(1-b.eat)*still,rest=foldBody>0?0:b.rest;
 const float hood=mix(mix(.72f+.28f*alarm,.14f,go),.10f+.5f*alarm,rest)*up*(1+.04f*b.idle.breath);
 kingCobraRise(b,mix(mix(1.30f+.12f*alarm,.52f,go),1.05f,rest)*up+.24f*b.eat*still,mix(1.15f,.66f,rest),hood);
 const CornSnakeSpine &o=cornSnakeSpine;
 if(worn)bonds::band(o.p[21],o.p[17],o.h[19]*.62f*b.k,b.k,.5f);
 // Hatchlings are nearly black with bright yellow chevrons.
 const V back=young?rgb(0x26231d):mix(rgb(0x6d6236),rgb(0x6f5733),own),pale=young?rgb(0xecd670):rgb(0xc4b37c);
 const V throat=young?rgb(0xf0dc8c):rgb(0xecd184),belly=young?rgb(0xb9ae88):rgb(0xc4b68c);
 kingCobraSkin(b,back,pale,throat,belly);
 Head head(b);
 const float big=young?1.14f:male?1.05f:1;axisX=axisX*big;axisY=axisY*big;axisZ=axisZ*big;b.k*=big;
 static constexpr Station skull[]={{-.060f,-.002f,.052f,.040f,.034f},{0,.002f,.072f,.050f,.032f},{.060f,.004f,.086f,.055f,.030f},{.120f,.005f,.084f,.056f,.028f},{.170f,.003f,.073f,.051f,.026f},{.220f,-.002f,.060f,.042f,.022f},{.258f,-.007f,.045f,.029f,.018f},{.275f,-.012f,.026f,.014f,.011f}},
  whole[]={{-.060f,-.002f,.052f,.040f,.040f},{.060f,.002f,.086f,.056f,.056f},{.170f,0,.073f,.052f,.048f},{.275f,-.012f,.028f,.018f,.022f}};
 const V plate=young?rgb(0x39342a):mix(back,rgb(0x9a8450),.35f),seam=back*.58f;
 if(!b.near){shell(b,whole,4,[&](const Spot &s){return mix(plate,throat,edge(-.05f,-.35f,s.top));},8,12);}
 else{
  shell(b,skull,8,[&](const Spot &s){return mix(seam,throat*.80f,edge(-.05f,-.4f,s.top));},8,12);
  const float gape=foldBody>0?.05f:encounter::drinking?b.eat*(.06f+.05f*sin1(6*T)):b.eat*(.20f+.14f*sin1(3.1f*T+TAU*own)),c=cos1(gape),s=sin1(gape);
  const V from=origin,X=axisX,Z=axisZ;axisX=X*c-Z*s;axisZ=Z*c+X*s;origin=from-Z*.024f;
  static constexpr Station jaw[]={{-.060f,0,.048f,.010f,.020f},{0,-.002f,.070f,.014f,.030f},{.090f,-.002f,.081f,.014f,.029f},{.180f,0,.063f,.012f,.022f},{.245f,.001f,.040f,.009f,.014f},{.264f,.002f,.018f,.005f,.007f}};
  shell(b,jaw,6,[&](const Spot &q){return q.top>.9f?rgb(0xdc988c):throat;},5,8);
  origin=from;axisX=X;axisZ=Z;
  // The large shields, three rows each, from the snout back. The last pair on
  // top, behind the crown, is the king cobra's own. The pale ones are its lips.
  static constexpr CornSnakeRow shield[][3]={
   {{.198f,-.36f,.36f},{.170f,-.30f,.30f},{.134f,-.08f,.08f}},
   {{.264f,.05f,1.05f},{.252f,.04f,1.10f},{.240f,.04f,1.10f}},{{.235f,.04f,1.10f},{.220f,.04f,1.08f},{.203f,.04f,1.02f}},
   {{.198f,.43f,1.02f},{.166f,.37f,1.00f},{.134f,.17f,.95f}},{{.127f,.05f,.93f},{.090f,.04f,.86f},{.050f,.04f,.56f}},
   {{.044f,.04f,.60f},{.008f,.04f,.66f},{-.035f,.05f,.56f}},{{.122f,1.00f,1.44f},{.086f,.93f,1.44f},{.052f,.65f,1.44f}},{{.045f,.70f,1.44f},{.008f,.74f,1.44f},{-.035f,.66f,1.44f}},
   {{.262f,1.22f,1.95f},{.236f,1.22f,1.95f},{.212f,1.22f,1.95f}},{{.206f,1.55f,2.0f},{.180f,1.60f,2.0f},{.152f,1.60f,2.0f}},{{.146f,1.60f,2.0f},{.118f,1.52f,2.0f},{.090f,1.52f,2.0f}},{{.084f,1.52f,2.0f},{.050f,1.52f,2.0f},{.010f,1.52f,2.0f}}};
  for(int i=0;i<12;i++)for(int j=i?-1:1;j<=1;j+=2)
   cornSnakeMark(b,skull,8,shield[i],3,i>7?mix(plate,throat,i==8?.35f:.75f):plate*(1.06f-.05f*(i%3)),j,.0028f);
  for(int j=-1;j<=1;j+=2)oval(pos(.249f,j*.0465f,.001f),{.0060f,.0038f,.0050f},rgb(0x14100c),5);
 }
 cornSnakeEye(b,{.163f,.0650f,.018f},.0255f,rgb(0xb5813c),rgb(0x1d1710),.26f);
 cornSnakeTongue(b,.266f,-.023f,.17f,rgb(0x5a3038));
}
}
