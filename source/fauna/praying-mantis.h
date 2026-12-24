#pragma once
#include "honeybee.h"
// Praying mantis. A long upright front body, a triangular head that turns to
// look at you, big pale eyes whose dark spot follows you, and spiny forelegs
// folded as if in prayer. It stands on its four thin hind legs.
namespace beasts {
// Turned about its own joint, which sits at a posed place.
RedKingCrabFrame prayingMantisJoint(const RedKingCrabFrame &f,V at,float down,float left=0){
 RedKingCrabFrame g=honeybeeTurn(f,{0,0,0},down,left);g.o=at;return g;
}
// Angles of a foreleg from straight ahead, up positive: hip piece, thigh and
// shin, then how far elbow, knee and claw stand out to the side.
struct PrayingMantisArm {float a[3],y[3];};
PrayingMantisArm prayingMantisReach(const PrayingMantisArm &a,const PrayingMantisArm &b,float u){
 PrayingMantisArm r;for(int i=0;i<3;i++){r.a[i]=mix(a.a[i],b.a[i],u);r.y[i]=mix(a.y[i],b.y[i],u);}return r;
}
// The dark spot of an insect's eye is wherever you look straight into it.
void prayingMantisPupil(Fans &fans,V c,V size,V out,float r,V col){
 const float k2=dot(axisZ,axisZ),k=root(k2);const V see=norm(::eye-modelTile-c);
 auto own=[&](V v){return V{dot(v,axisX)/k,dot(v,axisY)/k,dot(v,axisZ)/k};};
 const V o=norm(own(out));V v=own(see);v=norm(V{v.x*size.x,v.y*size.y,v.z*size.z});
 // It never slips behind the rim.
 const float d=dot(v,o);if(d<.45f){V s=v-o*d;s=s*(1/root(mx(.02f,dot(s,s))));v=norm(o*.45f+s*.89f);}
 auto on=[&](V q,float up){q=norm(q);return c+axisX*(q.x*(size.x+up))+axisY*(q.y*(size.y+up))+axisZ*(q.z*(size.z+up));};
 const V n=norm(on(v,0)-c);V s=cross(v,V{0,0,1});s=norm(dot(s,s)<.01f?V{0,1,0}:s);const V t=cross(v,s);
 auto *rim=fans.add({on(v,.0035f),n,col});
 for(int i=0;i<=6;i++){const float a=-TAU*(i%6)/6;rim[i]={on(v+s*(cos1(a)*r)+t*(sin1(a)*r*1.25f),.002f),n,col*1.3f};}
}
void draw92(const Call &a){
 Beast b=loose(a,.36f);
 const float k=b.k,own=TAU*b.idle.seed,go=b.move.go,kid=1-sm(.25f,.55f,a.self.grown);
 const bool dead=foldBody>0,male=a.self.male(),drink=encounter::drinking,herd=crowdLOD>1;
 if(!a.swimming)contact(a.x,a.y,.62f*k,.34f*k,a.d,a.z,rgb(0x3c4833),true);
 const float live=dead?0:1,rest=live*b.rest,meal=live*sat(b.eat)*(1-go),sip=drink?meal:0,eat=meal-sip;
 // A meal: both forelegs shoot out, snap shut and bring the catch to the mouth.
 float p=T*.19f+b.idle.seed;p-=fl(p);
 const float reach=eat*sm(.05f,.105f,p)*(1-sm(.12f,.17f,p)),hold=eat*sm(.125f,.20f,p)*(1-sm(.88f,.97f,p)),chew=hold*sin1(T*9);
 const float wash=live*(1-meal)*(1-go)*(1-rest)*sm(.45f,.8f,sin1(T*.43f+own)),rub=sin1(T*5.5f+own);
 const int paw=sin1(T*.215f+.5f*own)>0?1:-1;
 // It rocks like a leaf in the wind, in gusts and with each step.
 const float calm=(1-.6f*rest)*(1-eat)*live*(a.mounted?.3f:1),gust=.35f+.65f*sm(-.3f,.7f,sin1(T*.31f+own));
 const float rock=calm*gust*(sin1(T*2.3f+own)+.35f*sin1(T*4.9f+own));
 RedKingCrabFrame body=redKingCrabStand(b,dead?.05f:.17f*rest+.05f*sip+.03f*reach,.05f*reach);
 body.o=body.o+body.Y*(.034f*rock)+body.X*(.016f*calm*gust*sin1(T*1.7f+own)+.022f*b.move.wave(2,.1f)+.05f*reach);
 const float lean=dead?.35f:mix(.95f-.40f*rest+.03f*rock-.20f*reach+.04f*b.move.wave(2,.3f)+.02f*b.idle.breath,-.22f,sip);
 const RedKingCrabFrame chest=prayingMantisJoint(body,body.at({.075f,0,.345f}),-lean,.05f*rock);
 const float pump=live*sin1(T*1.9f+own);
 const RedKingCrabFrame rear=honeybeeTurn(body,{.02f,0,.33f},.50f*kid*live+.015f*pump-(dead?.25f:.03f*go)-.05f*rest,-.03f*rock,1+.008f*pump);
 // The head turns, tips and looks about.
 const auto look=encounter::gaze(a.x,a.y,a.heading,a.id);
 const float s1=sin1(T*.61f+own),s2=sin1(T*.83f+1.7f*own),free=live*(1-look.weight)*(1-meal)*(1-wash)*(1-.7f*go);
 const float yaw=mx(-1.35f,mn(1.35f,live*(1-meal)*look.angle*.95f+free*.75f*(sm(.2f,.45f,s1)-sm(.2f,.45f,-s1))+.35f*headTurn*live+.16f*wash*paw));
 const float tip=live*(1-meal)*.24f*(sm(.25f,.5f,s2)-sm(.25f,.5f,-s2))+.16f*wash*paw;
 RedKingCrabFrame head=prayingMantisJoint(body,chest.at({.468f,0,0}),dead?.5f:-.10f+.16f*rest+.24f*hold+.05f*chew+.18f*wash+.05f*wash*rub,yaw);
 {const V y=head.Y,z=head.Z;head.Y=y*cos1(tip)+z*sin1(tip);head.Z=z*cos1(tip)-y*sin1(tip);}
 {const float g=1+.18f*kid+(male?-.05f:0);head.X=head.X*g;head.Y=head.Y*g;head.Z=head.Z*g;}
 // Most are green, some are the brown of dry grass.
 const bool brown=rand1(U(b.idle.seed*65536)+92)<.3f;
 const V skin=mix(rgb(brown?0x9c7a4b:0x7fb535),rgb(brown?0xb99a68:0xa3cc58),.6f*kid),pale=rgb(brown?0xcdb78c:0xbfd987),deep=rgb(brown?0x6b4f30:0x4f8a26),
  leaf=rgb(brown?0x8a6a3e:0x68a62c),rim=rgb(brown?0xd3bd8f:0xd3e58e),foot=rgb(brown?0x5f452c:0x7d8a3c),ink=rgb(0x2a1c18);
 auto coat=[&](const Spot &s){return mix(mix(skin,deep,.30f*sm(.5f,1,s.top)),pale,.75f*sm(.1f,-.8f,s.top));};
 // ---- Abdomen and wings. A female is plump, a male slim with longer wings.
 static constexpr Station plump[]={{-.76f,.335f,.022f,.018f,.020f},{-.72f,.332f,.062f,.036f,.045f},{-.60f,.326f,.118f,.060f,.090f},{-.42f,.320f,.146f,.074f,.120f},{-.22f,.322f,.122f,.072f,.105f},{-.06f,.330f,.082f,.066f,.082f},{.07f,.335f,.060f,.055f,.062f}};
 static constexpr float cut[]={-.66f,-.56f,-.455f,-.35f,-.245f,-.14f};
 const float slim=male?.60f:mix(1.12f,.72f,kid),L=(male?.89f:.76f)*mix(1,.30f,kid);
 Station tail[7];float X[7],Z[7],W[7],Up[7];
 for(int i=0;i<7;i++){Station s=plump[i];const float f=mix(slim,1,sm(-.12f,.05f,s.x));s.w*=f;s.down*=mix(1,f,.8f);tail[i]=s;X[i]=s.x;Z[i]=s.z;W[i]=s.w;Up[i]=s.up;}
 {
  RedKingCrabOn on(rear);
  auto plates=[&](const Spot &s){
   V c=coat(s);int i=0;while(i<5&&s.x>cut[i])i++;
   if(b.near)c=mix(c,deep,.42f*sm(.035f,.0f,cut[i]-s.x)*sm(-.03f,.0f,cut[i]-s.x));
   return b.far?mix(c,leaf,sm(.2f,.6f,s.top)*(1-kid)):c;
  };
  if(b.far)shell(b,tail,7,plates);else honeybeeBands(b,tail,7,cut,6,plates);
  if(b.near)for(int j=-1;j<=1;j+=2)rod(pos(-.735f,.022f*j,.335f),pos(-.815f,.060f*j,.355f),k*.011f,k*.003f,skin,4);
  if(!b.far)for(int j=-1;j<=1;j+=2){
   auto at=[&](float t,float u){
    const float x=.055f-L*t,w=(curve(W,X,7,x)*1.03f+.016f)*(1-.92f*sq(sm(.62f,1,t)));
    return pos(x,j*mix(-.012f,w,u),curve(Z,X,7,x)+curve(Up,X,7,x)+.014f+(j>0?.005f:0)-.62f*w*u*u-.012f*sm(.8f,1,t));
   };
   const int rows=b.close?9:b.near?7:4,cols=b.near?4:2;const V up=norm(axisZ),out=norm(axisY)*float(j);
   for(int face=b.near?-1:1;face<=1;face+=2){
    const bool flip=j*face>0;
    for(int r=0;r<=rows;r++)for(int i=0;i<=cols;i++){
     const float t=float(r)/rows,u=float(i)/cols;
     V c=mix(leaf,deep,.35f*sm(.5f,0,u)+.12f*sin1(21*t+4*u));c=mix(c,skin,.5f*sm(.4f,.8f,u));
     morphoNet[r*(cols+1)+(flip?cols-i:i)]={at(t,u)+up*(k*.003f*face),norm(up*(1.f*face)+out*(.95f*u*face)),mix(c,rim,.85f*sm(.76f,1,u))};
    }
    morphoLay(cols,rows,false,false);
   }
   if(b.close){
    // Veins: one long one, and side veins that slant back from it.
    int m=0;
    for(int i=0;i<14;i++){
     // They run along the edges of the faces, so none sinks in.
     const float t0=(i<8?i:i-7)/9.f,t1=t0+1/9.f,u0=.5f,u1=i<8?.5f:.25f;
     const V p0=at(t0,u0),p1=at(t1,u1),n=norm(up+out*.5f),w=norm(cross(p1-p0,n))*(k*.0026f),h=n*(k*.0065f);
     const V hue=mix(leaf,rim,.6f);morphoNet[m++]={p0-w+h,n,hue};morphoNet[m++]={p0+w+h,n,hue};morphoNet[m++]={p1-w+h,n,hue};morphoNet[m++]={p1+w+h,n,hue};
    }
    morphoLay(1,m/2-1,true,false);
   }
  }
 }
 // ---- The middle, and the long neck-like front body with its raised edges.
 if(!b.far){
  static constexpr Station middle[]={{-.12f,.330f,.050f,.045f,.055f},{-.06f,.328f,.080f,.062f,.082f},{.02f,.330f,.080f,.062f,.080f},{.08f,.338f,.066f,.056f,.066f},{.125f,.350f,.034f,.034f,.034f}};
  RedKingCrabOn on(body);shell(b,middle,5,coat,5,10);
 }
 {
  static constexpr Station front[]={{-.03f,0,.040f,.036f,.036f},{.03f,-.004f,.052f,.040f,.042f},{.12f,-.004f,.036f,.031f,.034f},{.22f,0,.034f,.029f,.032f},{.295f,.002f,.054f,.036f,.042f},{.36f,.002f,.050f,.034f,.040f},{.43f,0,.031f,.027f,.029f},{.475f,0,.022f,.022f,.022f}};
  RedKingCrabOn on(chest);const RedKingCrabShell shield(front,8);
  shield.strap(b,.425f,.020f);
  shield.draw(b,[&](const Spot &s){V c=coat(s);c=mix(c,deep,.45f*sm(.95f,1,s.top));return mix(c,rim,.55f*sm(.80f,1,ab(s.side)));},11,11);
 }
 // ---- Head
 const V stare=rgb(brown?0xb89a68:0x9fc25c);
 {
  static constexpr Station face[]={{-.068f,.030f,.050f,.028f,.028f},{-.052f,.034f,.104f,.046f,.044f},{-.012f,.038f,.128f,.060f,.052f},{.040f,.042f,.098f,.058f,.048f},{.095f,.046f,.062f,.048f,.040f},{.145f,.048f,.041f,.038f,.034f},{.178f,.046f,.022f,.022f,.022f}};
  RedKingCrabFrame down=head;down.X=head.Z*-1.f;down.Z=head.X;
  RedKingCrabOn on(down);
  shell(b,face,7,[&](const Spot &s){V c=mix(skin,pale,.65f*sm(.02f,.12f,s.x)*sm(0,.6f,s.top)+.25f*sm(.3f,1,s.top));return mix(c,deep,.40f*sm(.150f,.178f,s.x));},10,12);
 }
 {
  RedKingCrabOn on(head);Fans spot(6);
  const V size={.066f,.060f,.082f};
  if(!herd)for(int j=-1;j<=1;j+=2){
   const V c=pos(.050f,.122f*j,.026f),out=axisY*float(j)+axisX*.55f+axisZ*.15f;
   if(b.far){oval(c,size*.92f,stare,4);continue;}
   honeybeeEye(b,c,size,out,stare);
   // The socket closes the eye from behind.
   if(b.near)oval(c-axisY*(.006f*j),size*.93f,skin,7);
   prayingMantisPupil(spot,c,b.near?size:size*.94f,out,b.near?.24f:.30f,ink);
   const float feel=live*(.05f*sin1(T*1.9f+own+2.1f*j)+.10f*b.idle.twitch(j)),len=male?1.15f:.92f;
   const V q[]={pos(.090f,.030f*j,.052f),pos(.135f,.046f*j,.105f),pos(.10f+.13f*len,j*(.085f+.3f*feel),.105f+.10f*len+.4f*feel),pos(.10f+.29f*len,j*(.13f+.7f*feel),.105f+.13f*len+feel),pos(.10f+.46f*len,j*(.17f+feel),.105f+.08f*len+1.5f*feel)};
   static constexpr float r[]={.012f,.008f,.0065f,.005f,.003f};
   const V hue=mix(skin,foot,.6f);
   if(b.near)hose(q,r,5,[&](const Spot &){return hue;},4);else rod(q[0],q[4],k*.007f,k*.004f,hue,3);
   if(!b.near)continue;
   // Jaws and the little feelers beside the mouth.
   const float bite=.012f*chew;
   rod(pos(.078f,j*(.030f+bite),-.135f),pos(.074f,j*(.008f+bite),-.186f),k*.016f,k*.006f,mix(deep,ink,.25f),5);
   rod(pos(.060f,.030f*j,-.145f),pos(.092f,j*(.036f+bite),-.205f-.6f*bite),k*.007f,k*.004f,pale,4);
  }
 }
 // ---- Forelegs
 static constexpr PrayingMantisArm pray={{-1.13f,.84f,-2.04f},{.078f,.066f,.050f}},shoot={{-.38f,.14f,-.22f},{.075f,.070f,.060f}},
  feed={{-1.00f,.98f,-2.32f},{.095f,.066f,.040f}},groom={{-.72f,1.42f,-2.22f},{.085f,.022f,.030f}},floor={{-.25f,-.10f,-1.25f},{.110f,.120f,.125f}};
 static constexpr RedKingCrabSpine thorns[]={{1.22f,-1.15f,.030f},{1.38f,-1.95f,.034f},{1.52f,-1.15f,.044f},{1.66f,-1.95f,.034f},{1.80f,-1.15f,.030f},{2.25f,-1.25f,.018f},{2.42f,-1.85f,.020f},{2.58f,-1.25f,.022f},{2.74f,-1.85f,.024f}};
 Fans fine(3);
 for(int j=-1;j<=1;j+=2){
  const float beat=live*calm*.05f*sin1(T*1.3f+own+j);
  PrayingMantisArm q=prayingMantisReach(prayingMantisReach(pray,feed,hold),shoot,reach);
  if(j==paw)q=prayingMantisReach(q,groom,wash);
  q=prayingMantisReach(q,floor,sip);q.a[0]+=beat+.20f*rest*(1-meal);q.a[1]-=beat+.10f*b.move.wave(1,j*.25f)-(j==paw?.10f*wash*rub:0);
  static constexpr float len[]={.185f,.285f,.180f};
  V J[4];J[0]=chest.at({.315f,j*.034f,-.018f});V c=J[0]-body.Y*(j*.034f);
  for(int i=0;i<3;i++){c=c+(body.X*cos1(q.a[i])+body.Z*sin1(q.a[i]))*len[i];J[i+1]=c+body.Y*(j*q.y[i]);}
  const V d=J[3]-J[0],up=cross(cross(d,body.Y),d);
  auto hue=[&](const Spot &s){
   // The inner side of thigh and shin is yellow.
   V v=mix(skin,pale,.35f*sm(.2f,-.8f,s.top)+(s.u>1?.45f*sm(.1f,.9f,-s.side*j):0));
   return mix(v,ink,.80f*sm(2.80f,3,s.u));
  };
  if(b.far){const V K[]={J[0],J[1],J[2],J[3]};static constexpr float r[]={.030f,.034f,.036f,.022f,.020f,.006f};
   redKingCrabLimb(b,K+herd,r+2*herd,herd?1:3,up,hue,3,1,1.5f);continue;}
  static constexpr float r[]={.029f,.024f,.034f,.019f,.017f,.007f};
  redKingCrabLimb(b,J,r,3,up,hue,b.near?6:4,b.near?4:2,1.45f,.004f,b.close?&fine:nullptr,thorns,9,rim,ink);
  if(b.near){
   const float bend=q.a[2]+1.25f*(1-reach);const V m=mix(J[2],J[3],.86f)+body.Y*(j*.012f),e=m+(body.X*cos1(bend)+body.Z*sin1(bend))*.10f+body.Y*(j*.012f);
   rod(m,e,k*.007f,k*.004f,foot,4);
  }
 }
 // The catch, held between the claws.
 if(b.near&&eat>0){const float g=hold;oval(head.at({.115f,0,-.215f}),{.036f*g,.052f*g,.030f*g},rgb(0x8a6b4a),4);}
 // ---- Four walking legs
 static constexpr RedKingCrabLeg legs[]={
  {{.055f,.058f,.292f},{.300f,.390f,.004f},{.330f,.360f,.004f},.32f,.33f,.13f,.22f,.004f,.75f,{.024f,.015f,.013f,.012f,.012f,.010f,.010f,.005f},.006f,{.05f,.35f,1}},
  {{-.055f,.060f,.290f},{-.430f,.400f,.004f},{-.450f,.360f,.004f},.37f,.39f,.14f,.22f,.004f,.75f,{.025f,.015f,.013f,.012f,.012f,.010f,.010f,.005f},.006f,{-.10f,.35f,1}}};
 auto limb=[&](const Spot &s,int,int){V c=mix(skin,pale,.35f*sm(.2f,-.8f,s.top));const float n=s.u-fl(s.u+.5f);if(b.near)c=mix(c,deep,.45f*sm(.10f,.0f,ab(n))*sm(.5f,.8f,s.u));return mix(c,foot,.75f*sm(2.6f,3.3f,s.u));};
 if(b.far){
  int m=0;const V up=norm(axisZ);
  for(int i=0;i<2;i++)for(int j=-1;j<=1;j+=2){
   const V s=legs[i].stand,h=body.at(legs[i].root,j),t=pos(s.x+.12f*b.move.wave(1,.5f*((i+(j>0))&1)),j*s.y,s.z),n=mix(h,t,.55f)+axisZ*.25f,w=(axisX+axisZ*.8f)*.013f;
   const V K[]={h,n,t};for(int g=0;g<2;g++)for(int e=-1;e<=1;e+=2)for(int v=0;v<4;v++)morphoNet[m++]={K[g+v/2]+w*float(v&1?e:-e),up,skin*.9f};
  }
  morphoLay(1,m/2-1,true,false);
 }else{Beast l=b;l.close=false;redKingCrabLegs(l,body,legs,2,limb,{0,0,.085f,.36f});}
}
}
