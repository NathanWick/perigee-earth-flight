// Sparse, 1 m voxel columns. Unedited terrain keeps its continuous relief.
// A modified column can have separate floors, overhangs, roofs and tunnels.
constexpr int MAXCOL=81920,LOW=48,HIGH=80;
struct Column{
 int x,y,base,top,lo,hi;
 B cell[LOW+HIGH];
 int get(int z)const{return z<base-LOW?7:z>=top?0:cell[z-base+LOW];}
};
Column columns[MAXCOL];
int slots[262144],used;
bool stored;
U revision=1;
API(worldRevision) U worldRevision(){return revision;}
B cuts[512*512];
API(maskData) B* maskData(){return cuts;}
API(size) int size(){return used;}
int hashSlot(int x,int y){
 int i=seed(x,y)&262143;
 while(slots[i]){
  auto &c=columns[slots[i]-1];
  if(c.x==x&&c.y==y)break;
  i=(i+1)&262143;
 }
 return i;
}
Column* lookup(int x,int y){
 if(!used)return nullptr;
 int k=slots[hashSlot(x,y)];return k?columns+k-1:nullptr;
}
int natural(int x,int y){return int(fl(terrainZ(x+.5f,y+.5f)+.5f));}
API(resetWorld) void resetWorld(){
 ++revision;sculpt::clear();memset(slots,0,sizeof slots);used=0;stored=false;
 memset(cuts,0,sizeof cuts);
}
API(solidAt) int solidAt(int x,int y,int z){
 auto c=lookup(x,y);return c?c->get(z):z<natural(x,y)?7:0;
}
API(modified) int modified(int x,int y){return lookup(x,y)!=nullptr;}
API(elevation) float elevation(float x,float y){
 auto c=lookup(fl(x),fl(y));return c?float(c->top):terrainZ(x,y);
}
API(footing) float footing(float x,float y,float below){
 auto c=lookup(fl(x),fl(y));
 if(!c)return terrainZ(x,y);
 int k=mn(c->top,fl(below));
 while(k>c->base-LOW&&!c->get(k-1))k--;
 return k;
}
API(ceiling) float ceiling(float x,float y,float feet){
 auto c=lookup(fl(x),fl(y));if(!c)return 10000;
 for(int k=int(mx(fl(feet+.001f),c->base-LOW));k<c->top;k++)if(c->get(k))return k;
 return 10000;
}
bool change(int x,int y,int z,int mat){
 int idx=hashSlot(x,y);
 if(!slots[idx]){
  int b=natural(x,y);
  if(used>=MAXCOL||z<b-LOW||z>=b+HIGH||(!mat&&z>=b))return false;
  Column &c=columns[used];slots[idx]=++used;
  c.x=x;c.y=y;c.base=c.top=c.lo=c.hi=b;
  for(int j=0;j<LOW+HIGH;j++)c.cell[j]=j<LOW-3?7:j<LOW?6:0;
 }
 auto &c=columns[slots[idx]-1];
 if(z<c.base-LOW||z>=c.base+HIGH||c.get(z)==mat)return false;
 c.cell[z-c.base+LOW]=mat;
 c.lo=mn(c.lo,z);c.hi=mx(c.hi,z+1);
 c.top=mx(c.top,z+1);
 while(c.top>c.base-LOW&&!c.get(c.top-1))c.top--;
 return true;
}
#include "impact.h"
API(edit) int edit(int x,int y,int z,int mat){
 ++revision;
 if(mat>=40&&mat<=42){stored=false;return fracture::smash(x,y,z,mat);}
 if(mat>=20&&mat<=31){stored=false;return sculpt::brush(x,y,z,mat);}
 if(mat<0||mat>14||mat==6||mat==7)return 0;
 stored=false;
 if(mat!=8)return change(x,y,z,mat);
 int total=0;
 for(int j=-5;j<=5;j++)for(int i=-5;i<=5;i++){
  int r=24-i*i-j*j;if(r<0)continue;
  int k=root(r);
  for(int a=-k;a<=k;a++)total+=change(x+i,y+j,z+a,0);
 }
 return total;
}
