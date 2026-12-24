#pragma once
#include "komodo-dragon.h"
// American alligator. Broader and blacker than the crocodile: a round shovel of
// a snout that hides the lower teeth, rows of raised plates on a high back, and
// two keels on the tail that become one. The young are black with yellow bands.
namespace beasts {
void draw73(const Call &a){
 const float kit=1-sm(.10f,.34f,a.self.age),bull=a.self.male()?1-kit:0,heft=mix(mix(.92f,1.05f,bull),.84f,kit);
 const bool dead=foldBody>0,ridden=a.mounted||bonds::ridden();
 const float swim=a.swimming&&!dead&&!ridden?1:0,alive=dead?0:1,meal=bonds::active?sat(bonds::active[11]):feeding;
 Station body[]={
  {-.46f,.240f,.150f,.104f,.112f},{-.34f,.244f,.204f,.120f,.124f},{-.13f,.246f,.250f,.126f,.134f},{.11f,.246f,.254f,.126f,.134f},{.30f,.248f,.216f,.122f,.124f},
  {.44f,.252f,.184f,.108f,.116f},{.55f,.258f,.172f,.096f,.108f},{.64f,.262f,.148f,.080f,.088f}};
 Station end[]={{0,.240f,.150f,.104f,.112f},{.16f,.214f,.122f,.100f,.110f},{.38f,.140f,.086f,.092f,.100f},{.64f,.086f,.055f,.080f,.082f},{.86f,.062f,.033f,.063f,.060f},{1.04f,.043f,.019f,.043f,.041f},{1.17f,.014f,.005f,.012f,.012f}};
 for(Station &s:body){s.w*=heft;s.down*=mix(1,.93f,kit);}
 // Afloat the tail streams out behind, and the skull rides at the surface.
 for(Station &s:end){s.w*=heft;s.z=mix(s.z,.225f,.92f*swim);}
 Plan plan={body,5,8,
  {-.32f,.150f*heft,.215f,.140f,.128f,.070f,.10f,{.086f,.066f,.051f,.042f,.045f},1.02f,.105f,.32f},
  {.29f,.150f*heft,.215f,.130f,.118f,.060f,0,{.070f,.057f,.046f,.038f,.041f},1.0f,.110f,.32f},
  Way::Scurry,.1f,mix(.05f,-.03f,swim),.46f,.36f,.45f,.070f};
 Beast b=begin(73,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 if(swim>0&&!bonds::active){
  // Near the surface it floats with eyes, nostrils and back out of the water.
  const float under=freeSurface(a.x,a.y)-a.z-.315f*b.k;
  origin.z+=mx(0,under)*(1-sm(1.f,1.9f,under));
 }
 // Slow, it crawls with the belly just off the ground. Faster, it lifts itself
 // into the high walk with its feet under it. A rider's seat stays.
 const float go=b.move.go,seat=ridden?.3f:1,pace=b.move.speed/root(.215f*b.k),high=go*sm(.45f,1.1f,pace)*seat*(1-swim),low=(go*seat-high)*(1-swim);
 b.bob+=.030f*high-.078f*low;b.drop*=1-swim;
 for(int i=0;i<2;i++){Leg &l=i?plan.fore:plan.hind;l.splay+=.11f*b.rest-.055f*high+.055f*low+.13f*swim;if(dead)l.y=.225f;l.sprawl+=.14f*low-.16f*high;}
 const float own=TAU*b.idle.seed,k=b.k;
 // It throws its food back with quick snaps to one side and the other.
 const float beat=T*.55f+b.idle.seed,part=beat-fl(beat),snap=encounter::drinking?0:meal*alive*sm(0,.16f,part)*(1-sm(.30f,.72f,part))*(int(fl(beat))&1?1.f:-1.f);
 V color;const V shift=axisY*(bonds::collared(color)?0:.075f*snap+.030f*b.move.wave(1,.04f));
 const V slate=mix(rgb(0x41443e),rgb(0x2b2b25),kit),dark=mix(rgb(0x1f221f),rgb(0x181814),kit),flank=mix(rgb(0x64624f),rgb(0x34332a),kit),cream=mix(rgb(0xddd3b0),rgb(0xd8d0a8),kit),yellow=rgb(0xd6b440),ink=rgb(0x100f0e);
 const bool far=b.far;
 auto coat=[&](const Spot &s){
  const float n=blot(s.x,s.y,s.z,.08f,3);
  V c=mix(flank,slate,edge(-.35f,.45f,s.top));
  c=mix(c,dark,.60f*edge(.45f,.70f,n)*edge(-.5f,.1f,s.top)+.22f*edge(.5f,.9f,s.top));
  // Yellow cross bands: bright on the young, a trace on the grown.
  const float bar=far?.25f:edge(.35f,.80f,sin1(s.x*(s.u<0?26.f:21.f)+own+1.5f*n));
  c=mix(c,yellow,bar*mix(.05f,.88f,kit)*edge(1.f,.75f,s.u)*edge(1.15f,.55f,s.top)*edge(-1.f,-.4f,s.top));
  const float under=s.u<0?edge(-.45f,-.95f,s.top)*(1-.75f*edge(-.15f,-.6f,s.u)):edge(-.12f,-.55f,s.top);
  c=mix(c,cream,under);
  return mix(c,mix(mix(cream,flank,.25f),mix(slate,dark,.3f),edge(-.50f,-.12f,s.top)),edge(.84f,.98f,s.u));
 };
 const CrocodileSkin skin{b,coat,end,7,mix(.72f,.95f,swim),1.5f*(b.idle.seed-.5f),b.close?18:b.near?15:crowdLOD>1?3:far?5:9};
 {
  const KomodoSkin all{skin,shift,.62f};const bool close=b.close;b.close=false;
  hide(b,a.x,a.y,a.heading,a.id,Dye(&all,komodoSew));b.close=close;b.joint=b.joint+shift;
 }
 if(crowdLOD<2){
  Fans fans(4);const int m=skin.rows,rings=sleeve.n-1-m;const float keen=mix(1.f,.55f,kit);
  const V foot=mix(slate,dark,.62f),keel=mix(mix(slate,flank,.75f)*1.12f,dark,.35f*kit);
  if(b.near){
   // Keeled plates in rows across the back, the four in the middle highest.
   const int rows=b.close?13:9,cols=b.close?8:4;
   for(int r=0;r<rows;r++)for(int c=0;c<cols;c++){
    const float u=(r+.5f)/rows,y=(c-.5f*(cols-1))/(.5f*(cols-1)),out=y*mix(.84f,.66f,ab(2*u-1));
    const CrocodilePlace o=crocodileOn(m+rings*.70f*u,angleOf(root(1-out*out),out));
    const float size=k*mix(1,.80f,ab(2*u-1))*heft,tone=.88f+.24f*rand1(U(r*13+c*7+5));
    const bool band=kit>.5f&&sin1(21*mix(-.44f,.34f,u)+own)>.45f;
    crocodileScale(fans,o.p,o.n,o.along,k*.0290f*14/rows,size*.215f/cols*1.02f,k*keen*mix(.036f,.015f,ab(y)),k*.014f,(band?yellow*.75f:foot)*tone,(band?yellow:keel)*tone,true);
   }
   // Two pairs of large plates on the neck, and small ones behind the skull.
   static constexpr float N[][4]={{.775f,.20f,1.15f,1},{.835f,.20f,1.25f,1.1f},{.835f,.60f,.8f,.7f},{.920f,.16f,.6f,.6f},{.920f,.48f,.6f,.6f}};
   for(const auto &q:N)for(int j=-1;j<=1;j+=2){
    const CrocodilePlace o=crocodileOn(m+rings*q[0],angleOf(root(1-q[1]*q[1]),j*q[1]));
    crocodileScale(fans,o.p,o.n,o.along,k*.030f*q[2],k*.027f*q[2],k*keen*.034f*q[3],k*.014f,foot,keel,true);
   }
  }
  // Two keels run down the tail, then one with taller blades.
  const int crest=b.close?11:b.near?8:far?0:5;
  for(int i=0;i<2*crest;i++){
   const float v=(i+.5f)/(2*crest),size=k*11/crest;const bool twin=i<crest;
   for(int j=twin?-1:1;j<=1;j+=2){
    const CrocodilePlace o=crocodileOn(m*(1-.96f*v),PI*.5f+(twin?j*mix(.66f,.34f,2*v):0));
    const V up=norm(norm(axisZ)*(twin?1.2f:3.f)+o.n);
    crocodileScale(fans,o.p,up,o.along,size*.036f*mix(1,.62f,v),k*.013f,k*keen*(twin?mix(.030f,.056f,2*v):mix(.068f,.024f,2*v-1)),size*.026f,foot,keel);
   }
  }
 }
 auto limb=[&](const Spot &s,int,int j){
  V c=mix(slate,dark,.65f*edge(.45f,.75f,blot(s.x+s.z,s.y,s.z,.05f)));
  c=mix(c,yellow,.5f*kit*edge(.4f,.85f,sin1(s.u*30+own))*edge(.2f,.35f,s.u));
  return mix(c,cream,.35f*edge(-.3f,-.9f,s.side*j)*edge(.25f,.45f,s.u));
 };
 {
  const float rest=b.rest,floor=b.z;const Move walk=b.move;b.rest=0;if(b.close)b.legSides=6;
  if(swim>0){
   // Swimming, the legs trail along its sides. Hanging still, they dangle.
   Move &m=b.move;m.way=Way::Pace;m.gallop=m.trot=2;m.duty=1;m.cycle=.71f+.02f*sin1(T*1.7f+own);m.sweep=mix(.12f,.80f,go);b.brace=0;
   b.z=origin.z+k*(.10f*go-.03f+.012f*sin1(T*1.3f+own));
  }
  legs(b,[&](const Spot &s){return mix(mix(coat(s),slate*.95f,.55f),mix(cream,flank,.35f),edge(.185f,.135f,s.z));},limb,[&](int i,int j,const Leg &l){
   const V Y=axisY,X=axisX;const float t=j*(i>0?.40f:.46f)*(1-.6f*go*swim),c=cos1(t),s=sin1(t);
   axisX=X*c+Y*s;axisY=Y*c-X*s;
   if(crowdLOD<2)crocodileFoot(b,l.r[4]*1.14f,i>0?5:4,i>0?1.0f:.60f,i>0?.070f:.105f,i<0,mix(slate,dark,.5f),ink);
   axisX=X;axisY=Y;
  });
  b.rest=rest;b.move=walk;b.z=floor;
 }
 // Basking, it lies for minutes with its mouth wide open.
 const float bask=mx(b.rest*sm(-.7f,-.2f,sin1(T*.11f+own)),.6f*sm(.6f,.9f,sin1(T*.17f+own))*(1-go))*(1-b.eat)*(1-swim);
 const float gape=dead?.10f:.46f*bask+(encounter::drinking?.05f:.12f+.10f*sin1(5.1f*T+own)+.20f*ab(snap))*b.eat;
 b.headAngle-=.80f*gape*(1-b.eat)+.20f*ab(snap);b.headYaw+=.05f*b.move.wave(1,.10f)+.42f*snap;
 {
  Head head(b);
  const float big=mix(mix(1.02f,1.12f,bull),1.20f,kit);axisX=axisX*(big*(1-.18f*kit));axisY=axisY*big;axisZ=axisZ*big;b.k*=big;
  // Seen from above the snout is a U: as wide near the nostrils as at its root.
  static constexpr Station upper[]={{-.11f,.000f,.118f,.056f,.056f},{-.03f,.006f,.140f,.074f,.052f},{.05f,.004f,.138f,.070f,.044f},{.11f,-.006f,.123f,.052f,.036f},{.17f,-.014f,.112f,.040f,.036f},
   {.24f,-.019f,.107f,.034f,.031f},{.31f,-.021f,.108f,.032f,.034f},{.355f,-.021f,.102f,.034f,.030f},{.390f,-.021f,.084f,.035f,.027f},{.414f,-.022f,.056f,.028f,.021f},{.426f,-.024f,.024f,.014f,.012f}};
  static constexpr Station lower[]={{-.095f,-.050f,.114f,.022f,.050f},{.00f,-.050f,.126f,.028f,.050f},{.10f,-.048f,.110f,.026f,.040f},{.20f,-.046f,.095f,.016f,.031f},{.30f,-.045f,.090f,.014f,.027f},{.355f,-.044f,.078f,.013f,.023f},{.388f,-.043f,.054f,.011f,.017f},{.402f,-.042f,.024f,.007f,.009f}};
  const V mouth=rgb(0xe3ab92),lid=mix(slate,dark,.36f);
  shell(b,upper,11,[&](const Spot &s){
   const float n=blot(s.x,s.y,s.z,.035f,9);
   V c=mix(mix(slate,dark,.3f),dark,.6f*edge(.50f,.72f,n));
   c=mix(c,flank,.40f*edge(.20f,-.25f,s.top));c=mix(c,cream,.62f*edge(-.30f,-.62f,s.top)*edge(.75f,.45f,n));
   c=mix(c,yellow,.6f*kit*edge(.3f,.8f,sin1(s.x*48))*edge(.5f,-.1f,s.top));
   return mix(c,mouth,edge(-.80f,-.92f,s.top)*edge(-.02f,.03f,s.x));
  },16,14,.40f);
  if(b.near)for(int j=-1;j<=1;j+=2){
   // Raised sockets, and the nostrils on a low pad at the very front.
   oval(pos(.050f,j*.066f,.061f),{.084f,.043f,.037f},lid,8);
   oval(pos(.383f,j*.018f,.008f),{.034f,.026f,.016f},mix(slate,dark,.32f),6);
   oval(pos(.390f,j*.022f,.0215f),{.011f,.0065f,.0045f},ink,5);
  }
  crocodileEye(b,{.082f,.079f,b.near?.073f:.050f},.0285f*(1+.16f*kit),mix(rgb(0xa89a52),rgb(0xc0a74a),kit),lid,.36f);
  Fans fans(4);const V tooth=rgb(0xf1ead3),gum=rgb(0xcbbb95);
  // in is how far from the middle a tooth stands: 1 is the edge of the jaw.
  auto bite=[&](const Station *s,int n,float x,float in,float z,float dir,float size){
   for(int j=-1;j<=1;j+=2)crocodileScale(fans,pos(x,j*crocodileWide(s,n,x)*in,z),norm(axisZ*dir+axisY*(.15f*j)),axisX,b.k*.0070f*size,b.k*.0062f*size,b.k*.019f*size,b.k*.002f,gum,tooth);
  };
  static constexpr float size[]={.7f,.8f,.9f,1.15f,1.25f,1.f,.8f,.75f,.85f,1.1f,.95f,.8f};
  if(b.near)for(int i=0;i<12;i++)bite(upper,11,.125f+.0235f*i,.92f,-.044f,-1,size[i]);
  if(crowdLOD<2){
   const V o=origin,X=axisX,Z=axisZ;const float c=cos1(gape),s=sin1(gape);
   axisX=X*c-Z*s;axisZ=Z*c+X*s;origin=o+(X*-.03f+Z*-.03f)-(axisX*-.03f+axisZ*-.03f);
   Station jaw[8];for(int i=0;i<8;i++){jaw[i]=lower[i];if(i<4)jaw[i].down+=.005f*b.idle.breath+.005f*bull;}
   shell(b,jaw,8,[&](const Spot &s){
    V v=mix(cream,flank,.55f*edge(-.45f,.15f,s.top));
    v=mix(v,dark,.55f*edge(.52f,.68f,blot(s.x,s.y,s.z,.038f,5))*edge(-.75f,-.3f,s.top));
    return mix(v,mouth,edge(.80f,.94f,s.top));
   },11,11,.35f);
   if(b.near){
    // The tongue lies flat. The lower teeth stand inside the upper lip.
    oval(pos(.165f,0,-.034f),{.135f,.058f,.013f},mix(mouth,rgb(0xd98f83),.5f),7);
    static constexpr float at[]={.180f,.235f,.285f,.330f,.368f};
    for(int i=0;i<5;i++)bite(lower,8,at[i],.84f,-.036f,1,i==3?1.05f:.75f);
   }
   origin=o;axisX=X;axisZ=Z;
  }
  b.k/=big;
 }
}
}
