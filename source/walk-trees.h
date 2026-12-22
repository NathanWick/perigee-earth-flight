// Normalized, full-resolution models for the walking renderer. The same
// trunk, bark, branch and leaf generators that build editable trees write
// these once. Per-site attributes and the visible list are separate.
namespace walkTrees {
constexpr int variants=4,groups=16*variants,capacity=65536;
struct Vertex {V p;U color;V normal;};
struct Site {V base;float height;V leaf;float turn;float width,girth,mist,root;};
struct Entry {Site site;int group;};
Entry entries[capacity];
Site visibleSites[capacity];
int totals[groups],length[groups],cursor[groups],size,used;
Vertex models[groups*4096];
bool enabled,collecting,baking;
int species;
bool grounded(){return params[128]&&!flightStream&&!mapLens&&h<12;}
API(walkModels) Vertex* modelsPtr(){return models;}
API(walkLengths) int* lengths(){return length;}
API(walkCounts) int* counts(){return totals;}
API(walkSites) Site* sites(){return visibleSites;}
// The generator uses a neutral high-valued pigment to distinguish leaf
// shading from real bark colours. Keep the normal for live sunlight.
void triangle(V a,V b,V c,V color){
 if(used+3>groups*4096)return;
 V n=norm(cross(b-a,c-a));
 U pigment=color.x>1000?pack(color*(128.f/4096))&0xffffff:pack(color);
 models[used++]={a*.1f,pigment,n};
 models[used++]={b*.1f,pigment,n};
 models[used++]={c*.1f,pigment,n};
}
}
