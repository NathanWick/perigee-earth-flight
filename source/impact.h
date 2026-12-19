// Collision in the same east/north/up frame as the voxel grid. Three
// overlapping volumes cover the nose, wings and tail of the flight model.
int contactCell[4];
API(contactCell) int* contactData(){return contactCell;}
bool built(int m){return m>0&&m!=6&&m!=7;}
API(shipHit) int shipHit(float x,float y,float z,float yaw,float pitch,float roll){
 float sy=sin1(yaw),cy=cos1(yaw),sp=sin1(pitch),cp=cos1(pitch),sr=sin1(roll),cr=cos1(roll);
 float nearest=1;
 for(int i=fl(x)-8;i<=fl(x)+8;i++)for(int j=fl(y)-8;j<=fl(y)+8;j++){
  auto c=lookup(i,j);
  if(!framewood::nearby(i+.5f,j+.5f)&&(!c||c->top<=c->base||c->top<z-8||c->base>z+8))continue;
  float dx=i+.5f-x,dy=j+.5f-y,r=dx*cy-dy*sy,f=dx*sy+dy*cy;
  if(dx*dx+dy*dy>72)continue;
  for(int k=fl(z)-8;k<fl(z)+9;k++){
   int mat=solidAt(i,j,k);if(!built(mat))continue;
   float dz=k+.5f-z,t=f*cp-dz*sp,u=dz*cp+f*sp;
   float a=r*cr-u*sr,h=u*cr+r*sr;
   float core=sq(a/2.25f)+sq((t-.25f)/5.65f)+sq((h-.12f)/1.48f);
   float wing=sq(a/7.74f)+sq((t+2.12f)/2.40f)+sq(h/.90f);
   float tail=sq((ab(a)-2.18f)/1.10f)+sq((t+2.62f)/1.55f)+sq((h-.8f)/1.58f);
   float d=mn(core,mn(wing,tail));
   if(d>=nearest)continue;
   nearest=d;contactCell[0]=i;contactCell[1]=j;contactCell[2]=k;contactCell[3]=mat;
  }
 }
 return nearest<1;
}
// Sweep the three level-flight envelopes analytically over a vertical segment.
// This path is read-only, unlike a collision response. A thin roof between
// physics frames must count. Include corner slope and holes at touchdown.
namespace landing {extern "C" float ride(float,float,float,float);}
int sweep(float x,float y,float a,float low,float high,bool terrain){
 float sy=sin1(a),cy=cos1(a),ground=terrainZ(x,y);
 // Preserve the full lower sweep for the outriggers. Cover the raised
 // cabin as well during the portion of launch with gear extended.
 float top=high+landing::ride(x,y,a,high);
 auto obstacle=[&](int i,int j,int z,int code){
  contactCell[0]=i;contactCell[1]=j;contactCell[2]=z;contactCell[3]=code;return 0;
 };
 for(int i=fl(x)-9;i<=fl(x)+9;i++)for(int j=fl(y)-9;j<=fl(y)+9;j++){
  float dx=i+.5f-x,dy=j+.5f-y,r=dx*cy-dy*sy,t=dx*sy+dy*cy;
  float core=sq(r/2.39f)+sq((t-.25f)/5.8f);
  float wing=sq(r/7.96f)+sq((t+2.12f)/2.58f);
  float tail=sq((ab(r)-2.18f)/1.24f)+sq((t+2.62f)/1.71f);
  if(mn(core,mn(wing,tail))>=1)continue;
  auto c=lookup(i,j);
  float floor=c?c->base:terrainZ(i+.5f,j+.5f);
  if(terrain&&(floor>ground+low+.48f||(low<.1f&&ab(floor-ground)>.84f)))return obstacle(i,j,fl(floor),-1);
  if(!c&&!framewood::nearby(i+.5f,j+.5f))continue;
  if(c&&terrain&&low<.1f&&c->top<ground-1)return obstacle(i,j,c->top,-2);
  for(int z=mx(floor,fl(ground+low-.5f));z<mx(c?c->top:floor,32)&&z<ground+top+3;z++){
   int mat=solidAt(i,j,z);if(!built(mat))continue;
   float b=z+.5f-ground;
   auto hit=[&](float footprint,float shift,float radius){
    float delta=mx(0,mx(low+1.81f+shift-b,b-top-shift));
    return footprint+sq(delta/radius)<1;
   };
   if(hit(core,.12f,1.63f)||hit(wing,0,1.05f)||hit(tail,.8f,1.74f))return obstacle(i,j,z,mat);
  }
 }
 return 1;
}
API(clearSpan) int clearSpan(float x,float y,float yaw,float low,float high){return sweep(x,y,yaw,low,high,true);}
API(launchSpan) int launchSpan(float x,float y,float yaw,float low,float high){return sweep(x,y,yaw,low,high,false);}
// Flood components touching the wound. Anything connected to the ground
// or continuing outside the local volume stays in place. Never carve soil.
namespace fracture {
constexpr int S=41,H=20,L=S*S*S;
B visited[L];int queue[L];
int smash(int x,int y,int z,int level){
 int radius=level==40?3:level==41?5:7;
 int total=framewood::impact({x+.5f,y+.5f,z+.5f},radius);
 for(int i=-radius;i<=radius;i++)for(int j=-radius;j<=radius;j++){
  auto c=lookup(x+i,y+j);if(!c)continue;
  for(int k=-radius;k<=radius;k++){
   if(z+k<c->base||!built(c->get(z+k)))continue;
   float noise=rand1(seed(x+i,y+j)+U(z+k)*17)*.86f;
   if(i*i+j*j+k*k<=sq(radius-.55f+noise))total+=change(x+i,y+j,z+k,0);
  }
 }
 if(!total)return 0;
 memset(visited,0,L);
 auto piece=[&](int i,int j,int k){
  auto c=lookup(x+i,y+j);return c&&z+k>=c->base&&built(c->get(z+k));
 };
 constexpr int step[]={1,-1,S,-S,S*S,-S*S};
 for(int i=-radius-1;i<=radius+1;i++)for(int j=-radius-1;j<=radius+1;j++)for(int k=-radius-1;k<=radius+1;k++){
  int start=i+H+(j+H)*S+(k+H)*S*S;
  if(visited[start]||!piece(i,j,k))continue;
  int n=1;queue[0]=start;visited[start]=1;bool supported=false;
  for(int a=0;a<n;a++){
   int p=queue[a],u=p%S-H,v=(p/S)%S-H,w=p/(S*S)-H;
   if(ab(u)==H||ab(v)==H||ab(w)==H){supported=true;continue;}
   if(z+w==lookup(x+u,y+v)->base)supported=true;
   for(int d:step){
    int b=p+d;
    if(visited[b]||!piece(b%S-H,(b/S)%S-H,b/(S*S)-H))continue;
    visited[b]=1;queue[n++]=b;
   }
  }
  if(!supported)for(int a=0;a<n;a++){
   int p=queue[a];total+=change(x+p%S-H,y+(p/S)%S-H,z+p/(S*S)-H,0);
  }
 }
 return total;
}
}
