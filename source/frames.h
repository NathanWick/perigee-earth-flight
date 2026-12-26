// What was carried off keeps the places it was built at and one shift, and
// whoever asks about a place asks it in the building's own frame. This is the
// engine's half of public/frames.js, for bodies with thousands of members: the
// frame is worked out once for a building, never for a member.
//
// A body has `shift`, `area()` (where it is at home, with room for its eaves)
// and `stands()`: is it somewhere now, so that it can be touched? What it is
// made of is its own affair: `floor` and `ceiling` get a function that answers
// for one body, in that body's frame. Used by adrift.h and metro.h.
namespace frames {
struct Area {float x0,y0,x1,y1;};
template<int most> struct Carried {
 Plots<most> plots;bool moved;U serial; // where they stand, looked up by place
 void change(){moved=true;++serial;}
 template<class Body,class F> void at(const Body *list,int n,float x,float y,F f){
  if(moved){
   moved=false;plots.clear();
   for(int k=0;k<n;k++)if(auto &o=list[k];o.stands()){const Area a=o.area();plots.add(k,a.x0+o.shift.x,a.y0+o.shift.y,a.x1+o.shift.x,a.y1+o.shift.y);}
  }
  plots.at(x,y,[&](int k){
   auto &o=list[k];const Area a=o.area();const float u=x-o.shift.x,v=y-o.shift.y;
   if(u>a.x0&&u<a.x1&&v>a.y0&&v<a.y1&&o.stands())f(o,u,v);
  });
 }
 template<class Body> bool near(const Body *list,int n,float x,float y){
  bool yes=false;at(list,n,x,y,[&](const Body&,float,float){yes=true;});return yes;
 }
 // The highest floor not above `below`, and the lowest roof above `feet`.
 template<class Body,class F> float floor(const Body *list,int n,float x,float y,float below,float z,F f){
  at(list,n,x,y,[&](const Body &o,float u,float v){z=mx(z,f(o,u,v,below-o.shift.z)+o.shift.z);});return z;
 }
 template<class Body,class F> float ceiling(const Body *list,int n,float x,float y,float feet,float sky,F f){
  at(list,n,x,y,[&](const Body &o,float u,float v){sky=mn(sky,f(o,u,v,feet-o.shift.z)+o.shift.z);});return sky;
 }
};
}
