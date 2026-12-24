// Crops for the farms. Low rows with real height stay in the retained
// village layer at every distance. Close to the player, individual plants
// grow out of those rows in the wind layer, so nothing swaps or pops.
float angleOf(float,float);
namespace farmland {
struct Habit {float pitch,step,height,half,crown;U side,top;};
// Row spacing, plant spacing, row height, half width, crown width share.
constexpr Habit habits[Kinds]={{},{},{},{},{},
 {.78f,.36f,.34f,.24f,.55f,0x5f9a35,0x93c04a}, // rice
 {1.7f,.3f,.78f,.62f,.66f,0x2c5a2b,0x5b9440}, // tea
 {.62f,.24f,.66f,.27f,.8f,0xb48c3c,0xe3bd5c},  // wheat
 {.8f,.34f,.8f,.24f,.7f,0x5f7434,0x9c4a34},    // millet
 {.8f,.56f,.2f,.27f,.6f,0x4f8a55,0x8fbd76},    // cabbage
 {.6f,.3f,.17f,.2f,.5f,0x4a8a31,0x74ad3f},     // carrot
 {1.7f,.95f,.2f,.55f,.6f,0x3f7a34,0x5f9440},   // pumpkin
 {1.05f,.62f,1.12f,.22f,.7f,0x44762f,0x6f8f35},// sunflower
 {.95f,.32f,.36f,.3f,.7f,0x5d7852,0x8b6fc0},   // lavender
 {.95f,.42f,1.35f,.26f,.7f,0x3f7a2e,0x7ca03c}, // corn
};
bool planted(int kind){return kind>=Rice;}
// A row breaks where it has been dug, built over, burned or driven flat.
bool standing(float x,float y){
 return !modified(fl(x),fl(y))&&sculpt::offset(x,y)>-.04f&&!sculpt::worked(fl(x),fl(y))&&
        regions::cover(x,y)!=1&&!impactArea(x,y);
}
bool wetRoot(int kind,float u,float v){return kind!=Rice||paddy(u,v)<-.42f;}
// Every plant has an address: its plot, its row and its place in the row.
// One that has been picked or eaten leaves a gap until it has grown back.
// public/farmland.js keeps the clock and the save. A gap holds the growth
// it last reported, 0 for a bare stalk and 1 for a plant ready to pick.
struct Gap {U key;float x,y,grown,shown;};
constexpr int gapLimit=4096,gapSlots=16384;
Gap gaps[gapLimit];int nGaps;
short gapAt[gapSlots]; // index + 1, open addressing
// Counts the changes in every square of greens.h, which draws the plants.
U touched[4096];
int patch(int i,int j){return (i&63)|(j&63)<<6;}
void touch(float x,float y){++touched[patch(fl(x/12),fl(y/12))];}
U address(int plot,int row,int place){return U(plot)|U(row+64)<<6|U(place)<<17;}
int gapSlot(U key){
 int s=hash(key)&(gapSlots-1);
 while(gapAt[s]&&gaps[gapAt[s]-1].key!=key)s=(s+1)&(gapSlots-1);
 return s;
}
float grown(U key){if(!nGaps)return 1;int i=gapAt[gapSlot(key)];return i?gaps[i-1].grown:1;}
// Straight rows run along the longer side. Tea follows the contours.
struct Row {V a,b;B kind,every;bool alive;short nicks;};
constexpr int rowCapacity=16384;
Row rows[rowCapacity];
int nRows,rowSite=-2;U rowRevision,rowFields;
V stand(float u,float v){float x=X0+v,y=Y0+u;return {x,y,level(x,y)};}
void contour(const Plot &p,int kind){
 auto &h=habits[kind];
 const float w=kind==Rice?1.17f:h.pitch,seg=kind==Rice?3.1f:3.6f;
 int k=0;
 for(float s=0;s<(length-shelf)/w;s++,k++)for(float v=p.v-p.d;v<p.v+p.d-.1f;v+=seg){
  // Follow the riser above, measured across the slope.
  auto at=[&](float b){return shelf+s*w-7*sin1(.041f*b+.6f)-3.2f*sin1(.103f*b+2);};
  float b=mn(p.v+p.d,v+seg),u0=at(v),u1=at(b);
  auto fits=[&](float u,float t){
   if(ab(u-p.u)>p.w||ab(t-p.v)>p.d||(kind==Rice&&ab(t-72)<3.2f))return false;
   if(!wetRoot(kind,u,t))return false;
   float g=station(u,t);g=(g-fl(g))*run;
   return kind==Rice||(g>1&&g<run-2.2f);
  };
  if(!fits(u0,v)||!fits(u1,b)||nRows>=rowCapacity)continue;
  rows[nRows++]={stand(u0,v),stand(u1,b),B(kind),B(k%4),true,0};
 }
}
// Count the gaps along each row, so an untouched row costs nothing extra.
void nick(const Gap &g,int by){
 for(int i=0;i<nRows;i++){
  auto &r=rows[i];float x=(r.a.x+r.b.x)*.5f-g.x,y=(r.a.y+r.b.y)*.5f-g.y;
  if(x*x+y*y<16)r.nicks+=by;
 }
}
void survey(){
 if(rowSite==site&&rowFields==U(count)+U(fl(X0))*97+U(fl(Y0))*31){
  if(rowRevision==revision)return;
 }else{
  nRows=0;rowSite=site;rowFields=U(count)+U(fl(X0))*97+U(fl(Y0))*31;
  for(int i=0;i<count;i++){
   auto &p=plots[i];if(!planted(p.kind))continue;
   if(p.kind==Rice||p.kind==Tea){contour(p,p.kind);continue;}
   auto &h=habits[p.kind];
   bool along=p.w>=p.d;float across=(along?p.d:p.w)-.35f,span=(along?p.w:p.d)-.3f;
   int n=int(2*across/h.pitch),cuts=int(2*span/6)+1;
   for(int j=0;j<=n;j++)for(int k=0;k<cuts&&nRows<rowCapacity;k++){
    float c=(j-.5f*n)*h.pitch,a=-span+2*span*k/cuts,b=-span+2*span*(k+1)/cuts;
    rows[nRows++]={along?stand(p.u+a,p.v+c):stand(p.u+c,p.v+a),
                   along?stand(p.u+b,p.v+c):stand(p.u+c,p.v+b),B(p.kind),B(j%4),true,0};
   }
  }
  for(int i=0;i<nGaps;i++)nick(gaps[i],1);
 }
 rowRevision=revision;
 for(int i=0;i<nRows;i++){
  auto &r=rows[i];V m=(r.a+r.b)*.5f;
  r.alive=standing(m.x,m.y)&&standing(r.a.x,r.a.y);
  if(r.alive){float drop=sculpt::offset(m.x,m.y);r.a.z=level(r.a.x,r.a.y)+drop;r.b.z=level(r.b.x,r.b.y)+drop;}
 }
}
float reachOf(){return gpu?mix(200,340,sat(rangeScale-1)):130;}
void rowsDraw(){
 if(site<0||shadowPass)return;
 const float far=mx(reachOf(),h>60?1.35f*mn(h,detailTop):0);
 float u=Y-Y0,v=X-X0,off=mx(mx(-u,u-length),mx(0,ab(v)-width));
 if(off>far||h>detailTop)return;
 survey();
 float old=fade;
 for(int i=0;i<nRows&&::count<CAP-140000;i++){
  auto &r=rows[i];if(!r.alive)continue;
  V m=(r.a+r.b)*.5f;
  float d2=sq(m.x-eye.x)+sq(m.y-eye.y)+sq(m.z-eye.z);
  if(d2>far*far)continue;
  float d=root(d2);auto &q=habits[r.kind];
  // Neighbouring rows merge into broader ones as they close up in view.
  int merge=d>95?4:d>45?2:1;
  if(r.every%merge||!visible(m,4.2f))continue;
  space(m,0,1,d);
  // Where single plants are drawn, the row under them is only its litter.
  // It rises as they thin out.
  // From the air a plant hides less of the ground, so the row is green sooner.
  const bool planted=greens::live&&gpu;const float up_=mx(0,h-4);
  const float full=planted?sm(30,76,d+1.7f*up_):1,rise=planted?mix(.10f,1,sm(30,76,d+.35f*up_)):1;
  float shrink=sm(far,.84f*far,d),tall=q.height*shrink*rise,half=q.half*(merge==1?1:merge*.86f);
  V f=norm(r.b-r.a),side=norm(V{-f.y,f.x,0}),up={0,0,tall};
  float white=winterCover(m.x,m.y),tone=.9f+.2f*rand1(i*733+9);
  V low=mix(rgb(q.side)*tone,rgb(0xdfe9ec),.3f*white),high=mix(rgb(q.top)*tone,rgb(0xeef5f6),.72f*white);
  if(planted){
   // Tilled soil and old leaves close by, the crop's own colours far off.
   const float bare=.82f*(1-full);const V earth=mix(rgb(0x6a5839)*tone,rgb(0xe4ecee),.6f*white);
   low=mix(low,earth*.9f,bare);high=mix(high,earth,bare);
  }
  V w=side*half,t=side*(half*q.crown);
  // One unbroken stretch of the row. Picked plants leave holes in it.
  auto stretch=[&](V from,V to){
  V a=from-modelTile-V{0,0,.06f},b=to-modelTile-V{0,0,.06f};
  // Long grass and grain sway in the breeze in the near layer only.
  if(merge>2){surface(a-w,b-w,b+up,low*1.1f);surface(a-w,b+up,a+up,high);surface(b+w,a+w,a+up,low*1.1f);surface(b+w,a+up,b+up,high);return;}
  // A low hedge of stems, broken by uneven tufts so no row reads as a slab.
  // Close by, the individual plants carry the height instead.
  float bulk=r.kind==Tea?.8f:gpu?mix(r.kind==Corn||r.kind==Sunflower||r.kind==Rice?.12f:.34f,.62f,sm(7,24,d)):mix(.3f,.62f,sm(5,12,d));
  V core=up*bulk;
  surface(a-w,b-w,b-t+core,low);surface(a-w,b-t+core,a-t+core,high*.86f);
  surface(b+w,a+w,a+t+core,low);surface(b+w,a+t+core,b+t+core,high*.86f);
  surface(a-t+core,b-t+core,b+t+core,high*.9f);surface(a-t+core,b+t+core,a+t+core,high*.9f);
  float reach=root(dot(b-a,b-a));int cuts=mx(reach<1?1:2,int(reach/(d<34?mx(.42f,q.step*1.5f):1.5f)));
  for(int j=0;j<cuts;j++){
   U id=seed(i,j);
   // Two narrow blades lean out of each side of the row.
   if(planted&&d<34)break;
   for(int k=0;k<(d<34?3:2);k++){
    float t=(j+rand1(id+k*7))/cuts,l=.7f+.5f*rand1(id+k*7+1),g=(d<34?.09f:.2f)+.35f*q.half*(q.crown-.5f);
    float turn=k?k*2-3:0;
    V p=mix(a,b,sat(t))+side*(half*.45f*turn)+core*.8f,e=f*g+side*(g*(rand1(id+k*7+2)-.5f));
    V tip=p+up*mx(.2f,l-.8f*bulk)+side*(half*.5f*turn)+f*(q.height*.3f*(rand1(id+k*7+3)-.5f));
    face(p-e,p+e,tip,tint(high,.76f+.34f*rand1(id+k*7+5)));
   }
  }
  };
  if(r.nicks<=0){stretch(r.a,r.b);continue;}
  // Take each gap out of the row, in order along it.
  V run=r.b-r.a;float length=root(dot(run,run)),hole=.55f*q.step;
  float cut[64];int n=0;
  for(int k=0;k<nGaps&&n<64;k++){
   auto &g=gaps[k];float x=g.x-r.a.x,y=g.y-r.a.y;
   if(x*x+y*y>64||ab(x*side.x+y*side.y)>.5f*q.pitch+.02f)continue;
   float s=(x*run.x+y*run.y)/length;
   if(s<-hole||s>length+hole)continue;
   int m=n++;while(m&&cut[m-1]>s){cut[m]=cut[m-1];m--;}
   cut[m]=s;
  }
  float s=0;
  for(int k=0;k<=n;k++){
   float e=k<n?cut[k]-hole:length;
   if(e-s>.16f)stretch(r.a+run*(s/length),r.a+run*(mn(e,length)/length));
   if(k<n)s=mx(s,cut[k]+hole);
  }
 }
 fade=old;
}
// One plant, rooted on the drawn ground. Leaves share the wind attribute
// of the wild grass: alpha is the height of a tip above its root.
V sickly;float sickness; // a garden plant in trouble loses its own colour
struct Sprig {
 V p;float k;U id;V hue(U c,float l=1)const{V own=rgb(c);if(sickness>0)own=mix(own,sickly,sickness);return own*(l*(.88f+.24f*rand1(id+5)));}
 U tip(V c,float l)const{U t=pack(c);return guard?(t&0xffffff)|(U(mn(200,l*70))<<24):t;}
 void leaf(float a,float lean,float len,float width,U color,float base=0,float shade=1)const{
  float u=cos1(a),v=sin1(a);
  V q=p+V{.05f*u,.05f*v,base*k},mid=q+V{u*lean*len*.42f,v*lean*len*.42f,len*.62f}*k,end=q+V{u*lean*len,v*lean*len,len*(1-.3f*lean)}*k;
  V e={-v*width*k,u*width*k,0};V c=hue(color,shade);
  U lo=pack(c*.68f),hi=tip(c,len*.5f),top=tip(c*1.18f,len);
  tri(modelCam(q-e*.5f),modelCam(q+e*.5f),modelCam(mid+e),lo,lo,hi);
  tri(modelCam(q-e*.5f),modelCam(mid+e),modelCam(mid-e),lo,hi,hi);
  tri(modelCam(mid-e),modelCam(mid+e),modelCam(end),hi,hi,top);
 }
 void head(float a,float lean,float z,float len,float r,U color)const{
  V q=p+V{cos1(a)*lean*k,sin1(a)*lean*k,z*k},end=q+V{cos1(a)*len*.4f*k,sin1(a)*len*.4f*k,len*k};
  V c=hue(color);U x=tip(c*.82f,z),y=tip(c*1.12f,z);
  for(int j=0;j<2;j++){V e=j?V{r*k,0,0}:V{0,r*k,0};V m=mix(q,end,.45f);
   tri(modelCam(q),modelCam(m-e),modelCam(m+e),x,x,y);tri(modelCam(m-e),modelCam(m+e),modelCam(end),x,y,y);}
 }
};
void plant(int kind,V p,float k,U id,float d){
 Sprig s{p,k,id};float a=TAU*rand1(id+1);bool close=d<9;
 switch(kind){
 case Rice:for(int j=0;j<(close?6:4);j++)s.leaf(a+j*1.3f,.34f+.2f*rand1(id+j),.62f,.016f,j%3?0x7fb23c:0xb7c552);
   // Ripe heads bow over the water.
   for(int j=0;j<(close?3:1);j++){float b=a+j*2.2f;V q=p+V{.1f*cos1(b),.1f*sin1(b),.5f}*k,e=q+V{.15f*cos1(b),.15f*sin1(b),.03f}*k,o=e+V{.09f*cos1(b),.09f*sin1(b),-.13f}*k,w=V{-sin1(b),cos1(b),0}*(.017f*k);
    V c=s.hue(0xd9b44a);U x=s.tip(c*.8f,.5f),y=s.tip(c*1.1f,.6f);
    tri(modelCam(q),modelCam(e-w),modelCam(e+w),x,y,y);tri(modelCam(e-w),modelCam(e+w),modelCam(o),y,y,x);}break;
 case Wheat:for(int j=0;j<(close?5:3);j++){float b=a+j*1.7f,l=.05f+.1f*rand1(id+j);
   s.leaf(b,l,.86f+.12f*rand1(id+j+7),.011f,0xd2a94b);s.head(b,l*.9f,.82f+.1f*rand1(id+j+7),.17f,.026f,0xf0cb69);}break;
 case Millet:for(int j=0;j<3;j++)s.leaf(a+j*2.1f,.5f,.8f,.03f,0x6e8f3d);
   s.head(a,.06f,.94f,.34f,.06f,0xa9402f);if(close)s.head(a+2.4f,.12f,.85f,.26f,.05f,0xb9573a);break;
 case Cabbage:for(int j=0;j<(close?9:6);j++)s.leaf(a+j*.7f+(j>5?.35f:0),j>5?.35f:.95f,j>5?.24f:.3f,j>5?.1f:.13f,j>5?0xb6d58f:j%2?0x6fa568:0x82b377);
   if(close){LocalRig rig;space({X+p.x,Y+p.y,p.z},a,k,d);oval(pos(0,0,.13f),{.13f,.13f,.115f},s.hue(0xa9cf86),7);}break;
 case Carrot:for(int j=0;j<(close?7:4);j++)s.leaf(a+j*.93f,.6f,.36f,.028f,j%2?0x5fa036:0x7cba48);
   // The shoulder of the root shows above the soil.
   if(close){LocalRig rig;space({X+p.x,Y+p.y,p.z},a,k,d);rod(pos(0,0,.0f),pos(0,0,.075f),.043f*k,.034f*k,s.hue(0xf0812a),6);}break;
 case Pumpkin:for(int j=0;j<5;j++)s.leaf(a+j*1.26f,.85f,.44f,.13f,j%2?0x4f8a39:0x6ba048);
   if(rand1(id+3)<.6f){LocalRig rig;V q=p+V{.3f*cos1(a),.3f*sin1(a),.13f};space({X+q.x,Y+q.y,q.z},a,k,d);
    float r=.17f+.09f*rand1(id+9);oval(pos(0,0,0),{r,r,r*.78f},s.hue(0xe8821f),close?8:6);
    if(close)rod(pos(0,0,r*.7f),pos(.03f,0,r*.7f+.09f),.025f*k,.017f*k,rgb(0x6d7a35),4);}break;
 case Sunflower:{
   for(int j=0;j<4;j++)s.leaf(a+j*1.6f,.8f,.42f,.1f,0x558a35,.35f+.24f*j,.9f);
   float t=1.5f+.3f*rand1(id+8);LocalRig rig;space({X+p.x,Y+p.y,p.z},-2.42f+.4f*(rand1(id+4)-.5f),k,d);
   V top=pos(.05f,0,t);rod(pos(0,0,.02f),top,.021f*k,.015f*k,rgb(0x6a9440),4);
   V n=norm(axisX*.94f+axisZ*.3f),y=norm(axisY),z=cross(n,y);int petals=close?10:6;
   for(int j=0;j<petals;j++){float b=j*TAU/petals,c=b+.62f*TAU/petals,e=b-.62f*TAU/petals;
    auto at=[&](float g,float r){return top+n*.05f+(y*cos1(g)+z*sin1(g))*(r*k);};
    face(at(e,.1f),at(c,.1f),at(b,.25f),tint(rgb(j%2?0xffc62e:0xf3ad1e),.95f));
    face(top+n*.065f,at(e,.115f)+n*.012f,at(c,.115f)+n*.012f,tint(rgb(0x5a3418),.85f));}
  }break;
 case Lavender:for(int j=0;j<(close?7:4);j++){float b=a+j*.9f;s.leaf(b,.42f,.42f,.011f,0x7c9070);s.head(b,.13f,.34f,.17f,.024f,j%2?0x8c67c9:0xa583d8);}break;
 case Corn:for(int j=0;j<(close?7:5);j++)s.leaf(a+j*2.3f,.62f,.78f,.045f,j%2?0x5c9436:0x74a942,.18f+.21f*j);
   s.head(a,.04f,1.72f,.3f,.05f,0xd8c072);
   if(close){LocalRig rig;space({X+p.x,Y+p.y,p.z},a,k,d);
    for(int j=-1;j<=1;j+=2){V q=pos(.045f*j,0,.82f+.13f*j),e=pos(.12f*j,0,1.08f+.13f*j);
     rod(q,e,.043f*k,.026f*k,s.hue(0xf2c53a),7);rod(q-(e-q)*.18f,q+(e-q)*.5f,.05f*k,.05f*k,s.hue(0x7faa45),6);}}break;
 case Tea:for(int j=0;j<(close?7:4);j++)s.leaf(a+j*1.1f,.75f,.24f,.055f,j%2?0x86b94c:0x5f9a3e,.6f-.06f*(j%3));break;
 }
}
// Visit the plants within R metres of a point, u0 north of the gate and v0
// east of the lane. Drawing, picking and grazing all read this one list.
struct Stem {int plot,kind,place;U key,id;float u,v,dx,dy,d2;};
template<class F> void eachPlant(float u0,float v0,float R,F visit){
 if(site<0||u0<-R||u0>length+R||ab(v0)>width+R)return;
 for(int i=0;i<count;i++){
  auto &p=plots[i];if(!planted(p.kind))continue;
  float du=mx(0,ab(u0-p.u)-p.w),dv=mx(0,ab(v0-p.v)-p.d);
  if(du*du+dv*dv>R*R)continue;
  auto &q=habits[p.kind];const bool curved=p.kind==Rice||p.kind==Tea;
  bool along=!curved&&p.w>=p.d;
  float half=along?p.d:p.w,span=along?p.w:p.d,c0=along?v0-p.v:u0-p.u,a0=along?u0-p.u:v0-p.v;
  float pitch=p.kind==Rice?.52f:q.pitch;
  // Reconstruct the row addresses used for the retained rows.
  float bend=curved?7*sin1(.041f*v0+.6f)+3.2f*sin1(.103f*v0+2):0;
  int n=int(2*(half-.35f)/pitch);
  int lo=curved?fl((u0+bend-shelf-R-4)/pitch):mx(0,fl((c0-R)/pitch+.5f*n)),hi=curved?fl((u0+bend-shelf+R+4)/pitch):mn(n,fl((c0+R)/pitch+.5f*n)+1);
  int first=fl((mx(-span+.3f,a0-R)+span)/q.step),last=fl((mn(span-.3f,a0+R)+span)/q.step);
  for(int j=lo;j<=hi;j++)for(int t=first;t<=last;t++){
   U id=seed(j*61+i,t*17+p.kind);
   float a=-span+(t+.3f+.4f*rand1(id+2))*q.step,u,v;
   if(curved){v=p.v+a;u=shelf+j*pitch-7*sin1(.041f*v+.6f)-3.2f*sin1(.103f*v+2);
    if(ab(u-p.u)>p.w||ab(v-p.v)>p.d||!wetRoot(p.kind,u,v))continue;
    if(p.kind==Rice&&ab(v-72)<3.2f)continue;
    float g=station(u,v);g=(g-fl(g))*run;if(p.kind==Tea&&(g<1||g>run-2.2f))continue;
    u+=(p.kind==Tea?1.f:.12f)*(rand1(id+3)-.5f);
   }else{float c=(j-.5f*n)*pitch+.14f*(rand1(id+3)-.5f);u=along?p.u+a:p.u+c;v=along?p.v+c:p.v+a;}
   float dx=v-v0,dy=u-u0,d2=dx*dx+dy*dy;
   if(d2<=R*R)if(!visit(Stem{i,p.kind,t,address(i,j,t),id,u,v,dx,dy,d2}))return;
  }
 }
}
// Submit plants from the player outwards, capped well inside the budget
// the wild grass would otherwise use here.
void stalk(V p,float k,U id){
 Sprig s{p,k,id};
 for(int j=0;j<4;j++)s.leaf(TAU*rand1(id+j),.3f,.09f+.05f*rand1(id+j+4),.012f,j%2?0x9a8648:0x7f8a45);
}
void cropDraw(){
 if(site<0||shadowPass||(greens::live&&gpu))return;
 const float U0=Y-Y0,V0=X-X0,R=(gpu?quick?15:23:13)*root(mn(1.6f,rangeScale));
 if(h>20)return;
 LocalRig rig; // plants are placed in metres from the player
 const float white=winterCover(X,Y);
 eachPlant(U0,V0,R,[&](const Stem &q){
  if(::count>vertexLimit-110000)return false;
  float end=R*(.72f+.28f*rand1(q.id+6));
  if(q.d2>end*end)return true;
  float x=X+q.dx,y=Y+q.dy,d=root(q.d2);
  if(d>11&&(q.place&1)&&q.kind!=Sunflower&&q.kind!=Pumpkin&&q.kind!=Corn)return true;
  float z=drawHeight(x,y);
  if(!visibleCam(modelCam({q.dx,q.dy,z+.5f}),1.3f)||!standing(x,y)||tracks::hit(x,y))return true;
  float g=grown(q.key),k=sm(end,.8f*end,d)*(.86f+.28f*rand1(q.id+12))*(1-.45f*white);
  V root={q.dx,q.dy,z-.03f};
  if(g<1)stalk(root,k,q.id);
  if(g>.04f)plant(q.kind,root,k*g,q.id,d);
  return true;
 });
}
// Feed that grows in the pens. The herd eats it plant by plant on the same
// clock that moves the animals, so it is drawn with them.
struct Feed {float x,y,grown;int kind;};
Feed feed[320];int nFeed;
API(farmFeed) void farmFeed(int i,float x,float y,int kind,float g){
 if(i<0){nFeed=0;return;}
 if(i<320&&kind>=Rice&&kind<Kinds){feed[i]={x,y,g,kind};nFeed=mx(nFeed,i+1);}
}
void feedDraw(){
 if(h>40||(greens::live&&gpu))return;
 LocalRig rig;
 for(int i=0;i<nFeed;i++){
  auto &f=feed[i];float dx=f.x-X,dy=f.y-Y,d=root(dx*dx+dy*dy);
  if(d>64||::count>vertexLimit-30000)continue;
  float z=drawHeight(f.x,f.y);
  if(!visibleCam(modelCam({dx,dy,z+.3f}),1)||!standing(f.x,f.y))continue;
  // A tight clump, eaten from the outside in.
  for(int j=0;j<5;j++){
   U id=seed(i*7+3,f.kind+j*31);float k=1.12f*sm(64,54,d)*(.82f+.3f*rand1(id+20)),b=j*TAU*.25f+rand1(i*5+1);
   V root={dx+(j?.34f*cos1(b):0),dy+(j?.34f*sin1(b):0),z-.03f};
   float g=sat(f.grown*(j?1.f+.2f*(j-1):1.8f));
   if(g<1)stalk(root,k,id);
   if(g>.04f)plant(f.kind,root,k*g,id,d);
  }
 }
}
// JavaScript reports how far a picked plant has grown back. Full growth
// closes the gap. Returns 0 if there is no such plant or no room for it.
bool placeOf(U key,float &x,float &y){
 int i=key&63,j=int(key>>6&2047)-64;bool found=false;
 if(site<0||i>=count||!planted(plots[i].kind))return false;
 auto &p=plots[i];auto &q=habits[p.kind];const bool curved=p.kind==Rice||p.kind==Tea,along=!curved&&p.w>=p.d;
 float half=along?p.d:p.w,span=along?p.w:p.d,pitch=p.kind==Rice?.52f:q.pitch;
 float a=-span+((key>>17)+.5f)*q.step,c=(j-.5f*int(2*(half-.35f)/pitch))*pitch,u=along?p.u+a:p.u+c,v=along?p.v+c:p.v+a;
 if(curved){v=p.v+a;u=shelf+j*pitch-7*sin1(.041f*v+.6f)-3.2f*sin1(.103f*v+2);}
 eachPlant(u,v,1.2f,[&](const Stem &s){if(s.key==key){x=X0+s.v;y=Y0+s.u;found=true;}return !found;});
 return found;
}
void forget(){for(int i=0;i<nGaps;i++)touch(gaps[i].x,gaps[i].y);nGaps=0;memset(gapAt,0,sizeof gapAt);for(int i=0;i<nRows;i++)rows[i].nicks=0;}
API(farmGrown) int farmGrown(U key,float g){
 int s=gapSlot(key),i=gapAt[s]-1;
 if(i<0){
  if(g>=1)return 1;
  float x,y;if(nGaps>=gapLimit||!placeOf(key,x,y))return 0;
  gaps[nGaps]={key,x,y,g,g};gapAt[s]=++nGaps;nick(gaps[nGaps-1],1);
  touch(x,y);tracks::dirty|=6;return 1;
 }
 auto &a=gaps[i];
 if(g<1){
  a.grown=g;
  if(ab(g-a.shown)>.05f){a.shown=g;touch(a.x,a.y);if(sq(a.x-X)+sq(a.y-Y)<1600)tracks::dirty|=2;}
  return 1;
 }
 nick(a,-1);touch(a.x,a.y);tracks::dirty|=6;
 a=gaps[--nGaps];
 memset(gapAt,0,sizeof gapAt);
 for(int k=0;k<nGaps;k++)gapAt[gapSlot(gaps[k].key)]=short(k+1);
 return 1;
}
API(farmForget) void farmForget(){forget();tracks::dirty|=6;}
API(farmGaps) int farmGaps(){return nGaps;}
constexpr float tall[Kinds]={0,0,0,0,0,.6f,.75f,.95f,1.15f,.3f,.35f,.35f,1.6f,.5f,1.9f};
constexpr U feedKey=1u<<31;
// The ripe plant that a line of sight means, by the rule and the numbers of
// public/aiming.js. `last` is the one from a moment ago. The key needs all 32
// bits.
double aimed[7];
API(farmAim) double* farmAim(double x,double y,double z,float dx,float dy,float dz,float reach,float beside,float spread,float grip,float favour,double last){
 if(site<0)return nullptr;
 constexpr float stalk=.15f; // Half the width of its leaves.
 float best=9,ox=float(x-X0),oy=float(y-Y0);bool found=false;
 auto test=[&](U key,int kind,float sx,float sy,double wx,double wy){
  // Closest approach between the sight and an upright stalk.
  float top=tall[kind],base=float(terrainZ(wx,wy)-z);
  float flat=dx*dx+dy*dy,s=(dx*sx+dy*sy)/mx(.02f,flat);
  float a=mx(base+.05f,mn(base+top,dz*s));
  s=mx(0,dx*sx+dy*sy+dz*a);
  float ex=dx*s-sx,ey=dy*s-sy,ez=dz*s-a,miss=mx(0,root(ex*ex+ey*ey+ez*ez)-stalk),slack=beside+spread*s;
  const bool held=last==double(key);
  if(s>reach||s<.25f||miss>slack*(held?grip:1))return;
  const float cost=.9f*s/(s+6)+(miss>0?mx(.02f,.1f+.9f*miss/slack-(held?favour:0)):0);
  if(cost>=best||!standing(wx,wy))return;
  best=cost;found=true;
  aimed[0]=key;aimed[1]=wx;aimed[2]=wy;aimed[3]=z+a;aimed[4]=kind;aimed[5]=root(sx*sx+sy*sy);aimed[6]=s;
 };
 eachPlant(oy,ox,mn(reach,4),[&](const Stem &q){
  if(q.dx*dx+q.dy*dy>-.3f&&grown(q.key)>=1)test(q.key,q.kind,q.dx,q.dy,X0+q.v,Y0+q.u);
  return true;
 });
 for(int i=0;i<nFeed;i++){
  auto &f=feed[i];float sx=float(f.x-x),sy=float(f.y-y);
  if(f.grown>=1&&sx*sx+sy*sy<reach*reach)test(feedKey|U(i),f.kind,sx,sy,f.x,f.y);
 }
 return found?aimed:nullptr;
}
// Animals that are free to roam eat the fields too. A bite leaves a gap at
// once and waits here for JavaScript to start its clock.
U bites[65];
API(farmBites) U* farmBites(){return bites;}
bool tasty(int kind){return kind!=Tea&&kind!=Lavender;}
bool morsel(double x,double y,float r,Stem &best){
 if(site<0||!inside(float(y-Y0),float(x-X0)))return false;
 float d2=r*r;bool found=false;
 eachPlant(float(y-Y0),float(x-X0),r,[&](const Stem &q){
  if(q.d2<d2&&tasty(q.kind)&&grown(q.key)>=1&&standing(X0+q.v,Y0+q.u)){best=q;d2=q.d2;found=true;}
  return true;
 });
 return found;
}
bool swallow(const Stem &q){
 if(bites[0]>=64||!farmGrown(q.key,0))return false;
 bites[++bites[0]]=q.key;return true;
}
API(farmBite) int farmBite(double x,double y,float r){Stem q;return morsel(x,y,r,q)&&swallow(q);}
bool seek(double x,double y,float k,double &gx,double &gy,float &hunger,bool inspect){
 Stem q;
 if(!morsel(x,y,1.6f,q)&&!morsel(x,y,7,q))return false;
 double px=X0+q.v,py=Y0+q.u;
 float d=root(q.d2),reach=mx(.52f,mn(1.18f,.85f*k));
 if(inspect){gx=px;gy=py;return true;}
 if(d>reach){float f=1-.74f*reach/d;gx=x+(px-x)*f;gy=y+(py-y)*f;return true;}
 if(!swallow(q))return false;
 hunger=.09f;return true;
}
// A small flock keeps to its own yard. Each bird walks to a spot, scratches
// about and moves on. The path is a pure function of the clock, so every
// player in a room sees the same bird in the same place.
struct Bird {float u,v,r;int n;};
Bird flocks[8];int nFlocks;
API(farmHens) int farmHens(float u,float v,float r,int n){
 if(nFlocks>=8)return 0;
 flocks[nFlocks++]={u,v,r,n};return nFlocks;
}
void hen(float x,float y,float a,float walk,float peck,float phase,int coat,float d){
 float z=footing(x,y,terrainZ(x,y)+.6f);
 LocalRig rig;space({x,y,z},a,coat==3?.92f:.8f,d);
 constexpr U body[]={0xb5652c,0xf1e4cc,0x5b4636,0x8c2f1c},wing[]={0x8f4a20,0xd9c7a8,0x3d3029,0x1f4a45};
 V c=rgb(body[coat]),w=rgb(wing[coat]),red=rgb(0xd8352a),gold=rgb(0xe7a63a);
 bool near=d<20;float bob=.012f*sin1(phase*2)*walk,tilt=.12f*peck;
 for(int j=-1;j<=1;j+=2){
  float s=sin1(phase+(j>0?PI:0))*walk;V hip=pos(-.01f,.055f*j,.19f+bob),foot=pos(.01f+.075f*s,.055f*j,.015f+.05f*mx(0,cos1(phase+(j>0?PI:0)))*walk);
  rod(hip,foot,.012f,.009f,gold,4);if(near)rod(foot,foot+axisX*.06f,.009f,.004f,gold,3);
 }
 oval(pos(0,0,.29f+bob),{.17f,.115f,.125f},c,near?7:5);
 oval(pos(.1f,0,.31f+bob-tilt*.4f),{.09f,.085f,.1f},c,5);
 for(int j=-1;j<=1;j+=2)oval(pos(-.03f,.095f*j,.3f+bob),{.125f,.035f,.08f},w,5);
 for(int j=-1;j<=1;j++){V t=pos(-.13f,.02f*j,.33f+bob),e=pos(-.27f-(coat==3?.06f:0),.05f*j,.5f+bob);surface(t-axisZ*.05f,t+axisZ*.06f,e,w*(j?1:.8f));surface(t+axisZ*.06f,t-axisZ*.05f,e-axisX*.06f,w*.9f);}
 V neck=pos(.13f,0,.35f+bob),head=pos(.21f+.09f*peck,0,.49f+bob-.41f*peck);
 rod(neck,head,.06f,.038f,c*1.06f,6);oval(head,{.045f,.038f,.045f},c*1.08f,5);
 rod(head+axisX*.03f,head+axisX*(.085f*(1-.5f*peck))-axisZ*(.012f+.05f*peck),.016f,.003f,gold,4);
 oval(head+axisZ*.05f,{.04f,.01f,.03f},red,4);oval(head+axisX*.025f-axisZ*.045f,{.014f,.012f,.025f},red,4);
 if(near)for(int j=-1;j<=1;j+=2)oval(head+axisX*.022f+axisY*(.034f*j)+axisZ*.01f,{.008f,.006f,.008f},rgb(0x120d0a),4);
}
double farmClock;
API(farmTime) void farmTime(double t){farmClock=t;}
void flock(){
 if(site<0||h>60)return;
 for(int f=0;f<nFlocks;f++){
  auto &g=flocks[f];float cx=X0+g.v,cy=Y0+g.u;
  if(sq(cx-X)+sq(cy-Y)>sq(58+g.r))continue;
  if(!standing(cx,cy))continue;
  for(int i=0;i<g.n&&::count<vertexLimit-20000;i++){
   U id=seed(f*31+7,i);double t=farmClock/(5.5+3*rand1(id))+rand1(id+1)*64;
   double lap=__builtin_floor(t);float part=float(t-lap);U k=U((long long)lap&0xffffff);
   auto spot=[&](U n){float a=TAU*rand1(hash(id^n*977)),r=g.r*root(rand1(hash(id^n*977)+3));return V{cx+r*cos1(a),cy+r*sin1(a),0};};
   V a=spot(k),b=spot(k+1),e=b-a;float len=root(dot(e,e)),go=mn(.8f,len/4.2f),q=sat(part/mx(.05f,go));
   float walk=q<1?1:0,s=sm(0,1,q);V p=a+e*s;
   float d=root(sq(p.x-X)+sq(p.y-Y));if(d>52||!visible({p.x,p.y,terrainZ(p.x,p.y)+.3f},.5f))continue;
   float dip=walk?0:sm(.1f,.7f,sin1(T*5.2f+i*1.9f))*sm(-.4f,.2f,sin1(T*.9f+i));
   hen(p.x,p.y,angleOf(e.y,e.x),walk,dip,len*s*15,i==0?3:int(id>>9)%3,d);
  }
 }
}
// The mill wheel turns with the flume that feeds it.
float wheelAt[5];
void clear(){count=0;site=-1;nFeed=0;bites[0]=0;forget();nFlocks=0;wheelAt[4]=0;}
API(farmWheel) void farmWheel(float x,float y,float z,float yaw,float r){float q[]={x,y,z,yaw,r};for(int i=0;i<5;i++)wheelAt[i]=q[i];}
void moving(){
 if(site<0)return;
 flock();feedDraw();
 float d=root(sq(wheelAt[0]-X)+sq(wheelAt[1]-Y)),r=wheelAt[4];
 if(d>210||r<=0||h>160||!standing(wheelAt[0],wheelAt[1])||!visible({wheelAt[0],wheelAt[1],wheelAt[2]},r+1))return;
 LocalRig rig;space({wheelAt[0],wheelAt[1],wheelAt[2]},wheelAt[3],1,d);
 V oak=rgb(0x6b4a2d),wet=rgb(0x4a3a26),moss=rgb(0x64793a);const int n=12;
 rod(pos(0,-.95f,0),pos(0,1.3f,0),.13f,.13f,wet,7);
 for(int i=0;i<n;i++){
  float a=T*.42f+i*TAU/n,b=a+TAU/n;V u=axisX*cos1(a)+axisZ*sin1(a),v=axisX*cos1(b)+axisZ*sin1(b);
  V across=norm(cross(u,axisY));
  for(int j=-1;j<=1;j+=2){V side=axisY*(.55f*j);
   if(i%2==0)rod(origin+side,origin+side+u*r,.055f,.045f,oak,d<40?5:3);
   rod(origin+side+u*r,origin+side+v*r,.075f,.075f,i%3?wet:moss,d<40?5:3);}
  V c=origin+u*(r-.1f),y=axisY*.55f,w=u*.26f+across*.1f;
  surface(c-y-w,c+y-w,c+y+w,oak);surface(c-y-w,c+y+w,c-y+w,oak);
  surface(c+y-w,c-y-w,c-y+w,wet);surface(c+y-w,c-y+w,c+y+w,wet);
 }
}
}
