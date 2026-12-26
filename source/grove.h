// Permanent changes use the terrain journal's integer cells. Transient
// motion bends the same geometry that produced the standing tree.
namespace grove {
U treeStamp=1;
// Where each of the latest changes was, the way bedCache keeps the strokes of
// a shovel. The shade under trees is measured over a wide area. One felled
// tree must not have all of it measured again, out to the horizon. A plain
// ++treeStamp is a change without a place, which still refreshes everything.
struct Spot {float x,y,r;U stamp;};
Spot spots[32];
void touch(float x,float y,float r=1){++treeStamp;spots[treeStamp&31]={x,y,r,treeStamp};stored=false;}
// Every change after `since` has a place, and is clear of what the caller kept.
template<class Clear> bool elsewhere(U since,Clear clear){
 if(treeStamp-since>32)return false;
 while(since!=treeStamp){
  auto &s=spots[++since&31];
  if(s.stamp!=since||!clear(s))return false;
 }
 return true;
}
struct Cut{int x,y;bool used,removed,chipped;float height,cx,cy,radius;};
constexpr int cutSlots=131072,cutLimit=cutSlots*3/4;
Cut table[cutSlots];
int total=0;
float broadest=0; // the thickest stump that was drawn
API(clearGrove) void clear(){if(total){memset(table,0,sizeof table);total=0;}broadest=0;stored=false;++treeStamp;}
Cut& cell(int x,int y){
 U k=seed(x,y)&(cutSlots-1);
 while(table[k].used&&(table[k].x!=x||table[k].y!=y))k=(k+1)&(cutSlots-1);
 return table[k];
}
API(fell) void remove(int x,int y){
 if(total>=cutLimit)return;
 Cut &c=cell(x,y);if(c.used)return;
 c={x,y,true};++total;touch(x+.5f,y+.5f);
}
// Room left for cleared trees. A cut tree can still lose its stump.
API(treeRoom) int treeRoom(){return cutLimit-total;}
API(treeCut) int treeCut(int x,int y){return cell(x,y).used;}
API(chipStump) void chipStump(int x,int y){
 auto &c=cell(x,y);if(c.used){c.chipped=true;touch(x+.5f,y+.5f);}
}
API(removeStump) void removeStump(int x,int y){
 Cut &c=cell(x,y);if(c.used){c.removed=true;touch(x+.5f,y+.5f);}
}
bool gone(float x,float y){return (total&&cell(fl(x),fl(y)).used)||(!history::quiet()&&history::tree(x,y).gone);}
constexpr float kerf=1.08f;
API(fallSeconds) float fallSeconds(float h){return mx(1.15f,1.95f*root(mx(0,h-kerf)/(14-kerf)));}
// Distance to a felled tree that lies away from its root, or below zero.
float laid=-1;
bool bend=false,severed=false;V pivot,dir,restShift;int trim;
float sine,cosine;
// A shared tree model widens towards the outline and keeps the girth of its
// trunk. Apply the same rule to a tree that is drawn on its own.
bool shaped=false;V stem;float tall,inner,broad;
V shape(V p){
 V v=p-stem;
 float w=mix(inner,broad,sm(.04f,.17f,root(v.x*v.x+v.y*v.y)/tall));
 return stem+V{v.x*w,v.y*w,v.z};
}
struct Shaped {~Shaped(){shaped=false;}};
// A tree under a Titan's foot: slope of the ground it is crushed against.
bool crushed=false;float bank;
V rotate(V p){
 if(!severed&&!crushed&&p.z<=pivot.z)return p;
 V r=p-pivot;float t=dot(r,dir);
 V out=p+restShift+dir*(t*(cosine-1)+r.z*sine)+V{0,0,r.z*(cosine-1)-t*sine};
 if(crushed){
  const float soil=pivot.z+bank*dot(out-pivot,dir),over=out.z-soil;
  out.z=soil+over*(over>0?.3f:.06f)+.06f;
  return out;
 }
 // Flexible shoots compress against the actual drawn slope. Rigid
 // support along the stem is solved independently of the camera.
 if(severed&&sine>.35f&&out.z<pivot.z+5){
  float floor=groundAt(out.x+modelTile.x,out.y+modelTile.y);
  out.z=mx(out.z,floor+.018f);
 }
 return out;
}
float falls[12][13];
API(timberData) float* timberData(){return falls[0];}
bool active(float x,float y){
 for(int i=0;i<int(params[255]);i++)if(falls[i][0]==x&&falls[i][1]==y)return true;
 return params[188]&&params[183]==x&&params[184]==y;
}
float daylight=1,dusk=0; V star;
}
