// Passive F3 inspection. Read the same one-square-metre columns as the
// terrain and cave renderers. Do not create a patch or touch outlet meters.
namespace waterMeter {
enum Kind {Unknown, Ocean, River, Lake, Stored, Spring};
double reading[4];
API(surveyWaterVolume) double* measure(int x,int y,float feet){
 constexpr int radius=5;
 bool below=terrainCeiling(x+.5f,y+.5f,feet+.12f)<9999;
 double volume=0;
 int nearest=100;Kind source=Unknown;bool rim=false;
 for(int j=-radius;j<=radius;j++)for(int i=-radius;i<=radius;i++){
  int d=i*i+j*j;if(d>radius*radius)continue;
  int a=x+i,b=y+j;
  float line=strata::flowstone::level(a,b,feet);
  bool chamber=line>-1e6f;
  if(!chamber&&below)continue;
  float depth=chamber?line-footing(a,b,line+.025f):waterDepth(a,b);
  if(depth<=0)continue;
  volume+=depth;
  if(d+2*mx(ab(i),ab(j))+1>radius*radius)rim=true;
  if(d>=nearest)continue;
  nearest=d;
  if(chamber){
   auto layer=runoff::passage::at(a,b,feet);
   if(layer)source=layer->stream?Spring:layer->extra>0?Stored:Unknown;
   else source=strata::section(a,b,strata::band(feet)).still?Lake:Spring;
  }else{
   auto region=habitat(a,b);
   if(regions::tide(a,b)||land(a,b)<.046f||(region.kind==9&&stream(region)<0))source=Ocean;
   else if(runoff::flood::standingDepth(a,b)>0)source=Lake;
   else if((runoff::reach::streamId(region)>=0&&stream(region)<0)||district::channel(a,b)<0)source=River;
   else source=runoff::flood::water(a,b)>0?Stored:Unknown;
  }
 }
 reading[0]=volume;reading[1]=source;reading[2]=rim;reading[3]=below;
 return reading;
}
}
