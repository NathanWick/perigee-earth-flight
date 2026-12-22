// A separate instance keeps staged damage, light, camera and actor memory
// out of the player's save. Only the needed game rendering code is linked.
#define API(name)
#include "earth.cpp"
#include "cinema-valley.h"

// One dry, isolated instance of the God mode excavation brush. The
// crater is expressed in coordinates relative to the point of impact.
constexpr float hitX=2.3f,at=18;
regions::Stroke crater;
float cineFloor(float x,float y){
 if(T<at)return 0;
 return crater.target*crater.weight(crater.distance2(x-hitX,y)/sq(crater.r));
}
#include "cinema-stage.h"
#include "cinema-cast.h"
#include "cinema-rescue.h"

#define SHOT(name) extern "C" __attribute__((export_name(#name)))
SHOT(hull) Hull* filmHull(){return craft;}
SHOT(camera) float* filmCamera(){return params;}
SHOT(framebuffer) U* filmPixels(){return image;}
SHOT(floor) float filmGround(float x,float y){return cineFloor(x,y);}
SHOT(channel) float riverAt(float y){return cinevalley::centre(y);}
// Time along the entry vector, including the nose's offset from the
// centre. Deceleration at altitude gives way to the final plunge.
SHOT(approach) float approachTime(float t){
 float d=mx(0,at-t);
 return d+.006f*sq(sq(d))+.14f;
}
SHOT(landing) float touchdown(){
 crater.shape(0,0,30,44,0,false);
 return landing::deployed+crater.target;
}
SHOT(scene) int film(int width,int height,int hullCount,float time){
 if(width<1||height<1||width>PIX/height||hullCount<0||hullCount>140000||time<0||time>50)return 0;
 W=width;H=height;nHull=hullCount;count=0;T=time;
 // Camera cuts and reverse seeks invalidate the parked hull's view-dependent
 // highlights. Sample them at the current pose, independent of playback order.
 hallPass=true;quick=false;eye={params[0],params[1],params[2]};
 X=eye.x;Y=eye.y;h=Z=eye.z;
 right={params[7],params[8],params[9]};
 up={params[10],params[11],params[12]};
 front={params[13],params[14],params[15]};
 fov=params[6];viewScale=.5f*H/fov;aspect=.5f*W/fov;
 cameraTail=modelTile=modelTail={};
 touchdown();
 bool orbit=T>=23&&T<29;
 sun=orbit?norm({-.93f,.35f,.27f}):norm({-.5f,-.6f,.62f});
 haze=rgb(0xb98073);cloud=-1;
 params[17]=params[24]-X;params[18]=params[25]-Y;
 memset(image,0,W*H*4);memset(depth,0,W*H*4);
 if(!orbit){
  space({},0,1,0);
  if(T>=at)cinevalley::draw();
  space({},0,1,0);
  cinestage::draw(T);
  if(T<at){space({},0,1,0);cinecast::draw(T);}
 }
 int impactStart=count;
 if(T>=10.6f&&T<23){
  const V entry={-21,14,22};
  float speed=root(dot(entry,entry));
  spectacle::eventPose(1,hitX,0,0,entry.x/speed,entry.y/speed,entry.z/speed,
                        crater.r,T-at,approachTime(T)*speed,0);
  spectacle::drawBody<1>(spectacle::bodies[0],false);
 }
 params[32]=(count-impactStart)/3;
 space({},0,1,0);cinerescue::draw(T);
 params[33]=cinerescue::onFoot;
 params[34]=cinerescue::helmet.x;params[35]=cinerescue::helmet.y;params[36]=cinerescue::helmet.z;
 // Atmospheric perspective and bounce from the incoming fireball. Apply
 // per face here so all the actors and their props get the same light.
 float glow=sm(12,18,T)*(.32f+sm(16,18,T))*(1-sm(18,20,T));
 for(int i=0;i<count;i+=3){
  V a=verts[i].p,b=verts[i+1].p,c=verts[i+2].p;
  V normal=norm(cross(b-a,c-a));
  V p=(a+b+c)*(1.f/3);
  float distance=mx(0,p.z);
  V world=eye+right*p.x+up*p.y+front*p.z;
  float rim=sq(1-ab(normal.z))*sat(.54f+.46f*dot(normal,projectRay({-.52f,.59f,.6f})));
  float key=sat(dot(normal,projectRay({-.65f,.15f,.74f})));
  V color=unpack(verts[i].c);
  float hot=sat((color.x-185)*.018f)*sat((color.x-color.z-24)*.02f);
  V base=color*V{.89f,.87f,.96f}+V{19,12,25}*rim;
  base=base+V{62,21,3}*hot+V{64,21,4}*(glow*(.27f+key));
  float mist=T<at?sm(4,120,distance)*.81f+sm(2,34,distance)*.14f:
    orbit?0:.12f*sm(22,180,distance)+.52f*sm(90,1250,distance)+.32f*sm(650,3250,distance);
  if(i>=impactStart&&i<impactStart+params[32]*3&&T<at)mist=0;
  if(orbit)base=color*V{.83f,.96f,1.16f}+V{48,27,11}*key;
  float dust=orbit?0:sm(18,19,T)*(1-sm(19,31,T))*sm(0,18,distance)*sm(10,0,world.z);
  V fogTone=T<at?rgb(0x9c6e77):mix(rgb(0x80628e),rgb(0xe99274),sm(380,2200,distance));
  V final=mix(mix(base,fogTone,mist),rgb(0xe5986b),dust*.46f);
  verts[i].c=pack(final);
 }
 raster<true>(0,count);
 return count/3;
}
