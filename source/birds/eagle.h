// Bald eagle: broad fingered wings, white head and tail.
// What each part means is in avian.h.
namespace avian::eagle {
constexpr Build build={
 .44f,.165f,.175f, // len, wide, deep
 .10f,.128f, // neck, head
 1.30f,.42f,.12f,1, // span, chord, point, slot
 .40f,.62f, // tail, fan
 .86f,.14f,.55f, // sits, leg, beat
 .17f,.055f,.95f, // bill, high, droop
 2.7f, // wingbeats in a second
 0x4a3020,0x3d271b,0xfff6e2,0x5b3d28,0x2b1f1a, // back, belly, cap, covert, quill
 0x6b5140,0xfff3d8,0xf6b02a,0xf0ae35,0xf7c23c, // under, rear, beak, foot, iris
 .72f,false,0,-.10f,0,true,false,.15f,.030f}; // flat, spike, strap, step, hover, trousers, web, claw, shank
const V back=rgb(build.back),belly=rgb(build.belly),cap=rgb(build.cap),covert=rgb(build.covert),
 quill=rgb(build.quill),under=rgb(build.under),rear=rgb(build.rear),beak=rgb(build.beak);
V coat(int part,float z,bool fine){
 return part>7?cap:z<-.2f?belly:part%2?back:back*1.16f;
}
V bill(float u,float z){return u>.88f?mix(beak,anatomy::ink,.45f):beak;}
V feather(int i,float u,bool primary){return i&1?quill*1.35f:quill;}
V cover(int band,int i,bool hand){return band?covert*1.18f:covert;}
V below(Part part,V top){return part==Coverts?under:part==Fingers?mix(under,top,.55f):mix(under,top,.35f);}
V tail(int i){return i&1?rear*.92f:rear;}
void face(const Head &h){
 const float r=h.r;
 for(int j=-1;j<=1;j+=2){
  V e=h.at(.36f,.86f*j,.20f);
  if(h.near)rod(e+axisZ*(.13f*r)-axisX*(.22f*r),e+axisZ*(.07f*r)+axisX*(.30f*r),.075f*r*h.k,.035f*r*h.k,cap*.93f,5);
  anatomy::eye(e,j,.15f*r,rgb(build.iris),h.fine,h.blink,.66f,.84f);
 }
}
constexpr Kind kind={build,coat,bill,feather,cover,below,tail,face,nullptr};
}
