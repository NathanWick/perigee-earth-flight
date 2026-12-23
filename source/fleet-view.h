// Pictures of the target fleet, the waves and the firing post (fleet.h).
namespace fleet {
void plate(V a,V b,V c,V d,V out,V col){
 // Four corners in order. Light them from the outside whichever way they run.
 V n=cross(b-a,c-a);
 if(dot(n,n)<1e-7f)n=cross(c-a,d-a);
 if(dot(n,out)<0){surface(a,d,c,col);surface(a,c,b,col);}
 else{surface(a,b,c,col);surface(a,c,d,col);}
}
void slab(float x,float y,float z,float l,float w,float h,V col,bool under=false,float taper=0){
 const V c=pos(x,y,z),f=axisX*(l*.5f),s=axisY*(w*.5f),u=axisZ*h,g=f*(1-taper),t=s*(1-taper);
 const V a=c-f-s,b=c+f-s,d=c+f+s,e=c-f+s,A=c-g-t+u,B=c+g-t+u,D=c+g+t+u,E=c-g+t+u;
 plate(A,B,D,E,axisZ,col*1.05f);
 plate(b,d,D,B,axisX,col);plate(e,a,A,E,axisX*-1,col);
 plate(d,e,E,D,axisY,col*.96f);plate(a,b,B,A,axisY*-1,col*.96f);
 if(under)plate(a,b,d,e,axisZ*-1,col*.6f);
}
constexpr V black=V{44,46,48},wood=V{126,112,88},rust=V{139,84,56},boot=V{58,40,38};
void turret(float x,float z,int barrels,float size,float aim,V col,bool near){
 // The gun house and its barrels, trained fore or aft.
 slab(x-aim*size*.1f,0,z,size*1.15f,size,size*.36f,col,false,.12f);
 if(near)rod(pos(x,0,z-1.6f),pos(x,0,z),size*.46f,size*.46f,col*.9f,10);
 for(int i=0;i<barrels;i++){
  const float y=barrels>1?(i-(barrels-1)*.5f)*size*.27f:0;
  rod(pos(x+aim*size*.45f,y,z+size*.2f),pos(x+aim*size*1.85f,y,z+size*.33f),size*.045f,size*.03f,col*.82f,near?6:3);
 }
}
void mast(float x,float y,float z,float h,float r,V col,bool near,float arm=0){
 rod(pos(x,y,z),pos(x,y,z+h),r,r*.45f,col,near?6:3);
 if(arm>0)rod(pos(x,y-arm,z+h*.78f),pos(x,y+arm,z+h*.78f),r*.4f,r*.3f,col,3);
}
void tripod(float x,float z,float h,float lean,V col,bool near){
 const V top=pos(x,0,z+h);
 rod(pos(x,0,z),top,.55f,.42f,col,near?7:3);
 for(int j=-1;j<=1;j+=2)rod(pos(x-lean,j*3.4f,z),top,.42f,.32f,col,near?6:3);
 slab(x,0,z+h,5.4f,5.4f,2.6f,col,true);slab(x,0,z+h+2.6f,4.4f,4.4f,1.7f,col*.85f);
 mast(x,0,z+h+4.3f,8,.2f,col,near,near?2.6f:0);
}
void funnel(float x,float y,float z,float h,float l,float w,V col,bool near,float rake=.06f){
 V last[13]={};const int n=near?12:6;
 for(int i=0;i<=n;i++){
  const float a=TAU*i/n,c=cos1(a),s=sin1(a);
  const V foot=pos(x+c*l*.5f,y+s*w*.5f,z),lip=pos(x+c*l*.46f-rake*h,y+s*w*.46f,z+h);
  static V low;
  if(i)plate(low,foot,lip,last[0],axisX*cos1(a-TAU*.5f/n)+axisY*sin1(a-TAU*.5f/n),col);
  if(i){const V k=axisZ*(h*.1f);plate(last[0],lip,lip+k,last[0]+k,axisX*c+axisY*s,black);surface(last[0]+k,lip+k,pos(x-rake*h,y,z+h*1.04f),black*.6f);}
  low=foot;last[0]=lip;
 }
}
void hull(const Model &m,const Pose &p,bool near,bool belly){
 const Ship &s=m.s;const float L=s.len;
 const V side=rgb(s.paint),deck=s.kind==Battleship||s.kind==Pagoda||s.kind==Cruiser?mix(wood,side,.25f):s.kind==Transport||s.kind==Destroyer?side*.72f:side*.85f;
 const int n=near?26:11;
 V prev[2][4]={};float before=0;
 for(int i=0;i<=n;i++){
  const float e=2.f*i/n-1,u=e*(1.35f-.35f*e*e),x=u*L*.5f,b=m.half(x),z=m.deck(x),flare=mix(.98f,.62f,sm(.35f,1,ab(u)));
  V row[2][4];
  for(int j=0;j<2;j++){
   const float k=j?1:-1;
   row[j][0]=pos(x,k*b,z);row[j][1]=pos(x-(u>.9f?(u-.9f)*L*.09f:0),k*b*flare,.8f);
   row[j][2]=pos(x-(u>.7f?(u-.7f)*L*.09f:0),k*b*flare*.92f,-4.5f);row[j][3]=pos(x*.94f,0,-7);
   if(i){
    const V out=axisY*k,streak=mix(side,rust,.42f*sq(rand1(s.len*7+i*3+j)));
    plate(prev[j][0],row[j][0],row[j][1],prev[j][1],out,streak);
    if(near||belly)plate(prev[j][1],row[j][1],row[j][2],prev[j][2],out,boot);
    if(belly)plate(prev[j][2],row[j][2],row[j][3],prev[j][3],out-axisZ,mix(boot,rust,.35f));
   }
  }
  if(i){
   plate(prev[0][0],row[0][0],row[1][0],prev[1][0],axisZ,deck);
   if(near&&s.kind!=Carrier&&s.kind!=LightCarrier&&s.kind!=Dock&&s.kind!=Submarine)for(int j=0;j<2;j++){
    // Guard rail.
    const V up=axisZ*1.05f;rod(row[j][0],row[j][0]+up,.05f,.05f,side,3);rod(prev[j][0]+up,row[j][0]+up,.04f,.04f,side,3);
   }
  }else plate(row[0][0],row[1][0],row[1][1],row[0][1],axisX*-1,side);
  for(int j=0;j<2;j++)for(int k=0;k<4;k++)prev[j][k]=row[j][k];
  before=x;
 }
}
void rigging(const Model &m,bool near){
 const Ship &s=m.s;const float L=s.len,D=s.free;const V c=rgb(s.paint);
 switch(s.kind){
  case Battleship:{
   const float f=L*.36f,g=L*.275f;
   const int barrels=s.guns==2?3:2;
   turret(f,m.deck(f),barrels,10,1,c,near);turret(g,m.deck(g)+3.4f,barrels,10,1,c,near);slab(g-1,0,m.deck(g),9,8.5f,3.4f,c);
   turret(-L*.37f,D,barrels,10,-1,c,near);turret(-L*.285f,D+3.4f,barrels,10,-1,c,near);slab(-L*.285f+1,0,D,9,8.5f,3.4f,c);
   if(s.guns<2)turret(-L*.19f,D+(s.guns?0:3.4f),2,10,-1,c,near);
   if(!s.guns)turret(L*.17f,D+3.2f,2,10,1,c,near);
   tripod(L*.105f,D+9,20,5,c,near);tripod(-L*.13f,D+7,17,-5,c,near);
   funnel(-2,0,D+6,15,8.5f,6.4f,c,near);
   if(near)for(int i=0;i<5;i++)for(int j=-1;j<=1;j+=2)rod(pos(-18+i*9,j*s.beam*.43f,D+1.6f),pos(-15+i*9,j*(s.beam*.43f+5),D+2.4f),.14f,.1f,c,5);
   break;}
  case Pagoda:
   turret(L*.36f,m.deck(L*.36f),2,11,1,c,near);turret(L*.275f,m.deck(L*.275f)+3.8f,2,11,1,c,near);slab(L*.275f-1,0,m.deck(L*.275f),9,9,3.8f,c);
   turret(-L*.36f,D,2,11,-1,c,near);turret(-L*.27f,D+3.8f,2,11,-1,c,near);slab(-L*.27f+1,0,D,9,9,3.8f,c);
   funnel(3,0,D+6,17,11,7.5f,c,near,.02f);mast(-31,0,D+15,20,.5f,c,near,5);mast(22,0,D+31,10,.3f,c,near,3);
   for(int j=-1;j<=1;j+=2)rod(pos(26,j*5,D),pos(22,j*2,D+29),.5f,.4f,c,near?6:3);
   break;
  case Carrier:
   mast(29,-s.beam*.5f+1,D+15,17,.35f,c,near,4);slab(-9,-s.beam*.5f+.6f,D+23.2f,31,4.2f,.6f,black);
   if(near){
    const float z=D+1.62f;
    for(int i=-9;i<9;i++)slab(i*14.f,0,z,7,.5f,.02f,V{205,204,190});
    slab(70,0,z,15,15,.02f,wood*.8f);slab(-60,0,z,15,15,.02f,wood*.8f);
    // A few aircraft were left on deck for the test.
    for(int i=0;i<7;i++){
     const float x=-L*.42f+i*11.5f,y=(i&1?6.f:-5.f);const V blue=V{52,68,96};
     rod(pos(x-4,y,z+1.3f),pos(x+4,y,z+1.7f),.5f,.75f,blue,7);slab(x+1,y,z+1.2f,2.3f,11.5f,.22f,blue,true);slab(x-3.7f,y,z+1.4f,1.2f,4,.16f,blue,true);slab(x-3.9f,y,z+1.5f,1.1f,.16f,1.5f,blue);
     rod(pos(x+4.05f,y-1.6f,z+1.7f),pos(x+4.05f,y+1.6f,z+1.7f),.09f,.09f,black,4);
    }
   }
   for(int i=0;i<4;i++)rod(pos((i-1.5f)*58,s.beam*.5f+1,D-4),pos((i-1.5f)*58,s.beam*.5f+1,D),1.3f,2.2f,c,near?6:3);
   break;
  case LightCarrier:
   mast(33,-s.beam*.5f-1.6f,D+8.7f,15,.3f,c,near,3);
   // The first test tore the after deck open and threw it about.
   for(int i=0;i<(near?16:5);i++){
    const float x=-L*.2f-rand1(i+9)*L*.16f,y=(rand1(i+31)-.5f)*24,h=1+3.6f*rand1(i+57);
    const V a=pos(x,y,D-.2f),b=pos(x+5*rand1(i+77),y+4*(rand1(i+99)-.5f),D+h),w=axisY*(1.6f+2*rand1(i+13));
    surface(a-w,a+w,b,mix(rust,black,rand1(i+3)));
   }
   for(int i=0;i<4;i++)funnel(6-i*9.5f,-s.beam*.5f-4.6f,D+(i==1?2.4f:7),i==1?1.5f:4,3,2.4f,mix(c,rust,.3f),near,0);
   break;
  case Cruiser:
   for(int i=0;i<2;i++){const float x=L*(.37f-.085f*i),y=-L*(.36f-.085f*i);turret(x,m.deck(x)+i*2.8f,s.guns?2:3-i%2,7.4f,1,c,near);turret(y,D+i*2.8f,s.guns?2:3-i%2,7.4f,-1,c,near);
    if(i){slab(x-.5f,0,m.deck(x),7,6.6f,2.8f,c);slab(y+.5f,0,D,7,6.6f,2.8f,c);}}
   if(s.guns){funnel(1,0,D+3,15,10,6.6f,c,near,.12f);mast(L*.145f,0,D+17,15,.42f,c,near,4);mast(-L*.15f,0,D+11,18,.4f,c,near,4);}
   else{funnel(L*.045f,0,D+3,14,7,5.6f,c,near);funnel(-L*.075f,0,D+3,14,7,5.6f,c,near);tripod(L*.125f,D+12,13,3,c,near);tripod(-L*.16f,D+10,11,-3,c,near);}
   break;
  case Destroyer:
   for(int i=0;i<2;i++){const float x=L*(.37f-.085f*i);turret(x,m.deck(x)+i*2,1,4,1,c,near);turret(-L*(.39f-.09f*i),D+i*2,1,4,-1,c,near);}
   funnel(L*.045f,0,D+2.2f,9.5f,4.6f,3,c,near,.1f);if(s.free<4.3f&&s.len<106)funnel(-L*.065f,0,D+2.2f,8.8f,4.6f,3,c,near,.1f);
   mast(L*.135f,0,D+5,21,.32f,c,near,3.4f);
   break;
  case Transport:
   funnel(-5,0,D+8,8.5f,5,4.4f,c,near);mast(8,0,D+10,13,.3f,c,near,3);
   for(int i=0;i<2;i++){
    const float x=i?-L*.31f:L*.3f;
    for(int j=-1;j<=1;j+=2){
     rod(pos(x,j*4.4f,D),pos(x,j*4.4f,D+16),.55f,.42f,c,near?6:3);
     if(near)for(int k=-1;k<=1;k+=2)rod(pos(x,j*4.4f,D+2.2f),pos(x+k*12,j*3,D+11),.22f,.16f,c,4);
    }
    rod(pos(x,-4.4f,D+15.4f),pos(x,4.4f,D+15.4f),.4f,.4f,c,3);
   }
   break;
  case Landing:
   mast(-L*.31f,0,D+5,12,.28f,c,near,2);
   if(near)for(int j=-1;j<=1;j+=2)for(int i=0;i<3;i++)slab(-16+i*22,j*5.6f,D,2.4f,2.4f,1.3f,c);
   break;
  case Gallows:
   // The bomb hangs in its steel case from this one, 27 m under the keel.
   mast(-3,-s.beam*.34f,D+8.4f,19,.3f,c,near,2.2f);
   mast(9,0,D,34,.42f,V{214,196,160},near,3);
   if(near)for(int j=-1;j<=1;j+=2)rod(pos(9,0,D+30),pos(-22,j*4.4f,D+.2f),.05f,.05f,black,3);
   slab(9,0,D,7,5,1.5f,mix(c,rust,.3f));
   break;
  case Oiler: mast(-12,0,D+5,8,.2f,c,near,1.5f);mast(14,0,D,9,.24f,c,near);break;
  case Submarine:
   mast(6,0,D+4.9f,6,.2f,c,near);mast(4.4f,0,D+4.9f,4.6f,.16f,c,near);
   if(near){turret(17,m.deck(17),1,2.4f,1,c,true);rod(pos(L*.42f,0,m.deck(L*.42f)),pos(7,0,D+6),.03f,.03f,black,3);}
   break;
  case Dock:
   for(int j=-1;j<=1;j+=2)for(int i=-1;i<=1;i+=2){const V a=pos(i*L*.3f,j*(s.beam*.5f-1.9f),D+9);rod(a,a+axisZ*8,.45f,.4f,V{170,140,70},near?5:3);rod(a+axisZ*8,a+axisZ*9.5f+axisY*(-j*9),.36f,.2f,V{170,140,70},near?5:3);}
   break;
 }
}
void draw(const Ship &s,const Pose &p,float d){
 Placed site;
 const float c=cos1(p.yaw),q=sin1(p.yaw),cp=cos1(p.pitch),sp=sin1(p.pitch),cr=cos1(p.roll),sr=sin1(p.roll);
 origin=site.at(p.x,p.y,p.z-d*d/12742000);
 if(!visibleCam(modelCam(origin+V{0,0,14}),s.len*.55f+12))return;
 const V f={c,q,0},l={-q,c,0},u={0,0,1};
 axisX=f*cp+u*sp;const V top=u*cp-f*sp;
 axisY=l*cr+top*sr;axisZ=top*cr-l*sr;
 fade=fog(d);detail=1;
 const bool near=d<mx(420,s.len*3.6f)*detailScale&&!quick;
 const Model m{s};
 hull(m,p,near,p.z<-3||ab(p.roll)>.22f||ab(p.pitch)>.12f);
 m.parts([&](const Part &b){
  const V col=shadeOf(s,b.shade);
  slab(b.x,b.y,b.z,b.l,b.w,b.h,col,true);
  // Windows and ports.
  if(near&&(b.shade==1||b.shade==4)&&b.w>2.5f&&b.h>2){
   slab(b.x,b.y,b.z+b.h*.52f,b.l+.1f,b.w*.9f,b.h*.26f,black,true);slab(b.x,b.y,b.z+b.h*.52f,b.l*.9f,b.w+.1f,b.h*.26f,black,true);
  }
 });
 rigging(m,near);
}

// ----------------------------------------------------------------- the sea
// Crests taller than the drawn swell. Troughs hide under the level sea.
void swell(float eyeR){
 if(age<=.3f||age>330)return;
 constexpr int turns=132;constexpr float step=15;
 const double ux=double(X)-atoll::zeroX,uy=double(Y)-atoll::zeroY;
 const float front=120+waveSpeed*age,from=mx(60,front-waveLength*(4+front/900));
 Placed site;
 struct Node {V p;U ink;bool on;};
 static Node ring[2][turns+1];
 bool started=false;int k=0;
 for(float r=from+step-(from-step*fl(from/step));r<=mn(front+step,3900);r+=step,k^=1){
  const float z=wave(r,age),H=waveHeight(r);
  const bool show=H>.45f&&(z>.02f||wave(r-step,age)>.02f||wave(r+step,age)>.02f);
  const float slope=(wave(r+6,age)-wave(r-6,age))/12,crest=sm(.18f,.5f,z/mx(.1f,H));
  for(int i=0;i<=turns;i++){
   auto &n=ring[k][i];n.on=false;
   if(!show)continue;
   const float a=TAU*(i%turns)/turns,x=r*cos1(a),y=r*sin1(a);
   const float dx=float(x-ux),dy=float(y-uy),d=root(dx*dx+dy*dy);
   if(d<95)continue;
   // The shallows trip a wave before it meets the sand.
   const float shore=atoll::spot(x,y).inland;
   if(shore>-14)continue;
   n.on=true;
   const float grain=noise(x*.03f+age*.4f,y*.03f),light=sat(.5f-slope*3.2f*(cos1(a)*sun.x+sin1(a)*sun.y)*2);
   const float foam=crest*sm(1.2f,9,H*(1+sm(-420,-40,shore)*2))*(.45f+.75f*grain);
   V c=mix(rgb(0x0b4a63),rgb(0x3f97a6),light);
   c=mix(c,rgb(0xeaf5f5),sat(foam));
   n.p=modelCam({float(double(x)+atoll::zeroX-modelTile.x),float(double(y)+atoll::zeroY-modelTile.y),z-.02f-d*d/12742000});
   n.ink=pack(mix(c,haze,fog(d)));
  }
  if(started)for(int i=0;i<turns;i++){
   auto &a=ring[k^1][i],&b=ring[k^1][i+1],&c=ring[k][i+1],&d=ring[k][i];
   if(!(a.on&&b.on&&c.on&&d.on)||count>vertexLimit-20000)continue;
   tri(a.p,b.p,c.p,a.ink,b.ink,c.ink);tri(a.p,c.p,d.p,a.ink,c.ink,d.ink);
  }
  started=true;
 }
}
// The shock leaves the water first and whitens a disc of the sea around it.
void slick(){
 if(age<=0||age>3.2f)return;
 constexpr int n=72;
 Placed site;
 const float R=1450*(1-ebb(age*2.2f))+60,pale=sm(3.2f,.5f,age);
 V last[4]={};U ink[4];
 const float d=fromZero(X,Y),f=fog(d);
 for(int i=0;i<=n;i++){
  const float a=TAU*(i%n)/n;V p[4];
  for(int j=0;j<4;j++){
   const float r=j==0?0:j==1?R*.72f:j==2?R*.93f:R*(1+.02f*sin1(9*a));
   p[j]=modelCam(site.at(atoll::zeroX+double(r*cos1(a)),atoll::zeroY+double(r*sin1(a)),.6f-d*d/12742000));
   const V c=atoll::water(atoll::zeroX+double(r*cos1(a)),atoll::zeroY+double(r*sin1(a)),rgb(0x1a7f97));
   const float glow=j<2?sm(.55f,0,age):0;
   ink[j]=pack(mix(mix(c,mix(rgb(0xdff3f4),rgb(0xfff6d8),glow),(j==3?0:j==2?.9f:.62f)*pale),haze,f));
  }
  if(i)for(int j=0;j<3;j++){tri(last[j],p[j],p[j+1],ink[j],ink[j],ink[j+1]);if(j)tri(last[j],p[j+1],last[j+1],ink[j],ink[j+1],ink[j+1]);else tri(last[j],p[j+1],last[j+1],ink[j],ink[j+1],ink[j+1]);}
  for(int j=0;j<4;j++)last[j]=p[j];
 }
}
// The plain picture of the column, for browsers that do not draw volumes.
// The sizes are those of `sea` in public/blast.js.
void column(){
 if(volume||age<=0||age>260)return;
 Placed site;
 const float t=age,d=fromZero(X,Y);
 origin=site.at(atoll::zeroX,atoll::zeroY,0);axisX={1,0,0};axisY={0,1,0};axisZ={0,0,1};fade=fog(d)*.8f;
 const float height=1850*(1-ebb(t/3.4f)),wide=310*(1-ebb(t/.9f)),fall=sm(14,75,t),stand=1-fall;
 const V white=rgb(0xf7f9f9),shade=rgb(0xbccbd2);
 constexpr int n=30,rows=12;
 V last[rows+1]={},now[rows+1];U before[rows+1]={},ink[rows+1];
 if(stand>.02f){
  for(int i=0;i<=n;i++){
   const float a=TAU*(i%n)/n,face=.5f+.5f*(cos1(a)*sun.x+sin1(a)*sun.y),streak=rand1(i%n+50);
   for(int j=0;j<=rows;j++){
    const float k=float(j)/rows,g=.94f+.12f*rand1((i%n)*31+j*7);
    ink[j]=pack(mix(mix(shade,white,sat(.15f+.5f*face+.45f*(.6f*streak+.4f*rand1((i%n)*17+j*3)))),haze,fade));
    const float r=wide*(1+.25f*k*k+.5f*fall)*g;
    now[j]=modelCam(pos(cos1(a)*r,sin1(a)*r,k*height*mix(1,.25f,fall)*(j==rows?.88f+.22f*rand1(i%n+3):1)));
   }
   if(i)for(int j=0;j<rows;j++){tri(last[j],now[j],now[j+1],before[j],ink[j],ink[j+1]);tri(last[j],now[j+1],last[j+1],before[j],ink[j+1],before[j+1]);}
   for(int j=0;j<=rows;j++){last[j]=now[j];before[j]=ink[j];}
  }
 }
 const float head=sm(1.6f,20,t)*sm(260,120,t);
 if(head>.01f)for(int i=0;i<26;i++){
  const float a=i*2.4f,r=800*head*root((i+.5f)/26),z=mix(1500,2350,sm(3,60,t))+260*(1-sq(r/800))*(rand1(i+5)-.2f);
  oval(pos(cos1(a)*r,sin1(a)*r,z),V{1,1,.75f}*(300*head*(.7f+.5f*rand1(i+9))),mix(white,shade,rand1(i+77)*.6f)*1.24f,9);
 }
 const float surge=sm(9,20,t)*sm(260,150,t),R=280+1130*(1-ebb(mx(0,t-7)/52));
 if(surge>.01f)for(int i=0;i<54;i++){
  const float a=TAU*i/54,r=R*(.86f+.16f*rand1(i+41)),h=(170+.9f*t)*surge*(.7f+.5f*rand1(i+3));
  oval(pos(cos1(a)*r,sin1(a)*r,h*.35f),{h*1.15f,h*1.15f,h*.8f},mix(white,shade,rand1(i+12)*.7f)*1.24f,9);
 }
}

// ----------------------------------------------------------------- the post
// 0 waits to be armed, 1 counts down, 2 has fired.
int ready=0;
API(fleetPost) void fleetPost(int state){ready=state;}
void lookout(float d){
 const Post p=post();
 Placed site;
 if(d>260)return;
 const float z=seatHeight(p.x,p.y);
 origin=site.at(p.x,p.y,z);
 if(!visibleCam(modelCam(origin+V{0,0,2}),9))return;
 // Forward looks out over the lagoon, to the west.
 const V o={float(atoll::zeroX-p.x),float(atoll::zeroY-p.y),0};
 axisX=norm(o);axisZ={0,0,1};axisY=cross(axisZ,axisX);fade=fog(d);detail=1;
 const V timber=V{150,112,70},olive=V{92,96,62},steel=V{112,120,124};
 slab(0,0,.86f,.8f,1.9f,.06f,timber,true);
 for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2)slab(i*.34f,j*.86f,0,.08f,.08f,.86f,timber);
 // The firing box: a lamp, two switches and the plunger.
 slab(.05f,0,.92f,.44f,.62f,.26f,olive);
 rod(pos(.02f,.1f,1.18f),pos(.02f,.1f,ready==2?1.24f:1.42f),.022f,.022f,steel,7);
 rod(pos(.02f,-.02f,ready==2?1.24f:1.42f),pos(.02f,.22f,ready==2?1.24f:1.42f),.026f,.026f,V{150,40,34},7);
 oval(pos(-.1f,-.2f,1.2f),{.045f,.045f,.04f},ready==1&&(int(T*2)&1)?V{255,70,40}:ready==2?V{70,66,62}:V{70,200,90},7);
 for(int i=0;i<2;i++)rod(pos(-.13f,-.06f+i*.09f,1.18f),pos(-.15f,-.06f+i*.09f,1.24f),.01f,.01f,steel,4);
 rod(pos(.27f,.2f,1.0f),pos(.7f,.5f,0),.012f,.012f,black,4);rod(pos(.7f,.5f,.01f),pos(6,1.6f,-.1f),.012f,.012f,black,4);
 // Field glasses and a clipboard.
 slab(-.12f,-.62f,.92f,.32f,.23f,.02f,wood);slab(-.12f,-.62f,.94f,.28f,.2f,.004f,V{238,234,220});
 for(int j=0;j<2;j++)rod(pos(.05f,.52f+j*.09f,.96f),pos(.24f,.52f+j*.09f,.97f),.035f,.043f,black,8);
 if(d>90)return;
 // An awning behind the table, so the sky over the lagoon stays open, sandbags along the front and a loudspeaker on its pole.
 for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2)rod(pos(i*1.6f-4.9f,j*2.5f,-.1f),pos(i*1.6f-4.9f,j*2.5f,i>0?2.95f:2.55f),.045f,.04f,timber,6);
 for(int k=0;k<6;k++){
  const float a=-2.6f+k*5.2f/6,b=a+5.2f/6,sa=-.12f*(1-sq(a/2.6f)),sb=-.12f*(1-sq(b/2.6f));
  const V u=pos(-3.1f,a,3+sa),v=pos(-3.1f,b,3+sb),w=pos(-6.7f,b,2.58f+sb),q=pos(-6.7f,a,2.58f+sa);
  plate(u,v,w,q,axisZ,k&1?olive:olive*1.1f);plate(u-axisZ*.02f,v-axisZ*.02f,w-axisZ*.02f,q-axisZ*.02f,axisZ*-1,olive*.62f);
 }
 for(int r=0;r<3;r++)for(int i=0;i<9-r;i++){
  if(ab(i-4+r*.5f)<1.1f)continue; // a gap to look and walk through
  oval(pos(2.1f+.06f*rand1(i+r*9),(i-4+r*.5f)*.62f,.13f+r*.21f),{.19f,.34f,.13f},mix(V{168,148,108},V{140,122,88},rand1(i*5+r)),9);
 }
 rod(pos(-1.6f,3.4f,-.2f),pos(-1.6f,3.4f,4.6f),.06f,.045f,timber,6);
 for(int j=-1;j<=1;j+=2){const V b=pos(-1.6f,3.4f+j*.1f,4.35f);rod(b,b+axisY*(j*.45f)+axisX*.1f,.05f,.24f,steel,9);}
 // A bench for those who only watch.
 slab(-5.2f,-.9f,.42f,.36f,2,.05f,timber,true);for(int j=-1;j<=1;j+=2)slab(-5.2f,-.9f+j*.8f,0,.3f,.07f,.42f,timber);
}
void render(){
 if(planet::id||!coastReady||h>9000)return;
 const float d=fromZero(X,Y);
 if(d>16000)return;
 const Post p=post();
 lookout(root(sq(float(p.x-X))+sq(float(p.y-Y))));
 slick();swell(d);column();
 for(int n=0;n<total;n++){
  const Pose q=pose(n);
  if(q.gone||count>vertexLimit-24000)continue;
  draw(ships[n],q,root(sq(float(q.x-X))+sq(float(q.y-Y))));
 }
}
}
