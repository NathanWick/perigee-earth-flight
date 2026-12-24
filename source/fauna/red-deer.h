#pragma once
// Red deer. A light, high-legged grazer. Stags carry antlers and a dark mane,
// fawns two rows of pale spots along the back and more over the flanks.
namespace beasts {
// The skin of trunk and neck as hide() has just drawn it, for anything that
// grows on it. t runs from the rump (0) to the skull (1).
struct RedDeerSkin {
 float at[12],X[12],Z[12],W[12],Up[12],Dn[12],cx[12],cy[12],cz[12];int n;float k,flat,lie;
 struct Place {V centre,side,up,along;float w,high,low,flat;};
 RedDeerSkin(const Beast &b):n(b.plan.all),k(b.k),flat(b.plan.flat),lie(b.rest){
  const Station *s=b.plan.body;const int w=b.plan.torso-1;
  float px=0,pz=0;V start=trunk(b,s[w].x,s[w].z);
  for(int i=0;i<n;i++){
   const float swell=1+(i<=w?.012f*b.idle.breath*(1-b.move.go):0);
   X[i]=s[i].x;Z[i]=s[i].z;W[i]=s[i].w*swell;Up[i]=s[i].up;Dn[i]=s[i].down*(1-.10f*encounter::fatigue);
   at[i]=i?at[i-1]+root(sq(X[i]-X[i-1])+sq(Z[i]-Z[i-1])):0;
   V c=trunk(b,X[i],Z[i]);
   if(i>w){
    const float f=float(i-w)/(n-1-w),a=b.bend*(.35f+.65f*f),dx=X[i]-X[i-1],dz=Z[i]-Z[i-1],e=.62f*b.yaw*f*f;
    px+=dx*cos1(a)+dz*sin1(a);pz+=dz*cos1(a)-dx*sin1(a);
    c=start+axisX*(px*cos1(e))+axisY*(px*sin1(e))+axisZ*pz;
   }
   const V o=c-origin;const float g=1/dot(axisZ,axisZ);
   cx[i]=dot(o,axisX)*g;cy[i]=dot(o,axisY)*g;cz[i]=dot(o,axisZ)*g;
  }
 }
 Place operator()(float t)const{
  const float full=at[n-1],e=full*.012f;t=sat(t)*full;
  auto mid=[&](float v){return pos(curve(cx,at,n,v),curve(cy,at,n,v),curve(cz,at,n,v));};
  Place p;p.centre=mid(t);p.along=norm(mid(mn(full,t+e))-mid(mx(0,t-e)));
  p.side=norm(axisY-p.along*dot(axisY,p.along));p.up=cross(p.along,p.side);
  const float neck=at[6];
  p.w=curve(W,at,n,t)*(1+.10f*lie*sm(neck,neck*.8f,t));p.high=curve(Up,at,n,t);p.low=curve(Dn,at,n,t);
  p.flat=flat*sm(full,neck,t);return p;
 }
 // A point on it. a turns from the left side (0) over the back (a quarter).
 V on(const Place &p,float a,V &normal)const{
  const float c=cos1(a),s=sin1(a),h=s>0?p.high:p.low;
  const float g=mix(1,1/mx(.62f,root(root(sq(sq(c))+sq(sq(s))))),p.flat);
  normal=norm(p.side*(c/p.w)+p.up*(s/h));
  return p.centre+p.side*(k*p.w*c*g)+p.up*(k*h*s*g);
 }
};
// One antler. len is the length of the beam in rig units. The beam runs back
// and out, then up, and turns in at the top. Brow and bay tines reach ahead
// over the face, the tray tine stands half way, the rest form the crown.
void redDeerAntler(const Beast &b,V burr,int j,int points,float len,V horn,V tip){
 static constexpr float U[]={0,.18f,.42f,.66f,.85f,1},A[]={0,-.110f,-.245f,-.295f,-.265f,-.215f},O[]={0,.110f,.275f,.380f,.400f,.375f},H[]={0,.085f,.225f,.405f,.560f,.690f};
 auto beam=[&](float u){return burr+(axisX*curve(A,U,6,u)+axisY*(j*curve(O,U,6,u))+axisZ*curve(H,U,6,u))*len;};
 const float thick=.011f+.0175f*len,k=b.k;
 auto width=[&](float u){return thick*(points<2?1-.9f*u:1-.45f*u);};
 auto stain=[&](float v){return mix(horn,tip,sm(.45f,1,v)*.95f);};
 // Pointed, and bent upward along its length.
 auto tine=[&](V p,V dir,V lift,float size,float r){
  dir=norm(dir);lift=norm(lift);
  if(b.far){rod(p,p+norm(dir+lift*.6f)*(size*k),k*r,k*r*.15f,mix(horn,tip,.5f),3);return;}
  const int n=b.close?5:3;V c[5];float w[5];c[0]=p;w[0]=r*1.12f;
  for(int i=1;i<n;i++){
   const float u=float(i)/(n-1),v=(i-.5f)/(n-1);
   c[i]=c[i-1]+norm(dir*(1-.75f*v)+lift*(1.05f*v))*(size*k/(n-1));w[i]=r*(1-.55f*u-.40f*u*u*u);
  }
  hose(c,w,n,[&](const Spot &s){return stain(s.u);},b.close?4:3);
 };
 const V X=axisX,Y=axisY*float(j),Z=axisZ;
 if(b.near)oval(burr+Z*.004f,V{1.55f,1.5f,.62f}*thick,horn*.82f,b.close?8:5);
 if(b.far){
  V p=burr;for(int i=1;i<=3;i++){V q=beam(i/3.f);rod(p,q,k*width((i-1)/3.f)*1.15f,k*width(i/3.f)*1.15f,horn,3);p=q;}
 }else{
  const int n=b.close?9:6;V c[9];float w[9];
  for(int i=0;i<n;i++){const float u=float(i)/(n-1);c[i]=beam(u);w[i]=width(u);}
  hose(c,w,n,[&](const Spot &s){
   // Rough and dark below, with pale rubbed ridges.
   const float ridge=.93f+.14f*(int(s.side*8+9)&1);
   return points<2?stain(s.u):horn*ridge;
  },b.close?6:4);
 }
 if(points<2)return;
 // How many there are below the crown.
 const bool bay=points>4,tray=points>2;
 tine(beam(.035f),X*.95f+Y*.30f+Z*.12f,Z*1.f+X*.15f,len*.36f,thick*.74f);
 if(bay)tine(beam(.15f),X*.85f+Y*.52f+Z*.25f,Z*1.f+X*.1f,len*.27f,thick*.62f);
 if(tray)tine(beam(.50f),X*.80f+Y*.34f+Z*.38f,Z*1.f-Y*.1f,len*.30f,thick*.64f);
 const int crown=points-1-bay-tray;
 // The points of the crown open like fingers around a cup.
 static constexpr float Fx[]={.05f,.85f,-.60f,.10f,.45f},Fy[]={-.12f,.10f,.25f,-.75f,.65f},Fz[]={1,.55f,.70f,.65f,.60f},At[]={.99f,.90f,.975f,.96f,.93f},Long[]={.24f,.25f,.21f,.20f,.19f};
 for(int i=0;i<crown;i++)tine(beam(At[i]),X*Fx[i]+Y*Fy[i]+Z*Fz[i],Z,len*Long[i],thick*(i?.50f:.56f));
}
void draw0(const Call &a){
 const bool stag=a.self.male()&&a.self.grown>.6f,fawn=a.self.young();
 Station body[]={
  // x, z, half width, up, down
  {-.615f,1.020f,.072f,.078f,.110f},{-.545f,1.045f,.138f,.128f,.190f},{-.38f,1.050f,.180f,.160f,.235f},{-.12f,1.020f,.180f,.168f,.240f},
  {.09f,1.000f,.188f,.190f,.265f},{.26f,1.002f,.172f,.207f,.285f},{.43f,1.035f,.128f,.188f,.235f},
  // neck
  {.550f,1.160f,.090f,.136f,.158f},{.665f,1.335f,.068f,.092f,.104f},{.755f,1.520f,.058f,.068f,.074f}};
 if(stag){
  body[5].w=.182f;body[5].down=.300f;body[6]={.44f,1.040f,.150f,.190f,.265f};
  body[7]={.570f,1.160f,.122f,.148f,.208f};body[8]={.690f,1.330f,.098f,.106f,.158f};body[9]={.785f,1.500f,.070f,.076f,.100f};
 }
 if(fawn){
  // Short in the body and neck, and light in the chest.
  for(int i=0;i<7;i++){body[i].x*=.93f;body[i].down*=.86f;body[i].w*=.93f;}
  body[5].up=.198f;body[6].up=.178f;
  body[7]={.510f,1.140f,.083f,.120f,.135f};body[8]={.605f,1.290f,.066f,.084f,.090f};body[9]={.680f,1.440f,.062f,.066f,.072f};
 }
 Plan plan={body,7,10,
  // joint x, y, z, three bones, lean, half widths, depth
  {-.405f,.110f,1.06f,.38f,.43f,.36f,.16f,{.106f,.064f,.038f,.0215f,.0265f},1.85f},
  {.29f,.104f,1.00f,.35f,.37f,.32f,.0f,{.092f,.050f,.035f,.0205f,.0265f},1.70f},
  Way::Hoof,.45f,stag?.36f:.42f,.345f,1.30f,.36f};
 if(fawn){plan.hind.x*=.93f;plan.fore.x*=.93f;plan.hind.r[0]*=.86f;plan.fore.r[0]*=.86f;}
 if(!foldBody&&resting>0){
  // Folded, the bones slope away under the body, so they show shorter. A
  // sprawl below zero keeps knees and elbows in against the flank.
  Leg &h=plan.hind,&f=plan.fore;const float r=resting;
  h.z+=.05f*r;h.upper-=.05f*r;h.middle-=.07f*r;h.cannon-=.08f*r;h.sprawl=-.34f*r;h.r[1]+=.012f*r;h.r[0]+=.012f*r;h.deep-=.25f*r;h.y-=.016f*r;
  f.z+=.05f*r;f.upper-=.10f*r;f.middle-=.07f*r;f.cannon-=.05f*r;f.sprawl=-.34f*r;
 }
 Beast b=begin(0,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 const V fur=rgb(fawn?0xa0683f:stag?0x925d3b:0x9b6640),back=rgb(0x6d452c),belly=rgb(0xd8c19c),mane=rgb(0x5f3f29),shin=rgb(0x86583a),black=rgb(0x231b1a),bone=rgb(0x5b4130);
 auto coat=[&](const Spot &s){
  V c=mix(fur,back,edge(.45f,1.f,s.top)*.75f);
  // A dark line down the back.
  c=mix(c,back*.72f,edge(.90f,1.f,s.top)*.55f);
  // Pale only between the legs, so thigh and shoulder run into the flank.
  c=mix(c,belly,edge(-.72f,-.98f,s.top)*edge(.66f,.5f,s.u)*.75f);
  // The pale rump a herd follows through the trees, with a darker border.
  const float rump=s.x-.05f*(1-sq(s.top));
  c=mix(c,back*.85f,edge(-.50f,-.545f,rump)*.6f);
  c=mix(c,belly,edge(-.545f,-.59f,rump)*edge(-1.f,-.7f,s.top));
  // Lighter low on the side, which evens out the shade over thigh and elbow.
  c=c*(1+.24f*edge(-.10f,-.60f,s.top)*edge(.66f,.56f,s.u));
  if(s.u>.56f){
   c=mix(c,belly,(stag?.0f:.50f)*edge(.62f,.75f,s.u)*edge(-.45f,-.95f,s.top));
   if(stag){
    const float shag=edge(.56f,.72f,s.u)*edge(.75f,-.1f,s.top);
    c=mix(c,mane*(.86f+.30f*blot(s.x*.5f,s.y*2.f,s.z*.4f,.05f)),shag*.92f);
   }
  }
  if(fawn&&!b.near)c=mix(c,belly,.22f*edge(-.1f,.3f,s.top)*edge(.62f,.55f,s.u));
  return c*(.94f+.12f*blot(s.x,s.y,s.z,.12f));
 };
 hide(b,a.x,a.y,a.heading,a.id,coat);
 // Reaching the grass, the shoulders sink between the blades. The legs stay
 // nearly straight.
 plan.fore.upper-=.55f*b.dip;plan.fore.middle-=.25f*b.dip;
 legs(b,coat,[&](const Spot &s,int i,int){
  V c=mix(fur,shin,edge(.35f,.75f,s.u));
  // Pale behind and inside, darker down the front of the shin.
  c=mix(c,belly,.50f*(1-.75f*b.rest)*edge(-.1f,-.9f,s.top)*edge(.9f,.6f,s.u)*edge(.25f,.5f,s.u));
  c=mix(c,back*.85f,.55f*edge(.35f,.95f,s.top)*edge(.45f,.7f,s.u));
  // The rump patch runs down the back of the thighs.
  if(i<0)c=mix(c,belly,.85f*(1-b.rest)*edge(-.45f,-.9f,s.top)*edge(.42f,.22f,s.u));
  // The tarsal brush below the hock.
  if(i<0)c=mix(c,belly,.45f*edge(.09f,.02f,ab(s.u-.74f))*edge(.2f,-.6f,s.top));
  return c;
 },[&](int,int,const Leg &l){
  hoof(b,l,true,black,back*.8f);
  if(b.close&&b.rest<.3f)for(int j=-1;j<=1;j+=2)rod(pos(-.018f,j*.013f,.078f),pos(-.040f,j*.015f,.056f),b.k*.0095f,b.k*.003f,black,4);
 });
 Tail t={.16f,-.55f,-.8f,.040f,.034f,.3f,.22f,3.1f};
 t.rise+=1.7f*b.move.gallop;
 tail(b,t,[&](const Spot &s){return mix(mix(fur,back,.35f*edge(.3f,1,s.top)),belly,edge(.25f,-.4f,s.top));});
 const bool shaggy=stag&&b.near;
 if(shaggy||fawn&&b.near){
  const RedDeerSkin skin(b);
  if(shaggy){
   // Long hair of throat and neck. It hangs down and trails back.
   const int rows=b.close?6:4,across=b.close?4:2;
   for(int i=0;i<rows;i++){
    const float f=(i+.5f)/rows;const auto p=skin(mix(.70f,.965f,f));
    for(int e=0;e<across;e++){
     const float v=e-(across-1)*.5f+(i&1?.22f:-.22f);
     V n;V root0=skin.on(p,-PI*.5f+v*.42f,n);
     const float sway=.10f*b.move.wave(2,-.4f*f)+.03f*sin1(1.3f*T+TAU*(b.idle.seed+f));
     const float len=mix(.26f,.17f,f)*(1-.12f*ab(v)),wide=b.close?.021f:.040f;
     V down=norm(axisZ*-1.f),d=norm(n*.40f-p.along),g=norm(down*.55f-p.along*.75f+norm(axisX)*sway);
     // Hair never grows inward.
     g=norm(g+n*mx(0,.24f-dot(g,n)));
     V c[4];float w[4]={wide*.7f,wide,wide*.72f,wide*.06f};c[0]=root0-n*(b.k*.010f);
     for(int q=1;q<4;q++)c[q]=c[q-1]+norm(d*(1-q/3.f)+g*(q/3.f))*(len*b.k/3);
     const V tone=mane*(.93f+.04f*((i*2+e*3)%4));
     hose(c,w,4,[&](const Spot &s){return tone*(1+.10f*s.u);},b.close?4:3,.60f,n);
    }
   }
  }else for(int j=-1;j<=1;j+=2)for(int row=0;row<4;row++)for(int i=0;i<9;i++){
   // Rows of spots, looser and smaller further down.
   const U h=hash(U(i*7+row*61+(j>0?401:0)+13));
   const float r1=rand1(h),r2=rand1(h^0x51u),r3=rand1(h^0xa7u);
   if(row>1&&r3<.16f)continue;
   const float u=.085f+(i+.5f*(row&1)+.35f*(r1-.5f)*(row?1:.4f))*.060f,up=(row==0?1.28f:row==1?.88f:row==2?.48f:.10f)+.15f*(r2-.5f)*(row?1:.3f);
   const auto p=skin(u);V n;const V c=skin.on(p,j>0?up:PI-up,n)+n*(b.k*.004f);
   const V x=norm(p.along-n*dot(p.along,n)),y=cross(n,x);
   const float size=b.k*(.0135f+.006f*r3-.0012f*row);const int sides=b.close?7:5;
   const U ink=sheen(n,belly*1.08f),rim=sheen(n,mix(belly,fur,.25f));
   const Corner m=bead(c,ink,n);Corner last={};
   for(int e=0;e<=sides;e++){
    const float g=TAU*(e%sides)/sides;Corner q=bead(c+x*(size*1.25f*cos1(g))+y*(size*sin1(g))-n*(b.k*.0015f),rim,n);
    if(e)soft(m,last,q);last=q;
   }
  }
 }
 {
  Head head(b);
  Station skull[]={{-.080f,-.008f,.042f,.046f,.058f},{-.015f,.012f,.075f,.068f,.084f},{.060f,.012f,.083f,.067f,.092f},{.140f,-.005f,.062f,.049f,.076f},{.230f,-.017f,.049f,.039f,.054f},{.300f,-.021f,.046f,.037f,.044f},{.337f,-.022f,.036f,.029f,.033f}};
  if(fawn)for(int i=0;i<7;i++){
   // A short face under a round brow.
   Station &s=skull[i];if(s.x>.06f)s.x=.06f+(s.x-.06f)*.80f;if(i<4){s.w*=1.06f;s.up*=1.14f;}
  }
  const float lip=skull[6].x;
  shell(b,skull,7,[&](const Spot &s){
   V c=mix(fur,back,edge(.3f,.95f,s.top)*edge(.24f,.02f,s.x)*.65f);
   c=mix(c,shin,.5f*edge(.12f,.24f,s.x)*edge(.0f,.7f,s.top));
   if(stag)c=mix(c,mane,.75f*edge(.05f,-.05f,s.x)*edge(.5f,-.2f,s.top));
   c=mix(c,belly,edge(-.35f,-.80f,s.top)*(stag?edge(.0f,.12f,s.x):1)*.9f);
   c=mix(c,belly,.45f*edge(.055f,.0f,ab(s.x-.085f))*edge(.5f,.0f,ab(s.top-.1f)));
   // Grey-brown round the nostrils over a pale lip.
   return mix(c,mix(fur,black,.55f),edge(lip-.075f,lip-.03f,s.x)*edge(-.45f,.05f,s.top));
  },14,13);
  eye(b,.088f,fawn?.074f:.072f,.024f,fawn?.030f:.026f,rgb(0x4e2b18),back,1.35f,.30f,.62f);
  nose(b,lip,-.014f,.028f,.021f,black);
  line(b,{lip+.004f,.010f,-.044f},{lip-.040f,.0455f,-.038f},.0032f,black);line(b,{lip-.040f,.0455f,-.038f},{lip-.105f,.0485f,-.034f},.0032f,mix(back,black,.6f));
  ear(b,{-.030f,.054f,.048f},fawn?V{-.075f,.225f,.150f}:V{-.080f,.220f,.125f},fawn?.055f:.050f,mix(fur,back,.25f),rgb(0xcfae90),0,.35f,.55f);
  if(a.self.horn>0)for(int j=-1;j<=1;j+=2)redDeerAntler(b,pos(-.004f,j*.040f,.070f),j,j<0?a.self.left:a.self.right,a.self.horn/mx(.05f,a.k),bone,rgb(0xdccbaa));
 }
 sexed(b,-.43f,.83f,.6f,fur);
}
}
