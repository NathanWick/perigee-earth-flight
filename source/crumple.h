// Dented bodywork. public/crumple.js pushes the points of a coarse cage and
// every panel of the vehicle follows it. Slot 0 is the vehicle being driven,
// the others follow the parked rows. The cage has the same size as over there.
namespace crumple {
constexpr int A=8,B=5,C=4;
constexpr V low={-2.8f,-1.4f,0},high={2.8f,1.4f,2.4f};
struct Cage {float on,lost,v[A*B*C][3];} cages[13];
API(dentCage) float* dentCage(){return &cages[0].on;}
enum Part {Hood=4,Front,Rear,Left,Right,Engine};
const Cage *active=nullptr;
int lost=0;
V o,f,r,u;
bool gone(int part){return lost>>part&1;}
// Shift of a point of the body, in its own axes.
V shift(V p){
 if(!active)return {};
 float x=(p.x-low.x)/(high.x-low.x)*(A-1),y=(p.y-low.y)/(high.y-low.y)*(B-1),z=(p.z-low.z)/(high.z-low.z)*(C-1);
 x=mx(0,mn(A-1.001f,x));y=mx(0,mn(B-1.001f,y));z=mx(0,mn(C-1.001f,z));
 int i=x,j=y,k=z;x-=i;y-=j;z-=k;
 V sum={};
 for(int n=0;n<8;n++){
  int a=n&1,b=n>>1&1,c=n>>2;
  const float *q=active->v[((i+a)*B+j+b)*C+k+c];
  float w=(a?x:1-x)*(b?y:1-y)*(c?z:1-z);
  sum=sum+V{q[0],q[1],q[2]}*w;
 }
 // Sheet metal folds into creases. Their depth follows the dent.
 float d=root(dot(sum,sum));
 if(d<.004f)return {};
 float fold=sin1(p.x*9.1f+p.y*5.3f+p.z*3.7f)+.7f*sin1(p.y*12.7f-p.z*10.1f+p.x*4.1f);
 return sum+V{.3f,.25f,1}*(fold*.055f*mn(.55f,d))+V{0,0,.0f};
}
V local(V p){V q=p-o;return {dot(q,f),dot(q,r),dot(q,u)};}
V bend(V p,float &moved){
 V d=shift(local(p));moved=mx(moved,dot(d,d));
 return p+f*d.x+r*d.y+u*d.z;
}
}
