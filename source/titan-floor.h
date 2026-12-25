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
// The rest of a Titan bends as it moves, so its skin is taken fresh every time
// somebody walks on it: the triangles within a few steps of them, around them.
// Or all of them are held against one single line.
bool walking,single;constexpr int most=3000;V skin[most][3];int kept;float round=0;
struct Line {V from,way;float limit,best;} line;
// How far along a line it goes through a triangle for the last time.
void through(Line &l,V a,V b,V c){
 const V u=b-a,v=c-a,p=cross(l.way,v);const float det=dot(u,p);if(ab(det)<1e-6f)return;
 const V s=l.from-a;const float f=dot(s,p)/det;if(f<-.0005f||f>1.0005f)return;
 const V q=cross(s,u);const float g=dot(l.way,q)/det;if(g<-.0005f||f+g>1.0005f)return;
 const float t=dot(v,q)/det;if(t>l.best&&t<l.limit)l.best=t;
}
void keep(V a,V b,V c){
 if(single)return through(line,a,b,c);
 const float r=round;
 if(kept>=most||mn(a.x,mn(b.x,c.x))>r||mx(a.x,mx(b.x,c.x))<-r||mn(a.y,mn(b.y,c.y))>r||mx(a.y,mx(b.y,c.y))<-r||mn(a.z,mn(b.z,c.z))>r||mx(a.z,mx(b.z,c.z))<-r)return;
 skin[kept][0]=a;skin[kept][1]=b;skin[kept++][2]=c;
}
float along(V from,V way,float limit){
 Line l={from,way,limit,-1};for(int i=0;i<kept;i++)through(l,skin[i][0],skin[i][1],skin[i][2]);return l.best;
}
// Only what drawHand draws is part of the cast, not the arm behind it.
struct Taking {
 bool was;Taking(int kind):was(taking){taking=open&&kind>=0;}~Taking(){taking=was;}
};
void take(V a,V b,V c){if(walking)keep(a,b,c);else if(taking)sample(a,b,c);}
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
