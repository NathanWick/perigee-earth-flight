// Row-crop tractor. The open-pillar cab shows its seat, controls and driver.
// The rear plow and the front tiller share one toolbar, three metres wide.
coach::Skin<8,6> bonnet;
void shapeBonnet(){
 if(bonnet.ready)return;
 // Station, crown height, half width at the shoulder.
 constexpr float q[][3]={{2.44f,1.42f,.36f},{2.4f,1.5f,.42f},{2.25f,1.56f,.46f},{1.9f,1.605f,.475f},{1.4f,1.645f,.485f},{.9f,1.68f,.5f},{.55f,1.7f,.52f},{.28f,1.71f,.54f}};
 for(int i=0;i<8;i++){
  float x=q[i][0],z=q[i][1],w=q[i][2];V *p=bonnet.p[i];
  p[0]={x,0,z};p[1]={x,w*.55f,z-.012f};p[2]={x,w*.86f,z-.06f};p[3]={x,w,z-.16f};p[4]={x,w*1.02f,1.22f};p[5]={x,w*.98f,.98f};
 }
 bonnet.bake(1.2f,.7f);
}
// The leveler's blade: a curved mouldboard as wide as the ground it finishes,
// with a height receiver on a mast at each end.
void blade(const Rig &g,float lift,const Finish &paint,const Finish &deep){
 constexpr Finish edge={rgb(0xb9c2c6),.6f,.55f},ram={rgb(0xd6dde0),.8f,.8f},arm={rgb(0x323c45),.3f,.3f};
 constexpr float curve[][2]={{3.24f,.02f},{3.13f,.17f},{3.07f,.4f},{3.09f,.66f},{3.19f,.93f}};
 constexpr float W=2.6f;
 const auto &k=g.k;const int step=coach::fine?1:2;
 for(int i=0;i<4;i+=step){
  auto a=curve[i],b=curve[i+step];
  V out=norm(k.f*(b[1]-a[1])-k.u*(b[0]-a[0]));
  auto p=[&](const float *q,float y,float back){return g.at(q[0]-back,y,q[1]+lift);};
  coach::plate(p(a,-W,0),p(a,W,0),p(b,W,0),p(b,-W,0),out,i?paint:edge,3);
  coach::plate(p(a,-W,.06f),p(a,W,.06f),p(b,W,.06f),p(b,-W,.06f),out*-1.f,deep,3);
  for(int s=-1;s<=1;s+=2)coach::plate(p(a,W*s,0),p(b,W*s,0),p(b,W*s,.06f),p(a,W*s,.06f),k.r*float(s),deep);
 }
 g.box(3.15f,0,.95f+lift,.05f,W,.03f,deep);
 if(coach::fine){
  for(int j=-6;j<=6;j++)g.box(3.202f,.4f*j,.95f+lift,.004f,.1f,.026f,j&1?black:white);
  for(int j=-3;j<=3;j++)g.box(3.0f,.78f*j,.48f+lift,.05f,.03f,.36f,deep);
 }
 for(int s=-1;s<=1;s+=2){
  g.pipe(g.at(.9f,.52f*s,.62f),g.at(3.04f,.86f*s,.3f+lift),.075f,arm,8);
  g.pipe(g.at(2.1f,.34f*s,1.12f),g.at(2.62f,.42f*s,.86f+lift*.6f),.055f,arm,8);
  g.pipe(g.at(2.5f,.4f*s,.92f+lift*.5f),g.at(3.03f,.5f*s,.7f+lift),.03f,ram,7);
  g.pipe(g.at(3.1f,(W-.12f)*s,.9f+lift),g.at(3.1f,(W-.12f)*s,1.62f+lift),.022f,ram,6);
  coach::tube(g.at(3.1f,(W-.12f)*s,1.55f+lift),g.at(3.1f,(W-.12f)*s,1.75f+lift),.06f,.06f,black,9);
  coach::tube(g.at(3.1f,(W-.12f)*s,1.62f+lift),g.at(3.1f,(W-.12f)*s,1.68f+lift),.066f,.066f,cyan,9);
 }
}
void tractor(const Rig &g,bool front,bool leveler=false){
 const Finish paint={leveler?rgb(0xf0b21c):front?rgb(0xe0701d):rgb(0x3f9a35),.5f},deep={leveler?rgb(0x3a3f45):front?rgb(0x9c4315):rgb(0x246427),.35f},stripe={leveler?rgb(0x20262c):front?rgb(0xffd257):rgb(0xf2d23c),.4f};
 const Finish rim={leveler?rgb(0xf0b21c):front?rgb(0xe9e2d2):rgb(0xf0cc35),.35f};
 constexpr Finish iron={rgb(0x323c45),.3f,.3f},blade={rgb(0xb9c2c6),.6f,.55f},tool={rgb(0xc6452a),.35f};
 const auto &k=g.k;const bool cabin=g.cabin(),fine=coach::fine;
 shapeBonnet();
 // Frame, engine and gearbox beneath the bonnet.
 g.box(.9f,0,.8f,1.45f,.3f,.17f,iron);
 g.box(-1.2f,0,.86f,.95f,.42f,.24f,iron);
 g.box(1.25f,0,1.03f,.8f,.4f,.12f,chassis);
 if(fine)for(int s=-1;s<=1;s+=2){
  g.pipe(g.at(.75f,s*.34f,.92f),g.at(1.35f,s*.34f,.92f),.1f,dark,10);
  g.pipe(g.at(1.55f,s*.36f,.86f),g.at(1.55f,s*.36f,1.05f),.07f,stripe,9);
  g.pipe(g.at(.5f,s*.42f,1.0f),g.at(2.1f,s*.42f,.97f),.018f,steel,5);
 }
 // Sink the bonnet in the driver's view to keep the wheel and dials clear.
 auto hood=k;if(cabin)hood.o=hood.o-k.u*.13f;
 if(crumple::gone(crumple::Hood)){bay(g,1.4f,1.42f,.8f,.38f);g.pipe(g.at(.75f,0,1.3f),g.at(2.1f,0,1.24f),.17f,iron,9);}
 else bonnet.draw(hood,[&](int i,int j)->const Finish*{return j==4&&i>1?&black:j==3&&i>2?&stripe:&paint;});
 // Grille and lamps in one dark face.
 g.band(2.442f,.36f,.98f,1.41f,-.0f,black);
 if(fine)for(int j=0;j<6;j++)g.box(2.45f,0,1.03f+.047f*j,.008f,.22f,.009f,dark);
 g.box(2.36f,0,.86f,.16f,.36f,.13f,iron);
 for(int s=-1;s<=1;s+=2){
  coach::tube(g.at(2.42f,.27f*s,1.34f),g.at(2.462f,.27f*s,1.34f),.058f,.053f,white,10);
  if(fine)coach::tube(g.at(2.42f,.27f*s,1.2f),g.at(2.458f,.27f*s,1.2f),.036f,.034f,amber,8);
 }
 // Exhaust with a perforated guard, and a round air cleaner.
 g.pipe(g.at(.66f,.6f,1.25f),g.at(.66f,.6f,1.75f),.075f,chrome,10);
 coach::tube(g.at(.66f,.6f,1.75f),g.at(.66f,.6f,2.62f),.042f,.042f,steel,9,false);
 g.pipe(g.at(.66f,.6f,2.62f),g.at(.6f,.6f,2.72f),.045f,dark,9);
 g.pipe(g.at(.66f,.6f,1.25f),g.at(.66f,.38f,1.2f),.05f,dark,7);
 // Cab floor, dash cowl and steps.
 g.box(-.66f,0,1.2f,.92f,.66f,.12f,deep);
 for(int s=-1;s<=1;s+=2){
  g.box(-.18f,.74f*s,.98f,.22f,.12f,.022f,dark);g.box(-.16f,.8f*s,.68f,.2f,.13f,.022f,dark);
  g.box(-.38f,.78f*s,.83f,.018f,.018f,.2f,iron);g.box(.04f,.78f*s,.83f,.018f,.018f,.2f,iron);
 }
 // Tall rear fenders follow the tyre.
 for(int s=-1;s<=1;s+=2){
  const int n=fine?10:5;
  for(int i=0;i<n;i++){
   float a=mix(-.18f,2.45f,float(i)/n),b=mix(-.18f,2.45f,float(i+1)/n);
   auto p=[&](float t,float y,float r){return g.at(-1.75f+r*cos1(t),y*s,.76f+r*sin1(t));};
   auto n0=k.f*cos1(a)+k.u*sin1(a),n1=k.f*cos1(b)+k.u*sin1(b);
   constexpr float R=.96f;
   coach::quad(p(a,.72f,R),p(b,.72f,R),p(b,1.36f,R),p(a,1.36f,R),n0,n1,n1,n0,paint);
   V m0=n0*-1.f,m1=n1*-1.f;
   coach::quad(p(a,.72f,R-.03f),p(b,.72f,R-.03f),p(b,1.36f,R-.03f),p(a,1.36f,R-.03f),m0,m1,m1,m0,chassis);
   V side=k.r*float(s);
   coach::plate(p(a,1.36f,R),p(b,1.36f,R),p(b,1.36f,R-.075f),p(a,1.36f,R-.075f),side,deep);
   coach::sheet(p(a,.72f,R),p(b,.72f,R),p(b,.72f,.5f),p(a,.72f,.5f),side,deep);
  }
  g.box(-2.4f,1.05f*s,1.42f,.03f,.12f,.05f,g.tail);
  if(fine)g.box(-2.4f,.86f*s,1.42f,.03f,.05f,.05f,amber);
 }
 if(!cabin){
  // Six slim posts carry the roof. Its brow holds the work lamps.
  constexpr float posts[][2]={{.24f,.6f},{-.72f,.68f},{-1.5f,.64f}};
  for(int s=-1;s<=1;s+=2){
   for(auto &q:posts)g.pipe(g.at(q[0],q[1]*s,1.3f),g.at(q[0]*.92f-.05f,q[1]*s*.97f,2.6f),.034f,black,6);
   g.pipe(g.at(.24f,.6f*s,1.68f),g.at(-1.5f,.64f*s,1.62f),.022f,black,5);
   g.pipe(g.at(.2f,.6f*s,2.2f),g.at(.3f,.86f*s,2.24f),.012f,black,4);
   g.box(.31f,.86f*s,2.13f,.02f,.075f,.13f,black);
   coach::plate(g.at(.288f,.8f*s,2.02f),g.at(.288f,.92f*s,2.02f),g.at(.288f,.92f*s,2.24f),g.at(.288f,.8f*s,2.24f),k.f*-1.f,chrome);
   g.box(.33f,.45f*s,2.64f,.025f,.11f,.036f,white);g.box(-1.67f,.45f*s,2.64f,.025f,.11f,.036f,white);
  }
  constexpr float lid[][4]={{2.58f,1.0f,.72f,0},{2.68f,1.03f,.76f,0},{2.755f,.96f,.7f,0},{2.78f,.8f,.56f,0}};
  for(int i=0;i<3;i++){
   auto a=lid[i],b=lid[i+1];
   auto p=[&](const float *q,float x,float y){return g.at(-.67f+x*q[1],y*q[2],q[0]);};
   V up=k.u*(i?i==1?.8f:2.5f:0);
   for(int s=-1;s<=1;s+=2){
    coach::plate(p(a,s,-1),p(a,s,1),p(b,s,1),p(b,s,-1),k.f*float(s)+up,paint);
    coach::plate(p(a,-1,s),p(a,1,s),p(b,1,s),p(b,-1,s),k.r*float(s)+up,paint);
   }
  }
  g.deck(-1.47f,2.78f,.56f,.13f,2.78f,.56f,paint,3);
  coach::plate(g.at(-1.67f,-.72f,2.58f),g.at(.33f,-.72f,2.58f),g.at(.33f,.72f,2.58f),g.at(-1.67f,.72f,2.58f),k.u*-1.f,trim);
  coach::tube(g.at(-1.2f,.3f,2.78f),g.at(-1.2f,.3f,2.9f),.06f,.045f,amber,9);
  // Seat, wheel and driver.
  g.box(-.98f,0,1.5f,.25f,.26f,.07f,cushion);g.box(-.98f,0,1.38f,.14f,.14f,.08f,iron);
  coach::brick(g.at(-1.25f,0,1.86f),k.f*.055f+k.u*.01f,k.r*.25f,k.u*.32f+k.f*-.05f,cushion);
  g.box(-.02f,0,1.52f,.13f,.3f,.24f,trim);
  V hub=g.at(-.32f,0,1.9f),tilt=norm(k.u*.82f+k.f*-.57f),span=norm(cross(tilt,k.r));
  g.pipe(g.at(-.06f,0,1.7f),hub,.03f,black,6);
  coach::hoop(hub,k.r,span,.2f,.018f,black,16,5);
  for(int i=0;i<3;i++){float t=g.pilot[8]*2+TAU*i/3;g.pipe(hub,hub+(k.r*cos1(t)+span*sin1(t))*.2f,.012f,steel,4);}
  if(g.pilot[4]>0)driver(g,{-1.02f,0,1.56f},{-.42f,.2f,1.94f},{-.3f,.17f,1.36f});
 }
 const float lift=.85f*sat(g.pilot[23]),end=front?1:-1;
 if(leveler){
  garage::blade(g,lift,paint,deep);
  // A counterweight balances the blade.
  g.box(-2.36f,0,.86f,.14f,.62f,.26f,deep);
 }else{
 // Three-point linkage.
 for(int s=-1;s<=1;s+=2){
  g.pipe(g.at(end*1.95f,.36f*s,.64f),g.at(end*3.08f,.55f*s,.42f+lift),.045f,iron,7);
  g.pipe(g.at(end*2.05f,.36f*s,1.12f),g.at(end*2.5f,.45f*s,.54f+lift*.5f),.028f,chrome,6);
 }
 g.pipe(g.at(end*2.1f,0,1.12f),g.at(end*3.1f,0,.86f+lift),.035f,stripe,7);
 for(int s=-1;s<=1;s+=2)g.pipe(g.at(end*3.1f,.03f*s,.88f+lift),g.at(end*3.12f,.5f*s,.44f+lift),.035f,tool,6);
 for(int j=0;j<2;j++)g.box(end*(3.0f+.24f*j),0,.45f+lift,.045f,3.15f,.045f,tool);
 if(fine)for(int j=-4;j<=4;j++)g.box(end*3.12f,.76f*j,.45f+lift,.09f,.03f,.03f,tool);
 // Spring shanks curve down to pointed sweeps, alternating between bars.
 for(int j=-8;j<=8;j++){
  float y=.38f*j,x=3.0f+.24f*(j&1);
  constexpr float bend[][2]={{0,.44f},{.13f,.4f},{.17f,.27f},{.1f,.13f},{.0f,.05f}};
  int step=fine?1:2;
  for(int i=0;i<4;i+=step)coach::brick(g.at(end*(x+(bend[i][0]+bend[i+step][0])*.5f),y,(bend[i][1]+bend[i+step][1])*.5f+lift),
   k.f*(end*(bend[i+step][0]-bend[i][0])*.5f)+k.u*((bend[i+step][1]-bend[i][1])*.5f),k.r*.022f,k.f*.012f+k.u*.004f,iron);
  float head=front?1:-1;
  V tip=g.at(end*x-head*-.0f+.1f,y,.015f+lift),root0=g.at(end*x-.02f,y,.075f+lift);
  for(int s=-1;s<=1;s+=2){
   V wing=g.at(end*x-.1f,y+.12f*s,.03f+lift);
   coach::sheet(tip,root0,wing,mix(tip,wing,.5f)-k.u*.005f,k.u+k.r*(.4f*s),blade);
  }
 }
 // Gauge wheels at both ends of the toolbar.
 for(int s=-1;s<=1;s+=2){
  V c=g.at(end*2.99f,2.75f*s,.2f+lift);
  coach::tube(c-k.r*.06f,c+k.r*.06f,.2f,.2f,rubber,14);
  coach::tube(c-k.r*.066f,c+k.r*.066f,.1f,.1f,rim,10);
  g.pipe(c+k.r*.09f,g.at(end*3.0f,2.75f*s+.09f,.45f+lift),.025f,tool,5);
 }
 }
 if(cabin){
  g.box(.1f,0,1.54f,.2f,.62f,.17f,trim);
  for(int s=-1;s<=1;s+=2)g.pipe(g.at(.24f,.64f*s,1.3f),g.at(.16f,.62f*s,2.7f),.034f,black,6);
 }
 const Tread nose=leveler?Farm:Steer;
 wheel(g,0,nose,rim,deep);wheel(g,1,nose,rim,deep);wheel(g,2,Farm,rim,deep);wheel(g,3,Farm,rim,deep);
 if(cabin)console(g,2);
}
