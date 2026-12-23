// The target fleet of July 1946, anchored in Bikini lagoon, the firing post
// on the beach and the sea that the underwater burst throws at them.
// public/crossroads.js owns the clock. Everything here is a function of the
// seconds since the burst, so drawing, footing and notices always agree.
// Nothing is saved. A negative clock is the calm before.
namespace fleet {
constexpr float calm=-1;
float age=calm;
bool volume=false; // the column and the surge are drawn by blast.js
API(fleetClock) void fleetClock(float seconds,int drawn){age=seconds;volume=drawn!=0;}

// e to the minus x, near enough, for x from 0 up.
float ebb(float x){const float k=1/(1+x*.0625f),a=k*k,b=a*a,c=b*b;return c*c;}

// ----------------------------------------------------------------- the sea
// The survey measured a first crest of 94 feet at 1,000 feet, 11 seconds
// after the burst, and 6 feet at 22,000. Height falls with distance. Farther
// out, a later wave of the train is the highest.
constexpr float waveSpeed=24,waveLength=150;
float waveHeight(float r){return r<305?28.6f*sm(40,305,r):28.6f*305/r;}
float wave(float r,float t){
 if(t<=0)return 0;
 const float phase=(120+waveSpeed*t-r)/waveLength;
 if(phase<=0||phase>26)return 0;
 const float best=r/2600,tail=mx(0,phase-best-.6f)/(1.5f+best);
 const float rise=sm(0,.3f,phase)*mix(.55f,1,sat(phase/(best+.3f))),s=sin1(phase*TAU);
 // Crests are sharper than troughs.
 return waveHeight(r)*rise*ebb(tail)*(.5f*s+.17f*(s*s-.5f));
}
float fromZero(double x,double y){return root(sq(float(x-atoll::zeroX))+sq(float(y-atoll::zeroY)));}
// Swimming, the near water and the beach all read the same crest. A wave
// that reaches the shallows stands up before it breaks.
API(fleetWave) float seaRise(double x,double y){
 if(age<=0||!atoll::near(x,y))return 0;
 const float w=wave(fromZero(x,y),age);
 return w>0?w*1.35f:w*.7f;
}

// ----------------------------------------------------------------- ships
enum Kind {Battleship,Pagoda,Carrier,LightCarrier,Cruiser,Destroyer,Transport,Landing,Gallows,Dock,Oiler,Submarine};
struct Ship {
 B kind;
 float bearing,range; // from the bomb: degrees clockwise from north, metres
 float heading,len,beam,free,bow; // freeboard amidships and the extra rise of the bow
 U paint;
 B guns;              // which arrangement of main turrets
 float from,span,list,trim; // when it starts to go down, for how long, and how it leans. 0 stays afloat
};
// The six nearest of those that sank stand at their surveyed distances. The
// others are laid out around them, as the record gives no bearing here.
constexpr Ship ships[]={
 {Gallows,0,0,35,62,10.4f,3.2f,2.6f,0x7d868a,0,.01f,.02f,0,0},
 {Battleship,128,237,62,171,32,6.4f,2.4f,0x727b80,0,.25f,13,18,-68},          // Arkansas
 {Carrier,22,408,100,271,33,14.6f,1.5f,0x7e888d,0,48,430,13,5.5f},           // Saratoga
 {Pagoda,250,779,40,224,34,7.2f,3.2f,0x6b6a66,3,150,520,58,2.5f},            // Nagato
 {Oiler,318,497,75,48,10,2.2f,2,0x77786f,0,16,26,24,9},                       // YO-160
 {Dock,78,1167,20,119,26,2.4f,0,0x6f6e68,0,210,190,-15,3},                    // ARDC-13
 {Battleship,332,910,82,177,33,6.6f,2.6f,0x99594a,2,0,0,0,0},                 // Nevada, painted for the first test
 {Battleship,205,1330,70,175,32,6.4f,2.4f,0x757e84,1,0,0,0,0},                // New York
 {Battleship,96,1010,118,185,32,6.8f,2.8f,0x7a8388,2,0,0,0,0},                // Pennsylvania
 {Cruiser,287,1830,65,212,21.7f,7,3.4f,0x5f686e,1,0,0,0,0},                   // Prinz Eugen
 {Cruiser,47,1190,75,178,20,6.4f,3.2f,0x808a90,0,0,0,0,0},                    // Salt Lake City
 {Cruiser,293,700,120,178,20,6.4f,3.2f,0x7c868c,0,0,0,0,0},                   // Pensacola
 {LightCarrier,158,1290,95,190,22,10.8f,1.6f,0x72777a,0,0,0,0,0},             // Independence, wrecked by the first test
 {Destroyer,66,640,40,106,11,4.2f,2.6f,0x848e94,0,0,0,0,0},
 {Destroyer,232,1020,95,104,11,4.2f,2.6f,0x7f898f,0,0,0,0,0},
 {Destroyer,18,1520,60,104,11,4.2f,2.6f,0x848e94,0,0,0,0,0},
 {Destroyer,121,1560,85,104,11,4.2f,2.6f,0x7b858b,0,0,0,0,0},
 {Destroyer,61,1770,110,116,11.3f,4.3f,2.6f,0x808a90,0,0,0,0,0},
 {Destroyer,216,1720,50,104,11,4.2f,2.6f,0x848e94,0,0,0,0,0},
 {Transport,172,590,80,139,19,7.4f,3.4f,0x79838a,0,0,0,0,0},
 {Transport,264,560,35,130,17.7f,7,3.2f,0x747e85,0,0,0,0,0},
 {Transport,192,870,105,130,17.7f,7,3.2f,0x7c868d,0,0,0,0,0},
 {Transport,8,1040,85,130,17.7f,7,3.2f,0x78828a,0,0,0,0,0},
 {Transport,341,1690,70,130,17.7f,7,3.2f,0x747e85,0,0,0,0,0},
 {Transport,141,1980,95,139,19,7.4f,3.4f,0x7c868d,0,0,0,0,0},
 {Landing,143,760,60,100,15.2f,5.2f,2.8f,0x7a8480,0,0,0,0,0},
 {Submarine,88,1500,130,95,8.3f,1.7f,1.4f,0x4c5357,0,0,0,0,0},
 {Submarine,258,1390,80,95,8.3f,1.7f,1.4f,0x50575b,0,0,0,0,0}
};
constexpr int total=sizeof ships/sizeof*ships;
struct Pose {double x,y;float z,yaw,pitch,roll;bool gone;};
// How far the hull settles before it rests on the lagoon floor.
float keel(const Ship &s){return s.kind==Carrier?47:s.kind==Pagoda||s.kind==Battleship?44:s.kind==Dock?17:s.kind==Gallows?30:s.kind==Oiler?16:20;}
Pose pose(int n){
 const Ship &s=ships[n];
 const float b=s.bearing*(PI/180),yaw=PI*.5f-s.heading*(PI/180);
 Pose p={atoll::zeroX+double(s.range*sin1(b)),atoll::zeroY+double(s.range*cos1(b)),0,yaw,0,0,false};
 if(age<=0)return p;
 if(s.kind==Gallows){p.gone=true;return p;}
 const float r=s.range,outward=cos1(yaw)*sin1(b)+sin1(yaw)*cos1(b),across=cos1(yaw)*cos1(b)-sin1(yaw)*sin1(b);
 // A long hull spans the wave and rides its average.
 const float half=s.len*.5f*ab(outward)+s.beam*.5f*ab(across),t=age-.6f;
 float fore=wave(r+half*.7f,t),mid=wave(r,t),aft=wave(mx(20,r-half*.7f),t);
 p.z=(fore+2*mid+aft)*.25f;
 const float slope=(fore-aft)/mx(20,1.4f*half);
 p.pitch=mx(-.3f,mn(.3f,slope*outward))*sm(400,120,s.len);
 p.roll=mx(-.42f,mn(.42f,slope*across*1.5f));
 // It keeps rolling at its own pace for a while.
 const float struck=mx(0,t-(r-120)/waveSpeed);
 p.roll+=.11f*mn(1,waveHeight(r)/9)*sm(0,8,struck)*ebb(struck/70)*sin1(struck*TAU/(9+s.beam*.18f));
 if(s.span>0&&age>s.from){
  const float u=sat((age-s.from)/s.span),lean=sm(0,.55f,u),down=u*u*(.35f+.65f*u);
  p.roll=p.roll*(1-u)+s.list*(PI/180)*lean;
  p.pitch=p.pitch*(1-u)+s.trim*(PI/180)*lean;
  p.z=p.z*(1-u)-keel(s)*down;
  p.gone=u>=1&&s.kind!=Carrier;
 }
 return p;
}

// A hull is one outline swept from keel to deck. The boxes on it are both
// the picture and the footing.
struct Part {float x,y,z,l,w,h;B shade;bool roof;};
struct Model {
 const Ship &s;
 float half(float x)const{ // half breadth at the deck
  const float u=x/(s.len*.5f);
  if(s.kind==Dock)return s.beam*.5f;
  const float bow=s.kind==Landing||s.kind==Gallows?sat((u-.86f)/.14f):sat((u-.38f)/.62f),stern=sat((-u-.62f)/.38f);
  return s.beam*.5f*(1-bow*bow*(1.5f-.5f*bow))*(1-.62f*stern*stern)+.05f;
 }
 float deck(float x)const{
  const float u=x/(s.len*.5f);
  float z=s.free+s.bow*sq(sat((u-.1f)/.9f))+.12f*s.bow*sq(sat(-u));
  if((s.kind==Cruiser||s.kind==Destroyer||s.kind==Transport)&&u>.22f)z+=s.kind==Transport?0:2.3f;
  return z;
 }
 template<class F> void parts(F f)const{
  const float L=s.len,B=s.beam,D=s.free;
  auto box=[&](float x,float y,float z,float l,float w,float h,int shade=0,bool roof=true){f(Part{x,y,z,l,w,h,::B(shade),roof});};
  switch(s.kind){
   case Battleship:
    box(-2,0,D,L*.36f,B*.62f,3.2f);box(6,0,D+3.2f,L*.2f,B*.42f,3);box(L*.1f,0,D+6.2f,13,12,4.5f);box(L*.115f,0,D+10.7f,8,10,3.2f,1);
    box(-L*.13f,0,D+3.2f,15,11,4);
    for(int j=-1;j<=1;j+=2){box(3,j*B*.36f,D,L*.2f,3.2f,2.6f,0);box(-L*.02f,j*B*.24f,D+6.2f,9,2.6f,1.6f,2);}
    break;
   case Pagoda:
    box(-4,0,D,L*.38f,B*.6f,3.4f);box(20,0,D+3.4f,30,17,3.6f);
    for(int i=0;i<8;i++)box(26-i*.55f+(i&1)*1.1f,0,D+7+i*3.1f,13-i*1.02f,12.5f-i*.95f,2.5f,i&1);
    box(-26,0,D+3.4f,20,13,4.6f);box(-31,0,D+8,9,8,7,1);
    for(int j=-1;j<=1;j+=2)box(-2,j*B*.37f,D,L*.24f,3,2.6f);
    break;
   case Carrier:
    box(-4,0,D,L*.96f,B+3.5f,1.5f,3);box(-L*.34f,0,D-.2f,L*.29f,B+6,1.7f,3);
    box(26,-B*.5f+1,D+1.5f,15,6.5f,9,0);box(27,-B*.5f+1,D+10.5f,11,8,4.4f,1);
    box(-9,-B*.5f+.6f,D+1.5f,34,5.6f,20.5f,0);box(-9,-B*.5f+.6f,D+22,34.6f,6.2f,1.2f,1);
    for(int i=0;i<2;i++){box(48+i*13,-B*.5f+.5f,D+1.5f,8,5,3,2);box(-42-i*13,-B*.5f+.5f,D+1.5f,8,5,3,2);}
    break;
   case LightCarrier:
    box(18,0,D,L*.72f,B+7,1.2f,3);box(-L*.31f,0,D-1.4f,L*.2f,B+5,1,3);
    box(34,-B*.5f-1.6f,D+1.2f,9,3.6f,7.5f,0);
    for(int i=0;i<4;i++)box(6-i*9.5f,-B*.5f-4.6f,D-1,3.4f,2.8f,i==1?4:8.4f,1,false);
    break;
   case Cruiser:
    box(-4,0,D,L*.4f,B*.62f,3);box(L*.14f,0,D+2.6f,17,11,5.4f);box(L*.15f,0,D+8,10,9.5f,4,1);box(L*.145f,0,D+12,7,6,5);
    box(-L*.15f,0,D+3,15,8.5f,4.2f);box(-L*.15f,0,D+7.2f,7,6,4,1);
    for(int j=-1;j<=1;j+=2)box(-L*.03f,j*B*.3f,D+3,16,3,2,2);
    break;
   case Destroyer:
    box(-5,0,D,L*.44f,B*.5f,2.4f);box(L*.19f,0,D+2.2f,10,7,3.4f);box(L*.2f,0,D+5.6f,6.4f,6.6f,2.8f,1);
    box(-L*.21f,0,D+2.4f,10,5,2.2f);
    for(int i=0;i<2;i++)box(-L*.02f-i*13,0,D+2.4f,7,3,1.5f,2);
    break;
   case Transport:
    box(-2,0,D,34,B*.84f,2.9f,4);box(-1,0,D+2.9f,29,B*.76f,2.8f,4);box(5,0,D+5.7f,14,B*.66f,2.7f,4);box(7,0,D+8.4f,8,B*.5f,2.5f,1);
    for(int i=0;i<2;i++){box(L*.23f+i*15,0,D,9,7,1.2f,2);box(-L*.24f-i*14,0,D,9,7,1.2f,2);}
    for(int j=-1;j<=1;j+=2)for(int i=0;i<3;i++)box(-13+i*11,j*(B*.42f-.6f),D+5.7f,8.5f,2.4f,1.5f,2,false);
    break;
   case Landing:
    box(-L*.33f,0,D,17,B*.76f,2.8f,4);box(-L*.32f,0,D+2.8f,10,B*.55f,2.7f,1);box(L*.42f,0,D,8,9,1.6f);box(4,0,D,13,6,.7f,2);
    break;
   case Gallows:
    box(-4,-B*.34f,D,10,3.2f,5.4f);box(-3,-B*.34f,D+5.4f,5,3.4f,3,1);box(-22,0,D,12,8,2.2f);
    break;
   case Dock:
    for(int j=-1;j<=1;j+=2){box(0,j*(B*.5f-1.9f),D,L*.86f,3.8f,9,0);box(14,j*(B*.5f-1.9f),D+9,9,3,2.6f,4);}
    break;
   case Oiler:
    box(-14,0,D,12,8,2.7f,4);box(-13,0,D+2.7f,6,6,2.5f,1);box(6,0,D,24,3,.8f,2);
    break;
   case Submarine:
    box(5,0,D,17,3.4f,2.7f);box(6,0,D+2.7f,7,2.4f,2.2f,1);
    break;
  }
 }
};
V shadeOf(const Ship &s,int shade){
 const V hull=rgb(s.paint);
 return shade==1?hull*.8f:shade==2?mix(hull,rgb(0x8d8a78),.5f):shade==3?mix(rgb(0x6b6458),rgb(s.paint),s.kind==LightCarrier?.1f:.35f):shade==4?hull*1.12f:hull;
}

// ----------------------------------------------------------------- footing
// A leaning or tossed deck throws you off, so only a level one holds.
bool steady(const Pose &p){return !p.gone&&ab(p.pitch)<.16f&&ab(p.roll)<.2f;}
bool near(double x,double y,float margin=2){
 return !planet::id&&coastReady&&ab(float(x-atoll::zeroX))<3000&&ab(float(y-atoll::zeroY))<2300+margin;
}
template<class F> void meet(double x,double y,F f){
 if(!near(x,y))return;
 for(int n=0;n<total;n++){
  const Ship &s=ships[n];
  if(ab(fromZero(x,y)-s.range)>s.len*.5f+6)continue;
  const Pose p=pose(n);
  const float dx=x-p.x,dy=y-p.y,c=cos1(p.yaw),q=sin1(p.yaw),u=dx*c+dy*q,v=dy*c-dx*q;
  if(ab(u)>s.len*.5f+4||ab(v)>s.beam*.5f+7||!steady(p))continue;
  const Model m{s};
  const float level=p.z+u*sin1(p.pitch)+v*sin1(p.roll);
  if(ab(u)<=s.len*.5f&&ab(v)<=m.half(u))f(level-4,level+m.deck(u));
  m.parts([&](const Part &b){if(ab(u-b.x)<=b.l*.5f&&ab(v-b.y)<=b.w*.5f)f(level+b.z,level+b.z+b.h);});
 }
}
// The table at the firing post.
struct Post {double x,y;float z;};
Post post(){
 static Post at;static bool found;
 if(!found&&coastReady){
  const float v=520;float u=1400;
  while(atoll::spot(u,v).inland<30&&u<4200)u+=2;
  at={atoll::zeroX+u,atoll::zeroY+v,0};at.z=atoll::height(at.x,at.y);found=true;
 }
 return at;
}
// Open sand around the post, and a clear view from it to the ships.
bool lookout(double x,double y){
 const Post p=post();const float dx=x-p.x,dy=y-p.y;
 return dx*dx+dy*dy<20*20||(dx<0&&ab(dy)<26-dx*.5f);
}
float floor(float x,float y,float below,float ground){
 meet(x,y,[&](float,float hi){if(hi<=below+.0001f)ground=mx(ground,hi);});
 return ground;
}
float ceiling(float x,float y,float feet,float sky){
 meet(x,y,[&](float lo,float hi){if(hi>feet+.001f)sky=mn(sky,lo);});
 return sky;
}
bool aboard(double x,double y){
 bool any=false;meet(x,y,[&](float,float){any=true;});
 return any;
}
// The level of the water in view: the sea with its wave, or the wash on land.
API(seaLine) float seaLine(double x,double y,float level){
 const float rise=seaRise(x,y);
 return rise==0?level:land(x,y)<.046f?level+rise:mx(level,rise);
}
// x, y and height of the post, the bomb, and how many ships.
API(crossroadsSite) double* crossroads(){
 static double out[6];
 const Post p=post();
 out[0]=p.x;out[1]=p.y;out[2]=p.z;out[3]=atoll::zeroX;out[4]=atoll::zeroY;out[5]=total;
 return out;
}
// Where a ship is and what is happening to it, for notices and tests.
API(fleetShip) double* fleetShip(int n){
 static double out[8];
 if(U(n)>=U(total))return nullptr;
 const Pose p=pose(n);const Ship &s=ships[n];
 out[0]=p.x;out[1]=p.y;out[2]=p.z;out[3]=p.yaw;out[4]=p.pitch;out[5]=p.roll;out[6]=p.gone;out[7]=s.free;
 return out;
}
}
