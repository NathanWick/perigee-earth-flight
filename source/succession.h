// Evaluate only the plants requested by the active landscape tiles.
// The procedural site and its mature size never change. An event on the
// ground restarts succession there (history.h), while felled/cleared sites
// stay in the build journal.
namespace succession {
using ages::year;
using ages::phase;
float lifetime(U k){return ages::life(ages::Tree,k);}
// Years on a day, for a tree that began on another or with the world.
float ageOn(U k,float day,bool began,float from){
 const float years=lifetime(k);
 return began?phase(mx(0,day-from)/year,years)*years:phase(day/year+years*rand1(k+601),years)*years;
}
API(treeAge) float age(U k,float x,float y){
 const auto f=history::tree(x,y,k);
 if(f.withered>=0)return ageOn(k,regions::day-f.withered,f.aged,f.before);
 return ageOn(k,regions::day,f.any,f.from);
}
bool snag(U k,float x,float y){
 return age(k,x,y)>lifetime(k)-3;
}
// Young crown, full canopy and brief period of standing deadwood.
float scaleAt(U k,float a){
 const float life=lifetime(k);
 return (.103f+.897f*sm(0,14+9*rand1(k+702),a))*(1-.58f*sm(life-3,life,a));
}
API(treeGrowth) float treeScale(U k,float x,float y){
 // Burnt trees keep their size for as long as they stand.
 if(history::charred(x,y))return 1;
 return scaleAt(k,age(k,x,y));
}
// The size of the tree that lies here, on the day it came down.
float fallenScale(U k,const history::Fate &f){
 return f.stock?1:scaleAt(k,ageOn(k,regions::day-f.laid,f.aged,f.before));
}
float plantAge(U k,float x,float y,int layer){
 float period=ages::life(layer?ages::Shrub:ages::Grass,k)*year;
 float days=0;
 if(!history::regrowth(x,y,layer?history::Shrub:history::Grass,k,days))days=regions::day+period*rand1(k+601);
 return days<0?-1:phase(days,period);
}
API(plantGrowth) float plant(U k,float x,float y,int layer){
 float a=plantAge(k,x,y,layer);
 if(a<0)return 0;
 return (.15f+.85f*sm(0,layer?.27f:.46f,a))*(1-.85f*sm(layer?.91f:.68f,1,a));
}
// The same site supplies the pigment for branchlets, distant crowns,
// shrubs and grass. Short days and cold reduce chlorophyll, while water
// stress can cure a meadow even under strong sun. Needles and palm
// fronds retain most of their green. Seedlings flush before older plants.
enum Layer { Grass, Shrub, Tree };
climate::Response response(float x,float y,float z){
 return climate::site(x,y,z);
}
float shoots(float x,float y,float z,Layer layer){
 if(!climate::enabled)return 1;
 auto sky=response(x,y,z);
 if(sky.ice)return 0;
 return mix(layer==Grass?.23f:.84f,1,sky.growth);
}
// Share of the leaves on the branches at this date. Buds open as the soil
// warms, and each tree lets go in its own week of the cold season. Oak and
// beech hold on to dry leaves. Evergreens keep theirs.
float leafing(int kind,U k,float x,float y,float z){
 if(!climate::enabled||!kind||kind==1||kind==2||kind==7||kind==8||kind==9||kind==15)return 1;
 const auto sky=response(x,y,z);
 if(sky.ice)return 0;
 const float own=(rand1(k+848)-.5f)*2.6f,hold=kind==4||kind==14?.07f:.02f;
 // Short days end the season where winters are cool. Frost ends it anywhere.
 const float dark=sm(11.1f,10.1f,sky.hours-.2f*own)*sm(17,11,sky.temperature),cold=sm(6,1,sky.temperature-own);
 return mix(1,hold+.05f*rand1(k+849),mx(dark,cold));
}
V foliage(V leaf,U k,float x,float y,float z,Layer layer,int kind=0){
 if(!climate::enabled)return leaf;
 auto sky=response(x,y,z);
 float a=layer==Tree?age(k,x,y)/lifetime(k):plantAge(k,x,y,layer);
 float old=sm(layer==Grass?.63f:.81f,1,a);
 float young=1-sm(0,layer==Tree?.19f:.36f,a);
 float early=(rand1(k+847)-.5f)*1.65f+.6f*old-.45f*young;
 float shortDay=sm(12.6f,9.5f,sky.hours-early);
 float chill=sm(14,2,sky.temperature-early*2);
 float drought=sm(.75f,.13f,sky.growth)*sm(14,28,sky.temperature);
 float stress=sat(mx(drought,.64f*shortDay+.55f*chill)+.34f*old);
 float flush=sky.growth*(.08f+.34f*young+.14f*sm(.85f,.42f,sky.sun));
 leaf=mix(leaf,rgb(0x9acb4d),flush);
 bool needles=layer==Tree&&(!kind||kind==1||kind==2||kind==7||kind==8||kind==9||kind==15);
 if(needles)return mix(leaf,rgb(0x324f39),.39f*stress);
 V dry=layer==Grass?mix(rgb(0xb18a47),rgb(0xe1bd67),rand1(k+764)):
                   mix(rgb(0xb33e21),rgb(0xe1ac32),rand1(k+765));
 // Aspen and birch turn gold, maple scarlet, beech copper, willow lemon.
 if(layer==Tree){
  const float r=rand1(k+765);
  if(kind==10||kind==11)dry=mix(rgb(0xd99a1c),rgb(0xf0cb3c),r);
  else if(kind==6)dry=mix(rgb(0xc2301c),rgb(0xec8526),r);
  else if(kind==14)dry=mix(rgb(0xa9552a),rgb(0xd98f3a),r);
  else if(kind==13)dry=mix(rgb(0xb9a63a),rgb(0xe0cf5a),r);
 }
 dry=mix(dry,rgb(0x775341),mx(sky.frost,.63f*old));
 return mix(leaf,dry,.88f*stress);
}
}
