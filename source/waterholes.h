// Local water perception shared by wild animals and companions. Only
// sample a few directions at each decision, then remember the destination.
namespace thirst {
struct Fire {float x,y,r,until;};
Fire fires[8];int cursor,probes;
API(hotGround) void ignite(float x,float y,float radius){
 fires[cursor++&7]={x,y,radius,T+12};
}
float hazard(float x,float y){
 for(auto &f:fires)if(f.until>T&&f.until<=T+12&&f.r>0&&wet<.3f&&sq(x-f.x)+sq(y-f.y)<sq(f.r+15))
  return angleOf(y-f.y,x-f.x);
 return -10;
}
API(animalHeat) float heat(float x,float y){return hazard(x,y);}
bool wader(int t){return riverbank(t)||t==25;}
bool terrestrial(int t){return !flies(t)&&!swims(t);}
API(drinkReach) float reach(int t,float k){return mx(.42f,k*((t==7||t==0||t==1||t==26)?1.08f:.85f));}
API(wadeLimit) float limitDepth(int t,float k){
 return wader(t)?mx(.39f,k*.58f):mn(.48f,.29f*k);
}
bool accessible(double x,double y,float k){
 return !modified(__builtin_floor(x),__builtin_floor(y))&&land(x,y)>.13f&&
  !trunk(x,y,mn(.53f,k*.3f));
}
// Evaluate danger at the resource, before the visitor walks into
// ambush range. Read the same completed spatial index as herd alarms.
API(predatorNear) int predatorNear(int t,double x,double y){
 auto &index=data[1-bank];
 int a=fl(x/9),b=fl(y/9);
 for(int i=a-1;i<=a+1;i++)for(int j=b-1;j<=b+1;j++){
  for(int n=index.head[seed(i,j)&1023];n;){
   const auto &p=index.row[n-1];n=p.next;
   if(!food(p.t,t))continue;
   float d=dist(x-p.x,y-p.y);
   if(d<9&&openLine(x,y,p.x,p.y,d))return 1;
  }
 }
 return 0;
}
bool excluded(const Agent *o,int t,double x,double y){
 return (o&&T<o->retryAfter&&dist(x-o->avoidX,y-o->avoidY)<5)||predatorNear(t,x,y);
}
// Heading changes alone are not progress. Retire a failed approach for
// long enough to select another patch, including when a predator arrives
// while an animal is drinking or has just interrupted a meal.
void review(Agent &o,int t){
 bool water=o.action==SeekWater||o.action==Drink;
 int task=water?1:o.foodVisit&&o.action==Roam?2:0;
 float d=dist(o.x-o.gx,o.y-o.gy);
 if(!task||o.task!=task||d<.25f||d<o.remaining-mn(.14f,mx(.012f,o.desire))){
  o.task=task;o.remaining=d;o.progressAt=T;
 }
 bool blocked=task&&T-o.progressAt>4;
 bool unsafeWater=o.waterRange>=0&&predatorNear(t,o.waterX,o.waterY);
 bool unsafeFood=o.foodRange>=0&&predatorNear(t,o.foodX,o.foodY);
 if(!blocked&&!unsafeWater&&!unsafeFood)return;
 bool dropWater=unsafeWater||(water&&blocked);
 bool dropFood=unsafeFood||(!water&&blocked);
 o.avoidX=dropWater?o.waterX:o.foodX;o.avoidY=dropWater?o.waterY:o.foodY;
 o.retryAfter=T+12;o.search=T;o.settled=false;
 if(dropWater)o.waterRange=-1;
 if(dropFood){o.foodRange=-1;o.diet=0;o.feeding=o.foodVisit=false;}
 if((dropWater&&water)||(dropFood&&(task==2||o.action==Eat))){
  o.until=T;o.task=0;o.action=Roam;o.desire=0;o.detourUntil=0;
 }
}
float result[5];
float* bankAt(double x,double y,int t,float k,float angle,int escape,const Agent *o){
 if(t<0||t>=N||swims(t))return nullptr;
 float nose=reach(t,k),limit=limitDepth(t,k);
 bool found=false;float best=97;
 auto consider=[&](float dx,float dy,float last,float r){
  if(r<=0||last>best+nose)return;
  float hi=r;
  for(int i=0;i<8&&hi-last>.025f;i++){
   float mid=(last+hi)*.5f;
   if(waterDepth(x+dx*mid,y+dy*mid)>.062f)hi=mid;else last=mid;
  }
  float walk=mx(0,hi+.21f-nose);
  if(walk>=best)return;
  double u=x+dx*walk,v=y+dy*walk,w=u+dx*nose,h=v+dy*nose;
  if(waterDepth(u,v)>limit||waterDepth(w,h)<.04f||land(w,h)<.12f||
     ab(freeSurface(w,h)-terrainZ(u,v))>mx(.37f,.5f*k)||!accessible(u,v,k)||
     hazard(u,v)>-9||!openLine(x,y,u,v,walk)||excluded(o,t,w,h))return;
  best=walk;found=true;result[0]=dx*walk;result[1]=dy*walk;result[2]=angleOf(dy,dx);
 };
 // Small constructed pools can fall between all the radial samples.
 // Visit only existing nearby hydraulic tiles, never wake or allocate
 // a new cell. Aim at the nearest wet node of each candidate tile.
 if(!escape&&runoff::tiles&&runoff::gridArea.overlaps(x,y,96)){
  runoff::update();
  int a=fl(x/8),b=fl(y/8);
  for(int i=a-12;i<=a+12;i++)for(int j=b-12;j<=b+12;j++){
   if(sq(float(i*8+4-x))+sq(float(j*8+4-y))>sq(best+nose+6))continue;
   int tile=runoff::get(i,j);
   if(tile<0)continue;
   float near=mn(96,best+nose),dx=0,dy=0;
   for(int l=0;l<64;l++){
    auto &node=runoff::cells[tile*64+l];
    if(node.level-node.bed<=.063f)continue;
    float u=i*8+(l&7)-x,v=j*8+(l>>3)-y,d=dist(u,v);
    if(d<near&&d>.01f){dx=u;dy=v;near=d;}
   }
   if(dx||dy)consider(dx/near,dy/near,0,near);
  }
 }
 // Probe the continuous surveyed shoreline too, including unedited
 // rivers. A deep underground pool cannot be reached from a cliff.
 int rays=escape||found?8:16;
 for(int j=0;j<rays;j++){
  float a=angle+TAU*j/rays,dx=cos1(a),dy=sin1(a),last=0;
  for(float r=escape?1:nose;r<=(escape?65:96)&&r<best+nose;r+=mx(1,r*.57f)){
   double u=x+dx*r,v=y+dy*r;
   float depth=waterDepth(u,v);
   if(escape?depth>limit*.5f:depth<.063f){last=r;continue;}
   if(escape){
    if(r<best&&accessible(u,v,k)){
     best=r;found=true;result[0]=dx*r;result[1]=dy*r;result[2]=a;
    }
   }else consider(dx,dy,last,r);
   break;
  }
 }
 return found?result:nullptr;
}
API(drinkSite) float* drinkSite(double x,double y,int t,float k,float angle,int escape){
 return bankAt(x,y,t,k,angle,escape,nullptr);
}
bool herbivore(int t){
 auto diet=all[t].food;
 return diet==graze||diet==browse||diet==forage;
}
// A diet is a preference with alternatives. Sample vegetation at the
// mouth, not a second random acceptance mask over the visible pasture.
API(wildForage) int forageAt(double x,double y,int t,float hunger){
 if(t<0||t>=N||(!herbivore(t)&&all[t].food!=nectar)||planet::barren()||land(x,y)<.16f||
    waterDepth(x,y)>.02f||hazard(x,y)>-9||!grassGround(x,y))return 0;
 float z=terrainZ(x,y);
 if(winterCover(x,y,z)>.85f||succession::shoots(x,y,z,succession::Grass)<.001f)return 0;
 auto hb=habitat(x,y);
 if(hb.w>.5f&&(hb.kind==4||stream(hb)<.3f))return 0;
 bool sparse=hb.w>.5f&&(hb.kind==1||hb.kind==7);
 if(climate::enabled){
  auto c=climate::site(x,y,z);
  if(c.ice||c.snow>.84f)return 0;
  // Dormant blades are still forage until the snow buries them.
 }
 float patch=noise(.221f*x+.157f*y,.221f*y-.157f*x);
 bool leaves=patch>.5f,seed=patch>.36f;
 auto diet=all[t].food;
 if(diet==nectar)return !sparse&&leaves&&wet<.8f?7:0;
 if(diet==browse&&leaves)return 2;
 if(diet==forage&&seed)return 3;
 if(!sparse&&(diet==graze||hunger>.38f))return 1;
 if(hunger>.68f&&leaves)return 2;
 if(hunger>.82f&&seed)return 3;
 return 0;
}
bool pasture(double x,double y,int t){return forageAt(x,y,t,1)!=0;}
void settle(Agent &o,int t,float k){
 if(o.settled||o.foodRange<0||!o.diet||o.hunger>.5f||o.thirst>.4f||o.waterRange<0||waterDepth(o.waterX,o.waterY)<.025f)return;
 // A resting site just inland, biased toward the last meal. Large
 // animals need more clearance and burrows stay farther from the bank.
 float angle=angleOf(o.y-o.waterY,o.x-o.waterX);
 float best=1e6f;
 for(int i=0;i<12;i++){
  float a=angle+i*2.39996f,r=3+2*k+(all[t].home==burrow?4:0)+i*.6f;
  double x=o.waterX+r*cos1(a),y=o.waterY+r*sin1(a);
  float d=dist(x-o.x,y-o.y);
  if(excluded(&o,t,x,y)||!accessible(x,y,k)||waterDepth(x,y)>.01f||hazard(x,y)>-9||
     !suitable(t,x,y)||ab(terrainZ(x,y)-terrainZ(o.x,o.y))>1.5f||!openLine(o.x,o.y,x,y,d))continue;
  const float meal=dist(x-o.foodX,y-o.foodY);
  if(meal>mx(14,all[t].radius*1.6f))continue;
  // Prefer cover beside a trunk or rock over open ground. Clearance
  // above still checks that the animal fits at the chosen spot.
  const float cover=trunk(x,y,2+k)||woodland::petRock(x,y,1+k)?4:0;
  float score=.28f*d+.42f*meal+.30f*r-cover;
  if(score<best){o.bedX=x;o.bedY=y;o.settled=true;best=score;}
 }
}
float pace(float need,float stroll,float run,float stamina){
 if(need>.70f)return run*(.78f+.22f*stamina);
 return mix(stroll*1.08f,run*.65f,sm(.4f,.70f,need));
}
bool visit(Agent &o,int t,float k,float stroll,float run,const Peer *prey){
 const bool shoreFood=all[t].food==fish||all[t].food==lives::filter;
 auto edible=[&](double x,double y){
  return shoreFood?o.waterRange>=0&&waterDepth(o.waterX,o.waterY)>.025f:pasture(x,y,t);
 };
 // Body centres stop short of a target and can be displaced by
 // neighbours. Check the food at the actual patch in mouth range.
 auto atMeal=[&](){
  return dist(o.x-o.foodX,o.y-o.foodY)<=mn(.55f,.13f+.35f*k)&&edible(o.foodX,o.foodY);
 };
 if(o.feeding){
  if(o.action==Eat&&T<o.until&&o.hunger>.22f&&(o.thirst<=.4f||o.waterRange<0)&&atMeal())return true;
  o.feeding=false;o.search=T;
 }
 if(o.foodVisit){
  float d=dist(o.x-o.gx,o.y-o.gy);
  if(o.action==Roam&&T<o.until&&o.stuck<.28f&&(o.thirst<=.4f||o.waterRange<0)&&edible(o.gx,o.gy)){
   // If we have reached the edge of a real food patch there is no
   // reason to circle a crowded centre. A shore feeder needs the bank.
   bool here=!shoreFood&&edible(o.x,o.y)&&!excluded(&o,t,o.x,o.y);
   if(here||atMeal()){
    if(here){o.foodX=o.x;o.foodY=o.y;o.foodRange=0;}
    o.foodVisit=false;o.feeding=true;o.action=Eat;o.desire=0;o.until=T+6;return true;
   }
   if(d>.26f){o.desire=pace(o.hunger,stroll,run,o.stamina);return true;}
  }
  o.foodVisit=false;o.search=T;
 }
 if(o.action==Drink||o.action==SeekWater){
  float d=dist(o.gx-o.x,o.gy-o.y),reachTo=reach(t,k);
  double x=o.gx+cos1(o.toward)*reachTo,y=o.gy+sin1(o.toward)*reachTo;
  // Leave room at the bank after replenishing enough water for
  // an overdue meal, instead of competing for the last few sips.
  float enough=o.hunger>.50f&&o.foodRange>=0?.19f:.08f;
  if(T<o.until&&o.thirst>enough&&o.stuck<.34f&&waterDepth(x,y)>.035f&&
     waterDepth(o.gx,o.gy)<limitDepth(t,k)&&hazard(o.gx,o.gy)<-9){
   if(d<.28f){
    o.look=o.toward;o.desire=0;o.action=Drink;
    if(waterDepth(o.x+cos1(o.look)*reachTo,o.y+sin1(o.look)*reachTo)>.025f)return true;
    o.desire=.36f;o.action=SeekWater;
   }
   if(d>=.09f&&o.action==SeekWater){
    o.desire=pace(o.thirst,stroll,run,o.stamina);return true;
   }
  }
  o.action=Roam;o.until=T;o.desire=0;o.search=T;
 }
 settle(o,t,k);
 if(T<o.search||probes>=8||(o.thirst<=.4f&&(o.action==Chase||o.action==Rival)))return false;
 ++probes;
 o.search=T+1.7f+rand1(o.id+152)*2;
 // Scan independently of the heading used to traverse the search leg.
 float angle=rand1(o.id)*TAU+T*.12f;
 auto p=bankAt(o.x,o.y,t,k,angle,0,&o);
 // Keep a nearer known bank when this survey's rotated rays missed it.
 if(p&&o.waterRange>=0){
  float d=dist(o.waterX-o.x,o.waterY-o.y);
  if(d<dist(p[0],p[1])+reach(t,k)&&waterDepth(o.waterX,o.waterY)>.04f&&
     openLine(o.x,o.y,o.waterX,o.waterY,d))p=nullptr;
 }
 if(p){
  o.waterX=o.x+p[0]+cos1(p[2])*reach(t,k);
  o.waterY=o.y+p[1]+sin1(p[2])*reach(t,k);
  o.waterRange=dist(p[0],p[1]);
 }else if(o.waterRange>=0){
  float d=dist(o.waterX-o.x,o.waterY-o.y);
  if(d>96||excluded(&o,t,o.waterX,o.waterY)||hazard(o.waterX,o.waterY)>-9||waterDepth(o.waterX,o.waterY)<.04f||!openLine(o.x,o.y,o.waterX,o.waterY,d)){
   o.waterRange=-1;o.settled=false;
  }else{
   float a=angleOf(o.waterY-o.y,o.waterX-o.x);
   o.waterRange=mx(0,d-reach(t,k));
   result[0]=cos1(a)*o.waterRange;result[1]=sin1(a)*o.waterRange;result[2]=a;p=result;
  }
 }
 double fx=o.x,fy=o.y;
 bool plants=herbivore(t)||all[t].food==nectar;
 bool crop=herbivore(t)&&orchard::seek(o.x,o.y,k,fx,fy,o.hunger,true)&&!excluded(&o,t,fx,fy);
 // Retain an edible discovery even if the next sweep misses it.
 bool known=plants&&o.diet&&o.foodRange>=0&&forageAt(o.foodX,o.foodY,t,o.hunger)&&
  !excluded(&o,t,o.foodX,o.foodY)&&openLine(o.x,o.y,o.foodX,o.foodY,dist(o.x-o.foodX,o.y-o.foodY));
 o.foodRange=crop?dist(fx-o.x,fy-o.y):prey?dist(prey->x-o.x,prey->y-o.y):-1;
 if(known&&(!crop||dist(o.x-o.foodX,o.y-o.foodY)<o.foodRange)){
  crop=false;fx=o.foodX;fy=o.foodY;o.foodRange=dist(fx-o.x,fy-o.y);
 }else if(plants)o.diet=crop?4:0;
 if(crop){o.foodX=fx;o.foodY=fy;}
 if(plants){
  // Rotate the search between decisions. Search in increasing distance
  // bands so the nearest available patch wins, including underfoot.
  for(int i=0;i<65;i++){
   float radius=i?float(1<<((i-1)/8)):0,a=angle+i*TAU/8;
   if(o.foodRange>=0&&radius>=o.foodRange)break;
   fx=o.x+cos1(a)*radius;fy=o.y+sin1(a)*radius;
   int meal=forageAt(fx,fy,t,o.hunger);
   if(!meal||excluded(&o,t,fx,fy)||!openLine(o.x,o.y,fx,fy,radius))continue;
   if(i&&(!accessible(fx,fy,k)||ab(terrainZ(fx,fy)-terrainZ(o.x,o.y))>radius*.65f))continue;
   crop=false;o.diet=meal;o.foodX=fx;o.foodY=fy;o.foodRange=radius;break;
  }
 }
 if(shoreFood&&p){
  o.diet=6;o.foodX=o.x+p[0];o.foodY=o.y+p[1];o.foodRange=dist(p[0],p[1]);
  fx=o.foodX;fy=o.foodY;plants=true;
 }
 if(plants&&o.foodRange>=0){fx=o.foodX;fy=o.foodY;}
 o.surveyed=true;
 settle(o,t,k);
 float waterNeed=o.thirst-.0056f*o.waterRange/stroll;
 float foodNeed=o.hunger-.0038f*o.foodRange/stroll;
 if(p&&o.thirst>.20f&&(o.thirst>.40f||o.foodRange<0||o.hunger<=.50f||waterNeed+.08f>=foodNeed)){
  o.gx=o.x+p[0];o.gy=o.y+p[1];o.toward=p[2];o.desire=pace(o.thirst,stroll,run,o.stamina);
  o.action=SeekWater;o.until=T+9+1.6f*o.waterRange/stroll;return true;
 }
 if(o.blocked||o.stuck>.1f)o.bearing=wrap(o.bearing+2.4f);
 if(!p&&o.thirst>.40f&&(o.hunger<=.50f||o.foodRange<0||o.thirst>.7f&&o.hunger<.9f)){
  o.gx=o.x+cos1(o.bearing)*9;o.gy=o.y+sin1(o.bearing)*9;
  o.desire=pace(o.thirst,stroll,run,o.stamina);o.action=Roam;o.until=o.search;return true;
 }
 if(crop||o.hunger<=.50f||o.avoidUntil>T)return false;
 if(!plants){
  // A hungry hunter without visible prey should leave an empty patch.
  // Live prey and carcasses have their own pursuit / investigation.
  if(!hunting(t)||prey||o.hunger<.7f)return false;
  o.gx=o.x+cos1(o.bearing)*10;o.gy=o.y+sin1(o.bearing)*10;
  o.desire=stroll*1.5f;o.action=Roam;o.until=o.search;return true;
 }
 if(o.foodRange>=0){
  o.gx=fx;o.gy=fy;o.foodVisit=!atMeal();o.feeding=!o.foodVisit;
  o.action=o.foodVisit?Roam:Eat;o.desire=o.foodVisit?pace(o.hunger,stroll,run,o.stamina):0;
  o.until=T+6+o.foodRange/stroll;return true;
 }
 // No local supply. Follow a short search leg and scan again at its end.
 if(o.hunger>.50f){
  o.gx=o.x+cos1(o.bearing)*7;o.gy=o.y+sin1(o.bearing)*7;
  o.desire=pace(o.hunger,stroll,run,o.stamina);o.action=Roam;o.until=o.search;return true;
 }
 return false;
}
float plan[12];
API(wildPlan) float* planOf(U key){
 auto &o=find(key);
 if(!key||key!=o.id||o.impacts<0)return nullptr;
 plan[0]=o.diet;plan[1]=o.foodX;plan[2]=o.foodY;
 plan[3]=o.waterRange>=0;plan[4]=o.waterX;plan[5]=o.waterY;
 plan[6]=o.settled;plan[7]=o.bedX;plan[8]=o.bedY;
 plan[9]=o.stamina;plan[10]=o.action;plan[11]=o.preyType;
 return plan;
}
API(restoreWildHome) void restoreHome(U key,float x,float y){
 auto &o=find(key);
 if(key&&key==o.id&&dist(x-o.x,y-o.y)<75&&waterDepth(x,y)<.02f&&accessible(x,y,1)){
  o.bedX=x;o.bedY=y;o.settled=o.ate=o.drank=true;
 }
}
API(wildRanges) float* wildRanges(U key){
 auto &o=find(key);
 if(!key||o.id!=key||!o.surveyed)return nullptr;
 result[0]=o.diet?dist(o.x-o.foodX,o.y-o.foodY):-1;result[1]=o.waterRange>=0?dist(o.x-o.waterX,o.y-o.waterY):-1;result[2]=o.speed;result[3]=o.desire;return result;
}
API(wildCondition) float* condition(U key){
 auto &o=find(key);
 if(!key||o.id!=key)return nullptr;
 result[0]=o.hunger;result[1]=o.thirst;result[2]=o.condition;result[3]=o.action;result[4]=o.eat;
 return result;
}
}
