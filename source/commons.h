// Fixed public grounds use the same section/interval math as player timber.
// Keep their addresses separate from the historical Pinecrest salvage IDs.
extern U revision;
namespace commons {
constexpr int cells=12,grid=96,capacity=24576,maxLinks=131072;
struct Site {float x,y,z;};
Site sites[2];
B zones[cells*cells]; // index 0 is a public garden, 1 is a swimming basin
bool ready;
int head[2][grid][grid],next[maxLinks],piece[maxLinks],links,size;
framewood::Timber parts[capacity];
// The plan emits each enclosure or building consecutively. Bound short runs
// once for the camera and shadow passes, including the widest visible style.
constexpr int batch=32;
constexpr float ranges[]={580,353,96,370,340,2200};
struct Bounds {V center;float radius,distance;};
Bounds bounds[capacity/batch];
float radius(const framewood::Timber& q){
 return root(sq(q.w)+sq(q.t)+sq(.5f*q.length));
}
float distance2(float x,float y,int s){return mx(ab(x-sites[s].x),ab(y-sites[s].y));}
int which(float x,float y){
 if(!ready)return -1;
 if(distance2(x,y,0)<174)return 0;
 if(distance2(x,y,1)<174)return 1;
 return -1;
}
int plot(float &x,float &y){
 float i=fl(x/26),j=fl(y/26);
 x-=(i+.5f)*26;y-=(j+.5f)*26;
 return (i< -6||i>=6||j< -6||j>=6)?0:zones[int(i+6)+12*int(j+6)];
}
float bank(float x,float y){
 if(!ready||distance2(x,y,0)>=156)return 9999;
 x-=sites[0].x;y-=sites[0].y;
 if(plot(x,y)!=1)return 9999;
 // The very same signed bank feeds bathymetry, runoff and surface colour.
 return root(sq(x*.93f)+sq(y+.55f))-8.15f;
}
float grade(float x,float y,float z){
 if(!ready)return z;
 for(int i=0;i<2;i++){
  float d=distance2(x,y,i);
  if(d>=236)continue;
  float level=sites[i].z;
  if(!i)level-=.48f*sm(1.5f,0,bank(x,y));
  return mix(level,z,sm(174,236,d));
 }
 return z;
}
V landscape(float x,float y,V base){
 int k=which(x,y);
 if(k<0)return base;
 float d=distance2(x,y,k);
 x-=sites[k].x;y-=sites[k].y;
 V tint;
 if(!k){
  int zone=plot(x,y);
  constexpr U ground[]={0x76a34f,0xd8be87,0x95b858,0xe3b666,0x549250,0xa5c5c8,0x77aa58,0x81bb6b,0x6ea669};
  float path=sm(9.6f,10.7f,mx(ab(x),ab(y)));
  tint=mix(rgb(ground[zone]),rgb(0xebca91),path);
 }else{
  float curb=mn(ab(x-38*fl(x/38+.5f)),ab(y-38*fl(y/38+.5f)));
  tint=mix(rgb(0x485461),rgb(0xc6bcab),sm(4,5.1f,curb));
  if(mx(ab(x),ab(y))<32)tint=rgb(0xd9b88e);
 }
 return mix(base,tint*(.89f+.19f*noise(x*.36f,y*.36f)),sm(174,162,d));
}
API(groundsStart) B* start(float x,float y,float z,float u,float v,float w){
 size=links=0;ready=false;
 sites[0]={x,y,z};sites[1]={u,v,w};
 memset(head,0,sizeof head);
 return zones;
}
int cell(float v){return int(fl(v*.25f))+grid/2;}
API(groundsMember) int add(int site,float x,float y,float z,float u,float v,float h,float w,float t,float i,float j,float k,U color,int style){
 V a={x,y,z},b={u,v,h},f=b-a,c=(a+b)*.5f;
 float len=root(dot(f,f));
 if(size>=capacity||len<.001f||U(site)>1||U(style)>=6)return 0;
 f=f*(1/len);
 V side={i,j,k};
 if(!t)side=ab(f.z)>.9999f?V{1,0,0}:norm(cross({0,0,1},f));
 V n=norm(cross(f,side));
 auto &q=parts[size];
 q={a,b,f,cross(n,f),n,c,len,w,t,0,color,style,false};
 if(style!=3&&style!=4){ // foliage and facade details have no footprint
  float dx=q.extent({1,0,0})+.001f,dy=q.extent({0,1,0})+.001f;
  float px=c.x-sites[site].x,py=c.y-sites[site].y;
  for(int l=cell(px-dx);l<=cell(px+dx);l++)for(int m=cell(py-dy);m<=cell(py+dy);m++){
   if(U(l)>=grid||U(m)>=grid||links+1>=maxLinks)return 0;
   auto &first=head[site][l][m];
   next[++links]=first;piece[links]=size;first=links;
  }
 }
 return ++size;
}
API(groundsFinish) void finish(){
 for(int i=0;i<size;i+=batch){
  auto &b=bounds[i/batch];
  b={parts[i].center,0,0};
  for(int j=i;j<size&&j<i+batch;j++){
   auto &q=parts[j];
   V v=b.center-q.center;
   b.radius=mx(b.radius,root(dot(v,v))+radius(q));
   b.distance=mx(b.distance,ranges[q.style]);
  }
 }
 ready=true;++revision;
}
int local(float x,float y){
 int k=which(x,y);
 return k<0?0:head[k][cell(x-sites[k].x)][cell(y-sites[k].y)];
}
float floor(float x,float y,float below,float ground){
 for(int i=local(x,y);i;i=next[i]){
  float a,b;
  if(parts[piece[i]].interval(x,y,a,b)&&b<=below+.0001f)ground=mx(ground,b);
 }
 return ground;
}
float ceiling(float x,float y,float feet,float sky){
 for(int i=local(x,y);i;i=next[i]){
  float a,b;
  if(parts[piece[i]].interval(x,y,a,b)&&b>feet+.001f)sky=mn(sky,a);
 }
 return sky;
}
}
