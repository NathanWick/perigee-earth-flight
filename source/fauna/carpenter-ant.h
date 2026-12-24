#pragma once
#include "honeybee.h"
// Carpenter ant. Glossy black with a dark red middle, a heart-shaped head with
// toothed jaws, elbowed feelers that never stop tapping and one upright waist
// node. Other ants fill in a CarpenterAntKind and call carpenterAnt().
namespace beasts {
struct CarpenterAntKind {
 // Stations along x. The abdomen is measured from `waist`, the head from
 // `neck`, along its own axis. The trunk holds the waist nodes and the thorax.
 const Station *abdomen;int nAbdomen;
 const Station *trunk;int nTrunk;
 const Station *head;int nHead;
 const float *cut;int cuts;   // Edges of the plates on the abdomen, tail first.
 V waist,neck;
 float nose;                  // How far the head hangs down, in radians.
 float lobe;                  // How deep the notch of the heart is.
 V eyeAt,eyeSize;             // Left eye, on the head.
 V feeler;float scape,whip,thin,club; // Its root, both lengths, half width, and that of the tip.
 V hinge;float jaw;int teeth; // Of the left jaw, and how long that is.
 const RedKingCrabLeg *leg;
 float drop;                  // How far the body sinks when it lies down.
 U black,middle,face,jaws,limb,foot,hair,edge; // Colours.
 float node;                  // Ahead of this place the trunk is thorax.
 float sting=0;
 float skull=1;               // Size of the head.
};
// Rings through the stations themselves, so a thin waist keeps its shape.
void carpenterAntSkin(const Beast &b,const RedKingCrabShell &q,int sides,Dye paint,float lobe=0){
 const int step=crowdLOD>1?3:b.near?1:2;
 open(b.close?sides:b.near?sides*3/4:b.far?4:sides/2);
 for(int i=0;;i+=step){
  i=int(mn(i,q.n-1));q.hoop(q.x[i]);
  // The back of the head is drawn out into two round lobes.
  if(lobe>0)for(int e=0;e<=sleeve.sides;e++){V &p=sleeve.p[sleeve.n-1][e];p=p-axisX*(lobe*sq(sleeve.at[sleeve.n-1][e].side)*sm(.14f,-.01f,q.x[i]));}
  if(i==q.n-1)break;
 }
 stitch(paint);
}
// A broad flat jaw with teeth along its inner edge. x and y from the hinge, half width.
void carpenterAntJaw(const Beast &b,const CarpenterAntKind &q,int j,float gape,V col,Fans &teeth){
 static constexpr float P[][3]={{-.10f,-.05f,.20f},{.25f,.10f,.23f},{.58f,-.03f,.25f},{.88f,-.30f,.19f},{1.08f,-.62f,.05f}};
 const float L=q.jaw,c=cos1(gape),s=sin1(gape),k=b.k;V at[5];
 for(int i=0;i<5;i++)at[i]=pos(q.hinge.x+L*(P[i][0]*c-P[i][1]*s),j*(q.hinge.y+L*(P[i][1]*c+P[i][0]*s)),q.hinge.z-.10f*L*P[i][0]);
 const V up=norm(axisZ);auto side=[&](int i){return norm(cross(up,at[int(mn(4,i+1))]-at[int(mx(0,i-1))]));};
 const float size=root(dot(axisZ,axisZ));
 open(b.close?7:5);
 for(int i=0;i<5;i++)ring(at[i],side(i)*size,up*size,L*P[i][2],L*(.15f-.022f*i),L*(.15f-.022f*i),{i/4.f,0,0,0,0,0});
 stitch([&](const Spot &e){return mix(col*(1+.35f*sm(.3f,1,e.top)),rgb(0x160c0a),.75f*sm(.45f,1,e.u));});
 for(int i=0;i<q.teeth;i++){
  const float u=1.35f+2.3f*i/(q.teeth-1);const int e=int(u);const V in=mix(side(e),side(e+1),u-e)*float(-j);
  const float w=L*mix(P[e][2],P[e+1][2],u-e);
  redKingCrabThorn(teeth,mix(at[e],at[e+1],u-e)+in*(size*w*.75f),in+norm(at[e+1]-at[e])*.35f,L*.22f*size/k,L*.085f*size/k,rgb(0x2a1410),rgb(0x6b3420));
 }
}
ONE_COPY HoneybeePose carpenterAnt(const Call &a,Beast &b,const CarpenterAntKind &q){
 const float own=TAU*b.idle.seed,k=b.k,kid=1-sm(.10f,.40f,a.self.age),go=b.move.go;const bool dead=foldBody>0;
 if(!a.swimming)contact(a.x,a.y,.62f*k,.34f*k,a.d,a.z,rgb(0x3c4833),true);
 const float eat=dead?0:sat(b.eat)*(1-go),rest=dead?0:b.rest;
 // Down for a bite, then up again with it to chew.
 const float hold=encounter::drinking?0:sm(-.45f,.35f,sin1(T*.9f+own)),low=eat*(1-hold);
 // Every few seconds it draws one feeler through its forelegs and jaws.
 const float turn=T*.55f+own,clean=dead||a.mounted?0:(1-eat)*(1-go)*sm(.35f,.75f,sin1(turn)),rub=sin1(T*7+own);
 const int washed=sin1(turn*.5f)>0?1:-1;
 HoneybeePose P;P.air=0;
 P.body=redKingCrabStand(b,dead?.05f:q.drop*rest+.050f*low,.13f*low-.06f*eat*hold);
 // It runs in short rushes.
 P.body.o=P.body.o+axisX*(go*.030f*(sm(-.5f,.5f,sin1(T*3.1f+own))-.5f));
 const float pump=dead?0:sin1(T*2.1f+own),glance=dead?0:sm(-.2f,.2f,sin1(T*.83f+own))-.5f;
 P.rear=honeybeeTurn(P.body,q.waist,.03f*pump*(1-go)+.05f*b.move.wave(2)-.08f*rest+(dead?-.45f:.05f*eat),.04f*b.move.wave(1,.2f),1+.012f*pump);P.rear.o=P.body.at(q.waist);
 P.head=honeybeeTurn(P.body,q.neck,q.nose+.24f*low-.16f*eat*hold+.10f*clean-.15f*go-.18f*rest+(dead?.35f:0),(1-eat)*(1-clean)*(.22f*glance+.35f*headTurn),q.skull*(1+.08f*kid));P.head.o=P.body.at(q.neck);
 // A freshly hatched ant is still amber.
 auto tint=[&](U c,float f=.62f){return mix(rgb(c),rgb(0xb8763a),f*kid);};
 const V black=tint(q.black),red=tint(q.middle),face=tint(q.face),limb=tint(q.limb,.5f),foot=tint(q.foot,.5f),sky=rgb(0xc3d2e2),hair=rgb(q.hair),rim=tint(q.edge);
 // Hard and polished: the sky shines on the back, the soil from below.
 auto gloss=[&](V c,const Spot &s,float much){return c*(1+.25f*s.top)+sky*(much*sm(.70f,1,s.top))+rgb(0x3a2c20)*(.22f*sm(-.35f,-.95f,s.top));};
 const RedKingCrabShell rear(q.abdomen,q.nAbdomen),trunk0(q.trunk,q.nTrunk),head(q.head,q.nHead);
 auto rearInk=[&](const Spot &s){
  int i=0;while(i<q.cuts-1&&s.x>q.cut[i+1])i++;
  const float past=s.x-q.cut[i],on=past>0?sm(.012f,.06f,past):.8f;
  return mix(gloss(black,s,.34f*on),rim,b.near&&past>0?.75f*sm(.030f,.006f,past):0);
 };
 auto trunkInk=[&](const Spot &s){return gloss(mix(red,black,.35f*sm(.2f,1,s.top)+.45f*sm(q.node-.03f,q.node-.16f,s.x)),s,.13f);};
 auto headInk=[&](const Spot &s){return gloss(mix(face,tint(q.jaws),.55f*sm(q.hinge.x-.07f,q.hinge.x+.02f,s.x)),s,.20f*sm(-.02f,.06f,s.x)*sm(.30f,.14f,s.x));};
 Fans fine(2);
 {
  RedKingCrabOn on(P.rear);
  if(!b.near)carpenterAntSkin(b,rear,15,rearInk);
  else{
   // Each plate reaches over the one behind it.
   open(b.close?12:10);rear.hoop(rear.x[0]);
   for(int i=0;i<=q.cuts;i++){
    const float from=i?q.cut[i-1]:rear.x[0],to=i<q.cuts?q.cut[i]:rear.x[rear.n-1];
    if(i){rear.hoop(from+.003f,.005f);rear.hoop(from+.026f,.004f);}
    rear.hoop(mix(from,to,i?.60f:.35f));if(!i||i==q.cuts)rear.hoop(mix(from,to,i?.88f:.70f));
    if(i<q.cuts)rear.hoop(to-.002f,-.004f);
   }
   rear.hoop(rear.x[rear.n-1]);stitch(rearInk);
  }
  if(b.close){
   auto pale=[&](const Spot&){return hair;};
   for(int i=0;i<q.cuts;i++)honeybeeFur(fine,q.abdomen,q.nAbdomen,{0,q.cut[i],q.cut[i]+.012f,17,.052f,.0026f},pale);
   honeybeeFur(fine,q.abdomen,q.nAbdomen,{0,rear.x[0]+.01f,q.cut[0],12,.052f,.0026f},pale);
  }
  if(q.sting>0&&b.near)rod(pos(rear.x[0]+.02f,0,rear.z[0]),pos(rear.x[0]-q.sting,0,rear.z[0]-.35f*q.sting),k*.011f,0,rim*.6f,4);
 }
 {
  RedKingCrabOn on(P.body);
  trunk0.strap(b,mix(trunk0.x[trunk0.n-1],trunk0.x[trunk0.n-3],.8f));
  carpenterAntSkin(b,trunk0,13,trunkInk);
  if(b.close)honeybeeFur(fine,q.trunk,q.nTrunk,{1,q.node,trunk0.x[trunk0.n-2],14,.042f,.0026f},[&](const Spot&){return hair*.85f;});
 }
 {
  RedKingCrabOn on(P.head);
  carpenterAntSkin(b,head,14,headInk,q.lobe);
  if(!b.far)for(int j=-1;j<=1;j+=2)honeybeeEye(b,pos(q.eyeAt.x,j*q.eyeAt.y,q.eyeAt.z),q.eyeSize,axisY*float(j)+axisX*.45f+axisZ*.45f,rgb(0x20140f));
  if(b.close)honeybeeFur(fine,q.head,q.nHead,{2,.02f,q.hinge.x,12,.036f,.0025f},[&](const Spot&){return hair*.85f;});
  if(b.near){
   Fans teeth(3);
   // Slow while it carries, quick while it chews.
   const float gape=dead?.30f:mix(.13f+.05f*pump,mix(.34f,.20f+.13f*sin1(T*8+own),hold),eat)+.10f*clean*rub;
   for(int j=-1;j<=1;j+=2)carpenterAntJaw(b,q,j,gape,tint(q.jaws),teeth);
   if(eat>.001f&&!encounter::drinking)oval(pos(q.hinge.x+.95f*q.jaw,0,q.hinge.z-.12f*q.jaw),{.050f*eat,.062f*eat,.046f*eat},rgb(0xd9b06a),b.close?8:6);
  }
 }
 // Feelers: a long first piece, an elbow, and a whip whose tip feels the ground.
 if(crowdLOD<2)for(int j=-1;j<=1;j+=2){
  const float ph=T*5.2f+own+1.9f*j,tap=.5f+.5f*sin1(ph),wash=j==washed?clean:0;
  const V base=P.head.at(q.feeler,j);
  V tip=pos(q.neck.x+.53f+.06f*sin1(ph*.37f+j)-.05f*eat,j*(.19f-.08f*eat+.085f*sin1(ph*.29f)),.022f+(.17f+.10f*go)*tap*(1-.6f*eat));
  tip=mix(tip,P.head.at({q.hinge.x+.45f*q.jaw+.03f*rub,.018f,q.hinge.z-.075f},j),wash);
  if(dead)tip=P.head.at({q.feeler.x+.18f,.17f,-.06f},j);
  const float far=.96f*k*(q.scape+q.whip);V d=tip-base;const float len=root(dot(d,d));if(len>far)tip=base+d*(far/len);
  const V elbow=bendAt(base,tip,q.scape*k,q.whip*k,axisZ+axisY*(j*(.55f+.6f*wash))+axisX*(.25f*sin1(ph*.21f)));
  const V bow=norm(axisZ)*(k*.022f);
  if(b.near){
   const V J[]={base,elbow,mix(elbow,tip,.28f)+bow*.8f,mix(elbow,tip,.62f)+bow,tip};
   const float t=q.thin,c=q.club,r[]={t*.75f,t*1.15f,t*.80f,t,t*.95f,mix(t,c,.45f),mix(t,c,.6f),c*.85f};
   redKingCrabLimb(b,J,r,4,norm(axisZ),[&](const Spot &s){return gloss(mix(limb,foot,.8f*sm(.9f,2.2f,s.u)),s,.10f);},b.close?5:4,2,1);
  }else if(b.far)rod(base,tip,k*q.thin,k*q.thin,limb,3);
  else for(int i=0;i<2;i++)rod(i?elbow:base,i?tip:elbow,k*q.thin,k*q.thin*(i?.8f:1.1f),limb,3);
 }
 RedKingCrabLeg legs[3]={q.leg[0],q.leg[1],q.leg[2]};
 if(crowdLOD>1){
  // In a herd each leg is one flat strip a side.
  int m=0;const V up=norm(axisZ);
  for(int i=0;i<3;i++)for(int j=-1;j<=1;j+=2){
   const V s=legs[i].stand,h=P.body.at(legs[i].root,j),t=pos(s.x+.14f*b.move.wave(1,.5f*((i+(j>0))&1)),j*s.y,s.z),w=axisX*.020f;
   for(int e=-1;e<=1;e+=2)for(int v=0;v<4;v++)morphoNet[m++]={(v/2?t:h)+w*float(v&1?e:-e),up,limb};
  }
  morphoLay(1,m/2-1,true,false);return P;
 }
 // Both forelegs come up to the jaws while a feeler is drawn through.
 const V paw={q.neck.x+.29f,.050f+.020f*rub,.20f+.03f*rub-.5f*q.drop*rest};
 legs[0].stand=mix(legs[0].stand,paw,clean);legs[0].sleep=mix(legs[0].sleep,paw,clean);legs[0].lean=mix(legs[0].lean,-1.2f,clean);
 Beast l=b;l.close=false;
 redKingCrabLegs(l,P.body,legs,3,[&](const Spot &s,int,int){return gloss(mix(limb,foot,sm(.6f,3.2f,s.u)),s,.12f);},{0,0,.085f,.40f});
 return P;
}
constexpr Station carpenterAntAbdomen[]={{-.555f,-.045f,.022f,.020f,.022f},{-.525f,-.035f,.075f,.068f,.070f},{-.440f,-.012f,.148f,.132f,.130f},{-.320f,.010f,.196f,.176f,.166f},{-.190f,.020f,.192f,.176f,.160f},{-.085f,.014f,.140f,.128f,.120f},{-.020f,.002f,.062f,.058f,.056f},{.012f,0,.026f,.026f,.026f}};
constexpr float carpenterAntCut[]={-.455f,-.355f,-.235f,-.110f};
constexpr Station carpenterAntTrunk[]={{-.350f,.318f,.022f,.022f,.022f},{-.290f,.316f,.034f,.050f,.040f},{-.266f,.320f,.058f,.146f,.046f},{-.240f,.318f,.040f,.070f,.040f},{-.212f,.318f,.026f,.026f,.028f},{-.178f,.326f,.054f,.056f,.050f},{-.130f,.342f,.076f,.104f,.076f},
 {-.050f,.358f,.084f,.116f,.094f},{.035f,.374f,.092f,.118f,.104f},{.110f,.382f,.106f,.104f,.100f},{.170f,.386f,.096f,.078f,.082f},{.218f,.386f,.060f,.048f,.054f},{.265f,.386f,.036f,.034f,.036f}};
constexpr Station carpenterAntHead[]={{-.030f,0,.050f,.045f,.050f},{-.012f,0,.112f,.078f,.082f},{.035f,0,.158f,.108f,.108f},{.100f,0,.174f,.122f,.118f},{.170f,0,.168f,.120f,.112f},{.235f,0,.146f,.102f,.096f},{.290f,0,.116f,.074f,.076f},{.325f,0,.080f,.044f,.052f},{.338f,0,.040f,.020f,.028f}};
constexpr RedKingCrabLeg carpenterAntLegs[]={
 {{.135f,.070f,.300f},{.440f,.400f,.004f},{.430f,.390f,.004f},.33f,.33f,.20f,.25f,.004f,.75f,{.038f,.027f,.019f,.019f,.020f,.015f,.012f,.006f},.010f,{.10f,.35f,1}},
 {{.020f,.070f,.290f},{.040f,.600f,.004f},{.030f,.570f,.004f},.34f,.36f,.21f,.25f,.004f,.75f,{.038f,.027f,.019f,.019f,.020f,.015f,.012f,.006f},.010f,{0,.35f,1}},
 {{-.090f,.062f,.285f},{-.500f,.500f,.004f},{-.470f,.490f,.004f},.39f,.44f,.24f,.25f,.004f,.75f,{.038f,.028f,.019f,.019f,.020f,.015f,.012f,.006f},.010f,{-.05f,.35f,1}}};
void draw90(const Call &a){
 Beast b=loose(a,.32f);
 // Females are workers with a large head. A male's head is small, with bigger eyes.
 const bool male=a.self.male();
 carpenterAnt(a,b,{carpenterAntAbdomen,8,carpenterAntTrunk,13,carpenterAntHead,9,carpenterAntCut,4,
  {-.338f,0,.318f},{.252f,0,.386f},.62f,.060f,{.135f,.150f,.052f},male?V{.066f,.040f,.066f}:V{.054f,.034f,.054f},
  {.205f,.046f,.098f},.25f,.33f,.0135f,.0145f,{.298f,.082f,-.012f},.150f,5,carpenterAntLegs,.150f,
  0x120d0c,0x55190c,0x150e0d,0x3f160c,0x260f0b,0x57270f,0xc9ae7c,0x5c3c22,-.17f,0,male?.84f:1.f});
}
}
