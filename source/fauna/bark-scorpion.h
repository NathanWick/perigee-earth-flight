#pragma once
#include "emperor-scorpion.h"
// Arizona bark scorpion. Slim and sandy, paler and almost clear at the legs,
// with long thin pincers and a long thin tail. The male's tail is the longer.
namespace beasts {
void draw97(const Call &a){
 const bool male=a.self.male();const float kid=1-sm(.10f,.40f,a.self.age),fat=male?.92f:1.10f,tail=(male?1.08f:.95f)-.08f*kid;
 static constexpr Station head[]={{.085f,.345f,.112f,.070f,.066f},{.15f,.347f,.128f,.080f,.072f},{.24f,.346f,.118f,.078f,.070f},{.32f,.342f,.096f,.066f,.060f},{.375f,.338f,.076f,.050f,.048f},{.395f,.335f,.060f,.034f,.036f}};
 Station back[]={{-.500f,.342f,.046f,.036f,.036f},{-.445f,.342f,.074f,.052f,.048f},{-.35f,.343f,.112f,.072f,.066f},{-.22f,.344f,.136f,.084f,.076f},{-.07f,.345f,.138f,.086f,.078f},{.05f,.345f,.124f,.079f,.073f},{.120f,.345f,.106f,.066f,.064f}};
 for(int i=1;i<6;i++)back[i].w*=fat;
 static constexpr RedKingCrabLeg legs[]={
  {{.300f,.078f,.305f},{.54f,.50f,0},{.55f,.56f,0},.27f,.30f,.18f,.32f,.022f,.34f,{.028f,.027f,.024f,.024f,.019f,.015f,.013f,.003f},.012f},
  {{.215f,.092f,.300f},{.28f,.68f,0},{.29f,.74f,0},.30f,.35f,.20f,.32f,.024f,.34f,{.030f,.028f,.025f,.025f,.020f,.016f,.013f,.003f},.012f},
  {{.130f,.095f,.300f},{-.10f,.73f,0},{-.10f,.79f,0},.32f,.37f,.21f,.32f,.024f,.34f,{.031f,.029f,.026f,.026f,.020f,.016f,.013f,.003f},.012f},
  {{.050f,.090f,.305f},{-.50f,.66f,0},{-.52f,.70f,0},.37f,.42f,.23f,.32f,.026f,.34f,{.032f,.030f,.027f,.027f,.021f,.017f,.014f,.003f},.012f}};
 const EmperorScorpionKind q={head,6,back,7,legs,
  {{.320f,.066f,.320f},.270f,.260f,.200f,.220f,.040f,.055f,{.026f,.030f,.030f,.030f},PI/2},{.570f,.310f,.330f},.30f,
  {.155f*tail,.175f*tail,.190f*tail,.205f*tail,.235f*tail,.165f},{.043f,.042f,.041f,.040f,.038f,.045f},{.50f,1.08f,1.72f,2.36f,2.94f,4.20f},0,
  mix(rgb(0x936a36),rgb(0xd0b47e),.6f*kid),mix(rgb(0xdcba7c),rgb(0xecd6a0),.6f*kid),rgb(0x5a4022),rgb(0xe2ca94),rgb(0xc8a266),rgb(0x8a532a),rgb(0xf0dca6),rgb(0xc99c56),rgb(0x2a1209)};
 emperorScorpion(a,q);
}
}
