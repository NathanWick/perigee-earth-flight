// Round places where nothing wild stands while a game or a simulation runs
// (`scene.clear` and `world.crystals` in docs/games.md): no trees, bushes, loose
// rocks or ore. The ground itself stays as it is, and nothing is saved.
// A float this far from the start of the chart counts in steps of a metre or
// more, so places are kept from the middle of the first one.
namespace clearing {
struct Disc {float x,y,r;};
constexpr int most=24;
Disc discs[most];int places=0;bool plain=false;
double middleX=0,middleY=0;
float plan[most*3];
API(clearingPlan) float *clearingPlan(){return plan;}
bool at(double x,double y){
 const float u=float(x-middleX),v=float(y-middleY);
 for(int i=0;i<places;i++)if(sq(u-discs[i].x)+sq(v-discs[i].y)<sq(discs[i].r))return true;
 return false;
}
}
