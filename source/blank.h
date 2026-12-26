// A blank world: a level plain, or open sea with one island, in place of the
// Earth. Games ask for it (docs/games.md, `world.blank`). It has no rivers,
// ponds, caves, city, trees, bushes or loose rocks of its own. Everything that
// happens on land and water works as elsewhere, because only the answers that
// describe the untouched land are different. Set once, right after worldLand.
namespace blank {
// Built is no empty land. It is a planet of its own with all that nature puts
// on the Earth (planet-recipe.h), and only the Earth's own places are missing there.
enum Kind {Off,Grass,Sand,Snow,Rock,Sea,Built};
int kind=Off;
bool bare(){return kind&&kind!=Built;}
// The middle, in chart metres. Far from the village and near enough for a
// float to hold centimetres. The same numbers stand in public/games.js.
constexpr float midX=208000,midY=144000,level=40;
// Metres inland from the waterline of the island, negative at sea.
float inland(float x,float y){
 x-=midX;y-=midY;
 const float d=root(x*x+y*y)+1e-3f,c=x/d,s=y/d;
 return 260+34*(c*c-s*s)+26*s*(3-4*s*s)+9*sin1(.021f*x)+9*sin1(.019f*y)-d;
}
// The shared shoreline stands at .046, and .12 is the edge of the sand.
float soil(float x,float y){
 if(kind!=Sea)return 1;
 const float d=inland(x,y);
 return d<0?mx(0,.046f+d/2200):.046f+.074f*sat(d/26)+.88f*sm(20,95,d);
}
float ground(float x,float y){
 if(kind!=Sea)return level;
 const float d=inland(x,y);
 return d<=0?0:2.5f*sm(0,34,d)+.35f*mn(1,d/6)+3*sm(30,150,d);
}
float depth(float x,float y){
 const float d=inland(x,y);
 return kind!=Sea||d>0?0:mn(60,.4f-.09f*d);
}
float wet(){return kind==Sand?.02f:kind==Rock?.3f:.62f;}
}
