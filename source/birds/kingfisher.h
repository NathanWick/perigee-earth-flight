// Kingfisher: big head, dagger bill, blue over orange.
// What each part means is in avian.h.
namespace avian::kingfisher {
constexpr Build build={
 .33f,.185f,.190f, // len, wide, deep
 .03f,.190f, // neck, head
 .72f,.27f,.35f,0, // span, chord, point, slot
 .20f,.26f, // tail, fan
 .86f,.06f,.80f, // sits, leg, beat
 .42f,.052f,.03f, // bill, high, droop
 7.5f, // wingbeats in a second
 0x0f8fd0,0xff8f2e,0x0b7fbe,0x0b86c4,0x0f5f94, // back, belly, cap, covert, quill
 0xf0a765,0x18a8e6,0x1d2230,0xf2653a,0x20222c, // under, rear, beak, foot, iris
 .72f,true,0,-.10f,0,false,false,.11f,.020f}; // flat, spike, strap, step, hover, trousers, web, claw, shank
const V back=rgb(build.back),belly=rgb(build.belly),cap=rgb(build.cap),covert=rgb(build.covert),
 quill=rgb(build.quill),under=rgb(build.under),rear=rgb(build.rear),beak=rgb(build.beak);
V coat(int part,float z,bool fine){
 const V white=rgb(0xfff8ee);
 return part>8?z>.1f?cap:z>-.45f?belly:white:part>6?z>.35f?cap:white:z>.2f?back:belly;
}
V bill(float u,float z){return z<-.3f?rgb(0xd8553a):beak;}
V feather(int i,float u,bool primary){return i&1?quill*1.18f:quill;}
V cover(int band,int i,bool hand){return band?rgb(0x23b4ee):covert;}
V below(Part part,V top){return part==Coverts?under:part==Fingers?mix(under,top,.55f):mix(under,top,.35f);}
V tail(int i){return i&1?rear*.92f:rear;}
void face(const Head &h){
 const float r=h.r;
 for(int j=-1;j<=1;j+=2){
  V e=h.at(.36f,.86f*j,.20f);
  if(h.near)rod(e+axisX*(.52f*r)-axisZ*(.12f*r)-axisY*(.16f*r*j),e-axisX*(.10f*r),.07f*r*h.k,.12f*r*h.k,anatomy::ink,5);
  anatomy::eye(e,j,.155f*r,rgb(build.iris),h.fine,h.blink,.66f,.84f);
 }
}
constexpr Kind kind={build,coat,bill,feather,cover,below,tail,face,nullptr};
}
