// Farm hens and the cock. `coat` 3 is the cock. walk and peck run from 0 to 1.
// Included by farmland-view.h, before the wild animals, so avian.h is not here.
namespace poultry {
struct Coat{U back,belly,hackle,wing,quill,tail;};
constexpr Coat coats[]={
 {0xb5652c,0xd08a4c,0xc4752f,0x9f5424,0x7c3f1c,0x4a2a1c},  // Red hen, dark at the end of the tail.
 {0xf3ead8,0xfbf5e8,0x4a4644,0xe9dcc4,0xd6c6a8,0x35312f},  // Light Sussex: white with a dark collar.
 {0x584437,0x6d5543,0xa8622c,0x47372d,0x35291f,0x261f1b},  // Dark hen with a copper neck.
 {0xa23a1a,0x26352f,0xe59a35,0x8a2c17,0x1f4a45,0x17403a},  // The cock.
};
// One smooth skin through rings that each have their own middle, side and top.
struct Skin{
 static constexpr int most=11;
 V at[most][10],mid[most],side[most],top[most];float wide[most],deep[most];int n,rings=0;
 Skin(int sides):n(sides){}
 // `s` and `u` are unit steps of the rig, so w and h are in units of the bird.
 void ring(V p,V s,V u,float w,float h){
  const int r=rings++;mid[r]=p;side[r]=s;top[r]=u;wide[r]=w;deep[r]=h;
  for(int i=0;i<n;i++)at[r][i]=p+s*(w*cos1(TAU*i/n))+u*(h*sin1(TAU*i/n));
 }
 // The slope to the rings on both sides makes it round along its length too.
 V normal(int r,int i)const{
  const V a=at[r>0?r-1:0][i],b=at[r<rings-1?r+1:r][i],across=side[r]*(-wide[r]*sin1(TAU*i/n))+top[r]*(deep[r]*cos1(TAU*i/n));
  if(wide[r]<.0005f)return norm(mid[r]-mid[r?r-1:1]);
  return norm(cross(b-a,across)*-1.f);
 }
 // paint(ring, z, i) gives one colour to a face. z is -1 below to 1 on top.
 template<class Paint> void draw(Paint paint)const{
  Corner c[2][10];V lit[2][10];
  for(int r=0;r<rings;r++){
   for(int i=0;i<n;i++){c[r&1][i]=bead(at[r][i],0);lit[r&1][i]=normal(r,i);}
   if(r)for(int i=0;i<n;i++){
    const int k=(i+1)%n,o=(r-1)&1,w=r&1;const V col=paint(r-1,sin1(TAU*(i+.5f)/n),i);
    auto ink=[&](int row,int q){Corner e=c[row][q];e.ink=sheen(lit[row][q],col);return e;};
    const Corner a=ink(o,i),b=ink(o,k),x=ink(w,i),y=ink(w,k);
    if(wide[r-1]>.0005f)soft(a,b,x);
    if(wide[r]>.0005f)soft(b,y,x);
   }
  }
 }
};
// A thin piece lit from the side it faces.
void vane(V a,V b,V c,V out,V col){
 if(dot(cross(b-a,c-a),out)<0)surface(a,c,b,col);else surface(a,b,c,col);
}
// A feather with a round end. `half` lies across it.
void plume(V a,V b,V half,V out,V col,V end,bool fine){
 const V m=mix(a,b,.66f),l=m-half,r=m+half,s=half*.35f;
 vane(a-s,l,r,out,col);vane(a-s,r,a+s,out,col);
 if(!fine){vane(l,b,r,out,end);return;}
 const V u=mix(m,b,.8f)-half*.6f,v=mix(m,b,.8f)+half*.6f;
 vane(l,u,v,out,end);vane(l,v,r,out,end);vane(u,b,v,out,end);
}
// A round mark on the face, a little domed.
void disc(V p,V out,V x,V z,float a,float b,V col,int n){
 V last=p+x*a;
 for(int i=1;i<=n;i++){V q=p+x*(a*cos1(TAU*i/n))+z*(b*sin1(TAU*i/n));vane(p+out*(a*.35f),last,q,out,col);last=q;}
}
// The profile of the body: a point on the back and one below it, and the half width.
struct Slice{float bx,bz,ux,uz,w;};
constexpr Slice slices[]={
 {-.240f,.430f,-.246f,.375f,.022f},{-.212f,.446f,-.236f,.262f,.088f},{-.135f,.428f,-.160f,.178f,.128f},
 {-.045f,.408f,-.050f,.148f,.146f},{.040f,.410f,.060f,.150f,.143f},{.094f,.426f,.158f,.205f,.120f}};
constexpr int bodyRings=6;
constexpr float hipHigh=.225f;
}
void hen(float x,float y,float a,float walk,float peck,float phase,int coat,float d){
 using namespace poultry;
 const float z=footing(x,y,terrainZ(x,y)+.6f),k=coat==3?.92f:.8f;
 LocalRig rig;space({x,y,z},a,k,d);
 const Coat &q=coats[coat];const bool cock=coat==3,near=d<20,fine=d<11;
 const V red=rgb(0xd8352a),gold=rgb(0xe2a840),horn=rgb(0xe9b85c),ink=rgb(0x15100e);
 const V back=rgb(q.back),belly=rgb(q.belly),hackle=rgb(q.hackle),quill=rgb(q.quill),wing=rgb(q.wing),dark=rgb(q.tail);
 // The heading holds for a whole walk and the rest after it, so it can tell birds apart.
 const float own=a*7.3f+coat,still=(1-walk)*(1-peck);
 const float breath=.012f*sin1(T*2.3f+own);
 // The caller turns the stride by 15 radians a metre. This is the ground covered in one stride.
 const float stride=TAU/(15*k);
 // Scratching: a few strokes with one foot, then a few with the other.
 const float bout=(T+own*3)*.21f,part=bout-fl(bout);
 const float scratch=still*sm(.60f,.64f,part)*sm(.92f,.88f,part);
 const int raking=int(fl(bout))&1?1:-1;
 // The body tips about the hips: down to peck, up a little in the proud cock.
 const float tip=(cock?.13f:0)-.40f*peck-.16f*scratch+.012f*sin1(T*1.1f+own);
 const float bob=.007f*sin1(phase*2)*walk-.012f*peck;
 const V ahead=axisX*cos1(tip)+axisZ*sin1(tip),above=axisZ*cos1(tip)-axisX*sin1(tip),side=axisY;
 const V hips=pos(0,0,hipHigh+bob)+side*(-.012f*scratch*raking);
 auto at=[&](float u,float v,float w){return hips+ahead*u+side*v+above*(w-hipHigh);};

 // Legs. A planted foot stays where it is while the body passes over it.
 for(int j=-1;j<=1;j+=2){
  float u=phase/TAU+(j>0?.5f:0);u-=fl(u);
  constexpr float down=.6f;const float reach=stride*down,w=sat((u-down)/(1-down));
  float fx=(u<down?reach*(.5f-u/down):reach*(sm(0,1,w)-.5f))*walk,lift=u<down?0:.075f*sin1(PI*w)*walk;
  if(j==raking&&scratch>0){
   // Forward in the air, then a quick rake back along the ground.
   float s=T*1.75f+own;s-=fl(s);const float rake=s<.55f?sm(0,.55f,s):1-sm(.55f,.85f,s);
   fx+=scratch*(.19f*rake-.10f);lift+=scratch*(s<.55f?.068f*sin1(PI*s/.55f):0);
  }
  const V foot=pos(.012f+fx,.052f*j,.012f+lift),hip=at(.012f,.062f*j,.235f);
  // Two bones between hip and foot, with the hock behind.
  const V leg=foot-hip;const float l=root(dot(leg,leg))/k,l1=.118f,l2=.143f,c=mn(l,.260f);
  const float n=(c*c+l1*l1-l2*l2)/(2*c),h1=root(mx(0,l1*l1-n*n));
  const V f=norm(leg)*k,behind=norm(cross(f,side))*k,hock=hip+f*n+(dot(behind,axisX)<0?behind:behind*-1.f)*h1;
  if(near){
   Skin thigh(fine?6:4);const V s=side,v=norm(cross(hock-hip,side))*k;
   thigh.ring(hip,s,v,.046f,.062f);thigh.ring(mix(hip,hock,.55f),s,v,.034f,.040f);thigh.ring(mix(hip,hock,1.02f),s,v,.013f,.014f);
   thigh.draw([&](int,float,int i){return mix(belly,back,.35f)*(i&1?1.f:.95f);});
  }
  rod(near?hock:mix(hip,hock,.7f),foot,.0125f*k,.0105f*k,gold,near?4:3);
  if(!near)continue;
  // Toes hang when the foot is up and spread when it takes the weight.
  const float hang=mn(.8f,lift*14);const V way=axisX*cos1(hang)-axisZ*sin1(hang);
  for(int i=-1;i<=(fine?2:1);i++){
   const V t=i==2?way*-.035f:way*(i?.060f:.074f)+axisY*(.036f*i*(1-.5f*hang));
   rod(foot,foot+t-axisZ*.006f,.0095f*k,.003f*k,gold,3);
  }
  if(cock&&fine){const V s=mix(foot,hock,.35f);rod(s,s-axisX*.035f+axisZ*.012f,.007f*k,0,horn,3);}
 }

 // The head keeps its place in the world for most of a step, then darts forward.
 float v=phase/PI;v-=fl(v);
 constexpr float hold=.56f;const float slide=.5f*stride*hold;
 const float dart=(v<hold?.5f-v/hold:sm(hold,1,v)-.5f)*slide*walk;
 // At rest it looks about in quick turns, one after another.
 const float glance=T*.8f+own,g=fl(glance);
 auto look=[&](float i){return sin1(i*2.4f+own)*.75f;};
 const float turn=still*mix(look(g),look(g+1),sm(0,.16f,glance-g));
 const float cockiness=still*.16f*sin1(g*1.7f+own);
 const float nod=1.02f*peck+.10f*scratch;
 const V level=axisX*cos1(turn)+axisY*sin1(turn),left=axisY*cos1(turn)-axisX*sin1(turn);
 const V hx=level*cos1(nod)-axisZ*sin1(nod),hu=axisZ*cos1(nod)+level*sin1(nod);
 const V hy=left*cos1(cockiness)+hu*sin1(cockiness),hz=hu*cos1(cockiness)-left*sin1(cockiness);
 const float tall=cock?.575f:.515f;
 const V rest=pos(.205f+dart,0,tall)+axisZ*(-.02f*scratch),food=pos(.335f,0,.088f);
 // The way down swings out in front of the breast.
 const V skull=mix(rest,food,peck)+axisX*(.06f*sin1(PI*peck));
 auto face=[&](float u,float s,float w){return skull+hx*u+hy*s+hz*w;};

 // Rump, belly, breast and neck are one skin.
 {
  Skin skin(fine?10:near?8:6);skin.ring(at(-.252f,0,.402f),side,above,0,0);
  for(int i=0;i<bodyRings;i++){
   if(!near&&(i==1||i==3))continue;
   const Slice &s=slices[i];const V b=at(s.bx,0,s.bz),u=at(s.ux,0,s.uz),h=(b-u)*.5f;
   const float deep=root(dot(h,h))/k;
   skin.ring((b+u)*.5f,side,h*(1/deep),s.w*(1+breath),deep*(1+breath));
  }
  const int last=skin.rings-1;const V from=skin.mid[last];
  const V out=cross(side,skin.top[last])*(1/k)*.20f,in=(axisZ*(1-1.55f*peck)+hx*(.15f+.5f*peck))*.17f;
  const int n=near?4:2;
  constexpr float w4[]={.112f,.098f,.068f,.050f,.040f},h4[]={.120f,.110f,.070f,.050f,.040f};
  for(int i=1;i<=n;i++){
   const float t=float(i)/n,t2=t*t,t3=t2*t;const int e=near?i:2*i;
   const V p=from*(2*t3-3*t2+1)+out*(t3-2*t2+t)+skull*(3*t2-2*t3)+in*(t3-t2);
   const V go=from*(6*t2-6*t)+out*(3*t2-4*t+1)+skull*(6*t-6*t2)+in*(3*t2-2*t);
   const V s=norm(mix(side,hy,t))*k;
   skin.ring(p,s,norm(cross(go,s))*k,w4[e]*(cock?1.08f:1),h4[e]*(cock?1.08f:1));
  }
  skin.draw([&](int r,float up,int i){
   const V c=r>last?mix(hackle,back,coat==1&&r==last+1&&up<0?.7f:0):mix(belly,back,sm(-.55f,.25f,up));
   // Every other face a shade darker reads as rows of feathers.
   return c*(fine?(r+i&1?1.03f:.955f):1.f);
  });
 }

 // Wings: folded on the flank, small feathers in front and long ones behind.
 if(near)for(int j=-1;j<=1;j+=2){
  struct Row{float x,hi,lo;};
  constexpr Row rows[]={{.105f,.350f,.300f},{.055f,.378f,.250f},{-.030f,.385f,.236f},{-.120f,.392f,.272f},{-.205f,.400f,.345f}};
  const int n=fine?3:2;V prior[4]={};
  for(int i=0;i<5;i++){
   V row[4];
   for(int c=0;c<=n;c++){
    const float t=float(c)/n,h=mix(rows[i].hi,rows[i].lo,t);
    int s=1;while(s<4&&slices[s].bx<rows[i].x)s++;
    const Slice &p=slices[s-1],&e=slices[s];const float m=sat((rows[i].x-p.bx)/(e.bx-p.bx));
    const float hi=mix(p.bz,e.bz,m),lo=mix(p.uz,e.uz,m),r=(h-.5f*(hi+lo))/(.5f*(hi-lo));
    const float lie=mix(p.w,e.w,m)*root(mx(.05f,1-r*r)),puff=c==0?-.004f:i==0?.004f:.017f;
    row[c]=at(rows[i].x-.03f*t*(i>1),j*(lie+puff),h);
   }
   if(i)for(int c=0;c<n;c++){
    const V out=side*float(j)+above*.3f,col=(c==n-1&&i>1?quill:c==1&&cock&&i>1?rgb(0x2c6a63):wing)*(i&1?1.04f:.95f);
    vane(prior[c],row[c],row[c+1],out,col);vane(prior[c],row[c+1],prior[c+1],out,col);
   }
   for(int c=0;c<=n;c++)prior[c]=row[c];
  }
 }

 // Tail: a tent of feathers, two sheets that meet along the top.
 const float wag=.09f*sin1(T*21)*sm(.93f,1,sin1(T*.6f+own))+.03f*sin1(phase)*walk;
 for(int j=-1;j<=1;j+=2){
  const int n=near?4:1;
  for(int i=0;i<n;i++){
   const float u=near?i/3.f:.4f,rise=mix(1.12f,.30f,u),len=(cock?.17f:.185f)-.035f*u;
   const V dir=ahead*-cos1(rise)+above*sin1(rise)+side*(j*(.03f+.38f*u)+wag);
   const V from=at(-.195f-.02f*u,j*(.004f+.04f*u),.425f-.05f*u),across=ahead*sin1(rise)+above*cos1(rise)-side*(j*(.45f+.35f*u));
   plume(from,from+dir*len,across*(near?.036f:.075f),side*float(j)+above*.8f,mix(back,dark,cock||coat==1?.9f:.45f)*(i&1?.95f:1.06f),dark*(i&1?.95f:1.06f),fine);
  }
  if(!cock)continue;
  // Sickles rise from the rump and fall over in an arch.
  const int plumes=near?4:1,steps=fine?6:4;
  for(int i=0;i<plumes;i++){
   const float size=(near?.50f:.46f)-.075f*i;V p=at(-.20f,j*(.010f+.012f*i),.425f-.012f*i),pa=p,pb=p;
   for(int s=1;s<=steps;s++){
    const float t=(s-.5f)/steps,e=float(s)/steps,bend=mix(1.42f-.10f*i,-1.15f,sm(-.1f,1.05f,t))+.05f*sin1(T*1.7f+own-2*t);
    const V dir=ahead*-cos1(bend)+above*sin1(bend)+side*(j*(.10f+.09f*i)*(1-.6f*t)+wag*t);
    p=p+dir*(size/steps);
    const V across=(ahead*sin1(bend)+above*cos1(bend)-side*(.45f*j))*((near?.024f:.045f)*root(mx(0,1-e*e*e))+.001f),qa=p-across,qb=p+across;
    const V c=mix(dark,rgb(0x2f7d6c),(i&1?.2f:.55f)*(1-.5f*t)),o=side*float(j)+above*.4f;
    vane(pa,qa,qb,o,c);if(s>1)vane(pa,qb,pb,o,c);
    pa=qa;pb=qb;
   }
  }
 }

 // Head, comb and wattles.
 const float r=cock?1.08f:1;
 {
  struct Cut{float x,z,w,h;};
  constexpr Cut cuts[]={{-.046f,-.004f,0,0},{-.030f,0,.030f,.031f},{-.002f,.003f,.041f,.043f},{.026f,0,.034f,.036f},{.044f,-.005f,.019f,.022f},{.088f,-.017f,0,0}};
  Skin skin(fine?8:near?6:4);
  for(int i=0;i<6;i++){if(!near&&(i==1||i==3))continue;const Cut &c=cuts[i];skin.ring(face(c.x*r,0,c.z*r),hy,hz,c.w*r,c.h*r);}
  const V cap=coat==1?rgb(q.back):hackle,bill=horn;const int ends=skin.rings-2;
  skin.draw([&](int i,float up,int){return i==ends?bill*(up<0?.86f:1.f):i==ends-1&&near?red:cap;});
 }
 const float big=cock?1.75f:1.15f,jog=.006f*sin1(phase*2+1)*walk+.004f*sin1(T*3+own);
 if(!near){
  // One flat comb, lit on the side that is seen.
  const float seen=dot(eye-modelTile-skull,hy)<0?-1:1;
  vane(face(-.035f,0,.03f),face(.045f,0,.025f),face(-.005f,0,.045f+.045f*big),hy*seen,red);
  return;
 }
 // The comb stands on the skull in five points, thick at the root.
 {
  constexpr float base[]={-.040f,-.022f,-.003f,.016f,.033f,.047f},foot[]={.022f,.036f,.040f,.036f,.026f,.010f},peak[]={.030f,.040f,.044f,.038f,.024f};
  const int n=fine?5:3;
  for(int i=0;i<n;i++){
   const int e=fine?i:i*2,o=mn(5,e+(fine?1:2));
   const V p=face(base[e]*r,0,foot[e]*r-.004f),s=face(base[o]*r,0,foot[o]*r-.004f);
   const V tip=face((.5f*(base[e]+base[o])-.010f)*r,jog,(.5f*(foot[e]+foot[o])+.75f*peak[e]*big)*r);
   const V pu=p+hz*(.013f*big),su=s+hz*(.013f*big);
   for(int j=-1;j<=1;j+=2){
    const V w=hy*(.008f*j),out=hy*float(j)+hz*.2f;
    vane(p+w,s+w,su+w*.6f,out,red);vane(p+w,su+w*.6f,pu+w*.6f,out,red);vane(pu+w*.6f,su+w*.6f,tip,out,red*1.05f);
   }
  }
 }
 const float shut=T*.23f+own,wink=shut-fl(shut),open=1-.92f*sm(.955f,.97f,wink)*sm(1,.985f,wink);
 for(int j=-1;j<=1;j+=2){
  // A wattle hangs by its own weight, also when the bill points down.
  const V root=face(.034f*r,.013f*j,-.020f*r),hang=norm(axisZ*-1.f+hx*.15f)*k,out=hy*float(j);
  // Turned a little outward, so it shows from the front too.
  const float len=.036f*big*(cock?.85f:1),w=.012f*(cock?1.35f:1);
  const V low=root+hang*len+hx*(jog*1.5f)+out*.006f,m=mix(root,low,.62f)+out*.005f,across=norm(cross(hang,hy)+out*.6f)*(k*w);
  vane(root,m-across,m+across,out,red*.96f);vane(m-across,low-across*.5f,low+across*.5f,out,red*.92f);vane(m-across,low+across*.5f,m+across,out,red*.92f);
  // Bare red skin about the eye, an amber iris, a dark pupil and a glint.
  const V look=norm(hy*(.95f*j)+hx*.28f+hz*.08f)*k,ex=norm(hx-look*(dot(hx,look)/(k*k)))*k,ez=norm(cross(ex,look))*k;
  const V up=dot(ez,hz)<0?ez*-1.f:ez,e=face(.011f*r,.0365f*r*j,.009f*r);
  disc(e-look*.002f+ex*.003f-up*.003f,look,ex,up,.023f,.021f,red,fine?8:5);
  if(!fine){disc(e+look*.006f,look,ex,up,.013f,.013f,ink,4);continue;}
  disc(e+look*.0065f,look,ex,up,.0150f,.0150f*open,rgb(0xf0a030),8);
  disc(e+look*.0100f,look,ex,up,.0105f,.0105f*open,ink,7);
  if(open>.5f)disc(e+look*.0145f+ex*.0035f+up*.0045f,look,ex,up,.0036f,.0036f,rgb(0xffffff),4);
 }
}
