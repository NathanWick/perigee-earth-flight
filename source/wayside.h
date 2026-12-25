// Small places by the way: a mill, a ring of stones, a camp. The page picks
// what stands there (public/wayside.js), and builds it from the same kit as a
// town while the world runs. Here is only the question where one fits.
namespace wayside {
// The level for a pad of this half width and slope, or -1e9 where one would
// touch water, a road, a building, a pond's own ground or steep land. `why`
// says which, for tuning.
int why;
API(waysideWhy) int reason(){return why;}
API(waysideFit) float fit(float x,float y,float half,float slope){
 constexpr float no=-1e9f;
 const float reach=half+slope;
 auto far=[&](float d,float gap){return d>=reach+gap;};
 why=1;if(planet::id||!commons::ready||half<=0||!(ab(x)<2.9e7f&&ab(y)<1.2e7f))return no;
 why=2;if(sq(x)+sq(y)<sq(185+reach)||atoll::near(x,y)||hollows::near(x,y)||raceway::nearby(x,y))return no;
 const auto home=habitat(x,y);
 if(home.kind&&sq(home.x)+sq(home.y)<sq(150+reach))return no;
 // A pond was chosen by the ground close about it. Leave that as it is.
 why=3;
 for(int j=int(fl((y-reach-ponds::margin)/ponds::step));j<=int(fl((y+reach+ponds::margin)/ponds::step))&&ponds::on;j++)for(int i=int(fl((x-reach-ponds::margin)/ponds::step));i<=int(fl((x+reach+ponds::margin)/ponds::step));i++)
  if(auto p=ponds::square(i,j))if(mx(ab(p->x-x),ab(p->y-y))<reach+p->reach-4)return no;
 why=4;if(highways::size&&!far(highways::nearest(x,y).distance,12))return no;
 if(!far(district::survey(x,y).road,8))return no;
 why=5;if(!far(shoreDistance(x,y),6))return no;
 float lo=1e9f,hi=-1e9f,sum=0;int n=0;
 for(int j=-4;j<=4;j++)for(int i=-4;i<=4;i++){
  const float a=x+i*.25f*reach,b=y+j*.25f*reach;
  why=6;if(land(a,b)<.97f||commons::which(a,b)>=0||metro::inside(a,b)||impactArea(a,b,4)||modified(fl(a),fl(b)))return no;
  why=7;if(waterDepth(a,b)>0||shoreDistance(a,b)<4||district::survey(a,b).road<8)return no;
  const float z=terrainZ(a,b);
  why=8;if(ab(commons::grade(a,b,z-500)-z+500)>.01f)return no;
  if(ab(i*.25f*reach)>half+4||ab(j*.25f*reach)>half+4)continue;
  lo=mn(lo,z);hi=mx(hi,z);sum+=z;n++;
 }
 why=9;if(hi-lo>.27f*half)return no;
 why=0;return sum/n;
}
// How much of the public grounds stands, and what to do when more has gone
// up in a running world: only the land about it is asked for again.
API(groundsSize) int groundsSize(){return commons::size;}
API(groundsGrow) void grow(int from,float x,float y,float r){
 commons::measure(from/commons::batch*commons::batch);heaps::settle();commons::hang();
 // Wild trees and brush make room.
 ponds::clearWoods();
 ++revision;bedCache::brush(fl(x),fl(y),int(r)+1);
}
}
