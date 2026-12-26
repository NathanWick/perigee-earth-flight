// Daily sunlight integral over a level horizon. The orbital phase comes
// from the world clock. A separate lagged declination models heat storage.
// Rebuild a latitude table only when the Sun moves, never per leaf.
namespace climate {
struct Response {float temperature,hours,sun,growth,frost;bool ice;float snow;};
struct Band {float mean,hours,energy,peak;};
bool enabled;
Band belts[181];
float declination,lagged,solarHeight=2;
API(habitatLight) void light(float altitude){solarHeight=altitude;}
// Always day shows a high sun at any hour. 2 when the sky is the real one.
float shownHeight=2;
API(shownLight) void shown(float altitude){shownHeight=altitude;}
float sunset(float x){
 // acos over [-1,1]. Handle the days without a sunrise or sunset first.
 if(x<=-1)return PI;
 if(x>=1)return 0;
 float a=ab(x);
 float h=(((.074261f-.0187293f*a)*a-.2121144f)*a+1.5707288f)*root(1-a);
 return x<0?PI-h:h;
}
void orbit(float decl,float delayed){
 enabled=true;declination=decl;lagged=delayed;
 for(int i=0;i<=180;i++){
  float lat=(i-90)*(PI/180),s=sin1(lat);
  float a=s*sin1(decl),b=mx(.000001f,cos1(lat)*cos1(decl));
  float h=sunset(-a/b),annual=29+recipe::warmth-48*sq(s);
  belts[i]={annual+44*s*sin1(delayed),h*(24/PI),sat((h*a+b*sin1(h))/1.26f),annual+17.5f*ab(s)};
 }
}
Response at(float y,float z,float moisture){
 if(!enabled)return {18,12,.8f,1,0,false};
 float u=180*sat((90+(planet::id?0:blank::kind==blank::Snow?74:33.31f)+y*recipe::degrees)/180);
 int i=mn(179,fl(u));float f=u-i;
 const auto &a=belts[i],&b=belts[i+1];
 float lapse=.0065f*mx(0,z);
 float t=mix(a.mean,b.mean,f)-lapse,sun=mix(a.energy,b.energy,f);
 bool ice=mix(a.peak,b.peak,f)<=lapse||planet::barren();
 float growth=ice?0:sat(t/15)*sat(sun/.63f)*sat(moisture/.55f);
 // Fraction of land carrying seasonal snow. Frost alone does not
 // imply a snowpack in dry air. Use the regional precipitation normal
 // and lagged solar temperature, independent of the number of time steps.
 float frost=ice?1:sm(5,-4,t);
 return {t,mix(a.hours,b.hours,f),sun,growth,frost,ice,
         ice?1:frost*(.17f+.83f*sm(.045f,.54f,moisture))};
}
Response site(float x,float y,float z){
 float moisture=.65f,weight=district::earthWeight(x,y);
 if(weight>0){
  auto air=district::weatherAt(x,y);
  moisture=mix(moisture,air.wet,weight);
  z=mix(z,mx(z,air.elevation),weight);
 }
 return at(y,z,moisture);
}
API(climateSample) float* climateSample(float y,float z,float moisture){
 static float values[7];
 auto c=at(y,z,moisture);
 values[0]=c.temperature;values[1]=c.hours;values[2]=c.sun;
 values[3]=c.growth;values[4]=c.frost;values[5]=c.ice;values[6]=c.snow;
 return values;
}
}
