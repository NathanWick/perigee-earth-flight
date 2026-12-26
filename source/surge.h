// Bounded shallow-water disturbance over the ordinary surveyed free
// surface. Signed displacement and face discharge are transient. Each
// flux debits one column and credits its neighbour by the same amount.
// Several waves run at once, each on a grid of its own, wherever they are. One
// that begins elsewhere never ends another. Where grids overlap they add up.
namespace surge {
constexpr int half=48,side=half*2+1,n=side*side;
struct Cell {float level,depth,eta,u,v,change;};
// A wave called on dry land brings its own water. It wells up during the
// first moments (swell, in metres a second) and is gone when the wave rests.
constexpr float welling=1.5f;
// More may keep coming until `hold`, `crest` metres high where it comes in.
// Such a wave runs down a valley and leaves at the edge of the grid. Waves that
// begin while another is on its way join it, each with a spring of its own.
struct Spring {float i,j,born,swell,hold,crest;};
constexpr int springs=4;
// The last water sinks away at this pace (m/s), so a flood that is over is
// seen to go down instead of being gone from one moment to the next.
constexpr float sinking=.3f;
struct Wave {
Cell grid[n];
float cx,cy,spacing,age,scale,remaining;
Spring spring[springs];
int sprung;
// One that shall run far loses less of its pace on the way (`drag`, a share a second).
// `high` is how far the water stands from its level of rest, where it does most.
float mound,hold,rest,drag,high;
bool on;
U stamp;
float late()const{return mx(0,age-rest);}
float ends()const{return 27+rest+high/sinking;}
bool near(float x,float y)const{return on&&mx(ab(x-cx),ab(y-cy))<spacing*half;}
float displacement(float x,float y)const{
 float a=(x-cx)/spacing+half,b=(y-cy)/spacing+half;
 int i=mn(side-2,fl(a)),j=mn(side-2,fl(b));
 auto p=grid+i+side*j;
 return mix(mix(p[0].eta,p[1].eta,a-i),mix(p[side].eta,p[side+1].eta,a-i),b-j);
}
// How fast the wave carries what floats in it, east and north. The discharge
// lives on the faces between columns, half a cell on from the middle of each.
V stream(float x,float y)const{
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
void settle(Cell &c,float u,float v);
void tick(float dt){
 remaining+=dt*scale;
 // Cap effective depth for dispersion on very deep basins. Limit
 // gravity-wave travel to under half a cell in each explicit substep.
 float step=mn(1.f/30,.38f*spacing/root(9.81f*55));
 while(remaining>=step){
  remaining-=step;age+=step;
  float k=step/spacing,energy=0;
  for(int q=0;q<sprung;q++){
   const auto &w=spring[q];
   const bool wells=w.swell>0&&age-w.born<welling,runs=age<w.hold;
   if(!wells&&!runs)continue;
   for(int j=mx(0,-fl(mound-w.j));j<side&&j<=w.j+mound;j++)for(int i=mx(0,-fl(mound-w.i));i<side&&i<=w.i+mound;i++){
    const float d=root(sq(i-w.i)+sq(j-w.j));
    if(d>=mound)continue;
    float &eta=grid[i+j*side].eta;const float k=sm(mound,mound*.3f,d),high=w.crest*k;
    if(wells)eta+=w.swell*step*k;
    if(runs&&high>eta)eta+=(high-eta)*step*1.5f;
   }
  }
  auto exchange=[&](Cell &a,Cell &b,float &flux){
   const float sill=mx(a.level-a.depth,b.level-b.depth);
   float l=a.level+a.eta,r=b.level+b.eta;
   float carrier=mn(55,mx(l,r)-sill);
   if(carrier<=.0001f){flux=0;return;}
   // Remove the natural steady gradient only on already flowing water.
   // The deeper it gets, the more of that gradient is there to drive it on.
   const float steady=mx(a.level,sill)-mx(b.level,sill),over=hold>0?mx(0,.5f*(a.eta+b.eta)):0;
   float drop=mx(l,sill)-mx(r,sill)-steady*(1-over/(mn(a.depth,b.depth)+over+.01f));
   flux=(flux+9.81f*carrier*k*drop)/(1+step*(drag+sm(9,19,late())));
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
   a.eta+=a.change;a.change=0;
   a.eta-=step*sm(18,27,late())*mx(-sinking,mn(sinking,a.eta));
   energy=mx(energy,ab(a.eta));
  }
  if(hold>0)for(int j=0;j<n;j++){
   const int i=j%side,k=j/side,rim=mn(mn(i,side-1-i),mn(k,side-1-k));
   if(rim<4)grid[j].eta*=1-step*(4-rim);
  }
  high=energy;
  if(age>rest+2&&age>hold&&energy<.002f){stop();return;}
 }
 stamp=++epoch;
}
void stop();
};
constexpr int most=6;
Wave waves[most];
int active;
Wave *latest; // the one that began last, for feedSurge
// The ground as the waves know it, and the planet it belongs to.
U last;int world;
// Set while the water below the waves is surveyed, and across a replay of the
// journal, which lays the same ground again under the same waves.
bool still,kept;
void Wave::stop(){on=false;--active;++layout;++epoch;}
void reset(){
 if(!kept){for(auto &w:waves)w.on=false;active=0;}
 kept=false;
}
bool near(float x,float y){
 if(active&&!still)for(auto &w:waves)if(w.near(x,y))return true;
 return false;
}
float displacement(float x,float y){
 float sum=0;
 for(auto &w:waves)if(w.near(x,y))sum+=w.displacement(x,y);
 return sum;
}
V stream(float x,float y){
 V sum={};
 for(auto &w:waves)if(w.near(x,y))sum=sum+w.stream(x,y);
 return sum;
}
// The finest columns here, for slopes.
float columns(float x,float y){
 float fine=1e9f;
 for(auto &w:waves)if(w.near(x,y))fine=mn(fine,w.spacing);
 return fine;
}
// The highest surface that a column next to this place really has.
float surface(float x,float y){
 float top=-1e9f;
 for(auto &w:waves)if(w.near(x,y)){
  const int i=fl((x-w.cx)/w.spacing+.5f)+half,j=fl((y-w.cy)/w.spacing+.5f)+half;
  const auto &p=w.grid[i+j*side];
  top=mx(top,p.level+p.eta);
 }
 return top;
}
U mark(float x,float y){
 U sum=0;
 if(active&&!still)for(auto &w:waves)if(w.near(x,y))sum^=w.stamp;
 return sum;
}
// A column on ground that has changed. The water stays where it stood. What a
// new wall takes the place of is gone, so nothing is pushed through a closed bank.
void Wave::settle(Cell &c,float u,float v){
 const float stood=c.level+c.eta;
 c.level=freeSurface(u,v);c.depth=waterDepth(u,v);
 c.eta=mx(-c.depth,mn(c.eta,stood-c.level));
}
// An edit changes only the columns it touches. A stroke anywhere in the world
// used to end every wave at once.
void follow(){
 if(!active||last==revision&&world==planet::id)return;
 if(world!=planet::id){for(auto &w:waves)if(w.on)w.stop();return;}
 still=true;
 const bool known=bedCache::allLocal(last,[](bedCache::Stroke s){
  if(!s.tint)for(auto &w:waves)if(w.on){
   const float r=s.r+1;
   const int i0=mx(0,-fl(-((s.x-r-w.cx)/w.spacing+half))),i1=mn(side-1,fl((s.x+r-w.cx)/w.spacing+half));
   const int j0=mx(0,-fl(-((s.y-r-w.cy)/w.spacing+half))),j1=mn(side-1,fl((s.y+r-w.cy)/w.spacing+half));
   for(int j=j0;j<=j1;j++)for(int i=i0;i<=i1;i++)w.settle(w.grid[i+j*side],w.cx+(i-half)*w.spacing,w.cy+(j-half)*w.spacing);
  }
  return true;
 });
 if(!known)for(auto &w:waves)if(w.on)for(int j=0;j<n;j++)w.settle(w.grid[j],w.cx+(j%side-half)*w.spacing,w.cy+(j/side-half)*w.spacing);
 still=false;last=revision;
}
void tick(float dt){
 follow();
 for(auto &w:waves)if(w.on)w.tick(dt);
}
API(surgeVolume) float balance(){
 double sum=0;
 for(auto &w:waves)if(w.on){
  double part=0;
  for(auto &p:w.grid)part+=p.eta;
  sum+=part*w.spacing*w.spacing;
 }
 return sum;
}
}
