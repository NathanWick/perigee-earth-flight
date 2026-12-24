// Emperor penguin: a tall smooth torpedo on two short feet, with a glow of
// gold beside the neck. It waddles, bows, preens, slides onto its belly to
// rest, and rows with its flippers in the water.
// Stand is in avian.h. The frame is set, with its origin on the ground, or at
// the water line for a swimmer, and lengths are in units of the animal's size.
namespace avian::penguin {
const V slate=rgb(0x3d4856),edge=rgb(0x151a25),hood=rgb(0x141721),cream=rgb(0xfffaee),
 lemon=rgb(0xffe795),gold=rgb(0xffb428),web=rgb(0x35333d),beak=rgb(0x2c303c),stripe=rgb(0xff8b4d);
// The body from rump to neck: way along the spine, half width, half depth,
// and how far the belly pushes forward.
constexpr int trunk=10,rings=16;
constexpr float spine[trunk][4]={{.00f,.050f,.045f,-.03f},{.05f,.135f,.130f,-.01f},{.14f,.196f,.196f,.010f},
 {.27f,.229f,.236f,.022f},{.41f,.231f,.238f,.022f},{.54f,.211f,.214f,.014f},{.65f,.178f,.178f,.006f},
 {.74f,.144f,.145f,0},{.81f,.121f,.123f,0},{.87f,.113f,.115f,0}};
// From the neck over the skull to the face: step, half width, half height,
// and how far the head has turned from the line of the spine to its own.
constexpr float crown[rings-trunk][4]={{.060f,.117f,.119f,.16f},{.055f,.119f,.122f,.42f},{.050f,.118f,.118f,.72f},
 {.050f,.103f,.100f,.95f},{.042f,.066f,.066f,1},{.026f,.030f,.032f,1}};
// z is 1 down the back and -1 down the belly.
V coat(int ring,float z,V patch,bool near){
 // Close up the bib is laid over this with a smooth outline.
 if(near&&ring>=trunk-2)return z<0&&ring==trunk-2?mix(lemon,patch,.4f):hood;
 if(ring>trunk+1)return hood;
 if(ring==trunk+1)return z>0&&z<.5f?patch:hood;
 // The gold starts as a drop behind the cheek, narrows, and runs into the breast.
 if(ring==trunk)return ab(z)<.5f?patch:hood;
 if(ring==trunk-1)return z<-.8f||z>0?hood:patch;
 if(ring==trunk-2)return z>0?hood:z<-.8f?lemon:mix(patch,lemon,.25f);
 // A black line parts the grey back from the pale front.
 if(z>.5f)return slate;
 if(z>-.05f)return edge;
 return ring==trunk-3?mix(cream,lemon,.80f):ring==trunk-4?mix(cream,lemon,.32f):cream;
}
// The bib, from the breast up to the cheek: where it starts beside the throat
// and where it ends toward the nape, in degrees from the flank, and how much
// gold there is in the cream.
constexpr int bibs=7;
constexpr float bib[bibs][3]={{-90,-4,0},{-90,-3,.10f},{-90,-1,.30f},{-90,2,.62f},{-52,20,1},{-26,40,1.15f},{8,46,1.2f}};
struct Hoop{V middle,wide,deep;};
void lay(const Hoop *hoop,V patch){
 constexpr int across=5;
 for(int j=-1;j<=1;j+=2){
  Corner under[across+1]={};
  for(int i=0;i<bibs;i++){
   // It stands off the skin just enough to clear the corners below.
   const float *q=bib[i],g=q[2],lift=i?i<2?1.03f:i==3||i==4?1.11f:1.06f:1.002f;
   const V tone=g<.4f?mix(cream,lemon,g*2.5f):mix(lemon,patch,mn(1,(g-.4f)*1.8f));
   Corner row[across+1];
   for(int n=0;n<=across;n++){
    const float a=mix(q[0],q[1],float(n)/across)*(TAU/360);
    const V out=hoop[i].wide*(j*cos1(a))+hoop[i].deep*sin1(a);
    row[n]=bead(hoop[i].middle+out*lift,sheen(norm(out),tone));
    if(!i||!n)continue;
    if(j>0){soft(under[n-1],row[n],row[n-1]);soft(under[n-1],under[n],row[n]);}
    else{soft(under[n-1],row[n-1],row[n]);soft(under[n-1],row[n],under[n]);}
   }
   for(int n=0;n<=across;n++)under[n]=row[n];
  }
 }
}
// Set the frame from a level one: turn to the left, then lean up.
struct Frame{
 V x=axisX,y=axisY,z=axisZ;
 void to(float turn,float lean){
  const V f=x*cos1(turn)+y*sin1(turn);
  axisY=y*cos1(turn)-x*sin1(turn);
  axisX=f*cos1(lean)+z*sin1(lean);axisZ=z*cos1(lean)-f*sin1(lean);
 }
 void back(){axisX=x;axisY=y;axisZ=z;}
 ~Frame(){back();}
};
bool draw(const Stand &s){
 const float k=s.k;
 const anatomy::Expression mood(s.id,s.type);
 const bool limp=foldBody!=0,afloat=s.swimming&&!limp;
 const float rest=limp?0:s.rest,flat=limp||afloat?1:sm(.15f,.95f,rest);
 const float walk=limp||afloat?0:strideWeight*(1-flat),eat=feeding*(1-flat),still=limp||afloat?0:(1-walk)*(1-flat)*(1-eat);
 // Females wear a slightly paler patch.
 const V patch=s.male?gold:mix(gold,lemon,.28f);
 // Now and then one that stands idle preens a shoulder, or stretches up and
 // beats its flippers. Each has a clock of its own.
 float hour=T*(.041f+.012f*mood.seed)+mood.seed*7;const float side=int(hour)&1?1:-1;hour-=fl(hour);
 const float preen=still*sm(.30f,.34f,hour)*sm(.50f,.46f,hour),flap=still*sm(.76f,.79f,hour)*sm(.87f,.84f,hour);
 const float cycle=s.phase*3.25f,over=-cos1(cycle)*walk;
 const Frame ground;
 // Lean over the foot that stands, so the other can swing past it.
 const float roll=.125f*over+.014f*sin1(T*.8f+6*mood.seed)*still+(afloat?.07f*sin1(cycle*.5f):0);
 axisY=ground.y*cos1(roll)-ground.z*sin1(roll);axisZ=ground.z*cos1(roll)+ground.y*sin1(roll);
 Frame body;
 const float yaw=-.13f*sin1(cycle)*walk;
 const float nibble=eat*.07f*sin1(T*7.5f);
 const float lean=mix(1.53f-.05f*walk-.98f*eat+.04f*flap,limp?.03f:afloat?.07f+.03f*sin1(cycle):.10f,flat);
 // The hips stay over the feet. Lying down, the belly carries it.
 const V hips=pos(mix(-.01f-.15f*eat,-.30f,flat),0,mix(.205f+.014f*(1-cos1(2*cycle))*walk,afloat?-.075f+.012f*sin1(T*1.7f):.232f,flat));
 body.to(yaw,lean);
 const V up=axisX,left=axisY,dorsal=axisZ;
 auto at=[&](float a,float b,float c){return hips+up*(a-.14f)+left*b+dorsal*c;};
 V p,skull,snout,throat,nape;
 const auto glance=limp?encounter::Look{}:encounter::gaze(origin.x+modelTile.x,origin.y+modelTile.y,angleOf(ground.x.y,ground.x.x),s.id);
 const float look=limp?0:headTurn*2.2f+glance.angle*.8f+.22f*still*sin1(T*.43f+9*mood.seed);
 const float turn=mix(look*(1-eat),side*1.75f,preen),
  gaze=(limp?-.12f:.03f)-1.15f*eat+nibble-preen*(.75f+.10f*sin1(T*11))+.30f*flap-.08f*flat*rest,
  rears=afloat?.75f:limp?0:.35f*flat*(1-.6f*rest);
 {
  anatomy::Skin skin(s.fine);
  Hoop hoop[bibs];
  auto keep=[&](int i,const float *q){const int n=i-(trunk-5);if(n>=0&&n<bibs)hoop[n]={p,axisY*q[1],axisZ*q[2]};};
  for(int i=0;i<trunk;i++){
   // A colony is large. From a few steps away fewer rings give the same outline.
   if(!s.near&&(i==1||i==3||i==5)||crowdLOD>1&&i==8)continue;
   const float *q=spine[i],ribs=1+.018f*mood.breath*(q[2]>.17f);
   p=at(q[0],0,-q[3]);
   skin.section(p,q[1],q[2]*ribs,[&](float z,bool){return coat(i,z,patch,s.near);});
   if(i==trunk-3)throat=p;
   keep(i,q);
  }
  nape=p;
  for(int i=trunk;i<rings;i++){
   const float *q=crown[i-trunk],b=q[3];
   body.to(yaw+turn*mn(1,b*1.15f),mix(lean,gaze,b)+rears*4*b*(1-b));
   p=p+axisX*(q[0]*(1+.25f*flap*(i<trunk+2)));
   if(i==trunk+2)skull=p;
   keep(i,q);
   if(crowdLOD>1&&i==trunk+1||!s.near&&i==rings-2)continue;
   skin.section(p,q[1],q[2],[&](float z,bool){return coat(i,z,patch,s.near);});
  }
  snout=p;
  if(s.near)lay(hoop,patch);
 }
 // The frame of the head is still set.
 {
  const float to=yaw+turn;
  if(!crowdLOD)for(int j=-1;j<=1;j+=2)
   anatomy::eye(skull+axisX*.054f+axisY*(.082f*j)+axisZ*.026f,j,.029f,rgb(0x754a2c),s.near,mood.blink*(1-.55f*rest),.78f,.60f);
  anatomy::Skin skin(false);
  V b=snout-axisX*.03f;
  const int n=s.near?5:2;
  for(int i=0;i<=n;i++){
   const float u=float(i)/n;
   body.to(to,gaze-.04f-.34f*u*u);
   if(i)b=b+axisX*(.195f/n);
   const float r=.031f*(1-u*.93f);
   skin.section(b,r*.80f,r,[&](float z,bool){return z<0&&u>.25f&&u<.85f?stripe:beak;});
  }
 }
 body.to(yaw,lean);
 bonds::neckBand(throat,nape,k*.145f,k*.115f,k,.55f);
 // Flippers: stiff blades. They hang a little out from the side, swing for
 // balance, and in the water sweep up and down like wings.
 for(int j=-1;j<=1;j+=2){
  const float beat=sin1(cycle+T*(afloat?5.5f:0)),late=cos1(cycle+T*(afloat?5.5f:0));
  const float fling=flap*(.75f+.55f*sin1(T*17));
  const float out=limp?.75f:afloat?1.12f+.16f*late:.33f+.16f*walk+.10f*j*over+.03f*mood.breath*still+fling+.30f*flat+.22f*eat;
  const float lift=limp?-.15f:afloat?.62f*beat:.16f-.24f*j*sin1(cycle)*walk+.10f*eat;
  const float spread=afloat?1:sm(.5f,1.4f,out);
  V tip=at(.665f,j*.150f,.012f);
  const V away=left*(j*cos1(lift))+dorsal*sin1(lift);
  anatomy::Skin skin(false);
  constexpr float blade[6][3]={{0,.040f,.030f},{.12f,.068f,.034f},{.34f,.078f,.027f},{.62f,.068f,.020f},{.86f,.046f,.013f},{1,.012f,.005f}};
  float last=0;
  for(int i=0;i<6;i++){
   const float u=blade[i][0];
   if(!s.near&&(i==1||i==3||i==4))continue;
   // The end of the blade follows a little behind its root.
   const float open=out-(afloat?0:.16f*u*(1-flap)),drag=afloat?-.30f*u*late:0;
   const V d=norm(up*(-cos1(open))+away*sin1(open)+dorsal*drag);
   V n=norm(mix(away,dorsal+up*(afloat?-.45f*late:0),spread));
   n=norm(n-d*dot(n,d));
   axisX=d*k;axisZ=n*k;axisY=cross(n,d)*k;
   tip=tip+axisX*(.50f*(u-last));last=u;
   skin.section(tip,blade[i][1],blade[i][2],[&](float z,bool){return z>.5f&&u<.95f?mix(slate,edge,.2f):z<-.5f&&u>.2f&&u<.95f?cream:edge;});
  }
 }
 body.to(yaw,lean);
 // A short stiff tail, a prop behind the feet. It wags after a preen.
 {
  const float wag=still*.35f*sm(.50f,.52f,hour)*sm(.58f,.55f,hour)*sin1(T*19);
  const int n=crowdLOD>1?1:s.near?5:3;
  const V root=at(.055f,0,.085f);
  for(int i=0;i<n;i++){
   const float a=(n>1?(2.f*i/(n-1)-1)*.26f:0)+wag;
   const V way=(up*mix(-.62f,-1,flat)+dorsal*mix(.78f,.02f,flat))*cos1(a)+left*sin1(a);
   plume(root,root+way*.185f,left*(n>1?.040f:.08f),dorsal,i&1?edge:slate*.8f,edge,false);
  }
 }
 axisX=ground.x;axisY=ground.y;axisZ=ground.z;
 // Short legs, broad dark feet. They reach out behind when it lies down.
 if(crowdLOD<2)for(int j=-1;j<=1;j+=2){
  const Paw step=footfall(s.phase,1,j,walk,.21f);
  V toe=pos(.055f+.42f*step.reach,j*.105f,.034f+.62f*step.lift);
  if(!limp&&flat<.5f&&s.d<32)toe=toe+ground.z*((legSupport(toe.x,toe.y,origin.z,k*.14f)-origin.z)/mx(k,.001f));
  const V rear=at(-.06f,j*.085f,afloat?-.09f:-.10f);
  toe=mix(toe,rear,flat);
  // A foot in the air points down, and one that trails points back.
  const float dip=2.2f*step.lift*(1-flat);
  const V f=mix(ground.x-ground.z*dip,ground.x*-1.f-ground.z*.1f,flat),l=axisY*(flat>.5f?-1.f:1.f);
  rod(at(.10f,j*.095f,-.02f),toe+ground.z*.012f,.070f*k,.036f*k,edge,s.near?7:5);
  oval(toe+f*.035f,{.082f,.052f,.030f},web,s.near?7:5);
  if(!s.near)continue;
  V prior;
  for(int i=-1;i<=1;i++){
   const V tip=toe+f*(.158f-.018f*i*i)+l*(.062f*i)-ground.z*(.020f*(1-flat));
   rod(toe+f*.03f+l*(.024f*i),tip,.021f*k,.013f*k,web,5);
   if(s.fine)rod(tip,tip+f*.034f-ground.z*.008f,.011f*k,0,hood,4);
   if(i>-1)surface(toe+ground.z*.004f,prior,tip,web);
   prior=tip;
  }
 }
 return true;
}
}
