#pragma once
#include "bison.h"
// Farm pig. A long barrel with a gently arched back and round hams on short
// legs, no neck to speak of, a dished face with a flat snout, soft ears that
// tip forward and a curled tail.
namespace beasts {
// A broad soft ear. It stands up from the skull, then folds ahead over the eye.
void pigEar(const Beast &b,V outer,V inner){
 for(int j=-1;j<=1;j+=2){
  // The tips bounce with the steps and flick now and then.
  const float t=b.idle.twitch(j),flap=.014f*b.move.wave(2,.2f)+.012f*b.move.wave(1,.3f)*b.move.gallop;
  const V P[]={pos(-.035f,j*.082f,.082f),pos(-.030f,j*(.130f+.01f*t),.165f),pos(.025f-.03f*t,j*(.190f+.02f*t),.205f+flap),pos(.112f-.03f*t,j*(.205f+.03f*t),.125f+.02f*t+2*flap)};
  if(b.far){const V m=mix(P[1],P[2],.5f);rod(P[0],m,b.k*.040f,b.k*.052f,outer,4);rod(m,P[3],b.k*.052f,0,outer,4);continue;}
  const V wide=norm(axisX)*-.28f+norm(axisY)*(j*.72f)-norm(axisZ)*.60f;
  const int n=b.close?9:5;open(b.close?10:6);
  for(int i=0;i<=n;i++){
   const float u=float(i)/n,v=1-u;
   const V c=P[0]*(v*v*v)+P[1]*(3*v*v*u)+P[2]*(3*v*u*u)+P[3]*(u*u*u);
   const V d=norm((P[1]-P[0])*(v*v)+(P[2]-P[1])*(2*u*v)+(P[3]-P[2])*(u*u));
   const V face=norm(cross(wide,d))*float(j),side=cross(face,d);
   const float w=mx(.003f,.090f*root(mx(0,1-u*u*u))*(.62f+1.2f*u*(1-.72f*u))*(1-.25f*u));
   ring(c-face*(b.k*.016f*sin1(PI*u)),side*b.k,face*b.k,w,w*mix(.16f,.05f,u),mx(.004f,w*.20f),{u,0,0,0,0,0});
   // Both edges curl towards the hollow side.
   for(int e=0;e<=sleeve.sides;e++)sleeve.p[i][e]=sleeve.p[i][e]+face*(b.k*w*.42f*sq(sleeve.at[i][e].side));
  }
  stitch([&](const Spot &s){return mix(outer*mix(1.03f,.95f,s.u),inner,sm(.2f,.7f,s.top)*sm(1.f,.72f,ab(s.side)));});
 }
}
// Single thin hairs on the trunk's skin, lying back. They stand densest along
// the spine.
void pigBristles(const Beast &b,Dye coat){
 const int S=sleeve.sides;const float k=b.k;
 for(int r=3;r<sleeve.n-4;r++)for(int o=0;o<S*2;o++){
  const int i=o/2;const Spot &s=sleeve.at[r][i];const float n=rand1(U(r*97+o*13+5)),u=rand1(U(r*31+o*71+9));
  if(s.top<.1f||n>.16f+.44f*sm(.6f,1,s.top))continue;
  const V p=mix(mix(sleeve.p[r][i],sleeve.p[r][i+1],u),mix(sleeve.p[r+1][i],sleeve.p[r+1][i+1],u),n);
  const V back=norm(sleeve.p[r-1][i]-sleeve.p[r][i]),side=norm(sleeve.p[r][i+1]-sleeve.p[r][i]),out=norm(cross(back,side));
  const U col=sheen(out,mix(coat(s),rgb(0xffeadb),.30f));
  soft(bead(p+side*(.0014f*k),col),bead(p-side*(.0014f*k),col),bead(p+(back+out*.26f+side*(.5f*(u-.5f)))*(k*(.034f+.022f*u)),col));
 }
}
// The skull, lit at the back as the neck is, so that no edge shows between.
void pigSkull(const Beast &b,const Station *s,int n,Dye paint){
 float at[8],v[4][8];
 for(int i=0;i<n;i++){at[i]=s[i].x;v[0][i]=s[i].z;v[1][i]=s[i].w;v[2][i]=s[i].up;v[3][i]=s[i].down;}
 const int rings=b.close?14:b.near?9:b.far?5:7;open(b.close?16:b.near?11:b.far?6:8);
 for(int i=0;i<=rings;i++){
  const float x=mix(at[0],at[n-1],float(i)/rings),z=curve(v[0],at,n,x),w=curve(v[1],at,n,x),up=curve(v[2],at,n,x),low=curve(v[3],at,n,x);
  ring(pos(x,0,z),axisY,axisZ,w,up,low,{float(i)/rings,x,0,z,0,0});
  sleeve.share[i]=1-sm(-.02f,.09f,x);
  for(int e=0;e<=sleeve.sides;e++){const Spot &q=sleeve.at[i][e];sleeve.under[i][e]=norm(axisY*(q.side/w)+axisZ*(q.top/(q.top>0?up:low))+axisX*(.3f/w));}
 }
 stitch(paint);
}
void draw121(const Call &a){
 const bool piglet=a.self.young(),boar=a.self.male()&&!piglet;
 // From the rump to the skull: x, z, half width, up, down.
 Station body[]={
  {-.535f,.520f,.060f,.075f,.110f},{-.475f,.520f,.132f,.140f,.175f},{-.35f,.512f,.180f,.190f,.200f},{-.15f,.500f,.202f,.219f,.246f},
  {.05f,.494f,.204f,.225f,.250f},{.21f,.490f,.194f,.216f,.234f},{.33f,.492f,.176f,.200f,.212f},
  {.44f,.506f,.158f,.170f,.190f},{.53f,.520f,.122f,.108f,.136f}};
 if(boar)for(int i=4;i<9;i++){body[i].w*=1.06f;body[i].down*=1.04f;}
 // A sow carries a fuller belly, a piglet is slim with little flank.
 else if(!piglet){body[3].down*=1.06f;body[4].down*=1.05f;body[2].w*=1.03f;}
 else for(Station &s:body){s.x*=.80f;s.z+=.018f;s.w*=.76f;s.up*=.80f;s.down*=.76f;}
 if(piglet){body[7].z+=.020f;body[8].z+=.045f;}
 const float g=piglet?1.14f:1,p=piglet?.78f:1;
 const Plan plan={body,7,9,
  {piglet?-.265f:-.330f,.108f*p,.485f,.200f,.185f,.145f,.13f,{.124f*p,.078f*p,.043f*p,.035f*p,.039f*p},1.42f},
  {piglet?.195f:.245f,.108f*p,.445f,.175f,.165f,.130f,.0f,{.104f*p,.070f*p,.046f*p,.037f*p,.040f*p},1.45f},
  Way::Hoof,.32f,.30f,.325f*g,1.02f,.16f};
 Beast b=begin(121,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 const V pink=piglet?rgb(0xf2afa2):rgb(0xe9a497),pale=rgb(0xf4c4b6),deep=rgb(0xd87f78),mud=rgb(0x8b6654),horn=rgb(0x7f6456);
 auto coat=[&](const Spot &s){
  const float n=blot(s.x,s.y,s.z,.16f);
  V c=mix(pink,pale,.45f*edge(.2f,.95f,s.top+.5f*(n-.5f)));
  c=mix(c,deep,.30f*edge(-.35f,-.95f,s.top));
  // Warmer behind the elbow, in front of the ham and where the neck folds.
  c=mix(c,deep,.26f*edge(.09f,.0f,ab(s.x-plan.fore.x+.13f))*edge(.3f,-.3f,s.top)+.26f*edge(.08f,.0f,ab(s.x-plan.hind.x-.17f))*edge(.2f,-.4f,s.top));
  return c*(.96f+.08f*n);
 };
 hide(b,a.x,a.y,a.heading,a.id,coat);
 // Sparse bristles, longest along the spine and the nape.
 if(b.close)pigBristles(b,coat);
 if(b.close)b.legSides=7;
 legs(b,coat,[&](const Spot &s,int,int){
  const float n=blot(s.x,s.y,s.z,.05f);
  // Deeper pink round the joints, dried mud above the feet.
  V c=mix(pink,deep,.42f*edge(.13f,.0f,ab(s.u-.35f))+.42f*edge(.12f,.0f,ab(s.u-.67f)));
  return mix(c,mud,(piglet?.35f:.62f)*edge(.70f,.96f,s.u+.22f*(n-.5f)));
 },[&](int,int,const Leg &l){
  hoof(b,l,true,horn,mix(mud,horn,.4f),.90f);
  const float r=l.r[4];
  if(b.close)for(int j=-1;j<=1;j+=2)rod(pos(-.80f*r,j*.52f*r,2.5f*r),pos(-1.15f*r,j*.58f*r,1.75f*r),b.k*.30f*r,b.k*.16f*r,horn,5);
 });
 {
  // The tail makes one loose curl, opens a little on the run, and twitches.
  constexpr int most=13;const int n=b.close?most:b.near?10:b.far?5:7;V c[most];float r[most];
  const float seed=TAU*b.idle.seed,flick=sin1(8.5f*T+seed)*sm(.45f,.95f,sin1(.8f*T+seed)),run=b.move.gallop;
  const float R=.036f*(1-.35f*run)*(1-.4f*b.rest);
  const V o=trunk(b,body[0].x+.030f,body[0].z+.055f);
  for(int i=0;i<n;i++){
   const float u=float(i)/(n-1),q=TAU*1.3f*u,wag=u*(.016f*flick+.012f*b.move.wave(1,-.2f*u)+.006f*sin1(1.3f*T+seed));
   c[i]=o-axisX*(.045f*sm(0,.25f,u)+.062f*u)+axisY*(R*sin1(q)+wag)+axisZ*(R*(1-cos1(q))+.030f*run*u-.030f*b.rest*u);
   r[i]=p*mix(.021f,.007f,root(u));
  }
  hose(c,r,n,[&](const Spot &s){return mix(pink,deep,.45f*s.u);},b.close?7:b.near?6:4);
 }
 // Two rows of small teats under a sow.
 if(!boar&&!piglet&&b.near&&b.rest<.3f&&foldBody<=0)for(int j=-1;j<=1;j+=2)for(int i=0;i<6;i++){
  V out;const V q=bisonSkin(b,-.255f+.078f*i,-.5f*PI+j*.40f,out);const float w=1-.06f*i;
  const V d=norm(out-axisZ*(.6f/b.k));
  oval(q-out*(.006f*b.k),{.032f*w,.028f*w,.020f*w},mix(pink,deep,.35f),5);
  rod(q+d*(.008f*b.k),q+d*(.036f*w*b.k),b.k*.010f,b.k*.0045f,deep,5);
 }
 {
  Head head(b);
  // A piglet's head is the same one, larger for its body and shorter ahead.
  axisX=axisX*g;axisY=axisY*g;axisZ=axisZ*g;b.k*=g;
  const float s1=piglet?.80f:1;
  auto X=[&](float x){return x>.1f?.1f+(x-.1f)*s1:x;};
  // High brow, a dip below the eyes, then the snout turns up to its disc.
  Station skull[]={{-.150f,-.008f,.118f,.108f,.136f},{-.075f,.000f,.147f,.131f,.163f},{.015f,.004f,.154f,.129f,.167f},{.085f,-.010f,.130f,.094f,.138f},
   {.140f,-.030f,.102f,.060f,.098f},{.190f,-.040f,.080f,.052f,.068f},{.240f,-.038f,.068f,.052f,.052f},{.280f,-.034f,.063f,.054f,.046f}};
  for(Station &s:skull)s.x=X(s.x);
  auto face=[&](const Spot &s){
   V c=mix(pink,pale,.45f*edge(.2f,.95f,s.top));
   c=mix(c,deep,.55f*edge(X(.19f),X(.28f),s.x)+.22f*edge(.06f,.0f,ab(s.x-.075f))*edge(.5f,.1f,ab(s.top-.3f)));
   // The throat goes on from the neck. Rosy cheeks.
   c=mix(c,deep,.30f*edge(-.35f,-.95f,s.top)*edge(.08f,-.02f,s.x));
   return mix(c,deep,.25f*edge(.07f,.0f,ab(s.x-.06f))*edge(.45f,.0f,ab(s.top+.35f)));
  };
  pigSkull(b,skull,8,face);
  // The lower jaw is shorter than the snout and chews.
  const float chew=.006f*b.eat*(1+sin1(9*T+TAU*b.idle.seed))*(encounter::drinking?0:1);
  if(b.near){
   Station jaw[]={{.06f,-.090f,.072f,.030f,.050f},{.14f,-.088f,.062f,.024f,.036f},{.20f,-.083f,.052f,.020f,.028f},{.246f,-.078f,.034f,.014f,.018f}};
   for(Station &s:jaw){s.x=X(s.x);s.z-=chew*s.x*4;}
   shell(b,jaw,4,[&](const Spot &){return mix(pink,deep,.18f);},5,10);
  }
  // The snout works up and down in the soil as it roots.
  const float tip=X(.280f),push=.007f*b.eat*sin1(6*T+TAU*b.idle.seed)+.0015f*sin1(2.1f*T)*b.idle.breath;
  {
   const float at[]={-.020f,-.004f,.008f,.016f,.018f},w[]={.058f,.070f,.073f,.067f,.034f};
   const int n=b.near?5:4;open(b.close?15:b.near?12:b.far?5:7);
   for(int i=0;i<n;i++)ring(pos(tip+at[i],0,-.030f+push),axisY,axisZ+axisX*-.16f,w[i],w[i]*.86f,w[i]*.80f,{i/4.f,0,0,0,0,0});
   stitch([&](const Spot &s){return mix(deep,rgb(0xe79b8e),sm(.55f,.9f,s.u))*mix(.94f,1.04f,sm(-1,1,s.top));});
   for(int j=-1;j<=1;j+=2)oval(pos(tip+.017f,j*.024f,-.030f+push),{.0045f,.0115f,.0165f},rgb(0x6b302e),b.close?8:5);
  }
  const V lip=mix(deep,rgb(0x6b302e),.5f);
  static constexpr V lips[]={{.266f,.046f,-.066f},{.225f,.062f,-.075f},{.175f,.084f,-.086f},{.130f,.108f,-.084f},{.110f,.120f,-.070f}};
  for(int i=0;i<4;i++)line(b,{X(lips[i].x),lips[i].y,lips[i].z},{X(lips[i+1].x),lips[i+1].y,lips[i+1].z},.0035f,lip);
  const V at={.094f,.091f,.034f};const float r=piglet?.0265f:.0235f,ahead=.50f;
  almond(b,at,r,rgb(0x5a3d2b),mix(pink,deep,.30f),ahead,.62f,-.04f);
  // Pale lashes on the upper lid, which they follow when it closes.
  if(b.close){
   const float open=foldBody>0?.08f:mn(b.idle.blink,1-.85f*sm(.75f,1,b.rest)*sm(.2f,.6f,sin1(T*.21f+TAU*b.idle.seed)));
   for(int j=-1;j<=1;j+=2)for(int i=0;i<5;i++){
    const V Z=norm(axisZ),Y=norm(axisY)*float(j),out=norm(norm(axisX)*ahead+Y*.866f),l=norm(Y-out*dot(Y,out));
    const float e=(i-2)*.42f,bow=1-sq(e/1.32f),t=mix(-.60f*bow,.76f*bow+.02f,open)+.12f;
    const V d=(out*cos1(e)+l*sin1(e))*cos1(t)+Z*sin1(t),c=pos(at.x,j*at.y,at.z)+d*(b.k*r*1.10f);
    rod(c,c+(d+Z*mix(-.35f,.45f,open)+l*(.12f*(i-2)))*(b.k*.013f),b.k*.0014f,0,rgb(0xf8dccb),3);
   }
  }
  pigEar(b,mix(pink,deep,.42f),mix(deep,rgb(0xd9736c),.35f));
  b.k=a.k;
 }
 if(boar)sexed(b,-.435f,.40f,.5f,pink);
}
}
