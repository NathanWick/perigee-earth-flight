// Continuous ground sampled by rendering, walking, landing and voxel foundations.
// Absolute metre nodes avoid allocating a height field for the entire planet.
#include "regions.h"
#include "ages.h"
namespace sculpt {
struct Node{int x,y;float dz;bool used,tilled;};
constexpr int MASK=262143;
Node grid[MASK+1];
int count,left,right,bottom,top;
void clear(){
 if(count)memset(grid,0,sizeof grid);
 count=0;regions::clear();
}
bool nearby(float x,float y){return regions::near(x,y)||count&&x>left-2&&x<right+2&&y>bottom-2&&y<top+2;}
Node& at(int i,int j){
 U k=seed(i,j)&MASK;
 while(grid[k].used&&(grid[k].x!=i||grid[k].y!=j))k=(k+1)&MASK;
 return grid[k];
}
float localOffset(float x,float y){
 if(!count||x<=left-1||x>=right+1||y<=bottom-1||y>=top+1)return 0;
 int i=fl(x),j=fl(y);
 if(x==i&&y==j)return at(i,j).dz;
 return mix(mix(at(i,j).dz,at(i+1,j).dz,x-i),mix(at(i,j+1).dz,at(i+1,j+1).dz,x-i),y-j);
}
float offset(float x,float y){return regions::offset(x,y)+localOffset(x,y);}
// A fill buries the old river, lake or sea under it. The survey still
// knows their outline, but this ground is ordinary soil now.
bool filled(float x,float y){
 float dz=offset(x,y);
 return dz>.05f&&(land(x,y)>=.93f||baseTerrain(x,y)+dz>.3f);
}
}
#include "strata.h"
float terrainZ(float x,float y){return strata::ground(x,y);}
API(rockCover) float rockCover(float x,float y){return strata::cover(x,y);}
API(soilChange) float soilChange(float x,float y){return sculpt::offset(x,y);}
API(regionBed) float regionBed(float x,float y){return baseTerrain(x,y)+sculpt::offset(x,y);}
extern "C" int modified(int,int);
namespace sculpt {
// Open banks and dry land take a hand tool. The bed of a river, lake or sea
// does not, until a fill buries it.
bool dry(float x,float y){return land(x,y)>=.93f&&shoreDistance(x,y)>=-1.5f;}
// 0 on land, 1 where a fill buries the bed, 2 on the bed itself.
API(waterBed) int waterBed(float x,float y){return dry(x,y)?0:filled(x,y)?1:2;}
// A preview uses the same pending-node plan as the actual edit. The
// unchanged perimeter closes the interpolated volume at the brush rim.
API(tilled) int worked(int x,int y){
 return count&&x>=left&&x<=right&&y>=bottom&&y<=top&&at(x,y).tilled;
}
float surfacePlan[21*21][2];
// Dig and Fill once wrote zero in their unused height slot, so a small tag
// there can name any radius under 10 m. Level tags its height instead.
// Untagged strokes keep the 3, 6 or 10 m that their operation stands for.
int brushRadius(int cm,int id){
 if((id==20||id==23)&&cm<-100000&&cm>-100010)return -100000-cm;
 if(id==29)if(int r=strata::laserWidth(cm))return r;
 int size=(id-20)%3;
 return size==0?3:size==1?6:10;
}
API(digSkin) float* digSkin(){return surfacePlan[0];}
int brush(int x,int y,int cm,int id,bool preview=false){
 // One reserved code below the tractor grade range. Hand hoeing tags
 // the addressed soil square without grading its neighbours or moving water.
 bool plow=id==19,hoe=plow&&cm==-51200001,hand=id==32||id==38;
 // Carry the hitch centre at 1/16 m resolution in the low byte of
 // each journal entry. The absolute grade above it is in centimetres.
 float ox=0,oy=0;
 if(plow){ox=(cm&15)/16.f;oy=((cm>>4)&15)/16.f;cm>>=8;}
 // The rim at radius 1 leaves just the centre metre node changed,
 // including in the live preview.
 int mode=(id-20)/3,r=brushRadius(cm,id);
 if(id==29)strata::laserWidth(cm);
 // A fixed invert keeps successive square cuts flush. The outer metre
 // interpolates up to the bank and the corners retain a small bevel.
 int trench=id==43?strata::laserWidth(cm):0;
 if(id==43){mode=3;r=trench?trench/2+1:2;}
 if(plow){mode=3;r=hoe?0:3;}
 if(id==38)r=3;
 if(id==37)r=10; // Wide aerial backfill only restores missing soil.
 // Only a stroke centred on a buried bed may work the rest of it, so a
 // saved stroke on the old bank still replays exactly as it was cut.
 // Rock columns there are measured from the old waterline, not from the bed
 // that people stand on, so the scoops themselves go on down through the fill.
 bool buried=false;
 if(hand){
  if(cm!=-35&&cm!=-50&&cm!=35&&cm!=50)return 0;
  buried=!dry(x,y);
  if(buried&&!filled(x,y))return 0;
  if(modified(x,y)||modified(x-1,y)||modified(x,y-1)||modified(x-1,y-1))return 0;
  float dz=at(x,y).dz;
  if(cm<0&&((dz<=-2.999f&&!buried)||strata::cut(x,y)||rockCover(x,y)<=0))
   return preview?0:strata::excavate(x,y,int(fl(terrainZ(x,y)*100+.5f))+cm,33);
  if(cm>0&&strata::cut(x,y))
   return preview?0:strata::excavate(x,y,int(fl(terrainZ(x,y)*100+.5f))+cm,35);
  if(id==32&&cm>0&&dz>=-.001f)return 0;
 }
 // Calculate the entire dab before writing any samples so smoothing has no directional bias.
 Node pending[441];int n=0,extra=0;
 for(int j=y-r;j<=y+r;j++)for(int i=x-r;i<=x+r;i++){
  float d=root(sq(i-x-ox)+sq(j-y-oy))/(plow?2.125f:r);
  if(plow&&(land(i,j)<.93f||strata::cut(i,j)||rockCover(i,j)<=0))continue;
  if(trench){
   float centre=trench%2?0:.5f;
   d=root(sq(i-x-centre)+sq(j-y-centre))/(trench*.5f);
  }
  if(d>=1||modified(i,j)||modified(i-1,j)||modified(i,j-1)||modified(i-1,j-1))continue;
  if(hand&&!dry(i,j)&&!(buried&&filled(i,j)))continue;
  float b=baseTerrain(i,j)+regions::offset(i,j),old=at(i,j).dz,h=b+old;
  float delta=mode==0?1.2f:-1.2f;
  if(mode==2){
   float sum=0;
   for(int v=-2;v<=2;v++)for(int u=-2;u<=2;u++)sum+=terrainZ(i+u,j+v);
   delta=(sum*.04f-h)*.85f;
  }
  if(mode==3)delta=cm*.01f-h;
  float f=mode==3?1-sm(.44f,1,d):soilWeight(d);
  // Reject cliffs and never re-cut an already prepared patch. Soil
  // state and bed offsets replay together without consulting live water.
  if(plow){
   if(hoe)delta=0;
   if(ab(delta)>1.25f||at(i,j).tilled)continue;
   f=1;
  }
  if(trench){if(delta>=0)continue;f=1;}
  else if(id==43)f=(i!=x&&j!=y)?.94f:1.f;
  float dz=mn(90,mx(-60,old+delta*f));
  if(id==37)dz=mx(old,mn(0,old+1.2f*f));
  if(hand){
   // A boot-width flat centre, rounded shoulders and shallow scoops.
   // Older backfill strokes stop at the base soil line. Fill can raise it.
   float next=old+cm*.01f*(1-sm(.34f,.91f,d));
   dz=id==38?mn(90,next):cm<0?mn(old,mx(buried?-60:-3,next)):mx(old,mn(0,next));
   if(cm<0&&rockCover(i,j)<=0)continue;
  }
  if(!plow&&ab(dz-old)<.0001f)continue;
  if(!at(i,j).used)extra++;
  pending[n++]={i,j,dz,true,plow};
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
bool raise(int x,int y,float up){
 auto &q=at(x,y);
 if(!q.used&&count>=150000)return false;
 if(!count){left=right=x;bottom=top=y;}
 if(!q.used)count++;
 left=mn(left,x);right=mx(right,x);bottom=mn(bottom,y);top=mx(top,y);
 q={x,y,mn(90,q.dz+up),true,false};
 return true;
}
API(digSurface) int digSurface(int x,int y,int cm,int id){
 // Read-only mode must never enter the backfill writer.
 if(id!=43&&!(id>=20&&id<=25)&&!(id>=29&&id<=32)&&id!=37&&id!=38)return 0;
 return brush(x,y,cm,id,true);
}
}
