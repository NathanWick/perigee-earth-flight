#pragma once
#include "honeybee.h"
// Bumblebee. A round ball of fur: black, with a yellow collar, a yellow band
// and a white tail. Small smoky wings, short thick legs, a heavy swaying flight.
namespace beasts {
constexpr HoneybeeVein bumblebeeVein[]={{0,.1f,.40f,.03f,.014f},{.40f,.03f,.80f,.03f,.011f},{.05f,.6f,.50f,.45f,.009f},{.50f,.45f,.80f,.25f,.007f},{.46f,.04f,.50f,.45f,.007f}};
constexpr HoneybeeWing bumblebeeWing[]={{{.050f,.125f,.495f},.66f,honeybeeFore,7,bumblebeeVein,5,{-.90f,.36f,.10f},{.24f,.94f,-.16f},0},
 {{-.040f,.120f,.480f},.44f,honeybeeHind,6,honeybeeHindVein,1,{-.86f,.46f,.09f},{.24f,.94f,-.16f},.18f}};
void draw80(const Call &a){
 Beast b=loose(a);
 const bool drone=a.self.male(),dead=foldBody>0;const float kid=1-a.self.grown,own=TAU*b.idle.seed,k=b.k;
 Station abdomen[]={{-.690f,.250f,.024f,.024f,.024f},{-.668f,.254f,.084f,.076f,.082f},{-.590f,.276f,.166f,.146f,.160f},{-.460f,.302f,.236f,.204f,.220f},{-.325f,.316f,.258f,.222f,.234f},{-.200f,.322f,.206f,.194f,.182f},{-.100f,.325f,.070f,.070f,.070f}};
 // At rest it pumps air through its abdomen.
 if(!dead)for(auto &s:abdomen){const float g=1+.028f*b.rest*sin1(T*4.2f+own);s.w*=g;s.up*=g;s.down*=g;}
 static constexpr Station thorax[]={{-.180f,.335f,.060f,.060f,.060f},{-.145f,.335f,.135f,.130f,.115f},{-.050f,.335f,.208f,.190f,.160f},{.055f,.332f,.226f,.205f,.172f},{.160f,.326f,.198f,.180f,.155f},{.235f,.318f,.130f,.120f,.112f},{.270f,.315f,.060f,.060f,.060f}};
 static constexpr Station head[]={{.245f,.318f,.050f,.045f,.050f},{.280f,.312f,.126f,.108f,.128f},{.340f,.300f,.156f,.128f,.166f},{.405f,.282f,.140f,.120f,.166f},{.452f,.262f,.100f,.094f,.132f},{.480f,.245f,.050f,.055f,.080f}};
 static constexpr float cut[]={-.610f,-.505f,-.340f,-.200f};
 static constexpr RedKingCrabLeg legs[]={
  {{.165f,.100f,.200f},{.290f,.120f,.050f},{.370f,.240f,.004f},.16f,.17f,.10f,.25f,.006f,.35f,{.042f,.037f,.034f,.031f,.030f,.024f,.018f,.009f},0,{.1f,.5f,1}},
  {{.065f,.115f,.190f},{-.020f,.200f,.010f},{.050f,.390f,.004f},.18f,.19f,.11f,.25f,.006f,.35f,{.044f,.037f,.034f,.031f,.030f,.024f,.018f,.009f},0,{0,.5f,1}},
  {{-.040f,.110f,.190f},{-.340f,.190f,-.010f},{-.330f,.370f,.004f},.21f,.23f,.14f,.25f,.006f,.35f,{.050f,.042f,.037f,.037f,.040f,.050f,.030f,.012f},0,{-.1f,.5f,1}}};
 static constexpr HoneybeeFuzz fuzz[]={{1,-.16f,.25f,116,.062f,.034f},{0,-.665f,-.14f,106,.052f,.034f},{2,.27f,.40f,28,.046f,.024f}};
 HoneybeeKind q={abdomen,7,thorax,7,head,6,{-.140f,0,.325f},{.255f,0,.315f},cut,4,
  {.362f,.112f,.318f},{.074f,.058f,.106f},0x1a1110,
  {{.450f,.042f,.318f},{.520f,.110f,.405f},{drone?.715f:.655f,.175f,.325f}},.0165f,{.455f,0,.150f},.145f,.040f,
  legs,bumblebeeWing,2,fuzz,3,0x8d8f8c,0x2c1d18,drone?0:.03f,drone?0:.056f,34,1.0f,.25f};
 // Heavy in the air: it sways, rolls and sinks a little between pulls.
 if(!dead&&!a.mounted&&!bonds::ridden()){
  const float air=1-b.rest,roll=air*(.13f*sin1(T*2.2f+own)+.05f*sin1(T*4.7f+own));
  origin=origin+axisZ*(air*.05f*sin1(T*1.9f+own))+axisY*(air*.06f*sin1(T*2.2f+own+1.2f));
  const V y=axisY;axisY=y*cos1(roll)+axisZ*sin1(roll);axisZ=axisZ*cos1(roll)-y*sin1(roll);
 }
 // The young ones are paler, as if dusted with silver.
 const V gold=mix(rgb(0xeeb12c),rgb(0xe6d59a),.6f*kid),ink=mix(rgb(0x2c2421),rgb(0x5a524c),.5f*kid),snow=rgb(0xf3ecdd);
 honeybee(a,b,q,[&](const Spot &s){
  V c=ink;
  if(s.u<.5f){const int i=honeybeeBand(cut,4,s.x-(b.far?.055f:0));c=i<2?snow:i==3?gold:ink;}
  else if(s.u<1.5f)c=mix(ink,gold,sm(.075f,.110f,s.x)*sm(-.75f,-.35f,s.top));
  else c=mix(ink,gold,drone?.9f*sm(.30f,.55f,s.top)*sm(.44f,.38f,s.x)+.9f*sm(.40f,.43f,s.x)*sm(.24f,.20f,s.z):.6f*sm(.5f,.9f,s.top)*sm(.38f,.31f,s.x));
  // Lighter and darker hairs.
  return c*(1+.10f*s.top+.07f*sin1(37*s.x+5*s.top)*sin1(11*s.side+4*s.x));
 },[&](const Spot &s,int,int){return mix(rgb(0x2a201d),rgb(0x6a4a34),.25f*s.top+.6f*sm(2.8f,3.4f,s.u));});
}
}
