#pragma once
// Bigfin reef squid. A torpedo of a mantle with a rippling fin along each side,
// a short head with big silvery eyes, eight arms held together and two longer
// tentacles. It hovers and cruises on its fins. In a hurry it turns round and
// jets off tail first, with its fins wrapped against the body.
//
// For its relatives: reefSquid() draws a whole squid or cuttlefish from a
// ReefSquidKind and three paints. reefSquidFin() is the rippling fin on any
// Fish, and reefSquidMarks() lays spots or cross dashes on its skin.
#include "fish-body.h"
#include "giant-pacific-octopus.h"
namespace beasts {
struct ReefSquidFin {
 float from,to;               // Where it runs along the mantle, tail to head.
 const float *high;int n;     // How far it stands out, evenly spaced along it.
 float waves,swing;           // Radians of ripple along it, and how far it swings, as an angle.
 float thick=.007f;
};
struct ReefSquidKind {
 const Station *mantle;int nm; // Tail to collar. x is ahead, z from the middle line.
 const Station *head;int nh;   // From inside the collar to the mouth.
 float high;                   // The middle line above the ground.
 ReefSquidFin fin;
 float eyeX,eyeSize,wide,tall; // Place and radius of the eye, and its pupil as angles.
 const float *arms;            // Lengths of the four pairs, from the top one down.
 float thick,crown,tentacle;   // Half width of an arm, the ring they stand in, length of the long two.
 float droop,spread;           // How the arms hang, and how far they stand apart.
 int pale,dark;                // Marks on the back.
 V iris,skin,cup,rim,light,ink;
};
// The paint gets u from tail to head, side from the root (0) to the edge (1),
// and top 1 above and -1 below. fold lays it against the body, 0 to 1.
ONE_COPY void reefSquidFin(const Fish &f,const ReefSquidFin &q,int j,float phase,float power,float fold,Dye paint){
 const Beast &b=f.b;const int rows=b.close?16:b.near?12:b.far?crowdLOD>1?2:4:6;float at[12];
 for(int i=0;i<q.n;i++)at[i]=float(i)/(q.n-1);
 open(b.close||b.near?6:b.far?3:4);if(b.far)sleeve.sides=3;
 for(int r=0;r<=rows;r++){
  const float u=float(r)/rows,x=mix(q.from,q.to,u),h=mx(.003f,curve(q.high,at,q.n,u)),w=f.width(x)*.86f,z=f.middle(x)+.10f*f.above(x);
  for(int i=0;i<=sleeve.sides;i++){
   const float a=TAU*(i%sleeve.sides)/sleeve.sides,e=.5f+.5f*cos1(a),t=sin1(a)*j,l=(h+.14f*w)*e;
   // The ripple starts at the front, and the soft edge follows its root.
   const float g=mix(q.swing*power*(.35f+.65f*e)*sin1(phase+q.waves*u-.8f*e)+.10f,-1.50f+.10f*sin1(phase),fold),c=cos1(g),s=sin1(g),k=t*q.thick*(1.2f-e);
   const V p={x-.10f*h*e,j*(w+l*c-k*s*j),z+l*s+k*c};
   sleeve.p[r][i]=f.place(p);sleeve.at[r][i]={u,x,j*(w+l),z,e,t};
  }
  sleeve.n++;
 }
 stitch(paint);
}
// Small marks on the back. long0 is half the length along the body, wide half
// the angle they take across it.
ONE_COPY void reefSquidMarks(const Fish &f,int number,U seed0,float long0,float wide,float low,V col){
 Fans marks(4);
 for(int i=0;i<number;i++){
  // An even scatter: golden steps, a little shaken.
  const U h=hash(i*31+seed0);float v=i*.618034f;v-=fl(v);
  const float x=mix(f.X[0]+.07f,f.X[f.n-1]-.05f,(i+.5f)/number),side=mix(low,.5f*PI-.10f-wide,v),s=.7f+.6f*rand1(h),a=(i&1?side:PI-side);
  auto on=[&](float dx,float da){
   const float X=x+dx,A=a+da,c=cos1(A),t=sin1(A),up=t>0?f.above(X):f.below(X),w=f.width(X);V o,l,y,z;f.frame(X,o,l,y,z);
   return bodyChip::Knot{o+y*(c*(w+.003f))+z*(f.middle(X)+t*(up+.003f)),norm(y*(c*up)+z*(t*w)),col};
  };
  bodyChip::Knot *rim=marks.add(on(0,0));
  for(int e=0;e<=4;e++){const float g=TAU*(e%4)/4;rim[e]=on(s*long0*cos1(g),-s*wide*sin1(g));}
 }
}
// coat paints mantle and head: x is the place along the body, top 1 on the back.
// On arms u runs from root to tip and x is the number: 0 to 7, tentacles 8 and 9.
ONE_COPY void reefSquid(const Call &a,const ReefSquidKind &q,Dye coat,Dye fins,Dye arms){
 Beast b=loose(a);const Move &m=b.move;const float k=b.k,own=TAU*b.idle.seed,dead=foldBody>0?1.f:0.f,live=1-dead,young=1-a.self.grown;
 const bool saddled=a.mounted||bonds::ridden();
 const float quick=m.speed/root(.25f*k),jet=saddled||!(a.swimming||posing)?0:live*sm(2.05f,2.9f,quick),calm=1-jet;
 const float rest=b.rest*calm,eat=b.eat*live*calm,squeeze=jet*(.5f+.5f*sin1(TAU*m.cycle));
 const V O=origin,X0=axisX,Y0=axisY,Z0=axisZ;
 if(!a.swimming&&a.d<40)contact(a.x,a.y,.62f*k,.3f*k,a.d,a.z,rgb(0x444527),true);
 origin=pos(-.10f*jet+.05f*jet*sin1(TAU*m.cycle-1),0,q.high*(1-.34f*rest-.25f*dead)+live*calm*.012f*sin1(T*.9f+own));
 if(jet>0){const float c=cos1(.5f*TAU*jet),s=sin1(.5f*TAU*jet);axisX=X0*c+Y0*s;axisY=Y0*c-X0*s;}
 {
  // Resting it hangs head down a little.
  const float tip=-.10f*rest*live+calm*(.025f*sin1(T*.6f+own)*live+.03f*m.wave(1)),c=cos1(tip),s=sin1(tip);const V x=axisX;
  axisX=x*c+axisZ*s;axisZ=axisZ*c-x*s;
 }
 const float look=calm*live*mx(-.5f,mn(.5f,.5f*encounter::gaze(a.x,a.y,a.heading,a.id).angle+headTurn));
 const Swim swim={0,.5f,0,-.1f,1,false,look};
 const float stout=1+.10f*young+(a.self.male()?0:.04f);
 Fish body(b,q.mantle,q.nm,swim,stout),head(b,q.head,q.nh,swim,1+.12f*young,1+.12f*young,1+.12f*young);
 // Water in, water out. A jet empties the whole mantle.
 for(int i=0;i<q.nm;i++){
  const float v=float(i)/(q.nm-1),s=1+sm(0,.35f,v)*(live*calm*.022f*sin1(T*2.6f+own)-.17f*squeeze+.05f*jet);
  body.W[i]*=s;body.Up[i]*=s;body.Dn[i]*=s;
 }
 body.skin(coat,18,14);
 const float beat=T*3.3f*live+2*TAU*m.cycle+own,power=live*(.55f+.45f*m.go)*(1-.45f*rest)+.12f*dead;
 for(int j=-1;j<=1;j+=2)reefSquidFin(body,q.fin,j,beat+.35f*j,power,mx(.9f*jet,.35f*dead),fins);
 if(b.near&&q.pale){
  // Males wear short dashes across the back, females round spots.
  const bool male=a.self.male()&&young<.5f;
  reefSquidMarks(body,b.close?q.pale:q.pale/2,5,male?.007f:.013f,male?.24f:.085f,.10f,q.light);
 }
 if(b.close&&q.dark)reefSquidMarks(body,q.dark,77,.0065f*(1+.5f*young),.042f*(1+.5f*young),-.25f,q.ink);
 const float front=q.head[q.nh-1].x,len0=q.arms[2];
 // The bundle of arms as one line, for a squid far away.
 auto hang=[&](float u){return -q.droop*len0*u*u*(calm+.6f*rest)-.05f*jet*u;};
 if(b.far){
  V p[5];float r[5];const float mid=mix(q.head[0].x,front,.45f);
  const float x[]={q.head[0].x,mid,front,front+.5f*len0,front+.95f*len0},w[]={head.width(q.head[0].x),head.width(mid)*1.12f,q.crown+q.thick*.8f,q.crown*.8f,.004f};
  const int step=crowdLOD>1?2:1;int n=0;
  for(int i=0;i<5;i+=step){p[n]=head.place({x[i],0,head.middle(x[i])+(i>2?hang((x[i]-front)/len0):0)});r[n++]=w[i];}
  hose(p,r,n,[&](const Spot &s){return s.u<.40f?coat({s.u,q.head[0].x,0,0,s.side,s.top}):arms({s.u,2,0,0,s.side,s.top});},5);
 }else head.skin(coat,b.close?8:14,12);
 {
  V c,d,l,u;head.frame(q.eyeX,c,d,l,u);
  const float r=q.eyeSize*(b.near?1+.22f*young:.8f),w=head.width(q.eyeX),h=head.above(q.eyeX);V ball={};
  // A place near the eye in the head's resting measures.
  auto local=[&](const Spot &o){const V v=ball+V{o.x,o.y,o.z}-c;return V{q.eyeX+dot(v,d)/k,dot(v,l)/k,dot(v,u)/k-head.middle(q.eyeX)};};
  auto skin=[&](const Spot &o){const V p=local(o);const float f=mx(.01f,root(sq(p.y/w)+sq(p.z/h)));return coat({.5f,p.x,p.y,p.z,p.y/w/f,p.z/h/f});};
  auto press=[&](const Spot &o){
   V p=local(o);p.x=mx(q.head[0].x,mn(front,p.x));const float hz=p.z>0?head.above(p.x):head.below(p.x),f=.965f/mx(.01f,root(sq(p.y/head.width(p.x))+sq(p.z/hz)));
   return head.place({p.x,p.y*f,p.z*f+head.middle(p.x)});
  };
  for(int j=-1;j<=1;j+=2){
   ball=head.place({q.eyeX,j*(w-.42f*r),head.middle(q.eyeX)+.16f*h});
   octopusEye(b,ball,norm(l*float(j)+d*.22f+u*.10f),u,c,r,q.iris,q.skin,skin,press,q.wide,q.tall,1.8f);
  }
  const float x=q.head[0].x+.05f;head.frame(x,c,d,l,u);
  octopusFunnel(b,head.place({x,0,head.middle(x)-head.below(x)*.86f}),norm(d-u*mix(.12f,.05f,jet)),d*mix(-.35f*m.go,.2f,jet)-u*(.12f*calm),.105f,.034f*(1-.2f*squeeze),mix(q.skin,q.light,.6f));
  const float e=q.mantle[q.nm-1].x-.10f;V o;body.frame(e,o,d,l,u);o=o+u*(k*body.middle(e));
  bonds::band(o-d*(k*.05f),o+d*(k*.05f),k*1.05f*mx(body.width(e),body.above(e)),k,.5f);
 }
 if(!b.far){
  // Four pairs of arms, and the tentacles between the two lower pairs.
  Fans cups(5);V c,d,l,u0;head.frame(front,c,d,l,u0);
  const float strike=eat*sq(.5f+.5f*sin1(T*1.7f+own)),small=1-.22f*young;
  for(int j=0;j<10;j++){
   const bool tent=j>7;const int side=j&1?-1:1,pair=tent?3:j/2;static constexpr float az[]={.38f,1.15f,1.95f,2.76f};
   const float g=tent?2.36f:az[pair],len=small*(tent?q.tentacle*(1+.30f*strike-.10f*rest):q.arms[pair]),pace=own+1.9f*j;
   const float ry=side*sin1(g),rz=cos1(g),open0=q.spread*(calm+.5f*rest+2.2f*eat+1.5f*dead)*(tent?.5f:1);
   const int n=tent?b.close?9:b.near?8:5:b.close||b.near?6:4;V p[12];float r[12];
   for(int i=0;i<n;i++){
    const float u=float(i)/(n-1),sway=live*u*u*.035f*(1-.6f*jet);
    const float out=q.crown*(tent?.8f:1)*(1-.55f*u)+open0*len*sin1(.5f*PI*u)*(1-.45f*u)*(1+.25f*live*sin1(T*.8f+pace));
    const float drop=(tent?.7f:1.f)*hang(u)*len/len0+q.droop*.35f*len*sm(.6f,1,u)*calm*(pair<2?1:.4f);
    p[i]=head.place({front-.035f+len*u*(1-.10f*open0),ry*out+sway*sin1(T*1.1f+pace-3*u),head.middle(front)+rz*out+drop+sway*sin1(T*.9f+pace*1.3f-3*u)+.05f*m.wave(1,-.5f*u)*u*calm});
    r[i]=q.thick*(tent?.42f*(1-.25f*sm(0,.5f,u))+.50f*sm(.70f,.84f,u)*sm(1.02f,.88f,u):(pair==2?1.12f:pair==0?.86f:1)*(1-.88f*u*root(u)));
   }
   octopusLimb(b,cups,p,r,n,l*ry+u0*rz,j,arms,b.close?5:b.near?4:3,tent?3:0,.78f,.97f,q.rim,q.cup);
  }
 }
 origin=O;axisX=X0;axisY=Y0;axisZ=Z0;
}
void draw53(const Call &a){
 static constexpr Station mantle[]={{-.84f,.01f,.012f,.012f,.012f},{-.81f,.008f,.052f,.044f,.044f},{-.72f,.004f,.100f,.088f,.086f},{-.56f,0,.145f,.134f,.130f},{-.36f,0,.172f,.164f,.156f},
  {-.16f,0,.178f,.172f,.164f},{.0f,0,.166f,.160f,.154f},{.07f,0,.158f,.152f,.146f},{.095f,0,.146f,.140f,.134f},{.10f,0,.110f,.104f,.100f}};
 static constexpr Station head[]={{.05f,0,.100f,.096f,.094f},{.11f,0,.108f,.102f,.102f},{.19f,0,.124f,.108f,.108f},{.27f,-.004f,.112f,.094f,.098f},{.34f,-.010f,.082f,.074f,.078f},{.38f,-.014f,.058f,.056f,.058f}};
 static constexpr float fin[]={.035f,.115f,.155f,.172f,.172f,.158f,.130f,.088f,.020f},arm[]={.28f,.34f,.42f,.38f};
 const float own=TAU*rand1(encounter::identity(a.id)^53),dead=foldBody>0?1.f:0.f,male=a.self.male()?1.f:0.f,young=1-a.self.grown;
 const V gold=mix(rgb(0xa28850),rgb(0xc9a878),.5f*dead+.25f*(1-male)),brown=mix(rgb(0x62482c),gold,.75f*dead+.35f*young),teal=mix(rgb(0x35a69a),rgb(0x9fb5ab),.7f*dead),blue=mix(rgb(0x4a90cf),rgb(0xa9b9bd),.7f*dead),pearl=rgb(0xd6e6dc);
 // Slow waves of colour run from head to tail.
 auto wave=[&](float x,float y){return (1-dead)*(.5f+.5f*sin1(6.5f*x+T*.75f+own+1.6f*sin1(3.1f*y+T*.23f)));};
 reefSquid(a,{mantle,10,head,6,.31f,{-.835f,.075f,fin,9,8.5f,.62f},.205f,.060f,.46f,.50f,arm,.030f,.044f,.62f,.30f,.16f,24,20,
   rgb(0xb4d6b4),mix(teal,gold,.45f),rgb(0xb9a184),rgb(0xeee2cc),mix(pearl,teal,.25f),mix(brown,rgb(0x2c1a14),.45f)},
  [&](const Spot &s){
   const float w=wave(s.x,s.side);
   V c=mix(gold,brown,(.25f+.55f*w)*edge(.05f,.95f,s.top)+.35f*edge(.45f,.62f,blot(s.x,s.y,s.z,.07f))*edge(-.2f,.5f,s.top));
   // Mirror cells shine blue and green along the flank and over the eyes.
   const V shine=mix(teal,blue,.5f+.5f*sin1(9*s.x-T*.5f+own+2*s.top));
   c=mix(c,shine,(.78f-.30f*w)*edge(.98f,.15f,s.top)*edge(-.75f,-.1f,s.top)+.35f*edge(.10f,.2f,s.x)*edge(.36f,.25f,s.x)*edge(.1f,.7f,s.top));
   return mix(c,pearl,.85f*edge(-.15f,-.85f,s.top));
  },
  [&](const Spot &s){
   const V c=mix(mix(gold,teal,.55f),pearl,.45f+.15f*(1-wave(s.x,1))-.1f*s.top);
   return mix(mix(blue,c,edge(.05f,.45f,s.side)),mix(pearl,blue,.30f),.85f*edge(.80f,1,s.side));
  },
  [&](const Spot &s){
   const V c=mix(mix(gold,brown,.45f*wave(.4f+.4f*s.u,s.x)+.15f),teal,.40f*edge(.55f,.0f,s.u)+(s.x>7?.2f:0));
   return mix(c,pearl,.65f*edge(.1f,-.7f,s.top)+(s.x>7?.12f:0));
  });
}
}
