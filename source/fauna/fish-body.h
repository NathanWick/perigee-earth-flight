// The body shared by fish, sharks and whales: anything that swims with its tail.
// An animal's file gives stations, fins and paint. This file bends them.
//
// Rest coordinates: x runs from the tail (-) to the snout (+), y to its left,
// z up. The origin is the middle of the body, not the ground. Units are metres
// at scale 1. The front reaches about +length, the tail root about -length.
//
//   Beast b=loose(a);
//   Fish f(b,body,n,{...Swim...});     // Station body[], tail to snout, x rising
//   f.skin(paint,40,22);               // the body, or with a sharp colour border:
//   f.skin(paint,40,22,seam);          // seam(x) gives the border's Spot.top (-1..1)
//   f.fin({front,lead,tip,trail,back,thick,sway},j,paint);  // j is 1 left, -1 right
//   f.crest(x0,x1,height,...);         // a long fin along the back or the belly
//   f.slit(x,from,to,j,...);           // gill slits, the edge of a gill cover, lines
//   { FishFrame at(f,.7f); eye(b,...); } // pos(x,y,z) in rest coordinates, near x=.7
//   f.place({x,y,z})                   // where any resting point is now
//   f.on(x,top,j,lift)                 // a point on the skin. top as in Spot
//
// Everything goes through place(), so fins, eyes and slits ride on the bend.
//
// Swim: phase is a.phase times the tempo of the tail beat. The wave starts at
// `stiff`, grows to `amp` lengths at the tail root and travels down the body.
// waves is how many radians it runs over one length: 2 to 3 for a shark or a
// tuna, 4 to 5 for a trout, 8 for an eel. upDown is for whales and dolphins.
// turn bends the front to its left (+), in radians.
//
// A fin is two curves from the body to the tip: front-lead-tip and
// back-trail-tip. lead and trail are pull points: the curve leans towards them
// and doesn't touch them. For a round tip put lead, tip and trail on one line.
// Put front and back inside the body. thick is half the thickness at the root.
// sway moves the tip, less towards the root. f.drag(x) is a sway against the
// sideways movement at x, for tail lobes and soft dorsal fins.
//
// Paint takes a Spot, as in fauna.h. On the body side and top go round it and u
// runs from tail to snout. On a fin u runs from root (0) to tip (1), side from
// its front edge (1) to its back edge (-1), and top is 1 on the upper face and
// -1 underneath. On a crest u runs from its back to its front and top from the
// root (-1) to the edge (1). x, y, z are always the resting place.
#pragma once
namespace beasts {
struct Swim {
 float phase=0,length=1,amp=.2f,stiff=.2f,waves=2.8f;
 bool upDown=false;float turn=0;
};
struct FishFin {V front,lead,tip,trail,back;float thick=.02f;V sway={0,0,0};};
struct Fish {
 const Beast &b;Swim s;int n;
 float X[24],Z[24],W[24],Up[24],Dn[24];
 // wide, high and deep scale the stations: sex, age, a full belly, a breath.
 Fish(const Beast &beast,const Station *q,int count,Swim swim,float wide=1,float high=1,float deep=1):b(beast),s(swim),n(int(mn(24,count))){
  for(int i=0;i<n;i++){X[i]=q[i].x;Z[i]=q[i].z;W[i]=q[i].w*wide;Up[i]=q[i].up*high;Dn[i]=q[i].down*deep;}
  // One that hangs still goes on sculling a little. A dead one is limp.
  s.phase+=.30f*sin1(T*.83f+TAU*b.idle.seed);
  s.amp*=1-foldBody;
 }
 float swing(float x)const{
  const float u=mx(0,(s.stiff-x)/(s.stiff+s.length));
  return s.length*s.amp*u*mn(1.35f,u);
 }
 // How far the middle of the body stands aside at x, and how fast it moves.
 float aside(float x)const{
  const float t=mx(0,x-s.stiff),limp=foldBody*.10f*sq(mx(0,s.stiff-x));
  return swing(x)*sin1(s.phase+s.waves*x/s.length)+(s.upDown?0:.5f*s.turn*t*t/mx(.01f,s.length-s.stiff))-limp;
 }
 float speed(float x)const{return swing(x)*cos1(s.phase+s.waves*x/s.length);}
 V drag(float x,float much=.5f)const{const float v=-much*speed(x);return s.upDown?V{0,0,v}:V{0,v,0};}
 void frame(float x,V &c,V &ahead,V &left,V &up)const{
  const float w=aside(x),d=(aside(x+.02f)-aside(x-.02f))*25,q=1/root(1+d*d),e=d*q;
  // A bent body is a little shorter.
  const float g=x+(x<0?.45f:0)*sq(w)/s.length;
  if(s.upDown){c=pos(g,0,w);ahead=axisX*q+axisZ*e;up=axisZ*q-axisX*e;left=axisY;}
  else{c=pos(g,w,0);ahead=axisX*q+axisY*e;left=axisY*q-axisX*e;up=axisZ;}
 }
 V place(V p)const{V c,f,l,u;frame(p.x,c,f,l,u);return c+l*p.y+u*p.z;}
 float middle(float x)const{return curve(Z,X,n,x);}
 float width(float x)const{return curve(W,X,n,x);}
 float above(float x)const{return curve(Up,X,n,x);}
 float below(float x)const{return curve(Dn,X,n,x);}
 // The skin at rest. top is the sine of the angle round the section.
 V rest(float x,float top,int j=1,float lift=0)const{
  const float c=root(mx(0,1-top*top));
  return {x,j*c*(width(x)+lift),middle(x)+top*((top>0?above(x):below(x))+lift)};
 }
 V on(float x,float top,int j=1,float lift=0)const{return place(rest(x,top,j,lift));}
 // rings and sides are for close by. It takes fewer further away.
 template<class Paint,class Seam> void skin(Paint paint,int rings,int sides,Seam seam,bool sharp=true)const{
  if(!b.close){rings=b.near?rings*3/5:b.far?rings/4:rings*2/5;sides=b.near?sides*2/3:b.far?sides/3:sides/2;}
  rings=int(mn(ringsMost-1,mx(8,rings)));
  const int h=int(mn((sidesMost-1)/2,mx(4,sides/2)));
  if(crowdLOD>1)rings=5;
  // A crowd's own limit on the sides would leave half a fish.
  open(2*h);sleeve.sides=2*h;
  const int low=int(mx(1,h*.42f));
  for(int r=0;r<=rings;r++){
   // Closer together at the snout and the tail root.
   const float t=float(r)/rings,x=mix(X[0],X[n-1],t-.085f*sin1(TAU*t));
   V c,f,l,u;frame(x,c,f,l,u);
   const float z=middle(x),w=mx(.0015f,width(x)),up=mx(.0015f,above(x)),dn=mx(.0015f,below(x));
   float at=0;
   if(sharp){const float v=mx(-.93f,mn(.93f,seam(x)));at=angleOf(v,root(1-v*v));}
   for(int i=0;i<=2*h;i++){
    const int e=i>h?2*h-i:i;
    // Two rows run close along each side of the border.
    const float g=!sharp?-.25f*TAU+.5f*TAU*e/h:e<=low?mix(-.25f*TAU,at-.018f,float(e)/low):mix(at+.018f,.25f*TAU,float(e-low-1)/(h-low-1));
    const float co=e==0||e==h?0:cos1(g)*(i>h?-1:1),si=e==0?-1:e==h?1:sin1(g),tall=si>0?up:dn;
    sleeve.p[r][i]=c+l*(w*co)+u*(z+tall*si);
    sleeve.at[r][i]={t,x,w*co,z+tall*si,co,si};
   }
   sleeve.n++;
  }
  stitch(paint);
 }
 template<class Paint> void skin(Paint paint,int rings=30,int sides=16)const{skin(paint,rings,sides,[](float){return 0.f;},false);}
 // A thin curved blade. span and chord are its rows out and round, close by.
 ONE_COPY void fin(const FishFin &q,int j,Dye paint,int span=8,int chord=10)const{
  if(!b.close){span=b.near?mx(4,span*2/3):b.far?mx(2,span/3):mx(3,span/2);chord=b.near?8:b.far?4:6;}
  auto way=[&](V a,V m,V c,float v){V p=mix(mix(a,m,v),mix(m,c,v),v);p.y*=j;return p;};
  open(chord);
  for(int r=0;r<=span;r++){
   const float left=1-float(r)/span,v=mn(.985f,1-left*root(left));
   auto mid=[&](float t){return (way(q.front,q.lead,q.tip,t)+way(q.back,q.trail,q.tip,t))*.5f;};
   const V lead=way(q.front,q.lead,q.tip,v),trail=way(q.back,q.trail,q.tip,v),m=(lead+trail)*.5f;
   const V along=norm(mid(mn(.99f,v+.03f))-mid(mx(0,v-.03f))),across=lead-trail,N=norm(cross(along,across));
   const float thick=mx(.0012f,q.thick*(1-.86f*v)),face=ab(N.z)>.25f?(N.z>0?1.f:-1.f):(N.y*j>0?1.f:-1.f);
   const V sway={q.sway.x*v*v,q.sway.y*v*v,q.sway.z*v*v};
   for(int i=0;i<=sleeve.sides;i++){
    const float a=TAU*(i%sleeve.sides)/sleeve.sides,c=cos1(a),t=sin1(a);
    // Rounded in front, thin behind.
    const V p=m+across*(.5f*c)+N*(thick*t*(.68f+.32f*c)),o=p+sway;
    sleeve.p[r][i]=place(o);sleeve.at[r][i]={v,p.x,p.y,p.z,c,t*face};
   }
   sleeve.n++;
  }
  stitch(paint);
 }
 // A fin along the body from x0 (behind) to x1. height(u) is how far it stands
 // out, u from 0 behind to 1 in front. sweep leans the edge back, as part of
 // the height. under puts it on the belly. flow lets the edge trail the wave.
 template<class High,class Paint> void crest(float x0,float x1,High height,Paint paint,int rows=14,float sweep=.4f,float thick=.010f,bool under=false,float flow=.25f)const{
  if(!b.close)rows=b.near?rows*2/3:b.far?mx(3,rows/4):rows/2;
  const int around=b.close?8:b.near?6:4;const float d=under?-1:1;
  open(around);
  for(int r=0;r<=rows;r++){
   const float u=float(r)/rows,x=mix(x0,x1,u),h=mx(.002f,height(u)),skin=under?below(x):above(x);
   const float root0=middle(x)+d*skin*.82f,full=h+skin*.18f;
   for(int i=0;i<=around;i++){
    const float a=TAU*(i%around)/around,c=cos1(a),e=.5f+.5f*sin1(a);
    V p={x-sweep*h*e,d*c*thick*(1.25f-.95f*e),root0+d*full*e},o=p+drag(x,flow*e*e);
    sleeve.p[r][i]=place(o);sleeve.at[r][i]={u,p.x,p.y,p.z,c,2*e-1};
   }
   sleeve.n++;
  }
  stitch(paint);
 }
 // A line that lies on the skin from one height to another, wide in the
 // middle. bow curves it back (+), lean moves its lower end ahead. For a gill
 // cover use one long bowed line, for gill slits several short ones.
 void slit(float x,float from,float to,int j,float half,V col,float bow=0,float lean=0,float lift=.004f,int steps=7)const{
  if(!b.near)steps=3;
  Corner p={},q={};
  for(int i=0;i<=steps;i++){
   const float t=float(i)/steps,top=mix(from,to,t),e=4*t*(1-t),w=half*root(mx(.02f,e)),m=x-bow*e+lean*t;
   const V a=on(m-w,top,j,lift),c=on(m+w,top,j,lift),out=norm(a-place({m,0,middle(m)}));
   Corner g=bead(a,sheen(out,col)),h=bead(c,sheen(out,col));
   if(i){soft(p,q,g);soft(q,h,g);}
   p=g;q=h;
  }
 }
};
// Inside this scope pos(x,y,z) takes rest coordinates and is right for the
// stiff part of the body round x: a head, a saddle, a beak.
struct FishFrame {
 V o=origin,x=axisX,y=axisY,z=axisZ;
 FishFrame(const Fish &f,float at){V c,a,l,u;f.frame(at,c,a,l,u);origin=c-a*at;axisX=a;axisY=l;axisZ=u;}
 ~FishFrame(){origin=o;axisX=x;axisY=y;axisZ=z;}
};
}
