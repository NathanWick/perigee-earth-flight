float angleOf(float y,float x);
namespace shelters {void draw(int,float,float,U,float);}
namespace stand {V bark(int kind,float ht,U id,float dead,bool burnt);}
namespace grove {
// Populated by visible local territories. Reuse the same cut journal,
// stump and swept axe contact as the procedural forest.
struct NestTree{Fir p;U id;float time,cx,cy;int type;};
NestTree perches[128];
void perchAt(float x,float y,U id,float cx,float cy,int type){
 if(sq(x-X)+sq(y-Y)>144)return;
 U slot=hash(id)&127;
 for(int j=0;j<6;j++){
  auto &p=perches[(slot+j)&127];
  if(!p.p.h||p.id==id||ab(T-p.time)>1){p={{x,y,3.16f},id,T,cx,cy,type};return;}
 }
}
// Query the actual forest cache. Return the nearest trunk within reach,
// scoring the view direction but ignoring the pitch of the camera.
// Filter a landing candidate against actual trunk footprints, including
// the two seasonal trees. No terrain edits or effects during probes.
bool hullOverlap(float dx,float dy,float sy,float cy,float pad){
 float r=dx*cy-dy*sy,t=dx*sy+dy*cy;
 return sq(r/(2.6f+pad))+sq((t-.25f)/(6.f+pad))<1||
        sq(r/(8.1f+pad))+sq((t+2.12f)/(2.81f+pad))<1;
}
API(treeSpan) int treeSpan(float x,float y,float yaw){
 float sy=sin1(yaw),cy=cos1(yaw);
 auto obstruct=[&](Fir p){
  float dx=p.x-x,dy=p.y-y;
  if(dx*dx+dy*dy>84||gone(p.x,p.y))return false;
  if(!hullOverlap(dx,dy,sy,cy,.6f))return false;
  contactCell[0]=fl(p.x);contactCell[1]=fl(p.y);contactCell[3]=-3;
  return true;
 };
 return woodland::every(x,y,10,[&](Fir p,U){return obstruct(p);});
}
// Every standing tree within five metres that is not behind a wall.
template<class Visit> void treesAbout(float x,float y,float feet,Visit visit){
 auto check=[&](Fir p,U id){
  float u=p.x-x,v=p.y-y;
  // A giant is as near as its bark.
  if(u*u+v*v>sq(5+(giant(p.h)?sequoia::foot(p.x,p.y,p.h):0))||gone(p.x,p.y))return;
  float z=terrainZ(p.x,p.y);
  if(ab(feet-z)>2.4f)return;
  auto biome=habitat(p.x,p.y);
  if(p.h>4&&biome.kind==1&&biome.w>rand1(id+72))return;
  for(int i=1;i<6;i++){
   float a=x+u*(i/6.f),b=y+v*(i/6.f);
   if(modified(fl(a),fl(b))&&elevation(a,b)>feet+.8f)return;
  }
  visit(p,id,z);
 };
 for(auto &t:perches)if(t.p.h&&ab(T-t.time)<1&&!woodland::blocked(t.p))check(t.p,t.id);
 woodland::every(x,y,5,[&](Fir p,U id){check(p,id);return false;});
}
// The tree nearest to a place in some direction. The crosshair does not ask
// here, see woodNear.
API(findTree) int findTree(float x,float y,float angle,float feet){
 float best=1e6f;
 treesAbout(x,y,feet,[&](Fir p,U id,float){
  float u=p.x-x,v=p.y-y,d=root(u*u+v*v),f=(u*sin1(angle)+v*cos1(angle))/mx(.01f,d);
  float score=d+(1-f)*7+(d>3.2f&&f<.94f?1.6f:0);
  if(score>=best)return;
  best=score;params[162]=p.x;params[163]=p.y;params[164]=p.h;params[165]=id&65535;
  params[166]=id>>16;params[167]=f;params[168]=d;
 });
 return best<1e5f;
}
void timber(V a,V b,float r,U bark=0x673822,float roll=0,int sides=16,bool rings=true){
 // Use the same rim for bark and end grain. Separate cones used to
 // leave holes and an inside-out sliver around the lower end of posts.
 V u=norm(b-a),side=norm(cross(u,ab(u.z)>.92f?V{0,1,0}:V{0,0,1})),up=cross(u,side);
 if(roll){
  side=side*cos1(roll)+up*sin1(roll);
  up=cross(u,side);
 }
 // Cached world geometry keeps both sides within its movement
 // margin. A loose log can discard its hidden end and back facets.
 V camera=(eye-modelTile)+(cameraTail-modelTail);
 float along=dot(camera-a,u),end=dot(camera-b,u);
 bool capA=shadowPass?dot(sun,u)<0:along<=guard;
 bool capB=shadowPass?dot(sun,u)>=0:end>=-guard;
 // All concentric end-grain facets share one flat normal per end.
 // Shade each band once and project each rim point once per sector.
 constexpr float ring[]={1,.90f,.68f,.57f,.31f,0};
 constexpr U grain[]={0x854725,0xefbc76,0xb56a38,0xf6c77f,0xd78c49};
 U caps[2][5];
 bool disk=rings&&!bend&&!shadowPass;
 if(disk)for(int j=0;j<2;j++){
  if(j?!capB:!capA)continue;
  float k=sat(.2f+(j?1:-1)*(.78f*dot(u,sun)+.18f*u.z));
  for(int k0=0;k0<5;k0++)caps[j][k0]=tint(ages::worn(rgb(grain[k0])),k);
 }
 V last=side*r;
 const float span=root(dot(b-a,b-a));
 for(int i=1;i<=sides;i++){
  float theta=TAU*(i%sides)/sides;
  V next=(side*cos1(theta)+up*sin1(theta))*r;
  // Cylindrical shading keeps the crown legible even against a wall
  // of matching logs in diffuse, overcast light.
  V outward=(last+next)*(.5f/r);
  V tint=ages::worn(rgb(bark))*(.89f+.19f*outward.z+.11f*rand1(i*107+bark));
  if(shadowPass||dot(camera-a-last,outward)>=-guard){
   int from=count;surface(a+last,a+next,b+last,tint);stand::wrap(from,bark,i,sides,span,false);
   from=count;surface(b+last,a+next,b+next,tint);stand::wrap(from,bark,i,sides,span,true);
  }
  for(int j=0;j<2;j++){
   if(j?!capB:!capA)continue;
   V end=j?b:a,outer=j?last:next,inner=j?next:last;
   if(shadowPass||!rings){surface(end,end+outer,end+inner,ages::worn(rgb(0xdb9a58)));continue;}
   if(disk){
    V l=modelCam(end+outer),q=modelCam(end+inner);
    for(int k=0;k<5;k++){
     U ink=caps[j][k];
     V m=modelCam(end+outer*ring[k+1]);
     tri(l,q,m,ink,ink,ink);
     if(k<4){
      V n=modelCam(end+inner*ring[k+1]);
      tri(m,q,n,ink,ink,ink);
      l=m;q=n;
     }
    }
    continue;
   }
   for(int k=0;k<5;k++){
    V l=end+outer*ring[k],q=end+inner*ring[k],m=end+outer*ring[k+1];
    surface(l,q,m,ages::worn(rgb(grain[k])));
    if(k<4)surface(m,q,end+inner*ring[k+1],ages::worn(rgb(grain[k])));
   }
  }
  last=next;
 }
}
float stopAngle(V rootPoint,V axis,float radius,float span,float crown=0){
 // Find the first trunk contact along the slope, including uphill ridges.
 float slope=-1.4f;
 for(int j=2;j<=36;j++){
  float f=j/36.f,r=span*f;
  float clearance=mn(radius,.25f)+crown*sm(.14f,.62f,f)*sm(1.12f,.78f,f);
  V p=rootPoint+axis*r;
  slope=mx(slope,(terrainZ(p.x,p.y)+clearance-rootPoint.z)/r);
 }
 float stop=PI*.5f-1.045f*slope/(1+.28f*slope*slope);
 stop=mx(.39f,mn(2.51f,stop));
 return stop;
}
// How thick the trunk of a felled tree lies there, halfway along.
float logRadius(float x,float y,float ht){return redwood(ht)?.62f:giant(ht)?.72f*sequoia::foot(x,y,ht):ht*.022f;}
API(giantRadius) float giantRadius(float x,float y,float ht){return giant(ht)?logRadius(x,y,ht):0;}
API(fallStop) float fallStop(float x,float y,float ht,float cut,float angle){
 return stopAngle({x,y,terrainZ(x,y)+cut},{cos1(angle),sin1(angle),0},giant(ht)?logRadius(x,y,ht):ht*.022f,mx(.2f,ht-cut),.11f*ht);
}
void treeAction(float *guest=nullptr){
 if(!params[188]||h>(giant(params[185])?900:50))return;
 float kerf=atHeight(params[183],params[184]);if(params[185]<=kerf)return;
 float x=params[183],y=params[184],ht=params[185],z=shadowPass?terrainZ(x,y):groundAt(x,y),t=params[187];
 if(sq(x-X)+sq(y-Y)>sq(giant(ht)?1600:100))return;
 U id=U(params[186])+(U(params[169])<<16);
 bool falling=params[188]==2;
 V axis={cos1(params[189]),sin1(params[189]),0},side={axis.y,-axis.x,0};
 V rootPoint={x,y,z+kerf};
 float radius=logRadius(x,y,ht),impact=fallSeconds(ht),span=mx(.2f,ht-kerf);
 float stop=falling?stopAngle(rootPoint,axis,radius,span,params[190]?0:.11f*ht):0;
 if(!falling||t<impact){
  float q=sat(t/impact);
  // It hangs on its hinge for a moment, then gathers speed all the way down.
  float angle=falling?stop*q*(.07f+q*(.30f+.63f*q)):.028f*sin1(30*t)*sq(1-sat(t/.6f));
  sine=sin1(angle);cosine=cos1(angle);pivot=rootPoint;dir=axis;
  severed=falling;bend=true;
  // Keep the same nest, fork and leaves during both the shake and fall.
  bool drawn=false;
  if(ht<4)for(auto &p:perches){
   if(!p.p.h||p.id!=id||ab(p.p.x-x)+ab(p.p.y-y)>.05f)continue;
   shelters::draw(p.type,p.cx,p.cy,id,1);drawn=true;break;
  }
  if(!drawn)pineModel(x,y,ht,id,terrainZ(x,y));
  bend=severed=false;
 }
 if(shadowPass)return;
 LocalRig tile;
 space(rootPoint,0,1,0);
 rootPoint=rootPoint-modelTile;
 if(t<.59f)for(int i=0;i<12;i++){
  V p=rootPoint-axis*(radius+t*(.5f+rand1(i+5)*2))+side*((rand1(i+2)-.5f)*t*5);
  p.z+=t*(1+rand1(i+30)*2.5f)-4.91f*t*t;
  if(p.z>z)rod(p,p+side*.068f,.023f,.007f,rgb(0xf2b66e),3);
 }
 if(!falling||t<impact)return;
 float a=t-impact,r=mn(.25f,radius);
 if(r<=.001f)return;
 int n=int(params[190]);float len=span/mx(1,n);
 V landed=axis*sin1(stop)+V{0,0,cos1(stop)};
 for(int i=0;i<n;i++){
  float k=sm(0,.57f,a);
  V c=rootPoint+landed*((i+.5f)*len)+axis*(.25f*k*i)+side*(k*(rand1(i+6)-.5f)*2);
  float ground=terrainZ(c.x+modelTile.x,c.y+modelTile.y)+r;
  c.z=mix(c.z,ground,k)+.31f*ab(sin1(10*a))*sq(1-sat(a/1.22f));
  V v=norm(mix(landed,axis,k)+side*((rand1(i+14)-.5f)*k*.57f));
  V b=c-v*(len*.467f),e=c+v*(len*.467f);
  b.z+=k*(terrainZ(b.x+modelTile.x,b.y+modelTile.y)+r-ground);e.z+=k*(terrainZ(e.x+modelTile.x,e.y+modelTile.y)+r-ground);
  if(a<1.22f)timber(b,e,r,logBark(x,y,ht,params[186],params[169]));
 }
}
// Positions are computed once at felling, using the same terrain stop
// angle and random offsets as the last sample of the bounce.
float loot[128][9];int lootCount;
API(lootBuffer) float* lootBuffer(){return loot[0];}
API(lootSize) void lootSize(int n){lootCount=mn(128,n);}
API(splitPose) void splitPose(float x,float y,float ht,float angle,int n){
 float kerf=atHeight(x,y),r=mn(.25f,ht*.022f),span=mx(.2f,ht-kerf),len=span/mx(1,n);
 V axis={cos1(angle),sin1(angle),0},side={axis.y,-axis.x,0},base={x,y,groundAt(x,y)+kerf};
 float f=sin1(stopAngle(base,axis,ht*.022f,span));
 for(int i=0;i<n&&i<128;i++){
  V c=base+axis*(f*(i+.5f)*len+.25f*i)+side*(2*rand1(i+6)-1);
  V v=norm(axis+side*((rand1(i+14)-.5f)*.57f))*(len*.467f);
  V b=c-v,e=c+v;
  float *p=loot[i];p[0]=b.x;p[1]=b.y;p[2]=terrainZ(b.x,b.y)+r;
  p[3]=e.x;p[4]=e.y;p[5]=terrainZ(e.x,e.y)+r;p[6]=r;p[7]=p[8]=0;
 }
}
void drawLoot(){
 if(h>55||shadowPass)return;
 for(int i=0;i<lootCount;i++){
  float *p=loot[i];V b={p[0],p[1],p[2]},e={p[3],p[4],p[5]};
  float r=p[6],u=p[7],len=root(dot(e-b,e-b));int kind=int(p[8]);
  if(!visible((b+e)*.5f,len+1)&&u<=0)continue;
  LocalRig tile;
  space(b,0,1,root(sq(b.x-X)+sq(b.y-Y)));
  b=b-modelTile;e=e-modelTile;
  if(len<.001f){b.x-=r;e.x+=r;len=2*r;}
  if(u<0){
   float bounce=.34f*ab(sin1(PI*2*u))*(-u);
   b.z+=bounce;e.z+=bounce;u=0;
  }
  if(u>0){
   float pull=sm(0,.78f,u),pack=sm(.69f,1,u),shrink=sm(0,.54f,u);
   float depth=1.24f-.33f*pack;
   V grip=(eye-modelTile)+cameraTail+front*depth+right*(mn(.91f,aspect)*depth*(.37f+.17f*pack))
         -up*(viewScale*depth*(.34f+1.55f*pack));

   V mid=mix((b+e)*.5f,grip,pull);
   mid.z+=sin1(PI*mn(1,u/.78f))*mn(.76f,.31f+.085f*len);
   V arm=right*(mn(.31f,aspect*.53f)*depth)+up*.071f+front*.036f;
   // Turn a solid section at a constant aspect ratio, even if its
   // original axis happens to point back along the forearm.
   V start=(e-b)*.5f;
   float from=root(dot(start,start)),to=root(dot(arm,arm));
   V turn=mix(start*(1/from),arm*(1/to),pull);
   if(dot(start,arm)<-.8f*from*to)turn=turn+up*(sin1(PI*pull)*.65f);
   // Shrink before passing the near plane. A full-size end cap
   // used to fill the frame and flash as it crossed the camera.
   V half=norm(turn)*mix(from,mn(from,to),shrink);
   b=mid-half;e=mid+half;
   r=mix(r,mn(r,.083f),shrink);
  }
  if(kind<=0){
   if(p[7]==0&&len<1.1f&&!shadowPass){
    V mid=(b+e)*.5f;
    contact(mid.x+modelTile.x,mid.y+modelTile.y,.391f,.264f,root(sq(mid.x)+sq(mid.y)),mid.z-r,rgb(0x373b24));
   }
   int start=count;
   timber(b,e,r,kind<0?U(-kind):0x673822);
   // Ease out of ground shadow reception as timber approaches the
   // hand. Day/night ambient and nearby torchlight still apply.
   if(u>0&&gpu){
    U tag=U(155+34*(1-sm(.05f,.63f,u)))<<24;
    for(int i=start;i<count;i++)verts[i].c=(verts[i].c&0xffffff)|tag;
   }
  }
  else{
   V c=(b+e)*.5f,stone=kind==1?rgb(0xfe9652):kind==2?rgb(0xc5d8ef):rgb(0x7cf6dd);
   oval(c,{r,r*.89f,r*.81f},stone*.65f,6);
   for(int j=0;j<4;j++){
    V dir={cos1(j*2.4f)*r,sin1(j*2.4f)*r,r*(j%2?.66f:1.24f)};
    rod(c,c+dir,r*.56f,.01f,stone*(.93f+.19f*j),5);
   }
  }
 }
}
// A settled stem has one transform for bark, branches, crown and shadows.
// Client supplies nearby pieces only. Rows also describe posts and sills.
constexpr int maxStems=2048;
float stems[maxStems][16],fractions[maxStems][4];int stemCount;
U woodStamp,woodOverlay;
API(stemCapacity) int stemCapacity(){return maxStems;}
// Broad phase for vegetation footprints. Never walk every player-made
// piece for every site in an entire forest. Hash collisions only add tests.
B occupied[128*128];
// One bit per block of 64 submitted stems. Nearby wildlife can skip
// unrelated construction and still see felled trees before they are cut.
U obstacles[128*128];
int bucket(int x,int y){return (x&127)+128*(y&127);}
// Residuals are for rendering only. Keep the original coordinates for
// physics, grass clearance, shadows, saves and legacy clients.
API(stemFractions) float* stemFractions(){return fractions[0];}
// World day each piece was made, or -1 for one that is not part of the world
// yet, and a number that varies its weathering.
float built[maxStems][2];
API(stemDays) float* stemDays(){return built[0];}
API(stemData) float* stemData(){return stems[0];}
int selectedPart=-1;
API(targetWood) void targetWood(int part){selectedPart=part;}
API(stemSize) void stemSize(int n,int changed){
 int next=mn(maxStems,mx(0,n));
 if(!changed&&next==stemCount)return;
 stemCount=next;
 // Motion is local to the timber and its shadow. Terrain, underground
 // columns and distant forests keep their own independent revision.
 ++woodStamp;stored=false;
 // Invalidate cached trees and their shadows only for settled geometry.
 // Compare them in order. Pieces come and go in the middle of the list, so
 // whatever lies between an equal start and an equal end is what changed.
 struct Settled {U key;float x,y,r;};
 static Settled lying[2][maxStems];
 static int lies,side;
 Settled *was=lying[side],*now=lying[side^1];
 int rests=0;
 memset(occupied,0,sizeof occupied);memset(obstacles,0,sizeof obstacles);
 for(int j=0;j<next;j++){
  auto p=stems[j];if(p[8]>4&&p[8]!=6)continue;
  if(p[8]==4&&p[15]>=0){
   U stamp=0;
   for(int k=0;k<=6;k++)stamp=hash(stamp^__builtin_bit_cast(U,p[k]));
   stamp=hash(stamp^__builtin_bit_cast(U,p[12]));
   // Its shadow on the plants reaches to the edge of an 8 m page.
   now[rests++]={stamp,(p[0]+p[3])*.5f,(p[1]+p[4])*.5f,.5f*mx(ab(p[3]-p[0]),ab(p[4]-p[1]))+p[6]+ab(p[12])+14};
  }
  float w=p[6]+ab(p[12])+6.f;
  int l=fl((mn(p[0],p[3])-w)*.125f),r=fl((mx(p[0],p[3])+w)*.125f);
  int b=fl((mn(p[1],p[4])-w)*.125f),t=fl((mx(p[1],p[4])+w)*.125f);
  for(int y=b;y<=t&&y-b<128;y++)for(int x=l;x<=r&&x-l<128;x++){
   int k=bucket(x,y);
   obstacles[k]|=1u<<(j/64);
   if(p[8]==4)occupied[k]=1;
  }
 }
 int from=0,a=lies,b=rests;
 while(from<a&&from<b&&was[from].key==now[from].key)from++;
 while(a>from&&b>from&&was[a-1].key==now[b-1].key)a--,b--;
 if(a>from||b>from){
  const U before=treeStamp;
  if(a-from+b-from>24)++treeStamp;
  else{
   for(int k=from;k<a;k++)touch(was[k].x,was[k].y,was[k].r);
   for(int k=from;k<b;k++)touch(now[k].x,now[k].y,now[k].r);
  }
  woodOverlay+=treeStamp-before;
 }
 lies=rests;side^=1;
}
// A hewn plank with sapwood edges, growth lines and two rope lashings.
void deckPlank(V a,V b,bool preview,bool linked){
 // drawStems supplies local endpoints, including sub-metre residuals.
 V along=norm(b-a),side={-along.y,along.x,0},up={0,0,1};
 float length=root(dot(b-a,b-a));
 auto at=[&](float f,float y,float z){return mix(a,b,f)+side*y+up*z;};
 auto quad=[](V a,V b,V c,V d,V col){surface(a,b,c,col);surface(a,c,d,col);};
 V sap=ages::worn(rgb(0xd49a59)),bark=ages::worn(rgb(0x693a21)),top=preview?rgb(0xdeb679):ages::worn(rgb(0xc58a49));
 V rim=preview?rgb(linked?0xffcc66:0x60e6ca):sap;
 for(int i=-1;i<=1;i+=2){
  float u=i*.36f,v=i*.316f;
  quad(at(0,u,-.119f),at(1,u,-.119f),at(1,u,.074f),at(0,u,.074f),bark);
  quad(at(0,u,.074f),at(1,u,.074f),at(1,v,.12f),at(0,v,.12f),rim);
  float f=i<0?0:1;
  quad(at(f,-.36f,-.119f),at(f,.36f,-.119f),at(f,.36f,.076f),at(f,-.36f,.076f),sap);
  quad(at(f,-.36f,.076f),at(f,.36f,.076f),at(f,.316f,.12f),at(f,-.316f,.12f),rim);
 }
 quad(at(0,.36f,-.119f),at(1,.36f,-.119f),at(1,-.36f,-.119f),at(0,-.36f,-.119f),bark);
 for(int i=0;i<6;i++){
  float y=-.316f+.632f*i/6;
  quad(at(0,y,.12f),at(1,y,.12f),at(1,y+.632f/6,.12f),at(0,y+.632f/6,.12f),top*(.91f+.14f*rand1(i+54)));
  if(!shadowPass){
   y+=.025f+.046f*rand1(i+14);
   float t=.32f*rand1(i+42);
   surface(at(t,y,.121f),at(t+.62f,y+.015f,.121f),at(t+.18f,y+.013f,.121f),top*.71f);
  }
 }
 if(!shadowPass)for(int k=0;k<2;k++){
  float f=k?.81f:.19f;
  for(int j=-1;j<=1;j++){
   float t=f+.036f*j/mx(.4f,length);
   rod(at(t,-.374f,.135f),at(t,.374f,.135f),.022f,.022f,j==0?rgb(0x654531):rgb(0xe1bd86),6);
  }
  for(int j=-1;j<=1;j+=2)
   rod(at(f,j*.362f,.14f),at(f,j*.362f,-.107f),.051f,.051f,rgb(0xb3925d),5);
 }
}
// Board faces and turned stock share the harvested bark family.
V heartwood(U bark){
 return ages::worn(rgb(bark==0xcac6aa?0xe6c28b:bark==0x693c25?0xb46642:bark==0x755137?0xb98a58:0xd69a54));
}
// The two ends of a sawn spindle retain their original stations along
// the lathe bed. A crosscut clips the profile instead of stretching it.
void turnedWood(V a,V b,float *p,float len){
 V u=norm(b-a),side=norm(cross(u,ab(u.z)>.92f?V{0,1,0}:V{0,0,1})),up=cross(u,side);
 V wood=heartwood(U(p[7]));
 float r=p[6],lo=p[10],length=p[11],hi=lo+len;
 constexpr float stops[]={0,.07f,.085f,.10f,.115f,.135f,.15f,.20f,.80f,.85f,.865f,.885f,.90f,.915f,.93f,1};
 constexpr float radius[]={1,1,.8f,.8f,1,1,.92f,.78f,.78f,.92f,1,1,.8f,.8f,1,1};
 for(int i=1;i<16;i++){
  float s=stops[i-1]*length,t=stops[i]*length;
  float x=mx(lo,s),y=mn(hi,i==15?hi:t);
  if(y<=x)continue;
  auto size=[&](float v){return r*(radius[i-1]+(radius[i]-radius[i-1])*(v-s)/(t-s));};
  V start=a+u*(x-lo),end=a+u*(y-lo);
  float w=size(x),h=size(y);
  bool groove=i==3||i==13;
  rod(start,end,w,h,wood*(groove?.55f:i==5||i==11?1.13f:1.f),12,true);
  if(shadowPass)continue;
  for(int j=0;j<2;j++){
   if(j?y<hi:x>lo)continue;
   V center=j?b:a,last=side*(j?h:w);
   for(int k=1;k<=12;k++){
    float theta=TAU*(k%12)/12;
    V next=(side*cos1(theta)+up*sin1(theta))*(j?h:w);
    surface(center,center+(j?last:next),center+(j?next:last),wood*1.16f);
    last=next;
   }
  }
 }
}
// Width and thickness rotate with the board, even for a vertical wall.
void sawnBoard(V a,V b,float *p){
 V side={p[9],p[10],p[11]},up=norm(cross(b-a,side));
 float w=p[6],t=p[12];
 // Slot 13 encodes two signed 15-degree miter angles (see joinery.js).
 int code=p[13]>=10&&p[13]<=58?int(p[13])-10:-1;
 auto slope=[](int k){constexpr float angles[]={-1,-.57735027f,-.26794919f,0,.26794919f,.57735027f,1};return angles[k+3];};
 float left=code<0?0:slope(code/7-3),right=code<0?0:slope(code%7-3);
 V dir=norm(b-a);
 auto at=[&](float f,float y,float z){
  return mix(a+dir*(w*ab(left)+y*left),b-dir*(w*ab(right)+y*right),f)+side*y+up*z;
 };
 auto quad=[](V a,V b,V c,V d,V col){surface(a,b,c,col);surface(a,c,d,col);};
 V face=heartwood(U(p[7])),end=face*1.16f,edge=face*.68f;
 for(int i=-1;i<=1;i+=2){
  float f=i<0?0:1;
  quad(at(f,-w,-t),at(f,i*w,-i*t),at(f,w,t),at(f,-i*w,i*t),end);
  quad(at(0,i*w,-i*t),at(0,i*w,i*t),at(1,i*w,i*t),at(1,i*w,-i*t),edge);
  for(int j=0;j<4;j++){
   float y=(j-2)*.5f*w;
   quad(at(0,i*y,i*t),at(1,i*y,i*t),at(1,i*(y+w*.5f),i*t),at(0,i*(y+w*.5f),i*t),face*(.89f+.16f*rand1(j+21)));
  }
  if(!shadowPass){
   surface(at(.08f,-.66f*w,i*(t+.002f)),at(.86f,-.6f*w,i*(t+.002f)),at(.28f,-.55f*w,i*(t+.002f)),edge);
   auto band=[&](float f,V col,bool follow=false){
    float h=i*(t+.006f),y=i*(w+.006f);
    // Grip bands follow the actual bevel. The axe marker stays square.
    if(follow&&code>=0){
     rod(at(f,-w,h),at(f,w,h),.014f,.014f,col,5);
     V edge=side*(y-i*w);
     rod(at(f,i*w,-t)+edge,at(f,i*w,t)+edge,.014f,.014f,col,5);
     return;
    }
    V q=mix(a,b,f);
    rod(q-side*w+up*h,q+side*w+up*h,.014f,.014f,col,5);
    rod(q+side*y-up*t,q+side*y+up*t,.014f,.014f,col,5);
   };
   if(p[14]>0&&p[14]<1)band(p[14],rgb(0xffcf52));
   if(p[8]==5||p[15]==2){
    V tint=rgb(p[15]==1?0xffbd55:0x79cbb7);
    band(.025f,tint,true);band(.975f,tint,true);
   }
  }
 }
}
void drawStems(){
 if(!stemCount||h>320)return;
 const float damp=ages::shown()?1-dryland(X,Y):0;
 for(int j=0;j<stemCount&&count<CAP-6500;j++){
  auto p=stems[j];V a={p[0],p[1],p[2]},b={p[3],p[4],p[5]};
  float r=p[6],d=root(sq(X-a.x)+sq(Y-a.y));
  int stage=int(p[8]);V centre=(a+b)*.5f;
  // Placed wood weathers from the day it was made, and never rots away.
  const float born=built[j][0];
  ages::Wearing coat(ages::Timber,U(built[j][1])*9871,damp,born<0?regions::day:born);
  LocalRig tile;
  auto t=fractions[j];
  a=(a-modelTile)+V{t[0],t[1],0};b=(b-modelTile)+V{t[2],t[3],0};
  float len=root(dot(b-a,b-a));
  if(stage>=5&&shadowPass)continue;
  if(d>280||len<.005f||(!shadowPass&&!visible(centre,len*.72f+2)))continue;
  struct Selected {
   int start;
   ~Selected(){if(start>=0)bonds::tint(start);}
  } selected{j==selectedPart&&!shadowPass?count:-1};
  // Render carried pieces with the same wood as their settled versions.
  if((stage==4||stage==5)&&p[12]>0){space(centre,0,1,d);sawnBoard(a,b,p);continue;}
  if(stage==8){
   if(p[14]>0&&p[14]<1){
    V c=mix(a,b,p[14]),v=norm(b-a)*.026f;
    space(centre,0,1,d);
    if(p[12]>0){
     V side={p[9],p[10],p[11]},u=side*(r+.006f),w=norm(cross(b-a,side))*(p[12]+.006f);
     for(int i=-1;i<=1;i+=2){
      rod(c-u+w*i,c+u+w*i,.016f,.016f,rgb(0xffcf52),5);
      rod(c-w+u*i,c+w+u*i,.016f,.016f,rgb(0xffcf52),5);
     }
    }else rod(c-v,c+v,r+.024f,r+.024f,rgb(0xffcf52),16);
   }
   continue;
  }
  if(stage==6||stage==7){space(centre,0,1,d);deckPlank(a,b,false,p[15]>.5f);continue;}
  if(stage<3&&d<96){
   float x=p[9],y=p[10],z=shadowPass?terrainZ(x,y):groundAt(x,y);
   V v=(b-a)*(1/len);
   sine=root(v.x*v.x+v.y*v.y);cosine=v.z;
   dir={v.x/mx(.001f,sine),v.y/mx(.001f,sine),0};
   pivot={x-modelTile.x,y-modelTile.y,z+atHeight(x,y)};restShift=a-pivot;
   bend=severed=true;trim=stage;
   // A carried tree keeps the shape its root gave it. Its detail follows
   // where it lies, however far that is from the stump.
   if(sq(p[0]-x)+sq(p[1]-y)>1)laid=d;
   pineModel(x,y,p[11],U(p[12])+(U(p[13])<<16),terrainZ(x,y));
   trim=0;laid=-1;bend=severed=false;restShift={};
  }else{
   space(centre,0,1,d);
   if(stage>=4&&p[9]==-1){
    turnedWood(a,b,p,len);
   }else{
    // Keep a circular section even when the ends are only a few
    // pixels wide. Only sub-pixel annual rings can merge at distance.
    float pixels=r*fov*detailScale/mx(.2f,d-len);
    timber(a,b,r,U(p[7]),stage>=4?p[13]:0,pixels>4?16:12,pixels>3);
   }
   if(stage!=5){
    if(!shadowPass&&p[15]==2)rod(a,mix(a,b,.035f),r+.018f,r+.018f,rgb(0x79cbb7),10);
    // The preview lives on the same axis as the split, including posts.
    if(!shadowPass&&p[14]>0&&p[14]<1){
     V center=a+(b-a)*p[14],u=(b-a)*(mn(.028f,len*.025f)/len);
     rod(center-u,center+u,r+.005f,r+.005f,rgb(0x4e2615),12);
     rod(center-u*.55f,center+u*.55f,r+.009f,r+.009f,rgb(0xffcd54),12);
    }
   }
  }
 }
}
// Wood that flies from a blow. Each burst is worked out from the time since
// the blow, so it is the same at every frame rate.
struct Burst {double x,y;float z,dir,start,floor;V bark;} bursts[4];int burstNext;
API(woodChips) void woodChips(double x,double y,float z,float dir,float ht,int lo,int hi){
 const U id=U(lo)+(U(hi)<<16);const float floor=terrainZ(x,y);
 bursts[burstNext++&3]={x,y,z,dir,T,floor,stand::bark(treeKind(x,y,ht,id,floor),ht,id,succession::deadFor(id,x,y),history::charred(x,y))};
}
void drawChips(){
 for(const Burst &q:bursts){
  const float age=T-q.start;
  if(!q.start||age<0||age>2.2f)continue;
  LocalRig rig;space({float(q.x),float(q.y),q.z},0,1,2);
  const V at={float(q.x-modelTile.x),float(q.y-modelTile.y),q.z};
  const V back={-cos1(q.dir),-sin1(q.dir),0},side={-back.y,back.x,0};
  const U key=U(int(q.start*60))*31u;
  for(int i=0;i<17;i++){
   auto dice=[&](int k){return rand1(key+U(i*13+k));};
   const float fast=.55f+.45f*dice(0);
   const V v=back*((.7f+1.9f*dice(1))*fast)+side*((dice(2)-.5f)*3.0f*fast)+V{0,0,(.3f+2.2f*dice(3))*fast};
   // A chip lies still where it lands.
   const float drop=mx(.01f,q.z-q.floor-.012f),land=(v.z+root(v.z*v.z+19.6f*drop))/9.8f,t=mn(age,land);
   const float size=(i<6?.021f+.019f*dice(4):.007f+.008f*dice(4))*sm(2.2f,1.7f,age);
   const V p=at+v*t-V{0,0,4.9f*t*t};
   const float a=dice(5)*TAU+t*(9+16*dice(6)),b=dice(7)*TAU+(age<land?t*(5+9*dice(8)):0);
   V x={cos1(a)*cos1(b),sin1(a)*cos1(b),sin1(b)},n={-sin1(b)*cos1(a),-sin1(b)*sin1(a),cos1(b)};
   if(age>=land){x={cos1(a),sin1(a),.12f};n={0,0,1};}
   const V y=cross(n,x),fresh=mix(rgb(0xe9c58d),rgb(0xc99355),dice(9)),under=i%3?fresh*.86f:q.bark;
   // Split along the grain: a slanted slab, thin at one end.
   const V l=x*size,w=y*(size*(.34f+.3f*dice(10))),h=n*(size*.22f);
   const V c[]={p-l-w,p+l-w*.7f,p+l*.9f+w,p-l*.8f+w*.8f},d[]={c[0]+h,c[1]+h*.2f,c[2]+h*.25f,c[3]+h*1.1f};
   surface(d[0],d[1],d[2],fresh);surface(d[0],d[2],d[3],fresh);
   surface(c[0],c[2],c[1],under);surface(c[0],c[3],c[2],under);
   for(int k=0;k<4;k++){const int m=(k+1)&3;surface(c[k],c[m],d[m],fresh*.92f);surface(c[k],d[m],d[k],fresh*.92f);}
  }
 }
}
#include "boughs.h"
void action(){
 treeAction();drawLoot();drawStems();drawChips();boughs::felling();boughs::draw();
 if(!params[255])return;
 float copy[10];memcpy(copy,params+183,9*sizeof(float));copy[9]=params[169];
 for(int j=0;j<int(params[255]);j++){
  float *guest=falls[j];memcpy(params+183,guest,9*sizeof(float));params[169]=guest[9];
  treeAction(guest);
 }
 memcpy(params+183,copy,9*sizeof(float));params[169]=copy[9];
}
// Split wood in a riveted bronze basket. Build around the shaft axis,
// including horizontal wall mounts and torches in the player's hand.
void cresset(V grip,V head,float r,bool close){
 V shaft=head-grip,dir=norm(shaft);
 V u=norm(cross(dir,ab(dir.z)>.9f?V{0,1,0}:V{0,0,1})),v=cross(dir,u);
 rod(grip-shaft*.33f,head,r*.43f,r*.53f,rgb(0x924a26),9,true);
 rod(grip+shaft*.63f,head,r*.64f,r*1.06f,rgb(0x472b23),9,true);
 for(int i=0;i<3;i++){
  float t=.65f+.138f*i;
  rod(grip+shaft*t,grip+shaft*(t+.045f),r*(.74f+i*.17f),r*(.79f+i*.17f),rgb(i==1?0x9a552b:0xe4a051),10,true);
 }
 if(close)for(int i=0;i<7;i++){
  float a=i*TAU/7;
  V spoke=(u*cos1(a)+v*sin1(a))*r;
  rod(grip+shaft*.69f+spoke*.73f,head+spoke*1.05f+dir*r*.31f,r*.114f,r*.09f,rgb(0x7b442b),5,true);
  rod(head+spoke*.56f-dir*r*.29f,head+spoke*.71f+dir*r*(.29f+.29f*rand1(i+10)),r*.31f,r*.22f,rgb(i&1?0xf58c36:0x772d19),5,true);
 }
}
void flame(V p,float size,float seedValue){
 seedValue-=fl(seedValue/TAU)*TAU;
 int start=count;
 // Small tongues of flame and drifting embers remain lit after dusk.
 for(int i=0;i<11;i++){
  float a=i*2.4f+seedValue,s=.3f*root(i/11.f);
  V b=p+V{s*sin1(a),s*cos1(a),0}*size;
  float flick=sin1(T*8.4f+2*a)*.10f+sin1(T*15+a)*.055f;
  V tip=p+V{.09f*sin1(T*4+i)+.75f*s*sin1(a),.08f*cos1(T*5+i)+.75f*s*cos1(a),1.08f-1.67f*s+flick}*size;
  V m=mix(b,tip,.52f)+V{.061f*sin1(T*8+a),.065f*cos1(T*6+a),0}*size;
  rod(b,m,.175f*size,.091f*size,rgb(i%2?0xffb321:0xff6520)*1.75f,5);
  rod(m,tip,.093f*size,.002f,rgb(0xff4714)*1.62f,5);
  rod(b,mix(b,m,.68f),.182f*size,.078f*size,rgb(0xffdf63)*1.6f,5);
 }
 const int sparks=count;
 for(int i=0;i<15;i++){
  float t=T*(.5f+rand1(i)*.39f)+rand1(i+33);t-=fl(t);
  V c=p+V{.24f*sin1(i*7+t*3)+.19f*t,.26f*cos1(i*3+t*5),.18f+t*1.58f}*size;
  rod(c,c+V{.009f,0,.055f}*size,size*.017f*(1-t),.001f,rgb(0xffab42)*1.65f,3);
 }
 for(int j=start;j<count;j++)verts[j].c=(verts[j].c&0xffffff)|(gpu&&j>=sparks?0x3f000000:0x40000000);
 if(gpu)fleeting::add(sparks,count);
}
// Resolve continuous ground and partial blocks, then the same air runs
// used for the excavated and generated cavern walls.
API(torchSolid) int torchSolid(float x,float y,float z){
 if(framewood::solid(x,y,z)||commons::solid(x,y,z))return 1;
 int i=fl(x),j=fl(y);
 if(auto c=lookup(i,j)){
  int h=fl(z),m=c->get(h);
  return m&&z-h>=bottomAt(m,x-i,y-j)&&z-h<topAt(m,x-i,y-j);
 }
 z-=runoff::floorShift(x,y);
 if(!strata::cut(x,y)&&!hollows::tube(i+.5f,j+.5f)&&z>strata::skin(x,y)-4)
  return z<=strata::skin(x,y);
 auto col=strata::section(i,j,strata::band(z));
 for(int n=0;n<col.n;n++){
  auto a=col.air[n];
  float base=n==col.n-1&&!col.breach?strata::skin(x,y):col.base(a,y);
  if(z>base&&z<a.hi)return 0;
 }
 return 1;
}
// Inventory and the inspector must never target geology through a build.
API(surfaceMaterial) int surfaceMaterial(float x,float y,float z){
 if(framewood::solid(x,y,z)||commons::solid(x,y,z))return geology::Timber;
 if(lookup(fl(x),fl(y)))return geology::Masonry;
 return materialAt(x,y,z);
}
float fixtures[1+32*6],dart[7];
API(slingBolt) float* slingBolt(){return dart;}
bool relight;
API(lampChanged) void lampChanged(){relight=true;stored=false;}
API(torchBuffer) float* torchBuffer(){return fixtures;}
// Lamps past the first four, in the same form: base, then strength.
float lampList[48];int lampTotal;
API(lampBuffer) float* lampBuffer(){return lampList;}
API(lampCount) int lampCount(){return lampTotal;}
API(setLampCount) void setLampCount(int n){lampTotal=int(mx(0,mn(12,n)));}
void fires(){
 if(dart[0]){
  V p={dart[1],dart[2],dart[3]},tail={dart[4],dart[5],dart[6]};
  space(p,0,1,root(dot(p-eye,p-eye)));
  rod(tail,p,.023f,.046f,rgb(0xbc743a),6);
  flame(p,.28f,p.z);
 }
 // Lights use the nearest four emitters. Mounts remain visible beyond that.
 for(int j=0;j<mn(32,fixtures[0]);j++){
  auto p=fixtures+1+6*j;
  V base={p[0],p[1],p[2]},arm={p[3],p[4],p[5]};
  if(!visible(base,1.6f))continue;
  LocalRig rig;
  float d=root(dot(base-eye,base-eye));
  space(base,0,1,d);
  base=pos(0,0,0);
  cresset(base+arm*.14f,base+arm,.083f,d<16);
  rod(base-arm*.038f,base+arm*.13f,.086f,.069f,rgb(0x544439),8);
  flame(base+arm,.43f,p[0]+p[1]*.23f);
 }
 const int main=mn(4,params[192]);
 for(int j=0;j<main+(main?lampTotal:0);j++){
  auto v=j<main?params+193+4*j:lampList+4*(j-main);
  if(v[3]<0)continue; // Steady exhibit lamp shares the light list only.
  LocalRig rig;
  V c={v[0],v[1],v[2]};
  float d=root(dot(c-eye,c-eye));if(!visible(c,2))continue;
  space(c,0,1,d);
  if(v[3]>3.f){
   flame(pos(0,0,0),v[3]-3.f,c.x+c.y);
   continue;
  }
  if(v[3]>1.9f){
   cresset(pos(0,0,0),pos(0,0,.99f),.086f,d<16);
   flame(pos(0,0,.99f),.48f,c.x);continue;
  }
  for(int i=0;i<12;i++){
   float a=i*TAU/12;
   oval(pos(.65f*sin1(a),.65f*cos1(a),.08f),{.185f,.184f,.13f+.05f*rand1(i)},rgb(0x64616a)*(.63f+.58f*rand1(i+25)),5);
  }
  for(int j=0;j<3;j++)for(int side=-1;side<=1;side+=2){
   V a=j%2?V{1,0,0}:V{0,1,0},p=pos(0,0,.09f+.12f*j)+V{a.y,a.x,0}*(side*.19f);
   timber(p-a*.43f,p+a*.43f,.087f);
  }
  flame(pos(0,0,.34f),1,c.x);
 }
}
API(grassland) int grassland(int a,int b){
 float x=a+.5f,y=b+.5f,z=terrainZ(x,y);int k=habitat(x,y).kind;
 return (k==0||k==3||k==5||k==6)&&z<200&&!modified(a,b)&&shoreDistance(x,y)>1
  &&ab(elevation(x,y)-z)<.18f&&ab(terrainZ(x+1,y)-z)<.32f&&ab(terrainZ(x,y+1)-z)<.32f;
}
// Every trunk and stump about the player, for the page to choose from
// (public/aiming.js). Rows of 16: stump, x, y, ground, then for a tree its
// height, two halves of its id, and the middle and radius of the trunk near the
// ground and at the highest place an axe reaches, with that height. A stump has
// its height, radius, and the blows it needs and has had.
constexpr int woodRows=48;
float woodList[1+woodRows*16];
API(woodNear) float* woodNear(float x,float y,float feet){
 int n=0;
 treesAbout(x,y,feet,[&](Fir p,U id,float z){
  if(n>=woodRows)return;
  float* v=woodList+1+16*n++;
  const int kind=treeKind(p.x,p.y,p.h,id,z);
  const float top=p.h<4?1.f:mn(3.6f,p.h-.3f);
  const auto a=trunkAt(p.x,p.y,p.h,id,kind,.1f),b=trunkAt(p.x,p.y,p.h,id,kind,top);
  v[0]=0;v[1]=p.x;v[2]=p.y;v[3]=z;v[4]=p.h;v[5]=id&65535;v[6]=id>>16;
  v[7]=a.x;v[8]=a.y;v[9]=a.r;v[10]=b.x;v[11]=b.y;v[12]=b.r;v[13]=top;v[14]=v[15]=0;
 });
 const int wide=4+int(broadest);
 if(total)for(int a=fl(x)-wide;a<=fl(x)+wide;a++)for(int b=fl(y)-wide;b<=fl(y)+wide;b++){
  auto &p=cell(a,b);
  if(!p.used||p.removed||n>=woodRows||mx(ab(a-fl(x)),ab(b-fl(y)))>4+int(p.radius))continue;
  const float z=terrainZ(a+.5f,b+.5f);
  if(ab(z-feet)>1.85f)continue;
  float* v=woodList+1+16*n++;
  for(int i=0;i<16;i++)v[i]=0;
  v[0]=1;v[1]=p.radius?p.cx:a+.5f;v[2]=p.radius?p.cy:b+.5f;v[3]=z;v[4]=p.height>0?p.height:1;
  v[9]=p.radius;v[14]=p.height>0&&p.height<=.5f?1:2;v[15]=p.chipped;
 }
 woodList[0]=n;
 return woodList;
}
int woodTool=0; // A plane or an adze in place of the axe.
// How far a stroke has gone. A blow runs outward from the body: the shoulders
// turn first, the hand follows and slows before the mark, and the head of the
// tool, laid back until then, whips past it. So each has a clock of its own, all
// three are at the mark on the same instant, and none waits for the others.
struct Reach {
 float wind=0,drive=0,follow=0;  // Raised, at the mark, and past it.
 float off()const{return sat(wind+drive+follow);}
};
struct Swing {
 Reach body,hand,head;
 float drop=0;           // The hand sinking after a blow that met nothing.
 float stick=0,pull=0;   // Sunk into the wood, and worked loose along the haft.
 float kick=0,quiver=0;  // Thrown back by something hard, and ringing.
 float loop=0;           // To the inside on the way up (-), to the outside on the way down.
 float dip=0;            // The body going down with the blow, from the hit on.
 float away=0;           // Off the resting pose.
 void add(const Swing &o,float k){
  float *a=&body.wind;const float *b=&o.body.wind;
  for(int i=0;i<16;i++)a[i]+=b[i]*k;
  away=mx(away,o.away*k);
 }
};
static_assert(sizeof(Swing)==17*sizeof(float));
// The recovery outlasts the stroke itself, so nothing has to snap back.
constexpr float strokeEnd=1.6f;
// Close to an exponential, for v of 0 and up.
float waning(float v){return 1/(1+v*(1+v*(.5f+v*(.1667f+v*.0417f))));}
// Off at once, quick in the middle, a little past the resting pose and back.
float settle(float v){return v<=0?1:waning(4.2f*v)*(cos1(4.8f*v)+.875f*sin1(4.8f*v));}
// `bite` is how much the edge is stopped, `hard` how much of that throws it back.
Swing strokeAt(float t,float hit,float bite,float end,float hard=0){
 Swing s;
 if(t<=0||t>=end)return s;
 if(t<hit){
  const float q=t/hit;
  // `from` is where the way down begins, `late` how much of its speed is left for the end.
  auto part=[&](Reach &r,float up,float top,float from,float late){
   const float x=sat((q-from)/(1-from));
   r.drive=mix(x*x*(3-2*x),x*x*x,late);r.wind=sm(up,top,q)*(1-r.drive);
  };
  part(s.body,0,.42f,.18f,.1f);part(s.hand,0,.54f,.30f,.25f);part(s.head,.02f,.68f,.38f,.8f);
  s.loop=sm(.52f,.80f,q)*sm(1,.80f,q)-sm(0,.24f,q)*sm(.52f,.24f,q);
  s.away=sm(0,1,q);
  return s;
 }
 const float v=t-hit,through=1-bite,rate=(strokeEnd-hit)/(end-hit);
 // The edge catches for a moment, then breaks out and goes on. Without anything
 // in the way it leaves the mark at the speed it came.
 auto past=[&](float span,float fast){const float x=sat((v-.10f*bite)/span);return x*(fast*(1-bite)*sq(1-x)+x*(3-2*x));};
 auto part=[&](Reach &r,float span,float fast,float late){
  const float w=(v-late)*rate-.19f+.03f*bite+.02f*hard*bite;
  r.drive=settle(w*(.84f+.38f*bite))*sm(end,end-.3f,t);r.follow=past(span,fast)*mx(0,r.drive)*through;
 };
 part(s.body,.32f,.5f,.05f);part(s.hand,.30f,.5f,0);part(s.head,.22f,2,.055f);
 s.dip=sm(0,.13f,v)*mx(0,s.body.drive);
 const float held=mx(0,s.hand.drive)*bite;
 s.drop=sm(0,.24f,v)*mx(0,s.hand.drive)*through;
 s.stick=(1-1/(1+46*v+900*v*v))*held*(1-.6f*hard);
 s.pull=sm(.10f,.24f,v)*sm(.55f,.24f,v)*bite*(1-hard);
 const float x=mx(0,v-.02f)/.13f;
 s.kick=x*2.7183f*waning(x)*sq(bite)*(.25f+.75f*hard)*sm(end,end-.3f,t);
 s.quiver=sin1(v*75)*waning(v*15)*bite;
 s.loop=-.8f*sm(.20f,.36f,v*rate)*sm(.66f,.36f,v*rate);
 s.away=sat(s.hand.drive);
 return s;
}
// What a stop does to a tool held by one end: the head jumps back the way it
// came and rings.
void jolt(const Swing &s,V &g,V &axis,V &edge,V &cuff){
 const V back=edge*(-.045f*s.kick);
 g=g+back;cuff=cuff+back;
 axis=norm(axis-edge*(.30f*s.kick-.030f*s.quiver));edge=norm(edge-axis*dot(edge,axis));
}
// A low stump or log can lie under the view. The blow still lands in sight.
V inSight(V ray,V front,V up){return ray+up*mx(0,-.34f*dot(ray,front)-dot(ray,up));}
void swingPose(const Swing& s,bool axe,V o,V front,V right,V up,float bob,V &g,V &axis,V &edge,V &cuff){
 auto at=[&](float a,float b,float depth){
  return o+front*depth+right*(a*depth*mn(.96f,aspect>0?aspect:.96f))+up*(b*depth*(viewScale>0?viewScale:.6175f));
 };
  const float raise=s.hand.wind,reach=s.hand.drive,past=s.hand.follow;
  const float wind=s.head.wind,drive=s.head.drive,follow=s.head.follow;
  g=at(.45f+.067f*raise-.29f*reach+.10f*s.loop,-.74f+.23f*raise+.36f*reach-.37f*s.drop+.04f*s.loop+bob,.5f+.17f*reach-.03f*s.loop);
  cuff=at(.73f+.05f*raise-.34f*reach+.12f*s.loop,-1.34f+.36f*raise+.46f*reach-.32f*s.drop,.36f+.08f*reach);
  // The hands press on into the cut, then draw the head out along the haft.
  V press=front*(.018f*s.stick-.075f*s.pull)+up*(.030f*s.pull-.022f*s.stick);
  g=g+press;cuff=cuff+press;

  float ready=axe?1.01f:.88f,contact=axe?.58f:.315f;
  float a=ready+(1.68f-ready)*wind+(contact-ready)*drive-(contact+.32f)*follow-.085f*s.stick+.10f*s.pull;
  // Turn the right-hand axe inward at rest. Keep the strike on target.
  float restSide=(.45f*cos1(a)+(axe?-.071f:.045f))*mn(.96f,aspect);
  float hitSide=-.20f*mn(.96f,aspect);
  axis=norm(up*sin1(a)+front*cos1(a)+right*(restSide+(hitSide-restSide)*drive));
  V bit=front*sin1(a)-up*cos1(a)+right*((axe?-.19f:.22f)*(1-drive)+.055f*drive);
  if(!axe&&params[248]==2){
   if(params[250]==1){
    // Extend through the target, then retract along the same line.
    float jab=reach*(1-.35f*past);
    g=mix(g,at(.078f,-.16f+bob,.85f),jab);
    cuff=mix(cuff,at(.25f,-.47f,.55f),jab);
    axis=norm(mix(axis,front-right*.084f+up*.108f,jab));
   }
  }
  if(axe&&(params[182]?!woodTool:params[248]==7)){
   // At rest the head turns a little on its haft to meet it squarely in the view.
   bit=bit-right*(.45f*(1-s.head.off()));
   // The blow slants down from the right shoulder, with the head in the plane
   // of the slanting haft: seen from the eye, both are one line.
   V ray={params[115],params[116],params[117]};
   ray=params[182]&&params[118]&&dot(ray,front)>.12f?inSight(ray,front,up):front;
   // After a miss the haft points straight ahead, so a fixed slant steadies it.
   const V flat=norm(cross(ray,axis)+(right*.96f+up*.28f)*.4f);bit=bit-flat*(dot(bit,flat)*drive);
  }
  edge=norm(bit-axis*dot(axis,bit));
  jolt(s,g,axis,edge,cuff);
}
// How much of each held pose is in a stroke that has got this far.
struct Share {
 float rest,wind,hit,past;
 Share(const Reach &r){const float all=mx(1,r.wind+r.drive);wind=r.wind/all;hit=r.drive/all;rest=1-wind-hit;past=sat(r.follow);}
};
// One arm in one sweep, from wound up through the mark to past it. A row is the
// grip, the way of the shaft, the way of its edge, then the elbow. Grip and
// elbow are in the view: across, up and depth.
struct Sweep{float wound[12],mark[12],past[12];};
void sweepPose(const Swing& s,const Sweep &a,const Sweep &b,float mixed,V o,V front,V right,V up,float bob,V &g,V &axis,V &edge,V &cuff){
 const float narrow=mn(.96f,aspect>0?aspect:.96f),tall=viewScale>0?viewScale:.6175f;
 auto at=[&](float a,float b,float depth){return o+front*depth+right*(a*depth*narrow)+up*(b*depth*tall);};
 struct Hold {V g,u,d,c;};
 auto hold=[&](const float *p,const float *q){
  float v[12];for(int i=0;i<12;i++)v[i]=mix(p[i],q[i],mixed);
  auto way=[&](const float *w){return norm(right*w[0]+up*w[1]+front*w[2]);};
  return Hold{at(v[0],v[1],v[2]),way(v+3),way(v+6),at(v[9],v[10],v[11])};
 };
 Hold rest;swingPose(Swing{},params[248]!=2,o,front,right,up,bob,rest.g,rest.u,rest.d,rest.c);
 const Hold wound=hold(a.wound,b.wound),hit=hold(a.mark,b.mark),past=hold(a.past,b.past);
 const Share arm(s.hand),tool(s.head);
 auto blend=[](const Share &n,V a,V b,V c,V d){return a*n.rest+b*n.wind+mix(c,d,n.past)*n.hit;};
 const V side=(right*(.09f*narrow)+up*(.03f*tall))*(.55f*s.loop);
 g=blend(arm,rest.g,wound.g,hit.g,past.g)+side;cuff=blend(arm,rest.c,wound.c,hit.c,past.c)+side*1.2f;
 axis=norm(blend(tool,rest.u,wound.u,hit.u,past.u));
 edge=blend(tool,rest.d,wound.d,hit.d,past.d);edge=norm(edge-axis*dot(edge,axis));
 const V press=edge*(.024f*s.stick);
 g=g+press;cuff=cuff+press;
 jolt(s,g,axis,edge,cuff);
}
// The axe at a standing tree: the right hand alone, from above the right
// shoulder through the mark to below the left hip.
const Sweep treeChop={
 {.62f,-.16f,.54f, .30f,.90f,-.18f, -.62f,.10f,.78f, 1.06f,-1.f,.36f},
 {.46f,-.44f,.66f, -.52f,.54f,.66f, -.62f,-.66f,.42f, .84f,-1.20f,.42f},
 {-.36f,-.92f,.60f, -.80f,.02f,.58f, -.40f,-.80f,-.30f, .30f,-1.52f,.40f}};
void chopPose(const Swing& s,V o,V front,V right,V up,float bob,V &g,V &axis,V &edge,V &cuff){
 sweepPose(s,treeChop,treeChop,0,o,front,right,up,bob,g,axis,edge,cuff);
}
// The sword in one hand. A cut falls from the right shoulder to the left hip and
// shows the whole blade on its way. Held back longer it opens out into a level
// one. The second of two quick blows is a thrust, which swingPose has.
const Sweep swordCut={
 {.62f,-.16f,.50f, .42f,.84f,-.34f, -.5f,.1f,.86f, 1.06f,-1.f,.36f},
 {.36f,-.42f,.62f, -.44f,.46f,.77f, -.62f,-.72f,.2f, .86f,-1.14f,.42f},
 {-.34f,-.80f,.60f, -.80f,-.06f,.60f, -.36f,-.80f,-.42f, .34f,-1.46f,.40f}};
const Sweep swordWide={
 {.84f,-.40f,.46f, .84f,.44f,-.32f, -.3f,0,.95f, 1.16f,-1.16f,.36f},
 {.40f,-.44f,.64f, -.34f,.30f,.89f, -.92f,-.2f,.3f, .92f,-1.12f,.42f},
 {-.50f,-.46f,.56f, -.92f,.14f,.36f, -.30f,-.05f,-.95f, .30f,-1.36f,.42f}};
void swordPose(const Swing& s,V o,V front,V right,V up,float bob,V &g,V &axis,V &edge,V &cuff){
 if(params[250]==1)swingPose(s,false,o,front,right,up,bob,g,axis,edge,cuff);
 else sweepPose(s,swordCut,swordWide,sat(params[250]-2),o,front,right,up,bob,g,axis,edge,cuff);
}
// The longsword: both hands on the grip, and two cuts in turn. One falls from
// above the right shoulder to the left, the next (`low`) comes in flat.
// A row is the grip, the way of the blade, the way of its edge, then the right
// and the left elbow. Elbows and grips are in the view: across, up and depth.
// The arms never touch: source/test-tools.mjs measures them through each cut.
const float longHolds[7][15]={
 {.3f,-.47f,.56f, -.05f,.9f,.42f, -.1f,-.42f,.9f, .86f,-1.26f,.36f, -.5f,-1.5f,.36f},   // At rest.
 {.54f,-.14f,.5f, .36f,.88f,-.26f, -.3f,.1f,1.f, 1.f,-1.f,.34f, -.4f,-1.4f,.36f},   // Wound up, falling cut
 {.72f,-.5f,.5f, .8f,.58f,-.26f, -.3f,-.05f,1.f, 1.f,-1.24f,.34f, -.4f,-1.44f,.37f},   // and level cut.
 {.3f,-.4f,.64f, -.29f,.44f,.86f, -.5f,-.74f,.29f, .9f,-.9f,.46f, -.69f,-1.43f,.36f},   // At the mark.
 {.29f,-.44f,.64f, -.37f,.25f,.89f, -.87f,-.26f,.3f, 1.f,-.8f,.53f, -.75f,-1.39f,.36f},
 {-.22f,-.74f,.62f, -.59f,-.1f,.93f, -.31f,-.77f,-.44f, .84f,-1.03f,.44f, -.88f,-1.4f,.35f},   // Past it.
 {-.19f,-.48f,.62f, -.68f,.27f,.73f, -.32f,-.02f,-.57f, .88f,-.95f,.44f, -1.01f,-1.46f,.3f}};
void longPose(const Swing& s,float low,V o,V front,V right,V up,float bob,V &g,V &axis,V &edge,V &cuff,V &left){
 // A narrow screen moves the grip in, not the shoulders.
 auto at=[&](const float *q,float across){
  return o+front*q[2]+right*(q[0]*q[2]*across)+up*(q[1]*q[2]*(viewScale>0?viewScale:.6175f));
 };
 auto way=[&](const float *q){return norm(right*q[0]+up*q[1]+front*q[2]);};
 const float narrow=mn(.96f,aspect>0?aspect:.96f);
 // How much of each row is in the pose.
 struct Part{float of[7];Part(const Share &n,float low):of{n.rest,n.wind*(1-low),n.wind*low,n.hit*(1-n.past)*(1-low),n.hit*(1-n.past)*low,n.hit*n.past*(1-low),n.hit*n.past*low}{}};
 const Part arm(s.hand,low),tool(s.head,low);
 g=axis=edge=cuff=left={};
 for(int i=0;i<7;i++){
  const float *q=longHolds[i];const V lift=up*(i?0:bob*.55f);
  g=g+(at(q,narrow)+lift)*arm.of[i];axis=axis+way(q+3)*tool.of[i];edge=edge+way(q+6)*tool.of[i];cuff=cuff+at(q+9,.96f)*arm.of[i];left=left+at(q+12,.96f)*arm.of[i];
 }
 axis=norm(axis);edge=norm(edge-axis*dot(edge,axis));
 const V side=(right*(.05f*narrow)+up*.02f)*s.loop;
 g=g+side;cuff=cuff+side;left=left+side;
 jolt(s,g,axis,edge,cuff);
}
// Wood on the ground (`down`) takes a straight chop from above instead, also
// with the right hand alone.
void axePose(const Swing& s,float down,V o,V front,V right,V up,float bob,V &g,V &axis,V &edge,V &cuff){
 chopPose(s,o,front,right,up,bob,g,axis,edge,cuff);
 if(down<=0)return;
 V a,b,c,d;swingPose(s,true,o,front,right,up,bob,a,b,c,d);
 g=mix(g,a,down);cuff=mix(cuff,d,down);axis=norm(mix(axis,b,down));
 edge=mix(edge,c,down);edge=norm(edge-axis*dot(edge,axis));
}
extern float pilot[80];
// Whether the sword in hand is the long one.
int longBlade=0;
API(longBlade) void setLongBlade(int on){longBlade=on;}
// A carried load settles just after each footfall, on the boots' own clock.
float carryBob(){return .008f*sin1(T*1.7f)+.016f*sat(params[129]*.28f)*sin1(2*pilot[5]-.7f);}
// 0 at a walk, 1 at a full run.
float sprint(){return sm(6.6f,11,params[129])*(1-pilot[47]);}
// Where the crosshair meets a trunk: height, bark radius, bearing, then the
// centre of the trunk there. `lift` raises the ray to the camera of the third
// person view. Whether the trunk is meant at all is up to public/aiming.js.
constexpr float axeReach=3.6f;
float aim[5];
API(trunkAim) float* trunkAim(float x,float y,float eye,float yaw,float pitch,float tx,float ty,float ht,int lo,int hi,float lift){
 aim[0]=-1;
 const float dx=tx-x,dy=ty-y,sy=sin1(yaw),cy=cos1(yaw);
 if(dx*dx+dy*dy>sq(axeReach+(giant(ht)?1.3f*sequoia::foot(tx,ty,ht):0))||ab(pitch)>1.49f)return aim;
 const U id=U(lo)+(U(hi)<<16);
 const float floor=terrainZ(tx,ty),slope=sin1(pitch)/cos1(pitch),top=ht<4?1.f:mn(3.6f,ht-.3f);
 const int kind=treeKind(tx,ty,ht,id,floor);
 Girdle b{};float h=1;
 for(int i=0;i<4;i++){
  b=trunkAt(tx,ty,ht,id,kind,h);
  const float front=(dx+b.x)*sy+(dy+b.y)*cy;
  if(front<=0)return aim;
  h=mn(top,mx(.2f,eye+lift/cos1(pitch)-mx(0,front-b.r)*slope-floor));
 }
 aim[0]=h;aim[1]=b.r;aim[2]=angleOf(dy+b.y,dx+b.x);aim[3]=b.x;aim[4]=b.y;
 return aim;
}
// Body flags, camera offset, third person, stride, speed, jump, tools,
// then the flight blend and the two travel angles in radians.
// Wing transfer adds airborne tuck, arm sweep and landing compression.
#include "explorers.h"
#include "equipment.h"
U skinTone(int style,float code);
#include "people.h"
#include "person.h"
#include "outfits.h"
float pilot[80]; // +41 personal flight, +42 ledge transfer, +43..45 hand hold from the eye, +46 has a hold, +47 crouch, +48..62 climbing and falling, +63 slower in low gravity, +64..67 ground under the boots, +68 pace of what the hands hold, +76 hips turned to the right
 // +16 canopy opening, +17 seat, +18 signed step over the rim, +19 saddle half-width
// +20 seated ankle drop, +21 helmet glance, +22 use gesture
// +23 grounded, +24..26 body shift, +27..32 left and right ankle targets
// in horizontal right, forward and vertical metres relative to the eye.
// Climbing and vaulting: +48 active, +49 chest lean, +50 sink, +51..54 and
// +55..58 the left and right hand in the boot targets' axes with a hold
// weight, +62 progress. +59 is a long fall, +61 a full run.
// +64..67 the ground under the left and right boot, rise per metre toward the
// toe and toward the right.
API(playerPose) float* playerPose(){return pilot;}
// +33 contact compression, approach, vertical speed, swimming, stroke
// phase, climb, flight release weight. The same shoulder drives the arm and tool.
extern bool guestStance;
// Which way the stroke of the friend being drawn goes, like `down` and `low`.
float guestDown=0,guestLow=0;
// What the last blow met: 0 is air, 1 is something that stops the edge.
float toolBite=0;
API(toolBite) void setToolBite(float v){toolBite=sat(v);}
// The player's own stroke. The game's clock for it ends or starts again before
// the arm is back, so the rest of the old stroke runs on and fades into the
// next wind-up. A skipped or repeated frame shows the plain pose.
struct Stroke {
 float at=-1,last=0,tail=9,met=0,aim[3]={};int tool=-1;bool aimed=false;Swing now;
 // Which of its two cuts the longsword makes. Changes over during the wind-up.
 float low=0;
 // Whether the axe chops down at wood on the ground. Settled as a blow starts.
 bool fell=false;float down=0;
 static float mark(){return params[182]?.218f/.502f:params[248]==15?.43f:.164f/.49f;}
 static float phase(){return params[182]?params[181]:params[249];}
 Swing read(){
  const float hit=mark(),t=phase();
  const bool active=t>0&&t<1;
  if(guestStance)return active?strokeAt(t,hit,0,1):Swing{};
  if(params[182]&&active&&T!=at){
   if(last<=0||last>=1||t<last-.001f)fell=params[118]==1;
   const float step=sat(T-at)/.14f;down+=mx(-step,mn(step,fell-down));
  }
  const int id=params[182]?100:params[248]==2&&longBlade?102:int(params[248]);
  if(id==102&&active&&T!=at){const float goal=params[250]==1,step=sat(T-at)/.17f;low+=mx(-step,mn(step,goal-low));}
  const float dt=T-at,span=params[182]?.502f:id==102||(id==2&&params[250]>=3)?.69f:.49f;
  if(dt==0&&t==last&&id==tool)return now;
  const bool fresh=id!=tool||dt<=0||dt>.2f;
  if(fresh){tail=9;aimed=false;}
  else{
   if(tail<strokeEnd)tail+=dt/span;
   if(last>0&&last<1&&(!active||t<last-.001f)){tail=last+dt/span;aimed=aimed&&!active;}
  }
  // A hoe always meets soil. The others report what they hit: a trunk stops
  // the edge, a hare hardly does.
  // At a standing tree the axe catches, breaks the chip out and sweeps on.
  const float bite=id==15?1:id==100&&!woodTool?mix(.65f,1,down)*toolBite:id==100||id==7||id==2||id==102?toolBite:0;
  // Wood holds an edge. Anything else throws a pickaxe or a sword back.
  const float hard=id==100||id==15?0:1;
  now=active?strokeAt(t,hit,bite,strokeEnd,hard):Swing{};
  if(tail<strokeEnd)now.add(strokeAt(tail,hit,met,strokeEnd,hard),active?sm(hit*.8f,0,t):1);
  if(active&&t>=hit)met=bite;
  at=T;last=t;tool=id;
  return now;
 }
} strokes;
// How the shoulders carry the eye through a stroke: down, right and rolled to
// the right, in radians. Nothing at the hit itself, so the view points true.
float swayed[3];
API(strokeSway) float* strokeSway(){
 const bool live=ab(T-strokes.at)<.2f;
 const float wind=live?strokes.now.body.wind:0,dip=live?strokes.now.dip:0,k=params[182]||params[248]==7||params[248]==2?longBlade&&params[248]==2?1.25f:1:0;
 swayed[0]=k*(.016f*dip-.010f*wind);swayed[1]=k*(.007f*wind-.009f*dip);swayed[2]=k*(.012f*wind-.014f*dip);
 return swayed;
}
// Where the player's blade shows in the picture, middle and point, across and
// down from 0 to 1. The last number counts the pictures it was drawn in.
float bladeSeen[5];
API(bladeOnScreen) float* bladeOnScreen(){return bladeSeen;}
void seeBlade(V middle,V point){
 if(guestStance)return;
 int i=0;
 for(const V &p:(const V[]){middle,point}){
  const V c=modelCam(p);const float z=mx(.05f,c.z);
  bladeSeen[i++]=.5f+.5f*c.x/(aspect*z);bladeSeen[i++]=.5f-.5f*c.y/(viewScale*z);
 }
 bladeSeen[4]+=1;
}
struct Motion {
 float jump=0,release=pilot[39],load=pilot[33],brace=pilot[34],rise=pilot[35],stroke=pilot[37];
 float walk=sm(.17f,4,pilot[6])*pilot[23],run=sm(4,10,pilot[6])*walk;
 float pace=sin1(pilot[5])*walk;
 float wind=0,drive=0,follow=0,twist=0;
 V chest={},pelvis={};
 bool swimming=pilot[36],freeHands=false;
 Motion(){
  if(!pilot[4]||pilot[17]||pilot[19]||pilot[16])return;
  bool axe=params[182],tool=axe||params[248]==2||params[248]==7||params[248]==8||params[248]==9;
  if(tool){const Reach s=strokes.read().body;wind=s.wind;drive=s.drive;follow=s.follow;}
  freeHands=!pilot[22]&&(pilot[42]>.01f||(pilot[41]&&!params[248]&&!params[180]&&!axe&&!pilot[10])||release>0||swimming||pilot[48]>0||load>.46f||brace>.65f)&&!(wind+drive+follow)&&!params[118];
  // Blend into a tuck on ascent and extend the leading foot on approach.
  if(!swimming&&!release&&!pilot[10]&&!pilot[13]&&pilot[0]==1)
   jump=pilot[7]*(1-.85f*brace);
  float plant=load*load,weight=pilot[23]*(1-load),sway=cos1(pilot[5])*walk;
  float bounce=.012f*sin1(T*2.45f)*(1-walk)+(.03f+.02f*run)*pace*pace;
  twist=.15f*pace*weight-.21f*jump-.65f*wind+.49f*drive+.18f*follow-.31f*plant;
  if(params[248]==2&&!longBlade){
   if(params[250]==1)twist-=.32f*follow;
   if(params[250]>=2)twist+=.51f*follow-.26f*wind*(params[250]-2);
  }
  chest={.026f*sway+.067f*wind-.058f*drive+.09f*plant,
   .09f*run-.064f*wind+.14f*drive+.055f*follow+.246f*plant+.063f*brace+.093f*jump,
   bounce*weight+.037f*wind-.08f*drive-.036f*follow-.54f*load-.08f*brace};
  chest.y+=.19f*pilot[42];chest.z-=.21f*pilot[42];
  chest.y+=pilot[49]+.12f*pilot[61];chest.z-=.36f*pilot[49]+pilot[50]+.03f*pilot[61];
  pelvis={chest.x*.58f,-.136f*load-.04f*brace-.34f*pilot[49],chest.z*.63f};
  // The wind rocks the chest and the body leans back into it (breeze.js).
  // The hips and boots stay where the stride has them.
  const float bow=1-sat(wind+drive+follow+load);
  chest.x+=pilot[69]*bow;chest.y+=pilot[70]*bow+.05f*pilot[71];chest.z-=.10f*(ab(pilot[69])+ab(pilot[70]))*bow+.03f*pilot[71];
  // Fold at the waist. The hips go back over the heels, the chest forward.
  chest.y+=.17f*pilot[47];pelvis.y-=.2f*pilot[47];pelvis.z+=.14f*pilot[47];
 }
 V offset(V r,V f,V v){return r*v.x+f*v.y+V{0,0,v.z};}
 V across(V r,V f){return r*cos1(twist)+f*sin1(twist);}
};
V weightShift(V r,V f){
 return r*pilot[24]+f*pilot[25]+V{0,0,pilot[26]};
}
// In the skydive pose the unused boot-target slots carry the canopy
// inflation, wind load, bank and the target's offset from the diver.
void parachute(V chest,V right,V ahead,float open,float bank){
 if(open<.018f)return;
 V vertical={0,0,1};
 V span=right*cos1(bank)-vertical*sin1(bank);
 V lift=vertical*cos1(bank)+right*sin1(bank);
 V crown=chest+lift*(.44f+3.55f*open)-ahead*(.26f+.42f*(1-open));
 V line=rgb(0xe4ddbb),trim=rgb(0x172c44);
 auto p=[&](float t,float v,float h){
  return crown+span*(3.98f*open*t)+ahead*(v*open*(1.32f-.33f*t*t))+
   lift*open*(h-.99f*t*t-.14f*v*v+.041f*sin1(T*8+t*6));
 };
 // Eleven inflated cells. Rounded ribs, seam stripes and open ram inlets.
 for(int j=0;j<11;j++){
  float a=(2*j-11)/11.f,b=a+2/11.f;
  V cloth=rgb(j==5||j==2||j==8?0xfff2cf:j==0||j==10?0x11546c:j==1||j==9?0x21d6c8:0xff591f);
  for(int k=0;k<3;k++){
   float t=a+(b-a)*k/3,s=a+(b-a)*(k+1)/3;
   auto rib=[&](float x,float rise,int i){
    float depth=.24f+rise*.083f;
    if(i==0)return p(x,-1,-.08f);
    if(i==1)return p(x,-.35f,depth*.74f);
    if(i==2)return p(x,.68f,depth);
    if(i==3)return p(x,1,depth*.35f);
    if(i==4)return p(x,.96f,-.112f);
    return p(x,.18f,-.12f-depth*.14f);
   };
   for(int i=0;i<6;i++){
    int n=(i+1)%6;
    V u=rib(t,k>0,i),v=rib(s,k<2,i),w=rib(s,k<2,n),z=rib(t,k>0,n);
    V color=i==3?trim:i>3?cloth*.77f:cloth;
    surface(u,v,w,color);surface(u,w,z,color);
    if(!k){
     V end=p(t,.1f,0);
     surface(end,u,z,cloth*.68f);
    }
    if(k==2&&j==10)surface(p(s,.1f,0),w,v,cloth);
   }
  }
  if(j%2==0){
   float mid=(a+b)*.5f;
   V hook=chest+right*(mid<0?-.255f:.255f);
   V fork=mix(hook,p(mid,0,-.13f),.32f);
   rod(hook,fork,.023f,.012f,trim,5);
   for(int k=-1;k<=1;k+=2)rod(fork,p(mid,k*.73f,-.14f),.009f,.005f,line,4);
  }
 }
}
void dropZone(V diver){
 if(pilot[0]!=3)return;
 V center=diver+V{pilot[27],pilot[28],pilot[29]-eye.z};
 // The pad is a transient surface marker. It never edits the ground.
 auto point=[&](int i,float r){
  float a=TAU*i/40;
  V pos=center+V{r*cos1(a),r*sin1(a),0};
  pos.z=drawHeight(double(X)+pos.x,double(Y)+pos.y)+.14f;
  return pos;
 };
 float radii[]={0,2,4,7,10,11,12};
 U colors[]={0xffcc38,0x123446,0xfaf5dc,0xed5328,0xfaf5dc,0x0e4153};
 for(int i=0;i<40;i++){
  V a=point(i,0),b=a;
  for(int j=1;j<=6;j++){
   V c=point(i,radii[j]),d=point(i+1,radii[j]);
   U color=pack(rgb(colors[j-1])*(i%2?.99f:.94f));
   if(j>1)face(a,c,b,color);
   face(b,c,d,color);
   a=c;b=d;
  }
  if(!(i%10)){
   V flag=a+V{0,0,2.25f},tip=flag+V{1.15f,.12f,.08f*sin1(5*T+i)};
   rod(a,flag,.047f,.036f,rgb(0x15374b),6);
   face(flag,tip,flag-V{0,0,.65f},pack(rgb(0xffb634)));
  }
 }
}
// The player's hands are bare human hands in the chosen skin, whatever suit
// or outfit is worn. Hand armor covers them, with gloves in its finish, and so
// does a game that dresses the player in a suit with its own air.
bool sealed(int style,V &hide,V &cuff); // person-player.h
figure::Glove gloves(int style,bool fine){
 V hide,cuff;if(sealed(style,hide,cuff))return {hide,mix(hide,cuff,.35f),cuff,1.12f,fine};
 if(auto h=equipment::kit[equipment::Hands])return {h.dark(),h.shell(),h.trim(),1.12f,fine};
 V skin=rgb(skinTone(style,pilot[40]));
 return {skin,mix(skin,rgb(0xd8483a),.16f),mix(skin,rgb(0xffe3da),.28f),1.04f,fine,true};
}
#include "handSnake.h"
extern bool guestStance;
#include "person-player.h"
// The rig gives its arms and legs to the person who wears them.
void suitArm(V shoulder,V elbow,V wrist,int k,V r){
 auto &d=person::doll;const int i=k<0;if(!d.open)return;(void)r;
 if(flightFrom>=0){const Lean lean;shoulder=lean.rig(shoulder);elbow=lean.rig(elbow);wrist=lean.rig(wrist);}
 d.arm[i]=true;d.idle[i].on=false;d.shoulder[i]=shoulder;d.elbow[i]=elbow;d.wrist[i]=wrist;
}
// One boot per leg. The heel lands first, the sole rolls flat, and the toe
// pushes off. Pitch comes from where the boot is, so it follows stairs,
// backwards steps and a sudden stop without its own clock.
float bootRoll(float fore,float weight){
 float s=mx(-1,mn(1,(fore+.01f)/.34f));
 return weight*(.36f*sm(.42f,1,s)-.66f*sm(-.22f,-1,s));
}
void suitLeg(V a,V b,V c,V toe,V r,int k){
 auto &d=person::doll;const int i=k<0;if(!d.open)return;
 d.leg[i]=true;d.hip[i]=a;d.knee[i]=b;d.ankle[i]=c;d.toe[i]=toe;d.level_[i]=r;
}
// At speed the gloves stretch ahead, except one holding a tool or torch.
bool flightGrip(int side){
 return pilot[10]>0&&!carry::active()&&(side<0?params[180]>0:params[182]||params[248]);
}
void legs(V o,Motion &m){
 Supple rig;
 bool dive=pilot[0]==3;
 float canopy=dive?pilot[24]:0,load=dive?pilot[25]:0,bank=dive?pilot[26]:0;
 V r=norm(V{right.x,right.y,0}),f={-r.y,r.x,0},u={0,0,1};
 V origin=o;
 if(pilot[23])o=o+weightShift(r,f);
 int style=styleIndex(int(pilot[40]));
 auto kit=livery(style);
 V suit=rgb(kit.cloth),panel=rgb(kit.shell),dark=rgb(kit.sole),gold=rgb(kit.trim);
 // Rotate the whole suit from upright into the direction of travel.
 // The camera and collisions stay independent of the visual pose.
 float fly=pilot[10],stride=sm(.17f,4,pilot[6])*(1-pilot[7]);
 if(fly>0||pilot[11]||pilot[12]){
  float turn=pilot[11],lean=pilot[12];
  V travel=f*cos1(turn)+r*sin1(turn);
  r=r*cos1(turn)-f*sin1(turn);
  f=travel*cos1(lean)-u*sin1(lean);
  u=travel*sin1(lean)+u*cos1(lean);
  o=o+u*(.77f*fly)-V{0,0,.755f*fly};
 }
 if(dive){
  float roll=bank*(.26f-.11f*canopy)+load*.041f*sin1(17*T);
  V side=r*cos1(roll)-u*sin1(roll);
  u=u*cos1(roll)+r*sin1(roll);r=side;
 }
 axisX=f;axisY=r;axisZ=u;
 float tuck=pilot[13],sweep=pilot[14],bend=pilot[15],seat=pilot[17];
 o=o-u*(.225f*bend)+f*(.09f*bend);
 float saddle=pilot[19];
 V hip=o-u*.82f-f*(saddle?.074f:pilot[4]?.08f:.332f);
 if(pilot[23])hip=hip-(r*pilot[24]+f*pilot[25])*.57f;
 V shoulderAxis=m.across(r,f);
 if(pilot[4]){
  hip=hip+m.offset(r,f,m.pelvis);
  o=o+m.offset(r,f,m.chest);
  if(m.swimming){
   hip=hip-f*(.61f*sm(.2f,3,pilot[6]))+u*(.36f*sm(.2f,3,pilot[6]));
   o=o+u*(.034f*sin1(m.stroke));
  }
 }
 // Mount from the left. Lift the hips before swinging the outside boot
 // across the saddle, then settle onto the seat. Reverse on the way down.
 if(dive){
  V side=norm(V{right.x,right.y,0});
  parachute(o-u*.29f,side,{-side.y,side.x,0},canopy,bank*.23f);
 }
 float stepOff=saddle?pilot[27]:0,arc=sin1(3.141593f*stepOff);
 if(saddle){
  // Padded seat and the front handhold. Follow the same axis as the
  // animal, even when the player looks down at their boots.
  V pad=hip+u*(pilot[28]-.131f);
  oval(pad,{.272f,saddle+.04f,.095f},dark,10);
  oval(pad+u*.04f,{.248f,saddle+.04f,.076f},rgb(0x985838),10);
  V grip=pad+f*.326f+u*.319f;
  rod(pad+f*.18f,grip,.05f,.033f,gold,8);
  rod(grip-r*.227f,grip+r*.227f,.035f,.035f,panel,8);
  V shift=u*(pilot[28]-pilot[29]*sm(.38f,1.f,stepOff)+.162f*arc)
   -r*((saddle+.47f)*(pilot[30]?.29f*arc:sm(.03f,.71f,stepOff)));
  hip=hip+shift;o=o+shift+f*(arc*.144f)+r*(arc*.13f);
 }
 // A loose hand hangs with its palm to the thigh and keeps the wrist line.
 auto sleeve=[&](V shoulder,V elbow,V hand,int k,float curl){
  suitArm(shoulder,elbow,hand,k,r);
  V along=norm(hand-elbow),in=figure::across(r*(-.86f*k)-f*.5f,along,u);
  person::doll.idle[k<0]={true,hand+along*.052f,norm(along+in*.12f),in,elbow,curl,k,style};
 };
 const bool planted=pilot[23]&&!dive&&!saddle&&seat<=0;
 // Crouched, the knees open over turned-out boots. Standing still, the left
 // boot is ahead and the right one rests on its ball.
 const float duck=planted?pilot[47]:0,still=duck*(1-sm(.1f,1.6f,pilot[6]));
 // Hips, knees and boots turn toward the way they go. The chest stays put.
 const float hipTurn=planted?pilot[76]:0,turnC=cos1(hipTurn),turnS=sin1(hipTurn);
 const V legR=r*turnC-f*turnS,legF=f*turnC+r*turnS;
 for(int k=-1;k<=1;k+=2){
  V a=hip+legR*(k*.125f);
  float roll=0;
  if(planted&&pilot[4]){
   // The leading hip reaches with its leg and the free hip drops a little.
   const float *step=pilot+(k<0?27:30);
   const float fore=hipTurn?(step[1]+.01f)*turnC+step[0]*turnS-.01f:step[1];
   float ahead=mx(-1,mn(1,(fore+.01f)/.34f))*m.walk;
   a=a+legF*(.036f*ahead)-u*(.014f*m.walk*mx(0,k*cos1(pilot[5])));
   roll=bootRoll(fore,m.walk*(1-m.load))-(k>0?.5f*still:0);
  }else if(pilot[4]&&m.jump>0&&!pilot[23])roll=-.42f*m.jump*(1-m.brace);
  float phase=sin1(pilot[5])*stride*k,upstep=mx(0,k*cos1(pilot[5]))*stride;
  V b=a-u*.37f+f*(.125f+.155f*phase+.13f*upstep+.09f*pilot[7]);
  V c=a-u*(.789f-.18f*upstep-.105f*pilot[7])+f*(.07f+.34f*phase);
  if(bend||tuck){
   b=b+f*(.17f*bend+.12f*tuck)+u*(.11f*bend+tuck*(.08f+.065f*k));
   c=c+u*(.225f*bend+.12f*tuck)+f*(tuck*(.172f*k-.09f)-.09f*bend);
  }
  if(pilot[18]){
   // Lead with the inside knee, letting the trailing boot clear the rail.
   float lift=ab(pilot[18]);
   bool lead=pilot[18]*k<0;
   b=b+u*((lead?.193f:.065f)*lift)+f*(.08f*lift);
   c=c+u*((lead?.254f:.094f)*lift)-r*(.134f*pilot[18]);
  }
  if(seat>0){
   if(pilot[20]>0){
    // Rest the heels below the knees while the hips lower.
    b=mix(b,a+f*.392f-u*.038f,seat);
    c=mix(c,a+f*.422f-u*pilot[20],seat);
   }else{
    // The cockpit has a raised footwell below the instrument panel.
    b=mix(b,a+f*.365f+u*.071f,seat);
    c=mix(c,a+f*.451f-u*.344f,seat);
   }
  }
  // From eye height, give the pilot a slight forward lean. Keep the
  // soles beneath the eyes so the belt, knees and toes are all visible.
  if(saddle){
   b=a+f*.246f-u*.127f+r*(k*(saddle-.055f));
   c=b-f*.06f-u*.347f+r*(k*.046f);
   float stand=sm(k>0?.38f:.1f,.96f,stepOff);
   float swing=k>0?sm(.02f,.32f,stepOff)*sm(.84f,.42f,stepOff):0;
   b=mix(b,a+f*.14f-u*.37f,stand)+(u*.31f-f*.22f)*swing;
   c=mix(c,a+f*.07f-u*.789f,stand)+(u*.61f-f*.42f)*swing;
   if(stepOff<.16f){
    V foot=c-u*.095f;
    rod(foot-f*.06f,foot+f*.14f,.027f,.027f,gold,7);
    rod(hip+r*(k*saddle),foot,.023f,.023f,dark,6);
   }
  }else if(!pilot[4]){
   b=b+f*.042f+r*(.026f*k);
   c=c+f*.235f+r*(.044f*k);
  }
  if(fly>0){
   b=mix(b,a-u*.39f+f*(.024f-.014f*k),fly);
   c=mix(c,a-u*(.797f+.035f*k)-f*(.052f-.045f*k)-r*(.027f*k),fly);
  }
  if(dive){
   float kick=load*(.068f*sin1(T*12+k*2)+.023f*cos1(T*27+k));
   b=a+norm(r*(k*mix(.22f,.07f,canopy))-u*.35f+f*(.085f+.18f*canopy+kick))*.417f;
   c=b+norm(r*(.09f*k)-u*(.22f+.18f*canopy)-f*(.34f-.25f*canopy+kick))*.41f;
  }else if(pilot[23]){
   // Bend toward the front of the suit in the plane of this step.
   // Keep the planted boot fixed while the shoulders shift over it.
   const float *target=pilot+(k<0?27:30);
   c=origin+r*target[0]+f*target[1]+u*target[2];
   // Pivot on the ball of the foot at push-off and on the heel at contact.
   if(roll<0)c=c+u*(-sin1(roll)*.15f)+legF*((1-cos1(roll))*.15f);
   else if(roll>0)c=c+u*(sin1(roll)*.07f);
   if(pilot[4])c=c+(r*(k*.098f)-f*(k*.244f))*m.load;
   V leg=c-a,axis=norm(leg),pole=legF+legR*(.49f*k*m.load)+u*(1.2f*duck*mx(0,dot(axis,legF))),forward=norm(pole-axis*dot(pole,axis));
   if(duck)forward=norm(forward+legR*(k*.12f*duck));
   // Stand tall when still. Flex into the stride before the first step.
   float reach=mix(.406f,.424f,mx(m.walk,mx(m.load,m.brace)));
   b=mix(a,c,.5f)+forward*root(mx(.0016f,sq(reach)-.25f*dot(leg,leg)));
  }else if(pilot[4]&&m.swimming){
   float stroke=k*sin1(m.stroke),kick=sm(.2f,3,pilot[6]);
   b=a-u*(.32f-.22f*kick)+f*(.12f-.44f*kick)+r*(.06f*k)+u*(.109f*stroke);
   c=b-u*(.33f-.18f*kick)-f*(.14f+.2f*kick)+u*(.14f*k*sin1(m.stroke-.76f));
  }else if(pilot[4]&&pilot[7]&&!tuck&&!seat){
   float lead=.5f+.5f*k,ascent=sm(-.67f,.64f,m.rise);
   V ankle=a-u*(.795f-.11f*lead-.1f*ascent)
     +f*(k*(.165f+.092f*ascent)-.046f)+r*(k*.039f);
   // A long drop loses the tidy tuck. The legs tread air out of step.
   float tread=T*7.4f*(1-pilot[63])+(k>0?0:2.6f);
   ankle=mix(ankle,a-u*(.69f+.085f*sin1(tread))+f*(.24f*cos1(tread)-.03f)+r*(k*.09f),pilot[59]);
   c=mix(c,ankle,m.jump);
   // Reconstruct the knee from the boot so the shin doesn't stretch.
   V axis=norm(c-a),pole=f+r*(k*.16f);
   V knee=mix(a,c,.5f)+norm(pole-axis*dot(pole,axis))*root(mx(.0016f,sq(.424f)-.25f*dot(c-a,c-a)));
   b=mix(b,knee,pilot[7]*(1-fly));
  }
  if(pilot[42]&&m.freeHands){
   float lift=pilot[42];
   V goal=a-u*(k>0?.44f:.79f)+f*(k>0?.35f:-.19f)+r*(k*.05f);
   c=mix(c,goal,lift);
   V axis=norm(c-a),pole=f+r*(k*.19f);
   b=mix(a,c,.5f)+norm(pole-axis*dot(pole,axis))*root(mx(.0016f,sq(.424f)-.25f*dot(c-a,c-a)));
  }
  if(m.release>0&&pilot[4]){
   // Legs trail unevenly, then one boot reaches down before contact.
   float kick=sin1(T*5.3f+1.8f*k)*(1-m.brace);
   V thigh=norm(f*(.24f+.19f*k+.13f*kick)+r*(k*.14f)-u*.55f);
   V shin=norm(f*(-1.f)*(.33f+.12f*k+.1f*kick)+r*(k*.07f)-u*.47f);
   b=a+norm(mix(b-a,thigh*.42f,m.release))*.42f;
   c=b+norm(mix(c-b,shin*.42f,m.release))*.42f;
  }
  V side=r*k;
  V toe=norm(legF*(1-.61f*fly)-u*(.86f*fly));
  if(roll)toe=toe*cos1(roll)+norm(cross(legR,toe))*sin1(roll);
  V level=legR;
  if(duck){
   const float out=k*(.2f*duck+.1f*still),ahead=dot(toe,legF);
   toe=toe+legF*(ahead*(cos1(out)-1))+legR*(ahead*sin1(out));level=legR*cos1(out)-legF*sin1(out);
  }
  if(planted){
   // The sole lies on the ground, and the ankle stands square above it.
   const float *lie=pilot+(k<0?64:66);
   if(lie[0]||lie[1]){
    V n=norm(u-legF*lie[0]-legR*lie[1]);
    c=c+(n-u)*.111f;
    toe=norm(toe+u*(dot(toe,legF)*lie[0]));level=norm(legR+u*lie[1]);
   }
  }
  equipment::boots(b,c,toe,level,u);
  suitLeg(a,b,c,toe,level,k);
  if(dive){
   float ripple=load*(.078f*sin1(17*T+k)+.042f*sin1(33*T+2*k));
   V a=o+shoulderAxis*(k*.274f)-u*.293f;
   V b=a+norm(r*(k*mix(.34f,.18f,canopy))+f*(.06f+ripple)+u*(.014f+.22f*canopy))*.322f;
   V hand=b+norm(r*(k*mix(.12f,-.14f,canopy))+u*(.31f+.08f*canopy)+f*(-.13f+.27f*canopy+ripple))*.35f;
   sleeve(a,b,hand,k,canopy>.5f?1.1f:.45f);
   equipment::wrist(b,hand,k,r,f,u);
   if(canopy>.5f)rod(hand,a+u*.86f,.011f,.009f,gold,5);
  }else if(m.freeHands){
   V shoulder=o+shoulderAxis*(k*(style==11?.238f:.286f))-u*.294f;
   V hand,elbow;
   if(m.swimming){
    float a=k*sin1(m.stroke),drive=k*cos1(m.stroke);
    hand=shoulder+f*(.12f+.45f*a)+r*(k*(.29f-.22f*drive))+u*(.24f*drive-.11f);
   }else{
    // One glove braces against the ground, the other counterbalances.
    V low=shoulder+r*(.12f*k)+f*.11f-u*.54f;
    hand=mix(low,k>0?origin+f*.46f+r*.39f-u*1.63f:shoulder-f*.44f-r*.32f-u*.23f,
             sm(.46f,.98f,m.load));
   }
   elbow=mix(shoulder,hand,.5f)+r*(.108f*k)-f*.088f-u*.09f;
   if(pilot[42]){
    float reach=pilot[42];
    V grip=shoulder+f*(k<0?.46f:.32f)+r*(k*.1f)-u*(.45f+.12f*(1-reach));
    hand=mix(shoulder-u*.65f,grip,reach);
    V axis=norm(hand-shoulder),pole=r*k-f*.35f;
    elbow=mix(shoulder,hand,.5f)+norm(pole-axis*dot(pole,axis))*root(mx(.001f,sq(.34f)-.25f*dot(hand-shoulder,hand-shoulder)));
   }
   if(pilot[41]&&!m.release&&m.brace<.65f){
    float breath=.036f*sin1(T*2.7f+k*.52f);
    elbow=shoulder+norm(r*(k*.54f)-u*.76f-f*.34f)*.33f;
    hand=elbow+norm(f*.73f+r*(k*.19f)-u*(.46f+breath))*.35f;
   }
   if(m.release>0){
    // Sweep back from the flying reach. The wrists lag the shoulders,
    // then both arms come forward as the boots approach the ground.
    float phase=T*(5.1f+.63f*k)+k*2.1f;
    float sweep=mix(2.6f-2.94f*fly,2.14f,m.release);
    V reach=u*cos1(sweep)+f*sin1(sweep);
    V upper=norm(reach+r*(k*(.19f+.65f*m.release))-f*(m.release*(1.33f+.35f*sin1(phase))));
    V lower=norm(reach+r*(k*(.62f*m.release-.08f))+u*(m.release*(.57f+.43f*sin1(phase-.9f)))-f*m.release);
    V arm=norm(mix(upper,norm(elbow-shoulder),m.brace));
    V wrist=norm(mix(lower,norm(hand-elbow),m.brace));
    elbow=shoulder+arm*.32f;
    hand=elbow+wrist*.34f;
   }
   if(pilot[48]>0){
    const float *p=pilot+(k<0?51:55);
    V loose=shoulder+r*(k*.17f)+f*.16f-u*.46f,grip=origin+r*p[0]+f*p[1]+u*p[2];
    V arm=mix(loose,grip,p[3])-shoulder;
    float span=root(mx(.0001f,dot(arm,arm)));if(span>.645f)arm=arm*(.645f/span);
    hand=shoulder+arm;
    V axis=norm(arm),pole=r*(k*.62f)-f*.5f+u*.12f;
    elbow=mix(shoulder,hand,.5f)+norm(pole-axis*dot(pole,axis))*root(mx(.001f,sq(.333f)-.25f*dot(arm,arm)));
    equipment::wrist(elbow,hand,k,r,f,u);
    // The palm lies flat on the edge with the fingers over it.
    V line=norm(hand-elbow),along=norm(mix(line,f*.95f-r*(.18f*k)-u*.1f,p[3]));
    V in=norm(mix(figure::across(r*(-.86f*k)-f*.5f,line,u),u*-1.f,p[3]));
    suitArm(shoulder,elbow,hand,k,r);
    figure::open(hand+along*.052f,along,in,mix(.5f,.26f,p[3]),k,gloves(style,false),elbow);
    continue;
   }
   equipment::wrist(elbow,hand,k,r,f,u);
   sleeve(shoulder,elbow,hand,k,m.swimming?.12f:.4f);
  }else if(fly>0){
   if(flightGrip(k))continue;
   V shoulder=o+r*(k*(style==11?.238f:.282f))-u*.308f;
   float stretch=2.6f-2.94f*fly;
   V reach=norm(u*cos1(stretch)+f*sin1(stretch)+r*(k*.19f));
   V elbow=shoulder+reach*.332f+r*(.044f*k);
   V fist=elbow+reach*.382f-r*(.071f*k)+f*.022f;
   equipment::wrist(elbow,fist,k,r,f,u);
   sleeve(shoulder,elbow,fist,k,1.25f);
  }else if(saddle){
   V shoulder=o+r*(k*(style==11?.238f:.276f))-u*.302f;
   V elbow=shoulder-u*.283f+f*.055f+r*(k*.018f);
   V grip=hip+f*.326f+u*.188f+r*(k*.168f);
   grip=mix(grip,shoulder-u*.62f+f*.04f,sm(.32f,1.f,stepOff));
   elbow=elbow+f*(arc*.105f);
   equipment::wrist(elbow,grip,k,r,f,u);
   sleeve(shoulder,elbow,grip,k,1.25f);
  }else if(pilot[4]&&(carry::active()?k<0&&carry::target().mode==1:
         !(k==1&&pilot[22])&&(k==-1?params[180]==0:!params[248]&&!params[182]))){
   V a=o+shoulderAxis*(k*(style==11?.238f:(style?.266f:.296f)))-u*.294f,b=a-u*.31f-f*(.05f+.12f*phase);
   b=b+r*(.24f*k*tuck)+u*(.20f*tuck)+f*(.165f*sweep-.14f*bend);
   V hand=b+f*(.21f-.165f*phase)+u*(.26f*sweep-.222f+.15f*bend)+r*(.115f*k*tuck);
   hand=hand+u*(.12f*m.run);
   if(m.run>0){
    // Runners hold a right angle at the elbow and drive from the shoulder.
    float drive=.08f-.92f*phase;
    V upper=norm(f*sin1(drive)-u*cos1(drive)+r*(k*(.20f+.10f*mx(0,phase))));
    V lower=norm(f*cos1(drive+.22f)+u*sin1(drive+.22f)-r*(k*(.12f+.26f*mx(0,-phase))));
    b=mix(b,a+upper*.31f,m.run);hand=mix(hand,b+lower*.31f,m.run);
   }
   if(m.jump>0){
    // Opposite arm drives forward, then both elbows open for balance.
    float drive=sm(-.8f,.6f,m.rise);
    V upper=norm(r*(k*(.6f-.36f*drive))-u*.76f-f*(k*.81f*drive+.08f));
    V lower=norm(f*(.68f-.26f*k*drive)+r*(k*(.57f-.46f*drive))+u*(.18f-.61f*k*drive));
    b=mix(b,a+upper*.32f,m.jump);
    hand=mix(hand,b+lower*.34f,m.jump);
    if(pilot[59]>0){
     // Arms wide and circling for balance, until the ground is close.
     float turn=T*6.3f*(1-pilot[63])+k*1.9f,w=pilot[59]*(1-m.brace)*m.jump;
     upper=norm(r*k+u*(.12f+.42f*sin1(turn))+f*(.46f*cos1(turn)));
     lower=norm(r*(k*.52f)+u*(.66f+.34f*sin1(turn-.7f))+f*(.52f*cos1(turn-.7f)));
     b=mix(b,a+upper*.32f,w);hand=mix(hand,b+lower*.33f,w);
    }
   }
   float brace=ab(pilot[18]);
   if(brace>0){
    b=mix(b,a-u*.238f+f*.184f+r*(.112f*k),brace);
    hand=mix(hand,a-u*.556f+f*.316f+r*(.075f*k),brace);
   }
   if(seat>0){
    if(pilot[20]>0){
     b=mix(b,a-u*.289f+f*.056f,seat);
     hand=mix(hand,hip+f*.29f+u*.126f+r*(k*.145f),seat);
    }else{
     b=mix(b,a-u*.278f+f*.126f,seat);
     hand=mix(hand,a-u*.182f+f*.461f-r*(k*.044f),seat);
    }
   }
   // In a storm the left forearm comes up before the eyes.
   const float ward=k<0?pilot[71]*(1-seat)*(1-.8f*m.run)*(1-m.jump):0;
   if(ward>0){
    const float gust=.016f*sin1(T*7.9f)*pilot[75];
    hand=mix(hand,a+u*(.285f+gust)+f*(.335f-gust)-r*(k*.20f),ward);
   }
   V arm=hand-a,axis=norm(arm),pole=mix(r*(k*.45f)-f-u*.25f,r*(k*.8f)-u*.7f+f*.2f,ward);
   V elbow=mix(a,hand,.5f)+norm(pole-axis*dot(axis,pole))*root(mx(.001f,sq(.303f)-dot(arm,arm)*.25f));
   b=mix(b,elbow,mx(ward,.78f*(1-seat)*(1-brace)*(1-.85f*mx(m.run,pilot[59]))));
   equipment::wrist(b,hand,k,r,f,u,params[248]!=5);
   sleeve(a,b,hand,k,.42f+.38f*m.run);
  }
 }
 if(pilot[4])equipment::body(o,hip,shoulderAxis,u,pilot[21]?f*cos1(pilot[21])+r*sin1(pilot[21]):f,!style);
 {
  auto &d=person::doll;
  d.whole=pilot[4]>0;d.eyes=o;d.hips=hip;d.across=shoulderAxis;d.up=u;d.pace=m.pace;
  d.sit=saddle?1-stepOff:seat;d.gaze=pilot[21]?f*cos1(pilot[21])+r*sin1(pilot[21]):f;
 }
 if(style||!pilot[4])return;
 V back=o-(f*cos1(m.twist)-r*sin1(m.twist))*(.228f-.085f*fly);
 rod(back-u*.695f,back-u*.275f,.174f,.177f,dark,7);
 for(int i=0;i<3;i++)rod(back-u*(.411f+.062f*i),back-u*(.433f+.062f*i),.18f,.18f,i?panel:gold,7);
 // Lift the chin toward the horizon and keep the helmet clear of the pack.
 o=o-f*(.168f*fly);
 oval(o-u*.075f,{.176f,.174f,.213f},panel,9);
 V gaze=pilot[21]?f*cos1(pilot[21])+r*sin1(pilot[21]):f;
 oval(o+gaze*.081f+u*(.10f*fly-.053f),{.154f,.152f,.124f},rgb(kit.glass),8);
 flightKit(kit,o,hip,norm(cross(u,shoulderAxis)),shoulderAxis,u,back,gaze);

 rod(o-u*.236f,o-u*.20f,.156f,.156f,gold,9);
}
}
namespace motor {void show(V floor,V f,V r,V u,int style,float squash,V shove,V paint,float distance);}
namespace grove {
#include "buggy.h"
// The same seeds are shown in the player's palm and in planted soil.
// The ridged sunflower hull, flattened tomato seed and round radish
// each have a different silhouette even in the shade.
U seedTint[64]; // a crop's own seed colour, if the page gave one
void seedModel(int type,V p,V a,V b,V n,float k){
 V tip=p+a*k;
 if(type>=3){
  // Larger kernels, tubers, beans, flat squash seeds and tiny berry pips.
  bool pod=type==18||type==19,flat=type>=12&&type<=17;
  U colors[]={0xb97934,0xe6d789,0xffbc35,0xb24a53,0x433145,0xffedcb,0x974c51,0xb3824e,0xbe6956,0xf2d98c,0xd29359,0xf6f0ca,0xffe4ae,0x483038,0xe5c682,0x87c445,0xb63c48,0xdeb561,0x665340,0x594535,0x3b3c51};
  V tint=rgb(seedTint[type&63]?seedTint[type&63]:colors[(type-3)%21]);
  float w=pod?.75f:flat?.56f:type>=20?.33f:.65f;
  rod(p-a*k,p-a*(.2f*k),.18f*k,w*k,tint*.81f,8);
  rod(p-a*(.2f*k),tip,w*k,(pod?.48f:.08f)*k,tint,8);
  V seam=p+n*(w*k*.93f);
  rod(seam-a*(.35f*k),seam+a*(.36f*k)-n*(.2f*k),.094f*k,.052f*k,mix(tint,rgb(0xffecbb),.63f),5);
 }else if(type==2){
  V dark=rgb(0x353142),line=rgb(0xebd5ae);
  rod(p-a*k,p-a*(.41f*k),.16f*k,.48f*k,dark,9);
  rod(p-a*(.41f*k),tip,.48f*k,.054f*k,dark,9);
  for(int j=-1;j<=1;j++){
   V v=b*(.18f*j)+n*(j?.43f:.48f);
   rod(p+(v-a*.41f)*k,tip-a*(.16f*k)+v*(.19f*k),.058f*k,.021f*k,line,5);
  }
 }else if(type==1){
  rod(p-n*(.17f*k),p+n*(.1f*k),.69f*k,.75f*k,rgb(0xe99643),9);
  rod(p+n*(.1f*k),p+n*(.24f*k),.75f*k,.51f*k,rgb(0xffdd88),9);
  rod(p+n*(.1f*k),tip,.46f*k,.035f*k,rgb(0xffcd68),7);
  rod(p+n*(.25f*k),p+(a*.39f+n*.25f)*k,.12f*k,.06f*k,rgb(0xc87132),6);
 }else{
  oval(p,V{.67f,.63f,.61f}*k,rgb(0xb65233),8);
  rod(p+(n*.6f-a*.2f)*k,p+(n*.59f+a*.25f)*k,.093f*k,.13f*k,rgb(0xffbf72),7);
 }
}
float equippedHoe=1,openPalm=1;
V seedBed;
API(seedAim) void seedAim(float x,float y,float z){seedBed={x,y,z};}
API(hoeLift) void hoeLift(float tool,float hand){
 equippedHoe=sm(0,1,tool);openPalm=sm(0,1,hand);
}
// Mode, trigger, lean, wind and the actual screen and muzzle anchors.
float instrument[12];
API(toolPose) float* toolPose(){return instrument;}
#include "pocket.h"
API(woodTool) void setWoodTool(int tool){woodTool=tool;}
// Player-eye relative contact, stroke tangent, outward normal,
// engagement, cycle, pass number and feed. Shared by both renderers.
float sawing[13];
API(sawPose) float* sawPose(){return sawing;}
V handSaw(V edge,V along,V rise){
 toolkit::draw(toolkit::Saw,edge,along,rise);
 return edge-along*.405f+rise*.084f;
}
// A few short-lived curls per pass. Evaluate their motion from the
// stroke clock so frame rate never increases the particle count.
void sawCurls(V origin,V along,V rise,float phase){
 V side=cross(along,rise);
 for(int i=0;i<5;i++){
  float age=(phase-.18f-i*.097f)*.502f;
  if(age<0||age>.205f)continue;
  float seed=13*i+37*sawing[11],sign=i%2?-1.f:1.f;
  V v=rise*(.84f+.39f*rand1(seed+2))+side*(sign*(.56f+.46f*rand1(seed)))+along*(i<4?.34f:-.24f);
  V p=origin+v*age-V{0,0,4.905f*age*age};
  float r=(.017f+.012f*rand1(seed+7))*sm(.205f,.12f,age),spin=age*29+seed;
  V a=(along*cos1(spin)+rise*sin1(spin))*r,b=side*(r*.42f),curl=rise*(r*.49f);
  V col=rgb(i%2?0xe6b375:0xffda99);
  surface(p-a+curl,p-b,p+b,col);
  surface(p-b,p+b,p+a+curl,col*.78f);
 }
}
// Weight in the hands. They trail a quick look, dip on landing and lift a new
// tool into view. The heavier it is (pilot[68], from things.heave), the later
// it follows and the further it swings on. Everything fades out before a strike reaches its mark, and
// a skipped or repeated frame starts from rest.
struct Heft {
 float at=-1,yaw=0,pitch=0,x=0,y=0,vx=0,vy=0,drawn=-9,roll=0;int tool=-1;
 V offset(V right,V up,V front){
  float dt=T-at,a=angleOf(front.x,front.y),b=front.z;
  int now=int(params[248])+(params[182]?100+100*woodTool:0)+(params[180]?1000:0)+(portable::task[0]==-1?10000*int(portable::task[1]):0);
  const float pace=pilot[68]>0?pilot[68]:18,late=mx(1,mn(1.6f,15/pace));
  if(dt<0||dt>.2f){x=y=vx=vy=0;drawn=T-9;tool=now;}
  else if(dt>.0001f){
   float turn=a-yaw;turn-=TAU*fl(turn/TAU+.5f);
   float walk=sat(params[129]*.28f);
   // A strong wind pushes at whatever the hands hold.
   const float gale=pilot[75]*pilot[75],tug=gale*(.6f+.4f*sin1(T*6.7f)*sin1(T*2.9f+1));
   float goalX=.045f*pilot[73]*tug+late*mx(-.050f,mn(.050f,-.011f*turn/dt))+.018f*walk*sin1(pilot[5]-.35f);
   float goalY=.018f*gale*sin1(T*8.3f)*sin1(T*3.1f)+late*(mx(-.040f,mn(.040f,-.013f*(b-pitch)/dt))-.085f*pilot[33])-.030f*pilot[35]-.030f*sprint()+pilot[59]*(.035f+.012f*sin1(T*9*(1-pilot[63])));
   const int n=1+int(dt*100);const float h=dt/n,slow=mn(1,.70f+.02f*pace);
   for(int i=0;i<n;i++){
    vx+=(pace*pace*(goalX-x)-2*slow*pace*vx)*h;x+=vx*h;
    vy+=(pace*pace*(goalY-y)-2*slow*pace*vy)*h;y+=vy*h;
   }
   if(tool!=now)drawn=T;
  }
  at=T;yaw=a;pitch=b;tool=now;
  float calm=1-strokes.read().away;
  float lift=1-sm(0,.32f*late,T-drawn);
  // The shoulders turn against the hips, so a carried tool also tips.
  roll=(.016f*sat(params[129]*.28f)+.026f*sprint())*sin1(pilot[5]-.5f)*calm*(1-sat(sawing[9]));
  return (right*x+up*(y-.34f*lift*lift))*(calm*(1-sat(sawing[9])));
 }
} heft;
// Tools are posed on an upright suit. In flight, carry the finished arm
// and tool through the same turn and lean as the body.
void leanGear(){
 if(flightFrom<0)return;
 const Lean lean;
 int out=flightFrom;
 for(int i=flightFrom;i+2<count;i+=3){
  const bool still=i>=leanSkip[0]&&i<leanSkip[1];bool ahead=true;
  for(int j=0;j<3;j++){
   V p=verts[i+j].p;
   if(!still)p=projectRay(lean.place(right*p.x+up*p.y+front*p.z));
   ahead&=p.z>.055f;
   verts[out+j]={p,verts[i+j].c};
  }
  if(ahead)out+=3;
 }
 count=out;flightFrom=-1;leanSkip[0]=leanSkip[1]=0;
 const V hub=projectRay(lean.place({}));
 auto lay=[&](V p){return projectRay(lean.place(right*p.x+up*p.y+front*p.z));};
 for(int i=flightPose;i<toolkit::posed;i++){auto &t=toolkit::poses[i];t.at=lay(t.at);t.x=lay(t.x)-hub;t.y=lay(t.y)-hub;t.z=lay(t.z)-hub;}
 for(auto &h:toolkit::palms)if(h.shown)for(int i=0;i<17*4;i++){
  float *m=h.bone+4*i;const bool joint=i%4==3;const float size=joint?.01f:1;
  V q=lay({m[0]*size,m[1]*size,-m[2]*size});q=(joint?q:q-hub)*(1/size);m[0]=q.x;m[1]=q.y;m[2]=-q.z;
 }
 if(pocket::live)for(V &p:pocket::glass)p=projectRay(lean.place(right*p.x+up*p.y+front*p.z));
 if(lamps::source[15]){
  V p=lean.place(lamps::point(12));
  lamps::source[12]=p.x;lamps::source[13]=p.y;lamps::source[14]=p.z;
 }
}
// Set while a crew member borrows the rig. Their tools follow their own aim,
// never the tilt of the camera that happens to be watching them.
bool guestStance=false;float guestPitch=0;
// First vertex of the foreground: what the player holds up to the eye. Both
// renderers bring it forward in depth, so a trunk or a wall that the arm
// passes through never cuts it into pieces.
constexpr int Nothing=1<<30;
int inFront=Nothing;
API(foreground) int foreground(){return mn(inFront,count);}
// The player's own hands as last seen in first person, for God mode to take
// over: half the height and width of the view at one metre, a flag for suit
// flight, how light falls on them, eight colours, then for the left and the
// right hand a flag and a matrix for each of the 17 bones.
struct OwnHands {
 float data[48+2*273],look; // `look` is the outfit and skin last drawn, as in pilot[40]
 void start(){data[48]=data[48+273]=0;data[0]=viewScale;data[1]=aspect;data[2]=pilot[41];}
 void keep(int k){
  float *o=data+48+(k>0?273:0);o[0]=1;
  figure::Hand::last.write(o+1,[](V v,bool place){
   if(place)return modelCam(v)*100;
   return projectRay(geographic(v));
  });
 }
 void lend(int k){
  auto &h=toolkit::palms[k>0];const float *o=data+48+(k>0?273:0);
  h.shown=1;h.lens=1;h.near=inFront<=count;memcpy(h.bone,o+1,sizeof h.bone);
 }
} ownHands;
API(heldHands) float *heldHands(){
 people::disguise(0);
 // The page clears the pose while its camera is away from the player.
 const float sent=pilot[40];pilot[40]=ownHands.look;
 const int style=styleIndex(int(pilot[40]));const auto kit=livery(style);const auto g=gloves(style,true);
 float *o=ownHands.data+3;
 auto put=[&](V v){*o++=v.x/255;*o++=v.y/255;*o++=v.z/255;};
 const V none=light({0,0,0},0);
 put(none);put(light({255,255,255},0)-none);put(light({255,255,255},1)-light({0,0,0},1));
 put(g.hide);put(g.pad);put(g.trim);put(g.bare?mix(g.hide,rgb(0xffe2d2),.20f):mix(g.hide,g.pad,.35f));
 put(rgb(kit.cloth));put(rgb(style?kit.shell:0x87a9b1));put(rgb(kit.sole));put(rgb(kit.trim));
 pilot[40]=sent;
 return ownHands.data;
}
void handGeometry(){
 Supple rig;
 if(!guestStance){people::disguise(0);if(pilot[0])ownHands.look=pilot[40];}
 instrument[5]=0;pocket::clear();
 // Survey is an independent lens. Never mark the camera as a walking
 // player, which would wake wildlife and change local collision queries.
 if(!params[128]&&pilot[0]!=4)return;
 LocalRig tile;modelTail=cameraTail;
 person::doll.start(styleIndex(int(pilot[40])));person::Finish whenDone;
 V body=eye-modelTile-V{pilot[1],pilot[2],pilot[3]};
 if(pilot[0]==2){buggy(body);modelTail={};return;}
 if(pilot[0]==3)dropZone(body);
 space(eye,0,1,0);
 Motion motion;
 if(pilot[0]&&!portable::task[0]&&(pilot[4]||pilot[19]||front.z<-.42f))legs(body,motion);
 if(!pilot[4])person::doll.finish(); // Your own legs lie behind the hands.
 if(!pilot[4]&&!guestStance)ownHands.start();
 // Hands and tools at the eye are closer than anything they can bump into.
 // A saw in its cut, a carried load and a held knot stay part of the world.
 if(!pilot[4]&&!guestStance&&pilot[0]<2&&sawing[9]<=0&&portable::task[0]<=0&&!carry::active())inFront=count;
 if(pilot[0]>=3||(pilot[10]>0&&!flightGrip(1)&&!flightGrip(-1))||pilot[19]||motion.freeHands||pocket::state[2]&&!pilot[4]){modelTail={};return;}
 if(pilot[0]&&pilot[23]){
  V r=norm(V{right.x,right.y,0}),f={-r.y,r.x,0};
  // In first person only the carried gear sways, never the ray or camera.
  body=body+weightShift(r,f)*(pilot[4]?1.f:.18f);
 }
 float tip=0;
 if(!pilot[4]&&pilot[0]==1){
  V sway=heft.offset(right,up,front);
  // A held patient, seam or knot is fixed in the world, not in the hands.
  if(portable::task[0]<=0&&!carry::active()){body=body+sway;tip=heft.roll;}
 }
 // Tools must rotate with the stationary body, not the orbiting lens.
 const float turn=pilot[23]&&pilot[4]?pilot[11]:0;
 auto heldAxis=[&](V v){
  if(!turn)return v;
  return V{v.x*cos1(turn)+v.y*sin1(turn),v.y*cos1(turn)-v.x*sin1(turn),v.z};
 };
 V lensR=right,lensF=front,lensU=up;
 V right=heldAxis(lensR),front=heldAxis(lensF),up=heldAxis(lensU);
 V horizontal=norm(V{right.x,right.y,0}),forward={-horizontal.y,horizontal.x,0};
 if(guestStance){
  right=horizontal;front=forward*cos1(guestPitch)-V{0,0,sin1(guestPitch)};up=cross(right,front);
 }
 if(pilot[10]>0){
  // Level the grip. The suit's own lean supplies the direction of travel.
  const float level=sat(2*pilot[10]);
  right=norm(mix(right,horizontal,level));front=norm(mix(front,forward,level));up=cross(right,front);
  flightFrom=count;flightPose=toolkit::posed;flightBody=geographic(body-eye+modelTile);guard=3;
 }
 if(tip){right=norm(right+up*tip);up=cross(right,front);}
 V chest=body+motion.offset(horizontal,forward,motion.chest);
 auto at=[&](float a,float b,float depth){
  return body+front*depth+right*(a*depth*mn(aspect,.96f))+up*(b*depth*viewScale);
 };
 float bob=carryBob();
 space(eye,0,1,0);
 int style=styleIndex(int(pilot[40]));auto kit=livery(style);
 // A handle direction closes the fingers around it. Without one the hand is
 // empty: a negative radius lays it flat and a larger curl makes a fist.
 // Aim overrides both with the way the fingers point and the palm faces.
 figure::Glove leather=gloves(style,true);leather.size*=1.1f;
 auto glove=[&](V hand,V wrist,float side=0.f,V handle={},float radius=.028f,float curl=.42f,const V *slab=nullptr,const V *aim=nullptr){
  int k=side?(side>0?1:-1):dot(hand-body,right)>0?1:-1;
  if(pilot[4]){
   V shoulder=chest+motion.across(horizontal,forward)*(k*(style==11?.238f:.286f))-V{0,0,.294f};
   V delta=hand-shoulder,axis=norm(delta);
   V pole=right*(k*.61f)-V{0,0,1}-forward*(.32f+motion.wind);
   wrist=mix(shoulder,hand,.48f)+norm(pole-axis*dot(pole,axis))*root(mx(.003f,sq(.349f)-.25f*dot(delta,delta)));
   if(!slab&&dot(handle,handle)>.01f)wrist=figure::elbowRound(shoulder,hand,handle,wrist);
   figure::Glove work=gloves(style,false);
   V root;
   if(slab)root=figure::cradle(hand,slab[0],slab[1],pocket::Half,pocket::Thick,pocket::state[0],k,work);
   else if(dot(handle,handle)>.01f)root=figure::grip(hand,handle,wrist,radius,k,work);
   else{V along=norm(hand-wrist),in=figure::across(right*(-.8f*k)-V{0,0,.6f},along,up);root=figure::open(hand,along,in,curl,k,work,wrist);}
   equipment::wrist(wrist,root,k,right,front,up);
   suitArm(shoulder,wrist,root,k,right);
   return;
  }
  V root;const int bare=count;
  if(!slab&&dot(handle,handle)>.01f)wrist=figure::elbowFor(hand,handle,wrist,k,right,up,front,.27f);
  if(slab)root=figure::cradle(hand,slab[0],slab[1],pocket::Half,pocket::Thick,pocket::state[0],k,leather);
  else if(dot(handle,handle)>.01f)root=figure::grip(hand,handle,wrist,radius,k,leather);
  else{
   V along=norm(norm(hand-wrist)*.55f+front*.72f+up*.12f-right*(.16f*k));
   V in=norm(up*(-.86f)-right*(.42f*k)+front*.2f);
   if(radius<0){along=norm(front*.62f-right*(.62f*k)+up*.16f);in=norm(up+front*.18f);}
   if(aim){along=aim[0];in=aim[1];}
   root=figure::open(hand,along,in,curl,k,leather,wrist);
  }
  ownHands.keep(k);
  // The card has a finer copy of this hand and its sleeve.
  const bool finer=toolkit::openHand()&&leather.bare;
  if(finer){count=bare;ownHands.lend(k);}
  // The first-person sleeve is the same forearm, seen from behind its elbow.
  equipment::wrist(wrist,root,k,right,front,up);
  if(finer)return;
  V d=root-wrist;float len=::root(dot(d,d));V axis=d*(1/mx(.01f,len));
  V cloth=rgb(kit.cloth),shell=rgb(style?kit.shell:0x87a9b1),ink=rgb(kit.sole),gold=rgb(kit.trim);
  V across=figure::across(right,axis,up);
  // Run the sleeve past the elbow and out of view, but never behind the eye.
  float cut=len-.80f,ahead=dot(axis,front);
  if(ahead>.02f)cut=mn(len-.40f,mx(cut,(.20f-dot(wrist-body,front))/ahead));
  figure::Band q[17]={{cut-.055f,0,0,0,cloth},{cut-.045f,.040f,.038f,0,cloth},{cut-.028f,.056f,.053f,0,cloth},{cut-.0278f,.059f,.056f,0,ink},
   {cut-.012f,.064f,.061f,0,ink},{cut-.0118f,.062f,.059f,0,shell},{cut+.03f,.076f,.072f,0,shell}};
  const V suit[]={cloth,shell,ink,gold};int rows=7;
  for(auto &c:figure::sleeve)q[rows++]={len+c.at,c.w,c.d,0,suit[c.suit]};
  figure::loft(wrist,axis,across,q,rows,14);
 };
 // Hold the actual moving object, with a bounded two-link reach when
 // passing a product between a deep shelf and a cart or the truck bed.
 if(carry::active()){
  auto h=carry::target();
  V target=V{h.x-X,h.y-Y,h.z}-cameraTail;
  for(int k=h.mode==1?1:-1;k<=1;k+=2){
   V hold=target+horizontal*(h.mode==3?.202f*k:h.mode==2?h.width*.5f*k:h.width*.245f);
   if(h.mode!=3)hold=hold-V{0,0,h.height*.42f}-forward*.024f;
   V shoulder=chest+horizontal*(.286f*k)-V{0,0,.294f};
   V delta=hold-shoulder;
   if(dot(delta,delta)>.75f*.75f)hold=shoulder+norm(delta)*.75f;
   V resting=shoulder+forward*.29f-V{0,0,.438f};
   V grip=mix(resting,hold,h.weight);
   V wrist=grip-front*.268f+right*(k*.137f)-up*.157f;
   // Palms press on the sides of a wide load. One that is held from below
   // or by one hand lies in the fingers.
   const V hug[]={norm(front*.80f+up*.34f-right*(.22f*k)),norm(right*(h.mode==1?-.35f*k:-1.f*k)+up*(h.mode==1?.9f:.28f))};
   // A cart has a bar to close the fingers around.
   if(h.mode==3)glove(grip,wrist,k,right*(-1.f*k),.017f);
   else glove(grip,wrist,k,{},0,.16f,nullptr,hug);
  }
  modelTail={};return;
 }
 // The hand translates. The tool rotates as a rigid body in a near-sagittal
 // plane, crossing the sight line on the same frame as the gameplay hit.
 const Swing swing=strokes.read();
 V leftCuff={}; // Where the elbow of a second hand on the handle is.
 auto stroke=[&](V& g,V& axis,V& edge,V& cuff){
  if(params[182]&&!woodTool)axePose(swing,guestStance?guestDown:strokes.down,body,front,right,up,bob,g,axis,edge,cuff);
  else if(params[248]==2&&longBlade)longPose(swing,guestStance?guestLow:strokes.low,body,front,right,up,bob,g,axis,edge,cuff,leftCuff);
  else if(params[248]==2)swordPose(swing,body,front,right,up,bob,g,axis,edge,cuff);
  else swingPose(swing,true,body,front,right,up,bob,g,axis,edge,cuff);
  if(pilot[4]){
   // Chamber the axe behind the right shoulder and turn the shoulders
   // through contact. Offsets vanish exactly at the gameplay hit.
   float rest=1-swing.away;
   g=g+right*(.132f*rest-.32f*motion.follow)+forward*(.06f*rest-.36f*motion.wind)
      +V{0,0,-.29f*rest+.27f*motion.wind-.19f*motion.follow};
   float turn=.51f*motion.wind-.54f*motion.follow;
   axis=norm(axis+right*turn);
   edge=norm(edge-axis*dot(axis,edge));
  }
 };
 // Bring the edge onto the marked ray at contact: it sits `high` up the shaft and
 // `out` along the bit. Move the grip and cuff together, keeping the tool rigid
 // throughout. The mark may change with the cut, so the blow keeps the aim it
 // landed with.
 auto land=[&](V ray,float high,float out,V &g,V &cuff){
  const float t=Stroke::phase(),depth=dot(ray,front);
  if(t>0&&t<1&&(t<Stroke::mark()||!strokes.aimed)&&depth>.12f){
   ray=inSight(ray,front,up);
   Swing mark;mark.hand.drive=mark.head.drive=mark.away=1;
   V hand,shaft,bit,arm,other;
   if(params[182]?woodTool:params[248]==7)swingPose(mark,true,{},front,right,up,bob,hand,shaft,bit,arm);
   else if(params[248]==2&&!longBlade)swordPose(mark,{},front,right,up,bob,hand,shaft,bit,arm);
   else if(params[248]==2)longPose(mark,params[250]==1,{},front,right,up,bob,hand,shaft,bit,arm,other);
   else axePose(mark,strokes.fell,{},front,right,up,bob,hand,shaft,bit,arm);
   const V edge=hand+shaft*high+bit*out,off=ray*mn(1.f,dot(edge,front)/depth)-edge;
   strokes.aim[0]=dot(off,right);strokes.aim[1]=dot(off,up);strokes.aim[2]=dot(off,front);
   // Lifting the pickaxe all the way would bring the sleeve up to the eye.
   if(!params[182]&&params[248]==7){strokes.aim[1]*=.3f;strokes.aim[2]=0;}
   strokes.aimed=true;
  }
  if(strokes.aimed){
   const V shift=(right*strokes.aim[0]+up*strokes.aim[1]+front*strokes.aim[2])*(swing.hand.drive*(1-swing.drop));
   g=g+shift;cuff=cuff+shift;leftCuff=leftCuff+shift;
  }
 };
 if(pocket::held()){
  const float raise=pocket::state[1];
  V c,face;
  if(pilot[4]){
   c=chest+horizontal*.13f+forward*.40f-V{0,0,.17f-.05f*raise};
   face=norm(V{0,0,.55f}-forward);
  }else{
   // Beside the view for the camera, in front of the eyes for the album.
   c=at(mix(.70f,.12f,raise),mix(-.29f,-.10f,raise)+pocket::state[12]+bob,mix(.42f,.315f,raise));
   face=norm(norm(body-c)-front*1.4f);
  }
  V top=figure::across(up+right*mix(.05f,.02f,raise),face,up),slab[]={top,face};
  pocket::body(c,top,face,rgb(0x2f8f8a),rgb(0xf0b04c),!pilot[4]);
  if(!pilot[4])pocket::aim(c,top,face);
  glove(c,at(mix(.92f,.72f,raise),-1.52f,.36f),1,{},0,0,slab);
  modelTail={};return;
 }
 if(params[248]==15){
  const V brass=toolkit::brass;
  if(params[250]<0){
   V g,shaft,edge,wrist;
   swingPose(swing,false,body,front,right,up,bob,g,shaft,edge,wrist);
   // Use the same inboard swing plane and rest angle as the pickaxe.
   V lower=up*(.68f*(1-equippedHoe));
   g=g-lower;wrist=wrist-lower;
   toolkit::draw(toolkit::Hoe,g,edge,shaft);
   glove(g,wrist,1,shaft,.028f);
  }else if(params[250]<24){
   // A cupped gardening glove in the lens frame, with a separate thumb,
   // tapering knuckles and a shallow centre to cradle the selected crop.
   float lift=.75f*(1-openPalm),t=sat(params[249]);
   // Both cameras use the right hand. Wind the wrist back, open the
   // fingers rapidly, then let the arm follow through past release.
   if(pilot[4])right=horizontal;
   struct Cast { V palm,along,out; float roll; };
   auto cast=[&](float u)->Cast{
    float wind=sm(0,.16f,u)*sm(.32f,.16f,u);
    float reach=sm(.13f,.39f,u)*sm(1,.45f,u)-.22f*wind;
    float roll=sm(.19f,.34f,u)*sm(.87f,.44f,u);
    float flick=.13f*sm(.14f,.28f,u)*sm(.52f,.30f,u);
    V palm=at(.385f-.20f*reach,-.55f+bob+.17f*reach+flick-.11f*roll-lift,.55f+.17f*reach);
    V out=norm(up-front*1.21f),along=norm(front+up*1.21f);
    if(pilot[4]){
     palm=chest+horizontal*(.31f-.12f*reach)+forward*(.36f+.25f*reach)-V{0,0,.53f+.08f*roll-flick};
     out={0,0,1};along=forward;
    }
    along=norm(along+out*(.41f*wind-1.12f*roll));
    return {palm,along,norm(cross(right,along)),roll};
   };
   Cast hand=cast(t);
   V palm=hand.palm,along=hand.along,out=hand.out;
   float roll=hand.roll;
   V wrist=palm-along*.052f-out*.014f-right*.008f;
   const figure::Glove worn=gloves(style,true);
   V seam=worn.bare?rgb(kit.sole):rgb(0x693924);
   V sleeve=at(.63f,-1.29f-lift,.42f);
   if(pilot[4])glove(wrist,sleeve,1);
   else rod(sleeve,wrist,.057f,.036f,rgb(style?kit.cloth:0x294458),10);
   V cuff=norm(wrist-sleeve);
   rod(wrist-cuff*.038f,wrist,.043f,.039f,seam,12);
   rod(wrist-cuff*.032f,wrist-cuff*.025f,.044f,.044f,brass,12);
   // The hand cups the seeds and flattens as they leave it.
   V ax=axisX,ay=axisY,az=axisZ;
   axisX=right;axisY=along;axisZ=out;
   figure::open(palm,along,out,mix(.42f,.08f,roll),1,worn,sleeve);
   int crop=int(params[250]);
   float k=crop==10||crop==11?.016f:crop==5||crop==18||crop==19?.014f:crop>=20?.009f:.012f;
   for(int j=0;j<5;j++){
    float angle=.43f+j*2.4f;
    V a=along*cos1(angle)+right*sin1(angle);
    float height=crop==1?.003f:crop>=20?.004f:.54f*k;
    V p=palm+out*((j?.023f:.026f)+height)+along*.008f+a*(j?.027f:0);
    // One seed rolls across the fingertips, leaves the hand and
    // drops into the committed plot. The others stay in the palm.
    float size=k*(j?.94f:1.06f);
    if(!j&&t<1){
     float fly=sat((t-.29f)/.57f);
     V goal={seedBed.x-pilot[1],seedBed.y-pilot[2],seedBed.z-.016f};
     if(t<.86f){
      // After release, the seed follows its own arc to the planted bed.
      Cast launch=t<.29f?hand:cast(.29f);
      V from=launch.palm+launch.out*(.026f+height)+launch.along*(.008f+.081f*sm(.16f,.29f,t));
      p=mix(from,goal,fly)+V{0,0,.94f*fly*(1-fly)};
      size*=1+.27f*sin1(PI*fly);
     }else size*=sm(.86f,1,t);
    }
    if(size>.0001f)seedModel(crop,p,a,norm(cross(a,out)),out,size);
   }
   axisX=ax;axisY=ay;axisZ=az;
  }
  modelTail={};return;
 }
 if(portable::task[0]&&!pilot[4]){
  auto t=portable::task;
  V z={0,0,1},cotton=rgb(0xfff5ce),twine=rgb(0xebbb73),steel=rgb(0xd2eff8);
  V lw=at(-.59f,-1.27f,.39f),rw=at(.62f,-1.27f,.39f);
  // Reach in from the lower corners so the forearms frame the work.
  if(t[0]>0){lw=at(-1.12f,-1.2f,.34f);rw=at(1.12f,-1.2f,.34f);}
  if(t[0]<0){
   int kind=t[0]==-1?int(t[1]):0;
   float sway=.014f*sin1(T*3.1f)+bob;
   if(kind){
    // Orient the very same product mesh in the palm. Long handles go
    // across the fingers, with the tool head above the grip.
    bool tool=kind>=11||kind==1,staff=kind==8;
    V hand=at(.49f,-.66f+sway,.6f);
    V along=norm(up+front*.38f+right*.18f),side=norm(cross(along,front));
    if(tool){axisX=along;axisY=side;axisZ=cross(axisX,axisY);origin=hand+along*.11f;}
    else if(staff){axisZ=along;axisX=side;axisY=cross(axisZ,axisX);origin=hand-along*.22f;}
    else{
     axisX=right;axisY=forward;axisZ=z;
     // Loads rest on open palms, the wide ones between the two hands.
     const bool wide=kind==3||kind==9||kind==5;
     origin=hand+up*.030f+front*(wide?.052f:.012f)-right*(wide?.0715f:0.f);
    }
    portable::shape(kind,int(t[3])&1,int(t[3])&2);
    if(tool||staff){glove(hand,rw,1,along,.026f);glove(hand-along*.116f+right*(-.027f),lw,-1,along,.026f);}
    else{
     auto carried=[&](V at,V wrist,int k){
      const V tray[]={norm(front*.86f-right*(.34f*k)+up*.10f),norm(up-front*.10f-right*(.16f*k))};
      glove(at,wrist,k,{},0,.34f,nullptr,tray);
     };
     carried(hand,rw,1);
     if(kind==3||kind==9||kind==5)carried(hand-right*.143f,lw,-1);
    }
   }else{
    // Choosing at the table, or resting while the load waits over its spot.
    for(int i=-1;i<=1;i+=2)glove(t[0]==-2?at(i*.56f,-.76f+sway,.56f):at(i*.62f,-1.f+sway,.47f),i<0?lw:rw);
   }
   modelTail={};return;
  }
  const int mode=int(t[4]);
  const float a=t[0],work=sm(0,.2f,a)*sm(1,.83f,a),reach=sm(.26f,.74f,a);
  V joint=body+V{t[1],t[2],t[3]};
  V restL=at(-.52f,-.8f,.52f),restR=at(.52f,-.8f,.52f);
  auto atWork=[&](float x,float y,float h){return joint+right*x+forward*y+z*h;};
  // Carry held props through the approach and release with the wrist.
  auto grip=[&](V p){return mix(restR,p,work);};
  V left=atWork(-.176f,-.045f,.124f),hand=atWork(.16f,-.14f,.22f);
  auto blade=[&](V root,V tip){
   V d=norm(tip-root);
   rod(root-d*.11f,root+d*.054f,.026f,.024f,rgb(0x73391f),9);
   rod(root+d*.054f,root+d*.077f,.034f,.034f,twine,9);
   rod(root+d*.074f,tip,.036f,.002f,steel,5);
  };
  if(mode==6){
   // Roll gauze across the patient twice, press the end flat and tuck it.
   float p=sm(.12f,.84f,a),arc=p*PI*4;
   hand=atWork(.23f*cos1(arc),p*.21f-.16f,.158f+.104f*sin1(arc));
   left=atWork(-.18f+.1f*sm(.71f,.91f,a),-.016f,.146f);
   V roll=grip(hand)+forward*.052f;
   rod(roll-forward*.047f,roll+forward*.047f,.063f,.063f,cotton,12);
   rod(roll-forward*.049f,roll-forward*.051f,.025f,.025f,rgb(0xb0815b),10);
   for(int i=0;i<2;i++){
    float amount=sat(p*2-i);
    if(amount>0)for(int j=0;j<4;j++){
     float y=-.095f+i*.106f+j*.018f;
     rod(atWork(-.19f,y,.135f),atWork(-.19f+.38f*amount,y,.135f),.014f,.014f,cotton,7);
    }
   }
  }else if(mode==1){
   // Two feather plucks, then fan the quills between the fingers.
   float q=sm(.12f,.85f,a)*2,phase=q-int(q);
   float pluck=sm(.16f,.52f,phase)*sm(1,.74f,phase);
   hand=atWork(.034f+.185f*pluck,-.06f-.15f*pluck,.08f+.29f*pluck);
   left=left+right*(.13f*pluck)+z*(.08f*pluck);
   for(int i=0;i<2;i++)if(q>i+.24f){
    V stem=mix(grip(hand),mix(restL,left,work),sm(i+.51f,i+.75f,q));
    V tip=stem+z*.21f+right*(i?.087f:-.09f);
    rod(stem,tip,.007f,.004f,cotton,6);
    for(int j=1;j<=6;j++)rod(mix(stem,tip,j*.12f),mix(stem,tip,j*.12f+.11f),.021f,.014f,j<5?rgb(0x33837d):cotton,6);
   }
  }else if(mode==3){
   // Cup an egg and lift it clear, leaving the other palm underneath.
   hand=atWork(.09f+.077f*reach,-.064f-.17f*reach,.09f+.28f*reach);
   left=mix(left,hand-right*.136f-up*.05f,reach);
   if(a>.23f)oval(grip(hand)-right*.054f+up*.032f,{.045f,.046f,.067f},cotton,10);
  }else if(mode==4){
   // Pull a hide taut and roll it towards the back of the board.
   hand=atWork(.167f,reach*.34f-.21f,.1f);
   left=hand-right*.33f;
   rod(left,hand,.024f+.054f*reach,.024f+.054f*reach,rgb(0xa96036),12);
   for(int i=0;i<5;i++){
    V edge=hand+right*.003f;
    rod(edge,edge+right*.006f,.078f*reach*(1-i*.16f),.075f*reach*(1-i*.16f),i%2?twine:rgb(0x9a582d),10);
    hand=edge;
   }
  }else if(mode==5){
   float turn=.073f*sin1(6*PI*a);
   for(int i=-1;i<=1;i+=2){
    V root=atWork(i*(.085f+.123f*reach),turn*i-.096f,.1f+.19f*reach);
    V bend=root+right*(i*.053f)+up*.114f;
    rod(root,bend,.04f,.028f,twine,9);rod(bend,bend+up*.116f-right*(.04f*i),.029f,.004f,cotton,9);
    if(i<0)left=root;else hand=root;
   }
  }else if(mode==2||mode>=10){
   // Wind around the shaft, cinch on the last pass. Unbinding reverses
   // the winding direction and draws the two halves apart.
   float turns=mode==12?4:mode==11?3:2;
   float p=sm(.12f,.8f,a);if(mode==10)p=1-p;
   float arc=turns*2*PI*p,tug=sm(.76f,.9f,a);
   hand=atWork((.155f+.125f*tug)*cos1(arc),-.13f+p*.16f,.16f+.1f*sin1(arc));
   left=atWork(-.16f-.095f*tug,-.088f,.116f);
   V cord=mode==12?rgb(0x80dcca):mode==14?rgb(0xc07548):twine;
   rod(left,hand,.009f,.009f,cord,7);
   for(int i=0;i<int(p*turns);i++){
    V knot=atWork(.014f*i,-.02f,.078f);rod(knot,knot+right*.011f,.056f,.056f,cord,9);
   }
   if(mode>=11&&a>.56f){
    axisX=right;axisY=forward;axisZ=z;origin=atWork(-.062f,-.034f,.04f*(1-reach));
    portable::shape(mode,false,false);
   }
  }else if(mode==8){
   float arc=reach*PI*5;
   hand=atWork(.112f*cos1(arc),.096f*sin1(arc),.265f);
   rod(grip(hand),atWork(.06f*cos1(arc),.061f*sin1(arc),.055f),.014f,.023f,twine,8);
   rod(atWork(0,0,.02f),atWork(0,0,.065f),.145f,.177f,rgb(0x623723),12);
   for(int i=0;i<3;i++)oval(atWork(.07f*cos1(arc+2*i),.052f*sin1(arc+2*i),.071f),{.061f,.06f,.028f},i?cotton:rgb(0xffbb39),7);
  }else{
   float stroke=sm(.14f,.86f,a)*(mode==7?2:3),phase=stroke-int(stroke);
   float cut=sm(.18f,.48f,phase)*sm(1,.6f,phase);
   left=left+forward*(.09f*reach)-z*(.023f*cut);
   hand=mode==7?atWork(.175f-.13f*reach,.09f-.28f*cut,.136f+.16f*reach):atWork(.22f-.16f*reach,-.16f-.06f*cut,.34f-.21f*cut);
   blade(grip(hand),grip(hand)+forward*.17f-right*.112f-z*(mode==7?.063f:.032f+.08f*cut));
  }
  glove(mix(restL,left,work),lw);
  glove(grip(hand),rw);
  modelTail={};return;
 }
 if(params[248]==5&&params[254]){modelTail={};return;}
 // Relax the hands independently when stowing equipment. A carried torch
 // owns the left hand and a punch/reach owns the right hand.
 if(!pilot[4]&&!params[182]&&(!params[248]||params[248]==14)){
  const float walk=sat(params[129]*.25f),run=sprint(),duck=pilot[47];
  for(int k=-1;k<=1;k+=2){
   if(k<0?params[180]!=0:params[248]==14||pilot[22]>0)continue;
   if(pilot[41]){
    float pulse=sin1(T*2.7f+.52f*k),dive=sm(0,-1,pilot[35]);
    // The hands lie flat on the air and point ahead, in line with the arms.
    V hand=at(k*(.60f+.085f*dive+.014f*pulse),-.62f+.043f*pulse-.08f*dive,.50f);
    V elbow=hand-front*.19f-up*.17f+right*(k*.02f);
    V aim[]={norm(front*.88f+up*(.40f+.05f*pulse)+right*(.10f*k)),norm(up*-.92f+front*.38f-right*(.10f*k))};
    glove(hand,elbow,k,{},0,.17f+.05f*pulse,nullptr,aim);
    continue;
   }
   if(pilot[36]>0){
    // The same strokes the body makes, seen from the eye: one arm reaches
    // ahead while the other pulls past the hip.
    const float a=k*sin1(pilot[37]),drive=k*cos1(pilot[37]),out=sm(-.5f,1,a),pull=mx(0,-drive);
    V g=at(k*(.56f-.30f*out+.16f*pull),-1.12f+.66f*out+.08f*drive,.43f+.15f*out);
    V elbow=g-front*.18f-up*.23f+right*(k*.07f);
    V aim[]={norm(front*.94f+up*.14f-right*(k*.16f*out)),norm(up*-.9f-right*(k*.34f*pull)+front*.1f)};
    glove(g,elbow,k,{},0,.10f,nullptr,aim);
    continue;
   }
   // Arms hang beside the body with the thumbs up and swing from the
   // shoulder, each against its own boot. The hand rises and turns in on
   // the way forward and drops out of view behind. A run closes the fists
   // but keeps them down by the hips: they never reach ahead.
   if(pilot[48]>0){
    // The real hold, seen from the eye. Keep it inside the lower part of
    // the view while the arms work, then let it pass below as we rise.
    const float *p=pilot+(k<0?51:55),w=p[3],t=pilot[62];
    V d=horizontal*p[0]+forward*p[1]+V{0,0,p[2]};
    float depth=mx(.43f,mn(.60f,dot(d,front)));
    float b=mx(dot(d,up)/(depth*viewScale),mix(-.60f,-1.75f,sm(.42f,.86f,t))-.10f*mx(0,1-2.4f*t)),a=dot(d,right)/(depth*mn(aspect,.96f));
    a=k*mx(.30f,mn(.62f,a*k));b=mn(b,.1f);
    V rest=at(k*.62f,-1.03f,.45f),hold=at(a,b,depth),g=mix(rest,hold,w);
    g=g+up*(.05f*sin1(PI*w)*(1-t));
    // Press down hard as the weight comes on.
    float press=w*sm(.18f,.4f,t);
    V elbow=g-front*(.21f-.07f*press)-up*(.23f+.03f*press)+right*(k*(.035f+.075f*press));
    V aim[]={norm(front*.90f+up*(.30f-.22f*w)-right*(k*(.05f+.16f*w))),norm(mix(right*(-.90f*k)-up*.3f,up*-1.f+front*.12f,w))};
    glove(g,elbow,k,{},0,mix(.8f,.20f+.10f*press,w),nullptr,aim);
    continue;
   }
   if(pilot[59]>0||pilot[7]>0){
    // In the air the arms lift away from the body. A long fall sets them
    // circling, and they come back in as the ground nears.
    const float air=pilot[7]*(1-.75f*pilot[34]),w=mx(.42f*air,pilot[59]*(1-.6f*pilot[34])),turn=T*6.3f*(1-pilot[63])+k*1.9f;
    const float lifted=.10f*mx(0,pilot[35])*air;
    V g=at(k*(.62f+.10f*w+.07f*pilot[59]*cos1(turn)),-1.f+.36f*w+lifted+.12f*pilot[59]*sin1(turn)-.10f*pilot[33],.47f+.03f*pilot[59]*cos1(turn));
    V elbow=g-front*.18f-up*(.23f-.03f*w)-right*(k*.02f);
    V aim[]={norm(front*.82f+up*(.28f+.26f*w)+right*(k*(.05f+.34f*w))),norm(mix(right*(-.90f*k)-up*.36f+front*.1f,up*-.86f+front*.42f-right*(.2f*k),w))};
    glove(g,elbow,k,{},0,mix(.92f,.22f,w),nullptr,aim);
    continue;
   }
   const float swing=-k*sin1(pilot[5]),fore=mx(0,swing),rear=mx(0,-swing);
   const float step=walk*(1-.35f*duck),reach=step*swing,rise=step*(fore*fore*(.22f-.11f*run)-rear*(.11f-.02f*run));
   const float breath=.010f*sin1(T*1.7f+.6f*k)*(1-walk);
   // In a storm the left hand comes up at the edge of the view, and both
   // give a little with the gusts.
   const float gale=pilot[75]*pilot[75],ward=k<0?pilot[71]*(1-run):0,shiver=gale*(.010f*sin1(T*9.1f+k)+.006f*sin1(T*17.3f+2*k));
   V g=at(k*(.63f-.03f*duck-.05f*run-step*fore*(.08f-.03f*run))+.05f*pilot[73]*gale,.34f*ward+shiver-1.f+.09f*duck+.03f*walk+.01f*run+rise+breath+bob*.4f-.16f*pilot[33],.47f+(.040f-.020f*run)*reach);
   // Keep the forearm below the hand, so a sleeve never crosses the view.
   V elbow=g-front*.17f-up*(.24f-.05f*run)+right*(k*(.03f+.05f*run));
   const float bent=run*-.14f;
   V aim[]={norm(front*.86f+up*(.26f+(.24f-.14f*run)*step*swing+bent)-right*(k*(.02f+.05f*run))),
    norm(right*(-.90f*k)-up*(.36f-.12f*run)+front*.10f)};
   glove(g,elbow,k,{},0,.92f+.08f*step*rear+.14f*run,nullptr,aim);
  }
 }
 if(params[180]&&params[248]!=5){
  // Lift the first-person grip, framing the flame between map and sight.
  V g=pilot[4]?at(-.59f,-.81f+bob,.44f):at(-.52f,-.61f+bob,.44f);
  V p=pilot[4]?at(-.565f,-.07f+bob,.66f):at(-.465f,.13f+bob,.66f);
  if(pilot[4]){
   V hold=chest-body-right*(.095f+.14f*motion.drive)+forward*(.12f*motion.pace-.18f*motion.drive)-V{0,0,.18f-.046f*motion.pace};
   g=g+hold;p=p+hold;
  }
  toolkit::draw(toolkit::Torch,g,right,p-g,{},{},V{1,1,1}*(root(dot(p-g,p-g))*2));
  glove(g,at(-.76f,-1.46f,.29f),-1,p-g,.031f);
  // Use the actual flame, including grip bob and the chase camera offset.
  V light=p-(eye-modelTile)+V{0,0,.08f};
  lamps::source[12]=light.x;lamps::source[13]=light.y;lamps::source[14]=light.z;
  lamps::source[15]=params[180];
  flame(p,.16f,0);
 }
 // Reach in from the tool side to work a hinge, drawer or crank.
 if(pilot[22]>0){
  float reach=pilot[22];
  if(pilot[46]){
   // Follow the real handle. An arm that cannot span the last step
   // stretches toward it instead of leaving the shoulder.
   V shoulder=pilot[4]?chest+motion.across(horizontal,forward)*.286f-V{0,0,.294f}:body+horizontal*.25f-V{0,0,.31f};
   V reached=body+V{pilot[43],pilot[44],pilot[45]}-shoulder;
   float span=pilot[4]?.68f:.82f,length=root(mx(.0001f,dot(reached,reached)));
   V hold=shoulder+reached*(mn(length,span)/length);
   if(!pilot[4]){
    // Seen from inside the helmet, the glove has to cover the handle.
    V sightline{pilot[43],pilot[44],pilot[45]};
    float away=root(mx(.0001f,dot(sightline,sightline)));
    hold=body+sightline*(mn(away,.88f)/away);
   }
   V rest=pilot[4]?shoulder+horizontal*.09f+forward*.1f-V{0,0,.6f}:at(.56f,-1.18f,.39f);
   V g=mix(rest,hold,reach);
   V elbow=mix(shoulder,g,.52f)+horizontal*(.13f*(1-.4f*reach))-V{0,0,.12f};
   // The fingers close as they arrive.
   glove(g,elbow,1,{},0,.42f+.5f*reach);
   modelTail={};return;
  }
  V g=at(.56f-.46f*reach,-1.18f+.99f*reach+bob,.39f+.31f*reach);
  glove(g,at(.71f-.41f*reach,-1.51f+.79f*reach,.29f+.14f*reach),1,{},0,.62f-.40f*reach);
  modelTail={};return;
 }
 // A short empty-handed jab for the fox call. The glove reaches the
 // reticle on the same frame the punch lands, in either camera.
 if(params[248]==14){
  float t=params[249],reach=sm(0,.34f,t)*sm(.98f,.38f,t);
  V g=at(.49f-.46f*reach,-.65f+.57f*reach+bob,.42f+.39f*reach);
  glove(g,at(.71f-.51f*reach,-1.5f+.96f*reach,.32f+.09f*reach),1,right*-1+up*.12f,.007f);
  modelTail={};return;
 }
 if(params[248]==6){
  float size=mn(1.f,mn(aspect/.415f,viewScale/.55f));
  handSnake(at(.54f,-.69f+bob,.65f),size);
  modelTail={};return;
 }
 if(params[248]==13){
  constexpr U colors[]={0x63e0cc,0xffb164,0x8bc8ff,0xffa1b6,0xc8a3ff,0xbddf78};
  V g=at(.52f,-.71f+bob,.54f),center=g+up*.126f;
  glove(g-up*.018f+right*.028f,at(.76f,-1.46f,.29f),1,{},-1,.44f);
  V shell=rgb(colors[U(params[250])%6]);
  figure::Band egg[13];
  for(int j=0;j<13;j++){
   // Closer rings at both ends keep the poles round.
   float t=-cos1(PI*j/12.f),r=.084f*::root(mx(0,1-t*t))*(1-.19f*t);
   egg[j]={.114f*t,r,r,0,shell};
  }
  figure::loft(center,up,right,egg,13,16);
  for(int j=0;j<9;j++){
   float a=.81f*(j%3-1)+.21f*(j/3-1),t=(j/3-1)*.52f+.1f*sin1(j*4);
   float r=.084f*root(1-t*t)*(1-.19f*t),spot=.012f+.005f*cos1(j*7);
   V patch=center+up*(.114f*t)+(right*sin1(a)-front*cos1(a))*(r-.005f);
   oval(patch,{spot,spot,spot},rgb(j%3?0x275269:0xfff6cb),7);
  }
 }else if(params[248]==5){
  const float kick=params[249];
  // Draw back the bolt, seat the next round and bring the sight back up.
  float cycle=params[250],pull=sm(.08f,.38f,cycle)*sm(.84f,.51f,cycle);
  float dip=sm(0,.3f,cycle)*sm(1,.63f,cycle);
  V g=at(.43f-.083f*dip,-.83f+bob+.11f*dip,.48f)-front*(.058f*kick);
  V tip=at(.048f+.17f*dip,-.062f+bob*.53f+kick*.225f-.31f*dip,1.73f);
  V axis=norm(tip-g),side=norm(cross(axis,up)),top=norm(cross(side,axis));
  toolkit::draw(toolkit::Rifle,g,top,axis);
  glove(g+axis*.47f,at(-.12f,-1.52f,.41f),-1,axis,.0275f);
  V slide=g+axis*(.150f-.105f*pull)+side*.024f+top*.012f;
  // The handle lies down when the bolt is shut and lifts to let it slide.
  const V arm=norm(side*mix(.82f,1.f,dip)+top*mix(-.57f,.35f,dip)),grip=slide+arm*.062f;
  toolkit::draw(toolkit::Bolt,slide,top,axis);
  rod(slide,grip,.0055f,.0050f,toolkit::steel*.9f,9);oval(grip,{.0125f,.0125f,.0125f},toolkit::black,10);
  glove(mix(g-top*.092f-axis*.004f,grip,dip),at(.86f-.12f*dip,-1.49f+.21f*dip,.32f),1,mix(top+axis*.33f,side*-1+top*.3f,dip),mix(.022f,.013f,dip));
 }else if(params[248]==12){
  float kick=sm(.24f,0,params[249]);
  V g=at(.43f,-.79f+bob,.55f),fork=g+up*.167f+front*.088f;
  V cradle=fork-front*(.24f*(1-kick)+.021f);
  const V stem=norm(fork-g),lay=norm(cross(stem,right));
  toolkit::draw(toolkit::Sling,g,lay*-1,stem);
  for(int sign=-1;sign<=1;sign+=2){
   // Two bands from the tips to the pouch.
   const V tip=g+stem*.290f-cross(stem,lay)*(sign*.088f);
   rod(tip,cradle,.0062f,.0078f,rgb(0xd9ab63),8);
   for(int i=0;i<3;i++)rod(tip+stem*(.004f*i-.006f),tip+stem*(.004f*i-.003f),.0172f,.0172f,rgb(0x2b2320),9);
  }
  oval(cradle,{.036f,.024f,.026f},toolkit::hide,12);
  if(!dart[0]){
   V head=cradle+front*.38f;
   rod(cradle,head,.015f,.028f,rgb(0xb06539),7);
   rod(head-front*.076f,head,.034f,.042f,rgb(0xed9d44),7);
   flame(head,.13f,0);
  }
  glove(g,at(.75f,-1.48f,.36f),1,fork-g,.034f);
 }else if(params[248]==10){
  // Keep the emitter and the projected beam on the same sightline.
  const int mode=int(instrument[0])&7;
  constexpr int tint[]={0xff8f43,0x58f4ac,0x53beff,0xe2f6ff,0xff6066,0xc889ff,0xffda56,0x55eab1};
  const int glow=tint[mode];
  float kick=instrument[1],shift=instrument[2],lift=bob-.043f*kick;
  V hand=at(.59f+shift,-.83f+lift,.43f),base=at(.56f+shift,-.59f+lift,.46f),tip=at(.31f+shift,-.33f+lift,.91f);
  if(!pilot[4]){
   auto screen=[&](V a,int i){
    V c=modelCam(a);
    instrument[i]=.5f+.5f*c.x/(aspect*c.z);
    instrument[i+1]=.5f-.5f*c.y/(viewScale*c.z);
   };
   screen(base,5);screen(tip,7);
  }
  // One unit of the model is the way from the base to the tip.
  const V reach=tip-base;const float unit=root(dot(reach,reach));
  toolkit::draw(toolkit::Laser,base-reach*(.03f*kick),up,reach,rgb(glow),{},{.62f,.62f,unit});
  rod(hand-up*.085f,base,.026f,.030f,toolkit::black,12);
  glove(hand,at(.71f,-1.4f,.36f),1,norm(base-hand),.029f);
 }else if(params[248]==17){
  // The three-pronged beam. Its stone floats between the prongs, turning slowly
  // while it waits and fast while it holds something.
  const bool holds=instrument[1]>.4f;const float kick=instrument[1],lift=bob-.020f*kick;
  V hand=at(.56f,-.80f+lift,.45f),base=at(.53f,-.60f+lift,.47f),tip=at(.27f,-.29f+lift,.93f);
  if(holds){const V shiver=(right*sin1(T*47)+up*cos1(T*39))*.0012f;base=base+shiver;tip=tip+shiver*2;}
  if(!pilot[4]){
   auto screen=[&](V a,int i){
    V c=modelCam(a);
    instrument[i]=.5f+.5f*c.x/(aspect*c.z);
    instrument[i+1]=.5f-.5f*c.y/(viewScale*c.z);
   };
   screen(base,5);screen(tip,7);
  }
  const V reach=tip-base;const float unit=root(dot(reach,reach)),spin=T*(holds?5.5f:.9f);
  const V glow=rgb(holds?0xffd27a:0x7fe9d6),z=norm(reach),x=norm(cross(up,z)),y=cross(z,x);
  toolkit::draw(toolkit::Lodestone,base,up,reach,glow,{},{.60f,.60f,unit});
  const V axis=norm(z+x*(.35f*sin1(T*1.3f))+y*(.35f*cos1(T*1.1f)));
  toolkit::draw(toolkit::Lode,base+reach*(.665f+.014f*sin1(T*2.4f)),x*cos1(spin)+y*sin1(spin),axis,glow,{},{.052f,.052f,.066f});
  rod(hand-up*.085f,base,.026f,.030f,toolkit::walnut,12);
  glove(hand,at(.71f,-1.4f,.36f),1,norm(base-hand),.029f);
 }else if(params[248]>=7&&params[248]<=9){
  V g,u,bit,cuff;stroke(g,u,bit,cuff);
  if(params[248]==7){
   if(!guestStance)land(front,.471f,.30f,g,cuff);
   V reach=forward*(instrument[4]*.22f*sm(0,.34f,params[249])*sm(.9f,.34f,params[249]));
   g=g+reach;cuff=cuff+reach*.7f;
  }
  const int tool=params[248]==7?toolkit::Pickaxe:params[248]==8?toolkit::Fork:toolkit::Staff;
  toolkit::draw(tool,g,bit,u);
  if(tool==toolkit::Staff)flame(g+u*.60f,.19f,0);
  glove(g,cuff,1,u,.029f);
 }else if(params[248]==angling::Item){
  // Held low at the right, the tip well ahead. It rises to cast and to fight.
  const double *q=angling::row;
  const float raise=q[1],bend=q[3],turn=q[4];
  const float lift=sm(.4f,1.5f,raise),back=sm(1.5f,2.5f,raise);
  V g=at(.40f-.10f*lift+.10f*back,-.70f+.20f*lift+.26f*back+bob,.50f-.09f*back);
  if(pilot[4])g=g+right*.10f+forward*.10f-V{0,0,.10f};
  const V ahead=pilot[4]?forward:norm(mix(front,forward,.35f)),rise=norm(cross(horizontal,ahead));
  const V axis=norm(ahead*cos1(raise)+rise*sin1(raise)+right*(float(q[2])-.10f)),edge=norm(rise*cos1(raise)-ahead*sin1(raise));
  toolkit::draw(toolkit::Rod,g,edge,axis);
  const V side=norm(cross(axis,edge)),base=g+axis*.13f;
  // It bends towards whatever holds the other end of the line.
  V far=eye-modelTile+V{float(q[6]-X),float(q[7]-Y),float(q[8]-Z)}-cameraTail-base;
  V pull=q[5]&&dot(far,far)>.01f?norm(far):V{0,0,-1};
  const V end=angling::blank(base,axis,pull,.10f+bend,pilot[4]?2.05f:1.75f,true);
  // Line from the reel through the rings.
  const V drum=g+axis*.098f-edge*.066f,crank=drum-side*.026f,knob=crank+(axis*cos1(turn)+edge*sin1(turn))*.036f;
  rod(crank,knob,.0042f,.0042f,toolkit::brass,7);rod(knob,knob-side*.030f,.0085f,.0075f,toolkit::walnut,8);
  angling::reached(end);
  glove(g,at(.80f,-1.45f,.34f),1,axis,.0165f);
  if(q[22]>.02f&&!params[180]&&!(pilot[4]&&pilot[41])){
   const V off=at(-.55f,-1.15f,.42f),hold=mix(off,knob-side*.016f,sat(q[22]));
   glove(hold,at(-.52f,-1.50f,.30f),-1,side,.0100f);
  }
 }else if(params[248]==2){
  V g,u,edge,cuff;
  stroke(g,u,edge,cuff);
  auto blade=equipment::kit[equipment::Blade];
  const V side=norm(cross(u,edge)),gold=blade?blade.trim():toolkit::brass;
  // At rest the flat of the blade shows, with the guard square to the grip as
  // the eye sees it. It turns to the edge for a blow.
  auto turned=[&](float rest,float blow){const float roll=mix(rest,blow,swing.head.off());return edge*sin1(roll)+side*cos1(roll);};
  if(longBlade){
   if(!guestStance)land(front,.44f,.02f,g,cuff);
   const V steel=blade?mix(blade.shell(),toolkit::steel,.35f):toolkit::steel;
   toolkit::draw(toolkit::Longsword,g,turned(.15f,1.35f),u,steel,gold);seeBlade(g+u*.55f,g+u*1.12f);
   glove(g,cuff,1,u,.0215f);
   // The left hand stays by the pommel, unless it carries the torch.
   if(!params[180]&&!(pilot[4]&&pilot[41]))glove(g-u*.170f,leftCuff,-1,u,.0195f);
   modelTail={};return;
  }
  if(!guestStance)land(front,.52f,.02f,g,cuff);
  const bool practice=!blade&&pilot[9]!=0;
  const V lead=turned(.40f,1.5f);seeBlade(g+u*.38f,g+u*.80f);
  toolkit::draw(practice?toolkit::Practice:toolkit::Sword,g,lead,u,blade?mix(blade.shell(),toolkit::steel,.35f):practice?rgb(0xc08a4e):toolkit::steel,practice?rgb(0x8a5226):gold);
  if(blade){
   const V base=g+u*.147f;
   for(int k=-1;k<=1;k+=2){
    V point=base+lead*(.146f*k)+u*.030f;
    rod(base+lead*(.090f*k)+u*.012f,point,.012f,.016f,blade.shell(),10);
    rod(point,point+lead*(.050f*k)+u*(blade.profile==2?.160f:.062f),.016f,0,gold,10);
   }
   rod(g-u*.178f,g-u*.216f,.018f,0,blade.shell(),10);
  }
  glove(g,cuff,1,u,.024f);
 }else if(params[248]==3){
  float dip=sm(0,.48f,params[249])*(1-sm(.48f,1,params[249]));
  V p=at(.52f-.29f*dip,-.86f+bob+.34f*dip,.55f+.23f*dip),cap=norm(up+front*(.19f+1.22f*dip));
  const V side=norm(cross(cap,right));
  toolkit::draw(toolkit::Bucket,p,side*-1,cap);
  if(params[250]){
   const V slosh=cap+right*(.1f*sin1(T*7)*sat(params[129]*.3f))+side*(.1f*dip);
   toolkit::draw(toolkit::Water,p+cap*.092f,right,slosh,rgb(0x2c8fa6),{},{.1005f,.1005f,1});
  }
  // Carried by the wooden hold on its bail, which tips with the pail.
  glove(p+cap*.222f,at(1.25f,-1.10f,.36f+.1f*dip),1,right*-1,.0145f);
 }else if(params[182]&&woodTool==1){
  float w=sawing[9],phase=sawing[10];
  V dir={sawing[3],sawing[4],sawing[5]},normal={sawing[6],sawing[7],sawing[8]};
  V origin=eye-modelTile-V{pilot[1],pilot[2],pilot[3]}+V{sawing[0],sawing[1],sawing[2]};
  V idle=norm(front*.35f-right*.25f+up*.85f);
  V along=norm(mix(idle,dir,w)),rise=mix(right*.9f+up*.64f,normal,w);
  rise=norm(rise-along*dot(along,rise));
  V ready=at(.27f,.27f+bob,.66f);
  V work=origin+normal*(.004f-.032f*sawing[12])-dir*(.136f*cos1(2*PI*phase));
  if(pilot[4]){
   // The chase camera sees the entire arm. Stay within elbow reach
   // even at the far limit of the interaction ray.
   V shoulder=chest+motion.across(horizontal,forward)*.286f-V{0,0,.294f};
   V delta=work-dir*.405f+normal*.084f-shoulder;
   float reach=root(dot(delta,delta));
   if(reach>.68f)work=work-delta*(1-.68f/reach);
  }
  V edge=mix(ready,work,w);
  V grip=handSaw(edge,along,rise);
  glove(grip,at(.83f,-1.5f,.38f),1,rise,.026f);
  if(w>.88f)sawCurls(origin,dir,normal,phase);
 }else if(params[182]){
  V g,u,d,cuff;
  stroke(g,u,d,cuff);
  if(params[118])land({params[115],params[116],params[117]},.522f,.17f,g,cuff);
  else land({},0,0,g,cuff);
  if(woodTool){
   toolkit::draw(woodTool==2?toolkit::Plane:toolkit::Adze,g,d,u);
   glove(g,cuff,1,u,.027f);
  }else{
  toolkit::draw(pilot[8]?toolkit::CopperAxe:toolkit::Axe,g,d,u);
  glove(g,cuff,1,u,.0245f);
  }
 }
 modelTail={};
}
void hands(){
 equipment::cache();
 // The last crowd that was drawn may have left its coarse detail behind.
 // Without this, thin parts of what is held vanish beside the zoo.
 struct Close{int old=crowdLOD;Close(){crowdLOD=0;}~Close(){crowdLOD=old;}} close;
 // A manual lens change only magnifies the world. Cull and pose the
 // foreground at its normal lens, then submit it in the shared buffer.
 // Both renderers project these vertices with the world focal length.
 constexpr float normal=.6175f;
 if(!params[128]||pilot[4]||viewScale==normal||sawing[9]>0){
  const float margin=guard;
  handGeometry();
  guard=margin;leanGear();pocket::project();
  return;
 }
 int first=count,posed=toolkit::posed;
 float saved=viewScale,wide=aspect;
 viewScale=normal;aspect=normal*W/H;
 handGeometry();pocket::project();
 viewScale=saved;aspect=wide;
 float ratio=saved/normal;
 if(angling::held()){angling::tip[0]*=ratio;angling::tip[1]*=ratio;}
 for(int i=first;i<count;i++){verts[i].p.x*=ratio;verts[i].p.y*=ratio;}
 for(int i=posed;i<toolkit::posed;i++)toolkit::poses[i].lens=ratio;
 for(auto &h:toolkit::palms)h.lens=ratio;
}
}
