#pragma once
#include "blue-morpho.h"
#include "red-king-crab.h"
// Honeybee. Golden fur, an amber abdomen with dark bands, big dark eyes and
// clear wings. The first of the insects: bumblebee, hornet, dragonflies,
// beetles and ants fill in a HoneybeeKind and call honeybee().
namespace beasts {
// A cross row of a wing: how far out (0 to 1), its front and its rear edge.
struct HoneybeeRow {float y,lead,trail;};
// A vein from y, u to y1, u1, where u is 0 at the front edge and 1 at the rear.
struct HoneybeeVein {float y,u,y1,u1,w;};
struct HoneybeeWing {
 V hinge;float span;
 const HoneybeeRow *row;int rows;
 const HoneybeeVein *vein;int veins;
 V fold,across;          // Where its tip and its front edge point at rest.
 float lag=0;            // How far it beats behind the forewing.
};
// Tufts of fur on part 0 the abdomen, 1 the thorax or 2 the head.
struct HoneybeeFuzz {int part;float from,to;int n;float len,wide;};
struct HoneybeeKind {
 // Stations from tail to head, all on the resting body.
 const Station *abdomen;int nAbdomen;
 const Station *thorax;int nThorax;
 const Station *head;int nHead;
 V waist,neck;           // Where abdomen and head turn.
 const float *cut;int cuts; // Places along the abdomen where the colour changes sharply.
 V eyeAt,eyeSize;U eye;  // Left eye.
 V feeler[3];float feelerWide; // Foot, elbow and tip of the left feeler.
 V mouth;float tongue,jaw;     // jaw is the length of the mandibles.
 const RedKingCrabLeg *leg;    // stand is where a toe hangs in flight, sleep where it is planted.
 const HoneybeeWing *wing;int wings; // Pairs.
 const HoneybeeFuzz *fuzz;int fuzzes;
 U glass,veins;
 float sting=0,pollen=0;
 float tempo=46,beat=.95f,lift=.22f; // Wing beats: speed, swing and middle, in radians.
 bool flies=true,cleans=true;  // One that never flies stands on `stand`.
};
// The three posed parts, for horns and other things of its own.
struct HoneybeePose {RedKingCrabFrame body,rear,head;float air;};
// The frame turned about a place on the resting body, nose down and to the left.
RedKingCrabFrame honeybeeTurn(const RedKingCrabFrame &f,V at,float down,float left=0,float size=1){
 RedKingCrabFrame g;const V x=f.X*cos1(left)+f.Y*sin1(left);
 g.Y=f.Y*cos1(left)-f.X*sin1(left);g.X=x*cos1(down)-f.Z*sin1(down);g.Z=f.Z*cos1(down)+x*sin1(down);
 g.X=g.X*size;g.o=f.at(at)-g.X*at.x-g.Y*at.y-g.Z*at.z;return g;
}
// How many cuts lie behind x. Odd and even ones take turns in colour.
int honeybeeBand(const float *cut,int n,float x){int i=0;while(i<n&&x>cut[i])i++;return i;}
// A skin with sharp cross bands: two rings at every cut.
ONE_COPY void honeybeeBands(const Beast &b,const Station *s,int n,const float *cut,int cuts,Dye paint){
 // From afar neighbouring bands run together.
 if(b.far){shell(b,s,n,[&](Spot e){const V c=paint(e);e.x+=.055f;return mix(c,paint(e),.5f);});return;}
 float X[14],Z[14],W[14],Up[14],Dn[14];
 for(int i=0;i<n;i++){X[i]=s[i].x;Z[i]=s[i].z;W[i]=s[i].w;Up[i]=s[i].up;Dn[i]=s[i].down;}
 const float a=X[0],l=X[n-1]-a;
 auto hoop=[&](float x,float g){
  const float z=curve(Z,X,n,x);
  ring(pos(x,0,z),axisY,axisZ,g*curve(W,X,n,x),g*curve(Up,X,n,x),g*curve(Dn,X,n,x),{(x-a)/l,x,0,z,0,0});
 };
 open(b.near?9:6);hoop(a,1);
 if(!b.near){
  // Further off one ring in the middle of each band.
  for(int i=0;i<=cuts;i++)hoop(.5f*((i?cut[i-1]:a)+(i<cuts?cut[i]:X[n-1])),1);
  hoop(X[n-1],1);stitch(paint);return;
 }
 // Each plate reaches a little over the one behind it.
 for(int i=0;i<cuts;i++){hoop(cut[i]-.004f,.985f);hoop(cut[i]+.004f,1.015f);}
 for(int i=1;i<4;i++)hoop(mix(cuts?cut[cuts-1]:a,X[n-1],i/3.f),1);
 stitch(paint);
}
// A compound eye: a glossy dome, longer than wide. out is where it looks.
ONE_COPY void honeybeeEye(const Beast &b,V c,V size,V out,V col){
 if(crowdLOD>1)return;
 if(!b.near){oval(c,size*(b.far?.70f:.92f),b.far?col*1.35f:col,6);return;}
 const int n=b.close?10:9;const V o=norm(out),u=norm(axisZ-o*(dot(axisZ,o)/dot(axisZ,axisZ)*dot(o,o))),l=cross(u,o);
 const V lamp=norm(u*.75f+o*.7f+norm(axisX)*.2f);
 for(int r=0;r<=4;r++)for(int i=0;i<=n;i++){
  const float t=TAU*(i%n)/n,g=.43f*r;const V d=o*cos1(g)+(l*cos1(t)+u*sin1(t))*sin1(g);
  const V p=axisX*(dot(d,norm(axisX))*size.x)+axisY*(dot(d,norm(axisY))*size.y)+axisZ*(dot(d,norm(axisZ))*size.z);
  morphoNet[r*(n+1)+i]={c+p,d,col*(((i%n+r)&1?.82f:1.12f)+1.1f*sq(sq(sat(dot(d,lamp))))+.5f*sat(-d.z))};
 }
 morphoLay(n,4,false,true);
 auto shine=[&](V d,float r){
  d=norm(d);const V p=axisX*(dot(d,norm(axisX))*size.x)+axisY*(dot(d,norm(axisY))*size.y)+axisZ*(dot(d,norm(axisZ))*size.z);
  oval(c+p*.95f,{r,r,r*1.2f},rgb(0xffffff),5);
 };
 shine(o*.75f+u*.62f+norm(axisX)*.30f,size.z*.15f);
 if(b.close)shine(o*.8f-u*.42f+norm(axisX)*.45f,size.z*.07f);
}
// Fur over a run of stations, lying back.
ONE_COPY void honeybeeFur(Fans &fans,const Station *s,int n,const HoneybeeFuzz &q,Dye coat){
 float X[14],Z[14],W[14],Up[14],Dn[14];
 for(int i=0;i<n;i++){X[i]=s[i].x;Z[i]=s[i].z;W[i]=s[i].w;Up[i]=s[i].up;Dn[i]=s[i].down;}
 for(int i=0;i<q.n;i++){
  const float t=2.39996f*i,c=cos1(t),h=q.part>1?ab(sin1(t)):sin1(t),x=mix(q.from,q.to,rand1(U(i*7+q.part*131+1)));
  const float w=curve(W,X,n,x),z=curve(Z,X,n,x),v=curve(h>0?Up:Dn,X,n,x);
  const V col=coat({0,x,w*c,z+v*h,c,h});
  // Two faces lit like the skin they grow from, so only the outline is shaggy.
  const float k=root(dot(axisX,axisX));const V o=pos(x,w*c*.96f,z+v*h*.96f),n=norm(axisY*(c/w)+axisZ*(h/v)),d=norm(n*(.75f+.2f*sin1(5*t))-axisX*(.7f/k)),e=norm(cross(d,n));
  auto *rim=fans.add({o+d*(k*q.len*(.7f+.5f*rand1(U(i+50)))),n,col*1.10f});
  rim[0]={o+e*(k*q.wide),n,col};rim[1]={o+n*(k*q.wide*.7f),n,col};rim[2]={o-e*(k*q.wide),n,col};
 }
}
// How a wing lies at a moment p of the beat: along it, across it, upward.
struct HoneybeeBlade {V o,D,C,N;float bend;};
HoneybeeBlade honeybeeBlade(const HoneybeeKind &q,const HoneybeeWing &w,const RedKingCrabFrame &f,int j,float p,float air,float amp){
 p-=w.lag;
 const float a=q.lift+q.beat*amp*cos1(p),turn=.12f+.22f*sin1(p),twist=-.55f*sin1(p)*amp;
 const V side=f.Y*float(j),out=side*cos1(a)+f.Z*sin1(a),up=f.Z*cos1(a)-side*sin1(a);
 const V D0=out*cos1(turn)-f.X*sin1(turn),C0=(f.X*cos1(turn)+out*sin1(turn))*cos1(twist)+up*sin1(twist);
 auto lay=[&](V v){return f.X*v.x+side*v.y+f.Z*v.z;};
 HoneybeeBlade r;const float k=root(dot(f.Z,f.Z));
 r.o=f.at(w.hinge,j);r.D=norm(mix(norm(lay(w.fold)),norm(D0),air))*k;
 V c=mix(norm(lay(w.across)),norm(C0),air);c=norm(c-r.D*(dot(c,r.D)/(k*k)));
 r.C=c*k;r.N=cross(c,norm(r.D))*(k*(j>0?1.f:-1.f));r.bend=.10f*sin1(p)*amp*air;
 return r;
}
// Clear wings with veins. At rest what lies under them shines through, and in
// flight each one leaves pale streaks where it has just been.
ONE_COPY void honeybeeWings(const Beast &b,const HoneybeeKind &q,const RedKingCrabFrame &f,float air,float time,float amp,Dye under){
 const V glass=rgb(q.glass),line=rgb(q.veins);
 float X[14],W[14];for(int i=0;i<q.nAbdomen;i++){X[i]=q.abdomen[i].x;W[i]=q.abdomen[i].w;}
 const float kk=1/dot(axisZ,axisZ);
 for(int j=-1;j<=1;j+=2)for(int e=0;e<q.wings;e++){
  const HoneybeeWing &w=q.wing[e];const HoneybeeBlade s=honeybeeBlade(q,w,f,j,time,air,amp);
  const int cols=b.near?2:1,rows=b.near?w.rows-1:crowdLOD>1?2:3;
  float Y[14],L[14],R[14];for(int i=0;i<w.rows;i++){Y[i]=w.row[i].y;L[i]=w.row[i].lead;R[i]=w.row[i].trail;}
  auto at=[&](const HoneybeeBlade &s,float y,float u){
   const float c=mix(curve(L,Y,w.rows,y),curve(R,Y,w.rows,y),u);
   return s.o+s.D*(y*w.span)+s.C*c+s.N*(.10f*c*(1-ab(2*u-1))*.5f-s.bend*y*y+(j>0?.006f:0)-.012f*e);
  };
  for(int face=-1;face<=1;face+=2){
   const bool flip=j*face<0;const V n=norm(norm(s.N)*(.45f*face)+norm(f.Z)*.7f);
   for(int r=0;r<=rows;r++)for(int i=0;i<=cols;i++){
    const float y=b.near?Y[r]:float(r)/rows,u=float(i)/cols;const V p=at(s,y,u),d=p-f.o;
    const float x=dot(d,f.X)*kk,v=ab(dot(d,f.Y))*kk;
    V c=mix(glass,glass*.80f,u*(1-y));c=mix(c,rgb(0xb5d2d0),.35f*sm(.3f,.9f,y));
    const float over=(1-air)*sm(1.05f,.75f,v/mx(.01f,curve(W,X,q.nAbdomen,x)));
    if(x<X[q.nAbdomen-1]&&x>X[0])c=mix(c,under({0,x,0,0,0,1}),.50f*over);
    morphoNet[r*(cols+1)+(flip?cols-i:i)]={p+norm(s.N)*(face*.0015f*b.k),n,c};
   }
   morphoLay(cols,rows,false,false);
   if(!b.near)continue;
   int m=0;
   for(int i=0;i<w.veins;i++){
    const HoneybeeVein &v=w.vein[i];const V a=at(s,v.y,v.u),z=at(s,v.y1,v.u1);
    const V wide=norm(cross(z-a,s.N))*(b.k*v.w*(flip?-1:1)),up=norm(s.N)*(b.k*.005f*face);
    morphoNet[m++]={a-wide+up,n,line};morphoNet[m++]={a+wide+up,n,line};
    morphoNet[m++]={z-wide*.6f+up,n,line};morphoNet[m++]={z+wide*.6f+up,n,line};
   }
   if(m)morphoLay(1,m/2-1,true,false);
  }
  if(!b.near||e||!q.flies)continue;
  int m=0;
  for(int g=1;g<4;g++){
   const HoneybeeBlade o=honeybeeBlade(q,w,f,j,time-.42f*g,air,amp);
   for(int i=0;i<3;i++)for(int face=0;face<2;face++)for(int r=0;r<2;r++)for(int z=0;z<2;z++){
    const V p=at(o,mix(r?.99f-.05f*i:.12f,.6f,1-air),.05f+.40f*i+((z>0)!=(face>0)?.13f:0)*air);
    morphoNet[m++]={p,norm(f.Z),mix(glass,rgb(0xa9bdc6),.33f*g)};
   }
  }
  morphoLay(1,m/2-1,true,false);
 }
}
// Any insect. coat paints the body: s.u is 0 on the abdomen, 1 on the thorax
// and 2 on the head, x, y, z the place at rest. limb paints the legs, where u
// counts their pieces: 0 thigh, 1 and 2 shin, 3 foot.
ONE_COPY HoneybeePose honeybee(const Call &a,Beast &b,const HoneybeeKind &q,Dye coat,LegDye limb){
 const float own=TAU*b.idle.seed,k=b.k;const bool dead=foldBody>0,rider=a.mounted||bonds::ridden();
 const float air=!q.flies||dead?0:1-b.rest,free=rider?0:air,calm=dead?0:1-air,eat=dead?0:sat(b.eat);
 const float time=T*q.tempo+a.phase*3+own;
 if(q.flies&&loft>=0&&loft<.12f&&a.d<18)contact(a.x,a.y,.45f*k,.32f*k,a.d,a.z,rgb(0x3c4833),true);
 // It hangs in the air: small bobs, a drift to the sides, the tail low.
 origin=origin+axisZ*(free*(.055f*sin1(T*2.6f+own)+.022f*sin1(T*5.9f+own)))+axisY*(free*.06f*sin1(T*1.3f+own));
 {const float up=air*(rider?.05f:.13f+.05f*sin1(T*1.7f+own));const V x=axisX;axisX=x*cos1(up)+axisZ*sin1(up);axisZ=axisZ*cos1(up)-x*sin1(up);}
 Beast s=b;s.z=origin.z;
 if(q.flies){s.move.go*=b.rest;s.move.sweep*=b.rest;}else s.rest=b.rest;
 HoneybeePose P;P.air=air;
 P.body=redKingCrabStand(s,q.flies?0:.5f*b.rest*q.leg[1].root.z,.07f*eat*calm);
 // The abdomen pumps, hangs in flight and dips now and then.
 const float pump=dead?0:sin1(T*mix(4.2f,7,air)+own);
 P.rear=honeybeeTurn(P.body,q.waist,-.20f*air-.02f*pump-(dead?.35f:0),.03f*air*sin1(T*2.1f+own),1+.022f*pump);
 const float clean=q.cleans?calm*(1-eat)*(1-s.move.go)*sm(.35f,.75f,sin1(T*.55f+own)):0,rub=sin1(T*7.f+own);
 P.head=honeybeeTurn(P.body,q.neck,.30f*eat+.10f*air+.22f*clean+(dead?.3f:0),(1-eat)*(1-clean)*(.10f*sin1(T*.8f+own)+.35f*headTurn));
 bonds::band(P.body.at(q.neck-V{.09f,0,0}),P.body.at(q.neck+V{.03f,0,0}),k*(q.thorax[q.nThorax-2].w+.030f),k,.45f);
 const Station *part[]={q.abdomen,q.thorax,q.head};const int many[]={q.nAbdomen,q.nThorax,q.nHead};
 const RedKingCrabFrame *frame[]={&P.rear,&P.body,&P.head};
 auto skin=[&](int i){return [&coat,i](Spot e){e.u=i;return coat(e);};};
 for(int i=0;i<3;i++){
  RedKingCrabOn on(*frame[i]);
  if(i)shell(b,part[i],many[i],skin(i),7,b.close?11:12);
  else honeybeeBands(b,part[0],many[0],q.cut,q.cuts,skin(0));
 }
 if(b.close){
  Fans fans(2);
  for(int i=0;i<q.fuzzes;i++){const int e=q.fuzz[i].part;RedKingCrabOn on(*frame[e]);honeybeeFur(fans,part[e],many[e],q.fuzz[i],skin(e));}
 }
 const V dark=limb({0,0,0,0,0,1},0,1);
 if(q.sting>0&&b.near){const Station &e=q.abdomen[0];rod(P.rear.at({e.x+.02f,0,e.z}),P.rear.at({e.x-q.sting,0,e.z-.2f*q.sting}),k*.012f,0,dark*.6f,4);}
 {
  RedKingCrabOn on(P.head);
  for(int j=-1;j<=1;j+=2){
   honeybeeEye(b,pos(q.eyeAt.x,j*q.eyeAt.y,q.eyeAt.z),q.eyeSize,axisY*float(j)+axisX*.62f+axisZ*.10f,rgb(q.eye));
   if(crowdLOD>1||b.far)continue;
   const float quiver=.030f*sin1(T*3.1f+own+1.9f*j)+.05f*b.idle.twitch(j);
   const V F=q.feeler[0],E=q.feeler[1]+V{0,quiver*.4f,quiver*.5f};
   V G=q.feeler[2]+V{0,quiver,-.8f*quiver-.03f*air};
   // Pulled down through the forelegs when it cleans them.
   G=mix(G,V{F.x+.05f,E.y*.62f,F.z-.17f-.02f*rub},clean);
   const V M=mix(E,G,.5f)+V{.02f,0,.022f}*(1-clean);
   const V p[]={pos(F.x,j*F.y,F.z),pos(E.x,j*E.y,E.z),pos(mix(E.x,M.x,.25f),j*mix(E.y,M.y,.25f),mix(E.z,M.z,.25f)),pos(M.x,j*M.y,M.z),pos(G.x,j*G.y,G.z)};
   const float r=q.feelerWide,w[]={r*.8f,r*.75f,r*.95f,r*1.1f,r*.8f};
   if(b.near)hose(p,w,5,[&](const Spot &){return dark;},b.close?5:4);
   else{rod(p[0],p[1],k*r,k*r,dark,3);rod(p[1],p[4],k*r,k*r,dark,3);}
   if(q.jaw>0&&b.near){
    const float bite=.012f*eat*sin1(T*8)+.004f*b.idle.breath;const V m=q.mouth;
    const V J[]={pos(m.x-.03f,j*(.055f+bite),m.z+.035f),pos(m.x+.3f*q.jaw,j*(.05f+bite),m.z-.45f*q.jaw),pos(m.x+.35f*q.jaw,j*.010f,m.z-q.jaw)};
    static constexpr float R[]={.026f,.024f,.022f,.007f};
    redKingCrabLimb(b,J,R,2,axisY*float(j),[&](const Spot &){return dark*1.2f;},4,1);
   }
  }
 }
 if(q.tongue>0&&b.near){
  // Let down into the flower, and drawn in again.
  const V m=P.head.at(q.mouth),low=P.head.at({q.mouth.x+.05f,0,q.mouth.z-q.tongue*(.86f+.14f*sin1(T*5))});
  V p[4];const float r[]={.017f,.013f,.010f,.012f};
  for(int i=0;i<4;i++){const float u=i/3.f;p[i]=mix(m,low,u*mx(.02f,eat))+P.head.X*(.03f*u*(1-u)*4*eat);}
  hose(p,r,4,[&](const Spot &e){return mix(rgb(0x6b3216),rgb(0xb96a35),e.u);},4);
 }
 RedKingCrabLeg legs[3]={q.leg[0],q.leg[1],q.leg[2]};
 if(!q.flies)for(auto &l:legs)l.sleep=l.stand;
 // Both forelegs come up and stroke the feelers.
 V &paw=legs[0].sleep;paw=mix(paw,V{q.feeler[0].x+.09f,.075f+.015f*rub,q.feeler[0].z-.16f+.05f*rub},clean);
 if(b.far){
  // Flat legs with one knee, or none in a herd.
  int m=0;const int bones=crowdLOD>1?1:2;const V up=norm(axisZ);
  for(int i=0;i<3;i++)for(int j=-1;j<=1;j+=2){
   const V t0=mix(legs[i].stand,legs[i].sleep,q.flies?b.rest:0),h=P.body.at(legs[i].root,j),t=pos(t0.x,j*t0.y,t0.z),w=(axisX+axisY*(.8f*j))*.020f;
   const V J[]={h,bones>1?mix(h,t,.55f)+axisZ*.10f:t,t};
   for(int g=0;g<bones;g++)for(int e=-1;e<=1;e+=2)for(int v=0;v<4;v++)morphoNet[m++]={J[g+v/2]+w*float(v&1?e:-e),up,dark};
  }
  morphoLay(1,m/2-1,true,false);
 }else{
  // The skin of a hind shin tells where its pollen sits.
  V load[2]={},way[2]={};int got=0;
  Beast l=s;l.close=false;
  redKingCrabLegs(l,P.body,legs,3,[&](const Spot &e,int i,int j){
   const int h=j>0;
   if(i==2&&q.pollen>0&&b.near&&!(got&(1<<h))){
    V c[2]={};for(int r=0;r<sleeve.n;r++)for(int g=0;g<2;g++)if(ab(sleeve.at[r][0].u-(g?2.86f:2.f))<.05f)for(int v=0;v<sleeve.sides;v++)c[g]=sleeve.p[r][v]*(1.f/sleeve.sides)+(v?c[g]:V{});
    load[h]=mix(c[0],c[1],.52f);way[h]=c[1]-c[0];got|=1<<h;
   }
   return limb(e,i,j);
  });
  if(q.pollen>0&&b.near)for(int h=0;h<2;h++){
   RedKingCrabFrame g;g.o=load[h]+P.body.Y*((h?.5f:-.5f)*q.pollen);
   g.X=norm(way[h])*k;g.Y=norm(cross(P.body.Z,g.X))*k;g.Z=cross(norm(g.X),norm(g.Y))*k;
   RedKingCrabOn on(g);oval(g.o,{q.pollen*1.45f,q.pollen*.85f,q.pollen},rgb(0xf0b21c),b.close?7:6);
  }
 }
 honeybeeWings(b,q,P.body,air,time,rider?.6f:1,skin(0));
 return P;
}
// The honeybee's own wings: a long forewing and a small hind one hooked to it.
constexpr HoneybeeRow honeybeeFore[]={{0,.012f,-.018f},{.14f,.030f,-.055f},{.35f,.040f,-.120f},{.58f,.040f,-.185f},{.78f,.030f,-.205f},{.92f,.000f,-.180f},{1,-.055f,-.120f}};
constexpr HoneybeeRow honeybeeHind[]={{0,.010f,-.020f},{.20f,.022f,-.085f},{.45f,.026f,-.135f},{.70f,.018f,-.135f},{.90f,-.010f,-.100f},{1,-.040f,-.070f}};
constexpr HoneybeeVein honeybeeForeVein[]={{0,.1f,.40f,.03f,.011f},{.40f,.03f,.80f,.03f,.009f},{.05f,.6f,.50f,.45f,.007f},{.50f,.45f,.80f,.25f,.005f},{.46f,.04f,.50f,.45f,.005f},{.50f,.45f,.62f,.78f,.005f},{.08f,.85f,.40f,.80f,.006f},{.40f,.80f,.62f,.78f,.005f},{.62f,.78f,.68f,.35f,.005f}};
constexpr HoneybeeVein honeybeeHindVein[]={{0,.2f,.70f,.04f,.009f},{.05f,.6f,.55f,.50f,.006f},{.55f,.50f,.72f,.06f,.005f},{.55f,.50f,.80f,.70f,.005f}};
constexpr HoneybeeWing honeybeeWing[]={{{.060f,.105f,.435f},.74f,honeybeeFore,7,honeybeeForeVein,9,{-.93f,.24f,.055f},{.20f,.95f,-.10f},0},
 {{-.030f,.100f,.425f},.52f,honeybeeHind,6,honeybeeHindVein,4,{-.90f,.36f,.055f},{.20f,.95f,-.10f},.18f}};
void draw79(const Call &a){
 Beast b=loose(a);
 const bool drone=a.self.male();const float kid=1-a.self.grown;
 static constexpr Station worker[]={{-.76f,.215f,.012f,.012f,.012f},{-.725f,.225f,.055f,.052f,.055f},{-.62f,.252f,.128f,.120f,.125f},{-.44f,.282f,.180f,.165f,.172f},{-.27f,.294f,.172f,.160f,.162f},{-.17f,.298f,.125f,.118f,.115f},{-.10f,.298f,.045f,.045f,.045f}};
 // A drone is blunt and broad.
 static constexpr Station blunt[]={{-.70f,.235f,.050f,.045f,.045f},{-.675f,.240f,.110f,.100f,.105f},{-.58f,.260f,.172f,.155f,.160f},{-.44f,.282f,.196f,.172f,.180f},{-.27f,.294f,.184f,.165f,.168f},{-.17f,.298f,.130f,.120f,.118f},{-.10f,.298f,.045f,.045f,.045f}};
 static constexpr Station thorax[]={{-.130f,.300f,.050f,.050f,.050f},{-.105f,.298f,.115f,.110f,.105f},{-.020f,.294f,.172f,.170f,.145f},{.070f,.290f,.186f,.182f,.155f},{.160f,.290f,.166f,.160f,.140f},{.222f,.292f,.105f,.100f,.098f},{.250f,.295f,.050f,.050f,.050f}};
 static constexpr Station head[]={{.232f,.300f,.040f,.035f,.040f},{.262f,.292f,.112f,.092f,.118f},{.315f,.280f,.146f,.116f,.160f},{.380f,.265f,.130f,.112f,.162f},{.425f,.248f,.092f,.088f,.130f},{.450f,.232f,.045f,.050f,.080f}};
 static constexpr float cut[]={-.695f,-.670f,-.610f,-.560f,-.500f,-.430f,-.375f,-.300f,-.255f};
 static constexpr RedKingCrabLeg legs[]={
  {{.165f,.085f,.185f},{.270f,.110f,.030f},{.390f,.230f,.004f},.17f,.18f,.11f,.25f,.006f,.35f,{.030f,.026f,.024f,.022f,.022f,.017f,.013f,.007f},0,{.1f,.5f,1}},
  {{.075f,.095f,.170f},{.000f,.170f,.010f},{.060f,.400f,.004f},.19f,.20f,.12f,.25f,.006f,.35f,{.032f,.026f,.024f,.022f,.022f,.017f,.013f,.007f},0,{0,.5f,1}},
  {{-.020f,.090f,.170f},{-.360f,.150f,.000f},{-.370f,.340f,.004f},.23f,.25f,.16f,.25f,.006f,.35f,{.036f,.030f,.026f,.026f,.028f,.036f,.022f,.009f},0,{-.1f,.5f,1}}};
 static constexpr HoneybeeFuzz fuzz[]={{1,-.10f,.22f,86,.070f,.022f},{2,.255f,.36f,20,.050f,.017f},{0,-.26f,-.14f,16,.055f,.018f}};
 HoneybeeKind q={drone?blunt:worker,7,thorax,7,head,6,{-.115f,0,.298f},{.240f,0,.295f},cut,9,
  drone?V{.335f,.092f,.315f}:V{.338f,.108f,.292f},drone?V{.090f,.082f,.118f}:V{.070f,.056f,.108f},0x25140e,
  {{.425f,.038f,.300f},{.500f,.105f,.395f},{.660f,.170f,.330f}},.0135f,{.428f,0,.140f},.13f,.045f,
  legs,honeybeeWing,2,fuzz,3,0x9fb4bb,0x5b4028,drone?0:.035f,drone?0:.044f};
 const V amber=mix(rgb(0xe09a2c),rgb(0xd9b872),.6f*kid),ink=rgb(0x2b1a12),gold=mix(rgb(0xd49a45),rgb(0xd8c49a),.6f*kid),shade=rgb(0x4a2f1c);
 honeybee(a,b,q,[&](const Spot &s){
  if(s.u<.5f){
   // The bands darken towards the tip.
   const bool light=honeybeeBand(cut,9,s.x)&1;const float tail=sm(-.42f,-.66f,s.x);
   V c=light?mix(amber,rgb(0xb8752a),tail):mix(ink,rgb(0x1c120f),tail);
   c=c*(1+.12f*s.top);
   return mix(c,mix(rgb(0xc08a44),ink,light?0:.55f),.7f*sm(-.35f,-.85f,s.top));
  }
  if(s.u<1.5f){
   // Fur, with the bare dark back showing in the middle.
   V c=mix(gold,rgb(0xb0742f),.35f+.35f*sin1(31*s.x+3*s.top)*sin1(9*s.side+4*s.x));
   c=mix(c,shade,.55f*sm(.80f,1,s.top)*sm(-.10f,-.02f,s.x)*sm(.17f,.10f,s.x));
   return mix(c,rgb(0xc9a878),.5f*sm(-.3f,-.9f,s.top));
  }
  const V c=mix(rgb(0x3a2519),gold,.75f*sm(.05f,.55f,s.top)*sm(.44f,.38f,s.x)+.45f*sm(.40f,.43f,s.x)*sm(.25f,.20f,s.z));
  return mix(c,gold*.9f,.7f*sm(.31f,.27f,s.x));
 },[&](const Spot &s,int,int){return mix(rgb(0x3b2316),rgb(0x6e4425),.35f*s.top+.45f*sm(2.8f,3.4f,s.u));});
}
}
