// What each entry of runoff::saves::waterEvents is doing: where its water
// goes, how much is left to do and, where the engine keeps a schedule, how
// many seconds of world time that takes. Read-only, for the event cards and
// maps. Rows follow the order of the events.
namespace runoff { namespace news {
using saves::Event;
struct Row{
 double toX,toY,heading; // heading 1: towards a place, 2: a direction, 0: neither
 double left;            // seconds, below zero when nobody can know
 double todo,amount;     // work still open in cells or metres, and m³ or metres
 double age;             // seconds since it began, below zero when not kept
 double reach;           // radius in metres
};
Row rows[256];
constexpr double unknown=-1;
// Finite water keeps no schedule. Its share of the active cells tells
// whether it is settling, and their momentum tells where it is going.
struct Front{double water,x,y,u,v;int n;};
Front fronts[flood::maxOrigins+1];
void gather(){
 memset(fronts,0,sizeof fronts);
 for(int i=0;i<flood::size;i++){
  int k=flood::active[i];
  auto &p=flood::pool[k];
  if(p.origin>flood::maxOrigins)continue;
  auto &a=flood::patches[k>>6];
  auto &f=fronts[p.origin];
  f.n++;f.water+=p.water;
  f.x+=p.water*(a.x*8+(k&7));f.y+=p.water*(a.y*8+((k>>3)&7));
  f.u+=p.u;f.v+=p.v;
 }
}
Row spill(const Front &f,const Event &e){
 Row r={0,0,0,unknown,double(f.n),f.water,unknown,0};
 if(f.water>.001){
  double x=f.x/f.water,y=f.y/f.water;
  r.reach=mx(3,root(sq(x-e.x)+sq(y-e.y)));
  // Follow the bulk of the water once it has left its source.
  if(r.reach>6){r.toX=x;r.toY=y;r.heading=1;}
  else if(sq(f.u)+sq(f.v)>1e-10){
   float d=root(sq(f.u)+sq(f.v));
   r.toX=f.u/d;r.toY=f.v/d;r.heading=2;
  }
 }
 return r;
}
Row basin(const regions::Stroke &s){
 auto &p=regional::pools[s.component];
 Row r={double(s.x),double(s.y),1,unknown,mx(0,s.end-s.front),p.capacity[regional::bands],unknown,double(s.r)};
 // Behind a dry metre channel the clock has not started.
 int gauge=p.gauge;
 if(gauge&&cells[gauge-1].level<=cells[gauge-1].bed+.001f)return r;
 float travel=mx(0,s.end-s.fill-s.front);
 r.left=travel+(s.end-s.front-travel)/mx(.0001f,s.rate);
 return r;
}
// The place on the route that a change has reached. The widest branch stands
// for all of them, and a generated creek is only as exact as its segment.
bool passing(int owner,double d,Row &r){
 const reach::Link *best=nullptr;
 for(int i=0;i<reach::total;i++){
  auto &l=reach::links[i];
  if(l.owner==owner&&d>=l.from&&d<=l.from+l.span&&(!best||l.share>best->share))best=&l;
 }
 if(!best)return false;
 auto &l=*best;float u=l.span>0?float((d-l.from)/l.span):0;
 if(l.id>=drawn::first)return false;
 if(l.id>=watershed::first){
  auto &e=watershed::arc(l.id);
  r.toX=.5*(double(e.minX)+e.maxX);r.toY=.5*(double(e.minY)+e.maxY);
 }else if(l.id>=reach::reserve){
  // The reserve rivers run due south, meandering about their axis.
  r.toX=reach::sources[owner].x;r.toY=reach::sources[owner].y-.93*d;
 }
 else{
  auto p=reach::line(int(l.id));
  if(reach::reverse(int(l.id)))u=1-u;
  r.toX=mix(p[0],p[2],u);r.toY=mix(p[1],p[3],u);
 }
 return true;
}
Row river(int owner){
 auto &s=reach::sources[owner];
 Row r={0,0,0,0,0,0,unknown,0};
 if(!s.events)return r;
 // A full reservoir will release its river later. Until then the change
 // under way is the one before it.
 int i=s.events-1;
 while(i&&s.history[i].at>reach::now)i--;
 auto &last=s.history[i];
 r.age=reach::now-last.at;
 r.left=s.finish(s.events-1,s.span)-reach::now;
 // How far downstream the change has come, and how far it will go.
 r.amount=r.age>0?reach::metres(r.age):0;
 if(r.amount>s.span)r.amount=s.span;
 r.todo=s.span;r.reach=last.target;
 if(passing(owner,mx(1,r.amount),r))r.heading=1;
 return r;
}
Row reservoir(const river::lake::Pool &p){
 float goal=p.sill+.14f,rise=goal-p.level;
 Row r={0,0,0,0,ab(rise),rise,unknown,0};
 if(rise<0)r.left=-rise/.55f;
 else{
  // The clock table is per half metre. The last step ends on the crest.
  r.left=mx(0,p.when(mn(goal,p.datum+.5f*river::lake::bands-.01f))-p.clock);
 }
 return r;
}
API(waterNews) Row *waterRows(){
 auto *e=saves::waterEvents();
 gather();
 int region=0,source=0,pool=0,wave=0;
 for(int n=0;e[n].kind;n++){
  auto &r=rows[n];
  r={0,0,0,unknown,0,0,unknown,0};
  switch(e[n].kind){
  case 1:case 2:case 3:case 4:case 5:case 6:{
   int k=0;
   for(int i=flood::originCount;i>=0;i--){
    auto &o=flood::origins[i];
    if(o.x==e[n].x&&o.y==e[n].y&&o.cause==e[n].kind){k=i;break;}
   }
   r=spill(fronts[k],e[n]);
   for(int j=0;j<flood::count;j++){
    auto &s=flood::sources[j];
    if(s.x==e[n].x&&s.y==e[n].y)r.todo+=s.amount*4;
   }
   break;
  }
  case 7:
   while(wave<surge::most&&!surge::waves[wave].on)wave++;
   if(wave<surge::most){
    auto &w=surge::waves[wave++];
    r.reach=w.spacing*surge::half;r.age=w.age/mx(.01f,w.scale);
    r.todo=mx(0,w.ends()-w.age);r.left=r.todo/mx(.01f,w.scale);
   }
   break;
  case 8:case 9:
   if(region<regions::active)r=basin(regions::list[regions::moving[region++]]);
   break;
  case 10:
   while(source<reach::count&&!reach::sources[source].travelling(reach::now))source++;
   if(source<reach::count)r=river(source++);
   break;
  case 11:
   r.amount=passage::volume();
   r.todo=passage::inFlight?passage::inFlight:passage::wetCount;
   if(!passage::inFlight)r.left=(30-passage::quiet)*flowDt;
   // Still exchanging water: quiet stays at zero and says nothing.
   if(!passage::quiet)r.left=unknown;
   break;
  case 12:
   while(pool<river::lake::num){
    auto &p=river::lake::pool[river::lake::active[pool++]];
    if(ab(p.level-p.sill-.14f)>.0005f){r=reservoir(p);break;}
   }
   break;
  case 13:
   r.todo=mx(0,river::lake::remaining-river::lake::recession);
   r.left=r.todo/.55f;r.amount=-r.todo;
   break;
  case 14:r.todo=movingCount;break;
  }
 }
 return rows;
}
}}
