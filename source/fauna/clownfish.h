#pragma once
// Ocellaris clownfish, and the parts of any small reef fish: a skin with
// sharp bands, soft fins on rays, breast fins that row, a round eye, lips.
#include "dolphin.h"
namespace beasts {
// ---- Parts for small fish -----------------------------------------------
// A line round the body where one colour ends. x is its place on the back and
// belly, bow pushes it ahead on the flank, lean moves its upper end ahead.
struct ClownfishEdge {
 float x,bow=0,lean=0;
 float at(float h)const{return x+bow*(1-h*h)+lean*h;}
};
// The body in zones from tail to snout, parted by n edges with x rising. Paint
// gets the zone's number as Spot.u. Zones narrower than fine are rims, and go
// first with distance. step is the space between rows close by.
ONE_COPY void clownfishSkin(const Fish &f,const ClownfishEdge *e,int n,Dye paint,float fine=.05f,float step=.085f,int sides=14){
 const Beast &b=f.b;
 open(b.close?sides:b.near?sides*3/4:b.far?6:8);
 for(int z=0;z<=n;z++){
  const ClownfishEdge A=z?e[z-1]:ClownfishEdge{f.X[0]},B=z<n?e[z]:ClownfishEdge{f.X[f.n-1]};
  const float wide=B.at(0)-A.at(0),gap=mn(.3f,.003f/wide);const bool thin=wide<fine;
  const int m=b.near?2+(thin?0:int(wide/step*(b.close?1:.6f))):thin?!b.far:z==n&&crowdLOD<2?b.far?3:4:2;
  for(int r=0;r<m&&sleeve.n<ringsMost;r++){
   const float t=m>1?float(r)/(m-1):.5f;
   float v=b.near?mix(gap,1-gap,t):m>1?mix(.12f,.88f,t):.5f;
   if(!z)v=t;
   if(z==n)v=1-(1-t)*root(1-t)*(1-gap);
   for(int i=0;i<=sleeve.sides;i++){
    const float a=TAU*(i%sleeve.sides)/sleeve.sides,c=cos1(a),h=sin1(a);
    const V p=f.rest(mix(A.at(h),B.at(h),v),h,c<0?-1:1);
    sleeve.p[sleeve.n][i]=f.place(p);sleeve.at[sleeve.n][i]={float(z),p.x,p.y,p.z,c,h};
   }
   sleeve.n++;
  }
 }
 stitch(paint);
}
// A soft fin on rays. Its root runs from front to back. ray is where the
// middle rays point, across is square to it, to the front. The rays turn from
// fan0 at the front to fan1 at the back. len is their length at seven places.
// seat 1 or -1 lays the root on the back or belly, whatever front.z says.
// rim is where the border begins, 0 root to 1 edge. flow trails in the water.
struct ClownfishFan {
 V front,back,ray,across;float fan0,fan1,len[7];
 float thick=.008f,rim=.82f,seat=0,flow=.3f;
};
// Paint gets u from root to edge, side 1 in front to -1 behind, top 1 or -1
// for the two faces. sway moves the edge. j=-1 mirrors it.
ONE_COPY void clownfishFan(const Fish &f,const ClownfishFan &q,int j,Dye paint,float size=1,int rays=12,V sway=V{0,0,0}){
 static constexpr float seven[]={0,1/6.f,2/6.f,.5f,4/6.f,5/6.f,1};
 const Beast &b=f.b;
 const int cols=b.close?rays:b.near?rays*2/3:b.far?crowdLOD>1||rays<12?2:3:mx(4,rays/2),levels=b.near?4:b.far?2:3;
 const float near[]={0,q.rim-.012f,q.rim+.012f,1},mid[]={0,q.rim-.12f,1},far[]={0,1},*L=b.near?near:b.far?far:mid;
 auto way=[&](float t){const float a=mix(q.fan0,q.fan1,t);V d=q.ray*cos1(a)+q.across*sin1(a);d.y*=j;return d;};
 auto at=[&](float t,float u,float s){
  V p=mix(q.front,q.back,t);p.y*=j;
  if(q.seat)p.z=f.middle(p.x)+q.seat*.9f*(q.seat>0?f.above(p.x):f.below(p.x));
  return p+way(t)*(curve(q.len,seven,7,t)*size*s*u);
 };
 const V N=norm(cross(way(.5f),at(0,1,1)-at(1,1,1)));
 open(2*levels);
 for(int r=0;r<=cols;r++){
  const float t=1-float(r)/cols,s=b.near&&r%2?.975f:1;
  // Seen from far the two faces need more room between them.
  const float thick=q.thick*(b.near?1:b.far?3:1.8f);
  for(int i=0;i<=sleeve.sides;i++){
   const int e=i%(2*levels),l=e<levels?e:2*levels-1-e;const float u=L[l],face=e<levels?1:-1;
   const V p=at(t,u,s)+N*(face*thick*(1-(b.near?.85f:.6f)*u)),o=p+sway*(u*u);
   sleeve.p[r][i]=f.place(o+f.drag(p.x,q.flow*u*u));sleeve.at[r][i]={u,p.x,p.y,p.z,1-2*t,face};
  }
  sleeve.n++;
 }
 stitch([&](const Spot &s){const int r=int((1+s.side)*.5f*cols+.5f);return paint(s)*(b.near&&r%2?.88f:1);},b.near,b.near);
}
// Turns a breast fin for one moment of its stroke: broad while it pushes back,
// edge first on the way ahead. open is its middle angle from the flank.
void clownfishScull(ClownfishFan &q,float stroke,float open,float much,float drop=.25f){
 const float a=open+much*sin1(stroke),w=much*1.3f*cos1(stroke),c=cos1(a),s=sin1(a);
 q.ray=norm(V{-c,s,-drop});q.across=norm(V{s*sin1(w),c*sin1(w),cos1(w)});
}
// A round fish eye without lids, on the skin at x and top (as in Spot).
ONE_COPY void clownfishEye(const Fish &f,float x,float top,float r,V iris,V skin,float ahead=.30f,float pupil=.56f){
 const Beast &b=f.b;if(crowdLOD>1)return;
 const V ink=rgb(0x0d0b10),gold=mix(iris,rgb(0xfff0c0),.55f);
 for(int j=-1;j<=1;j+=2){
  FishFrame frame(f,x);
  const V out=norm(norm(axisX)*ahead+norm(axisY)*(j*root(1-ahead*ahead-.02f))+norm(axisZ)*.14f);
  const V side=norm(cross(axisZ,out)),up=cross(out,side);const V p=f.rest(x,top,j);
  const float k=b.k;const V c=pos(p.x,p.y,p.z)-out*(k*r*.62f);
  if(!b.near){oval(c+out*(k*r*.4f),{r*.6f,r*.6f,r*.6f},ink,b.far?3:5);continue;}
  // From the socket to the middle of the pupil.
  const float A[]={1.45f,1.17f,1.13f,1.02f,.99f,pupil+.09f,pupil+.05f,pupil};
  const V C[]={skin,skin*.8f,ink,ink,iris,iris,gold,ink};
  open(b.close?13:8);
  for(int i=0;i<8;i++){const float w=r*sin1(A[i]);ring(c+out*(k*r*cos1(A[i])*(i<2?1.06f:1)),side*k,up*k,w,w,w,{float(i),0,0,0,0,0});}
  // Light from above, as in wet glass.
  stitch([&](const Spot &s){const int i=int(s.u);return i>3&&i<7?C[i]*(1-.14f*s.top):C[i];},false);
  for(int g=0;g<(b.close?2:1);g++)
   oval(c+(out*.90f+up*(g?-.30f:.36f)+side*(g?-.22f:.20f))*(k*r),{r*(g?.09f:.18f),r*(g?.09f:.18f),r*(g?.09f:.18f)},rgb(g?0xb9cfe0:0xffffff),b.close?5:4);
 }
}
// Two lips round a small mouth in front. tip is their foremost place, w the
// half width, deep how far the corners lie behind, gape how far it is open.
ONE_COPY void clownfishLips(const Fish &f,V tip,float w,float deep,float r,float gape,V lip){
 const Beast &b=f.b;if(!b.near)return;
 FishFrame frame(f,tip.x-deep);
 oval(pos(tip.x-.45f*deep,0,tip.z-.5f*gape),{deep*.45f,w*.84f,r*.50f+gape*.55f},rgb(0x3a1414),6);
 for(int low=0;low<2;low++){
  constexpr int n=7;V p[n];float q[n];
  for(int i=0;i<n;i++){
   const float a=PI*(float(i)/(n-1)-.5f),c=cos1(a);
   p[i]=pos(tip.x-deep*(1-c)-low*(.12f*deep+.4f*gape),w*sin1(a),tip.z+(low?-1:1)*r*.80f*c+.006f*(1-c)-(low?gape*c:0));
   q[i]=r*(.45f+.55f*c);
  }
  hose(p,q,n,[&](const Spot&){return lip;},5);
 }
}
// ---- The clownfish ------------------------------------------------------
void draw35(const Call &a){
 Beast b=loose(a);
 const float grown=a.self.grown,young=1-grown,cow=a.self.male()?0:grown,live=1-sat(foldBody),calm=b.rest*live;
 static constexpr Station body[]={
  {-.460f,.004f,.010f,.070f,.070f},{-.40f,.004f,.032f,.082f,.080f},{-.30f,.006f,.060f,.112f,.106f},{-.18f,.006f,.098f,.180f,.162f},
  {-.04f,.004f,.138f,.250f,.214f},{.08f,.002f,.162f,.284f,.238f},{.18f,0,.170f,.284f,.240f},{.28f,-.006f,.162f,.252f,.216f},
  {.37f,-.014f,.138f,.194f,.168f},{.43f,-.022f,.114f,.150f,.132f},{.475f,-.030f,.083f,.103f,.092f},{.493f,-.034f,.053f,.062f,.056f},{.502f,-.036f,.016f,.019f,.017f}};
 const float beat=a.phase*5.1f,row=beat*.93f+2.6f*T+TAU*b.idle.seed;
 const float look=dolphinTilt(a,.6f);
 if(live>.99f&&!a.mounted){
  // It waddles: each stroke of a breast fin turns and rolls the whole fish.
  const float much=.45f+.55f*b.move.go,yaw=.085f*much*cos1(row),roll=.075f*much*sin1(row)+.22f*calm;
  const float dip=(b.eat*(.30f+.12f*sin1(4.3f*T+TAU*b.idle.seed)));
  const V x=axisX,y=axisY;axisX=x*cos1(yaw)+y*sin1(yaw);axisY=y*cos1(yaw)-x*sin1(yaw);
  const V l=axisY,u=axisZ;axisY=l*cos1(roll)+u*sin1(roll);axisZ=u*cos1(roll)-l*sin1(roll);
  const V f=axisX,z=axisZ;axisX=f*cos1(dip)-z*sin1(dip);axisZ=z*cos1(dip)+f*sin1(dip);
 }
  Fish f(b,body,13,{beat+.3f*sin1(beat*.56f),.46f,.24f*(1+.2f*b.move.gallop)*(1-.5f*calm),.10f,2.5f,false,.8f*look},
  (1+.06f*young+.05f*cow)*(1+.008f*b.idle.breath),1,1+.05f*cow);
 const V orange=rgb(0xf26a14),deep=rgb(0xd94a0c),pale=rgb(0xffa040),white=rgb(0xfaf8f0),ink=rgb(0x17141a);
 // Tail band, middle band with its bulge, head band. Each is rim, white, rim.
 static constexpr ClownfishEdge edges[]={
  {-.432f,.010f},{-.412f,.010f},{-.352f,.012f},{-.330f,.012f},
  {-.112f,.020f,.02f},{-.090f,.024f,.02f},{-.040f,.122f,.01f},{-.016f,.126f,.01f},
  {.190f,-.010f,-.03f},{.212f,-.010f,-.03f},{.292f,-.012f,-.045f},{.314f,-.012f,-.045f}};
 auto coat=[&](float h,float x){return mix(mix(pale,orange,sm(-.95f,-.25f,h)),deep,.75f*sm(.15f,1.f,h)*sm(.50f,.30f,x));};
 clownfishSkin(f,edges,12,[&](const Spot &s){
  const int z=int(s.u+.5f);const V c=coat(s.top,s.x);
  // The tail band of a young one has yet to come.
  if(z%2)return z<4?mix(ink,c,.8f*young):ink;
  if(z%4==2)return mix(white*(.94f+.06f*sm(-.8f,.2f,s.top)),c,z<4?.75f*young:0);
  return c;
 });
 const V edge=b.far?mix(orange,ink,.6f):ink;
 auto web=[&](const Spot &s){return s.u>.82f?edge:mix(orange,pale,.55f*s.u);};
 static constexpr float up=.86f,flat=.51f;
 // The back fin dips between its stiff front and its soft rear.
 static constexpr ClownfishFan dorsal={{.17f,0,0},{-.325f,0,0},{-flat,0,up},{up,0,flat},.10f,-.42f,{.050f,.098f,.100f,.080f,.128f,.150f,.070f},.009f,.82f,1,.35f};
 static constexpr ClownfishFan anal={{-.10f,0,0},{-.32f,0,0},{-flat,0,-up},{up,0,-flat},.05f,-.42f,{.045f,.095f,.125f,.135f,.130f,.105f,.055f},.008f,.82f,-1,.35f};
 static constexpr ClownfishFan caudal={{-.425f,0,.058f},{-.425f,0,-.050f},{-1,0,0},{0,0,1},.62f,-.62f,{.150f,.196f,.214f,.218f,.214f,.196f,.150f},.010f,.82f,0,.45f};
 clownfishFan(f,dorsal,1,web,(a.mounted?.6f:1)*(1-.25f*calm),15);
 clownfishFan(f,caudal,1,web,1,11);
 if(crowdLOD<2){
  clownfishFan(f,anal,1,web,1-.2f*calm,7);
  for(int j=-1;j<=1;j+=2){
   ClownfishFan breast={{.165f,.150f,-.020f},{.150f,.142f,-.130f},{},{},.62f,-.62f,{.150f,.195f,.215f,.220f,.210f,.185f,.140f},.009f,.82f,0,0};
   clownfishScull(breast,row+(j>0?0:PI),mix(.30f,mix(.82f,.60f,calm),live),live*(.30f+.22f*b.move.go)*(1-.4f*calm));
   clownfishFan(f,breast,j,web,1,9);
   static constexpr ClownfishFan belly={{.17f,.050f,-.200f},{.10f,.045f,-.205f},{-.66f,.25f,-.70f},{.72f,.10f,-.66f},.25f,-.30f,{.120f,.150f,.160f,.150f,.130f,.100f,.070f},.008f,.82f,0,.2f};
   if(!b.far)clownfishFan(f,belly,j,web,1,6,V{-.02f*b.move.go,0,.012f*sin1(row+j)});
   if(b.near)f.slit(.262f,.12f,-.68f,j,.0032f,rgb(0xa9a7ad),.020f,.004f);
  }
 }
 clownfishEye(f,.385f,.27f,.056f*(1+.22f*young),rgb(0xf58a1e),orange);
 const float bite=b.eat*live*(.5f+.5f*sin1(4.3f*T+TAU*b.idle.seed));
 clownfishLips(f,{.514f,0,-.044f},.044f,.028f,.0105f,.004f+.004f*b.idle.breath*live+.022f*bite,mix(orange,deep,.35f));
 bonds::band(f.place({.07f,0,0}),f.place({.20f,0,0}),.297f*b.k,b.k,.54f);
}
}
