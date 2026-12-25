// Titan hands. One skeleton serves all four: a palm, four fingers and a thumb
// of three bones each. It hangs, makes a fist, lies on the ground and opens for a rider. How each
// bone looks depends on what its owner is made of.
enum Make {CLIFF,PAW,TOWER,FOUNDRY};
struct HandLook {
 Make make;Coat coat; // skin of the hand
 V joint,trim;        // what shows between the bones, and what is fixed on top
};
// Where a digit starts (toward the fingers, toward the thumb), how far it leans
// to the thumb side, and the length of its bones against the longest finger.
struct DigitRow {float f,t,lean,len;};
constexpr DigitRow fingers[]={{95,41,.13f,.92f},{101,14,.03f,1},{97,-13,-.07f,.94f},{87,-38,-.19f,.76f}};
struct Hand {
 V at,f,n,t; // wrist, toward the fingers, out of the palm, toward the thumb
 float size,curl=.6f,open=0,thumb=.5f;
 V operator()(float a,float b,float c)const{return at+f*(a*size)+t*(b*size)+n*(c*size);}
};
// Side -1 is the right hand. Both thumbs then point ahead when the arms hang.
void aim(Hand &h,V f,V n,int side){
 h.f=norm(f)*k;h.n=norm(n-h.f*(dot(n,h.f)/(k*k)))*k;h.t=cross(h.f,h.n)*(-side/k);
}
// Along the wrist, across the hand and up out of the back of it. A hand that
// opens grows, and its skin with it.
Frame handFrame(const Hand &h){const float s=h.size/1.46f;return {h.t*s,h.n*s,h.f*-s};}
Hand handOf(const Stance &s,const Reach &r,int side,float size){
 Hand h;h.at=r.c;h.size=size;
 V arm=norm(r.c-r.b),in=axisY*(-.86f*side)-axisX*.42f;
 const float *g=gaits[s.id];
 // The hand trails its arm and droops a little from the wrist.
 V f=arm*k-axisZ*.25f+axisX*(.10f+.10f*g[6]*sin1(g[5]-1.5f)*side);
 // A hand set down on the ground lies flat, fingers ahead.
 const float *to=acts[s.id];const float will=to[side>0?3:7],flat=to[side>0?12:13]*will;
 if(will>0){f=mix(norm(f),norm(arm),.8f*will);
  if(flat>0){f=mix(norm(f),norm(plainX+plainY*(side*.22f)-plainZ*.05f),flat);in=mix(norm(in),norm(plainZ*-1),flat);}}
 aim(h,f,in,side);
 // Fingers never quite rest, until it makes a fist.
 float idle=.05f*sin1(s.t*.9f+side)+.10f*g[6]*sin1(g[5]+side);
 h.curl=mix(.62f+idle,to[side>0?8:9],will);
 h.thumb=mix(.5f+idle*.6f,.2f+.75f*to[side>0?8:9],will);
 if(!s.alive)h.curl=.42f;
 return h;
}
// The right arm of a Titan that offers its palm: the elbow comes up behind the
// hand, and the hand lies level under its rider, however the body leans, or as
// steep as the ground it rests on.
bool openArm(int id,Reach &r,Hand &h){
 const float *q=palms[id],amount=q[3];if(amount<=0)return false;
 const V x=axisX,y=axisY,z=axisZ,o=origin;axisX=plainX;axisY=plainY;axisZ=plainZ;origin=ground;
 h.open=amount;h.size=mix(h.size,1.46f,amount);
 const V palm=pos(q[0],q[1],q[2]),ahead=norm(axisX+axisZ*q[4]),level=norm(axisZ-axisX*q[4]-axisY*q[5]);
 aim(h,mix(norm(h.f),ahead,amount),mix(norm(h.n),level,amount),-1);
 V wrist=palm-ahead*(50*h.size*k)-level*(35*h.size*k);
 r.b=mix(r.b,mix(r.a,wrist,.54f)-axisX*70-axisY*87-axisZ*83,amount);
 h.at=mix(r.c,wrist,amount);
 // The heavy forearm stays below the palm that its rider walks on.
 r.c=mix(r.c,wrist-axisX*34-axisZ*(ab(builds[rowOf(bodies[id][5])].arm.end)*.85f),amount);
 h.curl=mix(h.curl,.05f,amount);h.thumb=mix(h.thumb,.1f,amount);
 axisX=x;axisY=y;axisZ=z;origin=o;
 return true;
}
// The four joints of a digit from its knuckle, bent toward the palm.
struct Bones {V p[4],d[3],side;float r[4];};
Bones fingerOf(const Hand &h,int j,float slim=1){
 const DigitRow &o=fingers[j];Bones b;
 const float lean=o.lean*(1+.5f*h.open),curl=h.curl*(1+.09f*j)+.03f*((j*5)%3);
 V d=norm(h.f+h.t*lean),n=norm(h.n);b.side=norm(cross(n,d));
 b.p[0]=h(o.f,o.t,-3+7*h.open);
 const float len[]={58,39,31},turn[]={.42f,.86f,.58f};float a=0;
 for(int i=0;i<3;i++){a+=curl*turn[i];b.d[i]=d*cos1(a)+n*sin1(a);b.p[i+1]=b.p[i]+b.d[i]*(k*h.size*o.len*len[i]);}
 const float w=h.size*(j==3?.84f:1)*slim;b.r[0]=18.5f*w;b.r[1]=16.5f*w;b.r[2]=14.5f*w;b.r[3]=10.5f*w;
 return b;
}
Bones thumbOf(const Hand &h){
 Bones b;
 V d=norm(h.f*(.72f-.18f*h.open)+h.t*(.66f+.3f*h.open)+h.n*(.34f-.2f*h.open)),in=norm(h.n*.55f-h.t*.75f);
 in=norm(in-d*dot(in,d));b.side=norm(cross(in,d));b.p[0]=h(24,40,mix(9,-6,h.open));
 const float len[]={52,40,33},turn[]={.16f,.62f,.7f};float a=0;
 for(int i=0;i<3;i++){a+=h.thumb*turn[i];b.d[i]=d*cos1(a)+in*sin1(a);b.p[i+1]=b.p[i]+b.d[i]*(k*h.size*len[i]);}
 b.r[0]=25*h.size;b.r[1]=20*h.size;b.r[2]=17.5f*h.size;b.r[3]=13*h.size;
 return b;
}
// A box or a turned bar between two points, with its broad side toward `side`.
void slab(V a,V b,V side,float wide,float deep,float taper,V col){
 const V x=axisX,y=axisY,z=axisZ;V d=b-a;float len=root(dot(d,d));
 axisZ=d*(k/len);axisY=norm(side-axisZ*(dot(side,axisZ)/(k*k)))*k;axisX=cross(axisY,axisZ)*(1/k);
 casing(mix(a,b,.5f),deep,wide,len*.5f/k,taper,col);
 axisX=x;axisY=y;axisZ=z;
}
// Rock breaks at the joints into blocks. Flesh swells at each knuckle and is
// padded beneath the bones.
void softDigit(const Bones &b,const Coat &c,Make make,bool thumb){
 Ring q[13];int m=0;
 auto ring=[&](V p,float w,float d){q[m++]={p,w,d};};
 const float *r=b.r;const float u=k;
 ring(b.p[0]-b.d[0]*(r[0]*1.5f*u),r[0]*.8f,r[0]*.8f);
 if(make==CLIFF){
  for(int i=0;i<3;i++){
   V p=b.p[i],e=b.p[i+1];float a=r[i]*(i?1.16f:1.3f),z=r[i+1]*(i==2?.95f:1.20f);
   ring(mix(p,e,.13f),a,a*1.02f);ring(mix(p,e,.76f),(a+z)*.52f,(a+z)*.5f);
   if(i<2)ring(e,z*.80f,z*.80f);
  }
  ring(b.p[3],r[3]*.92f,r[3]*.86f);ring(b.p[3]+b.d[2]*(r[3]*.62f*u),0,0);
 }else{
  for(int i=0;i<3;i++){
   ring(b.p[i],r[i]*(i?1.14f:1.18f),r[i]*(i?1.10f:1.2f));
   ring(mix(b.p[i],b.p[i+1],.52f),(r[i]+r[i+1])*.48f,(r[i]+r[i+1])*.51f);
  }
  ring(b.p[3]-b.d[2]*(r[3]*.35f*u),r[3]*1.12f,r[3]*1.05f);ring(b.p[3]+b.d[2]*(r[3]*.55f*u),r[3]*.6f,r[3]*.55f);ring(b.p[3]+b.d[2]*(r[3]*.95f*u),0,0);
 }
 skin(q,m,b.side*k,low?7:thumb?12:11,low?14:make==CLIFF?26:24,c);
}
void claw(const Bones &b,const Coat &c,V nail){
 Coat q=c;q.kind=PLATE;q.main=nail;q.dark=nail*.45f;q.snow=0;q.grows=BARE;
 V back=cross(b.d[2],b.side);if(dot(back,b.d[2]*0+b.d[0])<0)back=back*-1;
 const float r=b.r[3];
 horn(b.p[3]-b.d[2]*(r*.5f*k)+back*(r*.35f*k),b.p[3]+b.d[2]*(r*3.4f*k)-back*(r*1.1f*k),back*(r*.7f*k),r*.86f,.8f,low?5:8,q);
}
void hardDigit(const Bones &b,const HandLook &o,bool thumb){
 const float u=k;const V plate=o.coat.main;
 for(int i=0;i<3;i++){
  V p=b.p[i],e=b.p[i+1],d=b.d[i];float r=b.r[i],z=b.r[i+1];
  V back=norm(cross(d,b.side));
  if(o.make==TOWER){
   // A lift shaft for a bone, armour on it, and an axle through each joint.
   beam(p,e,r*.55f,z*.55f,o.joint,6);
   slab(mix(p,e,.16f),mix(p,e,.86f),b.side,r*.98f,r*.92f,.88f,i==1?plate*.84f:plate);
   beam(p-b.side*(r*1.22f*u),p+b.side*(r*1.22f*u),r*.72f,r*.72f,o.trim,farRig?6:10);
   if(i==2){slab(e-d*(z*.5f*u),e+d*(z*.5f*u),b.side,z*.95f,z*.85f,.72f,o.joint);
    if(!farRig)jewel(e+d*(z*.62f*u),{z*.42f,z*.42f,z*.42f},V{255,196,104},6);}
  }else{
   // Tapered barrels of plate. A band of brass holds either end.
   V g=mix(p,e,.10f),h=mix(p,e,.90f);
   Ring q[]={{g-d*(3*u),r*.55f,r*.55f},{g,r*.98f,r*.98f},{mix(g,h,.5f),(r+z)*.53f,(r+z)*.53f},{h,z*1.02f,z*1.02f},{h+d*(3*u),z*.6f,z*.6f}};
   skin(q,5,b.side*k,low?8:14,low?4:8,o.coat);
   beam(p-d*(r*.4f*u),p+d*(r*.4f*u),r*.74f,r*.74f,o.joint,farRig?6:10);
   beam(p-b.side*(r*1.10f*u),p+b.side*(r*1.10f*u),r*.52f,r*.52f,o.trim,farRig?6:12);
   if(!low)beam(h-d*(5*u),h-d*(1*u),z*1.12f,z*1.12f,o.trim,14);
   if(i==2){Ring tip[]={{e-d*(z*.5f*u),z*.9f,z*.9f},{e,z*1.0f,z*1.0f},{e+d*(z*.6f*u),z*.72f,z*.72f},{e+d*(z*.95f*u),0,0}};
    Coat c=o.coat;c.main=c.main*.8f;skin(tip,4,b.side*k,low?8:12,6,c);}
  }
 }
}
// The lines of an open hand and what only its rider is close enough to see:
// wrinkles in skin and rock, seams and bolts in steel. They lie on the cast of
// the hand (titan-floor.h), over every pad and hollow.
void palmistry(const Hand &h,const HandLook &o,int kind){
 const bool rock=o.make==CLIFF||o.make==PAW;const V top=h(50,0,35),x=norm(h.f)*k,y=norm(h.t)*k,z=norm(h.n)*k;
 const V flat=rock?mix(o.coat.dark,o.coat.main,.92f):o.coat.main*.92f;
 auto on=[&](float a,float b,V &p){float g=imprint::skinAt(kind,a,-b);if(g<-900)return false;p=top+x*a+y*b+z*(g+.03f);return true;};
 auto line=[&](float a,float b,float c,float d,float e,float f,float w,V col,int steps){
  V last;bool had=false;
  for(int i=0;i<=steps;i++){
   const float q=float(i)/steps,r=1-q,u=r*r*a+2*r*q*c+q*q*e,v=r*r*b+2*r*q*d+q*q*f;V p;
   const bool has=on(u,v,p);
   if(has&&had){
    V s=norm(cross(z,p-last))*k;const float g=w*(1-.8f*ab(2*q-1)),t=w*(1-.8f*ab(2*(q-1.f/steps)-1));
    surface(last-s*t,p-s*g,p+s*g,col);surface(last-s*t,p+s*g,last+s*t,col);
   }
   last=p;had=has;
  }
 };
 const V ink=rock?mix(o.coat.dark,flat,.5f):o.trim;const float w=rock?1.5f:1.1f;
 line(58,66,26,-2,52,-76,w,ink,26);line(34,80,20,8,-12,-74,w,ink,26);line(40,80,-6,12,-76,18,w,ink,26);
 // Two folds under each joint of every finger, and the thumb's.
 for(int j=0;j<5;j++){
  const Bones b=j<4?fingerOf(h,j):thumbOf(h);
  for(int i=j<4?0:1;i<3;i++)for(int q=-1;q<=1;q+=2){
   const V c=b.p[i]+b.d[i]*(q*2.6f*k)-top;const float r=b.r[i]*.8f,u=dot(c,x)/(k*k),v=dot(c,y)/(k*k);
   const V s=b.side;const float p=dot(s,x)/k*r,d=dot(s,y)/k*r;
   line(u-p,v-d,u+(i?3:0),v,u+p,v+d,.55f*w,ink,9);
  }
 }
 if(range2(top)>sq(260*k))return;
 if(rock)for(int i=0;i<120;i++){
  const float a=-70+300*rand1(i*5+1),b=-90+180*rand1(i*5+2),turnBy=rand1(i*5+3)*1.4f-.7f+(i%3?0:1.5f),len=5+11*rand1(i*5+4),bend=len*(rand1(i*5+5)-.5f);
  const float c=cos1(turnBy),s=sin1(turnBy);
  line(a-s*len,b-c*len,a+c*bend,b-s*bend,a+s*len,b+c*len,.16f+.3f*rand1(i*7+9),mix(o.coat.dark,flat,.3f),7);
 }else for(int i=-4;i<=5;i++)for(int j=-5;j<=5;j++){
  V p;if(on(i*15.5f,j*15.5f,p))oval(p,{.42f,.42f,.2f},o.trim*.8f,5);
 }
}
// An open palm is a landscape: a pad behind every finger, folds of skin between
// them, the long ball of the thumb and a hollow in the middle.
void mounds(const Hand &h,Coat c){
 const float s=h.size*h.open;const V side=h.t;const int n=low?8:16,m=low?6:12;
 for(int j=0;j<4;j++){
  const DigitRow &r=fingers[j];const float w=j==3?.86f:1;c.salt++;
  Ring q[]={{h(r.f-46,r.t*.84f,13),0,0},{h(r.f-34,r.t*.88f,14),13*w*s,8*s},{h(r.f-14,r.t*.97f,14),18*w*s,12*s},{h(r.f+8,r.t,11),16*w*s,10*s},{h(r.f+24,r.t*1.04f,5),0,0}};
  skin(q,5,side,n,m,c);
  if(j==3)continue;
  const DigitRow &e=fingers[j+1];const float f=mn(r.f,e.f),t=(r.t+e.t)*.5f;
  Ring web[]={{h(f-16,t,4),0,0},{h(f-4,t,5),12*s,11*s},{h(f+12,t*1.06f,2),11*s,9*s},{h(f+23,t*1.1f,-2),0,0}};
  skin(web,4,side,n,m,c);
 }
 Ring ball[]={{h(-18,20,8),0,0},{h(-2,26,13),20*s,15*s},{h(24,42,10),25*s,18*s},{h(44,62,2),21*s,16*s},{h(62,78,-5),0,0}};
 skin(ball,5,side,n,m,c);
}
void drawHand(const Hand &h,const HandLook &o,int kind=-1){
 imprint::Taking taking(kind);
 if(kind>=0&&!farRig&&imprint::known(kind)&&!imprint::open)palmistry(h,o,kind);
 const Make make=o.make;const V side=h.t;const float s=h.size;
 Coat c=o.coat;c.grows=BARE;c.broken*=1-h.open;
 // The wind keeps an open hand clear: bare rock shows how it lies, snow hides it.
 c.snow*=1-.92f*h.open;
 if(make==CLIFF||make==PAW){
  const float fat=make==CLIFF?1.08f:1,sink=-3*h.open,thin=1-.18f*h.open;c.rough*=1-.55f*h.open;
  Ring palm[]={{h(-40,0,sink),41*s,38*s*thin},{h(-6,0,sink),47*s,37*s*thin},{h(30,2,sink),60*s*fat,37*s*thin},{h(66,2,sink-1),65*s*fat,32*s*thin},{h(94,1,sink-3),61*s*fat,26*s*thin},{h(112,0,-4),44*s,15*s},{h(118,0,-4),0,0}};
  skin(palm,7,side,low?12:20,low?9:16,c);
  // The heel of the hand and the ball of the thumb. They flatten when it opens.
  const float raise=mix(19,12,h.open);Coat pad=c;pad.salt+=2;pad.rough*=.6f;
  Ring heel[]={{h(-10,-28,raise*.6f),14*s,12*s},{h(20,-33,raise),24*s,22*s},{h(56,-36,raise*.8f),20*s,17*s},{h(80,-36,raise*.4f),0,0}};
  skin(heel,4,side,low?6:10,8,pad);
  Ring ball[]={{h(-6,16,raise*.5f),16*s,14*s},{h(18,30,raise),30*s,26*s},{h(46,44,raise*.7f),25*s,21*s},{h(66,52,raise*.4f),0,0}};
  skin(ball,4,side,low?6:10,8,pad);
  Coat d=c;d.rough*=make==CLIFF?.42f:.30f;
  for(int j=0;j<4;j++){Bones b=fingerOf(h,j,make==PAW?.84f+.12f*h.open:.95f);d.salt=c.salt+4+j;softDigit(b,d,make,false);if(make==PAW)claw(b,c,o.trim);}
  if(h.open)mounds(h,pad);
  Bones b=thumbOf(h);d.salt=c.salt+9;softDigit(b,d,make,true);if(make==PAW)claw(b,c,o.trim);
  if(farRig)return;
  if(make==CLIFF){
   // Slabs over the back of the hand, one behind each knuckle.
   Coat p=c;p.rough*=.7f;
   for(int j=0;j<4;j++){const DigitRow &r=fingers[j];p.salt=c.salt+12+j%2;
    Ring q[]={{h(r.f*.12f,r.t*.75f,-22),12*s,9*s},{h(r.f*.45f,r.t*.9f,-35),17*s,14*s},{h(r.f*.86f,r.t,-31),18*s,15*s},{h(r.f*1.05f,r.t,-21),12*s,10*s},{h(r.f*1.1f,r.t,-16),0,0}};
    skin(q,5,side,low?6:9,low?6:10,p);}
  }else if(!low){
   // Hair down the back of the hand, off the knuckles.
   Coat p=c;p.grows=HAIR;p.dense=.5f;p.tall=34*s;p.tip=o.coat.tip;p.salt+=14;
   Ring q[]={{h(-34,0,-14),38*s,28*s},{h(4,0,-15),46*s,26*s},{h(44,0,-14),54*s,23*s},{h(72,0,-10),50*s,18*s},{h(82,0,-8),0,0}};
   skin(q,5,side,16,8,p);
  }
  return;
 }
 if(make==TOWER){
  // Three armoured decks over a dark core, with rams that pull the fingers.
  slab(h(-34,0,0),h(4,0,0),side,34*s,32*s,1,o.joint);
  slab(h(0,0,0),h(90,0,0),side,54*s,24*s,1.05f,o.joint);
  slab(h(2,-1,-8),h(38,-1,-8),side,56*s,27*s,1.04f,c.main);slab(h(43,0,-8),h(86,0,-8),side,62*s,25*s,.97f,c.main*.9f);
  beam(h(-20,-50,0),h(-20,50,0),17*s,17*s,o.trim,farRig?6:12);
  for(int j=0;j<4&&!farRig;j++){const DigitRow &r=fingers[j];
   beam(h(6,r.t*.8f,-38),h(48,r.t*.95f,-39),7*s,7*s,o.trim,7);beam(h(46,r.t*.95f,-39),h(r.f,r.t,-24),3.6f*s,3.6f*s,V{184,197,198},6);}
  if(h.open){
   // Lift plates on the open palm: one behind each finger, one on the ball of
   // the thumb, one on the heel. The sunken deck between them is the hollow.
   for(int j=0;j<4;j++){const DigitRow &r=fingers[j];slab(h(r.f-36,r.t*.9f,14),h(r.f-3,r.t,13),side,11.5f*s,9*s,.94f,j&1?c.main*.86f:c.main);
    if(!farRig)beam(h(r.f-1,r.t-13,15),h(r.f-1,r.t+13,15),5*s,5*s,o.trim,8);}
   slab(h(-2,33,13),h(46,45,11),side,19*s,14*s,.86f,c.main*.92f);slab(h(-2,-37,13),h(44,-41,13),side,15*s,12*s,.9f,c.main*.84f);
  }else{jewel(h(44,0,23),{15*s,15*s,15*s},V{120,240,255}*.8f,8);}
 }else{
  // A gauntlet: a flared cuff, one cast palm, and plates that lap like tiles.
  const float sink=-24*h.open,thin=1-.3f*h.open;
  Ring cuff[]={{h(-44,0,sink),40*s,40*s*thin},{h(-40,0,sink),61*s,56*s*thin},{h(-20,0,sink),54*s,48*s*thin},{h(2,0,sink*.5f),45*s,40*s*thin},{h(6,0,0),30*s,28*s*thin}};
  skin(cuff,5,side,low?12:24,low?6:12,c);
  Ring palm[]={{h(-20-18*h.open,0,-14*h.open),34*s,22*s},{h(0,0,0),46*s,30*s},{h(34,2,0),60*s,34*s},{h(72,2,-1),65*s,30*s},{h(96,0,-3),60*s,24*s},{h(100,0,-3),40*s,14*s}};
  Coat dark=c;dark.main=c.main*.8f;skin(palm,6,side,low?12:22,low?6:10,dark);
  Coat p=c;p.main=o.coat.cap;p.dark=p.main*.45f;
  if(h.open){Coat pad=dark;pad.main=c.main*.93f;mounds(h,pad);Ring heel[]={{h(-8,-30,12),0,0},{h(6,-33,17),17*s,14*s},{h(38,-39,16),17*s,13*s},{h(58,-41,8),0,0}};skin(heel,4,side,low?8:16,low?6:12,pad);}
  for(int j=0;j<3&&!farRig;j++){float f=12+j*29;
   Ring q[]={{h(f-8,1,-16),(40+j*4)*s,22*s},{h(f+4,1,-18),(47+j*5)*s,25*s},{h(f+26,1,-18),(51+j*5)*s,24*s},{h(f+29,1,-14),(42+j*5)*s,16*s}};
   skin(q,4,side,low?10:18,5,j==1?p:c);}
  beam(h(-41,0,sink*1.6f),h(-37,0,sink*1.6f),65*s*thin,65*s*thin,o.trim,farRig?8:24);
 }
 for(int j=0;j<4;j++)hardDigit(fingerOf(h,j),o,false);
 hardDigit(thumbOf(h),o,true);
}
