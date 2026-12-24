// Passenger cars for browsers without WebGL. The same bodies as metro.js
// draws, one colour a corner, in the two lighter grades.
namespace motor {
namespace coach=grove::coach;
struct Leaf {V p[3],n[3];B kind;};
enum Look {Painted,Pane,Dark,Rubber,Alloy,Lens,Red};
constexpr int leafCap[]={4200,1200};
Leaf leaves_[styles][leafCap[0]+leafCap[1]];int leafCount[styles][2];
// Where the page's shader changes from paint to glass, lamp or rubber, as a
// distance that is negative inside. A face that straddles a border is cut.
float pane(const Spec &c,const Corner &q){
 const int look=int(c.look);
 const float screens=mx(q.b+.055f,mn(c.roofFront+.015f-q.a,look&8?q.a-c.roofRear+.02f:q.a-c.roofRear));
 float side=mx(mx(.045f-q.b,.028f-q.c),c.back+(look&1&&!(look&8)?.42f:look&8?.16f:.30f)-q.a);
 side=mx(side,mix(.04f,.13f+mx(0,c.roofRear-q.a)*.08f,sm(c.roofRear+.42f,c.roofRear+.05f,q.a))-q.b);
 if(look&4)side=mx(side,c.doorB+.03f-q.a);
 return mn(screens,side);
}
float head(const Spec &c,const Corner &q){return mx(mx(ab(q.p.z-c.lampZ-(ab(q.p.y)-c.wide*.72f)*.11f)-.06f,c.wide*.5f-ab(q.p.y)),c.half-.42f-q.p.x);}
float grille(const Spec &c,const Corner &q){return mx(mx(ab(q.p.z-c.lampZ+.05f)-.09f,ab(q.p.y)-c.wide*.38f),c.half-.4f-q.p.x);}
float stop(const Spec &c,const Corner &q){const bool tall=int(c.look)&16;return mx(mx(ab(q.p.z-c.tailZ+(tall?.08f:0))-(tall?.17f:.062f),c.wide*(tall?.74f:.42f)-ab(q.p.y)),q.p.x+c.half-.3f);}
float skirt(const Spec &c,const Corner &q){return q.p.z-c.sill-(int(c.look)&18?.10f:.045f);}
void keep(int style,int k,const Corner *q,int n,int kind){
 for(int i=2;i<n&&leafCount[style][k]<leafCap[k];i++){
  Leaf &l=leaves_[style][(k?leafCap[0]:0)+leafCount[style][k]++];const Corner *a[]={q,q+i-1,q+i};
  for(int j=0;j<3;j++){l.p[j]=a[j]->p;l.n[j]=a[j]->n;}l.kind=kind;
 }
}
// Keep the part inside a border and hand back the rest.
template<class F> int part(int style,int k,Corner *q,int n,int kind,F field){
 Corner in[8],out[8];int a=0,b=0;
 for(int i=0;i<n;i++){
  const Corner &u=q[i],&v=q[(i+1)%n];const float x=field(u),y=field(v);
  if(x<0)in[a++]=u;else out[b++]=u;
  if((x<0)!=(y<0)){const float t=x/(x-y);Corner m{mix(u.p,v.p,t),norm(mix(u.n,v.n,t)),u.part,mix(u.a,v.a,t),mix(u.b,v.b,t),mix(u.c,v.c,t)};in[a++]=m;out[b++]=m;}
  if(a>6||b>6)return n; // too many borders in one face
 }
 if(a<3)return n;
 keep(style,k,in,a,kind);
 for(int i=0;i<b;i++)q[i]=out[i];
 return b<3?0:b;
}
int prepare(int style,int k){
 int &count_=leafCount[style][k];
 if(count_)return count_;
 const Spec &c=specs[style];build(style,k+1);
 for(int i=0;i<meshSize;i+=3){
  Corner q[8]={mesh[i],mesh[i+1],mesh[i+2]};int n=3;const int what=int(q[0].part);
  if(what==Cabin)n=part(style,k,q,n,Pane,[&](const Corner &v){return pane(c,v);});
  else if(what==Shell){
   n=part(style,k,q,n,Dark,[&](const Corner &v){return skirt(c,v);});
   if(n)n=part(style,k,q,n,Lens,[&](const Corner &v){return head(c,v);});
   if(n)n=part(style,k,q,n,Dark,[&](const Corner &v){return grille(c,v);});
   if(n)n=part(style,k,q,n,Red,[&](const Corner &v){return stop(c,v);});
  }
  if(n)keep(style,k,q,n,what==Under?Dark:what==Tyre?Rubber:what==Rim?Alloy:Painted);
 }
 return count_;
}
// floor: the ground under the middle of the car, with its own three axes.
void show(V floor,V f,V r,V u,int style,float squash,V shove,V paint,float distance){
 if(U(style)>=styles)return;
 const Spec &c=specs[style];const int grade=distance<16?0:1,total=prepare(style,grade);
 const bool way=shove.x||shove.y;
 const Leaf *leaf=leaves_[style]+(grade?leafCap[0]:0);
 const coach::Finish skin[]={{paint,.62f},{rgb(0x111c26),.95f},{rgb(0x0f1114)},{rgb(0x17191c)},{rgb(0x5d6268),.5f,.4f},{rgb(0xc8d2da),.8f},{rgb(0x8c1016),.6f}};
 coach::begin(floor+u*(c.high*.5f),false);
 for(int i=0;i<total&&count<CAP-9;i++){
  const Leaf &l=leaf[i];V p[3],n[3];
  for(int j=0;j<3;j++){
   V v=l.p[j];
   if(way&&l.kind!=Rubber&&l.kind!=Alloy){
    const float deep=sm(.35f,-1,(v.x*shove.x)/c.half+(v.y*shove.y)/c.wide),fold=sin1(v.x*5.1f+v.y*9.5f)+.7f*sin1(v.y*15.3f-v.z*11.4f+v.x*3.1f);
    v=v+shove*(.62f*deep+.05f*fold*deep);
    v.z-=sat((v.z-c.high*.45f)/(c.high*.5f))*c.high*.5f*(.22f+.24f*deep);
   }
   v.z*=squash;p[j]=floor+f*v.x+r*v.y+u*v.z;n[j]=f*l.n[j].x+r*l.n[j].y+u*l.n[j].z;
  }
  coach::facet(p[0],p[1],p[2],n[0],n[1],n[2],skin[l.kind]);
 }
}
// centre: of the box around a car in the street. hz: its half height, less for
// a wreck. pattern: the style, and from 16 up the side of the world it was hit on.
void show(V centre,float hz,int pattern,float heading,V paint,float distance){
 const int style=pattern&15,way=pattern>>4;if(style>=styles)return;
 LocalRig rig;space(centre,0,1,distance);
 const float a=cos1(heading),b=sin1(heading);
 const V f{-b,a,0},r{a,b,0},hit=way?V{way==1?1.f:way==3?-1.f:0,way==2?1.f:way==4?-1.f:0,0}:V{};
 show(pos(0,0,-hz),f,r,{0,0,1},style,2*hz/specs[style].high,{dot(hit,f),dot(hit,r),0},paint,distance);
}
}
