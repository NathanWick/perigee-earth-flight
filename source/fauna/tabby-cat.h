#pragma once
// Tabby cat. Lithe and round-faced, short in the muzzle, with soft paws and a
// tail that talks. Its helpers are named tabbycat…, so other cats can use the
// same paw and tail.
namespace beasts {
// A cat's paw: one soft mitten whose front is parted into four toes.
void tabbycatPaw(const Beast &b,const Leg &l,V fur,float size=1){
 const float r=l.r[4]*size*1.20f;
 struct Cut {float x,z,w,up,down,toes;};
 static constexpr Cut cuts[]={{-.98f,.62f,.40f,.40f,.42f,0},{-.62f,.70f,.78f,.66f,.66f,0},{.05f,.70f,.94f,.66f,.70f,0},{.62f,.58f,1.08f,.50f,.58f,.35f},
  {1.10f,.50f,1.08f,.44f,.50f,1},{1.46f,.44f,.92f,.36f,.42f,1},{1.66f,.40f,.62f,.22f,.28f,.8f}};
 const int sides=b.close?16:b.near?8:5;open(sides);
 for(int c=0;c<7;c++){
  if(c==1||c==3||(!b.close&&c==5))continue;
  const Cut &q=cuts[c];
  ring(pos(q.x*r,0,q.z*r),axisY,axisZ,q.w*r,q.up*r,q.down*r,{c/6.f,q.x,0,0,0,0});
  // Sixteen sides put a toe on every second corner of the upper half.
  if(b.close)for(int i=0;i<=sides;i++)if(i<=8){
   const float part=(i&1)?.10f:i==0||i==8?0.f:-.20f;
   sleeve.p[sleeve.n-1][i]=sleeve.p[sleeve.n-1][i]+axisZ*(r*part*q.toes)+axisX*(r*part*q.toes*1.1f-r*.012f*sq(float(i-4))*q.toes);
   sleeve.at[sleeve.n-1][i].y=part<0?q.toes:0;
  }
 }
 stitch([&](const Spot &s){return fur*((.80f+.20f*sm(-.8f,.1f,s.top))*(b.close?1-.20f*s.y:1));});
}
// The round haunch: a shallow swelling that rises out of the flank and runs
// down to the knee in the coat of the trunk. It leans a little with the step.
template<class Coat> void tabbycatHaunch(const Beast &b,Coat coat){
 if(b.far)return;
 const Leg &l=b.plan.hind;const int rings=b.close?7:5,sides=b.close?14:8;
 // From the hip joint: up, ahead, half length, and how far out it reaches.
 static constexpr float up[]={.055f,.010f,-.055f,-.115f,-.160f,-.195f},ahead[]={-.030f,-.026f,-.012f,.008f,.030f,.048f},
  size[]={.020f,.084f,.116f,.108f,.080f,.048f},out[]={.078f,.1155f,.1265f,.1215f,.1090f,.0950f},down[]={0,.045f,.110f,.170f,.215f,.250f};
 for(int j=-1;j<=1;j+=2){
  const float swing=.30f*foot(b.move,-1,j,l.z).reach*(1-b.rest);
  open(sides);
  for(int i=0;i<=rings;i++){
   const float t=.250f*i/rings,z=l.z+curve(up,down,6,t),x=l.x+curve(ahead,down,6,t),h=curve(size,down,6,t),y=.058f,w=curve(out,down,6,t)-y;
   ring(trunk(b,x,z)+axisX*(swing*sq(t/.250f))+axisY*(j*y),axisY,axisX,w,h,h,{t,0,0,0,0,0});
   for(int e=0;e<=sides;e++){Spot &q=sleeve.at[sleeve.n-1][e];q=onTrunk(b,Spot{0,x+h*q.top,j*y+w*q.side,z,0,0});}
  }
  stitch(coat);
 }
}
// A cat's tail. It leaves the back in one line, hangs in a shallow S as the cat
// walks, stands up with a hooked tip when it stops to look, streams behind in
// a gallop and lies round the body at rest.
template<class Paint> void tabbycatTail(const Beast &b,float len,float r0,float r1,float raised,Paint paint){
 const Station &s=b.plan.body[2];const float k=b.k;
 constexpr int most=14;V c[most];float r[most];
 const int n=b.close?most:b.near?10:6;const Move &m=b.move;
 const float time=T*1.15f+TAU*b.idle.seed,run=m.gallop,step=len/(n-1);
 c[0]=trunk(b,s.x+.01f,s.z+s.up-r0*1.25f);r[0]=r0*1.12f;
 for(int i=1;i<n;i++){
  const float u=float(i)/(n-1),v=(i-.5f)/(n-1);
  // Up like a question mark, down like a slack rope.
  const float high=.35f+1.15f*sm(0,.30f,v)-1.75f*sm(.62f,1.f,v)+.10f*sin1(time*.8f-3*v);
  const float low=-.10f-.62f*sm(0,.28f,v)+1.35f*sm(.35f,1.f,v)+.09f*m.wave(2,-.45f*v);
  const float fly=.22f-.30f*sm(.1f,.5f,v)+.35f*sm(.5f,1.f,v)+.20f*m.wave(1,-.4f*v);
  float a=mix(mix(low,high,raised),fly,run);
  float w=(.10f+.42f*sq(v))*sin1(time-2.4f*v)*(1-.6f*run)+.20f*m.wave(1,-.40f*v)*(.3f+v);
  if(b.rest>0){a=mix(a,-1.15f*sm(.45f,.0f,v),b.rest);w=mix(w,(b.idle.seed>.5f?1:-1)*2.75f*sm(.12f,.95f,v)+.10f*sin1(time)*sm(.8f,1,v),b.rest);}
  if(foldBody>0){a=mix(a,-.22f,foldBody);w=mix(w,.45f*v,foldBody);}
  c[i]=c[i-1]+(axisX*(-cos1(a)*cos1(w))+axisY*(sin1(w)*cos1(a))+axisZ*sin1(a))*step;
  if(!foldBody){const float under=dot(c[i]-origin,axisZ)/dot(axisZ,axisZ)-r1;if(under<0)c[i]=c[i]-axisZ*under;}
  r[i]=mix(r0,r1,sm(0,.45f,u))*root(mx(.10f,1-sq(sq(mx(0,u-.55f)/.45f))));
 }
 hose(c,r,n,paint,b.close?9:b.near?6:4);
}
// Two large eyes that look ahead: a clear dome with a slit pupil inside a dark
// almond rim, slightly higher at the outer corner. at is the middle of the left
// one on the skin, out the way it faces. The rim reaches under the fur, and a
// blink closes the almond.
void tabbycatEyes(const Beast &b,V at,V out,float r,V iris,V rim,float pupil){
 const float k=b.k,open=foldBody>0?.08f:mx(.07f,mn(b.idle.blink,1-.80f*sm(.75f,1,b.rest)*sm(.2f,.6f,sin1(T*.21f+TAU*b.idle.seed))));
 for(int j=-1;j<=1;j+=2){
  const V c=pos(at.x,j*at.y,at.z);
  if(b.far){oval(c,{r*.8f,r*.8f,r*.8f},anatomy::ink,5);continue;}
  const V o=norm(axisX*out.x+axisY*(j*out.y)+axisZ*out.z);
  V side=norm(axisY*float(j)-o*dot(axisY*float(j),o)),up=norm(axisZ-o*dot(axisZ,o));
  side=norm(side+up*.20f);up=norm(up-side*dot(up,side));
  const V light=norm(o*.5f+up*.75f);
  // A place on the dome: 1 is the edge of the almond.
  auto spot=[&](float y,float z,float lift){
   const float f=mn(1.4f,y*y+z*z);
   return c+side*(k*r*1.04f*y)+up*(k*r*(z>0?.98f:.90f)*z*open*(1-.20f*y*y))+o*(k*r*(.30f-.42f*f+lift));
  };
  const int n=b.close?16:10;
  Corner last[7]={};const Corner mid=bead(spot(0,0,.02f),sheen(light,rgb(0x0b0809)));
  for(int i=0;i<=n;i++){
   const float a=TAU*(i%n)/n,y=cos1(a),z=sin1(a);
   const V tone=iris*(z>0?1-.38f*z:1-.10f*z);
   const float py=pupil*y,pz=.74f*z;
   const Corner now[7]={bead(spot(py,pz,.02f),sheen(light,rgb(0x0b0809))),bead(spot(py,pz,.02f),sheen(light,tone*1.12f)),bead(spot(y*.88f,z*.88f,.0f),sheen(light,tone*.80f)),
    bead(spot(y*.88f,z*.88f,.0f),sheen(light,rgb(0x15100e))),bead(spot(y,z,.0f),sheen(light,rgb(0x15100e))),bead(spot(y*1.12f,z*1.14f,-.06f),sheen(light,rim)),bead(spot(y*1.12f,z*1.14f,-.60f),sheen(light,rim))};
   if(i){
    // Wind both sides the same way round.
    auto face=[&](const Corner &p,const Corner &q,const Corner &t){j>0?soft(p,q,t):soft(p,t,q);};
    face(mid,last[0],now[0]);
    for(int e=1;e<6;e+=e==1?2:1){
     face(last[e],last[e+1],now[e+1]);face(last[e],now[e+1],now[e]);
    }
   }
   for(int e=0;e<7;e++)last[e]=now[e];
  }
  // The same light in both eyes, high and to its left.
  auto glint=[&](float y,float z,float w,V col){
   const V m=spot(y,z,.07f);Corner prev={};const Corner heart=bead(m,sheen(light,col));
   for(int i=0;i<=6;i++){
    const float a=TAU*(i%6)/6;const Corner q=bead(m+side*(k*r*w*cos1(a))+up*(k*r*w*sin1(a)*open),sheen(light,col));
    if(i)j>0?soft(heart,prev,q):soft(heart,q,prev);prev=q;
   }
  };
  const float wet=sm(.25f,.45f,open);
  glint(.30f*j,.42f,.19f*wet,rgb(0xffffff));if(b.close)glint(-.34f*j,-.46f,.08f*wet,rgb(0xdfe9f4));
 }
}
// A cat's ear: a broad upright leaf on the corner of the skull, open to the
// front, with pale fluff at the foot of the hollow. base and tip are the left's.
void tabbycatEar(const Beast &b,V base,V tip,float w,V outer,V inner,V fluff){
 const float k=b.k;
 for(int j=-1;j<=1;j+=2){
  const float t=b.idle.twitch(j),back=.40f*b.move.gallop,h=tip.z-base.z;
  V p=pos(base.x,j*base.y,base.z),q=pos(tip.x-back*h-.18f*t*w,j*(tip.y+.35f*t*w),tip.z-.12f*t*w-.10f*back*h);
  V d=q-p;const float len=root(dot(d,d))/k;const V f=norm(d);
  if(b.far){rod(p,q,k*w*.8f,0,outer,3);continue;}
  V face=axisX*.80f+axisY*(j*.60f);face=norm(face-f*dot(face,f));const V side=cross(face,f);
  const int n=b.close?7:4;open(b.close?12:6);
  for(int i=0;i<=n;i++){
   const float u=float(i)/n,s=mx(.03f,(1.f-.52f*u)*root(mx(0,1-sq(sq(u)))))*w;
   // The rim comes forward and the middle lies back, like a cupped hand.
   ring(p+f*(k*len*u)-face*(k*.10f*w*sin1(PI*u)),side*k,face*k,s,s*.10f,s*mix(.55f,.30f,u),{u,0,0,0,0,0});
   for(int e=0;e<=sleeve.sides;e++){const float top=sleeve.at[sleeve.n-1][e].top;if(top>0)sleeve.p[sleeve.n-1][e]=sleeve.p[sleeve.n-1][e]-face*(k*s*.42f*top);}
  }
  stitch([&](const Spot &s){
   V c=mix(inner,fluff,.8f*edge(.40f,.05f,s.u));
   return mix(outer,c,edge(.20f,.55f,s.top)*edge(1.f,.88f,s.u));
  });
 }
}
void draw104(const Call &a){
 const bool kitten=a.self.young(),tom=a.self.male()&&!kitten;
 // Ahead, height, half width, and how far it reaches above and below.
 static constexpr Station adult[]={
  {-.488f,.527f,.026f,.030f,.036f},{-.468f,.526f,.057f,.058f,.076f},{-.425f,.519f,.092f,.092f,.118f},{-.310f,.508f,.121f,.114f,.166f},{-.160f,.498f,.110f,.115f,.140f},
  {.020f,.485f,.110f,.118f,.138f},{.180f,.480f,.119f,.133f,.166f},{.285f,.497f,.110f,.130f,.160f},
  {.365f,.548f,.093f,.115f,.135f},{.425f,.615f,.086f,.095f,.115f},{.465f,.675f,.080f,.080f,.090f}};
 // A kitten is short in the back, round in the belly and low on its legs.
 static constexpr Station little[]={
  {-.408f,.502f,.026f,.030f,.038f},{-.390f,.501f,.058f,.058f,.080f},{-.350f,.497f,.089f,.090f,.122f},{-.270f,.487f,.116f,.112f,.170f},{-.140f,.475f,.130f,.117f,.198f},
  {.020f,.468f,.130f,.120f,.192f},{.140f,.470f,.120f,.125f,.178f},{.235f,.490f,.108f,.122f,.155f},
  {.305f,.540f,.096f,.110f,.130f},{.350f,.598f,.090f,.095f,.110f},{.380f,.650f,.084f,.080f,.090f}};
 static constexpr Plan grown={adult,8,11,
  {-.300f,.050f,.525f,.205f,.225f,.145f,.42f,{.068f,.046f,.028f,.026f,.031f},1.22f},
  {.225f,.053f,.490f,.186f,.196f,.112f,.0f,{.052f,.038f,.030f,.029f,.033f},1.22f},
  Way::Paw,1.f,.05f,.17f,.95f,.05f};
 static constexpr Plan small={little,8,11,
  {-.245f,.055f,.500f,.195f,.215f,.135f,.40f,{.070f,.049f,.032f,.030f,.034f},1.20f},
  {.185f,.058f,.475f,.185f,.195f,.110f,.0f,{.054f,.041f,.034f,.033f,.036f},1.20f},
  Way::Paw,.9f,.05f,.19f,.95f,.05f};
 // Far off the legs are plain rods: thinner at the top, so none shows through.
 static constexpr Plan distant={adult,8,11,
  {-.300f,.045f,.525f,.205f,.225f,.145f,.42f,{.036f,.044f,.030f,.028f,.032f},1.50f},
  {.225f,.045f,.490f,.186f,.196f,.112f,.0f,{.034f,.039f,.032f,.030f,.033f},1.45f},
  Way::Paw,1.f,.05f,.17f,.95f,.05f};
 Beast b=begin(104,kitten?small:a.d/bonds::detail()>34||crowdLOD>1?distant:grown,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 const V ginger=rgb(0xd98b45),stripe=rgb(0x8a451c),cream=rgb(0xfbeeda),pink=rgb(0xe39a90),dark=rgb(0x4a2816);
 b.legSides=b.close?10:b.legSides;
 const float ink=b.near?1.f:b.far?.0f:.8f;
 // Broken rib stripes that lean back, and a dark line along the spine.
 auto coat=[&](const Spot &s){
  const float n=blot(s.x,s.y*.6f,s.z,.13f)-.5f,w=sin1(s.x*50+(s.z-.5f)*11+3.0f*n);
  float mark=edge(-.05f,.62f,w)*edge(-.62f,-.10f,s.top+.5f*n)*(.75f+.5f*n);
  mark=mx(mark,edge(.80f,.99f,s.top)*.85f)*edge(1.f,.90f,s.u);
  V c=mix(ginger,cream,.28f*edge(.35f,-.45f,s.top));
  c=mix(c,stripe,mx(.80f*ink*mark,b.far?.30f*edge(.0f,.9f,s.top):0.f));
  // Pale underneath, and a white bib up the front of the neck.
  const float front=edge(.58f,.80f,s.u);
  return mix(c,cream,edge(mix(-.62f,-.25f,front),mix(-.92f,-.70f,front),s.top));
 };
 hide(b,a.x,a.y,a.heading,a.id,coat);
 tabbycatHaunch(b,coat);
 legs(b,coat,[&](const Spot &s,int i,int){
  if(b.far)return mix(ginger,cream,.8f*edge(.75f,.86f,s.u));
  const float bar=edge(.15f,.80f,sin1(s.u*36+(i>0?1.f:2.2f)))*edge(.12f,.24f,s.u)*edge(.80f,.66f,s.u)*edge(-.95f,-.3f,s.top)*ink;
  V c=mix(mix(ginger,cream,.20f),stripe,.72f*bar);
  c=mix(c,cream,edge(.80f,.88f,s.u));
  if(s.u>.32f)return c;
  // The stripes of the flank run on over thigh and shoulder.
  Spot q=s;q.x+=(i>0?-.20f:.24f)*s.u;
  return mix(coat(onTrunk(b,q)),c,edge(.14f,.32f,s.u));
 },[&](int,int,const Leg &l){tabbycatPaw(b,l,cream);});
 const float calm=1-b.move.go;
 tabbycatTail(b,kitten?.50f:.72f,.034f,kitten?.026f:.031f,kitten?.5f+.5f*calm:.92f*calm,[&](const Spot &s){
  const float bar=edge(-.1f,.6f,sin1(s.u*46-1))*edge(-1.f,-.2f,s.top)*edge(.04f,.14f,s.u)*ink;
  return mix(ginger,stripe,mx(.78f*bar,.85f*edge(.88f,.95f,s.u)));
 });
 {
  // Toms carry broad cheeks. A kitten is nearly all brow and eyes.
  Head head(b);const float w=tom?1.05f:kitten?1.f:.98f,size=kitten?1.14f:1,whole=b.k;
  axisX=axisX*size;axisY=axisY*size;axisZ=axisZ*size;b.k*=size;
  const Station skull[]={{-.105f,.004f,.055f,.058f,.060f},{-.070f,.012f,.098f*w,.090f,.090f},{-.012f,.018f,.126f*w,.108f,.106f},{.042f,.014f,.131f*w,.105f,.110f},
   {.084f,.003f,.114f*w,.089f,.102f},{.112f,-.014f,.086f*w,.064f,.086f},{.134f,-.031f,.063f,.044f,.064f},{.154f,-.040f,.048f,.034f,.048f},{.166f,-.043f,.030f,.022f,.032f}};
  const float ex=.090f,ey=.057f,ez=.024f;
  shell(b,skull,9,[&](const Spot &s){
   const float y=ab(s.y),face=edge(-.02f,.06f,s.x);
   // The M on its brow, lines from the eye across the cheek, pale spectacles.
   // Placed where the corners of the skin are, so each line stays sharp.
   const float side=ab(s.side);
   const float brow=mx(edge(.22f,.05f,ab(side-.26f)),edge(.18f,.04f,ab(side-.71f)))*edge(.55f,.72f,s.top)*edge(.118f,.096f,s.x);
   const float cheek=mx(edge(.20f,.04f,ab(s.top)),edge(.20f,.04f,ab(s.top+.5f)))*edge(.70f,.85f,side)*edge(.085f,.055f,s.x);
   V c=mix(ginger,stripe,.78f*ink*mx(brow,cheek));
   const float ring=root(sq(s.x-ex)+sq(y-ey)+sq(s.z-ez));
   c=mix(c,cream,.40f*face*edge(.068f,.044f,ring));
   // White lips and chin, running up into the bib.
   c=mix(c,cream,edge(.112f,.136f,s.x)*edge(.020f,-.012f,s.z));
   return mix(c,cream,edge(-.034f,-.070f,s.z+.25f*mx(0,y-.05f)));
  },16,24);
  if(b.near){
   // Whisker pads, chin and the seam between them.
   for(int j=-1;j<=1;j+=2)oval(pos(.150f,j*.024f,-.055f),{.030f,.031f,.024f},cream,b.close?7:6);
   oval(pos(.140f,0,-.082f),{.026f,.026f,.017f},cream*.97f,6);
   if(b.close){
    line(b,{.179f,.0005f,-.040f},{.181f,.001f,-.058f},.0017f,dark);
    line(b,{.181f,.001f,-.058f},{.177f,.018f,-.066f},.0019f,dark);
    line(b,{.177f,.018f,-.066f},{.162f,.038f,-.064f},.0017f,dark);
   }
  }
  tabbycatEyes(b,{.121f,.054f,.021f},{.86f,.24f,.42f},kitten?.038f:.035f,kitten?rgb(0x86b7c9):rgb(0xa9c653),mix(dark,ginger,.15f),kitten?.48f:.34f);
  nose(b,.172f,-.030f,.0155f,.0112f,pink,.5f);
  whiskers(b,.164f,.042f,-.053f,.15f,rgb(0xfffaf0));
  tabbycatEar(b,{-.006f,.074f,.078f},{-.014f,.106f,.205f},.058f,mix(ginger,stripe,.22f),rgb(0xeba595),cream);
  b.k=whole;
 }
 sexed(b,-.415f,.440f,.45f,mix(ginger,cream,.5f));
}
}
