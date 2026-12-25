// The land of a new world for the server, without the game: how high, how wet,
// what grows, and what it looks like from somewhere. It is the engine's own
// survey (earth.cpp), so an answer is the ground a player stands on. Only what
// is asked for here is linked, which keeps it small enough for the Worker.
// Built by source/forge-scout.sh, used by worker/scout.js. It knows nothing of
// what players build or dig.
#define API(name)
#include "earth.cpp"
#define SCOUT(name) extern "C" __attribute__((export_name(#name)))
namespace scout {
constexpr int most=1<<16;
enum Water{Dry,River,Pond,Sea,Lake};
// What one spot is like. Eight floats, in this order.
struct Spot{float z,depth,water,shore,trees,dry,snow,level;};
Spot spots[most];
bool lake(long long reach){
 if(reach<0||reach>=district::bytes[0])return false;
 return district::LakeBank::spacing(((const int*)(district::bytes+4+5*reach))[4])>0;
}
Spot at(float x,float y){
 const float soil=land(x,y),shore=bankMeter(x,y,soil);
 const bool sea=soil<.12f;
 Spot p{baseTerrain(x,y),0,Dry,shore,0,dryland(x,y),0,0};
 p.level=p.z;
 if(shore<0){
  p.depth=sea?mx(ocean::depth(x,y),basinDepth(x,y,shore,true)):basinDepth(x,y,shore,false);
  p.water=sea?Sea:ponds::bank(x,y)<0?Pond:lake(district::survey(x,y).reach)?Lake:River;
 }else p.trees=forest(x,y);
 const auto air=district::weatherAt(x,y);
 const float w=district::earthWeight(x,y),line=frostLine(y);
 p.snow=mx(polar(y),w*sm(line-230,line+420,mx(p.z,air.elevation)));
 return p;
}
// The ground with a crown of leaves on it, as one sees it from afar.
float canopy(float x,float y,float far){
 if(far<45)return 0;
 const float f=forest(x,y);
 return f<.3f?0:sm(.3f,.62f,f)*(5+9*noise(x*.16f,y*.16f))*sm(45,110,far)*(bankMeter(x,y,land(x,y))>3);
}
V light(){return norm({-.55f,-.35f,.62f});}
// How a spot looks from `far` away. `n` is the slope of the ground there. The
// palette is that of the flight map (mapColor), without its own shading.
V colour(float x,float y,float z,float far,V n){
 const float soil=land(x,y),shore=bankMeter(x,y,soil);
 if(shore<0)return soil<.12f?mix(rgb(0x2f7f94),rgb(0x14486b),sat(-shore/500)):mix(rgb(0x4e97a3),rgb(0x2c6a86),sat(-shore/14));
 const float w=district::earthWeight(x,y),line=frostLine(y);
 V ink=mix(rgb(0x879755),rgb(0x235f43),forest(x,y));
 ink=mix(ink,rgb(0xb59862),dryland(x,y));
 ink=mix(ink,rgb(0x877b6b),.8f*sm(8,415,z));
 ink=mix(ink,rgb(0x8d8274),sm(.86f,.62f,n.z));
 const float ice=mix(sm(334,471,z),sm(line-230,line+420,mx(z,district::weatherAt(x,y).elevation)),w);
 ink=mix(ink,rgb(0xe1f2f8),mx(ice,polar(y)));
 ink=mix(ink,rgb(0xcdbb8c),soil<.9f?.8f:sm(5,1,shore)*.55f);
 const float k=1/mx(4,far*.02f);
 return ink*((.4f+.8f*sat(dot(n,light())))*(.88f+.24f*noise(x*k,y*k)));
}
// Far from the village a coordinate is only good to a metre or two, so a
// slope is measured over more than that.
V slope(float x,float y,float z,float d){
 return norm({(z-baseTerrain(x+d,y))/d,(z-baseTerrain(x,y+d))/d,1});
}
constexpr int wide=640,high=400;
U picture[wide*high];
}
SCOUT(coast) B* scoutCoast(){return shore;}
SCOUT(islands) B* scoutIslands(){return islands;}
SCOUT(lineIndex) U* scoutLines(){return district::index();}
SCOUT(cityDEM) B* scoutCity(){return district::districtRelief();}
SCOUT(climateGrid) B* scoutClimate(){return district::climateGrid();}
SCOUT(spots) scout::Spot* scoutSpots(){return scout::spots;}
SCOUT(picture) U* scoutPicture(){return scout::picture;}
// Everything above has to be filled in first. `size` is that of the rivers.
SCOUT(open) int scoutOpen(U size){
 coastReady=true;
 worldLand(1);
 prepareRows(0,DIM);
 if(!district::load(size))return 0;
 ponds::pondsOn(1);
 return 1;
}
SCOUT(look) int look(float x,float y,float step,int across,int up){
 if(across<1||up<1||across>scout::most/up)return 0;
 for(int j=0;j<up;j++)for(int i=0;i<across;i++)
  scout::spots[j*across+i]=scout::at(x+i*step,y+j*step);
 return across*up;
}
// Leaves the small streams out, for looking at many far places quickly.
SCOUT(coarse) void coarse(int on){watershed::regional=on!=0;}
// From above, north up, `step` metres to a pixel.
SCOUT(chart) int chart(double x,double y,float step,int w,int h){
 if(w<1||h<1||w>scout::wide||h>scout::high)return 0;
 using namespace scout;
 static float above[wide+1];
 const float d=mx(4,step);
 auto east=[&](int i){return float(x+(i+.5f-w*.5f)*step);};
 for(int j=-1;j<h;j++){
  const float v=y+(h*.5f-j-.5f)*step;
  float left=0;
  for(int i=0;i<=w;i++){
   const float u=east(i),z=baseTerrain(u,v);
   // The row above and the pixel to the left are the slope, unless a pixel is
   // so small that they would be the same coordinate.
   if(j>=0&&i<w){
    const V n=step<4?slope(u,v,z,d):norm({((i?left:z)-z)/step,(z-above[i])/step,1});
    picture[j*w+i]=pack(colour(u,v,z,step*160,n));
   }
   above[i]=left=z;
  }
 }
 return w*h;
}
// What somebody sees who stands at x, y with the eye at height z. Angles in
// radians: yaw from north to the east, tilt above level. Column by column,
// from near to far, each ground point hides what is lower behind it.
SCOUT(view) int view(double x,double y,float z,float yaw,float tilt,float fov,int w,int h,float reach){
 if(w<1||h<1||w>scout::wide||h>scout::high)return 0;
 using namespace scout;
 const float f=.5f*w/(sin1(fov*.5f)/cos1(fov*.5f)),horizon=h*.5f+f*(sin1(tilt)/cos1(tilt));
 for(int i=0;i<w;i++){
  const float u=(i+.5f-w*.5f)/f,s=sin1(yaw),c=cos1(yaw),dx=s+u*c,dy=c-u*s;
  int top=h;
  for(float t=1.2f;t<reach&&top>0;t*=1+mx(.011f,1.6f/f)){
   const float far=t*root(1+u*u),a=x+dx*t,b=y+dy*t;
   const float ground=baseTerrain(a,b),lift=canopy(a,b,far);
   int row=int(horizon-f*(ground+lift-far*far/12742000-z)/t);
   if(row>=top)continue;
   V ink=colour(a,b,ground,far,slope(a,b,ground,mx(4,far*.012f)));
   if(lift>1)ink=mix(ink,rgb(0x2c5b36),.6f)*(.72f+.5f*noise(a*.13f,b*.13f));
   ink=mix(ink,rgb(0xb9d0e2),1-1/(1+far/9000));
   row=row<0?0:row;const U p=pack(ink);
   for(int j=row;j<top;j++)picture[j*w+i]=p;
   top=row;
  }
  for(int j=0;j<top;j++)picture[j*w+i]=pack(mix(rgb(0xc9dcea),rgb(0x5d95cf),sat((horizon-j)/(.9f*h))));
 }
 return w*h;
}
// Between which heights a river runs near one point of its course, seen across
// it: the middle of the water and the higher ground within `reach` on each side.
float answer[8];
SCOUT(across) float* across(float x,float y,float u,float v,float reach){
 float best=1e9f,mid=0;
 for(int i=-20;i<=20;i++){
  const float d=i*18,e=district::survey(x+u*d,y+v*d).water;
  if(e<best){best=e;mid=d;}
 }
 x+=u*mid;y+=v*mid;
 const float level=baseTerrain(x,y);
 float left=level,right=level;
 for(float d=30;d<=reach;d*=1.35f){left=mx(left,baseTerrain(x-u*d,y-v*d));right=mx(right,baseTerrain(x+u*d,y+v*d));}
 const float s[]={x,y,level,best,left-level,right-level,land(x,y),0};
 memcpy(answer,s,sizeof s);return answer;
}
