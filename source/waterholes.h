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
float result[5];
API(drinkSite) float* drinkSite(double x,double y,int t,float k,float angle,int escape){
 if(t<0||t>=N||swims(t))return nullptr;
 float nose=reach(t,k),limit=limitDepth(t,k);
 bool found=false;float best=66;
 // Stagger the rays. A waterline must be reachable from the same
 // elevation. A subterranean pool or a cliff is not a drinking site.
 for(int j=0;j<8;j++){
  float a=angle+TAU*j*.125f,dx=cos1(a),dy=sin1(a),last=0;
  for(float r=escape?1:nose;r<=(escape?65:54)&&r<best+nose;r+=mx(1,r*.57f)){
   double u=x+dx*r,v=y+dy*r;
   float depth=waterDepth(u,v);
   if(escape?depth>limit*.5f:depth<.063f){last=r;continue;}
   if(escape){
    if(!accessible(u,v,k))break;
    best=r;found=true;
    result[0]=dx*r;result[1]=dy*r;result[2]=a;break;
   }
   float hi=r;
   for(int i=0;i<5;i++){
    float mid=(last+hi)*.5f;
    if(waterDepth(x+dx*mid,y+dy*mid)>.062f)hi=mid;else last=mid;
   }
   float walk=mx(0,hi+.21f-nose);
   if(wader(t)&&depth<limit)walk=r;
   u=x+dx*walk;v=y+dy*walk;
   double w=u+dx*nose,h=v+dy*nose;
   if(waterDepth(u,v)>limit||waterDepth(w,h)<.04f||land(w,h)<.12f||
      ab(freeSurface(w,h)-terrainZ(u,v))>mx(.37f,.5f*k)||!accessible(u,v,k)||hazard(u,v)>-9)break;
   if(walk>=best||!openLine(x,y,u,v,walk))break;
   best=walk;found=true;
   result[0]=dx*walk;result[1]=dy*walk;result[2]=a;break;
  }
 }
 return found?result:nullptr;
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
  if(!accessible(x,y,k)||waterDepth(x,y)>.01f||hazard(x,y)>-9||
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
 auto edible=[&](double x,double y){
  return all[t].food==fish?o.waterRange>=0&&waterDepth(o.waterX,o.waterY)>.025f:pasture(x,y,t);
 };
 if(o.feeding){
  if(o.action==Eat&&T<o.until&&o.hunger>.22f&&(o.thirst<=.4f||o.waterRange<0)&&edible(o.x,o.y))return true;
  o.feeding=false;o.search=T;
 }
 if(o.foodVisit){
  float d=dist(o.x-o.gx,o.y-o.gy);
  if(o.action==Roam&&T<o.until&&o.stuck<.28f&&(o.thirst<=.4f||o.waterRange<0)&&edible(o.gx,o.gy)){
   if(d>.26f){o.desire=pace(o.hunger,stroll,run,o.stamina);return true;}
   if(edible(o.x,o.y)){
    o.foodVisit=false;o.feeding=true;o.action=Eat;o.desire=0;o.until=T+6;return true;
   }
  }
  o.foodVisit=false;o.search=T;
 }
 if(o.action==Drink||o.action==SeekWater){
  float d=dist(o.gx-o.x,o.gy-o.y),reachTo=reach(t,k);
  double x=o.gx+cos1(o.toward)*reachTo,y=o.gy+sin1(o.toward)*reachTo;
  if(T<o.until&&o.thirst>.08f&&o.stuck<.34f&&waterDepth(x,y)>.035f&&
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
 float angle=o.yaw+T*.31f;
 auto p=drinkSite(o.x,o.y,t,k,angle,0);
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
  if(d>60||hazard(o.waterX,o.waterY)>-9||waterDepth(o.waterX,o.waterY)<.04f||!openLine(o.x,o.y,o.waterX,o.waterY,d)){
   o.waterRange=-1;o.settled=false;
  }else{
   float a=angleOf(o.waterY-o.y,o.waterX-o.x);
   o.waterRange=mx(0,d-reach(t,k));
   result[0]=cos1(a)*o.waterRange;result[1]=sin1(a)*o.waterRange;result[2]=a;p=result;
  }
 }
 double fx=o.x,fy=o.y;
 bool plants=herbivore(t)||all[t].food==nectar;
 bool crop=herbivore(t)&&orchard::seek(o.x,o.y,k,fx,fy,o.hunger,true);
 o.foodRange=crop?dist(fx-o.x,fy-o.y):prey?dist(prey->x-o.x,prey->y-o.y):-1;
 if(plants)o.diet=crop?4:0;
 if(crop){o.foodX=fx;o.foodY=fy;}
 if(plants){
  // Rotate the search between decisions. Search in increasing distance
  // bands so the nearest available patch wins, including underfoot.
  for(int i=0;i<41;i++){
   float radius=i?float(3<<((i-1)/8)):0,a=angle+i*TAU/8;
   if(crop&&radius>=o.foodRange)break;
   fx=o.x+cos1(a)*radius;fy=o.y+sin1(a)*radius;
   int meal=forageAt(fx,fy,t,o.hunger);
   if(!meal||!openLine(o.x,o.y,fx,fy,radius))continue;
   if(i&&(!accessible(fx,fy,k)||ab(terrainZ(fx,fy)-terrainZ(o.x,o.y))>radius*.65f))continue;
   crop=false;o.diet=meal;o.foodX=fx;o.foodY=fy;o.foodRange=radius;break;
  }
 }
 if(!swims(t)&&all[t].food==fish&&p){
  o.diet=6;o.foodX=o.x+p[0];o.foodY=o.y+p[1];o.foodRange=dist(p[0],p[1]);
  fx=o.foodX;fy=o.foodY;plants=true;
 }
 o.surveyed=true;
 settle(o,t,k);
 float waterNeed=o.thirst-.0056f*o.waterRange/stroll;
 float foodNeed=o.hunger-.008f*o.foodRange/stroll;
 if(p&&o.thirst>.20f&&(o.thirst>.40f||o.foodRange<0||o.hunger<=.50f||waterNeed+.08f>=foodNeed)){
  o.gx=o.x+p[0];o.gy=o.y+p[1];o.toward=p[2];o.desire=pace(o.thirst,stroll,run,o.stamina);
  o.action=SeekWater;o.until=T+9+1.6f*o.waterRange/stroll;return true;
 }
 if(!p&&o.thirst>.40f&&(o.thirst>.70f||o.hunger<=.50f||o.foodRange<0)){
  o.gx=o.x+cos1(angle)*9;o.gy=o.y+sin1(angle)*9;
  o.desire=pace(o.thirst,stroll,run,o.stamina);o.action=Roam;o.until=o.search;return true;
 }
 if(!plants||crop||o.hunger<=.50f||o.avoidUntil>T)return false;
 if(o.foodRange>=0){
  o.gx=fx;o.gy=fy;o.foodVisit=o.foodRange>0;o.feeding=!o.foodVisit;
  o.action=o.foodVisit?Roam:Eat;o.desire=o.foodVisit?pace(o.hunger,stroll,run,o.stamina):0;
  o.until=T+6+o.foodRange/stroll;return true;
 }
 // No local supply. Follow a short search leg and scan again at its end.
 if(o.hunger>.50f){
  o.gx=o.x+cos1(angle)*7;o.gy=o.y+sin1(angle)*7;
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
