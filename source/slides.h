// Snow, mud and rock that run downhill. A slide is a depth of loose material
// on a grid with a speed of its own in every cell. Gravity pulls it down the
// land the way it pulls water, and the ground it rubs over holds it back. No
// path is planned: it finds the gullies, piles up against walls and stops
// where the slope no longer carries it.
//
// A new material is a new row of `table`, never new code. What the material
// does to whoever stands in it is up to flows.h. What it does to the land are
// ordinary terrain strokes, kept in the journal by public/slides.js. The land
// drops by as much as the slide gains and the other way round, so the surface
// anyone sees never jumps.
namespace slides {
enum Material {Snow,Mud,Rock,materials};
struct Row {
 float density; // kilograms in a cubic metre
 float rub;     // friction: the slope, rise over run, that just carries it
 float drag;    // Voellmy's drag, metres a second squared. Large is fast
 float hold;    // pascals it resists before it moves at all, as clay does
 float gather;  // metres of loose ground it can pick up on its way
 int ground;    // its row in matter::soils, which says how fast a heap settles
 float slab;    // metres that break loose, for each metre of a stroke's radius
 float powder;  // how much of it flies up as a cloud
 V light,dark;
};
constexpr Row table[materials]={
 {300,.24f,1500,140,.3f,geology::Snow,.13f,1,{240,246,252},{176,196,220}},
 {1800,.09f,400,3700,.16f,geology::Soil,.05f,.12f,{122,92,66},{62,45,33}},
 {2200,.46f,900,0,.15f,geology::Stone,.05f,.45f,{150,142,132},{84,78,72}}
};
constexpr float settling(int material){return matter::soil(table[material].ground).settle;}
constexpr int side=8,cells=side*side,tileLimit=1536,slots=4096,limit=4,strokeLimit=48;
constexpr float dry=.012f,fastest=46;
struct Tile {
 int id,i,j;
 float h[cells],u[cells],v[cells],b[cells],taken[cells];
 float nh[cells],nu[cells],nv[cells];
 float gx[cells],gy[cells]; // slope of its surface
 Tile *next[4]; // east, west, north, south, for this step
 float most;    // deepest material in it
};
Tile pool[tileLimit];
short heads[slots],chain[tileLimit];
int tiles;
struct Stroke {float x,y,r,east,north;int kind;bool done;};
struct Slide {
 bool on,resting;
 int material,power,serial,origin;
 double x,y;            // where it broke loose
 float dx,age,rest,still;
 float volume,peak,lost,speed,deep;
 float cx,cy,front,reach; // middle of the mass, and how far it has come
 float west,east,south,north;
 float combed;
 Stroke strokes[strokeLimit];int count,dig,scoured,filled;
};
Slide list[limit];
int serial;
// The bed is the land without what lies on it.
bool bare=false;
bool any(){for(auto &s:list)if(s.on)return true;return false;}
API(slidesOn) int slidesOn(){int n=0;for(auto &s:list)n+=s.on;return n;}
int slot(int id,int i,int j){return (seed(i,j)^U(id)*0x9e3779b1u)>>20;}
Tile *find(int id,int i,int j){
 for(int k=heads[slot(id,i,j)];k;k=chain[k-1]){Tile &t=pool[k-1];if(t.id==id&&t.i==i&&t.j==j)return &t;}
 return nullptr;
}
void link(int k){auto &t=pool[k];short &h=heads[slot(t.id,t.i,t.j)];chain[k]=h;h=k+1;}
void relink(){memset(heads,0,sizeof heads);for(int k=0;k<tiles;k++)link(k);}
float bedAt(double x,double y){
 // The survey keeps whole pairs of metres out there. Odd ones would double up.
 if(ab(x)>8388608)x=2*__builtin_floor(x*.5+.5);
 bare=true;
 const float z=elevation(x,y);
 bare=false;return z;
}
void survey(const Slide &s,Tile &t){
 for(int k=0;k<cells;k++)t.b[k]=bedAt((t.i*side+k%side+.5)*s.dx,(t.j*side+k/side+.5)*s.dx);
}
Tile *claim(int id,int i,int j){
 if(Tile *t=find(id,i,j))return t;
 if(tiles==tileLimit)return nullptr;
 Tile &t=pool[tiles];
 memset(&t,0,sizeof t);
 t.id=id;t.i=i;t.j=j;survey(list[id],t);link(tiles++);
 return &t;
}
int floorDiv(double v){return int(__builtin_floor(v));}
Tile *over(int id,double x,double y,int &k){
 const float dx=list[id].dx;
 const int a=floorDiv(x/dx),b=floorDiv(y/dx);
 k=(a&(side-1))+(b&(side-1))*side;
 return find(id,a>>3,b>>3);
}
// Depth and speed at a place, smooth between the middles of the cells.
struct Here {float h,u,v,density;};
Here sample(double x,double y){
 Here o={0,0,0,0};
 for(int id=0;id<limit;id++){
  auto &s=list[id];
  if(!s.on||x<s.west||x>s.east||y<s.south||y>s.north)continue;
  const double p=x/s.dx-.5,q=y/s.dx-.5;
  const int a=floorDiv(p),b=floorDiv(q);const float f=p-a,g=q-b;
  float h=0,u=0,v=0;
  for(int n=0;n<4;n++){
   const int i=a+n%2,j=b+n/2;
   const Tile *t=find(id,i>>3,j>>3);
   if(!t)continue;
   const int k=(i&7)+(j&7)*side;
   const float w=(n%2?f:1-f)*(n/2?g:1-g)*t->h[k];
   h+=w;u+=w*t->u[k];v+=w*t->v[k];
  }
  if(h<=o.h)continue;
  o={h,u/mx(1e-4f,h),v/mx(1e-4f,h),table[s.material].density};
 }
 return o;
}
// People and animals ride on top, sunk in a little. The harder it lies, the
// less they sink.
float lift(double x,double y){
 if(bare||!any())return 0;
 const Here o=sample(x,y);
 if(o.h<.03f)return 0;
 const float quick=sm(.3f,3,root(o.u*o.u+o.v*o.v));
 return mx(0,o.h-mn(.35f*o.h,.12f+.38f*quick));
}
float seen[4];
API(slideAt) float* slideAt(double x,double y){
 const Here o=any()?sample(x,y):Here{};
 seen[0]=o.h;seen[1]=o.u;seen[2]=o.v;seen[3]=o.density;return seen;
}
// The weight of a terrain stroke at this share of its radius, squared.
float share(float d2){return d2<1?1-sm(.24f,1,d2):0;}
// Visit the cells under a round mark, making the tiles that are missing.
template<class F> void under(int id,float x,float y,float r,bool make,F f){
 const float dx=list[id].dx;
 for(int j=floorDiv((y-r)/dx)>>3;j<=floorDiv((y+r)/dx)>>3;j++)for(int i=floorDiv((x-r)/dx)>>3;i<=floorDiv((x+r)/dx)>>3;i++){
  Tile *t=make?claim(id,i,j):find(id,i,j);
  if(!t)continue;
  for(int k=0;k<cells;k++){
   const float d2=(sq((i*side+k%side+.5)*dx-x)+sq((j*side+k/side+.5)*dx-y))/sq(r);
   if(d2<1)f(*t,k,d2);
  }
 }
}
float slopeAt(float x,float y,float e,float &gx,float &gy){
 gx=(terrainZ(x+e,y)-terrainZ(x-e,y))/(2*e);gy=(terrainZ(x,y+e)-terrainZ(x,y-e))/(2*e);
 return root(gx*gx+gy*gy);
}
constexpr int breaks[]={0,1,3,4,5,7};
constexpr float broad[]={0,12,13,17,22,28};
void want(Slide &s,float x,float y,float r,int kind,V way){
 if(s.count<strokeLimit)s.strokes[s.count++]={x,y,float(int(r+.5f)),way.x,way.y,kind,false};
}
// The place a player points at is where the slide should come through, so it
// breaks loose uphill of there. On flat land there is no uphill: it wells up
// on the spot and spreads.
API(slideStart) int slideStart(int material,float x,float y,int power){
 if(material<0||material>=materials||planet::barren())return 0;
 power=int(mx(1,mn(5,power)));
 int id=0;
 while(id<limit&&list[id].on)id++;
 if(id==limit)return 0;
 Slide &s=list[id];s={};
 float top=x,north=y,gx=0,gy=0;
 {
  float u=x,v=y,best=.22f;
  const float stride=8;const int most=int((50+75*power)/stride);
  for(int n=0;n<most;n++){
   const float g=slopeAt(u,v,6,gx,gy);
   if(g<.08f||waterDepth(u,v)>.2f)break;
   // The steepest part of the way up, and rather high than low.
   if(g*(.6f+.4f*n/most)>best){best=g*(.6f+.4f*n/most);top=u;north=v;}
   u+=gx/g*stride;v+=gy/g*stride;
  }
 }
 const float slope=slopeAt(top,north,8,gx,gy);
 s.on=true;s.material=material;s.power=power;s.serial=++serial;s.dx=power>3?4:2;
 s.x=s.cx=top;s.y=s.cy=north;
 s.west=s.south=1e9f;s.east=s.north=-1e9f;
 const float r=broad[power];
 const V fall=slope>.1f?V{-gx/slope,-gy/slope,0}:V{0,0,0},across={-fall.y,fall.x,0};
 for(int n=0;n<breaks[power];n++){
  // A crown across the slope, with its sides trailing downhill.
  const int off=n%2?-(n+1)/2:n/2;
  const float a=TAU*n/breaks[power];
  V o=slope>.1f?across*(off*1.25f*r)+fall*(.22f*r*off*off):n?V{cos1(a),sin1(a),0}*(1.25f*r):V{};
  want(s,top+o.x,north+o.y,r,44,fall);
 }
 s.origin=s.count;
 s.dig=material==Snow?1+power:2+3*power;
 return id+1;
}
// The next change of the land that a slide asks for: its number and stroke,
// then x, y, radius, kind (44 down, 45 up), the way it faces and the serial.
float asked[9];
API(slideWant) float* slideWant(){
 asked[0]=0;
 for(int id=0;id<limit;id++){
  auto &s=list[id];
  if(!s.on)continue;
  for(int n=0;n<s.count;n++)if(!s.strokes[n].done){
   const Stroke &q=s.strokes[n];
   const float row[9]={float(id+1),float(n),q.x,q.y,q.r,float(q.kind),q.east,q.north,float(s.serial)};
   memcpy(asked,row,sizeof row);return asked;
  }
 }
 return asked;
}
// The land has changed there, or could not (a house stands on it, or the
// world is full). Either way the surface stays where it was.
API(slideGive) void slideGive(int number,int n,int changed){
 const int id=number-1;
 if(id<0||id>=limit||!list[id].on||n<0||n>=list[id].count)return;
 Slide &s=list[id];Stroke &q=s.strokes[n];
 if(q.done)return;
 q.done=true;
 const Row &row=table[s.material];
 const bool first=n<s.origin;
 // On flat land the ground wells up instead of sliding off.
 float gx,gy;const bool steep=slopeAt(q.x,q.y,8,gx,gy)>.12f;
 under(id,q.x,q.y,q.r,first,[&](Tile &t,int k,float d2){
  const float was=t.h[k];float add=0;
  if(changed){
   const float z=bedAt((t.i*side+k%side+.5)*s.dx,(t.j*side+k/side+.5)*s.dx);
   add=t.b[k]-z;t.b[k]=z;
  }
  if(first)add+=share(d2)*mx(1.1f,row.slab*q.r)*(steep?1:2.4f);
  // New ground keeps a cover of what it was made from, with no bare patches.
  t.h[k]=mx(add<0?mn(was,.3f):0,was+add);
  // What joins in has to be brought up to speed first.
  if(t.h[k]>was&&t.h[k]>0){const float f=was/t.h[k];t.u[k]*=f;t.v[k]*=f;}
 });
}
void drop(int id){
 list[id].on=false;
 int write=0;
 for(int k=0;k<tiles;k++)if(pool[k].id!=id){if(write!=k)pool[write]=pool[k];write++;}
 tiles=write;relink();
}
API(slideStop) void slideStop(int number){
 if(number>0){if(number<=limit&&list[number-1].on)drop(number-1);}
 else for(int id=0;id<limit;id++)if(list[id].on)drop(id);
}
// One step for every tile of a slide: speeds from the slope of the surface and
// the friction below, then the material moves with them.
void flow(int id,float dt){
 Slide &s=list[id];const Row &row=table[s.material];
 const float dx=s.dx,wall=1.3f*dx+1,g=9.81f;
 // Whatever reaches the rim of its tile needs the next one.
 for(int n=0,end=tiles;n<end;n++){
  if(pool[n].id!=id)continue;
  int need=0;
  for(int k=0;k<side;k++){
   auto &h=pool[n].h;
   if(h[k*side+side-1]>dry)need|=1;
   if(h[k*side]>dry)need|=2;
   if(h[k+side*(side-1)]>dry)need|=4;
   if(h[k]>dry)need|=8;
  }
  const int i=pool[n].i,j=pool[n].j;
  if(need&1)claim(id,i+1,j);
  if(need&2)claim(id,i-1,j);
  if(need&4)claim(id,i,j+1);
  if(need&8)claim(id,i,j-1);
 }
 for(int n=0;n<tiles;n++){
  Tile &t=pool[n];
  if(t.id!=id)continue;
  t.next[0]=find(id,t.i+1,t.j);t.next[1]=find(id,t.i-1,t.j);
  t.next[2]=find(id,t.i,t.j+1);t.next[3]=find(id,t.i,t.j-1);
 }
 auto beside=[](Tile &t,int k,int way,int &at)->Tile*{
  const int x=k%side,y=k/side;
  switch(way){
   case 0:if(x<side-1){at=k+1;return &t;}at=k-side+1;return t.next[0];
   case 1:if(x){at=k-1;return &t;}at=k+side-1;return t.next[1];
   case 2:if(y<side-1){at=k+side;return &t;}at=k-side*(side-1);return t.next[2];
   default:if(y){at=k-side;return &t;}at=k+side*(side-1);return t.next[3];
  }
 };
 for(int n=0;n<tiles;n++){
  Tile &t=pool[n];
  if(t.id!=id)continue;
  if(t.most<=dry){memset(t.gx,0,sizeof t.gx);memset(t.gy,0,sizeof t.gy);continue;}
  for(int k=0;k<cells;k++){
   const float h=t.h[k];
   if(h<=dry){t.u[k]=t.v[k]=t.gx[k]=t.gy[k]=0;continue;}
   const float top=t.b[k]+h;
   float e[4];int walls=0;
   for(int w=0;w<4;w++){
    int a;const Tile *o=beside(t,k,w,a);
    if(!o){e[w]=top;continue;}
    e[w]=o->b[a]+o->h[a];
    if(o->b[a]>top+wall){e[w]=top;walls|=1<<w;} // it carries what leans on it
   }
   // Never fall by more than the ground does: a deep cell beside a cliff
   // has only its own depth to give.
   const float gx=(e[0]-e[1])/(2*dx),gy=(e[2]-e[3])/(2*dx),steep=gx*gx+gy*gy,lean=1/(1+steep);
   t.gx[k]=gx;t.gy[k]=gy;
   float u=t.u[k]-dt*g*lean*gx,v=t.v[k]-dt*g*lean*gy;
   // A wall stops what runs into it, and only that.
   if((walls&1&&u>0)||(walls&2&&u<0))u=0;
   if((walls&4&&v>0)||(walls&8&&v<0))v=0;
   const float fast=root(u*u+v*v),was=root(t.u[k]*t.u[k]+t.v[k]*t.v[k]);
   const float rub=row.rub*(was<.12f?1.25f:1);
   float left=mx(0,fast-dt*(rub*g*lean+row.hold/(row.density*mx(.05f,h))));
   left/=1+dt*g*left/(row.drag*mx(.12f,h));
   left=mn(left,fastest);
   const float f=fast>0?left/fast:0;
   t.u[k]=u*f;t.v[k]=v*f;
  }
 }
 float volume=0,mx_=0,my=0,speed=0,deep=0,moving=0;
 float west=1e9f,east=-1e9f,south=1e9f,north=-1e9f;
 for(int n=0;n<tiles;n++){
  Tile &t=pool[n];
  if(t.id!=id)continue;
  if(t.most<=dry&&!(t.next[0]&&t.next[0]->most>dry)&&!(t.next[1]&&t.next[1]->most>dry)&&!(t.next[2]&&t.next[2]->most>dry)&&!(t.next[3]&&t.next[3]->most>dry)){
   memcpy(t.nh,t.h,sizeof t.h);memset(t.nu,0,sizeof t.nu);memset(t.nv,0,sizeof t.nv);continue;
  }
  for(int k=0;k<cells;k++){
   const float h=t.h[k],u=t.u[k],v=t.v[k],top=t.b[k]+h;
   float mass=h,pu=h*u,pv=h*v;
   for(int w=0;w<4;w++){
    int a;const Tile *o=beside(t,k,w,a);
    if(!o)continue;
    const float oh=o->h[a];
    if(h<=dry&&oh<=dry)continue;
    // Off a cliff, but never up one.
    const bool up=o->b[a]>top+wall,down=t.b[k]>o->b[a]+oh+wall;
    const float mine=w<2?u:v,other=w<2?o->u[a]:o->v[a];
    float face=h<=dry?other:oh<=dry?mine:.5f*(mine+other);
    if(w%2)face=-face; // now positive is out of this cell
    const float c=up?mn(0,face*dt/dx):down?mx(0,face*dt/dx):face*dt/dx;
    if(c>0){const float q=c*h;mass-=q;pu-=q*u;pv-=q*v;}
    else{const float q=-c*oh;mass+=q;pu+=q*o->u[a];pv+=q*o->v[a];}
    // A slope between two cells sees the ones beside them and not a single
    // steep heap. So whatever stands out from that slope, and is steeper than
    // the material can stand, topples over to its neighbour.
    const float drop=top-o->b[a]-oh,even=(w%2?-.5f:.5f)*dx*(w<2?t.gx[k]+o->gx[a]:t.gy[k]+o->gy[a]);
    const float extra=drop+even,loose=ab(extra)-row.rub*dx;
    if(loose>0&&extra*drop>0){
     const float give=extra>0?h:oh,q=mn(.2f*give,.5f*dt/dx*(root(g*give)+1)*loose);
     if(extra>0){mass-=q;pu-=q*u;pv-=q*v;}
     else{mass+=q;pu+=q*o->u[a];pv+=q*o->v[a];}
    }
   }
   mass=mx(0,mass);
   t.nh[k]=mass;t.nu[k]=mass>dry?pu/mass:0;t.nv[k]=mass>dry?pv/mass:0;
  }
 }
 for(int n=0;n<tiles;n++){
  Tile &t=pool[n];
  if(t.id!=id)continue;
  t.most=0;
  for(int k=0;k<cells;k++){
   float h=t.nh[k],u=t.nu[k],v=t.nv[k];
   const float fast=root(u*u+v*v);
   // Rubbing over loose ground picks some of it up.
   if(h>.4f&&fast>4&&t.taken[k]<row.gather){
    const float add=mn(row.gather-t.taken[k],dt*.02f*fast*row.gather);
    t.taken[k]+=add;const float f=h/(h+add);h+=add;u*=f;v*=f;
   }
   t.h[k]=h;t.u[k]=u;t.v[k]=v;
   if(h<=dry)continue;
   t.most=mx(t.most,h);
   const float x=(t.i*side+k%side+.5)*dx,y=(t.j*side+k/side+.5)*dx;
   volume+=h;mx_+=h*float(x-s.x);my+=h*float(y-s.y);deep=mx(deep,h);
   if(h>.15f){speed=mx(speed,fast);moving+=h*fast;}
   west=mn(west,x);east=mx(east,x);south=mn(south,y);north=mx(north,y);
   s.reach=mx(s.reach,root(sq(x-float(s.x))+sq(y-float(s.y))));
  }
 }
 s.volume=volume*dx*dx;s.peak=mx(s.peak,s.volume);s.speed=speed;s.deep=deep;
 if(volume>0){s.cx=s.x+mx_/volume;s.cy=s.y+my/volume;}
 s.west=west-dx;s.east=east+dx;s.south=south-dx;s.north=north+dx;
 s.front=volume>0?moving/volume:0;
}
// Where the slide digs next: the deep, fast part of it on a slope, clear of
// what it has dug already.
void scour(int id){
 Slide &s=list[id];
 const float r=s.material==Snow?9+.6f*s.power:9+2*s.power;
 float best=6,x=0,y=0;V to={};
 for(int n=0;n<tiles;n++){
  Tile &t=pool[n];
  if(t.id!=id||t.most<.5f)continue;
  for(int k=9;k<cells;k+=18){
   const float fast=root(sq(t.u[k])+sq(t.v[k])),score=mn(3,t.h[k])*fast;
   if(score<=best||fast<5||waterDepth((t.i*side+k%side+.5)*s.dx,(t.j*side+k/side+.5)*s.dx)>.02f)continue;
   const float a=(t.i*side+k%side+.5)*s.dx,b=(t.j*side+k/side+.5)*s.dx;
   float gx,gy;
   if(slopeAt(a,b,8,gx,gy)<(s.material==Snow?.35f:.2f))continue;
   bool clear=true;
   for(int q=0;q<s.count&&clear;q++)clear=sq(a-s.strokes[q].x)+sq(b-s.strokes[q].y)>sq(1.05f*mx(r,.8f*s.strokes[q].r));
   if(clear){best=score;x=a;y=b;to={t.u[k],t.v[k],0};}
  }
 }
 if(best>6){want(s,x,y,r,44,to);s.scoured++;}
}
// A heap that has come to rest becomes land, as the strokes that fit under
// its surface, largest first. What no stroke can hold melts or drains away.
bool heap(int id){
 Slide &s=list[id];
 if(s.filled>=(s.material==Snow?s.power:3+4*s.power))return false;
 float best=0,x=0,y=0,r=0;V to={};
 for(int n=0;n<tiles;n++){
  Tile &t=pool[n];
  if(t.id!=id||t.most<1)continue;
  for(int k=9;k<cells;k+=18){
   if(t.h[k]<.95f)continue;
   const float a=(t.i*side+k%side+.5)*s.dx,b=(t.j*side+k/side+.5)*s.dx;
   for(int m=0;m<3;m++){
    const float f=m==0?1:m==1?.75f:.55f;
    const float reach=mn(40,mx(8,f*t.h[k]/.14f)),tall=mx(1.2f,.14f*reach);
    float fits=0,over=0;
    under(id,a,b,reach,false,[&](Tile &q,int c,float d2){const float z=share(d2)*tall;fits+=mn(z,q.h[c]);over+=mx(0,z-q.h[c]);});
    if(over<.22f*fits&&fits>best){
     best=fits;x=a;y=b;r=reach;
     to={float(a-s.x),float(b-s.y),0};
    }
   }
  }
 }
 if(!best||best*sq(s.dx)<40)return false;
 want(s,x,y,int(r),45,to);s.filled++;
 return true;
}
// Prints of trees that the front has reached. See tracks.h.
void fell(int id){
 Slide &s=list[id];const Row &row=table[s.material];
 int left=3;
 const float r=.75f*side*s.dx;
 for(int n=0;n<tiles&&left;n++){
  Tile &t=pool[n];
  if(t.id!=id||t.most<.5f||t.taken[0]<0)continue;
  float u=0,v=0,w=0;
  for(int k=0;k<cells;k+=3){u+=t.h[k]*t.u[k];v+=t.h[k]*t.v[k];w+=t.h[k];}
  if(w<=0)continue;
  u/=w;v/=w;
  // A forest stands up to a slow creep. Half of what 30 kPa would do.
  if(row.density*(u*u+v*v)<9000)continue;
  t.taken[0]=-1;left--;
  tracks::sweep((t.i+.5)*side*s.dx,(t.j+.5)*side*s.dx,r,u,v);
 }
}
API(slideStep) int slideStep(float seconds){
 if(!any())return 0;
 for(int id=0;id<limit;id++){
  Slide &s=list[id];
  if(!s.on)continue;
  s.age+=seconds;
  if(!s.resting){
   float left=mn(seconds,.25f);
   for(int n=0;n<8&&left>1e-4f;n++){
    const float dt=mn(left,mn(.05f,.42f*s.dx/(s.speed+root(9.81f*mx(.5f,s.deep)))));
    flow(id,dt);left-=dt;
   }
   if(s.age>.5f&&s.scoured<s.dig&&s.age-s.combed>.35f){s.combed=s.age;scour(id);}
   fell(id);
   // It lies still once hardly anything of it moves, and in any case at last.
   s.still=s.front<.35f&&s.age>2?s.still+seconds:0;
   if(s.still>2||s.age>150||(s.volume<1&&s.age>2)){
    s.resting=true;s.rest=0;
    for(int n=0;n<tiles;n++)if(pool[n].id==id){memset(pool[n].u,0,sizeof pool[n].u);memset(pool[n].v,0,sizeof pool[n].v);}
    s.speed=s.front=0;
   }
  }else{
   s.rest+=seconds;
   bool waits=false;
   for(int n=0;n<s.count;n++)waits|=!s.strokes[n].done;
   if(!waits&&s.filled>=0&&s.age-s.combed>.1f){s.combed=s.age;if(!heap(id))s.filled=1000;}
   // It sinks everywhere by the same depth, so thin edges draw back first.
   const float sink=seconds*settling(s.material)*sm(6,30,s.rest);
   float volume=0,deep=0;
   for(int n=0;n<tiles;n++){
    Tile &t=pool[n];
    if(t.id!=id)continue;
    t.most=0;
    for(int k=0;k<cells;k++){t.h[k]=mx(0,t.h[k]-sink);t.most=mx(t.most,t.h[k]);volume+=t.h[k];}
    deep=mx(deep,t.most);
   }
   s.volume=volume*sq(s.dx);s.deep=deep;
   if(deep<=dry&&!waits){drop(id);continue;}
  }
  // Somebody may dig in it or build next to it, so look at the land again.
  int look=2;
  for(int n=0;n<tiles&&look;n++){
   Tile &t=pool[(int(s.age*60)+n)%tiles];
   if(t.id==id&&t.most>dry){survey(s,t);look--;}
  }
  // Water takes in what falls into it.
  for(int n=int(s.age*60)%4;n<tiles;n+=4){
   Tile &t=pool[n];
   if(t.id!=id||t.most<=dry)continue;
   for(int k=0;k<cells;k+=2)if(t.h[k]>dry){
    const float deep=waterDepth((t.i*side+k%side+.5)*s.dx,(t.j*side+k/side+.5)*s.dx);
    if(deep<.4f)continue;
    const float keep=1-mn(.9f,seconds*4*sat(deep/3));
    for(int c=k;c<k+2;c++){s.lost+=t.h[c]*(1-keep)*sq(s.dx);t.h[c]*=keep;}
   }
  }
 }
 return slidesOn();
}
// Twenty numbers for each slide: number, serial, material, power, start x, y,
// middle x, y, moving 0 or 1, age, volume, peak volume, mean and top speed,
// depth, reach, seconds at rest, cell size, tiles, seconds until it has settled away.
float news[limit*20];
API(slideNews) float* slideNews(){
 memset(news,0,sizeof news);
 for(int id=0,n=0;id<limit;id++){
  auto &s=list[id];
  if(!s.on)continue;
  int used=0;for(int k=0;k<tiles;k++)used+=pool[k].id==id;
  const float row[20]={float(id+1),float(s.serial),float(s.material),float(s.power),float(s.x),float(s.y),s.cx,s.cy,float(!s.resting),s.age,s.volume,s.peak,s.front,s.speed,s.deep,s.reach,s.rest,s.dx,float(used),s.deep/settling(s.material)};
  memcpy(news+20*n++,row,sizeof row);
 }
 return news;
}
// The fastest parts, for the cloud over them: x, y, height, u, v, strength.
constexpr int plumes=64;
float cloud[1+6*plumes];
API(slideCloud) float* slideCloud(U turn){
 int n=0,total=0;
 for(int k=0;k<tiles;k++)total+=pool[k].most>.2f&&!list[pool[k].id].resting;
 const int every=int(mx(1,fl(total/48.f)));
 int at=0;
 for(int k=0;k<tiles&&n<plumes;k++){
  Tile &t=pool[k];Slide &s=list[t.id];
  if(t.most<=.2f||s.resting||at++%every!=int(turn%every))continue;
  const int c=int(hash(turn*131+k)&63);
  const float fast=root(sq(t.u[c])+sq(t.v[c])),force=table[s.material].powder*sm(5,24,fast)*sm(.1f,.8f,t.h[c]);
  if(force<.03f)continue;
  const float row[6]={float((t.i*side+c%side+.5)*s.dx),float((t.j*side+c/side+.5)*s.dx),t.b[c]+t.h[c],t.u[c],t.v[c],force};
  memcpy(cloud+1+6*n++,row,sizeof row);
 }
 cloud[0]=n;return cloud;
}
// Blocks of snow, boulders and roots that ride on it.
struct Lump {bool on;int id;double x,y;float u,v,size,turn,roll;U seed;};
constexpr int lumps=420;
Lump rider[lumps];
int cursor;
float corner(int id,int a,int b,float &bed,bool &wet){
 // The four cells around a corner of the grid.
 float h=0,z=0;int n=0;
 for(int c=0;c<4;c++){
  const int i=a-c%2,j=b-c/2;
  const Tile *t=find(id,i>>3,j>>3);
  if(!t)continue;
  const int k=(i&7)+(j&7)*side;
  h+=t->h[k];z+=t->b[k];n++;
 }
 wet|=h>.02f;bed=n?z/n:0;return h*.25f;
}
void ride(float dt){
 static float before;
 dt=mn(.1f,mx(0,T-before));before=T;
 int wanted=0;
 for(int id=0;id<limit;id++)if(list[id].on)wanted+=80+60*list[id].power;
 wanted=int(mn(lumps,wanted));
 for(int n=0;n<lumps;n++){
  Lump &q=rider[n];
  if(q.on){
   if(!list[q.id].on){q.on=false;continue;}
   int k;const Tile *t=over(q.id,q.x,q.y,k);
   if(!t||t->h[k]<.08f){q.on=false;continue;}
   q.u=mix(q.u,t->u[k],sat(5*dt));q.v=mix(q.v,t->v[k],sat(5*dt));
   q.x+=dt*q.u;q.y+=dt*q.v;q.turn+=dt*root(q.u*q.u+q.v*q.v)/mx(.3f,q.size);
  }
  if(q.on||n>=wanted||!tiles)continue;
  const U id=hash(U(++cursor)*2654435761u);
  const int k=id%tiles,c=(id>>12)&63;const Tile &t=pool[k];
  if(t.h[c]<.3f||(!list[t.id].resting&&list[t.id].age<.2f))continue;
  const Slide &s=list[t.id];
  q={true,t.id,(t.i*side+c%side+rand1(id+1))*s.dx,(t.j*side+c/side+rand1(id+2))*s.dx,t.u[c],t.v[c],
   (.16f+.62f*rand1(id+3)*rand1(id+4))*(.75f+.16f*s.power),TAU*rand1(id+5),TAU*rand1(id+6),id};
 }
}
void draw(){
 if(!any()||h>2500)return;
 ride(0);
 Placed site;fade=0;
 for(int n=0;n<tiles&&count<vertexLimit-90000;n++){
  const Tile &t=pool[n];const Slide &s=list[t.id];
  if(t.most<=.02f)continue;
  const Row &row=table[s.material];
  const float dx=s.dx,wide=side*dx;
  const float mid=(t.i+.5)*wide-X,up=(t.j+.5)*wide-Y,d=root(mid*mid+up*up);
  if(d>3600||!visible({X+mid,Y+up,t.b[27]+t.h[27]},wide*.75f+t.most))continue;
  const int fine=d<30?3:d<70?2:1;
  float hs[side+1][side+1],zs[side+1][side+1];bool wet[side+1][side+1]={};
  for(int j=0;j<=side;j++)for(int i=0;i<=side;i++)hs[j][i]=corner(t.id,t.i*side+i,t.j*side+j,zs[j][i],wet[j][i]);
  const float veil=fog(d);
  // Lumps are drawn on the moving material, not on the land. Two copies of the
  // pattern take turns, so it never stretches.
  const float beat=T*.7f,p1=beat-fl(beat),p2=p1<.5f?p1+.5f:p1-.5f,swap=ab(2*p1-1);
  auto point=[&](int i,int j,float f,float g){
   const float ha=mix(mix(hs[j][i],hs[j][i+1],f),mix(hs[j+1][i],hs[j+1][i+1],f),g);
   const double x=(t.i*side+i+f)*dx,y=(t.j*side+j+g)*dx;
   const int k=i+j*side;
   const float u=t.u[k],v=t.v[k],quick=sat(root(u*u+v*v)*.12f);
   // Keep the numbers small, and the pattern the same from tile to tile.
   const float a=float(x-floorDiv(x/1024)*1024.),b=float(y-floorDiv(y/1024)*1024.);
   auto lumpy=[&](float px,float py){return .62f*noise(px*.55f,py*.55f)+.38f*noise(px*1.35f+7,py*1.35f);};
   float bump=lumpy(a,b);
   if(quick>.05f)bump=mix(lumpy(a-u*p1*1.43f,b-v*p1*1.43f),lumpy(a-u*p2*1.43f,b-v*p2*1.43f),swap);
   const float rough=mn(.75f,ha*.7f)*(.55f+.6f*quick);
   const float z=drawHeight(x,y)+ha+(bump-.5f)*rough-.22f*sm(.12f,0,ha);
   return V{float(x-modelTile.x),float(y-modelTile.y),z};
  };
  for(int j=0;j<side;j++)for(int i=0;i<side;i++){
   if(!(wet[j][i]||wet[j][i+1]||wet[j+1][i]||wet[j+1][i+1]))continue;
   V q[4][4],soil[4][4];
   for(int b=0;b<=fine;b++)for(int a=0;a<=fine;a++){
    const V &p=q[b][a]=point(i,j,a/float(fine),b/float(fine));
    const float grain=noise((p.x+float(modelTile.x-fl(modelTile.x/1024)*1024))*.9f,(p.y+float(modelTile.y-fl(modelTile.y/1024)*1024))*.9f);
    soil[b][a]=mix(row.dark,row.light,sat(.3f+.6f*grain));
   }
   const V broad=norm(cross(q[0][fine]-q[fine][0],q[fine][fine]-q[0][0]));
   for(int b=0;b<fine;b++)for(int a=0;a<fine;a++){
    V p[4]={q[b][a],q[b][a+1],q[b+1][a+1],q[b+1][a]};
    for(int half=0;half<2;half++){
     const V &A=p[0],&B=p[half+1],&C=p[half+2];
     const V up=norm(cross(B-A,C-A));
     // Earth and snow are soft: the light changes little from face to face,
     // and the color runs from corner to corner.
     const float glow=mix(mx(0,dot(up,sun)),mx(0,dot(broad,sun)),.6f);
     const int ia=0,ib=half+1,ic=half+2;
     constexpr int col[4]={0,1,1,0},line[4]={0,0,1,1};
     auto tone=[&](int m){return pack(mix(light(soil[b+line[m]][a+col[m]],glow),haze,veil));};
     tri(modelCam(A),modelCam(B),modelCam(C),tone(ia),tone(ib),tone(ic));
    }
   }
  }
 }
 // The riders, each a rough stone or a clod.
 for(int n=0;n<lumps&&count<vertexLimit-60000;n++){
  const Lump &q=rider[n];
  if(!q.on)continue;
  const float ex=q.x-X,ey=q.y-Y,d=root(ex*ex+ey*ey);
  if(d>700||fov*q.size<1.2f*d)continue;
  const Slide &s=list[q.id];const Row &row=table[s.material];
  int k;const Tile *t=over(q.id,q.x,q.y,k);
  if(!t)continue;
  const Here here=sample(q.x,q.y);
  const float bob=.25f*sin1(q.turn*1.3f)*sat(.1f*root(q.u*q.u+q.v*q.v));
  const float size=q.size*sm(.05f,.35f,here.h);
  if(size<.05f||!visible({float(q.x),float(q.y),t->b[k]+here.h},size*2))continue;
  const V c=site.at(q.x,q.y,drawHeight(q.x,q.y)+here.h+size*(.25f+bob));
  const float l=root(q.u*q.u+q.v*q.v);
  const V way=l>.2f?V{q.u/l,q.v/l,0}:V{cos1(q.roll),sin1(q.roll),0},off={-way.y,way.x,0};
  const float cs=cos1(q.turn),sn=sin1(q.turn),veil=fog(d);
  V v[8];
  for(int i=0;i<8;i++){
   const float w=.72f+.5f*rand1(q.seed+i+9);
   const float a=(i&1?1:-1)*w,b=(i&2?1:-1)*(.65f+.35f*rand1(q.seed+i+31)),e=(i&4?1:-1)*(.6f+.3f*rand1(q.seed+i+57));
   v[i]=c+(way*(a*cs+e*sn)+off*b+V{0,0,e*cs-a*sn})*(size*.62f);
  }
  const V tone=mix(row.dark,row.light,.25f+.75f*rand1(q.seed+77));
  constexpr int sides[6][4]={{0,1,3,2},{4,6,7,5},{0,4,5,1},{2,3,7,6},{0,2,6,4},{1,5,7,3}};
  for(auto &f:sides){
   V up=norm(cross(v[f[1]]-v[f[0]],v[f[3]]-v[f[0]]));
   if(dot(up,v[f[0]]-c)<0)up=up*-1;
   const U ink=pack(mix(light(tone,mx(0,dot(up,sun))),haze,veil));
   face(v[f[0]],v[f[1]],v[f[2]],ink);face(v[f[0]],v[f[2]],v[f[3]],ink);
  }
 }
}
}
