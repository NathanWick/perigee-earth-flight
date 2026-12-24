#pragma once
// Nile crocodile. Long, low and broad, with rows of keeled plates on a flat
// back, a crest along a tail it swings from side to side, and teeth that show
// with the mouth shut. Lizards borrow its scales, its one skin from tail to
// skull, its feet and its way of finding a place on the skin.
namespace beasts {
// A raised scale, plate, spine or tooth: four faces up to one point. len and
// wide are half its size, sweep how far the point lies back. All in metres of
// the world, so give them times b.k. A box has its corners at the corners.
void crocodileScale(Fans &fans,V at,V up,V along,float len,float wide,float high,float sweep,V foot,V tip,bool box=false){
 static constexpr float A[]={1,0,-1,0,1},B[]={0,-1,0,1,0},C[]={1,-1,-1,1,1},D[]={-1,-1,1,1,-1};
 along=norm(along-up*dot(along,up));const V side=cross(up,along);
 bodyChip::Knot *rim=fans.add({at+up*high-along*sweep,norm(up*1.4f-along*(sweep/mx(1e-5f,len))),tip});
 for(int i=0;i<5;i++){
  const float a=box?C[i]:A[i],c=box?D[i]:B[i];
  const V p=at+along*(a*len)+side*(c*wide)-up*(.12f*high);
  rim[i]={p,norm(up*wide+side*(c*high)+along*(a*high*wide/mx(1e-5f,len))),foot};
 }
}
// A place on the skin in the sleeve: row counts from its first ring, turn goes
// from the left side (0) over the top (PI/2) to the right (PI).
struct CrocodilePlace {V p,n,along;};
CrocodilePlace crocodileOn(float row,float turn){
 const int S=sleeve.sides,r=int(mx(0,mn(sleeve.n-2,fl(row))));
 const float f=sat(row-r),c=turn*S/TAU,g=c-fl(c);const int i=int(fl(c))+S;
 auto at=[&](int r,int i){return mix(sleeve.p[r][i%S],sleeve.p[r][(i+1)%S],g);};
 auto on=[&](int i){return mix(at(r,i),at(r+1,i),f);};
 const V along=norm(at(r+1,i)-at(r,i));
 return {on(i),norm(cross(on(i+1)-on(i-1),along)),along};
}
// An almond eye with an upright slit that narrows as it closes.
void crocodileEye(const Beast &b,V at,float r,V iris,V lid,float ahead,float slant=.1f){
 almond(b,at,r,iris,lid,ahead,.05f,slant);
 if(!b.near)return;
 Fans f(4);const float open=foldBody>0?.08f:b.idle.blink,size=b.k*r;
 for(int j=-1;j<=1;j+=2){
  const V out=norm(norm(axisX)*ahead+norm(axisY)*(j*root(1-ahead*ahead)));
  crocodileScale(f,pos(at.x,j*at.y,at.z)+out*(size*.97f)-axisZ*(.06f*r),out,axisZ,size*(.05f+.55f*open),size*.17f,size*.09f,0,rgb(0x100d0e),rgb(0x100d0e));
 }
}
// The width of a table of stations at x.
float crocodileWide(const Station *s,int n,float x){
 int i=0;while(i<n-2&&x>s[i+1].x)i++;
 return mix(s[i].w,s[i+1].w,sat((x-s[i].x)/(s[i+1].x-s[i].x)));
}
// Give hide() a Dye made of this and crocodileSew, and the tail grows out of
// the rump in one skin. In the tail's stations x is how far behind the first
// one of the body they lie. swing is how far it sweeps in a walk, lie how far
// it curls to one side at rest. In paint() u runs from 0 at the root to -1 at
// the tip. rows is its number of rings: the trunk begins there in the sleeve.
struct CrocodileSkin {const Beast &b;Dye paint;const Station *tail;int n;float swing,lie;int rows;};
void crocodileSew(const void *own,bool,bool,bool,bool){
 const CrocodileSkin &q=*(const CrocodileSkin*)own;const Beast &b=q.b;
 const int m=q.rows,S=sleeve.sides;
 for(int r=sleeve.n-1;r>=0;r--)for(int i=0;i<=S;i++){sleeve.p[r+m][i]=sleeve.p[r][i];sleeve.at[r+m][i]=sleeve.at[r][i];}
 for(int r=0;r<sleeve.n;r++)sleeve.share[r+m]=0;
 V c[2]={};for(int r=0;r<2;r++)for(int i=0;i<S;i++)c[r]=c[r]+sleeve.p[m+r][i]*(1.f/S);
 const int total=sleeve.n+m;const float e=1/dot(axisZ,axisZ),high=dot(c[0]-origin,axisZ)*e-q.tail[0].z;
 V p=c[0];float before=angleOf(dot(c[0]-c[1],axisY),dot(c[1]-c[0],axisX));
 float at[12],Z[12],W[12],Up[12],Dn[12];
 for(int i=0;i<q.n;i++){at[i]=q.tail[i].x;Z[i]=q.tail[i].z;W[i]=q.tail[i].w;Up[i]=q.tail[i].up;Dn[i]=q.tail[i].down;}
 const float len=at[q.n-1],step=len/m,first=before,time=.55f*T+TAU*b.idle.seed;V old=p;
 for(int r=m-1;r>=0;r--){
  const float v=float(m-r)/m,x=v*len;
  // The sweep runs back along it. Standing, the end stirs a little.
  const float a=mix(first,0,sm(0,.35f,v))+q.swing*(.22f+.78f*v)*sm(0,.2f,v)*b.move.wave(1,.78f-.42f*v)
   +(1-b.move.go)*(q.lie*v+.16f*v*sin1(time-2.4f*v));
  p=p+(axisX*-cos1(a)+axisY*sin1(a))*step;
  const float dn=curve(Dn,at,q.n,x),z=curve(Z,at,q.n,x),h=mx(dn*(foldBody>0?0:1),z+high*sq(1-v));
  V to=p+axisZ*(h-dot(p-origin,axisZ)*e);
  const V along=norm(old-to),side=norm(axisY-along*dot(axisY,along)),up=cross(along,side);
  sleeve.n=r;ring(to,side*b.k,up*b.k,curve(W,at,q.n,x),curve(Up,at,q.n,x),dn,{-v,b.plan.body[0].x-x,0,z,0,0},.35f*(1-v));
  old=to;
 }
 sleeve.n=total;stitch(q.paint);
}
// A foot with separate toes and claws. r is the half width of the palm, long
// the length of a toe, open how far they spread. web is the skin between them.
void crocodileFoot(const Beast &b,float r,int toes,float open,float longer,bool web,V skin,V claw){
 const Station s[]={{-.95f*r,.50f*r,.55f*r,.50f*r,.48f*r},{.05f*r,.42f*r,.95f*r,.46f*r,.40f*r},{.95f*r,.28f*r,.90f*r,.26f*r,.26f*r}};
 shell(b,s,3,[&](const Spot &q){return skin*mix(.75f,1.04f,sm(-.6f,.6f,q.top));},4,8);
 if(!b.near)return;
 bodyChip::Knot tips[8];const V up=norm(axisZ);
 for(int j=0;j<toes;j++){
  const float v=2.f*j/(toes-1)-1,a=open*v,l=longer*(1-.22f*v*v),y=.62f*r*v,c=cos1(a),d=sin1(a),x=.45f*r;
  const V p[]={pos(x,y,.36f*r),pos(x+.6f*l*c,y+.6f*l*d,.40f*r),pos(x+l*c,y+l*d,.24f*r),pos(x+(l+.55f*r)*c,y+(l+.55f*r)*d,.05f*r)};
  const float w[]={.30f*r,.25f*r,.20f*r,.02f*r};
  hose(p,w,4,[&](const Spot &q){return q.u>.70f?claw:skin*(q.top>0?1.08f:.8f);},4);
  tips[j]={mix(p[1],p[2],.7f)-up*(.10f*b.k*r),up,skin*.82f};
 }
 if(web){
  Fans f(2);
  for(int j=0;j<toes-1;j++){
   auto *rim=f.add({pos(.4f*r,0,.36f*r),up,skin*.9f});const V in=mix(tips[j].p,tips[j+1].p,.5f)-axisX*(.35f*r);
   rim[0]=tips[j+1];rim[1]={in,up,skin*.7f};rim[2]=tips[j];
  }
 }
}
void draw18(const Call &a){
 const float kit=1-sm(.10f,.34f,a.self.age),heft=mix(a.self.male()?1.04f:.94f,.86f,kit);
 Station body[]={
  {-.42f,.158f,.122f,.092f,.100f},{-.30f,.155f,.166f,.101f,.108f},{-.10f,.150f,.198f,.105f,.112f},{.12f,.150f,.202f,.105f,.110f},{.30f,.155f,.172f,.104f,.100f},
  {.43f,.160f,.146f,.092f,.092f},{.54f,.168f,.140f,.084f,.086f},{.63f,.172f,.121f,.070f,.072f}};
 Station end[]={{0,.158f,.122f,.092f,.100f},{.16f,.142f,.100f,.084f,.092f},{.40f,.108f,.069f,.074f,.082f},{.66f,.078f,.043f,.062f,.066f},{.90f,.054f,.024f,.048f,.047f},{1.06f,.034f,.013f,.031f,.029f},{1.17f,.014f,.004f,.010f,.010f}};
 for(Station &s:body)s.w*=heft;
 for(Station &s:end)s.w*=heft;
 Plan plan={body,5,8,
  {-.29f,.108f*heft,.145f,.130f,.130f,.065f,.10f,{.078f,.053f,.040f,.034f,.038f},1.25f,.135f,.62f},
  {.27f,.112f*heft,.145f,.115f,.115f,.052f,0,{.062f,.046f,.036f,.031f,.034f},1.20f,.140f,.62f},
  Way::Scurry,.1f,.04f,.46f,.20f,.55f,.075f};
 Beast b=begin(18,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 // The high walk: it lifts its belly and brings its feet in under it. A
 // rider's seat stays where it is.
 const float go=b.move.go*(b.ride<1?.3f:1);
 b.bob+=.045f*go;
 for(int i=0;i<2;i++){Leg &l=i?plan.fore:plan.hind;l.splay+=.10f*b.rest-.055f*go;if(foldBody>0)l.y=.185f;l.sprawl-=.25f*go;}
 const float own=TAU*b.idle.seed,k=b.k;
 const V olive=mix(rgb(0x6f6b40),rgb(0x8c8450),kit),dark=mix(rgb(0x3d3a26),rgb(0x34301f),kit),pale=rgb(0xd8c98d),flank=rgb(0x9b8d58),ink=rgb(0x17140f);
 // Bronze above, yellow below, with broken dark bars down flank and tail.
 auto coat=[&](const Spot &s){
  const float x=s.x,n=blot(x,s.y,s.z,.075f,3);
  V c=mix(flank,olive,edge(-.15f,.55f,s.top));
  const float bar=sin1(x*(s.u<0?27.f:23.f)+own+2.2f*n);
  c=mix(c,dark,mix(.55f,.80f,kit)*edge(.15f,.75f,bar)*edge(-.55f,.05f,s.top)*edge(1.f,.8f,s.u));
  c=mix(c,dark,.45f*edge(.52f,.72f,n)*edge(-.4f,.2f,s.top));
  c=mix(c,pale,edge(-.12f,-.50f,s.top)*(s.u<0?1-.45f*edge(-.3f,-.8f,s.u):1));
  // The neck takes on the colours of the skull.
  c=mix(c,mix(mix(pale,flank,.3f),mix(olive,dark,.2f),edge(-.55f,-.1f,s.top)),edge(.80f,.97f,s.u));
  return s.top>.45f&&s.u<.62f&&s.u>0?c*.80f:c;
 };
 const CrocodileSkin skin{b,coat,end,7,.62f,1.7f*(b.idle.seed-.5f),b.close?21:b.near?15:crowdLOD>1?3:b.far?5:9};
 {const bool close=b.close;b.close=false;hide(b,a.x,a.y,a.heading,a.id,Dye(&skin,crocodileSew));b.close=close;}
 if(crowdLOD<2){
  Fans fans(4);const int m=skin.rows,rings=sleeve.n-1-m;
  const V horn=dark*1.12f,keel=mix(olive,flank,.55f)*1.10f;
  if(b.near){
   // Six rows of keeled plates between hips and shoulders.
   const int rows=b.close?15:9,cols=b.close?6:4;
   for(int r=0;r<rows;r++)for(int c=0;c<cols;c++){
    const float u=(r+.5f)/rows,y=(c-.5f*(cols-1))/(.5f*(cols-1)),out=y*mix(.74f,.60f,ab(2*u-1));
    const CrocodilePlace o=crocodileOn(m+rings*mix(.0f,.70f,u),angleOf(root(1-out*out),out));
    const float size=k*mix(1,.82f,ab(2*u-1))*heft,tone=.90f+.2f*rand1(U(r*13+c*7+5));
    const bool barred=sin1(23*mix(-.40f,.33f,u)+own)>.45f;
    crocodileScale(fans,o.p,o.n,o.along,k*.0245f*15/rows,size*.135f/cols*1.12f,k*mix(.021f,.013f,ab(y)),k*.010f,mix(olive,dark,barred?.75f:.45f)*tone,(barred?mix(keel,dark,.5f):keel)*tone,true);
   }
   // A shield of large plates on the neck, and a small row behind the skull.
   static constexpr float N[][4]={{.795f,.16f,1.25f,1},{.795f,.52f,.95f,.8f},{.845f,.17f,1.25f,1},{.935f,.18f,.62f,.7f},{.935f,.50f,.62f,.7f}};
   for(const auto &q:N)for(int j=-1;j<=1;j+=2){
    const CrocodilePlace o=crocodileOn(m+rings*q[0],angleOf(root(1-q[1]*q[1]),j*q[1]));
    crocodileScale(fans,o.p,o.n,o.along,k*.026f*q[2],k*.024f*q[2],k*.026f*q[3],k*.012f,horn,keel,true);
   }
  }
  // Two crests run down the tail and become one.
  const int crest=b.close?11:b.near?8:b.far?0:5;
  for(int i=0;i<2*crest;i++){
   const float v=(i+.5f)/(2*crest),size=k*11/crest;const bool twin=i<crest;
   for(int j=twin?-1:1;j<=1;j+=2){
    const CrocodilePlace o=crocodileOn(m*(1-.96f*v),PI*.5f+(twin?j*mix(.72f,.30f,2*v):0));
    const V up=norm(norm(axisZ)*(twin?1.f:3.f)+o.n);
    crocodileScale(fans,o.p,up,o.along,size*.034f*mix(1,.6f,v),k*.012f,k*(twin?mix(.018f,.044f,2*v):mix(.052f,.020f,2*v-1)),size*.022f,olive*.85f,horn);
   }
  }
 }
 auto limb=[&](const Spot &s,int,int){return mix(mix(olive,dark,.75f*edge(.45f,.75f,blot(s.x+s.z,s.y,s.z,.05f))),pale,.6f*edge(-.3f,-.9f,s.side*(s.y>0?1:-1)));};
 {
  // Basking, its legs stay out at its sides as they were.
  const float rest=b.rest;b.rest=0;
  if(b.close)b.legSides=7;
  legs(b,[&](const Spot &s){return mix(coat(s),olive*.88f,.6f);},limb,[&](int i,int j,const Leg &l){
   const V Y=axisY,X=axisX;const float t=j*(i>0?.42f:.50f),c=cos1(t),s=sin1(t);
   axisX=X*c+Y*s;axisY=Y*c-X*s;
   if(crowdLOD<2)crocodileFoot(b,l.r[4]*1.12f,i>0?5:4,i>0?1.0f:.62f,i>0?.060f:.085f,i<0,mix(olive,dark,.45f),ink);
   axisX=X;axisY=Y;
  });
  b.rest=rest;
 }
 // Warm in the sun it lies with its mouth ajar, and now and then it stands so.
 const float bask=mx(b.rest*sm(-.8f,-.3f,sin1(T*.11f+own)),.7f*sm(.55f,.9f,sin1(T*.17f+own))*(1-b.move.go))*(1-b.eat);
 const float gape=foldBody>0?.10f:.34f*bask+(encounter::drinking?.05f:.17f+.13f*sin1(5.1f*T+own))*b.eat;
 b.headAngle-=.72f*gape*(1-b.eat);b.headYaw+=.05f*b.move.wave(1,.10f);
 {
  Head head(b);
  const float big=mix(1.f,1.12f,kit);axisX=axisX*(big*(1-.17f*kit));axisY=axisY*big;axisZ=axisZ*big;b.k*=big;
  // The upper lip runs in waves, widest at the fifth and tenth tooth.
  static constexpr Station upper[]={{-.10f,.000f,.098f,.056f,.050f},{-.02f,.004f,.123f,.073f,.044f},{.05f,.004f,.120f,.075f,.034f},{.105f,-.004f,.104f,.060f,.026f},{.155f,-.012f,.088f,.044f,.034f},
   {.215f,-.018f,.075f,.036f,.022f},{.275f,-.022f,.072f,.032f,.032f},{.330f,-.024f,.053f,.028f,.016f},{.385f,-.024f,.058f,.029f,.029f},{.430f,-.022f,.055f,.034f,.022f},{.465f,-.024f,.038f,.026f,.018f},{.478f,-.026f,.018f,.012f,.010f}};
  static constexpr Station lower[]={{-.085f,-.045f,.100f,.020f,.050f},{.00f,-.046f,.118f,.028f,.048f},{.10f,-.046f,.095f,.028f,.036f},{.20f,-.044f,.069f,.016f,.026f},{.30f,-.043f,.054f,.014f,.021f},{.385f,-.042f,.052f,.014f,.019f},{.440f,-.041f,.043f,.013f,.016f},{.462f,-.040f,.020f,.008f,.009f}};
  const V mouth=rgb(0xdf9f7c);
  shell(b,upper,12,[&](const Spot &s){
   const float n=blot(s.x,s.y,s.z,.035f,9);
   V c=mix(olive,dark,.55f*edge(.50f,.72f,n)+.12f);c=mix(c,flank,.55f*edge(.15f,-.3f,s.top));c=mix(c,pale,.6f*edge(-.15f,-.55f,s.top));
   return mix(c,mouth,edge(-.80f,-.92f,s.top)*edge(-.02f,.03f,s.x));
  },16,14,.35f);
  const V eyeSkin=mix(olive,dark,.35f);
  if(b.near)for(int j=-1;j<=1;j+=2){
   oval(pos(.060f,j*.061f,.066f),{.066f,.038f,.031f},eyeSkin,8);
   oval(pos(.443f,j*.013f,.005f),{.030f,.021f,.013f},mix(olive,dark,.22f),7);
   oval(pos(.450f,j*.016f,.0165f),{.010f,.0055f,.0045f},ink,5);
  }
  crocodileEye(b,{.088f,.071f,b.near?.073f:.052f},.0265f*(1+.15f*kit),rgb(0xc4a63c),eyeSkin,.36f);
  line(b,{.045f,.108f,.045f},{-.015f,.121f,.036f},.0035f,dark*.6f);
  Fans fans(4);const V tooth=rgb(0xf3ead0),root0=rgb(0xc9b688);
  // A tooth of the row at x, on the edge of a jaw, pointing up or down.
  auto bite=[&](const Station *s,int n,float x,float z,float dir,float size){
   for(int j=-1;j<=1;j+=2)crocodileScale(fans,pos(x,j*crocodileWide(s,n,x)*.93f,z),norm(axisZ*dir+axisY*(.22f*j)),axisX,b.k*.0072f*size,b.k*.0062f*size,b.k*.027f*size,b.k*.003f,root0,tooth);
  };
  static constexpr float big1[]={.7f,.85f,1.05f,1.2f,1,.75f,.7f,.8f,1.25f,1.1f,.8f,.7f};
  if(b.near)for(int i=0;i<12;i++)bite(upper,12,.140f+.0275f*i,-.040f,-1,big1[i]);
  if(crowdLOD<2){
   // The lower jaw turns on its hinge far back under the ear.
   const V o=origin,X=axisX,Z=axisZ;const float c=cos1(gape),s=sin1(gape);
   axisX=X*c-Z*s;axisZ=Z*c+X*s;origin=o+(X*-.03f+Z*-.03f)-(axisX*-.03f+axisZ*-.03f);
   Station jaw[8];for(int i=0;i<8;i++){jaw[i]=lower[i];if(i<4)jaw[i].down+=.004f*b.idle.breath;}
   shell(b,jaw,8,[&](const Spot &s){
    V v=mix(pale,flank,.6f*edge(-.5f,.1f,s.top));v=mix(v,dark,.5f*edge(.56f,.72f,blot(s.x,s.y,s.z,.04f,5))*edge(-.7f,-.3f,s.top));
    v=mix(v,dark*.7f,.8f*edge(.25f,.45f,s.top));return mix(v,mouth,edge(.84f,.95f,s.top));
   },11,12,.35f);
   if(b.near){static constexpr float at[]={.175f,.243f,.303f,.334f,.415f,.445f},big2[]={.7f,.8f,.8f,1.15f,.8f,1.f};
    for(int i=0;i<6;i++)bite(lower,8,at[i],-.034f,1,big2[i]);}
   origin=o;axisX=X;axisZ=Z;
  }
 }
}
}
