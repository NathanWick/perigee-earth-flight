// Sparse, 1 m voxel columns. Unedited terrain keeps its continuous relief.
// A modified column can have separate floors, overhangs, roofs and tunnels.
// Extended cells use unused byte values. 0..14 and the original
// operation codes retain their meanings. No extra per-column storage.
int matOf(int v){return v<64?v:1+(v-64)/12;}
int formOf(int v){return v<64?0:1+(v-64)%12;}
int piece(int material,int form){return 64+12*(material-1)+form-1;}
bool partial(int m){return m>=64&&m<232&&formOf(m)<12&&(matOf(m)<=5||matOf(m)>=9);}
float sliceHeight(int form,float u,float v){
 if(form<4)return form*.25f;
 switch(form%4){case 0:return u;case 1:return v;case 2:return 1-u;default:return 1-v;}
}
float bottomAt(int m,float u,float v){
 int form=formOf(m);return form>=8?sliceHeight(form,u,v):0;
}
float topAt(int m,float u,float v){
 int form=formOf(m);return !form||form>=8?1:sliceHeight(form,u,v);
}
constexpr int MAXCOL=81920+16384,LOW=48,HIGH=80;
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
namespace sanctuary {extern int last;}
API(resetWorld) void resetWorld(){
 sanctuary::last=0;
 ++revision;sculpt::clear();memset(slots,0,sizeof slots);used=0;stored=false;
 memset(cuts,0,sizeof cuts);
}
API(solidAt) int solidAt(int x,int y,int z){
 auto c=lookup(x,y);return c?c->get(z):hollows::open(x+.5f,y+.5f,z+.5f)?0:z<natural(x,y)?7:0;
}
API(modified) int modified(int x,int y){return lookup(x,y)!=nullptr;}
API(elevation) float elevation(float x,float y){
 auto c=lookup(fl(x),fl(y));if(!c)return terrainZ(x,y);
 return c->top-1+topAt(c->get(c->top-1),x-c->x,y-c->y);
}
API(footing) float footing(float x,float y,float below){
 auto c=lookup(fl(x),fl(y));
 if(!c){
  auto p=hollows::site(x,y);
  if(!hollows::inside(p))return terrainZ(x,y);
  auto cut=hollows::column(x,y);
  if(below>=cut.skin-.001f&&!cut.broken())return cut.skin;
  int lane=hollows::passage(p,below,1.15f);
  if(lane>=0&&land(x,y)>.92f)return hollows::floor(p.y,p,lane);
  return terrainZ(x,y);
 }
 for(int k=mn(c->top-1,fl(below));k>=c->base-LOW;k--){
  int m=c->get(k);if(!m)continue;
  float z=k+topAt(m,x-c->x,y-c->y);
  if(z<=below+.0001f&&z>k+bottomAt(m,x-c->x,y-c->y))return z;
 }
 return c->base-LOW;
}
API(ceiling) float ceiling(float x,float y,float feet){
 auto c=lookup(fl(x),fl(y));
 if(!c){
  auto p=hollows::site(x,y);
  int lane=hollows::passage(p,feet,.15f);
  if(lane>=0&&land(x,y)>.92f){
   auto cut=hollows::column(x,y);
   if(lane!=cut.lane||(!cut.broken()&&feet<cut.skin-.001f))return hollows::roof(p,lane);
  }
  return 10000;
 }
 for(int k=int(mx(fl(feet+.001f),c->base-LOW));k<c->top;k++){
  int m=c->get(k);if(!m)continue;
  float hi=k+topAt(m,x-c->x,y-c->y),lo=k+bottomAt(m,x-c->x,y-c->y);
  if(hi>feet+.001f&&hi>lo)return lo;
 }
 return 10000;
}
bool change(int x,int y,int z,int mat){
 int idx=hashSlot(x,y);
 if(!slots[idx]){
  int b=natural(x,y);
  if(used>=MAXCOL||z<b-LOW||z>=b+HIGH||(!mat&&z>=b))return false;
  Column &c=columns[used];slots[idx]=++used;
  c.x=x;c.y=y;c.base=c.top=c.lo=c.hi=b;
  bool tube=hollows::tube(x+.5f,y+.5f);
  for(int j=0;j<LOW+HIGH;j++){
   int level=b+j-LOW;
   c.cell[j]=j>=LOW||tube&&hollows::open(x+.5f,y+.5f,level+.5f)?0:j<LOW-3?7:6;
  }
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
 if(mat>=20&&mat<=32){stored=false;return sculpt::brush(x,y,z,mat);}
 if(partial(mat)){stored=false;return change(x,y,z,mat);}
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
