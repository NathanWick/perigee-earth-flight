// Starling: short square tail, triangular pointed wings, pale flecks on a
// coat that shines green and violet. What each part means is in avian.h.
namespace avian::starling {
constexpr Build build={
 .34f,.165f,.170f, // len, wide, deep
 .05f,.140f, // neck, head
 .96f,.36f,1.25f,0, // span, chord, point, slot
 .17f,.17f, // tail, fan
 .66f,.13f,.84f, // sits, leg, beat
 .20f,.036f,.12f, // bill, high, droop
 8.5f, // wingbeats in a second
 0x24473f,0x20202c,0x30345a,0x25303a,0x21252d, // back, belly, cap, covert, quill
 0x6a605c,0x23252e,0xf6c83e,0x9c5a4a,0x5a3d2a, // under, rear, beak, foot, iris
 .80f,true,0,.02f,0,false,false,.095f,.018f,.13f,.25f}; // flat, spike, strap, step, hover, trousers, web, claw, shank, soar, tucks
const V back=rgb(build.back),belly=rgb(build.belly),cap=rgb(build.cap),covert=rgb(build.covert),
 quill=rgb(build.quill),under=rgb(build.under),rear=rgb(build.rear),beak=rgb(build.beak);
const V violet=rgb(0x3f2d58),edge=rgb(0x5d4d40),buff=rgb(0xe2cb9a),pearl=rgb(0xe9e4da);
// The gloss drifts from green on the back to violet on the breast. Each step
// between neighbours is small, so it reads as one sheen and not as patches.
V coat(int part,float z,bool fine){
 const V top=part>7?mix(violet,cap,sat((part-7)*.4f)):mix(back,violet,sat((part-3)*.2f));
 const V low=part>7?mix(violet,cap,.35f):mix(belly,violet,sat((part-3)*.16f));
 return mix(low,top,sm(-.75f,.45f,z));
}
V bill(float u,float z){return u<.45f?mix(beak,rgb(0x74808c),.4f):beak;}
V feather(int i,float u,bool primary){return i&1?mix(quill,edge,primary?.12f:.32f):quill;}
V cover(int band,int i,bool hand){return band?mix(covert,edge,.28f):covert;}
V below(Part part,V top){return part==Coverts?under:part==Fingers?mix(under,top,.45f):mix(under,top,.35f);}
V tail(int i){return i&1?mix(rear,edge,.3f):rear;}
// One pale feather tip: narrow toward the head, wide toward the tail.
void fleck(V p,V out,V fore,float size,V color){
 const V side=norm(cross(out,fore))*(size*.30f*root(dot(fore,fore)));
 surface(p+fore*(size*.6f),p-fore*(size*.4f)+side,p-fore*(size*.4f)-side,color);
}
void face(const Head &h){
 const float r=h.r;
 if(h.fine)for(int row=0;row<3;row++)for(int i=0;i<12;i++){
  // Fine dots on the crown and cheeks. The eye and the bill stay clear.
  const float a=-.40f+.26f*row,round=(row&1?.985f:1)-.35f*sq(a-.03f),t=TAU*(i+.5f*(row&1))/12,b=cos1(t),c=sin1(t);
  if(c>-.3f&&c<.45f&&row)continue;
  const V out=axisY*b+axisZ*c;
  fleck(h.middle+axisX*(a*r)+axisY*(headTurn*.45f*a)+out*(round*r),out,axisX,.022f,mix(cap,buff,.55f));
 }
 for(int j=-1;j<=1;j+=2){
  V e=h.at(.40f,.78f*j,.18f);
  anatomy::eye(e,j,.19f*r,rgb(build.iris),h.fine,h.blink,.66f,.84f);
 }
}
// Rows of flecks on the body skin, each row set between the last one's.
void extra(const Body &b){
 if(!b.fine)return;
 constexpr float along[]={.05f,.17f,.34f,.52f,.70f,.86f,1},girth[]={.26f,.56f,.86f,1,.99f,.84f,.66f};
 const Build &q=b.q;
 for(int row=0;row<11;row++){
  const float u=.15f+.072f*row;
  int i=0;while(i<5&&along[i+1]<u)i++;
  const float g=mix(girth[i],girth[i+1],(u-along[i])/(along[i+1]-along[i]));
  const float slope=(girth[i+1]-girth[i])*q.deep/((along[i+1]-along[i])*2*q.len);
  for(int n=0;n<12;n++){
   const float t=TAU*(n+.5f*(row&1))/12,c=cos1(t),s=sin1(t),r=g*(row&1?.966f:1);
   const V out=axisY*c+axisZ*s;
   const V p=b.at((2*u-1)*q.len,q.wide*r*c,q.deep*(.12f+r*s))+out*.005f;
   // Golden on the back, whiter and larger below.
   const float low=sat(.5f-.7f*s);
   fleck(p,out,axisX+out*slope,mix(.030f,.040f,low)*(row%3==1?.8f:1),mix(belly,mix(buff,pearl,low),mix(.62f,.74f,low)));
  }
 }
 // The shoulder of a closed wing: small feathers with buff tips over the
 // roots of the quills. It shrinks into the flank as the wing opens.
 const float shut=1-sm(.01f,.25f,b.s);
 if(shut<.02f)return;
 for(int j=-1;j<=1;j+=2){
  const V m=b.at(.30f*q.len,j*.84f*q.wide,.16f*q.deep),size={.42f*q.len*shut,.38f*q.wide*shut,.56f*q.deep*shut};
  oval(m,size,mix(covert,back,.22f),7);
  for(int n=0;n<7;n++){
   const float x=n<4?-.40f+.05f*n*(3-n):.12f,z=n<4?-.60f+.40f*n:-.42f+.42f*(n-4),y=root(mx(0,1-x*x-z*z));
   const V out=norm(axisX*(x/size.x)+axisY*(j*y/size.y)+axisZ*(z/size.z));
   const V fore=axisX-out*dot(axisX,out);
   fleck(m+axisX*(x*size.x)+axisY*(j*y*size.y)+axisZ*(z*size.z)+out*(-.002f*b.k),out,fore,.034f*shut,mix(covert,buff,.6f));
  }
 }
}
constexpr Kind kind={build,coat,bill,feather,cover,below,tail,face,extra};
}
