// A surveyed body with no river axis or sea connection is a finite
// initial condition. Discover its connected footprint on first contact,
// even if the edit or the pour touches just one metre at the shore.
float standingDepth(int x,int y){
 auto b=habitat(x,y);
 // Salinity does not establish a hydraulic connection. An enclosed
 // lagoon and a bathing pool both spend their surveyed depth once.
 float edge=commons::bank(x,y);
 if(b.w){
  float r=stream(b);
  if(r<0&&reach::streamId(b)>=0)return 0;
  edge=mn(edge,r);
 }
 if(edge>=0||land(x,y)<.12f||district::channel(x,y)<0)return 0;
 return basinDepth(x,y,edge,false);
}
bool discover(int x,int y){
 int n=id(x,y);
 if(n>=0&&pool[n].natural)return true;
 if(!standingDepth(x,y))return false;
 if(!on){on=true;focus(x,y);}
 since=0;
 int start=lakeCount;
 auto add=[](int i,int j){
  int k=id(i,j);
  if(k>=0&&pool[k].natural)return;
  float d=standingDepth(i,j);if(!d)return;
  k=id(i,j,true);if(k<0)return;
  auto &p=pool[k];
  p.natural=d;p.water+=d;
  if(!p.deep){p.deep=true;lakeCells[lakeCount++]=k;}
 };
 add(x,y);
 for(int t=start;t<lakeCount;t++){
  int k=lakeCells[t];auto &a=patches[k>>6];
  int u=a.x*8+(k&7),v=a.y*8+((k>>3)&7);
  for(int j=0;j<4;j++)add(u+dx[j],v+dy[j]);
 }
 if(start==lakeCount)return false;
 regroup=true;wake();++layout;
 return true;
}

// A deep, connected, undisturbed interior has one hydrostatic level.
// Only its perimeter and the disturbed channels need face-by-face flux.
// Rebuild connectivity after earthworks so a wall cannot transfer water
// between its two sides. Never group a dry shoal or an elevated bed.
struct Body{double volume,bed;int area;float highest;};
Body bodies[capacity*64+1];
int groups;
void groupLakes(){
 regroup=false;groups=0;
 int kept=0;
 for(int i=0;i<lakeCount;i++){
  int k=lakeCells[i];auto &p=pool[k];
  // A front that has moved on leaves dry ground, not a lake to revisit.
  if(!p.natural&&p.water<=0){p.deep=p.rim=false;p.group=0;continue;}
  lakeCells[kept++]=k;
  if(patches[k>>6].resting){p.group=0;p.rim=false;continue;}
  support(k);p.rim=false;
  p.group=p.water>(p.natural?.015f:p.age>=poolTime?film:.22f)&&!p.wall&&!p.bore?-1:0;
  if(!p.group&&p.water>0)list(k);
 }
 lakeCount=kept;
 auto *queue=members;
 for(int i=0;i<lakeCount;i++){
  int first=lakeCells[i];if(pool[first].group!=-1)continue;
  pool[first].group=++groups;
  queue[0]=first;int end=1;
  for(int t=0;t<end;t++){
   int k=queue[t];auto &p=pool[k];
   for(int j=0;j<4;j++){
    int b=beside(k,j);
    if(b<0||!pool[b].group){p.rim=true;continue;}
    auto &q=pool[b];
    float head=p.support+p.water,other=q.support+q.water;
    // A cascade has a free face. Pool only through a drowned sill.
    if(mn(head,other)<mx(p.support,q.support)+.01f||ab(head-other)>((p.age>=poolTime||q.age>=poolTime)?.035f:.65f)){
     p.rim=true;continue;
    }
    if(pool[b].group==-1){pool[b].group=groups;queue[end++]=b;}
   }
   if(p.rim)list(k);
  }
 }
 collectMembers();
}
void balanceLakes(){
 for(int i=1;i<=groups;i++)bodies[i]={0,0,0,dry};
 for(int i=0;i<memberCount;i++){
  auto &p=pool[members[i]];
  auto &b=bodies[p.group];b.volume+=p.water;b.bed+=p.support;b.area++;
  b.highest=mx(b.highest,p.support);
 }
 // Drop exposed banks from the average before dividing up the water.
 // Carry the rounding remainder between metres, never create a film.
 // Most pools have no exposed banks. A single upper bound per body
 // avoids another full pass over the submerged interior on those ticks.
 bool exposed=false;
 for(int i=1;i<=groups;i++){
  auto &b=bodies[i];
  if(b.highest*b.area>=b.volume+b.bed){exposed=true;break;}
 }
 while(exposed){
  exposed=false;
  for(int i=0;i<memberCount;i++){
   auto &p=pool[members[i]];if(!p.group)continue;
   auto &b=bodies[p.group];
   if(p.support*b.area<b.volume+b.bed)continue;
   b.bed-=p.support;b.area--;p.group=0;p.water=0;
   patches[members[i]>>6].stamp=epoch+1;
   exposed=regroup=true;
  }
 }
 for(int i=0;i<memberCount;i++){
  int k=members[i];auto &p=pool[k];if(!p.group)continue;
  auto &b=bodies[p.group];
  float d=mx(0,float((b.volume+b.bed)/b.area-p.support));
  if(d!=p.water)patches[k>>6].stamp=epoch+1;
  if(d<.01f||(p.age>=poolTime&&d<=film))regroup=true;
  p.water=d;b.volume-=d;b.bed-=p.support;b.area--;
 }
}
