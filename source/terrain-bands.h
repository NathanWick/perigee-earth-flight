// Keep real triangles on the GPU for the two outer parts of the terrain.
// A cut in the centre shouldn't re-survey a horizon kilometres away.
// The renderer opts in. Software and single-range clients still
// receive a complete, contiguous triangle list.
namespace terrainAhead {bool take(int);void append(int,int*);void drop();void drop(int);void nextFrame();}
namespace terrainBands {
bool enabled;
int range[2+grovePart::extra+timberPart::extra][2]; // two borders, the other forest parts, far timber
struct Border {
 int x,y,n,step;
 U stamp,water;
 float t,altitude,wetness,season,weather,hf,vf,east,cave;int caveSpan;
 V forward,side,star;
 bool valid,extended,radial;
 // The point its rings surround, and the horizon it was joined to.
 RingEye eye;U horizon;
 // A tree on them was felled or bared since. Only its shade is out of date.
 bool shade;
};
Border kept[2];
U horizons; // counts every set of far rings, drawn or prepared
// Rings around a point the eye has left stay correct for a few cells: the
// finer ring that fills their centre stays at the same point, and only the
// one inside it follows the eye. That one keeps full detail for so much longer.
// Far below, or at speed, it may blend out over fewer cells.
int slackCells(){const int low=mn(6,N/2-5);return (firstRing>=3||ab(params[129])>60)&&N/2-6>low?N/2-6:low;}
float reach(int id,const RingEye &p){
 if(id)return p.slack*16;
 // With nothing finer inside, the centre may lie further off.
 return firstRing==3?120:p.slack*4;
}
bool within(RingEye p,const Border &b,int id){
 const float r=reach(id,b.eye);
 return ab(p.x-b.eye.x)<=r&&ab(p.y-b.eye.y)<=r;
}
RingEye here(){return {double(X)+cameraTail.x,double(Y)+cameraTail.y,slackCells()};}
// How far the opening in the middle of these rings reaches from its centre.
int opening(const Border &b){return N*b.step/2-2*b.step;}
void reset(){for(auto &b:kept)b.valid=false;terrainAhead::drop();}
// How far the eye may rise or sink before haze and refinement are redrawn.
float heightSlack(float altitude){return mx(3,.015f*altitude);}
API(terrainBands) int *buffers(){enabled=true;reset();return range[0];}
void hide(){reset();for(int i=0;i<2;i++)range[i][0]=count;}
void follow();
void nextFrame(){follow();terrainAhead::nextFrame();for(auto &r:range){r[0]=-1;r[1]=0;}}
int snap(double v,int step){return int(__builtin_floor(v/step))*step;}
// `ease` allows a slow drift of the light or the wetness more room.
// Reuse requires the same light, weather and view, and *every* changed
// terrain and water sample (including filters) inside the central hole.
bool current(const Border &b,float ease=1){
 // These rings start at 8 m, where fineWater is identically zero.
 // Sun, motion, wetness, terrain and flow stamps drive their lifetime.
 if(!b.valid||N!=b.n||T<b.t||
    ab(wet-b.wetness)>.03f*ease||ab(snowSeason()-b.season)>.02f||params[134]!=b.weather||
    ab(chartEast-b.east)>.001f||ab(caveView::strength-b.cave)>.06f||caveView::span!=b.caveSpan||
    (!b.radial&&(aspect>b.hf+.01f||viewScale>b.vf+.01f||
     dot(front-b.forward,front-b.forward)>.004f||dot(right-b.side,right-b.side)>.004f))||
    dot(grove::star-b.star,grove::star-b.star)>.00016f*ease)return false;
 const int radius=opening(b);
 auto inside=[&](int x,int y,int r){return mx(ab(x-b.x),ab(y-b.y))+r<radius;};
 if(!bedCache::allLocal(b.stamp,[&](bedCache::Stroke a){return inside(a.x,a.y,a.r);}))return false;
 if(b.water!=runoff::epoch&&!waterPass::live){
  if(b.extended||regions::active)return false;
  // Remote routes, overspill and finite releases can leave the grid.
  if(runoff::reach::count||runoff::river::lake::used||runoff::river::lake::previous||runoff::flood::used||runoff::surge::active||runoff::boil::count)return false;
  for(int i=0;i<runoff::tiles;i++){
   auto &a=runoff::tile[i];
   if(a.stamp>b.water&&!inside(a.x*8+4,a.y*8+4,6))return false;
  }
 }
 return true;
}
// Good enough to stay on screen while fresher ones are made.
bool holds(const Border &b){return b.valid&&ab(h-b.altitude)<=heightSlack(b.altitude)&&current(b,3);}
// The season moves a little every day. Rings a day old can wait for new ones.
bool fresh(const Border &b){return b.radial&&!b.shade&&b.season==snowSeason()&&current(b);}
bool reusable(int id){
 return holds(kept[id])&&within(here(),kept[id],id)&&(id||kept[0].horizon==kept[1].horizon);
}
Border border(RingEye p,int step,float altitude,bool radial,U horizon){
 return {snap(p.x,step),snap(p.y,step),N,step,
         revision,runoff::epoch,T,altitude,wet,snowSeason(),params[134],aspect,viewScale,chartEast,caveView::strength,caveView::span,
         front,right,grove::star,true,
         bool(regions::active||runoff::reach::count||runoff::river::lake::used||runoff::river::lake::previous||runoff::flood::used||runoff::surge::active||runoff::boil::count),radial,p,horizon};
}
bool split;
int begin(bool stream){
 for(auto &p:ringEye)p=here();
 split=stream&&enabled&&(flightStream||chartEast==1)&&!regolith::active&&!inspectEdits;
 if(!split){reset();return 11;}
 // The upper survey can begin on the 8 or 16 metre grid itself.
 // Keep this moving centre in the near range and cache only its parent.
 if(firstRing>=4)kept[0].valid=false;
 bool near=reusable(0)&&holds(kept[1]);
 // Replace rings that hold only the part in view, or older light, as soon as possible.
 if(firstRing<4&&!(near&&fresh(kept[0])&&fresh(kept[1])))near|=terrainAhead::take(0);
 if(near){ringEye[1]=kept[0].eye;ringEye[2]=kept[1].eye;return 4;}
 kept[0].valid=false;
 bool far=reusable(1);
 if(!(far&&fresh(kept[1])))far|=terrainAhead::take(1);
 if(!far){terrainAhead::drop();return 11;}
 ringEye[2]=kept[1].eye;
 return 6;
}
void mark(int level){
 if(!split||(level!=4&&level!=6)||(level==4&&firstRing>=4))return;
 int id=(level-4)/2;
 range[id][0]=count;
 // Retain the complete five outer levels, including the far side of the
 // camera, while their footprint lasts. At speed, a frame that has to draw
 // them itself uses the usual clipped guard band. The complete set that is
 // prepared between frames then replaces it.
 radialTerrain=id==1&&(mapLens||ab(params[129])<32)&&count<CAP-420000;
 if(id)++horizons;
 kept[id]=border(ringEye[1+id],id?32:8,h,radialTerrain,id?horizons:kept[1].horizon);
 // The nearer part of the same frame joins this horizon.
 if(id&&kept[0].valid)kept[0].horizon=horizons;
}
void finish(int *near){
 if(!enabled)return;
 if(!split){for(int i=0;i<2;i++)range[i][0]=count;return;}
 int end=count;
 for(int i=1;i>=0;i--){
  auto &r=range[i];if(r[0]<0)continue;
  r[1]=end-r[0];end=r[0];
 }
 near[1]=end-near[0];
 if(firstRing>=4)range[0][0]=end; // evict any old 8–16 m annulus
 for(int i=0;i<2;i++)terrainAhead::append(i,range[i]);
}
}
