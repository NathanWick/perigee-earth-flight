// What a loose rock looks like, and what a boot, a wheel or an animal meets.
// One rule makes both. A rock is a handful of flat breaks around a middle,
// rounded by the weather. The mesh follows that rule, and the height under a
// boot is read from the same mesh, so nobody stands on air or sinks in.
// public/rocks.js draws these meshes on the graphics card. Without one the
// engine draws their coarse levels itself.
namespace boulders {
// Blocks, rounded stones, layered slabs and leaning shards, three of each.
enum Family {Block,Round,Slab,Shard};
constexpr int shapes=12,levels=5,points=2562,faces=20*341;
// Points of a coarser level come first, so all levels share one list. A point
// also knows where it lies while its level is still missing: halfway between
// its two parents. The drawer slides it from there and nothing pops.
struct Point {short x,y,z,level,cx,cy,cz,spare;signed char nx,ny,nz,shade,mx,my,mz,dark;};
constexpr float unitStep=1/8192.f;
struct Model {Point p[points];float top;};
Model models[shapes];
// What public/rocks.js needs to carve the fine surface of a shape itself: the
// cuts, then the seam, the powers and how the shape was scaled to one metre.
struct Carving {float cuts[28*12],seam[4],scale[4],stretch[4],facts[4];U id;float spare[3];};
Carving carvings[shapes];
unsigned short corner[faces*3];
int first[levels+1],known[levels];
int parents[points][2];
V ways[points];
constexpr int side=41;
constexpr float reach=1.5f;
float relief[shapes][side*side];
float smoothed=-1;
U edition=1;
// Weather takes the edges off. Every rock has seen the same number of years.
float smoothness(){float y=ages::since(0);return y/(y+220);}

void ball(){
 const float g=1.618034f;
 const V start[12]={{-1,g,0},{1,g,0},{-1,-g,0},{1,-g,0},{0,-1,g},{0,1,g},{0,-1,-g},{0,1,-g},{g,0,-1},{g,0,1},{-g,0,-1},{-g,0,1}};
 constexpr unsigned char f[60]={0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1};
 int n=12;
 for(int i=0;i<12;i++){ways[i]=norm(start[i]);parents[i][0]=parents[i][1]=i;}
 for(int i=0;i<60;i++)corner[i]=f[i];
 first[0]=0;first[1]=60;known[0]=12;
 for(int l=1;l<levels;l++){
  // Each edge is met twice. An open table finds its middle again.
  static int key[8192],mid[8192];
  for(int i=0;i<8192;i++)key[i]=-1;
  auto middle=[&](int a,int b){
   if(a>b){int t=a;a=b;b=t;}
   int k=a*points+b,h=hash(k)&8191;
   while(key[h]>=0&&key[h]!=k)h=(h+1)&8191;
   if(key[h]<0){key[h]=k;mid[h]=n;parents[n][0]=a;parents[n][1]=b;ways[n]=norm(ways[a]+ways[b]);n++;}
   return mid[h];
  };
  int o=first[l];
  for(int i=first[l-1];i<first[l];i+=3){
   int a=corner[i],b=corner[i+1],c=corner[i+2],u=middle(a,b),v=middle(b,c),w=middle(c,a);
   int next[12]={a,u,w,u,b,v,w,v,c,u,v,w};
   for(int k:next)corner[o++]=k;
  }
  first[l+1]=o;known[l]=n;
 }
}
float lattice(V p,U id){
 int i=fl(p.x),j=fl(p.y),k=fl(p.z);
 float u=p.x-i,v=p.y-j,w=p.z-k;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);
 auto at=[&](int a,int b,int c){return rand1(seed(i+a,j+b)^hash(U(k+c)*0x9e3779b1u+id));};
 auto plane=[&](int c){return mix(mix(at(0,0,c),at(1,0,c),u),mix(at(0,1,c),at(1,1,c),u),v);};
 return mix(plane(0),plane(1),w)*2-1;
}
// One flat break. Part of it has come off along a ragged line, as stone does:
// beyond that line the surface lies a step deeper. public/rocks.js reads these
// twelve numbers too, and makes the fine surface by the same rule (carving).
// Stone breaks in flat scars that meet in sharp ridges. Every cell of a loose
// lattice has a scar with a lean of its own, and the deepest one wins.
float scars(V p,U id){
 const int i=fl(p.x),j=fl(p.y),k=fl(p.z);float best=9;
 for(int c=-1;c<=1;c++)for(int b=-1;b<=1;b++)for(int a=-1;a<=1;a++){
  const U h=seed(i+a,j+b)^hash(U(k+c)*0x9e3779b1u+id);
  const V q{p.x-i-a-rand1(h),p.y-j-b-rand1(h+1),p.z-k-c-rand1(h+2)};
  best=mn(best,.6f*dot(q,q)+.55f*(q.x*(rand1(h+3)*2-1)+q.y*(rand1(h+4)*2-1)+q.z*(rand1(h+5)*2-1))+.3f*rand1(h+6));
 }
 return best;
}
struct Cut {V n;float away;V run;float at,drop,spare[3];};
struct Rule {
 static constexpr int most=28;
 Cut cuts[most];int n=0;int sharp;V seam;float seamAt;Family family;U id;V stretch;
 float r(int k)const{return rand1(id+k);}
 void add(V v,float away,float drop=0){
  const int k=100+7*n;v=norm(v);
  const V side=norm(cross(v,ab(v.z)<.9f?V{0,0,1}:V{1,0,0})),rise=cross(v,side);const float a=TAU*r(k);
  cuts[n++]={v,away,side*cos1(a)+rise*sin1(a),.36f*(r(k+1)-.42f),drop*(.55f+.9f*r(k+2))};
 }
 Rule(int shape):family(Family(shape%4)),id(hash(U(shape)*7919u+31)){
  const bool round=family==Round;
  const int around=round?7:family==Shard?4:5;
  const float turn=TAU*r(1),step=round?0:family==Slab?.07f:.11f;
  sharp=round?5:7; // the edges, as a power of two
  stretch={1.10f+.22f*r(2),.80f+.14f*r(3),1};
  for(int i=0;i<around;i++){
   float a=turn+TAU*(i+.75f*(r(10+i)-.5f))/around;
   float rise=family==Slab?-.05f+.25f*r(20+i):family==Shard?.18f+.40f*r(20+i):-.02f+.48f*r(20+i);
   add({cos1(a),sin1(a),rise},(round?.92f:.76f)+.30f*r(30+i),step);
  }
  const int bevels=round?5:family==Block?3:2;
  for(int i=0;i<bevels;i++){
   float a=turn+1.1f+TAU*(i+.7f*r(40+i))/bevels;
   add({cos1(a),sin1(a),.75f+.9f*r(50+i)},family==Slab?.66f+.10f*r(60+i):.76f+.2f*r(60+i),step);
  }
  // The top leans, more on a block than on a slab.
  const float lean=family==Slab?.22f:round?.4f:.75f;
  add({lean*(r(70)-.5f),lean*(r(71)-.5f),1},family==Slab?.40f:family==Shard?.98f:.70f,step*.7f);
  add({.1f,0,-1},.62f);
  for(int i=0;i<4;i++){float a=turn+.4f+i*TAU/4;add({cos1(a),sin1(a),-.55f},.95f);}
  // Corners break off first. Wherever the stone reaches out farthest a small
  // plane takes the tip away.
  for(int i=0;i<(round?3:6);i++){
   V tip;float far=0;
   for(int k=0;k<40;k++){
    const V d=norm(V{r(300+k+41*i)-.5f,r(400+k+41*i)-.5f,.62f*r(500+k+41*i)});float q=0;
    for(int j=0;j<n;j++)q=mx(q,dot(cuts[j].n,d)/cuts[j].away);
    if(1/q>far){far=1/q;tip=d;}
   }
   add(tip+V{.34f*(r(600+i)-.5f),.34f*(r(610+i)-.5f),.34f*(r(620+i)-.5f)},far*(.80f+.12f*r(630+i)));
  }
  float a=TAU*r(80);seam=norm(V{cos1(a),sin1(a),.5f*(r(81)-.5f)});seamAt=.5f*(r(82)-.5f);
 }
 // How far the surface is from the middle that way. Broad faces stay calm:
 // steps, chips and cracks sit on them in few places.
 float radius(V d,float worn)const{
  const float keen=1-.7f*worn;const bool round=family==Round;
  float first=0,second=0,sum=0,away[most];
  for(int i=0;i<n;i++)first=mx(first,dot(cuts[i].n,d)/cuts[i].away);
  V p=d*(1/first);
  // Broken lines run straight for a while and then turn, as scars meet.
  const float turns=scars(p*1.5f,id+90),notch=scars(p*4.1f,id+91),ragged=.75f*(turns-.15f)+.22f*(notch-.15f);
  first=0;
  for(int i=0;i<n;i++){
   const auto &c=cuts[i];
   away[i]=c.away*(1-c.drop*keen*sm(0,.045f,dot(p,c.run)-c.at+ragged));
   const float q=dot(c.n,d)/away[i];if(q>first){second=first;first=q;}else second=mx(second,q);
  }
  // High powers by squaring: the smallest distance to a
  // break wins, with a rounded edge between two. Years round it further.
  for(int i=0;i<n;i++){float q=dot(cuts[i].n,d)/(away[i]*first);if(q<=.3f)continue;for(int k=0;k<sharp;k++)q*=q;sum+=q;}
  for(int k=0;k<sharp;k++)sum=root(sum);
  float r=1/(first*sum);
  if(worn>0){
   float soft=0;
   for(int i=0;i<n;i++){float q=dot(cuts[i].n,d)/cuts[i].away;if(q<=0)continue;for(int k=0;k<2;k++)q*=q;soft+=q;}
   r=mix(r,1.18f/root(root(soft)),worn*.8f);
  }
  p=d*r;
  // Scars cover the broken sides. They are deepest where two faces meet, so
  // the middle of a face stays calm.
  const float edge=sm(.74f,.97f,second/first);
  r*=1+keen*(round?.24f:family==Slab?.07f+.07f*edge:.15f+.12f*edge)*(mn(.30f,scars(p*(round?1.5f:2.1f),id+7))-.20f)-(round?.03f:.012f)*lattice(p*1.7f,id+13);
  // One old crack runs through every other block.
  if(!round&&id%2){
   const float gap=ab(dot(p,seam)-seamAt+.5f*(turns-.15f)+.16f*(notch-.15f));
   r*=1-.045f*keen*sm(.028f,.004f,gap);
  }
  if(family==Slab){
   // Beds of unlike hardness. Each stands out or back as a whole.
   const float bed=(p.z+.10f*p.x+.02f*lattice(p*2.3f,id+11))*8.5f+40,k=fl(bed),f=bed-k;
   const float here=rand1(id+700+int(k)),next=rand1(id+701+int(k));
   r*=1-.115f*keen*mix(here,next,sm(.86f,1,f))*sm(.90f,.45f,d.z)-.03f*keen*sm(.10f,0,mn(f,1-f))*sm(.9f,.45f,d.z);
  }
  return r;
 }
};
short thousandth(float v){return short(mx(-32767,mn(32767,v/unitStep)));}
signed char tenth(float v){return (signed char)(127*mx(-1,mn(1,v)));}
void carve(int shape,float worn){
 static V at[points],n[points];
 const Rule rule(shape);
 auto &m=models[shape];
 float crown=0,wide=0;int rim=0;
 for(int i=0;i<points;i++){
  // More points above the ground than below it.
  V d=ways[i];float up=d.z,k=up<0?1:mix(1.f,.80f,up*(1-up)*4);
  d=norm(V{d.x,d.y,up*k+.10f});
  at[i]=d*rule.radius(d,worn);
  at[i]=at[i]*rule.stretch;at[i].z+=.06f;
 }
 crown=0;
 for(int i=0;i<points;i++){
  if(sq(at[i].x)+sq(at[i].y)<.03f)crown=mx(crown,at[i].z);
  if(ab(at[i].z)<.10f){wide+=root(sq(at[i].x)+sq(at[i].y));rim++;}
 }
 wide/=mx(1,rim);
 // A slab stays low and a shard stands up.
 const float tall=(rule.family==Slab?.85f:rule.family==Shard?1.30f:1.12f)/crown;
 m.top=0;
 for(int i=0;i<points;i++){at[i]=at[i]*V{1/wide,1/wide,tall};n[i]={};m.top=mx(m.top,at[i].z);}
 for(int i=first[levels-1];i<first[levels];i+=3){
  int a=corner[i],b=corner[i+1],c=corner[i+2];V v=cross(at[b]-at[a],at[c]-at[a]);
  n[a]=n[a]+v;n[b]=n[b]+v;n[c]=n[c]+v;
 }
 for(int i=0;i<points;i++)n[i]=norm(n[i]);
 {
  auto &c=carvings[shape];static_assert(sizeof(Cut)==48);
  for(int i=0;i<Rule::most*12;i++)c.cuts[i]=i<rule.n*12?((const float*)rule.cuts)[i]:0;
  const float list[]={rule.seam.x,rule.seam.y,rule.seam.z,rule.seamAt,1/wide,1/wide,tall,worn,rule.stretch.x,rule.stretch.y,1,0,float(rule.n),float(rule.sharp),float(rule.family),0};
  for(int i=0;i<16;i++)c.seam[i]=list[i];
  c.id=rule.id;
 }
 // Hollows and the foot are darker. A point below its neighbours is hollow.
 static float hollow[points];static int near[points];
 for(int i=0;i<points;i++){hollow[i]=0;near[i]=0;}
 for(int i=first[levels-1];i<first[levels];i++){
  int j=i%3==2?i-2:i+1,a=corner[i],b=corner[j];V d=at[b]-at[a];float q=dot(n[a],d)/mx(1e-4f,root(dot(d,d)));
  hollow[a]+=q;hollow[b]-=dot(n[b],d)/mx(1e-4f,root(dot(d,d)));near[a]++;near[b]++;
 }
 for(int i=0;i<points;i++){
  auto &p=m.p[i];const V q=at[i];
  const float bend=hollow[i]/mx(1,near[i]);
  float shade=(.86f-2.6f*mx(0,bend)+1.1f*mx(0,-bend))*mix(.40f,1,sm(-.08f,.42f,q.z))*mix(.66f,1,sm(-.5f,.35f,n[i].z));
  p.x=thousandth(q.x);p.y=thousandth(q.y);p.z=thousandth(q.z);
  p.nx=tenth(n[i].x);p.ny=tenth(n[i].y);p.nz=tenth(n[i].z);p.shade=tenth(sat(shade));p.level=0;p.spare=0;
 }
 for(int l=0;l<levels;l++)for(int i=l?known[l-1]:0;i<known[l];i++){
  auto &p=m.p[i];const auto &a=m.p[parents[i][0]],&b=m.p[parents[i][1]];
  p.level=l;p.cx=(a.x+b.x)/2;p.cy=(a.y+b.y)/2;p.cz=(a.z+b.z)/2;
  V v=norm(V{float(a.nx+b.nx),float(a.ny+b.ny),float(a.nz+b.nz)});
  p.mx=tenth(v.x);p.my=tenth(v.y);p.mz=tenth(v.z);p.dark=(a.shade+b.shade)/2;
 }
 // The height of the surface over a small grid, from the faces themselves.
 auto *h=relief[shape];
 for(int i=0;i<side*side;i++)h[i]=-9;
 constexpr float cell=2*reach/(side-1);
 for(int i=first[levels-2];i<first[levels-1];i+=3){
  V a=at[corner[i]],b=at[corner[i+1]],c=at[corner[i+2]];
  float area=(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);if(area<1e-7f)continue;
  int u0=mx(0,fl((mn(a.x,mn(b.x,c.x))+reach)/cell)),u1=mn(side-1,fl((mx(a.x,mx(b.x,c.x))+reach)/cell)+1);
  int v0=mx(0,fl((mn(a.y,mn(b.y,c.y))+reach)/cell)),v1=mn(side-1,fl((mx(a.y,mx(b.y,c.y))+reach)/cell)+1);
  for(int v=v0;v<=v1;v++)for(int u=u0;u<=u1;u++){
   float x=u*cell-reach,y=v*cell-reach;
   float s=((b.x-a.x)*(y-a.y)-(b.y-a.y)*(x-a.x))/area,t=((c.y-a.y)*(x-a.x)-(c.x-a.x)*(y-a.y))/area;
   if(s<-.001f||t<-.001f||s+t>1.001f)continue;
   h[u+side*v]=mx(h[u+side*v],a.z+(b.z-a.z)*t+(c.z-a.z)*s);
  }
 }
}
void ready(){
 if(!known[0])ball();
 const float worn=smoothness();
 // A change too small to see is not worth new meshes.
 if(smoothed>=0&&ab(worn-smoothed)<.03f)return;
 smoothed=worn;++edition;
 for(int i=0;i<shapes;i++)carve(i,worn);
}
API(boulderModels) Model* boulderModels_(){ready();return models;}
API(boulderCarvings) Carving* boulderCarvings_(){ready();return carvings;}
API(boulderCarvingBytes) int boulderCarvingBytes_(){return sizeof(Carving);}
API(boulderFaces) unsigned short* boulderFaces_(){ready();return corner;}
API(boulderSpan) int boulderSpan_(int level){ready();return first[level];}
API(boulderShapes) int boulderShapes_(){return shapes;}
API(boulderBytes) int boulderBytes_(){return sizeof(Model);}
API(boulderEdition) U boulderEdition_(){ready();return edition;}

int shapeOf(U id){return hash(id+77)%shapes;}
// How a rock lies: its place, how wide and tall, its turn, and the slope it
// follows. The slope keeps its foot in the ground on a hillside.
struct Rest {double x,y;float z,wide,tall,turn,dx,dy;int shape;};
// Height of the stone over a point, measured from the foot. -9 beside it.
float over(const Rest &r,double x,double y){
 const float u=float(x-r.x),v=float(y-r.y),c=cos1(r.turn)/r.wide,s=sin1(r.turn)/r.wide;
 const float a=(u*c+v*s+reach)*(side-1)/(2*reach),b=(v*c-u*s+reach)*(side-1)/(2*reach);
 if(a<0||b<0||a>=side-1||b>=side-1)return -9;
 ready();
 const int i=int(a),j=int(b);const float *h=relief[r.shape]+i+side*j;
 const float low=mn(mn(h[0],h[1]),mn(h[side],h[side+1])),high=mx(mx(h[0],h[1]),mx(h[side],h[side+1]));
 if(high<-8)return -9;
 // At the rim the grid ends between two points. The nearer one decides.
 const float q=low<-8?h[int(a-i+.5f)+side*int(b-j+.5f)]:mix(mix(h[0],h[1],a-i),mix(h[side],h[side+1],a-i),b-j);
 return q<-8?-9:q*r.tall+r.dx*u+r.dy*v;
}
// How far out the stone still rises that high, on the side of x,y.
float flank(const Rest &r,double x,double y,float rise){
 float u=float(x-r.x),v=float(y-r.y),d=root(u*u+v*v);
 if(d<.001f){u=1;v=0;d=1;}
 for(int k=0;k<=18;k++){float q=r.wide*(1.38f-.0766f*k);if(over(r,r.x+u/d*q,r.y+v/d*q)>=rise)return q;}
 return 0;
}

// Natural stone, none of it blue or orange.
V colour(U id){
 constexpr U tones[]={0x928d84,0x9b8f7c,0x84868a,0xa59379,0xaaa69b,0x77736e};
 return rgb(tones[hash(id+9)%6])*(.86f+.24f*rand1(id+19));
}
struct Paint {V base,top;float snow;};
Paint dress(U id,float snow,float years,float damp){
 V c=colour(id);
 return {ages::worn(c,ages::Stone,years,damp,.6f*rand1(id+13)),ages::worn(c*1.1f,ages::Stone,years,damp,1),snow};
}
bool live;
// The engine's own drawing, for computers without a graphics card, other
// planets, and the shadows by lamplight.
void draw(V at,float wide,float tall,int shape,const Paint &paint,int level,float dx=0,float dy=0){
 ready();
 auto &m=models[shape];
 auto place=[&](const Point &p){V q{p.x*unitStep*wide,p.y*unitStep*wide,p.z*unitStep*tall};
  V w=axisX*q.x+axisY*q.y+axisZ*q.z;w.z+=dx*w.x+dy*w.y;return at+w;};
 for(int i=first[level];i<first[level+1];i+=3){
  const auto &a=m.p[corner[i]],&b=m.p[corner[i+1]],&c=m.p[corner[i+2]];
  if(a.z<-900&&b.z<-900&&c.z<-900)continue; // in the ground
  if(gpu&&!shadowPass){
   // Light every corner by its own direction, so the stone looks round.
   auto corner=[&](const Point &p){
    V n=axisX*(p.nx/(wide*dot(axisX,axisX)))+axisY*(p.ny/(wide*dot(axisY,axisY)))+axisZ*(p.nz/(tall*dot(axisZ,axisZ)));
    n.x-=dx*n.z;n.y-=dy*n.z;n=norm(n);
    V col=mix(paint.base,paint.top,sm(.35f,.85f,n.z))*(.55f+.5f*p.shade/127.f);
    return bead(place(p),sheen(n,mix(col,rgb(0xeaf5ff),paint.snow*sm(.40f,.72f,n.z))));
   };
   soft(corner(a),corner(b),corner(c));continue;
  }
  float up=(a.nz+b.nz+c.nz)*(1/381.f),dark=(a.shade+b.shade+c.shade)*(1/381.f);
  V col=mix(paint.base,paint.top,sm(.35f,.85f,up))*(.55f+.5f*dark);
  col=mix(col,rgb(0xeaf5ff),paint.snow*sm(.40f,.72f,up));
  surface(place(a),place(b),place(c),col);
 }
}
// Code 65 tells the shader that this is stone (stoneCoat in alpine.js).
// Not 64: that is everything that glows.
void grain(int start){
 if(!live||!gpu||shadowPass)return;
 for(int k=start;k<count;k++)verts[k].c=(verts[k].c&0xffffff)|(65u<<24);
}
// A stone that belongs to something else, such as the bed of an ore. It is
// one metre wide in the axes of the moment.
void part(V at,V size,V col,U id,int level){
 const int start=count;const V x=axisX,y=axisY;
 axisY=y*(size.y/size.x);
 draw(at,size.x,size.z,shapeOf(id),{col,col*1.12f,0},level);
 axisY=y;grain(start);
}
// A stone in the room that a plan gives it, half its size each way.
void filling(V middle,V size,V col,U id,int level){part(middle-axisZ*(.3f*size.z),{size.x,size.y,1.3f*size.z},col,id,level);}
bool carded(){return live&&gpu&&!planet::barren();}
// Rocks that somebody carries, threw or set down. The card draws the same
// mesh in the pose it is in, so a rock never changes when it is picked up.
struct Held {V at;float wide;V x;float tall;V y;float shape;V z;float seed;float base,top,kind,chosen;};
Held held[256];int hands;
bool chosen;
API(boulderHeld) Held* boulderHeld_(){return held;}
API(boulderHands) int boulderHands_(){return hands;}
bool hand(V at,float wide,float tall,U id,float years,float damp){
 if(!carded()||shadowPass||hands>=256)return false;
 const Paint p=dress(id,0,years,damp);const int s=shapeOf(id);
 const V eyeward=at-(eye-modelTile)+modelTail-cameraTail;
 held[hands++]={eyeward,wide,axisX,tall,axisY,float(s),axisZ,rand1(id+404),float(pack(p.base)&0xffffff),float(pack(p.top)&0xffffff),float(s%4),float(chosen)};
 return true;
}
}
