// Umbra, the winged one: the beak and crest of a pterosaur, the neck, tail and
// ribbed wings of a dragon, the ruff and tail fan of a bird. Two and a half
// kilometres from wing to wing. public/titan-wings.js decides how it flies and
// fills shapes[id]; this file turns that into joints and draws them. Metres at
// size one around the middle of its back: ahead, left and up.
namespace winged {
enum Shape {PITCH,BANK,ARM,HAND,TIP,OPEN,PRESS,BENT,WAVE,STEER,NOD,TURN,RAISE,JAW,LEGS,KEEN,BREATH,
 // How far below it the ground lies under the right and left hand and foot.
 UNDER,STAND=UNDER+4,GRASP,GLOW,DUST,FLOOR,FURL};
// Parts of its skin, for the surface shader (titan-wings.js, `paint`).
enum Part {BODY,NECK,TAIL,SHEET,ARMS,SPAR,LEG,TOE,CLAW,BEAK,JAWS,CREST,PLUME,GULLET,TORN,TOOTH};
constexpr float upperArm=205,foreArm=330,spars[]={690,610,500,390},sweep[]={.17f,.60f,1.06f,1.50f},thigh=178,shin=196;
struct Arm {V a,b,c,dir[4],up;float size;V finger(int i,float u,float curl)const{return c+dir[i]*(spars[i]*size*u)+up*(spars[i]*size*curl*u*u*(1-.15f*i));}};
struct Leg {V a,b,c;};
struct Rig {
 const float *s;float cp,sp,cb,sb;
 V nape[4],head,ahead,left,crownUp,tail[9];Arm arm[2];Leg leg[2];
 // From the frame of its body to that of the actor: a roll, then the climb.
 static float root_(V v){return ::root(dot(v,v));}
 V turn(V v)const{const float y=v.y*cb+v.z*sb,z=v.z*cb-v.y*sb;return {v.x*cp-z*sp,y,v.x*sp+z*cp};}
 V along(float t)const{const float u=1-t;return nape[0]*(u*u*u)+nape[1]*(3*u*u*t)+nape[2]*(3*u*t*t)+nape[3]*(t*t*t);}
 Rig(const float *q):s(q){
  cp=cos1(s[PITCH]);sp=sin1(s[PITCH]);cb=cos1(s[BANK]);sb=sin1(s[BANK]);
  const float up=s[RAISE],stand=s[STAND];
  // The neck stretches ahead in flight and stands in a swan's curve on the
  // ground. The head keeps itself level, whatever the body does.
  const float n=s[NOD],w=s[TURN];
  ahead={cos1(n)*cos1(w),cos1(n)*sin1(w),sin1(n)};left=norm(V{-sin1(w),cos1(w),.35f*sb*(1-up)*-1});crownUp=cross(ahead,left);
  const V base=turn({205,0,46}),flat=base+turn({300,0,34})+V{0,120*sin1(w),190*sin1(n)},tall=base+V{150+40*cos1(w)-120*sin1(mx(0,-n)),150*sin1(w),395+150*sin1(n)};
  head=mix(flat,tall,up);
  nape[0]=base;nape[3]=head-ahead*46;const V d=nape[3]-base;const float len=root_(d);
  nape[1]=base+mix(turn({.40f*len,0,.02f*len}),V{.34f*len,0,.36f*len},up);nape[2]=nape[3]-ahead*(mix(.34f,.30f,up)*len)-V{0,0,mix(.02f,-.16f,up)*len};
  for(int i=0;i<9;i++){
   const float u=i/8.f,wave=sin1(s[WAVE]-3.1f*u);
   V p=turn({-205-800*u,0,14-8*u});p.z=p.z+u*u*(70*wave)*(1-.7f*stand);p.y=p.y+u*u*(330*s[STEER]+46*sin1(.61f*s[WAVE]-2.4f*u));
   // On the ground it lies in a long curve behind.
   const V rest={-205-735*u,150*sin1(2.6f*u+.4f)*u,-(s[UNDER+2]+s[UNDER+3])*.5f*sm(0,.55f,u)+46*(1-u)+8};
   tail[i]=mix(p,rest,stand);
  }
  for(int i=0;i<2;i++){
   const int j=i?1:-1;Arm &m=arm[i];const float o=s[OPEN],a=s[ARM],h=s[HAND],bent=s[BENT];m.size=1;
   auto lean=[&](V v){v.y*=j;return turn(v);};
   auto way=[&](float back,float e){return V{-sin1(back),cos1(back)*cos1(e),cos1(back)*sin1(e)};};
   m.a=lean({120,72,44});
   V up1=lean(way(.30f+.12f*bent,a)),fore=lean(way(-.34f+.24f*bent,.45f*a+.55f*h));
   m.b=m.a+up1*upperArm;m.c=m.b+fore*foreArm;
   if(stand>0){
    // It stands on its wrists. Shoulder, elbow and wrist make a triangle.
    const V goal={168,j*232.f,30-s[UNDER+i]},d=goal-m.a;const float l=mn(root_(d),(upperArm+foreArm)*.995f),t=(upperArm*upperArm-foreArm*foreArm+l*l)/(2*l);
    const V n=norm(d);V out=V{-.75f,j*.62f,.25f};out=norm(out-n*dot(out,n));
    m.b=mix(m.b,m.a+n*t+out*root(mx(0,upperArm*upperArm-t*t)),stand);m.c=mix(m.c,m.a+n*l,stand);
   }
   m.up=norm(mix(V{-.30f,j*.86f,.35f},lean({0,-sin1(h),cos1(h)}),o));
   for(int f=0;f<4;f++){
    // Folded, the long fingers lie back along the flank and point over the hips.
    const V shut=norm(V{-.92f,j*(.05f+.03f*f),.40f-.115f*f});
    m.dir[f]=norm(mix(shut,lean(way(sweep[f]+.13f*bent,h)),o));
   }
   const V hip=turn({-168,j*62.f,-8});Leg &g=leg[i];g.a=hip;
   const V hang=turn({-420-60*s[LEGS],j*(96.f+20*s[LEGS]),-40-190*s[LEGS]}),down={-150+30*s[LEGS],j*118.f,-300};
   V foot=mix(hang,down,sat(s[LEGS]-1)+0.f);foot=mix(foot,V{-128,j*128.f,44-s[UNDER+2+i]},stand);
   const V d=foot-hip;const float l=mn(root_(d),(thigh+shin)*.99f),t=(thigh*thigh-shin*shin+l*l)/(2*l);const V n=norm(d);
   V out=mix(turn({.3f,j*.55f,-1}),V{1,j*.42f,.25f},mx(stand,.6f*sat(s[LEGS])));out=norm(out-n*dot(out,n));
   g.b=hip+n*t+out*root(mx(0,thigh*thigh-t*t));g.c=hip+n*l;
  }
 }
 V jewel()const{return head+ahead*64+crownUp*88;}
};
// Everything below draws. `real` puts a place in the actor's frame on the chart.
bool coded;float gone;
V real(V p){return ground+plainX*p.x+plainY*p.y+plainZ*p.z;}
V way(V d){return norm(plainX*d.x+plainY*d.y+plainZ*d.z);}
// Either a color, or for the surface shader light, part, and the place along
// (0 to 15) and around (0 to 255) that part.
U ink(int part,float j,float round,V n,V col){
 const float l=sat(dot(n,sun)*.62f+.38f+n.z*.10f);
 if(!coded)return tint(col,l*.92f+.06f);
 return U(255*l+.5f)|U(part*16+int(j))<<8|U(mx(0,mn(255,round*255+.5f)))<<16|0xff000000u;
}
struct Ring3 {V c;float w,up,down;};
// A skin over rings, in the actor's frame. Seams lie underneath.
void loft(Part part,const Ring3 *r,int n,V left,int along,int around,V top,V low){
 constexpr int A=28;static V at[16][A+1];static V mid[16];
 along=mn(15,farRig?mx(n-1,along*2/3):along);around=farRig?mn(10,around):around;around&=~1;
 for(int j=0;j<=along;j++){
  float t=float(j)*(n-1)/along;const int i=mn(n-2,int(t));t-=i;
  const Ring3 &a=r[i?i-1:0],&b=r[i],&d=r[i+1],&e=r[i+2<n?i+2:n-1];
  auto curve=[&](auto a,auto b,auto c,auto d){return b+((c-a)*.5f)*t+((a*2.f-b*5.f+c*4.f-d)*.5f)*(t*t)+((b*3.f-c*3.f+d-a)*.5f)*(t*t*t);};
  struct F{float v;F operator+(F o){return{v+o.v};}F operator-(F o){return{v-o.v};}F operator*(float s){return{v*s};}};
  auto num=[&](float a,float b,float c,float d){return mx(0,curve(F{a},F{b},F{c},F{d}).v);};
  const V c=curve(a.c,b.c,d.c,e.c);mid[j]=c;
  const float w=num(a.w,b.w,d.w,e.w),up=num(a.up,b.up,d.up,e.up),down=num(a.down,b.down,d.down,e.down);
  const V f=norm(mix(mix(b.c-a.c,d.c-b.c,.5f),mix(d.c-b.c,e.c-d.c,.5f),t)),x=norm(left-f*dot(left,f)),z=cross(f,x);
  for(int q=0;q<=around;q++){const float g=TAU*q/around-PI*.5f,u=cos1(g),v=sin1(g);at[j][q]=c+x*(-u*w)+z*(v*(v>0?up:down));}
 }
 static U old[A+1],now[A+1];static V was[A+1],cam[A+1];
 for(int j=0;j<=along;j++){
  for(int q=0;q<=around;q++){
   const int a=j?j-1:0,b=j<along?j+1:j,l=q?q-1:around-1,m=q<around?q+1:1;
   V nrm=norm(cross(at[j][l]-at[j][m],at[b][q]-at[a][q]));if(dot(nrm,at[j][q]-mid[j])<0)nrm=nrm*-1;
   nrm=way(nrm);const float lift=.5f-.5f*cos1(TAU*q/around);
   now[q]=ink(part,j,float(q)/around,nrm,mix(low,top,sm(.25f,.7f,lift)));cam[q]=modelCam(real(at[j][q]));
   if(q&&j){tri(was[q-1],cam[q-1],cam[q],old[q-1],now[q-1],now[q]);tri(was[q-1],cam[q],was[q],old[q-1],now[q],old[q]);}
  }
  for(int q=0;q<=around;q++){old[q]=now[q];was[q]=cam[q];}
 }
}
void bar(Part part,V a,V b,float r,float t,V left,V col,int around=8){Ring3 q[]={{a,r,r,r},{b,t,t,t}};loft(part,q,2,left,farRig?1:3,around,col,col*.8f);}
// A claw, a horn or a tooth: bends from a over m to b and ends in a point.
void hook(V a,V m,V b,float r,V left,V col,int around=8,Part part=CLAW){Ring3 q[]={{a,r,r,r},{mix(a,m,.6f),r*.84f,r*.84f,r*.84f},{m,r*.6f,r*.6f,r*.6f},{mix(m,b,.6f),r*.3f,r*.3f,r*.3f},{b,.2f,.2f,.2f}};loft(part,q,5,left,farRig?4:9,around,col,col*.7f);}
// One feather: a blade that bends over its length, with a rib down the middle.
void plume(V a,V d,V n,float len,float wide,float bend,V col){
 const V side=norm(cross(d,n));constexpr float W[]={.18f,.80f,1,.72f,.06f};const int rows=farRig?2:4;
 V l0,m0,r0;U cl,cm,cr;
 for(int i=0;i<=rows;i++){
  const float u=float(i)/rows,w=wide*W[i*4/rows];const V c=a+d*(len*u)+n*(bend*len*u*u),nn=way(norm(n-d*(1.6f*bend*u))),rib=c+n*(wide*.16f);
  const V l=modelCam(real(c-side*w)),m=modelCam(real(rib)),r=modelCam(real(c+side*w));const V tone=mix(col*.75f,col*1.25f,u);
  const U a0=ink(PLUME,15*u,0,nn,tone),b0=ink(PLUME,15*u,.5f,nn,tone*1.15f),c0=ink(PLUME,15*u,1,nn,tone);
  if(i){tri(l0,l,m,cl,a0,b0);tri(l0,m,m0,cl,b0,cm);tri(m0,m,r,cm,b0,c0);tri(m0,r,r0,cm,c0,cr);}
  l0=l;m0=m;r0=r;cl=a0;cm=b0;cr=c0;
 }
}
// The skin between the ribs: 16 rows from the first rib to the flank, each
// from the bone to the free edge. One sheet, seen from both sides.
void sheet(const Rig &g,int i,bool torn){
 const Arm &m=g.arm[i];const int j=i?1:-1;const float *s=g.s,o=s[OPEN],curl=mix(.02f,s[TIP],o);
 constexpr int S=10;const int each=farRig?2:3,rows=each*5,steps=farRig?5:S;static V at[16][S+1];
 const V hip=g.turn({-232,j*34.f,2});
 for(int r=0;r<=rows;r++){
  const int p=mn(3,r/each);const float w=p<3?float(r-p*each)/each:float(r-3*each)/(2*each),mid=sin1(PI*w);
  for(int q=0;q<=steps;q++){
   const float u=float(q)/steps*(1-mix(.05f,p<3?.15f:.30f,o)*mid);V c;
   if(p<3)c=mix(m.finger(p,u,curl),m.finger(p+1,u,curl),w);
   else{
    const V bone=w<.62f?mix(m.c,m.b,w/.62f):mix(m.b,g.turn({-60,j*70.f,20}),(w-.62f)/.38f);
    c=mix(bone,mix(m.finger(3,1,curl),hip,w),u)+(m.finger(3,u,curl)-mix(m.c,m.finger(3,1,curl),u))*(1-w);
   }
   at[r][q]=c+m.up*((s[PRESS]*o*(p<3?spars[p]:470)*.5f)*mid*sin1(PI*mn(1,.12f+.88f*u)));
  }
 }
 U old[S+1],now[S+1];V was[S+1],cam[S+1];const V skin=rgb(0x5a3038),pale=rgb(0x8a5a48);
 for(int r=0;r<=rows;r++){
  for(int q=0;q<=steps;q++){
   V n=norm(cross(at[r][q<steps?q+1:q]-at[r][q?q-1:q],at[r<rows?r+1:r][q]-at[r?r-1:r][q]));if(dot(n,m.up)<0)n=n*-1;
   n=way(n);const float u=float(q)/steps;
   // For the shader: which way the skin leans to the sun, not how bright it is.
   now[q]=coded?U(127.5f+127*dot(n,sun))|U((torn?TORN:SHEET)*16+r*15/rows)<<8|U(255*u)<<16|0xff000000u:tint(mix(skin,pale,.5f*u),.22f+.6f*ab(dot(n,sun)));
   cam[q]=modelCam(real(at[r][q]));
   if(r&&q&&!(torn&&q>2&&rand1(r*17+q*5+i)<.13f*q-.1f)){tri(was[q-1],cam[q-1],cam[q],old[q-1],now[q-1],now[q]);tri(was[q-1],cam[q],was[q],old[q-1],now[q],old[q]);}
  }
  for(int q=0;q<=steps;q++){old[q]=now[q];was[q]=cam[q];}
 }
 // A small sail before the elbow, from the neck to the wrist.
 const V a=g.turn({196,j*40.f,50}),b=m.c,c=m.b;const V n=way(m.up);
 V l0,l1;U i0=0,i1=0;for(int r=0;r<=5;r++){const float u=r/5.f;const V front=mix(a,b,u)-g.turn({mix(26,46,o)*sin1(PI*u),0,0}),back=u<.5f?mix(g.turn({120,j*72.f,44}),c,2*u):mix(c,b,2*u-1);
  const V p=modelCam(real(front)),q=modelCam(real(back));const U code=coded?U(127.5f+127*dot(n,sun))|U(SHEET*16+10)<<8:0;
  const U e=coded?code|200<<16|0xff000000u:tint(skin,.5f),f=coded?code|40<<16|0xff000000u:e;if(r){tri(l0,p,q,i0,e,f);tri(l0,q,l1,i0,f,i1);}l0=p;l1=q;i0=e;i1=f;}
}
}
void wings(float *q,int id,bool shaded){
 using namespace winged;
 const float *s=shapes[id],death=q[8];const bool alive=death<0;coded=shaded;gone=alive?0:sm(6.5f,13,death);
 if(!alive&&death>12.9f)return;
 const Rig g(s);const V L={0,1,0},slate=mix(rgb(0x27313d),rgb(0xe0a171),sm(.7f,0,q[7])*.4f),ash=rgb(0x9a8f7e),horn=rgb(0x6f6252),flame=rgb(0xc4512a),black=rgb(0x14171c),deep=rgb(0x4a1c1a);
 const V bodyLeft=g.turn(L);
 {Region part(id,0);
 // A deep keel for the flight muscles, narrow hips.
 Ring3 body[]={{g.turn({-262,0,14}),20,18,18},{g.turn({-205,0,14}),52,44,46},{g.turn({-110,0,12}),76,56,66},{g.turn({10,0,14}),98,66,98},{g.turn({115,0,24}),112,74,122},{g.turn({190,0,40}),84,62,88},{g.turn({245,0,50}),50,44,50}};
 loft(BODY,body,7,bodyLeft,15,28,slate,ash);
 Ring3 tail[9];constexpr float T[]={50,40,31,25,20,16,12,8,4};for(int i=0;i<9;i++)tail[i]={g.tail[i],T[i],T[i]*.9f,T[i]*.9f};
 loft(TAIL,tail,9,L,15,14,slate,ash);
 // A kite of skin and a fan of feathers at the end of the tail.
 const V back=norm(g.tail[8]-g.tail[6]),up=norm(cross(back,L)*-1+V{0,0,.001f});const V lift=dot(up,V{0,0,1})<0?up*-1:up,out=cross(lift,back);
 for(int i=-4;i<=4;i++){if(farRig&&i&1)continue;const float f=i*.17f;plume(g.tail[7],norm(back*cos1(f)+out*sin1(f)),lift,250-13*ab(i*1.f),25,.10f*sin1(s[WAVE]-2.8f),i&1?flame:slate*1.5f);}
 if(!farRig)for(int i=0;i<15;i++){const int a=i/2;const float f=i%2*.5f;const V r=norm(g.tail[a+1]-g.tail[a]),n=norm(cross(r,L)*-1),c=mix(g.tail[a],g.tail[a+1],f);const float t=mix(T[a],T[a+1],f);hook(c+n*(t*.6f),c+n*(t+15)+r*8,c+n*(t+27-i)+r*34,10-.5f*i,L,horn,6);}
 }
 {Region part(id,0);
 // A ruff of long feathers over the shoulders, darker toward the root.
 for(int ring=0;ring<(farRig?2:5);ring++){
  const float t=.02f+.085f*ring;const V c=g.along(t),r=norm(g.along(t+.03f)-c);const int n=farRig?9:17-ring;
  for(int i=0;i<n;i++){
   const float a=TAU*(i+.5f*(ring&1))/n,f=rand1(ring*31+i+9);V side=norm(bodyLeft-r*dot(bodyLeft,r)),up=cross(r,side);const V n0=side*cos1(a)+up*sin1(a);
   const float w=mix(82,52,ring/4.f),stir=.05f*sin1(s[WAVE]*1.7f+i*1.9f+ring);
   plume(c+n0*(w*.78f),norm(r*-1+n0*(.34f+stir+.12f*f)),n0,105+46*f-9*ring,19,-.10f,ring==4?flame:mix(slate*1.25f,ash,.12f*ring));
  }
 }
 }
 for(int i=0;i<2;i++){
  // Its wings are parts 2, the left, and 3. One that is shot to pieces is torn.
  const int part=i?2:3,j=i?1:-1;const bool torn=ruined[id]>>part&1;
  {Region wing(id,part);
  sheet(g,i,torn);const Arm &m=g.arm[i];const V l=norm(cross(m.up,m.c-m.b)),e=norm(m.b-m.a),f=norm(m.c-m.b);
  Ring3 arm[]={{m.a-e*52,40,38,38},{m.a,60,54,54},{mix(m.a,m.b,.45f),50,47,47},{m.b-e*8,34,34,34},{m.b+f*42,40,38,38},{mix(m.b,m.c,.5f),31,30,30},{m.c-f*8,23,23,23},{m.c+f*24,16,16,16}};
  loft(ARMS,arm,8,l,15,16,slate,slate*1.25f);
  const float curl=mix(.02f,s[TIP],s[OPEN]);
  for(int n=0;n<4;n++){
   Ring3 spar[6];for(int u=0;u<6;u++){const float w=(n?13.5f:21)*(1-.82f*root(u/5.f))+(u%5?1.5f:0);spar[u]={m.finger(n,u/5.f,curl),w,w,w};}
   loft(SPAR,spar,6,m.up,farRig?5:12,8,slate*1.15f,slate);
  }
  // Three hooked claws at the wrist. It walks on them.
  for(int n=0;n<3;n++){const V d=norm(mix(f*.7f+l*(.30f-.45f*n)-m.up*.2f,V{.86f,j*(.1f+.34f*(n-1)),-.10f},s[STAND]));const V a=m.c+d*12,b=a+d*52,down=mix(m.up*-1,V{0,0,-1},s[STAND]);
   bar(TOE,m.c,b,15,10,m.up,slate,8);hook(b,b+d*26+down*3,b+d*48+down*20,10.5f,m.up,black);}
  // Coverts: feathers that lie back from the arm over the root of the sail.
  if(alive&&!torn)for(int row=0;row<(farRig?1:2);row++)for(int n=0;n<(farRig?7:15);n++){
   const float u=(n+.5f*row+.3f)/(farRig?7.f:15.f),f0=rand1(n*7+row*61+i);const bool lower=u>.38f;const V at=lower?mix(m.b,m.c,(u-.38f)/.62f):mix(m.a,m.b,u/.38f);
   const V r=norm(mix(m.c-m.a,lower?m.c-m.b:m.b-m.a,.5f));V trail=norm(g.turn({-1,0,0}));trail=norm(mix(trail,V{-.75f,j*.05f,-.62f},s[STAND]));trail=norm(trail-r*(.8f*dot(trail,r)));V top=norm(m.up-trail*dot(m.up,trail));
   plume(at+top*(24-6*row),norm(trail+top*(.10f+.05f*f0)),top,(row?98:142)*(.85f+.3f*f0)*(1-.35f*u),18,-.06f,row?slate*1.7f:slate*1.2f);
  }
  }
  // Legs, feathered to the shin, with the feet of an eagle.
  const Leg &r=g.leg[i];Region leg(id,i?5:4);
  Ring3 thighs[]={{r.a+norm(r.a-r.b)*24,40,40,40},{r.a,56,58,58},{mix(r.a,r.b,.5f),45,48,48},{r.b,29,31,31},{mix(r.b,r.c,.35f),27,29,29},{mix(r.b,r.c,.8f),17,18,18},{r.c,18,18,18}};
  loft(LEG,thighs,7,L,15,14,slate,ash*.8f);
  const float hold=s[GRASP];
  for(int n=0;n<4;n++){
   // Three toes ahead, one behind. In the air they hang and close, before a strike they spread.
   const float a=n==3?PI:(n-1)*.52f;V d={cos1(a),sin1(a)*1.f,0};
   const V air=norm(norm(r.c-r.b)*(.75f-.3f*hold)+V{(n==3?-.55f:.55f),j*.0f+(n==3?0:(n-1)*.42f*hold+.10f*(n-1)),-.25f*hold});
   d=norm(mix(air,d,s[STAND]));const V under=mix(norm(cross(d,V{-d.y,d.x,.001f}))*-1,V{0,0,-1},s[STAND]);const V down=under.z>0?under*-1:under;
   const float len=n==3?54:n==1?96:84;const V knuckle=r.c+d*(len*.5f)-down*(12*s[STAND]),end=r.c+d*len+down*(s[STAND]*6+16*(1-s[STAND])*(1-hold));
   Ring3 toe[]={{r.c,15,15,15},{knuckle,14,14,14},{end,10,10,10}};loft(TOE,toe,3,L,farRig?2:7,8,horn*.7f,horn);
   hook(end,end+d*28+down*6,end+d*50+down*34,12.5f,L,black);
  }
 }
 {Region face(id,1);
 constexpr float N[]={56,48,42,38,35,33};Ring3 neck[6];for(int i=0;i<6;i++){neck[i]={g.along(i/5.f),N[i],N[i]*1.06f,N[i]*1.1f};}
 loft(NECK,neck,6,bodyLeft,15,18,slate,ash);
 if(!farRig)for(int i=3;i<11;i++){const float t=.40f+.055f*i;const V c=g.along(t),r=norm(g.along(t+.02f)-c),n=norm(cross(r,g.left)*-1);const V up=dot(n,g.crownUp)<0?n*-1:n;hook(c+up*30,c+up*50-r*14,c+up*(58+i)-r*44,8.5f,g.left,horn,6);}
 const V f=g.ahead,l=g.left,u=g.crownUp,h=g.head;const float gape=.05f+.62f*s[JAW];
 auto at=[&](float a,float b,float c){return h+f*a+l*b+u*c;};
 // The beak: long as a football field is wide, high at the root, hooked at the tip.
 Ring3 beak[]={{at(-66,0,2),20,18,18},{at(-34,0,8),46,40,34},{at(14,0,12),52,42,30},{at(66,0,12),41,36,20},{at(130,0,8),27,27,13},{at(210,0,1),18,19,9},{at(285,0,-7),11,12,8},{at(322,0,-19),5,6,10},{at(334,0,-30),.5f,.5f,.5f}};
 loft(BEAK,beak,9,l,15,20,horn*1.15f,ash);
 const V d=f*cos1(gape)-u*sin1(gape),e=u*cos1(gape)+f*sin1(gape),hinge=at(-18,0,-20);
 auto low=[&](float a,float b,float c){return hinge+d*a+l*b+e*c;};
 Ring3 jaw[]={{low(-30,0,2),30,18,18},{low(10,0,-1),44,14,25},{low(80,0,-2),33,9,20},{low(160,0,-1),19,7,14},{low(250,0,0),11,5,9},{low(306,0,2),5,3,5},{low(318,0,3),.5f,.5f,.5f}};
 loft(JAWS,jaw,7,l,14,16,horn,ash*.9f);
 // Throat and tongue, with the glow of what it holds back.
 Ring3 gullet[]={{hinge-f*24+u*8,26,14,14},{hinge+mix(f,d,.5f)*30+u*7,32,11,10},{low(120,0,9),14,4,5},{low(196,0,10+16*s[JAW]),6,2.5f,3}};
 {const int from=count;loft(GULLET,gullet,4,l,8,10,deep,deep);(void)from;}
 if(s[GLOW]>.02f&&alive)jewel(real(hinge+mix(f,d,.5f)*42+u*10),V{26,24,13}*s[GLOW],V{255,150,60},8);
 // Teeth that lock outside the lip.
 if(!farRig)for(int i=0;i<9;i++)for(int j=-1;j<=1;j+=2){
  const float x=62+27.f*i,w=mix(39,10,sm(40,300,x)),z=11+3*sin1(i*2.1f);hook(at(x,j*w*.86f,mix(4,-6,i/8.f)),at(x+3,j*w,-9-z*.5f),at(x-3,j*w*.95f,-14-z*1.5f),4.6f,f,ash*1.25f,5,TOOTH);
  if(i<8)hook(low(x+30,j*w*.72f,2),low(x+33,j*w*.98f,8+z*.4f),low(x+30,j*w*.96f,14+z*1.2f),4.2f,f,ash*1.25f,5,TOOTH);
 }
 // The crest: one tall blade that sweeps back, and a lesser one below it.
 Ring3 crest[]={{at(92,0,34),5,12,14},{at(40,0,58),9,24,26},{at(-20,0,86),11,40,40},{at(-98,0,122),9,42,34},{at(-190,0,150),6,30,20},{at(-282,0,160),3,13,9},{at(-330,0,156),.4f,.4f,.4f}};
 loft(CREST,crest,7,l,15,14,flame,flame*.8f);
 for(int j=-1;j<=1;j+=2){
  hook(at(-40,j*34.f,26),at(-104,j*62.f,40),at(-176,j*74.f,26),14,u,horn);
  if(!farRig)hook(at(-46,j*40.f,4),at(-92,j*62.f,2),at(-138,j*70.f,-16),9.5f,u,horn);
  // Brow, eye and a slit that finds whoever it looks at.
  Ring3 brow[]={{at(58,j*37.f,30),4,4,4},{at(30,j*49.f,36),9,8,8},{at(-8,j*52.f,35),10,9,9},{at(-44,j*44.f,30),4,4,4}};loft(BEAK,brow,4,u,8,8,black,black);
  const float keen=s[KEEN],lid=blink({q,id,q[6],0,0,0,0,true})*(alive?1:0);const V p=at(26,j*46.f,18);
  axisX=way(f)*k;axisY=way(l)*k;axisZ=way(u)*k;
  if(lid>.02f){jewel(real(p),{13,7,(8+3*keen)*lid},{255,176+40*keen,46},9);
   const int from=count;const V o=real(p+l*(j*6.f)+f*2);rod(o-axisZ*(7*lid),o+axisZ*(7*lid),k*(2.6f-.9f*keen),k*(2.6f-.9f*keen),rgb(0x0a0604),6);shine(from);}
  axisX=plainX;axisY=plainY;axisZ=plainZ;
 }
 // The ruby sits in a claw of horn on the crest, clear on every side.
 {const V old=origin;Stance none={q,id,q[6],q[9],0,0,0,alive};axisX=way(f)*k;axisY=way(l)*k;axisZ=way(u)*k;origin=real(h);crown(real(g.jewel()),id,alive,none);origin=old;axisX=plainX;axisY=plainY;axisZ=plainZ;}
 }
 // What its wings blow off the ground.
 if(s[DUST]>.03f)for(int i=0;i<(farRig?8:18);i++){
  const float f=rand1(i+61),a=TAU*(i+f)/18,u=T*.23f+rand1(i+5),w=u-fl(u),r=(170+720*w)*(.7f+.5f*f);
  V p=ground+(plainX*cos1(a)+plainY*sin1(a))*r+modelTile;p.z=elevation(p.x,p.y)+k*(14+90*w*f);
  puff(p-modelTile,k*(54+130*w),.55f*s[DUST]*sm(0,.12f,w)*sm(1,.55f,w),mix(soil,sand,.35f+.4f*f));
 }
}
// The same joints as solid shapes. The skin of the wings lets everything pass,
// as it gives way.
template<class F> void wingBones(const float *q,int id,F &part){
 using namespace winged;const float *s=shapes[id];const Rig g(s);auto add=[&](V a,V b,float r,float t,int of){part(real(a),real(b),r,t,of);};
 add(g.turn({-200,0,14}),g.turn({10,0,10}),50,86,0);add(g.turn({10,0,10}),g.turn({190,0,38}),90,72,0);
 for(int i=0;i<8;i+=2)add(g.tail[i],g.tail[i+2],46-5*i,36-5*i,0);
 add(g.nape[0],g.along(.5f),54,40,1);add(g.along(.5f),g.head,40,44,1);add(g.head,g.head+g.ahead*300,44,12,1);
 for(int i=0;i<2;i++){
  const Arm &m=g.arm[i];const Leg &r=g.leg[i];const int of=i?2:3,leg=i?5:4;const float curl=mix(.02f,s[TIP],s[OPEN]);
  add(m.a,m.b,56,34,of);add(m.b,m.c,38,24,of);add(m.c,m.finger(0,.5f,curl),20,14,of);add(m.finger(0,.5f,curl),m.finger(0,1,curl),14,6,of);
  add(r.a,r.b,54,30,leg);add(r.b,r.c,28,20,leg);add(r.c-V{40,0,0}*s[STAND],r.c+V{90,0,0}*s[STAND],24,20,leg);
 }
}
// For the page: where the head, the jewel, a rider's place behind the ruff and
// both wing tips are, around the actor at size one, for the shape in wingIn.
float wingIn[96],wingOut[21];
API(wingPose) float* wingPose(){return wingIn;}
API(wingPlaces) float* wingPlaces(){
 using namespace winged;const Rig g(wingIn);const V at[]={g.head+g.ahead*60,g.jewel(),g.turn({150,0,104}),g.arm[1].finger(0,.8f,wingIn[TIP]),g.arm[0].finger(0,.8f,wingIn[TIP]),g.leg[0].c,g.leg[1].c};
 for(int i=0;i<7;i++){wingOut[3*i]=at[i].x;wingOut[3*i+1]=at[i].y;wingOut[3*i+2]=at[i].z;}
 return wingOut;
}
