// Mallard: ducks and drakes.
// Stand is in avian.h. The frame is set, with its origin on the ground, or at
// the water line for a swimmer, and lengths are in units of the animal's size.
namespace avian::mallard {
const V green=rgb(0x12805a),gloss=rgb(0x2fae7c),deepGreen=rgb(0x0f5f52),white=rgb(0xfbf8ee),
 chestnut=rgb(0x83442a),flankGrey=rgb(0xd3d0c8),mantle=rgb(0x8d8174),stern=rgb(0x20232b),
 brown=rgb(0xa07a52),dark=rgb(0x5d432e),buff=rgb(0xdcbf92),blue=rgb(0x2f5fc4),web=rgb(0xf08a2c);
// The body from tail to breast: place, half width, half depth, and height of the middle.
constexpr int cuts=9;
constexpr float hull[cuts][4]={{-.60f,0,0,.125f},{-.52f,.085f,.060f,.100f},{-.38f,.165f,.135f,.055f},{-.29f,.205f,.175f,.030f},
 {-.08f,.250f,.218f,.004f},{.14f,.256f,.226f,0},{.31f,.215f,.202f,.022f},{.43f,.125f,.125f,.050f},{.475f,0,0,.062f}};
// Turn the frame about a point that keeps its place, and put it back at the end.
struct Frame{
 V o=origin,x=axisX,y=axisY,z=axisZ;
 void back()const{origin=o;axisX=x;axisY=y;axisZ=z;}
 ~Frame(){back();}
};
void yaw(float a){const V x=axisX,y=axisY;axisX=x*cos1(a)+y*sin1(a);axisY=y*cos1(a)-x*sin1(a);}
void pitch(float a){const V x=axisX,z=axisZ;axisX=x*cos1(a)+z*sin1(a);axisZ=z*cos1(a)-x*sin1(a);}
// Positive leans the top toward the left.
void roll(float a){const V y=axisY,z=axisZ;axisZ=z*cos1(a)+y*sin1(a);axisY=y*cos1(a)-z*sin1(a);}
// A place on the skin of the body, at an angle up from the side.
struct Spot{V p,out;};
Spot skinAt(float x,float angle,int j){
 int i=1;while(i<cuts-1&&hull[i][0]<x)i++;
 const float *a=hull[i-1],*b=hull[i],u=sat((x-a[0])/(b[0]-a[0]));
 const float w=mix(a[1],b[1],u),d=mix(a[2],b[2],u),c=cos1(angle),s=sin1(angle);
 return {pos(x,j*w*c,mix(a[3],b[3],u)+d*s),norm(axisY*(j*c*d)+axisZ*(s*w))};
}
V coat(bool male,int i,float z){
 if(!male){
  // Broken browns, darker above and pale below.
  const V c=z>.6f?mix(brown,dark,.45f):z<-.6f?mix(brown,buff,.65f):brown;
  return (i+int(z*3+4))&1?c:mix(c,z>0?dark:buff,.22f);
 }
 if(i<3)return stern;
 // A white patch parts the black stern from the grey side.
 if(i==3)return z>.6f?stern:white;
 if(i>=6)return chestnut;
 return z>.6f?mantle:flankGrey;
}
V crest(bool male,float z){
 if(male)return z>.6f?gloss:z>-.1f?green:deepGreen;
 return z>.8f?dark:mix(buff,brown,z<-.3f?.05f:.30f);
}
void tail(const Stand &s,float wag,bool fine){
 const Frame old;
 origin=pos(-.47f,0,.100f);yaw(wag);pitch(-.20f);
 const int n=crowdLOD>1?3:s.near?7:5;
 for(int i=0;i<n;i++){
  const float u=2.f*i/(n-1)-1,a=u*.46f;
  const V dir=axisX*-cos1(a)+axisY*sin1(a)+axisZ*(-.10f*u*u);
  // Pale outer feathers on both.
  const V c=s.male?mix(rgb(0xb9b2a6),white,ab(u)):mix(brown,buff,.35f+.6f*ab(u));
  const V from=pos(0,u*.055f,.012f*(1-ab(u)));
  plume(from,from+dir*(.235f-.045f*u*u),(axisY*cos1(a)+axisX*sin1(a))*(.27f/n),axisZ,c,mix(c,s.male?stern:dark,.25f),fine);
 }
 // The drake's black curls stand up over the root of the tail.
 if(s.male&&s.near)for(int j=-1;j<=1;j+=2){
  V p=pos(.015f,.014f*j,.075f);
  for(int i=1;i<=5;i++){
   const float a=2.80f-.95f*(i-1);
   const V q=p+axisX*(.056f*cos1(a))+axisZ*(.056f*sin1(a))+axisY*(.003f*j);
   rod(p,q,(.027f-.003f*i)*s.k,(.024f-.003f*i)*s.k,stern,3);p=q;
  }
 }
}
// A closed wing is a soft shell on the flank, with the blue patch at its rear.
void wing(const Stand &s,int j,bool fine){
 constexpr float along[]={-.50f,-.40f,-.315f,-.285f,-.155f,-.125f,.05f,.18f,.26f},half[]={.10f,.36f,.50f,.53f,.58f,.58f,.60f,.46f,.14f};
 const V top=s.male?mantle:mix(brown,dark,.30f),quill=s.male?rgb(0x6d6259):dark;
 const int rows=s.near?4:2;
 Corner prior[5];
 for(int i=0;i<9;i++){
  const float up=.34f+.22f*sm(0,-.5f,along[i]),thick=.040f*sm(0,.4f,half[i]);
  Corner line[5];V out[5];
  for(int v=0;v<=rows;v++){
   const float w=2.f*v/rows-1;
   const Spot q=skinAt(along[i],up+half[i]*w,j);
   // The edges lie close on the feathers of the flank.
   const float lift=thick*root(1-w*w)+.004f*w*w;
   line[v].p=q.p+q.out*(lift*s.k);
   out[v]=norm(q.out+axisZ*(.45f*w/s.k)-axisX*(.25f*(i<3?1.f:i>6?-1.f:0)/s.k));
  }
  if(i)for(int v=1;v<=rows;v++){
   const float z=(2.f*v-1)/rows-1;
   V c=quill;
   if(i>1&&(z>.5f||i>5))c=s.male?mix(top,flankGrey,z>.5f?0:.30f):i&1?top:mix(top,buff,.18f);
   else if(i>1)c=i==4?blue:i==3||i==5?white:quill;
   const Corner a=bead(prior[v-1].p,sheen(out[v-1],c)),b=bead(prior[v].p,sheen(out[v],c)),e=bead(line[v-1].p,sheen(out[v-1],c)),f=bead(line[v].p,sheen(out[v],c));
   if(j>0){soft(a,e,b);soft(b,e,f);}else{soft(a,b,e);soft(b,f,e);}
  }
  for(int v=0;v<=rows;v++)prior[v]=line[v];
 }
 if(!s.near)return;
 // Long quills cross over the rump.
 for(int i=0;i<3;i++){
  const V a=skinAt(-.30f,.72f+.16f*i,j).p+axisZ*.022f,b=pos(-.60f+.045f*i,j*(.050f-.012f*i),.195f+.016f*i);
  plume(a,b,(axisY*(.8f*j)+axisZ*-.6f)*.034f,axisZ+axisY*(.5f*j),i&1?quill:mix(quill,top,.5f),quill,fine);
 }
}
// Brown feathers with a dark heart and a pale edge, in rows down the side.
void mottle(float k){
 const V edge=mix(buff,brown,.25f);
 auto chip=[&](const Spot &q,float size,float lift){
  const V n=q.out,side=norm(cross(n,axisX))*k,along=norm(cross(side,n))*k,p=q.p+n*(lift*k);
  // Square where the next feather covers it, round behind.
  auto flake=[&](float b,float w,float up,V c){
   const U ink=sheen(n,c);const V m=p+n*(up*k);
   auto to=[&](float a,float o){return bead(m+along*(a*size)+side*(o*size),ink);};
   const Corner l=to(.024f,w),r=to(.024f,-w),u=to(-.6f*b,.80f*w),v=to(-.6f*b,-.80f*w);
   soft(l,u,r);soft(r,u,v);soft(u,to(-b,0),v);
  };
  flake(.052f,.036f,0,edge);flake(.032f,.026f,.004f,mix(dark,brown,.15f));
 };
 for(int j=-1;j<=1;j+=2){
  for(int row=0;row<3;row++)for(int i=0;i<6-row;i++)chip(skinAt(.36f-.125f*i-.06f*(row&1),-.22f-.36f*row,j),1,.007f);
  for(int i=0;i<3;i++)chip(skinAt(.37f-.03f*i,.22f+.42f*i,j),.9f,.008f);
  // These lie on the closed wing.
  for(int row=0;row<2;row++)for(int i=0;i<3;i++)chip(skinAt(.13f-.085f*i-.04f*row,.18f+.32f*row,j),1,.044f);
 }
}
// The head frame is set, with its origin in the middle of the skull.
void head(const Stand &s,float blink,float gape,bool fine){
 constexpr float r=.170f;
 constexpr float shape[][4]={{-1.0f,0,0,.05f},{-.86f,.50f,.50f,.05f},{-.48f,.87f,.86f,.03f},{.02f,1,1,.02f},{.46f,.86f,.87f,-.05f},{.82f,.55f,.56f,-.19f},{1.04f,.34f,.30f,-.29f}};
 const Frame old;
 {
  anatomy::Skin skin(fine);
  for(int i=0;i<7;i++){
   const float *q=shape[i];
   skin.section(pos(q[0]*r,0,q[3]*r),q[1]*r,q[2]*r,[&](float z,bool){
    // A dark line runs through the duck's eye, from the bill to the nape.
    if(!s.male&&z>.1f&&z<.5f&&i>1)return dark;
    return crest(s.male,z);
   });
  }
 }
 // The bill is broad and flat, a little scooped, and widest near the tip.
 constexpr float edge[][4]={{.74f,.37f,.32f,-.27f},{1.04f,.35f,.27f,-.31f},{1.42f,.33f,.155f,-.42f},{1.82f,.40f,.105f,-.47f},{2.06f,.34f,.075f,-.46f},{2.16f,0,0,-.46f}};
 const V base=rgb(s.male?0xe3c83c:0xe88f3a),saddle=s.male?rgb(0xc9b233):rgb(0x6b4a33);
 {
  anatomy::Skin skin(false);
  for(int i=0;i<6;i++){
   if(crowdLOD>1&&i==1)continue;
   const float *q=edge[i];
   skin.section(pos(q[0]*r,0,q[3]*r),q[1]*r,q[2]*r,[&](float z,bool){return i>1&&i<4&&z>.6f?saddle:z<-.2f?base*.86f:base;});
  }
 }
 if(!s.near){
  if(crowdLOD<2)for(int j=-1;j<=1;j+=2)anatomy::eye(pos(.52f*r,.70f*r*j,.22f*r),j,.042f,anatomy::ink,false,blink);
  return;
 }
 // The lower half hangs from the cheek.
 // It is always there, so the bill never gains or loses a piece.
 {
  origin=pos(.95f*r,0,-.42f*r);pitch(-.42f*gape);
  anatomy::Skin skin(false);
  for(int i=0;i<4;i++)skin.section(pos((-.1f+.36f*i)*r,0,-.03f*r),(i==3?0:.30f)*r,(i==3?0:.055f)*r,[&](float,bool){return base*.8f;});
  old.back();
 }
 if(fine){
  oval(pos(2.09f*r,0,-.425f*r),{.055f*r,.10f*r,.055f*r},stern,5);
  for(int j=-1;j<=1;j+=2)oval(pos(1.28f*r,.16f*r*j,-.20f*r),{.075f*r,.03f*r,.035f*r},stern,4);
 }
 for(int j=-1;j<=1;j+=2)anatomy::eye(pos(.52f*r,.665f*r*j,.22f*r),j,.042f,rgb(0x3a261c),true,blink,.80f,.80f);
}
void leg(const Stand &s,int j,V hip,V foot,float droop){
 const V knee=mix(hip,foot,.42f)-axisX*.035f;
 rod(hip,knee,.050f*s.k,.026f*s.k,s.male?flankGrey:brown,5);
 rod(knee,foot,.024f*s.k,.020f*s.k,web,5);
 if(!s.near)return oval(foot+axisX*.07f,{.10f,.07f,.015f},web,5);
 const Frame old;
 yaw(-.10f*j);pitch(-droop);
 V last={};
 for(int i=-1;i<=1;i++){
  const V toe=foot+axisX*(.175f-.025f*i*i)+axisY*(.088f*i)-axisZ*.010f;
  rod(foot,toe,.018f*s.k,.009f*s.k,web,4);
  if(i>-1){
   // The web dips back between the toes.
   const V dip=mix(last,toe,.5f)-axisX*.022f;const V low=web*.88f;
   sheet(foot,last,dip,axisZ,low,low);sheet(foot,dip,toe,axisZ,low,low);
  }
  last=toe;
 }
 rod(foot,foot-axisX*.05f-axisZ*.004f,.012f*s.k,.005f*s.k,web,4);
}
bool draw(const Stand &s){
 const bool fine=s.near&&s.fine,limp=foldBody!=0;
 const anatomy::Expression mood(s.id,s.type);
 const float seed=mood.seed*TAU,rest=limp?0:s.rest,walk=limp?0:strideWeight*(1-rest);
 const float peck=limp?0:feeding*(1-rest),idle=limp?0:(1-sat(walk*3))*(1-peck)*(1-sat(rest*3));
 const int side=mood.seed>.5f?1:-1;
 // What it does when it has nothing to do follows the clock.
 const float preen=idle*sm(.80f,.95f,sin1(T*.31f+seed*3));
 const float quack=idle*(1-preen)*sm(.90f,.97f,sin1(T*.47f+seed*5))*mx(0,sin1(T*8.5f));
 const float shake=limp?0:sm(.62f,.86f,sin1(T*.83f+seed));
 // A swimmer dabbles at the surface, then tips up to reach the bottom.
 const float tip=s.swimming?peck*sm(-.05f,.55f,sin1(T*.62f+seed)):0;
 // Weight goes over the foot that stands, so the body rolls from side to side.
 const float beat=s.phase*3.25f,over=-cos1(beat+.06f)*walk,ground=s.swimming?0:1;
 const auto look=encounter::gaze(origin.x+modelTile.x,origin.y+modelTile.y,angleOf(axisX.y,axisX.x),s.id);
 const Frame world;
 const float stands=s.swimming?.075f+.010f*sin1(T*1.9f+seed)-.05f*tip:.355f-.135f*rest-.018f*peck+.012f*cos1(beat*2)*walk;
 origin=origin+axisY*(.030f*over*ground)+axisZ*stands;
 yaw(.085f*sin1(beat)*walk*ground);
 pitch((s.swimming?.04f+.018f*sin1(T*1.5f+seed):limp?0:.10f-.08f*rest)-.27f*peck*(1-tip)*ground-1.22f*tip);
 roll(.13f*over*ground+.035f*shake*idle*sin1(T*23));
 const Frame body;
 // The body breathes.
 {
  anatomy::Skin skin(fine);
  const float ribs=1+.018f*mood.breath;
  for(int i=0;i<cuts;i++){
   const float *q=hull[i];
   skin.section(pos(q[0],0,q[3]),q[1],q[2]*ribs,[&](float z,bool){return coat(s.male,i,z);});
  }
 }
 if(crowdLOD<2)for(int j=-1;j<=1;j+=2)wing(s,j,fine);
 if(fine&&!s.male)mottle(s.k);
 tail(s,limp?0:.34f*shake*sin1(T*23)-.10f*over*ground,fine);
 // Where the head goes, from the frame of the ground or of the water.
 const V start=pos(.25f,0,.02f),rise=axisX*.34f+axisZ*.94f,spine=axisX;
 auto from=[&](float a,float b,float c){return world.o+world.x*a+world.y*b+world.z*(c+stands-.355f);};
 const float nod=.012f*sin1(beat*2+.6f)*walk;
 V skull=from(.415f+nod,0,(s.swimming?.735f:.765f)+.006f*mood.breath)+world.y*(.012f*over*ground);
 float turn=headTurn*2.4f+look.angle*.8f,nose=.02f*quack,blink=mood.blink;
 auto toward=[&](float w,V p,float t,float n){skull=mix(skull,p,w);turn=mix(turn,t,w);nose=mix(nose,n,w);};
 const float dip=.5f+.5f*sin1(T*5.2f+seed);
 if(s.swimming)toward(peck,world.o+world.x*.67f+world.z*(.125f-.035f*dip),.22f*sin1(T*1.3f+seed),-.55f);
 else toward(peck,world.o+world.x*(.66f+.02f*dip)+world.z*(.275f+.03f*dip),.20f*sin1(T*1.1f+seed),-.95f);
 toward(tip,pos(.76f,0,.02f),0,-1.30f);
 // It turns its head over the shoulder to preen, and to sleep.
 toward(preen,pos(.20f,.17f*side,.375f+.012f*sin1(T*11)),2.80f*side,-.62f+.06f*sin1(T*11));
 toward(sm(0,.5f,rest),pos(.36f,0,.33f),0,-.05f);
 const float sleep=sm(.55f,1,rest);
 toward(sleep,pos(.15f,.05f*side,.335f),2.85f*side,-.28f);
 blink*=1-.90f*sleep;
 if(limp)toward(1,pos(.74f,0,.0f),0,-.25f);
 // The frame of the head stays level while the body rolls.
 world.back();yaw(turn);pitch(nose);origin=skull;
 const Frame face;
 const float gape=mx(quack,mx(peck*(1-tip),preen)*.45f*(.5f+.5f*sin1(T*13)));
 head(s,blink,gape,fine);
 // The neck bends from the breast into the back of the skull.
 {
  const V end=pos(-.040f,0,-.045f),into=axisX*.50f+axisZ*.87f;
  const V gap=end-start;const float far=root(dot(gap,gap))/s.k*.42f;
  const V p1=start+rise*far,p2=end-into*far;
  constexpr float along[]={0,.26f,.46f,.56f,.66f,.84f,1},thick[]={.195f,.170f,.136f,.127f,.124f,.130f,.120f};
  anatomy::Skin skin(fine);
  V across=body.y,last=start;
  for(int i=0;i<7;i++){
   const float u=along[i],v=1-u;
   const V p=start*(v*v*v)+p1*(3*u*v*v)+p2*(3*u*u*v)+end*(u*u*u);
   const V way=norm((p1-start)*(v*v)+(p2-p1)*(2*u*v)+(end-p2)*(u*u));
   // Carry the side along the bend, so the skin never twists.
   across=norm(across-way*dot(across,way));
   axisX=way*s.k;axisY=across*s.k;axisZ=cross(way,across)*s.k;
   skin.section(p,thick[i],thick[i],[&](float z,bool){
    if(!s.male)return i<3?coat(false,i,z):mix(buff,brown,.35f);
    return i<4?chestnut:i==4?white:crest(true,z*.6f);
   });
   if(i==5)bonds::band(last,p,.130f*s.k,s.k,.45f);
   last=p;
  }
 }
 // Legs hang from the hips, and the feet stay where the ground is.
 if(crowdLOD<2)for(int j=-1;j<=1;j+=2){
  body.back();
  V hip=pos(-.05f,.115f*j,-.150f);
  if(limp){leg(s,j,hip,pos(-.25f,.10f*j,-.27f),1.2f);continue;}
  world.back();
  if(s.swimming){
   // Slow strokes under the water.
   const float kick=sin1(T*3.1f+seed+(j>0?PI:0));
   leg(s,j,hip,pos(-.06f+.10f*kick,.12f*j,-.225f+.03f*cos1(T*3.1f+seed+(j>0?PI:0))),.5f-.5f*kick);continue;
  }
  if(rest>.85f)continue;
  const auto step=footfall(s.phase,1,j,walk,.21f);
  const V flat=pos(-.02f+.51f*step.reach,.115f*j,0);
  float lift=step.lift*.80f;
  if(s.d<32)lift+=(legSupport(flat.x,flat.y,world.o.z,s.k*.14f)-world.o.z)/mx(s.k,.001f);
  leg(s,j,hip,flat+axisZ*(.022f+lift),4.5f*step.lift);
 }
 return true;
}
}
