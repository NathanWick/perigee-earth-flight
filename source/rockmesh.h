// Mesh exposed rock, including sky-facing cuts, into the retained block
// buffer. Closed spans can share x,y without sharing a floor or ceiling.
namespace strata {
constexpr int radius=54;
struct Cell {U rev;int x,y,layer;Column c;};
Cell window[128*128];
int slice,ox,oy;
Column& load(int i,int j){
 Cell &q=window[(i&127)+128*(j&127)];
 if(q.rev!=revision||q.x!=i||q.y!=j||q.layer!=slice){
  q.x=i;q.y=j;q.layer=slice;q.rev=revision;
  q.c=section(i,j,slice);
 }
 return q.c;
}
void quad(V a,V b,V c,V d,V tint){
 U ink=pack(tint);
 V v=toCam(a),w=toCam(b),u=toCam(c),t=toCam(d);
 tri(v,w,u,ink,ink,ink);tri(v,u,t,ink,ink,ink);
}
bool deep;
bool eligible(int i,int j){
 return ab(i-ox)<radius&&ab(j-oy)<radius&&
  (deep||find(i,j)||hollows::tube(i+.5f,j+.5f));
}
// Slope floor planes in the direction of the passage. Voxel steps,
// shafts, junctions and arches are differences of neighbouring spans.
void cell(int i,int j){
 if(modified(i,j))return;
 auto &c=load(i,j);
 if(c.breach)cuts[256+i-ox+512*(256+j-oy)]=255;
 int n=c.n-!c.breach;
 if(!n)return;
 V E={1,0,0},N={0,1,0};
 float x=i,y=j;
 float d2=sq(x+.5f-X)+sq(y+.5f-Y);
 U id=seed(i,j);
 float variation=.92f+.16f*rand1(id);
 V rock=c.lava?rgb(0x78544a):rgb(0x78828a);
 V shale=c.lava?rgb(0x4f3430):rgb(0x525868);
 V soil=rgb(0x906343);
 auto tone=[&](float z,float weight){
  float dep=c.skin-z;
  float sun=sm(12,0,dep)*.47f+(c.breach?.24f:0);
  float bounce=.16f+.35f/(1+.039f*(d2+sq(Z-z)));
  float warm=sm(.3f,4.7f,dep);
  float band=sm(-.96f,.99f,sin1(z*1.8f+.19f*x+.08f*y)+.47f*rand1(id+int(fl(z))));
  V col=mix(soil,mix(shale,rock,band),warm);
  V lit=col*((sun+bounce)*variation*weight);
  return mix(lit,rgb(0x090b13),sm(750,2420,d2));
 };
 for(int k=0;k<n;k++){
  Span r=c.air[k];
  bool open=r.hi==sky;
  if(!open&&!deep&&!hollows::tube(x+.5f,y+.5f)&&!find(i,j))continue;
  float stop=open?mx(c.skin+4,groundAt(x+.5f,y+.5f)+2):r.hi;
  if(stop<Z-95||r.lo>Z+95)continue;
  if(!visible({x+.5f,y+.5f,(r.lo+stop)*.5f},1.5f+(stop-r.lo)*.5f))continue;
  V a={x,y,r.lo-r.grade*.5f},b=a+N+V{0,0,r.grade};
  if(Z+guard+1>r.lo){
   V floor=tone(r.lo,1.15f);
   if(c.lava)floor=floor+V{28,6,1};
   quad(a,a+E,b+E,b,floor);
  }
  if(!open&&Z-guard<r.hi+.1f){
   V v={x,y,r.hi};
   quad(v,v+N,v+N+E,v+E,tone(r.hi,.53f));
  }
  for(int u=0;u<4;u++){
   int dx=u==0?1:u==1?-1:0,dy=u==2?1:u==3?-1:0;
   V e={x+float(dx>0),y+float(dy>0),0},v=dx?N:E;
   if((X-e.x)*dx+(Y-e.y)*dy>guard+.12f)continue;
   float t=dy*.5f,base=r.lo+t*r.grade;
   float start=base;
   auto wall=[&](float lo,float hi,bool outside=false){
    if(hi<=lo+.0002f)return;
    // A tall shaft is compressed to one run in storage. Subdivide
    // only the visible wall into strata for lighting and nearby detail.
    float dz=dx&&lo==base?r.grade*.5f:0;
    float z=lo;
    for(int step=0;z<hi&&step<37;step++){
     float next=(step>=35||z>=Z+16)?hi:mn(hi,mx(Z-16,fl(z+1.15f)));
     float top0=next,top1=next;
     if(outside&&next==hi){
      // Continue into the solid by a small amount at the irregular
      // contact with the exterior mesh, even as its distant LOD changes.
      top0=mx(z,groundAt(e.x,e.y)+.12f);
      top1=mx(z,groundAt(e.x+v.x,e.y+v.y)+.12f);
     }
     V l=e+V{0,0,z-dz},r0=e+v+V{0,0,z+dz};
     V tint=tone((z+next)*.5f,(dx?.86f:1.04f)*(.9f+.18f*rand1(id+int(fl(z))*109)));
     quad(l,r0,e+v+V{0,0,top1},e+V{0,0,top0},tint);
     z=next;dz=0;
    }
   };
   int l=i+dx,m=j+dy;
   if(!eligible(l,m)){
    if(open){
     float edge=mx(groundAt(e.x,e.y),groundAt(e.x+v.x,e.y+v.y));
     wall(start,mx(edge+.06f,start+.01f),true);
    }else wall(start,stop);
    continue;
   }
   auto &other=load(l,m);
   for(int j=0;j<other.n&&start<stop;j++){
    auto f=other.air[j];
    float low=f.lo-t*f.grade;
    if(f.hi<=start)continue;
    bool contact=f.hi==sky&&!other.breach&&open;
    if(contact)low=mx(groundAt(e.x,e.y),groundAt(e.x+v.x,e.y+v.y))+.06f;
    wall(start,contact?mx(low,start+.01f):mn(stop,low),contact);
    start=mx(start,f.hi);
   }
   wall(start,stop);
  }
 }
}
void mesh(){
 if(h>230&&!params[128])return;
 ox=fl(X);oy=fl(Y);slice=band(Z);
 auto p=hollows::site(X,Y);
 bool in=hollows::zone(p);
 if(!in&&!active)return;
 // Only the two strata within sight of the eye are needed. A cavity
 // more than one band away is separated by solid rock.
 deep=Z<skin(X,Y)-2||cut(X,Y);
 if(deep&&(!in||Z<hollows::floor(p.y,p,1)-3)){
  for(int j=oy-radius+1;j<oy+radius;j++)for(int i=ox-radius+1;i<ox+radius;i++){
   Span a;
   bool possible=false;
   for(int k=slice-1;k<=slice+1&&!possible;k++)possible=pocket(i,j,k,sky,a);
   if(possible||find(i,j)||hollows::tube(i+.5f,j+.5f))cell(i,j);
  }
  return;
 }
 deep=false;
 if(in){
  for(int j=oy-radius+1;j<oy+radius;j++){
   float y=j+.5f-(Y-p.y);
   if(y<0||y>=hollows::length)continue;
   float x=X-p.x+hollows::axis(y,p),r=hollows::width(y,p.id);
   float u=hollows::offset(y,p.id);
   for(int i=mx(ox-radius+1,fl(x+mn(0,u)-r));i<ox+radius&&i<x+mx(0,u)+r;i++){
    if(mn(ab(i+.5f-x),ab(i+.5f-x-u))>=r)continue;
    cell(i,j);
   }
  }
 }
 for(int a=0;a<active;a++){
  Drill &d=digs[a];if(!d.n||ab(d.x-ox)>=radius||ab(d.y-oy)>=radius)continue;
  if(!in||!hollows::tube(d.x+.5f,d.y+.5f))cell(d.x,d.y);
 }
}
}
