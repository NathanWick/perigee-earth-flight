// The meadow for the graphics card (public/sward.js). The card grows and bends
// every blade itself. From here it only needs to know, once for each metre of
// ground, how high the land lies, how thickly grass stands and which colours
// blade and soil have. The rules are those of flora(), so both agree.
namespace thatch {
constexpr int most=256;
struct Cell {float z,length;U blade,soil;}; // the top byte of blade is density
Cell row[most];
API(swardCells) Cell *thatchCells(){return row;}
API(swardLive) int thatchLive(int on){if(on>=0&&live!=(on>0)){live=on>0;viewChanged=true;}return live;}
Cell grow(int i,int j){
 // Cell middles. Doubles keep far charts exact.
 double east=i+.5,north=j+.5;
 float x=east,y=north,z=drawHeight(east,north);
 Cell out={z,0,0,0};
 if(planet::barren()||land(x,y)<.12f||z>560||!grassGround(x,y))return out;
 float floor=elevation(x,y);
 if(floor>z+.07f&&floor<z+1.7f||woodland::builtOver(x,y,true))return out;
 auto flow=runoff::sample(x,y);
 if(flow.depth>.02f)return out;
 float w=sm(.1f,.35f,land(x,y))*sm(535,260,z);
 Habitat hb=habitat(x,y);
 if(hb.w>.5f){
  if(stream(hb)<.3f||hb.kind==4)return out;
  if(hb.kind==1||hb.kind==7)w*=.05f;
 }
 if(hb.w<.5f&&district::ready){
  auto a=district::weatherAt(x,y);
  float bare=mx(polar(y),sm(frostLine(y)-320,frostLine(y)+120,a.elevation));
  float growth=mix(1,(1-bare)*(.013f+.987f*sm(.055f,.405f,a.wet)),district::earthWeight(x,y));
  w*=growth*(1-.93f*district::weight(x,y));
 }
 float shoots=succession::shoots(x,y,z,succession::Grass);
 if(shoots<.8f&&(farmland::meadow(x,y)||townland::meadow(x,y)))shoots=.8f;
 w*=(1-winterCover(x,y,z))*shoots;
 if(w<.01f)return out;
 // The drifts of thick and open ground that the engine's own tufts follow.
 float patch=noise(.221f*x+.157f*y,.221f*y-.157f*x),growth=sm(.19f,.83f,patch);
 U id=seed(i,j);
 V tint=hb.kind==3||hb.kind==5||hb.kind==6?mix(rgb(0x97742e),rgb(0xf3cc66),.25f+.5f*patch):mix(rgb(0x417a32),rgb(0xbada53),.2f+.5f*patch);
 tint=succession::foliage(tint,id,x,y,z,succession::Grass);
 auto ground=colorAt(x,y,z,0,0);
 V lit=ground.lit();
 // Steep faces are rock and soil. Grass thins out before them.
 float level=sm(.62f,.86f,ground.normal.z);
 out.length=(.16f+.30f*growth)*(.55f+.45f*w)*(hb.kind==2&&stream(hb)<3?2.2f:1);
 out.blade=(pack(tint)&0xffffffu)|(U(255*sat(w*level*(.45f+.55f*growth)))<<24);
 out.soil=pack(lit);
 return out;
}
API(swardRow) void thatchRow(int i,int j,int n){
 watershed::Regional scope(false);
 for(int k=0;k<n&&k<most;k++)row[k]=grow(i+k,j);
}
}
