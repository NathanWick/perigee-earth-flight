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
 ++grove::woodStamp;stored=false;moved=true;++serial;++regions::happened;
}
// Off the ground. Answers 0 for what isn't a building or has no place of its own.
// The nearest single thing along a line of sight, a lamp, a fence or a bench: its
// number and how far off it is. Its members are thin, so the line may miss one by
// a hand. Buildings answer through houseAt.
API(fittingRay) float *fittingRay(float x,float y,float z,float u,float v,float w,float len){
 static float found[2];found[0]=0;
 const V dir={u,v,w};float best=len;
 for(int id=1;id<framewood::assemblyLimit;id++){
  auto &b=lots[id];const V d=b.shift;const House *moved=b.moved?find(id):nullptr;
  if(b.kind<=kinds::House||!b.first||b.fallen()||(moved&&moved->flying))continue;
  const float a=(b.west+b.east)*.5f+d.x-x,c=(b.south+b.north)*.5f+d.y-y,flat=mx(1e-6f,u*u+v*v);
  const float near=mx(0,mn(len,(a*u+c*v)/flat)),reach=.6f*(b.east-b.west+b.north-b.south)+.3f;
  if(sq(a-u*near)+sq(c-v*near)>sq(reach))continue;
  for(const Timber *q=b.first;q<b.last;q++){
   if(q->lot!=id||gone(*q))continue;
   const V p=V{x,y,z}-d-q->center;
   float from=0,to=best;
   auto slab=[&](V axis,float half){
    const float o=dot(p,axis),k=dot(dir,axis);
    if(ab(k)<1e-5f)return ab(o)<=half;
    const float s=(-half-o)/k,t=(half-o)/k;
    from=mx(from,mn(s,t));to=mn(to,mx(s,t));return from<=to;
   };
   if(slab(q->axis,q->length*.5f+.04f)&&slab(q->side,q->w+.05f)&&slab(q->normal,(q->t?q->t:q->w)+.05f)&&from<best){best=from;found[0]=float(id);found[1]=from;}
  }
 }
 return found[0]?found:nullptr;
}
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
  if(o->last==o->first||listed>=most||entries+1>=most){--size;b.moved=b.out=false;index();return 0;}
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
// What stands somewhere else goes home, because the journal is about to be laid
// from its start and says where everything is. What is in the air stays there.
API(movesHome) void movesHome(){
 metro::landed();
 if(!size)return;
 for(int k=0;k<size;k++)if(auto &o=houses[k];o.id&&!o.flying){refresh(o.id,o.shift);refresh(o.id,{});}
 heaps::unsettle();
 int left=0;
 for(int k=0;k<size;k++)if(houses[k].flying)houses[left++]=houses[k];
 size=left;heaps::settle();
}
// Where it was built, as the journal names it: a square metre, and whether that
// is the place of a building or of a thing on a street.
API(houseHome) int *houseHome(int id){
 static int at[3];
 if(auto q=metro::loadOf(id)){
  if(q->lot<0)at[0]=q->x,at[1]=q->y;else at[0]=fl(metro::lots[q->lot].x),at[1]=fl(metro::lots[q->lot].y);
  at[2]=q->lot<0;return at;
 }
 House *o=id<metro::cityIds?find(id):nullptr;if(!o)return nullptr;
 at[0]=fl(o->x);at[1]=fl(o->y);at[2]=0;
 return at;
}
// Edit 238: what was built here stands this far away. `now` is the hand that
// lets go of it. A journal laid again leaves alone what somebody holds.
API(carryTo) int carryTo(int x,int y,int thing,float dx,float dy,float dz,int now){
 int id=metro::from(x,y,thing);
 if(!id&&!thing)id=heaps::under(x+.5f,y+.5f,false);
 if(!id)return 0;
 const auto load=metro::loadOf(id);const House *o=id<metro::cityIds?find(id):nullptr;
 const bool up=load?load->flying:o&&o->flying;
 if(up&&!now&&!(thing&&!load->shift.x&&!load->shift.y&&!load->shift.z))return 0;
 if(!up&&!houseLift(id))return 0;
 houseMove(id,dx,dy,dz);houseSet(id);
 return id;
}
}
