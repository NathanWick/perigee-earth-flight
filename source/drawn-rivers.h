// A reach is a metre-stationed polyline, shared by topography, shore,
// velocity and dam routing. No stamps, flow tiles or textures per metre.
namespace drawn {
constexpr long long first=1LL<<41;
constexpr int capacity=32768,limit=512,points=128;
struct Segment{float x,y,u,v,s,length;};
struct Course{
 int begin,end;
 float west,south,east,north,length,r,span,head,mouth;
 bool contains(float x,float y,float pad=0)const{
  return x>=west-pad&&x<=east+pad&&y>=south-pad&&y<=north+pad;
 }
};
Segment line[capacity];Course rivers[limit];
int pen[2*points],used,count;
U epoch=1;
void clear(){if(count){count=used=0;epoch++;}}
struct Pick{int id=-1;float edge=1e10f,level=0,t=0,u=0,v=0;};
Pick sample(float x,float y){
 if(!count)return {};
 static U stamp;static float a,b;static Pick saved;
 if(stamp==epoch&&a==x&&b==y)return saved;
 // Keep short lists cheap. For heavily edited worlds, reuse the courses
 // whose padded bank bounds overlap this tile. Preserve newest-first ties.
 const unsigned short *ids=nullptr;
 int n=count;
 if(count>=192){
  struct Tile { U revision; int u,v,n; unsigned short ids[limit]; };
  static Tile tiles[16];
  int u=int(__builtin_floorf(x/2048)),v=int(__builtin_floorf(y/2048));
  auto &tile=tiles[(U(u)+U(v)*5)&15];
  if(tile.revision!=epoch||tile.u!=u||tile.v!=v){
   tile.revision=epoch;tile.u=u;tile.v=v;tile.n=0;
   float x0=u*2048.f,y0=v*2048.f;
   for(int i=0;i<count;i++){
    auto &r=rivers[i];
    if(r.east>=x0&&r.west<=x0+2048&&r.north>=y0&&r.south<=y0+2048)
     tile.ids[tile.n++]=i;
   }
  }
  ids=tile.ids;n=tile.n;
 }
 Pick best;
 for(int c=n-1;c>=0;c--){
  int i=ids?ids[c]:c;
  auto &r=rivers[i];
  if(!r.contains(x,y))continue;
  float d2=sq(r.r+r.span),t=0;int hit=-1;
  for(int j=r.begin;j<r.end;j++){
   auto &p=line[j];
   float dx=x-p.x,dy=y-p.y;
   float s=mn(p.length,mx(0,p.u*dx+p.v*dy));
   float d=sq(dx-s*p.u)+sq(dy-s*p.v);
   if(d<d2){hit=j;d2=d;t=p.s+s;}
  }
  if(hit<0)continue;
  float edge=root(d2)-r.r;
  if(edge>=best.edge)continue;
  auto &p=line[hit];
  best={i,edge,mix(r.head,r.mouth,t/r.length),t,p.u,p.v};
 }
 stamp=epoch;a=x;b=y;saved=best;
 return best;
}
float shape(float x,float y,float rock){
 auto p=sample(x,y);
 if(p.id<0)return rock;
 float d=mx(0,p.edge),span=rivers[p.id].span;
 // Match the free surface across the channel. basinDepth supplies
 // its submerged section, exactly as it does on natural streams.
 float bank=1.28f*sm(0,10,d)+mn(.028f*d,24);
 return mix(p.level+bank,rock,sm(0,span,d));
}
void overlay(float x,float y,district::Layer &w){
 auto p=sample(x,y);
 if(p.id<0||p.edge>=w.water)return;
 w.reach=first+p.id;w.t=p.t;w.water=p.edge;
 w.level=p.level;w.span=rivers[p.id].span;
}
API(riverPen) int* riverPen(){return pen;}
}
