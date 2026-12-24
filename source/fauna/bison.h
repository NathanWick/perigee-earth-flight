#pragma once
// American bison. A high hump over the shoulders, a heavy head carried low,
// dark wool in front and a short light coat over slim hindquarters.
namespace beasts {
// A short pointed tuft of wool with four sides, much cheaper than lock().
void bisonTuft(V root0,V dir,V fall,float len,float r,V col){
 const float k=root(dot(axisZ,axisZ));const V d=norm(dir),g=norm(fall);
 const V m=root0+norm(d+g*.5f)*(len*.45f*k),e=m+norm(d*.25f+g)*(len*.55f*k),l=norm(e-root0);
 V side=cross(d,g);if(dot(side,side)<1e-4f)side=cross(axisZ,l);if(dot(side,side)<1e-8f)side=axisY;side=norm(side);
 const V top=cross(l,side);
 Corner row[2][5];
 for(int n=0;n<2;n++)for(int i=0;i<=4;i++){
  const float a=TAU*(i%4)/4;const V o=side*cos1(a)+top*(sin1(a)*.55f),out=norm(o);
  row[n][i]=bead((n?m:root0)+o*(k*r*(n?1:.8f)),sheen(out,col*(n?1.f:.94f)),out);
 }
 const Corner tip=bead(e,sheen(norm(l+top),col*.88f),norm(l+top));
 for(int i=0;i<4;i++){
  soft(row[0][i],row[0][i+1],row[1][i]);soft(row[0][i+1],row[1][i+1],row[1][i]);soft(row[1][i],row[1][i+1],tip);
 }
}
// A point on the skin of the trunk: angle 0 is the left, a quarter turn the top.
V bisonSkin(const Beast &b,float x,float a,V &out){
 const Station *q=b.plan.body;const int n=b.plan.torso;float at[24],z[24],w[24],u[24],d[24];
 for(int i=0;i<n;i++){at[i]=q[i].x;z[i]=q[i].z;w[i]=q[i].w;u[i]=q[i].up;d[i]=q[i].down;}
 const float s=sin1(a),c=cos1(a),W=curve(w,at,n,x),H=s>0?curve(u,at,n,x):curve(d,at,n,x);
 out=norm(axisY*(c*H)+axisZ*(s*W));
 return trunk(b,x,curve(z,at,n,x))+axisY*(c*W)+axisZ*(s*H);
}
void draw2(const Call &a){
 const bool calf=a.self.young(),bull=a.self.male()&&!calf;
 // How much of the grown shape it has: hump, wool and beard.
 const float g=calf?0:bull?1:.72f;
 Station body[]={
  // x, z, half width, up, down
  {-.68f,.83f,.065f,.080f,.120f},{-.60f,.83f,.135f,.150f,.200f},{-.42f,.82f,.180f,.205f,.235f},{-.16f,.81f,.210f,.235f,.270f},
  {.08f,.80f,.242f,.365f,.310f},{.27f,.79f,.248f,.530f,.340f},{.43f,.78f,.215f,.445f,.330f},
  // neck
  {.60f,.77f,.172f,.265f,.265f},{.74f,.75f,.135f,.165f,.180f}};
 if(!bull){
  const float up=calf?.60f:.90f,low=calf?.72f:.93f,wide=calf?.80f:.92f;
  for(int i=0;i<9;i++){
   const float f=sm(-.16f,.25f,body[i].x);
   body[i].up*=mix(calf?.93f:.98f,up,f);body[i].down*=mix(calf?.85f:1,low,f);body[i].w*=wide;
  }
  if(calf){body[5].up*=.94f;body[7].z+=.045f;body[8].z+=.12f;body[8].x+=.02f;body[7].w*=1.08f;body[8].w*=1.05f;}
 }
 // With its head down the front of the neck lies flatter.
 const float low=bonds::active?sat(bonds::active[11]):feeding;
 body[5].up*=1-.04f*low;body[6].up*=1-.07f*low;body[7].up*=1-.34f*low;body[8].up*=1-.15f*low;
 const Plan plan={body,7,9,
  // joint x, y, z, three bones, lean, half widths, depth
  {-.44f,.086f,.84f,.31f,.33f,.28f,.17f,{.100f,.066f,.040f,.027f,.036f},1.75f},
  {.28f,calf?.095f:.120f,.76f,.27f,.28f,.23f,.0f,{calf?.092f:.125f,calf?.060f:.100f,calf?.038f:.046f,.030f,.038f},1.55f},
  Way::Hoof,.40f,calf?.60f:.82f,calf?.40f:.50f,1.30f};
 Beast b=begin(2,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 if(b.close)b.legSides=8;
 const V rear=calf?rgb(0x9a6340):rgb(0x7c573b),dark=calf?rgb(0x8f5735):rgb(0x3b261b),cape=calf?rgb(0xa1673f):rgb(0x65422a),
  belly=calf?rgb(0xc09468):rgb(0x5b3b26),black=rgb(0x1d1717);
 auto coat=[&](const Spot &s){
  const float n=blot(s.x,s.y,s.z,.09f);
  // The wool ends in a ragged line behind the shoulder.
  const float line=.02f+.10f*(s.z-.8f)*-1+.10f*(n-.5f),wool=edge(line-.09f,line+.05f,s.x);
  V hair=mix(rear,rear*1.14f,edge(.1f,.8f,s.top));
  hair=mix(hair,belly,.8f*edge(-.35f,-.85f,s.top));
  V fleece=mix(dark,cape,edge(-.15f,.75f,s.top)*edge(.62f,.35f,s.x));
  return mix(hair*(.94f+.12f*n),fleece*(.80f+.40f*n),wool);
 };
 hide(b,a.x,a.y,a.heading,a.id,coat);
 legs(b,coat,[&](const Spot &s,int i,int){
  if(i>0)return dark*(.88f+.24f*blot(s.x,s.y,s.z,.06f));
  return mix(rear,dark,edge(.25f,.68f,s.u)*.9f);
 },[&](int,int,const Leg &l){hoof(b,l,true,black,dark);});
 // The wool ends in loose locks behind the shoulder and under the chest.
 if(b.near&&!calf){
  const int each=b.close?7:5;
  for(int j=-1;j<=1;j+=2)for(int i=0;i<each;i++){
   const float v=(i+.35f)/each,q=mix(1.05f,-.85f,v),x=.045f+.05f*(i&1)+.10f*v;
   V out;const V p=bisonSkin(b,x,j>0?q:PI-q,out);
   const float h=.80f+(sin1(q)>0?.40f:.31f)*sin1(q);
   bisonTuft(p-out*(.022f*b.k),axisX*(-.8f/b.k)-axisZ*(.5f/b.k)+out*.15f,axisZ*-1.f-axisX*.45f,.17f,.060f,mix(dark,cape,edge(-.15f,.75f,sin1(q)))*(.80f+.40f*blot(x,j*.2f,h,.09f)));
  }
 }
 // Chaps: long hair that hangs from the forearm.
 if(b.near&&!calf&&b.rest<.3f&&foldBody<=0)for(int j=-1;j<=1;j+=2){
  const Leg &l=plan.fore;const float k=b.k;const Foot f=foot(b.move,1,j,l.z);
  const V hip=trunk(b,l.x,l.z)+axisY*(j*l.y),sole=pos(l.x+f.reach,j*l.y*(1-.34f*mx(b.move.trot,b.move.gallop)),.02f+f.lift);
  const V bone=norm(norm(norm(hip-sole)*.45f+axisZ*(.55f/k))+axisX*(f.fold*1.25f/k)),hock=sole+bone*(l.cannon*k);
  const V elbow=bendAt(hip,hock,l.upper*k,l.middle*k,axisX*-1.f),down=norm(hock-elbow);
  const int n=b.close?7:5;
  for(int i=0;i<n;i++){
   const float t=TAU*i/n;const V out=norm(axisX)*cos1(t)+norm(axisY)*sin1(t);
   bisonTuft(mix(elbow,hock,.10f+.26f*(i&1))+out*((.070f-.022f*(i&1))*k),out*.25f+down,down*.6f-axisZ*(.4f/k)-out*.1f,.17f*g+.03f,.056f,dark*(.92f+.16f*(i&1)));
  }
 }
 Tail t={.40f,-1.05f,-.35f,.030f,.017f,.7f,.20f,2.2f};
 t.rise+=1.6f*b.move.gallop; // Raised when it runs.
 const V end=tail(b,t,[&](const Spot &s){return mix(rear,dark,edge(.3f,.8f,s.u));});
 if(!b.far){
  const V d=axisZ*-1.f-axisX*(.25f+.8f*b.move.gallop);
  for(int i=-1;i<=1;i++)bisonTuft(end+axisZ*.03f,d+axisY*(.12f*i),d,.17f-.03f*ab(float(i)),.028f,calf?dark:black);
 }
 {
  Head head(b);
  // A broad short skull under a cap of wool, with a wide wet muzzle.
  Station skull[]={{-.12f,.0f,.095f,.110f,.115f},{-.03f,.020f,.158f,.165f,.150f},{.07f,.020f,.166f,.158f,.165f},{.17f,.0f,.136f,.108f,.146f},{.27f,-.015f,.103f,.076f,.108f},{.36f,-.020f,.088f,.062f,.080f},{.42f,-.022f,.082f,.056f,.064f},{.45f,-.022f,.060f,.040f,.046f}};
  // A calf has no wool yet, and a short muzzle.
  if(calf)for(Station &s:skull){if(s.x>.17f)s.x=.17f+(s.x-.17f)*.76f;s.up*=mix(.74f,1,sm(.1f,.25f,s.x));s.w*=.92f;s.down*=.88f;}
  else for(Station &s:skull){s.x*=1.09f;s.z*=1.09f;s.w*=1.10f;s.up*=1.09f;s.down*=1.09f;}
  const float lip=skull[7].x;
  shell(b,skull,8,[&](const Spot &s){
   V c=mix(dark,cape,.5f*edge(.16f,.30f,s.x)*edge(-.2f,.4f,s.top));
   if(calf)c=mix(c,belly,.6f*edge(.0f,-.6f,s.top));
   c=c*(.86f+.26f*blot(s.x,s.y,s.z,.05f));
   return mix(c,black,.8f*edge(lip-.09f,lip-.03f,s.x));
  },13,13);
  // Which way is down, seen from the head. Beard and cap hang by it.
  const float h=b.headAngle;const V down=axisX*sin1(h)-axisZ*cos1(h),behind=axisX*-cos1(h)-axisZ*sin1(h);
{
   // The lids lie level although the head hangs.
   const V o=origin,X=axisX,Z=axisZ;const float t=calf?.50f:.72f,c=cos1(t),n=sin1(t);
   origin=pos(calf?.176f:.204f,0,.036f);axisX=X*c+Z*n;axisZ=Z*c-X*n;
   eye(b,0,calf?.097f:.118f,0,.035f,rgb(0x5b361f),dark*1.05f,1.3f,.26f,.70f);
   origin=o;axisX=X;axisZ=Z;
  }
  nose(b,lip-.008f,-.004f,.058f,.034f,black,.52f);
  line(b,{lip-.005f,.014f,-.054f},{lip-.13f,calf?.070f:.090f,-.066f},.005f,black);
  ear(b,{-.005f,calf?.125f:.150f,.0f},{-.070f,calf?.250f:.275f,-.010f},.052f,dark*1.15f,calf?rgb(0xc99a78):rgb(0x7a5a45),0,.35f,.5f);
  if(!calf){
   if(b.near){
    // The cap falls over the brow.
    const int n=b.close?11:6;
    for(int i=0;i<n;i++){
     const float s=(float(i)/(n-1)-.5f)*2;const int r=i&1;
     bisonTuft(pos(.075f+.045f*r-.05f*s*s,s*.132f,.160f-.022f*r-.082f*s*s),axisX+axisY*(s*.3f)+axisZ*.15f,axisX*.8f-axisZ*.6f+axisY*(s*.5f),.13f,.055f,dark*(1.0f+.16f*r));
    }
   }
   const V hang=norm(down*(1-.8f*b.eat)+behind*(.12f+1.1f*b.eat));
   // The beard is one mass with a ragged end.
   const float size=(.62f+.38f*g)*(1-.45f*b.eat);
   const V p=pos(.20f,0,-.075f),c[]={p-hang*(.03f*b.k),p+hang*(.10f*size*b.k),p+hang*(.20f*size*b.k),p+hang*(.29f*size*b.k)};
   const float w[]={.075f,.074f*size+.004f,.056f*size,.014f};
   hose(c,w,4,[&](const Spot &s){return dark*(1.f-.20f*s.u);},b.close?8:b.near?6:4,1.25f,behind);
   const int n=b.close?9:b.near?5:0;
   for(int i=0;i<n;i++){
    const float u=float(i)/(n-1),s=float((i%3)-1);
    bisonTuft(pos(.10f+.20f*u,s*.060f,-.115f+.035f*u),hang,hang+behind*.15f,(.24f-.05f*ab(s))*size,.058f,dark*(.88f+.10f*(i&1)));
   }
  }
  if(a.self.horn>0){
   // Out from the side of the skull, then up, with the tips turned in.
   const float len=mn(.32f,.85f*a.self.horn/mx(.05f,a.k)),r=bull?.038f:.027f;const int n=b.close?8:b.near?6:4;
   for(int j=-1;j<=1;j+=2){
    V p[8];float w[8];p[0]=pos(.035f,j*.146f,.078f);w[0]=r;
    for(int i=1;i<n;i++){
     const float v=(i-.5f)/(n-1),q=2.05f*v-.12f;
     p[i]=p[i-1]+(axisY*(j*cos1(q))+down*(-sin1(q))+behind*-.10f)*(len/(n-1));w[i]=r*(1-.93f*sq(float(i)/(n-1)));
    }
    hose(p,w,n,[&](const Spot &s){return mix(rgb(0x7a6a5a),rgb(0x241e1d),edge(.15f,.85f,s.u));},b.close?7:b.near?6:4);
   }
  }
 }
 sexed(b,-.50f,.64f,.6f,rear);
}
}
