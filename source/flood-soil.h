// Finite releases only. One metre cells hold a depth in metres, so the
// transfer to soil is also a volume in m³. Absorbed water leaves the liquid
// budget once. Root wetness fades separately as the soil drains.
API(floodSoil) float soilWetness(int x,int y){
 if(!drying)return 0;
 int k=id(x,y);
 return k<0?0:sat(pool[k].soil/.015f);
}
bool permeable(int k,int x,int y){
 auto &p=pool[k];
 if(p.natural||p.wall||p.bore||p.wet||planet::id)return false;
 int i=index(x,y);
 if(i>=0&&(cells[i].depth>.001f||cells[i].level>cells[i].bed+.001f))return false;
 // Keep exposed rock, masonry, lined channels and standing water intact.
 auto &bed=sculpt::at(x,y);
 return (!bed.used||bed.tilled)&&!modified(x,y)&&!strata::cut(x,y)&&regions::offset(x,y)>-1.65f&&land(x,y)>=.12f;
}
// Let the front meet the receiving channel before arresting traces
// below a millimetre. Excavated spillways must still drain completely.
bool pinned(int k){
 auto &p=pool[k];
 if(p.group||p.natural||p.bore||p.water>film)return false;
 if(p.age>=30||p.soil>0)return true;
 if(p.water>=.001f||!p.surveyed)return false;
 auto &a=patches[k>>6];
 return permeable(k,a.x*8+(k&7),a.y*8+((k>>3)&7));
}
// Compact only at rest. All persistent references are world addresses.
// Rebuild the two transient lists and hash chains after moving a patch.
void reclaim(){
 int n=0;
 for(int i=0;i<used;i++){
  bool keep=false;
  for(int j=0;j<64;j++){
   auto &p=pool[i*64+j];
   if(p.natural||p.water>0||p.soil>0){keep=true;break;}
  }
  if(!keep)continue;
  if(n!=i){
   patches[n]=patches[i];
   memcpy(pool+n*64,pool+i*64,sizeof(Cell)*64);
  }
  n++;
 }
 if(n==used)return;
 memset(chain,0,sizeof chain);
 memset(pool+n*64,0,(used-n)*64*sizeof(Cell));
 memset(exchanges,0,used*64*sizeof(Exchange));
 used=n;limited=false;lakeCount=size=0;extent={};
 for(int i=0;i<used;i++){
  auto &a=patches[i];int &slot=chain[seed(a.x,a.y)&4095];
  extent.include(8*a.x+4,8*a.y+4,4);
  memset(a.adjacent,0,sizeof a.adjacent);
  a.next=slot;slot=i+1;
  for(int j=i*64;j<i*64+64;j++){
   auto &p=pool[j];
   if(p.listed)active[size++]=j;
   if(p.deep)lakeCells[lakeCount++]=j;
  }
 }
 collectMembers();
 ++layout;++epoch;stored=false;
}
// A pool sinks into ground that nobody lowered. A pit or a crater is a pond
// and holds what it can, up to its rim.
bool drinks(int x,int y){return regions::offset(x,y)>-.05f;}
// The water that is still soaking away: m³, the deepest metre, the middle and
// the reach. The event cards read it, nothing else does.
double soaking[5];
API(floodSoaking) double *soakingAway(){return on&&checkFilms?soaking:nullptr;}
float unlevel;
// No hydraulic work bit for damp soil. Once transport sleeps, a calendar
// jump can consume the whole remaining interval in one pass.
API(ageFloodSoil) void ageSoil(double seconds){
 if(!on||(paused&Floods)||!(seconds>0)||(!checkFilms&&!drying&&!awake))return;
 soilClock+=seconds;
 if(busy())return; // Never take water out from under a half-read tick.
 if(soilClock<((checkFilms||awake)?15:900))return;
 float elapsed=soilClock;soilClock=0;
 bool changed=false,lopsided=false;
 float slowest=1e6f,fastest=0;
 drying=checkFilms=false;
 double sum=0,sx=0,sy=0;float deepest=0;WaterBounds pools;
 for(int i=0;i<used;i++){
  auto &a=patches[i];bool dirty=false,sunk=false,kept=false;
  float drink=0,fade=0; // One kind of ground for each patch.
  for(int k=i*64;k<i*64+64;k++){
   auto &p=pool[k];
   if(p.soil>0){
    if(!fade)fade=dryTime*ground::damp(a.x*8+4,a.y*8+4);
    p.soil=mx(0,p.soil-film*elapsed/fade);
    dirty=true;
   }
   if(p.water>0&&permeable(k,a.x*8+(k&7),a.y*8+((k>>3)&7))){
    float age=p.age;
    p.age=mn(soakTime,age+elapsed);
    // A connected pool equalises much faster than repeated centimetre
    // transfers. Admit mature columns only after the initial surge.
    if(awake&&p.age>=poolTime&&p.water>film&&!p.group){
     if(!p.deep){p.deep=true;lakeCells[lakeCount++]=k;}
     regroup=true;
    }
    // Ground of one kind takes the same depth from every metre, so a level
    // pool stays level and its banks fall dry first.
    const bool open=p.water>film&&drinks(a.x*8+(k&7),a.y*8+((k>>3)&7));
    kept|=p.water>film&&!open;
    if(open&&p.age>=poolTime){
     if(!drink){
      drink=ground::drink(a.x*8+4,a.y*8+4);
      slowest=mn(slowest,drink);fastest=mx(fastest,drink);
     }
     float d=mn(p.water,soakRate*drink*mx(0,elapsed-mx(0,poolTime-age)));
     p.water-=d;absorbed+=d;p.soil=film;sunk=dirty=true;
     // A drained member leaves its pool on the next tick.
     if(p.group&&p.water<=film){regroup=true;lopsided=true;}
    }
    if(open&&p.water>film){
     int x=a.x*8+(k&7),y=a.y*8+((k>>3)&7);
     checkFilms=true;sum+=p.water;sx+=double(p.water)*x;sy+=double(p.water)*y;
     deepest=mx(deepest,p.water);pools.include(x,y);
    }
    if(p.water<=film&&!p.group){
     if(p.age>=soakTime){
      absorbed+=p.water;
      if(!fade)fade=dryTime*ground::damp(a.x*8+4,a.y*8+4);
      p.soil=mx(0,mn(film,p.soil+p.water)-film*mx(0,elapsed-(soakTime-age))/fade);
      p.water=p.age=p.u=p.v=0;p.origin=0;
      dirty=true;
     }else checkFilms=true;
    }
   }else{kept|=p.water>film;p.age=0;}
   drying|=p.soil>0;
  }
  // Rock, a lined channel or a lake keeps its water. The pool beside it has
  // to run level again.
  lopsided|=sunk&&kept;
  if(dirty){a.stamp=epoch+1;changed=true;}
 }
 soaking[0]=sum;soaking[1]=deepest;soaking[2]=sum>0?sx/sum:0;soaking[3]=sum>0?sy/sum:0;
 soaking[4]=sum>0?.5f*mx(pools.east-pools.west,pools.north-pools.south):0;
 if(changed){
  ++epoch;stored=false;
  if(!seen()){++remoteTicks;fineBehind=true;}
 }
 // Sand beside clay drinks its side of the pool down first.
 if(fastest>slowest*1.2f)lopsided=true;
 unlevel=lopsided?unlevel+soakRate*mx(1,fastest)*elapsed:0;
 if(!awake&&unlevel>.045f){unlevel=0;wake();}
 if(!awake&&!count&&!checkFilms&&!drying)reclaim();
}

// Loose water on open ground boils off in the heat of an explosion and joins
// what the ground has given back to the air (soil() in atmosphere.js). Ponds,
// lakes and lined channels only lose water for as long as boil.h says.
double evaporate(const boil::Site &s){
 if(!on)return 0;
 complete();
 double gone=0;
 for(int i=0;i<used;i++){
  auto &a=patches[i];bool dirty=false;
  if(sq(8*a.x+4-s.x)+sq(8*a.y+4-s.y)>sq(s.none+6))continue;
  for(int k=i*64;k<i*64+64;k++){
   auto &p=pool[k];const int x=a.x*8+(k&7),y=a.y*8+((k>>3)&7);
   if(p.water<=0||!permeable(k,x,y))continue;
   const float d=mn(p.water,s.deep)*sm(s.none,s.full,root(sq(x-s.x)+sq(y-s.y)));
   if(d<=0)continue;
   p.water-=d;gone+=d;p.age=0;dirty=true;
   if(p.group)regroup=true;
  }
  if(dirty)a.stamp=epoch+1;
 }
 if(gone>0){absorbed+=gone;++epoch;stored=false;wake();}
 return gone;
}
