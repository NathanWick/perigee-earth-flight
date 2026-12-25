// Everything a hand can hold, sculpted once. A tool is a set of lofted parts
// in its own space: the origin is the middle of the grip, z runs up the shaft,
// x points where the edge points and y lies across. The graphics card keeps
// the models and gets one pose a frame (public/tools.js). Computers without
// one, menu pictures and the view from space draw a coarser cut of the very
// same shapes here, lit at the corners.
namespace grove {extern int inFront;}
namespace toolkit {
enum Matter {Coat,Wood,Steel,Leather,Brass,Polymer,Glow,Glass,Iron,Zinc,Cord,Liquid};
enum Tool {Axe,CopperAxe,Pickaxe,Fork,Staff,Hoe,Sword,Practice,Bucket,Water,Rifle,Bolt,Laser,Sling,Torch,Saw,Plane,Adze,Longsword,Lodestone,Lode,Rod,Total};
// One corner. `own` is where it sits on its part, so that grain follows every
// piece of wood; `wear` is how bright use has rubbed it.
struct Point {V p;float ao;V n;float matter;V col;float wear;V own;float part;};
// A part takes its colour from the pose when its matter carries a dye.
constexpr int dye=16;
struct Frame {V o,x,y,z;V operator()(V q)const{return o+x*q.x+y*q.y+z*q.z;}};
constexpr Frame plain={{0,0,0},{1,0,0},{0,1,0},{0,0,1}};
// A cross section: how far along, half sizes, its middle, and its shape from
// a diamond (-1) over an ellipse (0) to a rounded box (1).
struct Ring {float z,w,d,x=0,y=0,box=0,wear=0,ao=1;};
constexpr int fineMost=30000,facesMost=150000;
Point *out;unsigned short *faces;int used,corners,room,faceRoom,parts;bool fine;
void section(const Ring &r,float a,float &x,float &y){
 float c=cos1(a),s=sin1(a),q=1;
 if(r.box>0){float u=sq(sq(sq(c))),v=sq(sq(sq(s)));q=mix(1,1/root(root(root(u+v))),r.box);}
 else if(r.box<0)q=mix(1,1/(ab(c)+ab(s)),-r.box);
 x=r.x+r.w*c*q;y=r.y+r.d*s*q;
}
struct Same {V operator()(V p)const{return p;}};
// Rings that lie at an angle to each other meet in an edge, others in a curve.
template<class Warp=Same> void loft(const Frame &f,const Ring *r,int n,int sides,int matter,V col,Warp warp={}){
 if(!fine)sides=sides>=24?12:sides>=12?8:mx(6,sides/2);
 const int part=parts++;
 const bool sharp=r[n/2].box<-.5f;
 auto at=[&](int j,float a){float x,y;section(r[j],a,x,y);return f(warp(V{x,y,r[j].z}));};
 // A warp may mirror the part. Its normals still have to point out.
 const V heart={r[n/2].x,r[n/2].y,r[n/2].z};const float h=.0004f;
 auto step=[&](V d){return norm((f(warp(heart+d*h))-f(warp(heart-d*h)))*1000);};
 const float way=dot(cross(step({1,0,0}),step({0,1,0})),step({0,0,1}))<0?-1:1;
 auto run=[&](int j){V d={(r[j+1].w+r[j+1].d-r[j].w-r[j].d)*.5f,0,r[j+1].z-r[j].z};return norm(d);};
 struct Row {int j,from,to;}; // The segments whose slope this row shares.
 int before=-1;
 auto row=[&](Row q){
  const int start=used;
  const int columns=sharp?sides+4:sides+1;
  if(used+columns>room)return;
  const float e=TAU/sides*.22f;
  for(int i=0,k=0;i<=sides;i++){
   const float a=TAU*i/sides;
   const bool twice=sharp&&i%(sides/4)==0;
   for(int side=0;side<(twice?2:1);side++){
    if(twice&&(i==0&&!side||i==sides&&side))continue;
    const float lo=twice&&side?a:a-e,hi=twice&&!side?a:a+e;
    // The end of a cap has no width. It borrows the ring beside it.
    int ring=q.j;
    if(r[ring].w+r[ring].d<.0008f)ring=q.from<q.j?q.j-1:q.j+1;
    V round=at(ring,hi)-at(ring,lo),along={};
    for(int s=q.from;s<=q.to;s++)along=along+norm((at(s+1,a)-at(s,a))*1000);
    float x,y;section(r[q.j],a,x,y);
    V own={x,y,r[q.j].z};
    out[used++]={f(warp(own)),r[q.j].ao,norm(cross(round*1000,along))*way,float(matter),col,r[q.j].wear,own,float(part)};k++;
   }
  }
  if(before>=0&&used-start==start-before&&corners+6*(used-start)<faceRoom)for(int i=0;i+1<used-start;i++){
   const int a=before+i,b=a+1,c=start+i,d=c+1;
   const int quad[]={a,b,c,c,b,d};for(int v:quad)faces[corners++]=v;
  }
  before=start;
 };
 for(int j=0;j+1<n;j++){
  // Join with the segment before when the bend is gentle.
  if(j&&dot(run(j-1),run(j))>.80f)row({j,j-1,j});
  else{before=-1;row({j,j,j});}
  if(j+2>=n||dot(run(j),run(j+1))<=.80f){row({j+1,j,j});before=-1;}
 }
}
// Rings between the given ones, on a smooth curve.
struct Curve {
 Ring r[96];int n=0;
 template<int N> Curve(const Ring (&q)[N],int steps){
  if(!fine)steps=(steps+1)/2;
  auto get=[&](int j){return q[j<0?0:j>=N?N-1:j];};
  for(int j=0;j+1<N;j++)for(int k=0;k<steps&&n<95;k++){
   const float t=float(k)/steps;Ring v;
   const Ring s[]={get(j-1),get(j),get(j+1),get(j+2)};
   for(int i=0;i<8;i++){
    auto of=[&](int m){return (&s[m].z)[i];};
    const float a=of(0),b=of(1),c=of(2),d=of(3);
    (&v.z)[i]=b+.5f*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
   }
   v.w=mx(.0002f,v.w);v.d=mx(.0002f,v.d);r[n++]=v;
  }
  r[n++]=q[N-1];
 }
};
template<int N,class Warp=Same> void part(const Frame &f,const Ring (&r)[N],int sides,int matter,V col,Warp warp={}){loft(f,r,N,sides,matter,col,warp);}
template<int N,class Warp=Same> void smooth(const Frame &f,const Ring (&r)[N],int steps,int sides,int matter,V col,Warp warp={}){Curve c(r,steps);loft(f,c.r,c.n,sides,matter,col,warp);}
Frame along(V a,V b,V side){
 V z=norm(b-a),x=norm(side-z*dot(side,z));return {a,x,cross(z,x),z};
}
// A pin with rounded edges, closed at both ends.
void pin(V a,V b,float r,float end,int matter,V col,int sides=16,float wear=0,V side={.3f,.9f,.2f},float box=0,float flat=1){
 V d=b-a;const float l=root(dot(d,d)),c=mn(l*.3f,mn(r,end)*.22f);
 part(along(a,b,side),{{0,0,0},{0,r-c,(r-c)*flat,0,0,box,wear},{c,r,r*flat,0,0,box,wear},{l-c,end,end*flat,0,0,box,wear},{l,end-c,(end-c)*flat,0,0,box,wear},{l,0,0}},sides,matter,col);
}
void box(V a,V b,V side,float w,float d,int matter,V col,float wear=0){
 if(!fine&&mn(w,d)<.0060f)return; // Slots and rails are for the card.
 V v=b-a;const float l=root(dot(v,v)),c=mn(.0022f,mn(w,d)*.3f);
 part(along(a,b,side),{{0,0,0,0,0,1},{0,w-c,d-c,0,0,1,wear+.35f},{c,w,d,0,0,1,wear},{l-c,w,d,0,0,1,wear},{l,w-c,d-c,0,0,1,wear+.35f},{l,0,0,0,0,1}},24,matter,col);
}
void ball(V c,V half,int matter,V col,int sides=20,float wear=0){
 Ring r[13];const int n=fine?12:7;
 for(int j=0;j<=n;j++){const float a=PI*j/n;r[j]={-half.z*cos1(a),j%n?half.x*sin1(a):.0001f,j%n?half.y*sin1(a):.0001f,0,0,0,wear};}
 loft({c,{1,0,0},{0,1,0},{0,0,1}},r,n+1,sides,matter,col);
}
const V hickory=rgb(0xb98347),ash=rgb(0xc99a5e),walnut=rgb(0x75431f),hide=rgb(0x5a3320),dark=rgb(0x33302f),forged=rgb(0x5b5550),steel=rgb(0xb4bdc3),brass=rgb(0xd19a3c),gun=rgb(0x2b3036),black=rgb(0x1c1f23);
// Wrapped leather with a cord at each end.
void wrap(float from,float to,float w,float d,float x=0){
 part(plain,{{from,w*.90f,d*.90f,x},{from+.002f,w,d,x},{to-.002f,w,d,x},{to,w*.90f,d*.90f,x}},24,Leather,hide);
 const float spots[]={from+.004f,to-.004f};for(float z:spots)for(int i=-1;i<=1;i++)part(plain,{{z+i*.0032f-.0018f,w*.99f,d*.99f,x},{z+i*.0032f,w+.0016f,d+.0016f,x},{z+i*.0032f+.0018f,w*.99f,d*.99f,x}},24,Cord,rgb(0xc7a878));
}
// Along x, with the thickness on y and the height on z.
Frame blade(V o){return {o,{0,1,0},{0,0,1},{1,0,0}};}
void axe(bool copper){
 // A hickory haft with a slim waist and a swell that keeps it in the hand.
 smooth(plain,{{-.166f,.006f,.005f,-.012f,0,0,.2f},{-.164f,.022f,.016f,-.012f,0,0,.2f},{-.150f,.0315f,.0215f,-.010f,0,0,.15f},{-.128f,.0290f,.0200f,-.006f},{-.095f,.0250f,.0205f,-.001f},
  {-.045f,.0245f,.0210f,0},{.05f,.0245f,.0205f,.001f},{.13f,.0235f,.0180f,.004f},{.25f,.0228f,.0165f,.006f},{.37f,.0238f,.0160f,.004f},{.45f,.0262f,.0165f,.001f},{.50f,.0268f,.0168f},{.572f,.0262f,.0160f},{.578f,.0240f,.0140f},{.5782f,.0004f,.0004f}},4,24,Wood,hickory);
 wrap(-.088f,.098f,.0268f,.0228f);
 // A leather collar takes the blows that miss.
 part(plain,{{.418f,.0262f,.0178f,.002f},{.420f,.0290f,.0205f,.002f},{.471f,.0305f,.0207f},{.473f,.0275f,.0180f}},24,Leather,hide*.82f);
 // Steel wedge in the eye.
 box({0,0,.572f},{0,0,.5805f},{1,0,0},.017f,.0022f,Steel,steel*.8f);
 const V p={0,0,.522f},body=copper?rgb(0x9a5a2c):forged,bright=copper?rgb(0xe09a5c):steel;
 // The edge is a curve, and the beard hangs below the eye.
 auto bend=[](V q){const float k=sm(.055f,.17f,q.z),h=q.y/.088f;return V{q.x,q.y,q.z-.017f*k*h*h};};
 smooth(blade(p),{{-.0740f,.0002f,.0002f,0,0,1,.5f},{-.0738f,.0215f,.0350f,0,0,1,.5f},{-.0700f,.0262f,.0405f,0,0,1,.35f},{-.058f,.0275f,.0420f,0,0,1},{-.035f,.0268f,.0405f,0,0,.9f},{-.012f,.0292f,.0385f,0,0,.8f},{.012f,.0288f,.0385f,0,0,.8f},
  {.036f,.0225f,.0400f,0,0,.9f},{.062f,.0165f,.0455f,0,-.002f,.95f},{.092f,.0120f,.0560f,0,-.006f,1},{.122f,.0085f,.0700f,0,-.012f,1,.1f},{.146f,.0062f,.0815f,0,-.016f,1,.25f}},4,32,Iron,body,bend);
 // The ground bevel and the honed lip.
 part(blade(p),{{.1455f,.0062f,.0813f,0,-.016f,1,.55f},{.158f,.0036f,.0860f,0,-.017f,1,.7f},{.1665f,.0017f,.0885f,0,-.0175f,1,.85f}},32,Steel,bright,bend);
 part(blade(p),{{.1665f,.0017f,.0885f,0,-.0175f,1,1},{.1702f,.0002f,.0895f,0,-.0175f,1,1}},32,Steel,mix(bright,rgb(0xffffff),.35f),bend);
}
// The straight shaft shared by pick, fork and staff.
void shaft(float top,V wood){
 smooth(plain,{{-.162f,.006f,.006f,0,0,0,.2f},{-.160f,.022f,.020f,0,0,0,.2f},{-.146f,.0275f,.0245f},{-.115f,.0255f,.0235f},{-.04f,.0238f,.0225f},{.08f,.0238f,.0225f},{.24f,.0238f,.0210f},{.40f,.0255f,.0222f},{.50f,.0290f,.0245f},{top-.004f,.0305f,.0255f},{top,.0275f,.0225f},{top+.0002f,.0004f,.0004f}},4,24,Wood,wood);
 wrap(-.105f,.118f,.0268f,.0252f);
}
void pickaxe(){
 shaft(.606f,ash);
 const V p={0,0,.566f};
 auto arc=[](V q){return V{q.x,q.y-1.02f*q.z*q.z-.10f*ab(q.z)*ab(q.z)*ab(q.z),q.z};};
 // The eye.
 part(plain,{{.528f,.033f,.0275f,0,0,.5f,.2f},{.531f,.0365f,.0310f,0,0,.5f},{.592f,.0370f,.0315f,0,0,.5f},{.596f,.0335f,.0280f,0,0,.5f,.3f}},24,Iron,forged);
 for(int k=-1;k<=1;k+=2){
  const Frame f={p,{0,1,0},{0,0,1},{1,0,0}};
  if(k>0){
   smooth(f,{{.012f,.0265f,.0275f,0,0,.8f},{.060f,.0215f,.0235f,0,0,.9f},{.130f,.0170f,.0195f,0,0,.9f},{.200f,.0130f,.0150f,0,0,.9f,.05f},{.255f,.0088f,.0100f,0,0,.9f,.3f}},4,16,Iron,forged,arc);
   part(f,{{.2545f,.0089f,.0101f,0,0,.9f,.6f},{.288f,.0044f,.0050f,0,0,.8f,.9f},{.300f,.0006f,.0008f,0,0,.5f,1}},16,Steel,steel,arc);
  }else{
   // The other arm flattens into a chisel.
   auto back=[&](V q){V v=arc(q);return V{-v.x,v.y,-v.z};};
   smooth(f,{{.012f,.0265f,.0275f,0,0,.8f},{.060f,.0220f,.0230f,0,0,.9f},{.130f,.0205f,.0175f,0,0,.9f},{.200f,.0245f,.0115f,0,0,1,.05f},{.250f,.0300f,.0068f,0,0,1,.3f}},4,16,Iron,forged,back);
   part(f,{{.2495f,.0300f,.0069f,0,0,1,.6f},{.288f,.0330f,.0008f,0,0,1,1}},16,Steel,steel,back);
  }
 }
 box({0,0,.600f},{0,0,.6085f},{1,0,0},.021f,.0024f,Steel,steel*.8f);
}
void fork(){
 shaft(.50f,ash);
 // A steel socket, then a bow with five sprung tines.
 part(plain,{{.398f,.0275f,.0245f,0,0,0,.4f},{.400f,.0295f,.0265f},{.500f,.0325f,.0285f},{.535f,.0220f,.0200f},{.560f,.0150f,.0140f}},24,Iron,forged);
 const float spots[]={.424f,.462f};for(float z:spots)pin({-.031f,0,z},{.031f,0,z},.0048f,.0048f,Steel,steel,12,.4f);
 auto bow=[](V q){return V{q.x,q.z,.566f+q.y-3.1f*q.z*q.z};};
 part(plain,{{-.112f,.0065f,.0065f},{-.108f,.0092f,.0092f},{0,.0118f,.0118f},{.108f,.0092f,.0092f},{.112f,.0065f,.0065f}},16,Iron,forged,bow);
 for(int k=-2;k<=2;k++){
  const float y=k*.0535f,base=.562f-3.1f*y*y,top=.774f-.010f*k*k;
  auto spring=[&](V q){const float t=(q.z-base)/(top-base);return V{q.x+.034f*t*(1-t)*2.2f-.004f,q.y+y*(1+.05f*t),q.z};};
  smooth(plain,{{base,.0078f,.0078f},{mix(base,top,.35f),.0072f,.0066f},{mix(base,top,.72f),.0060f,.0052f,0,0,0,.3f},{mix(base,top,.94f),.0036f,.0032f,0,0,0,.7f},{top,.0004f,.0004f,0,0,0,1}},4,12,Iron,forged*1.15f,spring);
 }
}
void staff(){
 shaft(.585f,walnut);
 part(plain,{{.470f,.0285f,.0265f,0,0,0,.3f},{.473f,.0320f,.0300f},{.490f,.0320f,.0300f},{.493f,.0290f,.0270f}},24,Brass,brass);
 part(plain,{{.545f,.030f,.030f},{.560f,.050f,.050f},{.590f,.060f,.060f},{.592f,.056f,.056f},{.566f,.040f,.040f,0,0,0,0,.4f},{.566f,.0004f,.0004f,0,0,0,0,.4f}},24,Iron,forged);
 for(int i=0;i<6;i++){
  const float a=TAU*i/6;auto rib=[&](V q){const float t=(q.z-.55f)/.12f,r=.046f+.052f*t*(1.25f-t);return V{(r+q.x)*cos1(a)-q.y*sin1(a),(r+q.x)*sin1(a)+q.y*cos1(a),q.z};};
  smooth(plain,{{.55f,.0042f,.0062f},{.60f,.0042f,.0062f},{.65f,.0036f,.0052f},{.672f,.0010f,.0016f,0,0,0,.4f}},3,12,Iron,forged*1.1f,rib);
 }
}
void hoe(){
 smooth(plain,{{-.160f,.006f,.006f,0,0,0,.2f},{-.158f,.022f,.021f,0,0,0,.2f},{-.144f,.0270f,.0260f},{-.11f,.0250f,.0245f},{.05f,.0240f,.0235f},{.25f,.0235f,.0230f},{.40f,.0250f,.0245f},{.524f,.0262f,.0255f},{.528f,.0230f,.0225f},{.5282f,.0004f,.0004f}},4,24,Wood,ash);
 wrap(-.105f,.118f,.0268f,.0262f);
 part(plain,{{.396f,.0275f,.0270f,0,0,0,.4f},{.398f,.0300f,.0295f},{.500f,.0325f,.0320f},{.518f,.0325f,.0320f},{.520f,.0295f,.0290f,0,0,0,.4f}},24,Iron,forged);
 part(plain,{{.394f,.0290f,.0285f},{.397f,.0320f,.0315f,0,0,0,.5f},{.405f,.0320f,.0315f,0,0,0,.5f},{.408f,.0290f,.0285f}},24,Brass,brass);
 pin({0,-.037f,.466f},{0,.037f,.466f},.0062f,.0062f,Steel,steel,12,.5f);
 // The neck swells out of the socket and spreads into the blade.
 const Frame f={{0,0,.49f},{0,1,0},{0,0,1},{1,0,0}};
 auto sink=[](V q){const float t=sat(q.z/.168f);return V{q.x,q.y-.030f*t-.054f*t*t,q.z-.010f*t*sq(q.x/.117f)};};
 smooth(f,{{.010f,.0240f,.0200f,0,0,.4f},{.038f,.0220f,.0140f,0,0,.5f},{.058f,.0400f,.0085f,0,0,.8f},{.080f,.0760f,.0060f,0,0,1},{.105f,.1010f,.0050f,0,0,1,.1f},{.146f,.1130f,.0040f,0,0,1,.25f}},4,32,Iron,forged,sink);
 part(f,{{.1455f,.1130f,.0040f,0,0,1,.7f},{.168f,.1170f,.0004f,0,0,1,1}},32,Steel,steel,sink);
}
void sword(bool wood){
 const int metal=wood?Wood+dye:Steel+dye,trim=wood?Wood+2*dye:Brass+2*dye;
 // Two flats, a fuller between them and an edge on both sides.
 auto fuller=[&](V q){const float k=wood?0:sm(.17f,.21f,q.z)*sm(.66f,.56f,q.z),u=q.x/.0125f;return V{q.x,q.y*(1-.72f*k*sm(1.f,.45f,ab(u))),q.z};};
 const float t=wood?1.5f:1;
 part(plain,{{.150f,.0400f,.0092f*t,0,0,-1,.1f},{.300f,.0385f,.0086f*t,0,0,-1,.15f},{.480f,.0362f,.0080f*t,0,0,-1,.2f},{.640f,.0335f,.0073f*t,0,0,-1,.2f},{.745f,.0292f,.0064f*t,0,0,-1,.3f},{.805f,.0190f,.0050f*t,0,0,-1,.5f},{.840f,.0080f,.0030f*t,0,0,-1,.8f},{.855f,.0006f,.0006f,0,0,-1,1}},32,metal,steel,fuller);
 // A guard that lifts at both ends, in the plane of the blade.
 auto lift=[](V q){return V{q.z,q.x,.147f+q.y+1.55f*q.z*q.z};};
 smooth(plain,{{-.146f,.0010f,.0010f},{-.142f,.0110f,.0110f,0,0,0,.4f},{-.128f,.0125f,.0125f,0,0,0,.3f},{-.108f,.0092f,.0088f},{-.050f,.0130f,.0112f,0,0,.4f},{0,.0235f,.0165f,0,0,.5f},{.050f,.0130f,.0112f,0,0,.4f},{.108f,.0092f,.0088f},{.128f,.0125f,.0125f,0,0,0,.3f},{.142f,.0110f,.0110f,0,0,0,.4f},{.146f,.0010f,.0010f}},3,24,trim,brass,lift);
 smooth(plain,{{-.125f,.0195f,.0165f},{-.06f,.0222f,.0190f},{0,.0232f,.0200f},{.07f,.0215f,.0185f},{.134f,.0195f,.0165f}},4,24,Leather,rgb(0x3a2430));
 const float spots[]={-.122f,.131f};for(float z:spots)part(plain,{{z-.005f,.0195f,.0165f},{z-.003f,.0225f,.0195f,0,0,0,.5f},{z+.003f,.0225f,.0195f,0,0,0,.5f},{z+.005f,.0195f,.0165f}},24,trim,brass);
 smooth(plain,{{-.182f,.0004f,.0004f,0,0,0,.4f},{-.181f,.0100f,.0090f,0,0,0,.4f},{-.174f,.0220f,.0190f,0,0,0,.3f},{-.158f,.0325f,.0260f,0,0,0,.2f},{-.142f,.0270f,.0220f},{-.128f,.0165f,.0145f}},4,24,trim,brass);
 for(int k=-1;k<=1;k+=2){
  part(along({0,.013f*k,.147f},{0,.030f*k,.147f},{1,0,0}),{{0,.0150f,.0150f},{.0055f,.0150f,.0150f,0,0,0,.4f},{.0065f,.0130f,.0130f,0,0,0,.5f}},20,trim,brass);
  if(!wood)ball({0,.0185f*k,.147f},{.0118f,.0062f,.0118f},Glass,rgb(0x1fb5ae),16);
 }
}
// Made for two hands: a long blade, a straight cross and a grip with room for
// both, waisted by a ring in the middle.
void longsword(){
 const int metal=Steel+dye,trim=Brass+2*dye;
 auto fuller=[&](V q){const float k=sm(.17f,.22f,q.z)*sm(.80f,.66f,q.z),u=q.x/.0115f;return V{q.x,q.y*(1-.74f*k*sm(1.f,.45f,ab(u))),q.z};};
 part(plain,{{.150f,.0330f,.0096f,0,0,-1,.1f},{.340f,.0315f,.0088f,0,0,-1,.15f},{.560f,.0292f,.0080f,0,0,-1,.2f},{.780f,.0262f,.0072f,0,0,-1,.2f},{.960f,.0226f,.0062f,0,0,-1,.3f},{1.060f,.0160f,.0050f,0,0,-1,.5f},{1.115f,.0076f,.0030f,0,0,-1,.8f},{1.140f,.0006f,.0006f,0,0,-1,1}},32,metal,steel,fuller);
 // The cross reaches wide in the plane of the blade and swells into a bead at
 // each end.
 auto lay=[](V q){return V{q.z,q.x,.147f+q.y};};
 smooth(plain,{{-.176f,.0008f,.0008f},{-.173f,.0100f,.0100f,0,0,0,.4f},{-.160f,.0132f,.0132f,0,0,0,.3f},{-.146f,.0088f,.0086f},{-.070f,.0088f,.0092f,0,0,.4f},{0,.0215f,.0150f,0,0,.5f},{.070f,.0088f,.0092f,0,0,.4f},{.146f,.0088f,.0086f},{.160f,.0132f,.0132f,0,0,0,.3f},{.173f,.0100f,.0100f,0,0,0,.4f},{.176f,.0008f,.0008f}},3,24,trim,brass,lay);
 smooth(plain,{{-.232f,.0165f,.0142f},{-.150f,.0190f,.0162f},{-.070f,.0208f,.0180f},{.040f,.0218f,.0188f},{.134f,.0192f,.0164f}},4,24,Leather,rgb(0x27303f));
 const float rings[]={-.229f,-.060f,.131f};for(float z:rings)part(plain,{{z-.006f,.0190f,.0160f},{z-.004f,.0232f,.0202f,0,0,0,.5f},{z+.004f,.0232f,.0202f,0,0,0,.5f},{z+.006f,.0190f,.0160f}},24,trim,brass);
 // A wheel for a pommel, with a boss on both faces.
 part(along({0,-.0155f,-.266f},{0,.0155f,-.266f},{1,0,0}),{{0,.0004f,.0004f},{.0002f,.0250f,.0250f,0,0,0,.2f},{.0055f,.0365f,.0365f,0,0,0,.4f},{.0255f,.0365f,.0365f,0,0,0,.4f},{.0308f,.0250f,.0250f,0,0,0,.2f},{.0310f,.0004f,.0004f}},32,trim,brass);
 for(int k=-1;k<=1;k+=2)ball({0,.0165f*k,-.266f},{.0150f,.0058f,.0150f},Glass,rgb(0xa8322b),16);
}
void bucket(){
 // A pail of galvanised steel: wall, rolled lip and pressed ribs, and the
 // inside of it too.
 part(plain,{{-.103f,.0004f,.0004f},{-.103f,.0800f,.0800f},{-.108f,.0815f,.0815f,0,0,0,.3f},{-.108f,.0850f,.0850f,0,0,0,.3f},{-.094f,.0858f,.0858f},
  {-.092f,.0835f,.0835f},{-.052f,.0880f,.0880f},{-.049f,.0905f,.0905f,0,0,0,.3f},{-.041f,.0912f,.0912f,0,0,0,.3f},{-.038f,.0895f,.0895f},
  {.060f,.1000f,.1000f},{.063f,.1025f,.1025f,0,0,0,.3f},{.071f,.1032f,.1032f,0,0,0,.3f},{.074f,.1012f,.1012f},{.106f,.1045f,.1045f}},48,Zinc,rgb(0xa3afb5));
 smooth(plain,{{.104f,.1040f,.1040f},{.105f,.1092f,.1092f,0,0,0,.4f},{.111f,.1108f,.1108f,0,0,0,.6f},{.117f,.1078f,.1078f,0,0,0,.6f},{.117f,.1040f,.1040f,0,0,0,.4f},{.112f,.1022f,.1022f}},3,48,Zinc,rgb(0xb2bec4));
 part(plain,{{.112f,.1022f,.1022f,0,0,0,0,.9f},{.03f,.0945f,.0945f,0,0,0,0,.55f},{-.096f,.0815f,.0815f,0,0,0,0,.25f},{-.0962f,.0004f,.0004f,0,0,0,0,.22f}},48,Zinc,rgb(0x8f9ba2));
 // Ears, and a bail of thick wire with a turned wooden hold.
 for(int k=-1;k<=1;k+=2){
  part(along({0,.0985f*k,.070f},{0,.1085f*k,.070f},{0,0,1}),{{0,.024f,.018f,.006f},{.0065f,.024f,.018f,.006f,0,0,.2f},{.008f,.021f,.015f,.006f,0,0,.4f}},20,Zinc,rgb(0x98a4ab));
  pin({0,.104f*k,.074f},{0,.1175f*k,.074f},.0062f,.0062f,Steel,steel*.9f,12,.4f);
 }
 auto bail=[](V q){const float a=PI*q.z,r=.113f+q.x;return V{q.y+.028f*sin1(a),-r*cos1(a),.074f+(.148f+q.x)*sin1(a)};};
 Ring wire[25];const int n=fine?24:12;for(int i=0;i<=n;i++)wire[i]={float(i)/n,.0036f,.0036f,0,0,0,.2f};
 loft(plain,wire,n+1,12,Steel,steel*.85f,bail);
 smooth(plain,{{.385f,.0040f,.0040f},{.388f,.0105f,.0105f},{.44f,.0130f,.0130f},{.50f,.0138f,.0138f},{.56f,.0130f,.0130f},{.612f,.0105f,.0105f},{.615f,.0040f,.0040f}},4,20,Wood,hickory,bail);
}
void water(){part(plain,{{0,1,1,0,0,0,0},{.0004f,.5f,.5f},{.0008f,.0004f,.0004f}},48,Liquid+dye,rgb(0x2c8fa6));}
// x is up and y is the side the bolt sits on. The muzzle lies along z.
void rifle(){
 const V green=rgb(0x4a5240),shell=rgb(0x3a4148);
 // Receiver with a rail on top and a port on the right.
 part(plain,{{-.115f,.030f,.020f,0,0,1,.3f},{-.112f,.034f,.024f,0,0,1},{.060f,.036f,.025f,0,0,1},{.205f,.036f,.025f,0,0,1},{.209f,.033f,.022f,0,0,1,.3f}},32,Coat,shell);
 box({.004f,.0245f,.055f},{.004f,.0245f,.150f},{1,0,0},.013f,.0016f,Iron,black);
 for(int i=0;i<21;i++){const float z=-.092f+i*.0275f;box({.041f,0,z},{.041f,0,z+.0175f},{0,1,0},.0125f,.0055f,Coat,gun,.15f);}
 box({.0355f,0,-.10f},{.0355f,0,.485f},{0,1,0},.0095f,.0045f,Coat,gun);
 // Free-floating handguard with cooling slots, then the barrel.
 part(plain,{{.209f,.0290f,.0260f,0,0,.55f},{.212f,.0330f,.0300f,0,0,.55f,.2f},{.592f,.0310f,.0280f,0,0,.55f},{.597f,.0275f,.0245f,0,0,.55f,.4f},{.597f,.0140f,.0140f,0,0,0,0,.3f}},32,Polymer,green);
 for(int k=-1;k<=1;k+=2)for(int i=0;i<6;i++){
  const float z=.262f+i*.052f;box({.006f,.0287f*k,z},{.006f,.0287f*k,z+.034f},{1,0,0},.0062f,.0016f,Iron,black);
  box({-.0318f,.010f*k,z},{-.0318f,.010f*k,z+.034f},{0,1,0},.0050f,.0014f,Iron,black);
 }
 part(plain,{{.590f,.0150f,.0150f},{.700f,.0140f,.0140f},{.702f,.0128f,.0128f},{1.120f,.0112f,.0112f,0,0,0,.05f},{1.122f,.0135f,.0135f,0,0,0,.2f},{1.140f,.0135f,.0135f,0,0,0,.2f}},24,Coat,gun);
 // Fluted barrel steel shows behind the brake.
 part(plain,{{1.138f,.0150f,.0150f,0,0,0,.3f},{1.142f,.0190f,.0190f},{1.262f,.0185f,.0185f},{1.268f,.0160f,.0160f,0,0,0,.5f},{1.268f,.0085f,.0085f,0,0,0,0,.4f},{1.200f,.0080f,.0080f,0,0,0,0,.05f}},24,Coat,gun*1.15f);
 for(int i=0;i<4;i++)for(int k=-1;k<=1;k+=2)box({.003f,.0180f*k,1.160f+i*.024f},{.003f,.0180f*k,1.173f+i*.024f},{1,0,0},.0095f,.0018f,Iron,black);
 // Stock: a skeleton of two struts, cheek rest and butt pad.
 part(plain,{{-.375f,.0480f,.0190f,-.020f,0,.9f},{-.371f,.0520f,.0215f,-.020f,0,.9f},{-.330f,.0490f,.0200f,-.018f,0,.9f},{-.240f,.0310f,.0180f,-.004f,0,.9f},{-.150f,.0265f,.0180f,0,0,.9f},{-.112f,.0285f,.0190f,0,0,.9f}},32,Polymer,green);
 part(plain,{{-.396f,.0440f,.0170f,-.020f,0,.8f},{-.392f,.0500f,.0205f,-.020f,0,.8f},{-.376f,.0510f,.0210f,-.020f,0,.8f}},32,Polymer,black);
 smooth({{.030f,0,0},{1,0,0},{0,1,0},{0,0,1}},{{-.345f,.0060f,.0100f,0,0,.5f},{-.325f,.0150f,.0190f,0,0,.5f},{-.240f,.0165f,.0190f,0,0,.5f},{-.215f,.0060f,.0110f,0,0,.5f}},3,24,Polymer,black);
 // Grip, guard, trigger and magazine.
 const Frame g=along({-.030f,0,.018f},{-.146f,0,-.022f},{0,0,1});
 smooth(g,{{0,.0265f,.0175f,0,0,.6f},{.030f,.0225f,.0175f,0,0,.5f},{.070f,.0225f,.0180f,0,0,.5f},{.104f,.0240f,.0185f,0,0,.6f},{.116f,.0230f,.0175f,0,0,.6f},{.1162f,.0004f,.0004f}},3,24,Polymer,black);
 auto ring=[](V q){const float a=PI*q.z;return V{-.034f-(.030f+q.x)*sin1(a),q.y,.067f-(.036f+q.x)*cos1(a)};};
 Ring wire[13];for(int i=0;i<=12;i++)wire[i]={i/12.f,.0020f,.0062f,0,0,.8f};
 loft(plain,wire,13,12,Coat,gun,ring);
 smooth(along({-.032f,0,.055f},{-.060f,0,.062f},{0,0,1}),{{0,.0045f,.0034f},{.012f,.0035f,.0034f,-.003f},{.028f,.0024f,.0030f,.002f}},3,12,Steel,steel*.8f);
 part(along({-.030f,0,.142f},{-.128f,0,.158f},{0,0,1}),{{0,.0270f,.0145f,0,0,1},{.090f,.0270f,.0145f,0,0,1},{.092f,.0300f,.0170f,0,0,1,.3f},{.101f,.0300f,.0170f,0,0,1,.3f},{.103f,.0004f,.0004f,0,0,1}},24,Polymer,gun);
 // The scope: bell, tube, turrets, two rings, and glass at both ends.
 const Frame s={{.0915f,0,0},{1,0,0},{0,1,0},{0,0,1}};
 part(s,{{-.056f,.0190f,.0190f,0,0,0,0,.35f},{-.060f,.0205f,.0205f,0,0,0,.2f},{-.062f,.0232f,.0232f,0,0,0,.4f},{-.046f,.0240f,.0240f,0,0,0,.1f},{-.012f,.0232f,.0232f},{.012f,.0165f,.0165f},{.175f,.0165f,.0165f},{.215f,.0255f,.0255f},{.288f,.0262f,.0262f},{.291f,.0245f,.0245f,0,0,0,.4f},{.291f,.0225f,.0225f},{.280f,.0215f,.0215f,0,0,0,0,.35f}},32,Coat,gun);
 for(int i=0;i<5;i++)part(s,{{-.043f+i*.006f,.0238f,.0238f},{-.042f+i*.006f,.0249f,.0249f,0,0,0,.2f},{-.040f+i*.006f,.0249f,.0249f,0,0,0,.2f},{-.039f+i*.006f,.0238f,.0238f}},32,Polymer,black);
 part(s,{{-.0572f,.0196f,.0196f},{-.0580f,.0100f,.0100f},{-.0583f,.0003f,.0003f}},32,Glass,rgb(0x1d6e78));
 part(s,{{.2800f,.0220f,.0220f},{.2830f,.0110f,.0110f},{.2838f,.0003f,.0003f}},32,Glass,rgb(0x5a3a8c));
 const float spots[]={.030f,.142f};for(float z:spots){
  part(s,{{z,.0165f,.0165f},{z+.001f,.0215f,.0215f,0,0,.3f,.2f},{z+.023f,.0215f,.0215f,0,0,.3f,.2f},{z+.024f,.0165f,.0165f}},24,Coat,gun);
  box({.046f,0,z+.003f},{.078f,0,z+.003f},{0,1,0},.0125f,.0100f,Coat,gun);
  pin({.066f,.010f,z+.012f},{.066f,.0215f,z+.012f},.0048f,.0048f,Steel,steel*.7f,12,.3f);
 }
 pin({.104f,0,.092f},{.131f,0,.092f},.0135f,.0128f,Coat,gun,24,.2f);
 pin({.0915f,-.012f,.092f},{.0915f,-.040f,.092f},.0130f,.0124f,Coat,gun,24,.2f);
 part({{.128f,0,.092f},{0,1,0},{0,0,1},{1,0,0}},{{0,.0128f,.0128f},{.0008f,.0134f,.0134f,0,0,0,.6f},{.003f,.0134f,.0134f,0,0,0,.6f},{.0036f,.0004f,.0004f}},24,Brass,brass);
}
// The bolt with its handle. It slides back and turns with the hand.
void bolt(){
 part(plain,{{-.058f,.0004f,.0004f},{-.058f,.0080f,.0080f,0,0,0,.6f},{-.055f,.0098f,.0098f,0,0,0,.5f},{.045f,.0098f,.0098f,0,0,0,.4f},{.046f,.0070f,.0070f}},20,Steel,steel);
}
// A field instrument. z runs from the pistol grip to the emitter, one unit
// long, so the widths are those of a unit of half a metre.
void laser(){
 const V shell=rgb(0xcfd5d8),core=rgb(0x2a323b);const int lit=Glow+dye;
 smooth(plain,{{-.150f,.0300f,.0320f,0,0,.5f},{-.140f,.0520f,.0540f,0,0,.5f},{-.060f,.0620f,.0600f,0,0,.5f},{.080f,.0640f,.0620f,0,0,.5f},{.170f,.0560f,.0560f,0,0,.4f}},4,32,Coat,shell);
 part(plain,{{.170f,.0500f,.0500f},{.176f,.0600f,.0600f,0,0,0,.2f},{.196f,.0610f,.0610f,0,0,0,.2f},{.202f,.0540f,.0540f},{.236f,.0540f,.0540f},{.242f,.0600f,.0600f,0,0,0,.2f},{.262f,.0590f,.0590f,0,0,0,.2f},{.268f,.0440f,.0440f}},32,Coat,core);
 part(plain,{{.202f,.0565f,.0565f},{.236f,.0565f,.0565f}},32,lit,shell);
 // A glass column between four rails, ringed by coils.
 part(plain,{{.262f,.0270f,.0270f},{.800f,.0230f,.0230f}},24,lit,shell);
 for(int j=0;j<6;j++){const float z=.300f+.084f*j,r=.0500f-.0022f*j;part(plain,{{z,r-.008f,r-.008f},{z+.004f,r,r,0,0,0,.4f},{z+.026f,r,r,0,0,0,.4f},{z+.030f,r-.008f,r-.008f}},32,j%2?Coat:Brass,j%2?core:brass);}
 for(int k=0;k<4;k++){const float a=PI*.25f+k*PI*.5f;const V side={cos1(a),sin1(a),0};box(side*.0545f+V{0,0,.240f},side*.0430f+V{0,0,.850f},side,.0060f,.0085f,Coat,shell);}
 part(plain,{{.800f,.0380f,.0380f},{.806f,.0500f,.0500f,0,0,0,.2f},{.880f,.0470f,.0470f},{.960f,.0330f,.0330f,0,0,0,.2f},{.990f,.0290f,.0290f,0,0,0,.5f},{1.f,.0250f,.0250f,0,0,0,.6f},{.996f,.0205f,.0205f},{.960f,.0190f,.0190f,0,0,0,0,.4f}},32,Coat,core);
 part(plain,{{.885f,.0480f,.0480f},{.900f,.0450f,.0450f}},32,lit,shell);
 part(plain,{{.970f,.0200f,.0200f},{.984f,.0120f,.0120f},{.988f,.0004f,.0004f}},24,lit,shell);
 // A dial and its needle on the back, towards the eye.
 part({{0,0,-.148f},{0,1,0},{1,0,0},{0,0,-1}},{{-.004f,.0340f,.0340f},{.004f,.0330f,.0330f,0,0,0,.4f},{.006f,.0290f,.0290f,0,0,0,.4f},{.003f,.0270f,.0270f}},32,Brass,brass);
 part({{0,0,-.1535f},{0,1,0},{1,0,0},{0,0,-1}},{{0,.0275f,.0275f},{.002f,.0140f,.0140f},{.0025f,.0004f,.0004f}},24,lit,shell);
}
void sling(){
 // A forked branch: the bark is gone, the hold is bound.
 smooth(plain,{{-.112f,.0004f,.0004f,0,0,0,.3f},{-.110f,.0170f,.0160f,0,0,0,.3f},{-.09f,.0225f,.0210f},{-.02f,.0215f,.0205f},{.07f,.0205f,.0195f},{.15f,.0235f,.0205f},{.19f,.0290f,.0190f},{.205f,.0180f,.0120f}},4,24,Wood,hickory);
 for(int k=-1;k<=1;k+=2){
  auto arm=[&](V q){const float t=q.z;return V{q.y,k*(.006f+.083f*sm(0,.75f,t)+q.x),.165f+.148f*t+.012f*sin1(PI*t)-.35f*q.x*(1-t)};};
  smooth(plain,{{0,.0175f,.0170f},{.25f,.0165f,.0160f},{.55f,.0145f,.0140f},{.80f,.0138f,.0132f},{.97f,.0148f,.0140f,0,0,0,.2f},{1.f,.0100f,.0095f,0,0,0,.4f},{1.002f,.0003f,.0003f}},4,20,Wood,hickory,arm);
  part(plain,{{.76f,.0140f,.0135f},{.775f,.0168f,.0162f},{.90f,.0168f,.0162f},{.915f,.0140f,.0135f}},20,Cord,rgb(0x2f9f97),arm);
 }
 part(plain,{{-.078f,.0225f,.0210f},{-.075f,.0258f,.0242f},{.066f,.0250f,.0236f},{.069f,.0215f,.0205f}},24,Leather,hide);
}
// `head` is half a metre up at a scale of one.
void torch(){
 smooth(plain,{{-.166f,.0004f,.0004f},{-.165f,.0190f,.0190f,0,0,0,.2f},{-.150f,.0245f,.0245f},{-.05f,.0225f,.0225f},{.10f,.0225f,.0225f},{.26f,.0240f,.0240f},{.40f,.0270f,.0270f}},4,24,Wood,walnut);
 part(plain,{{-.074f,.0235f,.0235f},{-.071f,.0262f,.0262f},{.078f,.0262f,.0262f},{.081f,.0235f,.0235f}},24,Leather,hide);
 const float spots[]={.300f,.372f};for(float z:spots)part(plain,{{z,.0245f,.0245f,0,0,0,.3f},{z+.003f,.0300f,.0300f,0,0,0,.2f},{z+.022f,.0310f,.0310f,0,0,0,.2f},{z+.025f,.0260f,.0260f,0,0,0,.4f}},24,Brass,brass);
 // Pitch-soaked cloth in an iron cage.
 smooth(plain,{{.385f,.0290f,.0290f},{.410f,.0420f,.0420f},{.455f,.0470f,.0470f},{.500f,.0440f,.0440f},{.530f,.0300f,.0300f,0,0,0,.5f},{.540f,.0004f,.0004f,0,0,0,.6f}},4,24,Cord,rgb(0x3a2417));
 for(int i=0;i<7;i++){
  const float a=TAU*i/7;auto rib=[&](V q){const float t=(q.z-.375f)/.165f,r=.030f+.030f*sm(0,.55f,t)-.004f*t;return V{(r+q.x)*cos1(a)-q.y*sin1(a),(r+q.x)*sin1(a)+q.y*cos1(a),q.z};};
  smooth(plain,{{.375f,.0034f,.0050f},{.43f,.0034f,.0050f},{.50f,.0032f,.0046f},{.532f,.0028f,.0040f,0,0,0,.2f},{.545f,.0006f,.0010f,0,0,0,.4f}},3,10,Iron,forged,rib);
 }
 part(plain,{{.462f,.0520f,.0520f},{.463f,.0572f,.0572f,0,0,0,.2f},{.472f,.0576f,.0576f,0,0,0,.2f},{.473f,.0525f,.0525f}},32,Iron,forged);
}
// x along the cut towards the toe, z away from the teeth.
void saw(){
 const Frame f={{0,0,0},{0,1,0},{0,0,1},{1,0,0}};
 part(f,{{-.312f,.0011f,.0580f,0,.0720f,1,.2f},{-.100f,.0011f,.0480f,0,.0615f,1,.2f},{.312f,.0010f,.0290f,0,.0420f,1,.2f},{.322f,.0010f,.0200f,0,.0360f,1,.3f},{.3222f,.0003f,.0003f,0,.0360f,1}},24,Steel,steel);
 // Teeth, each set a little to its own side.
 const int teeth=fine?56:28;const float step=.63f/teeth;
 for(int i=0;i<teeth;i++){
  const float x=-.31f+step*i,s=i%2?.0016f:-.0016f;
  if(used+6>room||corners+12>faceRoom)break;
  const V col=mix(steel,rgb(0xffffff),.25f),q[]={{x,-s*.4f,.0145f},{x+step,-s*.4f,.0145f},{x+step*.72f,s,0}};
  for(int side=-1;side<=1;side+=2){
   for(const V &v:q){out[used]={v+V{0,side*.0004f,0},1,{0,float(side),0},float(Steel),col,1,{v.y,v.z,v.x},float(parts)};faces[corners++]=used++;}
  }
 }
 parts++;
 // Back of folded brass.
 part(along({-.312f,0,.1295f},{.318f,0,.0705f},{0,1,0}),{{0,.0035f,.0050f,0,0,.8f,.3f},{.002f,.0046f,.0062f,0,0,.8f,.1f},{.630f,.0040f,.0052f,0,0,.8f,.1f},{.632f,.0030f,.0040f,0,0,.8f,.3f}},20,Brass,brass*.94f);
 // A closed beech handle: one ring of wood with horns, the hand goes through.
 auto loop=[](V q){
  const float a=TAU*q.z,c=cos1(a),s=sin1(a);
  const float w=.058f+.010f*c,h=.076f+.006f*sin1(2*a+.6f);
  return V{-.366f+(w+q.x)*c-.020f*s,q.y,.084f+(h+q.x)*s};
 };
 Ring r[33];const int n=fine?32:16;for(int i=0;i<=n;i++){const float t=float(i)/n,a=TAU*t;r[i]={t,.0165f+.0060f*mx(0,cos1(a))+.0030f*sin1(3*a),.0128f,0,0,.35f,.10f+.1f*sin1(2*a)};}
 loft(plain,r,n+1,20,Wood,rgb(0xb06a35),loop);
 for(int k=0;k<2;k++)for(int s=-1;s<=1;s+=2)pin({-.306f,.010f*s,.052f+.060f*k},{-.306f,.0150f*s,.052f+.060f*k},.0078f,.0072f,Brass,brass,16,.5f);
 smooth(along({-.330f,0,.146f},{-.392f,0,.176f},{0,1,0}),{{0,.0110f,.0140f},{.030f,.0115f,.0130f},{.056f,.0090f,.0095f},{.066f,.0006f,.0006f}},3,16,Wood,rgb(0xb06a35));
}
// The body lies along x. Its sole looks up the shaft, away from the hand.
void planer(){
 const V beech=rgb(0xbd8142);
 part({{0,0,.126f},{0,1,0},{0,0,1},{1,0,0}},{{-.112f,.0004f,.0004f},{-.112f,.0300f,.0260f,0,0,1,.3f},{-.108f,.0330f,.0290f,0,0,1},{.226f,.0330f,.0290f,0,0,1},{.230f,.0300f,.0260f,0,0,1,.3f},{.230f,.0004f,.0004f}},32,Wood,beech);
 part({{0,0,.158f},{0,1,0},{0,0,1},{1,0,0}},{{-.113f,.0320f,.0035f,0,0,1,.4f},{-.110f,.0335f,.0045f,0,0,1,.3f},{.228f,.0335f,.0045f,0,0,1,.3f},{.231f,.0320f,.0035f,0,0,1,.5f}},24,Steel,steel*.85f);
 box({.082f,0,.134f},{.022f,0,.036f},{0,1,0},.0235f,.0022f,Steel,steel,.4f);
 box({.072f,0,.114f},{.030f,0,.048f},{0,1,0},.0200f,.0062f,Iron,forged);
 pin({.054f,0,.072f},{.068f,0,.064f},.0110f,.0100f,Brass,brass,20,.4f);
 pin({.186f,0,.099f},{.186f,0,.086f},.0120f,.0100f,Wood,walnut);ball({.186f,0,.073f},{.0185f,.0185f,.0175f},Wood,walnut,24);
 // The tote is the grip itself.
 smooth(plain,{{-.092f,.0004f,.0004f},{-.090f,.0200f,.0140f,.012f},{-.06f,.0225f,.0165f,.004f},{0,.0225f,.0180f},{.05f,.0225f,.0170f,-.003f},{.102f,.0290f,.0165f,.002f}},4,24,Wood,walnut);
}
void adze(){
 smooth(plain,{{-.098f,.0004f,.0004f},{-.096f,.0200f,.0185f,0,0,0,.2f},{-.080f,.0265f,.0240f},{-.03f,.0240f,.0225f},{.06f,.0235f,.0220f},{.18f,.0215f,.0195f},{.30f,.0240f,.0200f},{.362f,.0250f,.0205f},{.366f,.0220f,.0175f},{.3662f,.0004f,.0004f}},4,24,Wood,hickory);
 wrap(-.068f,.085f,.0262f,.0246f);
 const Frame f={{0,0,.340f},{0,1,0},{0,0,1},{1,0,0}};
 auto drop=[](V q){const float t=mx(0,q.z)/.15f;return V{q.x,q.y-.064f*t*t,q.z};};
 smooth(f,{{-.060f,.0004f,.0004f},{-.0598f,.0165f,.0165f,0,0,.8f,.5f},{-.054f,.0195f,.0195f,0,0,.8f,.3f},{-.028f,.0230f,.0215f,0,0,.7f},{0,.0305f,.0260f,0,0,.6f},{.030f,.0260f,.0190f,0,0,.7f},{.065f,.0420f,.0105f,0,0,.9f},{.100f,.0680f,.0065f,0,0,1,.1f},{.126f,.0790f,.0048f,0,0,1,.3f}},4,32,Iron,forged,drop);
 part(f,{{.1255f,.0790f,.0048f,0,0,1,.6f},{.150f,.0840f,.0004f,0,0,1,1}},32,Steel,steel,drop);
}
// A beam that holds loose things. z runs from the grip to the tips of three
// brass prongs, one unit long. The stone they hold in the air is its own model,
// so that it can turn.
void lodestone(){
 const int lit=Glow+dye;
 smooth(plain,{{-.200f,.0004f,.0004f},{-.196f,.0330f,.0360f,0,0,.2f,.3f},{-.150f,.0520f,.0560f,0,0,.2f},{-.040f,.0580f,.0600f,0,0,.2f},{.090f,.0520f,.0540f},{.200f,.0480f,.0480f},{.260f,.0440f,.0440f}},5,32,Wood,walnut);
 // Collars, and the copper that is wound between them.
 const float collars[]={-.158f,.070f,.236f};for(float z:collars)part(plain,{{z,.0520f,.0550f},{z+.004f,.0600f,.0630f,0,0,0,.4f},{z+.022f,.0600f,.0630f,0,0,0,.3f},{z+.026f,.0520f,.0550f}},32,Brass,brass);
 for(int j=0;j<9;j++){const float z=.104f+.0140f*j;part(plain,{{z,.0500f,.0500f},{z+.003f,.0570f,.0570f,0,0,0,.4f},{z+.010f,.0570f,.0570f,0,0,0,.4f},{z+.013f,.0500f,.0500f}},28,Brass,rgb(0xc06a35));}
 // The hub, with a lit throat that looks at the stone.
 part(plain,{{.256f,.0480f,.0480f},{.268f,.0680f,.0680f,0,0,0,.3f},{.310f,.0720f,.0720f,0,0,0,.2f},{.348f,.0580f,.0580f,0,0,0,.4f},{.352f,.0400f,.0400f},{.330f,.0300f,.0300f},{.329f,.0004f,.0004f}},32,Brass,brass*.92f);
 part(plain,{{.334f,.0290f,.0290f},{.344f,.0160f,.0160f},{.346f,.0004f,.0004f}},24,lit,brass);
 part(plain,{{.284f,.0732f,.0732f},{.294f,.0732f,.0732f}},32,lit,brass);
 // Prongs that swell out round the stone and close in again.
 for(int k=0;k<3;k++){
  const float a=TAU*k/3+PI*.5f;
  auto bend=[&](V q){const float t=sat((q.z-.290f)/.710f),r=.056f+.112f*sin1(PI*mn(1,t*.94f))-.012f*t+q.x;return V{r*cos1(a)-q.y*sin1(a),r*sin1(a)+q.y*cos1(a),q.z};};
  smooth(plain,{{.290f,.0170f,.0200f},{.400f,.0160f,.0180f},{.560f,.0140f,.0170f,0,0,.3f},{.720f,.0125f,.0150f,0,0,.3f,.2f},{.880f,.0100f,.0120f,0,0,.2f,.4f},{.985f,.0060f,.0070f,0,0,0,.6f},{1.f,.0004f,.0004f,0,0,0,.6f}},5,16,Brass,brass,bend);
  part(plain,{{.560f,.0150f,.0180f},{.566f,.0185f,.0210f,0,0,0,.4f},{.590f,.0180f,.0205f,0,0,0,.4f},{.596f,.0145f,.0175f}},16,Iron,forged,bend);
 }
 // A strap keeps it on the wrist.
 pin({-.052f,0,-.120f},{-.078f,0,-.120f},.0090f,.0085f,Brass,brass,14,.4f);
}
// A rough black crystal with a band of light round its middle.
void lode(){
 part(plain,{{-1.f,.0010f,.0010f,0,0,-1},{-.62f,.40f,.34f,.03f,0,-1,.2f},{-.12f,.66f,.60f,0,.02f,-1,.1f},{.30f,.60f,.62f,-.02f,0,-1,.2f},{.70f,.30f,.34f,.02f,.03f,-1,.3f},{1.f,.0010f,.0010f,0,0,-1}},12,Iron,rgb(0x2c3440));
 part(plain,{{-.050f,.60f,.56f},{-.045f,.86f,.86f,0,0,0,.4f},{.045f,.86f,.86f,0,0,0,.4f},{.050f,.60f,.56f}},32,Glow+dye,steel);
}
// The grip and the reel. The blank above it bends, so angling.h draws it.
void fishingRod(){
 const V cork=rgb(0xd2a56c);
 smooth(plain,{{-.232f,.0004f,.0004f},{-.230f,.0130f,.0130f,0,0,0,.3f},{-.222f,.0175f,.0175f},{-.190f,.0165f,.0165f},{-.10f,.0145f,.0145f},{-.03f,.0155f,.0155f},{.05f,.0150f,.0150f},{.100f,.0135f,.0135f},{.135f,.0098f,.0098f},{.137f,.0004f,.0004f}},4,24,Cord,cork);
 part(plain,{{-.236f,.0004f,.0004f},{-.235f,.0150f,.0150f,0,0,0,.4f},{-.226f,.0185f,.0185f,0,0,0,.2f},{-.216f,.0185f,.0185f,0,0,0,.2f},{-.214f,.0160f,.0160f,0,0,0,.4f}},24,Brass,brass);
 // The seat that holds the reel, ahead of the hand.
 part(plain,{{.128f,.0105f,.0105f,0,0,0,.4f},{.130f,.0135f,.0135f,0,0,0,.2f},{.152f,.0135f,.0135f,0,0,0,.2f},{.154f,.0105f,.0105f,0,0,0,.4f}},24,Brass,brass);
 box({-.012f,0,.068f},{-.012f,0,.128f},{1,0,0},.0040f,.0090f,Brass,brass*.9f,.2f);
 box({-.014f,0,.098f},{-.040f,0,.098f},{0,1,0},.0070f,.0060f,Iron,gun);
 // A drum of line between two plates.
 pin({-.066f,-.0215f,.098f},{-.066f,-.0175f,.098f},.0330f,.0330f,Brass,brass,28,.3f);
 pin({-.066f,.0175f,.098f},{-.066f,.0215f,.098f},.0330f,.0330f,Brass,brass,28,.3f);
 pin({-.066f,-.0178f,.098f},{-.066f,.0178f,.098f},.0255f,.0255f,Cord,rgb(0xdfe9e6),24);
}
void build(int id,Point *to,int points,unsigned short *list,int most,bool close){
 out=to;faces=list;room=points;faceRoom=most;fine=close;used=corners=parts=0;
 switch(id){
  case Axe:axe(false);break;case CopperAxe:axe(true);break;case Pickaxe:pickaxe();break;case Fork:fork();break;case Staff:staff();break;
  case Hoe:hoe();break;case Sword:sword(false);break;case Practice:sword(true);break;case Bucket:bucket();break;case Water:water();break;
  case Rifle:rifle();break;case Bolt:bolt();break;case Laser:laser();break;case Sling:sling();break;case Torch:torch();break;
  case Saw:saw();break;case Plane:planer();break;case Adze:adze();break;case Longsword:longsword();break;case Lodestone:lodestone();break;case Lode:lode();break;case Rod:fishingRod();break;
 }
}
// The finer cut, for the graphics card. One model at a time.
Point finePoints[fineMost];unsigned short fineFaces[facesMost];int fineSize[2];
API(toolModel) int *toolModel(int id){
 build(id,finePoints,fineMost,fineFaces,facesMost,true);fineSize[0]=used;fineSize[1]=corners;return fineSize;
}
API(toolModels) int toolModels(){return Total;}
API(toolPoints) Point *toolPoints(){return finePoints;}
API(toolFaces) unsigned short *toolFaces(){return fineFaces;}
// The coarse cut stays here, made the first time a tool is seen.
constexpr int coarseMost=30000,coarseFaces=120000;
Point coarse[coarseMost];unsigned short coarseList[coarseFaces];
struct Cut {int from,points,face,corners;bool made;} cuts[Total];int coarseUsed,coarseCorners;
const Cut &cut(int id){
 Cut &c=cuts[id];
 if(!c.made){
  build(id,coarse+coarseUsed,coarseMost-coarseUsed,coarseList+coarseCorners,coarseFaces-coarseCorners,false);
  c={coarseUsed,used,coarseCorners,corners,true};coarseUsed+=used;coarseCorners+=corners;
 }
 return c;
}
API(toolCoarse) int *toolCoarse(int id){static int o[4];const Cut &c=cut(id);o[0]=c.points;o[1]=c.corners;o[2]=coarseUsed;o[3]=coarseCorners;return o;}
// What the card draws this frame, in the axes of the camera. `near` is set for
// the player's own view, `lens` narrows it when the view is magnified.
struct Pose {V x;float tool;V y;float near;V z;float lens;V at;float fade;V dyes[2];float spare[2];};
constexpr int posesMost=40;
Pose poses[posesMost];int posed,on; // 1 the tools, 2 the hands too
// The bones of the player's own hands, for the finer hands on the card.
struct Palm {float shown,lens,near,spare,bone[17*16];} palms[2];
API(toolPoses) Pose *toolPoses(){return poses;}
API(toolPalms) Palm *toolPalms(){return palms;}
API(toolPosed) int toolPosed(){return posed;}
API(toolChip) void toolChip(int what){on=what;}
void begin(){posed=0;palms[0].shown=palms[1].shown=0;}
bool open(){return on&&gpu&&!shadowPass&&!portrait::active&&!grove::bend&&!walkTrees::baking;}
bool openHand(){return on&2&&open();}
V sheenOf(const Point &a,V n,V p,V col){
 // A little of what the card does in full: bright metal catches the sun.
 const int m=int(a.matter)&15;
 if(m==Glow)return col*1.15f;
 float k=1;
 if(m==Steel||m==Brass||m==Iron||m==Zinc||m==Glass||m==Coat){
  V view=norm(eye-modelTile-p),half=norm(view+sun);float s=sat(dot(n,half));s*=s;s*=s;s*=s;s*=s;
  k=m==Iron||m==Coat?.92f+.30f*a.wear:.80f+.30f*sat(n.z*.5f+.5f);
  col=col*k+V{255,248,235}*(s*(m==Iron||m==Coat?.16f:.42f));
 }else if(m==Wood){
  const float g=sin1(a.own.x*310+sin1(a.own.z*17)*1.6f+a.part)*sin1(a.own.y*270+a.own.z*9);col=col*(1+.10f*g);
 }else if(m==Leather||m==Cord)col=col*(1+.09f*sin1(a.own.z*420+2*angleOf(a.own.y,a.own.x)));
 return col*(.45f+.55f*a.ao);
}
// Place a tool: the grip, the way of the edge and of the shaft.
void draw(int id,V at,V edge,V shaft,V one={255,255,255},V two={255,255,255},V scale={1,1,1}){
 V z=norm(shaft),x=norm(edge-z*dot(edge,z)),y=cross(z,x);x=x*scale.x;y=y*scale.y;z=z*scale.z;
 if(open()&&posed<posesMost){
  Pose &p=poses[posed++];const V o=modelCam(at);
  p={modelCam(at+x)-o,float(id),modelCam(at+y)-o,grove::inFront<=count?1.f:0.f,modelCam(at+z)-o,1,o,fade,{one,two},{}};
  return;
 }
 const Cut &c=cut(id);static Corner skin[8192];
 if(c.points>8192)return;
 const V nx=x*(1/dot(x,x)),ny=y*(1/dot(y,y)),nz=z*(1/dot(z,z));
 for(int i=0;i<c.points;i++){
  const Point &a=coarse[c.from+i];const V p=at+x*a.p.x+y*a.p.y+z*a.p.z,n=norm(nx*a.n.x+ny*a.n.y+nz*a.n.z);
  const int slot=int(a.matter)>>4;
  skin[i]=bead(p,sheen(n,sheenOf(a,n,p,slot?slot==1?one:two:a.col)),n);
 }
 const unsigned short *f=coarseList+c.face;
 for(int i=0;i<c.corners;i+=3)soft(skin[f[i]],skin[f[i+1]],skin[f[i+2]]);
}
}
