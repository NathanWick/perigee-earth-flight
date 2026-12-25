// Inside nature::minds. What an animal wants, and how much. Every kind uses
// the same reserves, the same list of missions and the same settings. The
// decisions in minds.h weigh this list, and the card a player opens reads it.
namespace motives {
enum Mission { Safety, Water, Food, Shelter, Defend, Company, Rally, People, Rest, Look, Mate, Kinds };
// A game may change how hungry and how aggressive a kind is, for a while.
// Kept less one, so that a fresh engine is normal. Never saved.
struct Rule{float hunger,aggression;double x,y;bool rally;};
Rule rows[N],everyone;
const Rule normal={};
float appetite(int t){return (1+everyone.hunger)*(1+rows[t].hunger);}
float aggression(int t){return (1+everyone.aggression)*(1+rows[t].aggression);}
// A priority put into one animal's list from outside, by its number: a game,
// the player or the engine itself. It weighs `rank` like any other mission.
// kind 0 is a place, 1 its own home, 2 to stay where it is. The page keeps the
// time and takes it back, see urges.js. Never saved.
struct Urge{U id;int kind;double x,y;float rank;};
Urge urges[256];int nUrges;
Urge *urgeOf(U id){
 for(int i=0;i<nUrges;i++)if(urges[i].id==id)return urges+i;
 return nullptr;
}
API(clearUrges) void clearUrges(){nUrges=0;}
API(wildUrge) int wildUrge(U id,int kind,double x,double y,float rank){
 Urge *u=urgeOf(id);
 if(!id||(!u&&nUrges>=256))return 0;
 if(!u)u=urges+nUrges++;
 *u={id,kind,x,y,mx(0,mn(1,rank))};return 1;
}
const Rule *rallied(int t){return rows[t].rally?&rows[t]:everyone.rally?&everyone:nullptr;}
API(wildRule) void wildRule(int t,float hunger,float aggression){
 if(t==-2){everyone=normal;for(auto &r:rows)r=normal;return;}
 if(t<-1||t>=N)return;
 auto &r=t<0?everyone:rows[t];
 r.hunger=mx(0,mn(20,hunger))-1;r.aggression=mx(0,mn(10,aggression))-1;
}
API(wildRally) void wildRally(int t,double x,double y,int on){
 if(t<-1||t>=N)return;
 auto &r=t<0?everyone:rows[t];r.x=x;r.y=y;r.rally=on!=0;
}
API(wildRuleOf) float wildRuleOf(int t,int which){return t<0||t>=N?1:which?aggression(t):appetite(t);}
// Every group has its days of courting: about three in ten, together.
bool courting(U group,int t){
 return aggression(t)>0&&all[t].sexes.males>0&&rand1(hash(group)^U(regions::day/3)*0x9e3779b9u)<.3f;
}
// How animals take to the player. 1 is a friend to most kinds, 0 a stranger
// they run from. Above 1 even the shy ones come round. Never saved.
float charm=1;
API(charisma) void charisma(float v){charm=mx(0,mn(10,v));}
// Residents nearby, with their own charisma. The page sends them when a game
// has made animals very aggressive, or when animals dislike somebody.
double folk[48][3];int nFolk;
API(clearFolk) void clearFolk(){nFolk=0;}
API(noteFolk) void noteFolk(double x,double y,float liked){if(nFolk<48){folk[nFolk][0]=x;folk[nFolk][1]=y;folk[nFolk++][2]=liked;}}

// Appetite comes back long before an animal starts to waste away. A fed
// hunter looks for prey again within the hour, a grazer sooner. From there
// to starving still takes about a day, so nobody dies of a missed hunt.
constexpr float peckish=.3f,wanting=.5f;
bool predator(int t){return all[t].food==hunt||t==30;}
float refill(U id,int t){
 return wanting/((predator(t)?2700.f:1500.f)*(.7f+.6f*rand1(id+2203)));
}
float hungrier(float h,U id,int t,float dt,bool begun){
 const float f=appetite(t),rate=refill(id,t)*f;
 if(h<wanting){
  const float left=(wanting-h)/mx(1e-9f,rate);
  if(dt<=left)return h+rate*dt;
  h=wanting;dt-=left;
 }
 // Nobody wastes away before finding a first meal.
 return begun?mn(1,h+hungerRate*drives::hungering(t)*dt):h;
}
// The same stomach asks for more under a hungrier rule. A full one does not.
float felt(float h,int t){const float f=appetite(t);return h*f/mx(.05f,1+(f-1)*h);}
// Most animals are content when you meet them. A few hunters in a group are
// looking for a meal, a few more could be tempted, and the rest have eaten.
float firstHunger(U key,int t,U seed){
 const float u=rand1((key+491)^seed),v=rand1((key+3571)^seed);
 if(predator(t))return u<.3f?.51f+.2f*v:u<.55f?.3f+.18f*v:.03f+.25f*v;
 return u<.1f?.5f+.08f*v:.02f+.4f*v*v;
}
}
