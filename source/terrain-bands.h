// Keep real triangles on the GPU for the two outer parts of the terrain.
// A cut in the centre shouldn't re-survey a horizon kilometres away.
// The renderer opts in. Software and single-range clients still
// receive a complete, contiguous triangle list.
namespace terrainBands {
bool enabled;
int range[2+grovePart::extra][2]; // two borders, then the other forest parts
struct Border {
 int x,y,n;
 U stamp,water;
 float t,altitude,wetness,season,weather,hf,vf,east,cave;int caveSpan;
 V forward,side,star;
 bool valid,extended,radial;
};
Border kept[2];
void reset(){for(auto &b:kept)b.valid=false;}
API(terrainBands) int *buffers(){enabled=true;reset();return range[0];}
void hide(){reset();for(int i=0;i<2;i++)range[i][0]=count;}
void nextFrame(){for(auto &r:range){r[0]=-1;r[1]=0;}}
int snap(double v,int step){return int(__builtin_floor(v/step))*step;}
// At the join the last two cells morph completely onto the parent.
// Reuse requires the same snapped hole, enough view guard, and *every*
// changed terrain and water sample (including filters) inside that hole.
bool reusable(const Border &b,int step){
 // These rings start at 8 m, where fineWater is identically zero.
 // Sun, motion, wetness, terrain and flow stamps drive their lifetime.
 if(!b.valid||N!=b.n||T<b.t||ab(h-b.altitude)>3||
    ab(wet-b.wetness)>.03f||snowSeason()!=b.season||params[134]!=b.weather||
    ab(chartEast-b.east)>.001f||ab(caveView::strength-b.cave)>.06f||caveView::span!=b.caveSpan||
    (!b.radial&&(aspect>b.hf+.01f||viewScale>b.vf+.01f||
     dot(front-b.forward,front-b.forward)>.004f||dot(right-b.side,right-b.side)>.004f))||
    dot(grove::star-b.star,grove::star-b.star)>.00016f)return false;
 if(b.x!=snap(double(X)+cameraTail.x,step)||b.y!=snap(double(Y)+cameraTail.y,step))return false;
 int radius=N*step/2-2*step;
 auto inside=[&](int x,int y,int r){return mx(ab(x-b.x),ab(y-b.y))+r<radius;};
 if(!bedCache::allLocal(b.stamp,[&](bedCache::Stroke a){return inside(a.x,a.y,a.r);}))return false;
 if(b.water!=runoff::epoch&&!waterPass::live){
  if(b.extended||regions::active)return false;
  // Remote routes, overspill and finite releases can leave the grid.
  if(runoff::reach::count||runoff::river::lake::used||runoff::river::lake::previous||runoff::flood::used)return false;
  for(int i=0;i<runoff::tiles;i++){
   auto &a=runoff::tile[i];
   if(a.stamp>b.water&&!inside(a.x*8+4,a.y*8+4,6))return false;
  }
 }
 return true;
}
bool split;
int begin(bool stream){
 split=stream&&enabled&&(flightStream||chartEast==1)&&!regolith::active&&!inspectEdits;
 if(!split){reset();return 11;}
 // The upper survey can begin on the 8 or 16 metre grid itself.
 // Keep this moving centre in the near range and cache only its parent.
 if(firstRing>=4)kept[0].valid=false;
 if(!reusable(kept[1],32))return 11;
 return reusable(kept[0],8)?4:6;
}
void mark(int level){
 if(!split||(level!=4&&level!=6)||(level==4&&firstRing>=4))return;
 int id=(level-4)/2,step=1<<(level-1);
 range[id][0]=count;
 // Retain the complete five outer levels, including the far side of the
 // camera, while the 32 m footprint lasts. At speed, shorten preparation
 // by using the usual clipped guard band and its angular invalidation.
 radialTerrain=id==1&&(mapLens||ab(params[129])<32)&&count<CAP-420000;
 kept[id]={snap(double(X)+cameraTail.x,step),snap(double(Y)+cameraTail.y,step),N,
           revision,runoff::epoch,T,h,wet,snowSeason(),params[134],aspect,viewScale,chartEast,caveView::strength,caveView::span,
           front,right,grove::star,true,
           bool(regions::active||runoff::reach::count||runoff::river::lake::used||runoff::river::lake::previous||runoff::flood::used),radialTerrain};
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
}
}
