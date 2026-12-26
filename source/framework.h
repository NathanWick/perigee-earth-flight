// Pinecrest structures use the same finite round and rectangular sections
// as field timber. A two-metre spatial index selects candidates only. Its
// cell boundaries never participate in drawing, aiming or player contact.
namespace framewood {
namespace fittings {void settle();void clear();}
constexpr int base=65536,capacity=32768,stride=224,rows=112,links=245760;
// Generated buildings collapse as a unit, including the proxy, roof and
// interior. Bound actual member footprints as each plan is emitted. Handles
// are independent of stock IDs, which must remain stable for old journals.
struct Timber;
struct Assembly {
 float west,south,east,north;
 U checked;
 bool collapsed;
 int kind;       // a building in public/kinds.js, 0 when no blow brings it down
 bool razed;     // edit 236 named it, see heaps.h
 float low,high;
 const Timber *first,*last;
 bool out;       // a resident that is away for a while (dragon.h), or moved
 bool moved;     // somebody put the whole of it elsewhere, see adrift.h
 V shift;        // and this far from where it was built
 void include(V c,float x,float y){
  west=mn(west,c.x-x);south=mn(south,c.y-y);
  east=mx(east,c.x+x);north=mx(north,c.y+y);
 }
 // Not here. What was moved is found through adrift.h.
 bool lost(){return out||fallen();}
 bool fallen(){
  if(razed)return true;
  if(!damage::count)return false;
  if(checked!=impactRevision){
   checked=impactRevision;
   collapsed=impactBox((east+west)*.5f+shift.x,(north+south)*.5f+shift.y,(east-west)*.5f,(north-south)*.5f);
  }
  return collapsed;
 }
};
constexpr int firstCivic=128,assemblyLimit=1024;
Assembly lots[assemblyLimit];
int nextLot=1,activeLot;
int beginLot(int &next,int end,int kind=0){
 if(next>=end)return 0;
 lots[next]={1e9f,1e9f,-1e9f,-1e9f,0,false,kind,false,1e9f,-1e9f,nullptr,nullptr,false,false,{}};
 return next++;
}
void closeLots(int from,int to){for(int i=from;i<to;i++)lots[i].kind=0,lots[i].razed=lots[i].out=lots[i].moved=false,lots[i].shift={};}
struct Timber {
 V a,b,axis,side,normal,center;
 float length,w,t;
 U bark,tint;
 int style; // 0 shaft, 1 post, 2 board, 3 roof, 4 spindle, 5 furnishing, 6 door leaf, 7 pane
 bool removed;
 mutable bool hit;
 unsigned short lot;
 mutable U checked;
 bool away; // its host is gone, or a player has built here (fittings.h)
 void attach(int id,float dx,float dy){
  lot=id;
  if(!id)return;
  auto &q=lots[id];const float e=extent({0,0,1});
  q.include(center,dx,dy);q.low=mn(q.low,center.z-e);q.high=mx(q.high,center.z+e);
  if(!q.first)q.first=this;
  q.last=this+1;
 }
 bool lost()const{
  if(removed||away)return true;
  if(lot)return lots[lot].lost();
  if(!damage::count)return false;
  // Standalone sections (road paint, lamps, etc.) stay local.
  if(checked!=impactRevision){
   checked=impactRevision;
   hit=impactBox(center.x,center.y,extent({1,0,0}),extent({0,1,0}));
  }
  return hit;
 }
 bool round()const{return style==12||style==13;} // a dome or a cone, everything after them is a box again
 float extent(V n)const{
  float v=dot(n,side),u=dot(n,normal);
  if(round())return ab(dot(axis,n))*.5f*length+w*root(v*v+u*u);
  return ab(dot(axis,n))*.5f*length+(t?w*ab(v)+t*ab(u):w*root(v*v+u*u));
 }
 // Intersect a vertical line against the member, in its own frame.
 bool interval(float x,float y,float &lo,float &hi)const{return !lost()&&section(x,y,lo,hi);}
 bool section(float x,float y,float &lo,float &hi)const{
  if(round()){ // an upright dome, or a cone that narrows from w to t
   float r=root(sq(x-a.x)+sq(y-a.y))/w,k=style==12?0:t/w;
   if(r>1)return false;
   lo=a.z;hi=a.z+length*(style==12?root(1-r*r):r<=k?1:(1-r)/(1-k));return true;
  }
  V p={x-center.x,y-center.y,0};
  lo=-32;hi=32;
  auto slab=[&](V u,float size){
   float k=dot(p,u);
   if(ab(u.z)<.00001f)return ab(k)<=size+.0001f;
   float a=(-size-k)/u.z,b=(size-k)/u.z;
   lo=mx(lo,mn(a,b));hi=mn(hi,mx(a,b));return lo<=hi;
  };
  if(!slab(axis,length*.5f))return false;
  if(t){
   if(!slab(side,w)||!slab(normal,t))return false;
  }else{
   float a=dot(p,side),b=dot(p,normal);
   float A=sq(side.z)+sq(normal.z),B=a*side.z+b*normal.z,C=a*a+b*b-w*w;
   if(A<.000001f){if(C>0)return false;}
   else{
    float d=B*B-A*C;if(d<0)return false;
    lo=mx(lo,(-B-root(d))/A);hi=mn(hi,(-B+root(d))/A);
    if(lo>hi)return false;
   }
  }
  lo+=center.z;hi+=center.z;return true;
 }
};
Timber parts[capacity];
int total,townEnd,parkEnd,entries,head[stride*rows],next[links],member[links];
bool complete;
// Local preview only. The actual part stays in the world until Place.
int held=-1;
API(previewStock) void previewStock(int id){held=id>=base&&id<base+total?id-base:-1;}
void reset(){held=-1;closeLots(1,firstCivic);nextLot=1;activeLot=0;complete=false;total=townEnd=parkEnd=entries=0;fittings::clear();memset(head,0,sizeof head);}
int slot(int x,int y){return U(x)<stride&&U(y)<rows?x+y*stride:-1;}
int nearby(float x,float y){
 int k=slot(fl(x*.5f)+32,fl(y*.5f)+56);
 int link=k<0?0:head[k];
 while(link&&parts[member[link]].lost())link=next[link];
 return link;
}
// A door leaf turns about its hinge. `reach` lists it in every cell it can
// pass through, so its pose may change without touching the index.
int add(V a,V b,float w,float t,V side,U bark,U tint,int style,float reach=0){
 V f=b-a;float len=root(dot(f,f));
 if(total>=capacity||len<.005f)return -1;
 f=f*(1/len);
 if(!t)side=ab(f.z)>.9999f?V{1,0,0}:norm(cross({0,0,1},f));
 V n=norm(cross(f,side)),c=(a+b)*.5f;
 auto &q=parts[total];
 q={a,b,f,cross(n,f),n,c,len,w,t,bark,tint,style,false};
 float dx=q.extent({1,0,0})+.002f,dy=q.extent({0,1,0})+.002f;
 q.attach(activeLot,dx,dy);
 dx=mx(dx,reach);dy=mx(dy,reach);
 for(int i=fl((c.x-dx)/2);i<=fl((c.x+dx)/2);i++)
  for(int j=fl((c.y-dy)/2);j<=fl((c.y+dy)/2);j++){
   int k=slot(i+32,j+56);
   if(k<0||entries+1>=links)continue;
   next[++entries]=head[k];member[entries]=total;head[k]=entries;
  }
 return total++;
}
float floor(float x,float y,float below,float ground){
 for(int i=nearby(x,y);i;i=next[i]){
  float a,b;
  if(parts[member[i]].interval(x,y,a,b)&&b<=below+.0001f)ground=mx(ground,b);
 }
 return ground;
}
float ceiling(float x,float y,float feet,float sky){
 for(int i=nearby(x,y);i;i=next[i]){
  float a,b;
  if(parts[member[i]].interval(x,y,a,b)&&b>feet+.001f)sky=mn(sky,a);
 }
 return sky;
}
int solid(float x,float y,float z,float h=0){
 for(int i=nearby(x,y);i;i=next[i]){
  auto &q=parts[member[i]];float a,b;
  if(q.interval(x,y,a,b)&&a<z+h+.0001f&&b>z+.0001f)return q.style==3?10:3;
 }
 return 0;
}
int impact(V p,float radius){
 int count=0;
 for(int i=0;i<total;i++){
  auto &q=parts[i];if(q.lost())continue;
  V u=p-q.a;
  V d=u-q.axis*mx(0,mn(q.length,dot(u,q.axis)));
  if(dot(d,d)<sq(radius+q.w)){q.removed=true;count++;}
 }
 return count;
}
bool draw();
}
#include "doors.h"
