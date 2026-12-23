// How long each kind of water keeps the main thread busy. The engine has no
// clock of its own, so the page lends it one through the function table (see
// lendClock in event-atlas.js). Without one nothing is timed. Tests and
// benches need no change.
namespace cost {
// The placeholder only holds a place in the table for the page's clock. Read
// the pointer as volatile, or the compiler calls the placeholder directly.
double placeholder(){return 0;}
double (*volatile clock)();
double spent[6];
// Slots follow the bits of runoff::Pause. A timer inside another one, such
// as a shaft asking for its flood, charges only its own share.
struct Timer{
 int slot;double from,inner;
 static Timer *open;Timer *outer;
 explicit Timer(int bit):slot(__builtin_ctz(U(bit))),from(clock?clock():0),inner(0),outer(open){open=this;}
 ~Timer(){
  open=outer;
  if(!clock||!from)return;
  double all=clock()-from;
  if(all>inner)spent[slot]+=all-inner;
  if(outer)outer->inner+=all;
 }
};
Timer *Timer::open;
API(waterClock) int lendWaterClock(int on){
 clock=on?placeholder:nullptr;
 return reinterpret_cast<U>(placeholder);
}
API(waterSpent) double *waterTimes(){return spent;}
}
