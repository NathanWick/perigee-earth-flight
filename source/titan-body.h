// Bodies of the three summit guardians. Included inside namespace summits.
// Everything is lofted from the same joints that carry the rider, the feet
// and the crown, in a local frame where +X faces forward and +Z is up.

// Joints. The surface shader anchors its rock, hide and windows here, so detail
// travels with a limb however it swings, turns and rolls. The H ones belong to
// a second pair of legs, REAR to the back that hangs between the two pairs.
enum Bone {TRUNK,THIGH_R,SHIN_R,FOOT_R,THIGH_L,SHIN_L,FOOT_L,UPPER_L,FORE_L,UPPER_R,FORE_R,SKULL,NAPE,HAND_L,HAND_R,REAR,
 THIGH_HR,SHIN_HR,FOOT_HR,THIGH_HL,SHIN_HL,FOOT_HL,BONES};
// Three rows that turn a place seen from the eye, in metres, into a place on
// that limb, then how high its joint sits on a body at rest.
constexpr int boned=4;
float bones[boned][BONES][16];
API(boneData) float* boneData(){return bones[0][0];}
API(boneCount) int boneCount(){return BONES;}
// The three axes a part is built along. They need not have length one: a part
// that is drawn larger keeps its marks, only larger.
struct Frame {V x,y,z;};
Frame limbFrame(V a,V b,V side){const V f=norm(b-a),x=norm(side-f*dot(side,f));return {x*k,cross(f,x)*k,f*-k};}
float restOf(int id,Bone b);
// The low bits of red, green and blue name the joint. The renderer reads them
// back. `f` is measured from the very corners drawn here, so skin and shape
// move as one.
void bind(int id,int from,Bone b,V at,const Frame &f){
 if(!gpu)return;
 if(id<boned&&!imprint::open){
  const V u=f.x*(1/k),v=f.y*(1/k),w=f.z*(1/k),p=(at-(eye-modelTile))+(modelTail-cameraTail);
  const V rows[]={cross(v,w),cross(w,u),cross(u,v)};const float all=dot(u,rows[0]);
  float *q=bones[id][b];
  if(ab(all)>1e-4f)for(int i=0;i<3;i++){const V r=rows[i]*(1/all);q[4*i]=r.x/chartEast;q[4*i+1]=r.y;q[4*i+2]=r.z;q[4*i+3]=-dot(r,p);}
  q[12]=restOf(id,b)*k;
 }
 const U mark=U(b&3)|U(b>>2&3)<<8|U(b>>4)<<16;
 for(int i=from;i<count;i++)if((verts[i].c>>24)==255)verts[i].c=(verts[i].c&~0x30303u)|mark;
}
Frame bodyFrame(){return {axisX,axisY,axisZ};}
float lattice(int x,int y,int z){return rand1(seed(x,y)+U(z)*0x85ebca6bu);}
float noise3(V p){
 int i=fl(p.x),j=fl(p.y),n=fl(p.z);
 float u=sm(0,1,p.x-i),v=sm(0,1,p.y-j),w=sm(0,1,p.z-n);
 auto sheet=[&](int z){return mix(mix(lattice(i,j,z),lattice(i+1,j,z),u),mix(lattice(i,j+1,z),lattice(i+1,j+1,z),u),v);};
 return mix(sheet(n),sheet(n+1),w);
}
float crease(V p){return 1-ab(2*noise3(p)-1);}

// A bow from the hips and a turn of the waist, for a direction in the body.
V turned(const float *g,V v){
 const float c=cos1(g[9]),s=sin1(g[9]),d=cos1(g[11]),e=sin1(g[11]),x=v.x*c+v.z*s;
 return {x*d-v.y*e,x*e+v.y*d,v.z*c-v.x*s};
}
// Where the stride and the bow take a point of the upright body.
float hinge=430;
float hingeOf(int id);
V carry(const float *g,V p){
 V v=turned(g,{p.x-g[2]*p.y,p.y+g[2]*p.x+g[1]*(p.z-hinge+20)+g[0],p.z-g[1]*p.y-hinge});
 return {v.x+g[10],v.y,v.z+hinge+g[8]};
}
// The hips and everything above them in mid stride. The same as `carry` in
// titan-moves.js.
struct Torso {
 V x=axisX,y=axisY,z=axisZ,o=origin;
 Torso(int id){
  hinge=hingeOf(id);
  const float *g=gaits[id];
  auto world=[&](V v){return x*v.x+y*v.y+z*v.z;};
  axisX=world(turned(g,{1,g[2],0}));axisY=world(turned(g,{-g[2],1,-g[1]}));axisZ=world(turned(g,{0,g[1],1}));
  origin=o+world(carry(g,{0,0,0}));
 }
 ~Torso(){axisX=x;axisY=y;axisZ=z;origin=o;}
};
enum Hide {STONE,HIDE,PLATE};
// What grows on a skin: pines on its ledges, or long hair down its sides.
enum Growth {BARE,PINES,HAIR};
struct Coat {
 Hide kind;V main,dark,cap;
 // Relief in metres, and how much snow settles on ledges.
 float rough,snow;int salt;
 Growth grows=BARE;float dense=0,tall=0;V tip={};
 // How much of it broke along flat faces. 0 is round, 1 a sharp five to seven sided block.
 float broken=0;
};
struct Ring {V c;float w,d;};
// Light, then the air between the eye and this point. Deep folds stay dark.
U inkAt(V n,V col,float open){
 float l=sat(dot(n,sun)*.92f+.10f+n.z*.16f);
 return tint(col*(.42f+.58f*open),l*(.35f+.65f*open));
}
// Relief depends only on where a point sits on its limb, never on the pose.
// Remember it per vertex, so a walking guardian costs little more than its
// transforms. Each table belongs to one part at one level of detail.
struct Relief {U key;short lift[67][54],open[67][54];};
Relief reliefs[256];
Relief &reliefFor(U key,bool &made){
 key|=1;
 U slot=key>>8;
 for(int i=0;i<8;i++){
  Relief &r=reliefs[(slot+i)&255];
  if(r.key==key){made=true;return r;}
  if(!r.key){r.key=key;made=false;return r;}
 }
 Relief &r=reliefs[slot&255];r.key=key;made=false;return r;
}
// A stand of pines on a ledge. Trees the player knows the size of say more
// about the size of what they stand on than anything else can.
void pines(V p,U n,const Coat &c){
 if(imprint::walking)return;
 for(int i=0;i<3;i++){
  float f=rand1(n+i*7),g=rand1(n+i*13+3),h=c.tall*(.6f+.7f*f);
  V at=p+(axisX*(g-.5f)+axisY*(rand1(n+i*3+9)-.5f))*44-axisZ*5;
  V green=mix(rgb(0x1d3a27),rgb(0x37552c),g);
  for(int j=0;j<2;j++){
   V foot=at+axisZ*(h*(.12f+.34f*j)),top=at+axisZ*(h*(.66f+.34f*j));float r=h*(.27f-.09f*j);
   V last=foot+axisX*r;
   for(int q=1;q<=5;q++){
    V d=axisX*cos1(TAU*q/5)+axisY*sin1(TAU*q/5),now=foot+d*r;
    float l=sat(dot(norm(d+axisZ*.5f),sun)*.7f+.36f);
    tri(modelCam(last),modelCam(now),modelCam(top),tint(green*.6f,l),tint(green*.6f,l),tint(mix(green,c.cap,c.snow*.3f),l));last=now;
   }
  }
 }
}
// One long lock of hair. It hangs from the skin, and swings behind the body.
void lock(V p,V n,V down,U seedOf,const Coat &c){
 if(imprint::walking)return;
 // Right at the lens a lock would hang over the picture like a board, so for
 // whoever walks through this fur it parts.
 const float part=sm(.3f,1.1f,root(range2(p-(eye-modelTile)))/(k*c.tall));if(part<.02f)return;
 float f=rand1(seedOf),len=c.tall*(.55f+.9f*f)*part,w=len*.095f;
 float swing=(sin1(age*(.55f+.2f*f)+f*9+p.z*.004f)*.10f)*len;
 V fall=norm(norm(mix(down,axisZ*(-1/k),.45f))+n*.36f);
 // On top of a shoulder it lies down along the skin instead of growing into it.
 const float top=sat(dot(n,axisZ)/k);
 if(const float into=dot(fall,n);into<.04f)fall=norm(fall-n*(into-.04f)+(n-axisZ*(dot(n,axisZ)/(k*k)))*.5f);
 const V side=norm(cross(fall,n));
 // Two or three strands, so its edge is ragged and not one big tooth.
 for(int i=0;i<3;i++){
 V a=p+n*(k*3)+side*(k*w*(i-1)*1.25f),m=a+fall*(k*len*.55f)+n*(k*len*(.13f-.12f*top))+side*(k*swing*.4f),b=m-axisZ*(len*(1-.7f*top)*(.34f+.34f*rand1(seedOf+i*11)))+side*(k*(swing+w*(i-1)*.8f));
 V ink=mix(c.main,c.tip,.15f+.7f*rand1(seedOf+5+i));float l=sat(dot(n,sun)*.62f+.34f+n.z*.2f);
 U root0=tint(c.dark,l*.8f),mid=tint(ink*.8f,l),end=tint(ink*1.12f,l);
 V A=modelCam(a-side*(k*w*.3f)),B=modelCam(a+side*(k*w*.3f)),C=modelCam(m-side*(k*w*.8f)),D=modelCam(m+side*(k*w*.8f)),E=modelCam(b);
 tri(A,B,C,root0,root0,mid);tri(C,B,D,mid,root0,mid);tri(C,D,E,mid,mid,end);
 }
}
// A closed skin over rings. Rings are Catmull-Rom interpolated, displaced by
// relief fixed to the limb, and lit from the displaced surface.
void skin(const Ring *r,int n,V side,int around,int along,const Coat &c){
 constexpr int A=54,B=66;
 static V at[B+1][A+1];static float dip[B+1][A+1];static V heart[B+1];
 float far=root(range2(r[n/2].c))/k;
 // Close up on a graphics card the skin is half as fine again.
 float cut=farRig?3:far>2600?2:gpu&&!low&&far<1500?.667f:1;
 around=mx(6,mn(A,int(around/cut)));along=mx(n-1,mn(B,int(along/cut)));
 float run=0;
 side=norm(side);
 static float ringX[A+1],ringY[A+1];
 {const int faces=5+((c.salt%3)+3)%3;const float wide=TAU/faces,turn=c.salt*.61f;
 for(int q=0;q<around;q++){
  const float a=TAU*q/around;float cutOff=1;
  if(c.broken>0){float g=a+turn;g-=wide*fl(g/wide);cutOff=mix(1,cos1(wide*.5f)*1.07f/cos1(g-wide*.5f),c.broken);}
  ringX[q]=cos1(a)*cutOff;ringY[q]=sin1(a)*cutOff;
 }}
 bool made=true;
 Relief *table=c.kind==PLATE?nullptr:&reliefFor(hash(U(c.kind)+U(c.salt+400)*4+U(n)*8192+U(r[n/2].w)*0x9e3779b1u)^hash(U(around*128+along)),made);
 for(int j=0;j<=along;j++){
  float t=float(j)*(n-1)/along;int i=mn(n-2,int(t));t-=i;
  const Ring &b=r[i],&d=r[i+1],&a=r[i?i-1:0],&e=r[i+2<n?i+2:n-1];
  auto curve=[&](auto a,auto b,auto c,auto d){return b+((c-a)*.5f)*t+((a*2.f-b*5.f+c*4.f-d)*.5f)*(t*t)+((b*3.f-c*3.f+d-a)*.5f)*(t*t*t);};
  struct F{float v;F operator+(F o){return{v+o.v};}F operator-(F o){return{v-o.v};}F operator*(float s){return{v*s};}};
  V mid=curve(a.c,b.c,d.c,e.c);
  float w=mx(0,curve(F{a.w},F{b.w},F{d.w},F{e.w}).v),h=mx(0,curve(F{a.d},F{b.d},F{d.d},F{e.d}).v);
  V f=norm(mix(mix(b.c-a.c,d.c-b.c,.5f),mix(d.c-b.c,e.c-d.c,.5f),t));
  if(!i)f=norm(mix(d.c-b.c,f,t));
  V x=norm(side-f*dot(side,f)),y=cross(f,x);
  if(j){V s=mid-heart[j-1];run+=root(dot(s,s))/k;}
  heart[j]=mid;
  for(int q=0;q<=around;q++){
   if(q==around){at[j][q]=at[j][0];dip[j][q]=dip[j][0];break;}
   float u=ringX[q],v=ringY[q],lift=0,open=1;
   if(made){if(table){lift=table->lift[j][q]*(1/4096.f);open=table->open[j][q]*(1/4096.f);}}
   else{
   V p={u*w+c.salt*71.f,v*h,run};
   if(c.kind==STONE){
    // Fractured blocks between deep joints, with ledges along the strata.
    float block=crease(p*(1/118.f)),joint=crease(p*V{1/63.f,1/63.f,1/41.f}+V{9,4,2});
    float ledge=p.z/47+1.9f*noise3(p*(1/160.f));ledge-=fl(ledge);
    // Some blocks stand out whole and others fell away long ago.
    float shelf=noise3(p*V{1/86.f,1/86.f,1/58.f}+V{3,11,5})*4;shelf=(fl(shelf)+sm(.36f,.64f,shelf-fl(shelf)))*.25f;
    lift=(.95f*block+.52f*joint+1.15f*(shelf-.5f)+.42f*sm(.12f,.86f,ledge)*(1-sm(.9f,1,ledge))-.98f);
    open=sat(.32f+1.05f*block*joint+.34f*ledge);
   }else if(c.kind==HIDE){
    // Heavy folds across the limb and long muscle beneath them.
    float fold=crease(V{p.x/150,p.y/150,p.z/38}),brawn=noise3(p*V{1/84.f,1/84.f,1/210.f});
    lift=.62f*fold+.9f*brawn-.76f;open=sat(.40f+.72f*fold);
   }
   table->lift[j][q]=short(lift*4096);table->open[j][q]=short(open*4096);
   }
   float amp=c.rough*sat(mn(w,h)/70);
   at[j][q]=mid+(x*(u*(w+lift*amp))+y*(v*(h+lift*amp)))*k;dip[j][q]=open;
  }
 }
 U prev[A+1],now[A+1];V old[A+1],cam[A+1];bool hid[A+1],away[A+1];
 V eyeAt=eye-modelTile;const int n0=n*7;
 for(int j=0;j<=along;j++){
  int a=mx(0,j-1),b=mn(along,j+1);
  for(int q=0;q<=around;q++){
   int l=q?q-1:around-1,m=q<around?q+1:1;
   V nrm=norm(cross(at[j][m]-at[j][l],at[b][q]-at[a][q])),out=at[j][q]-heart[j];
   if(dot(out,out)<k*k)nrm=norm(heart[j]-heart[j?j-1:1]);
   else if(dot(nrm,out)<0)nrm=nrm*-1;
   float open=dip[j][q];V col=mix(c.dark,c.main,open);
   if(c.snow>0){
    float bed=sm(.38f,.71f,nrm.z+.20f*(open-.5f))*c.snow;
    col=mix(col,c.cap,bed);open=mix(open,1,bed*.7f);
   }
   if(c.grows&&gpu&&!farRig&&params[144]!=2&&q<around&&dot(out,out)>k*k*400){
    U n=seed(j*37+c.salt*5,q+n0);float chance=rand1(n)/mn(1,cut*cut); // as many on a finer skin
    if(c.grows==PINES){if(nrm.z>.52f&&chance<c.dense)pines(at[j][q],n,c);}
    else if(chance<c.dense){int e=j?j:1;V run=norm(heart[e]-heart[e-1]);if(run.z>0)run=run*-1;lock(at[j][q]+(at[j][m]-at[j][l])*(.4f*(rand1(n+2)-.5f)),nrm,run,n,c);}
   }
   now[q]=inkAt(nrm,col,open);cam[q]=modelCam(at[j][q]);
   V d=eyeAt-at[j][q];float s=dot(nrm,d);away[q]=!imprint::walking&&s<0&&s*s>.05f*dot(d,d);
   if(q&&j){
    if(!(away[q]&&away[q-1]&&hid[q]&&hid[q-1])){
     tri(old[q-1],cam[q-1],cam[q],prev[q-1],now[q-1],now[q]);
     tri(old[q-1],cam[q],old[q],prev[q-1],now[q],prev[q]);
    }
   }
  }
  for(int q=0;q<=around;q++){prev[q]=now[q];old[q]=cam[q];hid[q]=away[q];}
 }
}
// A tapering crag, horn or claw that bends from a to b.
void horn(V a,V b,V bend,float r,float flat,int n,const Coat &c){
 V m=mix(a,b,.45f)+bend;
 Ring q[]={{a,r,r*flat},{mix(mix(a,m,.55f),mix(m,b,.1f),.1f),r*.86f,r*.86f*flat},{m,r*.56f,r*.56f*flat},{mix(m,b,.6f)+bend*.2f,r*.26f,r*.26f*flat},{b,0,0}};
 V f=norm(b-a);
 skin(q,5,ab(dot(f,axisY))>.8f*k?axisX:axisY,n,farRig?4:9,c);
}
void crag(V a,V b,float r,const Coat &c){horn(a,b,(axisX*(rand1(U(r*7))-.5f)+axisY*(rand1(U(r*11))-.5f))*(r*.4f),r,.72f,14,c);}

// Limbs share one path through their joints, so knees and elbows never gap.
struct Girth {float root,upper,joint,lower,end;};
void limbSkin(int id,V a,V b,V c,Girth g,V side,Bone first,const Coat &coat){
 int from=count;
 Ring up[]={{mix(a,b,-.24f),0,0},{mix(a,b,-.15f),g.root*.6f,g.root*.6f},{a,g.root,g.root*1.04f},{mix(a,b,.42f),g.upper,g.upper*1.12f},{mix(a,b,.86f),g.joint,g.joint*1.06f},{mix(a,b,1.10f),g.joint*.8f,g.joint*.8f},{mix(a,b,1.26f),0,0}};
 skin(up,7,side,24,20,coat);bind(id,from,first,a,limbFrame(a,b,side));
 from=count;
 Coat low=coat;low.salt+=5;
 Ring down[]={{mix(b,c,-.30f),0,0},{mix(b,c,-.18f),g.joint*.7f,g.joint*.7f},{mix(b,c,-.02f),g.joint*1.02f,g.joint*1.08f},{mix(b,c,.33f),g.lower,g.lower*1.13f},{mix(b,c,.8f),g.end,g.end*1.05f},{mix(b,c,1.09f),g.end*.92f,g.end*.92f},{mix(b,c,1.17f),g.end*.5f,g.end*.5f},{mix(b,c,1.19f),0,0}};
 skin(down,8,side,24,20,low);bind(id,from,Bone(first+1),b,limbFrame(b,c,side));
}
void footSkin(int id,const Sole &s,V ankle,Bone bone,const Coat &c,bool clawed,V nail){
 int from=count;
 V p=s.base+axisZ*6;
 Ring heel[]={{p-axisX*122+axisZ*30,20,16},{p-axisX*78+axisZ*42,84,46},{p+axisX*12+axisZ*54,104,60},{p+axisX*88+axisZ*37,104,41},{p+axisX*132+axisZ*24,62,24}};
 skin(heel,5,axisY,18,14,c);
 Ring cuff[]={{ankle+axisZ*34,82,84},{mix(ankle,p,.45f)+axisX*10,96,104},{p+axisX*14+axisZ*26,98,118}};
 skin(cuff,3,axisY,16,6,c);
 for(int j=-1;j<=1;j++){
  V a=p+axisX*(j?88:104)+axisY*(j*54)+axisZ*33,b=p+axisX*(j?168:190)+axisY*(j*77)+axisZ*17;
  Ring toe[]={{a-axisX*30,34,30},{a,37,34},{mix(a,b,.55f)+axisZ*7,33,29},{b,26,20},{b+axisX*14,8,7}};
  Coat t=c;t.salt+=j+3;t.rough*=.4f;
  skin(toe,5,axisY,12,8,t);
  if(clawed){Coat n=t;n.kind=PLATE;n.main=nail;n.dark=nail*.55f;n.snow=0;horn(b+axisZ*5,b+axisX*54-axisZ*17,axisZ*11,17,.9f,8,n);}
 }
 bind(id,from,bone,s.base,bodyFrame());
}
void drawPuffs(){
 int order[260];
 for(int i=0;i<puffed;i++){
  int j=i;float d=range2(puffs[i].p);
  for(;j&&range2(puffs[order[j-1]].p)<d;j--)order[j]=order[j-1];
  order[j]=i;
 }
 for(int i=0;i<puffed;i++){
  const Puff &a=puffs[order[i]];
  float d=root(range2(a.p));if(d<1)continue;
  V v=projectRay(geographic(a.p-(eye-modelTile)));
  if(v.z< -a.r)continue;
  float thick=a.thick*sm(a.r*.35f,a.r*1.5f,v.z);if(thick<.02f)continue;
  fade=sat(fog(d)*.8f);
  float up=.5f+.5f*dot(norm(a.p-(eye-modelTile)),sun);
  U core=(tint(a.col,.62f+.3f*up)&0xffffff),rim=core|0x1000000;
  core|=U(1+mn(8,8*thick)+.5f)<<24;
  V last={};
  for(int q=0;q<=9;q++){
   V e=v+V{cos1(TAU*q/9+i)*a.r,sin1(TAU*q/9+i)*a.r,0};
   if(q)tri(v,last,e,core,rim,rim);
   last=e;
  }
 }
 puffed=0;
}
#include "titan-forms.h"
