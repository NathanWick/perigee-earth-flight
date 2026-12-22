// Destruction footprints are rebuilt from successful edits in journal
// order. Only generated objects query the persistent mask. New player
// construction is always allowed, even in an existing impact site.
U impactRevision;
namespace damage {
constexpr float apron=1.35f;
struct Disc {float x,y,r;int first;};
void snapshot();
struct Group {float west,south,east,north;};
constexpr int stride=32,limit=65536;
Disc area[limit];
Group bounds[limit/stride];
// Store only overlapping deposits. These are optical baselines, never
// hydraulic withdrawals. A thaw removes the newest layer first.
struct Layer {float x,y,mass;};
Layer layers[limit];
int count,used;
void reset(){count=used=0;++impactRevision;}
void record(float x,float y,float r){
 if(count>=limit)return;
 float radius=r;
 r*=apron; // Conservative bounds also cover the airborne soot fringe.
 auto &b=bounds[count/stride];
 if(count%stride==0)b={x-r,y-r,x+r,y+r};
 else{
  b.west=mn(b.west,x-r);b.south=mn(b.south,y-r);
  b.east=mx(b.east,x+r);b.north=mx(b.north,y+r);
 }
 area[count++]={x,y,radius,used};
 snapshot();
 ++impactRevision;
}
}
API(impactVersion) U impactVersion(){return impactRevision;}
API(impactCount) int impactCount(){return damage::count;}
API(impactFrom) bool impactFrom(float x,float y,float margin,int start){
 if(start<0)start=0;
 for(int i=start-start%damage::stride;i<damage::count;i+=damage::stride){
  const auto &b=damage::bounds[i/damage::stride];
  if(x<b.west-margin||x>b.east+margin||y<b.south-margin||y>b.north+margin)continue;
  for(int j=i<start?start:i;j<i+damage::stride&&j<damage::count;j++){
   const auto &p=damage::area[j];
   if(p.r+margin>0&&sq(x-p.x)+sq(y-p.y)<sq(p.r+margin))return true;
  }
 }
 return false;
}
API(impactArea) bool impactArea(float x,float y,float margin=0){
 return impactFrom(x,y,margin,0);
}
API(impactBox) bool impactBox(float x,float y,float halfWidth,float halfDepth){
 for(int i=0;i<damage::count;i+=damage::stride){
  const auto &b=damage::bounds[i/damage::stride];
  if(x<b.west-halfWidth||x>b.east+halfWidth||y<b.south-halfDepth||y>b.north+halfDepth)continue;
  for(int j=i;j<i+damage::stride&&j<damage::count;j++){
   const auto &p=damage::area[j];
   if(sq(mx(0,ab(x-p.x)-halfWidth))+sq(mx(0,ab(y-p.y)-halfDepth))<sq(p.r))return true;
  }
 }
 return false;
}
