// Construction and irrigation queries. Inputs and results are litres.
// The water solvers own cubic metres on one-square-metre columns.
namespace hydraulics {
struct Bore{float depth,capacity;};
bool site(double x,double y){
 return !planet::id&&x>=-3e7&&x<=3e7&&y>=-11e6&&y<=11e6;
}
// Estimate the water table at construction, without creating or filling
// a well. Recharge comes from precipitation and infiltration. Incised
// slopes drain to lower ground. A thin cave roof cannot retain a column.
Bore survey(float x,float y){
 constexpr Bore dry={-1,0};
 if(!site(x,y)||land(x,y)<.6f||waterDepth(x,y)>.05f)return dry;
 float z=terrainZ(x,y),cover=strata::cover(x,y);
 if(cover<1.5f)return dry;
 float low=z;
 for(int i=0;i<4;i++)low=mn(low,terrainZ(x+16*runoff::dx[i],y+16*runoff::dy[i]));
 float wet=mix(.59f,district::weatherAt(x,y).wet,district::earthWeight(x,y));
 float recharge=wet*(1-.78f*dryland(x,y))*(1-.65f*polar(y));
 // Use the same nearby liquid columns as plant roots. Never count the
 // wetness index as a second water supply in the surface grid.
 recharge=mx(recharge,.85f*orchard::moisture(x,y,z));
 float soil=sat(.45f+.45f*noise(x*.019f,y*.019f)+.09f*sculpt::offset(x,y));
 float storage=recharge*soil*sm(15,0,z-low);
 float depth=1.35f+10*(1-sat(2*storage))+.28f*(z-low);
 if(storage<.095f||depth>10||cover<depth+.6f)return dry;
 return {depth,120+2300*storage};
}
API(wellDepth) float wellDepth(float x,float y){return survey(x,y).depth;}
API(wellCapacity) float wellCapacity(float x,float y){return survey(x,y).capacity;}
bool valid(double x,double y,float z,float litres){
 return site(x,y)&&z>=-30000&&z<=30000&&litres>=.001f&&litres<=3000000;
}
bool underground(int x,int y,float z){
 return terrainCeiling(x+.5f,y+.5f,z+.12f)<9999;
}
API(pourLitres) float pourLitres(double x,double y,float z,float litres){
 if(!valid(x,y,z,litres))return 0;
 int i=__builtin_floor(x),j=__builtin_floor(y);
 float dose=litres/1000;
 bool ok=underground(i,j,z)?runoff::passage::addDose(i,j,z,1,true,dose):
  runoff::flood::deposit(i,j,dose);
 return ok?litres:0;
}
// Only a connected river, live spring or the sea has a supply boundary.
// First debit stored water, even if the donor is a sleeping cell. Closed
// lakes start with their surveyed inventory once and remain dry when spent.
API(drawLitres) float drawLitres(double x,double y,float z,float litres){
 if(!valid(x,y,z,litres))return 0;
 using namespace runoff;
 int i=__builtin_floor(x),j=__builtin_floor(y);
 float dose=litres/1000;
 if(underground(i,j,z)){
  passage::refresh();
  passage::gather(i,j,z-.2f,z+.2f,false,true);
  auto *a=passage::at(i,j,z);
  if(!a||a->roof>=strata::sky)return 0;
  if(a->extra>0){
   float taken=mn(dose,a->extra);
   a->extra-=taken;passage::wakeAround(*a);passage::quiet=0;
   return taken==dose?litres:taken*1000;
  }
  if(!a->stream||a->basin||passage::springs::waiting(*a))return 0;
  return mn(litres,mx(0,a->n.level-a->n.bed)*1000);
 }
 bool closed=flood::discover(i,j);
 int k=flood::id(i,j);
 if(k>=0&&flood::pool[k].water>0){
  float taken=flood::withdraw(k,dose);
  return taken==dose?litres:taken*1000;
 }
 if(closed||flood::standingDepth(i,j)>0)return 0;
 float depth=waterDepth(i,j);
 if(depth<=.0001f)return 0;
 auto b=habitat(i,j);
 bool sea=land(i,j)<.12f||regions::tide(i,j)||(b.kind==9&&stream(b)<0);
 bool river=(reach::streamId(b)>=0&&stream(b)<0)||district::channel(i,j)<0;
 if(!sea&&!river)return 0;
 return mn(litres,depth*1000);
}
}
