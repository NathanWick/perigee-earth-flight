#pragma once
// Moray eel, and the body every eel shares: a spine with long waves running to
// the tail, a skin over it, one fin that can go round the tail, and spots.
namespace beasts {
// s runs from the tip of the snout (0) to the tip of the tail (length).
struct MorayEelPlan {
 const float (*size)[4];int sizes; // s, half width, height above and below the middle.
 float length,nose;                // How far the snout lies ahead of the animal's place.
 float head;                       // This much of the front is stiff.
 float level;                      // Height of the middle line when it swims.
 float raise=.15f;                 // How much higher it holds its head at rest.
 float calm=.12f,swing=.85f;       // Bend behind the head and at the tail, in radians.
 float wave=4.2f,pace=2.7f;        // Radians of wave along a metre, and how fast they run.
 float curl=1.15f;                 // How strongly it lies in an S.
};
constexpr int morayEelNodes=64;
struct MorayEelSpine {V p[morayEelNodes],side[morayEelNodes],up[morayEelNodes];float w[morayEelNodes],h[morayEelNodes],l[morayEelNodes],length,beat;};
MorayEelSpine morayEelSpine;
struct MorayEelPlace {V p,ahead,side,up;float w,h,l;};
MorayEelPlace morayEelAt(float s){
 const MorayEelSpine &q=morayEelSpine;
 const float t=mx(0,mn(morayEelNodes-1.001f,s/q.length*(morayEelNodes-1)));const int i=int(t);const float u=t-i;
 const V a=mix(q.side[i],q.side[i+1],u),b=mix(q.up[i],q.up[i+1],u);
 return {mix(q.p[i],q.p[i+1],u),cross(norm(a),b),a,b,mix(q.w[i],q.w[i+1],u),mix(q.h[i],q.h[i+1],u),mix(q.l[i],q.l[i+1],u)};
}
// A place on the skin. turn goes from the back (0) to the belly (PI), left is +.
bodyChip::Knot morayEelOn(float s,float turn,float lift,V col){
 const MorayEelPlace q=morayEelAt(s);const float y=sin1(turn),z=cos1(turn),h=z>0?q.h:q.l;
 return {q.p+q.side*(y*(q.w+lift))+q.up*(z*(h+lift)),norm(q.side*(y*h)+q.up*(z*q.w)),col};
}
ONE_COPY void morayEelLay(Beast &b,const Call &a,const MorayEelPlan &q){
 MorayEelSpine &o=morayEelSpine;constexpr int N=morayEelNodes;
 const float step=q.length/(N-1),own=TAU*b.idle.seed,alive=foldBody>0?0:1,rest=alive*sm(0,1,b.rest);
 const bool seat=bonds::ridden();
 auto look=encounter::gaze(a.x,a.y,a.heading,a.id);
 const float yaw=alive*mx(-.7f,mn(.7f,look.angle*.7f+headTurn))*(1-b.eat);
 // It never hangs quite still.
 o.beat=a.phase*q.pace+alive*(T*.55f+.35f*sin1(T*.43f+own))+own;o.length=q.length;
 const float raise=q.raise*alive*(1-.8f*b.eat)*mx(rest,.35f*(1-b.move.go));
 float at[24],v[3][24],X[N],Y[N],A[N],z[N];
 for(int i=0;i<q.sizes;i++){at[i]=q.size[i][0];for(int j=0;j<3;j++)v[j][i]=q.size[i][j+1];}
 const int mid=int(q.nose/step);
 for(int i=0;i<N;i++){
  const float s=i*step,e=mx(q.head,s);
  o.w[i]=curve(v[0],at,q.sizes,s)*(1+.02f*b.idle.breath*alive*sm(q.head*.5f,q.head*1.5f,s)*sm(q.length*.5f,q.length*.3f,s));
  o.h[i]=curve(v[1],at,q.sizes,s);o.l[i]=curve(v[2],at,q.sizes,s);
  float swim=mix(q.calm,q.swing,sm(q.head,q.length*.75f,s))*(.72f+.28f*b.move.go)*sin1(q.wave*e-o.beat);
  if(seat)swim*=sm(.05f,.45f,ab(s-q.nose));
  const float lie=q.curl*sin1(TAU*(e-q.head)/(.78f*q.length)+.05f*sin1(T*.5f+own));
  A[i]=mix(swim,lie+.10f*swim,rest)+yaw*sm(q.head*2.6f,q.head,s);
  z[i]=mix(q.level,o.l[i]+.008f,mx(rest,1-alive))+raise*sm(q.head*3.2f,q.head*1.05f,s)-.10f*b.eat*alive*sm(q.head*3,q.head,s);
 }
 // At rest it follows the slope of the sea floor.
 if(b.near&&rest>0&&!seat){
  const float up=1/dot(axisZ,axisZ)*axisZ.z,g0=legSupport(origin.x,origin.y,b.z,b.k*.3f);
  float g[7],n[7];
  for(int i=0;i<7;i++){n[i]=i*(N-1)/6.f;const V p=pos(q.nose-n[i]*step*.85f,0,0);g[i]=rest*mx(-.3f,mn(.3f,(legSupport(p.x,p.y,b.z,b.k*.3f)-g0)*up));}
  for(int i=0;i<N;i++)z[i]+=curve(g,n,7,i);
 }
 const float part=sm(q.head,q.length*.75f,q.nose);
 for(int way=-1;way<=1;way+=2){
  float x=0,y=seat?0:(1-rest)*mix(q.calm,q.swing,part)*(.72f+.28f*b.move.go)/q.wave*cos1(q.wave*q.nose-o.beat);
  for(int i=mid;i>=0&&i<N;i+=way){
   X[i]=x;Y[i]=y;const int next=i+way;if(next<0||next>=N)break;
   const float flat=root(mx(.0002f,step*step-sq(z[next]-z[i]))),c=.5f*(A[i]+A[next]);
   x-=way*flat*cos1(c);y-=way*flat*sin1(c);
  }
 }
 for(int i=0;i<N;i++)o.p[i]=pos(X[i],Y[i],z[i]);
 for(int i=0;i<N;i++){
  const V d=norm(o.p[i?i-1:0]-o.p[i<N-1?i+1:i]);V l=axisY*cos1(A[i])-axisX*sin1(A[i]);l=norm(l-d*dot(l,d));
  o.side[i]=l*b.k;o.up[i]=cross(d,l)*b.k;
 }
 // The collar sits behind the head.
 V color;if(bonds::collared(color)){
  open(b.far?8:16);const float s=q.head*1.2f;
  for(int i=0;i<4;i++){const MorayEelPlace c=morayEelAt(s+.028f*(i==0?1:i==1?.7f:i==2?-.7f:-1));const float e=i%3?.013f:.002f;ring(c.p,c.side,c.up,c.w+e,c.h+e,c.l+e,{});}
  stitch([&](const Spot&){return color;},false,false);
  const MorayEelPlace c=morayEelAt(s);bonds::buckle(c.p-c.up*(c.l+.013f),c.p.z,.028f);
 }
}
// The skin. paint gets the resting place: x is s, u is s over the length.
ONE_COPY void morayEelSkin(const Beast &b,Dye paint){
 const int rings=crowdLOD>1?7:b.close?46:b.near?30:b.far?10:20;
 open(b.close?16:b.near?12:b.far?6:8);
 for(int r=0;r<=rings;r++){
  const float t=1-float(r)/rings,s=morayEelSpine.length*t*(.62f+.38f*t);const MorayEelPlace q=morayEelAt(s);
  ring(q.p,q.side,q.up,q.w,q.h,q.l,{s/morayEelSpine.length,s,0,0,0,0});
 }
 stitch(paint);
}
// One fin from s=top on the back round the tail to s=low on the belly. With top
// at the length it is a belly fin alone. ripple is how far its edge waves.
// paint gets x as s, u from front (0) round to the belly (1), top 1 at the edge.
ONE_COPY void morayEelFin(const Beast &b,float top,float low,float high,Dye paint,float ripple=.25f,float waves=9,float speed=1){
 const float L=morayEelSpine.length,back=mx(0,L-top),all=back+L-low;
 const int rows=crowdLOD>1?5:b.close?48:b.near?30:b.far?8:18;
 open(4);
 for(int r=0;r<=rows;r++){
  const float d=all*r/rows,s=L-ab(d-back);const MorayEelPlace q=morayEelAt(s);
  // Round the tip the fin turns from up, over backwards, to down.
  const float a=.5f*PI*(1+mx(-1,mn(1,(d-back)/.09f))),c=cos1(a),e=sin1(a),rise=high*sm(-.03f,.42f,d)*sm(-.03f,.35f,all-d)*sm(-.10f,.5f,L-s+.12f)+.002f;
  V out=q.up*c-q.ahead*e;
  const float skin=c>0?q.h:q.l;
  V lean=out+q.side*(ripple*sin1(waves*s-morayEelSpine.beat*speed));
  ring(q.p+q.up*(c*skin*.94f),q.side*-1.f,lean,mn(.012f,q.w*.6f),rise+.06f*skin,.01f,{d/all,s,0,0,0,0});
 }
 stitch(paint);
}
// Irregular spots in staggered rows from s0 to s1. Each is a fan with a dark
// rim. wide is how far down the flanks they go, size their share of the room.
ONE_COPY void morayEelSpots(const Beast &b,U seed,float s0,float s1,int across,float wide,float size,V rim,V heart,float clear=-1){
 if(b.far||crowdLOD)return;
 const int faces=b.close?6:5;if(!b.near)across=across*3/4;
 Fans f(faces);const float gap=2*wide/across;int row=0;
 for(float s=s0;s<s1;row++){
  const MorayEelPlace q=morayEelAt(s);const float r=.5f*(q.w+.5f*(q.h+q.l)),step=mx(.022f,gap*r*.92f);
  for(int j=0;j<across;j++){
   const U n=seed+row*61+j*7;
   const float turn=-wide+gap*(j+(row&1?.25f:.75f)+.34f*(rand1(n)-.5f)),at=s+step*.42f*(rand1(n+1)-.5f);
   const float big=size*gap*r*(.36f+.22f*rand1(n+2))*(1-.35f*sq(turn/wide));
   // The roof of the mouth stays clear, and the gill hole at s=clear.
   if(s<.25f&&ab(turn)>1.35f)continue;
   if(ab(at-clear)<.06f&&ab(ab(turn)-1.62f)<.45f)continue;
   bodyChip::Knot *k=f.add(morayEelOn(at,turn,.0055f,heart));
   const float a0=TAU*rand1(n+3);
   for(int i=0;i<=faces;i++){const float a=a0+TAU*(i%faces)/faces,w=big*(.78f+.44f*rand1(n+11*(i%faces)+5));k[i]=morayEelOn(at+w*1.15f*cos1(a),turn+w*sin1(a)/r,.0045f,rim);}
  }
  s+=step;
 }
}
// Inside this scope pos(-s,y,z) is a place on the stiff head.
struct MorayEelHead {
 V o=origin,x=axisX,y=axisY,z=axisZ;
 MorayEelHead(float s){const MorayEelPlace q=morayEelAt(s);axisX=q.ahead;axisY=q.side;axisZ=q.up;origin=q.p+axisX*s;}
 ~MorayEelHead(){origin=o;axisX=x;axisY=y;axisZ=z;}
};
// A lidless eye s behind the snout: a dark rim, the iris, a pupil and a glint.
ONE_COPY void morayEelEye(const Beast &b,float s,float y,float z,float r,V iris,V rim,float pupil=.46f){
 if(crowdLOD>1)return;
 const V X=axisX,Y=axisY,Z=axisZ;
 for(int j=-1;j<=1;j+=2){
  const V c=pos(-s,j*y,z);
  if(!b.near){oval(c,{r*.8f,r*.6f,r*.8f},rim,5);continue;}
  // Y points out of the head on both sides, so X turns round on the right.
  axisY=Y*(j*.94f)+X*.30f+Z*.16f;axisX=(X*.953f-Y*(j*.304f))*float(j);axisZ=cross(norm(axisX),axisY);
  auto at=[&](float o,float u,float v){return c+axisY*(r*o)+axisX*(r*u)+axisZ*(r*v);};
  oval(c,{r*1.10f,r*.55f,r*1.10f},rim,9);
  oval(at(.24f,0,0),{r*.90f,r*.46f,r*.90f},iris,9);
  oval(at(.56f,0,0),{r*pupil,r*.22f,r*pupil},rgb(0x0b0809),7);
  oval(at(.74f,.2f,.24f),{r*.17f,r*.10f,r*.17f},rgb(0xffffff),5);
  axisX=X;axisY=Y;axisZ=Z;
 }
}

void draw46(const Call &a){
 Beast b=loose(a,.3f);b.idle.blink=1; // No eyelids.
 const U who=encounter::identity(a.id);const float own=b.idle.seed;const bool young=a.self.young();
 float size[][4]={{0,.010f,.010f,.007f},{.018f,.027f,.030f,.015f},{.06f,.041f,.050f,.020f},{.11f,.053f,.066f,.024f},{.17f,.069f,.096f,.034f},{.235f,.083f,.132f,.092f},{.33f,.100f,.166f,.126f},{.45f,.111f,.172f,.142f},
  {.65f,.115f,.160f,.150f},{.95f,.110f,.148f,.150f},{1.35f,.092f,.124f,.126f},{1.80f,.064f,.090f,.092f},{2.12f,.037f,.056f,.056f},{2.33f,.014f,.027f,.026f},{2.40f,.004f,.010f,.010f}};
 if(young)for(int i=5;i<15;i++)for(int j=1;j<4;j++)size[i][j]*=1-.14f*sm(.2f,.6f,size[i][0]);
 MorayEelPlan plan{size,15,2.40f,1.f,.27f,.163f};
 morayEelLay(b,a,plan);
 const V gold=mix(rgb(0xc4933c),rgb(0xa9803a),own),back=gold*.72f,pale=mix(gold,rgb(0xefdcae),.72f),ink=rgb(0x2a190e),heart=rgb(0x59381a),flesh=rgb(0xb98078);
 auto coat=[&](float s,float top){
  return mix(mix(gold,back,sm(.2f,.95f,top)),pale,sm(-.35f,-.95f,top))*(.95f+.05f*sin1(23*s+3*top));
 };
 morayEelSkin(b,[&](const Spot &s){
  if(s.x<.215f&&s.top<-.45f)return mix(flesh,ink,.35f*sm(.12f,.2f,s.x));
  // Far away the spots melt into bands.
  const V c=coat(s.x,s.top);return b.far?mix(c,ink,(.42f+.25f*sin1(37*s.x+5*s.top))*sm(-.6f,.1f,s.top)):c;
 });
 morayEelFin(b,.37f,1.18f,.068f,[&](const Spot &s){
  const V c=mix(back,ink,.30f+.45f*sm(-.4f,.4f,sin1(33*s.x+9*own)));return s.top>.5f?mix(c,gold,.65f):c;
 });
 morayEelSpots(b,who,.045f,2.26f,young?5:7,2.15f,.92f,ink,heart,.455f);
 {
  MorayEelHead head(.12f);
  // It breathes by slowly opening and closing its mouth.
  const float breath=.5f+.5f*sin1(T*1.25f+TAU*own),bite=encounter::drinking?.2f:.5f+.5f*sin1(4.3f*T+TAU*own);
  const float gape=foldBody>0?.16f:mix(.07f+.17f*breath,.12f+.36f*bite,b.eat);
  if(b.near){
   // A round gill hole, two tubes on the snout, and two short ones by the eyes.
   Fans f(6);
   for(int j=-1;j<=1;j+=2)for(int e=0;e<2;e++){
    const float r=(e?.014f:.021f)*(1+.12f*breath);
    bodyChip::Knot *k=f.add(morayEelOn(.455f,j*1.62f,.0085f+.001f*e,e?ink*.5f:ink));
    for(int i=0;i<=6;i++){const float g=TAU*(i%6)/6;k[i]=morayEelOn(.455f+r*1.2f*cos1(g),j*1.62f+r*sin1(g)/.14f,.0075f+.001f*e,e?ink*.5f:heart);}
   }
   f.draw();
   for(int j=-1;j<=1;j+=2){
    rod(pos(-.016f,j*.016f,.012f),pos(.014f,j*.025f,.024f),b.k*.0068f,b.k*.0052f,gold*1.15f,6);
    rod(pos(-.082f,j*.026f,.048f),pos(-.076f,j*.029f,.066f),b.k*.006f,b.k*.0045f,gold,5);
   }
   auto tooth=[&](V p,float len){rod(p,p+axisZ*(.62f*len)-axisX*.004f,b.k*.0030f,0,rgb(0xf6efd8),3);};
   for(int j=-1;j<=1;j+=2)for(int i=0;i<6;i++){const float s=.020f+.025f*i;const MorayEelPlace q=morayEelAt(s);tooth(pos(-s,j*q.w*.80f,-q.l*.55f),-.021f+.0015f*i);}
  }
  morayEelEye(b,.108f,.043f,.033f,young?.025f:.022f,rgb(0xf0dfa0),ink);
  const V o=origin,X=axisX,Z=axisZ;const float c=cos1(gape),s=sin1(gape);
  origin=pos(-.225f,0,-.016f);axisX=X*c-Z*s;axisZ=Z*c+X*s;
  static constexpr Station jaw[]={{-.06f,-.035f,.066f,.018f,.052f},{0,-.030f,.077f,.018f,.066f},{.06f,-.024f,.069f,.010f,.058f},{.12f,-.018f,.053f,.007f,.043f},{.17f,-.013f,.040f,.006f,.031f},{.20f,-.010f,.025f,.005f,.021f},{.213f,-.008f,.010f,.003f,.009f}};
  shell(b,jaw,7,[&](const Spot &s){return s.top>.45f?flesh*(s.x<.08f?.55f:.9f):mix(coat(s.x,-.2f),pale,sm(-.4f,-.95f,s.top));},13,14);
  if(b.near)for(int j=-1;j<=1;j+=2){
   for(int i=0;i<6;i++){const float x=.196f-.024f*i,w=mix(.021f,.060f,i/5.f);rod(pos(x,j*w,-.012f),pos(x-.006f,j*w*.97f,.008f-.0010f*i),b.k*.0030f,0,rgb(0xf6efd8),3);}
  }
  origin=o;axisX=X;axisZ=Z;
 }
}
}
