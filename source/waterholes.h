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
bool terrestrial(int t){return !flies(t)&&!swims(t)&&!(t>=87&&t<=99);}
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
 if(t<0||t>=N||!terrestrial(t))return nullptr;
 float nose=reach(t,k),limit=limitDepth(t,k);
 bool found=false;float best=66;
 // Stagger the rays. A waterline must be reachable from the same
 // elevation. A subterranean pool or a cliff is not a drinking site.
 for(int j=0;j<8;j++){
  float a=angle+TAU*j*.125f,dx=cos1(a),dy=sin1(a),last=0;
  for(float r=escape?1:nose;r<=(escape?65:28)&&r<best;r+=mx(1,r*.57f)){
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
   result[0]=dx*walk;result[1]=dy*walk;result[2]=a;return result;
  }
 }
 return found?result:nullptr;
}
bool visit(Agent &o,int t,float k,float speed){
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
   if(d>=.09f&&o.action==SeekWater)return true;
  }
  o.action=Roam;o.until=T;o.desire=0;o.search=T+2;
 }
 if(o.thirst<.52f||T<o.search||probes>=2||o.action==Chase||o.action==Rival)return false;
 ++probes;
 o.search=T+3+rand1(o.id+152)*2;
 auto p=drinkSite(o.x,o.y,t,k,o.yaw+T*.31f,0);
 if(!p)return false;
 o.gx=o.x+p[0];o.gy=o.y+p[1];o.toward=p[2];o.desire=speed;
 o.action=SeekWater;o.until=T+9+1.6f*dist(p[0],p[1])/speed;
 return true;
}
API(wildCondition) float* condition(U key){
 auto &o=find(key);
 if(!key||o.id!=key)return nullptr;
 result[0]=o.hunger;result[1]=o.thirst;result[2]=o.condition;result[3]=o.action;result[4]=o.eat;
 return result;
}
}
