// In runoff. Only the persistent snow water equivalent and the ash film are
// published. Water in rivers is in swell.h. The clouds and their clock live in atmosphere.js.
// A sparsely populated four-kilometre index keeps normal land samples cheap.
namespace precipitation {
struct Patch {float x,y,r,depth;};
template<int N> struct Field {
 Patch port[N],sites[N];
 int head[256],next[N*4],size;
 // Each patch that came, went or changed is a new tint of its own circle.
 // Many at once share one circle.
 void name(int count){
  int n=0;float west=1e9f,east=-1e9f,south=1e9f,north=-1e9f;Patch few[8];
  auto missing=[&](const Patch *a,int k,const Patch *b,int m){
   for(int i=0;i<k;i++){
    auto &p=a[i];bool same=i<m&&alike(p,b[i]);
    for(int j=0;j<m&&!same;j++)same=alike(p,b[j]);
    if(same||!valid(p))continue;
    if(n<8)few[n]=p;
    ++n;west=mn(west,p.x-p.r);east=mx(east,p.x+p.r);south=mn(south,p.y-p.r);north=mx(north,p.y+p.r);
   }
  };
  missing(sites,size,port,count);missing(port,count,sites,size);
  auto tint=[](float x,float y,float r){++revision;bedCache::brush(fl(x),fl(y),int(r)+4,true,true);};
  if(n<=8)for(int i=0;i<n;i++)tint(few[i].x,few[i].y,few[i].r);
  else{const float w=east-west,h=north-south;tint((west+east)*.5f,(south+north)*.5f,w<1e6f&&h<1e6f?root(w*w+h*h)*.5f:1e6f);}
  if(!n){++revision;bedCache::brush(0,0,0);}
 }
 static bool alike(const Patch &a,const Patch &b){return a.x==b.x&&a.y==b.y&&a.r==b.r&&a.depth==b.depth;}
 static bool valid(const Patch &a){return ab(a.x)<30000000&&ab(a.y)<16000000&&a.r>0&&a.r<=2000&&a.depth>0&&a.depth<=5;}
 bool publish(int count){
  if(count<0||count>N)return false;
  bool different=count!=size;
  for(int i=0;i<count&&!different;i++){
   if(!alike(port[i],sites[i]))different=true;
  }
  if(!different)return false;
  name(count);
  memset(head,0,sizeof head);size=count;
  for(int i=0;i<count;i++){
   auto a=sites[i]=port[i];
   if(!valid(a))continue;
   int id=4*i;
   for(int y=int(fl(a.y-a.r))>>12;y<=int(fl(a.y+a.r))>>12;y++)
   for(int x=int(fl(a.x-a.r))>>12;x<=int(fl(a.x+a.r))>>12;x++){
    auto &h=head[seed(x,y)&255];
    // An overlapping hash bin must not count the same patch twice.
    if(h&&(h-1)/4==i)continue;
    next[id]=h;h=++id;
   }
  }
  return true;
 }
 float at(float x,float y){
  if(!size||planet::id)return 0;
  float amount=0;
  for(int k=head[seed(int(fl(x))>>12,int(fl(y))>>12)&255];k;k=next[k-1]){
   auto &a=sites[(k-1)/4];
   float d=sq(x-a.x)+sq(y-a.y);
   if(d<sq(a.r))amount+=a.depth*sq(1-d/sq(a.r));
  }
  return amount;
 }
};
Field<256> snow,ash;
U snowVersion;
API(ashPort) Patch* ashPort(){return ash.port;}
API(ashCover) float ashCover(float x,float y){return ash.at(x,y);}
API(publishAsh) void publishAsh(int count){
 if(ash.publish(count)){stored=false;++snowVersion;}
}
API(snowVersion) U snowRevision(){return snowVersion;}
API(snowPort) Patch* snowPort(){return snow.port;}
API(snowDepth) float snowDepth(float x,float y){return snow.at(x,y);}
API(publishWeather) void publish(int caps){
 if(snow.publish(caps)){
  stored=false;++snowVersion;
  for(int i=0;i<damage::used;i++){
   auto &b=damage::layers[i];
   if(b.mass<=0)continue;
   float mass=0;
   for(int j=0;j<snow.size;j++){
    auto &c=snow.sites[j];
    if(c.x==b.x&&c.y==b.y)mass=c.depth*sq(c.r);
   }
   b.mass=mn(b.mass,mass);
  }
 }
}
// Follow the same descending survey saddles used to generate tributaries.
// For uncharted local streams, walk the relief down toward the nearest wet
// neighbour. Never distribute rain to a dry channel or over a raised dam.
V outlet;
API(weatherOutlet) V* receiver(float x,float y){
 outlet={x,y,0};
 if(planet::id||ab(x)>29990000||ab(y)>15990000)return &outlet;
 auto wet=[&](float a,float b){
  float u=0,v=0;
  if(land(a,b)<.12f||!reach::flatAxis(a,b,u,v))return false;
  float d=waterDepth(a,b);
  if(d<.04f)return false;
  outlet={a,b,mx(.5f,-shoreDistance(a,b))};return true;
 };
 if(wet(x,y))return &outlet;
 if(watershed::eligible(x,y)){
  int i=fl(x/watershed::step),j=fl(y/watershed::step);
  for(int k=0;k<16;k++){
   auto &p=watershed::route(i,j);
   if(p.z>=1e7f||wet(p.x,p.y)||(!p.dx&&!p.dy))break;
   i+=p.dx;j+=p.dy;
  }
 }else{
  float h=terrainZ(x,y);
  for(int k=0;k<16;k++){
   float a=x,b=y;
   for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    if(!i&&!j)continue;
    float u=x+24*i,v=y+24*j,t=terrainZ(u,v);
    if(t<=h&&wet(u,v))return &outlet;
    if(t<h){a=u;b=v;h=t;}
   }
   if(a==x&&b==y)break;
   x=a;y=b;
  }
 }
 return &outlet;
}
}
