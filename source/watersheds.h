// A global downhill graph. Cache indices are never addresses in the graph.
// Generate from the untouched survey, before caves, excavations or live water.
// A cache miss across a page boundary therefore resolves the very same node.
namespace watershed {
bool portal(float x,float y);
using Id=long long;
constexpr Id first=1LL<<40;
constexpr int step=256,parts=8;
bool enabled=true,regional=false;
// Avoid building subpixel channels for a continental map or outer mesh.
struct Regional{
 bool saved=regional;
 Regional(bool coarse){regional=coarse;}
 ~Regional(){regional=saved;}
};
Id key(int i,int j){return first+(Id(i+131072)<<18)+(j+131072);}
int east(Id k){return int((k-first)>>18)-131072;}
int north(Id k){return int(k&262143)-131072;}
bool eligible(float x,float y){
 return enabled&&!regional&&!blank::bare()&&district::ready&&mx(ab(x),ab(y))>9600&&ab(x)<30000000&&ab(y)<16000000;
}
// Earth Studio can preview relief at different strengths. Never bake
// its temporary settings into a cached watershed shared with gameplay.
struct SurveyScope{
 float r=reliefBias,w=widthBias,v=valleyBias,d=district::drift;
 SurveyScope(){reliefBias=widthBias=valleyBias=district::drift=0;}
 ~SurveyScope(){reliefBias=r;widthBias=w;valleyBias=v;district::drift=d;}
};
struct Node {
 Id id;
 float x,y,z,supply,flow;
 int dx,dy;
 bool outlet,routed;
};
Node nodes[256][256];
int index(int x){return x&255;}
Node& point(int i,int j){
 Node &p=nodes[index(i)][index(j)];
 Id id=key(i,j);
 if(p.id==id)return p;
 SurveyScope survey;
 p={id};
 U h=seed(i,j);
 // Choose among low saddles inside the cell. A river or the sea acts
 // as an outlet. Retain a margin for meanders, even at the dateline.
 float low=1e8f;
 for(int a=0;a<3;a++){
  float x=i*step+int(64+128*rand1(h+2*a)),y=j*step+int(64+128*rand1(h+2*a+1));
  if(mx(ab(x),ab(y))<10240)continue; // preserve village and reserve drainage
  auto w=district::survey(x,y);
  bool sea=land(x,y)<.046f;
  float z=sea?0:bareRock(x,y,false,w);
  bool outlet=sea||w.water<=0;
  if(z<low||outlet){
   p.x=x;p.y=y;p.z=low=z;p.outlet=outlet;
   if(outlet)break;
  }
 }
 if(low==1e8f||portal(p.x,p.y)){p.z=1e8f;p.outlet=true;return p;}
 auto climate=district::weatherAt(p.x,p.y);
 float snow=sm(1950,4100,climate.elevation);
 p.supply=.34f+sm(.14f,.67f,climate.wet)*.84f+snow*.49f;
 return p;
}
Node& route(int i,int j){
 Node &p=point(i,j);
 if(p.routed||p.outlet)return p;
 p.routed=true;
 float best=0;
 for(int b=-1;b<=1;b++)for(int a=-1;a<=1;a++){
  if(!a&&!b)continue;
  auto &q=point(i+a,j+b);
  if(q.z>=p.z-.015f)continue;
  float grade=(p.z-q.z)/root(sq(q.x-p.x)+sq(q.y-p.y));
  // Prefer a direct outlet over a marginally steeper, dry neighbour.
  if(q.outlet)grade*=1.4f;
  if(grade>best){p.dx=a;p.dy=b;best=grade;}
 }
 return p;
}
// Bounded upstream accumulation. The minimum contribution over 12 hops
// exceeds the threshold. Once wet a channel cannot disappear downstream
// just because its oldest headwaters fell out of the accumulation window.
constexpr float threshold=4;
float collect(int i,int j,int depth=12){
 Node &p=point(i,j);
 if(depth==12&&p.flow)return p.flow;
 float total=p.supply;
 if(depth)for(int b=-1;b<=1;b++)for(int a=-1;a<=1;a++){
  if(!a&&!b)continue;
  auto &q=route(i+a,j+b);
  if(q.dx==-a&&q.dy==-b)total+=collect(i+a,j+b,depth-1);
 }
 if(depth==12)p.flow=total;
 return total;
}
struct Arc {
 Id id,next;
 float x[parts+1],y[parts+1],s[parts+1],z[parts+1],z0,z1,r0,r1,minX,minY,maxX,maxY;
 float firstX[parts+1],firstY[parts+1]; // Its course on the world's first day.
 bool outlet;
 float pool,centre;
 // A shallow bend impounds the centre of a reach. Recover the full
 // downhill drop on either side, preserving the two junction levels.
 float waist(float t)const{return pool?sm(.37f,.11f,ab(t-centre)):0;}
 float width(float t)const{return mix(r0,r1,t)+pool*waist(t);}
 float stage(float t)const{
  t=mix(t,centre,waist(t));
  if(!landform::on)return mix(z0,z1,t);
  float at=t*s[parts];
  int k=1;while(k<parts&&s[k]<at)k++;
  return mix(z[k-1],z[k],sat((at-s[k-1])/mx(.01f,s[k]-s[k-1])));
 }
 float length()const{return s[parts];}
};
Arc arcs[128][128];
float radius(float flow){return mn(18,3.5f+1.65f*root(flow));}
// Move a finished reach to its place at today's date. Its two junctions,
// levels and flow stay as surveyed, so the network never reconnects. Only
// a mouth on a larger river follows that river's bank.
void wander(Arc &e,U h,float today){
 int stop=parts;
 while(stop>1&&e.s[stop]==e.s[stop-1])stop--;
 float dx=e.x[stop]-e.x[0],dy=e.y[stop]-e.y[0],L=root(dx*dx+dy*dy);
 if(L<1)return;
 // Ponds hold their basin while the stream on either side moves.
 float shift[parts]={},reach=mn(15,L*.07f),phase=TAU*rand1(h+611);
 for(int a=1;a<stop;a++){
  float t=float(a)/stop,p=phase+t*7.5f;
  float d=reach*4*t*(1-t)*(1-e.waist(e.s[a]/e.length()))*(sin1(p-today)-sin1(p));
  shift[a]=d;
 }
 for(int a=1;a<stop;a++){e.x[a]-=dy/L*shift[a];e.y[a]+=dx/L*shift[a];}
 if(e.outlet&&district::survey(e.x[stop],e.y[stop]).water<=0){
  float old=district::drift;district::drift=today;
  float &x=e.x[stop],&y=e.y[stop];
  for(int k=0;k<5;k++){
   float water=district::survey(x,y).water;
   if(water<=0||water>400)break;
   float gx=district::survey(x+4,y).water-district::survey(x-4,y).water;
   float gy=district::survey(x,y+4).water-district::survey(x,y-4).water;
   float g=root(gx*gx+gy*gy);
   if(g<.5f)break;
   x-=gx/g*(water+1.5f);y-=gy/g*(water+1.5f);
  }
  district::drift=old;
 }
 e.minX=e.maxX=e.x[0];e.minY=e.maxY=e.y[0];
 for(int a=1;a<=parts;a++){
  if(a>stop){e.x[a]=e.x[stop];e.y[a]=e.y[stop];e.s[a]=e.s[stop];continue;}
  e.s[a]=e.s[a-1]+root(sq(e.x[a]-e.x[a-1])+sq(e.y[a]-e.y[a-1]));
  e.minX=mn(e.minX,e.x[a]);e.minY=mn(e.minY,e.y[a]);e.maxX=mx(e.maxX,e.x[a]);e.maxY=mx(e.maxY,e.y[a]);
 }
}
Arc& build(int i,int j){
 Arc &e=arcs[i&127][j&127];
 Id id=key(i,j);
 if(e.id==id)return e;
 const float today=district::drift;
 SurveyScope survey;
 e.id=id;e.next=0;e.pool=0;e.centre=.5f;
 auto &p=route(i,j);
 if(p.outlet||(!p.dx&&!p.dy)||collect(i,j)<threshold)return e;
 int u=i+p.dx,v=j+p.dy;
 auto &q=route(u,v);
 // Do not paint a lone wet dash in a tiny closed depression.
 if(!q.outlet&&!q.dx&&!q.dy){
  bool upstream=false;
  for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){
   if(!a&&!b)continue;
   auto &r=route(i+a,j+b);
   if(r.dx==-a&&r.dy==-b&&collect(i+a,j+b)>=threshold)upstream=true;
  }
  if(!upstream)return e;
 }
 e.next=q.id;e.outlet=q.outlet;
 e.r0=radius(p.flow);
 e.r1=q.outlet?e.r0:radius(collect(u,v));
 if(!q.outlet&&!q.dx&&!q.dy)e.r1*=1.65f; // terminal pool
 e.z0=p.z;e.z1=q.z;
 float dx=q.x-p.x,dy=q.y-p.y,L=root(dx*dx+dy*dy);
 float nx=-dy/L,ny=dx/L;
 U h=seed(i,j);
 e.minX=e.maxX=p.x;e.minY=e.maxY=p.y;
 // Sample the actual valley across three sections and interpolate
 // the lateral offsets. All incoming arms share an exact endpoint.
 float offset[5]={};
 for(int a=1;a<4;a++){
  float best=1e8f,t=a*.25f;
  for(int n=-1;n<=1;n++){
   float d=mn(31,L*.103f)*(n+.38f*(rand1(h+13*a+n)-.5f));
   float x=mix(p.x,q.x,t)+d*nx,y=mix(p.y,q.y,t)+d*ny;
   auto w=district::survey(x,y);
   float score=bareRock(x,y,false,w)+.018f*ab(d)+.48f*rand1(h+13*a+n+35);
   if(score<best){best=score;offset[a]=d;}
  }
 }
 int stop=parts;
 for(int a=0;a<=parts;a++){
  float t=float(a)/parts,d=offset[a/2];
  if(a&1)d=.5f*(d+offset[a/2+1])+10*(rand1(h+a+73)-.5f);
  float x=e.x[a]=a==parts?q.x:mix(p.x,q.x,t)+nx*d;
  float y=e.y[a]=a==parts?q.y:mix(p.y,q.y,t)+ny*d;
  // Join the first wet survey station along the polyline. A long
  // diagonal must not cross the river and climb out on the other bank.
  auto wet=district::survey(x,y);
  if(a>0&&wet.water<=0){
   if(wet.level>=p.z){e.next=0;return e;}
   e.z1=wet.level;e.outlet=true;stop=a;
  }
  e.minX=mn(e.minX,x);e.minY=mn(e.minY,y);e.maxX=mx(e.maxX,x);e.maxY=mx(e.maxY,y);
  e.s[a]=a?e.s[a-1]+root(sq(x-e.x[a-1])+sq(y-e.y[a-1])):0;
  if(a==stop){
   for(int k=a+1;k<=parts;k++){e.x[k]=x;e.y[k]=y;e.s[k]=e.s[a];}
   break;
  }
 }
 // Prefer a broad, low-gradient valley, particularly where the
 // channel changes direction. Keep the margins inside the bin halo.
 if(!e.outlet&&e.length()>185&&e.z0-e.z1<e.length()*.035f){
  float turn=0;
  for(int k=3;k<=5;k++){
   float ax=e.x[k]-e.x[k-2],ay=e.y[k]-e.y[k-2];
   float bx=e.x[k+2]-e.x[k],by=e.y[k+2]-e.y[k];
   float bend=ab(ax*by-ay*bx)/mx(1,root((ax*ax+ay*ay)*(bx*bx+by*by)));
   if(bend>turn){turn=bend;e.centre=mx(.4f,mn(.6f,e.s[k]/e.length()));}
  }
  float flat=sm(.035f,0,(e.z0-e.z1)/e.length());
  if(rand1(h+417)<.08f+.19f*turn+.16f*flat)
   e.pool=mn(68-mx(e.r0,e.r1),24+14*flat+12*turn+14*rand1(h+915));
 }
 if(landform::on){
  // Run down the ground that is there. A straight line between the two
  // junctions would carry the water over every hollow on a dam.
  e.z[0]=e.z0;
  for(int k=1;k<=parts;k++)
   e.z[k]=k>=stop?e.z1:mx(e.z1,mn(e.z[k-1],bareRock(e.x[k],e.y[k],false,district::survey(e.x[k],e.y[k]))-.8f));
 }
 for(int k=0;k<=parts;k++){e.firstX[k]=e.x[k];e.firstY[k]=e.y[k];}
 if(today)wander(e,h,today);
 return e;
}
Arc& arc(Id id){return build(east(id),north(id));}
// Bin the nearby polylines once. The additional margin includes the
// entire graded bank on both sides of a channel.
struct Bin{Id id;int count;Id edges[25];};
Bin bins[64][64];
Bin& nearby(int i,int j){
 Bin &b=bins[i&63][j&63];
 if(b.id==key(i,j))return b;
 b.id=key(i,j);b.count=0;
 const int pad=landform::on?250:136;
 for(int v=j-2;v<=j+2;v++)for(int u=i-2;u<=i+2;u++){
  auto &e=build(u,v);
  if(e.next&&e.maxX>=i*step-pad&&e.minX<=(i+1)*step+pad&&e.maxY>=j*step-pad&&e.minY<=(j+1)*step+pad)b.edges[b.count++]=e.id;
 }
 return b;
}
void overlay(float x,float y,district::Layer &w){
 // Existing wet channels own their beds. They are also the common
 // case for chart sampling and downstream gauges far from the player.
 if(w.water<=-30||!eligible(x,y))return;
 bool surveyed=w.water<=0;
 auto &b=nearby(fl(x/step),fl(y/step));
 float best=1e8f;
 for(int k=0;k<b.count;k++){
  auto &e=arc(b.edges[k]);
  if(x<e.minX-136||x>e.maxX+136||y<e.minY-136||y>e.maxY+136)continue;
  float dist=1e8f,s=0;
  for(int a=1;a<=parts&&e.s[a]>e.s[a-1];a++){
   float dx=e.x[a]-e.x[a-1],dy=e.y[a]-e.y[a-1],px=x-e.x[a-1],py=y-e.y[a-1];
   float t=sat((dx*px+dy*py)/(dx*dx+dy*dy));
   float d=sq(px-t*dx)+sq(py-t*dy);
   if(d<dist){dist=d;s=mix(e.s[a-1],e.s[a],t);}
  }
  float t=s/e.length(),edge=root(dist)-e.width(t);
  if(edge>=65)continue;
  if(!surveyed&&(w.water>0?edge<w.water:edge<=0&&dist<best)){
   best=dist;w.reach=e.id;w.t=s;w.span=65;
   w.level=e.stage(t);
  }
  w.water=mn(w.water,edge);
 }
}
// How far the nearest stream was on the world's first day, up to about a
// hundred metres. What is placed by this stays put while the streams move.
float firstDay(float x,float y){
 float best=9999;
 if(!eligible(x,y))return best;
 auto &b=nearby(fl(x/step),fl(y/step));
 for(int k=0;k<b.count;k++){
  auto &e=arc(b.edges[k]);
  for(int a=1;a<=parts&&e.s[a]>e.s[a-1];a++){
   const float dx=e.firstX[a]-e.firstX[a-1],dy=e.firstY[a]-e.firstY[a-1],px=x-e.firstX[a-1],py=y-e.firstY[a-1];
   const float t=sat((dx*px+dy*py)/mx(.01f,dx*dx+dy*dy));
   best=mn(best,root(sq(px-t*dx)+sq(py-t*dy))-e.width((a-1+t)/parts));
  }
 }
 return best;
}
// Shape the land around every stream in reach together. Each one asks for a
// height, and the nearest counts for the most, so the ridge between two
// streams has no step along its middle.
float carve(float x,float y,float z){
 constexpr float reach=180;
 auto &b=nearby(fl(x/step),fl(y/step));
 float sum=0,total=0,wet=1e8f,level=0;
 for(int k=0;k<b.count;k++){
  auto &e=arc(b.edges[k]);
  if(x<e.minX-250||x>e.maxX+250||y<e.minY-250||y>e.maxY+250)continue;
  float dist=1e8f,s=0;
  for(int n=1;n<=parts&&e.s[n]>e.s[n-1];n++){
   float dx=e.x[n]-e.x[n-1],dy=e.y[n]-e.y[n-1],px=x-e.x[n-1],py=y-e.y[n-1];
   float t=sat((dx*px+dy*py)/(dx*dx+dy*dy));
   float d=sq(px-t*dx)+sq(py-t*dy);
   if(d<dist){dist=d;s=mix(e.s[n-1],e.s[n],t);}
  }
  float t=s/e.length(),away=root(dist),d=away-e.width(t);
  if(d>=reach)continue;
  float h=e.stage(t);
  if(d<=0){if(away<wet){wet=away;level=h;}continue;}
  // Both limits let go of the land before the reach ends. On a hillside
  // the land goes on falling past the lower bank and climbs faster above.
  float grade=(e.z0-e.z1)/e.length(),fall=mn(.6f,1.3f*grade);
  float loose=520*sq(sq(d/reach)),bank=1.22f*sm(0,10,d);
  float up=h+bank+.022f*d+(.62f+1.2f*grade)*mx(0,d-4)*sm(0,70,d)+loose,low=h+bank-.03f*d-fall*mx(0,d-9)-loose;
  float w=sq((1-d/reach)/(d*d+.01f));
  sum+=w*landform::over(landform::under(z,up,.01f+mn(20,.45f*d)),low,.01f+mn(5,.2f*d));total+=w;
 }
 return wet<1e8f?level:total>0?sum/total:z;
}
}
namespace watershed {
// Which courses every cached survey was taken from.
int stage=0;
int mark(){return enabled+2*stage;}
void forget(){
 for(auto &row:nodes)for(auto &p:row)p.id=0;
 for(auto &row:arcs)for(auto &e:row)e.id=0;
 for(auto &row:bins)for(auto &b:row)b.id=0;
}
void move(int step,float drift){
 stage=step;district::drift=drift;
 for(auto &row:arcs)for(auto &e:row)e.id=0;
 for(auto &row:bins)for(auto &b:row)b.id=0;
}
}
namespace district {
Layer at(float x,float y){
 auto w=survey(x,y);
 watershed::overlay(x,y,w);
 if(drawn::count)drawn::overlay(x,y,w);
 return w;
}
}
API(worldStreams) int worldStreams(int on){
 // Set once at world load before replaying any edits.
 if(on>=0)watershed::enabled=on!=0;
 return watershed::enabled;
}
