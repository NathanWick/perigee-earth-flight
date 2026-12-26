// People. One person is one skinned model: body, clothes, face, hair, hat and
// gear in a single list of points, each carried by up to three bones. A model
// is worked out once for a look and a level of detail and then kept, so a
// person costs their pose and nothing else. person-mesh.h holds the sculpted
// half that every model starts from (source/person-mesh.py makes it).
//
// A model depends on its Wear and level alone. draw() needs only the model,
// its bones and two sliders, which is all a graphics card has to be told.
// Dust that has settled on the player's own boots, 0 to 1, and its colour.
float dustCoat=0;V dustTone={176,173,166};
API(bootDust) void bootDust(float amount,float r,float g,float b){dustCoat=sat(amount);dustTone={r,g,b};}
namespace person {
#include "person-mesh.h"
using people::Look;using people::Shape;using people::bump;
enum Bone {Pelvis,Chest,Neck,Head,ArmR,ArmL,ForeR,ForeL,ThighR,ThighL,ShinR,ShinL,FootR,FootL,EyeR,EyeL,Bones};
enum Slot {Coat,Lining,Shirt,Trousers,Boots,Trim,Skin,Ink,Sole,Brass,Lips,Scalp,Beard};
// What is drawn. A suit replaces the jacket, shirt and trousers.
enum Part {Clothes=1,Legs=2,Suit=4,Face=8,Low=16,All=Clothes|Legs|Face}; // Low: from the waist down, as you see yourself
// What a person carries on their body. The first five are outposts::Gear.
enum Gear {Spear,Satchel,Binoculars,Rope,None,Pack,Air};
// Everything a model depends on. Plain numbers only: it is its own key.
struct Wear {
 Look look;Shape shape;
 float open=.3f,hem=.13f;    // how far the jacket falls open, and its length below the belt in metres
 float woman=0,heavy=0;      // body shape
 int face=0;                 // one of the sculpted faces
 int gear=None,parts=All;
 int gloved=0,costume=0;     // costume: one of the ten outfits, or none
 int doll=0;                 // the picture-book face, on the child's skull
};
constexpr int DollFace=Visages; // asked for like a sculpted face, one past the last
using kept::Point;using kept::Model;using kept::Most;using kept::Points;using kept::Faces;
using kept::points;using kept::faces;using kept::pointsUsed;using kept::facesUsed;
enum Slider {Still,Blink,Smile};
// ---- Making a model ----
Point *P;unsigned short (*F)[3];int np,nf;   // the model being made
V shift={};                                  // from head space to the resting body
struct Tri {V a,b,c;};
Tri skull[1400],trunk[1400];int skulls,trunks;
V ease(V a,V b,float t){return mix(a,b,t*t*(3-2*t));}
// Very wide shoulders are drawn a little less wide than they are asked for.
float broad(const Wear &w){const float q=w.shape.shoulders-1;return q>.12f?.12f+.5f*(q-.12f):q;}
// How the joints of a body lie at rest. The right half: mirror x for the left.
Joints joints(const Wear &w){
 const Joints &m=rests[0],&f=rests[1],&h=rests[2];Joints q;
 const V *a=&m.hips,*b=&f.hips,*c=&h.hips;V *o=&q.hips;
 for(int i=0;i<9;i++)o[i]=a[i]+(b[i]-a[i])*w.woman+(c[i]-a[i])*w.heavy;
 const float wide=broad(w)*q.shoulder.x;
 q.shoulder.x+=wide;q.elbow.x+=wide;q.wrist.x+=wide;
 return q;
}
V headRest(const Wear &w){return joints(w).neck-visages[w.face].neck;}
bool room(int p,int f){return np+p<=Most&&f+nf<=2*Most&&pointsUsed+np+p<=Points&&facesUsed+nf+f<=Faces;}
int put(V at,V n,V col,int bone,V slide={},int slider=0){
 P[np]={at,n,slide,col,{(unsigned char)bone,0,0},{255,0,0},(unsigned char)slider,0};return np++;
}
void join(int a,int b,int c){F[nf][0]=a;F[nf][1]=b;F[nf++][2]=c;}
V flat(V v){return {0,v.y,v.z};}
V over(V v){return {-v.x,v.y,v.z};}
// Lay down one sculpted half and its mirror image. at(i) is a finished point,
// left empty of its normal, and twin(i) the first point in the same place.
constexpr int Half=1700;
unsigned short left[Half],right[Half];
template<class A,class T> void halves(int n,const unsigned short *tris,int count,A at,T twin){
 if(!room(2*n,2*count))return;
 static V sum[Half];const int from=np,face=nf;
 for(int i=0;i<n;i++){
  Point q=at(i);const bool middle=ab(q.at.x)<2e-5f;
  if(middle)q.at.x=q.slide.x=0;
  right[i]=np;P[np++]=q;left[i]=right[i];sum[i]={};
  if(!middle){
   left[i]=np;q.at=over(q.at);q.slide=over(q.slide);
   for(int k=0;k<3;k++)if(q.bone[k]>=ArmR)q.bone[k]^=1;
   P[np++]=q;
  }
 }
 for(int i=0;i<count;i++){
  const int a=tris[3*i],b=tris[3*i+1],c=tris[3*i+2];
  join(right[a],right[b],right[c]);join(left[a],left[c],left[b]);
  const V m=cross(P[right[b]].at-P[right[a]].at,P[right[c]].at-P[right[a]].at);
  for(int k=0;k<3;k++){V &s=sum[twin(tris[3*i+k])];s=s+m;}
 }
 for(int i=0;i<n;i++){
  V s=sum[twin(i)];if(left[i]==right[i])s.x=0;
  s=norm(s);P[right[i]].n=s;if(left[i]!=right[i])P[left[i]].n=over(s);
 }
 (void)from;(void)face;
}
float unit(short v){return v*(1/20000.f);}
V triple(const short *q){return {unit(q[0]),unit(q[1]),unit(q[2])};}
V palette(const Wear &w,int slot){
 const Look &l=w.look;
 switch(slot){
  case Coat:return rgb(l.coat);case Lining:return rgb(l.lining);case Shirt:return rgb(l.shirt);
  case Trousers:return rgb(l.trousers);case Boots:return rgb(l.boots);case Trim:return rgb(l.trim);
  case Ink:return w.parts&Suit?rgb(l.trousers):rgb(0x2a2630);case Sole:return mix(rgb(l.boots),rgb(0x100d0e),.6f);case Brass:return rgb(0xd8b064);
 }
 return rgb(l.skin);
}
// Shade settles into folds. Skin keeps some warmth there.
V shaded(V col,float s,bool skin){
 if(!skin)return col*(.30f+.70f*s);
 s=.42f+.58f*s;return {col.x*mix(s,1,.34f),col.y*mix(s,1,.06f),col.z*s};
}
template<int A,int B,int C,int D> void cloth(const Wear &w,int level,const Stitch (&q)[A],const unsigned short (&f0)[B],const unsigned short (&f1)[C],const unsigned short (&f2)[D],const int *n,int layer=0){ // layer: 1 a coat, -1 what is worn under one
 const unsigned short *f=level>1?f0:level?f1:f2;const int tris=(level>1?B:level?C:D)/3;
 const Joints j=joints(w);const float wide=broad(w)*j.shoulder.x;
 halves(n[2-level],f,tris,[&](int i){
  const Stitch &s=q[i];const V a=triple(s.p);
  Point o={};o.at=a+(triple(s.p+3)-a)*w.woman+(triple(s.p+6)-a)*w.heavy+triple(s.slide)*w.open+triple(s.slide+3)*w.hem;
  float arm=0;for(int k=0;k<3;k++){o.bone[k]=s.bone[k];o.weight[k]=s.weight[k];if(s.bone[k]==ArmR||s.bone[k]==ForeR)arm+=s.weight[k]/255.f;}
  const float up=sm(j.hips.z+.10f,j.shoulder.z-.06f,o.at.z)*sm(.09f,.17f,ab(o.at.x));
  if(ab(o.at.x)>1e-5f)o.at.x+=wide*mx(arm,.8f*up);
  if(w.shape.belly>0){ // A round belly swells forward and a little sideways.
   const float g=w.shape.belly*(1-arm)*bump(o.at.z-j.hips.z-.13f,.17f);
   o.at.y+=g*.085f*sm(-.10f,.10f,o.at.y);o.at.x*=1+.16f*g;
  }
  const float low=sm(j.hips.z+.06f,j.hips.z-.12f,o.at.z)*(1-arm); // A coat clears the thighs.
  if(layer>0){o.at.x*=1+.05f*low;o.at.y+=(o.at.y>0?.016f:-.006f)*low;}
  if(layer<0){ // Tucked in as far as the coat hangs, unless its open front shows it.
   const float edge=j.hips.z-w.hem,cover=sm(edge+.01f,edge+.08f,o.at.z);
   const float in=(level>1?.013f:.034f)*cover*mx(sm(.055f,.10f,ab(o.at.x)),sm(.03f,-.02f,o.at.y));
   const V d=norm(V{o.at.x-(o.at.x>0?1:-1)*.06f*sm(j.hips.z,j.hips.z-.12f,o.at.z),o.at.y,0});o.at=o.at-d*in;
  }
  // A closed front has no gap for shade to settle in.
  const float shut=s.slot==Trim&&layer>0&&ab(o.at.x)<.03f&&o.at.y>0?1-sm(0,.25f,w.open):0;
  o.col=shaded(palette(w,s.slot),mix(s.shade/255.f,.92f,shut),s.slot==Skin);
  return o;
 },[&](int i){return int(q[i].twin);});
}
// ---- Extra shapes: hair, hats, gear ----
// A flattened, tapering lock along a path. out[] points away from the body.
void lock(const V *p,const V *out,const float *w,const float *t,int n,V root,V tip,int sides,int bone,int second=-1){
 if(!room(n*sides,2*n*sides))return;
 int last=0;
 for(int j=0;j<n;j++){
  const V d=norm(p[j<n-1?j+1:j]-p[j?j-1:j]),o=figure::across(out[j],d,V{0,0,1}),s=cross(d,o);
  const int row=np;const V col=mix(root,tip,j/(n-1.f));
  for(int i=0;i<sides;i++){
   const float a=TAU*(i+.5f)/sides,c=cos1(a),k=sin1(a);
   const int q=put(p[j]+s*(c*w[j])+o*(k*t[j]),norm(s*(c*t[j])+o*(k*w[j])),col*(1+.10f*k-.06f*ab(c)),bone);
   if(second>=0){const float m=j/(n-1.f);P[q].bone[1]=second;P[q].weight[1]=255*m*.7f;P[q].weight[0]=255-P[q].weight[1];}
  }
  if(j)for(int i=0;i<sides;i++){const int e=(i+1)%sides;join(last+i,row+i,row+e);join(last+i,row+e,last+e);}
  last=row;
 }
}
void tube(const V *p,const float *r,int n,V col,int sides,int bone){
 V out[24];for(int i=0;i<n;i++)out[i]=figure::across(V{.31f,.62f,.72f},norm(p[i<n-1?i+1:i]-p[i?i-1:i]),V{1,0,0});
 lock(p,out,r,r,n,col,col,sides,bone);
}
// Rings around an axis: height along z, half width, half depth, how far
// forward, and a colour. Equal heights make a crisp seam.
struct Turn {float z,w,d,y;V col;};
void turned(V at,V x,V y,V z,const Turn *q,int n,int sides,int bone,float from=0,float to=TAU){
 if(!room(n*(sides+1),2*n*sides))return;
 const int first=np;
 for(int j=0;j<n;j++)for(int i=0;i<=sides;i++){
  const float a=from+(to-from)*i/sides;
  put(at+x*(q[j].w*sin1(a))+y*(q[j].y+q[j].d*cos1(a))+z*q[j].z,{},q[j].col,bone);
 }
 for(int j=0;j<n;j++)for(int i=0;i<=sides;i++){
  auto spot=[&](int a,int b){return P[first+b*(sides+1)+a].at;};
  const bool ring=to-from>6.2f;
  auto same=[&](int a){return ab(q[a].z-q[j].z)+ab(q[a].w-q[j].w)+ab(q[a].d-q[j].d)<1e-6f;};
  int lo=j?j-1:j,hi=j<n-1?j+1:j;
  if(lo!=j&&same(lo))lo=j;
  if(hi!=j&&same(hi))hi=j;
  const V u=spot(i<sides?i+1:ring?1:i,j)-spot(i?i-1:ring?sides-1:i,j),v=spot(i,hi)-spot(i,lo);
  V m=cross(u,v)*-1;const V mid=at+y*q[j].y+z*q[j].z;
  if(dot(m,m)<1e-14f)m=z*(j>n/2?1:-1);
  else{ // Outward: away from the axis, or along it on a lid.
   const V o=spot(i,j)-mid;const float side=dot(m,o);if(ab(side)>1e-9f?side<0:false)m=m*-1;
  }
  P[first+j*(sides+1)+i].n=norm(m);
 }
 for(int j=1;j<n;j++)for(int i=0;i<sides;i++){
  const int a=first+(j-1)*(sides+1)+i,b=a+sides+1;
  join(a,a+1,b+1);join(a,b+1,b);
 }
}
void ball(V at,V size,V col,int sides,int bone,V x={1,0,0},V y={0,1,0},V z={0,0,1}){
 const int rows=sides>7?6:4;if(!room((rows+1)*sides,2*rows*sides))return;
 const int first=np;
 for(int j=0;j<=rows;j++)for(int i=0;i<sides;i++){
  const float b=PI*j/rows-PI*.5f,a=TAU*(i+.5f*(j&1))/sides,c=cos1(b),X=c*sin1(a),Y=c*cos1(a),Z=sin1(b);
  put(at+x*(X*size.x)+y*(Y*size.y)+z*(Z*size.z),norm(x*(X/size.x)+y*(Y/size.y)+z*(Z/size.z)),col,bone);
 }
 for(int j=0;j<rows;j++)for(int i=0;i<sides;i++){
  const int e=(i+1)%sides,a=first+j*sides,b=a+sides;
  join(a+i,a+e,b+e);join(a+i,b+e,b+i);
 }
}
// How far out a surface lies from a point, along a ray.
float reach(const Tri *q,int n,V from,V d,float otherwise){
 float far=-1;
 for(int i=0;i<n;i++){
  const V e=q[i].b-q[i].a,f=q[i].c-q[i].a,h=cross(d,f);const float a=dot(e,h);
  if(ab(a)<1e-12f)continue;
  const V s=from-q[i].a;const float u=dot(s,h)/a;if(u<-.01f||u>1.01f)continue;
  const V g=cross(s,e);const float v=dot(d,g)/a;if(v<-.01f||u+v>1.01f)continue;
  const float t=dot(f,g)/a;if(t<.5f)far=mx(far,t);
 }
 return far>0?far:otherwise;
}
constexpr V Middle={0,.012f,.022f};   // of the head, in head space
V toward(float a,float e){return {sin1(a)*cos1(e),cos1(a)*cos1(e),sin1(e)};}
V scalp(V d,float lift){return Middle+d*(reach(skull,skulls,Middle,d,.095f)+lift);}
struct Comb {float a,e,lift;};
// A lock that lies on the head from one place to another.
void comb(Comb a,Comb b,Comb c,float w,V root,V tip,int level,float blunt=.12f,float thick=.36f){
 if(!level)return;
 const int n=level>1?5:3;V p[6],o[6];float ws[6],ts[6];
 for(int i=0;i<n;i++){
  const float t=i/(n-1.f),x=sq(1-t),y=2*t*(1-t),z=t*t;
  const V d=norm(toward(a.a,a.e)*x+toward(b.a,b.e)*y+toward(c.a,c.e)*z);
  p[i]=scalp(d,a.lift*x+b.lift*y+c.lift*z)+shift;o[i]=d;
  const float s=mix(.55f,1,sm(0,.35f,t))*mix(1,blunt,sm(.45f,1,t));
  ws[i]=w*s;ts[i]=w*thick*s;
 }
 lock(p,o,ws,ts,n,root,tip,level>1?6:4,Head);
}
// A lock that hangs in the open. The first point sits on the head.
void hang(V a,V b,V c,V d,float w,float thick,V root,V tip,int level,float blunt=.25f,int second=-1){
 const int n=level>1?6:3;V p[7],o[7];float ws[7],ts[7];
 for(int i=0;i<n;i++){
  const float t=i/(n-1.f),u=1-t;
  p[i]=a*(u*u*u)+b*(3*u*u*t)+c*(3*u*t*t)+d*(t*t*t);
  o[i]=norm(V{p[i].x,p[i].y+.01f,.0f}+V{0,-.0001f,0});p[i]=p[i]+shift;
  const float s=mix(.6f,1,sm(0,.3f,t))*mix(1,blunt,sm(.6f,1,t));ws[i]=w*s;ts[i]=w*thick*s;
 }
 lock(p,o,ws,ts,n,root,tip,level>1?6:level?4:3,Head,second);
}
#include "person-hair.h"
#include "person-gear.h"
// The picture-book head. One smooth round shape, wide at the cheeks, takes the
// place of the sculpted one. Hair, beards, hats and gear find it by themselves.
constexpr V DollHead={0,.012f,.008f};
V dollSkin(V d,float lift=0){ // where a ray from its middle leaves it
 const float low=sm(.25f,-.75f,d.z),wide=.104f+.006f*low;
 const V q={d.x/wide,d.y/(d.y>0?.100f:.106f),d.z/(d.z>0?.108f:.096f)};
 return DollHead+d*(1/root(mx(1e-6f,dot(q,q)))+lift);
}
V dollRound(V p){
 const float k=sm(-.135f,-.092f,p.z-.25f*mx(0,p.y));if(k<=0)return p;
 return mix(p,dollSkin(norm(p-DollHead)),k);
}
// Large dark eyes that shut to a line, round cheeks, a small nose and a smile.
void dollFace(const Wear &w,int level){
 const V flesh=rgb(w.look.skin),blush=mix(flesh,rgb(0xff5a4a),.42f),ink=rgb(0x2b1a17),glow=mix(rgb(w.look.iris),ink,.35f);
 const float big=mx(.8f,mn(1.45f,.75f+.25f*w.shape.eyes));const int sides=level>1?14:level?8:5;
 auto patch=[&](V at,V size,V col,int n){const V o=norm(at-DollHead),x=norm(cross(o,V{0,0,1})),z=cross(x,o);const int from=np;ball(at+shift,size,col,n,Head,x,o,z);return from;};
 for(int k=1;k>=-1;k-=2){
  const V eye=dollSkin(toward(.37f*k,-.10f));const int from=patch(eye,{.0125f*big,.0050f,.0205f*big},ink,sides);
  for(int i=from;i<np;i++){const float z=(P[i].at.z-eye.z-shift.z)/(.0205f*big);P[i].col=mix(ink,glow,sm(.1f,-.8f,z)*.8f);}
  if(level){
   const int glint=np;patch(eye+V{.0038f*big,.0045f,.0078f*big},{.0042f*big,.0020f,.0055f*big},{420,420,430},level>1?8:4);
   if(level>1)patch(eye+V{-.0040f*big,.0044f,-.0095f*big},{.0022f*big,.0015f,.0026f*big},{330,330,340},6);
   for(int i=glint;i<np;i++)P[i].spare=0;
  }
  for(int i=from;i<np;i++){P[i].slide={0,0,(eye.z+shift.z-P[i].at.z)*.90f-.004f};P[i].slider=Blink;}
  if(level)patch(dollSkin(toward(.62f*k,-.42f),-.0008f),{.0165f,.0026f,.0110f},blush,level>1?12:6);
  patch(dollSkin(toward(1.52f*k,-.06f)),{.013f,.014f,.021f},mix(flesh,blush,.35f),level>1?10:5);
 }
 patch(dollSkin(toward(0,-.30f),.0005f),{.0072f,.0070f,.0058f},mix(flesh,blush,.55f),level>1?8:4);
 if(level){
  V p[7],o[7];float ws[7],ts[7];const int n=level>1?7:5;
  for(int i=0;i<n;i++){
   const float t=2*i/(n-1.f)-1;p[i]=dollSkin(toward(.155f*t,-.545f+.060f*t*t),.0004f)+shift;o[i]=norm(p[i]-shift-DollHead);
   ws[i]=.0026f*(1-.45f*t*t);ts[i]=.0020f;
  }
  const V lips=mix(flesh,rgb(0x8c2f2c),.78f);const int from=np;lock(p,o,ws,ts,n,lips,lips,level>1?6:4,Head);
  for(int i=from;i<np;i++){const float t=ab(P[i].at.x-shift.x)/.016f;P[i].slide={0,0,.0045f*(t*t-.4f)};P[i].slider=Smile;}
 }
}
// The head: skin, scalp, beard, lashes, eyes and brows.
void visage(const Wear &w,int level){
 const Look &l=w.look;const Visage &f=visages[w.face];
 const unsigned short *tris=level>1?headFaces0:level?headFaces1:headFaces2;
 const int n=headCount[2-level],count=headTris[2-level],id=w.face;
 const V flesh=rgb(l.skin),base=rgb(l.hair),light=rgb(l.streak);
 const V blush=mix(flesh,rgb(0xd8483a),.26f),lips=mix(flesh,rgb(0xb0303c),mix(.30f,.50f,w.woman));
 const float grow=.24f+mx(0,w.shape.eyes-1)*.52f+(id==11?.10f:0); // a little larger than life
 auto wide=[&](V p){ // Bright eyes are larger eyes, lids and all.
  if(w.doll)return dollRound(p);
  const V c={p.x<0?-f.eye.x:f.eye.x,f.eye.y,f.eye.z},d=p-c;const float r=root(dot(d,d));
  const float g=grow*(1-sm(.018f,.050f+.045f*grow,r))*sm(-.002f,.020f,ab(p.x))*sm(-.058f,-.010f,p.z);
  return p+V{d.x*g,d.y*g*(1-.85f*sm(.017f,.034f,r)),d.z*g};
 };
 const bool bald=l.cut==people::Bald,capped=l.hat&&l.hat!=people::Goggles&&l.hat!=people::Headset;
 // The hairline: how far each point of the scalp or beard is from bare skin.
 static V rim[2][200];int rims[2]={};
 for(int i=0;i<headCount[level>1?0:1];i++){
  const Flesh &q=headPoints[i];if(q.slot!=Scalp&&q.slot!=Beard)continue;
  bool edge=false;const Flesh &t=headPoints[q.twin];
  if(t.slot!=q.slot)edge=true;
  for(int k=0;!edge&&k<headCount[level>1?0:1];k++)if(headPoints[k].twin==q.twin&&headPoints[k].slot!=q.slot)edge=true;
  if(edge&&rims[q.slot==Beard]<200)rim[q.slot==Beard][rims[q.slot==Beard]++]=wide(triple(q.p+3*id));
 }
 auto inside=[&](V p,int which){float d=1;for(int i=0;i<rims[which];i++){const V e=rim[which][i]-p;d=mn(d,dot(e,e));}return root(d);};
 const float beard=l.beard==1?.0022f:l.beard==2?.013f:0;
 const float volume=bald?0:hairVolume(l);
 auto raise=[&](V p,V out,int slot){
  if(slot==Scalp&&volume>0){
   const float in=inside({ab(p.x),p.y,p.z},0);
   return out*(volume*sm(.0005f,.030f,in)*(1+.35f*sm(.02f,.10f,p.z)));
  }
  if(slot==Beard&&beard>0){
   const float in=inside({ab(p.x),p.y,p.z},1);
   return out*(beard*sm(.0005f,.020f,in))+V{0,0,-(l.beard==2?.022f:0)*sm(-.065f,-.105f,p.z)*sm(.02f,.07f,p.y)};
  }
  return V{};
 };
 const int from=np;
 halves(n,tris,count,[&](int i){
  const Flesh &q=headPoints[i];const V p=triple(q.p+3*id);
  Point o={};o.at=wide(p);
  if(w.parts&Clothes&&p.y>0)o.at.y-=.060f*sm(-.150f,-.225f,p.z); // stays under a collar
  const float k=1+grow*(1-sm(.018f,.050f+.030f*grow,root(dot(p-f.eye,p-f.eye))));
  const V blink=triple(q.slide),smile=triple(q.slide+3);
  if(w.doll){}
  else if(dot(blink,blink)>dot(smile,smile)){o.slide=blink*k;o.slider=Blink;}
  else if(dot(smile,smile)>1e-9f){o.slide=smile;o.slider=Smile;}
  o.bone[0]=Head;o.bone[1]=Neck;o.weight[0]=q.head;o.weight[1]=255-q.head;
  const float s=mix(q.shade/255.f,1,w.doll?p.z>-.10f?1.f:.5f:id==11?.55f:.34f*w.woman); // young skin has few folds
  if(w.doll&&q.slot!=Scalp&&!(q.slot==Beard&&l.beard&&l.beard<3))o.col=shaded(flesh,s,true);
  else if(q.slot==Ink)o.col=mix(base,rgb(0x1a1216),.7f);
  else if(q.slot==Scalp&&!bald){
   const float strand=.5f+.5f*sin1(9*p.x*30+4*sin1(p.z*60)+p.y*40);
   o.col=mix(base,light,(level>1?.10f+.16f*strand:.14f))*(.55f+.45f*s);
  }else if(q.slot==Beard&&l.beard&&l.beard<3)o.col=mix(base,light,.14f)*(.6f+.4f*s);
  else{
   V c=mix(flesh,blush,bump(ab(p.x)-.043f,.020f)*bump(p.z+.030f,.022f)*sm(.02f,.06f,p.y));
   c=mix(c,blush,.6f*bump(p.x,.014f)*bump(p.z+.034f,.014f)*sm(.09f,.12f,p.y)); // nose
   c=mix(c,lips,q.lip/255.f);
   if(q.slot==Beard&&w.woman<.5f&&w.face!=11)c=mix(c,base,.07f);
   o.col=shaded(c,s,true);
  }
  return o;
 },[&](int i){return int(headPoints[i].twin);});
 if(np==from)return;
 for(int i=from;i<np;i++){
  // Which slot this was is found again from its half.
  P[i].spare=0;
 }
 for(int i=0;i<n;i++)if(headPoints[i].slot==Scalp||headPoints[i].slot==Beard){
  Point &q=P[right[i]];const V up=raise(q.at,q.n,headPoints[i].slot);
  q.at=q.at+up;if(left[i]!=right[i])P[left[i]].at=over(q.at);
 }
 // The head as hair, hats and gear feel it: a coarse copy.
 skulls=0;
 for(int i=0;i<headTris[1];i++){
  V v[3];for(int k=0;k<3;k++){const Flesh &q=headPoints[headFaces1[3*i+k]];v[k]=wide(triple(q.p+3*id));
   const V d=norm(v[k]-Middle);v[k]=v[k]+raise(v[k],d,q.slot);}
  skull[skulls++]={v[0],v[1],v[2]};skull[skulls++]={over(v[0]),over(v[2]),over(v[1])};
 }
 if(l.hat&&l.hat!=people::Hood&&l.hat!=people::Dome){ // The skin under a hat gives way to it.
  float top=0;for(int i=from;i<np;i++)top=mx(top,P[i].at.z);
  for(int i=from;i<np;i++){V &q=P[i].at;const float k=1-.09f*sm(.40f*top,.52f*top,q.z);q.x*=k;q.y=Middle.y+(q.y-Middle.y)*k;}
 }
 for(int i=from;i<np;i++)P[i].at=P[i].at+shift;
 if(w.doll){ // What the sculpted face leaves open lies on a head of its own.
  ball(DollHead+shift+V{0,.010f,-.004f},V{.101f,.089f,.092f},flesh,level>1?20:level?12:6,Head);
  dollFace(w,level);
 }
 // Eyes turn on their own bones. Rings: angle from the gaze, and a colour.
 const V iris=rgb(l.iris),white=rgb(0xf3f0ec),ink=rgb(0x120d10);
 struct Eye {float a;V c;};
 const Eye fine[]={{0,ink},{.21f,ink},{.235f,mix(iris,rgb(0xffffff),.26f)},{.45f,iris},{.54f,iris*.40f},{.58f,white},{.95f,white*.93f},{1.45f,white*.70f}};
 const Eye plain[]={{0,ink},{.27f,ink},{.40f,iris},{.56f,iris*.6f},{.60f,white},{1.40f,white*.80f}};
 const Eye bare[]={{0,mix(ink,iris,.3f)},{.62f,mix(iris,white,.3f)},{1.40f,white*.86f}};
 const Eye *ring=level>1?fine:level?plain:bare;const int rings=level>1?8:level?6:3,sides=level>1?14:level?8:5;
 for(int k=0;k<2&&!w.doll;k++){
  const float r=f.r*(1+grow);const V c=V{k?-f.eye.x:f.eye.x,f.eye.y,f.eye.z}+shift;
  if(!room(rings*sides+8,2*rings*sides+8))return;
  const int first=np;
  for(int j=0;j<rings;j++)for(int i=0;i<sides;i++){
   const float a=TAU*i/sides,z=ring[j].a;const V d={sin1(z)*sin1(a),cos1(z),sin1(z)*cos1(a)};
   // Lids shade the top of the eye, and light pools low in the iris.
   const V col=ring[j].c*(z>.57f?1-.20f*mx(0,d.z):1-.30f*d.z);
   put(c+d*(r*(z<.5f?1.02f:1)),d,col,EyeR+k);
  }
  for(int j=1;j<rings;j++)for(int i=0;i<sides;i++){
   const int e=(i+1)%sides,a=first+(j-1)*sides,b=a+sides;
   if(j>1)join(a+i,b+e,a+e);
   join(a+i,b+i,b+e);
  }
  if(level>1){ // A glint, fixed to the head so both eyes catch the same light.
   const V d=norm(V{.20f,1,.24f});const int g=np;V x=norm(cross(d,V{0,0,1})),y=cross(x,d);
   for(int i=0;i<6;i++)put(c+d*(r*1.045f)+x*(.0018f*(1+grow)*cos1(TAU*i/6))+y*(.0022f*(1+grow)*sin1(TAU*i/6)),V{0,.3f,1},{420,420,430},Head,{0,-.006f,0},Blink);
   for(int i=2;i<6;i++)join(g,g+i-1,g+i);
  }
 }
 // Brows follow the ridge above each eye.
 {
  V col=mix(base,rgb(0x1a1216),.25f);if(dot(col,{.3f,.6f,.1f})>150)col=col*.78f;
  const float full=mix(1.12f,.78f,w.woman)*(w.look.build>.7f?1.1f:1)*(id==11?.74f:1);
  const float high[]={.0034f,.0042f,.0040f,.0031f,.0009f};
  const int step=level>1?1:2,m=level>1?5:3;
  for(int k=1;k>=-1&&level&&l.hat!=people::Helmet&&l.hat!=people::Dome;k-=2){
   V p[5],o[5];float ws[5],ts[5];
   for(int i=0;i<m;i++){
    const V b=w.doll?dollSkin(toward(.24f+.075f*i*step,.235f-.012f*sq(i*step-1.7f)),.0010f):wide(f.brow[i*step]);p[i]=V{b.x*k,b.y+.0016f,b.z+.0042f*(1-sm(0,2.6f,i*step))-.0012f*(i*step==4)}+shift;
    o[i]=norm(V{b.x*k*4,.16f,.05f});ws[i]=high[i*step]*full;ts[i]=.0030f*full;
   }
   const int at=np;lock(p,o,ws,ts,m,col,col,level>1?6:4,Head);
   for(int i=at;i<np;i++){P[i].slide={0,0,.0035f};P[i].slider=Smile;}
  }
 }
 if(!bald)hair(w,level,capped);
 facial(w,level);
 hat(w,level);
}
// A coat shows its inside behind the legs, and from below.
void lined(int from,int first,float waist,U lining){
 const int last=nf,span=np-from;static unsigned short inner[2*Half];
 for(int i=0;i<span;i++)inner[i]=0;
 for(int i=first;i<last;i++){
  bool in=true;for(int k=0;k<3;k++){const V p=P[F[i][k]].at;in&=p.z<waist+.03f&&p.y<.09f;}
  if(!in||!room(3,1))continue;
  int v[3];
  for(int k=0;k<3;k++){
   unsigned short &q=inner[F[i][k]-from];
   if(!q){q=np;P[np]=P[F[i][k]];P[np].n=P[np].n*-1;P[np].at=P[np].at+P[np].n*.003f;P[np].col=rgb(lining)*.42f;np++;}
   v[k]=q;
  }
  join(v[0],v[2],v[1]);
 }
}
bool make(const Wear &w,int level,Model &m,unsigned long long key){
 P=points+pointsUsed;F=faces+facesUsed;np=nf=0;shift=headRest(w);
 const int before=np;
 if(w.parts&Suit)cloth(w,level,suitPoints,suitFaces0,suitFaces1,suitFaces2,suitCount);
 else{
  if(w.parts&Clothes){
   const int coat=np,first=nf;
   cloth(w,level,jacketPoints,jacketFaces0,jacketFaces1,jacketFaces2,jacketCount,1);
   if(level>1||(level&&w.open>.05f&&w.hem>.2f))lined(coat,first,joints(w).hips.z,w.look.lining);
   cloth(w,level,shirtPoints,shirtFaces0,shirtFaces1,shirtFaces2,shirtCount,-1);
  }
  if(w.parts&Legs)cloth(w,level,trousersPoints,trousersFaces0,trousersFaces1,trousersFaces2,trousersCount,w.parts&Clothes?-1:0);
 }
 if(w.parts&(Legs|Suit))cloth(w,level,bootsPoints,bootsFaces0,bootsFaces1,bootsFaces2,bootsCount);
 if(w.parts&Low){
  const float waist=joints(w).hips.z+.15f;int kept=0;
  for(int i=0;i<nf;i++){
   bool low=true;for(int k=0;k<3;k++){const Point &q=P[F[i][k]];low&=q.at.z<waist&&(q.bone[0]<ArmR||q.bone[0]>ForeL)&&!(q.bone[1]>=ArmR&&q.bone[1]<=ForeL&&q.weight[1]>8);}
   if(low){for(int k=0;k<3;k++)F[kept][k]=F[i][k];kept++;}
  }
  nf=kept;ball({0,-.01f,waist-.03f},{.150f,.112f,.050f},palette(w,Coat),12,Pelvis);
 }
 // The trunk as straps and packs feel it.
 trunks=0;
 if((w.gear!=None||w.costume)&&level)for(int i=0;i<nf&&trunks<1400;i++){
  bool body=true;for(int k=0;k<3;k++){const Point &q=P[F[i][k]];body&=q.bone[0]==Chest||q.bone[0]==Pelvis;}
  if(body)trunk[trunks++]={P[F[i][0]].at,P[F[i][1]].at,P[F[i][2]].at};
 }
 if(w.parts&Face)visage(w,level);
 if(level)gear(w,level);
 if(w.costume)costume(w,level);
 if(np==before){kept::drop();return false;}
 kept::keep(m,key,np,nf);
 return true;
}
// The kept model of a look.
const Model *model(const Wear &w,int level){
 const unsigned long long key=people::Key().with(w).with(level).v|1;
 Model *m=kept::find(key,true);
 return m->key||make(w,level,*m,key)?m:nullptr;
}
// ---- Posing ----
// A bone carries a resting point p to x*p.x+y*p.y+z*p.z+at.
struct Bone4 {V x,y,z,at;V turn(V p)const{return x*p.x+y*p.y+z*p.z;}V operator()(V p)const{return at+turn(p);}};
// Three axes at rest, square and of unit length, meet three posed ones.
Bone4 carry(V o,V a,V b,V c,V O,V A,V B,V C){
 Bone4 m={A*a.x+B*b.x+C*c.x,A*a.y+B*b.y+C*c.y,A*a.z+B*b.z+C*c.z,{}};
 m.at=O-m.turn(o);return m;
}
// A limb keeps its thickness and stretches along its length.
Bone4 limb(V a,V b,V front,V A,V B,V Front,float size){
 const V d=b-a,D=B-A;const float l=root(dot(d,d)),L=root(dot(D,D));
 const V u=d*(1/l),U_=D*(1/mx(1e-5f,L)),f=figure::across(front,u,V{0,1,0}),F_=figure::across(Front,U_,V{0,1,0});
 return carry(a,u,f,cross(u,f),A,D*(1/l),F_*size,cross(U_,F_)*size);
}
// Where a person's joints are now. 0 is the right side and 1 the left.
struct Pose {
 people::Frame body;             // at the hips. Its axes carry the person's size.
 V pelvisR,pelvisF;              // the hips' own right and front, unit length
 V hip[2],knee[2],ankle[2],toe[2],shoulder[2],elbow[2],wrist[2];
 V kneeAhead[2],elbowBack[2];    // which way they bend
 V neck;                         // where the neck leaves the shoulders
 people::Frame head;             // Its axes carry the head's size.
 V gaze;float blink=0,smile=0,size=1;
};
// Two bones of given lengths from a to c. A reach too long stretches both.
V bend(V a,V &c,float upper,float lower,V pole,float give=1.12f){
 V d=c-a;float l=root(dot(d,d));const float most=.997f*(upper+lower);
 if(l>most*give){c=a+d*(most*give/l);d=c-a;l=most*give;}
 if(l>most)return a+d*(upper/(upper+lower));
 const V u=d*(1/mx(1e-5f,l));const float x=(sq(upper)-sq(lower)+l*l)/(2*mx(1e-5f,l));
 return a+u*x+figure::across(pole,u,V{0,0,1})*root(mx(0,sq(upper)-x*x));
}
float span(V a,V b){const V d=b-a;return root(dot(d,d));}
void bones(const Wear &w,const Joints &j,const Pose &p,Bone4 *b){
 const V X={1,0,0},Y={0,1,0},Z={0,0,1};
 const V up=norm(p.body.u),R=norm(p.body.r);const float s=p.size,high=root(dot(p.body.u,p.body.u));
 b[Chest]=carry(j.hips,X,Y,Z,p.body.p,p.body.r,p.body.f,p.body.u);
 b[Pelvis]=carry(j.hips,X,Y,Z,p.body.p,p.pelvisR*s,p.pelvisF*s,norm(cross(p.pelvisR,p.pelvisF))*high);
 // The head sits where its frame says. The neck shares the turn.
 const V eyes=headRest(w),base=j.neck,top=eyes+visages[w.face].skull;
 b[Head]=carry(eyes,X,Y,Z,p.head.p,p.head.r*p.head.s,p.head.f*p.head.s,p.head.u*p.head.s);
 const V T=b[Head](top),from=b[Chest](base);
 const V ahead=norm(norm(p.body.f)+norm(p.head.f)*.8f);
 b[Neck]=limb(base,top,Y,from,T,ahead,mix(s,p.head.s*root(dot(p.head.r,p.head.r)),.35f));
 (void)up;(void)R;
 for(int k=0;k<2;k++){
  auto q=[&](V v){return k?over(v):v;};
  const V back=p.elbowBack[k]*-1;
  b[ArmR+k]=limb(q(j.shoulder),q(j.elbow),Y,p.shoulder[k],p.elbow[k],back,s);
  // At rest the forearm already points a little forward.
  b[ForeR+k]=limb(q(j.elbow),q(j.wrist),V{0,1,.4f},p.elbow[k],p.wrist[k],back+norm(p.elbow[k]-p.shoulder[k])*-.4f,s);
  b[ThighR+k]=limb(q(j.hip),q(j.knee),Y,p.hip[k],p.knee[k],p.kneeAhead[k],s);
  b[ShinR+k]=limb(q(j.knee),q(j.ankle),Y,p.knee[k],p.ankle[k],p.kneeAhead[k]+p.toe[k],s);
  const V side=norm(cross(p.toe[k],norm(p.ankle[k]-p.knee[k])*-1)),rise=norm(cross(side,p.toe[k]));
  b[FootR+k]=carry(q(j.ankle),X,Y,Z,p.ankle[k],side*s,p.toe[k]*s,rise*s);
  const V c={k?-visages[w.face].eye.x:visages[w.face].eye.x,visages[w.face].eye.y,visages[w.face].eye.z};
  const float e=p.head.s;V g=norm(p.gaze);
  // Eyes turn a third of a right angle at most.
  const V hf=norm(p.head.f);const float along=dot(g,hf);
  if(along<.86f)g=norm(hf*.86f+norm(g-hf*along+hf*1e-4f)*.51f);
  const V er=norm(cross(g,p.head.u)),eu=cross(er,g);
  b[EyeR+k]=carry(c+eyes,X,Y,Z,b[Head](c+eyes),er*(e*root(dot(p.head.r,p.head.r))),g*e,eu*(e*root(dot(p.head.u,p.head.u))));
 }
}
// The air that moves the clothes and the hair of the person being drawn: the
// way it blows, seen from the eye, and how much, 0 to 1. Cloth ripples where
// it lies loose, more behind than before. Hair that stands off the skull is
// carried along. The body under it stays where the bones have it.
struct Air {V way={};float power=0;} air;
V blown(const Point &q,V at,V n){
 const V p=q.at;const int b=q.bone[0];
 if(b>=FootR)return at;
 const float t=T,run=p.z*21+p.x*13;
 if(b==Head){
  const float loose=sm(.085f,.20f,-p.y);
  return loose>0?at+air.way*(air.power*loose*(.045f+.016f*sin1(t*13+run)))+V{0,0,.014f*air.power*loose*sin1(t*17+p.x*30)}:at;
 }
 const float back=.45f+.55f*sat(.5f+dot(n,air.way)),limb=b>=ArmR&&b<=ForeL?.8f:b>=ThighR?.7f:1;
 const float wave=.6f*sin1(run-t*(9+9*air.power))+.4f*sin1(p.x*37-p.z*29-t*(17+8*air.power));
 return at+n*(.0085f*air.power*back*limb*(.55f+wave));
}
// Draw a model with its bones. The only place where a person becomes triangles.
void draw(const Model &m,const Bone4 *b,float blink,float smile,float dust=0){
 if(bodyChip::open()&&dust<=0&&air.power<=.02f){
  bodyChip::Limb limbs[Bones];for(int i=0;i<Bones;i++)limbs[i]={b[i].x,b[i].y,b[i].z,b[i].at,{}};
  if(bodyChip::wearModel(m,limbs,Bones,Pelvis,blink,smile,1,false))return;
 }
 static Corner posed[Most];
 const float slide[]={0,blink,smile};
 const Point *q=points+m.first;
 for(int i=0;i<m.points;i++,q++){
  const V p=q->slider?q->at+q->slide*slide[q->slider]:q->at;
  V at,n;
  if(q->weight[0]==255){at=b[q->bone[0]](p);n=b[q->bone[0]].turn(q->n);}
  else{
   at=n={};
   for(int k=0;k<3;k++)if(q->weight[k]){const float w=q->weight[k]*(1/255.f);const Bone4 &c=b[q->bone[k]];at=at+c(p)*w;n=n+c.turn(q->n)*w;}
  }
  n=norm(n);if(air.power>.02f)at=blown(*q,at,n);
  // Dust lies thickest on the boots and thins out up the shin.
  const V col=dust>0&&q->at.z<.34f?mix(q->col,dustTone,dust*.9f*sm(.34f,.02f,q->at.z)):q->col;
  posed[i]=bead(at,sheen(n,col),n);
 }
 const unsigned short (*f)[3]=faces+m.face;
 for(int i=0;i<m.faces;i++)soft(posed[f[i][0]],posed[f[i][1]],posed[f[i][2]]);
}
// One hand of the shared sculpted mesh. The wrist is where the sleeve ends.
void hand(const Wear &w,V wrist,V elbow,int k,V palm,float curl,V handle,float radius,float size,int level){
 const Look &l=w.look;const V hide=w.gloved?rgb(l.boots):rgb(l.skin),trim=rgb(l.trim);
 const float big=mix(1.0f,.90f,w.woman)*(1+.06f*w.heavy)*size;
 if(!level){
  const V axis=norm(wrist-elbow);const V x=axisX,y=axisY,z=axisZ;axisX={1,0,0};axisY={0,1,0};axisZ={0,0,1};
  oval(wrist+axis*(.060f*big),{.040f*big,.040f*big,.052f*big},hide,5);axisX=x;axisY=y;axisZ=z;return;
 }
 const figure::Glove g={hide,mix(hide,rgb(w.gloved?l.trim:0xd8483a),w.gloved?.35f:.16f),w.gloved?trim:hide*.96f,big,level>1&&dot(wrist-(eye-modelTile),wrist-(eye-modelTile))<sq(3.2f),!w.gloved};
 const V axis=norm(wrist-elbow);
 if(dot(handle,handle)>.01f)figure::grip(wrist+axis*(.052f*big),handle,elbow,radius,k,g);
 else figure::open(wrist+axis*(.052f*big),axis,palm,curl,k,g,elbow);
}
// Dress somebody. A face of -1 picks one that suits the look, and a woman of
// -1 reads it from the hair and beard.
Wear dress(const Look &l,const Shape &shape,float open,float hem,int gear,int face=-1,float woman=-1){
 using namespace people;
 Wear w;w.look=l;w.shape=shape;w.gear=gear;w.gloved=gear==Spear||gear==Air;
 if(gear==Air){w.parts=Suit|Face;} // A pressure suit in one piece.
 w.open=mn(1,open*1.9f);w.hem=mx(.02f,mn(.52f,hem));
 w.woman=woman>=0?woman:!l.beard&&(l.cut==Ponytail||l.cut==Bob||l.cut==Bun||l.cut==Braids||l.cut==Beehive);
 w.heavy=gear==Air?1:mn(1,.55f*sm(.35f,1,l.build)+.45f*shape.belly);
 if(face<0){
  const V c=rgb(l.skin);const float tone=dot(c,{.3f,.6f,.1f});const U pick=(l.skin*31u^l.hair*17u^l.iris)>>3;
  const bool grey=dot(rgb(l.hair),{.3f,.6f,.1f})>150&&ab(rgb(l.hair).x-rgb(l.hair).z)<40;
  if(w.woman>.5f)face=grey?9:tone<125?4:pick%3==0?5:3+(pick%3==1);
  else face=grey?8:tone<125?6:w.heavy>.5f?10:int("0127"[pick%4]-48);
 }
 if(face==DollFace){w.doll=1;face=11;}
 w.face=face;return w;
}
// A little larger than life, so a face still reads across a square. Cartoon
// heads stay larger than that.
float headSize(float big){return mx(1.22f+.4f*(big-1),1.05f+1.25f*(big-1.1f));}
}
