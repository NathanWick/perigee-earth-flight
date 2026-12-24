// Puffin: a painted bill, stiff wings and webbed feet.
// What each part means is in avian.h.
namespace avian::puffin {
constexpr Build build={
 .38f,.205f,.215f, // len, wide, deep
 .03f,.180f, // neck, head
 .70f,.21f,.85f,0, // span, chord, point, slot
 .15f,.35f, // tail, fan
 1.18f,.09f,.80f, // sits, leg, beat
 .20f,.125f,.55f, // bill, high, droop
 8.f, // wingbeats in a second
 0x1b1f2b,0xfffaf0,0x1b1f2b,0x1d2230,0x171a24, // back, belly, cap, covert, quill
 0x8a8a90,0x181b25,0xff7a28,0xff7d30,0x37333a, // under, rear, beak, foot, iris
 .36f,false,0,-.10f,0,false,true,.11f,.020f}; // flat, spike, strap, step, hover, trousers, web, claw, shank
const V back=rgb(build.back),belly=rgb(build.belly),cap=rgb(build.cap),covert=rgb(build.covert),
 quill=rgb(build.quill),under=rgb(build.under),rear=rgb(build.rear),beak=rgb(build.beak);
V coat(int part,float z,bool fine){
 return part>8?z>.45f?back:rgb(0xf3f0ec):part>6?back:z>.05f?back:belly;
}
V bill(float u,float z){return u<.42f?rgb(0x5d6f8c):u<.62f?rgb(0xffd45c):beak;}
V feather(int i,float u,bool primary){return primary?i&1?quill*1.3f:quill:i&1?quill*1.4f:quill*1.2f;}
V cover(int band,int i,bool hand){return covert;}
V below(Part part,V top){return part==Coverts?rgb(0x9a9aa0):part==Fingers?under:mix(under,top,.35f);}
V tail(int i){return i&1?rear*.92f:rear;}
void face(const Head &h){
 const float r=h.r;
 for(int j=-1;j<=1;j+=2){
  V e=h.at(.36f,.90f*j,.20f);
  if(h.near){
   rod(e-axisZ*(.02f*r),e-axisX*(.62f*r)-axisZ*(.18f*r)-axisY*(.10f*r*j),.035f*r*h.k,.01f*r*h.k,rgb(0x4a4c58),4);
   oval(e+axisX*(.06f*r),{.17f*r,.05f*r,.17f*r},rgb(0xe2522e),6);
  }
  anatomy::eye(e,j,.155f*r,rgb(build.iris),h.fine,h.blink,.66f,.84f);
 }
}
constexpr Kind kind={build,coat,bill,feather,cover,below,tail,face,nullptr};
}
