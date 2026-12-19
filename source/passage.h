// Underground hydraulics use the same metre cells and time step as the
// surface. Separate air spans at one (x,y) are separate hydraulic cells.
// The only persistent data is the world's original excavation journal.
namespace runoff {namespace passage {
constexpr int capacity=32768,mask=capacity-1;
constexpr float absent=-1.e7f;
struct Layer{
 Node n;
 float roof,source,extra,delta,scanned,remaining,rate;
 int x,y,link;
 bool edited,external,inlet;
};
struct Saved {int x,y,link;float bed,roof,line,front,extra,remaining,rate;};
struct Change {int x,y,low,high;};
Layer layer[capacity];
Saved old[capacity];
Change changes[8192];
int head[capacity],priorHead[capacity],pendingCells[capacity],movingCells[capacity];
int size,alterations,front,tail,inFlight,saved;
bool finite;
int quiet;
float clock;
bool touchesSurface;
U stamp,waterStamp;
void reset(){
 memset(head,0,sizeof head);
 finite=false;size=alterations=front=tail=inFlight=0;stamp=0;clock=0;touchesSurface=false;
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
template<class F>void each(int x,int y,F fn){
 if(!size)return;
 for(int k=head[bucket(x,y)];k;k=layer[k-1].link){
  Layer &a=layer[k-1];
  if(a.x==x&&a.y==y)fn(a);
 }
}
bool snapshot(){
 saved=size;
 if(!size)return false;
 memset(priorHead,0,sizeof priorHead);
 for(int i=0;i<size;i++){
  auto &a=layer[i];auto &n=a.n;
  int &b=priorHead[bucket(a.x,a.y)];
  old[i]={a.x,a.y,b,n.bed,a.roof,n.level,n.front,a.extra,a.remaining,a.rate};b=i+1;
 }
 return true;
}
void inherit(Layer &a){
 auto &n=a.n;
 for(int k=priorHead[bucket(a.x,a.y)];k;k=old[k-1].link){
  auto &p=old[k-1];
  if(p.x!=a.x||p.y!=a.y||p.roof<=n.bed||a.roof<=p.bed)continue;
  // Lowering a dry floor creates no water. Raising it displaces water.
  if(p.line>p.bed+.0001f)n.level=mx(n.level,mn(p.line,a.roof-.015f));
  if(ab(n.bed-p.bed)<.002f)n.front=p.front;
 }
}
void queueCell(Layer &a){
 if(a.n.slot)return;
 a.n.slot=1;pendingCells[(tail++)&mask]=int(&a-layer);
}
void add(int x,int y,float bed,float roof,float source,bool edited,bool external,bool remember){
 if(size==capacity){limited=true;return;}
 int &b=head[bucket(x,y)];
 for(int k=b;k;k=layer[k-1].link){
  auto &a=layer[k-1];
  if(a.x==x&&a.y==y&&a.n.bed==bed&&a.roof==roof)return;
 }
 Layer &a=layer[size++];
 a={};a.x=x;a.y=y;a.link=b;b=size;a.roof=roof;a.scanned=absent;
 a.edited=edited;a.external=external;
 auto &n=a.n;
 n.bed=bed;n.level=n.head=bed;
 a.source=source>bed+.002f?mn(source,roof-.015f):absent;
 if(a.source>bed)n.level=n.head=a.source;
 if(remember)inherit(a);
 if(a.source>bed)queueCell(a);
}
// Add only the air intervals intersecting a passage. Overlapping projected
// footprints alone cannot wet a tunnel on the other side of a stone roof.
void gather(int x,int y,float low,float high,bool remember,bool anchor=false){
 auto c=strata::section(x,y,strata::band(low));
 auto *voxel=lookup(x,y);
 bool dug=strata::cut(x,y)||voxel;
 auto visit=[&](float bed,float roof){
  if(roof<=low+.005f||bed>=high-.005f||roof-bed<.025f)return;
  bool sky=roof>=strata::sky;
  bool native=c.water>0&&c.line>bed+.002f&&c.line<roof;
  float source=native?c.line:absent;
  bool external=false;
  if(sky){
   float u=x+.5f,v=y+.5f;

   // Surface rivers, ponds, backwaters, sea and floodwater can enter
   // open shafts. Never project them through a closed ceiling.
   // A finite pour exchanges volume at this opening separately.
   // Only a sustained source can feed the steady-state head field.
   auto surface=baseline(u,v);
   if(surface.depth>.005f){
    float top=terrainZ(u,v)+surface.lift;
    if(top>bed+.005f){source=mx(source,top);external=true;}
   }
   if(!dug&&!c.breach&&!native&&!external)return;
   if(!c.breach&&!native&&!external&&bed>=c.skin-.04f)return;
  }
  if(!anchor&&bed>=high-.012f)return;
  add(x,y,bed,roof,source,dug,external,remember);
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
void schedule(){
 inFlight=0;
 for(int i=0;i<size;i++){
  auto &n=layer[i].n;
  if(!live||ab(n.head-n.level)<.0005f){n.level=n.head;n.front=0;}
  else movingCells[inFlight++]=i;
 }
}
void rebuild(bool remember){
 size=front=tail=0;touchesSurface=false;
 memset(head,0,sizeof head);
 auto seedLayer=[&](int x,int y,float lo,float hi){
  gather(x,y,lo,hi,remember,true);
  for(int k=0;k<4;k++)gather(x+dx[k],y+dy[k],lo,hi,remember,true);
 };
 for(int i=0;i<strata::active;i++){
  auto &d=strata::digs[i];
  for(int j=0;j<d.n;j++)seedLayer(d.x,d.y,d.gaps[j].lo,d.gaps[j].hi);
 }
 for(int i=0;i<alterations;i++){
  auto &v=changes[i];
  seedLayer(v.x,v.y,v.low-1,v.high+2);
 }
 // Preserve finite water during unrelated edits and journal replay.
 // A new partition receives the volume once, on the lowest open side.
 finite=false;quiet=0;
 if(remember)for(int i=0;i<saved;i++){
  auto &p=old[i];if(p.extra<=0&&p.remaining<=0)continue;
  gather(p.x,p.y,p.bed,p.roof,true,true);
  Layer *destination=nullptr;
  each(p.x,p.y,[&](Layer &a){
   if(a.roof>p.bed&&a.n.bed<p.roof&&(!destination||a.n.bed<destination->n.bed))destination=&a;
  });
  if(destination){
   destination->extra+=p.extra;destination->remaining+=p.remaining;
   destination->rate+=p.rate;finite=true;
  }else flood::escaped+=p.extra+p.remaining;
 }
 // Seed from intact water-bearing rock, then walk the connected void,
 // including unedited side chambers below the new spill level.
 while(front<tail){
  auto &a=layer[pendingCells[(front++)&mask]];
  auto &p=a.n;p.slot=0;
  for(int k=0;k<4;k++){
   int x=a.x+dx[k],y=a.y+dy[k];
   if(a.source<=p.bed||a.edited)gather(x,y,p.bed,p.head,remember);
   each(x,y,[&](Layer &b){
    auto &n=b.n;
    if(b.source>n.bed)return;
    float h=sharedTop(a,b,p.head);
    if(h<=n.head+.001f)return;
    n.head=h;queueCell(b);
   });
  }
 }
 // The surface solver already owns all open-air cuts (including blast
 // craters). Only exchange across an opening into a roofed neighbour.
 touchesSurface=false;
 for(int i=0;i<size;i++){
  auto &a=layer[i];
  if(a.roof<strata::sky)continue;
  for(int k=0;k<4;k++)each(a.x+dx[k],a.y+dy[k],[&](Layer &b){
   if(b.roof<strata::sky&&b.roof>mx(a.n.bed,b.n.bed)+.015f)a.inlet=true;
  });
  touchesSurface|=a.inlet;
 }
 schedule();stamp=revision;waterStamp=epoch;
}
void refresh(){
 if(stamp==revision&&(!touchesSurface||waterStamp==epoch))return;
 if(!strata::active&&!alterations&&!finite){stamp=revision;return;}
 rebuild(snapshot());
}
void restore(){rebuild(true);}
void settle(){clock=0;schedule();}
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
 for(int i=0;i<size;i++)layer[i].remaining=layer[i].rate=layer[i].extra=layer[i].delta=0;
 finite=false;quiet=0;
}
float top(const Layer &a){return mn(a.roof-.015f,a.n.level+a.extra);}
int addDose(int x,int y,float z,int amount,bool tin){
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
 if(tin)target->extra+=flood::tin;
 else {target->remaining+=amount;target->rate+=flood::releaseRate(amount);}
 finite=true;quiet=0;
 return 1;
}
API(pourBelow) int pourBelow(int x,int y,float z,int amount){return addDose(x,y,z,amount,false);}
API(spillTinBelow) int spillTinBelow(int x,int y,float z){return addDose(x,y,z,1,true);}
API(scoopTinBelow) int scoopTinBelow(int x,int y,float z){
 int ok=0;
 each(x,y,[&](Layer &a){
  if(ok||a.n.bed>z+.3f||a.roof<=z||a.extra<flood::tin)return;
  a.extra-=flood::tin;quiet=0;ok=1;
 });
 return ok;
}
void exchange(){
 float moved=0;
 int donors=size;
 for(int i=0;i<donors;i++){
  auto &a=layer[i];auto &n=a.n;
  if(a.remaining>0){
   float dose=mn(a.remaining,a.rate);
   a.remaining-=dose;a.extra+=dose;moved+=dose;
   if(a.remaining<=0)a.rate=0;
  }
  if(a.roof==strata::sky&&flood::on&&(a.inlet||a.extra>0)){
   // Share one conservative interface where a shaft opens to the sky.
   int id=flood::id(a.x,a.y,a.extra>.0001f);
   if(id>=0){
    auto &p=flood::pool[id];
    float difference=(n.level-flood::height(id))+a.extra-p.water;
    float flux=difference>0?flood::transfer(a.extra,difference):-flood::transfer(p.water,-difference);
    if(flux){
     p.water+=flux;a.delta-=flux;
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
    if(a.roof==strata::sky&&b.roof==strata::sky)return;
    float sill=mx(n.bed,b.n.bed),aperture=mn(a.roof,b.roof)-sill;
    if(aperture<.015f||top(a)<=sill+.001f)return;
    float drop=(n.level-b.n.level)+(a.extra-b.extra);
    float flux=mn(remaining,flood::transfer(mn(a.extra,mn(aperture,top(a)-sill)),drop));
    remaining-=flux;a.delta-=flux;b.delta+=flux;moved+=flux;
   });
  }
  a.scanned=mx(a.scanned,top(a)+.5f);
 }
 for(int i=0;i<size;i++){
  auto &a=layer[i];a.extra=mx(0,a.extra+a.delta);a.delta=0;
 }
 quiet=moved>.000025f?0:quiet+1;
}
int advance(float seconds){
 refresh();
 bool spill=touchesSurface&&flood::awake;
 if(!inFlight&&!spill&&(!finite||quiet>=30)){clock=0;return 0;}
 clock+=mn(.35f,mx(0,seconds));
 while(clock>=flowDt){
  if(spill||(finite&&quiet<30))exchange();
  clock-=flowDt;
  for(int j=0;j<inFlight;j++){
   auto &a=layer[movingCells[j]];auto &n=a.n;
   n.next=n.level;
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
   n.level=n.next;
   if(ab(n.level-n.head)<.0005f){n.level=n.head;n.front=0;}
   else movingCells[remaining++]=i;
  }
  inFlight=remaining;
 }
 return inFlight+int(finite&&quiet<30);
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
