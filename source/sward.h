// Fields, meadows and prairies. A field is one thing with a few facts: how tall
// it stands, how thick, how dry, whether it blooms or has gone to seed. They
// follow from the place and the date alone, so nothing about grass is stored
// and no blade is ever visited here. The graphics card makes the blades from
// these facts (public/sward.js), and the ground takes its colour from the same
// ones, so a field keeps its colour from underfoot to the horizon.
namespace thatch {
struct Field {float cover,height,dry,seed,bloom;V leaf;};
// How much of the grass at a spot stays green, 0 to 1. Good and damp ground
// holds its green through drought and winter, and poor ground lets it go. So
// no field is one colour, on any date.
float lush(float x,float y,float v,float wet){
 return sat(.62f*v+.30f*sm(.15f,.75f,wet)+.80f*(noise(.047f*x+13,.047f*y+57)-.5f)-.10f);
}
// The colour of living grass, then what the season makes of it. This is the
// mean over all blades. The card varies them. Dead grass is pale straw, tan or
// brown, never bright yellow.
V season(V leaf,const climate::Response &sky,float green,float wave,float old=.25f){
 float shortDay=sm(12.6f,9.5f,sky.hours),chill=sm(14,2,sky.temperature);
 float drought=sm(.75f,.13f,sky.growth)*sm(14,28,sky.temperature);
 float stress=sat(mx(drought,.64f*shortDay+.55f*chill)+.34f*old);
 leaf=mix(leaf,rgb(0x9acb4d),sky.growth*(.10f+.10f*sm(.85f,.42f,sky.sun)));
 V straw=mix(mix(rgb(0xa08c6c),rgb(0xc2b391),wave),rgb(0x86705a),mx(sky.frost*.6f,.2f*old));
 return mix(leaf,straw,.88f*stress*(1-.58f*green));
}
// Broad drifts, tens of metres wide, of taller and shorter ground. Slow enough
// for the coarse cells of the distance to follow.
float drift(float x,float y){return sm(.24f,.76f,.62f*noise(.031f*x+.017f*y+9,.031f*y-.017f*x)+.38f*noise(.0083f*x+3,.0083f*y+31));}
// How well the grass does at a spot, 0 for poor ground to 1 for lush. Water
// runs off a slope and gathers near a bank, tall trees take the light, and the
// soil itself comes in patches from ten metres wide to a few hundred.
float vigour(float x,float y,float up,float bank,float wet,float weight){
 float soil=.34f*noise(.0127f*x+.0041f*y+5,.0127f*y-.0041f*x+77)+.38f*noise(.034f*x-.013f*y+40,.034f*y+.013f*x)+.28f*noise(.088f*x+11,.088f*y+3);
 float good=soil+.20f*sm(70,8,bank)-.9f*sm(.99f,.86f,up)*.3f-.10f*forest(x,y)+weight*.24f*(sat(wet*1.6f)-.5f);
 float v=sm(.24f,.54f,good);
 // The village keeps its ground.
 return weight>0?v:mix(v,mx(v,.62f),sm(260,140,mx(ab(x),ab(y))));
}
// Part of the ground that the grass covers there. Poor ground has bare spots.
float hold(float x,float y,float v,bool dry){
 float bare=sm(.60f,.74f,noise(.19f*x+21,.19f*y+8))*sm(.62f,.25f,v);
 return mix(dry?.13f:.36f,1,sm(.02f,.58f,v))*(1-(dry?.9f:.6f)*bare);
}
// Poor grass is pale, lush grass deep green.
V suited(V leaf,float v){return v<.5f?mix(leaf,rgb(0xaca27c),.36f*(1-2*v)):mix(leaf,V{leaf.x*.74f,leaf.y*.90f,leaf.z*.72f},.75f*(2*v-1));}
bool golden(const Habitat &b){return b.w>.5f&&(b.kind==3||b.kind==5||b.kind==6);}
// Colour of the grass at a place. wet is the moisture of the wide Earth.
V tone(float x,float y,const Habitat &b,const climate::Response &sky,float wet,float weight,float wave,float green){
 V leaf=mix(rgb(0x4d6f36),rgb(0x8dab52),.12f+.76f*wave);
 // Savannas are green after the rains and turn to straw from the poor ground up.
 if(golden(b))leaf=mix(mix(rgb(0x9f8a66),rgb(0xc9b88f),.15f+.7f*wave),mix(rgb(0x66783f),rgb(0x98a462),wave),sat(1.35f*green*(climate::enabled?.2f+.8f*sky.growth:.8f)));
 if(weight>0)leaf=mix(leaf,mix(rgb(0xaa9d70),rgb(0x5f8542),sat(1.5f*wet-.12f+.5f*(wave-.5f))),.72f*weight);
 return climate::enabled?season(leaf,sky,green,wave):leaf;
}
// What the ground is painted under and beyond the blades: the same field seen
// from above, with the shade between its stems.
V floor(V soil,float x,float y,float z,const Habitat &b,float wet,float weight,float cover,float up,float bank){
 if(cover<=.01f)return soil;
 const float v=vigour(x,y,up,bank,wet,weight),held=hold(x,y,v,golden(b)||(weight>.5f&&wet<.3f));
 auto sky=climate::at(y,z,mix(.65f,wet,weight));
 // Between thin grass the earth shows.
 soil=mix(soil,mix(rgb(0x8d7550),soil,.45f),cover*(1-held)*.75f);
 return mix(soil,suited(tone(x,y,b,sky,wet,weight,drift(x,y),lush(x,y,v,wet)),v)*.94f,.78f*cover*held);
}
constexpr int most=256;
// One cell on its way to the card. blade has the density in its top byte.
// facts: height in 5 mm steps to 1.27 m, dryness, seed heads, bloom.
struct Cell {float z;U facts,blade,soil;};
Cell row[most];
API(swardCells) Cell *thatchCells(){return row;}
bool repaint;
// Ground that somebody who lives there keeps short, by cropping it and walking
// over it all day: x, y, radius, how much (0 to 1). Whoever it is sets it again
// when it changes (public/scenes.js).
constexpr int lawnsMost=64;
float lawns[lawnsMost*4];int lawnCount=0;U lawnStamp;
API(lawnRows) float* lawnRows(){return lawns;}
API(lawnSet) int lawnSet(int n){lawnCount=n<0?0:n>lawnsMost?lawnsMost:n;++lawnStamp;return lawnCount;}
float cropped(float x,float y){
 float most=0;
 for(int i=0;i<lawnCount;i++){
  const float *q=lawns+4*i,d=sq(x-q[0])+sq(y-q[1]);
  if(d<sq(q[2]))most=mx(most,q[3]*sm(q[2],.62f*q[2],root(d)));
 }
 return most;
}
API(swardLive) int thatchLive(int on){
 if(on>=0&&live!=(on>0)){
  live=on>0;viewChanged=true;
  repaint=true; // the ground wears the colour of the field
 }
 return live;
}
Field at(float x,float y,float z,float bank,float up){
 Field f={};
 float w=sm(.1f,.35f,land(x,y))*sm(535,260,z);
 if(w<=0)return f;
 Habitat hb=habitat(x,y);
 const float wave=drift(x,y);
 auto sky=succession::response(x,y,z);
 float wet=.65f,weight=0,tall=mix(.16f,.38f,wave);
 if(hb.w>.5f){
  float edge=stream(hb);
  if(edge<.3f||hb.kind==4)return f;
  if(hb.kind==1||hb.kind==7){w*=.10f;tall*=.8f;}
  if(golden(hb))tall=mix(tall,mix(.20f,.56f,wave),hb.w);
  if(hb.kind==2)tall*=1.25f;
  bank=mn(bank,edge);
 }else if(district::ready){
  auto a=district::weatherAt(x,y);
  weight=district::earthWeight(x,y);wet=a.wet;
  float bare=mx(polar(y),sm(frostLine(y)-320,frostLine(y)+120,a.elevation));
  w*=mix(1,(1-bare)*(.013f+.987f*sm(.055f,.24f,wet)),weight)*(1-.93f*district::weight(x,y));
  // Dry steppe stays short. Prairie is tallest where rain is fair and trees are few.
  float prairie=sm(.10f,.27f,wet)*sm(.92f,.55f,wet)*sm(2300,900,a.elevation);
  tall=mix(tall,mix(.11f,.26f,wave)+prairie*mix(.09f,.36f,wave),weight);
 }
 w*=1-.92f*dryland(x,y);
 const float v=vigour(x,y,up,bank,wet,weight);
 if(w<.004f)return f;
 if(commons::floored(x,y,z))return f;
 // Mown and grazed ground stays short.
 const bool kept=farmland::meadow(x,y)||townland::meadow(x,y);
 float mown=kept||commons::which(x,y)>=0?.55f:0;
 if(!weight&&!mown&&hb.w<.5f)mown=.5f*sm(230,120,mx(ab(x),ab(y)));
 // Tended ground is even. Wild ground is thick here and thin there.
 const float even=kept||mown>.5f?.7f:0;
 w*=mix(hold(x,y,v,golden(hb)||(weight>.5f&&wet<.3f)),1,even);tall*=mix(mix(.55f,1.20f,v),1,even)*(1-mown);
 const float eaten=lawnCount?cropped(x,y):0;
 if(eaten>0){mown=mx(mown,.88f*eaten);w*=1-.45f*eaten;tall*=1-.7f*eaten;}
 // Rushes and long grass in the damp strip beside water.
 float damp=bank<9?sm(7.5f,1.5f,bank)*(1-mown):0;
 tall=mx(tall,mix(tall,.55f+.20f*wave,damp));
 float growth=climate::enabled&&!sky.ice?sky.growth:sky.ice?0:1;
 float shoots=mix(.23f,1,growth);
 if(sky.ice)return f;
 if(kept)shoots=mx(shoots,.8f);
 // New shoots are low. Last year's stems still stand in winter, beaten down.
 float wild=sm(.2f,.42f,tall);
 tall*=mix(mix(.42f,1,shoots),mix(.66f,1,shoots),wild);
 w*=mix(.45f+.55f*shoots,.82f+.18f*shoots,wild);
 float snow=winterCover(x,y,z);
 w*=1-snow*mix(1,.45f,wild);tall=mx(.05f,tall-.13f*snow);
 const float green=lush(x,y,v,wet);
 f.dry=(golden(hb)?mix(.55f,.92f,1-growth*.6f):sat(mx(1-growth,weight*sm(.38f,.10f,wet))))*(1-.6f*green);
 f.seed=wild*sm(.22f,.52f,tall+.12f*f.dry)*(1-.4f*damp);
 // Flowers while days are long and it is warm, in drifts of their own.
 f.bloom=growth*sm(10.8f,12.6f,sky.hours)*(1-.75f*sm(.6f,.95f,f.dry))*(.12f+.88f*sm(.46f,.74f,noise(.019f*x+71,.019f*y+13)))*(1-.7f*mown)*(golden(hb)?.35f:1);
 // After a fire: bare soot, then green shoots for a season. The same on soil
 // that was trodden or cleared, sooner and without the soot.
 history::Last event;const bool struck=history::last(x,y,event),soot=struck&&event.kind==history::Burnt;
 const float fire=struck?event.days*(soot?1:1.8f):-1;
 if(fire>=0){float back=sm(9,75,fire);w*=mix(.10f,1,back);tall=mix(.05f,tall,sm(20,150,fire));f.seed*=back;f.bloom*=back;}
 // Eaten down, until it has grown back.
 const float left=grazing::height(x,y);
 if(left<1){tall*=mix(.16f,1,left);w*=mix(.72f,1,left);f.seed*=left*left;f.bloom*=left*left;}
 f.leaf=suited(tone(x,y,hb,sky,wet,weight,wave,green),v);
 if(fire>=0)f.leaf=mix(rgb(soot?0x2b2520:0x6b5236),mix(rgb(0x7fb43c),f.leaf,sm(60,300,fire)),sm(9,40,fire));
 f.cover=w;f.height=tall;
 return f;
}
U byte(float v){return U(255*sat(v)+.5f);}
// Cells are 1 m wide beside the player, then 4 m and 8 m in the distance.
Cell grow(double i,double j,double size){
 double east=(i+.5)*size,north=(j+.5)*size;
 float x=east,y=north,z=drawHeight(east,north);
 Cell out={z,0,0,0};
 if(planet::barren()||land(x,y)<.12f||z>560)return out;
 float open=grassGround(x,y);
 if(size>1){
  // A wide cell counts what part of it is open, so paths keep their edges.
  const float q=size*.3f;
  for(int k=0;k<4;k++)open+=grassGround(x+(k&1?q:-q),y+(k&2?q:-q));
  open/=5;
 }
 if(open<=0)return out;
 float roof=elevation(x,y);
 if(roof>z+.07f&&roof<z+1.7f||woodland::builtOver(x,y,true))return out;
 auto flow=runoff::sample(x,y);
 if(flow.depth>.02f)return out;
 // The one full look at the ground. It gives the slope and the nearest water.
 auto ground=groundPaint(x,y,z,0,0,flow,nullptr,0);
 auto lit=ground.shade(x,y,z,0,flow);
 Field f=at(x,y,z,mn(ground.bank,ground.weight>0?ground.river:9999),lit.normal.z);
 out.soil=pack(lit.lit());
 // Steep faces are rock and soil. Grass thins out before them.
 float cover=f.cover*open*sm(.62f,.86f,lit.normal.z);
 if(cover<.012f)return out;
 out.facts=byte(f.height/1.275f)|byte(f.dry)<<8|byte(f.seed)<<16|byte(f.bloom)<<24;
 out.blade=(pack(f.leaf)&0xffffffu)|byte(cover)<<24;
 return out;
}
// What a game makes of the grass while it runs: how tall and how thick, as
// shares of the usual. The card reads its own copy (sward.trim).
float trimTall=1,trimThick=1;
API(swardTrim) void thatchTrim(float tall,float thick){
 if(trimTall==tall&&trimThick==thick)return;
 trimTall=tall;trimThick=thick;viewChanged=true;repaint=true;
}
// Changes when cells should be read again: an edit, a fire, or a few days.
API(swardStamp) U thatchStamp(){return revision*4099u+U(int(climate::declination*60)+int(climate::lagged*60)*131+int(regions::day/5)*17)+lawnStamp*7919u;}
API(swardRow) void thatchRow(double i,double j,int n,int size){
 watershed::Regional scope(false);
 for(int k=0;k<n&&k<most;k++)row[k]=grow(i+k,j,size);
}
// The clumps that the hoe shows, for the ground close to one spot. With the
// card drawing, no list of them exists, so they are worked out when asked.
int clumps(float x,float y,float (*out)[4],int room){
 int n=0;
 for(int j=fl(y-3);j<=fl(y+3)&&n<room;j++)for(int i=fl(x-3);i<=fl(x+3)&&n<room;i++){
  U id=seed(i,j);float a=i+rand1(id+1),b=j+rand1(id+2);
  if(sq(a-x)+sq(b-y)>9)continue;
  auto c=grow(fl(a),fl(b),1);
  if(rand1(id+3)*255>(c.blade>>24))continue;
  out[n][0]=a;out[n][1]=b;out[n][2]=c.z;out[n++][3]=(c.facts&255)*.005f;
 }
 return n;
}
}
