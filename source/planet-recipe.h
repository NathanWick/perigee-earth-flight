// The settings of a built world (public/built-world.js, docs/worlds.md): a
// planet with the Earth's own ground, water, weather, plants and animals, made
// from a few numbers instead of surveys. On the Earth every number here has the
// value that changes nothing. The large shape of a built world, its coasts,
// heights, rain and sea floor, arrives in the same maps the Earth uses. Set
// once, before the relief is built and before any edit is replayed.
namespace recipe {
float radius=6371000;          // of the planet, in metres
double scale=1;                // against the radius of the Earth
float degrees=.000008993216f;  // of latitude in a metre
float lift=1,detail=1;         // height of the land, and of the hills upon it
float warmth=0;                // degrees Celsius above the Earth
float amount=1;                // of trees. 1 is what the climate gives, 2 is packed
bool everywhere=false;         // trees grow in any climate
int kind=-1;                   // the one kind of tree, in the order of public/trees.js
constexpr int Redwoods=16;        // the giants of sequoia.h, all over the land
B deep[360*720];               // sea floor, as in ocean-grid.inc
// Degrees of latitude that the polar caps withdraw for the warmth.
float caps(){return 1.4f*warmth;}
// Shares of the way round, and from pole to pole. The Earth keeps its own
// constants, so that its ground stays the same to the last bit.
float across(float x){return blank::kind?x/(TAU*radius*.835711526f):x/(TAU*6371000*.835711526f);}
float along(float y){return blank::kind?y/(PI*radius):y/(PI*6371000);}
}
API(worldFloor) B *worldFloor(){return recipe::deep;}
