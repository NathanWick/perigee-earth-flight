// Buildings of single members that somebody carried off, see houses in
// public/collapse.js. The members stay where their builder put them: the
// building keeps one shift, see frames.h. So walls, doors, furniture and cuts go along, and the
// indexes of the village and the grounds never change. What moved is known by a
// place it stood on, because its number is only good until the towns are laid
// out again (heaps.h does the same).
namespace commons {extern framewood::Timber parts[];}
namespace adrift {
using framewood::Timber;using framewood::lots;using framewood::parts;
constexpr int limit=64,most=49152,span=24;
constexpr float cell=4;
struct House {
 float x,y;V shift;  // a square metre only this one stands on, and how far it went
 int id;             // its number now, 0 while the towns are laid out
 bool flying;        // in the air: drawn every frame, and nobody can touch it
 int first,last;     // its members in `list`
 int head[span*span];
 frames::Area area()const{const auto &b=lots[id];return {b.west-1,b.south-1,b.east+1,b.north+1};}
 bool stands()const{return id&&!flying&&!lots[id].fallen();}
};
House houses[limit];
struct Entry {const Timber *q;int next;} entry[most];
const Timber *list[most];
int size,entries,listed;
frames::Carried<limit> places;
House *find(int id){
 if(!id||!lots[id].moved)return nullptr;
 for(int k=0;k<size;k++)if(houses[k].id==id)return houses+k;
 return nullptr;
}
bool own(const Timber &q){return &q>=parts&&&q<parts+framewood::capacity;}
bool gone(const Timber &q){return q.removed||q.away;}
int slot(float v){return mx(0,mn(span-1,fl(v/cell)));}
void put(House &o,const Timber *q){
 if(listed>=most)return;
 list[listed++]=q;
 const auto &b=lots[o.id];
 // A door leaf may turn, its length at most.
 const float r=q->style==(own(*q)?6:16)?q->length:.002f;
 const float dx=q->extent({1,0,0})+r,dy=q->extent({0,1,0})+r;
 for(int i=slot(q->center.x-dx-b.west);i<=slot(q->center.x+dx-b.west);i++)
  for(int j=slot(q->center.y-dy-b.south);j<=slot(q->center.y+dy-b.south);j++){
   if(entries+1>=most)return;
   auto &h=o.head[i+span*j];entry[++entries]={q,h};h=entries;
  }
}
void index(){
 places.change();
 entries=listed=0;
 for(int k=0;k<size;k++){
  auto &o=houses[k];o.first=listed;memset(o.head,0,sizeof o.head);
  if(o.id){
   const auto &b=lots[o.id];
   for(const Timber *q=b.first;q&&q<b.last;q++)if(q->lot==o.id)put(o,q);
   // Doors, windows and furniture of the village came later.
   if(b.first&&own(*b.first))for(const Timber *q=b.last;q<parts+framewood::total;q++)if(q->lot==o.id)put(o,q);
  }
  o.last=listed;
 }
}
// Its members over a place, both in its own frame.
template<class F> void members(const House &o,float u,float v,F f){
 const auto &b=lots[o.id];
 for(int i=o.head[slot(u-b.west)+span*slot(v-b.south)];i;i=entry[i].next){
  const Timber &q=*entry[i].q;float lo,hi;
  if(!gone(q)&&q.section(u,v,lo,hi))f(q,lo,hi);
 }
}
template<class F> void each(float x,float y,F f){
 places.at(houses,size,x,y,[&](const House &o,float u,float v){members(o,u,v,[&](const Timber &q,float lo,float hi){f(o,q,lo+o.shift.z,hi+o.shift.z);});});
}
bool near(float x,float y){return size&&places.near(houses,size,x,y);}
float floor(float x,float y,float below,float ground){
 return !size?ground:places.floor(houses,size,x,y,below,ground,[](const House &o,float u,float v,float under){
  float best=-1e9f;members(o,u,v,[&](const Timber&,float,float b){if(b<=under+.0001f)best=mx(best,b);});return best;
 });
}
float ceiling(float x,float y,float feet,float sky){
 return !size?sky:places.ceiling(houses,size,x,y,feet,sky,[](const House &o,float u,float v,float from){
  float best=1e9f;members(o,u,v,[&](const Timber&,float a,float b){if(b>from+.001f)best=mn(best,a);});return best;
 });
}
// Nothing grows through a floor that was put down on it.
bool floored(float x,float y,float z){
 bool yes=false;
 if(size)each(x,y,[&](const House&,const Timber &q,float a,float b){if(q.t&&a<z+.12f&&b>z+.04f)yes=true;});
 return yes;
}
int at(float x,float y,float z){
 int id=0;
 if(size)each(x,y,[&](const House &o,const Timber&,float a,float b){if(a<=z&&b>=z)id=o.id;});
 return id;
}
}
