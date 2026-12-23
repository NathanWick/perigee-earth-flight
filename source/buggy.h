// Four suspension pickup points are measured in the simulation, including
// axle droop while airborne. Local X is forward and Y is the driver's right.
struct Fleet {float n; float rig[12][27];} fleet;
API(parkedRigs) float* parkedRigs(){return &fleet.n;}
float guestCars[11][27];
API(crewCars) float* crewCars(){return guestCars[0];}
void buggy(V eyePoint,const float *pilot=grove::pilot){
 Supple body;supple=false;
 const float yaw=pilot[5],grade=pilot[6],bank=pilot[7];
 V f0={sin1(yaw),cos1(yaw),0},r0={cos1(yaw),-sin1(yaw),0},up={0,0,1};
 V f=norm(f0+up*grade),r=norm(r0+up*bank-f*dot(f,r0+up*bank)),u=cross(r,f);
 V origin=eyePoint-up*1.89f;
 bool sport=pilot[22]==1,tractor=pilot[22]==2||pilot[22]==3;
 // Stunts and rollovers turn the body about its centre of mass.
 if(pilot[22]!=4&&pilot[4]&&(pilot[25]!=0||pilot[26]!=0)){
  V pivot=origin+u*.94f;
  float p=pilot[26],b=pilot[25];
  f=f*cos1(p)+u*sin1(p);u=cross(r,f);
  r=r*cos1(b)+u*sin1(b);u=cross(r,f);
  origin=pivot-u*.94f;
 }
 auto at=[&](float a,float b,float h){return origin+f*a+r*b+u*h;};
 V enamel=rgb(0xbfcbd3),gold=rgb(0xffbb45),trim=rgb(0xe6ede1),steel=rgb(0x526777);
 V basalt=rgb(0x213243),rubber=rgb(0x101a26),red=rgb(pilot[15]?0xff2517:0xcc3423),glass=rgb(0x14283a);
 auto block=[&](V center,V a,V b,V c,V color){
  auto face=[&](V p,V x,V y){
   if(dot(cross(x,y),p-center)<0)x=x*(-1);
   surface(p-x-y,p+x-y,p+x+y,color);surface(p+x+y,p-x+y,p-x-y,color);
  };
  face(center+a,b,c);face(center-a,b,c);face(center+b,c,a);
  face(center-b,c,a);face(center+c,a,b);face(center-c,a,b);
 };
 auto box=[&](float x,float y,float z,float l,float w,float h,V c){block(at(x,y,z),f*l,r*w,u*h,c);};
 auto pipe=[&](V a,V b,float radius,V c){rod(a,b,radius,radius,c,8,true);};
 axisX=f;axisY=r;axisZ=u;
 // Stainless wedge. The continuous sill, sail and windshield each have
 // their own plane so the roof crease and the brushed sides catch light.
 auto panel=[&](V a,V b,V c,V d,V outside,V tint){
  if(dot(cross(b-a,c-a),outside)>0){surface(a,b,c,tint);surface(c,d,a,tint);}
  else{surface(c,b,a,tint);surface(a,d,c,tint);}
 };
 auto deck=[&](float x,float h,float w,float end,float z,float width,V tint){
  panel(at(x,-w,h),at(x,w,h),at(end,width,z),at(end,-width,z),u,tint);
 };
 if(pilot[22]==4){
  // Two chines, raised bow, deck, saddle, steer column and jet nozzle.
  V teal=rgb(0x00c5ca),blue=rgb(0x087699),seat=rgb(0x1e3043);
  constexpr float hull[][3]={{-1.61f,.49f,.25f},{-.96f,.71f,.34f},{.42f,.7f,.44f},{1.18f,.49f,.55f},{1.72f,.062f,.57f}};
  for(int i=0;i<4;i++){
   auto a=hull[i],b=hull[i+1];
   deck(a[0],a[2],a[1],b[0],b[2],b[1],teal);
   for(int j=-1;j<=1;j+=2){
    V p=at(a[0],a[1]*j,a[2]),q=at(b[0],b[1]*j,b[2]);
    V l=at(a[0],a[1]*j*.9f,a[2]-.14f),n=at(b[0],b[1]*j*.9f,b[2]-.14f);
    panel(p,q,n,l,r*j,trim);panel(l,n,at(b[0],0,-.23f),at(a[0],0,-.23f),r*j,blue);
    pipe(p,q,.025f,rubber);
   }
  }
  box(-1.56f,0,.11f,.05f,.44f,.14f,basalt);
  pipe(at(-1.47f,0,.06f),at(-1.77f,0,.06f),.114f,steel);
  box(-.49f,0,.49f,.78f,.28f,.18f,blue);
  box(-.48f,0,.68f,.71f,.29f,.078f,seat);
  box(-.99f,0,.77f,.21f,.3f,.041f,gold);
  pipe(at(.84f,0,.38f),at(.44f,0,1.15f),.15f,blue);
  pipe(at(.44f,-.46f,1.15f),at(.44f,.46f,1.15f),.045f,seat);
  box(.64f,0,1.12f,.1f,.22f,.088f,teal);
  if(pilot[4]>0){
   pipe(at(-.36f,0,.79f),at(-.14f,0,1.33f),.227f,basalt);
   pipe(at(-.24f,0,1.1f),at(-.14f,0,1.35f),.245f,gold);
   pipe(at(-.1f,0,1.44f),at(-.07f,0,1.69f),.18f,trim);
   box(.049f,0,1.57f,.108f,.177f,.078f,glass);
   for(int j=-1;j<=1;j+=2){
    pipe(at(-.17f,j*.17f,1.3f),at(.06f,j*.32f,1.07f),.09f,seat);
    pipe(at(.06f,j*.32f,1.07f),at(.44f,j*.37f,1.15f),.069f,steel);
    pipe(at(-.35f,j*.16f,.85f),at(.06f,j*.39f,.71f),.119f,seat);
    pipe(at(.06f,j*.39f,.71f),at(-.08f,j*.42f,.43f),.097f,steel);
   }
  }
  return;
 }
 if(tractor){
  // Orchard tractor. Open sightline from the seat, glass cab, running
  // boards, big rear tyres and a liftable three-point cultivator.
  V fern=rgb(0x62ac3c),lime=rgb(0xa7d94c),pine=rgb(0x27653d);
  if(pilot[22]==3){fern=rgb(0xd25c1a);lime=gold;pine=rgb(0x6b321d);}
  box(0,0,.76f,2.2f,.71f,.23f,pine);
  box(1.37f,0,1.2f,1.04f,.638f,.35f,fern);
  box(1.35f,0,1.54f,1.07f,.66f,.055f,lime);
  box(2.43f,0,1.22f,.033f,.54f,.24f,basalt);
  for(int i=-3;i<=3;i++)box(2.47f,i*.108f,1.22f,.017f,.017f,.19f,steel);
  pipe(at(1.13f,.61f,1.36f),at(1.13f,.61f,2.39f),.069f,basalt);
  box(-.54f,0,1.21f,1.04f,.81f,.35f,fern);
  if(pilot[4]){
   box(-.58f,0,2.055f,.885f,.759f,.542f,rgb(0x2d5870));
   box(-.58f,0,2.69f,1.11f,.93f,.1f,fern);
   box(-.58f,0,2.78f,1,.861f,.041f,lime);
   box(-1.61f,0,2.65f,.045f,.849f,.074f,pine);
   pipe(at(-1.2f,0,2.8f),at(-1.2f,0,2.99f),.102f,gold);
  }
  for(int j=-1;j<=1;j+=2){
   box(.05f,.9f*j,.54f,.43f,.29f,.056f,steel);
   box(1.32f,.649f*j,1.37f,1,.025f,.06f,gold);
   box(2.455f,.509f*j,1.45f,.059f,.12f,.094f,trim);
   box(-1.68f,1.11f*j,1.64f,.78f,.36f,.08f,fern);
   box(-2.46f,1.11f*j,1.64f,.043f,.143f,.061f,red);
   if(pilot[4])for(int i=-1;i<=1;i+=2){
    pipe(at(-.58f+i*.91f,j*.79f,1.32f),at(-.58f+i*.91f,j*.79f,2.61f),.061f,basalt);
    box(-1.64f,.64f*j,2.68f,.058f,.135f,.069f,trim);
   }
  }
  float lift=.85f*sat(pilot[23]),end=pilot[22]==3?1:-1;
  for(int j=-1;j<=1;j+=2){
   pipe(at(end*2,.53f*j,.64f),at(end*3.14f,.72f*j,.39f+lift),.065f,steel);
   pipe(at(end*1.54f,0,1.39f),at(end*3.14f,.72f*j,.39f+lift),.044f,gold);
  }
  box(end*3.14f,0,.41f+lift,.127f,3.15f,.099f,rgb(0xc44c25));
  for(int j=-8;j<=8;j++){
   pipe(at(end*3.14f,.38f*j,.435f+lift),at(end*3.35f,.38f*j,.048f+lift),.041f,steel);
   box(end*3.36f,.38f*j,.034f+lift,.124f,.118f,.043f,basalt);
   box(end*3.274f,.38f*j,.414f+lift,.022f,.044f,.068f,gold);
  }
 }else if(sport){
  // A tapered hull with raised haunches, smoked wraparound glass, a
  // split diffuser and an independently aimed nozzle on each side.
  V paint=rgb(0xe3243c),sun=rgb(0xff4a3a),shade=rgb(0x97132c),rim=rgb(0x5efffa);
  constexpr float shell[][3]={{-2.62f,.99f,1.13f},{-2.29f,1.19f,1.22f},{-1.64f,1.23f,1.34f},{-.9f,1.07f,1.23f},{.72f,1.02f,1.15f},{1.64f,1.22f,1.30f},{2.18f,1.17f,1.17f},{2.68f,.94f,.85f}};
  box(0,0,.61f,2.48f,.92f,.18f,rubber);
  for(int i=0;i<7;i++){
   auto a=shell[i],b=shell[i+1];
   deck(a[0],a[2],a[1]*.81f,b[0],b[2],b[1]*.81f,paint);
   for(int j=-1;j<=1;j+=2){
    V p=at(a[0],a[1]*j,a[2]-.08f),q=at(b[0],b[1]*j,b[2]-.08f);
    panel(p,q,at(b[0],b[1]*j*.81f,b[2]),at(a[0],a[1]*j*.81f,a[2]),u,sun);
    panel(p,q,at(b[0],b[1]*j*.79f,.52f),at(a[0],a[1]*j*.79f,.52f),r*j,shade);
   }
  }
  box(-2.56f,0,.825f,.074f,.995f,.27f,shade);
  box(2.59f,0,.68f,.095f,.95f,.15f,paint);
  box(2.61f,0,.51f,.118f,.98f,.04f,rubber);
  box(-2.65f,0,.953f,.033f,.99f,.066f,rubber);
  box(-2.69f,0,.958f,.02f,.932f,.021f,pilot[15]?trim:rgb(0xff183b));
  if(pilot[4]){
   deck(-1.87f,1.33f,.865f,-.63f,1.876f,.705f,glass);
   deck(-.63f,1.876f,.705f,.29f,1.855f,.71f,basalt);
   deck(.29f,1.855f,.71f,1.53f,1.25f,.946f,rgb(0x214454));
   for(int k=-1;k<=1;k+=2){
    panel(at(-1.87f,.865f*k,1.33f),at(-.63f,.705f*k,1.876f),at(.29f,.71f*k,1.855f),at(1.53f,.946f*k,1.25f),r*k,glass);
    panel(at(-1.87f,.865f*k,1.33f),at(1.53f,.946f*k,1.25f),at(.92f,1.014f*k,1.08f),at(-.88f,1.052f*k,1.11f),r*k,glass);
    pipe(at(-1.86f,.87f*k,1.31f),at(-.61f,.71f*k,1.87f),.053f,paint);
    pipe(at(-.61f,.71f*k,1.87f),at(.29f,.71f*k,1.85f),.037f,paint);
    pipe(at(.29f,.71f*k,1.85f),at(1.54f,.946f*k,1.24f),.038f,paint);
   }
  }
  auto nozzle=[&](V p,V out,float power){
   V ray=norm(out-u*.55f);
   rod(p-ray*.24f,p,.21f,.176f,steel,12,true);
   rod(p,p+ray*.06f,.183f,.17f,rubber,12,true);
   rod(p+ray*.058f,p+ray*.075f,.125f,.124f,rim,12,true);
   if(power<.025f)return;
   float burst=power*(1.15f+.11f*sin1(T*58));
   rod(p+ray*.07f,p+ray*(.08f+burst),.146f,.001f,rgb(0x2eb8ff),10,true);
   rod(p+ray*.078f,p+ray*(.09f+.47f*burst),.153f,.028f,rgb(0xeeffff),10,true);
  };
  box(-2.38f,0,1.492f,.167f,1.19f,.047f,basalt);
  for(int k=-1;k<=1;k+=2){
   box(-2.35f,k*.72f,1.31f,.072f,.036f,.19f,rubber);
   box(-2.39f,k*1.17f,1.49f,.2f,.03f,.116f,sun);
   box(0,k*1.01f,.58f,.97f,.079f,.091f,rubber);
   box(.02f,k*1.09f,.59f,.92f,.017f,.023f,rim);
   pipe(at(2.22f,.955f*k,1.142f),at(2.664f,.59f*k,.872f),.046f,rim);
   for(int j=-1;j<=1;j+=2)box(j*1.75f,k*1.114f,1.207f,.48f,.188f,.045f,paint);
   nozzle(at(.03f,1.178f*k,.874f),r*k,pilot[23]*k);
   nozzle(at(2.726f*k,0,.722f),f*k,pilot[24]*k);
   for(int j=1;j<=3;j++)box(-2.557f,.227f*k*j,.58f,.119f,.033f,.117f,basalt);
  }
 }else{
 box(0,0,.77f,2.57f,.82f,.16f,basalt);
 const float lid=mx(0.f,mn(1.f,pilot[23]));
 box(.81f,0,1.14f,1.85f,.85f,.275f,steel);
 box(.795f,0,1.401f,1.835f,.982f,.10f,enamel);
 box(-1.85f,0,.977f,.835f,.985f,.066f,basalt);
 for(int j=-6;j<=6;j++)box(-1.846f,j*.124f,1.05f,.80f,.016f,.009f,steel);
 for(int k=-1;k<=1;k+=2){
  box(-1.844f,k*.921f,1.247f,.81f,.079f,.231f,steel);
  box(-1.844f,k*.934f,1.49f,.81f,.066f,.024f,trim);
  box(-2.68f,k*.926f,1.37f,.038f,.061f,.146f,red);
 }
 // Hinge about the bed sill. The light bar and release move with the gate.
 float ca=cos1(lid*1.571f),sa=sin1(lid*1.571f);
 V back=f*ca+u*sa,rise=u*ca-f*sa,hinge=at(-2.66f,0,1.034f);
 block(hinge+rise*.265f,back*.042f,r*.85f,rise*.267f,enamel);
 block(hinge+rise*.488f-back*.054f,back*.022f,r*.85f,rise*.063f,rubber);
 block(hinge+rise*.488f-back*.082f,back*.012f,r*.83f,rise*.031f,red);
 block(hinge+rise*.38f-back*.061f,back*.018f,r*.22f,rise*.013f,steel);
 box(-2.68f,0,.827f,.085f,1.01f,.128f,rubber);
 box(-2.77f,0,.87f,.02f,.196f,.064f,steel);
 box(-2.799f,0,.878f,.01f,.151f,.042f,trim);
 box(2.68f,0,1.167f,.033f,.99f,.24f,enamel);
 box(2.72f,0,1.37f,.034f,.994f,.039f,rgb(0xe3ffff));
 box(2.69f,0,.82f,.086f,.995f,.128f,rubber);
 deck(1.56f,1.653f,.974f,2.716f,1.411f,.99f,trim);
 // The cargo cover is ribbed across its width.
 if(lid<.998f)deck(-2.694f+1.654f*lid,1.584f+.402f*lid,1.f-.128f*lid,-1.04f,1.986f,.872f,basalt);
 box(-1.052f,0,1.73f,.018f,.83f,.226f,glass);
 box(-1.079f,0,1.919f,.012f,.49f,.017f,red);
 for(int i=0;i<12;i++){
  float t=lid+(1-lid)*(i+.5f)/12;if(lid>.97f)break;
  box(-2.694f+1.654f*t,0,1.587f+.402f*t,.009f,.91f-.08f*t,.008f,steel);
 }
 if(pilot[4]){
  deck(-1.04f,1.985f,.872f,.27f,2.308f,.77f,glass);
  deck(.27f,2.308f,.77f,1.56f,1.653f,.974f,rgb(0x244256));
 }
 }
 if(!pilot[4]){
  // Low dash, yoke and a speed strip below the line of sight.
  box(.805f,0,1.455f,.48f,.929f,.105f,basalt);
  box(.77f,0,1.575f,.036f,.82f,.014f,steel);
  box(.77f,-.28f,1.59f,.029f,.26f,.011f,rgb(0x57f5dc));
  box(.72f,.388f,1.63f,.025f,.148f,.097f,rubber);
  box(.691f,.388f,1.63f,.01f,.133f,.08f,glass);
  float speed=mn(1.f,pilot[14]/90);
  box(.676f,.257f+.13f*speed,1.625f,.01f,.13f*speed+.001f,.012f,gold);
  float turn=pilot[8]*1.8f;
  V span=r*cos1(turn)-u*sin1(turn),lift=u*cos1(turn)+r*sin1(turn);
  V pivot=at(.51f,0,1.638f);
  block(pivot,f*.044f,span*.116f,lift*.048f,rubber);
  block(pivot-f*.045f,f*.01f,span*.073f,lift*.009f,trim);
  for(int k=-1;k<=1;k+=2){
   pipe(pivot,pivot+span*(.19f*k),.022f,steel);
   pipe(pivot+span*(.19f*k)-lift*.084f,pivot+span*(.19f*k)+lift*.094f,.026f,rubber);
  }
 }
 if(!sport&&!tractor)for(int k=-1;k<=1;k+=2){
  V side=r*k;
  auto edge=[&](float x,float z){return at(x,k*(1.014f-.31f*(z-1.52f)),z);};
  auto rail=[&](V a,V b,float w,V c){
   block((a+b)*.5f,(b-a)*.5f,side*w,norm(cross(b-a,side))*w,c);
  };
  panel(at(-2.7f,k,.88f),at(-2.7f,k,1.579f),at(2.71f,k,1.405f),at(2.71f,k,.88f),side,enamel);
  panel(at(-.94f,k*1.004f,.88f),at(-.94f,k*1.004f,1.528f),at(.93f,k*1.004f,1.467f),at(.93f,k*1.004f,.88f),side,trim);
  // Join the sail to the window sill, so the body cannot pierce the glass.
  panel(at(-2.7f,k,1.57f),edge(-1.04f,1.99f),edge(-1.04f,1.587f),at(-1.04f,k,1.51f),side,enamel);
  panel(at(-1.04f,k,1.51f),edge(-1.04f,1.587f),edge(1.56f,1.65f),at(1.56f,k,1.43f),side,enamel);
  panel(at(1.56f,k,1.43f),edge(1.56f,1.65f),at(2.71f,k,1.41f),at(2.71f,k,1.4f),side,enamel);
  if(pilot[4]){
   panel(edge(-1.04f,1.99f),edge(.27f,2.308f),edge(1.56f,1.65f),edge(-1.04f,1.587f),side,glass);
   rail(edge(-2.69f,1.58f),edge(.27f,2.308f),.043f,trim);
   rail(edge(.27f,2.308f),edge(1.56f,1.651f),.04f,trim);
   rail(edge(-1.04f,1.59f),edge(-1.04f,1.99f),.045f,basalt);
   rail(edge(.04f,1.6f),edge(.04f,2.243f),.032f,rubber);
   rail(edge(-1.04f,1.584f),edge(1.56f,1.65f),.025f,rubber);
   box(1.01f,k*1.117f,1.688f,.102f,.166f,.063f,basalt);
   box(.902f,k*1.119f,1.69f,.009f,.129f,.042f,rgb(0x9fbcca));
   box(1.01f,k*1.286f,1.69f,.069f,.008f,.011f,gold);
   for(int j=-1;j<=1;j+=2){
    box(.16f+j*.49f,k*1.012f,1.419f,.09f,.012f,.014f,steel);
    box(2.691f,k*.97f,1.1f,.041f,.044f,.029f,rgb(0xe5faff));
   }
  }
  box(0,k*1.012f,.825f,1.02f,.066f,.08f,rubber);
  box(.04f,k*1.007f,1.22f,.009f,.011f,.344f,steel);
  for(float a=-1;a<=1;a+=2){
   float x=a*1.75f;
   box(x,k*1.06f,1.309f,.411f,.215f,.06f,rubber);
   for(int j=-1;j<=1;j+=2)
    rail(at(x+j*.4f,k*1.19f,1.292f),at(x+j*.75f,k*1.19f,.846f),.073f,rubber);
  }
 }
 for(int j=0;j<4;j++){
  float k=j%2?1:-1,a=j<2?1:-1;
  // Independent struts travel along the chassis normal. The legacy
  // grapple rig uses vertical chart-space arms and upright tyres.
  bool sprung=pilot[17]!=0;
  V axle=sprung?at(a*1.75f,k*1.128f,.518f+pilot[18+j]):
   origin+f0*(a*1.75f)+r0*(k*1.128f)+up*pilot[10+j];
  float steer=j<2?pilot[8]:0;
  V right=sprung?r:r0,along=sprung?f:f0,vertical=sprung?u:up;
  V side=right*cos1(steer)-along*sin1(steer),d=along*cos1(steer)+right*sin1(steer);
  float extra=tractor&&j>=2?.196f:0;
  axle=axle+vertical*extra;
  V end=axle+side*(k*.203f);
  V top=at(a*1.75f,k*.79f,1.25f),hub=axle-side*(k*.14f);
  for(int t=-1;t<=1;t+=2)pipe(at(a*1.75f+t*.29f,k*.45f,.54f),hub,.043f,steel);
  pipe(hub,top,.044f,trim);
  for(int i=0;i<5;i++)pipe(mix(top,hub,.09f+i*.14f),mix(top,hub,.16f+i*.14f),.079f,gold);

  rod(axle-side*(k*.19f),end,.49f+extra,.49f+extra,rubber,20,true);
  rod(axle-side*(k*.19f),axle-side*(k*.2f),.49f+extra,0,basalt,20,true);
  rod(end,end+side*(k*.017f),.49f+extra,.266f,rubber,20,true);
  rod(end+side*(k*.017f),end+side*(k*.023f),.266f,0,steel,16,true);
  rod(end+side*(k*.03f),end+side*(k*.09f),.117f,0,gold,10,true);
  for(int i=0;i<16;i++){
   float angle=pilot[9]+i*TAU/16;
   V out=vertical*cos1(angle)+d*sin1(angle),tangent=d*cos1(angle)-vertical*sin1(angle);
   block(axle+out*(.489f+extra),out*.029f,side*.209f,tangent*.059f,basalt);
   if(i%2==0)block(end+out*.178f+side*(k*.028f),out*.068f,side*.018f,tangent*.027f,trim);
  }
 }
}
