// What land or rock hides from the eye. One answer for everything that is
// drawn: trees, the city, animals, people and vehicles all ask here.
//
// The occluders are the very triangles of the drawn ground. Every terrain
// ring holds closed square loops of grid edges around the eye. A sight line
// must cross each loop, and one that crosses below the ground there has met
// solid ground on the way. So each loop gives a lowest hidden slope for every
// direction, and the highest of the loops in front of a thing decides. The
// answer always belongs to this frame's eye and this frame's ground, so
// nothing can arrive late when the camera turns, climbs a ridge or leaves a
// cave. Wherever the ground is not one plain triangle pair (river banks,
// pits, tunnels, cave mouths) the loop hides nothing.
//
// Inside rock the outdoors shows only through the openings of the drawn
// shell. All other directions are shut.
namespace hiding {
constexpr int bins=512,most=64;
constexpr float none=-1e9f;
struct Seat{float x,y,z;V tail;float east;bool on,cave,holes,deep;} seat;
float line[most][bins],reach[most];
bool open[bins],ready;
int loops,asked,skipped;
bool enabled=true;
// Each ring keeps its own loops until its ground is drawn again or the eye has
// moved a twelfth of its cell. They are worked out for every eye within that
// distance, so an old one is never wrong, only a little cautious.
constexpr int sets=6;
struct Set{float x,y,z;V tail;float reach[sets],east;U made;int size;bool valid;float line[sets][bins];} kept[11];
// Pits, tunnels and mouths, in tiles of 16 metres. A shared slot only hides less.
unsigned char bored[8192];
U boredAt;int boredCuts=-1,maskX,maskY;
int slot(int i,int j){return seed(i,j)&65535;}
void bore(int x,int y){int k=slot(x>>4,y>>4);bored[k>>3]|=1<<(k&7);}
bool isBored(int i,int j){int k=slot(i,j);return bored[k>>3]>>(k&7)&1;}
// The mask of removed ground belongs to the last build of the rock layer.
void survey(bool rebuilt){
 if(!rebuilt&&boredAt==revision&&boredCuts==strata::active)return;
 if(rebuilt){maskX=cutX;maskY=cutY;}
 boredAt=revision;boredCuts=strata::active;
 memset(bored,0,sizeof bored);seat.holes=false;
 for(auto &q:kept)q.valid=false;
 for(int k=0;k<strata::active;k++){bore(strata::digs[k].x,strata::digs[k].y);seat.holes=true;}
 const auto *mask=(const unsigned long long*)cuts;
 for(int j=0;j<512;j++)for(int i=0;i<64;i++)if(mask[j*64+i]){
  bore(maskX-256+8*i,maskY-256+j);bore(maskX-249+8*i,maskY-256+j);seat.holes=true;
 }
 // A natural passage runs below ground that the mask leaves whole.
 auto m=caveView::nearest(X,Y);
 if(m.any&&mx(ab(float(X-m.x)),ab(float(Y-m.y)))<700)
  for(int j=-24;j<=24;j++)for(int i=-24;i<=24;i++){
   const int x=cutX+16*i,y=cutY+16*j;
   if(hollows::zone(hollows::site(x+8,y+8))){bore(x,y);seat.holes=true;}
  }
}
// Position around a square, counter-clockwise, from 0 to `bins`.
float around(float x,float y){
 float t,side;
 if(ab(x)>=ab(y)){t=y/x;side=x>0?0:2;}
 else{t=-x/y;side=y>0?1:3;}
 return (side+.5f*(t+1))*(bins/4);
}
int wrap(int k){return k&(bins-1);}
// Visit every slot from direction a to direction b, the short way round.
template<class F> bool sweep(float a,float b,F visit){
 float d=b-a;
 if(d>bins/2)a+=bins;else if(d<-bins/2)b+=bins;
 if(a>b){float t=a;a=b;b=t;}
 for(int k=int(a);k<=int(b);k++)if(!visit(wrap(k)))return false;
 return true;
}
// Called once the frame's ground stands. Nothing is worked out until asked.
// `deep` is set where the engine has already put the outdoors to sleep.
void settle(bool rebuilt,bool deep){
 ready=false;
 seat.x=X;seat.y=Y;seat.z=Z;seat.tail=cameraTail;seat.east=chartEast;
 seat.on=seat.cave=false;seat.deep=deep;asked=skipped=0;
 if(!enabled||regolith::active||planet::airless()||inspectEdits||mapLens||h>1500)return;
 survey(rebuilt);
 const float ground=drawHeight(double(X)+cameraTail.x,double(Y)+cameraTail.y);
 const bool below=Z<ground-.2f;
 seat.cave=gpu&&strata::stonework::retained.valid&&strata::stonework::underground();
 // A camera under intact ground looks at the back of it.
 seat.on=!below||seat.cave||isBored(cutX>>4,cutY>>4);
}
void daylight(){
 for(bool &b:open)b=!seat.cave;
 if(!seat.cave||seat.deep)return;
 using namespace strata::stonework;using strata::ox;using strata::oy;
 const float px=float(seat.x-ox)+seat.tail.x,py=float(seat.y-oy)+seat.tail.y;
 auto admit=[&](float x,float y,float r){
  float dx=x-px,dy=y-py,d=root(dx*dx+dy*dy);
  if(d<r*1.5f){for(bool &b:open)b=true;return;}
  float s=r/d,c=root(1-s*s);
  sweep(around(dx*c+dy*s,dy*c-dx*s),around(dx*c-dy*s,dy*c+dx*s),[](int k){open[k]=true;return true;});
 };
 for(int k=0;k<countP;k++)admit(breaches[k].x+.5f,breaches[k].y+.5f,2.5f);
 // A passage that leaves the surveyed cells may open out beyond them.
 for(int k=0;k<nq;k++)if(mx(ab(queue[k].x),ab(queue[k].y))>=(deep?51:57))admit(queue[k].x+.5f,queue[k].y+.5f,2.5f);
 auto m=caveView::nearest(seat.x,seat.y);
 // Closer than this the mouth itself is among the openings above.
 const float gap=mx(ab(float(m.x-seat.x)),ab(float(m.y-seat.y)));
 if(m.any&&gap>50&&gap<400)admit(float(m.x-ox),float(m.y-oy),32);
}
// Does an edge of the grid cross a tile with a hole in or under it?
bool pierced(V a,V b){
 const float x=terrainOrigin.x,y=terrainOrigin.y,span=mx(ab(b.x-a.x),ab(b.y-a.y));
 const int n=1+int(span/16);
 for(int k=0;k<=n;k++)if(isBored(int(fl(x+mix(a.x,b.x,float(k)/n)))>>4,int(fl(y+mix(a.y,b.y,float(k)/n)))>>4))return true;
 return false;
}
void gather(int level){
 auto &q=kept[level];
 const float step=corner[level].z,slack=step*.08f;
 V moved={float(seat.x-q.x)+(seat.tail.x-q.tail.x),float(seat.y-q.y)+(seat.tail.y-q.tail.y),seat.z-q.z};
 if(q.valid&&q.made==drawnGround[level]&&q.east==seat.east&&dot(moved,moved)<slack*slack)return;
 q.x=seat.x;q.y=seat.y;q.z=seat.z;q.tail=seat.tail;q.east=seat.east;q.made=drawnGround[level];q.valid=true;q.size=0;
 if(step!=.5f*(1<<level))return;
 float now[bins];for(float &v:now)v=none;
 const float ex=float(seat.x-terrainOrigin.x)+seat.tail.x,ey=float(seat.y-terrainOrigin.y)+seat.tail.y;
 auto &net=lattice[level];auto &whole=plain[level];
 // The finer ring in the centre may lie off to one side. Its cells are no
 // ground of this ring and hide nothing, but they still need a direction.
 const V base=corner[level];
 auto node=[&](int i,int j){return V{base.x+i*step,base.y+j*step,net[j][i].z};};
 int held=0;float far=0;
 for(int k=level==firstRing?6:N/2+2;k<N;k+=2){
  const V lo=node(N-k,N-k),hi=node(N+k,N+k);
  // The eye has to be well inside the loop.
  const float inner=mn(mn(ex-lo.x,hi.x-ex)*seat.east,mn(ey-lo.y,hi.y-ey));
  if(inner<step)continue;
  float loop[bins];for(float &v:loop)v=1e9f;
  far=mx(mx(ex-lo.x,hi.x-ex)*seat.east,mx(ey-lo.y,hi.y-ey))+slack;
  // Turning by slack/inner moves a direction by at most this many slots.
  const float blur=slack/(inner-slack)*(bins/4);
  float a0=0,d0=0,z0=0;V p0={};
  for(int n=0;n<=8*k;n++){
   const int at=n==8*k?0:n,side=at/(2*k),t=at%(2*k);
   const int i=side==0?N-k+t:side==1?N+k:side==2?N+k-t:N-k;
   const int j=side==0?N-k:side==1?N-k+t:side==2?N+k:N+k-t;
   const V p=node(i,j);
   const float dx=(p.x-ex)*seat.east,dy=p.y-ey,d=root(dx*dx+dy*dy);
   const float a=around(dx,dy),z=p.z-seat.z-slack-.15f-.0004f*d;
   if(n){
    // The two cells that share this edge must both be plain ground.
    const int s=(n-1)/(2*k),u=s==0?i-1:i,v=s==1?j-1:j;
    const bool sound=s==0||s==2?whole[j][u]&&whole[j-1][u]:whole[v][i]&&whole[v][i-1];
    float slope=none;
    if(sound&&!(seat.holes&&step<=64&&pierced(p0,p))){
     const float low=mn(z,z0);
     // The nearest point of the edge may lie between its ends.
     const float near=(s==0||s==2?ab(dy):ab(dx))-slack;
     slope=low>0?low/(mx(d,d0)+slack):low/near;
    }
    float from=a0,to=a;
    if(to-from>bins/2)from+=bins;else if(from-to>bins/2)to+=bins;
    for(int b=int(mn(from,to)-blur+bins);b<=int(mx(from,to)+blur+bins);b++){float &v=loop[wrap(b)];v=mn(v,slope);}
   }
   a0=a;d0=d;z0=z;p0=p;
  }
  for(int b=0;b<bins;b++)now[b]=mx(now[b],loop[b]);
  if((++held%2==0||k+2>=N)&&q.size<sets){memcpy(q.line[q.size],now,sizeof now);q.reach[q.size++]=far;}
 }
}
void work(){
 ready=true;loops=0;
 daylight();
 if(chartEast!=seat.east)return;
 for(int level=mx(2,firstRing);level<10;level++){
  gather(level);
  auto &q=kept[level];
  for(int n=0;n<q.size&&loops<most;n++,loops++){
   // Far loops add to the near ones.
   if(!loops)memcpy(line[0],q.line[n],sizeof line[0]);
   else for(int b=0;b<bins;b++)line[loops][b]=mx(line[loops-1][b],q.line[n][b]);
   reach[loops]=loops?mx(reach[loops-1],q.reach[n]):q.reach[n];
  }
 }
}
// Is a thing entirely behind land or rock? It stands at (x,y) with nothing
// farther than r metres to the side and nothing above `top`. `outside` says
// that it is outdoors, and so never seen through the walls of a cave.
bool behind(double x,double y,float top,float r,bool outside){
 if(!seat.on||!enabled)return false;
 if(!ready)work();
 const float dx=(float(x-seat.x)-seat.tail.x)*seat.east,dy=float(y-seat.y)-seat.tail.y;
 const float d=root(dx*dx+dy*dy);
 ++asked;
 if(d<r*1.1f+12)return false;
 const float ahead=mx(ab(dx),ab(dy))-r;
 int k=loops-1;while(k>=0&&reach[k]>ahead)k--;
 const bool walls=seat.cave&&outside;
 if(k<0&&!walls)return false;
 const float rise=top-seat.z,slope=rise>0?rise/(d-r):rise/(d+r);
 const float s=r/d,c=root(1-s*s);
 const bool out=sweep(around(dx*c+dy*s,dy*c-dx*s),around(dx*c-dy*s,dy*c+dx*s),[&](int b){
  return (walls&&!open[b])||(k>=0&&line[k][b]>slope);
 });
 skipped+=out;
 return out;
}
// The same for a sphere in the moving part of a frame. Retained layers and
// shadows are drawn for more than this one eye, so they never ask.
bool sphere(V p,float r){
 if(!seat.on||guard>0||shadowPass||cachedGrove||completeRig||X!=seat.x||Y!=seat.y||Z!=seat.z)return false;
 r=1.5f*r+1;
 bool outside=false;
 if(seat.cave&&sq(p.x-X)+sq(p.y-Y)>sq(62+r))outside=p.z>strata::skin(p.x,p.y)-1;
 return behind(p.x,p.y,p.z+r,r,outside);
}
API(hidden) int hidden(double x,double y,float top,float r){return behind(x,y,top,r,true);}
// True while every direction in view ends on the rock around the eye.
API(walled) int walled(){
 if(!seat.on||!seat.cave||!enabled)return 0;
 if(!ready)work();
 const float level=root(sq(front.x)+sq(front.y)),least=level-ab(front.z)*viewScale;
 if(least<.3f){for(bool b:open)if(b)return 0;return 1;}
 // Twice the lens, for the roll of a landing and the corners of the view.
 const float wide=1.3f*(aspect+ab(right.z))/least,fx=front.x/level,fy=front.y/level;
 return sweep(around(fx+fy*wide,fy-fx*wide),around(fx-fy*wide,fy+fx*wide),[](int b){return !open[b];});
}
API(hideLand) int hideLand(int on){if(on>=0){enabled=on;if(!on)seat.on=false;}return enabled;}
// Asked and skipped since the frame began, for the diagnostics and tests.
API(hideCount) int hideCount(int which){return which==0?asked:which==1?skipped:which==2?loops:seat.cave;}
}
