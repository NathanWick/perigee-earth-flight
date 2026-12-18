// Filtered copy of the flight weather channels. Evaluate on sky vertices,
// never on every ground pixel. All positions use geographic metres.
namespace cloudfield {
 constexpr float radius=6371000, period=TAU*radius;
 B data[512*256+384*256+256*256*3];
 bool ready=false;
 float east,north,sec;
 API(weatherField) B* address(){return data;}
 API(weatherReady) void enableWeatherField(){ready=true;}
 void origin(){
  east=X/.835711526f-111.7462f*(period/360)-16*params[23];
  north=Y+33.3100f*(period/360)-5*params[23];
  sec=1/mx(.12f,cos1(Y/radius+33.3100f*(TAU/360)));
 }
 float macro(int offset,int width,float u,float v){
  float x=u*width-.5f,y=mn(254.999f,mx(0,v*256-.5f));
  int j=int(y),i=int(fl(x)),a=i<0?width-1:i,b=a==width-1?0:a+1;
  B* row=data+offset+j*width;
  return mix(mix(row[a],row[b],x-i),mix(row[a+width],row[b+width],x-i),y-j)/255;
 }
 V vapor(float u,float v){
  float x=u*256-.5f,y=v*256-.5f;
  int i=int(fl(x)),j=int(fl(y));
  auto read=[](int a,int b){
   B* p=data+896*256+3*((a&255)+256*(b&255));
   return V{float(p[0]),float(p[1]),float(p[2])};
  };
  return mix(mix(read(i,j),read(i+1,j),x-i),mix(read(i,j+1),read(i+1,j+1),x-i),y-j)*(1.f/255);
 }
 float frontAt(float e,float n){
  float x=e/period,y=n/period,u=x+.5f,v=.5f-2*y;u-=fl(u);
  float a=(u-148.f/360)*4,b=(v-.1f)*3;
  float w=sm(0,3,mn(90*mn(a,1-a),60*mn(b,1-b)));
  float mass=w<1?macro(0,512,u,v):0;
  if(w>0)mass=mix(mass,macro(512*256,384,a,b),w);
  V bank=vapor(71*x-49*y,37*x+91*y);
  V billow=vapor(311*x+121*y+.14f*(bank.x-.5f),-93*x+369*y+.14f*(bank.z-.5f));
  return .69f*mass+.31f*bank.x+.31f*(billow.x-.5f);
 }
 API(frontAt) float check(float e,float n){return frontAt(e,n);}
 // Cirrus travels higher and faster than the rain-bearing layer.
 float ice(V d){
  if(!ready||cloud<-.95f||d.z<=0)return 0;
  float b=(radius+h)*d.z;
  float t=root(b*b+(10500-h)*(2*radius+h+10500))-b;
  float x=(east+d.x*sec*t-11.2f*params[23])/96000;
  float y=(north+d.y*t-3.5f*params[23])/96000;
  float value=vapor((.49f*x+.89f*y)*.43f,(.49f*y-.89f*x)*2.8f).z;
  return sm(.48f,.81f,value)*(.25f+.12f*wet)*sm(.01f,.22f,d.z);
 }
 // Same curved 1.8–5.7 km layer as flight. Only the lower portion of
 // this shell can be reached by the surface camera. Keep oblique rays.
 float through(V d,float &density,float &light){
  if(!ready||cloud<-.95f||d.z<-.041f)return 0;
  float b=(radius+h)*d.z;
  auto hit=[&](float z){return b*b+(z-h)*(2*radius+z+h);};
  float inner=hit(1800),outer=hit(5700);
  if(outer<=0)return 0;
  float lo=h<1800?root(inner)-b:0,hi=h>=1800&&b<0&&inner>=0?-b-root(inner):root(outer)-b;
  hi=mn(hi,165000);
  if(hi<=lo||lo>=145000)return 0;
  float mid=.5f*(lo+hi),dx=d.x*sec,dy=d.y;
  float e=east+dx*mid,n=north+dy*mid;
  float cover=frontAt(e,n)+.56f*cloud;
  float mask=sm(.018f,.54f,cover+.04f)*sm(165000,59000,mid);
  if(mask<=0)return 0;
  float bias=.54f*(cover-.37f)+.36f*cloud;
  float u=e/96000,v=n/96000;
  V weather=vapor((.819f*u-.574f*v)*.273f+.18f,(.574f*u+.819f*v)*.273f+.71f);
  float stratus=sm(.35f,.74f,weather.z),du=.115f*(weather.x-.5f),dv=.115f*(weather.z-.5f);
  float trans=1,lit=0;
  int count=quick?2:4;
  float optical=mn(2.1f,(hi-lo)*.000182f)*6/count;
  for(int i=0;i<count&&trans>.015f;i++){
   float t=lo+(hi-lo)*((i+.5f)/count);
   float z=sat((h+t*(d.z+.5f*t*(1-d.z*d.z)/(radius+h))-1800)/3900);
   float a=(east+dx*t)/96000,c=(north+dy*t)/96000;
   float x=a+du+.029f*(z-.5f),y=c+dv-.011f*(z-.5f);
   V f=vapor(x,y),p=vapor((.819f*a-.574f*c)*1.37f+.45f*du,(.574f*a+.819f*c)*.68f+.45f*dv);
   float curls=vapor(x*5+.08f*z,y*5+.025f*z+params[23]*.00032f).z;
   float tower=sm(.26f,.78f,p.z+.32f*(weather.x-.5f));
   float center=mix(.35f+.24f*tower,.63f,stratus)+.12f*(f.z-.5f);
   float edge=(z-center)*mix(1.62f-.94f*tower,1.92f,stratus);
   float shape=mix(f.x,p.x,.23f+.38f*stratus)+bias+.24f*(curls-.48f)*(z+1.22f)+.14f*(f.z-.5f)+.09f*(weather.y-.5f)+.19f*(tower-.5f);
   float depth=optical*sm(.39f,.71f,shape-.98f*edge*edge)*sm(0,.11f,mn(z,1-z));
   float op=1-1/(1+depth*(1+.5f*depth));
   lit+=trans*op*sat(.64f*mix(f.y,p.y,.35f)+.4f*z+.2f*curls-.25f*(1-z));
   trans*=1-op;
  }
  density=1-trans;
  light=lit/mx(.001f,density);
  return mask*density;
 }
}
