#pragma once
// Rainbow trout. Olive back, silver sides, a rose band from the cheek to the
// tail and black speckles above it. It holds its place against the current with
// small strokes of the tail and the breast fins. The young wear dark thumbprints
// along the side, old males a hooked jaw.
//
// For its relatives, all on a Fish from fish-body.h:
//   troutFin       a rayed fin of a bony fish: back, breast, belly or tail
//   troutFinSpots  spots on both faces of such a fin
//   troutMark      one soft or sharp patch on the skin, troutSpeckles many
//   troutLine      a narrow band along places on the skin: lips, lateral line
//   troutGill      a gill cover that lifts with each breath
//   troutJaw       the lower jaw, which opens and may be hooked
//   troutEye       a round eye without lids
#include "fish-body.h"
namespace beasts {
// Rays run from the root line front-back to the outer edge tip-pull-end. The
// edge leans towards pull, so a pull point nearer to the root forks a tail.
// Give the left one of a pair. For a tail, front is the upper end.
struct TroutFin {
 V front,back,tip,pull,end;
 int rays;float thick;
 float bow=0,fan=0; // Bends all rays towards the front, or both edges outward.
 float flow=0;      // How far the edge trails behind the wave of the body.
};
// t is 0 at the back and 1 at the front, u is 0 at the root and 1 at the edge.
// fold lays the fin back against the body.
ONE_COPY V troutFinAt(const TroutFin &q,float t,float u,int j,V sway,float fold){
 const V o=mix(q.back,q.front,t);
 V d=mix(mix(q.end,q.pull,t),mix(q.pull,q.tip,t),t)-o;
 const float l=root(dot(d,d));
 d.x-=.35f*fold*l;d.y*=1-.60f*fold;d.z*=1-.50f*fold;
 V p=o+d*u+(q.front-q.back)*(u*(1-u)*(q.bow+q.fan*(2*t-1)))+sway*(u*u);
 p.y*=j;return p;
}
ONE_COPY V troutFinFace(const TroutFin &q,float t,float u,int j,V sway,float fold){
 auto at=[&](float a,float b){return troutFinAt(q,a,b,j,sway,fold);};
 const float a=mn(.95f,mx(.05f,t)),b=mn(.95f,mx(.05f,u));
 return norm(cross(at(a,b+.05f)-at(a,b-.05f),at(a+.05f,b)-at(a-.05f,b)));
}
// The paint gets a Spot as on Fish::fin. ray darkens every second row.
ONE_COPY void troutFin(const Fish &f,const TroutFin &q,int j,Dye paint,V sway={0,0,0},float fold=0,float ray=.16f){
 const Beast &b=f.b;
 const int rows=b.close?2*q.rays:b.near?int(mx(4,q.rays)):b.far?2:4;
 open(b.close||b.near?6:4);
 const int S=sleeve.sides,m=S/2;
 for(int r=0;r<=rows;r++){
  const float t=float(r)/rows;
  for(int i=0;i<=S;i++){
   const int e=i%S,out=e>m?S-e:e;const float u=float(out)/m;
   const V p=troutFinAt(q,t,u,j,sway,fold),n=troutFinFace(q,t,u,j,sway,fold);
   const float side=out==0||out==m?0:e<m?1:-1,rib=b.close&&r&1?.55f:1.f;
   const V o=p+n*(side*mx(.0012f,q.thick*(b.near?1-.8f*u:1.1f))*rib*root(mx(b.near?.05f:.5f,4*t*(1-t))));
   sleeve.p[r][i]=f.place(o+f.drag(p.x,q.flow*u*u));
   const float top=(ab(n.z)>.25f?n.z:n.y*j)*(e<=m?1.f:-1.f);
   sleeve.at[r][i]={u,p.x,p.y,p.z,2*t-1,top>0?1.f:-1.f};
  }
  sleeve.n++;
 }
 const float step=2.f/rows;
 stitch([&](const Spot &s){
  const int row=int((s.side+1)/step+.5f);
  return paint(s)*(b.close&&row&1?1-ray*s.u:1.f);
 },false,false);
}
// Adds one patch to fans: a middle and a rim. Returns the rim, to colour it by place. Sharp with one colour for both,
// soft when rim is the colour of the skin.
ONE_COPY bodyChip::Knot *troutPatch(Fans &fans,V c,V along,V out,float l,float h,V mid,V rim){
 const V a=norm(along-out*dot(along,out)),d=cross(a,out);
 bodyChip::Knot *r=fans.add({c,out,mid});
 for(int i=0;i<=fans.faces;i++){
  const float g=TAU*(i%fans.faces)/fans.faces;
  r[i]={c+a*(l*cos1(g))+d*(h*sin1(g)),out,rim};
 }
 return r;
}
// Which way the skin faces at a place.
ONE_COPY V troutOut(const Fish &f,float x,float top,int j){
 const V a=f.on(x+.01f,top,j)-f.on(x-.01f,top,j),u=f.on(x,mn(1,top+.05f),j)-f.on(x,mx(-1,top-.05f),j);
 return norm(cross(u,a)*float(j));
}
// l and h are its half length and half height, in rig units.
ONE_COPY bodyChip::Knot *troutMark(Fans &fans,const Fish &f,float x,float top,int j,float l,float h,V mid,V rim,float lift=.0035f){
 const V c=f.on(x,top,j,lift),a=f.on(x+.01f,top,j,lift)-f.on(x-.01f,top,j,lift);
 return troutPatch(fans,c,a,troutOut(f,x,top,j),l*f.b.k,h*f.b.k,mid,rim);
}
// Speckles between two places along the body and two heights. They stand closer
// together near the tail and the back, and differ on every fish.
struct TroutSpeckles {float x0,x1,low,high,size;int n;};
ONE_COPY void troutSpeckles(const Fish &f,const TroutSpeckles &q,V col){
 const Beast &b=f.b;if(b.far)return;
 const int n=b.close?q.n:b.near?q.n*2/3:q.n/3;const U own=U(b.idle.seed*65536)*977u;
 Fans fans(b.close?5:4);
 for(int j=-1;j<=1;j+=2)for(int i=0;i<n;i++){
  const U key=own+U(i)*31u+U(j+1)*7919u;
  // Spread evenly first, then moved a little by chance.
  const float g=i*.618034f,u=(i+rand1(key))/n,v=g-fl(g);
  const float x=mix(q.x0,q.x1,u*(.62f+.38f*u)),top=mix(q.low,q.high,root(sat(v+.12f*(rand1(key+5)-.5f))));
  const float s=q.size*(.65f+.6f*rand1(key+9))*(b.close?1:1.35f);
  troutMark(fans,f,x,top,j,s*1.1f,s,col,col);
 }
}
// rows go outward and each holds cols spots, on both faces.
ONE_COPY void troutFinSpots(const Fish &f,const TroutFin &q,int j,int cols,int rows,float size,V col,V sway={0,0,0},float fold=0){
 const Beast &b=f.b;if(!b.near)return;
 Fans fans(5);
 for(int r=0;r<rows;r++)for(int i=0;i<cols;i++){
  const float u=(r+.85f)/(rows+.55f),t=(i+.5f+(r&1?.22f:-.22f))/cols;
  const V p=troutFinAt(q,t,u,j,sway,fold),n=troutFinFace(q,t,u,j,sway,fold),d=f.drag(p.x,q.flow*u*u);
  const V e=troutFinAt(q,t,u+.05f,j,sway,fold);
  for(int s=-1;s<=1;s+=2){
   const V o=n*(s*(q.thick*(1-.8f*u)+.0025f)),c=f.place(p+o+d);
   troutPatch(fans,c,f.place(e+o+d)-c,norm(c-f.place(p+d)),size*1.35f*b.k,size*b.k,col,col);
  }
 }
}
// at holds places on the skin as x and top. half is its half width.
struct TroutPlace {float x,top;};
ONE_COPY void troutLine(const Fish &f,const TroutPlace *at,int n,int j,float half,V col,float lift=.004f){
 Corner p={},q={};
 for(int i=0;i<n;i++){
  const V c=f.on(at[i].x,at[i].top,j,lift),in=f.on(at[i].x,at[i].top,j,0);
  const V d=norm(f.on(at[i<n-1?i+1:i].x,at[i<n-1?i+1:i].top,j,lift)-f.on(at[i?i-1:0].x,at[i?i-1:0].top,j,lift)),out=norm(c-in);
  const V w=norm(cross(out,d))*(half*f.b.k*(i==0||i==n-1?.35f:1.f));
  const Corner g=bead(c-w,sheen(out,col)),h=bead(c+w,sheen(out,col));
  if(i){soft(p,h,q);soft(p,g,h);}
  p=g;q=h;
 }
}
// A plate from x front to its free edge at x rear, which bows back in the middle.
struct TroutGill {float front,rear,low,high,bow,lift;};
ONE_COPY void troutGill(const Fish &f,const TroutGill &q,int j,float breath,Dye paint,V slot){
 // Further away a line has to do.
 if(!f.b.close){if(f.b.near)f.slit(q.rear+q.bow,q.high,q.low,j,.0045f,slot,q.bow);return;}
 const int rows=5;const float a0=angleOf(q.low,root(1-q.low*q.low)),a1=angleOf(q.high,root(1-q.high*q.high));Corner old[5],now[5];
 const float U_[]={0,.45f,.85f,1,1.06f};
 for(int i=0;i<=rows;i++){
  const float v=float(i)/rows,e=4*v*(1-v),top=sin1(mix(a0,a1,v)),rear=q.rear+q.bow*(1-e);
  for(int c=0;c<5;c++){
   const float u=U_[c],x=mix(q.front,rear,u),up=c==4?-.004f:.0015f+q.lift*(1+.8f*breath)*u*u*root(e);
   const V r=f.rest(x,top,j),p=f.on(x,top,j,up),n=troutOut(f,x,top,j);
   now[c]=bead(p,sheen(n,c==4?slot:paint({0,r.x,r.y,r.z,float(j),top})*(c==3?.86f:1)));
   if(i&&c){
    if(j>0){soft(old[c-1],old[c],now[c]);soft(old[c-1],now[c],now[c-1]);}
    else{soft(old[c],old[c-1],now[c]);soft(now[c],old[c-1],now[c-1]);}
   }
  }
  for(int c=0;c<5;c++)old[c]=now[c];
 }
}
// It turns about `hinge` and opens by `gap`, in radians. hook curls its tip up.
ONE_COPY void troutJaw(const Fish &f,const Station *s,int n,float hinge,float gap,float hook,Dye paint){
 FishFrame head(f,hinge);Station q[12];n=int(mn(12,n));
 const float from=s[n-1].x-.075f;
 for(int i=0;i<n;i++){
  q[i]=s[i];const float e=mx(0,(s[i].x-from)/.075f);
  q[i].z+=hook*.034f*e*e-mx(0,s[i].x-hinge)*gap;
  q[i].x+=hook*.018f*e;q[i].up+=hook*.006f*e;q[i].down+=hook*.007f*e;q[i].w+=hook*.004f*e;
 }
 shell(f.b,q,n,paint,7,8);
}
// It sits on the skin at x and top. cloud dulls it, for a dead one.
ONE_COPY void troutEye(const Fish &f,float x,float top,float r,V iris,V skin,float pupil=.56f,float cloud=0){
 const Beast &b=f.b;if(crowdLOD>1)return;
 const V ink=mix(rgb(0x0c0d10),rgb(0x8d9694),cloud*.7f);
 FishFrame head(f,x);
 for(int j=-1;j<=1;j+=2){
  const V m=f.rest(x,top,j);
  if(!b.near){oval(pos(m.x,m.y-j*r*.10f,m.z),{r*.72f,r*.5f,r*.72f},ink,b.far?3:6);continue;}
  const V X=norm(axisX),Y=norm(axisY)*float(j),Z=norm(axisZ),out=norm(Y+X*.16f+Z*.20f),up=norm(Z-out*dot(Z,out)),along=cross(up,out);
  const V c=pos(m.x,m.y,m.z);const float k=b.k*r;
  const float R[]={1.18f,1.00f,.91f,pupil+.05f,pupil},H[]={-.40f,.05f,.12f,.27f,.29f};
  const V C[]={skin,ink,iris*.80f,iris,ink};
  open(b.close?12:8);
  for(int i=0;i<5;i++)ring(c+out*(k*H[i]),along*k,up*k,R[i],R[i],R[i],{float(i),0,0,0,0,0});
  stitch([&](const Spot &s){const int i=int(s.u+.5f);return i>1&&i<4?C[i]*(1-.18f*s.top):C[i];},false,true);
  Fans fans(6);
  const float g=1-.9f*cloud;
  troutPatch(fans,c+out*(k*.42f)+up*(k*.30f)+X*(k*.20f),X,out,k*.17f*g,k*.17f*g,rgb(0xffffff),rgb(0xf4f8fb));
 }
}

void draw43(const Call &a){
 Beast b=loose(a);
 // Ahead of the mouth's corner this is only the upper jaw.
 static constexpr Station body[]={
  {-.635f,.007f,.005f,.054f,.052f},{-.59f,.007f,.018f,.064f,.061f},{-.51f,.008f,.032f,.062f,.059f},{-.41f,.008f,.050f,.078f,.074f},
  {-.25f,.005f,.082f,.124f,.115f},{-.08f,.001f,.108f,.169f,.157f},{.09f,0,.121f,.193f,.181f},{.25f,0,.123f,.194f,.183f},
  {.37f,0,.117f,.178f,.167f},{.46f,-.002f,.107f,.156f,.144f},{.54f,-.008f,.094f,.130f,.104f},{.61f,-.016f,.078f,.101f,.062f},
  {.67f,-.024f,.060f,.071f,.040f},{.715f,-.031f,.040f,.043f,.026f},{.738f,-.035f,.017f,.019f,.015f}};
 static constexpr Station jaw[]={{.43f,-.080f,.080f,.030f,.066f},{.53f,-.087f,.079f,.016f,.038f},{.61f,-.086f,.066f,.008f,.036f},{.67f,-.073f,.049f,.007f,.028f},{.715f,-.060f,.032f,.006f,.019f},{.742f,-.052f,.013f,.005f,.010f}};
 static constexpr TroutFin
  dorsal={{.085f,0,.165f},{-.135f,0,.130f},{.005f,0,.318f},{-.085f,0,.265f},{-.185f,0,.198f},7,.010f,.10f,0,.30f},
  fat={{-.385f,0,.070f},{-.430f,0,.060f},{-.428f,0,.128f},{-.468f,0,.140f},{-.482f,0,.108f},2,.008f,.25f,0,.15f},
  anal={{-.260f,0,-.095f},{-.400f,0,-.058f},{-.335f,0,-.212f},{-.375f,0,-.150f},{-.445f,0,-.105f},4,.009f,.12f,0,.20f},
  tail={{-.580f,0,.058f},{-.580f,0,-.044f},{-.865f,0,.205f},{-.725f,0,.008f},{-.860f,0,-.192f},8,.014f,0,.38f,.50f},
  breast={{.408f,.076f,-.108f},{.382f,.066f,-.138f},{.215f,.225f,-.178f},{.165f,.195f,-.225f},{.245f,.125f,-.225f},4,.007f,.6f,0,0},
  pelvic={{-.030f,.048f,-.135f},{-.078f,.036f,-.128f},{-.128f,.112f,-.215f},{-.170f,.085f,-.212f},{-.168f,.050f,-.178f},3,.006f,.25f,0,0};
 const float grown=a.self.grown,young=sm(.45f,.10f,grown),male=a.self.male()?sm(.45f,.85f,grown):0,cow=a.self.male()?0:grown;
 const float own=TAU*b.idle.seed,go=b.move.go,fast=b.move.gallop;
 // Feeding, it tips up and sips from the surface.
 const float sip=foldBody>0||a.mounted?0:.24f*b.eat,c=cos1(sip),s=sin1(sip);
 {const V x=axisX;axisX=x*c+axisZ*s;axisZ=axisZ*c-x*s;}
 const float yaw=a.mounted||foldBody>0?0:.22f*encounter::gaze(a.x,a.y,a.heading,a.id).angle;
 // Holding its place, the tail goes on with a slow, small beat.
 Fish f(b,body,15,{a.phase*5.1f+T*2.3f+own,.66f,(.105f+.065f*go+.03f*fast)*(1-.35f*b.rest),.30f,4.2f,false,mx(-.25f,mn(.25f,yaw))},
  1-.06f*young,1-.04f*young,1-.10f*young+.06f*cow);
 const V back=mix(rgb(0x4d5d3a),rgb(0x6d7446),young),olive=mix(rgb(0x83916a),rgb(0x9c9d6c),young),silver=rgb(0xc9d0c8),belly=rgb(0xf3f0e6);
 const V rose=mix(mix(rgb(0xdb7484),rgb(0xcf4058),male),rgb(0xd99a8e),young),black=rgb(0x1f231f),pink=rgb(0x6b3a3e);
 auto coat=[&](const Spot &q){
  const float t=q.top;
  V col=mix(mix(belly,silver,sm(-.85f,-.35f,t)),mix(olive,back,sm(.45f,.95f,t)),sm(.14f,.52f,t));
  const float cheek=sm(.36f,.44f,q.x)*sm(.62f,.52f,q.x);
  const float band=sm(.36f+.12f*cheek,.08f,ab(t-.03f+.10f*cheek))*sm(-.66f,-.35f,q.x)*sm(.64f,.55f,q.x);
  col=mix(col,rose,band*(.80f-.25f*young));
  return col*(.95f+.10f*blot(q.x,q.y,q.z,.06f));
 };
 f.skin([&](const Spot &q){
  // The roof of the mouth.
  if(q.x>.585f&&q.x<.73f&&q.top<-.80f&&b.near)return pink;
  // The skin runs out into the tail.
  if(q.x<-.53f)return mix(coat(q),mix(olive,back,.35f),sm(-.53f,-.60f,q.x));
  return coat(q);
 },20,b.near&&!b.close?18:16);
 const float gulp=encounter::drinking?0:b.eat*(.55f+.45f*sin1(4.6f*T+own));
 const float gap=-.03f+.42f*gulp+.018f*b.idle.breath+.06f*foldBody;
 if(crowdLOD<2)troutJaw(f,jaw,6,.50f,gap,male,[&](const Spot &q){
  if(q.x>.56f&&q.top>.85f&&b.near)return pink;
  return mix(mix(belly,silver,.5f),olive,.55f*sm(.60f,.75f,q.x));
 });
 troutEye(f,.600f,.30f,.0335f*(1+.28f*young),rgb(0xd9b765),mix(olive,silver,.35f),.58f,foldBody);
 static constexpr TroutPlace lip[]={{.715f,-.62f},{.68f,-.66f},{.64f,-.68f},{.60f,-.70f},{.56f,-.72f},{.525f,-.77f}};
 for(int j=-1;j<=1;j+=2){
  troutGill(f,{.505f,.392f,-.924f,.707f,.055f,.0065f},j,b.idle.breath,coat,mix(back,black,.5f));
  if(b.near)troutLine(f,lip,6,j,.0070f,mix(olive,belly,.62f));
 }
 // Breast fins row in turn while it hovers and close when it hurries.
 const float still=(1-.75f*go)*(1-foldBody),tuck=.55f*sm(.2f,1.f,go)+.35f*fast;
 const V amber=rgb(0xa99a6c),white=rgb(0xf6f1e4);
 auto web=[&](const Spot &q){return mix(mix(olive,back,.35f),amber,.55f*q.u);};
 auto tipped=[&](const Spot &q){return mix(mix(amber,rose,.38f),white,.8f*sm(.55f,1.f,q.side)*sm(.25f,.7f,q.u));};
 if(crowdLOD<2)for(int j=-1;j<=1;j+=2){
  const float w=T*2.7f+own+(j>0?0:2.4f);
  troutFin(f,breast,j,[&](const Spot &q){return mix(amber,olive,.45f-.3f*q.u);},V{.030f*cos1(w),.012f*sin1(w),.042f*sin1(w)}*still,tuck);
  if(!b.far)troutFin(f,pelvic,j,tipped,{0,.010f*sin1(w*.7f)*still,.012f*cos1(w*.7f)*still},.7f*tuck);
 }
 // A rider sits where the back fin begins, so there it moves behind and folds.
 TroutFin sail=dorsal;
 V *const at[]={&sail.front,&sail.back,&sail.tip,&sail.pull,&sail.end};
 if(a.mounted)for(V *p:at){p->x-=.15f;p->z-=.030f;}
 const float down=mx(a.mounted?.5f:0,.55f*fast+.6f*foldBody);
 troutFin(f,sail,1,[&](const Spot &q){return mix(web(q),white,.7f*sm(.6f,1.f,q.side)*sm(.8f,1.f,q.u));},{0,0,0},down);
 troutFin(f,tail,1,web);
 if(!b.far)troutFin(f,anal,1,tipped,{0,0,0},.3f*fast);
 if(!b.far)troutFin(f,fat,1,[&](const Spot &q){return mix(olive,back,.3f+.6f*sm(.6f,1.f,q.u));},{0,0,0},0,0);
 troutSpeckles(f,{-.555f,.58f,.24f,.97f,.0086f*(1-.25f*young),young>.02f?28:38},black);
 troutFinSpots(f,sail,1,4,3,.0068f,black,{0,0,0},down);
 troutFinSpots(f,tail,1,5,3,.0070f,black);
 if(young>.02f&&b.near){
  Fans fans(6);
  for(int j=-1;j<=1;j+=2)for(int i=0;i<9;i++){
   const float x=-.50f+.108f*i;const V smoke=rgb(0x5a6868);const float high=.36f*f.above(x);const V o=f.rest(x,0,j);
   auto *rim=troutMark(fans,f,x,0,j,.029f,high,mix(silver,smoke,.6f+.4f*young),silver,.003f);
   // The rim takes the colour that the skin has there, between its rows.
   auto skin=[&](float at,float top){return coat({0,at,o.y,o.z,float(j),top});};
   for(int e=0;e<=6;e++){
    const float g=TAU*e/6,h=j*sin1(g),at=x+.029f*cos1(g);
    rim[e].col=mix(mix(skin(at,0),skin(at,h>0?.383f:-.383f),.94f*ab(h)),smoke,.42f*young);
   }
  }
 }
 bonds::band(f.place({.10f,0,0}),f.place({.28f,0,0}),.20f*b.k,b.k,.54f);
}
}
