// One hand target for the player rig. Both camera views follow the actual
// world position of the item or hose, even during a transfer.
namespace carry {
struct Grip {float x,y,z,mode,width,height,weight;};
Grip nozzle,cargo;
const Grip &target(){return nozzle.mode?nozzle:cargo;}
bool active(){return target().mode>0&&!portrait::active;}
}
