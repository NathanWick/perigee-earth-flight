// The same water surface with its waves worked out by the graphics card.
// What only the engine knows, which is where the water stands, how deep it
// is and which way it runs, goes into one picture with two pixels a column.
// Pixels change when the water does, not when the waves do. Everything that
// moves with the clock (crests, foam, tint, the clipped shoreline) is done
// for each corner in public/water-chip.js. The sums there repeat crest,
// shore and draw in water.h: change both together.
namespace chip {
struct Texel{float level,bed,edge,warp,east,north,kind,ink;};
enum Kind {Wide=1,Local=2,Grounded=4};
Texel picture[3*D][D];
// What the cells ask of each column, close together in memory: surveyed here,
// under water, near enough to water for a level surface.
enum Look {Known=1,Water=2,Level=4};
B look[3][D][D];
int stepOf[3],westOf[3],southOf[3];
constexpr int most=128*128+112*112+96*96;
U quads[most],banks[most];
struct Ring{
 float step,x,y,i,j,quad,quads,bank,banks,low,high;
 float phase[7];          // of the five sines, their bend and the breaker line
 float foam[4],streak[4]; // lattice cell and the part of it, for the two noises
};
struct Sheet{float on,rings,banks,fade,wet,z,east,age;float haze[3],spare;Ring ring[3];};
Sheet sheet;
bool on;
API(waterChip) void chipWater(int yes){if(!yes)stepOf[0]=stepOf[1]=stepOf[2]=0;on=yes;}
API(waterChipView) float* chipSheet(){return &sheet.on;}
API(waterChipPicture) Texel* chipPixels(){return picture[0];}
API(waterChipCells) U* chipCells(int bank){return bank?banks:quads;}
void idle(){sheet.on=0;}
// Forget the columns that left the patch, or all of them after a jump, a
// change of scale or a spell of the other version.
void follow(int r,int step,int ii,int jj,int dim){
 const int dx=ii-westOf[r],dy=jj-southOf[r];
 const bool all=stepOf[r]!=step||ab(dx)>=dim||ab(dy)>=dim;
 stepOf[r]=step;westOf[r]=ii;southOf[r]=jj;
 if(all){memset(look[r],0,sizeof look[r]);return;}
 for(int k=0;k<ab(dy);k++)memset(look[r][U((dy>0?jj+dim-1-k:jj+k)+33554432)%D],0,D);
 for(int k=0;k<ab(dx);k++){
  const int column=U((dx>0?ii+dim-1-k:ii+k)+33554432)%D;
  for(int j=0;j<D;j++)look[r][j][column]=0;
 }
}
float turned(double v){constexpr double turn=6.283185307179586;return float(v-turn*__builtin_floor(v/turn));}
void lattice(float *out,double x,double y){
 const double i=__builtin_floor(x),j=__builtin_floor(y);
 out[0]=float(i);out[1]=float(j);out[2]=float(x-i);out[3]=float(y-j);
}
void describe(const int *borders,bool fine,bool clipBanks,float reach,float clip,float fade,float t,const ColumnView &lens,bool paced){
 int nq=0,nb=0,rings=0;
 for(int r=0;r<(fine?3:2);r++){
  const int from=borders[r],to=borders[r+1];
  if(r&&reach<from)break;
  const int step=(fine?1:2)<<r,hole=from/step,half=to/step,dim=2*half+1;
  const int ii=4/step*int(fl(X/4))-half,jj=4/step*int(fl(Y/4))-half;
  follow(r,step,ii,jj,dim);
  auto &q=sheet.ring[rings++];
  const V origin=gridOffset(ii*step,jj*step);
  const double x0=double(ii)*step,y0=double(jj)*step,c=t;
  q.step=step;q.x=origin.x;q.y=origin.y;
  q.i=U(ii+33554432)%D;q.j=U(jj+33554432)%D;
  q.quad=nq;q.bank=nb;q.low=D;q.high=-1;
  const double phases[]={.22*x0+.092*y0-.5*c,-2.34*c,.174*x0-.35*y0-1.95*c,.319*x0+.122*y0-1.77*c,
                         .93*y0+.34*x0-3.1*c,.68*x0-.56*y0-2.97*c,.67*x0+.93*y0+2.7*T};
  for(int k=0;k<7;k++)q.phase[k]=turned(phases[k]);
  lattice(q.foam,.84*x0-.54*c,.78*y0+.35*c);
  lattice(q.streak,.48*x0,.48*y0);
  auto touch=[&](int row){q.low=mn(q.low,row);q.high=mx(q.high,row);};
  // Water behind the eye costs nothing: look at squares of eight columns.
  bool shown[17]={};
  static B rows[2][D];
  memset(rows,0,sizeof rows);
  for(int j=0;j<dim;j++){
   if(!(j&7))for(int k=0;k*8<dim;k++)
    shown[k]=lens.sees({origin.x+step*(k*8+3.5f),origin.y+step*(j+3.5f),0},5*step);
   const int v=j+jj,row=U(v+33554432)%D;
   const float dy=origin.y+step*j;
   B *now=rows[j&1],*before=rows[~j&1];
   for(int i=0;i<dim;i++){
    if(!shown[i>>3]){memset(now+i,0,mn(8,D-i));i|=7;continue;}
    now[i]=0;
    const float dx=origin.x+step*i,d2=dx*dx+dy*dy;
    if(d2>clip||mx(ab(i-half),ab(j-half))<hole)continue;
    const int u=i+ii,column=U(u+33554432)%D;
    const float x=u*step,y=v*step;
    B &state=look[r][row][column];
    const U turn=u+v+frame;
    // The solver ticks thirty times a second, so near water is read again on
    // every other frame and the rest less often. The waves go on in between.
    if(!state||!paced||!(turn%(d2<576?2:r?6:4))){
     auto &a=cache[r][row][column];
     const bool moved=a.i!=int(x)||a.j!=int(y);
     bool changed=!state;
     const U bedRev=bedCache::at(x,y);
     const bool regional=regions::near(x,y);
     const bool anew=moved||a.regional!=regional||bedCache::dirty(x,y,a.stamp,bedRev);
     a.stamp=bedRev;
     auto *bed=regional?&columns[r][row][column]:nullptr;
     if(bed&&anew)*bed={terrainZ(x,y),-1};
     const V offset={dx,dy,0};
     if(anew||!paced||!(turn&7)||visibleCam(gridCam(offset,a.edge<4?a.z:Z-h),step*3+2))
      changed|=resolve(a,lastFlow[r][row][column],x,y,anew,fine,regional,anew?0:a.excluded,bed,bedRev);
     if(changed){
      touch(row);
      state=Known+(a.edge<0?Water:0)+(a.edge<4?Level:0);
      picture[r*D+row][column]={a.z,a.bed,a.edge,a.warp,a.current.x,a.current.y,float(Wide*a.wide+Local*a.local),a.ink};
     }
    }
    now[i]=d2<outer*outer?state:d2<sq(outer+5)?state&~Water:Known;
    if(!i||!j)continue;
    const B b=before[i-1],o=before[i],e=now[i-1],p=now[i],any=b|o|e|p,all=b&o&e&p;
    if(!(any&Water)||!(all&Known))continue;
    const U cell=i|j<<8;
    if(!clipBanks){if(all&Level)quads[nq++]=cell;continue;}
    if(all&Water){quads[nq++]=cell;continue;}
    // Corners in the order of shore: a wet one sets its bit.
    const int wetCorners=!!(b&Water)+2*!!(o&Water)+4*!!(p&Water)+8*!!(e&Water);
    banks[nb++]=cell|wetCorners<<16;
    const int corner[4][2]={{i-1,j-1},{i,j-1},{i,j},{i-1,j}};
    for(int k=0;k<4;k++)if(!(wetCorners>>k&1)){
     // The height of a dry bank is looked up once, when water reaches it.
     const int cu=U(corner[k][0]+ii+33554432)%D,cv=U(corner[k][1]+jj+33554432)%D;
     auto &pixel=picture[r*D+cv][cu];
     if(pixel.edge>=4&&!(int(pixel.kind)&Grounded)){
      pixel.level=terrainZ((corner[k][0]+ii)*step,(corner[k][1]+jj)*step);
      pixel.kind+=Grounded;touch(cv);
     }
    }
   }
  }
  q.quads=nq-q.quad;q.banks=nb-q.bank;
 }
 sheet.on=1;sheet.rings=rings;sheet.banks=clipBanks;sheet.fade=fade;sheet.wet=wet;sheet.z=Z;sheet.east=chartEast;
 sheet.age=t-4*fl(t*.25f);
 sheet.haze[0]=haze.x;sheet.haze[1]=haze.y;sheet.haze[2]=haze.z;
 total=6*nq+18*nb;
}
}
