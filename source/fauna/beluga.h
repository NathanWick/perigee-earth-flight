#pragma once
// Beluga. A plump white whale with a soft round melon, a short smiling beak, a
// low ridge instead of a back fin, and a neck that turns.
#include "orca.h"
namespace beasts {
// The neck bends sideways between these two places. The head ahead is stiff.
constexpr float belugaNeck=.40f,belugaSkull=.70f;
V belugaTurn(V p,float yaw){
 const float len=belugaSkull-belugaNeck,s=mn(len,mx(0,p.x-belugaNeck)),a=yaw*s/len,rest=p.x-belugaNeck-s;
 const float half=.5f*a,c=cos1(a),e=sin1(a);
 return pos(belugaNeck+s*cos1(half)+rest*c-p.y*e,s*sin1(half)+rest*e+p.y*c,p.z);
}
// Bends the finished skin of the swimming body, then paints it.
struct BelugaCoat {
 Dye paint;float yaw;
 static void sew(const void *own,bool a,bool b,bool c,bool d){
  const BelugaCoat &q=*(const BelugaCoat*)own;
  for(int r=0;r<sleeve.n;r++)if(sleeve.at[r][0].x>belugaNeck)for(int i=0;i<=sleeve.sides;i++){
   const Spot &s=sleeve.at[r][i];sleeve.p[r][i]=belugaTurn({s.x,s.y,s.z},q.yaw);
  }
  stitch(q.paint,a,b,c,d);
 }
};
void draw50(const Call &a){
 Beast b=loose(a);
 const float grown=a.self.grown,young=1-grown,bull=a.self.male()?grown:0,own=TAU*b.idle.seed;
 const float turn=dolphinTilt(a,.6f),blow=orcaRoll(a,.09f);
 // It looks to one side, then to the other, and at whoever is near.
 const float t=.46f*T+own,free=foldBody>0||a.mounted||bonds::ridden()?0:1;
 const float yaw=mx(-.8f,mn(.8f,1.5f*turn+free*.42f*(sm(.3f,.95f,sin1(t))-sm(.3f,.95f,-sin1(t)))));
 // The melon swells forward and up, then flattens.
 const float puff=foldBody>0?0:.65f*sin1(1.1f*T+2*own)+.35f*sin1(1.9f*T+own);
 Station body[]={
  {-.93f,0,.018f,.026f,.026f},{-.83f,0,.034f,.056f,.052f},{-.67f,0,.072f,.106f,.098f},{-.47f,0,.146f,.172f,.160f},
  {-.23f,0,.220f,.240f,.226f},{.03f,0,.262f,.282f,.268f},{.25f,0,.260f,.280f,.272f},{.43f,0,.226f,.246f,.246f},
  {.57f,0,.180f,.204f,.204f},{.67f,0,.162f,.196f,.182f},{.76f,0,.160f,.214f,.170f},{.84f,-.002f,.148f,.220f,.152f},
  {.90f,-.010f,.124f,.200f,.128f},{.938f,-.026f,.099f,.160f,.100f},{.962f,-.048f,.077f,.092f,.066f},{.982f,-.064f,.060f,.040f,.038f},
  {1.004f,-.070f,.043f,.025f,.025f},{1.016f,-.071f,.014f,.009f,.009f}};
 for(int i=10;i<15;i++){body[i].up*=1+.055f*puff;body[i].w*=1-.02f*puff;body[i].x+=.010f*puff*(i>11);}
 const float tempo=a.phase*1.75f;
 // A crowd has too few rings for the beak. Its body ends at the melon.
 Fish f(b,body,crowdLOD>1?14:18,{tempo+.34f*sin1(tempo*.56f),1.f,.15f*(1+.2f*b.move.gallop),.26f,2.3f,true,0},1+.03f*bull,1,1-.04f*young);
 // Slate grey at birth, paler every year.
 const float slate=sm(.05f,.95f,young);
 const V white=mix(rgb(0xece5d6),rgb(0x78838c),slate),shade=mix(rgb(0xc9c1b2),rgb(0x59636c),slate),line=mix(rgb(0x6e655f),rgb(0x2b3137),slate);
 auto coat=[&](const Spot &s){
  // Soft folds behind the head, and a crease where the melon meets the beak.
  const float fold=.35f*sm(.05f,0,ab(s.x-.60f-.05f*s.top))+.55f*sm(.028f,0,ab(s.x-.966f))*sm(.0f,.5f,s.top);
  return mix(white,shade,b.far?0:sat(fold+.30f*sm(.60f,.80f,blot(s.x,s.y,s.z,.16f))))*(.98f+.04f*sm(0,-.9f,s.top));
 };
 const BelugaCoat skin{coat,yaw};
 f.skin(Dye(&skin,BelugaCoat::sew),48,22);
 const float bite=encounter::drinking?0:b.eat*(.60f+.40f*sin1(3.7f*T+own)),gap=.34f*bite+.004f*b.idle.breath;
 {
  FishFrame head(f,.8f);
  const V x=axisX,y=axisY;
  origin=belugaTurn({belugaSkull,0,0},yaw);axisX=x*cos1(yaw)+y*sin1(yaw);axisY=y*cos1(yaw)-x*sin1(yaw);origin=origin-axisX*belugaSkull;
  if(crowdLOD<2){
   Station jaw[]={{.70f,-.100f,.100f,.030f,.052f},{.78f,-.104f,.118f,.022f,.058f},{.86f,-.102f,.106f,.014f,.049f},{.92f,-.098f,.086f,.012f,.036f},
    {.965f,-.094f,.062f,.010f,.026f},{.995f,-.090f,.042f,.008f,.018f},{1.008f,-.088f,.014f,.004f,.007f}};
   for(Station &s:jaw)s.z-=mx(0,s.x-.78f)*gap;
   shell(b,jaw,7,[&](const Spot &s){return b.near&&s.top>.6f&&s.x>.80f?mix(white,rgb(0xc9918e),sm(.05f,.3f,gap)):white;},12,16);
  }
  static constexpr float smile[]={-.040f,-.076f,-.090f,-.090f,-.083f,-.080f};
  dolphinSmile(f,.800f,1.010f,smile,6,line);
  almond(b,{.748f,f.rest(.748f,-.08f).y-.010f,-.012f},.0185f*(1+.25f*young),rgb(0x33241f),shade,.26f,.74f,.05f);
  if(b.near)oval(pos(.665f,0,f.above(.665f)-.003f),{.009f+.007f*blow,.021f,.004f},line,7);
 }
 for(int j=-1;j<=1;j+=2){
  // Broad paddles. Their tips curl up, most on an old bull.
  const float trim=.028f*sin1(f.s.phase*.5f+.4f*j)+.010f*b.idle.breath-.16f*j*turn,curl=.045f*bull;
  f.fin({{.44f,.16f,-.140f},{.44f,.37f,-.270f},{.20f,.455f+.02f*bull,-.195f+curl},{.03f,.41f,-.255f+curl},{.22f,.15f,-.175f},.028f,{0,0,trim}},j,
   [&](const Spot &s){return mix(white,shade,.7f*sm(.55f,1.f,s.u)+.3f*sm(-.4f,-1.f,s.side));},9,10);
 }
 if(crowdLOD<2)f.crest(-.44f,.12f,[](float u){return .015f*sin1(PI*u);},[&](const Spot &s){return mix(white,shade,.6f*sm(-.2f,.9f,s.top));},14,.4f,.026f,false,0);
 dolphinFlukes(f,-.80f,.001f,.33f,.36f,.022f,[&](const Spot &s){return mix(white,shade,sm(.5f,1.f,s.u)+.4f*sm(-.3f,-1.f,s.side));});
 bonds::band(f.place({.10f,0,0}),f.place({.34f,0,0}),.286f*b.k,b.k,.52f);
}
}
