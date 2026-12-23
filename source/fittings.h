// Doors, windows, closed gables and furniture for Pinecrest's houses.
//
// They are ordinary members in the stock list, added after the park so that
// every number in an older journal still means the same piece. Append only:
// a cut of any of these is saved by its number too.
//
// Members belong to a group. A group is away while a member it hangs from
// is gone, or while something a player built stands in its place. Nothing
// about that is saved. It follows from the journal on every machine alike.
namespace framewood::fittings {
struct House {float x,y,w,depth;U paint;int levels;};
struct Group {
 int first,last,host[3],hosts;
 V lo,hi;
 bool crowded,away;
};
struct Door {
 int group,leaf[2];
 V at;            // middle of the threshold
 float half,tall;
 U paint;
 int state;       // contact: 0 shut, 1 open to the north, -1 to the south
 float swing;     // picture: the same, with every angle between
};
constexpr int groupLimit=640,doorLimit=24,lanternLimit=24;
Group groups[groupLimit];Door doors[doorLimit];
struct Lantern {V p;int group;} lanterns[lanternLimit];
int size,doorCount,lanternCount;
void clear(){size=doorCount=lanternCount=0;}
constexpr U iron=0x2b2f36,straw=0xe9dfc6,brass=0xd9a441;

// The nearest member of the village whose surface comes within `slack` of p.
int hostAt(V p,float slack=.12f){
 int best=-1;
 for(int l=nearby(p.x,p.y);l;l=next[l]){
  int i=member[l];if(i>=townEnd)continue;
  auto &q=parts[i];
  V v=p-q.a,d=v-q.axis*mx(0,mn(q.length,dot(v,q.axis)));
  float gap=q.t?mx(ab(dot(d,q.side))-q.w,ab(dot(d,q.normal))-q.t):root(dot(d,d))-q.w;
  if(gap<slack){slack=gap;best=i;}
 }
 return best;
}
int lotOf(int i){return i<0?0:parts[i].lot;}
struct Piece {
 int old;
 Piece():old(activeLot){activeLot=0;auto &g=groups[size];g={total,total,{},0,{1e9f,1e9f,1e9f},{-1e9f,-1e9f,-1e9f},false,false};}
 void on(V p,float slack=.12f){auto &g=groups[size];int i=hostAt(p,slack);if(i>=0&&g.hosts<3)g.host[g.hosts++]=i;}
 ~Piece(){
  auto &g=groups[size];g.last=total;activeLot=old;
  if(g.last==g.first||size+1>=groupLimit)return;
  int lot=g.hosts?lotOf(g.host[0]):0;
  for(int i=g.first;i<g.last;i++){
   auto &q=parts[i];q.lot=lot;
   V e={q.extent({1,0,0}),q.extent({0,1,0}),q.extent({0,0,1})},a=q.center-e,b=q.center+e;
   g.lo={mn(g.lo.x,a.x),mn(g.lo.y,a.y),mn(g.lo.z,a.z)};
   g.hi={mx(g.hi.x,b.x),mx(g.hi.y,b.y),mx(g.hi.z,b.z)};
  }
  ++size;
 }
};
bool standing(const Group &g){
 if(g.crowded)return false;
 for(int i=0;i<g.hosts;i++)if(parts[g.host[i]].removed)return false;
 // Legacy blocks fill whole metres. One in the middle of a member counts.
 if(used)for(int i=g.first;i<g.last;i++){
  V c=parts[i].center;auto *col=lookup(fl(c.x),fl(c.y));
  if(col&&col->get(fl(c.z)))return false;
 }
 return true;
}
void settle(){
 bool changed=false;
 for(int i=0;i<size;i++){
  auto &g=groups[i];bool away=!standing(g);
  if(away==g.away)continue;
  g.away=away;changed=true;
  for(int k=g.first;k<g.last;k++)parts[k].away=away;
 }
 if(changed){++revision;stored=false;}
}

// Sizes run along east, north and up. The grain follows the longest one.
int box(V c,float w,float d,float h,U wood,U tint=0,int style=2){
 if(h>w&&h>d)return add(c-up*(h*.5f),c+up*(h*.5f),w*.5f,d*.5f,east,wood,tint,style);
 if(d>w)return add(c-north*(d*.5f),c+north*(d*.5f),w*.5f,h*.5f,east,wood,tint,style);
 return add(c-east*(w*.5f),c+east*(w*.5f),d*.5f,h*.5f,north,wood,tint,style);
}
// Furniture is laid out facing `f`, with `s` to its right.
struct Place {
 V o,f,s;
 V at(float a,float b,float z)const{return o+s*a+f*b+up*z;}
 void box(float a,float b,float z,float w,float d,float h,U wood,U tint=0)const{
  bool turned=ab(f.x)>.5f;
  fittings::box(at(a,b,z),turned?d:w,turned?w:d,h,wood,tint,5);
 }
 void leg(float a,float b,float z,float h,float r=.045f)const{add(at(a,b,z),at(a,b,z+h),r,0,{},oak,0,5);}
 void bar(V p,V q,float r,U wood=oak)const{add(p,q,r,0,{},wood,0,5);}
 void legs(float w,float d,float h,float r=.045f)const{for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2)leg(i*w,j*d,0,h,r);}
};
void bed(const Place &p,U cloth){
 for(int i=-1;i<=1;i+=2){
  p.leg(i*.78f,1.02f,0,.62f,.065f);p.leg(i*.78f,-1.02f,0,1.02f,.065f);
  p.box(i*.78f,0,.34f,.07f,2.f,.2f,cedar);
 }
 p.box(0,-1.02f,.7f,1.5f,.07f,.5f,cedar);p.box(0,1.02f,.42f,1.5f,.07f,.3f,cedar);
 p.box(0,0,.45f,1.46f,1.94f,.2f,birch,straw);
 p.box(0,.32f,.52f,1.52f,1.3f,.13f,birch,cloth);
 for(int i=-1;i<=1;i+=2)p.box(i*.36f,-.7f,.6f,.58f,.38f,.13f,birch,0xf6f0e2);
}
void chair(const Place &p){
 p.legs(.19f,.18f,.44f,.03f);p.box(0,0,.46f,.46f,.44f,.05f,birch);
 for(int i=-1;i<=1;i+=2)p.leg(i*.19f,-.19f,.46f,.5f,.028f);
 p.box(0,-.19f,.86f,.44f,.035f,.18f,cedar);
}
void stool(const Place &p){p.legs(.13f,.13f,.44f,.032f);p.box(0,0,.46f,.38f,.38f,.055f,birch);}
void table(const Place &p,float w,float d){
 p.legs(w*.5f-.1f,d*.5f-.1f,.74f,.05f);p.box(0,0,.77f,w,d,.07f,birch);
}
void bookcase(const Place &p,int seed){
 constexpr U spines[]={0x9c3f35,0x2f6f73,0xc78a3a,0x4d5b86,0x6d7f45,0x7d4a6d};
 for(int i=-1;i<=1;i+=2)p.box(i*.57f,0,.92f,.06f,.36f,1.84f,cedar);
 p.box(0,-.165f,.92f,1.1f,.03f,1.8f,fir);
 for(int j=0;j<5;j++)p.box(0,0,.06f+j*.44f,1.12f,.36f,.05f,cedar);
 for(int j=0;j<4;j++)for(int k=0;k<3;k++){
  float wide=.2f+.1f*rand1(seed*31+j*7+k),tall=.24f+.1f*rand1(seed*17+j*5+k);
  p.box(-.36f+.36f*k,-.02f,.085f+.44f*j+tall*.5f,wide,.22f,tall,cedar,spines[(seed+j*2+k)%6]);
 }
}
void dresser(const Place &p){
 p.box(0,0,.46f,1.1f,.46f,.84f,cedar);p.box(0,0,.91f,1.2f,.54f,.06f,birch);
 for(int j=0;j<3;j++){
  p.box(0,.235f,.2f+.27f*j,1.f,.03f,.23f,fir);
  p.box(0,.262f,.2f+.27f*j,.16f,.03f,.035f,oak,brass);
 }
}
void wardrobe(const Place &p,U tint){
 p.box(0,0,1.f,1.3f,.56f,1.9f,cedar);p.box(0,0,1.98f,1.44f,.66f,.08f,birch);
 for(int i=-1;i<=1;i+=2){
  p.box(i*.32f,.29f,1.f,.58f,.03f,1.7f,fir,tint);
  p.box(i*.07f,.315f,1.02f,.03f,.03f,.2f,oak,brass);
 }
}
// The pipe leaves through the roof.
void stove(const Place &p,float roof){
 p.box(0,.05f,.04f,1.2f,1.2f,.06f,cedar,0x8c8a86);
 p.legs(.24f,.2f,.24f,.03f);
 p.box(0,0,.56f,.66f,.56f,.68f,cedar,iron);p.box(0,0,.93f,.76f,.66f,.06f,cedar,0x3b414a);
 p.box(0,.285f,.56f,.36f,.03f,.32f,cedar,0xf08a35);
 for(int i=-1;i<=1;i++)p.box(i*.1f,.305f,.56f,.025f,.02f,.32f,cedar,iron);
 V a=p.at(0,-.12f,.94f),b=a;b.z=roof;
 add(a-up*.02f,b,.085f,.085f,east,cedar,iron,2);
 add(b,b+up*.09f,.16f,.16f,east,cedar,0x3b414a,2);
}
void barrel(const Place &p){
 add(p.at(0,0,0),p.at(0,0,.86f),.29f,0,{},fir,0,5);
 add(p.at(0,0,.2f),p.at(0,0,.26f),.31f,0,{},iron,0,5);add(p.at(0,0,.6f),p.at(0,0,.66f),.31f,0,{},iron,0,5);
}
void crate(const Place &p,float k){
 p.box(0,0,.5f*k,k,k,.94f*k,birch);
 for(int j=0;j<2;j++)p.box(0,0,(.12f+.76f*j)*k,k+.05f,k+.05f,.12f*k,cedar);
}
void sofa(const Place &p,U cloth){
 p.box(0,0,.24f,2.1f,.8f,.3f,cedar);p.box(0,.03f,.45f,1.8f,.68f,.16f,birch,cloth);
 p.box(0,-.33f,.66f,1.84f,.16f,.56f,birch,cloth);
 for(int i=-1;i<=1;i+=2)p.box(i*.98f,0,.5f,.16f,.82f,.4f,cedar);
}
void rug(V p,float w,float d,U a,U b){
 box(p+up*.012f,w,d,.024f,cedar,a,5);box(p+up*.02f,w-.5f,d-.5f,.024f,cedar,b,5);
 box(p+up*.028f,w-.9f,d-.9f,.024f,cedar,a,5);
}
void bench(const Place &p,int seed){
 table(p,2.4f,.72f);p.box(0,-.33f,1.2f,2.4f,.04f,.5f,cedar);
 p.box(-.7f,0,.85f,.5f,.3f,.09f,fir);
 for(int i=0;i<4;i++){
  p.box(-.8f+.5f*i,-.29f,1.2f,.045f,.03f,.3f,oak);
  p.box(-.8f+.5f*i,-.29f,1.36f,.16f+.05f*((i+seed)%2),.035f,.09f,cedar,0x9aa6b2);
 }
 p.box(.55f,.08f,.84f,.34f,.24f,.07f,birch,0x5d7f86);
}
void counter(const Place &p){
 p.box(0,0,.45f,2.5f,.6f,.88f,cedar);p.box(0,0,.92f,2.64f,.72f,.07f,birch);
 for(int i=0;i<3;i++)p.box(-.8f+.8f*i,.31f,.47f,.7f,.03f,.66f,fir);
 for(int i=0;i<4;i++){
  V a=p.at(-1.f+.24f*i,-.12f,.955f);
  add(a,a+up*(.2f+.05f*(i%2)),.055f,0,{},i%2?0x3d6b4b:0x9a5a34,0,5);
 }
 p.box(.7f,0,.985f,.5f,.3f,.06f,birch,0xd99a55);
}
void planter(const Place &p){p.box(0,0,.2f,.5f,.5f,.4f,cedar);p.box(0,0,.41f,.4f,.4f,.02f,cedar,0x4a3626);
 for(int i=0;i<5;i++){
  float a=i*TAU/5;V b=p.at(0,0,.4f);
  add(b,b+V{.24f*cos1(a),.24f*sin1(a),.55f+.12f*(i%3)},.075f,.02f,east,cedar,i%2?0x3f8a4c:0x5ba052,5);
 }
}

// An opening from a to b in a wall along `run`, from the sill up. The frame
// covers the sawn log ends. A thin sheet inside it stops walkers.
void window(V a,V b,float z0,float z1,bool centred){
 V run=norm(b-a),out=cross(run,up);float len=root(dot(b-a,b-a));
 bool turned=ab(run.y)>.5f;
 auto bar=[&](float t,float z,float wide,float deep,float tall,U wood){
  V c=a+run*t+up*(z-a.z);
  box(c,turned?deep:wide,turned?wide:deep,tall,wood);
 };
 const float mid=(z0+z1)*.5f,h=z1-z0;
 for(int i=0;i<2;i++){
  bar(i?len-.03f:.03f,mid,.1f,.4f,h,cedar);
  bar(len*.5f,i?z1-.03f:z0+.03f,len,.4f,.1f,cedar);
 }
 int panes=centred?2:int(len/1.15f+.5f);
 for(int i=1;i<panes;i++)if(!centred)bar(len*i/panes,mid,.07f,.1f,h,birch);
 bar(len*.5f,mid,len,.07f,.055f,birch);
 if(!centred)bar(len*.5f,z0+.02f,len+.2f,.5f,.07f,birch);
 for(int i=0;i<panes;i++){
  float l=len*i/panes+.05f,r=len*(i+1)/panes-.05f;
  V p=a+run*l+up*(mid-a.z),q=a+run*r+up*(mid-a.z);
  add(p,q,h*.5f-.05f,.03f,up,birch,0xcfe8f2,7);
 }
}
void curtains(float x,float y,float half,float z0,float z1,U cloth){
 for(int s=-1;s<=1;s+=2)for(int k=0;k<2;k++)
  box({x+s*(half-.1f-.13f*k),y+.24f+.02f*k,(z0+z1)*.5f},.15f,.05f,z1-z0+.16f,cedar,cloth,5);
 box({x,y+.25f,z1+.12f},2*half+.24f,.04f,.04f,oak,0,5);
}
// Logs up to the ridge. The sloping pair hides their stepped ends.
void gable(float x,float y,float w,float top,float peak,float rise){
 Piece g;g.on({x+w*.5f,y,top-.18f},.3f);
 for(int k=0;k<40;k++){
  float z=top+.175f+.35f*k,half=mn(w+.16f,(w+1)*(1-(z+.12f-peak)/rise));
  if(half<.3f)break;
  beam({x-half,y,z},{x+half,y,z},.18f);
 }
 for(int s=-1;s<=1;s+=2)
  beam({x+s*(w+.12f),y,peak+rise*.88f/(w+1)-.26f},{x,y,peak+rise-.26f},.17f,oak);
}
void hang(const House &a,float z){
 if(doorCount>=doorLimit)return;
 const float half=1,tall=2.4f;
 auto &d=doors[doorCount];
 {
  Piece g;
  for(int s=-1;s<=1;s+=2)g.on({a.x+1.23f*s,a.y,z+1.5f});
  g.on({a.x,a.y,z+3.32f});
  d={size,{},{a.x,a.y,z},half,tall,a.paint,0,0};
  for(int s=-1;s<=1;s+=2)box({a.x+s*(half+.09f),a.y,z+1.57f},.18f,.3f,3.14f,cedar);
  box({a.x,a.y,z+tall+.07f},2*half,.24f,.12f,cedar);
  box({a.x,a.y,z+3.1f},2*half,.24f,.12f,cedar);
  for(int i=-1;i<=1;i++)box({a.x+i*half*.5f,a.y,z+2.785f},.05f,.08f,.52f,birch);
  add({a.x-half,a.y,z+2.785f},{a.x+half,a.y,z+2.785f},.25f,.03f,up,birch,0xcfe8f2,7);
  // Contact is thicker than the picture, so the eye never meets the wood.
  for(int k=0;k<2;k++){
   float s=k?1:-1;
   d.leaf[k]=add({a.x+s*half,a.y,z+tall*.5f+.01f},{a.x+s*.004f,a.y,z+tall*.5f+.01f},tall*.5f-.02f,.16f,up,cedar,a.paint,6,1.6f);
  }
 }
 ++doorCount;
}
// Turn the contact of both leaves. They swing on the outer edges.
void pose(Door &d,int state){
 d.state=state;
 for(int k=0;k<2;k++){
  auto &q=parts[d.leaf[k]];
  float s=k?1:-1;
  V hinge={d.at.x+s*d.half,d.at.y,d.at.z+d.tall*.5f+.01f};
  V dir=state?north*float(state):east*-s;
  q.a=hinge;q.b=hinge+dir*(d.half-.004f);q.axis=dir;q.side=up;q.normal=cross(dir,up);
  q.center=(q.a+q.b)*.5f;
 }
}
void house(const House &a,int n){
 const float D=a.depth,z=a.levels==2?1:.35f,top=z+(a.levels-1)*5+4.55f,peak=z+(a.levels==2?9.6f:4.6f),rise=.75f*a.w;
 const int open=a.levels==2?(a.x>0?-1:1):0; // the side facing the great hall
 auto roof=[&](float x){return peak+rise*(1-ab(x-a.x)/(a.w+1));};
 gable(a.x,a.y,a.w,top,peak,rise);gable(a.x,a.y+D,a.w,top,peak,rise);
 for(int s=-1;s<=1;s+=2){
  float u=a.x+s*a.w;
  Piece g;g.on({u,a.y+D*.3f,top-.18f},.3f);
  beam({u,a.y-.1f,top+.175f},{u,a.y+D+.1f,top+.175f},.18f);
  beam({u,a.y-.1f,top+.45f},{u,a.y+D+.1f,top+.45f},.14f);
 }
 if(a.levels==2){
  // The course between the storeys, then a rail around the balcony.
  Piece g;g.on({a.x-a.w,a.y+2,5.38f},.3f);
  for(int k=0;k<2;k++){
   beam({a.x-a.w-.16f,a.y+D*k,5.7f},{a.x+a.w+.16f,a.y+D*k,5.7f},.17f);
   beam({a.x+(k?a.w:-a.w),a.y-.1f,5.7f},{a.x+(k?a.w:-a.w),a.y+D+.1f,5.7f},.17f);
  }
  rail({a.x-a.w+.24f,a.y-1.5f,6},{a.x+a.w-.24f,a.y-1.5f,6});
  for(int s=-1;s<=1;s+=2)rail({a.x+s*(a.w-.12f),a.y-1.46f,6},{a.x+s*(a.w-.12f),a.y-.3f,6});
 }
 for(int l=0;l<a.levels;l++){
  const float h=z+l*5.f,lo=h+1.05f,hi=h+2.8f;
  hang(a,h);
  for(int s=-1;s<=1;s+=2){
   float u=a.x+s*a.w,p=a.x+1.94f*s,q=u-.87f*s;
   {Piece g;g.on({(p+q)*.5f,a.y,h+.9f},.3f);g.on({(p+q)*.5f,a.y,h+2.98f},.3f);
    window({mn(p,q),a.y,lo},{mx(p,q),a.y,lo},lo,hi,true);
    curtains((p+q)*.5f,a.y,ab(p-q)*.5f,lo,hi,(n+l)%3==0?0xc9543f:(n+l)%3==1?0x2f7f86:0xd8a548);}
   if(s==open)continue;
   for(int k=0;k<2;k++){
    float v0=a.y+(k?D*.5f+1.15f:1.15f),v1=a.y+(k?D-1.15f:D*.5f-1.15f);
    Piece g;g.on({u,(v0+v1)*.5f,h+.9f},.3f);g.on({u,(v0+v1)*.5f,h+2.98f},.3f);
    window({u,v0,lo},{u,v1,lo},lo,hi,false);
   }
  }
  // Furniture. (i,j) is east of the middle and north of the front wall.
  const float W=a.w-.2f,B=D-.2f;
  const U cloth=(n+l)%3==0?0xb6493c:(n+l)%3==1?0x2b6f78:0xc48a35,pale=(n+l)%2?0xe5cf9f:0xd9b98a;
  auto facing=[&](float i,float j,V f){return Place{{a.x+i,a.y+j,h},f,cross(f,up)};};
  const V S={0,-1,0},N=north,E=east,O={-1,0,0};
  auto put=[&](float i,float j,auto make){Piece g;g.on({a.x+i,a.y+j,h-.075f},.4f);make();};
  // A lantern on the table that was always here.
  if(lanternCount<lanternLimit){
   Piece g;g.on({a.x,a.y+D-3,h+.87f});
   V p={a.x-1.2f,a.y+D-3,h+.94f};
   box(p+up*.02f,.2f,.2f,.04f,cedar,iron,5);
   for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2)box(p+V{.075f*i,.075f*j,.17f},.018f,.018f,.28f,cedar,iron,5);
   box(p+up*.33f,.21f,.21f,.05f,cedar,iron,5);
   lanterns[lanternCount++]={p+up*.17f,size};
  }
  for(int i=-1;i<=1;i++)put(i*1.05f,D-3.85f,[&]{chair(facing(i*1.05f,D-3.85f,N));});
  put(0,D*.4f,[&]{rug({a.x,a.y+D*.4f-.3f,h},2.9f,2.1f,cloth,pale);});
  if(l){
   // Bedrooms over each wing.
   const float o=a.x>0?1:-1;V f=o>0?O:E;
   for(int k=0;k<2;k++){
    float j=k?12.6f:4.2f;
    put(o*(W-1.12f),j,[&]{bed(facing(o*(W-1.12f),j,f),cloth);});
    put(o*(W-.36f),j+1.25f,[&]{table(facing(o*(W-.36f),j+1.25f,f),.56f,.56f);});
   }
   put(-3.4f,B-.34f,[&]{wardrobe(facing(-3.4f,B-.34f,S),cloth);});
   put(3.4f,B-.3f,[&]{dresser(facing(3.4f,B-.3f,S));});
   put(-3.2f,.55f,[&]{planter(facing(-3.2f,.62f,N));});
   continue;
  }
  if(a.levels==2){
   // A lounge open to the great hall.
   const float o=a.x>0?1:-1;V f=o>0?O:E;
   put(o*(W-.62f),8.5f,[&]{stove(facing(o*(W-.62f),8.5f,f),roof(a.x+o*(W-.62f))+.95f);});
   put(o*(W-.5f),5.2f,[&]{sofa(facing(o*(W-.5f),5.2f,f),cloth);});
   put(o*(W-.5f),11.8f,[&]{sofa(facing(o*(W-.5f),11.8f,f),cloth);});
   put(o*(W-2),5.2f,[&]{table(facing(o*(W-2),5.2f,f),1.1f,.6f);});
   put(o*(W-2),11.8f,[&]{table(facing(o*(W-2),11.8f,f),1.1f,.6f);});
   for(int s=-1;s<=1;s+=2)put(3.5f*s,B-.22f,[&]{bookcase(facing(3.5f*s,B-.22f,S),n*3+s+1);});
   put(3.2f,.62f,[&]{planter(facing(3.2f,.62f,N));});
   put(-3.2f,.62f,[&]{planter(facing(-3.2f,.62f,N));});
   continue;
  }
  const float c=D*.5f;
  put(W-.62f,c,[&]{stove(facing(W-.62f,c,O),roof(a.x+W-.62f)+.95f);});
  switch(n%3){
  case 0: // a home
   put(1.12f-W,c,[&]{bed(facing(1.12f-W,c,E),cloth);});
   put(.36f-W,c-1.25f,[&]{table(facing(.36f-W,c-1.25f,E),.56f,.56f);});
   put(-3.2f,B-.34f,[&]{wardrobe(facing(-3.2f,B-.34f,S),cloth);});
   put(3.2f,B-.22f,[&]{bookcase(facing(3.2f,B-.22f,S),n);});
   put(W-.3f,2.3f,[&]{dresser(facing(W-.3f,2.3f,O));});
   break;
  case 1: // a workshop
   put(.44f-W,c,[&]{bench(facing(.44f-W,c,E),n);});
   put(1.4f-W,c,[&]{stool(facing(1.4f-W,c,E));});
   for(int k=0;k<3;k++)put(3.f+.36f*(k%2),B-.4f-.62f*k,[&]{barrel(facing(3.f+.36f*(k%2),B-.4f-.62f*k,S));});
   put(-3.4f,B-.5f,[&]{crate(facing(-3.4f,B-.5f,S),.8f);});
   put(-2.5f,B-.4f,[&]{crate(facing(-2.55f,B-.4f,S),.58f);});
   put(.4f-W,2.2f,[&]{crate(facing(.5f-W,2.2f,E),.66f);});
   break;
  default: // a tea room
   put(.4f-W,c,[&]{counter(facing(.4f-W,c,E));});
   put(2.6f,2.4f,[&]{table(facing(2.6f,2.4f,N),.9f,.9f);});
   for(int s=-1;s<=1;s+=2)put(2.6f+.72f*s,2.4f,[&]{stool(facing(2.6f+.72f*s,2.4f,E));});
   put(-3.3f,B-.22f,[&]{bookcase(facing(-3.3f,B-.22f,S),n);});
   put(3.4f,B-.4f,[&]{barrel(facing(3.4f,B-.4f,S));});
   put(2.72f,B-.4f,[&]{barrel(facing(2.72f,B-.4f,S));});
  }
  put(-1.95f,.6f,[&]{planter(facing(-1.95f,.62f,N));});
 }
}
// The plan of green() in pinecrest.h: same houses, same order.
void furnish(){
 int n=0;
 for(int s=-1;s<=1;s+=2)house({.5f+14*s,29,5,17,s>0?0x2f6f73u:0x9c4a34u,2},n++);
 for(int s=-1;s<=1;s+=2){
  for(int j=0;j<3;j++)house({s*(33.5f+3*(j%2)),float(10+j*18),4.68f,10,j==1?0x35618au:s==1?0xa8492fu:0x1f6d63u,1},n++);
  house({s*21.f,-37,4.6f,9,s>0?0x2f6f73u:0xa8492fu,1},n++);house({s*35.f,-17,4.6f,9,0x1f6d63,1},n++);
 }
 settle();
}
float sheet[10];
API(villageDoors) int villageDoors(){return doorCount;}
// Middle of the threshold, half width, height, state, swing, standing.
API(villageDoor) float *villageDoor(int i){
 if(U(i)>=U(doorCount))return nullptr;
 auto &d=doors[i];
 sheet[0]=d.at.x;sheet[1]=d.at.y;sheet[2]=d.at.z;sheet[3]=d.half;sheet[4]=d.tall;sheet[5]=float(d.state);sheet[6]=d.swing;
 sheet[7]=!parts[d.leaf[0]].lost();
 return sheet;
}
API(villageLanterns) int villageLanterns(){return lanternCount;}
API(villageLantern) float *villageLantern(int i){
 if(U(i)>=U(lanternCount)||parts[groups[lanterns[i].group].first].lost())return nullptr;
 sheet[0]=lanterns[i].p.x;sheet[1]=lanterns[i].p.y;sheet[2]=lanterns[i].p.z;return sheet;
}
API(turnDoor) void turnDoor(int i,int state){if(U(i)<U(doorCount))pose(doors[i],state);}
API(fittingGroups) int fittingGroups(){return size;}
// Bounds, then the first member and the one past the last.
API(fittingGroup) float *fittingGroup(int i){
 auto &g=groups[i];
 sheet[0]=g.lo.x;sheet[1]=g.lo.y;sheet[2]=g.lo.z;sheet[3]=g.hi.x;sheet[4]=g.hi.y;sheet[5]=g.hi.z;
 sheet[6]=float(g.first);sheet[7]=float(g.last);sheet[8]=g.away;return sheet;
}
float shape[13];
// A member in the layout of a placed timber, whether it stands or not.
API(fittingPose) float *fittingPose(int i){
 auto &q=parts[i];
 shape[0]=q.a.x;shape[1]=q.a.y;shape[2]=q.a.z;shape[3]=q.b.x;shape[4]=q.b.y;shape[5]=q.b.z;shape[6]=q.w;shape[7]=0;shape[8]=4;
 shape[9]=q.side.x;shape[10]=q.side.y;shape[11]=q.side.z;shape[12]=q.t;return shape;
}
API(crowdFitting) void crowdFitting(int i,int on){if(U(i)<U(size))groups[i].crowded=on;}
API(settleFittings) void settleFittings(){settle();}
}
