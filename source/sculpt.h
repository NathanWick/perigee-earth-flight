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
// Vertical cut through the same immutable fault system and editable
// exterior. A negative cover is a real opening, not a lower height map
// smeared across the chamber. Keep the buried bed in a separate span.
namespace hollows {
struct Rock {
 float skin,cover,bed;
 int lane;
 bool broken()const{return lane>=0&&cover<=0;}
 float ground()const{return broken()?bed:skin;}
};
float thickness(Site s,int k,float cover){
 float edge=mn(mn(s.y,length-s.y),-side(s,k));
 return mx(cover,mx(1.05f-edge,-.35f));
}
Rock column(float x,float y){
 Site s=site(x,y);
 float skin=surface(x,y,countryRock(x,y),s)+sculpt::offset(x,y);
 int k=upper(s);
 if(k<0||land(x,y)<=.92f)return {skin,64,skin,-1};
 float vault=roof(s,k);
 // Preserve the jamb and the web between levels. Excavation can
 // remove the cap, never the bed or another branch below it.
 float cover=thickness(s,k,skin-vault);
 return {vault+cover,cover,floor(s.y,s,k),k};
}
}
API(terrainLevel) float terrainZ(float x,float y){return hollows::column(x,y).ground();}
API(rockCover) float rockCover(float x,float y){
 auto q=hollows::column(x,y);
 return q.lane<0?10000:q.cover;
}
API(soilChange) float soilChange(float x,float y){return sculpt::offset(x,y);}
extern "C" int modified(int,int);
namespace sculpt {
int brush(int x,int y,int cm,int id){
 bool hand=id==32;
 int mode=(id-20)/3,size=(id-20)%3,r=size==0?3:size==1?6:10;
 if(hand){
  if((cm!=-35&&cm!=-50&&cm!=35&&cm!=50)||land(x,y)<.93f||shoreDistance(x,y)<2)return 0;
  if(modified(x,y)||modified(x-1,y)||modified(x,y-1)||modified(x-1,y-1))return 0;
  float dz=at(x,y).dz;
  if(cm>0?dz>=-.001f:dz<=-2.999f||hollows::column(x,y).broken())return 0;
 }
 // Calculate the entire dab before writing any samples so smoothing has no directional bias.
 Node pending[441];int n=0,extra=0;
 for(int j=y-r;j<=y+r;j++)for(int i=x-r;i<=x+r;i++){
  float d=root(sq(i-x)+sq(j-y))/r;
  if(d>=1||modified(i,j)||modified(i-1,j)||modified(i,j-1)||modified(i-1,j-1))continue;
  if(hand&&(land(i,j)<.93f||shoreDistance(i,j)<.5f))continue;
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
  if(hand){
   // A boot-width flat centre, rounded shoulders and shallow scoops.
   // Backfill only reverses missing soil. It cannot create a mound.
   float next=old+cm*.01f*(1-sm(.34f,.91f,d));
   dz=cm<0?mn(old,mx(-3,next)):mx(old,mn(0,next));
   if(cm<0&&hollows::column(i,j).broken())continue;
  }
  if(ab(dz-old)<.0001f)continue;
  if(!at(i,j).used)extra++;
  pending[n++]={i,j,dz,true};
 }
 if(count+extra>150000)return 0;
 for(int k=0;k<n;k++){
  Node p=pending[k];auto &q=at(p.x,p.y);
  if(!count){left=right=p.x;bottom=top=p.y;}
  if(!q.used)count++;
  left=mn(left,p.x);right=mx(right,p.x);bottom=mn(bottom,p.y);top=mx(top,p.y);
  q=p;
 }
 return n;
}
}
