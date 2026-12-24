// Cairn, Vesper, Beacon and Bellwether. Each is a different answer to the same question:
// what tells the eye that this is a kilometre tall? Cairn carries snowfields,
// pines and waterfalls, Vesper small eyes in a huge hide, Beacon lit storeys, Bellwether a railing and a garden.
struct Stance {
 float *q;int id;float t,wind,bob,lean,hit;bool alive;
 V neck,head;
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
void heldRock(const Stance &s,V wrist,const Coat &c){
 if(s.wind<=0||s.wind>=1.6f)return;
 V p=wrist+axisZ*74;Coat r=c;r.rough=34;r.salt=77;
 Ring q[]={{p-axisZ*62,0,0},{p-axisZ*40,48,44},{p,66,60},{p+axisZ*38,46,50},{p+axisZ*60,0,0}};
 skin(q,5,axisY,14,10,r);
}
void legs(const Stance &s,Girth g,float hip,float hipZ,float kneeZ,const Coat &c,bool clawed,V nail){
 for(int i=-1;i<=1;i+=2){
  Region leg(s.id,i<0?4:5);
  float *f=feet[s.id]+(i<0?0:2),stride=f[0]/113,foot=s.q[i<0?14:15];
  V a=pos(-36,hip*i,hipZ+s.bob*.3f),knee=pos(72+inspect[s.id]*62+stride*58,i*(hip+24),kneeZ+foot*.48f),ankle=pos(f[0]-8,f[1],92+foot);
  Coat own=c;own.salt+=i*11+20;
  limbSkin(s.id,a,knee,ankle,g,axisY,thighOf(i),own);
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
 legs(s,{136,131,104,112,92},112,410,214,scree,false,{});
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
 for(int a=-1;a<=1;a+=2){
  Region limb(s.id,a>0?2:3);
  Coat own=rock;own.salt=50+a*4;own.snow=.8f;
  Reach r=reachOf(s,a,{-52+lean*.8f,a*276.f,728+bob},{-6,a*372.f,498+bob*.7f},{92,a*352.f,276+bob*.3f});
  if(a<0&&openPalm(s.id,r.a,r.b,r.c,rock.main,scree.main))continue;
  limbSkin(s.id,r.a,r.b,r.c,{122,96,74,108,74},axisX,upperOf(a),own);
  from=count;
  own.salt+=3;fist(r.c+norm(r.c-r.b)*(k*42),r.c-r.b,axisX*.4f-axisY*float(a),1.28f,own,false,{});
  bind(s.id,from,Bone(upperOf(a)+1),r.b,pitchOf(r.b,r.c));
  heldRock(s,r.c,rock);
 }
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
 legs(s,{150,141,92,94,70},116,420,232,hide,true,bone.main);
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
 for(int a=-1;a<=1;a+=2){
  Region limb(s.id,a>0?2:3);
  Coat own=hide;own.salt=40+a*3;own.rough=17;
  Reach r=reachOf(s,a,{4+lean*.8f,a*178.f,706+bob},{58,a*246.f,560+bob*.8f},{182,a*192.f,484+bob*.7f});
  seat(s.id,a>0?1:2,r.a+axisZ*92);
  if(a<0&&openPalm(s.id,r.a,r.b,r.c,hide.main,hide.dark))continue;
  limbSkin(s.id,r.a,r.b,r.c,{98,82,56,62,42},axisX,upperOf(a),own);
  from=count;
  fist(r.c+norm(r.c-r.b)*(k*30),r.c-r.b,axisX*.2f-axisZ*.7f-axisY*(.5f*a),.88f,own,true,bone.main);
  bind(s.id,from,Bone(upperOf(a)+1),r.b,pitchOf(r.b,r.c));
  heldRock(s,r.c,{STONE,slate,basalt,rgb(0),30,0,2});
 }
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
 // Legs: girdered pylons with a lift shaft down the calf.
 for(int i=-1;i<=1;i+=2){
  Region leg(id,i<0?4:5);
  float *f=feet[id]+(i<0?0:2),stride=f[0]/113,foot=s.q[i<0?14:15];
  V hip=pos(-10,i*104,424+bob*.3f),knee=pos(58+inspect[id]*60+stride*54,i*131,236+foot*.46f),ankle=pos(f[0],f[1],78+foot);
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
 for(int a=-1;a<=1;a+=2){
  Region limb(id,a>0?2:3);
  Reach r=reachOf(s,a,{-26+lean*.7f,a*252.f,712+bob},{-30,a*300.f,510+bob*.8f},{66,a*308.f,300+bob*.6f});
  // The cap of the arm stands clear of the towers.
  seat(id,a>0?1:2,r.a+axisZ*92);
  if(a<0&&openPalm(id,r.a,r.b,r.c,steel,trim))continue;
  from=count;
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
 }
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
// A walking bell. It is hung from a timber yoke, stands on four-square stilts
// and looks out through a lantern with one flame, no face at all.
void bellwether(Stance &s){
 const int id=s.id;const float bob=s.bob,lean=s.lean;
 const V patina=mix(rgb(0x4f9484),rgb(0xffc27a),s.hit*.5f),copper=rgb(0xb8673a),oak=rgb(0x5a3b26),cream=rgb(0xe8dcc0),iron=rgb(0x2b2723);
 const V flame=V{255,184,84}*(.88f+.12f*sin1(s.t*3.1f)*sin1(s.t*1.7f+1));
 Coat hide={PLATE,patina,patina*.55f,rgb(0),0,0,1},band=hide,wood=hide;
 band.main=copper;band.dark=copper*.5f;wood.main=oak;wood.dark=oak*.5f;
 // Turned parts: a skin over rings around one upright axis.
 auto turned=[&](V at,const float (*q)[2],int n,int around,int along,const Coat &c){
  Ring r[12];for(int i=0;i<n;i++)r[i]={at+axisZ*q[i][0],q[i][1],q[i][1]};
  skin(r,n,axisY,around,along,c);
 };
 auto hoop=[&](V a,V b,float f,float r,float w){V n=norm(b-a)*k,p=mix(a,b,f);beam(p-n*w,p+n*w,r,r,copper,12);};
 for(int i=-1;i<=1;i+=2){
  Region leg(id,i<0?4:5);
  float *f=feet[id]+(i<0?0:2),stride=f[0]/113,foot=s.q[i<0?14:15];
  V hip=pos(-20,i*112,470+bob*.4f),knee=pos(66+inspect[id]*60+stride*54,i*146,250+foot*.46f),ankle=pos(f[0],f[1],74+foot);
  int from=count;
  // Each half of a leg is a bundle of three spars that meets at the joint.
  auto bundle=[&](V a,V b,float wide,float r){
   for(int j=0;j<3;j++){
    V out=axisX*(cos1(j*TAU/3+.5f)*wide)+axisY*(sin1(j*TAU/3+.5f)*wide);
    beam(a+out*.45f,mix(a,b,.5f)+out,r*.8f,r,oak,8);beam(mix(a,b,.5f)+out,b+out*.45f,r,r*.8f,oak,8);
   }
   hoop(a,b,.5f,wide+r*1.1f,9);if(!farRig){hoop(a,b,.26f,wide*.78f+r,6);hoop(a,b,.74f,wide*.78f+r,6);}
  };
  bundle(hip,knee,40,23);bind(id,from,thighOf(i),hip,pitchOf(hip,knee));from=count;
  oval(knee,{58,58,58},copper,farRig?8:16);beam(knee-axisY*70,knee+axisY*70,24,24,iron,10);
  bundle(knee,ankle,34,21);bind(id,from,Bone(thighOf(i)+1),knee,pitchOf(knee,ankle));from=count;
  {Sole pad(id,i,foot);pad.contact(true,iron);
   // A broad round shoe, like the foot of a bell stand.
   constexpr float shoe[][2]={{4,0},{6,112},{26,118},{48,96},{74,52},{96,40},{104,0}};
   turned(pad.base+axisX*22,shoe,7,22,14,band);}
  bind(id,from,Bone(thighOf(i)+2),ankle);
 }
 int from=count;
 // The bell itself. Its mouth is open and the clapper swings inside.
 V hang=pos(-20+lean*.8f,0,bob);
 constexpr float bell[][2]={{404,214},{416,252},{446,247},{496,212},{566,184},{650,170},{724,158},{772,126},{796,70},{802,0}};
 turned(hang,bell,10,40,34,hide);
 constexpr float well[][2]={{406,226},{430,196},{520,160},{620,140},{660,0}};
 {Coat in=hide;in.main=iron*1.5f;in.dark=iron;turned(hang,well,5,24,10,in);}
 for(int j=0;j<4;j++){
  constexpr float at[][2]={{428,254},{520,204},{672,171},{742,151}};
  V p=hang+axisZ*at[j][0];beam(p-axisZ*(j?6:10),p+axisZ*(j?6:10),at[j][1]+3,at[j][1]+(j?2:0),copper,farRig?16:32);
 }
 if(!farRig)for(int j=0;j<16;j++){
  // A frieze of leaves between the bands.
  float a=j*TAU/16;V out=axisX*cos1(a)+axisY*sin1(a),up=out*-.06f+axisZ;
  V p=hang+out*181+axisZ*604,side=axisY*cos1(a)-axisX*sin1(a);
  for(int q=-1;q<=1;q++)beam(p-up*22,p+up*(q?20:40)+side*(q*24),7,1.5f,copper*1.1f,5);
 }
 {float swing=sin1(s.t*2)*34;V a=hang+axisZ*640,b=hang+axisX*swing+axisZ*398;
 beam(a,b,11,13,iron,8);oval(b-axisZ*14,{44,44,50},copper*.8f,12);}
 // The yoke: one great beam, strapped to the crown of the bell.
 V yoke=hang+axisZ*806;
 casing(yoke,46,272,30,.94f,oak);casing(yoke+axisZ*40,34,150,14,.8f,oak*.8f);
 for(int a=-1;a<=1;a+=2)for(int j=0;j<2;j++)casing(yoke+axisY*(a*(74+j*118.f)),52,14,36,1,copper);
 // A garden has taken root along it.
 if(!farRig)for(int j=0;j<14;j++){
  float f=rand1(j+id+811),y=(j-6.5f)*37;if(ab(y)<80)continue;
  V p=yoke+axisY*y+axisX*(f*44-22)+axisZ*30;
  beam(p,p+axisZ*(26+20*f),3.6f,2,oak*.7f,5);
  V leaf=mix(rgb(0xc2401f),rgb(0xeaa62c),rand1(j+77));
  stone(p+axisZ*(44+26*f),24+9*f,24+9*f,20+8*f,leaf,6);
 }
 bind(id,from,TRUNK,pos(lean,0,bob));
 for(int a=-1;a<=1;a+=2){
  Region limb(id,a>0?2:3);
  Reach r=reachOf(s,a,{-20+lean*.8f,a*262.f,800+bob},{-26,a*318.f,560+bob*.8f},{58,a*300.f,322+bob*.6f});
  seat(id,a>0?1:2,r.a+axisZ*46);
  if(a<0&&openPalm(id,r.a,r.b,r.c,oak,copper))continue;
  from=count;
  oval(r.a,{44,44,44},copper,12);beam(r.a,r.b,27,21,oak,9);hoop(r.a,r.b,.5f,30,10);
  bind(id,from,upperOf(a),r.a,pitchOf(r.a,r.b));from=count;
  oval(r.b,{36,36,36},copper,12);beam(r.b,r.c,22,27,oak,9);hoop(r.b,r.c,.7f,32,16);
  V x=norm(r.c-r.b)*k;oval(r.c,{38,38,38},copper,12);
  for(int j=0;j<3;j++){
   float u=j*TAU/3;V out=axisX*cos1(u)+axisY*sin1(u),p=r.c+x*20+out*22,q=p+x*46+out*20,e=q+x*44-out*26;
   beam(p,q,12,10,oak,7);beam(q,e,10,5,copper,7);
  }
  bind(id,from,Bone(upperOf(a)+1),r.b,pitchOf(r.b,r.c));
  heldRock(s,r.c,{STONE,slate,basalt,rgb(0),30,0,2});
 }
 Region face(id,1);
 from=count;
 V head=s.head;
 beam(yoke+axisZ*20,head-axisZ*66,44,58,copper,12);
 {Nod tilt(id,s.t);
 // Lantern house: a gallery with a rail, eight panes and a steep roof.
 beam(head-axisZ*70,head-axisZ*56,104,112,oak,16);
 for(int j=0;j<16&&!farRig;j++){float u=j*TAU/16;V p=head+axisX*(106*cos1(u))+axisY*(106*sin1(u))-axisZ*56;beam(p,p+axisZ*30,2.6f,2.6f,iron,4);
  float w=u+TAU/16;V q=head+axisX*(106*cos1(w))+axisY*(106*sin1(w))-axisZ*56;beam(p+axisZ*30,q+axisZ*30,3,3,copper,4);}
 float lid=blink(s);
 for(int j=0;j<8;j++){
  float u=(j+.5f)*TAU/8,w=u+TAU/8;
  V p=head+axisX*(76*cos1(u))+axisY*(76*sin1(u)),q=head+axisX*(76*cos1(w))+axisY*(76*sin1(w));
  beam(p-axisZ*56,p+axisZ*52,6,6,iron,5);
  // The panes glow softly. The one it looks through is brightest, and a
  // louvre falls across it for a blink.
  V m=(p+q)*.5f-head;float ahead=.5f+.5f*dot(norm(m),norm(axisX));
  float high=52*lid;int first=count;V c=flame*(.34f+.66f*ahead*ahead);
  surface(p-axisZ*high,q-axisZ*high,p+axisZ*high,c);surface(p+axisZ*high,q-axisZ*high,q+axisZ*high,c);shine(first);
  if(!farRig)beam((p+q)*.5f-axisZ*52,(p+q)*.5f+axisZ*52,2.4f,2.4f,iron,4);
 }
 jewel(head+axisX*(52+8*sin1(s.t*.7f))+axisY*(24*sin1(s.t*.9f)),{26,17,34*lid+2},mix(flame,V{255,255,240},.6f),8);
 constexpr float roof[][2]={{50,0},{52,108},{62,110},{88,74},{122,38},{150,16},{158,0}};
 turned(head,roof,7,16,14,band);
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
