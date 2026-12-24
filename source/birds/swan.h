// Mute swan.
// Stand is in avian.h. The frame is set, with its origin on the ground, or at
// the water line for a swimmer, and lengths are in units of the animal's size.
namespace avian::swan {
const V white=rgb(0xf8fbff),cream=rgb(0xf8e6c2),down=rgb(0xa99c8e),orange=rgb(0xff7d1a),
 dark=rgb(0x1f2026),leg=rgb(0x3b3b42),lead=rgb(0x77727a);
// The pitch of the neck at five places from breast to skull, in radians above
// level, and then of the head. The neck keeps its length while they blend.
struct Bow{float p[6];};
constexpr Bow alert={{.80f,1.75f,1.86f,1.22f,.05f,-.10f}},
 proud={{.95f,2.10f,2.08f,1.05f,-.30f,-.52f}},   // Afloat: an S with the bill held down.
 graze={{.70f,.30f,-.40f,-.92f,-1.02f,-1.00f}},
 tucked={{.90f,1.70f,.90f,-.45f,-.85f,-.55f}},   // Turned round over the back, to preen or to sleep.
 asleep={{.35f,1.80f,1.02f,-.62f,-.62f,-.30f}},
 limp={{-.10f,-.40f,-.35f,-.10f,0,0}};
// A smooth curve through the five places.
float bowed(const float *p,float u){
 const float x=u*4;const int i=int(mn(3,x));const float t=x-i;
 const float a=i?p[i-1]:p[0],b=p[i],c=p[i+1],d=i<3?p[i+2]:p[4];
 return b+.5f*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
}
// One quad of a wing. A thin sheet is lit on the side that faces the viewer.
void quad(const V *p,const V *n,V c){
 const float side=!shadowPass&&!completeRig&&dot(n[0]+n[3],(eye-modelTile)-p[0])<0?-1.f:1.f;
 const V tone=side<0?c*.95f:c;
 Corner q[4];for(int i=0;i<4;i++)q[i]=bead(p[i],sheen(n[i]*side,tone));
 soft(q[0],q[1],q[2]);soft(q[1],q[3],q[2]);
}
bool draw(const Stand &s){
 const float k=s.k,rest=foldBody?0:s.rest,walk=foldBody||s.swimming?0:strideWeight*(1-rest);
 anatomy::Expression mood(s.id,s.type);
 const auto self=sexes::seen(s.id,s.type,k);
 // A cygnet is grey, has a short neck and no knob, and whitens as it grows.
 const float grown=sm(.20f,.56f,self.age),baby=1-grown;
 const V plain=mix(down,white,grown),stained=mix(plain,cream,.30f*grown);
 // Light comes through white feathers, so their shaded side is pale and cool.
 const V shade=plain*V{1.03f,1.09f,1.17f};
 const V beak=mix(lead,orange,grown);
 // Idle habits take turns on a slow clock: preen, shake the tail, beat the wings.
 float hour=T*.029f+mood.seed;hour-=fl(hour);
 const float calm=foldBody?0:(1-strideWeight)*(1-feeding)*(1-rest);
 const float preen=calm*sm(.34f,.39f,hour)*sm(.60f,.55f,hour);
 const float wag=foldBody?0:sm(.60f,.62f,hour)*sm(.68f,.66f,hour)+sm(.955f,.965f,hour)*sm(1,.985f,hour);
 const float stretch=s.swimming?0:calm*grown*sm(.88f,.90f,hour)*sm(.955f,.935f,hour);
 const float open=foldBody?0:mx(s.wings,stretch*.92f);
 const float feed=foldBody?0:feeding*(1-rest),back=mx(rest,preen);
 // Raised like sails on the water. The male holds them higher.
 const float sail=foldBody?0:(s.swimming?(s.male?1.f:.72f)*(1-.55f*feed):.10f+.05f*mood.breath*calm)*(1-.85f*rest)*grown*(1-open);

 // A heavy walk: the body rolls and swings over the foot that carries it.
 const float stride=s.phase*3.25f,sway=-sin1(stride-.3f)*walk;
 const float roll=foldBody?0:-.17f*sway+(s.swimming?.022f*sin1(T*1.1f+TAU*mood.seed):0);
 const float lean=foldBody?0:.05f-.15f*feed-.03f*walk+.30f*stretch-.05f*rest;
 const float h=(s.swimming?.125f+.010f*sin1(T*1.7f+TAU*mood.seed):foldBody?.27f:mix(.455f,.235f,rest)+.05f*stretch)
  +.020f*walk*sin1(2*stride+.6f)+.007f*mood.breath;
 const V X0=axisX,Y0=axisY,Z0=axisZ,home=origin;
 const float yaw=.07f*walk*sin1(stride+.5f);
 const V fx=X0*cos1(yaw)+Y0*sin1(yaw),fy=Y0*cos1(yaw)-X0*sin1(yaw);
 const V Y1=fy*cos1(roll)+Z0*sin1(roll),Z1=Z0*cos1(roll)-fy*sin1(roll);
 const V A=fx*cos1(lean)+Z1*sin1(lean),C=Z1*cos1(lean)-fx*sin1(lean),B=Y1;
 const V centre=home+Z0*h+Y0*(.066f*sway);
 auto at=[&](float a,float b,float c){return centre+A*a+B*b+C*c;};
 auto pitch=[&](V f,V l,V u,float a){axisX=f*cos1(a)+u*sin1(a);axisY=l;axisZ=u*cos1(a)-f*sin1(a);};

 // Rump, belly, breast, neck and head are one skin along one curve.
 V skull,face;
 {
  anatomy::Skin skin(s.fine);
  struct Rib{float a,c,w,d,p;};
  constexpr Rib ribs[]={{-.70f,.125f,.035f,.025f,-.18f},{-.58f,.095f,.135f,.090f,-.18f},{-.40f,.045f,.225f,.170f,-.12f},
   {-.17f,.005f,.280f,.232f,-.04f},{.07f,-.010f,.290f,.250f,0},{.28f,.005f,.262f,.238f,.12f},{.425f,.055f,.208f,.205f,.38f}};
  const float breath=1+.014f*mood.breath;
  for(const Rib &r:ribs){
   pitch(A,B,C,r.p);
   skin.section(at(r.a,0,r.c),r.w,r.d*breath,[&](float z,bool){return z<-.5f?plain*.97f:plain;});
  }
  // The neck hangs from the body but carries the head level and steady.
  const float turn=foldBody?0:headTurn+.8f*encounter::gaze(home.x+modelTile.x,home.y+modelTile.y,angleOf(X0.y,X0.x),s.id).angle*(1-back);
  const float nibble=preen*.16f*sin1(T*11)*sm(-.2f,.4f,sin1(T*1.9f));
  Bow bow;
  for(int i=0;i<6;i++){
   float a=s.swimming?mix(alert.p[i],proud.p[i],.55f+.45f*sail):alert.p[i];
   a=mix(mix(a,graze.p[i],feed),mix(tucked.p[i],asleep.p[i],rest),back);
   bow.p[i]=foldBody?limp.p[i]:a;
  }
  const int n=crowdLOD>1?5:s.near?10:7;
  const float length=1.02f*mix(.62f,1,grown);
  V p=at(.50f,0,.125f),last=p;
  auto aim=[&](float u,float a){
   // Turned round, the head comes to lie over one shoulder and not on the spine.
   const float w=turn*sm(.15f,1,u)+back*sm(.12f,.72f,u)*mix(2.55f,2.85f,rest);
   const float level=sm(0,.6f,u);
   const V f=norm(mix(A,X0,level)),l=norm(mix(B,Y0,level)),up=norm(cross(f,l));
   const V x=f*cos1(w)+l*sin1(w),y=l*cos1(w)-f*sin1(w);
   pitch(x*k,y*k,up*k,a+(1-level)*lean*.5f);
  };
  float thick=.157f;
  for(int i=0;i<=n;i++){
   const float u=float(i)/n;
   if(i){
    aim(u-.5f/n,bowed(bow.p,u-.5f/n));
    p=p+axisX*(length/n)-Y0*(.055f*sway/n)+axisZ*(.004f*feed*sin1(T*7-u*5));
   }
   aim(u,bowed(bow.p,u));
   const float r=.077f+.080f*sq(1-u)*(1-.25f*u);
   skin.section(p,r*.96f,r,[&](float,bool){return mix(plain,stained,sm(.45f,1,u));});
   if(i&&u>.62f&&u-1.f/n<=.62f)bonds::neckBand(last,p,k*thick,k*r,k,.5f);
   last=p;thick=r;
  }
  // A long gentle head, low in the brow, that runs on into the bill.
  aim(1,bow.p[5]+nibble);
  const float big=mix(1.18f,1.06f,grown);
  struct Slice{float a,c,w,d;};
  constexpr Slice slices[]={{.055f,.008f,.088f,.093f},{.075f,.012f,.110f,.119f},{.085f,.004f,.117f,.124f},{.075f,-.014f,.097f,.100f},{.055f,-.012f,.070f,.074f},{.012f,-.004f,0,0}};
  for(int i=0;i<6;i++){
   const Slice &q=slices[i];
   p=p+axisX*(q.a*big)+axisZ*(q.c*big);
   skin.section(p,q.w*big,q.d*big,[&](float z,bool){return i>4?mix(plain,dark,.9f):z<-.4f?stained:mix(stained,plain,.4f);});
   if(i==2)skull=p;
   if(i==4)face=p;
  }
  // The head frame is still set. Bill, knob, eyes and mask belong to it.
  auto on=[&](float a,float b,float c){return skull+axisX*(a*big)+axisY*(b*big)+axisZ*(c*big);};
  {
   anatomy::Skin bill(s.fine&&s.near);
   struct Cut{float a,c,w,d;V tone;};
   const Cut cuts[]={{-.030f,.002f,.066f,.066f,dark},{.018f,-.002f,.064f,.062f,dark},{.036f,-.008f,.060f,.055f,beak},
    {.105f,-.032f,.052f,.036f,beak},{.185f,-.052f,.054f,.026f,beak},{.228f,-.064f,.040f,.017f,mix(beak,dark,.75f)},{.246f,-.072f,0,0,dark}};
   for(const Cut &q:cuts)
    bill.section(face+axisX*(q.a*big)+axisZ*(q.c*big),q.w*big,q.d*big,[&](float z,bool){return q.tone*(z<-.35f?.86f:1.f);});
   // The knob over the bill, larger on the male.
   const float knob=grown*(s.male?1.f:.66f);
   if(crowdLOD<2&&knob>.2f)oval(face+axisX*.020f+axisZ*(.048f+.014f*knob),{.062f*knob,.044f*knob,.044f*knob},dark,s.fine?8:6);
   if(s.fine)for(int j=-1;j<=1;j+=2)
    rod(face+axisX*.088f+axisY*(.040f*j)+axisZ*.010f,face+axisX*.128f+axisY*(.040f*j)-axisZ*.008f,.0085f*k,.004f*k,dark,4);
  }
  if(crowdLOD<2)for(int j=-1;j<=1;j+=2){
   const V e=on(.042f,.090f*j,.036f);
   // A bare black strap narrows from the bill to the corner of the eye.
   if(s.near)rod(on(.146f,.046f*j,-.004f),on(.062f,.092f*j,.026f),.032f*big*k,.008f*k,mix(plain*.6f,dark,.4f+.6f*grown),6);
   anatomy::eye(e,j,.0335f*mix(1.2f,1,grown),rgb(0x33211b),s.near,mix(mood.blink,.10f,sm(.5f,1,rest)),.72f,.84f);
  }
 }
 pitch(A,B,C,0);

 // Tail: a short pointed wedge, shaken from side to side now and then.
 {
  const int n=crowdLOD>1?3:5;
  const float shake=.22f*wag*sin1(T*19);
  for(int i=0;i<n;i++){
   const float u=2.f*i/(n-1)-1,a=.42f*u+shake;
   const V dir=A*(-cos1(a))+B*sin1(a)+C*(.10f+.10f*sail-.05f*ab(u));
   const V r=at(-.52f,.07f*u,.125f-.02f*ab(u));
   plume(r,r+dir*(.40f-.07f*ab(u))*mix(.6f,1,grown),(B*cos1(a)+A*sin1(a))*.070f,C,i&1?plain*.95f:plain,shade,s.fine);
  }
 }

 // Wings. A place on a wing has u from the wrist to the tip and v from the
 // leading edge to the trailing one. Closed, that is front to back along the
 // flank and bottom to top. The sail lifts the trailing edge off the back.
 // From afar the coarser wing stands a little off the round of the body.
 const float off=s.near?.012f:.035f;
 const float beat=open*sin1(T*13),late=open*sin1(T*13-.8f);
 for(int j=-1;j<=1;j+=2){
  auto wing=[&](float u,float v){
   const float a=mix(.345f,-.60f,u),swell=root(mx(.02f,1-sq((a+.02f)/.80f)));
   const float t=mix(-.42f,1.10f,v)+.18f*u*(1-v);
   const float puff=sail*sin1(PI*mn(1,.12f+.80f*u))*sq(v);
   const V shut=at(a-.05f*sail*v,j*((.325f*cos1(t)+off)*swell+.15f*puff+.10f*sail*v*(1-v)*2),
    .02f+.268f*sin1(t)*swell+.10f*u*u+.46f*puff);
   if(open<.01f)return shut;
   const float rise=.22f+.62f*mix(beat,late,u),out=.16f+1.48f*u;
   const V wide=at(.24f+.16f*sin1(PI*u)-.22f*u*u-v*.42f*(1-.40f*u*u),j*out*cos1(rise*.8f),.17f+out*sin1(rise)*.85f-.05f*v);
   return mix(shut,wide,open);
  };
  auto normal=[&](float u,float v){
   const float e=.04f;
   V n=cross(wing(mn(1,u+e),v)-wing(mx(0,u-e),v),wing(u,mn(1,v+e))-wing(u,mx(0,v-e)));
   return norm(n)*float(j);
  };
  const int across=s.near?6:5,up=s.near?3:2;
  V p[8][4],n[8][4];
  // Down has no quills yet: a cygnet keeps a small stub of a wing.
  const float reach=mix(.62f,1,grown);
  for(int i=0;i<=across;i++)for(int m=0;m<=up;m++){
   const float u=reach*i/across,leaf=s.near?1:mix(root(sin1(PI*(.06f+.90f*i/across))),1,open);
   // Without its feathers a closed wing is a leaf, round in front and pointed behind.
   const float v=mix(.40f+.35f*u,float(m)/up*mix(.62f,1,grown),leaf);p[i][m]=wing(u,v);n[i][m]=normal(u,v);
  }
  for(int i=0;i<across;i++)for(int m=0;m<up;m++){
   const V a[]={p[i][m],p[i+1][m],p[i][m+1],p[i+1][m+1]},b[]={n[i][m],n[i+1][m],n[i][m+1],n[i+1][m+1]};
   quad(a,b,s.near?plain:plain*.95f);
  }
  if(grown<.3f||(!s.near&&open<.1f))continue;
  // Broad quills show past the trailing edge in overlapping scallops.
  const int quills=s.near?7:4;
  for(int i=0;i<quills;i++){
   const float u=mix(.26f,.98f,float(i)/(quills-1));
   const V over=normal(u,.8f),from=wing(u,.62f)+over*(.010f*k);
   const V edge=wing(u,1),aft=norm(edge-from),rear=norm(wing(mn(1,u+.1f),.9f)-wing(u-.1f,.9f));
   const V way=norm(mix(aft*.55f+rear*.85f,aft+rear*(.5f*u),open));
   const V tip=edge+way*(mix(.13f+.07f*u,.29f,open)*k);
   const V half=norm(cross(over,tip-from))*(mix(.062f,.115f,open)*k*(crowdLOD?1.4f:1));
   plume(from,tip,half,over,i&1?plain*.94f:plain,shade,s.fine,0,over*(-.03f*sail*k));
  }
  // The long feathers of the hand cross over the tail.
  for(int i=0;i<4;i++){
   const float v=.75f-.22f*i;
   const V over=normal(.95f,v),from=wing(.80f,v);
   const V shut=at(-.86f+.045f*i,j*(.075f+.022f*i),.225f-.035f*i+.18f*sail);
   const float fan=.45f*(3-i);
   const V tip=mix(shut,wing(.95f,v)+B*(j*.36f*cos1(fan))-A*(.27f*sin1(fan)),open);
   plume(from,tip,norm(cross(over,tip-from))*(mix(.045f,.075f,open)*k),over,i&1?plain*.96f:plain*.91f,shade,s.fine);
  }
  // A row of small coverts gives the closed wing its scale.
  if(s.fine)for(int i=0;i<6;i++){
   const float u=.10f+.13f*i;
   const V over=normal(u,.45f),from=wing(u,.40f)+over*(.012f*k),tip=wing(mn(1,u+.17f),.66f)+over*(.026f*k);
   plume(from,tip,norm(cross(over,tip-from))*(.058f*k),over,i&1?plain*.955f:plain*.985f,shade,true);
  }
 }

 // Short black legs, set wide, with big webbed feet that toe in.
 if(!s.swimming&&rest<.75f&&crowdLOD<2)for(int j=-1;j<=1;j+=2){
  const auto step=footfall(s.phase,1,j,walk,.21f);
  const V hip=at(-.07f,.135f*j,-.13f);
  float lift=.026f+.62f*step.lift;
  V toe=home+X0*(-.045f+.40f*step.reach)+Y0*(.150f*j);
  if(foldBody)toe=at(-.42f,.13f*j,-.20f);
  else{
   if(s.d<32)lift+=(legSupport(toe.x,toe.y,home.z,k*.14f)-home.z)/mx(k,.001f);
   toe=toe+Z0*lift;
  }
  const V knee=mix(hip,toe,.42f)-X0*.035f;
  const V color=mix(lead*.8f,leg,grown);
  axisX=X0;axisY=Y0;axisZ=Z0;
  if(s.near)oval(mix(hip,knee,.25f),{.120f,.085f,.115f},plain*.97f,7);
  rod(mix(hip,knee,.4f),knee,.040f*k,.030f*k,color,5);
  rod(knee,toe,.030f*k,.026f*k,color,5);
  // The toes droop and close as the foot swings through.
  const float air=foldBody?1:sat(step.lift*7);
  const V fwd=norm(X0-Y0*(.16f*j)-Z0*(.55f*air))*k,wide=Y0+X0*(.16f*j);
  V old;
  for(int i=-1;i<=1;i++){
   const V end=toe+fwd*(.205f-.022f*i*i)+wide*(.098f*i*(1-.45f*air))-Z0*.016f;
   if(s.near)rod(toe,end,.021f*k,.009f*k,color,4);
   if(i>-1)surface(toe,old,end,color*1.25f);
   old=end;
  }
  if(s.fine)rod(toe,toe-fwd*.055f,.014f*k,.006f*k,color,4);
 }
 axisX=X0;axisY=Y0;axisZ=Z0;
 return true;
}
}
