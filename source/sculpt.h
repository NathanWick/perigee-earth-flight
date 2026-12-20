// Continuous ground sampled by rendering, walking, landing and voxel foundations.
// Absolute metre nodes avoid allocating a height field for the entire planet.
namespace sculpt {
struct Node{int x,y;float dz;bool used;};
constexpr int MASK=262143;
Node grid[MASK+1];
int count,left,right,bottom,top;
void clear(){
 if(count)memset(grid,0,sizeof grid);
 count=0;
}
bool nearby(float x,float y){return count&&x>left-2&&x<right+2&&y>bottom-2&&y<top+2;}
Node& at(int i,int j){
 U k=seed(i,j)&MASK;
 while(grid[k].used&&(grid[k].x!=i||grid[k].y!=j))k=(k+1)&MASK;
 return grid[k];
}
float offset(float x,float y){
 if(!nearby(x,y))return 0;
 int i=fl(x),j=fl(y);
 return mix(mix(at(i,j).dz,at(i+1,j).dz,x-i),mix(at(i,j+1).dz,at(i+1,j+1).dz,x-i),y-j);
}
}
#include "strata.h"
float terrainZ(float x,float y){return strata::ground(x,y);}
API(rockCover) float rockCover(float x,float y){return strata::cover(x,y);}
API(soilChange) float soilChange(float x,float y){return sculpt::offset(x,y);}
extern "C" int modified(int,int);
namespace sculpt {
// A preview uses the same pending-node plan as the actual edit. The
// unchanged perimeter closes the interpolated volume at the brush rim.
float surfacePlan[21*21][2];
API(digSkin) float* digSkin(){return surfacePlan[0];}
int brush(int x,int y,int cm,int id,bool preview=false){
 bool hand=id==32||id==38;
 int mode=(id-20)/3,size=(id-20)%3,r=size==0?3:size==1?6:10;
 if(id==38)r=3;
 if(id==37)r=10; // Wide aerial backfill only restores missing soil.
 if(hand){
  if((cm!=-35&&cm!=-50&&cm!=35&&cm!=50)||land(x,y)<.93f||shoreDistance(x,y)<-1.5f)return 0;
  if(modified(x,y)||modified(x-1,y)||modified(x,y-1)||modified(x-1,y-1))return 0;
  float dz=at(x,y).dz;
  if(cm<0&&(dz<=-2.999f||strata::cut(x,y)||rockCover(x,y)<=0))
   return preview?0:strata::excavate(x,y,int(fl(terrainZ(x,y)*100+.5f))+cm,33);
  if(cm>0&&strata::cut(x,y))
   return strata::excavate(x,y,int(fl(terrainZ(x,y)*100+.5f))+cm,35);
  if(id==32&&cm>0&&dz>=-.001f)return 0;
 }
 // Calculate the entire dab before writing any samples so smoothing has no directional bias.
 Node pending[441];int n=0,extra=0;
 for(int j=y-r;j<=y+r;j++)for(int i=x-r;i<=x+r;i++){
  float d=root(sq(i-x)+sq(j-y))/r;
  if(d>=1||modified(i,j)||modified(i-1,j)||modified(i,j-1)||modified(i-1,j-1))continue;
  if(hand&&(land(i,j)<.93f||shoreDistance(i,j)<-1.5f))continue;
  float b=baseTerrain(i,j),old=at(i,j).dz,h=b+old;
  float delta=mode==0?1.2f:-1.2f;
  if(mode==2){
   float sum=0;
   for(int v=-2;v<=2;v++)for(int u=-2;u<=2;u++)sum+=terrainZ(i+u,j+v);
   delta=(sum*.04f-h)*.85f;
  }
  if(mode==3)delta=cm*.01f-h;
  float f=1-sm(mode==3?.44f:.03f,1,d);
  float dz=mn(90,mx(-60,old+delta*f));
  if(id==37)dz=mx(old,mn(0,old+1.2f*f));
  if(hand){
   // A boot-width flat centre, rounded shoulders and shallow scoops.
   // Older backfill strokes stop at the base soil line. Fill can raise it.
   float next=old+cm*.01f*(1-sm(.34f,.91f,d));
   dz=id==38?mn(90,next):cm<0?mn(old,mx(-3,next)):mx(old,mn(0,next));
   if(cm<0&&rockCover(i,j)<=0)continue;
  }
  if(ab(dz-old)<.0001f)continue;
  if(!at(i,j).used)extra++;
  pending[n++]={i,j,dz,true};
 }
 if(count+extra>150000)return 0;
 if(preview){
  int side=2*r+1;
  for(int j=-r;j<=r;j++)for(int i=-r;i<=r;i++){
   auto &p=surfacePlan[(j+r)*side+i+r];
   p[0]=p[1]=terrainZ(x+i,y+j);
  }
  for(int k=0;k<n;k++){
   auto &p=pending[k];
   surfacePlan[(p.y-y+r)*side+p.x-x+r][1]+=p.dz-at(p.x,p.y).dz;
  }
  return n?side:0;
 }
 for(int k=0;k<n;k++){
  Node p=pending[k];auto &q=at(p.x,p.y);
  if(!count){left=right=p.x;bottom=top=p.y;}
  if(!q.used)count++;
  left=mn(left,p.x);right=mx(right,p.x);bottom=mn(bottom,p.y);top=mx(top,p.y);
  q=p;
 }
 return n;
}
API(digSurface) int digSurface(int x,int y,int cm,int id){
 if(!(id>=23&&id<=25)&&!(id==32&&cm<0))return 0;
 return brush(x,y,cm,id,true);
}
}
