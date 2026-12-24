// Underground hydraulics use the same metre cells and time step as the
// surface. Separate air spans at one (x,y) are separate hydraulic cells.
// Only disturbed water needs a record alongside the excavation journal.
namespace runoff {namespace passage {
constexpr int capacity=32768,mask=capacity-1;
constexpr float absent=-1.e7f;
struct Layer{
 Node n;
 float roof,source,extra,delta,scanned,remaining,rate;
 int x,y,link;
 bool edited,external,inlet;
 float natural,stage,mouth;int gate,route; // mouth: the open water last seen above it
 float deep; // Water that the unbroken brook carries here.
 bool stream,regulated,basin,listed;
 bool apart; // A metre of the brook that no cut touches.
};
bool untouched(const Layer &a){return a.apart&&!a.regulated&&a.extra<.0001f&&a.n.level==a.source&&a.n.head==a.source;}
struct Saved {int x,y,link;float bed,roof,line,front,extra,remaining,rate;bool basin;};
struct Change {int x,y,low,high;};
Layer layer[capacity];
Saved old[capacity];
Change changes[8192];
int head[capacity],priorHead[capacity],pendingCells[capacity],movingCells[capacity];
int size,alterations,front,tail,inFlight,saved;
bool finite;
int quiet;
// Sparse finite-water frontier. Only donors, receivers and their wet
// neighbours need another pressure check. Keep the dry addresses in
// the layer map so a later cut cannot refill a drained basin.
int wetCells[capacity],wetCount,interfaces[capacity],interfaceCount;
int mouths[capacity],mouthCount;
void wake(Layer &a){
 if(a.listed)return;
 a.listed=true;wetCells[wetCount++]=int(&a-layer);
}
void wakeAround(Layer &a);
WaterBounds footprintArea;
bool touchesSurface;
U stamp,waterStamp;
// Rebuilding walks every dug cell in the world. A slowly rising basin moves
// the level at the mouth of a shaft on every tick, so during play the network
// follows it in steps: sooner for a small network in view, later for a large
// or distant one. Experiments and tests, which never ask, follow every tick.
bool relaxed;
int frame,scanAt,buildAt,builds;
API(channelBuilds) int buildCount(){return builds;}
constexpr int scanEvery=8;
void reset(){
 memset(head,0,sizeof head);
 wetCount=interfaceCount=mouthCount=0;
 finite=false;size=alterations=front=tail=inFlight=0;stamp=0;footprintArea={};touchesSurface=false;
}
void altered(int x,int y,int z){
 // Keep one seed for each affected voxel column. The solid cells themselves
 // remain authoritative, including edits that remove a previous plug.
 for(int i=alterations-1;i>=0;i--)if(changes[i].x==x&&changes[i].y==y){
  auto &v=changes[i];if(z<v.low)v.low=z;if(z>v.high)v.high=z;
  return;
 }
 if(alterations==8192){limited=true;return;}
 changes[alterations++]={x,y,z,z};
}
int bucket(int x,int y){return seed(x,y)&mask;}
float mouth=absent;
template<class F>void each(int x,int y,F fn){
 if(!size)return;
 for(int k=head[bucket(x,y)];k;k=layer[k-1].link){
  Layer &a=layer[k-1];
  if(a.x==x&&a.y==y)fn(a);
 }
}
void wakeAround(Layer &a){
 wake(a);
 for(int k=0;k<4;k++)each(a.x+dx[k],a.y+dy[k],[](Layer &b){
  if(b.extra>.000001f)wake(b);
 });
}
bool snapshot(){
 saved=size;
 if(!size)return false;
 memset(priorHead,0,sizeof priorHead);
 for(int i=0;i<size;i++){
  auto &a=layer[i];auto &n=a.n;
  int &b=priorHead[bucket(a.x,a.y)];
  old[i]={a.x,a.y,b,n.bed,a.roof,n.level,n.front,a.extra,a.remaining,a.rate,a.basin};b=i+1;
 }
 return true;
}
void inherit(Layer &a){
 auto &n=a.n;
 for(int k=priorHead[bucket(a.x,a.y)];k;k=old[k-1].link){
  auto &p=old[k-1];
  if(p.x!=a.x||p.y!=a.y||p.roof<=n.bed||a.roof<=p.bed)continue;
  // The snapshot's dose is assigned once in rebuild, including when a
  // partition splits a column. A drained pool is a real state too.
  if(p.basin)a.extra=0;
  // Lowering a dry floor creates no water. Raising it displaces water.
  if(a.basin)return;
  if(a.stream)n.level=mx(n.bed,mn(p.line,a.roof-.015f));
  else if(p.line>p.bed+.0001f)n.level=mx(n.level,mn(p.line,a.roof-.015f));
  if(ab(n.bed-p.bed)<.002f)n.front=p.front;
 }
}
void queueCell(Layer &a){
 if(a.n.slot)return;
 a.n.slot=1;pendingCells[(tail++)&mask]=int(&a-layer);
}
void add(int x,int y,float bed,float roof,float source,bool edited,bool external,bool remember,bool stream=false,float natural=absent,float reserve=-1,float deep=0){
 if(size==capacity){limited=true;return;}
 int &b=head[bucket(x,y)];
 for(int k=b;k;k=layer[k-1].link){
  auto &a=layer[k-1];
  if(a.x==x&&a.y==y&&a.n.bed==bed&&a.roof==roof)return;
 }
 Layer &a=layer[size++];
 a={};a.x=x;a.y=y;a.link=b;b=size;a.roof=roof;a.scanned=absent;
 a.edited=edited;a.external=external;a.stream=stream;a.natural=natural;a.deep=deep;a.gate=-1;a.mouth=mouth;
 auto &n=a.n;
 n.bed=bed;n.level=n.head=bed;
 a.source=source>bed+.002f?mn(source,roof-.015f):absent;
 if(a.source>bed)n.level=n.head=a.source;
 if(reserve>=0){
  a.basin=true;a.extra=reserve;finite=true;quiet=0;
 }
 if(remember)inherit(a);
 if(a.extra>0)wake(a);
 if(a.source>bed)queueCell(a);
}
// The same column is often visited from all four neighbours, and again when the
// water is drawn. Reuse only its solid spans. Live heads are read elsewhere.
const strata::Column &columnAt(int x,int y,int band){
 struct ColumnSample{int x,y,k;U rev;strata::Column c;};
 static ColumnSample cache[16384];
 auto &p=cache[seed(x,y)&16383];
 U rev=bedCache::at(x,y);
 if(p.rev!=rev||p.x!=x||p.y!=y||p.k!=band)p={x,y,band,rev,strata::section(x,y,band)};
 return p.c;
}
// Add only the air intervals intersecting a passage. Overlapping projected
// footprints alone cannot wet a tunnel on the other side of a stone roof.
void gather(int x,int y,float low,float high,bool remember,bool anchor=false){
 int band=strata::band(low);
 const auto &c=columnAt(x,y,band);
 auto *voxel=lookup(x,y);
 bool dug=strata::cut(x,y)||voxel;
 auto visit=[&](float bed,float roof){
  if(roof<=low+.005f||bed>=high-.005f||roof-bed<.025f)return;
  bool sky=roof>=strata::sky;
  bool native=!c.still&&c.water>0&&c.line>bed+.002f&&c.line<roof;
  // A still basin starts with exactly the volume above its original
  // bed. Removing rock below it creates space, never a water source.
  float reserve=c.still&&c.water>0&&c.line>bed&&c.line<roof?
    mx(0,c.line-c.originalBed):-1;
  float source=native?c.line:absent;
  bool external=false;
  mouth=absent;
  if(sky){
   float u=x+.5f,v=y+.5f;

   // Surface rivers, ponds, backwaters, sea and floodwater can enter
   // open shafts. Never project them through a closed ceiling.
   // A finite pour exchanges volume at this opening separately.
   // Only a sustained source can feed the steady-state head field.
   auto surface=baseline(u,v);
   if(surface.depth>.005f){
    float top=terrainZ(u,v)+surface.lift;
    if(top>bed+.005f){source=mx(source,top);mouth=top;external=true;}
   }
   if(!dug&&!c.breach&&!native&&!external&&reserve<0)return;
   if(!c.breach&&!native&&!external&&reserve<0&&bed>=c.skin-.04f)return;
  }
  if(!anchor&&bed>=high-.012f)return;
  bool stream=c.stream>.01f&&c.water>0&&c.line<roof&&c.line>bed-5&&!external;
  add(x,y,bed,roof,source,dug,external,remember,stream,c.line,reserve,stream?mx(0,c.line-c.originalBed):0);
 };
 if(voxel){
  float floor=voxel->base-LOW;
  for(int k=voxel->base-LOW;k<voxel->top;k++){
   int mat=voxel->get(k);if(!mat)continue;
   float bottom=k+bottomAt(mat,.5f,.5f),top=k+topAt(mat,.5f,.5f);
   if(bottom>floor+.025f)visit(floor,bottom);
   floor=mx(floor,top);
  }
  visit(floor,strata::sky);
 }else for(int i=0;i<c.n;i++)visit(c.air[i].lo,c.air[i].hi);
}
float sharedTop(const Layer &a,const Layer &b,float line){
 float h=mn(line,mn(a.roof,b.roof)-.015f);
 return h>mx(a.n.bed,b.n.bed)+.012f?h:absent;
}
#include "spring.h"
void schedule(){
 inFlight=0;
 for(int i=0;i<size;i++){
  auto &n=layer[i].n;
  if(!live||(ab(n.head-n.level)<.0005f&&!springs::waiting(layer[i]))){n.level=n.head;n.front=0;}
  else movingCells[inFlight++]=i;
 }
}
U marked[capacity],generation; // Visited cells, for any walk.
// Seed from intact water-bearing rock, then walk the connected void,
// including unedited side chambers below the new spill level. A brook can
// fill a small chamber to its own level. It cannot raise a whole hall, so
// give up once the water has left the cut and run far across the cave floor.
constexpr int seepage=600;
bool spread(bool remember){
 int natural=0;
 while(front<tail){
  auto &a=layer[pendingCells[(front++)&mask]];
  auto &p=a.n;p.slot=0;
  for(int k=0;k<4;k++){
   int x=a.x+dx[k],y=a.y+dy[k];
   if(!a.regulated&&(a.source<=p.bed||a.edited))gather(x,y,p.bed,p.head,remember);
   each(x,y,[&](Layer &b){
    auto &n=b.n;
    // A managed reach already includes its banks and lowest spillway.
    // Do not turn every edge into another infinite source at crest height.
    if(b.basin||(a.regulated&&!b.edited)||b.regulated||b.source>n.bed)return;
    float h=sharedTop(a,b,p.head);
    if(h<=n.head+.001f)return;
    if(!b.edited&&b.roof<strata::sky&&n.head<=n.bed)natural++;
    n.head=h;queueCell(b);
   });
  }
  if(natural>seepage)return false;
 }
 return true;
}
// The bed under this part of a brook has been dug away. A natural channel
// is never this deep, so its water falls instead of hanging at the old line.
bool undercut(const Layer &a){return a.stream&&a.edited&&!a.regulated&&a.n.bed<a.natural-1.3f;}
// Find the brook that still has an unbroken bed up to its spring. The rest
// runs dry unless the pit fills up and spills into it.
void divide(){
 const U kept=generation+=2,seen=kept-1;
 auto *cells=springs::members;
 for(int i=0;i<size;i++){
  if(!undercut(layer[i])||marked[i]>=seen)continue;
  int n=1,spring=i;cells[0]=i;marked[i]=seen;
  for(int j=0;j<n;j++){
   auto &a=layer[cells[j]];
   if(!undercut(a)&&a.natural>layer[spring].natural)spring=cells[j];
   springs::neighbours(a,[&](Layer &b){
    int k=int(&b-layer);
    if(!b.stream||b.regulated||marked[k]>=seen)return;
    marked[k]=seen;cells[n++]=k;
   });
  }
  for(int j=0;j<n;j++){
   auto &a=layer[cells[j]];
   a.n.head=a.n.bed;
  }
  if(undercut(layer[spring]))continue;
  auto *fed=springs::wave;
  fed[0]=spring;marked[spring]=kept;n=1;
  for(int j=0;j<n;j++){
   auto &a=layer[fed[j]];a.n.head=mx(a.n.bed,a.source);
   springs::neighbours(a,[&](Layer &b){
    int k=int(&b-layer);
    if(!b.stream||undercut(b)||marked[k]!=seen)return;
    marked[k]=kept;fed[n++]=k;
   });
  }
 }
}
// Where the brook goes once it has left its bed. Search outward from the foot
// of the fall, lowest ground first. Whatever lies below the first way out is a
// pit and fills to that rim. From there on the water takes one narrow course,
// and starts again at the next lower ground, over the cut and the cave floor
// alike. It joins any water it meets, and soaks away after `course` metres.
namespace descent {
constexpr int course=48,hollow=250;
int heap[capacity],waiting,order;
U owner[capacity],runs; // This course may cross its own water, and only that.
// A lake keeps its own stock of water. A pit beside it can fill to its line.
float surface(const Layer &a){return a.basin?mx(a.n.bed,a.natural):a.n.bed;}
bool before(int a,int b){
 float p=surface(layer[a]),q=surface(layer[b]);
 return p<q||(p==q&&layer[a].n.next<layer[b].n.next);
}
void push(int i){
 auto &a=layer[i]; // Level ground: wander a little, but keep the nearest first.
 a.n.next=order++ +(a.edited?0:6*noise(a.x*.31f,a.y*.31f));
 int k=waiting++;
 while(k&&before(i,heap[(k-1)/2])){heap[k]=heap[(k-1)/2];k=(k-1)/2;}
 heap[k]=i;
}
int pop(){
 int top=heap[0],last=heap[--waiting],k=0;
 for(int c;(c=2*k+1)<waiting;k=c){
  if(c+1<waiting&&before(heap[c+1],heap[c]))c++;
  if(!before(heap[c],last))break;
  heap[k]=heap[c];
 }
 heap[k]=last;return top;
}
bool wet(const Layer &a){return a.basin||a.n.head>a.n.bed+.001f;}
void wetten(Layer &a,float line){
 line=mn(line,a.roof-.015f);
 if(line<=mx(a.n.head,a.n.bed+.012f))return;
 a.n.head=line;queueCell(a);
}
void run(int at,float feed,bool remember){
 int *seen=springs::members,*from=springs::parent,gone=0;
 const U self=++runs;
 auto met=[&](Layer &a){return wet(a)&&owner[&a-layer]!=self;};
 // Water never stands higher than what feeds it.
 auto claim=[&](Layer &a,float line){if(!met(a)){owner[&a-layer]=self;wetten(a,mn(line,feed));}};
 while(true){
  const U mark=++generation;
  waiting=order=0;push(at);marked[at]=mark;from[at]=-1;
  float line=layer[at].n.bed,rim=absent;
  int n=0,wild=0,exit=-1;
  while(waiting){
   int i=pop();auto &a=layer[i];
   if(n&&(met(a)||a.n.bed<line-.02f)){
    if(a.basin)line=mx(line,surface(a));
    exit=i;break;
   }
   if(a.n.bed>feed-.02f)break;
   line=mx(line,a.n.bed);seen[n++]=i;
   if(!a.edited){
    if(rim==absent)rim=line;
    if(++wild>hollow)break;
   }
   for(int k=0;k<4;k++)gather(a.x+dx[k],a.y+dy[k],a.n.bed,a.n.bed+.4f,remember);
   springs::neighbours(a,[&](Layer &b){
    int k=int(&b-layer);
    if(marked[k]==mark||b.regulated||b.roof>=strata::sky)return;
    marked[k]=mark;from[k]=i;push(k);
   });
  }
  const bool lost=exit<0&&wild>hollow;
  const float film=.03f+.09f*mx(0,1-float(gone)/course);
  float level=exit>=0?line+film:lost?rim+film:mn(feed,line+film);
  if(exit<0&&!lost&&n&&waiting)level=feed; // The pit holds all of it.
  if(lost&&!layer[at].edited){
   // The floor of a wide hollow: gravel takes what arrives, a puddle stays.
   level=layer[at].n.bed+.2f;
   for(int j=0;j<n;j++)if(layer[seen[j]].n.bed<level-.012f)claim(layer[seen[j]],level);
   return;
  }
  bool pit=false;
  for(int j=0;j<n;j++)pit|=layer[seen[j]].n.bed<(lost?rim:line)-.02f;
  if(exit<0&&!lost)pit=true;
  if(pit)for(int j=0;j<n;j++)if(layer[seen[j]].n.bed<level-.012f)claim(layer[seen[j]],level);
  if(exit<0&&!lost)return;
  int end=lost?seen[n-1]:exit;
  const bool arrived=!lost&&met(layer[end]);
  float crest=absent;
  for(int i=end;i>=0;i=from[i]){
   auto &a=layer[i];
   crest=mx(crest,a.n.bed);
   if(!a.edited)gone++;
   if(i==end&&arrived)continue;
   claim(a,crest+film);
   if(gone<course-10)springs::neighbours(a,[&](Layer &b){
    if(!wet(b)&&!b.regulated&&b.roof<strata::sky&&ab(b.n.bed-a.n.bed)<.07f)claim(b,crest+film);
   });
  }
  if(arrived||lost||gone>=course||(layer[end].stream&&!layer[end].edited))return;
  at=end;feed=layer[end].n.head;
 }
}
}
// The brook leaves its bed through the cut. `divide` decides which part of it
// is still fed, and every fed cell beside lower dug ground spills there.
void contain(bool remember){
 auto native=[](const Layer &a){return a.source>a.n.bed&&!undercut(a);};
 while(front<tail)layer[pendingCells[(front++)&mask]].n.slot=0;
 front=tail=0;
 for(int i=0;i<size;i++){
  auto &a=layer[i];
  if(!a.basin&&!a.regulated&&a.source<=a.n.bed)a.n.head=a.n.bed;
 }
 divide();
 for(int i=0;i<size;i++){
  auto &a=layer[i];
  // The water falls with the bed. It never hangs as a pillar at the old line.
  if(undercut(a))a.n.level=mn(a.n.level,a.n.bed+a.deep);
  if(descent::wet(a)&&!a.basin)queueCell(a);
 }
 while(front<tail){
  auto &a=layer[pendingCells[(front++)&mask]];a.n.slot=0;
  const bool brook=native(a)||a.regulated;
  springs::neighbours(a,[&](Layer &b){
   if(b.basin||b.regulated||descent::wet(b))return;
   if(b.stream&&native(b)){
    // Water that runs into the lower brook feeds it again.
    if(!brook||a.n.head>=mn(b.source,b.natural)-.02f)descent::wetten(b,b.source);
   }else if(brook&&b.edited&&b.roof<strata::sky&&sharedTop(a,b,a.n.head)>absent)
    descent::run(int(&b-layer),a.n.head,remember);
  });
 }
}
void rebuild(bool remember){
 ++builds;
 wetCount=interfaceCount=mouthCount=0;
 size=front=tail=0;touchesSurface=false;footprintArea={};
 finite=false;quiet=0;
 memset(head,0,sizeof head);
 auto seedLayer=[&](int x,int y,float lo,float hi){
  gather(x,y,lo,hi,remember,true);
  for(int k=0;k<4;k++)gather(x+dx[k],y+dy[k],lo,hi,remember,true);
 };
 for(int i=0;i<strata::active;i++){
  auto &d=strata::digs[i];
  for(int j=0;j<d.deposits;j++)seedLayer(d.x,d.y,d.soil[j].lo-.4f,d.soil[j].hi+1);
  for(int j=0;j<d.n;j++)seedLayer(d.x,d.y,d.gaps[j].lo,d.gaps[j].hi);
 }
 for(int i=0;i<alterations;i++){
  auto &v=changes[i];
  seedLayer(v.x,v.y,v.low-1,v.high+2);
 }
 // Preserve finite water during unrelated edits and journal replay.
 // A new partition receives the volume once, on the lowest open side.
 if(remember)for(int i=0;i<saved;i++){
  auto &p=old[i];if(!p.basin&&p.extra<=0&&p.remaining<=0)continue;
  gather(p.x,p.y,p.bed,p.roof,true,true);
  Layer *destination=nullptr;
  each(p.x,p.y,[&](Layer &a){
   if(a.roof>p.bed&&a.n.bed<p.roof&&(!destination||a.n.bed<destination->n.bed))destination=&a;
  });
  if(destination){
   destination->extra+=p.extra;destination->remaining+=p.remaining;
   destination->basin|=p.basin;
   destination->rate+=p.rate;finite=true;
   wake(*destination);
  }else flood::escaped+=p.extra+p.remaining;
 }
 springs::solve(remember);
 // Discover only the lake touched by this edit. Unmodified lakes cost
 // no physics cells. Seed its wet neighbours before computing any flux.
 for(int i=0;i<size;i++){
  auto &a=layer[i];if(!a.basin)continue;
  for(int k=0;k<4;k++)gather(a.x+dx[k],a.y+dy[k],a.natural-.01f,a.natural+.02f,remember,true);
 }
 if(!spread(remember))contain(remember);
 // The surface solver already owns all open-air cuts (including blast
 // craters). Only exchange across an opening into a roofed neighbour.
 touchesSurface=false;
 for(int i=0;i<size;i++){
  auto &a=layer[i];
  if(a.stream){
   bool mouth=false;
   springs::neighbours(a,[&](Layer &b){if(b.basin&&b.natural<=a.natural)mouth=true;});
   if(mouth)mouths[mouthCount++]=i;
  }
  if(a.roof<strata::sky)continue;
  for(int k=0;k<4;k++)each(a.x+dx[k],a.y+dy[k],[&](Layer &b){
   if(b.roof<strata::sky&&b.roof>mx(a.n.bed,b.n.bed)+.015f)a.inlet=true;
  });
  if(a.inlet)interfaces[interfaceCount++]=i;
  touchesSurface|=a.inlet;
 }
 for(int i=0;i<size;i++){
  auto &a=layer[i];if(!a.stream||a.edited||a.external||a.source<=a.n.bed)continue;
  a.apart=true;
  for(int k=0;k<4;k++)each(a.x+dx[k],a.y+dy[k],[&](Layer &b){if(b.edited)a.apart=false;});
 }
 schedule();stamp=revision;waterStamp=epoch;
}
void refresh(){
 if(stamp==revision&&(!touchesSurface||waterStamp==epoch))return;
 if(!strata::active&&!alterations&&!finite){stamp=revision;return;}
 // A distant soil edit cannot alter the topology of these spans.
 // A travelling wave can still change a connected shaft, so check the
 // open interfaces independently of the brush address.
 if(bedCache::allLocal(stamp,[](bedCache::Stroke s){
     return s.soil&&!footprintArea.overlaps(s.x,s.y,s.r);
    })){
  stamp=revision;
  if(!touchesSurface||waterStamp==epoch)return;
  if(relaxed&&frame<scanAt)return;
  scanAt=frame+scanEvery;
  bool changed=false,seen=false;
  for(int i=0;i<size&&!(changed&&(seen||!relaxed));i++){
   auto &a=layer[i];
   if(a.roof<strata::sky)continue;
   float x=a.x+.5f,y=a.y+.5f;
   auto f=baseline(x,y);
   float stage=f.depth>.005f?terrainZ(x,y)+f.lift:absent;
   bool open=stage>a.n.bed+.005f;
   if(open==a.external&&(!open||a.mouth==stage))continue;
   changed=true;
   seen|=observer.r>=0&&ab(x-observer.x)<=observer.r&&ab(y-observer.y)<=observer.r;
  }
  if(!changed){waterStamp=epoch;return;}
  if(relaxed&&frame<buildAt+(seen?0:4*size/40))return;
  buildAt=frame+30+size/40;
 }
 rebuild(snapshot());
}
void restore(){rebuild(true);}
void settle(){schedule();}
// Finite releases use the surface flood solver's flux, on the same
// layered graph as channel flow. Do not turn a poured bucket into a spring.
float volume(){
 double v=0;
 if(finite)for(int i=0;i<size;i++)v+=layer[i].extra;
 return v;
}
float mapDepth(int x,int y){
 float v=0;
 if(finite)each(x,y,[&](Layer &a){v+=a.extra;});
 return v;
}
void clearDose(){
 finite=false;quiet=0;
 for(int i=0;i<size;i++){
  auto &a=layer[i];a.remaining=a.rate=a.delta=0;
  if(a.basin)finite=true;
  else a.extra=0;
 }
}
float top(const Layer &a){return mn(a.roof-.015f,a.n.level+a.extra);}
int addDose(int x,int y,float z,int amount,bool tin,float volume=flood::tin){
 if(amount<1||amount>3000||ab(float(x))>30000000||ab(float(y))>11000000)return 0;
 refresh();
 Layer *target=nullptr;
 // Stop at rock. A high or low tunnel at the same map position is
 // never substituted for the one being targeted.
 gather(x,y,z-.2f,z+.2f,false,true);
 each(x,y,[&](Layer &a){
  if(a.n.bed<=z+.1f&&a.roof>z&&a.roof<strata::sky)target=&a;
 });
 if(!target)return 0;
 if(!flood::on){flood::on=true;flood::focus(x,y);}
 if(tin)target->extra+=volume;
 else {target->remaining+=amount;target->rate+=flood::releaseRate(amount);}
 wakeAround(*target);
 finite=true;quiet=0;
 return 1;
}
API(pourBelow) int pourBelow(int x,int y,float z,int amount){return addDose(x,y,z,amount,false);}
API(spillTinBelow) int spillTinBelow(int x,int y,float z){return addDose(x,y,z,1,true);}
API(scoopTinBelow) int scoopTinBelow(int x,int y,float z){
 int ok=0;
 each(x,y,[&](Layer &a){
  if(ok||a.n.bed>z+.3f||a.roof<=z||a.extra<flood::tin)return;
  a.extra-=flood::tin;wakeAround(a);quiet=0;ok=1;
 });
 return ok;
}
// A spring can recharge a chamber only across its actual wet mouth.
// Cap discharge per metre of inlet, irrespective of the lake's area.
float recharge(){
 float supplied=0;
 for(int i=0;i<mouthCount;i++){
  auto &a=layer[mouths[i]];
  if(a.n.level<=a.n.bed+.005f||springs::waiting(a))continue;
  springs::neighbours(a,[&](Layer &b){
   if(!b.basin||b.external||b.natural>a.natural)return;
   float line=sharedTop(a,b,mn(a.n.level,b.natural));
   float deficit=(line-b.n.bed)-b.extra;
   if(deficit<.002f)return;
   float flow=mn(.005f*flowDt,flood::transfer(line-a.n.bed,deficit));
   if(flow>0){b.delta+=flow;supplied+=flow;wake(b);}
  });
 }
 return supplied;
}
// Spread a pressure change across the existing deep, connected interior
// of a lake. Leave shoals, newly cut channels and fronts on face flux.
// The wet footprint changes with the level, so never link through a sill
// by comparing only the original lake ID or its sea-level elevation.
void balanceInterior(int start){
 auto eligible=[](Layer &a){
  return a.basin&&!a.edited&&!a.external&&a.extra>.2f&&a.roof-top(a)>.2f;
 };
 if(marked[start]==generation||!eligible(layer[start]))return;
 auto *members=springs::wave;
 int count=1;members[0]=start;marked[start]=generation;
 float datum=layer[start].natural,centre=top(layer[start]);
 double offset=0;
 for(int j=0;j<count;j++){
  auto &a=layer[members[j]];
  offset+=double(a.extra)-(datum-a.n.bed);
  springs::neighbours(a,[&](Layer &b){
   int k=int(&b-layer);
   if(marked[k]==generation||b.natural!=datum||!eligible(b)||ab(top(b)-centre)>.08f)return;
   marked[k]=generation;members[count++]=k;
  });
 }
 double shift=offset/count,carry=0;
 for(int j=0;j<count;j++){
  auto &a=layer[members[j]];
  double depth=(datum-a.n.bed)+shift+carry;
  float previous=a.extra;
  a.extra=float(depth);
  carry=depth-a.extra;
  if(ab(previous-a.extra)>.0001f)wakeAround(a);
 }
}
void exchange(){
 float moved=recharge();
 if(flood::awake)for(int j=0;j<interfaceCount;j++)wake(layer[interfaces[j]]);
 int donors=wetCount;
 for(int i=0;i<donors;i++){
  auto &a=layer[wetCells[i]];auto &n=a.n;
  if(a.remaining>0){
   float dose=mn(a.remaining,a.rate);
   a.remaining-=dose;a.extra+=dose;moved+=dose;
   if(a.remaining<=0)a.rate=0;
  }
  // A roof window above a lake exposes its surface to daylight. It
  // doesn't open a second water column at the same address.
  bool outlet=a.roof==strata::sky&&!a.basin;
  if(outlet&&a.extra>.0001f&&!flood::on){flood::on=true;flood::focus(a.x,a.y);}
  if(outlet&&flood::on&&(a.inlet||a.extra>0)){
   // Share one conservative interface where a shaft opens to the sky.
   int id=flood::id(a.x,a.y,a.extra>.0001f);
   if(id>=0){
    auto &p=flood::pool[id];
    float difference=(n.level-flood::height(id))+a.extra-p.water;
    float flux=difference>0?flood::transfer(a.extra,difference):-flood::transfer(p.water,-difference);
    if(flux){
     if(scope::recording)scope::shaft(a.x,a.y,flux);
     p.water+=flux;a.delta-=flux;
     if(flux>0)p.origin=flood::trace(a.x,a.y,flood::Shaft);
     flood::list(id);flood::wake();flood::patches[id>>6].stamp=++epoch;
     moved+=ab(flux);finite=true;
    }
   }
  }
  if(a.extra<.000001f)continue;
  float budget=mx(0,a.extra+mn(0,a.delta));
  for(int k=0;k<4;k++){
   int x=a.x+dx[k],y=a.y+dy[k];
   if(a.scanned<top(a))gather(x,y,n.bed,mn(a.roof,top(a)+.5f),false);
   // Split a face's budget if several levels are open alongside a shaft.
   float remaining=.24f*budget;
   each(x,y,[&](Layer &b){
    if(outlet&&b.roof==strata::sky&&!b.basin)return;
    float sill=mx(n.bed,b.n.bed),aperture=mn(a.roof,b.roof)-sill;
    if(aperture<.015f||top(a)<=sill+.001f)return;
    float drop=(n.level-b.n.level)+(a.extra-b.extra);
    // Cancel sub-millimetre differences, including height rounding on
    // mountain lakes. No water is removed when an edge goes to sleep.
    if(drop<=.00025f)return;
    float flux=mn(remaining,flood::transfer(mn(a.extra,mn(aperture,top(a)-sill)),drop));
    if(flux>0){
     if(scope::recording)scope::face(a.x,a.y,k,flux,true);
     remaining-=flux;a.delta-=flux;b.delta+=flux;moved+=flux;wake(b);}
   });
  }
  a.scanned=mx(a.scanned,top(a)+.5f);
 }
 int n=0,draws=0;
 for(int i=0;i<wetCount;i++){
  auto &a=layer[wetCells[i]];
  if(a.delta||a.remaining||i>=donors){
   if(a.basin&&ab(a.delta)>.004f)pendingCells[draws++]=wetCells[i];
   a.extra=mx(0,a.extra+a.delta);a.delta=0;
   wetCells[n++]=wetCells[i];
  }else a.listed=false;
 }
 wetCount=n;
 for(int i=0;i<n;i++)wakeAround(layer[wetCells[i]]);
 ++generation;
 for(int i=0;i<draws;i++)balanceInterior(pendingCells[i]);
 quiet=moved>.000025f?0:quiet+1;
}
int work(){return inFlight+int(finite&&quiet<30);}
int tick(){
 refresh();
 // A flood that is half way through a tick has fluxes pending on this
 // water. Shafts move on with it, once the whole tick has been applied.
 if(!flood::busy()&&((touchesSurface&&flood::awake)||(finite&&quiet<30)))exchange();
 if(inFlight){
  for(int j=0;j<inFlight;j++){
   auto &a=layer[movingCells[j]];auto &n=a.n;
   n.next=n.level;
   if(a.regulated){
    springs::advance(a);continue;
   }
   float supply=absent,excess=0;
   for(int k=0;k<4;k++)each(a.x+dx[k],a.y+dy[k],[&](Layer &b){
    auto &p=b.n;
    if(p.head<n.head-.001f||p.level<=p.bed+.005f)return;
    float h=sharedTop(a,b,p.level);
    if(h<=n.level)return;
    supply=mx(h,supply);excess=mx(excess,p.level-p.bed);
   });
   advanceChannel(n,n.head,supply,excess,flowDt);
  }
  int remaining=0;
  for(int j=0;j<inFlight;j++){
   int i=movingCells[j];auto &n=layer[i].n;
   if(finite&&n.level!=n.next){wakeAround(layer[i]);quiet=0;}
   n.level=n.next;
   if(ab(n.level-n.head)<.0005f&&!springs::waiting(layer[i])){n.level=n.head;n.front=0;}
   else movingCells[remaining++]=i;
  }
  inFlight=remaining;
 }
 return work();
}
Layer *at(int x,int y,float feet){
 refresh();
 Layer *out=nullptr;
 each(x,y,[&](Layer &a){
  if(feet>=a.n.bed-1.04f&&feet<a.roof&&(out==nullptr||a.n.bed<feet+.01f))out=&a;
 });
 return out;
}
API(channelCells) int total(){refresh();return size;}
}}
