// Permanent changes use the terrain journal's integer cells. Transient
// motion bends the same geometry that produced the standing tree.
namespace grove {
U treeStamp=1;
struct Cut{int x,y;bool used,removed,chipped;float height,cx,cy,radius;};
constexpr int cutSlots=131072,cutLimit=cutSlots*3/4;
Cut table[cutSlots];
int total=0;
API(clearGrove) void clear(){if(total){memset(table,0,sizeof table);total=0;}stored=false;++treeStamp;}
Cut& cell(int x,int y){
 U k=seed(x,y)&(cutSlots-1);
 while(table[k].used&&(table[k].x!=x||table[k].y!=y))k=(k+1)&(cutSlots-1);
 return table[k];
}
API(fell) void remove(int x,int y){
 if(total>=cutLimit)return;
 Cut &c=cell(x,y);if(c.used)return;
 c={x,y,true};++total;stored=false;++treeStamp;
}
// Room left for cleared trees. A cut tree can still lose its stump.
API(treeRoom) int treeRoom(){return cutLimit-total;}
API(treeCut) int treeCut(int x,int y){return cell(x,y).used;}
API(chipStump) void chipStump(int x,int y){
 auto &c=cell(x,y);if(c.used){c.chipped=true;stored=false;++treeStamp;}
}
API(removeStump) void removeStump(int x,int y){
 Cut &c=cell(x,y);if(c.used){c.removed=true;stored=false;++treeStamp;}
}
bool gone(float x,float y){return tracks::hit(x,y)||(total&&cell(fl(x),fl(y)).used);}
constexpr float kerf=1.08f;
API(fallSeconds) float fallSeconds(float h){return mx(1.01f,1.46f*root(mx(0,h-kerf)/(14-kerf)));}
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
V rotate(V p){
 if(!severed&&p.z<=pivot.z)return p;
 V r=p-pivot;float t=dot(r,dir);
 V out=p+restShift+dir*(t*(cosine-1)+r.z*sine)+V{0,0,r.z*(cosine-1)-t*sine};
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
