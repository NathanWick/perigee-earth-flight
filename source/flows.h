// Air, water and earth that move are one kind of thing: a flow. A solid stops
// you, a flow carries you. A tornado, a haboob, a blast, a hurricane, a river,
// a flood, an avalanche and a mudslide each only
// say which way they go at a place and how fast. This file is the only one that
// works out what that does to somebody, so a push is always one flow meeting
// one body, never a sum over drops or grains.
//
// A body needs nothing but its weight. How much of the flow it catches grows
// with its surface, so a leaf flies, a person stumbles and a tractor stands.
namespace flow {
constexpr float airDensity=1.2f,waterDensity=1000,gravity=9.81f;
// Storms here blow about two and a half times slower than real ones, so that a
// player can still get away. Their air pushes as hard as real wind would. The
// wind of an explosion is nearly as fast as a real one, and squeezed together.
constexpr float bite=6,squeeze=3;
// Cube root, for weights from a gram to a mountain.
float width(float kg){
 kg=mx(1e-4f,kg);
 float r=__builtin_bit_cast(float,__builtin_bit_cast(U,kg)/3+0x2a514067u);
 for(int i=0;i<2;i++)r=(2*r+kg/(r*r))/3;
 return r;
}
// What moves at a body: the air and the water around it, the water's surface
// and how much of the body is under it, 0 to 1. `thick` is the air's density.
// `mass` is snow, mud or rock that slides, `deep` the share of the body in it and
// `heavy` its density.
// Here is declared before nature.h, for the animals.
Here here;
const Here &at(double x,double y,float z,float tall){
 here={{},{},-1e6f,0,airDensity,{},0,0};
 if(slides::any()){
  const auto o=slides::sample(x,y);
  if(o.h>.05f){
   const float top=slides::bedAt(x,y)+o.h;
   if(top>z){here.deep=sat((top-z)/mx(.05f,tall));here.heavy=o.density;here.mass={o.u,o.v,0};}
  }
 }
 const float *w=strata::flowstone::waterMotion(x,y,z+.05f);
 if(w[1]>.05f&&w[0]>z){
  here.top=w[0];here.wet=sat((w[0]-z)/mx(.05f,tall));
  here.water={w[2],w[3],0};
 }
 if(weather::blowing()&&here.wet<1){
  const float h=mx(0,z-terrainZ(x,y));
  const V storm=weather::funnelWind(x,y,h)+weather::frontWind(x,y,h)+weather::cycloneWind(x,y,h),blast=weather::shocks.count>0?weather::shockWind(x,y,h):V{};
  const float a=dot(storm,storm),b=dot(blast,blast);
  here.air=storm+blast;
  if(a+b>0)here.thick*=(a*bite+b*squeeze)/(a+b);
  // Walls and a roof keep most of it out, and a few metres of rock all of it.
  if(dot(here.air,here.air)>0&&ceiling(x,y,z+.3f)<9999)
   here.air=here.air*(.15f*sm(5,0,strata::skin(x,y)-(z+2)));
 }
 return here;
}
struct Pull{V to;float k,lift;};
// The one stream that air, water and earth add up to for a body of this weight, how
// hard it drags for each metre a second, and how strongly it lifts.
Pull pull(const Here &o,float mass){
 const float half=.5f*1.1f*.04f/width(mass); // half of drag x surface / mass
 const float in=1-o.deep,a=half*o.thick*(1-o.wet)*in,b=half*waterDensity*o.wet*in,c=half*o.heavy*o.deep;
 V to=(V{o.air.x,o.air.y,0}*a+o.water*b+o.mass*c)*(1/mx(1e-9f,a+b+c));
 return {to,a+b+c,o.air.z*(1-o.wet)*in*mn(1.25f,4.22f/width(mass))};
}
// How fast it moves somebody who stands or walks and has a grip on the ground.
// Small currents are braced against. Afloat there is nothing to hold on to.
V drift(const Here &o,float mass,float grip){
 const Pull p=pull(o,mass);
 const float s=root(dot(p.to,p.to));
 if(s<.01f)return {0,0,p.lift};
 const float hold=root(grip*mx(0,gravity*(1-o.wet)*(1-.6f*o.deep)-mx(0,p.lift))/p.k);
 auto slip=[&](float v){return root(v*v+hold*hold)-hold;};
 const float go=mx(0,slip(s)-slip(.7f*hold));
 return {p.to.x/s*go,p.to.y/s*go,p.lift};
}
// What it adds to the speed of something loose within dt. The same after one
// long step as after many short ones, and never faster than the flow itself.
V push(const Here &o,float mass,V v,float dt){
 const Pull p=pull(o,mass);
 V d={p.to.x-v.x,p.to.y-v.y,0};
 const float r=p.k*root(dot(d,d))*dt;
 d=d*(r/(1+r));d.z=p.lift*dt;
 return d;
}
float out[14];
// For everything that the page moves: the air x, y and lift, the water x and
// y, its surface, the share under water, and then what that does to a body of
// this weight. Last come the snow, mud or rock that slides there: x and y, the
// share of the body in it and its density. With a grip on the ground that is its drift in metres a second.
// Without one (0) it is the change of the speed u, v within dt.
API(flowAt) float* flowAt(double x,double y,float z,float tall,float mass,float grip,float u,float v,float dt){
 const Here &o=at(x,y,z,tall);
 const V a=grip>0?drift(o,mass,grip):push(o,mass,{u,v,0},dt);
 const float row[14]={o.air.x,o.air.y,o.air.z,o.water.x,o.water.y,o.top,o.wet,a.x,a.y,a.z,o.mass.x,o.mass.y,o.deep,o.heavy};
 memcpy(out,row,sizeof row);return out;
}
}
