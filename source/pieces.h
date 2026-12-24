// Loose pieces: whatever has come off something else. public/pieces.js moves
// them and gives one row each: kind, place from the player, forward and right
// axes, size, paint and style. Shapes fit the solid sizes over there.
namespace garage {
float pieceRow[1+96*20];
API(pieceRows) float* pieceRows(){return pieceRow;}
void piece(V origin,const float *q){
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
 }else{
  coach::sheet(g.at(-.22f,-.13f,0),g.at(.2f,-.16f,.03f),g.at(.13f,.15f,-.02f),g.at(-.12f,.12f,.03f),u,paint);
 }
}
}
