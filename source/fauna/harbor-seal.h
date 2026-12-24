#pragma once
// Harbour seal. One plump spindle from tail to nose, bent along its middle
// line: it bounces on its belly, lies like a banana, and sculls in water.
namespace beasts {
struct HarborSealAt {V c,f,l,u;};
struct HarborSeal {
 static constexpr int all=18,steps=36;
 static constexpr float tail=-.80f,snout=.99f,neck=.55f;
 const Beast &b;
 float X[all],Z[all],W[all],Up[all],Dn[all],P[steps+1],Q[steps+1],small,head;
 V C[steps+1];bool land;
 HarborSeal(const Beast &beast,float pup,float bull,bool onLand):b(beast),small(1-.12f*pup),head(1+.14f*pup),land(onLand){
  static constexpr float T0[all][5]={
   {-.80f,.022f,.024f,.010f,.010f},{-.74f,.016f,.044f,.028f,.026f},{-.69f,.008f,.072f,.062f,.058f},{-.58f,0,.128f,.122f,.112f},{-.42f,0,.202f,.204f,.186f},
   {-.22f,0,.275f,.276f,.255f},{.02f,0,.318f,.322f,.302f},{.24f,0,.304f,.306f,.304f},{.42f,0,.246f,.256f,.262f},{.54f,0,.194f,.202f,.205f},
   {.63f,0,.168f,.174f,.168f},{.71f,0,.161f,.164f,.150f},{.79f,0,.153f,.147f,.132f},{.86f,-.004f,.122f,.108f,.108f},{.905f,-.014f,.094f,.072f,.084f},
   {.945f,-.020f,.078f,.054f,.068f},{.975f,-.024f,.054f,.037f,.048f},{.99f,-.026f,.018f,.012f,.018f}};
  for(int i=0;i<all;i++){
   const float *q=T0[i],h=sm(.50f,.72f,q[0]),e=mix(1+.05f*pup*sm(.6f,.2f,ab(q[0])),head,h)*(1+.09f*bull*sm(.25f,0,ab(q[0]-.55f)));
   X[i]=q[0];Z[i]=q[1];W[i]=q[2]*e;Up[i]=q[3]*e;Dn[i]=q[4]*e*(1+.012f*b.idle.breath*(1-h));
  }
 }
 // P is how far the body points up at each step from tail to snout, Q how far
 // to its left. The middle stays in its place, or its belly on the ground.
 void settle(float hop){
  constexpr float d=(snout-tail)/steps;const int o=16;
  C[o]={0,0,.31f};
  auto step=[&](int i){
   const float x=tail+(i+.5f)*d,p=.5f*(P[i]+P[i+1]),q=.5f*(Q[i]+Q[i+1]),s=d*(x<neck?small:head);
   return V{cos1(p)*cos1(q)*s,cos1(p)*sin1(q)*s,sin1(p)*s};
  };
  for(int i=o;i<steps;i++)C[i+1]=C[i]+step(i);
  for(int i=o;i>0;i--)C[i-1]=C[i]-step(i-1);
  if(!land)return;
  float low=9;for(int i=0;i<=steps;i++)low=mn(low,C[i].z+cos1(P[i])*(curve(Z,X,all,tail+i*d)-curve(Dn,X,all,tail+i*d)));
  for(V &c:C)c.z+=hop-low-.030f;
 }
 HarborSealAt at(float x)const{
  const float t=mx(0,mn(steps-.001f,(x-tail)*(steps/(snout-tail))));const int i=int(t);
  const float p=mix(P[i],P[i+1],t-i),q=mix(Q[i],Q[i+1],t-i),a=cos1(p),e=sin1(p),g=cos1(q),h=sin1(q);
  return {mix(C[i],C[i+1],t-i),{a*g,a*h,e},{-h,g,0},{-e*g,-e*h,a}};
 }
 // From rig units to the world. What would sink into the soil spreads on it.
 V out(V p)const{if(land&&p.z<.004f)p.z=.004f;return pos(p.x,p.y,p.z);}
 // A place on the skin, g round it from its left (0) over its back (a quarter).
 V skin(const HarborSealAt &o,float x,float w,float up,float dn,float z,float g,float lift=0)const{
  const float s=cos1(g),t=sin1(g);
  float e=1;
  if(x>.74f){
   // Whisker pads, a hollow for each eye and a soft brow over it.
   auto bump=[&](float u,float v,float r,float h){return sm(1,0,root(sq((x-u)/r)+sq((t-v)/h)))*sm(.05f,.45f,ab(s));};
   e+=.17f*bump(.93f,-.22f,.060f,.75f)-.07f*bump(.845f,.35f,.050f,.45f)+.05f*bump(.80f,.80f,.055f,.45f);
  }
  return o.c+o.l*(s*(w*e+lift))+o.u*(z+t*((t>0?up:dn)*e+lift));
 }
 V skin(float x,float g,float lift=0)const{return skin(at(x),x,curve(W,X,all,x),curve(Up,X,all,x),curve(Dn,X,all,x),curve(Z,X,all,x),g,lift);}
 void body(Dye paint)const{
  int rings=b.close?40:b.near?28:crowdLOD>1?9:b.far?13:20;
  open(b.close?20:b.near?16:b.far?8:12);
  for(int r=0;r<=rings;r++){
   // Half of the rows are for the neck and head.
   const float t=2.f*r/rings,v=2-t,x=t<1?mix(tail,neck,t):snout-(snout-neck)*v*root(root(v));
   const HarborSealAt o=at(x);const float w=curve(W,X,all,x),up=curve(Up,X,all,x),dn=curve(Dn,X,all,x),z=curve(Z,X,all,x);
   for(int i=0;i<=sleeve.sides;i++){
    const float g=TAU*(i%sleeve.sides)/sleeve.sides,s=cos1(g),h=sin1(g);
    sleeve.p[r][i]=out(skin(o,x,w,up,dn,z,g));sleeve.at[r][i]={t*.5f,x,w*s,z+h*(h>0?up:dn),s,h};
   }
   sleeve.share[r]=0;sleeve.n++;
  }
  stitch(paint);
 }
 // A flipper: five toes in one web, from a to c, bowed through m. chord runs
 // over the web to its first toe. w0 and w1 are half its width at both ends,
 // notch lets the outer toes reach further, slant the first one.
 void flipper(V a,V m,V c,V chord,float w0,float w1,float thick,float notch,float slant,V dark,Dye paint)const{
  const int rows=b.close?6:b.near?4:crowdLOD>1?2:3;
  open(b.close?16:b.near?10:b.far?4:6);
  auto way=[&](float v){return mix(mix(a,m,v),mix(m,c,v),v);};
  V e,d,n;float w=0;
  for(int r=0;r<=rows;r++){
   const float v=float(r)/rows;
   d=norm(mix(m-a,c-m,v));e=norm(chord-d*dot(chord,d));n=cross(d,e);w=mix(w0,w1,sm(.15f,.95f,v));
   for(int i=0;i<=sleeve.sides;i++){
    const float g=TAU*(i%sleeve.sides)/sleeve.sides,s=cos1(g),h=sin1(g),toe=cos1(5*PI*s)*v;
    sleeve.p[r][i]=out(way(v)+e*(s*w)+d*(v*v*v*(notch*s*s+slant*s+.007f*toe))+n*(h*thick*(1-.72f*v)*(1+.30f*toe)));
    sleeve.at[r][i]={v,0,0,0,s,h};
   }
   sleeve.share[r]=0;sleeve.n++;
  }
  stitch(paint);
  if(b.close)for(int i=-2;i<=2;i++){
   const float s=i*.4f;const V p=c+e*(s*w)+d*(notch*s*s+slant*s-.012f)+n*(thick*.20f);
   rod(out(p),out(p+d*.036f-n*.004f),b.k*.0050f,0,dark,4);
  }
 }
};
void draw133(const Call &a){
 Beast b=loose(a,.45f);
 const float pup=1-a.self.grown,bull=a.self.male()?a.self.grown:0,own=b.idle.seed,k=b.k;
 const bool ridden=a.mounted||bonds::ridden(),dead=foldBody>0,swim=!dead&&(a.swimming||ridden&&waterDepth(a.x+modelTail.x,a.y+modelTail.y)>.3f*k);
 if(!swim&&!dead&&a.d<92)contact(a.x,a.y,.78f*k,.36f*k,a.d,a.z,rgb(0x444527),true);
 HarborSeal h(b,pup,bull,!swim);
 const Move &m=b.move;
 const float ease=ridden?.35f:1,go=swim?0:m.go*ease,still=dead||swim?0:1-m.go,rest=still*b.rest,eat=swim?0:b.eat*(1-rest);
 const float beat=3*a.phase+.45f*sin1(T*.9f+TAU*own),lazy=sin1(T*.37f+TAU*own);
 const float turn=dead?0:mx(-1.f,mn(1.f,.9f*encounter::gaze(a.x,a.y,a.heading,a.id).angle+1.2f*(bonds::active?mx(-.25f,mn(.25f,bonds::active[12])):headTurn)));
 // How it holds itself: neck, head and tail, each as an angle.
 const float raise=dead?0:swim?.05f:mix(mix(.56f+.10f*lazy*still,.95f+.05f*lazy,rest),-.66f,eat);
 const float face=dead?-.05f:swim?0:mix(mix(.04f,.30f,rest),-.42f+.05f*sin1(5.1f*T+TAU*own),eat);
 const float stern=swim?0:mix(.32f,-.66f-.05f*lazy,rest);
 for(int i=0;i<=h.steps;i++){
  const float x=mix(h.tail,h.snout,float(i)/h.steps),aft=sm(.10f,-.75f,x),fore=sm(.08f,.44f,x),nose=sm(.54f,.76f,x);
  // On land a hump runs from the hips to the chest.
  const float hump=(.27f+.07f*m.trot)*go*sin1(TAU*(m.cycle-fl(m.cycle))+3.2f*x);
  h.P[i]=mix(raise*fore+stern*aft+hump,face+.25f*hump,nose);
  h.Q[i]=turn*sm(.26f,.74f,x)+(swim?ease*(.46f*aft*sin1(beat+2.4f*x)-.05f*sin1(beat)):.06f*go*aft*sin1(TAU*(m.cycle-fl(m.cycle))));
 }
 h.settle(.035f*go*(1+sin1(TAU*(m.cycle-fl(m.cycle))+1.2f)));
 const V back=mix(rgb(0x65707a),rgb(0x9aa3a6),.55f*pup)*(1-.08f*bull),flank=mix(rgb(0x98a3aa),rgb(0xc3c8c6),.6f*pup),belly=rgb(0xdedbd0),dark=rgb(0x353c45),ink=rgb(0x15141a);
 auto coat=[&](const Spot &s){
  V c=mix(belly,flank,sm(-.80f,-.20f,s.top));c=mix(c,back,sm(-.05f,.80f,s.top)*sm(1.02f,.80f,s.x));
  // Clouds of darker hair.
  if(!b.far)c=c*(.93f+.14f*blot(s.x+3*own,s.y,s.z,.10f));
  // A paler face: muzzle, and round each eye.
  c=mix(c,mix(flank,belly,.55f),.75f*sm(.86f,.93f,s.x)*sm(.95f,.2f,s.top));
  return mix(c,flank*1.08f,.6f*sm(.075f,.03f,root(sq(s.x-.845f)+sq((s.top-.42f)*.12f))));
 };
 h.body(coat);
 if(!crowdLOD){
  // Fewer and larger ones do further off, clear of the flatter skin there.
  const float high=b.near?0:b.far?.024f:.010f;
  // Spots with a pale ring, thick on the back and few underneath.
  Fans fans(6);const int n=b.close?140:b.near?90:b.far?30:75;
  for(int i=0;i<n;i++){
   const U id=hash(U(i)*77u+U(own*4096));const float r1=rand1(id),r2=rand1(id+9);
   const float fx=i*.61803f+own+.22f*r1,x=mix(-.66f,.77f,fx-fl(fx)),fg=i*.75488f+.30f*rand1(id+5),g0=PI*.5f+(fg-fl(fg)-.5f)*(x>.6f?3.4f:4.4f),up=sin1(g0);
   const HarborSealAt o=h.at(x);
   const float w=curve(h.W,h.X,h.all,x),hi=curve(h.Up,h.X,h.all,x),lo=curve(h.Dn,h.X,h.all,x),z=curve(h.Z,h.X,h.all,x);
   const float dw=(curve(h.W,h.X,h.all,x+.02f)-curve(h.W,h.X,h.all,x-.02f))*25,size=mix(.017f,.034f,r2*r2)*mix(1,.55f,sm(.45f,.7f,x))*(b.close?1.12f:b.near?1.4f:b.far?2.3f:1.5f);
   const bool halo=b.close&&i%5==0;
   auto knot=[&](float dx,float dg,float lift,V tint,float much){
    const float g=g0+dg/w,s=cos1(g),t=sin1(g),tall=t>0?hi:lo;
    const V c=coat({0,x+dx,w*s,z+tall*t,s,t});
    return bodyChip::Knot{h.out(h.skin(o,.5f,w+dw*dx,hi+dw*dx,lo+dw*dx,z,g,lift+high)+o.f*(dx*(x<h.neck?h.small:h.head))),
     norm(axisY*(o.l.y*s/w)+axisX*((o.l.x*s/w+o.u.x*t/tall)-dw/w*o.f.x)+axisZ*(o.u.z*t/tall-dw/w*o.f.z)+axisY*((o.u.y*t/tall)-dw/w*o.f.y)),mix(c,tint,much)};
   };
   const float show=mix(.40f,.95f,sm(-.7f,.4f,up))*(1-.45f*pup);
   for(int q=halo?0:1;q<2;q++){
    const float r=q?size:size*2.1f,lift=q?.0075f:.0040f;const V tint=q?dark:belly;
    bodyChip::Knot *rim=fans.add(knot(0,0,lift,tint,q?show:.55f));
    for(int e=0;e<=6;e++){
     const float t=TAU*(e%6)/6,l=r*(.78f+.44f*rand1(id+20+e%6));
     rim[e]=knot(l*1.25f*cos1(t),l*sin1(t),q?.0045f:.0025f,tint,q?halo?0:.10f*show:0);
     if(q&&halo)rim[e].col=mix(rim[e].col,belly,.45f);
    }
   }
  }
 }
 // The short front flippers prop it up on land and lie along it in water.
 auto web=[&](const Spot &s){return mix(mix(flank,back,.45f),dark,.45f*sm(.2f,1,s.u))*(b.near?.92f+.10f*cos1(5*PI*s.side)*s.u:1);};
 for(int j=-1;j<=1;j+=2){
  const HarborSealAt o=h.at(.33f);auto in=[&](float x,float y,float z){return o.c+o.f*x+o.l*(j*y)+o.u*z;};
  const float wave=TAU*(m.cycle-fl(m.cycle))+2.2f,step=.09f*go*cos1(wave),lift=.07f*go*mx(0,sin1(wave));
  const V root0=in(0,.215f,-.150f);V mid,tip,chord;
  if(swim){
   const float trim=.02f*sin1(beat*.5f+j)+.10f*mx(0,-j*turn);
   mid=in(-.10f,.325f+trim,-.185f);tip=in(-.27f,.325f+1.6f*trim,-.215f);chord=o.u*-1.f+o.l*(j*.35f);
  }else{
   tip={o.c.x+mix(-.02f,-.14f,rest)+step,o.c.y+j*mix(.43f,.38f,rest),.016f+lift};
   mid=mix(root0,tip,.5f)+V{.04f,j*.045f,.030f};chord={1,j*.45f,-.10f};
  }
  h.flipper(root0,mid,tip,chord,.052f,.074f,.030f,0,.030f,ink,web);
  // The hind pair always trails, sole to sole, and beats from side to side.
  const HarborSealAt q=h.at(-.66f);auto on=[&](float x,float y,float z){return q.c+q.f*x+q.l*y+q.u*z;};
  auto clear=[&](V p,float z){if(!swim)p.z=mx(p.z,z);return p;};
  const float flick=swim?ease*.15f*sin1(beat-2.5f+.5f*j):0,fan=swim?.5f+.5f*cos1(beat-1.6f+(j>0?0:PI)):.45f*rest*(.5f+.5f*sin1(T*.53f+TAU*own));
  h.flipper(on(.03f,j*.045f,-.006f),clear(on(-.16f,j*.070f+.35f*flick,0),.075f),clear(on(-.335f,j*(.062f+.03f*fan)+flick,.008f),.085f),q.u+q.l*(j*(swim?.15f:.55f)),.040f,mix(.082f,.122f,fan),.030f,.055f,0,ink,web);
 }
 if(!crowdLOD){
  // The face keeps the axes of its head.
  const V O=origin,A=axisX,B=axisY,D=axisZ;
  const HarborSealAt o=h.at(.88f);const float s=h.head;auto turned=[&](V v){return A*v.x+B*v.y+D*v.z;};
  auto place=[&](float x,float g,float lift){return h.out(h.skin(x,g,lift));};
  // Local again: x from the back of the head as on the plan, y and z from its middle.
  auto local=[&](float x,float g,float lift){const V v=h.skin(x,g,lift)-o.c;return V{.88f+dot(v,o.f)/s,dot(v,o.l)/s,dot(v,o.u)/s};};
  const V eyeAt=local(.842f,.42f,b.near?-.021f:-.004f);
  const float hole=curve(h.Z,h.X,h.all,.98f)/s;
  origin=O+turned(o.c-o.f*(.88f*s));axisX=turned(o.f)*s;axisY=turned(o.l)*s;axisZ=turned(o.u)*s;
  Beast f=b;f.k=k*s;
  almond(f,eyeAt,b.near?.040f*(1+.08f*pup):.030f,rgb(0x33241c),mix(flank,back,.45f),.60f,.92f,-.12f);
  oval(pos(.976f,0,hole+.018f),{.020f,.030f,.021f},rgb(0x3d3b41),b.close?12:6);
  if(b.near)for(int j=-1;j<=1;j+=2)rod(pos(.996f,j*.006f,hole+.004f),pos(.986f,j*.020f,hole+.030f),f.k*.0042f,f.k*.0055f,ink,5);
  origin=O;axisX=A;axisY=B;axisZ=D;
  if(b.near)for(int j=-1;j<=1;j+=2){
   auto side=[&](float g){return j>0?g:PI-g;};
   // The mouth: down from the nose and back under the eye.
   static constexpr float lip[][2]={{.986f,-1.45f},{.972f,-1.02f},{.945f,-.80f},{.910f,-.66f},{.875f,-.55f},{.848f,-.47f}};
   for(int i=0;i<5;i++)rod(place(lip[i][0],side(lip[i][1]),.0005f),place(lip[i+1][0],side(lip[i+1][1]),.0005f),k*.0026f,k*(i<4?.0026f:.001f),dark,4);
   // The ear is only a hole.
   oval(place(.765f,side(.22f),-.002f),{.009f,.009f,.009f},ink,5);
   if(b.close)for(int i=0;i<10;i++){
    const bool brow=i>7;const int row=i/4,c=i%4;
    const float x=brow?.862f:.952f-.020f*c-.006f*row,g=brow?.92f+.10f*c:-.02f-.24f*row,len=brow?.055f:.115f+.022f*c;
    const V p=h.skin(x,side(g)),d=norm(o.l*(j*(brow?.5f:1.f))+o.f*(.30f-.16f*c+.03f*b.idle.twitch(j))+o.u*(brow?.9f:-.10f-.22f*row)),q=p+d*(.55f*len);
    rod(h.out(p),h.out(q),k*.0018f,k*.0013f,belly,3);rod(h.out(q),h.out(q+norm(d-o.u*.35f-o.f*.2f)*(.5f*len)),k*.0013f,0,belly,3);
   }
  }
 }
 const HarborSealAt u=h.at(.52f),v=h.at(.64f);
 bonds::band(h.out(u.c),h.out(v.c),.196f*k*(1+.05f*bull),k,.5f,-.03f*k);
}
}
