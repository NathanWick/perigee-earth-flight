// Scarlet macaw: a long stepped tail and wings in three colours.
// What each part means is in avian.h.
namespace avian::macaw {
constexpr Build build={
 .40f,.155f,.170f, // len, wide, deep
 .05f,.150f, // neck, head
 1.00f,.31f,.55f,.25f, // span, chord, point, slot
 1.05f,.20f, // tail, fan
 1.02f,.08f,.70f, // sits, leg, beat
 .17f,.095f,1.75f, // bill, high, droop
 4.6f, // wingbeats in a second
 0xd81f1b,0xe32a20,0xe32a20,0xd81f1b,0x1c63d2, // back, belly, cap, covert, quill
 0xc8452b,0xcf2320,0xf3e7d0,0x4a4648,0xf6e27a, // under, rear, beak, foot, iris
 .62f,false,.055f,-.52f,0,false,false,.11f,.020f}; // flat, spike, strap, step, hover, trousers, web, claw, shank
const V back=rgb(build.back),belly=rgb(build.belly),cap=rgb(build.cap),covert=rgb(build.covert),
 quill=rgb(build.quill),under=rgb(build.under),rear=rgb(build.rear),beak=rgb(build.beak);
V coat(int part,float z,bool fine){
 return part>7?cap:part<3?mix(back,rgb(0x2f6fd8),.45f):back;
}
V bill(float u,float z){return z<-.35f||u>.8f?rgb(0x2a262a):beak;}
V feather(int i,float u,bool primary){return primary?i&1?quill*1.1f:quill:i&1?rgb(0x2a78e0):rgb(0x1f66d4);}
V cover(int band,int i,bool hand){return band?hand?rgb(0x2f8a4a):rgb(0xf4c22c):covert;}
V below(Part part,V top){return part==Coverts?rgb(0xd13a28):part==Arm?rgb(0xd8a13a):part==Tail?rgb(0xc8452b):mix(under,top,.55f);}
V tail(int i){return i&1?rgb(0x1f5fd0):rear;}
void face(const Head &h){
 const float r=h.r;
 for(int j=-1;j<=1;j+=2){
  V e=h.at(.36f,.90f*j,.20f);
  if(h.near){
   oval(e+axisX*(.10f*r)-axisZ*(.20f*r)-axisY*(.09f*r*j),{.44f*r,.12f*r,.44f*r},rgb(0xfff3ea),8);
   if(h.fine)for(int i=0;i<3;i++){V v=e+axisX*(.30f*r)-axisZ*((.18f+.17f*i)*r)+axisY*(.02f*r*j);rod(v,v-axisX*(.52f*r),.022f*r*h.k,.012f*r*h.k,rgb(0xc9302a),4);}
  }
  anatomy::eye(e,j,.155f*r,rgb(build.iris),h.fine,h.blink,.66f,.84f);
 }
}
constexpr Kind kind={build,coat,bill,feather,cover,below,tail,face,nullptr};
}
