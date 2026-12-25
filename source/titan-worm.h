// The great worm, Undertow. public/titan-worm.js says where its body lies, as a string of
// points from the lips to the tail. This puts a skin on it, opens its jaws,
// and turns up the land where it goes in and out. Metres at size one.
namespace worms {
constexpr int points=24;
constexpr float girth=84,length=1500;
// What public/titan-worm.js fills in behind the points: how wide the jaws are
// open, and how fast it goes.
enum Extra {JAW=72,SPEED};
struct Spot {V p,along;float r,ground;};
V at[points];float land[points];
// How thick it is, by the share of its length. As `girth` in titan-worm.js.
float thick(float u){return girth*(u<.05f?mix(.80f,1,sm(0,.05f,u)):1-.94f*sm(.40f,1.02f,u));}
void gather(int id){
 const float *f=shapes[id];
 for(int i=0;i<points;i++){
  at[i]=ground+V{f[3*i],f[3*i+1],f[3*i+2]};
  land[i]=elevation(at[i].x+modelTile.x,at[i].y+modelTile.y)-modelTile.z;
 }
}
// A place on the middle line, by its share of the length.
Spot spot(float u){
 const float t=mn(points-1.001f,mx(0,u*(points-1)));const int i=int(t);const float v=t-i;
 const V b=at[i],c=at[i+1],a=i?at[i-1]:b*2-c,d=i+2<points?at[i+2]:c*2-b;
 Spot s;
 s.p=b+((c-a)*.5f)*v+((a*2.f-b*5.f+c*4.f-d)*.5f)*(v*v)+((b*3.f-c*3.f+d-a)*.5f)*(v*v*v);
 s.along=norm(((c-a)*.5f)+(a*2.f-b*5.f+c*4.f-d)*v+((b*3.f-c*3.f+d-a)*1.5f)*(v*v))*-1; // toward the head
 s.r=thick(u);s.ground=mix(land[i],land[i+1],v);
 return s;
}
bool skinned; // the surface shader works out the hide from its place on the body
enum Part {HIDE_,FLESH,HORN_,EARTH};
constexpr int plates=34;
constexpr float step[5]={0,.16f,.55f,.88f,.985f}; // the rings of a plate
// Its place on the skin for the shader in titan-worm.js: how far around, how
// far along, and which part with the light that falls there. The three bytes
// are blended across a triangle, so each has to run evenly along the body.
// `along` is 50 at the lips, one more for each ring of the body, and down to 5
// at the tips of the jaws.
U ink(float around,float along,Part part,V col,V n,float open){
 const float l=sat(dot(n,sun)*.92f+.10f+n.z*.16f)*(.35f+.65f*open);
 if(!skinned)return tint(col*(.42f+.58f*open),l);
 return 0xff000000|U(sat(around)*254.9f)|U(mn(255,mx(0,along)))<<8|(U(part)*64+1+U(l*61))<<16;
}
constexpr float lips=50;
V hideColor(float u,float a){return mix(rgb(0x8d6f52),rgb(0x5b4636),.5f+.5f*cos1(TAU*a))*(1-.15f*u);}
// Overlapping rings of hide. Each one swells toward its hind edge, ends in a
// lip and leaves a deep fold before the next.
void trunk(){
 constexpr int A=64;
 constexpr float swell[5]={.86f,.965f,1.03f,1.065f,.93f},fold[5]={.0f,.6f,1,.95f,.25f};
 const int around=farRig?16:low?28:60,rows=farRig?2:low?3:5;
 V old[A+1],now[A+1];U was[A+1],is[A+1];V side={};bool had=false;
 for(int i=0;i<=plates*rows;i++){
  // Plainer detail leaves rings out, and those that stay keep their place.
  const int plate=i/rows,part=i%rows,j=rows==5?part:part?part+1:0;
  const float u=mn(1,(plate+step[j])/plates),sw=swell[j],open=mx(fold[j],rows==5?0:.2f);
  Spot s=spot(u);
  // A frame that never spins: carried along from ring to ring.
  if(!i)side=norm(ab(s.along.z)>.96f?cross(s.along,V{1,0,0}):cross(V{0,0,1},s.along));
  side=norm(side-s.along*dot(side,s.along));
  const V top=cross(s.along,side);
  // Muscle runs back along it in slow waves.
  const float wave=1+.018f*sin1(u*46-age*2.1f),r=s.r*sw*wave*k;
  const bool show=s.p.z+r>s.ground-22*k;
  if(show)for(int q=0;q<=around;q++){
   const float a=q==around?0:float(q)/around,c=cos1(TAU*a),n=sin1(TAU*a);
   // Broader than high where it lies on its belly, and a ridge along its back.
   const V out=side*n+top*c;
   const float lift=1+.035f*mx(0,c)*mx(0,c)*(plate%2?1.f:.4f);
   const V p=s.p+out*(r*lift);
   const float lean=j==0?.8f:j==1?.42f:j>=3?-.45f:.08f;
   now[q]=modelCam(p);is[q]=ink(float(q)/around,lips+plate*5+j,HIDE_,hideColor(u,a),norm(out+s.along*lean),open);
  }
  if(show&&had)for(int q=1;q<=around;q++){
   tri(old[q-1],now[q-1],now[q],was[q-1],is[q-1],is[q]);tri(old[q-1],now[q],old[q],was[q-1],is[q],was[q]);
  }
  had=show;for(int q=0;q<=around;q++){old[q]=now[q];was[q]=is[q];}
 }
}
// A tooth from its root to its point.
void fang(V root,V tip,V out,float r){
 const V d=norm(tip-root),x=norm(cross(d,out)),y=cross(x,d);V last={},lastN={};const int n=farRig?3:5;
 for(int i=0;i<=n;i++){
  const float a=TAU*i/n;const V o=x*cos1(a)+y*sin1(a),p=root+o*(r*k);
  if(i)tri(modelCam(last),modelCam(p),modelCam(tip),ink(0,0,HORN_,rgb(0xb9a98a),lastN,.55f),ink(0,0,HORN_,rgb(0xb9a98a),o,.55f),ink(0,255,HORN_,rgb(0xe8dcc0),norm(o+d*.4f),1));
  last=p;lastN=o;
 }
}
// The jaws: six lobes hinged on the lips. Closed they meet in a blunt point,
// open they stand out like a flower as wide as three of its bodies.
void mouth(int id,const float *f){
 const float jaw=sat(f[JAW]);const Spot s=spot(0);const V d=s.along;
 V side=norm(ab(d.z)>.96f?cross(d,V{1,0,0}):cross(V{0,0,1},d));side=norm(side-d*dot(side,d));const V top=cross(d,side);
 const float R=s.r*.925f,L=140;const int lobes=6,along=farRig?3:low?5:8,across=farRig?2:low?4:6;
 auto place=[&](float radius,float ahead,float a){return s.p+(side*sin1(a)+top*cos1(a))*(radius*k)+d*(ahead*k);};
 for(int i=0;i<lobes;i++){
  const float mid=(i+.5f)*TAU/lobes,shut=.5f+.5f*sin1(age*1.1f+i*2.1f),wide=jaw*(1-.05f*shut);
  float rad=R,far=0;V back[9],inside[9];U a0[9],b0[9];
  for(int j=0;j<=along;j++){
   const float u=float(j)/along;
   if(j){const float t=u-.5f/along,bend=mix(-.12f-1.05f*t,.30f+1.35f*t,wide);rad+=sin1(bend)*L/along;far+=cos1(bend)*L/along;}
   const float half=PI/lobes*R*1.03f*root(mx(0,1-u*u*(.62f+.38f*u)));
   const float bend=mix(-.12f-1.05f*u,.30f+1.35f*u,wide),thickness=mix(13,3.5f,u);
   V outer[9],inner[9];U a1[9],b1[9];
   for(int q=0;q<=across;q++){
    const float w=2.f*q/across-1,x=w*half;
    // A keel runs down the middle of each lobe.
    const float keel=9*mx(0,1-ab(w)*2.2f)*(1-u);
    const float a=mid+(rad>1?mn(PI/lobes*1.03f,ab(x)/mx(rad,1))*(w<0?-1:1):0);
    const V out=side*sin1(a)+top*cos1(a),n=norm(out*cos1(bend)-d*sin1(bend));
    outer[q]=place(rad+keel,far,a);inner[q]=outer[q]-n*((thickness+keel)*k);
    const V tilt=norm(n+(side*cos1(a)-top*sin1(a))*(w*.35f));
    const float at0=sat((a<0?a+TAU:a)/TAU*.999f);
    a1[q]=ink(at0,lips-u*45,HIDE_,hideColor(0,at0),tilt,.45f+.55f*mn(1,(1-ab(w))*2.5f));
    b1[q]=ink(at0,lips-u*45,FLESH,rgb(0x6d2a26),tilt*-1,.35f+.5f*wide);
   }
   if(j)for(int q=1;q<=across;q++){
    auto quad=[&](V *p,V *q0,U *c,U *e){tri(modelCam(q0[q-1]),modelCam(p[q-1]),modelCam(p[q]),e[q-1],c[q-1],c[q]);tri(modelCam(q0[q-1]),modelCam(p[q]),modelCam(q0[q]),e[q-1],c[q],e[q]);};
    quad(outer,back,a1,a0);quad(inner,inside,b1,b0);
    if(q==1||q==across){const int e=q==1?0:across;tri(modelCam(back[e]),modelCam(outer[e]),modelCam(inner[e]),b0[e],b1[e],b1[e]);tri(modelCam(back[e]),modelCam(inner[e]),modelCam(inside[e]),b0[e],b1[e],b0[e]);}
   }
   // Teeth along both edges and down the middle, pointing back into the throat.
   if(j&&j<along&&!farRig&&jaw>.04f)for(int e=0;e<=across;e+=low?across:across/2){
    const V n=norm(outer[e]-inner[e]);
    fang(inner[e],inner[e]-n*((e==across/2?26:20)*k*(1-.5f*u))-d*(14*k),d,5.5f*(1-.4f*u));
   }
   for(int q=0;q<=across;q++){back[q]=outer[q];inside[q]=inner[q];a0[q]=a1[q];b0[q]=b1[q];}
  }
 }
 if(jaw<=.02f&&farRig)return;
 // The throat, ring behind ring of teeth, down to where something glows.
 const int n=farRig?10:low?16:26,deep=5;V last[27];U lit[27];
 for(int j=0;j<=deep;j++){
  const float u=float(j)/deep,gulp=1+.04f*sin1(age*2.4f+u*7),r=R*mix(.86f,.34f,u*u)*gulp;const Spot b=spot(u*150/length);
  V now[27];U is[27];
  for(int q=0;q<=n;q++){
   const float a=TAU*q/n;const V o=side*sin1(a)+top*cos1(a);now[q]=b.p+o*(r*k);
   is[q]=ink(float(q)/n,lips+u*150,FLESH,mix(rgb(0x7a2f28),rgb(0x1f0b0a),u),norm(d*.7f-o),mix(.75f,.12f,u)*(.3f+.7f*jaw));
  }
  if(j)for(int q=1;q<=n;q++){tri(modelCam(last[q-1]),modelCam(now[q]),modelCam(now[q-1]),lit[q-1],is[q],is[q-1]);tri(modelCam(last[q-1]),modelCam(last[q]),modelCam(now[q]),lit[q-1],lit[q],is[q]);}
  if(j<deep&&!farRig&&jaw>.04f)for(int q=0;q<n;q+=low?2:1){
   const float a=TAU*(q+.5f*(j&1))/n;const V o=side*sin1(a)+top*cos1(a),root0=b.p+o*(r*k);
   fang(root0,root0-o*((24-9*u)*k)-d*((10+6*u)*k),d,4.6f-2*u);
  }
  for(int q=0;q<=n;q++){last[q]=now[q];lit[q]=is[q];}
 }
}
// The jewel sits deep in the throat: only an open mouth shows it.
constexpr float buried=52;
void jewelIn(int id,bool alive){
 gem[id]=count;
 if(alive){
  const Spot s=spot(buried/length);const V d=s.along,x=norm(ab(d.z)>.96f?cross(d,V{1,0,0}):cross(V{0,0,1},d)),y=cross(d,x);
  const int from=count;
  for(int i=0;i<7;i++){
   const float u=i*TAU/7,v=(i+1)*TAU/7,r=26;
   const V l=s.p+(x*cos1(u)+y*sin1(u))*(r*k),h=s.p+(x*cos1(v)+y*sin1(v))*(r*k);
   face(l,h,s.p+d*(34*k),i%3?0xff4a62f4:0xff9cb8ff);face(h,l,s.p-d*(30*k),i%2?0xff141f9c:0xff1e2ec8);
  }
  shine(from);
 }
 endGem[id]=count;
}
// Broken ground. A bank of clods stands around every place where the body
// goes through the land, dust pours off it, and when the back runs just below
// the turf a long hump travels with it.
// Torn up land carries its own place on the chart, so its grain stays where
// it is while the worm goes by.
U earthen(V p,V n,float tone){
 auto fold=[](float x){x=x/816;return ab((x-fl(x))*2-1);};
 const float open=.55f+.45f*tone;
 return ink(fold(p.x+modelTile.x),fold(p.y+modelTile.y)*255,EARTH,mix(soil*.62f,soil,tone),n,open);
}
void clod(V p,float s,int salt,float tone){lump(p,V{s,s,s*.8f},salt,[&](V at,V n,float g){return earthen(at,n,mix(tone,g,.5f));});}
struct Turf {V p,at;U c;};
Turf turf(V p,V n,float tone){return {p,modelCam(p),earthen(p,norm(n),tone)};}
void patch(const Turf &a,const Turf &b,const Turf &c,const Turf &d){tri(a.at,b.at,c.at,a.c,b.c,c.c);tri(a.at,c.at,d.at,a.c,c.c,d.c);}
void breach(V c,V d,float r,float speed,int salt){
 const V flat=norm(V{d.x,d.y,.0001f}),across={-flat.y,flat.x,0};
 // The cut of the ground through a leaning tube is an ellipse.
 const float long_=mn(2.6f,1/mx(.36f,ab(d.z)));const int n=farRig?14:low?26:40;
 auto spotOn=[&](float a,float far,float h){
  V p=c+flat*(cos1(a)*r*far*mix(1,long_,1/mx(1,far))*k)+across*(sin1(a)*r*far*k);
  p.z=elevation(p.x+modelTile.x,p.y+modelTile.y)-modelTile.z+h*k;return p;};
 constexpr float far[6]={.93f,1.10f,1.26f,1.48f,1.85f,2.4f},high[6]={-14,25,33,19,7,-3},steep[6]={-1.3f,-.9f,.1f,.8f,.5f,.2f};
 Turf last[41];
 for(int j=0;j<6;j++){
  Turf now[41];
  for(int i=0;i<=n;i++){
   const int e=i%n;const float g=rand1(e*7+j*31+salt),h=rand1(e*3+j*17+salt+5),a=TAU*(e+.5f*(g-.5f))/n;
   const V p=spotOn(a,far[j]*(1+.10f*(h-.5f)),high[j]*(j&&j<5?.5f+g:1));
   const V out=flat*cos1(a)+across*sin1(a);now[i]=turf(p,out*(steep[j]+.9f*(h-.5f))+V{0,0,1}+across*(.7f*(g-.5f)),g);
  }
  if(j)for(int i=1;i<=n;i++)patch(last[i-1],now[i-1],now[i],last[i]);
  for(int i=0;i<=n;i++)last[i]=now[i];
 }
 // Slabs of turf as big as houses lean outward on the bank.
 if(!farRig)for(int i=0;i<26;i++){
  const float a=TAU*i/26+rand1(i+salt),g=rand1(i*5+salt),s=(7+17*g*g);
  const V p=spotOn(a,1.12f+.75f*rand1(i*9+salt),s*.4f+14*(1-g));clod(p,s,i*8+salt,g);
 }
 // Earth streams off the moving body and falls. Dust hangs around it.
 const float flow=sat(speed/45);
 for(int i=0,m=farRig?8:20;i<m;i++){
  const float g=rand1(i*3+salt),life=5+3*g,u=age/life+rand1(i*11+salt);const float t=u-fl(u),a=TAU*rand1(i*13+salt+fl(u)*7);
  puff(spotOn(a,1.05f+1.5f*t,18+70*t*(.5f+g)),k*(26+75*t),(.12f+.55f*flow)*sm(0,.12f,t)*sm(1,.45f,t),mix(soil,sand,.25f+.5f*g));
 }
 if(!farRig&&flow>.1f)for(int i=0;i<22;i++){
  const float g=rand1(i*3+salt+90),life=2.6f,u=age/life+g;const float t=(u-fl(u))*life,a=TAU*rand1(i*13+salt+fl(u)*5);
  V p=spotOn(a,1.02f+.22f*t,0);p.z=p.z+k*(10+(26+34*g)*t*flow-4.9f*t*t);
  if(p.z>c.z-r*k)clod(p,2+5*g*g,i*8+salt,g);
 }
}
void hump(float speed){
 constexpr int N=34;Turf last[8];bool had=false;
 for(int i=0;i<=N;i++){
  const float u=(i-2)*.7f/N;const Spot s=spot(mx(0,u));
  V c=s.p;if(u<0)c=c+s.along*(-u*length*k);
  const float z=elevation(c.x+modelTile.x,c.y+modelTile.y)-modelTile.z,depth=(z-c.z)/k; // of the middle
  const float up=sm(s.r+95,s.r+8,depth)*(depth>s.r*.75f?1.f:0.f)*sm(-.05f,.03f,u)*sm(.7f,.5f,u);
  const bool show=up>.03f;Turf now[8];
  const V flat=norm(V{s.along.x,s.along.y,.0001f}),across={-flat.y,flat.x,0};
  if(show)for(int q=0;q<8;q++){
   const float w=q/3.5f-1,x=w*s.r*1.35f*k,g=rand1(U(i*8+q));V p=c+across*x;
   p.z=elevation(p.x+modelTile.x,p.y+modelTile.y)-modelTile.z+k*(up*(30*(1-w*w)+(q&&q<7?9*g:0))-(q&&q<7?0:4));now[q]=turf(p,across*(w*1.1f*up)+flat*(.7f*(g-.5f))+V{0,0,1},g);
  }
  if(show&&had)for(int q=1;q<8;q++)patch(last[q-1],now[q-1],now[q],last[q]);
  if(show&&i%2==0&&speed>4){const float g=rand1(i+5),v=age/4+g,t=v-fl(v);puff(now[3].p+V{0,0,k*(8+40*t)},k*(22+50*t),.42f*up*sm(0,.15f,t)*sm(1,.4f,t),mix(soil,sand,.3f+.4f*g));}
  had=show;for(int q=0;q<8;q++)last[q]=now[q];
 }
}
}
// `q` is its row in `bodies`, shapes[id] what titan-worm.js says about it.
void worm(float *q,int id,bool shaded){
 using namespace worms;
 const float *f=shapes[id];skinned=shaded;gather(id);
 {Region jaws(id,1);mouth(id,f);}
 {Region body(id,2);trunk();}
 hump(f[SPEED]);
 for(int i=1,n=0;i<points&&n<4;i++){
  const float a=at[i-1].z-land[i-1],b=at[i].z-land[i];if(a*b>=0)continue;
  const Spot s=spot((i-1+a/(a-b))/(points-1));breach(s.p,s.along,s.r,f[SPEED],41*++n+id*7);
 }
 jewelIn(id,q[8]<0);
}
// Every stretch of the body that is not wholly under ground.
template<class F> void wormBones(const float *q,int id,F &part){
 using namespace worms;gather(id);
 for(int i=0;i+1<points;i++){
  const float r=thick(float(i)/(points-1)),t=thick(float(i+1)/(points-1));
  if(at[i].z+r*k<land[i]&&at[i+1].z+t*k<land[i+1])continue;
  part(at[i],at[i+1],r,t,i?2:1);
 }
}
