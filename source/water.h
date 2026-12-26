// A world-anchored, streaming patch for nearby water. Keep the distant
// land pass intact. Cache the static shoreline, never cache wave phase.
namespace tide {
constexpr int D=196;
// A full-resolution square around the camera, then rings whose cells
// double in width. All share one falloff, so a join never shows a fade.
// Borders sit on the widest cell, 4 m, where every level has a vertex.
constexpr int inner=64,middle=112,outer=192;
struct Node{int i,j; U stamp;float edge,z,bed,warp;bool wide;V current;U excluded;bool regional,local;float soil;float ink;}; // Ink: a pond's own colour, packed, or none.
Node cache[3][D][D];
struct Point{V p; U color;bool water;float z,bed;Node *bank;};
// A wet/dry edge ends where the bed meets the water plane. In particular
// a dry vertex diagonal to the only wet corner never supplies a height.
// March the perimeter, never the arbitrary diagonal of a mixed quad.
// Adjacent cells use the same wet -> dry interpolation at their common edge.
void shore(Point a,Point b,Point c,Point d){
 if(a.water&&b.water&&c.water&&d.water){
  tri(a.p,b.p,c.p,a.color,b.color,c.color);tri(a.p,c.p,d.p,a.color,c.color,d.color);return;
 }
 auto edge=[](Point wet,Point bank){
  // Far from the surveyed river, dry nodes omit the height lookup.
  // A new pour can reach one. Resolve its actual bed only at contact
  // so a bank high in the mountains never gets a side down to sea level.
  if(bank.bank)bank.bed=terrainZ(bank.bank->i,bank.bank->j);
  float d=mx(.012f,wet.z-wet.bed);
  // A dry, lower neighbour is a travelling front, not a nearly
  // flooded bank. Stop halfway across that edge instead of painting
  // almost the entire next metre. Retain the true uphill intersection.
  float u=bank.bed<=wet.z?.5f:mn(.92f,d/(d+bank.bed-wet.z));
  V bankAtWater=bank.p+projectRay({0,0,wet.z-bank.z});
  wet.p=mix(wet.p,bankAtWater,u);
  wet.bed=mix(wet.bed,bank.bed,u);
  // Hold the local opacity up to the contact. Short breaking
  // crests follow the moving wave only at an actual uphill shore.
  if(bank.bed>=wet.z&&wet.bank&&!wet.bank->local){
   float crest=sm(.32f,.86f,sin1(wet.bank->i*.67f+wet.bank->j*.93f+T*2.7f));
   U c=wet.color;
   V water={float(c&255),float(c>>8&255),float(c>>16&255)};
   wet.color=(c&0xff000000)|(pack(mix(water,rgb(0xedfffc),crest*.92f))&0xffffff);
  }
  return wet;
 };
 Point v[]={a,b,c,d},out[5],lip[2];int n=0,sides=0;
 bool split=a.water==c.water&&b.water==d.water&&a.water!=b.water;
 // Opposite wet nodes have no hydraulic connection across the dry
 // diagonal. Clip each tongue separately, including its exposed face.
 for(int part=0;part<1+int(split);part++){
 n=sides=0;
 if(split){
  int i=(a.water?0:1)+part*2;
  out[n++]=v[i];out[n++]=lip[sides++]=edge(v[i],v[(i+1)&3]);
  out[n++]=lip[sides++]=edge(v[i],v[(i+3)&3]);
 }else for(int i=0,j=3;i<4;j=i++){
  if(v[i].water!=v[j].water)out[n++]=lip[sides++]=v[i].water?edge(v[i],v[j]):edge(v[j],v[i]);
  if(v[i].water)out[n++]=v[i];
 }
 for(int i=2;i<n;i++)tri(out[0].p,out[i-1].p,out[i].p,out[0].color,out[i-1].color,out[i].color);
 // A moving front can end above a newly cut bed. Close only its exposed
 // cross section, down to the same interpolated bed as the shore.
 if(sides==2){
  auto a=lip[0],b=lip[1];
  float u=mx(0,a.z-a.bed),v=mx(0,b.z-b.bed);
  if(mx(u,v)>.035f){
   V low=a.p-projectRay({0,0,u}),foot=b.p-projectRay({0,0,v});
   // Keep the lip bright. The exposed cross section absorbs more
   // light toward the bed, including when seen through the underside.
   auto footColor=[](U c,float d){
    return (c&0xff000000)|(pack(mix(V{float(c&255),float(c>>8&255),float(c>>16&255)},rgb(0x064769),sm(.04f,1.6f,d)*.86f))&0xffffff);
   };
   U l=footColor(a.color,u),r=footColor(b.color,v);
   if(u>0)tri(b.p,a.p,low,b.color,a.color,l);
   if(v>0)tri(low,foot,b.p,l,r,b.color);
  }
 }
 }
}
Point strip[2][D];
U lastFlow[3][D][D],frame;
float drawn,shown;bool metres; // When the patch was last drawn, how far it went, and whether it starts at 1 m.
runoff::Bed columns[3][D][D];
int total;
API(waveVertices) int waveVertices(){return total;}
float crest(float x,float y,float edge,float t,float warp){
 // Short waves refract into the beach. Long swells cross in deep water.
 float p=.60f*edge-2.34f*t+.68f*sin1(.22f*x+.092f*y-.5f*t);
 float a=sin1(p),b=.68f*sin1(.174f*x-.35f*y-1.95f*t+warp)
                    +.39f*sin1(.319f*x+.122f*y-1.77f*t-.68f*warp);
 return mix(b,a,sm(-31,-7,edge))+.22f*sin1(.93f*y+.34f*x-3.1f*t)+.18f*sin1(.68f*x-.56f*y-2.97f*t);
}
// Shallow rock outcrops and bent ribbons of eelgrass, attached to
// world positions on the same bathymetric field as the diver.
void garden(){
 LocalRig rig;
 int x0=fl(X/2),y0=fl(Y/2);
 for(int v=y0-10;v<=y0+10;v++)for(int u=x0-10;u<=x0+10;u++){
  U id=seed(u,v);
  if((id&7)>4)continue;
  float x=(u+rand1(id+2))*2,y=(v+rand1(id+3))*2;
  float d=root(sq(x-X)+sq(y-Y));
  if(d>19||count>vertexLimit-55000)continue;
  float depth=waterDepth(x,y);
  if(depth<1.4f||strata::cut(x,y)||ab(sculpt::offset(x,y))>.01f)continue;
  if(runoff::flood::used&&runoff::flood::water(fl(x),fl(y))>0&&shoreDistance(x,y)>0)continue;
  V base={x,y,freeSurface(x,y)-depth-.17f};
  if(!visible(base,2.4f))continue;
  float k=sm(19,12,d)*(.55f+.73f*rand1(id+5));
  space(base,rand1(id+6)*TAU,k,d);
  if((id&7)==0){
   oval(origin,{.85f,.64f,.59f},rgb(0x736f63),5);
   if(d<12)oval(pos(.38f,.55f,.1f),{.46f,.48f,.39f},rgb(0x887666),5);
  }else{
   V shade=mix(rgb(0x11624e),rgb(0x78b752),rand1(id+8));
   for(int l=0;l<7;l++){
    float angle=2.4f*l,w=.59f+.66f*rand1(id+10+l);
    V root=pos(.28f*cos1(angle),.28f*sin1(angle),0);
    V sway=axisY*(.15f*sin1(T*.95f+u+v)) + axisX*(.28f*cos1(angle)+.12f);
    V mid=root+axisZ*(w*.54f)+sway*.29f,tip=root+axisZ*w+sway;
    V e=(axisX*sin1(angle)-axisY*cos1(angle))*.057f;
    surface(root-e,root+e,mid+e,shade);surface(root-e,mid+e,mid-e,shade);
    surface(mid-e,mid+e,tip,shade*1.38f);
   }
  }
 }
}
// Any height above or below one map position. The water level there may
// have changed by a hundred metres since the column was last in view.
struct ColumnView{
 V rise=projectRay({0,0,1});
 bool sees(V offset,float extra=0)const{
  if(riderBounds)return true;
  V v=gridCam(offset,Z-h);
  float span=600,r=12+guard+extra,ahead=v.z+span*ab(rise.z);
  return ahead>-r&&ab(v.x)-span*ab(rise.x)<ahead*aspect+2*r;
 }
};
// Read the water of one column again, if anything there has moved.
bool resolve(Node &a,U &flowStamp,float x,float y,bool fresh,bool fine,bool regional,U excluded,runoff::Bed *bed,U bedRev){
 const U stamp=fine||runoff::reach::count||bed?runoff::stamp(x,y,excluded,bed):0;
 a.excluded=excluded;
 if(!fresh&&flowStamp==stamp)return false;
 flowStamp=stamp;
 auto flow=runoff::sample(x,y,bed);
 // The natural ground under a column never changes while it stays here.
 const float soil=fresh?land(x,y):a.soil;
 bool wide=fresh?soil<.12f||habitat(x,y).kind==9:a.wide;
 float edge=flow.depth>=0?(flow.depth>.001f?-mx(.5f,flow.depth*3):.8f):bankMeter(x,y,soil);
 int index=runoff::index(int(x),int(y));
 // The solver already owns the bed and level for this metre. Avoid
 // surveying its river and geology again for every wave vertex.
 float z=0;
 if(edge<4){
  z=bed?bed->rock:index>=0&&!strata::cut(x,y)?runoff::cells[index].z+runoff::localChange(x,y):terrainZ(x,y);
  z+=flow.lift;
 }
 float warp=fresh?4.4f*(noise(.025f*x,.025f*y)-.5f):a.warp;
 a={int(x),int(y),bedRev,edge,z,flow.depth>=0?flow.depth:basinDepth(x,y,edge,soil<.12f),warp,wide,{},excluded,regional,false,soil,fresh?0:a.ink};
 // A pond lies still and has a colour of its own.
 if(fresh)if(auto p=ponds::at(x,y))if(p->n)if(const float d=ponds::edge(*p,x,y);d<6)
  a.ink=float(pack(ponds::tint(*p,x,y,mn(-.1f,d),noise(.13f*x,.13f*y),0))&0xffffff);
 if(fresh&&!quarter::salty&&quarter::near(x,y))a.ink=float(pack(quarter::water(x,y,{}))&0xffffff);
 // White water on a wave that crosses the open sea.
 if(soil<.12f&&!planet::id&&!quarter::near(x,y)){
  const V calm=mix(rgb(0x26c1b7),rgb(0x05517d),sm(.4f,11,a.bed)),now=breaking(x,y,calm);
  a.ink=dot(now-calm,now-calm)>4?float(pack(now)&0xffffff):0;
 }
 if(a.ink>0)a.local=!a.wide;
 // A river takes on the colour of the sea over its last few hundred metres.
 // Its bed is shallower, and without this the two meet in a hard line.
 if(fresh&&a.ink==0&&!a.wide&&edge<0&&soil>=.12f&&soil<.22f&&!planet::id){
  const float deep=mix(basinDepth(x,y,edge,true),a.bed,sm(.12f,.22f,soil));
  a.ink=float(pack(mix(mix(rgb(0x26c1b7),rgb(0x05517d),sm(.4f,11,deep)),rgb(0x076383),.4f*sm(.24f,2.6f,deep)))&0xffffff);
 }
 if(flow.depth>0){
  a.current=runoff::current(x,y,z);
  a.local=a.local||!a.wide&&(runoff::flood::water(int(x),int(y))>0||ab(sculpt::localOffset(x,y))>.01f);
 }
 if(flow.depth>=0){
  if(index>=0){
   auto &node=runoff::cells[index];if(flow.lift>=-.001f)a.z=mx(a.z,node.level+runoff::flood::water(x,y));
   if(node.depth<=.001f)a.wide=false;
  }
 }
 if(modified(fl(x),fl(y))&&flow.depth<=.001f){
  float top=runoff::flood::water(x,y);
  if(top>.001f)a.z=elevation(x,y)+top;
  else if(flow.depth<=.001f)a.edge=100;
 }
 return true;
}
#include "water-chip.h"
void draw(){
 total=0;chip::idle();
 if(h>=145||count>vertexLimit-75000)return;
 // Include a visible edited shore even when the camera is outside its tile.
 bool fine=runoff::flood::near(X,Y,outer+4);
 if(runoff::tiles){
  runoff::update();
  for(int j=int(fl(Y-outer))>>3;!fine&&j<=(int(fl(Y+outer))>>3);j++)
   for(int i=int(fl(X-outer))>>3;i<=(int(fl(X+outer))>>3);i++){
    int id=runoff::get(i,j);
    if(id>=0&&(runoff::tile[id].wet||runoff::cells[id*64].spill<-runoff::dry)){
     fine=true;break;
    }
   }
 }
 // A travelling front can enter the wave patch before reaching
 // the camera. Inspect the actual survey bounds, including its rim.
 bool basin=false;
 if(regions::size&&X>=regions::west-outer&&X<=regions::east+outer&&Y>=regions::south-outer&&Y<=regions::north+outer){
  for(int j=-1;j<=1&&!basin;j+=2)for(int i=-1;i<=1&&!basin;i+=2){
   auto b=regions::bounds(X+outer*i,Y+outer*j);
   for(int k=b.start;k<b.end;k++){
    auto &s=regions::list[k];
    if(s.end&&s.distance2(X,Y)<sq(s.r+outer)){basin=true;break;}
   }
  }
 }
 bool clipBanks=fine||basin;
  if(!clipBanks&&land(X,Y)>.105f&&wetEdge(X,Y)>outer*1.5f&&!sculpt::nearby(X,Y)&&!commons::poolWithin(X,Y,outer)&&!ponds::within(X,Y,outer))return;
 // No established seagrass inside fresh excavations.
 if(h<18&&!(basin&&regions::cover(X,Y)))garden();
 int start=count;
 float t=params[127]?params[127]:T;
 // One-metre edits can otherwise fall between both wave vertices.

 float fade=sm(145,16,h);
 // Below one step of packed opacity a patch has no visible contribution.
 if(fade<.025f)return;
 float reach=outer;
 while(reach>30&&fade*sm(outer,26,reach-4)<.025f)reach-=2;
 float clip=(reach+4)*(reach+4);
 ColumnView view;
 // In continuous play a distant shoreline moves less than a pixel per
 // frame, so spread its hydraulic queries. The rings take six
 // frames, close to the .096 s cadence of the land beneath it. After a jump in time, or with
 // the clock held, every column in view is current in a single frame.
 bool paced=T>drawn&&T-drawn<.1f;
 drawn=T;shown=reach;metres=fine;++frame;
 const int borders[]={0,inner,fine?middle:outer,outer};
 if(chip::on&&gpu&&fleet::age<=0){chip::describe(borders,fine,clipBanks,reach,clip,fade,t,view,paced);return;}
 for(int ring=0;ring<(fine?3:2);ring++){
 int from=borders[ring],to=borders[ring+1];
 if(ring&&(reach<from||count>vertexLimit-150000))break;
 int step=(fine?1:2)<<ring,hole=from/step,half=to/step,dim=2*half+1;
 int ii=4/step*int(fl(X/4))-half,jj=4/step*int(fl(Y/4))-half;
 for(int j=0;j<dim;j++)for(int i=0;i<dim;i++){
  int u=i+ii,v=j+jj;
  V offset=gridOffset(u*step,v*step);
  float x=u*step,y=v*step,d2=dot(offset,offset);
  auto &p=strip[j&1][i];
  bool inside=mx(ab(i-half),ab(j-half))<hole;
  // Water out of view keeps its old stamp and catches up on return.
  if(d2>clip||inside||!view.sees(offset)){p.water=false;p.bank=nullptr;p.p.z=-1e6f;continue;}
  auto &a=cache[ring][U(u+33554432)%D][U(v+33554432)%D];
  U &flowStamp=lastFlow[ring][U(u+33554432)%D][U(v+33554432)%D];
  U bedRev=bedCache::at(x,y);
  bool regional=regions::near(x,y);
  bool fresh=a.regional!=regional||a.i!=int(x)||a.j!=int(y)||bedCache::dirty(x,y,a.stamp,bedRev);
  a.stamp=bedRev;
  U excluded=fresh?0:a.excluded;
  auto *bed=regional?&columns[ring][U(u+33554432)%D][U(v+33554432)%D]:nullptr;
  if(bed&&fresh)*bed={terrainZ(x,y),-1};
  bool due=fresh||!paced;
  if(!due){
   U turn=u+v+frame;
   // A column can be in view while its known surface is not. Check those
   // occasionally in case the level has moved into the picture.
   due=visibleCam(gridCam(offset,a.edge<4?a.z:Z-h),step*3+2)?d2<24*24||!(turn%(ring?6:2)):!(turn&7);
  }
  if(due)resolve(a,flowStamp,x,y,fresh,fine,regional,excluded,bed,bedRev);
  // The waves of the atoll test lift the near water and run up its beach.
  float edge=a.edge,level=a.z,bedDepth=a.bed;
  if(const float rise=fleet::seaRise(x,y)){
   if(edge<0){level+=rise;bedDepth=mx(.02f,bedDepth+rise);}
   else if(edge<90){
    const float ground=terrainZ(x,y);
    if(ground<rise){level=rise;bedDepth=rise-ground;edge=mn(-.05f,-6*bedDepth);}
   }
  }
  p.water=edge<0&&d2<outer*outer;
  p.bank=&a;
  if(clipBanks&&!p.water){
   p.bank=a.edge>=4?&a:nullptr;
   p.z=p.bed=a.z;p.p=gridCam(offset,a.z-d2/12742000);p.color=0;
  }else if(edge<4&&d2<sq(outer+5)&&visibleCam(gridCam(offset,level),step*3)){
   float f=fade*sm(outer,26,root(d2));
   // Depth changes over a rough pit floor are not individual
   // shorelines. Carry a common ripple phase across the still pool.
   float wave=crest(x,y,a.local?-32.f:edge,t,a.warp);
   float current=root(dot(a.current,a.current));
   // Carry wavelets and whitewater in the same direction as rafts.
   // Blend two short excursions so a small bend cannot multiply the
   // phase by a continent-sized world coordinate or accumulated time.
   float streak=0;
   if(current>.03f){
    float age=t-4*fl(t*.25f),other=age<2?age+2:age-2;
    auto advect=[&](float dt){
     return noise(.48f*x-a.current.x*(.48f*dt),.48f*y-a.current.y*(.48f*dt));
    };
    streak=mix(advect(age),advect(other),sm(0,2,ab(age-2)));
    wave=mix(wave,2*streak-1,sm(0,1,current)*.84f);
   }
   float rush=sm(.3f,3.7f,current);
   float amp=(a.wide?.34f:(a.local?.014f:.088f)+.14f*rush)*f*(1+.41f*wet);
   float strength=sm(.02f,1.48f,bedDepth);
   // The distant land pass draws its own level surface. Carry far waves
   // clear of it, or every trough shows as a hard-edged flat patch.
   float lift=1.12f*sm(48,88,root(d2));
   float z=level+f*.034f+amp*strength*(wave+.18f*wave*wave+lift);
   if(edge>0)z-=edge*.17f;
   p.z=z;p.bed=level-bedDepth;p.p=gridCam(offset,z-d2/12742000);
   float breaker=sm(-18,-4,edge)*sm(.56f,1.12f,wave);
   float spray=sat(breaker*.92f+sm(-2.1f,0,edge+.61f*wave)*.87f);
   float foam=spray*sm(.06f,.7f,current>.33f?streak:noise(.84f*x-.54f*t,.78f*y+.35f*t));
   if(clipBanks&&current>.33f&&bedDepth>.001f){
    // Transient whitewater on descending reaches and the advancing front.
    foam=mx(foam,.72f*sm(.33f,2.6f,current)*sm(.21f,.76f,streak));
   }
   if(clipBanks)foam*=sm(.025f,.31f,bedDepth);
   if(a.local)foam*=sm(.1f,.65f,current);
   float glancing=1-sat(ab(Z-z)/root(.01f+d2+sq(Z-z)));
   float reflect=sq(glancing)*(.53f+.11f*wave);
   // Fade opacity as well as displacement. The old +1-f forced
   // outlying triangles completely opaque at the boundary.
   float alpha=f*sm(0,.015f,bedDepth)*sat(.59f+sm(.1f,5,bedDepth)*.52f+reflect+foam);
   V tint=mix(rgb(0x26c1b7),rgb(0x05517d),sm(.4f,11,bedDepth))*(1+.104f*wave);
   tint=mix(tint,rgb(0x076383),.40f*sm(.24f,2.6f,bedDepth));
   if(a.ink>0){const U k=U(a.ink);tint=V{float(k&255),float(k>>8&255),float(k>>16&255)}*(1+.05f*wave);}
   tint=mix(tint,Z>=z?mix(rgb(0x91c7df),haze,wet):rgb(0x7cd6dc),reflect);
   tint=mix(tint,rgb(0xf2fffb),foam);
   p.color=(pack(tint)&0xffffff)|(U(10+40*alpha)<<24);
  }else p.p.z=-1e6f;
  if(!i||!j)continue;
  Point &b=strip[(j-1)&1][i-1],&c=strip[(j-1)&1][i],&e=strip[j&1][i-1];
  if(!(b.water||c.water||e.water||p.water)||mn(mn(p.p.z,b.p.z),mn(c.p.z,e.p.z))< -99999)continue;
  if(clipBanks){shore(b,c,p,e);continue;}
  tri(b.p,c.p,p.p,b.color,c.color,p.color);tri(b.p,p.p,e.p,b.color,p.color,e.color);
 }
 }
 total=count-start;
}
}
