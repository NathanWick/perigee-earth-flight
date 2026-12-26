// Loose pieces: whatever has come off something else. public/pieces.js moves
// them and gives one row each: kind, place from the player, forward and right
// axes, size, paint and style. Shapes fit the solid sizes over there. Then come
// what a float leaves out of the place, up to a metre far from home, and how
// many parts of the same model this one lies flush upon.
namespace garage {
constexpr int pieceMost=512; // as `shown` in public/pieces.js
constexpr int pieceSize=22;
float pieceRow[1+pieceMost*pieceSize];
API(pieceRows) float* pieceRows(){return pieceRow;}
// One part of a model that a game brought as data (public/games.js): a box, a
// ball, a tube or cone along its own up, or a ring. The row also gives half its
// length, width and height, the far end of a tube or the thickness of a ring,
// then gloss and metal. The style lights it.
constexpr int modelPart=16;
// A beam of light between two places, from its middle: half its length, how
// thick it is, how far it jumps to the side and a number that changes the
// path. A straight one doesn't jump. Lightning does, and forks.
void beam(V origin,const float *q){
 const V f={q[4],q[5],q[6]},r={q[7],q[8],q[9]},u=cross(r,f);
 const float half=q[13],thick=q[14],jump=q[15];const U seed=U(q[16]);
 const Finish light={rgb(U(q[11])),0,0,true},core={mix(rgb(U(q[11])),rgb(0xffffff),.75f),0,0,true};
 coach::begin(origin,false);coach::open=true;
 if(jump<=0){coach::tube(origin-f*half,origin+f*half,thick,thick,light,6);return;}
 auto off=[&](int i,int k){return jump*(2*rand1(hash(seed*31u+U(i*7+k)))-1);};
 constexpr int n=9;V from=origin-f*half;
 for(int i=1;i<=n;i++){
  const float t=2.f*i/n-1;
  const V to=i==n?origin+f*half:origin+f*(half*t)+r*off(i,0)+u*off(i,1);
  coach::tube(from,to,thick,thick*.85f,core,5);
  if(i%3==1){const V tip=to+f*(half*.22f)+r*(2.2f*off(i,2))+u*(2.2f*off(i,3));coach::tube(to,tip,thick*.6f,thick*.15f,light,4);}
  from=to;
 }
}
// The outline of a ship's hull (`shape` in public/afloat.js has the same
// one): how wide it is at a place along it, -1 at the stern to 1 at the bow, and
// how high its deck lies there above the deck amidships.
float hullWide(float u){const float bow=sat((u-.38f)/.62f),stern=sat((-u-.62f)/.38f);return (1-bow*bow*(1.5f-.5f*bow))*(1-.62f*stern*stern)+.004f;}
float hullRise(float u,float sheer){return sheer*(sq(sat((u-.1f)/.9f))+.3f*sq(sat((-u-.2f)/.8f)));}
// A hull: one outline swept from the keel to the deck. `more` is how far the bow
// rises. The last two are the colour under the line, and packed whole numbers:
// how high that line is (percent), how long the raised ends are fore and aft
// (percent) and how high (quarters of a metre).
void hull(V origin,V f,V r,V u,const float *q){
 const float a=q[13],b=q[14],h=q[15],sheer=q[16];const U code=U(q[18]);
 const float line=-h+2*h*float(code&127)*.01f,fore=1-2*float(code>>7&63)*.01f,aft=-1+2*float(code>>13&63)*.01f,lift=float(code>>19)*.25f;
 const Finish skin={rgb(U(q[11])),.12f},under={rgb(U(q[17])),.08f},wood={V{126,112,88},.05f};
 const int most=coach::near||coach::fine?26:14;
 float at[34];bool up[34];int n=0;
 for(int i=0;i<=most;i++){
  const float e=2.f*i/most-1,x=e*(1.3f-.3f*e*e),last=n?at[n-1]:-2;
  // A step in the deck is a wall: the same place twice, low and high.
  if(lift>0)for(int j=0;j<2;j++)if(const float cut=j?fore:aft;last<cut&&x>=cut){at[n]=cut;up[n++]=cut==aft;at[n]=cut;up[n++]=cut==fore;}
  at[n]=x;up[n++]=lift>0&&(x<aft||x>fore);
 }
 V old[2][4];
 for(int i=0;i<n;i++){
  const float x=at[i],w=b*hullWide(x),top=h+hullRise(x,sheer)+(up[i]?lift:0),flare=mix(.98f,.62f,sm(.35f,1,ab(x))),rake=x>.8f?(x-.8f)*a*.12f:0;
  V now[2][4];
  for(int j=0;j<2;j++){
   const float k=j?1:-1;
   now[j][0]=origin+f*(x*a)+r*(k*w)+u*top;
   now[j][1]=origin+f*(x*a-rake*.5f)+r*(k*w*mix(1,flare,.7f))+u*line;
   now[j][2]=origin+f*(x*a-rake)+r*(k*w*flare*.86f)+u*(-h*.86f);
   now[j][3]=origin+f*(x*a*.96f-rake)+u*(-h);
   if(!i)continue;
   coach::plate(old[j][0],now[j][0],now[j][1],old[j][1],r*k,skin);
   coach::plate(old[j][1],now[j][1],now[j][2],old[j][2],r*k,under);
   coach::plate(old[j][2],now[j][2],now[j][3],old[j][3],r*k-u,under);
  }
  if(i){
   const V along=now[0][0]-old[0][0];
   const bool wall=x==at[i-1];
   coach::plate(old[0][0],now[0][0],now[1][0],old[1][0],wall?f*(dot(along,u)>0?-1.f:1.f):u,wall?skin:wood);
  }else for(int k=0;k<3;k++)coach::plate(now[0][k],now[1][k],now[1][k+1],now[0][k+1],f*(-1),k?under:skin);
  for(int j=0;j<2;j++)for(int k=0;k<4;k++)old[j][k]=now[j][k];
 }
}
// Rows of lit windows along both sides of a box, or of a hull: how far apart,
// how many rows and how high each. A few are dark: nobody is in.
void windows(V origin,V f,V r,V u,const float *q){
 const float a=q[13],b=q[14],h=q[15],gap=mx(.3f,q[16]),tall=q[18];const int rows=int(q[17]);const bool bent=q[12]>.5f;
 const Finish lit={rgb(U(q[11])),0,0,true};
 // Far away several are one, as wide as all of them.
 const float far=root(dot(origin-coach::lens,origin-coach::lens));
 const int step=far<450?1:far<900?2:4,n=int(2*a/gap);
 for(int row=0;row<rows;row++){
  const float z=-h+2*h*(row+.5f)/rows;
  for(int i=0;i<n;i+=step){
   if(rand1(i*7+row*131+int(a*3))>.8f)continue;
   const float x=-a+gap*(i+.5f*step),half=.5f*mn(gap*.62f,tall*.8f)*step;
   for(int k=-1;k<=1;k+=2){
    const float w0=(bent?b*hullWide((x-half)/a)*mix(1,mix(.98f,.62f,sm(.35f,1,ab(x/a))),.4f):b)+.05f,w1=(bent?b*hullWide((x+half)/a)*mix(1,mix(.98f,.62f,sm(.35f,1,ab(x/a))),.4f):b)+.05f;
    const V s=origin+f*(x-half)+r*(k*w0)+u*z,t=origin+f*(x+half)+r*(k*w1)+u*z,d=u*(tall*.5f);
    coach::plate(s-d,t-d,t+d,s+d,r*k,lit);
   }
  }
 }
}
void part(V origin,const float *q){
 const V f={q[4],q[5],q[6]},r={q[7],q[8],q[9]},u=cross(r,f);
 const float a=q[13],b=q[14],h=q[15],more=q[16];
 const Finish skin={rgb(U(q[11])),q[17],q[18],q[12]>0};
 const coach::Lifted flush(q[21]);
 coach::begin(origin,false);coach::open=true;
 if(q[0]==21)return hull(origin,f,r,u,q);
 if(q[0]==22)return windows(origin,f,r,u,q);
 if(q[0]==16)coach::brick(origin,f*a,r*b,u*h,skin);
 else if(q[0]==17)coach::orb({origin,f,r,u},origin,{a,b,h},skin,a+b+h>3?16:12);
 else if(q[0]==18)coach::tube(origin-u*h,origin+u*h,a,mx(.002f,a*more),skin,a>1?18:12);
 else coach::hoop(origin,f,r,a,more,skin,a>1?26:18,6);
}
void piece(V origin,const float *q){
 if(q[0]==20)return beam(origin,q);
 if(q[0]>=modelPart)return part(origin,q);
 V f={q[4],q[5],q[6]},r={q[7],q[8],q[9]};V u=cross(r,f);
 const float size=q[10];const int kind=q[0],style=q[12];
 f=f*size;r=r*size;u=u*size;
 const Finish paint={rgb(U(q[11])),.6f,style==0?.5f:0},plastic={rgb(0x1b232c),.12f},metal={rgb(0x7f8a92),.6f,.55f},copper={rgb(0xb06a36),.4f,.5f};
 coach::Frame k={origin,f,r,u};
 coach::begin(origin,false);coach::open=true;
 float pilot[27]={};
 Rig g={k,f,r,u,pilot,paint};
 if(kind==1){
  pilot[4]=1;pilot[17]=1;for(int i=0;i<4;i++)pilot[18+i]=-.518f;
  g.k.o=origin-f*1.75f-r*1.128f;
  bareWheel=true;
  if(style==1)wheel(g,1,Road,{rgb(0x3b454f),.6f,.5f},{rgb(0x8d1226),.5f});
  else if(style==2){g.k.o=g.k.o-u*.196f;wheel(g,1,Farm,{rgb(0xf0cc35),.35f},paint);}
  else wheel(g,1,Trail,dark,black);
  bareWheel=false;return;
 }
 if(kind==2){
  // A hood, bent along its middle, with its ribs underneath.
  for(int e=-1;e<=1;e+=2){
   coach::sheet(g.at(0,-.96f,.05f),g.at(0,.96f,.05f),g.at(.57f*e,.95f,-.05f),g.at(.57f*e,-.95f,-.03f),u,paint);
   g.box(.3f*e,0,-.025f,.03f,.8f,.02f,plastic);
  }
 }else if(kind==3){
  for(int s=-1;s<=1;s++)g.box(s?-.04f:.03f,.66f*s,.0f,.12f,.34f,.18f,plastic);
  g.box(.12f,0,-.1f,.03f,.7f,.05f,metal);
 }else if(kind==4){
  g.box(0,0,-.1f,.5f,.05f,.32f,paint);g.box(-.4f,.02f,.27f,.03f,.03f,.14f,plastic);
  coach::sheet(g.at(-.36f,.01f,.22f),g.at(.36f,.01f,.22f),g.at(.12f,-.01f,.42f),g.at(-.36f,-.01f,.42f),r,glass);
  g.box(.0f,-.055f,-.08f,.42f,.02f,.22f,trim);g.box(-.3f,.055f,.12f,.07f,.012f,.016f,black);
 }else if(kind==5){
  g.box(0,0,-.04f,.3f,.26f,.2f,metal);g.box(0,0,.19f,.2f,.2f,.06f,dark);
  g.pipe(g.at(-.1f,-.4f,-.05f),g.at(-.1f,.4f,-.05f),.15f,dark,10);
  g.pipe(g.at(.2f,-.3f,.1f),g.at(.2f,.3f,.1f),.05f,copper,7);
  g.pipe(g.at(-.3f,.1f,.15f),g.at(.3f,.22f,.24f),.03f,coil,6);
  g.pipe(g.at(.3f,-.12f,-.15f),g.at(.37f,-.12f,-.15f),.12f,black,9);
 }else if(kind==7){
  g.box(0,0,0,.034f,.87f,.265f,paint);g.box(-.036f,0,.2f,.012f,.86f,.03f,{rgb(0x8c1a16),.3f});g.box(-.04f,0,.04f,.01f,.13f,.016f,dark);
 }else if(kind==8){
  // A drifting rock, one metre from its middle to its skin.
  V x=axisX,y=axisY,z=axisZ;axisX=f;axisY=r;axisZ=u;
  if(gpu&&boulders::live)boulders::part(origin,{1.02f,.96f,.95f},mix(rgb(0x8d8478),rgb(0x6f5a4c),.2f*(style%5)),71+13*style,size>1.5f?2:1);
  else hollows::boulder(origin,{1.06f,.98f,.9f},mix(rgb(0x8d8478),rgb(0x6f5a4c),.2f*(style%5)),71+13*style,size>1.5f?9:7);
  axisX=x;axisY=y;axisZ=z;
 }else if(kind==9){
  // A crate of food with a lid, bands and a leaf green tag.
  const Finish wood={rgb(0xb98350),.12f},band={rgb(0x6b4a30),.1f},tag={rgb(0x7ccf6a),.2f};
  g.box(0,0,-.08f,.8f,.62f,.42f,wood);g.box(0,0,.4f,.86f,.68f,.07f,band);
  for(int e=-1;e<=1;e+=2)g.box(.5f*e,0,-.08f,.07f,.66f,.44f,band);
  g.box(0,0,.49f,.26f,.26f,.03f,tag);
 }else if(kind==10){
  const Finish light={rgb(U(q[11])),0,0,true};
  g.box(0,0,0,.5f,.5f,.5f,light);
 }else if(kind==11){
  // A small hover drone: hull, eye, two fans and a cradle for its load.
  g.box(0,0,.1f,.72f,.46f,.2f,paint);g.box(-.12f,0,.34f,.4f,.3f,.08f,plastic);
  g.box(.73f,0,.12f,.03f,.2f,.09f,{rgb(0x9ff3ff),0,0,true});
  for(int e=-1;e<=1;e+=2){
   g.pipe(g.at(0,.44f*e,.12f),g.at(0,.86f*e,.12f),.07f,metal,6);
   g.pipe(g.at(0,1.12f*e,.02f),g.at(0,1.12f*e,.22f),.38f,plastic,10);
   g.box(0,.4f*e,-.3f,.46f,.04f,.22f,metal);
  }
 }else if(kind==12){
  // A camp: a ring of stones round the drop point, a pole and a flag.
  const float k=1/mx(.01f,size);
  for(int i=0;i<12;i++){
   const float a=TAU*i/12;
   g.box(.94f*cos1(a),.94f*sin1(a),.1f*k,.2f*k,.2f*k,.14f*k,i%3?metal:paint);
  }
  g.pipe(g.at(0,0,-.3f*k),g.at(0,0,3.8f*k),.05f*k,metal,7);
  g.box(0,.62f*k,3.3f*k,.02f*k,.56f*k,.36f*k,paint);
  g.box(0,0,3.85f*k,.09f*k,.09f*k,.09f*k,{rgb(U(q[11])),0,0,true});
 }else if(kind>=13&&kind<=15){
  // Three small aliens of our own. The style is the moment of their gait.
  const float t=TAU*style/64,s=size;
  const Finish skin={rgb(U(q[11])),.45f},deep={rgb(U(q[11]))*.45f,.3f},eye={rgb(0xfff3c4),0,0,true},pupil={rgb(0x10202c),.8f};
  const coach::Frame up={g.k.o,u,f,r}; // its length runs upwards
  auto look=[&](float x,float y,float z,float n){
   coach::orb(g.k,g.at(x,y,z),{n,n,n},eye,9);coach::orb(g.k,g.at(x+n*.62f,y,z),{n*.55f,n*.55f,n*.55f},pupil,7);
  };
  if(kind==13){
   // A bell that swims through the air on six ribbons.
   const float squeeze=1+.07f*sin1(t*2);
   coach::orb(up,g.at(0,0,-.05f),{.82f/squeeze,.8f*squeeze,.8f*squeeze},skin,14,0,1);
   coach::hoop(g.at(0,0,-.05f),f*(1/s),r*(1/s),.8f*squeeze*s,.09f*s,deep,16,5);
   for(int i=0;i<6;i++){
    const float a=TAU*(i+.5f)/6,x=.52f*cos1(a),y=.52f*sin1(a),w=.2f*sin1(t*2+i*1.9f);
    const V knee=g.at(x*1.1f+w*.5f,y*1.1f,-.48f);
    coach::tube(g.at(x,y,-.06f),knee,.085f*s,.07f*s,deep,6);coach::tube(knee,g.at(x*.8f-w,y*.8f+w*.5f,-.95f),.07f*s,.02f*s,skin,6);
   }
   look(.62f,-.27f,.24f,.19f);look(.62f,.27f,.24f,.19f);
  }else if(kind==14){
   // A flat walker with six quick legs and eyes on stalks.
   coach::orb(g.k,g.at(0,0,.08f),{.62f,.86f,.42f},skin,14);
   coach::orb(g.k,g.at(-.06f,0,.24f),{.5f,.62f,.36f},deep,11);
   for(int e=-1;e<=1;e+=2){
    for(int i=0;i<3;i++){
     const float w=sin1(t*3+(i+(e>0))*PI),x=.38f-.38f*i,lift=mx(0,w)*.24f;
     const V hip=g.at(x*.8f,.62f*e,.02f),knee=g.at(x*1.2f+.1f*w,1.08f*e,.3f+lift);
     coach::tube(hip,knee,.085f*s,.07f*s,deep,6);coach::tube(knee,g.at(x*1.5f+.18f*w,1.3f*e,-.72f+lift),.07f*s,.025f*s,skin,6);
    }
    coach::tube(g.at(.3f,.25f*e,.35f),g.at(.44f,.32f*e,.82f),.05f*s,.045f*s,skin,6);look(.46f,.32f*e,.9f,.17f);
   }
  }else{
   // A lantern: one wide eye in a shell, with a ring that turns round it.
   coach::orb(g.k,g.at(0,0,0),{.66f,.7f,.74f},skin,14);look(.42f,0,.06f,.36f);
   const float c=cos1(t),n=sin1(t);
   coach::hoop(g.at(0,0,0),r*(1/s),norm(f*(.45f*c)+u)*1.f,1.02f*s,.07f*s,deep,20,5);
   for(int i=0;i<4;i++){const float a=t+TAU*i/4;coach::orb(g.k,g.at(.45f*c*sin1(a),1.02f*cos1(a),.92f*sin1(a)),{.13f,.13f,.13f},eye,7);}
   coach::tube(g.at(0,0,.68f),g.at(-.12f+.05f*n,0,1.02f),.05f*s,.03f*s,deep,6);
  }
 }else{
  coach::sheet(g.at(-.22f,-.13f,0),g.at(.2f,-.16f,.03f),g.at(.13f,.15f,-.02f),g.at(-.12f,.12f,.03f),u,paint);
 }
}
// The solid parts of what a game put here stand in the light like the houses.
// A number for all that are near tells when their shadows have to move.
bool shades(const float *q){return q[0]>=modelPart&&q[0]!=20&&q[0]!=22&&sq(q[1]-X)+sq(q[2]-Y)<sq(57);}
U shadeKey(){
 U key=0;
 for(int i=0;i<int(pieceRow[0])&&i<pieceMost;i++){
  const float *q=pieceRow+1+pieceSize*i;
  if(!shades(q))continue;
  U k=U(q[0])+U(q[13]*64)*31+U(q[14]*64)*1009+U(q[15]*64)*9176;
  // Whole centimetres and degrees, so that what only trembles stays put.
  // Through int, because every number below zero would be 0 as a U.
  for(int j=1;j<10;j++)k=hash(k*31u+U(int(fl(q[j]*(j<4?50.f:40.f)))));
  for(int j=19;j<21;j++)k=hash(k*31u+U(int(fl(q[j]*50.f))));
  key+=k;
 }
 return key;
}
void castPieces(){
 for(int i=0;i<int(pieceRow[0])&&i<pieceMost;i++){
  const float *q=pieceRow+1+pieceSize*i;
  if(!shades(q))continue;
  LocalRig rig;space({q[1],q[2],q[3]},0,1,root(sq(q[1]-X)+sq(q[2]-Y)));
  // Shadows know no tail (sun.h), so the corners carry it themselves.
  Supple soft;supple=false;
  part(pos(0,0,0)+V{q[19],q[20],0},q);
 }
}
}
