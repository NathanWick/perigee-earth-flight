// Temporary hydraulic fixtures share one survey with the station renderer.
// Unloading the experiment clears state[0], including the contact intervals.
namespace station {
float state[128];
namespace yard {
constexpr float inlet=.8f,outletZ=2.5f,upperZ=2.5f,lowerZ=.1f;
// 2.25 x 6.4 m keeps the 14.4 m² receiving area while covering both
// the full four-metre head and a near-vertical last trickle.
constexpr float upperY=2,lowerY=-2.325f,lowerDepth=1.4f,lowerW=1.125f,lowerD=3.2f;
constexpr float controlsX=1.9f,controlsY=-5;
int lanes(){return int(mn(6,mx(0,state[4])));}
float laneX(int i){return (i-(lanes()-1)*.5f)*5.5f;}
float* lane(int i){return state+8+i*8;}
float capacity(int i){return lane(i)[5]+.25f;}
bool nearby(float x,float y){
 return state[0]==3&&ab(x-state[1])<17&&ab(y-state[2])<6;
}
// Include the walker's shoulder clearance so a thin glass wall cannot
// fall between two consecutive foot samples. Leave both vessels open.
template<bool floor> float contact(float x,float y,float z,float existing){
 if(!nearby(x,y))return existing;
 x-=state[1];y-=state[2];
 int i=int(fl(x/5.5f+lanes()*.5f));
 if(i<0||i>=lanes())return existing;
 x-=laneX(i);
 auto interval=[&](float lo,float hi){
  lo+=state[3];hi+=state[3];
  if(floor){if(hi<=z+.0001f)existing=mx(existing,hi);}
  else if(hi>z+.0001f)existing=mn(existing,mx(z,lo));
 };
 auto shell=[&](float cy,float base,float w,float d,float depth){
  float edge=mx(ab(x)-w,ab(y-cy)-d);
  if(edge<.25f)interval(base-.13f,base+(edge>-.16f?depth+.05f:0));
 };
 shell(upperY,upperZ,1,1,capacity(i));
 shell(lowerY,lowerZ,lowerW,lowerD,lowerDepth);
 if(ab(ab(x)-.93f)<.26f&&ab(ab(y-upperY)-.93f)<.26f)interval(-.32f,upperZ);
 if(ab(x-controlsX)<.72f&&ab(y-controlsY)<.51f)interval(-.3f,1.25f);
 if(ab(x)<.38f&&y>inlet-.18f&&y<1)interval(outletZ-.22f,outletZ+.22f);
 return existing;
}
}
}
