#pragma once
#include "wild-horse.h"
// Unicorn. A light white horse with an arched neck, a twisted golden horn,
// long silky hair in five soft colours, and feathered feet over gold hooves.
namespace beasts {
// The hair turns from sea green at the ears through sky, violet and rose to
// amber at the withers. u runs from 0 to 1 along that way.
V unicornHue(float u){
 static const V hue[]={rgb(0x36ced0),rgb(0x83bdfb),rgb(0x9a70d6),rgb(0xea78ab),rgb(0xffd98a)};
 const float t=sat(u)*4;const int i=int(mn(3,fl(t)));
 return mix(hue[i],hue[i+1],sm(0,1,t-i));
}
// Pale at the root, full colour further down, a light tip.
V unicornSilk(V hue,float v){return mix(hue,rgb(0xfbf6ff),mix(.62f,.12f,sm(0,.6f,v))+.22f*sm(.8f,1,v));}
// The mane is made of long separate locks. Each is a ribbon with a raised
// middle that lies on the neck and hangs free below it.
void unicornMane(const Beast &b,float size,float length,float wide){
 const WildHorseNeck neck(b);const Move &m=b.move;
 const float a=neck.from-.02f*size,z=neck.full,beat=T*1.15f+TAU*b.idle.seed,run=m.gallop;
 for(int j=-1;j<=1;j+=2){
  if(b.far&&j>0)continue;
  const int count=b.far?5:b.close?j<0?13:6:j<0?10:6,steps=b.close?5:b.near?4:b.far?2:3;
  for(int i=0;i<count;i++){
   const float u=(i+.5f)/count,odd=.5f+.5f*sin1(i*2.4f+j),half=wide*size*(b.far?2.1f:b.close?.92f:1.25f)*(j<0?1:1.35f)*(1-.40f*sm(.75f,1,u));
   const float len=length*size*(1-b.eat*(.60f*sm(.28f,0,u)+.45f*sm(.35f,.62f,u)))*(j<0?1:.60f)*(.62f+.38f*sin1(PI*mn(1,.14f+.80f*u)))*(.84f+.26f*odd);
   auto place=[&](float v,int e){
    const float loose=v*v,flow=sin1(TAU*(m.cycle-fl(m.cycle))-3*u-2.2f*v+odd),drift=sin1(beat-3.1f*u-2.6f*v);
    const float w=half*(.80f+.30f*sm(0,.4f,v))*(1-.94f*sq(sm(.35f,1,v)));
    // A long wave runs down each lock, and its tip curls.
    const float bend=size*(.030f*sin1(5.4f*v+2.2f*odd+i)*v+.012f*drift*loose);
    const float bounce=.030f*m.trot*(1-run)*m.wave(2,-.12f*u-.2f*v);
    const float puff=.010f+.011f*(i&1)+(e?0:.013f)+.012f*sin1(PI*v)+loose*(.012f+.02f*m.go+.05f*run*(1+.5f*flow)+ab(bounce)+.008f*drift);
    V c=neck.hair(mix(a,z,u)+e*w+bend,j,-.30f+.08f*odd,len*v,mix(-.014f,puff,sat(v*6)));
    return c+axisZ*(loose*len*((.10f+.22f*odd+.16f*flow)*run+2*bounce))-axisX*(loose*len*((.62f+.25f*flow)*run+.14f*m.trot));
   };
   V g[9][3];
   for(int s=0;s<=steps;s++)for(int e=0;e<3;e++)g[s][e]=place(float(s)/steps,e-1);
   const V hue=unicornHue(1-u+.05f*(odd-.5f));Corner q[2][3];
   for(int s=0;s<=steps;s++){
    Corner *now=q[s&1],*old=q[!(s&1)];
    const float v=float(s)/steps;
    const V down=g[int(mn(steps,s+1))][1]-g[int(mx(0,s-1))][1];
    const V across=g[int(mn(steps-1,s))][2]-g[int(mn(steps-1,s))][0];
    // Hair lets light through, so a lock that flies is never black below.
    const V out=norm(norm(cross(down,across)*float(-j))+axisZ*((.25f+2.f*run)*v/b.k));
    for(int e=0;e<3;e++){
     // Light runs down the middle of a lock and its edges are deeper.
     const V n=norm(out+norm(across)*((e-1)*.55f));
     now[e]=bead(g[s][e],sheen(n,unicornSilk(hue,v)*(e==1?1.05f:.90f)));
     if(!s||!e)continue;
     auto two=[&](const Corner &x,const Corner &y,const Corner &o){
      if(j<0)soft(x,y,o);else soft(x,o,y);
      // The wind shows the inside.
      if(b.near&&s*5>steps*3){if(j<0)soft(x,o,y);else soft(x,y,o);}
     };
     two(old[e-1],now[e-1],old[e]);if(s<steps||e==1)two(old[e],now[e-1],now[e]);
    }
   }
  }
 }
}
// A tail carried high at the dock that falls in waves, one strand a colour.
void unicornTail(const Beast &b,float size,float length,float full){
 const Station &s=b.plan.body[0];const Move &m=b.move;const float run=m.gallop;
 const V top=trunk(b,s.x+.55f*s.up,s.z+.45f*s.up);
 constexpr int most=8;V c[most];float r[most];
 const int n=b.close?most:b.near?7:4,strands=b.close?5:b.far?1:3;
 const float time=T*1.4f+TAU*b.idle.seed;
 for(int h=0;h<strands;h++){
  const float out=strands>1?float(h)/(strands-1)*2-1:0,late=.05f*(h*3%5),mid=1-ab(out);
  const float len=length*size*(.80f+.20f*mid-.05f*(h&1));
  c[0]=top+axisY*(out*.016f);r[0]=.044f*full*size;
  for(int i=1;i<n;i++){
   const float u=float(i)/(n-1),v=(i-.5f)/(n-1);
   float a=mix(-.12f,-1.50f,sm(0,.36f,v))+.26f*m.trot*(1-run)*(1-.5f*v)+run*(.86f-.10f*v+.12f*mid);
   a+=.30f*sin1(6.2f*v+.9f*h)*v+(.05f+.11f*run)*m.wave(2,-.45f*v-late)*v+.10f*(h&1?1:-1)*run*v;
   if(b.rest>0)a=mix(a,mx(-.9f,-1.1f*(1-v)),b.rest);
   if(foldBody>0)a=mix(a,-.25f,foldBody);
   const float w=(.06f+.10f*v)*sin1(time-2.4f*v-late*3)+.15f*m.wave(1,-.35f*v-late)*(.3f+v)+out*(.16f+.14f*run+.14f*b.rest)*(1-1.6f*v);
   c[i]=c[i-1]+(axisX*(-cos1(a)*cos1(w))+axisY*sin1(w)+axisZ*(sin1(a)*cos1(w)))*(len/(n-1));
   if(!foldBody){const float low=dot(c[i]-origin,axisZ)/dot(axisZ,axisZ)-.02f;if(low<0)c[i]=c[i]-axisZ*low;}
   r[i]=full*size*(strands>3?1:strands>1?1.3f:1.9f)*mix(.044f,.066f,sm(.05f,.5f,u))*(1-.94f*sq(sm(.45f,1,u)));
  }
  static const int order[]={4,1,2,3,0};
  const V hue=unicornHue(strands>3?order[h]*.25f:strands>1?1-.5f*h:.5f);
  hose(c,r,n,[&](const Spot &q){return unicornSilk(hue,q.u*1.05f);},b.close?5:4,.8f);
 }
}
// A gold hoof under long hair that falls from the fetlock.
void unicornHoof(const Beast &b,const Leg &l,V gold,V hair,V shade,bool feather){
 const float r=l.r[4];
 if(!b.near){
  rod(pos(0,0,1.9f*r),pos(.4f*r,0,0),b.k*r*1.1f,b.k*r*1.45f,gold,5);
  if(feather)rod(pos(-.2f*r,0,4.6f*r),pos(-.2f*r,0,1.4f*r),b.k*r*.8f,b.k*r*1.6f,hair,5);
  return;
 }
 open(b.close?8:6);
 if(!feather)ring(pos(-.05f*r,0,4.2f*r),axisY,axisX,r*.76f,r*.74f,r*.78f,{0,0,0,0,0,0});
 if(!feather)ring(pos(.02f*r,0,2.5f*r),axisY,axisX,r*1.02f,r*1.f,r*1.1f,{.3f,0,0,0,0,0});
 ring(pos(.14f*r,0,1.8f*r),axisY,axisX,r*1.18f,r*1.20f,r*1.12f,{.6f,0,0,0,0,0});
 ring(pos(.42f*r,0,0),axisY,axisX,r*1.46f,r*1.60f,r*1.28f,{1,0,0,0,0,0});
 stitch([&](const Spot &s){return s.u<.5f?hair:gold*(s.u>.9f?.86f:1.04f);});
 if(!feather)return;
 const int sides=b.close?8:6;open(sides);
 const float sway=.25f*r*b.move.wave(1,.2f);
 ring(pos(-.06f*r,0,4.9f*r),axisY,axisX,r*.80f,r*.76f,r*.84f,{0,0,0,0,0,0});
 ring(pos(-.18f*r,0,3.5f*r),axisY,axisX,r*1.22f,r*1.12f,r*1.50f,{.35f,0,0,0,0,0});
 ring(pos(-.26f*r-.5f*sway,0,2.2f*r),axisY,axisX,r*1.55f,r*1.44f,r*2.0f,{.7f,0,0,0,0,0});
 ring(pos(-.32f*r-sway,0,1.1f*r),axisY,axisX,r*1.62f,r*1.52f,r*2.25f,{1,0,0,0,0,0});
 // Every other corner of the hem hangs lower: tufts, not a bell.
 for(int i=0;i<=sides;i++){
  const float back=sat(-sleeve.at[3][i].top);const bool tuft=i%2;
  sleeve.p[3][i]=sleeve.p[3][i]+axisZ*(r*(tuft?-.25f-.45f*back:.45f));
  sleeve.at[3][i].x=tuft?1:0;
 }
 stitch([&](const Spot &s){return mix(hair,shade,s.u>.9f&&s.x<.5f&&s.z!=0?.55f:.10f*s.u);},false,true);
}
// The horn: six long edges, three high and three low, that turn as they rise.
void unicornHorn(const Beast &b,V base,V dir,float len,float r,V gold,V pearl){
 const V d=norm(dir);const float k=b.k;
 if(!b.near){rod(base,base+d*(len*k),k*r*(b.far?1.25f:1),0,mix(gold,pearl,.35f),b.far?3:5);return;}
 const V side=norm(axisY-d*dot(axisY,d)),front=cross(d,side);
 const int n=b.close?15:9;open(6);
 for(int i=0;i<=n;i++){
  const float u=float(i)/n,turn=(b.close?10.4f:6.2f)*u*mn(1,len/.30f),w=r*(1-.95f*u);const float c=cos1(turn),s=sin1(turn);
  ring(base+d*(len*k*u),(side*c+front*s)*k,(front*c-side*s)*k,w,w,w,{u,0,0,0,0,0});
  for(int e=1;e<6;e+=2)sleeve.p[i][e]=mix(sleeve.p[i][e],base+d*(len*k*u),.30f);
  for(int e=0;e<=6;e++)sleeve.at[i][e].x=e&1;
 }
 stitch([&](const Spot &q){return mix(q.x>.5f?gold*.86f:mix(gold,pearl,.70f),pearl,.35f*q.u);});
}
void draw138(const Call &a){
 const bool stallion=a.self.male()&&a.self.grown>.6f,foal=a.self.young();
 constexpr float q=.91f; // A little smaller than the wild horse.
 Station body[]={
  {-.655f,1.070f,.066f,.082f,.135f},{-.575f,1.070f,.160f,.150f,.205f},{-.41f,1.045f,.208f,.218f,.222f},{-.14f,1.005f,.194f,.226f,.180f},
  {.10f,.990f,.200f,.232f,.222f},{.29f,1.030f,.184f,.254f,.275f},{.43f,1.130f,.142f,.218f,.250f},
  {.545f,1.285f,.096f,.182f,.158f},{.655f,1.480f,.073f,.132f,.112f},{.790f,1.640f,.070f,.088f,.104f}};
 for(int i=0;i<10;i++){
  Station &s=body[i];
  if(stallion&&i>6){s.up*=1.12f;s.w*=1.12f;}
  if(!stallion&&!foal&&i>2&&i<6)s.down*=1.05f;
  if(foal){s.down*=i>6?.88f:.82f;s.w*=.86f;if(i>6)s.up*=.86f;}
  s.x*=q;s.z*=q;s.w*=q;s.up*=q;s.down*=q;
 }
 const float slim=foal?1.06f:1,narrow=(foal?.88f:1)*q;
 const Plan plan={body,7,10,
  {-.42f*q,.104f*narrow,1.09f*q,.31f*q,.40f*q,.44f*q,.13f,{.112f*q,.071f*q,.041f*slim*q,.027f*q,.034f*q},1.85f},
  {.315f*q,.098f*narrow,1.04f*q,.30f*q,.385f*q,.39f*q,.0f,{.094f*q,.057f*q,.041f*slim*q,.027f*q,.034f*q},1.75f},
  Way::Hoof,.38f,.70f,.53f*q,1.32f,.30f};
 Beast b=begin(138,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 const V pearl=rgb(0xfdf9ef),sky=rgb(0x92c8ff),milk=rgb(0xfffdf8),rose=rgb(0xe5679d),gold=rgb(0xf3ae3c),violet=rgb(0x895ac5);
 const V cool=mix(pearl,sky,.42f);
 auto coat=[&](const Spot &s){
  // Pearl above, a breath of sky in the shade, faint dapples on the quarters.
  V c=mix(pearl,cool,.60f*edge(-.05f,-.95f,s.top)*(1-.8f*edge(.32f,.10f,mn(ab(s.x+.38f),ab(s.x-.29f)))));
  c=mix(c,cool,.30f*edge(.52f,.72f,blot(s.x,s.y,s.z,.085f))*edge(.40f,.10f,root(sq(s.x+.36f)+sq(s.z-.98f))));
  // Its lower side is as light as the limbs that come out of it.
  c=c*(1+.16f*edge(-.15f,-.6f,s.top)*edge(.30f,.12f,mn(ab(s.x+.38f),ab(s.x-.29f))));
  return mix(c,milk,.6f*edge(.25f,.02f,root(sq(s.x-.31f)+sq(s.z-.96f))));
 };
 hide(b,a.x,a.y,a.heading,a.id,coat);
 // Real legs from afar too: riders and herds are seen across a plain.
 const bool far=b.far;b.far=false;b.legSides=int(mn(7,b.legSides));
 legs(b,coat,[&](const Spot &s,int,int){return mix(mix(coat(onTrunk(b,s)),pearl,edge(.24f,.40f,s.u)),cool,.55f*edge(.45f,.75f,s.u)*edge(.96f,.80f,s.u));},
  [&](int,int,const Leg &l){unicornHoof(b,l,gold,milk,cool,!foal);});
 b.far=far;
 unicornMane(b,q,foal?.15f:stallion?.66f:.60f,foal?.040f:.050f);
 unicornTail(b,q,foal?.46f:1.12f,foal?.60f:1);
 {
  Head head(b);const float h=q*(foal?1.10f:1.05f),g=foal?1.04f:.97f,l=foal?.86f:.97f;
  Station skull[]={
   {-.085f,-.012f,.044f,.048f,.066f},{-.025f,-.002f,.073f*g,.076f*g,.108f},{.060f*l,-.008f,.094f*g,.082f*g,.138f*(foal?.90f:1)},{.145f*l,-.014f,.086f*g,.071f*g,.122f*(foal?.90f:1)},
   {.235f*l,-.024f,.059f,.052f,.078f},{.335f*l,-.030f,.047f,.044f,.056f},{.425f*l,-.033f,.052f,.049f,.055f},{.475f*l,-.042f,.045f,.039f,.047f},{.500f*l,-.047f,.027f,.023f,.030f}};
  for(Station &s:skull){s.x*=h;s.z*=h;s.w*=h;s.up*=h;s.down*=h;}
  shell(b,skull,9,[&](const Spot &s){
   V c=mix(pearl,cool,.55f*edge(-.1f,-.9f,s.top));
   return mix(c,mix(milk,rose,.30f),edge(.32f,.45f,s.x/(l*h)));
  },13,12);
  eye(b,.118f*l*h,.070f*g*h,.026f*h,(foal?.033f:.031f)*h,violet,mix(pearl,rgb(0x8c87a8),.35f),1.2f,.26f,.62f);
  if(b.near)for(int j=-1;j<=1;j+=2)oval(pos(.468f*l*h,j*.034f*h,-.026f*h),{.016f*h,.011f*h,.013f*h},rgb(0x6d4450),7);
  line(b,{.492f*l*h,.019f*h,-.062f*h},{.395f*l*h,.049f*h,-.056f*h},.0034f*h,rgb(0x9a6472));
  ear(b,{-.022f*h,.046f*h,.060f*h},{-.060f*h,.064f*h,.205f*h},.041f*h,pearl,mix(milk,rose,.42f),0,.35f,.93f);
  unicornHorn(b,pos(.088f*l*h,0,.062f*h),axisX*.08f+axisZ,foal?.10f:stallion?.44f:.38f,foal?.023f:stallion?.033f:.029f,gold,milk);
  // Behind the ears the mane begins.
  if(b.close&&!foal)for(int i=0;i<2;i++){
   const float c=cos1(b.headAngle),d=sin1(b.headAngle),run=b.move.gallop;
   const V rear=axisX*-c-axisZ*d,down=axisX*d-axisZ*c;
   lock(pos((-.022f-.034f*i)*h,-.020f*h,(.058f-.006f*i)*h),axisY*-1.f+rear*(.5f+run),down*(1-.55f*run)+rear*(.45f+.9f*run)-axisY*.10f,(.23f+.07f*i)*h,.036f*h,unicornSilk(unicornHue(.05f*i),.45f),4);
  }
  // The forelock parts round the horn.
  if(b.near){
   const V fall=norm(axisX*.9f-axisZ*.42f);
   for(int i=0;i<4;i++){
    const float y=i<2?-1.f:1.f,o=i&1?1.f:.45f,swing=.10f*b.move.wave(2,-.2f-.05f*i)*b.move.trot;
    lock(pos((-.036f+.010f*(i&1))*h,y*(.012f+.024f*o)*h,.066f*h),axisX*(.8f-.7f*b.move.gallop)+axisZ*.55f+axisY*(y*.45f*o+swing),fall+axisY*((y*.42f*o+swing)/b.k),(foal?.09f:.23f-.05f*o)*h,.022f*h,unicornSilk(unicornHue(.10f*i),.45f),3);
   }
  }
 }
 sexed(b,-.41f*q,.86f*q,.6f*q,mix(pearl,rgb(0xb8a4b4),.5f));
}
}
