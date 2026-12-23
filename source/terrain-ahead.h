// The far terrain rings are rebuilt whenever the camera crosses into the
// next 32 m cell. Over rivers that is half a million vertices in one frame.
// Work out where the next crossing will happen and draw the rings for that
// eye a few rows at a time between frames. The crossing then only copies
// them. Without a matching set, the frame draws them itself as before.
namespace terrainAhead {
int why[12];API(why) int*whyP(){return why;}
constexpr int limit=800000,first=6,rings=5;
Vert store[limit];
int size;
Grid grid[73][73];
V lattice[rings][73][73],corners[rings];
V origin,at,tail,side,top,ahead;
double x,y;
terrainBands::Border key;
bool busy,ready,taken,full;
int level,phase,row,column;
// The last ground refresh. In flight it is due after a set time or distance,
// by which a fast camera may be several cells on.
struct Refresh{V at;float time,life,reach;} last;
void refreshed(float life,float reach){last={eye+cameraTail,T,life,reach};}
void drop(){busy=ready=taken=full=false;}
// The camera has entered the prepared cell. Refresh the ground now.
bool due(){return ready&&terrainBands::reusable(key)&&!terrainBands::reusable(terrainBands::kept[1]);}
// It has left the current one, and the next is on its way.
bool waiting(){return (busy||ready)&&!terrainBands::reusable(terrainBands::kept[1]);}
bool take(){
 if(!ready)why[6]++;else if(!terrainBands::reusable(key))why[7]++;else why[8]++;
 if(!ready||!terrainBands::reusable(key)||count+size>CAP-200000)return false;
 terrainBands::kept[1]=key;
 // The nearer rings share the local origin, so they follow it.
 terrainBands::kept[0].valid=false;
 terrainOrigin=origin;
 memcpy(::lattice[first],lattice,sizeof lattice);
 memcpy(corner+first,corners,sizeof corners);
 ready=full=false;taken=true;
 return true;
}
// Turn the prepared vertices from their own camera to the current one.
void append(int *range){
 if(!taken)return;
 taken=false;
 V move=geographic((at-eye)+(tail-cameraTail));
 auto column=[&](V a){return V{dot(a,right),dot(a,up),dot(a,front)};};
 const V a=column(side),b=column(top),c=column(ahead),d=column(move);
 range[0]=count;range[1]=size;
 for(int i=0;i<size;i++){
  V p=store[i].p;
  verts[count++]={a*p.x+b*p.y+c*p.z+d,store[i].c};
 }
}
void start(double east,double north,float altitude){
 x=east;y=north;
 at={float(x),float(y),Z+(altitude-h)};tail={float(x-at.x),float(y-at.y),cameraTail.z};
 side=right;top=up;ahead=front;origin={fl(at.x),fl(at.y),0};
 key=terrainBands::border(x,y,32,altitude,true);
 size=0;level=first;phase=row=column=0;busy=true;ready=false;
}
// Draw some rows. Every global that describes the camera is lent to the
// prepared eye for the length of the call.
void slice(){
 const V eye0=eye,tail0=cameraTail,right0=right,up0=up,front0=front,origin0=terrainOrigin,terrainEye0=terrainEye;
 const float X0=X,Y0=Y,Z0=Z,h0=h;
 const int count0=count,limit0=vertexLimit;
 eye=at;cameraTail=tail;right=side;up=top;front=ahead;X=at.x;Y=at.y;Z=at.z;h=key.altitude;
 terrainOrigin=origin;terrainEye=(eye-terrainOrigin)+cameraTail;radialTerrain=true;vertexLimit=CAP;
 const int width=2*N+1;
 Ring r={ringPlace(level,ringMorph(),grid),lattice[level-first],row,0,0};
 if(!phase){
  r.to=mn(width,row+3);
  ringNodes(r);
  if(r.to==width){
   corners[level-first]={r.at.cx-N*r.at.step,r.at.cy-N*r.at.step,r.at.step};
   ringShade(r);phase=1;row=0;
  }else row=r.to;
 }else{
  r.to=row+1;r.left=column;r.right=column+=18;
  // Reaching the refinement limit would draw something else than a
  // frame does. Leave such a view to the frame.
  r.room=CAP;
  ringFaces(r);
  int made=count-count0;
  if(count>CAP-3000||size+made>limit-60000){busy=false;full=true;}
  else{memcpy(store+size,verts+count0,made*sizeof(Vert));size+=made;}
  if(column>=width-1){column=0;row++;}
  if(row==width-1){
   phase=row=0;
   if(++level==first+rings&&busy){busy=false;ready=true;}
  }
 }
 radialTerrain=false;vertexLimit=limit0;count=count0;
 eye=eye0;cameraTail=tail0;right=right0;up=up0;front=front0;X=X0;Y=Y0;Z=Z0;h=h0;
 terrainOrigin=origin0;terrainEye=terrainEye0;
}
// Speeds in metres a second. Returns zero when nothing is left to prepare.
API(warmBands) int drawAhead(float east,float north,float rise){
 using namespace terrainBands;
 const auto &now=kept[1];
 if(!enabled||!gpu||!split||!now.valid||!now.radial||planet::id){why[0]++;if(!split)why[9]++;if(!now.valid)why[10]++;if(!now.radial)why[11]++;drop();return 0;}
 if((busy||ready)&&!current(key)){why[1]++;drop();}
 const double a=double(X)+cameraTail.x,b=double(Y)+cameraTail.y;
 // Seconds until the current rings run out, by travel or by height.
 auto until=[](double p,float v,int cell){
  return v>.5f?float(cell+32-p)/v:v<-.5f?float(p-cell)/-v:1e9f;
 };
 float t=mn(until(a,east,now.x),until(b,north,now.y));
 const float slack=heightSlack(now.altitude);
 if(ab(rise)>.2f)t=mn(t,(slack+(rise>0?now.altitude-h:h-now.altitude))/ab(rise));
 V gone=eye+cameraTail-last.at;
 const float speed=root(east*east+north*north+rise*rise);
 const float wait=speed<.5f?0:mn(.85f*last.life-(T-last.time),(.85f*last.reach-root(dot(gone,gone)))/speed);
 t=mx(mx(t,wait),0)+.004f;
 if(t>5){why[2]++;return busy?(slice(),1):0;}
 const double u=a+east*t+(east>0?.02:-.02),v=b+north*t+(north>0?.02:-.02);
 const float altitude=mx(1,h+rise*t);
 if(busy||ready){
  // Keep a set that the camera will enter by then.
  float in=0,out=1e9f;
  auto cross=[&](double p,float v,int cell){
   float lo=float(cell-p),hi=lo+32;
   if(ab(v)<.5f){if(lo>0||hi<0)out=-1;return;}
   lo/=v;hi/=v;in=mx(in,mn(lo,hi));out=mn(out,mx(lo,hi));
  };
  cross(a,east,key.x);cross(b,north,key.y);
  if(!(in<=out&&in<=t+.05f&&ab(key.altitude-altitude)<.5f*slack))drop();
 }
 if(ready||full){why[3]++;return 0;}
 if(!busy){why[4]++;start(u,v,altitude);}
 slice();
 return 1;
}
}
