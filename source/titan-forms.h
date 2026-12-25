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
Bone thighOf(int side,bool hind=false){return side>0?hind?THIGH_HL:THIGH_L:hind?THIGH_HR:THIGH_R;}
Bone upperOf(int side){return side>0?UPPER_L:UPPER_R;}
Bone palmOf(int side){return side>0?HAND_L:HAND_R;}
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
 // How high the body bends, how far each foot lands from the middle, and how
 // far behind the first pair of hips a second one follows, or nothing.
 float hinge,stance,hind;
};
constexpr Build builds[4]={
 // Cairn walks like an ape: short legs, long heavy arms, its head low
 // between two mountains.
 {{-22,132,372},168,142,-8,88,{140,128,104,112,104},
  {-20,330,690},{20,420,440},{96,392,196},.8f,.7f,.3f,{138,112,92,132,100},360,-44,700,160,204,122,
  84,772,.74f,222,170,350,178,0},
 // Vesper has the body of a herd animal behind its own, on two more legs.
 {{-30,112,452},206,176,-8,92,{122,108,72,80,66},
  {16,206,778},{54,294,560},{112,300,352},.8f,.8f,.7f,{112,98,64,78,52},440,-60,770,140,185,106,
  44,842,.80f,236,190,430,151,500},
 // Beacon is all height: long legs, a narrow waist, a great head.
 {{-18,82,556},262,226,0,78,{58,54,46,52,58},
  {-20,212,866},{-20,254,614},{58,264,372},.7f,.8f,.6f,{54,48,40,56,58},520,-24,850,106,150,136,
  -2,926,.16f,172,204,535,116,0},
 // Bellwether is a bell on two stout legs.
 {{-14,118,352},156,134,0,78,{88,84,60,76,86},
  {-10,268,650},{-6,338,436},{70,330,228},.8f,.8f,.6f,{68,62,46,64,68},410,-14,640,215,175,128,
  4,772,.22f,196,218,345,150,0}};
// One without legs has no row. It never gets this far.
constexpr int rowOf(float kind){return legged(int(kind))?int(kind):0;}
const Build &buildOf(const Stance &s){return builds[rowOf(s.q[5])];}
// How high a joint sits on a body at rest, at size one. What grows or glows at
// a height of the body stays there when a limb is lifted.
float restOf(int id,Bone b){
 const Build &o=builds[rowOf(bodies[id][5])];
 if(b>=THIGH_HR)b=Bone(b-THIGH_HR+THIGH_R);
 switch(b){
  case THIGH_R:case THIGH_L:return o.hip.z;case SHIN_R:case SHIN_L:return o.ankleZ+o.shin;
  case UPPER_L:case UPPER_R:return o.shoulder.z;case FORE_L:case FORE_R:return o.elbow.z;case HAND_L:case HAND_R:return o.wrist.z;
  case NAPE:return o.neckZ+.45f*o.reach*cos1(o.rise);case SKULL:return o.neckZ+o.reach*cos1(o.rise);
  default:return 0;
 }
}
float hingeOf(int id){return builds[rowOf(int(bodies[id][5]))].hinge;}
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
 const Build &o=builds[rowOf(poseIn[0])];const float *g=poseIn+4,a=poseIn[3];hinge=o.hinge;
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
// The second pair of legs, on hips of their own that keep to the ground there.
bool fourLegged(const Stance &s){return buildOf(s).hind>0;}
Reach hindLeg(const Stance &s,int i){
 const float *f=feet[s.id],*g=gaits[s.id];const int j=i>0;
 Build o=buildOf(s);o.hip.x-=o.hind;
 const float own[12]={.6f*g[0],0,0,-g[3],-g[4],g[5],g[6],0,.35f*g[8]+f[10],0,.25f*g[10],0};
 Reach r=legAt(o,i,f[4+2*j],f[5+2*j],f[8+j],s.bob,own);
 auto at=[](V v){return pos(v.x,v.y,v.z);};
 return {at(r.a),at(r.b),at(r.c)};
}
Reach armOf(const Stance &s,int a){
 auto &o=buildOf(s);const float y=a;
 return reachOf(s,a,{o.shoulder.x+s.lean*o.armLean,y*o.shoulder.y,o.shoulder.z+s.bob},
  {o.elbow.x+s.lean*.5f,y*o.elbow.y,o.elbow.z+s.bob*o.elbowBob},{o.wrist.x+s.lean*.3f,y*o.wrist.y,o.wrist.z+s.bob*o.wristBob});
}
#include "titan-hand.h"
// Draws a part at another size around the point it is built from.
struct Swell {
 V x=axisX,y=axisY,z=axisZ;float u=k;
 Swell(float f){axisX=axisX*f;axisY=axisY*f;axisZ=axisZ*f;k*=f;}
 ~Swell(){axisX=x;axisY=y;axisZ=z;k=u;}
};
void legs(const Stance &s,const Coat &c,bool clawed,V nail){
 if(imprint::walking)return;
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
   jewel(e+axisX*11.5f,{5,wide*.24f*keen*lid,wide*.24f*keen*lid},rgb(0x070505),wide>10?12:8);
  }
  jewel(e,{mn(13,wide*.7f),wide,2+high*lid},glow,wide>10?14:8);
  jewel(e+axisX*6.5f+axisY*(a*-3*(1-keen)),{8,wide*.5f,1+high*.62f*lid},mix(glow,V{255,255,255},.72f),wide>10?14:7);
 }
}
// Lengths of the neck with a gap or a fold between them. `part` draws one from
// point to point, with its place along the neck and its number.
template<class F> void vertebrae(const Stance &s,int n,float from,float to,F part){
 for(int i=0;i<n;i++){const float a=mix(from,to,float(i)/n),b=mix(from,to,(i+1.f)/n);part(s.along(a),s.along(b),(a+b)*.5f,i);}
}
void bindNape(const Stance &s,int from){const V a=s.along(.45f),b=s.along(.55f);bind(s.id,from,NAPE,a,limbFrame(b,a,axisY));}
void bindSkull(const Stance &s,int from){Nod tilt(s.id);bind(s.id,from,SKULL,s.head,bodyFrame());}
float blink(const Stance &s){return sm(.996f,.976f,cos1(s.t*.91f+s.id*1.74f));}

// A mountain that stood up. Its shoulders are peaks above the snow line, and
// forests hold on wherever a ledge is wide enough.
void cairn(Stance &s){
 Coat rock={STONE,mix(rgb(0x6d6860),rgb(0xe0a171),s.hit*.46f),rgb(0x25211f),rgb(0xe6eef7),40,0,3};rock.broken=.55f;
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
  own.salt=53;own.grows=BARE;own.broken=.8f;{HandLook look={CLIFF,own,rock.dark,rock.dark};drawHand(h,look,open?0:-1);}
  bind(s.id,from,palmOf(a),h.at,handFrame(h));
 };
 if(s.part){Torso bent(s.id);return arm(s.part==2?1:-1);}
 legs(s,scree,false,{});
 Torso bent(s.id);
 int from=count;
 // Hips like a rock shelf, a waist, then a back that carries the mountain.
 Ring body[]={{pos(-16,0,262+bob*.3f),60,56},{pos(-22,0,308+bob*.35f),166,120},{pos(-36,0,372+bob*.45f),186,142},{pos(-58+lean*.2f,0,452+bob*.6f),198,160},
  {pos(-74+lean*.5f,0,548+bob*.85f),262,190},{pos(-74+lean*.8f,0,652+bob),318,208},{pos(-58+lean,0,744+bob),292,190},{pos(-34+lean,0,812+bob),188,140},{pos(-26+lean,0,846+bob),0,0}};
 skin(body,9,axisY,36,44,high);
 // A massif on the left shoulder, a broken one on the right.
 for(int a=-1;a<=1;a+=2)for(int j=0;j<7;j++){
  if(farRig&&j>3)continue;
  float f=rand1(j*7+a+40),y=a*(132+j*36.f+f*18),x=-150+(j%3)*62+lean*.9f;
  float base=752-sq(j-1)*4.4f+bob,ht=(j<2?84:j<5?168:92)*(.62f+.62f*f)*(a>0?1.12f:.6f);
  Coat p=high;p.salt=j+a*9;p.rough=30;p.dense=.1f;
  V top=pos(x-16+22*f,y+a*(13+20*f),base+ht);
  crag(pos(x,y,base-64),top,72+22*f-j*3,p);
 }
 // Slabs hang from the chest like the front of a glacier.
 for(int a=-1;a<=1;a+=2)for(int j=0;j<4;j++){
  float y=a*(60+j*58.f),z=640-j*24.f+bob;Coat p=scree;p.salt=30+j*a;p.rough=24;
  crag(pos(114-j*20+lean*.7f,y,z+52),pos(98-j*22+lean*.5f,y*.86f,z-138-44*(j%2)),52,p);
 }
 bind(s.id,from,TRUNK,pos(lean,0,bob),bodyFrame());
 arms(s,arm);
 Region face(s.id,1);
 from=count;
 V head=s.head;rock.grows=high.grows=BARE;
 // Three boulders on one another, and dark rock turning between them.
 Coat pith=rock;pith.main=rock.main*.62f;pith.salt=31;
 {Ring q[6];for(int i=0;i<6;i++){const float t=i/5.f;q[i]={s.along(t),mix(150,96,t),mix(124,88,t)};}skin(q,6,axisY,20,16,pith);}
 vertebrae(s,3,.06f,.92f,[&](V a,V b,float t,int i){
  const float w=mix(176,124,t)*(i%2?.95f:1.03f),d=w*.86f;Coat c=i<2?high:rock;c.salt=33+i;c.rough=22;c.snow=.8f;
  Ring q[]={{mix(a,b,.04f),w*.66f,d*.66f},{mix(a,b,.17f),w*.97f,d*.97f},{mix(a,b,.55f),w,d},{mix(a,b,.88f),w*.90f,d*.90f},{mix(a,b,1.02f),w*.62f,d*.62f}};
  skin(q,5,axisY,farRig?10:20,farRig?5:12,c);
  // A broken fin on the back of each one.
  if(!farRig){const V r=norm(b-a),out=norm(axisX*-1-r*dot(axisX*-1,r));V m=mix(a,b,.5f);
   Coat f=high;f.salt=43+i;f.rough=11;horn(m+out*(d*.55f*k),m+out*((d+46-26*t)*k)+r*(24*k),r*(5*k),30-9*t,.62f,9,f);}
 });
 bindNape(s,from);from=count;
 {Nod tilt(s.id);
// A cliff for a face: a brow that overhangs, eyes in two caves beneath it,
 // a ridge of a nose, broken cheeks and an underjaw like a quarry's edge.
 Swell big(1.46f);
 Coat b=high;b.rough=15;b.salt=61;b.snow=1;b.broken=.7f;
 Ring skull[]={{head-axisX*78+axisZ*10,34,34},{head-axisX*42+axisZ*24,84,78},{head+axisX*6+axisZ*30,94,76},{head+axisX*42+axisZ*20,82,60},{head+axisX*58+axisZ*8,62,44},{head+axisX*63+axisZ*6,.2f,.2f}};
 skin(skull,6,axisY,30,22,b);
 Coat d=rock;d.rough=11;d.broken=1;d.main=rock.main*1.10f;Coat pit=rock;pit.main=rgb(0x14100e);pit.dark=rgb(0x070505);pit.grows=BARE;pit.snow=0;pit.rough=5;
 const float keen=acts[s.id][14];
 for(int a=-1;a<=1;a+=2){
  // The cave first, then the light that lives in it.
  V e=head+axisX*60+axisY*(a*37)+axisZ*4;d.salt=64+a;
  Ring cave[]={{e-axisX*22,26,22},{e-axisX*4,33,24},{e+axisX*6,30,21},{e+axisX*8,.2f,.2f}};skin(cave,4,axisY,14,6,pit);
  Ring cheek[]={{head-axisX*8+axisY*(a*84)-axisZ*4,20,34},{head+axisX*40+axisY*(a*80)-axisZ*30,25,26},{head+axisX*72+axisY*(a*58)-axisZ*40,22,17},{head+axisX*86+axisY*(a*36)-axisZ*39,14,10},{head+axisX*91+axisY*(a*26)-axisZ*38,.2f,.2f}};
  skin(cheek,5,axisY,16,14,d);
  // Two slabs of brow that meet over the nose and give it its frown.
  Ring lid[]={{head+axisX*20+axisY*(a*104)+axisZ*46,14,14},{head+axisX*58+axisY*(a*82)+axisZ*(47-3*keen),15,24},{head+axisX*82+axisY*(a*44)+axisZ*(41-5*keen),16,26},{head+axisX*92+axisY*(a*8)+axisZ*(30-6*keen),15,22},{head+axisX*91-axisY*(a*6)+axisZ*(28-6*keen),.2f,.2f}};
  Coat w=d;w.salt=70+a;w.snow=1;skin(lid,5,axisZ,14,14,w);
 }
 {d.salt=74;Ring nose[]={{head+axisX*74+axisZ*30,13,16},{head+axisX*88+axisZ*8,13,16},{head+axisX*101-axisZ*22,20,16},{head+axisX*95-axisZ*36,18,10},{head+axisX*86-axisZ*40,.2f,.2f}};skin(nose,5,axisY,14,14,d);}
 eyes(head+axisX*70+axisZ*2,15,10,38,glow,blink(s),keen);
 // The dark of its mouth, and a slow jaw with teeth like standing stones.
 const float gape=3*sin1(s.t*2)+36*acts[s.id][11];
 {Coat gum=pit;Ring throat[]={{head-axisX*40-axisZ*24,46,34},{head+axisX*14-axisZ*40,62,36},{head+axisX*62-axisZ*48,48,22},{head+axisX*72-axisZ*50,30,14},{head+axisX*74-axisZ*50,.2f,.2f}};skin(throat,5,axisY,14,8,gum);}
 V jaw=head+axisX*36-axisZ*(74+gape);d.salt=78;d.rough=12;
 Ring chin[]={{jaw-axisX*74+axisZ*(24+.5f*gape),58,30},{jaw-axisX*30+axisZ*8,82,32},{jaw+axisX*22+axisZ*2,74,30},{jaw+axisX*54+axisZ*6,52,25},{jaw+axisX*68+axisZ*8,28,15},{jaw+axisX*72+axisZ*8,.2f,.2f}};
 skin(chin,6,axisY,24,16,d);
 for(int j=0;j<(farRig?4:8);j++){
  const float y=(j-(farRig?1.5f:3.5f))*(farRig?24:13),f=rand1(j+90);Coat p=d;p.salt=j;p.rough=3;p.main=rock.main*1.3f;p.snow=0;
  V a=jaw+axisX*(56-.0085f*y*y)+axisY*y+axisZ*22;horn(a-axisZ*8,a+axisZ*(13+9*f)+axisX*2,axisX*1,7.5f+2*f,.8f,6,p);
 }
 // What hangs from its chin came down over ten thousand winters.
 for(int j=0;j<(farRig?5:11);j++){
  float y=(j-(farRig?2:5))*(farRig?26:12.2f),f=rand1(j+90);
  Coat p=d;p.salt=j;p.rough=6;
  V a=jaw+axisX*(48-.0082f*y*y-(j%2)*16)+axisY*y-axisZ*14;
  horn(a,a-axisZ*(26+f*42-ab(y)*.25f)-axisX*(6+9*f),axisX*6,13+4*f,.8f,7,p);
 }
 }
 bindSkull(s,from);
 if(farRig||!gpu)return;
 // Meltwater leaves the shoulders as thin falls, breaking into spray. Slow
 // apparent speed at this range is what sells the drop.
 for(int j=0;j<3;j++){
  float y=j==0?-206:j==1?178:-84,x=j==2?132:112,top=650-j*22+bob,len=250+60*j;
  V last={};float was=0;U before=0;
  for(int n=0;n<=16;n++){
   float f=n/16.f,flow=.72f+.28f*noise(n*.55f-age*1.15f,j*9.f);
   // Water falls straight down, also from a body that bows.
   V p=pos(x+lean*.7f+22*root(f)+6*sin1(f*5+j),y+4*sin1(f*7+age*.6f),top)-V{0,0,1}*(k*len*f);
   float w=(2+6*f)*(.8f+.2f*flow);
   U ink=(tint(mix(rgb(0xe9f6ff),rgb(0xb9d3e2),f)*(.90f+.10f*flow),.80f)&0xffffff)|0x6000000;
   if(n){
    const U lo=(ink&0xffffff)|U(mx(1,6*(1-f*.9f)))<<24;
    V r=norm(cross(p-last,p-(eye-modelTile)))*k;
    V a=modelCam(last-r*was),b=modelCam(last+r*was),c=modelCam(p-r*w),d=modelCam(p+r*w);
    tri(a,b,c,before,before,lo);tri(c,b,d,lo,before,lo);
   }
   before=ink;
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
  bind(s.id,from,palmOf(a),h.at,handFrame(h));
 };
 if(s.part){Torso bent(s.id);return arm(s.part==2?1:-1);}
 // Shaggy to the shin, bare below it. Four of them, like any herd animal's.
 for(int j=0;j<4;j++){
  const int i=j&1?1:-1;const bool hind=j>1;
  Region leg(s.id,i<0?4:5);
  const float foot=hind?feet[s.id][8+(j&1)]:s.q[i<0?14:15];auto [a,knee,ankle]=hind?hindLeg(s,i):legOf(s,i);
  Coat own=mane;own.salt+=i*11+20+hind*5;own.dense=.34f;own.tall=62;
  limbSkin(s.id,a,knee,ankle,buildOf(s).leg,axisY,thighOf(i,hind),own);
  own.grows=BARE;Sole pad(s.id,i,foot,hind);pad.contact(false,hide.dark);
  footSkin(s.id,pad,ankle,Bone(thighOf(i,hind)+2),own,true,bone.main*.6f);
 }
 // The long back behind it: a barrel that hangs between two pairs of hips.
 {const Build &o=builds[1];const float *g=gaits[s.id],low=g[8],rear=.35f*low+feet[s.id][10],y=.6f*g[0];int from=count;Coat back=mane;back.salt=9;back.dense=.40f;back.tall=104;
  auto on=[&](float u,float z,float w,float d){const float x=mix(g[10],-o.hind+.25f*g[10],u);return Ring{pos(x-(u<0?u*-60:0),mix(g[0],y,sat(u)),z+mix(low,rear,sat(u))+bob*.4f),w,d};};
  Ring barrel[]={on(1.36f,430,0,0),on(1.32f,432,62,60),on(1.18f,446,122,116),on(1,456,146,132),on(.78f,440,150,136),on(.5f,424,160,146),on(.24f,440,158,148),on(.02f,470,140,132),on(-.2f,488,90,84),on(-.24f,488,0,0)};
  skin(barrel,10,axisY,32,36,back);
  // A ridge of long hair down the spine.
  Coat crest=mane;crest.salt=12;crest.dense=.7f;crest.tall=126;crest.rough=10;
  Ring ridge[]={on(1.30f,474,18,16),on(1.1f,548,48,40),on(.78f,552,50,42),on(.5f,546,54,44),on(.2f,572,60,46),on(.02f,600,46,40)};
  if(!farRig)skin(ridge,6,axisY,12,20,crest);
  const Frame f=limbFrame(on(0,470,0,0).c,on(1,470,0,0).c,axisY);bind(s.id,from,REAR,on(0,0,0,0).c,{f.z,f.x,f.y*-1}); // along the spine, across, up
 }
 Torso bent(s.id);
 int from=count;
 Ring body[]={{pos(-30,0,356+bob*.3f),50,50},{pos(-44,0,406+bob*.35f),142,114},{pos(-62,0,476+bob*.45f),146,134},{pos(-74+lean*.2f,0,566+bob*.6f),148,142},
  {pos(-72+lean*.5f,0,660+bob*.85f),188,162},{pos(-56+lean*.8f,0,756+bob),226,182},{pos(-28+lean,0,842+bob),184,154},{pos(14+lean,0,884+bob),124,108},{pos(56+lean,0,880+bob),90,82},{pos(84+lean,0,868+bob),60,56}};
 skin(body,10,axisY,36,44,mane);
 bind(s.id,from,TRUNK,pos(lean,0,bob),bodyFrame());
 arms(s,arm);
 Region face(s.id,1);
 from=count;
 // Muscle under long hair, thick at the shoulders like a bison's.
 {Coat ruff=mane;ruff.dense=.86f;ruff.tall=104;ruff.salt=61;
 Ring q[7];for(int i=0;i<7;i++){const float t=i/6.f;q[i]={s.along(t),mix(128,80,t)+7*sin1(PI*t),mix(116,74,t)+9*sin1(PI*t)};}
 skin(q,7,axisY,24,26,ruff);}
 bindNape(s,from);from=count;
 {Nod tilt(s.id);
 Swell big(1.26f);
 V h=s.head+axisX*6;Coat f=hide;f.rough=10;f.salt=66;f.main=hide.main*.82f;
 float gape=.06f+.03f*sin1(s.t*2)+mx(.42f*sm(1.7f,2.6f,s.wind)*(1-sm(3.6f,4.6f,s.wind)),.46f*acts[s.id][11]);
 // A broad brow, a narrow bridge and a wide, wet muzzle.
 Ring skull[]={{h-axisX*78+axisZ*14,48,48},{h-axisX*34+axisZ*26,92,74},{h+axisX*20+axisZ*20,84,64},{h+axisX*56-axisZ*2,56,50},{h+axisX*90-axisZ*26,45,40},{h+axisX*118-axisZ*45,54,38},{h+axisX*138-axisZ*56,47,30},{h+axisX*149-axisZ*62,26,16},{h+axisX*152-axisZ*64,0,0}};
 skin(skull,9,axisY,30,30,f);
 {Coat w=f;w.rough=2;w.main=hide.main*.42f;w.dark=hide.dark*.7f;Coat hole=w;hole.main=hole.dark=rgb(0x050607);hole.rough=0;
 // The nose leather, two nostrils that smoke when it is cold or angry.
 Ring pad[]={{h+axisX*126-axisZ*36,30,12},{h+axisX*146-axisZ*48,33,17},{h+axisX*157-axisZ*62,28,14},{h+axisX*156-axisZ*72,14,7},{h+axisX*154-axisZ*75,.2f,.2f}};skin(pad,5,axisY,18,10,w);
 for(int a=-1;a<=1;a+=2){
  const V n=h+axisX*151+axisY*(a*25)-axisZ*55;Ring rim[]={{n-axisX*16-axisY*(a*5),17,15},{n,16,14},{n+axisX*8+axisY*(a*3),11,10},{n+axisX*9+axisY*(a*3),.2f,.2f}};w.salt=a;skin(rim,4,axisY,12,6,w);
  oval(n+axisX*7+axisY*(a*4)-axisZ*1,{5,8,7},V{4,5,6},8);
  // Cheekbones that run back from the muzzle under the eyes.
  Coat c=f;c.salt=68+a;c.rough=6;c.main=hide.main*.95f;Ring cheek[]={{h-axisX*38+axisY*(a*84)-axisZ*2,16,26},{h+axisX*16+axisY*(a*78)-axisZ*8,20,24},{h+axisX*60+axisY*(a*55)-axisZ*22,16,16},{h+axisX*92+axisY*(a*42)-axisZ*38,9,9},{h+axisX*100+axisY*(a*39)-axisZ*42,.2f,.2f}};skin(cheek,5,axisY,14,14,c);
  // A socket deep enough for the light in it to glow.
  Ring pit[]={{h+axisX*36+axisY*(a*50)+axisZ*17,18,16},{h+axisX*52+axisY*(a*62)+axisZ*12,19,15},{h+axisX*57+axisY*(a*66)+axisZ*11,15,11},{h+axisX*58+axisY*(a*67)+axisZ*11,.2f,.2f}};skin(pit,4,axisY,12,6,hole);
 }}
 V out=axisX*cos1(gape+.34f)-axisZ*sin1(gape+.34f),hinge=h-axisX*4-axisZ*40;
 Ring jaw[]={{hinge-out*22,48,26},{hinge+out*34,60,30},{hinge+out*92,46,22},{hinge+out*126,34,17},{hinge+out*140,14,8}};
 Coat low=f;low.grows=HAIR;low.dense=.8f;low.tall=74;low.tip=mane.tip;
 skin(jaw,5,axisY,18,14,low);
 for(int a=-1;a<=1;a+=2){
  Coat r=f;r.rough=5;r.main=hide.main*.7f;
  V e=h+axisX*50+axisY*(a*62)+axisZ*32;
  horn(e+axisX*26-axisY*(a*14)-axisZ*12,e-axisX*62+axisY*(a*24)+axisZ*18,axisZ*12+axisY*(a*8),17,.85f,12,r);
  // Horns that leave the brow sideways, sink, then climb. Their span is
  // wider than a stadium.
  bone.salt=a;
  V p=h-axisX*18+axisY*(a*70)+axisZ*52;
  Ring q[]={{p-axisY*(a*34),38,38},{p+axisY*(a*20)-axisZ*2,36,35},{p+axisY*(a*96)-axisX*16-axisZ*20,29,28},{p+axisY*(a*166)-axisX*4+axisZ*4,21,20},{p+axisY*(a*206)+axisX*26+axisZ*66,12,12},{p+axisY*(a*204)+axisX*52+axisZ*128,0,0}};
  skin(q,6,axisX,farRig?7:14,farRig?7:20,bone);
 }
 // A forelock falls between them.
 Coat hair=mane;hair.dense=.9f;hair.tall=46;hair.rough=8;hair.salt=71;
 Ring tuft[]={{h-axisX*70+axisZ*50,20,20},{h-axisX*36+axisZ*78,62,30},{h+axisX*8+axisZ*74,56,26},{h+axisX*34+axisZ*58,20,12}};
 skin(tuft,4,axisY,16,10,hair);
 eyes(h+axisX*61+axisZ*11,11,8.5f,64,glow,blink(s),acts[s.id][14]);
 // Charge gathers in the throat before the lightning leaves it.
 float arc=sm(1.2f,3.2f,s.wind)*(1-sm(3.9f,4.5f,s.wind));
 if(arc>.02f)jewel(hinge+out*84+axisZ*16,{44*arc,27*arc,14*arc},{190,244,255},9);
 }
 bindSkull(s,from);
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
  casing(r.a+axisZ*6,66,46,46,.86f,steel);casing(r.a+axisZ*60,50,34,9,.7f,trim*.8f);beam(r.a-axisY*(a*96),r.a+axisY*(a*30),30,30,dark,14);
  strut(r.a,r.b,30,32,dark,0,1);strut(r.a,r.b,42,46,steel,.28f,.86f);
  bind(id,from,upperOf(a),r.a,limbFrame(r.a,r.b,axisY));from=count;
  drum(r.b-axisY*44,r.b+axisY*44,37);
  strut(r.b,r.c,34,36,dark,0,1);strut(r.b,r.c,46,52,steel,.16f,.92f);strut(r.b,r.c,53,59,trim*.7f,.80f,.90f);
  if(!farRig)warn(mix(r.b,r.c,.5f)+axisY*(a*54),a+9);
  bind(id,from,Bone(upperOf(a)+1),r.b,limbFrame(r.b,r.c,axisY));from=count;
  {Coat plate={PLATE,steel,steel*.5f,rgb(0),0,0,1};HandLook look={TOWER,plate,dark,trim*.9f};drawHand(h,look,open?2:-1);}
  bind(id,from,palmOf(a),h.at,handFrame(h));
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
  strut(hip,knee,38,40,dark,-.05f,1);strut(hip,knee,54,58,steel,.02f,.80f);
  if(!farRig)for(int j=-1;j<=1;j+=2)beam(mix(hip,knee,.04f)+axisY*(j*58),mix(hip,knee,.95f)+axisY*(j*46),6,6,pale,6);
  bind(id,from,thighOf(i),hip,limbFrame(hip,knee,axisY));from=count;
  drum(knee-axisY*54,knee+axisY*54,46);
  strut(knee,ankle,40,40,dark,0,1);strut(knee,ankle,52,56,steel,.18f,.90f);
  V guardAt=mix(knee,ankle,.02f)+axisX*44;casing(guardAt,18,42,50,.66f,trim*.8f);
  if(!farRig){
   for(int j=-1;j<=1;j+=2)beam(ankle+axisY*(j*52)-axisX*42,knee+axisY*(j*42)-axisX*46,8,8,pale,7);
   warn(guardAt+axisX*20+axisZ*56,i+3);
  }
  bind(id,from,Bone(thighOf(i)+1),knee,limbFrame(knee,ankle,axisY));from=count;
  {Sole pad(id,i,foot);pad.contact(true,dark);
  V p=pad.base+axisZ*8;
  casing(p+axisX*20+axisZ*22,142,84,24,.86f,dark);casing(p+axisX*10+axisZ*54,98,70,22,.72f,steel);casing(p+axisZ*88,64,56,20,.8f,steel);
  for(int j=-1;j<=1;j++)casing(p+axisX*164+axisY*(j*52)+axisZ*18,38,22,22,.62f,pale*.8f);
  bind(id,from,Bone(thighOf(i)+2),pad.base,bodyFrame());}
 }
 Torso bent(id);int from=count;
 V hip=pos(-24,0,552+bob*.3f),chest=pos(-24+lean*.7f,0,800+bob);
 // Hips like a bridge bearing, then a waist no wider than its spine.
 casing(hip-axisZ*4,74,104,34,.86f,steel);casing(hip-axisZ*50,44,40,26,1.5f,dark);casing(hip+axisZ*36,58,76,8,.9f,trim*.8f);
 for(int j=0;j<7;j++){float f=.16f+j*.075f;V p=mix(hip,chest,f);beam(p-axisZ*(j%2?9:6),p+axisZ*(j%2?9:6),j%2?44:58,j%2?44:56,j%2?dark:steel,farRig?8:18);}
 if(!farRig)for(int a=-1;a<=1;a+=2)for(int j=-1;j<=1;j+=2)beam(hip+axisY*(a*74)+axisX*(j*34)+axisZ*30,chest+axisY*(a*92)+axisX*(j*50)-axisZ*76,8,6,pale,7);
 // A tall chest like the prow of a ship, widening to a deck at the shoulders.
 casing(chest-axisZ*62,72,92,32,1.24f,steel);casing(chest+axisZ*16,96,126,48,1.20f,steel);casing(chest+axisZ*76,118,154,14,1.02f,dark);casing(chest+axisZ*98,104,140,14,.8f,steel);
 casing(chest+axisX*94+axisZ*12,22,42,66,.7f,steel*1.12f);
 // Reactor: a deep well of light behind heavy louvres.
 V well=chest+axisX*112+axisZ*16;
 beam(well-axisX*20,well+axisX*10,46,50,dark,20);
 {int a=count;beam(well+axisX*6,well+axisX*11.5f,40,38,V{255,166,58}*(.72f+.2f*sin1(s.t*2)),20);shine(a);}
 for(int j=-2;j<=2;j++){float w=root(mx(1,41*41-sq(j*15.f)));casing(well+axisX*14+axisZ*(j*15),4,w,3,1,dark);}
 // The city it wandered off with: a spine of towers down its back, tallest in
 // the middle. None of them stands higher than the collar.
 for(int j=0;j<14;j++){
  if(farRig&&j%2)continue;
  const U n=j*13+600;const int row=j/5;const float y=(j%5-2)*47.f+8*(rand1(n)-.5f),x=-112-row*30.f+ab(y)*.16f;
  const float w=15+rand1(n+2)*8,d=14+rand1(n+3)*8,up=92-ab(y)*.42f-row*70+46*rand1(n+4),down=-96-rand1(n+5)*70+row*20;
  const V col=mix(steel,dark,rand1(n+5)*.55f);
  casing(chest+axisX*x+axisY*y+axisZ*((up+down)*.5f),d,w,(up-down)*.5f,.9f,col);casing(chest+axisX*x+axisY*y+axisZ*(up+12),d*.62f,w*.62f,13,.9f,col*.92f);
  if(!farRig&&j%3==0){V top=chest+axisX*x+axisY*y+axisZ*(up+24);beam(top,top+axisZ*(10+18*rand1(n+6)),1.6f,.6f,pale,4);warn(top+axisZ*(12+18*rand1(n+6)),n);}
 }
 bind(id,from,TRUNK,pos(lean*.7f,0,bob),bodyFrame());
 arms(s,arm);
 Region face(id,1);
 from=count;
 V head=s.head;
 // A crane's boom: collars around a dark core, and four rams that lift it.
 vertebrae(s,5,0,.94f,[&](V a,V b,float t,int i){
  beam(a,b,mix(52,46,t),mix(52,46,t),dark,14);
  if(i%2==0)beam(mix(a,b,.05f),mix(a,b,.95f),mix(74,64,t),mix(72,62,t),i%4?steel*.86f:steel,farRig?8:18);
 });
 for(int q=0;q<4;q++){
  // Rod and cylinder, from the deck to the third collar and on to the skull.
  const V o=axisY*((q&1?1:-1)*(q&2?48:62));V last;
  for(int i=0;i<=6;i++){const float t=.02f+.92f*i/6;const V a=s.along(t),r=norm(s.along(t+.02f)-a),out=axisX*-1-r*dot(axisX*-1,r);
   V p=a+o*(1-.24f*t)+norm(out)*((q&2?-46:52)*(1-.25f*t)*k);if(i)beam(last,p,i%2?7.f:4.5f,i%2?7.f:4.5f,i%2?dark*1.5f:pale,6);last=p;}
 }
 bindNape(s,from);from=count;
 {Nod tilt(id);
 // A helmet as large as a stadium. It is a head from every side: a face in
 // front, ears at the sides, a lit grille and a mohawk of fins behind.
 Swell big(1.42f);
 const float keen=acts[id][14],lid=blink(s);
 casing(head-axisX*10+axisZ*8,78,72,44,.96f,steel);casing(head-axisX*14+axisZ*66,74,68,15,.74f,steel*1.05f);casing(head-axisX*16+axisZ*85,54,48,6,.7f,dark);
 casing(head-axisX*4-axisZ*44,66,62,10,1.06f,dark);
 // Brow, eyes and cheeks. One unbroken visor, with a bright iris behind it.
 casing(head+axisX*70+axisZ*42,24,77,11,.88f,steel*1.12f);casing(head+axisX*80+axisZ*33,17,70,4,1,dark);
 casing(head+axisX*66+axisZ*14,9,70,18,1,dark);
 lamp(head+axisX*72+axisZ*14,63,2+10*lid,lit*.42f);
 for(int a=-1;a<=1;a+=2){
  const V e=head+axisX*76+axisZ*14+axisY*(a*31+7*sin1(s.t*.9f)*(1-keen));
  lamp(e,15+4*keen,2+(9+3*keen)*lid,mix(lit,V{255,255,255},.6f));if(keen>.02f)casing(e+axisX*6,1,7*keen,8*keen*lid,1,dark*.4f);
  casing(head+axisX*52+axisY*(a*52)-axisZ*22,30,20,19,1.1f,steel*.92f);casing(head+axisX*56+axisY*(a*58)-axisZ*4,24,12,5,1,trim*.9f);
 }
 casing(head+axisX*70+axisZ*(2),10,9,15,.8f,steel*1.1f);
 // A chin that drops when it calls, and a horn of brass lights in the mouth.
 const V jaw=head+axisX*44-axisZ*(52+26*acts[id][11]);
 casing(jaw,42,50,15,1.12f,steel*.86f);casing(jaw+axisX*38+axisZ*2,10,30,11,.9f,trim*.85f);
 for(int j=0;j<4;j++)lamp(head+axisX*76-axisZ*(20+j*5.5f),26-j*3,1.3f,signal*(.8f+.6f*acts[id][11]));
 // Behind: a grille over the machine room, warm light between its bars.
 {int a=count;casing(head-axisX*88+axisZ*10,2,46,30,1,signal*.55f);shine(a);}
 for(int j=-4;j<=4;j++)casing(head-axisX*92+axisY*(j*11.5f)+axisZ*10,4,2.6f,33,1,dark);
 for(int j=0;j<5;j++)casing(head+axisX*(38-j*30.f)+axisZ*(88+4*j-1.6f*j*j),13,5,14+3*j-.7f*j*j,.6f,trim);
 for(int a=-1;a<=1;a+=2){
  V ear=head-axisX*10+axisY*(a*76)+axisZ*8;beam(ear-axisY*(a*6),ear+axisY*(a*10),36,33,dark,farRig?10:22);beam(ear+axisY*(a*8),ear+axisY*(a*14),24,20,trim,farRig?8:18);
  V tip=ear-axisX*44+axisY*(a*20)+axisZ*(a>0?128:88);
  beam(ear-axisX*8+axisY*(a*8),tip,5,1.4f,pale,6);
  for(int j=1;j<4&&!farRig;j++){V m=mix(ear-axisX*8+axisY*(a*8),tip,j*.24f);beam(m-axisY*(12-j*2),m+axisY*(12-j*2),1.2f,1.2f,pale,4);}
  warn(tip+axisZ*4,a+20);
 }
 }
 bindSkull(s,from);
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
  shaft(r.a,r.b,40);pier(r.a,r.b,.40f,.84f,58,54,4);
  bind(id,from,upperOf(a),r.a,limbFrame(r.a,r.b,axisY));from=count;
  pin(r.b,42,44);shaft(r.b,r.c,36);pier(r.b,r.c,.20f,.94f,52,66,6);
  bind(id,from,Bone(upperOf(a)+1),r.b,limbFrame(r.b,r.c,axisY));from=count;
  {Coat glove=shade;glove.main=iron*.86f;glove.dark=iron*.42f;glove.cap=patina;HandLook look={FOUNDRY,glove,deepIron,brass};drawHand(h,look,open?3:-1);}
  bind(id,from,palmOf(a),h.at,handFrame(h));
 };
 if(s.part){Torso bent(s.id);return arm(s.part==2?1:-1);}
 for(int i=-1;i<=1;i+=2){
  Region leg(id,i<0?4:5);
  const float foot=s.q[i<0?14:15];auto [hip,knee,ankle]=legOf(s,i);
  int from=count;
  shaft(hip,knee,50);pier(hip,knee,-.10f,.76f,92,80,6);
  bind(id,from,thighOf(i),hip,limbFrame(hip,knee,axisY));from=count;
  pin(knee,56,62);shaft(knee,ankle,50);pier(knee,ankle,.24f,1.0f,78,98,6);
  bind(id,from,Bone(thighOf(i)+1),knee,limbFrame(knee,ankle,axisY));from=count;
  {Sole pad(id,i,foot);pad.contact(true,deepIron);
   // Stepped footings, like the base of a bridge pier.
   constexpr float toe[][2]={{4,0},{6,112},{22,116},{30,104},{44,102},{52,88},{76,84},{84,70},{100,62},{108,0}};
   turned(pad.base+axisX*22,toe,10,24,20,plate);
   beam(pad.base+axisX*22+axisZ*9,pad.base+axisX*22+axisZ*17,118,118,brass,farRig?12:24);
   bind(id,from,Bone(thighOf(i)+2),pad.base,bodyFrame());}
 }
 Torso bent(id);
 int from=count;
 V body=pos(-24+lean*.8f,0,bob),hips=pos(-20+lean*.3f,0,bob*.4f);
 // A girdle over the hips with a skirt of loose plates, then a stacked waist.
 constexpr float girdle[][2]={{284,0},{288,120},{306,160},{350,170},{376,150},{384,0}};
 turned(hips,girdle,6,28,12,plate,.90f);
 for(int j=0;j<(farRig?8:16);j++){
  float a=TAU*j/(farRig?8:16),sway=4*sin1(s.t*2+j);V d=axisX*(cos1(a)*160)+axisY*(sin1(a)*172),p=hips+d+axisZ*352;
  beam(p,p+d*(.10f+.004f*sway)-axisZ*(48+10*(j%2)),18,23,j%4==0?patina*.8f:iron*.8f,6);
 }
 // The furnace is a bell itself: a flaring lip over the hips, a long curve to
 // the shoulders, a round top.
 constexpr float vessel[][2]={{372,0},{366,214},{374,246},{392,250},{424,232},{486,206},{560,188},{636,180},{690,166},{726,136},{748,88},{756,0}};
 turned(body,vessel,12,48,44,plate,.88f);
 for(int j=0;j<3;j++){
  constexpr float at[][2]={{396,249},{520,198},{664,174}};
  Ring r[]={{body+axisZ*(at[j][0]-9),at[j][1]*.96f,at[j][1]*.84f},{body+axisZ*(at[j][0]-7),at[j][1]+7,at[j][1]*.88f+7},{body+axisZ*(at[j][0]+7),at[j][1]+7,at[j][1]*.88f+7},{body+axisZ*(at[j][0]+9),at[j][1]*.96f,at[j][1]*.84f}};
  Coat c=plate;c.main=j==1?brass:pale;skin(r,4,axisY,40,6,c);
 }
 // Buttresses down the back and flanks.
 if(!farRig)for(int j=0;j<9;j++){float a=PI*(.42f+j*.145f);V d=axisX*(cos1(a)*.88f)+axisY*sin1(a);beam(body+d*234+axisZ*420,body+d*192+axisZ*548,13,13,pale*.86f,5);beam(body+d*192+axisZ*548,body+d*170+axisZ*690,13,9,pale*.86f,5);}
 // An arch in the chest with a copper bell and a small fire.
 {V at=body+axisX*160+axisZ*534;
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
  float f=rand1(j+id+811),a=PI*(.62f+.76f*f);V p=body+axisX*(cos1(a)*(96+30*rand1(j+9)))+axisY*(sin1(a)*(104+34*rand1(j+19)))+axisZ*(714-12*rand1(j+5));
  float h=22+16*rand1(j+31);beam(p,p+axisZ*h,2.4f,1.2f,rgb(0x5a3b26),4);
  stone(p+axisZ*(h*1.35f),h*.55f,h*.55f,h*.62f,mix(rgb(0xc2401f),rgb(0xeaa62c),rand1(j+77)),5);
 }
 bind(id,from,TRUNK,pos(lean*.8f,0,bob),bodyFrame());
 arms(s,arm);
 Region face(id,1);
 from=count;
 V head=s.head;
 // Iron hoops that slide in one another, brass at every third.
 vertebrae(s,farRig?4:9,0,.94f,[&](V a,V b,float t,int i){
  const float w=mix(98,74,t)*(i%2?.86f:1),u=mix(98,74,t+.05f)*(i%2?.86f:1);
  beam(a-(b-a)*.12f,b+(b-a)*.12f,w,u,i%2?deepIron:i%3==0?brass:i%4?iron:pale,farRig?10:20);
 });
 bindNape(s,from);from=count;
 {Nod tilt(id);
 Swell big(1.42f);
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
  jewel(e,{5,20,3+25*lid},flame*.8f,14);jewel(e+axisX*4-axisZ*5,{3,9,2+11*lid},mix(flame,V{255,250,232},.7f),8);
{const float keen=acts[id][14];if(keen>.02f)jewel(e+axisX*8-axisZ*4,{3,6.5f*keen*mx(lid,.4f),7.5f*keen*mx(lid,.4f)},rgb(0x070505),12);}
  beam(e+axisX*10-axisY*20+axisZ*26,e+axisX*10+axisY*20+axisZ*26,6,6,iron,6);
 }
 constexpr float roof[][2]={{40,0},{42,98},{50,106},{58,100},{72,78},{92,62},{116,46},{136,24},{146,0}};
 turned(head,roof,9,30,20,green);beam(head+axisZ*45,head+axisZ*53,108,108,brass,farRig?12:26);
 }
 bindSkull(s,from);
}
// Its crown is a weathervane that carries the jewel in a ring.
void vane(V p,int id,bool alive){
 gem[id]=count;const V iron=rgb(0x2c2622),gold=rgb(0xe0a847);
 beam(p-axisZ*20,p+axisZ*22,7,4,iron,6);
 if(alive&&!imprint::walking){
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
 if(alive&&!imprint::walking){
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
 if(o.hind>0){
  for(int i=-1;i<=1;i+=2){
   const int leg=i<0?4:5;const Reach r=hindLeg(s,i);const float *f=feet[id]+(i<0?4:6),up=feet[id][i<0?8:9];
   add(r.a,r.b,o.leg.root,o.leg.joint,leg);add(r.b,r.c,o.leg.lower,o.leg.end,leg);
   add(pos(f[0]-60,f[1],up+46),pos(f[0]+128,f[1],up+42),76,68,leg);
  }
  const float low=gaits[id][8];add(pos(-20,0,440+low),pos(-o.hind,0,450+.35f*low+feet[id][10]),140,140,0);
 }
 k=size;bone[0]=n;return bone;
}
// Draws a Titan once more beside the picture, around the middle of its feet
// and facing along x, and puts everything back afterwards. What it draws ends
// in imprint (titan-floor.h).
struct Aside {
 int id;float *q,turned;
 portrait::Restore<V> a{eye},b{right},c{up},d{front},e{cameraTail},f{modelTail},g{modelTile},h{plainX},i{plainY},j{plainZ},l{ground},n{origin},o{axisX},p{axisY},r{axisZ};
 portrait::Restore<float> s{chartEast},t{k},u{fade},z{ember};portrait::Restore<bool> v{low},w{farRig};
 portrait::Restore<int> gemAt,gemTo;portrait::Restore<int[6]> x,y;
 Aside(int id):id(id),q(bodies[id]),turned(q[4]),gemAt(gem[id]),gemTo(endGem[id]),x(firstPart[id]),y(afterPart[id]){
  modelTile=modelTail=cameraTail={};chartEast=1;k=q[3];low=params[144]==2;farRig=false;fade=0;ember=1;
  space(V{0,0,0},0,k,0);q[4]=0;plainX=axisX;plainY=axisY;plainZ=axisZ;ground=origin;
  right={1,0,0};up={0,1,0};front={0,0,1};
 }
 ~Aside(){imprint::open=imprint::walking=imprint::single=false;q[4]=turned;}
 void draw(int part){
  Stance s={q,id,q[6],q[9],q[10],q[11],0,true};s.part=part;s.join();const int kind=int(q[5]);
  imprint::open=true;
  if(!kind)cairn(s);else if(kind==2)beacon(s);else if(kind==3)bellwether(s);else vesper(s);
  if(part)return;
  Torso bent(id);Nod tilt(id);const V top=s.head+axisZ*buildOf(s).poll;if(kind==3)vane(top,id,true);else crown(top,id,true,s);
 }
};
// Takes the cast of an open right hand. See titan-floor.h.
void takeCast(int id){
 float *q=bodies[id],*p=palms[id];const int kind=int(q[5]);
 if(!legged(kind)||imprint::known(kind))return;
 portrait::Restore<float[6]> open(palms[id]);Aside one(id);
 p[3]=1;p[4]=p[5]=0;
 // From straight above the palm. Heights then count from its plane.
 const V palm=pos(p[0],p[1],p[2]);eye=palm+V{0,0,700*k};
 for(short &q:imprint::height[kind])q=imprint::none;
 imprint::now=kind;imprint::unit=k;modelTail=V{0,0,700*k};
 one.draw(3);
 imprint::topCount[kind]=0;imprint::closing=true;one.draw(3);imprint::closing=false;imprint::sortOut();imprint::made[kind]=imprint::grade();
}
// The way over a Titan, from under its right palm by the elbow and the shoulder up
// the neck to the brow. Rows of six in its own frame at size one: a point
// inside the limb, then which way is out of it for somebody who walks there.
constexpr int RoadRows=10;float road[RoadRows*6];
API(titanRoad) float* titanRoad(int id){
 if(!legged(int(bodies[id][5])))return nullptr;
 Aside one(id);float *q=bodies[id];
 Stance s={q,id,q[6],q[9],q[10],q[11],0,true};s.join();int n=0;
 auto row=[&](V p,V out){p=(p-ground)*(1/k);out=norm(out);const float v[6]={p.x,p.y,p.z,out.x,out.y,out.z};memcpy(road+6*n++,v,sizeof v);};
 Torso bent(id);Reach r=armOf(s,-1);Hand h=handOf(s,r,-1,1.3f);openArm(id,r,h);
 // On an arm that hangs, out is away from the body.
 const float hangs=ab(dot(norm(r.c-r.a),norm(plainZ)));const V over=plainZ-plainY*(1.4f*hangs*hangs);
 row(r.c+norm(h.f)*(90*k),over);row(mix(r.c,r.b,.12f),over);row(mix(r.c,r.b,.7f),over);row(mix(r.b,r.a,.3f),over);row(mix(r.b,r.a,.8f),over);row(mix(r.a,s.nape[0],.35f),plainZ);
 row(s.nape[0],plainZ-axisX);row(s.along(.5f),axisZ*.5f-axisX);
 Nod tilt(id);row(s.nape[3],axisZ*.8f-axisX);row(s.head+axisX*92,axisZ);
 return road;
}
// Gathers its skin around one place on it, and then measures how far out from
// a point inside the skin lies, all in metres at size one.
V walkEye;float walkUnit=1;
API(titanSkin) int titanSkin(int id,float x,float y,float z,float r,int armOnly){
 imprint::kept=0;if(!legged(int(bodies[id][5])))return 0;
 Aside one(id);walkUnit=k;walkEye=V{x,y,z}*k;eye=ground+walkEye;imprint::round=r*k;imprint::walking=true;
 one.draw(armOnly?3:0);return imprint::kept;
}
// The same from anywhere on it, without gathering first.
API(titanProbe) float titanProbe(int id,float x,float y,float z,float u,float v,float w,float limit,int armOnly){
 if(!legged(int(bodies[id][5])))return -1;
 Aside one(id);const float unit=k;eye=ground+V{x,y,z}*unit;imprint::line={{},{u,v,w},limit*unit,-1};imprint::walking=imprint::single=true;
 one.draw(armOnly?3:0);return imprint::line.best<0?-1:imprint::line.best/unit;
}
API(titanRay) float titanRay(float x,float y,float z,float u,float v,float w,float limit){
 const float t=imprint::along(V{x,y,z}*walkUnit-walkEye,{u,v,w},limit*walkUnit);return t<0?-1:t/walkUnit;
}
// How high a rider stands on that hand, a metres toward the fingers and b to
// the Titan's left of its palm, at size one.
API(handGround) float handGround(int id,float a,float b){takeCast(id);const int kind=int(bodies[id][5]);return legged(kind)?imprint::skinAt(kind,a,b):-1000;}
