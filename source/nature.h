// A territory is identified by species and world coordinates. Its clock
// continues when no one is watching. No global population ticks are needed.
namespace nature {
API(mythicalEnabled) void mythicalEnabled(int on){zoo::mythical=on!=0;}
using namespace lives;
struct Site{float x,y;U id;};
constexpr int N=zoo::total;
Site places[N];
bool ready=false;
float now;
constexpr float east[]={0,-3600,3600,0,0,-3600,3600,3600,-3600,7200};
constexpr float north[]={0,0,0,-3600,3600,-3600,3600,-3600,3600,0};
float sizeOf(int t){return all[t].scale;}
// Kilograms, as things.mass on the page has it.
float weightOf(int t,float k){const float r=k/all[t].scale;return all[t].sexes.kg*r*r*r;}
U populationSeed=0;
API(populationSeed) void setPopulationSeed(U seed){populationSeed=seed;}
bool swims(int t){return wildlifeView::water(t);}
bool flies(int t){return wildlifeView::wing(t);}
bool riverbank(int t){return t==17||t==18||t==65||t==73||t==76||t==85||t==86||t==124||t==125||t==133||t==134;}
bool suitable(int t,float x,float y){
 if(commons::which(x,y)>=0)return false;
 float r=shoreDistance(x,y);
 if(swims(t))return waterDepth(x,y)>.42f+.75f*sizeOf(t);
 if(riverbank(t)&&r<9998)return r>=-.22f&&r<5.5f;
 return r>.12f&&land(x,y)>.16f;
}
// The first animal of a territory leads it. The same one leads at any size.
U leader(int t,U id){return bonds::key(hash(id),t);}
// Named grounds in a reserve are special: full herds, used to people. In the
// open country around them, animals live as they do anywhere.
bool special(int t,U id){return (all[t].area&&places[t].id==id)||(t==1&&id==45121)||(t==26&&id==9173);}
// How common each kind is, as a multiple of its natural number. A game may
// change it. It is never saved, so a game cannot alter a world.
namespace rules {
float everyone=1,counts[N];U revision=0; // Counts are kept less one.
float count(int t){return everyone*(1+counts[t]);}
}
API(wildCount) void wildCount(int t,float factor){
 factor=mx(0,mn(1000,factor));
 if(t==-2){rules::everyone=1;for(auto &v:rules::counts)v=0;}
 else if(t==-1)rules::everyone=factor;
 else if(t>=0&&t<N)rules::counts[t]=factor-1;
 rules::revision++;
}
API(wildCountOf) float wildCountOf(int t){return t>=0&&t<N?rules::count(t):0;}
int groupSize(int t,U id){
 auto p=all[t];
 if(id==45121&&t==1)return 2; // A pair of elk visiting the green.
 if(!special(t,id)&&!planet::id){
  // Females and their young keep company. Where few males live with many
  // females, a grown male without a herd walks alone or with one other.
  if(p.sexes.males>0&&p.sexes.males<.45f&&p.few<p.many&&sexes::sexOf(leader(t,id),t)==sexes::Male&&
     rand1(id+219)<.7f)return mn(p.many,1+int(rand1(id+31)*1.4f));
  // Small groups are common and full ones are an event.
  return p.few+int((p.many-p.few+1)*.9999f*rand1(id+471)*mx(.35f,rand1(id+735)));
 }
 U span=p.hi-p.lo+1;
 // Keep schools and insect colonies intact. Most land territories hold
 // small families, with occasional large migrations in the open reserves.
 U n=hash(id+471)%span;
 if(p.area!=3&&!swims(t)&&p.home!=hive&&p.home!=mound&&p.home!=shoal&&p.hi>3&&rand1(id+34)<.78f)
  n=mn(n,hash(id+735)%span);
 return p.lo+int(n);
}
// Animals a game asks for, one to a place. They are found, drawn, hunted and
// eaten like any other. They are never saved, and leave once out of sight
// when the game lets them go.
namespace guests {
constexpr int most=64;
struct Guest{Site p;int t;U key;int world;bool used,leaving;};
Guest list[most];
bool drawing=false; // One of these is being drawn, and it is alone.
}
Site choose(int t){
 int area=all[t].area;
 float x=east[area],y=north[area],u=0,v=0;
 U id=hash(0x7ac835u+U(t)*101);
 // Signature territories by each trailhead. The rest are distributed
 // along the banks, grassland and woodland surrounding that trail.
 switch(t){
 case 0:u=-7;v=16;break;
 case 1:u=-3;v=16;break;
 case 2:u=-5;v=27;break;
 case 3:u=9;v=7;break;
 case 4:u=36;v=10;break;
 case 7:u=30;v=61;break;
 case 10:u=20;v=17;break;
 case 11:u=7;v=9;break;
 case 13:u=-14;v=9;break;
 case 14:u=16;v=19;break;
 case 15:u=1;v=7;break;
 case 16:u=24;v=8;break;
 case 17:u=-19.4f;v=2;break;
 case 18:u=25;v=5;break;
 case 19:u=6;v=-72;break;
 case 20:u=84;v=13;break;
 case 21:u=5;v=44;break;
 case 22:u=-11;v=23;break;
 case 23:u=3;v=6;break;
 case 24:u=-3;v=3;break;
 case 25:u=-14;v=12;break;
 case 26:u=-60;v=18;break;
 case 27:u=-2;v=10;break;
 case 28:u=10;v=16;break;
 case 29:u=-16;v=22;break;
 case 31:u=1.75f;v=5.8f;break;
 case 33:u=-6;v=14;break;
 case 35:u=4;v=8;break;
 case 79:u=-18;v=12;break;
 case 101:u=11;v=9;break;
 case 104:u=-10;v=6;break;
 default:{
  float a=t*2.39996f,d=18+51*rand1(id);
  u=d*cos1(a);v=d*sin1(a);
  if(area==9){u*=1.45f;v=26+rand1(id+85)*102;}
  if(area==7)v-=85;
  if(!area){v=-16-30*rand1(id+45);u=15+30*rand1(id+51);}
 }
 }
 // Search for a legal patch once, independent of camera and time.
 for(int j=0;j<180;j++){
  float a=2.39996f*j,d=j*.55f,px=x+u+cos1(a)*d,py=y+v+sin1(a)*d;
  if((swims(t)||riverbank(t))&&j>28){
   float w=v+83*(rand1(id+17*j)-.5f);
   py=y+w;px=x+reserveAxis(area,w)+(rand1(id+33*j)-.5f)*50;
   if(area==9){px=x+u;py=y+2+16*rand1(id+j);}
  }
  if(!suitable(t,px,py)||modified(fl(px),fl(py)))continue;
  if(ab(terrainZ(px+.6f,py)-terrainZ(px-.6f,py))>1.15f)continue;
  return {px,py,id};
 }
 return {x+u,y+v,id};
}
Site atHome(int t,Site p){
 if(!shelters::livesInTree(t))return p;
 auto& b=shelters::branch(p.x,p.y,p.id);
 return {b.x,b.y,p.id};
}
API(nestSite) int nestSite(int t,float x,float y,U id){
 if(t<0||t>=N||!shelters::livesInTree(t))return 0;
 auto& b=shelters::branch(x,y,id);
 if(!b.tree.h||impactArea(b.x,b.y))return 0;
 params[150]=b.x;params[151]=b.y;params[152]=b.height;
 params[153]=b.tree.x;params[154]=b.tree.y;params[155]=b.tree.h;
 return 1;
}
// Only the habitat is permanently lost. A dispersing animal can move
// through an older crater without receiving a second hit. Marine life
// below the affected layer stays in the same water column.
bool habitatLost(int t,float x,float y){
 if(!impactArea(x,y))return false;
 return !swims(t)||impactArea(x,y,diveLevel(x,y,sizeOf(t),0));
}
void init(){
 if(ready)return;
 for(int t=0;t<N;t++)places[t]=choose(t);
 ready=true;
}
API(territory) int territory(int t){
 if(t<0||t>=N)return 0;
 init();Site p=places[t];params[150]=p.x;params[151]=p.y;params[152]=sizeOf(t);
 params[153]=all[t].radius;params[154]=groupSize(t,p.id);params[155]=!habitatLost(t,p.x,p.y)&&suitable(t,p.x,p.y);
 return 1;
}
void salmon(float x,float y,float a,float phase,U id){
 V p={x,y,freeSurface(x,y)+diveLevel(x,y,1,phase)};
 if(!visible(p,.91f))return;
 bonds::Capture fish(id,24,x,y,1,a);if(fish.skip)return;
 float d=root(sq(x-X)+sq(y-Y));if(d<45)seen|=1<<24;
 LocalRig tile;space(p,a,1,d);
 if(!beasts::draw({24,x,y,p.z,a,1,phase,d,id,sexes::seen(id,24,1),true}))
  anatomy::swim(24,1,phase,d,rgb(0xe55243),rgb(0x7f963f));
}
// Local sunlight controls the length of each
// excursion. Each family keeps a shared pace and individual feeding pauses.
struct Routine{V center;float travel,rest,eat,heading;int action;bool asleep=false;float awake=1;};
Routine route(int t,Site p,float time){
 auto a=all[t];
 float daylight=params[170]?params[173]:sin1(time*TAU/240+.45f),shift=.15f*(rand1(p.id)-.5f);
 if(climate::enabled&&climate::solarHeight<=1)daylight=climate::solarHeight;
 auto wakes=[&](float sun){
  sun+=shift;
  return a.active==night?sm(.25f,-.49f,sun):a.active==day?sm(-.27f,.45f,sun):a.active==dawn?sm(.88f,.28f,ab(sun)):1;
 };
 float awake=wakes(daylight);
 // Under a fixed noon sky the animals you can see in the sun are up.
 // Night animals still come out by the real clock.
 if(climate::enabled&&climate::shownHeight<=1)awake=mx(awake,wakes(climate::shownHeight));
 // Flight and foraging contract in cold weather, especially for
 // pollinators. Aquatic species are buffered by their water column.
 if(climate::enabled){
  auto c=climate::at(p.y,sample(p.x,p.y),1);
  float cold=a.home==ice?0:sm(11,-8,c.temperature);
  float heat=sm(25,38,c.temperature);
  float stress=mx(cold,heat)*(swims(t)?.21f:.61f);
  if(a.food==nectar)stress=1-sm(4,17,c.temperature)*sm(.1f,.49f,c.sun);
  awake*=1-stress;
 }
 bool migrant=swims(t)&&(a.home==range||a.home==shoal);
 // On land a round takes several minutes. At one a minute a herd never lay
 // down for longer than a few breaths, and its meeting point ran ahead of it.
 const float slow=!swims(t)&&!flies(t)?6:1;
 float per=slow*(42+24*rand1(p.id+18));
 float cycle=time/per+rand1(p.id+11);cycle-=fl(cycle);
 float out=sm(.1f,.41f,cycle)*sm(.94f,.69f,cycle);
 float drive=migrant?.72f+.28f*out:out*(.14f+.86f*awake);
 float eat=sm(.35f,.5f,cycle)*sm(.74f,.59f,cycle)*awake;
 float rest=migrant?0:1-sm(.05f,.32f,drive);
 float a0=rand1(p.id+401)*TAU;
 float path=time*(swims(t)?.112f:.073f/slow)+a0;
 float radius=a.radius*drive;
 V center={p.x+radius*cos1(path)*.76f,p.y+radius*sin1(path)*.61f,0};
 if(t==1&&p.id==45121){center={p.x+.61f*cos1(time*.2f),p.y+.8f*sin1(time*.18f),0};}
 if(t==26){center={p.x+3*cos1(time*.12f),p.y+2*sin1(time*.12f),0};rest=0;}
 if(t==16&&p.id==places[16].id&&drive>.31f){
  // The pride patrols the zebra feeding grounds.
  center=mix(center,V{places[15].x+7*cos1(path),places[15].y+6*sin1(path),0},drive*.83f);
 }
 int act=rest>.65f?0:eat>.23f?2:cycle>.7f&&!migrant?3:1;
 return {center,drive,rest,eat,path+PI*.5f,act,awake<.18f,awake};
}
namespace minds{float wrap(float);float dist(float,float);}
#include "skyways.h"
#include "minds.h"
void minds::clearHabits(){
 social::meal={};nGuests=0;
 memset(thirst::fires,0,sizeof thirst::fires);
 memset(cache,0,sizeof cache);
 last=-10;grazing::clear();
}
// Move the zero of the engine clock and carry every remembered moment with
// it, so no animal forgets its place, its needs or who frightened it.
API(clockBase) void clockBase(double start){
 using namespace minds;
 const float by=float(bonds::clockStart-start);
 if(!by)return;
 bonds::clockStart=start;bonds::shift(by);social::shift(by);last+=by;
 float Agent::*moments[]={&Agent::stamp,&Agent::next,&Agent::until,&Agent::safe,&Agent::winded,&Agent::avoid,&Agent::detourUntil,
  &Agent::panic,&Agent::shock,&Agent::avoidUntil,&Agent::chargeUntil,&Agent::search,&Agent::shoreCheck,&Agent::retryAfter,
  &Agent::progressAt,&Agent::attendUntil,&Agent::lived,&Agent::scentAt,&Agent::drinkAt,&Agent::eatAt,&Agent::glanceAt,&Agent::overUntil,&Agent::denUntil,&Agent::rousedUntil,&Agent::wrongedUntil,&Agent::puddleUntil,&Agent::flushUntil,&Agent::courtUntil,&Agent::stoodSince,&Agent::heldSince,&Agent::outUntil,&Agent::outCheck,&Agent::boltUntil,&Agent::holdUntil,&Agent::lurkUntil,&Agent::lurkAgain,&Agent::roomAt,&Agent::campUntil,&Agent::nearestAt,&Agent::homingAt,&Agent::dangerUntil};
 for(auto &o:cache)if(o.id){
  for(auto field:moments)o.*field+=by;
  // Zero means never.
  if(o.lastBite)o.lastBite+=by;
  if(o.lastSip)o.lastSip+=by;
  if(o.alarmedAt)o.alarmedAt+=by;
 }
 for(auto &a:thirst::ranges)a.at+=by;
 for(auto &f:thirst::fires)f.until+=by;
}
// How much of its life an animal has lived today.
float ageOf(U id,U key,int t,bool lead,bool alone){
 const float birth=rand1((id+5)^populationSeed),life=succession::year*all[t].lifeYears;
 const auto *born=bonds::birthOf(key);
 const float age=succession::phase(born?mx(0,regions::day-born->day):regions::day+birth*life,life);
 // A leader, and one that lives alone, has already left its mother.
 return lead?mix(alone?.3f:.42f,1,age):age;
}
double guestReply[4];
// Who a guest with this number would be: its identity and its size.
API(guestLook) double* guestLook(int t,U n){
 if(t<0||t>=N)return nullptr;
 const U id=hash(n),key=bonds::key(id,t);
 guestReply[0]=key;guestReply[1]=sexes::sizeAt(key,t,ageOf(id,key,t,true,true));
 return guestReply;
}
API(guestFits) int guestFits(int t,float x,float y){
 return t>=0&&t<N&&!planet::id&&suitable(t,x,y)&&!modified(fl(x),fl(y))&&!habitatLost(t,x,y)&&ab(terrainZ(x+.6f,y)-terrainZ(x-.6f,y))<=1.15f;
}
API(guestPut) int guestPut(int t,U n,float x,float y){
 if(!guestFits(t,x,y))return -1;
 int slot=-1;
 for(int i=0;i<guests::most;i++)if(!guests::list[i].used||(slot<0&&guests::list[i].leaving)){slot=i;if(!guests::list[i].used)break;}
 if(slot>=0)guests::list[slot]={{x,y,n},t,bonds::key(hash(n),t),int(planet::id),true,false};
 return slot;
}
// Is it alive and wild, and where is it now?
API(guestSpot) double* guestSpot(int i,U key){
 if(i<0||i>=guests::most||!guests::list[i].used||guests::list[i].key!=key)return nullptr;
 const auto &g=guests::list[i];const auto &o=minds::find(key);
 bool there=!bonds::unavailable(key)&&!(o.id==key&&o.impacts<0);
 for(int j=0;there&&j<bonds::nPets&&bonds::identity(bonds::pets[j]);j++)there=bonds::identity(bonds::pets[j])!=key;
 const bool known=o.id==key;
 guestReply[0]=there;guestReply[1]=known?o.x:g.p.x;guestReply[2]=known?o.y:g.p.y;
 return guestReply;
}
API(guestLeave) void guestLeave(int i,U key){if(i>=0&&i<guests::most&&guests::list[i].key==key)guests::list[i].leaving=true;}
// Could the player see something appear here? Hills are not looked behind.
API(guestSeen) int guestSeen(float x,float y){return sq(x-X)+sq(y-Y)<sq(35)||wildlifeView::ahead(x-X,y-Y,6);}
API(scout) void scout(int t,float time){
 if(!territory(t))return;
 Site p=atHome(t,places[t]);
 Routine r=route(t,p,time);
 if(flies(t)&&sizeOf(t)<.5f&&wet>.55f){
  r.rest=mx(r.rest,sm(.55f,.94f,wet));
  r.center=mix(r.center,V{places[t].x,places[t].y,0},r.rest);
 }
 float x=r.center.x,y=r.center.y;
 if(!suitable(t,x,y)||modified(fl(x),fl(y))){x=places[t].x;y=places[t].y;}
 // Revisit the actual lead animal when it is still being simulated.
 U key=bonds::key(hash(places[t].id),t);
 auto &lead=minds::find(key);
 bool nearby=lead.id==key&&lead.impacts>=0&&T-lead.stamp>=0&&T-lead.stamp<.8f;
 if(nearby){
  x=lead.x;y=lead.y;
 }
 params[159]=x;params[160]=y;
 // Site previews use the same depth and perched/airborne decision as
 // the first simulation tick. Otherwise a diver sees only the surface.
 float lift=0;
 if(swims(t)){
  float phase=nearby?lead.phase:rand1(key)*TAU;
  lift=freeSurface(x,y)-elevation(x,y)+diveLevel(x,y,sizeOf(t),phase)-.42f*sizeOf(t);
 }else if(skyway::lives(t)&&(!nearby||!flies(t))){
  if(nearby)lift=lead.loft+lead.airZ;
  else{
   const auto c=skyway::chart(t,atHome(t,places[t]),0,sizeOf(t),r.awake,time,x,y);
   x=c.x;y=c.y;params[159]=x;params[160]=y;
   params[161]=skyway::height(c);return;
  }
 }else if(flies(t)){
  lift=nearby?lead.loft+lead.airZ:r.rest>=.6f?0:
   mix(shelters::perch(t,p.id)+.18f,sizeOf(t)>.36f?3.25f:1.12f,1-r.rest)+(t==10?6.95f*(1-r.rest):0);
 }
 params[161]=lift;
}
constexpr Site greenElk={-11.1f,5.7f,45121},summitDeer={18,1558,9173};
int colonySize(int t,Site p,bool primary){
 if(guests::drawing)return 1;
 auto a=all[t];
 if(!special(t,p.id)&&!planet::id)return groupSize(t,p.id);
 bool water=swims(t),air=flies(t);
 int n=groupSize(t,p.id);
 // A singleton wandering off a herd is common outside signature sites.
 if(a.area!=3&&!primary&&p.id!=45121&&!water&&!air&&a.lo>1&&rand1(p.id+677)<.42f)n=1+int(rand1(p.id+31)*mn(3,a.hi));
 // Allow independent wanderers outside named reserves. Keep family,
 // pack, colony and school templates together.
 if(!primary&&p.id!=45121&&!water&&!air&&a.area!=3){
  float lone=a.form==Form::solo?1.f:a.form==Form::pair?.35f:a.form==Form::herd?.19f:0.f;
  if(rand1(p.id+912)<lone)n=1;
 }
 if(!primary&&n>1&&n<a.hi&&a.form==Form::herd&&(a.food==graze||a.food==browse)&&rand1(p.id+783)<.32f)n++;
 return n;
}
// Herds are found by their home. Remember who has walked so far that the
// search around the viewer no longer reaches it, so it can't vanish there.
struct Stray{Site p;int t;bool primary;int world;};
Stray strays[48];int nStrays;
void noteStray(int t,Site p,bool primary){
 for(int i=0;i<nStrays;i++)if(strays[i].p.id==p.id&&strays[i].t==t)return;
 if(nStrays<48)strays[nStrays++]={p,t,primary,int(planet::id)};
}
// Everything the player can aim at, in the order it was drawn.
void target(U key,int t,float x,float y,float z,float size,float facing,double u,double v){
 if(bonds::nWild>=2048)return;
 auto dim=bonds::sizes[bonds::nWild];dim[0]=size;dim[1]=facing;
 bonds::wild[bonds::nWild]={key,t,x,y,z};
 bonds::trailXY(bonds::nWild++,u,v);
}
// Outside local perception use the same route, group offsets, age and
// identity, without scheduling another territory's AI or claiming a target.
void colony(int t,Site p,bool primary,bool remote=false,bool stray=false){
 if(!zoo::enabled(t)||(rules::count(t)<=0&&!guests::drawing))return;
 float d2=sq(X-p.x)+sq(Y-p.y);
 remote=remote||d2>sq((bonds::wide()?176:114)+all[t].radius);
 if(remote&&!stray&&!wildlifeView::searched(p.x,p.y))return;
 const Site home=p;
 auto a=all[t];float k=sizeOf(t);
 const bool distant=remote&&!stray&&d2>sq(wildlifeView::localReach()+wildlifeView::routeMargin);
 if(distant&&!wildlifeView::noticeable(k,d2))return;
 bool water=swims(t),air=flies(t),bank=riverbank(t);
 int n=colonySize(t,p,primary);
 bool tracked=primary&&int(params[147])==t+1;
 bool lost=habitatLost(t,p.x,p.y);
 p=atHome(t,p);
 if(!lost&&shelters::livesInTree(t))lost=impactArea(p.x,p.y);
 if(!remote&&h<65&&!lost)shelters::draw(t,p.x,p.y,p.id,k);
 // Distant colonies update on staggered ticks. Interpolate their root
 // motion between anchors, keeping close animals and tracking live.
 float sampleTime=now;
 Routine r;
 if(!tracked&&d2>sq(45+a.radius)&&params[145]!=3){
  struct Entry{U id;int t;float from;Routine left,right;};
  static Entry table[4096];
  auto &entry=table[hash(p.id)&4095];
  float span=distant?.4f:params[144]==2?.16f:.1f;
  float phase=rand1(p.id);
  sampleTime=(fl(now/span+phase)-phase)*span;
  if(entry.id!=p.id||entry.t!=t||entry.from!=sampleTime){
   Routine left=entry.id==p.id&&entry.t==t&&ab(entry.from+span-sampleTime)<.0001f?entry.right:route(t,p,sampleTime);
   entry={p.id,t,sampleTime,left,route(t,p,sampleTime+span)};
  }
  float u=sat((now-sampleTime)/span);
  r=entry.left;r.center=mix(r.center,entry.right.center,u);
  r.rest=mix(r.rest,entry.right.rest,u);r.eat=mix(r.eat,entry.right.eat,u);
  r.heading=mix(r.heading,entry.right.heading,u);
 }else r=route(t,p,now);
 float spread=mx(.28f,mn(2.8f,k*1.55f))*(water?.67f:1);
 // Individuals head for food, return to their shelter, and rest. During
 // bad weather flying insects stay sheltered rather than circling overhead.
 if(air&&k<.5f&&wet>.55f){
  r.rest=mx(r.rest,sm(.55f,.94f,wet));
  r.center=mix(r.center,V{p.x,p.y,0},r.rest);
  if(r.rest>.7f)r.action=5;
 }
 int live=0;
 for(int i=0;i<n;i++){
  U id=hash(p.id+4117*i);
  // Keep one adult in a social group. Smaller species mature sooner.
  // A fast calendar changes age, walking a route never does.
  const float birth=rand1((id+5)^populationSeed);
  const U key=bonds::key(id,t);
  const float age=ageOf(id,key,t,!i,n==1);
  bool young=age<sexes::infancy;
  float size=sexes::sizeAt(key,t,age);
  float phase=now*(.78f+rand1(id+1)*.21f)+birth*TAU;
  float a0=rand1(p.id+401)*TAU;
  float spreadAngle=i*2.39996f+a0+(1-r.rest)*.28f*sin1(phase*.39f);
  float radius=spread*root(i+.14f)*(young?.6f:1)*mix(1.21f,.77f,r.rest);
  if(n==1||(!i&&p.id==45121))radius=0;
  if(a.home==den||a.home==lives::lodge||a.home==lives::rock||a.home==burrow)radius+=r.rest*(.49f+k*.56f);
  if(t==26)radius=0;
  bool branch=air&&shelters::livesInTree(t)&&shelters::perch(t,p.id)>0;
  if(branch)radius=mix(radius,i?mn(1.28f,.26f*root(i)):0,sm(.3f,.85f,r.rest));
  else if(air&&shelters::perch(t,p.id)>0&&r.rest>.04f)radius*=1-.51f*r.rest;
  if(p.id==45121&&i>0)radius*=1.5f;
  float x=r.center.x+radius*cos1(spreadAngle),y=r.center.y+radius*sin1(spreadAngle);
  float motion=1-r.rest;
  float facing=r.heading+.21f*sin1(phase*.8f);
  // A bird of the air has a path of its own. Everything below starts from it.
  const bool winged=skyway::grown(t,age),fowl=winged&&!air;
  skyway::course={};
  struct Grounded{~Grounded(){avian::pose={};skyway::course={};}} grounded;
  if(winged){
   const auto c=skyway::course=skyway::chart(t,p,i,size,r.awake,now,x,y);
   x=c.x;y=c.y;motion=c.up;
   const auto ahead=c.up&&remote?skyway::chart(t,p,i,size,r.awake,now+.5f,p.x,p.y):c;
   if(c.up)facing=angleOf(c.vy,c.vx);
   avian::pose=skyway::pose(t,c,key,c.up&&remote?avian::banked(minds::dist(c.vx,c.vy),skyway::turning(c,ahead,.5f)):0);
  }
  auto &memory=minds::find(key);
  bool arrival=memory.id!=key||T<memory.stamp||T-memory.stamp>3;
  // Test the last real position once per new footprint, even for a
  // travelling animal whose home lies outside it. clearHabits resets
  // both hit markers and cursors when the journal is rebuilt.
  if(memory.id==key&&memory.impacts!=damage::count){
   if(memory.impacts<0)continue;
   float margin=water?diveLevel(memory.x,memory.y,size,memory.phase):-memory.loft-memory.airZ;
   if(impactFrom(memory.x,memory.y,margin,memory.impacts)){memory.impacts=-1;continue;}
   memory.impacts=damage::count;
  }
  if(arrival&&lost)continue;
  bool claimed=false;
  for(int j=0;j<bonds::nPets&&bonds::identity(bonds::pets[j]);j++)if(bonds::identity(bonds::pets[j])==key){claimed=true;break;}
  if(claimed||bonds::unavailable(key))continue;
  // Moving targets only need validation at a decision boundary. A blocked
  // goal must never remove an otherwise valid animal from the scene.
  if(!winged&&(arrival||T>=memory.next)&&(bank||water||shoreDistance(x,y)<0||modified(fl(x),fl(y)))){
   float u=x-p.x,v=y-p.y;
   for(int j=0;j<9;j++){
    if(suitable(t,x,y)&&!modified(fl(x),fl(y)))break;
    float f=1-(j+1)/9.f;x=p.x+u*f;y=p.y+v*f;
   }
  }
  // A remembered animal keeps its own place, even if the route's current
  // point is built over. Only a newcomer has to start on the route.
  const bool known=minds::away::remembers(memory,key);
  if(arrival&&!known&&(winged?habitatLost(t,p.x,p.y):modified(fl(x),fl(y))||(!air&&!suitable(t,x,y))||habitatLost(t,x,y)))continue;
  if(i&&r.rest>.75f&&!winged)facing=spreadAngle;
  float perch=shelters::perch(t,p.id);
  float flight=air?mix(perch+.18f+.05f*sin1(phase),k>.36f?3.25f:1.12f,motion):0;
  if(winged)flight=skyway::height(skyway::course);
  if(remote){
   // An active animal owns its pose, including fractional metres. Ease
   // it back to its offscreen route over the existing memory lifetime.
   double u=x,v=y;
   const float route=flight;
   if(r.rest>=.6f&&!winged)flight=0;
   float rest=winged?!skyway::course.up:r.rest;
   if(known&&!winged&&!minds::away::routed(t)){
    minds::away::live(memory,t,size,r,x,y);
    u=memory.x;v=memory.y;facing=memory.yaw;phase=memory.phase;rest=memory.rest;
    flight=0;
   }else if(!arrival){
    float f=sm(.15f,3,T-memory.stamp);
    u=memory.x+(u-memory.x)*f;v=memory.y+(v-memory.y)*f;
    flight=mix(memory.loft+memory.airZ,flight,f);
    rest=mix(memory.rest,rest,f);phase=memory.phase;
    facing=memory.yaw+f*minds::wrap(facing-memory.yaw);
   }
   if(params[127])if(double *o=bonds::other(key)){
    u=o[2];v=o[3];facing=o[4];phase=o[5];flight=o[6];rest=o[8];
   }
   const float span=sq(u-X)+sq(v-Y);
   if(span>sq(wildlifeView::reach()))continue;
   const bool shown=wildlifeView::ahead(u-X,v-Y,3*size+2);
   if(span>sq(wildlifeView::localReach())&&!shown)continue;
   if(known&&!guests::drawing&&d2>sq(.8f*wildlifeView::localReach())&&span<sq(wildlifeView::localReach()))noteStray(t,home,primary);
   // A herd is remote by its home, and slow frames hold back whole herds.
   // The animal itself can still be standing beside the viewer. Give any
   // animal in skin range its body. Only a truly distant one is a shape.
   if(span<sq(wildlifeView::skinRange())||(shown&&span<sq(wildlifeView::sighted(0,size)))){flight=route;goto near;}
   x=u;y=v;
   float z=drawHeight(u,v)+flight;
   if(water){
    if(waterDepth(x,y)<.42f+.75f*size)continue;
    z=freeSurface(x,y)+diveLevel(x,y,size,phase);
   }
   // A shape in the sights is as real a target as a finished animal.
   if(wildlifeView::hunting()&&h<210&&shown)target(key,t,x,y,z+(water?0:.69f*size),size,facing,u,v);
   wildlifeView::distant(key,t,{x,y,z},{float(u-x),float(v-y),0},size,facing,rest,true,avian::beatAt(avian::lookOf(t),T*TAU*avian::rate(t)+TAU*rand1(key+8)));
   continue;
  }
  near:
  if(!tracked&&count>vertexLimit-50000)break;
  if(!winged&&minds::away::returning(memory,key)&&!minds::away::resume(memory,t,size,r,x,y,facing,flight)){
   if(modified(fl(x),fl(y))||(!air&&!suitable(t,x,y))||habitatLost(t,x,y))continue;
   memory.stamp=T-4; // Start over on the route.
  }
  if(winged&&T-memory.stamp>3){if(known)minds::rejoin(memory,t,facing,flight);else memory.stamp=T-4;}
  auto &agent=minds::advance(memory,key,t,p,size,x,y,facing,r,young,tracked||d2<sq(38+a.radius)||known&&sq(memory.x-X)+sq(memory.y-Y)<sq(38),flight);
  agent.cycle=age;agent.young=young;agent.social=n>1;
  agent.family=young&&i&&a.form!=Form::solo?bonds::key(hash(p.id),t):0;
  // Between two steps it keeps going the way it went.
  const float ahead=mx(0,T-agent.stamp)*agent.speed;
  double ax=agent.x+ahead*cos1(agent.yaw),ay=agent.y+ahead*sin1(agent.yaw);
  x=ax;y=ay;facing=agent.yaw+mx(0,T-agent.stamp)*agent.turn;phase=agent.phase;flight=agent.loft+agent.airZ;
  // Above uneven ground it is the bird that flies level, not its height.
  if(winged&&agent.aloft)flight=mx(0,flight+agent.floor+mx(0,T-agent.stamp)*agent.rise-(fowl?bonds::ground(x,y):elevation(x,y)));
  int action=agent.action;motion=agent.gait;float sharedRest=agent.rest;
  if(params[127]){
   if(double *o=bonds::other(key)){
    x=o[2];y=o[3];facing=o[4];phase=o[5];flight=o[6];motion=o[7];sharedRest=o[8];
    // Continue from the last authoritative location if that pilot departs.
    ax=agent.x=o[2];ay=agent.y=o[3];agent.yaw=facing;agent.phase=phase;
   }
   bonds::publish(key,agent.x,agent.y,facing,phase,flight,motion,sharedRest);
  }
  const V offset={float(ax-x),float(ay-y),0};
  float d=root(sq((x-X)+offset.x)+sq((y-Y)+offset.y));
  if(winged)avian::pose={agent.effort,avian::banked(agent.speed,agent.turn)*agent.spread,agent.rise,agent.flare,agent.aloft?sm(7,14,-agent.rise):0,true,agent.perched};
  // In a shared room only the height tells whether the wings are out.
  const float depth=fowl?mx(0,waterDepth(x,y)):0,above=mx(0,flight-depth);
  const bool sky=fowl&&above>.02f;
  if(fowl){avian::pose.above=above;avian::pose.open=params[127]?sm(.03f,.4f,above):agent.spread;if(avian::flying(t))flight=mx(flight,depth);}
  const bool farLand=!air&&!water&&(ab(x)>=524288||ab(y)>=524288);
  const float floorZ=water||air?elevation(x,y):bonds::ground(x,y);
  float lift=farLand?walkHeight(ax,ay)-floorZ:0;
  if(!water&&!air&&!sky&&agent.deep>0){
   float line=freeSurface(x,y);
   lift=line-floorZ-mn(.56f*size,waterDepth(x,y))+.022f*sin1(T*4+phase);
  }
  if(water){
   if(waterDepth(x,y)<.42f+.75f*size)continue;
   // Bring the airway through the surface before exhausting a dive.
   float depth=diveLevel(x,y,size,phase);
   if(a.airBreather){
    float cycle=succession::phase(T+rand1(key)*16,16);
    depth=mix(depth,-.05f*size,sm(.66f,.81f,cycle)*sm(1,.93f,cycle));
   }
   flight=depth-size*.69f+(freeSurface(x,y)-floorZ);
  }
  if(tracked&&!live){
   params[148]=x;params[149]=y;params[156]=floorZ+lift+flight+(water?.69f:.85f)*size;
   params[157]=action;
  }
  live++;
  // Far terrain is drawn in larger steps than it is walked on. Stand a
  // distant animal on the ground the player sees, not above or inside it.
  if(!air&&!water&&!sky&&d>110)lift+=(drawHeight(ax,ay)-floorZ-lift)*sm(110,170,d);
  if((winged?mn(h,ab(floorZ+flight-Z)):h)<210&&(d<(bonds::wide()?152:105)||(wildlifeView::hunting()&&wildlifeView::ahead(x-X,y-Y,3*size+2))))
   target(key,t,x,y,floorZ+lift+flight+size*.69f,size,facing,ax,ay);
  if(wildlifeView::distant(key,t,{x,y,floorZ+lift+flight+(water?.69f*size:0)},offset,size,facing,winged?1-agent.spread:sharedRest,false,phase))continue;
  if(!visible({x,y,floorZ+lift+flight+.6f*size},size*2.35f+1))continue;
  encounter::drinking=action==minds::Drink;
  encounter::feedingPrey=action==minds::Feed||encounter::drinking;
  encounter::fatigue=agent.condition;
  resting=winged&&!fowl?params[127]?sm(.6f,.05f,motion):1-agent.spread:air?sm(.52f,.025f,flight):sharedRest;feeding=agent.eat;strideWeight=motion;headTurn=agent.gaze;
  loft=air?flight:-1;
  // Use separate entry and exit distances so a camera strafe of a
  // few millimetres cannot repeatedly flip an animal between rigs.
  float lod=(winged?notice::distance(x,y,floorZ+flight):d)/bonds::detail();
  if(lod>34)agent.tier=2;
  else if(lod<16)agent.tier=0;
  else if(lod<32&&lod>18)agent.tier=1;
  else if(lod<18&&agent.tier==2)agent.tier=1;
  else if(lod>=32&&!agent.tier)agent.tier=1;
  crowdLOD=count-dynamicBase+bodyChip::corners>540000?2:agent.tier;
  int skinStart=count;
  // An animal within reach of a blade, one that wears a cut or a bandage and
  // the one that is picked out keep their triangles here.
  bodyChip::Open parts(d>6+2*size&&size>.025f&&key!=bonds::highlight&&!care::marked(key),true);
  // Ground animals are rigged at their actual footing. Translate their
  // whole skin by the tracked lift, including the selectable triangles.
  V priorTail=modelTail;
  modelTail=modelTail+offset;
  if(!air&&!water)modelTail.z+=flight+lift;
  // Simple bodies made of parts are cheap to pose for the graphics card, so
  // those never wait. Those of fauna.h do.
  // A held animal keeps its last pose and goes on moving with its feet.
  const float across=notice::distance(x,y,floorZ+lift+flight);
  const V foot=toCam({x,y,air||water?floorZ+lift+flight:floorZ})+projectRay(geographic(modelTail));
  const bool plain=!tracked&&key!=bonds::highlight&&!care::reacting(key);
  notice::Skin skin(key,(U(t)*8+crowdLOD+4096u*care::cursor)^U(bodyChip::wearing<-1)<<11,foot,facing,plain&&(bodyChip::wearing<-1||beasts::has(t))?notice::wait(minds::stir(agent,t,size),across):0,agent.stamp==T);
  if(skin.held){
   bonds::Capture record(id,t,x,y,size,facing);
   if(!record.skip){skin.place();if(bodyChip::wearing>=0)coat(count,t,x,y,floorZ+flight,facing,size,key,water||air?0:sharedRest);}
  }else{
   if(t>=27)zoo::show(t,x,y,facing,phase,size,id);
   else if(t<10||t==26)beast(t,x,y,facing,size,phase,id);
   else if(t==12)dolphin(x,y,facing,phase,id);
   else if(t==24)salmon(x,y,facing,phase,id);
   else if(air)migration::wings(x,y,floorZ+flight+size*.21f,facing,size,(1-resting)*sin1(phase*(k<.35f?17:6)),t,id,phase);
   else migration::creature(t,x,y,facing,size,phase,motion,id);
   if(count>skinStart||bodyChip::wearing>=0)coat(skinStart,t,x,y,air||water?floorZ+flight:floorZ,facing,size,key,water||air?0:sharedRest);
  }
  modelTail=priorTail;
  encounter::feedingPrey=encounter::drinking=false;encounter::fatigue=0;
  resting=feeding=headTurn=0;strideWeight=1;loft=-1;crowdLOD=0;
 }
 if(tracked)params[158]=live;
}
// How many 41 m cells of a habitat this species may settle, so that two of
// its groups are typically `apart` metres from each other. share is the part
// of the cells its habitat offers it. Reserves are richer than open country.
constexpr float cellArea=41*41,plenty=6;
bool settles(int t,U id,float share,bool reserve){
 const float groups=cellArea/sq(all[t].apart)*(reserve?plenty:1)*rules::count(t);
 return rand1(id^0x3d20f5u)*share<groups;
}
// More of one kind than nature has: they settle wherever they can stand.
int newcomer(U id,float x,float y){
 for(int t=0;t<N;t++)if(rules::counts[t]>0){
  const float extra=cellArea/sq(all[t].apart)*rules::counts[t]*rules::everyone;
  if(rand1(id^(0x51f3a7u+t*7919u))<extra&&zoo::enabled(t)&&suitable(t,x,y))return t;
 }
 return -1;
}
// Fall back to the underlying woodland, meadow and highland biomes.
// Draw from local species by stable territory, never by camera position.
// A large grazer group is interleaved with smaller species and lone hunters.
// With a hunter given, draws only from what it eats.
int wildSpecies(int i,int j,float x,float y,U id,int kind,float &share,int hunter=-1){
 share=1;
 constexpr int ridge[]={8,118,20,8,118,10,6,127,107,10,6,4};
 constexpr int wood[]={0,1,9,0,1,3,113,5,126,122,6,115};
 constexpr int meadow[]={0,7,0,1,9,6,10,3,11,21,6,84};
 constexpr int floodplain[]={0,9,0,7,1,6,10,129,3,126,113,6};
 bool high=!kind&&sample(x,y)>352;
 bool trees=kind==9||forest(x,y)>.54f;
 // Open habitats in the American badger's range. Territories are denser
 // in the upper Midwest and absent on other continents at this latitude.
 float latitude=33.31f+y*recipe::degrees,longitude=-111.7462f+x*(recipe::degrees/.835711526f);
 if(hunter<0&&!trees&&!kind&&latitude>28&&latitude<52&&longitude>-124&&longitude<-83){
  bool prairie=latitude>39&&latitude<50&&longitude>-105&&longitude<-86;
  if(hash(id+2261)%(prairie?19:71)==0){share=prairie?1/19.f:1/71.f;return 137;}
 }
 // The mythical pack keeps the few it adds. They are rare as it is.
 if(hunter<0&&zoo::mythical&&hash(id+441)%89==0){share=0;return high?139:138;}
 const int *pool=high?ridge:kind==2?floodplain:trees?wood:meadow;
 if(hunter>=0){
  for(int n=0;n<12;n++){const int q=pool[(id+n)%12];if(minds::food(hunter,q)&&!flies(q))return q;}
  return -1;
 }
 // One predictable grazing territory per 2x2 cells, jittered within it.
 U patch=seed(int(fl(i*.5f)),int(fl(j*.5f)));
 bool grazing=(i&1)==int(patch&1)&&(j&1)==int((patch>>1)&1);
 const int t=pool[grazing?hash(id+55)%5:5+hash(id+65)%7];
 share=0;
 for(int n=0;n<12;n++)if(pool[n]==t)share+=n<5?.25f/5:.75f/7;
 return t;
}
// Wild animals keep out of sight. Of a few spots in its cell, a wary group
// picks the one with trees around it, and the hollow over the hilltop.
Site shelter(int t,Site p,int i,int j){
 if(all[t].wary<1.3f||swims(t)||flies(t)||riverbank(t))return p;
 Site best=p;float most=-1e9f;
 for(int n=0;n<4;n++){
  const float x=n?(i+.12f+.76f*rand1(p.id+n*131))*41:p.x,y=n?(j+.12f+.76f*rand1(p.id+n*131+57))*41:p.y;
  if(n&&(!suitable(t,x,y)||modified(fl(x),fl(y))))continue;
  const float z=terrainZ(x,y);
  float ring=0;for(int q=0;q<4;q++)ring+=terrainZ(x+(q==0?26:q==1?-26:0),y+(q==2?26:q==3?-26:0));
  const float score=2.2f*forest(x,y)+mx(-1,mn(1,(ring*.25f-z)*.3f));
  if(score>most){most=score;best.x=x;best.y=y;}
 }
 return best;
}
float roster[10]; // Species that share each reserve.
float residents(int area){
 if(!roster[0])for(int t=0;t<137;t++)if(t!=26&&all[t].home!=lives::lodge)roster[all[t].area]++;
 return mx(1,roster[area]);
}
// Where a cell's own ground lies, before anyone settles it.
Site lot(int i,int j){
 const U id=seed(i,j)^0xa957e1u;
 return {(i+.14f+.72f*rand1(id))*41,(j+.14f+.72f*rand1(id+3))*41,id};
}
bool openCountry(const Habitat &a,float x,float y){
 if(sq(a.x)+sq(a.y)<sq(a.kind==9?174:88)||land(x,y)<.1f)return false;
 const float bank=stream(a);
 return !a.kind||(a.kind==9&&bank>5.5f)||(a.kind==2&&bank>12);
}
// The kind this ground would draw, and the share of such cells that draw it.
int candidate(int i,int j,const Site &p,const Habitat &area,float &share,bool &reserve){
 reserve=!openCountry(area,p.x,p.y);
 if(!reserve)return wildSpecies(i,j,p.x,p.y,p.id,area.kind,share);
 const bool ocean=land(p.x,p.y)<.1f;
 const int which=ocean?9:area.kind;
 share=1/residents(which);
 constexpr int legacy=137;
 for(int m=0;m<legacy;m++){
  const int t=(p.id%legacy+m*37)%legacy;
  if(t==26||all[t].area!=which||all[t].home==lives::lodge||(ocean&&!swims(t))||!suitable(t,p.x,p.y))continue;
  return t;
 }
 return -1;
}
// Hunters live where there is something to hunt. Each pack has one family
// of its prey a few cells away, on a side its seed picks.
int quarry(int i,int j,const Site &p,const Habitat &here){
 constexpr int gap=3,side[4][2]={{gap,0},{-gap,0},{0,gap},{0,-gap}};
 for(int n=0;n<4;n++){
  const int a=i+side[n][0],b=j+side[n][1];
  const Site q=lot(a,b);
  if((hash(q.id+77)&3)!=U(n^1))continue;
  const Habitat area=habitat(q.x,q.y);
  if(sq(area.x)+sq(area.y)<sq(area.kind==9?174:88)||land(q.x,q.y)<.1f)continue;
  float share;bool reserve;const int t=candidate(a,b,q,area,share,reserve);
  if(t<0||!minds::hunting(t)||flies(t)||swims(t)||!settles(t,q.id,share,reserve)||!suitable(t,q.x,q.y))continue;
  int prey=-1;
  if(openCountry(here,p.x,p.y))prey=wildSpecies(i,j,p.x,p.y,p.id,here.kind,share,t);
  else for(int m=0;m<2*137&&prey<0;m++){
   // Prey of this reserve first, then any that can stand here.
   const int k=(p.id%137+m*37)%137;
   if(k!=26&&(m>=137||all[k].area==here.kind)&&all[k].home!=lives::lodge&&minds::food(t,k)&&!flies(k)&&!swims(k)&&suitable(k,p.x,p.y))prey=k;
  }
  if(prey>=0&&rand1(p.id+913)<rules::count(prey)&&suitable(prey,p.x,p.y))return prey;
 }
 return -1;
}
// Pure territory lookup shared by rendering and the rangers. Looking up
// tracks never materializes a herd, starts an AI tick or changes its pose.
int localSpecies(int i,int j,float cx,float cy,float limit,Site &site){
  site=lot(i,j);
  U id=site.id;const float x=site.x,y=site.y;
  if(sq(cx-x)+sq(cy-y)>limit||modified(fl(x),fl(y)))return -1;
  if(planet::id){
   id=hash(id^planet::id);
   if(id%4||waterDepth(x,y)>.1f)return -1;
   site.id=id;return id&4?3:6;
  }
  const int added=newcomer(id,x,y);
  if(added>=0){site=shelter(added,site,i,j);return added;}
  Habitat area=habitat(x,y);
  if(sq(area.x)+sq(area.y)<sq(area.kind==9?174:88))return -1;
  bool ocean=land(x,y)<.1f;
  // Keep pre-expansion territory keys stable for old journals and saves.
  if(!ocean&&!openCountry(area,x,y)&&hash(id+571)%31==0){
   int extra=area.kind==5?137:area.kind==6?138:area.kind==1?139:-1;
   if(zoo::enabled(extra)&&suitable(extra,x,y))return rand1(id+913)<rules::count(extra)?extra:-1;
  }
  float share;bool reserve;
  int t=candidate(i,j,site,area,share,reserve);
  if(t<0||!settles(t,id,share,reserve)||!suitable(t,x,y))t=ocean?-1:quarry(i,j,site,area);
  if(t>=0)site=shelter(t,site,i,j);
  return t;
}
// Pure lookup of the nearest home of something this hunter eats.
int minds::preyGround(int t,double x,double y,float range,double &u,double &v){
 float best=sq(range);int found=-1;
 auto offer=[&](int q,const Site &p){
  const float d=sq(float(p.x-x))+sq(float(p.y-y));
  if(d>=best||!food(t,q)||swims(q)!=swims(t)||flies(q))return;
  best=d;u=p.x;v=p.y;found=q;
 };
 const int a=int(fl(x/41)),b=int(fl(y/41)),span=int(range/41)+1;
 for(int i=a-span;i<=a+span;i++)for(int j=b-span;j<=b+span;j++){
  Site p;const int q=localSpecies(i,j,x,y,1e9f,p);
  if(q>=0)offer(q,p);
 }
 if(!planet::id)for(int q=0;q<N;q++)if(zoo::enabled(q))offer(q,places[q]);
 return found;
}
API(preyNear) int preyNear(int t,double x,double y){
 double u,v;return t>=0&&t<N&&minds::preyGround(t,x,y,minds::trackRange,u,v)>=0;
}
// On unusually large journals request only keys the active cells can
// generate. Include both global sites, all named reserves, and the ranger
// search (9 cells in each direction) plus one cell for camera pullback.
constexpr int pageRadius=10,pageWidth=2*pageRadius+1;
static_assert(wildlifeView::surveyRadius+wildlifeView::routeMargin<pageRadius*41);
constexpr int maxCandidates=(N+2+guests::most+pageWidth*pageWidth)*48;
static_assert(maxCandidates<=bonds::eraseCapacity/2);
U candidates[maxCandidates];
API(wildKeys) U* wildKeys(){return candidates;}
API(wildPage) int wildPage(int a,int b){
 init();
 int count=0;
 auto add=[&](int t,U site){
  for(int i=0;i<all[t].hi;i++)
   candidates[count++]=bonds::key(hash(site+4117*i),t);
 };
 add(1,45121);add(26,9173);
 for(int t=0;t<N;t++)if(zoo::enabled(t))add(t,places[t].id);
 for(auto &g:guests::list)if(g.used)add(g.t,g.p.id);
 for(int i=a-pageRadius;i<=a+pageRadius;i++)for(int j=b-pageRadius;j<=b+pageRadius;j++){
  Site p;
  int t=localSpecies(i,j,a*41.f,b*41.f,1e9f,p);
  if(t>=0)add(t,p.id);
 }
 return count;
}
#include "fieldwork.h"
// Keep the last active territory list separate from the AI cache.
// A cache collision must never make a resident disappear under load.
namespace admission {
 struct SiteKey{U id;int type;};
 SiteKey known[121],next[121];
 int previous,used,level,waiting,added,peak;
 bool recovering;
 API(spawnPressure) void pressure(int value){
  level=value;
  if(level){recovering=true;if(peak<level)peak=level;}
 }
 API(pendingHerds) int pending(){return waiting;}
 bool admit(int type,const Site& site){
  if(!bonds::wide()&&!params[127]&&(level||recovering)&&
     sq(X-site.x)+sq(Y-site.y)>sq((peak==2?58:78)+all[type].radius)){
   bool resident=false;
   for(int i=0;i<previous;i++)if(known[i].id==site.id&&known[i].type==type){resident=true;break;}
   if(!resident){
    if(level||added){++waiting;return false;}
    ++added;
   }
  }
  next[used++]={site.id,type};
  return true;
 }
}
void draw(){
 const int before=count+bodyChip::corners;
 init();now=params[127]?params[127]:T;migration::clock=now;
 Stray away[48];const int nAway=nStrays;
 memcpy(away,strays,nAway*sizeof(Stray));nStrays=0;
 params[158]=0;minds::begin();minds::advanceGuests();
 if(!planet::id){
 Habitat b=habitat(X,Y);
 if(h<210&&(b.kind==1||b.kind==2||b.kind==4||b.kind==8||b.kind==7)&&ab(b.x)<415&&ab(b.y)<1140)migration::currents(b);
 // A wintering family on the village green, plus the rare summer
 // encounter on the north summit.
 colony(1,greenElk,false);
 colony(26,summitDeer,false);
 int focus=int(params[147])-1;
 if(focus>=0&&focus<N)colony(focus,places[focus],true);
 for(int i=0;i<N;i++)if(i!=focus)colony(i,places[i],true);
 }
 // Stable satellite territories throughout the contiguous reserve regions.
 int a=fl(X/41),c=fl(Y/41);
 // The wider ring shares the removal page. Never append outside
 // territories to the bounded local admission list.
 int reach=int((wildlifeView::reach()+wildlifeView::routeMargin)/41)+1;
 float local=bonds::wide()?184:123;
 admission::used=admission::waiting=admission::added=0;
 for(int i=a-reach;i<=a+reach;i++)for(int j=c-reach;j<=c+reach;j++){
  if(!wildlifeView::searched((i+.5f)*41,(j+.5f)*41,22))continue;
  // Cache immutable territory selection between edits, never its pose.
  struct Cell{int i,j,t;U rev,world,rules;bool mythical;Site site;};
  static Cell map[128][128];
  auto &cell=map[i&127][j&127];
  if(cell.rev!=revision||cell.i!=i||cell.j!=j||cell.world!=planet::id||cell.rules!=rules::revision||cell.mythical!=zoo::mythical){
   Site site={};
   int t=localSpecies(i,j,X,Y,1e9f,site);
   cell={i,j,t,revision,planet::id,rules::revision,zoo::mythical,site};
  }
  if(cell.t<0)continue;
  bool remote=sq(X-cell.site.x)+sq(Y-cell.site.y)>sq(local);
  if(!remote&&!admission::admit(cell.t,cell.site))remote=true;
  colony(cell.t,cell.site,false,remote);
 }
 for(int i=0;i<nAway;i++){
  auto &q=away[i];if(q.world!=int(planet::id))continue;
  const float u=q.primary?q.p.x:(fl(q.p.x/41)+.5f)*41,v=q.primary?q.p.y:(fl(q.p.y/41)+.5f)*41;
  if(!wildlifeView::searched(q.p.x,q.p.y)||(!q.primary&&!wildlifeView::searched(u,v,22)))
   colony(q.t,q.p,q.primary,true,true);
 }
 for(auto &g:guests::list)if(g.used){
  if(g.leaving){
   const double *at=guestSpot(int(&g-guests::list),g.key);
   if(!at[0]||!guestSeen(at[1],at[2])){g.used=false;continue;}
  }
  if(g.world!=int(planet::id))continue;
  guests::drawing=true;colony(g.t,g.p,false);guests::drawing=false;
 }
 admission::previous=admission::used;
 memcpy(admission::known,admission::next,admission::used*sizeof(admission::SiteKey));
 if(!admission::waiting&&!admission::level){
  admission::recovering=false;
  admission::peak=0;
 }
 wildlifeView::settle(count+bodyChip::corners-before,bonds::nWild);
 minds::social::remains();
 minds::summary();
}
}
