// IDs, never per-slot flags. An adopted animal can move render slots.
namespace care {
U wrapped[4097];
API(animalWraps) U* wraps(){return wrapped;}
// Keep distinct contacts by actor, never by render slot or elapsed time.
// Index them so an untouched animal does not scan the world's marks.
struct Cut {U id;bool person;V point,normal;int next;float angle;int part;};
// The folded hoof trails the knee. Stagger the two sides and let the
// upper pair sag across the lower pair without stretching either bone.
void fold(int i,int j,V base,float height,V &knee,V &foot){
 float lay=rollBody>0?1.f:-1.f,upper=lay*j;
 float a=i*(.11f+foldBody*(.76f+.11f*upper)+.23f*flail*j);
 float b=-i*(.14f+foldBody*(1.23f-.13f*upper)-.21f*flail*j);
 float lean=lay*sm(.23f,1.f,foldBody)*(.18f+.13f*upper);
 V down=axisZ*cos1(lean)+axisY*sin1(lean);
 float l=.485f*height;
 knee=base+(axisX*sin1(a)-down*cos1(a))*l;
 foot=knee+(axisX*sin1(b)-down*cos1(b))*l;
}
// A hit lives in a body or limb frame. Only keep triangle spans for
// the displayed frame. Never persist geometry offsets or screen pixels.
struct Frame {
 V origin,x,y,z;int start,end;
 V local(V p)const{return {dot(p,x),dot(p,y),dot(p,z)};}
 V apply(V p)const{return x*p.x+y*p.y+z*p.z;}
};
Frame legs[8];
int pending=-1,skinStart,skinEnd;
void finishLeg(){if(pending>=0)legs[pending].end=count;pending=-1;}
void segment(int i,int j,int lower,V base,V tip){
 finishLeg();
 if(shadowPass)return;
 pending=(i+1)*2+(j+1)+lower;
 V z=norm(modelCam(tip)-modelCam(base)),x=norm(cross(projectRay(axisY),z));
 legs[pending]={modelCam(base),x,cross(z,x),z,count,count};
}
struct Target{U key;bool person;float size;Frame frame[9];int parts[2],bands[2],worn[2];};
Target targets[128];int targetCount;
int rigEnd(int start){return start==skinStart?skinEnd:count;}
template<class Rotate> void settle(int start,V pivot,V lift,Rotate rotate){
 if(!targetCount)return;
 auto &t=targets[targetCount-1];
 if(t.frame[0].start!=start)return;
 for(auto &f:t.frame)if(f.end>f.start){
  f.origin=pivot+lift+rotate(f.origin-pivot);
  f.x=rotate(f.x);f.y=rotate(f.y);f.z=rotate(f.z);
 }
}
float result[10];
API(bladeProbe) float* probe(U key,int human){
 for(int n=targetCount-1;n>=0;n--){
  auto &t=targets[n];
  if(t.key!=key||t.person!=bool(human))continue;
  auto &body=t.frame[0];int tri=-1,part=0;
  float best=1.e8f;
  // Triangles the graphics card draws are borrowed along the view.
  struct Restore{int before=count;~Restore(){count=before;}} lent;
  bodyChip::expandNear(t.parts[0],t.parts[1],0,0,0);bodyChip::expandBands(t.bands[0],t.bands[1],0,0,0);bodyChip::expandWorn(t.worn[0],t.worn[1],0,0,0);
  for(int i=body.start;i+2<count;i+=3){
   if(i+2>=body.end&&i<lent.before){i=lent.before-3;continue;}
   V a=verts[i].p,b=verts[i+1].p,c=verts[i+2].p;
   float u=b.x*c.y-b.y*c.x,v=c.x*a.y-c.y*a.x,w=a.x*b.y-a.y*b.x;
   if(((u<0||v<0||w<0)&&(u>0||v>0||w>0))||ab(u+v+w)<1.e-10f)continue;
   float z=(a.z*u+b.z*v+c.z*w)/(u+v+w);
   if(z>.055f&&z<best){best=z;tri=i;}
  }
  if(tri<0)continue;
  for(int j=1;j<=8;j++)if(tri>=t.frame[j].start&&tri<t.frame[j].end)part=j;
  auto &f=t.frame[part];
  V p=f.local(V{0,0,best}-f.origin)*(1/t.size),d=f.local({0,0,-1});
  result[0]=p.x;result[1]=p.y;result[2]=p.z;
  result[3]=d.x;result[4]=d.y;result[5]=d.z;result[6]=part;result[7]=best;
  // Roll of the camera in this part's tangent plane.
  V across=norm(cross(f.z,{0,0,-1}));
  result[8]=across.x;result[9]=across.y;
  return result;
 }
 return nullptr;
}
constexpr int capacity=32768;
Cut cuts[capacity];int heads[8192],cursor;
U people[64],pets[4096];
API(actorKeys) U* actorKeys(){return people;}
API(petKeys) U* petKeys(){return pets;}
int bucket(U key){return hash(key)&8191;}
API(bladeContact) int blade(U key,int human,float x,float y,float z,float a,float b,float c,float age,float angle,int part){
 if(!(angle>=-3.15f&&angle<=3.15f))angle=.548f;
 if(part<0||part>8)part=0;
 V point={x,y,z},normal={a,b,c};
 if(!key||dot(normal,normal)<.01f||cursor>=capacity)return 0;
 normal=norm(normal);
 int &head=heads[bucket(key)],number=0;
 for(int j=head;j;j=cuts[j-1].next){
  auto &q=cuts[j-1];
  if(q.id!=key||q.person!=bool(human))continue;
  V d=q.point-point;
  if((q.part==part&&dot(d,d)<.0004f&&dot(normal,q.normal)>.72f&&ab(sin1(q.angle-angle))<.2f)||++number>=24)return 0;
 }
 cuts[cursor]={key,bool(human),point,normal,head,angle,part};
 head=++cursor;
 return 1;
}
// A short reaction layered over the animated skeleton. Branch once per
// animal. Grounded feet stay planted while the shoulders and head lead.
struct Reaction{U key;float start;V direction;bool attack;float power;};
Reaction recent[64];int last;
API(clearCuts) void clearCuts(){
 cursor=last=targetCount=0;memset(heads,0,sizeof heads);memset(recent,0,sizeof recent);
}
API(animalReaction) void react(U key,double at,float x,float y,int attack,float power){
 if(!key)return;
 int slot=last&63;
 for(int i=0;i<64;i++)if(recent[i].key==key){slot=i;break;}
 if(slot==(last&63))last++;
 recent[slot]={key,float(at-bonds::clockStart),norm({x,y,0}),bool(attack),sat(power)};
}
// A body that has just been struck shows every moment of it.
bool reacting(U key){
 if(last)for(auto &r:recent)if(r.key==key&&T>=r.start&&T-r.start<.7f)return true;
 return false;
}
struct Pose{
 V chest,head;bool active;
 Pose(U id,float k,V up){
  active=false;
  if(!id||!last||rollBody||shadowPass)return;
  for(auto &r:recent)if(r.key==id){
   float t=T-r.start;
   if(t<0||t>.68f)return;
   V away=projectRay(r.direction);
   auto pulse=[&](float a,float b,float c){return sm(a,b,t)*(1-sm(b,c,t));};
   if(r.attack){
    float brace=pulse(0,.155f,.29f),drive=pulse(.155f,.31f,.62f),settle=pulse(.32f,.46f,.68f);
    chest=away*(.19f*drive-.082f*brace)+up*(.046f*drive-.122f*brace-.058f*settle);
    head=away*(.18f*pulse(.19f,.315f,.55f)-.062f*brace)+up*(.05f*brace-.106f*drive);
   }else{
    float shock=pulse(0,.083f,.316f),sink=pulse(.04f,.15f,.35f),release=pulse(.16f,.31f,.54f);
    chest=away*(.133f*shock-.035f*release)+up*(.027f*release-.115f*sink);
    head=away*(.109f*pulse(.035f,.125f,.29f)-.042f*release)+up*(.084f*shock-.061f*sink);
   }
   chest=chest*(k*r.power);head=head*(k*r.power);active=true;return;
  }
 }
};
int drawn=0;
API(bladeMarks) int bladeMarks(){return drawn;}
// Project each slit onto the current posed triangles. The mesh can change
// topology with LOD or clipping, so never save a vertex/triangle index.
void marks(int start,U key,bool person,V origin,V axis,V side,V up,float size){
 skinStart=start;skinEnd=count;
 if(shadowPass)return;
 Frame frames[9]={{origin,axis,side,up,start,count}};
 for(int i=0;i<8;i++){
  auto &f=legs[i];
  if(!person&&f.start>=start&&f.end>f.start&&f.end<=count)frames[i+1]=f;
  f.end=0;
 }
 if(!key||origin.z>22||origin.z<-3)return;
 const bool handed=bodyChip::wearing>-2;
 if((count>start||handed)&&origin.z<=12&&targetCount<128){
  auto &t=targets[targetCount++];
  t.key=key;t.person=person;t.size=size;
  t.parts[0]=t.parts[1]=bodyChip::used;t.bands[0]=t.bands[1]=bodyChip::bandsUsed;t.worn[0]=t.worn[1]=kept::worn;
  if(handed){t.parts[0]=bodyChip::firstPart;t.bands[0]=bodyChip::firstBand;t.worn[0]=bodyChip::firstWorn;}
  for(int i=0;i<9;i++)t.frame[i]=frames[i];
 }
 if(!cursor)return;
 for(int j=heads[bucket(key)];j;j=cuts[j-1].next){
  auto &q=cuts[j-1];
  if(q.id!=key||q.person!=person)continue;
  auto &frame=frames[q.part];
  V aim=frame.origin+frame.apply(q.point)*size,dir=frame.apply(q.normal);
  float best=1.e8f;V hit={},normal={};
  for(int i=frame.start;i+2<frame.end;i+=3){
   V a=verts[i].p,e=verts[i+1].p-a,f=verts[i+2].p-a,n=cross(e,f);
   float det=dot(n,dir);
   if(ab(det)<1.e-8f)continue;
   float d=dot(n,a-aim)/det;
   V p=aim+dir*d,v=p-a;
   bool inside=dot(cross(v,f),dir)/det>=0&&dot(cross(e,v),dir)/det>=0&&
     dot(cross(e-v,f-v),dir)/det>=0;
   if(!inside)p=a+(e+f)*.333333f;
   V diff=p-aim;
   float cost=dot(diff,diff)+(inside?0:.032f*size*size);
   if(cost<best){
    best=cost;hit=p;normal=norm(n)*(det<0?-1.f:1.f);
   }
  }
  if(best>=1.e8f)continue;
  V across=norm(cross(frame.z,normal));
  if(dot(across,across)<.5f)across=frame.y;
  float length=mn(.078f,.067f*size);
  V along=(across*cos1(q.angle)+cross(normal,across)*sin1(q.angle))*length;
  V width=cross(normal,along)*.117f;
  // A shallow tapered incision with a much narrower warm rim.
  V p=hit+normal*.003f;
  U ink=pack(rgb(0x751c23)),rim=pack(rgb(0xc85449));
  emit(p-along,p+width,p+along,ink,ink,ink);
  emit(p-along,p+along,p-width,ink,ink,ink);
  emit(p-along,p-width,p-width*1.39f,rim,rim,rim);
  emit(p+along,p-width*1.39f,p-width,rim,rim,rim);
  drawn++;
 }
}
bool bandage(U key){
 if(!key||!wrapped[0])return false;
 int low=1,high=wrapped[0]>4096?4096:int(wrapped[0]);
 while(low<=high){
  int j=(low+high)>>1;
  if(wrapped[j]==key)return true;
  if(wrapped[j]<key)low=j+1;else high=j-1;
 }
 return false;
}
// Does this animal wear something that has to be fitted to its triangles?
bool marked(U key){
 if(bandage(key))return true;
 for(int j=key&&cursor?heads[bucket(key)]:0;j;j=cuts[j-1].next)if(cuts[j-1].id==key)return true;
 return false;
}
// Clip a band from the posed torso so it fits different builds.
void wrap(int start,V origin,V dir,float width){
 int end=count;
 for(int i=start;i+2<end;i+=3){
  V a[6],b[6];
  for(int j=0;j<3;j++)a[j]=verts[i+j].p;
  int n=3;
  for(int pass=0;pass<2;pass++){
   int m=0;float side=pass?-1:1;
   for(int j=0,k=n-1;j<n;k=j++){
    float d=dot(dir,a[j]-origin)*side-width,e=dot(dir,a[k]-origin)*side-width;
    if((d<=0)!=(e<=0))b[m++]=mix(a[k],a[j],e/(e-d));
    if(d<=0)b[m++]=a[j];
   }
   n=m;for(int j=0;j<n;j++)a[j]=b[j];
  }
  U c=pack(rgb(0xffefd0));
  for(int j=2;j<n;j++)emit(a[0]*.99955f,a[j-1]*.99955f,a[j]*.99955f,c,c,c);
 }
}
// What an animal leaves on the ground. Eight numbers each: x, y, size, facing,
// whether it is liquid (2 while it falls), the shape, how old (0 to 1) and
// this one's own number.
constexpr int signLimit=240;
float traces[1+8*signLimit];
API(animalSigns) float* signs(){return traces;}
enum Scat{Heap,Pellets,Balls,Pat,Twist,Splash,Tubes};
void droppings(const float *s){
 const int kind=int(s[5]);const float old=s[6];const U id=U(s[7]);
 auto r=[&](int n){return rand1(id+n*977);};
 // Fresh is dark and wet. It dries pale and sinks into the ground.
 const V dark=mix(rgb(0x33261a),rgb(0x9a8a6c),old*.8f);
 const V light=mix(rgb(0x56422b),rgb(0xb4a585),old*.8f);
 const float low=1-.5f*old;
 if(kind==Pellets)for(int j=0;j<9;j++){
  const float a=TAU*r(j),d=.1f*root(r(j+20));
  oval(pos(d*cos1(a),d*sin1(a),.015f*low+(j>6?.018f:0)),{.018f+.005f*r(j+40),.0135f,.0135f*low},j%3?dark:light,4);
 }else if(kind==Balls)for(int j=0;j<7;j++){
  const float a=TAU*j/5.f+r(j),d=j<5?.085f:.03f;
  oval(pos(d*cos1(a),d*sin1(a),(j<5?.036f:.085f)*low),{.052f+.01f*r(j+9),.045f,.042f*low},j%2?dark:light,5);
 }else if(kind==Pat){
  oval(pos(0,0,.01f),{.17f,.155f,.026f*low},dark,9);
  oval(pos(.02f,.012f,.026f*low),{.115f,.1f,.021f*low},light,8);
  oval(pos(.025f,.02f,.041f*low),{.055f,.05f,.014f*low},dark,6);
 }else if(kind==Twist||kind==Tubes){
  const int n=kind==Twist?3:5;const float thick=kind==Twist?.026f:.032f;
  for(int j=0;j<n;j++){
   const float a=(r(j)-.5f)*(kind==Twist?1.1f:2.6f),u=(j-(n-1)*.5f)*(kind==Twist?.068f:.045f),v=(r(j+7)-.5f)*.05f,l=kind==Twist?.044f:.052f;
   rod(pos(u-l*cos1(a),v-l*sin1(a),thick*low),pos(u+l*cos1(a),v+l*sin1(a),thick*low),thick,thick*(j==n-1?.35f:.9f),j%2?light:dark,5);
  }
 }else if(kind==Splash){
  const V white=mix(rgb(0xf0ede0),rgb(0xb9b39c),old);
  oval(pos(0,0,.004f),{.05f,.036f,.006f},white,7);
  oval(pos(.045f,.02f,.004f),{.02f,.013f,.005f},white,5);
  oval(pos(.004f,-.003f,.009f),{.016f,.01f,.006f},dark,4);
 }
}
void draw(){
 for(int i=0;i<signLimit&&i<traces[0];i++){
  const float* s=traces+1+8*i;
  float x=s[0],y=s[1],d=root(sq(x-X)+sq(y-Y));
  if(d>40)continue;
  float z=terrainZ(x,y);
  if(!visible({x,y,z},1))continue;
  LocalRig rig;space({x,y,z},s[3],s[2],d);
  if(s[4]){
   oval(pos(0,0,.006f),{.21f,.13f,.012f},rgb(0x79613a),7);
   if(s[4]>1)rod(pos(.12f,0,.39f),pos(0,0,.014f),.009f,.013f,rgb(0xd9b558),4);
  }else if(int(s[5])!=Heap)droppings(s);
  else for(int j=0;j<4;j++){
   oval(pos(.071f*cos1(j*2),.069f*sin1(j*2),j==3?.092f:.035f),{.076f,.067f,.065f},rgb(j==3?0x78553b:0x583c2c),5);
  }
 }
}
}
