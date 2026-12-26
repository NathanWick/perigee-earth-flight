// Retain one-metre hydraulic detail around edits when the camera pulls
// back. Both sides of an LOD seam evaluate the same absolute vertices.
// Unedited land stays on the normal terrain rings.
namespace bankMesh {
struct Vertex{int x,y;U frame;Grid point;};
Vertex cache[256][256];
// Surface pigments depend on the bed and wetness band. Keep wave phase
// in the dynamic overlay. Moving water does not rebake the whole slope.
struct Pigment {int x,y,band;U stamp;float season;WaterPaint ground;U event;};
Pigment paint[256][256];
U frame;
bool ahead;
bool active(int x,int y){
 if(!runoff::gridArea.overlaps(x,y,0))return false;
 int k=runoff::get(x>>3,y>>3);
 return k>=0&&(runoff::tile[k].core||runoff::tile[k].bank);
}
// An inland laser cut can hold a finite pour without a river tile.
// Resolve its edited metre grid too, including the dry shoulders.
bool detailed(int x,int y){
 return active(x,y)||(runoff::flood::used&&runoff::footprint(x>>3,y>>3)>=0&&runoff::flood::id(x,y)>=0);
}
bool interior(int x,int y){
 return detailed(x,y)&&((x&7)||detailed(x-1,y))&&((y&7)||detailed(x,y-1))
        &&((x&7)||(y&7)||detailed(x-1,y-1));
}
float weight(int x,int y){
 if(!interior(x,y))return 0;
 // A three-metre channel still spans several pixels from 650 m.
 // Collapse it onto the parent terrain only after the aerial pass.
 return sm(440,305,mx(ab(X-x),ab(Y-y)))*sm(1320,720,h);
}
bool refine(int x,int y,int span){
 if(h>=1320||span<=1||span>16||ab(x-X)>440+span||ab(y-Y)>440+span)return false;
 if(landing::blend&&mx(ab(x-landing::x),ab(y-landing::y))<13+span)return true;
 if(!runoff::tiles&&!runoff::flood::used)return false;
 for(int j=y;j<y+span;j+=8)for(int i=x;i<x+span;i+=8)
  if(detailed(i,j))return true;
 return false;
}
Grid vertex(int x,int y,Grid parent){
 // A far ring drawn ahead of time has its own eye. Keep it out of the
 // vertices that belong to the current frame.
 static Vertex own;
 auto &v=ahead?own:cache[x&255][y&255];
 if(!ahead&&v.frame==frame&&v.x==x&&v.y==y)return v.point;
 float k=weight(x,y);
 if(k<1)parent=caveView::vertex(x,y,parent);
 if(k>0){
  int index=runoff::index(x,y);
  auto f=runoff::sample(x,y);
  float d2=sq((x-X)*chartEast)+sq(y-Y),d=root(d2);
  float z=(index<0||strata::cut(x,y)?terrainZ(x,y):runoff::cells[index].z+runoff::localChange(x,y))+f.lift;
  // The water pass samples this exact same bed. Fade the floor down
  // only where waves are visible so the far river retains its colour.
  auto &p=paint[x&255][y&255];
  int band=siltBand(f);
  U bedRev=bedCache::at(x,y);
  const bool pressed=tracks::pressed(x,y,p.event);
  if(pressed||p.x!=x||p.y!=y||bedCache::dirty(x,y,p.stamp,bedRev)||p.band!=band||p.season!=snowSeason())
   p={x,y,band,bedRev,snowSeason(),groundPaint(x,y,z-f.lift,sm(100,490,d),0,f),regions::happened};
  p.stamp=bedRev;
  V col=p.ground.shade(x,y,z,0,f).lit();
  if(f.depth>0&&d<78&&h<108){
   float a=sm(78,22,d)*sm(108,15,h);
   z-=a*(Z>z?mn(16,f.depth):f.depth);
   V sand=mix(rgb(0xe4cc94),rgb(0x549481),sat(f.depth*.086f+.33f*noise(x*.122f,y*.122f)));
   col=mix(col,sand,a*a*sm(0,.24f,f.depth)*sm(12,3,f.depth));
  }
  parent.cover=mix(parent.cover,chartWater(x,y,f),k);
  if(k>.5f)parent.edge=wetEdgeOf(p.ground,f);
  parent.local.z=mix(parent.local.z,z-d2/12742000,k);
  parent.p=terrainCam(parent.local);
  parent.col=mix(parent.col,mix(col,haze,fog(d)),k);
 }
 float pad=landing::blend?landing::weight(x,y):0;
 if(pad>0){
  float d2=sq((x-X)*chartEast)+sq(y-Y);
  auto &sample=fetch(1,x,y,1,false);
  float z=sample.z-sample.depth*sm(78,22,root(d2))*sm(108,15,h);
  parent.local.z=mix(parent.local.z,z-d2/12742000,pad);
  parent.p=terrainCam(parent.local);
 }
 v={x,y,frame,parent};return parent;
}
void draw(Grid a,Grid b,Grid c,Grid e,int span,int pitch,int rim){
 int x=int(a.local.x)+int(terrainOrigin.x),y=int(a.local.y)+int(terrainOrigin.y);
 static Grid row[2][65];
 const int n=span/pitch;
 for(int j=0;j<=n;j++)for(int i=0;i<=n;i++){
  float f=float(mn(i,j))/n,g=float(ab(i-j))/n;
  auto &side=i>=j?b:c;
  Grid p;
  p.local=a.local+(e.local-a.local)*f+(side.local-a.local)*g;
  p.steep=a.steep+(e.steep-a.steep)*f+(side.steep-a.steep)*g;
  p.sea=a.sea+(e.sea-a.sea)*f+(side.sea-a.sea)*g;
  p.local.z+=cragLand::between(x+i*pitch,y+j*pitch,span,a.crest+(e.crest-a.crest)*f+(side.crest-a.crest)*g,rim);
  p.p=terrainCam(p.local);
  p.cover=a.cover+(e.cover-a.cover)*f+(side.cover-a.cover)*g;
  p.edge=a.edge+(e.edge-a.edge)*f+(side.edge-a.edge)*g;
  p.col=a.col+(e.col-a.col)*f+(side.col-a.col)*g;
  p.cover=a.cover+(e.cover-a.cover)*f+(side.cover-a.cover)*g;
  auto &curr=row[j&1],&prev=row[1-(j&1)];
  curr[i]=vertex(x+i*pitch,y+j*pitch,p);
  if(!j||!i)continue;
  groundFace(prev[i-1],prev[i],curr[i]);
  groundFace(prev[i-1],curr[i],curr[i-1]);
 }
}
// Flight rings can be wider than a tributary. Refine the material and
// bed together at 4 m along natural banks, leaving the live hydraulic
// mesh in charge of player edits. Vertices fade to the parent triangle
// before leaving the refinement band.
// A river survey depends on the chart and route footprint, never
// the current water level. The moving shore is checked separately.
struct Survey{int x,y;bool valid,refine,local,route;int stage;U ponds;};
Survey channel[4][76][76];
bool riverCell(float x,float y,float span){
 if(span<8||span>64||h>4100||mx(ab(x-X),ab(y-Y))>1960+span)return false;
 int i=fl(x/span),j=fl(y/span);
 if(drawn::count&&drawn::sample(x,y).edge<2*span)return true;
 auto &s=channel[__builtin_ctz(int(span))-3][U(i+64000000)%76][U(j+64000000)%76];
 bool local=watershed::eligible(x,y);
 // The survey describes the natural channel. A new edit changes
 // only the live footprint below, unless a routed reach enters/leaves.
 bool route=runoff::reach::near(x,y)&&district::ready;
 if(!s.valid||s.x!=i||s.y!=j||s.local!=local||s.route!=route||s.stage!=watershed::stage||s.ponds!=ponds::salt){
  auto b=habitat(x,y);
  bool refine=b.w>0&&b.river()&&stream(b)<51+2.5f*span||ponds::touches(x,y,.5f*span,ponds::shore);
  bool routed=b.kind==0&&route;
  if(!refine&&(local||routed)){
   auto w=district::at(x,y);
   refine=(local&&w.reach>=watershed::first)||(routed&&w.water<48+2*span);
  }
  s={i,j,true,refine,local,route,watershed::stage,ponds::salt};
 }
 if(s.refine)return true;
 if(!runoff::tiles&&!runoff::flood::used)return false;
 if(runoff::river::lake::surface(x,y)>runoff::dry)return true;
 if(!runoff::flood::used&&!runoff::gridArea.overlaps(x,y,span/2))return false;
 for(int j=int(y-span/2);j<=y+span/2;j+=8)for(int i=int(x-span/2);i<=x+span/2;i+=8)
  if(active(i,j)||runoff::flood::stamp(i,j))return true;
 return false;
}
// The flight rings cover nearly four kilometres. A small direct-mapped
// texture thrashed on opposite bends. Index a whole 4 km window, spending
// a full pigment record only on actual river vertices. Dry samples are a
// shared sentinel. Page tags and owner checks make wraparound harmless.
struct RiverNode{int x,y;U flow;float z,bank,bed,cover;int band;WaterPaint ground;Surface s;float edge;U excluded,rock;float channel;int pass;bool pond;U event;};
struct Page{int x,y;U rev;float season;bool survey;U slot[16][16];};
Page pages[64][64];
// A high view over branching banks holds up to about 70,000 nodes. With
// fewer records the ring cursor evicts every node before its next use and
// each terrain refresh repaints the whole river system.
constexpr U bankLimit=131072,dryBank=0xffffffffu;
RiverNode banks[bankLimit];
U cursor;
// A node already on record, without surveying a new one.
RiverNode* known(int x,int y){
 int i=x>>6,j=y>>6;
 auto &p=pages[i&63][j&63];
 if(p.x!=i||p.y!=j)return nullptr;
 auto slot=p.slot[(x>>2)&15][(y>>2)&15];
 if(!slot||slot==dryBank)return nullptr;
 auto &v=banks[slot];
 return v.x==x&&v.y==y?&v:nullptr;
}
RiverNode* riverNode(int x,int y,int level){
 int i=x>>6,j=y>>6;
 auto &p=pages[i&63][j&63];
 bool survey=(drawn::count&&drawn::sample(x,y).id>=0)||watershed::eligible(x,y)||(runoff::reach::near(x,y)&&district::ready);
 // Keep the page's address table across local strokes. A wet node
 // owns its survey stamp, so only the touched bank needs repainting.
 U bedRev=bedCache::since(0);
 if(p.rev!=bedRev||p.x!=i||p.y!=j||p.season!=snowSeason()||p.survey!=survey){
  p.rev=bedRev;p.x=i;p.y=j;p.season=snowSeason();p.survey=survey;
  memset(p.slot,0,sizeof p.slot);
 }
 auto &slot=p.slot[(x>>2)&15][(y>>2)&15];
 // Only shelf and flood edges can turn previously dry land into water
 // between terrain edits. The local core is fixed by the edit revision.
 auto *old=slot&&slot<bankLimit?&banks[slot]:nullptr;
 bool kept=old&&old->x==x&&old->y==y&&waterPass::hold(level,old->pass);
 bool pond=kept?old->pond:runoff::river::lake::surface(x,y)>runoff::dry||runoff::flood::stamp(x,y);
 if(slot==dryBank&&!pond&&!active(x,y))return nullptr;
 U rock=bedCache::at(x,y);
 bool fresh=!old||old->x!=x||old->y!=y||bedCache::dirty(x,y,old->rock,rock);
 if(fresh){
  auto area=habitat(x,y);
  float edge=stream(area);
  float bank=reserveWater::weight(area,edge)*sm(48,23,edge);
  if(!area.kind&&survey)bank=mx(bank,sm(48,23,district::at(x,y).water));
  bank=mx(bank,sm(ponds::shore,.45f*ponds::shore,ponds::bank(x,y)));
  if(active(x,y))bank=1;
  if(!pond&&!bank){slot=dryBank;return nullptr;}
  if(++cursor==bankLimit)cursor=1;
  slot=cursor;old=&banks[slot];old->x=x;old->y=y;old->bank=bank;
  old->bed=terrainZ(x,y);
 }
 auto &v=*old;v.rock=rock;
 if(v.bank<1&&active(x,y))v.bank=1;
 if(!v.bank&&!pond)return nullptr;
 if(fresh)v.excluded=0;
 U flow=v.flow;
 if(fresh||!kept){
  v.pond=pond;
  flow=runoff::stamp(x,y,v.excluded);
  v.pass=waterPass::band[waterPass::bandOf(level)].pass;
 }
 const bool pressed=tracks::pressed(x,y,v.event);
 if(fresh||pressed||flow!=v.flow){
  v.flow=flow;
  runoff::Bed column={v.bed,fresh?-1.f:v.channel};
  auto water=runoff::sample(x,y,&column);
  v.channel=column.channel;
  v.z=v.bed+water.lift;v.cover=chartWater(x,y,water);
  if(fresh||pressed||v.band!=siltBand(water)){
   v.ground=groundPaint(x,y,v.bed,1,0,water);v.band=siltBand(water);
  }
  v.edge=wetEdgeOf(v.ground,water);
  v.s=v.ground.shade(x,y,v.z,0,water);
 }
 return old;
}
float riverWeight(int x,int y){
 float r=mx(ab(x-X),ab(y-Y));
 float strength=mx(sm(4*N,6*N,r),sm(220,510,h));
 if(strength<=0||r>=1880)return 0;
 return sm(1880,1140,root(sq(x-X)+sq(y-Y)))*sm(4100,3100,h)*strength;
}
void river(Grid a,Grid b,Grid c,Grid e,int span,int rim){
 // The broad survey can flag a whole 64 m tile around a bend. A
 // tile with no changed samples was emitting 512 coplanar triangles.
 // Keep both original diagonals and the full 4 m grid everywhere
 // water, banks or active edits actually modify the parent.
 int n=span/4;
 int x0=int(a.local.x+terrainOrigin.x),y0=int(a.local.y+terrainOrigin.y);
 struct Detail{float weight,d2,z,cover;V color;float edge;};
 Detail detail[17][17];
 U wet[17]={};
 U any=0;
 for(int j=0;j<=n;j++)for(int i=0;i<=n;i++){
  int x=x0+4*i,y=y0+4*j;
  float d2=sq(x-X)+sq(y-Y),k=riverWeight(x,y);
  if(k<=0)continue;
  if(auto v=riverNode(x,y,__builtin_ctz(span)+1)){
   if(v->bank<1&&!v->pond)k*=v->bank;
   if(k<=0)continue;
   detail[j][i]={k,d2,v->z,v->cover,v->s.lit(),v->edge};
   wet[j]|=1u<<i;any=1;
  }
 }
 if(!any){
  if(cragLand::active()&&cragLand::any(a,b,c,e))cragLand::draw(a,b,c,e,span,rim);
  else{groundFace(a,b,e);groundFace(a,e,c);}
  return;
 }
 static Grid part[17][17];
 bool rough[17][17],keep=false;
 for(int j=0;j<=n;j++)for(int i=0;i<=n;i++){
  float f=mn(i,j)/n,g=ab(i-j)/n;
  auto &side=i>=j?b:c;
  Grid &p=part[j][i];
  p.local=a.local+(e.local-a.local)*f+(side.local-a.local)*g;
  p.edge=a.edge+(e.edge-a.edge)*f+(side.edge-a.edge)*g;
  p.col=a.col+(e.col-a.col)*f+(side.col-a.col)*g;
  p.cover=a.cover+(e.cover-a.cover)*f+(side.cover-a.cover)*g;
  rough[j][i]=wet[j]&(1u<<i);
  if(rough[j][i]){
   auto q=detail[j][i];float k=q.weight;
   p.cover=mix(p.cover,q.cover,k);if(k>.5f)p.edge=q.edge;
   p.local.z=mix(p.local.z,q.z-q.d2/12742000,k);
   p.col=mix(p.col,mix(q.color,haze,fog(root(q.d2))),k);
  }
  p.steep=a.steep+(e.steep-a.steep)*f+(side.steep-a.steep)*g;
  p.sea=a.sea+(e.sea-a.sea)*f+(side.sea-a.sea)*g;
  const float crag=cragLand::between(x0+4*i,y0+4*j,span,a.crest+(e.crest-a.crest)*f+(side.crest-a.crest)*g,rim);
  if(crag!=0){p.local.z+=crag;rough[j][i]=keep=true;}
  p.p=terrainCam(p.local);
 }
 // Where nothing departs from the parent face, one square says as much as
 // all the small ones in it. Halve only what a shore really reaches.
 // Farther off, small faces that differ from a large one by less than a
 // fraction of a pixel say no more than it does: open water, an even beach.
 // Along its edges a neighbour may keep small faces: hold closer there.
 const float away=root(sq(mx(0,ab(x0+.5f*span-X)-.5f*span))+sq(mx(0,ab(y0+.5f*span-Y)-.5f*span))+h*h),slack=.001f*away;
 auto plain=[&](int i,int j,int size){
  if(keep||away<160)return false;
  const auto &a=part[j][i],&b=part[j][i+size],&c=part[j+size][i],&e=part[j+size][i+size];
  for(int v=0;v<=size;v++)for(int u=0;u<=size;u++){
   const auto &p=part[j+v][i+u],&side=u>=v?b:c;
   const float f=mn(u,v)/size,g=ab(u-v)/size,l=1-f-g;
   if(ab(l*a.local.z+f*e.local.z+g*side.local.z-p.local.z)>(u%size&&v%size?slack:.3f*slack)||ab(l*a.cover+f*e.cover+g*side.cover-p.cover)>.05f)return false;
   const float rim=l*a.edge+f*e.edge+g*side.edge;
   if(ab(rim-p.edge)>.4f+slack&&!(rim<-5&&p.edge<-5)&&!(rim>9&&p.edge>9))return false;
   const V tint=a.col*l+e.col*f+side.col*g-p.col;
   if(mx(ab(tint.x),mx(ab(tint.y),ab(tint.z)))>.06f+7e-5f*mn(1000,away))return false;
  }
  return true;
 };
 auto lay=[&](auto &self,int i,int j,int size)->void{
  bool fine=false;
  if(size>1)for(int v=j;v<=j+size&&!fine;v++)for(int u=i;u<=i+size;u++)if(rough[v][u]){fine=true;break;}
  if(fine&&!plain(i,j,size)){
   size/=2;
   for(int k=0;k<4;k++)self(self,i+(k&1)*size,j+(k>>1)*size,size);
   return;
  }
  auto &p=part[j][i],&q=part[j+size][i+size];
  groundFace(p,part[j][i+size],q);groundFace(p,q,part[j+size][i]);
 };
 lay(lay,0,0,n);
}
// Expose precisely the same triangulation for anchors and diagnostics.
bool read(double x,double y,float &z){
 if(!frame||(!runoff::tiles&&!landing::blend))return false;
 int i=__builtin_floor(x),j=__builtin_floor(y);
 float u=x-i,v=y-j;
 auto get=[&](int x,int y,float &h){
  auto &a=cache[x&255][y&255];
  if(a.frame!=frame||a.x!=x||a.y!=y)return false;
  h=a.point.local.z;return true;
 };
 float a,b,d;
 if(!get(i,j,a)||!get(i+1,j+1,d)||!get(i+(u>=v),j+(v>u),b))return false;
 z=a+mn(u,v)*(d-a)+ab(u-v)*(b-a);
 return true;
}
}
