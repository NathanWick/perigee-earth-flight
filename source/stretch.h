// The river between two dams. Once the upper one is closed nothing more comes
// in, and what is left is a fixed amount of water. The emptying edge travels
// down from the upper dam as on any river, and the water it leaves behind
// gathers against the lower dam: the stage there is whatever level holds the
// amount. So a stretch with a slope runs dry at the top and fills at the foot,
// and a flat one ends level.
//
// If the river is still running into the stretch from beyond the grid, it adds
// water until the emptying edge arrives.
struct Place{watershed::Id id;int metre;float loss,most;};
constexpr int maxPlaces=16384;
Place placeRoom[2][maxPlaces],*place=placeRoom[0];int places;
bool waits(int basin){return pool[basin-1].hold>0;}
// The river's own surface here, as far as it has run dry.
float river(int i,bool most=false){
 auto &n=cells[i];auto &s=state[i];
 if(n.depth<=.001f)return n.bed;
 const float gone=s.bin<0?0:mn(n.depth,(most?place[s.bin].most:place[s.bin].loss)*4.25f);
 return mx(n.bed,n.z-gone);
}
float caught(int i){
 auto &s=state[i];const float z=pool[s.basin-1].level;
 return mx(river(i),z>=(s.pool?s.threshold:cells[i].bed)?z:cells[i].bed);
}
// Where every metre of these stretches lies along its river. Looking that up
// is slow, so ask every four metres and go straight in between.
Task<> survey(){
 constexpr int slots=2*maxPlaces;
 static short names[slots];
 memset(names,0,sizeof names);places=0;
 for(int a=0;a<num;a++)pool[active[a]].mouth=-1;
 auto name=[&](watershed::Id id,float metres){
  const int part=int(fl(metres));
  U h=seed(int(id)^int(id>>32),part)&(slots-1);
  for(;names[h];h=(h+1)&(slots-1))if(place[names[h]-1].id==id&&place[names[h]-1].metre==part)return names[h]-1;
  if(places==maxPlaces)return -1;
  place[places]={id,part,0,0};names[h]=short(++places);return places-1;
 };
 for(int t=0;t<tiles;t++){
  if(!(t&7))co_await breath();
  const int x0=tile[t].x*8,y0=tile[t].y*8;
  for(int b=0;b<4;b++){
   const int u=(b&1)*4,v=(b>>1)*4;
   auto cell=[&](int j){return t*64+u+(j&3)+(v+(j>>2))*8;};
   bool any=false;
   for(int j=0;j<16&&!any;j++)any=state[cell(j)].basin&&cells[cell(j)].depth>.001f;
   if(!any)continue;
   watershed::Id id[4];float at[4];bool same=true;
   for(int k=0;k<4;k++)same=reach::place(x0+u+(k&1)*4,y0+v+(k>>1)*4,id[k],at[k])&&id[k]==id[0]&&ab(at[k]-at[0])<9&&same;
   int last=-1;
   for(int j=0;j<16;j++){
    const int i=cell(j);auto &s=state[i];if(!s.basin||cells[i].depth<=.001f)continue;
    watershed::Id own;float metres;
    if(same)last=name(id[0],mix(mix(at[0],at[1],(j&3)*.25f),mix(at[2],at[3],(j&3)*.25f),(j>>2)*.25f));
    else if(reach::place(px(i),py(i),own,metres))last=name(own,metres);
    s.bin=short(last);
    auto &p=pool[s.basin-1];
    if(last>=0&&cells[i].depth>.3f&&edge(i)&&(p.mouth<0||s.distance>state[p.mouth].distance))p.mouth=i;
   }
  }
 }
}
// Stage of one waiting pool. `still[k]` counts the square metres that flood at
// a certain level, five centimetres apart.
constexpr int steps=1024;
void gather(Pool &p,int t,float dt){
 static int many[steps];static double sum[steps];
 memset(many,0,sizeof many);memset(sum,0,sizeof sum);
 const float top=p.sill+over,base=top-steps*.05f;
 const bool first=p.volume<0;
 double running=0,above=0;
 auto count=[&](float z,int n){
  if(z>=top)return;
  const int k=int(mx(0,(z-base)*20));if(k>=steps)return;
  many[k]+=n;sum[k]+=double(mx(z,base))*n;
 };
 for(int i=0;i<tiles*64;i++){
  auto &s=state[i];
  if(s.basin!=t+1&&s.pool!=t+1)continue;
  auto &n=cells[i];
  // Water that comes back when the upper dam lets go is not counted here.
  const float r=s.basin?river(i,true):n.bed,from=s.pool?mx(r,s.threshold):r;
  running+=r-n.bed;count(from,1);
  if(!first)continue;
  // Not under this rule before: the river had sunk without the cell.
  if(p.snap)n.level=s.basin?caught(i):p.level>=from?p.level:n.bed;
  // An older save, where whatever did not fit comes back filled.
  else if(p.older)n.level=mn(n.level,mx(n.z,n.bed));
  else if(s.fresh&&n.level<=n.z+.001f)n.level=mn(n.level,r);
  above+=n.level>from?n.level-from:mn(0,n.level-r);
 }
 for(int j=0;j<used;j++)if(shelves[j].owner==t){
  count(shelves[j].threshold,16);
  if(first)above+=16*mx(0,p.level-shelves[j].threshold);
 }
 if(first){p.volume=running+above;p.snap=p.older=false;}
 // The level at which that amount fits.
 double spare=p.volume-running,held=0;int area=0,k=0;float z=base;
 for(;k<steps;k++){
  const float next=base+(k+1)*.05f;
  const double full=double(next)*(area+many[k])-(held+sum[k]);
  if(full>=spare&&area+many[k]){
   z=mx(base+k*.05f,float((spare+held+sum[k])/(area+many[k])));break;
  }
  area+=many[k];held+=sum[k];z=next;
 }
 if(p.inflow>0){
  // The river goes on filling it at the usual pace.
  int low=0;while(low<steps&&!many[low])low++;
  z=mx(z,base+low*.05f);
  const float up=mn(top,z+p.inflow*dt*mx(.032f,mn(.17f,2300.f/(12000+area))));
  double room=0;
  for(int j=0;j<steps&&base+j*.05f<up;j++)room+=mx(0,double(up)*many[j]-sum[j]);
  p.volume=mx(p.volume,running+room);z=up;
 }
 z=mn(z,top);
 p.steady=ab(z-p.level)<.0005f?p.steady+dt:0;
 p.level=z;
}
using reach::never;
float carried;
void carry(float dt,bool now=false){
 float pause=never;
 for(int a=0;a<num;a++){
  auto &p=pool[active[a]];
  if(p.hold>0)pause=mn(pause,p.volume<0?0:p.steady<=5?.1f:1);
 }
 if(pause==never){carried=0;return;}
 if((carried+=dt)<pause&&!now)return;
 bool moved=false;
 for(int j=0;j<places;j++){
  auto &p=place[j];const float gone=reach::lossAt(p.id,p.metre+.5f);
  moved|=ab(gone-p.loss)>.0001f;p.loss=gone;p.most=mx(p.most,gone);
 }
 for(int a=0;a<num;a++){
  auto &p=pool[active[a]];if(p.hold<=0)continue;
  p.inflow=0;
  if(!meter[active[a]].up&&p.mouth>=0)p.inflow=1-sat(state[p.mouth].bin<0?0:place[state[p.mouth].bin].loss);
  gather(p,active[a],carried);
  if(moved||p.inflow>.001f)p.steady=0;
 }
 carried=0;
}
