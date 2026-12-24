// Toucan: a great bill, a white bib, short round wings.
// What each part means is in avian.h.
namespace avian::toucan {
constexpr Build build={
 .38f,.175f,.185f, // len, wide, deep
 .07f,.165f, // neck, head
 .74f,.30f,.0f,.20f, // span, chord, point, slot
 .42f,.24f, // tail, fan
 .92f,.10f,.70f, // sits, leg, beat
 .52f,.105f,.62f, // bill, high, droop
 5.2f, // wingbeats in a second
 0x141a24,0x151b26,0x141a24,0x18202c,0x11161f, // back, belly, cap, covert, quill
 0x2a303a,0x141a24,0xff9c1a,0x4f86b8,0x2a3550, // under, rear, beak, foot, iris
 .5f,false,0,-.10f,0,false,false,.11f,.020f}; // flat, spike, strap, step, hover, trousers, web, claw, shank
const V back=rgb(build.back),belly=rgb(build.belly),cap=rgb(build.cap),covert=rgb(build.covert),
 quill=rgb(build.quill),under=rgb(build.under),rear=rgb(build.rear),beak=rgb(build.beak);
V coat(int part,float z,bool fine){
 return part>=6&&z<.25f?part==6&&z<-.2f?rgb(0xe5462c):rgb(0xfff2c8):back;
}
V bill(float u,float z){return u>.86f?anatomy::ink:z>.1f?mix(rgb(0xffd23a),beak,sat(u*1.6f)):mix(beak,rgb(0xe8481c),u);}
V feather(int i,float u,bool primary){return i&1?quill*1.3f:quill;}
V cover(int band,int i,bool hand){return covert;}
V below(Part part,V top){return part==Coverts?under:part==Fingers?mix(under,top,.55f):mix(under,top,.35f);}
V tail(int i){return i&1?rear*.92f:rear;}
void face(const Head &h){
 const float r=h.r;
 for(int j=-1;j<=1;j+=2){
  V e=h.at(.36f,.90f*j,.20f);
  if(h.near)oval(e-axisY*(.08f*r*j),{.33f*r,.12f*r,.31f*r},rgb(0x3f9fe0),8);
  anatomy::eye(e,j,.155f*r,rgb(build.iris),h.fine,h.blink,.66f,.84f);
 }
}
constexpr Kind kind={build,coat,bill,feather,cover,below,tail,face,nullptr};
}
