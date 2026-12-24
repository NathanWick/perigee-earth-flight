// Barn owl: a white heart for a face, dark eyes, long soft round wings.
// What each part means is in avian.h.
namespace avian::barnOwl {
constexpr Build build={
 .35f,.205f,.215f, // len, wide, deep
 .03f,.240f, // neck, head
 1.32f,.43f,.0f,.05f, // span, chord, point, slot
 .20f,.44f, // tail, fan
 1.24f,.21f,.66f, // sits, leg, beat
 .045f,.034f,1.5f, // bill, high, droop
 2.6f, // wingbeats in a second
 0xd9a45c,0xfffaf0,0xd9a45c,0xd29c56,0xe6bd80, // back, belly, cap, covert, quill
 0xfffaf0,0xe8c48c,0xf0dcc0,0xdcc3a2,0x1d1311, // under, rear, beak, foot, iris
 .72f,false,0,-.06f,0,true,false,.12f,.026f,.13f,.15f,.18f,0,0xc99a5c}; // flat, spike, strap, step, hover, trousers, web, claw, shank, soar, tucks, glow, sway, bar
const V back=rgb(build.back),belly=rgb(build.belly),cap=rgb(build.cap),covert=rgb(build.covert),
 quill=rgb(build.quill),under=rgb(build.under),rear=rgb(build.rear),beak=rgb(build.beak),
 ash=rgb(0xa79b90),white=rgb(0xfffcf5),ruff=rgb(0x9a6232),blush=rgb(0xe3b98a);
V coat(int part,float z,bool fine){
 // The front of the head is white by itself, so the face still reads far away.
 if(part>=12)return z>.9f?cap:white;
 if(part>=8)return z>-.35f?cap:belly;
 // A grey veil lies over the gold of the mantle.
 if(z>.6f&&part>1)return mix(back,ash,.45f);
 return z>-.05f?back:belly;
}
V bill(float u,float z){return beak;}
V feather(int i,float u,bool primary){return i&1?mix(quill,ash,.40f):quill;}
V cover(int band,int i,bool hand){return (i+band)&1?covert:mix(covert,ash,.55f);}
V below(Part part,V top){return mix(under,top,part==Coverts?0:part==Fingers?.22f:.12f);}
V tail(int i){return i&1?mix(rear,ash,.35f):rear;}
// Half of the heart, from the notch in the brow round the cheek to the chin.
// Forward, out and up from the middle of the skull, in head radii.
constexpr int points=8;
constexpr float heart[points][3]={{.94f,0,.34f},{.66f,.30f,.80f},{.52f,.62f,.77f},{.46f,.89f,.46f},
 {.46f,.92f,.04f},{.52f,.73f,-.40f},{.54f,.40f,-.76f},{.54f,0,-1.02f}};
void face(const Head &h){
 const float r=h.r;
 for(int j=-1;j<=1;j+=2){
  // Light it a little from above, or the heart goes grey on the shaded side.
  auto lit=[&](V p,V n,V c){return bead(p,sheen(norm(norm(n)+axisZ*.35f),c));};
  auto three=[&](const Corner &a,const Corner &b,const Corner &c){if(j<0)soft(a,b,c);else soft(a,c,b);};
  // Each half is a shallow dish round its eye. A ridge of feathers parts them.
  const V dish=axisX+axisY*(.10f*j);
  const Corner middle=lit(h.at(.84f,.40f*j,.08f),dish,white);
  auto rim=[&](int i){const float *q=heart[i];return lit(h.at(q[0],q[1]*j,q[2]),axisX+axisY*(.25f*q[1]*j)+axisZ*(.20f*q[2]),white);};
  auto edge=[&](int i){const float *q=heart[i];return lit(h.at(q[0]-.24f,q[1]*1.08f*j,q[2]*1.07f),axisX*.5f+axisY*(q[1]*j)+axisZ*q[2],ruff);};
  auto brim=[&](int i){const float *q=heart[i];return lit(h.at(q[0]-.01f,q[1]*j,q[2]),axisX*.5f+axisY*(q[1]*j)+axisZ*q[2],ruff);};
  for(int i=1;i<points;i++){
   three(middle,rim(i-1),rim(i));
   if(!h.near)continue;
   // The dark ruff stands behind the white and draws the heart.
   three(brim(i-1),edge(i-1),edge(i));three(brim(i-1),edge(i),brim(i));
  }
  const Corner brow=lit(h.at(1.0f,0,.10f),axisX+axisY*(.5f*j),white),lip=lit(h.at(1.02f,0,-.22f),axisX+axisY*(.5f*j),white);
  three(middle,brow,rim(0));three(middle,lip,brow);three(middle,rim(points-1),lip);
  // A rusty tear runs from the eye to the bill.
  if(h.fine){
   const V n=axisX+axisY*(.3f*j);
   three(lit(h.at(.90f,.34f*j,.14f),n,blush),lit(h.at(1.045f,.03f*j,-.16f),n,blush),lit(h.at(1.02f,.06f*j,.02f),n,blush));
  }
  // All dark, and set flat in the dish. A round ball would stand out in profile.
  const float ball=.165f*r,lid=ball*h.blink;
  oval(h.at(.845f,.37f*j,.10f),{.075f*r,ball,lid},rgb(build.iris),h.fine?8:5);
  if(h.fine)oval(h.at(.91f,.32f*j,.10f)+axisZ*(lid*.42f),{.02f*r,.30f*ball,.30f*lid},rgb(0xffffff),5);
 }
}
// Dark drops with a white tip, down the closed wing.
void extra(const Body &b){
 if(!b.fine||b.s>.05f)return;
 const float a=b.q.len,w=b.q.wide,z=b.q.deep;
 for(int j=-1;j<=1;j+=2)for(int i=0;i<6;i++){
  const float x=(.42f-.19f*i)*a,up=(i&1?.36f:.06f)*z;
  // On the skin of the shell that carries the closed wing.
  const float u=(x+.10f*a)/(.86f*a),v=(up-.10f*z)/(.60f*z),out=root(mx(0,1-u*u-v*v));
  const V p=b.at(x,j*(.80f*w+.30f*w*out+.006f),up);
  surface(p+axisX*.022f,p+axisZ*(.012f*j),p-axisZ*(.012f*j),rgb(0x4e3a2c));
  surface(p-axisX*.022f,p-axisZ*(.012f*j),p+axisZ*(.012f*j),white);
 }
}
constexpr Kind kind={build,coat,bill,feather,cover,below,tail,face,extra};
}
