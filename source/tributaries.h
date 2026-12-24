// Reserve watersheds drain south. Keep the gauged reaches and their
// mouths fixed, but let the floodplains wind independently upstream.
float reserveAxis(int kind,float y){
 float scale=kind==1?1:kind==2?.63f:kind==4?.48f:.55f;
 float base=scale*(62*sin1(.007f*y)+20*sin1(.016f*y));
 float w=sm(340,550,ab(y))*sm(1660,1140,ab(y));
 if(!w)return base;
 // The original Frostcut impoundment extends to the 600 m gauge.
 if(kind==4)w*=sm(605,790,y)+sm(-340,-450,y);
 float phase=y*.018f+kind*2.4f;
 float a= .68f+noise(.0026f*y,kind+6.1f);
 return base+w*a*((27+24*scale)*sin1(phase+.74f*sin1(.009f*y+kind))+11*sin1(2.17f*phase+.5f*cos1(phase)));
}
namespace tributaries {
constexpr int size=641,half=320;
// Cache a signed bank distance at 4 m spacing. Each field is generated
// locally once. No extra network asset or random state in a saved world.
struct Field {
 float swing,centre[2];
 float grade(float y)const{
  float delta=y-centre[y>0];
  return y-delta*sm(163,88,ab(delta));
 }
 short dist[size*size];
 bool ready;
 void segment(float x,float y,float u,float v,float r,float s){
  float dx=u-x,dy=v-y,inv=1/(dx*dx+dy*dy);
  int i0=mx(0,half+fl((mn(x,u)-36)/4)),i1=mn(size-1,half+fl((mx(x,u)+36)/4));
  int j0=mx(0,half+fl((y-36)/4)),j1=mn(size-1,half+fl((v+36)/4));
  for(int j=j0;j<=j1;j++)for(int i=i0;i<=i1;i++){
   float a=(i-half)*4-x,b=(j-half)*4-y,t=sat((a*dx+b*dy)*inv);
   auto& d=dist[i+j*size];
   d=mn(d,10*(root(sq(a-dx*t)+sq(b-dy*t))-mix(r,s,t)));
  }
 }
 // Split each reach at successively finer scales. Choose the lowest
 // saddle near the midpoint with a penalty for cutting across the ridge.
 void valley(float x,float y,float u,float v,float r,float s,U id,int depth){
  if(!depth){segment(x,y,u,v,r,s);return;}
  float h=(v-y)*.5f,b=y+h;
  float base=(x+u)*.5f+h*sm(9,69,h)*swing*sin1(.029f*b+int(id%19));
  float score=10,a=base;
  for(int k=-2;k<=2;k++){
   float d=(k+rand1(id)-.5f)*.23f,q=base+h*d;
   float z=noise(.004f*q+17,.004f*b+19)+.47f*noise(.018f*q,.018f*b)+.19f*noise(.053f*q,.053f*b);
   float cost=z+.57f*d*d+.22f*rand1(id+k);
   if(cost<score){score=cost;a=q;}
  }
  float m=(r+s)*(.46f+.08f*rand1(id+5));
  valley(x,y,a,b,r,m,2*id,depth-1);
  valley(a,b,u,v,m,s,2*id+1,depth-1);
 }
 void grow(int kind,float from,float side,float length,U id){
  float x=reserveAxis(kind,from),y=from,w=kind==1||kind==2?13:10;
  for(int i=0;i<4;i++,id+=73){
   float sweep=sin1(2.08f*i+id%23);
   float a=x+side*(kind==4?.76f+.61f*sweep+.25f*rand1(id):.75f+.69f*sweep+.24f*rand1(id))*length*.25f,b=y+length*.25f;
   float r=i==3?0:w*.88f;
   valley(x,y,a,b,w,r,id,4);
   if(i<3){
    // Shared knots make genuine confluences even after subdivision.
    float sign=i==1?-side:side;
    float u=a+sign*(125+95*rand1(id+2)),v=b+105+45*rand1(id+3);
    valley(a,b,u,v,7,5,id+9,4);
    valley(u,v,u+sign*(105+110*rand1(id+1)),v+96,5,0,id+21,4);
    valley(u,v,u+sign*38,v+148,4,0,id+33,4);
   }
   x=a;y=b;w=r;
  }
 }
 void generate(int kind){
  swing=kind==4?0:.46f;
  for(auto& d:dist)d=30000;
  for(int j=0;j<2;j++){
   U id=seed(kind,j);
   float y=j?376:-1090,side=rand1(id)>.5f?1:-1;
   // Place an elongated pool on the strongest bend in each valley.
   // Union the signed distance with the tributaries before grading.
   float score=-1;
   for(int n=0;n<=12;n++){
    float b=(j?1:-1)*(790+n*12),a=reserveAxis(kind,b);
    float turn=ab(reserveAxis(kind,b-49)+reserveAxis(kind,b+49)-2*a);
    if(turn>score){centre[j]=b;score=turn;}
   }
   float cy=centre[j],cx=reserveAxis(kind,cy),r=61+30*rand1(id+47);
   for(int v=-38;v<=38;v++)for(int u=-34;u<=34;u++){
    float a=u*4,b=v*4;
    float d=root(sq(a+.22f*b)+sq(b*.75f))-r+6*sin1(.067f*a+.04f*b)+4*sin1(.09f*b);
    auto &cell=dist[(half+int(cy/4)+v)*size+half+int(cx/4)+u];
    cell=mn(cell,10*d);
   }
   grow(kind,y,side,700,id);
   grow(kind,y+140,-side,548,id+31);
   // A side channel leaves and rejoins the main river around a bar.
   float x=reserveAxis(kind,y+210),v=y+210;
   for(int i=1;i<=44;i++){
    float t=i/44.f,b=y+210+350*t;
    float a=reserveAxis(kind,b)+side*sq(sin1(PI*t))*(89+17*sin1(TAU*t+kind));
    segment(x,v,a,b,8,8);x=a;v=b;
   }
  }
  // Extend the exact banks into the surrounding hills without a cliff
  // at the source of each stream. Orthogonal / diagonal costs in dm.
  for(int step=1;step>=-1;step-=2){
   for(int j=1;j<size-1;j++)for(int i=1;i<size-1;i++){
    int n=step>0?j*size+i:size*size-1-j*size-i;
    auto p=dist+n-step*size;
    dist[n]=mn(dist[n],mn(40+mn(dist[n-step],*p),57+mn(p[-1],p[1])));
   }
  }
  ready=true;
 }
 float sample(int kind,float x,float y){
  if(!ready)generate(kind);
  x=x*.25f+half;y=y*.25f+half;
  int i=fl(x),j=fl(y);
  auto p=dist+j*size+i;
  return .1f*mix(mix(p[0],p[1],x-i),mix(p[size],p[size+1],x-i),y-j);
 }
};
Field fields[4];
Field& of(int kind){
 auto& field=fields[kind==1?0:kind==2?1:kind==4?2:3];
 if(!field.ready)field.generate(kind);
 return field;
}
// Distance to the nearest side stream anywhere, also past the edge of the
// survey. bank() below fades its survey out and may only be used for water.
float away(int kind,float x,float y){
 float a=mn(1272,mx(-1272,x)),b=mn(1272,mx(-1272,y));
 return mx(0,of(kind).sample(kind,a,b))+root(sq(x-a)+sq(y-b));
}
float grade(int kind,float y){
 auto& field=fields[kind==1?0:kind==2?1:kind==4?2:3];
 if(!field.ready)field.generate(kind);
 return field.grade(y);
}
float bank(int kind,float x,float y,float d){
 float w=sm(200,335,ab(y))*sm(1270,1090,mx(ab(x),ab(y)));
 if(!w)return d;
 auto& field=fields[kind==1?0:kind==2?1:kind==4?2:3];
 return mix(d,mn(d,field.sample(kind,x,y)),w);
}
}
