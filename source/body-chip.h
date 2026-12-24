// Limbs and torsos handed to the graphics card as parts. A rounded part is a
// few numbers: a tube between two joints, or an oval on three axes. The card
// turns each into its triangles, projects and lights them, and lays the coat
// on, so a herd costs its thinking and not its corners. public/body-chip.js
// repeats corner() and Skin::wear() below: change both together.
namespace bodyChip {
constexpr int most=16384,skinsMost=512,sizes=27,kinds=6*sizes,ringsMost=16384,bandsMost=32768;
enum Kind {Oval,Tube,Cone,Ball,Rings,Flame};
// Places are metres from the eye along the chart. Its colour is base+k*lit,
// where k is the light that falls on the corner.
struct Part {
 V at;float code;       // kind and sides
 V x;float skin;        // the coat it wears, or -1
 V y;float a;           // oval: its half sizes. Tube: a side, a radius at each end
 V z;float b;
 V base;float c;
 V lit;float spare;
};
// The coat, build and pose of one animal, in camera space.
struct Skin {
 V anchor;float width;
 V dir;float tone;
 V side;float warmth;
 V up;float size;
 V chest;float reacts;
 V head;float tired;
 float tuck,category,patterned,spare;
};
// A limb that swells and tapers is a row of rings. A band closes the gap
// between a ring and the next one.
struct Ring {
 V at;float w;
 V side;float d;
 V depth;float widens;
 V col;float deepens;
 V light;float drifts;  // The colour turns into this one twice around.
 float fade;V axis;     // Along the bone. Not always square to the ring.
};
// Clothes, faces and hair are grids of points. The points are kept in the
// frame of the body or head that wears them, so they are worked out once for
// each look, and a person costs one of these a frame.
struct Sheet {
 V at;float first;      // its first spot
 V x;float sway;        // how far it swings now, and along which axis
 V y;float axis;
 V z;float sides;
 V inside;float wrap;   // The first and last columns are the same.
 float fade,rows,reach,spare;
};
// Rings and sheets share a list. In a band, ring also says which row of a
// sheet it is, from 1, above the lowest 16 bits.
union Row {Ring ring;Sheet sheet;};
struct Band {int ring,sides;};
Part parts[most],sorted[most];Skin skins[skinsMost];
Row joints[ringsMost];Band bands[bandsMost],sortedBands[bandsMost];
int used,skinsUsed,ringsUsed,bandsUsed,corners;
bool on;              // The card is there and the player wants it.
int firstPart,firstBand,firstWorn; // Of whoever is being drawn.
int wearing=-2;       // -2 closed, -1 bare, otherwise the skin of the parts.
int flameSides(int n){return n>1?5:3;}
int flameRows(int n){return n>1?7:n?4:3;}
bool round(int kind){return kind==Oval||kind==Ball;}
int rowsOf(int kind,int n){return kind==Ball?n>9?6:n>6?4:3:n>=7?5:3;}
int cornersOf(int kind,int n){
 if(kind==Flame)return flameSides(n)*(6*flameRows(n)-9);
 return round(kind)?6*n*(rowsOf(kind,n)-1):kind==Cone?3*n:6*n;}
API(bodyChip) void bodyChipOn(int yes){on=yes;}
API(bodyChipParts) Part* bodyPartList(){return sorted;}
API(bodyChipBands) Band* bodyBands(){return sortedBands;}
API(bodyChipRings) Row* bodyRings(){return joints;}
API(bodyChipRingCount) int bodyRingCount(){return ringsUsed;}
API(bodyChipSkins) Skin* bodySkinList(){return skins;}
API(bodyChipSkinCount) int bodySkinCount(){return skinsUsed;}
API(bodyChipCorners) int bodyCornerCount(){return corners;}
// A kept body in one pose (kept.h): the row where its bones start, its corners
// in the list of faces, whether bends keep their length, as in a hand, and
// its first point.
struct Worn {int row,first,corners,round,point;};
constexpr int wornMost=512,wornRows=12;
Worn wornList[wornMost];struct Ball {V at;float reach;int model;} wornBalls[wornMost];
API(bodyChipWorn) Worn* bodyWorn(){return wornList;}
API(bodyChipWornCount) int bodyWornCount(){return kept::worn;}
// Rest to pose: x*p.x+y*p.y+z*p.z+at. joint is where the bone begins, at rest.
struct Limb {V x,y,z,at,joint;};
// The numbers of one pose, 12 rows of the shared list.
struct Pose {float blink,smile,fade,size;V empty;float pad;struct {V x;float a;V y;float b;V z;float c;V at;float d;} bone[17];};
static_assert(sizeof(Pose)<=wornRows*sizeof(Row));
Pose &poseAt(int row){return *reinterpret_cast<Pose*>(joints+row);}
// A point of a sheet. It moves by slide for every unit the sheet swings, and
// by lift whichever way that is.
struct Spot {V at;float slide;V col;float lift;};
constexpr int wide=512,keptMost=160*wide,spotsMost=416*wide,shapesMost=2048;
Spot spots[spotsMost];
int stored,sent;                    // Spots that stay, and those the card has.
// Behind them is a ring for points that change. What was written lately can be
// drawn again. A frame may fill half of it, so a pose no older than the other
// half is safe.
constexpr int ringRoom=spotsMost-keptMost;
unsigned long long ringHead,ringSent,ringFrame;
// Room for some points in a row, or -1.
int passingSpots(int many){
 unsigned long long at=ringHead;
 if(int(at%ringRoom)+many>ringRoom)at+=ringRoom-at%ringRoom;
 if(at+many-ringFrame>ringRoom/2)return -1;
 ringHead=at+many;return keptMost+int(at%ringRoom);
}
struct Shape {unsigned long long key;int first;float reach,wrap;};
Shape shapes[shapesMost];int shapesUsed;
void forget(){stored=sent=shapesUsed=0;for(auto &q:shapes)q.key=0;}
API(bodyChipSpots) Spot* bodySpots(){return spots;}
// Rows of spots the card still needs, three times first and number: those that
// stay, and the ring, which may go around its end.
int due[6];
API(bodyChipDue) int* bodySpotsDue(){
 due[0]=sent/wide;due[1]=sent<stored?(stored-1)/wide-due[0]+1:0;sent=stored;
 for(int i=2;i<6;i++)due[i]=0;
 if(ringHead-ringSent>=ringRoom){due[2]=keptMost/wide;due[3]=ringRoom/wide;}
 else if(ringHead>ringSent){
  const int from=int(ringSent%ringRoom),to=int((ringHead-1)%ringRoom),first=from/wide,last=to/wide;
  due[2]=keptMost/wide+first;
  if(from<=to)due[3]=last-first+1;
  else{due[3]=ringRoom/wide-first;due[4]=keptMost/wide;due[5]=last+1;}
 }
 ringSent=ringHead;return due;
}
// The card starts empty.
API(bodyChipForget) void bodySpotsForget(){sent=0;ringSent=ringHead>ringRoom?ringHead-ringRoom:0;}
void begin(){
 used=skinsUsed=ringsUsed=bandsUsed=corners=0;wearing=-2;ringFrame=ringHead;::kept::begin();
 if(stored>keptMost*7/8||shapesUsed>shapesMost*3/4)forget();
}
// Everything a sheet's points depend on, besides its frame and its swing.
struct Key {
 unsigned long long v=0x9e3779b97f4a7c15ull;
 template<class T> Key with(const T &t)const{
  static_assert(sizeof(T)%4==0);
  Key k=*this;U w[sizeof(T)/4];__builtin_memcpy(w,&t,sizeof t);
  for(U q:w){k.v=(k.v^q)*0xff51afd7ed558ccdull;k.v^=k.v>>32;}
  return k;
 }
};
// The points change too often to be worth keeping.
constexpr Key passing={0};
struct Swing {float far=0;int axis=0;};
// Parts drawn while this is open go to the card.
struct Open {
 int first=used,old=wearing;
 Open(bool wanted,bool coated){
  if(!wanted||!on||!gpu||shadowPass||used>most-900||ringsUsed>ringsMost-900||bandsUsed>bandsMost-1800||coated&&skinsUsed>=skinsMost){wearing=-2;return;}
  firstPart=used;firstBand=bandsUsed;firstWorn=kept::worn;
  if(!coated){wearing=-1;return;}
  skins[wearing=skinsUsed++]={};
 }
 ~Open(){wearing=old;}
};
bool open(){
 return wearing>-2&&used<most&&!shadowPass&&!grove::bend&&!completeRig&&!cachedGrove&&!riderBounds&&guard<=0;
}
// Swelling limbs only come from people, and people wear no coat.
bool openRings(int sides,int n){return wearing==-1&&sides<sizes&&ringsUsed+n<=ringsMost&&bandsUsed+n<=bandsMost&&open();}
V fromEye(V v){return geographic((v-(eye-modelTile))+(modelTail-cameraTail));}
void colours(Part &p,V col){
 const V dark=::light(col,0),full=::light(col,1);
 p.base=mix(dark,haze,fade);p.lit=(full-dark)*(1-fade);
}
bool seen(V center,float r){return notice::whole||visibleCam(projectRay(center),r);}
void add(const Part &p,int kind,int n){
 corners+=cornersOf(kind,n);
 Part &q=parts[used++];q=p;q.code=kind*sizes+n;q.skin=wearing;
}
void tube(V a,V b,V side,float r,float end,V col,int n){
 Part p={};p.at=fromEye(a);p.x=geographic(b-a);
 if(!seen(p.at+p.x*.5f,root(dot(p.x,p.x))*.6f+1.3f*mx(r,end)))return;
 p.x=b-a;p.y=side;p.a=r;p.b=end;colours(p,col);add(p,end>0?Tube:Cone,n);
}
void oval(V a,V size,V l,V t,V u,V col,int n,Kind kind=Oval){
 Part p={};p.at=fromEye(a);
 if(!seen(p.at,1.2f*root(mx(dot(l,l),mx(dot(t,t),dot(u,u))))))return;
 p.x=l;p.y=t;p.z=u;p.a=size.x;p.b=size.y;p.c=size.z;colours(p,col);add(p,kind,n);
}
// A licking tongue: where it is rooted, which way it leans, and how far its
// bends have travelled. n is how finely it is cut.
void flame(V at,V lean,float reach,float len,float w,float turn,float sway,float roll,float swell,float tone,int n){
 Part p={};p.at=fromEye(at);
 if(!seen(p.at+V{0,0,.5f*reach}+lean*(.5f*len),len+w))return;
 p.x={lean.x,lean.y,reach};p.y={len,w,turn};p.z={sway,roll,swell};p.base={tone,0,0};add(p,Flame,n);
}
// The next ring of a limb. It joins the one before unless a seam or a start
// says otherwise.
void ring(V at,V axis,V side,V depth,float w,float d,float widens,float deepens,float drifts,V col,V light,int sides,bool joined){
 if(joined){bands[bandsUsed++]={ringsUsed-1,sides};corners+=6*sides;}
 joints[ringsUsed++].ring={fromEye(at),w,side,d,depth,widens,col,deepens,light,drifts,fade,axis};
}
float along(V v,int axis){return axis>1?v.z:axis?v.y:v.x;}
// Hand over a kept body, or say no. hub is the bone its middle hangs on.
bool wearModel(const kept::Model &m,const Limb *b,int bones,int hub,float blink,float smile,float size,bool round){
 if(wearing!=-1||!m.key||ringsUsed+wornRows>ringsMost||kept::worn>=wornMost||!open())return false;
 const Limb &h=b[hub];const V c=m.middle;
 const V at=fromEye(h.at)+geographic(h.x*c.x+h.y*c.y+h.z*c.z);
 const float reach=1.4f*m.reach*root(mx(dot(h.x,h.x),mx(dot(h.y,h.y),dot(h.z,h.z))));
 if(!seen(at,reach))return true;
 Pose &p=poseAt(ringsUsed);p.blink=blink;p.smile=smile;p.fade=fade;p.size=size;
 for(int i=0;i<bones;i++){const V j=b[i].joint;p.bone[i]={b[i].x,j.x,b[i].y,j.y,b[i].z,j.z,fromEye(b[i].at),0};}
 wornBalls[kept::worn]={at,reach,int(&m-kept::models)};
 wornList[kept::worn++]={ringsUsed,3*m.face,3*m.faces,round,m.first};
 ringsUsed+=wornRows;corners+=3*m.faces;return true;
}
// Hand over a sheet that people::sheet() was asked for, or say no.
template<class F> bool sheet(Key key,V p,V x,V y,V z,int nu,int nv,V inside,F point,Swing swing){
 if(!openRings(nu,nv))return false;
 const int many=(nu+1)*(nv+1);
 Shape made={},*shape=&made;
 if(key.v){
  int i=int(key.v%shapesMost);while(shapes[i].key&&shapes[i].key!=key.v)i=(i+1)%shapesMost;
  shape=shapes+i;
 }
 if(!shape->key){
  if(key.v&&stored+many>keptMost||shapesUsed>shapesMost-2)return false;
  const int first=key.v?stored:passingSpots(many);if(first<0)return false;
  *shape={key.v,first,0,0};shapesUsed+=key.v>0;if(key.v)stored+=many;
  Spot *q=spots+shape->first;
  for(int j=0;j<=nv;j++)for(int i=0;i<=nu;i++,q++){
   V col,other;q->at=point(i,j,col,0.f);q->col=col;q->slide=q->lift=0;
   if(swing.axis>=0&&key.v){
    const float a=along(point(i,j,other,1.f)-q->at,swing.axis),b=along(point(i,j,other,-1.f)-q->at,swing.axis);
    q->slide=.5f*(a-b);q->lift=.5f*(a+b);
   }
   const V d=q->at-inside;shape->reach=mx(shape->reach,root(dot(d,d))+ab(q->slide)+ab(q->lift));
  }
  q=spots+shape->first;const V d=q[nu].at-q[0].at,e=q[nv/2*(nu+1)+nu].at-q[nv/2*(nu+1)].at;
  shape->wrap=dot(d,d)+dot(e,e)<1e-8f;
 }
 const V at=fromEye(p);
 const float reach=1.1f*shape->reach*root(mx(dot(x,x),mx(dot(y,y),dot(z,z))));
 if(!seen(at+geographic(x*inside.x+y*inside.y+z*inside.z),reach))return true;
 for(int j=1;j<=nv;j++)bands[bandsUsed++]={ringsUsed|j<<16,nu};
 corners+=6*nu*nv;
 joints[ringsUsed++].sheet={at,float(shape->first),x,swing.far,y,float(swing.axis),z,float(nu),inside,shape->wrap,fade,float(nv),reach,0};
 return true;
}
// A direction in one number: two of twelve bits, on a folded octahedron.
float folded(V n){
 const float s=1/mx(1e-9f,ab(n.x)+ab(n.y)+ab(n.z));float x=n.x*s,y=n.y*s;
 if(n.z<0){const float u=(1-ab(y))*(x<0?-1:1);y=(1-ab(x))*(y<0?-1:1);x=u;}
 return fl((x*.5f+.5f)*4095+.5f)*4096+fl((y*.5f+.5f)*4095+.5f);
}
V unfolded(float v){
 const float a=fl(v/4096),x=a/4095*2-1,y=(v-a*4096)/4095*2-1,z=1-ab(x)-ab(y);
 return z<0?norm(V{(1-ab(y))*(x<0?-1:1),(1-ab(x))*(y<0?-1:1),z}):norm(V{x,y,z});
}
// Hand over a finished piece of skin, or say no: `strips` rows of `sides`
// faces. point(i,j) is a Knot. Its colour comes without the light. A coated
// body may wear it.
struct Knot {V p,n,col;};
// With apart, every second strip is a gap between two pieces.
void strips(int ring,const Sheet &p){
 const int sides=int(p.sides),rows=int(p.rows),step=p.sway>0?2:1;
 for(int j=1;j<=rows;j+=step){bands[bandsUsed++]={ring|j<<16,sides};corners+=6*sides;}
}
template<class F> bool grid(int sides,int strips,F point,bool apart=false){
 if(wearing<-1||sides>=sizes||ringsUsed>=ringsMost||bandsUsed+strips>bandsMost||!open())return false;
 const int first=passingSpots((sides+1)*(strips+1));if(first<0)return false;
 Spot *q=spots+first;V base={},lo={},hi={};
 // Columns run the other way, so faces are cut along the same diagonal as in
 // fauna.h.
 for(int j=0;j<=strips;j++)for(int i=sides;i>=0;i--,q++){
  const Knot k=point(i,j);if(q==spots+first)base=k.p;
  const V d=k.p-base;*q={d,0,k.col,folded(k.n)};
  lo={mn(lo.x,d.x),mn(lo.y,d.y),mn(lo.z,d.z)};hi={mx(hi.x,d.x),mx(hi.y,d.y),mx(hi.z,d.z)};
 }
 const V d=hi-lo;
 joints[ringsUsed].sheet={fromEye(base),float(first),{1,0,0},float(apart),{0,1,0},-2,{0,0,1},float(sides),(lo+hi)*.5f,0,fade,float(strips),.55f*root(dot(d,d)),float(wearing+1)};
 bodyChip::strips(ringsUsed,joints[ringsUsed].sheet);ringsUsed++;return true;
}
// Poses that wait (notice.h). Parts and sheets are the same size.
constexpr int heldRoom=1<<15;
union Piece {Part part;Row row;Piece(){}};static_assert(sizeof(Piece)==96);
Piece heldPieces[heldRoom];unsigned long long heldHead;
struct Held {U id;int parts,rings;unsigned long long from,spots;V foot;float yaw;} held[notice::slots];
Mark mark(){return {used,ringsUsed,ringHead};}
bool holds(int slot,U id){
 const Held &h=held[slot];if(h.id!=id)return false;
 return !(h.parts+h.rings)||heldHead-h.from<=heldRoom&&ringHead-h.spots<=ringRoom&&ringFrame+ringRoom/2-h.spots<=ringRoom
  &&open()&&wearing>=0&&used+h.parts<=most&&ringsUsed+h.rings<=ringsMost&&bandsUsed<bandsMost-1800;
}
void hold(int slot,U id,const Mark &m,V foot,float yaw){
 Held &h=held[slot];h={0,used-m.parts,ringsUsed-m.rings,heldHead,m.spots,foot,yaw};
 const int n=h.parts+h.rings;if(n>heldRoom/8)return;
 if(int(heldHead%heldRoom)+n>heldRoom)heldHead+=heldRoom-heldHead%heldRoom;
 h.id=id;h.from=heldHead;heldHead+=n;Piece *q=heldPieces+h.from%heldRoom;
 for(int i=0;i<h.parts;i++)(q++)->part=parts[m.parts+i];
 for(int i=0;i<h.rings;i++)(q++)->row=joints[m.rings+i];
}
void again(int slot,V foot,float yaw){
 const Held &h=held[slot];const Piece *q=heldPieces+h.from%heldRoom;
 const float c=cos1(yaw-h.yaw),s=sin1(yaw-h.yaw);
 auto turn=[&](V v){return V{v.x*c-v.y*s,v.y*c+v.x*s,v.z};};
 for(int i=0;i<h.parts;i++,q++){
  Part &p=parts[used++];p=q->part;p.at=foot+turn(p.at-h.foot);p.x=turn(p.x);p.y=turn(p.y);p.z=turn(p.z);
  p.skin=wearing;corners+=cornersOf(int(p.code)/sizes,int(p.code)%sizes);
 }
 for(int i=0;i<h.rings;i++,q++){
  Sheet &p=joints[ringsUsed].sheet;p=q->row.sheet;p.at=foot+turn(p.at-h.foot);p.x=turn(p.x);p.y=turn(p.y);p.z=turn(p.z);
  p.spare=wearing+1;strips(ringsUsed++,p);
 }
}
U inked(const Part &p,V n){
 return pack(p.base+p.lit*sat(dot(n,sun)*.78f+.2f+n.z*.18f));
}
// Row r and side j of a tongue of fire.
Vert tip(const Part &p,int r,int j){
 const int n=int(p.code)%sizes,rows=flameRows(n);
 const float u=r/float(rows-1),bend=.11f*p.y.x*root(u);
 const float wide=p.y.y*(r==rows-1?0:(.55f+1.5f*u)*(1-u)*(1.12f+.1f*sin1(p.z.z-6*u))),a=TAU*j/flameSides(n)+p.y.z+1.6f*u;
 const V col=u<.34f?mix(rgb(0xffd45e),rgb(0xffa02c),u*2.95f):
       u<.7f?mix(rgb(0xffa02c),rgb(0xf4601a),(u-.34f)*2.78f):mix(rgb(0xf4601a),rgb(0xb82a10),(u-.7f)*3.33f);
 const V rise=V{p.x.x,p.x.y,0}*(u*u*p.y.x)+V{bend*sin1(p.z.x-5.2f*u)+cos1(a)*wide,bend*cos1(p.z.y-4.6f*u)+sin1(a)*wide,p.x.z*u};
 return {projectRay(p.at+geographic(rise)),(pack(col*p.base.x)&0xffffff)|0x40000000};
}
// Corner i round and j along, in camera space.
Vert corner(const Part &p,int i,int j){
 const int kind=int(p.code)/sizes,n=int(p.code)%sizes;
 const float c=cos1(TAU*i/n),s=sin1(TAU*i/n);
 if(round(kind)){
  const float b=PI*j/rowsOf(kind,n)-PI*.5f,w=cos1(b),h=sin1(b);
  const V out=p.x*(c*w/sq(p.a))+p.y*(s*w/sq(p.b))+p.z*(h/sq(p.c));
  return {projectRay(p.at+geographic(p.x*(c*w)+p.y*(s*w)+p.z*h)),inked(p,norm(out))};
 }
 const V f=norm(p.x),l=p.y,t=cross(f,l),v=l*c+t*s;
 const V slope=f*((p.a-p.b)/mx(.0001f,root(dot(p.x,p.x))));
 return {projectRay(p.at+geographic((j?p.x:V{})+v*(j?p.b:p.a))),inked(p,norm(v+slope))};
}
Vert corner(const Ring &q,int i,int sides){
 const float c=cos1(TAU*i/sides),s=sin1(TAU*i/sides);
 const V n=norm(q.side*(c*q.d)+q.depth*(s*q.w)-q.axis*(q.widens*c*c*q.d+(q.deepens*s+q.drifts)*s*q.w));
 const V col=mix(q.col,q.light,.5f+.5f*cos1(2*TAU*i/sides)),dark=light(col,0),full=light(col,1);
 Part p={};p.base=mix(dark,haze,q.fade);p.lit=(full-dark)*(1-q.fade);
 return {projectRay(q.at+geographic(q.side*(q.w*c)+q.depth*(q.d*s))),inked(p,n)};
}
// Column i and row j of a sheet, lit from its neighbours like people::sheet().
Vert corner(const Sheet &q,int i,int j){
 const int nu=int(q.sides),nv=int(q.rows);
 auto rest=[&](V v){return q.x*v.x+q.y*v.y+q.z*v.z;};
 auto spot=[&](int i,int j)->const Spot&{return spots[int(q.first)+j*(nu+1)+i];};
 if(q.axis<-1.5f){
  const Spot &s=spot(i,j);const V dark=light(s.col,0),full=light(s.col,1);
  Part k={};k.base=mix(dark,haze,q.fade);k.lit=(full-dark)*(1-q.fade);
  return {projectRay(q.at+geographic(rest(s.at))),inked(k,rest(unfolded(s.lift)))};
 }
 auto place=[&](int i,int j){
  const Spot &s=spot(i,j);const float far=s.slide*q.sway+s.lift*ab(q.sway);
  return rest(s.at)+(q.axis>1?q.z:q.axis>0?q.y:q.x)*far;
 };
 const V p=place(i,j),x=place(i<nu?i+1:q.wrap?1:nu,j)-place(i?i-1:q.wrap?nu-1:0,j),y=place(i,j<nv?j+1:j)-place(i,j?j-1:j);
 V n=cross(x,y),out=p-rest(q.inside);
 if(dot(n,n)<1e-14f)n=out;
 if(dot(n,out)<0)n=n*-1;
 const V col=spot(i,j).col,dark=light(col,0),full=light(col,1);
 Part k={};k.base=mix(dark,haze,q.fade);k.lit=(full-dark)*(1-q.fade);
 return {projectRay(q.at+geographic(p)),inked(k,norm(n))};
}
// One end of a band, whatever it belongs to.
Vert corner(const Band &b,int i,int end){
 const Row &q=joints[(b.ring&65535)+(b.ring>>16?0:end)];
 return b.ring>>16?corner(q.sheet,i,(b.ring>>16)-1+end):corner(q.ring,i,b.sides);
}
// A point of a kept body as the card has it.
Vert corner(const Worn &w,const kept::Point &q){
 const Pose &p=poseAt(w.row);
 auto turn=[&](int k,V v){const auto &b=p.bone[k];return b.x*v.x+b.y*v.y+b.z*v.z;};
 V rest=q.at;if(q.slider)rest=rest+q.slide*(q.slider>1?p.smile:p.blink);
 V at,n;
 if(w.round){
  // Mixing two bones shortens a bend, so stretch it back about the joint.
  auto pair=[&](int a,int b,float t,V &normal){
   const V j={p.bone[b].a,p.bone[b].b,p.bone[b].c},d=rest-j;V v=mix(turn(a,d),turn(b,d),t);normal=norm(mix(turn(a,q.n),turn(b,q.n),t));
   if(t>0&&t<1)v=v*(p.size*root(dot(d,d)/mx(1e-12f,dot(v,v))));
   return p.bone[b].at+geographic(turn(b,j)+v);
  };
  at=pair(q.bone[0],q.bone[1],q.weight[0]/255.f,n);
  if(q.weight[2]){V m;const V o=pair(1,q.bone[2],q.weight[1]/255.f,m);const float t=q.weight[2]/255.f;at=mix(at,o,t);n=mix(n,m,t);}
 }else{
  at=n={};
  for(int k=0;k<3;k++)if(q.weight[k]){const float t=q.weight[k]/255.f;at=at+(p.bone[q.bone[k]].at+geographic(turn(q.bone[k],rest)))*t;n=n+turn(q.bone[k],q.n)*t;}
 }
 n=norm(n);
 const float l=sat(dot(n,sun)*.78f+.2f+n.z*.18f)*(1-.28f*q.spare/255.f);
 return {projectRay(at),pack(mix(light(q.col,l),haze,p.fade))};
}
void expand(int worn){
 const Worn &w=wornList[worn];const kept::Model &m=kept::models[wornBalls[worn].model];
 static Vert posed[kept::Most];
 for(int i=0;i<m.points;i++)posed[i]=corner(w,kept::points[m.first+i]);
 const unsigned short (*f)[3]=kept::faces+m.face;
 for(int i=0;i<m.faces;i++){const Vert &a=posed[f[i][0]],&b=posed[f[i][1]],&c=posed[f[i][2]];emit(a.p,b.p,c.p,a.c,b.c,c.c);}
}
// The coat of coat(), for one corner.
Vert wear(const Skin &q,Vert p){
 const V delta=p.p-q.anchor;const float scale=1/q.size,up=dot(delta,q.up)*scale,along=dot(delta,q.dir)*scale;
 if(q.tone>0){
  p.p=p.p+q.side*(q.width*dot(delta,q.side));
  V c=unpack(p.c);
  p.c=pack({c.x*(q.tone+q.warmth),c.y*q.tone,c.z*(q.tone-q.warmth)});
 }
 if(q.reacts>0)p.p=p.p+(q.chest+q.head*sm(.23f,.93f,along))*sm(.06f,.58f,up);
 if(q.tired>.001f){V c=unpack(p.c);p.c=pack(mix(c,V{.92f,.89f,.75f}*dot(c,V{.3f,.58f,.12f}),.74f*q.tired));}
 if(q.tuck>0)p.p=p.p-q.up*(mn(mx(0,up)*.52f,.26f+.16f*sm(.12f,.7f,along))*q.size*q.tuck);
 if(q.patterned>0){
  const float s=dot(delta,q.side)*scale;
  const U u=U(mx(0,mn(63,32+along*15+s*3))),v=U(mx(0,mn(31,(q.category==1?16:7)+up*10+s*6)));
  const U bits=u+64*v+2048*U(q.category);
  p.c=(p.c&0xfcfcfc)|((bits&3)<<0)|((bits&12)<<6)|((bits&48)<<12)|((80+(bits>>6))<<24);
 }
 return p;
}
// The triangles of a part as the card draws them, for whoever has to touch
// them: a shot, a hand, a test.
void expand(const Part &p){
 const int kind=int(p.code)/sizes,n=int(p.code)%sizes;
 if(kind==Flame){
  const int sides=flameSides(n),last=flameRows(n)-1;
  for(int r=1;r<=last;r++)for(int j=0;j<sides;j++){
   const Vert a=tip(p,r-1,j),b=tip(p,r,j),c=tip(p,r-1,(j+1)%sides),d=tip(p,r,(j+1)%sides);
   emit(a.p,b.p,c.p,a.c,b.c,c.c);if(r<last)emit(c.p,b.p,d.p,c.c,b.c,d.c);
  }
  return;
 }
 const int rows=round(kind)?rowsOf(kind,n):1;
 auto at=[&](int i,int j){Vert v=corner(p,i,j);return p.skin>=0?wear(skins[int(p.skin)],v):v;};
 auto put=[](Vert a,Vert b,Vert c){emit(a.p,b.p,c.p,a.c,b.c,c.c);};
 for(int i=1;i<=n;i++)for(int j=1;j<=rows;j++){
  if(!round(kind))put(at(i-1,0),at(i,0),at(i-1,1));
  else if(j>1)put(at(i-1,j-1),at(i,j-1),at(i,j));
  if(kind==Tube)put(at(i-1,1),at(i,0),at(i,1));
  else if(round(kind)&&j<rows)put(at(i-1,j-1),at(i,j),at(i-1,j));
 }
}
void expand(const Band &b){
 for(int i=1;i<=b.sides;i++){
  const int coat=b.ring>>16?int(joints[b.ring&65535].sheet.spare)-1:-1;
  auto at=[&](int i,int end){const Vert v=corner(b,i,end);return coat>=0?wear(skins[coat],v):v;};
  const Vert p=at(i-1,0),q=at(i,0),r=at(i-1,1),s=at(i,1);
  emit(p.p,q.p,s.p,p.c,q.c,s.c);emit(p.p,s.p,r.p,p.c,s.c,r.c);
 }
}
API(bodyChipExpand) int bodyExpandAll(){for(int i=0;i<used;i++)expand(parts[i]);for(int i=0;i<bandsUsed;i++)expand(bands[i]);for(int i=0;i<kept::worn;i++)expand(i);return count;}
// Does any corner of the part come near a ray from the eye?
bool nearRay(const Part &p,float u,float v,float r){
 const bool round=bodyChip::round(int(p.code)/sizes);
 const V c=projectRay(round?p.at:p.at+geographic(p.x*.5f));
 float reach=round?root(mx(dot(p.x,p.x),mx(dot(p.y,p.y),dot(p.z,p.z)))):.5f*root(dot(p.x,p.x))+mx(p.a,p.b);
 reach=1.2f*reach+(p.skin>=0?.35f*skins[int(p.skin)].size:0)+r*mx(0,c.z);
 return c.z>-reach&&ab(c.x-u*c.z)<reach*(1+ab(u))&&ab(c.y-v*c.z)<reach*(1+ab(v));
}
bool nearRay(const Band &b,float u,float v,float r){
 V c;float reach;
 if(b.ring>>16){
  const Sheet &p=joints[b.ring&65535].sheet;
  c=projectRay(p.at+geographic(p.x*p.inside.x+p.y*p.inside.y+p.z*p.inside.z));reach=p.reach+(p.spare>0?.35f*skins[int(p.spare)-1].size:0);
 }else{
  const Ring &p=joints[b.ring].ring,&q=joints[b.ring+1].ring;const V d=q.at-p.at;
  c=projectRay(mix(p.at,q.at,.5f));reach=.6f*root(dot(d,d))+mx(mx(p.w,p.d),mx(q.w,q.d));
 }
 reach+=r*mx(0,c.z);
 return c.z>-reach&&ab(c.x-u*c.z)<reach*(1+ab(u))&&ab(c.y-v*c.z)<reach*(1+ab(v));
}
// Borrow the triangles near a ray. Forget them by putting count back.
void expandNear(int from,int to,float u,float v,float r){
 for(int i=from;i<to;i++)if(nearRay(parts[i],u,v,r))expand(parts[i]);
}
void expandBands(int from,int to,float u,float v,float r,bool people=false){
 auto coated=[](const Band &b){return b.ring>>16&&joints[b.ring&65535].sheet.spare>0;};
 for(int i=from;i<to;i++)if(!(people&&coated(bands[i]))&&nearRay(bands[i],u,v,r))expand(bands[i]);
}
void expandWorn(int from,int to,float u,float v,float r){
 for(int i=from;i<to;i++){
  const V c=projectRay(wornBalls[i].at);const float reach=wornBalls[i].reach+r*mx(0,c.z);
  if(c.z>-reach&&ab(c.x-u*c.z)<reach*(1+ab(u))&&ab(c.y-v*c.z)<reach*(1+ab(v)))expand(i);
 }
}
// Put parts of one shape next to each other. Each row: kind, sides, corners,
// first part, number of parts.
int rows[5*kinds];
float lighting[16];    // The sun these parts were coloured for, the east ratio, then what
                       // a colour keeps in shade, gains in light and has at least, and the haze.
API(bodyChipLight) float* bodyLight(){return lighting;}
API(bodyChipDraws) int* bodyDraws(){return rows;}
API(bodyChipSort) int bodySort(){
 lighting[0]=sun.x;lighting[1]=sun.y;lighting[2]=sun.z;lighting[3]=chartEast;
 const V least=light({},0),shade=light({1,1,1},0)-least,gain=light({1,1,1},1)-light({1,1,1},0);
 const V *tell[]={&shade,&gain,&least,&haze};
 for(int i=0;i<4;i++){lighting[4+3*i]=tell[i]->x;lighting[5+3*i]=tell[i]->y;lighting[6+3*i]=tell[i]->z;}
 int size[kinds]={},from[kinds],n=0,total=0;
 for(int i=0;i<used;i++)size[int(parts[i].code)]++;
 for(int k=0;k<kinds;k++){
  from[k]=total;if(!size[k])continue;
  int *r=rows+5*n++;r[0]=k/sizes;r[1]=k%sizes;r[2]=cornersOf(r[0],r[1]);r[3]=total;r[4]=size[k];
  total+=size[k];
 }
 int slots[sizes]={};
 for(int i=0;i<bandsUsed;i++)slots[bands[i].sides]++;
 for(int k=0,at=0;k<sizes;k++){
  const int amount=slots[k];slots[k]=at;if(!amount)continue;
  int *r=rows+5*n++;r[0]=Rings;r[1]=k;r[2]=6*k;r[3]=at;r[4]=amount;at+=amount;
 }
 for(int i=0;i<bandsUsed;i++)sortedBands[slots[bands[i].sides]++]=bands[i];
 for(int i=0;i<used;i++)sorted[from[int(parts[i].code)]++]=parts[i];
 return n;
}
}
