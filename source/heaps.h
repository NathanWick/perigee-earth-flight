// Buildings made of single members come down whole, wherever they stand: a
// village cabin, a shop in a cartoon town, a barn. Edit 236 keeps only a place
// (metro.h uses the same edit for the city), so an old journal never holds
// the number of a building. What it was built of lies about as real members
// that can be stood on.
float terrainZ(float,float);
namespace grove {V heartwood(U);}
namespace heaps {
using framewood::Assembly;using framewood::Timber;using framewood::lots;
constexpr int limit=256,most=16;
struct Place {float x,y;} fallen[limit];
int size,count;
Timber scraps[limit*most];
// One pile of scraps for each building that is down.
struct Heap {int id,first,last;} heap[limit];
int piles;
int under(float x,float y,bool standing){
 int best=0;float least=1e9f;
 for(int i=1;i<framewood::assemblyLimit;i++){
  auto &q=lots[i];
  // Something slim, a lamp or a bench, takes up the square metre its middle is in.
  const float x0=(q.west+q.east)*.5f,y0=(q.south+q.north)*.5f;
  if(!q.kind||q.razed||ab(x-x0)>mx(.501f,(q.east-q.west)*.5f)||ab(y-y0)>mx(.501f,(q.north-q.south)*.5f)||(standing&&q.fallen()))continue;
  const float area=mx(1,q.east-q.west)*mx(1,q.north-q.south);
  // The middle of a house is the house's, as journals from before there were
  // single things have it, even with a rock under its eaves.
  const float score=q.kind<=kinds::House&&ab(x-x0)<=.501f&&ab(y-y0)<=.501f?area*1e-4f:area;
  if(score<least){least=score;best=i;}
 }
 return best;
}
void scatter(int id){
 auto &q=lots[id];const int from=int(q.last-q.first);if(from<1)return;
 const float w=q.east-q.west,d=q.north-q.south;
 auto &pile=heap[piles++];pile={id,count,count};
 const int n=mn(most,mx(6,int(w*d*.13f)));
 for(int k=0,tries=0;k<n&&tries<from+90;tries++){
  const U s=hash(U(id)*977+tries*31+5);
  const Timber &old=q.first[s%from];
  // Glass, leaves, lamps and what only casts a shadow leave nothing to lie about.
  if(old.lot!=id||old.style==7||old.style==11||old.style>=12||old.length*(old.t?old.w:1)<.25f)continue;
  Timber p=old;
  const float a=TAU*rand1(s+1),r=root(rand1(s+2))*.42f,lean=(rand1(s+3)-.5f)*.34f;
  const bool stands=p.t&&mx(p.w*2,p.length)>6; // a whole wall breaks up
  const float length=mn(stands?2.6f:3.6f,mx(.7f,p.t&&p.length<p.w?p.w*2:p.length));
  p.w=p.t?mn(p.w,.62f):mn(p.w,.2f);p.t=p.t?mx(.05f,mn(p.t,.11f)):0;
  p.axis={cos1(a)*cos1(lean),sin1(a)*cos1(lean),sin1(lean)};
  p.side={-sin1(a),cos1(a),0};p.normal=cross(p.axis,p.side);
  p.center={(q.west+q.east)*.5f+q.shift.x+w*r*cos1(TAU*rand1(s+4)),(q.south+q.north)*.5f+q.shift.y+d*r*sin1(TAU*rand1(s+4)),0};
  // The pile is highest in the middle, where the roof came down on the rest.
  p.center.z=terrainZ(p.center.x,p.center.y)+(p.t?p.t:p.w)+length*.5f*ab(sin1(lean))+(1-r/.42f)*.75f*rand1(s+6);
  p.length=length;p.a=p.center-p.axis*(length*.5f);p.b=p.center+p.axis*(length*.5f);
  p.removed=p.away=p.hit=false;p.lot=0;p.checked=0;p.style=p.t?2:0;
  scraps[count++]=p;++k;
 }
 pile.last=count;
}
// The towns are about to be laid out again. No number is good until settle().
void unsettle(){
 for(int k=0;k<adrift::size;k++){
  auto &o=adrift::houses[k];auto &q=lots[o.id];
  if(o.id)q.moved=q.out=false,q.shift={};
  o.id=0;
 }
}
// The places are claimed in order each time the buildings are laid out, so
// a world, its undo and a rebuilt town agree.
void settle(){
 unsettle();
 for(auto &q:lots)q.razed=false;
 count=piles=0;
 for(int k=0;k<adrift::size;k++){
  auto &o=adrift::houses[k];o.id=under(o.x,o.y,false);
  auto &q=lots[o.id];
  if(!o.id||q.moved)o.id=0;
  else q.moved=q.out=true,q.shift=o.shift;
 }
 adrift::index();
 for(int i=0;i<size;i++)if(int k=under(fallen[i].x,fallen[i].y,false)){lots[k].razed=true;scatter(k);}
 ++impactRevision;
}
void clear(){if(size){size=0;settle();}}
bool raze(float x,float y){
 const int k=under(x,y,true);
 if(!k||size>=limit)return false;
 fallen[size++]={x,y};lots[k].razed=true;scatter(k);++impactRevision;
 return true;
}
bool over(const Heap &p,float x,float y){
 const auto &q=lots[p.id];x-=q.shift.x;y-=q.shift.y;return x>q.west-2&&x<q.east+2&&y>q.south-2&&y<q.north+2;
}
template<class F> void each(float x,float y,F f){
 for(int i=0;i<piles;i++)if(over(heap[i],x,y))for(int k=heap[i].first;k<heap[i].last;k++)
  if(!impactArea(scraps[k].center.x,scraps[k].center.y))f(scraps[k]);
}
bool near(float x,float y){for(int i=0;i<piles;i++)if(over(heap[i],x,y))return true;return false;}
float floor(float x,float y,float below,float ground){
 each(x,y,[&](const Timber &q){float a,b;if(q.interval(x,y,a,b)&&b<=below+.0001f)ground=mx(ground,b);});
 return ground;
}
float ceiling(float x,float y,float feet,float sky){
 each(x,y,[&](const Timber &q){float a,b;if(q.interval(x,y,a,b)&&b>feet+.001f)sky=mn(sky,a);});
 return sky;
}
}
// What the page asks about a building: the bounds, height and kind of one, how
// many are kept, and which one has a wall, floor or roof at a point. The last
// three numbers say how far it was moved. houseUnder and edit 236 go by where a
// building was built.
API(houseRoom) int houseRoom(){return heaps::limit-heaps::size;}
float houseCard[11];
API(houseInfo) float *houseInfo(int i){
 if(i>=metro::cityIds)return metro::loadInfo(i,houseCard)?houseCard:nullptr;
 if(U(i)>=U(framewood::assemblyLimit)||!framewood::lots[i].kind)return nullptr;
 auto &q=framewood::lots[i];
 const V d=q.shift;
 const float v[]={q.west+d.x,q.south+d.y,q.east+d.x,q.north+d.y,q.low+d.z,q.high+d.z,float(q.kind),float(q.fallen()),d.x,d.y,d.z};
 for(int k=0;k<11;k++)houseCard[k]=v[k];
 return houseCard;
}
API(houseUnder) int houseUnder(float x,float y){const int id=heaps::under(x,y,true);return id?id:metro::loadUnder(x,y);}
// The first standing one with a number above `after`, so a caller can go on.
API(houseNear) int houseNear(float x,float y,float r,int after){
 for(int i=mx(0,after)+1;i<framewood::assemblyLimit;i++){
  auto &q=framewood::lots[i];
  const float u=x-q.shift.x,v=y-q.shift.y;
  if(q.kind&&u>q.west-r&&u<q.east+r&&v>q.south-r&&v<q.north+r&&!q.fallen())return i;
 }
 return metro::loadNear(x,y,r,after);
}
