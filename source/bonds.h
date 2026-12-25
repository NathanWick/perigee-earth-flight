// Vertex spans refer to the last displayed frame, so a moving animal can
// be selected even if it has since changed direction. No second render pass.
// How far a drawn rifle looks, or 0. Rigs normally shrink away and stop at
// their own range. Through a sight they stand at full size to the end.
namespace wildlifeView {
float sightReach;
bool hunting(){return sightReach>0&&!surveyView;}
float rigRange(float usual){return hunting()?mx(usual,sightReach):usual;}
float rigSize(float end,float start,float d){return hunting()?1:sm(end,start,d);}
}
namespace bonds {
constexpr int MAX=4096;
float pets[MAX+1][16],*active;
// Slot owner -6 is the local player's temporary riding pose. Its
// support, height and heading come from the pilot, even underwater.
bool ridden(){return active&&active[10]==-6;}
float tails[MAX+1][2];
API(petOffsets) float* petOffsets(){return tails[0];}
int nPets,nItems;
struct Target {U id;int type;float x,y,z;};
Target wild[2048];int nWild;
API(trailTargets) Target* trailTargets(){return wild;}
API(trailCount) int trailCount(){return nWild;}
bool extended=false;
// The sight uses the existing wide wildlife neighbourhood, regardless of
// the unscoped preference. Keep physics and contact distances in metres.
bool wide(){return extended||params[254];}
float detail(){
 if(!params[254]||count-dynamicBase+bodyChip::corners>560000)return detailScale;
 float zoom=mn(25,1.235f/mx(.04f,params[6]));
 return mx(detailScale,zoom*(1+.7f*sm(1,6,zoom)*sm(16,8,zoom)));
}
API(wideWild) void wideWild(int v){extended=v;}
API(revive) void revive(U id);
// T counts from here. A float holds a long game clock in steps of whole
// frames, then whole seconds, and an animal that moves in steps of
// speed * dt stands still. See engineClock in alpine.js.
double clockStart;
// Preserve the layout of trailTargets. One extra pair per live body
// carries the fraction lost in the float world coordinates.
float sizes[2048][2],wildOffset[2048][2];
API(trailOffsets) float* trailOffsets(){return wildOffset[0];}
void trailXY(int i,double x,double y){
 wild[i].x=x;wild[i].y=y;
 wildOffset[i][0]=x-wild[i].x;wildOffset[i][1]=y-wild[i].y;
}
API(trailSizes) float* trailSizes(){return sizes[0];}
U down[128];float returns[128];
void revive(U id){for(int i=0;i<128;i++)if(down[i]==id)returns[i]=0;}
API(clearDefeats) void clearDefeats(){memset(returns,0,sizeof returns);}
double published[2048][9],shared[256][9];
int ids[512],nPub,nShared;
API(poseCount) int poseCount(){return nPub;}
API(poseData) double* poseData(){return published[0];}
API(sharedPoses) double* shareData(){return shared[0];}
API(sharedCount) void sharedCount(int n){
 nShared=n;memset(ids,0,sizeof ids);
 for(int i=0;i<n;i++){
  int s=hash(U(shared[i][0])+65536*U(shared[i][1]))&511;
  while(ids[s])s=(s+1)&511;
  ids[s]=i+1;
 }
}
double* other(U id){
 if(nShared)for(int i=hash(id)&511;ids[i];i=(i+1)&511){
  double *p=shared[ids[i]-1];if(U(p[0])+65536*U(p[1])==id)return p;
 }
 return nullptr;
}
void publish(U id,double x,double y,float yaw,float phase,float flight,float gait,float rest){
 if(nPub>=2048)return;
 double o[]={float(id&65535),float(id>>16),x,y,yaw,phase,flight,gait,rest};
 memcpy(published[nPub++],o,sizeof o);
}
void fell(U id,float until){
 int first=0;for(int i=0;i<128;i++)if(returns[i]<returns[first])first=i;
 down[first]=id;returns[first]=until;
}
// Callers outside the engine use the whole game clock.
API(defeat) void defeat(U id,double until){fell(id,float(until-clockStart));}
void shift(float by){for(auto &t:returns)if(t)t+=by;}
// Permanent world removals are independent of temporary hunt cooldowns.
// Large journals page this cache by territory. Even a malformed replay
// cannot fill the last slot, or make a lookup spin forever.
constexpr U eraseCapacity=65536;
U erased[eraseCapacity],erasedCount;
U eraseSlot(U id){
 U i=hash(id)&(eraseCapacity-1);
 for(U step=1;step<eraseCapacity&&erased[i]&&erased[i]!=id;step++)
  i=(i+step)&(eraseCapacity-1);
 return i;
}
API(eraseAnimal) int eraseAnimal(U id){
 if(!id)return 0;
 U slot=eraseSlot(id);
 if(erased[slot]==id)return 1;
 if(erasedCount>=eraseCapacity/2)return 0;
 erased[slot]=id;erasedCount++;return 1;
}
API(clearErased) void clearErased(){
 if(erasedCount)memset(erased,0,sizeof erased);
 erasedCount=0;
}
API(isErased) int isErased(U id){return id&&erasedCount&&erased[eraseSlot(id)]==id;}
// A place in a herd is filled again after a death. It keeps its identity,
// and its life counts from this day instead of its first one.
struct Birth{U id;int day;};
Birth births[8192];U nBirths;
Birth &birthSlot(U id){U i=hash(id)&8191;while(births[i].id&&births[i].id!=id)i=(i+1)&8191;return births[i];}
API(reborn) int reborn(U id,int day){
 auto &b=birthSlot(id);
 if(!id||!b.id&&nBirths>=6144)return 0;
 nBirths+=!b.id;b={id,day};return 1;
}
API(clearReborn) void clearReborn(){if(nBirths)memset(births,0,sizeof births);nBirths=0;}
const Birth *birthOf(U id){if(!nBirths)return nullptr;auto &b=birthSlot(id);return b.id?&b:nullptr;}
bool unavailable(U id){
 if(isErased(id))return true;
 for(int i=0;i<128;i++)if(down[i]==id&&returns[i]>T)return true;
 return false;
}
struct Item { U id; int type; float x,y,k,a; int start,stop; };
Item items[4096];
// A pet can be ridden but must never enter the adoption / hunting list.
Item local[MAX];int nLocal;
U highlight;
int herdSlot=-1;
API(targetAnimal) void targetAnimal(U id,int slotPlusOne){highlight=id;herdSlot=slotPlusOne-1;}
// A new colour keeps the alpha and the low bits that carry a pattern. Cut
// logs keep a few more, which lay out their bark.
U recolor(U c,U ink){const U keep=c>>24==79?0xff0f0707u:0xff030303u;return (c&keep)|(ink&~keep);}
void tint(int start){
 interaction::add(start,count);
 for(int j=start;j<count;j++){
  U &c=verts[j].c;
  // Preserve alpha and the low bits used to address coat patterns.
  U ink=pack(mix(unpack(c),V{106,245,218},.065f));
  c=recolor(c,ink);
 }
}
// Any animal can wear a coat of one colour. Its own light and dark markings
// stay, and so do bright eyes and dark noses.
void dye(int start,U coat){
 const V want=rgb(coat);
 for(int j=start;j<count;j++){
  U &c=verts[j].c;V q=unpack(c);
  float hi=mx(q.x,mx(q.y,q.z)),lo=mn(q.x,mn(q.y,q.z)),light=(q.x+q.y+q.z)*(1/3.f);
  float keep=mx(sm(46,22,hi),sm(205,235,lo));
  U ink=pack(mix(want*mn(1.3f,.42f+light*.0062f),q,keep));
  c=recolor(c,ink);
 }
}
float itemOffsets[4096][2];
int itemParts[4096][2],itemBands[4096][2]; // What the graphics card draws of an animal.
API(itemOffsets) float* itemCoords(){return itemOffsets[0];}
API(petBuffer) float* buffer(){return pets[0];}
API(itemBuffer) Item* targets(){return items;}
API(itemCount) int itemCount(){return nItems;}
struct Range {int start,stop;};
U key(U n,int type){return hash(n+0x914ab33u*U(type+1))|1u;}
U identity(float *p){return U(p[0])+(U(p[1])<<16);}
// A companion can walk on an upper floor or under the mansion roof.
float ground(float x,float y){
 if(!active)return footing(x,y,terrainZ(x,y)+.6f);
 if(active[14]<0)return active[13];
 int owner=active[10];
 float floor=params[21];
 if(owner>=0){
  float *q=params+26+owner*6;
  floor=elevation(X+q[0],Y+q[1])+q[2];
 }
 return footing(x,y,floor+1.25f);
}
struct Capture {
 int index=-1;
 bool skip=false;
 Capture(U n,int type,float x,float y,float k,float heading){
  if(active)return;
  U id=key(n,type);if(unavailable(id)){skip=true;return;}
  for(int i=0;i<nPets;i++){
   U owner=identity(pets[i]);
   if(!owner)break; // All named pets precede the temporary herd.
   if(owner==id){skip=true;return;}
  }
  if(nItems>=4096||sq(X-x)+sq(Y-y)>120*120)return;
  index=nItems++;items[index]={id,type,x,y,k,heading,count,count};
  itemParts[index][0]=itemParts[index][1]=bodyChip::used;itemBands[index][0]=itemBands[index][1]=bodyChip::bandsUsed;
  itemOffsets[index][0]=modelTail.x;itemOffsets[index][1]=modelTail.y;
 }
 ~Capture(){
  if(index<0)return;
  items[index].stop=count;itemParts[index][1]=bodyChip::used;itemBands[index][1]=bodyChip::bandsUsed;
  if(highlight&&items[index].id==highlight)tint(items[index].start);
 }
};
// Point-in-triangle test in camera space. The software path already has
// a depth image. On GPU, test the selected ray against the scene mesh.
float intersect(int i,float u,float v){
 V a=verts[i].p,b=verts[i+1].p,c=verts[i+2].p;
 float ax=a.x-u*a.z,ay=a.y-v*a.z,bx=b.x-u*b.z,by=b.y-v*b.z,cx=c.x-u*c.z,cy=c.y-v*c.z;
 float wa=bx*cy-by*cx,wb=cx*ay-cy*ax,wc=ax*by-ay*bx;
 if((wa<0||wb<0||wc<0)&&(wa>0||wb>0||wc>0))return 1e9f;
 float sum=wa+wb+wc;
 return ab(sum)<1e-12f?1e9f:(wa*a.z+wb*b.z+wc*c.z)/sum;
}
float pickedDepth;
API(animalDepth) float animalDepth(){return pickedDepth;}
// Reject a whole animal for all 17 rays if its camera-space geometry
// lies to one side of the selection cone. Never use a centre or a
// guessed species radius here. Antlers and extended wings are targets too.
bool inCone(const Item& p,float u,float v,float r){
 int outside=15;
 for(int i=p.start;i<p.stop&&outside;i++){
  V a=verts[i].p;
  outside&=int(a.x<(u-r)*a.z)+2*int(a.x>(u+r)*a.z)+
           4*int(a.y<(v-r)*a.z)+8*int(a.y>(v+r)*a.z);
 }
 return !outside;
}
int aim(float ax,float ay,float tolerance,bool petsAlso){
 const int size=nItems+(petsAlso?nLocal:0);
 if(ax<0||ax>1||ay<0||ay>1||!size)return -1;
 struct Restore{int before=count;~Restore(){count=before;}} restore;
 bool prepared=false;
 int nearby[4096+MAX],n=0;
 // Borrow the triangles of parts the graphics card draws, near the ray only.
 static Range lent[4096];
 const float cx=(ax-.5f)*W/fov,cy=(.5f-ay)*H/fov,wide=tolerance*H/fov+.00001f;
 for(int j=0;j<nItems;j++){
  lent[j].start=count;
  bodyChip::expandNear(itemParts[j][0],itemParts[j][1],cx,cy,wide);bodyChip::expandBands(itemBands[j][0],itemBands[j][1],cx,cy,wide);
  lent[j].stop=count;
 }
 // People can stand in the way.
 for(int i=0;i<bodyChip::used;i++)if(bodyChip::parts[i].skin<0)bodyChip::expandNear(i,i+1,cx,cy,wide);
 bodyChip::expandBands(0,bodyChip::bandsUsed,cx,cy,wide,true);bodyChip::expandWorn(0,kept::worn,cx,cy,wide);
 for(int j=0;j<size;j++){
  const Item &p=j<nItems?items[j]:local[j-nItems];
  if(j<nItems&&lent[j].stop>lent[j].start||inCone(p,cx,cy,wide))nearby[n++]=j;
 }
 if(!n)return -1;
 // Include a little grace around small wings and gaps between legs.
 for(int pass=0;pass<(tolerance>0?17:1);pass++){
  float r=pass?pass<=8?tolerance*.45f:tolerance:0;
  float x=W*ax+cos1(PI*.25f*pass)*r*H,y=H*ay+sin1(PI*.25f*pass)*r*H;
  if(x<0||x>=W||y<0||y>=H)continue;
  float u=(x-W*.5f)/fov,v=(H*.5f-y)/fov,dist=121;
  int found=-1;
  for(int k=0;k<n;k++){
   int j=nearby[k];
   Item &p=j<nItems?items[j]:local[j-nItems];
   for(int i=p.start;i<p.stop;i+=3){
    float hit=intersect(i,u,v);
    if(hit<dist){dist=hit;found=j;}
   }
   if(j<nItems)for(int i=lent[j].start;i<lent[j].stop;i+=3){
    float hit=intersect(i,u,v);
    if(hit<dist){dist=hit;found=j;}
   }
  }
  if(found<0)continue;
  bool blocked=false;
  if(gpu){
   if(batches::live){
    V dir=front+right*u+up*v;
    for(float t=.2f;t<dist-.1f;t+=.24f){
     V p=eye+dir*t;
     if(groundAt(p.x,p.y)>p.z&&!modified(fl(p.x),fl(p.y))){blocked=true;break;}
    }
    if(blocked)continue;
    if(!prepared){batches::pickScene();prepared=true;}
   }
   Item &selected=found<nItems?items[found]:local[found-nItems];
   for(int i=batches::live?batches::dynamicStart:0;i<count;i+=3){
    if(i>=selected.start&&i<selected.stop||found<nItems&&i>=lent[found].start&&i<lent[found].stop)continue;
    if(intersect(i,u,v)<dist-.08f){blocked=true;break;}
   }
  }else{
   float inv=depth[int(y)*W+int(x)];
   blocked=inv>0&&1/inv<dist-.12f;
  }
  if(!blocked){pickedDepth=dist;return found<nItems?found:-2-int(local[found-nItems].a);}
 }
 return -1;
}
API(animalAt) int pick(float ax,float ay,float tolerance){return aim(ax,ay,tolerance,false);}
API(rideAt) int rideAt(float tolerance){return aim(.5f,.5f,tolerance,true);}
bool collared(V &color){
 if(!active||active[10]<=-4||!identity(active)||casts::has(int(active[2])))return false;
 color=rgb(U(active[9])&0xffffff);return true;
}
// Tells the page where the collar hangs, and draws its buckle there. The stud
// is in metres.
void buckle(V p,float top,float stud){
 active[11]=p.x+modelTile.x;active[12]=p.y+modelTile.y;active[13]=p.z;
 active[14]=top;active[15]=1;
 oval(p,{stud,stud,stud},rgb(0xffcc45),6);
}
void band(V start,V end,float radius,float k,float fraction,float taper=0){
 V color;if(!collared(color))return;
 V center=mix(start,end,fraction),dir=norm(end-start);
 // The buckle follows the posed animal's throat, including near-vertical
 // necks. A world-up cross product reverses sides while grazing.
 float length=root(dot(end-start,end-start));
 if(length<.0001f)return;
 V down=norm(cross(axisY,dir));
 float half=mn(length*.22f,mn(radius*.36f,k*.051f));
 float slope=taper*half/length;
 V u=center-dir*half,v=center+dir*half;
 rod(u,v,radius-slope,radius+slope,color*1.34f,12);
 rod(v,v+dir*(half*.18f),(radius+slope)*1.015f,(radius+1.18f*slope)*1.015f,rgb(0xffdd86),12);
 buckle(center+down*radius,mx(start.z,end.z)+.45f*k,mn(.048f,half*.96f/k));
}
void neckBand(V start,V end,float base,float tip,float k,float fraction){
 // Match the two radii used to draw this exact animated neck segment.
 float thickness=1.08f;
 band(start,end,mix(base,tip,fraction)*thickness,k,fraction,(tip-base)*thickness);
}
}
