// Starling: short tail, pointed wings, a gloss on dark feathers.
// What each part means is in avian.h.
namespace avian::starling {
constexpr Build build={
 .35f,.165f,.165f, // len, wide, deep
 .05f,.140f, // neck, head
 .82f,.27f,.95f,0, // span, chord, point, slot
 .27f,.35f, // tail, fan
 .62f,.13f,.80f, // sits, leg, beat
 .21f,.034f,.12f, // bill, high, droop
 8.5f, // wingbeats in a second
 0x24323f,0x2b2a40,0x1f3b40,0x31424e,0x1a1c24, // back, belly, cap, covert, quill
 0x59504f,0x1d2029,0xf4c042,0xb8674a,0x3a2a24, // under, rear, beak, foot, iris
 .72f,true,0,.06f,0,false,false,.11f,.020f}; // flat, spike, strap, step, hover, trousers, web, claw, shank
const V back=rgb(build.back),belly=rgb(build.belly),cap=rgb(build.cap),covert=rgb(build.covert),
 quill=rgb(build.quill),under=rgb(build.under),rear=rgb(build.rear),beak=rgb(build.beak);
V coat(int part,float z,bool fine){
 const V gloss=mix(rgb(0x2c5a52),rgb(0x4a3166),sat(.5f+.5f*z));
 return part>7?mix(cap,gloss,.3f):(int(part*3+z*7)&3)==1&&fine?mix(gloss,rgb(0xd9cfae),.22f):mix(z<-.1f?belly:back,gloss,.45f);
}
V bill(float u,float z){return beak;}
V feather(int i,float u,bool primary){return i&1?quill*1.3f:quill;}
V cover(int band,int i,bool hand){return covert;}
V below(Part part,V top){return part==Coverts?under:part==Fingers?mix(under,top,.55f):mix(under,top,.35f);}
V tail(int i){return i&1?rear*.92f:rear;}
void face(const Head &h){
 const float r=h.r;
 for(int j=-1;j<=1;j+=2){
  V e=h.at(.36f,.86f*j,.20f);
  anatomy::eye(e,j,.155f*r,rgb(build.iris),h.fine,h.blink,.66f,.84f);
 }
}
constexpr Kind kind={build,coat,bill,feather,cover,below,tail,face,nullptr};
}
