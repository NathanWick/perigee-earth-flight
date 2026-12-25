// Grass that has been eaten is gone until it has grown back. One record for
// each patch of 2 m where somebody grazed: how much of its grass is missing
// and since when. What is left on any date follows from that, so nothing runs
// while it grows. The animals look for fuller ground (forageAt), and the field
// stands lower there (sward.h, visualPass). Lasts for the session, never saved.
namespace grazing {
constexpr int size=2,ways=4,room=4096;
constexpr float stubble=.12f, // roots and stems that nobody gets at
 enough=.3f,                  // a patch with less than this is not worth a stop
 days=6;                      // from stubble to full height while it grows well
struct Patch{int i,j;double at;int day;float gone;};
Patch patches[room];
int used;
void clear(){memset(patches,0,sizeof patches);used=0;}
int cell(double v){return int(__builtin_floor(v/size));}
double clock(){return bonds::clockStart+double(T);}
// The calendar can jump ahead, and it can also stand still while time passes.
float since(const Patch &p){return mx(float(mx(0,regions::day-p.day-1)),float(mx(0,float(clock()-p.at)))/86400);}
float missing(const Patch &p){
 if(p.gone<=0)return 0;
 const float x=(p.i+.5f)*size,y=(p.j+.5f)*size;
 const float grows=climate::enabled?mx(.12f,climate::site(x,y,terrainZ(x,y)).growth):1;
 return mx(0,p.gone-since(p)*grows/days);
}
Patch *row(int i,int j){return patches+(seed(i,j)&(room/ways-1))*ways;}
Patch *find(int i,int j){
 if(used)for(auto p=row(i,j),end=p+ways;p<end;p++)if(p->gone>0&&p->i==i&&p->j==j)return p;
 return nullptr;
}
// Share of the grass that stands in a patch, 1 where nobody has eaten.
float standing(int i,int j){const auto p=find(i,j);return p?1-missing(*p):1;}
float left(double x,double y){return used?standing(cell(x),cell(y)):1;}
// The same without edges between the patches, for the eye.
float height(double x,double y){
 if(!used)return 1;
 const int i=cell(x-size/2.),j=cell(y-size/2.);const float a=sm(0,1,float(x/size-.5-i)),b=sm(0,1,float(y/size-.5-j));
 return mix(mix(standing(i,j),standing(i+1,j),a),mix(standing(i,j+1),standing(i+1,j+1),a),b);
}
// Somebody takes a share of a patch. Returns what it got.
float bite(double x,double y,float share){
 const int i=cell(x),j=cell(y);
 auto p=find(i,j);const float gone=p?missing(*p):0;
 const float got=matter::pass(share,1-stubble-gone).got;
 if(got<=0)return 0;
 if(!p){
  // The patch that has recovered most makes room.
  p=row(i,j);
  for(auto q=p+1,end=row(i,j)+ways;q<end&&p->gone>0;q++)if(q->gone<=0||missing(*q)<missing(*p))p=q;
  if(p->gone<=0)used++;
 }
 *p={i,j,clock(),regions::day,gone+got};
 return got;
}
// What falls on the ground feeds it, and the grass there is back sooner.
void feed(double x,double y,float amount){
 if(auto p=find(cell(x),cell(y)))p->gone=mx(0,p->gone-mn(.3f,amount));
}
// How fast it eats, as a share of a patch each second. A full meal leaves one
// or two patches short, and nibbling at leisure takes far less.
float rate(float k,bool meal){return mn(.05f,mx(.004f,.028f*k))*(meal?1:.1f);}
API(grassLeft) float grassLeft(double x,double y){return left(x,y);}
API(grassEaten) float grassEaten(double x,double y,float share){return bite(x,y,share);}
API(grassFed) void grassFed(double x,double y,float amount){feed(x,y,amount);}
API(grassClear) void grassClear(){clear();}
}
