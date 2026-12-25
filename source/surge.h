// Bounded shallow-water disturbance over the ordinary surveyed free
// surface. Signed displacement and face discharge are transient. Each
// flux debits one column and credits its neighbour by the same amount.
namespace surge {
constexpr int half=48,side=half*2+1,n=side*side;
struct Cell {float level,depth,eta,u,v,change;};
Cell grid[n];
float cx,cy,spacing,age,scale,remaining;
// A wave called on dry land brings its own water. It wells up during the
// first moments (swell, in metres a second) and is gone when the wave rests.
float swell;
constexpr float welling=1.5f,mound=11;
bool active;
U stamp,last;
void stop(){active=false;++layout;++epoch;}
bool near(float x,float y){return active&&mx(ab(x-cx),ab(y-cy))<spacing*half;}
float displacement(float x,float y){
 float a=(x-cx)/spacing+half,b=(y-cy)/spacing+half;
 int i=mn(side-2,fl(a)),j=mn(side-2,fl(b));
 auto p=grid+i+side*j;
 return mix(mix(p[0].eta,p[1].eta,a-i),mix(p[side].eta,p[side+1].eta,a-i),b-j);
}
// How fast the wave carries what floats in it, east and north. The discharge
// lives on the faces between columns, half a cell on from the middle of each.
V stream(float x,float y){
 if(!near(x,y))return {};
 const float a=(x-cx)/spacing+half,b=(y-cy)/spacing+half;
 auto mean=[&](float a,float b,auto of){
  a=mx(0,mn(side-1.01f,a));b=mx(0,mn(side-1.01f,b));
  const int i=fl(a),j=fl(b);const Cell *p=grid+i+side*j;
  return mix(mix(of(p[0]),of(p[1]),a-i),mix(of(p[side]),of(p[side+1]),a-i),b-j);
 };
 const float deep=mx(.4f,mn(55,mean(a,b,[](const Cell &c){return c.depth+c.eta;})));
 V v={mean(a-.5f,b,[](const Cell &c){return c.u;})/deep,mean(a,b-.5f,[](const Cell &c){return c.v;})/deep,0};
 // The thin edge that runs up a beach is never faster than a wave breaks.
 const float fast=root(dot(v,v)),most=mn(14,2.4f*root(9.81f*deep));
 return fast>most?v*(most/fast):v;
}
void tick(float dt){
 // A fresh terrain edit changes the boundary conditions. Do not push
 // old wave energy through a newly closed bank.
 if(last!=revision){stop();return;}
 remaining+=dt*scale;
 // Cap effective depth for dispersion on very deep basins. Limit
 // gravity-wave travel to under half a cell in each explicit substep.
 float step=mn(1.f/30,.38f*spacing/root(9.81f*55));
 while(remaining>=step){
  remaining-=step;age+=step;
  float k=step/spacing,energy=0;
  if(swell>0&&age<welling)for(int j=0;j<n;j++){
   float d=root(sq(j%side-half)+sq(j/side-half));
   if(d<mound)grid[j].eta+=swell*step*sm(mound,mound*.3f,d);
  }
  auto exchange=[&](Cell &a,Cell &b,float &flux){
   const float sill=mx(a.level-a.depth,b.level-b.depth);
   float l=a.level+a.eta,r=b.level+b.eta;
   float carrier=mn(55,mx(l,r)-sill);
   if(carrier<=.0001f){flux=0;return;}
   // Remove the natural steady gradient only on already flowing water.
   float drop=mx(l,sill)-mx(r,sill)-(mx(a.level,sill)-mx(b.level,sill));
   flux=(flux+9.81f*carrier*k*drop)/(1+step*(.21f+sm(9,19,age)));
   float move=mn((a.depth+a.eta)*.24f,mx(-(b.depth+b.eta)*.24f,k*flux));
   flux=move/k;
   a.change-=move;b.change+=move;
  };
  for(int j=0;j<n;j++){
   auto &a=grid[j];
   if(j%side<side-1)exchange(a,grid[j+1],a.u);
   if(j<n-side)exchange(a,grid[j+side],a.v);
  }
  for(auto &a:grid){
   a.eta=(a.eta+a.change)*(1-step*sm(18,27,age));a.change=0;
   energy=mx(energy,ab(a.eta));
  }
  if(age>2&&energy<.002f){stop();return;}
 }
 stamp=++epoch;
}
API(surgeVolume) float balance(){
 double sum=0;
 if(active)for(auto &p:grid)sum+=p.eta;
 return sum*spacing*spacing;
}
}
