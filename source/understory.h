namespace woodland {
// Tree identities belong to the immutable grove, not to a temporary
// blocker. Rendering, collisions, nesting, the axe and the beam all
// consult this live overlay after fetching the natural candidate.
float parkedX(){return params[114]?params[112]:X+params[17];}
float parkedY(){return params[114]?params[113]:Y+params[18];}
void updateParking(){
 static float a,b,yaw;
 static bool parked;
 bool on=params[16]==1;
 if(on!=parked||(on&&(a!=parkedX()||b!=parkedY()||yaw!=params[19]))){
  if(parked)grove::touch(a,b,11);
  a=parkedX();b=parkedY();yaw=params[19];parked=on;
  if(on)grove::touch(a,b,11);
 }
}
bool blocked(Fir tree,float ground){
 if(planet::barren()||clearing::places&&clearing::at(tree.x,tree.y))return true;
 using namespace grove;
 float x=tree.x,y=tree.y;
 if(regions::cover(x,y)==1||impactArea(x,y))return true;
 if(gone(x,y))return false; // Never erase a saved stump.
 // Perennial ice follows the warmest local air, not the current frost.
 if(climate::enabled&&succession::response(x,y,ground==-1e8f?terrainZ(x,y):ground).ice)return true;
 if(modified(fl(x),fl(y)))return true;
 if(params[16]==1&&ab(x-parkedX())<10&&ab(y-parkedY())<10&&
    hullOverlap(x-parkedX(),y-parkedY(),sin1(params[19]),cos1(params[19]),.6f))return true;
 if(!stemCount||!occupied[bucket(fl(x*.125f),fl(y*.125f))])return false;
 float base=ground==-1e8f?terrainZ(x,y):ground,trunk=mx(.14f,.035f*tree.h*girth(x,y,tree.h));
 for(int k=0;k<stemCount;k++){
  auto p=stems[k];if(p[8]!=4||p[15]<0)continue;
  float r=p[6]+ab(p[12]),w=r+mx(trunk,tree.h*.22f);
  if(x<mn(p[0],p[3])-w||x>mx(p[0],p[3])+w||y<mn(p[1],p[4])-w||y>mx(p[1],p[4])+w)continue;
  float a=p[3]-p[0],b=p[4]-p[1],c=p[5]-p[2],u=x-p[0],v=y-p[1];
  // Clip the timber to each height band before measuring separation.
  // High bridges and tunnels should leave the vegetation intact.
  auto intersects=[&](float bottom,float radius){
   float lo=bottom-r,hi=base+tree.h+r;
   if(mx(p[2],p[5])<lo||mn(p[2],p[5])>hi)return false;
   float f=sat((a*u+b*v)/mx(.00001f,a*a+b*b));
   if(ab(c)>.0001f){
    float l=(lo-p[2])/c,h=(hi-p[2])/c;
    f=mx(mn(l,h),mn(mx(l,h),f));
   }
   return sq(u-a*f)+sq(v-b*f)<=sq(radius+r);
  };
  if(intersects(base,trunk)||intersects(base+.38f*tree.h,.22f*tree.h))return true;
 }
 return false;
}
bool builtOver(float x,float y,bool solid){
 using namespace grove;
 if(!occupied[bucket(fl(x*.125f),fl(y*.125f))]||ab(x-X)>218||ab(y-Y)>218)return false;
 for(int k=0;k<stemCount;k++){
  auto p=stems[k];if(p[8]!=4||p[15]<0)continue;
  float u=x-p[0],v=y-p[1];
  if(ab(u)>23||ab(v)>23)continue;
  float a=p[3]-p[0],b=p[4]-p[1],f=sat((a*u+b*v)/mx(.001f,a*a+b*b));
  if(sq(u-a*f)+sq(v-b*f)<sq(p[6]+(solid?0.f:.52f)))return true;
 }
 return false;
}
// Angular size falls with both altitude and horizontal distance. Bound
// the increase in work from the detail slider across the full disc.
float branchReach(){
 return (quick?21:compact?25:31)*root(root(treeScale()));
}
float detailDistance(float d){
 return root(d*d+sq(.88f*h))/root(treeScale());
}
float extent(U id){
 float tier=rand1(id^0xfe101u);
 return mn(treeReach(),tier<.115f?treeReach():710+1510*sq(tier));
}
// A tree with another right in front of it hides its own trunk, so a stand
// only pays for the trunks along its edge. Ask only about plots that are
// drawn at this distance: those are already surveyed, so a look at the
// retained entry is enough, and the answer never depends on the cache.
bool screened(float x,float y,float d){
 const float full=mn(355,285*rangeScale),reach=mn(1200,890*rangeScale);
 float u=(X-x)*spacing/d,v=(Y-y)*spacing/d;
 for(int k=1;k<3;k++){
  int i=fl((x+k*u)/spacing),j=fl((y+k*v)/spacing);
  bool top=peak(i,j);
  if(d>(top?reach:full))continue;
  auto &p=top?peaks[((U(i)>>1)&255)+256*((U(j)>>1)&255)]:plots[(U(i)&255)+256*(U(j)&255)];
  if(p.i==i&&p.j==j&&p.state?!(p.state&1):at(i,j)!=nullptr)return true;
 }
 return false;
}
// Beyond individual twigs keep an opaque trunk and two interlocking
// crowns. The same shape casts onto the ground at all detail settings.
void distant(Fir t,U id,float z,float d,bool skyline=false,int species=-1,bool upper=false,bool economy=false,bool planted=false){
 // Keep each silhouette through descent. Scatter its fade band by
 // plot, well above the approach and the transition to branches.
 float depth=detailDistance(d);
 float stagger=.77f+.23f*rand1(id+74);
 float edge=upper?mn(1200,890*rangeScale):mn(355,285*rangeScale);
 // Sparse neighbours survive the dense layer. The same real plot
 // carries the crown as the intervening trees merge into the terrain.
 if(upper&&rand1(id+963)>.33f)edge=mn(edge,565);
 float stop=skyline?extent(id):edge;
 float size=skyline?sm(stop,.67f*stop,d)*treeAltitude():sm(edge,.55f*edge,d/stagger)*
     sm((upper?2040:1650)*stagger,upper?890:580,h/mn(1,rangeScale));
 // Reserve room for the horizon in the retained buffer. Beyond
 // individual branch resolution, stagger the retirement of skyline
 // plots into the continuous ground field, independent of range setting.
 // Keep planted trees and a stable subset of real skyline plots. Dense
 // neighbours still retire into the terrain at their usual distances.
 if(planted&&(surveyView||walkTrees::collecting))size=treeCover(d);
 else if(surveyView&&upper&&!skyline)size=sm(edge,.55f*edge,d/stagger)*treeAltitude();
 else if(skyline&&d>380&&(!surveyView||stop<treeReach())){
  float end=550+940*rand1(id^0x131a25u);
  if(rand1(id^0xa9618u)>.28f)size*=sm(end,end*.7f,d);
 }
 if(size<=.002f||weather::bare(t.x,t.y)||regions::cover(t.x,t.y)==1)return;
 if(history::dead(t.x,t.y)||succession::snag(id,t.x,t.y)){
  LocalRig rig;
  V o={t.x-modelTile.x,t.y-modelTile.y,z};
  // LocalRig shifts the tile origin but does not reset the previous
  // model's scaled axes. This height is already in world metres.
  fade=fog(root(d*d+sq(z-Z)));
  if(depth>180)return;
  rod(o,o+V{0,0,.62f*t.h},.03f*t.h,.009f*t.h,history::charred(t.x,t.y)?rgb(0x3d3026):succession::deadwood(id,mx(0,succession::deadFor(id,t.x,t.y)))*.74f,4,true);
  return;
 }
 float w=t.h,a=rand1(id+42)*TAU;
 LocalRig rig;
 V o={t.x-modelTile.x,t.y-modelTile.y,z-.18f},top=o+V{0,0,w};
 int kind=species>=0?species:treeKind(t.x,t.y,t.h,id,z);
 bool broad=kind!=0;
 bool flat=kind==3||kind==5||kind==12;
 if(flat)top.z-=w*.08f;
 V shade=treeLeaf(kind,id,t.x,t.y,z);
 fade=fog(root(d*d+sq(z-Z)));
 if(kind==10||kind==15)top.z+=w*.10f;
 // Keep the species footprint through the handoff to filtered ground colour.
 float footprint=root(size),height=sm(0,.28f,size);
 top.z=o.z+(top.z-o.z)*height;
 // Screen displacement from the vertical extent, independent of
 // heading. A steep view needs the top sooner than a low grazing view.
 float radius=w*variation::spread(id)*footprint*crownWidth(kind);
 float scale=radius*stagger/mx(1,depth);
 float mantle=winterCover(t.x,t.y);
 float offset=w*d/(1+d*d+sq(Z-z));
 float parallax=offset*root(treeScale())*stagger;
 if(!shadowPass&&depth>50&&(economy||(scale<.024f&&parallax<.062f))&&kind!=1){
  crownImages::draw(o,w*height,radius,kind,id,shade,mantle);
  if(!economy&&d>1&&h<185&&size>.05f&&!screened(t.x,t.y,d))crownImages::stem(o,w*height,radius,kind,d,size);
  return;
 }
 if(kind==1||kind==2||kind==7||kind==9){
  // Preserve saguaro arms and palm fans using their own model.
  canopy(kind,t.x,t.y,z,w*footprint,d,id,false,1,id,0);
  return;
 }
 if(stand::live&&gpu&&shadowPass){stand::shade(t,id,z);return;}
 float detail=shadowPass?0:sm(.006f,.016f,scale);
 float trunk=sm(93,53,depth/stagger);
 if(!shadowPass&&trunk>.01f)rod(o,o+V{0,0,w*.68f},w*.024f*trunk,w*.014f*trunk,rgb(treeBark(kind)),depth<68?9:6,true);
 // Two intersecting trunk faces support distant crowns. Let them
 // withdraw into the real stem on approach, and into haze beyond it.
 if(!shadowPass&&trunk<1&&d<345&&h<185){
  float width=.024f*w*(1-trunk)*sm(345,160,d)*sm(185,80,h);
  V center=o+V{0,0,w*.68f},a={width,0,0},b={0,width,0};
  V bark=rgb(treeBark(kind));
  surface(o-a,o+a,center,bark);surface(o-b,o+b,center,bark);
 }
 if(!broad){
  // Overlapping, staggered whorls with alternating branch tips.
  float tiers=sm(.003f,.009f,scale);
  for(int k=0;k<(tiers>0?3:1);k++){
   float f=k?tiers:1,span=1-.24f*k;
   V apex=top-V{0,0,.32f*w*height*tiers*(1-.5f*k)};
   V center=top-V{0,0,w*height*footprint*(.74f-.193f*k)};
   V prev={};
   for(int j=0;j<=8;j++){
    int i=j%8;
    float angle=a+i*TAU/8+k*.79f;
    float noise=rand1(id+182+i+11*k);
    float r=radius*span*f*(.85f+.25f*noise-(i%2)*.24f);
    V q=center+V{cos1(angle)*r,sin1(angle)*r,radius*f*(.39f*(i%2)+.18f*noise)};
    if(j)surface(prev,q,apex,mix(shade*(.74f+.14f*k+.27f*noise),rgb(0xd9ebf8),mantle*(.19f+.22f*k)));
    prev=q;
   }
  }
  return;
 }
 // A lobed, asymmetric deciduous crown. Shoulders fold into the rim
 // below a few pixels, leaving the full outline in the retained mesh.
 float half=w*height*footprint*(flat?.20f:.30f)*variation::depth(id);
 V center=top-V{0,0,half},high=top+V{radius*.085f,0,0},prev={},last={};
 for(int j=0;j<=8;j++){
  int i=j%8;
  float b=a+TAU*i/8,noise=rand1(id+i);
  V radial=V{cos1(b),sin1(b),0}*(radius*(.85f+.24f*noise-.043f*(i%2)));
  V q=center+radial-V{0,0,half*(.12f+.26f*noise)};
  V shoulder=mix(q,center+radial*(.6f+.25f*noise)+V{0,0,half*(.4f+.37f*rand1(id+91+i))},detail);
  if(j){
   V col=mix(shade*(1+.2f*noise),rgb(0xe2effc),.58f*mantle);
   if(detail>0){
    surface(prev,q,last,shade*.84f);
    surface(last,q,shoulder,shade*(.87f+.14f*noise));
   }
   surface(last,shoulder,high,col);
   if(depth<95)surface(q,prev,center-V{0,0,half},shade*.7f);
  }
  prev=q;last=shoulder;
 }
 // As the crown fills more of the screen, emerge from the same volume
 // with individual leaf clusters. Work in tile metres, independent of the
 // last actor rig. Retain the high and low caps for oblique views.
 float lobes=sm(.019f,.037f,scale);
 if(lobes>0&&!shadowPass){
  for(int k=0;k<5;k++){
   float b=a+2.4f*k,noise=rand1(id+k+127);
   V delta=V{cos1(b),sin1(b),0}*(radius*(.58f+.17f*noise));
   V mid=center+delta+V{0,0,half*(.52f*rand1(id+k+212)-.06f)};
   V cap={0,0,half*(.56f+.23f*noise)*lobes};
   V last={};
   V leaf=mix(shade*(.96f+.18f*noise),rgb(0xe2effc),mantle*.45f);
   for(int j=0;j<=6;j++){
    float t=b+(j%6)*TAU/6;
    V q=mid+V{cos1(t),sin1(t),0}*(radius*lobes*(.33f+.12f*rand1(id+k*7+j%6)));
    if(j){
     surface(last,q,mid+cap,leaf);
     surface(q,last,mid-cap,leaf*.77f);
    }
    last=q;
   }
  }
 }
}
// Traverse circular shells, interleaving octants so even a partial
// shell is balanced. Store one octant once for both forest lattices.
constexpr int maxShell=312; // 2240 m * 2.6 / 19 m, plus boundary
struct Shell {unsigned short x,y;};
Shell shells[(maxShell+1)*(maxShell+2)/2];
int ends[maxShell+1];
template<class Visit> void radialPlots(int radius,Visit visit){
 if(!ends[0]){
  int next[maxShell+1]={};
  for(int pass=0;pass<2;pass++){
   if(pass)for(int i=1;i<=maxShell;i++)next[i]=ends[i-1];
   for(int x=0;x<=maxShell;x++)for(int y=0;y<=x;y++){
    int r=int(root(float(x*x+y*y)));
    if(r>maxShell)break;
    if(pass)shells[next[r]++]={static_cast<unsigned short>(x),static_cast<unsigned short>(y)};
    else ends[r]++;
   }
   if(!pass)for(int i=1;i<=maxShell;i++)ends[i]+=ends[i-1];
  }
 }
 if(!visit(0,0))return;
 for(int i=1;i<ends[radius];i++){
  int x=shells[i].x,y=shells[i].y;
  if(!visit(x,y)||!visit(-x,-y)||!visit(-y,x)||!visit(y,-x))return;
  if(y&&x!=y&&(!visit(x,-y)||!visit(-x,y)||!visit(y,x)||!visit(-y,-x)))return;
 }
}
void draw(int allowance=groveBudget){
 grounds::each([](Fir p,U id){
  if(!grovePart::owns(fl(p.x/spacing),fl(p.y/spacing)))return;
  float d=root(sq(p.x-X)+sq(p.y-Y));
  if(d>(shadowPass?casters::active?112:89:treeReach())||blocked(p))return;
  if(walkTrees::collecting&&d<=walkTrees::outer&&walkTrees::add(p,id,terrainZ(p.x,p.y),d,treeCover(d)))return;
  if(shadowPass||grove::gone(p.x,p.y)||grove::active(p.x,p.y)||root(d*d+sq(.88f*h))<branchReach())
   pine(p.x,p.y,p.h,id);
  else {
   float z=terrainZ(p.x,p.y);
   if(visible({p.x,p.y,z+p.h*.5f},p.h))distant(p,id,z,d,true,-1,false,false,true);
  }
 });
 if(h>(surveyView?treeCeiling():2040))return;
 const float full=mn(355,285*rangeScale);
 const float radius=shadowPass?casters::active?112:89:mn(1200,890*rangeScale);
 int start=count;
 const int budget=mn(.61f*allowance,(quick?154000:compact?267000:330000)*mx(1,1+.05f*(treeScale()-1))/grovePart::shares());
 // Expanding rings keep near interactive trees ahead of skyline detail.
 int cx=fl(X/spacing),cy=fl(Y/spacing);
 const float core=shadowPass?radius:h>=1650?0:full+3;
 auto drawOne=[&](int i,int j,bool outer=false){
  if(!grovePart::owns(i,j))return;
  float u=(i+.5f)*spacing-X,v=(j+.5f)*spacing-Y;
  float radial=u*u+v*v;
  if(radial>sq(radius+3))return;
  if(outer?radial<=sq(core):radial>sq(core))return;
  if(!shadowPass&&!cachedGrove&&u*front.x+v*front.y< -34-guard-ab(front.z)*(h+36))return;
  if(outer){
   float stagger=.77f+.23f*rand1(hash(seed(i,j)^0xa3719bu)+74);
   if(radial>sq(radius*stagger+3)||(!surveyView&&h>2040*stagger))return;
  }
  Plot *e=at(i,j);if(!e)return;
  auto t=e->tree;
  float d=root(sq(t.x-X)+sq(t.y-Y));
  if(d>radius)return;
  float z=e->ground;
  if(!shadowPass&&!visible({t.x,t.y,z+t.h*.5f},t.h*.85f))return;
  // The falling animation owns only the severed trunk. Route changes
  // through the same stump/removal rules as the older forest lattice.
  if(grove::gone(t.x,t.y)||grove::active(t.x,t.y)){
   pine(t.x,t.y,t.h,e->id,z);
   return;
  }
  if(walkTrees::collecting&&d<=walkTrees::outer){
   float edge=outer||peak(i,j)?radius:full;
   if(edge>full&&rand1(e->id+963)>.33f)edge=mn(edge,565);
   float stagger=.77f+.23f*rand1(e->id+74);
   if(walkTrees::add(t,e->id,z,d,sm(edge,.55f*edge,d/stagger)))return;
  }
  float detail=branchReach()*(.88f+.25f*rand1(e->id+31));
  float dist=root(d*d+sq(.88f*h));
  if(!shadowPass&&dist<detail&&count-start<budget*.65f)pineModel(t.x,t.y,t.h,e->id,z,false,sm(.63f*detail,detail,dist));
  else {
   if(!shadowPass&&d<380)z=mix(z,groundAt(t.x,t.y),sm(380,210,d));
   if(!e->species)e->species=1+treeKind(t.x,t.y,t.h,e->id,e->ground);
   distant(t,e->id,z,d,false,e->species-1,outer||peak(i,j),count-start>budget*.67f);
  }
 };
 if(core>0)radialPlots(int(core/spacing)+2,[&](int x,int y){
  if(!shadowPass&&x*x+y*y>100&&(count-start>budget||count>vertexLimit-120000))return false;
  drawOne(cx+x,cy+y);
  return true;
 });
 // Visit only the selected plot in each distant 2x2 block. Use the
 // same cell-centre test for both passes, including negative coordinates.
 if(radius<=core)return;
 auto crown=[&](int x,int y){
  int i=(cx>>1)+x,j=(cy>>1)+y;
  U bits=hash(seed(i,j)^0x725acfu);
  drawOne(2*i+int(bits&1),2*j+int((bits>>1)&1),true);
 };
 radialPlots(int(radius/(2*spacing))+3,[&](int x,int y){
  if(count-start>budget||count>vertexLimit-120000)return false;
  crown(x,y);
  return true;
 });
}
// A loose rock with its paint for that place and date, drawn by the engine.
void stone(V o,float wide,float tall,U id,float snow,float years,float damp,int level,float dx,float dy){
 boulders::draw(o,wide,tall,boulders::shapeOf(id),boulders::dress(id,snow,years,damp),level,dx,dy);
}
}
namespace hollows {void nodule(V at,V out,float r,int kind,U seed,bool close);}
namespace woodland {
void fern(V o,float size,U id,V color){
 for(int i=0;i<8;i++){
  float a=i*2.4f+id%71;
  V dir={cos1(a),sin1(a),0},side={dir.y,-dir.x,0};
  float l=size*(.48f+.43f*rand1(id+17+i));
  V mid=o+dir*(.36f*l)+V{0,0,.73f*l},tip=o+dir*l+V{0,0,.54f*l};
  V k=color*(.81f+.36f*rand1(id+i));
  if(fade<.006f&&l>.25f){
   // Pairs of separate leaflets taper along a curved frond.
   V low=o;
   for(int j=1;j<=6;j++){
    float t=j/6.f;
    V p=o+dir*(l*t)+V{0,0,l*t*(2.13f-1.59f*t)};
    for(int s=-1;s<=1;s+=2){
     V leaf=mix(low,p,.62f)+side*(s*l*(.18f-.098f*t))+dir*(l*.08f);
     surface(low,p,leaf,k*(.76f+.55f*t));
    }
    low=p;
   }
   continue;
  }
  for(int j=-1;j<=1;j+=2){
   V edge=mid+side*(j*.14f*l)-V{0,0,.093f*l};
   surface(o,edge,mid,k*.82f);surface(mid,edge,tip,k*1.25f);
  }
 }
}
// Scenery and tools share site eligibility and stable grid addresses.
// A site survives camera movement, changes of detail level and journal replay.
U brushStamp=1;
struct Site {int x,y,layer;};
Site cleared[131072];
int clearedCount;
constexpr int clearedLimit=98304;
API(brushRoom) int brushRoom(){return clearedLimit-clearedCount;}
int siteIndex(int i,int j,int layer){
 int k=hash(seed(i,j)^U(layer))&131071;
 while(cleared[k].layer&&(cleared[k].x!=i||cleared[k].y!=j||cleared[k].layer!=layer+1))k=(k+1)&131071;
 return k;
}
API(clearBrush) void clearBrush(){if(clearedCount){tracks::dirty|=4;++garden::stamp;}clearedCount=0;for(auto& s:cleared)s.layer=0;stored=false;++brushStamp;}
API(harvestBrush) void harvestBrush(int i,int j,int layer){
 if(layer!=0&&layer!=1)return;
 // Keep empty buckets for failed probes even after a very long game.
 if(clearedCount>=clearedLimit)return;
 Site &site=cleared[siteIndex(i,j,layer)];
 if(site.layer)return;
 ++clearedCount;site={i,j,layer+1};
 if(!layer&&garden::number(i,j)>=0){tracks::dirty|=4;++garden::stamp;}
 stored=false;++brushStamp;
}
bool brushGone(int i,int j){return cleared[siteIndex(i,j,0)].layer;}
// Every garden plant still standing near a point.
template<class Visit> void gardenNear(float x,float y,float range,Visit visit){
 if(planet::id||!framewood::townEnd)return;
 auto offer=[&](const garden::Plant &t){
  if(sq(t.p.x-x)+sq(t.p.y-y)>sq(range)||garden::gone(t.n)||impactArea(t.p.x,t.p.y,.75f)||garden::burnt(t))return;
  visit(t);
 };
 if(ab(x)<50+range&&ab(y-26)<34+range)for(int n=0;n<garden::manor;n++)offer(garden::bed(n));
 if(!sanctuary::open()||ab(x-280)>75+range||ab(y)>85+range)return;
 for(int i=0;i<sanctuary::houses;i++){
  if(ab(sanctuary::cx(i)-x)>8+range||ab(sanctuary::cy(i)-y)>8+range||framewood::habitatDestroyed(i))continue;
  for(int q=0;q<8;q++){garden::Plant t;if(sanctuary::planting(i,q,t))offer(t);}
 }
}
// Where a brush address stands, for tools that show or wake what is there.
API(gardenSpot) float* gardenSpot(int i,int j){
 static float out[4];
 int n=garden::number(i,j);garden::Plant t;
 out[0]=0;
 if(n<0||n>=garden::manor+8*sanctuary::houses)return out;
 if(n<garden::manor)t=garden::bed(n);
 else if(!sanctuary::planting((n-garden::manor)/8,(n-garden::manor)%8,t))return out;
 out[0]=1;out[1]=t.p.x;out[2]=t.p.y;out[3]=t.p.z;
 return out;
}
struct Patch {U id;float x,y,z,size;bool rock;int ore=0;};
// About one loose rock in ten carries a single copper, iron or quartz ore.
// It is the same rock at the same address, so where it lies, whether it has
// been cleared and what it blocks all stay as they were.
int loneOre(U id){return rand1(id+1187)<.1f?1+int(hash(id^0x5e11au)%3):0;}
API(rockOre) int rockOre(int x,int y,int layer){return layer?0:loneOre(hash(seed(x,y)^0x735389u));}
// How such a rock lies on the ground. Drawing and contact both ask here. A
// small one has a second stone at its side, which is `mate`. It leans half as
// much as the slope and sits a little deeper there, so its foot stays buried.
boulders::Rest restOf(const Patch &p,int layer,bool mate=false){
 constexpr float e=.7f;
 float dx=(terrainZ(p.x+e,p.y)-terrainZ(p.x-e,p.y))*(.5f/e),dy=(terrainZ(p.x,p.y+e)-terrainZ(p.x,p.y-e))*(.5f/e);
 const float steep=root(dx*dx+dy*dy),k=.5f*(steep>1.1f?1.1f/steep:1);dx*=k;dy*=k;
 const float turn=layer?p.id%60:p.id%100;
 boulders::Rest r{p.x,p.y,terrainZ(p.x,p.y)-.16f*p.size*mn(1.1f,steep),p.size*(layer?.85f:.76f),p.size*(layer?.47f:.57f),turn,dx,dy,boulders::shapeOf(p.id)};
 if(mate){
  const float u=cos1(turn)*.87f*p.size,v=sin1(turn)*.87f*p.size;
  r.x+=u;r.y+=v;r.z+=dx*u+dy*v;r.wide*=.45f;r.tall*=.45f;r.shape=boulders::shapeOf(p.id+9);
 }
 return r;
}
// The coarse terrain ring bridges a cave even where its faces are cut
// out. Props there would float over the opening. Share the support check
// across rendering, harvesting and collision for both sizes of brush.
bool supportedPatch(float x,float y){
 if(!hollows::near(x,y)&&!strata::cut(x,y))return true;
 if(rockCover(x,y)<.75f)return false;
 float z=terrainZ(x,y);
 for(int i=-1;i<=1;i+=2)
  if(ab(z-terrainZ(x+i,y))>1.2f||ab(z-terrainZ(x,y+i))>1.2f)return false;
 return true;
}
bool patchAt(int x,int y,int layer,Patch& out,float range,float cx,float cy,bool draw){
 if(blank::bare()||cleared[siteIndex(x,y,layer)].layer)return false;
 if(layer){
  U id=seed(x,y);float a=(x+rand1(id))*9,b=(y+rand1(id+1))*9;
  if(sq(a-cx)+sq(b-cy)>sq(range)||commons::which(a,b)>=0||raceway::lane(a,b)||highways::lane(a,b)||regions::cover(a,b)==1||clearing::places&&clearing::at(a,b)||shoreDistance(a,b)<1||modified(fl(a),fl(b))||a*a+b*b<510)return false;
  float z=elevation(a,b);
  if((draw&&!visible({a,b,z},2))||sculpt::offset(a,b)<-.06f||!supportedPatch(a,b))return false;
  float k=sm(.04f,.25f,land(a,b))*(.25f+1.3f*sq(rand1(id+3)));
  out={id,a,b,z,k,planet::barren()||!(id%7<3&&z<325&&waterDepth(a,b)==0)};
  if(out.rock)out.size*=history::swept(a,b)?0:ages::at(ages::Stone,id).left;
  else out.size*=succession::plant(id,a,b,1)*succession::shoots(a,b,z,succession::Shrub);
  return out.size>=.005f;
 }
  if(planet::barren())return false;
  U id=hash(seed(x,y)^0x735389u);
  float a=(x+rand1(id+1))*3,b=(y+rand1(id+2))*3;

  if(sq(a-cx)+sq(b-cy)>sq(range)||regions::cover(a,b)==1||clearing::places&&clearing::at(a,b)||!site(a,b)||modified(fl(a),fl(b)))return false;
  float z=terrainZ(a,b);
  if((draw&&!visible({a,b,z},1.8f))||z>395||land(a,b)<.48f||waterDepth(a,b)>.01f||strata::cut(a,b)||!supportedPatch(a,b))return false;
  auto bio=habitat(a,b);
  if(bio.w>.5f&&(bio.kind==4||stream(bio)<1))return false;
  float grove=cover(a,b),patch=noise(a*.16f,b*.16f);
  float slope=ab(terrainZ(a+.9f,b)-terrainZ(a-.9f,b))+ab(terrainZ(a,b+.9f)-terrainZ(a,b-.9f));
  bool rock=rand1(id+9)<.045f+.24f*sm(.32f,1.3f,slope);
  if(builtOver(a,b,rock))return false;
  if(!rock&&(rand1(id+8)>.95f*grove+.33f*patch-.09f||dryland(a,b)>.56f))return false;

 out={id,a,b,z,.36f+.82f*rand1(id+3),rock,rock?loneOre(id):0};
 if(rock)out.size*=history::swept(a,b)?0:ages::at(ages::Stone,id).left;
 else out.size*=succession::plant(id,a,b,1)*succession::shoots(a,b,z,succession::Shrub);
 return out.size>=.005f;
}
float nearbyBrush[1+64*8];
API(brushNear) float* brushNear(float x,float y){
 int n=0;
 for(int layer=0;layer<2;layer++){
  int step=layer?9:3;
  for(int j=fl((y-5)/step);j<=fl((y+5)/step);j++)for(int i=fl((x-5)/step);i<=fl((x+5)/step);i++){
   Patch p;
   if(!patchAt(i,j,layer,p,5,x,y,false))continue;
   float* v=nearbyBrush+1+8*n++;
   v[0]=i;v[1]=j;v[2]=layer;v[3]=p.x;v[4]=p.y;v[5]=groundAt(p.x,p.y);v[6]=p.size;v[7]=p.rock?1+p.ore:0;
  }
 }
 gardenNear(x,y,5,[&](const garden::Plant &t){
  if(n>=64)return;
  float* v=nearbyBrush+1+8*n++;
  v[0]=garden::siteX(t.n);v[1]=garden::siteY(t.n);v[2]=0;v[3]=t.p.x;v[4]=t.p.y;v[5]=t.p.z-.36f*t.r;v[6]=t.r;v[7]=0;
 });
 nearbyBrush[0]=n;
 return nearbyBrush;
}
// A rock's colour and facets come from its site, so a lifted one keeps them.
API(rockLook) U rockLook(int x,int y,int layer){return layer?seed(x,y):hash(seed(x,y)^0x735389u);}
// A bush without a model of its own, around the origin of the running space.
void leafy(float size,U id,float d,V leaf,float snow){
 // Keep a solid silhouette. The overlapping lobes grow out of a shared
 // low-poly core. The site's species never depends on its faded size.
 float dist=d/(detailScale*(.90f+.20f*rand1(id+32)));
 float lobes=sm(quick?26:35,quick?13:18,dist);
 float leaves=sm(22,12,dist),fruit=sm(17,10,dist);
 float frost=sm(.12f,.74f,snow);
 const float width=variation::spread(id),height=variation::depth(id);
 if(lobes<1){
  float core=size*(1-lobes*lobes);
  V p=pos(0,0,size*.37f);
  oval(p,{core*.60f*width,core*.59f*width,core*.44f*height},leaf,5);
  if(frost>.01f)oval(p+axisZ*(.29f*core),{.51f*core,.48f*core,.14f*core*frost},rgb(0xd9ecff),4);
 }
 if(lobes<.01f)return;
 float w=size*lobes;
 const int clusters=variation::lobes(id);
 for(int i=0;i<clusters;i++){
  float a=TAU*i/clusters+.41f*rand1(id+725+i);
  float reach=w*width*(.23f+.115f*rand1(id+920+i));
  V p=pos(reach*cos1(a),reach*sin1(a),size*.37f+w*(.24f*rand1(id+750+i)-.11f));
  float radius=w*(.86f+.31f*rand1(id+821+i));
  oval(p,{radius*.39f*width,radius*.37f*width,radius*.33f*height},leaf*(.82f+.44f*rand1(id+324+i)),6);
  if(leaves>.01f)for(int j=0;j<11;j++){
   float a=j*2.4f+i+.52f*rand1(id+101*i+j),dx=cos1(a),dy=sin1(a);
   V u=V{dx*width,dy*width,(.26f+rand1(id+51+j))*height}*(w*(.92f+.31f*rand1(id+i*97+j)));
   V h=V{-dy,dx,0}*(.077f*w*leaves);
   V b=p+u*.23f,t=b+u*(.18f*leaves);
   V q=mix(b,t,.54f)+V{0,0,.042f*w*leaves};
   V tint=leaf*(1.14f+.64f*rand1(id+j));
   surface(b,q+h,t,tint*.9f);surface(b,t,q-h,tint);
  }
  if(frost>.01f)oval(p+axisZ*(.24f*w),{.33f*w,.3f*w,.12f*w*frost},rgb(0xd9ecff),5);
  if(fruit>.01f&&id%4==1)for(int j=0;j<3;j++)
   oval(p+axisX*(.34f*w)+axisY*(.06f*j)+axisZ*(.11f*w),V{.049f,.046f,.055f}*fruit,rgb(0xe34229),3);
 }
}
// What grows on the small squares, and on the large ones, around the origin of
// the running space. A bush that was pulled out is drawn by the same two.
void lowly(float size,U id,float d,float x,float y,float z,float snow){
 if(id%3==0||.36f+.82f*rand1(id+3)<.54f){
  V leaf=mix(rgb(0x70a93b),rgb(0x28614c),snow);
  fern(origin,size,id,succession::foliage(leaf,id,x,y,z,succession::Shrub));
 }else{
  V leaf=mix(rgb(0x195743),rgb(0x93ba35),rand1(id+38)*(.98f-snow*.63f));
  leaf=succession::foliage(leaf,id,x,y,z,succession::Shrub);
  leafy(size,id,d,leaf,snow);
 }
}
void stately(float k,U id,float d,float x,float y,float z){
 V green=mix(rgb(0x235834),rgb(0x89903f),rand1(id+6));
 green=succession::foliage(green,id,x,y,z,succession::Shrub);
 green=mix(green,rgb(0x48705c),winterCover(x,y)*.76f);
 float fruit=sm(21,12,d/detailScale);
 if(id%7==2){
  for(int j=0;j<12;j++){
   float a=j*2.4f,l=.26f+.53f*rand1(id+j+11);
   V p=pos(.13f*cos1(a),.13f*sin1(a),.05f),w=axisY*(.045f*cos1(a))-axisX*(.045f*sin1(a));
   V q=pos(.42f*cos1(a),.42f*sin1(a),l);
   surface(p-w,p+w,q,green*(.77f+.05f*j));
   if(j%3==0)rod(q,q+axisZ*.13f,.026f*k,.009f*k,rgb(0xdaba73),3);
  }
 }else{
  oval(pos(0,0,.34f),{.58f,.53f,.55f},green,5);
  for(int j=0;j<4;j++){
   V tip=pos(.53f*cos1(j*2.4f),.46f*sin1(j*2.4f),.41f+.2f*rand1(id+j+95));
   oval(tip,{.38f,.39f,.32f},green*(.73f+.14f*j),4);
   if(fruit>.01f&&id%7)oval(tip+axisZ*.31f,V{.057f,.061f,.052f}*fruit,rgb(0xe84638),4);
  }
 }
}
// Visit the nearest rings first. A south-to-north scan used to spend the
// mesh budget behind a bush, deleting it even at arm's length when turning.
template<class Visit> void patchRings(int step,int radius,Visit visit){
 int x=fl(X/step),y=fl(Y/step);
 visit(x,y);
 for(int r=1;r<=radius;r++){
  if(count>vertexLimit-110000)return;
  for(int i=-r;i<=r;i++){visit(x+i,y-r);visit(x+i,y+r);}
  for(int j=1-r;j<r;j++){visit(x-r,y+j);visit(x+r,y+j);}
 }
}
void floor(){
 if(h>36)return;
 LocalRig rig;
 float range=63*root(rangeScale);
 patchRings(3,int(range/3)+1,[&](int x,int y){
  Patch site;
  if(!patchAt(x,y,0,site,range,X,Y,true))return;
  if(!site.rock&&stand::live&&gpu)return; // public/trees.js has it
  interaction::Record selected{2,site.x,site.y};
  U id=site.id;float a=site.x,b=site.y,d=root(sq(a-X)+sq(b-Y));
  float size=site.size*sm(range,range*(.57f+.15f*rand1(id+75)),d)*sm(36,19,h);
  if(size<.025f)return;
  float snow=winterCover(a,b,terrainZ(a,b));
  space({a,b,groundAt(a,b)-size*.07f},id%100,1,d);
  if(site.rock){
   const auto lie=restOf(site,0);
   if(site.ore){
    const float up=boulders::over(lie,site.x,site.y);
    V out=norm(axisZ+axisX*(.3f*rand1(id+31)-.15f)+axisY*(.3f*rand1(id+32)-.15f));
    float r=mx(.36f*size,mn(.17f,size));
    hollows::nodule(V{a-modelTile.x,b-modelTile.y,lie.z+up*size/site.size-.1f*r},out,r,site.ore-1,id+5,d<24);
   }
   if(boulders::carded()&&!shadowPass)return;
   const float years=ages::since(0),damp=years>0?1-dryland(a,b):0,k=size/site.size;
   const int level=d<(gpu?22:9)?1:0;
   const V at{a-modelTile.x,b-modelTile.y,groundAt(a,b)};
   stone(at,lie.wide*k,lie.tall*k,id,snow,years,damp,level,lie.dx,lie.dy);
   const auto mate=restOf(site,0,true);
   stone(V{float(mate.x-modelTile.x),float(mate.y-modelTile.y),at.z+mate.z-lie.z},mate.wide*k,mate.tall*k,id+9,snow,years,damp,level,lie.dx,lie.dy);
  }else lowly(size,id,d,a,b,site.z,snow);
 });

}
}

// The arc tool sweeps across real tree and understory sites, including
// sites between two rendered frames. Never search the whole forest.
namespace woodland {
// Where a trunk is, from its root, and how thick, at the height of whoever
// meets it. The bark that is drawn and chopped, with its lean and root flare.
Girdle bole(Fir p,U id,float z){return trunkAt(p.x,p.y,p.h,id,treeKind(p.x,p.y,p.h,id,z),mn(.9f,p.h*.4f));}
float beamSites[1+768*8];
// Rendering, harvesting and rigid bodies share the same site addresses.
// Physics needs stable ground heights even outside the camera mesh.
float* sites(float x,float y,int range,bool physical){
 using namespace grove;
 auto ground=[&](float u,float v){return physical?terrainZ(u,v):groundAt(u,v);};
 int n=0;
 auto add=[&](int type,int i,int j,float a,float b,float z,float h,float r){
  if(n>=768)return;
  auto v=beamSites+1+8*n++;
  v[0]=type;v[1]=i;v[2]=j;v[3]=a;v[4]=b;v[5]=z;v[6]=h;v[7]=r;
 };
 auto tree=[&](Fir p,U id){
  int i=fl(p.x),j=fl(p.y);
  if(sq(p.x-x)+sq(p.y-y)>range*range||gone(p.x,p.y))return;
  auto bio=habitat(p.x,p.y);
  if(p.h>4&&bio.kind==1&&bio.w>rand1(id+72))return;
  float z=ground(p.x,p.y),radius=mx(.11f,mn(.48f,p.h*.025f));
  if(physical)radius=bole(p,id,z).r;
  add(0,i,j,p.x,p.y,z,p.h,radius);
 };
 for(auto &t:perches)if(t.p.h&&ab(T-t.time)<1&&!blocked(t.p))tree(t.p,t.id);
 every(x,y,range,[&](Fir p,U k){tree(p,k);return false;});
 if(total)for(int j=fl(y)-range;j<=fl(y)+range;j++)for(int i=fl(x)-range;i<=fl(x)+range;i++){
  auto &s=cell(i,j);if(!s.used||s.removed)continue;
  float a=s.radius?s.cx:i+.5f,b=s.radius?s.cy:j+.5f;
  add(1,i,j,a,b,ground(a,b),atHeight(a,b)*(physical&&s.chipped?.51f:1),s.radius?s.radius:.21f);
 }
 for(int layer=0;layer<=1;layer++){
  int step=layer?9:3;
  for(int j=fl((y-range)/step);j<=fl((y+range)/step);j++)
  for(int i=fl((x-range)/step);i<=fl((x+range)/step);i++){
   Patch p;
   if(!patchAt(i,j,layer,p,range,x,y,false)||p.size<.05f)continue;
   if(physical){
    if(!p.rock)continue;
    float z=ground(p.x,p.y);
    const auto lie=restOf(p,layer);
    add(2+layer,i,j,p.x,p.y,z,boulders::over(lie,p.x,p.y),lie.wide);
    if(!layer){const auto mate=restOf(p,0,true);add(2,i,j,mate.x,mate.y,mate.z,boulders::over(mate,mate.x,mate.y),mate.wide);}
   }else add((p.rock?2:4)+layer,i,j,p.x,p.y,groundAt(p.x,p.y),p.size*(p.rock?.65f:1.05f),p.size*(p.rock?.85f:.71f));
  }
 }
 if(!physical)gardenNear(x,y,range,[&](const garden::Plant &t){
  add(4,garden::siteX(t.n),garden::siteY(t.n),t.p.x,t.p.y,t.p.z-.77f*t.r,1.54f*t.r,.86f*t.r);
 });
 beamSites[0]=n;
 return beamSites;
}
API(beamNear) float* beamNear(float x,float y){return sites(x,y,29,false);}
API(contactSites) float* contactSites(float x,float y){return sites(x,y,10,true);}
API(contactStamp) U contactStamp(){return grove::treeStamp+brushStamp+revision;}

// Every boulder near a point and how it lies. The search first rejects most
// plots by their cheap horizontal footprint.
template<class F> void stones(double x,double y,float w,F see){
 for(int layer=0;layer<2;layer++){
  int step=layer?9:3;
  for(int j=fl((y-2.6f)/step);j<=fl((y+2.6f)/step);j++)
  for(int i=fl((x-2.6f)/step);i<=fl((x+2.6f)/step);i++){
   U id=layer?seed(i,j):hash(seed(i,j)^0x735389u);
   float a=(i+rand1(id+1-layer))*step,b=(j+rand1(id+2-layer))*step;
   if(sq(x-a)+sq(y-b)>sq(w+1.82f))continue;
   Patch p;
   if(!patchAt(i,j,layer,p,4,x,y,false)||!p.rock)continue;
   see(restOf(p,layer));
   if(!layer)see(restOf(p,0,true));
  }
 }
}
// Below zero, `threshold` asks how high a boot stands on them. Otherwise 1 says
// that one taller than that is in the way.
float rockContact(double x,double y,float w,float threshold,float floor){
 bool found=false;float highest=floor;
 stones(x,y,w,[&](const boulders::Rest &r){
  if(threshold>=0){found=found||r.tall>threshold&&sq(x-r.x)+sq(y-r.y)<sq(r.wide+w);return;}
  if(r.z>floor+.55f||r.tall>2.05f)return;
  const float up=boulders::over(r,x,y);
  if(up>-8)highest=mx(highest,r.z+up);
 });
 return threshold<0?highest:found;
}
}
// Opens the clearings of the plan around a place, or closes them all with none.
API(clearingOpen) void clearingOpen(double x,double y,int n,int plain){
 using namespace clearing;
 float wide=0;for(int i=0;i<places;i++)wide=mx(wide,root(sq(discs[i].x)+sq(discs[i].y))+discs[i].r);
 const double oldX=middleX,oldY=middleY;const bool was=places>0;
 clearing::plain=plain;places=mn(most,mx(0,n));if(places){middleX=x;middleY=y;}
 for(int i=0;i<places;i++){discs[i]={plan[3*i],plan[3*i+1],plan[3*i+2]};wide=mx(wide,root(sq(discs[i].x)+sq(discs[i].y))+discs[i].r);}
 ponds::clearWoods();++woodland::brushStamp;++revision;stored=false;
 if(was)bedCache::brush(int(fl(oldX)),int(fl(oldY)),int(wide)+20);
 if(places)bedCache::brush(int(fl(x)),int(fl(y)),int(wide)+20);
}
