// American flamingo: a small oval body on stilts, a neck longer than the body
// is, and a heavy bill that breaks downward in the middle.
// Stand is in avian.h. The frame is set, with its origin on the ground, or at
// the water line for a swimmer, and lengths are in units of the animal's size.
namespace avian::flamingo {
const V pink=rgb(0xff9492),blush=rgb(0xffb0a9),rose=rgb(0xfa7a7c),crimson=rgb(0xec5158),
 black=rgb(0x2b2429),shank=rgb(0xf0868a),joint=rgb(0xd9525f),bare=rgb(0xffe6da),ivory=rgb(0xffd3c4);
constexpr float len=.35f,wide=.142f,deep=.158f; // Half measurements of the body.
constexpr float bone=.428f;                     // Each of the two long bones of a leg.
constexpr int knots=7,steps=12;
// The bends of the neck from the breast to the skull, then the head. Pitch is
// up from level, so more than a quarter turn leans back over the body.
struct Curve{float pitch[knots+1],yaw[knots+1];};
constexpr Curve tall={{.30f,1.10f,1.85f,1.92f,1.62f,1.15f,.30f,-.22f},{}},
 easy={{.05f,.95f,2.10f,2.60f,2.05f,1.10f,.12f,-.30f},{}},
 // Down to the water, then under, so the crown points at the ground.
 dip={{-.20f,-.75f,-1.20f,-1.45f,-1.62f,-2.05f,-2.60f,-2.95f},{}},
 // Round by the shoulder and down on the back, with the crown still up.
 tuck={{.30f,.78f,.88f,.50f,0,-.35f,-.35f,-.30f},{-.90f,-.50f,.20f,1.10f,2.00f,2.70f,3.05f,3.05f}},
 limp={{-.10f,.25f,.45f,.20f,-.25f,-.50f,-.40f,-.30f},{}};
float along(const float *a,float u){
 const float t=u*(knots-1);const int i=int(mn(t,knots-2));
 return mix(a[i],a[i+1],t-i);
}
// Look this way from a level frame. The side stays level, so nothing twists.
void aim(const Lean &f,V left,float pitch,float yaw){
 const V ahead=f.x*cos1(yaw)+left*sin1(yaw);
 axisY=left*cos1(yaw)-f.x*sin1(yaw);
 axisX=ahead*cos1(pitch)+f.z*sin1(pitch);
 axisZ=f.z*cos1(pitch)-ahead*sin1(pitch);
}
// One idle habit at a time, eased in and out. No two birds keep the same time.
float habit(float seed,float every,float from,float to){
 float u=T/every+seed*7.3f;u-=fl(u);
 return sm(from,from+.06f,u)*sm(to,to-.06f,u);
}
// Two bones from the hip to the foot. The ankle always breaks to the back.
V ankle(V hip,V foot,V ahead,V up){
 const V d=foot-hip;const float s=dot(ahead,ahead);
 const float a=dot(d,ahead)/s,c=dot(d,up)/s;
 const float l=root(a*a+c*c),bend=root(mx(.0002f,bone*bone-l*l*.25f))/mx(.001f,l);
 return mix(hip,foot,.5f)+ahead*(c*bend)-up*(a*bend);
}
void head(const Stand &s,V skull,V front,float r,float blink,float gape){
 const V fx=axisX,fz=axisZ;
 const int n=s.fine?8:crowdLOD>1?3:5;
 anatomy::Skin skin(s.near);
 // The bill is deep and level at first, breaks in the middle and hooks down.
 V p=front-axisX*(.30f*r)-axisZ*(.10f*r);
 for(int i=0;i<=n;i++){
  const float u=float(i)/n,a=-.22f-1.05f*sm(.30f,.72f,u)-gape*u;
  axisX=fx*cos1(a)+fz*sin1(a);axisZ=fz*cos1(a)-fx*sin1(a);
  if(i)p=p+axisX*(2.75f*r/n);
  const float thick=mix(.60f,.50f,sm(0,.45f,u))*root(mx(0,1-sq(sq(u))*u));
  skin.section(p,r*thick*.72f,r*thick,[&](float z,bool){return u>.56f?black:u<.2f?bare:ivory;});
 }
 axisX=fx;axisZ=fz;
 if(crowdLOD>1)return;
 Head h={skull,r,s.k,s.near,s.fine,blink};
 for(int j=-1;j<=1;j+=2){
  anatomy::eye(h.at(.34f,.82f*j,.20f),j,.30f*r,rgb(0xffe07a),s.near,blink,.66f,.80f);
 }
}
void wing(const Stand &s,V middle,int j,float puff,float ruffle){
 // Out of the body at this place along the flank.
 auto flank=[&](float a,float c,float out){
  const float r=1-sq(a/(len*1.22f))-sq(c/(deep*1.12f));
  return middle+axisX*a+axisY*(j*(wide*puff*root(mx(.03f,r))+out+ruffle*.03f))+axisZ*(c*puff);
 };
 const V over=axisY*float(j)+axisZ*.25f;
 oval(middle+axisX*-.055f+axisY*(j*(s.near?.080f:.090f))+axisZ*.022f,V{.285f,.076f,.108f}*puff,rose,s.fine?8:6);
 if(!s.near){
  // From far away one dark feather still marks the end of the wing.
  plume(flank(-.23f,.02f,.018f),flank(-.45f,.02f,.018f),axisZ*.045f,over,black,black,false);
  return;
 }
 auto row=[&](int n,float a0,float a1,float c0,float c1,float l,float half,float out,V c,V d){
  for(int i=0;i<n;i++){
   const float u=n>1?float(i)/(n-1):0,a=mix(a0,a1,u),z=mix(c0,c1,u);
   const V from=flank(a,z,out),to=flank(a-l,z*(1-1.9f*l)+l*.11f,out+.008f);
   const V side=norm(cross(over,to-from))*(half*s.k);
   plume(from,to,side,over,i&1?d:c,i&1?d:c,s.fine);
  }
 };
 // Black quills show only at the end of a closed wing.
 row(3,-.25f,-.24f,.000f,.045f,.185f,.017f,.010f,black,black*1.3f);
 row(s.fine?6:4,-.11f,-.17f,-.090f,.080f,.205f,.026f,.018f,pink,mix(pink,blush,.45f));
 row(s.fine?6:4,.03f,-.05f,-.088f,.092f,.165f,.028f,.026f,rose,mix(rose,pink,.35f));
 // The shoulder is the reddest part of a grown bird.
 if(s.fine)row(5,.13f,.06f,-.062f,.088f,.135f,.029f,.031f,crimson,mix(crimson,rose,.35f));
}
bool draw(const Stand &s){
 anatomy::Expression mood(s.id,s.type);
 const bool dead=foldBody>0;
 const float seed=mood.seed,walk=sat(strideWeight);
 const float side=seed>.5f?1.f:-1.f; // The leg it stands on, and the shoulder it sleeps on.
 const float still=dead?0:(1-sm(.02f,.25f,walk))*(1-sm(0,.3f,feeding));
 const float sleep=dead?0:s.rest*still;
 const float idle=still*(1-sm(0,.4f,s.rest));
 const float preen=idle*habit(seed,23,.55f,.80f),shake=idle*habit(seed,23,.80f,.93f);
 // It rests on one leg asleep, and often awake as well.
 const float perch=mx(sm(.10f,.80f,sleep),idle*habit(seed+.31f,37,.10f,.62f));
 const float doze=sm(.25f,1,sleep);
 // A stalk rises and falls twice in a stride, and the neck answers late.
 const float pace=s.phase*6.5f;
 const float dunk=dead?0:sm(0,1,feeding);
 const float back=dead?.62f:.945f+.010f*mood.breath+.013f*walk*sin1(pace)-.008f*dunk+.004f*perch;
 const float lean=dead?0:.10f-.30f*dunk+.06f*doze+.03f*walk*cos1(pace);
 const float ruffle=shake*(.5f+.5f*sin1(T*21));
 const float puff=1+.018f*mood.breath+.05f*mx(doze,shake);
 const V up=axisZ,left=axisY;
 Lean frame;
 const V hips=axisY*(.045f*side*perch+.010f*shake*sin1(T*21));
 const V middle=origin+up*back+hips;
 const int stride=s.near?1:2;
 V skull,front;
 const float r=.079f;
 {
  // Rump, belly, breast, neck and head are one skin along one curve.
  anatomy::Skin skin(s.fine);
  constexpr int n=7;
  constexpr float a[n]={-1,-.86f,-.56f,-.14f,.30f,.62f,.82f},lift[n]={.18f,.12f,.02f,0,.02f,.12f,.24f},
   girth[n]={.10f,.42f,.80f,1,.97f,.76f,.50f};
  frame.to(lean);
  V p;
  for(int i=0;i<n;i++){
   if(!s.near&&(i&1))continue;
   p=middle+axisX*(a[i]*len)+axisZ*(lift[i]*deep);
   skin.section(p,wide*girth[i]*puff,deep*girth[i]*puff,[&](float z,bool){return z<-.35f?blush:pink;});
  }
  const V breast=p;
  frame.to(0);
  auto gaze=dead?encounter::Look{}:encounter::gaze(origin.x+modelTile.x,origin.y+modelTile.y,angleOf(axisX.y,axisX.x),s.id);
  const float notice=gaze.weight*(1-doze);
  const float eats=dunk*(1-.7f*notice),turned=mx(doze,.92f*preen);
  // Now and then the neck stretches up. Walking and watching keep it tall.
  const float high=sat(.35f+.45f*sin1(T*.37f+seed*TAU)+.25f*walk+notice);
  const float look=(headTurn*1.7f*(1-eats)+gaze.angle*.9f+.22f*idle*sin1(T*.53f+seed*9))*(1-turned);
  const float sweep=eats*.30f*sin1(T*1.35f+seed*TAU);
  auto pitch=[&](float u,int i=-1){
   auto of=[&](const Curve &c){return i<0?along(c.pitch,u):c.pitch[i];};
   if(dead)return of(limp);
   const float sway=.075f*walk*sin1(pace-2.4f*u)+.012f*mood.breath*u;
   return mix(mix(mix(of(easy),of(tall),high),of(dip),eats),of(tuck),turned)+sway;
  };
  auto yaw=[&](float u,int i=-1){
   const float t=i<0?along(tuck.yaw,u):tuck.yaw[i];
   return side*turned*t+(look+sweep)*sm(.15f,1,u);
  };
  const float reach=(s.male?.95f:.90f)/steps;
  V path[steps+1]={breast};
  for(int i=0;i<steps;i++){
   const float u=(i+.5f)/steps;
   aim(frame,left,pitch(u),yaw(u));path[i+1]=path[i]+axisX*reach;
  }
  // Bring the head to the water, to the back or to the shoulder. The whole neck shares the error.
  const V tip=path[steps],nest=middle+frame.x*.03f+left*(side*.055f)+up*(deep+.050f);
  const V itch=middle+frame.x*(-.05f+.05f*sin1(T*1.1f))+left*(side*.20f)+up*(.10f+.018f*sin1(T*9));
  V fix=(nest-tip)*doze+(itch-tip)*(preen*.92f*(1-doze));
  fix=fix+up*(eats*(.120f+.012f*sin1(T*7)-dot(tip-origin,up)/dot(up,up)));
  for(int i=1;i<=steps;i++)path[i]=path[i]+fix*sm(0,1,float(i)/steps);
  V last;float before=0;
  for(int i=stride;i<=steps;i+=stride){
   const float u=float(i)/steps,girth=mix(.034f,.071f,sq(sq(1-u)))+.006f*sm(.75f,1,u);
   aim(frame,left,pitch(u),yaw(u));
   skin.section(path[i],girth,girth*1.06f,[&](float,bool){return i<3?pink:mix(pink,rose,.30f*sm(.1f,.5f,u));});
   if(i==8)bonds::neckBand(last,path[i],before*s.k,girth*1.06f*s.k,s.k,.5f);
   last=path[i];before=girth*1.06f;
  }
  // The head is a small smooth egg, with bare pale skin from the bill to the eye.
  aim(frame,left,pitch(1,knots)-.10f*doze,yaw(1,knots));
  p=path[steps];
  constexpr float step[]={.45f,.55f,.60f,.55f,.35f},round[]={.78f,1,.97f,.70f,.0f};
  for(int i=0;i<5;i++){
   p=p+axisX*(r*step[i]);
   if(i==1)skull=p+axisX*(.15f*r);
   skin.section(p,r*round[i]*.92f,r*round[i],[&](float z,bool){return i>3||(i==3&&z<.45f)?bare:mix(pink,rose,.30f);});
  }
  front=p;
  head(s,skull,front,r,mood.blink*(1-.94f*sm(.6f,1,doze)),.10f*eats*sin1(T*13));
 }
 // Tail, wings and the long loose plumes that hang over the rump.
 axisY=left;frame.to(lean);
 if(crowdLOD<2){
  const int n=s.fine?5:3;
  const float wag=.10f*idle*mood.twitch(1)*sin1(T*17)+.12f*ruffle;
  for(int i=0;i<n;i++){
   const float u=2.f*i/(n-1)-1;
   const V root=middle-axisX*(.80f*len)+axisY*(.035f*u)+axisZ*(.05f*deep);
   plume(root,root-axisX*(.170f-.02f*ab(u))+axisY*(.055f*u+wag)-axisZ*.045f,axisY*.026f,axisZ,i&1?blush:pink,rose,s.fine);
  }
 }
 for(int j=-1;j<=1;j+=2)wing(s,middle,j,puff,ruffle);
 if(s.near)for(int j=0;j<2;j++)for(int i=-2+j;i<=2;i+=j?2:1){
  if(!s.fine&&(i&1))continue;
  const float a=j?.06f:-.08f;
  const V root=middle+axisX*a+axisY*(.036f*i)+axisZ*(deep*puff*(1.02f-.05f*i*i)+.006f*j);
  plume(root,root-axisX*(.255f-.02f*i*i)+axisY*(.010f*i)-axisZ*(j?.030f:.085f),axisY*.027f,axisZ,(i&1)?blush:pink,rose,s.fine);
 }
 frame.to(0);
 // Legs. The knee is hidden in the feathers, and the ankle is halfway down.
 const float z=origin.z+modelTile.z;
 for(int j=-1;j<=1;j+=2){
  const bool raised=j*side<0;
  auto step=footfall(s.phase,1,j,walk,sm(.62f,1,walk));
  // Feeding birds tread the mud to stir it up.
  const float tread=dunk*(1-walk)*.045f*mx(0,sin1(T*2.6f+(j>0?PI:0)));
  const float lift=1.55f*step.lift+tread,fold=raised?perch:0;
  const V hip=middle+axisX*(-.015f+.45f*step.reach)+axisY*(j*.052f)-axisZ*(.085f);
  V foot=origin+axisX*(.02f+step.reach)+axisY*(raised?j*.052f:mix(j*.052f,side*.030f,perch));
  if(!dead&&s.d<32)foot.z=legSupport(foot.x,foot.y,z,.215f*s.k)-modelTile.z;
  foot=foot+up*(.020f+lift);
  // The spare leg folds up under the breast, with its ankle hanging down.
  const V rests=hip+axisX*.12f-up*(.050f+.12f*(1-fold));
  foot=mix(foot,rests,sm(0,1,fold))+axisX*(.10f*fold*(1-fold));
  if(dead)foot=hip-axisX*(.60f+.05f*j)-up*(.36f-.06f*j);
  const V heel=ankle(hip,foot,axisX,up);
  const float thin=(crowdLOD>1?.025f:.0155f)*s.k;
  if(s.near)rod(hip+up*.03f,mix(hip,heel,.34f),.050f*s.k,.018f*s.k,blush,6);
  rod(mix(hip,heel,s.near?.2f:0),heel,thin*1.1f,thin,shank,5);
  rod(heel,foot,thin,thin*.9f,shank,5);
  if(crowdLOD>1)continue;
  if(s.near)oval(heel,{.022f,.021f,.030f},joint,5);
  // Webbed toes lie flat on the ground and hang when the foot is lifted.
  const float droop=dead?1.2f:mx(1.15f*sat(lift*9),1.0f*fold);
  const V way=axisX*cos1(droop)-up*sin1(droop),sole=up*cos1(droop)+axisX*sin1(droop);
  const V low=foot-sole*.010f;
  V prior;
  for(int i=-1;i<=1;i++){
   const V toe=low+way*(i?.108f:.128f)+axisY*(.058f*i)-sole*.004f;
   if(s.near)rod(foot,toe,.0115f*s.k,.006f*s.k,joint,4);
   if(i>-1)sheet(low,prior,toe-way*.012f,sole,shank,joint);
   prior=toe-way*.012f;
  }
  if(s.near)rod(foot,foot-way*.035f,.009f*s.k,.004f*s.k,joint,4);
 }
 return true;
}
}
