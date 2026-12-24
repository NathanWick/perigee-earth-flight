#pragma once
// Common cuttlefish. A broad flat body with a fin all round it that ripples in
// a travelling wave, a W for a pupil, and eight short arms held together like a
// trunk. The front two go up now and then. Its long two tentacles stay hidden
// and shoot out when it eats.
#include "reef-squid.h"
namespace beasts {
// Its coat, laid by itself: the shield over the neck reaches ahead, and it
// gets more rows where the pattern is. It also notes how the head is held.
template<class F> struct CuttlefishCoat {
 F paint;bool fine;mutable V at[4]={};
 V operator()(const Spot &s)const{return paint(s);}
 static void sew(const void *o,bool a,bool c,bool d,bool e){
  const CuttlefishCoat &q=*(const CuttlefishCoat*)o;Sleeve &v=sleeve;const int S=v.sides,from=v.n>15?6:2;
  if(v.at[0][0].x>0){q.at[0]=origin;q.at[1]=axisX;q.at[2]=axisY;q.at[3]=axisZ;}
  else{
   for(int r=0;r<v.n;r++)for(int i=0;i<=S;i++){const Spot &s=v.at[r][i];v.p[r][i]=v.p[r][i]+axisX*(.075f*sm(-.10f,.09f,s.x)*sq(mx(0,s.top)));}
   if(q.fine){
    constexpr int more=5;
    for(int r=v.n-1;r>from;r--){const int to=r+int(mn(more,r-from));for(int i=0;i<=S;i++){v.p[to][i]=v.p[r][i];v.at[to][i]=v.at[r][i];}}
    v.n+=more;
    // Each new row lies on the curve through its four neighbours.
    for(int g=0;g<more;g++){
     const int r=from+1+2*g,l=g?r-3:r-2,n=g<more-1?r+3:r+2;
     for(int i=0;i<=S;i++){
      v.p[r][i]=(v.p[r-1][i]+v.p[r+1][i])*.5625f-(v.p[l][i]+v.p[n][i])*.0625f;
      const Spot &x=v.at[r-1][i],&y=v.at[r+1][i];v.at[r][i]={.5f*(x.u+y.u),.5f*(x.x+y.x),.5f*(x.y+y.y),.5f*(x.z+y.z),x.side,x.top};
     }
    }
   }
  }
  stitch(Dye(q),a,c,d,e);
 }
};
// The arms, with the top pair bent up about its root by raise.
template<class F> struct CuttlefishArms {
 F paint;float raise;
 V operator()(const Spot &s)const{return paint(s);}
 static void sew(const void *o,bool a,bool c,bool d,bool e){
  const CuttlefishArms &q=*(const CuttlefishArms*)o;Sleeve &v=sleeve;
  if(v.at[0][0].x<1.5f){
   const float k2=1/dot(axisZ,axisZ);V o0={};for(int i=0;i<v.sides;i++)o0=o0+v.p[0][i]*(1.f/v.sides);
   for(int r=1;r<v.n;r++){
    const float u=v.at[r][0].u,g=q.raise*(1.45f*u*(2-u)-.35f*sm(.6f,1,u)),n=sin1(g),m=cos1(g)-1;
    for(int i=0;i<=v.sides;i++){const V p=v.p[r][i]-o0;const float x=dot(p,axisX)*k2,z=dot(p,axisZ)*k2;v.p[r][i]=v.p[r][i]+axisY*((v.at[0][0].x<.5f?.10f:-.10f)*q.raise*u*u)+axisX*(x*m-z*n)+axisZ*(z*m+x*n);}
   }
  }
  stitch(Dye(q),a,c,d,e);
 }
};
void draw54(const Call &a){
 static constexpr Station mantle[]={{-.74f,0,.014f,.012f,.012f},{-.725f,0,.075f,.040f,.036f},{-.68f,0,.135f,.074f,.062f},{-.58f,0,.202f,.118f,.090f},{-.44f,0,.246f,.152f,.110f},
  {-.26f,0,.262f,.172f,.120f},{-.08f,0,.250f,.170f,.120f},{.03f,0,.226f,.156f,.114f},{.085f,0,.202f,.138f,.104f},{.10f,0,.165f,.112f,.086f}};
 static constexpr Station head[]={{.04f,0,.150f,.108f,.098f},{.10f,0,.164f,.118f,.104f},{.19f,-.004f,.170f,.118f,.106f},{.27f,-.012f,.138f,.100f,.098f},{.34f,-.022f,.098f,.080f,.082f},{.39f,-.030f,.066f,.060f,.062f}};
 static constexpr Station slim[]={{.04f,0,.120f,.1f,.1f},{.10f,0,.122f,.1f,.1f},{.19f,0,.122f,.1f,.1f},{.27f,-.012f,.115f,.1f,.1f},{.34f,-.022f,.098f,.1f,.1f},{.39f,-.030f,.066f,.1f,.1f}};
 static constexpr float fin[]={.022f,.080f,.088f,.092f,.094f,.094f,.092f,.090f,.086f,.078f,.060f,.016f},arm[]={.31f,.32f,.35f,.36f};
 const Beast b=loose(a);const Move &m=b.move;const bool male=a.self.male()&&a.self.grown>.5f;
 const float k=b.k,own=TAU*b.idle.seed,dead=foldBody>0?1.f:0.f,live=1-dead,young=1-a.self.grown;
 const bool saddled=a.mounted||bonds::ridden();
 const float jet=saddled||!(a.swimming||posing)?0:live*sm(2.05f,2.9f,m.speed/root(.25f*k)),calm=1-jet,rest=b.rest*calm,eat=b.eat*live*calm;
 const float strike=eat*sq(sq(.5f+.5f*sin1(T*1.7f+own))),raise=live*calm*(1-.8f*rest)*(1-m.trot)*mx(.75f*eat,sm(.2f,.9f,sin1(T*.37f+own)));
 const V sand=mix(rgb(0xb08a58),rgb(0xd8ccb8),.7f*dead),brown=mix(rgb(0x553820),sand,.6f*dead),cream=mix(rgb(0xeeddb9),sand,.3f*dead),belly=rgb(0xe9e2d2);
 // Its patches grow and shrink as slow waves pass over it.
 auto mottle=[&](float x,float y,float z){
  const float slow=.055f*live*sin1(5*x+4*y-T*.42f+own);
  const V c=mix(sand,brown,.78f*edge(.45f,.58f,blot(x,y,z,.105f)+slow));
  return mix(c,cream,.55f*edge(.55f,.68f,blot(x,y,z,.075f,2)-slow));
 };
 auto coat=[&](const Spot &s){
  const float back=edge(-.25f,.35f,s.top);V c=mottle(s.x,s.y,s.z);
  const float body0=edge(.16f,.06f,s.x);
  if(male){
   // Wavy bars straight across, as he shows them to other males.
   const float w=sin1(36*s.x+1.3f*sin1(4*s.y+.5f*sin1(T*.3f+own))+.8f*sin1(7*s.x));
   c=mix(c,mix(cream,brown,edge(-.35f,.30f,w)),(b.near?.80f-.35f*dead:.3f)*body0);
  }else{
   // A pale square in the middle of the back comes and goes.
   const float show=live*(.45f+.35f*sin1(T*.23f+own));
   c=mix(c,cream,show*edge(.15f,.10f,ab(s.x+.27f))*edge(.17f,.11f,ab(s.y)));
   c=mix(c,brown,.6f*show*edge(.05f,.02f,ab(s.x+.06f)));
  }
  // Dark over the eyes, pale before and behind them.
  c=mix(c,mix(cream,brown,.5f+.4f*sin1(36*s.x+.47f)),.60f*(1-body0));
  return mix(belly,c,back);
 };
 auto limb=[&](const Spot &s){
  V c=mix(mix(sand,brown,.30f+.30f*sin1(9*s.u+1.7f*s.x+(male?0:T*.4f))),cream,s.x>7?.65f:.35f*edge(.55f,1,s.u));
  return mix(c,belly,.55f*edge(.0f,-.7f,s.top));
 };
 const CuttlefishCoat<decltype(coat)> skin{coat,b.near};const CuttlefishArms<decltype(limb)> arms{limb,raise};
 Dye skinDye(skin),armDye(arms);skinDye.sew=skin.sew;armDye.sew=arms.sew;
 const ReefSquidKind q={mantle,10,b.far?slim:head,6,.31f,{-.765f,.06f,fin,12,12.f,.58f,.013f},.205f,.062f,.60f,.05f,arm,.043f,.041f,.185f*(1+2.7f*strike),.34f,.05f+.10f*eat,0,0,
  rgb(0xd9c581),mix(sand,brown,.35f),rgb(0xb99a78),rgb(0xf3e6cf),cream,brown};
 const V O=origin,X=axisX,Z=axisZ;
 // It rests level on the sand.
 {const float c=cos1(.10f*rest),s=sin1(.10f*rest);origin=pos(0,0,-.075f*rest);axisX=X*c+Z*s;axisZ=Z*c-X*s;}
 reefSquid(a,q,skinDye,[&](const Spot &s){
  // Streaked at the root, clear and pale towards the edge.
  return mix(mix(sand,brown,.40f+.40f*sin1((male?36:27)*s.x+own)),cream,.15f+.70f*sq(s.side));
 },armDye);
 if(b.near){
  // The W, on the balls that reefSquid() has just drawn.
  const V Y=axisY;origin=skin.at[0];axisX=skin.at[1];axisY=skin.at[2];axisZ=skin.at[3];
  const float look=calm*live*mx(-.5f,mn(.5f,.5f*encounter::gaze(a.x,a.y,a.heading,a.id).angle+headTurn)),f=1+.12f*young,r=q.eyeSize*(1+.22f*young);
  const Fish face(b,head,6,{0,.5f,0,-.1f,1,false,look},f,f,f);
  const float wide=foldBody>0?.35f:mn(b.idle.blink,1-.8f*b.rest*sm(-.2f,.5f,sin1(T*.21f+own)));
  V c,d,l,u;face.frame(q.eyeX,c,d,l,u);
  for(int j=-1;j<=1;j+=2){
   const V ball=face.place({q.eyeX,j*(face.width(q.eyeX)-.42f*r),face.middle(q.eyeX)+.16f*face.above(q.eyeX)}),out=norm(l*float(j)+d*.22f+u*.10f),up=norm(u-out*dot(u,out)),along=cross(out,up);
   Corner low={},high={};
   for(int i=0;i<=8;i++){
    static constexpr float mid[]={.02f,-.10f,-.20f,-.06f,.27f},half[]={.12f,.13f,.14f,.13f,.04f};
    const int e=i>4?i-4:4-i;const float x=(i-4)*.175f;
    auto on=[&](float y){y*=wide;return bead(ball+(along*x+up*y+out*root(1-x*x-y*y))*(k*r*1.012f),sheen(out,rgb(0x0d0a0c)),out);};
    const Corner g=on(mid[e]-half[e]),h=on(mid[e]+half[e]);
    if(i){soft(low,high,h);soft(low,h,g);}
    low=g;high=h;
   }
  }
  axisY=Y;
 }
 origin=O;axisX=X;axisZ=Z;
}
}
