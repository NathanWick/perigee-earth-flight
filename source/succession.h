// Evaluate only the plants requested by the active landscape tiles.
// The procedural site and its mature size never change. An event on the
// ground restarts succession there (history.h), while felled/cleared sites
// stay in the build journal.
namespace sequoia {bool owns(U id,float x,float y);}
namespace succession {
using ages::year;
using ages::phase;
float lifetime(U k){return ages::life(ages::Tree,k);}
// Years that a tree stays up after it died. Most dead wood rots at the root
// and is down within a few years. One in five is sound enough to stand its
// full time, which goes by the height it grew to: about 8 years for the
// smallest, 60 for a tall tree and up to 200 for the very tallest. The same
// roll makes the height in placeFir and populate, so a place needs no height.
float standing(U k){
 if(rand1(k+703)>=.2f)return 2+3*rand1(k+704);
 const float tall=rand1(k+4);
 return mn(200,(8+52*tall*tall+130*sm(.93f,1,tall))*(.8f+.4f*rand1(k+704)));
}
// Years on a day, for a tree that began on another or with the world.
float ageOn(U k,float day,bool began,float from){
 const float years=lifetime(k)+standing(k);
 return began?phase(mx(0,day-from)/year,years)*years:phase(day/year+years*rand1(k+601),years)*years;
}
float age(U k,float x,float y){
 const auto f=history::tree(x,y,k);
 if(f.withered>=0)return ageOn(k,regions::day-f.withered,f.aged,f.before);
 return ageOn(k,regions::day,f.any,f.from);
}
// Giant redwoods outlive every date the game can show: they were centuries old
// when the world began, and none dies of age.
float ancient(U k){return 600+1700*rand1(k+601);}
// Grown from a seed, one is as tall as a house in ten years, has half its
// height at 60 and all of it after four centuries.
float giantScale(float years){return mn(1,.04f+1.14f*years/(years+75));}
float giantAge(U k,float x,float y){
 const auto f=history::tree(x,y,k);
 return f.any&&f.withered<0?mx(0,regions::day-f.from)/year:ancient(k)+regions::day/year;
}
bool snag(U k,float x,float y){
 return !sequoia::owns(k,x,y)&& age(k,x,y)>lifetime(k);
}
// The years it lived. Deadwood grows no older.
API(treeAge) float lived(U k,float x,float y){return sequoia::owns(k,x,y)?giantAge(k,x,y):mn(age(k,x,y),lifetime(k));}
// Years since it died, however that was, or -1 while it lives.
API(treeDead) float deadFor(U k,float x,float y){
 const auto f=history::tree(x,y,k);
 if(f.dead)return f.died/year;
 if(sequoia::owns(k,x,y))return -1;
 const float a=age(k,x,y)-lifetime(k);
 return a>0?a:-1;
}
// The bark comes off dead wood, which bleaches from brown to silver. The grain
// that the graphics card adds takes about a quarter of the light.
V deadwood(U k,float years){return mix(rgb(0x86705b),rgb(0xcfc8ba),sm(0,12,years))*(.85f+.25f*rand1(k+7));}
// Young crown, then full canopy. Deadwood loses its top bit by bit.
float scaleAt(U k,float a){
 return (.103f+.897f*sm(0,14+9*rand1(k+702),a))*(1-.2f*sm(.2f,1,(a-lifetime(k))/standing(k)));
}
API(treeGrowth) float treeScale(U k,float x,float y){
 // Burnt trees keep their size for as long as they stand.
 if(history::charred(x,y))return 1;
 if(sequoia::owns(k,x,y))return giantScale(giantAge(k,x,y));
 return scaleAt(k,age(k,x,y));
}
// The size of the tree that lies here, on the day it came down.
float fallenScale(U k,const history::Fate &f,float x,float y){
 if(sequoia::owns(k,x,y))return f.aged?giantScale(mx(0,regions::day-f.laid-f.before)/year):1;
 return f.stock?1:scaleAt(k,ageOn(k,regions::day-f.laid,f.aged,f.before));
}
float plantAge(U k,float x,float y,int layer){
 float period=ages::life(layer?ages::Shrub:ages::Grass,k)*year;
 float days=0;
 if(!history::regrowth(x,y,layer?history::Shrub:history::Grass,k,days))days=regions::day+period*rand1(k+601);
 return days<0?-1:phase(days,period);
}
// A bush ends its life as bare sticks. The largest stay up longest, two years.
float shrubEnd(U k){return .95f-.09f*rand1(k+3);}
float shrubDead(U k,float x,float y){
 const float over=plantAge(k,x,y,1)-shrubEnd(k);
 return over>0?over*ages::life(ages::Shrub,k):-1;
}
API(plantGrowth) float plant(U k,float x,float y,int layer){
 float a=plantAge(k,x,y,layer);
 if(a<0)return 0;
 return (.15f+.85f*sm(0,layer?.27f:.46f,a))*(1-(layer?.3f:.85f)*sm(layer?.95f:.68f,1,a));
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
 float a=layer==Tree?sequoia::owns(k,x,y)?.5f:age(k,x,y)/lifetime(k):plantAge(k,x,y,layer);
 float old=sm(layer==Grass?.63f:.81f,1,a);
 float young=1-sm(0,layer==Tree?.19f:.36f,a);
 float early=(rand1(k+847)-.5f)*1.65f+.6f*old-.45f*young;
 float shortDay=sm(12.6f,9.5f,sky.hours-early);
 float chill=sm(14,2,sky.temperature-early*2);
 float drought=sm(.75f,.13f,sky.growth)*sm(14,28,sky.temperature);
 float stress=sat(mx(drought,.64f*shortDay+.55f*chill)+.34f*old);
 float flush=sky.growth*(.08f+.34f*young+.14f*sm(.85f,.42f,sky.sun));
 if(layer==Shrub&&a>shrubEnd(k))return rgb(0x7b6650)*(.85f+.3f*rand1(k+764));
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
