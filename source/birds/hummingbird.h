// Ruby-throated hummingbird: hangs upright in the air with a level head. The
// wings swing fore and aft in a flat figure of eight, too fast to see whole.
// What each part means is in avian.h.
namespace avian {
void sheet(V a,V b,V c,V over,V top,V below);
}
namespace avian::hummingbird {
// The shared wing beats up and down, so its span and chord are almost nothing
// and it stays inside the body. The open wing is drawn by extra() below.
constexpr Build build={
 .30f,.130f,.140f, // len, wide, deep
 .045f,.140f, // neck, head
 .03f,.03f,1,0, // span, chord, point, slot
 .22f,.40f, // tail, fan
 .66f,.066f,0, // sits, leg, beat
 .42f,.018f,.10f, // bill, high, droop
 13.f, // wingbeats in a second
 0x1f8f55,0xe4e3d8,0x2a9c58,0x4b4a55,0x3d3b46, // back, belly, cap, covert, quill
 0x77747e,0x1c7a50,0x1b1a20,0x3a3034,0x1d1512, // under, rear, beak, foot, iris
 .80f,true,0,.26f,.86f,false,false,.042f,.011f,0,.42f}; // flat, spike, strap, step, hover, trousers, web, claw, shank, soar, tucks
const V back=rgb(build.back),belly=rgb(build.belly),cap=rgb(build.cap),covert=rgb(build.covert),
 quill=rgb(build.quill),under=rgb(build.under),rear=rgb(build.rear),beak=rgb(build.beak);
const V ruby=rgb(0xc8102e),ember=rgb(0xff5a3c),mask=rgb(0x1d2a26),white=rgb(0xf4f2e8),
 gold=rgb(0xa6e05a),teal=rgb(0x1fc39a),flank=rgb(0x9db08e);
// The ruby of the throat reaches up to the cheek and ends at a white collar.
// The sides of the breast are washed with green.
V coat(int part,float z,bool fine){
 if(part>7){
  if(z>-.1f)return cap*(part&1?1.04f:1.f);
  return part==8&&z>-.5f?white:ruby;
 }
 if(z>-.1f)return back*(part&1?1.05f:1.f);
 if(part==7)return white;
 return z>-.5f&&part>1?flank:belly;
}
V bill(float u,float z){return beak;}
V feather(int i,float u,bool primary){return i&1?quill*1.16f:quill;}
V cover(int band,int i,bool hand){return covert;}
V below(Part part,V top){return part==Tail?mix(top,under,.25f):under;}
// The male has a forked tail: dusky outside, green in the middle.
V tail(int i){return i>1&&i<5?i&1?rear:rear*.88f:i&1?quill*1.1f:quill*.9f;}
// One feather that shines like metal. It lights up when the sun and the eye
// that looks at it are on its side, so the glitter runs over a turning bird.
void spangle(V p,V out,V fore,float size,V dull,V bright){
 const V side=norm(cross(out,fore))*(size*.55f*root(dot(fore,fore)));
 const V half=norm(norm((eye-modelTile)-p)+sun);
 const float gleam=sq(sat(dot(norm(out),half)*1.25f-.25f));
 surface(p+fore*(size*.5f)+side,p-fore*(size*.5f),p+fore*(size*.5f)-side,mix(dull,bright,gleam));
}
// A flat mark on the left or right cheek, turned to face outward.
void mark(V a,V b,V c,int j,V color){
 if(dot(cross(b-a,c-a),axisY)*j<0)surface(a,c,b,color);else surface(a,b,c,color);
}
// The skin has twelve flat sides. How far out it is at this angle.
float facet(float t){const float m=t*(6/PI);return .966f/cos1((m-fl(m)-.5f)*(PI/6));}
void face(const Head &h){
 const float r=h.r;
 // The front of the head swings aside when the bird looks round.
 auto on=[&](float a,float b,float c){return h.at(a,b,c)+axisY*(.32f*headTurn*mx(0,a));};
 // Rounds off the nape where the skull meets the narrow neck.
 if(h.near)oval(h.at(-.42f,0,.04f),{.72f*r,.94f*r,.93f*r},cap,h.fine?7:5);
 if(h.fine)for(int row=0;row<3;row++)for(int i=0;i<6;i++){
  // Scales of the throat, each row set between the last one's.
  const float a=.10f+.23f*row,t=PI*(1.5f+.12f*(i-2.75f+.5f*(row&1))),round=(1.02f-.30f*a-.9f*sq(mx(0,a-.4f)))*facet(t)+.012f,b=cos1(t),c=sin1(t);
  const V out=axisY*b+axisZ*c;
  spangle(on(a,round*b,round*c),out+axisX*(.4f*a),axisX-out*(.10f+.84f*a),.032f,ruby*.84f,ember);
 }
 for(int j=-1;j<=1;j+=2){
  if(h.near){
   // A thin black strap runs from the bill under the eye, over the ruby.
   constexpr float along[]={-.06f,.40f,.74f},girth[]={1.03f,.93f,.63f},low[]={-.03f,-.17f,-.13f};
   for(int i=0;i<2;i++){
    const V a=on(along[i],girth[i]*j,.01f),b=on(along[i+1],girth[i+1]*j,.01f);
    const V c=on(along[i],(girth[i]+.27f*low[i])*j,low[i]),d=on(along[i+1],(girth[i+1]+.27f*low[i+1])*j,low[i+1]);
    mark(a,b,d,j,mask);mark(a,d,c,j,mask);
   }
   // The small white spot behind the eye.
   mark(on(.23f,.97f*j,.24f),on(.23f,1.01f*j,.07f),on(.03f,1.05f*j,.13f),j,white);
  }
  anatomy::eye(on(.45f,.75f*j,.15f),j,.20f*r,rgb(build.iris),h.fine,h.blink,.70f,.78f);
 }
}
// One wing as a flat blade that turns over at each end of its stroke. x runs
// from the shoulder to the tip, y from the leading edge back, h off the blade.
struct Blade{
 V root,fore,side,top,rest;float phase,s,k;int j;
 // The tip bends behind the arm, as it does on a wing that beats this fast.
 V dir(float x)const{
  const float p=phase-.40f*x,a=.10f+1.02f*sin1(p)*s,rise=.20f+.19f*sin1(2*p);
  return norm(mix(rest,(side*(j*cos1(a))+fore*sin1(a))*cos1(rise)+top*sin1(rise),s))*k;
 }
 // The trailing edge follows the stroke, and hangs down where it reverses.
 V trail()const{
  const float p=phase-.25f,a=.10f+1.02f*sin1(p)*s;
  return norm((fore*cos1(a)-side*(j*sin1(a)))*(-.95f*cos1(p))-top*(.42f+.2f*sq(sin1(p))))*k;
 }
};
constexpr float span=.70f,chord=.20f;
void wing(const Body &b,const Blade &w,bool ghost){
 const V aft=w.trail(),over=norm(cross(w.dir(.5f),aft));
 const float size=mix(.35f,1,b.s);
 // The leading edge curves back toward the tip like a scythe.
 auto at=[&](float x,float y,float h){
  return w.root+w.dir(x)*(span*size*x)+aft*(chord*size*(y+.34f*x*x*x))+over*(h*b.k);
 };
 // Seen from far away or in a blur a wing is a few slim blades.
 if(ghost||!b.near){
  constexpr float tip[]={1,.90f,.74f},deep[]={.08f,.42f,.80f};
  for(int i=0;i<3;i++){
   const float x=tip[i],wide=ghost?.17f:.24f;
   const V c=i&1?quill*1.16f:quill;
   sheet(at(.10f*i*.5f,.10f+.2f*i,0),at(x*.62f,deep[i]*.8f-wide,0),at(x,deep[i],0),over,c,under);
   sheet(at(.10f*i*.5f,.10f+.2f*i,0),at(x*.62f,deep[i]*.8f+wide,0),at(x,deep[i],0),over,c,under);
  }
  return;
 }
 // Ten long feathers of the hand and a few short ones of the arm. The arm
 // itself is very short, so all of them start close to the body.
 const int n=b.fine?10:6;
 for(int i=0;i<n;i++){
  const float u=float(i)/(n-1),x0=.04f+.34f*u,y0=.30f-.18f*u,x1=.24f+.76f*root(u)*(.62f+.38f*u);
  const float y1=1.02f-.98f*u*u*(.55f+.45f*u),h=.0022f*i;
  const float dx=(x1-x0)*span,dy=(y1-y0)*chord,l=1/root(dx*dx+dy*dy),wide=(b.fine?.027f:.044f)*(1-.25f*u);
  const float ax=-dy*l*wide/span,ay=dx*l*wide/chord;
  auto on=[&](float t,float q){return at(mix(x0,x1,t)+ax*q,mix(y0,y1,t)+ay*q,h);};
  const V c=i&1?quill*1.22f:quill,low=mix(under,c,.35f);
  const V p=on(0,-.6f),q=on(0,.6f),r=on(.62f,-1),t=on(.62f,1),e=on(1,0);
  sheet(p,q,t,over,c,low);sheet(p,t,r,over,c,low);
  if(!b.fine){sheet(r,t,e,over,c,low);continue;}
  const V m=on(.91f,-.62f),o=on(.91f,.62f);
  sheet(r,t,o,over,c,low);sheet(r,o,m,over,c,low);sheet(m,o,e,over,c,low);
 }
 // Small green feathers cover the arm on top, grey ones below.
 V a0=at(0,-.05f,0),b0=at(0,.42f,.014f);
 for(int i=1;i<4;i++){
  const float x=.15f*i;
  const V a1=at(x,-.04f,0),b1=at(x,.44f-.11f*i,.024f),low=at(x,.40f-.11f*i,-.008f),low0=at(x-.15f,.51f-.11f*i,-.008f);
  const V c=i&1?back:mix(back,teal,.25f);
  sheet(a0,b0,b1,over,c,under);sheet(a0,b1,a1,over,c,under);
  sheet(a0,low0,low,over,c,under);sheet(a0,low,a1,over,c,under);
  a0=a1;b0=b1;
 }
 rod(at(0,-.02f,0),at(.42f,0,0),.015f*b.k,.009f*b.k,mix(back,quill,.4f),5);
 rod(at(.42f,0,0),at(.92f,.03f,0),.009f*b.k,.002f*b.k,quill,4);
}
void extra(const Body &b){
 const Build &q=b.q;
 for(int j=-1;j<=1&&b.s>.04f;j+=2){
  // The stroke is level with the ground however steep the body hangs.
  const V level=norm(cross(axisY,V{0,0,1}))*b.k,top=norm(cross(level,axisY))*b.k;
  const V fore=level*.97f-top*.24f,up=top*.97f+level*.24f;
  Blade w{b.at(.44f*q.len,j*.74f*q.wide,.30f*q.deep),fore,axisY,up,axisX*-1.f,b.phase,b.s,b.k,j};
  wing(b,w,false);
  if(shadowPass||b.s<.7f)continue;
  // Two pale wings hang behind the real one, where the eye still sees it.
  // The haze shines through them, more through the older one.
  const float clear=fade;
  for(int i=1;i<=(b.near?2:1);i++){
   w.phase=b.phase-.55f*i;fade=mix(clear,1,.30f+.22f*i);
   wing(b,w,true);
  }
  fade=clear;
 }
 // The shoulder of a closed wing.
 if(b.near&&b.s<.5f)for(int j=-1;j<=1;j+=2)
  oval(b.at(.34f*q.len,j*.80f*q.wide,.10f*q.deep),{.44f*q.len,.36f*q.wide*(1-b.s),.62f*q.deep*(1-b.s)},back,b.fine?8:6);
 // White down on the lower belly, which the thighs sink into.
 if(b.near)oval(b.at(-.14f*q.len,0,-.25f*q.deep),{.68f*q.len,.96f*q.wide,.93f*q.deep},belly,b.fine?7:5);
 if(!b.fine)return;
 // Rows of green and gold scales over the back.
 constexpr float along[]={.05f,.17f,.34f,.52f,.70f,.86f,1},girth[]={.26f,.56f,.86f,1,.99f,.84f,.66f};
 for(int row=0;row<8;row++){
  const float u=.24f+.086f*row;
  int i=0;while(i<5&&along[i+1]<u)i++;
  const float g=mix(girth[i],girth[i+1],(u-along[i])/(along[i+1]-along[i]));
  const float slope=(girth[i+1]-girth[i])*q.deep/((along[i+1]-along[i])*2*q.len);
  for(int n=0;n<5;n++){
   const float t=PI*(.5f+.17f*(n-2.25f+.5f*(row&1))),c=cos1(t),s=sin1(t),r=g*facet(t);
   const V out=axisY*c+axisZ*s;
   spangle(b.at((2*u-1)*q.len,q.wide*r*c,q.deep*(.12f+r*s))+out*.003f,out-axisX*slope,axisX+out*slope,.038f,back*.93f,mix(back,(row+n)%3?gold:teal,.55f));
  }
 }
}
constexpr Kind kind={build,coat,bill,feather,cover,below,tail,face,extra};
}
