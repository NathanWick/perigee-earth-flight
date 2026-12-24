// What the open hand of a Titan feels like underfoot. The hand is drawn once
// more from above, and instead of a picture its triangles leave their height
// in a grid: a cast of the very shape on screen, with every pad, joint and
// claw. The open hand never changes shape, so one cast serves each kind.
namespace imprint {
constexpr float cell=2.5f,left=-140,low=-240;constexpr int wide=176,deep=148;
constexpr short none=-32768;
short height[4][wide*deep];int made[4];float unit=1;bool open,taking;int now=-1;
// Grid axes: ahead along the fingers, then to the left of the Titan.
void sample(V a,V b,V c){
 auto put=[&](V p){return V{(p.x/unit-left)/cell,(p.y/unit-low)/cell,p.z/unit};};
 a=put(a);b=put(b);c=put(c);
 const float det=(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);if(ab(det)<1e-5f)return;
 const int x0=mx(0,mn(a.x,mn(b.x,c.x))),x1=mn(wide-1,mx(a.x,mx(b.x,c.x))+1),y0=mx(0,mn(a.y,mn(b.y,c.y))),y1=mn(deep-1,mx(a.y,mx(b.y,c.y))+1);
 for(int j=y0;j<=y1;j++)for(int i=x0;i<=x1;i++){
  const float u=((i-a.x)*(c.y-a.y)-(j-a.y)*(c.x-a.x))/det,v=((b.x-a.x)*(j-a.y)-(b.y-a.y)*(i-a.x))/det;
  if(u<-.001f||v<-.001f||u+v>1.001f)continue;
  short &h=height[now][j*wide+i];const float z=(a.z+(b.z-a.z)*u+(c.z-a.z)*v)*64;
  if(z>h)h=short(mx(-32000,mn(32000,z)));
 }
}
// Only what drawHand draws is part of the cast, not the arm behind it.
struct Taking {
 bool was;Taking(int kind):was(taking){taking=open&&kind>=0;}~Taking(){taking=was;}
};
// Plain and lowered detail differ by metres, so the cast follows the drawing.
int grade(){return params[144]==2?2:1;}
bool known(int kind){return made[kind]==grade();}
// Height over the plane of the palm, or -1000 beside the hand.
float at(int kind,float a,float b){
 const float x=(a-left)/cell,y=(b-low)/cell;const int i=int(x),j=int(y);
 if(x<0||y<0||i>=wide-1||j>=deep-1)return -1000;
 const float u=x-i,v=y-j;const short *h=height[kind]+j*wide+i;
 const float w[]={(1-u)*(1-v),u*(1-v),(1-u)*v,u*v};const short q[]={h[0],h[1],h[wide],h[wide+1]};
 float sum=0,all=0;for(int n=0;n<4;n++)if(q[n]!=none){sum+=q[n]*w[n];all+=w[n];}
 return all<.5f?-1000:sum/(all*64);
}
}
