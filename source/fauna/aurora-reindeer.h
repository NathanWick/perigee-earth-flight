#pragma once
#include "red-deer.h"
#include "bison.h"
#include "grey-wolf.h"
// Aurora reindeer. A stocky northern deer with a silver coat, a white mane
// under the neck and broad hooves. Both sexes carry antlers that shine by
// themselves, in the slow colours of a northern light.
namespace beasts {
// The colour of the light at a place along the animal. It drifts with time.
V auroraReindeerHue(float v){
 const float w=TAU*v-.45f*T;
 V c=mix(rgb(0x2fd8f5),rgb(0x66ffb0),sm(-.5f,.9f,sin1(w)));
 return mix(c,rgb(0xa184ff),.85f*sm(.15f,.95f,sin1(w+3.6f)));
}
// Paint that shines in the dark but keeps enough shade to look round.
U auroraReindeerInk(V n,V col){
 const float s=sat(.55f+.45f*dot(n,sun)+.12f*n.z);
 return (pack(mix(col*(.56f+.50f*s),haze,fade))&0xffffff)|0x40000000;
}
// A smooth branch of antler: wide in the plane that n is square to, thick
// across it. Both are in rig units.
template<class Paint> ONE_COPY void auroraReindeerBranch(const V *c,const float *wide,const float *thick,int n,V square,int sides,float k,Paint paint){
 Corner row[2][10];
 for(int r=0;r<n;r++){
  const V d=norm(c[r<n-1?r+1:r]-c[r?r-1:0]),s=norm(cross(square,d)),t=cross(d,s);
  for(int i=0;i<=sides;i++){
   const float a=TAU*(i%sides)/sides,x=cos1(a),y=sin1(a);
   const V o=norm(s*(x*thick[r])+t*(y*wide[r]));
   row[r&1][i]=bead(c[r]+s*(k*wide[r]*x)+t*(k*thick[r]*y),auroraReindeerInk(o,paint(float(r)/(n-1),x)),o);
  }
  if(r)for(int i=0;i<sides;i++){
   const Corner *p=row[!(r&1)],*q=row[r&1];
   soft(p[i],p[i+1],q[i]);soft(p[i+1],q[i+1],q[i]);
  }
 }
}
// One antler. The beam runs back and out, bends at the elbow and comes
// forward again over the head like a C. One side carries the brow shovel.
void auroraReindeerAntler(const Beast &b,V burr,int j,int points,float len,bool shovel,float power){
 static constexpr float U[]={0,.15f,.36f,.56f,.78f,1},A[]={0,-.115f,-.285f,-.355f,-.250f,-.030f},O[]={0,.095f,.260f,.395f,.470f,.425f},H[]={0,.085f,.235f,.425f,.650f,.805f};
 const float k=b.k,R=.010f+.016f*len;
 const V X=norm(axisX),Y=norm(axisY)*float(j),Z=norm(axisZ);
 auto beam=[&](float u){return burr+(X*curve(A,U,6,u)+Y*curve(O,U,6,u)+Z*curve(H,U,6,u))*(len*k);};
 // Dark at the burr, bright and pale at the points.
 auto shine=[&](float h){
  const V c=mix(rgb(0x2a7f93),auroraReindeerHue(.95f*h+.10f*j),sm(-.05f,.40f,h));
  return mix(c,rgb(0xe2fff6),.62f*sm(.72f,1.05f,h))*power;
 };
 const int sides=b.close?6:b.far?3:4;
 auto tine=[&](V p,V dir,V lift,float size,float r,float from,float to){
  dir=norm(dir);lift=norm(lift);const int n=b.close?4:b.far?2:3;V c[5];float w[5];c[0]=p;w[0]=r;
  for(int i=1;i<n;i++){const float u=float(i)/(n-1),v=(i-.5f)/(n-1);c[i]=c[i-1]+norm(dir*(1-.7f*v)+lift*v)*(size*k/(n-1));w[i]=r*(1-.45f*u-.47f*u*u*u);}
  auroraReindeerBranch(c,w,w,n,norm(Y+Z*.13f),3,k,[&](float u,float){return shine(mix(from,to,u));});
 };
 const bool grand=points>4;
 const int n=b.close?10:b.far?4:7;V c[12];float w[12],t[12];
 for(int i=0;i<n;i++){
  const float u=float(i)/(n-1);c[i]=beam(u);
  t[i]=R*(1-.50f*u);
  // The upper beam flattens into a narrow palm.
  w[i]=t[i]*(1+(grand?1.5f:.35f)*sm(.52f,.80f,u))*(1-.86f*sm(.86f,1,u));t[i]*=1-.75f*sm(.88f,1,u);
 }
 const V square=norm(Y-X*.10f+Z*.35f);
 auroraReindeerBranch(c,w,t,n,square,sides,k,[&](float u,float s){return shine(.85f*u+.05f*ab(s));});
 if(b.near)oval(burr+Z*(.003f*k),V{1.5f,1.5f,.7f}*R,rgb(0x3c6f80),b.close?6:5);
 if(points<2)return;
 // Points of the upper palm stand on its rear edge.
 const int top=int(mx(0,mn(5,points-3)))+(points<4);
 for(int i=0;i<top;i++){
  const float f=top>1?float(i)/(top-1):.6f,u=mix(.64f,.955f,f);
  const V d=norm(beam(mn(1,u+.03f))-beam(u-.03f)),rear=norm(cross(d,square)),e=dot(rear,X)>0?rear*-1.f:rear;
  tine(beam(u)+e*(R*k*.45f),e*(1.05f-.3f*f)+d*(.35f+.35f*f),Z*.8f+X*(.25f+.5f*f)-Y*.15f,len*(.235f-.065f*f),R*.46f,.68f+.1f*f,1.05f);
 }
 if(points>5)tine(beam(.47f),X*-1.f+Z*.35f,Z,len*.115f,R*.44f,.45f,.9f);
 // A small flat hand on a stalk: it opens towards its fingers.
 auto hand=[&](V p,V dir,V lift,float size,float r,float open,int fingers,float spread){
  dir=norm(dir);lift=norm(lift);const V flat=norm(cross(lift,dir));const int m=b.far?2:4;V q[6];float a[6],e[6];
  for(int i=0;i<m;i++){const float u=float(i)/(m-1);q[i]=p+(dir*u+lift*(.22f*u*u))*(size*k);a[i]=mix(r,open,sm(.25f,.85f,u))*(1-.25f*sm(.85f,1,u));e[i]=r*(1-.62f*u);}
  auroraReindeerBranch(q,a,e,m,flat,sides,k,[&](float u,float){return shine(.12f+.45f*u);});
  const V up=norm(lift-dir*dot(lift,dir));
  for(int i=0;i<fingers;i++){
   const float f=fingers>1?2.f*i/(fingers-1)-1:0,g=f*spread;
   tine(q[m-1]+up*(open*k*.62f*f)-dir*(open*k*(.35f+.25f*f*f)),dir*cos1(g)+up*sin1(g),lift,size*(.50f-.10f*ab(f-.3f)),r*.56f,.50f,1.05f);
  }
 };
 const V low=beam(.035f),mid=beam(.17f);
 if(grand&&shovel)hand(low,X*.93f-Y*.20f+Z*.34f,Z+X*.12f,len*.27f,R*.62f,len*.058f,b.far?2:b.close?4:3,.95f);
 else tine(low,X*.9f+Y*.05f+Z*.45f,Z,len*(grand?.22f:.30f),R*.62f,.15f,1);
 if(grand&&!b.far)hand(mid,X*.72f+Y*.40f+Z*.55f,Z+X*.25f,len*.23f,R*.60f,len*.036f,b.close?3:2,.75f);
 else if(grand)tine(mid,X*.72f+Y*.40f+Z*.55f,Z,len*.32f,R*.7f,.15f,1);
}
// A wide round hoof: two crescent toes with a gap, and two dewclaws that
// touch the snow behind.
void auroraReindeerHoof(const Beast &b,const Leg &l,V horn,V hair){
 const float r=l.r[4]*1.42f,h=r*1.25f;
 if(!b.near){rod(pos(-.1f*r,0,h*1.2f),pos(.25f*r,0,0),b.k*r*.78f,b.k*r*1.12f,horn,5);return;}
 for(int j=-1;j<=1;j+=2){
  open(b.close?6:5);
  ring(pos(-.12f*r,j*.36f*r,h*1.35f),axisY,axisX,r*.44f,r*.62f,r*.60f,{0,0,0,0,0,0});
  ring(pos(.17f*r,j*.55f*r,h*.35f),axisY,axisX,r*.55f,r*1.10f,r*.84f,{.6f,0,0,0,0,0});
  ring(pos(.24f*r,j*.57f*r,0),axisY,axisX,r*.56f,r*1.22f,r*.86f,{1,0,0,0,0,0});
  stitch([&](const Spot &s){return mix(hair,horn,sm(.05f,.55f,s.u));});
  if(b.close&&b.rest<.3f)rod(pos(-.52f*r,j*.42f*r,h*1.25f),pos(-.98f*r,j*.56f*r,h*.55f),b.k*r*.24f,b.k*r*.09f,horn,4);
 }
}
void draw26(const Call &a){
 const bool calf=a.self.young(),bull=a.self.male()&&!calf;
 Station body[]={
  // x, z, half width, up, down
  {-.620f,1.010f,.085f,.090f,.125f},{-.555f,1.030f,.155f,.142f,.215f},{-.38f,1.035f,.204f,.170f,.285f},{-.12f,1.005f,.222f,.186f,.330f},
  {.10f,.985f,.222f,.215f,.345f},{.28f,.985f,.200f,.232f,.340f},{.43f,1.010f,.155f,.200f,.300f},
  // neck
  {.560f,1.100f,.126f,.165f,.235f},{.685f,1.215f,.102f,.125f,.180f},{.785f,1.325f,.082f,.084f,.115f}};
 if(!bull&&!calf){
  for(int i=0;i<7;i++){body[i].w*=.95f;body[i].down*=.95f;}
  body[7].down=.200f;body[7].w=.112f;body[8]={.680f,1.230f,.090f,.114f,.150f};body[9]={.775f,1.355f,.074f,.076f,.098f};
 }
 if(calf){
  for(int i=0;i<7;i++){body[i].x*=.90f;body[i].down*=.80f;body[i].w*=.92f;}
  body[5].up=.208f;body[6].up=.182f;
  body[7]={.480f,1.125f,.102f,.128f,.160f};body[8]={.575f,1.265f,.082f,.098f,.110f};body[9]={.650f,1.395f,.072f,.074f,.082f};
 }
 Plan plan={body,7,10,
  // joint x, y, z, three bones, lean, half widths, depth
  {-.400f,.120f,1.03f,.38f,.41f,.34f,.16f,{.116f,.074f,.045f,.0285f,.0340f},1.85f},
  {.285f,.114f,.98f,.35f,.365f,.305f,.0f,{.102f,.060f,.042f,.0275f,.0335f},1.70f},
  Way::Hoof,.42f,calf?.40f:.46f,calf?.262f:.353f,1.28f,.32f};
 plan.hind.splay=plan.fore.splay=.012f;
 if(calf){plan.hind.x*=.90f;plan.fore.x*=.90f;plan.hind.r[0]*=.86f;plan.fore.r[0]*=.86f;for(int i=1;i<5;i++){plan.hind.r[i]*=.86f;plan.fore.r[i]*=.86f;}}
 if(!foldBody&&resting>0){
  // Folded, the bones slope away under the body, so they show shorter.
  Leg &h=plan.hind,&f=plan.fore;const float r=resting;
  h.z+=.05f*r;h.upper-=.05f*r;h.middle-=.07f*r;h.cannon-=.08f*r;h.sprawl=-.34f*r;h.r[1]+=.010f*r;h.r[0]+=.012f*r;h.deep-=.25f*r;h.y-=.016f*r;
  f.z+=.05f*r;f.upper-=.10f*r;f.middle-=.07f*r;f.cannon-=.05f*r;f.sprawl=-.34f*r;
 }
 Beast b=begin(26,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 if(b.close)b.legSides=7;
 const V silver=rgb(calf?0xb9b6b4:0xa3a8b0),back=rgb(calf?0x9a9694:0x737d8c),snow=rgb(0xfaf8f4),shin=rgb(calf?0x858083:0x626673),black=rgb(0x262a36);
 const float power=foldBody>0?1-.25f*foldBody:1;
 auto coat=[&](const Spot &s){
  const float n=blot(s.x*.6f,s.y,s.z,.08f)-.5f;
  V c=mix(silver,back,.95f*edge(.05f,.70f,s.top+.4f*n));
  // Paler along the flank and evenly so down to the thigh, then a white belly.
  c=mix(c,snow,.42f*edge(.30f,-.15f,s.top+.3f*n));
  c=mix(c,snow,edge(-.78f,-.96f,s.top));
  c=c*(1+.20f*edge(-.10f,-.60f,s.top)*edge(.45f,.24f,s.x));
  // The white of the neck runs back over the shoulder in a ragged line.
  const float line=s.x-.10f*s.top+.16f*n;
  c=mix(c,snow,(calf?.45f:.96f)*edge(.24f,.46f,line)*(1-.40f*edge(.5f,1,s.top)));
  // The white rump round the tail.
  c=mix(c,snow,edge(-.535f,-.585f,s.x-.05f*(1-sq(s.top))+.04f*n)*edge(-1.f,-.7f,s.top));
  // A breath of the northern light lies on the hair of the back.
  c=mix(c,auroraReindeerHue(.55f*s.x+.12f*s.side),.16f*power*edge(.05f,.80f,s.top)*edge(1.f,.75f,s.u));
  return c*(.93f+.14f*blot(s.x*.5f,s.y,s.z,.05f,3));
 };
 hide(b,a.x,a.y,a.heading,a.id,coat);
 if(b.near){
  // Thick winter hair: rows round the neck, sparser along the back.
  greyWolfSkin.take(b);const float last=greyWolfSkin.n-1.f,fluff=calf?.55f:bull?1.f:.85f;
  const int rows=b.close?4:3,round=b.close?10:6;
  for(int j=0;j<rows;j++)for(int i=0;i<round;i++){
   const float u=mix(.66f,.975f,float(j)/(rows-1)),q=(i+.5f*(j&1))/round,e=rand1(j*31+i*7+5),under=.5f-.5f*sin1(TAU*q);
   greyWolfTuft(u*last,q,-1,(.115f+.04f*e+.05f*under)*fluff,b.close?.028f:.048f,(.014f+.012f*e+.016f*under)*fluff,(e-.5f)*.03f,.97f+.08f*rand1(j*17+i*13+3),coat);
  }
  if(b.close)for(int j=0;j<3;j++)for(int i=0;i<5;i++){
   const float e=rand1(j*23+i*11+91),u=mix(.13f,.58f,(j+.4f*(e-.5f))/2),q=.25f+((i+.5f*(j&1)+.25f)/5-.5f)*.62f;
   greyWolfTuft(u*last,q,-1,(.10f+.04f*e)*fluff,.024f,.004f+.004f*e,(e-.5f)*.03f,.94f+.12f*rand1(j*19+i*5+7),coat);
  }
  if(!calf){
   // The long beard of throat and chest swings with the steps.
   const RedDeerSkin skin(b);
   const int along=b.close?9:6,across=b.close?2:1;
   for(int i=0;i<along;i++)for(int e=0;e<across;e++){
    const float f=(i+.5f)/along,v=e-(across-1)*.5f+(i&1?.2f:-.2f),r=rand1(i*13+e*37+3);const auto p=skin(mix(.665f,.955f,f));
    V n;const V at=skin.on(p,-PI*.5f+v*.46f,n);
    const float sway=.16f*b.move.wave(2,-.4f*f)+.03f*sin1(1.3f*T+TAU*(b.idle.seed+f)),len=(bull?mix(.26f,.18f,f):mix(.18f,.12f,f))*(.85f+.3f*r)*(1-.65f*b.rest);
    V fall=norm(norm(axisZ*-1.f)-p.along*.45f+norm(axisX)*sway);fall=norm(fall+n*mx(0,.30f-dot(fall,n)));
    bisonTuft(at-n*(b.k*.016f),n*.35f-p.along*.8f,fall,len,b.close?.032f:.056f,mix(snow*(.97f+.06f*r),auroraReindeerHue(f),.10f*power));
   }
  }
 }
 plan.fore.upper-=.55f*b.dip;plan.fore.middle-=.25f*b.dip;
 legs(b,coat,[&](const Spot &s,int i,int){
  V c=mix(mix(silver,snow,.42f),shin,edge(.20f,.66f,s.u));
  c=mix(c,snow,.45f*(1-.75f*b.rest)*edge(-.1f,-.9f,s.top)*edge(.9f,.6f,s.u)*edge(.25f,.5f,s.u));
  if(i<0)c=mix(c,snow,.80f*(1-b.rest)*edge(-.45f,-.9f,s.top)*edge(.40f,.22f,s.u));
  // White socks above the hooves.
  return mix(c,snow,.92f*edge(.85f,.93f,s.u))*(.94f+.12f*blot(s.x,s.y,s.z,.05f,3));
 },[&](int,int,const Leg &l){auroraReindeerHoof(b,l,black,snow*.96f);});
 Tail t={.17f,-.75f,-.6f,.044f,.046f,.35f,.20f,2.8f};
 t.rise+=1.8f*b.move.gallop+.5f*b.move.trot;
 tail(b,t,[&](const Spot &s){return mix(mix(silver,snow,.35f),snow,edge(.55f,-.1f,s.top));});
 {
  Head head(b);
  // Long and deep, with a square furry muzzle and no bare nose.
  Station skull[]={{-.090f,-.010f,.056f,.058f,.072f},{-.020f,.010f,.090f,.076f,.102f},{.065f,.010f,.094f,.073f,.106f},{.150f,-.006f,.074f,.058f,.090f},{.228f,-.018f,.066f,.056f,.080f},{.292f,-.023f,.070f,.060f,.076f},{.332f,-.026f,.066f,.055f,.068f},{.350f,-.028f,.048f,.040f,.050f}};
  if(calf)for(Station &s:skull){if(s.x>.06f)s.x=.06f+(s.x-.06f)*.68f;if(s.x<.1f){s.w*=1.04f;s.up*=1.12f;}else s.w*=.93f;}
  const float lip=skull[7].x;
  shell(b,skull,8,[&](const Spot &s){
   V c=mix(silver,back,.7f*edge(-.1f,.8f,s.top));
   c=mix(c,shin,.75f*edge(.10f,.21f,s.x)*edge(-.45f,.2f,s.top));
   c=mix(c,snow,edge(-.35f,-.75f,s.top)*.95f);
   // Pale neck behind the cheek, a pale ring round the eye.
   if(!calf)c=mix(c,snow,.9f*edge(.02f,-.05f,s.x)*edge(.8f,.2f,s.top));
   c=mix(c,snow,.45f*edge(.055f,.0f,ab(s.x-.085f))*edge(.5f,.0f,ab(s.top-.1f)));
   // White lips under dusky nostrils.
   c=mix(c,snow,.95f*edge(lip-.075f,lip-.035f,s.x));
   return mix(c,shin*.8f,.80f*edge(lip-.085f,lip-.040f,s.x)*edge(-.40f,.10f,s.top));
  },12,12);
  eye(b,.090f,calf?.081f:.077f,.022f,calf?.031f:.028f,rgb(0x35dcea),shin,1.30f,.30f,.60f);
  if(b.near)for(int j=-1;j<=1;j+=2)oval(pos(lip-.018f,j*.042f,-.002f),{.014f,.008f,.014f},black,6);
  line(b,{lip+.003f,.012f,-.060f},{lip-.040f,.064f,-.060f},.0034f,black);line(b,{lip-.040f,.064f,-.060f},{lip-.105f,.066f,-.052f},.0032f,shin);
  ear(b,{-.038f,.066f,.040f},calf?V{-.085f,.195f,.105f}:V{-.095f,.195f,.080f},.050f,mix(silver,snow,.35f),snow,.45f,.38f,.55f);
  const float side=rand1(b.idle.seed*977+3)<.5f?-1:1;
  if(a.self.horn>0){
   const float len=1.18f*a.self.horn/mx(.05f,a.k);
   for(int j=-1;j<=1;j+=2){
    auroraReindeerAntler(b,pos(-.012f,j*.044f,.074f),j,j<0?a.self.left:a.self.right,len,j==side,power);
    // Sparks of the same light circle slowly round the crown.
    if(b.near&&foldBody<=0)for(int i=0;i<4;i++){
     const float r=rand1(i*19+7*j+40),g=TAU*(i/4.f)+T*(.22f+.12f*r)*j,h=.62f+.28f*sin1(.31f*T+TAU*r);
     const V p=pos(len*(-.22f+.30f*cos1(g)),j*len*(.33f+.17f*sin1(g)),.074f+len*(h+.10f*sin1(2*g)));
     const V c=mix(auroraReindeerHue(r+.1f*i),rgb(0xe8fff8),.45f);
     winter::jewel(p,b.k*(.0085f+.0065f*r)*(.8f+.2f*sin1(1.7f*T+TAU*r)),pack(V{c.z,c.y,c.x})&0xffffff);
    }
   }
  }else if(!b.far)for(int j=-1;j<=1;j+=2){
   // Two buds, already alight.
   V c[4];float w[4];const V o=pos(-.008f,j*.042f,.062f),d=norm(axisZ*.9f+axisY*(j*.35f)-axisX*.25f);
   for(int i=0;i<4;i++){c[i]=o+d*(b.k*.018f*i);w[i]=.017f*(i<3?1-.12f*i:.12f);}
   auroraReindeerBranch(c,w,w,4,norm(axisY),b.close?7:5,b.k,[&](float u,float){return mix(rgb(0x2f8fa0),auroraReindeerHue(.2f*u),u)*power;});
  }
 }
 sexed(b,-.43f,.76f,.6f,mix(silver,snow,.5f));
}
}
