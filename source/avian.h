// One body for every bird that lives on the wing. A row of measurements says
// how a kind is built, and the pose comes from what it is doing: a wing opens
// from the flank feather by feather, folds on the upstroke, and holds still
// in a glide. Lengths are in units of the animal's size.
namespace avian {
struct Build{
 float len,wide,deep;        // Half length, half width and half depth of the body.
 float neck,head;            // From the breast to the skull, and its radius.
 float span,chord,point,slot;// One wing, its breadth, 0 round to 1 pointed, gaps at the tip.
 float tail,fan;             // Length, and half angle when it is spread.
 float sits,leg,beat;        // Lean at rest, leg, and how far a wing swings, in radians.
 float bill,high,droop;      // Bill: length, half height, and how far it curves down.
 float hz;                   // Wingbeats in a second.
 U back,belly,cap,covert,quill,under,rear,beak,foot,iris;
};
enum Look{Eagle,Starling,Macaw,BarnOwl,SnowyOwl,Toucan,Kingfisher,Hummingbird,Puffin,Looks};
constexpr Build builds[Looks]={
 {.44f,.165f,.175f,.10f,.128f,1.30f,.42f,.12f,1,.40f,.62f,.86f,.14f,.55f,.17f,.055f,.95f,2.7f,0x4a3020,0x3d271b,0xfff6e2,0x5b3d28,0x2b1f1a,0x6b5140,0xfff3d8,0xf6b02a,0xf0ae35,0xf7c23c},
 {.35f,.165f,.165f,.05f,.140f,.82f,.27f,.95f,0,.27f,.35f,.62f,.13f,.80f,.21f,.034f,.12f,8.5f,0x24323f,0x2b2a40,0x1f3b40,0x31424e,0x1a1c24,0x59504f,0x1d2029,0xf4c042,0xb8674a,0x3a2a24},
 {.40f,.155f,.170f,.05f,.150f,1.00f,.31f,.55f,.25f,1.05f,.20f,1.02f,.08f,.70f,.17f,.095f,1.75f,4.6f,0xd81f1b,0xe32a20,0xe32a20,0xd81f1b,0x1c63d2,0xc8452b,0xcf2320,0xf3e7d0,0x4a4648,0xf6e27a},
 {.36f,.235f,.235f,.02f,.245f,1.12f,.42f,.0f,.10f,.26f,.42f,1.18f,.15f,.62f,.10f,.040f,1.1f,3.3f,0xc98d4f,0xfff4de,0xc98d4f,0xc48a50,0xd9a86a,0xfff3df,0xd8a769,0xf1d9b4,0xd9b98c,0x2c1a14},
 {.38f,.235f,.235f,.02f,.245f,1.16f,.43f,.05f,.25f,.27f,.42f,1.12f,.11f,.58f,.10f,.042f,1.1f,2.9f,0xf4f7fb,0xffffff,0xf8fafd,0xeef2f7,0xe3e9f0,0xf8fbff,0xf1f4f8,0x2b2f38,0xf0eee8,0xffc425},
 {.38f,.175f,.185f,.07f,.165f,.74f,.30f,.0f,.20f,.42f,.24f,.92f,.10f,.70f,.52f,.105f,.62f,5.2f,0x141a24,0x151b26,0x141a24,0x18202c,0x11161f,0x2a303a,0x141a24,0xff9c1a,0x4f86b8,0x2a3550},
 {.33f,.185f,.190f,.03f,.190f,.72f,.27f,.35f,0,.20f,.26f,.86f,.06f,.80f,.42f,.052f,.03f,7.5f,0x0f8fd0,0xff8f2e,0x0b7fbe,0x0b86c4,0x0f5f94,0xf0a765,0x18a8e6,0x1d2230,0xf2653a,0x20222c},
 {.30f,.135f,.145f,.05f,.142f,.66f,.17f,1,0,.24f,.42f,.80f,.05f,1.10f,.46f,.016f,.10f,15.f,0x0f9a6c,0xd9ded8,0x13a572,0x17946a,0x3b3a44,0x54525c,0x176a50,0x14161c,0x2c2a2c,0x1d1a1c},
 {.38f,.205f,.215f,.03f,.180f,.70f,.21f,.85f,0,.15f,.35f,1.18f,.09f,.80f,.20f,.125f,.55f,8.f,0x1b1f2b,0xfffaf0,0x1b1f2b,0x1d2230,0x171a24,0x8a8a90,0x181b25,0xff7a28,0xff7d30,0x37333a},
};
int lookOf(int t){return t==10?Eagle:t==21?Starling:t==22?Macaw:t>=126&&t<=131?BarnOwl+t-126:-1;}
// What the owner of the body knows about its flight. Portraits, pets and
// birds of another player leave most of it alone.
struct Pose{float effort=1,bank=0,rise=0,flare=0,tuck=0;bool timed=false;};
Pose pose;
float rate(int t){const int look=lookOf(t);return look<0?1:builds[look].hz;}
// A turn at this speed leans the body this far. Left is positive in a turn
// and lowers the left wing.
float banked(float speed,float turn){return -mx(-1.05f,mn(1.05f,speed*turn/9.8f));}
// Where a wing is in its beat. One that nobody steps keeps its own time.
float beatAt(int look,float phase){return look<0||pose.timed?phase:T*TAU*builds[look].hz+phase;}
// A bird that beats its wings all the time holds an effort of one.
struct Posed{Pose old=pose;Posed(Pose p){pose=p;}~Posed(){pose=old;}};

// Roll the frame into a turn, about the body and not about the feet.
void tilt(float open){
 if(foldBody||pose.bank*open==0)return;
 const float a=pose.bank*open;const V side=axisY,top=axisZ;
 axisY=side*cos1(a)+top*sin1(a);axisZ=top*cos1(a)-side*sin1(a);
 origin=origin+(top-axisZ)*.4f;
}
// A thin sheet with a colour on each side. Daylight glows through from above.
void sheet(V a,V b,V c,V over,V top,V below){
 V n=norm(cross(b-a,c-a));
 if(dot(n,over)<0){V q=b;b=c;c=q;n=n*-1.f;}
 if(shadowPass||completeRig||dot(n,(eye-modelTile)-a)>=0){surface(a,b,c,top);return;}
 face(a,c,b,tint(below,sat(.34f+.30f*mx(0,dot(n,sun))+.12f*mx(0,-dot(n,sun)))));
}
// A vane with a rounded tip. `half` lies across it, in the plane of the wing.
void plume(V a,V b,V half,V over,V top,V below,bool fine){
 V m=mix(a,b,.70f),r=a-half*.45f,l=a+half*.45f,p=m-half,q=m+half;
 if(!fine){sheet(r,q,b,over,top,below);sheet(r,b,p,over,top,below);return;}
 V e=mix(a,b,.93f),u=e-half*.62f,v=e+half*.62f;
 sheet(r,l,q,over,top,below);sheet(r,q,p,over,top,below);
 sheet(p,q,v,over,top,below);sheet(p,v,u,over,top,below);sheet(u,v,b,over,top,below);
}
// Turn the frame up by an angle about the bird's own left side.
struct Lean{
 V x=axisX,z=axisZ;
 void to(float a){axisX=x*cos1(a)+z*sin1(a);axisZ=z*cos1(a)-x*sin1(a);}
 ~Lean(){axisX=x;axisZ=z;}
};

struct Wing{
 V root,wrist,tip,back,over;float chord;
};
// `open` runs from folded against the flank (0) to fully spread (1). The
// origin of the frame is on the ground below the bird.
void draw(int look,int type,float d,float k,U id,float open,float phase){
 const Build &q=builds[look];
 const bool near=crowdLOD<1,fine=near&&d<20*bonds::detail(),owl=look==BarnOwl||look==SnowyOwl;
 Supple smooth;
 anatomy::Expression mood(id,type);
 const float s=open*open*(3-2*open),flying=foldBody?0:s;
 const float power=pose.effort*flying,swing=sin1(phase),lift=mx(0,cos1(phase))*power;
 // The body leans up to climb and stands on its tail to land. A hummingbird
 // hangs from its wings.
 const float hover=look==Hummingbird?.72f:0;
 const float flight=mx(-.5f,mn(.32f,pose.rise*.05f))+.95f*pose.flare+hover;
 const float peck=(1-flying)*feeding*(owl?.4f:1);
 const float lean=mix(foldBody?.05f:q.sits*(1-.75f*peck)-.10f*strideWeight,flight,s);
 const float bob=.012f*mood.breath*(1-flying)-.05f*q.span*swing*power;
 const float stands=q.leg+.42f*q.len*sin1(mx(0,q.sits))+.50f*q.deep;
 V up=norm(axisZ),centre=origin+axisZ*((foldBody?q.deep:stands)+bob);
 const V back=rgb(q.back),belly=rgb(q.belly),cap=rgb(q.cap),covert=rgb(q.covert),quill=rgb(q.quill),
         under=rgb(q.under),rear=rgb(q.rear),beak=rgb(q.beak),foot=rgb(q.foot),ink=anatomy::ink;
 Lean frame;
 frame.to(lean);
 const V ahead=axisX,above=axisZ,side=axisY;
 auto at=[&](float a,float b,float c){return centre+ahead*a+side*b+above*c;};
 // Out of the body at this place along the flank, so a folded wing lies on it.
 auto flank=[&](float a,float c,float out,int j){
  const float r=1-sq(a/(q.len*1.25f))-sq(c/(q.deep*1.15f));
  return at(a,j*(q.wide*root(mx(.05f,r))+out),c);
 };
 V skull,face;
 {
  // Tail end, belly, breast, neck and head are one skin along one curve.
  constexpr float along[]={0,.05f,.17f,.34f,.52f,.70f,.86f,1},
   girth[]={.05f,.26f,.56f,.86f,1,.99f,.84f,.66f};
  anatomy::Skin skin(fine);
  V p=at(-q.len,0,.12f*q.deep);
  const float gaze=lean*(1-.12f*s)*.12f-peck*.9f;
  const float ribs=1+.025f*mood.breath*(1-flying);
  float last=0;
  auto coat=[&](int part){
   return [&,part](float z,bool){
    if(look==Macaw)return part>7?cap:part<3?mix(back,rgb(0x2f6fd8),.45f):back;
    if(look==Eagle)return part>7?cap:z<-.2f?belly:part%2?back:back*1.16f;
    if(look==Starling){
     const V gloss=mix(rgb(0x2c5a52),rgb(0x4a3166),sat(.5f+.5f*z));
     return part>7?mix(cap,gloss,.3f):(int(part*3+z*7)&3)==1&&fine?mix(gloss,rgb(0xd9cfae),.22f):mix(z<-.1f?belly:back,gloss,.45f);
    }
    if(look==Puffin)return part>8?(z>.45f?back:rgb(0xf3f0ec)):part==7||part==8?back:z>.05f?back:belly;
    if(look==Toucan)return part>=6&&z<.25f?(part==6&&z<-.2f?rgb(0xe5462c):rgb(0xfff2c8)):back;
    if(look==Kingfisher)return part>8?(z>.1f?cap:z>-.45f?belly:rgb(0xfff8ee)):part==7||part==8?(z>.35f?cap:rgb(0xfff8ee)):z>.2f?back:belly;
    if(look==Hummingbird)return part>6&&z<-.05f?rgb(0xe8175c):z>-.1f?(part>7?cap:back):belly;
    if(look==SnowyOwl&&fine&&part<7&&((part+int(3*z+9))&1)&&z>-.75f)return rgb(0xdfe5ec);
    if(look==BarnOwl&&part>=8)return z>.1f?cap:belly;
    return z>-.05f?part>7?cap:back:belly;
   };
  };
  for(int i=0;i<8;i++){
   const float bend=sm(.75f,1,along[i])*.22f;
   frame.to(mix(lean,gaze,bend));
   p=p+axisX*((along[i]-last)*2*q.len);last=along[i];
   skin.section(p,q.wide*girth[i],q.deep*girth[i]*ribs,coat(i));
  }
  const float turn=foldBody?0:headTurn*(1-.6f*flying);
  frame.to(mix(lean,gaze,.5f));p=p+axisX*q.neck+axisY*(turn*.25f);
  skin.section(p,mx(q.wide*.46f,q.head*.80f),mx(q.deep*.48f,q.head*.82f),coat(8));
  // An upright bird carries its head over its breast, not out in front.
  const float rears=sm(.15f,.95f,lean);
  frame.to(gaze);p=p-axisX*(.62f*q.head*rears)+axisZ*(.42f*q.head*rears);
  constexpr float reach[]={.42f,.40f,.40f,.32f,.20f},round[]={.97f,1.02f,.90f,.62f,0};
  for(int i=0;i<5;i++){
   p=p+axisX*(q.head*reach[i])+axisY*(turn*.18f);
   skin.section(p,q.head*round[i],q.head*round[i]*(i==2?1.02f:1),coat(9+i));
   if(i==1)skull=p;
  }
  face=p;
  bonds::band(skull-axisX*(q.head*1.05f),skull-axisX*(q.head*.7f),q.head*1.02f*k,k,.5f);
 }
 // The head frame is still set. Bill, eyes and marks belong to it.
 {
  anatomy::Skin skin(fine);
  const V fx=axisX,fz=axisZ;const int n=look==Toucan?7:5;
  V p=face-axisX*(q.head*.34f)-axisZ*(q.head*(owl?.06f:.12f));
  const float flat=look==Puffin?.36f:look==Macaw?.62f:look==Toucan?.5f:.72f;
  if(!crowdLOD||q.high>.03f)for(int i=0;i<=n;i++){
   const float u=float(i)/n,a=-q.droop*u*(.4f+.6f*u);
   axisX=fx*cos1(a)+fz*sin1(a);axisZ=fz*cos1(a)-fx*sin1(a);
   const float taper=look==Kingfisher||look==Hummingbird||look==Starling?1-u:root(mx(0,1-u*u*u));
   if(i)p=p+axisX*((q.bill+q.head*.34f)/n);
   skin.section(p,q.high*flat*taper,q.high*taper,[&](float z,bool){
    if(look==Toucan)return u>.86f?ink:z>.1f?mix(rgb(0xffd23a),beak,sat(u*1.6f)):mix(beak,rgb(0xe8481c),u);
    if(look==Puffin)return u<.42f?rgb(0x5d6f8c):u<.62f?rgb(0xffd45c):beak;
    if(look==Macaw)return z<-.35f||u>.8f?rgb(0x2a262a):beak;
    if(look==Eagle)return u>.88f?mix(beak,ink,.45f):beak;
    if(look==Kingfisher)return z<-.3f?rgb(0xd8553a):beak;
    return beak;
   });
  }
  axisX=fx;axisZ=fz;
  const float r=q.head;
  for(int j=-1;j<=1;j+=2){
   if(owl){
    // Two dished feather fans turn the eyes forward.
    V disc=skull+axisX*(.50f*r)+axisY*(.42f*r*j)-axisZ*(.04f*r);
    if(near)oval(disc-axisX*(.05f*r),{.36f*r,.60f*r,.74f*r},look==BarnOwl?rgb(0x9c6334):rgb(0xd5dce4),8);
    oval(disc,{.38f*r,.545f*r,.68f*r},look==BarnOwl?rgb(0xfff7e8):rgb(0xffffff),8);
    anatomy::eye(skull+axisX*(.83f*r)+axisY*(.36f*r*j)+axisZ*(.10f*r),j,(look==BarnOwl?.135f:.17f)*r,rgb(q.iris),fine,mood.blink,look==BarnOwl?.86f:.60f,.16f);
    continue;
   }
   if(crowdLOD>1)continue;
   const float bulge=look==Macaw||look==Toucan||look==Puffin?.90f:.86f;
   V e=skull+axisX*(.36f*r)+axisY*(bulge*r*j)+axisZ*(.20f*r);
   if(near&&look==Macaw){
    oval(e+axisX*(.10f*r)-axisZ*(.20f*r)-axisY*(.09f*r*j),{.44f*r,.12f*r,.44f*r},rgb(0xfff3ea),8);
    if(fine)for(int i=0;i<3;i++){V v=e+axisX*(.30f*r)-axisZ*((.18f+.17f*i)*r)+axisY*(.02f*r*j);rod(v,v-axisX*(.52f*r),.022f*r*k,.012f*r*k,rgb(0xc9302a),4);}
   }
   if(near&&look==Toucan)oval(e-axisY*(.08f*r*j),{.33f*r,.12f*r,.31f*r},rgb(0x3f9fe0),8);
   if(near&&look==Eagle)rod(e+axisZ*(.13f*r)-axisX*(.22f*r),e+axisZ*(.07f*r)+axisX*(.30f*r),.075f*r*k,.035f*r*k,cap*.93f,5);
   if(near&&look==Kingfisher)rod(e+axisX*(.52f*r)-axisZ*(.12f*r)-axisY*(.16f*r*j),e-axisX*(.10f*r),.07f*r*k,.12f*r*k,ink,5);
   if(near&&look==Puffin){
    rod(e-axisZ*(.02f*r),e-axisX*(.62f*r)-axisZ*(.18f*r)-axisY*(.10f*r*j),.035f*r*k,.01f*r*k,rgb(0x4a4c58),4);
    oval(e+axisX*(.06f*r),{.17f*r,.05f*r,.17f*r},rgb(0xe2522e),6);
   }
   anatomy::eye(e,j,(look==Eagle?.15f:look==Hummingbird?.17f:.155f)*r,rgb(q.iris),fine,mood.blink,.66f,.84f);
  }
 }
 frame.to(lean);
 // Tail. It spreads to brake, to turn and to hang on a slow glide.
 {
  const int n=crowdLOD>1?2:near?7:4;
  const float wide=q.fan*mix(.22f,.55f+.45f*pose.flare+.30f*(1-power),flying);
  const float dip=(1-flying)*(owl?.10f:.02f)-.45f*pose.flare;
  V root=at(-.86f*q.len,0,.16f*q.deep);
  for(int i=0;i<n;i++){
   const float u=n>1?2.f*i/(n-1)-1:0,a=u*wide;
   const float len=(q.tail+.14f*q.len)*(look==Macaw?1-.52f*ab(u):look==Starling?.94f+.06f*ab(u):1-.10f*u*u);
   V dir=ahead*(-cos1(a))+side*sin1(a)+above*(dip-.04f*ab(u));
   V c=look==Macaw?(i&1?rgb(0x1f5fd0):rear):i&1?rear*.92f:rear;
   if(look==SnowyOwl&&i&1)c=rgb(0xd4dae2);
   V a0=root+side*(u*.35f*q.wide);
   plume(a0,a0+dir*len,(side*cos1(a)+ahead*sin1(a))*((look==Macaw?.055f:.62f*q.wide/n+len*wide*.55f/n)+.012f),above,c,look==Macaw?rgb(0xc8452b):mix(c,under,.35f),fine);
  }
 }
 // Wings.
 const int inner=crowdLOD>1?2:near?fine?7:5:3,outer=crowdLOD>1?2:near?fine?9:6:4;
 const float fold=mn(1,.62f*lift+.75f*pose.tuck),sweepBeat=q.beat*power;
 const float raise=.10f+.13f*(1-power)+(look==Eagle?.05f:0)+.25f*pose.flare;
 for(int j=-1;j<=1;j+=2){
  const float stroke=raise+sweepBeat*swing,late=raise*1.15f+sweepBeat*1.12f*sin1(phase-.62f)-.35f*lift;
  auto reach=[&](float sweep,float rise){return ahead*sin1(sweep)+side*(j*cos1(sweep)*cos1(rise))+above*(cos1(sweep)*sin1(rise));};
  const float arm=.43f*q.span,hand=.57f*q.span*(1-.10f*fold);
  V joint=at(.50f*q.len,j*.62f*q.wide,.45f*q.deep);
  V wrist=joint+reach(.24f+.10f*fold,stroke)*(arm*(1-.24f*fold));
  V point=reach(-.10f-.95f*fold-.22f*q.point,late),tip=wrist+point*hand;
  const float twist=.42f*power*cos1(phase);
  V aft=ahead*(-cos1(twist))-above*sin1(twist);
  V over=norm(cross(aft,wrist-joint))*float(-j);if(dot(over,above)<0)over=over*-1.f;
  V outerOver=norm(cross(aft,point))*float(-j);if(dot(outerOver,above)<0)outerOver=outerOver*-1.f;
  // The same points on a folded wing: wrist at the breast, quills along the
  // flank toward the tail, inner feathers over the back.
  const float a=q.len,z=q.deep,gap=.018f+.05f*q.wide;
  V tuckRoot=flank(.50f*a,.45f*z,gap*.4f,j),tuckWrist=flank(.66f*a,-.02f*z,gap,j),tuckTip=at(-1.02f*a-.25f*q.tail,j*.40f*q.wide,.12f*z);
  V R=mix(tuckRoot,joint,s),W=mix(tuckWrist,wrist,s),E=mix(tuckTip,tip,s);
  V O=mix(side*float(j),over,s),P=mix(side*float(j),outerOver,s);
  // A soft shell carries the closed wing and slips away as it opens.
  const float shell=1-sm(.02f,.45f,open);
  if(shell>.02f){
   oval(at(-.10f*a,j*.80f*q.wide,.10f*z),{.86f*a,.30f*q.wide*shell,.60f*z*(.6f+.4f*shell)},covert,fine?9:7);
  }
  auto tone=[&](float u,int i,bool primary){
   // Along the whole wing, from the shoulder to the tip.
   if(look==Macaw)return primary?i&1?quill*1.1f:quill:i&1?rgb(0x2a78e0):rgb(0x1f66d4);
   if(look==Eagle)return i&1?quill*1.35f:quill;
   if(look==Kingfisher)return i&1?quill*1.18f:quill;
   if(look==SnowyOwl||look==BarnOwl)return i&1?quill*.86f:quill;
   if(look==Puffin&&!primary)return i&1?quill*1.4f:quill*1.2f;
   return i&1?quill*1.3f:quill;
  };
  const float load=1-.6f*lift;
  // Flight feathers of the arm, from the body outward.
  for(int i=0;i<inner;i++){
   const float u=(i+.5f)/inner;
   V lead=mix(joint,wrist,u),a1=lead+aft*(q.chord*.28f),b1=lead+aft*(q.chord*(1.02f-.10f*u))+side*(j*.03f*q.span*u);
   V a0=flank(mix(.05f,.40f,u)*a,mix(.62f,.34f,u)*z,gap,j),b0=flank(mix(-.62f,-.88f,u)*a,mix(.52f,.20f,u)*z,gap*1.4f,j);
   V from=mix(a0,a1,s),to=mix(b0,b1,s);
   V half=norm(cross(O,to-from))*mix(.16f*z,.66f*arm/inner,s);
   V c=tone(u,i,false);
   plume(from,to,half,O,c,look==Macaw?rgb(0xd8a13a):mix(under,c,.35f),fine);
  }
  // Fingers of the hand fan from the wrist to the leading edge.
  for(int i=0;i<outer;i++){
   const float u=(i+.5f)/outer,w=.10f+.90f*root(u)*(.55f+.45f*u);
   V dir=norm(aft*(1-w)+point*w);
   const float full=mix(mn(1,.55f+1.05f*u)*(1-.16f*sm(.78f,1,u)*(1-q.slot)),u,q.point);
   const float len=mix(q.chord*.80f,hand*.64f,full);
   V a1=wrist+point*(hand*.40f*u)+aft*(q.chord*.20f*(1-u));
   V b1=a1+dir*len+outerOver*(q.slot*.17f*hand*u*u*load);
   V a0=flank(mix(.40f,.20f,u)*a,mix(.20f,-.18f,u)*z,gap*1.2f,j);
   V b0=mix(at(-.86f*a,j*.52f*q.wide,.22f*z),tuckTip,u)-above*(.05f*z*u);
   V from=mix(a0,a1,s),to=mix(b0,b1,s);
   const float broad=mix(.58f,.36f,q.slot*u)*mix(1.15f,.85f,u)*q.chord*(near?fine?.27f:.38f:.60f)*(crowdLOD>1?1.5f:1);
   V half=norm(cross(P,to-from))*mix(.13f*z,broad,s);
   V c=tone(u,i,true);
   plume(from,to,half,P,c,look==Puffin?under:mix(under,c,.55f),fine);
  }
  if(open<.08f)continue;
  // Coverts: a cambered cloth from the leading edge over the quill roots.
  const int n=crowdLOD>1?2:near?6:4;
  V prior[3]={};
  for(int i=0;i<=n;i++){
   const float v=float(i)/n,elbow=.5f;
   const bool out=v>elbow;const float u=out?(v-elbow)/(1-elbow):v/elbow;
   V lead=out?mix(W,mix(W,E,.62f),u):mix(R,W,u),top=out?P:O;
   const float wide=q.chord*(out?mix(.44f,.10f,u):mix(.50f,.44f,u))*mix(.45f,1,s);
   V b=mix(norm(ahead*-1.f),aft,s);
   V row[3]={lead,lead+b*(wide*.34f)+top*(.085f*q.chord*(1-.6f*v)),lead+b*wide+top*(.022f*q.chord)};
   if(i)for(int c=0;c<2;c++){
    V tint=covert;
    if(look==Macaw)tint=c?out?rgb(0x2f8a4a):rgb(0xf4c22c):covert;
    else if(look==Eagle)tint=c?covert*1.18f:covert;
    else if(look==Kingfisher)tint=c?rgb(0x23b4ee):covert;
    else if(look==BarnOwl)tint=(i+c)&1?covert:mix(covert,rgb(0x8f8b8c),.35f);
    else if(look==SnowyOwl&&c&&i&1)tint=rgb(0xc4ccd6);
    else if(look==Hummingbird)tint=covert*(c?1.2f:1.f);
    V below=look==Macaw?rgb(0xd13a28):look==Puffin?rgb(0x9a9aa0):under;
    sheet(prior[c],row[c],row[c+1],top,tint,below);sheet(prior[c],row[c+1],prior[c+1],top,tint,below);
   }
   for(int c=0;c<3;c++)prior[c]=row[c];
  }
  if(near)rod(R,W,.030f*q.span*k,.020f*q.span*k,mix(covert,back,.5f),5);
  if(near)rod(W,mix(W,E,.45f),.020f*q.span*k,.007f*q.span*k,covert,5);
 }
 // Legs: planted, tucked under the tail in flight, reaching out to land.
 if(crowdLOD<2)for(int j=-1;j<=1;j+=2){
  V hip=at(-.12f*q.len,j*.46f*q.wide,-.62f*q.deep);
  auto step=footfall(phase,1,j,strideWeight,.21f);
  const float spread=mix(.40f,.62f,strideWeight)*q.wide;
  V stand=origin+frame.x*(.10f*q.len+(1-flying)*.30f*step.reach)+axisY*(j*spread)+frame.z*(.022f+.40f*step.lift);
  V trail=at(-.80f*q.len,j*.30f*q.wide,-.62f*q.deep),land=hip+frame.x*(q.leg*.55f)-frame.z*(q.leg*.95f);
  V toe=foldBody?at(-.45f*q.len,j*.5f*q.wide,-.9f*q.deep):mix(stand,mix(trail,land,pose.flare),s);
  V knee=mix(hip,toe,.45f)-ahead*(.10f*q.len*(1-.5f*s));
  const float r=look==Eagle||owl?.030f:.020f;
  if(near)oval(mix(hip,knee,.15f),{.16f*q.len,.27f*q.wide,.40f*q.deep},look==Eagle?back:belly,7);
  rod(mix(hip,knee,.5f),knee,(owl?.060f:.040f)*k,r*1.1f*k,owl?belly:look==Eagle?back:foot,5);
  rod(knee,toe,r*k*(owl?1.6f:1),r*k*.8f,foot,5);
  if(!near)continue;
  const float claw=mix(1,.45f,s*(1-pose.flare)),reach=(look==Eagle?.15f:owl?.12f:look==Hummingbird?.05f:.11f)*claw;
  V fx=mix(frame.x,ahead*-.9f,s*(1-pose.flare)),down=frame.z*(.018f+.05f*s);
  for(int i=-1;i<=2;i++){
   V way=i==2?fx*-.65f:fx*(1-.12f*i*i)+axisY*(.42f*i);
   V end=toe+way*reach-down*.6f;
   rod(toe,end,.018f*k*(r/.022f),.010f*k,foot,4);
   if(fine&&(look==Eagle||owl))rod(end,end+way*.035f-frame.z*.022f,.010f*k,0,ink,4);
   if(look==Puffin&&i>-1&&i<2)surface(toe,end,toe+(fx*(1-.12f*(i-1)*(i-1))+axisY*(.42f*(i-1)))*reach-down*.6f,foot);
  }
 }
}
}
