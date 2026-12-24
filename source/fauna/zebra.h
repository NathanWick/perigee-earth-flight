#pragma once
// Plains zebra. Stocky, with a round belly, a thick neck, an upright striped
// mane and a tail that ends in a tuft. The stripes are cut into the skin along
// their own edges, so they stay sharp however few corners the body has.
#include "wild-horse.h"
namespace beasts {
// Where a place lies among the stripes: a dark one is centred on every whole
// number of `at` and is `wide` of the way to the next.
struct ZebraBand {float at,wide;};
// A paint in two colours. band(Spot) must rise from the first ring to the last.
// hide, shell and hose pass it on to the stitch() below.
template<class Band,class Dark,class Light> struct ZebraSkin;
template<class Band,class Dark,class Light> void zebraSew(const ZebraSkin<Band,Dark,Light> &skin,bool capA=true,bool capB=true,bool ghostA=false,bool ghostB=false);
template<class Band,class Dark,class Light> struct ZebraSkin {
 Band band;Dark dark;Light light;
 operator Dye()const{return {this,[](const void *o,bool a,bool b,bool c,bool d){zebraSew(*(const ZebraSkin*)o,a,b,c,d);}};}
};
template<class Band,class Dark,class Light> ZebraSkin<Band,Dark,Light> zebraSkin(Band band,Dark dark,Light light){return {band,dark,light};}
template<class Band,class Dark,class Light> void zebraSew(const ZebraSkin<Band,Dark,Light> &skin,bool capA,bool capB,bool ghostA,bool ghostB){
 const int N=sleeve.n,S=sleeve.sides;if(N<2)return;
 static V normal[ringsMost][sidesMost];static float lo[ringsMost][sidesMost],hi[ringsMost][sidesMost];
 auto centre=[&](int r){V c={};for(int i=0;i<S;i++)c=c+sleeve.p[r][i];return c*(1.f/S);};
 auto swell=[&](int r,int inner){
  const V c=centre(r),d=c-centre(inner),e=sleeve.p[r][0]-c;const float l=root(mx(1e-12f,dot(d,d)));
  return c+d*(mn(1.2f,.42f*root(dot(e,e))/l));
 };
 const V tipA=swell(0,1),tipB=swell(N-1,N-2);
 const int first=ghostA,last=N-1-int(ghostB);
 float least=1e9f,most=-1e9f;
 for(int i=0;i<=S;i++)for(int r=0;r<N;r++){
  const int a=(i+S-1)%S,c=(i+1)%S;
  const V round=sleeve.p[r][c]-sleeve.p[r][a];
  const V along=(r<N-1?sleeve.p[r+1][i%S]:capB?tipB:sleeve.p[r][i%S])-(r?sleeve.p[r-1][i%S]:capA?tipA:sleeve.p[r][i%S]);
  normal[r][i]=norm(cross(along,round)*-1.f);
  // The seam must meet itself.
  const ZebraBand q=skin.band(sleeve.at[r][i%S]);const float w=mx(0,mn(.96f,q.wide))*.5f;
  lo[r][i]=q.at+w;hi[r][i]=q.at-w;
  if(r){lo[r][i]=mx(lo[r][i],lo[r-1][i]);hi[r][i]=mx(hi[r][i],hi[r-1][i]);}
  if(r>=first&&r<=last){least=mn(least,hi[r][i]);most=mx(most,lo[r][i]);}
 }
 // Where along side i the value v passes n.
 auto cross1=[&](const float v[ringsMost][sidesMost],int i,float n){
  if(v[first][i]>=n)return float(first);
  for(int r=first+1;r<=last;r++)if(v[r][i]>=n)return r-1+(n-v[r-1][i])/mx(1e-6f,v[r][i]-v[r-1][i]);
  return float(last);
 };
 auto corner=[&](float t,int i,bool dark){
  const int r=int(mn(N-2,fl(t)));const float u=t-r;const Spot &x=sleeve.at[r][i],&y=sleeve.at[r+1][i];
  const V p=mix(sleeve.p[r][i],sleeve.p[r+1][i],u),n=norm(mix(normal[r][i],normal[r+1][i],u));
  const Spot s={mix(x.u,y.u,u),mix(x.x,y.x,u),mix(x.y,y.y,u),mix(x.z,y.z,u),mix(x.side,y.side,u),mix(x.top,y.top,u)};
  return bodyChip::Knot{p,n,dark?skin.dark(s):skin.light(s)};
 };
 auto made=[](const bodyChip::Knot &k){return bead(k.p,sheen(k.n,k.col),k.n);};
 float from[sidesMost],to[sidesMost];static Corner row[2][sidesMost];
 for(int i=0;i<=S;i++)from[i]=float(first);
 const int start=int(fl(least)),end=int(fl(most))+1;
 for(int h=0;h<=2*(end-start)+1;h++){
  // h even: the light before a dark stripe. h odd: the stripe itself.
  const bool dark=h&1,rest=h==2*(end-start)+1;const float n=float(start+h/2);
  float span=0;
  for(int i=0;i<=S;i++){to[i]=rest?float(last):mx(from[i],cross1(dark?hi:lo,i,n));span=mx(span,to[i]-from[i]);}
  if(span<1e-4f)continue;
  const bool light=rest?false:dark;
  const int parts=int(mx(1,fl(span/2.3f+.95f)));
  if(!bodyChip::grid(S,parts,[&](int i,int e){return corner(mix(from[i],to[i],float(e)/parts),i,light);}))for(int e=0;e<=parts;e++){
   Corner *now=row[e&1],*old=row[!(e&1)];const float u=float(e)/parts;
   for(int i=0;i<=S;i++)now[i]=made(corner(mix(from[i],to[i],u),i,light));
   if(e)for(int i=0;i<S;i++){
    if(to[i]-from[i]>1e-4f)soft(old[i],old[i+1],now[i]);
    if(to[i+1]-from[i+1]>1e-4f)soft(old[i+1],now[i+1],now[i]);
   }
  }
  for(int i=0;i<=S;i++)from[i]=to[i];
 }
 for(int g=0;g<2;g++)if(g?capB:capA){
  const int r=g?N-1:0;const V tip=g?tipB:tipA,d=norm(tip-centre(g?N-2:1));
  Spot q=sleeve.at[r][0],o=sleeve.at[r][S/2];q.y=(q.y+o.y)*.5f;q.z=(q.z+o.z)*.5f;q.side=q.top=0;
  const ZebraBand z=skin.band(q);const bool dark=ab(z.at-fl(z.at+.5f))<.5f*z.wide;
  auto colour=[&](const Spot &s){return dark?skin.dark(s):skin.light(s);};
  const bodyChip::Knot top={tip,d,colour(q)};
  auto knot=[&](int i){return bodyChip::Knot{sleeve.p[r][i],normal[r][i],colour(sleeve.at[r][i])};};
  if(bodyChip::grid(S,1,[&](int i,int j){return j==g?top:knot(i);}))continue;
  const Corner c=made(top);
  for(int i=0;i<=S;i++)row[0][i]=made(knot(i));
  for(int i=0;i<S;i++)g?soft(row[0][i],row[0][i+1],c):soft(c,row[0][i+1],row[0][i]);
 }
}
// The legs of fauna.h with a skin that carries stripes. skin(fore,side) gives
// the ZebraSkin of one leg. `at` must rise towards the foot.
template<class Skin,class Boot> void zebraLegs(const Beast &b,Skin skin,Boot boot){
 const Plan &q=b.plan;const Move &m=b.move;const float k=b.k;
 for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2){
  const Leg &l=i>0?q.fore:q.hind;
  Foot f=foot(m,i,j,l.z);
  V hip=trunk(b,l.x,l.z)+axisY*(j*l.y);
  const float stand=mx(.012f,l.r[4]*.55f);
  // A stance under the joint. Running, the feet come in under the middle.
  float side=l.y*(1-.34f*mx(m.trot,m.gallop))+l.splay;
  V sole=pos(l.x+f.reach+.09f*b.brace*i,j*(side+.05f*b.brace),stand+f.lift);
  if(!foldBody){
   sole.z+=(legSupport(sole.x,sole.y,b.z,k*.22f)-origin.z);
   if(b.rest>0){
    // Folded under: forelegs tucked back or laid ahead, hind feet beside it.
    const bool paws=q.way==Way::Paw||q.way==Way::Scurry||q.way==Way::Hop;
    V lie=pos(l.x+(i>0?paws?.62f*l.cannon+.55f*l.middle:.34f*l.middle:.42f*l.middle),j*(l.y+(i>0?.25f:.9f)*l.r[0]),stand*.9f);
    sole=mix(sole,lie,b.rest);
   }
  }
  // The lower bone leans with the leg and folds back as the foot lifts.
  V up=norm(hip-sole),ahead=axisX*(1/k);
  const float tilt=(i>0?.02f:l.lean)*(1-b.rest);
  V bone=norm(norm(up*.45f+axisZ*(.55f/k))-ahead*tilt+ahead*(f.fold*(i>0?1.25f:.95f)));
  if(b.rest>0){
   const bool paws=q.way!=Way::Hoof&&q.way!=Way::Pace;
   V laid=norm(ahead*(i>0?paws?-1.f:1.f:-1.f)+axisZ*((i>0?.12f:.35f)/k));
   bone=norm(mix(bone,laid,b.rest));
  }
  V hock=sole+bone*(l.cannon*k);
  V bent=bendAt(hip,hock,l.upper*k,l.middle*k,(i>0?ahead*-1.f:ahead)*(1-l.sprawl)+axisY*(j*1.1f*l.sprawl/k)+axisZ*(.8f*l.sprawl/k)+axisY*(j*(.10f+.35f*b.rest)/k)+axisZ*(b.rest*(i>0?.5f:.9f)/k));
  if(foldBody>0){V knee,end;care::fold(i,j,hip,l.z,knee,end);bent=knee;sole=end;hock=mix(knee,end,.42f)-axisX*(.05f*l.z);}
  care::segment(i,j,0,hip,hock);
  // One skin from hip to foot, rounded over each joint.
  const V J[4]={hip,bent,hock,sole};
  auto path=[&](float t){
   const int s=int(mn(2,fl(t)));const float u=t-s;V p=mix(J[s],J[s+1],u);
   const float soft=.24f;
   if(u<soft&&s>0){const float e=(soft-u)/soft;p=p+(mix(J[s],J[s-1],soft)-J[s]+(mix(J[s],J[s+1],soft)-J[s]))*(.25f*e*e);}
   if(u>1-soft&&s<2){const float e=(u-1+soft)/soft;p=p+(mix(J[s+1],J[s],soft)-J[s+1]+(mix(J[s+1],J[s+2],soft)-J[s+1]))*(.25f*e*e);}
   return p;
  };
  // Thigh and forearm carry the muscle. The joints are bone under skin.
  const float r0=l.r[0],r1=l.r[1],r2=l.r[2],r3=l.r[3],r4=l.r[4];
  const float T0[]={0,.14f,.48f,1,1.45f,2,2.5f,3},R0[]={r0*.62f,r0*.88f,mix(r0,r1,.28f),r1,mix(r1,r2,.55f),r2*1.06f,r3,r4};
  const float D0[]={l.deep*1.15f,l.deep*1.22f,l.deep*1.10f,mix(l.deep,1,.35f),i<0?1.12f:1.06f,1.16f,1.05f,1.08f};
  const int each=b.close?5:b.near?3:2,total=each*3;
  // The same leg standing still, so a stripe on the flank runs on over the thigh.
  float RX[4],RZ[4];
  {
   const float hx=l.x,hz=l.z,sx=l.x,sz=stand,lean=i>0?.02f:l.lean;
   const V bone0=norm(V{-lean,0,1}),hock0=V{sx,0,sz}+bone0*l.cannon,bent0=bendAt(V{hx,0,hz},hock0,l.upper,l.middle,V{i>0?-1.f:1.f,0,0});
   const V q0[4]={{hx,0,hz},bent0,hock0,{sx,0,sz}};for(int e=0;e<4;e++){RX[e]=q0[e].x;RZ[e]=q0[e].z;}
  }
  auto part=[&](int from,int to){
   open(b.legSides);
   for(int a=from;a<=to;a++){
    const float t=3.f*a/total;V c=path(t),d=norm(path(mn(3,t+.04f))-path(mx(0,t-.04f)));
    V s=norm(axisY-d*dot(axisY,d)),front=cross(d,s);
    const float w=curve(R0,T0,8,t),h=w*curve(D0,T0,8,t);
    // The top of the limb lies under the skin of the flank and comes out of
    // it gradually, so it reads as muscle and not as a part put on.
    const float in=sq(mx(0,1-t/.42f));c=c-axisY*(j*in*(.30f*l.y+.55f*r0));
    // top is the front of the leg, bottom its back: a calf sits behind.
    ring(c,s*k,front*k,w,h,h*(i<0&&t<1.7f?1.14f:1.04f),{t/3,l.x,j*l.y,mix(l.z,0,t/3),0,0});
    const int s0=int(mn(2,fl(t)));const float dx=RX[s0+1]-RX[s0],dz=RZ[s0+1]-RZ[s0],dl=1/root(dx*dx+dz*dz);
    for(int e=0;e<=sleeve.sides;e++){
     Spot &q=sleeve.at[sleeve.n-1][e];
     q.x=mix(RX[s0],RX[s0+1],t-s0)-h*q.top*dz*dl;q.y=j*l.y+w*q.side;q.z=mix(RZ[s0],RZ[s0+1],t-s0)+h*q.top*dx*dl;
    }
    if(t<1){const int row=sleeve.n-1;for(int e=0;e<=sleeve.sides;e++){V &p=sleeve.p[row][e];p=flush(b,l,hip,p,i>0?sm(.40f,1.05f,t):sm(.10f,.95f,t),sleeve.under[row][e]);}sleeve.share[row]=1-sm(.25f,.95f,t);}
   }
  };
  const auto coat=skin(i,j);
  part(0,each*2+1);stitch(coat,true,false,false,true);
  care::segment(i,j,1,hock,sole);
  part(each*2-1,total);stitch(coat,false,true,true,false);
  {
   // Hooves point along the leg in the air and lie flat on the ground.
   V o=origin,x=axisX,z=axisZ;const float a=-.75f*f.fold*(b.rest>0?0:1);
   origin=sole-axisZ*stand;
   if(!foldBody&&a){axisX=x*cos1(a)+z*sin1(a);axisZ=z*cos1(a)-x*sin1(a);origin=sole-axisZ*stand;}
   if(foldBody>0){V d=norm(sole-hock)*k;axisZ=d*-1.f;axisX=norm(cross(axisY,axisZ))*k;if(dot(axisX,x)<0)axisX=axisX*-1.f;origin=sole-axisZ*stand;}
   boot(i,j,l);
   origin=o;axisX=x;axisZ=z;
  }
  care::finishLeg();
 }
}
// Height among the stripes of the hindquarters: broad over the rump, finer down
// to the hoof. 0 at the back.
float zebraDown(float z){
 return z>.8f?6.f*(1.24f-z):z>.5f?2.64f+9.f*(.8f-z):5.34f+11.5f*(.5f-z);
}
// The stripes of the trunk stand upright, and lean back more and more over the
// rump until they lie level on the thigh.
float zebraTrunk(float x,float z){
 return (x<-.2f?-1.52f+4.5f*(x+.2f):7.6f*x)-sm(-.02f,-.40f,x)*zebraDown(z);
}
// An upright brush along the crest, one narrow ridge of hair with a ragged edge
// that carries the stripes of the neck on to its dark tips. spine is the height
// of the soft fringe that a foal has along its whole back, or 0.
template<class Skin> void zebraMane(const Beast &b,float height,float ragged,float spine,Skin skin){
 const WildHorseNeck neck(b);const Move &m=b.move;const Station *s=b.plan.body;const int n=b.plan.all;
 float X[24],Z[24];for(int i=0;i<n;i++){X[i]=s[i].x;Z[i]=s[i].z+s[i].up;}
 const float a=spine>0?.10f:neck.from-.13f,z=neck.full+.012f;const int rows=b.close?spine>0?44:32:b.near?18:6;
 open(b.close?5:4);
 for(int i=0;i<=rows;i++){
  const float u=float(i)/rows,t=mn(neck.full,mix(a,z,u));
  const V along=norm(neck.mid(mn(neck.full,t+.02f))-neck.mid(mx(0,t-.02f))),side=norm(axisY-along*dot(axisY,along)),up=cross(along,side);
  const float tooth=b.near?.5f+.5f*sin1(i*2.4f+sin1(i*1.7f)):.5f;
  const float grow=spine>0?mix(spine/height*sm(-.02f,.08f,u),1,sm(neck.from-.10f,neck.from+.16f,t)):sm(-.02f,.30f,u);
  const float h=height*grow*(1-.22f*sm(.80f,1,u))*(1-ragged*tooth);
  // It gives a little to every step, and lies back in the wind of a gallop.
  const float back=.10f+.45f*m.gallop+.06f*m.trot*m.wave(2,-.3f*u),tip=.10f*m.wave(1,-.3f*u)+.03f*sin1(T*1.3f+5*u+TAU*b.idle.seed);
  const V stand=norm(up-along*back+side*tip);
  const float crest=curve(neck.Up,neck.at,n,t);
  ring(neck.mid(t)+up*((crest-.012f)*b.k)+along*((mix(a,z,u)-t)*b.k),side*b.k,stand*b.k,.016f+.10f*h,h+.006f,.02f,{t/neck.full,curve(X,neck.at,n,t),0,curve(Z,neck.at,n,t)-.02f,0,0});
 }
 stitch(skin);
}
// A short-haired dock with rings of stripe, and a tuft of long hair.
void zebraTail(const Beast &b,float length,float full,V light,V dark,V shine){
 const Station &s=b.plan.body[0];const Move &m=b.move;
 constexpr int most=9;V c[most],p[most];float r[most];
 const int n=b.close?most:b.near?7:5,strands=b.close?4:b.near?2:1;
 const float time=T*1.7f+TAU*b.idle.seed;
 // Every strand follows the same dock and leaves it half way down.
 auto way=[&](float v,float late,float out){
  float a=mix(-.50f,-1.47f,sm(0,.36f,v))+.20f*m.trot*(1-m.gallop)*(1-.5f*v)+m.gallop*(.95f-.35f*v);
  a+=(.05f+.10f*m.gallop)*m.wave(2,-.45f*v-late)*v;
  if(b.rest>0)a=mix(a,mx(-.9f,-1.1f*(1-v)),b.rest);
  if(foldBody>0)a=mix(a,-.25f,foldBody);
  const float w=(.07f+.16f*v)*sin1(time-2.2f*v-late*3)*(1-.5f*b.rest)+.13f*m.wave(1,-.35f*v-late)*(.3f+v)+out;
  return axisX*(-cos1(a)*cos1(w))+axisY*sin1(w)+axisZ*(sin1(a)*cos1(w));
 };
 auto clear=[&](V q){const float low=dot(q-origin,axisZ)/dot(axisZ,axisZ)-.03f;return low<0&&!foldBody?q-axisZ*low:q;};
 c[0]=trunk(b,s.x+.035f,s.z+.40f*s.up);r[0]=.040f;
 for(int i=1;i<n;i++){c[i]=clear(c[i-1]+way(.56f*(i-.5f)/(n-1),0,0)*(.56f*length/(n-1)));r[i]=mix(.036f,.020f,float(i)/(n-1));}
 hose(c,r,n,zebraSkin([&](const Spot &q){return ZebraBand{b.far?0:6.5f*q.u,.5f*sm(1.1f,.7f,q.u)};},[&](const Spot&){return dark;},[&](const Spot &q){return mix(light,dark,sm(.80f,1,q.u));}),b.close?6:4);
 for(int h=0;h<strands;h++){
  const float out=strands>1?float(h)/(strands-1)*2-1:0,late=.05f*(h*3%strands),reach=length*(.56f-.12f*ab(out)-.05f*(h&1));
  const int from=int((n-1)*(h&1?.60f:.78f)),steps=b.close?5:4;
  p[0]=c[from];r[0]=.018f*full;
  for(int i=1;i<=steps;i++){
   const float u=float(i)/steps;
   p[i]=clear(p[i-1]+way(.50f+.5f*u,late,out*(.24f+.12f*m.gallop)*(1-1.5f*u))*(reach/steps));
   r[i]=full*(strands>1?1:1.6f)*mix(.030f,.040f,sm(0,.5f,u))*(1-.93f*sq(sm(.4f,1,u)));
  }
  const V tone=mix(dark,shine,.2f+.6f*(h&1));
  hose(p,r,steps+1,[&](const Spot &q){return tone*(1.06f-.14f*q.u);},b.close?5:4,.9f);
 }
}
// Large rounded ears, white with a dark band and a dark tip.
void zebraEar(const Beast &b,V base,V tip,float w,V light,V dark,V inner){
 for(int j=-1;j<=1;j+=2){
  const float t=b.idle.twitch(j),back=.45f*b.move.gallop,tall=tip.z-base.z,k=b.k;
  const V p=pos(base.x,j*base.y,base.z),q=pos(tip.x-back*tall-.18f*t*w,j*(tip.y+.35f*t*w),tip.z-.12f*t*w-.2f*back*tall),d=q-p,f=norm(d);
  const float len=root(dot(d,d))/k,ahead=.45f-.5f*b.move.gallop;
  V face=axisX*(ahead/k)+axisY*(j*root(1-ahead*ahead)/k);face=norm(face-f*dot(face,f));const V side=cross(face,f);
  if(b.far){rod(p,q,k*w*.7f,k*w*.2f,mix(light,dark,.45f),3);continue;}
  static constexpr float at[]={0,.2f,.45f,.7f,.88f,1},wide[]={.60f,.86f,1,.84f,.52f,.10f};
  const int n=b.close?7:4;open(b.close?8:6);
  for(int i=0;i<=n;i++){
   const float u=float(i)/n,s=curve(wide,at,6,u)*w;
   ring(p+f*(k*len*u)-face*(k*.34f*w*sin1(PI*mn(1,u*.95f))*.5f),side*k,face*k,s,s*mix(.10f,.02f,u),s*.46f,{u,0,0,0,0,0});
  }
  auto hollow=[&](const Spot &s,V outer){return mix(outer,mix(inner,light,.6f*sm(.55f,1,ab(s.side))),sm(-.05f,.35f,s.top));};
  stitch(zebraSkin([](const Spot &s){return ZebraBand{s.u<.6f?s.u/.42f:1.43f+(s.u-.6f)/.42f,s.u<.6f?.42f:mix(.42f,.96f,sat((s.u-.6f)*5))};},[&](const Spot &s){return hollow(s,dark);},[&](const Spot &s){return hollow(s,light);}));
 }
}
void draw15(const Call &a){
 const bool foal=a.self.young(),stallion=a.self.male()&&!foal&&a.self.grown>.6f;
 Station body[]={
  {-.665f,1.050f,.075f,.095f,.150f},{-.585f,1.045f,.182f,.172f,.235f},{-.41f,1.020f,.234f,.232f,.258f},{-.14f,.985f,.228f,.250f,.262f},
  {.10f,.975f,.232f,.250f,.285f},{.30f,1.000f,.210f,.262f,.282f},{.45f,1.065f,.162f,.246f,.226f},
  {.575f,1.215f,.112f,.206f,.182f},{.700f,1.375f,.088f,.160f,.146f},{.800f,1.510f,.076f,.102f,.108f}};
 // A foal is short in the back and long in the leg.
 const float short0=foal?.90f:1;
 for(int i=0;i<10;i++){
  Station &s=body[i];
  if(stallion&&i>6){s.up*=1.06f;s.down*=1.06f;s.w*=1.12f;}
  if(!stallion&&!foal&&i>1&&i<6){s.down*=1.05f;s.w*=1.02f;}
  if(foal){s.x*=short0;s.down*=i>6?.88f:.76f;s.w*=.86f;if(i>6)s.up*=.86f;}
 }
 const float slim=foal?1.10f:1,narrow=foal?.88f:1;
 const Plan plan={body,7,10,
  {-.43f*short0,.112f*narrow,1.07f,.31f,.395f,.425f,.13f,{.134f,.086f,.049f*slim,.033f,.038f},1.80f},
  {.325f*short0,.106f*narrow,1.02f,.30f,.38f,.38f,0,{.104f,.068f,.049f*slim,.032f,.038f},1.70f},
  Way::Hoof,.32f,.74f,.50f,1.30f,.32f};
 Beast b=begin(15,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 const V white=foal?rgb(0xe3cba9):rgb(0xf4eee3),cream=foal?rgb(0xc79f75):rgb(0xe6d5bb),black=foal?rgb(0x6b4029):rgb(0x1f1a1b),soot=rgb(0x231d1e),shine=foal?rgb(0x83583c):rgb(0x453c3b);
 float full=0,to=0;
 for(int i=1;i<10;i++){full+=root(sq(body[i].x-body[i-1].x)+sq(body[i].z-body[i-1].z));if(i==6)to=full;}
 // Each animal has its own bends in the stripes.
 const U own=U(b.idle.seed*31);
 auto wander=[&](float x,float y,float z){return .55f*(blot(x,y,z,.21f,own)-.5f);};
 auto stripes=[&](const Spot &s){
  const float on=s.u*full-to;
  ZebraBand q;
  q.at=(on>0?7.6f*body[6].x+9.8f*on:zebraTrunk(s.x,s.z))+wander(on>0?body[6].x+on:s.x,s.y,on>0?1.1f:s.z);
  q.wide=mix(.52f,.46f,sm(-.4f,0,s.x))*mix(1,.30f,sm(-.60f,-1,s.top)*(on>0?.6f:sm(-.35f,-.15f,s.x)));
  return q;
 };
 auto light=[&](const Spot &s){
  V c=mix(white,cream,.55f*sm(.25f,1,s.top)+.35f*sm(.1f,-.5f,s.x));
  // The dark line of the back.
  if(s.u*full<to)c=mix(c,black,.75f*sm(.965f,1,s.top));
  return c;
 };
 auto dark=[&](const Spot &s){return black*(1+.10f*s.top);};
 hide(b,a.x,a.y,a.heading,a.id,zebraSkin(stripes,dark,light));
 auto hoofed=[&](int,int,const Leg &l){wildHorseHoof(b,l,rgb(0x39322f),foal?mix(soot,black,.5f):soot);};
 if(b.far){
  // From here the stripes of a leg run together.
  const V grey=mix(white,black,.36f);
  legs(b,[&](const Spot &s){const ZebraBand q=stripes(s);return ab(q.at-fl(q.at+.5f))<.5f*q.wide?black:white;},[&](const Spot &s,int,int){return mix(grey,black,sm(.80f,.97f,s.u));},hoofed);
 }else{
  b.legSides=b.close?7:5;
  zebraLegs(b,[&](int i,int j){return zebraSkin([&plan,&wander,i,j](const Spot &s){
   ZebraBand q;const float in=mix(.55f,1,sm(-.7f,.2f,s.side*j));
   if(i<0){const float x=mix(plan.hind.x,s.x,sm(.45f,.80f,s.z));q.at=-zebraTrunk(x,mx(.13f,mn(1.f,s.z)))-wander(x,s.y,s.z);q.wide=.52f*in;}
   else{
    // Over the forearm they meet in points under the last stripe of the shoulder.
    const float over=s.z+.75f*ab(s.x-plan.fore.x)*sm(.45f,.75f,s.z);
    q.at=(over>.9f?.9f:over>.6f?9.f*(1.f-over):3.6f+11.5f*(.6f-mx(.13f,over)))-wander(s.x,s.y,s.z);q.wide=.50f*in;
   }
   return q;
  },[&](const Spot&){return black;},[&](const Spot &s){return mix(mix(white,cream,.25f),foal?mix(soot,black,.5f):soot,sm(.205f,.165f,s.z));});},hoofed);
 }
 const V tip=mix(cream,black,.6f);
 zebraMane(b,foal?.085f:stallion?.125f:.115f,foal?.40f:.13f,foal?.030f:0,zebraSkin([&](const Spot &s){ZebraBand q=stripes({s.u,s.x,0,s.z,0,1});q.wide=.55f;return q;},
  [&](const Spot&){return black;},[&](const Spot &s){return mix(white,tip,.6f*sm(.75f,1,s.top));}));
 zebraTail(b,foal?.55f:.84f,foal?.75f:1,white,black,shine);
 {
  Head head(b);const float g=foal?1.05f:1,l=foal?.88f:1;
  const Station skull[]={
   {-.085f,-.012f,.046f,.050f,.070f},{-.025f,-.002f,.077f*g,.080f*g,.116f},{.060f*l,-.008f,.098f*g,.084f*g,.148f*(foal?.88f:1)},{.145f*l,-.014f,.091f*g,.077f*g,.138f*(foal?.88f:1)},
   {.235f*l,-.020f,.068f,.064f,.096f},{.325f*l,-.027f,.057f,.056f,.071f},{.410f*l,-.034f,.061f,.055f,.066f},{.460f*l,-.043f,.052f,.044f,.055f},{.486f*l,-.049f,.030f,.026f,.034f}};
  const V tan=foal?rgb(0x8d5f40):rgb(0x7a543c);
  // Level lines on the brow and nose, bending down over the cheeks.
  shell(b,skull,9,zebraSkin([&](const Spot &s){
   const float round=mn(1.25f,root(mx(0,1-s.top)));
   return ZebraBand{(b.far?13.f:18.f)*mn(.36f,s.x/l)+(b.far?2.f:2.8f)*round+.35f*(blot(s.x,s.y,s.z,.10f,own)-.5f),mix(.46f,.36f,sm(.3f,-.9f,s.top))};
  },[&](const Spot &s){return mix(black,soot,sm(.26f,.38f,s.x/l));},[&](const Spot &s){
   const V c=mix(white,tan,.75f*sm(.235f,.325f,s.x/l)*sm(-.9f,.4f,s.top));
   return mix(c,soot,sm(.300f,.375f,s.x/l));
  }),16,13);
  eye(b,.118f*l,.074f*g,.028f,foal?.034f:.031f,rgb(0x3a2115),black,1.35f,.26f,.66f);
  if(b.near)for(int j=-1;j<=1;j+=2)oval(pos(.446f*l,j*.037f,-.026f),{.017f,.012f,.014f},rgb(0x0a0708),7);
  line(b,{.478f*l,.020f,-.066f},{.385f*l,.058f,-.060f},.0038f,rgb(0x0d090a));
  zebraEar(b,{-.024f,.050f,.058f},{-.050f,.080f,.222f},.053f,white,black,mix(cream,rgb(0x5a4238),.6f));
  // The brush runs on between the ears.
  if(b.near){
   const int locks=b.close?4:2;
   for(int i=0;i<locks;i++){
    const float v=float(i)/(locks-1),back=.5f*b.move.gallop;
    lock(pos(-.060f+.085f*v,(i&1?1:-1)*.007f,.060f),axisZ+axisX*(-.25f+.6f*v-back),axisZ+axisX*(-.35f+.9f*v-back),(foal?.075f:.115f)-.035f*v,.024f,i%3==1?mix(white,black,.25f):black,2);
   }
  }
 }
 sexed(b,-.42f,.80f,.6f,rgb(0x4a3f3d));
}
}
