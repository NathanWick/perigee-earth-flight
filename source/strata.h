// Sparse solid Earth. Each square metre is a vertical run of rock
// minus a sorted union of air spans. Only player cuts are serialized.
// The same half-open spans drive collision, exposure, and meshing.
extern "C" int modified(int,int);
namespace strata {
constexpr float sky=1e7f;
struct Span {float lo,hi,grade;};
constexpr int maxCuts=12;
// Fill strokes are replayed from the same journal as excavation. Deposits
// raise the floor of just one natural void, never the land over its roof.
struct Drill {int x,y,n;Span gaps[maxCuts];int deposits;Span soil[4];};
Drill digs[32768];
int bins[65536],active;
int slot(int i,int j){
 int k=seed(i,j)&65535;
 while(bins[k]){
  auto &a=digs[bins[k]-1];
  if(a.x==i&&a.y==j)break;
  k=(k+1)&65535;
 }
 return k;
}
Drill* find(int i,int j){
 if(!active)return nullptr;
 int t=bins[slot(i,j)];return t?&digs[t-1]:nullptr;
}
// Floor the chart position before narrowing, just as rockStep does.
API(shaftAt) int cut(double x,double y){
 auto a=find(int(__builtin_floor(x)),int(__builtin_floor(y)));return a&&(a->n||a->deposits);
}
void clear(){if(active)memset(bins,0,sizeof bins);active=0;}
// Adjacent cuts touch, so digging a kilometre straight down still
// needs just one span per affected column, regardless of depth.
void insert(Span *p,int &n,Span a){
 int i=0;
 while(i<n&&p[i].hi<a.lo-.001f)i++;
 int k=i;
 while(k<n&&p[k].lo<=a.hi+.001f){
  if(p[k].lo<a.lo){a.lo=p[k].lo;a.grade=p[k].grade;}
  a.hi=mx(a.hi,p[k].hi);k++;
 }
 if(k==i){for(int j=n;j>i;j--)p[j]=p[j-1];n++;}
 else{for(int j=k;j<n;j++)p[i+1+j-k]=p[j];n-=k-i-1;}
 p[i]=a;
}
bool raiseFloor(int,int,float,float *preview=nullptr);
bool canCut(int i,int j){
 // A channel outline describes surface water, not the material below it.
 // Look up actual solid spans in digVolume. Keep foundations and the
 // ocean boundary protected in both preview and committed cuts.
 return !modified(i,j)&&land(i+.5f,j+.5f)>=.93f;
}
// Tagged laser strokes store diameter and absolute centimetres together.
// Existing shafts, passages and fixed grades retain their original values.
// The first five are the original widths. Only ever add to the end, or
// saved strokes would change size. Level stores its radius the same way.
int laserWidth(int &cm){
 constexpr int widths[]={1,2,3,6,10,4,5,7,8,9};
 if(cm<1000000||cm>=1000000+3000000*int(sizeof widths/sizeof *widths))return 0;
 int index=(cm-1000000)/3000000;
 cm-=2500000+3000000*index;
 return widths[index];
}
int excavate(int x,int y,int cm,int op){
 int width=2;
 if(op!=35){int d=laserWidth(cm);if(d)width=d;}
 if(cm< -637100000||cm>900000||active>32768-width*width)return 0;
 float z=cm*.01f;
 int result=0;
 for(int j=y-width/2;j<y+(width+1)/2;j++)for(int i=x-width/2;i<x+(width+1)/2;i++){
  if(!canCut(i,j))continue;
  int k=slot(i,j);
  if(op==35&&raiseFloor(i,j,z)){result++;continue;}
  if(!bins[k]){
   if(op==35)continue;
   auto &d=digs[active];d.x=i;d.y=j;d.n=d.deposits=0;bins[k]=++active;
  }
  auto &d=digs[bins[k]-1];
  if(op==35){
   for(int t=0;t<d.n;t++){
    auto &r=d.gaps[t];
    if(z<=r.lo+.001f||z>r.lo+1.6f)continue;
    if(z>=r.hi-.001f||z>=baseTerrain(x,y)+sculpt::offset(x,y)-.001f){d.n--;for(int a=t;a<d.n;a++)d.gaps[a]=d.gaps[a+1];}
    else r.lo=z;
    result++;break;
   }
  }else{
   float high=z+(op==34?2.65f:.88f);
   for(int t=0;t<d.deposits;t++){
    auto &a=d.soil[t];
    if(z>=a.hi||high<a.lo)continue;
    a.hi=z;result++;
    if(a.hi<=a.lo+.001f)d.soil[t]=d.soil[--d.deposits];
    break;
   }
   bool contained=false,joins=false;
   for(int t=0;t<d.n;t++){
    auto r=d.gaps[t];
    contained|=z>=r.lo&&high<=r.hi;
    joins|=z<=r.hi&&high>=r.lo;
   }
   if(contained||(!joins&&d.n==maxCuts))continue;
   insert(d.gaps,d.n,{z,high,0});result++;
  }
 }
 return result;
}
// A single replayable stroke in the same sparse air columns used for
// tunnelling. Preflight the full footprint before touching any rock.
struct ChamberSlot{int i,j;Span span;};
ChamberSlot chamberPlan[75*75];
API(chamberCells) ChamberSlot* chamberCells(){return chamberPlan;}
int chamber(int x,int y,int cm,bool preview=false){
 if(cm< -637100000||cm>900000||ab(float(x))>30000000||ab(float(y))>15000000)return 0;
 float base=cm*.01f;
 if(baseTerrain(x,y)-base<6)return 0;
 auto &plan=chamberPlan;int count=0,extra=0;
 for(int j=y-37;j<=y+37;j++)for(int i=x-37;i<=x+37;i++){
  float a=i+.5f,b=j+.5f;
  float d=sq(a-x)+sq(b-y);
  if(d>37*37||modified(i,j)||land(a,b)<.93f)continue;
  float radius=35+4*(noise(a*.16f,b*.16f)-.5f);
  if(d>=radius*radius)continue;
  float height=3.8f+26*root(1-d/(radius*radius))+2*(noise(a*.07f,b*.07f)-.5f);
  float top=mn(base+height,baseTerrain(a,b)+sculpt::offset(a,b)-3);
  if(top<base+2.4f)continue;
  auto *old=find(i,j);
  if(!old)extra++;
  else{
   bool full=false,joins=false;
   for(int k=0;k<old->n;k++){
    auto g=old->gaps[k];full|=g.lo<=base&&g.hi>=top;joins|=g.lo<=top&&g.hi>=base;
   }
   if(full)continue;
   if(!joins&&old->n==maxCuts)return 0;
  }
  plan[count++]={i,j,{base,top,0}};
 }
 if(active+extra>32768)return 0;
 if(preview)return count;
 for(int n=0;n<count;n++){
  auto &a=plan[n];int &index=bins[slot(a.i,a.j)];
  if(!index){index=++active;auto &d=digs[index-1];d.x=a.i;d.y=a.j;d.n=d.deposits=0;}
  auto &d=digs[index-1];insert(d.gaps,d.n,a.span);
 }
 return count;
}
API(chamberPreview) int chamberPreview(int x,int y,int cm){return chamber(x,y,cm,true);}
struct Column {
 float skin,line,water,stream,light,originalBed;
 bool breach,lava,still;
 int n;
 Span air[maxCuts+7];
 void add(Span a){insert(air,n,a);}
 Span top()const{return air[n-1];}
 float base(Span a,float y)const{return a.lo+a.grade*(y-fl(y)-.5f);}
};
// Sample only nearby depth bands. The void field depends on world
// coordinates and unedited overburden, never on a dig or camera seed.
bool pocket(int i,int j,int k,float skin,Span &s){
 float z=k*48.f-19;
 if(z+8>=skin)return false;
 float a=i*.046f+float((hash(k+55)&2047)),b=j*.046f+float((hash(k+106)&2047));
 float w=noise(a*.44f,b*.44f);
 float vein=noise(a+w*1.3f,b-.9f*w);
 float room=sm(.52f,.84f,w);
 float width=.114f+room*.16f-ab(vein-.5f)+.09f*(noise(a*2.7f,b*2.7f)-.5f);
 if(width<=0)return false;
 float bed=z+fl(5*w+3*noise(a*.74f,b*.74f))-3;
 float roof=mn(skin-5,bed+3+fl(7*sm(0,.19f,width)+3*room));
 if(roof<bed+2.5f)return false;
 s={bed,roof,0};return true;
}
int band(float z){return int(fl((z+36)/48));}
Column section(int i,int j,int slice){
 Column c{};c.water=-100;c.line=-1e7f;
 float x=i+.5f,y=j+.5f;
 auto s=hollows::site(x,y);
 // Use the same graded terrain as skin(), including roads and public lots.
 float rock=baseTerrain(x,y);
 c.skin=rock+sculpt::offset(x,y);c.n=0;c.lava=false;
 if(hollows::zone(s)&&s.y>=0&&s.y<=hollows::length&&land(x,y)>.92f){
  c.lava=s.lava;
  bool trunk=hollows::side(s,0)<0,extension=hollows::wing(s);
  if(trunk||extension){
   float a=hollows::floor(s.y-.5f,s,0),b=hollows::floor(s.y+.5f,s,0);
   float bed=(a+b)*.5f,roof=trunk?hollows::roof(s,0):bed;
   float grade=b-a;
   if(extension){
    auto &row=hollows::survey(s);
    auto g=hollows::gallery(row,s.x);
    float u=(s.x-row.centre)*row.dir;
    // Keep the main paths and the historic thin roofs intact.
    if(u>3&&(!trunk||g.shore> -5)){
     bed=g.bed;
     if(g.shore> -6)grade=0;
    }
    float envelope=rock-2.9f;
    if(g.throat<6)envelope=mix(envelope,rock+1.1f,sm(6,3,g.throat));
    float ceiling=mn(g.ceiling,envelope);
    if(g.throat<7)ceiling=mix(ceiling,envelope,sm(7,3,g.throat));
    float width=sm(-.5f,3.5f,g.edge);
    roof=mx(roof,mix(bed+3.1f,ceiling,width));
    c.line=g.water;c.water=g.shore;c.light=g.light;c.stream=g.stream;
    // The downhill reach can supply water, the level part of the
    // chamber stores it. Even a lake with an inlet has a finite bed.
    c.still=row.still||(row.wet&&row.flow==0);c.originalBed=bed;
    if(c.still)c.stream=0;
    if(c.still)c.water=mn(c.water,(c.line-bed)*2.27f);
   }
   if(roof>bed+2.1f)c.add({bed,roof,grade});
  }
  if(hollows::side(s,1)<0){
   float a=hollows::floor(s.y-.5f,s,1),b=hollows::floor(s.y+.5f,s,1);
   c.add({(a+b)*.5f,hollows::roof(s,1),b-a});
  }
 }
 // Retain the stone between surveyed routes. Deeper rock and all
 // other dry land can carry the branching fracture field.
 for(int t=slice-1;t<=slice+1;t++){
  Span a;
  if(pocket(i,j,t,rock,a)&&(!hollows::zone(s)||a.hi<hollows::floor(s.y,s,1)-5))c.add(a);
 }
 auto d=find(i,j);
 if(d){
  for(int k=0;k<d->deposits;k++)for(int t=0;t<c.n;t++){
   auto &a=c.air[t];auto &v=d->soil[k];
   if(ab(a.lo-v.lo)<.015f){a.lo=mn(a.hi-.025f,v.hi);a.grade=0;}
  }
  for(int k=0;k<d->n;k++)c.add(d->gaps[k]);
 }
 c.add({c.skin,sky,0});
 c.breach=c.top().lo<c.skin-.001f;
 return c;
}
bool raiseFloor(int i,int j,float z,float *preview){
 auto c=section(i,j,band(z));
 for(int t=0;t<c.n;t++){
  Span a=c.air[t];
  if(a.hi>=sky||z<=a.lo+.001f||z>a.lo+1.6f||z>=a.hi-.15f)continue;
  int k=slot(i,j);
  if(!bins[k]){
   if(preview){*preview=a.lo;return true;}
   auto &d=digs[active];d.x=i;d.y=j;d.n=d.deposits=0;bins[k]=++active;
  }
  auto &d=digs[bins[k]-1];
  // Restore excavated rock first, using the original backfill semantics.
  for(int b=0;b<d.n;b++)if(d.gaps[b].lo<=a.lo+.001f&&d.gaps[b].hi>a.lo)return false;
  for(int b=0;b<d.deposits;b++)if(ab(d.soil[b].hi-a.lo)<.015f){
   if(preview)*preview=a.lo;else d.soil[b].hi=z;return true;
  }
  if(d.deposits==4)return false;
  if(preview)*preview=a.lo;else d.soil[d.deposits++]={a.lo,z,0};return true;
 }
 return false;
}
float skin(float x,float y){return baseTerrain(x,y)+sculpt::offset(x,y);}
API(buriedDepth) float buriedDepth(float x,float y,float z){return mx(0,baseTerrain(x,y)-z);}
float ground(float x,float y){
 if(cut(x,y)||hollows::tube(fl(x)+.5f,fl(y)+.5f)){
  auto c=section(fl(x),fl(y),band(skin(x,y)));
  if(c.breach)return c.base(c.top(),y);
 }
 return skin(x,y);
}
float cover(float x,float y){
 float h=skin(x,y);
 auto c=section(fl(x),fl(y),band(h));
 if(c.breach)return -1;
 if(c.n<2)return 10000;
 return c.skin-c.air[c.n-2].hi;
}
float foot(float x,float y,float at){
 float h=skin(x,y);
 if(!cut(x,y)&&!hollows::tube(fl(x)+.5f,fl(y)+.5f)&&at>h-4)return h;
 auto c=section(fl(x),fl(y),band(at));
 for(int i=c.n-2;i>=0;i--){
  auto r=c.air[i];float z=c.base(r,y);
  if(at>=z-1.05f&&at<r.hi)return z;
 }
 return c.breach?c.base(c.top(),y):h;
}
float ceiling(float x,float y,float z){
 if(!cut(x,y)&&!hollows::tube(fl(x)+.5f,fl(y)+.5f)&&z>skin(x,y)-4)return 10000;
 auto c=section(fl(x),fl(y),band(z));
 for(int i=0;i<c.n-1;i++){
  auto a=c.air[i];
  if(z>=c.base(a,y)-.12f&&z<a.hi)return a.hi;
 }
 return 10000;
}
bool solid(int i,int j,float z){
 auto c=section(i,j,band(z));
 for(int k=0;k<c.n;k++)if(z>=c.air[k].lo&&z<c.air[k].hi)return false;
 return true;
}
}
