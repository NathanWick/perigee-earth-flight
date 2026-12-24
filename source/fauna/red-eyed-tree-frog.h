#pragma once
// Red-eyed tree frog. Slim and leaf-green on long thin legs, with blue flanks
// barred in cream, orange feet with round toe pads and red eyes with an upright
// slit. It walks hand over hand and leaps when it is in a hurry. Other frogs
// give redEyedTreeFrog() their own tables and paints.
namespace beasts {
// A patch on the skin: where it lies along the body and around it (0 is the
// left side, PI/2 the top), and half its size both ways.
struct RedEyedTreeFrogMark {float x,turn,dx,dturn;};
struct RedEyedTreeFrogLimb {
 V root;            // Hip or shoulder on the body.
 float upper,lower,tarsus; // Three bones. A hand's tarsus is its short palm.
 V sit,walk,sleep;  // Where the toes stand, for the left side.
 float r[7];        // Half widths from the root over knee or elbow to the ankle.
 int toes;float toe,pad;    // Length of the longest toe, half width of its pad.
 float turn[5],size[5];     // Direction and share of the length of each toe.
 float web;         // How far skin reaches between the toes, 0 to 1.
};
struct RedEyedTreeFrogLook {
 const Station *body;int n; // Vent to snout around the middle of the body.
 RedEyedTreeFrogLimb hind,fore;
 float high,pitch;          // Middle of the body and its slope, sitting.
 V eye;float eyeSize,slitWide,slitTall; // The pupil's half size in radians.
 V iris,lid,digit,mark,lip,tongue;
 const RedEyedTreeFrogMark *marks;int markCount;
 float sac;                 // How far a calling male blows up his throat.
};
// The body as it is held now. The head turns with the front of the trunk.
struct RedEyedTreeFrogBody {
 V o,X,Y,Z;float yaw=0;int n=0;float x[16],z[16],w[16],up[16],down[16];
 V at(float a,float b,float c)const{
  const float e=yaw*sm(.05f,.30f,a),t=mx(0,a-.12f);
  return o+X*(a-t+t*cos1(e)-b*sin1(e))+Y*(t*sin1(e)+b*cos1(e))+Z*c;
 }
 V on(float a,float turn,float out=0)const{
  const float t=sin1(turn);
  return at(a,cos1(turn)*(curve(w,x,n,a)+out),curve(z,x,n,a)+t*(curve(t>0?up:down,x,n,a)+out));
 }
 V normal(float a,float turn)const{
  return norm(cross(on(a,turn+.1f)-on(a,turn-.1f),on(a+.01f,turn)-on(a-.01f,turn)));
 }
 void hoop(float a,float out=0)const{
  const float e=yaw*sm(.05f,.30f,a);
  ring(at(a,0,curve(z,x,n,a)),Y*cos1(e)-X*sin1(e),Z,curve(w,x,n,a)+out,curve(up,x,n,a)+out,curve(down,x,n,a)+out,{sat((a-x[0])/(x[n-1]-x[0])),a,0,curve(z,x,n,a),0,0});
 }
};
// One leap, over a stride: height and slope of the body.
constexpr float redEyedTreeFrogWhen[]={0,.10f,.30f,.42f,.55f,.70f,.82f,1};
constexpr float redEyedTreeFrogRise[]={-.03f,-.07f,.17f,.38f,.45f,.33f,.08f,-.03f};
constexpr float redEyedTreeFrogTilt[]={.02f,.20f,.50f,.40f,.12f,-.16f,-.22f,.02f};
// Where the toes are and how far the foot has swung round to trail behind,
// with the body's leap at t and `far` covered in one. Hind feet push until .30
// and land after the hands, which come down at .80.
struct RedEyedTreeFrogStep {V p;float trail;};
RedEyedTreeFrogStep redEyedTreeFrogLeap(const RedEyedTreeFrogLimb &l,const RedEyedTreeFrogBody &q,bool fore,int j,float t,float far,float lift){
 const float duty=mn(fore?.28f:.42f,(fore?.46f:1.0f)/mx(.1f,far)),land=fore?.80f:.30f-duty,front=l.sit.x+(fore?.20f:.02f);
 float s=t-land;s-=fl(s);
 const float y=j*l.sit.y;
 if(s<duty)return {pos(front-far*s,y,0),fore?0:.22f*sm(.55f,1,s/duty)};
 s=(s-duty)/(1-duty);
 // In the air: legs stretched out behind, hands folded back along the belly.
 const V left=pos(front-far*duty,y,0),air=fore?q.at(l.root.x-.27f,j*(l.root.y+.05f),l.root.z-.09f)
  :q.at(l.root.x-.97f*(l.upper+l.lower+l.tarsus)-.5f*l.toe,j*(l.root.y+.06f),l.root.z-.15f);
 const V down=pos(front,y,.4f*lift);
 const float back=sm(0,fore?.35f:.17f,s),in=fore?sm(.50f,1,s):sm(.36f,.96f,s);
 return {mix(mix(left,air,back),down,in),mix(fore?0:.22f,fore?.85f:1,back)*(1-sm(fore?.45f:.42f,fore?.85f:.92f,s))};
}
// Leg skin through its joints, rounded over each of them.
void redEyedTreeFrogHose(const Beast &b,const V *J,int joints,const float *r,int rn,int steps,int sides,Dye paint,V up){
 V p[16];float w[16],at[8];for(int i=0;i<rn;i++)at[i]=float(i)/(rn-1);
 for(int i=0;i<=steps;i++){
  const float t=float(i)/steps*(joints-1);const int s=int(mn(joints-2,fl(t)));const float u=t-s;
  V c=mix(J[s],J[s+1],u);
  if(u<.25f&&s>0)c=c+(mix(J[s],J[s-1],.25f)+mix(J[s],J[s+1],.25f)-J[s]*2)*(.25f*sq(1-4*u));
  if(u>.75f&&s<joints-2)c=c+(mix(J[s+1],J[s],.25f)+mix(J[s+1],J[s+2],.25f)-J[s+1]*2)*(.25f*sq(4*u-3));
  p[i]=c;w[i]=curve(r,at,rn,float(i)/steps);
 }
 hose(p,w,steps+1,paint,sides,1,up);
}
// One bulging eye: slit, iris, rim and lid are one skin. A blink pulls the
// ball down into the head while the lids close over it.
void redEyedTreeFrogEye(const Beast &b,const RedEyedTreeFrogLook &q,V c,V out,V up,float open,V iris){
 const float r=q.eyeSize*mix(.82f,1,open),k=b.k;up=norm(up-out*dot(up,out));
 c=c-(up*.26f+out*.34f)*(k*r*(1-open));
 if(crowdLOD>1){rod(c-out*(k*r*.6f),c+out*(k*r*.9f),k*r*1.05f,k*r*.6f,iris,3);return;}
 if(!b.near){
  if(!b.far)oval(c+out*(k*r*.80f),{r*.26f,r*.17f,r*.62f*open},anatomy::ink,5);
  oval(c,{r,r,r},mix(q.lid,iris,open),b.far?4:6);return;
 }
 static constexpr float A[]={0,.035f,.78f,1.05f,1.09f,1.16f,1.60f,2.30f},R[]={1.015f,1.01f,1,1,1.01f,1.05f,1.11f,1.08f};
 iris=mix(q.lid,iris,sm(.08f,.30f,open));const V rim=q.lid*.42f,C[]={mix(rim,anatomy::ink,sm(.08f,.30f,open)),iris,iris,iris*.72f,rim,q.lid*.86f,q.lid,q.lid},side=cross(up,out*-1.f);
 ::beasts::open(b.close?12:9);const int S=sleeve.sides;
 for(int j=0;j<8;j++){
  for(int i=0;i<=S;i++){
   const float t=TAU*(i%S)/S,x=cos1(t),y=sin1(t);
   const float wide=j<2?q.slitWide+A[j]:A[j],tall=(j<2?q.slitTall+A[j]:A[j])*(j<6?open:1);
   const float a=root(sq(wide*x)+sq(tall*y)),f=sin1(a)/mx(1e-4f,a);
   sleeve.p[j][i]=c+(out*cos1(a)+side*(wide*x*f)+up*(tall*y*f))*(k*r*R[j]);
   sleeve.at[j][i]={float(j),0,0,0,x,y};
  }
  sleeve.share[j]=0;
 }
 sleeve.n=8;
 stitch([&](const Spot &s){const int j=int(s.u+.5f);return C[j]*(j&&j<4?1-.20f*s.top:1);});
 oval(c+norm(out+up*(.42f*open)+norm(axisX)*.22f)*(k*r*.985f),{r*.13f,r*.13f,r*.13f*open},rgb(0xffffff),5);
}
// Long toes with round pads. A is the ankle, F the way the foot points, N up
// from its back.
void redEyedTreeFrogFoot(const Beast &b,const RedEyedTreeFrogLimb &l,V A,V F,V N,int j,V skin){
 const float k=b.k;const V side=norm(axisY)*float(j);
 if(b.far){if(crowdLOD<2)rod(A,A+F*(k*l.toe),k*.022f,k*l.toe*.20f,skin,3);return;}
 const float thin=l.pad*.42f;bodyChip::Knot tip[5];
 for(int i=0;i<l.toes;i++){
  const V d=F*cos1(l.turn[i])+side*sin1(l.turn[i]);const float len=k*l.toe*l.size[i],pad=k*l.pad;
  auto at=[&](float u,float h){return A+d*(len*u)+N*(pad*h);};
  if(!b.near){rod(A,at(1,0),k*thin,k*l.pad*.9f,skin,3);continue;}
  const V p[]={mix(at(0,0),at(1,.4f),.12f),at(1,.05f)-d*(pad*1.5f),at(1,0)-d*(pad*.55f),at(1,-.05f)+d*(pad*.45f)};
  const float w[]={thin*1.35f,thin,l.pad,l.pad*.80f};
  hose(p,w,4,[&](const Spot &s){return skin*(s.u>.8f?1.10f:1.f)*(s.top<-.3f?.82f:1.f);},b.close?5:4,.55f,N);
  tip[i]={mix(p[0],p[1],l.web),N,skin*.86f};
 }
 if(!b.near||l.web<=0)return;
 // Seen from both sides, because a stretched foot shows its sole.
 Fans f(2);
 for(int g=0;g<2;g++)for(int i=0;i<l.toes-1;i++){
  const V n=N*(g?-1.f:1.f),lie=n*(k*.002f);const bool turn=(j>0)!=(g>0);
  auto *rim=f.add({A+lie,n,skin*.9f});
  for(int e=0;e<3;e++){const int w=turn?2-e:e;rim[e]={(w==1?mix(tip[i].p,tip[i+1].p,.5f)-F*(k*l.toe*.10f):tip[w?i:i+1].p)+lie,n,skin*.84f};}
 }
}
// A whole frog. coat paints the trunk by its resting place, limb the legs,
// where u runs from the body to the ankle.
void redEyedTreeFrog(const Call &a,const RedEyedTreeFrogLook &q,Dye coat,LegDye limb,V iris){
 const V home=origin,X0=axisX,Y0=axisY,Z0=axisZ;const float k=a.k;
 const bool ridden=a.mounted||bonds::ridden();
 // The world lifts every frog by a hop of its own. This one leaps by its stride.
 const float hop=ridden?0:.43f*mx(0,sin1(a.phase*3))*strideWeight,floor=a.z-hop;
 origin.z-=hop;
 Beast b=loose(a,.9f);b.z=floor;
 if(!a.swimming)contact(a.x,a.y,.42f*k,.30f*k,a.d,floor,rgb(0x3c4833),true);
 const Move &m=b.move;const bool dead=foldBody>0;
 const float go=m.go,own=TAU*b.idle.seed,rest=dead?0:b.rest,eat=dead?0:b.eat*(1-go);
 const float leap=dead?0:sm(.75f,1.15f,m.speed/root(.9f*k)),calm=ridden?.3f:1;
 const float far=m.sweep/(mx(.05f,m.duty)*mx(.05f,go)),t=m.cycle-fl(m.cycle),big=mn(1,far/1.6f)*calm;
 auto over=[&](const float *v){return curve(v,redEyedTreeFrogWhen,8,t);};
 const float lift=over(redEyedTreeFrogRise)*big*leap,walk=go*(1-leap);
 const float bite=encounter::drinking?0:eat*sm(.55f,.95f,sin1(T*2.3f+own));
 RedEyedTreeFrogBody f;f.n=q.n;
 float tilt=q.pitch*(1-.50f*walk),high=q.high+.015f*walk+.006f*b.idle.breath*(1-go);
 tilt=mix(tilt,mix(q.pitch,over(redEyedTreeFrogTilt),calm),leap);
 tilt=mix(tilt,.05f,mx(rest,.75f*eat))-.10f*bite;
 float low=0;for(int i=0;i<q.n;i++)low=mx(low,q.body[i].down-q.body[i].z);
 high=mix(high,low+.02f,mx(rest,.55f*eat));
 {
  const float turn=.10f*m.wave(1,.10f)*(1-leap),c=cos1(turn),s=sin1(turn);
  const V ahead=X0*c+Y0*s;
  f.Y=Y0*c-X0*s;f.X=ahead*cos1(tilt)+Z0*sin1(tilt);f.Z=Z0*cos1(tilt)-ahead*sin1(tilt);
  f.o=pos(.07f*eat+.05f*bite,.018f*m.wave(1,.35f)*(1-leap),high+lift);
  auto look=encounter::gaze(a.x,a.y,a.heading,a.id);
  f.yaw=dead?0:mx(-.55f,mn(.55f,look.angle*.6f+headTurn*.5f))*(1-rest)-turn;
 }
 // The throat pumps air all the time, and stops while it leaps or sleeps.
 const float pump=dead?0:(.5f+.5f*sin1(T*7.3f+own))*(1-.7f*rest)*(1-leap);
 const float call=a.self.male()&&!dead?q.sac*sm(.55f,.95f,sin1(T*.9f+own))*(.75f+.25f*sin1(T*9.f))*(1-go)*(1-eat)*(1-rest):0;
 for(int i=0;i<q.n;i++){
  const Station &s=q.body[i];const float throat=sm(.12f,.24f,s.x)*sm(.44f,.34f,s.x);
  f.x[i]=s.x;f.z[i]=s.z;f.w[i]=s.w*(1+.25f*call*throat)*(1+.012f*b.idle.breath);f.up[i]=s.up;f.down[i]=s.down+throat*(.016f*pump+call);
 }
 V band;const float x0=q.body[0].x,x1=q.body[q.n-1].x;
 if(bonds::collared(band)){
  open(b.far?8:16);
  for(int i=0;i<4;i++)f.hoop(.165f+(i==0?-.024f:i==1?-.017f:i==2?.017f:.024f),i%3?.012f:.002f);
  stitch([&](const Spot&){return band;},false,false);
  bonds::buckle(f.on(.165f,-PI*.5f,.012f),f.on(.165f,PI*.5f).z+.35f*k,.026f);
 }
 const int rings=b.close?16:b.near?12:b.far?crowdLOD>1?4:5:9;
 open(b.close?14:b.near?11:b.far?5:8);
 for(int i=0;i<=rings;i++){const float u=float(i)/rings;f.hoop(mix(x0,x1,mix(u,.5f-.5f*cos1(PI*u),.6f)));}
 stitch(coat);
 axisX=f.X;axisY=f.Y;axisZ=f.Z;
 if(!b.far){
  Fans fans(6);
  for(int i=0;i<q.markCount;i++)for(int j=-1;j<=1;j+=2){
   const RedEyedTreeFrogMark &s=q.marks[i];
   auto at=[&](float u,float v,float out){
    const float x=s.x+s.dx*u,e=s.turn+s.dturn*v,g=j>0?e:PI-e;
    return bodyChip::Knot{f.on(x,g,out),f.normal(x,g),q.mark};
   };
   static constexpr float U[]={0,1,1,0,-1,-1,0},W[]={-1,-.55f,.55f,1,.55f,-.55f,-1};
   auto *rim=fans.add(at(0,0,.006f));for(int e=0;e<7;e++)rim[e]=at(U[j>0?e:6-e],W[j>0?e:6-e],.0035f);
  }
 }
 // A long mouth, turned up at its corners.
 if(b.near){
  V p[9];float r[9];
  for(int i=0;i<9;i++){const float v=i/4.f-1,s=ab(v),e=-.42f+.26f*s*s,x=mix(x1-.004f,q.eye.x-.05f,s*s);p[i]=f.on(x,v<0?e:PI-e,.0025f);r[i]=.0052f*(1-.6f*sq(sq(s)));}
  hose(p,r,9,[&](const Spot&){return q.lip;},3);
  for(int j=-1;j<=1;j+=2)oval(f.on(x1-.028f,PI*.5f-j*.72f,-.003f),{.008f,.006f,.005f},q.lip*.6f,4);
  // The tongue flips out at an insect.
  const float out=sm(.6f,1,bite);const V from=f.at(x1-.10f,0,-.012f);
  rod(from,from+f.X*(.04f+.25f*out)-f.Z*(.06f*out),k*.010f,k*(.004f+.012f*out),q.tongue,4);
 }
 const float open=dead?.10f:mn(b.idle.blink,1-.94f*sm(.5f,1,rest))*(1-.45f*sm(.3f,1,bite));
 const V nose=norm(f.at(x1,0,0)-f.at(.2f,0,0));
 for(int j=-1;j<=1;j+=2){
  const V c=f.at(q.eye.x,j*q.eye.y,q.eye.z),side=norm(f.at(.3f,j*1.f,0)-f.at(.3f,0,0));
  redEyedTreeFrogEye(b,q,c,norm(side+nose*.42f+norm(f.Z)*.10f),norm(Z0+f.Z),open,iris);
 }
 axisX=X0;axisY=Y0;axisZ=Z0;
 for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2){
  const bool fore=i>0;const RedEyedTreeFrogLimb &l=fore?q.fore:q.hind;
  const V hip=f.at(l.root.x,j*l.root.y,l.root.z);
  const Foot step=foot(m,i,j,1.1f);
  V stand=mix(mix(l.sit,l.walk,go),l.sleep,rest);
  RedEyedTreeFrogStep s={pos(stand.x+step.reach,j*(stand.y-.3f*step.lift),step.lift),fore?-.10f*step.fold:.16f*step.fold};
  if(leap>0){const auto e=redEyedTreeFrogLeap(l,f,fore,j,t,far,lift);s={mix(s.p,e.p,leap),mix(s.trail,e.trail,leap)};}
  const float sole=l.pad*.55f;
  if(dead)s={f.at(l.root.x+(fore?.14f:-.34f),j*(l.root.y+.20f),l.root.z-.10f),fore?.1f:.7f};
  else s.p.z+=k*sole+legSupport(s.p.x,s.p.y,floor,k*.22f)-origin.z;
  // The foot turns from flat ahead, over its toes, to straight out behind.
  const V one=norm(X0)*cos1(.30f*(1-s.trail))+norm(Y0)*(j*sin1(.30f*(1-s.trail))),up=norm(Z0);
  const float turn=-.95f*PI*s.trail,c=cos1(turn),n=sin1(turn);
  const V F=one*c+up*n,N=up*c-one*n;
  // Hands stand under the wrist, hind feet lie with the heel behind them.
  const V bone=fore?norm(N*.75f-F*.65f):norm(N*.24f-F);
  V ankle=s.p-F*(.55f*k*l.toe),heel=ankle+bone*(k*l.tarsus);
  const V d=heel-hip;const float len=root(dot(d,d)),most=.985f*k*(l.upper+l.lower);
  if(len>most){const V in=d*(most/len-1);heel=heel+in;ankle=ankle+in;}
  const V way=fore?norm(Y0)*(.9f*j)-norm(X0)*.75f+up*(.10f-.45f*leap):norm(X0)*.80f+norm(Y0)*(.62f*j)+up*mix(.42f,-.10f,leap*sm(.02f,.20f,lift));
  const V bent=bendAt(hip,heel,l.upper*k,l.lower*k,way);
  care::segment(i,j,0,hip,heel);
  const V J[]={hip,bent,heel,ankle};
  auto skin=[&](const Spot &e){return limb(e,i,j);};
  if(b.far)redEyedTreeFrogHose(b,J,4,l.r,7,3,3,skin,Z0);
  else{
   const float share=2.f/3;
   redEyedTreeFrogHose(b,J,3,l.r,5,b.close?fore?8:10:b.near?7:5,b.close?fore?7:8:b.near?6:5,[&](Spot e){e.u*=share;return limb(e,i,j);},Z0);
  }
  care::segment(i,j,1,heel,ankle);
  if(!b.far)redEyedTreeFrogHose(b,J+2,2,l.r+4,3,2,b.close?6:5,[&](Spot e){e.u=mix(.667f,1,e.u);return limb(e,i,j);},Z0);
  redEyedTreeFrogFoot(b,l,ankle,F,N,j,q.digit);
  care::finishLeg();
 }
 origin=home;
}
void draw75(const Call &a){
 const float kid=1-sm(.10f,.34f,a.self.age),heft=a.self.male()?.95f:1.04f;
 Station body[]={{-.465f,-.010f,.020f,.020f,.020f},{-.435f,-.008f,.062f,.050f,.054f},{-.34f,0,.104f,.082f,.088f},{-.20f,0,.126f,.105f,.114f},{-.04f,0,.140f,.122f,.128f},
  {.10f,0,.148f,.118f,.122f},{.20f,.004f,.160f,.106f,.108f},{.29f,.006f,.166f,.096f,.092f},{.37f,.002f,.136f,.078f,.074f},{.435f,-.006f,.090f,.056f,.054f},{.470f,-.012f,.044f,.034f,.034f},{.480f,-.014f,.014f,.012f,.012f}};
 for(Station &s:body)if(s.x<.1f)s.w*=heft;
 static constexpr RedEyedTreeFrogMark bars[]={{-.255f,-.38f,.016f,0.48f},{-.190f,-.36f,.016f,0.54f},{-.120f,-.35f,.018f,.56f},{-.050f,-.35f,.018f,.56f},{.018f,-.36f,.016f,0.5f}};
 const V green=mix(rgb(0x58b52a),rgb(0x74bf3e),kid),blue=mix(rgb(0x1f5fc4),rgb(0x5f86b4),kid),cream=rgb(0xf6e9a4),white=rgb(0xf7f3e6),orange=mix(rgb(0xf47a1c),rgb(0xf2a04a),kid);
 const RedEyedTreeFrogLook look={body,12,
  {{-.330f,.052f,-.012f},.385f,.375f,.200f,{-.10f,.325f,0},{-.14f,.300f,0},{-.16f,.235f,0},{.040f,.064f,.042f,.043f,.025f,.022f,.020f},
   5,.205f,.0225f,{-.62f,-.28f,.02f,.30f,.66f},{.50f,.66f,.84f,1,.80f},.42f},
  {{.125f,.108f,-.045f},.205f,.215f,.060f,{.285f,.235f,0},{.250f,.225f,0},{.17f,.150f,0},{.040f,.035f,.026f,.030f,.019f,.018f,.018f},
   4,.150f,.0245f,{-.85f,-.22f,.35f,1.02f},{.74f,.86f,1,.86f},.18f},
  .350f,.34f,{.300f,.110f,.069f},.088f*(1+.10f*kid),.10f,.66f,{},green,orange,cream,rgb(0x2f5a22),rgb(0xe88f8f),bars,5,.050f};
 redEyedTreeFrog(a,look,[&](const Spot &s){
  const float head=sm(.10f,.20f,s.x);
  V c=mix(blue,green,edge(-.16f,.02f,s.top));
  c=mix(c,green,mx(edge(-.32f,-.40f,s.x),head));
  c=mix(c,white,edge(mix(-.62f,-.30f,head),mix(-.82f,-.46f,head),s.top));
  return c*(1+.10f*edge(.3f,1,s.top));
 },[&](const Spot &s,int i,int){
  // Green on top. What shows only when a leg opens is blue and orange.
  const V hid=mix(blue,orange,edge(.25f,.55f,s.u));
  const V c=mix(hid,green,edge(-.45f,-.05f,s.top)*(i>0?edge(.02f,.25f,s.u):1));
  return mix(c,orange,edge(.82f,.98f,s.u));
 },mix(rgb(0xe3200f),rgb(0xf0912a),.75f*kid));
}
}
