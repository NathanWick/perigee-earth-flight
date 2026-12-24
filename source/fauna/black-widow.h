#pragma once
#include "tarantula.h"
#include "blue-morpho.h"
// Black widow. A glossy black globe with a red hourglass underneath, carried
// high on long thin legs. Males are slight and brown with barred sides, the
// young pale and striped.
namespace beasts {
// Sews the abdomen and lays its sharp marks on the skin.
struct BlackWidowSkin {
 const Beast &b;const Station *rear;V black,red,white,shine;float male,kid;
 V operator()(const Spot &s)const{return mix(black*(.86f+.30f*s.top),shine,(b.near?.12f:.30f)*edge(.55f,1.f,s.top));}
 // A six-cornered patch: its middle, and corners as steps along and around.
 // around is measured from the middle of the back, in radians.
 void patch(Fans &f,const RedKingCrabShell &q,float x,float turn,const float (*c)[2],float rx,float ry,V mid,V rim,float out)const{
  auto on=[&](float u,float v,float o,V col){const float t=PI*.5f+turn+v*ry;return bodyChip::Knot{q.on(x+u*rx,t,o),q.normal(x+u*rx,t),col};};
  auto *r=f.add(on(0,0,out*1.5f,mid));
  for(int i=0;i<=6;i++)r[i]=on(c[i%6][0],c[i%6][1],out,rim);
 }
 void sew()const{
  static constexpr float disc[6][2]={{1,0},{.5f,.87f},{-.5f,.87f},{-1,0},{-.5f,-.87f},{.5f,-.87f}};
  const RedKingCrabShell q(rear,9);
  q.draw(b,[&](const Spot &s){return (*this)(s);},b.close?12:9,b.close?18:16);
  if(b.far)return;
  // The hourglass, two triangles that meet at a narrow waist.
  const int cols=b.near?6:2,rows=b.near?8:4;
  for(int i=0;i<=rows;i++)for(int e=0;e<=cols;e++){
   const float u=2.f*i/rows-1,v=(2.f*e/cols-1)*(.13f+.87f*ab(u)),x=-.430f+.125f*u,t=-PI*.5f+.50f*v;
   morphoNet[i*(cols+1)+e]={q.on(x,t,b.near?.004f:.002f-.018f*ab(v)),q.normal(x,t),red*1.15f};
  }
  // Further off the skin has flat faces, and the mark lies flat on them.
  morphoLay(cols,rows,false,false);
  Fans f(6);
  if(b.near)patch(f,q,-.610f,0,disc,.024f,.17f,red,red,.006f);
  for(int j=-1;j<=1;j+=2){
   // Light from the sky on a wet black skin.
   if(b.near)patch(f,q,-.330f,.62f*j,disc,.085f,.24f,shine,black*1.08f,.005f);
   if(male+kid>.3f)for(int i=0;i<(b.near?3:2);i++){
    // Bars, pale with a red heart on males.
    patch(f,q,-.235f-.125f*i,1.05f*j,disc,.021f,.52f,male>.5f?red:white,white,.007f);
   }
  }
  if(b.near&&male+kid>.3f)for(int i=0;i<3;i++)patch(f,q,-.24f-.13f*i,0,disc,.045f,.16f,white,white,.006f);
 }
};
void draw96(const Call &a){
 const Beast b=loose(a,.45f);
 const float kid=1-sm(.10f,.40f,a.self.age);const bool male=a.self.male()&&kid<.5f;
 static constexpr Station full[]={{-.680f,.375f,.028f,.028f,.028f},{-.662f,.380f,.090f,.085f,.080f},{-.600f,.395f,.180f,.172f,.165f},{-.500f,.405f,.248f,.238f,.228f},{-.385f,.410f,.272f,.255f,.245f},
  {-.270f,.405f,.245f,.232f,.215f},{-.180f,.390f,.172f,.165f,.145f},{-.125f,.370f,.090f,.085f,.075f},{-.105f,.362f,.028f,.028f,.028f}};
 Station rear[9];const float slim=male?.62f:1-.12f*kid;
 for(int i=0;i<9;i++){rear[i]=full[i];rear[i].z-=.035f*sat((-.105f-full[i].x)*3);rear[i].w*=slim;rear[i].up*=slim;rear[i].down*=slim;if(male)rear[i].z+=.07f*sat((-.105f-full[i].x)*5);}
 static constexpr Station front[]={{-.110f,.345f,.030f,.026f,.026f},{-.090f,.345f,.075f,.045f,.045f},{-.030f,.342f,.115f,.066f,.062f},{.050f,.342f,.130f,.078f,.066f},{.125f,.348f,.112f,.080f,.060f},{.185f,.354f,.082f,.066f,.050f},{.215f,.356f,.050f,.040f,.034f}};
 static constexpr RedKingCrabBump bumps[]={{.010f,0,.035f,.040f,-.018f}};
 // The first pair is the longest, the third the shortest.
 static constexpr RedKingCrabLeg legs[]={
  {{.125f,.085f,.335f},{.86f,.52f,0},{.62f,.36f,0},.56f,.56f,.34f,.24f,.014f,.42f,{.026f,.023f,.021f,.023f,.018f,.015f,.013f,.004f},.012f,{0,.35f,1}},
  {{.070f,.105f,.332f},{.42f,.72f,0},{.31f,.50f,0},.44f,.44f,.28f,.24f,.012f,.42f,{.025f,.021f,.019f,.021f,.017f,.013f,.012f,.004f},.010f,{0,.35f,1}},
  {{.010f,.105f,.332f},{-.13f,.60f,0},{-.10f,.44f,0},.32f,.32f,.22f,.24f,.010f,.42f,{.024f,.020f,.018f,.020f,.016f,.013f,.011f,.004f},.008f,{0,.45f,1}},
  {{-.045f,.080f,.335f},{-.74f,.60f,0},{-.56f,.42f,0},.51f,.52f,.32f,.24f,.012f,.42f,{.026f,.023f,.020f,.023f,.018f,.014f,.013f,.004f},.012f,{0,.55f,1}}};
 static constexpr TarantulaEye eyes[]={{{.192f,.030f,.392f},{.9f,.25f,.35f},.024f},{{.178f,.068f,.386f},{.6f,.75f,.3f},.018f},{{.158f,.030f,.424f},{.45f,.2f,.9f},.016f},{{.135f,.070f,.410f},{0,.7f,.7f},.013f}};
 const V black=mix(male?rgb(0x4a3226):rgb(0x121015),rgb(0xa88d6c),.75f*kid),red=mix(rgb(0xf01c20),rgb(0xe8742c),.6f*kid);
 const V white=rgb(0xf0e6d4),shine=mix(black,rgb(0xc3d2e6),male||kid>.5f?.25f:.55f),leaf=male?rgb(0xa06a40):mix(black*1.25f,rgb(0xc4a67e),kid);
 const BlackWidowSkin skin{b,rear,black,red,white,shine,male?1.f:0.f,kid};
 const Dye coat(&skin,[](const void *o,bool,bool,bool,bool){((const BlackWidowSkin*)o)->sew();});
 Dye back(skin);back.sew=coat.sew;
 TarantulaKind kind={rear,9,front,7,bumps,1,legs,eyes,rgb(0x0c0a0e),{-.108f,0,.355f},.024f,
  {.185f,.045f,.322f},{.33f,.10f,0},{.16f,.16f,.09f},{.018f,.017f,.016f,.018f,.016f,.015f,.016f,male?.032f:.006f},
  {.195f,.028f,.340f},.095f,.028f};
 kind.fuzz=0;kind.crouch=.10f;kind.cock=.24f;kind.curious=1.1f;kind.strap=-.020f;kind.gait={0,.07f,.12f,.36f};
 tarantulaSpider(a,kind,back,[&](const Spot &s){return black*(.90f+.55f*sq(mx(0,s.top)));},[&](const Spot &s,int i,int){
  // Slim shiny legs, darker at every joint on males and young.
  const float at=s.u-fl(s.u),band=i<4?edge(.70f,1.f,at)+edge(.14f,.0f,at):0;
  return mix(black,leaf,sat(1-band))*(.90f+.45f*sq(mx(0,s.top)));
 });
}
}
