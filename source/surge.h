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
