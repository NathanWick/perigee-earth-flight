// The cave beyond the metre-fine rock around the eye. rockmesh.h draws every
// passage exactly for 59 m. This follows the same air outward from the eye,
// through every opening, bend and hall it joins, and shapes it in two-metre
// steps. So a gallery never ends in a wall and nothing appears on the way in.
//
// The shape stands still in the world. It is worked out a little in each frame
// while the last one is on the screen, and again after 32 m or a dig. Only the
// picture reads it. Collision, tools, water and saves use the metre columns.
namespace depths {
constexpr int cell=2,side=360,margin=32;
constexpr int maxRuns=36000,maxNodes=90000,maxFaces=96000,maxSpikes=9000,maxPonds=9000;
// How far the passages are followed, and where the dark has closed over them.
int reach(){return gpu?320:170;}
float edge(){return reach()-50.f;}
// The dark of the distance, shared by all that is drawn underground. The water
// shader in alpine.js holds the same curve.
float dark(float d){
 float t=mx(0,d-18)/110;
 return mx(1-1/(1+t*t),sm(edge()-90,edge(),d));
}
struct Run {
 int i,j,next;      // the coarse cell, and the next run up in its column
 int x,y;           // the metre column it was read from
 float lo,hi,grade,skin,line,water,light,day;
 unsigned char out; // sides on which it meets the open land
 bool lava,top;     // top: open to the sky
};
struct Node {
 V p,sum,normal;
 int next,i,j,k,degree;
 float skin,light,line,water;
 U ink;
 bool lava,still;
};
struct Face {int a,b,c,d;short x,y;bool day;}; // x,y: first column of the cell
struct Spike {V p[9];float height;U ink[9];}; // two rings of four and the tip
struct Pond {int x,y;float z[4];V tint[4];float stream[4];};
struct Map {
 int x,y,runs,nodes,faces,spikes,ponds;
 U lamps;bool valid;
 int heads[side*side];
 Run run[maxRuns+1];
 Node node[maxNodes+1];
 Face face[maxFaces];
 Spike spike[maxSpikes];
 Pond pond[maxPonds];
};
Map maps[2];int shown;
int corners[side*side];
enum Stage {Idle,Follow,Join,Relax,Ink,Grow};
int stage,at,laps;
int walls; // edges of the fine rock closed because nothing was known beyond
bool touched;     // rock was changed since the last start
bool fits,clean;  // the shape on the screen, or the one in work, knows every change
bool cramped; // the frame had no room for all of it. The next one draws it again.
bool stale; // a new shape is ready that the retained picture must take up
Map& now(){return maps[shown];}
Map& next(){return maps[shown^1];}
int coarse(int v){return v>>1;}
int slot(const Map &m,int i,int j){
 i+=side/2-coarse(m.x);j+=side/2-coarse(m.y);
 return i<1||j<1||i>=side-1||j>=side-1?-1:i+side*j;
}
// The same column is asked for from up to four sides, one after the other.
struct Kept {int i,j,layer;U made;int x,y;bool shut;Column c;};
Kept kept[2048];U made;
const Kept& column(int i,int j,int layer){
 auto &q=kept[(i&31)+32*(j&31)+1024*(layer&1)];
 if(q.made==made&&q.i==i&&q.j==j&&q.layer==layer)return q;
 q.i=i;q.j=j;q.layer=layer;q.made=made;q.x=i*cell;q.y=j*cell;
 // A bore can be narrower than the step. Any cut in the cell stands for it.
 if(active)for(int k=0;k<4;k++)if(find(i*cell+(k&1),j*cell+(k>>1))){q.x+=k&1;q.y+=k>>1;break;}
 q.shut=modified(q.x,q.y);
 if(!q.shut)q.c=section(q.x,q.y,layer);
 return q;
}
int add(Map &m,int i,int j,const Kept &q,int n){
 int s=slot(m,i,j);
 if(s<0||mx(ab(i*cell-m.x),ab(j*cell-m.y))>reach()||m.runs==maxRuns)return 0;
 const auto &c=q.c;auto a=c.air[n];
 const bool top=a.hi==sky;
 if(top)a.hi=mx(c.skin,a.lo+2);
 int *link=&m.heads[s];
 while(*link&&m.run[*link].lo<a.lo-.01f)link=&m.run[*link].next;
 if(*link&&m.run[*link].lo<a.lo+.01f)return *link;
 m.run[++m.runs]={i,j,*link,q.x,q.y,a.lo,a.hi,a.grade,c.skin,c.line,c.water,c.light,sky,0,c.lava,top};
 return *link=m.runs;
}
// Follow the air of one run into the four cells beside it.
void follow(Map &m,int index){
 const Run r=m.run[index];
 const int layer=band(r.lo+.5f);
 for(int k=0;k<4;k++){
  const int i=r.i+(k==0)-(k==1),j=r.j+(k==2)-(k==3);
  const auto &q=column(i,j,layer);
  if(q.shut)continue;
  for(int n=0;n<q.c.n;n++){
   auto a=q.c.air[n];
   if(mn(a.hi,r.hi)-mx(a.lo,r.lo)<.5f)continue;
   if(a.hi==sky&&!q.c.breach){
    m.run[index].out|=1<<k;m.run[index].day=mn(m.run[index].day,a.lo);
    continue;
   }
   add(m,i,j,q,n);
  }
 }
}
// What the eye stands in, or the first gallery of an entrance close by.
bool begin(Map &m,double x,double y,float z){
 m.x=int(__builtin_floor(x));m.y=int(__builtin_floor(y));
 m.runs=m.nodes=m.faces=m.spikes=m.ponds=0;m.valid=false;
 memset(m.heads,0,sizeof m.heads);++made;
 const int i0=coarse(m.x),j0=coarse(m.y);
 for(int r=0;r<=3&&!m.runs;r++)for(int j=-r;j<=r;j++)for(int i=-r;i<=r;i++){
  if(mx(ab(i),ab(j))!=r)continue;
  const auto &q=column(i0+i,j0+j,band(z));
  if(q.shut)continue;
  for(int n=0;n<q.c.n;n++){
   auto a=q.c.air[n];
   if(a.hi==sky&&!q.c.breach)continue;
   if(z>a.lo-1.5f&&z-2<a.hi)add(m,i0+i,j0+j,q,n);
  }
 }
 return m.runs;
}
int find(const Map &m,int i,int j,float lo,float hi){
 int s=slot(m,i,j);if(s<0)return 0;
 for(int r=m.heads[s];r;r=m.run[r].next)if(m.run[r].lo<hi&&m.run[r].hi>lo)return r;
 return 0;
}
// Is the air of a metre column carried on by the shape on the screen?
bool covers(int x,int y,Span a){
 const auto &m=now();
 return m.valid&&find(m,coarse(x),coarse(y),a.lo-1.5f,mn(a.hi,1e6f)+1.5f);
}
int point(Map &m,int i,int j,int k,V centre,const Run &r){
 int s=slot(m,i,j);if(s<0)return 0;
 int a=corners[s];
 while(a&&m.node[a].k!=k)a=m.node[a].next;
 if(!a){
  if(m.nodes==maxNodes)return 0;
  a=++m.nodes;m.node[a]={};
  m.node[a].next=corners[s];m.node[a].i=i;m.node[a].j=j;m.node[a].k=k;m.node[a].line=-1e7f;
  corners[s]=a;
 }
 auto &v=m.node[a];
 v.p=v.p+centre;v.degree++;v.skin+=r.skin;v.light+=r.light;v.water=mx(v.degree>1?v.water:-100,r.water);
 v.line=mx(v.line,r.line);v.lava|=r.lava;
 return a;
}
void quad(Map &m,int a,int b,int c,int d,bool flip,const Run &r,bool day=false){
 if(!a||!b||!c||!d||m.faces==maxFaces)return;
 const short x=r.i*cell-m.x,y=r.j*cell-m.y;
 m.face[m.faces++]=flip?Face{a,d,c,b,x,y,day}:Face{a,b,c,d,x,y,day};
}
int step(float z){return int(fl(z/cell+.5f));}
void join(Map &m,const Run &r){
 // The metre column 2i stands in the middle of its cell.
 const float x=r.i*cell-m.x+.5f,y=r.j*cell-m.y+.5f;
 const int lo=step(r.lo),hi=int(mx(lo+1,step(r.hi)));
 auto cap=[&](int k,float z,bool roof){
  V hit={x,y,z};
  auto corner=[&](int i,int j){return point(m,r.i+i,r.j+j,k,hit,r);};
  quad(m,corner(0,0),corner(1,0),corner(1,1),corner(0,1),roof,r,roof&&r.top);
 };
 cap(lo,r.lo,false);cap(hi,r.hi,true);
 for(int s=0;s<4;s++){
  const int dx=(s==0)-(s==1),dy=(s==2)-(s==3),i=r.i+(dx>0),j=r.j+(dy>0),u=dy!=0,v=dx!=0;
  auto wall=[&](int from,int to,bool day){
   for(int z=from;z<to;z++){
    V hit={x+.5f*cell*dx,y+.5f*cell*dy,(z+.5f)*cell};
    quad(m,point(m,i,j,z,hit,r),point(m,i+u,j+v,z,hit,r),point(m,i+u,j+v,z+1,hit,r),point(m,i,j,z+1,hit,r),dx>0||dy<0,r,day);
   }
  };
  int z=lo;
  const int n=slot(m,r.i+dx,r.j+dy);
  for(int b=n<0?0:m.heads[n];b&&z<hi;b=m.run[b].next){
   const auto &q=m.run[b];
   if(mn(q.hi,r.hi)-mx(q.lo,r.lo)<.5f)continue;
   const int a=step(q.lo),c=int(mx(a+1,step(q.hi)));
   wall(z,int(mn(a,hi)),false);z=int(mx(z,c));
  }
  if(z>=hi)continue;
  const int land=r.out>>s&1?int(mx(z,mn(hi,step(r.day)))):hi;
  wall(z,land,false);wall(land,hi,true);
 }
}
void relax(Map &m){
 if(!laps)for(int a=1;a<=m.nodes;a++){
  auto &v=m.node[a];const float s=1.f/v.degree;
  v.p=v.p*s;v.skin*=s;v.light*=s;
 }
 for(int j=0;j<m.faces;j++){
  const auto &f=m.face[j];
  auto &a=m.node[f.a],&b=m.node[f.b],&c=m.node[f.c],&d=m.node[f.d];
  V e=a.p+c.p,g=b.p+d.p;
  a.sum=a.sum+g;c.sum=c.sum+g;b.sum=b.sum+e;d.sum=d.sum+e;
 }
 for(int a=1;a<=m.nodes;a++){
  auto &v=m.node[a];
  V d=v.sum*(.5f/v.degree)-v.p;
  v.p=v.p+d*(.5f/mx(1,root(dot(d,d))*.8f));v.sum={};
 }
 if(laps)for(int j=0;j<m.faces;j++){
  const auto &f=m.face[j];
  auto &a=m.node[f.a],&b=m.node[f.b],&c=m.node[f.c],&d=m.node[f.d];
  V n=norm(cross(c.p-a.p,d.p-b.p));
  a.normal=a.normal+n;b.normal=b.normal+n;c.normal=c.normal+n;d.normal=d.normal+n;
 }
}
void ink(Map &m,Node &v){
 V n=norm(v.normal);
 float x=v.p.x+m.x,y=v.p.y+m.y,z=v.p.z;
 auto g=stoneGrain(x,y,z);
 // These run in waves of about three metres. Read every two metres they
 // would come out as a checkerboard.
 g.band=0;g.seam=mix(.5f,g.seam,.4f);
 const bool folded=v.line> -1e6f;
 const float fold=folded?stoneFold(x,y,z,n):0;
 v.p=v.p+n*(stoneRelief(g,fold)*(.16f+.84f*sm(.97f,.43f,n.z)));
 const float depth=mx(0,v.skin-z),exposure=sm(17,0,depth);
 V col=stoneTone(g,fold,v.lava);
 if(depth>.16f)col=geology::facePigment(geology::deposit(x,y,z,depth),col,x,y,z,depth,n);
 V sunlit=V{.87f,.9f,.95f}*(.29f+.71f*sat(dot(n,sun)*.73f+.33f));
 float occlusion=sat(.4f+.6f*root(dot(v.normal,v.normal))/v.degree);
 V lit=col*mix(V{.72f,.82f,1.f}*(.18f+.08f*n.z),sunlit,exposure)*occlusion;
 if(folded&&depth>.4f){
  lit=lit+flowstone::light(col,v.light,sm(-12,1,v.water),g.seam,z-v.line,n)*(sm(.4f,4,depth)*occlusion);
  lit=lit+V{9,15,23}*root(v.light);
 }
 if(v.lava)lit=lit+V{28,7,1}*sat(n.z);
 else lit=lit+V{4,11,14}*(sm(4,19,depth)*.62f);
 if(depth>1)lit=sconceGlow(lit,x,y,z,n);
 v.normal=n;
 v.ink=(pack(lit)&0xffffff)|(216+U(24*exposure+.5f))<<24;
}
// The same point as flowstone::spire, in the fewest faces that keep its taper.
void sculptSpike(Spike &q,V base,float height,float width,U id,float light,bool lava){
 q.height=ab(height);
 const float phase=rand1(id)*TAU,lean=width*(rand1(id+22)-.5f)*.67f;
 for(int k=0;k<9;k++){
  const float t=k<4?0:k<8?.42f:1,rad=width*(.018f+sq(1-t)*.63f+.35f*(1-t))*.93f;
  const float a=(k&3)*TAU/4+phase,ca=cos1(a),sa=sin1(a);
  q.p[k]=k==8?base+V{lean,lean*sin1(3),height}:base+V{ca*rad+lean*t,sa*rad+lean*sin1(t*3),height*t};
  const float facing=k==8?.42f:sat(.42f-.36f*ca+.22f*sa+(height>0?.1f:-.1f));
  q.ink[k]=pack(flowstone::spireTone(id,t,facing,light,1.02f,lava));
 }
}
void grow(Map &m,const Run &r){
 for(int k=0;k<cell*cell;k++){
  const int x=r.i*cell+(k&1),y=r.j*cell+(k>>1);
  U id=seed(x,y);
  if((id&255)>13||r.top||m.spikes>maxSpikes-12)continue;
  auto s=hollows::site(x+.5f,y+.5f);
  if(!hollows::inside(s))continue;
  const float bed=hollows::floor(s.y,s,0);
  if(ab(r.lo-bed)>9)continue;
  auto get=[&](int i,int j){return section(i,j,band(r.lo+.5f));};
  flowstone::deposits(x,y,get(x,y),id,bed,get,[&](V p,float h,float w,U code,float light,bool lava){
   p.x+=x-m.x;p.y+=y-m.y;sculptSpike(m.spike[m.spikes++],p,h,w,code,light,lava);
  });
 }
 if(r.water>0&&r.line>r.lo&&r.line<r.hi&&m.ponds<maxPonds&&!cut(r.x,r.y)){
  auto *a=runoff::passage::at(r.x,r.y,r.line);
  if(a&&!a->external&&!runoff::passage::untouched(*a))return;
  auto &p=m.pond[m.ponds++];p.x=r.i*cell-m.x;p.y=r.j*cell-m.y;
  float shore;
  for(int k=0;k<4;k++)p.tint[k]=flowstone::lakeTone(r.i*cell+(k==1||k==2)*cell,r.j*cell+(k>1)*cell,p.z[k],p.stream[k],shore);
 }
}
// One share of the work, in units of roughly a microsecond.
void work(int units){
 auto &m=next();
 while(stage!=Idle&&units>0)switch(stage){
  case Follow:
   if(at<m.runs){follow(m,++at);units-=6;break;}
   stage=Join;at=0;memset(corners,0,sizeof corners);units-=20;break;
  case Join:
   if(at<m.runs){join(m,m.run[++at]);units-=2;break;}
   stage=Relax;laps=0;break;
  case Relax:
   relax(m);units-=m.faces/8;
   if(++laps==2){stage=Ink;at=0;}
   break;
  case Ink:
   if(at<m.nodes){ink(m,m.node[++at]);units-=2;break;}
   stage=Grow;at=0;break;
  case Grow:
   if(at<m.runs){grow(m,m.run[++at]);units-=1;break;}
   m.valid=true;stage=Idle;
   // Walking on, the picture takes it up with its next refresh.
   if(!now().valid||!fits||now().lamps!=m.lamps||walls)stale=true;
   fits=clean;shown^=1;now().valid=true;next().valid=false;
  }
}
void forget(){stage=Idle;if(now().valid)stale=true;now().valid=false;}
// Once per frame, before anything asks what is drawn.
void tick(){
 double x=double(X)+cameraTail.x,y=double(Y)+cameraTail.y;float z=Z;
 const bool inside=!flightStream&&!regolith::active&&params[128]&&chartEast==1&&
  Z<skin(X,Y)-2&&terrainCeiling(X,Y,Z)<9999;
 if(!inside){
  auto mouth=caveView::nearest(X,Y);
  const float away=mx(ab(float(X-mouth.x)),ab(float(Y-mouth.y)));
  if(!mouth.any||flightStream||chartEast!=1||h>60||away>190){if(stage!=Idle||now().valid)forget();return;}
  // Look down the gallery from its first bend.
  auto s=hollows::site(float(mouth.x),float(mouth.y));
  const float in=mouth.turn>0?40:hollows::length-40;
  s.y=in;y=mouth.y+(mouth.turn>0?40:-40);
  x=mouth.x+hollows::axis(in,s);z=hollows::floor(in,s,0)+1.7f;
 }
 auto &m=now();
 auto apart=[&](const Map &m){return mx(ab(float(x-m.x)),ab(float(y-m.y)));};
 static U lampsSeen;static float tried[3];
 if(m.valid&&apart(m)>edge()*.5f)forget();
 if(stage!=Idle&&apart(next())>edge()*.5f)stage=Idle;
 // A stroke of the pick or the laser is taken up while the old shape stays. A
 // crater, or another world, leaves nothing of it that would still fit.
 static U scanned;
 if(scanned!=revision){
  auto elsewhere=[&](bedCache::Stroke a){return a.tint||mx(ab(float(a.x-x)),ab(float(a.y-y)))>reach()+margin+a.r;};
  if(!bedCache::allLocal(scanned,elsewhere)){
   touched=true;fits=clean=false;
   if(!bedCache::allLocal(scanned,[&](bedCache::Stroke a){return a.r<=16||elsewhere(a);}))forget();
  }
  scanned=revision;
 }
 if(stage==Idle){
  const float gone=mx(ab(float(x-tried[0])),mx(ab(float(y-tried[1])),2*ab(z-tried[2])));
  const bool known=m.valid&&(!inside||find(m,coarse(m.x+int(fl(float(x-m.x)))),coarse(m.y+int(fl(float(y-m.y)))),z-3,z+1));
  const bool changed=touched||lampsSeen!=bakedLamps;
  if(changed||gone>(known?margin:4)||!m.valid&&gone>1){
   tried[0]=x;tried[1]=y;tried[2]=z;touched=false;clean=true;lampsSeen=bakedLamps;
   if(begin(next(),x,y,z)){stage=Follow;at=0;next().lamps=bakedLamps;}
   else if(m.valid&&!known)forget();
  }
 }
 // On arrival there is nothing to show meanwhile.
 work(inside&&!m.valid?1<<30:gpu?2500:6000);
}
// Everything the fine rock leaves out. `taken` says which cells it holds
// at a height.
template<class F> void draw(F taken,bool bored){
 const auto &m=now();
 if(!m.valid)return;
 static V eyes[maxNodes+1];static U tint[maxNodes+1];static bool seam[maxNodes+1];
 const V base=gridOffset(m.x,m.y);
 for(int a=1;a<=m.nodes;a++){
  const auto &v=m.node[a];
  V d={base.x+v.p.x,base.y+v.p.y,v.p.z};
  eyes[a]=gridCam(d,d.z);
  const int x=v.i*cell-ox,y=v.j*cell-oy;
  const float z=v.p.z;
  seam[a]=taken(x,y,z)||taken(x-cell,y,z)||taken(x,y-cell,z)||taken(x-cell,y-cell,z);
  tint[a]=(pack(mix(unpack(v.ink),rgb(caveDark),dark(root(dot(eyes[a],eyes[a])))))&0xffffff)|(v.ink&0xff000000);
 }
 const auto put=flowstone::shell;
 const bool sound=fits&&!bored;
 const U day=(pack(haze)&0xffffff)|0x40000000;
 for(int j=0;j<m.faces;j++){
  if(count>=vertexLimit-60000){cramped=true;break;}
  const auto &f=m.face[j];
  if(taken(f.x+m.x-ox,f.y+m.y-oy,.5f*(m.node[f.a].p.z+m.node[f.c].p.z)))continue;
  // Rock is seen from the air alone. Turned well away, it hides behind
  // itself until long after the next refresh. A bore that leads out of the
  // fine rock may look at the back of it, which then closes the view.
  V n=cross(eyes[f.c]-eyes[f.a],eyes[f.d]-eyes[f.b]);
  if(sound&&dot(n,eyes[f.a])<-8*root(dot(n,n)))continue; // camera axes are left-handed
  if(f.day){put(eyes[f.a],eyes[f.b],eyes[f.c],day,day,day);put(eyes[f.c],eyes[f.d],eyes[f.a],day,day,day);continue;}
  put(eyes[f.a],eyes[f.b],eyes[f.c],tint[f.a],tint[f.b],tint[f.c]);
  put(eyes[f.c],eyes[f.d],eyes[f.a],tint[f.c],tint[f.d],tint[f.a]);
  // The two shapes differ by up to a metre where they pass into each other.
  // A collar into the rock closes the slit between them.
  const int ring[4]={f.a,f.b,f.c,f.d};
  for(int k=0;k<4;k++){
   const int a=ring[k],b=ring[(k+1)&3];
   if(!seam[a]||!seam[b])continue;
   const V p=eyes[a]-projectRay(m.node[a].normal*2.2f),q=eyes[b]-projectRay(m.node[b].normal*2.2f);
   put(eyes[a],eyes[b],q,tint[a],tint[b],tint[b]);put(q,p,eyes[a],tint[b],tint[a],tint[a]);
  }
 }
 for(int j=0;j<m.ponds;j++){
  if(count>=vertexLimit-60000){cramped=true;break;}
  const auto &q=m.pond[j];
  if(taken(q.x+m.x-ox,q.y+m.y-oy,q.z[0]))continue;
  V p[4];U c[4];
  for(int k=0;k<4;k++){
   V o=base+V{float(q.x+(k==1||k==2)*cell),float(q.y+(k>1)*cell),0};
   p[k]=gridCam(o,q.z[k]);
   c[k]=U(210+4*q.stream[k]+.5f)<<24|(pack(mix(q.tint[k],rgb(caveDark),dark(root(dot(p[k],p[k])))))&0xffffff);
  }
  put(p[0],p[1],p[2],c[0],c[1],c[2]);put(p[2],p[3],p[0],c[2],c[3],c[0]);
 }
 for(int j=0;j<m.spikes;j++){
  if(count>=vertexLimit-60000){cramped=true;break;}
  const auto &q=m.spike[j];
  // Nearer than this flowstone::spire draws it, and beyond about two pixels
  // nothing is left of it.
  const V mid=gridCam({base.x+q.p[4].x,base.y+q.p[4].y,0},q.p[4].z);
  const float d=root(dot(mid,mid));
  if(d<=58||q.height<.004f*d)continue;
  const float gone=dark(d);
  V p[9];U c[9];
  for(int k=0;k<9;k++){
   p[k]=gridCam({base.x+q.p[k].x,base.y+q.p[k].y,0},q.p[k].z);
   c[k]=(pack(mix(unpack(q.ink[k]),rgb(caveDark),gone))&0xffffff)|0xd8000000;
  }
  for(int k=0;k<4;k++){
   const int l=(k+1)&3;
   put(p[k],p[l],p[k+4],c[k],c[l],c[k+4]);put(p[k+4],p[l],p[l+4],c[k+4],c[l],c[l+4]);
   put(p[k+4],p[l+4],p[8],c[k+4],c[l+4],c[8]);
  }
 }
}
API(farRock) int farRock(int what){
 const auto &m=now();
 return what==0?m.valid:what==1?m.runs:what==2?m.nodes:what==3?m.faces:what==4?m.spikes:what==5?m.ponds:what==6?stage:walls;
}
}
