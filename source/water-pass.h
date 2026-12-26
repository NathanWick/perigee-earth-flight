// Moving water used to rebuild the ground out to the horizon ten times a
// second, in a single frame. Resurvey its cached levels in short slices
// between frames instead, nearest band first. A finished band is redrawn
// only if its water moved far enough to see at that range. The solver, the
// collision queries and the metre waves near the player never wait for this.
namespace waterPass {
bool called;
// Smallest interval between surveys, and the change in level that is worth
// a redraw. A pixel spans about ten centimetres at 120 m and 40 at 480 m.
constexpr float visible[3]={0,.03f,.12f};
float interval(int id){return id==0?.096f:id==1?.3f:h<300?1.2f:.45f;}
struct Scope {bool local;U epoch,resets,rain;float left,right,bottom,top;};
Scope scopes[3];
void nextFrame(bool stream){
 bool next=called&&stream&&terrainBands::enabled&&!regolith::active&&!planet::id&&!inspectEdits;
 if(next&&!live)for(auto &b:band)b={b.pass+2,runoff::bedVersion()-1,-1e9f,0,0,0,false};
 if(next&&!live)for(auto &s:scopes)s.local=false;
 // Without a caller every consumer reads the water directly, as before.
 // Reject the retained bands once, since they may lag behind it.
 if(live&&!next){terrainBands::reset();batches::batch[batches::Land].valid=false;}
 live=next;called=false;
}
struct Watch {
 float depth,lift;
 void compare(Band &b,const runoff::Sample &now){
  if(depth==now.depth&&lift==now.lift)return;
  float move=mx(ab(now.lift-lift),ab(now.depth-depth));
  if((now.depth>.001f)!=(depth>.001f))move=mx(move,1);
  b.drift=mx(b.drift,move);
 }
};
// One cell of a ring. The finer rings own the hole in its centre.
int visit(int level,int cell){
 auto &b=band[bandOf(level)];
 const int side=2*N+1,i=cell%side-N,j=cell/side-N;
 const float step=.5f*(1<<level);
 const auto p=ringCentre(level);
 const int ox=evenCell(p.x,step)+i,oy=evenCell(p.y,step)+j;
 // Go two cells further in than the drawn edge. The finer ring reads these
 // samples too, and a change it met first would go unseen here.
 if(level>firstRing){
  const auto q=ringCentre(level-1);
  if(mx(ab(ox-evenCell(q.x,step/2)/2),ab(oy-evenCell(q.y,step/2)/2))<N/2-4)return 0;
 }
 int work=1;
 auto &v=sampleAt(level,ox,oy);
 // Leave rows that were never drawn to the next build.
 if(v.x==ox&&v.y==oy&&v.pass&&v.pass<b.pass){
  Watch was{v.water.depth,v.water.lift};
  fetch(level,ox,oy,step,v.until>=0);
  was.compare(b,v.water);
 }
 if(level<4||level>7||i==N||j==N||!bankMesh::riverCell((ox+.5f)*step,(oy+.5f)*step,step))return work;
 for(int y=0;y<step;y+=4)for(int x=0;x<step;x+=4){
  int u=int(ox*step)+x,w=int(oy*step)+y;
  if(bankMesh::riverWeight(u,w)<=0)continue;
  work++;
  bool found=false;float bed=0,z=0,cover=0;
  if(auto *a=bankMesh::known(u,w)){
   if(a->pass>=b.pass)continue;
   found=true;bed=a->bed;z=a->z;cover=a->cover;
  }
  auto *a=bankMesh::riverNode(u,w,level);
  if(!a)continue;
  float move=found&&a->bed==bed?mx(ab(a->z-z),ab(a->cover-cover)):1;
  b.drift=mx(b.drift,move);
 }
 return work;
}
void publish(int id){
 auto &b=band[id];
 b.drift=0;
 batches::batch[batches::Land].valid=false;
 if(id)terrainBands::kept[id-1].valid=false;
 if(id)terrainAhead::drop(id-1);
}
// Water that only moves between metre tiles, as in a ditch, cannot change a
// sample beyond them. Survey just that part instead of the whole view. The
// first pass after any wider event is still complete.
void narrow(Scope &s){
 namespace lake=runoff::river::lake;
 const bool local=!runoff::reach::count&&!lake::used&&!lake::previous&&!runoff::flood::used&&!regions::size&&!runoff::surge::active&&!runoff::boil::count;
 const bool partial=local&&s.local&&s.resets==runoff::resets&&s.rain==runoff::swell::stamp;
 const U since=s.epoch;
 s={local,runoff::epoch,runoff::resets,runoff::swell::stamp,-1e9f,1e9f,-1e9f,1e9f};
 if(!partial)return;
 s.left=s.bottom=1e9f;s.right=s.top=-1e9f;
 for(int i=0;i<runoff::tiles;i++){
  auto &a=runoff::tile[i];
  if(a.stamp<=since)continue;
  // Bank nodes and fractional samples read up to six metres away.
  s.left=mn(s.left,a.x*8-6);s.right=mx(s.right,a.x*8+14);
  s.bottom=mn(s.bottom,a.y*8-6);s.top=mx(s.top,a.y*8+14);
 }
}
// The next cell of this ring inside the scope, or `total` when none remain.
int advance(const Scope &s,int level,int cell,int total){
 if(s.left<-1e8f)return cell;
 const int side=2*N+1;
 const float step=.5f*(1<<level);
 const auto p=ringCentre(level);
 const float ox=evenCell(p.x,step),oy=evenCell(p.y,step);
 // Coarse cells own every bank node up to their next corner.
 const int l=mx(-N,fl(s.left/step-ox)-1),r=mn(N,fl(s.right/step-ox)+1);
 const int b=mx(-N,fl(s.bottom/step-oy)-1),t=mn(N,fl(s.top/step-oy)+1);
 int i=cell%side-N,j=cell/side-N;
 if(l>r||b>t)return total;
 if(j<b){j=b;i=l;}
 if(i<l)i=l;
 if(i>r){j++;i=l;}
 return j>t?total:(j+N)*side+i+N;
}
// Survey about `amount` samples. Returns zero once the bands are current.
API(waterSlice) int slice(int amount){
 called=true;
 if(!live)return 0;
 const U now=runoff::bedVersion();
 static int turn,beat;
 auto due=[&](int j){auto &b=band[j];return b.busy||(b.epoch!=now&&(T<b.started||T-b.started>=interval(j)));};
 // The near band gets most of the work whenever it is due, but every third
 // slice goes to the two farther ones, which take turns. On a slow computer the
 // near one is due again before it is done. If it always went first, a flood
 // would never show from a distance.
 int id=band[1].busy?1:band[2].busy?2:-1;
 for(int k=1;k<3&&id<0;k++)if(int j=1+(turn+k)%2;due(j))id=j;
 if(due(0)&&(id<0||++beat%3))id=0;
 if(id<0)return 0;
 auto &b=band[id];
 const int first=mx(firstRing,id==0?0:id==1?4:6),last=id==0?4:id==1?6:11;
 if(!b.busy){
  if(id)turn++;
  b.busy=true;b.pass++;b.epoch=now;b.started=T;b.level=first;b.cursor=0;
  auto &s=scopes[id];
  narrow(s);
  // A ditch in the near band is redrawn after any change, and that draw
  // can read the few moving tiles itself. A survey would only repeat it.
  if(id==0&&s.left>-1e8f){
   b.busy=false;b.pass++;
   if(s.left<=s.right)publish(0);
   return 1;
  }
 }
 const int total=(2*N+1)*(2*N+1);
 surveying=true;
 for(b.level=mx(b.level,first);b.level<last&&amount>0;)
  if((b.cursor=advance(scopes[id],b.level,b.cursor,total))<total)amount-=visit(b.level,b.cursor++);
  else{b.level++;b.cursor=0;}
 surveying=false;
 if(b.level<last)return 1;
 b.busy=false;
 // Settled water always gets a final exact draw.
 if(b.drift>visible[id]||(b.drift>0&&b.epoch==runoff::bedVersion()))publish(id);
 return 1;
}
}
