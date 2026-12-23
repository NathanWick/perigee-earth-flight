// Loose pieces: whatever has come off something else. public/pieces.js moves
// them and gives one row each: kind, place from the player, forward and right
// axes, size, paint and style. Shapes fit the solid sizes over there.
namespace garage {
float pieceRow[1+24*20];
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
 }else{
  coach::sheet(g.at(-.22f,-.13f,0),g.at(.2f,-.16f,.03f),g.at(.13f,.15f,-.02f),g.at(-.12f,.12f,.03f),u,paint);
 }
}
}
