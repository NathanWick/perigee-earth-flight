// The colour of the finished ground and rooftops seen from straight above.
// One 32 x 32 block feeds the live camera's detail pages, and the approach
// survey that takes over near space, so a place keeps its look as you climb.
namespace overhead {
constexpr int side=32,parts=4,fine=side*parts;
// Public parts keep their own index. Pinecrest's stock follows them.
struct Roof {int i,j,step;U key,cells[side*side];};
Roof roofs[64];
float top[fine*fine];
U skin[fine*fine];
// Match the daylight response of the same horizontal face in surface().
U lit(V color,V n){
 if(n.z<0)n=n*(-1);
 return pack(light(color,sat(dot(n,sun)*.78f+.2f+n.z*.18f)));
}
V facing(const framewood::Timber &q){
 if(!q.t)return {0,0,1};
 V n=ab(q.normal.z)>=ab(q.side.z)?q.normal:q.side;
 return ab(n.z)>=ab(q.axis.z)?n:q.axis;
}
void stamp(const framewood::Timber &q,V color,float west,float south,float cell,bool round=false){
 float dx=round?q.w:q.extent({1,0,0}),dy=round?q.t:q.extent({0,1,0});
 int l=mx(0,-fl(-((q.center.x-dx-west)/cell-.5f))),r=mn(fine-1,fl((q.center.x+dx-west)/cell-.5f));
 int b=mx(0,-fl(-((q.center.y-dy-south)/cell-.5f))),t=mn(fine-1,fl((q.center.y+dy-south)/cell-.5f));
 if(l>r||b>t)return;
 U tone=lit(color,facing(q));
 for(int j=b;j<=t;j++)for(int i=l;i<=r;i++){
  float x=west+(i+.5f)*cell,y=south+(j+.5f)*cell,lo,hi;
  if(round){
   if(sq((x-q.center.x)/dx)+sq((y-q.center.y)/dy)>1)continue;
   hi=q.center.z+q.length*.5f;
  }else if(!q.interval(x,y,lo,hi))continue;
  int k=i+j*fine;
  if(hi>top[k]){top[k]=hi;skin[k]=tone;}
 }
}
U stockKey(){return revision*31+impactRevision*7+commons::size*3+framewood::total+(framewood::complete?1:0)+(ages::shown()/3)*13;}
// Alpha is the share of the cell under a roof, deck, canopy or bridge.
Roof &block(int bi,int bj,int step){
 auto &r=roofs[(U(bi)*73+U(bj)*31+U(step)*7)&63];
 U key=stockKey();
 if(r.step==step&&r.i==bi&&r.j==bj&&r.key==key)return r;
 r.i=bi;r.j=bj;r.step=step;r.key=key;
 memset(r.cells,0,sizeof r.cells);
 float west=float(bi*side)*step,south=float(bj*side)*step,width=side*step;
 float x=west+width*.5f,y=south+width*.5f,cell=float(step)/parts;
 bool town=framewood::total&&ab(x)<460+width*.5f&&ab(y)<460+width*.5f,built=false;
 if(commons::ready)for(int i=0;i<commons::nSites;i++)built|=commons::apron(x,y,commons::sites[i])<40+width*.5f;
 if(!town&&!built&&!adrift::size)return r;
 for(auto &z:top)z=-1e9f;
 if(built)for(int i=0;i<commons::size;i++){
  if(i%commons::batch==0){
   const auto &a=commons::bounds[i/commons::batch];
   if(mx(ab(a.center.x-x),ab(a.center.y-y))>a.radius+width*.5f){i+=commons::batch-1;continue;}
  }
  auto &q=commons::parts[i];
  if(q.style==commons::Moving||q.style==commons::Leaf||q.style==commons::Inside||q.style==commons::Proxy||q.lost())continue;
  stamp(q,commons::aged(q,i),west,south,cell,q.style==commons::Foliage);
 }
 if(town)for(int i=0;i<framewood::total;i++){
  auto &q=framewood::parts[i];
  float reach=q.length*.5f+q.w+q.t+width*.5f;
  if(ab(q.center.x-x)>reach||ab(q.center.y-y)>reach||q.lost())continue;
  ages::Wearing coat(q.tint?ages::Painted:ages::Timber,i*9871,town&&ages::shown()?1-dryland(x,y):0,q.style==5||q.style==6?regions::day:0);
  V color=q.tint?ages::worn(rgb(q.tint)):grove::heartwood(q.bark);
  stamp(q,color*(.89f+.19f*rand1(i*9871)),west,south,cell);
 }
 // Buildings that were carried here.
 for(int k=0;k<adrift::size;k++){
  auto &o=adrift::houses[k];if(!adrift::stands(o))continue;
  const auto &b=framewood::lots[o.id];
  if(b.west+o.shift.x>x+width*.5f||b.east+o.shift.x<x-width*.5f||b.south+o.shift.y>y+width*.5f||b.north+o.shift.y<y-width*.5f)continue;
  for(int j=o.first;j<o.last;j++){
   framewood::Timber q=*adrift::list[j];const bool stock=adrift::own(*adrift::list[j]);const int i=int(adrift::list[j]-(stock?framewood::parts:commons::parts));
   if(adrift::gone(q)||(stock?q.style==6:q.style==commons::Leaf||q.style==commons::Inside||q.style==commons::Proxy))continue;
   q.center=q.center+o.shift;q.a=q.a+o.shift;q.b=q.b+o.shift;
   if(!stock){stamp(q,commons::aged(q,i),west,south,cell,q.style==commons::Foliage);continue;}
   ages::Wearing coat(q.tint?ages::Painted:ages::Timber,i*9871,0,0);
   stamp(q,(q.tint?ages::worn(rgb(q.tint)):grove::heartwood(q.bark))*(.89f+.19f*rand1(i*9871)),west,south,cell);
  }
 }
 for(int j=0;j<side;j++)for(int i=0;i<side;i++){
  V sum={};int hits=0;
  for(int v=0;v<parts;v++)for(int u=0;u<parts;u++){
   int k=i*parts+u+(j*parts+v)*fine;
   if(top[k]<-1e8f)continue;
   V c=unpack(skin[k]);sum=sum+c*c;hits++;
  }
  if(!hits)continue;
  sum=sum*(1.f/hits);
  r.cells[i+j*side]=(pack({root(sum.x),root(sum.y),root(sum.z)})&0xffffffu)|(U(255*hits/(parts*parts))<<24);
 }
 return r;
}
V cover(V ground,float x,float y,int step){
 int i=fl(x/step),j=fl(y/step);
 U c=block(fl(float(i)/side),fl(float(j)/side),step).cells[(i&31)+side*(j&31)];
 if(!(c>>24))return ground;
 V snow=rgb(0xe8f2f4),roof=unpack(c&0xffffffu);
 float w=winterCover(x,y);
 if(w>.01f)roof=mix(roof,snow,.8f*w);
 return mix(ground,roof,(c>>24)/255.f);
}
U cells[side*side];
API(detailCells) U *output(){return cells;}
// Premultiplied colour. Water under the live solver stays clear, so the
// moving surface below shows through the page.
API(detailRows) void draw(int bi,int bj,int step,int first,int end){
 if(step<1||first<0||end>side)return;
 watershed::Regional scope(false);
 // The canopy share grows as individual trees shrink below a few pixels.
 float canopy=step<2?0:step==2?.25f:step==4?.7f:1;
 // The widest layer is a fallback and must arrive first, so keep it cheap.
 int taps=step==8?2:1;
 for(int j=first;j<end;j++)for(int i=0;i<side;i++){
  float x=(float(bi*side+i)+.5f)*step,y=(float(bj*side+j)+.5f)*step;
  V sum={};bool wet=false;
  for(int k=0;k<taps&&!wet;k++){
   float shift=taps>1?(k?.25f:-.25f)*step:0,a=x+shift,b=y-shift;
   auto flow=runoff::sample(a,b);
   if(flow.depth>.001f||land(a,b)<.17f||regions::cover(a,b)==1){wet=true;break;}
   float z=baseTerrain(a,b)+sculpt::offset(a,b);
   V c=groundPaint(a,b,z,canopy,0,flow,nullptr,canopy>0?1:0).shade(a,b,z,0,flow).lit();
   sum=sum+c*c;
  }
  U &out=cells[i+j*side];
  if(wet){out=0;continue;}
  sum=sum*(1.f/taps);
  V c={root(sum.x),root(sum.y),root(sum.z)};
  c=caveView::stain(c,x,y,step);
  if(step>=2)c=cover(c,x,y,step);
  out=pack(c);
 }
}
// A cheap fingerprint of the simulated water crossing a block.
API(detailWater) int ripples(int bi,int bj,int step){
 if(!runoff::tiles&&!runoff::reach::count&&!runoff::flood::used&&!runoff::surge::active&&!runoff::boil::count&&!regions::size)return 0;
 U sum=0;
 for(int j=0;j<8;j++)for(int i=0;i<8;i++){
  U skip=0;float x=(bi*side+i*4+2)*float(step),y=(bj*side+j*4+2)*float(step);
  sum=sum*33+runoff::stamp(x,y,skip);
 }
 return sum;
}
// What a picture of a block was painted from: raised or dug ground, cleared
// land, and where the water lies. If this still matches, the picture is only
// drifting with the light or season. If not, it shows something that is gone.
API(detailShape) int shape(int bi,int bj,int step){
 U sum=0;
 for(int j=0;j<8;j++)for(int i=0;i<8;i++){
  float x=(bi*side+i*4+2)*float(step),y=(bj*side+j*4+2)*float(step);
  auto flow=runoff::sample(x,y);
  int water=flow.depth<0?0:flow.depth>.001f?1:2;
  sum=sum*33+U(int(fl(sculpt::offset(x,y)*4+.5f))*9+regions::cover(x,y)*3+water)+U(int(4*history::open(x,y))*7919);
 }
 return sum;
}
// World changes that a local brush stroke does not already describe.
API(detailEpoch) int epoch(){return int(U(int(40*snowSeason())*131+int(50*climate::declination)*17)+(grove::treeStamp-grove::woodOverlay)*31+runoff::layout*7+stockKey()-revision*31);}
}
