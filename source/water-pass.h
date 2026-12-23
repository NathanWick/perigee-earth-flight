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
void nextFrame(bool stream){
 bool next=called&&stream&&terrainBands::enabled&&!regolith::active&&!planet::id&&!inspectEdits;
 if(next&&!live)for(auto &b:band)b={b.pass+2,runoff::bedVersion()-1,-1e9f,0,0,0,false};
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
 if(level>firstRing&&mx(ab(i),ab(j))<N/2-2)return 0;
 const float step=.5f*(1<<level);
 const int ox=2*int(__builtin_floor((double(X)+cameraTail.x)/(2*step)))+i;
 const int oy=2*int(__builtin_floor((double(Y)+cameraTail.y)/(2*step)))+j;
 int work=1;
 auto &v=samples[level][U(oy+64000000)%76][U(ox+64000000)%76];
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
 if(id==2)terrainAhead::drop();
}
// Survey about `amount` samples. Returns zero once the bands are current.
API(waterSlice) int slice(int amount){
 called=true;
 if(!live)return 0;
 const U now=runoff::bedVersion();
 static int turn;
 int id=-1;
 for(int k=0;k<3;k++)if(band[k].busy)id=k;
 // The near band goes first whenever it is due. The others take turns.
 if(id<0)for(int k=0;k<3&&id<0;k++){
  int j=k?1+(turn+k)%2:0;auto &b=band[j];
  if(b.epoch!=now&&(T<b.started||T-b.started>=interval(j)))id=j;
 }
 if(id<0)return 0;
 auto &b=band[id];
 const int first=mx(firstRing,id==0?0:id==1?4:6),last=id==0?4:id==1?6:11;
 if(!b.busy){
  if(id)turn++;
  b.busy=true;b.pass++;b.epoch=now;b.started=T;b.level=first;b.cursor=0;
 }
 const int total=(2*N+1)*(2*N+1);
 surveying=true;
 for(b.level=mx(b.level,first);b.level<last&&amount>0;)
  if(b.cursor<total)amount-=visit(b.level,b.cursor++);
  else{b.level++;b.cursor=0;}
 surveying=false;
 if(b.level<last)return 1;
 b.busy=false;
 // Settled water always gets a final exact draw.
 if(b.drift>visible[id]||(b.drift>0&&b.epoch==runoff::bedVersion()))publish(id);
 return 1;
}
}
