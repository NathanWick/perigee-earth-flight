// Crags on the outline of far mountains, drawn only.
//
// A ring of the terrain has one corner every 16 to 128 metres out there, so a
// ridge against the sky was a smooth line. Its crest is cut into finer
// triangles here and gets ribs and teeth of its own. The ground itself never
// changes: heights, collisions, builds and saves do not know about this.
//
// Every size of rib belongs to a range of distances. It grows in far beyond
// its own size and leaves before the rings become too coarse to hold it, so a
// ridge settles onto the real land as the player comes near, without a jump.
// Ribs also stay near the outline: they grow in where the ground turns away
// from the eye. All of it is worked out from the place and the eye alone, which
// keeps neighbouring cells and neighbouring rings joined.
namespace keeps {bool treeless(float x,float y);}
namespace cragLand {
bool enabled=true;
constexpr int first=4,crags=5,most=9,cells=4;
constexpr float probe=32;
// Off where the engine draws without a graphics card, on other planets and
// through a strong lens, where an animal on a ridge must not be hidden.
bool scoped;
bool active(){return enabled&&gpu&&!scoped&&!planet::id&&!regolith::active&&!mapLens;}
// The slope that rock and snow follow belongs to every look, crags or not.
bool painted(){return gpu&&!planet::id&&!regolith::active&&!mapLens;}
// Places where something was built. The shape there stays the real one.
B settled[2048];
int slot(int i,int j){return seed(i,j)&16383;}
void settle(float x,float y){int k=slot(fl(x/64),fl(y/64));settled[k>>3]|=1<<(k&7);}
bool isSettled(float x,float y){
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
  int k=slot(fl(x/64)+i,fl(y/64)+j);if(settled[k>>3]>>(k&7)&1)return true;
 }
 return false;
}
// Slopes over 64 m for the paint, and over 192 m for the shape.
struct Lie {float crest,steep,gx,gy;};
// How much this place is a crest above steep ground, and its broad slope.
// `shape` is false for rings that only paint.
Lie survey(float x,float y,float z,bool shape){
 float w=baseTerrain(x-probe,y),e=baseTerrain(x+probe,y),s=baseTerrain(x,y-probe),n=baseTerrain(x,y+probe);
 const float steep=root(sq(e-w)+sq(n-s))/(2*probe);
 if(!shape)return {0,steep,0,0};
 float bulge=(z-.25f*(w+e+s+n))/probe,drop=(z-mn(mn(w,e),mn(s,n)))/probe;
 // A broad summit is nearly flat at that scale. Look farther out too.
 constexpr float wide=3*probe;
 float W=baseTerrain(x-wide,y),E=baseTerrain(x+wide,y),S=baseTerrain(x,y-wide),N=baseTerrain(x,y+wide);
 const float gx=.5f*(E-W)/wide,gy=.5f*(N-S)/wide;
 bulge=mx(bulge,(z-.25f*(W+E+S+N))/wide);drop=mx(drop,(z-mn(mn(W,E),mn(S,N)))/wide);
 float crest=sm(0,.04f,bulge)*sm(.3f,.55f,drop);
 if(crest<=.01f)return {0,steep,gx,gy};
 crest*=(1-.8f*sat(1.3f*forest(x,y)*sm(460,330,z)))*sm(20,70,district::at(x,y).water)*(1-district::weight(x,y));
 if(crest<=.01f||commons::which(x,y)>=0||raceway::nearby(x,y)||highways::lane(x,y)||keeps::treeless(x,y))return {0,steep,gx,gy};
 auto wild=habitat(x,y);
 if(wild.w>0)crest*=sm(20,70,stream(wild));
 return {crest,steep,gx,gy};
}
// Where the ground is looked at from. The far rings are kept while the player
// moves on, and the nearer ones are made anew more often. Along the edge where
// they meet, both use the view of the far ones, or a gap would open.
struct View{double x,y;float z,h,fast;};
View here(){return {double(X)+cameraTail.x,double(Y)+cameraTail.y,Z,h,sm(15,70,ab(params[129]))};}
View horizon;
const View *from=&horizon;
constexpr int joint=crags; // The last ring before the far ones.
// Only the part of a slope that stands near the outline needs the finer mesh.
// It grows in as the ground turns away from the eye and leaves behind the
// ridge, so nothing appears at once when the player walks. In fast flight the
// eye has come far each time a ring is renewed, and lower crags change less.
float outline(const View &v,double x,double y,float z,float gx,float gy){
 const float dx=float(x-v.x)*chartEast,dy=float(y-v.y),dz=z-v.z;
 const float facing=(gx/chartEast*dx+gy*dy-dz)/root((1+gx*gx/sq(chartEast)+gy*gy)*(dx*dx+dy*dy+dz*dz+1));
 return sm(.26f,.08f,facing)*sm(-.7f,-.35f,facing);
}
// Folded noise with sharp tops, 0 to 1. Whole metres keep it exact at any
// longitude. The grid is turned so that no ridge follows the map's axes.
float rib(int x,int y,int k){
 int u=2*x+y,v=2*y-x,span=1<<(k+1),i=u>>(k+1),j=v>>(k+1);
 float a=float(u&(span-1))/span,b=float(v&(span-1))/span;
 a=a*a*(3-2*a);b=b*b*(3-2*b);
 float n=mix(mix(rand1(seed(i,j)+k),rand1(seed(i+1,j)+k),a),mix(rand1(seed(i,j+1)+k),rand1(seed(i+1,j+1)+k),a),b);
 n=1-ab(2*n-1);
 return n*n;
}
// The eye's distance as the rings measure it, so that a rib is gone before
// its ring ends. Height counts too, for a view from above.
float distance(const View &v,int x,int y){return mx(float(mx(ab(float(x-v.x)),ab(float(y-v.y)))),v.h);}
// Metres above the real ground at whole chart metres (x,y).
float lift(const View &v,int x,int y){
 const float far=distance(v,x,y);
 const float end=N*.5f*(1<<most),near=sm(.93f*end,.65f*end,far);
 if(near<=0)return 0;
 float z=0;
 for(int k=5;k<=8;k++){
  const float size=1<<k,w=sm(10*size,16*size,far)*sm(.93f*N*size,.6f*N*size,far);
  if(w>0)z+=.8f*size*w*rib(x,y,k);
 }
 return z*near*(1-.5f*v.fast);
}
bool any(const Grid &a,const Grid &b,const Grid &c,const Grid &e){return a.crest>0||b.crest>0||c.crest>0||e.crest>0;}
int pitch(int span){return mx(8,span/cells);}
// Lift at a point of the finest grid, straight between the corners that the
// neighbouring cell draws. Used where a river bank keeps its own mesh.
float between(int x,int y,int span,float crest,int rim){
 if(crest<=0)return 0;
 const View own=here();
 const int at_x=x&(span-1),at_y=y&(span-1);
 const bool upright=((rim&1)&&!at_x)||((rim&2)&&!at_x),level=((rim&4)&&!at_y)||((rim&8)&&!at_y);
 const int p=pitch(upright||level?2*span:span),i=x&(p-1),j=y&(p-1),x0=x-i,y0=y-j;
 const View &v=span==1<<(joint-1)&&(upright||level)?horizon:own;
 auto at=[&](int a,int b){return lift(v,a,b);};
 float o=at(x0,y0);
 if(!i&&!j)return crest*o;
 if(upright)return crest*mix(o,at(x0,y0+p),float(j)/p);
 if(level)return crest*mix(o,at(x0+p,y0),float(i)/p);
 float f=float(mn(i,j))/p,g=float(ab(i-j))/p;
 return crest*(o+(at(x0+p,y0+p)-o)*f+((i>=j?at(x0+p,y0):at(x0,y0+p))-o)*g);
}
// One cell of a ring. `rim` names the sides that touch the next coarser ring
// (1 west, 2 east, 4 south, 8 north), which only has every other corner.
void draw(const Grid &a,const Grid &b,const Grid &c,const Grid &e,int span,int rim){
 const int p=pitch(span),n=span/p;
 const int x0=int(a.local.x)+int(terrainOrigin.x),y0=int(a.local.y)+int(terrainOrigin.y);
 const View own=here();
 Grid node[cells+1][cells+1];
 float up[cells+1][cells+1];
 for(int j=0;j<=n;j++)for(int i=0;i<=n;i++){
  float f=float(mn(i,j))/n,g=float(ab(i-j))/n;
  auto &side=i>=j?b:c;auto &q=node[j][i];
  auto blend=[&](auto u,auto v,auto w){return u+(v-u)*f+(w-u)*g;};
  q.local=blend(a.local,e.local,side.local);
  q.col=blend(a.col,e.col,side.col);
  q.cover=blend(a.cover,e.cover,side.cover);
  q.edge=blend(a.edge,e.edge,side.edge);
  q.steep=blend(a.steep,e.steep,side.steep);
  q.sea=blend(a.sea,e.sea,side.sea);
  q.crest=mx(0,blend(a.crest,e.crest,side.crest));
  const bool edge=((rim&1)&&!i)||((rim&2)&&i==n)||((rim&4)&&!j)||((rim&8)&&j==n);
  const View &v=edge&&span==1<<(joint-1)?horizon:own;
  up[j][i]=q.crest>0?q.crest*lift(v,x0+i*p,y0+j*p):0;
 }
 // The coarser ring draws a straight line between its own finer corners.
 if(rim&&n>1&&pitch(2*span)>p)for(int k=1;k<n;k+=2){
  if(rim&1)up[k][0]=.5f*(up[k-1][0]+up[k+1][0]);
  if(rim&2)up[k][n]=.5f*(up[k-1][n]+up[k+1][n]);
  if(rim&4)up[0][k]=.5f*(up[0][k-1]+up[0][k+1]);
  if(rim&8)up[n][k]=.5f*(up[n][k-1]+up[n][k+1]);
 }
 const float clear=1-fog(root(sq((a.local.x-terrainEye.x)*chartEast)+sq(a.local.y-terrainEye.y)));
 for(int j=0;j<=n;j++)for(int i=0;i<=n;i++){
  auto &q=node[j][i];
  // Light on the ribs, as ringShade lights a mountain's flanks.
  const int l=mx(0,i-1),r=mn(n,i+1),d=mx(0,j-1),t=mn(n,j+1);
  float gx=(up[j][l]-up[j][r])/((r-l)*p*chartEast),gy=(up[d][i]-up[t][i])/((t-d)*p);
  if(gx!=0||gy!=0)q.col=q.col*(1+clear*.6f*(dot(norm({gx,gy,1}),sun)-sun.z));
  q.local.z+=up[j][i];
  q.p=terrainCam(q.local);
 }
 for(int j=0;j<n;j++)for(int i=0;i<n;i++){
  groundFace(node[j][i],node[j][i+1],node[j+1][i+1]);
  groundFace(node[j][i],node[j+1][i+1],node[j+1][i]);
 }
}
}
