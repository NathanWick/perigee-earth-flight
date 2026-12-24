// Working out where a river goes after an edit, a few milliseconds a frame.
//
// The bed is brought up to date at once (`take`), so a new wall is dry and
// pushes its water aside in the same frame. The route behind it (which way the
// river leaves, how high it will stand, which shelves it floods) is worked out
// on a copy in the other room. Until it is done everybody reads the old one,
// and the rivers stand still. They make up for it afterwards, so the result is
// the same as when the whole route is worked out on the spot, which is what
// `whole` does for a save, a replay and the tests.
//
// An edit during the work makes it worthless: `interrupt` drops the copy and
// the next route covers both edits.
bool paced;   // the page grants the time, see routeStep
constexpr float longest=3;
constinit slices::Job job={};
template<class T,int n> void turnTo(T *&now,T (&room)[2][n]){now=now==room[0]?room[1]:room[0];}
template<class T,int n> void copy(T *now,T (&room)[2][n],int count){
 memcpy(now==room[0]?room[1]:room[0],now,count*sizeof(T));
}
// The single numbers that belong to a room. The rest are arrays.
struct Singles{
 int tiles,halo,num,used,previous,seedCount,priorTiles,priorStrokes,places;
 float recession,remaining;bool pools;WaterBounds grid,bounds;
};
// constinit: a global that needs a constructor is built again on every call
// from the page.
constinit Singles other={};
template<class F> void eachSingle(F f){
 namespace lake=river::lake;
 f(tiles,other.tiles);f(river::halo,other.halo);f(gridArea,other.grid);
 f(lake::num,other.num);f(lake::used,other.used);f(lake::previous,other.previous);
 f(lake::seedCount,other.seedCount);f(lake::priorTiles,other.priorTiles);f(lake::priorStrokes,other.priorStrokes);
 f(lake::places,other.places);
 f(lake::recession,other.recession);f(lake::remaining,other.remaining);
 f(lake::pools,other.pools);f(lake::bounds,other.bounds);
}
void swapRooms(){
 namespace lake=river::lake;
 turnTo(tile,tileRoom);turnTo(cells,cellRoom);turnTo(table,tableRoom);
 turnTo(river::state,river::stateRoom);turnTo(river::gap,river::gapRoom);turnTo(river::meter,river::meterRoom);
 turnTo(lake::pool,lake::poolRoom);turnTo(lake::active,lake::activeRoom);
 turnTo(lake::shelves,lake::shelfRoom);turnTo(lake::buckets,lake::bucketRoom);
 turnTo(lake::tail,lake::tailRoom);turnTo(lake::links,lake::linkRoom);turnTo(lake::seeds,lake::seedRoom);turnTo(lake::place,lake::placeRoom);
 eachSingle([](auto &now,auto &then){auto a=now;now=then;then=a;});
}
void copyRoom(){
 namespace lake=river::lake;
 copy(tile,tileRoom,tiles);copy(cells,cellRoom,tiles*64);copy(table,tableRoom,tableSize);
 copy(river::state,river::stateRoom,tiles*64);copy(river::gap,river::gapRoom,tiles);copy(river::meter,river::meterRoom,tiles);
 copy(lake::active,lake::activeRoom,lake::num);
 auto *spare=lake::pool==lake::poolRoom[0]?lake::poolRoom[1]:lake::poolRoom[0];
 for(int a=0;a<lake::num;a++)spare[lake::active[a]]=lake::pool[lake::active[a]];
 copy(lake::shelves,lake::shelfRoom,lake::used);copy(lake::buckets,lake::bucketRoom,lake::slots);
 copy(lake::tail,lake::tailRoom,lake::previous);copy(lake::links,lake::linkRoom,lake::slots);
 copy(lake::seeds,lake::seedRoom,lake::seedCount);copy(lake::place,lake::placeRoom,lake::places);
 eachSingle([](auto &now,auto &then){then=now;});
}
Task<> route(){
 for(int i=0;i<tiles;i++)tile[i].seen=false;
 for(int i=0;i<tiles;i++)if((tile[i].dirty||tile[i].stale)&&!tile[i].seen)co_await solve(i);
 co_await river::lake::rebuild();
}
void atOnce(Task<> t){slices::leaf=t.h;slices::run(false);}
// The finished route becomes the river.
void adopt(){
 job.drop();routing=under=false;
 // Edits can reroute water well beyond the brush, including newly
 // recruited halo tiles. Invalidate their water, independently of rock.
 ++epoch;++layout;stored=false;
 for(int i=0;i<tiles;i++)if(tile[i].seen)tile[i].stamp=epoch;
 reach::sync();
 if(river::lake::supply())reach::sync();
 schedule();flood::rebed();
}
void interrupt(){
 if(!under)return;
 job.drop();under=false;
 // What a half-finished search leaves behind.
 len=river::lake::queued=river::turn=0;river::raise=dry;
}
// Has the route in progress added this tile to the grid?
bool recruited(int i,int j){
 if(!under)return false;
 swapRooms();bool found=get(i,j)>=0;swapRooms();return found;
}
void take(){
 interrupt();
 pending=false;busy=routing=true;
 ++epoch;++layout;stored=false;
 for(int i=0;i<tiles;i++)if(tile[i].dirty){refresh(i);tile[i].stale=true;tile[i].stamp=epoch;}
 busy=false;
}
void whole(){
 if(busy||(!pending&&!routing))return;
 if(pending)interrupt();
 busy=true;
 if(under)swapRooms();
 else{pending=false;job.begin(route());}
 slices::run(false);adopt();busy=false;
}
void update(){
 if(!pending||busy)return;
 if(paced&&live)take();else whole();
}
// The page calls this until it returns 0 or the frame's share is spent. Each
// call goes on to the next pause.
API(routeStep) int routeStep(){
 update();
 if(!routing||busy)return 0;
 if(!under){
  copyRoom();under=true;
  swapRooms();job.begin(route());swapRooms();
  return 1;
 }
 busy=true;swapRooms();
 const bool done=slices::run(true);
 if(done)adopt();else swapRooms();
 busy=false;
 return !done;
}
// 1: work out routes in steps. 0: at once, as tests and replays expect.
API(routePace) int routePace(int on){
 if(on>=0){paced=on;if(!on)whole();}
 return routing||pending;
}
