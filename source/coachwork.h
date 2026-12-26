// Bodywork shared by the vehicles. Curved panels carry a normal at every
// vertex, so paint, steel and glass pick up the sky without a texture or a
// second pass. Local X is forward, Y is to the right and Z is up, in metres.
#include "crumple.h"
namespace coach {
struct Finish {V color;float gloss=0,metal=0;bool lamp=false;};
struct Frame {
 V o,f,r,u;
 V at(float x,float y,float z)const{return o+f*x+r*y+u*z;}
 V turn(V n)const{return f*n.x+r*n.y+u*n.z;}
};
// Where two solids share a plane, the one that is meant to be seen comes a hair
// nearer along the line of sight. That doesn't move it on the screen, and the
// step stays the same number of depth values at any distance: 6 cm at 100 m.
float lift=0;
struct Lifted {float old=lift;Lifted(float n){lift=n*6e-6f;}~Lifted(){lift=old;}};
V seen(V v){V p=modelCam(v);return lift?p*(1/(1+lift*p.z)):p;}
// Small fittings and round sections follow the size on screen. The shadow
// map resolves 17 cm, so it never needs them.
bool fine=true,open=false,near=false; // near: curved skins in full
int side=1; // the half of a symmetric body being drawn
V lens;
void begin(V centre,bool cabin){
 lens=(eye-modelTile)-(modelTail-cameraTail);
 fine=!shadowPass&&dot(lens-centre,lens-centre)<sq(.075f*fov*detailScale);
 near=fine&&dot(lens-centre,lens-centre)<sq(18);
 // From inside, and in a retained batch, both faces of a panel matter.
 open=cabin||shadowPass||guard>0||completeRig;
}
int sides(int n){return fine?n:mx(6,n/2);}
// Diffuse sun and sky, then a soft reflection of ground, haze and zenith.
U shine(V p,V n,const Finish &m){
 if(m.lamp)return (pack(mix(m.color,haze,fade))&0xffffff)|0x40000000;
 float k=sat(dot(n,sun)*.78f+.2f+n.z*.18f);
 V c=light(m.color,k);
 if(m.gloss>0){
  V v=norm(p-lens);
  float facing=dot(v,n);
  V q=v-n*(2*facing);
  float rim=sq(sq(1-mn(1,ab(facing))));
  V sky=q.z<0?mix(V{196,205,208},V{74,70,66},sm(0,-.32f,q.z)):mix(V{212,226,235},V{84,132,182},sm(0,.85f,q.z));
  float amount=m.gloss*(m.metal+(1-m.metal)*(.07f+.93f*rim));
  c=mix(c,sky*mix(V{1,1,1},m.color*(1/210.f),m.metal),sat(amount));
  float hot=sat(dot(q,sun));hot*=hot;hot*=hot;hot*=hot;hot*=hot;
  c=c+V{255,244,218}*(m.gloss*hot*(m.metal>0?.34f:.62f)*sat(dot(n,sun)*3+.4f));
 }
 return pack(mix(c,haze,fade));
}
V fresh(V n,V was,V now){
 float a=root(dot(was,was)),b=root(dot(now,now));
 return a<1e-7f||b<1e-7f?n:norm(n+now*(1.25f/b)-was*(1.25f/a));
}
// The winding follows the supplied normals. Hidden faces stop here.
void facet(V a,V b,V c,V na,V nb,V nc,const Finish &m){
 if(crumple::active){
  float moved=0;V p=crumple::bend(a,moved),q=crumple::bend(b,moved),s=crumple::bend(c,moved);
  if(moved>0){
   auto *cage=crumple::active;crumple::active=nullptr;
   V was=cross(b-a,c-a),now=cross(q-p,s-p);if(dot(was,na+nb+nc)<0){was=was*(-1);now=now*(-1);}
   facet(p,q,s,fresh(na,was,now),fresh(nb,was,now),fresh(nc,was,now),m);
   crumple::active=cage;return;
  }
 }
 V g=cross(b-a,c-a),n=na+nb+nc;
 if(dot(g,n)<0){V t=b;b=c;c=t;t=nb;nb=nc;nc=t;g=g*(-1);}
 if(shadowPass){castFace(a,b,c,modelTile);return;}
 if(!open&&dot(g,a-lens)>=0)return;
 tri(seen(a),seen(b),seen(c),shine(a,na,m),shine(b,nb,m),shine(c,nc,m));
}
// Two triangles that share a diagonal. Each corner is lit once.
void quad(V a,V b,V c,V d,V na,V nb,V nc,V nd,const Finish &m){
 if(crumple::active){
  // Split a dented panel, so a trunk leaves its shape in a flat hood.
  float moved=0;crumple::bend(a,moved);crumple::bend(b,moved);crumple::bend(c,moved);crumple::bend(d,moved);crumple::bend((a+b+c+d)*.25f,moved);
  if(moved>0){
   auto *cage=crumple::active;
   auto parts=[](V p,V q,V s,V t){return fine&&!shadowPass?mx(1,mn(6,int(root(mx(dot(q-p,q-p),dot(t-s,t-s)))/.26f+.8f))):1;};
   const int w=parts(a,b,d,c),h=parts(a,d,b,c);
   auto at=[&](V p,V q,V s,V t,float x,float y){return mix(mix(p,q,x),mix(t,s,x),y);};
   V row[7],old[7];
   for(int j=0;j<=h;j++)for(int i=0;i<=w;i++){
    V p=at(a,b,c,d,float(i)/w,float(j)/h);p=crumple::bend(p,moved);
    if(i&&j){
     float x0=float(i-1)/w,x1=float(i)/w,y0=float(j-1)/h,y1=float(j)/h;
     V n0=at(na,nb,nc,nd,x0,y0),n1=at(na,nb,nc,nd,x1,y0),n2=at(na,nb,nc,nd,x1,y1),n3=at(na,nb,nc,nd,x0,y1);
     V was=cross(at(a,b,c,d,x1,y1)-at(a,b,c,d,x0,y0),at(a,b,c,d,x0,y1)-at(a,b,c,d,x1,y0)),now=cross(p-old[i-1],row[i-1]-old[i]);
     if(dot(was,n0+n2)<0){was=was*(-1);now=now*(-1);}
     crumple::active=nullptr;
     quad(old[i-1],old[i],p,row[i-1],fresh(n0,was,now),fresh(n1,was,now),fresh(n2,was,now),fresh(n3,was,now),m);
     crumple::active=cage;
    }
    if(i)old[i-1]=row[i-1];
    row[i]=p;
    if(i==w)old[w]=p;
   }
   return;
  }
 }
 V g=cross(b-a,c-a),h=cross(c-a,d-a);
 if(dot(g+h,na+nc)<0){V t=b;b=d;d=t;t=nb;nb=nd;nd=t;V e=g;g=h*(-1);h=e*(-1);}
 if(shadowPass){castFace(a,b,c,modelTile);castFace(a,c,d,modelTile);return;}
 bool first=open||dot(g,a-lens)<0,second=open||dot(h,a-lens)<0;
 if(!first&&!second)return;
 U x=shine(a,na,m),z=shine(c,nc,m);
 V p=seen(a),q=seen(c);
 if(first)tri(p,seen(b),q,x,shine(b,nb,m),z);
 if(second)tri(p,q,seen(d),x,z,shine(d,nd,m));
}
// One face with a known outward direction. Matte faces need one shade.
void flat(V a,V b,V c,V d,V out,const Finish &m,int strips=1){
 if(crumple::active){V n=norm(out);quad(a,b,c,d,n,n,n,n,m);return;}
 if(shadowPass){castFace(a,b,c,modelTile);castFace(a,c,d,modelTile);return;}
 if(!open&&dot(out,a-lens)>=0)return;
 V n=norm(out);
 if(m.gloss>0&&!m.lamp){
  for(int i=0;i<strips;i++){
   float s=float(i)/strips,t=float(i+1)/strips;
   quad(mix(a,b,s),mix(a,b,t),mix(d,c,t),mix(d,c,s),n,n,n,n,m);
  }
  return;
 }
 U x=shine(a,n,m);V p=seen(a),q=seen(c);
 tri(p,seen(b),q,x,x,x);tri(p,q,seen(d),x,x,x);
}
// A flat panel facing out. Strips let a long one shade along its length.
void plate(V a,V b,V c,V d,V out,const Finish &m,int strips=1){
 V n=cross(c-a,d-b);
 flat(a,b,c,d,dot(n,out)<0?n*(-1):n,m,fine?strips:1);
}
void sheet(V a,V b,V c,V d,V out,const Finish &m){
 plate(a,b,c,d,out,m);plate(a,b,c,d,out*(-1),m);
}
// How many pieces a side of this length is cut into. A long face that runs past
// the eye ends in the near plane, where a hundredth of a pixel is metres of
// depth. Its thin far edge then came out in front of nearer things, a dotted
// line that flashed with every move. In pieces of 6 m only the one beside the
// eye reaches that far. `gap` is how close the eye comes to the solid.
int cuts(float length,float gap){
 return length<=6||gap>70||shadowPass||crumple::active?1:int(mn(24,length/6+.999f));
}
void brick(V p,V a,V b,V c,const Finish &m){
 V axis[3]={a,b,c};int n[3]={1,1,1};
 if(mx(dot(a,a),mx(dot(b,b),dot(c,c)))>9){
  const V d=lens-p;float half[3],gap=0;
  for(int i=0;i<3;i++){half[i]=root(dot(axis[i],axis[i]));gap+=sq(mx(0,ab(dot(d,axis[i]))/mx(1e-6f,half[i])-half[i]));}
  for(int i=0;i<3;i++)n[i]=cuts(2*half[i],root(gap));
 }
 for(int i=0;i<3;i++){
  V o=axis[i],s=axis[(i+1)%3],t=axis[(i+2)%3];const int k=n[(i+1)%3],l=n[(i+2)%3];
  for(int j=-1;j<=1;j+=2){
   V q=p+o*float(j);
   for(int y=0;y<l;y++)for(int x=0;x<k;x++){
    const V s0=s*(2.f*x/k-1),s1=s*(2.f*(x+1)/k-1),t0=t*(2.f*y/l-1),t1=t*(2.f*(y+1)/l-1);
    flat(q+s0+t0,q+s1+t0,q+s1+t1,q+s0+t1,o*float(j),m);
   }
  }
 }
}
// Revolve a profile of {along, radius} pairs, listed from one end to the
// other. Smooth around the axis, crisp between bands.
void lathe(V p,V axis,V a,const float (*q)[2],int rows,int n,const Finish *m,bool each=false){
 V b=cross(axis,a),old=a;
 float slope[27][2];
 for(int j=1;j<rows;j++){
  float ds=q[j][0]-q[j-1][0],dr=q[j][1]-q[j-1][1],k=1/root(mx(1e-9f,ds*ds+dr*dr));
  slope[j][0]=ds*k;slope[j][1]=dr*k;
 }
 for(int i=1;i<=n;i++){
  float t=TAU*i/n;V dir=i==n?a:a*cos1(t)+b*sin1(t);
  for(int j=1;j<rows;j++){
   V rake=axis*slope[j][1],x=old*slope[j][0]-rake,y=dir*slope[j][0]-rake;
   V lo=p+axis*q[j-1][0],hi=p+axis*q[j][0];
   V e=lo+old*q[j-1][1],f=hi+old*q[j][1],g=hi+dir*q[j][1],h=lo+dir*q[j-1][1];
   const Finish &c=m[each?j-1:0];
   if(q[j][1]>0&&q[j-1][1]>0)quad(e,f,g,h,x,x,y,y,c);
   else if(q[j][1]>0)facet(e,f,g,x,x,y,c);
   else facet(e,g,h,x,y,y,c);
  }
  old=dir;
 }
}
V across(V f){return norm(cross(f,ab(f.z)>.92f?V{0,1,0}:V{0,0,1}));}
void tube(V a,V b,float r,float end,const Finish &m,int n=8,bool caps=true){
 V d=b-a;float l=root(dot(d,d));V f=d*(1/l);
 if(l>6){
  const V e=lens-a;const float t=mx(0,mn(l,dot(e,f)));const V o=e-f*t;const int k=cuts(l,root(dot(o,o)));
  if(k>1){
   float q[27][2];int rows=0;
   if(caps)q[rows][0]=0,q[rows++][1]=0;
   for(int i=0;i<=k;i++)q[rows][0]=l*i/k,q[rows++][1]=mix(r,end,float(i)/k);
   if(caps)q[rows][0]=l,q[rows++][1]=0;
   lathe(a,f,across(f),q,rows,sides(n),&m);return;
  }
 }
 const float q[4][2]={{0,0},{0,r},{l,end},{l,0}};
 lathe(a,f,across(f),caps?q:q+1,caps?4:2,sides(n),&m);
}
void hoop(V p,V a,V b,float radius,float thick,const Finish &m,int n=20,int ring=6,float from=0,float to=TAU){
 n=sides(n);ring=fine?ring:3;
 V axis=cross(a,b);
 for(int i=0;i<n;i++){
  float s=from+(to-from)*i/n,t=from+(to-from)*(i+1)/n;
  V u=a*cos1(s)+b*sin1(s),v=a*cos1(t)+b*sin1(t);
  for(int j=0;j<ring;j++){
   float c=TAU*j/ring,d=TAU*(j+1)/ring;
   V p0=u*cos1(c)+axis*sin1(c),p1=v*cos1(c)+axis*sin1(c),p2=v*cos1(d)+axis*sin1(d),p3=u*cos1(d)+axis*sin1(d);
   quad(p+u*radius+p0*thick,p+v*radius+p1*thick,p+v*radius+p2*thick,p+u*radius+p3*thick,p0,p1,p2,p3,m);
  }
 }
}
// Part of an ellipsoid. Latitude runs from the tail to the nose.
void orb(const Frame &k,V p,V size,const Finish &m,int n=12,float from=-1,float to=1,float start=0,float sweep=TAU){
 const int rows=mx(3,sides(n)*(to-from)*.25f+.5f);n=mx(3,sides(n)*sweep/TAU+.5f);
 auto point=[&](int i,int j,V &normal){
  float a=start+sweep*i/n,b=PI*.5f*mix(from,to,float(j)/rows);
  V q={sin1(b),cos1(b)*cos1(a),cos1(b)*sin1(a)};
  normal=norm(k.turn({q.x/size.x,q.y/size.y,q.z/size.z}));
  return p+k.turn(q*size);
 };
 V p0[17],n0[17];
 for(int i=0;i<=n;i++){
  V old,dip;
  for(int j=0;j<=rows;j++){
   V side,q=point(i,j,side);
   if(i&&j){
    bool low=j>1||from>-1,high=j<rows||to<1;
    if(low&&high)quad(p0[j-1],old,q,p0[j],n0[j-1],dip,side,n0[j],m);
    else if(low)facet(p0[j-1],old,q,n0[j-1],dip,side,m);
    else facet(p0[j-1],q,p0[j],n0[j-1],side,n0[j],m);
   }
   if(j){p0[j-1]=old;n0[j-1]=dip;}
   old=q;dip=side;
  }
  p0[rows]=old;n0[rows]=dip;
 }
}
// Half of a symmetric body, sampled at stations from nose to tail and from
// the centreline down to the sill. Normals blend across gentle curves and
// break at a crease. They are found once, in local space.
template<int R,int C> struct Skin {
 V p[R][C],n[R][C][4];
 bool ready;
 // A finer grid for a vehicle close by; see round().
 static constexpr int K=2;
 V q[(R-1)*K+1][(C-1)*K+1];
 void bake(float mid,float crease=.74f){
  if(ready)return;
  static V face[R][C];
  float sign=0;
  for(int i=0;i+1<R;i++)for(int j=0;j+1<C;j++){
   V g=cross(p[i+1][j+1]-p[i][j],p[i+1][j]-p[i][j+1]),c=(p[i][j]+p[i+1][j+1])*.5f;
   sign+=dot(g,c-V{c.x*.8f,0,mid});
   face[i][j]=norm(g);
  }
  for(int i=0;i+1<R;i++)for(int j=0;j+1<C;j++)if(sign<0)face[i][j]=face[i][j]*(-1);
  for(int i=0;i+1<R;i++)for(int j=0;j+1<C;j++)for(int k=0;k<4;k++){
   int a=i+(k==1||k==2),b=j+(k>1);
   V own=face[i][j],sum={};
   for(int s=a-1;s<=a;s++)for(int t=b-1;t<=b;t++){
    if(s<0||s>R-2||t>C-2)continue;
    V q;
    if(t<0){if(ab(p[a][0].y)>.001f)continue;q=face[s][0];q.y=-q.y;}
    else q=face[s][t];
    if(dot(q,own)>crease)sum=sum+q;
   }
   n[i][j][k]=norm(sum+own*.001f);
  }
  round();
  ready=true;
 }
 // Bend every edge of the grid through its neighbours. An edge depends on its
 // own line of points alone, so the panels on both sides of it still meet. It
 // stays straight on either side of a sharp corner.
 static V bent(V a,V b,V c,V d,float t){
  const V m=c-b;const float l=root(dot(m,m));
  if(l<1e-5f)return b;
  auto lean=[&](V u,V v){ // how the line runs through a point, from u to v
   const float x=root(dot(u,u)),y=root(dot(v,v));
   if(x<1e-5f||y<1e-5f||dot(u,v)<.82f*x*y)return m;
   return (u*(y/x)+v*(x/y))*(l/(x+y));
  };
  const V s=lean(b-a,m),e=lean(m,d-c);
  const float w=1-t;
  return b*((1+2*t)*w*w)+c*((1+2*w)*t*t)+s*(t*w*w)-e*(t*t*w);
 }
 void round(){
  // Across the centreline the other half carries on.
  auto at=[&](int i,int j){
   i=mx(0,mn(R-1,i));
   if(j<0){V v=p[i][1];if(ab(p[i][0].y)>.001f)return p[i][0];v.y=-v.y;return v;}
   return p[i][int(mn(C-1,j))];
  };
  auto down=[&](int i,int j,float t){return bent(at(i-1,j),at(i,j),at(i+1,j),at(i+2,j),t);};
  auto over=[&](int i,int j,float t){return bent(at(i,j-1),at(i,j),at(i,j+1),at(i,j+2),t);};
  for(int i=0;i+1<R;i++)for(int j=0;j+1<C;j++)for(int a=0;a<=K;a++)for(int b=0;b<=K;b++){
   const float u=float(a)/K,v=float(b)/K;
   q[i*K+a][j*K+b]=mix(down(i,j,u),down(i,j+1,u),v)+mix(over(i,j,v),over(i+1,j,v),u)
    -mix(mix(p[i][j],p[i+1][j],u),mix(p[i][j+1],p[i+1][j+1],u),v);
  }
 }
 // A point of the finer skin: a cell and a place in it, both 0 to 1.
 V on(int i,int j,float u,float v)const{
  const float x=mn(i*K+u*K,(R-1)*K-.001f),y=mn(j*K+v*K,(C-1)*K-.001f);const int a=x,b=y;
  return coach::near?mix(mix(q[a][b],q[a+1][b],x-a),mix(q[a][b+1],q[a+1][b+1],x-a),y-b):mix(mix(p[i][j],p[i+1][j],u),mix(p[i][j+1],p[i+1][j+1],u),v);
 }
 // choose(row,column) returns a finish, or null for an opening.
 template<class F> void draw(const Frame &k,F choose){
  for(int s=-1;s<=1;s+=2){
   coach::side=s;
   V side=k.r*float(s);
   auto at=[&](V q){return k.o+k.f*q.x+side*q.y+k.u*q.z;};
   auto turn=[&](V q){return k.f*q.x+side*q.y+k.u*q.z;};
   for(int i=0;i+1<R;i++)for(int j=0;j+1<C;j++){
    const Finish *m=choose(i,j);if(!m)continue;
    const V *w=n[i][j];
    if(coach::near){
     auto lean=[&](int a,int b){const float u=float(a)/K,v=float(b)/K;return turn(norm(mix(mix(w[0],w[1],u),mix(w[3],w[2],u),v)));};
     for(int a=0;a<K;a++)for(int b=0;b<K;b++){
      const V *x=q[i*K+a]+j*K+b,*y=q[i*K+a+1]+j*K+b;
      quad(at(x[0]),at(y[0]),at(y[1]),at(x[1]),lean(a,b),lean(a+1,b),lean(a+1,b+1),lean(a,b+1),*m);
     }
     continue;
    }
    quad(at(p[i][j]),at(p[i+1][j]),at(p[i+1][j+1]),at(p[i][j+1]),turn(w[0]),turn(w[1]),turn(w[2]),turn(w[3]),*m);
   }
  }
 }
};
// Interpolate a table of {x, value...} rows listed in descending x.
template<int R,int C> float along(const float (&t)[R][C],float x,int k){
 int i=0;while(i<R-2&&x<t[i+1][0])i++;
 return mix(t[i+1][k],t[i][k],sat((x-t[i+1][0])/(t[i][0]-t[i+1][0])));
}
}
