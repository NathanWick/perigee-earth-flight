// Film-only EVA shot. Keep the flight model and pilot rig in hull coordinates.
#include "../cinema.cpp"
SHOT(eva) int eva(int w,int h,int n,float t){
 using namespace cinerescue;
 W=w;H=h;nHull=n;T=t;count=0;hallPass=true;quick=false;
 eye={params[0],params[1],params[2]};
 X=eye.x;Y=eye.y;Z=eye.z;
 right={params[7],params[8],params[9]};up={params[10],params[11],params[12]};front={params[13],params[14],params[15]};
 fov=params[6];viewScale=.5f*H/fov;aspect=.5f*W/fov;
 cameraTail=modelTile=modelTail={};sun=norm({-.53f,-.5f,.69f});cloud=-1;
 memset(image,0,W*H*4);memset(depth,0,W*H*4);
 Flight craft(t);space({},0,1,0);fade=0;
 float u=(t-23)/3;
 grove::pilot[16]=sm(0,.18f,u);
 craft.draw(t);
 Ramp ramp(craft);
 ramp.ahead=norm({-.95f+.91f*u,.4f+u,0});ramp.across=cross(ramp.ahead,vertical);
 float move=sm(.14f,.65f,u);
 ramp.top=craft.point(-4.7f*move-1.7f*u,1.15f+u*2,1.15f+u*1.25f);
 ramp.bottom=ramp.top+ramp.ahead;
 suit(craft,ramp,43.43f+.82f*sm(.01f,.32f,u));
 raster<true>(0,count);return count;
}
