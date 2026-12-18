// A metre grid exists only near soil edits. Unedited rivers and lakes
// supply water. Replaying the soil journal reconstructs the same flood.
namespace runoff {
constexpr int N=2048;
constexpr float dry=-50000;
struct Tile{int x,y,next;bool dirty,seen,wet;};
struct Node{float z,depth,bed,spill,head;int slot;};
Tile tile[N];Node cells[N*64];
int table[4096],tiles,queue[N],heap[N*64+1],len;
bool pending,busy;
void reset(){
 if(tiles)memset(table,0,sizeof table);
 tiles=0;pending=false;
}
int get(int i,int j,bool add=false){
 int &p=table[seed(i,j)&4095];
 for(int k=p;k;k=tile[k-1].next){
  auto &t=tile[k-1];if(t.x==i&&t.y==j)return k-1;
 }
 if(!add||tiles==N)return -1;
 int id=tiles++;tile[id]={i,j,p,true,false,false};p=id+1;
 for(int a=0;a<64;a++)cells[id*64+a].depth=-1;
 return id;
}
void changed(int x,int y,int r){
 pending=true;
 for(int j=(y-r-5)>>3;j<=(y+r+5)>>3;j++)
  for(int i=(x-r-5)>>3;i<=(x+r+5)>>3;i++){
   int b=get(i,j,true);if(b>=0)tile[b].dirty=true;
  }
}
int index(int x,int y){
 int k=get(x>>3,y>>3);return k<0?-1:k*64+(y&7)*8+(x&7);
}
void touch(int x,int y){
 if(tiles&&index(x,y)>=0)changed(x,y,1);
}
constexpr int dx[]={1,-1,0,0},dy[]={0,0,1,-1};
int neighbour(int i,int j){
 int x=(i&7)+dx[j],y=((i>>3)&7)+dy[j];
 if(U(x)<8&&U(y)<8)return (i&~63)+y*8+x;
 auto &t=tile[i>>6];return index(t.x*8+x,t.y*8+y);
}
// One indexed heap for both the ascending spill pass and descending
// hydraulic head. Slots are zero when unvisited and negative when settled.
float key(int i,bool high){return high?-cells[i].head:cells[i].spill;}
void put(int i,bool high){
 int k=cells[i].slot;if(!k)k=++len;
 while(k>1&&key(i,high)<key(heap[k/2],high)){
  heap[k]=heap[k/2];cells[heap[k]].slot=k;k/=2;
 }
 heap[k]=i;cells[i].slot=k;
}
int pop(bool high){
 int out=heap[1],p=heap[len--];cells[out].slot=-1;
 if(len){
  int k=1;
  while(2*k<=len){
   int j=2*k;if(j<len&&key(heap[j+1],high)<key(heap[j],high))++j;
   if(key(heap[j],high)>=key(p,high))break;
   heap[k]=heap[j];cells[heap[k]].slot=k;k=j;
  }
  heap[k]=p;cells[p].slot=k;
 }
 return out;
}
void refresh(int id){
 auto &t=tile[id];t.dirty=false;t.wet=false;
 for(int a=0;a<64;a++){
  int x=t.x*8+(a&7),y=t.y*8+(a>>3);Node &n=cells[id*64+a];
  if(n.depth<0){
   float soil=land(x,y);
   n.depth=basinDepth(x,y,bankMeter(x,y,soil),soil<.12f);
   n.z=baseTerrain(x,y);
  }
  n.bed=n.z+sculpt::offset(x,y)-n.depth;
  if(auto b=lookup(x,y))n.bed=mx(n.bed,b->top);
  if(strata::cut(x,y))n.bed=mn(n.bed,strata::ground(x,y));
  if(n.depth>.001f)t.wet=true;
 }
}
void solve(int first){
 int size=1;queue[0]=first;tile[first].seen=true;bool supplied=false;
 for(int q=0;q<size;q++){
  int id=queue[q];auto &t=tile[id];
  if(t.dirty)refresh(id);
  supplied|=t.wet;
  for(int j=0;j<4;j++){
   int a=get(t.x+dx[j],t.y+dy[j]);
   if(a>=0&&!tile[a].seen){tile[a].seen=true;queue[size++]=a;}
  }
 }
 len=0;
 for(int q=0;q<size;q++)for(int j=0;j<64;j++){
  int i=queue[q]*64+j;auto &n=cells[i];n.head=dry;n.slot=0;n.spill=-dry;
  if(!supplied)continue;
  // Priority flood from the exterior. The first path to reach a
  // depression gives its lowest escape saddle, including new outlets.
  if((i&7)==0||(i&7)==7||(i&56)==0||(i&56)==56)
   for(int a=0;a<4;a++)if(neighbour(i,a)<0){n.spill=n.bed;put(i,false);break;}
 }
 if(!supplied)return;
 while(len){
  int i=pop(false);
  for(int j=0;j<4;j++){
   int id=neighbour(i,j);if(id<0)continue;
   Node &n=cells[id];if(n.slot)continue;
   n.spill=mx(n.bed,cells[i].spill);put(id,false);
  }
 }
 // Supply must be connected to a wetted bed. Below-sea-level pits
 // isolated by dry ridges cannot produce water.
 for(int q=0;q<size;q++)for(int j=0;j<64;j++){
  int i=queue[q]*64+j;auto &n=cells[i];n.slot=0;
  if(n.depth>.001f&&n.z>n.bed+.001f){n.head=n.z;put(i,true);}
 }
 while(len){
  int i=pop(true);auto &p=cells[i];
  int around[4];float grade=0;
  for(int j=0;j<4;j++){
   int a=around[j]=neighbour(i,j);
   if(a>=0)grade=mx(grade,p.spill-cells[a].spill);
  }
  for(int j=0;j<4;j++){
   int a=around[j];if(a<0)continue;
   auto &n=cells[a];if(n.slot<0||n.bed>=p.head-.012f||n.depth>.001f)continue;
   // Prefer steeper exits, keep pools level, limit flow depth on slopes.
   float drop=mx(0,p.spill-n.spill),loss=mn(.38f,.34f*mx(0,grade-drop));
   float h=mn(p.head-loss,n.spill+.17f+mn(.23f,.3f*drop));
   if(h<=n.bed+.012f||h<=n.head)continue;
   n.head=h;put(a,true);
  }
 }
}
void update(){
 if(!pending||busy)return;
 busy=true;pending=false;
 for(int i=0;i<tiles;i++)tile[i].seen=false;
 for(int i=0;i<tiles;i++)if(tile[i].dirty&&!tile[i].seen)solve(i);
 busy=false;
}
// Estimate the current on a wet surface from the downhill differences
// between its connected neighbours. The pool itself remains level.
V current(int x,int y){
 int i=index(x,y);if(i<0||busy)return {};
 update();auto &n=cells[i];
 if(n.head<=n.bed+.012f)return {};
 V d={};
 for(int k=0;k<4;k++){
  int a=neighbour(i,k);if(a<0)continue;
  auto &b=cells[a];if(b.head<=b.bed+.012f)continue;
  float drop=mx(0,n.head-b.head);
  d.x+=dx[k]*drop;d.y+=dy[k]*drop;
 }
 float slope=root(dot(d,d));
 return slope>.00001f?d*(mn(3,root(19.62f*slope))/slope):V{};
}
API(flowEast) float east(int x,int y){return current(x,y).x;}
API(flowNorth) float north(int x,int y){return current(x,y).y;}
struct Sample{float depth,lift;};
Sample point(int x,int y){
 int a=index(x,y);
 if(a<0)return {-1,0};
 auto &n=cells[a];float d=mx(0,n.head-n.bed);
 return {d,d-n.depth};
}
Sample sample(float x,float y){
 if(!tiles||busy)return {-1,0};
 int i=fl(x),j=fl(y);
 if(index(i,j)<0)return {-1,0};
 update();Sample a=point(i,j);
 if(x==i&&y==j)return a;
 Sample b=point(i+1,j),c=point(i,j+1),d=point(i+1,j+1);
 if(b.depth<0||c.depth<0||d.depth<0)return {-1,0};
 float u=x-i,v=y-j;
 return {mix(mix(a.depth,b.depth,u),mix(c.depth,d.depth,u),v),
         mix(mix(a.lift,b.lift,u),mix(c.lift,d.lift,u),v)};
}
API(flowTiles) int flowTiles(){return tiles;}
API(flowSpill) float flowSpill(int x,int y){update();int a=index(x,y);return a<0?dry:cells[a].spill;}
}
API(terrainLevel) float freeSurface(float x,float y){
 return terrainZ(x,y)+runoff::sample(x,y).lift;
}
API(shoreDistance) float wetEdge(float x,float y){
 float d=shoreDistance(x,y);
 auto f=runoff::sample(x,y);
 if(f.depth<0)return d;
 return f.depth>.001f?mn(d,-mx(.5f,f.depth*3)):mx(.5f,d);
}
