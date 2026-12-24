// Hummingbird: hangs upright from fast, narrow wings.
// What each part means is in avian.h.
namespace avian::hummingbird {
constexpr Build build={
 .30f,.135f,.145f, // len, wide, deep
 .05f,.142f, // neck, head
 .66f,.17f,1,0, // span, chord, point, slot
 .24f,.42f, // tail, fan
 .80f,.05f,1.10f, // sits, leg, beat
 .46f,.016f,.10f, // bill, high, droop
 15.f, // wingbeats in a second
 0x0f9a6c,0xd9ded8,0x13a572,0x17946a,0x3b3a44, // back, belly, cap, covert, quill
 0x54525c,0x176a50,0x14161c,0x2c2a2c,0x1d1a1c, // under, rear, beak, foot, iris
 .72f,true,0,-.10f,.72f,false,false,.05f,.020f}; // flat, spike, strap, step, hover, trousers, web, claw, shank
const V back=rgb(build.back),belly=rgb(build.belly),cap=rgb(build.cap),covert=rgb(build.covert),
 quill=rgb(build.quill),under=rgb(build.under),rear=rgb(build.rear),beak=rgb(build.beak);
V coat(int part,float z,bool fine){
 return part>6&&z<-.05f?rgb(0xe8175c):z>-.1f?part>7?cap:back:belly;
}
V bill(float u,float z){return beak;}
V feather(int i,float u,bool primary){return i&1?quill*1.3f:quill;}
V cover(int band,int i,bool hand){return covert*(band?1.2f:1.f);}
V below(Part part,V top){return part==Coverts?under:part==Fingers?mix(under,top,.55f):mix(under,top,.35f);}
V tail(int i){return i&1?rear*.92f:rear;}
void face(const Head &h){
 const float r=h.r;
 for(int j=-1;j<=1;j+=2){
  V e=h.at(.36f,.86f*j,.20f);
  anatomy::eye(e,j,.17f*r,rgb(build.iris),h.fine,h.blink,.66f,.84f);
 }
}
constexpr Kind kind={build,coat,bill,feather,cover,below,tail,face,nullptr};
}
