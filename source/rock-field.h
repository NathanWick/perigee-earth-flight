// The rocks that a graphics card draws. public/rocks.js keeps them on the
// card, square by square. Like the trees in stand.h, the answer follows from
// the world and its date alone, never from the camera.
namespace boulders {
API(boulderOn) void boulderOn_(int value){
 if(live==!!value)return;
 live=value;++woodland::brushStamp;stored=false;
}
// Place from the corner of the square, size, turn, the slope below it, what
// it is made of, and how far it is worth drawing at the normal distance.
struct Site {float x,y,z,wide,tall,turn,dx,dy;float shape,base,top,snow,kind,reach,seed,soil;};
constexpr int most=4096;
Site sites[most];int filled;
API(boulderSites) Site* boulderSites_(){return sites;}
// Boulders of the wide scatter, smaller rocks, and the chips around both.
// Chips are only for the eye: none is higher than the sole of a boot.
enum Layer {Large,Small,Chips};
constexpr int squares[]={144,96,48};
API(boulderSquare) int boulderSquare_(int layer){return squares[layer];}
Site describe(const Rest &r,U id,float snow,float years,float damp,float reach){
 const Paint paint=dress(id,snow,years,damp);
 return {0,0,r.z,r.wide,r.tall,r.turn,r.dx,r.dy,float(r.shape),float(pack(paint.base)&0xffffff),float(pack(paint.top)&0xffffff),snow,float(r.shape%4),reach,rand1(id+404),0};
}
// The earth around a rock. It gathers at the foot, lies on the flat parts and
// throws its colour back at the undersides, so a rock belongs where it lies.
// 5, 6 and 5 bits of colour, and one bit for a rock that belongs to another.
float earthBy(double x,double y){
 const float z=terrainZ(x,y);
 const auto flow=runoff::sample(x,y);
 const auto s=groundPaint(x,y,z,0,0,flow,nullptr,0).shade(x,y,z,0,flow);
 const V c=(s.base+s.diffuse*.85f)*(1/255.f);
 return float(int(31*sat(c.x)+.5f)|int(63*sat(c.y)+.5f)<<5|int(31*sat(c.z)+.5f)<<11);
}
API(boulderFill) int boulderFill_(int layer,int i,int j){
 filled=0;
 if(planet::barren())return 0;
 const int wide=squares[layer];const double west=double(i)*wide,south=double(j)*wide;
 const float years=ages::since(0);
 float earth=0;
 auto put=[&](const Rest &r,U id,float snow,float damp,float reach,bool mate){
  if(filled>=most)return;
  Site s=describe(r,id,snow,years,damp,reach);
  s.x=float(r.x-west);s.y=float(r.y-south);s.soil=earth+(mate?65536.f:0.f);sites[filled++]=s;
 };
 for(int kind=layer==Large;kind<(layer==Small?1:2);kind++){
  const int step=kind?9:3;
  // A rock belongs to the square of its own corner of the lattice.
  const int n0=__builtin_ceil(west/step),n1=__builtin_ceil((west+wide)/step);
  const int m0=__builtin_ceil(south/step),m1=__builtin_ceil((south+wide)/step);
  for(int v=m0;v<m1;v++)for(int u=n0;u<n1;u++){
   const U id=kind?seed(u,v):hash(seed(u,v)^0x735389u);
   // Most small sites are bushes or nothing. Ask that first, it is cheap.
   if(!kind&&rand1(id+9)>=.285f)continue;
   const float x=(u+rand1(id+1-kind))*step,y=(v+rand1(id+2-kind))*step;
   woodland::Patch p;
   if(!woodland::patchAt(u,v,kind,p,9,x,y,false)||!p.rock||p.size<.05f)continue;
   const Rest r=woodland::restOf(p,kind);
   const float snow=winterCover(p.x,p.y,r.z),damp=years>0?1-dryland(p.x,p.y):0;
   earth=earthBy(p.x,p.y);
   if(layer!=Chips){
    // Seen until it is about a dot: a stone of one metre from 500 m. Each has a distance of its own.
    put(r,id,snow,damp,(kind?40+480*r.wide:30+420*r.wide)*(.82f+.36f*rand1(id+75)),false);
    if(!kind){const Rest q=woodland::restOf(p,0,true);put(q,id+9,snow,damp,(30+420*q.wide)*(.82f+.36f*rand1(id+76)),true);}
    continue;
   }
   // Broken off and lying about, more of them below the rock than above.
   const int n=3+int(5*rand1(id+640)+3*r.wide);
   for(int k=0;k<n;k++){
    const U c=hash(id+7919*(k+1));
    const float a=TAU*rand1(c+1),far=r.wide*(1.05f+1.5f*sq(rand1(c+2)))+.06f,big=(.045f+.085f*sq(rand1(c+3)))*(.8f+.4f*r.wide);
    const float ex=cos1(a)*far-.35f*r.dx,ey=sin1(a)*far-.35f*r.dy,e=r.x+ex,f=r.y+ey;
    if(waterDepth(e,f)>.01f||modified(fl(e),fl(f)))continue;
    Rest q=r;q.x=e;q.y=f;q.z=terrainZ(e,f)-.02f*big;q.wide=big;q.tall=big*(.6f+.3f*rand1(c+4));q.turn=TAU*rand1(c+5);q.shape=shapeOf(c);
    put(q,id,snow,damp,28+22*rand1(c+6),true);
   }
  }
 }
 return filled;
}
// Changes whenever a rock may have been mined, moved, buried, aged or snowed on.
API(boulderStamp) U boulderStamp_(){
 U k=hash(woodland::brushStamp^revision*31u);
 k=hash(k^U(ages::shown())*7u^edition<<20);
 k=hash(k^U(int(40*snowSeason())*131+int(50*climate::declination)*17));
 return hash(k^U(int(params[131]))^U(planet::id<<8));
}
// The rock under the crosshair, or null.
API(boulderTarget) float* boulderTarget_(){
 static float at[2];
 if(interaction::kind!=2||!carded())return nullptr;
 at[0]=interaction::x;at[1]=interaction::y;return at;
}
}
