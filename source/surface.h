// WebGL on foot and in flight. Keep the opaque meshes in separate GPU buffers, in the
// local frame in which they were built. Camera motion always transforms
// real triangles. No previous image (or old depth) is used while moving.
namespace batches {
enum Layer { Sky, Land, Blocks, Village, Trees, Grass, Size };
struct Batch {
 V position,tail,direction,side;
 float horizontal,vertical,time,rain,cover,quality,season,weather,flash,east;
 V light;
 U stamp;
 bool valid;
 float reach; // the travel that its guard band allows
};
Batch batch[Size];
Batch grove[grovePart::extra]; // the other forest parts, each at its own pose
Batch timber[timberPart::extra]; // far timber, apart from Blocks
int timberSize[timberPart::extra];
int ranges[Size][2]; // -1 = retain, 0 vertices = remove this layer
API(batches) int* rangesPtr(){return ranges[0];}
float parked[16];
API(parked) float* shipParams(){return parked;}
bool live=false;
int dynamicStart;
float load[Size];
bool hidden[Size],insideRock,panorama;
API(interiorPass) int interiorPass(){return insideRock&&live;}

float lastFall,lastCut,lastX,lastY;
// A click is infrequent. Reconstruct opaque occluders for that click
// only, even when none of their VBOs were uploaded on the latest frame.
// Do not advance the simulation or retain a second CPU copy of the world.
void pickScene(){
 masonry();rooms::draw();sanctuary::galleries();commons::draw();quarter::draw();farmland::rowsDraw();highways::draw();winter::square();forestScene();drawShip();
}
void invalidate(){
 terrainBands::reset();
 if(live)for(auto &b:batch)b.valid=false;
 live=false;
}
// Buffer a guard band outside the viewport. Refresh before the camera
// reaches the edge, spreading refreshes across successive frames.
float seasonKey(int layer){
 return layer==Land||layer==Village||layer==Blocks?snowSeason():params[131];
}
// Before the ground is drawn: what stands where, the lens, and the switch.
void crags(){
 using namespace cragLand;
 using namespace grove;static U pieces=~0u;static int dug;
 if(pieces!=woodStamp||used<dug){
  pieces=woodStamp;dug=0;memset(settled,0,sizeof settled);
  for(int j=0;j<stemCount;j++){settle(stems[j][0],stems[j][1]);settle(stems[j][3],stems[j][4]);}
 }
 for(;dug<used;dug++)settle(columns[dug].x,columns[dug].y);
 // A rifle's scope or a long camera lens. Two limits, so that it can't flutter.
 scoped=params[6]<(scoped?.55f:.45f);
 static bool was;
 if(was!=active()){was=active();terrainBands::reset();batch[Land].valid=false;}
}
API(cragLand) int cragSwitch(int on){if(on>=0)cragLand::enabled=on;return cragLand::enabled;}
void draw(){
 crags();
 static bool wasPersonal;
 if(wasPersonal!=walkTrees::personal()){batch[Trees].valid=false;wasPersonal=walkTrees::personal();}
 if(!gpu&&weather::swaying())batch[Trees].valid=false;
 static bool wasFlight;
 if(wasFlight!=flightStream){invalidate();wasFlight=flightStream;}
 terrainBands::nextFrame();
 const bool resumed=!live;
 live=true;
 // A roof alone is insufficient. A skylight, tunnel mouth, excavated
 // shaft or thin rock must show the same exterior as the surface.
 bool priorDome=panorama;
 panorama=gpu&&!flightStream&&strata::stonework::underground();
 if(priorDome!=panorama)batch[Blocks].valid=false;
 // On a cut, establish the new sightlines before deciding which
 // exterior layers to wake. An invalid aperture is not an open sky.
 // Build the shell once, in its normal panoramic guard band. If the
 // cut opened a window, the exterior is resident in this same frame.
 auto &rock=strata::stonework::retained;
 bool checkOpening=panorama&&rock.valid&&rock.rev!=revision&&!bedCache::onlyTilled(rock.rev);
 if(checkOpening){
  auto &b=batch[Blocks];
  b={eye,cameraTail,front,right,aspect,viewScale,T,wet,cloud,params[144],seasonKey(Blocks),params[134],params[245],chartEast,grove::star,revision,true};
  int start=count;guard=130;
  masonry();
  guard=0;
  ranges[Blocks][0]=start;ranges[Blocks][1]=count-start;
 }
 float clearance=flightStream?0:strata::stonework::exitDistance();
 insideRock=clearance>35;
 // Bring layers back at different distances before the opening reaches
 // the nearby field. A jump outside the retained area restores all now.
 const float warm[Size]={47,44,0,38,41,35};
 // Refresh vegetation exclusion footprints when construction settles.
 // Coalesce intermediate movement and still apply the last change.
 static U shrubs;
 if(shrubs!=woodland::brushStamp){shrubs=woodland::brushStamp;batch[Grass].valid=false;}
 // The construction footprint excludes held previews. Their moving
 // endpoints change woodStamp every frame without displacing vegetation.
 // Timber in motion affects the live blocking test every frame. Its
 // filtered ground tint can wait for the normal Land refresh, while
 // felling, planting, tracks and edits must still update it immediately.
 static U planted,wood,known;
 const U nonWood=grove::treeStamp-grove::woodOverlay;
 if(wood!=grove::woodOverlay){
  wood=grove::woodOverlay;
  batch[Trees].valid=batch[Grass].valid=false;
 }
 if(planted!=nonWood){
  planted=nonWood;
  // A change further off than the forest is drawn waits for the usual refresh.
  bool close=false;
  const bool placed=grove::elsewhere(known,[&](const grove::Spot &a){
   terrainBands::shaded(a.x,a.y,a.r+38);
   close|=mx(ab(a.x-X),ab(a.y-Y))<2540+a.r;return true;
  });
  if(!placed)terrainBands::shaded();
  if(!placed||close)batch[Land].valid=batch[Trees].valid=batch[Grass].valid=false;
 }
 known=grove::treeStamp;
 if(quarter::moved){quarter::moved=false;batch[Village].valid=false;}
 if(quarter::scorched){quarter::scorched=false;batch[Land].valid=false;terrainBands::reset();}
 if(thatch::repaint){
  thatch::repaint=false;batch[Land].valid=batch[Grass].valid=false;terrainBands::reset();
 }
 static int month;
 if(month!=ages::shown()){
  month=ages::shown();++grove::woodStamp;
  batch[Blocks].valid=batch[Village].valid=false;
  for(auto &b:timber)b.valid=false;
 }
 // Town windows and lamps change once at dusk and once at dawn.
 static bool lamps;
 if(lamps!=commons::evening()){lamps=!lamps;batch[Blocks].valid=batch[Village].valid=false;}
 if(tracks::dirty){
  if(tracks::dirty&2)batch[Grass].valid=false;
  if(tracks::dirty&4)batch[Blocks].valid=batch[Village].valid=false;
  tracks::dirty=0;
 }
 const float hf=aspect,vf=viewScale;

 const bool action=params[188]!=lastCut||params[255]!=lastFall||
  (params[188]&&(params[183]!=lastX||params[184]!=lastY));
 lastCut=params[188];lastFall=params[255];lastX=params[183];lastY=params[184];
 // Far timber keeps its own pose. It joins the near layer again wherever
 // another rule decides what is drawn: in flight, on the map and in rock.
 static bool apart;
 const bool split=gpu&&timberPart::enabled&&framewood::total&&!flightStream&&!surveyView&&!panorama&&!insideRock;
 // Expand the off-screen guard in proportion to altitude. A moving
 // camera still reprojects all resident geometry on every single frame.
 const float stride=refreshStride();
 // A radial canopy needs no refresh when pitching up or down. Anchor
 // the batch to the eye and rebuild on travel, lighting or edits.
 const float distance[Size]={32*stride,landReach(),insideRock?3.f:split?1.9f:mn(12,1.68f*stride),
                             mn(12,2.25f*stride),mn(72,8.f+.105f*mx(0,h)),1.12f};
 const float angle[Size]={.15f,.129f,insideRock?.23f:split?.12f:.095f,.14f,.11f,.112f};
 // Above the last fine water ring there is no time-driven pigment.
 // Wind is animated in the grass shader. Preserve the normal refresh
 // cadence for moving banks, lightning and the low-altitude glints.
 const float age[Size]={.29f,flightStream&&h>=680*detailScale?.85f:.26f,3,2,2,.45f};
 auto staleness=[&](int i,const Batch &b,bool far=false){
  V delta=geographic((eye-b.position)+(cameraTail-b.tail));
  float turn=root(mx(dot(front-b.direction,front-b.direction),dot(right-b.side,right-b.side)));
  // Large heading changes still rebase the projected coordinates.
  if(i==Trees)turn=.063f*root(dot(right-b.side,right-b.side));
  float spread=mx(0,mx(hf-b.horizontal,vf-b.vertical));
  if(flightStream&&i!=Sky&&b.valid)spread+=ab(chartEast/b.east-1);
  // A full local rock shell can turn through 360 degrees on the GPU.
  // No view-dependent clipping is baked into that buffer.
  bool dome=i==Blocks&&panorama;
  float cost=dome?root(dot(delta,delta))/2.8f:mx(root(dot(delta,delta))/(far?timberPart::travel:b.reach>0?mn(b.reach,distance[i]):distance[i]),(turn+spread)/(far?timberPart::turn:angle[i]));
  if(!gpu)cost*=2;
  if(!dome&&i!=Trees)cost=mx(cost,(T-b.time)/(far?timberPart::life:age[i]));
  if(flightStream&&i==Land&&b.valid){
   // A change in ring count must update the fine centre at once.
   if(finestRing()!=firstRing)cost=2;
  }
  if(!b.valid||T<b.time||params[144]!=b.quality||seasonKey(i)!=b.season||
      (i!=Sky&&b.stamp!=revision&&(i==Land||i==Grass||!bedCache::onlyTilled(b.stamp)))||(i==Trees&&action)||
      ab(wet-b.rain)>(i==Sky?.055f:.12f)||params[134]!=b.weather||(i==Sky&&ab(cloud-b.cover)>.075f)||
      dot(grove::star-b.light,grove::star-b.light)>.00016f||(i==Sky&&ab(params[245]-b.flash)>.12f))cost=2;
  return cost;
 };
 int next=-1;float worst=.68f;
 bool urgent=false;
 // Every part of the forest ages on its own. An edit or a light change
 // still invalidates all of them together through batch[Trees].
 const int parts=gpu&&grovePart::enabled?grovePart::parts:1;
 static bool divided;
 if(divided!=(parts>1)){divided=parts>1;batch[Trees].valid=false;walkTrees::size=0;}
 float stand[grovePart::parts]={};int nextPart=0;
 if(!batch[Trees].valid)for(auto &b:grove)b.valid=false;
 for(int i=0;i<(gpu?Size:Grass);i++){
  auto &b=batch[i];
  bool sleep=(i!=Blocks&&clearance>warm[i]+(hidden[i]?0:2))||
             (flightStream&&((i==Trees&&h>=treeCeiling())||(i==Grass&&h>=36)));
  if(sleep){
   load[i]=resumed||!hidden[i]?2:0;
   hidden[i]=true;b.valid=false;
   continue;
  }
  hidden[i]=false;
  if(i==Trees&&parts>1){
   // Hold each part to the same limits as the whole layer.
   load[i]=0;int first=-1;
   for(int k=0;k<parts;k++){
    stand[k]=staleness(i,k?grove[k-1]:b);
    load[i]=mx(load[i],stand[k]);
    if(first<0||stand[k]>stand[first])first=k;
   }
   nextPart=first;
  }else load[i]=staleness(i,b);
  if(i==Land&&gpu){
   if(terrainAhead::due())load[i]=mx(load[i],1);
   // In flight the ground ahead is made ready for the full interval.
   // The view keeps its guard band while the last rows are finished.
   else if(swift()&&load[i]<(terrainAhead::waiting()?firstRing>=2?3.f:2.f:1.f))load[i]=mn(load[i],.6f);
  }
  float cost=load[i];
  if(cost>=1)urgent=true;
  if(cost>worst){worst=cost;next=i;}
 }
 if(split!=apart){apart=split;batch[Blocks].valid=false;load[Blocks]=2;urgent=true;}
 if(!split||!batch[Blocks].valid)for(auto &b:timber)b.valid=false;
 // Keep the transition between full houses and their distant shells
 // atomic. Both layers must use the same test origin.
 if(sanctuary::open()&&ab(X-280)<160&&ab(Y)<166&&
    (load[Blocks]>=1||load[Village]>=1||(!urgent&&(next==Blocks||next==Village)))){
  load[Blocks]=load[Village]=1;urgent=true;
 }
 // Refresh one far part of the timber at a time, beside no other large layer
 // unless it is overdue. It is written before the forest, which may fill the
 // rest of the buffer.
 auto farTimber=[&]{
  float wait[timberPart::extra]={};int oldest=0;
  if(split)for(int k=0;k<timberPart::extra;k++){
   wait[k]=staleness(Blocks,timber[k],true);
   if(wait[k]>wait[oldest])oldest=k;
  }
  bool busy=load[Trees]>=1||load[Grass]>=1||(!urgent&&next>=0);
  for(int i=Land;i<Trees;i++)busy|=ranges[i][0]>=0&&ranges[i][1]>0;
  for(int k=0;k<timberPart::extra;k++){
   int *range=terrainBands::range[2+grovePart::extra+k];
   if(!split){
    if(timberSize[k]){range[0]=count;range[1]=timberSize[k]=0;}
    continue;
   }
   if(wait[k]<1.25f&&(k!=oldest||wait[k]<(busy?1.f:.75f)))continue;
   timber[k]={eye,cameraTail,front,right,hf,vf,T,wet,cloud,params[144],seasonKey(Blocks),params[134],params[245],chartEast,grove::star,revision,true};
   float margin=1.25f*timberPart::turn*root(1+hf*hf+vf*vf),bound=mx(.54f,1-margin);
   aspect=(hf+margin)/bound;viewScale=(vf+margin)/bound;guard=timberPart::travel*1.25f;
   range[0]=count;timberPart::part=k+1;
   const bool complete=framewood::draw();
   timberPart::part=-1;
   guard=0;aspect=hf;viewScale=vf;
   // Every layer can be due in one frame. A part that finds no room keeps
   // its last picture and goes first in the next frame.
   if(!complete&&range[0]>CAP/4){count=range[0];range[0]=-1;timber[k].valid=false;continue;}
   range[1]=timberSize[k]=count-range[0];
  }
 };
 // Static data and the dynamic tail occupy disjoint ranges in this frame.
 // The driver receives only the rebuilt ranges. It retains the other VBOs.
 int treeStart=count,timberTotal=0;
 for(int i=0;i<Size;i++){
  if(i==Blocks&&checkOpening)continue;
  ranges[i][0]=-1;
  if(i==Trees){farTimber();for(int n:timberSize)timberTotal+=n;}
  if(!gpu&&i==Grass)continue;
  if(hidden[i]){
   if(i==Trees){
    walkTrees::size=0;
    if(load[i]>0)for(int k=0;k<grovePart::extra;k++)terrainBands::range[2+k][0]=count;
   }
   if(load[i]>0){
    ranges[i][0]=count;ranges[i][1]=0;
    if(i==Land)terrainBands::hide();
   }
   continue;
  }
  if(load[i]<1&&(urgent||i!=next))continue;
  if(i==Trees)treeStart=count;
  for(int part=0;part<(i==Trees?parts:1);part++){
  if(i==Trees&&parts>1){
   // Travel alone can wait a few frames. Write the oldest part, and none
   // beside a terrain or building refresh unless it is well overdue.
   float age=stand[part];
   bool shared=ranges[Land][0]>=0||ranges[Blocks][0]>=0;
   if(age<1.5f&&(part!=nextPart||(shared&&age<1.25f)))continue;
   grovePart::part=part;
  }
  auto &b=part?grove[part-1]:batch[i];
  int *range=part?terrainBands::range[1+part]:ranges[i];
  b={eye,cameraTail,front,right,hf,vf,T,wet,cloud,params[144],seasonKey(i),params[134],params[245],chartEast,grove::star,revision,true,distance[i]};
  float extent=root(1+hf*hf+vf*vf);
  float margin=angle[i]*extent*(gpu?1:.5f);
  float bound=mx(.54f,1-margin);
  aspect=(hf+margin)/bound;viewScale=(vf+margin)/bound;
  guard=distance[i]*(gpu?1.1f:.55f);
  int start=count;
  switch(i){
   case Sky: sky();nightSky();break;
   case Land: terrain(gpu);terrainPace::refreshed(age[Land],distance[Land]);break;
   case Blocks:
    if(panorama)guard=130;
    timberPart::part=split?0:-1;
    masonry();
    timberPart::part=-1;
    break;
   case Village: keeps::draw();rooms::draw();sanctuary::galleries();commons::draw();quarter::draw();farmland::rowsDraw();highways::draw();winter::square();break;
   case Trees:
    cachedGrove=true;walkTrees::begin();
    if(stand::live){walkTrees::collecting=false;walkTrees::size=0;stand::part=part;stand::retire(part);}
    if(gpu)vertexLimit=CAP+groveBudget;
    // Reserve distant trees even beside dense buildings. Use retained
    // layer lengths so a cache hit cannot change the forest allowance.
    forestScene(gpu?int(485000+15000*treeScale()-mn(244000,.8f*(ranges[Blocks][1]+timberTotal+ranges[Village][1])))/parts:groveBudget);
    cachedGrove=false;walkTrees::collecting=false;
    // Leave space for the wind layer even on simultaneous rebuilds.
    if(gpu)vertexLimit=CAP+mn(groveBudget,count-treeStart);
    break;
   case Grass:if(h<36){flora();farmland::cropDraw();}break;
  }
  guard=0;aspect=hf;viewScale=vf;
  range[0]=start;range[1]=count-start;
  if(i==Land&&gpu)terrainBands::finish(range);
  grovePart::part=-1;
  }
 }
 params[123]=Z;
 landStart=landEnd=blockEnd=0;
 // Upload the original hull once. The GPU rotates, shades and projects
 // the parked craft. Articulated legs share the dynamic triangle pass.
 dynamicStart=count;parked[0]=parked[15]=0;
 // Only the brief transfer requires a cut and moving canopy. Keep
 // the immutable GPU hull for all ordinary walking and flight frames.
 if(flightStream&&params[16]==2)spaceship(X,Y,Z,0,true,false,0,parked);
 else if(gpu&&!insideRock&&params[16]==1&&grove::pilot[16]>0)drawShip();
 else if(gpu&&!insideRock&&params[16]==1){
  float dx=params[17],dy=params[18],x=X+dx,y=Y+dy,d=root(dx*dx+dy*dy);
  if(d<1600){
   if(params[114]){x=params[112];y=params[113];}
   float z=landing::parkedZ(x,y,params[19])+params[100];
   V center=toCam({x,y,z});
   // A conservative bounding sphere, using the actual view-plane slopes.
   if(center.z> -10&&ab(center.x)<center.z*hf+10*root(1+hf*hf)&&
      ab(center.y)<center.z*vf+10*root(1+vf*vf)){
    fade=mix(fog(d),1,sm(1150,1600,d));
    V r=norm({cos1(params[19]),-sin1(params[19]),0});
    landing::draw({dx,dy,z},r,{-r.y,r.x,0},{0,0,1},0,d);
    parked[0]=.00025f*sm(1600,1300,d);parked[1]=r.x;parked[2]=r.y;parked[3]=fade;
    parked[4]=dx;parked[5]=dy;parked[6]=z-Z;
    parked[8]=sun.x;parked[9]=sun.y;parked[10]=sun.z;
    parked[12]=haze.x;parked[13]=haze.y;parked[14]=haze.z;
   }
  }
 }
 if(insideRock)params[125]=params[126]=-1.e8f;else cast();
}
}

// Weld repeated packed vertices within a refresh. The software framebuffer
// is idle in WebGL mode. Use it as transient index/hash storage, so no
// extra WASM heap is needed. Dynamic ranges and ray IDs are never touched.
API(weld) int weld(int first,int length,int hullCount){
 if(first<0||length<=0||length>CAP||first>CAP+groveBudget-length)return 0;
 if(!hullCount)if(int n=terrainAhead::welded(first,length,image))return n;
 auto *src=verts+first;
 if(hullCount){
  if(length>140000)return 0;
  __builtin_memcpy(src,craft,length*16);
 }
 struct __attribute__((packed,may_alias)) Pair {unsigned long long a,b;};
 auto data=(Pair*)src;
 U *slots=image+CAP;
 for(int i=0;i<8192;i++)slots[i]=0;
 int total=0;
 for(int i=0;i<length;i++){
  Pair p=data[i];
  U code=hash(U(p.a)^U(p.a>>32)*0xa7b51u^U(p.b)^U(p.b>>32)*37)&8191;
  int j=slots[code]-1;
  if(j<0||data[j].a!=p.a||data[j].b!=p.b){
   j=total++;data[j]=p;slots[code]=j+1;
  }
  image[i]=j;
 }
 return total;
}
