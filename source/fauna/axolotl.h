#pragma once
// Axolotl. A wide flat smiling head, three feathery gills on each side, thin
// legs with long fingers and a soft fin from the nape round the tail. Head,
// trunk, tail, fin and mouth are one skin on a bending spine. Newts and other
// water salamanders can give AxolotlShape and the helpers their own tables.
#include "red-eyed-tree-frog.h"
namespace beasts {
// One section, from the tip of the tail to the snout. top and low are the fin
// above and below it.
struct AxolotlStation {float x,z,w,up,down,top,low;};
struct AxolotlPlace {V p,side,up,ahead;V at(float y,float z)const{return p+side*y+up*z;}};
struct AxolotlShape {
 static constexpr int nodes=40;
 int n=0;float x[20],v[6][20];
 V p[nodes],side[nodes],up[nodes],ahead[nodes];
 AxolotlShape(const AxolotlStation *s,int count):n(count){
  for(int i=0;i<n;i++){x[i]=s[i].x;const float q[]={s[i].z,s[i].w,s[i].up,s[i].down,s[i].top,s[i].low};for(int j=0;j<6;j++)v[j][i]=q[j];}
 }
 float size(int j,float a)const{return curve(v[j],x,n,a);}
 float node(int i)const{return mix(x[0],x[n-1],float(i)/(nodes-1));}
 // turn is the way the spine points at each node, rise how far it is lifted.
 template<class F,class G> void lay(F turn,G rise){
  float A[nodes],X[nodes],Y[nodes],Z[nodes];const float step=node(1)-node(0);const int mid=int(-x[0]/step+.5f);
  for(int i=0;i<nodes;i++){A[i]=turn(node(i));Z[i]=rise(node(i));}
  X[mid]=node(mid);Y[mid]=0;
  for(int way=-1;way<=1;way+=2)for(int i=mid+way;i>=0&&i<nodes;i+=way){
   const float c=.5f*(A[i]+A[i-way]),flat=root(mx(.0002f,step*step-sq(Z[i]-Z[i-way])));
   X[i]=X[i-way]+way*flat*cos1(c);Y[i]=Y[i-way]+way*flat*sin1(c);
  }
  const float k=root(dot(axisZ,axisZ));
  for(int i=0;i<nodes;i++)p[i]=pos(X[i],Y[i],Z[i]);
  for(int i=0;i<nodes;i++){
   const V d=norm(p[i<nodes-1?i+1:i]-p[i?i-1:0]);V l=axisY*cos1(A[i])-axisX*sin1(A[i]);l=norm(l-d*dot(l,d));
   side[i]=l*k;up[i]=cross(d,l)*k;ahead[i]=d*k;
  }
 }
 AxolotlPlace on(float a)const{
  const float t=mx(0,mn(nodes-1.001f,(a-x[0])/(x[n-1]-x[0])*(nodes-1)));const int i=int(t);const float u=t-i;
  return {mix(p[i],p[i+1],u),mix(side[i],side[i+1],u),mix(up[i],up[i+1],u),mix(ahead[i],ahead[i+1],u)};
 }
 // A place on the skin: turn is 0 on the left and PI/2 on the back.
 bodyChip::Knot skin(float a,float turn,float lift,V col)const{
  const AxolotlPlace q=on(a);const float c=cos1(turn),s=sin1(turn),w=size(1,a),h=size(s>0?2:3,a);
  return {q.at(c*(w+lift),size(0,a)+s*(h+lift)),norm(q.side*(c*h)+q.up*(s*w)),col};
 }
};
// The mouth runs from the snout to `corner`. line is its height as an angle on
// the skin. The lower jaw turns by gape about hinge.
struct AxolotlMouth {const float *at,*line;int n;float corner,hinge,gape;};
// Two rows of corners meet in the mouth, with a third between them that draws
// the line of the lips and sinks into the mouth when it opens. In paint() y is
// 1 on that row. each: rows to a station of the body, and of the head.
void axolotlSkin(const AxolotlShape &o,const AxolotlMouth &m,int sides,int each,int head,int skip,float ripple,float beat,Dye paint){
 open(sides);sleeve.sides=sides;const int H=sides/2,n=o.n;
 auto row=[&](float a,bool pole){
  const AxolotlPlace q=o.on(a);const float z=o.size(0,a),w=o.size(1,a),up=o.size(2,a),dn=o.size(3,a),fin[]={o.size(4,a),o.size(5,a)};
  const float lips=sides>8?sm(m.corner-.02f,m.corner+.02f,a):0,tm=curve(m.line,m.at,m.n,a),drop=m.gape*mx(0,a-m.hinge),open1=sat(m.gape*6),deep=lips*mn(1,m.gape*3);
  const int r=sleeve.n++;sleeve.share[r]=0;
  for(int i=0;i<=sides;i++){
   const int e=i%sides,c=e>H?sides-e:e;const bool under=e>H,lip=c==0||c==H,ridge=c==H/2;
   float g=PI*c/H;
   if(!lip&&H>4)g=mix(g,.07f+(PI-.14f)*(c-1)/(H-2),lips);
   if(H>2&&(c==H/2-1||c==H/2+1))g+=(PI*.5f-g)*.62f*sm(.01f,.05f,fin[under]);
   const float t=under?tm-g*(PI+2*tm)/PI:tm+g*(PI-2*tm)/PI,y=cos1(t),s=sin1(t);
   float Y=w*y,Zz=z+(s>0?up:dn)*s,back=0;
   if(ridge){Zz+=under?-fin[1]:fin[0];Y+=ripple*fin[under]*sin1(9*a+beat);}
   if(under)Zz-=drop;
   if(lip){Y*=1-.30f*deep;Zz-=drop*.45f;back=.05f*deep;}
   if(pole){Y=0;Zz=z-drop*.45f;back=.10f*deep;}
   sleeve.p[r][i]=q.at(Y,Zz)-q.ahead*back;
   sleeve.at[r][i]={sat((a-o.x[0])/(o.x[n-1]-o.x[0])),a,pole?lips*mix(.4f,1,open1):lip||a>=o.x[n-1]?lips*(lip?1:open1):0,Zz,y,ridge?(under?-1.f:1.f)*(1+sat(fin[under]*30)):s};
  }
 };
 row(o.x[0],false);
 for(int i=0;i<n-1;i+=skip){
  const int to=int(mn(n-1,i+skip)),parts=o.x[i]>.72f||ab(o.x[i]+.10f)<.25f||!i?1:o.x[i]>.3f?head:each;
  for(int e=1;e<=parts;e++)row(mix(o.x[i],o.x[to],float(e)/parts),false);
 }
 row(o.x[n-1],true);
 stitch(paint,true,false);
}
// One gill: a soft stalk through five places with rows of fine threads.
void axolotlGill(const Beast &b,const V *p,float r,float thread,V stalk,V red){
 const float k=b.k;
 if(b.far){rod(p[0],p[4],k*r*1.5f,k*r*.7f,mix(stalk,red,.7f),3);return;}
 const float w[]={r*1.35f,r*1.05f,r*.82f,r*.58f,r*.20f};
 hose(p,w,5,[&](const Spot &s){return mix(stalk,red,sm(.05f,.75f,s.u));},4);
 Fans f(3);const int rows=b.near?3:2,n=b.close?8:b.near?7:3;
 for(int i=0;i<n;i++)for(int j=0;j<rows;j++){
  const float v=.14f+.84f*(i+(j==1?.5f:.1f))/n,q=v*4;const int e=int(mn(3,q));
  const V c=mix(p[e],p[e+1],q-e),t=norm(p[e+1]-p[e]),s=norm(cross(t,axisZ)),u=cross(s,t);
  const float a=(rows>2?j*2.1f-.55f:j*PI),len=k*thread*(1-.55f*v*v)*(.80f+.20f*sm(0,.25f,v))*(1+.10f*sin1(i*2.4f+j*1.9f)),wide=k*(b.near?.0068f:.013f);
  const V out=norm(s*cos1(a)+u*sin1(a)+t*.80f-norm(axisZ)*.16f),x=norm(cross(out,t)),y=cross(out,x);
  auto *rim=f.add({c+out*len,out,red*1.25f});
  for(int g=0;g<=3;g++){const float h=-TAU*(g%3)/3;const V d=x*cos1(h)+y*sin1(h);rim[g]={c+d*wide,norm(d+out*.3f),red*.86f};}
 }
}
// Long separate fingers from the wrist A. F is the way the hand points, N up.
void axolotlHand(const Beast &b,V A,V F,V N,int j,int fingers,float len,V skin,V tip){
 const float k=b.k;N=norm(N-F*dot(N,F));const V out=cross(N,F)*float(j);
 if(!b.near){if(crowdLOD<2)rod(A,A+F*(k*len),k*.017f,k*len*.28f,skin,3);return;}
 static constexpr float T[2][5]={{-.78f,-.22f,.30f,.86f},{-.72f,-.34f,0,.36f,.80f}},L[2][5]={{.72f,1,.96f,.70f},{.60f,.88f,1,.94f,.62f}};
 const int s=fingers>4;
 for(int i=0;i<fingers;i++){
  const V d=(F*cos1(T[s][i])+out*sin1(T[s][i]))*(k*len*L[s][i]);
  const V p[]={A-d*.10f,A+d*.52f+N*(k*.005f),A+d-N*(k*.004f)};const float w[]={.0135f,.0100f,.0050f};
  hose(p,w,3,[&](const Spot &q){return mix(skin,tip,q.u);},3,.8f,N);
 }
}
// The bottom of the water. footing() and legSupport() give its surface.
float axolotlBottom(V p){const float x=p.x+modelTile.x,y=p.y+modelTile.y;return freeSurface(x,y)-waterDepth(x,y);}
void draw77(const Call &a){
 const U id=encounter::identity(a.id);const float pick=rand1(id+771),tone=rand1(id+772);
 const int form=pick<.42f?0:pick<.60f?1:pick<.80f?2:3; // Pink, golden, wild, white.
 const float kid=1-sm(.10f,.34f,a.self.age),k=a.k;const bool male=a.self.male(),dead=foldBody>0,ridden=a.mounted||bonds::ridden();
 const V home=origin;
 Beast b=loose(a,.20f);const Move &m=b.move;
 const float own=TAU*b.idle.seed,alive=dead?0:1,go=m.go*alive,rest=b.rest*alive,ease=ridden?.4f:1;
 // In deep water it swims or floats. With the bottom in reach it sinks to it
 // and walks there, and only swims off in a hurry.
 const float hurry=sm(2.05f,2.9f,m.speed/root(.20f*k));float swim=0;
 if(a.swimming&&!ridden){
  const float room=.80f*k,gap=origin.z-axolotlBottom(origin),stand=gap>-.2f*k?sm(room,.45f*room,gap):0;
  origin.z-=gap*stand*(1-.6f*hurry);b.z=origin.z;swim=1-stand*(1-hurry);
 }else if(posing||(ridden&&waterDepth(a.x+modelTail.x,a.y+modelTail.y)>.3f*k))swim=hurry;
 swim*=alive;
 if(!a.swimming)contact(a.x,a.y,.62f*k,.34f*k,a.d,a.z,rgb(0x444527),true);
 AxolotlStation body[]={
  {-1.27f,.150f,.003f,.007f,.007f,.006f,.005f},{-1.17f,.152f,.011f,.019f,.019f,.050f,.036f},{-1.02f,.157f,.021f,.031f,.030f,.092f,.058f},{-.82f,.166f,.036f,.049f,.046f,.112f,.060f},{-.62f,.180f,.057f,.071f,.066f,.098f,.042f},
  {-.44f,.194f,.084f,.097f,.090f,.070f,.014f},{-.28f,.203f,.112f,.119f,.110f,.046f,0},{-.08f,.210f,.139f,.130f,.132f,.030f,0},{.12f,.210f,.134f,.127f,.130f,.016f,0},{.27f,.213f,.110f,.110f,.110f,.005f,0},
  {.36f,.217f,.116f,.103f,.100f,0,0},{.44f,.219f,.170f,.106f,.094f,0,0},{.53f,.217f,.210f,.104f,.092f,0,0},{.61f,.211f,.206f,.092f,.084f,0,0},{.685f,.199f,.170f,.076f,.066f,0,0},{.735f,.188f,.116f,.056f,.044f,0,0},{.762f,.182f,.060f,.033f,.024f,0,0},{.770f,.180f,.010f,.006f,.005f,0,0}};
 // Females are plump, males have the longer fin. Young ones are all head.
 const float pulse=alive*(.5f+.5f*sin1(T*3.1f+own));
 for(AxolotlStation &s:body){
  const float trunk=sm(-.45f,-.2f,s.x)*sm(.30f,.15f,s.x),head=sm(.30f,.45f,s.x);
  const float fat=1+trunk*((male?-.03f:.09f)*(1-kid)-.14f*kid+.012f*b.idle.breath);
  s.w*=fat*(1+.13f*kid*head);s.down*=1+trunk*(male?0:.04f);s.up*=1+.12f*kid*head;
  s.top*=(male?1.10f:.96f);
  s.down+=.007f*pulse*sm(.36f,.45f,s.x)*sm(.64f,.55f,s.x);
 }
 AxolotlShape o(body,18);
 // A meal is a quick gulp every two seconds. Now and then it yawns.
 const bool sip=encounter::drinking;const float eat=b.eat*alive*(1-.8f*go);
 const float bite=T*.52f+b.idle.seed,q=bite-fl(bite),gulp=eat*sm(.50f,.58f,q)*sm(.72f,.62f,q)*(sip?.35f:1);
 const float nap=T/17+b.idle.seed*3,y=nap-fl(nap),yawn=alive*(1-eat)*(1-go)*sm(.02f,.055f,y)*sm(.12f,.08f,y);
 const float gape=dead?.05f:.62f*gulp+.34f*yawn;
 const float beat=a.phase*3.1f+alive*(T*.8f+.3f*sin1(T*.43f+own))+own;
 auto look=encounter::gaze(a.x,a.y,a.heading,a.id);
 const float yaw=alive*mx(-.60f,mn(.60f,look.angle*.6f+headTurn*.8f))*(1-eat);
 // On its feet the trunk bends from side to side to lengthen the step, and
 // the tail follows. Swimming, one wave runs back along it.
 const float stir=T*.7f+own,calm=(1-go)*alive;
 static constexpr float at[]={-1.27f,-.80f,-.27f,.05f,.30f,.45f};
 const float step[]={.34f*m.wave(1,-.20f)+calm*(.30f*sin1(stir-1.6f)+.5f*(b.idle.seed-.5f)),.10f*m.wave(1,.02f)+calm*(.14f*sin1(stir-.8f)+.35f*(b.idle.seed-.5f)),-.17f*m.wave(1,.25f),0,-.13f*m.wave(1,0),-.03f*m.wave(1,0)};
 const float sink=.072f*mx(rest*(1-swim),1-alive),nod=-.27f*eat*(1-.35f*swim)-.05f*gulp+.10f*yawn+.03f*rest;
 o.lay([&](float x){
  const float s=.77f-x,wave=mix(.05f,.80f,sm(.35f,1.75f,s))*mix(.22f,1,go)*sin1(3.9f*s-beat);
  return ease*mix(curve(step,at,6,mn(.45f,x)),wave,swim)+yaw*sm(.20f,.42f,x);
 },[&](float x){
  // Never into the ground, wherever it lies.
  const float low=o.size(3,x)+o.size(5,x)-o.size(0,x)+.008f;
  float z=mx(-sink,mix(low,-1.f,swim))+.05f*ease*eat*(1-swim)*sm(-.3f,.3f,x)*-1.f+nod*mx(0,x-.36f);
  z+=swim*(.016f*sin1(T*1.15f+own)-calm*.16f*sm(0,-1.2f,x)+go*.02f*sin1(beat));
  return z+.004f*b.idle.breath*calm+.006f*m.wave(2,.1f)*(1-swim);
 });
 static constexpr U dye[4][6]={ // Back, belly, fin, gill threads, fingertips, eye.
  {0xf0a9b4,0xf4d0cc,0xf6d3d3,0xcf3452,0xe5808f,0x1b1420},{0xe6b252,0xf0dca4,0xf4dda0,0xe2694f,0xf0a27a,0x4c1f1c},
  {0x55563a,0x8b8a68,0x86815a,0x7a2f3e,0x3a3a2a,0x14110e},{0xe0d1cd,0xefe6e0,0xf3d6d5,0xe2697c,0xf3b6b9,0x15131c}};
 V back=rgb(dye[form][0]);const V belly=rgb(dye[form][1]),fin=rgb(dye[form][2]),red=rgb(dye[form][3]),tip=rgb(dye[form][4]),ink=rgb(dye[form][5]);
 back=mix(back,form==2?rgb(0x3f452f):belly,.35f*tone);
 const V lip=form==2?back*.45f:mix(back,red*.7f,.62f),flesh=rgb(0xc9566a);
 auto coat=[&](const Spot &s){
  const float h=ab(s.top);
  V c=mix(back,belly,edge(.05f,-.75f,s.top>1?1:s.top));
  // Blood shows through at the cheeks, where the gills begin.
  if(form!=2)c=mix(c,red,.17f*sm(.36f,.43f,s.x)*sm(.60f,.46f,s.x)*sm(.8f,.1f,h));
  else if(!b.far)c=c*(1+.50f*(blot(s.x,s.side*.12f,s.z,.06f,3)-.5f));
  if(h>1)c=mix(c,fin,h-1);
  return mix(c,mix(lip,flesh,sat(gape*5)),s.y);
 };
 V color;
 if(bonds::collared(color)){
  open(b.far?8:16);
  for(int i=0;i<4;i++){const float x=.335f+(i==0?-.026f:i==1?-.019f:i==2?.019f:.026f),e=i%3?.017f:.003f;const AxolotlPlace c=o.on(x);ring(c.at(0,o.size(0,x)),c.side,c.up,o.size(1,x)+e,o.size(2,x)+o.size(4,x)+e,o.size(3,x)+e,{});}
  stitch([&](const Spot&){return color;},false,false);
  const auto low=o.skin(.335f,-PI*.5f,.017f,color);bonds::buckle(low.p,low.p.z+.35f*k,.024f);
 }
 static constexpr float mx0[]={.50f,.56f,.60f,.645f,.69f,.735f,.762f,.770f},ml[]={0,.17f,-.03f,-.22f,-.27f,-.13f,0,0};
 const AxolotlMouth mouth{mx0,ml,8,.565f,.50f,gape};
 axolotlSkin(o,mouth,b.close?16:b.near?12:crowdLOD>1?4:8,b.near?2:1,b.near?2:1,b.far?crowdLOD>1?4:2:1,.05f+.06f*swim*go,-beat*1.3f,coat);
 // Speckles: many on the wild form, a few freckles on some of the others.
 const int dots=form==2?32:tone>.55f?16:0;
 if(b.near&&dots){
  Fans f(4);
  for(int i=0;i<dots;i++){
   const U n=id+U(i*31);const float x=mix(form==2?-.95f:.05f,.68f,(i+rand1(n))/dots),t=PI*.5f+(rand1(n+1)-.5f)*(form==2?x<-.3f?3.4f:2.6f:1.7f),r=mix(.006f,.0135f,rand1(n+2)*rand1(n+3));
   if(x<0&&ab(t-PI*.5f)<.35f)continue;
   const V c=form==2?i%3?rgb(0x23251a):rgb(0xb9a65c):mix(back,rgb(0x4a3438),.55f);
   auto *rim=f.add(o.skin(x,t,.0035f,c));
   for(int e=0;e<=4;e++){const float g=TAU*(e%4)/4;rim[e]=o.skin(x+r*cos1(g),t+r*sin1(g)/mx(.05f,.5f*(o.size(1,x)+o.size(2,x))),.0022f,c);}
  }
 }
 // The eyes: tiny, dark, far apart and without lids.
 if(crowdLOD<2)for(int j=-1;j<=1;j+=2){
  const float r=(b.near?.0255f:.021f)*(1+.18f*kid);const auto e=o.skin(.605f,j>0?.62f:PI-.62f,-.004f,ink);const AxolotlPlace h=o.on(.605f);
  if(!b.near){oval(e.p,{r,r,r},ink,b.far?4:5);continue;}
  const V out=norm(e.n+norm(h.ahead)*.25f),up=norm(norm(h.up)-out*dot(norm(h.up),out)),fore=norm(h.ahead);
  const V X=axisX,Y=axisY,Z=axisZ;axisY=out*k;axisZ=up*k;axisX=cross(axisY,axisZ)*(1/k);
  oval(e.p-out*(k*r*.30f),{r*1.24f,r*.70f,r*1.24f},form==2?rgb(0xb8974a):mix(back,form==1?rgb(0xfff2c0):lip,.35f),6);
  oval(e.p,{r,r*.82f,r},ink,8);
  axisX=X;axisY=Y;axisZ=Z;
  oval(e.p+norm(out*.80f+up*.52f+fore*.22f)*(k*r*.80f),{r*.30f,r*.30f,r*.30f},rgb(0xffffff),5);
  if(b.close)oval(e.p+norm(out*.85f-up*.42f-fore*.30f)*(k*r*.82f),{r*.14f,r*.14f,r*.14f},rgb(0xe6d9e2),4);
  oval(o.skin(.752f,j>0?.85f:PI-.85f,0,ink).p,{.0055f,.0045f,.0045f},lip*.7f,4);
 }
 // Gills. They sway with a lag, and every few seconds flick back together.
 const float flap=T/5.3f+b.idle.seed*7,fq=flap-fl(flap),flick=alive*sm(0,.035f,fq)*sm(.14f,.035f,fq);
 static constexpr float G[3][7]={ // Root x, y, z, then ahead, out, up, and length.
  {.415f,.092f,.290f,-.42f,.62f,.86f,.300f},{.405f,.134f,.252f,-.52f,.92f,.36f,.330f},{.410f,.140f,.205f,-.52f,.95f,-.12f,.270f}};
 const AxolotlPlace nape=o.on(.41f);const V Fx=norm(nape.ahead),Fy=norm(nape.side),Fz=norm(nape.up);
 for(int j=-1;j<=1;j+=2)for(int i=0;i<(crowdLOD>1?2:3);i++){
  const float *g=G[i];V p[5];p[0]=nape.at(j*g[1]*(1+.10f*kid),g[2])+Fx*(k*(g[0]-.41f));
  const float len=g[6]*(1+.12f*kid)*k;
  for(int e=1;e<5;e++){
   const float v=(e-.5f)/4,sway=alive*(.13f*sin1(T*1.35f+own+i*.9f+j*.5f-1.5f*v)+.06f*m.wave(2,.2f*i-.3f*v))*(.3f+v);
   const float sweep=.55f*flick*(.4f+v)+swim*go*.95f+.10f*v+(dead?.5f:0);
   const V d=norm(Fx*(g[3]+.35f*sway-sweep)+Fy*(j*(g[4]-.10f*swim*go-.10f*v))+Fz*(g[5]*(1-.45f*swim*go)+sway+.38f*v*v-(dead?.5f*v:0)));
   p[e]=p[e-1]+d*(len*.25f);
  }
  axolotlGill(b,p,.0185f,.108f*(1+.10f*kid),mix(back,red,.35f),red);
 }
 // Thin legs with elbows and knees out to the side.
 const V limb=mix(back,belly,.25f),X=norm(axisX),Y=norm(axisY),Z=norm(axisZ);
 for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2){
  const bool fore=i>0;const float x=fore?.285f:-.285f,y=fore?.088f:.090f,z=fore?.165f:.160f,bone=fore?.128f:.136f;
  const AxolotlPlace r=o.on(x);const V hip=r.at(j*y,z),side=norm(r.side)*float(j),ahead=norm(r.ahead),up=norm(r.up);
  const Foot f=foot(m,i,j,.42f);
  V sole=pos(mix(fore?.335f:-.270f,fore?.36f:-.40f,rest)+f.reach,j*((fore?.255f:.262f)+.035f*rest),f.lift+.012f);
  if(!b.far)sole.z+=(a.swimming?swim<1&&b.near?mx(b.z-k*.1f,mn(b.z+k*.1f,axolotlBottom(sole))):b.z:legSupport(sole.x,sole.y,b.z,k*.22f))-origin.z;
  // Folded back along the body when it swims, spread and limp when it floats.
  const float drift=.018f*alive*sin1(T*1.1f+own+i+.7f*j);
  const V hang=hip+(side*.150f+ahead*((fore?.045f:-.075f)+drift)-up*(.095f-drift))*k,tuck=hip+(side*.050f-ahead*(.205f+.3f*drift)-up*.030f)*k;
  const float loose1=dead?1:swim;sole=mix(sole,mix(hang,tuck,go),loose1);
  const V d=sole-hip;const float len=root(dot(d,d)),most=1.96f*bone*k;if(len>most)sole=hip+d*(most/len);
  const V knee=bendAt(hip,sole,bone*k,bone*k,side*.85f+ahead*(fore?-.55f:.55f)*(1-loose1*go)+up*(.42f-.2f*loose1));
  care::segment(i,j,0,hip,knee);
  if(b.far)rod(hip,sole,k*.032f,k*.018f,limb,3);
  else{
   static constexpr float w[]={.050f,.037f,.029f,.026f,.0195f,.0175f,.0215f};const V J[]={hip,knee,sole};
   redEyedTreeFrogHose(b,J,3,w,7,b.near?6:3,b.near?5:4,[&](const Spot &s){return mix(mix(back,limb,sm(0,.3f,s.u)),tip,.30f*sm(.6f,1,s.u))*(1+.05f*s.top);},Z);
  }
  care::segment(i,j,1,knee,sole);
  const V flat=norm(X*(fore?.80f:.62f)+Y*(j*(fore?.60f:.78f))-Z*(.9f*f.fold)),trail=norm(norm(sole-knee)*.7f-ahead*(.6f*go)+side*.25f);
  axolotlHand(b,sole,norm(mix(flat,trail,loose1)),norm(mix(Z,up+side*.5f,loose1)),j,fore?4:5,fore?.082f:.090f,mix(limb,tip,.30f),tip);
  care::finishLeg();
 }
 origin=home;
}
}
