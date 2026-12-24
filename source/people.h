// Faces, hair and clothes for the people a visitor meets. Village residents
// and co-op explorers share these parts, and every joint comes from the
// caller, so walking, waving and climbing stay with the rig that owns them.
namespace people {
// Only add to the end: public/characters.js names these by number.
enum Hair {Short,Ponytail,Curls,Bob,Bun,Cropped,Braids,Swept,Bald,Spikes,Beehive,Jagged};
enum Hat {Bare,Brim,Knit,Goggles,Helmet,Headset,Cap,Hood};
struct Look {
 U skin,hair,streak,iris,coat,lining,shirt,trousers,boots,trim;
 int cut,hat,beard; // beard: 0 none, 1 stubble-length, 2 full, 3 moustache
 float build;       // 0 slight, 1 broad
};
// Village residents are drawn larger than life: wide shoulders, sturdy limbs,
// big hands and boots, bright eyes and strong brows. Zero keeps the crew's build.
float bold=0;
struct Bold {float old=bold;Bold(){bold=1;}~Bold(){bold=old;}};
// Proportions of whoever is being drawn. One is the ordinary figure.
struct Shape {float eyes=1,shoulders=1,belly=0,hem=0;};
Shape shape;
struct Shaped {Shape old=shape;Shaped(Shape now){shape=now;}~Shaped(){shape=old;}};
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
// Head profile from chin to crown: height, half width, front and back.
struct Slice {float z,w,f,b;};
constexpr Slice skull[]={{-.156f,.004f,.066f,.054f},{-.151f,.032f,.091f,.022f},{-.138f,.050f,.103f,-.008f},{-.119f,.066f,.105f,-.034f},
 {-.097f,.079f,.101f,-.060f},{-.074f,.089f,.103f,-.083f},{-.050f,.098f,.105f,-.103f},{-.026f,.105f,.105f,-.119f},{0,.109f,.102f,-.130f},
 {.026f,.112f,.107f,-.137f},{.055f,.112f,.110f,-.138f},{.085f,.105f,.101f,-.129f},{.112f,.089f,.082f,-.108f},{.133f,.063f,.050f,-.077f},
 {.146f,.032f,.016f,-.044f},{.150f,.002f,-.012f,-.016f}};
Slice slice(float z){
 int i=0;while(i<14&&z>skull[i+1].z)i++;
 const Slice &a=skull[i],&b=skull[i+1];float t=sat((z-a.z)/(b.z-a.z));
 return {z,mix(a.w,b.w,t),mix(a.f,b.f,t),mix(a.b,b.b,t)};
}
float bump(float x,float w){x/=w;return 1/(1+x*x*(1+x*x));}
// Brow, sockets, cheekbones, lips and chin pressed into the profile.
float relief(float x,float z){
 float a=ab(x);
 return -.0125f*bump(a-.042f,.024f)*bump(z-.006f,.018f)+.0055f*bump(a-.040f,.034f)*bump(z-.040f,.012f)
  +.0085f*bump(a-.060f,.027f)*bump(z+.040f,.026f)+.0065f*bump(a,.026f)*bump(z+.079f,.013f)
  -.004f*bump(a,.03f)*bump(z+.103f,.009f)+.010f*bump(a,.026f)*bump(z+.130f,.017f);
}
V skin(float c,float s,float z){
 Slice q=slice(z);
 float x=q.w*s,y=(q.f+q.b)*.5f+(q.f-q.b)*.5f*c;
 return {x,y+(c>0?relief(x,z)*sm(0,.5f,c):0),z};
}
float brow(float x,float z){
 Slice q=slice(z);float s=mn(.97f,ab(x)/q.w);
 return (q.f+q.b)*.5f+(q.f-q.b)*.5f*root(1-s*s)+relief(x,z);
}
// Part of an eyeball or a lid between two elevations, in radians.
void lid(const Frame &h,V c,float r,float a,float b,V col,int n){
 for(int j=0;j<2;j++){
  Corner p={},q={};
  float e=mix(a,b,.5f*j),g=mix(a,b,.5f*(j+1));
  for(int i=0;i<=n;i++){
   float t=(2.f*i/n-1)*1.5f;
   auto at=[&](float e){V v={cos1(e)*sin1(t),cos1(e)*cos1(t),sin1(e)};
    V w=h.r*v.x+h.f*v.y+h.u*v.z;return bead(h.at(c.x,c.y,c.z)+w*(r*h.s),sheen(w,col));};
   Corner x=at(e),y=at(g);
   if(i){soft(p,x,q);soft(q,x,y);}
   p=x;q=y;
  }
 }
}
// Which sheet of a person, for its key.
enum Piece {Face,Scalp,Tower,Falling,Beard,Crown,Rim,Peak,Cowl,Shirt,Coat,Collar,Belt};
void visage(U skinColor,U hairColor,U irisColor,const Frame &h,V gaze,float blink,float smile,int detail){
 const V flesh=rgb(skinColor),shade=mix(rgb(hairColor),rgb(0x1a1216),.42f);
 const V blush=mix(flesh,rgb(0xd8483a),.30f),lips=mix(flesh,rgb(0xb0303c),.42f);
 constexpr float turn[]={0,.12f,.28f,.46f,.67f,.92f,1.24f,1.6f,2.05f,2.6f,PI};
 constexpr float rough[]={0,.42f,.92f,1.6f,2.4f,PI};
 const int half=detail>1?10:5,rows=detail>1?15:7;
 sheet(h,Key().with(Face).with(skinColor).with(detail),half*2,rows,{0,-.01f,0},[&](int i,int j,V &c,float){
  int k=i-half;float t=(detail>1?turn:rough)[k<0?-k:k]*(k<0?-1:1);
  const Slice &q=skull[detail>1?j:j==7?15:2*j];
  V p=skin(cos1(t),sin1(t),q.z);
  float warm=cos1(t)>.2f?bump(ab(p.x)-.060f,.024f)*bump(p.z+.036f,.024f):0;
  c=mix(flesh,blush,warm)*(1-.17f*sm(-.118f,-.150f,q.z));
  return p;
 });
 for(int k=-1;k<=1;k+=2){
  // Ears sit behind the jaw with a folded rim.
  V x=axisX,y=axisY,z=axisZ;axisX=norm(h.f*.93f+h.r*(.36f*k));axisY=norm(cross(h.u,axisX));axisZ=h.u;
  oval(h.at(.112f*k,-.018f,-.012f),{.021f*h.s,.011f*h.s,.034f*h.s},flesh,detail>1?9:6);
  if(detail>1)oval(h.at(.119f*k,-.012f,-.009f),{.012f*h.s,.008f*h.s,.021f*h.s},mix(flesh,blush,.8f)*.86f,7);
  axisX=x;axisY=y;axisZ=z;
 }
 // Nose: bridge, rounded tip and wings.
 const int n=detail>1?9:5;
 rod(h.at(0,brow(0,.022f)-.006f,.022f),h.at(0,.119f,-.034f),.0085f*h.s,.0125f*h.s,flesh,n);
 {
  V x=axisX,y=axisY,z=axisZ;axisX=h.f;axisY=h.r;axisZ=h.u;
  oval(h.at(0,.120f,-.037f),{.0145f*h.s,.0150f*h.s,.0128f*h.s},mix(flesh,blush,.45f),n);
  if(detail>1)for(int k=-1;k<=1;k+=2)oval(h.at(.0125f*k,.110f,-.041f),{.012f*h.s,.0085f*h.s,.0088f*h.s},mix(flesh,blush,.4f),7);
  axisX=x;axisY=y;axisZ=z;
 }
 const V look={dot(gaze,h.r),dot(gaze,h.f),dot(gaze,h.u)};
 for(int k=-1;k<=1;k+=2){
  const float big=(1+.26f*bold)*shape.eyes,r=.0232f*big,extra=mx(0,r-.0292f);
  V eye={mx(.0425f,r+.0008f)*k,.0785f-.0045f*bold-.62f*extra,.006f+.002f*bold+.45f*extra};
  float upper=mix(.66f,-.42f,blink)+.22f*look.z,lower=-.56f+.13f*smile;
  if(blink<.95f){
   lid(h,eye,r,mx(-1.1f,lower-.1f),mn(1.1f,upper+.1f),rgb(0xfbf6ef)*1.04f,detail>1?8:4);
   V dir=norm(h.r*(mx(-.42f,mn(.42f,look.x))-.05f*k)+h.f+h.u*mx(-.24f,mn(.24f,look.z)));
   V side=norm(cross(dir,h.u)),top=cross(side,dir),mid=h.at(eye.x,eye.y,eye.z);
   // The iris is a shallow disc on the ball, clipped by the lids.
   auto disc=[&](float w,float depth,V a,V b){
    int m=detail>1?12:7;V hub=mid+dir*(depth*h.s);
    for(int i=0;i<m;i++){
     auto edge=[&](int i){V v=side*cos1(TAU*i/m)+top*sin1(TAU*i/m);V q=hub+v*(w*big*h.s)-dir*(w*w*15*h.s);
      float up=dot(q-mid,h.u)/h.s,hi=(r+.002f)*sin1(upper),lo=(r+.002f)*sin1(lower);
      return q+h.u*((mn(hi,mx(lo,up))-up)*h.s);};
     face(hub,edge(i),edge(i+1),tint(mix(a,b,.5f+.5f*sin1(TAU*(i+.5f)/m)),.93f));
    }
   };
   disc(.0142f,r+.0014f,rgb(0x20161a),rgb(0x20161a));
   if(detail>1)disc(.0122f,r+.0022f,rgb(irisColor)*1.12f,rgb(irisColor)*.62f);
   disc(.0068f,r+.0030f,rgb(0x0b080c),rgb(0x0b080c));
   if(detail>1){V g=mid+dir*((r+.0042f)*h.s)+top*(.0048f*h.s)-side*(.0042f*h.s);
    for(int i=0;i<6;i++)face(g,g+(side*cos1(TAU*i/6)+top*sin1(TAU*i/6))*(.0030f*h.s),g+(side*cos1(TAU*(i+1)/6)+top*sin1(TAU*(i+1)/6))*(.0030f*h.s),pack(rgb(0xffffff)));}
  }
  lid(h,eye,r+.0026f,upper,1.45f,flesh*.95f,detail>1?8:4);
  lid(h,eye,r+.0022f,-1.45f,lower,flesh*.97f,detail>1?8:4);
  if(detail>1){
   V last={};
   for(int i=0;i<=6;i++){ // lashes along the edge of the lid
    float t=(i/3.f-1)*1.32f,e=upper-.03f;V v={cos1(e)*sin1(t),cos1(e)*cos1(t),sin1(e)};
    V q=h.at(eye.x+v.x*(r+.0036f),eye.y+v.y*(r+.0036f),eye.z+v.z*(r+.0036f));
    if(i)rod(last,q,.0021f*h.s,.0021f*h.s,rgb(0x24161a),4);last=q;
   }
  }
  V arch[5];float w[]={.0036f,.0062f,.0066f,.0052f,.0014f};
  for(int i=0;i<5;i++){
   float x=.017f+(.0145f+.0012f*bold)*i,z=.0395f+.0075f*sin1(.55f*i+.2f)+.004f*smile-.004f*blink+mn(0,smile)*(.036f-.012f*i);
   z+=.004f*bold*sin1(.9f*i-.8f)+1.35f*mx(0,.0232f*shape.eyes-.0232f);arch[i]=h.at(x*k,brow(x,z)+.0025f+.002f*bold,z);w[i]*=h.s*(1+.55f*bold);
  }
  strand(arch,w,5,shade,shade,detail>1?6:4);
 }
 // Lips follow the curve of the jaw and lift at the corners with a smile.
 const int m=detail>1?9:5;
 for(int j=0;j<2;j++){
  V p[9];float w[9];
  for(int i=0;i<m;i++){
   float t=2.f*i/(m-1)-1,x=.034f*t*(1+.12f*smile),z=-.0795f+.016f*smile*t*t+(j?-.0072f:.0024f)*(1-t*t)+(j?0:.0018f*bump(ab(t)-.3f,.25f));
   p[i]=h.at(x,brow(x,z)-.0012f,z);w[i]=(.0012f+(j?.0062f:.0046f)*(1-t*t))*h.s;
  }
  strand(p,w,m,lips*(j?1.05f:.92f),lips*(j?1.05f:.92f),detail>1?7:4);
 }
 if(detail>1){
  V p[7];float w[7];
  for(int i=0;i<7;i++){
   float t=i/3.f-1,x=.036f*t*(1+.12f*smile),z=-.0800f+.016f*smile*t*t;
   p[i]=h.at(x,brow(x,z)+.0036f*(1-.6f*t*t),z);w[i]=(.0009f+.0009f*(1-t*t))*h.s;
  }
  strand(p,w,7,lips*.42f,lips*.42f,4);
 }
}
// A tuft grows out of the scalp along the surface, then tapers to a point.
void hair(const Look &l,const Frame &h,float sway,int detail){
 const V base=rgb(l.hair),light=rgb(l.streak);
 if(l.cut==Bald)return;
 const bool cap=l.hat==Brim||l.hat==Knit||l.hat==Helmet||l.hat==Cap||l.hat==Hood;
 const bool low=l.cut==Bob||l.cut==Ponytail||l.cut==Bun||l.cut==Braids;
 float volume=l.cut==Cropped?.005f:l.cut==Curls?.030f:l.cut==Swept?.021f:.015f;
 if(cap)volume=mn(volume,.010f);
 const int nu=detail>1?24:12,nv=detail>1?9:5;
 const Key key=Key().with(l).with(detail);
 sheet(h,key.with(Scalp),nu,nv,{0,-.015f,.02f},[&](int i,int j,V &col,float){
  float t=TAU*(i%nu)/nu,c=cos1(t),s=sin1(t),v=float(j)/nv;
  float side=low?.012f:-.012f,back=l.cut==Cropped||l.cut==Short||l.cut==Swept?-.088f:-.108f;
  float line=c>0?mix(side,.094f-.012f*sq(s),sm(.30f,.72f,c)):mix(side,back,sm(-.02f,-.55f,c));
  float z=line+(.150f-line)*sin1(v*PI*.5f);
  V p=skin(c,s,z),n=norm(p-V{0,-.018f,.012f});
  float comb=sin1(t*9+v*3)+.6f*sin1(t*17-v*5);
  float lift=volume*sm(0,.28f,v)*(1+.13f*comb*(l.cut!=Cropped));
  if(!cap&&(l.cut==Short||l.cut==Swept))lift+=(l.cut==Swept?.030f:.016f)*sm(.35f,.9f,c)*sm(.02f,.45f,v)*(1-.45f*v);
  if(l.cut==Curls)lift*=.86f;
  p=p+n*(lift+(v<.01f?-.002f:.0025f));
  col=mix(base,light,.16f+.13f*comb)*(.84f+.16f*sm(0,.35f,v));
  return p;
 });
 const int sides=detail>1?9:5;
 auto lock=[&](V a,V b,V c,float r){
  V p[6];float w[6];
  for(int i=0;i<6;i++){float t=.2f*i;V q=mix(mix(a,b,t),mix(b,c,t),t);p[i]=h.at(q.x,q.y,q.z);w[i]=h.s*r*(i==5?.10f:i==4?.55f:i?1.f-.06f*i:.6f);}
  strand(p,w,6,base,light,sides);
 };
 // Tall shapes: stiff spikes, a tower of hair and a short jagged crest.
 if(l.cut==Spikes&&!cap){
  const int many=detail>1?19:11;
  for(int i=0;i<many;i++){
   const float a=i*2.39996f,v=.16f+.84f*(i+.5f)/many,q=root(mx(0,1-v*v));
   const V n={q*sin1(a),q*cos1(a),v};
   if(n.y>.62f&&v<.5f)continue;
   const V root0={n.x*.092f,-.018f+n.y*.104f,.030f+n.z*.106f};
   const float tall=.135f+.105f*v+.03f*rand1(i+5);
   lock(root0,root0+V{n.x*.075f,n.y*.075f,.030f+tall*.42f},root0+V{n.x*(.150f-.06f*v),n.y*(.150f-.06f*v)-.012f,.036f+tall},.052f);
  }
 }
 if(l.cut==Jagged&&!cap)for(int i=0;i<(detail>1?16:9);i++){
  const int many=detail>1?16:9;const float a=TAU*i/many,ring=i&1?.072f:.092f;
  const V low={ring*sin1(a),-.018f+ring*1.12f*cos1(a),.098f};
  lock(low,low+V{0,0,.050f},low+V{.012f*sin1(a),.012f*cos1(a),.128f},.040f);
 }
 if(l.cut==Beehive&&!cap)sheet(h,key.with(Tower),detail>1?20:10,detail>1?10:6,{0,-.03f,.30f},[&](int i,int j,V &col,float){
  const int nu=detail>1?20:10,nv=detail>1?10:6;
  const float t=TAU*(i%nu)/nu,v=float(j)/nv,comb=sin1(t*7+v*5);
  const float w=(.126f+.018f*sin1(v*PI)-.030f*v)*root(mx(0,1-sq(sq(sq(v)))))+.0035f*comb*(1-v);
  col=mix(base,light,.2f+.16f*comb)*(.88f+.12f*v);
  return V{w*sin1(t),-.026f+w*cos1(t),.070f+.460f*v};
 });
 if(l.cut==Curls&&detail>0){
  V x=axisX,y=axisY,z=axisZ;axisX=h.r;axisY=h.f;axisZ=h.u;
  for(int i=0;i<(detail>1?30:14);i++){
   float a=i*2.39996f,v=1-(i+.5f)/(detail>1?30:14)*1.12f,q=root(mx(0,1-v*v));
   V n={q*sin1(a),q*cos1(a),v};
   if(n.y>.45f&&n.z<.52f||cap&&n.z>.1f)continue;
   V p=V{n.x*.118f,-.018f+n.y*.130f,.022f+n.z*.146f};
   float r=.034f+.008f*rand1(i+71);
   oval(h.at(p.x,p.y,p.z),{r*h.s,r*h.s,r*h.s},mix(base,light,.1f+.32f*rand1(i+9)),detail>1?7:5);
  }
  axisX=x;axisY=y;axisZ=z;
 }
 if(low&&!cap)for(int k=-1;k<=1;k+=2){ // parted fringe
  lock({.006f*k,.070f,.150f},{.074f*k,.128f,.122f},{.110f*k,.058f,.012f},.021f);
  lock({.004f*k,.040f,.158f},{.100f*k,.090f,.140f},{.121f*k,.012f,.022f},.023f);
 }
 if(l.cut==Bob)sheet(h,key.with(Falling),detail>1?16:8,5,{0,-.02f,-.05f},[&](int i,int j,V &col,float sway){
  float n=detail>1?16.f:8.f,t=1.02f+(TAU-2.04f)*i/n,v=j/5.f,c=cos1(t),s=sin1(t);
  float comb=sin1(t*11+v);
  float flare=.012f+.022f*sin1(v*PI*.8f)+.003f*comb;
  float z=mix(.075f,-.158f+.018f*c,v);
  Slice q=slice(mx(-.03f,z));
  col=mix(base,light,.20f+.17f*comb)*(1-.16f*v);
  return V{(q.w+flare)*s+sway*.01f*v,(q.f+q.b)*.5f+((q.f-q.b)*.5f+flare)*c,z};
 },false,{sway,0});
 if(l.cut==Bun){
  V x=axisX,y=axisY,z=axisZ;axisX=h.r;axisY=h.f;axisZ=h.u;
  float up=cap?-.085f:.108f,back=cap?-.150f:-.128f;
  oval(h.at(0,back,up),{.058f*h.s,.052f*h.s,.052f*h.s},mix(base,light,.22f),detail>1?11:6);
  axisX=x;axisY=y;axisZ=z;
  rod(h.at(0,back+.034f,up-.020f),h.at(0,back+.022f,up-.012f),.044f*h.s,.044f*h.s,rgb(l.trim),10);
 }
 if(l.cut==Ponytail){
  float top=cap?-.05f:.055f;
  V p[]={{0,-.130f,top},{0,-.196f,top+.012f},{.006f+.02f*sway,-.226f,top-.075f},{.010f+.05f*sway,-.212f,top-.165f},{.008f+.08f*sway,-.190f,top-.250f},{.08f*sway,-.196f,top-.305f}};
  float w[]={.024f,.040f,.046f,.041f,.026f,.003f};
  for(int i=0;i<6;i++){p[i]=h.at(p[i].x,p[i].y,p[i].z);w[i]*=h.s;}
  strand(p,w,6,base,light,sides+2);
  rod(h.at(0,-.138f,top),h.at(0,-.158f,top+.005f),.031f*h.s,.031f*h.s,rgb(l.trim),9);
 }
 if(l.cut==Braids){
  V x=axisX,y=axisY,z=axisZ;axisX=h.r;axisY=h.f;axisZ=h.u;
  for(int k=-1;k<=1;k+=2)for(int i=0;i<(detail>1?9:5);i++){
   float t=detail>1?i/8.f:i/4.f;
   V p={k*(.112f+.020f*sin1(t*PI)+.006f*(i%2?1:-1)),mix(-.045f,.072f,sm(.1f,.9f,t))+.012f*sway*t,-.045f-.245f*t};
   oval(h.at(p.x,p.y,p.z),{.025f*h.s*(1-.25f*t),.024f*h.s*(1-.25f*t),(detail>1?.024f:.040f)*h.s},mix(base,light,i%2?.36f:.08f),detail>1?7:5);
   if(t==1)oval(h.at(p.x,p.y,p.z-.022f),{.017f*h.s,.017f*h.s,.013f*h.s},rgb(l.trim),6);
  }
  axisX=x;axisY=y;axisZ=z;
 }
 if(l.beard&&l.beard<3)sheet(h,key.with(Beard),detail>1?16:8,5,{0,-.01f,-.06f},[&](int i,int j,V &col,float){
  float n=detail>1?16.f:8.f,a=2.f*i/n-1,t=a*1.62f,v=j/5.f,c=cos1(t),s=sin1(t);
  float edge=mix(-.102f,.004f,sm(.18f,1,ab(a)))+.012f*bump(ab(a)-.30f,.12f);
  float z=mix(edge,-.152f,v);
  V p=skin(c,s,z),o=norm(p-V{0,-.02f,-.05f});
  float comb=sin1(t*13+v*4),thick=(l.beard==2?.019f:.007f)*sm(0,.35f,v)*sm(1.02f,.7f,ab(a))*(1+.18f*comb);
  p=p+o*(thick+(v<.01f||ab(a)>.99f?-.003f:.002f));
  if(l.beard==2)p.z-=.030f*sm(.4f,1,v)*sm(.75f,.1f,ab(a));
  col=mix(base,light,.22f+.15f*comb)*(.92f-.10f*v);
  return p;
 });
 if(l.beard>1)for(int k=-1;k<=1;k+=2){
  float z[]={-.0560f,-.0590f,-.0655f,-.0760f,-.084f},w[]={.006f,.0105f,.0098f,.0068f,.0012f};V p[5];
  for(int i=0;i<5;i++){float x=.003f+.0122f*i;p[i]=h.at(x*k,brow(x,z[i])+.004f,z[i]);w[i]*=h.s;}
  strand(p,w,5,base,light,detail>1?7:4);
 }
}
void hat(const Look &l,const Frame &h,int detail){
 const V a=rgb(l.coat),b=rgb(l.lining),t=rgb(l.trim),ink=rgb(0x2a2630);
 const int n=detail>1?20:10;const Key key=Key().with(l).with(detail);
 // Each row: height, half width, half depth, forward offset.
 struct Row{float z,w,d,y;V c;};
 auto crown=[&](const Row *q,int m,float curl){
  sheet(h,key.with(Crown),n,m-1,{0,-.015f,.04f},[&](int i,int j,V &c,float){
   float g=TAU*(i%n)/n;const Row &r=q[j];c=r.c;
   return V{r.w*sin1(g),r.y+r.d*cos1(g),r.z+curl*(j<2||j>m?1:0)*sq(sin1(g))*r.w};
  });
 };
 if(l.hat==Brim){
  V felt=b;
  Row top[]={{.062f,.123f,.140f,-.014f,t},{.088f,.121f,.138f,-.014f,t},{.088f,.118f,.135f,-.014f,felt},{.145f,.108f,.124f,-.014f,felt},{.178f,.092f,.108f,-.012f,felt},{.186f,.060f,.074f,-.010f,felt*.95f},{.172f,.012f,.030f,-.010f,felt*.9f}};
  crown(top,7,0);
  for(int side=0;side<2;side++)sheet(h,key.with(Rim).with(side),n,2,{0,-.014f,side?.30f:-.2f},[&](int i,int j,V &c,float){
   float g=TAU*(i%n)/n,s=sin1(g),k=cos1(g),w=.112f+.056f*j;
   c=side?felt*.70f:felt*(j==2?.90f:1.f);
   return V{w*s,-.014f+(w+.018f)*k,.066f-(side?.005f:0)+.020f*sq(s)*j-.007f*j*k};
  },false);
 }else if(l.hat==Knit){
  Row q[]={{.050f,.122f,.136f,-.014f,t},{.058f,.131f,.145f,-.014f,t},{.090f,.131f,.145f,-.014f,t},{.098f,.123f,.136f,-.014f,t},{.098f,.121f,.134f,-.014f,b},{.132f,.114f,.126f,-.018f,b},{.162f,.083f,.092f,-.022f,b},{.181f,.040f,.045f,-.024f,b},{.186f,.002f,.002f,-.024f,b}};
  crown(q,9,0);
  V x=axisX,y=axisY,z=axisZ;axisX=h.r;axisY=h.f;axisZ=h.u;
  oval(h.at(0,-.024f,.206f),{.036f*h.s,.036f*h.s,.034f*h.s},t,detail>1?10:6);
  axisX=x;axisY=y;axisZ=z;
 }else if(l.hat==Cap){
  Row q[]={{.056f,.121f,.137f,-.014f,t},{.066f,.122f,.138f,-.014f,t},{.066f,.121f,.137f,-.014f,b},{.110f,.114f,.129f,-.015f,b},{.145f,.090f,.102f,-.018f,b},{.166f,.048f,.054f,-.020f,b},{.171f,.002f,.002f,-.020f,b}};
  crown(q,7,0);
  sheet(h,key.with(Peak),8,2,{0,.15f,.2f},[&](int i,int j,V &c,float){
   const float g=(i/4.f-1)*.98f,o=.5f*j;c=(j==2?t:b)*.94f;
   return V{.119f*sin1(g)*(1-.10f*o),-.014f+.134f*cos1(g)+.098f*o*root(mx(0,cos1(g))),.060f-.016f*o};
  },false);
 }else if(l.hat==Hood){
  // A deep hood drawn around the face, with a trimmed edge.
  const int nu=detail>1?22:12,nv=detail>1?9:5;
  sheet(h,key.with(Cowl),nu,nv,{0,-.02f,0},[&](int i,int j,V &c,float){
   const float g=TAU*(i%nu)/nu,v=float(j)/nv,back=PI*(.30f+.70f*v);
   const float q=sin1(back),y=.148f*cos1(back);
   c=v<.12f?t:a*(.95f+.05f*v);
   return V{.158f*q*sin1(g),y-.020f,-.008f+.180f*q*cos1(g)};
  },false);
  V last={};
  for(int i=0;i<=(detail>1?20:10);i++){
   const float g=TAU*i/(detail>1?20:10);V p=h.at(.129f*sin1(g),.066f,-.008f+.147f*cos1(g));
   if(i)rod(last,p,.020f*h.s,.020f*h.s,t,detail>1?7:5);last=p;
  }
 }else if(l.hat==Goggles){
  V last={};
  for(int i=0;i<=16;i++){
   float g=TAU*i/16;V q=h.at(.128f*sin1(g),-.014f+.143f*cos1(g),.092f+.004f*cos1(g));
   if(i)rod(last,q,.0125f*h.s,.0125f*h.s,ink,6);last=q;
  }
  for(int k=-1;k<=1;k+=2){
   V p=h.at(.044f*k,.106f,.100f),d=norm(h.f*.86f+h.r*(.26f*k)+h.u*.34f);
   rod(p,p+d*(.030f*h.s),.043f*h.s,.038f*h.s,t,14);
   rod(p+d*(.030f*h.s),p+d*(.031f*h.s),.038f*h.s,0,ink,14);
   rod(p+d*(.029f*h.s),p+d*(.036f*h.s),.032f*h.s,0,mix(rgb(0x3fb7d6),a,.2f),14);
  }
 }else if(l.hat==Headset){
  V last={};
  for(int i=0;i<=9;i++){
   float g=PI*(i/9.f)-PI*.5f;V q=h.at(.138f*sin1(g),-.020f,.006f+.168f*cos1(g));
   if(i)rod(last,q,.0105f*h.s,.0105f*h.s,ink,7);last=q;
  }
  for(int k=-1;k<=1;k+=2){
   V c=h.at(.116f*k,-.020f,-.004f);
   rod(c,c+h.r*(.028f*k*h.s),.042f*h.s,.039f*h.s,ink,12);
   rod(c+h.r*(.028f*k*h.s),c+h.r*(.035f*k*h.s),.033f*h.s,.024f*h.s,t,12);rod(c+h.r*(.035f*k*h.s),c+h.r*(.036f*k*h.s),.024f*h.s,0,t*.9f,12);
  }
  V m=h.at(.134f,.004f,-.028f),e=h.at(.086f,.092f,-.082f);
  rod(m,e,.0050f*h.s,.0045f*h.s,ink,6);rod(e,e+(h.f*.012f-h.r*.012f)*h.s,.0085f*h.s,.0075f*h.s,t,7);
 }else if(l.hat==Helmet){
  Row q[]={{.020f,.128f,.144f,-.016f,t},{.052f,.129f,.146f,-.016f,t},{.052f,.124f,.140f,-.016f,a},{.105f,.112f,.127f,-.016f,a},{.150f,.080f,.094f,-.016f,a},{.172f,.036f,.046f,-.016f,a},{.176f,.002f,.002f,-.016f,a}};
  crown(q,7,0);
  for(int k=-1;k<=1;k+=2)plate(h.at(.112f*k,.030f,-.050f),h.f*(.052f*h.s),h.u*(.084f*h.s),h.r*(.020f*k*h.s),a);
  plate(h.at(0,.132f,.012f),h.r*(.016f*h.s),h.u*(.058f*h.s),h.f*(.014f*h.s),t);
  V p[6];float w[]={.016f,.026f,.031f,.030f,.022f,.004f};
  for(int i=0;i<6;i++){float g=-.35f+.52f*i;p[i]=h.at(0,-.016f+.168f*cos1(g+.5f),.040f+.178f*sin1(g+.5f));w[i]*=h.s;}
  strand(p,w,6,b,mix(b,rgb(0xffffff),.2f),8);
 }
}
void head(const Look &l,const Frame &h,V gaze,float blink,float smile,float sway,int detail){
 if(!detail){
  V x=axisX,y=axisY,z=axisZ;axisX=h.r;axisY=h.f;axisZ=h.u;
  oval(h.at(0,-.006f,-.02f),{.104f*h.s,.112f*h.s,.140f*h.s},rgb(l.skin),7);
  oval(h.at(0,-.030f,.040f),{.121f*h.s,.124f*h.s,.124f*h.s},l.hat==Brim||l.hat==Knit||l.hat==Cap?rgb(l.lining):l.hat==Helmet||l.hat==Hood?rgb(l.coat):rgb(l.cut==Bald?l.skin:l.hair),7);
  if(!l.hat&&l.cut==Beehive)oval(h.at(0,-.026f,.27f),{.122f*h.s,.122f*h.s,.250f*h.s},rgb(l.hair),7);
  if(!l.hat&&(l.cut==Spikes||l.cut==Jagged))rod(h.at(0,-.02f,.08f),h.at(0,-.03f,l.cut==Spikes?.36f:.24f),(l.cut==Spikes?.17f:.115f)*h.s,(l.cut==Spikes?.03f:.09f)*h.s,rgb(l.hair),7);
  if(l.beard)oval(h.at(0,.030f,-.105f),{.070f*h.s,.078f*h.s,.058f*h.s},rgb(l.hair),6);
  axisX=x;axisY=y;axisZ=z;
  if(l.hat==Brim)rod(h.at(0,-.014f,.064f),h.at(0,-.014f,.076f),.222f*h.s,.214f*h.s,rgb(l.lining),9);
  return;
 }
 visage(l.skin,l.hair,l.iris,h,gaze,blink,smile,detail);
 hair(l,h,sway,detail);hat(l,h,detail);
}
// Torso sections above the hips: height, half width, half depth, offset.
struct Trunk {float z,w,d,o;};
constexpr Trunk slight[]={{-.10f,.150f,.112f,-.008f},{-.03f,.172f,.124f,-.010f},{.05f,.160f,.114f,-.004f},{.13f,.140f,.100f,.004f},{.21f,.141f,.103f,.008f},
 {.31f,.160f,.124f,.014f},{.39f,.174f,.120f,.006f},{.45f,.176f,.104f,-.004f},{.490f,.150f,.086f,-.010f},{.520f,.098f,.068f,-.012f},{.550f,.060f,.058f,-.010f}};
constexpr Trunk broad[]={{-.10f,.150f,.116f,-.004f},{-.03f,.168f,.126f,-.004f},{.05f,.166f,.126f,.002f},{.13f,.164f,.124f,.006f},{.21f,.170f,.124f,.006f},
 {.31f,.194f,.134f,.008f},{.39f,.212f,.132f,.002f},{.45f,.210f,.114f,-.006f},{.490f,.178f,.096f,-.012f},{.520f,.116f,.076f,-.014f},{.550f,.070f,.066f,-.010f}};
Trunk trunk(float build,float z){
 int i=0;while(i<9&&z>slight[i+1].z)i++;
 float t=sat((z-slight[i].z)/(slight[i+1].z-slight[i].z));
 auto m=[&](float a,float b,float c,float d){return mix(mix(a,b,t),mix(c,d,t),build);};
 const float round=shape.belly*sm(.44f,.14f,z);
 const float wide=(1+bold*(.02f+.17f*sm(.12f,.34f,z)*sm(.54f,.47f,z)))*(1+.52f*round)*mix(1,shape.shoulders,sm(.12f,.36f,z)*sm(.56f,.47f,z)),deep=(1+.10f*bold*sm(.53f,.45f,z))*(1+.95f*round);
 return {z,wide*m(slight[i].w,slight[i+1].w,broad[i].w,broad[i+1].w),deep*m(slight[i].d,slight[i+1].d,broad[i].d,broad[i+1].d),m(slight[i].o,slight[i+1].o,broad[i].o,broad[i+1].o)+.045f*round};
}
// A shirt, a coat that hangs open over it, a collar, belt and neck. The body
// frame starts at the hips with u along the spine.
void clothes(const Look &l,const Frame &b,V chin,float hem,float open,float pace,int detail){
 const V coat=rgb(l.coat),lining=rgb(l.lining),shirt=rgb(l.shirt),trim=rgb(l.trim),leather=rgb(l.boots);
 const int nu=detail>1?22:detail?12:8;
 const Key key=Key().with(l).with(shape).with(bold).with(detail);
 if(detail)sheet(b,key.with(Shirt),detail>1?18:10,10,{0,0,.2f},[&](int i,int j,V &c,float){
  int n=detail>1?18:10;float z=slight[j].z;c=z<.03f?rgb(l.trousers):shirt*(1-.12f*sm(.46f,.55f,z));const float t=TAU*(i%n)/n;const Trunk q=trunk(l.build,z);return V{q.w*sin1(t),q.o+q.d*cos1(t),z};
 });
 constexpr float at[]={0,.034f,.036f,.18f,.33f,.45f,.55f,.655f,.76f,.86f,.94f,1};
 const int nv=detail>1?11:detail?6:4;
 sheet(b,key.with(Coat).with(hem).with(open),nu,nv,{0,0,.22f},[&](int i,int j,V &c,float pace){
  float v=detail>1?at[j]:float(j)/nv,z=mix(hem,.528f,v),gap=detail?open*mix(1.f,1.45f,sm(.55f,1,v))*(1+.25f*sm(.3f,0,v)):0;
  // Two close columns on each side carry the facing, with a clean seam.
  const bool faced=detail>1&&open>.03f;const int e=i<nu-i?i:nu-i;
  float in=faced?e==0?0:e<3?.085f+.004f*(e-1):.085f+(e-2)*(PI-gap-.085f)/(nu*.5f-2):i*(TAU-2*gap)/nu;
  float t=faced&&i!=e?TAU-gap-in:gap+in,s=sin1(t),k=cos1(t);
  Trunk q=trunk(l.build,mx(-.05f,z));
  // Cloth breaks into soft folds at the waist and flares over the hips.
  float loose=sm(.02f,hem,z),fold=sin1(t*5+z*21)*.5f+sin1(t*8-z*33)*.5f;
  float pad=.017f+.052f*loose+.0042f*fold*(1-sm(.36f,.5f,z))+.006f*bump(z-.17f,.05f)+.012f*bump(z-.03f,.035f);
  float swing=loose*pace*.034f*s;
  c=coat*(1+.035f*fold);
  if(faced&&e<2)c=trim;
  if(detail>1&&j<2)c=trim;
  // A long hem hangs clear of the knees and follows the stride.
  const float skirt=sm(-.18f,-.42f,hem)*loose;
  return V{(q.w+pad+.055f*skirt)*s,q.o+(q.d+pad+(.125f+.13f*ab(pace))*skirt)*k+swing,z+.010f*loose*k};
 },false,{pace,1});
 if(!detail)return;
 // Fold-down collar and the neck that rises through it.
 const int nc=detail>1?16:9;
 sheet(b,key.with(Collar).with(open),nc,3,{0,-.01f,.52f},[&](int i,int j,V &c,float){
  float gap=mx(.16f,open*1.35f),t=gap+(TAU-2*gap)*i/nc,s=sin1(t),k=cos1(t);
  float w[]={.082f,.092f,.114f,.128f},z[]={.522f,.572f,.566f,.520f};
  float m=1+.13f*l.build;
  c=j<2?lining*.85f:lining;
  return V{w[j]*m*s,-.012f+w[j]*m*.86f*k,z[j]-.018f*k};
 },false);
 V neck=b.at(0,-.010f,.505f);
 V col=rgb(l.skin)*.93f;
 figure::Band throat[]={{0,.060f+.012f*l.build,.058f+.010f*l.build,0,col},{root(dot(chin-neck,chin-neck))*.5f,.052f+.012f*l.build,.052f+.010f*l.build,0,col*.95f},{root(dot(chin-neck,chin-neck)),.054f+.010f*l.build,.056f+.010f*l.build,0,col*.84f}};
 figure::loft(neck,norm(chin-neck),b.r,throat,3,detail>1?12:7);
 // Belt with a buckle.
 sheet(b,key.with(Belt),nu,3,{0,0,.03f},[&](int i,int j,V &c,float){
  float t=TAU*(i%nu)/nu;Trunk q=trunk(l.build,.03f);float pad=j==0||j==3?.004f:.013f;c=leather;
  return V{(q.w+pad)*sin1(t),q.o+(q.d+pad)*cos1(t),j<2?.012f:.050f};
 });
 if(detail>1){
  Trunk q=trunk(l.build,.03f);
  plate(b.at(0,q.o+q.d+.010f,.031f),b.r*.030f,b.u*.025f,b.f*.010f,rgb(0xe3b04b));
  plate(b.at(0,q.o+q.d+.018f,.031f),b.r*.016f,b.u*.012f,b.f*.004f,leather);
  for(int k=-1;k<=1;k+=2){
   // Chest pocket flaps and hand pockets keep the coat from reading as a shell.
   for(int j=0;j<2;j++){
    float z=j?.325f:.035f,t=(j?.62f:.92f);Trunk q=trunk(l.build,z);
    V n=norm(b.r*(sin1(t)*k)+b.f*cos1(t)),side=norm(cross(b.u,n));
    V p=b.at((q.w+(j?.017f:.026f))*sin1(t)*k,q.o+(q.d+(j?.017f:.026f))*cos1(t),z);
    plate(p,side*(j?.036f:.044f),b.u*(j?.030f:.036f),n*.008f,coat*.93f);
    plate(p+b.u*(j?.021f:.024f)+n*.006f,side*(j?.038f:.046f),b.u*.012f,n*.007f,lining);
   }
  }
 }
}
// Two joints, a cuffed sleeve and a bare or gloved hand.
void arm(const Look &l,V a,V b,V c,V side,int k,V palm,float curl,V grip,float radius,int detail,bool gloved){
 const V coat=rgb(l.coat),trim=rgb(l.trim),hide=gloved?rgb(l.boots):rgb(l.skin);
 const float w=(1+.16f*l.build)*(1+.18f*bold);
 const int n=detail>1?11:detail?7:5;
 figure::limb(a,b,side,.066f*w,.050f*w,1.02f,.003f,coat,coat*.98f,n);
 V d=c-b;float len=root(dot(d,d));V axis=norm(d),out=figure::across(side,axis,V{0,0,1});
 figure::Band q[]={{-.030f,.034f*w,.034f*w,0,coat},{-.012f,.049f*w,.049f*w,0,coat},{.10f*len,.052f*w,.051f*w,0,coat},{.36f*len,.051f*w,.049f*w,0,coat},{.74f*len,.045f*w,.043f*w,0,coat},
  {.74f*len,.051f*w,.049f*w,0,trim},{.90f*len,.049f*w,.047f*w,0,trim},{.90f*len,.032f*w,.028f*w,0,hide},{len+.010f,.029f*w,.024f*w,0,hide}};
 figure::loft(b,axis,out,q,9,n);
 const figure::Glove g={hide,mix(hide,rgb(gloved?l.trim:0xd8483a),gloved?.35f:.16f),gloved?trim:hide*.96f,mix(.94f,1.10f,l.build)*(1+.26f*bold),detail>1&&dot(c-(eye-modelTile),c-(eye-modelTile))<sq(3.2f),!gloved};
 if(!detail){V x=axisX,y=axisY,z=axisZ;axisX={1,0,0};axisY={0,1,0};axisZ={0,0,1};oval(c+axis*.055f,{.046f,.046f,.052f},hide,5);axisX=x;axisY=y;axisZ=z;return;}
 if(dot(grip,grip)>.01f)figure::grip(c,grip,b,radius,k,g);
 else figure::open(c+axis*(.052f*g.size),axis,palm,curl,k,g,b);
}
void leg(const Look &l,V a,V b,V c,V toe,V r,int detail){
 const V cloth=rgb(l.trousers),hide=rgb(l.boots),trim=rgb(l.trim);
 const float w=(1+.10f*l.build)*(1+.12f*bold);const int n=detail>1?11:detail?7:5;
 // A stride presses the thigh against a skirt, so it wears the same cloth.
 const V thigh=shape.hem>.28f?rgb(l.coat):cloth,knee=shape.hem>.42f?thigh:cloth;
 figure::limb(a,b,toe,.086f*w,.062f*w,1.03f,-.004f,thigh,thigh,n);
 V d=c-b;float len=root(dot(d,d));V axis=norm(d),out=figure::across(r,axis,toe);
 float back=dot(cross(axis,out),toe)>0?-1.f:1.f;
 figure::Band q[]={{-.040f,.040f*w,.040f*w,0,knee},{-.014f,.060f*w,.060f*w,0,knee},{.10f*len,.061f*w,.062f*w,0,knee},{.30f*len,.062f*w,.067f*w,.009f*back,cloth},
  {.52f*len,.060f*w,.063f*w,.006f*back,cloth},{.52f*len,.067f*w,.070f*w,.006f*back,trim},{.57f*len,.067f*w,.070f*w,.006f*back,trim},{.57f*len,.063f*w,.066f*w,.004f*back,hide},{.84f*len,.054f*w,.056f*w,0,hide},{len+.02f,.052f*w,.056f*w,0,hide}};
 figure::loft(b,axis,out,q,10,n);
 V high=norm(cross(r,toe));if(dot(high,axis)>0)high=high*-1;
 figure::boot(c,toe,high,r,(.90f+.08f*l.build)*(1+.17f*bold),hide,mix(hide,rgb(0x0c0a0c),.55f),mix(hide,trim,.12f));
}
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
void disguise(int slot){
 guise=guises[slot].on?guises+slot:nullptr;
 wornSkin=guise?guise->look.skin|0xff000000u:0;wornMask=guise&&guise->mask;
 if(guise)guestLivery=wear(guise->look);
}
void mask(const Frame &g,V gaze,float pace,int detail); // trolls, in outposts.h
void explorer(V o,V hip,V r,V u,V gaze,float pace,bool bareHead){
 Look l=guise?guise->look:crew[chosen];l.skin=skinTone(11,pilot[40])&0xffffff;
 Shaped mine(guise?guise->shape:Shape{});
 V spine=o-hip;const float z=root(dot(spine,spine))/.82f;spine=norm(spine);
 const float wide=mix(1.30f,1.17f,l.build);
 V f=norm(cross(spine,r));r=norm(cross(f,spine));
 Frame b={hip,r*wide,f*1.14f,spine*(1.09f*z),1};
 V d=o-(eye-modelTile);const int detail=dot(d,d)<sq(closeUp())?2:1;
 Frame h;h.p=o-u*.052f;h.s=1.13f;
 h.f=norm(gaze);h.r=norm(cross(h.f,u));h.u=cross(h.r,h.f);
 if(guise){
  // A large head grows up from the same neck.
  h.p=h.p+u*(.17f*(guise->head*guise->tall-1));h.s*=guise->head;
  h.r=h.r*guise->wide;h.u=h.u*guise->tall;
 }
 const float shut=sm(.988f,.998f,cos1(T*1.21f+chosen*1.7f));
 clothes(l,b,h.at(0,-.022f,-.080f),guise?guise->hem:-.12f,guise?guise->open:.30f,pace,detail);
 if(guise&&guise->mask){if(bareHead)mask(h,norm(gaze),pace,detail);}
 else if(bareHead)head(l,h,norm(gaze),shut,guise?guise->smile:.62f,.5f*pace+.12f*sin1(T*1.4f+chosen),detail);
 V x=axisX,y=axisY,w=axisZ;axisX=b.f;axisY=b.r;axisZ=b.u;
 const V ink=rgb(0x2a2630),trim=rgb(l.trim),canvas=mix(rgb(l.trousers),rgb(l.lining),.28f);
 for(int k=-1;k<=1;k+=2){
  oval(b.at(.226f/wide*k,-.006f,.455f),{.080f,.084f,.074f},rgb(l.coat),11);
  V p[]={b.at(.105f*k,-.10f,.485f),b.at(.112f*k,.02f,.512f),b.at(.118f*k,.128f,.420f),b.at(.128f*k,.150f,.300f),b.at(.150f*k,.105f,.180f),b.at(.160f*k,-.07f,.120f)};
  float s[]={.019f,.019f,.019f,.019f,.017f,.015f};
  strand(p,s,6,ink,ink,6);
  V clip=b.at(.121f*k,.158f,.370f);plate(clip,b.r*.022f,b.u*.014f,b.f*.012f,trim);
 }
 // Day pack with a top roll, pocket and side bottle.
 oval(b.at(0,-.190f,.275f),{.090f,.128f,.185f},canvas,12);
 oval(b.at(0,-.248f,.190f),{.052f,.092f,.080f},canvas*.86f,10);
 rod(b.at(-.150f,-.195f,.475f),b.at(.150f,-.195f,.475f),.054f,.054f,rgb(l.coat)*.92f,11);
 for(int k=-1;k<=1;k+=2){oval(b.at(.150f*k,-.195f,.475f),{.046f,.014f,.049f},trim,9);
  rod(b.at(.080f*k,-.195f,.475f),b.at(.096f*k,-.195f,.475f),.057f,.057f,ink,10);}
 rod(b.at(.140f,-.180f,.130f),b.at(.140f,-.180f,.270f),.032f,.032f,trim,9);rod(b.at(.140f,-.180f,.270f),b.at(.140f,-.180f,.300f),.020f,.018f,ink,8);
 axisX=x;axisY=y;axisZ=w;
}
}
