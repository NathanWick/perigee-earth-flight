// One rule for how often anything is worked on: again as soon as something on
// it could have moved by about two pixels. Distance, the zoom of the lens and
// how fast the thing moves decide, never what kind of thing it is. In between
// it is carried along its path, so it glides and its place stays exact.
// See docs/notice.md. Scripts ask the same question through noticeWait().
// What the graphics card draws of a thing is kept beside its triangles.
namespace bodyChip {
struct Mark {int parts,rings;unsigned long long spots;};
Mark mark();
bool holds(int slot,U id);                                       // Is that pose still whole?
void hold(int slot,U id,const Mark &from,V foot,float yaw);      // Keep what came since.
void again(int slot,V foot,float yaw);                           // Draw it once more.
}
namespace notice {
constexpr float grain=2,longest=.1f; // Pixels of a 1080-line view, and seconds.
constexpr float close=8;             // Metres around the eye where nothing waits.
int enabled=1;
float frame,clock;
API(noticeEnable) void noticeOn(int on){enabled=on;}
void begin(){frame=T-clock;if(frame<0||frame>.25f)frame=0;clock=T;}
// Seconds until something that moves at `speed` metres a second, `d` metres
// away, has moved far enough to see. Nothing within `near` metres waits.
float wait(float speed,float d,float near=close,float most=longest){
 if(!enabled||d<=near)return 0;
 // Starts from nothing at the near edge, so no step shows there.
 return mn(most,root(sq(d)-sq(near))*grain*viewScale/(540*mx(.01f,speed)));
}
API(noticeWait) float noticeWait(float speed,float d,float near,float most){return wait(speed,d,near,most);}
// Things that start together must not all come due in the same frame.
bool due(U id,float since,float wait){return since<0||since+.5f*frame>=wait*(.7f+.3f*rand1(id^0x6e07u));}
float distance(float x,float y,float z){return root(sq(x-X)+sq(y-Y)+sq(z-Z));}

// The finished triangles of a moving thing, kept until it is due. They are
// stored relative to its foot and placed for the camera of every frame.
// Whoever draws asks once: Skin skin(...); if(!skin.held){draw it}. The
// triangles a build makes are kept when the Skin goes out of scope.
constexpr int room=1<<18,slots=1024;
Vert kept[room];unsigned long long head;
struct Entry {U id,look;float at,yaw,wait;int n;unsigned long long from;} entries[slots];
bool whole=false; // Keep triangles beyond the edge of the view while building.
int built,reused;
API(noticeCount) int noticeCounted(int what){return what?reused:built;}
Entry &entry(U id){
 U base=hash(id)&(slots-1),best=base;
 for(U j=0;j<4;j++){
  U i=(base+j)&(slots-1);
  if(entries[i].id==id)return entries[i];
  if(entries[i].at<entries[best].at||entries[i].at>T)best=i;
 }
 return entries[best];
}
struct Skin {
 bool held=false,keep=false;
 U id,look;V foot;float yaw,pause;int start;bodyChip::Mark mark;
 // `foot` is in camera space and `heading` turns about it. Between two builds
 // both keep changing. A change of `look`, `fresh`, or a sudden start or zoom
 // that makes the wait much shorter builds anew.
 Skin(U n,U shape,V p,float heading,float wait,bool fresh=false):id(n),look(shape),foot(p),yaw(heading),pause(wait),start(count),mark(bodyChip::mark()){
  if(wait<=1.5f*frame||shadowPass||guard>0||completeRig||whole)return;
  keep=true;
  auto &e=entry(id);
  if(fresh||e.id!=id||e.look!=look||e.at>T||wait<.5f*e.wait||due(id,T-e.at,wait)||head-e.from>room||!bodyChip::holds(int(&e-entries),id)){whole=true;return;}
  held=true;
 }
 // Called where the thing would have been drawn.
 void place(){
  auto &e=entry(id);
  if(count+e.n>vertexLimit)return;
  const Vert *q=kept+(e.from&(room-1));Vert *to=verts+count;
  const float co=cos1(yaw-e.yaw),si=sin1(yaw-e.yaw);
  auto turned=[&](V v){return V{v.x*co+v.y*si,v.y*co-v.x*si,v.z};};
  const V a=turned(right),b=turned(up),c=turned(front);
  for(int i=0;i<e.n;i++){
   const V p=q[i].p;
   to[i]={{foot.x+p.x*a.x+p.y*a.y+p.z*a.z,foot.y+p.x*b.x+p.y*b.y+p.z*b.z,foot.z+p.x*c.x+p.y*c.y+p.z*c.z},q[i].c};
  }
  count+=e.n;reused++;
  bodyChip::again(int(&e-entries),right*foot.x+up*foot.y+front*foot.z,yaw);
 }
 ~Skin(){
  if(!keep||held)return;
  whole=false;built++;
  const int n=count-start;
  auto &e=entry(id);
  if(n>room/4){e.id=0;return;}
  // A piece never wraps around the end of the ring.
  if((head&(room-1))+n>room)head+=room-(head&(room-1));
  e={id,look,T,yaw,pause,n,head};
  Vert *to=kept+(head&(room-1));head+=n;
  bodyChip::hold(int(&e-entries),id,mark,right*foot.x+up*foot.y+front*foot.z,yaw);
  for(int i=0;i<n;i++){
   const V p=verts[start+i].p-foot;
   to[i]={right*p.x+up*p.y+front*p.z,verts[start+i].c};
  }
 }
 Skin(const Skin&)=delete;
};
}
