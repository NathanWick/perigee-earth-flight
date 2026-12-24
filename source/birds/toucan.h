// Toco toucan: a great orange bill, a white bib, short round wings.
// What each part means is in avian.h.
namespace avian::toucan {
constexpr Build build={
 .37f,.170f,.182f, // len, wide, deep
 .06f,.168f, // neck, head
 .80f,.33f,.0f,.24f, // span, chord, point, slot
 .36f,.26f, // tail, fan
 .98f,.10f,.78f, // sits, leg, beat
 .56f,.128f,.56f, // bill, high, droop
 5.2f, // wingbeats in a second
 0x171d28,0x171d28,0x171d28,0x202937,0x141a24, // back, belly, cap, covert, quill
 0x343b47,0x171d28,0xffa024,0x5b8fbd,0x4a2b18, // under, rear, beak, foot, iris
 .52f,false,0,-.04f,0,false,false,.10f,.020f,.03f,.62f,0,0,0,.45f,.25f}; // flat, spike, strap, step, hover, trousers, web, claw, shank, soar, tucks, glow, sway, bar, paddle, hold
const V back=rgb(build.back),belly=rgb(build.belly),cap=rgb(build.cap),covert=rgb(build.covert),
 quill=rgb(build.quill),under=rgb(build.under),rear=rgb(build.rear),beak=rgb(build.beak),
 white=rgb(0xfffaea),red=rgb(0xdf3a2a),skin=rgb(0xffa836),blue=rgb(0x2f8fe6);
V coat(int part,float z,bool fine){
 // The bib runs from the cheeks to the breast and narrows at its lower end.
 if(part>5)return z<(part>8?.25f:part>6?.1f:-.5f)?white:back;
 // Red under the root of the tail and white above it, as a toco shows when it flies off.
 if(part<3&&z<-.1f)return red;
 return part<3&&z>.1f?white:back;
}
V bill(float u,float z){
 // The black spot at the tip lies on the upper half and slopes back along the ridge.
 if(u>.95f?z>-.4f:u>.8f&&z>.5f)return anatomy::ink;
 return z>.8f?rgb(0xffc83c):z>.1f?mix(rgb(0xffb92e),beak,u):mix(rgb(0xff8c1e),rgb(0xee5a1c),u);
}
V feather(int i,float u,bool primary){return i&1?quill*1.35f:quill;}
V cover(int band,int i,bool hand){return band?covert:covert*.88f;}
V below(Part part,V top){return part==Coverts?under*.85f:part==Tail?mix(under,top,.6f):mix(under,top,.25f);}
V tail(int i){return i&1?rear*1.2f:rear;}
void face(const Head &h){
 const float r=h.r;
 // Fill the nape, so the crown runs into the neck in one round line.
 if(h.near)oval(h.at(-.42f,0,.02f),{.66f*r,.90f*r,.97f*r},cap,h.fine?9:6);
 // A thin black line parts the bill from the face.
 if(h.near)oval(h.at(.80f,0,-.13f),{.13f*r,build.high*build.flat*1.07f,build.high*1.04f},anatomy::ink,h.fine?9:6);
 for(int j=-1;j<=1;j+=2){
  // A round patch laid on the skin of the head, each one a hair above the last.
  auto patch=[&](float a,float c,float wide,float high,float lift,V hue){
   const int n=h.fine?12:6;
   auto on=[&](float x,float z){const float w=1.05f-.32f*x+lift;return h.at(x,j*root(mx(.01f,w*w-z*z)),z);};
   V m=on(a,c),p=on(a+wide,c);
   for(int i=1;i<=n;i++){
    V q=on(a+wide*cos1(TAU*i/n),c+high*sin1(TAU*i/n));
    if(j>0)surface(m,q,p,hue);else surface(m,p,q,hue);
    p=q;
   }
  };
  // Bare orange skin from the bill to behind the eye, and a blue ring in it.
  patch(.40f,.17f,.45f,.41f,.015f,skin);
  patch(.38f,.20f,.27f,.27f,.04f,blue);
  anatomy::eye(h.at(.38f,.82f*j,.20f),j,.185f*r,rgb(build.iris),h.fine,h.blink,.72f,.84f);
 }
}
void extra(const Body &b){
 if(!b.near)return;
 // A shoulder of small feathers covers the wrist of a closed wing.
 if(b.s<.4f)for(int j=-1;j<=1;j+=2)
  oval(b.at(.22f*b.q.len,j*.84f*b.q.wide,-.02f*b.q.deep),{.46f*b.q.len,.42f*b.q.wide*(1-b.s),.66f*b.q.deep},covert,b.fine?8:6);
 // A thin red line under the bib.
 auto on=[&](float x,float a){return b.at(x*b.q.len,cos1(a)*b.q.wide*1.02f,(.12f+sin1(a)*1.02f)*b.q.deep);};
 for(int i=0;i<4;i++){
  const float u=TAU*(7+i)/12,v=TAU*(8+i)/12;
  surface(on(.33f,u),on(.33f,v),on(.41f,v),red);surface(on(.33f,u),on(.41f,v),on(.41f,u),red);
 }
}
constexpr Kind kind={build,coat,bill,feather,cover,below,tail,face,extra};
}
