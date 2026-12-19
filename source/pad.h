// The flight solver, pilot camera, parked hull and shadow caster use
// the same support plane. Work in chart metres, independent of the eye.
namespace landing {
 constexpr float deployed=3.25f,cruise=1.81f;
 float node(int x,int y){return fetch(1,x,y,1,false).z;}
 float floorAt(float x,float y){
  if(modified(fl(x),fl(y)))return elevation(x,y);
  int i=fl(x),j=fl(y);
  float u=x-i,v=y-j,a=node(i,j);
  return a+mn(u,v)*(node(i+1,j+1)-a)+ab(u-v)*(node(i+(u>=v),j+(v>u))-a);
 }
 // Cover the wing, tail and nose, including the neighbouring vertices
 // of each intersected triangle. The lowest packed hull vertex is -0.699 m.
 API(landingHeight) float ride(float x,float y,float yaw,float height){
  if(height>=16)return cruise;
  static float px,py,heading,extension;
  static U stamp,water;
  if(stamp!=revision||water!=runoff::epoch||x!=px||y!=py||yaw!=heading){
   stamp=revision;water=runoff::epoch;px=x;py=y;heading=yaw;
   float ground=freeSurface(x,y),z=ground,c=cos1(yaw),s=sin1(yaw);
   int ix=fl(x),iy=fl(y);
   for(int j=iy-10;j<=iy+10;j++)for(int i=ix-10;i<=ix+10;i++){
    float dx=i-x,dy=j-y,r=ab(dx*c-dy*s),f=dx*s+dy*c;
    if(f< -5.2f||f>7||r>8.7f||(f>1.5f&&r>5.1f)||(f>3.5f&&r>3.6f))continue;
    z=mx(z,node(i,j));
   }
   extension=mx(deployed,z-ground+1.25f);
  }
  return mix(extension,cruise,sm(4,16,height));
 }
 float parkedZ(float x,float y,float yaw){return freeSurface(x,y)+ride(x,y,yaw,0);}
 // Pin a small patch to the same metre grid through changes of terrain
 // detail. Fade the boundary into the ordinary rings, away from the feet.
 float x,y,blend;
 void anchor(){
  x=params[112];y=params[113];
  blend=params[114]?sm(105,75,mx(ab(x-X),ab(y-Y)))*sm(35,15,params[16]==2?params[22]:0):0;
 }
 float weight(float a,float b){
  return blend*sm(13,9,mx(ab(a-x),ab(b-y)));
 }
}
