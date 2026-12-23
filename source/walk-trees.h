// Normalized close and middle-distance models for personal views. The same
// trunk, bark, branch and leaf generators that build editable trees write
// these once. Per-site attributes and the visible list are separate.
namespace walkTrees {
constexpr int variants=4,families=16*variants,groups=2*families;
// A 200 m disc contains at most 5,500 five-metre and 19-metre cells,
// plus the planted and fixed sites. Leave room for both lattice edges.
constexpr int capacity=16384;
struct Vertex {V p;U color;V normal;};
struct Site {V base;float height;V leaf;float turn;float width,girth,mist,root;};
struct Entry {Site site;int group;float radius;int part;};
Entry entries[capacity];
Site visibleSites[capacity];
int totals[groups],length[groups],cursor[groups],size,used;
constexpr int modelCapacity=families*4096;
Vertex models[modelCapacity];
bool enabled,collecting,baking,reduced;
int species;
U stamp; // Changes with the retained list.
bool personal(){return enabled&&params[128]&&!mapLens&&!surveyView;}
// Standing trees nearby are drawn from these shared models. Both the model
// and its turn come from the site, so a tree that has to be drawn on its own
// (cut, falling, felled or a stump) can repeat them exactly.
int variant(U id){return hash(id+583)%variants;}
U model(int family){return hash(family+357);}
float turn(U id){return rand1(id+10)*TAU;}
API(walkGroups) int groupCount(){return groups;}
API(walkModels) Vertex* modelsPtr(){return models;}
API(walkLengths) int* lengths(){return length;}
API(walkCounts) int* counts(){return totals;}
API(walkSites) Site* sites(){return visibleSites;}
// The generator uses a neutral high-valued pigment to distinguish leaf
// shading from real bark colours. Keep the normal for live sunlight.
void triangle(V a,V b,V c,V color){
 if(used+3>modelCapacity)return;
 V n=norm(cross(b-a,c-a));
 U pigment=color.x>1000?pack(color*(128.f/4096))&0xffffff:pack(color);
 models[used++]={a*.1f,pigment,n};
 models[used++]={b*.1f,pigment,n};
 models[used++]={c*.1f,pigment,n};
}
}
