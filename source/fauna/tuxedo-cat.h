#pragma once
// Tuxedo cat. Slim and long-legged, glossy black with a white muzzle, bib,
// belly and socks. Paws, ears, eyes and the way the tail moves come from the
// tabby. Its own helpers are named tuxedo…, for other slim cats.
#include "tabby-cat.h"
namespace beasts {
// A coat of two colours with a clean line between them. where(s).x is above 0
// on the pale side. Each face the line crosses is cut in two along it.
struct TuxedoSkin {
 const Beast *b;Dye where,dark,pale;bool body;
 operator Dye()const{return {this,sew};}
 static void sew(const void*,bool,bool,bool,bool);
};
// Muscle and bone under a slim trunk: the round thigh, and the shoulder blade
// that stands up over the leg carrying the weight.
ONE_COPY void tuxedoMuscle(const Beast &b){
 const Move &m=b.move;const Leg &h=b.plan.hind,&f=b.plan.fore;
 for(int r=0;r<sleeve.n;r++)for(int i=0;i<=sleeve.sides;i++){
  const Spot &s=sleeve.at[r][i];V &p=sleeve.p[r][i];const float j=s.side>0?1.f:-1.f,out=edge(.35f,.9f,ab(s.side));
  const float thigh=edge(.15f,.0f,ab(s.x-h.x-.01f))*edge(-.9f,-.3f,s.top),arm=edge(.12f,.0f,ab(s.x-f.x))*edge(-.8f,-.2f,s.top);
  const float blade=edge(.13f,.0f,ab(s.x-f.x))*edge(.35f,.75f,s.top)*edge(.10f,.45f,ab(s.side));
  p=p+axisY*(j*out*(.016f*thigh+.010f*arm))+axisZ*(blade*(.006f+.022f*m.wave(1,mix(-.32f,-.48f,m.trot)+(j>0?0:.5f))*(1-m.gallop)));
 }
}
void TuxedoSkin::sew(const void *own,bool capA,bool capB,bool,bool){
 const TuxedoSkin &q=*(const TuxedoSkin*)own;
 if(q.body)tuxedoMuscle(*q.b);
 if(crowdLOD){
  stitch([&](const Spot &s){return mix(q.dark(s),q.pale(s),edge(.10f,.35f,q.where(s).x*(q.body?1:12)));},capA,capB);return;
 }
 const int N=sleeve.n,S=sleeve.sides;if(N<2)return;
 struct Knot {V p,n;Spot s;float v;};static Knot row[2][sidesMost];
 auto shown=[&](const Knot &k,bool pale){return bead(k.p,sheen(k.n,pale?q.pale(k.s):q.dark(k.s)),k.n);};
 auto face=[&](const Knot &a,const Knot &b,const Knot &c){
  const Knot *k[3]={&a,&b,&c};const int up=(a.v>0)+(b.v>0)+(c.v>0);
  if(up==0||up==3){soft(shown(a,up),shown(b,up),shown(c,up));return;}
  // One corner is alone on its side of the line.
  int o=0;while((k[o]->v>0)!=(up==1))o++;
  const Knot &x=*k[o],&y=*k[(o+1)%3],&z=*k[(o+2)%3];const bool lone=up==1;
  auto cut=[&](const Knot &e){
   const float t=x.v/(x.v-e.v);const Spot &f=x.s,&g=e.s;
   return Knot{mix(x.p,e.p,t),norm(mix(x.n,e.n,t)),{mix(f.u,g.u,t),mix(f.x,g.x,t),mix(f.y,g.y,t),mix(f.z,g.z,t),mix(f.side,g.side,t),mix(f.top,g.top,t)},0};
  };
  const Knot m=cut(y),n=cut(z);
  soft(shown(x,lone),shown(m,lone),shown(n,lone));
  soft(shown(m,!lone),shown(y,!lone),shown(z,!lone));soft(shown(m,!lone),shown(z,!lone),shown(n,!lone));
 };
 for(int r=0;r<N;r++){
  Knot *now=row[r&1],*old=row[!(r&1)];
  for(int i=0;i<=S;i++){
   const V round=sleeve.p[r][(i+1)%S]-sleeve.p[r][(i+S-1)%S],along=sleeve.p[int(mn(N-1,r+1))][i]-sleeve.p[int(mx(0,r-1))][i];
   now[i]={sleeve.p[r][i],norm(cross(along,round)*-1.f),sleeve.at[r][i],q.where(sleeve.at[r][i%S]).x};
  }
  if(r)for(int i=0;i<S;i++){face(old[i],old[i+1],now[i]);face(old[i+1],now[i+1],now[i]);}
  if((!r&&capA)||(r==N-1&&capB)){
   V c={},d={};for(int i=0;i<S;i++){c=c+now[i].p*(1.f/S);d=d+sleeve.p[r?r-1:1][i]*(1.f/S);}
   const V e=now[0].p-c;d=norm(c-d);Knot tip=now[0];
   tip.p=c+d*(.3f*root(dot(e,e)));tip.n=d;tip.s.side=tip.s.top=0;tip.v=q.where(tip.s).x;
   for(int i=0;i<S;i++)r?face(now[i],now[i+1],tip):face(tip,now[i+1],now[i]);
  }
 }
}
void draw105(const Call &a){
 const bool kitten=a.self.young(),tom=a.self.male()&&!kitten;
 // Ahead, height, half width, and how far it reaches above and below.
 Station body[]={
  {-.470f,.565f,.024f,.028f,.034f},{-.450f,.564f,.052f,.055f,.075f},{-.405f,.558f,.080f,.088f,.118f},{-.300f,.548f,.100f,.106f,.152f},{-.160f,.535f,.095f,.109f,.118f},
  {.010f,.521f,.100f,.117f,.130f},{.170f,.516f,.105f,.131f,.160f},{.270f,.531f,.098f,.126f,.153f},
  {.342f,.580f,.083f,.106f,.124f},{.394f,.645f,.074f,.086f,.100f},{.428f,.703f,.070f,.074f,.082f}};
 Plan plan={body,8,11,
  {-.295f,.044f,.560f,.216f,.236f,.152f,.42f,{.066f,.044f,.025f,.022f,.0265f},1.34f},
  {.215f,.046f,.525f,.200f,.210f,.120f,.0f,{.048f,.035f,.026f,.0245f,.0280f},1.25f},
  Way::Paw,1.f,.05f,.17f,.95f,.05f};
 if(kitten){
  // Short in the back, round in the belly, thick in the leg.
  for(Station &s:body){s.x*=.80f;s.w*=1.16f;s.down*=1.10f;s.z-=.012f;}
  Leg *both[]={&plan.hind,&plan.fore};
  for(Leg *l:both){l->x*=.80f;l->y*=1.12f;l->z-=.012f;for(float &r:l->r)r*=1.14f;}
 }else if(!tom)for(Station &s:body)s.w*=.94f;
 // Resting it is a loaf: the forepaws draw in under the chest.
 {
  const float in=1-.55f*resting;
  plan.fore.upper*=1-.22f*resting;plan.fore.middle*=in;plan.fore.cannon*=in;plan.fore.x-=.035f*resting;
  plan.hind.middle*=1-.20f*resting;plan.hind.cannon*=1-.25f*resting;plan.hind.y-=.012f*resting;
 }
 Beast b=begin(105,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 const Move &m=b.move;const float still=1-m.go,seed=b.idle.seed;
 // Walking it goes low, hips lowest, with its head level.
 const float prowl=foldBody>0?0:m.go*(1-m.trot);
 b.drop+=.030f*prowl;b.pitch+=.030f*prowl;
 // Now and then a resting cat washes its shoulder with short licks.
 const float wash=foldBody>0?0:b.rest*sm(.35f,.85f,sin1(T*.31f+TAU*seed)),turned=headTurn;
 for(int i=8;i<11;i++){const float f=(i-7)/3.f;body[i].z-=(.070f*prowl+.075f*wash)*f;body[i].x+=(.030f*prowl+.010f*wash)*f;}
 plan.headDown+=wash*(.95f+.13f*sin1(T*6.3f));
 headTurn=mix(headTurn,seed>.5f?.25f:-.25f,wash);
 // The slow blink of a cat at ease.
 float slow=T*.105f+seed*5;slow-=fl(slow);
 b.idle.blink=mn(b.idle.blink,1-.92f*still*sm(.0f,.06f,slow)*sm(.19f,.11f,slow));
 b.idle.blink*=1-.5f*wash;
 b.legSides=b.close?8:b.legSides;
 const V black=rgb(0x17171b),gloss=rgb(0x434955),white=rgb(0xfffaee),grey=rgb(0x2b2b31);
 // Light runs along the back in broken bands, as on short sleek fur.
 auto coat=[&](const Spot &s){
  const float band=edge(.20f,.62f,s.top)*edge(1.02f,.80f,s.top);
  return mix(black,gloss,band*(.50f+.28f*sin1(s.x*17+1.4f)));
 };
 auto milk=[&](const Spot &s){return white*(.93f+.07f*edge(-1.f,-.4f,s.top));};
 // A strip under the belly widens into the bib and narrows up the throat.
 auto bib=[&](const Spot &s){
  // Laid out by its share of the length, which no pose changes.
  const float x=.98f*s.u-.47f;
  const float line=mix(mix(-.80f,-.22f,edge(.16f,.33f,x)),-.52f,edge(.34f,.42f,x))-.9f*edge(-.30f,-.40f,x);
  return V{line+.07f*sin1(x*37+3*s.side)+.05f*sin1(x*19-5*s.side)-s.top,0,0};
 };
 hide(b,a.x,a.y,a.heading,a.id,TuxedoSkin{&b,bib,coat,milk,true});
 headTurn=turned;
 // Mittens in front, stockings to the hock behind.
 legs(b,coat,[&](const Spot &s,int i,int){
  const float sock=i>0?.845f:.725f;
  return mix(mix(black,gloss,.45f*edge(.0f,.8f,s.top)*edge(.75f,.2f,s.u)),white,edge(sock-.012f,sock+.012f,s.u));
 },[&](int,int,const Leg &l){tabbycatPaw(b,l,white,1.02f);});
 // Down in a walk, straight up in a trot, and up when it stops to look.
 const float up=mix(.12f+.75f*still*(1-.8f*b.eat),1.f,sm(.02f,.35f,m.trot));
 const bool near=b.near;b.near=!crowdLOD; // Few points would put a kink in it.
 tabbycatTail(b,kitten?.50f:.80f,.029f,kitten?.023f:.0235f,up,coat);b.near=near;
 {
  Head head(b);const float w=tom?1.04f:.98f,size=kitten?1.17f:tom?1.03f:.99f,whole=b.k;
  axisX=axisX*size;axisY=axisY*size;axisZ=axisZ*size;b.k*=size;
  const Station skull[]={{-.100f,.004f,.052f,.056f,.058f},{-.068f,.014f,.094f*w,.088f,.090f},{-.012f,.020f,.122f*w,.106f,.108f},{.042f,.015f,.128f*w,.103f,.110f},
   {.084f,.003f,.113f*w,.087f,.100f},{.111f,-.014f,.086f*w,.063f,.084f},{.131f,-.031f,.064f,.044f,.064f},{.149f,-.040f,.049f,.034f,.048f},{.160f,-.043f,.030f,.022f,.032f}};
  // White muzzle and chin, running up between the eyes to a point.
  auto mask=[&](const Spot &s){
   const float wide=.0065f*edge(.085f,.045f,s.z)-.004f+.80f*mx(0,.006f-s.z)+1.3f*mx(0,-.052f-s.z);
   return V{mn(wide-ab(s.y),s.x-.062f+4*mx(0,-.050f-s.z)),0,0};
  };
  auto fur=[&](const Spot &s){return mix(black,gloss,.55f*edge(.25f,.75f,s.top)*edge(.10f,.02f,s.x)+.30f*edge(.5f,1.f,ab(s.side))*edge(-.5f,.1f,s.top));};
  shell(b,skull,9,TuxedoSkin{&b,mask,fur,milk,false},13,22);
  if(b.near){
   for(int j=-1;j<=1;j+=2)oval(pos(.145f,j*.023f,-.055f),{.029f,.030f,.024f},white,6);
   oval(pos(.135f,0,-.082f),{.025f,.025f,.017f},white*.97f,5);
   if(b.close){
    const V lip=rgb(0x4d3a3c);
    line(b,{.173f,.0005f,-.040f},{.175f,.001f,-.058f},.0016f,lip);
    line(b,{.175f,.001f,-.058f},{.171f,.018f,-.066f},.0018f,lip);
    line(b,{.171f,.018f,-.066f},{.156f,.037f,-.064f},.0016f,lip);
   }
  }
  const V iris=mix(grey,kitten?rgb(0x7fb4cc):rgb(0x9fd05a),sm(.10f,.38f,b.idle.blink));
  if(b.far)for(int j=-1;j<=1;j+=2)oval(pos(.112f,j*.054f,.021f),{.016f,.020f,.018f},iris*.8f,4);
  else tabbycatEyes(b,{.120f,.054f,.021f},{.86f,.24f,.42f},kitten?.040f:.037f,iris,grey,kitten?.46f:.30f);
  nose(b,.166f,-.030f,.0150f,.0110f,rgb(0xdc8f8b),.5f);
  whiskers(b,.158f,.041f,-.053f,.15f,rgb(0xfffdf8));
  whiskers(b,.098f,.050f,.070f,.07f,rgb(0xe8e8ea),2);
  tabbycatEar(b,{-.008f,.068f,.060f},{-.012f,.101f,.200f},.055f,rgb(0x222227),rgb(0xb57f7c),rgb(0x6a6063));
  b.k=whole;
 }
 sexed(b,-.392f*(kitten?.8f:1),.470f,.45f,black);
}
}
