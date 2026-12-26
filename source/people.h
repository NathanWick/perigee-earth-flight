// Who people are: their looks, the crew, and whom a player has dressed up as.
// Their bodies are in person.h. The sheets and strands here also draw the trolls.
namespace people {
// Only add to the end: public/characters.js names these by number.
enum Hair {Short,Ponytail,Curls,Bob,Bun,Cropped,Braids,Swept,Bald,Spikes,Beehive,Jagged};
enum Hat {Bare,Brim,Knit,Goggles,Helmet,Headset,Cap,Hood,Dome};
struct Look {
 U skin,hair,streak,iris,coat,lining,shirt,trousers,boots,trim;
 int cut,hat,beard; // beard: 0 none, 1 stubble-length, 2 full, 3 moustache
 float build;       // 0 slight, 1 broad
};
// Proportions of whoever is being drawn. One is the ordinary figure.
struct Shape {float eyes=1,shoulders=1,belly=0,hem=0;};
// A local frame in metres: x to the person's right, y ahead, z up.
struct Frame {
 V p,r,f,u;float s;
 V at(float x,float y,float z)const{return p+(r*x+f*y+u*z)*s;}
};
using bodyChip::Key;using bodyChip::Swing;using bodyChip::passing;
// Any grid of points in a frame, lit smoothly from the grid itself. The point
// furthest inside tells the normal which way is out. The graphics card keeps
// the points under a key, which must hold everything they depend on. All that
// may change from frame to frame is one swing along one axis, handed to
// point() last: points follow it, and its size, in proportion.
constexpr int MaxU=26,MaxV=20;
template<class F> void sheet(const Frame &h,Key key,int nu,int nv,V within,F point,bool closed=true,Swing swing={0,-1}){
 if(bodyChip::sheet(key,h.p,h.r*h.s,h.f*h.s,h.u*h.s,nu,nv,within,point,swing))return;
 static V p[MaxV][MaxU],c[MaxV][MaxU];
 const V inside=h.at(within.x,within.y,within.z);
 for(int j=0;j<=nv;j++)for(int i=0;i<=nu;i++){const V q=point(i,j,c[j][i],swing.far);p[j][i]=h.at(q.x,q.y,q.z);}
 V d=p[0][nu]-p[0][0],e=p[nv/2][nu]-p[nv/2][0];
 const bool wrap=dot(d,d)+dot(e,e)<1e-8f;
 Corner prev[MaxU]={};
 for(int j=0;j<=nv;j++){
  Corner last={};
  for(int i=0;i<=nu;i++){
   int a=i?i-1:wrap?nu-1:0,b=i<nu?i+1:wrap?1:nu;
   V x=p[j][b]-p[j][a],y=p[j<nv?j+1:j][i]-p[j?j-1:j][i],n=cross(x,y),out=p[j][i]-inside;
   if(dot(n,n)<1e-14f)n=out;
   if(dot(n,out)<0)n=n*-1;
   n=norm(n);
   Corner q=closed?bead(p[j][i],sheen(n,c[j][i]),n):bead(p[j][i],sheen(n,c[j][i]));
   if(i&&j){soft(prev[i-1],last,q);soft(prev[i-1],q,prev[i]);}
   if(i)prev[i-1]=last;
   last=q;
  }
  prev[nu]=last;
 }
}
V bent(V a,V c,float reach,V pole){
 V d=c-a,axis=norm(d);
 return mix(a,c,.5f)+norm(pole-axis*dot(pole,axis))*root(mx(.0004f,sq(reach)-.25f*dot(d,d)));
}
// Rounded tube through a list of points. Used for braids, tails and lips.
void strand(const V *p,const float *r,int n,V col,V light,int sides){
 V l={};
 V axis[12],side[12];
 for(int i=0;i<n;i++){
  axis[i]=norm(p[i<n-1?i+1:i]-p[i?i-1:i]);
  l=i?figure::across(l,axis[i],V{0,0,1}):figure::across(V{.3f,.8f,.1f},axis[i],V{0,0,1});side[i]=l;
 }
 Corner prev[17]={};if(sides>16)sides=16;
 const bool handed=bodyChip::openRings(sides,n);
 for(int i=0;i<n;i++){
  Corner last={},old={};V t=cross(axis[i],side[i]);
  if(handed){bodyChip::ring(p[i],axis[i],side[i],t,r[i],r[i],0,0,0,col,light,sides,i);continue;}
  for(int k=0;k<=sides;k++){
   V v=side[i]*cos1(TAU*k/sides)+t*sin1(TAU*k/sides);
   Corner q=bead(p[i]+v*r[i],sheen(v,mix(col,light,.5f+.5f*cos1(TAU*2*k/sides))),v);
   if(i&&k){soft(old,last,q);soft(old,q,prev[k]);}
   old=prev[k];prev[k]=last=q;
  }
 }
}
float bump(float x,float w){x/=w;return 1/(1+x*x*(1+x*x));}
// Turn a head toward a point, never past what a neck allows.
V regard(V from,V to,V ahead,V r,V u,float amount){
 V d=norm(to-from);float side=dot(d,r),fore=dot(d,ahead),high=dot(d,u);
 if(fore<-.25f)amount=0;
 float t=mx(-.95f,mn(.95f,angleOf(side,mx(.05f,fore))))*amount,e=mx(-.42f,mn(.42f,high))*amount;
 return norm((ahead*cos1(t)+r*sin1(t))+u*e);
}
// The crew. Everyone who joins without choosing an outfit is one of these
// people, picked by name so a friend looks the same on every visit.
constexpr Look crew[]={
 {0x8a5238,0x1d1416,0x4a2c28,0x5a3418,0xe2683a,0xf4e3c4,0x24485c,0x2d3f55,0x33242a,0xffc15a,Curls,Headset,0,.1f},
 {0xf2c3a2,0xd9a04a,0xffd98a,0x3f86b5,0x2b7a8c,0xf1ead8,0xf2efe6,0x3b4660,0x5a3a2a,0xff9d5c,Ponytail,Bare,0,0},
 {0xd79a72,0x2a1d1c,0x59382e,0x6b4522,0x4f7f3c,0xe9d9a8,0xefe8d8,0x4b4238,0x3a2a22,0xf2b63c,Swept,Goggles,1,1},
 {0xe9b08c,0x7a2f22,0xc25a34,0x4d9a6a,0x7a4a9e,0xf7d6e2,0x2d2f48,0x34405c,0x3a2838,0xff8fb0,Bob,Bare,0,0},
 {0x6e4330,0x161216,0x3a2c34,0x3f2614,0x2f5fb3,0xe6eef7,0xf5f1e8,0x2a344c,0x2a2028,0xffd34d,Cropped,Headset,2,1},
 {0xf6cfb4,0x5c3a28,0x96643f,0x5a7f3e,0xc2424a,0xf6e6d2,0xf3efe6,0x39506b,0x4a2f26,0x59d0c2,Bun,Knit,0,0},
 {0xc98a62,0x33211d,0x6e4632,0x6e4a26,0xd9a02f,0x4a3a30,0x3d5a6c,0x44505e,0x40302a,0x3fa9a0,Short,Bare,3,.8f},
 {0xb87850,0x231a20,0x514058,0x7a5a2c,0x1f8f7a,0xf2ead2,0xf4f1e8,0x3c3a58,0x33262c,0xf57f6c,Braids,Brim,0,.1f},
 {0xf0bf9c,0xb7b9c2,0xf4f6fa,0x5f8fb5,0x3d4c74,0xf0dcc2,0xd5e3ea,0x4a4f5c,0x3b2c2a,0xe9a23c,Swept,Bare,2,.9f},
 {0xdca27c,0x18202e,0x3d5a86,0x4a3020,0xeae4d6,0x2f6db0,0x2c3e5c,0x3a4a62,0x2e2632,0xff7a45,Short,Headset,0,.6f},
 {0x7d4a34,0x2a161a,0x8a3a44,0x5b3a1a,0xb8447c,0xffe6c9,0x36304a,0x3b3b58,0x3a2630,0x6fe0d2,Bun,Headset,0,0},
 {0xf4c8a6,0xa8542a,0xe89252,0x4f8f8a,0x56708a,0xf4e2b8,0xf0ece2,0x54463a,0x4a3226,0xf0843c,Curls,Knit,2,1}
};
constexpr int Crew=sizeof crew/sizeof crew[0];
// Lashes, lips and fingers matter to about seven metres, less in a crowd or
// on a slower machine.
float closeUp(){return (params[144]==2?3.5f:mx(4.2f,7.6f-.35f*params[25]))*detailScale;}
float faces[11];
API(crewFaces) float* crewFaces(){return faces;}
int chosen=0;
Livery wear(const Look &l){return {l.coat,l.trousers,l.boots,l.trim,l.lining};}
// Anyone from public/characters.js can be worn by a player. The rig keeps its
// joints, hands and tools. Slot 0 is this player, 1 to 11 the others in a room.
struct Guise {bool on,mask;Look look;Shape shape;float head,wide,tall,hem,open,smile;};
Guise guises[12];const Guise *guise=nullptr;
int slotNow=0;
void disguise(int slot){
 slotNow=slot;
 guise=guises[slot].on?guises+slot:nullptr;
 wornSkin=guise?guise->look.skin|0xff000000u:0;wornMask=guise&&guise->mask;
 if(guise)guestLivery=wear(guise->look);
}
void mask(const Frame &g,V gaze,float pace,int detail); // trolls, in outposts.h
}
