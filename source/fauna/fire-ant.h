#pragma once
#include "carpenter-ant.h"
// Red fire ant. Copper red with a small dark abdomen, a square head, two waist
// nodes, clubbed feelers and a sting. It is never still, and holds its abdomen
// up and shakes it at anyone who comes close.
namespace beasts {
constexpr Station fireAntAbdomen[]={{-.470f,-.030f,.016f,.015f,.016f},{-.435f,-.022f,.056f,.052f,.052f},{-.350f,-.004f,.118f,.108f,.104f},{-.240f,.012f,.154f,.142f,.130f},{-.140f,.014f,.150f,.140f,.126f},{-.060f,.008f,.106f,.100f,.092f},{-.012f,0,.048f,.046f,.044f},{.012f,0,.022f,.022f,.022f}};
constexpr float fireAntCut[]={-.415f,-.345f,-.265f,-.165f};
constexpr Station fireAntTrunk[]={{-.385f,.290f,.022f,.022f,.022f},{-.352f,.290f,.040f,.052f,.038f},{-.325f,.292f,.056f,.092f,.046f},{-.294f,.290f,.038f,.046f,.036f},{-.268f,.288f,.021f,.021f,.024f},{-.236f,.290f,.036f,.062f,.036f},{-.210f,.292f,.050f,.134f,.040f},{-.176f,.294f,.025f,.030f,.030f},
 {-.130f,.304f,.057f,.076f,.054f},{-.060f,.320f,.062f,.068f,.070f},{.030f,.338f,.074f,.092f,.086f},{.115f,.350f,.086f,.088f,.086f},{.185f,.354f,.066f,.058f,.064f},{.250f,.354f,.032f,.030f,.032f}};
constexpr Station fireAntHead[]={{-.030f,0,.062f,.050f,.052f},{-.012f,0,.114f,.080f,.082f},{.035f,0,.140f,.104f,.102f},{.105f,0,.146f,.114f,.110f},{.175f,0,.141f,.108f,.104f},{.235f,0,.124f,.090f,.088f},{.280f,0,.098f,.064f,.068f},{.308f,0,.064f,.038f,.044f},{.320f,0,.034f,.018f,.024f}};
constexpr RedKingCrabLeg fireAntLegs[]={
 {{.130f,.062f,.275f},{.400f,.350f,.004f},{.390f,.345f,.004f},.29f,.29f,.18f,.25f,.004f,.75f,{.032f,.022f,.016f,.015f,.016f,.012f,.010f,.005f},.010f,{.10f,.35f,1}},
 {{.025f,.060f,.265f},{.035f,.520f,.004f},{.030f,.500f,.004f},.30f,.31f,.19f,.25f,.004f,.75f,{.032f,.022f,.016f,.015f,.016f,.012f,.010f,.005f},.010f,{0,.35f,1}},
 {{-.075f,.054f,.262f},{-.440f,.430f,.004f},{-.420f,.420f,.004f},.34f,.38f,.21f,.25f,.004f,.75f,{.032f,.023f,.016f,.015f,.016f,.012f,.010f,.005f},.010f,{-.05f,.35f,1}}};
void draw91(const Call &a){
 Beast b=loose(a,.32f);
 const bool male=a.self.male();const float own=TAU*b.idle.seed;
 // Up goes the abdomen when it is watched, and now and then on its own.
 const float alarm=foldBody>0?0:(1-b.rest)*mx(encounter::gaze(a.x,a.y,a.heading,a.id).weight,.45f*sm(.55f,.95f,sin1(T*.7f+own)));
 const float lift=foldBody>0?0:.10f*(1-b.rest)+.10f*b.move.go+.55f*alarm+.035f*alarm*sin1(T*19+own);
 Station rear[8];for(int i=0;i<8;i++){rear[i]=fireAntAbdomen[i];rear[i].z-=rear[i].x*lift;}
 // The same habits as the carpenter ant, at a quicker beat.
 const auto now=T;T*=1.45f;
 carpenterAnt(a,b,{rear,8,fireAntTrunk,14,fireAntHead,9,fireAntCut,4,
  {-.372f,0,.290f},{.236f,0,.354f},.55f,.018f,{.140f,.132f,.046f},male?V{.042f,.028f,.044f}:V{.032f,.022f,.034f},
  {.205f,.040f,.092f},.22f,.27f,.0125f,.022f,{.284f,.066f,-.010f},.125f,4,fireAntLegs,.125f,
  male?0x1c0c08u:0x2a110au,male?0x74200fu:0x8c260eu,male?0x7c2410u:0x962b0fu,0x4a160a,0x84290f,0xaa5524,0xe0b878,0x7a3a1c,-.385f,.085f+.035f*alarm,male?.86f:1.04f});
 T=now;
}
}
