// What the open hand of a Titan feels like underfoot. The hand is drawn once
// more from above, and instead of a picture its triangles leave their height
// in a grid: a cast of the very shape on screen, with every pad, joint and
// claw. The grid is coarser than a boot, so a second look keeps the triangles
// that lie on top, and boots stand on those. The open hand never changes shape,
// so one cast serves each kind.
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
// The triangles on top, corners in 1/100 of a metre at size one around the
// middle of the grid, and a list of them for every field of 8 by 8.
constexpr float field=8,midX=80,midY=-55;constexpr int across=56,down=48,room=9000,links=60000;
struct Tile {short at[9];};
Tile tops[4][room];int topCount[4],firstLink[4][across*down+1];unsigned short link[4][links];
bool closing; // the second look
void stay(V a,V b,V c){
 int &n=topCount[now];if(n>=room)return;
 const V p[]={a*(1/unit),b*(1/unit),c*(1/unit)};
 const float turn=(p[1].x-p[0].x)*(p[2].y-p[0].y)-(p[1].y-p[0].y)*(p[2].x-p[0].x);if(ab(turn)<1e-4f)return;
 // Below everything around it, so nobody ever stands on it.
 const float top=mx(p[0].z,mx(p[1].z,p[2].z));float low0=1e9f;bool seen=false;
 const int x0=mx(0,fl((mn(p[0].x,mn(p[1].x,p[2].x))-left)/cell)),x1=mn(wide-1,fl((mx(p[0].x,mx(p[1].x,p[2].x))-left)/cell)+1),y0=mx(0,fl((mn(p[0].y,mn(p[1].y,p[2].y))-low)/cell)),y1=mn(deep-1,fl((mx(p[0].y,mx(p[1].y,p[2].y))-low)/cell)+1);
 for(int j=y0;j<=y1;j++)for(int i=x0;i<=x1;i++){const short h=height[now][j*wide+i];if(h==none){seen=true;low0=-1e9f;}else low0=mn(low0,h/64.f);}
 if(x0>x1||y0>y1||!seen&&top<low0-.05f)return;
 Tile &t=tops[now][n];
 for(int i=0;i<3;i++){
  const float v[]={p[i].x-midX,p[i].y-midY,p[i].z};
  for(int j=0;j<3;j++){if(ab(v[j])>320)return;t.at[3*i+j]=short(fl(v[j]*100+.5f));}
 }
 n++;
}
// Which fields a triangle touches.
template<class F> void fields(const Tile &t,F each){
 const auto lo=[&](int j){return mn(t.at[j],mn(t.at[3+j],t.at[6+j]))*.01f;};const auto hi=[&](int j){return mx(t.at[j],mx(t.at[3+j],t.at[6+j]))*.01f;};
 const int x0=mx(0,fl(lo(0)/field)+across/2),x1=mn(across-1,fl(hi(0)/field)+across/2),y0=mx(0,fl(lo(1)/field)+down/2),y1=mn(down-1,fl(hi(1)/field)+down/2);
 for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++)each(y*across+x);
}
void sortOut(){
 int *f=firstLink[now];for(int i=0;i<=across*down;i++)f[i]=0;
 for(int i=0;i<topCount[now];i++)fields(tops[now][i],[&](int q){f[q+1]++;});
 for(int i=0;i<across*down;i++)f[i+1]+=f[i];
 if(f[across*down]>links){topCount[now]=0;for(int i=0;i<=across*down;i++)f[i]=0;return;}
 for(int i=topCount[now]-1;i>=0;i--)fields(tops[now][i],[&](int q){link[now][--f[q+1]]=i;});
 // Each start now sits one place too far on.
 for(int i=0;i<across*down;i++)f[i]=f[i+1];
 int all=0;for(int i=0;i<topCount[now];i++)fields(tops[now][i],[&](int){all++;});f[across*down]=all;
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
void take(V a,V b,V c){if(walking)keep(a,b,c);else if(taking){if(closing)stay(a,b,c);else sample(a,b,c);}}
// Plain and lowered detail differ by metres, so the cast follows the drawing.
int grade(){return (params[144]==2?2:1)+(gpu?2:0);}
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
// The drawn skin itself, to the centimetre. Outside it the cast answers.
float skinAt(int kind,float a,float b){
 const float x=a-midX,y=b-midY;const int i=fl(x/field)+across/2,j=fl(y/field)+down/2;float best=-1000;
 if(i>=0&&j>=0&&i<across&&j<down){
  const int q=j*across+i;
  for(int n=firstLink[kind][q];n<firstLink[kind][q+1];n++){
   const short *t=tops[kind][link[kind][n]].at;const float px=x*100-t[0],py=y*100-t[1],ux=t[3]-t[0],uy=t[4]-t[1],vx=t[6]-t[0],vy=t[7]-t[1],det=ux*vy-uy*vx;
   if(det==0)continue;
   const float u=(px*vy-py*vx)/det,v=(ux*py-uy*px)/det;if(u<-.002f||v<-.002f||u+v>1.002f)continue;
   best=mx(best,(t[2]+(t[5]-t[2])*u+(t[8]-t[2])*v)*.01f);
  }
 }
 return best>-900?best:at(kind,a,b);
}
API(handTiles) int handTiles(int kind){return topCount[kind]*100000+firstLink[kind][across*down];}
}
