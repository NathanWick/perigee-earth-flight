// In runoff. The heat of an explosion turns nearby water to steam. This never
// touches a stored level: rivers, lakes and the sea keep their survey, and
// what is gone comes back from upstream and from the sides within minutes.
// The solvers read baseline(), so nothing here can reach a save either.
namespace boil {
constexpr int most=8;
struct Site{
 float x,y,full,none,deep,age,fill;U stamp;
 // The water returns from the rim inward and closes over the middle last.
 float share(float u,float v)const{
  const float d2=sq(u-x)+sq(v-y);
  if(d2>=sq(none))return 0;
  const float back=root(mx(0,1-age/fill));
  return sat(age*1.1f)*sm(none*back+1,mn(full,none*back*.8f),root(d2));
 }
};
Site sites[most];
int count;
float remaining;
WaterBounds extent;
void bound(){extent={};for(int i=0;i<count;i++)extent.include(sites[i].x,sites[i].y,sites[i].none);}
void changed(){
 ++epoch;
 if(!observer.sees(extent)){++remoteTicks;fineBehind=true;}
}
void stop(){if(!count)return;++layout;changed();count=0;bound();}
// Metres missing from a column that would hold `depth`.
float loss(float x,float y,float depth){
 float gone=0;
 for(int i=0;i<count;i++)gone=mx(gone,mn(depth,sites[i].deep)*sites[i].share(x,y));
 return gone;
}
U mark(float x,float y){
 U v=0;
 for(int i=0;i<count;i++){auto &s=sites[i];if(sq(x-s.x)+sq(y-s.y)<sq(s.none))v^=s.stamp;}
 return v;
}
void tick(float dt){
 bool moved=false;
 for(int i=count-1;i>=0;i--){
  auto &s=sites[i];
  const float before=s.age;
  s.age+=dt;
  // The surface falls within a second and then rises for minutes. Redraw it
  // often only at first.
  const float pace=s.age<2?.1f:.5f;
  if(s.age>=s.fill){++layout;moved=true;changed();s=sites[--count];bound();continue;}
  if(fl(before/pace)!=fl(s.age/pace)){s.stamp=epoch+1+i;moved=true;}
 }
 if(moved)changed();
}
}
