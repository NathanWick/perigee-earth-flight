// Evaluate only the plants requested by the active landscape tiles.
// The procedural site and its mature size never change. Fire restarts
// succession locally, while felled/cleared sites stay in the build journal.
namespace succession {
constexpr float year=365.2425f;
float phase(float elapsed,float period){
 float cycles=elapsed/period;
 return cycles-fl(cycles);
}
float lifetime(U k){return 78+55*rand1(k+814);}
API(treeAge) float age(U k,float x,float y){
 float years=lifetime(k);
 float days=regions::sinceFire(x,y);
 if(days>=0){
  // Each seed takes a different time to establish after a burn.
  float rest=.6f+2.4f*rand1(k+602);
  return phase(mx(0,days/year-rest),years)*years;
 }
 return phase(regions::day/year+years*rand1(k+601),years)*years;
}
bool snag(U k,float x,float y){
 return age(k,x,y)>lifetime(k)-3;
}
API(treeGrowth) float treeScale(U k,float x,float y){
 float elapsed=regions::sinceFire(x,y);
 if(elapsed>=0&&elapsed<365)return 1;
 float a=age(k,x,y),life=lifetime(k);
 // Young crown, full canopy and brief period of standing deadwood.
 return (.103f+.897f*sm(0,14+9*rand1(k+702),a))*(1-.58f*sm(life-3,life,a));
}
API(plantGrowth) float plant(U k,float x,float y,int layer){
 float period=layer?(3+12*rand1(k+47))*year:60+260*rand1(k+47);
 float fire=regions::sinceFire(x,y);
 float days=fire<0?regions::day+period*rand1(k+601):fire-(layer?45:6)*(1+2*rand1(k+92));
 if(days<0)return 0;
 float a=phase(days,period);
 return (.15f+.85f*sm(0,layer?.27f:.46f,a))*(1-.85f*sm(layer?.91f:.68f,1,a));
}
}
