// The masked trolls of Pinecrest Green, after the staff bearer in the Cinema
// short (source/cinema-cast.h). They stand in for the village residents and
// use the same joints, footing, reactions and trail state. Every length is in
// the film's metre-scale units. Frame::s brings it to the size of the troll.
namespace trolls {
using people::Frame;
using people::strand;
using figure::Band;
// Players can switch back to the human residents in Settings.
int village=1;
API(villageTrolls) void villageTrolls(int on){village=on;}
struct Look {U skin,paint,edge,hair,scarf,tunic,hem,iris,glow,gem;float size,broad;};
constexpr Look folk[]={
 {0xb8453a,0x2b2632,0xe8d3a4,0x17131f,0x3a3550,0x4a2230,0xd8a33e,0xff5a2a,0xffd35a,0xff8a3c,.95f,1.14f}, // Sentinels
 {0x3f9c87,0x9a3f24,0xf07f2e,0x22264a,0xc8322c,0x35357a,0xb8582c,0xff7a1c,0xffe95e,0x2fd6cc,.86f,1.f},  // Mira, the film's staff bearer
 {0x7fa03c,0x6b3420,0xf3b23a,0x3b2017,0x2f7f6a,0x5b3a24,0xd9722c,0xffa01e,0xfff07a,0x5fe07a,.90f,1.10f}, // Rowan
 {0x9558ae,0x2f2c66,0xd57fc0,0x2c1f5c,0xf0ab38,0x7b3226,0xc23a36,0x27e0c0,0xb8fff0,0xff5562,.82f,.92f}  // Ivo, after the small accomplice
};
constexpr V gold=rgb(0xf5ae40),bronze=rgb(0xa8562b),bone=rgb(0xffe8b8),dark=rgb(0x1c1024),wood=rgb(0x7b3220),
 honey=rgb(0xd86f2a),leather=rgb(0x4a2436),ember=rgb(0xc8322c);
struct Axes {V x=axisX,y=axisY,z=axisZ;~Axes(){axisX=x;axisY=y;axisZ=z;}};
// One troll at a time: how finely round parts are cut.
int fine=2;
int cut(int n){return fine>1?n:fine?mx(5,n*.70f):5;}
// The far side of a rounded part is skipped for one troll at a time, like the
// limbs in figure.h, so a close troll costs about as much as two neighbours.
void ball(const Frame &g,V at,V size,V col,int n=11){
 n=cut(n);const int rows=n>9?6:n>6?4:3;
 const V c=g.at(at.x,at.y,at.z),l=g.r*(size.x*g.s),t=g.f*(size.y*g.s),u=g.u*(size.z*g.s);
 const V nl=g.r*(1/size.x),nt=g.f*(1/size.y),nu=g.u*(1/size.z);
 if(bodyChip::open()&&n<bodyChip::sizes){bodyChip::oval(c,size,l,t,u,col,n,bodyChip::Ball);return;}
 Corner band[7]={};
 for(int i=0;i<=n;i++){
  const float a=TAU*(i%n)/n,cx=cos1(a),sx=sin1(a);
  const V dir=l*cx+t*sx,out=nl*cx+nt*sx;Corner last={},old={};
  for(int j=0;j<=rows;j++){
   const float b=PI*j/rows-PI*.5f,w=j==0||j==rows?0:cos1(b),h=sin1(b);
   const V m=norm(out*w+nu*h);Corner q=bead(c+dir*w+u*h,sheen(m,col),m);
   if(i&&j){if(j>1)soft(old,last,q);if(j<rows)soft(old,q,band[j]);}
   old=band[j];band[j]=last=q;
  }
 }
}
void tube(V a,V b,float r,float end,V col,int n){
 const V d=b-a,f=norm(d),l=figure::across(V{.31f,.87f,.2f},f,V{0,0,1}),t=cross(f,l),slope=f*((r-end)/mx(.0001f,root(dot(d,d))));
 n=cut(n);
 if(r>0&&bodyChip::open()&&n<bodyChip::sizes){bodyChip::tube(a,b,l,r,end,col,n);return;}
 Corner p={},q={};
 for(int i=0;i<=n;i++){
  const float e=TAU*(i%n)/n;const V v=l*cos1(e)+t*sin1(e),m=norm(v+slope);const U ink=sheen(m,col);
  Corner x=bead(a+v*r,ink,m),y=bead(b+v*end,ink,m);
  if(i){if(r>0)soft(p,x,q);if(end>0)soft(q,x,y);}
  p=x;q=y;
 }
}
void stick(const Frame &g,V a,V b,float r,float end,V col,int n=9){
 tube(g.at(a.x,a.y,a.z),g.at(b.x,b.y,b.z),r*g.s,end*g.s,col,n);
}
// A tapering curve: horns, tusks, locks and brows.
void curve(const Frame &g,V a,V b,V c,V d,float r0,float r1,V col,V light,int sides=9,float belly=0){
 V p[7];float w[7];const int n=fine>1?7:5;
 for(int i=0;i<n;i++){
  float t=float(i)/(n-1),q=1-t;
  V v=a*(q*q*q)+b*(3*q*q*t)+c*(3*q*t*t)+d*(t*t*t);
  p[i]=g.at(v.x,v.y,v.z);w[i]=g.s*mx(.0015f,mix(r0,r1,t)+belly*4*t*q);
 }
 strand(p,w,n,col,light,cut(sides));
}
// A long flat leaf, used for ears.
void leaf(const Frame &g,V a,V b,float w,float d,V col,V tip){
 V p=g.at(a.x,a.y,a.z),q=g.at(b.x,b.y,b.z)-p;float len=root(dot(q,q)),s=g.s;V axis=norm(q);
 Band r[]={{0,w*.62f*s,d*s,0,col},{.18f*len,w*.94f*s,d*1.05f*s,0,col},{.36f*len,w*s,d*.9f*s,0,col},{.62f*len,w*.68f*s,d*.6f*s,0,mix(col,tip,.35f)},{.86f*len,w*.24f*s,d*.3f*s,0,mix(col,tip,.8f)},{len,0,0,0,tip}};
 figure::loft(p,axis,figure::across(g.u,axis,g.f),r,6,cut(11));
}
// Which sheet of a troll, for its key. People have the numbers below.
enum Piece {Mask=32,Scarf};
struct Mood {V gaze;float blink,jaw,roar,shock,wag;};
// Carved mask over a troll's own snout, jaw and ears. The jaw is hinged and
// the eyes behind the mask look, narrow and widen.
void head(const Look &l,const Frame &g,const Mood &m){
 const V skin=rgb(l.skin),paint=rgb(l.paint),edge=rgb(l.edge),hair=rgb(l.hair),shine=mix(hair,rgb(0x7f8cff),.30f);
 const V gem=rgb(l.gem),blush=mix(skin,ember,.34f),inner=mix(edge,ember,.30f),deep=skin*.72f;
 const bool close=fine>1;
 ball(g,{0,-.03f,.01f},{.335f,.300f,.340f},skin,12);
 const float gape=.030f+.125f*m.jaw;
 // Lower jaw with a lip, a tongue and two rows of teeth.
 ball(g,{0,.190f,-.215f-gape},{.285f,.200f,.125f},skin,12);
 ball(g,{0,.300f,-.175f-.62f*gape},{.235f,.118f,.060f+.60f*gape},dark,11);
 if(fine){
  ball(g,{0,.350f,-.212f-gape},{.125f,.075f,.026f+.10f*gape},ember,9);
  curve(g,{-.232f,.215f,-.158f-gape*.8f},{-.17f,.445f,-.205f-gape},{.17f,.445f,-.205f-gape},{.232f,.215f,-.158f-gape*.8f},.030f,.030f,skin,mix(skin,bone,.12f),9);
  for(int i=-2;i<=2;i++){
   float x=.066f*i;
   curve(g,{x,.398f-.012f*i*i,-.112f},{x,.412f-.012f*i*i,-.130f},{x,.412f-.012f*i*i,-.150f},{x*.98f,.404f-.012f*i*i,-.178f-.014f*(i&1)},.026f,.004f,bone,rgb(0xffffff),6);
   if(close&&i)curve(g,{x*.82f,.372f,-.206f-gape},{x*.82f,.378f,-.190f-gape},{x*.82f,.378f,-.175f-gape},{x*.82f,.374f,-.158f-gape},.018f,.003f,bone,rgb(0xffffff),6);
  }
 }
 // The mask: one carved shell with sockets, a brow ridge and painted bands.
 const int nu=close?24:12,nv=close?11:6;
 people::sheet(g,people::Key().with(Mask).with(l.paint).with(l.edge).with(nu),nu,nv,{0,.02f,.03f},[&](int i,int j,V &c,float){
  float a=(2.f*i/nu-1)*1.62f,b=mix(-.44f,1.50f,float(j)/nv);
  float x=.372f*cos1(b)*sin1(a),y=.112f+.245f*cos1(b)*cos1(a),z=.024f+.356f*sin1(b),s=ab(x);
  float socket=people::bump(s-.155f,.085f)*people::bump(z-.060f,.075f),ridge=people::bump(s-.150f,.17f)*people::bump(z-.190f,.040f),mid=people::bump(x,.045f);
  y+=-.040f*socket+.034f*ridge+.022f*mid*sm(-.1f,.1f,z)*sm(.32f,.2f,z);
  c=mix(paint,edge,mid*sm(.02f,.10f,z)*.85f);
  c=mix(c,edge,.62f*people::bump(z-.255f-.10f*s,.016f)*sm(.05f,.10f,s));
  c=mix(c,edge,.50f*people::bump(z-.305f-.10f*s,.012f)*sm(.05f,.10f,s));
  c=mix(c,dark,.75f*socket*socket)*(1-.22f*sm(.0f,-.12f,z));
  return V{x,y,z};
 },false);
 if(fine)for(int k=-1;k<=1;k+=2) // Gilded edge around the face.
  curve(g,{.0f,.092f,.386f},{.330f*k,.080f,.400f},{.470f*k,.092f,.060f},{.310f*k,.150f,-.140f},.017f,.019f,gold,rgb(0xffdf8e),7);
 for(int k=-1;k<=1;k+=2){
  // Pointed ears swing a little behind the head.
  const V base={.275f*k,-.02f,.0f},tip={(.600f+.02f*m.roar)*k,-.150f-.05f*m.shock,.150f+.07f*m.shock+.022f*m.wag*k-.04f*m.roar};
  leaf(g,base,tip,.108f,.036f,skin,deep);
  if(fine)leaf(g,base+V{.04f*k,.030f,.004f},mix(base,tip,.80f)+V{0,.020f,0},.062f,.018f,inner,inner*.8f);
  if(close){
   V stud={.385f*k,.012f,-.060f},drop={(.392f+.02f*m.wag)*k,.016f+.02f*m.wag,-.205f};
   ball(g,stud,{.034f,.030f,.034f},gold,9);stick(g,stud,drop,.010f,.008f,gold,6);
   ball(g,drop,{.032f,.030f,.056f},gem,9);ball(g,drop+V{0,0,.050f},{.026f,.025f,.016f},gold,8);
  }
  // Horns: a banded root, a gilded bend and a pale point.
  const V a={.235f*k,-.02f,.215f},b={.400f*k,-.05f,.215f},c={.560f*k,-.07f,.290f},d={.520f*k,-.03f,.570f};
  curve(g,a,b,c,d,.112f,.004f,bone,rgb(0xfffaf0),11,.012f);
  auto along=[&](float t){float q=1-t;return a*(q*q*q)+b*(3*q*q*t)+c*(3*q*t*t)+d*(t*t*t);};
  stick(g,along(0),along(.13f),.128f,.120f,bronze,11);
  if(fine)for(int i=0;i<3;i++){float t=.13f+.115f*i;stick(g,along(t),along(t+.055f),.121f-.014f*i,.117f-.014f*i,i==1?ember:gold,11);}
  // Cheeks with painted strokes.
  const V cheek={.285f*k,.225f,-.070f};
  ball(g,cheek,{.106f,.090f,.120f},edge,11);
  if(fine)for(int i=0;i<3;i++){
   float z=.040f-.040f*i;
   curve(g,cheek+V{.072f*k,.050f,z+.018f},cheek+V{.030f*k,.094f,z+.008f},cheek+V{-.010f*k,.100f,z-.002f},cheek+V{-.052f*k,.080f,z-.012f},.007f,.003f,i==1?bone:ember,i==1?bone:ember,6,.007f);
  }
  // Tusks rise from the jaw.
  const V tusk={.196f*k,.345f,-.205f-gape*.9f};
  curve(g,tusk,tusk+V{.045f*k,.060f,.030f},tusk+V{.062f*k,.075f,.110f},tusk+V{.030f*k,.050f,.190f},.046f,.003f,bone,rgb(0xffffff),9);
  if(close)stick(g,tusk+V{.006f*k,.012f,.006f},tusk+V{.024f*k,.034f,.026f},.052f,.049f,gold,9);
  // Eyes: dark rim, glowing ball, slit pupil and a highlight.
  const float open=mx(.06f,(1-m.blink)*(1+.40f*m.shock-.16f*m.roar));
  const V eye={.155f*k,.302f,.058f};
  ball(g,eye,{.128f,.060f,.112f},dark,12);
  ball(g,eye+V{0,.024f,0},{.108f,.056f,.090f*open},rgb(l.iris),12);
  const V look={mx(-.030f,mn(.030f,.05f*dot(m.gaze,g.r))),0,mx(-.022f,mn(.022f,.05f*dot(m.gaze,g.u)))};
  const V pupil=eye+look+V{0,.054f,0};
  ball(g,pupil,{.066f,.030f,.072f*open},rgb(l.glow),11);
  if(fine){
   ball(g,pupil+V{0,.016f,0},{.020f,.018f,.060f*open},dark,9);
   ball(g,pupil+V{.024f,.028f,.030f*open},{.013f,.008f,.013f*open},rgb(0xffffff),7);
  }
  // Heavy brows do most of the acting.
  const float in=.118f+.120f*m.shock-.012f*m.roar,out=.215f+.020f*m.shock+.020f*m.roar;
  curve(g,{.030f*k,.395f,in},{.110f*k,.420f,in+.050f},{.230f*k,.365f,out},{.345f*k,.225f,out-.010f},.032f,.010f,hair,shine,9,.014f);
  if(close)curve(g,{.040f*k,.398f,in+.042f},{.120f*k,.415f,in+.096f},{.230f*k,.360f,out+.040f},{.330f*k,.235f,out+.024f},.010f,.004f,gold,rgb(0xffdf8e),6);
 }
 // Snout.
 stick(g,{0,.330f,.150f},{0,.415f,-.045f},.036f,.058f,edge,10);
 ball(g,{0,.410f,-.066f},{.118f,.092f,.066f},skin,12);
 for(int k=-1;k<=1;k+=2){
  ball(g,{.074f*k,.418f,-.072f},{.052f,.060f,.046f},mix(skin,blush,.35f),9);
  if(fine)ball(g,{.052f*k,.484f,-.082f},{.024f,.016f,.018f},dark,8);
 }
 // Sun jewel.
 if(fine)for(int j=0;j<8;j++){
  float a=TAU*j/8;V ray={cos1(a),0,sin1(a)};
  stick(g,V{0,.300f,.300f}+ray*.050f,V{0,.300f,.300f}+ray*(j&1?.092f:.116f),.015f,.002f,gold,5);
 }
 ball(g,{0,.292f,.300f},{.064f,.040f,.064f},gold,11);
 ball(g,{0,.320f,.300f},{.042f,.026f,.042f},gem,10);
 // Swept mane.
 for(int row=0;row<(close?2:1);row++)for(int j=-3;j<=3;j++){
  float x=j*.088f,z=.325f-.013f*j*j-.11f*row,y=-.02f-.13f*row;
  float sway=.020f*m.wag*(1+row);
  curve(g,{x,y,z},{x*1.2f,y-.10f,z+.115f-.02f*row},{x*1.35f+sway,y-.29f,z+.075f-.06f*row},{x*1.42f+sway,y-.40f,z-.125f-.10f*row},.070f,.004f,hair,shine,8,.012f);
 }
}
// The boar carving that the film fits onto the staff, with its socket below.
void boar(const Look &l,const Frame &g){
 stick(g,{0,0,-.300f},{0,0,-.150f},.082f,.150f,bronze,11);
 stick(g,{0,0,-.306f},{0,0,-.262f},.100f,.104f,gold,11);stick(g,{0,0,-.318f},{0,0,-.306f},.030f,.100f,gold*.8f,11);
 ball(g,{0,0,0},{.250f,.205f,.222f},honey,12);
 ball(g,{0,.190f,-.050f},{.140f,.112f,.098f},wood,11);
 if(fine)ball(g,{0,.262f,-.048f},{.108f,.048f,.076f},mix(wood,ember,.30f),10);
 for(int k=-1;k<=1;k+=2){
  leaf(g,{.140f*k,-.01f,.110f},{.300f*k,-.06f,.360f},.088f,.040f,wood,dark);
  if(fine)leaf(g,{.148f*k,.022f,.120f},{.284f*k,-.022f,.325f},.050f,.022f,ember,ember);
  ball(g,{.132f*k,.150f,.052f},{.062f,.040f,.058f},dark,9);
  ball(g,{.138f*k,.176f,.052f},{.034f,.020f,.036f},gold,8);
  if(fine)curve(g,{.056f*k,.205f,.088f},{.110f*k,.205f,.110f},{.160f*k,.170f,.130f},{.214f*k,.110f,.170f},.026f,.006f,wood*.7f,wood,7);
  curve(g,{.100f*k,.205f,-.128f},{.200f*k,.270f,-.130f},{.245f*k,.270f,-.040f},{.200f*k,.235f,.065f},.040f,.003f,bone,rgb(0xffffff),8);
  if(fine)ball(g,{.044f*k,.306f,-.046f},{.020f,.012f,.028f},dark,7);
 }
 ball(g,{0,.176f,.132f},{.040f,.026f,.042f},rgb(l.gem),9);
 if(fine)for(int i=0;i<4;i++){float y=.10f-.085f*i;curve(g,{0,y,.180f},{0,y-.01f,.240f},{0,y-.03f,.280f},{0,y-.075f,.330f-.02f*i},.034f,.003f,ember,rgb(0xff8a4a),7);}
}
// Grip is a point on the shaft, below is how much of the shaft hangs under it.
void staff(const Look &l,const Frame &body,V grip,V up,V ahead,float below,float wag){
 Frame g={grip,{},{},norm(up),body.s};
 g.f=figure::across(ahead,g.u,body.f);g.r=norm(cross(g.f,g.u));
 const float low=-below,top=low+1.62f;
 stick(g,{0,0,low},{0,0,top},.040f,.034f,wood,10);
 for(int k=0;k<2;k++)stick(g,{0,0,k?top-.10f:low},{0,0,k?top-.01f:low+.09f},.050f,.050f,gold,10);
 if(fine){
  for(int i=0;i<7;i++)stick(g,{0,0,-.155f+.045f*i},{0,0,-.115f+.045f*i},.046f,.046f,i&1?bronze:honey,9);
  // A ribbon trails from below the carving.
  people::sheet(g,people::passing,2,5,{0,.3f,top-.3f},[&](int i,int j,V &c,float){
   float v=j/5.f,w=.060f*(1-.35f*v)*(i-1);c=mix(ember,rgb(l.scarf),.4f)*(1-.12f*(i==1));
   return V{.040f+.10f*v+.055f*v*sin1(T*2.3f+v*4)+.08f*wag*v,-.03f-.05f*v+.02f*(i==1),top-.17f-.36f*v+w};
  },false);
 }
 Frame h=g;h.p=g.at(0,0,top+.255f);boar(l,h);
}
// Weight, stride and mood of one resident troll. Arguments follow resident().
void draw(const Look &l,int i,int kind,const float *pose,float cycle,float x,float y,float z,float grow,float d,bool fallen,float stride,V viewer,float brace,int detail){
 const bool guard=kind==3;
 // A troll carries more detail than a person, so its finest cut stays closer.
 fine=detail>1&&d>people::closeUp()*.62f?1:detail;
 const float k=l.size,own=kind*1.7f+(guard?i:0);
 const float t=fallen?0:T,gait=fallen?0:stride,still=1-gait;
 const float lift=fallen?0:pose[0],cheer=fallen?0:pose[1],duck=fallen?0:pose[2];
 const float pace=sin1(cycle)*gait,step=cos1(cycle)*gait;
 const float breath=fallen?0:sin1(t*1.7f+own);
 // Every so often a resting troll knocks its staff on the ground and grunts.
 const float beat=t*.085f+own*.37f,knock=beat-fl(beat),calm=still*(1-cheer)*(1-duck)*(1-lift)*!fallen;
 const float raise=calm*(sm(.02f,.055f,knock)-sm(.062f,.072f,knock)),thud=calm*sm(.066f,.074f,knock)*sm(.115f,.078f,knock);
 const float hop=cheer*ab(sin1(t*6.2f));
 const float lean=(still*(1-duck)*(1-cheer)*sin1(t*.43f+own))*(fallen?0:1);
 const V r=norm(axisY)*-1,f=norm(axisX),u=norm(axisZ);
 const float s=k*grow;
 const Frame root0={pos(0,0,0),r,f,u,s};
 // A low, rolling walk: the hips swing over the standing foot.
 const float bob=.040f*pace*pace-.030f*gait+.010f*breath-.300f*duck-.018f*brace+.075f*hop-.030f*thud;
 V hip=root0.at(-.050f*step+.036f*lean,-.030f-.05f*duck,.835f+bob);
 const float stoop=.17f+.10f*gait+.30f*duck-.20f*cheer+.05f*thud;
 const weather::Felt air=fallen||d>45?weather::Felt{}:weather::felt(x,y,z);
 V spine=norm(u+f*stoop+r*(.045f*lean-.060f*step)-air.way*(air.push*(.24f+.05f*sin1(t*1.9f+own))));
 const float turn=-.24f*pace+.07f*lean;
 V side=norm(r*cos1(turn)+f*sin1(turn));
 Frame b={hip,{},norm(cross(spine,side)),spine,s};b.r=norm(cross(b.f,spine));
 const V skin=rgb(l.skin),tunic=rgb(l.tunic),scarf=rgb(l.scarf),hem=rgb(l.hem),gem=rgb(l.gem),pale=mix(skin,bone,.22f);
 const float w=l.broad;
 if(!fallen)contact(x,y,.40f*k,.31f*k,d,z,rgb(0x464635),true);
 const V pelvis=norm(r*cos1(turn*.6f)-f*sin1(turn*.6f));
 for(int j=-1;j<=1;j+=2){ // +1 is the troll's left
  const float swing=mx(0,j*step),fore=.30f/k*j*pace;
  V foot=root0.at(-j*(.205f+.02f*still)*w,fore+(j>0?.05f:-.03f)*still,.118f+swing*swing*.22f+.09f*hop);
  if(d<32&&!fallen)foot.z=bootSupport(foot,f,z,.34f,swing,d)+(.118f+swing*swing*.22f+.09f*hop)*s;
  const float roll=grove::bootRoll(.34f*j*pace-.01f,fallen?0:sat(gait*1.4f));
  const V ahead=norm(f-r*(.34f*j)),toe=ahead*cos1(roll)+u*sin1(roll);
  if(roll<0)foot=foot-u*(.13f*s*sin1(roll));
  const V top=hip-pelvis*(.165f*w*j*s)-u*(.04f*s);
  const V knee=people::bent(top,foot,.415f*s,ahead-r*(.32f*j));
  figure::limb(top,knee,toe,.146f*w*s,.106f*s,1.03f,-.008f*s,tunic*.72f,tunic*.66f,cut(12));
  figure::limb(knee,foot,toe,.098f*s,.074f*s,1.16f,-.016f*s,skin,skin*.94f,cut(11));
  const V shin=norm(knee-foot);
  Frame n={knee,norm(cross(toe,shin)),toe,shin,s};
  ball(n,{0,.040f,.0f},{.108f,.090f,.122f},leather,10);
  if(fine>1){ball(n,{0,.118f,.0f},{.052f,.026f,.058f},gold,9);}
  tube(mix(knee,foot,.50f),foot,.118f*s,.108f*s,leather,11);
  tube(mix(knee,foot,.46f),mix(knee,foot,.57f),.127f*s,.125f*s,gold,11);
  figure::boot(foot,toe,shin,r,1.42f*s,leather,leather*.55f,mix(leather,skin,.12f));
  if(fine){
   Frame q={foot,norm(cross(toe,u)),toe,norm(cross(norm(cross(toe,u)),toe)),s};
   for(int c=-1;c<=1;c++)curve(q,{c*.068f,.225f-.02f*c*c,-.052f},{c*.074f,.285f-.02f*c*c,-.030f},{c*.078f,.325f-.02f*c*c,-.055f},{c*.080f,.350f-.02f*c*c,-.100f},.034f,.003f,bone,rgb(0xffffff),7);
  }
 }
 // Barrel chest over a belted tunic.
 {
  const float puff=.006f*breath+.02f*cheer;
  Band q[]={{-.16f*s,.285f*w*s,.235f*s,0,tunic},{-.04f*s,.300f*w*s,.250f*s,.010f*s,tunic},{.08f*s,.292f*w*s,.248f*s,.014f*s,tunic},{.20f*s,.312f*w*s,(.250f+puff)*s,.010f*s,tunic*1.06f},
   {.30f*s,.345f*w*s,(.262f+puff)*s,.004f*s,tunic*1.1f},{.30f*s,.352f*w*s,(.270f+puff)*s,.004f*s,hem},{.335f*s,.360f*w*s,(.268f+puff)*s,.002f*s,hem},{.335f*s,.348f*w*s,(.254f+puff)*s,0,skin},
   {.42f*s,.350f*w*s,(.250f+puff)*s,-.006f*s,skin},{.50f*s,.290f*w*s,.215f*s,-.020f*s,skin},{.57f*s,.190f*s,.170f*s,-.010f*s,skin},{.68f*s,.150f*s,.150f*s,.030f*s,skin}};
  const V across=b.r*(dot(cross(b.u,b.r),b.f)>0?1.f:-1.f);
  figure::loft(b.p,b.u,across,q,12,cut(16));
  Band e[]={{.015f*s,.300f*w*s,.250f*s,.012f*s,leather},{.02f*s,.326f*w*s,.276f*s,.012f*s,leather},{.105f*s,.322f*w*s,.274f*s,.014f*s,leather*1.12f},{.11f*s,.29f*w*s,.246f*s,.014f*s,leather}};
  figure::loft(b.p,b.u,across,e,4,cut(16));
 }
 // Pointed panels swing against the stride. Each ends in a bell.
 for(int n=0;n<(fine?10:7);n++){
  const int many=fine?10:7;const float a=(n+.5f)*TAU/many,c=cos1(a),q=sin1(a);
  const float sway=.055f*pace*q+.020f*sin1(t*1.6f+n*1.9f)+.06f*hop*sin1(n*2.f);
  const V col=n&1?ember:hem;
  auto at=[&](float side,float v){
   float o=1.02f+.46f*v+.13f*sin1(v*PI),e=a+side*(1-v)*PI/many*1.10f;
   return V{(.312f*w*o)*sin1(e)+sway*v,.012f+(.262f*o)*cos1(e)-.09f*step*v*.4f,.050f-.300f*v+.02f*(n&1)*v};
  };
  people::sheet(b,people::passing,2,fine>1?4:2,{0,0,-.1f},[&](int i,int j,V &k,float){float v=j/(fine>1?4.f:2.f);k=col*(i==1?1.10f:.92f)*(1-.18f*v);V p=at(i-1,v*.985f);return i==1?p+V{q,c,0}*(.016f*(1-v)):p;},false);
  if(fine>1){V p=at(0,1);Frame g=b;g.p=b.at(p.x,p.y,p.z);ball(g,{},{.026f,.026f,.032f},gold,8);}
 }
 // Crossed straps meet under a jewelled clasp.
 if(fine)for(int j=-1;j<=1;j+=2){
  curve(b,{.245f*w*j,.120f,.520f},{.225f*w*j,.330f,.420f},{.030f*j,.335f,.250f},{-.235f*w*j,.205f,.095f},.036f,.032f,leather,leather*1.3f,8);
  curve(b,{.245f*w*j,.040f,.535f},{.225f*w*j,-.300f,.420f},{.030f*j,-.335f,.250f},{-.235f*w*j,-.180f,.095f},.036f,.032f,leather,leather*1.3f,8);
 }
 ball(b,{0,.296f,.262f},{.098f,.044f,.098f},gold,12);ball(b,{0,.330f,.262f},{.062f,.026f,.062f},gem,11);
 if(fine>1){
  for(int n=0;n<8;n++){float a=TAU*n/8;ball(b,{.080f*cos1(a),.326f,.262f+.080f*sin1(a)},{.012f,.010f,.012f},bronze,6);}
  ball(b,{0,.296f,.062f},{.062f,.024f,.050f},gold,10);ball(b,{0,.314f,.062f},{.034f,.014f,.026f},leather,8);
  // What the job needs hangs from the belt.
  if(kind==4){ // Water gourd
   ball(b,{-.330f*w,.060f,-.080f},{.076f,.074f,.092f},rgb(0x2aa7b5),10);ball(b,{-.330f*w,.060f,.020f},{.046f,.046f,.052f},rgb(0x2aa7b5),9);stick(b,{-.330f*w,.060f,.060f},{-.330f*w,.060f,.098f},.022f,.018f,leather,8);
  }else if(kind==5)for(int n=0;n<3;n++) // Feathers
   leaf(b,{-.315f*w,.06f-.05f*n,.030f},{(-.40f-.02f*n)*w,.03f-.10f*n,-.26f+.03f*n},.034f,.008f,n==1?bone:rgb(0x2f7f6a),n==1?ember:gold);
  else if(kind==6){ // Coiled rope
   V last={};for(int n=0;n<=22;n++){float a=TAU*n/11;V p={-.345f*w-.012f*(n/11),.030f+.105f*sin1(a),-.060f+.105f*cos1(a)};if(n)stick(b,last,p,.019f,.019f,n%2?rgb(0xf2c14e):rgb(0xe9e2cf),6);last=p;}
  }
 }
 // Folded scarf with a loose tail.
 for(int n=0;n<(fine?2:1);n++)people::sheet(b,people::Key().with(Scarf).with(l.scarf).with(fine).with(n),fine>1?20:10,fine>1?8:4,{0,.02f,.57f-.07f*n},[&](int i,int j,V &c,float){
  const float many=fine>1?20.f:10.f,rows=fine>1?8.f:4.f,a=TAU*(i==int(many)?0:i)/many,q=TAU*(j==int(rows)?0:j)/rows;
  const float fold=1+.10f*sin1(a*5+n*2)+.05f*sin1(a*11),o=.205f+.045f*n+.072f*fold*cos1(q);
  c=scarf*(n?.84f:1)*(1+.10f*sin1(a*5+n*2+1));
  return V{o*1.12f*sin1(a),.030f+o*cos1(a),.585f-.075f*n-.035f*cos1(a)+.062f*fold*sin1(q)};
 });
 if(fine)people::sheet(b,people::passing,2,6,{0,0,.4f},[&](int i,int j,V &c,float){
  float v=j/6.f;c=scarf*(i==1?1.05f:.88f);
  const V fly=V{dot(air.way,norm(b.r)),dot(air.way,norm(b.f)),.55f+.22f*sin1(t*9+v*5)}*(air.cloth*.52f*v*v);
  return fly+V{-.11f+(i-1)*(.070f+.030f*v)+.05f*v*sin1(t*1.9f+v*3),-.265f-.075f*v-.10f*gait*v-.02f*(i==1),.570f-.46f*v+.10f*gait*v};
 },false);
 // The head leads. It tips and turns further than a person's would.
 Frame g;g.s=s*.94f;g.p=b.at(0,.150f+.03f*duck+.02f*thud,.845f-.05f*duck+.006f*breath);
 const float near=fallen?0:sm(guard?22.f:14.f,guard?16.f:9.f,d);
 const float dart=still*.62f*sm(.1f,.7f,sin1(t*.29f+own*2))*sin1(t*.47f+own);
 const V idle=norm(b.f*cos1(dart)+b.r*sin1(dart)),gaze=people::regard(g.p,viewer,f,r,u,1),see=norm(mix(idle,gaze,near));
 const V face=norm(mix(f,see,.82f)+u*(.20f*cheer-.06f*duck));
 g.u=norm(u+f*(.05f*thud)+r*(.10f*still*sin1(t*.37f+own)+.05f*step+.09f*cheer*sin1(t*5.1f)));
 g.f=norm(face-g.u*dot(face,g.u));g.r=norm(cross(g.f,g.u));
 Mood m;m.gaze=see;
 m.blink=fallen?1:mx(sm(.985f,.998f,cos1(t*(1.07f+.06f*kind)+own)),mx(.35f*duck,0));
 m.shock=duck;
 m.roar=mx(cheer,guard?.55f:.25f*near*still);
 m.jaw=fallen?.25f:mx(mx(cheer*(.80f+.16f*sin1(t*17)),.55f*thud),mx(.55f*duck,.10f+.05f*breath));
 m.wag=.6f*sin1(t*2.1f+own)+1.2f*pace+.8f*hop;
 head(l,g,m);
 for(int j=-1;j<=1;j+=2){
  const bool bearer=j<0;const V out=b.r*float(-j);
  const V shoulder=b.at(-j*.360f*w,-.010f-j*.045f*pace,.430f+.008f*breath+.05f*mx(cheer,lift));
  V hand,pole=out*.9f-b.f*.55f-u*.25f,palm=out*-1+b.f*.2f,handle={};float curl=.72f;
  float below=1.02f;V ahead=f+out*.35f;
  if(bearer){
   // Planted beside the foot at rest, walked like a third leg, thrust up in greeting.
   V tip=root0.at(.500f*w,.230f+.17f*pace,.012f+.10f*mx(0,-step)*gait+.10f*raise);
   if(d<32&&!fallen)tip.z=mx(tip.z,legSupport(tip.x,tip.y,z,.19f)+.012f*s);
   V up=norm(u+r*(.20f+.05f*lean)+f*(.06f+.10f*pace-.06f*thud));
   hand=tip+up*(below*s);handle=up;
   if(fallen){hand=b.at(.56f*w,.16f,.02f);handle=norm(b.f*.5f+b.u);}
   const float high=mx(cheer,.55f*lift);
   if(high>.001f){
    V top=b.at(.52f*w,.22f,1.02f+.05f*hop);
    hand=mix(hand,top,high);handle=norm(mix(handle,norm(u+r*(.16f+.10f*sin1(t*6.2f))+f*.10f),high));
    pole=mix(pole,out-u*.3f,high);below=mix(below,.86f,high);
   }
   if(duck>.001f){hand=mix(hand,b.at(.34f*w,.36f,.38f),duck);handle=norm(mix(handle,norm(r*-.75f+u*.55f+f*.2f),duck));}
  }else{
   hand=b.at(-(.500f+.03f*sin1(t*.8f+own))*w,.110f-.36f*pace,-.150f+.13f*pace*pace+.015f*breath);
   if(kind!=5&&!guard){V rest=kind==4?b.at(-.335f*w,.130f,.085f):b.at(-.250f,.300f,.105f);hand=mix(hand,rest,still*(1-duck)*(fallen?0:1));palm=mix(palm,b.f*-1+b.r*.4f,still);}
   if(cheer>.001f){hand=mix(hand,b.at(-(.62f+.05f*sin1(t*6.2f))*w,.26f,.80f+.05f*hop),cheer);palm=mix(palm,b.f,cheer);curl=mix(curl,.38f,cheer);pole=mix(pole,out-u*.5f,cheer);}
   if(duck>.001f){hand=mix(hand,b.at(-.30f*w,.34f,.62f),duck);palm=mix(palm,b.f,duck);curl=mix(curl,.15f,duck);}
   hand=hand+(out+u)*(brace*.15f*s);
  }
  // Keep the hand within reach, and the staff with it.
  V reach=hand-shoulder;float far=root(dot(reach,reach)),limit=.850f*s;if(far>limit)hand=shoulder+reach*(limit/far);
  const V elbow=people::bent(shoulder,hand,.440f*s,pole),fore=norm(hand-elbow);
  Frame q=b;q.p=shoulder;
  ball(q,{0,0,.010f},{.178f,.176f,.168f},skin,12);
  figure::limb(shoulder,elbow,out,.136f*s,.098f*s,1.08f,.006f*s,skin,skin,cut(12));
  figure::limb(elbow,hand-fore*(.05f*s),out,.106f*s,.070f*s,1.20f,.004f*s,skin,skin,cut(12));
  const V w0=mix(elbow,hand,.40f),w1=mix(elbow,hand,.80f);
  tube(w0,w1,.124f*s,.094f*s,leather,12);
  tube(w0-fore*(.012f*s),mix(w0,w1,.17f),.131f*s,.126f*s,gold,12);
  tube(mix(w0,w1,.84f),w1+fore*(.010f*s),.106f*s,.101f*s,gold,12);
  const V d2=hand-(eye-modelTile);
  const figure::Glove glove={skin,pale,bone,1.52f*s,fine>1&&dot(d2,d2)<sq(3.6f),true};
  if(!fine){Axes keep;axisX={1,0,0};axisY={0,1,0};axisZ={0,0,1};oval(hand,{.10f*s,.10f*s,.11f*s},skin,5);}
  else if(bearer)figure::grip(hand,handle,elbow,.040f*s,j,glove);
  else figure::open(hand,fore,palm,curl,j,glove);
  if(bearer)staff(l,b,hand,handle,ahead,below,pace+.6f*hop);
  else{
   // One carved shoulder plate keeps the outline lopsided.
   Frame p={shoulder,out,b.f,b.u,s};
   ball(p,{.050f,0,.045f},{.222f,.226f,.172f},rgb(l.paint),14);
   if(fine){
    ball(p,{.085f,0,.092f},{.176f,.186f,.146f},rgb(l.edge),13);
    for(int n=-1;n<=1;n++)curve(p,{.110f,.095f*n,.170f},{.150f,.105f*n,.230f},{.190f,.112f*n,.270f},{.265f,.118f*n,.300f},.042f,.003f,bone,rgb(0xffffff),8);
   }
  }
 }
}
}
