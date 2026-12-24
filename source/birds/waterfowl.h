// Ducks, swans and flamingos on the wing. On the ground and on the water each
// has a shape of its own in the files next to this one. In the air they share
// the body of every other bird, with a long neck in front and legs behind.
// What each part means is in avian.h.
namespace avian{float youth=0;} // How much down a young one still wears, 0 to 1.
namespace avian::flight {
V shadeUnder(Part part,V top){return part==Tail?top*.95f:mix(top,rgb(0xfffaf0),part==Arm?.10f:.22f);}
namespace drake {
constexpr Build build={
 .52f,.250f,.215f, // len, wide, deep
 .30f,.155f, // neck, head
 1.02f,.34f,1.00f,.05f, // span, chord, point, slot
 .20f,.40f, // tail, fan
 .10f,.23f,.78f, // sits, leg, beat
 .20f,.045f,.10f, // bill, high, droop
 6.5f, // wingbeats in a second
 0x8d8174,0xd3d0c8,0x12805a,0x9a9084,0x6d6259, // back, belly, cap, covert, quill
 0xf4efe4,0xb9b2a6,0xe3c83c,0xf08a2c,0x3a261c, // under, rear, beak, foot, iris
 1.7f,false,0,-.10f,0,false,true,.16f,.022f,.10f,.25f,0,0,0,.25f,0,.02f,.28f}; // flat, spike, strap, step, hover, trousers, web, claw, shank, soar, tucks, glow, sway, bar, paddle, hold, trail, draft
const V green=rgb(0x12805a),gloss=rgb(0x2fae7c),white=rgb(0xfbf8ee),chestnut=rgb(0x83442a),grey=rgb(0xd3d0c8),
 mantle=rgb(0x8d8174),stern=rgb(0x20232b),quill=rgb(0x6d6259),blue=rgb(0x2f5fc4);
V coat(int part,float z,bool){
 if(part>8)return z>.4f?gloss:green;
 if(part>7)return white;
 if(part>5)return chestnut;
 return part<1?stern:z>.35f?mantle:grey;
}
V bill(float u,float z){return u>.88f?stern:rgb(0xe3c83c)*(z<0?.86f:1);}
// The blue patch sits on the arm, with a white line on each side of it.
V feather(int i,float u,bool primary){return primary?i&1?quill*1.12f:quill:u>.30f?blue:quill;}
V cover(int band,int i,bool hand){return band&&!hand?white:mix(mantle,grey,band?.35f:.12f);}
V tail(int i){return i&1?mix(rgb(0xb9b2a6),white,.4f):white;}
void face(const Head &h){for(int j=-1;j<=1;j+=2)anatomy::eye(h.at(.42f,.80f*j,.20f),j,.25f*h.r,rgb(0x3a261c),h.near,h.blink,.80f,.80f);}
// The black curls over the tail.
void extra(const Body &b){
 if(!b.near)return;
 for(int j=-1;j<=1;j+=2){
  V p=b.at(-.90f*b.q.len,.02f*j,.30f*b.q.deep);
  for(int i=1;i<=4;i++){
   const float a=2.80f-.95f*(i-1);
   const V q=p+axisX*(.056f*cos1(a))+axisZ*(.056f*sin1(a));
   rod(p,q,.022f*b.k,.018f*b.k,stern,3);p=q;
  }
 }
}
constexpr Kind kind={build,coat,bill,feather,cover,shadeUnder,tail,face,extra};
}
namespace duck {
constexpr Build build=[]{Build b=drake::build;b.back=0xa07a52;b.belly=0xc9a678;b.cap=0x5d432e;b.covert=0xa07a52;b.quill=0x5d432e;b.rear=0xdcbf92;b.beak=0xe88f3a;return b;}();
const V brown=rgb(0xa07a52),dark=rgb(0x5d432e),buff=rgb(0xdcbf92);
V coat(int part,float z,bool){
 if(part>8)return z>.5f?dark:mix(buff,brown,.25f);
 const V c=z>.35f?mix(brown,dark,.40f):mix(brown,buff,.55f);
 return part&1?c:mix(c,z>0?dark:buff,.18f);
}
V bill(float u,float z){return rgb(0xe88f3a)*(z<0?.86f:1);}
V feather(int i,float u,bool primary){return primary?i&1?dark*1.15f:dark:u>.30f?drake::blue:dark;}
V cover(int band,int i,bool hand){return band&&!hand?drake::white:i&1?brown:mix(brown,buff,.22f);}
V tail(int i){return i&1?brown:mix(brown,buff,.6f);}
constexpr Kind kind={build,coat,bill,feather,cover,shadeUnder,tail,drake::face,nullptr};
}
namespace swan {
constexpr Build build={
 .66f,.285f,.250f, // len, wide, deep
 1.02f,.122f, // neck, head
 1.72f,.50f,.45f,.45f, // span, chord, point, slot
 .24f,.45f, // tail, fan
 .05f,.32f,.66f, // sits, leg, beat
 .24f,.050f,.30f, // bill, high, droop
 2.8f, // wingbeats in a second
 0xf8fbff,0xf1f4fa,0xf8f2e6,0xf8fbff,0xeef2f8, // back, belly, cap, covert, quill
 0xf6f8fc,0xf4f7fc,0xff7d1a,0x3b3b42,0x33211b, // under, rear, beak, foot, iris
 1.1f,false,0,-.15f,0,false,true,.19f,.027f,.10f,.35f,.12f,0,0,.25f,0,.05f,.33f}; // flat, spike, strap, step, hover, trousers, web, claw, shank, soar, tucks, glow, sway, bar, paddle, hold, trail, draft
const V white=rgb(0xf8fbff),cream=rgb(0xf8e6c2),down=rgb(0xa99c8e),dark=rgb(0x1f2026),orange=rgb(0xff7d1a);
V plain(){return mix(white,down,youth);}
V coat(int part,float z,bool){return part>8?mix(plain(),cream,.25f*(1-youth)):z<-.5f?plain()*.97f:plain();}
V bill(float u,float z){return u<.22f||u>.93f?dark:mix(orange,rgb(0x77727a),youth)*(z<0?.88f:1);}
V feather(int i,float u,bool primary){return plain()*(i&1?.94f:1);}
V cover(int band,int i,bool hand){return plain()*(band?.97f:1);}
V below(Part part,V top){return top*V{.98f,1.01f,1.05f};}
V tail(int i){return plain()*(i&1?.95f:1);}
void face(const Head &h){
 if(youth<.7f)oval(h.at(1.15f,0,.38f),V{.052f,.040f,.040f}*(1-youth),dark,h.fine?8:6);
 for(int j=-1;j<=1;j+=2){
  if(h.near)rod(h.at(1.25f,.40f*j,0),h.at(.50f,.76f*j,.22f),.030f*h.k,.008f*h.k,dark,5);
  anatomy::eye(h.at(.36f,.78f*j,.28f),j,.27f*h.r,rgb(0x33211b),h.near,h.blink,.72f,.84f);
 }
}
constexpr Kind kind={build,coat,bill,feather,cover,below,tail,face,nullptr};
}
namespace flamingo {
constexpr Build build={
 .36f,.142f,.155f, // len, wide, deep
 .92f,.079f, // neck, head
 1.12f,.36f,.55f,.20f, // span, chord, point, slot
 .11f,.40f, // tail, fan
 .10f,.85f,.62f, // sits, leg, beat
 .19f,.052f,1.25f, // bill, high, droop
 3.6f, // wingbeats in a second
 0xff9492,0xffb0a9,0xfa7a7c,0xfa7a7c,0x2b2429, // back, belly, cap, covert, quill
 0xec5158,0xffb0a9,0xffd3c4,0xf0868a,0xffe07a, // under, rear, beak, foot, iris
 .72f,false,0,-.10f,0,false,true,.11f,.0155f,.08f,.25f,.10f,0,0,.25f,0,.62f,0}; // flat, spike, strap, step, hover, trousers, web, claw, shank, soar, tucks, glow, sway, bar, paddle, hold, trail, draft
const V pink=rgb(0xff9492),blush=rgb(0xffb0a9),rose=rgb(0xfa7a7c),crimson=rgb(0xec5158),black=rgb(0x2b2429),
 bare=rgb(0xffe6da),ivory=rgb(0xffd3c4);
V coat(int part,float z,bool){return part>11?bare:part>7?mix(pink,rose,.3f):z<-.35f?blush:pink;}
V bill(float u,float z){return u>.56f?black:u<.2f?bare:ivory;}
// Every flight feather is black, and the coverts in front of them are red.
V feather(int i,float u,bool primary){return i&1?black*1.25f:black;}
V cover(int band,int i,bool hand){return band?mix(crimson,rose,.55f):crimson;}
V below(Part part,V top){return part==Coverts?mix(crimson,pink,.35f):part==Tail?rose:top;}
V tail(int i){return i&1?blush:pink;}
void face(const Head &h){for(int j=-1;j<=1;j+=2)anatomy::eye(h.at(.34f,.82f*j,.20f),j,.30f*h.r,rgb(0xffe07a),h.near,h.blink,.66f,.80f);}
constexpr Kind kind={build,coat,bill,feather,cover,below,tail,face,nullptr};
}
}
