// Room for the camera. A body may stand closer to a wall than a lens may: the
// near plane is 5 cm ahead, and nearer than that the picture shows whatever is
// behind the wall. Whoever draws asks here how far to move the lens, for rock
// (stonework::clearance, the drawn skin) and for everything that is built.
// Nothing that decides where the player stands may use it.
namespace lens {
float shift[3];
API(lensShift) float* lensShift(){return shift;}
// Built walls in the exact shapes that the player bumps into.
bool built(double x,double y,float z){
 const int i=int(__builtin_floor(x)),j=int(__builtin_floor(y));
 if(auto c=lookup(i,j)){
  const int k=int(fl(z)),m=c->get(k);
  const float u=float(x-i),v=float(y-j);
  if(m&&z-k>=bottomAt(m,u,v)&&z-k<topAt(m,u,v))return true;
 }
 // The rest is addressed in single precision, too coarse for this far away.
 if(ab(float(x))>262144||ab(float(y))>262144)return false;
 const float a=float(x),b=float(y);
 return framewood::solid(a,b,z)||commons::solid(a,b,z)||highways::ceiling(a,b,z,1e8f)<z||
  station::yard::contact<false>(a,b,z,1e8f)<z;
}
// The smallest move that leaves `room` metres to every built wall. It feels in
// 34 directions.
V wall(double x,double y,float z,float room){
 V move={};
 for(int step=0;step<6;step++){
  const double a=x+move.x,b=y+move.y;const float c=z+move.z;
  if(built(a,b,c))return step?move:V{};
  auto way=[](float turn,float rise){return V{sin1(turn)*cos1(rise),cos1(turn)*cos1(rise),sin1(rise)};};
  auto gap=[&](V d,float far){
   auto hit=[&](float t){return built(a+d.x*t,b+d.y*t,c+d.z*t);};
   // A board may be thinner than the reach.
   float low=0,high=0;
   for(int k=1;k<=3&&!high;k++){if(hit(far*k/3))high=far*k/3;else low=far*k/3;}
   if(!high)return far;
   for(int k=0;k<6;k++){const float t=(low+high)*.5f;if(hit(t))high=t;else low=t;}
   return low;
  };
  // The mean of the directions that are short of room is the way into the wall,
  // or into the corner between two of them.
  float best=room;V into={};
  auto feel=[&](float turn,float rise){
   const V d=way(turn,rise);const float free=gap(d,room);
   into=into+d*(room-free);best=mn(best,free);
  };
  for(int k=0;k<16;k++)feel(k*.3926991f,0);
  for(int k=0;k<8;k++)for(int r=-1;r<=1;r+=2)feel(k*.7853982f,r*.7853982f);
  feel(0,1.5707963f);feel(0,-1.5707963f);
  const float size=root(dot(into,into));
  if(best>=room-.0005f||size<.01f)break;
  move=move-into*((room-best)*(step<3?1.f:.5f)/size);
 }
 return move;
}
// Returns 0 when the rock here has been changed and not yet been drawn again,
// or none is drawn. The move then counts for what is built alone.
API(lensRoom) int lensRoom(double x,double y,double z,float room){
 V move={};int known=0;
 for(int turn=0;turn<3;turn++){
  V rock={};
  known=strata::stonework::clearance(x+move.x,y+move.y,z+move.z,room,rock);
  move=move+rock;
  const V d=wall(x+move.x,y+move.y,float(z)+move.z,room);
  move=move+d;
  if(dot(d,d)<1e-8f)break;
 }
 shift[0]=move.x;shift[1]=move.y;shift[2]=move.z;
 return known;
}
}
