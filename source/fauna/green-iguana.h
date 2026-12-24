#pragma once
#include "crocodile.h"
// Green iguana. High narrow body on sprawled legs, a comb of soft spines from
// nape to tail, a hanging dewlap with a toothed front edge, one big pale scale
// on the jaw below the ear, long clawed toes and a banded whip of a tail.
// Other lizards take their comb, feet, legs, jaws and basking from here.
namespace beasts {
// A soft spine, flat from side to side and curved backwards. In metres of the
// world. along points ahead, up out of the skin.
void iguanaSpine(Fans &f,V at,V up,V along,float len,float high,float sweep,V foot,V tip){
 along=norm(along-up*dot(along,up));const V side=cross(up,along);
 const V p[]={at+along*len-up*(.12f*high),at+along*(.62f*len-.16f*sweep)+up*(.52f*high),at+up*high-along*sweep,at-along*(.42f*len+.42f*sweep)+up*(.48f*high),at-along*len-up*(.12f*high)};
 const V mid=at+up*(.10f*high)-along*(.06f*sweep);
 for(int j=-1;j<=1;j+=2){
  bodyChip::Knot *rim=f.add({mid+side*(j*.42f*len),norm(side*float(j)+up*.25f),foot});
  for(int i=0;i<5;i++){const int e=j>0?i:4-i;rim[i]={p[e],norm(side*float(j)+up*.5f+along*(e<2?.4f:-.3f)),e==2?tip:e%4?mix(foot,tip,.55f):foot};}
 }
}
// A comb of n spines along the back of a crocodileSew skin that has `rows`
// rings of tail. It runs from u0 to u1, counted as in paint(): 1 the skull, 0
// the rump, -1 the tip of the tail. ratio is the length of the tail over that
// of the body. high(u) is the height of a spine in rig units.
struct IguanaComb {float u0,u1,ratio,len,sweep,lean;int n;};
template<class F> void iguanaCrest(const Beast &b,int rows,const IguanaComb &q,F high,V foot,V tip){
 Fans f(4);const int rings=sleeve.n-1-rows;const float body=mx(0,q.u0),all=body+mx(0,-q.u1)*q.ratio;
 for(int i=0;i<q.n;i++){
  const float s=body-all*(i+.5f)/q.n,u=s>0?s:s/q.ratio;
  const CrocodilePlace o=crocodileOn(u>0?rows+rings*u:rows*(1+u),PI*.5f);
  const float h=high(u)*(i&1?.90f:1.f);
  iguanaSpine(f,o.p,norm(o.n+norm(axisY)*(q.lean*b.move.wave(1,.3f*u))),o.along,b.k*q.len*mix(.55f,1,sat(h/.05f)),b.k*h,b.k*h*q.sweep,foot,tip);
 }
}
// Five toes from the inner one to the outer one: the way each points, from
// ahead outwards, and its length as a share of len. pad widens the tips.
struct IguanaFoot {float a[5],l[5],len,wide,claw,pad;};
void iguanaFoot(const Beast &b,float r,int side,const IguanaFoot &q,V skin,V claw){
 if(crowdLOD>1)return;
 if(!b.near){rod(pos(-.6f*r,0,.55f*r),pos(.75f*q.len,side*.12f*q.len,.25f*r),b.k*r*.8f,b.k*r*.45f,skin*.9f,b.far?3:4);return;}
 const Station s[]={{-1.0f*r,.55f*r,.55f*r,.50f*r,.50f*r},{.0f,.48f*r,.95f*r,.52f*r,.46f*r},{.9f*r,.30f*r,.88f*r,.28f*r,.28f*r}};
 shell(b,s,3,[&](const Spot &p){return skin*mix(.75f,1.04f,sm(-.6f,.6f,p.top));},4,6);
 for(int j=0;j<5;j++){
  const float a=q.a[j]*side,l=q.l[j]*q.len,c=cos1(a),d=sin1(a),x=.35f*r,y=side*(j-2)*.34f*r,w=q.wide;
  const V p[]={pos(x,y,.40f*r),pos(x+.45f*l*c,y+.45f*l*d,.40f*r+.10f*l),pos(x+l*c,y+l*d,w*1.1f),pos(x+(l+q.claw)*c,y+(l+q.claw)*d,.15f*w)};
  const float R[]={w*1.15f,w,w*mix(.80f,1.6f,q.pad),w*.10f};
  hose(p,R,4,[&](const Spot &p){return p.u>.92f?claw:skin*(p.top>0?1.06f:.82f);},4);
 }
}
// Legs with such feet. Resting on its belly, the feet stay out at the sides.
// out turns the feet away from the line of walk, hind and fore.
void iguanaLegs(Beast &b,Dye coat,LegDye limb,const IguanaFoot &hind,const IguanaFoot &fore,float outHind,float outFore,V skin,V claw){
 const float rest=b.rest;b.rest=0;b.legSides=b.close?6:mn(b.legSides,b.near?5:b.far?3:4);
 legs(b,coat,limb,[&](int i,int j,const Leg &l){
  const V X=axisX,Y=axisY;const float t=j*(i>0?outFore:outHind),c=cos1(t),s=sin1(t);
  axisX=X*c+Y*s;axisY=Y*c-X*s;
  iguanaFoot(b,l.r[4]*1.12f,j,i>0?fore:hind,skin,claw);
  axisX=X;axisY=Y;
 });
 b.rest=rest;
}
// Basking: hips on the ground, the chest propped up on the forelegs. Call it
// between begin() and hide(). pitch is the slope of the back.
void iguanaBask(Beast &b,float pitch){
 if(foldBody>0)return;
 b.pitch+=pitch*b.rest;b.bob+=pitch*b.rest*.5f*(b.plan.fore.x-b.plan.hind.x);
}
// Upper and lower jaw as two skins. The lower one turns by gape about its
// hinge. Far away one skin does for both.
void iguanaJaws(const Beast &b,const Station *upper,int n,const Station *lower,int m,float gape,V hinge,Dye top,Dye under){
 if(b.far){
  Station s[12];for(int i=0;i<n;i++){s[i]=upper[i];s[i].down+=.55f*upper[i].w;}
  shell(b,s,n,top);return;
 }
 shell(b,upper,n,top,12,12);
 const V o=origin,X=axisX,Z=axisZ;const float c=cos1(gape),s=sin1(gape);
 axisX=X*c-Z*s;axisZ=Z*c+X*s;origin=o+(X*hinge.x+Z*hinge.z)-(axisX*hinge.x+axisZ*hinge.z);
 shell(b,lower,m,under,9,12);
 origin=o;axisX=X;axisZ=Z;
}
// A flap of skin under the throat, from the chest to the chin. Both sides hang
// from y: the axes of trunk and head. It never reaches into the ground.
// Afterwards the sleeve holds it: ring 0 at the chest, 8 corners around.
void iguanaFlap(const Beast &b,V chest,V chin,V chestY,V chinY,float deep,float thick,Dye paint){
 static constexpr float at[]={0,.14f,.40f,.66f,.86f,1},shape[]={.10f,.50f,.90f,1,.70f,.12f};
 const V along=norm(chin-chest),up=norm(norm(axisZ)-along*(.6f*dot(along,norm(axisZ))));const int n=b.close?8:b.near?6:b.far?3:4;
 open(b.near?8:4);
 const V hang=norm(up-norm(axisY)*(.16f*b.move.wave(1,.2f)));
 for(int i=0;i<=n;i++){
  const float t=float(i)/n;const V c=mix(chest,chin,t);
  float d=deep*curve(shape,at,6,t);
  if(foldBody<=0)d=mn(d,mx(.004f,dot(c-origin,axisZ)/dot(axisZ,axisZ)-.012f));
  ring(c,norm(mix(chestY,chinY,t))*b.k,hang*b.k,thick*(.6f+.8f*sin1(PI*t)),.012f,d,{t,0,0,0,0,0});
 }
 stitch(paint);
}
void draw69(const Call &a){
 const float kit=1-sm(.10f,.34f,a.self.age),bull=a.self.male()?1-kit:0;
 const Station body[]={
  {-.405f,.312f,.064f,.082f,.076f},{-.30f,.300f,.094f,.126f,.124f},{-.12f,.286f,.116f,.154f,.166f},{.08f,.288f,.114f,.150f,.164f},{.22f,.310f,.098f,.126f,.136f},
  {.31f,.334f,.082f,.101f,.106f},{.39f,.362f,.078f,.084f,.088f},{.46f,.380f,.078f,.071f,.078f}};
 const Station end[]={{0,.312f,.064f,.082f,.076f},{.14f,.272f,.052f,.066f,.060f},{.38f,.185f,.038f,.048f,.043f},{.72f,.075f,.026f,.032f,.030f},{1.05f,.028f,.018f,.020f,.019f},{1.36f,.013f,.010f,.010f,.010f},{1.55f,.006f,.003f,.004f,.004f}};
 const Plan plan={body,5,8,
  {-.29f,.072f,.270f,.190f,.170f,.050f,.10f,{.060f,.041f,.029f,.019f,.021f},1.05f,.185f,.95f},
  {.21f,.074f,.268f,.160f,.150f,.045f,0,{.048f,.034f,.025f,.018f,.020f},1.15f,.155f,.95f},
  Way::Scurry,.1f,.10f,.20f,1.05f,.35f,.07f};
 Beast b=begin(69,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 const float own=TAU*b.idle.seed,k=b.k,go=b.move.go,meal=bonds::active?sat(bonds::active[11]):feeding;
 // Now and then it bobs its head a few times and spreads its dewlap.
 const float show=foldBody>0?0:sm(.45f,.75f,sin1(T*.31f+own))*(1-go)*(1-meal)*b.ride,nod=show*sin1(T*4.3f+own);
 iguanaBask(b,.34f);b.pitch+=.07f*nod;
 const V green=mix(mix(rgb(0x6fa045),rgb(0x8a9a4c),.55f*bull),rgb(0x68b548),kit),dark=mix(rgb(0x33492b),rgb(0x2f7a26),kit),pale=mix(rgb(0xc5d295),rgb(0xc8ee8c),kit),orange=rgb(0xd9812f),ink=rgb(0x1d1a14);
 const float warm=.62f*bull;const bool far=b.far;
 auto coat=[&](const Spot &s){
  const float n=blot(s.x,s.y,s.z,.07f,3);
  V c=mix(green,dark,.22f*edge(.5f,.75f,n));c=mix(c,pale,.18f*edge(.5f,.28f,n));
  if(s.u<0){
   // Fourteen bands, light and dark by turns.
   const float v=-s.u,band=far?.45f:int(fl(v*14+.25f))&1?1.f:0.f;
   c=mix(c,pale,.35f*sm(.05f,.4f,v)*(1-band));
   c=mix(c,dark,.88f*band*sm(.0f,.16f,v)*edge(-1.1f,-.4f,s.top));
   return mix(c,orange,.22f*bull*(1-band));
  }
  // Dark bars behind the shoulder and down the flank.
  const float bar=sin1(s.x*37+.8f*n+own*.2f);
  c=mix(c,dark,mix(.50f,.32f,kit)*edge(.25f,.85f,bar)*edge(.20f,.30f,s.z)*edge(.85f,.7f,s.u));
  c=mix(c,orange,warm*(.35f+.5f*n)*edge(-.05f,.25f,s.x)*edge(.95f,.6f,s.u));
  c=mix(c,pale,.8f*edge(.235f,.165f,s.z)*edge(.75f,.6f,s.u));
  return mix(c,mix(green,pale,.25f),edge(.78f,1.f,s.u));
 };
 const CrocodileSkin skin{b,coat,end,7,a.swimming?.95f:.50f,1.5f*(b.idle.seed-.5f),b.near?28:crowdLOD>1?3:b.far?7:14};
 {const bool close=b.close;b.close=false;hide(b,a.x,a.y,a.heading,a.id,Dye(&skin,crocodileSew));b.close=close;}
 const int m=skin.rows,rings=sleeve.n-1-m;
 const V chest=crocodileOn(m+rings*.80f,PI*1.5f).p+axisZ*.035f,flapY=axisY;
 const V spine=mix(mix(green,pale,.35f),orange,.55f*bull),point=mix(mix(pale,green,.2f),rgb(0xeaa45a),.6f*bull);
 if(crowdLOD<2){
  const float tall=mix(mix(.070f,.118f,bull),.030f,kit);
  iguanaCrest(b,m,{.955f,b.near?-.60f:b.far?0:-.32f,1.63f,b.close?.0165f:b.near?.024f:b.far?.065f:.052f,.50f,.16f,b.close?38:b.near?28:b.far?7:11},[&](float u){
   static constexpr float at[]={-.6f,-.2f,0,.35f,.70f,.88f,1},h[]={.14f,.36f,.48f,.70f,1,.86f,.40f};
   return (b.far?.6f:b.near?1:.8f)*tall*curve(h,at,7,u);
  },spine,point);
  if(b.near){
   // Small knobs on the side of the neck.
   Fans f(4);
   for(int i=0;i<9;i++)for(int j=-1;j<=1;j+=2){
    const CrocodilePlace o=crocodileOn(m+rings*(.77f+.045f*(i/3)+.03f*rand1(U(i*7+2))),PI*.5f+j*(.70f+.36f*(i%3)+.22f*rand1(U(i*5+1))));
    crocodileScale(f,o.p,o.n,o.along,k*.012f,k*.010f,k*.006f,k*.004f,mix(green,pale,.2f),mix(green,pale,.65f));
   }
  }
 }
 auto limb=[&](const Spot &s,int i,int){
  V c=mix(green,dark,.55f*edge(.35f,.85f,sin1(s.u*30+own))*edge(.25f,.4f,s.u));
  c=mix(c,orange,warm*(i>0?.95f:.55f)*edge(.05f,.4f,s.u));
  return mix(c,dark,.30f*edge(.8f,1.f,s.u));
 };
 static constexpr IguanaFoot hind={{-.42f,-.16f,.06f,.26f,.95f},{.42f,.68f,.92f,1,.62f},.165f,.0088f,.022f,0},fore={{-.75f,-.34f,.02f,.38f,.85f},{.62f,.88f,1,.95f,.68f},.100f,.0085f,.020f,0};
 iguanaLegs(b,coat,limb,hind,fore,.42f,.28f,mix(mix(green,dark,.38f),orange,.3f*bull),ink);
 const float gape=foldBody>0?.05f:(encounter::drinking?.03f:.13f+.11f*sin1(5.1f*T+own))*b.eat;
 b.headAngle-=.20f*nod+.12f*show+.5f*gape*(1-b.eat);b.headYaw+=.06f*b.move.wave(1,.10f);
 V chin,chinY;
 {
  Head head(b);
  const float big=mix(mix(1.04f,1.12f,bull),1.24f,kit);axisX=axisX*(big*(.92f-.08f*kit));axisY=axisY*big;axisZ=axisZ*(big*1.07f);b.k*=big;
  static constexpr Station upper[]={{-.085f,.004f,.071f,.058f,.050f},{-.03f,.012f,.080f,.064f,.048f},{.03f,.016f,.079f,.063f,.050f},{.085f,.010f,.067f,.055f,.044f},{.135f,.002f,.056f,.047f,.037f},{.175f,-.005f,.047f,.041f,.031f},{.205f,-.011f,.037f,.034f,.024f},{.223f,-.015f,.019f,.018f,.013f}};
  Station lower[]={{-.080f,-.034f,.064f,.030f,.040f},{-.02f,-.037f,.078f,.030f,.045f},{.05f,-.037f,.068f,.024f,.036f},{.12f,-.036f,.050f,.013f,.025f},{.17f,-.035f,.043f,.009f,.019f},{.208f,-.033f,.024f,.007f,.011f}};
  const float jowl=1+.20f*bull;lower[0].w*=jowl;lower[1].w*=jowl;lower[2].w*=mix(1,jowl,.5f);
  const V face=mix(green,mix(pale,rgb(0xb9b98c),bull),mix(.22f,.10f,kit)),lip=mix(face,pale,.55f);
  iguanaJaws(b,upper,8,lower,6,gape,{-.03f,0,-.03f},[&](const Spot &s){
   V c=mix(face,dark,.28f*edge(.55f,.75f,blot(s.x,s.y,s.z,.03f,9)));
   c=mix(c,lip,edge(-.05f,-.55f,s.top)*edge(-.02f,.05f,s.x));
   return mix(c,dark*.6f,.9f*edge(-.70f,-.92f,s.top)*edge(-.02f,.04f,s.x));
  },[&](const Spot &s){return mix(mix(face,pale,.34f+.2f*edge(0,-.7f,s.top)),rgb(0xc98a77),edge(.80f,.95f,s.top));});
  if(!b.far)almond(b,{.066f,.0580f,.035f},b.near?.0225f*(1+.12f*kit):.014f,rgb(0xe0a02c),mix(face,dark,.25f),.30f,.46f,-.10f);
  if(b.near){
   const float y=.077f*jowl;
   // The ear drum, and the big scale below it with smaller ones in front.
   for(int j=-1;j<=1;j+=2){
    oval(pos(-.040f,j*.0745f,0),{.010f,.007f,.016f},mix(face,dark,.7f),7);
    oval(pos(-.004f,j*(y-.007f),-.043f),{.024f,.0100f,.0205f},mix(pale,rgb(0xe9e6c4),.45f),10);
    oval(pos(.200f,j*.024f,.002f),{.009f,.007f,.008f},face*.95f,6);
    oval(pos(.204f,j*.0285f,.003f),{.0042f,.0035f,.0042f},ink,5);
   }
  }
  chin=pos(.125f,0,-.050f);chinY=axisY;b.k/=big;
 }
 if(crowdLOD<2){
  const float deep=mix(mix(.120f,.175f,bull),.055f,kit)*(1+.22f*show)*(1-.55f*b.eat);
  const V flap=mix(mix(green,pale,.25f),orange,.45f*bull);
  iguanaFlap(b,chest,chin,flapY,chinY,deep,.011f*(1-.3f*show),[&](const Spot &s){
   V c=mix(flap,dark,.30f*edge(.3f,.9f,sin1(s.u*17)));return mix(c,mix(flap,pale,.45f),edge(-.55f,-1.f,s.top));
  });
  if(b.near){
   // Teeth of skin down its front edge.
   Fans f(4);const int n=b.close?7:5;V rim[24];const int last=sleeve.n-1;for(int i=0;i<=last;i++)rim[i]=sleeve.p[i][6];
   for(int i=0;i<n;i++){
    const float r=last*(1-.055f-.50f*i/n);const int e=int(mn(last-1,fl(r)));
    const V along=norm(rim[e+1]-rim[e]),out=norm(cross(along,flapY));V up=dot(out,axisZ)>0?out*-1.f:out;
    iguanaSpine(f,mix(rim[e],rim[e+1],r-e),up,along,k*.010f,k*mix(mix(.022f,.030f,bull),.010f,kit)*(1-.4f*i/n),k*.006f,flap,point);
   }
  }
 }
}
}
