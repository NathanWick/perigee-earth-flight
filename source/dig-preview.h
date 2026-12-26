// Intersect the actual air spans, rather than asking if a standing
// character fits in a column. Traverse every cell, including corner slivers.
// Full-precision XY keeps neighbouring metre cells distinct across Earth.
double rockHit[9];
// The sightline ends where the renderer fades the last terrain ring.
// Deep vertical cuts can run all the way to the bottom of the world.
API(toolReach) double toolReach(double z,double u,double v,double w){
 double xy=__builtin_sqrt(u*u+v*v);
 double horizontal=xy>0?1/(chartEdge()*xy):1e8;
 double vertical=w<0?(recipe::radius+1+z)/-w:w>0?(9001-z)/w:1e8;
 return horizontal<vertical?horizontal:vertical;
}
API(digRay) double* digRay(double x,double y,double z,double u,double v,double w,double reach){
 double bound=toolReach(z,u,v,w);
 if(reach>bound)reach=bound;
 int i=__builtin_floor(x),j=__builtin_floor(y);
 double d=0;int nx=0,ny=0;
 while(d<=reach){
  double a=ab(u)<1e-8f?1e8:((u>0?i+1:i)-x)/u;
  double b=ab(v)<1e-8f?1e8:((v>0?j+1:j)-y)/v;
  double end=a<b?a:b,hi=z+w*d;
  auto &c=probe(i,j,hi);
  auto hit=[&](double t,float ex,float ey,float ez){
   rockHit[0]=x+u*t;rockHit[1]=y+v*t;rockHit[2]=z+w*t;
   rockHit[3]=i;rockHit[4]=j;rockHit[5]=ex;rockHit[6]=ey;rockHit[7]=ez;rockHit[8]=t;
   return rockHit;
  };
  int k=0;
  for(;k<c.n;k++){
   auto r=c.air[k];
   double floor=r.lo+r.grade*((y-j)+v*d-.5);
   if(hi<floor-1e-5||hi>=r.hi)continue;
   // Once an ascending analytic ray has exited through the roof,
   // a distant hillside is not the next cave wall. The mesh picker
   // already tested all visible lips. Preserve the stair at the exit.
   if(w>=0&&r.hi>=sky&&hi>c.skin+.02f&&d>4.55)return nullptr;
   double slope=w-v*r.grade;
   double down=slope<0?d+(floor-hi)/slope:1e8;
   double up=w>0?d+(r.hi-hi)/w:1e8;
   if(down<=end&&down<=reach&&down<up){
    float inv=1/root(1+sq(r.grade));
    return hit(down,0,-r.grade*inv,inv);
   }
   if(up<=end&&up<=reach)return hit(up,0,0,-1);
   break;
  }
  if(k==c.n&&d>0)return hit(d,nx,ny,0);
  if(end>=1e8)break;
  d=end;nx=ny=0;
  if(a<=b){nx=u>0?-1:1;i-=nx;}
  if(b<=a){ny=v>0?-1:1;j-=ny;}
 }
 return nullptr;
}
// For a rock stroke return the parts of the selected 2x2 columns that
// are still solid. Never preview the air already removed by older cuts.
struct Slice{int x,y;float bottom,top;};
Slice slices[100*(maxCuts+8)];
API(digSlices) Slice* digSlices(){return slices;}
API(digVolume) int digVolume(int x,int y,int cm,int op){
 if(op==35){
  if(active>32764)return 0;
  int n=0;float z=cm*.01f;
  for(int j=y-1;j<=y;j++)for(int i=x-1;i<=x;i++){
   if(!canCut(i,j))continue;
   float lo;
   if(raiseFloor(i,j,z,&lo))slices[n++]={i,j,lo,z};
   else if(auto d=find(i,j))for(int k=0;k<d->n;k++){
    auto r=d->gaps[k];
    if(z<=r.lo+.001f||z>r.lo+1.6f)continue;
    slices[n++]={i,j,r.lo,mn(r.hi,z)};break;
   }
  }
  return n;
 }
 int width=laserWidth(cm);
 if(!width)width=2;
 if((op!=33&&op!=34)||active>32768-width*width)return 0;
 int count=0;
 float z=cm*.01f,high=z+(op==34?2.65f:.88f);
 for(int j=y-width/2;j<y+(width+1)/2;j++)for(int i=x-width/2;i<x+(width+1)/2;i++){
  if(!canCut(i,j))continue;
  auto *old=find(i,j);
  if(old&&old->n>=maxCuts){
   bool joins=false;
   for(int k=0;k<old->n;k++)joins|=z<=old->gaps[k].hi&&high>=old->gaps[k].lo;
   if(!joins)continue;
  }
  auto &c=probe(i,j,z);
  float lo=z;
  for(int k=0;k<c.n&&lo<high;k++){
   auto r=c.air[k];
   if(r.lo>lo+.0001f)slices[count++]={i,j,lo,mn(r.lo,high)};
   lo=mx(lo,r.hi);
  }
 }
 return count;
}
