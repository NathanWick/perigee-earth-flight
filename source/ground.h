// How much water the ground holds at a place, above what is usual there, from
// 0 to 1. Rain, floods and nearby water fill it (orchard::moisture joins them),
// its kind and the heat empty it, and plants, fires, animals and floods all
// read it. The page keeps the showers; nothing is stored per square metre, and
// a place with no showers costs nothing.
namespace ground {
struct Shower {float x,y,r,wet,age;}; // Age in seconds on the world clock.
constexpr int most=256;
Shower port[most];int showers;
API(showerPort) Shower* showerPort(){return port;}
// The showers over the square kilometre asked about last. Questions come in
// clusters, and a wet season has hundreds of rows.
int around[most],close,cellX=1<<30,cellY;
API(publishShowers) void publishShowers(int n){showers=n<0||n>most?0:n;cellX=1<<30;}
void gather(int i,int j){
 cellX=i;cellY=j;close=0;
 for(int k=0;k<showers;k++){
  auto &s=port[k];
  if(ab(s.x-(i+.5f)*1024)<s.r+513&&ab(s.y-(j+.5f)*1024)<s.r+513)around[close++]=k;
 }
}
// Sand swallows water and dries at once. Clay takes long over both.
struct Kind {float drink,hold;};
Kind kinds(int material){
 switch(material){
  case geology::Sand:return {3,.4f};
  case geology::Grass:return {1,1};
  case geology::Soil:return {1.3f,.9f};
  case geology::Clay:return {.5f,1.7f};
  case geology::Snow:return {.4f,1.4f};
  default:return {.4f,.5f}; // Rock has cracks, not pores.
 }
}
struct Plot {int x,y;U rev;bool set;Kind kind;float warmth,day;};
Plot plots[1024];
// One reading for each eight metres. The ground there rarely changes.
const Plot &plot(double x,double y){
 const int i=int(fl(x/8)),j=int(fl(y/8));
 Plot &p=plots[seed(i,j)&1023];
 if(!p.set||p.x!=i||p.y!=j||p.rev!=revision||p.day!=climate::declination){
  const float u=8*i+4,v=8*j+4,z=terrainZ(u,v);
  p={i,j,revision,true,kinds(materialAt(u,v,z-.05f)),climate::site(u,v,z).temperature,climate::declination};
 }
 return p;
}
// Seconds until about a third of the water is left: hours in hot sand, a week
// in cold clay.
float lasting(const Plot &p){
 const float t=p.warmth,slow=t<12?mix(1,3,sm(12,0,t)):mix(1,.35f,sm(12,32,t));
 return 129600*p.kind.hold*slow;
}
API(soilLasts) float soilLasts(double x,double y){return lasting(plot(x,y));}
// Close enough to an exponential.
float remain(float t){t=1+t/16;t*=t;t*=t;t*=t;t*=t;return 1/t;}
API(rainSoil) float rained(double x,double y){
 if(!showers||planet::id||params[127])return 0;
 const int cx=int(fl(x/1024)),cy=int(fl(y/1024));
 if(cx!=cellX||cy!=cellY)gather(cx,cy);
 float dry=1;const Plot *p=nullptr;
 for(int i=0;i<close;i++){
  const auto &s=port[around[i]];
  const float d=root(sq(float(x-s.x))+sq(float(y-s.y)));
  if(!(d<s.r))continue;
  if(!p)p=&plot(x,y);
  dry*=1-sat(s.wet*sm(s.r,.5f*s.r,d)*remain(s.age/lasting(*p)));
 }
 return 1-dry;
}
// How fast it takes in standing water, against a common meadow. Ground that is
// frozen or already full is slow.
float drink(double x,double y){
 const Plot &p=plot(x,y);
 return mx(.08f,p.kind.drink*mix(.3f,1,sm(-3,3,p.warmth))*(1-.45f*rained(x,y)));
}
// How long a flood's damp stays, against a mild meadow.
float damp(double x,double y){return mn(1.9f,lasting(plot(x,y))/129600);}
}
