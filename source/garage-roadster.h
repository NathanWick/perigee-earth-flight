// Low, tapered supercar. One skin runs from the splitter to the tail and the
// canopy is a second skin, so highlights flow across the haunches.
constexpr float sportArch[][2]={{.605f,.46f},{.56f,.77f},{.4f,1.01f},{.16f,1.13f},{-.16f,1.13f},{-.4f,1.01f},{-.56f,.77f},{-.605f,.46f}};
// Station, centre height, fender height, half width, shoulder height.
constexpr float sportLines[][5]={
 {2.66f,.70f,.70f,.86f,.64f},{2.6f,.80f,.80f,1.0f,.70f},{2.35f,.90f,.97f,1.17f,.84f},{2.31f,.915f,.99f,1.185f,.86f},
 {2.15f,.965f,1.09f,1.24f,.97f},{1.91f,1.02f,1.2f,1.275f,1.09f},{1.59f,1.075f,1.225f,1.28f,1.11f},{1.35f,1.1f,1.18f,1.255f,1.07f},
 {1.19f,1.11f,1.14f,1.225f,1.02f},{1.145f,1.112f,1.13f,1.215f,1.01f},{.8f,1.115f,1.08f,1.165f,.97f},{-.45f,1.14f,1.10f,1.16f,.98f},
 {-1.145f,1.2f,1.24f,1.25f,1.08f},{-1.19f,1.205f,1.25f,1.255f,1.09f},{-1.35f,1.215f,1.275f,1.275f,1.12f},{-1.59f,1.225f,1.3f,1.29f,1.14f},
 {-1.91f,1.22f,1.295f,1.285f,1.14f},{-2.15f,1.205f,1.265f,1.26f,1.12f},{-2.31f,1.19f,1.24f,1.235f,1.1f},{-2.355f,1.185f,1.23f,1.23f,1.09f},{-2.64f,1.13f,1.15f,1.13f,1.03f}};
coach::Skin<21,8> sportBody;
coach::Skin<9,5> sportTop;
// Station, roof height, roof half width, belt height, belt half width.
constexpr float sportRoof[][5]={{1.42f,1.085f,.80f,1.06f,.86f},{1.0f,1.37f,.77f,1.115f,.96f},{.55f,1.61f,.715f,1.095f,1.0f},{.15f,1.765f,.665f,1.09f,1.02f},
 {-.25f,1.805f,.65f,1.1f,1.02f},{-.62f,1.78f,.65f,1.13f,1.0f},{-1.1f,1.64f,.66f,1.18f,.95f},{-1.6f,1.44f,.68f,1.21f,.88f},{-2.05f,1.24f,.7f,1.2f,.8f}};
void shapeRoadster(){
 if(sportBody.ready)return;
 for(int i=0;i<21;i++){
  auto q=sportLines[i];float x=q[0],w=q[3],sill=.44f,d=ab(ab(x)-1.75f);
  if(d<.606f)for(int j=0;j<7;j++){
   float a=ab(sportArch[j][0]),b=ab(sportArch[j+1][0]);
   if(j<4&&d<=a&&(d>=b||j==3)){sill=j==3?1.13f:mix(sportArch[j+1][1],sportArch[j][1],(d-b)/(a-b));break;}
  }
  V *p=sportBody.p[i];
  p[0]={x,0,q[1]};p[1]={x,w*.42f,q[1]+.012f};p[2]={x,w*.7f,mix(q[1],q[2],.62f)};p[3]={x,w*.86f,q[2]};
  p[4]={x,w*.965f,mix(q[2],q[4],.42f)};p[5]={x,w,q[4]};
  float bottom=mn(sill,q[4]-.012f),mid=mx(bottom+.006f,mn(q[4]-.006f,.72f));
  // The doors draw in under the shoulder and kick out again at the sill.
  float waist=sm(1.05f,.5f,ab(x));
  p[6]={x,w-.085f*waist,mid};p[7]={x,w-.02f-.02f*waist,bottom};
 }
 sportBody.bake(.8f,.62f);
 for(int i=0;i<9;i++){
  auto q=sportRoof[i];V *p=sportTop.p[i];
  p[0]={q[0],0,q[1]+.02f};p[1]={q[0],q[2]*.55f,q[1]+.012f};p[2]={q[0],q[2]*.93f,q[1]-.02f};
  p[3]={q[0],q[2]*1.03f,mix(q[1],q[3],.17f)};p[4]={q[0],q[4],q[3]-.03f};
 }
 sportTop.bake(1.1f,.6f);
}
void roadster(const Rig &g){
 constexpr Finish paint={rgb(0xd5182f),.62f},deep={rgb(0x8d1226),.5f},carbon={rgb(0x171f28),.42f},rim={rgb(0x3b454f),.6f,.5f};
 shapeRoadster();
 const auto &k=g.k;const bool cabin=g.cabin(),fine=coach::fine;
 sportBody.draw(k,[&](int i,int j)->const Finish*{
  if(i>1&&i<9&&j<3&&crumple::gone(crumple::Hood))return nullptr;
  if(i==10&&j>3&&crumple::gone(coach::side<0?crumple::Left:crumple::Right))return nullptr;
  return &paint;});
 if(crumple::gone(crumple::Hood))bay(g,1.75f,1.02f,.6f,.62f);
 for(int s=-1;s<=1;s+=2)if(crumple::gone(s<0?crumple::Left:crumple::Right)){g.box(.1f,s*.5f,.86f,.3f,.27f,.1f,cushion);g.box(-.25f,s*.5f,1.1f,.08f,.26f,.3f,cushion);g.box(.1f,s*.2f,.9f,.7f,.02f,.24f,black);}
 const bool nose=!crumple::gone(crumple::Front);
 g.box(0,0,.56f,1.12f,1.0f,.15f,chassis);g.box(0,0,.66f,2.45f,.7f,.2f,chassis);
 well(g,1.75f,sportArch,8,.7f,1.19f,1.13f);well(g,-1.75f,sportArch,8,.7f,1.19f,1.15f);
 // Turn the edge of each arch in to meet its liner.
 for(int i=0;i<20;i++){
  V a=sportBody.p[i][7],b=sportBody.p[i+1][7];
  if(ab(ab((a.x+b.x)*.5f)-1.75f)<.6f)g.pair(a,b,{b.x,1.12f,b.z},{a.x,1.12f,a.z},{(a.x<0?-1.75f:1.75f)-a.x,0,-.5f},chassis);
 }
 if(!cabin)sportTop.draw(k,[&](int i,int j)->const Finish*{
  if(!i&&j>2)return nullptr; // below the bonnet
  if(j==2)return &paint;
  if(j<2&&i>2&&i<5)return &carbon;
  return &glass;
 });
 if(!cabin)for(int s=-1;s<=1;s+=2){
  // The pillar behind the door splits the side glass.
  coach::plate(g.at(-.52f,1.022f*s,1.1f),g.at(-.66f,1.013f*s,1.115f),g.at(-.6f,.684f*s,1.69f),g.at(-.5f,.684f*s,1.7f),k.r*float(s),black);
  V a=g.at(.92f,.95f*s,1.17f),b=g.at(.84f,1.17f*s,1.27f);
  g.pipe(a,b,.02f,carbon,5);
  coach::orb(k,b,{.1f,.09f,.055f},paint,10);
  coach::plate(g.at(.742f,1.105f*s,1.235f),g.at(.742f,1.235f*s,1.235f),g.at(.742f,1.235f*s,1.305f),g.at(.742f,1.105f*s,1.305f),k.f*(-1.f),chrome);
 }
 // Close both ends beneath the skin.
 for(int e=0;e<2;e++)for(int j=0;j<5;j++){
  V a=sportBody.p[e?20:0][j],b=sportBody.p[e?20:0][j+1];float low=e?.8f:.5f;
  g.pair(a,b,{b.x,b.y,low},{a.x,a.y,low},{e?-1.f:1.f,0,0},e?black:paint);
 }
 // Splitter, intakes and slim lamps.
 if(nose)g.box(2.5f,0,.43f,.2f,1.02f,.022f,carbon);
 g.band(2.652f,.98f,.44f,.66f,-.0f,carbon);
 g.band(2.667f,.86f,.62f,.7f,0,paint);
 for(int s=-1;s<=1;s+=2){
  V a=g.at(2.6f,.93f*s,.8f),b=g.at(2.1f,1.03f*s,1.115f),c=g.at(2.2f,.86f*s,1.085f),d=g.at(2.61f,.72f*s,.83f);
  V out=k.u+k.f*.5f+k.r*(.2f*s),lift=norm(out)*.022f;
  coach::plate(a+lift,b+lift,c+lift,d+lift,out,black);
  if(fine)g.pipe(mix(a,d,.2f)+lift*1.2f,mix(b,c,.2f)+lift*1.2f,.013f,white,5);
  g.pipe(mix(a,d,.85f)+lift*1.2f,mix(b,c,.85f)+lift*1.2f,.013f,white,5);
  if(fine)for(int j=0;j<3;j++)g.box(2.655f,s*(.52f+.14f*j),.55f,.012f,.012f,.09f,rim);
  // Side scoop ahead of the rear wheel and a carbon sill.
  auto scoop=[&](int j,float t,float v){V q=sportBody.on(11,j,t,v);return g.at(q.x,(q.y+.014f)*s,q.z);};
  V away=k.r*float(s);
  coach::plate(scoop(5,.5f,.4f),scoop(5,.9f,.4f),scoop(5,.9f,1),scoop(5,.3f,1),away,carbon);
  coach::plate(scoop(6,.3f,0),scoop(6,.9f,0),scoop(6,.86f,.75f),scoop(6,.16f,.75f),away,carbon);
  g.box(0,s*1.1f,.44f,1.08f,.06f,.035f,carbon);
  g.box(.0f,s*1.163f,.44f,.98f,.006f,.009f,cyan);
 }
 if(fine){
  // Shut lines on the door, and vents over the front wheels.
  for(int s=-1;s<=1;s+=2){
   for(int e=10;e<12;e++)for(int j=3;j<7;j++){
    V lift={0,.007f,j<5?.005f:0},h={.011f,0,0};auto q=[&](V v){return g.at(v.x,v.y*s,v.z);};
    const int steps=coach::near?2:1;
    for(int t=0;t<steps;t++){
     V a=sportBody.on(e,j,0,float(t)/steps)+lift,b=sportBody.on(e,j,0,float(t+1)/steps)+lift;
     coach::plate(q(a-h),q(a+h),q(b+h),q(b-h),k.r*float(s)+k.u*.3f,chassis);
    }
   }
   g.box(-.3f,s*1.158f,.99f,.07f,.009f,.011f,rim);
   for(int j=0;j<4;j++)g.box(1.86f-.09f*j,s*1.03f,1.203f+.004f*j,.022f,.055f,.012f,black);
  }
 }
 // Tail. Black panel, full-width lamp, diffuser and a wing on two blades.
 g.band(-2.644f,1.1f,.8f,1.02f,0,black);
 g.box(-2.652f,0,.985f,.014f,1.05f,.022f,g.tail);
 g.band(-2.642f,1.1f,.46f,.8f,.0f,deep);
 g.box(-2.6f,0,.5f,.1f,.92f,.1f,carbon);
 for(int j=-3;j<=3;j++)if(j||!fine)g.box(-2.63f,.23f*j,.47f,.11f,.012f,.1f,carbon);
 if(!crumple::gone(crumple::Rear)){
 coach::plate(g.at(-2.2f,-1.12f,1.52f),g.at(-2.2f,1.12f,1.52f),g.at(-2.56f,1.12f,1.56f),g.at(-2.56f,-1.12f,1.56f),k.u,carbon);
 coach::plate(g.at(-2.2f,-1.12f,1.505f),g.at(-2.2f,1.12f,1.505f),g.at(-2.56f,1.12f,1.53f),g.at(-2.56f,-1.12f,1.53f),k.u*(-1.f),carbon);
 g.box(-2.565f,0,1.545f,.01f,1.12f,.018f,deep);g.box(-2.2f,0,1.512f,.01f,1.12f,.01f,carbon);
 for(int s=-1;s<=1;s+=2){
  g.box(-2.38f,s*1.13f,1.52f,.2f,.012f,.085f,paint);
  coach::brick(g.at(-2.36f,s*.62f,1.36f),k.f*.07f,k.r*.014f,k.u*.17f+k.f*-.03f,carbon);
 }
 }
 auto nozzle=[&](V p,V out,float power){
  V ray=norm(out-k.u*.55f);
  const float bell[][2]={{-.2f,.1f},{-.12f,.165f},{.0f,.176f},{.035f,.168f},{.035f,.145f},{-.07f,.09f},{-.07f,0}};
  const Finish m[]={dark,steel,chrome,chrome,black,cyan};
  coach::lathe(p,ray,coach::across(ray),bell,7,coach::sides(14),m,true);
  if(power<.025f)return;
  float burst=power*(1.15f+.11f*sin1(T*58));
  constexpr Finish flame={rgb(0x2eb8ff),0,0,true},core={rgb(0xeeffff),0,0,true};
  coach::tube(p-ray*.03f,p+ray*(.02f+burst),.135f,.001f,flame,10);
  coach::tube(p-ray*.02f,p+ray*(.03f+.47f*burst),.142f,.028f,core,10);
 };
 for(int s=-1;s<=1;s+=2){
  nozzle(g.at(.03f,1.155f*s,.8f),k.r*float(s),g.pilot[23]*s);
  nozzle(g.at(2.6f*s,0,.6f),k.f*float(s),g.pilot[24]*s);
 }
 if(cabin){
  constexpr Finish hide={rgb(0x2a1a20),.08f};
  g.box(-.1f,0,.86f,1.2f,.9f,.04f,chassis);
  g.box(.98f,0,1.44f,.4f,.93f,.075f,carbon);
  g.box(.6f,0,1.44f,.05f,.93f,.05f,hide);
 }
 for(int j=0;j<4;j++)wheel(g,j,Road,rim,deep);
 if(cabin)console(g,1);
}
