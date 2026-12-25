// What a remembered animal did while nobody simulated it closely. The
// last goal is finished first, then needs and the territory routine pick
// the next one. Every leg ends at a place the animal already knew, so no
// new survey is needed. The distant silhouettes and the animal that
// greets a returning player both read this one account.
namespace away {
// Where an animal stands depends on its last few errands. Replay those
// and account for the reserves spent over the rest of a long absence.
constexpr float span=150;
// A source that was never found cannot be used. The animal comes back
// wanting it, and starts looking, but does not starve out of sight.
constexpr float wanting=.6f;
// A need that rises to hi, is met down to lo, and starts again. Keep the
// direction, or frequent short steps would never get below hi.
float cycle(float v,bool &met,float dt,float lo,float hi,float rise,float fall){
 const float up=(hi-lo)/rise,period=up+(hi-lo)/fall;
 if(v>hi)met=true;
 float u=(met?up+(hi-v)/fall:mx(0,(v-lo)/rise))+dt;
 if(u<up&&v>hi)return hi-fall*(u-up);
 u-=period*fl(u/period);met=u>=up;
 return met?hi-fall*(u-up):lo+rise*u;
}
float parch(int t){return thirstRate*drives::parching(t)*1.25f;}
void spend(Agent &o,int t,float dt){
 o.hunger=mn(mx(o.hunger,wanting),motives::hungrier(o.hunger,o.id,t,dt,o.ate));
 if(o.drank)o.thirst=mn(mx(o.thirst,wanting),o.thirst+parch(t)*dt);
}
void unseenNeeds(Agent &o,int t,float dt){
 if(o.ate)o.hunger=cycle(o.hunger,o.fedAway,dt,.05f,.5f,motives::refill(o.id,t)*mx(.01f,motives::appetite(t)),bouts::meal);
 if(swims(t))o.thirst=mx(0,o.thirst-.16f*dt);
 else if(o.drank)o.thirst=cycle(o.thirst,o.sippedAway,dt,.08f,.4f,parch(t),bouts::gulp);
}
bool passable(Agent &o,int t,double x,double y){
 float d=dist(x-o.x,y-o.y);
 for(int i=1;i<=3;i++){
  double u=o.x+(x-o.x)*i/3,v=o.y+(y-o.y)*i/3;
  // Along a bank the straight line can cut a corner or cross a shallow.
  if(land(u,v)<.14f||commons::which(u,v)>=0||waterDepth(u,v)>thirst::limitDepth(t,sizeOf(t)))return false;
 }
 return openLine(o.x,o.y,x,y,d)&&!modified(__builtin_floor(x),__builtin_floor(y));
}
void stay(Agent &o,int action,float at,float duration){
 o.action=action;o.desire=0;o.gx=o.x;o.gy=o.y;o.until=at+duration;
}
bool go(Agent &o,int t,int action,double x,double y,float speed,float at){
 if(speed<.01f||!passable(o,t,x,y))return false;
 o.action=action;o.gx=x;o.gy=y;o.desire=speed;
 o.until=at+dist(x-o.x,y-o.y)/speed+.1f;
 return true;
}
bool waterThere(Agent &o){
 return o.waterRange>=0&&waterDepth(o.waterX,o.waterY)>.04f&&thirst::hazard(o.waterX,o.waterY)<-9;
}
bool grazes(int t){return thirst::herbivore(t)||all[t].food==nectar;}
bool foodThere(Agent &o,int t){
 if(all[t].food==fish||all[t].food==lives::filter)return waterThere(o);
 // Crops and prey are real stock. Neither is consumed out of sight.
 return grazes(t)&&o.foodRange>=0&&o.diet&&thirst::forageAt(o.foodX,o.foodY,t,1);
}
bool needy(const Agent &o){return dry(o)&&o.waterRange>=0||hungry(o);}
void decide(Agent &o,int t,float k,const Routine &r,double x,double y,float at){
 const float stroll=gaits::walk(o,t,k);
 const float reach=thirst::reach(t,k);
 const bool arrived=o.desire>0&&dist(o.x-o.gx,o.y-o.gy)<.12f;
 if(o.action==SeekWater&&arrived){
  float a=angleOf(o.waterY-o.y,o.waterX-o.x);
  stay(o,Drink,at,mx(4,(o.thirst-.08f)/bouts::gulp));o.toward=o.look=a;return;
 }
 if(o.foodVisit&&o.action==Roam&&arrived){
  o.foodVisit=false;o.feeding=true;
  stay(o,Eat,at,mx(1,(o.hunger-.05f)/bouts::meal));return;
 }
 if(o.action==Flee){stay(o,Watch,at,1.5f);return;}
 o.foodVisit=o.feeding=false;
 if(dry(o)&&waterThere(o)){
  // Stand on the near side of the water it remembers.
  float a=angleOf(o.waterY-o.y,o.waterX-o.x),d=mx(0,dist(o.waterX-o.x,o.waterY-o.y)-reach);
  double u=o.x+d*cos1(a),v=o.y+d*sin1(a);
  if(d<.12f){
   stay(o,Drink,at,mx(4,(o.thirst-.08f)/bouts::gulp));o.toward=o.look=a;return;
  }
  if(go(o,t,SeekWater,u,v,thirst::pace(thirstOf(o),stroll,stroll*2,1),at)){o.toward=a;return;}
 }
 if(hungry(o)&&foodThere(o,t)){
  if(dist(o.foodX-o.x,o.foodY-o.y)<.3f){
   o.feeding=true;stay(o,Eat,at,mx(1,(o.hunger-.05f)/bouts::meal));return;
  }
  if(go(o,t,Roam,o.foodX,o.foodY,thirst::pace(hungerOf(o),stroll,stroll*2,1),at)){o.foodVisit=true;return;}
 }
 const float gap=dist(x-o.x,y-o.y),roll=random(o);
 if(needy(o)){
  // What it needs is out of reach from here. It looks around rather than lies down.
  stay(o,Watch,at,4+4*random(o));return;
 }
 const bool settle=r.asleep||r.rest>.65f;
 if(settle&&gap<2.5f){stay(o,Rest,at,bouts::rest(o,t,k));return;}
 if(settle||gap>mx(4,all[t].radius*.7f)){
  if(go(o,t,Home,x+random(o)-.5f,y+random(o)-.5f,stroll*1.4f,at))return;
 }else if(roll<.4f){stay(o,Rest,at,.5f*bouts::rest(o,t,k));return;}
 else if(roll<.75f&&grazes(t)&&thirst::pasture(o.x,o.y,t)){
  stay(o,Eat,at,bouts::graze(o,t,k));return;
 }
 const float a=random(o)*TAU,step=bouts::leg(o,k);
 if(!go(o,t,Roam,x+step*cos1(a),y+step*sin1(a),stroll,at))stay(o,Rest,at,2+3*random(o));
}
// Bring a land animal up to the present. Called for each distant frame
// and once on return, with the same result for either cadence.
void live(Agent &o,int t,float k,const Routine &r,double x,double y){
 float from=mx(o.stamp,o.lived);
 const float whole=T-from;
 if(whole<=0)return;
 if(o.settled){
  if(waterDepth(o.bedX,o.bedY)>.02f||modified(__builtin_floor(o.bedX),__builtin_floor(o.bedY)))o.settled=false;
  else{x=o.bedX;y=o.bedY;}
 }
 if(o.lived<=o.stamp){
  // Hand over from the close simulation. Encounters end when their
  // other half is no longer simulated. An errand or an escape goes on.
  o.airZ=o.airV=o.loft=o.deep=0;o.shock=o.chargeUntil=0;o.quarry=0;
  bool errand=o.action==Flee||o.action==Roam||o.action==Home||o.action==SeekWater||
   o.action==Regroup||o.action==Travel;
  bool pause=o.action==Rest||o.action==Eat||o.action==Drink;
  if(errand){
   if(o.desire<.01f||!passable(o,t,o.gx,o.gy))stay(o,Rest,from,1);
   else o.until=from+dist(o.gx-o.x,o.gy-o.y)/o.desire+.1f;
  }else if(!pause)stay(o,o.action==Chase||o.action==Charge?Recover:Rest,from,2);
 }
 if(whole>span){spend(o,t,whole-span);from=T-span;stay(o,Rest,from,0);}
 // Nobody finishes a nap on an empty stomach.
 if(o.action==Rest&&o.until>from+2&&needy(o))o.until=from+2;
 float yaw=o.yaw;
 for(int n=0;n<240&&from<T;n++){
  float d=dist(o.gx-o.x,o.gy-o.y);
  const bool walking=o.desire>0&&d>.02f;
  if(from>=o.until||(o.desire>0&&!walking)){
   decide(o,t,k,r,x,y,from);
   if(o.until<=from)o.until=from+.5f;
   continue;
  }
  // Leave a tiny minimum so a rounded deadline cannot stall the loop.
  float step=mx(.002f,mn(T-from,o.until-from));
  if(walking){
   float move=mn(d,o.desire*step);
   yaw=angleOf(o.gy-o.y,o.gx-o.x);
   o.x+=(o.gx-o.x)*(move/d);o.y+=(o.gy-o.y)*(move/d);
   o.phase+=move*2.18f/mx(.24f,k);
  }else if(o.action==Drink)yaw=o.toward;
  if(o.action==Drink){o.thirst=mx(0,o.thirst-bouts::gulp*step);o.lastSip=from+step;quenched(o);}
  if(o.action==Eat&&o.diet<2&&grazes(t)&&all[t].menu&1)grazing::bite(o.x,o.y,grazing::rate(k,o.feeding)*step);
  if(o.action==Eat){o.hunger=mx(0,o.hunger-(o.feeding?bouts::meal:bouts::nibble)*step);o.lastBite=from+step;o.ate=true;}
  spend(o,t,step);
  from+=step;
 }
 const bool moving=o.desire>0&&dist(o.gx-o.x,o.gy-o.y)>.02f;
 o.condition=sat(o.condition-.042f*whole);
 o.stamina=sat(o.stamina+(o.action==Flee?-.18f:.13f)*whole);
 // A single return adopts the new pose. A watched one turns into it.
 o.yaw=wrap(o.yaw+limit(wrap(yaw-o.yaw),3*whole));o.look=o.yaw;
 const float rest=o.action==Rest?1:0,nose=o.action==Eat||o.action==Drink?1:0;
 o.rest+=mn(1,1.3f*whole)*(rest-o.rest);
 o.eat+=mn(1,2.3f*whole)*(nose-o.eat);
 o.speed=moving?o.desire:0;o.gait=moving?sm(.035f,mx(.19f,.84f*k),o.speed):0;
 o.turn=0;o.lived=T;
}
bool remembers(const Agent &o,U key){return o.id==key&&T>=o.stamp&&o.impacts>=0;}
bool returning(const Agent &o,U key){return remembers(o,key)&&(T-o.stamp>3||o.lived>o.stamp);}
// Birds, swimmers and shared rooms follow the common territory clock.
// Their silhouettes ease onto it, so resume from that same point.
bool routed(int t){return params[127]||!thirst::terrestrial(t);}
// Hand the animal back to the close simulation, in a legal footprint.
// False means its place was built over or flooded and nothing nearby fits.
bool resume(Agent &o,int t,float k,const Routine &r,double x,double y,float yaw,float height,bool visitor=false){
 const float gap=T-o.stamp;
 const bool swim=swims(t),wing=flies(t);
 if(routed(t)){
  const float f=sm(.15f,3,gap);
  x=o.x+(x-o.x)*f;y=o.y+(y-o.y)*f;
  if(swim&&!suitable(t,x,y)){
   if(!suitable(t,o.x,o.y))return false;
   x=o.x;y=o.y;
  }
  unseenNeeds(o,t,gap);
  o.condition=sat(o.condition-.042f*gap);o.stamina=sat(o.stamina+.13f*gap);
  o.x=x;o.y=y;o.yaw=wrap(o.yaw+f*wrap(yaw-o.yaw));o.look=o.bearing=o.yaw;
  o.rest=mix(o.rest,r.rest,f);o.eat=0;o.turn=0;o.gait=1-o.rest;
  if(wing){
   o.loft=mix(o.loft+o.airZ,r.rest>=.6f?0:height,f);
   o.speed=o.loft>.6f?(k>.35f?3.3f:1.05f):0;
  }
  o.airZ=o.airV=o.shock=o.chargeUntil=0;o.quarry=0;
  o.foodVisit=o.feeding=false;
  stay(o,Rest,T,0);
 }else live(o,t,k,r,x,y);
 if(!swim&&!wing){
  // Look for open ground first. Only an animal that lives among
  // buildings, or has just been walled in, may stand on built floors.
  const Footpath wild(t,o,visitor,true),indoors(t,o,visitor);
  const float w=mn(.53f,.31f*k);
  double u=o.x,v=o.y;
  auto fits=[&](double a,double b){
   return wild.legal(a,b,wild.height(a,b),0,w,true);
  };
  bool found=fits(u,v);
  for(int j=1;j<=40&&!found;j++){
   float a=j*2.39996f+rand1(o.id)*TAU,b=.21f+.13f*j;
   u=o.x+cos1(a)*b;v=o.y+sin1(a)*b;found=fits(u,v);
  }
  if(!found&&o.settled&&fits(o.bedX,o.bedY)){u=o.bedX;v=o.bedY;found=true;}
  if(!found&&indoors.legal(o.x,o.y,indoors.height(o.x,o.y),0,w,true)){u=o.x;v=o.y;found=true;}
  if(!found)return false;
  if(u!=o.x||v!=o.y){o.x=u;o.y=v;if(!o.desire){o.gx=u;o.gy=v;}}
 }
 // Deadlines from before the trip have passed. Progress starts afresh.
 o.stamp=o.lived=T;o.next=T+.24f*rand1(o.id+61);o.search=T+1.7f*rand1(o.id+152);
 o.task=0;o.stuck=0;o.blocked=false;o.detourUntil=o.outUntil=o.outCheck=0;o.heldSince=T;
 return true;
}
}
