// Small natural ponds in gentle country. Each square of the globe offers one
// place, worked out from its own numbers and the land that is there, so a pond
// needs no list and no save. A world says whether it has them (pondsOn), and
// may name squares that stay as they were (pondSkip), where somebody had
// already built. A pond is an ordinary closed lake to everything else: height
// comes from grade, water from bank, and digging spends its water once.
namespace ponds {
constexpr int step=224,none=1<<30;
constexpr float margin=62; // No pond reaches farther from its middle.
struct Pond{float x,y,z,r,c,s,span;bool wet;int i,j;U stamp;};
Pond cache[128][128]; // By address, so a view of 28 km fits without a clash.
bool on,surveying,coarse;
// Corners sixteen metres apart and more would catch a pond by chance and
// spread it over a whole face. The bank mesh draws it there (riverbank.h).
struct Coarse{bool was=coarse;Coarse(bool far){coarse=was||far;}~Coarse(){coarse=was;}};
U salt=1;
int skips[8192][3],nSkips; // A square and how many more on every side of it.
struct Keep{float x,y,r;};
Keep keeps[64];int nKeeps;
void forget(){salt+=64;}
// What the answers were taken from. Rivers move, towns and roads arrive.
U state(){
 return salt+U(watershed::mark())*0x9e3779b1u+U(landform::on)*2+U(commons::ready)*4+U(commons::nSites)*0x10001u+U(metro::ready)*8+U(highways::size)*0x6b43u+U(raceway::enabled)*16;
}
bool skipped(int i,int j){
 for(int k=0;k<nSkips;k++)if(ab(float(skips[k][0]-i))<=skips[k][2]&&ab(float(skips[k][1]-j))<=skips[k][2])return true;
 return false;
}
// Only wild, dry, unshaped land takes a pond. The place is chosen on the land
// of the world's first day, without its small streams, so it never moves when
// the rivers do.
struct FirstDay{
 float today=district::drift;
 FirstDay(){district::drift=0;}
 ~FirstDay(){district::drift=today;}
};
bool open(float x,float y,float &z){
 if(land(x,y)<.97f)return false;
 z=bareRock(x,y,false,district::survey(x,y));
 float ground=highways::size?highways::grade(x,y,z):z;
 ground=commons::grade(x,y,hollows::surface(x,y,raceway::height(x,y,ground),hollows::site(x,y)));
 return ab(ground-z)<.01f;
}
// Clear of every river, wherever its bends may lie in later years.
bool clear(float x,float y,float gap){
 float water=district::survey(x,y).water;
 if(water<gap||watershed::firstDay(x,y)<gap+15)return false;
 if(water<gap+230)for(int k=1;k<7;k++){
  district::drift=float(k);
  water=mn(water,district::survey(x,y).water);
 }
 district::drift=0;
 return water>=gap;
}
bool survey(Pond &p){
 const float X0=p.i*float(step),Y0=p.j*float(step);
 const U id=seed(p.i*7+3,p.j*5-11);
 // Even dry country has its water holes, only farther apart.
 const float wet=district::ready?district::weatherAt(X0+112,Y0+112).wet:.5f;
 if(rand1(id)>mix(.5f,.94f,sm(.06f,.34f,wet)))return false;
 const float size=8+11*sq(rand1(id+5));
 float best=1e8f;
 {
 FirstDay land;
 for(int k=0;k<30;k++){
  const float x=X0+margin+(step-2*margin)*rand1(id+20*k+9),y=Y0+margin+(step-2*margin)*rand1(id+20*k+10);
  if(sq(x)+sq(y)<sq(185)||atoll::near(x,y))continue;
  // The trailheads of the reserves keep their view.
  auto home=habitat(x,y);
  if(home.kind&&(sq(home.x)+sq(home.y)<sq(120)||stream(home)<size+48))continue;
  float z;if(!open(x,y,z))continue;
  // Water gathers in a dip or on a level, not on top of a rise.
  float around=0,h;bool ok=true;
  for(int a=0;a<4&&ok;a++){ok=open(x+50*cos1(a*TAU*.25f+.4f),y+50*sin1(a*TAU*.25f+.4f),h);around+=.25f*h;}
  if(!ok||around<z-2.5f)continue;
  // A steep place has room for a smaller pool, or for none.
  for(float r=size;r>=6.4f;r*=.7f){
   float lo=z,hi=z;
   for(int a=0;a<8&&ok;a++){
    const float q=a*TAU*.125f,s=r*1.2f+4;
    ok=open(x+s*cos1(q),y+s*sin1(q),h);lo=mn(lo,h);hi=mx(hi,h);
   }
   if(!ok)break;
   const float fall=hi-lo,score=fall/(1+.2f*r)+.12f*mx(0,z-around);
   if(fall>.8f+.32f*r||score>=best)continue;
   if(!clear(x,y,size+55)||district::survey(x,y).road<margin+12||(highways::size&&highways::nearest(x,y).distance<margin+40))break;
   bool kept=hollows::near(x,y)||commons::which(x,y)>=0||raceway::nearby(x,y);
   for(int n=0;n<nKeeps;n++)if(sq(x-keeps[n].x)+sq(y-keeps[n].y)<sq(keeps[n].r+margin))kept=true;
   if(kept)break;
   best=score;
   p.x=x;p.y=y;p.r=r;
   break;
  }
 }
 }
 if(best>=1e8f)return false;
 p.c=cos1(TAU*rand1(id+7));p.s=sin1(TAU*rand1(id+7));p.span=mn(margin-1.25f*p.r,24+p.r);
 // It fills to just under the lowest ground about it, as that lies today.
 p.z=countryRock(p.x,p.y);
 for(int a=0;a<8;a++)p.z=mn(p.z,countryRock(p.x+(p.r*1.2f+4)*cos1(a*TAU*.125f),p.y+(p.r*1.2f+4)*sin1(a*TAU*.125f)));
 p.z-=.28f;
 return true;
}
const Pond *square(int i,int j){
 auto &p=cache[j&127][i&127];
 const U now=state();
 if(p.stamp!=now||p.i!=i||p.j!=j){
  // Shaping the land asks for the nearest water. While a square is being
  // chosen it has none, and the answer must not be kept by anybody.
  surveying=true;
  p.i=i;p.j=j;p.wet=!skipped(i,j)&&survey(p);p.stamp=now;
  surveying=false;
 }
 return p.wet?&p:nullptr;
}
const Pond *at(float x,float y){
 if(!on||surveying||coarse||planet::id||watershed::regional||!(ab(x)<2.9e7f&&ab(y)<1.2e7f))return nullptr;
 const Pond *p=square(int(fl(x/step)),int(fl(y/step)));
 return p&&sq(x-p->x)+sq(y-p->y)<sq(margin)?p:nullptr;
}
float edge(const Pond &p,float x,float y){
 x-=p.x;y-=p.y;
 const float d=root(x*x+y*y);
 if(d<.01f)return -p.r;
 // Two, three and five lobes, from powers of the direction.
 const float c=x/d,s=y/d,c2=c*c-s*s,s2=2*c*s,c3=c2*c-s2*s,s3=s2*c+c2*s,c5=c3*c2-s3*s2,s5=s3*c2+c3*s2;
 return d-p.r*(1+.13f*(s2*p.c+c2*p.s)+.075f*(s3*p.s+c3*p.c)+.035f*(s5*p.c-c5*p.s));
}
float bank(float x,float y){auto p=at(x,y);return p?edge(*p,x,y):9999;}
float grade(float x,float y,float z){
 auto p=at(x,y);
 if(!p)return z;
 const float d=edge(*p,x,y);
 if(d<=0)return p->z;
 if(d>=p->span)return z;
 // A low shore all round, so that anything can walk down to drink.
 return mix(p->z+.34f*sm(0,5,d)+.045f*d,z,sm(0,p->span,d));
}
bool within(float x,float y,float r){
 if(!on||planet::id)return false;
 for(int j=int(fl((y-r)/step));j<=int(fl((y+r)/step));j++)for(int i=int(fl((x-r)/step));i<=int(fl((x+r)/step));i++)
  if(auto p=square(i,j))if(sq(p->x-x)+sq(p->y-y)<sq(r+1.25f*p->r))return true;
 return false;
}
// How far from its water the ground mesh follows a pond's shore exactly.
constexpr float shore=22;
// Whether a shore comes into the square of this half width about a point.
bool touches(float x,float y,float half,float reach){
 if(!on||planet::id)return false;
 for(int j=int(fl((y-half-margin)/step));j<=int(fl((y+half+margin)/step));j++)for(int i=int(fl((x-half-margin)/step));i<=int(fl((x+half+margin)/step));i++)
  if(auto p=square(i,j)){
   const float u=mx(0,ab(p->x-x)-half),v=mx(0,ab(p->y-y)-half);
   if(sq(u)+sq(v)<sq(reach+1.25f*p->r))return true;
  }
 return false;
}
// The nearest pond within `range` metres.
const Pond *nearest(double x,double y,float range){
 if(!on||planet::id)return nullptr;
 const Pond *best=nullptr;float d=range;
 for(int j=int(fl((y-range)/step));j<=int(fl((y+range)/step));j++)for(int i=int(fl((x-range)/step));i<=int(fl((x+range)/step));i++)
  if(auto p=square(i,j)){const float e=root(sq(p->x-x)+sq(p->y-y));if(e<d){d=e;best=p;}}
 return best;
}
void clearWoods(); // woodland.h: who may stand where is asked again.
bool pending;
void changed(){forget();clearWoods();++revision;pending=false;}
API(pondsOn) int pondsOn(int v){
 if(v>=0&&(on!=bool(v)||pending)){on=v!=0;changed();}
 return on;
}
API(pondsReset) void pondsReset(){nSkips=nKeeps=0;pending=true;}
// A named place that no pond may crowd.
API(pondKeep) int pondKeep(float x,float y,float r){
 if(nKeeps>=64||r<0)return 0;
 keeps[nKeeps++]={x,y,r};pending=true;return nKeeps;
}
// Something stood here before the ponds came. Its square, and those within `n`
// of it, stay as they were. A pond never reaches out of its own square.
// These, like keeps and a reset, count from the next pondsOn.
API(pondSkip) int pondSkip(int i,int j,int n){
 if(n<=0&&skipped(i,j))return nSkips;
 if(nSkips>=8192)return -1;
 skips[nSkips][0]=i;skips[nSkips][1]=j;skips[nSkips++][2]=n>0?n:0;pending=true;
 return nSkips;
}
API(pondStep) int pondStep(){return step;}
float answer[5];
API(pondNear) float *pondNear(double x,double y,float range){
 auto p=nearest(x,y,mn(4000,range));
 if(!p)return nullptr;
 answer[0]=p->x;answer[1]=p->y;answer[2]=p->z;answer[3]=p->r;answer[4]=root(sq(p->x-x)+sq(p->y-y));
 return answer;
}
}
