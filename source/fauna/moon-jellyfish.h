#pragma once
// Moon jellyfish. A shallow milky saucer. Four horseshoes show through its top,
// a fringe of fine hairs hangs from the edge and four frilly arms from the
// middle. Medusa holds the parts that any other bell with an edge can share.
namespace beasts {
// Sizes are rig units. A bell is a line from the crown to the edge that keeps
// its length and curls more in each beat. Its slope is
// dome*u + lip*u^5, in radians, with u from 0 at the crown to 1 at the edge.
struct MedusaPlan {
 float x,top,length;      // Place of the crown, and the length of that line.
 float dome[2],lip[2];    // Slopes at the edge, open and closed.
 float thick,late;        // Thickness in the middle. How far the edge lags, in radians.
 int lobes;float notch;int sharp; // Lobes of the edge. sharp from 1 (wide gaps) to 3.
};
struct MedusaSpot {float u,a;V p,n;bool under;float rim;}; // rim is 0 seen from the front to 1 edge on.
struct Medusa {
 static constexpr int fine=32,room=2400;
 static bodyChip::Knot knots[room];
 const Beast &b;MedusaPlan q;float beat,force,R[fine+1],D[fine+1],A[fine+1];
 V o=origin,x=axisX,z=axisZ;
 // The swimmer leans over its crown. Its strands trail behind it.
 Medusa(const Beast &beast,const MedusaPlan &plan,float turn,float power,float lean):b(beast),q(plan),beat(turn),force(power){
  const float c=cos1(lean),s=sin1(lean);const V pivot=pos(q.x,0,q.top-.12f);
  axisX=x*c-z*s;axisZ=z*c+x*s;origin=pivot-axisX*q.x-axisZ*(q.top-.12f);
  float r=0,d=0;
  for(int i=0;i<=fine;i++){
   const float u=float(i)/fine,p=pulse(q.late*u*u),w=u*u*u*u*u;
   A[i]=u*mix(q.dome[0],q.dome[1],p)+w*mix(q.lip[0],q.lip[1],p);
   if(i){const float m=.5f*(A[i]+A[i-1]);r+=cos1(m)*q.length/fine;d+=sin1(m)*q.length/fine;}
   R[i]=r;D[i]=d;
  }
 }
 ~Medusa(){origin=o;axisX=x;axisZ=z;}
 // A quick squeeze and a slow opening, 0 to 1.
 float pulse(float behind)const{const float t=beat-behind;return .32f+(.18f+.5f*sin1(t+.42f*sin1(t)))*force;}
 float read(const float *v,float u)const{const float t=mx(0,mn(1,u))*fine;const int i=int(mn(fine-1,t));return mix(v[i],v[i+1],t-i);}
 float gap(float a)const{float g=sq(cos1(.5f*q.lobes*a));for(int i=1;i<q.sharp;i++)g*=g;return g;}
 V away(float a)const{return axisX*cos1(a)+axisY*sin1(a);}
 // A point of the bell. depth goes inwards.
 V at(float u,float a,float depth,V *normal=nullptr)const{
  const float e=sm(.55f,1.f,u),v=u*(1-q.notch*e*gap(a)),t=read(A,v),s=sin1(t),c=cos1(t);
  const V n=away(a)*s+axisZ*c;if(normal)*normal=norm(n);
  const float ripple=.007f*e*force*sin1(3*a-beat);
  return pos(q.x,0,q.top-read(D,v)+ripple)+away(a)*read(R,v)-n*depth;
 }
 float depth(float u)const{return .004f+q.thick*sq(mx(0,1-u));}
 V view(V p)const{return norm(::eye-modelTile-p);}
 MedusaSpot spot(float u,float a,V p,V n,bool under)const{return {u,a,p,n,under,1-mn(1,ab(dot(n,view(p))))};}
 // Some light comes through from above, so no side goes dark.
 V glow(V n)const{return norm(n+axisZ*(.9f/b.k));}
 // How much of the arms is seen through this place of the bell, 0 to 1.
 float through(V p,float wide)const{
  const V o=p-pos(q.x,0,0),v=view(p),Z=axisZ*(1/b.k);
  const float up=dot(v,Z),l=mx(1e-3f,root(mx(0,1-up*up))),far=ab(dot(o,cross(v,Z)))/(l*b.k),ahead=dot(o,v-Z*up)/(l*l);
  const float height=(dot(o,Z)-ahead*up)/b.k;
  return sm(1.25f*wide,.35f*wide,far)*sm(q.top-.6f*q.thick,q.top-1.7f*q.thick,height)*sm(.10f,.35f,l)*sm(0,.1f*b.k,ahead);
 }
 // Knots lie row by row, sides+1 in each.
 ONE_COPY static void sew(int sides,int strips,bool apart=false){
  if(bodyChip::grid(sides,strips,[&](int i,int j){return knots[j*(sides+1)+i];},apart))return;
  static Corner row[2][27];
  for(int j=0;j<=strips;j++){
   Corner *now=row[j&1],*old=row[!(j&1)];
   for(int i=0;i<=sides;i++){const bodyChip::Knot &k=knots[j*(sides+1)+i];now[i]=bead(k.p,sheen(k.n,k.col),k.n);}
   if(j&&(!apart||(j&1)))for(int i=0;i<sides;i++){soft(old[i],old[i+1],now[i]);soft(old[i+1],now[i+1],now[i]);}
  }
 }
 // The bell, outside and inside, in two halves. paint(MedusaSpot) colours it.
 template<class Paint> void bell(Paint paint,int around,int outer,int inner)const{
  const int half=around/2,rows=outer+inner;
  for(int part=0;part<2;part++){
   for(int j=0;j<=rows;j++){
    const bool under=j>outer;const float f=under?float(j-outer)/inner:float(j)/outer;
    // Closer rows near the edge, where it curls.
    const float u=under?1-f*(.55f+.45f*f)*.97f:f*(1.35f-.35f*f);
    for(int i=0;i<=half;i++){
     const float a=-TAU*((i+part*half)%around)/around;V n;const V p=at(u,a,under?depth(u):0,&n);
     // The inside is lit by what comes through from the outside.
     knots[j*(half+1)+i]={p,glow(n),paint(spot(u,a,p,n,under))*(under?.86f:1)};
    }
   }
   sew(half,rows);
  }
 }
 // A soft-edged horseshoe just on the skin, open towards the crown: middle at
 // u, half width wide, from the crown's side round to it again. skin is the
 // bell's paint. Its edges melt into that.
 template<class Paint> void horseshoe(float u,float a,float r,float wide,V col,Paint skin,int steps,int bands)const{
  const float c=cos1(a),s=sin1(a);
  for(int j=0;j<=bands;j++)for(int i=0;i<=steps;i++){
   const float f=float(i)/steps,t=2.45f*(2*f-1),w=wide*(1+.16f*sin1(19*f))*root(mx(.05f,1-sq(sq(2*f-1))));
   const float e=1-2.f*j/bands,ring=r+w*e,X=u+ring*cos1(t)*.92f,Y=ring*sin1(t);
   const float v=root(X*X+Y*Y),g=angleOf(Y,X)+angleOf(s,c);
   V n;const V p=at(v,g,.003f-.007f*(1-sq(e)),&n);
   knots[j*(steps+1)+i]={p,glow(n),mix(skin(spot(v,g,p,n,false)),col,(1-sq(sq(e)))*sm(0,.12f,f)*sm(1,.88f,f)*(1-.3f*spot(v,g,p,n,false).rim))};
  }
  sew(steps,bands);
 }
 // Hairs or long tentacles from the edge, always turned to the eye. They
 // follow the edge late: lag in radians over their length, swing in metres.
 void fringe(int n,float length,float wide,float lag,float swing,V root0,V tip,int steps)const{
  for(int h=0;h<n;h++){
   const float a=TAU*(h+.5f)/n,own=rand1(h*37+q.lobes),len=length*(.65f+.5f*own)*(1-.35f*b.rest);
   const V base=at(.985f,a,.003f),out=away(a),along=away(a+TAU*.25f);
   for(int i=0;i<=steps;i++){
    const float v=float(i)/steps,t=beat-q.late-lag*v;
    const float open=swing*v*(sin1(t-1.2f)*force+.35f+1.1f*b.rest),side=.4f*swing*v*sin1(.7f*t+5*own+3*a);
    const V d=norm(axisZ*-1.f+out*(.5f*v)),p=base+out*open+along*side-axisZ*(len*v*(1-.12f*v));
    const V w=cross(view(p),d);const float half=b.k*wide*(1-.93f*v);
    const bodyChip::Knot k={p,glow(out),mix(root0,tip,v)};
    for(int e=0;e<2;e++){bodyChip::Knot &m=knots[(2*h+e)*(steps+1)+i];m=k;m.p=p+w*(e?half:-half);}
   }
  }
  sew(steps,2*n-1,true);
 }
 // Frilly arms from the mouth. ruffle is how far their hems wave.
 void arms(int n,float turn,float length,float wide,float ruffle,float lag,Dye paint,int rows,int sides)const{
  const float z0=q.top-depth(0)+.01f;
  for(int h=0;h<n;h++){
   const float a=turn+TAU*h/n;const V out=away(a),along=away(a+TAU*.25f);
   const float reach=b.eat*(.62f+.38f*sin1(1.3f*T+h*1.7f)),len=length*(1-.42f*b.rest);
   V c[24];for(int i=0;i<=rows;i++){
    const float v=float(i)/rows,t=beat-lag*v+h*.9f;
    // A meal: the tip bends up to the edge, where the food gathers.
    const float r=.040f+(.20f+.30f*b.rest)*length*v+.10f*length*v*sin1(t)*force+.36f*length*reach*v*v;
    const float down=len*v*(1+.05f*sin1(t+1))-.58f*len*reach*v*v;
    c[i]=pos(q.x,0,z0-down)+out*r+along*(.09f*length*v*sin1(.8f*t+2*h)*(.4f+.6f*force));
   }
   open(sides);
   for(int i=0;i<=rows;i++){
    const float v=float(i)/rows;const V d=norm(c[int(mn(rows,i+1))]-c[int(mx(0,i-1))]);
    const V side=norm(along-d*dot(along,d)),face=cross(d,side);
    const float w=wide*(.45f+1.1f*sin1(PI*root(v)*.93f))*(1-.45f*v)*root(mx(0,1-sq(sq(v)))),hem=ruffle*sm(0,.2f,v)*(1.1f-.6f*v);
    for(int e=0;e<=sleeve.sides;e++){
     const float g=TAU*(e%sleeve.sides)/sleeve.sides,s=cos1(g),t=sin1(g);
     const float wave=s*s*hem*sin1(19*v+1.9f*s+h)-.5f*w*s*s;
     sleeve.p[i][e]=c[i]+side*(b.k*w*s*(1+.18f*sin1(23*v+2*s)))+face*(b.k*(wave+.20f*w*t));
     sleeve.at[i][e]={v,0,float(h),0,s,t};
    }
    sleeve.share[i]=0;sleeve.n++;
   }
   stitch(paint,false,false);
  }
 }
 // The collar lies round the crown. It has 12 flat sides, so it is a little wider.
 void collar()const{
  const float u=.50f,w=.64f;
  bonds::band(pos(q.x,0,q.top-read(D,u)),pos(q.x,0,q.top-read(D,w)),b.k*(.5f*(read(R,u)+read(R,w))*1.045f+.006f),b.k,.5f,b.k*(read(R,w)-read(R,u)));
 }
};
bodyChip::Knot Medusa::knots[Medusa::room];

void draw51(const Call &a){
 Beast b=loose(a,.4f);
 const float young=1-a.self.grown,adult=a.self.grown;const bool male=a.self.male();
 // Beats come slower at rest and stop in death. It leans the way it swims.
 const float turn=a.phase*2.16f+TAU*b.idle.seed,force=(1-foldBody)*(1-.6f*b.rest)*(a.mounted?.6f:1);
 const MedusaPlan plan={-.03f,.46f,.53f,{.68f-.22f*b.rest,1.06f},{.30f,.75f},.075f,1.0f,8,.07f+.22f*young,young>.5f?1:3};
 Medusa m(b,plan,turn,force,a.mounted||foldBody>0?0:.34f*b.move.go);
 const V deep=rgb(0x6c8cc2),milk=rgb(0xbfc6ea),lilac=rgb(0x9d95d2),white=rgb(0xffffff);
 const V organ=mix(male?rgb(0xb679c9):rgb(0xd488a8),lilac,.75f*sm(.3f,1.f,young));
 const bool lines=b.close;
 auto skin=[&](const MedusaSpot &s){
  // Thin glass seen from the front takes the colour of the water. Seen edge
  // on it is milky and bright.
  V c=mix(deep,milk,.30f+.62f*s.rim*s.rim);
  c=mix(c,lilac,.45f*sm(.55f,.1f,s.u));
  if(lines)c=mix(c,white,.26f*sm(.2f,1.f,cos1(16*s.a))*sm(.42f,.62f,s.u));
  if(s.under)c=mix(c,organ,.55f*sm(.25f,.9f,-cos1(4*s.a))*sm(.12f,.24f,s.u)*sm(.60f,.42f,s.u)*adult);
  else if(b.far)c=mix(c,organ,.3f*sm(.6f,.4f,s.u)*sm(.1f,.3f,s.u));
  if(!s.under)c=mix(c,organ*.86f,.42f*m.through(s.p,.125f));
  c=mix(c,white,.5f*sm(.88f,1.f,s.u));
  if(!s.under){const float g=mx(0,dot(s.n,norm(sun)));c=mix(c,white,.38f*sm(.95f,1.f,g));}
  return c;
 };
 const bool crowd=crowdLOD>1;
 if(b.close)m.bell(skin,48,8,3);else if(b.far)m.bell(skin,crowd?12:16,3,1);else m.bell(skin,b.near?32:24,5,2);
 if(!crowd)for(int i=0;i<4;i++)m.horseshoe(.345f,TAU*(i+.5f)/4,.135f,.062f,organ,skin,b.close?10:b.far?4:7,b.close?4:2);
 const V hem=rgb(0xe2dcf2),rib=mix(organ,milk,.55f),brood=rgb(0xf0b88c);
 m.arms(4,0,.60f*(1-.35f*young),male?.060f:.070f,.042f,3.4f,[&](const Spot &s){
  V c=mix(rib,hem,sm(.2f,.95f,ab(s.side)));
  // A grown female carries her young in the folds of the arms.
  if(!male&&adult>.6f)c=mix(c,brood,.6f*sm(.2f,.9f,sin1(40*s.u+5*s.side))*sm(.05f,.2f,s.u)*sm(.8f,.6f,s.u));
  return c;
 },b.close?16:crowd?2:b.far?3:6,b.close?6:4);
 if(!b.far)m.fringe(b.close?80:36,.125f,b.close?.0042f:.007f,1.6f,.045f,rgb(0xd6d6f2),rgb(0xaebbe2),b.close?3:2);
 m.collar();
}
}
