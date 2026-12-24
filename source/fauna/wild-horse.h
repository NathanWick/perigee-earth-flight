#pragma once
// Wild horse. A compact bay with high withers, round quarters, a crested neck,
// a deep jaw on a long face, and a mane and tail that follow the gait.
namespace beasts {
// The neck as hide() has just posed it, so hair can lie on its skin. Make it
// after hide(). t is the length along the body in rig units.
struct WildHorseNeck {
 float X[24],Y[24],Z[24],W[24],Up[24],Dn[24],at[24],from,full,k;int n;
 WildHorseNeck(const Beast &b){
  const Station *s=b.plan.body;const int w=b.plan.torso-1;n=b.plan.all;k=b.k;
  const float e=1/dot(axisZ,axisZ);float px=0,pz=0;V start={};
  for(int i=0;i<n;i++){
   V c;
   if(i<=w)c=start=trunk(b,s[i].x,s[i].z);
   else{
    const float f=float(i-w)/(n-1-w),a=b.bend*(.35f+.65f*f),dx=s[i].x-s[i-1].x,dz=s[i].z-s[i-1].z,y=.62f*b.yaw*f*f;
    px+=dx*cos1(a)+dz*sin1(a);pz+=dz*cos1(a)-dx*sin1(a);
    c=start+axisX*(px*cos1(y))+axisY*(px*sin1(y))+axisZ*pz;
   }
   const V o=c-origin;X[i]=dot(o,axisX)*e;Y[i]=dot(o,axisY)*e;Z[i]=dot(o,axisZ)*e;
   W[i]=s[i].w;Up[i]=s[i].up;Dn[i]=s[i].down;
   at[i]=i?at[i-1]+root(sq(s[i].x-s[i-1].x)+sq(s[i].z-s[i-1].z)):0;
  }
  from=at[w];full=at[n-1];
 }
 V mid(float t)const{return pos(curve(X,at,n,t),curve(Y,at,n,t),curve(Z,at,n,t));}
 // Hair rooted at t on the crest. turn is where round the neck it starts (0 on
 // top, more towards side j), hang how far down it this point is, lift how far
 // it stands off the skin. It slides along the neck as its weight asks.
 V hair(float t,int j,float turn,float hang,float lift)const{
  auto way=[&](float q){return norm(mid(mn(full,q+.02f))-mid(mx(0,q-.02f)));};
  const float slope=.80f*dot(way(t),axisZ)/k,across=root(mx(.1f,1-slope*slope));
  float q=t-hang*slope,spare=0;
  if(q>full){spare=q-full;q=full;}
  const V along=way(q),side=norm(axisY-along*dot(axisY,along)),up=cross(along,side);
  const float w=curve(W,at,n,q),u=curve(Up,at,n,q),d=curve(Dn,at,n,q);
  float a=turn+hang*across/(.5f*(w+u));
  if(a>1.75f){spare+=(a-1.75f)*.5f*(w+u);a=1.75f;}
  const float c=cos1(a);
  return mid(q)+side*(j*sin1(a)*(w+lift)*k)+up*(c*((c>0?u:d)+lift)*k)-axisZ*spare;
 }
};
// The mane is one sheet with a ragged edge, combed into locks, that falls on
// its right, and a thinner one that stays on the left.
void wildHorseMane(const Beast &b,float length,float stand,V dark,V light){
 const WildHorseNeck neck(b);const Move &m=b.move;
 const float a=neck.from-.10f,z=neck.full,beat=T*1.1f+TAU*b.idle.seed;
 for(int j=-1;j<=1;j+=2){
  if(b.far&&j>0)continue;
  const int rows=b.close?j<0?33:18:b.near?j<0?18:10:7,cols=b.close?j<0?5:3:b.near?3:2;
  static V g[40][7];static Corner q[2][7];
  // Locks of uneven width. part runs from 0 to 1 across one of them.
  auto comb=[&](int i){const float u=float(i)/rows;return (j<0?11:7)*u+.45f*sin1(u*19+j);};
  auto place=[&](int i,int e){
   const float u=float(i)/rows,v=float(e)/cols,part=comb(i)-fl(comb(i)),which=fl(comb(i));
   const float tooth=1-ab(2*part-1),odd=.5f+.5f*sin1(which*2.4f+j);
   // Over the withers it fans out while the neck is down, so it covers less.
   const float len=length*(1-.6f*b.eat*sm(.55f,0,u))*(j<0?1:.50f)*(.55f+.45f*sin1(PI*mn(1,.16f+.80f*u)))*mix(.66f+.16f*odd,.86f+.30f*odd,tooth);
   const float loose=v*v,flow=sin1(TAU*(m.cycle-fl(m.cycle))-3.2f*u-1.8f*v+.9f*odd);
   const float bounce=.030f*m.trot*(1-m.gallop)*m.wave(2,-.12f*u-.2f*v);
   const float puff=.019f+stand*(1-v)+.014f*tooth*sin1(PI*mn(1,v*.9f+.1f))+loose*(.008f+.018f*m.go+.050f*m.gallop*(1+.5f*flow)+ab(bounce)+.006f*sin1(beat-4*u));
   // Its root is in the skin, so nothing shows between it and the crest.
   V c=neck.hair(mix(a,z,u),j,-.32f+.10f*odd,len*v+.02f*v*(part-.5f),mix(-.014f,puff,sat(v*5)));
   return c+axisZ*(loose*len*((.06f+.24f*odd+.14f*flow)*m.gallop+2*bounce))-axisX*(loose*len*((.60f+.25f*flow)*m.gallop+.12f*m.trot));
  };
  for(int i=0;i<=rows;i++)for(int e=0;e<=cols;e++)g[i][e]=place(i,e);
  for(int i=0;i<=rows;i++){
   Corner *now=q[i&1],*old=q[!(i&1)];
   for(int e=0;e<=cols;e++){
    const V along=g[int(mn(rows,i+1))][e]-g[int(mx(0,i-1))][e],down=g[i][int(mn(cols,e+1))]-g[i][int(mx(0,e-1))];
    const V normal=norm(cross(down,along)*float(-j));
    const float part=comb(i)-fl(comb(i));
    now[e]=bead(g[i][e],sheen(normal,mix(dark,light,sat(.75f*(1-ab(2*part-1))+.25f*float(e)/cols))),normal);
    if(!i||!e)continue;
    // Both faces: the wind shows the inside.
    auto two=[&](const Corner &x,const Corner &y,const Corner &o){
     if(j<0)soft(x,y,o);else soft(x,o,y);
     if(b.close&&j<0&&e>4){if(j<0)soft(x,o,y);else soft(x,y,o);}
    };
    two(old[e-1],old[e],now[e-1]);two(old[e],now[e],now[e-1]);
   }
  }
 }
}
// A tail of long hair: several strands from one dock that part and close
// again, each a little later than the one before.
void wildHorseTail(const Beast &b,float length,float full,V dark,V light){
 const Station &s=b.plan.body[0];const Move &m=b.move;
 const V top=trunk(b,s.x+.55f*s.up,s.z+.55f*s.up);
 constexpr int most=9;V c[most];float r[most];
 const int n=b.close?most:b.near?7:4,strands=b.close||b.near?4:1;
 const float time=T*1.5f+TAU*b.idle.seed;
 for(int h=0;h<strands;h++){
  const float out=strands>1?float(h)/(strands-1)*2-1:0,late=.05f*(h*3%strands);
  const float len=length*(1-.22f*ab(out)-.04f*(h&1)),mid=1-ab(out);
  c[0]=top+axisY*(out*.018f);r[0]=.034f*full;
  for(int i=1;i<n;i++){
   const float u=float(i)/(n-1),v=(i-.5f)/(n-1);
   float a=mix(-.35f,-1.50f,sm(0,.34f,v))+.22f*m.trot*(1-m.gallop)*(1-.5f*v)+m.gallop*(1.02f-.30f*v+.10f*mid);
   a+=(.05f+.10f*m.gallop)*m.wave(2,-.45f*v-late)*v+.10f*(h&1?1:-1)*m.gallop*v;
   if(b.rest>0)a=mix(a,mx(-.9f,-1.1f*(1-v)),b.rest);
   if(foldBody>0)a=mix(a,-.25f,foldBody);
   const float w=(.06f+.09f*v)*sin1(time-2.2f*v-late*3)+.15f*m.wave(1,-.35f*v-late)*(.3f+v)+out*(.10f+.16f*m.gallop+.12f*b.rest)*(1-1.7f*v);
   c[i]=c[i-1]+(axisX*(-cos1(a)*cos1(w))+axisY*sin1(w)+axisZ*(sin1(a)*cos1(w)))*(len/(n-1));
   if(!foldBody){const float low=dot(c[i]-origin,axisZ)/dot(axisZ,axisZ)-.025f;if(low<0)c[i]=c[i]-axisZ*low;}
   r[i]=full*(strands>1?1:1.7f)*mix(.034f,.062f,sm(.05f,.5f,u))*(1-.93f*sq(sm(.45f,1,u)));
  }
  const V tone=mix(dark,light,.25f+.55f*(h&1));
  hose(c,r,n,[&](const Spot &q){return tone*(1.06f-.14f*q.u);},b.close?5:4,.9f);
 }
}
// One hoof: a sloping wall, wider at the ground, under a sloping pastern.
void wildHorseHoof(const Beast &b,const Leg &l,V horn,V skin){
 const float r=l.r[4];
 if(!b.near){rod(pos(-.2f*r,0,2.4f*r),pos(.5f*r,0,0),b.k*r*.95f,b.k*r*1.5f,horn,5);return;}
 open(b.close?8:6);
 ring(pos(-.05f*r,0,4.3f*r),axisY,axisX,r*.72f,r*.70f,r*.74f,{0,0,0,0,0,0});
 ring(pos(-.15f*r,0,3.2f*r),axisY,axisX,r*1.06f,r*.98f,r*1.35f,{.2f,0,0,0,0,0});
 ring(pos(.12f*r,0,1.90f*r),axisY,axisX,r*1.18f,r*1.20f,r*1.15f,{.6f,0,0,0,0,0});
 ring(pos(.42f*r,0,0),axisY,axisX,r*1.48f,r*1.62f,r*1.30f,{1,0,0,0,0,0});
 stitch([&](const Spot &s){return mix(skin,horn,edge(.35f,.6f,s.u))*(s.u>.9f?.85f:1);});
}
void draw7(const Call &a){
 const bool stallion=a.self.male()&&a.self.grown>.6f,foal=a.self.young();
 Station body[]={
  {-.67f,1.055f,.070f,.085f,.140f},{-.585f,1.060f,.168f,.155f,.215f},{-.41f,1.040f,.218f,.220f,.225f},{-.14f,1.000f,.208f,.232f,.200f},
  {.10f,.985f,.214f,.237f,.235f},{.30f,1.005f,.192f,.280f,.262f},{.45f,1.080f,.146f,.262f,.215f},
  {.590f,1.250f,.098f,.196f,.165f},{.735f,1.430f,.074f,.142f,.122f},{.855f,1.580f,.066f,.088f,.090f}};
 // A stallion's crest is thick, a mare's neck finer, a foal all legs.
 for(int i=0;i<10;i++){
  Station &s=body[i];
  if(stallion&&i>6){s.up*=1.10f;s.w*=1.10f;}
  if(!stallion&&!foal&&i>2&&i<6)s.down*=1.05f;
  if(foal){s.down*=i>6?.86f:.80f;s.w*=.86f;if(i>6)s.up*=.84f;}
 }
 const float slim=foal?1.06f:1,narrow=foal?.88f:1;
 const Plan plan={body,7,10,
  {-.43f,.108f*narrow,1.08f,.31f,.40f,.43f,.13f,{.116f,.074f,.043f*slim,.029f,.036f},1.85f},
  {.325f,.104f*narrow,1.03f,.30f,.385f,.38f,.0f,{.098f,.060f,.043f*slim,.028f,.036f},1.75f},
  Way::Hoof,.36f,.72f,.50f,1.32f,.30f};
 Beast b=begin(7,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 const V bay=foal?rgb(0xa8744a):rgb(0x98552c),back=foal?rgb(0x8a5a38):rgb(0x6d3a20),pale=rgb(0xc08a58),black=rgb(0x231c1c),hair=foal?rgb(0x4a3226):rgb(0x1d1718),shine=foal?rgb(0x7a5640):rgb(0x4a3833),white=rgb(0xf1e9dc);
 auto coat=[&](const Spot &s){
  V c=mix(bay,back,.75f*edge(.35f,1.f,s.top));
  c=mix(c,pale,.55f*edge(-.70f,-.98f,s.top)*edge(.72f,.55f,s.u));
  // Its lower side is as light as the limbs that come out of it.
  c=c*(1+.24f*edge(-.15f,-.6f,s.top)*edge(.30f,.12f,mn(ab(s.x+.43f),ab(s.x-.325f))));
  // Light catches the quarters and the shoulder.
  c=mix(c,pale,.30f*edge(.24f,.02f,root(sq(s.x+.42f)+sq(s.z-1.12f)))+.22f*edge(.20f,.02f,root(sq(s.x-.34f)+sq(s.z-1.04f))));
  if(s.u>.62f)c=mix(c,back,.35f*edge(.2f,.9f,s.top));
  return c*(.95f+.10f*blot(s.x,s.y,s.z,.14f));
 };
 hide(b,a.x,a.y,a.heading,a.id,coat);
 // Real legs from afar too: riders and herds are seen across a plain.
 const bool far=b.far;b.far=false;b.legSides=int(mn(7,b.legSides));
 legs(b,coat,[&](const Spot &s,int,int){
  // Black stockings to above the knee and the hock.
  const float n=.05f*(blot(s.x,s.y,s.z,.08f)-.5f);
  return mix(mix(coat(onTrunk(b,s)),bay,edge(.24f,.40f,s.u)),foal?mix(black,bay,.55f):black,edge(.46f,.64f,s.u+n));
 },[&](int,int,const Leg &l){wildHorseHoof(b,l,rgb(0x3d3632),foal?mix(black,bay,.5f):black);});
 b.far=far;
 wildHorseMane(b,foal?.11f:stallion?.50f:.43f,foal?.030f:.010f,hair,shine);
 wildHorseTail(b,foal?.42f:.94f,foal?.62f:1,hair,shine);
 {
  Head head(b);const float g=foal?1.05f:1,l=foal?.90f:1;
  const Station skull[]={
   {-.085f,-.012f,.044f,.048f,.066f},{-.025f,-.002f,.073f*g,.076f*g,.110f},{.060f*l,-.008f,.094f*g,.080f*g,.142f*(foal?.90f:1)},{.145f*l,-.014f,.088f*g,.072f*g,.130f*(foal?.90f:1)},
   {.235f*l,-.020f,.062f,.058f,.086f},{.335f*l,-.026f,.050f,.050f,.062f},{.425f*l,-.033f,.055f,.051f,.060f},{.475f*l,-.042f,.047f,.040f,.050f},{.500f*l,-.047f,.028f,.024f,.032f}};
  shell(b,skull,9,[&](const Spot &s){
   V c=mix(bay,back,.7f*edge(.3f,.95f,s.top));
   c=mix(c,pale,.25f*edge(.16f,.02f,root(sq(s.x-.07f)+sq(s.z+.06f))));
   // Dark soft muzzle, and a star that runs down the nose.
   c=mix(c,mix(black,rgb(0x6b5a55),.45f),edge(.30f,.44f,s.x/l));
   const float star=edge(.040f,.018f,ab(s.y)*(1+1.6f*sat((s.x-.13f)*8)))*edge(.3f,.6f,s.top)*edge(.055f,.085f,s.x)*edge(.34f,.24f,s.x);
   return mix(c,white,star)*(.96f+.08f*blot(s.x,s.y,s.z,.06f));
  },16,15);
  eye(b,.118f*l,.070f*g,.026f,foal?.030f:.028f,rgb(0x4a2816),back,1.35f,.26f,.66f);
  if(b.near)for(int j=-1;j<=1;j+=2)oval(pos(.468f*l,j*.036f,-.026f),{.017f,.012f,.014f},rgb(0x0e0a0b),7);
  line(b,{.492f*l,.020f,-.062f},{.395f*l,.052f,-.056f},.0038f,rgb(0x120d0e));
  ear(b,{-.022f,.046f,.060f},{-.070f,.066f,.205f},.042f,bay,mix(pale,black,.12f),0,.35f,.93f);
  // Behind the ears the mane begins.
  if(b.close&&!foal)for(int i=0;i<3;i++){
   const float c=cos1(b.headAngle),d=sin1(b.headAngle),run=b.move.gallop;
   const V rear=axisX*-c-axisZ*d,down=axisX*d-axisZ*c;
   lock(pos(-.030f-.028f*i,-.018f,.054f-.004f*i),axisY*-1.f+rear*(.5f+run),down*(1-.55f*run)+rear*(.45f+.9f*run)-axisY*.10f,.21f+.05f*i,.032f,mix(hair,shine,.25f+.35f*(i&1)),3);
  }
  // The forelock falls between the eyes, whichever way the head hangs.
  if(b.near){
   const V fall=norm(axisX*.9f-axisZ*.42f);const int locks=b.close?4:3;
   for(int i=0;i<locks;i++){
    const float y=(float(i)/(locks-1)-.5f)*2,swing=.10f*b.move.wave(2,-.2f-.05f*i)*b.move.trot;
    lock(pos(-.035f+.010f*(i&1),y*.022f,.066f),axisX*(.9f-.7f*b.move.gallop)+axisZ*.55f+axisY*(y*.35f+swing),fall+axisY*((y*.22f+swing)/b.k),foal?.09f:.20f-.03f*ab(y),.020f,mix(hair,shine,.3f+.4f*(i&1)),3);
   }
  }
 }
 sexed(b,-.42f,.85f,.6f,mix(bay,black,.5f));
}
}
