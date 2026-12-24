#pragma once
// Green sea turtle. A low, heart-shaped shell of large plates, wings for front
// flippers and a small head. It flies slowly through the water and heaves
// itself over a beach with both front flippers at once.
//
// Its relatives share greenSeaTurtleShell (any shell with plates, from tables),
// greenSeaTurtleFin (flippers), greenSeaTurtleScale (scales on a skin that was
// just drawn) and GreenSeaTurtleTilt (a frame for a shell that leans).
#include "crocodile.h"
namespace beasts {
// Rows and columns of a surface, filled first and then drawn. Faces look along
// (next column) x (next row), or the other way with flip.
bodyChip::Knot greenSeaTurtleKnots[80][28];
ONE_COPY void greenSeaTurtleSheet(int sides,int strips,bool flip=false){
 auto at=[&](int i,int j)->const bodyChip::Knot&{return greenSeaTurtleKnots[j][flip?sides-i:i];};
 if(bodyChip::grid(sides,strips,at))return;
 auto made=[](const bodyChip::Knot &k){return bead(k.p,sheen(k.n,k.col),k.n);};
 Corner row[2][28];
 for(int j=0;j<=strips;j++){
  for(int i=0;i<=sides;i++)row[j&1][i]=made(at(i,j));
  if(j)for(int i=0;i<sides;i++){
   const Corner *a=row[!(j&1)]+i,*c=row[j&1]+i;
   soft(a[0],a[1],c[0]);soft(a[1],c[1],c[0]);
  }
 }
}
// Everything inside its scope leans with the body: up is how far it is lifted.
struct GreenSeaTurtleTilt {
 V o=origin,x=axisX,z=axisZ;
 GreenSeaTurtleTilt(float up,float pitch){const float c=cos1(pitch),s=sin1(pitch);origin=o+z*up;axisX=x*c+z*s;axisZ=z*c-x*s;}
 ~GreenSeaTurtleTilt(){origin=o;axisX=x;axisZ=z;}
};
// A shell. rim is its outline seen from above: how far it reaches from the
// middle, every 15 degrees from the front (0) to the tail (12). edge is the
// height of its border at the same places.
struct GreenSeaTurtleShell {
 const float *rim,*edge;
 float top,under;      // Highest point of the back, lowest of the belly.
 float dome=.55f;      // 0 a flat cone, 1 round down to the border.
 float box=0;          // 1 a flatter back with steeper sides, as a box turtle.
 float bulge=0;        // How far each plate stands up in its middle.
 float lip=.028f;      // Thickness of the border.
 float belly=.66f;     // Width of the flat plate underneath, as a part of the shell.
 float round(const float *v,float a)const{
  static constexpr float at[]={0,1,2,3,4,5,6,7,8,9,10,11,12};
  a=ab(a);if(a>PI)a=TAU-a;return curve(v,at,13,a*(12/PI));
 }
 float height(float r,float a)const{
  r=mn(1,r);const float q=sq(r),f=1-mix(q,sq(q),box);
  return mix(round(edge,a),top,mix(f,root(mx(0,f)),dome));
 }
 // r is 1 on the border.
 V at(float r,float a)const{const float l=r*round(rim,a);return {l*cos1(a),l*sin1(a),height(r,a)};}
 V on(float x,float y)const{const float a=angleOf(y,x);return {x,y,height(root(x*x+y*y)/round(rim,a),a)};}
 V normal(float x,float y)const{
  const float a=angleOf(y,x),r=root(x*x+y*y)/round(rim,a);
  if(r>.96f){x*=.96f/r;y*=.96f/r;}
  constexpr float e=.012f;const float g=on(x+e,y).z-on(x-e,y).z,h=on(x,y+e).z-on(x,y-e).z;
  return norm(axisX*(-g)+axisY*(-h)+axisZ*(2*e));
 }
};
// paint(Spot): u runs from the middle of a plate (0) to its seam (1), side
// changes from ray to ray (-1 to 1), and top says where: 0 to 4 the middle row
// from the neck, 5 to 12 the sides, 20 and up the border from the neck round
// (u is 1 on its seams), -1 underneath, where u is 0 in the middle.
ONE_COPY void greenSeaTurtleShell(const Beast &b,const GreenSeaTurtleShell &s,Dye paint){
 auto &K=greenSeaTurtleKnots;
 constexpr float ring=.885f;
 auto low=[&](float r,float a){
  // From the border in under the shell to the flat plate of the belly.
  const float e=s.round(s.edge,a)-s.lip,l=(r>.98f?.985f:r)*s.round(s.rim,a);
  const float h=r>.98f?e:r>s.belly?mix(s.under+.030f,e,.40f):r>.3f?s.under+.030f*sm(s.belly*.6f,s.belly,r):s.under;
  return V{l*cos1(a),l*sin1(a),h};
 };
 auto belly=[&](int row,int col,float r,float a){
  const V p=low(r,a),n=norm(axisX*(cos1(a)*r*r)+axisY*(sin1(a)*r*r)-axisZ*(1.05f-.8f*r*r));
  K[row][col]={pos(p.x,p.y,p.z),n,paint({r,p.x,p.y,p.z,0,-1})};
 };
 if(b.far){
  // One closed skin from the belly over the border to the back.
  const int n=crowdLOD>1?6:8;
  for(int i=0;i<=n;i++){
   const float a=TAU*(i%n)/n;
   belly(0,i,0,a);belly(1,i,s.belly,a);
   static constexpr float R[]={1,.80f,.48f,0};
   for(int j=0;j<4;j++){
    V p=s.at(R[j],a);if(j==3)p.z-=.10f*(s.top-s.edge[0]);
    K[j+2][i]={pos(p.x,p.y,p.z),s.normal(p.x,p.y),paint({.55f,p.x,p.y,p.z,(i&1)?.5f:-.5f,j?float(5+j):21.f})};
   }
  }
  greenSeaTurtleSheet(n,5);return;
 }
 {
  // Seen from the side its bridge and belly show, so they are always there.
  const int n=b.near?14:8;const float R[]={0,s.belly*.72f,s.belly,.84f,1};
  for(int i=0;i<=n;i++)for(int j=0;j<5;j++)belly(j,i,R[j],TAU*(i%n)/n);
  greenSeaTurtleSheet(n,4);
 }
 {
  // The border: one plate at the neck and twelve on each side.
  const int each=b.near?3:1,n=25*each;
  for(int i=0;i<=n;i++){
   const int e=i%each,plate=(i/each)%25;const float t=e==0?0:e==1?.16f:.84f;
   const float a=TAU*(i/each+t-.5f)/25,seam=each>1?e?0:1:.35f;
   const float id=20+mn(plate,25-plate);
   for(int j=0;j<3;j++){
    V p=s.at(j?1:ring-.02f,a);
    if(!j)p.z-=.005f;
    V m=norm(axisX*cos1(a)+axisY*sin1(a)),q=s.normal(p.x,p.y);
    if(j==2){p=low(1,a);q=m-norm(axisZ)*.6f;}else if(j)q=q+m*.5f;
    K[i][j]={pos(p.x,p.y,p.z),norm(q),paint({seam,p.x,p.y,p.z,j-1.f,id})};
   }
  }
  greenSeaTurtleSheet(2,n);
 }
 // Seams of the back, for the left side: the zigzag between the middle row and
 // the side plates, and where seams meet the border.
 static constexpr float M[][2]={{.53f,.25f},{.35f,.37f},{.16f,.24f},{-.02f,.36f},{-.22f,.23f},{-.38f,.32f},{-.58f,.17f}},Q[]={.42f,1.06f,1.60f,2.18f,2.76f};
 struct Node {float x,y,a;bool out;};
 auto node=[&](int i,int j){
  // 0 to 6 inside, 10 to 14 on the border.
  if(i>9){const float a=j*Q[i-10];const V p=s.at(ring,a);return Node{p.x,p.y,a,true};}
  return Node{M[i][0]*(M[i][0]>0?s.rim[0]:s.rim[12]),j*M[i][1]*s.rim[6],0,false};
 };
 static constexpr signed char P[9][5]={{10,0,-1},{0,1,2,-1},{2,3,4,-1},{4,5,6,-1},{6,14,-1},{10,0,1,11,-1},{1,2,3,12,11},{3,4,5,13,12},{5,6,14,13,-1}};
 const float step=b.close?.108f:b.near?.13f:.30f;
 for(int id=0;id<13;id++){
  const int kind=id<5?id:5+(id-5)/2,side=id<5||(id-5)%2==0?1:-1;
  Node v[8];int n=0;
  for(int i=0;i<5&&P[kind][i]>=0;i++)v[n++]=node(P[kind][i],side);
  if(id<5)for(int i=n-1;i>=0;i--)v[n++]=node(P[kind][i],-1);
  float area=0,cx=0,cy=0;
  for(int i=0;i<n;i++){const Node &p=v[i],&q=v[(i+1)%n];area+=p.x*q.y-q.x*p.y;cx+=p.x/n;cy+=p.y/n;}
  // The oldest part of a plate lies towards the tail.
  cx-=.030f*s.rim[12]/.57f;
  const V mid=s.on(cx,cy),up=s.normal(cx,cy);
  int c=0;
  auto rays=[&](float x,float y){
   const float ray=(c&1?1:-1)*(.45f+.55f*rand1(U(id*41+c)));
   const int rows=b.near?4:3;
   for(int j=0;j<rows;j++){
    static constexpr float near[]={0,.46f,.91f,1},wide[]={0,.80f,1};
    const float t=b.near?near[j]:wide[j];
    const float X=mix(cx,x,t),Y=mix(cy,y,t);const V p=j?s.on(X,Y):mid,m=j?s.normal(X,Y):up;
    const V away=norm(axisX*(X-cx)+axisY*(Y-cy));
    K[j][c]={pos(p.x,p.y,p.z)+m*(b.k*s.bulge*(1-sq(t))),j&&s.bulge>0?norm(m+away*(s.bulge*22*t)):m,paint({t,p.x,p.y,p.z,ray,float(id)})};
   }
   c++;
  };
  for(int i=0;i<n;i++){
   const Node &p=v[i],&q=v[(i+1)%n];
   const int cut=int(mx(1,fl(root(sq(p.x-q.x)+sq(p.y-q.y))/step+.5f)));
   for(int e=0;e<cut&&c<26;e++){
    const float t=float(e)/cut;
    if(p.out&&q.out){float a=q.a;if(ab(a-p.a)>PI)a+=a<0?TAU:-TAU;const V o=s.at(ring,mix(p.a,a,t));rays(o.x,o.y);}
    else rays(mix(p.x,q.x,t),mix(p.y,q.y,t));
   }
  }
  for(int j=0;j<4;j++)K[j][c]=K[j][0];
  greenSeaTurtleSheet(c,b.near?3:2,area>0);
 }
}
// A flipper. cut has rows of {how far along it, front edge, back edge}. The
// angles are at the root and at the tip: sweep turns it back, flap lifts it,
// twist raises its front edge. floor is the height it can't sink below.
struct GreenSeaTurtleFin {V root;float len,sweep[2],flap[2],twist[2],thick;const float (*cut)[3];int n;};
ONE_COPY void greenSeaTurtleFin(const Beast &b,const GreenSeaTurtleFin &q,int j,float floor,Dye paint,int rows=9,int sides=10){
 if(!b.close){rows=b.near?rows*2/3:b.far?crowdLOD>1?rows/4:rows/3:rows/2;sides=b.near?8:b.far?4:6;}
 float at[12],lead[12],trail[12];
 for(int i=0;i<q.n;i++){at[i]=q.cut[i][0];lead[i]=q.cut[i][1];trail[i]=q.cut[i][2];}
 open(sides);V c=q.root;
 for(int r=0;r<=rows;r++){
  // Closer rows where the tip rounds off.
  const float v=float(r)/rows,u=v*(1.25f-.25f*v),before=r?(r-1.f)/rows:0,w=before*(1.25f-.25f*before);
  const float a=mix(q.sweep[0],q.sweep[1],u),f=mix(q.flap[0],q.flap[1],u),t=mix(q.twist[0],q.twist[1],u);
  const float sa=sin1(a),ca=cos1(a),sf=sin1(f),cf=cos1(f);
  const V d={-sa*cf,j*ca*cf,sf},n={sa*sf,-j*ca*sf,cf},e=V{ca,j*sa,0}*cos1(t)+n*sin1(t),up=cross(d,e);
  if(r)c=c+d*(q.len*(u-w));
  const float x=curve(lead,at,q.n,u),y=curve(trail,at,q.n,u),thick=q.thick*mix(1,.17f,sm(0,.65f,u));
  for(int i=0;i<=sleeve.sides;i++){
   const float g=TAU*(i%sleeve.sides)/sleeve.sides,s=cos1(g),h=sin1(g),over=h*(j>0?-1:1);
   V p=c+e*(mix(y,x,.5f+.5f*s))+up*(h*thick*(.75f+.25f*s));
   p.z=mx(p.z,floor+thick*(1+over));
   sleeve.p[r][i]=pos(p.x,p.y,p.z);sleeve.at[r][i]={u,p.x,p.y,p.z,s,over};
  }
  sleeve.share[r]=0;sleeve.n++;
 }
 stitch(paint);
}
// One flat scale on the skin in the sleeve: turn as in crocodileOn, u along it
// from 0 to 1. half sizes in the same units.
void greenSeaTurtleScale(Fans &fans,float u,float turn,float du,float dturn,float lift,V mid,V rim){
 static constexpr float A[]={1,.5f,-.5f,-1,-.5f,.5f,1},B[]={0,1,1,0,-1,-1,0};
 const float n=sleeve.n-1;
 auto knot=[&](float x,float y,float h,V col){const CrocodilePlace o=crocodileOn(n*mx(.001f,mn(.999f,u+x*du)),turn+y*dturn);return bodyChip::Knot{o.p+o.n*h,o.n,col};};
 bodyChip::Knot *k=fans.add(knot(0,0,lift*1.6f,mid));
 for(int i=0;i<7;i++)k[i]=knot(A[i],B[i],lift,rim);
}
// Rows of scales on the upper side of the flipper in the sleeve.
void greenSeaTurtleScales(const Beast &b,int j,int along,int across,float from,float to,V dark,V light){
 Fans fans(6);const float du=(to-from)/along;
 for(int r=0;r<along;r++)for(int c=0;c<across;c++){
  const float y=.80f*(2*(c+.5f)/across-1),s=root(1-y*y),u=from+du*(r+(c&1?.75f:.25f));
  const float turn=angleOf(s,y)*(j>0?-1:1);
  greenSeaTurtleScale(fans,u,turn,du*.60f,.73f/across/s,.0035f*b.k,mix(dark,light,.22f*rand1(U(r*7+c))),dark);
 }
}
constexpr float greenSeaTurtleRim[]={.488f,.498f,.500f,.486f,.462f,.442f,.430f,.426f,.430f,.444f,.474f,.522f,.575f};
constexpr float greenSeaTurtleEdge[]={.272f,.266f,.250f,.230f,.214f,.205f,.200f,.196f,.192f,.186f,.180f,.172f,.165f};
constexpr float greenSeaTurtleWing[][3]={{0,.070f,-.080f},{.20f,.080f,-.112f},{.36f,.078f,-.120f},{.50f,.088f,-.108f},{.62f,.078f,-.094f},{.77f,.040f,-.085f},{.90f,-.014f,-.082f},{.97f,-.052f,-.083f},{1,-.072f,-.080f}};
constexpr float greenSeaTurtleRudder[][3]={{0,.055f,-.060f},{.30f,.062f,-.070f},{.62f,.078f,-.095f},{.85f,.060f,-.100f},{.96f,.025f,-.075f},{1,-.010f,-.045f}};
void draw57(const Call &a){
 Beast b=loose(a,.27f);
 const float pup=1-sm(.15f,.55f,a.self.grown),k=b.k,own=TAU*b.idle.seed;
 const bool ridden=a.mounted||bonds::ridden(),dead=foldBody>0,swim=!dead&&(a.swimming||ridden&&waterDepth(a.x+modelTail.x,a.y+modelTail.y)>.3f*k),land=!swim&&!dead;
 if(land&&a.d<92)contact(a.x,a.y,.60f*k,.44f*k,a.d,a.z,rgb(0x444527),true);
 const Move &m=b.move;
 const float ease=ridden?.4f:1,rest=dead?0:b.rest,eat=dead?0:b.eat*(1-rest),still=1-m.go;
 // In water: slow beats of the wings, led by the shoulder. Hanging still it
 // only trims.
 const float beat=1.45f*a.phase+own+.30f*sin1(T*.8f+own),power=ease*mix(.55f,1,m.go)*(1-.6f*rest);
 // On land: both front flippers reach ahead together, and press.
 Foot fore=foot(m,1,1,.30f),hind=foot(m,-1,1,.20f);
 const float press=land&&fore.down?m.go*sin1(PI*sat(.5f-fore.reach/mx(.02f,m.sweep))):0;
 const float lift=swim?-.022f*power*sin1(beat-.5f):land?.030f*press*ease-.022f:0;
 const float pitch=swim?.045f*power*sin1(beat+.9f):land?.075f*press*ease:0;
 const V moss=mix(rgb(0x5a6038),rgb(0x2c3338),pup),brown=mix(rgb(0x4b3a22),rgb(0x20262c),pup),amber=mix(rgb(0xa58546),rgb(0x46515a),pup);
 const V dark=mix(rgb(0x443d28),rgb(0x23292e),pup),cream=mix(rgb(0xe3d197),rgb(0xeceade),pup),plate=mix(rgb(0xf8e294),rgb(0xf1efe4),pup);
 auto shellPaint=[&](const Spot &s){
  if(s.top<0){
   // Flat plates below, with a soft seam down the middle.
   const V c=plate*(1-.10f*sm(.035f,.0f,ab(s.y)));
   return mix(c,mix(cream,moss,.45f),sm(.90f,1.f,s.u));
  }
  const float n=.12f*(blot(s.x+own,s.y,0,.16f)-.5f);
  if(s.top>19.f){
   // The border is paler on its rim, darker in its seams.
   V c=mix(mix(brown,amber,.45f),mix(amber,cream,mix(.30f,.9f,pup)),s.side>-.5f?1:0);
   return mix(c,brown*.8f,.75f*s.u)*(1+n);
  }
  // Rays from the oldest corner of each plate to its seams.
  V c=mix(mix(moss,amber,.60f),s.side>0?mix(amber,cream,.12f):mix(moss,brown,.70f),sm(0,.45f,s.u)*mix(.45f,1,ab(s.side))*(1-.6f*pup));
  if(!b.far)c=mix(c,brown*.62f,sm(b.near?.91f:.8f,1,s.u)*(b.near?.9f:.6f));
  return c*(1+2*n);
 };
 static constexpr float hull=.030f;
 const GreenSeaTurtleShell shape={greenSeaTurtleRim,greenSeaTurtleEdge,.435f+.022f+.003f*b.idle.breath*still,hull,.30f};
 // A place on the leaning body, in the axes of the ground.
 const float cp=cos1(pitch),sp=sin1(pitch);
 auto body=[&](float x,float y,float z){return V{x*cp-z*sp,y,z*cp+x*sp+lift};};
 {
  GreenSeaTurtleTilt tilt(lift,pitch);
  greenSeaTurtleShell(b,shape,shellPaint);
  // A short tail. Only an old male's is long.
  if(!b.far){
   const float l=mix(.10f,.30f,a.self.male()?a.self.grown:0),w=.05f*sin1(T*.6f+own)*(1-foldBody);
   const V c[]={pos(-.44f,0,.105f),pos(-.545f,.2f*w,.105f),pos(-.52f-.5f*l,.5f*w,.092f),pos(-.52f-l,w,.075f)};const float r[]={.058f,.046f,.034f,.006f};
   hose(c,r,4,[&](const Spot &s){return mix(cream,dark,sm(-.4f,.3f,s.top));},b.near?7:4);
  }
 }
 const float floor=land?.004f:-9;
 auto fin=[&](const Spot &s){
  // Dark above with a pale hem, pale below but for the tip.
  const V up=b.near?mix(cream,dark,.45f+.35f*sm(.0f,.25f,s.u)):mix(dark,cream,.10f);
  const V low=mix(cream,dark,.65f*sm(.55f,.95f,s.u));
  return mix(mix(low,up,sm(-.25f,.20f,s.top)),cream,(b.near?.55f:.3f)*sm(.80f,1,ab(s.side)));
 };
 const float big=1+.14f*pup;
 for(int j=-1;j<=1;j+=2){
  const float mirror=j*.05f*sin1(T*.5f+own);
  GreenSeaTurtleFin wing={body(.315f,j*.130f,.150f),.735f*big,{},{},{},.072f,greenSeaTurtleWing,9};
  GreenSeaTurtleFin rudder={body(-.300f,j*.140f,.118f),.415f*big,{},{},{},.038f,greenSeaTurtleRudder,6};
  auto set=[](float *p,float x,float y){p[0]=x;p[1]=y;};
  if(swim){
   const float s=sin1(beat),t=sin1(beat-.75f),v=cos1(beat);
   set(wing.sweep,.30f-.20f*power*v+.55f*rest,.62f-.34f*power*cos1(beat-.6f)+.7f*rest);
   set(wing.flap,-.10f+.24f*power*s,.02f+1.12f*power*t+mirror);
   set(wing.twist,.18f*power*v,.55f*power*cos1(beat-.5f));
   set(rudder.sweep,1.02f+.05f*s,1.22f+mirror);
   set(rudder.flap,-.05f+.10f*power*sin1(beat-1.6f),-.06f+.18f*power*sin1(beat-2.2f)+mirror);
   set(rudder.twist,.10f,.05f);
  }else{
   // The sole of the wing stays where it was put while the body slides on.
   const float turn=land?-fore.reach*1.9f*ease:0,high=land?fore.lift*ease:0,back=.55f*rest;
   set(wing.sweep,.36f+turn+back,.98f+.75f*turn+.55f*rest);
   set(wing.flap,dead?-.10f:-.34f+2.4f*high,dead?.05f:.06f+3.2f*high);
   set(wing.twist,.10f,.04f);
   const float kick=land?-hind.reach*1.5f*ease:0,up=land?hind.lift*ease:0;
   set(rudder.sweep,.98f+kick+.15f*rest,1.16f+kick+.15f*rest);
   set(rudder.flap,dead?0:-.32f+2*up,.02f+2*up);
   set(rudder.twist,.05f,0);
  }
  for(int i=-1;i<=1;i+=2){
   const GreenSeaTurtleFin &q=i>0?wing:rudder;const float s=q.sweep[0],f=q.flap[0],l=.6f*q.len;
   care::segment(i,j,0,pos(q.root.x,q.root.y,q.root.z),pos(q.root.x-l*sin1(s)*cos1(f),q.root.y+j*l*cos1(s)*cos1(f),q.root.z+l*sin1(f)));
   greenSeaTurtleFin(b,q,j,floor,fin,i>0?8:5,i>0?10:8);
   if(b.near)greenSeaTurtleScales(b,j,i>0?6:3,i>0?b.close?4:3:3,i>0?.26f:.42f,.94f,dark,moss);
   care::finishLeg();
  }
 }
 // Neck and head. It looks round, grazes and nods with each stroke.
 const float look=dead?0:mx(-.9f,mn(.9f,.8f*encounter::gaze(a.x,a.y,a.heading,a.id).angle+1.1f*(bonds::active?mx(-.25f,mn(.25f,bonds::active[12])):headTurn)));
 const float nod=swim?.05f*sin1(beat-1.2f)*power:.10f*press;
 const float raise=dead?-.10f:mix(mix(.20f+nod+.05f*sin1(T*.45f+own)*still,-.42f,rest),-.62f+.06f*sin1(4.3f*T+own),eat);
 const V from=body(.36f,0,.170f),bend=body(.50f,0,.180f);
 const float reach=.135f,ca=cos1(raise),sa=sin1(raise),cy=cos1(.55f*look),sy=sin1(.55f*look);
 V joint={bend.x+reach*ca*cy,reach*ca*sy,bend.z+reach*sa};
 const V throat=pos(bend.x,0,bend.z),nape=pos(joint.x,joint.y,joint.z);
 {
  const V c[]={pos(from.x,0,from.z),mix(pos(from.x,0,from.z),throat,.6f),mix(throat,nape,.15f),mix(throat,nape,.60f),nape+(nape-throat)*.12f};
  const float r[]={.105f,.108f,.100f,.090f,.080f};
  auto neck=[&](const Spot &s){return mix(cream,mix(dark,cream,.22f),sm(-.30f,.45f,s.top));};
  if(b.far){const V d[]={c[0],c[2],c[4]};const float w[]={r[0],r[2],r[4]};hose(d,w,3,neck,4);}else hose(c,r,5,neck,b.near?10:5,.86f);
  bonds::band(throat,nape,.108f*k,k,.62f);
 }
 b.joint=nape;b.headYaw=look;b.headAngle=dead?.05f:mix(mix(.02f-.5f*nod,.10f,rest),.55f-.10f*sin1(4.3f*T+own),eat);
 {
  Head head(b);
  const float size=1.12f*(1+.22f*pup);axisX=axisX*size;axisY=axisY*size;axisZ=axisZ*size;b.k*=size;
  static constexpr Station skull[]={{-.050f,.000f,.066f,.062f,.062f},{.000f,.004f,.086f,.078f,.070f},{.055f,.007f,.096f,.085f,.073f},{.110f,.004f,.091f,.080f,.068f},{.155f,-.004f,.077f,.066f,.058f},{.190f,-.013f,.059f,.050f,.045f},{.214f,-.022f,.040f,.034f,.030f},{.226f,-.028f,.018f,.016f,.014f}};
  const V horn=mix(rgb(0x9b8a55),rgb(0x3a4146),pup);
  shell(b,skull,8,[&](const Spot &s){
   const V roof=b.near?mix(cream,dark,.12f):mix(dark,cream,.2f);
   V c=mix(cream,roof,sm(-.45f,-.05f,s.top));
   // The horny beak, over the jaw.
   return mix(c,mix(cream,horn,sm(-.55f,-.30f,s.top)),sm(.68f,.80f,s.u));
  },11,12);
  if(b.near){
   // Large scales with pale borders: three down the middle, the rest in pairs.
   static constexpr float S[][4]={{.13f,1.571f,.080f,.30f},{.31f,1.571f,.090f,.40f},{.50f,1.571f,.085f,.24f},
    {.18f,.98f,.080f,.24f},{.36f,.86f,.075f,.22f},{.545f,1.02f,.085f,.24f},{.72f,1.27f,.085f,.27f},
    {.21f,.47f,.070f,.22f},{.38f,.41f,.066f,.18f},{.22f,.02f,.070f,.20f},{.38f,.03f,.066f,.16f},{.09f,.70f,.050f,.24f},{.09f,.22f,.050f,.20f},{.52f,-.13f,.075f,.13f},{.36f,-.31f,.075f,.14f}};
   {
    Fans fans(6);
    for(int i=0;i<15;i++)for(int j=i<3?1:-1;j<=1;j+=2){
     const float *q=S[i];const V c=mix(dark,moss,.35f*rand1(U(i*5+1)));
     greenSeaTurtleScale(fans,q[0],j>0?q[1]:PI-q[1],q[2],q[3],.0016f*b.k,mix(c,amber,.20f),c);
    }
   }
   const float last=sleeve.n-1;
   for(int j=-1;j<=1;j+=2){
    auto skin=[&](float u,float turn){return crocodileOn(last*u,j>0?turn:PI-turn).p;};
    // A calm mouth line, and the nostrils above the beak.
    static constexpr float lip[][2]={{.985f,-.60f},{.90f,-.47f},{.78f,-.43f},{.64f,-.46f},{.52f,-.40f}};
    for(int i=0;i<4;i++)rod(skin(lip[i][0],lip[i][1]),skin(lip[i+1][0],lip[i+1][1]),b.k*.0032f,b.k*(i<3?.0032f:.001f),dark*.6f,4);
    oval(skin(.925f,1.05f),{.0055f,.0045f,.0045f},anatomy::ink,5);
   }
  }
  if(!b.far)almond(b,{.112f,b.near?.0715f:.082f,.030f},(b.near?.0255f:.021f)*(1+.12f*pup),rgb(0x3b2817),mix(dark,moss,.4f),.36f,.90f,-.10f);
 }
}
}
