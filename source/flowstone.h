// Static cave details share the terrain VBO. The liquid material (210–214)
// animates on the GPU without re-tessellating the floor on each frame.
namespace flowstone {
constexpr float dry=-1.e7f;
// Read a nearby gauge in the player's air interval. Prefer a deep
// metre of the original lake over a ripple at the new outlet.
float gauge[2];
API(lakeGauge) float* lakeGauge(double x,double y,float feet){
 if(ab(feet-terrainZ(x,y))<14){
  for(int d=0;d<=12;d+=3)for(int k=0;k<8;k++){
   int a=fl(x+.5f+d*cos1(k*TAU/8)),b=fl(y+.5f+d*sin1(k*TAU/8));
   float depth=runoff::flood::standingDepth(a,b);
   if(depth<.3f||strata::cut(a,b)||ab(sculpt::offset(a,b))>.001f)continue;
   gauge[0]=1;gauge[1]=freeSurface(a,b)-baseTerrain(a,b);
   return gauge;
  }
 }
 if(!hollows::near(x,y))return nullptr;
 int i=__builtin_floor(x),j=__builtin_floor(y);
 float best=-1.e6f;
 for(int v=-12;v<=12;v+=4)for(int u=-12;u<=12;u+=4){
  int a=i+u,b=j+v;
  const auto &c=probe(a,b,feet);
  if(!c.still||c.water<=0||c.line<=c.originalBed||ab(c.line-feet)>14)continue;
  float score=mn(2,c.line-c.originalBed)-.01f*(u*u+v*v);
  if(score<=best)continue;
  for(int k=0;k<c.n;k++){
   auto span=c.air[k];
   if(feet<span.lo-1||feet>=span.hi||c.line<=span.lo||c.line>=span.hi)continue;
   auto *p=runoff::passage::at(a,b,c.line);
   gauge[0]=hollows::survey(hollows::site(a+.5f,b+.5f)).still?1:2;
   gauge[1]=p&&p->basin?runoff::passage::top(*p)-c.line:0;
   best=score;
  }
 }
 return best> -1.e6f?gauge:nullptr;
}
API(caveWater) float level(double x,double y,float feet){
 int i=__builtin_floor(x),j=__builtin_floor(y);
 auto *v=runoff::passage::at(i,j,feet);
 if(v){
  float z=runoff::passage::top(*v);
  if(v->external&&v->extra<.005f)return dry;
  return z>v->n.bed+.005f&&feet<z+3.5f?z:dry;
 }
 if(!hollows::near(x,y)||modified(i,j))return dry;
 const auto c=section(i,j,band(feet));
 if(c.water< -1||feet>c.line+3.5f||feet<c.line-8)return dry;
 for(int i=0;i<c.n;i++){
  auto a=c.air[i];
  if(feet>=a.lo-1.04f&&feet<a.hi&&c.line>a.lo&&c.line<a.hi)
   return c.still?c.line:hollows::survey(hollows::site(x,y)).level;
 }
 return dry;
}
// Only moving or excavated parts of the lake need a dynamic mesh. The
// original unedited shore and karst spring stay in the cached rock batch.
// Spire tips are rebuilt with the stone. Droplets use the live frame
// clock and hit the higher of the bed and the pool, with no fluid source.
struct Drip{int x,y;V tip;float period,phase,landing;};
Drip points[128];int drops;
API(caveDrips) int dripCount(){return drops;}
// Render neighbouring metre cells as one sheet. A corner is shared only
// where all wet spans meet in open air at a similar level. Across a
// waterfall or a rock partition the two sides retain their own heights.
// Where the four cells differ, `bank` draws the water in under the rock beside
// it, `rim` lets a shallow sheet run out on dry floor, and `lean` points the
// way that water falls from here.
struct WaterCorner{U frame;int x,y;float z,depth;bool common,rim;unsigned char mask;V bank,lean;float lip;};
WaterCorner surface[128*128];
U surfaceFrame;
constexpr float feather=.35f;
WaterCorner surfaceAt(int x,int y,float level,float depth){
 namespace flow=runoff::passage;
 auto &c=surface[(x&127)+128*(y&127)];
 if(c.frame!=surfaceFrame||c.x!=x||c.y!=y){
  float lo=1e7f,hi=-1e7f,bed=-1e7f,roof=1e7f;
  double sum=0,volume=0;int wet=0;unsigned char mask=0;
  float top[4]={dry,dry,dry,dry};
  double lip=0;int falls=0;
  for(int j=y-1;j<=y;j++)for(int i=x-1;i<=x;i++)flow::each(i,j,[&](flow::Layer &b){
   float w=flow::top(b);
   if(w-b.n.bed<.005f||(b.external&&b.extra<.005f))return;
   int q=(j-y+1)*2+i-x+1;
   lo=mn(lo,w);hi=mx(hi,w);bed=mx(bed,b.n.bed);roof=mn(roof,b.roof);
   sum+=w;volume+=w-b.n.bed;wet++;mask|=1<<q;top[q]=mx(top[q],w);
  });
  c={surfaceFrame,x,y,0,0,wet>1&&lo>bed&&hi<roof&&hi-lo<.65f};
  if(c.common){c.z=float(sum/wet);c.depth=float(volume/wet);}
  // Cells that spill over the same edge meet at one height as well.
  for(int q=0;q<4;q++)if(top[q]>hi-.65f){lip+=top[q];falls++;}
  if(falls)c.lip=float(lip/falls);
  // Keep the original joint along drops, ceilings and stacked water.
  if(roof>=sky&&(wet==1||c.common))c.mask=mask;
  if(roof<sky&&wet){
   constexpr float solid=1e7f;
   float floor=1e7f,ground=0;int open=0;
   for(int q=0;q<4;q++)if(top[q]==dry){
    const auto &rock=flow::columnAt(x-1+(q&1),y-1+(q>>1),band(hi));
    top[q]=solid;
    for(int k=0;k<rock.n;k++){
     auto span=rock.air[k];
     if(hi<=span.lo||hi>=span.hi)continue;
     // The cached brook begins here. It keeps its own edge.
     if(rock.water>0&&ab(rock.line-hi)<.65f){top[q]=rock.line;break;}
     top[q]=span.lo;floor=mn(floor,span.lo);ground+=span.lo;open++;break;
    }
   }
   auto side=[&](int a,int b){return top[b]==solid&&mask>>a&1?1.f:top[a]==solid&&mask>>b&1?-1.f:0.f;};
   auto pull=[](float a,float b){return a&&b?(a==b?a:0.f):a+b;};
   c.bank={.45f*pull(side(0,1),side(2,3)),.45f*pull(side(0,2),side(1,3)),0};
   if(open&&hi-floor<feather&&(wet==1||c.common)){
    c.common=c.rim=true;c.z=ground/open-.03f;c.depth=0;c.mask=mask;
   }
   V d={};
   for(int q=0;q<4;q++)if(top[q]!=solid)d=d+V{q&1?1.f:-1.f,q&2?1.f:-1.f,0}*(hi-top[q]);
   if(dot(d,d)>.1f){c.lean=norm(d);c.bank=c.bank*.4f;}
  }
 }
 if(c.common)return c;
 WaterCorner own=c;own.z=c.lip-level<.65f&&level<c.lip+.65f?c.lip:level;own.depth=depth;return own;
}
U lakeTint(int x,int y);
void channels(){
 if(params[128])for(int j=0;j<drops&&count<vertexLimit-600;j++){
  auto &a=points[j];V p=a.tip;
  float time=T+a.phase;
  time-=a.period*fl(time/a.period);
  p.z-=4.905f*time*time;
  float stop=a.landing;
  auto *span=runoff::passage::at(a.x,a.y,p.z);
  if(span)stop=mx(span->n.bed,runoff::passage::top(*span));
  if(p.z<stop)continue;
  LocalRig rig;
  p.x+=a.x-int(X)-(X-int(X));p.y+=a.y-int(Y)-(Y-int(Y));
  V v=modelCam(p);float d=root(dot(v,v));
  if(d>42||!visibleCam(v,.2f))continue;
  space(eye,0,1,d);
  float r=.014f+.0009f*d;
  rod(p,p+V{0,0,.042f+.12f*time},r,r*.43f,rgb(0x98caca),5);
 }

 namespace flow=runoff::passage;
 flow::refresh();
 ++surfaceFrame;
 for(int i=0;i<flow::size&&count<vertexLimit-5000;i++){
  auto &a=flow::layer[i];auto &n=a.n;
  float z=flow::top(a);
  if((a.external&&a.extra<.005f)||flow::untouched(a)||z-n.bed<.005f||z<Z-90||n.bed>Z+90)continue;
  // An absolute float x+1 could equal x or x+2, leaving a two-metre
  // gap every four metres. Project shared corners exactly as for lake().
  V centre=gridOffset(a.x,a.y)+V{.5f,.5f,0};
  float depth=z-n.bed;
  // Under a roof it is seen as far as the rock around it.
  const float far=a.roof<sky?200:60;
  if(ab(centre.x)>far||ab(centre.y)>far)continue;
  // A player in the receiving pool may see only the middle of a fall.
  // Include all visible openings in the bounds before frustum culling.
  float bottom=n.bed;
  float speed=.015f;
  int dir=0;
  // Keep each opening separate. A single column can intersect several
  // galleries and their ceilings must still occlude the falling water.
  float beside[4]={dry,dry,dry,dry}; // Water next door at about this height.
  struct Face {float roof,low;int k;bool wet;};
  Face faces[32];int sides=0;
  for(int k=0;k<4;k++){
   flow::each(a.x+runoff::dx[k],a.y+runoff::dy[k],[&](flow::Layer &b){
    // The donor floor is the lip of the fall, not its foot. First
    // establish that there is an opening above the lip, then carry the
    // exposed face down to the receiving surface (or its dry floor).
    float high=mn(z,b.roof),low=flow::top(b);
    if(ab(low-z)<feather&&low-b.n.bed>=.005f)beside[k]=low;
    if(high-mx(n.bed,low)<.0001f||sides==32)return;
    bottom=mn(bottom,low);
    faces[sides++]={b.roof,low,k,flow::top(b)-b.n.bed>=.005f&&(!b.external||b.extra>=.005f)};
    if(high==z&&high-low>speed){speed=high-low;dir=k+1;}
   });
  }
  if(!visibleCam(gridCam(centre,.5f*(z+bottom)),1.4f+.5f*(z-bottom)))continue;
  float mist=a.roof<sky?farDark(root(dot(centre,centre))):0;
  U tag=U(210+dir)<<24;
  V p[4],col[4],at[4];U tint[4];WaterCorner c[4];
  // A film shows the wet stone under it.
  auto shade=[&](float deep){
   V v=mix(mix(V{38,54,54},V{44,136,131},sm(.0f,.3f,deep)),V{8,61,78},sm(.03f,2.9f,deep));
   return mix(v*.81f,rgb(caveDark),mist);
  };
  bool rim=false;
  for(int j=0;j<4;j++){
   int x=a.x+(j==1||j==2),y=a.y+(j>=2);
   c[j]=surfaceAt(x,y,z,depth);rim|=c[j].rim;
   at[j]=gridOffset(x,y)+V{c[j].bank.x*chartEast,c[j].bank.y,0};
   // One step of boundary averaging on the shared world-space corner.
   // A convex turn moves inward, a concave one outward. The sidewall
   // uses this same vertex so it cannot tear away from the top.
   int m=c[j].mask;
   if(m==6||m==9)m=1<<((a.y-y+1)*2+a.x-x+1);
   if(m==7||m==11||m==13||m==14)m^=15;
   if(m==1||m==2||m==4||m==8){
    at[j].x+=(m&5?-.265f:.265f)*chartEast;
    at[j].y+=m&3?-.265f:.265f;
   }
   p[j]=gridCam(at[j],c[j].z);
   col[j]=shade(c[j].depth);
   U ink=pack(col[j]);
   // The same colour as the untouched brook that this joins.
   if(a.stream&&!c[j].rim&&a.source>n.bed&&ab(z-a.source)<.1f)ink=lakeTint(x,y);
   tint[j]=(ink&0xffffff)|tag;
  }
  if(rim){
   // Round the sheet over its middle, or a narrow run would lie buried.
   V mid=gridCam(centre,z);U ink=(pack(shade(depth))&0xffffff)|tag;
   constexpr int across[4]={3,0,2,1}; // The neighbour on each side.
   for(int j=0;j<4;j++){
    int k=(j+1)&3;float next=beside[across[j]];
    if(next==dry||(!c[j].rim&&!c[k].rim)){tri(p[j],p[k],mid,tint[j],tint[k],ink);continue;}
    V joint=gridCam((at[j]+at[k])*.5f,.5f*(z+next));
    tri(p[j],joint,mid,tint[j],ink,ink);tri(joint,p[k],mid,ink,tint[k],ink);
   }
  }else{
   tri(p[0],p[1],p[2],tint[0],tint[1],tint[2]);tri(p[0],p[2],p[3],tint[0],tint[2],tint[3]);
  }
  // Close the step where the flow descends to a lower cell.
  constexpr int corner[4]={1,3,2,0};
  for(int j=0;j<sides;j++){
   auto f=faces[j];int l=corner[f.k],r=(l+1)&3;
   auto drop=[&](int h){return (f.wet&&c[h].common)||c[h].rim?0.f:mx(0,mn(c[h].z,f.roof)-f.low);};
   float left=drop(l),right=drop(r);
   if(!left&&!right)continue;
   // Whitewater belongs on the descending face. Brightening the entire
   // square above each drop traced the old shoreline in metre steps.
   V spray=V{33,49,51}*((1-mist)*sm(.03f,.58f,mx(left,right)));
   U foam=(pack((col[l]+col[r])*.5f+spray)&0xffffff)|tag;
   // A brook leaves its lip at walking pace and falls in an arc. Poured
   // water has no such speed and drops straight down.
   const int rows=a.extra<.0001f&&a.roof<sky&&mx(left,right)>.5f?5:1;
   auto fall=[&](int h,float d,float t){
    float throwOut=rows==1?0:.22f*root(d)*t;
    V o=at[h]+V{c[h].lean.x*chartEast,c[h].lean.y,0}*throwOut;
    return gridCam(o,mn(c[h].z,f.roof)-d*t*t);
   };
   V u=fall(l,left,0),v=fall(r,right,0);U top=tint[l],next=tint[r];
   for(int k=1;k<=rows;k++){
    V foot=fall(l,left,float(k)/rows),toe=fall(r,right,float(k)/rows);
    if(left)tri(v,u,foot,next,top,foam);
    if(right)tri(foot,toe,v,foam,foam,next);
    u=foot;v=toe;top=next=foam;
   }
  }
 }
}
// East, north and height use the same chart as the player and the
// survey. A still lake has no drift. A diverted reach uses the solved
// velocity before consulting the geographic downstream direction.
float motion[4];
API(waterMotion) float* waterMotion(double x,double y,float feet){
 int i=__builtin_floor(x),j=__builtin_floor(y);
 float z=level(x,y,feet);
 V v={};
 if(z>dry+.01f){
  motion[0]=z;motion[1]=mx(0,z-footing(x,y,z+.025f));
  auto *a=runoff::passage::at(i,j,feet);
  if(a)for(int k=0;k<4;k++){
   int dx=runoff::dx[k],dy=runoff::dy[k];
   runoff::passage::each(i+dx,j+dy,[&](runoff::passage::Layer &b){
    if(runoff::passage::sharedTop(*a,b,z)<=b.n.bed)return;
    float drop=mx(0,z-runoff::passage::top(b));
    v.x+=dx*drop;v.y+=dy*drop;
   });
  }
  if(dot(v,v)>.0001f)v=norm(v)*mn(2.4f,root(19.62f*root(dot(v,v))));
  else if(hollows::near(x,y)){
   auto c=section(i,j,band(z));
   if(c.water>0&&c.stream>.01f&&(!a||!a->regulated||a->n.level<=a->natural+.04f)){
    auto s=hollows::site(x,y);
    auto course=[&](float d){auto p=s;p.y+=d;auto &r=hollows::survey(p);return r.centre+r.channel*r.dir;};
    v=norm({course(1)-course(-1),2,0})*(1.16f*c.stream);
   }
  }
 }else if(ceiling(x,y,feet)<9999){
  motion[0]=footing(x,y,feet+.85f);motion[1]=0;
 }else{
  motion[0]=freeSurface(x,y);motion[1]=waterDepth(x,y);
  if(motion[1]>.03f)v=runoff::current(x,y,motion[0],true);
 }
 motion[2]=v.x;motion[3]=v.y;
 return motion;
}
V light(V rgb0,float light,float wet,float pattern,float z,V normal){
 float facing=sat(.47f+.42f*normal.z+.26f*normal.y+.22f*normal.x);
 V bounce=V{.11f,.38f,.40f}*(wet*sm(13,0,ab(z))*(1-.58f*normal.z));
 V sky=V{.78f,.92f,1.05f}*(light*(.22f+facing*1.65f));
 V earth=V{1.f,.64f,.39f}*(.11f+.27f*sq(pattern))*(.76f+.48f*normal.y);
 return rgb0*(sky+bounce+earth);
}
struct LakeVertex {V p;U tint;float shore;};
// One projection per shared corner, valid for this mesh origin only.
// The eye and entrance windows can lie more than 128 m apart.
struct Corner {U frame;int x,y;LakeVertex vertex;};
Corner corners[128*128];
U stamp;
V lakeTone(int x,int y,float &level,float &stream,float &shore){
 auto s=hollows::site(x,y);
 auto &r=hollows::survey(s);
 auto g=hollows::gallery(r,s.x);
 float d=sat(g.shore*.35f),source=g.light;
 V shallow={46,138,125},deep={4,52,68};
 V col=mix(shallow,deep,d)*(.39f+.88f*source+.15f*noise(.28f*x,.25f*y));
 level=g.water;stream=g.stream;shore=g.shore;
 return col+V{30,80,83}*(source*source);
}
LakeVertex lake(int x,int y){
 auto &v=corners[(x&127)+128*(y&127)];
 if(v.frame==stamp&&v.x==x&&v.y==y)return v.vertex;
 v.frame=stamp;v.x=x;v.y=y;
 float level,stream,shore;V col=lakeTone(x,y,level,stream,shore),offset=gridOffset(x,y);
 col=mix(col,rgb(caveDark),farDark(root(dot(offset,offset))));
 return v.vertex={gridCam(offset,level),U(210+4*stream+.5f)<<24|(pack(col)&0xffffff),shore};
}
U lakeTint(int x,int y){return lake(x,y).tint;}
// Cut the surface along the shore itself, a little way under the bank. Whole
// metres left a row of teeth there, and far from the start of the chart, where
// the rock is sampled every other metre, teeth of two.
constexpr float under=.6f;
void liquid(int x,int y){
 LakeVertex v[4]={lake(x,y),lake(x+1,y),lake(x+1,y+1),lake(x,y+1)},cut[8];
 int n=0,wet=0;
 for(auto &a:v)wet+=a.shore>-under;
 if(!wet)return;
 if(wet==4){
  tri(v[0].p,v[1].p,v[2].p,v[0].tint,v[1].tint,v[2].tint);
  tri(v[2].p,v[3].p,v[0].p,v[2].tint,v[3].tint,v[0].tint);
  return;
 }
 for(int i=0;i<4;i++){
  auto &a=v[i],&b=v[(i+1)&3];
  float f=a.shore+under,g=b.shore+under;
  if(f>0)cut[n++]=a;
  if((f>0)!=(g>0))cut[n++]={mix(a.p,b.p,f/(f-g)),f>0?a.tint:b.tint,-under};
 }
 for(int i=2;i<n;i++)tri(cut[0].p,cut[i-1].p,cut[i].p,cut[0].tint,cut[i-1].tint,cut[i].tint);
}
// Washed limestone chips and cobbles on the exposed edge of the stream.
void cobbles(int x,int y,const Column &c,U id){
 float dist2=sq(x+.5f-X)+sq(y+.5f-Y);
 if(dist2>784||cut(x,y)||modified(x,y))return;
 for(int k=0;k<c.n;k++){
  float floor=c.air[k].lo;
  if(ab(floor-c.line)>1.8f||ab(Z-floor)>22)continue;
  LocalRig rig;
  V p={x-int(X)+.5f-(X-int(X)),y-int(Y)+.5f-(Y-int(Y)),floor};
  if(!visibleCam(modelCam(p),.84f))return;
  float size=(.075f+.33f*sq(rand1(id+28)))*sm(784,338,dist2);
  V col=mix(rgb(0x51535a),rgb(0xa18b73),rand1(id+9))*(.59f+c.light*.59f);
  space(eye,rand1(id+45)*TAU,1,0);origin=p;
  oval(pos(0,0,size*.08f),{size,size*.73f,size*.76f},col,dist2<144?8:6);
  if(dist2<144){
   oval(pos(.32f,.21f,-.01f),{size*.47f,size*.57f,size*.34f},col*1.3f,5);
   oval(pos(.38f,-.15f,-.01f),{size*.4f,size*.28f,size*.29f},col*.81f,5);
  }
  return;
 }
}
// The resident shell of a cave turns through a full circle without a refresh.
// Its furthest parts lie beyond the guard band that tri() tests against.
void shell(V a,V b,V c,U x,U y,U z){if(guard>=130)emit(a,b,c,x,y,z);else tri(a,b,c,x,y,z);}
// Fluted, tapered spires. Stalactites root into the actual limestone roof
// and reserve headroom. Low drip deposits grow towards them from the bed.
V spireTone(U id,float t,float facing,float skylight,float vary,bool lava){
 V stone=lava?mix(rgb(0x524044),rgb(0xc37244),rand1(id+3)):mix(rgb(0x887764),rgb(0xe1d0ab),rand1(id+3));
 V col=stone*((.15f+.26f*facing+skylight*.68f)*vary*(.87f+.27f*t));
 col=col+V{7,21,30}*((.4f+.6f*t)*facing);
 return lava?col+V{37,8,2}*sat(.22f+.56f*t):col;
}
void spire(V base,float height,float radius,U id,float skylight,bool lava){
 const V middle=gridCam(base,base.z+.42f*height);
 float dist=root(dot(middle,middle));
 // Past 58 m the coarser cave draws them (cave-depths.h).
 if(dist>58||!visibleCam(gridCam(base,base.z+.5f*height),ab(height)*.57f+radius))return;
 float fade=1-farDark(dist);
 int n=dist<14?10:dist<27?7:5;
 int bands=dist<20?6:4;
 float phase=rand1(id)*TAU;
 V ring[2][10];U tint[2][10];
 float lean=radius*(rand1(id+22)-.5f)*.67f;
 for(int j=0;j<=bands;j++){
  float t=float(j)/bands,rad=radius*(.018f+sq(1-t)*.63f+.35f*(1-t)+.04f*sin1(13*t)*sm(1,.55f,t));
  int now=j&1,last=1-now;
  for(int i=0;i<n;i++){
   float a=i*TAU/n+phase;
   float flute=.73f+.41f*rand1(id+i*3)+.095f*sin1(phase+.81f*j+2*i);
   float ca=cos1(a),sa=sin1(a);
   V p=base+V{ca*rad*flute+lean*t,sa*rad*flute+lean*sin1(t*3),height*t};
   V normal=norm({ca,sa,(height>0?1.f:-1.f)*(.18f+.6f*sq(1-t))});
   float facing=sat(.42f-.36f*ca+.22f*sa+.24f*normal.z);
   V col=spireTone(id,t,facing,skylight,.77f+.5f*rand1(id+i+20),lava);
   ring[now][i]=gridCam(p,p.z);
   tint[now][i]=(pack(mix(rgb(caveDark),col,fade))&0xffffff)|0xd8000000;
  }
  if(!j)continue;
  for(int i=0;i<n;i++){
   int k=(i+1)%n;
   shell(ring[last][i],ring[last][k],ring[now][i],tint[last][i],tint[last][k],tint[now][i]);
   shell(ring[now][i],ring[last][k],ring[now][k],tint[now][i],tint[last][k],tint[now][k]);
  }
 }
}
// `get` reads a metre column and `spire` takes each point, in metres from
// the corner of this one.
template<class G,class F> void deposits(int x,int y,const Column &c,U id,float bed,G get,F spire,bool live=false){
 if(c.breach||cut(x,y)||modified(x,y))return;
 float roof=-1e6f,lo=0;
 for(int k=0;k<c.n-1;k++)if(ab(c.air[k].lo-bed)<9){
  roof=c.air[k].hi;lo=c.air[k].lo;
 }
 if(roof-lo<3.7f||c.skin-roof<1.4f)return;
 // Link each cluster to the highest adjacent roof sample, even where
 // relaxation softened the boundary between two different roof heights.
 float rootZ=roof;
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
  const auto &column=get(x+i,y+j);
  if(column.breach)return;
  for(int q=0;q<column.n-1;q++){
   auto span=column.air[q];
   if(ab(span.lo-lo)<2.2f)rootZ=mx(rootZ,mn(span.hi,roof+3));
  }
 }
 rootZ=mn(c.skin-.43f,rootZ+.89f);
 float voidHeight=roof-lo;
 float size=(.12f+.62f*sq(rand1(id+392)))*mn(14,voidHeight-2.85f);
 int n=1+int(3.6f*rand1(id+331));
 for(int k=0;k<n;k++){
  U code=hash(id+k);
  float dx=k?.75f*(rand1(code+26)-.5f):0,dy=k?.83f*(rand1(code+49)-.5f):0;
  float height=size*(k?.26f+.66f*rand1(code+2):1);
  float width=mn(.92f,.065f+height*(.067f+.092f*rand1(code+33)));
  V centre={.5f+dx,.5f+dy,0};
  spire(centre+V{0,0,rootZ},roof-height-rootZ,width*1.34f,code,c.light,c.lava);
  if(live&&!k&&!c.lava&&rand1(code+46)<.39f&&drops<128){
   float lean=width*1.34f*(rand1(code+22)-.5f)*.67f;
   float stop=c.water>0?mx(lo,c.line):lo;
   points[drops++]={x,y,{.5f+dx+lean,.5f+dy+lean*sin1(3),roof-height},
    root(mx(0,roof-height-stop)/4.905f)+1.3f+2.8f*rand1(code+97),13*rand1(code+77),stop};
  }
  if(c.water<0&&rand1(code+45)<.51f){
   float tip=mn(1.25f,height*.4f);
   spire(centre+V{0,0,lo-.24f},tip+.24f,mn(.59f,width*1.23f),code+47,c.light,c.lava);
  }
 }
}
}
