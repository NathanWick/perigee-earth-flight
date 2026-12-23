// Refresh the retained forest in four parts, one per frame, instead of
// writing every crown at once. Plots are dealt to the parts in small world
// squares, so each part holds a quarter of every distance and heading. A
// tree always belongs to the same part. Parts built from different camera
// positions therefore never repeat or drop one at a border.
namespace grovePart {
constexpr int parts=4,extra=parts-1;
bool enabled;
int part=-1; // the part being written, or -1 for the whole forest
bool owns(int i,int j){return part<0||((i>>2)+2*(j>>2)&3)==part;}
int shares(){return part<0?1:parts;}
API(forestParts) int divide(){enabled=true;return parts;}
}
// A timber town holds half a million corners, most of them too far away to
// change over a few steps. Split them from the walls around the player and
// refresh them in five parts. The pieces are dealt out by number.
// Near and far overlap by more than the distance either can fall behind,
// so a piece is never missing between two refreshes.
namespace timberPart {
constexpr int extra=5;
constexpr float travel=4,turn=.10f,life=8,overlap=7.5;
bool enabled;
int part=-1; // -1 every piece, 0 the near ones, otherwise one far part
int of(int i){return 1+(i>>6)%extra;}
// `fine` is the reach of sawn boards and turned posts. Only the near part
// draws those.
bool owns(int i,float d2,float fine){
 if(part<0)return true;
 return part?of(i)==part&&d2>=fine*fine:d2<=(fine+overlap)*(fine+overlap);
}
API(timberParts) int separate(){enabled=true;return extra;}
}
