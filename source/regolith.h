// The local frame is rebased in multiples of 8192 m. The noise lattices
// and nested meshes address the same points on either side of a rebase.
namespace regolith {
bool active=false;
// A Moon that was dug or built on before it had craters keeps its old ground.
int cratered=2;
int bx,by,kind,column,row;
U world;
V pigment;
// Add the tile offset only to integer noise addresses. Interpolation
// stays local, including at the far side of the planet.
float field(float a,float b,int cycles){
 float x=a*cycles,y=b*cycles;
 int i=fl(x),j=fl(y);
 float u=sm(0,1,x-i),v=sm(0,1,y-j);
 i+=bx*cycles;j+=by*cycles;
 return mix(mix(seed(i,j),seed(i+1,j),u),mix(seed(i,j+1),seed(i+1,j+1),u),v)*(1.f/4294967296.f);
}
float ridge(float a,float b,int f){
 float warp=field(a+3,b+6,f/2);
 float m=field(a+warp*.6f/f,b+.4f*warp/f,f);
 return sq(1-ab(2*m-1));
}
// The Moon has no folded mountains or terraces. Impacts shape its ground,
// over broad swells. The lift keeps the crater floors above zero.
constexpr float LIFT=6700;
float swell(float x,float y){
 float a=x/8192,b=y/8192;
 return (cratered==2?LIFT:1600)+210*field(a,b,1)+75*field(a,b,6)+7*field(a,b,24)+
     1.3f*field(a,b,96)+.3f*field(a,b,384)+.1f*field(a,b,1536);
}
float relief(float x,float y){
 if(world==1&&cratered)return swell(x,y)+craters::relief(column,row,x,y);
 float a=x/8192,b=y/8192;
 float range=ridge(a,b,2);
 float bench=sm(.32f,.78f,field(a,b,6));
 return range*345+bench*136+ridge(a,b,16)*(11+31*range)+
     8*field(a,b,64)+1.28f*field(a,b,256)+.15f*field(a,b,1024);
}
// Use the drawn southwest to northeast diagonal for feet and jacks.
float floorAt(float x,float y){
 float i=fl(x),j=fl(y),u=x-i,v=y-j;
 float a=relief(i,j);
 return a+mn(u,v)*(relief(i+1,j+1)-a)+ab(u-v)*(relief(i+(u>=v),j+(v>u))-a);
}
void frame(U id,int east,int north){
 world=id;column=east;row=north;
 bx=east+int(hash(id)&2047);
 by=north+int(hash(id+197)&2047);
}
API(moonGround) void moonGround(int kind){cratered=kind;craters::choose(kind);}
API(otherFloor) float floor(U id,int east,int north,float x,float y){
 frame(id,east,north);return floorAt(x,y);
}
struct Vertex{int x,y;U world;float z;Surface rock;bool ready;};
Vertex tiles[11][76][76];
Sample& fetch(int level,int i,int j,float step,bool paint){
 auto& v=tiles[level][U(i+32768)%76][U(j+32768)%76];
 float x=i*step,y=j*step;
 const int gx=int(2*x)+bx*16384,gy=int(2*y)+by*16384;
 if(v.world!=world||gx!=v.x||gy!=v.y){
  v.world=world;v.x=gx;v.y=gy;v.z=relief(x,y);v.ready=false;
 }
 if(paint&&!v.ready){
  float r=mx(1,step*.64f);
  V normal=norm({relief(x-r,y)-relief(x+r,y),relief(x,y-r)-relief(x,y+r),2*r});
  float a=x/8192,b=y/8192;
  float grit=field(a,b,64)+.36f*field(a,b,256);
  float band=sin1(v.z*.265f+grit*1.67f+TAU*8*(a+b));
  V rock=pigment*(.6f+.34f*grit+.075f*band)+V{12,10,9};
  V sand=mix(rock,V{250,202,153},kind==2?.2f*sm(0,1,grit):0);
  V color=mix(sand,rock*.61f,sm(.016f,.14f,1-normal.z));
  v.rock={color*V{.44f,.41f,.44f},color*.76f,normal};
  v.ready=true;
 }
 static Sample slots[11][4];
 auto& entry=slots[level][(i&1)+2*(j&1)];
 entry.z=v.z;entry.material=v.rock;entry.cover=1;entry.depth=0;
 return entry;
}
V soil(V col,V ray,float z){
 float dist=1/z;
 float x=X+ray.x*dist/chartEast,y=Y+ray.y*dist;
 if(kind==1){
  // Match the hue of the lunar highlands. Grain follows the chart,
  // including when it rebases, and fades before it becomes subpixel.
  float dust=.18f*(rockNoise<128,128>(x/64,y/64)-.5f);
  if(dist<8200) dust+=.16f*sm(8200,2400,dist)*(rockNoise<512,512>(x/16,y/16)-.5f);
  if(dist<2100) dust+=.13f*sm(2100,440,dist)*(rockNoise<2048,2048>(x/4,y/4)-.5f);
  col=col*V{.76f,.74f,.70f}*(1+dust);
 }
 if(dist>360)return col;
 float a=x*.25f,b=y*.25f;
 float grain=.29f*(rockNoise<2048,2048>(a,b)-.5f)+.19f*(rockNoise<16384,16384>(8*a,8*b)-.5f)*sm(320,45,dist);
 if(dist<74){
  float pebbles=rockNoise<65536,65536>(x*8,y*8);
  grain+=sm(74,10,dist)*(.31f*(pebbles-.5f)-.26f*sm(.67f,.94f,pebbles));
  if(dist<20)grain+=sm(20,3,dist)*.32f*(rockNoise<524288,524288>(x*64,y*64)-.5f);
 }
 float shade=0;
 if(params[16]&&params[22]<35){
  float dx=(x-params[112])*chartEast,dy=y-params[113];
  float t=dx*cos1(params[19])-dy*sin1(params[19]),u=dx*sin1(params[19])+dy*cos1(params[19]);
  shade=sm(35,5,params[22])*sm(1.4f,.2f,mn(sq(t/6)+sq((u+1)/2.6f),sq(t/2)+sq(u/5)));
 }
 return col*(1+grain*sm(360,95,dist))*(1-.52f*shade);
}
}
