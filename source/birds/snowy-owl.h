// Snowy owl: white with faint bars, yellow eyes.
// What each part means is in avian.h.
namespace avian::snowyOwl {
constexpr Build build={
 .38f,.235f,.235f, // len, wide, deep
 .02f,.245f, // neck, head
 1.16f,.43f,.05f,.25f, // span, chord, point, slot
 .27f,.42f, // tail, fan
 1.12f,.11f,.58f, // sits, leg, beat
 .10f,.042f,1.1f, // bill, high, droop
 2.9f, // wingbeats in a second
 0xf4f7fb,0xffffff,0xf8fafd,0xeef2f7,0xe3e9f0, // back, belly, cap, covert, quill
 0xf8fbff,0xf1f4f8,0x2b2f38,0xf0eee8,0xffc425, // under, rear, beak, foot, iris
 .72f,false,0,-.10f,0,true,false,.12f,.030f}; // flat, spike, strap, step, hover, trousers, web, claw, shank
const V back=rgb(build.back),belly=rgb(build.belly),cap=rgb(build.cap),covert=rgb(build.covert),
 quill=rgb(build.quill),under=rgb(build.under),rear=rgb(build.rear),beak=rgb(build.beak);
V coat(int part,float z,bool fine){
 if(fine&&part<7&&((part+int(3*z+9))&1)&&z>-.75f)return rgb(0xdfe5ec);
 return z>-.05f?part>7?cap:back:belly;
}
V bill(float u,float z){return beak;}
V feather(int i,float u,bool primary){return i&1?quill*.86f:quill;}
V cover(int band,int i,bool hand){return band&&i&1?rgb(0xc4ccd6):covert;}
V below(Part part,V top){return part==Coverts?under:part==Fingers?mix(under,top,.55f):mix(under,top,.35f);}
V tail(int i){return i&1?rgb(0xd4dae2):rear;}
void face(const Head &h){
 const float r=h.r;
 for(int j=-1;j<=1;j+=2){
  // Two dished feather fans turn the eyes forward.
  V disc=h.at(.50f,.42f*j,-.04f);
  if(h.near)oval(disc-axisX*(.05f*r),{.36f*r,.60f*r,.74f*r},rgb(0xd5dce4),8);
  oval(disc,{.38f*r,.545f*r,.68f*r},rgb(0xffffff),8);
  anatomy::eye(h.at(.83f,.36f*j,.10f),j,.17f*r,rgb(build.iris),h.fine,h.blink,.60f,.16f);
 }
}
constexpr Kind kind={build,coat,bill,feather,cover,below,tail,face,nullptr};
}
