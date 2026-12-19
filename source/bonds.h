// Vertex spans refer to the last displayed frame, so a moving animal can
// be selected even if it has since changed direction. No second render pass.
namespace bonds {
constexpr int MAX=4096;
float pets[MAX][16],*active;
float tails[MAX][2];
API(petOffsets) float* petOffsets(){return tails[0];}
U eggs[8192];
int nPets,nItems;
struct Target {U id;int type;float x,y,z;};
Target wild[2048];int nWild;
API(trailTargets) Target* trailTargets(){return wild;}
API(trailCount) int trailCount(){return nWild;}
bool extended=false;
API(wideWild) void wideWild(int v){extended=v;}
API(revive) void revive(U id);
float sizes[2048][2];
API(trailSizes) float* trailSizes(){return sizes[0];}
U down[128];float returns[128];
void revive(U id){for(int i=0;i<128;i++)if(down[i]==id)returns[i]=0;}
API(clearDefeats) void clearDefeats(){memset(returns,0,sizeof returns);}
float published[2048][9],shared[256][9];
int ids[512],nPub,nShared;
API(poseCount) int poseCount(){return nPub;}
API(poseData) float* poseData(){return published[0];}
API(sharedPoses) float* shareData(){return shared[0];}
API(sharedCount) void sharedCount(int n){
 nShared=n;memset(ids,0,sizeof ids);
 for(int i=0;i<n;i++){
  int s=hash(U(shared[i][0])+65536*U(shared[i][1]))&511;
  while(ids[s])s=(s+1)&511;
  ids[s]=i+1;
 }
}
float* other(U id){
 if(nShared)for(int i=hash(id)&511;ids[i];i=(i+1)&511){
  float *p=shared[ids[i]-1];if(U(p[0])+65536*U(p[1])==id)return p;
 }
 return nullptr;
}
void publish(U id,float x,float y,float yaw,float phase,float flight,float gait,float rest){
 if(nPub>=2048)return;
 float o[]={float(id&65535),float(id>>16),x,y,yaw,phase,flight,gait,rest};
 memcpy(published[nPub++],o,sizeof o);
}
API(defeat) void defeat(U id,float until){
 int first=0;for(int i=0;i<128;i++)if(returns[i]<returns[first])first=i;
 down[first]=id;returns[first]=until;
}
// Permanent world removals are independent of temporary hunt cooldowns.
// There are fewer than 8192 journal edits, so this table stays below 50%.
U erased[16384];
int eraseSlot(U id){
 int i=hash(id)&16383;
 while(erased[i]&&erased[i]!=id)i=(i+1)&16383;
 return i;
}
API(eraseAnimal) void eraseAnimal(U id){if(id)erased[eraseSlot(id)]=id;}
API(clearErased) void clearErased(){memset(erased,0,sizeof erased);}
bool unavailable(U id){
 if(id&&erased[eraseSlot(id)])return true;
 for(int i=0;i<128;i++)if(down[i]==id&&returns[i]>T)return true;
 return false;
}
struct Item { U id; int type; float x,y,k,a; int start,stop; };
Item items[4096];
API(petBuffer) float* buffer(){return pets[0];}
API(eggBuffer) U* collected(){return eggs;}
API(itemBuffer) Item* targets(){return items;}
API(itemCount) int itemCount(){return nItems;}
U key(U n,int type){return hash(n+0x914ab33u*U(type+1))|1u;}
U identity(float *p){return U(p[0])+(U(p[1])<<16);}
// A companion can walk on an upper floor or under the mansion roof.
float ground(float x,float y){
 if(!active)return modified(fl(x),fl(y))?footing(x,y,terrainZ(x,y)+.6f):elevation(x,y);
 if(active[14]==-1)return active[13];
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
 }
 ~Capture(){if(index>=0)items[index].stop=count;}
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
API(animalAt) int pick(float ax,float ay,float tolerance){
 if(ax<0||ax>1||ay<0||ay>1||!nItems)return -1;
 struct Restore{int before=count;~Restore(){count=before;}} restore;
 bool prepared=false;
 // Include a little grace around small wings and gaps between legs.
 for(int pass=0;pass<(tolerance>0?17:1);pass++){
  float r=pass?pass<=8?tolerance*.45f:tolerance:0;
  float x=W*ax+cos1(PI*.25f*pass)*r*H,y=H*ay+sin1(PI*.25f*pass)*r*H;
  if(x<0||x>=W||y<0||y>=H)continue;
  float u=(x-W*.5f)/fov,v=(H*.5f-y)/fov,dist=121;
  int found=-1;
  for(int j=0;j<nItems;j++){
   Item &p=items[j];
   for(int i=p.start;i<p.stop;i+=3){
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
   for(int i=batches::live?batches::dynamicStart:0;i<count;i+=3){
    if(i>=items[found].start&&i<items[found].stop)continue;
    if(intersect(i,u,v)<dist-.08f){blocked=true;break;}
   }
  }else{
   float inv=depth[int(y)*W+int(x)];
   blocked=inv>0&&1/inv<dist-.12f;
  }
  if(!blocked){pickedDepth=dist;return found;}
 }
 return -1;
}
void band(V start,V end,float radius,float k,float fraction){
 if(!active||active[10]<=-4||!identity(active))return;
 V center=mix(start,end,fraction),dir=norm(end-start);
 V side=norm(cross(dir,ab(dir.z)>.9f?V{1,0,0}:V{0,0,1}));
 V down=cross(dir,side);if(down.z>0)down=down*(-1);
 float half=mn(.12f,mx(.016f,k*.057f));
 V color=rgb(U(active[9]));
 V u=center-dir*half,v=center+dir*half;
 rod(u,v,radius,radius,color*1.34f,12);
 rod(v,v+dir*(half*.18f),radius*1.015f,radius*1.015f,rgb(0xffdd86),12);
 V buckle=center+down*radius;
 active[11]=buckle.x+modelTile.x;active[12]=buckle.y+modelTile.y;active[13]=buckle.z;
 active[14]=mx(start.z,end.z)+.45f*k;
 active[15]=1;
 oval(buckle,{.066f,.066f,.066f},rgb(0xffcc45),6);
}
}
