#pragma once
// American black bear. No hump: the back rises to the rump. Longer legs and a
// slimmer neck than a brown bear, tall ears, a straight face with a tan muzzle
// and a short coat that shines.
#include "brown-bear.h"
namespace beasts {
// How much a sleek coat shines at p, 0 to 1. n points away from the skin.
// The hairs lie in streaks, so the light breaks up along them.
float blackBearShine(V p,V n,float streak){
 const V view=norm(::eye-modelTile-p),half=norm(view+sun);
 const float a=sat(dot(norm(n),half)),b=a*a;
 return b*b*b*(.45f+.95f*streak);
}
void draw115(const Call &a){
 const bool cub=a.self.young(),boar=a.self.male()&&!cub;
 static constexpr Station male[]={
  {-.57f,.690f,.085f,.085f,.150f},{-.50f,.675f,.168f,.185f,.215f},{-.36f,.650f,.222f,.285f,.245f},{-.14f,.625f,.232f,.290f,.250f},
  {.08f,.620f,.222f,.278f,.250f},{.23f,.628f,.206f,.258f,.250f},{.35f,.650f,.176f,.220f,.225f},
  {.46f,.695f,.142f,.165f,.185f},{.57f,.735f,.116f,.115f,.135f}};
 static constexpr Station female[]={
  {-.56f,.695f,.080f,.080f,.140f},{-.49f,.680f,.158f,.175f,.200f},{-.35f,.655f,.206f,.272f,.225f},{-.14f,.632f,.212f,.274f,.228f},
  {.08f,.628f,.202f,.262f,.232f},{.22f,.636f,.186f,.242f,.230f},{.34f,.660f,.158f,.202f,.205f},
  {.45f,.705f,.126f,.150f,.165f},{.55f,.745f,.104f,.108f,.122f}};
 static constexpr Station small[]={
  {-.44f,.670f,.080f,.080f,.120f},{-.38f,.660f,.150f,.155f,.170f},{-.27f,.645f,.190f,.225f,.195f},{-.09f,.630f,.194f,.228f,.200f},
  {.08f,.630f,.184f,.215f,.200f},{.19f,.645f,.166f,.195f,.195f},{.28f,.675f,.145f,.170f,.178f},
  {.37f,.725f,.124f,.138f,.150f},{.44f,.770f,.112f,.112f,.126f}};
 static constexpr Plan plans[]={
  {male,7,9,{-.345f,.122f,.62f,.300f,.255f,.100f,.10f,{.128f,.086f,.057f,.052f,.060f},1.55f},
   {.235f,.114f,.61f,.265f,.275f,.100f,.0f,{.114f,.080f,.061f,.057f,.063f},1.40f},Way::Lumber,.70f,.34f,.31f,1.0f,.10f},
  {female,7,9,{-.335f,.112f,.62f,.300f,.255f,.100f,.10f,{.118f,.078f,.052f,.048f,.055f},1.55f},
   {.225f,.103f,.61f,.265f,.275f,.100f,.0f,{.102f,.071f,.055f,.052f,.058f},1.40f},Way::Lumber,.70f,.34f,.29f,1.0f,.10f},
  {small,7,9,{-.26f,.102f,.61f,.290f,.250f,.100f,.10f,{.106f,.075f,.053f,.050f,.059f},1.5f},
   {.185f,.096f,.60f,.255f,.270f,.100f,.0f,{.096f,.072f,.057f,.055f,.062f},1.4f},Way::Lumber,.75f,.26f,.28f,1.0f,.08f}};
 Beast b=begin(115,plans[cub?2:boar?0:1],a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 // Black with a breath of brown underneath, and a cool shine on top.
 const V coal=cub?rgb(0x2a2422):rgb(0x201d1f),deep=rgb(0x171416),shine=cub?rgb(0x6f6765):rgb(0x6a7080),
  tan=rgb(0x8d6a48),pale=rgb(0xb0906a),cream=rgb(0xe2d3b4),horn=rgb(0x4b423b),black=rgb(0x121012);
 // Some wear a pale mark on the chest.
 const bool blaze=b.idle.seed<.35f;
 auto coat=[&](const Spot &s){
  const float n=blot(s.x*.45f,s.y,s.z,.07f);
  V c=mix(coal,deep,.75f*edge(.1f,-.8f,s.top));
  // Hollows behind the shoulder and before the thigh.
  c=mix(c,deep,.55f*edge(.09f,.0f,ab(s.x-.06f-.10f*s.top))*edge(.7f,.0f,s.top));
  c=mix(c,deep,.45f*edge(.08f,.0f,ab(s.x+.17f))*edge(.45f,-.2f,s.top));
  c=mix(c,shine,.62f*blackBearShine(pos(s.x,s.y,s.z),axisY*s.side+axisZ*s.top,n));
  if(blaze&&s.top<-.1f&&s.x>.2f){
   const float arm=ab(s.y),mid=.43f+.35f*arm;
   c=mix(c,cream,.80f*edge(.055f,.015f,ab(s.x-mid))*edge(.095f,.045f,arm));
  }
  return c*(.92f+.16f*n);
 };
 const bool close=b.close,far=b.far;b.close=false;b.far=far&&crowdLOD>1;
 hide(b,a.x,a.y,a.heading,a.id,coat);b.far=far;
 // Short fur that lies flat: it only breaks up the outline.
 if(b.near)brownBearFur(b,1,sleeve.n-3,-1,close?.092f:.095f,close?.028f:.038f,.055f,.20f,[&](const Spot &s){return s.top<-.86f&&s.u<.62f?V{-1,0,0}:coat(s);},close);
 auto limb=[&](const Spot &s,int,int j){
  const float n=blot(s.x,s.y,s.z*.45f,.06f);
  V c=mix(coal,deep,edge(.15f,.75f,s.u)*.6f);
  c=mix(c,shine,.40f*edge(.9f,.4f,s.u)*blackBearShine(pos(s.x,s.y,s.z),axisY*s.side+axisX*(.7f*s.top)+axisZ*.35f,n));
  return c*((s.side*j<-.2f?.80f:.92f)+.18f*n);
 };
 bool furred=false;if(close)b.legSides=8;
 legs(b,coat,[&](const Spot &s,int i,int j){
  if(!furred&&b.near){
   furred=true;
   brownBearFur(b,1,sleeve.n-2,1,close?.075f:.095f,close?.026f:.036f,.07f,.10f,[&](const Spot &q){
    if(q.side*j<-.35f||(q.top>.3f&&q.u>.12f))return V{-1,0,0};
    return mix(coat(onTrunk(b,q)),limb(q,i,j),sm(.06f,.24f,q.u));
   });
  }
  return limb(s,i,j);
 },[&](int i,int,const Leg &l){
  b.close=close;furred=false;
  brownBearPaw(b,l,i<0,mix(coal,deep,.4f),horn,i>0?.55f:.35f);
  b.close=false;
 });
 tail(b,{.12f,-1.10f,-.25f,.036f,.040f,.35f,.12f,1.4f},[&](const Spot &){return mix(coal,deep,.3f);});
 b.close=close;
 {
  Head head(b);
  // A cub's head is large for its body.
  const float size=cub?1.13f:1,k=b.k;b.k*=size;axisX=axisX*size;axisY=axisY*size;axisZ=axisZ*size;
  // A narrower skull, and one straight line from the brow to the nose.
  static constexpr Station adult[]={{-.120f,-.010f,.092f,.085f,.100f},{-.050f,.008f,.150f,.114f,.132f},{.030f,.008f,.152f,.116f,.136f},{.090f,-.006f,.118f,.101f,.114f},{.140f,-.024f,.078f,.082f,.088f},{.205f,-.038f,.062f,.064f,.072f},{.268f,-.045f,.058f,.056f,.062f},{.306f,-.046f,.044f,.040f,.044f}};
  static constexpr Station round[]={{-.115f,-.006f,.094f,.090f,.102f},{-.050f,.014f,.144f,.124f,.132f},{.028f,.014f,.146f,.126f,.136f},{.085f,-.006f,.116f,.102f,.112f},{.128f,-.026f,.080f,.078f,.084f},{.175f,-.040f,.062f,.058f,.066f},{.218f,-.046f,.052f,.046f,.054f},{.246f,-.048f,.036f,.031f,.035f}};
  const float start=cub?.100f:.130f;
  auto mask=[&](const Spot &s){
   const float n=blot(s.x*.5f,s.y,s.z,.05f);
   V c=mix(coal,deep,.5f*edge(-.1f,-.8f,s.top));
   c=mix(c,shine,.60f*blackBearShine(pos(s.x,s.y,s.z),axisY*s.side+axisZ*s.top+axisX*.25f,n));
   c=c*(.90f+.2f*n);
   // The tan starts below the eyes and is palest along the lips.
   const V snout=mix(tan,pale,edge(.2f,-.7f,s.top))*mix(1,.72f,edge(.5f,1,s.top)*edge(start+.10f,start,s.x));
   return mix(c,snout,edge(start,start+.034f,s.x-.022f*s.top));
  };
  shell(b,cub?round:adult,8,mask,16,16);
  if(b.close)brownBearFur(b,2,6,-1,.055f,.022f,.12f,.30f,mask);
  const float tip=cub?.246f:.310f;
  eye(b,cub?.102f:.112f,cub?.076f:.074f,cub?.030f:.032f,cub?.0245f:.0203f,rgb(0x5f361c),mix(coal,tan,.12f),1,.62f,.64f);
  // Young ones often have a tan spot over each eye.
  if(b.close&&cub)for(int j=-1;j<=1;j+=2)oval(pos(.086f,j*.055f,.068f),{.015f,.013f,.010f},mix(coal,tan,.75f),6);
  nose(b,tip,cub?-.030f:-.026f,cub?.030f:.036f,cub?.024f:.029f,black);
  static constexpr V lips[2][4]={{{.296f,.041f,-.071f},{.255f,.052f,-.077f},{.190f,.063f,-.080f},{.145f,.076f,-.070f}},{{.234f,.038f,-.068f},{.200f,.050f,-.074f},{.155f,.061f,-.077f},{.120f,.076f,-.070f}}};
  for(int i=0;i<3;i++)line(b,lips[cub][i],lips[cub][i+1],i<2?.0048f:.0040f,black);
  // Tall ears, set well apart. A cub's look even larger.
  const float g=cub?1.12f:1;
  if(b.far)for(int j=-1;j<=1;j+=2)oval(pos(-.045f,j*.108f,.142f),{.024f,.042f,.062f},coal,5);
  else ear(b,{-.045f,.088f,.080f},{-.055f,.088f+.044f*g,.080f+.106f*g},.050f*g,coal*1.15f,mix(coal,tan,.35f),1,.35f,.75f);
  b.k=k;
 }
 sexed(b,-.47f,.44f,.5f,deep);
}
}
