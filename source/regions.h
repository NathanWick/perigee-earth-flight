// Large brush strokes are analytic height fields, in chart metres. They
// overlay the immutable survey before the metre grid and excavation spans.
// No allocation proportional to the area of a continent.
float terrainZ(float,float);
// Player and large-scale fill use the same normalized radial brush.
float soilWeight(float ratio){return 1-sm(.03f,1,ratio);}
namespace regions {
// Only an excavation holds water. Every other brush is a small record.
constexpr int side=33,half=16,limit=16384,cutLimit=4096;
// A detailed channel can enter a much larger basin between survey
// nodes. Retain the final metre cell as an upstream gauge.
struct Inlet {int gauge,node;float head,width,depth;};
struct Stroke {
 Inlet inlet;
 int x,y,r,kind;bool playerFill;
 float target;
 // Shared, always dry survey until an excavation claims its own.
 B *ocean;
 // Surveyed time of first contact in regional seconds. Zero is dry.
 float *route;
 float head,front,fill,end,legacySpeed,stage,rate;
 int component;
 U wetStamp;
 // The dry brush is usable without a journal or hydrology solver.
 // A live world registers this same stroke and resolves the affected water.
 void shape(int cx,int cy,int radius,int material,float datum,bool fill){
  x=cx;y=cy;r=radius;kind=material;playerFill=fill;
  target=kind==46?datum:(kind==44?-1:1)*mn(3500,mx(1.2f,r*(playerFill?.12f:.14f)));
 }
 float weight(float d)const{return playerFill?soilWeight(root(d)):1-sm(.24f,1,d);}
 float distance2(float u,float v)const{return sq(u-x)+sq(v-y);}
 int cell(float u,float v)const{
  int a=fl((u-x)*half/r+.5f),b=fl((v-y)*half/r+.5f);
  return (a+half)+(b+half)*side;
 }
 // A survey node certifies connectivity, not the outline of a bank.
 // Reconstruct the fringe from the enclosing stencil. The exact bed
 // clips the surface in baseline(). Never use this to grow the graph.
 int connected(float u,float v,bool sea=false)const{
  auto wet=[&](int k){return sea?ocean[k]==1:route[k]>0;};
  int k=cell(u,v);
  if(wet(k))return k;
  if(sea&&ocean[k]==2)return -1;
  float a=(u-x)*half/r+half,b=(v-y)*half/r+half;
  int i=mn(side-2,mx(0,fl(a))),j=mn(side-2,mx(0,fl(b)));
  float best=2;int hit=-1;
  for(int t=j;t<=j+1;t++)for(int l=i;l<=i+1;l++){
   int p=l+t*side;
   if(!wet(p))continue;
   float d=sq(l-a)+sq(t-b);
   if(d<best){best=d;hit=p;}
  }
  if(hit>=0)return hit;
  // A shoreline can cross just outside the stencil at a grid line.
  // Accept the next wet neighbour only along a submerged connection.
  float level=sea?0:head;
  int ox=k%side,oy=k/side;
  for(int t=oy-1;t<=oy+1;t++)for(int l=ox-1;l<=ox+1;l++){
   if(U(l)>=side||U(t)>=side||!wet(l+t*side))continue;
   float d=sq(l-a)+sq(t-b);
   if(d>=best)continue;
   if(terrainZ(u,v)>=level)return -1;
   float px=x+(l-half)*(r/float(half)),py=y+(t-half)*(r/float(half));
   if(terrainZ(.5f*(u+px),.5f*(v+py))>=level)continue;
   hit=l+t*side;best=d;
  }
  return hit;
 }
};
struct Survey {B ocean[side*side];float route[side*side];};
Survey surveys[cutLimit],drySurvey;
int cuts;
Stroke list[limit];
int size;
// The day of a stroke that nature heals, or -1 for one that stays. Every
// event on the ground, a stroke or a step, takes the next number, so that two
// on the same day keep their order.
int day,healDay[limit],lastHeal=-100000;
U healOrder[limit],happened;
// Which way a slide went over a stroke, or zero for all other strokes.
float healEast[limit],healNorth[limit];
bool healing;
bool heals(int i){return healDay[i]>=0;}
// The land around an explosion, as far as its wind breaks trees. Not an edit
// of its own: a dated crater adds it (blowDown), and the ground stays as it is.
constexpr int Gale=50;
// Date the latest stroke: a burn (48), or ground cleared of plants (47).
// A clearing without a date is an older one, and nothing grows back there.
API(fireDate) void fireDate(int date){
 if(!size||list[size-1].kind<47||date<0)return;
 healDay[size-1]=date;++happened;healing=true;lastHeal=mx(lastHeal,date);
}
// Date ground that a slide took away or left (44, 45), and say where it went.
void slipDate(int date,float east,float north){
 if(!size||date<0)return;
 const float l=root(east*east+north*north);
 healEast[size-1]=l>0?east/l:1;healNorth[size-1]=l>0?north/l:0;
 healDay[size-1]=date;++happened;healing=true;lastHeal=mx(lastHeal,date);
}
bool hasRaised;
int moving[limit],active;
U waterVersion;
API(regionWaterVersion) U waterRevision(){return waterVersion;}
float west,east,south,north;
// Reject untouched districts before testing individual stamps. The range
// preserves journal order, even when two edits overlap across a boundary.
struct Range {unsigned short start,end;};
Range ranges[128][256];
Range &districtAt(int i,int j){return ranges[j&127][i&255];}
Range bounds(float x,float y){return districtAt(int(fl(x))>>18,int(fl(y))>>18);}
// Find the brushes over one point without scanning a district. A brush is
// filed in the grid whose cell is at least as wide as itself, so it covers
// at most four cells. Return the matches in journal order.
struct Link {int x,y,tier,id,next;};
Link links[4*limit];
int heads[32768],linked;
U tiers;
int bucket(int i,int j,int t){return (seed(i,j)^U(t)*0x9e3779b1u)>>17;}
void file(const Stroke &s,int id){
 int t=5;while((1<<t)<2*s.r)t++;
 tiers|=1u<<t;
 for(int j=(s.y-s.r)>>t;j<=(s.y+s.r)>>t;j++)for(int i=(s.x-s.r)>>t;i<=(s.x+s.r)>>t;i++){
  int &head=heads[bucket(i,j,t)];
  links[linked]={i,j,t,id,head};head=++linked;
 }
}
struct Hits {
 int n,first;bool range;int id[96];
 int operator[](int i)const{return range?first+i:id[i];}
};
Hits at(float x,float y){
 Hits hits;hits.n=hits.first=0;hits.range=false;
 int u=int(fl(x)),v=int(fl(y));
 if(size>=8)for(U left=tiers;left;left&=left-1){
  int t=__builtin_ctz(left);
  for(int k=heads[bucket(u>>t,v>>t,t)];k;k=links[k-1].next){
   auto &a=links[k-1];
   if(a.x!=u>>t||a.y!=v>>t||a.tier!=t)continue;
   auto &s=list[a.id];
   if(s.distance2(x,y)>sq(s.r))continue;
   if(hits.n==96){left=0;hits.range=true;break;}
   int i=hits.n++;
   while(i&&hits.id[i-1]>a.id){hits.id[i]=hits.id[i-1];i--;}
   hits.id[i]=a.id;
  }
  if(!left)break;
 }
 // Very few brushes, or a tall stack of them. Scan the district.
 if(size<8||hits.range){
  auto b=bounds(x,y);
  hits.range=true;hits.first=b.start;hits.n=b.end-b.start;
 }
 return hits;
}
bool near(float x,float y){return size&&x>=west&&x<=east&&y>=south&&y<=north&&bounds(x,y).end;}
void clear(){if(size){memset(ranges,0,sizeof ranges);memset(heads,0,sizeof heads);}linked=0;tiers=0;healing=false;lastHeal=-100000;size=active=cuts=0;hasRaised=false;++waterVersion;}
float offset(float x,float y,bool cutsOnly=false){
 if(!near(x,y))return 0;
 float dz=0;
 auto hits=at(x,y);
 for(int k=0;k<hits.n;k++){
  const int i=hits[k];
  auto &s=list[i];
  // Only a regional excavation has its own advancing fill front.
  // A level brush changes the bed on either side of the old datum.
  if(s.kind>=47||(cutsOnly&&s.kind!=44))continue;
  float d=s.distance2(x,y)/sq(s.r);
  if(d>=1)continue;
  float w=s.weight(d);
  if(s.kind==46){
   float target=s.target-baseTerrain(x,y);
   dz=mix(dz,target,w);
  }
  else dz+=s.target*w;
 }
 return dz;
}
// Read-only displacement for a regional stroke. Reuse the journal's
// exact profile, including player Fill and the absolute Level datum.
// Local metre edits ride on top of the regional layer in both states.
API(regionDelta) float regionDelta(int x,int y,int radius,int kind,int cm,float u,float v){
 if(kind<44||kind>46||radius<3||radius>1500000)return 0;
 Stroke s;
 s.shape(x,y,radius,kind,cm*.01f,kind==45);
 float d=s.distance2(u,v)/sq(s.r);
 if(d>=1)return 0;
 float delta=kind==46?s.target-baseTerrain(u,v)-offset(u,v):s.target;
 return delta*s.weight(d);
}
// Separate excavated channel relief from obstructions. A positive
// stamp in an older cut can still have a *negative* net offset.
float cutDatum(float x,float y,float net){
 return hasRaised?offset(x,y,true):net;
}
int cover(float x,float y){
 if(drawn::count&&drawn::sample(x,y).edge<=0)return 1;
 if(!near(x,y))return 0;
 auto hits=at(x,y);
 bool swept=false; // cleared since, so no coal is left of a fire
 for(int k=hits.n-1;k>=0;k--){
  const int i=hits[k];
  auto &s=list[i];
  if(s.kind==Gale)continue;
  if(s.distance2(x,y)<sq(s.r)*(s.kind==44||s.kind>=47?1:.91f)){
   if(!heals(i))return 1;
   if(s.kind==48&&!swept&&day-healDay[i]<365)return 2;
   if(s.kind==47)swept=true;
   // A healed burn must not undo an earlier land clearing.
  }
 }
 return 0;
}
// Conservative exclusion for procedural vegetation only. If a later
// stroke clips the query, fall back to the ordinary per-site tests.
bool cleared(float x,float y,float radius){
 if(!near(x,y))return false;
 auto b=bounds(x,y);
 for(int i=b.end-1;i>=b.start;i--){
  auto &s=list[i];
  if(s.kind==Gale||s.distance2(x,y)>=sq(s.r+radius))continue;
  if(heals(i))return false;
  float inset=.95f*s.r-radius;
  if(inset>0&&s.distance2(x,y)<sq(inset))return true;
 }
 return false;
}
// Keep the finer rings and the local-to-atlas blend longer over
// large water basins. The solver never consults this visual scale.
API(regionDetail) float lens(float x,float y){
 if(!size||x<west-4000||x>east+4000||y<south-4000||y>north+4000)return 1;
 float w=0;
 for(int i=0;i<size;i++){
  auto &s=list[i];
  if(s.kind!=44||s.r<1000)continue;
  float d=s.distance2(x,y);
  if(d<=sq(s.r))return 1.38f;
  w=mx(w,sm(sq(s.r+4000),sq(s.r),d));
 }
 return 1+.38f*w;
}
bool tide(float x,float y,bool refine=true){
 if(!near(x,y))return false;
 auto hits=at(x,y);
 for(int k=hits.n-1;k>=0;k--){
  const int i=hits[k];
  auto &s=list[i];
  if(s.kind==44&&s.distance2(x,y)<=sq(s.r)&&(refine?s.connected(x,y,true)>=0:s.ocean[s.cell(x,y)]==1))return true;
 }
 return false;
}
API(tidalWater) int tidalWater(float x,float y){return tide(x,y);}
// Resolve the sea boundary once per terrain change. Below-datum inland
// bowls remain dry unless connected to an actual ocean sample. Existing
// fine cells still exchange water with their neighbours in drainage.h.
bool coast(Stroke &s,bool survey){
 watershed::Regional scope(s.r/half>=128);
 int queue[side*side],n=0;
 for(int j=0;j<side*side;j++){
  if(!survey&&s.ocean[j]!=2)continue;
  int u=j%side-half,v=j/side-half;
  float x=s.x+u*(s.r/float(half)),y=s.y+v*(s.r/float(half));
  if(survey){
   s.ocean[j]=0;
   if(sq(u)+sq(v)>sq(half)||baseTerrain(x,y)+offset(x,y)>0)continue;
   s.ocean[j]=2;
  }
  // The sand transition extends to .12. The open sea starts at
  // the same coastline used by bankMeter and local bathymetry.
  if(survey?land(x,y)<.046f:tide(x,y,false)){s.ocean[j]=1;queue[n++]=j;}
 }
 for(int i=0;i<n;i++){
  int a=queue[i];
  auto visit=[&](int j){if(s.ocean[j]==2){s.ocean[j]=1;queue[n++]=j;}};
  if(a%side)visit(a-1);
  if(a%side<side-1)visit(a+1);
  if(a>=side)visit(a-side);
  if(a<side*(side-1))visit(a+side);
 }
 return n!=0;
}
// A chain of overlapping cuts can connect an older inland pit to the sea.
// Survey just the connected component. Flood each previously dry sample
// once, following newly reached neighbours until the queue is empty.
// Both the sea and inland supply passes need this same set, including
// older cuts reached through intermediate strokes.
int affected[cutLimit],affectedCount;
void resolve(Stroke &edit){
 int *ids=affected,n=0;
 B seen[limit]={};
 auto include=[&](Stroke &s){
  for(int i=0;i<size;i++){
   auto &a=list[i];
   if(!seen[i]&&a.kind==44&&a.distance2(s.x,s.y)<=sq(s.r+a.r)){
    seen[i]=1;ids[n++]=i;
   }
  }
 };
 include(edit);
 for(int j=0;j<n;j++)include(list[ids[j]]);
 affectedCount=n;
 // A coarse cell uses the regional survey just like the corresponding
 // clipmap level. Avoid constructing a continent of subpixel streams.
 bool changed=false;
 for(int j=0;j<n;j++)changed|=coast(list[ids[j]],true);
 while(changed&&n>1){
  changed=false;
  for(int j=0;j<n;j++)changed|=coast(list[ids[j]],false);
 }
}
int add(int x,int y,int r,int kind,float z,bool playerFill){
 if(r<3||r>1500000||size>=limit||(kind==44&&cuts>=cutLimit)||ab(float(x))>30000000||ab(float(y))>16000000)return 0;
 auto &s=list[size];
 healDay[size]=-1;healOrder[size]=++happened;healEast[size]=healNorth[size]=0;
 if(kind==48){healing=true;healDay[size]=day;lastHeal=mx(lastHeal,day);}
 s.shape(x,y,r,kind,z,playerFill);
 auto &survey=kind==44?surveys[cuts++]:drySurvey;
 s.ocean=survey.ocean;s.route=survey.route;
 s.end=s.front=0;s.wetStamp=0;s.rate=1;s.inlet={};
 if(!size){west=east=x;south=north=y;}
 west=mn(west,x-r);east=mx(east,x+r);south=mn(south,y-r);north=mx(north,y+r);
 for(int j=(y-r)>>18;j<=(y+r)>>18;j++)for(int i=(x-r)>>18;i<=(x+r)>>18;i++){
  auto &b=districtAt(i,j);
  if(!b.end)b.start=size;
  b.end=size+1;
 }
 file(s,size);
 size++;
 hasRaised|=kind==45||kind==46;
 if(kind<47)resolve(s);
 return 1;
}
}
