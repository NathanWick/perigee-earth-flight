// Juniper City. The whole city is a function of its address. Each block,
// lot, floor and room is derived from a seed when somebody looks at it or
// touches it, then kept in a small cache. Drawing, walking, vehicles and
// prompts all read the same boxes. Nothing is stored for an unvisited room.
//
// World axes: x east, y north, z up, in metres. Every edge is parallel to
// x or y, so a contact test is a plain interval comparison.
extern U revision;
namespace metro {
constexpr int columns=18,rows=20,maxLots=6144;
constexpr float pitchX=130.8f,pitchY=79.6f;
// An avenue is 16.8 m from curb to curb with 3.6 m sidewalks. A cross
// street is 11.2 m with 3.4 m sidewalks.
constexpr float avenue=8.4f,street=5.6f,avenueLot=12,streetLot=9;
constexpr float apronWidth=260,plinth=.16f,slab=.3f,shaftBack=2.3f;
bool ready;
float west,south,ground;
struct Item {
 float x,y,z,hx,hy,hz;
 U tint,trim;
 B shape,material,pattern,flags;
 float data[4];
 bool covers(float a,float b)const{return ab(a-x)<hx&&ab(b-y)<hy;}
};
enum Shape {Box,Pillar,AxleX,AxleY,Oval,GableX,GableY,CabinX,CabinY,Auto};
enum Material {Plain,Facade,Roof,Brick,Wood,Tile,Carpet,Concrete,Glass,Leaves,Lamp,Paint,Door,Slide,Picture,Books,Shingle,Sign,Screen,Goods,Slab,Metal,Fabric,Stone,Signal,Grass,Clock,Rubble};
enum Flag {Solid=1,Indoor=2,Hidden=4,Weathered=8};
enum Zone {Downtown,Midtown,Residences,Rowhouses,Houses,Industry,Park,Plaza,Civic,Lot};
enum Kind {Office,Flats,Hotel,Rowhouse,House,Shed,Library,Church,Museum,School,Hospital,Market,Garage,Tower};
enum Use {Hall,Living,Bedroom,Bath,Kitchen,Desks,Meeting,Lobby,Suite,Classroom,Ward,Storage,Aisles,Reading,Nave,Gallery,Parking,Terrace,Belfry,
 Cafe=32,Grocer,Bookshop,Clothes,Restaurant,Gym,Pharmacy,Bank,Barber,Electronics,Bakery,Florist,Bar,Toys,shopEnd};
// A coarse grid over one storey or one block. A foot, wheel or tool only
// meets the few boxes in its own cell.
struct Index {
 static constexpr int side=16,room=9000;
 float x,y,u,v;
 short head[side*side],next[room],item[room];int used;
 int slot(float a,float k)const{return mx(0,mn(side-1,int(a*k)));}
 void build(const Item *q,int n){
  float x1=-1e9f,y1=-1e9f;x=y=1e9f;used=0;
  for(int i=0;i<side*side;i++)head[i]=0;
  for(int i=0;i<n;i++)if(q[i].flags&Solid){x=mn(x,q[i].x-q[i].hx);y=mn(y,q[i].y-q[i].hy);x1=mx(x1,q[i].x+q[i].hx);y1=mx(y1,q[i].y+q[i].hy);}
  u=side/mx(.1f,x1-x);v=side/mx(.1f,y1-y);
  for(int i=0;i<n;i++)if(q[i].flags&Solid){
   const int a0=slot(q[i].x-q[i].hx-x,u),a1=slot(q[i].x+q[i].hx-x,u),b0=slot(q[i].y-q[i].hy-y,v),b1=slot(q[i].y+q[i].hy-y,v);
   for(int b=b0;b<=b1;b++)for(int a=a0;a<=a1;a++)if(used<room-1){auto &h=head[a+b*side];next[++used]=h;item[used]=i;h=used;}
  }
 }
 template<typename F> void at(const Item *q,float a,float b,F f)const{
  for(int k=head[slot(a-x,u)+side*slot(b-y,v)];k;k=next[k]){auto &t=q[item[k]];if(t.covers(a,b))f(t);}
 }
};
struct Room {float u0,v0,u1,v1;int use,shop;};
// Craters dug since a building was put down somewhere else.
bool struck(float x,float y,float halfWidth,float halfDepth,int since){
 for(int j=since;j<damage::count;j++){
  const auto &p=damage::area[j];
  if(sq(mx(0,ab(x-p.x)-halfWidth))+sq(mx(0,ab(y-p.y)-halfDepth))<sq(p.r))return true;
 }
 return false;
}
struct Building {
 float x,y,w,d,floorHeight,entry,corridor,door;
 U key,wall,trim;
 B turn,kind,levels,style,shops,windows,zone,tiers;
 B step[2];
 short block;
 mutable U checked;
 mutable bool collapsed;
 bool razed; // brought down by hits, from edit 236
 bool moved; // carried off, see Load
 int since;V shift;
 float reach()const{return turn&1?d*.5f:w*.5f;}
 float depth()const{return turn&1?w*.5f:d*.5f;}
 float level(int i)const{return i?entry+(i-1)*floorHeight:0;}
 float height()const{return plinth+level(levels);}
 bool covers(float a,float b)const{return ab(a-x)<=reach()&&ab(b-y)<=depth();}
 bool lost()const{
  if(razed)return true;
  if(!damage::count)return false;
  if(checked!=impactRevision){checked=impactRevision;collapsed=moved?struck(x+shift.x,y+shift.y,reach(),depth(),since):impactBox(x,y,reach(),depth());}
  return collapsed;
 }
 // Is its own lot empty?
 bool gone()const{return moved||lost();}
};
Building lots[maxLots];
struct Fall {int lot;float sink;} falling[8];
int falls;
int total,firstLot[columns*rows+1];
struct Block {B zone,closedWest,closedSouth,seed;};
Block blocks[columns*rows];
API(metroBlocks) Block* metroBlocksApi(){return blocks;}
struct Dice {
 U s;
 U next(){s=hash(s+0x9e3779b9u);return s;}
 int operator()(int n){return int((next()>>8)%U(n));}
 float range(float a,float b){return a+(b-a)*float(next()>>8)*(1/16777216.f);}
};
U dice(int a,int b){return seed(a*7919+b,b*104729-a);}
bool inside(float x,float y,float margin=0){
 return ready&&x>west-margin-avenueLot&&x<west+columns*pitchX+margin+avenueLot&&y>south-margin-streetLot&&y<south+rows*pitchY+margin+streetLot;
}
float grade(float x,float y,float z){
 if(!inside(x,y,apronWidth))return z;
 float a=mx(ab(x-west-columns*pitchX*.5f)-columns*pitchX*.5f-avenueLot,ab(y-south-rows*pitchY*.5f)-rows*pitchY*.5f-streetLot);
 return a<=0?ground:mix(z,ground,sm(apronWidth,0,a));
}

// Plain ground colours for the chart and for browsers without WebGL.
V paving(float x,float y){
 const int i=int(fl((x-west)/pitchX)),j=int(fl((y-south)/pitchY));
 x-=west+pitchX*fl((x-west)/pitchX+.5f);y-=south+pitchY*fl((y-south)/pitchY+.5f);
 const B zone=blocks[int(mx(0,mn(columns-1,i)))+columns*int(mx(0,mn(rows-1,j)))].zone;
 if(ab(x)<avenue||ab(y)<street)return rgb(0x3b3d41);
 if(ab(x)<avenueLot||ab(y)<streetLot)return rgb(0x9b968d);
 return rgb(zone==Park||zone==Rowhouses||zone==Houses?0x5f8a3c:zone==Plaza?0xa8947a:zone==Industry||zone==Lot?0x4b4c4e:0x85837f);
}

// ------------------------------------------------------------ the plan
Zone zoneAt(int i,int j){
 if(i==9&&(j==9||j==10))return Plaza;
 if(i>=4&&i<=6&&j>=11&&j<=14)return Park;
 if((i==14&&j==5)||(i==2&&j==5)||(i==15&&j==15)||(i==1&&j==16))return Park;
 if((i==9&&j==11)||(i==8&&j==8)||(i==12&&j==12)||(i==6&&j==6)||(i==3&&j==9)||(i==14&&j==9)||(i==11&&j==4)||(i==7&&j==16))return Civic;
 float x=(i-9.f)*pitchX,y=(j-9.5f)*pitchY;
 float d=root(x*x*.72f+y*y)+130*(float(dice(i,j)&255)/255-.5f);
 if(i>=15&&j<=4)return Industry;
 if(d<235)return Downtown;
 if(d<395)return (dice(i,j+77)&15)==3?Lot:Midtown;
 if(d<590)return Residences;
 if(d<790)return Rowhouses;
 return Houses;
}
constexpr U bricks[]={0x9b4f3b,0x87402f,0xa9654a,0x7a4a3c,0xb98a6a,0xc9b295,0x6d3f38,0xa57b5d};
constexpr U stones[]={0xd9cdb8,0xc9bfae,0xe6dcc8,0xb5aca0,0xcabfae,0xa9a49b};
constexpr U metals[]={0x5b7488,0x46606f,0x6b7f8c,0x3c4c5a,0x7d8d95,0x4d6b72};
constexpr U paints[]={0xe9dfc9,0xb9c8c3,0xd8b48c,0x93a7b5,0xc98f78,0xd6cf9f,0xe8e4dc,0x8fa58b,0xb7a6b8,0xe0bfa8};
constexpr U sidings[]={0xf0ebe0,0xc8d3d5,0xb7c4ab,0xe3d3b2,0xa9b9c9,0xd9c0ad,0x8f9ea6,0xefe6cf};
Building &lay(int block,float x,float y,float w,float d,int turn,int kind,int levels,Dice &r){
 auto &b=lots[total<maxLots-1?total++:maxLots-1];
 b={};
 b.x=x;b.y=y;b.w=w;b.d=d;b.turn=turn;b.kind=kind;b.levels=levels;b.block=block;
 b.key=r.next();b.zone=blocks[block].zone;b.windows=15;
 b.entry=4.4f;b.floorHeight=kind==Office||kind==School||kind==Hospital?3.6f:3.15f;
 b.corridor=d*.5f;
 b.style=kind==Office?(levels>10?r(3)==0?1:2:r(2)?3:1):0;
 b.wall=bricks[r(8)];b.trim=stones[r(6)];
 if(b.style==1||b.style==3)b.wall=stones[r(6)];
 if(b.style==2){b.wall=metals[r(6)];b.trim=metals[r(6)];}
 b.tiers=1;b.step[0]=b.step[1]=levels;
 return b;
}
// Setbacks keep the lift, stairs and corridor in every tier.
void crown(Building &b,Dice &r){
 if(b.levels<16||b.w<30||b.d<32)return;
 b.tiers=2+(b.levels>26);
 b.step[0]=B(b.levels*(.42f+.02f*r(9)));
 b.step[1]=b.tiers>2?B(b.levels*(.76f+.01f*r(8))):b.levels;
}
void planBlock(int i,int j){
 int id=i+j*columns;firstLot[id]=total;
 Dice r{dice(i+31,j+57)};
 const float x0=west+i*pitchX+avenueLot,y0=south+j*pitchY+streetLot;
 const float W=pitchX-2*avenueLot,H=pitchY-2*streetLot,cx=x0+W*.5f,cy=y0+H*.5f;
 const int zone=blocks[id].zone;
 if(zone==Downtown){
  int n=r(3)==0?3:2;
  float each=W/n;
  for(int k=0;k<n;k++){
   float w=mn(each-4-r(4),50),d=mn(H-5-r(9),50);
   bool rotate=(n==2&&r(2));
   int turn=rotate?(k?1:3):r(2)*2;
   float x=x0+each*(k+.5f),y=cy;
   if(turn==0)y=y0+3+d*.5f;else if(turn==2)y=y0+H-3-d*.5f;
   int far=int(root(sq(x-west-9.5f*pitchX)+sq(y-south-10*pitchY)));
   int levels=mx(12,46-far/9+r(15)-6);
   auto &b=lay(id,x,y,rotate?d:w,rotate?w:d,turn,r(6)==0?Hotel:Office,levels,r);
   if(b.kind==Hotel){b.d=mn(b.d,24);b.levels=mn(b.levels,24);b.style=r(2)?1:7;b.floorHeight=3.15f;b.wall=stones[r(6)];
    b.step[0]=b.step[1]=b.levels;
    if(b.turn==0)b.y=y0+3+b.d*.5f;if(b.turn==2)b.y=y0+H-3-b.d*.5f;
    if(b.turn==1)b.x=x0+each*(k+1)-3-b.d*.5f;if(b.turn==3)b.x=x0+each*k+3+b.d*.5f;}
   else crown(b,r);
   b.shops=1;
  }
 }else if(zone==Midtown||zone==Residences){
  for(int side=0;side<2;side++){
   int n=3+r(zone==Midtown?3:2);
   float cuts[7]={0},sum=0;
   for(int k=0;k<n;k++){cuts[k+1]=1+.45f*r.range(-1,1);sum+=cuts[k+1];}
   float at=0;
   for(int k=0;k<n;k++){
    float w=cuts[k+1]*W/sum,d=zone==Midtown?20+r(6):18+r(4);
    bool office=zone==Midtown&&r(3)==0&&w>20;
    if(office)d=26;
    int levels=zone==Midtown?6+r(office?9:8):4+r(5);
    if(w<15)levels=mn(levels,5);
    float inset=zone==Residences?1.6f:0;
    auto &b=lay(id,x0+at+w*.5f,side?y0+H-inset-d*.5f:y0+inset+d*.5f,w,d,side?2:0,office?Office:zone==Midtown&&r(7)==0&&w>18?Hotel:Flats,levels,r);
    if(!office)b.style=r(3)==0?7:r(4)==0?1:0;
    if(b.style==7)b.wall=paints[r(10)];
    b.shops=zone==Midtown||r(2);
    // Neighbours share a blind party wall. Corner lots look onto the avenue.
    int left=side?1:3,right=side?3:1;
    if(k>0)b.windows&=~(1<<(side?1:3));
    if(k<n-1)b.windows&=~(1<<(side?3:1));
    (void)left;(void)right;
    if(side)b.x=x0+W-at-w*.5f;
    at+=w;
   }
  }
 }else if(zone==Rowhouses){
  int n=14;float w=W/n;
  for(int side=0;side<2;side++)for(int k=0;k<n;k++){
   float d=11.5f+.5f*r(5),y=side?y0+H-2.6f-d*.5f:y0+2.6f+d*.5f;
   auto &b=lay(id,x0+(k+.5f)*w,y,w,d,side?2:0,Rowhouse,2+(r(4)>0)+(r(9)==0),r);
   b.entry=b.floorHeight=3.05f;b.style=r(3)?0:4;b.wall=b.style==4?paints[r(10)]:bricks[r(8)];
   b.door=-w*.5f+1.25f;
   if(k>0)b.windows&=~(1<<3);
   if(k<n-1)b.windows&=~(1<<1);
  }
 }else if(zone==Houses){
  int n=6;float w=W/n;
  for(int side=0;side<2;side++)for(int k=0;k<n;k++){
   float bw=10.5f+.5f*r(5),d=9.5f+.5f*r(5),front=6+.5f*r(4);
   float x=x0+(k+.5f)*w+(side?1:-1)*(w-bw-3.8f)*.5f*(1),y=side?y0+H-front-d*.5f:y0+front+d*.5f;
   auto &b=lay(id,x,y,bw,d,side?2:0,House,1+(r(5)>0),r);
   b.entry=b.floorHeight=2.95f;b.style=5;b.wall=sidings[r(8)];b.trim=0xf4f0e6;
   b.door=-bw*.5f+1.25f;
  }
 }else if(zone==Industry){
  int n=2;float w=W/n;
  for(int k=0;k<n;k++){
   auto &b=lay(id,x0+(k+.5f)*w,cy+6,w-9,H-18,0,Shed,1,r);
   b.entry=b.floorHeight=8.4f;b.style=6;b.wall=metals[r(6)];b.trim=0xd8dde0;
  }
 }else if(zone==Civic){
  constexpr int what[]={Museum,Garage,Library,School,Church,Hospital,Market,School};
  constexpr int where[][2]={{9,11},{8,8},{12,12},{6,6},{3,9},{14,9},{11,4},{7,16}};
  int kind=Library;
  for(int k=0;k<8;k++)if(where[k][0]==i&&where[k][1]==j)kind=what[k];
  float w=kind==Church?20:kind==Garage?84:kind==Market?70:72,d=kind==Church?40:kind==School||kind==Hospital?20:kind==Garage?46:38;
  int levels=kind==School?3:kind==Hospital?8:kind==Garage?5:1;
  auto &b=lay(id,cx,y0+(kind==Market?24:10)+d*.5f,w,d,0,kind,levels,r);
  b.style=kind==Market?6:kind==Hospital?3:kind==Garage?8:kind==School?0:1;
  b.wall=kind==School?bricks[1]:kind==Market?0xe4ded0:stones[r(3)];b.trim=stones[2];
  if(levels==1)b.entry=b.floorHeight=kind==Church?12.5f:kind==Market?6.5f:8.5f;
  if(kind==Garage)b.entry=b.floorHeight=3.2f;
  if(kind==Library||kind==Museum){b.levels=2;b.entry=b.floorHeight=5.2f;}
  b.step[0]=b.step[1]=b.levels;
 }else if(zone==Plaza&&j==10){
  auto &b=lay(id,cx,y0+H-15,14,14,0,Tower,1,r);
  b.style=1;b.wall=stones[0];b.trim=0x2c6f6a;b.entry=b.floorHeight=30;b.windows=15;
 }
}

// ------------------------------------------------- emitting local boxes
struct Frame {float x,y;int turn;};
Item *list;int listSize,listCap;
Room *roomList;int roomCount;
Frame at;float base;B common=Solid|Indoor;
constexpr float axis[]={1,0,-1,0,1};
V place(float a,float b){
 float c=axis[at.turn],s=axis[(at.turn+3)&3];
 return {at.x+a*c-b*s,at.y+a*s+b*c,0};
}
struct Within {
 Frame old=at;
 Within(float a,float b,int turn=0){V p=place(a,b);at={p.x,p.y,(at.turn+turn)&3};}
 ~Within(){at=old;}
};
Item spare;
Item &put(float a0,float a1,float b0,float b1,float z0,float z1,U tint,int material=Plain,int shape=Box,U trim=0,int pattern=0){
 if(listSize>=listCap)return spare;
 auto &q=list[listSize++];
 V p=place((a0+a1)*.5f,(b0+b1)*.5f);
 float u=ab(a1-a0)*.5f,v=ab(b1-b0)*.5f;
 if(at.turn&1){float t=u;u=v;v=t;
  if(shape==AxleX||shape==AxleY)shape=AxleX+AxleY-shape;
  if(shape==GableX||shape==GableY)shape=GableX+GableY-shape;
  if(shape==CabinX||shape==CabinY)shape=CabinX+CabinY-shape;}
 q={p.x,p.y,base+(z0+z1)*.5f,u,v,(z1-z0)*.5f,tint,trim?trim:tint,B(shape),B(material),B(pattern),common,{0,0,0,0}};
 return q;
}
Item &loose(float a0,float a1,float b0,float b1,float z0,float z1,U tint,int material=Plain,int shape=Box,U trim=0,int pattern=0){
 auto &q=put(a0,a1,b0,b1,z0,z1,tint,material,shape,trim,pattern);
 q.flags&=~Solid;return q;
}
void solidOnly(float a0,float a1,float b0,float b1,float z0,float z1){
 if(a1-a0<.01f||b1-b0<.01f)return;
 put(a0,a1,b0,b1,z0,z1,0).flags=Solid|Hidden;
}
constexpr float doorWidth=1,doorHeight=2.15f,half=.07f;
// The leaf turns on its hinge as the player approaches.
void leaf(float a,float b,bool along,U tint){
 auto &q=along?loose(a-doorWidth*.5f,a+doorWidth*.5f,b-.025f,b+.025f,.01f,doorHeight-.01f,tint,Door):
               loose(a-.025f,a+.025f,b-doorWidth*.5f,b+doorWidth*.5f,.01f,doorHeight-.01f,tint,Door);
 V h=along?place(a-doorWidth*.5f,b):place(a,b-doorWidth*.5f);
 q.data[0]=h.x;q.data[1]=h.y;q.data[2]=1;
}
constexpr float none=-999;
void wallA(float b,float a0,float a1,float top,U tint,float door=none,bool shut=true,int material=Plain){
 if(door==none){put(a0,a1,b-half,b+half,0,top,tint,material);return;}
 float l=door-doorWidth*.5f,r=door+doorWidth*.5f;
 if(l>a0)put(a0,l,b-half,b+half,0,top,tint,material);
 if(a1>r)put(r,a1,b-half,b+half,0,top,tint,material);
 put(l,r,b-half,b+half,doorHeight,top,tint,material);
 if(shut)leaf(door,b,true,0x8a5f3e);
}
void wallB(float a,float b0,float b1,float top,U tint,float door=none,bool shut=true,int material=Plain){
 if(door==none){put(a-half,a+half,b0,b1,0,top,tint,material);return;}
 float l=door-doorWidth*.5f,r=door+doorWidth*.5f;
 if(l>b0)put(a-half,a+half,b0,l,0,top,tint,material);
 if(b1>r)put(a-half,a+half,r,b1,0,top,tint,material);
 put(a-half,a+half,l,r,doorHeight,top,tint,material);
 if(shut)leaf(a,door,false,0x8a5f3e);
}
void room(float a0,float b0,float a1,float b1,int use,int shop=0){
 if(roomCount>=48)return;
 V p=place(a0,b0),q=place(a1,b1);
 roomList[roomCount++]={mn(p.x,q.x),mn(p.y,q.y),mx(p.x,q.x),mx(p.y,q.y),use,shop};
}
// Furniture stands with its back on b=0 and faces +b.
constexpr U fabrics[]={0x4c6b78,0xa25b45,0x6d7a55,0x8a7b9b,0xb89a63,0x3f4c5c,0x9a4d5c,0x777c80};
constexpr U woods[]={0x8b5e3c,0xb88654,0x5f4030,0xc8a274};
void lampAt(float a,float b,float top,float size=.5f){
 loose(a-size*.5f,a+size*.5f,b-size*.5f,b+size*.5f,top-.09f,top-.03f,0xffe9c0,Lamp);
}
void sofa(float w,U c){
 put(-w*.5f,w*.5f,.03f,.9f,.1f,.42f,c,Fabric);
 put(-w*.5f,w*.5f,.03f,.25f,.42f,.85f,c,Fabric);
 for(int s=-1;s<=1;s+=2)put(s*w*.5f-.1f,s*w*.5f+.1f,.03f,.9f,.1f,.6f,c,Fabric);
}
void bed(float w,U c,U wood){
 put(-w*.5f,w*.5f,.02f,.1f,0,1.05f,wood,Wood);
 put(-w*.5f,w*.5f,.1f,2.05f,.12f,.36f,wood,Wood);
 put(-w*.5f+.03f,w*.5f-.03f,.12f,2.03f,.36f,.56f,0xf3efe6,Fabric);
 loose(-w*.5f,w*.5f,.75f,2.06f,.38f,.6f,c,Fabric);
 for(int s=-1;s<=1;s+=2)loose(s*w*.24f-.3f,s*w*.24f+.3f,.16f,.56f,.56f,.7f,0xffffff,Fabric);
}
void table(float w,float d,U wood,float z=.75f){
 put(-w*.5f,w*.5f,-d*.5f,d*.5f,z-.05f,z,wood,Wood);
 for(int s=-1;s<=1;s+=2)for(int t=-1;t<=1;t+=2)loose(s*(w*.5f-.07f)-.03f,s*(w*.5f-.07f)+.03f,t*(d*.5f-.07f)-.03f,t*(d*.5f-.07f)+.03f,0,z-.05f,wood,Wood);
}
void chair(U c){
 put(-.22f,.22f,-.22f,.22f,.4f,.47f,c,Fabric);
 loose(-.22f,.22f,-.24f,-.19f,.47f,.92f,c,Fabric);
 for(int s=-1;s<=1;s+=2)for(int t=-1;t<=1;t+=2)loose(s*.19f-.02f,s*.19f+.02f,t*.19f-.02f,t*.19f+.02f,0,.4f,0x4a4038);
}
void desk(U wood,U c){
 {Within w(0,.4f);table(1.5f,.75f,wood);}
 loose(-.3f,.3f,.18f,.22f,.86f,1.24f,0x22272d,Screen);
 loose(-.05f,.05f,.16f,.24f,.75f,.88f,0x22272d);
 loose(-.24f,.24f,.42f,.56f,.75f,.77f,0x30353a);
 Within w(0,1.12f,2);chair(c);
}
void shelf(float w,U wood,int material=Books,float h=2.05f){
 put(-w*.5f,w*.5f,.02f,.36f,0,h,wood,material);
}
void plant(float s=1){
 put(-.17f*s,.17f*s,-.17f*s,.17f*s,0,.38f*s,0xb36b4a,Plain,Pillar);
 loose(-.38f*s,.38f*s,-.38f*s,.38f*s,.32f*s,1.35f*s,0x4f8a4c,Leaves,Oval);
}
void kitchen(float w,U c){
 put(-w*.5f,w*.5f,.02f,.62f,0,.88f,c,Wood);
 loose(-w*.5f,w*.5f,.02f,.65f,.88f,.92f,0x3b3f44,Stone);
 loose(-w*.5f,w*.5f,.02f,.36f,1.5f,2.15f,c,Wood);
 loose(-w*.5f+.72f,-w*.5f+1.32f,.6f,.63f,.12f,.8f,0x202428,Screen,Box,0,1);
 put(w*.5f,w*.5f+.7f,.02f,.68f,0,1.9f,0xd5dadc,Metal);
}
void toilet(){
 put(-.19f,.19f,.02f,.22f,.35f,.85f,0xf6f6f2);
 put(-.19f,.19f,.2f,.68f,0,.42f,0xf6f6f2,Plain,Pillar);
}
void basin(){
 put(-.4f,.4f,.02f,.48f,.35f,.86f,0xf0efe9,Stone);
 loose(-.36f,.36f,.015f,.035f,1.1f,1.9f,0xb9d3dc,Glass);
}
void counter(float w,U c){
 put(-w*.5f,w*.5f,-.32f,.32f,0,1.02f,c,Wood);
 loose(-w*.5f-.05f,w*.5f+.05f,-.37f,.37f,1.02f,1.07f,0xe8e1d4,Stone);
 loose(-.2f,.2f,-.2f,.05f,1.07f,1.36f,0x25292e,Screen);
}
void picture(float w,float z,int n){loose(-w*.5f,w*.5f,.0f,.04f,z,z+w*.72f,0xf4efe2,Picture,Box,0,n);}

// ----------------------------------------------------------- the rooms
void bathroom(float w,float d,Dice &r){
 room(0,0,w,d,Bath);
 {Within q(.5f,0);toilet();}
 {Within q(1.35f,0);basin();}
 // A corner shower leaves the floor clear for a wheelchair or a dropped tool.
 put(half,half+.86f,d-.86f-half,d-half,0,.1f,0xf4f4f0,Stone);
 put(half+.83f,half+.86f,d-.86f-half,d-half,.1f,2.05f,0xd8ecee,Glass);
 lampAt(w*.5f,d*.5f,2.6f,.3f);
}
void bedroom(float a0,float b0,float a1,float b1,Dice &r,bool leftDoor){
 room(a0,b0,a1,b1,Bedroom);
 float w=a1-a0,d=b1-b0,bw=w>2.9f?1.6f:1.1f;U c=fabrics[r(8)],wood=woods[r(4)];
 // Head to the far side wall, clear of the door beside the living room.
 {Within q(a0+half,b0+mx(bw*.5f+.55f,d*.5f+.2f),3);bed(bw,c,wood);}
 {Within q(a0+half,b0+mx(bw*.5f+.55f,d*.5f+.2f)-bw*.5f-.28f,3);put(-.22f,.22f,.02f,.42f,0,.5f,wood,Wood);loose(-.09f,.09f,.12f,.3f,.5f,.82f,0xffdfa6,Lamp,Pillar);}
 {Within q(a0+.75f,b1-half,2);if(d>3.9f)put(-.6f,.6f,.02f,.55f,0,2.1f,wood,Wood);}
 {Within q(a0+half,b0+d*.5f+.2f,3);picture(.8f,1.5f,r(16));}
 lampAt((a0+a1)*.5f,(b0+b1)*.5f,2.75f,.36f);
}
// a runs along the corridor, b runs from its wall to the windows.
void flat(float w,float d,float top,Dice &r,bool hotel){
 const U wall=hotel?0xe7dcc6:paints[6];
 const float bath=2.2f,deep=2.4f;
 wallB(bath,0,deep,top,wall,1.65f);
 {Within q(0,0);bathroom(bath,deep,r);}
 if(hotel||w<5.6f){
  wallA(deep,0,bath,top,wall);
  room(0,deep,w,d,hotel?Suite:Living);
  U c=fabrics[r(8)],wood=woods[r(4)];
  {Within q(half,mn(d-1.3f,deep+1.55f),3);bed(1.6f,c,wood);picture(.9f,1.55f,r(16));}
  {Within q(w-half,deep+1.6f,1);put(-.7f,.7f,.02f,.42f,0,.5f,wood,Wood);loose(-.55f,.55f,.05f,.1f,.95f,1.6f,0x15181c,Screen);}
  if(d>6.4f){Within q(w-half,d-1.2f,1);desk(wood,c);}
  if(!hotel&&w>4){Within q(w-half,1.2f,1);kitchen(1.5f,0xd9d2c3);}
  loose(bath+.2f,w-.9f,deep+1,deep+3,.0f,.015f,c,Carpet);
  lampAt(w*.55f,d*.6f,top-.1f,.4f);lampAt((bath+w)*.5f,1.2f,top-.1f,.3f);
  return;
 }
 const float split=mx(bath+half,w*.43f);
 wallA(deep,0,split,top,wall);
 wallB(split,deep,d,top,wall,deep+.95f);
 bedroom(0,deep,split,d,r,false);
 room(split,deep,w,d,Living);room(bath,0,w,deep,Kitchen);
 U c=fabrics[r(8)],wood=woods[r(4)];
 {Within q(w-half,1.6f,1);kitchen(mn(2.2f,deep),paints[r(10)]);}
 float mid=(split+w)*.5f;
 if(d>7.8f){Within q(w-1,4.1f);table(.8f,1.2f,wood);for(int s=-1;s<=1;s+=2){Within z(s*-.0f,s*.85f,s>0?2:0);chair(c);}}
 {Within q(w-half,d-1.9f,1);sofa(mn(2,w-split),c);picture(1,1.5f,r(16));}
 {Within q(split+half,d-1.9f,3);put(-.8f,.8f,.02f,.4f,0,.5f,wood,Wood);loose(-.6f,.6f,.05f,.1f,.6f,1.3f,0x15181c,Screen);}
 {Within q(w-.5f,d-.5f);plant();}
 loose(split+.6f,w-.5f,d-2.8f,d-.9f,0,.015f,fabrics[r(8)],Carpet);
 if(r(2)){Within q(split+half,d-3.6f,3);if(d>8.5f)shelf(1.1f,wood);}
 lampAt(mid,d-2,top-.1f,.4f);lampAt((bath+w)*.5f,1.2f,top-.1f,.3f);
}
void openDesks(float a0,float b0,float a1,float b1,float top,Dice &r){
 room(a0,b0,a1,b1,Desks);
 float w=a1-a0,d=b1-b0;
 int n=mx(1,int(w/3.4f)),k=mx(1,int(d/4.4f));
 U wood=woods[1+2*r(2)],c=fabrics[r(8)];
 for(int i=0;i<n&&listSize<listCap-60;i++)for(int j=0;j<k;j++){
  float a=a0+(i+.5f)*w/n,b=b0+(j+.5f)*d/k;
  if(r(9)==0){Within q(a,b);plant(1.1f);continue;}
  {Within q(a,b,0);desk(wood,c);}
  {Within q(a,b,2);desk(wood,c);}
  loose(a-.75f,a+.75f,b-.02f,b+.02f,.75f,1.15f,c,Fabric);
  lampAt(a,b,top,1.2f);
 }
}
void meeting(float a0,float b0,float a1,float b1,float top,Dice &r){
 room(a0,b0,a1,b1,Meeting);
 float a=(a0+a1)*.5f,b=(b0+b1)*.5f,l=mn(3,b1-b0-2.4f);U c=fabrics[r(8)];
 {Within q(a,b);table(1.2f,l,woods[r(4)]);}
 for(int s=-1;s<=1;s+=2)for(int i=0;i<3;i++){Within q(a+s*.95f,b+(i-1)*l*.31f,s>0?1:3);chair(c);}
 loose(a-.8f,a+.8f,b0+half,b0+half+.05f,1.1f,2,0x15181c,Screen);
 lampAt(a,b,top,.9f);
}
// The street door is at a=w/2, b=0. The counter stands near the back.
void shop(float w,float d,float top,int use,int name,Dice &r){
 room(0,0,w,d,use,name);
 U wood=woods[r(4)],c=fabrics[r(8)];
 const float lane=mn(1.1f,w*.2f);
 for(float b=2;b<d;b+=3.6f)for(int s=-1;s<=1;s+=2)lampAt(w*.5f+s*w*.24f,b,top-.05f,.6f);
 {Within q(w*.5f,d-1.75f,2);counter(mn(w-2.4f,3.4f),wood);}
 {Within q(w*.5f,d-half,2);shelf(mn(w-1,3.2f),wood,use==Cafe||use==Bakery||use==Bar||use==Grocer?Goods:Books);}
 float back=d-3.1f;
 bool tables=use==Cafe||use==Restaurant||use==Bar||use==Bakery;
 bool shelves=use==Grocer||use==Bookshop||use==Pharmacy||use==Electronics||use==Toys;
 for(int s=-1;s<=1;s+=2){
  float edge=s<0?half:w-half,near=w*.5f+s*lane,span=ab(edge-near);
  if(tables){
   for(float b=1.5f;b<back;b+=2.3f){
    float a=(edge+near)*.5f;
    if(span<1.1f)break;
    {Within q(a,b);table(.75f,.75f,wood);}
    for(int k=-1;k<=1;k+=2){Within q(a,b+k*.72f,k>0?2:0);chair(c);}
    loose(a-.07f,a+.07f,b-.07f,b+.07f,.75f,.9f,0xfff6e0,Plain,Pillar);
   }
   {Within q(edge,back*.5f,s<0?3:1);picture(1.2f,1.5f,r(16));}
  }else if(shelves){
   {Within q(edge,back*.5f+.4f,s<0?3:1);shelf(mx(1,back-1.4f),wood,use==Bookshop?Books:Goods,2.1f);}
   if(span>2.4f)for(float a=near+s*.35f;ab(a-edge)>1.6f;a+=s*2.1f)
    put(a-.3f,a+.3f,1.7f,back-.3f,0,1.45f,wood,use==Bookshop?Books:Goods);
  }else if(use==Clothes){
   for(float b=1.8f;b<back;b+=2.2f)if(span>1){float a=(edge+near)*.5f;
    loose(a-.55f,a+.55f,b-.02f,b+.02f,1.45f,1.49f,0xc9ced1,Metal);
    put(a-.5f,a+.5f,b-.2f,b+.2f,.45f,1.45f,fabrics[r(8)],Goods,Box,0,1);}
   {Within q(edge,back*.5f,s<0?3:1);loose(-.6f,.6f,.0f,.03f,.2f,2.1f,0xb9d3dc,Glass);}
  }else if(use==Gym){
   for(float b=1.6f;b<back;b+=1.7f)if(span>1.2f){float a=(edge+near)*.5f;
    put(a-.4f,a+.4f,b-.35f,b+.35f,0,.22f,0x24282d);loose(a-.38f,a+.38f,b+.28f,b+.34f,.22f,1.3f,0x5a636b,Metal);loose(a-.25f,a+.25f,b+.26f,b+.3f,1.1f,1.4f,0x15181c,Screen);}
  }else if(use==Florist){
   for(float b=1.5f;b<back;b+=1.25f)if(span>.9f){Within q((edge+near)*.5f,b);plant(.8f+.1f*r(5));}
  }else{
   for(float b=1.6f;b<back;b+=1.5f)if(span>.8f){Within q(edge,b,s<0?3:1);Within z(0,.45f);chair(c);
    if(use==Barber)loose(-.4f,.4f,-.44f,-.41f,.9f,1.9f,0xb9d3dc,Glass);}
  }
 }
 if(w>5)loose(w*.5f-1,w*.5f+1,.5f,2,.0f,.015f,c,Carpet);
}
void lobby(float a0,float b0,float a1,float b1,float top,Dice &r,U c){
 room(a0,b0,a1,b1,Lobby);
 float a=(a0+a1)*.5f;
 {Within q(a1-.75f,b1-2.6f,1);counter(2.2f,woods[r(4)]);}
 {Within q(a0+half,(b0+b1)*.5f,3);sofa(2,c);picture(1.3f,1.5f,r(16));}
 {Within q(a0+.55f,b0+.7f);plant(1.2f);}
 {Within q(a1-.55f,b0+.7f);plant(1.2f);}
 loose(a-1.1f,a+1.1f,b0+.6f,b1-.4f,0,.015f,c,Carpet);
 for(float b=b0+1.5f;b<b1;b+=3)lampAt(a,b,top-.05f,.9f);
}

// ------------------------------------------------------ whole floors
struct Plan {int lot,level,count,rooms;U impact;Item items[1800];Room room[48];Index index;};
constexpr int planSlots=96;
// A lost building keeps one more storey: what is left of it on the ground.
constexpr int Ruin=255;
Plan plans[planSlots];
struct Extent {float u0,v0,u1,v1;};
Extent extent(const Building &b,int level){
 float k=1;
 if(b.tiers>1&&level>=b.step[0])k=.78f;
 if(b.tiers>2&&level>=b.step[1])k=.56f;
 float w=mx(b.w*k,mn(b.w,19.f)),d=mx(b.d*k,mn(b.d,21.f));
 return {-w*.5f,b.corridor-d*.5f,w*.5f,b.corridor+d*.5f};
}
bool cored(int kind){return kind<=Hotel||kind==School||kind==Hospital;}
bool stairwell(int kind){return cored(kind)||kind==Rowhouse||kind==House||kind==Library||kind==Museum||kind==Garage;}
constexpr float coreLeft=-3.2f,coreRight=2.2f,liftLeft=-3.1f,liftRight=-.9f,stairLeft=-.7f,coreDepth=5.3f;
float coreFront(const Building &b){return b.corridor+.95f;}
// Opening in the ceiling of this level, in building coordinates.
Extent hole(const Building &b,int level){
 if(level>=b.levels-1||!stairwell(b.kind))return {0,0,0,0};
 if(b.kind==Rowhouse||b.kind==House)return {-b.w*.5f+half,3,-b.w*.5f+1.1f,3+4.3f};
 float c=coreFront(b);
 return {stairLeft,c+.6f,stairLeft+2.8f,c+5.2f};
}
int shopUse(const Building &b,int side){return Cafe+int(hash(b.key+91*side)%U(shopEnd-Cafe));}
int shopName(const Building &b,int side){return (shopUse(b,side)-Cafe)*4+int(hash(b.key+57*side)&3);}
constexpr float lobbyHalf=3.5f;
bool hasShops(const Building &b){return b.shops&&b.w>=15;}
API(metroShop) int metroShopApi(int lot,int side){return lot>=0&&lot<total&&hasShops(lots[lot])?shopName(lots[lot],side):-1;}
// Cars on the move, for the software view: a count, then east, north, up,
// heading, half height, style with bends, and colour. routines.js fills it.
float traffic[1+7*48];
API(metroTraffic) float* metroTrafficApi(){return traffic;}
void perimeter(const Building &b,const Extent &e,float top,int level){
 // Glass and masonry both stop a player. The visible wall, with its
 // openings, belongs to the facade.
 constexpr float t=.3f;
 solidOnly(e.u0,e.u1,e.v1-t,e.v1,0,top);
 solidOnly(e.u0,e.u0+t,e.v0+t,e.v1-t,0,top);solidOnly(e.u1-t,e.u1,e.v0+t,e.v1-t,0,top);
 float gaps[3],wide[3];int n=0;
 if(!level){
  if(b.kind==Garage){gaps[n]=-b.w*.5f+8;wide[n++]=3.4f;}
  else if(b.kind==Shed){gaps[n]=0;wide[n++]=2.4f;}
  else if(hasShops(b)){
   float c=(lobbyHalf+b.w*.5f)*.5f;
   gaps[n]=-c;wide[n++]=.95f;gaps[n]=0;wide[n++]=1.2f;gaps[n]=c;wide[n++]=.95f;
  }else{gaps[n]=b.door;wide[n++]=b.kind==Rowhouse||b.kind==House?.52f:1.2f;}
 }
 float a=e.u0;
 for(int i=0;i<n;i++){
  solidOnly(a,gaps[i]-wide[i],e.v0,e.v0+t,0,top);
  float over=b.kind==Shed?4.4f:b.kind==Garage?2.7f:b.kind==Rowhouse||b.kind==House?2.2f:2.6f;
  solidOnly(gaps[i]-wide[i],gaps[i]+wide[i],e.v0,e.v0+t,over,top);
  a=gaps[i]+wide[i];
 }
 solidOnly(a,e.u1,e.v0,e.v0+t,0,top);
}
void ceilingSlab(const Building &b,const Extent &e,float top,int level){
 Extent h=hole(b,level);
 U floor=b.kind==Office||b.kind==Garage?0x9b9d9c:b.kind==Hospital||b.kind==School?0xc9cdc6:woods[b.key>>9&3];
 int look=level==b.levels-1?3:b.kind==Garage||b.kind==Shed?2:b.kind==Office||b.kind==School||b.kind==Hospital?1:0;
 auto part=[&](float a0,float a1,float b0,float b1){if(a1-a0>.02f&&b1-b0>.02f)put(a0,a1,b0,b1,top,top+slab,floor,Slab,Box,0,look);};
 constexpr float in=.02f;
 if(h.u1==h.u0){part(e.u0+in,e.u1-in,e.v0+in,e.v1-in);return;}
 part(e.u0+in,h.u0,e.v0+in,e.v1-in);part(h.u1,e.u1-in,e.v0+in,e.v1-in);
 part(h.u0,h.u1,e.v0+in,h.v0);part(h.u0,h.u1,h.v1,e.v1-in);
}
void core(const Building &b,int level,float rise,float top){
 const float c=coreFront(b);const U wall=0xd8d2c6,steel=0xaab3b8;
 // Lift: a real cab at each landing, with doors that part for a rider.
 put(liftLeft-half,liftLeft+half,c,c+shaftBack,0,top,steel,Metal);
 put(liftRight-half,liftRight+half,c,c+shaftBack,0,top,steel,Metal);
 put(liftLeft,liftRight,c+shaftBack-half,c+shaftBack+half,0,top,steel,Metal);
 const float m=(liftLeft+liftRight)*.5f;
 put(liftLeft,m-.6f,c-half,c+half,0,top,steel,Metal);put(m+.6f,liftRight,c-half,c+half,0,top,steel,Metal);
 put(m-.6f,m+.6f,c-half,c+half,2.2f,top,steel,Metal);
 for(int s=-1;s<=1;s+=2){
  auto &q=loose(m+(s<0?-.6f:0),m+(s<0?0:.6f),c-.03f,c+.03f,.01f,2.19f,0xc4ccd0,Slide);
  V d=place(1,0),o=place(0,0),p=place(m,c);
  q.data[0]=(d.x-o.x)*s*.56f;q.data[1]=(d.y-o.y)*s*.56f;q.data[2]=p.x;q.data[3]=p.y;
 }
 loose(m-.35f,m+.35f,c-half-.02f,c-half,2.3f,2.55f,0xffb347,Screen,Box,0,16+level%64);
 loose(m-.6f,m+.6f,c+.5f,c+1.7f,2.5f,2.53f,0xfff3d8,Lamp);
 put(liftLeft-half,liftRight+half,c+shaftBack+half,c+coreDepth,0,top,wall);
 // Switchback stairs between solid walls.
 put(stairLeft-half,stairLeft+half,c,c+coreDepth,0,top,wall);
 put(stairLeft+2.8f-half,stairLeft+2.8f+half,c,c+coreDepth,0,top,wall);
 put(stairLeft,stairLeft+2.8f,c+5.2f,c+5.2f+2*half,0,top,wall);
 if(level<b.levels-1){
  constexpr int n=10;const float run=.32f,k=rise/(2*n);
  for(int i=0;i<n;i++){
   put(stairLeft+half,stairLeft+1.35f,c+.6f+i*run,c+.6f+(i+1)*run,mx(0,(i+1)*k-.24f),(i+1)*k,0xb9b2a4,Concrete);
   put(stairLeft+1.45f,stairLeft+2.8f-half,c+3.8f-(i+1)*run,c+3.8f-i*run,rise*.5f+(i+1)*k-.24f,rise*.5f+(i+1)*k,0xb9b2a4,Concrete);
  }
  put(stairLeft+half,stairLeft+2.8f-half,c+3.8f,c+5.2f,rise*.5f-.2f,rise*.5f,0xb9b2a4,Concrete);
 }
 put(stairLeft+1.35f,stairLeft+1.45f,c+.6f,c+3.8f,0,level<b.levels-1?top:1.1f,wall);
 if(level==b.levels-1&&level)put(stairLeft+half,stairLeft+1.35f,c+.55f,c+.65f,0,1.1f,0x5c646a,Metal);
 lampAt(stairLeft+1.4f,c+.3f,top-.05f,.4f);
}
void corridor(const Building &b,const Extent &e,float top,U tint){
 room(e.u0,b.corridor-.95f,e.u1,b.corridor+.95f,Hall);
 for(float a=e.u0+2;a<e.u1;a+=5)lampAt(a,b.corridor,top-.05f,.4f);
 loose(e.u0+.4f,e.u1-.4f,b.corridor-.65f,b.corridor+.65f,0,.012f,tint,Carpet);
}
// Divide a side of the corridor on the window rhythm of the facade.
void units(const Building &b,float a0,float a1,float depth,bool front,float top,Dice &r,int use){
 float length=a1-a0;
 if(length<3.2f){if(length>.3f){Within q(front?a1:a0,front?b.corridor-.95f:b.corridor+.95f,front?2:0);put(half,length-half,half,depth-.3f,0,top,0xcfc6b6);}return;}
 float want=use==Suite?4.3f:use==Classroom?9:use==Ward?6.2f:7;
 int n=mx(1,int(length/want+.35f));
 float w=length/n;
 for(int k=0;k<n;k++){
  // The local corner is on the corridor, facing the windows.
  Within q(front?a1-k*w:a0+k*w,front?b.corridor-.95f:b.corridor+.95f,front?2:0);
  const U wall=0xe4dccb;
  Dice room0{hash(b.key+int(roomCount)*131+k*17+(front?7:0)+r.next())};
  float door=use==Suite||use==Living?mn(2.2f+.75f,w-.65f):use==Classroom?1.2f:w*.5f;
  wallA(0,0,w,top,wall,door);
  if(k)wallB(0,half,depth-.3f,top,wall);
  if(use==Suite||use==Living){flat(w,depth-.3f,top,room0,use==Suite);continue;}
  room(0,0,w,depth,use);
  U c=fabrics[room0(8)],wood=woods[room0(4)];
  if(use==Classroom){
   loose(w-half-.05f,w-half,depth*.5f-1.6f,depth*.5f+1.6f,.9f,2.1f,0x2f4f43);
   {Within z(w-1.4f,depth*.5f,1);desk(wood,c);}
   for(float a=1.2f;a<w-3;a+=1.7f)for(float d=2;d<depth-1;d+=1.45f){{Within z(a,d);table(.65f,.6f,wood,.72f);}Within z(a-.55f,d,3);chair(c);}
  }else for(int s=0;s<2;s++){
   Within z(s?w-half:half,depth-2.2f,s?1:3);bed(1,0xbfd6d8,0xdfe4e4);
   loose(-.8f,-.7f,.1f,.2f,0,1.8f,0xc5ccd0,Metal);loose(.6f,.9f,.05f,.1f,1.2f,1.5f,0x15181c,Screen);
  }
  lampAt(w*.5f,depth*.4f,top-.05f,.9f);lampAt(w*.5f,depth*.75f,top-.05f,.9f);
 }
}
void furnishCore(const Building &b,int level,const Extent &e,float rise,float top,Dice &r){
 core(b,level,rise,top);
 const float front=b.corridor-.95f-e.v0,back=e.v1-b.corridor-.95f,c=coreFront(b);
 const U wall=0xe4dccb,carpet=fabrics[b.key>>4&7];
 const int use=b.kind==Hotel?Suite:b.kind==School?Classroom:b.kind==Hospital?Ward:Living;
 if(b.kind==Office&&level){
  // Open floors around the core with glazed rooms on two corners.
  room(coreLeft,b.corridor-.95f,coreRight,b.corridor+.95f,Hall);
  float m=mn(5.2f,(e.u1-e.u0)*.22f),deep=mn(6,front-1.2f);
  for(int s=0;s<2;s++){
   float u0=s?e.u1-m:e.u0+.3f,u1=s?e.u1-.3f:e.u0+m;
   wallA(e.v0+deep,u0,u1,2.6f,0xa9c6cf,(u0+u1)*.5f,false,Glass);
   wallB(s?u0:u1,e.v0+.3f,e.v0+deep,2.6f,0xa9c6cf,none,false,Glass);
   meeting(u0,e.v0+.3f,u1,e.v0+deep,top,r);
  }
  openDesks(e.u0+m+.9f,e.v0+.6f,e.u1-m-.9f,b.corridor-1.4f,top,r);
  openDesks(e.u0+.8f,b.corridor+1,coreLeft-1.4f,e.v1-.6f,top,r);
  openDesks(coreRight+1.4f,b.corridor+1,e.u1-.8f,e.v1-.6f,top,r);
  if(e.v1-c-coreDepth>3.4f)openDesks(coreLeft,c+coreDepth+1.2f,coreRight,e.v1-.5f,top,r);
  lampAt(-.5f,b.corridor,top,.8f);
  return;
 }
 corridor(b,e,top,carpet);
 float gap=e.v1-c-coreDepth;
 if(gap>.6f)put(coreLeft,coreRight,c+coreDepth+half,e.v1-.3f,0,top,wall);
 if(!level){
  const float edge=lobbyHalf;
  wallB(-edge,e.v0+.3f,e.v0+front,top,wall);wallB(edge,e.v0+.3f,e.v0+front,top,wall);
  lobby(-edge,e.v0+.3f,edge,b.corridor-.95f,top,r,carpet);
  if(hasShops(b)){
   for(int s=0;s<2;s++){
    float a0=s?edge:e.u0+.3f,a1=s?e.u1-.3f:-edge;
    wallA(b.corridor-.95f,a0,a1,top,wall);
    // Nudge the counter line so that the shop door and aisle share a centre.
    float door=(s?1:-1)*(lobbyHalf+b.w*.5f)*.5f,w=2*mn(door-a0,a1-door);
    Within q(door-w*.5f,e.v0+.3f);shop(w,mn(front-.3f,14),top,shopUse(b,s),shopName(b,s),r);
   }
  }else{
   units(b,e.u0+.3f,-edge,front,true,top,r,use);units(b,edge,e.u1-.3f,front,true,top,r,use);
  }
 }else units(b,e.u0+.3f,e.u1-.3f,front,true,top,r,use);
 // Behind the lift.
 if(b.kind==Office){
  for(int s=0;s<2;s++){
   float a0=s?coreRight:e.u0+.3f,a1=s?e.u1-.3f:coreLeft;
   wallA(b.corridor+.95f,a0,a1,top,wall,(a0+a1)*.5f);
   meeting(a0,b.corridor+.95f,a1,e.v1-.3f,top,r);
  }
 }else{
  units(b,e.u0+.3f,coreLeft-half,back,false,top,r,use);units(b,coreRight+half,e.u1-.3f,back,false,top,r,use);
 }
}
void furnishHouse(const Building &b,int level,const Extent &e,float rise,float top,Dice &r){
 const float hallEnd=e.u0+2.35f,mid=e.v0+b.d*.52f,in=.3f;const U wall=paints[r(10)],wood=woods[b.key>>3&3];
 room(e.u0,e.v0,hallEnd,e.v1,Hall);
 // One straight flight per floor, in the hall.
 if(level<b.levels-1){
  constexpr int n=16;const float run=4.3f/n,k=rise/n;
  for(int i=0;i<n;i++)put(e.u0+in,e.u0+1.1f,3+i*run,3+(i+1)*run,mx(0,(i+1)*k-.26f),(i+1)*k,wood,Wood);
  put(e.u0+1.1f,e.u0+1.16f,3+run*3,7.3f,0,1,0xf0ebe0,Wood);
 }else if(level){
  put(e.u0+1.1f,e.u0+1.16f,2.94f,7.3f,0,1,0xf0ebe0,Wood);put(e.u0+in,e.u0+1.16f,2.94f,3,0,1,0xf0ebe0,Wood);
 }
 if(level&&level<b.levels-1)put(e.u0+1.1f,e.u0+1.16f,3,3+4.3f*3/16,0,1,0xf0ebe0,Wood);
 lampAt(e.u0+1.6f,2,top-.05f,.3f);lampAt(e.u0+1.7f,b.d-1.5f,top-.05f,.3f);
 U c=fabrics[r(8)];
 if(!level){
  wallB(hallEnd,e.v0+in,mid,top,wall,2.6f,false);wallB(hallEnd,mid,e.v1-in,top,wall,b.d-1.6f,false);
  wallA(mid,hallEnd,e.u1-in,top,wall);
  room(hallEnd,e.v0,e.u1,mid,Living);room(hallEnd,mid,e.u1,e.v1,Kitchen);
  {Within q(e.u1-in,e.v0+mid*.5f,1);sofa(2,c);picture(1.1f,1.5f,r(16));}
  {Within q((hallEnd+e.u1)*.5f+.3f,mid-half,2);put(-.7f,.7f,.02f,.42f,0,.5f,wood,Wood);loose(-.6f,.6f,.05f,.1f,.65f,1.35f,0x15181c,Screen);}
  {Within q(e.u1-.75f,e.v0+.8f);plant();}
  loose(hallEnd+.9f,e.u1-1.2f,e.v0+1.5f,mid-1,0,.015f,fabrics[r(8)],Carpet);
  {Within q(e.u1-in,mid+1.75f,1);kitchen(2.2f,paints[r(10)]);}
  float dining=mn(e.v1-1.3f,mid+4.4f);
  {Within q((hallEnd+e.u1)*.5f-.1f,dining);if(e.v1-mid>4.2f&&e.u1-hallEnd>3.4f){table(1.3f,.8f,wood);for(int s=-1;s<=1;s+=2){Within z(s*.4f,-.66f,0);chair(c);}}}
  lampAt((hallEnd+e.u1)*.5f,mid*.5f,top-.05f,.4f);lampAt((hallEnd+e.u1)*.5f,(mid+e.v1)*.5f,top-.05f,.4f);
  return;
 }
 // Two bedrooms with a bathroom between them.
 float bath=mid+2.3f;
 wallB(hallEnd,e.v0+in,mid,top,wall,1.6f);wallB(hallEnd,mid,bath,top,wall,mid+1.2f);wallB(hallEnd,bath,e.v1-in,top,wall,bath+.85f);
 wallA(mid,hallEnd,e.u1-in,top,wall);wallA(bath,hallEnd,e.u1-in,top,wall);
 {Within q(e.u1-in,mid+half,1);Within z(0,0);
  // Fixtures line the outer wall, away from the door.
  {Within t(.5f,0);toilet();}{Within t(1.4f,0);basin();}}
 room(hallEnd,mid,e.u1,bath,Bath);
 if(e.u1-hallEnd>3.6f)put(hallEnd+1.2f,hallEnd+2.8f,bath-.8f,bath-half,0,.55f,0xf4f4f0,Stone);
 for(int s=0;s<2;s++){
  float v0=s?bath:e.v0+in,v1=s?e.v1-in:mid;
  room(hallEnd,v0,e.u1,v1,Bedroom);
  U q0=fabrics[r(8)];float w=v1-v0>2.8f?1.5f:1;
  {Within q(e.u1-in,(v0+v1)*.5f+.1f,1);bed(w,q0,wood);picture(.8f,1.5f,r(16));}
  if(v1-v0>3.2f){Within q(e.u1-1.8f,s?v1:v0,s?2:0);put(-.6f,.6f,.02f,.55f,0,2.1f,wood,Wood);}
  lampAt((hallEnd+e.u1)*.5f,(v0+v1)*.5f,top-.05f,.36f);
 }
 lampAt((hallEnd+e.u1)*.5f,mid+1.1f,top-.05f,.3f);
}
// Large single rooms with a structural grid.
void furnishHall(const Building &b,int level,const Extent &e,float rise,float top,Dice &r){
 const bool stairs=b.kind==Library||b.kind==Museum||b.kind==Garage;
 if(stairs)core(b,level,rise,top);
 if(stairs)room(liftLeft-half,coreFront(b)-1.9f,stairLeft+2.8f,coreFront(b),Hall);
 int use=b.kind==Library?Reading:b.kind==Church?Nave:b.kind==Museum?Gallery:b.kind==Market?Aisles:b.kind==Garage?Parking:b.kind==Tower?Belfry:Storage;
 room(e.u0,e.v0,e.u1,e.v1,use);
 const float c=stairs?coreFront(b):none;
 auto clear=[&](float a,float d,float m){return !stairs||a<coreLeft-m||a>coreRight+m||d<c-1.9f-m||d>c+coreDepth+m;};
 if(b.kind==Tower){lampAt(0,b.d*.5f,6,1);{Within q(e.u1-1.5f,3);plant(1.4f);}{Within q(e.u0+1.5f,3);plant(1.4f);}{Within q(0,b.d-.31f,2);picture(3,1.6f,3);}return;}
 if(b.kind==Church){
  for(float d=6;d<b.d-9;d+=1.35f)for(int s=-1;s<=1;s+=2){
   put(s*1.1f,s*7.6f,d-.2f,d+.2f,.36f,.44f,woods[2],Wood);put(s*1.1f,s*7.6f,d-.24f,d-.18f,0,.95f,woods[2],Wood);
  }
  put(-5,5,b.d-6.2f,b.d-.4f,0,.4f,0xcfc5b2,Stone);put(-1.3f,1.3f,b.d-4,b.d-3.1f,.4f,1.4f,0xe8dfcc,Stone);
  loose(-1,1,1,b.d-6.3f,0,.015f,0x8c2f35,Carpet);
  for(float d=6;d<b.d-3;d+=6)for(int s=-1;s<=1;s+=2){put(s*8.6f-.35f,s*8.6f+.35f,d-.35f,d+.35f,0,top,0xd9cdb8,Stone,Pillar);loose(s*4-.25f,s*4+.25f,d-.25f,d+.25f,5,5.6f,0xffdf9c,Lamp,Oval);}
  loose(-2,2,b.d-.34f,b.d-.31f,3.5f,9.5f,0x4a5fa0,Picture,Box,0,32);
  return;
 }
 const float gapA=b.kind==Garage?8.4f:b.kind==Shed?6:b.kind==Market?3.6f:6;
 for(float d=6;d<b.d-3&&listSize<listCap-40;d+=b.kind==Garage?16:9)for(float a=gapA*.5f;a<b.w*.5f-1;a+=2*gapA)for(int s=-1;s<=1;s+=2)
  if(clear(s*a,d,.6f)&&b.kind!=Market)put(s*a-.25f,s*a+.25f,d-.25f,d+.25f,0,top,0xb8b2a8,Concrete);
 for(float d=5;d<b.d;d+=8)for(float a=e.u0+5;a<e.u1&&listSize<listCap-40;a+=9)lampAt(a,d,top-.05f,1.4f);
 if(b.kind==Garage)return;
 for(float a=gapA;a<b.w*.5f-2.5f;a+=gapA)for(int s=-1;s<=1;s+=2){
  float u=s*a;
  if(b.kind==Museum){
   for(float d=7;d<b.d-4;d+=8)if(clear(u,d,1.6f)){
    put(u-.6f,u+.6f,d-.6f,d+.6f,0,.9f,0xf0ece2,Stone);
    int form=r(3);
    if(form==0)put(u-.35f,u+.35f,d-.35f,d+.35f,.9f,2.1f,0xc9b38a,Stone,Oval);
    else if(form==1)put(u-.18f,u+.18f,d-.18f,d+.18f,.9f,2.7f,0x9a7348,Metal,Pillar);
    else put(u-.4f,u+.4f,d-.12f,d+.12f,.9f,2,fabrics[r(8)],Metal);
   }
  }else if(b.kind==Library||b.kind==Market||b.kind==Shed){
   float w=b.kind==Shed?1.1f:.5f,h=b.kind==Shed?5.4f:b.kind==Market?2:2.1f;
   for(int part=0;part<2;part++){
    float d0=part?b.d*.5f+1.5f:8,d1=part?b.d-3:b.d*.5f-1.5f;
    if(d1-d0<3)continue;
    if(!clear(u,mx(d0,mn(d1,c+2)),w+1.2f)&&stairs)continue;
    if(b.kind==Library&&!part){for(float d=9;d<d1;d+=3.2f){{Within q(u,d);table(2.2f,1.1f,woods[1]);loose(-.12f,.12f,-.12f,.12f,.75f,1.15f,0x3b7a55,Lamp);}for(int k=-1;k<=1;k+=2)for(int t=-1;t<=1;t+=2){Within q(u+t*.5f,d+k*.8f,k>0?2:0);chair(woods[2]);}}continue;}
    put(u-w,u+w,d0,d1,0,h,b.kind==Shed?0x2f5f9a:woods[r(4)],b.kind==Library?Books:Goods,Box,0,b.kind==Shed?2:0);
   }
  }
 }
 if(b.kind==Market)for(int k=-3;k<=3;k++)if(k){Within q(k*4.2f,4.6f,1);counter(2.2f,0x2d6a4f);}
 if(b.kind==Library||b.kind==Museum)for(int s=-1;s<=1;s+=2){Within q(s*(b.w*.5f-.3f),b.d*.4f,s>0?1:3);for(int k=-1;k<=1;k++){Within z(k*5.f,0);picture(2.2f,1.3f,r(16));}}
}
void roofDeck(const Building &b,const Extent &e){
 // Parapet, lift house and plant. This is also the public terrace.
 common=Solid;
 const U wall=b.wall;constexpr float t=.25f,h=1.05f;
 put(e.u0,e.u1,e.v0,e.v0+t,0,h,wall,Concrete);put(e.u0,e.u1,e.v1-t,e.v1,0,h,wall,Concrete);
 put(e.u0,e.u0+t,e.v0+t,e.v1-t,0,h,wall,Concrete);put(e.u1-t,e.u1,e.v0+t,e.v1-t,0,h,wall,Concrete);
 if(!cored(b.kind))return;
 const float c=coreFront(b),m=(liftLeft+liftRight)*.5f;const U steel=0xaab3b8;
 room(e.u0,e.v0,e.u1,e.v1,Terrace);
 put(liftLeft-half,liftLeft+half,c,c+shaftBack,0,2.7f,steel,Metal);put(liftRight-half,coreRight,c,c+coreDepth,0,2.7f,wall,Concrete);
 put(liftLeft-half,liftRight,c+shaftBack,c+coreDepth,0,2.7f,wall,Concrete);
 put(liftLeft,m-.6f,c-half,c+half,0,2.7f,steel,Metal);put(m+.6f,liftRight,c-half,c+half,0,2.7f,steel,Metal);
 put(liftLeft-.2f,coreRight+.2f,c-.4f,c+coreDepth+.2f,2.7f,2.95f,b.trim,Concrete);
 loose(m-.6f,m+.6f,c+.5f,c+1.7f,2.62f,2.66f,0xfff3d8,Lamp);
 for(int s=-1;s<=1;s+=2){Within q(s*mn(5,b.w*.25f),b.corridor-3,s>0?1:3);put(-1.1f,1.1f,0,.5f,.35f,.45f,woods[1],Wood);put(-1,1,.05f,.45f,0,.35f,0x5c646a);
  Within z(1.8f,.3f);plant(1.3f);}
}
// The heap a building leaves. A dome of broken floors that a person can climb,
// stumps of the outer wall, slabs, pipes and loose lumps. Every ruin comes from
// its address, so nothing but the building's place is ever saved.
float heap(const Building &b){return mn(7.5f,.6f+b.height()*.085f);}
void ruin(const Building &b){
 Dice r{hash(b.key^0x51c3u)};
 const float W=b.w*.5f,D=b.d,H=heap(b);
 const U dust=0x9a948a,shade[]={b.wall,dust,0x857f76,b.trim,0xa8a196,0x746e67};
 // The page tips every piece of rubble about its middle. Contact stays upright.
 const int skin=b.style==0||b.style==4?Brick:Concrete,red=skin==Brick;
 const int n=mx(3,mn(18,int(b.w/2.2f+.5f))),m=mx(3,mn(18,int(D/2.2f+.5f)));
 const float du=b.w/n,dv=D/m;
 auto rise=[&](float u,float v){float e=mx(ab(u)/W,ab(v-D*.5f)/(D*.5f));return H*(1-.86f*e*root(e));};
 for(int j=0;j<m;j++)for(int i=0;i<n;i++){
  const float u=-W+(i+.5f)*du,v=(j+.5f)*dv,z=mx(.14f,rise(u,v)*r.range(.72f,1.16f)),k=r.range(.5f,.68f),l=r.range(.5f,.68f);
  put(mx(-W,u-du*k),mn(W,u+du*k),mx(0,v-dv*l),mn(D,v+dv*l),-.4f,z,shade[r(6)],Rubble,Box,0,r(3)?0:red);
 }
 // Pieces of the outer wall still stand, with gaps to walk through.
 for(int side=0;side<4;side++){
  const bool along=side<2;const float length=along?b.w:D;
  for(float a=r.range(0,2);a<length-1;){
   const float w=mn(r.range(.8f,2.8f),length-a),z=r.range(.5f,1.1f)+r.range(0,1)*mn(2.6f,b.height()*.2f);
   if(r(5)<3){
    const float s=a-(along?W:0),in=side&1?1:0;
    if(along)put(s,s+w,in?D-.3f:0,in?D:.3f,0,z,b.wall,skin);
    else put(in?W-.3f:-W,in?W:-W+.3f,s,s+w,0,z,b.wall,skin);
   }
   a+=w+r.range(.3f,3);
  }
 }
 const int pieces=mn(170,8+int(b.w*D*.11f));
 for(int k=0;k<pieces;k++){
  const float u=r.range(-W+1,W-1),v=r.range(1,D-1),z=rise(u,v),a=r.range(.5f,1.9f),c=r.range(.4f,1.4f);
  switch(r(4)){
   case 0:case 1:{ // a slab of floor, resting on the heap
    put(mx(-W,u-a),mn(W,u+a),mx(0,v-c),mn(D,v+c),z*.92f,z*.92f+.2f,r(2)?dust:0x6f6a63,Rubble,Box,0,2);break;}
   case 2:{ // bent pipe and steel
    const bool x=r(2);loose(u-(x?a:.05f),u+(x?a:.05f),v-(x?.05f:a),v+(x?.05f:a),z+.12f,z+.22f,r(3)?0x5a4a40:0x7d5a48,Metal,x?AxleX:AxleY);break;}
   default:loose(u-c*.6f,u+c*.6f,v-c*.5f,v+c*.5f,z-.2f,z+c*.7f,shade[r(6)],Rubble,r(3)?Box:r(2)?GableX:GableY,0,r(3)?0:red);
  }
 }
 // Lumps thrown clear of the walls.
 for(int k=0;k<4+int(b.w*.5f);k++){
  const float s=r.range(.12f,.42f),out=r.range(.4f,3);const int side=r(4);
  const float u=side<2?r.range(-W,W):side==2?-W-out:W+out,v=side>1?r.range(0,D):side?D+out:-out;
  loose(u-s,u+s,v-s*.8f,v+s*.8f,-.1f,s*1.3f,shade[r(6)],Rubble,r(3)?Box:GableX,0,r(2)?0:red);
 }
 // A blast clears its own crater.
 if(damage::count){int kept=0;for(int k=0;k<listSize;k++)if(!impactArea(list[k].x,list[k].y))list[kept++]=list[k];listSize=kept;}
}
Plan &plan(int lot,int level){
 const Building &b=lots[lot];
 auto &p=plans[hash(lot*131+level)%planSlots];
 const U scar=level==Ruin?U(damage::count):0;
 if(p.count&&p.lot==lot&&p.level==level&&p.impact==scar)return p;
 // Nested use restores the caller's drawing frame.
 struct State {Item *l;int n,c;Room *r;int k;Frame f;float z;B m;} old{list,listSize,listCap,roomList,roomCount,at,base,common};
 p.lot=lot;p.level=level;p.impact=scar;
 list=p.items;listSize=0;listCap=1800;roomList=p.room;roomCount=0;common=Solid|Indoor;
 const float ux=axis[b.turn],uy=axis[(b.turn+3)&3];
 at={b.x+uy*b.d*.5f,b.y-ux*b.d*.5f,b.turn};
 base=ground+plinth+b.level(level==Ruin?0:level);
 const Extent e=extent(b,level<b.levels?level:b.levels-1);
 if(level==Ruin){base=ground;common=Solid;ruin(b);}
 else if(level>=b.levels)roofDeck(b,e);
 else{
  const float rise=b.level(level+1)-b.level(level),top=rise-slab;
  Dice r{hash(b.key^U(level*0x51ed27)^0x7f4a)};
  if(!level){auto &q=put(e.u0+.02f,e.u1-.02f,e.v0+.02f,e.v1-.02f,-.5f,0,cored(b.kind)?0xb9b4aa:woods[b.key>>9&3],Slab,Box,0,cored(b.kind)?4:b.kind==Shed||b.kind==Garage||b.kind==Market?2:0);q.flags|=Solid;}
  perimeter(b,e,top+slab,level);
  ceilingSlab(b,e,top,level);
  if(cored(b.kind))furnishCore(b,level,e,rise,top,r);
  else if(b.kind==Rowhouse||b.kind==House)furnishHouse(b,level,e,rise,top,r);
  else furnishHall(b,level,e,rise,top,r);
 }
 p.count=listSize;p.rooms=roomCount;p.index.build(p.items,p.count);
 list=old.l;listSize=old.n;listCap=old.c;roomList=old.r;roomCount=old.k;at=old.f;base=old.z;common=old.m;
 return p;
}

// --------------------------------------------------- the street itself
// A street tree. Around the player these are ordinary trees from
// woodland.h, so every tool works on them. Farther off they are four ovals.
struct Sprout {float x,y,h;int kind;U look;};
// Everything loose on a street. A broken one keeps its place in the list and
// shows its remains; the journal knows it by its square metre alone.
// What each is made of and how it breaks is a row in public/kinds.js.
using namespace kinds;
struct Thing {float x,y,hx,hy,low,high;int what,state,first,count;};
constexpr int thingCap=240,intact=-1,cleared=4;
struct Street {int cell,count,era;U impact,stamp;Item items[1100];Index index;int trees;Sprout sprouts[160];int things;Thing list[thingCap];};
Street *growing=nullptr;
struct Mark {
 Thing *t=nullptr;
 Mark(int what){if(growing&&growing->things<thingCap){t=&growing->list[growing->things++];*t={at.x,at.y,0,0,0,0,what,intact,listSize,0};}}
 ~Mark(){if(t)t->count=listSize-t->first;}
};
struct Broken {int x,y;B state;bool used;};
constexpr int brokenSlots=16384,brokenLimit=12000;
Broken broken[brokenSlots];int brokenCount;U brokenVersion,stamps[columns*rows];
// What somebody carried off (public/collapse.js), a building or a thing of the
// street. As in adrift.h it keeps the places it was built at and one shift, and
// whoever asks about a place asks in its own frame. `items` are the porch of a
// building, or the whole thing. The page counts these numbers after those of the
// buildings of single members.
constexpr int cityIds=1<<20,thingIds=1<<21,loadCap=128,loadItems=224;
struct Load {
 int id,lot,x,y,what;V shift;bool flying;int count;
 float x0,y0,x1,y1,high; // at home, all of it
 Item items[loadItems];
};
Load loads[loadCap];int loadCount;
Plots<loadCap> loadPlots;bool loadsMoved;U loadSerial;
Load *loadOf(int id){for(int k=0;k<loadCount;k++)if(loads[k].id==id)return loads+k;return nullptr;}
bool awayFrom(int x,int y){for(int k=0;k<loadCount;k++)if(loads[k].lot<0&&loads[k].x==x&&loads[k].y==y)return true;return false;}
int thingsAway(){int n=0;for(int k=0;k<loadCount;k++)n+=loads[k].lot<0;return n;}
Broken &brokenAt(int x,int y){
 U k=hash(U(x)*73856093u^U(y)*19349663u)&(brokenSlots-1);
 while(broken[k].used&&(broken[k].x!=x||broken[k].y!=y))k=(k+1)&(brokenSlots-1);
 return broken[k];
}
constexpr int streetSlots=48;
Street streets[streetSlots];
constexpr U cars[]={0xe8eaec,0x1d2024,0x8b9399,0xa3272d,0x244a7c,0x5c6a72,0xc9ccce,0x35503f,0xd2b48c,0x702f38};
// A car faces along b. motorcar.h gives its shape; what a foot or a bumper
// meets is a box for the body and one for the cabin. The low bits of the
// pattern hold the style and the high ones the way a wreck was hit. The trim
// is a number of its own, from which the shader picks wheels and grille.
void car(Dice &r){
 Mark mark(Car);
 const U c=cars[r(10)],own=seed(fl(at.x),fl(at.y));
 constexpr B usual[]={motor::Sedan,motor::Sedan,motor::Sedan,motor::Sedan,motor::Hatch,motor::Hatch,motor::Coupe,motor::Wagon,
  motor::Wagon,motor::Wagon,motor::City,motor::Suv,motor::Suv,motor::Suv,motor::Coupe,motor::Hatch},large[]={motor::Pickup,motor::Pickup,motor::Van,motor::Suv};
 const int style=r(6)==0?large[own>>4&3]:usual[own&15];
 const auto &m=motor::specs[style];
 const float line=motor::curve(m.top,0),l=m.half-.05f,w=m.wide-.03f;
 solidOnly(-w,w,-l,l,m.sill,line);
 solidOnly(-m.roofWide-.06f,m.roofWide+.06f,mx(-l,mix(m.back,m.roofRear,.5f)),mix(m.cowl,m.roofFront,.6f),line,m.high);
 auto &q=loose(-m.wide,m.wide,-m.half,m.half,0,m.high,c,Paint,Auto,0x10000|(own>>8&0xffff),style);
 // Nobody parks perfectly straight.
 q.data[0]=at.turn*PI*.5f+(float(own>>24)/255-.5f)*.05f;
 // One wheel for when the car is hit hard enough to lose it.
 loose(.7f,.92f,m.front-m.tyre,m.front+m.tyre,0,2*m.tyre,0x1b1c1f,Plain,AxleX).flags|=Hidden;
}
void tree(Dice &r,float k=1){
 const float h=(5.2f+r(5)*.7f)*k;const U look=r(1<<20);
 if(!growing||growing->trees>=160)return;
 V p=place(0,0);
 growing->sprouts[growing->trees++]={p.x,p.y,h,look%5==0?15:look%3?12:11,look};
}
U leafTint(const Sprout &t);
// Cut trees and those that ordinary trees stand in for are left out.
void crown(const Sprout &t){
 const float h=t.h,k=h/6.6f;Dice r{t.look};
 const U green=leafTint(t);
 const float wide=t.kind==12?1.5f:t.kind==15?.8f:1.1f,flat=t.kind==12?.62f:1;
 at={t.x,t.y,0};base=ground;common=Solid;
 put(-.13f*k,.13f*k,-.13f*k,.13f*k,0,h*.55f,0x6a5442,Wood,Pillar);
 for(int i=0;i<4;i++){
  float a=r.range(-.8f,.8f)*k,b=r.range(-.8f,.8f)*k,s=(1.15f+.12f*r(6))*k*wide,z=h*(.52f+(t.kind==12?.09f:.12f)*i);
  loose(a-s,a+s,b-s,b+s,z-s*.62f*flat,z+s*.85f*flat,green,Leaves,Oval,0,r(200));
 }
}
void post(){
 Mark mark(LampPost);
 put(-.07f,.07f,-.07f,.07f,0,5.4f,0x3a4248,Metal,Pillar);
 loose(-.05f,.05f,-.1f,1.5f,5.3f,5.4f,0x3a4248,Metal);
 loose(-.14f,.14f,.95f,1.55f,5.2f,5.32f,0xffe2ae,Lamp,Box,0,2);
}
void bench(){
 Mark mark(Bench);
 put(-.9f,.9f,-.2f,.25f,.38f,.45f,woods[1],Wood);loose(-.9f,.9f,-.25f,-.18f,.45f,.88f,woods[1],Wood);
 for(int s=-1;s<=1;s+=2)loose(s*.75f-.05f,s*.75f+.05f,-.2f,.2f,0,.38f,0x33393e);
}
// An open counter under a striped canopy. It faces +b.
void stall(Dice &r){
 Mark mark(Stall);
 const U c=fabrics[r(8)];
 for(int s=-1;s<=1;s+=2)for(int t=-1;t<=1;t+=2)put(s*1.7f-.05f,s*1.7f+.05f,t*1.05f-.05f,t*1.05f+.05f,0,2.35f,0x6a4a32,Wood);
 loose(-1.95f,1.95f,-1.35f,1.35f,2.3f,3.1f,c,Fabric,GableX,c,1);
 put(-1.6f,1.6f,.35f,.95f,0,.86f,woods[r(4)],Wood);
 for(int k=0;k<4;k++){float a=-1.2f+k*.8f;loose(a-.34f,a+.34f,.4f,.9f,.86f,1.02f,0x9a7448,Wood);
  for(int n=0;n<5;n++){float u=a-.24f+.12f*n;loose(u-.07f,u+.07f,.5f+.16f*(n&1),.64f+.16f*(n&1),1,1.14f,(k==0?0xd8432f:k==1?0xe8a02c:k==2?0x6d9b3a:0x8e4a7c),Paint,Oval);}}
 put(-1.6f,1.6f,-.95f,-.6f,0,1.7f,woods[r(4)],Goods);
}
// One round bush by a house. Each is a thing of its own.
void hedge(float a,float b,float u,float v,float low,float high,int look){
 Within q(a,b);Mark mark(Bush);
 loose(-u,u,-v,v,low,high,0x4b7a3a,Leaves,Oval,0,look);
}
void curbLine(float length,float margin,float lane,float walk,Dice &r,bool busy,bool leafy){
 // a runs along the curb, b points from the roadway onto the sidewalk.
 // Lamp spacing is repeated by the pools of light in the ground shader.
 int n=int(length/26+.5f);float gap=length/n;
 for(int i=0;i<n;i++){
  float a=(i+.5f)*gap;
  if(a>margin+1&&a<length-margin-1){Within q(a,.55f,2);post();}
  for(int k=-1;k<=1;k+=2){
   float t=a+k*gap*.27f;
   if(t<margin+3||t>length-margin-3)continue;
   if(leafy||r(3)){Within q(t,.95f);tree(r,.95f);}
   else if(busy&&r(3)==0){Within q(t,walk-.6f,2);bench();}
  }
  if(busy&&r(4)==0&&a+3<length-margin){Within q(a+2.4f,.6f);Mark mark(Bin);put(-.28f,.28f,-.28f,.28f,0,1,0x3f5247,Metal,Pillar);}
  if(r(9)==0&&a+5<length-margin){Within q(a+4.4f,.5f);Mark mark(Hydrant);put(-.14f,.14f,-.14f,.14f,0,.75f,0xb52c2c,Plain,Pillar);}
 }
 for(float a=margin+6;a<length-margin-6;a+=5.7f)if(r(100)<(busy?68:45)){Within q(a,-lane,r(12)?1:3);car(r);}
}
// What stands before a building: the porch belongs to it, the garden to its lot.
enum Front {Porch=1,Garden};
void frontage(int id,int parts=Porch|Garden){
 const Building &b=lots[id];
 if(b.lost())return;
 if(!(parts&Porch)&&b.kind!=Rowhouse&&b.kind!=House)return;
 // Its own dice, so that a fallen building leaves its neighbours alone.
 Dice r{hash(b.key+77)};
 Frame old=at;
 const float ux=axis[b.turn],uy=axis[(b.turn+3)&3];
 at={b.x+uy*b.d*.5f,b.y-ux*b.d*.5f,b.turn};base=ground;
 const float w=b.w*.5f;
 if(hasShops(b)){
  const float c=(lobbyHalf+w)*.5f;
  for(int s=0;s<2;s++){
   float a=(s?1:-1)*c,wide=mn(w-lobbyHalf-.8f,9.f)*.5f;U tone=fabrics[hash(b.key+s)&7];
   loose(a-wide,a+wide,-1.35f,0,3.05f,3.2f,tone,Fabric,Box,0,1);
   auto &q=loose(a-mn(wide,2.6f),a+mn(wide,2.6f),-.14f,0,3.4f,4.05f,tone,Sign,Box,0xfff4dc);
   q.data[0]=shopName(b,s);
  }
  loose(-1.8f,1.8f,-1.5f,0,3,3.16f,b.trim,Metal);
 }else if(b.kind==Rowhouse||b.kind==House){
  const float d=b.door;
  if(parts&Porch)put(d-.8f,d+.8f,-1.1f,0,-.1f,plinth,0xb9b2a4,Concrete);
  if(b.kind==House){
   if(parts&Porch){
   put(-w,d+2,-1.9f,0,2.45f,2.62f,b.trim,Shingle);
   for(int s=0;s<2;s++){float a=s?d+1.85f:-w+.15f;put(a-.08f,a+.08f,-1.8f,-1.64f,0,2.45f,b.trim,Wood);}
   put(-w,d+2,-1.9f,-1.1f,-.1f,.1f,0xb9b2a4,Concrete);
   }
   if(parts&Garden){
   // Drive and hedge beside the house.
   auto &q=loose(w+.4f,w+3.4f,-7.4f,b.d*.5f,-.1f,.035f,0xa9a59b,Concrete);q.data[0]=1;
   if(r(3)){Within z(w+1.9f,-1.5f+r(3));car(r);}
   for(int k=0;k<4;k++)hedge(d+3.15f+k*1.05f,-.55f,.55f,.4f,-.1f,.85f,k*31);
   {Within z(-w-1.6f+r(2),-3.6f);tree(r,1.1f);}
   {Within z(w-2,b.d+6+r(3));tree(r,1.25f);}
   }
  }else{
   if(parts&Porch)loose(d-.75f,d+.75f,-.8f,0,2.5f,2.62f,b.trim,Concrete);
   if(parts&Garden){
   put(d+.95f,w-.05f,-1.5f,-1.42f,0,.8f,0x2f3438,Metal,Box,0,1);
   for(int k=0;k<3;k++)hedge(d+1.8f+k*1.1f,-.8f,.6f,.5f,0,.7f,k*47);
   put(w-.05f,w+.05f,b.d,b.d+13,0,1.7f,0xa8845c,Wood);
   if(r(3)==0){Within z(0,b.d+7);tree(r,.9f);}
   }
  }
 }else{
  loose(b.door-2,b.door+2,-1.8f,0,3,3.18f,b.trim,Metal);
  if(b.kind==Church||b.kind==Museum||b.kind==Library)for(int i=0;i<4;i++)for(int s=-1;s<=1;s+=2)if(b.kind!=Church||i<2){
   float a=s*(2.4f+i*3.1f);put(a-.42f,a+.42f,-2.2f,-1.36f,0,b.height()-1.4f,b.trim,Stone,Pillar);}
 }
 if(!(parts&Porch)){at=old;base=ground;return;}
 // Balconies step up the front of apartment houses.
 if(b.kind==Flats&&(b.key>>7&1)){
  int n=mx(1,int(b.w/3.2f+.5f));float bay=b.w/n;
  for(int l=1;l<b.levels&&l<9;l++)for(int k=1;k<n;k+=3){
   float a=-w+(k+.5f)*bay,z=plinth+b.level(l);
   put(a-1.3f,a+1.3f,-1.2f,0,z-.14f,z,b.trim,Concrete);
   loose(a-1.3f,a+1.3f,-1.2f,-1.16f,z,z+1,0x2f3438,Metal,Box,0,1);
  }
 }
 if(b.kind!=House&&b.kind!=Church&&b.kind!=Tower){
  // Low parapets share the outline of the walkable roof.
  Plan &p=plan(id,b.levels);
  for(int i=0;i<4&&i<p.count&&listSize<listCap;i++)list[listSize++]=p.items[i];
 }
 at=old;base=ground;
}
// What is left of a thing that was hit. Upright ones fall over a side of
// their foot, a quarter turn, so every piece is still a plain box or rod.
void wreck(Item *q,Thing &t,int dir){
 const float sx=axis[dir],sy=axis[(dir+3)&3];const bool north=dir&1;const Breaks how=kinds::street[t.what].breaks;
 auto dark=[](U c,float k){const V v=rgb(c)*k;return U(v.x)<<16|U(v.y)<<8|U(v.z);};
 auto along=[&](const Item &p){return (p.x-t.x)*sx+(p.y-t.y)*sy;};
 auto lay=[&](Item &p,float edge){
  float &h=north?p.hy:p.hx;
  const float a=along(p),up=p.z-ground;float z=edge-a;
  if(z<h)z=mx(h,edge+a);
  p.x+=(edge+up-a)*sx;p.y+=(edge+up-a)*sy;p.z=ground+z;
  const float old=h;h=p.hz;p.hz=old;
  const int axle=north?AxleY:AxleX;
  if(p.shape==Pillar)p.shape=axle;else if(p.shape==axle)p.shape=Pillar;
 };
 float foot=0;
 for(int k=0;k<t.count;k++)if(q[k].flags&Solid)foot=mx(foot,along(q[k])+(north?q[k].hy:q[k].hx));
 for(int k=0;k<t.count;k++){
  Item &p=q[k];Dice r{hash(U(k*31)^U(fl(t.x)*7+fl(t.y)))};
  if(p.material==Lamp||p.material==Signal){p.material=Plain;p.tint=p.trim=dark(p.tint,.3f);}
  if(how==Crush){
   p.x+=sx*.7f;p.y+=sy*.7f;
   if(p.shape==Auto){p.pattern|=B(dir+1)<<4;p.tint=dark(p.tint,.72f);}
   else if(p.shape==AxleX||p.shape==AxleY){
    float &h=p.shape==AxleX?p.hx:p.hy;const float thin=h;h=p.hz;p.hz=thin;
    p.shape=Pillar;p.z=ground+thin;p.x+=sx*2.6f;p.y+=sy*2.6f;p.flags&=~Hidden;
    continue;
   }
   // The roof comes down with everything under it.
   p.z=ground+(p.z-ground)*.82f;p.hz*=.82f;
   continue;
  }
  p.flags&=~Solid;
  if(how==Collapse){
   if(p.material==Fabric){p.hz*=.4f;p.z=ground+.62f+p.hz;p.x+=sx*.5f;p.y+=sy*.5f;}
   else if(p.hz>1&&p.hx<.1f){const float x=t.x,y=t.y;t.x=p.x;t.y=p.y;lay(p,.05f);t.x=x;t.y=y;p.x-=sx*(p.hx+p.hy)*.8f;p.y-=sy*(p.hx+p.hy)*.8f;}
   else if(p.hz<.12f){p.z=ground+p.hz;p.x+=sx*r.range(.4f,2.2f)+r.range(-.5f,.5f);p.y+=sy*r.range(.4f,2.2f)+r.range(-.5f,.5f);}
   else {p.hz*=.36f;p.z=ground+p.hz;}
  }else if(how==Flatten){p.hz*=.3f;p.z=ground+p.hz;p.hx*=1.15f;p.hy*=1.15f;}
  else if(how==Crumble){p.hz*=.42f;p.z=ground+p.hz*(p.material==Leaves?1.7f:1);}
  else lay(p,foot);
 }
}
void measure(const Item *q,Thing &t){
 float x0=1e9f,x1=-1e9f,y0=1e9f,y1=-1e9f;t.low=1e9f;t.high=-1e9f;
 for(int k=0;k<t.count;k++){auto &p=q[k];x0=mn(x0,p.x-p.hx);x1=mx(x1,p.x+p.hx);y0=mn(y0,p.y-p.hy);y1=mx(y1,p.y+p.hy);t.low=mn(t.low,p.z-p.hz);t.high=mx(t.high,p.z+p.hz);}
 if(!t.count)x0=x1=y0=y1=t.low=t.high=0;
 t.hx=(x1-x0)*.5f;t.hy=(y1-y0)*.5f;t.x=(x0+x1)*.5f;t.y=(y0+y1)*.5f;
}
void settle(Street &q);
// Years since the world began, in steps of half a year, and what they do to
// a street. Both follow from the date alone; see street-age.h.
enum Fate {Standing,Fallen,Gone};
int era();
const float *wear();
Fate fate(int what,int x,int y);
void decay(Street &q);
// Going over right now, drawn by metro.js. The remains wait until it lands.
struct Held {int x,y;bool on;};
Held held[8];
Street &compose(Street &q,int i,int j,bool standing);
Street &scene(int i,int j){
 int cell=i+j*columns;
 auto &q=streets[cell%streetSlots];
 if(q.count&&q.cell==cell&&q.impact==impactRevision&&q.stamp==stamps[cell]&&q.era==era())return q;
 return compose(q,i,j,false);
}
Street &compose(Street &q,int i,int j,bool standing){
 int cell=i+j*columns;
 q.cell=cell;q.impact=impactRevision;q.stamp=stamps[cell];q.era=era();q.things=0;
 struct State {Item *l;int n,c;Room *r;int k;Frame f;float z;B m;} old{list,listSize,listCap,roomList,roomCount,at,base,common};
 static Room unused[48];
 growing=&q;q.trees=0;
 list=q.items;listSize=0;listCap=1100;roomList=unused;roomCount=0;common=Solid;base=ground;
 const auto &block=blocks[cell];Dice r{dice(i*3+5,j*5+11)};
 const float x=west+i*pitchX,y=south+j*pitchY;
 const bool busy=block.zone<=Midtown||block.zone==Plaza||block.zone==Civic,leafy=block.zone==Rowhouses||block.zone==Houses||block.zone==Residences||block.zone==Park;
 const bool eastClosed=i+1<columns&&blocks[cell+1].closedWest,northClosed=j+1<rows&&blocks[cell+columns].closedSouth;
 at={x,y,0};
 if(!block.closedSouth){Within q(0,street,0);curbLine(pitchX,avenue+4,1.1f,streetLot-street,r,busy,leafy);}
 if(!northClosed){Within q(pitchX,pitchY-street,2);curbLine(pitchX,avenue+4,1.1f,streetLot-street,r,busy,leafy);}
 if(!eastClosed){Within q(pitchX-avenue,0,1);curbLine(pitchY,street+4,1.1f,avenueLot-avenue,r,busy,leafy);}
 if(!block.closedWest){Within q(avenue,pitchY,3);curbLine(pitchY,street+4,1.1f,avenueLot-avenue,r,busy,leafy);}
 // Signals at the four corners of every busy crossing.
 if(block.zone<Rowhouses||busy)for(int c=0;c<4;c++){
  bool e=c==1||c==2,n=c>1;
  if((e?eastClosed:block.closedWest)||(n?northClosed:block.closedSouth))continue;
  Within q(e?pitchX-avenue-.8f:avenue+.8f,n?pitchY-street-.8f:street+.8f);
  Mark mark(TrafficLight);
  put(-.08f,.08f,-.08f,.08f,0,3.6f,0x2f3438,Metal,Pillar);
  loose(-.17f,.17f,-.17f,.17f,2.75f,3.6f,0x23282c,Signal,Box,0,1);
  auto &s=loose(-.7f,.7f,-.02f,.02f,3.75f,4,0x1f6b4a,Sign,Box,0xffffff);s.data[0]=64+(n?j+1:j)%32;
  auto &t=loose(-.02f,.02f,-.7f,.7f,4.05f,4.3f,0x1f6b4a,Sign,Box,0xffffff);t.data[0]=96+(e?i+1:i)%32;
 }
 for(int k=firstLot[cell];k<firstLot[cell+1];k++)frontage(k,lots[k].moved?Garden:Porch|Garden);
 at={x,y,0};base=ground;
 if(block.zone==Park){
  for(int k=0;k<26;k++){
   float a=r.range(18,pitchX-18),b=r.range(15,pitchY-15);
   if(ab(a-pitchX*.5f)<4||ab(b-pitchY*.5f)<4)continue;
   Within q(a,b);tree(r,1.5f+.1f*r(5));
  }
  for(int k=0;k<6;k++){Within q(26+k*15.5f,pitchY*.5f+3.2f,2);bench();}
 }else if(block.zone==Plaza){
  // Market rows and trees line the square. The middle stays clear.
  for(int e=0;e<2;e++){
   const float s=e?-1:1,a=e?pitchX:0;
   for(int k=0;k<7;k++){Within q(a+s*(avenueLot+4),14+k*9.6f);tree(r,1.15f);}
   for(int k=0;k<3;k++){Within q(a+s*(avenueLot+12),20+k*16.f,e?1:3);stall(r);}
   for(int k=0;k<4;k++){Within q(a+s*(avenueLot+20),12+k*16.f,e?1:3);bench();}
  }
  if(!block.closedSouth)for(int k=0;k<8;k++)if(k!=3&&k!=4){Within q(24+k*11.8f,14);Mark mark(Planter);put(-1.4f,1.4f,-.7f,.7f,0,.55f,stones[1],Stone);loose(-1.3f,1.3f,-.6f,.6f,.45f,1.15f,0x5c8a45,Leaves,Oval,0,k);}
 }else if(block.zone==Lot){
  for(int k=0;k<14;k++)for(int s=0;s<4;s++)if(r(5)>1){Within q(avenueLot+8+k*6.6f*1.0f,streetLot+8+s*14.6f,s&1?2:0);car(r);}
 }else if(block.zone==Civic&&lots[firstLot[cell]].kind==Market){
  for(int k=0;k<13;k++)if(r(4)){Within q(avenueLot+12+k*6.6f,streetLot+9);car(r);}
 }
 if(!standing)settle(q);
 if(q.era)decay(q);
 // An impact clears whatever stood on its crater and apron.
 if(damage::count||((brokenCount||q.era||loadCount)&&!standing)){
  int kept=0,t=0,start=0;
  for(int k=0;k<=listSize;k++){
   for(;t<q.things&&q.list[t].first+q.list[t].count<=k;t++)q.list[t].count=kept-mn(kept,start),q.list[t].first=start;
   if(t<q.things&&q.list[t].first==k)start=kept;
   if(k<listSize&&q.items[k].flags!=255&&!impactArea(q.items[k].x,q.items[k].y))q.items[kept++]=q.items[k];
  }
  listSize=kept;
 }
 if(damage::count){
  int kept=0;for(int k=0;k<q.trees;k++)if(!impactArea(q.sprouts[k].x,q.sprouts[k].y))q.sprouts[kept++]=q.sprouts[k];q.trees=kept;}
  growing=nullptr;
 q.count=listSize;q.index.build(q.items,q.count);
 list=old.l;listSize=old.n;listCap=old.c;roomList=old.r;roomCount=old.k;at=old.f;base=old.z;common=old.m;
 return q;
}
int lotAt(float x,float y);
// The way a thing goes over by itself: never into a building.
int lean(const Street &q,const Thing &t){
 float tall=0;for(int k=0;k<t.count;k++){auto &p=q.items[t.first+k];tall=mx(tall,p.z+p.hz-ground);}
 const int way=hash(U(fl(t.x))*2971u^U(fl(t.y)))&3;
 for(int k=0;k<4;k++){
  const int d=(way+k)&3;const float x=axis[d],y=axis[(d+3)&3];bool clear=true;
  for(float s=tall+.6f;s>0;s-=1.2f)clear&=lotAt(t.x+x*s,t.y+y*s)<0;
  if(clear)return d;
 }
 return way;
}
// Swap each broken thing for its remains.
void settle(Street &q){
 for(int k=0;k<q.things;k++){
  auto &t=q.list[k];const auto &b=brokenAt(fl(t.x),fl(t.y));
  const Fate f=fate(t.what,fl(t.x),fl(t.y));
  if(awayFrom(fl(t.x),fl(t.y))){t.state=cleared;for(int n=0;n<t.count;n++)q.items[t.first+n].flags=255;continue;}
  if(!b.used&&!f)continue;
  t.state=f==Gone?cleared:b.used?b.state:lean(q,t);
  bool going=t.state==cleared;
  for(auto &h:held)going|=h.on&&h.x==b.x&&h.y==b.y;
  if(going)for(int n=0;n<t.count;n++)q.items[t.first+n].flags=255;
  else wreck(q.items+t.first,t,t.state);
 }
}

// ----------------------------------------------------- city-wide shells
Item shells[24000];int shellCount;
void shell(int id){
 const Building &b=lots[id];
 list=shells;listSize=shellCount;listCap=24000;common=Solid;
 const float ux=axis[b.turn],uy=axis[(b.turn+3)&3];
 at={b.x+uy*b.d*.5f,b.y-ux*b.d*.5f,b.turn};base=ground;
 int start=0;
 for(int t=0;t<b.tiers;t++){
  int end=t==b.tiers-1?b.levels:b.step[t];
  Extent e=extent(b,start);
  auto &q=put(e.u0,e.u1,e.v0,e.v1,t?plinth+b.level(start):-.4f,plinth+b.level(end)+(t==b.tiers-1?.02f:.02f),b.wall,Facade,Box,b.trim,b.style);
  q.flags=Solid|b.windows<<4;
  q.data[0]=id;q.data[1]=b.floorHeight;q.data[2]=t?0:b.entry;
  // The facade needs the front, the kind of ground floor and the door.
  q.data[3]=b.turn+4*(t?0:b.kind==Garage?5:b.kind==Shed?4:hasShops(b)?2:b.kind==Rowhouse||b.kind==House?1:3)+32*fl((b.door+32)*16);
  start=end;
 }
 const Extent e=extent(b,b.levels-1);const float top=b.height();
 if(b.kind==House){
  put(e.u0-.5f,e.u1+.5f,e.v0-.5f,e.v1+.5f,top,top+2.9f,0x5a5450+(b.key>>5&3)*0x0a0705,Shingle,GableX,b.wall);
  put(e.u1-2.4f,e.u1-1.6f,e.v1-3,e.v1-2.2f,top,top+3.7f,0x8a4a38,Brick);
 }else if(b.kind==Church){
  put(e.u0-.5f,e.u1+.5f,e.v0-.5f,e.v1+.5f,top,top+7,0x4c555c,Shingle,GableY,b.wall);
  put(-3.4f,3.4f,.4f,7,top,top+11,b.wall,Stone);put(-3.6f,3.6f,.2f,7.2f,top+11,top+24,0x3f6b64,Shingle,CabinX,0,9);
 }else if(b.kind==Tower){
  put(-7.4f,7.4f,-.4f,14.4f,top,top+.6f,b.trim,Stone);
  put(-5.6f,5.6f,1.4f,12.6f,top+.6f,top+9.6f,b.wall,Clock,Box,b.trim);
  put(-6.2f,6.2f,.8f,13.2f,top+9.6f,top+10.3f,b.trim,Stone);
  put(-5.4f,5.4f,1.6f,12.4f,top+10.3f,top+20,b.trim,Shingle,CabinX,0,9);
  put(-.12f,.12f,6.88f,7.12f,top+20,top+26,0xd8a848,Metal,Pillar);
 }else if(cored(b.kind)){
  const float c=coreFront(b);
  put(liftLeft-half+.02f,coreRight-.02f,c+.02f,c+coreDepth-.02f,top,top+2.72f,b.wall,Concrete);
  Dice r{hash(b.key+5)};
  for(int k=0;k<3;k++){
   float a=r.range(e.u0+3,e.u1-3),d=r(2)?r.range(e.v0+2,b.corridor-5):r.range(c+coreDepth+1.4f,e.v1-1.5f);
   if(e.v1-c-coreDepth<3)d=b.corridor-4.5f;
   if(d<e.v0+1.4f)continue;
   put(a-1.1f,a+1.1f,d-.8f,d+.8f,top+.2f,top+1.6f,0xb4b9bb,Metal,Box,0,2);
  }
  if(b.levels>30)put(-.18f,.18f,b.corridor-.18f,b.corridor+.18f,top+2,top+17,0xd4d9db,Metal,Pillar);
  else if(b.kind==Flats&&b.levels>5&&b.w>16&&(b.key>>11&3)==0){
   float a=e.u0+4;put(a-1.5f,a+1.5f,e.v0+3,e.v0+6,top+2.2f,top+5.6f,0x7a5436,Wood,Pillar);
   put(a-1.6f,a+1.6f,e.v0+2.9f,e.v0+6.1f,top+5.6f,top+6.8f,0x5b4030,Shingle,CabinX,0,9);
   for(int s=-1;s<=1;s+=2)for(int t=-1;t<=1;t+=2)put(a+s-.08f,a+s+.08f,e.v0+4.5f+t-.08f,e.v0+4.5f+t+.08f,top,top+2.2f,0x33393e);
  }
 }else if(b.kind==Shed||b.kind==Market)for(float a=e.u0+8;a<e.u1-4;a+=12)
  put(a-1.4f,a+1.4f,b.d*.5f-1,b.d*.5f+1,top,top+1.3f,0xb4b9bb,Metal,Box,0,2);
 shellCount=listSize;
}
API(metroStart) int  metroStartApi(float x,float y,float z){
 west=x-columns*pitchX*.5f;south=y-rows*pitchY*.5f;ground=z;
 total=shellCount=0;ready=false;falls=loadCount=0;loadsMoved=true;++loadSerial;
 for(auto &p:plans)p.count=0;
 for(auto &q:streets)q.count=0;
 for(int j=0;j<rows;j++)for(int i=0;i<columns;i++){
  Zone t=zoneAt(i,j);
  auto &q=blocks[i+j*columns];
  q={B(t),0,0,B(dice(i,j)&255)};
  if(i&&t==Park&&zoneAt(i-1,j)==Park)q.closedWest=1;
  if(j&&((t==Park&&zoneAt(i,j-1)==Park)||(t==Plaza&&zoneAt(i,j-1)==Plaza)))q.closedSouth=1;
 }
 for(int j=0;j<rows;j++)for(int i=0;i<columns;i++)planBlock(i,j);
 firstLot[columns*rows]=total;
 for(int i=0;i<total;i++)shell(i);
 list=nullptr;
 ready=true;++revision;
 return total;
}
// Buildings on their way down, for the software renderer: address and metres
// already sunk. metro.js keeps the time.
API(metroFall) void metroFallApi(int lot,float sink){
 for(int i=0;i<falls;i++)if(falling[i].lot==lot){if(sink>=0)falling[i].sink=sink;else falling[i]=falling[--falls];return;}
 if(sink>=0&&falls<8)falling[falls++]={lot,sink};
}
API(metroShells) Item* metroShellsApi(){return shells;}
API(metroShellCount) int  metroShellCountApi(){return shellCount;}
API(metroLots) Building* metroLotsApi(){return lots;}

// ------------------------------------------------------------- contact
int cellAt(float x,float y){
 int i=fl((x-west)/pitchX),j=fl((y-south)/pitchY);
 return U(i)<U(columns)&&U(j)<U(rows)?i+j*columns:-1;
}
int plotAt(float x,float y){
 int c=cellAt(x,y);if(c<0)return -1;
 for(int k=firstLot[c];k<firstLot[c+1];k++)if(lots[k].covers(x,y))return k;
 return -1;
}
int lotAt(float x,float y){int k=plotAt(x,y);return k>=0&&lots[k].gone()?-1:k;}
void forget(int x,int y);
// Edit 236. The journal keeps the place, never the address of a building.
bool raze(float x,float y){
 if(!ready||!inside(x,y))return false;
 int k=plotAt(x,y);if(k<0||lots[k].lost())return false;
 lots[k].razed=true;++impactRevision;
 return true;
}
void rebuild(){
 for(int k=0;k<total;k++)lots[k].razed=false;
 if(!brokenCount)return;
 memset(broken,0,sizeof broken);brokenCount=0;++brokenVersion;
 for(auto &n:stamps)++n;
}
// Edit 237: the thing on this square metre lies toward 0 east, 1 north,
// 2 west or 3 south, or is cleared away with 4.
bool smash(int x,int y,int state){
 const int c=cellAt(x+.5f,y+.5f);
 if(!ready||c<0||U(state)>cleared)return false;
 auto &b=brokenAt(x,y);
 if(b.used&&(b.state==state||b.state==cleared))return false;
 if(!b.used){if(brokenCount>=brokenLimit)return false;++brokenCount;}
 b={x,y,B(state),true};++brokenVersion;++stamps[c];
 return true;
}
API(metroHold) void metroHoldApi(int x,int y,int on){
 const int c=cellAt(x+.5f,y+.5f);if(c<0)return;
 for(auto &h:held)if(on?!h.on:h.on&&h.x==x&&h.y==y){h={x,y,bool(on)};break;}
 ++brokenVersion;++stamps[c];
}
API(metroRoom) int metroRoomApi(){return brokenLimit-brokenCount;}
API(metroBroken) int metroBrokenApi(){return brokenVersion*1024+era();}
int levelAt(const Building &b,float z){
 z-=ground+plinth;
 if(z<b.entry)return 0;
 return mn(b.levels,1+int((z-b.entry)/b.floorHeight));
}
// Highest storey whose floor lies under this point, allowing for setbacks.
int highest(const Building &b,float x,float y){
 if(b.tiers<2)return b.levels;
 const float ux=axis[b.turn],uy=axis[(b.turn+3)&3];
 const float dx=x-b.x,dy=y-b.y,u=dx*ux+dy*uy,v=-dx*uy+dy*ux+b.d*.5f;
 auto in=[&](int l){Extent e=extent(b,l);return u>=e.u0&&u<=e.u1&&v>=e.v0&&v<=e.v1;};
 if(!in(b.step[0]))return b.step[0];
 if(b.tiers>2&&!in(b.step[1]))return b.step[1];
 return b.levels;
}
// Trunks are solid until somebody cuts them. The nine blocks around the
// walker are planted with ordinary trees; see woodland.h.
bool planted=false;int plantedI,plantedJ;U plantedImpact,plantedRevision;
void plantTrees(const Sprout *trees,int n);
bool cutTree(float x,float y);
const Sprout *trunkAt(const Street &q,float x,float y){
 for(int k=0;k<q.trees;k++){
  auto &t=q.sprouts[k];const float r=t.h*.02f;
  if(ab(x-t.x)<r&&ab(y-t.y)<r)return cutTree(t.x,t.y)?nullptr:&t;
 }
 return nullptr;
}
// The highest surface of a building below this height, or z.
float storey(int k,float x,float y,float below,float z){
 if(lots[k].lost()){
  auto &p=plan(k,Ruin);
  p.index.at(p.items,x,y,[&](const Item &q){float t=q.z+q.hz;if(t<=below+.0001f)z=mx(z,t);});
  return z;
 }
  auto &b=lots[k];int top=highest(b,x,y);
  float roof=ground+plinth+b.level(top);
  // Only a search from the sky (elevation) may stop at the bare roof. A body
  // in flight needs the top of the tank, mast or lift house below it.
  // Otherwise ceiling() counts that same part as a lid over the whole column.
  if(below>=1e7f)return mx(z,roof);
  int l=mn(top,levelAt(b,below+.0001f));
  for(;l>=-1;l--){
   float best=-1e8f;
   for(int n=0;n<2&&l-n>=0;n++){
    auto &p=plan(k,l-n);
    p.index.at(p.items,x,y,[&](const Item &q){float t=q.z+q.hz;if(t<=below+.0001f)best=mx(best,t);});
   }
   if(best>-1e7f)return mx(z,best);
  }
  return z;
}
// Everything that stands here after it was carried off, asked in its own frame.
template<class F> void loadsAt(float x,float y,F f){
 if(loadsMoved){
  loadsMoved=false;loadPlots.clear();
  for(int k=0;k<loadCount;k++){auto &o=loads[k];if(!o.flying)loadPlots.add(k,o.x0+o.shift.x,o.y0+o.shift.y,o.x1+o.shift.x,o.y1+o.shift.y);}
 }
 loadPlots.at(x,y,[&](int k){
  auto &o=loads[k];const float u=x-o.shift.x,v=y-o.shift.y;
  if(!o.flying&&u>o.x0&&u<o.x1&&v>o.y0&&v<o.y1)f(o,u,v);
 });
}
float lowest(int k,float x,float y,float feet,float sky);
float loadFloor(float x,float y,float below,float z){
 loadsAt(x,y,[&](const Load &o,float u,float v){
  const float under=below-o.shift.z;float best=-1e9f;
  if(o.lot>=0&&lots[o.lot].covers(u,v))best=storey(o.lot,u,v,under,best);
  if(o.lot<0||!lots[o.lot].lost())for(int i=0;i<o.count;i++){auto &q=o.items[i];const float t=q.z+q.hz;if(q.flags&Solid&&t<=under+.0001f&&q.covers(u,v))best=mx(best,t);}
  z=mx(z,best+o.shift.z);
 });
 return z;
}
float loadCeiling(float x,float y,float feet,float sky){
 loadsAt(x,y,[&](const Load &o,float u,float v){
  const float from=feet-o.shift.z;float best=1e9f;
  if(o.lot>=0&&lots[o.lot].covers(u,v))best=lowest(o.lot,u,v,from,best);
  if(o.lot<0||!lots[o.lot].lost())for(int i=0;i<o.count;i++){auto &q=o.items[i];if(q.flags&Solid&&q.z+q.hz>from+.001f&&q.covers(u,v))best=mn(best,q.z-q.hz);}
  sky=mn(sky,best+o.shift.z);
 });
 return sky;
}
bool near(float x,float y){bool yes=false;loadsAt(x,y,[&](const Load&,float,float){yes=true;});return yes;}
float floor(float x,float y,float below,float z){
 if(loadCount)z=loadFloor(x,y,below,z);
 if(!inside(x,y))return z;
 int c=cellAt(x,y);if(c<0)return z;
 int k=plotAt(x,y);
 if(k>=0)return lots[k].moved?z:storey(k,x,y,below,z);
 auto &s=scene(c%columns,c/columns);
 s.index.at(s.items,x,y,[&](const Item &q){float t=q.z+q.hz;if(t<=below+.0001f)z=mx(z,t);});
 if(auto t=trunkAt(s,x,y)){float top=ground+t->h*.55f;if(top<=below+.0001f)z=mx(z,top);}
 return z;
}
float lowest(int k,float x,float y,float feet,float sky){
 if(lots[k].lost()){
  auto &p=plan(k,Ruin);
  p.index.at(p.items,x,y,[&](const Item &q){if(q.z+q.hz>feet+.001f)sky=mn(sky,q.z-q.hz);});
  return sky;
 }
  auto &b=lots[k];int top=highest(b,x,y);
  if(feet>ground+plinth+b.level(top)+4)return sky;
  for(int l=mx(0,mn(top,levelAt(b,feet))-1);l<=top;l++){
   auto &p=plan(k,l);float best=1e8f;
   p.index.at(p.items,x,y,[&](const Item &q){if(q.z+q.hz>feet+.001f)best=mn(best,q.z-q.hz);});
   if(best<1e7f)return mn(sky,best);
  }
  return sky;
}
float ceiling(float x,float y,float feet,float sky){
 if(loadCount)sky=loadCeiling(x,y,feet,sky);
 if(!inside(x,y))return sky;
 int c=cellAt(x,y);if(c<0)return sky;
 int k=plotAt(x,y);
 if(k>=0)return lots[k].moved?sky:lowest(k,x,y,feet,sky);
 auto &s=scene(c%columns,c/columns);
 s.index.at(s.items,x,y,[&](const Item &q){if(q.z+q.hz>feet+.001f)sky=mn(sky,q.z-q.hz);});
 if(auto t=trunkAt(s,x,y))if(ground+t->h*.55f>feet+.001f)sky=mn(sky,ground);
 return sky;
}
// ------------------------------------------------------- for the page
struct View {int count;Item *items;};
View answer;
API(metroPlan) View* metroPlanApi(int lot,int level){
 answer={0,nullptr};
 if(U(lot)<U(total)&&(lots[lot].lost()?level==Ruin:level>=0&&level<=lots[lot].levels)){auto &p=plan(lot,level);answer={p.count,p.items};}
 return &answer;
}
// While a graphics card draws real bushes (stand.h), the page leaves out the
// ovals that stand for them. They stay in the list, which is what a walker meets.
bool modelled=false;
bool leafy(const Street &q,const Thing &t){
 return (t.what==Bush||t.what==Planter)&&t.state<0&&t.count&&q.items[t.first+t.count-1].material==Leaves;
}
Item trimmed[1100];
API(metroStreet) View* metroStreetApi(int i,int j){
 answer={0,nullptr};
 if(U(i)>=U(columns)||U(j)>=U(rows))return &answer;
 auto &q=scene(i,j);answer={q.count,q.items};
 if(!modelled)return &answer;
 int n=0,from=0;
 for(int k=0;k<=q.things;k++){
  const bool last=k==q.things;
  if(!last&&!leafy(q,q.list[k]))continue;
  const int end=last?q.count:q.list[k].first+q.list[k].count-1;
  for(;from<end;from++)trimmed[n++]=q.items[from];
  from=end+1;
 }
 answer={n,trimmed};
 return &answer;
}
// The trees of one block, as shapes for the distance.
Item woods_[160*5];
View* crowns(int i,int j){
 answer={0,nullptr};
 if(U(i)>=U(columns)||U(j)>=U(rows)||(planted&&ab(i-plantedI)<=1&&ab(j-plantedJ)<=1))return &answer;
 auto &q=scene(i,j);
 struct State {Item *l;int n,c;Frame f;float z;B m;} old{list,listSize,listCap,at,base,common};
 list=woods_;listSize=0;listCap=160*5;
 for(int k=0;k<q.trees;k++)if(!cutTree(q.sprouts[k].x,q.sprouts[k].y))crown(q.sprouts[k]);
 answer={listSize,woods_};
 list=old.l;listSize=old.n;listCap=old.c;at=old.f;base=old.z;common=old.m;
 return &answer;
}
// The same trees as plain sites, for a renderer that has real models.
int distant(int i,int j,const Sprout *&out){
 if(U(i)>=U(columns)||U(j)>=U(rows)||!ready||(planted&&ab(i-plantedI)<=1&&ab(j-plantedJ)<=1))return 0;
 auto &q=scene(i,j);out=q.sprouts;return q.trees;
}
API(metroCrowns) View* metroCrownsApi(int i,int j){return crowns(i,j);}
// Hand over the trees of the nine blocks around a point. Trees that the
// walker leaves behind go back to the distant shapes, and cut ones stay cut.
API(metroPlant) int metroPlantApi(float x,float y,int near){
 const int i=fl((x-west)/pitchX),j=fl((y-south)/pitchY);
 if(!near||!ready){if(!planted)return 0;planted=false;plantTrees(nullptr,0);return 1;}
 if(planted&&plantedI==i&&plantedJ==j&&plantedImpact==impactRevision&&plantedRevision==revision)return 0;
 planted=true;plantedI=i;plantedJ=j;plantedImpact=impactRevision;plantedRevision=revision;
 plantTrees(nullptr,0);
 for(int b=j-1;b<=j+1;b++)for(int a=i-1;a<=i+1;a++)if(U(a)<U(columns)&&U(b)<U(rows)){auto &q=scene(a,b);plantTrees(q.sprouts,q.trees);}
 return 1;
}
// Things on one block: address, bounds, what it is and its state.
struct Listed {int x,y,what,state;float cx,cy,hx,hy,low,high;};
Listed listed[thingCap];
API(metroThings) View* metroThingsApi(int i,int j){
 answer={0,nullptr};
 if(U(i)>=U(columns)||U(j)>=U(rows))return &answer;
 auto &q=scene(i,j);int n=0;
 for(int k=0;k<q.things;k++){
  Thing t=q.list[k];
  if(t.state==cleared||!t.count||(damage::count&&impactArea(t.x,t.y)))continue;
  const int x=fl(t.x),y=fl(t.y);
  measure(q.items+t.first,t);
  listed[n++]={x,y,t.what,t.state,t.x,t.y,t.hx,t.hy,t.low,t.high};
 }
 answer={n,reinterpret_cast<Item*>(listed)};
 return &answer;
}
// How the parked car on this square metre looks and stands: middle, height of
// the road, heading, paint, trim and style. Nothing where none is whole.
struct Parked {float x,y,z,heading;U tint,trim;int style;} parkedCar;
API(metroCar) Parked* metroCarApi(int x,int y){
 const int c=cellAt(x+.5f,y+.5f);if(!ready||c<0)return nullptr;
 auto &q=scene(c%columns,c/columns);
 for(int k=0;k<q.things;k++){
  auto &t=q.list[k];
  if(t.what!=kinds::Car||t.state!=intact||!t.count||fl(t.x)!=x||fl(t.y)!=y)continue;
  for(int i=0;i<t.count;i++){
   auto &p=q.items[t.first+i];if(p.shape!=Auto)continue;
   parkedCar={p.x,p.y,p.z-p.hz,p.data[0],p.tint,p.trim,p.pattern&15};return &parkedCar;
  }
 }
 return nullptr;
}
// Which street lamps are out, for the pools of light in the ground shader.
// Bits run along each kerb of a block: south, north, west, east.
unsigned short lampsOut[columns*rows];
API(metroLampsOut) unsigned short* metroLampsOutApi(){
 constexpr int across=int(pitchX/26+.5f),along=int(pitchY/26+.5f);
 static_assert(2*(across+along)<=16);
 const Frame old=at;
 for(int j=0;j<rows;j++)for(int i=0;i<columns;i++){
  const float x=west+i*pitchX,y=south+j*pitchY;
  U mask=0;
  auto kerb=[&](float length,int n,float start,bool vertical,int first){
   for(int k=0;k<n;k++){
    // The same steps as curbLine, so that both land on the same square metre.
    Within lamp((k+.5f)*(length/n),.55f,2);
    if(!brokenAt(fl(at.x),fl(at.y)).used&&!awayFrom(fl(at.x),fl(at.y))&&!fate(LampPost,fl(at.x),fl(at.y))&&!(damage::count&&impactArea(at.x,at.y)))continue;
    mask|=1u<<(first+int(((vertical?at.y:at.x)-start)*n/length));
   }
  };
  at={x,y,0};
  {Within q(0,street,0);kerb(pitchX,across,x,false,0);}
  {Within q(pitchX,pitchY-street,2);kerb(pitchX,across,x,false,across);}
  {Within q(avenue,pitchY,3);kerb(pitchY,along,y,true,2*across);}
  {Within q(pitchX-avenue,0,1);kerb(pitchY,along,y,true,2*across+along);}
  lampsOut[i+j*columns]=mask;
 }
 at=old;
 return lampsOut;
}
// One thing as it stood, to show it going over.
API(metroWhole) View* metroWholeApi(int x,int y){
 answer={0,nullptr};
 const int c=cellAt(x+.5f,y+.5f);if(c<0)return &answer;
 static Street still;
 compose(still,c%columns,c/columns,true);
 for(int k=0;k<still.things;k++){auto &t=still.list[k];if(fl(t.x)==x&&fl(t.y)==y){answer={t.count,still.items+t.first};break;}}
 return &answer;
}
// Where a thing stands, apart from its overhanging parts.
API(metroFoot) float* metroFootApi(int x,int y){
 static float foot[2];foot[0]=x+.5f;foot[1]=y+.5f;
 const int c=cellAt(x+.5f,y+.5f);if(c<0)return foot;
 auto &q=scene(c%columns,c/columns);
 for(int k=0;k<q.things;k++){auto &t=q.list[k];if(fl(t.x)==x&&fl(t.y)==y){foot[0]=t.x;foot[1]=t.y;break;}}
 return foot;
}
API(metroLotAt) int  metroLotAtApi(float x,float y){return inside(x,y)?lotAt(x,y):-1;}
API(metroLevel) int  metroLevelApi(int lot,float z){return U(lot)<U(total)?levelAt(lots[lot],z):0;}
API(metroLevelHeight) float  metroLevelHeightApi(int lot,int level){return ground+plinth+lots[lot].level(level);}
API(metroLost) int  metroLostApi(int lot){return U(lot)<U(total)&&lots[lot].lost();}
API(metroGone) int  metroGoneApi(int lot){return U(lot)<U(total)&&lots[lot].gone();}
API(metroFirst) int  metroFirstApi(int cell){return firstLot[int(mx(0,mn(columns*rows,cell)))];}
API(metroLotSize) int  metroLotSizeApi(){return sizeof(Building);}
API(metroTotal) int  metroTotalApi(){return total;}
struct Where {int lot,level,use,shop;float liftX,liftY,inX,inY,doorX,doorY;int levels,kind,cored,key;float x0,y0,x1,y1;};
Where here;
API(metroWhere) Where* metroWhereApi(int lot,float x,float y,float z){
 here={-1};
 if(U(lot)>=U(total))return &here;
 auto &b=lots[lot];
 int l=levelAt(b,z+.4f);
 const float ux=axis[b.turn],uy=axis[(b.turn+3)&3];
 auto world=[&](float u,float v)->V{v-=b.d*.5f;return {b.x+u*ux-v*uy,b.y+u*uy+v*ux,0};};
 V lift=world((liftLeft+liftRight)*.5f,coreFront(b)+1.15f),out=world((liftLeft+liftRight)*.5f,coreFront(b)-1),door=world(b.door,-1.4f);
 here={lot,l,-1,-1,lift.x,lift.y,out.x,out.y,door.x,door.y,b.levels,b.kind,cored(b.kind)||b.kind==Library||b.kind==Museum||b.kind==Garage,int(b.key),0,0,0,0};
 auto &p=plan(lot,l);
 float best=1e9f;
 for(int i=0;i<p.rooms;i++){auto &r=p.room[i];float area=(r.u1-r.u0)*(r.v1-r.v0);
  if(x>=r.u0&&x<=r.u1&&y>=r.v0&&y<=r.v1&&area<best){best=area;here.use=r.use;here.shop=r.shop;here.x0=r.u0;here.y0=r.v0;here.x1=r.u1;here.y1=r.v1;}}
 return &here;
}
API(metroRooms) Room* metroRoomsApi(int lot,int level){return plan(lot,level).room;}
API(metroRoomCount) int  metroRoomCountApi(int lot,int level){return plan(lot,level).rooms;}
// --------------------------------------------------------- carried off
// The same questions the page asks about a building of single members (see
// houseInfo in heaps.h), for a load. The kind is -1 for a building of the city
// and -2 less the row in kinds.street for a thing.
bool loadInfo(int id,float *v){
 const Load *o=loadOf(id);if(!o)return false;
 float x0=o->x0,y0=o->y0,x1=o->x1,y1=o->y1,high=o->high;
 if(o->lot>=0){auto &b=lots[o->lot];x0=b.x-b.reach();x1=b.x+b.reach();y0=b.y-b.depth();y1=b.y+b.depth();high=ground+b.height();}
 const V d=o->shift;
 const float card[]={x0+d.x,y0+d.y,x1+d.x,y1+d.y,ground+d.z,high+d.z,o->lot>=0?-1.f:-2.f-o->what,float(o->lot>=0&&lots[o->lot].lost()),d.x,d.y,d.z};
 for(int k=0;k<11;k++)v[k]=card[k];
 return true;
}
// Which load has a wall, floor or roof here? The glass of a front is wall.
int loadAt(float x,float y,float z){
 int id=0;
 loadsAt(x,y,[&](const Load &o,float u,float v){
  const float w=z-o.shift.z;
  auto solid=[&](const Item &q){if(q.covers(u,v)&&ab(w-q.z)<q.hz)id=o.id;};
  if(o.lot<0||!lots[o.lot].lost())for(int i=0;i<o.count;i++)solid(o.items[i]);
  if(o.lot<0||id||!lots[o.lot].covers(u,v)||w<ground-.4f)return;
  auto &b=lots[o.lot];
  if(b.lost()){auto &p=plan(o.lot,Ruin);p.index.at(p.items,u,v,solid);return;}
  const int l=levelAt(b,w);
  const float ux=axis[b.turn],uy=axis[(b.turn+3)&3],dx=u-b.x,dy=v-b.y,along=dx*ux+dy*uy,deep=-dx*uy+dy*ux+b.d*.5f;
  if(l<b.levels){
   const Extent e=extent(b,l);
   if(along<e.u0||along>e.u1||deep<e.v0||deep>e.v1)return;
   if(mn(mn(along-e.u0,e.u1-along),mn(deep-e.v0,e.v1-deep))<.3f){id=o.id;return;}
  }
  for(int n=mx(0.f,l-1.f);n<=mn(b.levels,l+1);n++){auto &p=plan(o.lot,n);p.index.at(p.items,u,v,solid);}
 });
 return id;
}
int loadUnder(float x,float y){
 const int k=ready&&inside(x,y)?plotAt(x,y):-1;
 return k>=0&&lots[k].moved&&!lots[k].lost()?cityIds+k:0;
}
int loadNear(float x,float y,float r,int after){
 int best=0;
 for(int k=0;k<loadCount;k++){
  auto &o=loads[k];const float u=x-o.shift.x,v=y-o.shift.y;
  if(o.id>after&&(!best||o.id<best)&&u>o.x0-r&&u<o.x1+r&&v>o.y0-r&&v<o.y1+r&&!(o.lot>=0&&lots[o.lot].lost()))best=o.id;
 }
 return best;
}
// The roof over a place, as far as buildings on their own lots go.
float roofAt(float x,float y){
 const int k=ready&&inside(x,y)?lotAt(x,y):-1;
 return k<0?-1e9f:ground+plinth+lots[k].level(highest(lots[k],x,y));
}
}
