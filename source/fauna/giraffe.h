#pragma once
#include "red-deer.h"
// Giraffe. A towering neck on a short sloping back, long legs, a net of pale
// lines round chestnut patches, two horns of bone under skin, long lashes.
// Bulls are heavier with bare worn horns, cows' are thin and tufted.
namespace beasts {
// One place on a skin and the way it faces.
struct GiraffePoint {V p,n;};
// Trunk and neck as hide() has posed them, stored in steps so that a few
// hundred patches can be laid on it cheaply.
struct GiraffeSkin {
 static constexpr int steps=52;
 RedDeerSkin::Place at[steps+1];float neck,length,k;
 GiraffeSkin(const Beast &b):k(b.k){
  const RedDeerSkin s(b);length=s.at[s.n-1];neck=s.at[b.plan.torso-1]/length;
  for(int i=0;i<=steps;i++)at[i]=s(float(i)/steps);
 }
 // t from rump to skull, a turns from the left side (0) over the back (a quarter).
 GiraffePoint on(float t,float a)const{
  t=sat(t)*steps;const int i=int(mn(steps-1,fl(t)));const float u=t-i;
  const auto &p=at[i],&q=at[i+1];
  const V side=norm(mix(p.side,q.side,u)),up=norm(mix(p.up,q.up,u)),along=norm(mix(p.along,q.along,u));
  const float c=cos1(a),s=sin1(a),w=mix(p.w,q.w,u),h=s>0?mix(p.high,q.high,u):mix(p.low,q.low,u);
  const float g=mix(1,1/mx(.62f,root(root(sq(sq(c))+sq(sq(s))))),mix(p.flat,q.flat,u));
  // Where the body widens, the skin faces back a little.
  const float grow=(sq(c)*(q.w-p.w)+sq(s)*(s>0?q.high-p.high:q.low-p.low))*steps/length;
  return {mix(p.centre,q.centre,u)+side*(k*w*c*g)+up*(k*h*s*g),norm(norm(side*(c/w)+up*(s/h))-along*mx(-1.6f,mn(1.6f,grow)))};
 }
};
// A net of six-sided cells round a limb or body: rows along it, cols around.
// Neighbours share their corners. u is counted in rows, v in turns.
struct GiraffeNet {
 int rows,cols;U seed;float zig=.19f,loose=.26f;
 void corner(int r,int c,float &u,float &v)const{
  const int around=2*cols;const U h=hash(seed+U(r*97+((c%around)+around)%around)*2654435u);
  const bool end=r==0||r==rows;
  u=r+(end?0:(((c+r)&1)?-zig:zig)+loose*(rand1(h)-.5f));
  v=(c+(end?0:.75f*(rand1(h^0x35u)-.5f)))/around;
 }
 void cell(int r,int c,float *u,float *v)const{
  const int from=2*c+(r&1);
  for(int e=0;e<3;e++){corner(r,from+e,u[e],v[e]);corner(r+1,from+2-e,u[3+e],v[3+e]);}
 }
};
// One cell: the pale skin, and the patch a line's width inside its border.
template<class Place> void giraffeCell(const GiraffeNet &net,int r,int c,Place place,float gap,float lift,V pale,V patch,bool fine){
 float u[6],v[6],mu=0,mv=0;GiraffePoint q[6];V centre={},face={};
 net.cell(r,c,u,v);
 for(int e=0;e<6;e++){q[e]=place(u[e],v[e]);mu+=u[e]/6;mv+=v[e]/6;centre=centre+q[e].p*(1.f/6);face=face+q[e].n;}
 face=norm(face);
 // Cut the pale face along the lines that lie lowest, so no fold of it comes
 // up through the patch where neck and shoulder make a hollow.
 int first=0;float lowest=1e9f;
 for(int f=0;f<6;f++){
  float high=-1e9f;for(int e=2;e<5;e++)high=mx(high,dot(mix(q[f].p,q[(f+e)%6].p,.5f)-centre,face));
  if(high<lowest-1e-5f){lowest=high;first=f;}
 }
 if(fine){
  // Its middle lies on the round skin, and never under the flat pale faces.
  const GiraffePoint m=place(mu,mv);face=m.n;const float over=mx(0,dot(centre-m.p,face));
  centre=m.p+face*over;
 }
 Corner rim[6],in[6];
 for(int e=0;e<6;e++){
  const V d=q[e].p-centre;const float far=root(mx(1e-10f,dot(d,d))),s=mx(.35f,1-gap/far);
  const V n=norm(mix(face,q[e].n,s));
  rim[e]=bead(q[e].p,sheen(q[e].n,pale),q[e].n);
  in[e]=bead(centre+d*s+n*lift,sheen(n,patch*1.06f),n);
 }
 // Corners run round the cell the other way on a skin that faces out.
 if(fine){
  const Corner o=bead(centre+face*lift,sheen(face,patch*.86f),face);
  for(int e=0;e<6;e++)soft(o,in[(e+1)%6],in[e]);
 }else for(int e=1;e<5;e++)soft(in[first],in[(first+e+1)%6],in[(first+e)%6]);
 // Close by, the pale skin has a middle as well, so it never folds another way.
 if(fine){const Corner o=bead(centre,sheen(face,pale),face);for(int e=0;e<6;e++)soft(o,rim[(e+1)%6],rim[e]);}
 else for(int e=1;e<5;e++)soft(rim[first],rim[(first+e+1)%6],rim[(first+e)%6]);
}
// The upper leg in patches. Its rings are the ones legs() is about to draw:
// they are kept here, and what legs() draws itself sinks inside.
Sleeve giraffeRings;
void giraffeLimb(const Beast &b,const GiraffeNet &net,int each,int side,V pale,V tan,V patch){
 static V mid[ringsMost];
 giraffeRings.n=sleeve.n;giraffeRings.sides=sleeve.sides;const int S=sleeve.sides;
 for(int r=0;r<sleeve.n;r++){
  mid[r]={};for(int e=0;e<=S;e++){giraffeRings.p[r][e]=sleeve.p[r][e];if(e<S)mid[r]=mid[r]+sleeve.p[r][e]*(1.f/S);}
  // Shoulder and hip rise out of the flank little by little.
  const V in=axisY*(-side*.050f*sm(.62f,.12f,float(r)/each));
  for(int e=0;e<=S;e++)giraffeRings.p[r][e]=giraffeRings.p[r][e]+in;
  const V heart=mid[r];mid[r]=heart+in;
  const float keep=mix(.70f,1,sm(1.45f,1.98f,float(r)/each));
  for(int e=0;e<=S;e++)sleeve.p[r][e]=mid[r]+(sleeve.p[r][e]-heart)*keep;
 }
 auto place=[&](float u,float v)->GiraffePoint{
  const float r=mn(giraffeRings.n-1.001f,each*mix(.12f,1.99f,u/net.rows));const int i=int(fl(r));const float f=r-i;
  v-=fl(v);v*=S;const int e=int(mn(S-1,fl(v)));const float g=v-e;
  const V p=mix(mix(giraffeRings.p[i][e],giraffeRings.p[i][e+1],g),mix(giraffeRings.p[i+1][e],giraffeRings.p[i+1][e+1],g),f);
  return {p,norm(p-mix(mid[i],mid[i+1],f))};
 };
 for(int r=0;r<net.rows;r++)for(int c=0;c<net.cols;c++){
  const float tone=.88f+.24f*rand1(hash(net.seed+U(r*31+c)*77u)),fade=float(r)/(net.rows-1);
  giraffeCell(net,r,c,place,b.k*mix(.0105f,.0125f,fade),b.k*.004f,mix(pale,tan,fade),mix(patch*tone,tan,.78f*fade*fade),true);
 }
}
// A stiff brush of short hair from the withers to the ears.
void giraffeMane(const Beast &b,const GiraffeSkin &skin,float tall,V root0,V tip){
 const int n=b.close?34:b.near?17:6;Corner last[4]={};
 for(int i=0;i<=n;i++){
  const float u=float(i)/n,t=mix(skin.neck-.075f,.985f,u);
  const float h=tall*sm(0,.20f,u)*(b.far?1:.82f+.18f*(i&1)+.10f*rand1(U(i)+7));
  const GiraffePoint top=skin.on(t,PI*.5f),l=skin.on(t,PI*.5f-.30f),r=skin.on(t,PI*.5f+.30f);
  const V side=norm(l.p-r.p),crown=top.p+top.n*(h*b.k);
  const V nl=norm(side+top.n*.5f),nr=norm(top.n*.5f-side);
  const Corner now[4]={bead(l.p-l.n*(.006f*b.k),sheen(nl,root0),nl),bead(crown,sheen(nl,tip),nl),bead(crown,sheen(nr,tip),nr),bead(r.p-r.n*(.006f*b.k),sheen(nr,root0),nr)};
  if(i)for(int e=0;e<4;e+=2){soft(last[e],now[e+1],now[e]);soft(last[e],last[e+1],now[e+1]);}
  for(int e=0;e<4;e++)last[e]=now[e];
 }
}
// Lashes along the upper lid. They sink as it closes.
void giraffeLashes(const Beast &b,float x,float y,float z,float r,float ahead){
 if(!b.close)return;
 const float open=foldBody>0?.1f:b.idle.blink,k=b.k;const int n=6;
 for(int j=-1;j<=1;j+=2){
  const V c=pos(x,j*y,z),out=norm(axisX*ahead+axisY*(j*root(1-ahead*ahead))),up=norm(axisZ-out*dot(axisZ,out)),along=norm(axisX-out*dot(axisX,out));
  for(int i=0;i<n;i++){
   const float a=mix(-1.05f,1.0f,float(i)/(n-1)),g=mix(-.35f,.50f,open)-.22f*a*a;
   const V d=(out*cos1(a)+along*sin1(a))*cos1(g)+up*sin1(g),at=c+d*(1.12f*r*k);
   const V far=at+norm(d*.8f+along*(.35f*a)-up*.18f)*(.46f*r*k);
   rod(at,far,.0034f*k,.0026f*k,rgb(0x1c1411),3);rod(far,far+norm(d*.6f+along*(.3f*a)+up*.40f)*(.30f*r*k),.0026f*k,0,rgb(0x1c1411),3);
  }
 }
}
void draw14(const Call &a){
 const bool calf=a.self.young(),bull=a.self.male()&&a.self.grown>.6f;
 Station body[]={
  // x, z, half width, up, down
  {-.600f,1.310f,.070f,.066f,.110f},{-.530f,1.335f,.142f,.115f,.185f},{-.350f,1.360f,.190f,.172f,.235f},{-.100f,1.380f,.202f,.230f,.285f},
  {.130f,1.412f,.204f,.282f,.335f},{.310f,1.462f,.186f,.300f,.385f},{.460f,1.550f,.140f,.210f,.315f},
  // neck
  {.585f,1.735f,.107f,.165f,.210f},{.705f,1.960f,.084f,.122f,.146f},{.820f,2.210f,.070f,.095f,.107f},{.918f,2.458f,.062f,.080f,.085f},{.985f,2.665f,.058f,.068f,.075f}};
 if(bull){
  body[5].w=.196f;body[6].w=.150f;body[5].down=.405f;
  for(int i=7;i<12;i++){body[i].w*=1.13f;body[i].up*=1.07f;body[i].down*=1.12f;}
 }
 if(calf){
  // Light in the body, and a shorter neck.
  for(int i=0;i<7;i++){body[i].x*=.88f;body[i].down*=.84f;body[i].w*=.90f;}
  for(int i=7;i<12;i++){
   const float x=body[i].x-.460f,z=body[i].z-1.550f;body[i].x=body[6].x+x*.76f;body[i].z=1.550f+z*.76f;
   body[i].w*=.98f;body[i].up*=.92f;body[i].down*=.90f;
  }
 }
 Plan plan={body,7,12,
  {-.360f,.118f,1.36f,.445f,.470f,.525f,.13f,{.124f,.074f,.044f,.0265f,.0330f},1.75f},
  {.290f,.118f,1.49f,.530f,.515f,.525f,.0f,{.116f,.061f,.045f,.0265f,.0340f},1.75f},
  Way::Pace,.22f,.50f,.425f,1.30f,.36f};
 if(calf){
  plan.hind.x*=.88f;plan.fore.x*=.88f;plan.hind.r[0]*=.86f;plan.fore.r[0]*=.86f;plan.headLength=.40f;
  for(int i=1;i<3;i++){plan.hind.r[i]*=1.08f;plan.fore.r[i]*=1.08f;}
 }
 if(!foldBody&&resting>0){
  // Folded, the bones slope away under the body, so they show shorter.
  Leg &h=plan.hind,&f=plan.fore;const float r=resting;
  h.upper-=.10f*r;h.middle-=.10f*r;h.cannon-=.13f*r;h.sprawl=-.34f*r;h.deep-=.25f*r;h.y-=.016f*r;
  f.upper-=.17f*r;f.middle-=.11f*r;f.cannon-=.11f*r;f.sprawl=-.34f*r;
 }
 Beast b=begin(14,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 const Move &m=b.move;const U who=encounter::identity(a.id);
 // The neck is a pendulum: it nods with each pace and swings through a long
 // arc in every bound.
 {
  const float swing=(.030f*m.wave(2,.10f)*(1-m.gallop)+.17f*m.wave(1,.02f)*m.gallop+.10f*m.gallop)*b.ride,c=cos1(swing),s=sin1(swing);
  for(int i=7;i<12;i++){
   const float x=body[i].x-body[6].x,z=body[i].z-body[6].z,f=mix(.6f,1,(i-7)/4.f),cf=mix(1,c,f),sf=s*f;
   body[i].x=body[6].x+x*cf+z*sf;body[i].z=body[6].z+z*cf-x*sf;
  }
 }
 b.pitch+=b.ride*.045f*m.wave(1,.12f)*m.gallop;
 // Down to the water: forelegs wide apart, shoulders low.
 float bow=0;
 if(!foldBody&&b.rest<=0){
  bow=bonds::active?sat(bonds::active[11]):feeding;
  if(!encounter::drinking)bow*=1-.8f*encounter::gaze(a.x,a.y,a.heading,a.id).weight;
  b.pitch-=.20f*bow;b.drop+=.055f*bow;
 }
 const V pale=rgb(calf?0xeed8ae:0xe9cf9d),cream=rgb(0xf4dfb4),patch=rgb(calf?0xa8622f:bull?0x7f431f:0x94501f)*(.93f+.14f*rand1(who^0x6du));
 const V tan=rgb(0xdcbb88),dusk=rgb(0x6f4a33),black=rgb(0x231b1a),brush=rgb(0x7d4322);
 auto coat=[&](const Spot &s){if(b.far)return mix(pale,patch,.62f);return mix(pale,cream,edge(-.5f,-.95f,s.top));};
 {
  // The pose comes from hide(). Its own coarse skin is drawn small, inside the
  // net of patches, which is the skin that shows.
  Station full[12];for(int i=0;i<12;i++)full[i]=body[i];
  for(int i=0;i<12;i++)if(i!=6&&i!=11){body[i].w*=.55f;body[i].up*=.55f;body[i].down*=.55f;}
  const bool close=b.close,near=b.near,far=b.far;b.close=b.near=false;b.far=true;
  hide(b,a.x,a.y,a.heading,a.id,coat);
  b.close=close;b.near=near;b.far=far;
  for(int i=0;i<12;i++)body[i]=full[i];
 }
 const GiraffeSkin skin(b);
 {
  const int trunkRows=b.far?4:7,neckRows=b.far?5:8;
  const GiraffeNet net={trunkRows+neckRows,b.far?6:9,who*13u+5u};
  auto along=[&](float u){
   if(u<=trunkRows)return skin.neck*u/trunkRows;
   // Smaller and smaller towards the head.
   const float f=(u-trunkRows)/neckRows;return skin.neck+(1-skin.neck)*f*(1.28f-.28f*f);
  };
  auto place=[&](float u,float v){return skin.on(along(u),TAU*v);};
  for(int r=0;r<net.rows;r++)for(int c=0;c<net.cols;c++){
   const float low=sin1(TAU*(2*c+(r&1)+1)/(2.f*net.cols)),tone=.86f+.28f*rand1(hash(net.seed+U(r*53+c)*131u));
   const float t=along(r+.5f),under=edge(-.72f,-1.f,low)*edge(skin.neck+.12f,skin.neck-.10f,t);
   giraffeCell(net,r,c,place,b.k*(b.far?.020f:mix(.0125f,.0075f,t))*(1+1.1f*under),b.k*(b.far?.010f:.0045f),mix(pale,cream,under),mix(patch*tone,pale,.62f*under),b.close);
  }
  // The rump closes behind the first row.
  const GiraffePoint o=skin.on(0,0),q=skin.on(0,PI);const V back=skin.at[0].along*-1.f,tip=mix(o.p,q.p,.5f)+back*(.030f*b.k);
  Corner last={},mid=bead(tip,sheen(back,pale),back);
  for(int i=0;i<=2*net.cols;i++){
   const GiraffePoint e=place(0,float(i%(2*net.cols))/(2*net.cols));Corner now=bead(e.p,sheen(e.n,pale),e.n);
   if(i)soft(mid,now,last);last=now;
  }
 }
 giraffeMane(b,skin,calf?.060f:.052f,brush,mix(brush,black,.45f));
 if(bow>0){
  // Wide apart the legs reach less far, and stay nearly straight.
  plan.fore.splay=.36f*bow;plan.fore.upper-=(.06f+.40f*b.dip)*bow;plan.fore.middle-=(.06f+.40f*b.dip)*bow;
 }
 int drawn=0;
 {
  const bool close=b.close;const int each=close?3:2;
  if(close)b.legSides=8;else if(b.near)b.legSides=6;
  // Three rings to a bone are enough under the net.
  Beast lean=b;lean.near=b.close;lean.close=false;
  legs(lean,coat,[&](const Spot &s,int i,int j){
   // The first colour of a leg is asked for when its upper rings are ready.
   const int leg=1<<((i+1)+(j+1)/2);
   if(!b.far&&!(drawn&leg)){drawn|=leg;giraffeLimb(b,{4,4,who*7u+U(leg)*911u},each,j,pale,tan,patch);}
   V c=mix(b.far?mix(pale,patch,.58f):pale,tan,edge(.45f,b.far?.62f:.72f,s.u));
   // A few last faint marks under the knee.
   if(b.near)c=mix(c,patch,.30f*edge(.55f,.70f,blot(s.x*1.4f,s.y,s.z,.05f,who&7))*edge(.92f,.70f,s.u)*edge(.60f,.68f,s.u));
   return mix(c,cream,.5f*edge(.55f,.75f,s.u)*edge(.2f,-.8f,s.top));
  },[&](int,int,const Leg &l){hoof(b,l,true,rgb(0x3a2b25),dusk*1.2f,1.16f);});
 }
 {
  // A thin tail with a long black tassel down to the hocks.
  Tail t={calf?.34f:.44f,-.95f,-.55f,.034f,.012f,.8f,.20f,1.9f};
  t.rise+=1.15f*m.gallop;t.curl-=.5f*m.gallop;
  Beast thin=b;thin.close=false;
  const V end=tail(thin,t,[&](const Spot &s){return mix(pale,mix(tan,patch,.5f),edge(.1f,.8f,s.u));});
  const int n=b.close?6:b.near?3:1;const float sway=.16f*sin1(1.9f*T+TAU*b.idle.seed-2.4f)+.2f*m.wave(1,-.4f);
  const float room=mx(.05f,dot(end-origin,axisZ)/dot(axisZ,axisZ)-.03f),size=mn(calf?.17f:.30f,b.rest>0||foldBody>0?mx(.12f,room):room);
  for(int i=0;i<n;i++){
   const float w=n>1?TAU*i/n:0,ring=n>1?.20f:0;
   const V down=axisZ*(b.rest>0||foldBody>0?-.45f:-1.f)-axisX*(b.rest>0||foldBody>0?.9f:.10f+.9f*m.gallop)+axisY*sway;
   lock(end-norm(down)*(.02f*b.k),down+axisX*(ring*cos1(w))+axisY*(ring*sin1(w)),down+axisX*(.10f*cos1(w))+axisY*(.10f*sin1(w)),size*(1-.12f*(i%3)),n>1?.017f:.032f,black*(1+.25f*(i&1)),3);
  }
 }
 {
  Head head(b);
  Station skull[]={{-.085f,-.010f,.046f,.052f,.058f},{-.020f,.014f,.076f,.074f,.084f},{.060f,.020f,.084f,.080f,.092f},{.145f,.004f,.067f,.062f,.082f},{.235f,-.018f,.050f,.043f,.060f},{.330f,-.038f,.047f,.038f,.047f},{.390f,-.045f,.042f,.034f,.041f},{.415f,-.048f,.030f,.024f,.030f}};
  if(calf)for(int i=0;i<8;i++){Station &s=skull[i];if(s.x>.06f)s.x=.06f+(s.x-.06f)*.84f;if(i<4){s.w*=1.07f;s.up*=1.10f;}}
  const float lip=skull[7].x;
  shell(b,skull,8,[&](const Spot &s){
   // Chestnut over the brow and bridge, pale cheeks, dusky lips.
   V c=mix(pale,patch,.80f*edge(.30f,.72f,s.top)*edge(.33f,.20f,s.x)*edge(-.07f,-.01f,s.x));
   c=mix(c,patch,.55f*edge(.54f,.66f,blot(s.x,s.y,s.z,.045f,who&15))*edge(.20f,.12f,s.x));
   c=mix(c,cream,edge(-.1f,-.7f,s.top));
   c=mix(c,cream,.6f*edge(.06f,.02f,ab(s.x-.085f))*edge(.55f,.1f,ab(s.top-.15f)));
   return mix(c,mix(tan,dusk,.50f),edge(lip-.15f,lip-.05f,s.x)*(.55f+.35f*edge(-.5f,.3f,s.top)));
  },16,14);
  const float ey=calf?.079f:.077f,er=calf?.034f:.030f;
  Beast plain=b;if(b.lod>11)plain.near=false;
  eye(plain,.080f,ey,.030f,er,rgb(0x4a2a18),mix(patch,pale,.35f),1.3f,.30f,.64f);
  giraffeLashes(b,.080f,ey,.030f,er,.30f);
  if(b.near){
   for(int j=-1;j<=1;j+=2){
    // Long slits for nostrils, that close against the dust.
    oval(pos(lip-.030f,j*.026f,-.028f),{.017f,.0075f,.0085f},black,6);
   }
   line(b,{lip+.001f,.006f,-.062f},{lip-.035f,.038f,-.062f},.0032f,black);line(b,{lip-.035f,.038f,-.062f},{lip-.125f,.047f,-.054f},.0030f,mix(dusk,black,.4f));
  }
  ear(b,{-.045f,.060f,.040f},calf?V{-.085f,.245f,.105f}:V{-.090f,.235f,.090f},calf?.050f:.044f,mix(tan,patch,.30f),rgb(0xf0d8b8),0,.38f,.55f);
  {
   // Horns of bone under skin. A calf's are little tufts.
   const float tall=calf?.050f:a.self.horn/mx(.05f,a.k)*.62f+.055f,r=bull?.0225f:calf?.014f:.0165f;
   for(int j=-1;j<=1;j+=2){
    const V root0=pos(-.010f,j*.036f,.070f),d=norm(axisZ*.94f-axisX*.30f+axisY*(j*.13f)),side=norm(axisY);
    const V c[]={root0,root0+d*(tall*.40f*b.k),root0+d*(tall*.80f*b.k),root0+d*(tall*b.k)};
    const float w[]={r*1.55f,r*.92f,r*(bull?1.08f:.95f),r*(bull?.95f:.75f)};
    const V knob=bull?rgb(0x5a4136):black;
    if(b.far)rod(root0,c[3],r*1.3f*b.k,r*1.2f*b.k,brush,3);
    else hose(c,w,4,[&](const Spot &s){return mix(mix(patch,pale,.35f),knob,edge(.62f,.78f,s.u));},b.close?8:5,1,side);
    if(!bull&&b.near)for(int i=0;i<(b.close?5:3);i++){
     const float e=TAU*i/(b.close?5:3);const V out=axisX*cos1(e)+axisY*sin1(e);
     lock(c[2]+d*(.004f*b.k),out*.55f+d,d+out*.15f,(calf?.050f:.040f),.0105f,black,2);
    }
   }
   // Old bulls grow a third knob on the brow.
   if(bull&&b.near)oval(pos(.075f,0,.082f),{.048f,.032f,.032f},mix(patch,pale,.15f),8);
  }
 }
 sexed(b,-.40f,1.12f,.5f,pale);
}
}
