// The picture of a moved building (adrift.h) and the hand that moves it. One in
// the air is drawn with the doors, every frame. One that stands is part of the
// retained village again.
namespace adrift {
// On a slope the high side of the floor touches first. Posts carry the rest.
void stilts(const House &o){
 const auto &b=lots[o.id];
 const float x=(b.west+b.east)*.5f,y=(b.south+b.north)*.5f,base=terrainZ(x,y)+o.shift.z+.06f;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
  // Inside the eaves, so they stand under the walls.
  const V top={x+o.shift.x+i*(b.east-b.west)*.36f,y+o.shift.y+j*(b.north-b.south)*.36f,base},foot={top.x,top.y,terrainZ(top.x,top.y)-.2f};
  if(base-foot.z<.4f)continue;
  float under,over;bool floor=false;
  each(top.x,top.y,[&](const House &h,const Timber&,float a,float c){under=a;over=c;floor|=&h==&o&&under<base+.5f&&over>base-.3f;});
  const float d=root(dot(eye-top,eye-top));
  if(!floor||d>(shadowPass?90:700))continue;
  space(top,0,1,d);
  grove::timber(foot,top,.16f,framewood::birch,0,d<30?10:6,d<30);
 }
}
void draw(bool flying){
 if(!size||planet::id)return;
 const float saved=fade,damp=ages::shown()?1-dryland(X,Y):0;
 for(int k=0;k<size;k++){
  auto &o=houses[k];if(!o.id||o.flying!=flying)continue;
  auto &b=lots[o.id];if(b.fallen())continue;
  const V half=V{b.east-b.west,b.north-b.south,b.high-b.low}*.5f,mid=V{b.west,b.south,b.low}+half+o.shift;
  const float r=root(dot(half,half)),d=root(dot(eye-mid,eye-mid));
  if(d>r+(shadowPass?140:3600)||(!shadowPass&&!visible(mid,r)))continue;
  if(!flying)stilts(o);
  // Roofs and walls first, so a full buffer costs trim and not the house.
  for(int pass=0;pass<2;pass++)for(int j=o.first;j<o.last&&(shadowPass||count<CAP-74000);j++){
   const Timber &from=*list[j];const bool stock=own(from);
   if(gone(from)||from.style==(stock?6:int(commons::Leaf)))continue;
   const int style=from.style;
   if((stock?style!=3&&style!=2&&style!=1:style==commons::Furniture||style==commons::Trim||style==commons::Foliage||style>=commons::Inside&&style!=commons::Dome&&style!=commons::Cone)!=(pass==1))continue;
   Timber q=from;q.a=q.a+o.shift;q.b=q.b+o.shift;q.center=q.center+o.shift;q.lot=0;q.hit=false;q.checked=impactRevision;
   if(stock){int i=int(&from-parts);framewood::plank(q,i,true,false,3600,damp);continue;}
   // The plain mass that stands in for a far wall, see commons::draw.
   if(style==commons::Proxy&&d<114+r)continue;
   commons::drawMember(q,int(&from-commons::parts));
  }
 }
 fade=saved;
}
// The picture and the plants of a place change with what stands on it.
void refresh(int id,V shift){
 const auto &b=lots[id];
 ++revision;bedCache::brush(fl((b.west+b.east)*.5f+shift.x),fl((b.south+b.north)*.5f+shift.y),int(mx(b.east-b.west,b.north-b.south)*.5f)+3);
 ++grove::woodStamp;stored=false;
}
// Off the ground. Answers 0 for what isn't a building or has no place of its own.
API(houseLift) int houseLift(int id){
 if(id>=metro::cityIds)return metro::lift(id);
 if(U(id)>=U(framewood::assemblyLimit)||id<1)return 0;
 auto &b=lots[id];
 if(!b.kind||b.fallen())return 0;
 House *o=find(id);
 if(!o){
  if(size>=limit||b.out||!b.first)return 0;
  V home;bool found=false;
  for(int n=0;n<81&&!found;n++){
   // From the middle outwards.
   const int i=(n%9+4)%9,j=(n/9+4)%9;
   home={fl(b.west+(b.east-b.west)*(i+.5f)/9)+.5f,fl(b.south+(b.north-b.south)*(j+.5f)/9)+.5f,0};
   found=heaps::under(home.x,home.y,false)==id;
  }
  if(!found)return 0;
  o=houses+size++;
  *o={home.x,home.y,{},id,true,0,0,{}};
  refresh(id,{});b.moved=b.out=true;index();
  if(o->last==o->first){--size;b.moved=b.out=false;index();return 0;}
 }else refresh(id,o->shift);
 o->flying=true;
 return 1;
}
API(houseMove) void houseMove(int id,float x,float y,float z){
 if(id>=metro::cityIds)return metro::move(id,{x,y,z});
 if(House *o=find(id)){o->shift=lots[id].shift={x,y,z};++grove::woodStamp;stored=false;}
}
// Down again, here. A blast from before doesn't count for the new place.
API(houseSet) void houseSet(int id){
 if(id>=metro::cityIds)return metro::put(id);
 House *o=find(id);if(!o)return;
 o->flying=false;lots[id].checked=impactRevision-1;refresh(id,o->shift);
}
// The shift at which it would touch whatever is below it, this far from home.
// What lay under its floor at home, posts and footings, goes into the ground.
API(houseRest) float houseRest(int id,float x,float y,float z){
 if(id>=metro::cityIds)return metro::rest(id,{x,y,z});
 auto &b=lots[id];
 const float home=terrainZ((b.west+b.east)*.5f,(b.south+b.north)*.5f);
 float top=-1e9f;constexpr int n=7;
 for(int i=0;i<n;i++)for(int j=0;j<n;j++)
{
  const float u=b.west+x+(b.east-b.west)*(i+.5f)/n,v=b.south+y+(b.north-b.south)*(j+.5f)/n;
  top=mx(top,mx(footing(u,v,home+z+.8f),metro::roofAt(u,v)));
 }
 return top-home;
}
// Everything back where it was built.
API(housesHome) void housesHome(){
 metro::home();
 for(int k=0;k<size;k++)if(houses[k].id){refresh(houses[k].id,houses[k].shift);refresh(houses[k].id,{});}
 heaps::unsettle();size=0;heaps::settle();
}
}
