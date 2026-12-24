// Kingfisher: big head, dagger bill, a streak of bright azure down the back.
// What each part means is in avian.h.
namespace avian::kingfisher {
constexpr Build build={
 .27f,.180f,.188f, // len, wide, deep
 .025f,.200f, // neck, head
 .82f,.29f,.45f,0, // span, chord, point, slot
 .13f,.30f, // tail, fan
 .92f,.05f,.86f, // sits, leg, beat
 .37f,.056f,.03f, // bill, high, droop
 9.f, // wingbeats in a second
 0x1fb4f4,0xf98a2b,0x1478bf,0x127fb8,0x14618f, // back, belly, cap, covert, quill
 0xf0a060,0x1160b4,0x20242e,0xf2553a,0x2a1a16, // under, rear, beak, foot, iris
 .74f,true,0,-.10f,0,false,false,.085f,.019f,.05f,.62f}; // flat, spike, strap, step, hover, trousers, web, claw, shank, soar, tucks
const V back=rgb(build.back),belly=rgb(build.belly),cap=rgb(build.cap),covert=rgb(build.covert),
 quill=rgb(build.quill),under=rgb(build.under),rear=rgb(build.rear),beak=rgb(build.beak),
 white=rgb(0xfffaf0),spot=rgb(0x58bdee);
V coat(int part,float z,bool fine){
 if(part>7){
  // White throat, then a blue stripe from the bill down to the shoulder.
  if(z<-.8f)return white;
  if(z<-.5f)return cap;
  // An orange cheek ends in a white patch on the side of the neck.
  if(part<10)return z<.5f?white:cap;
  if(z<0)return belly;
  // The orange reaches higher in front of the eye.
  return part==12&&z<.5f?belly:cap;
 }
 // The azure streak is widest on the rump.
 return z>(part<3?.5f:.8f)?back:z>0?covert:belly;
}
// Black above, and coral along the lower half.
V bill(float u,float z){return z<-.5f&&u<.85f?rgb(0xd8553a):beak;}
V feather(int i,float u,bool primary){return i&1?mix(quill,covert,.6f):quill;}
V cover(int band,int i,bool hand){return !band?covert:i&1?mix(covert,back,.75f):mix(covert,back,.35f);}
// Warm orange lining, and quills of a soft grey brown.
V below(Part part,V top){return part==Coverts?under:part==Tail?mix(top,rgb(0x6a7078),.4f):mix(rgb(0xb79a88),top,part==Fingers?.20f:.10f);}
V tail(int i){return i&1?rear*1.15f:rear;}
// A pale drop lying on a surface that faces `out`.
void drop(V p,V out,V fore,float size,V color){
 const V side=norm(cross(out,fore))*(size*.55f*root(dot(fore,fore)));
 surface(p+fore*(size*.5f),p-fore*(size*.5f)+side,p-fore*(size*.5f)-side,color);
}
void face(const Head &h){
 const float r=h.r;
 // Fill the nape, so the crown runs into the back in one round line.
 if(h.near)oval(h.at(-.42f,0,.05f),{.55f*r,.84f*r,.90f*r},cap,h.fine?9:6);
 for(int j=-1;j<=1;j+=2){
  // The white patch is a loose tuft that stands out behind the cheek.
  if(h.near)oval(h.at(-.42f,.70f*j,-.10f),{.34f*r,.24f*r,.42f*r},white,h.fine?7:5);
  // A thin black line follows the skin from the eye to the bill.
  if(h.near){
   const V bend=h.at(.68f,.60f*j,-.03f);const float t=.055f*r*h.k;
   rod(h.at(.42f,.80f*j,.06f),bend,t*.4f,t*.7f,anatomy::ink,5);
   rod(bend,h.at(.90f,.20f*j,-.12f),t*.7f,t*1.5f,anatomy::ink,5);
  }
  anatomy::eye(h.at(.37f,.765f*j,.13f),j,.200f*r,rgb(build.iris),h.fine,h.blink,.72f,.80f);
 }
 if(!h.fine)return;
 // Rows of pale spots bar the crown.
 for(int row=0;row<4;row++)for(int i=0;i<5-(row&1);i++){
  const float a=.50f-.24f*row,t=(i-(row&1?1.5f:2))*.42f,round=1.0f-.38f*sq(mx(0,a));
  const V out=axisY*sin1(t)+axisZ*cos1(t);
  drop(h.middle+axisX*(a*r)+out*(round*r+.004f),out,axisX-out*(a>0?.7f*a:0),.030f,spot);
 }
}
// Pale spots over the shoulder of a closed wing.
void extra(const Body &b){
 if(!b.fine||b.s>.05f)return;
 const float a=b.q.len,w=b.q.wide,z=b.q.deep;
 for(int j=-1;j<=1;j+=2)for(int row=0;row<3;row++)for(int i=0;i<3;i++){
  const float u=.66f-.26f*row-.06f*i,v=-.30f+.36f*i+(row&1?.16f:0),n=root(mx(0,1-u*u-v*v));
  // On the skin of the shell that carries the wing.
  const V p=b.at((.86f*u-.10f)*a,j*(.80f+.30f*n)*w,(.10f+.60f*v)*z);
  const V out=norm(axisX*(u/(.86f*a))+axisY*(j*n/(.30f*w))+axisZ*(v/(.60f*z)));
  drop(p+out*.007f,out,axisX-out*dot(axisX,out),.040f,spot);
 }
}
constexpr Kind kind={build,coat,bill,feather,cover,below,tail,face,extra};
}
