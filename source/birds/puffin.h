// Puffin: a painted bill, stiff wings and webbed feet.
// What each part means is in avian.h.
namespace avian::puffin {
constexpr Build build={
 .345f,.228f,.232f, // len, wide, deep
 .02f,.195f, // neck, head
 .74f,.20f,.80f,0, // span, chord, point, slot
 .075f,.50f, // tail, fan
 1.20f,.10f,.86f, // sits, leg, beat
 .150f,.125f,.40f, // bill, high, droop
 8.f, // wingbeats in a second
 0x20242f,0xfffaf0,0x1c202b,0x242936,0x1b1f2a, // back, belly, cap, covert, quill
 0x9a9a9f,0x1c202b,0xf4602a,0xff7a2c,0x3a2a2a, // under, rear, beak, foot, iris
 .36f,true,0,-.10f,0,false,true,.145f,.021f,.10f,.30f,0,0,0,1.1f}; // flat, spike, strap, step, hover, trousers, web, claw, shank, soar, tucks, glow, sway, bar, paddle
const V back=rgb(build.back),belly=rgb(build.belly),cap=rgb(build.cap),covert=rgb(build.covert),
 quill=rgb(build.quill),under=rgb(build.under),rear=rgb(build.rear),beak=rgb(build.beak),
 pale=rgb(0xfbf6ee),slate=rgb(0x566a8a),straw=rgb(0xffd76a),cream=rgb(0xffe7a6);
// A black collar parts the white belly from the pale face.
V coat(int part,float z,bool fine){
 if(part>10)return z>.45f?cap:pale;
 if(part>6)return cap;
 return z>-.05f?back:belly;
}
// The plain bill is for far away. Close up it lies inside the painted one.
V bill(float u,float z){return u<.5f?slate:beak;}
// Feathers of the arm match the closed wing, so it stays one smooth dark shape.
V feather(int i,float u,bool primary){return !primary||u<.4f?i&1?covert*1.05f:covert:i&1?quill*1.3f:quill;}
V cover(int band,int i,bool hand){return covert;}
V below(Part part,V top){return part==Coverts?rgb(0x9a9aa0):part==Fingers?under:mix(under,top,.35f);}
V tail(int i){return i&1?rear*.92f:rear;}
// The painted bill, tall as a hatchet and thin as one. Each row is a groove:
// forward, top, bottom and half width, in head radii.
constexpr int grooves=8;
constexpr float blade[grooves][4]={{.70f,.60f,-.77f,.32f},{.88f,.555f,-.71f,.28f},
 {1.14f,.42f,-.60f,.23f},{1.23f,.355f,-.56f,.205f},{1.42f,.18f,-.49f,.155f},{1.47f,.125f,-.47f,.14f},
 {1.66f,-.11f,-.42f,.075f},{1.75f,-.36f,-.40f,.01f}};
void paint(const Head &h){
 const V hue[grooves]={cream,cream,slate,straw,beak,straw,beak,beak};
 for(int j=-1;j<=1;j+=2)for(int i=1;i<grooves;i++){
  // Down one side: ridge, upper flank, lower flank, keel. The grooves bow forward.
  auto on=[&](int g,int c){
   const float *q=blade[g],wide=q[3];
   const float up=c==0?q[1]:c==1?mix(q[1],q[2],.30f):c==2?mix(q[1],q[2],.74f):q[2];
   const bool rim=c==0||c==3;
   const V n=axisY*(rim?.35f*j:float(j))+axisZ*(c==0?1.f:c==1?.35f:c==2?-.15f:-.8f)+axisX*.25f;
   return bead(h.at(q[0]+(rim?0:.05f),(rim?.22f:c==1?.85f:1.f)*wide*j,up),sheen(norm(n),hue[i]));
  };
  for(int c=0;c<3;c++){
   const Corner a=on(i-1,c),b=on(i,c),d=on(i-1,c+1),e=on(i,c+1);
   if(j<0){soft(a,d,b);soft(b,d,e);}else{soft(a,b,d);soft(b,e,d);}
  }
  // Close the ridge and the keel between the two sides.
  if(j>0){
   const float *p=blade[i-1],*q=blade[i];
   for(int c=1;c<3;c++){
    const float w=.22f;const V n=axisZ*(c<2?1.f:-1.f)+axisX*.3f;const U ink=sheen(norm(n),hue[i]);
    const Corner a=bead(h.at(p[0],w*p[3],p[c]),ink),b=bead(h.at(q[0],w*q[3],q[c]),ink),
     d=bead(h.at(p[0],-w*p[3],p[c]),ink),e=bead(h.at(q[0],-w*q[3],q[c]),ink);
    if(c<2){soft(a,d,b);soft(b,d,e);}else{soft(a,b,d);soft(b,e,d);}
   }
  }
 }
}
// Each cheek is a round pale disc that lies on the ball of the head. A place on it
// is forward and up from the middle of the skull, in head radii.
void face(const Head &h){
 const float r=h.r;
 paint(h);
 for(int j=-1;j<=1;j+=2){
  auto on=[&](float a,float c,float out){return h.at(a,j*(root(mx(0,1.08f-a*a-c*c))+out),c);};
  auto patch=[&](V a,V b,V c,V col){
   auto lit=[&](V p){return bead(p,sheen(norm(axisX*.3f+axisY*(.9f*j)+axisZ*.35f),col));};
   if(j<0)soft(lit(a),lit(b),lit(c));else soft(lit(a),lit(c),lit(b));
  };
  // Rings of the disc grow from its middle. The last one dips into the black.
  const int n=h.fine?12:8,rings=h.fine?3:2;
  auto disc=[&](int ring,int i){
   const float u=float(ring)/rings,t=TAU*i/n,a=.72f*u*cos1(t),b=.80f*u*sin1(t);
   const V way=norm(V{.42f+.90f*a,.90f-.42f*a,b})*(ring<rings?1.045f:1.022f);
   // Light it a little from above, or the cheeks go grey underneath.
   return bead(h.at(way.x,way.y*j,way.z),sheen(norm(axisX*way.x+axisY*(way.y*j)+axisZ*(way.z+.35f)),pale));
  };
  for(int i=0;i<n;i++)for(int ring=0;ring<rings;ring++){
   const Corner a=disc(ring,i),b=disc(ring+1,i),c=disc(ring+1,i+1),d=disc(ring,i+1);
   if(j<0){soft(a,c,b);if(ring)soft(a,d,c);}else{soft(a,b,c);if(ring)soft(a,c,d);}
  }
  if(h.near){
   // A small blue-grey peak over the eye falls away behind, which gives the sad look.
   const V top=on(.37f,.60f,.03f),low=on(.36f,.30f,.045f);
   patch(on(.13f,.20f,.035f),top,low,slate);patch(low,top,on(.55f,.29f,.04f),slate);
   patch(on(.22f,.03f,.04f),on(.52f,.03f,.04f),on(.36f,-.12f,.035f),slate);
   // The crease runs back from the eye and turns down behind the cheek.
   const V bend=on(.02f,.06f,-.01f);
   rod(on(.20f,.15f,-.01f),bend,.030f*r*h.k,.026f*r*h.k,rgb(0x85868e),4);
   rod(bend,on(-.12f,-.18f,-.01f),.026f*r*h.k,.006f*r*h.k,rgb(0x85868e),4);
   // A red ring of bare skin round the eye.
   const int m=h.fine?8:7;
   auto ring=[&](int i){return on(.37f+.195f*cos1(TAU*i/m),.16f+.195f*sin1(TAU*i/m),.035f);};
   for(int i=0;i<m;i++)patch(on(.37f,.16f,.035f),ring(i+1),ring(i),rgb(0xe0553a));
   // The yellow rosette at the corner of the mouth.
   oval(on(.74f,-.40f,-.05f),{.10f*r,.09f*r,.13f*r},rgb(0xffb13c),5);
  }
  anatomy::eye(on(.37f,.16f,-.065f),j,.145f*r,rgb(build.iris),h.fine,h.blink,.74f,.86f);
 }
}
// A full white belly hangs under the skin of the body. It takes in the thighs,
// so only the orange feet show in flight.
void extra(const Body &b){
 if(!b.near)return;
 const Build &q=b.q;
 // Along the body, height of the middle, half width and depth.
 constexpr float ring[][4]={{-.72f,.12f,.50f,.50f},{-.42f,.02f,.83f,1.02f},{-.08f,0,.985f,1.15f},{.40f,.12f,.97f,.97f}};
 constexpr int n=8;
 Corner old[n+1]={};
 for(int g=0;g<4;g++){
  const float *w=ring[g];
  Corner row[n+1]={};
  for(int i=0;i<=n;i++){
   // Only the lower half, a little square at the corners where the thighs are.
   const float a=PI*(1+float(i)/n),c=cos1(a),d=sin1(a),full=1+(g?.32f*sq(c*d):0);
   row[i]=bead(b.at(w[0]*q.len,w[2]*q.wide*c*full,(w[1]+w[3]*d*full)*q.deep),sheen(norm(axisY*c+axisZ*d+axisX*(.35f*w[0])),belly));
   if(g&&i){soft(old[i-1],row[i-1],old[i]);soft(old[i],row[i-1],row[i]);}
  }
  for(int i=0;i<=n;i++)old[i]=row[i];
 }
}
constexpr Kind kind={build,coat,bill,feather,cover,below,tail,face,extra};
}
