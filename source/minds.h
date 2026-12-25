// Included in nature. Persistent local decisions sit on top of the offscreen
// territory clock. Decisions have a lifetime, a destination and a reason.
// Perception reads only the last completed snapshot, independent of draw order.
namespace minds {
enum Action { Rest, Roam, Eat, Home, Flee, Cover, Watch, Stalk, Chase, Regroup, Investigate, Recover, Travel, Sniff, Charge, Rival, Feed, SeekWater, Drink, SwimOut };
struct Agent{
 // A stride may be a few millimetres. A single-precision world position
 // is spaced 1–2 metres apart at distant longitudes. Keep positions and
 // destinations precise through integration, then split for rendering.
 U id; int impacts; // Number of footprints checked, or -1 if struck.
 double x,y,gx,gy;
 float yaw,stamp,phase,look,speed,turn,gait,rest,eat,gaze,loft;
 float next,until,safe,winded,stamina,avoid,steer,stuck,desire,detourUntil; bool blocked;
 U serial,quarry; int action; float panic,shock,dx,dy,avoidUntil;
 float airZ,airV,hunger;bool foodVisit;float limp,chargeUntil;
 float thirst,condition,search,toward,deep,shoreCheck;
 double foodX,foodY,waterX,waterY,bedX,bedY;
 int diet,preyType;bool settled,ate,drank;
 double avoidX,avoidY;
 float retryAfter,progressAt,remaining,bearing;int task;
 float foodRange,waterRange;bool surveyed,feeding;
 float lastBite,lastSip,cycle,attendUntil;U visited,family;bool young,social;B tier;
 float lived; // Off-screen life is accounted for up to this time.
 bool fedAway,sippedAway,arid; // arid: no open water in its range.
 // An animal starts out full. Its reserves run down only after its first
 // visit to the source its family knows. The first trips are staggered.
 float debt,drinkAt,eatAt,sips,glanceAt;int romp;
  double scentX,scentY;float scentAt;bool scented;int scentOf; // Ground of the nearest prey.
 float overUntil; // Hemmed in by the dead: may step over them until then.
 short type; // Its kind, for reserves and rules.
 float denUntil;bool fedUp; // Fed and watered: heads for shelter and stays there.
 double denX,denY;bool denKnown;
 float want[11];bool planned;int drive,acted;
 double dangerX,dangerY;float dangerUntil;int dangerOf; // What it last fled from: a kind, or -1 for a person. // How much each mission matters right now, and the one it follows.
 float courtUntil; // Beside a female, or facing another male for her.
 U carrion; // The body it is eating from.
 bool aloft,perched; // On its path through the sky, or on its branch.
 float rise,floor,spread,effort,flare,flushUntil; // Climb in m/s, ground below, how open and how busy its wings are.
 float wrongedUntil; // Saw a person do harm, or heard a shot. Trusts nobody until then.
 float rousedUntil,puddleUntil;double foeX,foeY;int cause; // Stands up to whoever harmed one of its own.
 double stoodX,stoodY;float stoodSince,heldSince,alarmedAt,size; // Last left this spot, has wanted to since, last scared or struck.
 bool checked;float holdUntil; // Looked around before it went down to the water.
 double lurkX,lurkY;float lurkUntil,lurkAgain; // Lying in wait by a water hole.
 double campX,campY;float campUntil,nearest,nearestAt,homingAt; // Could not get home, so it stays here for a while.
 float roomAt; // Made room for a neighbour. Not again before this.
 double outX,outY;float outUntil,outCheck,boltUntil; // The way out of a place that holds it, and the first leap from a blow.
};
bool smellsFood[sizeof(lives::all)/sizeof(*lives::all)];
// Reserves last about a day. Seconds here are clock seconds at normal
// speed. The census accounts for an accelerated calendar.
constexpr float thirstRate=.4f/86400,hungerRate=.45f/86400;
#include "drives.h"
#include "given.h"
#include "motives.h"
float random(Agent &o){return rand1(o.id+(++o.serial)*0x9e3779b9u);}
bool hungry(const Agent &o);
namespace thirst{bool pasture(double,double,int);}
namespace bouts{}
#include "gaits.h"
#include "bouts.h"
// A drink lasts a day. Where water is a short walk away it tops up a few
// times an hour, and what is short depends on its legs.
bool dry(const Agent &o){
 return o.sips>0||o.thirst>.4f||(T>=o.drinkAt&&o.waterRange>=0&&(o.type<0||o.waterRange<12+170*mn(1.4f,sizeOf(o.type))));
}
void quenched(Agent &o){o.drank=true;o.sips=0;o.drinkAt=T+600+1200*rand1(o.id+U(T)*31u);}
float felt(const Agent &o){return motives::felt(o.hunger,o.type);}
bool hungry(const Agent &o){return felt(o)>.5f||(!o.ate&&T>=o.eatAt&&motives::appetite(o.type)>0);}
float thirstOf(const Agent &o){return dry(o)?mx(.45f,o.thirst):o.thirst;}
float hungerOf(const Agent &o){return hungry(o)?mx(.55f,felt(o)):felt(o);}
API(offerFood) void offerFood(int t,int on){
 if(t>=0&&t<int(sizeof(smellsFood)))smellsFood[t]=on;
}
constexpr U total=4096;
Agent cache[total];
Agent &find(U key){
 U base=hash(key)&(total-1),slot=base;
 for(U j=0;j<12;j++){
  U i=(base+j)&(total-1);
  if(cache[i].id==key)return cache[i];
  if(!cache[i].id||cache[i].stamp<cache[slot].stamp)slot=i;
  if(!cache[i].id)break;
 }
 return cache[slot];
}
// Only queried when a player opens a card. A missing observation is
// unknown, never a guessed meal timestamp or a fabricated parent.
float assessment[10];
// The census only needs the animal's own state. Avoid a scan of its family.
API(needs) float* needs(U key){
 auto &o=find(key);
 if(!key||o.id!=key||o.impacts<0||ab(o.stamp-T)>3)return nullptr;
 assessment[0]=o.hunger;assessment[1]=o.thirst;assessment[2]=o.condition;
 assessment[3]=o.lastBite?mx(0,T+1-o.lastBite):-1;
 assessment[4]=o.lastSip?mx(0,T+1-o.lastSip):-1;
 assessment[5]=o.rest;return assessment;
}
API(seasonNeeds) void seasonNeeds(U key,float hunger,float thirst,float sick){
 auto &o=find(key);
 if(key&&o.id==key){
  o.hunger=sat(hunger);o.thirst=sat(thirst);o.condition=sat(sick);
  if(o.hunger>.5f&&!o.lastBite)o.winded=0; // A starving newcomer does not wait.
 }
}
API(animalAssessment) float* assessmentOf(U key){
 auto &o=find(key);
 if(!key||o.id!=key||o.impacts<0||ab(o.stamp-T)>3)return nullptr;
 int children=0;
 if(o.social)for(auto &other:cache)
  if(other.family==key&&ab(other.stamp-T)<.8f)children++;
 auto &parent=find(o.family);
 assessment[0]=o.hunger;assessment[1]=o.thirst;assessment[2]=o.condition;
 assessment[3]=o.lastBite?mx(0,T+1-o.lastBite):-1;
 assessment[4]=o.lastSip?mx(0,T+1-o.lastSip):-1;
 assessment[5]=o.young;assessment[6]=o.cycle;
 assessment[7]=o.family&&parent.id==o.family&&ab(parent.stamp-T)<.8f;
 assessment[8]=children;assessment[9]=o.social;
 return assessment;
}
float wrap(float a){return a-TAU*fl(.5f+a/TAU);}
float limit(float a,float bound){return mx(-bound,mn(bound,a));}
float dist(float x,float y){return root(x*x+y*y);}
struct Peer{
 U id,group;int t,action,next;
 double x,y;float dx,dy,k;U quarry;
};
struct Index {
 int head[1024],n;
 Peer row[total];
 // Few animals hunt. Listing them lets prey watch far beyond their own
 // cell, and a hunter look over open ground, without a wider grid scan.
 int hunters[256],nHunters;
 void add(const Agent &o,U group,int t,float k){
  // One that flew up is out of reach of those on the ground.
  if(n==total||o.aloft&&!flies(t))return;
  auto &cell=head[seed(fl(o.x/9),fl(o.y/9))&1023];
  row[n]={o.id,group,t,o.action,cell,o.x,o.y,o.speed*cos1(o.yaw),o.speed*sin1(o.yaw),k,o.action==Chase||o.action==Stalk?o.quarry:0};
  cell=++n;
  if(nHunters<256&&(all[t].food==hunt||all[t].food==fish||t==30))hunters[nHunters++]=n-1;
 }
};
Index data[2];int bank=0;
int activity[13],decisions;
float last=-10;
namespace social{void tick(float);}
void clearHabits();
namespace thirst{extern int probes,surveys;}
void begin(){
 orchard::indexBeds();thirst::probes=thirst::surveys=0;social::tick(last);
 encounter::begin();
 bank=1-bank;
 auto &out=data[bank];out.n=out.nHunters=decisions=0;
 memset(out.head,0,sizeof out.head);memset(activity,0,sizeof activity);
 if(T-last>2||T<last){memset(data[1-bank].head,0,sizeof out.head);data[1-bank].n=data[1-bank].nHunters=0;}
 last=T;
}
bool hunting(int t){return all[t].food==hunt||t==30;}
bool food(int predator,int prey){
 return prey>=0&&prey<N&&predator>=0&&predator<N&&(all[predator].prey[prey/32]&(1u<<(prey%32)));
}
// Ignore a disturbance through a solid wall. Rays are only needed at
// decision time for close encounters, not for every pair every frame.
bool openLine(double x,double y,double u,double v,float d){
 int n=int(d*1.5f);
 for(int i=1;i<n;i++){
  float f=float(i)/n;
  if(modified(__builtin_floor(x+(u-x)*f),__builtin_floor(y+(v-y)*f)))return false;
 }
 return true;
}
float fury(const Agent &o,int t); // How ready it is to fight, 0 to 1.
float ease(const Agent &o,int t,float charisma=motives::charm); // How far it trusts a person, 0 to 1.
#include "wild-social.h"
struct Sense{
 float threat=0;double tx=0,ty=0;int who=-1; // Whom it fears: a kind, or -1 for a person.
 float spaceX=0,spaceY=0,avgX=0,avgY=0,flowX=0,flowY=0,friends=0;
 float rally=0,alarmX=0,alarmY=0;
 const Peer *prey=nullptr,*rival=nullptr,*mate=nullptr;
 float watching=1e6f;double wx=0,wy=0;bool hunted=false;
 float bolt=1; // How much farther than usual it runs from a walker.
};
// How far off an animal reacts to a predator it can see. Shy species and
// wary individuals leave early. Big, bold ones let trouble come closer.
float wariness(const Agent &o,int t,float k){
 const auto kind=all[t].response;
 float base=kind==Response::shy?23:kind==Response::curious?17:12;
 return base*(.75f+.5f*rand1(o.id+79))*mn(1.15f,mx(.45f,1.2f-.22f*k+.12f*o.young))*mn(1.35f,mx(.9f,.6f+.4f*all[t].wary));
}
// A resting lion is watched. A walking one is given room. A stalking one
// is hard to see, most of all from behind, and a charge is heard by all.
float presence(const Agent &o,const Peer &p,float dx,float dy,float d){
 if(p.action==Chase)return 1.9f;
 const bool blind=dx*cos1(o.yaw)+dy*sin1(o.yaw)<-.24f*d;
 if(p.action==Stalk)return blind?.22f:.42f;
 if(p.action==Cover)return blind?.12f:.3f;
 if(p.action==Rest||p.action==Feed||p.action==Recover)return blind?.3f:.45f;
 return blind?.5f:.85f;
}
// How long a sprint lasts. Cats spring from cover and tire in seconds.
// Dogs wear a quarry down. Most prey can outlast either in the open.
float endurance(int t,int action){
 if(action!=Chase)return 17;
 return all[t].form==Form::pack||all[t].form==Form::family?17:8.5f;
}
constexpr float outlook=52;
void watchPredators(Agent &o,int t,float k,Sense &s){
 auto &idx=data[1-bank];
 // One that has stopped to look before it drinks sees more.
 const float wary=wariness(o,t,k)*(o.action==SeekWater&&T<o.holdUntil?1.9f:1);
 for(int i=0;i<idx.nHunters;i++){
  const auto &p=idx.row[idx.hunters[i]];
  if(!food(p.t,t)||p.id==o.id)continue;
  const float dx=p.x-o.x,dy=p.y-o.y,d2=dx*dx+dy*dy;
  if(d2>sq(outlook))continue;
  const float d=root(mx(.0001f,d2)),range=wary*presence(o,p,dx,dy,d);
  if(d>range*1.7f)continue;
  const float danger=sm(range,.25f*range,d);
  if(danger<=s.threat&&(danger>0||d>=s.watching))continue;
  if(!openLine(o.x,o.y,p.x,p.y,d))continue;
  if(danger>s.threat){s.threat=danger;s.tx=p.x;s.ty=p.y;s.who=p.t;s.hunted=true;}
  if(d<s.watching){s.watching=d;s.wx=p.x;s.wy=p.y;}
 }
}
// How ready it is to fight right now. The kind has a base, each individual its
// own place around it, a game's rule scales both, and hunger or a harmed
// companion raises it for a while.
float fury(const Agent &o,int t){
 const float rule=motives::aggression(t);
 if(rule<=0)return 0;
 const float own=drives::nature(o.id,t,natures::fierce)*rule;
 const float need=hunting(t)?.3f*sm(.45f,.9f,felt(o)):0;
 return sat(own+need*all[t].fierce+(o.rousedUntil>T?.35f:0));
}
API(wildFury) float wildFury(U key){auto &o=find(key);return key&&o.id==key&&o.type>=0&&o.type<N?fury(o,o.type):0;}
// How much at ease it is with a person, 0 to 1: that person's charisma times
// how far its kind trusts people, a little different for each. At 1 a person is
// just another animal. A meat eater in real need of a meal is nobody's friend,
// nor is one that saw a person do harm, or one that a game sets on people.
float ease(const Agent &o,int t,float charisma){
 if(T<o.wrongedUntil||motives::aggression(t)>1.5f)return 0;
 if(all[t].fierce>=.35f&&all[t].food!=graze&&all[t].food!=browse&&felt(o)>.6f)return 0;
 return sat(charisma*all[t].trust*(.85f+.3f*rand1(o.id+2741)));
}
API(wildEase) float wildEase(U key){auto &o=find(key);return key&&o.id==key&&o.type>=0&&o.type<N?ease(o,o.type):0;}
float playful(const Agent &o,int t){return sat(drives::nature(o.id,t,natures::playful)*(o.young?2.2f:1));}
float watchful(const Agent &o,int t){return sat(1.8f*(drives::kind(t).drives[natures::look][0]-.08f)*(.5f+drives::nature(o.id,t,natures::curious)));}
float nature[4];
API(wildNature) float* wildNature(U key,int t){
 auto &o=find(key);
 if(!key||o.id!=key||t<0||t>=N)return nullptr;
 nature[0]=drives::nature(o.id,t,natures::bold);nature[1]=playful(o,t);nature[2]=watchful(o,t);nature[3]=float(all[t].escape);
 return nature;
}
// A keen hunter surveys the ground ahead for a quarry it can reach. Stay
// with a chosen one. Prefer the young, the weak and the straggler.
void pickQuarry(Agent &o,int t,float k,Sense &s){
 auto &idx=data[1-bank];
 float best=1e9f;
 const bool committed=o.action==Chase||o.action==Stalk;
 for(int i=0;i<idx.n;i++){
  const auto &p=idx.row[i];
  if(!food(t,p.t)||p.id==o.id)continue;
  const float dx=p.x-o.x,dy=p.y-o.y,d2=dx*dx+dy*dy;
  if(d2>sq(outlook)||swims(p.t)!=swims(t)||(flies(p.t)&&!flies(t)))continue;
  float score=d2*(.7f+.6f*mn(1.5f,p.k/sizeOf(p.t)));
  // Something far bigger is a last resort, unless nothing else is near.
  score*=1+.9f*mx(0,p.k/k-1.15f);
  if(committed&&o.quarry==p.id)score*=.2f;
  // A pack closes on one animal instead of chasing five.
  else if(all[t].team>0)for(int j=0;j<idx.nHunters;j++){
   const auto &mate=idx.row[idx.hunters[j]];
   if(mate.t==t&&mate.id!=o.id&&mate.quarry==p.id){score*=1-.75f*all[t].team;break;}
  }
  if(score<best&&openLine(o.x,o.y,p.x,p.y,root(d2))){best=score;s.prey=&p;}
 }
}
Sense scan(Agent &o,int t,U group,float k,bool young,bool close){
 Sense s;
 // Only wildlife populates the spatial index.
 auto &idx=data[1-bank];
 int col=int(fl(o.x/9)),row=int(fl(o.y/9)),span=close?2:1;
 float border=81,near=324,facing=144;
 const bool suitor=!young&&!swims(t)&&!flies(t)&&k>.75f*sizeOf(t)&&sexes::sexOf(o.id,t)==sexes::Male&&motives::courting(group,t);
 const Peer *other=nullptr;
 watchPredators(o,t,k,s);
 if(o.action==Chase||T>=o.winded&&(hunting(t)||all[t].food==fish))pickQuarry(o,t,k,s);
 U side=social::band(t,group,o.id);
 bool wetAgent=swims(t),wing=flies(t);
 for(int i=col-span;i<=col+span;i++)for(int j=row-span;j<=row+span;j++){
  int ptr=idx.head[seed(i,j)&1023];
  while(ptr){
   const auto &p=idx.row[ptr-1];ptr=p.next;
   if(p.id==o.id||int(fl(p.x/9))!=i||int(fl(p.y/9))!=j)continue;
   float dx=p.x-o.x,dy=p.y-o.y,d2=dx*dx+dy*dy;
   if(d2>324)continue;
   float d=root(mx(.0001f,d2));
   if(wetAgent!=swims(p.t)||wing!=flies(p.t))continue;
   float gap=mn(3,.28f+(p.k+k)*(wetAgent?.51f:.69f));
   // Predicted closest approach prevents two animals sharing a target
   // from first merging and then being forcibly separated.
   float a=dx+.32f*(p.dx-o.speed*cos1(o.yaw)),b=dy+.32f*(p.dy-o.speed*sin1(o.yaw));
   float ahead=dist(a,b);
   if(d<gap*1.5f||ahead<gap){
    float w=sm(gap*1.5f,gap*.24f,mn(d,ahead))/d;
    s.spaceX-=dx*w;s.spaceY-=dy*w;
   }
   if(p.t==t&&side&&d2<border&&!young&&p.k>.75f*sizeOf(t)&&
      side!=social::band(t,p.group,p.id)&&openLine(o.x,o.y,p.x,p.y,d)){
    s.rival=&p;border=d2;
   }
   if(suitor&&p.t==t&&p.group==group&&p.k>.75f*sizeOf(t)){
    const bool male=sexes::sexOf(p.id,t)==sexes::Male;
    // Stay with the one it has begun to court or to face.
    const float score=d2*(social::facing(o.id,p.id)?.01f:1);
    if(male?score<facing:score<near){(male?other:s.mate)=&p;(male?facing:near)=score;}
   }
   if(group!=p.group||p.t!=t||d>13)continue;
   float w=young&&o.family==p.id?6:young&&p.k>k*1.15f?3:1;
   s.avgX+=w*dx;s.avgY+=w*dy;s.flowX+=w*p.dx;s.flowY+=w*p.dy;s.friends+=w;
   if(p.action==Flee&&d<7){
    s.rally+=1;s.alarmX+=p.dx;s.alarmY+=p.dy;
   }
  }
 }
 // Two males only fight where there is a female to win.
 if(s.mate&&other&&!s.rival&&openLine(o.x,o.y,other->x,other->y,root(sq(other->x-o.x)+sq(other->y-o.y))))s.rival=other;
 if(s.friends){
  s.avgX/=s.friends;s.avgY/=s.friends;s.flowX/=s.friends;s.flowY/=s.friends;
 }
 return s;
}
// A stimulus is a single world-space event, never a force relative to the player.
float burst(int t,float k){return gaits::best(t,k);}
// The best a hunter does in a chase. Healthy prey of the open country is a
// little faster and lasts longer, so a hunt is won by surprise, by numbers,
// or against the young, the weak and the slow. Cheetahs are the exception.
float pursuit(const Agent &o,int t,float k){
 if(lives::dash[t]>0)return lives::dash[t];
 return burst(t,k)*(.90f+.07f*rand1(o.id+41));
}
// Running for its life, not from a footstep.
float flight(const Agent &o,int t,float k){
 return burst(t,k)*(.93f+.14f*rand1(o.id+41))*(.8f+.2f*o.stamina);
}
API(injury) void injury(U key,float mobility){
 auto &o=find(key);if(o.id==key)o.limp=1-sat(mobility);
}
// Reuse steering, neighbour avoidance and terrain legality for a charge.
// A stale target expires even when a player takes off or opens a map.
API(pursue) void pursue(U key,double x,double y,float reach){
 auto &o=find(key);if(o.id!=key||T-o.stamp>1||o.shock>T)return;
 const bool roused=o.rousedUntil>T;
 // First it leaps away from the blow, then it turns on whoever gave it.
 if(o.boltUntil>T)return;
 o.panic=0;o.chargeUntil=T+.39f;o.want[roused?motives::Defend:motives::People]=roused?.92f:.85f;if(roused){o.foeX=x;o.foeY=y;}o.gx=x;o.gy=y;o.action=Charge;
 const float gap=dist(o.x-x,o.y-y);
 o.desire=gap>reach?5.65f:0;
 // Too close to bite. It makes room, so a group does not stand in one spot.
 if(gap<.5f*reach&&gap>.01f){o.gx=o.x+(o.x-x)/gap;o.gy=o.y+(o.y-y)/gap;o.desire=1.3f;}
 else if(gap<=reach){
  // Within reach it faces its foe, and between two bites it steps around
  // them. An angry animal never just stands there.
  o.look=angleOf(y-o.y,x-o.x);
  float turn=T/2.3f+rand1(key+79);const int round=int(fl(turn));turn-=round;
  if(turn<.45f){
   const float side=rand1(key^U(round))<.5f?-1:1,near=gap>.01f?1/gap:0;
   o.gx=o.x+1.6f*side*near*(o.y-y)-.3f*near*(o.x-x);o.gy=o.y-1.6f*side*near*(o.x-x)-.3f*near*(o.y-y);
   o.desire=1.6f;
  }
 }
 o.next=T;o.until=o.chargeUntil;
}
API(startle) int startle(U key,double x,double y,int severity,float k){
 Agent &o=find(key);
 if(o.id!=key||T-o.stamp>1)return 0;
 // Whoever stands up for the group is past being scared by a noise.
 o.alarmedAt=T;
 if(severity!=3&&o.rousedUntil>T)return 1;
 float a=angleOf(o.y-y,o.x-x)+.88f*(rand1(key+89)-.5f);
 float r=severity==1?15:26;
 o.dx=cos1(a);o.dy=sin1(a);o.gx=o.x+r*o.dx;o.gy=o.y+r*o.dy;
 o.panic=T+(severity==1?2.45f:4.2f)+rand1(key+31);
 o.detourUntil=0;o.blocked=false;
 o.attendUntil=0;o.action=Flee;o.next=T;o.safe=o.panic+2;o.until=o.panic;o.stuck=0;
 o.desire=mn(6.8f,mx(1.5f,k*5.7f));
 if(severity==3){
  o.shock=T+.21f;o.chargeUntil=0;
  // A flurry of blows does not keep a fighter from ever striking back.
  if(o.boltUntil+2<T)o.boltUntil=T+.8f;
 }
 return 1;
}
// How willing one animal is to stand up to a person who harmed another of its
// group, 0 to 1. The kind sets the tone, a bond with the victim raises it, and
// each individual has its own courage. The small and the lame leave.
float heart(const Agent &o,int t,float k,bool parent,bool calf){
 const float bond=.12f*all[t].team+(parent?.55f:calf?.12f:0);
 return mn(.9f,(.75f*fury(o,t)+bond*mn(2,motives::aggression(t)))*sm(.2f,.7f,k)*sat(1.3f-1.6f*o.limp));
}
enum Cause { Unmoved, Itself, Kin, Offspring };
// A person at x, y struck or killed this animal. Some of its group turn on
// them and the rest get away. Returns how many of the others did.
API(rouse) int rouse(U key,double x,double y,int killed){
 auto &idx=data[1-bank];
 const Peer *victim=nullptr;
 for(int i=0;i<idx.n&&!victim;i++)if(idx.row[i].id==key)victim=&idx.row[i];
 if(!victim)return 0;
 const int t=victim->t;
 if(swims(t)||flies(t))return 0;
 const Agent &hurt=find(key);
 const U family=hurt.id==key?hurt.family:0;
 const bool calf=hurt.id==key&&hurt.young;
 int count=0;
 for(int i=0;i<idx.n;i++){
  const auto &p=idx.row[i];
  if(p.t!=t||bonds::unavailable(p.id))continue;
  auto &o=find(p.id);
  if(o.id!=p.id||T-o.stamp>1)continue;
  const bool self=p.id==key,parent=family==p.id;
  // Fight or not, whoever was struck or stood by keeps clear of people for
  // some minutes.
  if(self||(p.group==victim->group||parent)&&dist(p.x-x,p.y-y)<28)o.wrongedUntil=T+150+120*rand1(o.id+79);
  if(o.young)continue;
  if(self?killed||!social::boldSpecies(t)||p.k<.75f||motives::aggression(t)<=0:p.group!=victim->group&&!parent)continue;
  // It has to see what happened, and who did it.
  const float toFoe=dist(p.x-x,p.y-y);
  if(!self&&(toFoe>28||dist(p.x-victim->x,p.y-victim->y)>24||!openLine(p.x,p.y,x,y,toFoe)))continue;
  // One choice a minute, so a flurry of blows does not turn everyone.
  if(!self&&o.rousedUntil<=T&&rand1(hash(p.id^0x6b1du)^hash(key+U(fl(T/60))))>=heart(o,t,p.k,parent,calf))continue;
  const int before=o.rousedUntil>T?o.cause:0;
  o.rousedUntil=T+13+12*rand1(o.id+79);o.foeX=x;o.foeY=y;
  o.cause=self?Itself:parent?Offspring:before>Kin?before:Kin;
  o.next=T;o.quarry=0;o.denUntil=0;o.attendUntil=0;
  if(!self){
   if(o.boltUntil<=T){o.panic=0;o.action=Watch;o.until=T;o.desire=0;}
   count++;
  }
 }
 return count;
}
// Why it is up in arms: 0 not, 1 it was struck, 2 for its group, 3 its young.
API(wildRoused) int wildRoused(U key){
 auto &o=find(key);
 return key&&o.id==key&&o.rousedUntil>T&&o.limp<.7f?o.cause:0;
}
API(dietMatch) int dietMatch(int a,int b){return a>=0&&b>=0&&a<N&&b<N&&food(a,b);}
API(gunAlarm) int gunAlarm(U key,double x,double y,int type,float k){
 if(type<0||type>=N||!startle(key,x,y,1,k))return 0;
 Agent &o=find(key);
 float timid=rand1(key+79),factor=all[type].food==graze||all[type].food==browse?1.f:.54f;
 float r=18+factor*(20+28*timid);
 o.gx=o.x+r*o.dx;o.gy=o.y+r*o.dy;
 o.until=o.panic=T+3+factor*(3+4*timid);
 o.avoidUntil=o.panic+factor*(28+52*timid);o.safe=o.wrongedUntil=o.avoidUntil;
 return 1;
}
// Family groups regroup earlier than loose herds. Fast-moving pods,
// packs and fish follow the direction of their own nearby neighbours.
// No global species scan and no shared steering across territories.
float regroupRange(Form form,bool young,float k){
 if(young)return 3.2f+k;
 switch(form){
  case Form::pack:case Form::pod:return 4.8f+k;
  case Form::school:return 2.6f+k;
  case Form::family:case Form::pair:return 3.9f+k;
  case Form::flock:return 5.5f+k;
  default:return 7.7f+k;
 }
}
// What it is used to: the sociable keep closer than their kind, loners farther.
float comfort(const Agent &o,int t,bool young,float k){
 return regroupRange(all[t].form,young,k)*(1.25f-.5f*drives::nature(o.id,t,natures::social));
}
#include "waterholes.h"
// Only settled, deceased bodies in the local scene are reported. The
// player can carry them away or revive a patient without leaving a lure.
struct Remains{U id,parent;int type;double x,y;float z,k;};
Remains remains[128];int nRemains;
API(clearRemains) void clearRemains(){nRemains=0;}
API(noteRemains) void noteRemains(U id,int type,double x,double y,float z,float size){
 if(!id||nRemains>=128)return;
 auto &memory=find(id);
 remains[nRemains++]={id,memory.id==id?memory.family:0,type,x,y,z,size};
}
// The living walk around the dead.
template<class F> bool bodies(double x,double y,float w,F see){
 for(int i=0;i<nRemains;i++){
  const auto &b=remains[i];
  if(sq(x-b.x)+sq(y-b.y)<sq(w+.5f*b.k)&&see(solid::Shape{b.x,b.y,b.z-.3f,0,0,.3f+.55f*b.k,.45f*b.k,.45f*b.k,0,0,0,0}))return true;
 }
 return false;
}
bool amid(double x,double y,float w){
 return bodies(x,y,w,[&](const solid::Shape &b){return sq(x-b.x)+sq(y-b.y)<sq(w+b.r);});
}
// What the living took from each body since the page last asked, as a share of
// the whole: a count, then pairs. The page shrinks the body by that much.
double eaten[1+2*16];
API(remainsEaten) double* remainsEaten(){return eaten;}
void devour(U id,float share){
 int n=int(eaten[0]),i=0;
 while(i<n&&eaten[1+2*i]!=id)i++;
 if(i==16)return;
 if(i==n){eaten[0]=n+1;eaten[1+2*i]=id;eaten[2+2*i]=0;}
 eaten[2+2*i]+=share;
}
// Anything that eats a kind alive eats it dead, and so do the scavengers.
bool eatsBody(const Agent &o,int t,const Remains &b){
 if(b.type<0||b.type==t||params[127]||o.hunger<(o.carrion==b.id?.12f:.5f))return false;
 return all[t].food==scavenge||hunting(t)&&food(t,b.type);
}
constexpr float mouthful=.09f; // Hunger settled in a second at a body.
bool payAttention(Agent &o,int t,float k,float pace,bool meals=false){
 if(!nRemains||o.safe>T&&!meals||o.avoidUntil>T||o.action==Flee||o.thirst>.9f||o.action==Feed||
    o.action==Chase||o.action==Charge||o.action==SwimOut)return false;
 const Remains *best=nullptr;float score=0;
 for(int i=0;i<nRemains;i++){
  auto &b=remains[i];
  const bool meal=eatsBody(o,t,b);
  if(b.type==-2||o.id==b.id||o.visited==b.id&&!meal||meals&&!meal)continue;
  float dx=b.x-o.x,dy=b.y-o.y;
  bool kin=o.family==b.id||b.parent==o.id||(o.family&&o.family==b.parent);
  float radius=meal?34:kin?17:b.type==t?11:5;
  if(ab(dx)>radius||ab(dy)>radius)continue;
  float d=dist(dx,dy),interest=radius-d;
  if(interest<=score||ab(terrainZ(o.x,o.y)+o.loft-b.z)>radius*.6f||
     !openLine(o.x,o.y,b.x,b.y,d))continue;
  best=&b;score=interest;
 }
 if(!best)return false;
 const auto &b=*best;
 float dx=b.x-o.x,dy=b.y-o.y,d=dist(dx,dy),gap=.42f+.46f*(k+b.k);
 bool kin=o.family==b.id||b.parent==o.id||(o.family&&o.family==b.parent);
 o.look=angleOf(dy,dx);
 if(eatsBody(o,t,b)){
  o.diet=8;o.foodX=b.x;o.foodY=b.y;o.foodRange=d;
  if(d<=gap+.29f){o.action=Eat;o.gx=o.x;o.gy=o.y;o.desire=0;o.until=T+1.5f;o.visited=o.carrion=b.id;}
  else{
   // It cannot get there. Leave this one be for now.
   if(o.stuck>.3f){o.visited=b.id;o.avoidUntil=T+6;return false;}
   o.action=Roam;o.gx=b.x;o.gy=b.y;o.desire=pace*(d>8?1.6f:1);o.until=T+2;
  }
  return true;
 }
 if(d<=gap+.29f||b.type!=t){
  o.visited=b.id;
  o.gx=o.x;o.gy=o.y;o.desire=0;
  o.action=b.type!=t?Watch:Investigate;
  o.until=T+(kin?3.6f:b.type==t?2.4f:1.3f);
  o.attendUntil=o.until+(kin?5.2f:b.type==t&&rand1(o.id+b.id)<.37f?2.6f:0);
  return true;
 }
 if(o.stuck>.16f){o.visited=b.id;return false;}
 o.gx=b.x-dx*(gap/d);o.gy=b.y-dy*(gap/d);
 o.desire=pace;o.action=Roam;o.until=T+.52f;
 return true;
}
 // Wild prey lives far apart. A hungry hunter with nothing in sight walks to
// the nearest ground that something it eats calls home, and looks there.
constexpr float trackRange=260;
int preyGround(int t,double x,double y,float range,double &u,double &v); // Which kind lives there, or -1.
bool follow(Agent &o,int t){
 if(T>=o.scentAt){
  o.scentAt=T+24+12*rand1(o.id+U(fl(T)));
  o.scentOf=preyGround(t,o.x,o.y,trackRange,o.scentX,o.scentY);o.scented=o.scentOf>=0;
 }
 return o.scented;
}
void chooseGoal(Agent &o,int t,Site home,float k,float x,float y,const Routine &r,bool young,bool close){
 decisions++;
 if(!swims(t)){
  float depth=waterDepth(o.x,o.y)-o.loft-o.airZ;
  if(depth>thirst::limitDepth(t,k)){
   if(o.action!=SwimOut||T>=o.shoreCheck||o.stuck>.33f){
    float bearing=o.action==SwimOut?o.look:o.yaw;
    auto p=thirst::drinkSite(o.x,o.y,t,k,bearing,1);
    o.look=p?p[2]:bearing;o.shoreCheck=T+1.55f;
    o.gx=o.x+cos1(o.look)*10;o.gy=o.y+sin1(o.look)*10;
   }
   o.action=SwimOut;o.deep=depth;o.next=T+.19f;o.desire=mn(3.2f,1.55f+k);o.until=T+.4f;
   o.panic=0;return;
  }
  o.deep=0;
  if(o.action==SwimOut){o.action=Roam;o.until=T;o.desire=0;}
 }
 float hazard=thirst::hazard(o.x,o.y);
 if(hazard>-9&&o.panic<=T&&!swims(t)){
  o.rousedUntil=0;
  startle(o.id,o.x-4*cos1(hazard),o.y-4*sin1(hazard),2,k);
 }
 if(!swims(t)){thirst::review(o,t);thirst::recall(o,t,home,k);}
 if(o.panic>T){o.next=T+.145f;return;}
 auto s=scan(o,t,home.id,k,young,close);
 const bool water=swims(t),air=flies(t),hunter=hunting(t),land=!water&&!air;
 if(o.settled&&!water){
  if(waterDepth(o.bedX,o.bedY)>.02f||modified(fl(o.bedX),fl(o.bedY))||thirst::hazard(o.bedX,o.bedY)>-9)o.settled=false;
  else {home.x=x=o.bedX;home.y=y=o.bedY;}
 }
 if(land&&T<o.campUntil){home.x=x=o.campX;home.y=y=o.campY;}
 // A game can call a kind together, and anybody can put a priority into one
 // animal's list. That place is home for the while.
 const auto *call=!water&&!air?motives::rallied(t):nullptr;
 if(call){home.x=x=call->x;home.y=y=call->y;}
 const auto *urge=air?nullptr:motives::urgeOf(o.id);
 if(urge){
  if(urge->kind==0){home.x=x=urge->x;home.y=y=urge->y;}
  else if(urge->kind==2){home.x=x=o.x;home.y=y=o.y;}
  o.campUntil=0;
 }
 const float bold=drives::nature(o.id,t,natures::bold);float toHome=dist(o.x-home.x,o.y-home.y);
 // A river or a cliff may lie across the way home. One that gets no nearer
 // settles where it is, instead of pacing up and down in front of it.
 if(land&&!call&&!urge&&o.action==Home){
  if(T-o.homingAt>20||toHome<o.nearest-.5f){o.nearest=toHome;o.nearestAt=T;}
  else if(T-o.nearestAt>9){o.campX=o.x;o.campY=o.y;o.campUntil=T+200+200*random(o);home.x=x=o.x;home.y=y=o.y;toHome=0;o.until=T;}
  o.homingAt=T;
 }
 const bool tracking=hunter&&!air&&!water&&hungry(o)&&!s.prey&&!params[127]&&motives::aggression(t)>0&&follow(o,t);
 float leash=(hunter&&hungry(o)?90:all[t].radius)+mx(5,root(groupSize(t,home.id))*k*1.65f);
 if(hunter&&o.scented&&hungry(o))leash=mx(leash,trackRange+20);
 const float stroll=gaits::walk(o,t,k),run=gaits::run(t,k,stroll);
 auto goal=[&](int a,double u,double v,float speed,float duration){
  o.action=a;o.gx=u;o.gy=v;o.desire=speed;o.until=T+duration;
 };
 auto stop=[&](int a,float duration){goal(a,o.x,o.y,0,duration);};
 // After a meal comes shelter, then the round starts again.
 auto retire=[&](float seconds){o.denUntil=mx(o.denUntil,T+seconds*(.7f+.6f*random(o)));};
 if(o.fedUp){o.fedUp=false;if(!hunter&&!air&&!water)retire(120);}
 float range=dist(o.gx-o.x,o.gy-o.y);
 bool waiting=o.until>T;
 // Sense a real approaching player, independent of third-person camera motion.
 if(air&&encounter::walking&&o.loft<2.4f&&
    dist(encounter::px-o.x,encounter::py-o.y)<4.3f*(1-.75f*ease(o,t))&&
    ab(encounter::pz-terrainZ(o.x,o.y))<2.7f){
  s.tx=encounter::px;s.ty=encounter::py;s.threat=1;
 }
 // A closing footstep can interrupt a graze or a pause. Use the real
 // walker, individual temperament and approach speed. A slow approach
 // or a matching food offer still lets the player get close.
 // Whoever it is at ease with is one more animal: it only makes room.
 const float liked=ease(o,t);
 if(!air&&!water&&close&&encounter::footstep&&!smellsFood[t]&&liked<.8f&&
    o.action!=Charge&&o.action!=Chase&&o.action!=Flee){
  float dx=o.x-encounter::px,dy=o.y-encounter::py;
  float closing=dx*encounter::dx+dy*encounter::dy;
  // A place that sees people every day minds them less.
  const float wary=mx(1,special(t,home.id)?1:all[t].wary*(1-liked));
  if(closing>0&&dx*dx+dy*dy<900*sq(wary)){
   float d=dist(dx,dy),speed=closing/(mx(.1f,d)*encounter::elapsed);
   float urgency=sm(.7f,3.6f,speed);
   auto response=all[t].response;
   // A walk is noticed at a few metres, a sprint across the meadow.
   float caution=(response==Response::shy?8.5f:response==Response::curious?5.2f:2.6f)*(1+.9f*sm(3.8f,7,speed))*wary*(1-liked);
   float radius=mn(1.5f,.52f+.48f*k)*(1-.8f*liked)+urgency*caution*(1.15f-.38f*bold);
   float danger=sm(mx(.4f,radius),.35f,d)*(.36f+.48f*urgency);
   if(danger>s.threat&&ab(terrainZ(o.x,o.y)-encounter::pz)<1.5f+.25f*d&&
      openLine(o.x,o.y,encounter::px,encounter::py,d)){
    s.tx=encounter::px;s.ty=encounter::py;s.threat=danger;s.who=-1;s.hunted=false;s.bolt=wary;
   }
  }
 }
 // Someone animals dislike is given room, standing still or not.
 if(!air&&!water&&close&&o.action!=Charge&&o.action!=Chase)for(int i=0;i<motives::nFolk;i++){
  const auto *f=motives::folk[i];
  const float d=dist(o.x-f[0],o.y-f[1]);
  if(d>14)continue;
  const float danger=.7f*(1-2*ease(o,t,f[2]))*sm(14,3,d);
  if(f[2]<.5f&&danger>s.threat&&openLine(o.x,o.y,f[0],f[1],d)){s.tx=f[0];s.ty=f[1];s.threat=danger;s.who=-1;s.hunted=false;}
 }
 const float fierce=motives::aggression(t);
 // Far beyond their nature, animals hunt people instead of fearing them.
 double hx,hy;const bool raging=fierce>1.5f&&!water&&!air&&!young&&close&&!params[127]&&social::person(o,18*fierce,hx,hy);
 const bool roused=o.rousedUntil>T&&o.limp<.7f&&!params[127];
 if((raging||roused)&&!s.hunted)s.threat=0;
 bool alarm=s.threat>.055f;
 if(alarm){o.dangerX=s.tx;o.dangerY=s.ty;o.dangerOf=s.who;o.dangerUntil=T+12;}
 // A hunter tries its luck when it has rested, and goes for the kill
 // only when it needs the meal. Give the stalk room beyond the range.
 // The young follow and eat at the kill, but do not hunt.
 const bool ready=hunter&&!young&&s.prey&&T>=social::nextMeal&&(o.action==Chase||T>=o.winded)&&
  motives::aggression(t)>0&&(o.action==Chase||felt(o)>motives::peckish&&T>=o.denUntil)&&
  (r.rest<.85f||hungry(o))&&o.stamina>.29f&&toHome<leash+34;
 bool canEcho=s.rally&&T>=o.safe&&o.action!=Flee&&o.stamina>.4f&&toHome<leash;
 bool bad=(wet>.72f&&(air||k<.65f||young))||weather::dust()>.5f||params[134]==6||params[134]==9;
 float sep=dist(s.spaceX,s.spaceY);
 o.next=T+(close?.105f:.36f)+random(o)*(close?.132f:.25f);
 if(water){
  // Water supplies hydration continuously. Feed at an actual wet
  // patch, or pursue a compatible fish in the same body of water.
  o.waterRange=waterDepth(o.x,o.y)>.04f?0:-1;
  if(o.waterRange==0){
   o.waterX=o.x;o.waterY=o.y;o.drank=true;
   if(!hunter){o.diet=6;o.foodX=o.x;o.foodY=o.y;o.foodRange=0;}
   if(!o.settled&&o.ate){o.bedX=o.x;o.bedY=o.y;o.settled=true;}
  }
  o.surveyed=true;
 }
 if(hunter){
  o.diet=s.prey?5:0;o.preyType=s.prey?s.prey->t:-1;
  if(s.prey){o.foodX=s.prey->x;o.foodY=s.prey->y;o.foodRange=dist(o.x-o.foodX,o.y-o.foodY);}
 }
 // What it could do now, and how much each matters to this animal. Facts go in
 // as needs from 0 to 1, drives.h weighs them, and the strongest drive that
 // finds something to do decides. A game's rules and the ones that somebody put
 // into its list (urges.js) are weighed on the same scale.
 namespace n=natures;
 auto &w=o.want;for(float &v:w)v=0;
 const bool courts=o.courtUntil>T,visiting=!water&&(air||dry(o)||o.action==Drink||o.action==SeekWater||
  o.feeding||o.foodVisit&&o.action==Roam||hungry(o)&&o.thirst<.2f&&!smellsFood[t]);
 const float together=s.friends?dist(s.avgX,s.avgY)/(comfort(o,t,young,k)*(!land?1:waiting&&(o.action==Rest||o.action==Eat)?2.1f:1.4f)):0;
 const bool spent=o.stamina<.18f||(o.action==Chase&&(!s.prey||s.prey->id!=o.quarry||T>=o.winded||!ready||o.stamina<=.29f));
 auto weigh=[&](int d,float need){return drives::weigh(o.id,t,d,need);};
 {
  using namespace motives;
  // Friends that bolt are a sure sign. Danger that is only seen far off is worth
  // a look, not a flight.
  w[Safety]=alarm||canEcho?weigh(n::safety,mx(canEcho?.7f:.2f,s.threat)):o.action==Flee?.75f:s.watching<1e5f?.35f:T<o.avoidUntil?.3f:0;
  // A leap from a blow, or a hunter right behind it, leaves no choice.
  if(s.hunted&&s.threat>.8f)w[Safety]=1;
  w[Water]=water?0:dry(o)||o.action==Drink?weigh(n::water,mx(thirstOf(o),o.action==Drink?.5f:0)):.8f*o.thirst;
  w[Food]=fierce<=0&&hunter?0:o.action==Feed?.97f:hungry(o)?weigh(n::food,mx(.5f,hungerOf(o)))+(ready?.1f:0):ready?.45f:o.feeding?.5f:.6f*felt(o);
  w[Shelter]=bad&&!water?weigh(n::shelter,.75f):T<o.denUntil?weigh(n::shelter,.45f):toHome>leash?weigh(n::shelter,mn(.6f,.35f+.25f*(toHome-leash)/leash)):o.action==Home&&toHome>leash*.61f?.42f:0;
  // Whoever has squared up to a rival sees it through.
  const bool squared=s.rival&&social::facing(social::band(t,home.id,o.id),social::band(t,s.rival->group,s.rival->id));
  w[Defend]=roused?mx(.86f,weigh(n::defend,.92f)):(o.action==Rival||squared)&&!courts?.98f:o.action==Charge&&!raging?.8f:s.rival&&(T>=social::nextBorder||T<social::border.until)?mx(.62f,weigh(n::defend,.4f)):0;
  w[Company]=s.friends?weigh(n::company,mn(1,.4f*together))*mn(1,together)*.85f:0;
  w[Rally]=urge?urge->rank:call?toHome>12?.7f:.3f:0;
  w[People]=raging||!roused&&o.chargeUntil>T?.9f:0;
  w[motives::Rest]=o.stamina<.18f?.93f:spent?mx(.85f,w[Food]+.02f):o.stamina<.3f||o.action==Recover?.55f:mn(.5f,.45f*r.rest*(.5f+drives::kind(t).drives[n::rest][0]));
  w[Look]=o.action==Sniff?.7f:mn(.34f,weigh(n::look,0));
  w[Mate]=!s.mate?0:o.action==Rival&&courts?.98f:courts?.55f:weigh(n::mate,.2f)*.8f;
  if(o.action==Rival&&courts)w[Defend]=0;
  // Nobody leaves the bank for a bite with the thirst half quenched.
  if(o.action==Drink)w[Food]=mn(w[Food],w[Water]-.07f);
  o.planned=true;
  if(!call&&!urge){o.denX=home.x;o.denY=home.y;o.denKnown=true;}
 }
 // Each drive's ways to act, the best first. False: nothing to do about it here.
 auto flee=[&]{
  if(alarm||canEcho){
   const auto escape=air||water||(young&&all[t].escape==Escape::stand)?Escape::run:all[t].escape;
   const float threatRange=dist(s.tx-o.x,s.ty-o.y);
   if(alarm&&escape==Escape::freeze){
    // Tuck in and wait. It is slower than anything that wants it.
    o.look=o.yaw;stop(Cover,2.4f+2*bold);o.safe=T+3;return true;
   }
   if(alarm&&s.hunted&&escape==Escape::stand&&o.stamina>.3f&&o.condition<.5f&&(bold>.3f||s.friends>2)){
    // Too big to bother running. Face the hunter, then drive it off.
    o.look=angleOf(s.ty-o.y,s.tx-o.x);
    if(threatRange<5+2*k){
     goal(Charge,s.tx,s.ty,mn(6.2f,run),.5f);
    }else stop(Watch,.8f);
    return true;
   }
   // Each animal commits to one escape bearing. Only direct danger refreshes
   // the alarm. A herd cannot perpetually re-trigger itself via neighbours.
   if(alarm||o.action!=Flee){
    float dx=alarm?o.x-s.tx:s.alarmX,dy=alarm?o.y-s.ty:s.alarmY;
    float a=angleOf(dy,dx)+(bold-.5f)*.74f;
    // A hunter needs real distance. A footstep needs a few strides.
    float leg=(alarm?s.hunted?15+12*s.threat:(3.4f+4.8f*s.threat)*sq(s.bolt):s.friends?6.f:2.65f)*mn(1.27f,mx(.41f,k));
    if(air){
     // Fan out a little, then hold the escape heading past the threat.
     if(o.action==Flee&&waiting&&range>run&&cos1(a-o.yaw)>.36f)return true;
     leg=run*(alarm?6.1f:5.3f);
    }
    goal(Flee,o.x+leg*cos1(a)+s.spaceX,o.y+leg*sin1(a)+s.spaceY,
     s.hunted&&!air&&!water?mx(run*.7f,flight(o,t,k)):run*(.62f+.38f*o.stamina),air?5.2f+.45f*bold:alarm?(s.hunted?3.4f:1.45f*s.bolt)+.45f*bold:1.04f);
    if(s.hunted){o.avoidUntil=T+9+11*bold;o.settled=o.settled&&dist(o.bedX-s.tx,o.bedY-s.ty)>14;o.sips=0;}
    o.safe=T+4.6f+bold*2;
   }
   return true;
  }
  if(o.action==Flee&&waiting&&range>.48f){
   // Keep running past the first instant of safety.
   if(all[t].escape==Escape::zigzag&&!air&&!water&&range>2){
    // Jink from side to side about the escape bearing.
    const float side=(int(fl(T*1.9f+rand1(o.id)))&1)?1:-1,a=angleOf(o.gy-o.y,o.gx-o.x)+side*.62f;
    o.gx=o.x+range*cos1(a);o.gy=o.y+range*sin1(a);
   }
   return true;
  }
  if(o.action==Flee){
   if(air)return false;
   o.look=o.yaw+(bold>.5f?1:-1)*1.38f;stop(Watch,land?2+2.5f*bold:.85f+bold);return true;
  }
  if(close&&land&&s.watching<1e5f&&o.action!=Chase&&o.action!=Stalk&&o.action!=Charge&&
     o.action!=Rival&&o.action!=Drink&&!(o.action==Rest&&waiting&&s.watching>14)&&(T>=o.glanceAt||o.action==Watch&&waiting)){
   // Lift the head and keep an eye on it. Then drift off, still grazing.
   if(o.action==Watch&&waiting)o.look=angleOf(s.wy-o.y,s.wx-o.x);
   else if(o.action!=Watch){
    o.look=angleOf(s.wy-o.y,s.wx-o.x);stop(Watch,2.5f+3*random(o));
   }else if(s.watching>14){
    // Far enough. Back to what it was doing.
    o.glanceAt=T+14+16*random(o);o.action=Roam;o.until=o.next=T;o.desire=0;
   }else{
    o.glanceAt=T+6+9*random(o);
    float a=angleOf(o.y-s.wy,o.x-s.wx)+(random(o)-.5f)*1.2f;
    goal(Roam,o.x+5*cos1(a),o.y+5*sin1(a),stroll*1.3f,3.4f);
   }
   return true;
  }
  if(land&&T<o.avoidUntil){
   // Rest and look for a different drinking site here before returning.
   if(!waiting||o.action==Flee){
    const float a=o.yaw+1.4f*(random(o)-.5f);
    if(random(o)<.5f)stop(Watch,3+4*random(o)),o.look=o.yaw;
    else goal(Roam,o.x+6*cos1(a),o.y+6*sin1(a),stroll,2+6/stroll);
   }
   return true;
  }
  return false;
 };
 auto defend=[&]{
  if(roused){
   // Between charges it holds its ground and faces them.
   o.look=angleOf(o.foeY-o.y,o.foeX-o.x);stop(Watch,.6f);return true;
  }
  if(o.action==Charge)return land&&!young&&social::visit(o,t,k,stroll,run);
  return !young&&land&&o.stamina>.35f&&social::contest(o,t,home.id,k,run,s.rival,s.mate);
 };
 auto rage=[&]{
  if(!raging)return false;
  // Run them down. A bump is a blow, and it backs off before the next.
  if(o.action!=Charge||!waiting||dist(hx-o.gx,hy-o.gy)>.8f)goal(Charge,hx,hy,mx(5.5f,pursuit(o,t,k)*(.7f+.3f*o.stamina)),1.2f);
  o.look=angleOf(hy-o.y,hx-o.x);o.next=T+.12f;
  social::strike(o,t,k,hx,hy,stroll);return true;
 };
 auto told=[&]{
  if(urge){
   const float near=1.5f+k,a=rand1(o.id+67)*TAU,b=urge->kind==2?0:near*rand1(o.id+68);
   const double u=home.x+b*cos1(a),v=home.y+b*sin1(a);
   if(dist(u-o.x,v-o.y)>near+.6f){
    if(!waiting||o.action!=Travel||dist(o.gx-u,o.gy-v)>.5f)goal(Travel,u,v,stroll*2.1f,8);
   }else if(o.action!=Rest||!waiting)stop(Rest,3+3*random(o));
   return true;
  }
  if(!call||toHome<=16)return false;
  if(!waiting||o.action!=Travel||range<2){
   const float a=rand1(o.id+67)*TAU,b=9*rand1(o.id+68);
   goal(Travel,home.x+b*cos1(a),home.y+b*sin1(a),stroll*2.1f,8);
  }
  return true;
 };
 // One survey finds both water and food, and goes for what it needs more.
 bool surveyed=false;
 auto visit=[&]{
  if(surveyed||!(visiting||thirst::terrestrial(t)&&o.action!=Charge&&o.action!=Sniff&&!smellsFood[t]))return false;
  surveyed=true;return thirst::visit(o,t,k,stroll,run,s.prey);
 };
 auto drink=[&]{return visiting&&visit();};
 auto eat=[&]{
  if(o.action==Feed){
   if(social::feasting(o,k)){o.look=angleOf(social::meal.y-o.y,social::meal.x-o.x);o.until=T+.6f;return true;}
   retire(150);stop(Recover,2.5f);return true;
  }
  // A body that lies there is an easier meal than a chase.
  if(!bad&&close&&!dry(o)&&o.hunger>.1f&&payAttention(o,t,k,stroll,true))return true;
  if(land&&(social::caught(o,t,home.id,k,s.prey))){stop(Feed,.6f);return true;}
  // A kill feeds the family, as far as the meat goes.
  if(land&&social::share(o,t,home.id,k,run))return true;
  if(!water&&visiting&&visit())return true;
  if((water&&hungry(o)&&o.waterRange==0&&(!hunter||s.prey))||(air&&hunter&&s.prey&&hungry(o))){
   if(s.prey&&dist(o.x-s.prey->x,o.y-s.prey->y)>k+1)goal(Chase,s.prey->x,s.prey->y,run,.5f);
   else stop(Eat,3);
   return true;
  }
  if(!land)return false;
  if(!spent&&visit())return true;
  if(close&&o.hunger>.50f&&(all[t].food==graze||all[t].food==browse||all[t].food==forage)&&thirst::cropEater(t)&&
     orchard::seek(o.x,o.y,k,o.gx,o.gy,o.hunger)){
   if(o.hunger<.6f){o.ate=true;o.lastBite=T+1;stop(Eat,2.45f);}
   else goal(Roam,o.gx,o.gy,thirst::pace(o.hunger,stroll,run,o.stamina),1.2f);
   return true;
  }
  if(ready){
   const Peer &p=*s.prey;
   float d=dist(p.x-o.x,p.y-o.y);
   if(p.action==Charge&&d<8&&p.k>k*.7f){
    // This one fights back. Break off and find easier prey.
    const float a=angleOf(o.y-p.y,o.x-p.x);
    o.quarry=0;o.winded=T+45+60*random(o);o.safe=T+4;
    goal(Flee,o.x+13*cos1(a),o.y+13*sin1(a),run*.9f,2.4f);return true;
   }
   // Once the quarry bolts there is nothing left to hide.
   bool rush=d<7.1f||o.action==Chase||o.hunger>.88f||(p.action==Flee&&d<24);
   if(rush&&o.action!=Chase)o.winded=T+endurance(t,Chase)*(.85f+.3f*bold);
   if(rush&&d<2.4f&&!hungry(o)){
    // A fed hunter is only testing the herd. Pull up short of the kill.
    o.quarry=0;o.winded=T+50+90*random(o);stop(Recover,2.4f);return true;
   }
   o.quarry=p.id;
   float lead=rush?mn(.58f,d*.09f):.24f;
   // Chase speed should not be limited to a multiple of walking speed.
   // Cheetahs sprint faster than zebras, but fatigue on the same clock.
   const float sprint=pursuit(o,t,k);
   goal(rush?Chase:Stalk,p.x+lead*p.dx,p.y+lead*p.dy,rush?sprint*(.48f+.52f*o.stamina):stroll*.87f,.45f);
   if(rush)o.next=T+.095f;
   return true;
  }
  if(hunter&&!young&&!s.prey&&felt(o)>motives::peckish&&T>=o.winded&&!params[127]&&fierce>0&&thirst::lurk(o,t,k,stroll))
   return true; // Sooner or later something comes to drink.
  if(tracking&&T>=o.winded&&dist(o.scentX-o.x,o.scentY-o.y)>14&&o.stuck<.3f){
   if(!waiting||range<1.5f||o.action!=Roam){
    const float a=angleOf(o.scentY-o.y,o.scentX-o.x)+.5f*(random(o)-.5f),leg=mn(18,dist(o.scentX-o.x,o.scentY-o.y));
    goal(Roam,o.x+leg*cos1(a),o.y+leg*sin1(a),stroll*(1.25f+.75f*fury(o,t)),9);
   }
   return true;
  }
  return false;
 };
 auto shelter=[&]{
  if(bad&&!water){
   if(air)return false;
   if(toHome>mx(1.8f,k*2.5f))goal(Cover,home.x+.3f*(x-home.x),home.y+.3f*(y-home.y),stroll*1.65f,1);
   else stop(Cover,.8f);
   return true;
  }
  if(land&&T<o.denUntil&&!hungry(o)&&!dry(o)&&s.watching>1e5f&&o.action!=Charge&&o.action!=Sniff){
   // Fed and watered: back to the den, bed or shade, and lie down.
   const float a=rand1(o.id+67)*TAU,nest=(1.1f+k)*(1+rand1(o.id+68));
   const double u=home.x+nest*cos1(a),v=home.y+nest*sin1(a);
   if(dist(u-o.x,v-o.y)>1.4f+k&&o.stuck<.3f&&!o.blocked){
    if(!waiting||o.action!=Home)goal(Home,u,v,stroll*1.25f,6);
   }else if(o.action!=Rest||!waiting)stop(Rest,mx(6,o.denUntil-T));
   return true;
  }
  if(!air&&!ready&&T>=o.lurkUntil&&!(land&&o.action==Roam&&waiting&&range>.4f&&o.stuck<.3f&&toHome<leash+26)&&(toHome>leash||o.action==Home&&toHome>leash*.61f)){
   goal(Home,home.x+.34f*(x-home.x),home.y+.34f*(y-home.y),stroll*1.78f,1.5f);return true;
  }
  return false;
 };
 auto rest=[&]{
  if(air)return false;
  if(spent){
   // Losing the quarry or reaching the edge of the territory also ends
   // the sprint. Never jump directly into a pursuit of a different animal.
   o.quarry=0;
   o.winded=T+38+75*random(o);stop(Recover,2.7f+bold);return true;
  }
  return o.action==Recover&&waiting||land&&o.action==Rest&&waiting&&!hungry(o)&&!dry(o);
 };
 auto court=[&]{
  if(!s.mate||ready||hungry(o)||dry(o))return false;
  if(land&&!young&&o.stamina>.35f&&social::contest(o,t,home.id,k,run,s.rival,s.mate))return true;
  if(o.rest>=.5f||o.stuck>=.3f||rand1(o.id+U(fl(T/24))*733)>=.6f)return false;
  // Walk beside her, on the side it came from.
  const Peer &p=*s.mate;
  const float d=mx(.01f,dist(o.x-p.x,o.y-p.y)),gap=.7f+1.1f*(k+p.k);
  o.courtUntil=T+2.6f;
  if(d>gap+.6f)goal(Roam,p.x+(o.x-p.x)*gap/d,p.y+(o.y-p.y)*gap/d,stroll*1.25f,1.6f);
  else{o.look=angleOf(p.y-o.y,p.x-o.x);stop(Watch,2);}
  return true;
 };
 auto company=[&]{
  // Finish joining the others, or making room, before anything else.
  if(land&&o.action==Regroup&&waiting&&range>.4f&&o.stuck<.3f)return true;
  // On the way home the others will come along. Turning back for them each time
  // would keep a herd shuffling to and fro.
  if(air||together<=(land&&o.action==Home?3:1))return false;
  // Friends that strayed even farther from home come back by themselves.
  if(land&&toHome>.8f*leash&&dist(o.x+s.avgX-home.x,o.y+s.avgY-home.y)>toHome)return false;
  // Comfortable distances differ for leaving and for arriving. With one
  // number for both, a herd shuffles back and forth across it.
  if(land){
   const float u=.7f*s.avgX+s.flowX,v=.7f*s.avgY+s.flowY,pace=stroll*1.5f;
   goal(Regroup,o.x+u,o.y+v,pace,1+dist(u,v)/pace);
  }else goal(Regroup,o.x+.78f*s.avgX+s.flowX,o.y+.78f*s.avgY+s.flowY,stroll*1.86f,1.3f);
  return true;
 };
 auto look=[&]{
  if(!bad&&close&&o.attendUntil>T&&nRemains&&o.safe<=T){
   if(o.until<=T)stop(Rest,o.attendUntil-T);
   return true;
  }
  // Approach or investigate without counting a sniff as a meal.
  if(!bad&&close&&payAttention(o,t,k,stroll))return true;
  return land&&!young&&social::visit(o,t,k,stroll,run);
 };
 // From the strongest down, until one of them has something to do.
 bool acts=false;
 for(float v:w)if(v>0){acts=true;break;}
 // It finishes what it is doing unless something else matters clearly more.
 const int before=o.drive;
 for(unsigned tried=0;acts;){
  int d=-1;float most=0;
  for(int i=0;i<motives::Kinds;i++){
   const float v=w[i]>.05f&&i==before?w[i]+.06f:w[i];
   if(!(tried>>i&1)&&v>most){most=v;d=i;}
  }
  if(d<0)break;
  tried|=1u<<d;
  bool done=false;
  switch(d){
   case motives::Safety:done=flee();break;
   case motives::Water:done=drink();break;
   case motives::Food:done=eat();break;
   case motives::Shelter:done=shelter();break;
   case motives::Defend:done=defend();break;
   case motives::Company:done=company();break;
   case motives::Rally:done=told();break;
   case motives::People:done=rage();break;
   case motives::Rest:done=rest();break;
   case motives::Look:done=look();break;
   case motives::Mate:done=court();break;
  }
  if(done){o.drive=d;o.acted=o.action;return;}
 }
 // Nothing presses.
 o.drive=-1;
 if(air){
  // Commit to one cross-country leg at a time. A flock shares a bearing
  // with small individual offsets. Rest and forage are ground activities.
  const bool roost=bad||r.rest>.65f;
  if(waiting&&!o.desire&&o.action!=Flee)return;
  if(o.action==Travel&&waiting&&range>stroll*.45f&&!bad)return;
  if(roost||o.action==Travel||o.action==Flee){
   if(waterDepth(o.x,o.y)<.04f&&!modified(fl(o.x),fl(o.y))&&
      !solid::hits(o.x,o.y,terrainZ(o.x,o.y),.2f,1)){
    bool feeding=!roost&&o.diet&&o.foodRange>=0&&dist(o.x-o.foodX,o.y-o.foodY)<.8f;
    stop(feeding?Eat:Rest,5.8f+2.1f*random(o));return;
   }
  }
  const float epoch=fl(T/16.f);
  float bearing=TAU*rand1(home.id+U(epoch)*971u);
  // Keep departures coherent. Use the flock's starting point to avoid
  // scattering from a different radial heading for every nearby bird.
  if(toHome>mx(leash*1.5f,stroll*6))bearing=angleOf(home.y-o.y,home.x-o.x);
  else if(encounter::walking&&dist(o.x-encounter::px,o.y-encounter::py)<22){
   float a=angleOf(o.y-encounter::py,o.x-encounter::px);
   bearing=a+.18f*wrap(bearing-a);
  }else if(s.friends&&dist(s.flowX,s.flowY)>.8f)bearing=angleOf(s.flowY,s.flowX);
  bearing+=.12f*(bold-.5f);
  float duration=6.4f+.68f*random(o);
  float speed=stroll*1.25f*(.97f+.06f*bold);
  goal(Travel,o.x+cos1(bearing)*speed*duration,o.y+sin1(bearing)*speed*duration,speed,duration);
  return;
 }
 if(thirst::terrestrial(t)&&visit())return;
 if(o.action==Watch&&waiting)return;
 if(land?sep>(waiting?.95f:.62f)&&T>=o.roomAt:sep>.53f&&o.action!=Regroup){
  if(land){
   // One good step aside, then it stands. Bodies never overlap anyway.
   o.roomAt=T+8+10*random(o);
   const float far=(1+k)/sep;
   goal(Regroup,o.x+far*s.spaceX,o.y+far*s.spaceY,stroll,1+(1+k)/stroll);
  }else goal(Regroup,o.x+1.64f*s.spaceX,o.y+1.64f*s.spaceY,stroll*1.22f,.74f);
 }else if(o.romp>0&&s.friends&&!bad&&o.stamina>.35f&&(!waiting||range<.6f)){
  // Race around a friend, one short leg at a time.
  o.romp--;
  const float a=angleOf(-s.avgY,-s.avgX)+(rand1(o.id+5)<.5f?-1:1)*(1.1f+.8f*random(o)),r=1.6f+1.7f*k;
  goal(Roam,o.x+s.avgX+r*cos1(a),o.y+s.avgY+r*sin1(a),stroll*1.6f+1.6f,1.3f);
 }else if(waiting&&(o.action==Eat||o.action==Rest||o.action==Investigate)){
 }else if(!waiting||range<.32f||o.action==Cover||o.action==Chase||o.action==Stalk){
  o.quarry=0;
  float gap=dist(o.x-x,o.y-y),roll=random(o);
  if(land){
   const float mood=random(o);
   // Play, now and then, and never twice in a row.
   if(close&&!r.asleep&&s.friends&&o.action!=Rest&&mood<.12f*playful(o,t)){o.romp=3+int(4*random(o));o.until=T;o.next=T+.1f;return;}
   bouts::next(o,t,k,r,x,y,gap,leash,stroll,run,roll,mood,watchful(o,t),hunter,sep>.4f,goal,stop);
   return;
  }
  bool nomad=water&&(all[t].home==lives::range||all[t].home==shoal);
  // The colony clock sets the travel window. During a daytime lull,
  // let individuals take turns pausing instead of renewing one group
  // rest until the next excursion. Keep true sleep and roosts intact.
  bool pause=!close||!o.social||water||r.asleep||(o.action!=Rest&&roll<.37f);
  if(!nomad&&pause&&r.rest>.56f&&gap<2.1f&&sep<.27f)stop(Rest,1.6f+3.3f*random(o));
  else if(!hunter&&!nomad&&(water||thirst::pasture(o.x,o.y,t))&&gap<3&&roll<.18f+.64f*r.eat)stop(Eat,1.4f+2.5f*random(o));
  else if(!nomad&&roll>.87f&&gap<4){
   o.look=o.yaw+(random(o)-.5f)*2.6f;stop(Investigate,.7f+1.38f*random(o));
  }else{
   // The family's foraging area is a cue. Destinations stay fixed between
   // decisions and each individual chooses a different patch and pause.
   float angle=random(o)*TAU,step=(.6f+random(o)*1.8f)*mn(1.7f,mx(.32f,k));
   double u=double(x)+step*cos1(angle),v=double(y)+step*sin1(angle);
   if(s.friends&&r.rest<.4f){
    const auto form=all[t].form;
    const float flow=form==Form::school||form==Form::flock?.75f:
     form==Form::pack||form==Form::pod?.62f:form==Form::bloom?.08f:.38f;
    u+=flow*s.flowX;v+=flow*s.flowY;
    if(young||nomad){u+=(o.x-u+s.avgX)*.38f;v+=(o.y-v+s.avgY)*.38f;}
   }
   goal(r.action==3?Home:nomad?Travel:Roam,u,v,stroll*(gap>4?1.66f:1),1.6f+2.8f*random(o));
  }
 }
}
// Fir centres are inset from the boundary of their 19 m cell. Test only
// that cell and the fixed village trees. Felled trees immediately stop blocking.
// Wild routes avoid developed land, just as resource searches do. A
// visitor placed there, or an animal already inside a new build, must
// instead be able to take a physically clear step out. Pick one rule
// for all probes, turns, contact pushes and substeps in this update.
enum Refusal { Free, Build, Shore, Water, Slope, Solid }; // Solid plus 1 tree, 2 rock, 3 thing, 4 bed or rail.
struct Footpath{
 int t;
 bool placed;
 // The living walk around the dead. One that falls against a neighbour,
 // or closes a ring around it, must not hold it there: every step would
 // begin inside the body. That animal steps over until it is clear.
 bool over=false;
 static bool edited(double x,double y){return modified(__builtin_floor(x),__builtin_floor(y));}
 static bool built(double x,double y){return lookup(__builtin_floor(x),__builtin_floor(y))||frameAt(x,y);}
 const Agent &from;
 Footpath(int type,const Agent &o,bool visitor=false,bool fresh=false):t(type),from(o){
  placed=thirst::terrestrial(t)&&(visitor||(!fresh&&(edited(o.x,o.y)||commons::which(o.x,o.y)>=0)));
 }
 void clamber(const Agent &o,float w){
  over=nRemains&&(T<o.overUntil||amid(o.x,o.y,w));
 }
 float height(double x,double y)const{
  if(placed&&built(x,y))return footing(x,y,terrainZ(x,y)+.6f);
  return ab(x)>=524288||ab(y)>=524288?walkHeight(x,y):terrainZ(x,y);
 }
 bool rushed()const{return from.panic>T||from.action==Flee||from.action==Charge||from.action==Chase;}
 bool legal(double x,double y,float z,float stride,float w,bool careful)const{return !refusal(x,y,z,stride,w,careful);}
 // What stands in the way of a step, or 0. The diagnostics tool names it.
 int refusal(double x,double y,float z,float stride,float w,bool careful)const{
  if(flies(t))return Free;
  if(!placed&&edited(x,y))return Build;
  bool landOK=placed?shoreDistance(x,y)>.12f&&land(x,y)>.16f:suitable(t,x,y);
  const float depth=thirst::limitDepth(t,sizeOf(t));
  if(!landOK&&!(thirst::wader(t)&&land(x,y)>.13f&&waterDepth(x,y)>.01f&&waterDepth(x,y)<=depth))return Shore;
  if(swims(t))return Free;
  if((runoff::gridArea.overlaps(x,y,0)||regions::near(x,y)||runoff::flood::used)&&waterDepth(x,y)>depth)return Water;
  if(const int by=stride?solid::refuses(from.x,from.y,x,y,z,w,!over,!rushed()):solid::hits(x,y,z,w,0))return Solid+by;
  const float rise=.31f+stride*((t==8||t==20||t==118)?1.8f:.95f);
  if(!placed){
   if(!careful)return Free;
   if(used&&(edited(x+w,y)||edited(x-w,y)||edited(x,y+w)||edited(x,y-w)))return Build;
  }else if(built(x,y)||(careful&&w&&(built(x+w,y)||built(x-w,y)||built(x,y+w)||built(x,y-w)))){
   // A modified column can contain a floor, wall or air. Match the
   // clearance used for placement, including the edges of the body.
   const float room=t==13||t==14?4.1f:mx(1,1.6f*sizeOf(t));
   const float floor=footing(x,y,z+mn(.6f,rise));
   // Down off a porch or a step is always open. The height a stride climbs
   // shrinks with the stride, and whoever ran up must get down at a walk.
   if(floor-z>rise||z-floor>mx(rise,.62f)||ceiling(x,y,floor)-floor<room)return Build;
   auto clear=[&](double a,double b){
    float h=footing(a,b,floor+.38f);
    return ab(h-floor)<=.38f&&ceiling(a,b,h)-h>=room;
   };
   return !w||(clear(x+w,y)&&clear(x-w,y)&&clear(x,y+w)&&clear(x,y-w))?Free:Build;
  }
  return !careful||ab(height(x,y)-z)<rise?Free:Slope;
 }
};
// The way out of a place that holds an animal. It stands where no step is
// allowed, such as the shallows of a river, a wall or the inside of a trunk,
// or it has wanted to leave for a while and got nowhere, whatever the reason.
// Look all around for the nearest ground that fits it, reached on a line that
// no wall crosses. What holds it now may be crossed, so there is always a way
// out of anything but a closed pen.
struct Passage{
 const Footpath &steps;
 int held;
 float z;
 Passage(const Footpath &s,const Agent &o):steps(s),z(s.height(o.x,o.y)){held=s.refusal(o.x,o.y,z,0,0,true);}
 // From one point to the next, `gone` metres from where it was held.
 bool open(double x,double y,float stride,float gone){
  const int by=steps.refusal(x,y,z,stride,0,true);
  if(by&&by!=held&&!(held==Shore&&by==Water)&&!(held==Water&&by==Shore))return false;
  if(by&&(by==Build||by>=Solid)&&gone>3)return false;
  z=steps.height(x,y);
  return true;
 }
};
bool findWay(Agent &o,int t,float k,Footpath steps){
 const float w=mn(.53f,.31f*k),toward=angleOf(o.gy-o.y,o.gx-o.x);
 const Footpath wild(t,o,false,true);
 float best=1e9f;
 for(int j=0;j<16;j++){
  const int side=j&1?-(j+1)/2:j/2;
  const float a=toward+side*PI/8,dx=cos1(a),dy=sin1(a),bend=.35f*ab(float(side));
  Passage way(steps,o);
  for(float d=.25f;d<=12&&d+bend<best;d+=.25f){
   const double x=o.x+d*dx,y=o.y+d*dy;
   if(!way.open(x,y,.25f,d))break;
   if(d<1)continue;
   const float z=way.z;
   const bool clear=wild.legal(x,y,wild.height(x,y),0,w,true);
   if(!clear&&!steps.legal(x,y,z,0,w,true))continue;
   // Open ground first. A floor among buildings will do.
   const float cost=d+bend+(clear?0:3);
   if(cost<best){best=cost;o.outX=x;o.outY=y;}
   if(clear)break;
  }
 }
 return best<1e8f;
}
// How long it may want to go somewhere without getting there.
float patience(const Agent &o){
 return (o.panic>T?.5f:1.6f)+.5f/mx(.02f,o.desire*(1-o.limp));
}
// Read the completed spatial snapshot, never the half-integrated herd.
// Share penetration in inverse proportion to mass. A larger animal
// continues forward while its lighter neighbour yields on the same tick.
void neighbours(Agent &o,float k,float step,float &heading,float &pushX,float &pushY){
 auto &idx=data[1-bank];
 float fx=cos1(heading),fy=sin1(heading),bias=0;
 int col=int(fl(o.x/9)),row=int(fl(o.y/9));
 for(int i=col-1;i<=col+1;i++)for(int j=row-1;j<=row+1;j++){
  int ptr=idx.head[seed(i,j)&1023];
  while(ptr){
   const Peer &p=idx.row[ptr-1];ptr=p.next;
   if(p.id==o.id||int(fl(p.x/9))!=i||int(fl(p.y/9))!=j)continue;
   float x=p.x-o.x,y=p.y-o.y,d2=x*x+y*y;
   if(d2>25||flies(p.t)||swims(p.t)||p.action==Recover)continue;
   float radius=mn(2.6f,.19f+.43f*(k+p.k)),d=root(mx(.00001f,d2));
   float weight=p.k*p.k*p.k,share=weight/(weight+k*k*k+.00001f);
   float closing=((o.speed*cos1(o.yaw)-p.dx)*x+(o.speed*sin1(o.yaw)-p.dy)*y)/d;
   float overlap=radius-d+step*mx(0,closing);
   if(overlap>0){
    float push=share*mn(step*8,mn(step*mn(7,mx(0,closing)),overlap)+mx(0,radius-d)*mn(1,step*10));
    pushX-=x*push/d;pushY-=y*push/d;
   }
   if(o.action==Chase&&o.quarry==p.id)continue;
   // Predict crossing traffic. On a direct encounter both keep right.
   float ahead=x*fx+y*fy,reach=radius+.6f+mn(2.8f,o.speed*.51f);
   if(ahead<=0||ahead>=reach)continue;
   float lead=mn(.43f,ahead/mx(1,o.speed-p.dx*fx-p.dy*fy));
   float side=(y+lead*p.dy)*fx-(x+lead*p.dx)*fy;
   bias+=(side<-.08f?1:-1)*sm(radius+.44f,.02f,ab(side))*sm(reach,radius*.64f,ahead)*(.55f+.72f*share);
  }
 }
 heading+=limit(bias,1.08f);
}
float steer(Agent &o,int t,float k,float a,float z,bool close,Footpath steps){
 float w=mn(.53f,.31f*k);
 const bool fleeing=o.action==Flee&&!flies(t)&&!swims(t);
 float probe=mn(1.65f,.46f+.23f*o.speed);
 if(fleeing)probe=mx(1.2f,probe);
 o.blocked=false;
 int tight=-1;
 auto pressed=[&]{
  if(tight<0)tight=!steps.legal(o.x,o.y,z,0,w,close);
  return tight>0;
 };
 auto path=[&](float heading){
  float dx=cos1(heading),dy=sin1(heading);
  // Testing only the distant end of a heading can skip the near rim
  // of a rock. After contact, check that the very first step also fits.
  // Something that landed against the animal already breaks that rule,
  // so then only its centre has to stay clear.
  if(o.stuck>0&&!steps.legal(o.x+.025f*dx,o.y+.025f*dy,z,.025f,pressed()?0:w,close))return false;
  if(probe>.78f&&!steps.legal(o.x+.54f*dx,o.y+.54f*dy,z,.54f,w,close))return false;
  return steps.legal(o.x+probe*dx,o.y+probe*dy,z,probe,w,close);
 };
 // Finish the turn past a barrier before aiming back at the escape
 // route. Test the committed bearing again in case something moved.
 const bool seeking=o.action==SeekWater||o.foodVisit,steady=fleeing||seeking||bouts::calm(o)&&!flies(t)&&!swims(t);
 if(seeking)probe=mn(probe,mx(.13f,dist(o.gx-o.x,o.gy-o.y)));
 if(steady&&T<o.detourUntil&&path(o.look))return o.look;
 if(path(a))return a;
 // Stay on the same side of an obstruction until the direct line opens.
 if(T>=o.avoid){o.steer=rand1(o.id+501)<.5f?-1:1;o.avoid=T+1.5f;}
 // Include the direction directly behind a trapped animal. In a
 // narrow opening a short legal step can expose a longer route.
 for(int pass=0;pass<(fleeing?2:1);pass++){
  if(pass){
   // Every way out is closed. Go over the dead before circling them.
   if(nRemains&&!steps.over){
    steps.over=true;
    if(path(a)){o.overUntil=T+1.4f;return a;}
    steps.over=false;
   }
   probe=.24f;
  }
  for(int j=pass?0:1;j<=6;j++)for(int dir=1;dir>=-1;dir-=2){
   float angle=a+dir*o.steer*j*(PI/6);
   if(path(angle)){
    o.steer*=dir;
    if(steady)o.detourUntil=T+(pass?.27f:.86f);
    return angle;
   }
   if(!j||j==6)break;
  }
 }
 // A target relative to current yaw would move every decision and
 // cause continuous rotation. Wait in place, then probe again.
 o.blocked=true;o.turn=o.speed=o.stuck=0;
 if(nRemains)o.overUntil=T+1.4f;
 o.next=T+.18f;
 return o.yaw;
}
#include "away.h"
// One bird on the wing. It steers along its path with the turns and climbs a
// body can make, and settles where the path ends.
void fly(Agent &o,int t,float k,float dt){
 const auto &c=skyway::course;const auto &w=all[t].wings;
 const bool flushed=T<o.flushUntil;
 // The land in front is looked up once, however many steps follow.
 const float over=flushed?6.f:mn(.5f*c.low,c.z-c.homeZ),here=skyway::surface(o.x,o.y);
 float tops[3]={};
 if(c.up||flushed)for(int i=0;i<3;i++){
  const float run=.7f*(i+1)*mx(3,o.speed);
  tops[i]=skyway::surface(o.x+run*cos1(o.yaw),o.y+run*sin1(o.yaw))+over;
 }
 for(float left=mn(dt,.24f);left>.00001f;){
  const float step=mn(left,.05f);left-=step;
  const float alt=elevation(o.x,o.y)+o.loft;
  double gx=c.x+.8f*c.vx,gy=c.y+.8f*c.vy;float gz=c.z+.8f*c.vz;
  if(flushed){gx=o.x+30*o.dx;gy=o.y+30*o.dy;gz=here+mn(14,.6f*w.high);}
  float dx=gx-o.x,dy=gy-o.y,d=dist(dx,dy);
  const bool down=!c.up&&!flushed;float steep=0;
  const float slow=mx(.7f,.55f*w.pace);
  float want=flushed?1.25f*w.pace:down?mn(w.pace,1.6f*d+.4f):mx(slow,mn(1.6f*w.pace,dist(c.vx,c.vy)+.55f*(dist(c.x-o.x,c.y-o.y)-1)));
  if(down)gz=c.homeZ+mn(mx(0,alt-c.homeZ),.38f*mx(0,d-.5f));
  else{
   // Look ahead for the hill, not only at the ground below. One that comes
   // faster than it can climb makes it slow down and work harder.
   gz=mx(gz,here+over);
   for(int i=0;i<3;i++){gz=mx(gz,tops[i]);steep=mx(steep,(tops[i]-alt)/(.7f*(i+1)));}
   if(steep>4)want=mn(want,mx(3,.45f*w.pace));
  }
  const float agile=mx(1.15f,13/mx(3,o.speed)),target=d>.02f?angleOf(dy,dx):o.yaw;
  const float rate=limit(wrap(target-o.yaw)*2.2f,agile);
  o.turn+=limit(rate-o.turn,5.5f*step*agile);
  o.yaw=wrap(o.yaw+o.turn*step);
  o.speed+=limit(want-o.speed,(down?9.f:5.5f)*step);
  // The last wingbeats of a landing go straight to the perch.
  const float close=down?sm(5,1.5f,d):0,pull=mn(1,o.speed*step/mx(.001f,d));
  o.x+=(1-close)*o.speed*step*cos1(o.yaw)+close*dx*pull;
  o.y+=(1-close)*o.speed*step*sin1(o.yaw)+close*dy*pull;
  const float up=mx(skyway::climb(w)*(flushed?1.5f:1.2f),mn(16,1.3f*steep));
  o.rise+=limit(mx(-1.7f*skyway::sink(w),mn(up,(gz-alt)*1.1f+(down||flushed?0:c.vz)))-o.rise,(flushed||steep>4?20.f:7.f)*step);
  const float floor=elevation(o.x,o.y);
  o.loft=mx(down?0:mn(.05f,o.loft+.02f),alt+o.rise*step-floor);o.floor=floor;
  o.flare+=limit((down?sm(6,1.2f,dist(d,alt-c.homeZ)):0)-o.flare,3*step);
  if(down&&d<.12f&&ab(alt-c.homeZ)<.15f){
   o.aloft=false;o.perched=c.branch;o.x=c.homeX;o.y=c.homeY;
   o.loft=c.branch?mx(0,c.homeZ-elevation(o.x,o.y)):0;
   o.speed=o.rise=o.turn=0;o.action=Rest;o.desire=0;o.gx=o.x;o.gy=o.y;o.until=T+4+3*rand1(o.id+61);o.next=T+.5f;
   break;
  }
  const float odd=TAU*rand1(o.id+4);
  float effort=1;
  if(w.style==lives::Wings::soar){
   // Beats up from the trees, then holds its wings still, with a few beats
   // now and then. Close to the ground there is no air to hang on.
   effort=o.loft<22&&o.rise>.3f||flushed||o.flare>.3f?1:.8f*sm(.86f,.95f,sin1(T*.45f+odd));
  }else if(o.flare<.3f&&!flushed){
   effort=o.rise<-1.2f?.12f:w.style==lives::Wings::cloud?.5f+.5f*sm(-.5f,.1f,sin1(T*4.1f+odd)):
    o.rise<1&&sin1(T*1.1f+odd)>.55f?.25f:1;
  }
  o.effort+=mn(1,5*step)*(effort-o.effort);
  o.phase+=step*TAU*avian::rate(t)*(.45f+.55f*o.effort)*(1+.25f*mx(o.flare,sm(1,4,o.rise)));
 }
 if(o.phase>4096)o.phase-=TAU*600;
}
// Put a bird on its path, wherever that is by now.
void board(Agent &o,float height){
 const auto &c=skyway::course;
 o.aloft=c.up;o.perched=!c.up&&c.branch;o.loft=c.up||c.branch?height:0;o.floor=elevation(o.x,o.y);o.rise=c.vz;
 o.speed=c.up?dist(c.vx,c.vy):0;o.spread=c.up;o.effort=c.up;o.turn=o.flare=0;
 o.action=c.up?Travel:Rest;o.desire=0;o.until=T+3*rand1(o.id+61);
}
// One that was out of sight for a while is further along, and hungrier.
void rejoin(Agent &o,int t,float yaw,float height){
 const auto &c=skyway::course;
 // It used the water it comes down on, and the water and food it knows of.
 if(away::waterThere(o)||!flies(t)&&waterDepth(c.homeX,c.homeY)>.04f)o.drank=true;
 if(away::foodThere(o,t))o.ate=true;
 away::unseenNeeds(o,t,T-o.stamp);
 o.x=o.gx=c.x;o.y=o.gy=c.y;o.yaw=o.look=yaw;o.flushUntil=0;o.next=T;o.debt=0;
 board(o,height);o.stamp=T;
}
// Birds between two flights keep to their branch or walk about. Returns true
// while the sky, or the perch, decides for them.
bool airborne(Agent &o,int t,float k,float dt){
 const auto &c=skyway::course;
 if(!c.has)return false;
 if(o.aloft&&o.action==Flee&&T>=o.flushUntil){
  // Hit or scared on the wing, it breaks away too.
  const float a=angleOf(o.gy-o.y,o.gx-o.x);
  o.dx=cos1(a);o.dy=sin1(a);o.flushUntil=T+2.5f+2*rand1(o.id+31);o.panic=0;
 }
 if(!o.aloft){
  // On a branch it lets people come closer than on the ground.
  if(o.perched&&encounter::walking&&T>=o.flushUntil){
   const float dx=encounter::px-o.x,dy=encounter::py-o.y,dz=elevation(o.x,o.y)+o.loft-encounter::pz;
   if(sq(dx)+sq(dy)+sq(dz)<sq(6*(1-.85f*ease(o,t)))){o.action=Flee;o.gx=o.x-dx;o.gy=o.y-dy;}
  }
  if(o.action==Flee&&T>=o.flushUntil){
   // Up and away from whatever it was, and then back to its rounds.
   const float a=angleOf(o.gy-o.y,o.gx-o.x);
   o.dx=cos1(a);o.dy=sin1(a);o.flushUntil=T+4.5f+2*rand1(o.id+31);o.aloft=true;o.rise=2;
  }else if(c.up&&!o.foodVisit&&!o.feeding&&o.action!=Drink&&o.action!=SeekWater&&o.shock<T){
   o.aloft=true;o.rise=1;
  }
  if(o.aloft){o.perched=false;o.deep=0;o.loft=mx(o.loft,waterDepth(o.x,o.y));o.action=Travel;o.speed=mx(o.speed,1.2f);o.effort=1;o.panic=0;}
 }
 if(o.perched&&(!c.branch||T>o.until&&(hungry(o)||dry(o))&&c.homeZ-elevation(o.x,o.y)>0&&!params[134]))o.perched=false;
 if(o.aloft){o.action=T<o.flushUntil?Flee:Travel;fly(o,t,k,dt);}
 else if(!o.perched)return false;
 else{
  o.x=c.homeX;o.y=c.homeY;o.loft=mx(0,c.homeZ-elevation(o.x,o.y));
  if(o.action==Flee)o.action=Rest;
  o.speed=0;o.turn=0;o.rise=0;o.phase+=dt;
 }
 const float glance=limit(.2f*sin1(T*.9f+o.id%97)+.2f*o.turn,.3f);
 o.gaze+=mn(1,dt*6)*(glance-o.gaze);
 o.gait+=mn(1,5*dt)*(float(o.aloft)-o.gait);
 o.rest+=mn(1,2*dt)*(float(o.perched)-o.rest);o.eat+=mn(1,5*dt)*(0-o.eat);
 o.stamina=sat(o.stamina+.13f*dt);
 o.debt+=dt;if(o.debt>=1){away::unseenNeeds(o,t,o.debt);o.debt=0;}
 o.stamp=T;
 return true;
}
// How fast most of this animal moves about its own middle, in metres a second,
// for the shared rule in notice.h. Measured on the drawn bodies: breathing and
// looking about, the legs in a walk or a run, and the tip of a beating wing.
float stir(const Agent &o,int t,float k){
 const float wing=avian::lookOf(t)>=0?k*o.spread*(1.5f+4.4f*avian::rate(t)*o.effort):flies(t)&&o.loft>.02f?k*(k<.35f?17:6):0;
 return mx(mx(.3f*k,mn(2*o.speed,2+.6f*o.speed)),wing);
}
// May it finish this moment later? Whatever just happened to it comes first.
bool waits(const Agent &o,U key,int t,float k){
 if(params[127]||o.id!=key||T<o.stamp||o.impacts<0||o.shock>T||o.airZ>0||weather::blowing())return false;
 const float d=notice::distance(o.x,o.y,Z-h+o.loft);
 if(encounter::walking&&sq(o.x-encounter::px)+sq(o.y-encounter::py)<sq(notice::close))return false;
 const float wait=notice::wait(stir(o,t,k),d);
 return wait>0&&!notice::due(key,T-o.stamp,wait);
}
// What the others see of it, and the numbers for the performance panel.
void report(const Agent &o,U group,int t,float k){
 // Keep the existing 13-counter wire layout for the performance panel.
 if(o.action>=Sniff&&o.action<=Feed)social::signals[o.action-Sniff]++;
 activity[o.action==Feed?Eat:o.action==Sniff?Investigate:o.action>=Charge?Watch:o.action]++;
 data[bank].add(o,group,t,k);
}
Agent &advance(Agent &o,U key,int t,Site home,float k,float x,float y,float yaw,const Routine &r,bool young,bool close,float height,bool visitor=false){
 if(!visitor&&waits(o,key,t,k)){report(o,home.id,t,k);return o;}
 float dt=T-o.stamp;
 bool fresh=o.id!=key||dt<0||dt>3;
 bool wing=flies(t),water=swims(t);
 Footpath steps(t,o,visitor,fresh);
 if(!fresh&&!wing&&!water)steps.clamber(o,mn(.53f,.31f*k));
 if(fresh){
  // Route seeds can sit on the edge of a wall. Find a full footprint
  // before the first presentation, not just an open centre point.
  if(!water&&!wing){
   float w=mn(.53f,k*.31f);
   auto space=[&](double u,double v){return steps.legal(u,v,steps.height(u,v),0,w,true);};
   if(!space(x,y))for(int j=1;j<=40;j++){
    float a=j*2.39996f+rand1(key)*TAU,b=.21f+.13f*j;
    float u=x+cos1(a)*b,v=y+sin1(a)*b;
    if(space(u,v)){x=u;y=v;break;}
   }
  }
  o={};o.impacts=damage::count;o.thirst=.16f*rand1((key+700)^populationSeed);o.condition=.22f*rand1(key+1267);o.search=T;
  o.type=short(t);o.hunger=motives::firstHunger(key,t,populationSeed);
  o.drinkAt=T+4+540*rand1((key+233)^populationSeed);o.eatAt=T+4+240*rand1((key+967)^populationSeed);
  // A hunter's first meal is a kill. It waits for a real appetite.
  if(hunting(t))o.eatAt=1e9f;
  o.winded=T+5+75*rand1(key+1553);
  o.id=key;o.x=x;o.y=y;o.yaw=o.look=yaw;o.phase=rand1(key)*TAU;
  o.gx=x;o.gy=y;o.stamp=T;o.stamina=1;o.loft=height;o.rest=r.rest;o.eat=r.eat;
  o.next=T+.24f*random(o);o.action=r.action;
  if(thirst::terrestrial(t)&&o.action==Eat)o.action=Rest;
  o.waterRange=o.foodRange=-1;o.bearing=yaw;
  if(wing){
   o.next=T;o.loft=0;
   if(r.rest<.6f&&height>.6f){
    o.loft=height;o.speed=k>.35f?3.3f:1.05f;
   }
   if(skyway::course.has)board(o,height);
  }
  // Allow time for the full local neighbourhood to enter the index.
 }else if(dt>.00001f&&airborne(o,t,k,dt)){
 }else if(dt>.00001f){
  if(o.shock>T){
   float kick=mn(dt,.06f)*(o.shock-T)*13/mx(.65f,k);
   double a=o.x+kick*o.dx,b=o.y+kick*o.dy;
   if(steps.legal(a,b,steps.height(o.x,o.y),kick,mn(.53f,.31f*k),true)){o.x=a;o.y=b;}
  }
  bool think=T>=o.next;
  if(wing&&encounter::walking&&o.loft<1&&o.action!=Flee&&
     dist(o.x-encounter::px,o.y-encounter::py)<3.2f*(1-.75f*ease(o,t)))think=true;
  if(think&&(o.chargeUntil<=T||o.deep>0||(!water&&waterDepth(o.x,o.y)>thirst::limitDepth(t,k))||thirst::hazard(o.x,o.y)>-9))chooseGoal(o,t,home,k,x,y,r,young,close);
  float dx=o.gx-o.x,dy=o.gy-o.y,d=dist(dx,dy);
  bool out=false;
  if(!water&&!wing){
   if(o.desire<=0||o.action==SwimOut||o.airZ>0||o.outUntil-T>30)o.outUntil=0;
   else if(o.outUntil<=T&&T>=o.outCheck&&d>.4f&&(T-o.heldSince>patience(o)||
      think&&steps.refusal(o.x,o.y,steps.height(o.x,o.y),0,0,true))){
    o.outCheck=T+1.2f+.5f*rand1(key+61);
    if(findWay(o,t,k,steps))o.outUntil=T+3+dist(o.outX-o.x,o.outY-o.y)/mx(.05f,.35f*o.desire*(1-o.limp));
   }
   out=o.outUntil>T;
   if(out){
    dx=o.outX-o.x;dy=o.outY-o.y;d=dist(dx,dy);
    if(d<.2f){out=false;o.outUntil=0;o.next=T;dx=o.gx-o.x;dy=o.gy-o.y;d=dist(dx,dy);}
   }
  }
  bool walk=o.desire>0&&d>.09f;
  float w=mn(.53f,.31f*k);
  bool careful=close&&!wing&&!water&&o.action!=SwimOut;
  float z=!wing&&!water&&(walk||o.speed>.001f)?steps.height(o.x,o.y):0;
  float target=walk?angleOf(dy,dx):o.action==Watch||o.action==Investigate||o.action>=Sniff?o.look:o.yaw;
  double startX=o.x,startY=o.y;
  float pushX=0,pushY=0;
  if(careful&&!out&&o.airZ<.32f){
   // Only a walker turns to pass a neighbour. One that stands or lies would
   // turn on the spot for as long as somebody is in front of it.
   float past=target;
   neighbours(o,k,mn(dt,.12f),past,pushX,pushY);
   if(walk)target=past;
   if(pushX||pushY){
    float floor=steps.height(o.x,o.y),length=dist(pushX,pushY),gain=mn(1,.25f/mx(.001f,length));
    double u=o.x+pushX*gain,v=o.y+pushY*gain;
    if(steps.legal(u,v,floor,length*gain,w,true)){o.x=u;o.y=v;}
   }
  }
  if(out){o.blocked=false;o.stuck=0;o.look=target;}
  else if(walk){
   if(think||o.stuck>.08f){
    o.look=o.action==SwimOut?target:steer(o,t,k,target,z,close,steps);
    if(o.stuck>.44f){o.next=T;o.until=0;o.stuck=0;}
   }
   target=o.look;
   if(o.blocked&&o.action!=SwimOut)walk=false;
  }
  // Integrate in short steps even after a slow frame. Turn in place before
  // taking off, bank into a curve at speed and brake before the destination.
  float step=mn(.24f,dt),remain=step,travel=0;
  // Hurried from God mode, it does all of this that many times as fast.
  const float hurry=gaits::hurry(t),fastest=gaits::rated(t)?1.07f*burst(t,k):1e6f;
  bool sprint=(o.action==SeekWater||o.action==Roam&&o.foodVisit)&&o.desire>2.2f;
  bool fast=sprint||o.action==Flee||o.action==Chase||o.action==Charge||o.action==Rival;
  float turnRate=(fast?5.4f:3.1f)/(mn(1.65f,mx(.65f,k))*.62f+.38f);
  // In no hurry it comes round slowly.
  if(!wing&&!water&&!out&&o.stuck<=0&&bouts::calm(o))turnRate*=.5f;
  if(wing)turnRate=o.loft>.68f?(fast?2.6f:1.47f):turnRate*1.38f;
  if(hurry>1)turnRate*=mn(4,hurry);
  while(remain>.00001f){
   float slice=mn(remain,.032f);remain-=slice;
   float delta=wrap(target-o.yaw);
   float rate=limit(delta*6.5f,turnRate/(1+.064f*o.speed));
   o.turn+=limit(rate-o.turn,(fast?29:17)*slice);
   o.yaw=wrap(o.yaw+o.turn*slice);
   if(o.action==Flee){
    float cap=burst(t,k)*(.93f+.14f*rand1(o.id+41));
    if(o.panic>T)o.desire=cap*(.72f+.28f*sat(o.panic-T));
    else o.desire=mn(cap,o.desire);
   }
   // Brake towards a stationary waypoint. A moving quarry still
   // needs a final bound to close the gap before it accelerates.
   // The faster the hunter, the farther out it may still be at full speed.
   const float bound=gaits::rated(t)?mx(1,burst(t,k)*burst(t,k)/52):1;
   float arrival=o.action==Chase?d+1.8f*bound:d;
   float cruise=walk?hurry*mn(mn(fastest,o.desire)*(1-o.limp)*(1-.23f*o.condition),root(mx(0,9.5f*(arrival-.05f))))*mx(out?.35f:0,sm(1.46f,.22f,ab(delta))):0;
   // Bank through turns. Even the approach to a stop is a moving descent.
   if(wing&&o.loft>.015f&&o.action!=SeekWater&&!o.foodVisit)cruise=mx(cruise,(k>.35f?1.86f:.69f)*sm(0,.58f,o.loft));
   const float push=mx(1,hurry*hurry)*slice;
   o.speed+=mx(-mx(10,1.1f*fastest*(fastest<1e5f))*push,mn(cruise-o.speed,(o.action==Flee?mx(7.4f,.9f*burst(t,k)):fast?10:3.4f)*push));
   float stride=o.speed*slice;
   if(hurry>1&&walk)stride=mn(stride,mx(.02f,d));
   if(stride<.00001f)continue;
   double u=o.x+stride*cos1(o.yaw),v=o.y+stride*sin1(o.yaw);
   if(out){
    // Straight along the way it found, still turning into it.
    u=o.x+stride*cos1(target);v=o.y+stride*sin1(target);
    if(!Passage(steps,o).open(u,v,travel+stride,0)){o.outUntil=0;o.speed=0;o.next=T;break;}
   }else if(o.action==SwimOut?(!thirst::accessible(u,v,k)||terrainZ(u,v)>freeSurface(o.x,o.y)+.75f):!steps.legal(u,v,z,travel+stride,w,careful)){
    // If a newly built wall intersects the outer footprint, permit
    // small steps out of it while still rejecting a blocked centre.
    if(careful&&!steps.legal(o.x,o.y,z,travel,w,true)&&steps.legal(u,v,z,travel+stride,0,true)){
     o.x=u;o.y=v;travel+=stride;d=mx(0,d-stride);continue;
    }
    o.speed=0;o.stuck+=step;o.next=T;break;
   }
   o.x=u;o.y=v;travel+=stride;d=mx(0,d-stride);o.stuck=0;
  }
  if(!water&&!wing&&o.airZ<.3f&&encounter::walking&&ab(o.x-encounter::px)<4&&ab(o.y-encounter::py)<4){
   V n=encounter::contact(o.x,o.y,o.yaw,k,encounter::px,encounter::py,encounter::dx,encounter::dy,encounter::elapsed);
   if(n.z>0){
    float ground=steps.height(o.x,o.y);double u=o.x+n.x,v=o.y+n.y;
    if(ab(ground-encounter::pz)<.62f&&steps.legal(u,v,ground,n.z,w,true)){
     o.x=u;o.y=v;travel+=n.z;
    }
   }
  }
  o.stamp=T;
  if(pushX||pushY)travel=dist(o.x-startX,o.y-startY);
  float locomotion=sm(.035f,mx(.19f,.84f*k),travel/step);
  o.gait+=mn(1,step*10)*(locomotion-o.gait);
  o.stamina=sat(o.stamina+step*(fast&&o.speed>1?-.72f/endurance(t,o.action):.13f));
  float rest=o.action==Rest||o.action==Cover&&!walk?1:0;
  float nose=(o.action==Eat?1:o.action==Investigate?.63f:o.action==Stalk?.58f:0);
  bool sip=o.action==Drink&&o.loft<.025f&&o.gait<.15f&&ab(wrap(o.toward-o.yaw))<.39f;
  if(sip){
   nose=.964f+.036f*sin1(T*5.3f+o.phase);
   // Whoever is hunted looks up between two draughts.
   const float turn=T*.23f+rand1(key+367);
   if(!hunting(t)&&turn-fl(turn)>.84f)nose=.1f;
  }
  if(o.action==Feed)nose=.88f+.12f*sin1(5.8f*T);
  if(o.action==Sniff)nose=walk?.17f:.48f+.19f*sin1(7.5f*T);
  if(o.action==Rival)nose=.46f+.21f*sin1(6*T);
  bool bite=o.action==Sniff&&!walk&&smellsFood[t]&&dist(X-grove::pilot[1]-o.x,Y-grove::pilot[2]-o.y)<1.1f+1.4f*k;
  bool eating=o.action==Eat&&(!wing||o.loft<.025f)&&
   (water?o.waterRange==0:!wing||o.diet&&dist(o.x-o.foodX,o.y-o.foodY)<k+1);
  if(wing&&o.loft>.025f)nose=rest=0;
  if(o.action!=Eat)o.carrion=0;
  if(o.carrion)for(int i=0;i<nRemains;i++)if(remains[i].id==o.carrion)
   devour(o.carrion,mouthful*step*k*k*k/(1.5f*remains[i].k*remains[i].k*remains[i].k));
  if(bite||o.action==Feed||eating)o.lastBite=T+1;
  if(sip&&o.eat>.76f)o.lastSip=T+1;
  // Batch the slow drain. Added per frame it would round away.
  o.debt+=step;
  const float spent=o.debt>=1?o.debt:0;
  if(spent)o.debt=0;
  o.hunger=sat(o.hunger+(bite?-.29f*step:o.action==Feed?-mn(.09f*step,social::meal.left):eating?-(o.carrion?mouthful:o.feeding?bouts::meal:bouts::nibble)*step:0));
  // What it eats is gone from the ground.
  if(eating&&!o.carrion&&all[t].menu&1&&thirst::herbivore(t)&&(!o.feeding||o.diet==1)){
   if(o.feeding)grazing::bite(o.foodX,o.foodY,grazing::rate(k,true)*step);
   else grazing::bite(o.x,o.y,grazing::rate(k,false)*step);
  }
  if(spent&&!(bite||eating||o.action==Feed)){
   const float next=motives::hungrier(o.hunger,o.id,t,spent,o.ate);
   // Its mother's milk carries a young hunter from one kill to the next.
   o.hunger=young&&hunting(t)?mn(next,mx(o.hunger,.49f)):next;
  }
  if(o.action==Feed)social::meal.left=mx(0,social::meal.left-.09f*step);
  // A plant eater that leaves the patch full is done for now.
  if(eating&&o.feeding&&o.hunger<.06f&&T>=o.denUntil)o.fedUp=true;
  if(eating||bite||o.action==Feed)o.ate=true;
  if(sip&&o.eat>.76f){o.sips=mx(0,o.sips-step);o.drank=true;if(!o.sips)quenched(o);}
  if(water&&o.waterRange==0){
   o.thirst=sat(o.thirst-step*.16f);o.lastSip=T+1;
  }
  else{
   o.thirst=sat(o.thirst+(sip&&o.eat>.76f?-bouts::gulp*step:o.drank?spent*thirstRate*drives::parching(t)*(1+.5f*o.gait):0));
   // Chronic unmet needs affect condition, not a single missed meal.
   bool strained=o.thirst>.95f||o.hunger>.98f;
   o.condition=sat(o.condition+step*(strained?.011f:-.042f));
  }
  o.rest+=mn(1,step*(rest?1.28f:3.65f))*(rest-o.rest);
  o.eat+=mn(1,step*(nose?2.35f:5.8f))*(nose-o.eat);
  float glance=limit(o.turn*.065f+.152f*(1-o.gait)*sin1(T*.55f+rand1(key)*TAU),.245f);
  o.gaze+=mn(1,step*6)*(glance-o.gaze);
  if(wing&&avian::lookOf(t)>=0)o.phase+=o.loft>.02f?step*TAU*avian::rate(t):travel*2.18f/mx(.24f,k);
  else if(wing||water)o.phase+=step*(.82f+.38f*o.gait);
  else o.phase+=mn(step*5.5f,travel*2.18f/mx(.24f,k));
  if(wing){
   // A routine's rest/forage blend shouldn't make an airborne bird
   // bob up and down. Hold a cruising height until landing.
   float cruise=k>.35f?3.25f:1.12f;
   // Between two flights a bird hops to what is near and flutters to the rest.
   if(skyway::course.has)cruise=o.loft<.02f&&d<1.7f?0:mn(cruise,.3f+.4f*d);
   float alt=o.action==SwimOut?cruise:walk?cruise*(.94f+.12f*rand1(key+19))+.08f*sin1(o.phase*.67f):0;
   if(o.action==Flee&&walk)alt=mx(alt,1.81f+1.85f*k);
   if((o.action==SeekWater||o.foodVisit)&&d<cruise)alt=mn(alt,d);
   if(!walk&&o.loft>.02f&&waterDepth(o.x,o.y)>.04f){alt=1.1f;o.until=T;o.next=T;}
   o.loft+=limit(alt-o.loft,step*(k>.35f?3.25f:1.55f));
   if(o.loft<.001f)o.loft=0;
   o.effort=1;o.rise=o.flare=0;
  }
 }
 // Wind and currents carry it as they carry everybody. In the air there is
 // little to hold on to.
 if(!water&&(weather::blowing()||o.airZ>0||o.deep>.05f)&&!fresh&&dt>0){
  const float age=mn(.2f,dt),up=o.loft+o.airZ;
  const V go=flow::drift(flow::at(o.x,o.y,terrainZ(o.x,o.y)+up,.9f*k),weightOf(t,k),up>0?.12f:.6f);
  const double a=o.x+go.x*age,b=o.y+go.y*age;
  if((go.x||go.y)&&(o.airZ>2||o.deep>.05f&&waterDepth(a,b)>.05f||!modified(fl(a),fl(b))&&shoreDistance(a,b)>-.5f)&&
     (up>.5f||!solid::refuses(o.x,o.y,a,b,steps.height(o.x,o.y),mn(.53f,.31f*k),false))){o.x=a;o.y=b;}
  o.airV+=age*(go.z-9.81f-1.3f*o.airV);
  o.airZ=mx(0,o.airZ+age*o.airV);
  if(o.airZ<=0)o.airV=0;
 }
 if(skyway::course.has&&!fresh)o.spread+=limit(float(o.aloft||!o.perched&&o.loft>.03f)-o.spread,5*mx(0,dt));
 o.size=k;
 const bool left=fresh||sq(o.x-o.stoodX)+sq(o.y-o.stoodY)>.16f;
 if(left){o.stoodX=o.x;o.stoodY=o.y;o.stoodSince=T;}
 if(left||o.desire<=0||dist(o.gx-o.x,o.gy-o.y)<.4f)o.heldSince=T;
 report(o,home.id,t,k);
 return o;
}
// A solo spawn uses the same index, terrain steering and appetite as
// a wild territory. Read back the last complete pose before publishing
// the temporary rig. Shared rooms keep their deterministic paths.
struct Guest{U id;int t;double x,y;float yaw,k;};
Guest guests[48];int nGuests;
double guestPose[9];
API(wildGuest) double* guest(U id,int t,double x,double y,float yaw,float k){
 if(!id||t<0||t>=N||!thirst::terrestrial(t)||nGuests>=48||bonds::unavailable(id))return nullptr;
 auto &o=find(id);
 bool live=o.id==id&&ab(T-o.stamp)<.55f;
 if(live){
  x=o.x;y=o.y;yaw=o.yaw;
 }
 guests[nGuests++]={id,t,x,y,yaw,k};
 guestPose[0]=x;guestPose[1]=y;guestPose[2]=yaw;
 guestPose[3]=live?o.phase:0;guestPose[4]=live?o.gait:0;
 guestPose[5]=live?o.eat:0;guestPose[6]=live&&o.action==Drink;
 guestPose[7]=live?o.hunger:0;guestPose[8]=live?o.thirst:0;
 return guestPose;
}
void advanceGuests(){
 if(!params[127])for(int i=0;i<nGuests;i++){
  auto &p=guests[i];
  if(bonds::unavailable(p.id))continue;
  auto &o=find(p.id);
  Site site={float(p.x),float(p.y),hash(p.t+213)};
  Routine r={{site.x,site.y,0},0,0,0,p.yaw,Roam};
  float age=succession::phase(regions::day,all[p.t].lifeYears*succession::year)+rand1(p.id^populationSeed);
  age-=fl(age);
  if(away::returning(o,p.id)&&!away::resume(o,p.t,p.k,r,p.x,p.y,p.yaw,0,true))o.stamp=T-4;
  const bool young=sexes::of(p.id,p.t,p.k).young();
  advance(o,p.id,p.t,site,p.k,p.x,p.y,p.yaw,r,young,true,0,true);
  o.cycle=age;o.young=young;
 }
 nGuests=0;
}
// A log hits the last simulated animal, including off-camera bodies.
// Return the distance actually accepted so a wall can stop both bodies.
API(pushWild) float pushWild(int index,U key,float nx,float ny,float distance,float speed){
 if(index<0||index>=bonds::nWild||distance<=0||distance>.31f)return 0;
 auto &r=bonds::wild[index];if(r.id!=key||swims(r.type)||bonds::unavailable(key))return 0;
 auto &o=find(key);
 if(o.id!=key||ab(T-o.stamp)>.35f||o.airZ+o.loft>.45f)return 0;
 float k=bonds::sizes[index][0],w=mn(.53f,.31f*k);double x=o.x+distance*nx,y=o.y+distance*ny;
 Footpath steps(r.type,o);steps.clamber(o,w);
 if(steps.legal(x,y,steps.height(o.x,o.y),distance,w,true)){
  o.x=x;o.y=y;bonds::trailXY(index,x,y);o.phase+=distance*2.18f/mx(.24f,k);o.gait=mx(o.gait,.42f);
 }else distance=0;
 if(speed>.72f&&o.panic<T)startle(key,o.x-nx,o.y-ny,1,k);
 return distance;
}
// Everything one animal is after, for its card: a header, then a row per
// mission with its weight and place. Mission, weight, x, y, extra.
double agenda[6+5*motives::Kinds];
API(wildMotives) double* wildMotives(U key){
 namespace m=motives;
 auto &o=find(key);
 if(!key||o.id!=key||o.impacts<0||!o.planned||ab(o.stamp-T)>3)return nullptr;
 const int t=o.type;int now=o.action==o.acted?o.drive:-1;
 // At leisure, or moved by something else than a drive: what it does says why.
 if(now<0)switch(o.action){
  case Flee:now=o.want[m::People]>0?m::People:m::Safety;break;
  case Cover:now=o.want[m::Safety]>.5f?m::Safety:m::Shelter;break;
  case Watch:now=o.courtUntil>T?m::Mate:o.rousedUntil>T?m::Defend:o.want[m::Safety]>=.3f?m::Safety:m::Look;break;
  case SeekWater:case Drink:now=m::Water;break;
  case Eat:case Feed:case Stalk:case Chase:now=m::Food;break;
  case Home:now=o.want[m::Rally]>0?m::Rally:m::Shelter;break;
  case Travel:now=o.want[m::Rally]>0?m::Rally:m::Look;break;
  case Charge:now=o.rousedUntil>T?m::Defend:o.want[m::People]>0?m::People:m::Defend;break;
  case Rival:now=o.courtUntil>T?m::Mate:m::Defend;break;
  case Regroup:now=m::Company;break;
  case Rest:now=m::urgeOf(o.id)&&o.want[m::Rally]>=o.want[m::Food]?m::Rally:T<o.denUntil?m::Shelter:m::Rest;break;
  case Recover:now=m::Rest;break;
  case Roam:now=o.courtUntil>T?m::Mate:o.foodVisit||(hungry(o)&&(m::predator(t)||o.diet))?m::Food:m::Look;break;
  default:now=m::Look;
 }
 if(now==m::Rest&&o.action==Recover)o.want[m::Rest]=mx(.55f,o.want[m::Rest]);
 agenda[0]=now;agenda[1]=o.action;agenda[2]=o.yaw;agenda[3]=o.speed;agenda[4]=o.gx;agenda[5]=o.gy;
 for(int i=0;i<m::Kinds;i++){
  double *q=agenda+6+5*i;q[0]=i;q[1]=o.want[i];q[2]=q[3]=0;q[4]=-1;
  auto at=[&](double x,double y,double kind){q[2]=x;q[3]=y;q[4]=kind;};
  if(i==m::Water&&o.puddleUntil>T)at(o.x,o.y,1);
  else if(i==m::Water&&o.waterRange>=0)at(o.waterX,o.waterY,0);
  if(i==m::Food){
   auto &prey=find(o.quarry);
   if(o.action==Feed)at(social::meal.x,social::meal.y,1000+social::meal.type);
   else if(o.quarry&&prey.id==o.quarry)at(prey.x,prey.y,1000+prey.type);
   else if(o.diet&&o.foodRange>=0)at(o.foodX,o.foodY,o.diet==5?1000+o.preyType:o.diet);
   else if(o.scented)at(o.scentX,o.scentY,2000+o.scentOf); // Prey lives there, unseen so far.
  }
  if(i==m::Shelter&&(o.settled||o.denKnown))at(o.settled?o.bedX:o.denX,o.settled?o.bedY:o.denY,0);
  if(i==m::Rally){
   if(auto *u=m::urgeOf(o.id)){if(u->kind==0)at(u->x,u->y,2);else if(u->kind==2)at(o.x,o.y,4);else if(o.denKnown)at(o.denX,o.denY,3);}
   else if(auto *r=m::rallied(t))at(r->x,r->y,0);
  }
  if(i==m::Safety&&o.dangerUntil>T){
   const bool runs=i==now&&o.desire>0; // Where it runs to, or where the danger was.
   at(runs?o.gx:o.dangerX,runs?o.gy:o.dangerY,o.dangerOf<0?500:1000+o.dangerOf);
  }
  if(i==m::Defend&&o.rousedUntil>T)at(o.foeX,o.foeY,o.cause);
  if(i==now&&q[4]<0&&o.desire>0)at(o.gx,o.gy,0);
 }
 return agenda;
}
// Why an animal is where it is and goes no farther, for the diagnostics tool
// and for notes from the game. Changes nothing. Times are seconds, and the
// names of the numbers are in `plight` in wild-rules.js. The last dozen say
// what stands in the way of a step in each direction, as a Refusal.
double plightRow[42];
API(wildPlight) double* wildPlight(U key){
 auto &o=find(key);
 if(!key||o.id!=key||o.type<0||o.type>=N)return nullptr;
 const int t=o.type;const float k=o.size>0?o.size:sizeOf(t),w=mn(.53f,.31f*k);
 double *q=plightRow;memset(plightRow,0,sizeof plightRow);
 q[0]=o.action;q[1]=o.speed;q[2]=o.desire;q[3]=o.gx-o.x;q[4]=o.gy-o.y;
 q[5]=T-o.stamp;q[6]=o.next-T;q[7]=o.until-T;q[8]=mx(0,o.panic-T);q[9]=o.blocked;q[10]=o.stuck;
 q[11]=T-o.stoodSince;q[12]=o.alarmedAt?T-o.alarmedAt:-1;q[13]=T;q[14]=o.stamina;q[15]=o.limp;q[16]=o.rest;
 q[17]=o.x;q[18]=o.y;q[19]=ease(o,t);q[20]=mx(0,o.rousedUntil-T);q[21]=o.impacts;q[22]=o.tier;q[23]=k;
 const bool ground=!flies(t)&&!swims(t);
 q[24]=ground;q[40]=T-o.heldSince;q[41]=mx(0,o.outUntil-T);
 if(!ground)return q;
 Footpath steps(t,o);steps.clamber(o,w);
 const float z=steps.height(o.x,o.y);
 q[25]=steps.refusal(o.x,o.y,z,0,w,true);q[26]=steps.placed;
 for(int j=0;j<12;j++){
  const float a=j*PI/6,dx=cos1(a),dy=sin1(a);
  int no=steps.refusal(o.x+.025f*dx,o.y+.025f*dy,z,.025f,w,true);
  if(!no)no=steps.refusal(o.x+.24f*dx,o.y+.24f*dy,z,.24f,w,true);
  q[28+j]=no;q[27]+=!no;
 }
 return q;
}
// Where it lives: the bed it chose, or the den or range of its family.
API(wildDen) double* wildDen(U key){
 static double den[2];auto &o=find(key);
 if(!key||o.id!=key||!(o.settled||o.denKnown))return nullptr;
 den[0]=o.settled?o.bedX:o.denX;den[1]=o.settled?o.bedY:o.denY;return den;
}
// The nearest hunter that somebody of this kind and size has to run from, for
// animals that the page moves by itself.
API(wildDanger) double* wildDanger(double x,double y,int t,float k){
 static double at[3];float best=1e9f;
 if(t<0||t>=N)return nullptr;
 auto &idx=data[1-bank];
 for(int i=0;i<idx.nHunters;i++){
  const auto &p=idx.row[idx.hunters[i]];
  if(!food(p.t,t)||p.k<k*.6f)continue;
  const float d=dist(p.x-x,p.y-y),range=p.action==Chase?22:p.action==Stalk?15:p.action==Rest||p.action==Feed?0:8;
  if(d<range&&d<best&&openLine(x,y,p.x,p.y,d)){best=d;at[0]=p.x;at[1]=p.y;at[2]=d;}
 }
 return best<1e9f?at:nullptr;
}
double spot[3];
API(wildSpot) double* wildSpot(U key){
 auto &o=find(key);if(!key||o.id!=key)return nullptr;
 spot[0]=o.x;spot[1]=o.y;spot[2]=o.type;return spot;
}
void summary(){
 // Counts describe the simulated neighbourhood, including off-camera agents.
 params[220]=data[bank].n;params[221]=decisions;
 for(int i=0;i<13;i++)params[222+i]=activity[i];
}
}
