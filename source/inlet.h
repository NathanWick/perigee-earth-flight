// Couple the one-metre and regional surveys at a submerged face. The
// head search has already rejected every disconnected cell and sill.
// Follow that exact path back to the supplier, measuring the narrowest
// cross section. A finite lake spends its own inventory in flood.h.
bool throat(int gauge,int source,float head,regions::Inlet &out){
 float discharge=1e30f;
 for(int i=gauge;i!=source;i=river::towardOutlet[i]){
  int prev=river::towardOutlet[i];
  float d=head-cells[i].bed;
  if(d<=.012f)return false;
  int side=river::px(prev)!=river::px(i)?2:0;
  float area=d,width=1;
  // Measure both banks across the direction of travel. Beyond eight
  // metres each way the regional survey usually resolves the channel.
  for(int k=side;k<side+2;k++){
   int j=i;
   for(int t=0;t<8;t++){
    j=neighbour(j,k);
    if(j<0||cells[j].bed>=head||cells[j].head<=cells[j].bed)break;
    area+=head-cells[j].bed;width++;
   }
  }
  float depth=area/width,q=area*root(g*depth);
  if(q<discharge){out.width=width;out.depth=depth;discharge=q;}
 }
 return out.width>0;
}
// Join the first submerged point on the uncut local grade to the
// regional lattice. Require a continuous underwater path into the bowl.
int join(const Stroke &s,float x,float y,float head){
 float pitch=s.r/float(half);
 float r=mx(pitch,root(s.distance2(x,y)));
 int j=s.cell(x+(s.x-x)*pitch/r,y+(s.y-y)*pitch/r);
 if(s.ocean[j]==1)return -1;
 float u=s.x+(j%side-half)*pitch,v=s.y+(j/side-half)*pitch;
 for(int t=1;t<=16;t++)if(bed(mix(x,u,t/16.f),mix(y,v,t/16.f))>=head)return -1;
 return j;
}
void inlets(int size){
 // An interrupted wave with no delivered water can be discarded.
 // Recheck the remaining clocks after the fine grid has been solved.
 bool reschedule=false;
 for(int j=0;j<regions::size;j++){
  auto &s=regions::list[j];
  if(!s.inlet.width)continue;
  if(s.front){reschedule=true;continue;}
  auto &n=cells[s.inlet.gauge];
  if(n.head>n.bed)continue;
  s.inlet={};
  regions::resolve(s);resolve();
 }
 if(reschedule)schedule();
 for(int q=0;q<size;q++){
  int id=queue[q];auto &t=tile[id];
  if(!t.core)continue;
  for(int k=0;k<64;k++){
   int i=id*64+k,source=river::path[i];
   auto &n=cells[i];auto &a=cells[source];
   if(i==source||n.head<=n.bed||a.finite||a.depth<=.001f)continue;
   int x=river::px(i),y=river::py(i);
   if(!regions::near(x,y))continue;
   bool ocean=land(river::px(source),river::py(source))<.046f;
   float head=ocean?0:a.head;
   if(n.z>=head-.012f||cells[river::towardOutlet[i]].z<head-.012f)continue;
   if(a.bed>=head||(!ocean&&!river::running(source)))continue;
   auto hits=regions::at(x,y);
   for(int h=0;h<hits.n;h++){
    const int j=hits[h];
    auto &s=regions::list[j];
    if(s.kind!=44||(s.end&&(!s.inlet.width||s.front||s.inlet.gauge!=i))||s.distance2(x,y)>=sq(s.r)||s.ocean[s.cell(x,y)]==1)continue;
    regions::Inlet candidate={i,0,head};
    if(!throat(i,source,head,candidate))continue;
    if(s.inlet.head==head&&s.inlet.depth==candidate.depth&&s.inlet.width==candidate.width)continue;
    candidate.node=join(s,x,y,head);
    if(candidate.node<0)continue;
    s.inlet=candidate;
    regions::resolve(s);resolve();
   }
  }
 }
}
