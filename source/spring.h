// A generated spring is a single supply, not a source on each wet metre.
// Reconstruct only reaches touched by edits. Keep other air intervals in
// the same column independent, including the surface above the ceiling.
namespace springs {
enum Route {Unknown,Channel,Upstream,Downstream,Bank,Spill};
int members[capacity],wave[capacity],parent[capacity];
template<class F>void neighbours(Layer &a,F fn){
 for(int k=0;k<4;k++)each(a.x+dx[k],a.y+dy[k],[&](Layer &b){
  if(mn(a.roof,b.roof)>mx(a.n.bed,b.n.bed)+.025f)fn(b);
 });
}
bool open(const Layer &a){return a.n.bed+.005f<a.natural;}
void trace(int start,int side){
 int n=1;wave[0]=start;layer[start].route=side;
 for(int i=0;i<n;i++)neighbours(layer[wave[i]],[&](Layer &b){
  if(b.route!=Channel||!open(b))return;
  b.route=side;wave[n++]=int(&b-layer);
 });
}
void reach(int first,bool remember){
 int high=-1,low=-1,n=1;
 members[0]=first;layer[first].route=Channel;
 // Traverse the natural, meandering bed through the edited cross section
 // until the still basin. The gradient, not the viewing direction, picks
 // the spring end. Closed cells remain part of this original footprint.
 for(int j=0;j<n;j++){
  int i=members[j];auto &a=layer[i];
  if(open(a)){
   if(high<0||a.natural>layer[high].natural)high=i;
   if(low<0||a.natural<layer[low].natural)low=i;
  }
  for(int k=0;k<4;k++)gather(a.x+dx[k],a.y+dy[k],a.natural-1,a.natural+5,remember,true);
  neighbours(a,[&](Layer &b){
   if(!b.stream||b.route||ab(b.natural-a.natural)>.35f)return;
   b.route=Channel;members[n++]=int(&b-layer);
  });
 }
 if(high<0||high==low)return;
 trace(high,Upstream);
 if(layer[low].route==Upstream)return; // There is still an open gap.
 trace(low,Downstream);
 // Find the lowest pass back into the tailwater. Include uncut banks
 // around the actual obstruction so a side spill beats a taller crest.
 int count=n;
 for(int j=0;j<n;j++){
  auto &a=layer[members[j]];
  if(a.route!=Channel||open(a))continue;
  for(int y=a.y-4;y<=a.y+4;y++)for(int x=a.x-4;x<=a.x+4;x++){
   gather(x,y,a.natural-1,a.natural+4,remember,true);
   each(x,y,[&](Layer &b){
    if(b.route||b.basin||b.stream||b.external||b.source>b.n.bed||b.roof>=strata::sky||
       b.n.bed>a.natural+4||b.roof<a.natural+.15f)return;
    b.route=Bank;members[count++]=int(&b-layer);
   });
  }
 }
 int sizeQ=0;
 for(int j=0;j<count;j++){
  int i=members[j];auto &a=layer[i];
  parent[i]=-1;a.n.spill=1e7f;
  if(a.route==Upstream){
   a.n.spill=a.natural;wave[sizeQ++]=i;
  }
 }
 // Label correcting minimax search. Use the work queue only during
 // reconstruction. Fluid ticks visit the active front, not the graph.
 int start=0,end=sizeQ,exit=-1;
 while(start<end){
  int i=wave[(start++)&mask];auto &a=layer[i];
  a.scanned=absent;
  neighbours(a,[&](Layer &b){
   if(b.route!=Channel&&b.route!=Bank&&b.route!=Downstream)return;
   float line=mx(a.n.spill,b.n.bed);
   if(line+.015f>=mn(a.roof,b.roof)||line>=b.n.spill)return;
   int at=int(&b-layer);
   b.n.spill=line;parent[at]=i;
   if(b.route==Downstream){
    if(exit<0||line<layer[exit].n.spill)exit=at;
   }else if(b.scanned==absent){b.scanned=1;wave[(end++)&mask]=at;}
  });
 }
 float crest=exit<0?layer[high].natural:layer[exit].n.spill;
 int gauge=-1;
 for(int i=exit;i>=0;i=parent[i]){
  auto &a=layer[i];
  if(a.route==Upstream){gauge=i;break;}
  if(i!=exit)a.route=Spill;
 }
 // Still water at the outlet limits drawdown. Until water actually
 // reaches the lip the downstream bed drains instead of replenishing.
 float tailwater=layer[low].natural;
 for(int j=0;j<count;j++){
  int i=members[j];auto &a=layer[i];auto &p=a.n;
  if(a.route==Upstream){
   a.regulated=true;
   p.head=mn(a.roof-.015f,mx(a.natural,crest+.09f));
   a.stage=crest;
  }else if(a.route==Downstream||a.route==Spill){
   a.regulated=true;a.gate=gauge;
   a.stage=mx(p.bed,tailwater);
   p.head=gauge<0?a.stage:a.route==Spill?mn(a.roof-.015f,mx(p.bed+.07f,crest+.07f)):a.natural;
  }else if(a.route==Bank&&p.bed<crest&&p.spill<=crest){
   a.regulated=true;a.gate=gauge;a.stage=p.bed;
   p.head=mn(a.roof-.015f,crest+.05f);
  }
 }
}
void solve(bool remember){
 int seeds=size;
 for(int i=0;i<seeds;i++){
  auto &a=layer[i];
  if(a.stream&&a.edited&&!a.route)reach(i,remember);
 }
 // Reopening a stream also restores the previously drained cells.
 for(int i=0;i<size;i++){
  auto &a=layer[i];
  if(a.stream&&!a.regulated&&ab(a.n.level-a.n.head)>.0005f)a.regulated=true;
 }
}
bool waiting(const Layer &a){
 return a.gate>=0&&layer[a.gate].n.level+.0005f<layer[a.gate].stage;
}
void advance(Layer &a){
 auto &n=a.n;
 float target=waiting(a)?a.stage:n.head;
 if(target<n.level)advanceChannel(n,target,absent,0,flowDt);
 else if(a.route==Upstream)n.next=mn(target,n.level+river::rise*flowDt);
 else advanceChannel(n,target,target,mx(0,target-n.bed),flowDt);
}
}
