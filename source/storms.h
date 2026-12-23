namespace weather {
float now(){return params[251]>0?params[251]:T;}
float force(){return params[244]?sat((params[244]-1)*.25f):.5f;}
float pulse(){return params[245];}
// Horizontal air speed and upward acceleration. The footprint is the
// rendered funnel, with a quieter eye and a broader inflow at high grade.
V gust(float x,float y,float h){
 if(params[134]!=6||h>110||h< -1)return {};
 float dx=params[136]-x,dy=params[137]-y,g=force();
 float span=27+g*49,r2=dx*dx+dy*dy;
 if(r2>=span*span)return {};
 float d=root(.5f+r2),a=sm(span,4,d)*sm(110,42,h);
 float swirl=(8+g*26)*a/d,pull=(4+12*g)*a/d;
 float lift=(9+32*g)*sm(span*.64f,2,d)*sm(30+g*46,5,h);
 return {dx*pull+dy*swirl,dy*pull-dx*swirl,lift};
}
V flow;
API(windAt) V* windAt(float x,float y,float height){
 flow=gust(x,y,height);return &flow;
}
// Loss of foliage is local to this storm session. Whole-tree falls
// go through the ordinary persistent timber journal.
U stripped[2048];
// Optical coverage carried by the active funnel, separate from the
// atmospheric mass ledger. Remains constant between simulation ticks.
struct Load {float spray,leaf,smoke,ash,fallout;};
Load load;
void resetFoliage(){memset(stripped,0,sizeof stripped);load={};}
V streak(float u,float phase){
 const auto &a=load;
 float spiral=.5f+.5f*cos1(phase);
 V color=mix(rgb(0x997354),rgb(0x778794),sm(.03f,.36f,u));
 color=mix(color,mix(rgb(0x288dc2),rgb(0xb4ffff),spiral*spiral),a.spray*sm(.79f,.03f,u));
 color=mix(color,mix(rgb(0x724328),rgb(0x8eb449),spiral),a.leaf*sm(.76f,.06f,u));
 float soot=sat(a.smoke+a.ash+a.fallout);
 V plume=mix(rgb(0x3d3935),rgb(0x878384),a.ash);
 plume=mix(plume,rgb(0x493831),a.fallout);
 return mix(color,plume,soot*(.34f+.66f*spiral)*sm(1,.51f,u));
}
U scar(float x,float y){return seed(fl(x),fl(y))|1;}
API(stripLeaves) void stripLeaves(float x,float y){
 U id=scar(x,y);
 if(stripped[id%2048]!=id){stripped[id%2048]=id;stored=false;revision++;}
}
bool bare(float x,float y){
 U id=scar(x,y);return stripped[id%2048]==id;
}
float dust(){return params[134]==5?(.48f+.52f*force())*sm(95,0,params[135])*sm(-260,-95,params[135]):0;}
API(covered) int covered(float x,float y,float eyeZ){return (modified(fl(x),fl(y))||hollows::near(x,y)||strata::active)&&elevation(x,y)>eyeZ;}
void rain(){
 params[141]=params[142]=0;
 if(h>480||wet<.025f)return;
 bool hail=params[134]==7,yellow=params[134]==8;
 // Use the local freezing point from atmosphere::fall. Preserve the
 // explicitly selected hail and novelty effects. Only the air simulation
 // allocates precipitation mass, never this camera's particle pass.
 bool flakes=!hail&&!yellow&&!planet::id&&climate::enabled&&climate::at(Y,Z,.65f).temperature<=0;
 float approach=params[16]==2?sm(165,15,params[22]):0;
 float f=force(),gust=(.65f+f*5.7f)*(.95f+.27f*sin1(1.7f*now()));
 // Wet weather stays in world space. Hail bounces above the surface
 // and rain breaks into little spray fans only at exposed impact points.
 auto wrap=[](float v){return v-22*fl((v+11)/22);};
 for(int i=0;i<4500+1800*approach;i++){
  U id=hash(i+341);
  if(rand1(id+5)>wet)continue;
  float x=X+wrap(22*rand1(id+1)+now()*(1.2f+f*5.2f)+.65f*sin1(1.7f*now())-X);
  float y=Y+wrap(22*rand1(id+2)+now()*.71f-Y);
  float speed=flakes?.77f+.78f*rand1(id+7):12+6*rand1(id+7);
  float z=Z+wrap(22*rand1(id+3)-now()*speed-Z);
  if(flakes)y+=.28f*sin1(i+speed*now());
  V p={x,y,z},v=toCam(p);
  if(v.z<.43f||ab(v.x)>v.z*aspect||ab(v.y)>v.z*viewScale)continue;
  // The entire streak stays above the topmost solid voxel in its column.
  float floor=elevation(x,y);
  if(z<=floor+.058f){
   params[142]++;
   if(flakes)continue;
   float t=(floor+.058f-z)*.28f;
   if(t<0||t>1||v.z>8||ab(floor-Z)>8)continue;
   float bounce=4*t*(1-t);
   V p0=toCam({x,y,floor+.036f+(hail?.09f+.34f*f:.048f)*bounce});
   float k=(hail?.012f+.027f*f:.036f+.06f*f)*sm(1,.56f,t);
   if(p0.z<.34f)continue;
   V arm={k,0,0},tip={0,k*(hail?1.f:.64f),0};
   U glint=yellow?0xff30e7ff:hail?0xfffff9e5:0xffd1bbac;
   tri(p0-arm,p0+arm,p0+tip,glint,glint,glint);
   if(hail)tri(p0-arm,p0+arm,p0-tip,glint,glint,glint);
   continue;
  }
  if(flakes){
   float r=(.009f+.015f*rand1(id+8))*sm(.43f,2,v.z)*sm(11,8,v.z);
   V a={r,0,0},b={0,r*1.12f,0};
   U color=0xfffcfafa;
   tri(v+a,v+b,v-a,color,color,color);tri(v-a,v-b,v+a,color,color,color);
   params[141]++;continue;
  }
  float r=(hail?.011f+.029f*f:.0034f+.0025f*f)*sm(.43f,2,v.z)*sm(11,8,v.z);
  if(yellow)r*=1.85f;
  if(!hail)r*=1+.76f*approach;
  V a={r,0,0};
  if(hail){
   V b={0,r*1.14f,0},peak=v+V{r*.14f,r*.09f,-r};
   U lit=0xfffffcf1,shade=0xffccac90;
   tri(v-a,v+b,peak,lit,lit,lit);tri(v+b,v+a,peak,lit,lit,shade);
   tri(v-a,v-b,peak,shade,shade,lit);tri(v-b,v+a,peak,shade,shade,lit);
   params[141]++;continue;
  }
  float streak=(.099f+.095f*f+rand1(id)*.087f)*(1+approach*(1.2f+.6f*f));
  V end=v+projectRay({-gust*streak*.083f,-streak*.047f,streak});
  U color=yellow?(i%3?0xff19e5ff:0xff62fbff):approach>.25f?0xffffebd5:0xffe2cdb5;
  tri(v-a,v+a,end+a,color,color,color);tri(end+a,end-a,v-a,color,color,color);
  params[141]++;
 }
}
// The WebGL surface draws the funnel as a lit volume (public/twister.js).
// It takes the shape, material and haze from here, so the picture follows
// the same storm as the wind, the debris and the software renderer.
struct Twister{
 float on;V base;float height,span,force,time;
 V dust;float spray,leaf,soot,ash,fallout;V haze;float fog,pulse;
};
Twister twister;
bool volume;
API(twisterVolume) void twisterVolume(int on){volume=on;}
API(twisterView) Twister* twisterView(){return &twister;}
void describe(float x,float y,float z,float f,float t,float span){
 // Loose dust takes the colour of the ground it is torn from.
 V soil=colorAt(x,y,terrainZ(x,y),1,0).lit();
 twister={1,geographic((V{x,y,z}-eye)-cameraTail),94+88*f,span,f,t,
  mix(soil,rgb(0x997354),.45f)*(1/255.f),load.spray,load.leaf,
  sat(load.smoke+load.ash+load.fallout),load.ash,load.fallout,
  haze*(1/255.f),fog(root(sq(X-x)+sq(Y-y))),pulse()};
}
void cyclone(){
 float x=params[136],y=params[137],z=freeSurface(x,y),f=force(),t=now()*(.65f+.71f*f),span=.52f+1.23f*f;
 if(sq(X-x)+sq(Y-y)>(volume?3500.f*3500:2000.f*2000))return;
 if(volume)describe(x,y,z,f,t,span);
 Placed site;const V foot=site.at(x,y,z);
 auto axis=[&](float u){return V{foot.x+u*(13+8*sin1(u*6+t*.47f)),foot.y+u*8*cos1(t*.36f+u*4),z+u*(94+88*f)};};
 // A single camera-facing layer avoids stacking the far and near
 // sides into an opaque cylinder. Codes 52..62 carry density.
 V ring[29]={};U inks[29]={};
 if(!volume)for(int row=0;row<=38;row++){
  float u=row/38.f,r=span*(1.35f+6*f*f+8*u+25*u*u*u+53*sm(.87f,1,u)+10*sm(.17f,0,u));
  V c=axis(u);V prior={},prev={};U priorInk=0,prevInk=0;
  for(int i=0;i<=28;i++){
   float a=TAU*i/28+u*5+t*1.76f;
   float radius=r*(1+.062f*sin1(a*4+u*14-t*6)+.055f*cos1(a*7-u*22));
   V p=c+V{radius*cos1(a),radius*sin1(a),.58f*sin1(3*a+u*32)};
   float scud=noise(3*cos1(a)+u*3,3*sin1(a)-u*13+t*.73f);
   float band=.13f*cos1(4*a+32*u-6*t)+.08f*sin1(7*a+90*u-8*t);
   V col=streak(u,4*a+32*u-6*t)*(.74f-.3f*f+.36f*cos1(a+.82f)+.56f*scud+band);
   col=col+V{97,128,175}*(pulse()*sm(.12f,.94f,u));
   float facing=((X-modelTile.x-c.x)*cos1(a-.1122f)+(Y-modelTile.y-c.y)*sin1(a-.1122f))/mx(r,root(sq(X-modelTile.x-c.x)+sq(Y-modelTile.y-c.y)));
   float density=(.37f+.27f*f+.48f*scud+band)*(.26f+.74f*sm(-.05f,.59f,facing));
   density*=.49f+.51f*sm(0,.11f,u);
   U ink=(pack(mix(col,haze,fog(root(sq(X-x)+sq(Y-y)))*.44f))&0xffffff)|(U(52+10*sat(density))<<24);
   if(row&&i&&(facing>-.06f||sq(X-modelTile.x-c.x)+sq(Y-modelTile.y-c.y)<sq(r))){
    // Shade every corner on its own, so no flat facets show.
    V a=modelCam(prev),b=modelCam(prior),c=modelCam(p),d=modelCam(ring[i]);
    tri(a,b,c,prevInk,priorInk,ink);tri(c,b,d,ink,priorInk,inks[i]);
   }
   prev=p;prevInk=ink;prior=ring[i];priorInk=inks[i];ring[i]=p;inks[i]=ink;
  }
 }
 // Torn leaves follow the same circulation as the dust skirt.
 for(int i=0;i<128;i++){
  float u=rand1(i+55)+t*.23f;u-=fl(u);
  float a=2.4f*i+t*3.1f,r=(3+17*rand1(i))*span;
  V p=axis(u*.26f)+V{r*cos1(a),r*sin1(a),0};
  V l={.22f*sin1(a),-.22f*cos1(a),.09f},w={.09f*cos1(a),.09f*sin1(a),.105f*sin1(7*t+a)};
  if(rand1(i+808)<load.leaf)
   face(p-l,p+w,p+l,pack(rgb(i%2?0xbeba61:0x649847)));
  else if(rand1(i+103)<load.spray)
   face(p-l,p+w,p+l,pack(rgb(0xc1f8ff)));
 }
 // Broken wisps rising around the core and the skirt of ground dust.
 if(!volume)for(int i=0;i<200;i++){
  float u=rand1(i+311)+t*(.081f+.025f*rand1(i+20));u-=fl(u);
  float a=TAU*rand1(i+901)+t*(1.77f+.46f*rand1(i))+u*3;
  float r=span*(2.3f+6*f*f+9*u+25*u*u*u+14*sm(.21f,0,u))*(1+.41f*rand1(i+54));
  V radial={cos1(a),sin1(a),0},sweep=V{-sin1(a),cos1(a),.42f}*(r*.19f+1.6f);
  V p=axis(u)+radial*r;
  V up={0,0,1.1f+1.5f*rand1(i+444)};
  U ink=(pack(streak(u,4*a+32*u-6*t))&0xffffff)|0x34000000;
  face(p-sweep,p+up,p+sweep,ink);
 }
 for(int i=0;i<170+670*f;i++){
  float u=t*.175f+rand1(i+78);u-=fl(u);
  float a=i*1.6f+t*(2+rand1(i)),r=span*(7+14*rand1(i+201)+17*u*u);
  V p=axis(u*.52f)+V{cos1(a)*r,sin1(a)*r,0};
  float k=.13f+(.32f+.75f*f)*rand1(i+61);
  // A scrap passing the eye must not blot out the view.
  k*=sm(.8f,9,modelCam(p).z);
  V tint=rand1(i+97)<load.spray?rgb(i%2?0xbdeeff:0x4caec3):
    rand1(i+27)<load.leaf?rgb(i%2?0x71503a:0x709443):rgb(i%2?0x534234:0x888279);
  face(p,p+V{-k*sin1(a),k*cos1(a),k*.22f},p+V{0,0,k*.63f},pack(tint));
 }
}
void haboob(){
 float x=params[136],y=params[137],a=params[138],t=now();
 V f={sin1(a),cos1(a),0},r={f.y,-f.x,0};
 float level=force(),height=.52f+level;
 V center=V{x,y,terrainZ(x,y)}+f*params[135];
 if(sq(center.x-X)+sq(center.y-Y)>2500*2500)return;
 Placed site;
 space(center,0,1,0);
 center=site.at(center.x,center.y,center.z);
 for(int row=0;row<4;row++)for(int i=-14;i<=14;i++){
  U id=hash(721+row*100+i);
  float u=i*27+row*7,depth=16*cos1(i*.62f+row)+8*sin1(t*.36f+i);
  V p=center+r*u+f*depth;
  p.z+=height*(row*25+8*sin1(t*.54f+i)+13*rand1(id));
  p=p-f*(height*row*5+6*sin1(t*.83f+i));
  float k=25+6*level+10*rand1(id+55);
  V c=mix(rgb(0x9c4e2d),rgb(0xfbd399),.21f*row+.21f*rand1(id+84));
  if(visible(p+modelTile,k*2)){
   oval(p,{k,k,k*height*(row?1.17f:1.76f)},c,7);
   for(int j=0;j<3;j++){
    float spin=t*(.33f+.3f*level)+i*3+j*2.09f;
    V q=p-f*(k*.92f)+r*(j*11-11)+V{0,0,12*height*sin1(spin)};
    oval(q,{14,9,15*height},c*(.7f+.2f*cos1(spin)),5);
   }
  }
 }
}
// A deterministic branched discharge with a short afterglow. Project
// actual world segments so ridges and buildings occlude the bolt.
void lightning(){
 if(pulse()<.04f||h>650)return;
 U id=hash(U(params[246])+841);
 float a=params[138]+(rand1(id)-.5f)*1.4f;
 V foot={params[136]+235*sin1(a),params[137]+235*cos1(a),0};
 foot.z=terrainZ(foot.x,foot.y);
 V q=foot;
 auto arc=[](V p,V q,float r){
  V a=toCam(p),b=toCam(q),v={r,0,0};
  U hot=pack(mix(rgb(0x7987bb),rgb(0xfbffff),sm(.04f,.3f,pulse())));
  tri(a-v,b-v,b+v,hot,hot,hot);tri(a-v,b+v,a+v,hot,hot,hot);
 };
 for(int i=1;i<=26;i++){
  V next=q+V{18*rand1(id+i)-8,9*rand1(id+i+66)-4,10};
  arc(q,next,.34f+.57f*force());
  if(i%4==2&&i>4){
   V p=q;
   for(int j=0;j<6;j++){
    V child=p+V{(i%8==2?-1.f:1.f)*(3+10*rand1(id+723*i+j)),1,-3-7*rand1(id+j+i)};
    arc(p,child,.31f);p=child;
   }
  }
  q=next;
 }
}
void render(){
 if(h>1200)return;
 if(params[134]==6)cyclone();
 if(params[134]==4||params[134]==6)lightning();
 if(params[134]==5)haboob();
 rain();
}
}
