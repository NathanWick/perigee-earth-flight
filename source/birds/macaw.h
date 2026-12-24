// Scarlet macaw: a long red tail edged in sky blue, and wings in bands of
// scarlet, yellow and blue. What each part means is in avian.h.
namespace avian::macaw {
constexpr Build build={
 .38f,.150f,.162f, // len, wide, deep
 .065f,.158f, // neck, head
 1.14f,.33f,.55f,.22f, // span, chord, point, slot
 1.14f,.17f, // tail, fan
 .98f,.08f,.60f, // sits, leg, beat
 .200f,.106f,2.4f, // bill, high, droop
 4.2f, // wingbeats in a second
 0xd81f1b,0xe32a20,0xe32a20,0xd81f1b,0x1c63d2, // back, belly, cap, covert, quill
 0xcf482c,0xdc2520,0xf3e7d0,0x4a4648,0xf6e27a, // under, rear, beak, foot, iris
 .66f,false,.055f,-.56f,0,false,false,.10f,.020f}; // flat, spike, strap, step, hover, trousers, web, claw, shank
const V back=rgb(build.back),belly=rgb(build.belly),cap=rgb(build.cap),covert=rgb(build.covert),
 quill=rgb(build.quill),under=rgb(build.under),rear=rgb(build.rear),beak=rgb(build.beak),
 sky=rgb(0x4fa9ea),yellow=rgb(0xf8c62a),green=rgb(0x2f8f4c),skin=rgb(0xfff3ea);
V coat(int part,float z,bool fine){
 // Bare white skin runs from the bill to just behind the eye. The crown and
 // the chin stay red.
 if(part>10)return z<.5f&&z>-.85f?skin:cap;
 if(part>7)return cap;
 // The rump is sky blue above and under the root of the tail.
 return part<2||(part==2&&z>.5f)?sky:back;
}
V bill(float u,float z){return z<-.35f||u>.8f?rgb(0x2a262a):beak;}
V feather(int i,float u,bool primary){return primary?i&1?quill*1.1f:quill:i&1?rgb(0x2a78e0):rgb(0x1f66d4);}
V cover(int band,int i,bool hand){
 // Yellow fills the arm, greens at the wrist, and gives way to blue.
 const int wrist=crowdLOD>1?2:crowdLOD?3:4;
 if(band)return !hand?yellow:i==wrist?green:rgb(0x2a78e0);
 return hand&&i>wrist?rgb(0x1f66d4):covert;
}
// Seen from below the quills are a dull red gold, never blue.
V below(Part part,V top){
 return part==Coverts?rgb(0xdd2f22):part==Arm?rgb(0xdd7434):part==Tail?mix(rgb(0xc8452b),top,.12f):mix(under,top,.06f);
}
// Long red feathers in the middle, short blue ones at the sides.
V tail(int i){
 const int last=crowdLOD?3:6;
 if(crowdLOD>1)return rear;
 return i==0||i==last?sky:!crowdLOD&&(i==1||i==5)?rgb(0x2a78e0):i&1?rear:rear*.88f;
}
void face(const Head &h){
 const float r=h.r;
 // Fill the nape, so the crown runs into the neck in one round line.
 if(h.near)oval(h.at(-.42f,0,-.04f),{.60f*r,.90f*r,.97f*r},cap,h.fine?9:6);
 for(int j=-1;j<=1;j+=2){
  // Rows of tiny red feathers cross the cheek, bent around the skull.
  if(h.fine)for(int i=0;i<3;i++){
   const float c=-.10f-.17f*i,t=.022f*r*h.k;
   auto on=[&](float a,float round){return h.at(a,j*(root(round*round-c*c)+.005f),c);};
   V m=on(.38f,.90f);
   rod(on(.08f,.985f),m,t*.5f,t,rgb(0xc9302a),4);rod(m,on(.64f,.69f),t,t*.5f,rgb(0xc9302a),4);
  }
  // Red feathers round off the back corners of the bare skin.
  if(h.fine)for(int i=0;i<2;i++){
   const float t=i?-1:1;
   auto on=[&](float a,float turn){const float w=1.035f-.30f*a;return h.at(a,j*w*cos1(turn),w*sin1(turn));};
   V p=on(-.01f,i?-TAU/6:TAU/12),q=on(i?.24f:.20f,i?-TAU/6:TAU/12),v=on(-.01f,i?-TAU/11:TAU/40);
   if(t*j<0)surface(p,v,q,cap);else surface(p,q,v,cap);
  }
  anatomy::eye(h.at(.33f,.795f*j,.20f),j,.165f*r,rgb(build.iris),h.fine,h.blink,.72f,.84f);
 }
}
// A closed wing shows its bands too: scarlet shoulder, yellow, then blue.
void extra(const Body &b){
 const float shut=1-b.s/.3f,a=b.q.len,w=b.q.wide,z=b.q.deep;
 // Far away the rig keeps only an even number of tail feathers. One more in
 // the middle closes the fork.
 if(crowdLOD){
  const float end=-1.02f*a-b.q.tail,h=.18f*z,t=b.q.strap*1.2f;
  V p=b.at(-.8f*a,0,h),q=b.at(.6f*end,t,h),r=b.at(.6f*end,-t,h),e=b.at(end,0,h);
  surface(p,q,r,rear);surface(r,q,e,rear);
  p=p-axisZ*.02f;e=e-axisZ*.02f;
  surface(p,r,q,rgb(0xc8452b));surface(r,e,q,rgb(0xc8452b));
 }
 if(shut<=0)return;
 for(int j=-1;j<=1;j+=2){
  // The outside of the folded wing at this place, each row a hair above the last.
  auto on=[&](float x,float c,int lift){
   const float shell=.80f+.30f*root(mx(0,1-sq((x+.10f)/.86f)-sq((c-.10f)/.60f)));
   const float body=root(mx(.05f,1-sq(x/1.25f)-sq(c/1.15f)));
   return b.at(x*a,j*(w*mx(shell,body)+.040f+.008f*lift),c*z);
  };
  auto patch=[&](V p,V q,V r,V c){if(dot(cross(q-p,r-p),axisY)*j<0)surface(p,r,q,c);else surface(p,q,r,c);};
  for(int row=0;row<3;row++)for(int i=0;i<5;i++){
   // The shoulder sinks into the breast.
   const int root=row>1?-2:row;
   // Each row steps back as it climbs, so the bands lie aslant.
   const float c=-.24f+.23f*i,x=(row>1?.58f:row?.17f:-.14f)-.05f*i,len=(row>1?.54f:row?.42f:.66f)*shut,sag=.10f*len/.4f;
   const V hue=row>1?covert:row?yellow:i&1?rgb(0x2a78e0):rgb(0x1f66d4);
   V u=on(x,c+.14f,root),v=on(x,c-.14f,root),m=on(x-.72f*len,c+.13f-sag,row),n=on(x-.72f*len,c-.13f-sag,row),tip=on(x-len,c-sag,row);
   patch(u,v,m,hue);patch(v,n,m,hue);patch(m,n,tip,row==1?green:hue);
  }
 }
}
constexpr Kind kind={build,coat,bill,feather,cover,below,tail,face,extra};
}
