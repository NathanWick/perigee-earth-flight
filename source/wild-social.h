// Inside nature::minds. Only wild agents in the local perception grid
// participate. Pets, pens, eggs, visitors and herd slots never enter it.
namespace social {
struct Meal {
 U hunter,victim;
 int type;
 float start,x,y,k,heading;
 int impacts;
 int hunterType;
 U group;
 float left,span; // Meat still on it, in full stomachs of its hunter.
} meal;
// What is left of the body shrinks while they eat, then is gone.
float shrunk(float age){
 return meal.k*(1-.44f*sm(2,meal.span-1,age))*(1-sm(meal.span-1,meal.span,age));
}
// Read the same falling body used by the renderer without mutating it.
double catchData[8];
API(wildCatch) double* wildCatch(){
 if(!meal.victim||T<meal.start||T>=meal.start+meal.span)return nullptr;
 float age=T-meal.start;
 catchData[0]=meal.victim;catchData[1]=meal.type;catchData[2]=meal.hunterType;
 catchData[3]=meal.x;catchData[4]=meal.y;catchData[5]=terrainZ(meal.x,meal.y);
 catchData[6]=shrunk(age);catchData[7]=meal.heading;
 return catchData;
}
struct Border {
 U first,second;
 int type;
 float until;
 U members[2][2];
} border;
float nextBorder,nextMeal,nextVisit,nextCharge;
int signals[5]; // Active approaches, charges, rivals, feeding animals, last bump
API(wildActivity) int* wildActivity(){return signals;}
float bump;
API(wildBearing) float wildBearing(){return bump;}
API(wildContact) int wildContact(){int t=signals[4];signals[4]=0;return t;}
void shift(float by){
 meal.start+=by;border.until+=by;
 nextBorder+=by;nextMeal+=by;nextVisit+=by;nextCharge+=by;
}
void tick(float last){
 if(T<last){
  meal={};border={};nextBorder=nextMeal=nextVisit=nextCharge=0;
 }
 // Consumption and the associated visuals are local. Retire them if
 // a shared session takes over the wildlife pose stream.
 if(params[127]||T>=meal.start+meal.span)meal={};
 // A hunt uses a private remains slot outside the ordinary body list.
 if(meal.victim&&meal.impacts!=damage::count){
  if(impactFrom(meal.x,meal.y,0,meal.impacts))meal={};
  else meal.impacts=damage::count;
 }
 memset(signals,0,sizeof signals);
}
bool territorial(int t){return all[t].territorial;}
// Large herds can contain two stable bands. Small packs only
// contest a different territory. Individuals keep their regular home.
U band(int t,U group,U animal){
 if(!territorial(t))return 0;
 return groupSize(t,group)>=6&&(hash(animal)&1)?group^0xb7a2e10du:group;
}
// Already standing up to this one.
bool facing(U own,U other){return T<border.until&&(border.first==own&&border.second==other||border.first==other&&border.second==own);}
bool curious(int t){return all[t].response==Response::curious;}
bool boldSpecies(int t){return all[t].response==Response::bold;}
bool claimed(U key){
 if(bonds::unavailable(key))return true;
 for(int i=0;i<bonds::nPets;i++){
  U owner=bonds::identity(bonds::pets[i]);
  if(!owner)break;
  if(owner==key&&bonds::pets[i][10]!=-4)return true;
 }
 return false;
}
// One catch at a time, with individual recovery afterwards. The hunt
// still has to win the distance, facing and line-of-sight tests in play.
// Close enough to eat from the body that lies there.
bool feasting(const Agent &o,float k){
 return meal.victim&&o.hunger>.04f&&meal.left>0&&T<meal.start+meal.span-.8f&&
  dist(meal.x-o.x,meal.y-o.y)<1.25f+k+.8f*meal.k;
}
bool share(Agent &o,int t,U group,float k,float run){
 if(!meal.victim||t!=meal.hunterType||group!=meal.group||all[t].form==Form::solo||
    o.hunger<motives::peckish||meal.left<=.1f||T>meal.start+meal.span-3)return false;
 const float dx=meal.x-o.x,dy=meal.y-o.y,d=dist(dx,dy);
 if(d>90||o.stuck>.3f)return false;
 o.look=angleOf(dy,dx);
 // Each has its own place around the body.
 const float side=rand1(o.id+229)*TAU,ring=.3f+.55f*(k+meal.k);
 if(d<1.1f+.55f*(k+meal.k)){
  o.action=Feed;o.gx=o.x;o.gy=o.y;o.desire=0;o.until=T+.6f;return true;
 }
 o.action=Roam;o.gx=meal.x+ring*cos1(side);o.gy=meal.y+ring*sin1(side);
 o.desire=d>12?run*.8f:run*.45f;o.until=T+1.2f;
 return true;
}
bool caught(Agent &o,int t,U group,float k,const Peer *p){
 if(o.action!=Chase||!p||o.quarry!=p->id||!hungry(o)||T<nextMeal||o.airZ>0||
    params[127]||swims(t)||swims(p->t)||flies(p->t)||claimed(p->id))return false;
 float x=p->x,y=p->y,d=dist(x-o.x,y-o.y);
 if(d>k*(t==16?1.17f:.91f)+.23f*p->k||d<.05f||
    (x-o.x)*cos1(o.yaw)+(y-o.y)*sin1(o.yaw)<.72f*d||
    ab(terrainZ(x,y)-terrainZ(o.x,o.y))>.55f||!openLine(o.x,o.y,x,y,d))return false;
 auto &victim=find(p->id);
 if(victim.id!=p->id||victim.airZ>.1f||T-victim.stamp>.35f||victim.impacts<0)return false;
 if(victim.impacts!=damage::count&&impactFrom(x,y,0,victim.impacts))return false;
 // Commit once. The solo census records the victim separately from player kills.
 meal={o.id,p->id,p->t,T,x,y,p->k,victim.yaw,damage::count,t,group,0,0};
 meal.left=mn(9,1.5f*p->k*p->k*p->k/(k*k*k));
 meal.span=9+mn(17,6*meal.left);
 // Only the visible feeding slot is shared. A lion eating in one
 // territory must not keep an unrelated hungry wolf idle for a minute.
 nextMeal=T+meal.span;
 bonds::fell(p->id,T+120);
 o.look=angleOf(y-o.y,x-o.x);
 o.winded=T+60+rand1(o.id+17)*60;o.quarry=0;o.speed=0;
 return true;
}
void remains(){
 if(!meal.victim||T<meal.start||sq(meal.x-X)+sq(meal.y-Y)>sq(65))return;
 float age=T-meal.start,size=shrunk(age);
 if(size<.035f||!bonds::unavailable(meal.victim))return;
 float z=terrainZ(meal.x,meal.y);
 if(!visible({meal.x,meal.y,z+.42f*size},2*size))return;
 // Reuse the game's articulated falling pose and ground fit. Slot MAX
 // is private scratch space, outside the saved/replicated pet list.
 float fall=sm(0,.48f,age);
 float pose[]={0,0,float(meal.type),meal.x,meal.y,meal.heading,size,1,1-fall,0,-5,fall,1.49f*fall,z,-1,0};
 memcpy(bonds::pets[bonds::MAX],pose,sizeof pose);
 bonds::draw(bonds::MAX,bonds::MAX+1);
}
// The nearest resident an enraged animal can see. The page sends their
// places. It also runs the attacks on the player, through pursue().
bool person(const Agent &o,float range,double &x,double &y){
 float best=sq(mn(60,range));bool found=false;
 for(int i=0;i<motives::nFolk;i++){
  const double u=motives::folk[i][0],v=motives::folk[i][1];
  const float d=sq(float(u-o.x))+sq(float(v-o.y));
  if(d<best&&openLine(o.x,o.y,u,v,root(d))){best=d;x=u;y=v;found=true;}
 }
 return found;
}
// Who was run into since the page last asked, for that person's reaction.
double blow[4];bool landed;
API(wildBlow) double* wildBlow(){if(!landed)return nullptr;landed=false;return blow;}
void strike(Agent &o,int t,float k,double x,double y,float stroll){
 if(dist(x-o.x,y-o.y)>.7f+.85f*k||ab(wrap(o.look-o.yaw))>.9f)return;
 blow[0]=x;blow[1]=y;blow[2]=o.look;blow[3]=t;landed=true;
 // Wheel away, then come again.
 const float a=o.look+PI+1.4f*(rand1(o.id+U(T))-.5f);
 o.action=Flee;o.gx=o.x+7*cos1(a);o.gy=o.y+7*sin1(a);o.desire=stroll*2.6f;o.until=T+1.6f;o.next=T+1.5f;
}
bool visit(Agent &o,int t,float k,float stroll,float run){
 const float fierce=motives::aggression(t);
 bool sniff=o.action==Sniff,charge=o.action==Charge;
 bool attracted=smellsFood[t]&&o.hunger>.34f;
 const float liked=ease(o,t);
 // Its own meal and drink come first.
 const bool friendly=liked>.5f&&k>.25f&&!o.feeding&&felt(o)<.4f&&!dry(o);
 if(!sniff&&!charge&&!attracted&&!curious(t)&&!boldSpecies(t)&&!friendly)return false;
 // The orbit camera can be metres behind the pilot. Interact with the
 // astronaut's boots, never the moving lens, a spectator or a ride.
 float px=X-grove::pilot[1],py=Y-grove::pilot[2];
 float dx=px-o.x,dy=py-o.y,d=dist(dx,dy);
 bool present=params[128]&&!encounter::absent&&!grove::pilot[19]&&!grove::pilot[16]&&
  h-grove::pilot[3]<2.12f&&d<(attracted?15:8)&&ab(Z-h-terrainZ(o.x,o.y))<1.25f&&
  openLine(o.x,o.y,px,py,d);
 if(!sniff&&!charge){
  if(!present||(!attracted&&T<nextVisit)||T<border.until||o.stamina<.53f||o.action==Chase||o.action==Stalk||o.rest>.6f)return false;
  // Stable individual dispositions and time windows. A crowd can't
  // roll hundreds of dice per frame just by surrounding the walker.
  float bold=rand1(o.id+341);
  sniff=attracted||params[129]<1.2f&&d<6.8f&&(curious(t)&&bold<.58f||
   // One that likes the walker comes over now and then to say hello.
   friendly&&rand1(o.id+U(fl(T/30))*677)<.15f*liked);
  charge=!sniff&&boldSpecies(t)&&fierce>0&&bold>1-.6f*fury(o,t)&&T>=nextCharge&&d<4.7f*mn(1.6f,fierce)&&d>1.4f&&
   rand1(o.id+U(fl(T/18))*677)<.36f*fierce*(1-liked);
  if(!sniff&&!charge)return false;
  o.foodVisit=attracted;
  o.action=sniff?Sniff:Charge;o.until=T+(sniff?6.8f:2.55f);
  nextVisit=T+(sniff?13:24);if(charge)nextCharge=T+65/mx(.2f,fierce);
 }
 float reach=.36f+k*(t==13?1.34f:t==16||t==7?1.13f:.86f);
 if(!present||T>=o.until||(sniff&&(params[129]>3.8f||(o.foodVisit&&!attracted)))){
  o.action=Watch;o.until=T+1.2f;o.gx=o.x;o.gy=o.y;o.desire=0;o.look=o.yaw;
  return true;
 }
 o.look=angleOf(dy,dx);
 o.next=T+.12f;
 if(d<=reach+.11f){
  o.gx=o.x;o.gy=o.y;o.desire=0;
  if(charge&&ab(wrap(o.look-o.yaw))<.74f){
   signals[4]=t+1;bump=o.look;
   o.action=Flee;o.until=T+1.6f;o.safe=T+4;o.desire=stroll*1.45f;
   o.gx=o.x-3.6f*cos1(o.look);o.gy=o.y-3.6f*sin1(o.look);
  }
 }else{
  float left=mx(0,d-reach+(charge?.28f:0))/d;
  o.gx=o.x+dx*left;o.gy=o.y+dy*left;o.desire=charge?mn(5.5f,run):mn(1.5f,stroll);
 }
 return true;
}
// Territorial neighbours share a group identity from their home site.
// Up to two adults per side can rush and face off. One group yields.
// Two males of one group do the same over a female, each for himself.
bool contest(Agent &o,int t,U group,float k,float run,const Peer *rival,bool mate){
 if(!(territorial(t)||mate)||motives::aggression(t)<=0)return false;
 const bool own=mate&&rival&&rival->group==group;
 U other=rival?own?rival->id:band(t,rival->group,rival->id):0;
 group=own?o.id:band(t,group,o.id);
 bool prior=o.action==Rival;
 if(!prior&&rival&&T>=nextBorder&&T>=nextMeal&&o.rest<.35f&&
    T>=nextVisit&&sq(o.x-X)+sq(o.y-Y)<sq(32)&&
    rand1(hash(group)+hash(other)+U(fl(T/22)))<.24f){
  border={group,other,t,T+4.8f,{}};
  nextBorder=T+92;
 }
 int side=group==border.first?0:group==border.second?1:-1;
 if(!rival||T>=border.until||side<0||border.type!=t||other!=(side?border.first:border.second)){
  if(!prior)return false;
  o.action=Recover;o.until=T+2;o.desire=0;o.winded=T+4;return true;
 }
 auto &pair=border.members[side];
 if(pair[0]!=o.id&&pair[1]!=o.id){
  if(pair[1])return false;
  pair[pair[0]?1:0]=o.id;
 }
 if(own)o.courtUntil=border.until;
 float dx=rival->x-o.x,dy=rival->y-o.y,d=mx(.01f,dist(dx,dy));
 o.look=angleOf(dy,dx);
 bool yield=side==int(hash(border.first^border.second)&1)&&T>border.until-1.45f;
 float space=(k+rival->k)*(.78f+.095f*sin1(6*T));
 float move=yield?-4.f:mx(0,d-space);
 o.gx=o.x+dx*move/d;o.gy=o.y+dy*move/d;
 o.action=Rival;o.until=border.until;o.desire=mn(4.5f,run)*.82f;o.next=T+.13f;
 return true;
}
}
