// A tabletop is flat for the whole body. Limbs past its edge must not sample
// the ground below, which would tip the animal off the boards.
void settleRig(int firstSpawn,float x,float y,float k,float bottom,bool flat=false){
 if(firstSpawn==count)return;
 float r=mn(.8f,mx(.18f,k*.52f)),floor=terrainZ(x,y);
 float base=flat?bottom:footing(x,y,bottom+.24f),air=mx(0,bottom-base);
 bool natural=!flat&&ab(base-floor)<.55f&&!modified(fl(x),fl(y));
 // Use camera-independent terrain in the open. In a cave, on stairs or on a
 // roof, sample the solid interval supporting the body, never the sky.
 if(!natural)floor=base;
 auto support=[&](float u,float v){
  if(flat)return 0.f;
  if(natural)return terrainZ(x+u/chartEast,y+v)-floor;
  float z=footing(x+u/chartEast,y+v,bottom+.38f)-floor;
  return z>.39f?0.f:mx(-k,z);
 };
 float contact=sm(.68f,.04f,air);
 float gx=(support(r,0)-support(-r,0))*contact/(2*r);
 float gy=(support(0,r)-support(0,-r))*contact/(2*r);
 V vertical=projectRay({0,0,1}),east=projectRay({1,0,0}),north=projectRay({0,1,0});
 V pivot=toCam({x,y,bottom})+projectRay(geographic(modelTail));
 // A single lowest point (e.g. an antler) can leave the whole torso
 // suspended. Find the least lift for a small bounded rotation about the
 // mass centre. Use a sparse set of extreme contacts for the fit, then
 // resolve every vertex of the final rigid transform against the ground.
 V bin[16];for(auto &b:bin)b.z=1e7f;
 float lowX=1e7f,highX=-1e7f,lowY=1e7f,highY=-1e7f;
 const int solidEnd=care::rigEnd(firstSpawn);
 for(int j=firstSpawn;j<count;j++){
  V d=verts[j].p-pivot,q={dot(d,east),dot(d,north),dot(d,vertical)};
  verts[j].p=q;
  if(j>=solidEnd)continue;
  lowX=mn(lowX,q.x);highX=mx(highX,q.x);lowY=mn(lowY,q.y);highY=mx(highY,q.y);
  int i=int(sat(.5f+q.x/(2.6f*k))*3.999f)+4*int(sat(.5f+q.y/(2.6f*k))*3.999f);
  if(q.z<bin[i].z)bin[i]=q;
 }
 if(contact>.005f){
  float bx=gx,by=gy,vx=gx,vy=gy;
  float cx=.39f*(highX+lowX),cy=.39f*(highY+lowY),best=1e7f;
  for(auto &q:bin)if(q.z<1e6f)q.z-=support(q.x,q.y);
  for(int n=0;n<12;n++){
   float cost=-1e7f;V arm{};
   for(auto q:bin)if(q.z<1e6f){
    float t=-q.z-vx*(q.x-cx)-vy*(q.y-cy);
    if(t>cost){arm=q;cost=t;}
   }
   if(cost<best){best=cost;gx=vx;gy=vy;}
   float speed=.29f/(mx(.15f,k)*(1+n*.62f));
   vx=bx+mx(-.28f,mn(.28f,vx-bx+(arm.x-cx)*speed));
   vy=by+mx(-.28f,mn(.28f,vy-by+(arm.y-cy)*speed));
  }
  float settle=contact*sm(.38f,1.42f,ab(rollBody));
  gx=mix(bx,gx,settle);gy=mix(by,gy,settle);
 }
 V normal=norm({-gx,-gy,1}),u=norm({1,0,gx}),v=cross(normal,u);
 float lift=-1e8f;
 // Expensive interval queries are bounded per nearby non-terrain body.
 float grid[9][9];
 if(!natural&&contact>0)for(int a=0;a<9;a++)for(int b=0;b<9;b++)grid[a][b]=support((a-4)*.36f*k,(b-4)*.36f*k);
 for(int j=firstSpawn;j<count;j++){
  V d=verts[j].p,q=u*d.x+v*d.y+normal*d.z;
  verts[j].p=pivot+projectRay(q);
  if(j>=solidEnd)continue;
  float z=0;
  if(contact>0){
   if(natural)z=support(q.x,q.y);
   else{
    float a=mx(0,mn(7.999f,4+q.x/(.36f*k))),b=mx(0,mn(7.999f,4+q.y/(.36f*k)));
    int i=int(a),l=int(b);
    z=mix(mix(grid[i][l],grid[i+1][l],a-i),mix(grid[i][l+1],grid[i+1][l+1],a-i),b-l);
   }
  }
  lift=mx(lift,contact*z-q.z);
 }
 lift+=.002f+floor+air-bottom;
 for(int j=firstSpawn;j<count;j++)verts[j].p=verts[j].p+vertical*lift;
 care::settle(firstSpawn,pivot,vertical*lift,[&](V d){
  return projectRay(u*dot(d,east)+v*dot(d,north)+normal*dot(d,vertical));
 });
}
// Whoever stands on a deck leans with it, about the feet. Slot 14 says how far,
// in 1/2048 rad, so no step shows while the deck rocks: below -2, bow up and
// right side up packed as 3 + 2048a + b.
struct Slope{float pitch=0,roll=0;bool aboard=false;};
Slope slope(float code){
 if(code>-3)return {};
 const int n=int(-code)-3;
 return {(n/2048-1024)/2048.f,(n%2048-1024)/2048.f,true};
}
void leanRig(int firstSpawn,float x,float y,float bottom,float a,Slope q){
 const V up=projectRay({0,0,1}),ahead=projectRay({cos1(a),sin1(a),0}),side=projectRay({sin1(a),-cos1(a),0});
 const V pivot=toCam({x,y,bottom})+projectRay(geographic(modelTail));
 const float cp=cos1(q.pitch),sp=sin1(q.pitch),cr=cos1(q.roll),sr=sin1(q.roll);
 const V f=ahead*cp+up*sp,u=up*cp-ahead*sp,r=side*cr+u*sr,t=u*cr-side*sr;
 for(int j=firstSpawn;j<count;j++){
  const V d=verts[j].p-pivot;
  verts[j].p=pivot+f*dot(d,ahead)+r*dot(d,side)+t*dot(d,up);
 }
}
namespace bonds {
void draw(int begin=0,int end=nPets){
 // Emit the closest animals first when a crowd can exhaust the dynamic
 // buffer. Keep slot IDs (including the extra remains slot) stable for AI,
 // selection, multiplayer and coat data. Back-to-front insertion keeps ties stable.
 int head[5]={-1,-1,-1,-1,-1},next[MAX+1];
 bool dense=end-begin>48;
 for(int i=end-1;i>=begin;i--){
  float *p=pets[i];p[15]=0;
  float d=sq(X-p[3])+sq(Y-p[4]);
  int bin=!dense||p[10]==-6||(highlight&&identity(p)==highlight)?0:
          d<49?1:d<256?2:d<1024?3:4;
  next[i]=head[bin];head[bin]=i;
 }
 for(int bin=0;bin<5;bin++)for(int i=head[bin];i>=0;i=next[i]){
  float *p=pets[i];
  if(count>vertexLimit-235000&&p[10]!=-6)continue;
  if(p[10]==-2)continue;
  float x=p[3],y=p[4],a=p[5],k=p[6],phase=p[7];
  bool fallen=p[10]==-5;
  int type=p[2];
  if(!zoo::enabled(type)&&!casts::has(type)&&p[10]!=-6)continue; // a mount was asked for by its rider
  if(sq(X-x)+sq(Y-y)>sq(fallen?mx(155,wildlifeView::hunting()?wildlifeView::reach():0):(wildlifeView::reach()+1)*zoo::stature(k))||(fallen&&h>=210))continue;
  if(fallen&&(!visible({x,y,p[13]+.6f*k},k*3+2)||count>vertexLimit-120000))continue;
  bool spawned=p[10]==-4;
  int firstSpawn=count;
  if(spawned){
   bool aquatic=wildlifeView::water(type);
   float center=p[13]+(aquatic?diveLevel(x,y,k,phase):1.f);
   if(!visible({x,y,center},4*k+2)||unavailable(identity(p)))continue;
  }
  if(!fallen&&p[10]!=-6){
   active=p;
   float z=ground(x,y);
   if(wildlifeView::wing(type))z+=sm(.04f,.86f,p[8])*(1.42f+.14f*sin1(phase*1.7f));
   if(wildlifeView::water(type))z+=cruise(x,y,k,phase);
   active=nullptr;
   if(wildlifeView::distant(identity(p)?identity(p):hash(i),type,{x,y,z},
       {tails[i][0],tails[i][1],0},k,a,sat(-p[11])))continue;
  }
  bool follower=!fallen&&!identity(p)&&p[10]!=-3;
  if(follower){
   float d2=sq(X-x)+sq(Y-y);
   // Conservative group rejection before generating a rig. Large or flying
   // creatures still use their individual, elevation-aware frustum checks.
   if(params[145]!=1&&d2>100&&ab(front.z)<.25f&&ab(right.z)<.01f){
    float dx=x-X,dy=y-Y,side=ab(right.x*dx+right.y*dy);
    float height=ab(elevation(x,y)-Z)+12*k+12;
    if(side>aspect*(front.x*dx+front.y*dy+height*ab(front.z))+height*ab(right.z)+12*k+4)continue;
   }
   float near=(params[144]==2?4:6)*detailScale,far=near*2;
   crowdLOD=d2>far*far||p[10]>=0||count-dynamicBase>515000?2:d2>near*near?1:0;
   if(params[145]==2)crowdLOD=0;
  }else if(dense&&!fallen&&bin>1){
   crowdLOD=bin>=3||count-dynamicBase>500000?2:1;
  }
  // The resident has no collar, owner, adoption ray or combat handle.
  if(p[10]==-3){
   if(!visible({x,y,p[13]+1.1f},casts::has(type)?casts::reach(type)*k:3.4f))continue;
   if(!dense)crowdLOD=sq(X-x)+sq(Y-y)>sq(25*detailScale)?1:0;
   if(sq(X-x)+sq(Y-y)<sq(22)&&Z>14.5f&&visible({x,y,p[13]+.45f},.65f)){
    if(type<27)seen|=1u<<type;else if(!casts::has(type))zoo::logbook[type/32]|=1u<<(type%32);
   }
  }
  LocalRig tile;modelTail={tails[i][0],tails[i][1],0};active=p;
  float coatGround=p[14]<0?p[13]:terrainZ(x,y);
  // Slot 11 uses 2..3 for a dip to drink, 0..1 for ordinary grazing.
  encounter::drinking=encounter::feedingPrey=!fallen&&p[11]>=2;
  strideWeight=p[8];feeding=sat(p[11]-(encounter::drinking?2:0));headTurn=mx(-.25f,mn(.25f,p[12]));
  // Anyone without a collar keeps a pose until a new one would show. The
  // collar tells the page where it hangs, so its wearer is drawn every time.
  const U self=identity(p)?identity(p):hash(0x51c0u+i);
  const bool plain=(fallen||spawned||follower||p[10]==-3)&&!ridden()&&(!highlight||identity(p)!=highlight)&&i!=herdSlot&&p[9]>=0&&!care::reacting(self);
  const float gone=root(sq(X-x)+sq(Y-y)+sq(Z-p[13]));
  const float limbs=fallen?mx(.05f*k,3*ab(p[8])):mx(.3f*k,mx(4*p[8],wildlifeView::wing(type)?k*17*sm(.04f,.86f,p[8]):0));
  // A body someone turns over or lays down is seen at once.
  const Slope deck=p[10]==-3?slope(p[14]):Slope{};
  const U lying=fallen?hash(U(int(32*p[12])))&~7u:deck.aboard?64u:0;
  // What is kept stands upright. The deck of this very frame leans it below,
  // so between two builds it still moves with the ship.
  {notice::Skin skin(self^0x2b900000u,(U(type)*8+crowdLOD+4096u*care::cursor)^lying,toCam({x,y,p[13]})+projectRay(geographic(modelTail)),a,
   plain?notice::wait(limbs,gone):0);
  if(skin.held)skin.place();
  else{
   float time=T;
   // Close first-person views may put the pivot just behind the frustum.
   // Keep the full animal while looking up, then clip individual faces.
   if(ridden())riderBounds=true;
   // Fallen bodies don't wear a collar. Slot 9 instead carries condition
   // (0..1), encoded as -1-condition for an outlined target.
   if(fallen){
    encounter::fatigue=p[9]<0?sat(-1-p[9]):p[9]<=1?p[9]:0;
    completeRig=true;T=0;flail=p[8];strideWeight=p[8]=0;foldBody=mx(.001f,p[11]);rollBody=p[12];feeding=headTurn=0;crowdLOD=sq(X-x)+sq(Y-y)>sq(35*detailScale)?2:0;}
   if(deck.aboard)completeRig=true;
   if(params[254]&&count-dynamicBase<515000){
    float lod2=(sq(X-x)+sq(Y-y))/sq(detail());
    crowdLOD=lod2>33*33?2:lod2>17*17?1:0;
   }
   // Ground idle pets and hatched wildlife. Slot 8 carries their
   // actual gait, including braking and takeoff, independent of the camera.
   float oldLoft=loft,oldRest=resting;
   bool wing=wildlifeView::wing(type);
   if(wing&&!fallen&&!ridden()){
    loft=sm(.04f,.86f,p[8])*(1.42f+.14f*sin1(phase*1.7f));
    resting=sm(.51f,.02f,loft);
   }
   if(!fallen&&!wing&&(beasts::has(type)||casts::has(type)))resting=sat(-p[11]);
   if(casts::has(type))casts::show(type,x,y,a,phase,k);
   else if(type>=27)zoo::show(type,x,y,a,phase,k,0);
   else if(type<10||type==26)beast(type,x,y,a,k,phase,0);
   else if(type==12&&ridden()){
    space({x,y,ground(x,y)},a,k,0);
    beasts::draw({12,x,y,ground(x,y),a,k,phase,root(sq(x-X)+sq(y-Y)),0,sexes::seen(0,12,k),false,true});
   }else if(type==12)dolphin(x,y,a,phase,0);
   else if(type==24){
    space({x,y,ground(x,y)+(ridden()?0:cruise(x,y,1,phase))},a,k,0);
    if(!beasts::draw({24,x,y,ground(x,y),a,k,phase,root(sq(x-X)+sq(y-Y)),0,sexes::seen(0,24,k),false,true}))
     anatomy::swim(24,k,phase,root(sq(x-X)+sq(y-Y)),rgb(0xe55243),rgb(0x7f963f));
   }else if(type==10||type==11||(type>=21&&type<=23)){
    float z=ground(x,y)+(ridden()?0:fallen?.18f:loft+.21f*k);
    float beat=type==11||type==23?17:type==10?5:8;
    migration::wings(x,y,z,a,k,(1-resting)*sin1(T*beat+phase),type,0,phase);
   }else migration::creature(type,x,y,a,k,phase,p[8],0);

   loft=oldLoft;resting=oldRest;
   if(!fallen&&p[9]>=16777216)dye(firstSpawn,U(p[9])&0xffffff);
   if(count>firstSpawn)coat(firstSpawn,type,x,y,coatGround,a,k,identity(p),fallen?0:sat(-p[11]),care::pets[i]);
   if(deck.aboard)completeRig=false;
   if(fallen){
    completeRig=false;p[8]=flail;
    settleRig(firstSpawn,x,y,k,p[13],p[14]==-2);
    if(p[9]<0)tint(firstSpawn);
    encounter::fatigue=0;
    T=time;rollBody=foldBody=flail=0;
   }
  }}
  if(deck.aboard)leanRig(firstSpawn,x,y,p[13],a,deck);
  if(spawned&&count>firstSpawn&&nItems<4096){
   itemOffsets[nItems][0]=tails[i][0];itemOffsets[nItems][1]=tails[i][1];
   items[nItems++]={identity(p),type,x,y,k,a,firstSpawn,count};
  }
  if(p[10]==-1&&count>firstSpawn&&nLocal<MAX&&sq(x-X)+sq(y-Y)<196)
   local[nLocal++]={identity(p),type,x,y,k,float(i),firstSpawn,count};
  if((highlight&&identity(p)==highlight&&(spawned||p[10]==-1))||
     (i==herdSlot&&!identity(p)&&p[10]==-1))tint(firstSpawn);
  encounter::drinking=encounter::feedingPrey=false;
  riderBounds=false;modelTail={};active=nullptr;crowdLOD=0;strideWeight=1;headTurn=feeding=0;
 }
}
}
