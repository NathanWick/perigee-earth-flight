// Cairn, Vesper, Beacon and Bellwether. Each is a different answer to the same question:
// what tells the eye that this is a kilometre tall? Cairn carries snowfields,
// pines and waterfalls, Vesper small eyes in a huge hide, Beacon lit storeys, Bellwether rivets, seedlings and a small bell.
struct Stance {
 float *q;int id;float t,wind,bob,lean,hit;bool alive;
 V neck,head;
 int part=0; // a single limb that has come off, or 0 for the whole
};
Bone thighOf(int side){return side>0?THIGH_L:THIGH_R;}
Bone upperOf(int side){return side>0?UPPER_L:UPPER_R;}
struct Reach {V a,b,c;};
// The release point is also used by the ballistic path on every client.
Reach reachOf(const Stance &s,int side,V shoulder,V elbow,V wrist){
 float lift=side==1?sm(0,1.45f,s.wind)*(1-sm(1.60f,2.65f,s.wind)):0;
 float fling=side==1?sm(.99f,1.6f,s.wind)*(1-sm(1.61f,2.65f,s.wind)):0;
 float swing=sin1(s.t+side*1.3f)*9-feet[s.id][side<0?0:2]*.62f;
 auto at=[](V v){return pos(v.x,v.y,v.z);};
 V b=mix(at(elbow+V{swing*.6f,0,0}),pos(-118+fling*205,side*313,805),lift);
 V c=mix(at(wrist+V{swing*1.35f,0,ab(swing)*.18f}),pos(-110+fling*313,side*248,955),lift);
 return {at(shoulder),b,c};
}
// One row for each guardian: where its joints hang in a standing body, in
// metres at size one, and how thick each limb is. The drawing and the solid
// shapes both read this, so a limb is hit where it is seen. A new guardian
// needs a row here and nothing else to be solid.
struct Build {
 V hip;float hipBob;V knee;float stride,squat,ankleX,ankleZ;Girth leg;
 V shoulder,elbow,wrist;float armLean,elbowBob,wristBob;Girth arm;
 float seatZ,chestX,chestZ,waist,chest,skull;
};
constexpr Build builds[4]={
 {{-36,112,410},.3f,{72,136,214},58,.48f,-8,92,{136,131,104,112,92},
  {-52,276,728},{-6,372,498},{92,352,276},.8f,.7f,.3f,{122,96,74,108,74},380,-84,800,150,205,104},
 {{-36,116,420},.3f,{72,140,232},58,.48f,-8,92,{150,141,92,94,70},
  {4,178,706},{58,246,560},{182,192,484},.8f,.8f,.7f,{98,82,56,62,42},390,-62,760,165,190,82},
 {{-10,104,424},.3f,{58,131,236},54,.46f,0,78,{78,74,62,70,76},
  {-26,252,712},{-30,300,510},{66,308,300},.7f,.8f,.6f,{66,60,48,70,72},390,-34,730,125,195,90},
 {{-20,98,456},.4f,{58,112,256},54,.46f,0,78,{58,52,47,56,72},
  {-22,244,764},{-26,276,546},{44,272,322},.8f,.8f,.6f,{60,56,44,56,60},420,-24,790,130,190,90}};
const Build &buildOf(const Stance &s){return builds[int(s.q[5])&3];}
// A ruined arm has come off: it is an object of its own by then.
bool lost(int id,int part){return (part==2||part==3)&&ruined[id]>>part&1;}
template<class F> void arms(const Stance &s,F &arm){
 for(int a=-1;a<=1;a+=2)if(!lost(s.id,a>0?2:3))arm(a);
  // Cairn's shoulder tops are part of its back. The others lose the seat too.
  else if(int(s.q[5])&3)seats[s.id][a>0?1:2][2]=0;
}
Reach legOf(const Stance &s,int i){
 auto &o=buildOf(s);
 const float *f=feet[s.id]+(i<0?0:2),stride=f[0]/113,foot=s.q[i<0?14:15];
 return {pos(o.hip.x,o.hip.y*i,o.hip.z+s.bob*o.hipBob),
  pos(o.knee.x+inspect[s.id]*(o.stride+4)+stride*o.stride,o.knee.y*i,o.knee.z+foot*o.squat),
  pos(f[0]+o.ankleX,f[1],o.ankleZ+foot)};
}
Reach armOf(const Stance &s,int a){
 auto &o=buildOf(s);const float y=a;
 return reachOf(s,a,{o.shoulder.x+s.lean*o.armLean,y*o.shoulder.y,o.shoulder.z+s.bob},
  {o.elbow.x,y*o.elbow.y,o.elbow.z+s.bob*o.elbowBob},{o.wrist.x,y*o.wrist.y,o.wrist.z+s.bob*o.wristBob});
}
void heldRock(const Stance &s,V wrist,const Coat &c){
 if(s.wind<=0||s.wind>=1.6f)return;
 V p=wrist+axisZ*74;Coat r=c;r.rough=34;r.salt=77;
 Ring q[]={{p-axisZ*62,0,0},{p-axisZ*40,48,44},{p,66,60},{p+axisZ*38,46,50},{p+axisZ*60,0,0}};
 skin(q,5,axisY,14,10,r);
}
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
void eyes(V at,float wide,float high,float out,V glow,float lid){
 for(int a=-1;a<=1;a+=2){
  V e=at+axisY*(a*out);
  jewel(e,{13,wide,2+high*lid},glow,8);
  jewel(e+axisX*7+axisY*(a*-3),{7,wide*.44f,1+high*.62f*lid},mix(glow,V{255,255,255},.72f),7);
 }
}
float blink(const Stance &s){return sm(.996f,.976f,cos1(s.t*.91f+s.id*1.74f));}

// A mountain that stood up. Its shoulders are peaks above the snow line.
void cairn(Stance &s){
 Coat rock={STONE,mix(rgb(0x6d6860),rgb(0xe0a171),s.hit*.46f),rgb(0x25211f),rgb(0xe6eef7),46,0,3};
 Coat high=rock;high.snow=1;Coat scree=rock;scree.main=rock.main*.82f;
 V glow={255,122,38};
 float bob=s.bob,lean=s.lean;
 auto arm=[&](int a){
  Region limb(s.id,a>0?2:3);
  Coat own=rock;own.salt=50+a*4;own.snow=.8f;
  Reach r=armOf(s,a);
  if(a<0&&openPalm(s.id,r.a,r.b,r.c,rock.main,scree.main))return;
  limbSkin(s.id,r.a,r.b,r.c,buildOf(s).arm,axisX,upperOf(a),own);
  int from=count;
  own.salt+=3;fist(r.c+norm(r.c-r.b)*(k*42),r.c-r.b,axisX*.4f-axisY*float(a),1.28f,own,false,{});
  bind(s.id,from,Bone(upperOf(a)+1),r.b,pitchOf(r.b,r.c));
  heldRock(s,r.c,rock);
 };
 if(s.part)return arm(s.part==2?1:-1);
 legs(s,scree,false,{});
 int from=count;
 Ring body[]={{pos(-14,0,300+bob*.2f),58,56},{pos(-26,0,352+bob*.3f),134,116},{pos(-58,0,440+bob*.5f),164,152},{pos(-78+lean*.3f,0,548+bob*.7f),172,172},
  {pos(-76+lean*.6f,0,660+bob),226,188},{pos(-88+lean*.9f,0,762+bob),252,158},{pos(-112+lean,0,848+bob),200,120},{pos(-138+lean,0,908+bob),112,78},{pos(-146+lean,0,936+bob),0,0}};
 skin(body,9,axisY,36,44,high);
 // Summits on both shoulders, the outer ones lower.
 for(int a=-1;a<=1;a+=2)for(int j=0;j<7;j++){
  if(farRig&&j>3)continue;
  float f=rand1(j*7+a+40),y=a*(112+j*35.f+f*16),x=-138+(j%3)*56+lean*.9f;
  float base=822-sq(j-1)*3.6f+bob,ht=(j<2?92:j<5?176:104)*(.62f+.62f*f);
  Coat p=high;p.salt=j+a*9;p.rough=30;
  V top=pos(x-16+22*f,y+a*(13+20*f),base+ht);if(j==5)seat(s.id,a>0?1:2,top);
  crag(pos(x,y,base-64),top,64+22*f-j*3,p);
 }
 // Buttresses down the flanks and a hanging collar of slabs.
 for(int a=-1;a<=1;a+=2)for(int j=0;j<4;j++){
  float y=a*(66+j*44.f),z=668-j*30.f+bob;Coat p=scree;p.salt=30+j*a;p.rough=26;
  crag(pos(84-j*13+lean*.6f,y,z+48),pos(88-j*17+lean*.4f,y*.8f,z-150-28*(j%2)),46,p);
 }
 bind(s.id,from,TRUNK,pos(lean,0,bob));
 arms(s,arm);
 Region face(s.id,1);
 from=count;
 V head=s.head;
 Ring neck[]={{pos(-70+lean,0,780+bob),130,112},{head-axisX*58-axisZ*24,118,108},{head-axisX*10-axisZ*8,96,92}};
 skin(neck,3,axisY,20,8,rock);
 {Nod tilt(s.id,s.t);
 // Eyes burn far back under one long lintel of stone.
 Coat b=high;b.rough=22;b.salt=61;b.snow=.9f;
 Ring skull[]={{head-axisX*76+axisZ*6,40,40},{head-axisX*34+axisZ*20,108,98},{head+axisX*34+axisZ*22,112,92},{head+axisX*76+axisZ*4,86,62},{head+axisX*98-axisZ*4,50,34}};
 skin(skull,5,axisY,22,14,b);
 Coat d=rock;d.rough=15;d.main=d.main*.9f;
 V brow=head+axisX*103+axisZ*30;
 Ring lintel[]={{brow-axisY*122-axisX*50-axisZ*10,12,14},{brow-axisY*82-axisX*10,27,30},{brow-axisZ*9,35,30},{brow+axisY*82-axisX*10,27,30},{brow+axisY*122-axisX*50-axisZ*10,12,14}};
 skin(lintel,5,axisX,12,16,d);
 eyes(head+axisX*88-axisZ*5,20,7,45,glow,blink(s));
 // A slow jaw with a beard of hanging stone.
 V jaw=head+axisX*50-axisZ*(66+5*sin1(s.t*2));
 Ring chin[]={{jaw-axisX*72+axisZ*18,74,34},{jaw,96,42},{jaw+axisX*42,76,35},{jaw+axisX*62,40,18}};
 skin(chin,4,axisY,16,10,d);
 for(int j=0;j<(farRig?5:11);j++){
  float y=(j-(farRig?2:5))*(farRig?33:15.5f),f=rand1(j+90);
  Coat p=d;p.salt=j;p.rough=8;
  V a=jaw+axisX*(43-.0052f*y*y-(j%2)*18)+axisY*y-axisZ*12;
  horn(a,a-axisZ*(74+f*92-ab(y)*.5f)-axisX*(8+18*f),axisX*9,17+5*f,.8f,7,p);
 }
 for(int a=-1;a<=1;a+=2){
  Coat p=high;p.rough=14;p.salt=a+7;
  horn(head+axisY*(a*92)-axisX*8+axisZ*22,head+axisY*(a*158)-axisX*76+axisZ*118,axisY*(a*26)-axisZ*8,39,.75f,12,p);
 }
 }
 bind(s.id,from,SKULL,s.head,inspect[s.id]*.87f);
 if(farRig||!gpu)return;
 // Meltwater leaves the shoulders as thin falls, breaking into spray. Slow
 // apparent speed at this range is what sells the drop.
 for(int j=0;j<3;j++){
  float y=j==0?-214:j==1?176:-96,x=j==2?96:66,top=716-j*22+bob,len=290+70*j;
  V last={};float was=0;
  for(int n=0;n<=16;n++){
   float f=n/16.f,flow=.72f+.28f*noise(n*.55f-age*1.15f,j*9.f);
   V p=pos(x+lean*.6f+22*root(f)+6*sin1(f*5+j),y+4*sin1(f*7+age*.6f),top-len*f);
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

// A storm beast. Small deep eyes, a long jaw and plates like a sierra.
void vesper(Stance &s){
 Coat hide={SCALE,mix(rgb(0x40575a),rgb(0xe0a171),s.hit*.46f),rgb(0x0e1719),rgb(0),27,0,4};
 Coat belly=hide;belly.main=mix(rgb(0x7d7c66),hide.main,.35f);belly.dark=rgb(0x272b27);belly.rough=16;
 Coat bone={PLATE,rgb(0xb9ac8d),rgb(0x5c5140),rgb(0),0,0,0};
 V glow={86,226,255};
 float bob=s.bob,lean=s.lean;
 auto arm=[&](int a){
  Region limb(s.id,a>0?2:3);
  Coat own=hide;own.salt=40+a*3;own.rough=17;
  Reach r=armOf(s,a);
  seat(s.id,a>0?1:2,r.a+axisZ*92);
  if(a<0&&openPalm(s.id,r.a,r.b,r.c,hide.main,hide.dark))return;
  limbSkin(s.id,r.a,r.b,r.c,buildOf(s).arm,axisX,upperOf(a),own);
  int from=count;
  fist(r.c+norm(r.c-r.b)*(k*30),r.c-r.b,axisX*.2f-axisZ*.7f-axisY*(.5f*a),.88f,own,true,bone.main);
  bind(s.id,from,Bone(upperOf(a)+1),r.b,pitchOf(r.b,r.c));
  heldRock(s,r.c,{STONE,slate,basalt,rgb(0),30,0,2});
 };
 if(s.part)return arm(s.part==2?1:-1);
 legs(s,hide,true,bone.main);
 int from=count;
 Ring body[]={{pos(-30,0,286+bob*.2f),58,54},{pos(-52,0,348+bob*.3f),148,126},{pos(-74,0,452+bob*.5f),186,176},{pos(-72+lean*.3f,0,566+bob*.7f),182,184},
  {pos(-62+lean*.6f,0,668+bob),206,184},{pos(-62+lean*.8f,0,752+bob),212,166},{pos(-54+lean,0,828+bob),134,130},{pos(-12+lean,0,884+bob),97,96},{pos(48+lean,0,892+bob),80,74},{pos(98+lean,0,874+bob),56,52}};
 skin(body,10,axisY,36,44,hide);
 // Broad ventral scutes overlap down the throat and chest.
 for(int j=0;j<(farRig?5:12);j++){
  float f=j/(farRig?4.f:11.f),z=mix(400,800,f)+bob*f;
  float x=(f<.3f?mix(92,116,f/.3f):f<.7f?mix(116,116,f):mix(116,94,(f-.7f)/.3f))+lean*f*.8f,w=mix(118,82,ab(f-.4f)*1.4f);
  Ring c[]={{pos(x-52,-w,z),8,20},{pos(x-14,-w*.62f,z-2),19,27},{pos(x+3,0,z-5),24,30},{pos(x-14,w*.62f,z-2),19,27},{pos(x-52,w,z),8,20}};
  belly.salt=j;skin(c,5,axisX,10,12,belly);
 }
 bind(s.id,from,TRUNK,pos(lean,0,bob));
 arms(s,arm);
 Region face(s.id,1);
 from=count;
 {Nod tilt(s.id,s.t);
 V h=s.head+axisX*6;Coat f=hide;f.rough=11;f.salt=66;
 float gape=.10f+.05f*sin1(s.t*2)+.55f*sm(1.7f,2.6f,s.wind)*(1-sm(3.6f,4.6f,s.wind));
 Ring skull[]={{h-axisX*84+axisZ*8,44,44},{h-axisX*32+axisZ*24,96,78},{h+axisX*36+axisZ*20,90,64},{h+axisX*96+axisZ*4,64,42},{h+axisX*154-axisZ*6,53,33},{h+axisX*190-axisZ*13,38,23},{h+axisX*203-axisZ*17,0,0}};
 skin(skull,7,axisY,24,24,f);
 V out=axisX*cos1(gape)-axisZ*sin1(gape),hinge=h-axisX*22-axisZ*30;
 Ring jaw[]={{hinge-out*26,52,30},{hinge+out*30,72,33},{hinge+out*108,54,22},{hinge+out*170,43,19},{hinge+out*196,18,10}};
 Coat low=belly;low.rough=9;low.main=mix(hide.main,belly.main,.45f);
 skin(jaw,5,axisY,18,14,low);
 // Brow ridges shade the sockets.
 for(int a=-1;a<=1;a+=2){
  Coat r=f;r.rough=6;r.main=hide.main*.8f;
  V e=h+axisX*78+axisY*(a*61)+axisZ*30;
  horn(e+axisX*26-axisZ*5,e-axisX*92+axisY*(a*30)+axisZ*29,axisZ*13,17,.85f,9,r);
  // Two pairs of swept horns. The upper ones are longer than a bridge span.
  bone.salt=a;
  horn(h-axisX*36+axisY*(a*56)+axisZ*60,h-axisX*212+axisY*(a*196)+axisZ*152,axisY*(a*48)-axisZ*22,31,.86f,12,bone);
  horn(h-axisX*30+axisY*(a*80)+axisZ*8,h-axisX*142+axisY*(a*154)-axisZ*4,axisY*(a*24)-axisZ*16,21,.86f,9,bone);
  if(!farRig){
   for(int j=0;j<11;j++){
    float u=j/10.f,x=62+u*130,y=a*mix(66,34,u*u),l=(j%3==1?25:15)*(1-.3f*u);
    beam(h+axisX*x+axisY*y-axisZ*(12+18*u),h+axisX*(x+4)+axisY*(y*.97f)-axisZ*(12+18*u+l),6.4f,.2f,bone.main,5);
    V b=hinge+out*(74+u*112)+axisY*(a*mix(57,30,u*u))+axisZ*17;
    beam(b,b+axisZ*(l*.8f)+axisX*3,5.6f,.2f,bone.main,5);
   }
   for(int j=0;j<5;j++){
    V c=h-axisX*(j*22-14)+axisY*(a*(86-j*4))-axisZ*(22+j*12);
    horn(c,c-axisX*(48+8*(j%2))+axisY*(a*30)-axisZ*15,{},12,.8f,6,r);
   }
  }
 }
 eyes(h+axisX*84+axisZ*21,9,6,53,glow,blink(s));
 // Charge gathers in the throat before the lightning leaves it.
 float arc=sm(1.2f,3.2f,s.wind)*(1-sm(3.9f,4.5f,s.wind));
 if(arc>.02f)jewel(hinge+out*92+axisZ*14,{50*arc,29*arc,15*arc},{190,244,255},9);
 }
 bind(s.id,from,SKULL,s.head,inspect[s.id]*.87f);
}
// Two staggered rows of plates flank the climbing path from the tail to the
// nape. Their roots carry the light that runs up the back.
void sierra(const Stance &s){
 V glow={60,205,255},shell=mix(rgb(0x3a4c50),rgb(0xe0a171),s.hit*.4f);
 for(int j=3;j<=22;j+=farRig?2:1)for(int a=-1;a<=1;a+=2){
  if(j>19&&a>0)continue;
  float *r=ridges[s.id][j],*l=ridges[s.id][j-1],m=a>0?.55f:0;
  auto c=crosses[s.id][j];V B=axisX*c[0]+axisY*c[1]+axisZ*c[2];
  V p=mix(pos(r[0],r[1],r[2]),pos(l[0],l[1],l[2]),m),q=pos(l[0],l[1],l[2]);
  float w=mix(r[3],l[3],m),size=w*(j<17?1.75f:mix(1.7f,1.1f,(j-17)/5.f))*(.8f+.4f*rand1(j*2+a));
  V along=norm(p-q)*k,up=norm(cross(along,B));if(up.z<0)up=up*-1;
  if(j>17)up=norm(up-axisX*(.9f/k));
  up=norm(up+B*(a*.34f/root(dot(B,B))));
  V root0=p+B*(a*w*.70f)-up*(k*w*.34f);
  // Jagged outline, thick enough to catch light along the edge.
  constexpr float X[]={-.42f,-.62f,-.40f,-.44f,-.14f,-.08f,.10f,.17f,.42f,.36f,.60f,.40f};
  constexpr float Z[]={0,.30f,.40f,.72f,.80f,1.22f,1.02f,.84f,.66f,.44f,.26f,0};
  V mid=root0+up*(k*size*.42f),n=B*(size*.085f/root(dot(B,B))*k);
  int first=count;
  for(int i=0;i<12;i++){
   int e=(i+1)%12;
   V x=root0+along*(X[i]*size*.9f)+up*(k*size*Z[i]),y=root0+along*(X[e]*size*.9f)+up*(k*size*Z[e]);
   V g=norm(cross(y-mid,x-mid));
   for(int f=-1;f<=1;f+=2){
    V nn=g*float(dot(g,B)*f>0?1:-1);
    U edge=inkAt(norm(nn+up*.5f),shell*1.25f,1),core=inkAt(nn,shell*.62f,.62f);
    tri(modelCam(mid+n*float(f)),modelCam(x),modelCam(y),core,edge,edge);
   }
  }
  bind(s.id,first,TRUNK,pos(s.lean,0,s.bob));
  if(farRig)continue;
  // The pulse climbs from the tail toward the head.
  float beat=sm(.55f,1,sin1(s.t*2-j*.42f)),charge=sm(1,3,s.wind)*(1-sm(3.9f,4.6f,s.wind));
  float lit=mx(beat*.7f,charge);
  if(lit>.03f)for(int i=0;i<3;i++){
   V b=root0+along*((i-1)*size*.24f)+up*(k*size*.12f),e=mid+along*((i-1)*size*.30f)+up*(k*size*(.12f+.16f*(i==1)));
   for(int f=-1;f<=1;f+=2){int at=count;beam(b+n*(1.02f*f),e+n*(.95f*f),size*.018f*(.4f+lit),.3f,glow*lit,4);shine(at);}
  }
 }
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
  seat(id,a>0?1:2,r.a+axisZ*92);
  if(a<0&&openPalm(id,r.a,r.b,r.c,steel,trim))return;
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
  V x=norm(r.c-r.b)*k,palm=r.c+x*26;strut(r.c-x*8,r.c+x*58,50,44,dark,0,1);
  for(int j=-1;j<=1;j++){
   V p=palm+x*30+axisX*(j*30),q=p+x*52-axisY*(a*5),e=q+x*28-axisY*(a*38);
   beam(p,q,15,14,steel,8);beam(q,e,14,10,pale,8);
  }
  bind(id,from,Bone(upperOf(a)+1),r.b,pitchOf(r.b,r.c));
  heldRock(s,r.c,{STONE,slate,basalt,rgb(0),30,0,2});
 };
 if(s.part)return arm(s.part==2?1:-1);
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
 int from=count;
 V hip=pos(-34,0,424+bob*.3f),chest=pos(-34+lean*.7f,0,652+bob);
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
 beam(chest+axisZ*120,head-axisZ*20,74,60,dark,14);
 {Nod tilt(id,s.t);
 casing(head-axisX*6,84,88,72,.92f,steel);casing(head+axisZ*80,74,78,12,.8f,dark);
 casing(head+axisX*30-axisZ*52,66,66,22,1.08f,steel*.8f);
 // One unbroken visor. A bright iris drifts behind the glass.
 casing(head+axisX*78+axisZ*14,9,82,17,1,dark);
 float lid=blink(s);
 lamp(head+axisX*85+axisZ*14,72,1.5f+6.5f*lid,lit*.52f);
 lamp(head+axisX*88+axisZ*14+axisY*(26*sin1(s.t*.9f)),17,2+8*lid,mix(lit,V{255,255,255},.6f));
 for(int j=0;j<4;j++)lamp(head+axisX*97-axisZ*(43+j*7),34-j*5,1.4f,signal*.8f);
 for(int a=-1;a<=1;a+=2){
  V ear=head+axisY*(a*92);casing(ear,46,12,42,.86f,trim*.85f);
  V tip=ear-axisX*66+axisY*(a*22)+axisZ*(a>0?212:150);
  beam(ear-axisX*20,tip,7,1.6f,pale,6);
  for(int j=1;j<4&&!farRig;j++){V m=mix(ear-axisX*20,tip,j*.24f);beam(m-axisY*(16-j*3),m+axisY*(16-j*3),1.5f,1.5f,pale,4);}
  warn(tip+axisZ*4,a+20);
 }
 }
 bind(id,from,SKULL,s.head,inspect[id]*.87f);
}
// A walking boiler that the village foundry never sold. Riveted iron drums,
// round lamps for eyes and one copper bell that hangs in its chest.
void bellwether(Stance &s){
 const int id=s.id;const float bob=s.bob,lean=s.lean;
 const V iron=mix(rgb(0x666c70),rgb(0xffc27a),s.hit*.5f),deepIron=rgb(0x2a2e31),pale=iron*1.16f,copper=rgb(0xb8673a),black=rgb(0x15181a);
 const V flame=V{255,206,120}*(.92f+.08f*sin1(s.t*3.1f)*sin1(s.t*1.7f+1));
 Coat plate={PLATE,iron,iron*.55f,rgb(0),0,0,1},shade=plate,brass=plate;
 shade.main=deepIron;shade.dark=deepIron*.5f;brass.main=copper;brass.dark=copper*.5f;
 // Turned parts: a skin over rings around one upright axis, a little
 // shallower than wide when `deep` is below one.
 auto turned=[&](V at,const float (*q)[2],int n,int around,int along,const Coat &c,float deep=1){
  Ring r[12];for(int i=0;i<n;i++)r[i]={at+axisZ*q[i][0],q[i][1],q[i][1]*deep};
  skin(r,n,axisY,around,along,c);
 };
 // A riveted drum along a limb: straight sides, rolled ends and two straps.
 auto drum=[&](V a,V b,float f0,float f1,float r0,float r1){
  V p=mix(a,b,f0),q=mix(a,b,f1),n=norm(q-p)*k;
  Ring r[]={{p-n*3,r0*.72f,r0*.72f},{p,r0*.95f,r0*.95f},{p+n*7,r0,r0},{q-n*7,r1,r1},{q,r1*.95f,r1*.95f},{q+n*3,r1*.72f,r1*.72f}};
  skin(r,6,axisY,22,10,plate);
  for(int j=0;j<=1;j++){V o=mix(p,q,j?.86f:.14f);float w=mix(r0,r1,j?.86f:.14f)+4;beam(o-n*7,o+n*7,w,w,pale,farRig?12:20);}
 };
 // The bare shaft that a drum slides over, and a wheel for a joint.
 auto shaft=[&](V a,V b,float r){beam(a,b,r,r,deepIron,10);};
 auto wheel=[&](V p,float r,float w){
  beam(p-axisY*w,p+axisY*w,r,r,deepIron,farRig?10:18);
  for(int a=-1;a<=1;a+=2){beam(p+axisY*(a*(w-9)),p+axisY*(a*(w+5)),r*1.1f,r*1.1f,pale,farRig?10:18);beam(p+axisY*(a*w),p+axisY*(a*(w+13)),r*.36f,r*.3f,copper,10);}
 };
 auto arm=[&](int a){
  Region limb(id,a>0?2:3);
  Reach r=armOf(s,a);
  seat(id,a>0?1:2,r.a+axisZ*66);
  if(a<0&&openPalm(id,r.a,r.b,r.c,iron,deepIron))return;
  int from=count;
  // A plain round cap over the joint, with one strap across the top.
  oval(r.a,{64,58,64},iron,farRig?10:20);beam(r.a-axisY*6,r.a+axisY*6,67,67,pale,farRig?12:24);
  shaft(r.a,r.b,29);drum(r.a,r.b,.34f,.74f,43,40);
  bind(id,from,upperOf(a),r.a,pitchOf(r.a,r.b));from=count;
  wheel(r.b,38,36);shaft(r.b,r.c,28);drum(r.b,r.c,.22f,.90f,46,58);
  Coat glove=shade;glove.main=iron*.72f;glove.dark=iron*.4f;
  fist(r.c+(r.c-r.b)*.08f,r.c-r.b,axisX+axisY*(-.4f*a),.74f,glove,false,pale);
  bind(id,from,Bone(upperOf(a)+1),r.b,pitchOf(r.b,r.c));
  heldRock(s,r.c,{STONE,slate,basalt,rgb(0),30,0,2});
 };
 if(s.part)return arm(s.part==2?1:-1);
 for(int i=-1;i<=1;i+=2){
  Region leg(id,i<0?4:5);
  const float foot=s.q[i<0?14:15];auto [hip,knee,ankle]=legOf(s,i);
  int from=count;
  shaft(hip,knee,31);drum(hip,knee,.08f,.66f,58,52);
  bind(id,from,thighOf(i),hip,pitchOf(hip,knee));from=count;
  wheel(knee,47,44);shaft(knee,ankle,33);drum(knee,ankle,.26f,.92f,56,72);
  bind(id,from,Bone(thighOf(i)+1),knee,pitchOf(knee,ankle));from=count;
  {Sole pad(id,i,foot);pad.contact(true,deepIron);
   // Broad round shoes, each cast like the mouth of a bell.
   constexpr float shoe[][2]={{4,0},{6,104},{24,110},{44,98},{66,74},{90,58},{104,0}};
   turned(pad.base+axisX*20,shoe,7,24,14,plate);
   beam(pad.base+axisX*20+axisZ*8,pad.base+axisX*20+axisZ*22,114,114,pale,farRig?12:24);}
  bind(id,from,Bone(thighOf(i)+2),ankle);
 }
 int from=count;
 V body=pos(-24+lean*.8f,0,bob),hips=pos(-20+lean*.3f,0,bob*.4f);
 // Hips, then a waist of stacked rings that lets it bend.
 constexpr float seatOf[][2]={{404,0},{408,92},{426,122},{470,128},{490,108},{494,0}};
 turned(hips,seatOf,6,28,10,plate,.86f);
 beam(hips+axisZ*446-axisY*126,hips+axisZ*446+axisY*126,40,40,deepIron,14);
 for(int j=0;j<4;j++){V p=mix(hips,body,j/3.f)+axisZ*(500+j*17.f);beam(p-axisZ*7,p+axisZ*7,j%2?92:102,j%2?92:102,j%2?deepIron:pale*.8f,farRig?12:26);}
 // The boiler. Round shoulders, straight sides and a domed lid.
 constexpr float boiler[][2]={{556,0},{558,124},{576,162},{606,182},{690,198},{762,198},{800,172},{824,112},{834,0}};
 turned(body,boiler,9,40,30,plate,.76f);
 for(int j=0;j<3;j++){
  constexpr float at[][2]={{584,167},{676,197},{768,197}};
  Ring r[]={{body+axisZ*(at[j][0]-7),at[j][1]*.96f,at[j][1]*.72f},{body+axisZ*(at[j][0]-6),at[j][1]+5,at[j][1]*.76f+5},{body+axisZ*(at[j][0]+6),at[j][1]+5,at[j][1]*.76f+5},{body+axisZ*(at[j][0]+7),at[j][1]*.96f,at[j][1]*.72f}};
  Coat c=plate;c.main=pale;skin(r,4,axisY,40,6,c);
 }
 // An arched window in the chest with a copper bell and a small fire.
 {V at=body+axisX*142+axisZ*672;
  casing(at-axisX*4,14,62,60,1,black);beam(at-axisX*18+axisZ*58,at+axisX*10+axisZ*58,62,62,black,farRig?12:24);
  for(int a=-1;a<=1;a+=2)casing(at+axisX*8+axisY*(a*62)-axisZ*2,12,8,62,1,pale);
  casing(at+axisX*8-axisZ*66,16,74,9,1,pale);
  V last;for(int j=0;j<=10;j++){float u=PI*j/10;V p=at+axisX*8+axisY*(cos1(u)*62)+axisZ*(58+sin1(u)*62);if(j)beam(last,p,8,8,pale,6);last=p;}
  float swing=sin1(s.t*2)*9;V top=at+axisX*16+axisZ*100;
  constexpr float bell[][2]={{-122,30},{-118,46},{-108,44},{-86,34},{-52,28},{-30,20},{-20,0}};
  turned(top+axisY*swing,bell,7,20,12,brass);beam(top-axisY*30-axisZ*14,top+axisY*30-axisZ*14,6,6,deepIron,6);
  oval(top+axisY*(swing*1.8f)-axisZ*126,{10,10,11},pale,8);
  int first=count;beam(at+axisX*6-axisZ*56,at+axisX*13-axisZ*56,40,40,flame*.55f,14);shine(first);
 }
 // One short stack behind the left shoulder. Seedlings have taken the other.
 {V p=body-axisX*92+axisY*84+axisZ*800;beam(p,p+axisZ*104,24,22,deepIron,12);beam(p+axisZ*92,p+axisZ*112,31,31,pale,14);beam(p+axisZ*30,p+axisZ*40,29,29,copper,14);}
 if(!farRig)for(int j=0;j<6;j++){
  float f=rand1(j+id+811);V p=body-axisX*(30+f*84)-axisY*(56+j*17.f)+axisZ*(800-j*5.f);
  beam(p,p+axisZ*(24+18*f),3.2f,1.8f,rgb(0x5a3b26),5);
  stone(p+axisZ*(40+22*f),18+7*f,18+7*f,16+7*f,mix(rgb(0xc2401f),rgb(0xeaa62c),rand1(j+77)),6);
 }
 bind(id,from,TRUNK,pos(lean,0,bob));
 arms(s,arm);
 Region face(id,1);
 from=count;
 V head=s.head;
 for(int j=0;j<3;j++){V p=mix(body+axisZ*826,head-axisZ*62,j/2.f);beam(p-axisZ*8,p+axisZ*8,j%2?48:56,j%2?48:56,j%2?pale:deepIron,16);}
 {Nod tilt(id,s.t);
 // The head is a bell too: a rolled rim, a waist and a round crown.
 constexpr float helm[][2]={{-66,0},{-64,86},{-56,96},{-44,92},{-26,82},{10,77},{58,74},{98,62},{124,38},{136,0}};
 turned(head,helm,10,32,22,plate);
 beam(head-axisZ*60,head-axisZ*50,99,99,pale,farRig?14:28);beam(head+axisZ*62,head+axisZ*70,76,75,pale,farRig?14:28);
 // Two lamps look out of one dark slot. The lids close for a blink.
 float lid=blink(s);
 casing(head+axisX*64+axisZ*20,16,58,25,1,black);
 for(int a=-1;a<=1;a+=2){
  V e=head+axisX*76+axisY*(a*27)+axisZ*20;
  beam(e-axisX*2,e+axisX*8,21,21,deepIron*.8f,farRig?10:18);
  jewel(e+axisX*8,{7,15,1.5f+13.5f*lid},flame,12);jewel(e+axisX*13,{4,7,1+6*lid},mix(flame,V{255,255,245},.75f),10);
 }
 casing(head+axisX*72+axisZ*49,18,62,5,1,pale);
 for(int a=-1;a<=1;a+=2){V e=head+axisY*(a*76)+axisZ*18;beam(e,e+axisY*(a*13),24,22,deepIron,14);beam(e+axisY*(a*12),e+axisY*(a*17),13,12,copper,12);}
 }
 bind(id,from,SKULL,s.head,inspect[id]*.87f);
}
// Its crown is a weathervane that carries the jewel in a ring.
void vane(V p,int id,bool alive){
 gem[id]=count;const V iron=rgb(0x2c2622),gold=rgb(0xe0a847);
 seat(id,0,p+axisZ*(alive?122:22));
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
// A crown of forged tines that lean inward around a floating ruby.
void crown(V p,int id,bool alive){
 gem[id]=count;V gold=rgb(0xd79b3c);
 V iron=rgb(0x2c2622);
 beam(p-axisZ*72,p-axisZ*46,70,64,iron,16);beam(p-axisZ*48,p-axisZ*41,67,68,gold,16);
 for(int i=0;i<11;i++){
  float a=i*TAU/11;V out=axisX*cos1(a)+axisY*sin1(a);
  float ht=i%2?58+20*rand1(i+5):88+30*rand1(i+5);
  V foot=p+out*61-axisZ*50,knee=p+out*88+axisZ*(ht*.16f),neck=p+out*82+axisZ*(ht*.55f),tip=p+out*64+axisZ*ht;
  if(!i)seat(id,0,tip);
  beam(foot,knee,8.5f,6.4f,iron,6);beam(knee,neck,6.4f,4.2f,mix(iron,gold,.35f),6);beam(neck,tip,4.2f,.3f,gold,5);
 }
 if(alive){
  // It hangs high enough to clear the shoulders from most sides.
  p=p+axisZ*62;V a=p+axisZ*58,b=p-axisZ*51;
  int from=count;
  for(int i=0;i<8;i++){
   float u=i*TAU/8,v=(i+1)*TAU/8;
   V l=p+axisX*(cos1(u)*34)+axisY*(sin1(u)*34)+axisZ*8;
   V r=p+axisX*(cos1(v)*34)+axisY*(sin1(v)*34)+axisZ*8;
   face(l,r,b,i%2?0xff1e2ce0:0xff3448ff);face(l,r,a,i%3?0xff4a6cff:0xffb8d8ff);
   face(l,r,mix(l,r,.5f)+axisZ*5,0xffdeffff);
  }
  shine(from);
 }
 endGem[id]=count;
}

// The whole guardian as solid shapes: bones from point to point with a radius
// at either end, in metres from where it stands, and the part each belongs to.
// Works whether or not anybody draws it.
float bone[1+40*9];
API(titanBones) float* titanBones(int id){
 float *q=bodies[id];int n=0;
 if(q[8]>=0||q[12]<.5f){bone[0]=0;return bone;}
 LocalRig rig;const float size=k;k=q[3];
 space(modelTile,q[4],k,0);
 const V foot=origin;const float bob=q[10],lean=q[11];const int kind=int(q[5])&3;
 const Stance s={q,id,q[6],q[9],bob,lean,0,true,pos(lean,0,775+bob),pos(lean+(kind?79:23),0,(kind==2?864:853)+bob)};
 const Build &o=builds[kind];
 auto add=[&](V a,V b,float r,float t,int part){
  a=a-foot;b=b-foot;
  const float row[9]={a.x,a.y,a.z,b.x,b.y,b.z,r*k,t*k,float(part)};
  memcpy(bone+1+9*n++,row,sizeof row);
 };
 add(pos(o.chestX,0,o.seatZ+bob*.4f),pos(o.chestX+lean*.8f,0,o.chestZ+bob),o.waist,o.chest,0);
 add(s.neck,s.head,o.skull,o.skull,1);
 for(int i=-1;i<=1;i+=2){
  const int leg=i<0?4:5,arm=i>0?2:3;
  Reach r=legOf(s,i);const float *f=feet[id]+(i<0?0:2),up=q[i<0?14:15];
  add(r.a,r.b,o.leg.root,o.leg.joint,leg);add(r.b,r.c,o.leg.lower,o.leg.end,leg);
  add(pos(f[0]-60,f[1],up+46),pos(f[0]+128,f[1],up+42),76,68,leg);
  // A palm held open for a rider is a place to stand.
  if(i<0&&palms[id][3]>0||lost(id,arm))continue;
  r=armOf(s,i);
  add(r.a,r.b,o.arm.root,o.arm.joint,arm);add(r.b,r.c+(r.c-r.b)*.3f,o.arm.lower,o.arm.end,arm);
 }
 // The tail, as far as it lies behind the legs. Its top stays the way up.
 for(int j=0;j<12;j+=2){
  const float *u=ridges[id][j],*v=ridges[id][j+2];const float sit=kind==3?.47f:1;
  add(pos(u[0],u[1],u[2]-u[3]*sit),pos(v[0],v[1],v[2]-v[3]*sit),u[3]*(kind==3?.45f:.95f),v[3]*(kind==3?.45f:.95f),0);
 }
 k=size;bone[0]=n;return bone;
}
