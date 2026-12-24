// Peacock and peahen. The cock drags a long train, and now and then stands
// still to raise it into a fan of eyes. The hen is brown, with a green neck.
// Stand is in avian.h. The frame is set, with its origin on the ground, or at
// the water line for a swimmer, and lengths are in units of the animal's size.
namespace avian::peacock {
const V royal=rgb(0x1546c8),teal=rgb(0x0f86b4),bronze=rgb(0x5c8a35),
 dusk=rgb(0x17323a),cream=rgb(0xe9dcbc),slate=rgb(0x39434a),rust=rgb(0xb2602c),
 brown=rgb(0x7d6549),umber=rgb(0x5d4a37),sheen=rgb(0x4d8a63),milk=rgb(0xf6efdd),shank=rgb(0x8d8071);
// Point the frame up by `pitch` and round by `yaw`, always from the body's own.
struct Aim{
 V x=axisX,y=axisY,z=axisZ;
 void to(float pitch,float yaw=0){
  const V ahead=x*cos1(yaw)+y*sin1(yaw);
  axisY=y*cos1(yaw)-x*sin1(yaw);
  axisX=ahead*cos1(pitch)+z*sin1(pitch);axisZ=z*cos1(pitch)-ahead*sin1(pitch);
 }
 ~Aim(){axisX=x;axisY=y;axisZ=z;}
};
// What the bird is doing. Each runs from 0 to 1.
struct Mood{float walk,eat,rest,show,preen;bool limp;};
// Rises at `a`, falls at `b`, and takes `w` over each.
float window(float a,float b,float w,float u){return sm(a,a+w,u)*sm(b,b-w,u);}
Mood moodOf(const Stand &s){
 const bool limp=foldBody>0;
 if(limp)return {0,0,1,0,0,true};
 const U who=encounter::identity(s.id);
 const float still=sm(.30f,.04f,strideWeight)*sm(.25f,.02f,feeding)*sm(.25f,.02f,s.rest);
 // A display lasts about 17 s in every 48. Each cock keeps his own time.
 float u=T/48+rand1(who^0x7ea1u);u-=fl(u);
 const float show=s.male?window(.50f,.90f,.08f,u)*still:0;
 float v=T/19+rand1(who^0x51d3u);v-=fl(v);
 return {strideWeight,feeding,s.rest,show,window(.30f,.52f,.05f,v)*still*(1-show),false};
}
// The train. Every feather starts on the rump. One sheet carries them all, so
// it can lie folded, rise and open without a seam.
struct Train{
 V root,back,up,side;float show,pitch,open,k,sway,phase;bool limp;
 V normal()const{return up*cos1(pitch)-back*sin1(pitch);}
 // r is the length along a feather, th from -1 to 1 across the fan.
 V at(float r,float th,float lift=0)const{
  // The feathers at the sides are shorter, so a folded train ends round.
  r=r*(1-.20f*(1-show)*th*th);
  // Standing feathers shiver, each a little behind the next.
  const float a=th*open+show*r*(.012f*sin1(T*31+th*23)+.030f*sin1(T*.9f));
  V p=root+(back*cos1(pitch)+up*sin1(pitch))*(r*cos1(a));
  p=p+side*(r*sin1(a)+(1-show)*(.085f*sin1(th*1.5f)*sm(0,.25f,r)+sway*r*r*sin1(phase-r*1.7f)));
  // The fan is a shallow dish. The folded train is a rounded thatch.
  p=p+normal()*(show*.10f*r*r+(1-show)*(.075f*cos1(th*1.45f)-.02f)+lift);
  // Its own weight makes it sag before it trails.
  p=p-up*((1-show)*.085f*sin1(PI*mn(1,r/1.3f)));
  const float low=dot(p-origin,up)/(k*k),floor=.035f+.03f*(1-ab(th))+lift;
  return !limp&&low<floor?p+up*(floor-low):p;
 }
};
void train(const Stand &s,const Train &t){
 const V over=t.normal(),mid=t.at(.6f,0);
 // Seen from behind, a fan is bare shafts and dull vanes.
 const bool front=completeRig||dot(over,(eye-modelTile)-mid)>0;
 const int n=crowdLOD>1?8:!s.fine?12:t.show>0?20:10;
 constexpr float rings[]={.03f,.26f,.52f,.78f,1.02f,1.24f};
 const int step=crowdLOD>1?5:1;
 const V tone[]={bronze,rgb(0x3f8a48),rgb(0x2c7d4d),rgb(0x34804a),rgb(0x5b8b3c)};
 for(int i=0;i<n;i++){
  const float a=2.f*i/n-1,b=2.f*(i+1)/n-1,m=(a+b)*.5f;
  for(int j=0;j<5;j+=step){
   const int e=j+step;
   V p=t.at(rings[j],a),q=t.at(rings[j],b),u=t.at(rings[e],a),v=t.at(rings[e],b);
   // A slow gleam runs outward over the barbs.
   const float gleam=1+.13f*t.show*sin1(T*2.1f+m*4-rings[j]*5);
   const V c=(step>1?tone[2]:tone[j])*gleam,dull=i&1?rgb(0x6f6a50):rgb(0x5c5944);
   // Light and dark halves turn over from feather to feather, like barbs.
   if(i&1){sheet(p,q,v,over,c,dull);sheet(p,v,u,over,c*.80f,dull*.92f);}
   else{sheet(p,q,u,over,c,dull);sheet(q,v,u,over,c*.80f,dull*.92f);}
  }
  // The longest feathers end in a fringe beyond the last eyes.
  if(crowdLOD<2)sheet(t.at(1.24f,a),t.at(1.24f,b),t.at(1.33f,m),over,rgb(0x8c9a45),rgb(0x7a7355));
 }
 if(shadowPass||!front||crowdLOD>1)return;
 // Rows of eyes, each row set between the last. Fewer show in a folded train.
 constexpr float row[]={.46f,.64f,.82f,1.00f,1.17f};
 constexpr int many[]={9,12,15,18,20},some[]={5,7,8,9,10};
 for(int j=0;j<5;j++){
  const int m=s.fine?many[j]:some[j];
  for(int i=0;i<m;i++){
   const float keep=i%3==1&&j?1:sm(.25f,.75f,t.show);
   const float size=(s.fine?.034f+.028f*row[j]:.082f)*keep;
   if(size<.012f)continue;
   const float th=((i+.5f)/m*2-1)*.97f,r=row[j]-(1-t.show)*.03f*(i%2);
   V at=t.at(r,th),out=t.at(r+.04f,th)-at;
   out=out*(1/mx(.0001f,root(dot(out,out))))*t.k;
   const V flat=norm(cross(over,out))*t.k;
   const float narrow=mix(.62f,.88f,t.show);
   const float gleam=1+.22f*t.show*sin1(T*2.6f+th*6-r*7);
   // A flat disc of n sides, nearer the eye by `lift`.
   auto disc=[&](float size,float shift,float lift,V c,int n){
    const V o=at+out*shift+over*lift;V first=o+out*size,p={};
    for(int e=1;e<n;e++){
     const float a=TAU*e/n;V q=o+out*(size*cos1(a))+flat*(size*narrow*sin1(a));
     if(e>1)surface(first,p,q,c);
     p=q;
    }
   };
   disc(size,0,.008f,rgb(0xd09a38)*gleam,s.near?6:4);
   if(!s.fine){disc(size*.55f,0,.016f,rgb(0x1c4fc0),4);continue;}
   disc(size*.70f,-size*.10f,.013f,rgb(0x19b0b4)*gleam,s.near?6:4);
   disc(size*.42f,-size*.20f,.018f,rgb(0x1b1c86),s.near?5:4);
  }
 }
}
bool draw(const Stand &s){
 const bool cock=s.male;const float k=s.k;
 const Mood m=moodOf(s);
 anatomy::Expression mood(s.id,s.type);
 const float b=cock?1:.92f,beat=s.phase*3.25f;
 const V up=axisZ,side=axisY,ahead=axisX;
 const float nod=m.limp?0:m.walk*sin1(beat*2);
 const float height=mix(.51f*b,.185f*b,m.rest)+.012f*nod+.005f*mood.breath;
 const V centre=origin+up*height+side*(.018f*m.walk*sin1(beat));
 const float lean=m.limp?0:mix(mix(.13f,-.30f,m.eat),.04f,m.rest)+.07f*m.show;
 Aim body;body.to(lean);
 const V fx=axisX,fz=axisZ;
 auto at=[&](float a,float c,float h){return centre+fx*(a*b)+side*(c*b)+fz*(h*b);};
 const V back=cock?bronze:brown,flank=cock?dusk:mix(brown,milk,.25f),belly=cock?rgb(0x1c2a2c):milk;
 const V neck=cock?royal:sheen;
 V skull;const float r=(cock?.092f:.090f)*b;
 float turn=0;
 {
  // Rump, belly, breast, neck and head are one skin along one curve.
  anatomy::Skin skin(s.fine);
  constexpr float along[]={-.37f,-.29f,-.17f,-.02f,.12f,.22f},
   wide[]={.02f,.085f,.145f,.172f,.166f,.142f},deep[]={.02f,.095f,.155f,.182f,.180f,.160f},rise[]={.05f,.035f,.015f,0,.005f,.025f};
  for(int i=0;i<6;i++)
   skin.section(at(along[i],0,rise[i]),wide[i]*b,deep[i]*b*(1+.02f*mood.breath),[&](float z,bool){
    if(i<4)return z>.45f?back:z>(cock?-.45f:-.15f)?flank:belly;
    return cock?z>.6f?teal:z>-.7f?royal:dusk:z>.3f?brown:z>-.3f?mix(brown,milk,.45f):milk;
   });
  // The neck is a chain of five. Each pose is a set of angles from level.
  constexpr float size[]={.115f,.125f,.125f,.115f,.085f},girth[]={.110f,.078f,.062f,.055f,.056f};
  constexpr float stand[]={.75f,1.30f,1.62f,1.52f,1.20f},peck[]={-.10f,-.50f,-.80f,-.95f,-.95f},
   sit[]={1.00f,1.75f,2.10f,1.45f,.80f},proud[]={1.05f,1.78f,1.80f,1.40f,.95f},
   groom[]={.95f,1.55f,1.25f,.10f,-.70f},limp[]={.05f,-.10f,-.12f,-.05f,0};
  encounter::Look look{};if(!m.limp)look=encounter::gaze(origin.x+modelTile.x,origin.y+modelTile.y,angleOf(ahead.y,ahead.x),s.id);
  const float which=sin1(T*.21f+mood.seed*TAU)>0?1:-1;
  const float gaze=m.limp?0:(headTurn*1.7f+look.angle*.8f)*(1-m.eat)*(1-m.preen)
   +m.preen*which*2.05f+m.show*.30f*sin1(T*.8f)+(1-m.walk)*(1-m.eat)*(1-m.rest)*.16f*sin1(T*.47f+mood.seed*9);
  // It pecks a few times, then holds its bill down.
  const float dab=m.eat*mx(0,sin1(T*7.5f))*sm(-.2f,.3f,sin1(T*1.3f));
  V p=at(.25f,0,.045f);
  for(int i=0;i<5;i++){
   float a=stand[i];
   a=mix(a,peck[i]+.24f*dab,m.eat);a=mix(a,sit[i],m.rest);a=mix(a,proud[i],m.show);a=mix(a,groom[i],m.preen);
   if(m.limp)a=limp[i];
   // The head waits for the body, then darts ahead of it, twice a stride.
   a-=nod*(i<2?.17f:i==2?.05f:-.10f);
   turn=gaze*(i+1)/5;
   body.to(a,turn);
   const V from=p;p=p+axisX*(size[i]*b*.5f);
   const float g=girth[i]*b*(cock?1:.94f);
   skin.section(p,g,g*1.06f,[&](float z,bool){
    if(cock)return z>.55f?mix(royal,teal,.6f):royal;
    if(i>3)return z>.2f?brown:milk;
    return i?z>.6f?mix(sheen,brown,.45f):sheen:z>.3f?mix(brown,sheen,.4f):mix(milk,sheen,.45f);
   });
   p=p+axisX*(size[i]*b*.5f);
   if(i==2)bonds::neckBand(from,p,k*.066f*b,k*.060f*b,k,.55f);
  }
  float dip=mix(mix(.02f,-1.15f,m.eat),-.05f,m.rest);dip=mix(dip,-1.25f,m.preen)+.06f*m.show;
  body.to(m.limp?-.15f:dip,turn);
  p=p-axisX*(.45f*r);
  constexpr float reach[]={0,.55f,.55f,.50f,.30f},round[]={.80f,1.02f,.98f,.70f,.36f};
  for(int i=0;i<5;i++){
   p=p+axisX*(reach[i]*r);
   if(i==1)skull=p;
   skin.section(p,r*round[i],r*round[i]*(i<3?1.03f:1),[&](float z,bool){
    if(cock)return z>.6f?teal:royal;
    return z>.35f?rgb(0x7a4e30):milk;
   });
  }
 }
 // The head frame is still set. Bill, eyes, crest and marks belong to it.
 auto on=[&](float a,float c,float h){return skull+axisX*(a*r)+axisY*(c*r)+axisZ*(h*r);};
 {
  const V horn=rgb(0xa39c8d);
  V base=on(1.05f,0,-.12f),bend=on(1.75f,0,-.16f),tip=on(2.12f,0,-.40f);
  rod(base,bend,.36f*r*k,.21f*r*k,horn,6);rod(bend,tip,.21f*r*k,.02f*r*k,horn*.8f,6);
  const float lids=m.limp?mood.blink:mood.blink*(1-.65f*m.rest);
  if(crowdLOD<2)for(int j=-1;j<=1;j+=2){
   if(s.fine&&cock){
    // Bare white skin over and under the eye, with a dark line between.
    oval(on(.42f,.74f*j,.60f),{.58f*r,.20f*r,.15f*r},milk,6);
    oval(on(.34f,.84f*j,-.36f),{.46f*r,.16f*r,.20f*r},milk,6);
    rod(on(1.15f,.42f*j,.02f),on(.45f,.95f*j,.12f),.06f*r*k,.10f*r*k,anatomy::ink,4);
   }
   // A chestnut line runs through the hen's eye.
   if(s.fine&&!cock)rod(on(.84f,.84f*j,.08f),on(-.28f,1.02f*j,.14f),.05f*r*k,.09f*r*k,rgb(0x7a4e30),4);
   anatomy::eye(on(.50f,.80f*j,.14f),j,.27f*r,rgb(0x4b2d1c),s.fine,lids,.76f,.80f);
  }
  // The crest is a fan of bare shafts, each with a small flag at its end.
  const int n=crowdLOD>1?0:s.near?7:s.fine?5:3;
  for(int i=0;i<n;i++){
   const float u=n>1?2.f*i/(n-1)-1:0,a=.22f+.62f*u-.12f*m.show+.02f*mood.breath,len=(cock?1.75f:1.35f)*(1-.10f*u*u);
   const V from=on(-.12f-.18f*u,0,.90f),dir=(axisZ*cos1(a)-axisX*sin1(a))*r;
   const V end=from+dir*len;
   rod(from,end,.045f*r*k,.035f*r*k,cock?rgb(0x20304a):umber,3);
   oval(end,{.21f*r,.10f*r,.25f*r},cock?rgb(0x18a0c8):i&1?sheen:rgb(0x7a4e30),4);
  }
 }
 body.to(lean);
 // Closed wings. The cock's are barred cream and black over chestnut quills.
 // In display they hang and quiver.
 for(int j=-1;j<=1;j+=2){
  const float hang=m.show*(.055f+.006f*sin1(T*27+j));
  if(crowdLOD>1){oval(at(-.06f,.14f*j,.04f),{.25f*b,.05f*b,.11f*b},cock?mix(cream,slate,.4f):umber,5);continue;}
  anatomy::Skin wing(false);
  constexpr float x[]={.185f,.13f,.065f,0,-.065f,-.13f,-.20f,-.30f},h[]={0,.075f,.108f,.120f,.115f,.098f,.070f,0};
  for(int i=0;i<8;i++){
   const float t=i/7.f;
   wing.section(at(x[i],j*(.128f+.030f*sin1(PI*mn(1,t*1.05f))-.045f*t),.045f+.02f*t-hang*(.4f+t)),h[i]*b*.42f,h[i]*b,[&](float z,bool){
    if(!cock)return z<-.4f?umber:i&1?brown*.90f:mix(brown,umber,.45f);
    return z<-.55f?rust:i&1?cream:slate;
   });
  }
  for(int i=0;i<(s.fine?3:2);i++){
   const V from=at(-.10f,j*(.160f-.006f*i),.01f-.030f*i-hang),to=at(-.43f+.03f*i,j*(.115f+.03f*m.show),.055f-.040f*i-hang*2.2f);
   plume(from,to,(fz*.040f+fx*.004f)*b,side*float(j),cock?i?rust:rust*1.12f:i?umber:umber*1.1f,cock?rust*.8f:umber,false);
  }
 }
 // Tail.
 if(cock){
  const float lie=(height-.02f)/1.30f;
  const float open=mix(.115f,1.80f,sm(.18f,1,m.show));
  const V root=at(mix(-.17f,-.25f,m.show),0,.115f);
  if(m.show>.02f&&crowdLOD<2)for(int i=0;i<7;i++){
   // The true tail is short and stiff, and props the train from behind.
   const float a=(i-3)*.36f*m.show,p=mix(-lie,1.54f,m.show);
   const V dir=(ahead*-cos1(p)+up*sin1(p))*cos1(a)+side*sin1(a);
   plume(at(-.27f,.012f*(i-3),.05f),at(-.27f,.012f*(i-3),.05f)+dir*.50f,(side*cos1(a)-up*sin1(a))*.075f,ahead,i&1?umber:brown,i&1?umber:brown,s.fine);
  }
  train(s,{root,ahead*-1.f,up,side,m.show,m.limp?-.05f:mix(-lie,1.54f,sm(0,.80f,m.show)),open,k,.05f*m.walk,beat,m.limp});
 }else{
  // The hen wags hers in short bursts.
  const float wag=m.limp?0:.09f*sin1(T*17)*sm(.90f,.98f,sin1(T*.55f+mood.seed*TAU))+.05f*m.walk*sin1(beat);
  const int n=crowdLOD>1?3:7;
  for(int i=0;i<n;i++){
   const float u=2.f*i/(n-1)-1,a=.20f*u+wag;
   const V from=at(-.24f,.055f*u,.07f-.03f*ab(u)),dir=fx*-cos1(a)+side*sin1(a)-fz*(.16f+.10f*ab(u));
   const V c=i&1?umber:brown*.92f;
   plume(from,from+dir*(.40f-.06f*u*u),side*(crowdLOD>1?.09f:.052f),fz,c,mix(c,milk,.25f),s.fine,0xcbb893);
  }
 }
 // Legs. The step matches the ground covered, so a planted foot stays put.
 if(crowdLOD>1)return true;
 for(int j=-1;j<=1;j+=2){
  auto step=footfall(s.phase,1,j,m.walk,.21f);
  const float splay=.085f+.02f*m.show;
  V toe=origin+ahead*(.03f+.99f*step.reach)+side*(j*mix(splay,.07f,m.walk))+up*(.022f+1.1f*step.lift);
  if(m.limp)toe=at(-.34f,.07f*j,-.13f);
  else if(s.d<32)toe=toe+up*((legSupport(toe.x,toe.y,origin.z,k*.14f)-origin.z)/mx(k*k,.0001f));
  const V hip=at(-.03f,.085f*j,-.09f),thigh=mix(hip,toe,.36f)+ahead*(.035f*(1-m.rest));
  const V ankle=mix(hip,toe,.56f)-ahead*(.075f+.30f*step.lift);
  const V down=cock?rgb(0xa98f68):mix(milk,brown,.25f);
  rod(hip,thigh,.078f*k*b,.040f*k*b,down,6);rod(thigh,ankle,.040f*k*b,.019f*k,down,5);
  rod(ankle,toe,.019f*k,.016f*k,shank,5);
  if(!s.fine)continue;
  // Toes droop while the foot is in the air.
  const float hang=mn(.6f,5*step.lift);
  for(int i=-1;i<=2;i++){
   const V way=i==2?ahead*-.055f:ahead*(.125f-.018f*i*i)+side*(.055f*i);
   rod(toe,toe+way-up*(.012f+.10f*hang*(i<2)),.015f*k,.007f*k,shank,4);
  }
  // Only the cock has a spur.
  if(cock&&s.near)rod(mix(ankle,toe,.55f),mix(ankle,toe,.55f)-ahead*.045f+up*.012f,.012f*k,0,shank,3);
 }
 return true;
}
}
