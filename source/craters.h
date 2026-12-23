// Impact craters in the ground of the Moon. Each cell of five nested
// lattices holds at most one, so a crater is a pure function of its address
// and nothing is stored. Bowls, rims and ejecta are real relief: feet,
// digging, landing and the drawn ground all read it. public/regolith.js
// repeats this in GLSL for the orbital view. Change both together, then run
// source/test-craters.mjs.
namespace craters {
constexpr int LAYERS=5,TILE=13,COARSEST=16;
U scatter(U x,U y){
 U n=x*1597334677u^y*3812015801u;
 n=(n^(n>>15))*2246822519u;return n^(n>>13);
}
struct Address {int cell;float at;};
// Whole tiles stay in integers. Only the offset inside a cell is a float.
Address locate(int tile,float local,int bits){
 if(bits>=TILE){
  int q=bits-TILE;
  float u=(float(tile&((1<<q)-1))*(1<<TILE)+local)/float(1<<bits);
  int i=fl(u);return {(tile>>q)+i,u-i};
 }
 float u=local/float(1<<bits);
 int i=fl(u);return {int(U(tile)<<(TILE-bits))+i,u-i};
}
float rounded(float a,float b,float k){
 float h=mx(k-ab(a-b),0);
 return mn(a,b)-h*h/(4*k);
}
// t is the distance from the middle in crater radii.
float profile(float t,float r,float age){
 float depth=(r<2000?.34f*r:680+.06f*(r-2000))*age,lip=depth*.27f;
 float broad=sm(1800,7000,r),floor=.6f*broad;
 float s=mx(0,t-floor)/(1-floor),e=mx(0,2-t);
 float bowl=-depth+(depth+lip)*s*s,skirt=lip*e*e*e;
 float z=rounded(bowl,skirt,depth*(.42f-.36f*age));
 // The floor of a very large crater rebounds into a central mountain.
 float peak=mx(0,1-sq(t/.24f));
 return z+broad*.5f*depth*peak*peak;
}
struct Pit {float x,y,r,age,a,b,shrink;};
// The craters that reach one patch of ground, in metres from its corner.
// Terrain is sampled in coherent sweeps, so nearly every query finds its
// patches ready and most of those are empty.
struct Patch {bool ready;int i,j,n;Pit pits[4];};
Patch patches[LAYERS][8][8];
void survey(Patch &out,int layer,int i,int j,int span){
 const int bits=COARSEST-2*layer,split=TILE-span;
 const float size=1<<bits,reach=1<<span;
 // Address of the middle of the patch. Patches never straddle half a cell.
 int east=i>>split,north=j>>split;
 float x=((i&((1<<split)-1))+.5f)*reach,y=((j&((1<<split)-1))+.5f)*reach;
 out.ready=true;out.i=i;out.j=j;out.n=0;
 auto row=locate(north,y,bits);
 int above=row.at>=.5f;
 for(int v=row.cell-1+above;v<=row.cell+above;v++){
  // The chart squeezes longitude toward the poles. Widen the cells of a
  // row by a power of two and craters stay round all the way there.
  float shrink=mx(.18f,cos1((v+.5f)*(size/6371000)));
  int wide=shrink>.999f?0:shrink>=.5f?1:shrink>=.25f?2:3;
  auto column=locate(east,x,bits+wide);
  int right=column.at>=.5f;
  for(int u=column.cell-1+right;u<=column.cell+right;u++){
   U h=scatter(U(u+65536*layer),U(v)),k=h*2654435761u;k^=k>>15;
   if((k>>22)*(1.f/1023)>.95f*(1<<wide)*shrink)continue;
   float pick=(k&1023)*(1.f/1023),r=size*(.055f+.19f*pick*(layer<3?1:pick));
   float dx=(u-column.cell-column.at+(h&1023)*(1.f/1023))*size*(1<<wide);
   float dy=(v-row.cell-row.at+((h>>10)&1023)*(1.f/1023))*size;
   if(mx(0,ab(dx)-reach*.5f)*shrink>2.1f*r||ab(dy)-reach*.5f>2.1f*r)continue;
   out.pits[out.n++]={dx+reach*.5f,dy+reach*.5f,r,.3f+.7f*((h>>20)&1023)*(1.f/1023),
    ((k>>10)&31)*(1.f/31)-.5f,((k>>15)&31)*(1.f/31)-.5f,shrink};
  }
 }
}
float relief(int east,int north,float x,float y){
 float z=0;
 for(int layer=0;layer<LAYERS;layer++){
  const int span=layer<2?TILE:COARSEST-2*layer-1;
  const float reach=1<<span;
  int u=fl(x/reach),v=fl(y/reach);
  int i=int(U(east)<<(TILE-span))+u,j=int(U(north)<<(TILE-span))+v;
  auto &patch=patches[layer][j&7][i&7];
  if(!patch.ready||patch.i!=i||patch.j!=j)survey(patch,layer,i,j,span);
  for(int n=0;n<patch.n;n++){
   const auto &p=patch.pits[n];
   float dx=(x-u*reach-p.x)*p.shrink,dy=y-v*reach-p.y,d2=dx*dx+dy*dy;
   if(d2>=4.4f*p.r*p.r)continue;
   float d=root(d2),c=dx/mx(d,.001f),s=dy/mx(d,.001f);
   // Slumped walls and rubble keep the rim from being a perfect circle.
   float ring=1+.10f*(p.a*(c*c-s*s)+p.b*2*c*s)+.05f*(p.b*c*(c*c-3*s*s)+p.a*s*(3*c*c-s*s));
   float t=d/(p.r*ring);
   if(t<2)z+=profile(t,p.r,p.age);
  }
 }
 return z;
}
}
