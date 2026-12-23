// Survey the terrain just ahead of the camera in small slices between
// frames. A rebuild then finds its new rows ready instead of evaluating
// thousands of cold samples at once. This only fills the sample cache.
// The rings, their thresholds and every value they draw stay the same,
// and a rebuild still computes anything the slices did not reach.
namespace terrainWarm {
struct Goal{int x,y,cursor;U rev;float h;bool done;};
Goal goals[11];
// Radial plots change their share of the canopy with the eye. Reach only
// as far as the next even cell, the most the 76 sample cache can hold.
int ahead(double at,float speed,float step,int now){
 int next=2*int(__builtin_floor((at+speed)/(2*step)));
 return next>now?now+2:next<now?now-2:now;
}
API(warmTerrain) int warm(int amount,float east,float north,float rise){
 if(regolith::active||planet::id||!gpu||!amount||amount<0)return 0;
 const int first=firstRing-(rise<0&&firstRing>0?1:0);
 int left=amount-caveView::warm(amount);
 for(int level=first;level<11&&left>0;level++){
  float step=.5f*(1<<level);
  if(level<firstRing){
   // Descending. The finer ring opens at a fixed height.
   float limit=detailScale*regions::lens(X,Y)*float(170<<level);
   if(h+rise*1.5f>=limit)continue;
  }
  // Look further ahead on coarse rings, whose steps come less often.
  float lead=mn(4.f,.7f+.12f*level);
  double x=double(X)+cameraTail.x,y=double(Y)+cameraTail.y;
  int ox=2*int(__builtin_floor(x/(2*step))),oy=2*int(__builtin_floor(y/(2*step)));
  int gx=ahead(x,east*lead,step,ox),gy=ahead(y,north*lead,step,oy);
  auto &g=goals[level];
  U rev=revision*2+watershed::enabled;
  if(g.x!=gx||g.y!=gy||g.rev!=rev||ab(g.h-h)>mx(8,.05f*h))g={gx,gy,0,rev,h,false};
  if(g.done)continue;
  int side=2*N+1,total=side*side;
  int hole=level>first?N/2-3:-1;
  for(;g.cursor<total&&left>0;g.cursor++){
   int i=g.cursor%side-N,j=g.cursor/side-N;
   if(mx(i<0?-i:i,j<0?-j:j)<=hole)continue;
   int a=gx+i,b=gy+j;
   auto &v=samples[level][U(b+64000000)%76][U(a+64000000)%76];
   // The current ring still owns this slot when the shift is diagonal.
   bool held=v.x==a&&v.y==b;
   if(held&&v.until>0&&v.tones)continue;
   fetch(level,a,b,step,true);left--;
  }
  g.done=g.cursor>=total;
 }
 return amount-left;
}
}
