// What an event on the ground did to whatever grew there, at any date. An
// event is one record: a shape on the map, its kind and the day (a stroke in
// regions.h, a print in tracks.h). Nothing is written to the trees under it, so
// ten thousand cost the same as one. Each works out its own fate from the
// records over its place and the date. A new kind of event is a new row here.
namespace history {
enum Kind {Burnt,Trodden,Cleared,Blown,Slid,kinds};
enum Layer {Grass,Shrub,Tree};
struct Span {float least,extra;float at(float r)const{return least+extra*r;}};
// All in days. Trees that died standing stay for `snags`,
// most of them a few years like any dead wood (succession::standing). Felled ones lie for
// `lies`. `bare` is how long the soil rests before each layer sprouts again.
struct Row {Span snags;Span lies,bare[3];};
constexpr Row table[kinds]={
 {{365,1100},{0,0},{{6,12},{45,90},{.6f*365.2425f,2.4f*365.2425f}}}, // Burnt: a tree needs a time of its own to come back
 {{0,0},{11,30},{{5,16},{14,32},{18,58}}},                        // Trodden: by a Titan's foot or fist
 {{0,0},{0,0},{{4,14},{14,32},{18,58}}},                          // Cleared: nothing is left to lie there
 {{300,1100},{20,45},{{0,0},{0,0},{24,90}}},                         // Blown: trees fall or wither, the ground keeps its cover
 {{0,0},{24,60},{{12,40},{40,90},{60,240}}}                       // Slid: by snow, mud or rock that ran downhill
};
// The wind of an explosion, by distance in radii of its crater: everything
// falls close by, then fewer and fewer. Some of those left standing are broken
// and wither. The land lets it through better in one place than in another.
constexpr float gale=7;
float gusty(float x,float y,float bx,float by,float reach){
 return root(sq(x-bx)+sq(y-by))/reach*gale*(.84f+.32f*noise(x*.011f+31,y*.011f-17));
}
float falls(float k){return sm(5.2f,2.2f,k);}
float withers(float k){return .7f*sm(6.6f,3.6f,k);}
struct Event {int day;U order;Kind kind;float x,y;bool foot;float c,s;float reach=0;bool along=false;};
constexpr int most=12;
// The land under a building that was put down on it. Nothing grows there while
// it stands, and what stood there before is back once it has left.
struct Floor {float x0,y0,x1,y1;} floors[metro::loadCap+adrift::limit];
bool built(float x,float y){
 static Plots<metro::loadCap+adrift::limit> plots;static U stamp;
 if(!metro::loadCount&&!adrift::size)return false;
 if(const U now=metro::loadPlaces.serial*104729u+adrift::places.serial+1;stamp!=now){
  stamp=now;plots.clear();int n=0;
  auto lay=[&](float x0,float y0,float x1,float y1,float z){
   // On a roof or a bridge it takes nothing from the ground.
   float top=-1e9f;
   for(int i=0;i<5;i++)for(int j=0;j<5;j++)top=mx(top,terrainZ(x0+(x1-x0)*i*.25f,y0+(y1-y0)*j*.25f));
   if(z>top+2)return;
   floors[n]={x0-.7f,y0-.7f,x1+.7f,y1+.7f};auto &f=floors[n];plots.add(n++,f.x0,f.y0,f.x1,f.y1);
  };
  for(int k=0;k<metro::loadCount;k++){
   auto &o=metro::loads[k];if(o.flying||o.lot<0)continue;
   auto &b=metro::lots[o.lot];const V d=o.shift;
   lay(b.x-b.reach()+d.x,b.y-b.depth()+d.y,b.x+b.reach()+d.x,b.y+b.depth()+d.y,metro::ground+d.z);
  }
  for(int k=0;k<adrift::size;k++){
   auto &o=adrift::houses[k];if(!o.id||o.flying)continue;
   auto &b=framewood::lots[o.id];const V d=o.shift;
   lay(b.west+d.x,b.south+d.y,b.east+d.x,b.north+d.y,terrainZ((b.west+b.east)*.5f,(b.south+b.north)*.5f)+d.z);
  }
 }
 bool yes=false;
 plots.at(x,y,[&](int k){auto &f=floors[k];yes|=x>f.x0&&x<f.x1&&y>f.y0&&y<f.y1;});
 return yes;
}
// The events over a point in the order they happened, the latest `most`.
int events(float x,float y,Event *out){
 int n=0;
 auto put=[&](Event e){
  if(n==most){if(e.order<out[0].order)return;for(int i=1;i<n;i++)out[i-1]=out[i];n--;}
  int i=n++;
  while(i&&out[i-1].order>e.order){out[i]=out[i-1];i--;}
  out[i]=e;
 };
 if(regions::healing&&regions::near(x,y)){
  auto hits=regions::at(x,y);
  for(int k=0;k<hits.n;k++){
   const int i=hits[k];auto &s=regions::list[i];
   if(regions::heals(i)&&s.distance2(x,y)<sq(s.r))put({regions::healDay[i],regions::healOrder[i],s.kind==48?Burnt:s.kind==regions::Gale?Blown:s.kind==47?Cleared:Slid,float(s.x),float(s.y),false,s.kind<47?regions::healEast[i]:1,s.kind<47?regions::healNorth[i]:0,float(s.r),s.kind<47});
  }
 }
 if(built(x,y)){out[0]={regions::day,~0u,Cleared,x,y,false,1,0};return 1;}
 tracks::over(x,y,[&](const tracks::Print &p){put({p.day,p.order,p.along?Slid:Trodden,p.x,p.y,p.r<=0,p.c,p.s,0,p.along});return false;});
 return n;
}
bool quiet(){return !regions::healing&&!tracks::occupied&&!metro::loadCount&&!adrift::size;}
// Luck of a place, so that whoever asks about a plant needs no number of it.
U spot(float x,float y){return hash(seed(fl(x*4),fl(y*4))^0x7a11edu);}
// The latest event and the days since, for ground cover. Wind spares that.
struct Last {Kind kind;float days;U id;};
bool last(float x,float y,Last &l){
 Event list[most];
 int n=quiet()?0:events(x,y,list);
 while(n&&list[n-1].kind==Blown)n--;
 if(!n)return false;
 l={list[n-1].kind,mx(0,regions::day-list[n-1].day),spot(x,y)};
 return true;
}
// Days that this layer has been growing since, below zero while it is bare.
bool regrowth(float x,float y,Layer layer,U id,float &days){
 Last l;if(!last(x,y,l))return false;
 days=l.days-table[l.kind].bare[layer].at(rand1(id+92));
 return true;
}
// The story of the tree at one place.
struct Fate {
 bool any=false;
 bool gone=false;      // no tree stands here now
 float laid=-1,lies=0; // days since it was pressed down, and how long it lies
 float from=0;         // the day its growth began, if any
 bool dead=false;      // it burnt or withered and still stands
 float died=0;         // days that it has stood dead
 float withered=-1;    // days since a blast broke it, if that is what it died of
 bool charred=false;   // the wood that lies here is black
 bool stock=false;     // it was dead already when it came down
 // When the tree that lies or withers there had begun, if not with the world.
 bool aged=false;float before=0;
 float dx=1,dy=0;      // where its top fell
};
Fate work(float x,float y,U id_){
 Fate f;Event list[most];
 const int n=events(x,y,list);
 if(!n)return f;
 const U id=spot(x,y);
 float shown=-1e9f,snag=-1e9f;int fell=0,broke=0;bool down=false,wind=false;
 for(int i=0;i<n;i++){
  auto &e=list[i];auto &row=table[e.kind];
  const bool stood=!f.any||e.day>=shown||e.day<snag;
  bool drops=row.lies.least>0,dies=row.snags.least>0;
  if(e.kind==Blown){
   // Whatever lies there or has yet to sprout is out of the wind.
   if(!stood)continue;
   const float k=gusty(x,y,e.x,e.y,e.reach);
   const U luck=hash(id^seed(int(e.x),int(e.y)));
   drops=rand1(luck)<falls(k);dies=!drops&&e.day>=snag&&rand1(luck+1)<withers(k);
   if(!drops&&!dies)continue;
  }
  const bool lying=down&&e.day<fell+f.lies;
  if(e.kind==Burnt&&lying)f.charred=true; // fire blackens what lies there
  else if(stood||e.kind==Cleared||e.kind==Burnt)down=false;
  if(stood&&(drops||e.kind==Blown)&&e.day>=snag){f.aged=f.any;f.before=f.from;}
  if(stood&&drops){
   down=true;fell=e.day;f.charred=f.stock=e.day<snag&&!wind;
   f.lies=row.lies.at(rand1(id+3));
   // Pressed outward from the middle of the foot, never quite in a row.
   float u=x-e.x,v=y-e.y;
   if(e.foot){const float a=(u*e.c+v*e.s)*.35f,b=v*e.c-u*e.s;u=a*e.c-b*e.s;v=a*e.s+b*e.c;}
   if(e.along){u=e.c;v=e.s;} // laid the way the slide went
   const float l=mx(.01f,root(u*u+v*v)),turn=(e.kind==Blown||e.along?.55f:1.7f)*(rand1(id+4)-.5f),p=cos1(turn),q=sin1(turn);
   f.dx=(u*p-v*q)/l;f.dy=(u*q+v*p)/l;
  }
  // After a burn each seed takes a time of its own.
  f.any=true;f.from=e.day+row.bare[Tree].at(rand1(e.kind==Burnt&&id_?id_+602:id+5));
  // Only a tree that stood there can stay as deadwood.
  dies&=stood;wind=dies&&e.kind==Blown;broke=e.day;
  snag=dies?e.day+row.snags.at(rand1(id+6)):-1e9f;shown=dies?snag:f.from;
 }
 const int day=regions::day;
 f.dead=day<snag;f.gone=day<shown&&!f.dead;
 if(f.dead)f.died=mx(0,day-broke);
 if(f.dead&&wind)f.withered=f.died;
 if(down&&day<fell+f.lies)f.laid=mx(0,day-fell);
 return f;
}
// Drawing asks several times in a row about the same tree.
Fate tree(float x,float y,U id=0){
 if(quiet())return {};
 static Fate kept;static float u,v;static U k,stamp;static int day=-1;
 const U now=regions::happened+regions::size*7919u+tracks::serial*104729u;
 if(u!=x||v!=y||k!=id||stamp!=now||day!=regions::day){kept=work(x,y,id);u=x;v=y;k=id;stamp=now;day=regions::day;}
 return kept;
}
// Ground that something pressed or cleared a few days ago, blade by blade.
bool bare(float x,float y){
 Last l;return last(x,y,l)&&l.kind!=Burnt&&l.days<table[l.kind].bare[Grass].at(rand1(l.id+92));
}
// Loose stones pressed in or taken away stay out of sight for a season.
bool swept(float x,float y){Last l;return last(x,y,l)&&l.kind!=Burnt&&l.days<tracks::fresh;}
bool dead(float x,float y){return tree(x,y).dead;}
bool charred(float x,float y){const Fate f=tree(x,y);return f.dead&&f.withered<0;}
// How much of the canopy is still missing, for land too far off to draw its
// trees one by one: all of it at first, none once a young forest has closed.
float open(float x,float y){
 if(quiet())return 0;
 Event list[most];const int n=events(x,y,list);
 float left=0;
 for(int i=0;i<n;i++){
  auto &e=list[i];const float days=mx(0,regions::day-e.day);
  if(e.kind==Burnt)left=0;
  else if(e.kind!=Blown)left=sm(2500,60,days);
  else{const float k=gusty(x,y,e.x,e.y,e.reach),f=falls(k);left=mx(left,mn(1,f+.6f*(1-f)*withers(k))*sm(2500,60,days));}
 }
 return left;
}
// How much bare earth shows where a slide tore the ground open or left new
// ground, 0 to 1. The edge is ragged, and grass closes it within a season.
float torn(float x,float y){
 if(!regions::healing||!regions::near(x,y))return 0;
 float left=0;auto hits=regions::at(x,y);
 for(int k=0;k<hits.n;k++){
  const int i=hits[k];auto &s=regions::list[i];
  if(!regions::heals(i)||(s.kind!=44&&s.kind!=45))continue;
  const float d=root(s.distance2(x,y))/mx(1,s.r)+.42f*(noise(x*.19f+3,y*.19f)-.5f)+.2f*(noise(x*.7f,y*.7f+5)-.5f);
  left=mx(left,(s.kind==44?.95f:.62f)*sm(.95f,.62f,d)*sm(75,20,mx(0,regions::day-regions::healDay[i])));
 }
 return left;
}
// For the maps: 1 cleared for good, 2 burnt, 3 cleared and growing back.
API(regionCover) int cover(float x,float y){
 const int c=regions::cover(x,y);
 return c?c:open(x,y)>.5f?3:0;
}
}
