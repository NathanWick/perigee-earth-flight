#pragma once
#include "red-deer.h"
#include "grey-wolf.h"
#include "brown-bear.h"
// Elk, or wapiti. Heavier than a red deer: a pale tan body between a dark
// shaggy neck and a cream rump, on dark legs. Bulls carry long beams that
// sweep back over the shoulders. Calves are spotted.
namespace beasts {
// One antler. len is the length of the beam in rig units. All tines grow from
// the front of the beam. The fourth is the longest.
void elkAntler(const Beast &b,V burr,int j,int points,float len,V horn,V tip){
 static constexpr float U[]={0,.17f,.38f,.60f,.81f,1},A[]={0,-.09f,-.25f,-.49f,-.76f,-1.f},O[]={0,.16f,.35f,.47f,.50f,.43f},H[]={0,.17f,.37f,.53f,.61f,.64f};
 const V X=axisX,Y=axisY*float(j),Z=axisZ;const float k=b.k;
 auto beam=[&](float u){return burr+(X*curve(A,U,6,u)+Y*curve(O,U,6,u)+Z*curve(H,U,6,u))*len;};
 const float thick=.013f+.0185f*len;
 auto width=[&](float u){return thick*(points<2?1-.9f*u:1-.50f*u-.36f*sq(sq(u)));};
 auto stain=[&](float v){return mix(horn,tip,sm(.50f,1,v)*.95f);};
 if(b.near)oval(burr+Z*.004f,V{1.5f,1.45f,.62f}*thick,horn*.8f,b.close?7:5);
 if(b.far){
  V p=burr;for(int i=1;i<=4;i++){V q=beam(i*.25f);rod(p,q,k*width((i-1)*.25f)*1.1f,k*width(i*.25f)*1.1f,horn,3);p=q;}
 }else{
  const int n=b.close?9:6;V c[10];float w[10];
  for(int i=0;i<n;i++){const float u=float(i)/(n-1);c[i]=beam(u);w[i]=width(u);}
  hose(c,w,n,[&](const Spot &s){return stain(points<2?s.u:s.u*.98f)*(.93f+.14f*(int(s.side*8+9)&1));},b.close?6:4);
 }
 struct Tine {float at,x,y,z,size;};
 // In the order in which they come with age.
 static constexpr Tine all[]={{.025f,.95f,.34f,.10f,.36f},{.57f,.50f,.12f,.85f,.40f},{.33f,.78f,.42f,.42f,.29f},{.095f,.88f,.52f,.28f,.35f},{.78f,.22f,.05f,.95f,.27f},{.91f,.10f,-.35f,.90f,.17f},{.45f,.62f,-.25f,.60f,.16f}};
 for(int i=0;i<points-1&&i<7;i++){
  const Tine &t=all[i];const V p=beam(t.at),dir=norm(X*t.x+Y*t.y+Z*t.z),lift=norm(Z-X*.18f);
  const float size=len*t.size,r=mn(thick*.70f,width(t.at)*.82f);
  if(b.far){rod(p,p+norm(dir+lift*.6f)*(size*k),k*r,k*r*.15f,mix(horn,tip,.45f),3);continue;}
  const int n=b.close?4:3;V c[5];float w[5];c[0]=p;w[0]=r*1.1f;
  for(int e=1;e<n;e++){
   const float u=float(e)/(n-1),v=(e-.5f)/(n-1);
   c[e]=c[e-1]+norm(dir*(1-.72f*v)+lift*(1.0f*v))*(size*k/(n-1));w[e]=r*(1-.50f*u-.46f*u*u*u);
  }
  hose(c,w,n,[&](const Spot &s){return stain(s.u);},b.close?4:3);
 }
}
// Rows of pale spots on a calf. Four to a side, looser further down.
void elkSpots(const Beast &b,V pale,V fur){
 const RedDeerSkin skin(b);
 for(int j=-1;j<=1;j+=2)for(int row=0;row<4;row++)for(int i=0;i<9;i++){
  const U h=hash(U(i*11+row*53+(j>0?307:0)+29));
  const float r1=rand1(h),r2=rand1(h^0x51u),r3=rand1(h^0xa7u);
  if(row&&r3<.14f)continue;
  const float u=.115f+(i+.5f*(row&1)+.5f*(r1-.5f)*(row?1:.4f))*.056f,up=(row==0?1.27f:row==1?.90f:row==2?.50f:.12f)+.2f*(r2-.5f)*(row?1:.3f);
  const auto p=skin(u);V n;const V c=skin.on(p,j>0?up:PI-up,n)+n*(b.k*.004f);
  const V x=norm(p.along-n*dot(p.along,n)),y=cross(n,x);
  const float size=b.k*(.0125f+.007f*r3-.001f*row);const int sides=b.close?7:5;
  const Corner m=bead(c,sheen(n,pale),n);const U rim=sheen(n,mix(pale,fur,.4f));Corner last={};
  for(int e=0;e<=sides;e++){
   const float g=TAU*(e%sides)/sides;Corner q=bead(c+x*(size*1.2f*cos1(g))+y*(size*sin1(g))-n*(b.k*.0015f),rim,n);
   if(e)soft(m,last,q);last=q;
  }
 }
}
// How far along the skin a place on the trunk is, measured as hide() does.
float elkAlong(const Beast &b,float x){
 const Station *q=b.plan.body;float full=0,here=0;
 for(int i=1;i<b.plan.all;i++){
  const float d=root(sq(q[i].x-q[i-1].x)+sq(q[i].z-q[i-1].z));
  here+=d*sat((x-q[i-1].x)/mx(1e-4f,q[i].x-q[i-1].x));full+=d;
 }
 return here/full;
}
// Lets thigh and shoulder grow out of the flank without an edge. legs() draws
// a ring from the sleeve and asks for its colours by reference, so the place
// of a corner is known here. Near the trunk's skin a corner takes the colour
// and the light of the trunk beside it. Further out it keeps its own.
template<class Coat> V elkBlend(const Beast &b,const Leg &l,const Spot &s,V own,Coat coat){
 const long at=long(&s-&sleeve.at[0][0]);
 if(at<0||at>=ringsMost*sidesMost||s.u>.42f)return own;
 const int row=int(at/sidesMost),i=int(at%sidesMost),S=sleeve.sides;
 const V p=sleeve.p[row][i];const float g=1/dot(axisZ,axisZ);
 const V o=p-trunk(b,l.x,l.z);const float x=l.x+dot(o,axisX)*g,y=dot(o,axisY)*g,z=l.z+dot(o,axisZ)*g;
 const Station *q=b.plan.body;const int n=b.plan.torso+1;
 int e=0;while(e<n-2&&x>q[e+1].x)e++;
 const float u=sat((x-q[e].x)/mx(1e-4f,q[e+1].x-q[e].x)),mid=mix(q[e].z,q[e+1].z,u);
 const float w=mix(q[e].w,q[e+1].w,u),h=z>mid?mix(q[e].up,q[e+1].up,u):mix(q[e].down,q[e+1].down,u);
 const float a=y/w,c=(z-mid)/h,far=mx(1e-3f,root(a*a+c*c));
 const float near=edge(1.45f,1.08f,far)*edge(.42f,.30f,s.u);
 if(near<=0)return own;
 auto lit=[&](V m){return 1.02f+sat(dot(m,sun)*.78f+.2f+m.z*.18f);};
 const V round=sleeve.p[row][(i+1)%S]-sleeve.p[row][(i+S-1)%S],along=sleeve.p[int(mn(sleeve.n-1,row+1))][i%S]-sleeve.p[int(mx(0,row-1))][i%S];
 const V mine=norm(cross(along,round)*-1.f),skin=norm(axisY*(a/far/w)+axisZ*(c/far/h));
 const float light=mx(.62f,mn(1.5f,lit(skin)/lit(mine)));
 const Spot flank={elkAlong(b,x),x,y,z,a/far,mx(-.62f,c/far)};
 return mix(own,coat(flank)*light,near);
}
void draw1(const Call &a){
 const bool calf=a.self.young(),bull=a.self.male()&&a.self.grown>.6f;
 Station body[]={
  // x, z, half width, up, down
  {-.625f,1.010f,.082f,.085f,.125f},{-.555f,1.035f,.155f,.140f,.210f},{-.39f,1.035f,.202f,.170f,.258f},{-.12f,1.010f,.208f,.178f,.275f},
  {.09f,1.000f,.212f,.196f,.300f},{.26f,1.005f,.192f,.215f,.312f},{.43f,1.040f,.146f,.194f,.255f},
  // neck
  {.555f,1.165f,.104f,.140f,.175f},{.675f,1.340f,.080f,.098f,.122f},{.775f,1.520f,.069f,.082f,.086f}};
 if(bull){
  body[4].up=.205f;body[5].w=.206f;body[5].up=.225f;body[5].down=.330f;body[6]={.44f,1.045f,.174f,.200f,.295f};
  body[7]={.575f,1.165f,.146f,.156f,.232f};body[8]={.700f,1.330f,.118f,.116f,.180f};body[9]={.805f,1.495f,.082f,.082f,.112f};
 }
 if(calf){
  for(int i=0;i<7;i++){body[i].x*=.92f;body[i].down*=.80f;body[i].w*=.86f;}
  body[5].up=.198f;body[6].up=.180f;
  body[7]={.505f,1.145f,.086f,.122f,.138f};body[8]={.600f,1.290f,.068f,.086f,.093f};body[9]={.678f,1.435f,.060f,.072f,.070f};
 }
 Plan plan={body,7,10,
  // joint x, y, z, three bones, lean, half widths, depth
  {-.40f,.114f,1.10f,.43f,.43f,.35f,.16f,{.122f,.074f,.044f,.0255f,.0310f},1.62f},
  {.29f,.106f,1.04f,.40f,.37f,.31f,.0f,{.106f,.059f,.041f,.0245f,.0310f},1.50f},
  Way::Hoof,.40f,bull?.34f:.40f,.40f,1.28f,.36f};
 if(calf){
  plan.hind.x*=.92f;plan.fore.x*=.92f;plan.hind.y*=.86f;plan.fore.y*=.86f;plan.headLength=.315f;
  for(int i=0;i<2;i++){Leg &l=i?plan.fore:plan.hind;l.r[0]*=.76f;l.r[1]*=.86f;l.r[2]*=.96f;}
 }
 if(!foldBody&&resting>0){
  // Folded, the bones slope away under the body and show shorter.
  Leg &h=plan.hind,&f=plan.fore;const float r=resting;
  h.z+=.05f*r;h.upper-=.05f*r;h.middle-=.07f*r;h.cannon-=.08f*r;h.sprawl=-.34f*r;h.r[1]+=.010f*r;h.r[0]+=.010f*r;h.deep-=.25f*r;h.y-=.016f*r;
  f.z+=.05f*r;f.upper-=.10f*r;f.middle-=.07f*r;f.cannon-=.05f*r;f.sprawl=-.34f*r;
 }
 Beast b=begin(1,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 if(b.close)b.legSides=8;
 const V fur=rgb(calf?0xa87a4e:bull?0xb8966a:0xb08a5c),back=rgb(calf?0x7c5434:0x94704a),cream=rgb(0xe2cda2),mane=rgb(calf?0x8a5f3c:bull?0x4a3120:0x6a4629);
 const V under=rgb(calf?0xcdb088:0x7d5b3c),shin=rgb(calf?0x8d6440:0x58402b),black=rgb(0x231b1a),bone=rgb(0x5e4431);
 const float dark=calf?.35f:bull?.97f:.88f;
 auto coat=[&](const Spot &s){
  V c=mix(fur,back,edge(.50f,1.f,s.top)*.60f);
  // Darker under the belly, as few other deer are.
  c=mix(c,under,edge(-.62f,-.95f,s.top)*edge(.66f,.5f,s.u)*.8f);
  // The cream rump reaches over the tail, inside a dark border.
  const float rump=s.x+(calf?-.04f:0)-.045f*(1-sq(s.top));
  c=mix(c,back*.70f,edge(-.475f,-.53f,rump)*.60f);
  c=mix(c,cream,edge(-.525f,-.580f,rump));
  c=c*(1+.26f*edge(.05f,-.55f,s.top)*edge(.62f,.54f,s.u));
  // The neck darkens from the shoulder on, further back below.
  const float line=.655f+.045f*s.top+.06f*(blot(s.x,s.y,s.z,.09f)-.5f);
  c=mix(c,mane*(.88f+.24f*blot(s.x*.5f,s.y*2.f,s.z*.4f,.05f)),dark*edge(line-.05f,line+.055f,s.u));
  if(calf&&!b.near)c=mix(c,cream,.20f*edge(-.1f,.3f,s.top)*edge(.62f,.55f,s.u));
  return c*(.95f+.10f*blot(s.x,s.y,s.z,.12f));
 };
 hide(b,a.x,a.y,a.heading,a.id,coat);
 if(b.near&&!calf){
  // Shaggy hair on the neck. It lies towards the shoulder and hangs.
  const int last=sleeve.n-1;
  greyWolfSkin.take(b);
  auto shag=[&](const Spot &s){return s.u>(bull?.63f:.70f)&&s.u<.965f&&(bull||s.top<.1f)?coat(s)*1.02f:V{-1,0,0};};
  brownBearFur(b,int(last*.62f),last-1,-1,bull?.105f:.110f,bull?.024f:.014f,bull?.24f:.11f,.35f,shag,bull&&b.close);
  if(bull){
   // The longest hair hangs from the throat.
   const int rows=b.close?8:5,across=b.close?5:3;
   for(int i=0;i<rows;i++)for(int e=0;e<across;e++){
    const float f=(i+.5f)/rows,v=e-(across-1)*.5f+(i&1?.25f:-.25f);
    const float h=rand1(U(i*17+e*5+3)),sway=.012f*b.move.wave(2,-.4f*f)+.004f*sin1(1.3f*T+TAU*(b.idle.seed+f));
    greyWolfTuft(last*mix(.70f,.97f,f),.75f+v*(b.close?.055f:.09f),-1,mix(.21f,.15f,f)*(.85f+.3f*h),b.close?.026f:.036f,mix(.085f,.060f,f)*(1-.12f*ab(v)),sway,.92f+.2f*h,coat);
   }
  }
 }
 if(calf&&b.near)elkSpots(b,cream,fur);
 // Reaching the grass, the shoulders sink between the blades.
 plan.fore.upper-=.55f*b.dip;plan.fore.middle-=.25f*b.dip;
 V grown={};
 legs(b,[&](const Spot &){return grown;},[&](const Spot &s,int i,int){
  Spot beside=onTrunk(b,s);beside.u=elkAlong(b,s.x);
  V c=mix(coat(beside),mix(fur,shin,edge(.24f,.56f,s.u)*.92f),edge(.16f,.36f,s.u));
  c=mix(c,shin*.82f,.5f*edge(.35f,.95f,s.top)*edge(.45f,.7f,s.u));
  // The rump patch runs down the back of the thighs.
  if(i<0)c=mix(c,cream,.9f*(1-b.rest)*edge(-.50f,-.58f,s.x)*edge(.40f,.26f,s.u)*edge(.12f,.24f,s.u));
  if(i<0)c=mix(c,fur,.6f*edge(.09f,.02f,ab(s.u-.74f))*edge(.2f,-.6f,s.top));
  return grown=elkBlend(b,i>0?plan.fore:plan.hind,s,c,coat);
 },[&](int,int,const Leg &l){
  hoof(b,l,true,black,shin*.8f);
  if(b.close&&b.rest<.3f)for(int j=-1;j<=1;j+=2)rod(pos(-.020f,j*.015f,.085f),pos(-.046f,j*.018f,.060f),b.k*.011f,b.k*.004f,black,4);
 });
 Tail t={.13f,-.55f,-.8f,.042f,.034f,.3f,.22f,3.1f};
 t.rise+=1.2f*b.move.gallop;
 tail(b,t,[&](const Spot &s){return cream*mix(.90f,1,edge(-.4f,.4f,s.top));});
 {
  // A running bull lifts his nose and lays the antlers along his back.
  if(bull)b.headAngle-=(.10f*b.move.trot+.14f*b.move.gallop)*(1-b.eat);
  Head head(b);const float full=b.k,big=calf?1.03f:1.07f;b.k*=big;axisX=axisX*big;axisY=axisY*big;axisZ=axisZ*big;
  Station skull[]={{-.062f,-.030f,.050f,.044f,.060f},{-.015f,.008f,.081f,.074f,.096f},{.065f,.012f,.090f,.072f,.104f},{.155f,-.005f,.069f,.055f,.084f},{.255f,-.018f,.055f,.045f,.062f},{.325f,-.022f,.054f,.043f,.052f},{.368f,-.024f,.043f,.034f,.040f}};
  if(calf)for(int i=0;i<7;i++){
   Station &s=skull[i];s.w*=.92f;s.down*=.88f;if(s.x>.06f)s.x=.06f+(s.x-.06f)*.80f;if(i<4){s.w*=1.05f;s.up*=1.10f;}
  }
  const float lip=skull[6].x;const V face=calf?mix(fur,back,.3f):mix(mane,fur,bull?.22f:.45f);
  shell(b,skull,7,[&](const Spot &s){
   V c=mix(face,mane,edge(.2f,.9f,s.top)*edge(.20f,.0f,s.x)*.6f);
   // The back of the skull wears the colour of the neck.
   c=mix(c,mix(fur,mane,dark),edge(.05f,-.03f,s.x));
   c=mix(c,fur,.45f*edge(.05f,.0f,ab(s.x-.09f))*edge(.55f,.0f,ab(s.top-.1f)));
   // The bridge of the nose is dark, the cheeks lighter, the chin pale.
   c=mix(c,face*.78f,edge(.12f,.24f,s.x)*edge(.0f,.7f,s.top)*.7f);
   c=mix(c,fur,.40f*edge(.02f,.12f,s.x)*edge(.1f,-.5f,s.top));
   c=mix(c,cream,.8f*edge(lip-.12f,lip-.05f,s.x)*edge(-.35f,-.75f,s.top));
   return mix(c,mix(mane,black,.6f),edge(lip-.08f,lip-.03f,s.x)*edge(-.45f,.05f,s.top));
  },12,12);
  eye(b,.095f,calf?.076f:.079f,.026f,calf?.031f:.028f,rgb(0x4e2b18),mane,1.35f,.30f,.62f);
  nose(b,lip,-.014f,.034f,.026f,black);
  line(b,{lip+.004f,.012f,-.052f},{lip-.045f,calf?.048f:.053f,-.046f},.0034f,black);
  ear(b,{-.032f,.060f,.050f},calf?V{-.080f,.225f,.150f}:V{-.100f,.235f,.115f},calf?.055f:.056f,mix(mane,fur,.25f),rgb(0xcfb290),0,.35f,.55f);
  if(a.self.horn>0)for(int j=-1;j<=1;j+=2)elkAntler(b,pos(-.004f,j*.045f,.074f),j,j<0?a.self.left:a.self.right,a.self.horn/mx(.05f,a.k),bone,rgb(0xe6d9bd));
  b.k=full;
 }
 sexed(b,-.43f,.80f,.6f,fur);
}
}
