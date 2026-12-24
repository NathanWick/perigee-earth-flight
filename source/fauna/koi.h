#pragma once
// Koi. A stout carp with a blunt head, two pairs of barbels, a long back fin
// and broad soft fins. Its coat depends on its number: kohaku (red on white),
// sanke (with small black spots), showa (red and heavy black), gold, or
// tancho (one red disc on the head).
//
// For relatives: KoiPatch and KoiCoat lay sharp, winding patches over the back
// of any Fish, straight after its skin. koiMouth is a mouth that pushes out.
#include "rainbow-trout.h"
namespace beasts {
// Middle, half length and half width. ang runs round the body from the back:
// 0 on top, + to the left, in radians. turn slants it, a and b wind its edges.
struct KoiPatch {
 float x,ang,l,w,turn,a,b;int ink;
 // Its edge at u, -1 behind to 1 in front, on the left (1) or right (-1).
 float edge(float u,int j)const{
  const float s=root(mx(0,1-u*u));
  return ang+turn*u*w+j*w*s*(1.35f-.35f*s)*(1+.24f*sin1(3.3f*u+a+1.9f*j)+.13f*sin1(7.1f*u+b*j));
 }
};
struct KoiCoat {
 KoiPatch p[12];int n=0;
 // On the head a patch stays above the eyes and the gill cover.
 static float limit(float x){return mix(2.05f,.74f,sm(.29f,.39f,x));}
 void add(U key,float x,float ang,float l,float w,int ink,float vary=1){
  auto r=[&](int i){return rand1(key*13u+U(i)*7919u+U(n)*104729u);};
  auto v=[&](int i){return vary*(r(i)-.5f);};
  p[n]={x+.07f*v(0),ang+.7f*v(1),l*(1+.5f*v(2)),w*(1+.5f*v(3)),1.1f*v(4),TAU*r(5),TAU*r(6),ink};
  n++;
 }
 // Which colour lies on a place, or -1. For far away, where the skin itself carries it.
 int at(float x,float ang)const{
  for(int i=n-1;i>=0;i--){
   const KoiPatch &q=p[i];const float u=(x-q.x)/q.l;
   if(ab(u)<1&&ang<q.edge(u,1)&&ang>q.edge(u,-1)&&ab(ang)<limit(x))return q.ink;
  }
  return -1;
 }
 // Lays them on the skin that was drawn last. Their columns follow its own
 // columns, so they never sink into it.
 ONE_COPY void lay(const Beast &b,const V *ink)const{
  static V face[ringsMost][sidesMost];
  const int N=sleeve.n,S=sleeve.sides,h=S/2;
  for(int r=0;r<N;r++)for(int i=0;i<=S;i++)
   face[r][i]=norm(cross(sleeve.p[r][(i+1)%S]-sleeve.p[r][(i+S-1)%S],sleeve.p[int(mn(N-1,r+1))][i]-sleeve.p[int(mx(0,r-1))][i]));
  bodyChip::Knot k[9][15];
  for(int o=0;o<n;o++){
   const KoiPatch &q=p[o];const int K=q.l>.11f?7:q.l>.06f?6:4;
   // Its two edges, counted in columns of the skin.
   float X[9],lo[9],hi[9],from=S,to=0;
   for(int c=0;c<=K;c++){
    const float u=-cos1(PI*c/K),x=X[c]=mx(-.585f,mn(.60f,q.x+q.l*u)),most=limit(x);
    auto turns=[&](int j){return h*(1-mx(-most,mn(most,q.edge(u,j)))/PI);};
    lo[c]=turns(1);hi[c]=mx(lo[c],turns(-1));from=mn(from,lo[c]);to=mx(to,hi[c]);
   }
   from=fl(from);const int M=int(mn(14,mx(1,fl(to-from+.999f))));
   for(int c=0;c<=K;c++){
    const float x=X[c];
    int r=0;while(r<N-2&&x>sleeve.at[r+1][0].x)r++;
    const float v=sat((x-sleeve.at[r][0].x)/(sleeve.at[r+1][0].x-sleeve.at[r][0].x));
    for(int i=0;i<=M;i++){
     const float t=mx(lo[c],mn(hi[c],from+i));const int s=int(mx(0,mn(S-1,fl(t))));const float w=t-s;
     auto blend=[&](const V (*m)[sidesMost]){return mix(mix(m[r][s],m[r][s+1],w),mix(m[r+1][s],m[r+1][s+1],w),v);};
     const V out=norm(blend(face));
     k[c][i]={blend(sleeve.p)+out*((q.ink?.0055f:.0035f)*b.k),out,ink[q.ink]};
    }
   }
   if(bodyChip::grid(M,K,[&](int i,int j){return k[j][i];}))continue;
   Corner row[2][15];
   for(int c=0;c<=K;c++){
    for(int i=0;i<=M;i++)row[c&1][i]=bead(k[c][i].p,sheen(k[c][i].n,k[c][i].col),k[c][i].n);
    if(c)for(int i=0;i<M;i++){
     const Corner *A=row[!(c&1)],*B=row[c&1];
     soft(A[i],A[i+1],B[i]);soft(A[i+1],B[i+1],B[i]);
    }
   }
  }
 }
};
// Thick lips round a mouth that points a little down. gape 0 is shut and 1 a
// round open mouth, pushed forward.
ONE_COPY void koiMouth(const Fish &f,V at,float w,float gape,V skin,V lip,float down=.30f){
 const Beast &b=f.b;if(!b.near)return;
 FishFrame head(f,at.x-.05f);
 const V o=pos(at.x,at.y,at.z),F=axisX*cos1(down)-axisZ*sin1(down),U=axisZ*cos1(down)+axisX*sin1(down);
 static constexpr float D[]={-.075f,-.012f,.010f,.020f,.014f,-.012f},W[]={1.45f,1.06f,1.02f,.86f,.72f,.50f},H[]={1.25f,.62f,.56f,.38f,.03f,.02f};
 open(b.close?12:8);
 for(int i=0;i<6;i++){
  const float out=D[i]+(i>0?.034f*gape:0),h=w*(H[i]+gape*(i==0?0:i<3?.32f:i==3?.42f:.55f)),s=w*W[i]*(1-(i?.12f*gape:0));
  ring(o+F*out,axisY,U,s,h,h,{float(i),0,0,0,0,0});
 }
 const V inside=rgb(0x5a2528),C[]={skin,skin,lip,lip,mix(lip,inside,.6f),inside};
 stitch([&](const Spot &s){return C[int(mn(5,s.u+.5f))];},false,true);
}
void draw42(const Call &a){
 Beast b=loose(a);
 static constexpr Station body[]={
  {-.605f,.008f,.014f,.058f,.056f},{-.55f,.008f,.030f,.064f,.061f},{-.43f,.007f,.060f,.090f,.083f},{-.26f,.004f,.103f,.150f,.134f},
  {-.08f,.001f,.142f,.207f,.178f},{.08f,0,.163f,.238f,.197f},{.22f,0,.169f,.242f,.200f},{.34f,-.002f,.162f,.215f,.187f},
  {.44f,-.007f,.147f,.177f,.160f},{.53f,-.015f,.124f,.136f,.128f},{.60f,-.024f,.098f,.098f,.099f},{.645f,-.031f,.073f,.068f,.073f},{.668f,-.035f,.044f,.040f,.044f},{.676f,-.036f,.014f,.013f,.014f}};
 static constexpr TroutFin
  dorsal={{.130f,0,.190f},{-.370f,0,.080f},{.010f,0,.375f},{-.110f,0,.265f},{-.465f,0,.165f},6,.010f,.05f,0,.45f},
  anal={{-.265f,0,-.105f},{-.365f,0,-.078f},{-.375f,0,-.225f},{-.440f,0,-.205f},{-.455f,0,-.115f},3,.008f,.15f,0,.35f},
  tail={{-.565f,0,.052f},{-.565f,0,-.040f},{-.910f,0,.235f},{-.715f,0,.010f},{-.900f,0,-.220f},6,.013f,0,.42f,.75f},
  breast={{.345f,.128f,-.105f},{.300f,.112f,-.148f},{.215f,.345f,-.165f},{.020f,.420f,-.245f},{.105f,.190f,-.225f},5,.008f,.45f,.15f,0},
  pelvic={{.000f,.075f,-.160f},{-.060f,.055f,-.155f},{-.100f,.180f,-.235f},{-.185f,.175f,-.250f},{-.165f,.080f,-.205f},3,.007f,.25f,0,.2f};
 const float grown=a.self.grown,young=sm(.45f,.10f,grown),cow=a.self.male()?0:grown,live=1-sat(foldBody);
 const float own=TAU*b.idle.seed,go=b.move.go,fast=b.move.gallop,calm=b.rest*live;
 // Feeding, it tips up to the surface.
 const float sip=a.mounted?0:live*(.36f*b.eat-.06f*calm),c=cos1(sip),s=sin1(sip);
 {const V x=axisX;axisX=x*c+axisZ*s;axisZ=axisZ*c-x*s;}
 const float look=a.mounted||foldBody>0?0:.24f*encounter::gaze(a.x,a.y,a.heading,a.id).angle;
 Fish f(b,body,14,{a.phase*3.9f+T*1.6f+own,.64f,(.125f+.055f*go+.02f*fast)*(1-.45f*calm),.34f,4.0f,false,mx(-.28f,mn(.28f,look+.10f*live*(1-go)*sin1(.37f*T+own)))},
  (1-.10f*young+.07f*cow)*(1+.008f*b.idle.breath),1-.05f*young,1-.12f*young+.06f*cow);
 // ---- The coat of this one.
 const U key=U(b.idle.seed*16777216);const float kind=rand1(key+3);
 const bool gold=kind>.88f,tancho=kind>.80f&&!gold,showa=kind>.60f&&!tancho&&!gold,sanke=kind>.42f&&kind<=.60f;
 KoiCoat coat;
 if(tancho)coat.add(key,.475f,0,.085f,.62f,0,0);
 else if(!gold){
  coat.add(key,.45f,0,.13f,.85f,0,.5f);
  const float shift=.06f*(rand1(key+8)-.5f);
  coat.add(key,.165f+shift,.10f,.145f,1.25f,0);
  coat.add(key,-.150f+shift,-.10f,.125f,1.30f,0);
  if(!showa)coat.add(key,-.435f+shift,0,.085f,1.35f,0,.8f);
  if(showa){
   const float j=rand1(key+9)<.5f?-1:1;
   coat.add(key,.50f,-.35f*j,.085f,.42f,1,.5f);
   coat.add(key,.27f,.95f*j,.10f,.85f,1);
   coat.add(key,.02f,-.80f*j,.13f,.95f,1);
   coat.add(key,-.37f,.35f*j,.10f,1.15f,1);
  }
  if(sanke)for(int i=0;i<5;i++)coat.add(key,.24f-.150f*i,(i&1?-.75f:.75f),.040f,.30f,1);
 }
 const V white=rgb(0xfaf5ec),snow=rgb(0xe9e6e2),amber=rgb(0xe9a52a),shine=rgb(0xffd977);
 const V ink[]={mix(mix(rgb(0xf0561a),rgb(0xd42d14),rand1(key+5)),rgb(0xf58a3c),.55f*young),rgb(0x211f27)};
 auto plain=[&](const Spot &q){
  if(gold)return mix(mix(shine,amber,sm(-.3f,.75f,q.top)*sm(.52f,.34f,q.x)),rgb(0xfff0bd),.6f*sm(-.4f,-.95f,q.top))*(.95f+.09f*blot(q.x,q.y,q.z,.05f));
  // A little warm about the snout, cooler underneath.
  return mix(mix(snow,white,sm(-.9f,-.1f,q.top)),rgb(0xf6e2cb),.6f*sm(.56f,.66f,q.x));
 };
 f.skin([&](const Spot &q){
  if(!b.near){const int i=coat.at(q.x,angleOf(q.side,q.top));if(i>=0)return ink[i];}
  return plain(q);
 },b.near?b.close?20:34:42,b.near&&!b.close?20:b.near?16:24);
 if(b.near)coat.lay(b,ink);
 // ---- Head. It gulps at the surface, and breathes through a nearly shut mouth.
 const float gulp=encounter::drinking?.12f*b.eat:b.eat*(.5f+.5f*sin1(3.4f*T+own));
 const float gape=sat(.05f+.03f*b.idle.breath*live+.95f*gulp+.25f*foldBody);
 const V blush=gold?mix(shine,rgb(0xfff0d0),.4f):rgb(0xf3cfbb),skin=plain({1,.62f,0,0,0,0});
 koiMouth(f,{.665f,0,-.043f},.052f,gape,skin,blush);
 troutEye(f,.545f,.22f,.0265f*(1+.35f*young),gold?rgb(0xe8c15a):rgb(0xc9b07a),plain({1,.545f,0,0,1,.22f})*.93f,.62f,foldBody);
 for(int j=-1;j<=1;j+=2){
  troutGill(f,{.475f,.368f,-.90f,.72f,.055f,.0060f},j,b.idle.breath*live,plain,gold?rgb(0x9a6416):rgb(0xb79a90));
  if(!b.near)continue;
  // A short barbel on the upper lip and a longer one at the corner.
  FishFrame head(f,.62f);
  for(int i=0;i<2;i++){
   const float l=i?.098f:.055f,w=.012f*sin1(1.9f*T+own+i+j)*live-.03f*go;
   const V o=i?V{.640f,.054f,-.052f}:V{.660f,.038f,-.022f};V p[4];float r[4];
   for(int e=0;e<4;e++){
    const float u=e/3.f;
    p[e]=pos(o.x+l*(.55f*u-.35f*u*u)+w*u*u,j*(o.y+l*(.62f*u-.12f*u*u)),o.z-l*(i?.30f*u+.55f*u*u:.55f*u*u-.10f*u));
    r[e]=(i?.0078f:.0062f)*(1-.72f*u);
   }
   hose(p,r,4,[&](const Spot &q){return mix(blush,gold?amber:rgb(0xe3a78e),q.u);},b.close?5:4);
  }
 }
 if(b.close){
  Fans fans(6);
  for(int j=-1;j<=1;j+=2)troutMark(fans,f,.612f,.62f,j,.0085f,.0060f,rgb(0x4d3a38),rgb(0x8c7268),.004f);
 }
 // ---- Fins. The breast fins row slowly, one after the other.
 const V film=gold?rgb(0xffe08c):rgb(0xf4f1ea),clear=gold?rgb(0xf6c654):rgb(0xdfe3e4);
 auto web=[&](const Spot &q){return mix(film,clear,.8f*q.u);};
 // Showa have black at the root of the breast fins.
 auto rooted=[&](const Spot &q){return showa?mix(ink[1],web(q),sm(.20f,.62f,q.u+.10f*q.side)):web(q);};
 const float still=(1-.6f*go)*(1-.5f*calm)*live,tuck=mn(.8f,.40f*sm(.2f,1.f,go)+.35f*fast+.25f*calm);
 if(crowdLOD<2)for(int j=-1;j<=1;j+=2){
  const float w=T*1.9f+own+(j>0?0:2.2f);
  TroutFin q=breast;q.bow+=.12f*cos1(w)*still;
  troutFin(f,q,j,rooted,V{.045f*cos1(w),.012f*sin1(w),.060f*sin1(w)}*still,tuck);
  if(!b.far)troutFin(f,pelvic,j,web,V{0,.014f*sin1(w*.7f),.016f*cos1(w*.7f)}*still,.7f*tuck);
 }
 // A rider sits where the back fin begins, so there it moves behind and folds.
 TroutFin sail=dorsal;
 V *const at[]={&sail.front,&sail.back,&sail.tip,&sail.pull,&sail.end};
 if(a.mounted)for(V *p:at){p->x-=.13f;p->z-=.030f;}
 troutFin(f,sail,1,web,{0,0,0},mx(a.mounted?.6f:0,.5f*fast+.35f*calm+.6f*foldBody));
 troutFin(f,tail,1,web,{0,.022f*sin1(1.3f*T+own)*live,0});
 if(!b.far)troutFin(f,anal,1,web,{0,0,0},.3f*fast);
 bonds::band(f.place({.10f,0,0}),f.place({.28f,0,0}),.25f*b.k,b.k,.54f);
}
}
