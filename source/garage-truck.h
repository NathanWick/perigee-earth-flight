// Folded stainless pickup. Every body panel is flat and meets its neighbour
// at a crease. The outline matches the solid profile in public/buggy.js.
constexpr float truckArch[][2]={{.8f,.68f},{.42f,1.26f},{-.42f,1.26f},{-.8f,.68f}};
constexpr float truckRoof[][3]={{2.7f,1.405f,.985f},{1.56f,1.655f,.972f},{.27f,2.3f,.77f},{-1.04f,1.981f,.868f},{-2.7f,1.578f,.975f}};
void truck(const Rig &g){
 constexpr Finish skin={rgb(0xbcc4c8),.72f,.62f},fold={rgb(0xcfd6d9),.78f,.62f},plastic={rgb(0x1b232c),.12f};
 const float lid=sat(g.pilot[23]);
 const bool cabin=g.cabin(),fine=coach::fine;
 auto crease=[](float x){return mix(1.45f,1.31f,(x+2.72f)/5.42f);};
 auto beam=[](float x){return 1.06f-.05f*sm(2.1f,2.72f,ab(x));};
 auto low=[&](float x){V p={x,beam(x)-.045f,.68f};float d=ab(ab(x)-1.75f);if(d<.8f)p.z=d<.42f?1.26f:mix(1.26f,.68f,(d-.42f)/.38f);return p;};
 auto belt=[&](float x){return V{x,beam(x),crease(x)};};
 // The seat sits below the plane of the bonnet. Drop its rear edge in the
 // driver's view so the steel stays in sight ahead of the dash.
 auto roof=[&](float x){return V{x,coach::along(truckRoof,x,2),cabin&&x==1.56f?1.5f:coach::along(truckRoof,x,1)};};
 g.box(0,0,.7f,2.5f,.74f,.13f,chassis);
 well(g,1.75f,truckArch,4,.72f,1.02f);well(g,-1.75f,truckArch,4,.72f,1.02f);
 // Lower body side, cut around the wheels, then the long upper plane.
 constexpr float cuts[]={2.7f,2.55f,2.17f,1.33f,.95f,.02f,-.95f,-1.33f,-2.17f,-2.55f,-2.7f};
 for(int i=0;i<10;i++){
  float a=cuts[i],b=cuts[i+1];
  const bool door=i==4||i==5;
  g.skip=door&&crumple::gone(crumple::Left)?crumple::gone(crumple::Right)?2:-1:door&&crumple::gone(crumple::Right)?1:0;
  g.pair(low(a),low(b),belt(b),belt(a),{0,1,0},skin,door?2:1);
  g.skip=0;
 }
 auto upper=[&](float a,float b,V p,V q,const Finish &m,int n){g.pair(belt(a),belt(b),q,p,{0,1,.3f},m,n);};
 upper(2.7f,1.56f,roof(2.7f),roof(1.56f),fold,3);
 auto sill=[&](float x){return V{x,1.018f,mix(1.585f,1.648f,(x+1.04f)/2.6f)};};
 upper(1.56f,-1.04f,roof(1.56f),sill(-1.04f),skin,4);
 g.pair(belt(-1.04f),belt(-2.7f),roof(-2.7f),roof(-1.04f),{0,1,.3f},fold,3);
 for(int s=-1;s<=1;s+=2)if(crumple::gone(s<0?crumple::Left:crumple::Right)){
  // Behind a lost door: the seat and the far side of the cabin.
  g.box(0,s*.62f,.92f,.92f,.33f,.03f,trim);g.box(-.35f,s*.55f,1.1f,.27f,.25f,.1f,cushion);g.box(-.62f,s*.55f,1.4f,.07f,.24f,.3f,cushion);g.box(0,s*.28f,1.05f,.9f,.02f,.38f,black);
 }
 const bool nose=!crumple::gone(crumple::Front),tailed=!crumple::gone(crumple::Rear);
 // Nose, light blade, bumper and lamps.
 g.band(2.7f,1.01f,1.02f,1.31f,.0f,skin);
 g.band(2.7f,1.01f,1.31f,1.405f,-.01f,black);
 if(!cabin&&nose)g.box(2.7f,0,1.372f,.018f,.965f,.0135f,white);
 if(nose){g.box(2.62f,0,.83f,.13f,1.0f,.19f,plastic);g.box(2.7f,0,.7f,.05f,.72f,.085f,dark);}
 else g.box(2.52f,0,.86f,.05f,.86f,.07f,steel);
 if(nose)for(int s=-1;s<=1;s+=2){
  g.box(2.735f,s*.78f,.93f,.02f,.17f,.043f,black);
  g.box(2.75f,s*.78f,.93f,.012f,.13f,.022f,white);
  if(fine)g.box(2.757f,s*.4f,.72f,.018f,.04f,.05f,coil);
 }
 if(crumple::gone(crumple::Hood))bay(g,2.12f,1.36f,.55f,.94f);
 else g.deck(1.56f,cabin?1.5f:1.655f,.972f,2.7f,1.405f,.985f,fold,4);
 // Tail. The gate turns about the bed sill and carries its light blade.
 V hinge=g.at(-2.64f,0,1.02f);
 float c=cos1(lid*1.571f),q=sin1(lid*1.571f);
 V back=g.k.f*c+g.k.u*q,rise=g.k.u*c-g.k.f*q;
 if(tailed){
 coach::brick(hinge+rise*.265f,back*.034f,g.k.r*.87f,rise*.265f,skin);
 coach::brick(hinge+rise*.475f-back*.036f,back*.012f,g.k.r*.87f,rise*.042f,black);
 coach::brick(hinge+rise*.478f-back*.046f,back*.012f,g.k.r*.865f,rise*.016f,g.tail);
 if(fine)coach::brick(hinge+rise*.31f-back*.036f,back*.008f,g.k.r*.13f,rise*.012f,dark);
 g.box(-2.65f,0,.81f,.1f,1.0f,.18f,plastic);
 }
 g.box(-2.755f,0,.87f,.012f,.17f,.055f,fold);
 for(int s=-1;s<=1;s+=2){
  g.box(-2.66f,s*.935f,1.28f,.035f,.066f,.26f,skin);
  g.box(-2.697f,s*.935f,1.488f,.014f,.066f,.016f,g.tail);
  g.box(-2.755f,s*.72f,.8f,.012f,.11f,.024f,g.tail);
 }
 // Bed, sail inners and the roller cover.
 g.box(-1.84f,0,.977f,.82f,.93f,.06f,black);
 g.box(-1.03f,0,1.22f,.02f,.88f,.25f,black);
 coach::plate(g.at(-1.055f,-.885f,1.46f),g.at(-1.055f,.885f,1.46f),g.at(-1.05f,.85f,1.975f),g.at(-1.05f,-.85f,1.975f),g.k.f*-1.f,glass);
 if(lid>.002f){
  for(int s=-1;s<=1;s+=2){g.box(-1.84f,s*.9f,1.25f,.81f,.05f,.26f,plastic);g.box(-1.75f,s*.8f,1.13f,.5f,.09f,.13f,plastic);}
  g.pair({-1.05f,.84f,1.5f},{-2.69f,.95f,1.5f},{-2.69f,.955f,1.57f},{-1.05f,.85f,1.97f},{0,-1,0},plastic);
  if(fine)for(int j=-6;j<=6;j++)g.box(-1.84f,j*.13f,1.043f,.8f,.018f,.009f,dark);
 }
 if(lid<.97f){
  const int slats=fine?14:1;
  for(int i=0;i<slats;i++){
   float a=lid+(1-lid)*i/slats,b=lid+(1-lid)*(i+1)/slats,x=-2.68f+1.64f*a,y=-2.68f+1.64f*b;
   float gap=fine?.014f:0;
   g.deck(x,1.574f+.398f*a,.965f-.105f*a,y-gap,1.574f+.398f*b-.005f,.965f-.105f*b,trim);
   if(fine)g.deck(y-gap,1.566f+.398f*b,.965f-.105f*b,y,1.572f+.398f*b,.965f-.105f*b,chassis);
  }
 }
 if(!cabin){
  g.deck(.27f,2.3f,.77f,1.56f,1.655f,.972f,glass,5);
  g.deck(-1.04f,1.981f,.868f,.27f,2.3f,.77f,glass,4);
  // Side glass in two panes beneath a steel roof rail.
  auto rail=[&](float x){V p=roof(x),b=sill(x);return mix(p,b,.055f/mx(.055f,p.z-b.z));};
  auto pane=[&](float a,float b){g.pair(sill(a),sill(b),rail(b),rail(a),{0,1,.3f},glass,3);};
  pane(1.5f,.27f);pane(.27f,.05f);pane(-.0f,-1.04f);
  g.pair(sill(.05f),sill(0),rail(0),rail(.05f),{0,1,.3f},black);
  for(int i=1;i<3;i++){float a=truckRoof[i][0],b=truckRoof[i+1][0];g.pair(roof(a),roof(b),rail(b),rail(a),{0,1,.3f},fold,3);}
  for(int s=-1;s<=1;s+=2){
   V a=g.at(1.15f,1.02f*s,1.69f),b=g.at(1.06f,1.22f*s,1.76f);
   coach::brick(b,g.k.f*.075f,g.k.r*.07f,g.k.u*.062f,black);
   g.pipe(a,b,.03f,black,5);
   coach::plate(g.at(.983f,1.155f*s,1.705f),g.at(.983f,1.285f*s,1.705f),g.at(.983f,1.285f*s,1.813f),g.at(.983f,1.155f*s,1.813f),g.k.f*-1.f,chrome);
  }
  // The single tall wiper rests beside the pillar.
  if(fine)g.pipe(g.at(1.54f,-.88f,1.685f),g.at(.42f,-.755f,2.25f),.014f,black,4);
 }
 // Black arch cladding. A flat flare turns in over the tyre.
 constexpr float outer[][2]={{.93f,.68f},{.5f,1.345f},{-.5f,1.345f},{-.93f,.68f}};
 for(int a=-1;a<=1;a+=2)for(int i=1;i<4;i++){
  float x=a*1.75f;auto p=outer[i-1],q=outer[i],b=truckArch[i-1],d=truckArch[i];
  V out={(p[0]+q[0])*.3f,1,(p[1]+q[1])*.2f-.3f};
  g.pair({x+p[0],1.05f,p[1]},{x+q[0],1.05f,q[1]},{x+d[0]*1.04f,1.27f,d[1]+.02f},{x+b[0]*1.04f,1.27f,b[1]+.02f},out,plastic);
  g.pair({x+b[0],1.27f,b[1]},{x+d[0],1.27f,d[1]},{x+d[0]*1.04f,1.27f,d[1]+.02f},{x+b[0]*1.04f,1.27f,b[1]+.02f},{0,1,0},black);
  g.pair({x+b[0],1.27f,b[1]},{x+d[0],1.27f,d[1]},{x+d[0],1.0f,d[1]},{x+b[0],1.0f,b[1]},{-(b[0]+d[0]),0,-1},chassis);
 }
 for(int s=-1;s<=1;s+=2)g.box(0,s*.99f,.69f,.9f,.075f,.085f,plastic);
 if(fine){
  // Shut lines, door buttons and the charge flap.
  auto line=[&](float x,float top){V a=low(x),b=belt(x);float y=.006f;
   g.pair({x-.012f,a.y+y,a.z},{x+.012f,a.y+y,a.z},{x+.012f,b.y+y,b.z},{x-.012f,b.y+y,b.z},{0,1,0},chassis);
   V t=mix(b,sill(x),top);g.pair({x-.012f,b.y+y,b.z},{x+.012f,b.y+y,b.z},{x+.012f,t.y+y,t.z},{x-.012f,t.y+y,t.z},{0,1,.3f},chassis);};
  line(.94f,1);line(.02f,1);line(-.94f,1);
  for(int j=0;j<2;j++){float x=.12f-.95f*j;g.pair({x,1.051f,1.44f},{x-.0f+.09f,1.051f,1.44f},{x+.09f,1.044f,1.475f},{x,1.044f,1.475f},{0,1,.3f},black);}
 }
 if(cabin){
  constexpr Finish pale={rgb(0xc9c6bd),.1f};
  g.box(-.1f,0,.86f,1.1f,.96f,.04f,chassis);
  g.box(.93f,0,1.47f,.4f,.96f,.07f,trim);
  g.box(.62f,0,1.5f,.1f,.95f,.03f,pale);
  g.box(.6f,0,1.4f,.11f,.95f,.06f,trim);
 }
 wheel(g,0,Trail,dark,black);wheel(g,1,Trail,dark,black);wheel(g,2,Trail,dark,black);wheel(g,3,Trail,dark,black);
 if(cabin)console(g,0);
}
