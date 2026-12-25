extern float X,Y;
// Footfalls are session events. Index solids as columns are created so
// a landing only visits nearby construction, never all world objects.
// A tree, shrub, or grass query instead tests a small footprint hash.
// Titans flatten trees, so a print is a change of the grove at that place.
// Nothing is written to what stood there: a print is one small dated record,
// and history.h works out from it what is left of anything at any date.
namespace grove {extern U treeStamp;void touch(float x,float y,float r);}
namespace tracks {
constexpr int slots=4096,buckets=4096;
int buildings[buckets],next[MAXCOL],head[buckets],links[slots*9],ids[slots*9];
int occupied,serial,entries,pointer,dirty;
int healed=-1; // the date the marks were last drawn for
struct Print{
 float x,y,c,s;
 int day;U order;
 float r; // a round mark, such as a fist's, or 0 for a foot
 bool along; // a slide went over it in the direction c, s
 // Below one inside the pad, heel or one of three toes.
 float edge(float dx,float dy)const{
  if(r>0)return (dx*dx+dy*dy)/sq(r);
  float a=dx*c+dy*s,b=ab(dy*c-dx*s);
  if(b>108||a>202||a< -149)return 4;
  float pad=sq((a-39)/105)+sq(b/97);
  float heel=sq((a+60)/78)+sq(b/73);
  float toe=sq((a-(b<30?156:141))/39)+sq((b-(b<30?0:58))/26);
  return mn(mn(pad,heel),toe);
 }
};
Print prints[slots];
int bucket(int i,int j){return seed(i,j)&(buckets-1);}
void registerColumn(int k,int x,int y){
 auto &h=buildings[bucket(fl(x/256.f),fl(y/256.f))];next[k]=h;h=k+1;
}
void reset(){
 memset(buildings,0,sizeof buildings);memset(head,0,sizeof head);
 occupied=entries=pointer=0;healed=-1;++regions::happened;++serial;dirty=6;++grove::treeStamp;
}
void index(int id){
 auto &p=prints[id];
 int i=fl(p.x/256),j=fl(p.y/256);
 for(int u=i-1;u<=i+1;u++)for(int v=j-1;v<=j+1;v++){
  auto &h=head[bucket(u,v)];ids[entries]=id;links[entries]=h;h=++entries;
 }
}
// Every print over a point, however old. Stops when `see` returns true.
template<class F> bool over(float x,float y,F see){
 if(occupied)for(int i=head[bucket(fl(x/256),fl(y/256))];i;i=links[i-1]){
  auto &p=prints[ids[i-1]];if(p.edge(x-p.x,y-p.y)<1&&see(p))return true;
 }
 return false;
}
// Whether a print came down here since `seen`, which moves on to now. Kept
// colours of the ground ask this, however far off they are.
bool pressed(float x,float y,U &seen){
 if(seen==regions::happened)return false;
 const U was=seen;seen=regions::happened;
 return over(x,y,[&](const Print &p){return p.order>was;});
}
// Pressed soil shows for a season. After that nothing tells the place apart.
constexpr int fresh=90;
API(footprintAt) int hit(float x,float y){
 return over(x,y,[](const Print &p){return regions::day-p.day<fresh;});
}
// A new date changes the marks that are still healing, and those alone.
void heal(){
 if(healed==regions::day)return;
 const int from=healed<regions::day?healed:regions::day;healed=regions::day;
 int last=regions::lastHeal;
 for(int i=0;i<occupied;i++)last=mx(last,prints[i].day);
 if(from<=last+fresh+45){++serial;dirty|=6;}
}
int place(Print p,float reach,int soft){
 const float x=p.x,y=p.y;
 int i=fl(x/256),j=fl(y/256);
 p.day=regions::day;p.order=++regions::happened;
 for(int t=head[bucket(i,j)];t;t=links[t-1]){
  auto &q=prints[ids[t-1]];
  if(q.day==p.day&&q.r==p.r&&sq(x-q.x)+sq(y-q.y)<4&&sq(q.c-p.c)+sq(q.s-p.s)<.001f)return 0;
 }
 // The oldest print of all makes room, and what it pressed down stands again.
 if(occupied==slots)grove::touch(prints[pointer].x,prints[pointer].y,260);
 grove::touch(x,y,reach);
 prints[pointer]=p;
 if(occupied==slots){
  entries=0;memset(head,0,sizeof head);for(int a=0;a<slots;a++)index(a);
 }else{index(pointer);occupied++;}
 pointer=(pointer+1)%slots;++serial;
 float d2=sq(x-X)+sq(y-Y);
 if(d2<sq(2540))stored=false;
 if(d2<sq(362))dirty|=2;
 int changed=0,west=0,east=0,south=0,north=0;
 if(soft)return 0;
 for(int u=i-1;u<=i+1;u++)for(int v=j-1;v<=j+1;v++){
  for(int t=buildings[bucket(u,v)];t;t=next[t-1]){
   auto &b=columns[t-1];
   if(b.top<=b.base||p.edge(b.x+.5f-x,b.y+.5f-y)>=1)continue;
   // Flatten above-ground blocks only. Leave excavations and ground intact.
   memset(b.cell+LOW,0,b.top-b.base);
   b.top=b.base;while(b.top>b.base-LOW&&!b.get(b.top-1))--b.top;
   if(!changed++){west=east=b.x;south=north=b.y;}
   west=mn(west,b.x);east=mx(east,b.x);south=mn(south,b.y);north=mx(north,b.y);
  }
 }
 if(changed){dirty|=4;stored=false;++revision;bedCache::brush((west+east)/2,(south+north)/2,mx(east-west,north-south)/2+5);}
 return changed;
}
// A soft step leaves its print and spares the blocks that stand there.
API(giantStep) int stamp(float x,float y,float yaw,float k,int soft){
 k=mx(.6f,mn(1.25f,k));
 return place({x,y,cos1(yaw)/k,sin1(yaw)/k,0,0,0,false},206*k,soft);
}
// Anything else that comes down with such a weight: a fist, a fallen body.
API(pressDown) void press(float x,float y,float r){
 if(r>=1)place({x,y,1,0,0,0,mn(250,r),false},mn(250,r),1);
}
// What a slide ran over: trees fall the way it went.
void sweep(float x,float y,float r,float u,float v){
 const float l=mx(.01f,root(u*u+v*v));
 place({x,y,u/l,v/l,0,0,mn(250,r),true},mn(250,r),1);
}
// Camera-local ground mask. Regenerate only on a new print or cell crossing.
// R8 with a raised edge, heel, toe pads and transverse compression lines.
B mask[512*512];int ox,oy,uploaded=-1;
API(trackBuffer) B* trackBuffer(){return mask;}
API(trackOriginX) int left(){return ox;}
API(trackOriginY) int bottom(){return oy;}
API(updateTracks) int raster(float x,float y){
 int nx=fl(x/512)*512-1792,ny=fl(y/512)*512-1792;
 if(uploaded==serial&&(!occupied||(nx==ox&&ny==oy)))return 0;
 uploaded=serial;ox=nx;oy=ny;memset(mask,0,sizeof mask);
 if(!occupied)return -1;
 int count=0;
 for(int id=0;id<occupied;id++){
  auto &p=prints[id];
  const float left=1-sm(12,fresh,regions::day-p.day);
  if(left<=0)continue;
  int x0=fl((p.x-ox)/8),y0=fl((p.y-oy)/8);
  if(x0< -32||x0>543||y0< -32||y0>543)continue;
  ++count;
  for(int i=mx(0,y0-32);i<=mn(511,y0+32);i++)for(int j=mx(0,x0-32);j<=mn(511,x0+32);j++){
   float dx=ox+j*8+4-p.x,dy=oy+i*8+4-p.y,d=p.edge(dx,dy);
   if(d>=1.32f)continue;
   float stripe=sin1((dx*p.c+dy*p.s)*.21f);
   B &q=mask[i*512+j];q=mx(q,left*(d>=1?54:196+28*sm(.54f,.92f,d)+23*stripe));
  }
 }
 return count?1:-1;
}
}
