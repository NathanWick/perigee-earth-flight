// A compass search reads the generator and the existing edit journals.
// It never moves the camera or creates agents. Each call visits one small
// part of an outward square spiral, independently of the rendering budget.
namespace fieldGuide {
constexpr int batch=128;
constexpr int capacity=batch*2+woodland::grounds::capacity+512;
float results[1+capacity*4];
enum Layer { Wildlife, DenseTrees, Trees, SmallBrush, LargeBrush, Outcrops, Caves, Tufts, TubeOre };
constexpr int steps[]={41,5,19,3,9,13,16384,1,24};
API(guideStep) int step(int layer){return layer>=0&&layer<=TubeOre?steps[layer]:0;}
API(guideScan) float* scan(int layer,int type,float x,float y,int start,int count,float range){
 int used=0;
 results[0]=0;
 int span=step(layer);
 if(!span||start<0||start>10000000||count<=0||range<=0)return results;
 auto add=[&](float a,float b,float u=0,float v=0){
  if(sq(a-x)+sq(b-y)>sq(range)||used>=capacity)return;
  float* p=results+1+4*used++;
  p[0]=a;p[1]=b;p[2]=u;p[3]=v;
 };
 auto wild=[&](nature::Site p,bool signature){
  if(sq(p.x-x)+sq(p.y-y)>sq(range)||modified(fl(p.x),fl(p.y))||!nature::suitable(type,p.x,p.y))return;
  int n=nature::colonySize(type,p,signature);
  for(int i=0;i<n;i++){
   U key=bonds::key(hash(p.id+4117*i),type);
   if(bonds::unavailable(key))continue;
   bool pet=false;
   for(int j=0;j<bonds::nPets&&bonds::identity(bonds::pets[j]);j++)
    if(bonds::identity(bonds::pets[j])==key){pet=true;break;}
   if(!pet){add(p.x,p.y);return;}
  }
 };
 auto tree=[&](Fir p,U id){
  if(!p.h||sq(p.x-x)+sq(p.y-y)>sq(range)||grove::gone(p.x,p.y)||woodland::blocked(p)||
     history::dead(p.x,p.y)||succession::snag(id,p.x,p.y)||weather::bare(p.x,p.y))return;
  // Below 0 asks for a tree of any kind.
  if(type<0||treeKind(p.x,p.y,p.h,id,terrainZ(p.x,p.y))==type)add(p.x,p.y);
 };
 if(layer==Wildlife){
  if(!zoo::enabled(type))return results;
  if(!start&&!planet::id){
   nature::init();
   wild(nature::places[type],true);
   if(type==1)wild(nature::greenElk,false);
   if(type==26)wild(nature::summitDeer,false);
  }
 }
 if(layer==Trees&&!start){
  planted([&](Fir p,U id,int){tree(p,id);return false;});
  woodland::grounds::each(tree);
 }
 if(layer==Tufts){
  for(int i=0;i<woodland::tuftCount;i++){
   auto p=woodland::tufts[i];add(p[0],p[1]);
  }
  results[0]=used;return results;
 }
 auto cave=layer==TubeOre?hollows::site(x,y):hollows::Site{};
 if(layer==TubeOre&&(!hollows::zone(cave)||land(x,y)<=.92f))return results;
 int cx=fl(x/span+(layer==Caves?.5f:0)),cy=fl(y/span+(layer==Caves?.5f:0));
 for(int h=start;h<start+mn(batch,count);h++){
  int r=int((root(h)+1)*.5f),side=2*r,k=h-(side-1)*(side-1);
  int i=cx,j=cy;
  if(r){
   if(k<side){i+=k-r;j-=r;}
   else if(k<side*2){i+=r;j+=k-side-r;}
   else if(k<side*3){i+=r-k+side*2;j+=r;}
   else{i-=r;j+=r-k+side*3;}
  }
  if(layer==Wildlife){
   nature::Site p;
   if(nature::localSpecies(i,j,x,y,sq(range),p)==type)wild(p,false);
  }else if(layer==DenseTrees){
   if(auto p=woodland::at(i,j))tree(p->tree,p->id);
  }else if(layer==Trees){
   Fir p;if(firAt(i,j,p))tree(p,seed(i,j));
  }else if(layer==SmallBrush||layer==LargeBrush){
   woodland::Patch p;
   // 0 is a bush and 1 a bare rock. 2 to 4 are rocks with one copper, iron or
   // quartz ore.
   if(woodland::patchAt(i,j,layer-SmallBrush,p,range,x,y,false)&&p.size>.05f&&(type>1?p.rock&&p.ore==type-1:p.rock==bool(type)&&!p.ore))
    add(p.x,p.y,i,j);
  }else if(layer==Outcrops){
   float a,b,dx,dy;U id;
   if(hollows::outcrop(i,j,x,y,range+.72f,a,b,id,dx,dy)&&(type<0||int(hash(id)%3)==type))add(a,b,fl(a),fl(b));
  }else if(layer==Caves){
   auto m=hollows::mouth(i,j);
   if(!m.valid||(type>0&&type!=1+m.lava))continue;
   // The exit at the far end is a walkable portal too. Keep the survey
   // origin for addressing the chest journal from either direction.
   add(m.x,m.y,m.x,m.y);
   add(m.x,m.y+hollows::length,m.x,m.y);
  }else if(layer==TubeOre){
   int row=(int(fl(cave.y/span))+((h&1)?(h+1)/2:-h/2))*span;
   if(row<0||row>=hollows::length)continue;
   for(int lane=0;lane<2;lane++){
    hollows::Pocket p;
    if(hollows::wallPocket(cave,x-cave.x,y-cave.y,row,lane,p)&&(type<0||int(hash(p.id)%3)==type))
     add(p.x,p.y,fl(p.x),fl(p.y));
   }
  }
 }
 results[0]=used;return results;
}
}
