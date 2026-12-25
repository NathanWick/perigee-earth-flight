// Cairn, Vesper, Beacon and Bellwether. Each is a different answer to the same question:
// what tells the eye that this is a kilometre tall? Cairn carries snowfields,
// pines and waterfalls, Vesper small eyes in a huge hide, Beacon lit storeys, Bellwether rivets, seedlings and a small bell.
struct Stance {
 float *q;int id;float t,wind,bob,lean,hit;bool alive;
 V head;
 // The neck, from between the shoulders to the back of the skull.
 V nape[4];
 int part=0; // a single limb that has come off, or 0 for the whole
 void join();
 V along(float t)const{const float u=1-t;return nape[0]*(u*u*u)+nape[1]*(3*u*u*t)+nape[2]*(3*u*t*t)+nape[3]*(t*t*t);}
};
Bone thighOf(int side){return side>0?THIGH_L:THIGH_R;}
Bone upperOf(int side){return side>0?UPPER_L:UPPER_R;}
struct Reach {V a,b,c;};
Reach reachOf(const Stance &s,int side,V shoulder,V elbow,V wrist){
 // Each arm goes with the far leg. The forearm follows the upper arm late.
 const float *g=gaits[s.id],*to=acts[s.id]+(side>0?0:4),idle=sin1(s.t+side*1.3f)*7;
 float swing=idle-side*g[6]*52*cos1(g[5]-.6f),late=idle-side*g[6]*96*cos1(g[5]-1.05f);
 auto at=[](V v){return pos(v.x,v.y,v.z);};
 V a=at(shoulder),b=at(elbow+V{swing,0,ab(swing)*.06f}),c=at(wrist+V{late,0,ab(late)*.20f});
 if(to[3]<=0)return {a,b,c};
 // An arm that means to be somewhere. Two bones of fixed length meet at the
 // elbow, which points out and back. At full stretch both give a little.
 V e=elbow-shoulder,f=wrist-elbow;
 float A=root(dot(e,e)),B=root(dot(f,f));
 const V goal=mix(c,ground+plainX*to[0]+plainY*to[1]+plainZ*to[2],to[3]),d=goal-a;
 const float len=mx(ab(A-B)+4,root(dot(d,d))/k),sum=A+B,far=len*1.004f-sum;
 const float give=(sum+.5f*(far+root(far*far+144)))/sum;A*=give;B*=give;
 const V n=norm(d);V out=axisY*(side*.75f)-axisX*.55f-axisZ*.35f;out=norm(out-n*dot(out,n));
 const float t=(A*A-B*B+len*len)/(2*len);
 b=mix(b,a+n*(t*k)+out*(k*root(mx(0,A*A-t*t))),sm(0,.35f,to[3]));
 return {a,b,goal};
}
// One row for each guardian: where its joints hang in a standing body, in
// metres at size one, and how thick each limb is. The drawing and the solid
// shapes both read this, so a limb is hit where it is seen. A new guardian
// needs a row here and nothing else to be solid.
struct Build {
 V hip;float thigh,shin,ankleX,ankleZ;Girth leg;
 V shoulder,elbow,wrist;float armLean,elbowBob,wristBob;Girth arm;
 float seatZ,chestX,chestZ,waist,chest,skull;
 // The neck: where it leaves the shoulders, how far it leans forward at rest
 // and how long it is. Then how far the crown sits above the middle of the head.
 float neckX,neckZ,rise,reach,poll;
};
constexpr Build builds[4]={
 {{-22,114,456},208,176,-8,92,{118,108,84,90,84},
  {-40,262,752},{-8,336,520},{60,330,300},.8f,.7f,.3f,{116,92,72,104,78},430,-52,800,140,200,82,
  -20,868,.30f,232,117},
 {{-30,112,452},206,176,-8,92,{122,108,72,80,66},
  {16,206,778},{54,294,560},{112,300,352},.8f,.8f,.7f,{112,98,64,78,52},440,-60,770,140,185,84,
  44,842,.80f,236,155},
 {{-18,104,452},206,176,0,78,{78,74,62,70,76},
  {-26,252,722},{-30,296,512},{58,304,296},.7f,.8f,.6f,{66,60,48,70,72},420,-34,730,125,195,90,
  -22,800,.30f,228,153},
 {{-20,108,462},210,184,0,78,{84,80,58,74,84},
  {-20,250,752},{-22,292,530},{52,286,306},.8f,.8f,.6f,{66,60,44,62,66},430,-24,770,140,196,92,
  0,846,.24f,224,166}};
// One without legs has no row. It never gets this far.
constexpr int rowOf(float kind){return legged(int(kind))?int(kind):0;}
const Build &buildOf(const Stance &s){return builds[rowOf(s.q[5])];}
// A ruined arm has come off: it is an object of its own by then.
API(titanBuild) const float* titanBuild(int kind){return &builds[rowOf(kind)].hip.x;}
bool lost(int id,int part){return (part==2||part==3)&&ruined[id]>>part&1;}
template<class F> void arms(const Stance &s,F &arm){
 for(int a=-1;a<=1;a+=2)if(!lost(s.id,a>0?2:3))arm(a);
}
// The middle of the head on the upright body. A head that looks down is carried
// forward first, as far as the neck is long, so its chin clears the chest. One
// that looks up leans back a little.
V headOf(const Build &o,float lean,float bob,const float *g,float pitch){
 const float a=mx(-1.2f,mn(1.6f,pitch)),lay=o.rise+(a>0?.68f:.30f)*a,len=o.reach*(1+.17f*sm(0,1,a)),turn=.6f*g[7];
 return {o.neckX+lean+len*sin1(lay)*cos1(turn),len*sin1(lay)*sin1(turn),o.neckZ+bob+len*cos1(lay)};
}
void Stance::join(){
 const Build &o=builds[rowOf(q[5])];Torso bent(id);
 const V at=headOf(o,lean,bob,gaits[id],acts[id][10]);head=pos(at.x,at.y,at.z);
 // It leaves the shoulders upward and meets the skull from behind and below.
 nape[0]=pos(o.neckX+lean,0,o.neckZ+bob-34);
 const V d=head-nape[0];const float len=root(dot(d,d))/k;
 nape[1]=nape[0]+(axisZ+axisX*(.5f*o.rise))*(.36f*len);
 Nod tilt(id);
 nape[3]=head-axisX*30-axisZ*22;nape[2]=nape[3]-(axisZ*.80f+axisX*.45f)*(.32f*len);
}
// Where the head and the ruby above it are, around the actor at size one. In:
// kind, bob, lean, pitch of the head, then the gait. giants.js aims with it.
float poseIn[16],poseOut[6];
API(titanPose) float* titanPose(){return poseIn;}
API(titanHead) float* titanHead(){
 const Build &o=builds[rowOf(poseIn[0])];const float *g=poseIn+4,a=poseIn[3];
 const V at=headOf(o,poseIn[2],poseIn[1],g,a),v=carry(g,at),up=turned(g,{sin1(a)*cos1(g[7]),sin1(a)*sin1(g[7]),cos1(a)}),e=v+up*(o.poll+62);
 poseOut[0]=v.x;poseOut[1]=v.y;poseOut[2]=v.z;poseOut[3]=e.x;poseOut[4]=e.y;poseOut[5]=e.z;return poseOut;
}
// Hip, knee and ankle in metres around the actor. The knee is where a thigh
// and a shin of fixed length meet, so a leg is straight under the weight and
// folds to swing through. At full stretch both give a little.
Reach legAt(const Build &o,int i,float fx,float fy,float foot,float bob,const float *g){
 V hip={o.hip.x-g[4]*o.hip.y*i+g[10],o.hip.y*i+g[0],o.hip.z+bob*.3f+g[8]-g[3]*o.hip.y*i};
 V ankle={fx+o.ankleX,fy,o.ankleZ+foot},d=ankle-hip;
 // Ease into full stretch. A knee that locks at once snaps back when it bends.
 float len=root(dot(d,d)),a=o.thigh,b=o.shin,sum=a+b,far=len*1.004f-sum;
 float give=(sum+.5f*(far+root(far*far+144)))/sum;a*=give;b*=give;
 // Knees go apart in a deep squat, to make room for the chest.
 V n=d*(1/len),wide={1,i*.75f*sm(-50,-190,g[8]),0},out=norm(wide-n*dot(n,wide));
 float t=(a*a-b*b+len*len)/(2*len);
 return {hip,hip+n*t+out*root(mx(0,a*a-t*t)),ankle};
}
Reach legOf(const Stance &s,int i){
 const float *f=feet[s.id]+(i<0?0:2);
 Reach r=legAt(buildOf(s),i,f[0],f[1],s.q[i<0?14:15],s.bob,gaits[s.id]);
 auto at=[](V v){return pos(v.x,v.y,v.z);};
 return {at(r.a),at(r.b),at(r.c)};
}
Reach armOf(const Stance &s,int a){
 auto &o=buildOf(s);const float y=a;
 return reachOf(s,a,{o.shoulder.x+s.lean*o.armLean,y*o.shoulder.y,o.shoulder.z+s.bob},
  {o.elbow.x+s.lean*.5f,y*o.elbow.y,o.elbow.z+s.bob*o.elbowBob},{o.wrist.x+s.lean*.3f,y*o.wrist.y,o.wrist.z+s.bob*o.wristBob});
}
#include "titan-hand.h"
void legs(const Stance &s,const Coat &c,bool clawed,V nail){
 for(int i=-1;i<=1;i+=2){
  Region leg(s.id,i<0?4:5);
  const float foot=s.q[i<0?14:15];auto [a,knee,ankle]=legOf(s,i);
  Coat own=c;own.salt+=i*11+20;
  limbSkin(s.id,a,knee,ankle,buildOf(s).leg,axisY,thighOf(i),own);
  Sole pad(s.id,i,foot);pad.contact(false,c.dark);
  footSkin(s.id,pad,ankle,Bone(thighOf(i)+2),own,clawed,nail);
 }
}
// Eyes that find somebody open wide and burn brighter, and a dark pupil in
// each one points straight at them.
void eyes(V at,float wide,float high,float out,V glow,float lid,float keen){
 wide*=1+.45f*keen;high*=1+1.5f*keen;lid=mix(lid,mx(lid,.55f),keen);
 for(int a=-1;a<=1;a+=2){
  V e=at+axisY*(a*out)+axisX*(7*keen);
  if(keen>.02f){
   glow=mix(glow,V{255,236,190},.12f*keen);
   beam(e+axisX*9,e+axisX*14.5f,wide*.30f*keen*lid,wide*.20f*keen*lid,rgb(0x070505),8);
  }
  jewel(e,{13,wide,2+high*lid},glow,8);
  jewel(e+axisX*7+axisY*(a*-3),{7,wide*.44f,1+high*.62f*lid},mix(glow,V{255,255,255},.72f),7);
 }
}
// Lengths of the neck with a gap or a fold between them. `part` draws one from
// point to point, with its place along the neck and its number.
template<class F> void vertebrae(const Stance &s,int n,float from,float to,F part){
 for(int i=0;i<n;i++){const float a=mix(from,to,float(i)/n),b=mix(from,to,(i+1.f)/n);part(s.along(a),s.along(b),(a+b)*.5f,i);}
}
void bindNape(const Stance &s,int from){const V a=s.along(.45f),b=s.along(.55f);bind(s.id,from,NAPE,a,pitchOf(b,a));}
float blink(const Stance &s){return sm(.996f,.976f,cos1(s.t*.91f+s.id*1.74f));}

// A mountain that stood up. Its shoulders are peaks above the snow line, and
// forests hold on wherever a ledge is wide enough.
void cairn(Stance &s){
 Coat rock={STONE,mix(rgb(0x6d6860),rgb(0xe0a171),s.hit*.46f),rgb(0x25211f),rgb(0xe6eef7),40,0,3};
 rock.grows=PINES;rock.dense=.30f;rock.tall=24;
 Coat high=rock;high.snow=1;high.dense=.16f;Coat scree=rock;scree.main=mix(rock.main,rgb(0x5a6148),.35f)*.9f;
 V glow={255,122,38};
 float bob=s.bob,lean=s.lean;
 auto arm=[&](int a){
  Region limb(s.id,a>0?2:3);
  Coat own=rock;own.salt=50+a*4;own.snow=.8f;
  Reach r=armOf(s,a);
  Hand h=handOf(s,r,a,a>0?1.3f:1.2f);const bool open=a<0&&openArm(s.id,r,h);
  // The left forearm has grown heavier than the right one.
  Girth g=buildOf(s).arm;if(a>0){g.lower*=1.12f;g.end*=1.1f;}
  limbSkin(s.id,r.a,r.b,r.c,g,axisX,upperOf(a),own);
  int from=count;
  own.salt=53;own.grows=BARE;{HandLook look={CLIFF,own,rock.dark,rock.dark};drawHand(h,look,open?0:-1);}
  bind(s.id,from,Bone(upperOf(a)+1),r.b,pitchOf(r.b,r.c));
 };
 if(s.part){Torso bent(s.id);return arm(s.part==2?1:-1);}
 legs(s,scree,false,{});
 Torso bent(s.id);
 int from=count;
 // Hips like a rock shelf, a waist, then a back that carries the mountain.
 Ring body[]={{pos(-20,0,352+bob*.3f),50,50},{pos(-26,0,402+bob*.35f),146,108},{pos(-40,0,462+bob*.45f),158,126},{pos(-54+lean*.2f,0,548+bob*.6f),150,132},
  {pos(-56+lean*.5f,0,652+bob*.85f),204,152},{pos(-52+lean*.8f,0,760+bob),246,158},{pos(-40+lean,0,846+bob),218,134},{pos(-18+lean,0,908+bob),128,92},{pos(-10+lean,0,936+bob),0,0}};
 skin(body,9,axisY,36,44,high);
 // A massif on the left shoulder, a broken one on the right.
 for(int a=-1;a<=1;a+=2)for(int j=0;j<7;j++){
  if(farRig&&j>3)continue;
  float f=rand1(j*7+a+40),y=a*(118+j*31.f+f*16),x=-112+(j%3)*52+lean*.9f;
  float base=832-sq(j-1)*4.2f+bob,ht=(j<2?84:j<5?168:92)*(.62f+.62f*f)*(a>0?1.12f:.6f);
  Coat p=high;p.salt=j+a*9;p.rough=30;p.dense=.1f;
  V top=pos(x-16+22*f,y+a*(13+20*f),base+ht);
  crag(pos(x,y,base-64),top,60+20*f-j*3,p);
 }
 // Slabs hang from the chest like the front of a glacier.
 for(int a=-1;a<=1;a+=2)for(int j=0;j<4;j++){
  float y=a*(54+j*44.f),z=700-j*26.f+bob;Coat p=scree;p.salt=30+j*a;p.rough=24;
  crag(pos(92-j*15+lean*.7f,y,z+48),pos(80-j*17+lean*.5f,y*.86f,z-128-40*(j%2)),42,p);
 }
 bind(s.id,from,TRUNK,pos(lean,0,bob));
 arms(s,arm);
 Region face(s.id,1);
 from=count;
 V head=s.head;rock.grows=high.grows=BARE;
 // Seven boulders on one another, and dark rock turning between them.
 Coat pith=rock;pith.main=rock.main*.62f;pith.salt=31;
 {Ring q[6];for(int i=0;i<6;i++){const float t=i/5.f;q[i]={s.along(t),mix(118,66,t),mix(100,64,t)};}skin(q,6,axisY,20,16,pith);}
 vertebrae(s,7,.10f,.97f,[&](V a,V b,float t,int i){
  const float w=mix(134,88,t)*(i%2?.95f:1.03f),d=w*.92f;Coat c=i<2?high:rock;c.salt=33+i;c.rough=22;c.snow=.8f;
  Ring q[]={{mix(a,b,.04f),w*.66f,d*.66f},{mix(a,b,.17f),w*.97f,d*.97f},{mix(a,b,.55f),w,d},{mix(a,b,.88f),w*.90f,d*.90f},{mix(a,b,1.02f),w*.62f,d*.62f}};
  skin(q,5,axisY,farRig?10:20,farRig?5:12,c);
  // A broken fin on the back of each one.
  if(!farRig){const V r=norm(b-a),out=norm(axisX*-1-r*dot(axisX*-1,r));V m=mix(a,b,.5f);
   Coat f=high;f.salt=43+i;f.rough=11;horn(m+out*(d*.55f*k),m+out*((d+46-26*t)*k)+r*(24*k),r*(5*k),30-9*t,.62f,9,f);}
 });
 bindNape(s,from);from=count;
 {Nod tilt(s.id);
 // A small head for such a body, and eyes far back under one long lintel.
 Coat b=high;b.rough=18;b.salt=61;b.snow=.9f;
 Ring skull[]={{head-axisX*62+axisZ*6,32,32},{head-axisX*28+axisZ*18,84,78},{head+axisX*26+axisZ*18,86,72},{head+axisX*58+axisZ*2,68,48},{head+axisX*74-axisZ*4,40,28},{head+axisX*80-axisZ*6,.2f,.2f}};
 skin(skull,6,axisY,22,14,b);
 Coat d=rock;d.rough=13;d.main=d.main*.86f;
 V brow=head+axisX*76+axisZ*25;
 Ring lintel[]={{brow-axisY*96-axisX*44-axisZ*10,10,12},{brow-axisY*64-axisX*9,24,26},{brow-axisZ*7,31,25},{brow+axisY*64-axisX*9,24,26},{brow+axisY*96-axisX*44-axisZ*10,12,14}};
 skin(lintel,5,axisX,12,16,d);
 eyes(head+axisX*68-axisZ*5,8,4,33,glow*.86f,blink(s),acts[s.id][14]);
 // The dark of its mouth, and a slow jaw with a beard of hanging stone.
 {Coat gum=rock;gum.main=gum.main*.22f;gum.dark=gum.dark*.22f;gum.grows=BARE;gum.rough=6;gum.snow=0;
  Ring throat[]={{head-axisX*52-axisZ*20,40,36},{head-axisX*20-axisZ*26,66,56},{head+axisX*34-axisZ*30,60,46},{head+axisX*46-axisZ*30,40,30},{head+axisX*49-axisZ*30,.2f,.2f}};
  skin(throat,5,axisY,14,8,gum);}
 V jaw=head+axisX*36-axisZ*(41+3*sin1(s.t*2)+34*acts[s.id][11]);
 Ring chin[]={{jaw-axisX*58+axisZ*15,64,34},{jaw,80,42},{jaw+axisX*32,64,34},{jaw+axisX*47,33,18},{jaw+axisX*52,.2f,.2f}};
 skin(chin,5,axisY,16,10,d);
 for(int j=0;j<(farRig?5:11);j++){
  float y=(j-(farRig?2:5))*(farRig?26:12.2f),f=rand1(j+90);
  Coat p=d;p.salt=j;p.rough=7;
  V a=jaw+axisX*(33-.0062f*y*y-(j%2)*14)+axisY*y-axisZ*9;
  horn(a,a-axisZ*(66+f*84-ab(y)*.5f)-axisX*(8+16*f),axisX*8,13+4*f,.8f,7,p);
 }
 }
 bind(s.id,from,SKULL,s.head,bowOf(s.id));
 if(farRig||!gpu)return;
 // Meltwater leaves the shoulders as thin falls, breaking into spray. Slow
 // apparent speed at this range is what sells the drop.
 for(int j=0;j<3;j++){
  float y=j==0?-196:j==1?168:-92,x=j==2?104:84,top=728-j*22+bob,len=290+70*j;
  V last={};float was=0;
  for(int n=0;n<=16;n++){
   float f=n/16.f,flow=.72f+.28f*noise(n*.55f-age*1.15f,j*9.f);
   V p=pos(x+lean*.7f+22*root(f)+6*sin1(f*5+j),y+4*sin1(f*7+age*.6f),top-len*f);
   float w=(2+6*f)*(.8f+.2f*flow);
   if(n){
    U ink=(tint(mix(rgb(0xe9f6ff),rgb(0xb9d3e2),f)*(.82f+.18f*flow),.80f)&0xffffff)|0x6000000,lo=(ink&0xffffff)|U(mx(1,6*(1-f*.9f)))<<24;
    V r=norm(cross(p-last,p-(eye-modelTile)))*k;
    V a=modelCam(last-r*was),b=modelCam(last+r*was),c=modelCam(p-r*w),d=modelCam(p+r*w);
    tri(a,b,c,ink,ink,lo);tri(c,b,d,lo,ink,lo);
   }
   last=p;was=w;
  }
  for(int n=0;n<3;n++)puff(last+(axisX*(sin1(n*2+age*.2f)*20)+axisY*(cos1(n*3.f)*22)+axisZ*(n*20)),k*(38+n*12),.2f,rgb(0xe3edf4));
 }
}

// A storm beast. A great hump of muscle under a mane the color of rain, a low
// broad head, two horns wider than its shoulders and small, deep eyes.
void vesper(Stance &s){
 Coat hide={HIDE,mix(rgb(0x5a5f60),rgb(0xe0a171),s.hit*.46f),rgb(0x15181a),rgb(0),24,0,4};
 Coat mane=hide;mane.grows=HAIR;mane.dense=.62f;mane.tall=86;mane.tip=rgb(0xb4b9b2);
 Coat bone={PLATE,rgb(0x8f8672),rgb(0x35302a),rgb(0),0,0,0};
 V glow={126,226,255};
 float bob=s.bob,lean=s.lean;
 auto arm=[&](int a){
  Region limb(s.id,a>0?2:3);
  Coat own=mane;own.salt=40+a*3;own.rough=18;own.dense=.46f;own.tall=78;
  Reach r=armOf(s,a);
  Hand h=handOf(s,r,a,1.16f);const bool open=a<0&&openArm(s.id,r,h);
  limbSkin(s.id,r.a,r.b,r.c,buildOf(s).arm,axisX,upperOf(a),own);
  int from=count;own.grows=BARE;
  // Bare black leather, so the hands stand out against the fur of the legs.
  own.salt=43;own.rough=14;own.main=mix(rgb(0x463d38),rgb(0xe0a171),s.hit*.46f);own.dark=rgb(0x0b0a0a);h.curl*=.78f;{HandLook look={PAW,own,hide.dark,rgb(0xb5a684)};drawHand(h,look,open?1:-1);}
  bind(s.id,from,Bone(upperOf(a)+1),r.b,pitchOf(r.b,r.c));
 };
 if(s.part){Torso bent(s.id);return arm(s.part==2?1:-1);}
 // Shaggy to the shin, bare below it.
 for(int i=-1;i<=1;i+=2){
  Region leg(s.id,i<0?4:5);
  const float foot=s.q[i<0?14:15];auto [a,knee,ankle]=legOf(s,i);
  Coat own=mane;own.salt+=i*11+20;own.dense=.34f;own.tall=62;
  limbSkin(s.id,a,knee,ankle,buildOf(s).leg,axisY,thighOf(i),own);
  own.grows=BARE;Sole pad(s.id,i,foot);pad.contact(false,hide.dark);
  footSkin(s.id,pad,ankle,Bone(thighOf(i)+2),own,true,bone.main*.6f);
 }
 Torso bent(s.id);
 int from=count;
 Ring body[]={{pos(-30,0,356+bob*.3f),50,50},{pos(-44,0,406+bob*.35f),142,114},{pos(-62,0,476+bob*.45f),146,134},{pos(-74+lean*.2f,0,566+bob*.6f),148,142},
  {pos(-72+lean*.5f,0,660+bob*.85f),188,162},{pos(-56+lean*.8f,0,756+bob),226,182},{pos(-28+lean,0,842+bob),184,154},{pos(14+lean,0,884+bob),124,108},{pos(56+lean,0,880+bob),90,82},{pos(84+lean,0,868+bob),60,56}};
 skin(body,10,axisY,36,44,mane);
 bind(s.id,from,TRUNK,pos(lean,0,bob));
 arms(s,arm);
 Region face(s.id,1);
 from=count;
 // Muscle under long hair, thick at the shoulders like a bison's.
 {Coat ruff=mane;ruff.dense=.86f;ruff.tall=104;ruff.salt=61;
 Ring q[7];for(int i=0;i<7;i++){const float t=i/6.f;q[i]={s.along(t),mix(128,80,t)+7*sin1(PI*t),mix(116,74,t)+9*sin1(PI*t)};}
 skin(q,7,axisY,24,26,ruff);}
 bindNape(s,from);from=count;
 {Nod tilt(s.id);
 V h=s.head+axisX*6;Coat f=hide;f.rough=10;f.salt=66;
 float gape=.06f+.03f*sin1(s.t*2)+mx(.42f*sm(1.7f,2.6f,s.wind)*(1-sm(3.6f,4.6f,s.wind)),.46f*acts[s.id][11]);
 // A broad brow that falls to a blunt muzzle.
 Ring skull[]={{h-axisX*78+axisZ*14,48,48},{h-axisX*34+axisZ*26,92,76},{h+axisX*22+axisZ*18,86,72},{h+axisX*70-axisZ*8,62,56},{h+axisX*108-axisZ*34,52,43},{h+axisX*134-axisZ*50,40,30},{h+axisX*144-axisZ*56,0,0}};
 skin(skull,7,axisY,24,24,f);
 V out=axisX*cos1(gape+.34f)-axisZ*sin1(gape+.34f),hinge=h-axisX*4-axisZ*40;
 Ring jaw[]={{hinge-out*22,48,26},{hinge+out*34,60,30},{hinge+out*92,46,22},{hinge+out*126,34,17},{hinge+out*140,14,8}};
 Coat low=f;low.grows=HAIR;low.dense=.8f;low.tall=74;low.tip=mane.tip;
 skin(jaw,5,axisY,18,14,low);
 for(int a=-1;a<=1;a+=2){
  Coat r=f;r.rough=5;r.main=hide.main*.7f;
  V e=h+axisX*50+axisY*(a*60)+axisZ*26;
  horn(e+axisX*28-axisZ*14,e-axisX*62+axisY*(a*22)+axisZ*18,axisZ*10,17,.85f,9,r);
  // Horns that leave the brow sideways, sink, then climb. Their span is
  // wider than a stadium.
  bone.salt=a;
  V p=h-axisX*18+axisY*(a*70)+axisZ*52;
  Ring q[]={{p-axisY*(a*34),38,38},{p+axisY*(a*20)-axisZ*2,36,35},{p+axisY*(a*96)-axisX*16-axisZ*20,29,28},{p+axisY*(a*166)-axisX*4+axisZ*4,21,20},{p+axisY*(a*206)+axisX*26+axisZ*66,12,12},{p+axisY*(a*204)+axisX*52+axisZ*128,0,0}};
  skin(q,6,axisX,farRig?7:14,farRig?7:20,bone);
 }
 // A forelock falls between them.
 Coat hair=mane;hair.dense=.9f;hair.tall=70;hair.rough=8;hair.salt=71;
 Ring tuft[]={{h-axisX*70+axisZ*50,20,20},{h-axisX*36+axisZ*78,62,30},{h+axisX*8+axisZ*74,56,26},{h+axisX*34+axisZ*58,20,12}};
 skin(tuft,4,axisY,16,10,hair);
 eyes(h+axisX*62+axisZ*11,6,3.4f,60,glow*.9f,blink(s),acts[s.id][14]);
 // Charge gathers in the throat before the lightning leaves it.
 float arc=sm(1.2f,3.2f,s.wind)*(1-sm(3.9f,4.5f,s.wind));
 if(arc>.02f)jewel(hinge+out*84+axisZ*16,{44*arc,27*arc,14*arc},{190,244,255},9);
 }
 bind(s.id,from,SKULL,s.head,bowOf(s.id));
}

// A walking city. Setback towers for shoulders, storeys for armour.
void beacon(Stance &s){
 V steel=mix(rgb(0x75848d),rgb(0xffb764),s.hit*.65f),dark=rgb(0x1c2a35),trim=rgb(0xa55e34),pale=rgb(0xb8c5c6);
 V signal=rgb(0xffbb49),lit=V{120,240,255}*(.91f+.09f*sin1(s.t*4));
 float bob=s.bob,lean=s.lean;int id=s.id;
 auto lamp=[](V p,float w,float h,V c){int a=count;casing(p,5,w,h,1,c);shine(a);};
 auto warn=[&](V p,int n){
  // Aviation lights, each on its own slow count.
  float f=age*.42f+n*.37f;f-=fl(f);
  jewel(p,{4,4,5},V{255,46,30}*(.25f+.75f*sm(.16f,.03f,f)),5);
 };
 auto drum=[&](V a,V b,float r){
  beam(a,b,r,r,dark,14);V n=norm(b-a)*k;
  for(int j=0;j<=1;j++){V p=j?b:a;beam(p-n*4,p+n*4,r*1.13f,r*1.13f,trim,14);}
 };
 auto arm=[&](int a){
  Region limb(id,a>0?2:3);
  Reach r=armOf(s,a);
  // The cap of the arm stands clear of the towers.
  Hand h=handOf(s,r,a,1.12f);const bool open=a<0&&openArm(id,r,h);
  int from=count;
  auto strut=[&](V p,V q,float w,float d,V col,float f0,float f1){
   V f=norm(q-p),x=axisX,y=axisY,z=axisZ;V m=mix(p,q,(f0+f1)*.5f);float len=root(dot(q-p,q-p))*(f1-f0)*.5f/k;
   axisZ=f*k;axisY=norm(y-f*dot(y,f))*k;axisX=cross(axisY,axisZ)*(1/k);casing(m,d,w,len,1,col);axisX=x;axisY=y;axisZ=z;
  };
  casing(r.a+axisZ*12,98,66,58,.9f,steel);casing(r.a+axisZ*78,82,54,14,.8f,trim*.8f);
  strut(r.a,r.b,42,46,dark,0,1);strut(r.a,r.b,56,60,steel,.34f,.82f);
  bind(id,from,upperOf(a),r.a,pitchOf(r.a,r.b));from=count;
  drum(r.b-axisY*58,r.b+axisY*58,48);
  strut(r.b,r.c,46,50,dark,0,1);strut(r.b,r.c,64,70,steel,.16f,.50f);strut(r.b,r.c,69,76,steel,.54f,.90f);
  if(!farRig)warn(mix(r.b,r.c,.5f)+axisY*(a*70),a+9);
  {Coat plate={PLATE,steel,steel*.5f,rgb(0),0,0,1};HandLook look={TOWER,plate,dark,trim*.9f};drawHand(h,look,open?2:-1);}
  bind(id,from,Bone(upperOf(a)+1),r.b,pitchOf(r.b,r.c));
 };
 if(s.part){Torso bent(s.id);return arm(s.part==2?1:-1);}
 // Legs: girdered pylons with a lift shaft down the calf.
 for(int i=-1;i<=1;i+=2){
  Region leg(id,i<0?4:5);
  const float foot=s.q[i<0?14:15];auto [hip,knee,ankle]=legOf(s,i);
  auto strut=[&](V a,V b,float w,float d,V col,float from,float to){
   V f=norm(b-a),x=axisX,y=axisY,z=axisZ;V p=mix(a,b,(from+to)*.5f);float len=root(dot(b-a,b-a))*(to-from)*.5f/k;
   axisZ=f*k;axisX=norm(x-f*dot(x,f))*k;axisY=cross(axisZ,axisX)*(1/k);casing(p,d,w,len,1,col);axisX=x;axisY=y;axisZ=z;
  };
  int from=count;
  strut(hip,knee,54,58,dark,-.05f,1);strut(hip,knee,75,80,steel,.06f,.40f);strut(hip,knee,68,72,steel,.44f,.72f);
  if(!farRig)for(int j=-1;j<=1;j+=2)beam(mix(hip,knee,.1f)+axisY*(j*78),mix(hip,knee,.95f)+axisY*(j*62),8,8,pale,6);
  bind(id,from,thighOf(i),hip,pitchOf(hip,knee));from=count;
  drum(knee-axisY*74,knee+axisY*74,62);
  strut(knee,ankle,66,70,steel,.20f,.56f);strut(knee,ankle,60,60,dark,0,1);strut(knee,ankle,74,80,steel,.60f,.94f);
  V guardAt=mix(knee,ankle,.02f)+axisX*58;casing(guardAt,25,58,54,.72f,trim*.8f);
  if(!farRig){
   for(int j=-1;j<=1;j+=2)beam(ankle+axisY*(j*70)-axisX*52,knee+axisY*(j*58)-axisX*62,10,10,pale,7);
   warn(guardAt+axisX*20+axisZ*56,i+3);
  }
  bind(id,from,Bone(thighOf(i)+1),knee,pitchOf(knee,ankle));from=count;
  {Sole pad(id,i,foot);pad.contact(true,dark);
  V p=pad.base+axisZ*8;
  casing(p+axisX*20+axisZ*22,142,92,26,.90f,dark);casing(p+axisX*12+axisZ*58,104,80,22,.82f,steel);casing(p+axisZ*92,74,68,20,.9f,steel);
  for(int j=-1;j<=1;j++)casing(p+axisX*164+axisY*(j*52)+axisZ*18,38,22,22,.62f,pale*.8f);
  }
  bind(id,from,Bone(thighOf(i)+2),ankle);
 }
 Torso bent(id);int from=count;
 V hip=pos(-34,0,456+bob*.3f),chest=pos(-34+lean*.7f,0,652+bob);
 casing(hip-axisZ*22,120,150,44,1,steel);casing(hip-axisZ*76,70,64,30,1.3f,dark);
 for(int j=0;j<5;j++){float f=.16f+j*.13f;casing(mix(hip,chest,f),110-4*(j%2),112-j*3-6*(j%2),j%2?10:16,1,j%2?dark:steel);}
 casing(chest-axisZ*26,142,170,56,1.12f,steel);casing(chest+axisZ*46,160,204,30,1.04f,steel);
 casing(chest+axisZ*92,168,226,18,.96f,dark);casing(chest+axisZ*126,150,196,20,.9f,steel);
 // Reactor: a deep well of light behind heavy louvres.
 V well=chest+axisX*150-axisZ*2;
 beam(well-axisX*20,well+axisX*16,74,80,dark,18);
 {int a=count;beam(well+axisX*10,well+axisX*17.5f,62,60,V{255,166,58}*(.72f+.2f*sin1(s.t*2)),18);shine(a);}
 for(int j=-3;j<=3;j++){float w=root(mx(1,64*64-sq(j*18.f)));casing(well+axisX*21+axisZ*(j*18),6,w,4,1,dark);}
 // Setback towers. No two share a height, and the tallest frame the crown.
 for(int a=-1;a<=1;a+=2)for(int j=0;j<11;j++){
  if(farRig&&j>5)continue;
  U n=j*13+(a>0?5:0)+600;
  float x=-128+(j%3)*74+rand1(n)*18,y=a*(76+(j/3)*42.f+rand1(n+1)*14),w=17+rand1(n+2)*15,d=17+rand1(n+3)*16;
  float ht=(j<3?64:j<8?150:92)*(.55f+rand1(n+4)*1.1f)*(j%3==1?1.15f:.9f),z=136;
  V p=chest+axisX*x+axisY*y+axisZ*z;V col=mix(steel,dark,rand1(n+5)*.55f);
  casing(p+axisZ*(ht*.5f),d,w,ht*.5f,1,col);
  casing(p+axisZ*(ht*1.18f),d*.72f,w*.72f,ht*.18f,1,col*.92f);
  if(!farRig){V top=p+axisZ*(ht*1.36f);beam(top,top+axisZ*(18+50*rand1(n+6)),1.8f,.6f,pale,4);if(j%2==0)warn(top+axisZ*(20+50*rand1(n+6)),n);}
 }
 bind(id,from,TRUNK,pos(lean,0,bob));
 arms(s,arm);
 Region face(id,1);
 from=count;
 V head=s.head;
 // A crane's boom: collars around a dark core, and four rams that lift it.
 vertebrae(s,9,0,.96f,[&](V a,V b,float t,int i){
  beam(a,b,mix(66,48,t),mix(66,48,t),dark,14);
  if(i%2==0)beam(mix(a,b,.05f),mix(a,b,.95f),mix(92,70,t),mix(90,68,t),i%4?steel*.86f:steel,farRig?8:16);
  if(i%2&&!farRig){beam(mix(a,b,.36f),mix(a,b,.64f),mix(76,56,t),mix(76,56,t),trim*.8f,14);if(i==3||i==7)warn(mix(a,b,.5f)+axisY*(i==3?72:-60),i+30);}
 });
 for(int q=0;q<4;q++){
  // Rod and cylinder, from the deck to the third collar and on to the skull.
  const V o=axisY*((q&1?1:-1)*(q&2?58:78));V last;
  for(int i=0;i<=6;i++){const float t=.02f+.92f*i/6;const V a=s.along(t),r=norm(s.along(t+.02f)-a),out=axisX*-1-r*dot(axisX*-1,r);
   V p=a+o*(1-.24f*t)+norm(out)*((q&2?-54:62)*(1-.25f*t)*k);if(i)beam(last,p,i%2?8.5f:5.5f,i%2?8.5f:5.5f,i%2?dark*1.5f:pale,6);last=p;}
 }
 bindNape(s,from);from=count;
 {Nod tilt(id);
 casing(head-axisX*6,84,88,72,.92f,steel);casing(head+axisZ*80,74,78,12,.8f,dark);
 casing(head+axisX*30-axisZ*52,66,66,22,1.08f,steel*.8f);
 // One unbroken visor. A bright iris drifts behind the glass.
 casing(head+axisX*78+axisZ*14,9,82,17,1,dark);
 float lid=blink(s);
 lamp(head+axisX*85+axisZ*14,72,1.5f+6.5f*lid,lit*.52f);
 const float keen=acts[id][14];
 lamp(head+axisX*88+axisZ*14+axisY*(26*sin1(s.t*.9f)*(1-keen)),17+7*keen,2+(8+4*keen)*lid,mix(lit,V{255,255,255},.6f));
 if(keen>.02f)casing(head+axisX*94+axisZ*14,1,9*keen,10*keen*lid,1,dark*.4f);
 for(int j=0;j<4;j++)lamp(head+axisX*97-axisZ*(43+j*7),34-j*5,1.4f,signal*.8f);
 for(int a=-1;a<=1;a+=2){
  V ear=head+axisY*(a*92);casing(ear,46,12,42,.86f,trim*.85f);
  V tip=ear-axisX*66+axisY*(a*22)+axisZ*(a>0?212:150);
  beam(ear-axisX*20,tip,7,1.6f,pale,6);
  for(int j=1;j<4&&!farRig;j++){V m=mix(ear-axisX*20,tip,j*.24f);beam(m-axisY*(16-j*3),m+axisY*(16-j*3),1.5f,1.5f,pale,4);}
  warn(tip+axisZ*4,a+20);
 }
 }
 bind(id,from,SKULL,s.head,bowOf(id));
}
// The guardian of a bell foundry. Black iron plate over legs like bridge
// piers, a bell of green copper on each shoulder, a belfry for a head with
// warm light in its arches, and one great copper bell that hangs in its chest.
void bellwether(Stance &s){
 const int id=s.id;const float bob=s.bob,lean=s.lean;
 const V iron=mix(rgb(0x474d50),rgb(0xffc27a),s.hit*.5f),deepIron=rgb(0x1f2224),pale=iron*1.3f,copper=rgb(0xb8673a),black=rgb(0x101213);
 const V patina=mix(rgb(0x4a7a6b),rgb(0xffc27a),s.hit*.4f),brass=rgb(0xa8823f);
 const V flame=V{255,196,104}*(.92f+.08f*sin1(s.t*3.1f)*sin1(s.t*1.7f+1));
 Coat plate={PLATE,iron,iron*.5f,rgb(0),0,0,1},shade=plate,green=plate,bronze=plate;
 shade.main=deepIron;shade.dark=deepIron*.5f;green.main=patina;green.dark=patina*.45f;bronze.main=copper;bronze.dark=copper*.5f;
 // Turned parts: a skin over rings around one upright axis. `deep` below one
 // makes them shallower than wide.
 auto turned=[&](V at,const float (*q)[2],int n,int around,int along,const Coat &c,float deep=1,float size=1){
  Ring r[12];for(int i=0;i<n;i++)r[i]={at+axisZ*(q[i][0]*size),q[i][1]*size,q[i][1]*deep*size};
  skin(r,n,axisY,around,along,c);
 };
 // A tapering pier of plate with a buttress on each face and tie bands.
 auto pier=[&](V a,V b,float f0,float f1,float r0,float r1,int fins){
  V p=mix(a,b,f0),q=mix(a,b,f1),n=norm(q-p)*k;
  Ring r[]={{p-n*4,r0*.6f,r0*.6f},{p,r0*.94f,r0*.94f},{p+n*8,r0,r0},{mix(p,q,.5f),mix(r0,r1,.5f)*.95f,mix(r0,r1,.5f)*.95f},{q-n*8,r1,r1},{q,r1*.94f,r1*.94f},{q+n*4,r1*.6f,r1*.6f}};
  skin(r,7,axisY,22,12,plate);
  for(int j=0;j<3;j++){float f=.1f+.4f*j;V o=mix(p,q,f);float w=mix(r0,r1,f)*(j==1?.95f:1)+4;beam(o-n*5,o+n*5,w,w,j==1?brass:pale,farRig?12:20);}
  if(farRig)return;
  V u=norm(cross(n,axisY)),v=norm(cross(n,u));
  for(int j=0;j<fins;j++){V d=u*cos1(TAU*(j+.5f)/fins)+v*sin1(TAU*(j+.5f)/fins);beam(p+n*10+d*(k*(r0-3)),q-n*10+d*(k*(r1-1)),9,12,pale*.86f,5);}
 };
 auto shaft=[&](V a,V b,float r){beam(a,b,r,r,deepIron,10);};
 auto pin=[&](V p,float r,float w){
  beam(p-axisY*w,p+axisY*w,r,r,deepIron,farRig?10:18);
  for(int a=-1;a<=1;a+=2){beam(p+axisY*(a*(w-8)),p+axisY*(a*(w+4)),r*1.08f,r*1.08f,pale,farRig?10:18);beam(p+axisY*(a*w),p+axisY*(a*(w+12)),r*.42f,r*.34f,brass,8);}
 };
 constexpr float shell[][2]={{-74,0},{-73,92},{-66,102},{-52,96},{-22,78},{16,68},{44,54},{62,30},{70,0}};
 auto arm=[&](int a){
  Region limb(id,a>0?2:3);
  Reach r=armOf(s,a);
  Hand h=handOf(s,r,a,1.08f);const bool open=a<0&&openArm(id,r,h);
  int from=count;
  // Each arm swings inside a bell like a clapper.
  turned(r.a+axisZ*16,shell,9,26,18,green);
  beam(r.a-axisZ*50,r.a-axisZ*42,103,103,brass,farRig?12:26);beam(r.a+axisZ*82,r.a+axisZ*98,14,10,brass,8);
  shaft(r.a,r.b,38);pier(r.a,r.b,.40f,.84f,52,48,4);
  bind(id,from,upperOf(a),r.a,pitchOf(r.a,r.b));from=count;
  pin(r.b,42,44);shaft(r.b,r.c,36);pier(r.b,r.c,.20f,.94f,52,66,6);
  {Coat glove=shade;glove.main=iron*.86f;glove.dark=iron*.42f;glove.cap=patina;HandLook look={FOUNDRY,glove,deepIron,brass};drawHand(h,look,open?3:-1);}
  bind(id,from,Bone(upperOf(a)+1),r.b,pitchOf(r.b,r.c));
 };
 if(s.part){Torso bent(s.id);return arm(s.part==2?1:-1);}
 for(int i=-1;i<=1;i+=2){
  Region leg(id,i<0?4:5);
  const float foot=s.q[i<0?14:15];auto [hip,knee,ankle]=legOf(s,i);
  int from=count;
  shaft(hip,knee,44);pier(hip,knee,-.10f,.76f,84,72,6);
  bind(id,from,thighOf(i),hip,pitchOf(hip,knee));from=count;
  pin(knee,54,58);shaft(knee,ankle,46);pier(knee,ankle,.24f,1.0f,70,88,6);
  bind(id,from,Bone(thighOf(i)+1),knee,pitchOf(knee,ankle));from=count;
  {Sole pad(id,i,foot);pad.contact(true,deepIron);
   // Stepped footings, like the base of a bridge pier.
   constexpr float toe[][2]={{4,0},{6,112},{22,116},{30,104},{44,102},{52,88},{76,84},{84,70},{100,62},{108,0}};
   turned(pad.base+axisX*22,toe,10,24,20,plate);
   beam(pad.base+axisX*22+axisZ*9,pad.base+axisX*22+axisZ*17,118,118,brass,farRig?12:24);}
  bind(id,from,Bone(thighOf(i)+2),ankle);
 }
 Torso bent(id);
 int from=count;
 V body=pos(-24+lean*.8f,0,bob),hips=pos(-20+lean*.3f,0,bob*.4f);
 // A girdle over the hips with a skirt of loose plates, then a stacked waist.
 constexpr float girdle[][2]={{398,0},{402,104},{420,142},{468,148},{492,120},{498,0}};
 turned(hips,girdle,6,28,12,plate,.84f);
 for(int j=0;j<(farRig?8:16);j++){
  float a=TAU*j/(farRig?8:16),sway=4*sin1(s.t*2+j);V d=axisX*(cos1(a)*122)+axisY*(sin1(a)*146),p=hips+d+axisZ*462;
  beam(p,p+d*(.10f+.004f*sway)-axisZ*(58+10*(j%2)),15,19,j%4==0?patina*.8f:iron*.8f,6);
 }
 for(int j=0;j<4;j++){V p=mix(hips,body,j/3.f)+axisZ*(506+j*17.f);beam(p-axisZ*7,p+axisZ*7,j%2?104:114,j%2?104:114,j%2?deepIron:pale*.8f,farRig?12:26);}
 // The furnace: a tall vessel, widest at the chest, stepped like masonry.
 constexpr float vessel[][2]={{560,0},{562,128},{590,158},{640,180},{704,204},{764,204},{790,176},{818,164},{836,112},{846,0}};
 turned(body,vessel,10,40,34,plate,.76f);
 for(int j=0;j<3;j++){
  constexpr float at[][2]={{600,166},{690,203},{776,198}};
  Ring r[]={{body+axisZ*(at[j][0]-7),at[j][1]*.96f,at[j][1]*.72f},{body+axisZ*(at[j][0]-6),at[j][1]+6,at[j][1]*.76f+6},{body+axisZ*(at[j][0]+6),at[j][1]+6,at[j][1]*.76f+6},{body+axisZ*(at[j][0]+7),at[j][1]*.96f,at[j][1]*.72f}};
  Coat c=plate;c.main=j==1?brass:pale;skin(r,4,axisY,40,6,c);
 }
 // Buttresses down the back and flanks.
 if(!farRig)for(int j=0;j<9;j++){float a=PI*(.42f+j*.145f);V d=axisX*(cos1(a)*.76f)+axisY*sin1(a);beam(body+d*150+axisZ*580,body+d*202+axisZ*704,11,14,pale*.86f,5);beam(body+d*202+axisZ*704,body+d*176+axisZ*800,14,8,pale*.86f,5);}
 // An arch in the chest with a copper bell and a small fire.
 {V at=body+axisX*146+axisZ*672;
  casing(at-axisX*4,14,62,60,1,black);beam(at-axisX*18+axisZ*58,at+axisX*10+axisZ*58,62,62,black,farRig?12:24);
  for(int a=-1;a<=1;a+=2)casing(at+axisX*8+axisY*(a*62)-axisZ*2,12,8,62,1,brass);
  casing(at+axisX*8-axisZ*66,16,74,9,1,brass);
  V last;for(int j=0;j<=10;j++){float u=PI*j/10;V p=at+axisX*8+axisY*(cos1(u)*62)+axisZ*(58+sin1(u)*62);if(j)beam(last,p,8,8,brass,6);last=p;}
  float swing=sin1(s.t*2)*6+8*gaits[id][6]*cos1(gaits[id][5]-1);V top=at+axisX*16+axisZ*100;
  constexpr float bell[][2]={{-122,30},{-118,46},{-108,44},{-86,34},{-52,28},{-30,20},{-20,0}};
  turned(top+axisY*swing,bell,7,20,12,bronze);beam(top-axisY*30-axisZ*14,top+axisY*30-axisZ*14,6,6,deepIron,6);
  oval(top+axisY*(swing*1.8f)-axisZ*126,{10,10,11},pale,8);
  int first=count;beam(at+axisX*6-axisZ*56,at+axisX*13-axisZ*56,40,40,flame*.5f,14);shine(first);
 }
 // Seedlings blew into the seams long ago. They are a grove now.
 if(!farRig)for(int j=0;j<14;j++){
  float f=rand1(j+id+811),a=PI*(.62f+.76f*f);V p=body+axisX*(cos1(a)*(96+30*rand1(j+9)))+axisY*(sin1(a)*(120+40*rand1(j+19)))+axisZ*(816-12*rand1(j+5));
  float h=22+16*rand1(j+31);beam(p,p+axisZ*h,2.4f,1.2f,rgb(0x5a3b26),4);
  stone(p+axisZ*(h*1.35f),h*.55f,h*.55f,h*.62f,mix(rgb(0xc2401f),rgb(0xeaa62c),rand1(j+77)),5);
 }
 bind(id,from,TRUNK,pos(lean,0,bob));
 arms(s,arm);
 Region face(id,1);
 from=count;
 V head=s.head;
 // Iron hoops that slide in one another, brass at every third.
 vertebrae(s,farRig?6:12,0,.97f,[&](V a,V b,float t,int i){
  const float w=mix(82,56,t)*(i%2?.86f:1),u=mix(82,56,t+.05f)*(i%2?.86f:1);
  beam(a-(b-a)*.12f,b+(b-a)*.12f,w,u,i%2?deepIron:i%3==0?brass:i%4?iron:pale,farRig?10:20);
 });
 bindNape(s,from);from=count;
 {Nod tilt(id);
 // An open belfry: eight posts between two rings, light inside, and a green
 // roof. The two arches in front are the eyes, and shutters close for a blink.
 float lid=blink(s);
 beam(head-axisZ*64,head-axisZ*44,86,90,iron,farRig?8:16);beam(head-axisZ*44,head-axisZ*38,95,95,brass,farRig?8:16);
 beam(head-axisZ*40,head+axisZ*42,50,50,black,12);
 for(int j=0;j<8;j++){float a=TAU*(j+.5f)/8;V d=axisX*(cos1(a)*76)+axisY*(sin1(a)*76);if(j!=0&&j!=7)beam(head+d-axisZ*40,head+d+axisZ*44,14,11,iron,6);}
 beam(head+axisX*78-axisZ*40,head+axisX*78+axisZ*44,12,8,iron,6);
 for(int j=2;j<6;j++){float a=TAU*j/8;int first=count;V p=head+axisX*(cos1(a)*56)+axisY*(sin1(a)*56);casing(p-axisZ*4,5,16,26,1,flame*.34f);shine(first);}
 for(int a=-1;a<=1;a+=2){
  V e=head+axisX*49+axisY*(a*28)-axisZ*2;
  jewel(e,{5,17,3+22*lid},flame*.8f,10);jewel(e+axisX*4-axisZ*5,{3,8,2+9*lid},mix(flame,V{255,250,232},.7f),8);
{const float keen=acts[id][14];if(keen>.02f)beam(e+axisX*6-axisZ*2,e+axisX*10-axisZ*2,8*keen*mx(lid,.4f),6*keen*mx(lid,.4f),rgb(0x070505),10);}
  beam(e+axisX*10-axisY*20+axisZ*26,e+axisX*10+axisY*20+axisZ*26,6,6,iron,6);
 }
 constexpr float roof[][2]={{40,0},{42,98},{50,106},{58,100},{72,78},{92,62},{116,46},{136,24},{146,0}};
 turned(head,roof,9,30,20,green);beam(head+axisZ*45,head+axisZ*53,108,108,brass,farRig?12:26);
 }
 bind(id,from,SKULL,s.head,bowOf(id));
}
// Its crown is a weathervane that carries the jewel in a ring.
void vane(V p,int id,bool alive){
 gem[id]=count;const V iron=rgb(0x2c2622),gold=rgb(0xe0a847);
 beam(p-axisZ*20,p+axisZ*22,7,4,iron,6);
 if(alive){
  p=p+axisZ*62;int from=count;
  for(int i=0;i<6;i++){
   float u=i*TAU/6,v=(i+1)*TAU/6;
   V l=p+axisX*(cos1(u)*36)+axisY*(sin1(u)*36),r=p+axisX*(cos1(v)*36)+axisY*(sin1(v)*36);
   face(l,r,p-axisZ*44,i%2?0xff1f7fe8:0xff3fa4ff);face(l,r,p+axisZ*44,i%2?0xff6cc4ff:0xffb4e4ff);
  }
  shine(from);
  for(int i=0;i<14;i++){float u=i*TAU/14,v=(i+1)*TAU/14;beam(p+axisY*(cos1(u)*58)+axisZ*(sin1(u)*58),p+axisY*(cos1(v)*58)+axisZ*(sin1(v)*58),4,4,gold,5);}
 }
 endGem[id]=count;
}
// What carries the ruby grew there. Stone teeth on Cairn, horn on Vesper and
// masts on Beacon, uneven and worn, around a crystal that hangs between them.
void crown(V p,int id,bool alive,const Stance &s){
 gem[id]=count;const int kind=int(s.q[5]);
 const V tone=kind==0?rgb(0x5d5852):kind==1||!legged(kind)?rgb(0x6d6455):rgb(0x3c4850);
 Coat c={kind?PLATE:STONE,tone,tone*.35f,rgb(0xe6eef7),kind?0.f:7.f,kind?0.f:.8f,90};
 const int teeth=kind==2?8:7;
 for(int i=0;i<teeth;i++){
  float a=(i+.5f)*TAU/teeth,f=rand1(i*3+kind*17+5);V out=axisX*cos1(a)+axisY*sin1(a);
  // Lower in front, so the light comes out.
  float ht=(i==0||i==teeth-1?26:54+52*f)*(kind==1?.8f:1);
  V foot=p+out*62-axisZ*66,tip=p+out*(kind==2?74:92-22*f)+axisZ*ht;
  if(kind==2){beam(foot,tip,9,4,tone,6);if(!farRig)beam(mix(foot,tip,.6f)-axisY*9,mix(foot,tip,.6f)+axisY*9,2,2,tone*1.4f,4);}
  else {c.salt=90+i;horn(foot,tip,out*(kind?26:12),kind?13+4*f:20+9*f,.8f,farRig?5:8,c);}
 }
 if(alive){
  // It hangs high enough to clear the shoulders from most sides.
  p=p+axisZ*62;V a=p+axisZ*60,b=p-axisZ*56;
  int from=count;
  for(int i=0;i<7;i++){
   float u=i*TAU/7,v=(i+1)*TAU/7,r=30+5*rand1(i+3),t=30+5*rand1((i+1)%7+3);
   V l=p+axisX*(cos1(u)*r)+axisY*(sin1(u)*r)+axisZ*14,h=p+axisX*(cos1(v)*t)+axisY*(sin1(v)*t)+axisZ*14,d=l-axisZ*30,e=h-axisZ*30;
   U side=i%2?0xff1a28c4:0xff2b3ee6;
   face(d,e,b,i%2?0xff141f9c:0xff1e2ec8);face(d,l,e,side);face(e,l,h,side);
   face(l,h,a,i%3?0xff4a62f4:0xff9cb8ff);
  }
  shine(from);
 }
 endGem[id]=count;
}
// The whole guardian as solid shapes: bones from point to point with a radius
// at either end, in metres from where it stands, and the part each belongs to.
// Works whether or not anybody draws it.
float bone[1+40*9];
#include "titan-worm.h"
#include "titan-wings.h"
API(titanBones) float* titanBones(int id){
 float *q=bodies[id];int n=0;
 if(q[8]>=0||q[12]<.5f){bone[0]=0;return bone;}
 LocalRig rig;const float size=k;k=q[3];
 space(modelTile,q[4],k,0);
 plainX=axisX;plainY=axisY;plainZ=axisZ;ground=origin;
 const V foot=origin;
 // Any other body lists its own.
 if(!legged(int(q[5]))){
  auto part=[&](V a,V b,float r,float t,int of){
   if(n>=40)return;a=a-foot;b=b-foot;const float row[9]={a.x,a.y,a.z,b.x,b.y,b.z,r*k,t*k,float(of)};memcpy(bone+1+9*n++,row,sizeof row);
  };
  if(q[5]==4)wormBones(q,id,part);else wingBones(q,id,part);
  k=size;bone[0]=n;return bone;
 }
 const float bob=q[10],lean=q[11];const int kind=int(q[5]);
 Stance s={q,id,q[6],q[9],bob,lean,0,true};s.join();
 const Build &o=builds[kind];
 auto add=[&](V a,V b,float r,float t,int part){
  a=a-foot;b=b-foot;
  const float row[9]={a.x,a.y,a.z,b.x,b.y,b.z,r*k,t*k,float(part)};
  memcpy(bone+1+9*n++,row,sizeof row);
 };
 {Torso bent(id);
 add(pos(o.chestX,0,o.seatZ+bob*.4f),pos(o.chestX+lean*.8f,0,o.chestZ+bob),o.waist,o.chest,0);
 add(s.nape[0],s.along(.8f),o.skull*1.1f,o.skull*.8f,1);add(s.nape[3],s.head,o.skull,o.skull,1);}
 for(int i=-1;i<=1;i+=2){
  const int leg=i<0?4:5,arm=i>0?2:3;
  Reach r=legOf(s,i);const float *f=feet[id]+(i<0?0:2),up=q[i<0?14:15];
  add(r.a,r.b,o.leg.root,o.leg.joint,leg);add(r.b,r.c,o.leg.lower,o.leg.end,leg);
  add(pos(f[0]-60,f[1],up+46),pos(f[0]+128,f[1],up+42),76,68,leg);
  // A palm held open for a rider is a place to stand.
  if(i<0&&palms[id][3]>0||lost(id,arm))continue;
  Torso bent(id);r=armOf(s,i);
  add(r.a,r.b,o.arm.root,o.arm.joint,arm);add(r.b,r.c+(r.c-r.b)*.3f,o.arm.lower,o.arm.end,arm);
 }
 k=size;bone[0]=n;return bone;
}
// Takes the cast of an open right hand. See titan-floor.h.
void takeCast(int id){
 float *q=bodies[id],*p=palms[id];const int kind=int(q[5]);
 if(!legged(kind)||imprint::known(kind))return;
 using portrait::Restore;
 Restore a(eye),b(right),c(up),d(front),e(cameraTail),f(modelTail),g(modelTile),h(plainX),i(plainY),j(plainZ),l(ground),n(origin),o(axisX),r(axisY),s(axisZ);
 Restore t(chartEast),u(k),v(fade);Restore w(low),x(farRig);
 Restore y(firstPart[id]),z(afterPart[id]);Restore open(palms[id]);
 float kept[BONES][4];if(id<boned)memcpy(kept,bones[id],sizeof kept);
 modelTile=modelTail=cameraTail={};chartEast=1;k=q[3];low=params[144]==2;farRig=false;fade=0;
 space(V{0,0,0},0,k,0);const float turned=q[4];q[4]=0;
 plainX=axisX;plainY=axisY;plainZ=axisZ;ground=origin;p[3]=1;p[4]=p[5]=0;
 // From straight above the palm. Heights then count from its plane.
 const V palm=pos(p[0],p[1],p[2]);eye=palm+V{0,0,700*k};
 right={1,0,0};up={0,1,0};front={0,0,1};
 for(short &q:imprint::height[kind])q=imprint::none;
 imprint::now=kind;imprint::unit=k;imprint::open=true;modelTail=V{0,0,700*k};
 {Stance body={q,id,q[6],q[9],q[10],q[11],0,true};body.part=3;body.join();
 if(!kind)cairn(body);else if(kind==2)beacon(body);else if(kind==3)bellwether(body);else vesper(body);}
 imprint::open=false;imprint::made[kind]=imprint::grade();q[4]=turned;
 if(id<boned)memcpy(bones[id],kept,sizeof kept);
}
// How high a rider stands on that hand, a metres toward the fingers and b to
// the Titan's left of its palm, at size one.
API(handGround) float handGround(int id,float a,float b){takeCast(id);const int kind=int(bodies[id][5]);return legged(kind)?imprint::at(kind,a,b):-1000;}
