// On small software surfaces the four color and depth buffers have spare
// space beyond their last pixel. Keep the previous scenery there, using
// the same invalidation rules as WebGL. The visible image is never warped.
namespace software {
using namespace batches;
constexpr int pixels=500000,room=(PIX-pixels)/4;
struct __attribute__((may_alias)) Local {V p;U col;};
static_assert(sizeof(Local)==16);
int sizes[Size],maskX,maskY;
bool active=false;
void reset(){
 if(active){invalidate();active=false;}
}
bool scene(){
 if(!active){invalidate();active=true;}
 draw();
 // Four independent buffers. Land and sky share one and the small,
 // wind-animated ground cover is rebuilt each time.
 Local* layers[Grass]={(Local*)(incr+pixels),(Local*)(incr+pixels)+36000,
     (Local*)(cached+pixels),(Local*)(depth+pixels),(Local*)(image+pixels)};
 for(int i=0;i<Grass;i++){
  int at=ranges[i][0];if(at<0)continue;
  int n=sizes[i]=ranges[i][1];
  if(n>(i==Sky?36000:i==Land?room-36000:room)){
   reset();count=0;return false;
  }
  auto out=layers[i];
  for(int j=0;j<n;j++){
   Vert v=verts[at+j];V p=v.p;
   out[j]={right*p.x+up*p.y+front*p.z,v.c};
  }
 }
 U clear=pack(haze);
 for(int i=0;i<W*H;i++){depth[i]=0;image[i]=clear;}
 count=0;
 interaction::used=0;
 // Reproject into the real current view. Only triangles that cross the
 // near plane need polygon clipping. Pixel coverage handles the edges.
 auto layer=[&](int idx){
  V d=idx==Sky?V{}:(batch[idx].position-eye)+(batch[idx].tail-cameraTail);
  auto src=layers[idx];
  int n=sizes[idx];
  auto pick=idx==Trees&&interaction::kind==1?
   interaction::scene[0].find(interaction::x,interaction::y):interaction::Range{};
  int start=-1;
  for(int j=0;j<n;j+=3){
   if(j==pick.start&&pick.end>j)start=count;
   if(j==pick.end&&start>=0)interaction::add(start,count);
   auto p=src+j;
   V a=p[0].p+d,b=p[1].p+d,c=p[2].p+d;
   float za=dot(a,front),zb=dot(b,front),zc=dot(c,front);
   if(mx(za,mx(zb,zc))<.055f)continue;
   V u={dot(a,right),dot(a,up),za},v={dot(b,right),dot(b,up),zb},w={dot(c,right),dot(c,up),zc};
   // Reject the guard band before sending any offscreen primitives to
   // the rasterizer. Retain exact near clipping on straddling faces.
   float far=mx(za,mx(zb,zc)),halfW=far*aspect,h=far*viewScale;
   if(mn(u.x,mn(v.x,w.x))>halfW||mx(u.x,mx(v.x,w.x))<-halfW||
      mn(u.y,mn(v.y,w.y))>h||mx(u.y,mx(v.y,w.y))<-h)continue;
   if(mn(za,mn(zb,zc))<.055f)tri(u,v,w,p[0].col,p[1].col,p[2].col);
   else emit(u,v,w,p[0].col,p[1].col,p[2].col);
  }
  if(start>=0&&pick.end==n)interaction::add(start,count);
 };
 // Render each layer separately so large player builds cannot steal
 // space from another layer or from animals, weapons and weather.
 if(ranges[Blocks][0]>=0){maskX=cutX;maskY=cutY;}
 cutX=maskX;cutY=maskY;
 layer(Blocks);landStart=landEnd=0;blockEnd=count;raster(0,count);
 count=blockEnd=0;
 layer(Village);layer(Trees);if(!insideRock){drawShip();if(h<36){flora();farmland::cropDraw();}}raster(0,count);
 interaction::used=0;
 // The city needs the whole buffer, so it has a pass of its own.
 if(!insideRock){count=0;metro::draw();metro::drawLoads();raster(0,count);}
 count=0;layer(Land);landEnd=blockEnd=count;raster(0,count);
 count=landEnd=blockEnd=0;layer(Sky);raster(0,count);
 count=0;
 return true;
}
}
