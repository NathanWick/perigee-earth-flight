// Survey the terrain just ahead of the camera in small slices between
// frames. A rebuild then finds its new rows ready instead of evaluating
// thousands of cold samples at once. This only fills the sample cache.
// The rings, their thresholds and every value they draw stay the same,
// and a rebuild still computes anything the slices did not reach.
namespace terrainWarm {
struct Goal{int x,y,cursor;U rev;float h;bool done;};
Goal goals[11];
// Radial plots change their share of the canopy with the eye. Reach only
// as far as the cache can hold beside the current ring.
int ahead(double at,double to,float step,int now,int most){
 int next=evenCell(to,step);
 return next>now?mn(next,now+most):next<now?mx(next,now-most):now;
}
float rate;
API(warmTerrain) int warm(int amount,float east,float north,float rise){
 if(regolith::active||planet::id||!gpu||!amount||amount<0)return 0;
 const int first=firstRing-(rise<0&&firstRing>0?1:0);
 int left=amount-caveView::warm(amount);
 const float soon=terrainPace::next(root(east*east+north*north));
 float cold=0;
 // Rings that are prepared whole survey their own corners.
 const int last=!terrainBands::split?11:firstRing<4?4:6;
 for(int level=first;level<last&&left>0;level++){
  float step=.5f*(1<<level);
  if(level<firstRing){
   // Descending. The finer ring opens at a fixed height.
   float limit=detailScale*regions::lens(X,Y)*float(170<<level);
   if(h+rise*1.5f>=limit)continue;
  }
  // Look further ahead on coarse rings, whose steps come less often.
  float lead=flightStream?soon:mn(4.f,.7f+.12f*level);
  const int most=level<6?50:2;
  double x=double(X)+cameraTail.x,y=double(Y)+cameraTail.y;
  int ox=2*int(__builtin_floor(x/(2*step))),oy=2*int(__builtin_floor(y/(2*step)));
  int gx=ahead(x,x+east*lead,step,ox,most),gy=ahead(y,y+north*lead,step,oy,most);
  // A ring round a kept or prepared point moves when that point does.
  RingEye centre;
  const bool set=terrainAhead::nextCentre(level,centre);
  if(set){gx=evenCell(centre.x,step);gy=evenCell(centre.y,step);}
  auto &g=goals[level];
  U rev=revision*2+watershed::enabled;
  if(g.x!=gx||g.y!=gy||g.rev!=rev||ab(g.h-h)>mx(8,.05f*h))g={gx,gy,0,rev,h,false};
  if(g.done)continue;
  int side=2*N+1,total=side*side;
  int hole=level>first?N/2-3-(set?centre.slack:0):-1;
  for(;g.cursor<total&&left>0;g.cursor++){
   int i=g.cursor%side-N,j=g.cursor/side-N;
   if(mx(i<0?-i:i,j<0?-j:j)<=hole)continue;
   int a=gx+i,b=gy+j;
   auto &v=sampleAt(level,a,b);
   // The current ring still owns this slot when the shift is diagonal.
   bool held=v.x==a&&v.y==b;
   if(held&&v.until>0&&v.tones)continue;
   fetch(level,a,b,step,true);left--;
  }
  g.done=g.cursor>=total;
  if(!g.done){
   // Corners that the ring on screen did not have.
   const auto at=ringCentre(level);
   const int u=side-mn(side,ab(gx-evenCell(at.x,step))),v=side-mn(side,ab(gy-evenCell(at.y,step)));
   cold+=float(total-u*v)*(total-g.cursor)/total;
  }
 }
 rate=cold/mx(soon,.02f);
 return amount-left;
}
// Corners a second that would have the next refresh find all of them.
API(warmRate) float warmRate(){return rate;}
}
