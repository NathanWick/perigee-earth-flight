// Local damage is independent of the short shake animation. Finished trees
// use the existing shared felling journal. No geometry is stored per frame.
float angleOf(float y,float x);
namespace stand {
void grain(int start,int kind);void wrap(int start,U bark,int column,int sides,float length,bool far);
// A tree's own turn, kept through every change of detail and every cut.
float turn(U id){return rand1(id+10)*TAU;}
// Shape numbers shared with public/trees.js. A trunk is one straight cone.
struct Trunk {float lean,top,low,high;};
// A giant is thick for most of its height and ends in a blunt, weathered top.
Trunk trunk(int kind,float ht=0){
 if(ht>21)return {0,.93f,.0223f,.0062f};
 if(!kind||kind==8||kind==15)return {0,1,.0223f,.0012f};
 if(kind==1)return {0,.52f,.031f,.021f};
 if(kind==2||kind==7||kind==9)return {.16f,.93f,.024f,.014f};
 return {.024f,kind==10?.76f:.68f,.030f,.012f};
}
}
namespace grove {
constexpr int sides=20,rings=48;
// A deterministic girth on the original forest coordinates. Keep the
// home grove and nest saplings compatible with old builds.
bool redwood(float ht){return ab(ht-20.46f)<.005f;}
// The giants of source/sequoia.h, 48 to 86 m tall once they are grown.
bool giant(float ht){return ht>21;}
float girth(float x,float y,float ht){
 if(redwood(ht))return 1.78f;
 if(giant(ht))return mix(1.3f,1.72f+.62f*rand1(seed(fl(x),fl(y))+03571),sm(21,45,ht));
 if(ht<4||x*x+y*y<10000)return 1;
 float t=rand1(seed(fl(x),fl(y))+03571);
 return .94f+.69f*t*t;
}
API(cutResistance) int resistance(float x,float y,float ht){
 return 2+int(fl(ht*girth(x,y,ht)/8));
}
struct Scar{float depth[sides],height;};
struct Notch{int x,y;bool used;int n;float height;Scar marks[rings];};
int layer(Notch &m,float z){
 int k=0;
 while(k<m.n&&m.marks[k].height<z-.045f)k++;
 if(k<m.n&&m.marks[k].height<=z+.045f)return k;
 if(m.n==rings)return -1;
 for(int i=m.n;i>k;i--)m.marks[i]=m.marks[i-1];
 m.marks[k]={{},z};m.n++;return k;
}
API(cutLayers) int cutLayers(float x,float y);

Notch marks[2048];int marked;
Notch* findMark(int x,int y,bool add){
 U slot=seed(x,y)&2047;
 for(int i=0;i<2048;i++){
  auto &m=marks[(slot+i)&2047];
  if(!m.used){
   if(!add)return nullptr;
   m={x,y,true,{}};marked++;return &m;
  }
  if(m.x==x&&m.y==y)return &m;
 }
 return nullptr;
}
int cutLayers(float x,float y){
 auto *m=findMark(fl(x),fl(y),false);return m?m->n:0;
}
API(setCut) void setCut(float x,float y,float z){
 if(z<.18f||z>4.f)return;
 auto &cut=cell(fl(x),fl(y));
 if(cut.used)cut.height=z;
 else if(auto *m=findMark(fl(x),fl(y),true))m->height=z;
}
API(cutHeight) float atHeight(float x,float y){
 auto &cut=cell(fl(x),fl(y));
 if(cut.used&&cut.height)return cut.height;
 auto *m=marked?findMark(fl(x),fl(y),false):nullptr;
 return m&&m->height?m->height:kerf;
}
API(clearNotches) void resetMarks(){
 if(marked){memset(marks,0,sizeof marks);marked=0;stored=false;++treeStamp;}
}
API(notch) float notch(float x,float y,float dir,float strength){
 Notch *history=findMark(fl(x),fl(y),true);if(!history)return -1;
 float score=0;
 bool fine=strength<0;
 int band=layer(*history,atHeight(x,y));if(band<0)return -1;
 auto *m=&history->marks[band];
 for(int j=0;j<sides;j++){
  // The wedge faces the actual axe strike. Working round the tree cuts
  // the opposite side without rotating or erasing the first cut.
  float dot=-cos1(dir-TAU*j/sides);
  // Penetration belongs to this part of the actual mesh. A light
  // engraving stroke removes a narrower sliver from the same surface.
  float bite=sm(fine?.853f:.48f,.962f,dot)*ab(strength);
  m->depth[j]=mn(.92f,m->depth[j]+.92f*bite);
  if(dot>.962f)score=mx(score,m->depth[j]/.92f);
 }
 touch(x,y);return score;
}
// A blade removes a wedge. The profile is the maximum of all the
// wedges at this angle. A new strike cannot put wood back into a cut.
// The two slopes are linear, so only tips, edges and crossings matter.

struct Section {
 // Besides the marks there is room for the ends, a collar and the folds.
 static constexpr int most=4*rings+16;
 float height[most],depth[most];int count;
 void split(float z){
  if(z<=height[0]||z>=height[count-1])return;
  int k=1;while(height[k]<z)k++;
  if(height[k]-z<.001f||z-height[k-1]<.001f)return;
  float f=(z-height[k-1])/(height[k]-height[k-1]);
  for(int i=count;i>k;i--){height[i]=height[i-1];depth[i]=depth[i-1];}
  height[k]=z;depth[k]=mix(depth[k-1],depth[k+1],f);count++;
 }
 void add(float z,float d){
  if(count&&z<=height[count-1]+.00001f)return;
  height[count]=z;depth[count++]=d;
 }
};
// `j` may lie between two columns of the marks: thick trunks have finer sides.
void profile(Section &s,Notch *m,float j,float lo,float hi,float width){
 const int one=int(j)%sides,two=(one+1)%sides;const float part=j-fl(j);
 int n=m?m->n:0;
 float a[rings+2],b[rings+2];
 a[0]=lo;b[0]=0;
 for(int i=0;i<n;i++){
  const auto &w=m->marks[i];
  a[i+1]=w.height;b[i+1]=mix(w.depth[one],w.depth[two],part);
 }
 a[n+1]=hi;b[n+1]=0;
 // Extend the deeper flank of each V across shallower nearby hits.
 for(int i=2;i<=n;i++)b[i]=mx(b[i],b[i-1]-(a[i]-a[i-1])/width);
 for(int i=n-1;i>=1;i--)b[i]=mx(b[i],b[i+1]-(a[i+1]-a[i])/width);
 auto amount=[&](float z){
  float d=0;
  for(int i=1;i<=n;i++)d=mx(d,b[i]-ab(z-a[i])/width);
  return d;
 };
 s.count=0;s.add(lo,amount(lo));
 for(int i=0;i<=n;i++){
  // Skip marks outside the surviving piece, but keep their flanks.
  float u=i?a[i]:mn(lo,a[1]),v=i<n?a[i+1]:mx(hi,a[i]);
  if(v<=lo||u>=hi)continue;
  float end=u+b[i]*width,start=v-b[i+1]*width;
  if(end<start){
   if(end>lo&&end<hi)s.add(end,0);
   if(start>lo&&start<hi)s.add(start,0);
  }else if(i>0&&i<n){
   float mid=(end+start)*.5f;
   if(mid>lo&&mid<hi)s.add(mid,mx(0,(end-mid)/width));
  }
  if(i<n&&v>lo&&v<hi)s.add(v,b[i+1]);
 }
 s.add(hi,amount(hi));
}

// The kind of bark a trunk is wearing, for the graphics card. Below zero the
// wood keeps plain colours.
int barkKind=-1;
// Bearing of one root flare. The other four are spaced evenly.
float roots=-.14f;
// Half the height of a V cut that goes all the way in. A giant would need a
// wedge as tall as a door, so its cuts are flatter for their depth.
float wedge(float r){return r>1?.42f+.07f*r:mn(.36f,.083f+.88f*r);}
// The folds and the burnt hollow at the foot of a giant, the same numbers as
// `folds`, `lobe` and `hollow` in public/trees.js. `pick` is the shape it grew.
struct Folds {
 float ht=0;int pick=0;
 float lobe(float a)const{constexpr float n[]={8,9,7};return sq(.5f+.5f*cos1(n[pick]*a+.9f*sin1(2*a+1)));}
 float hollow(float a,float z)const{
  constexpr float tops[]={.012f,.07f,.03f};
  const float top=tops[pick],t=sat(1-z/top),open=::root(t);
  if(z>=top)return 0;
  const float near=ab(angleOf(sin1(a-1.3f),cos1(a-1.3f)));
  return (1-sm(.22f*open,.62f*open+.05f,near))*sm(0,.3f,t);
 }
 float wide(float a,float z)const{
  const float k=sat(1-z/.055f),up=sat(1-z/.45f);
  return (1+k*k*(.13f+.40f*lobe(a))+up*.07f*(lobe(a)-.4f)+.02f*sin1(3*a+z*40))*(1-.42f*hollow(a,z));
 }
 float shade(float a,float z)const{return mix(.62f,1,sm(-.02f,.06f,z))*mix(1,.12f,hollow(a,z))*mix(1,.72f+.4f*lobe(a),sat(1-z/.5f));}
};
Folds folds;
void trunk(V base,V top,float r0,float r1,V bark,int n,float z,float d,bool stump=false){
 float x=base.x+modelTile.x,y=base.y+modelTile.y;
 auto cut=!walkTrees::baking&&marked&&d<(folds.ht?1600:90)?findMark(fl(x),fl(y),false):nullptr;
 if(!stump&&!severed&&(!cut||!cut->n)){
  // Retain the round silhouette through the branch and crown transitions.
  float lod=d/treeScale();
  const int segments=lod<9?sides:lod<32?14:lod<68?10:lod<140?8:6;
  const int start=count;
  rod(base,top,r0,r1,bark,shadowPass?n:segments,true);
  if(barkKind>=0&&!shadowPass)stand::grain(start,barkKind);
  return;
 }
 if(stump){
  auto &root=cell(fl(x),fl(y));
  root.cx=x;root.cy=y;root.radius=r0;broadest=mx(broadest,r0);
 }
 bool chipped=stump&&cell(fl(x),fl(y)).chipped;
 float kerf=mn(top.z-z-.001f,atHeight(x,y)*(chipped?.51f:1.f));
 float lo=severed?kerf:base.z-z,hi=stump?kerf:top.z-z;
 if(hi<=lo)return;
 auto along=[&](float t){return sat((z+t-base.z)/(top.z-base.z));};
 V center=mix(base,top,along(kerf));
 if(bend)pivot=center;
 // Root flares are part of the same bark mesh as the V cut. Separate
 // cylinders used to protrude through low wounds and leave open ends.
 const bool foot=!severed&&(stump||cut)&&d<90&&!folds.ht;
 const int around=!folds.ht?sides:d<60?72:d<250?36:18;
 const float collar=mn(r0*1.48f,mx(.035f,hi*.63f));
 V lastFoot={},bottom={base.x,base.y,base.z-.12f};
 // Each angular column is evaluated just once. Stitch neighbouring
 // profiles in height order, including asymmetric strikes around a trunk.
 Section columns[2];V verts[2][Section::most],lastRim={};
 for(int i=0;i<=around;i++){
  int j=i%around;
  float yaw=j*TAU/around;
  V normal={cos1(yaw),sin1(yaw),0};
  auto &s=columns[i&1],&prev=columns[(i+1)&1];
  V *p=verts[i&1],*q=verts[(i+1)&1];
  profile(s,cut,j*float(sides)/around,lo,hi,wedge(r0));
  if(folds.ht){
   constexpr float bends[]={0,.012f,.025f,.04f,.055f,.1f,.2f,.32f,.45f};
   for(float t:bends)s.split(t*folds.ht);
  }
  float flare=0;
  if(foot){
   s.split(0);s.split(.42f*collar);s.split(collar);
   float flute=.5f+.5f*cos1(5*(yaw-roots));
   flare=.16f+.38f*flute*flute+.045f*rand1(451+j);
  }
  for(int k=0;k<s.count;k++){
   float f=along(s.height[k]);
   float r=mix(r0,r1,f)*(1-s.depth[k]);
   if(folds.ht)r*=folds.wide(yaw-roots,s.height[k]/folds.ht);
   if(foot)r*=1+flare*sq(sat(1-s.height[k]/collar))*(1-s.depth[k]);
   p[k]=mix(base,top,f)+normal*r;
  }
  if(foot){
   float X0=p[0].x+modelTile.x,Y0=p[0].y+modelTile.y;
   float soil=shadowPass?terrainZ(X0,Y0):groundAt(X0,Y0);
   // Extend each root straight into its own patch of soil. Keep the
   // lower ring below the next profile even on a steep downhill side.
   p[0].z=mn(p[1].z-.04f,soil-.12f);
   p[0].x=p[1].x;p[0].y=p[1].y;
   if(i)surface(bottom,p[0],lastFoot,bark*.56f);
   lastFoot=p[0];
  }
  if(chipped){
   float bite=sm(.43f,.98f,-normal.y);
   V &edge=p[s.count-1];
   edge=center+(edge-center)*(.97f-.14f*bite);
   edge.z+=mn(.17f*hi,.08f*r0)*(normal.x-.55f*bite);
  }
  if(i){
   int a=0,b=0;
   while(a+1<prev.count||b+1<s.count){
    bool left=b+1==s.count||(a+1<prev.count&&prev.height[a+1]<=s.height[b+1]);
    // At equal heights the bark side goes first. The other way round, the cut
    // would reach down to the roots in one long splinter.
    if(left&&b+1<s.count&&prev.height[a+1]==s.height[b+1])left=ab(prev.depth[a+1]-prev.depth[a])<=ab(s.depth[b+1]-s.depth[b]);
    float delta=left?prev.depth[a+1]-prev.depth[a]:s.depth[b+1]-s.depth[b];
    V shade=bark;
    if(foot){
     float level=(prev.height[a]+s.height[b]+(left?prev.height[a+1]:s.height[b+1]))/3;
     shade=shade*((.86f+.21f*rand1(j+47))*(.69f+.31f*sm(-.08f,collar,level)));
    }
    if(folds.ht)shade=shade*folds.shade(yaw-roots,mx(0,(prev.height[a]+s.height[b])*.5f/folds.ht));
    if(ab(delta)>.0001f){
     float bite=mx(mx(prev.depth[a],s.depth[b]),left?prev.depth[a+1]:s.depth[b+1]);
     shade=mix(rgb(delta>0?0xfbc377:0xe69d60),rgb(0x97451f),bite*.78f)*(.94f+.12f*rand1(j+32));
     // The heart of a redwood is red, with a pale rim under the bark.
     if(folds.ht)shade=mix(shade,rgb(delta>0?0xc9714a:0xb05c3c),sm(.02f,.12f,bite))*(.93f+.14f*rand1(j*7+a+b));
    }
    const int start=count;
    surface(q[a],p[b],left?q[a+1]:p[b+1],shade);
    if(barkKind>=0&&!shadowPass&&ab(delta)<=.0001f)stand::grain(start,barkKind);
    if(left)a++;else b++;
   }
  }
  if(!stump&&!severed)continue;
  V edge=p[stump?s.count-1:0];
  if(i){
   if(folds.ht){
    // Many rings, pale only at the rim. Both ends show them.
    constexpr int count=16;
    V a=lastRim,b=edge;
    for(int l=1;l<=count;l++){
     const float w=1-(l-.45f*rand1(l+90))/count;
     V u=l<count?mix(center,lastRim,w):center,v=l<count?mix(center,edge,w):center;
     V tone=l<2?rgb(0xe9b57c):mix(rgb(l&1?0xbb6640:0xcf7d52),rgb(0x9c4d31),.6f*float(l)/count);
     if(severed){surface(u,b,a,tone);if(l<count)surface(u,v,b,tone);}
     else{surface(a,b,u,tone);if(l<count)surface(u,b,v,tone);}
     a=u;b=v;
    }
   }else if(severed)surface(center,edge,lastRim,rgb(0xe7a457));
   else{
    constexpr float widths[]={1,.9f,.71f,.65f,.43f,.37f,.12f};
    constexpr U grain[]={0xe39953,0xffd58a,0xc98946,0xf7bd70,0xcf8544,0xffcf83};
    V a=lastRim,b=edge;
    for(int l=1;l<7;l++){
     V u=mix(center,lastRim,widths[l]),v=mix(center,edge,widths[l]);
     surface(a,b,u,rgb(grain[l-1]));surface(u,b,v,rgb(grain[l-1]));a=u;b=v;
    }
    surface(center,a,b,rgb(0xd8884a));
   }
  }
  lastRim=edge;
 }
}
}
