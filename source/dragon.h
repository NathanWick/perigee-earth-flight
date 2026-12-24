// The resident of Clock Square. One large idle animal on the public grounds,
// drawn after the static cache like the elevators. It never travels, so it
// needs no colony, appetite or perception, and wildlife does not see it.
// perch() in public/commons.js chooses the spot. It wants level ground.
// Local axes are metres: x to the snout, y to the left wing, z up.
// The limbs below are both the drawn rest pose and the contact members.
namespace dragon {
struct Joint {V p;float w,h;};
constexpr int spineJoints=17,hips=9,shoulders=11;
// Tail tip to the root of the neck. The tail leaves the doorway beneath
// the hips clear and lies along the flank of the clocktower.
constexpr Joint spine[]={
 {{-21.4f,11.7f,1.25f},.05f,.05f},{{-19.8f,11.1f,.68f},.17f,.17f},{{-17,10.6f,.42f},.32f,.32f},
 {{-13.8f,10.7f,.5f},.43f,.43f},{{-10.8f,9.9f,.86f},.53f,.54f},{{-8.9f,7.4f,1.94f},.6f,.63f},
 {{-8.35f,4.2f,3.5f},.74f,.8f},{{-7.35f,1.35f,4.95f},.98f,1.06f},{{-5.9f,.12f,5.72f},1.36f,1.46f},
 {{-4,0,5.95f},1.72f,1.78f},{{-1,0,5.86f},1.66f,1.72f},{{2.4f,0,6.12f},1.94f,2.05f},
 {{4.5f,0,6.7f},1.67f,1.82f},{{5.9f,0,7.62f},1.24f,1.4f}
};
constexpr int trunk=sizeof(spine)/sizeof(Joint),neckParts=5;
// Thigh, knee, hock and sole. The left limb mirrors the right one.
constexpr Joint limb[2][4]={
 {{{-4.1f,1.45f,5.55f},1.06f,1.34f},{{-2.75f,2.75f,3.36f},.71f,.79f},{{-5.05f,2.86f,1.66f},.43f,.48f},{{-4.4f,2.9f,.36f},.5f,.42f}},
 {{{3.5f,1.6f,5.9f},.92f,1.16f},{{2.5f,2.8f,3.5f},.63f,.69f},{{3.95f,2.76f,1.62f},.42f,.45f},{{4.35f,2.8f,.34f},.48f,.4f}}
};
float px,py,pz,heading;int lot;
int first,last;
V place(V v){
 float a=cos1(heading),b=sin1(heading);
 return {px+a*v.x-b*v.y,py+b*v.x+a*v.y,pz+v.z};
}
API(dragonRange) int dragonRange(){return last-first;}
API(dragonHere) bool here(){return commons::dragonPlaced&&!planet::id&&commons::ready&&!commons::gone(lot);}
V mirror(V v,int j){v.y*=j;return v;}
// Called inside a grounds group, so an impact removes the animal, its
// contact members and its shadow together, and undo restores all three.
API(groundsDragon) int install(int site,float x,float y,float z,float turn){
 px=x;py=y;pz=z;heading=turn;lot=commons::activeLot;commons::dragonPlaced=true;
 auto member=[&](V a,V b,float r,U color){
  a=place(a);b=place(b);
  return commons::add(site,a.x,a.y,a.z,b.x,b.y,b.z,r,0,0,0,0,color,commons::Hidden);
 };
 for(int i=1;i<trunk;i++)
  if(!member(spine[i-1].p,spine[i].p,.47f*(spine[i-1].h+spine[i].h),0x1d6b4c))return 0;
 for(int k=0;k<2;k++)for(int j=-1;j<=1;j+=2)for(int i=0;i<4;i++){
  auto &a=limb[k][i],&b=limb[k][i<3?i+1:3];
  V end=mirror(b.p,j);if(i==3)end=end+V{1.35f,0,-.05f};
  if(!member(mirror(a.p,j),end,i==3?.4f:.46f*(a.w+b.w),0x174f3d))return 0;
 }
 return 1;
}

const V scale=rgb(0x1f8a5b),deepScale=rgb(0x0d3f3a),crest=rgb(0x123230),gold=rgb(0xe9b354),pale=rgb(0xffe2a0);
const V membrane=rgb(0xc4512f),vein=rgb(0x6f2430),horn=rgb(0xf0dcae),hornDark=rgb(0x6d5138),gum=rgb(0x8d2433);
int lod;
float bright(V n){return sat(dot(n,sun)*.76f+.22f+n.z*.18f);}
void patch(V a,V b,V c,float la,float lb,float lc,V col){
 if(shadowPass){castFace(a,b,c,modelTile);return;}
 tri(modelCam(a),modelCam(b),modelCam(c),tint(col,la),tint(col,lb),tint(col,lc));
}
// Both sides of a wing are lit, and the side against the sun glows a little.
void web(V a,V b,V c,V col){
 V n=norm(cross(b-a,c-a));if(n.z<0)n=n*-1.f;
 float l=mx(bright(n),.3f+.45f*ab(dot(n,sun)));
 patch(a,b,c,l,l,l,col);
}
// A closed skin over elliptical rings. Lighting is shared at the vertices
// and each plate has its own tone, so the scales stay fixed to the body.
struct Skin {
 V ring[18],normal[18],side={},before;int n,rows=0;U seed;
 Skin(int sides,U id):n(sides),seed(id){}
 template<class Paint> void add(V c,V f,V hint,float w,float h,Paint paint){
  side=rows?norm(side-f*dot(side,f)):norm(hint-f*dot(hint,f));
  V up=cross(f,side),old[18],oldNormal[18];
  for(int i=0;i<n;i++){old[i]=ring[i];oldNormal[i]=normal[i];}
  for(int i=0;i<n;i++){
   float a=TAU*(i+.5f)/n,u=cos1(a),v=sin1(a);
   ring[i]=c+side*(w*u)+up*(h*v);
   normal[i]=norm(side*(u*mx(h,.01f))+up*(v*mx(w,.01f)));
  }
  if(rows)for(int i=0;i<n;i++){
   int j=(i+1)%n;
   V to=(eye-modelTile)-(ring[i]+old[j])*.5f;
   if(!shadowPass&&dot(normal[i],to)<0&&dot(normal[j],to)<0&&dot(oldNormal[i],to)<0&&dot(oldNormal[j],to)<0)continue;
   V col=paint(sin1(TAU*(i+1.f)/n),i)*(.88f+.22f*rand1(seed+rows*37+i*(rows&1?3:5)));
   float a=bright(oldNormal[i]),b=bright(oldNormal[j]),d=bright(normal[i]),e=bright(normal[j]);
   patch(old[i],old[j],ring[i],a,b,d,col);patch(ring[i],old[j],ring[j],d,b,e,col);
  }
  rows++;
 }
};
V curve(V a,V b,V c,V d,float t){
 return (b*2.f+(c-a)*t+(a*2.f-b*5.f+c*4.f-d)*(t*t)+(b*3.f-a-c*3.f+d)*(t*t*t))*.5f;
}
template<class Paint> void sweep(const Joint *q,int n,int steps,int sides,V hint,U seed,Paint paint){
 Skin skin(sides,seed);
 for(int i=0;i<n-1;i++)for(int j=0;j<steps+(i==n-2);j++){
  float t=j/float(steps);
  const auto &a=q[i?i-1:0],&b=q[i],&c=q[i+1],&d=q[i<n-2?i+2:n-1];
  V p=curve(a.p,b.p,c.p,d.p,t);
  V f=norm(curve(a.p,b.p,c.p,d.p,t+.04f)-curve(a.p,b.p,c.p,d.p,t-.04f));
  float s=t*t*(3-2*t),u=i+t;
  skin.add(p,f,hint,mix(b.w,c.w,s),mix(b.h,c.h,s),[&](float h,int k){return paint(h,u,k);});
 }
}
void spike(V a,V tip,V f,float r,V col){
 V side=norm(cross(f,tip-a))*(r*.34f);
 V v[]={a+f*r,a+side,a-f*r,a-side};
 for(int i=0;i<4;i++){
  V x=v[i],y=v[(i+1)&3],n=norm(cross(y-x,tip-x));
  if(dot(n,(x+y)*.5f-a)<0)n=n*-1.f;
  float l=bright(n);patch(x,y,tip,l,l,mn(1,l+.12f),col);
 }
}
V body(float h,float u,int k){
 // Broad ventral plates, green flanks and a dark saddle along the back.
 if(h<-.62f)return mix(gold,pale,.5f+.5f*sin1(u*9));
 if(h<-.3f)return mix(gold,scale,.62f);
 return mix(scale,deepScale,sm(.12f,.96f,h+.16f*sin1(u*5.2f)));
}

// No C library here. Good to about a quarter of a degree.
float bearing(float y,float x){
 float a=ab(x),b=ab(y),t=mn(a,b)/mx(.0001f,mx(a,b));
 t=t*(.7854f+.273f*(1-t));
 if(b>a)t=PI*.5f-t;
 if(x<0)t=PI-t;
 return y<0?-t:t;
}
struct Gaze {float at=-1e9f,yaw=0,pitch=0;} gaze;
// Three places to sit: crown, shoulders and back, in chart metres and as drawn.
// Whoever sits up there steers the gaze instead of being stared at.
float seats[9];struct {float at=-1e9f,yaw=0,pitch=0;} rider;
API(dragonSeats) float* dragonSeats(){return seats;}
API(dragonLook) void dragonLook(float yaw,float pitch){rider={T,yaw,pitch};}
void seat(int i,V p){p=p+modelTile;seats[i*3]=p.x;seats[i*3+1]=p.y;seats[i*3+2]=p.z;}
struct Pose {float breath,open,jaw,yaw,pitch,blink,shift;};
Pose pose(){
 // The cached shadow is refreshed only now and then. Use a neutral stance.
 if(shadowPass)return {0,0,0,0,0,1,0};
 Pose p;
 p.breath=sin1(T*1.18f);p.shift=.075f*sin1(T*.29f);
 // Once in a while it stretches its wings and yawns.
 float u=T-49*fl(T/49);
 p.open=sm(5,8.4f,u)*sm(18,14,u);
 p.jaw=.05f+.03f*p.breath+.56f*sm(8.6f,10,u)*sm(13.6f,12,u);
 u=T*.21f;u-=fl(u);p.blink=1-.95f*sm(.955f,.97f,u)*sm(1,.982f,u);
 // Regard a nearby visitor. Otherwise look slowly around the square.
 float yaw=.62f*sin1(T*.23f)+.27f*sin1(T*.41f+2),pitch=-.12f+.12f*sin1(T*.19f+1);
 V to=V{X,Y,Z}-V{px,py,pz};
 float a=cos1(heading),b=sin1(heading);
 float x=to.x*a+to.y*b-8.4f,y=to.y*a-to.x*b,z=to.z-12.4f,flat=root(x*x+y*y);
 if(flat<34&&flat>.5f&&ab(z)<26&&(x>-2||ab(y)>ab(x))){
  yaw=mx(-1.25f,mn(1.25f,bearing(y,x)));
  pitch=mx(-.92f,mn(.42f,bearing(z,flat)));
 }
 if(ab(T-rider.at)<.4f){yaw=mx(-1.25f,mn(1.25f,rider.yaw));pitch=mx(-.6f,mn(.42f,rider.pitch));}
 float dt=T-gaze.at;
 if(dt<0||dt>2){gaze.yaw=yaw;gaze.pitch=pitch;}
 else{float k=1-1/(1+1.7f*dt);gaze.yaw+=(yaw-gaze.yaw)*k;gaze.pitch+=(pitch-gaze.pitch)*k;}
 gaze.at=T;
 p.yaw=gaze.yaw;p.pitch=gaze.pitch-.16f*p.jaw;
 return p;
}
void head(V at,float yaw,float pitch,const Pose &q){
 V flat=axisX*cos1(yaw)+axisY*sin1(yaw),s=axisY*cos1(yaw)-axisX*sin1(yaw);
 V f=flat*cos1(pitch)+axisZ*sin1(pitch),u=cross(f,s);
 constexpr float size=1.2f;
 auto to=[&](float x,float y,float z){return at+f*(x*size)+s*(y*size)+u*(z*size);};
 if(!shadowPass)seat(0,to(-.62f,0,.72f));
 int sides=lod>1?14:lod?10:7,steps=lod>1?3:lod?2:1;
 auto put=[&](float x,float z,float w,float h){return Joint{to(x,0,z),w*size,h*size};};
 Joint skull[]={put(-.75f,-.05f,.62f,.68f),put(-.1f,.1f,.84f,.76f),put(.65f,.17f,.82f,.66f),put(1.2f,.08f,.62f,.47f),
  put(1.95f,.0f,.47f,.33f),put(2.7f,.02f,.45f,.34f),put(3.1f,-.03f,.3f,.24f),put(3.22f,-.06f,.03f,.03f)};
 sweep(skull,8,steps,sides,s,811,[&](float h,float v,int){
  if(h<-.93f&&v>1.7f)return gum;
  if(h<-.25f)return mix(gold,scale,.45f);
  return mix(scale,deepScale,sm(.1f,.9f,h));
 });
 // Hinge the lower jaw behind the eye.
 float open=q.jaw-.04f;V jf=f*cos1(open)-u*sin1(open),ju=u*cos1(open)+f*sin1(open),hinge=to(.3f,0,-.42f);
 auto low=[&](float x,float y,float z){return hinge+jf*(x*size)+s*(y*size)+ju*(z*size);};
 auto jaw=[&](float x,float z,float w,float h){return Joint{low(x,0,z),w*size,h*size};};
 Joint mandible[]={jaw(-.35f,-.02f,.5f,.3f),jaw(.4f,-.06f,.6f,.27f),jaw(1.3f,-.03f,.42f,.18f),jaw(2.25f,0,.37f,.17f),jaw(2.8f,.03f,.05f,.05f)};
 sweep(mandible,5,steps,sides,s,977,[&](float h,float,int){return h>.8f?gum:h<-.4f?gold:mix(scale,deepScale,.3f);});
 if(lod&&q.jaw>.2f&&!shadowPass){
  int from=count;
  oval(low(.75f,0,.17f),{.62f,.26f,.09f},rgb(0xff8b3a),7);
  summits::shine(from);
 }
 for(int j=-1;j<=1;j+=2){
  Joint big[]={{to(-.25f,.46f*j,.55f),.27f,.3f},{to(-.95f,.72f*j,1.02f),.22f,.24f},{to(-1.75f,.98f*j,1.2f),.15f,.16f},{to(-2.5f,1.02f*j,1.62f),.02f,.02f}};
  auto ivory=[&](float,float v,int){return mix(hornDark,horn,sat(v*.5f+.16f*sin1(v*21)));};
  sweep(big,4,lod?3:1,lod>1?8:5,s,j+3,ivory);
  if(!lod)continue;
  // Brow, cheek tines, eye and nostril.
  Joint brow[]={{to(.3f,.6f*j,.66f),.14f,.12f},{to(.95f,.62f*j,.6f),.16f,.11f},{to(1.5f,.4f*j,.4f),.05f,.05f}};
  sweep(brow,3,2,6,s,j+9,[&](float,float,int){return crest;});
  for(int i=0;i<4;i++){
   V a=to(.1f-i*.2f,(.72f+.02f*i)*j,.18f-.22f*i);
   spike(a,a+(s*(j*(.42f+.06f*i))-f*(.72f-.09f*i)+u*(.18f-.15f*i))*size,u,.2f,i&1?gold:horn);
  }
  if(shadowPass)continue;
  V e=to(.86f,.665f*j,.37f),out=norm(s*float(j)+f*.42f+u*.1f);
  V ox=axisX,oy=axisY,oz=axisZ;axisX=f;axisY=s;axisZ=u;
  oval(e,{.2f,.13f,.175f*q.blink},anatomy::ink,8);
  int from=count;
  oval(e+out*.055f,{.155f,.1f,.135f*q.blink},rgb(0xffb21f),8);
  summits::shine(from);
  if(q.blink>.3f)oval(e+out*.118f,{.034f,.05f,.118f*q.blink},anatomy::ink,6);
  oval(to(2.86f,.24f*j,.2f),{.12f,.07f,.07f},anatomy::ink,6);
  axisX=ox;axisY=oy;axisZ=oz;
  if(lod>1){
   for(int i=0;i<8;i++){
    float x=1.12f+i*.255f,w=mix(.55f,.36f,i/7.f);if(i>5)w-=.05f*(i-5);
    float l=i==5?.36f:i==1?.3f:.19f;
    V a=to(x,w*j,-.2f+.018f*i);
    spike(a,a-u*(l*size)+f*.03f,f,.075f,anatomy::ivory);
    if(i<7){V b=low(x-.18f,(w-.07f)*j,.1f);spike(b,b+ju*((l*.8f)*size),jf,.065f,anatomy::ivory);}
   }
  }
 }
 if(lod)for(int i=0;i<4;i++){
  V a=to(-.45f+.42f*i,0,.74f-.03f*i*i);
  spike(a,a+(u*(.5f-.09f*i)-f*.38f)*size,f,.26f,crest);
 }
}
void wing(int j,float open,float breath){
 auto at=[&](V folded,V spread){
  V v=mix(folded,spread,open);v.z+=.8f*sin1(PI*open)+.05f*breath;
  return pos(v.x,v.y*j,v.z);
 };
 float flutter=.35f*open*sin1(T*2.3f);
 V shoulder=pos(2.9f,.85f*j,7.3f),elbow=at({-2.1f,3.05f,9.35f},{.9f,5.4f,10.9f});
 V wrist=at({3.7f,3.5f,11.1f},{3.4f,9.7f,13.6f});
 V tips[]={at({-7.5f,2.75f,8.7f},{1.2f,17.8f,13.4f+flutter}),at({-7.1f,3.35f,7.35f},{-4.1f,15.4f,10.9f+flutter*.8f}),
  at({-5.9f,3.75f,6.2f},{-6.9f,11.3f,9.2f+flutter*.5f}),at({-4.1f,3.8f,5.5f},{-7.3f,6.9f,8.1f+flutter*.3f}),pos(-4.3f,1.2f,7.2f)};
 if(j<0)tips[4]=pos(-4.3f,-1.2f,7.2f);
 V side=axisY;
 int sides=lod>1?9:5;
 auto bone=[&](V a,V b,float r,float q,float bow,int steps){
  V mid=mix(a,b,.5f)+axisZ*bow;
  Joint line[]={{a,r,r},{mid,mix(r,q,.42f),mix(r,q,.42f)},{b,q,q}};
  sweep(line,3,lod?steps:1,sides,side,j+51,[&](float h,float,int){return mix(scale,deepScale,h*.4f+.5f);});
 };
 // Arched fingers carry a membrane with a scalloped trailing edge.
 constexpr int cells=6;int rows=lod>1?cells:lod?3:2;
 auto finger=[&](int i,float t){
  V a=i<4?wrist:elbow,b=tips[i];
  return mix(a,b,t)+axisZ*((i<4?.5f:.1f)*4*t*(1-t));
 };
 for(int i=0;i<4;i++){
  V a=finger(i,0),b=finger(i+1,0);
  for(int r=1;r<=rows;r++){
   float t=r/float(rows);
   V c=finger(i,t),d=finger(i+1,t);
   auto sag=[&](V p,V q,float v){return mix(p,q,.5f)+(wrist-mix(p,q,.5f))*(.13f*v*v*v)-axisZ*(.22f*v);};
   V m=sag(a,b,(r-1)/float(rows)),n=sag(c,d,t);
   V col=mix(membrane,vein,.12f+.5f*t*t+.07f*(i&1));
   web(a,m,c,col);web(m,n,c,col);web(m,b,n,col*.94f);web(b,d,n,col*.94f);
   a=c;b=d;
  }
 }
 web(shoulder,elbow,tips[4],mix(membrane,vein,.4f));web(shoulder,elbow,wrist,mix(membrane,vein,.25f));
 bone(shoulder,elbow,.56f,.36f,.1f,3);bone(elbow,wrist,.38f,.26f,.18f,3);
 oval(elbow,{.5f,.44f,.46f},deepScale,lod?8:5);oval(wrist,{.33f,.3f,.33f},deepScale,lod?7:5);
 for(int i=0;i<4;i++){
  V last=wrist;int n=lod>1?4:2;
  for(int k=1;k<=n;k++){V p=finger(i,k/float(n));rod(last,p,.15f-.12f*(k-1)/n,.15f-.12f*k/n,deepScale,lod>1?6:4);last=p;}
 }
 if(lod)spike(wrist,wrist+axisZ*.9f+axisX*.55f,axisX,.22f,horn);
}
void leg(int k,int j,const Pose &q){
 Joint line[4];
 for(int i=0;i<4;i++){
  V v=mirror(limb[k][i].p,j);
  // The body settles over planted feet.
  float up=i?i==1?.5f:0:1;
  v.y+=q.shift*up;v.z+=.035f*q.breath*up;
  line[i]={pos(v.x,v.y,v.z),limb[k][i].h,limb[k][i].w};
 }
 // Side and height exchange as the bone turns towards the ground.
 for(auto &b:line){float t=b.w;b.w=b.h;b.h=t;}
 sweep(line,4,lod>1?5:lod?3:2,lod>1?12:lod?8:6,axisY,k*7+j+90,[&](float h,float u,int){
  return mix(mix(scale,deepScale,sat(.18f+.22f*u)),gold,h<-.5f?.24f:0);});
 V foot=pos(limb[k][3].p.x,limb[k][3].p.y*j,.3f);
 for(int i=-1;i<=2;i++){
  bool back=i==2;
  if(back&&!lod)continue;
  V dir=back?axisX*-1.f:norm(axisX+axisY*(i*.46f));
  float len=back?.62f:i?1.02f:1.24f;
  Joint toe[]={{foot-dir*.1f+axisZ*.08f,.33f,.32f},{foot+dir*(len*.55f)+axisZ*.05f,.25f,.25f},{foot+dir*len-axisZ*.08f,.2f,.19f}};
  sweep(toe,3,lod>1?3:1,lod>1?8:5,axisY,i+17,[&](float,float,int){return mix(scale,deepScale,.62f);});
  V tip=foot+dir*len-axisZ*.02f;
  spike(tip,tip+dir*.55f-axisZ*.25f,axisZ,.17f,horn);
 }
 if(!shadowPass){
  V p=foot+modelTile+axisX*.45f;float d=root(dot(p-eye,p-eye));
  if(d<30)contact(p.x,p.y,1.45f,.9f,d,pz,rgb(0xb79a78),true);
 }
}
void draw(){
 first=last=count;
 if(!here())return;
 V center=place({-2,2,7});
 float d=root(dot(eye-center,eye-center));
 if(d>(shadowPass?75:1400)||(!shadowPass&&!visible(center,24)))return;
 // It breathes and looks around slowly, and moves a wing or its jaw at times.
 const float u=T-49*fl(T/49),limbs=u>4.8f&&u<18.2f?6:.9f;
 const V foot=toCam({px,py,pz})+projectRay(geographic(modelTail));
 notice::Skin skin(0xd2a60001u,1,foot,heading,notice::wait(limbs,mx(0,d-22)));
 if(skin.held){skin.place();last=count;return;}
 float saved=fade,far=guard;int crowd=crowdLOD;crowdLOD=0;
 LocalRig rig;space({px,py,pz},heading,1,d);
 lod=shadowPass?1:d<48*detailScale?2:d<170*detailScale?1:0;
 Pose q=pose();
 for(int k=0;k<2;k++)for(int j=-1;j<=1;j+=2)leg(k,j,q);
 Joint line[trunk+neckParts];
 for(int i=0;i<trunk;i++){
  Joint b=spine[i];
  // Only the free end of the tail sweeps. Its root clears the doorway.
  float tail=sq(sat((4.5f-i)/4.5f));
  b.p.y+=tail*.75f*sin1(T*.83f-i*.42f)*(shadowPass?0:1);b.p.z+=tail*.16f*(1+sin1(T*.57f+i))*(shadowPass?0:1);
  float trunkWeight=sm(5,9,i);b.p.y+=q.shift*trunkWeight;b.p.z+=.035f*q.breath*trunkWeight;
  float chest=i>=hips?1+.026f*q.breath:1;
  line[i]={pos(b.p.x,b.p.y,b.p.z),b.w*chest,b.h*chest};
 }
 // An S-shaped neck shares each turn between its joints.
 constexpr float rise[]={1.02f,1.3f,1.24f,.86f,.34f},length[]={1.35f,1.35f,1.3f,1.15f,.95f},girth[]={1.02f,.86f,.76f,.7f,.68f};
 V p=line[trunk-1].p;
 for(int i=0;i<neckParts;i++){
  float t=(i+1)/float(neckParts),yaw=q.yaw*t*.86f,pitch=rise[i]+q.pitch*t*t*.62f-.12f*q.open*t;
  p=p+(axisX*(cos1(yaw)*cos1(pitch))+axisY*(sin1(yaw)*cos1(pitch))+axisZ*sin1(pitch))*length[i];
  line[trunk+i]={p,girth[i],girth[i]*1.07f};
 }
 int joints=trunk+neckParts;
 sweep(line,joints,lod>1?5:lod?3:1,lod>1?16:lod?10:7,axisX*.35f+axisY*.94f,5,body);
 if(!shadowPass){seat(1,line[12].p+axisZ*(line[12].h*.98f));seat(2,line[10].p+axisZ*(line[10].h*.98f));}
 // Dorsal plates taller over the shoulders and neck, small at the tail.
 int per=lod>1?3:lod?2:1;
 for(int i=1;i<joints-1;i++)for(int n=0;n<per;n++){
  float t=n/float(per);
  auto &a=line[i-1],&b=line[i],&c=line[i+1],&e=line[i<joints-2?i+2:joints-1];
  V at=curve(a.p,b.p,c.p,e.p,t),f=norm(curve(a.p,b.p,c.p,e.p,t+.05f)-curve(a.p,b.p,c.p,e.p,t-.05f));
  float bend=q.yaw*(i-trunk+1)/neckParts;
  V back=i>=trunk-1?axisZ-axisX*cos1(bend)-axisY*sin1(bend):axisZ;
  V up=norm(back-f*dot(back,f));
  float size=(.24f+.62f*sm(3,9,i))*(1-.38f*sm(trunk+1,joints,i))*(n?.76f:1);
  V root=at+up*(mix(b.h,c.h,t)*.95f);
  spike(root,root+up*size-f*(size*.62f),f,size*.55f,n?crest:mix(crest,membrane,.42f));
 }
 // Forked fin at the end of the tail.
 V tip=line[0].p,run=norm(line[0].p-line[1].p),flank=norm(cross(axisZ,run));
 for(int j=-1;j<=1;j+=2){web(line[1].p,tip+run*.7f,tip+flank*(j*.95f)-run*.1f,membrane);web(line[1].p,line[1].p-run*.5f,tip+flank*(j*.95f)-run*.1f,vein);}
 for(int j=-1;j<=1;j+=2)wing(j,q.open,q.breath);
 head(p,q.yaw,q.pitch-.06f,q);
 fade=saved;crowdLOD=crowd;last=count;
}
}
