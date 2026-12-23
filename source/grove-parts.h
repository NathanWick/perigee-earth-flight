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
