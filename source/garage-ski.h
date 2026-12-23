// Runabout jet ski. A V hull, sculpted top deck and stepped saddle.
coach::Skin<9,8> skiHull;
coach::Skin<8,5> skiCowl;
void shapeSki(){
 if(skiHull.ready)return;
 // Station, half beam, rail height, keel height, tray height at the centre.
 constexpr float q[][5]={{1.74f,.03f,.63f,.5f,.64f},{1.62f,.2f,.61f,.27f,.655f},{1.35f,.4f,.57f,.05f,.68f},{.95f,.58f,.52f,-.1f,.66f},{.4f,.68f,.46f,-.18f,.42f},
  {-.3f,.715f,.41f,-.21f,.35f},{-.95f,.715f,.37f,-.22f,.34f},{-1.45f,.69f,.35f,-.22f,.36f},{-1.62f,.64f,.34f,-.2f,.36f}};
 for(int i=0;i<9;i++){
  auto a=q[i];float x=a[0],w=a[1],z=a[2],keel=a[3];V *p=skiHull.p[i];
  p[0]={x,0,a[4]};p[1]={x,w*.45f,mix(a[4],z,.12f)};p[2]={x,w*.8f,mix(a[4],z,.72f)};p[3]={x,w*.95f,z+.025f};
  p[4]={x,w,z};p[5]={x,w*.98f,z-.075f};p[6]={x,w*.8f,mix(keel,z,.42f)};p[7]={x,0,keel};
 }
 skiHull.bake(.3f,.7f);
 constexpr float c[][3]={{1.52f,.66f,.14f},{1.36f,.78f,.25f},{1.1f,.9f,.31f},{.84f,.98f,.31f},{.62f,1.0f,.27f},{.46f,.94f,.22f},{.3f,.78f,.2f},{.2f,.6f,.2f}};
 for(int i=0;i<8;i++){
  auto a=c[i];V *p=skiCowl.p[i];float x=a[0],z=a[1],w=a[2];
  p[0]={x,0,z};p[1]={x,w*.55f,z-.02f};p[2]={x,w*.92f,z-.085f};p[3]={x,w*1.12f,mix(z,.46f,.5f)};p[4]={x,w*1.35f,.42f};
 }
 skiCowl.bake(.6f,.68f);
}
void ski(const Rig &g){
 constexpr Finish teal={rgb(0x05bcc4),.6f},navy={rgb(0x0c3f5e),.5f},pearl={rgb(0xe9efec),.5f};
 const auto &k=g.k;const bool fine=coach::fine;
 shapeSki();
 skiHull.draw(k,[&](int i,int j)->const Finish*{return j<2&&i>2?&trim:j<3?&teal:j<5?&black:j==5?&pearl:&navy;});
 coach::plate(g.at(-1.62f,-.64f,.34f),g.at(-1.62f,.64f,.34f),g.at(-1.62f,.5f,.03f),g.at(-1.62f,-.5f,.03f),k.f*-1.f,navy);
 coach::plate(g.at(-1.62f,-.5f,.03f),g.at(-1.62f,.5f,.03f),g.at(-1.62f,.0f,-.2f),g.at(-1.62f,-.0f,-.2f),k.f*-1.f,navy);
 skiCowl.draw(k,[&](int i,int j)->const Finish*{return i>4?&black:j==1&&i<4?&pearl:&teal;});
 // Jet nozzle, ride plate and boarding step.
 const float jet[][2]={{0,.13f},{.12f,.115f},{.13f,.085f},{.02f,.07f},{.02f,0}};
 const Finish metal[]={steel,chrome,black,chassis};
 V aim=norm(k.f*-1.f+k.r*(.5f*g.pilot[8]));
 coach::lathe(g.at(-1.62f,0,.04f),aim,coach::across(aim),jet,5,coach::sides(12),metal,true);
 g.box(-1.66f,0,.29f,.06f,.42f,.025f,black);
 // Saddle on its pedestal, in two steps with a grab handle.
 g.box(-.56f,0,.5f,.86f,.17f,.13f,teal);
 coach::orb(k,g.at(-.28f,0,.665f),{.52f,.19f,.11f},cushion,14);
 coach::orb(k,g.at(-.96f,0,.715f),{.42f,.215f,.115f},cushion,14);
 if(fine){
  coach::hoop(g.at(-1.3f,0,.66f),k.r,k.u*.35f+k.f*-.94f,.17f,.018f,black,12,5,0,PI);
 }
 // Smoked screen, column, grips, mirrors and display.
 coach::sheet(g.at(1.0f,-.24f,.93f),g.at(1.0f,.24f,.93f),g.at(.78f,.2f,1.17f),g.at(.78f,-.2f,1.17f),k.f,glass);
 g.pipe(g.at(.6f,0,.9f),g.at(.47f,0,1.13f),.06f,black,8);
 float turn=g.pilot[8]*.8f;
 V bar=k.r*cos1(turn)-k.f*sin1(turn),grip=g.at(.44f,0,1.15f);
 g.pipe(grip-bar*.44f,grip+bar*.44f,.017f,steel,6);
 for(int s=-1;s<=1;s+=2){
  g.pipe(grip+bar*(.29f*s),grip+bar*(.45f*s),.027f,black,7);
  if(fine)g.pipe(grip+bar*(.3f*s)+k.f*.05f,grip+bar*(.42f*s)+k.f*.06f,.009f,steel,4);
  V m=g.at(.9f,.4f*s,1.01f);
  g.pipe(g.at(.92f,.26f*s,.9f),m,.018f,black,5);
  coach::orb(k,m,{.07f,.085f,.055f},teal,10);
  coach::plate(m+k.f*-.068f-k.r*.05f-k.u*.032f,m+k.f*-.068f+k.r*.05f-k.u*.032f,m+k.f*-.068f+k.r*.05f+k.u*.032f,m+k.f*-.068f-k.r*.05f+k.u*.032f,k.f*-1.f,chrome);
  // Lamps set into the bow and mats along the footwells.
  coach::plate(g.at(1.5f,.09f*s,.71f),g.at(1.36f,.24f*s,.745f),g.at(1.37f,.25f*s,.69f),g.at(1.52f,.1f*s,.67f),k.f+k.r*(.5f*s)+k.u*.5f,white);
 }
 g.box(.5f,0,1.165f,.06f,.1f,.03f,black);
 if(g.pilot[4]>0)driver(g,{-.3f,0,.79f},{.44f,.37f,1.15f},{.12f,.42f,.44f});
}
