#pragma once
#include "grey-wolf.h"
#include "tabby-cat.h"
// Brown hare. A long lean body on folded hind legs with long flat feet, fine
// forelegs, black-tipped ears longer than its head, and amber eyes at the
// sides. It bounds, and never walks foot by foot.
namespace beasts {
// Long spoon-shaped ears, rolled to a tube at the foot. back is the angle they
// lean behind the head's own up, in radians.
void hareEars(const Beast &b,float len,float back,V fur,V rim,V inner,V black){
 const float k=b.k;
 for(int j=-1;j<=1;j+=2){
  const float t=b.idle.twitch(j)*(1-b.rest),lean=back-.12f*t,wide=mix(.20f,.05f,b.rest)+.22f*t;
  const V side0=norm(axisY)*float(j);
  auto way=[&](float a){return norm(axisZ*cos1(a)-axisX*sin1(a)+side0*(k*wide));};
  V p=pos(-.012f,j*.030f,.050f);
  if(b.far){
   const V m=p+way(lean)*(k*len*.76f);
   rod(p,m,k*.018f,k*.028f,fur,3);rod(m,p+way(lean+.05f)*(k*len),k*.027f,0,black,3);continue;
  }
  const int n=b.close?10:5;open(b.close?10:6);
  static constexpr float at[]={0,.12f,.35f,.62f,.82f,.94f,1},half[]={.017f,.020f,.029f,.034f,.028f,.016f,.002f};
  for(int i=0;i<=n;i++){
   const float u=float(i)/n,w=curve(half,at,7,u)*mix(1,len/.25f,.5f);
   const V d=way(lean+.22f*(u-.35f));
   // The hollow looks out to its own side and turns ahead with a twitch.
   V face=norm(axisX)*(.55f+.3f*t)+side0*.80f;face=norm(face-d*dot(face,d));const V side=cross(face,d);
   ring(p,side*k,face*k,w,w*.12f,w*mix(.95f,.35f,sm(0,.5f,u)),{u,0,0,0,0,0});
   for(int e=0;e<=sleeve.sides;e++){const float top=sleeve.at[sleeve.n-1][e].top;if(top>.1f)sleeve.p[sleeve.n-1][e]=sleeve.p[sleeve.n-1][e]-face*(k*w*mix(.48f,.22f,sm(0,.5f,u))*top);}
   if(i<n)p=p+d*(k*len/n);
  }
  stitch([&](const Spot &s){
   V c=mix(fur,rim,.7f*edge(-.45f,.05f,s.top));
   c=mix(c,inner,edge(.15f,.6f,s.top));
   return mix(c,black,edge(.80f,.90f,s.u)*mix(1,.75f,edge(.1f,.6f,s.top)*edge(.98f,.9f,s.u)));
  });
 }
}
// The big folded thigh: a flat swelling from the hip to wherever the knee is
// now. The way to the knee is the one legs() takes.
void hareThigh(const Beast &b,Dye paint){
 const Leg &l=b.plan.hind;const float k=b.k;
 if(foldBody>0||b.far)return;
 for(int j=-1;j<=1;j+=2){
  const Foot f=foot(b.move,-1,j,l.z);const V hip=trunk(b,l.x,l.z)+axisY*(j*l.y),ahead=axisX*(1/k);
  const float stand=mx(.012f,l.r[4]*.55f);
  V sole=pos(l.x+f.reach-.09f*b.brace,j*(l.y*.66f+l.splay+.05f*b.brace),stand+f.lift);
  sole=mix(sole,pos(l.x+.42f*l.middle,j*(l.y+.9f*l.r[0]),stand*.9f),b.rest);
  V bone=norm(norm(norm(hip-sole)*.45f+axisZ*(.55f/k))-ahead*(l.lean*(1-b.rest))+ahead*(f.fold*.95f));
  bone=norm(mix(bone,norm(axisZ*(.35f/k)-ahead),b.rest));
  const V knee=bendAt(hip,sole+bone*(l.cannon*k),l.upper*k,l.middle*k,ahead+axisY*(j*(.10f+.35f*b.rest)/k)+axisZ*(b.rest*.9f/k));
  // Lying, the haunch is one round swelling over the folded leg.
  const V d=mix(knee-hip,axisX*.16f-axisZ*.01f,b.rest),out=axisY*float(j),side=norm(out-d*(dot(out,d)/dot(d,d))),front=norm(cross(side,d))*(j*-1.f);
  static constexpr float U[]={-.42f,-.22f,.05f,.35f,.65f,.90f,1.06f},R[]={.030f,.078f,.100f,.092f,.066f,.042f,.018f},Y[]={-.020f,-.004f,.010f,.016f,.012f,.004f,.0f};
  const int n=b.close?8:6;open(b.close?10:8);
  for(int i=0;i<=n;i++){
   const float t=mix(-.42f,1.06f,float(i)/n),h=curve(R,U,7,t),w=h*mix(.50f,.72f,b.rest);
   ring(hip+d*t+axisZ*(.035f*b.rest)+out*(curve(Y,U,7,t)+.052f*b.rest)-front*(k*.016f*(1-t)),side*(k*j),front*k,w,h,h,{t,l.x-.05f+.1f*t,j*.1f,.40f,0,0});
   const int row=sleeve.n-1;
   for(int e=0;e<=sleeve.sides;e++){V &p=sleeve.p[row][e];p=flush(b,l,hip,p,mix(sm(-.1f,.6f,t),1,b.rest),sleeve.under[row][e]);}
   sleeve.share[row]=(1-sm(.25f,1.f,t))*(1-.5f*b.rest);
  }
  stitch(paint);
 }
}
void draw6(const Call &a){
 // 1 for a leveret, 0 once it has its grown shape. Does are the larger sex.
 const float kit=1-sm(.10f,.34f,a.self.age),heft=mix(a.self.male()?.96f:1.03f,1.06f,kit),still=1-.12f*kit;
 // The rump is the highest and roundest part, the forehand low and light.
 Station body[]={
  {-.425f,.345f,.026f,.030f,.034f},{-.405f,.358f,.066f,.072f,.080f},{-.335f,.385f,.100f,.110f,.130f},{-.205f,.410f,.106f,.124f,.142f},
  {-.040f,.402f,.096f,.112f,.130f},{.115f,.376f,.091f,.100f,.124f},{.225f,.372f,.083f,.092f,.116f},
  {.288f,.410f,.071f,.078f,.094f},{.335f,.464f,.063f,.066f,.078f},{.368f,.516f,.060f,.057f,.068f}};
 Plan plan={body,7,10,
  {-.215f,.056f,.365f,.170f,.230f,.165f,1.9f,{.056f,.034f,.0225f,.0200f,.0230f},1.32f,.034f},
  {.190f,.046f,.340f,.146f,.172f,.076f,0,{.042f,.0255f,.0180f,.0160f,.0185f},1.25f,.012f},
  Way::Hop,1.f,.42f,.215f,1.05f,.05f};
 Beast b=begin(6,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 Move &m=b.move;
 const float fast=sm(.7f,3.f,m.speed/root(plan.hind.z*a.k)),calm=(1-m.go)*(1-b.rest)*(foldBody>0?0.f:1.f);
 const float eat=bonds::active?sat(bonds::active[11]):feeding;
 // Longer on each foot than the shared hop, over the same ground.
 {const float f=mix(1.6f,1.5f,fast);m.duty*=f;m.sweep*=f;}
 // The whole back closes as the hind feet come in and opens as they push off.
 const float amp=mix(.55f,1.f,fast)*b.ride,gather=mix(.030f,.075f,fast)*m.wave(1,.24f)*b.ride;
 b.arch=.062f*amp*m.wave(1,.24f);b.pitch*=amp;b.bob*=mix(.5f,1.f,fast);
 // Now and then it sits up on its haunches, forelegs straight, to look round.
 const float sit=a.mounted||a.swimming||bonds::ridden()?0:calm*(1-eat)*mix(.28f,1.f,sm(.35f,.75f,sin1(T*.21f+TAU*b.idle.seed)));
 b.pitch+=.46f*sit;b.drop+=.052f*sit;
 // Hind feet land beside the forefeet, at speed ahead of them.
 const float in=-m.go*mix(.85f,.55f,fast)+gather/.09f;
 b.brace+=in;plan.hind.splay+=.022f*m.go-.05f*in;plan.fore.splay-=.05f*in;
 const float mid=.5f*(plan.hind.x+plan.fore.x),half=plan.fore.x-mid,slim=still-gather/half;
 for(int i=0;i<10;i++){
  Station &s=body[i];const float neck=i>6?sq((i-6)/3.f):0;
  s.x=mid+(mn(s.x,.225f)-mid)*slim+mx(0,s.x-.225f)+.035f*neck*fast*m.go;
  s.z+=(.035f*sit-.055f*fast*m.go)*neck;
  s.w*=heft;s.down*=1+.10f*kit;
 }
 plan.hind.x=mid+(plan.hind.x-mid)*still+gather;plan.fore.x=mid+(plan.fore.x-mid)*still-gather;
 // The long foot lies flat at rest, stands up to push off, and trails in the air.
 {
  float t=m.cycle-fl(m.cycle);const float d=m.duty;
  const float step=1.5f*(t<d?1-sm(.15f*d,d,t):sm(mix(d,1,.35f),1,t));
  plan.hind.lean=mix(plan.hind.lean,step,m.go);
 }
 plan.hind.r[0]*=1-.5f*b.rest;plan.hind.r[1]*=1-.35f*b.rest;plan.hind.y*=1-.45f*b.rest;
 if(b.far){plan.hind.r[0]*=.8f;plan.fore.r[0]*=.75f;}
 const V tawny=mix(rgb(0xa07a50),rgb(0x94704c),kit),dark=rgb(0x4e3a29),russet=mix(rgb(0xab774a),rgb(0xa27a52),kit),
  grey=rgb(0x8f7c68),white=rgb(0xf0e8da),black=rgb(0x1f1918);
 // Black-ticked back, greyer rump, russet neck and flank, white belly.
 const float pale=.280f,bottom=.320f;
 auto coat=[&](const Spot &s){
  const float n=crowdLOD?0:blot(s.u*.9f,s.y,s.z,.045f)-.5f,h=s.z+.03f*n;
  V c=mix(tawny,russet,edge(.62f,.80f,s.u)*.8f+.5f*edge(.38f,.32f,h));
  c=mix(c,grey,.45f*edge(.22f,.04f,s.u)*edge(-.4f,.3f,s.top));
  c=mix(c,dark,edge(.10f,.95f,s.top)*(.42f+1.3f*n)*edge(.95f,.8f,s.u));
  c=mix(c,white,edge(bottom,pale,h+.10f*edge(.60f,.72f,s.u)));
  return c*(1+.22f*n);
 };
 hide(b,a.x,a.y,a.heading,a.id,coat);
 if(b.close){
  // A little guard hair breaks the outline of the back.
  greyWolfSkin.take(b);const float last=greyWolfSkin.n-1.f;
  for(int j=0;j<6;j++)for(int i=0;i<8;i++){
   const float e=rand1(j*23+i*11+91),u=mix(.07f,.66f,(j+.5f*e)/6),q=.25f+((i+.5f*(j&1))/7-.5f)*.66f;
   greyWolfTuft(u*last,q,-1,.050f+.022f*e,.014f,.004f+.004f*e,(e-.5f)*.03f,.74f+.42f*rand1(j*19+i*5+7),coat);
  }
 }
 // Where a leg leaves the trunk it carries the flank's colour, never the belly's.
 auto flank=[&](const Spot &s){Spot q=s;q.z=mx(q.z,.35f);return coat(q);};
 hareThigh(b,[&](const Spot &s){Spot q=s;q.u=.20f+.1f*s.u;q.top=-.05f+.2f*s.top;q.z=.40f;return mix(coat(q),russet,.7f*edge(.55f,1.f,s.u));});
 legs(b,flank,[&](const Spot &s,int i,int){
  V c=mix(tawny,russet,edge(.1f,.4f,s.u));
  // Pale down the inside and back of the thigh, and under the foot.
  c=mix(c,white,(i>0?.35f:.55f)*edge(-.2f,-.9f,s.top)*edge(.3f,.5f,s.u));
  return mix(c,mix(russet,white,.35f),.7f*edge(.75f,1.f,s.u));
 },[&](int i,int,const Leg &l){Beast plain=b;if(i>0)plain.close=false;tabbycatPaw(plain,l,mix(russet,white,.35f),i>0?.95f:1.12f);});
 // Black above and white below. It is held down, at speed close to the rump.
 tail(b,{.125f*(1-.2f*kit),mix(.15f,-.35f,m.go),.55f,.026f,.034f,.35f,.06f,1.1f},[&](const Spot &s){return mix(white*1.04f,black,edge(.05f,.45f,s.top));});
 {
  Head head(b);const float size=mix(1.10f,1.24f,kit),whole=b.k,snub=mix(.90f,.80f,kit);
  axisX=axisX*size;axisY=axisY*size;axisZ=axisZ*size;b.k*=size;
  // A long skull with an arched profile, deep cheeks and a blunt muzzle.
  Station skull[]={{-.058f,-.002f,.036f,.040f,.044f},{-.020f,.010f,.054f,.052f,.056f},{.032f,.013f,.064f,.058f,.071f},{.082f,.004f,.057f,.054f,.067f},
   {.126f,-.010f,.047f,.047f,.058f},{.162f,-.021f,.041f,.040f,.050f},{.188f,-.028f,.034f,.032f,.042f},{.202f,-.033f,.020f,.018f,.026f}};
  for(auto &s:skull)if(s.x>.03f)s.x=.03f+(s.x-.03f)*snub;
  const V eyeAt={.03f+.046f*snub,.0535f,.020f};
  const V cheek=mix(tawny,grey,.35f);
  auto face=[&](const Spot &s){
   const float n=crowdLOD?0:blot(s.x,s.y,s.z,.025f)-.5f,ring=root(sq(s.x-eyeAt.x)+1.6f*sq(s.z-eyeAt.z));
   V c=mix(cheek,dark,edge(.35f,.95f,s.top)*(.38f+.8f*n));
   c=mix(c,russet,.22f*edge(.12f,.16f,s.x)*edge(-.2f,.3f,s.top));
   // A pale ring round the eye, and white lips and chin.
   c=mix(c,white,.34f*edge(.056f,.036f,ring)*edge(.4f,.7f,ab(s.side)));
   c=mix(c,white,edge(-.056f,-.074f,s.z-.022f*edge(.10f,.18f,s.x)+.015f*n));
   return c*(1+.20f*n);
  };
  shell(b,skull,8,face,13,16);
  const float tip=.03f+.166f*snub,sniff=foldBody>0?0:(1-.6f*b.rest)*sm(-.3f,.5f,sin1(T*.9f+TAU*b.idle.seed))*sin1(T*21);
  if(b.near){
   for(int j=-1;j<=1;j+=2)oval(pos(tip-.017f,j*.0150f,-.041f+.0012f*sniff),{.026f,.0200f,.0205f},mix(cheek,white,.30f),b.close?8:6);
   if(b.close)line(b,{tip+.009f,.0006f,-.032f},{tip+.004f,.001f,-.050f},.0016f,dark);
  }
  if(b.far)eye(b,eyeAt.x,eyeAt.y*.9f,eyeAt.z,.018f,black,tawny);
  else tabbycatEyes(b,eyeAt,{.24f,.95f,.22f},mix(.0265f,.0290f,kit),mix(rgb(0xb8742c),rgb(0x8a5a2c),kit),mix(dark,tawny,.25f),.62f);
  nose(b,tip+.005f,-.022f+.0022f*sniff,.0125f,.0085f,rgb(0x6b4038),.55f);
  whiskers(b,tip-.012f,.028f,-.044f,.105f*(1-.3f*kit),rgb(0xf4ecdf),4);
  // Up to listen, half back when it bounds, flat along the neck when it lies.
  const float bounce=.13f*m.wave(1,.45f);
  const float back=mix(mix(mix(.72f,.55f,sit),mix(.95f,1.30f,fast)+bounce,m.go),foldBody>0?1.1f:1.72f,mx(b.rest,foldBody));
  hareEars(b,mix(.262f,.165f,kit),back,mix(tawny,dark,.18f),mix(tawny,white,.6f),rgb(0xcaa088),black);
  b.k=whole;
 }
}
}
