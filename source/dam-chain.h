// Several dams on one stretch of river, or on two arms that share a grid.
// Each dam divides the water above it from the water below it. Solve them in
// the order of the current: a pool only starts to rise once the dam above it
// spills, and the last bed stays dry until every pool above it is full.
struct Joint {
 int above,below; // a cell in the water on either side
 int from,to;     // the labels of those stretches
 int up,touch;
 bool gone;
 float raise; // the level of a taller dam below, which will drown this one
 float x,y;   // where the water above meets the wall
 int wall;    // a cell of it
 Gauge gauge;
};
constexpr int maxStretches=250;
Joint joint[maxJoints];
int joints;
// In `mark`, positive: a stretch of open water. Negative: wall of joint -n-1.
Task<int> dams(int size){
 struct Stretch{int start;bool ends;};
 static Stretch stretch[maxStretches+1];
 int total=0;joints=0;
 co_await eachCell(size,[&](int i){mark[i]=0;state[i].side=cells[i].depth>.001f?Channel:Land;});
 for(int q=0;q<size*64;q++){
  if(!(q&8191))co_await breath();
  int i=queue[q>>6]*64+(q&63);
  if(state[i].side!=Channel||!open(i))continue;
  int n=co_await fill(i,Inlet);
  if(n<64||total==maxStretches)continue;
  auto &s=stretch[++total];s={i,false};
  for(int a=0;a<n;a++){
   int b=path[a];mark[b]=short(total);
   if(!s.ends)s.ends=cells[b].depth>.012f&&edge(b)&&running(b);
  }
 }
 constexpr short seen=-30000;
 bool failed=false;
 co_await eachCell(size,[&](int i){
  if(mark[i]||state[i].side!=Channel||open(i))return;
  struct Side{int label,touch;double x,y;};
  Side near[12];int sides=0,wall=-1,n=1;
  path[0]=i;mark[i]=seen;
  for(int a=0;a<n;a++){
   int here=path[a];
   if(wall<0&&tile[here>>6].core&&running(here))wall=here;
   for(int k=0;k<4;k++){
    int b=neighbour(here,k);if(b<0)continue;
    if(mark[b]>0){
     int s=0;while(s<sides&&near[s].label!=mark[b])s++;
     if(s==12)continue;
     if(s==sides)near[sides++]={mark[b],0,0,0};
     near[s].touch++;near[s].x+=px(b);near[s].y+=py(b);
    }else if(!mark[b]&&state[b].side==Channel&&!open(b)){mark[b]=seen;path[n++]=b;}
   }
  }
  float u,v;
  if(wall<0||sides<2||!reach::flatAxis(px(wall),py(wall),u,v))return;
  int most=0,high=-1,low=-1;float lo=1e9f,hi=-1e9f;
  for(int s=0;s<sides;s++)most=mx(most,near[s].touch);
  for(int s=0;s<sides;s++){
   auto &p=near[s];if(p.touch*5<most*2)continue; // a narrow side stream
   float along=float((p.x/p.touch-px(wall))*u+(p.y/p.touch-py(wall))*v);
   if(along<lo){lo=along;high=s;}
   if(along>hi){hi=along;low=s;}
  }
  if(high==low||hi-lo<2)return;
  const int from=near[high].label,to=near[low].label;
  int id=0;
  while(id<joints&&(joint[id].from!=from||joint[id].to!=to))id++;
  if(id==maxJoints){failed=true;return;}
  if(id==joints)joint[joints++]={stretch[from].start,stretch[to].start,from,to,-1,0,false,dry,float(near[high].x/near[high].touch),float(near[high].y/near[high].touch),wall,{}};
  joint[id].touch+=most;
  for(int a=0;a<n;a++)mark[path[a]]=short(-id-1);
 });
 // An enclosed puddle inside a wall is not a stretch of the river.
 for(int j=0;j<joints&&!failed;j++){
  auto known=[&](int label,bool up){
   if(stretch[label].ends)return true;
   for(int k=0;k<joints;k++)if(k!=j&&(up?joint[k].to:joint[k].from)==label)return true;
   return false;
  };
  if(!known(joint[j].from,true)||!known(joint[j].to,false))joint[j].gone=true;
 }
 int left=0;
 for(int j=0;j<joints;j++){
  if(joint[j].gone)continue;
  left++;
  for(int k=0;k<joints;k++)
   if(k!=j&&!joint[k].gone&&joint[k].to==joint[j].from&&(joint[j].up<0||joint[k].touch>joint[joint[j].up].touch))joint[j].up=k;
 }
 co_await eachCell(size,[&](int i){if(state[i].side!=Land)state[i].side=Channel;});
 co_return failed?0:left;
}
Task<int> survey(int size){
 int n=co_await dams(size);
 co_return n<2?0:n;
}
// The label of a wall that parts the river and one of its cells, or 0.
Task<int> barrier(int size,int &wall,int &count){
 count=co_await dams(size);
 if(count)for(int j=0;j<joints;j++)if(!joint[j].gone){wall=joint[j].wall;co_return -j-1;}
 co_return 0;
}
// Returns false if the dams have no clear order. Then the caller goes on with
// its single cut, as for one dam.
Task<bool> chain(int size){
 int order[maxJoints],n=0;bool placed[maxJoints]={};
 for(bool more=true;more;){
  more=false;
  for(int j=0;j<joints;j++){
   if(joint[j].gone||placed[j]||(joint[j].up>=0&&!placed[joint[j].up]))continue;
   placed[j]=more=true;order[n++]=j;
  }
 }
 for(int j=0;j<joints;j++)if(!joint[j].gone&&!placed[j])co_return false;
 co_await eachCell(size,[&](int i){auto &s=state[i];s.pool=s.basin=0;s.feeder=s.arrival=-1;s.turn=0;s.role=s.side;});
 auto below=[&](int j,int k){for(;k>=0;k=joint[k].up)if(k==j)return true;return false;};
 // Forget what the solution of one dam wrote, before it is solved again.
 auto undo=[&](int j)->Task<>{
  co_await eachCell(size,[&](int i){
   auto &s=state[i];
   if(s.turn!=j+1)return;
   s.turn=0;s.pool=s.basin=0;s.feeder=s.arrival=-1;cells[i].head=dry;
   if(s.side!=Land)s.side=s.role=Channel;
  });
 };
 // `tail`: whose bed runs on past this wall, because water gets round it.
 bool any=false;
 // Which dams get drowned seldom changes between two strokes. Start from the
 // last answer, and solve again only where it turns out different.
 struct Known{float x,y,raise;};
 auto leads=[&](int j){for(int k=0;k<joints;k++)if(!joint[k].gone&&joint[k].up==j)return true;return false;};
 static Known known[maxJoints];static int knownCount;
 for(int j=0;j<joints;j++)for(int k=0;k<knownCount;k++)
  if(!joint[j].gone&&leads(j)&&sq(known[k].x-joint[j].x)+sq(known[k].y-joint[j].y)<60*60)joint[j].raise=known[k].raise;
 int tail[maxJoints];
 for(int j=0;j<joints;j++)tail[j]=-1;
 auto claim=[&](int j,int start,Side to)->Task<>{
  int count=co_await fill(start,Held,state[start].side);
  for(int a=0;a<count;a++){
   int i=path[a];auto &s=state[i];
   s.side=s.role=to;s.turn=j+1;s.pool=s.basin=0;s.feeder=s.arrival=-1;cells[i].head=dry;
  }
 };
 int tries=0;
 for(int a=0;a<n;a++){
  int j=order[a];auto &d=joint[j];
  if(d.gone)continue;
  auto run=[&](bool dryBelow,float cap,bool returns)->Task<Cut>{
   co_await undo(j);
   turn=j+1;
   co_await eachCell(size,[&](int i){if(state[i].side!=Land)state[i].side=Channel;});
   co_await claim(j,d.above,Inlet);
   co_await claim(j,d.below,Outlet);
   for(int k=0;k<joints;k++)if(tail[k]==j||(dryBelow&&k!=j&&!joint[k].gone&&below(j,k)))co_await claim(j,joint[k].below,Outlet);
   Cut cut;cut.high=d.above;cut.low=d.below;
   cut=co_await measure(size,cut,-j-1);
   co_await breath();
   for(int q=0;q<size;q++)meter[queue[q]].station=-1;
   raise=d.raise;
   if(cut.high>=0)co_await solve(size,cut,cap,returns);
   raise=dry;
   d.gauge=meter[queue[0]];
   co_await breath();
   co_return cut;
  };
  float cap=-dry;bool returns=true;
  auto cut=co_await run(false,cap,returns);
  if(d.gauge.station>=0&&!d.gauge.diverts){
   auto way=co_await lake::escape(size,d.gauge.crest,d.gauge.datum,d.gauge.station,cut.low);
   // Round the end of a drowned dam lies the lake that drowns it.
   if(d.raise>dry&&way.returns)d.gauge.brim=mx(d.gauge.datum,mn(d.gauge.brim,way.level-lake::over));
   else if(way.level<d.gauge.crest+lake::over){cap=way.level-lake::over;returns=way.returns;co_await run(false,cap,returns);}
  }
  auto &g=d.gauge;
  if(g.station<0){
   // Water still finds its way round this one.
   co_await undo(j);d.gone=true;
   for(int k=0;k<joints;k++)if(joint[k].up==j)joint[k].up=d.up;
   if(d.up<0)continue;
   for(int k=0;k<joints;k++)if(tail[k]==j)tail[k]=d.up;
   tail[j]=d.up;joint[d.up].raise=dry;
   while(order[a]!=d.up)a--;
   a--;continue;
  }
  // A pool that will drown the dam above it. In the end the two are one lake.
  if(int u=d.up;u>=0&&joint[u].gauge.station>=0){
   float level=!g.diverts&&g.crest>joint[u].gauge.brim+.001f?g.crest:dry;
   if(ab(level-joint[u].raise)>.001f&&tries<2*maxJoints){
    tries++;joint[u].raise=level;
    while(order[a]!=u)a--;
    a--;continue;
   }
  }
  any=true;
  if(g.diverts||(g.spills&&g.passing<=0)||!g.spills){
   // The river leaves here for good, so every bed below stays dry.
   bool more=false;
   for(int k=0;k<joints;k++)if(k!=j&&!joint[k].gone&&below(j,k))more=true;
   if(more){
    co_await run(true,cap,returns);
    for(int k=0;k<joints;k++)if(k!=j&&!joint[k].gone&&below(j,k))joint[k].gone=true;
   }
  }
 }
 turn=0;knownCount=0;
 for(int j=0;j<joints;j++)if(!joint[j].gone)known[knownCount++]={joint[j].x,joint[j].y,joint[j].raise};
 co_await eachCell(size,[&](int i){state[i].side=state[i].role;});
 // Each tile answers for the dam whose water it holds, or else the nearest.
 for(int q=0;q<size;q++){
  int t=queue[q],best=-1;
  for(int i=t*64;i<t*64+64&&best<0;i++)if(state[i].turn)best=state[i].turn-1;
  if(best<0){
   float distance=1e30f;
   for(int j=0;j<joints;j++){
    auto &g=joint[j].gauge;if(joint[j].gone||g.station<0)continue;
    float d=sq(tile[t].x*8+4-g.x)+sq(tile[t].y*8+4-g.y);
    if(d<distance){distance=d;best=j;}
   }
  }
  meter[t]=best<0||joint[best].gauge.station<0?Gauge{-1,0,0,false,false}:joint[best].gauge;
 }
 for(int j=0;j<joints;j++){
  auto &d=joint[j];if(d.gone||d.gauge.station<0)continue;
  meter[d.gauge.station>>6]=d.gauge;
 }
 for(int j=0;j<joints;j++){
  auto &d=joint[j];if(d.gone||d.gauge.station<0)continue;
  auto &g=meter[d.gauge.station>>6];
  if(d.up>=0&&joint[d.up].gauge.station>=0){
   g.up=(joint[d.up].gauge.station>>6)+1;
   if(joint[d.up].raise>dry)meter[joint[d.up].gauge.station>>6].down=(d.gauge.station>>6)+1;
  }
 }
 co_return any;
}
