// Seabed dressing in the same chart as bathymetry. Keep coordinates as
// doubles until subtraction of the eye origin, including at the reef.
namespace abyss {
V color(double x,double y,float z,float slope){
 float d=-z,reef=d<110?ocean::habitat(x,y,d):0,heat=d>45?ocean::vent(x,y):0;
 float grain=.5f+ocean::detail(x,y,3.6),vein=.5f+ocean::detail(x,y,27);
 float rock=sm(.28f,.85f,slope+vein*.41f+.24f*grain);
 V sand=mix(rgb(0xe6d6aa),rgb(0x798da2),sm(22,220,d));
 V stones=mix(rgb(0x685855),rgb(0x405572),sm(20,470,d));
 V chalk=mix(rgb(0xbed49c),rgb(0x4b9385),sm(.27f,.73f,grain));
 V shade=mix(mix(sand,stones,rock),chalk,reef*.81f);
 if(heat>0)shade=mix(shade,mix(rgb(0x363047),rgb(0x874934),sm(.42f,.78f,vein)),heat);
 return shade*(.76f+.31f*grain+.22f*vein);
}
// A local world-aligned frame, with optional spin about the vertical axis.
void anchor(double x,double y,float z,float a,float d){
 origin={float(x-double(X)),float(y-double(Y)),z};
 axisX={cos1(a),sin1(a),0};axisY={-axisX.y,axisX.x,0};axisZ={0,0,1};
 fade=fog(d);
}
void quad(V a,V b,V c,V d,V color){
 surface(a,b,c,color);surface(c,d,a,color);
}
void box(V p,float l,float w,float h,V color){
 V u=axisX*(l*.5f),v=axisY*(w*.5f),z=axisZ*(h*.5f);
 V a=p-u-v,b=p+u-v,c=p+u+v,d=p-u+v;
 quad(a+z,b+z,c+z,d+z,color);
 quad(a-z,b-z,b+z,a+z,color);
 quad(b-z,c-z,c+z,b+z,color);
 quad(c-z,d-z,d+z,c+z,color);
 quad(d-z,a-z,a+z,d+z,color);
 quad(a-z,d-z,c-z,b-z,color*.78f);
}
struct Wreck {
 bool liner;
 double x,y;
 float a,z,len,beam,deck;
 Wreck(int index):liner(index==2){
  auto &q=ocean::sites[index];
  // Leave the surveyed approach clear. At its stated bearing the
  // submarine faces the broadside, the bow off the starboard beam.
  float approach=44.f;
  a=-q.yaw;
  x=q.x+approach*sin1(q.yaw);y=q.y+approach*cos1(q.yaw);
  z=q.z;
  len=liner?71.f:125.5f;
  beam=liner?14.1f:18.f;
  deck=liner?11.7f:12.f;
 }
 float halfWidth(float x)const{
  float stern=liner?1.f:.27f+.73f*sm(-1,-.41f,x/len);
  float bow=1-sat((x/len-.43f)/.57f);
  return beam*mn(stern,.027f+.973f*bow*(1.72f-.72f*bow));
 }
 float top(float x)const{
  return deck+(liner?2.96f*sm(.39f,.47f,x/len):1.89f*sm(.31f,1,x/len));
 }
 // Bridges and deckhouses are shared between the mesh and the collision
 // profile. Narrow rails and rigging have no extra invisible volume.
 struct House {float x,y,z,l,w,h;};
 House house(int i)const{
  if(liner){
   constexpr House q[]={
    {-33,0,13.42f,70,26.3f,3.44f},{-34,0,16.82f,66,24.4f,3.36f},
    {-30,0,20,57,21.5f,3},{-14,0,22.71f,18,17.5f,2.42f},
    {-46,0,22.84f,21,14,2.68f}
   };
   return q[i];
  }
  constexpr House q[]={
   {-1,0,14.37f,97,25,4.74f},{7,0,18.41f,59,19,3.34f},
   {23,0,21.47f,22,15,2.78f},{26,0,24.18f,12,12,2.64f},
   {-27,0,17.93f,16,15,2.38f}
  };
  return q[i];
 }
 bool hit(double px,double py,float pz,float r)const{
  float dx=float(px-x),dy=float(py-y),h=pz-z;
  if(h< -2-r||h>33+r||ab(dx)>138+r||ab(dy)>138+r)return false;
  float u=dx*cos1(a)+dy*sin1(a),v=ab(dy*cos1(a)-dx*sin1(a));
  if(ab(u)>len+r||v>beam+r)return false;
  if(h<top(u)+r&&v<halfWidth(u)+r)return true;
  if(!liner&&sq(u-26)+sq(v)<sq(3.8f+r)&&h<32.2f+r)return true;
  if(!liner&&sq(ab(u)-61)+sq(v)<sq(6.3f+r)&&h<top(u)+2.4f+r)return true;
  if(!liner&&sq(ab(u)-80)+sq(v)<sq(6.3f+r)&&h<top(u)+2.4f+r)return true;
  for(int i=0;i<5;i++){
   auto b=house(i);
   if(ab(u-b.x)<b.l*.5f+r&&v<b.w*.5f+r&&h<b.z+b.h*.5f+r)return true;
  }
  return false;
 }
 void draw()const{
  float dx=float(x-X),dy=float(y-Y);
  float distance=root(sq(dx)+sq(dy)+sq(z-Z));
  if(distance>len+390||!visibleCam(projectRay({dx*chartEast,dy,z+9-Z}),len+14))return;
  anchor(x,y,z,a,distance);
  V steel=rgb(0x4b4c4c),rust=rgb(0xa65332),oxide=rgb(0xe09157),ink=rgb(0x1b2932);
  V plating=liner?rgb(0x56362c):rgb(0x516265),deckColor=liner?rgb(0xaf7c58):rgb(0x81745e);
  V railing=liner?rgb(0xc9844a):rgb(0x7e6045);
  int strips=liner?52:74;
  for(int n=0;n<strips;n++){
   float u=len*(2.f*n/strips-1),v=len*(2.f*(n+1)/strips-1);
   float left=halfWidth(u),right=halfWidth(v),h=top(u),g=top(v);
   V color=mix(plating,rust,rand1(n+83)*.49f);
   for(int j=-1;j<=1;j+=2){
    V p=pos(u,j*left,h),q=pos(v,j*right,g);
    V l=pos(u,j*left*.94f,3.8f),r=pos(v,j*right*.94f,3.8f);
    quad(l,r,q,p,color);
    quad(l,r,pos(v,j*right*.69f,-2),pos(u,j*left*.69f,-2),mix(color,ink,.48f));
    quad(pos(u,0,h),p,q,pos(v,0,g),deckColor);
    bool intact=rand1(n+133)>(liner&&u<-34?.8f:.128f);
    if(distance<len+113){
     V stain=mix(p,q,.52f)-axisY*(j*.82f);
     V length=(q-p)*.41f;
     V inset=axisY*(j*(.52f+rand1(n+38)*1.38f));
     V offset=axisZ*.039f;
     quad(stain-length+offset,stain+length+offset,stain+length-inset+offset,stain-length-inset+offset,
          mix(deckColor,plating,.487f*rand1(n+23)));
    }
    if(!intact)continue;
    rod(p,p+axisZ*1.2f,.058f,.042f,railing,4);
    for(int i=1;i<=2;i++)rod(p+axisZ*(i*.56f),q+axisZ*(i*.56f),.059f,.055f,railing,4);
    if(distance>len+90)continue;
    for(int k=0;k<3;k++){
     V edge=mix(p,q,rand1(4*n+k))+axisY*(j*.043f);
     float drape=rand1(3*n+291+k);
     rod(edge+axisZ*.21f,edge-axisZ*(.45f+3.63f*drape),.11f+.109f*drape,.025f,rust,4);
    }
    if(liner&&v<len-2)for(int i=0;i<2;i++){
     V port=mix(mix(p,q,.55f),mix(l,r,.55f),.28f+.34f*i);
     rod(port-axisY*(j*.13f),port+axisY*(j*.15f),.27f,.27f,oxide,7);
     oval(port+axisY*(j*.15f),{.215f,.077f,.218f},ink,7);
    }
   }
  }
  for(int j=-1;j<=1;j+=2){
   float u=len*j,w=halfWidth(u),h=top(u);
   quad(pos(u,-w,h),pos(u,w,h),pos(u,.68f*w,-2),pos(u,-.68f*w,-2),plating);
  }
  for(int i=0;i<5;i++){
   auto b=house(i);
   box(pos(b.x,b.y,b.z),b.l,b.w,b.h,mix(steel,liner?oxide:rust,.43f));
   box(pos(b.x,b.y,b.z+b.h*.5f),b.l+.56f,b.w+.75f,.24f,deckColor);
   if(distance>len+136)continue;
   for(int j=-1;j<=1;j+=2){
    for(float u=-b.l*.5f+1.5f;u<b.l*.5f-1;u+=2.56f){
     V p=pos(u+b.x,j*(b.w*.5f+.04f),b.z+.21f);
     box(p,1.78f,.18f,liner?1.56f:.84f,ink);
     V q=p+axisX*1.03f+axisZ*(b.h*.49f-.21f);
     rod(q,q-axisZ*(.74f+rand1(U(180+u))*2.94f),.13f,.029f,rust,4);
    }
   }
   if(i>1)for(float v=-b.w*.5f+1.24f;v<b.w*.5f;v+=2.23f)
    box(pos(b.x+b.l*.5f+.026f,v,b.z+.25f),.14f,1.53f,.89f,ink);
  }
  if(liner){
   // The forward section of the ocean liner. Its mast lies across the
   // well deck. The funnels and after section are missing from the bow.
   V mast=pos(22,0,deck+.92f),top=pos(-18,1.4f,24.96f);
   rod(mast,top,1.16f,.49f,rust,12);
   rod(mix(mast,top,.34f),mix(mast,top,.36f),1.55f,1.51f,oxide,10);
   for(int j=-1;j<=1;j+=2){
    V hawse=pos(55,j*halfWidth(55),10);
    oval(hawse,{2.35f,1.16f,1.7f},ink,9);
    rod(hawse+axisZ*2.1f,hawse-axisZ*1.64f,.41f,.38f,rust,8);
    for(int s=-1;s<=1;s+=2)rod(hawse-axisZ*1.64f,hawse+axisX*(s*1.34f),.34f,.15f,oxide,7);
    for(int n=0;n<4;n++){
     float u=37+4.41f*n;
     V p=pos(u,j*(halfWidth(u)-2.31f),this->top(u));
     rod(p,p+axisZ*1.04f,.66f,.78f,rust,9);
     rod(p+axisZ*1.04f,p+axisZ*1.22f,.89f,.89f,ink,9);
    }
    for(int n=0;n<7;n++){
     V q=pos(-8-8.88f*n,j*9.8f,21.5f);
     rod(q,q+axisZ*2.96f,.22f,.18f,rust,6);
     rod(q+axisZ*2.96f,q+axisZ*3.4f+axisY*(j*1.53f),.21f,.14f,oxide,6);
    }
   }
   // Hold cover, air shafts, chain leads and anchors.
   for(int i=0;i<3;i++){
    float l=-23-i*18;
    box(pos(l,0,22.53f),8.8f,9.2f,1.7f,steel);
    for(int j=-1;j<=1;j+=2){
     V p=pos(l+3.8f,j*5.6f,21.4f);
     rod(p,p+axisZ*2.6f,1.08f,1.08f,rust,9);
     rod(p+axisZ*2.6f,p+axisZ*2.71f,1.14f,1.14f,ink,9);
    }
   }
   for(int j=-1;j<=1;j+=2){
    V hawse=pos(55,j*(halfWidth(55)+1.16f),10);
    V crown=hawse-axisZ*1.6f;
    rod(hawse+axisZ*2,crown,.31f,.41f,oxide,8);
    for(int a=-1;a<=1;a+=2){
     V bill=crown+axisX*(1.43f*a)+axisZ*.9f;
     rod(crown,bill,.31f,.26f,oxide,7);
     rod(bill,bill+axisZ*.88f-axisX*(a*.45f),.45f,0,rust,6);
    }
    for(int a=0;a<2;a++){
     V p=pos(53-a*7,j*3,15.28f);
     rod(p,p+axisZ*1.22f,1.27f,1.17f,rust,10);
     rod(p+axisZ*1.16f,p+axisZ*1.52f,1.38f,1.38f,ink,10);
    }
    for(int l=0;l<25;l++){
     V p=pos(45+l*.77f,j*(2.19f+.4f*sin1(l*.6f)),14.92f);
     oval(p,{.55f,l%2?.17f:.31f,l%2?.27f:.16f},mix(ink,rust,rand1(l)),5);
    }
   }
   box(pos(61,0,15.23f),3.77f,4.13f,.81f,ink);
   box(pos(9,0,deck+.43f),7.1f,8.71f,.91f,steel);
   box(pos(30,0,deck+1.61f),5.78f,16,3.26f,rust);
   for(int i=0;i<90;i++){
    float u=-73-rand1(i)*37,v=rand1(i+370)*66-33;
    float h=.12f+rand1(i+491)*1.71f;
    box(pos(u,v,h*.33f),.62f+2.29f*rand1(i+2),.44f+h,h,i%3?rust:steel);
   }
   for(int i=0;i<42;i++){
    float h=4+rand1(i+413)*16;
    rod(pos(-70,rand1(i)*24-12,h),pos(-72-9.5f*rand1(i+21),rand1(i+313)*27-13,mx(0,h-8)),.24f,.08f,steel,4);
   }
  }else{
   V tower=pos(26,0,25.5f);
   box(tower,9.5f,16.7f,.78f,steel);
   rod(tower,tower+axisZ*4.38f,3.61f,2.42f,steel,14);
   rod(tower+axisZ*4.05f,tower+axisZ*4.7f,3.82f,3.82f,oxide,14);
   rod(tower+axisZ*4.72f,tower+axisZ*6.63f,2.66f,2.29f,steel,14);
   rod(tower+axisZ*5.9f-axisY*6,tower+axisZ*5.9f+axisY*6,.71f,.71f,steel,9);
   for(int i=0;i<4;i++){
    V p=pos(15-i*3.18f,0,20);
    rod(p,p+axisZ*4,.82f,.64f,steel,8);
    rod(p+axisZ*4,tower+axisZ*3.54f,.16f,.1f,rust,5);
   }
   // Battleship turret barbettes. The main guns separated as the ship
   // rolled on the descent, leaving four open, corroded circular wells.
   for(int j=-1;j<=1;j+=2){
    for(int i=0;i<2;i++){
     float u=j*(61+i*19),level=top(u);
     V p=pos(u,0,level);
     rod(p,p+axisZ*2.39f,6.19f,6.25f,steel,20);
     oval(p+axisZ*.03f,{6.18f,6.18f,.12f},ink,12);
     for(int k=0;k<20;k++){
      float a=k*TAU/20,b=(k+1)*TAU/20;
      V q=p+axisZ*2.39f;
      auto point=[&](float angle,float r){return q+axisX*(r*cos1(angle))+axisY*(r*sin1(angle));};
      quad(point(a,5.41f),point(a,6.28f),point(b,6.28f),point(b,5.41f),oxide);
     }
    }
    rod(pos(2,j*5.7f,20),pos(-66,j*9.8f,14),.73f,.29f,steel,8);
    for(int i=0;i<5;i++){
     V pad=pos(-38+i*19,j*14.6f,12.08f);
     rod(pad,pad+axisZ*1.23f,3.25f,3.11f,steel,10);
     oval(pad+axisZ*1.23f,{2.41f,2.41f,.41f},i%2?rust:ink,9);
    }
    for(int i=0;i<5;i++){
     V cap=pos(83+i*6,j*(halfWidth(83+i*6)-2.07f),this->top(83+i*6));
     rod(cap,cap+axisZ*.78f,.81f,.72f,rust,9);
     rod(cap+axisZ*.78f,cap+axisZ*.89f,.82f,.84f,steel,9);
    }
   }
  }
 }
};
// Submersibles sweep the solid bases of the same clusters we draw.
// Soft fronds, small branches, bubbles and sediment never block travel.
constexpr int spacing=5;
struct Colony {
 U id;
 double x,y;
 float chance;
 Colony(int i,int j){
  id=seed(i,j);
  x=(i+.1+rand1(id)*.8)*spacing;
  y=(j+.1+rand1(id+8)*.8)*spacing;
  chance=rand1(id+21);
 }
 bool coralHead(float bed)const{return bed> -95&&chance<ocean::habitat(x,y,-bed);}
 float scale(float bed)const{return mn(-.265f*bed,.94f+2.12f*rand1(id+53));}
 bool thermal(float bed)const{return bed<= -95&&chance>.963f&&ocean::vent(x,y)>.27f;}
 float chimney()const{return 3+3.3f*rand1(id+204);}
 float throat()const{return .49f+rand1(id+191)*.36f;}
 float rock()const{return .42f+1.74f*rand1(id+705);}
};
struct Vent {
 double x,y;
 float w,h;
 Vent(int n){
  auto &q=ocean::sites[4];
  float r=n?3+n*1.02f:0;
  x=q.x+14*sin1(q.yaw)+r*cos1(n*2.4f);
  y=q.y+14*cos1(q.yaw)+r*sin1(n*2.4f);
  w=n?1.06f:1.96f;
  h=n?3.14f+5.08f*rand1(n):10.4f;
 }
};
API(oceanStructure) int collision(double x,double y,float z,float radius){
 if(Wreck(2).hit(x,y,z,radius)||Wreck(3).hit(x,y,z,radius))return 1;
 if(ocean::radius(x,y,ocean::sites[4])<29+radius)for(int n=0;n<7;n++){
  Vent vent(n);
  if(sq(x-vent.x)+sq(y-vent.y)>sq(vent.w+radius))continue;
  float h=z-ocean::floor(vent.x,vent.y);
  if(h>=-radius&&h<=vent.h+radius)return 1;
 }
 if(z>ocean::floor(x,y)+radius+9)return 0;
 int a=__builtin_floor(x/spacing),b=__builtin_floor(y/spacing);
 for(int i=a-1;i<=a+1;i++)for(int j=b-1;j<=b+1;j++){
  Colony c(i,j);
  float d2=sq(x-c.x)+sq(y-c.y);
  if(d2>sq(3.2f+radius))continue;
  float base=ocean::floor(c.x,c.y),h=z-base;
  if(base> -1.2f||h< -radius)continue;
  if(c.coralHead(base)){
   float scale=c.scale(base);
   if(d2/sq(.78f*scale+radius)+sq(h/(.47f*scale+radius))<1)return 1;
  }else if(c.thermal(base)){
   if(h<c.chimney()+radius&&d2<sq(c.throat()+radius))return 1;
  }else if(c.chance>.63f){
   if(d2/sq(c.rock()+radius)+sq(h/(.69f*c.rock()+radius))<1)return 1;
  }
 }
 return 0;
}
// Branching coral, fluted barrel sponges, sea fans, plate corals and
// sea grass reuse the same light and view-dependent subdivision as fauna.
V radial(float angle,float radius,float height){
 return axisX*(cos1(angle)*radius)+axisY*(sin1(angle)*radius)+axisZ*height;
}
void coral(V p,U id,float h,bool near){
 constexpr U colors[]={0xec5554,0xffac45,0xbe70cf,0xe86797,0xf14f64,0x88b538,0x22d6ac,0xfa7040};
 V hue=rgb(colors[id%8]),cream=rgb(0xffeda4);
 int kind=hash(id)%5;
 if(!kind){
  // Staghorn. Each tine grows from a previous branch joint.
  int stems=near?6:4;
  for(int j=0;j<stems;j++){
   float a=TAU*j/stems,rise=.5f+.29f*rand1(id+j*23);
   V joint=p+radial(a,.2f,rise*.44f)*h;
   V fork=p+radial(a,.37f,rise*.82f)*h;
   rod(p,joint,h*.109f,h*.072f,hue,5);
   rod(joint,fork,h*.072f,h*.052f,hue,4);
   for(int s=near?-1:0;s<2;s++){
    V end=fork+radial(a+s*1.62f,.134f,.124f+rand1(id+5*j+3*s)*.214f)*h;
    rod(fork,end,h*.054f,h*.03f,mix(hue,cream,.3f),4);
    if(near)oval(end,{.041f*h,.041f*h,.054f*h},cream,4);
   }
  }
 }else if(kind==1){
  // Hollow tubes with a dark inner cavity and a fluted rim.
  int sides=near?9:6;
  for(int j=0;j<3;j++){
   float a=2.1f*j,r=h*(j?.119f:.143f);
   V b=p+radial(a,.165f*h,0),q=p+radial(a,.29f*h,h*(j?.53f+j*.116f:.937f));
   rod(b,q,r*.74f,r,hue,6);
   for(int i=0;i<sides;i++){
    float a=i*TAU/sides,b=(i+1)*TAU/sides;
    V from=radial(a,r,r*.14f*sin1(3*a)),to=radial(b,r,r*.14f*sin1(3*b));
    quad(q+from,q+to,q+to*.67f,q+from*.67f,mix(hue,cream,.65f));
    surface(q+from*.67f,q+to*.67f,q-axisZ*(.37f*r),hue*.33f);
   }
  }
 }else if(kind==2){
  // Fans branch in a single plane normal to the local current.
  int stems=near?10:6;
  V joint=p+axisZ*(.23f*h);
  rod(p,joint,h*.051f,h*.04f,hue,5);
  for(int j=0;j<stems;j++){
   float a=(2.f*j/(stems-1)-1)*1.23f;
   V dir=axisX*sin1(a)+axisZ*cos1(a);
   V tip=joint+dir*(h*(.67f+.13f*rand1(id+j)))+axisY*(.058f*h*sin1(a*5));
   rod(joint,tip,.029f*h,.012f*h,hue,4);
   if(near)for(int n=0;n<5;n++){
    V mid=mix(joint,tip,.32f+n*.139f);
    rod(mid,mid+(axisZ*.132f+axisX*(n%2?.108f:-.108f))*h,.014f*h,.004f*h,mix(hue,cream,.35f),4);
   }
  }
 }else if(kind==3){
  int rings=near?5:3;
  for(int j=0;j<rings;j++){
   float a=TAU*j/rings,r=h*(.46f-.048f*j);
   V cap=p+radial(a,.27f*h,(.19f+j*.117f)*h);
   rod(p,cap,.145f*h,.083f*h,hue*.78f,5);
   oval(cap,{r,r,r*.189f},hue,near?8:5);
   if(near)oval(cap+axisZ*(.062f*h),{.91f*r,.91f*r,.097f*r},mix(hue,cream,.51f),7);
  }
 }else{
  oval(p+axisZ*(.178f*h),{.53f*h,.47f*h,.491f*h},hue,near?10:6);
  if(near)for(int i=0;i<26;i++){
   float u=(i+.5f)/26,r=.474f*h*root(1-u*u);
   V q=p+radial(i*2.39996f,r,h*(.178f+.469f*u));
   oval(q,{.096f*h,.086f*h,.074f*h},mix(hue,cream,.38f),5);
  }
 }
}
void grass(float h,V hue,U id){
 for(int j=0;j<6;j++){
  float a=j*2.39996f,scale=h*(.52f+rand1(id+j)*.48f);
  V base=origin+radial(a,.224f*scale,0),side=radial(a+1.32f,.081f*scale,0);
  V bend=base+radial(a,.136f*scale,.56f*scale);
  V tip=bend+radial(a,.13f*scale,.45f*scale)+V{.156f*scale*sin1(T*1.83f+a),.125f*scale,0};
  quad(base-side,base+side,bend+side*.643f,bend-side*.643f,hue*.79f);
  surface(bend-side*.643f,bend+side*.643f,tip,hue);
 }
}
// A fissure supports a colony of tapered mineral spires. The plume
// gathers near the orifice and advects farther with height.
void smoker(V base,U id,float h,float r){
 V dark=rgb(0x252636),sulphur=rgb(0xdda237),hot=rgb(0xff5b19);
 V p=base-axisZ*.3f;
 for(int j=0;j<6;j++){
  float u=(j+1)/6.f;
  V q=base+radial(rand1(id+j)*TAU,.32f*r,h*u);
  float w=r*(1.43f-u);
  rod(p,q,w+.18f*r,w,j>=4?mix(dark,sulphur,.17f):dark,9);
  if(j>0&&j<4)rod(mix(p,q,.52f),q+radial(j*2.1f,r*1.33f,h*.083f),.55f*r,.19f*r,dark,6);
  p=q;
 }
 oval(p,{.48f*r,.48f*r,.16f*r},sulphur,10);
 oval(p+axisZ*(.07f*r),{.33f*r,.33f*r,.131f*r},hot,9);
 for(int i=0;i<15;i++){
  float u=i/15.f+rand1(id+37)+T*.112f;
  u-=fl(u);
  V q=p+radial(2.7f*i+u*6,.068f+u*r*1.26f,1.8f*h*u)+axisX*(u*u*2.14f);
  float w=r*(.124f+u*.52f)*(1-sm(.73f,1,u));
  if(w<.04f)continue;
  oval(q,{w,w,.98f*w},mix(dark,rgb(0x727c85),u),5);
 }
}
void vents(){
 auto &q=ocean::sites[4];
 float d=root(sq(float(q.x-X))+sq(float(q.y-Y))+sq(float(q.z-Z)));
 if(d>190)return;
 Vent center(0);
 double x=center.x,y=center.y;
 float z=ocean::floor(x,y);
 anchor(x,y,z,0,d);
 // A broken pillow-lava field surrounding an exposed vent.
 for(int i=0;i<58;i++){
  float angle=2.39996f*i,r=2+rand1(i+71)*12;
  V p=radial(angle,r,0);
  float h=1.13f+rand1(309+i)*1.91f;
  p.z=ocean::floor(x+p.x,y+p.y)+.27f;
  p.x+=origin.x;p.y+=origin.y;
  oval(p,{h,h*.873f,h*.61f},mix(rgb(0x252838),rgb(0x754139),rand1(i+48)),7);
 }
 for(int n=0;n<7;n++){
  Vent vent(n);
  V p={float(vent.x-X),float(vent.y-Y),ocean::floor(vent.x,vent.y)};
  smoker(p,hash(n+291),vent.h,vent.w);
 }
}
void garden(){
 constexpr int radius=11;
 int ix=__builtin_floor(double(X)/spacing),iy=__builtin_floor(double(Y)/spacing);
 for(int j=iy-radius;j<=iy+radius;j++)for(int i=ix-radius;i<=ix+radius;i++){
  Colony cell(i,j);
  U id=cell.id;
  double x=cell.x,y=cell.y;
  float dx=float(x-X),dy=float(y-Y);
  if(sq(dx)+sq(dy)>sq(54))continue;
  float bottom=ocean::floor(x,y);
  if(bottom> -1.2f||ab(bottom-Z)>53)continue;
  float d=root(sq(dx*chartEast)+sq(dy)+sq(bottom-Z));
  if(!visibleCam(projectRay({dx*chartEast,dy,bottom-Z}),5.2f))continue;
  bool shallow=bottom>-95;
  float chance=cell.chance;
  anchor(x,y,bottom,rand1(id+4)*TAU,d);
  if(cell.coralHead(bottom)){
   float scale=cell.scale(bottom);
   V stone=mix(rgb(0x3e6b65),rgb(0xac8b68),rand1(id+82));
   float shelf=rand1(id+69);
   oval(origin,{scale*(.73f+.52f*shelf),scale*(.67f+.34f*shelf),scale*.48f},stone,d>28?5:8);
   const bool grown=greens::live&&gpu; // public/plants.js has the living coral
   if(d<29){
    // Irregular satellite outcrops join the coral heads into larger bommies.
    for(int n=0;n<3;n++){
     float a=n*2.11f,v=scale*(.57f+.38f*rand1(id+n*3));
     V p=origin+radial(a,.93f*scale,-.09f*scale);
     oval(p,{v,.76f*v,.49f*v},stone*(.75f+.36f*rand1(id+n)),5);
     if(!grown&&d<19&&rand1(id+n+12)>.47f)coral(p+axisZ*(.41f*v),hash(id+n+2),.64f*v,false);
    }
   }
   if(grown);
   else if(d<37)coral(origin+axisZ*(scale*.368f),id,scale,d<17);
   else oval(origin+axisZ*(scale*.53f),{scale*.52f,scale*.49f,scale*.32f},rgb(id&1?0xe68569:0x96b777),5);
   if(!grown&&d<16)for(int k=0;k<3;k++)
    coral(origin+radial(2.09f*k,.59f*scale,.18f*scale),hash(id+91*(k+1)),scale*.53f,true);
  }else if(cell.thermal(bottom)){
   smoker(origin,id,cell.chimney(),cell.throat());
  }else if(shallow&&chance<.62f&&d<26&&!(greens::live&&gpu)){
   grass(.53f+1.41f*rand1(id+41),mix(rgb(0x49ad71),rgb(0xaab141),rand1(id+57)),id);
  }else if(chance>.63f){
   float r=cell.rock();
   V stone=mix(rgb(0x42445c),rgb(0x6f6b59),rand1(id+22));
   oval(origin,{1.18f*r,r,r*.69f},stone,d<15?7:5);
   if(d<21)for(int n=0;n<4;n++)oval(origin+radial(n*2.4f,r,0),{.38f*r,.31f*r,.29f*r},stone*.93f,5);
  }
 }
}
void draw(){
 if(!ocean::submerged())return;
 LocalRig tile;
 garden();vents();Wreck(2).draw();Wreck(3).draw();
}
}
