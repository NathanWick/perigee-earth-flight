// Bald eagle: broad fingered wings, white head and tail.
// What each part means is in avian.h.
namespace avian::eagle {
constexpr Build build={
 .42f,.170f,.185f, // len, wide, deep
 .07f,.132f, // neck, head
 1.66f,.54f,.10f,1, // span, chord, point, slot
 .42f,.66f, // tail, fan
 1.02f,.15f,.50f, // sits, leg, beat
 .118f,.054f,1.40f, // bill, high, droop
 2.3f, // wingbeats in a second
 0x4d3222,0x452d1f,0xf8f1e4,0x5f412b,0x2e211b, // back, belly, cap, covert, quill
 0x7a6250,0xf8f1e4,0xf9b926,0xf3b531,0xffd65a, // under, rear, beak, foot, iris
 .74f,false,0,-.10f,0,true,false,.13f,.031f,0}; // flat, spike, strap, step, hover, trousers, web, claw, shank, soar
const V back=rgb(build.back),belly=rgb(build.belly),cap=rgb(build.cap),covert=rgb(build.covert),
 quill=rgb(build.quill),under=rgb(build.under),rear=rgb(build.rear),beak=rgb(build.beak);
// The white of the tail runs up over the rump, so it reads from far away.
V coat(int part,float z,bool fine){
 return part>7?cap:part<2?rear:z<-.2f?belly:back*(part&1?1.05f:1.f);
}
// A grown bird has a bill that is yellow to the tip, paler where it meets the face.
V bill(float u,float z){return u<.3f?mix(beak,rgb(0xffe07a),.45f):z<-.3f?beak*.90f:beak;}
V feather(int i,float u,bool primary){return primary?i&1?quill*1.22f:quill:i&1?quill*1.45f:quill*1.25f;}
V cover(int band,int i,bool hand){return band?covert*(i&1?1.16f:1.04f):covert*.90f;}
// From below the quills are a little paler than the lining, with dark fingertips.
V below(Part part,V top){
 return part==Coverts?rgb(0x66503f):part==Tail?top*1.06f:part==Fingers?mix(under,top,.40f):under;
}
V tail(int i){return i&1?rear*.94f:rear;}
void face(const Head &h){
 const float r=h.r;
 // Loose hackles round off the nape where the skull meets the neck.
 oval(h.at(-.40f,0,-.02f),{.80f*r,.965f*r,.97f*r},cap,h.fine?9:6);
 for(int j=-1;j<=1;j+=2){
  V e=h.at(.44f,.80f*j,.16f);
  if(h.near){
   // The brow shades the eye and dips only a little, so the look is keen and not angry.
   rod(h.at(.10f,.86f*j,.39f),h.at(.68f,.57f*j,.32f),.12f*r*h.k,.07f*r*h.k,cap*.96f,5);
   // The yellow corner of the mouth reaches back under the eye.
   rod(h.at(.82f,.38f*j,-.25f),h.at(.57f,.71f*j,-.26f),.08f*r*h.k,.06f*r*h.k,beak,5);
   rod(h.at(.62f,.66f*j,-.26f),h.at(.34f,.87f*j,-.23f),.06f*r*h.k,.02f*r*h.k,beak,5);
  }
  anatomy::eye(e,j,.175f*r,rgb(build.iris),h.fine,h.blink,.64f,.68f);
 }
}
void extra(const Body &b){
 const Build &q=b.q;
 // A shoulder of small feathers covers the wrist of a closed wing.
 if(b.near&&b.s<.4f)for(int j=-1;j<=1;j+=2)
  oval(b.at(.20f*q.len,j*.84f*q.wide,-.04f*q.deep),{.48f*q.len,.42f*q.wide*(1-b.s),.68f*q.deep},covert,b.fine?8:6);
 if(!b.fine)return;
 // White hackles of uneven length lie over the brown of the breast and back.
 constexpr int n=13;
 for(int i=0;i<n;i++){
  const float a=(i+.5f)*TAU/n,w=.5f*TAU/n,tip=i%3==1?.76f:.84f,girth=i%3==1?.83f:.78f;
  auto on=[&](float x,float t,float g){return b.at(x*q.len,cos1(t)*q.wide*g,sin1(t)*q.deep*g);};
  surface(on(1.10f,a+w,.66f),on(1.10f,a-w,.66f),on(tip,a,girth),cap*.98f);
 }
}
constexpr Kind kind={build,coat,bill,feather,cover,below,tail,face,extra};
}
