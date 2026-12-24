// A fixed geographic graph. Only routes near the addressed 8 km cell
// participate in grading, planting or deck support.
float surveyTerrain(float x,float y);
namespace highways {
constexpr int capacity=12000,limit=100000;
struct Link{V a,d;float inverse,length,start;int number;};
Link road[capacity];
struct Ref{int i,j,k,next;};
Ref refs[limit];
int heads[65536],size,used;
union Chart{float points[2*capacity];int words[2*capacity];} chart;
API(highwayData) void *highwayData(){return &chart;}
API(openHighways) int openHighways(int bytes){
 if(size||bytes<=0||bytes%4||bytes>sizeof chart)return 0;
 int n=0;
 while(n<bytes/4){
  if(n+2>bytes/4)return 0;
  int number=chart.words[n++],points=chart.words[n++];
  if(number<1||number>999||points<2||points>capacity||n+2*points>bytes/4)return 0;
  V a={chart.points[n],chart.points[n+1],0};n+=2;
  float along=0;
  for(int t=1;t<points;t++){
   V b={chart.points[n],chart.points[n+1],0};n+=2;
   V d=b-a;float len=root(dot(d,d));
   if(len<1||len>60000||ab(a.x)>6000000||ab(a.y)>3200000)return 0;
   road[size]={a,d,1/(len*len),len,along,number};
   for(int j=int(mn(a.y,b.y)-310)>>13;j<=(int(mx(a.y,b.y)+310)>>13);j++)
    for(int i=int(mn(a.x,b.x)-310)>>13;i<=(int(mx(a.x,b.x)+310)>>13);i++){
     if(used>=limit)return 0;
     int &head=heads[seed(i,j)&65535];
     refs[used]={i,j,size,head};head=++used;
    }
   along+=len;a=b;size++;
  }
 }
 ++revision;return size;
}
struct Hit{float distance;int index;float t;};
Hit nearest(float x,float y){
 Hit h={1e8f,-1,0};
 if(!size||planet::id)return h;
 int i=int(fl(x))>>13,j=int(fl(y))>>13;
 for(int k=heads[seed(i,j)&65535];k;k=refs[k-1].next){
  auto &b=refs[k-1];if(b.i!=i||b.j!=j)continue;
  auto &r=road[b.k];
  V p=V{x,y,0}-r.a;
  float t=sat(dot(p,r.d)*r.inverse);
  V q=p-r.d*t;
  float d=dot(q,q);
  if(d<h.distance)h={d,b.k,t};
 }
 h.distance=root(h.distance);
 return h;
}
bool lane(float x,float y){return size&&nearest(x,y).distance<14;}
API(interstate) int interstate(float x,float y){
 auto h=nearest(x,y);return h.distance<14?road[h.index].number:0;
}
// A shared smooth grade field ensures even crossing or merged corridors
// have the same height. Use regional relief, never current excavations.
struct Node{int i,j;float z;bool set;};
Node nodes[8192];
float datum(int i,int j){
 auto &node=nodes[seed(i,j)&8191];
 if(node.set&&node.i==i&&node.j==j)return node.z;
 watershed::SurveyScope natural;watershed::Regional scope(true);
 float sum=0,weight=0,low=5,x=i*1536,y=j*1536;
 for(int b=-1;b<=1;b++)for(int a=-1;a<=1;a++){
  float u=x+a*540,v=y+b*540;
  float w=(a?1:2)*(b?1:2);
  auto bank=district::survey(u,v);
  if(bank.water<1500)low=mx(low,bank.level+8);
  sum+=w*countryRock(u,v);weight+=w;
 }
 node={i,j,mx(low,sum/weight),true};
 return node.z;
}
// Low-pass the coarse target before applying a clearance envelope.
Node grades[8192],clearance[16384];
void forget(){
 for(auto &n:nodes)n.set=false;
 for(auto &n:grades)n.set=false;
 for(auto &n:clearance)n.set=false;
}
float gradeNode(int i,int j){
 auto &node=grades[seed(i,j)&8191];
 if(node.set&&node.i==i&&node.j==j)return node.z;
 float h=.48f*datum(i,j)+.13f*(datum(i+1,j)+datum(i-1,j)+datum(i,j+1)+datum(i,j-1));
 node={i,j,h,true};return h;
}
float regional(float x,float y){
 float u=x/1536,v=y/1536;
 int i=fl(u),j=fl(v);
 return mix(mix(gradeNode(i,j),gradeNode(i+1,j),u-i),mix(gradeNode(i,j+1),gradeNode(i+1,j+1),u-i),v-j);
}
// Every road sharing a stream crossing climbs the same approach. Only
// survey immutable channels. Later floods can still overtop the bridge.
float span(int i,int j){
 auto &node=clearance[seed(i,j)&16383];
 if(node.set&&node.i==i&&node.j==j)return node.z;
 float x=i*256,y=j*256,z=regional(x,y),required=z;
 auto main=district::survey(x,y);
 if(main.water<560)required=mx(required,main.level+8);
 for(int b=j-4;b<j+4;b++)for(int a=i-4;a<i+4;a++){
  auto &e=watershed::build(a,b);
  if(!e.next||e.z0+7<=required)continue;
  for(int k=0;k<=watershed::parts;k+=2){
   float u=e.x[k],v=e.y[k],d=root(sq(x-u)+sq(y-v));
   if(d>975||nearest(u,v).distance>98)continue;
   float bank=landform::on?e.z[k]:mix(e.z0,e.z1,e.s[k]/e.length());
   required=mx(required,mix(z,bank+7-.105f*mx(0,d-450),sm(975,600,d)));
  }
 }
 node={i,j,required,true};return required;
}
float level(float x,float y){
 if(!watershed::enabled)return regional(x,y);
 float u=x/256,v=y/256;
 int i=fl(u),j=fl(v);
 return mix(mix(span(i,j),span(i+1,j),u-i),mix(span(i,j+1),span(i+1,j+1),u-i),v-j);
}
API(highwayDeck) float deck(float x,float y){
 if(!size||nearest(x,y).distance>10.6f)return -1e8f;
 return level(x,y);
}
float floor(float x,float y,float below,float ground){
 float z=deck(x,y);
 return z<=below?mx(ground,z):ground;
}
float ceiling(float x,float y,float above,float roof){
 float z=deck(x,y)-.76f;
 return z>above?mn(roof,z):roof;
}
float grade(float x,float y,float rock){
 auto a=nearest(x,y);if(a.distance>=300)return rock;
 float at=level(x,y)-.065f;
 // Leave open water and deep valleys untouched below the viaduct.
 float bank=shoreDistance(x,y);
 if(bank<=0||land(x,y)<.046f)return rock;
 float lift=at-rock;
 float fill=sm(0,12,bank)*(1-sm(12,28,lift));
 float verge=mn(300,31+.86f*ab(lift));
 return mix(rock,at,sm(verge,13,a.distance)*(lift>0?fill:1));
}
// The concrete beside and below a bridge, for whatever drives into it. Same
// layout as the drawing: stretches of 12 m, and a pair of piers every fourth.
constexpr float rail=.95f;
template<class F> void bridges(float x,float y,float range,F stretch){
 if(!size||planet::id)return;
 const int i=int(fl(x))>>13,j=int(fl(y))>>13;
 for(int key=heads[seed(i,j)&65535];key;key=refs[key-1].next){
  auto &b=refs[key-1];if(b.i!=i||b.j!=j)continue;
  auto &r=road[b.k];
  const V dir=r.d*(1/r.length),side={dir.y,-dir.x,0},p=V{x,y,0}-r.a;
  const float along=dot(p,dir);
  if(ab(dot(p,side))>11+range||along<-range||along>r.length+range)continue;
  for(float k=mx(0,fl((along-range)/12)*12);k<mn(r.length,along+range);k+=12){
   const float last=mn(k+12,r.length);const V mid=r.a+dir*((k+last)*.5f);
   if(level(mid.x,mid.y)-surveyTerrain(mid.x,mid.y)>1.6f)stretch(r.a+dir*k,r.a+dir*last,side,int(k/12));
  }
 }
}
template<class F> void piers(float x,float y,float range,F pier){
 bridges(x,y,range,[&](V a,V,V side,int n){
  if(n%4==0)for(int sign=-1;sign<=1;sign+=2){V q=a+side*(6*sign);q.z=level(q.x,q.y)-.4f;pier(q,surveyTerrain(q.x,q.y)-7);}
 });
}
}
