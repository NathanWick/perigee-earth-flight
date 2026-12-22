// Impact pigment follows the same successful surface edits as destruction.
// A seasonal normal can predate the impact. Only measured new snow can
// bury char, and the stored water remains in the atmosphere ledger.
namespace damage {
using runoff::precipitation::snow;
API(impactSnowLayer) void layer(float x,float y,float mass){
 if(!count)return;
 if(mass<0){used=area[count-1].first;return;}
 if(used<limit&&mass>0)layers[used++]={x,y,mass};
}
void snapshot(){
 auto &a=area[count-1];
 for(int j=0;j<snow.size;j++){
  auto &s=snow.sites[j];
  if(sq(a.x-s.x)+sq(a.y-s.y)<sq(a.r*apron+s.r))layer(s.x,s.y,s.depth*sq(s.r));
 }
}
int latest(float x,float y){
 for(int i=count-1;i>=0;){
  auto &b=bounds[i/stride];
  int first=i-i%stride;
  if(x>=b.west&&x<=b.east&&y>=b.south&&y<=b.north){
   for(int j=i;j>=first;j--){
    auto &p=area[j];
    if(sq(x-p.x)+sq(y-p.y)<sq(p.r*apron))return j;
   }
  }
  i=first-1;
 }
 return -1;
}
float fresh(float x,float y){
 if(!snow.size)return 0;
 int i=latest(x,y);
 if(i<0)return 0;
 int end=i+1<count?area[i+1].first:used;
 float depth=0;
 for(int k=snow.head[seed(int(fl(x))>>12,int(fl(y))>>12)&255];k;k=snow.next[k-1]){
  auto &s=snow.sites[(k-1)/4];
  float d=(sq(x-s.x)+sq(y-s.y))/sq(s.r);
  if(d>=1)continue;
  float old=0;
  for(int j=area[i].first;j<end;j++){
   auto &b=layers[j];
   if(b.x==s.x&&b.y==s.y)old=b.mass/sq(s.r);
  }
  depth+=mx(0,s.depth-old)*sq(1-d);
 }
 return depth;
}
}
API(impactSoot) float impactSoot(float x,float y){
 if(!damage::count||planet::id)return 0;
 int i=damage::latest(x,y);
 if(i<0)return 0;
 auto &p=damage::area[i];
 float d=root(sq(x-p.x)+sq(y-p.y))/p.r;
 return sm(damage::apron,1,d);
}
