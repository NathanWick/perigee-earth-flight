// Same triangles on the CPU and GPU. A metre lattice covers the foreground
// with progressively longer intervals away from the hull. The surface
// chart and its independently cached terrain bands are never overwritten.
namespace abyss {V color(double,double,float,float);}
namespace ocean {
constexpr int half=36,width=2*half+1;
struct Sounding{int x,y;float z;bool set;};
Sounding soundings[16384];
float sounding(int x,int y){
 auto &s=soundings[seed(x,y)&16383];
 if(!s.set||s.x!=x||s.y!=y)s={x,y,floor(x,y),true};
 return s.z;
}
struct Vertex{V pos;U color;};
Vertex vertices[width][width];
float bottom[width+2][width+2];
int spacing(int i){
 int n=i<0?-i:i;
 // Carry a coarse apron to 248 m beneath both ends of long hulls.
 // A single lattice avoids seams between the near and outer strips.
 int value=n<=16?n:n<=24?16+2*(n-16):n<=30?32+4*(n-24):56+(n-30)*(12+4*(n-31));
 return i<0?-value:value;
}
void mesh(){
 double x=double(X)+cameraTail.x,y=double(Y)+cameraTail.y;
 if(Z-floor(x,y)>520)return;
 // Snap by four metres so neighbours at shared spacings remain aligned.
 int ox=4*int(__builtin_floor(x*.25)),oy=4*int(__builtin_floor(y*.25));
 int coord[width+2];
 for(int i=0;i<=width+1;i++)coord[i]=spacing(i-half-1);
 for(int j=0;j<=width+1;j++)for(int i=0;i<=width+1;i++)
  bottom[j][i]=sounding(ox+coord[i],oy+coord[j]);
 for(int j=1;j<=width;j++)for(int i=1;i<=width;i++){
  float z=bottom[j][i];
  float u=(bottom[j][i+1]-bottom[j][i-1])/(coord[i+1]-coord[i-1]);
  float v=(bottom[j+1][i]-bottom[j-1][i])/(coord[j+1]-coord[j-1]);
  int a=ox+coord[i],b=oy+coord[j];
  V base=abyss::color(a,b,z,root(sq(u)+sq(v)));
  V normal=norm({-u,-v,1});
  float shade=.65f+.44f*mx(0,dot(normal,{-.55f,-.34f,.76f}));
  auto &p=vertices[j-1][i-1];
  p.pos=gridCam(gridOffset(a,b),z);
  p.color=pack(base*shade);
 }
 for(int j=0;j<width-1;j++)for(int i=0;i<width-1;i++){
  auto &a=vertices[j][i],&b=vertices[j][i+1],&c=vertices[j+1][i+1],&d=vertices[j+1][i];
  tri(a.pos,b.pos,c.pos,a.color,b.color,c.color);
  tri(c.pos,d.pos,a.pos,c.color,d.color,a.color);
 }
}
}
