// Barn owl: heart-shaped face, soft round wings.
// What each part means is in avian.h.
namespace avian::barnOwl {
constexpr Build build={
 .36f,.235f,.235f, // len, wide, deep
 .02f,.245f, // neck, head
 1.12f,.42f,.0f,.10f, // span, chord, point, slot
 .26f,.42f, // tail, fan
 1.18f,.15f,.62f, // sits, leg, beat
 .10f,.040f,1.1f, // bill, high, droop
 3.3f, // wingbeats in a second
 0xc98d4f,0xfff4de,0xc98d4f,0xc48a50,0xd9a86a, // back, belly, cap, covert, quill
 0xfff3df,0xd8a769,0xf1d9b4,0xd9b98c,0x2c1a14, // under, rear, beak, foot, iris
 .72f,false,0,-.10f,0,true,false,.12f,.030f}; // flat, spike, strap, step, hover, trousers, web, claw, shank
const V back=rgb(build.back),belly=rgb(build.belly),cap=rgb(build.cap),covert=rgb(build.covert),
 quill=rgb(build.quill),under=rgb(build.under),rear=rgb(build.rear),beak=rgb(build.beak);
V coat(int part,float z,bool fine){
 return part>=8?z>.1f?cap:belly:z>-.05f?back:belly;
}
V bill(float u,float z){return beak;}
V feather(int i,float u,bool primary){return i&1?quill*.86f:quill;}
V cover(int band,int i,bool hand){return (i+band)&1?covert:mix(covert,rgb(0x8f8b8c),.35f);}
V below(Part part,V top){return part==Coverts?under:part==Fingers?mix(under,top,.55f):mix(under,top,.35f);}
V tail(int i){return i&1?rear*.92f:rear;}
void face(const Head &h){
 const float r=h.r;
 for(int j=-1;j<=1;j+=2){
  // Two dished feather fans turn the eyes forward.
  V disc=h.at(.50f,.42f*j,-.04f);
  if(h.near)oval(disc-axisX*(.05f*r),{.36f*r,.60f*r,.74f*r},rgb(0x9c6334),8);
  oval(disc,{.38f*r,.545f*r,.68f*r},rgb(0xfff7e8),8);
  anatomy::eye(h.at(.83f,.36f*j,.10f),j,.135f*r,rgb(build.iris),h.fine,h.blink,.86f,.16f);
 }
}
constexpr Kind kind={build,coat,bill,feather,cover,below,tail,face,nullptr};
}
