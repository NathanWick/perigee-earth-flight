// One expedition pilot. All poses, foot contacts and exhaust particles are
// sampled from film time, including when the player seeks back into a shot.
namespace cinerescue {
constexpr V vertical={0,0,1};
bool onFoot;
V helmet;

struct Flight {
 V p,r,f,u,exhaust;
 float heading,height,tilt,burn;
 Flight(float t){
  p={params[24],params[25],params[26]};
  heading=params[27];height=params[30];
  float pitch=params[28],bank=params[29];
  V side=norm({cos1(heading),-sin1(heading),0});
  f=norm(cross(vertical,side)*cos1(pitch)+vertical*sin1(pitch));
  r=norm(side*cos1(bank)-cross(side,f)*sin1(bank));
  u=cross(r,f);
  float brake=sm(39,40.97f,t);
  tilt=brake*(PI*.5f-pitch+.29f*sm(41.86f,40.83f,t));
  exhaust=norm(f*(-cos1(tilt))-u*sin1(tilt));
  burn=(.28f+.46f*sm(25.9f,26.72f,t)+.19f*brake-.24f*sm(41.18f,42.8f,t))*sm(43.32f,42.97f,t);
 }
 V point(float x,float y,float z)const{return p+r*x+f*y+u*z;}
 V outlet(int k)const{return point(k*1.77f,-4,.11f)+exhaust*1.19f;}
 void draw(float t)const{
  // Keep the outriggers stowed through the low river run. At 8 m all
  // jacks are fully extended but have yet to sample the game terrain.
  // On the flat crater bed this seats them at p.z - landing::deployed.
  float gear=mx(height,mix(86,8,sm(38.46f,41.78f,t)));
  if(t<43){
   float old[12],mode=params[20],clearance=params[22];
   memcpy(old,params+100,sizeof old);
   V pose[]={projectRay(p-eye),projectRay(r),projectRay(f),projectRay(u)};
   memcpy(params+100,pose,sizeof pose);
   params[20]=1;params[22]=gear;
   vectorDrive(tilt,burn);
   spaceship(p.x,p.y,p.z,heading,true,true);
   memcpy(params+100,old,sizeof old);
   params[20]=mode;params[22]=clearance;
  }else{
   // Parked mode operates the production cockpit hinge and the cutaway
   // through the multiple layers of the hull.
   float dx=params[17],dy=params[18],canopy=grove::pilot[16];
   params[17]=p.x-X;params[18]=p.y-Y;
   grove::pilot[16]=sm(43,43.79f,t);
   spaceship(p.x,p.y,p.z,heading,false,false,gear);
   params[17]=dx;params[18]=dy;grove::pilot[16]=canopy;
  }
 }
};

void streak(V a,V b,float width,V color){
 V w=norm(cross(b-a,eye-a))*width;
 face(a-w,a+w,b,pack(color));
}
void jet(const Flight& craft,int k,float t){
 if(craft.burn<=0)return;
 V start=craft.outlet(k),axis=craft.exhaust,r=craft.r,u=cross(axis,r);
 float heat=craft.burn*(1+.038f*sin1(31*t+3*k)+.052f*sin1(17*t+k));
 float length=.33f+6.41f*heat;
 if(t>=40&&axis.z<-.42f){
  V landing=start+axis*length;
  length=mn(length,mx(.045f,(start.z-cineFloor(landing.x,landing.y))/-axis.z));
 }
 // The nozzle's white throat narrows through a train of blue shock cells.
 const float widths[]={.335f,.316f,.207f,.233f,.131f,.144f,0};
 const float lengths[]={-.004f,.113f,.269f,.384f,.585f,.704f,1};
 const V colors[]={rgb(0xf6ffff),rgb(0xc8ffff),rgb(0x87faff),rgb(0x5edeff),
                   rgb(0x60c6ff),rgb(0x4ea9ff)};
 V prev[7];
 for(int i=0;i<=14;i++){
  float a=i*TAU/14;
  V dir=r*cos1(a)+u*sin1(a);
  float edge=sat(dot(dir,norm(eye-start)));
  V last;
  for(int j=0;j<=6;j++){
   V p=start+axis*(length*lengths[j])+dir*(widths[j]*sm(0,.2f,heat));
   if(i&&j){
    V col=mix(colors[j-1],rgb(0xeaffff),edge*.54f);
    face(prev[j-1],last,p,pack(col));if(j<6)face(p,prev[j],prev[j-1],pack(col));
   }
   if(j)prev[j-1]=last;
   last=p;
  }
  prev[6]=last;
 }
 for(int j=0;j<27;j++){
  U id=seed(j,k*391);
  float a=rand1(id)*TAU,age=rand1(id+1)+t*(1.18f+rand1(id+2));
  age-=fl(age);
  V dir=r*cos1(a)+u*sin1(a);
  V p=start+dir*(.292f+age*(.11f+.21f*rand1(id+3)))+axis*(length*age);
  streak(p,p+axis*(length*mn(1-age,.09f+.22f*rand1(id+4))),(.004f+.014f*(1-age))*heat,
         mix(rgb(0xa7f8ff),rgb(0x509bff),age));
 }
 // Condensation streams from both wing tips during the atmospheric run.
 float vortex=sm(26.3f,27.7f,t)*sm(39.84f,38.13f,t);
 if(vortex>0){
  V tip=craft.point(6.94f*k,-3.66f,.14f);
  for(int j=0;j<4;j++){
   V a=tip;
   for(int i=1;i<=9;i++){
    float s=i/9.f,angle=s*4.5f-4*t+1.57f*j;
    V b=tip-craft.f*(s*vortex*(8+j))+
      (r*cos1(angle)+u*sin1(angle))*(s*vortex*.16f);
    streak(a,b,.021f*(1-s*.94f)*vortex,rgb(0xc6efff));a=b;
   }
  }
 }
}

V floorPoint(V p,float rise=0){return {p.x,p.y,cineFloor(p.x,p.y)+rise};}
void shadow(V p,V x,V y,V color){
 V ctr=floorPoint(p,.019f),prev=floorPoint(p+x,.018f);
 for(int j=1;j<=22;j++){
  V end=floorPoint(p+x*cos1(TAU*j/22)+y*sin1(TAU*j/22),.018f);
  face(ctr,prev,end,pack(color));prev=end;
 }
}
void touchdown(const Flight& craft,float t){
 if(t<40.4f||craft.height>17)return;
 float down=sm(17,1,craft.height);
 V center=floorPoint(craft.p);
 shadow(center,craft.r*(3.69f+down*.88f),craft.f*3.9f,mix(rgb(0x59413b),rgb(0x251e27),down));
 for(int k=-1;k<=1;k+=2){
  shadow(craft.point(2.9f*k,-2.2f,0),craft.r*.68f,craft.f*.91f,rgb(0x191721));
  if(t>=45.15f)continue;
  V mouth=craft.outlet(k);
  V source=floorPoint(mouth+craft.exhaust*mx(0,mouth.z-center.z));
  // Hot grit skips across the floor in fast radial bands. Slower flakes
  // follow ballistic arcs through the dust after the engines cut out.
  for(int j=0;j<193;j++){
   U id=seed(k*71,j);float size=rand1(id),angle=TAU*rand1(id+1);
   float duration=.64f+1.12f*rand1(id+2),age=(t-41)/duration+rand1(id+3);
   age-=fl(age);
   float birth=t-age*duration;
   float strength=down*sm(40.8f,41.86f,birth)*sm(43.3f,43.08f,birth);
   if(!strength)continue;
   V dir={cos1(angle),sin1(angle),0};
   float travel=.16f+age*(2-age)*(2.62f+9.3f*rand1(id+4));
   float lift=age*(1-age)*(.19f+3.53f*sq(rand1(id+5)));
   V p=floorPoint(source+dir*travel,.048f+lift);
   V color=mix(rgb(0xffb047),rgb(0x91675b),sm(.07f,.73f,age));
   if(j%6)color=mix(rgb(0x604043),rgb(0xeaba89),size);
   float width=(.009f+.039f*size)*strength*(1-age);
   streak(p,p+dir*width*(j%6?3:8)+vertical*(width*(2-4*age)),width,color);
  }
  if(t<43)continue;
  for(int j=0;j<65;j++){
   U id=seed(k*6,j);
   float age=(t-43-rand1(id)*.75f)/(1.14f+.23f*rand1(id+1));
   if(age<=0||age>=1)continue;
   // A short purge from each engine cowling after shutdown.
   float a=rand1(id+2)*TAU;
   V dir={cos1(a),sin1(a),0};
   V p=craft.point(k*1.77f,-1.76f,1.04f)+dir*(.1f+age*.74f);
   p=p+vertical*(age*(.47f+rand1(id+3)))-craft.f*(age*age*1.7f);
   float size=.013f+.075f*age*(1-age);
   streak(p,p+vertical*(.21f*(1-age))-craft.f*(.24f*age),size*(1-age),mix(rgb(0xe8f9f5),rgb(0xbabdc1),age));
  }
 }
}

V hinge(V a,V b,V pole,float length){
 V axis=norm(b-a);
 return mix(a,b,.5f)+norm(pole-axis*dot(axis,pole))*root(mx(.00025f,sq(length)-.25f*dot(b-a,b-a)));
}
void boot(V hip,V ankle,V outward,V ahead,V top,V pole,grove::Livery kit){
 V knee=hinge(hip,ankle,pole,.414f);
 V dark=rgb(kit.sole),cloth=rgb(kit.cloth),shell=rgb(kit.shell),trim=rgb(kit.trim);
 rod(hip,knee,.12f,.088f,cloth,9);
 rod(mix(hip,knee,.28f),mix(hip,knee,.49f),.119f,.107f,dark,10);
 rod(mix(hip,knee,.4f),mix(hip,knee,.45f),.121f,.116f,trim,9);
 oval(knee,{.107f,.097f,.106f},dark,9);
 V pad=knee+norm(pole)*.08f;
 rod(knee,pad,.114f,.092f,shell,8);
 grove::plate(pad,outward*.092f,top*.09f,norm(pole)*.033f,shell);
 grove::plate(pad+norm(pole)*.034f,outward*.055f,top*.015f,norm(pole)*.004f,dark);
 rod(knee,ankle,.093f,.069f,cloth,9);
 rod(mix(knee,ankle,.17f),mix(knee,ankle,.64f),.103f,.089f,shell,9);
 rod(ankle,ankle+norm(knee-ankle)*.17f,.09f,.085f,dark,9);
 rod(ankle-ahead*.054f,ankle+ahead*.145f,.099f,.08f,dark,8);
 grove::plate(ankle+ahead*.132f,outward*.088f,top*.075f,ahead*.061f,dark);
 grove::plate(ankle+ahead*.166f+top*.037f,outward*.073f,top*.032f,ahead*.029f,shell);
 grove::plate(ankle+ahead*.056f-top*.072f,outward*.094f,ahead*.157f,top*(-.031f),dark);
 grove::plate(ankle+ahead*.076f+top*.042f,outward*.071f,ahead*.086f,top*.022f,shell);
}
void glove(V shoulder,V hand,V bend,V side,V ahead,grove::Livery kit){
 V elbow=hinge(shoulder,hand,bend,.31f),reach=norm(hand-elbow);
 rod(shoulder,elbow,.098f,.077f,rgb(kit.cloth),9);
 oval(elbow,{.083f,.081f,.084f},rgb(kit.sole),8);
 rod(elbow,hand,.079f,.062f,rgb(kit.shell),9);
 grove::cuff(elbow,hand,kit);
 oval(hand,{.079f,.069f,.086f},rgb(kit.sole),9);
 V row=norm(cross(side,reach));
 for(int i=-2;i<=1;i++){
  V a=hand+row*((i+.5f)*.031f)+reach*.053f;
  rod(a,a+reach*(.055f-.004f*ab(i))-side*.023f,.018f,.013f,rgb(kit.shell),6);
 }
 rod(hand+ahead*.047f,hand+ahead*.083f+reach*.053f,.03f,.021f,rgb(kit.trim),7);
}

// The end of the telescoping stair lands on the crater itself. The same
// tread centres drive the mesh, the foot solver and the end of the walk.
struct Ramp {
 V top,bottom,ahead,across;
 static constexpr int steps=10;
 Ramp(const Flight& craft){
  top=craft.point(-1.55f,2.4f,.41f);
  bottom=floorPoint(craft.point(-4.90f,4.75f,0));
  V span=bottom-top;
  ahead=norm({span.x,span.y,0});across=cross(ahead,vertical);
 }
 V tread(int i)const{
  if(i<0)return top-ahead*.36f+vertical*.245f;
  if(i<=steps)return mix(top,bottom,i/float(steps));
  float dist=(i-steps)*.605f;
  if(i==steps+6)dist=3.455f;
  return floorPoint(bottom+ahead*dist);
 }
 void unfold(float t)const{
  float extend=sm(43,44.12f,t),lower=sm(43.16f,44.25f,t);
  if(!extend)return;
  V end=mix(top,bottom,extend);
  end.z=mix(top.z,end.z,lower);
  V dark=rgb(0x192936),alloy=rgb(0xaac4d1),paint=rgb(0xf46b1d);
  V width=across*.65f,depth=ahead*(.20f*extend);
  V hinge=top-vertical*.20f;
  surface(hinge-width,hinge+width,end+width,dark);
  surface(hinge-width,end+width,end-width,dark);
  for(int i=0;i<steps;i++){
   V tread=mix(top,end,float(i)/steps);
   V edge=tread+depth,lip=edge-vertical*.103f;
   V c=i%3?alloy:paint;
   surface(tread-depth-width,tread-depth+width,edge+width,dark);
   surface(tread-depth-width,edge+width,edge-width,dark);
   surface(edge-width,edge+width,lip+width,c);
   surface(edge-width,lip+width,lip-width,c);
   for(int k=-1;k<=1;k+=2){
    V rail=width*k;
    V p=tread+rail;
    rod(p-depth,p+depth,.058f,.058f,alloy,6);
    if(i%3==0){
     V a=p-vertical*.16f,b=p+vertical*.105f;
     rod(a,b,.077f,.063f,paint,8);
     rod(b,b+vertical*.032f,.062f,0,rgb(0x7cfdff),8);
    }
   }
   rod(edge-width,edge+width,.019f,.019f,alloy,6);
  }
  for(int k=-1;k<=1;k+=2){
   V offset=width*k;
   V a=top+offset-vertical*.179f,b=end+offset;
   rod(a,b,.128f,.076f,dark,8);
   rod(a,mix(a,b,.38f),.136f,.125f,paint,8);
   rod(mix(a,b,.40f),mix(a,b,.7f),.115f,.103f,alloy,8);
   rod(b,b+vertical*.109f,.16f,.112f,dark,9);
  }
 }
};

void suit(const Flight& craft,const Ramp& ramp,float t){
 constexpr auto kit=grove::expedition[8];
 V forward=ramp.ahead,side=ramp.across;
 float climb=sm(43.38f,44.25f,t),pose=sm(48.37f,49.18f,t);
 // Footfalls are 245 ms apart on the stairs, 350 ms on the ground.
 // At any phase the support boot stays fixed on its contact point.
 float step=10*sat((t-44.25f)/2.45f)+6*sat((t-46.7f)/2.1f);
 int n=mn(15,fl(step));
 float phase=step-n,swing=sm(.035f,.959f,phase);
 float motion=sm(44,44.45f,t)*sm(48.88f,48.34f,t);
 float run=sm(47.05f,46.72f,t);
 float stride=cos1(PI*step)*motion;
 V previous=ramp.tread(n-1),stance=ramp.tread(n),next=ramp.tread(n+1);
 V base=mix(mix(previous,stance,.5f),mix(stance,next,.5f),phase);
 float lift=sin1(PI*phase);
 float brace=sm(43.42f,43.69f,t)*sm(44.25f,43.93f,t);
 V seat=craft.point(0,.76f,.123f);
 float reach=sm(43.57f,44.25f,t);
 float bob=.046f*motion*lift-.071f*sm(44.46f,44.26f,t);
 V hip=base+vertical*(.85f-.13f*run+bob+.031f*pose)+side*(.027f*stride);
 hip=mix(seat,hip,reach)+vertical*(.79f*brace);
 float turn=.097f*stride-.24f*pose+.96f*(1-climb);
 float lean=.15f*motion+.29f*brace+.038f*(1-pose)-.063f*pose+.009f*sin1(3*t);
 V heading=forward*cos1(turn)+side*sin1(turn);
 V r=cross(heading,vertical),u=norm(vertical*cos1(lean)+heading*sin1(lean)),f=cross(u,r);
 axisX=f;axisY=r;axisZ=u;
 V head=hip+u*(.82f+.009f*sin1(t*3.2f));
 float survey=sm(47.6f,49.05f,t)-sm(49.04f,50.28f,t);
 float yaw=-.185f*sm(47.98f,47.06f,t)+.82f*survey-.28f*sm(49.04f,50,t);
 V gaze=norm(f*cos1(yaw)+r*sin1(yaw)+u*(.07f*pose-.127f*run));
 helmet=head-u*.05f;
 V dark=rgb(kit.sole),shell=rgb(kit.shell);
 oval(hip,{.161f,.237f,.128f},rgb(kit.cloth),10);
 rod(hip,head-u*.256f,.214f,.264f,rgb(kit.cloth),11);
 rod(hip,hip+u*.11f,.226f,.22f,dark,10);
 rod(head-u*.33f-r*.294f,head-u*.33f+r*.294f,.12f,.12f,shell,10);
 V back=head-f*.225f;
 rod(back-u*.64f,back-u*.25f,.156f,.17f,dark,9);
 grove::flightKit(kit,head,hip,f,r,u,back,gaze);
 // Reflect the fire line along the lower curve of the polarised visor.
 V cheek=norm(cross(gaze,u));
 for(int i=-6;i<5;i++){
  auto reflection=[&](int j,float z){
   float a=j*.181f;
   return helmet+gaze*(.082f+.164f*cos1(a))+cheek*(.176f*sin1(a))+u*z;
  };
  V a=reflection(i,-.072f),b=reflection(i+1,-.072f);
  float glow=sm(-6,-3,i)*sm(4,-2,i);
  V c=reflection(i+1,-.066f+glow*(.01f+.017f*rand1(i)));
  face(a,b,c,pack(mix(rgb(0x695267),rgb(0xff9453),glow)));
  face(a,c,reflection(i,-.066f),pack(mix(rgb(0x73565b),rgb(0xcf6738),glow)));
 }
 for(int k=-1;k<=1;k+=2){
  V outside=r*k,shoulder=head-u*.33f+outside*.286f;
  bool support=k==(n%2?-1:1);
  V foot=support?stance:mix(previous,next,swing);
  float raise=support?0:lift*(.148f+.179f*run);
  float spread=.138f+.104f*sm(k<0?14:15,k<0?15:16,step);
  foot=foot+side*(k*spread);
  if(support?n>=10:n>10)foot.z=cineFloor(foot.x,foot.y);
  V ankle=foot+vertical*(raise+.106f);
  V seated=craft.point(k*.143f,1.24f,-.289f);
  float vault=sm(43.4f,k>0?44.25f:44.19f,t);
  ankle=mix(seated,ankle,reach)+vertical*(.965f*sin1(PI*vault));
  V ahead=norm(mix(craft.f,forward+side*(.213f*k*pose),climb));
  boot(hip+outside*.128f,ankle,side*k,ahead,vertical,ahead+outside*.155f,kit);
  if(n>=10&&t>=46.7f&&raise<.044f)
   shadow(foot+ahead*.047f,ahead*.238f,side*.142f,rgb(0x271e24));
  V hand=shoulder+f*(.124f-.297f*stride*k)+outside*(.067f+.087f*motion)-vertical*(.535f-.124f*motion);
  hand=mix(shoulder+craft.f*.34f-vertical*.18f,hand,climb);
  V bend=outside*.42f-f;
  if(k>0){
   hand=mix(hand,hip+outside*.32f+u*.13f+f*.103f,pose);
   bend=bend+outside*(2.2f*pose);
  }else hand=hand+outside*(pose*.032f)-f*(.084f*pose);
  V reachHand=hand-shoulder;
  if(dot(reachHand,reachHand)>sq(.614f))hand=shoulder+norm(reachHand)*.614f;
  glove(shoulder,hand,bend,outside,f,kit);
 }
}

void draw(float t){
 onFoot=false;helmet={};
 if(t<23)return;
 V tile=modelTile,tail=modelTail;
 modelTile=modelTail={};
 Flight craft(t);
 fade=0;
 touchdown(craft,t);
 craft.draw(t);
 fade=0;
 for(int k=-1;k<=1;k+=2)jet(craft,k,t);
 if(t>43){
  Ramp ramp(craft);
  ramp.unfold(t);
  int start=count;
  suit(craft,ramp,t);
  onFoot=count>start;
 }
 modelTile=tile;modelTail=tail;
}
}
