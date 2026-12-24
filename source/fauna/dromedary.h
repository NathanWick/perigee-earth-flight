#pragma once
#include "lion.h"
#include "giraffe.h"
// Dromedary. One rounded hump of curly wool over a tucked waist, a long neck
// that dips before it rises, a small level head with heavy lids and a loose
// split lip, thin legs with thick knees on broad two-toed pads. Bulls have the
// larger hump and a shaggy throat, calves are leggy with a small soft hump.
namespace beasts {
// Where the coat is long: on the hump, and under the neck.
float dromedaryWool(const Spot &s,float top){
 const float hump=edge(top-.33f,top-.17f,s.z-.06f*(ab(s.x+.02f)>.2f))*edge(.34f,.20f,s.x)*edge(-.40f,-.22f,s.x);
 return mx(hump,edge(.40f,.60f,s.x)*edge(.05f,-.60f,s.top));
}
// The trunk's rings, with the hump drawn in to a ridge and its wool uneven.
struct DromedaryHide {
 const Dye &coat;float top;bool curly;
 static void sew(const void *own,bool a,bool b,bool c,bool d){
  const DromedaryHide &h=*(const DromedaryHide*)own;
  for(int r=0;r<sleeve.n;r++)for(int i=0;i<=sleeve.sides;i++){
   const Spot &s=sleeve.at[r][i];V &p=sleeve.p[r][i];
   if(s.x<.40f)p=p-axisY*(s.y*.34f*sm(h.top-.30f,h.top-.03f,s.z));
   if(h.curly){
    const float w=dromedaryWool(s,h.top);
    if(w>0)p=p+(axisZ*s.top+axisY*s.side)*(w*.030f*(blot(s.x,s.y,s.z,.055f)-.5f));
   }
  }
  stitch(h.coat,a,b,c,d);
 }
};
// A wide soft pad with two toes, and a small nail on each.
void dromedaryPad(const Beast &b,const Leg &l,V fur,V sole,V nail){
 const float r=l.r[4]*1.62f;
 if(b.far){oval(pos(.25f*r,0,.4f*r),{1.35f*r,1.05f*r,.45f*r},fur,4);return;}
 for(int j=-1;j<=1;j+=2){
  const V o=origin;origin=pos(0,j*.40f*r,0);
  const V x=axisX,y=axisY;axisX=x*.985f+y*(j*.17f);axisY=y*.985f-x*(j*.17f);
  const Station s[]={{-1.02f*r,.42f*r,.36f*r,.34f*r,.40f*r},{-.55f*r,.46f*r,.60f*r,.78f*r,.46f*r},{.10f*r,.42f*r,.66f*r,.84f*r,.42f*r},{.85f*r,.32f*r,.60f*r,.42f*r,.32f*r},{1.45f*r,.24f*r,.40f*r,.22f*r,.23f*r}};
  shell(b,s,5,[&](const Spot &q){return mix(mix(sole,fur,edge(-.75f,-.15f,q.top)),nail,edge(1.25f*r,1.42f*r,q.x));},5,7,.3f);
  origin=o;axisX=x;axisY=y;
 }
}
// The curly fleece of the hump: a finer skin over the one just drawn, that
// rises in small rolls, darker in the hollows, and sinks in at its border.
void dromedaryFleece(const Beast &b,V wool,Dye coat){
 const int R=b.close?18:9,C=b.close?16:8,S=sleeve.sides;const float N=sleeve.n-1;
 static V p[21][19];static V tone[21][19];
 for(int r=0;r<=R;r++)for(int c=0;c<=C;c++){
  const float u=2.f*r/R-1,v=2.f*c/C-1,round=root(1-.55f*v*v);
  const float row=N*(.325f+.150f*u*round),col=S*(.25f+.185f*v*root(1-.50f*u*u));
  const int i=int(row),j=int(col);const float f=row-i,g=col-j;
  auto at=[&](auto &m){return mix(mix(m[i][j],m[i][j+1],g),mix(m[i+1][j],m[i+1][j+1],g),f);};
  const Spot &s=sleeve.at[i][j],&e=sleeve.at[i+1][j+1];
  const float x=mix(s.x,e.x,f),y=mix(s.y,e.y,g),z=mix(s.z,e.z,g),roll=1-ab(2*blot(x,y,z,.050f)-1)*1.7f;
  const float rim=sm(1,.50f,mx(ab(u),ab(v)));
  const V q=at(sleeve.p),o=q-trunk(b,x,1.0f);
  p[r][c]=q+norm(o)*(b.k*(-.012f*(1-rim)+rim*(.012f+.030f*roll)));Spot here=s;here.x=x;here.y=y;here.z=z;here.top=mix(s.top,e.top,g);
  // The border takes the colour of the coat around it.
  tone[r][c]=mix(coat(here),wool*(.84f+.34f*roll),sm(.05f,.75f,rim));
 }
 Corner last[19],now[19];
 for(int r=0;r<=R;r++){
  for(int c=0;c<=C;c++){
   const V n=norm(cross(p[r][c<C?c+1:c]-p[r][c?c-1:c],p[r<R?r+1:r][c]-p[r?r-1:r][c]));
   now[c]=bead(p[r][c],sheen(n,tone[r][c]),n);
   if(r&&c){soft(last[c-1],last[c],now[c-1]);soft(last[c],now[c],now[c-1]);}
  }
  for(int c=0;c<=C;c++)last[c]=now[c];
 }
}
void draw19(const Call &a){
 const bool calf=a.self.young(),bull=a.self.male()&&a.self.grown>.6f;const float top=bull?1.46f:calf?1.36f:1.43f;
 Station body[]={
  // x, z, half width, up, down
  {-.585f,1.070f,.055f,.055f,.095f},{-.525f,1.080f,.110f,.095f,.165f},{-.38f,1.065f,.150f,.148f,.200f},{-.255f,1.055f,.164f,.205f,.180f},
  {-.16f,1.045f,.174f,.348f,.185f},{-.02f,1.030f,.190f,top-1.030f,.220f},{.12f,1.015f,.190f,.378f,.270f},{.24f,1.005f,.180f,.245f,.300f},{.42f,1.000f,.128f,.180f,.250f},
  // neck
  {.560f,.975f,.092f,.135f,.150f},{.700f,.995f,.071f,.098f,.112f},{.825f,1.110f,.061f,.080f,.088f},{.895f,1.295f,.056f,.069f,.074f},{.935f,1.480f,.054f,.060f,.066f}};
 if(bull)for(int i=7;i<13;i++){body[i].w*=1.10f;body[i].down*=1.08f;}
 if(calf){
  for(int i=0;i<9;i++){body[i].x*=.87f;body[i].w*=.88f;body[i].down*=.84f;}
  body[4].up=.285f;body[6].up=.300f;
  for(int i=9;i<14;i++){body[i].x=body[8].x+(body[i].x-.42f)*.80f;body[i].z=1+(body[i].z-1)*.84f;}
 }
 Plan plan={body,9,14,
  // joint x, y, z, three bones, lean, half widths, depth
  {-.375f,.098f,1.06f,.375f,.435f,.355f,.14f,{.100f,.050f,.036f,.0205f,.0310f},1.65f},
  {.255f,.108f,.98f,.300f,.400f,.350f,.0f,{.092f,.048f,.037f,.0215f,.0325f},1.60f},
  Way::Pace,.24f,.16f,.375f,1.25f,.30f};
 if(calf){plan.hind.x*=.87f;plan.fore.x*=.87f;plan.hind.r[0]*=.84f;plan.fore.r[0]*=.84f;plan.headLength=.33f;}
 if(!foldBody&&resting>0){
  // Folded, the bones slope away under the body, so they show shorter.
  Leg &h=plan.hind,&f=plan.fore;const float r=resting;
  h.upper-=.06f*r;h.middle-=.08f*r;h.cannon-=.08f*r;h.sprawl=-.34f*r;h.deep-=.2f*r;
  f.upper-=.07f*r;f.middle-=.08f*r;f.cannon-=.07f*r;f.sprawl=-.34f*r;
 }
 Beast b=begin(19,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 const Move &m=b.move;const U who=encounter::identity(a.id);const float k=b.k;
 {
  // The low neck swings like a pendulum with each pace.
  const float swing=(.055f*m.wave(2,.10f)*(1-m.gallop)+.13f*m.wave(1,.02f)*m.gallop+.10f*m.gallop)*b.ride,c=cos1(swing),s=sin1(swing);
  for(int i=9;i<14;i++){
   const float x=body[i].x-body[8].x,z=body[i].z-body[8].z,f=mix(.4f,1,(i-9)/4.f),cf=mix(1,c,f),sf=s*f;
   body[i].x=body[8].x+x*cf+z*sf;body[i].z=body[8].z+z*cf-x*sf;
  }
 }
 const float tone=.92f+.15f*rand1(who^0x6du);
 const V sand=rgb(calf?0xcfae80:bull?0xbd9160:0xc99f6c)*tone,wool=rgb(calf?0xb38a5a:bull?0x74502f:0x8b633c)*tone,pale=rgb(0xe3caa0)*tone,dusk=rgb(0x8f6b49)*tone,black=rgb(0x2b201b);
 auto low=[](float z){return edge(1.02f,.82f,z);};
 auto coat=[&](const Spot &s){
  const float n=blot(s.x,s.y,s.z,.10f);
  V c=mix(sand,pale,.60f*edge(.94f,.78f,s.z)*edge(.42f,.32f,s.x));
  // Darker over the shoulder, along the crest and wherever the wool is long.
  c=mix(c,wool,.50f*edge(.30f,.08f,ab(s.x-.30f))*edge(-.05f,.55f,s.top)*(.6f+.6f*n));
  c=mix(c,wool,.35f*edge(.6f,1,s.top));
  c=mix(c,wool*(.80f+.40f*blot(s.x,s.y,s.z,.045f)),.92f*dromedaryWool(s,top));
  // Lighter low on the side, which evens out the shade over thigh and elbow.
  return c*(.94f+.12f*n)*(1+.17f*low(s.z)*edge(.45f,.35f,s.x));
 };
 {
  // Too few rings would cut the hump down.
  const bool near=b.near,far=b.far;if(!crowdLOD){b.near=!far;b.far=false;}
  const Dye dye(coat);const DromedaryHide own={dye,top,near};
  hide(b,a.x,a.y,a.heading,a.id,Dye(&own,DromedaryHide::sew));
  b.near=near;b.far=far;
 }
 // Shaggy hair under the neck, set on the skin just drawn.
 if(b.near){
  dromedaryFleece(b,wool,coat);
  // Which places carry one is counted in rings, so it never changes as it moves.
  const int S=sleeve.sides,n=sleeve.n;
  if(!calf)for(int r=int(.60f*n);r<n-1;r++)for(int i=0;i<S;i++){
   const float f=float(r)/(n-1),rise=sin1(TAU*i/S),e=rand1(hash(U(r*41+i)*2654435u+7))-.5f;
   if(((r+i)&1)||rise>-.45f)continue;
   const V p=sleeve.p[r][i],along=norm(sleeve.p[r+1][i]-sleeve.p[r-1][i]),out=norm(cross(along,sleeve.p[r][(i+1)%S]-sleeve.p[r][(i+S-1)%S])*-1.f);
   // Hair lies on the skin and falls along it.
   V fall=norm(axisZ)*-1.f-norm(axisX)*.45f;fall=norm(fall-out*(dot(fall,out)-.10f));
   const V hair=wool*(.96f+.16f*e);
   lionTuft(p-out*(.014f*k),fall+out*.45f,fall,out,(bull?.150f:.105f)*(1-.4f*sm(.85f,1,f)),.027f,hair,hair*1.05f,k,origin.z,b.close?3:2,.4f*e);
  }
 }
 plan.fore.upper-=.55f*b.dip;plan.fore.middle-=.25f*b.dip;
 int last=-1;
 // Three rings to a bone are enough.
 Beast lean=b;lean.near=b.close;lean.close=false;if(b.close)lean.legSides=7;
 legs(lean,coat,[&](const Spot &s,int i,int j){
  // Thick joints between thin bones: the rings are shaped once, before they
  // are drawn.
  const int part=(i+1)*4+(j+1)*2+(sleeve.at[0][0].u>.3f);
  if(part!=last){
   last=part;
   for(int r=0;r<sleeve.n;r++){
    const float u=sleeve.at[r][0].u,g=1+.26f*edge(.10f,.0f,ab(u-.655f))-.20f*edge(.12f,.0f,ab(u-.52f));V c={};
    for(int e=0;e<sleeve.sides;e++)c=c+sleeve.p[r][e]*(1.f/sleeve.sides);
    if(u>.4f)for(int e=0;e<=sleeve.sides;e++)sleeve.p[r][e]=c+(sleeve.p[r][e]-c)*g;
   }
  }
  V c=mix(sand,pale,.45f*edge(.45f,.80f,s.u));
  // Bare worn skin on the front of the knee.
  return mix(c,dusk,.75f*edge(.075f,.03f,ab(s.u-(i>0?.66f:.34f)))*edge(.35f,.85f,s.top));
 },[&](int,int,const Leg &l){dromedaryPad(b,l,mix(sand,pale,.15f)*.95f,dusk*.8f,black*1.5f);});
 // The horny pad it rests its chest on.
 if(b.near)oval(trunk(b,body[7].x,body[7].z-body[7].down+.008f),{.075f,.055f,.035f},dusk*.85f,7);
 {
  Tail t={calf?.24f:.33f,-1.0f,-.45f,.027f,.011f,.8f,.20f,2.1f};
  t.rise+=1.2f*m.gallop;
  Beast thin=b;thin.close=false;const V end=tail(thin,t,[&](const Spot &s){return mix(sand,wool,edge(.4f,.9f,s.u));});
  const int n=b.close?4:b.near?3:1;const V down=axisZ*(b.rest>0||foldBody>0?-.4f:-1.f)-axisX*(.12f+.8f*m.gallop+.7f*b.rest);
  for(int i=0;i<n;i++){
   const float w=TAU*i/n,g=n>1?.22f:0;const V o=axisX*(g*cos1(w))+axisY*(g*sin1(w));
   lock(end-norm(down)*(.05f*k),down+o,down-o*.3f,.17f-.02f*(i&1),n>1?.017f:.028f,mix(wool,black,.65f),3);
  }
 }
 {
  Head head(b);
  Station skull[]={{-.082f,-.040f,.026f,.030f,.036f},{-.048f,-.016f,.057f,.057f,.070f},{.000f,.002f,.074f,.066f,.086f},{.060f,.014f,.077f,.068f,.088f},{.120f,.004f,.060f,.052f,.074f},{.185f,-.008f,.050f,.049f,.060f},{.250f,-.014f,.051f,.052f,.055f},{.305f,-.028f,.049f,.046f,.049f},{.345f,-.050f,.030f,.030f,.030f}};
  if(calf)for(Station &s:skull){if(s.x>.05f)s.x=.05f+(s.x-.05f)*.82f;else{s.up*=1.10f;s.w*=1.05f;}}
  const float lip=skull[8].x;
  auto face=[&](const Spot &s){
   V c=mix(sand,wool,.55f*edge(.35f,.9f,s.top)*edge(.06f,-.05f,s.x));
   c=mix(c,wool,(bull?.7f:.4f)*edge(.02f,-.07f,s.x)*edge(.2f,-.6f,s.top));
   c=mix(c,pale,.6f*edge(.0f,-.7f,s.top)*edge(.02f,.10f,s.x));
   c=mix(c,dusk,.35f*edge(.10f,.20f,s.x)*edge(.4f,.95f,s.top));
   return mix(c,mix(pale,dusk,.25f),.7f*edge(lip-.10f,lip-.03f,s.x));
  };
  shell(b,skull,9,face,14,12);
  {
   // The lower lip hangs loose.
   const float chew=.006f*b.eat*sin1(5.1f*T+TAU*b.idle.seed);
   const Station jaw[]={{lip-.155f,-.044f,.034f,.020f,.024f},{lip-.090f,-.064f+chew,.038f,.020f,.024f},{lip-.045f,-.080f+chew,.033f,.020f,.021f},{lip-.020f,-.088f+chew,.019f,.013f,.014f}};
   shell(b,jaw,4,[&](const Spot &s){return mix(pale,dusk,.55f*edge(.1f,.8f,s.top)+.15f);},5,7);
  }
  if(b.near){
   for(int j=-1;j<=1;j+=2){
    // The two halves of the upper lip.
    oval(pos(lip-.022f,j*.018f,-.060f),{.030f,.021f,.024f},mix(pale,dusk,.18f),b.close?7:5);
   }
   rod(pos(lip-.008f,0,-.026f),pos(lip+.004f,0,-.074f),k*.0045f,k*.003f,dusk*.6f,4);
   // Slits that shut against the sand.
   line(b,{lip-.016f,.025f,-.008f},{lip-.052f,.037f,.008f},.0046f,black);
   line(b,{lip-.020f,.036f,-.074f},{lip-.075f,.0475f,-.056f},.0034f,dusk*.5f);line(b,{lip-.075f,.0475f,-.056f},{lip-.145f,.0465f,-.044f},.0032f,dusk*.6f);
  }
  Beast calm=b;calm.idle.blink*=.74f;
  const float ey=calf?.064f:.062f,er=calf?.033f:.030f;
  almond(calm,{.072f,ey,.026f},er,rgb(0x4a2c1a),mix(sand,wool,.25f),.32f,.55f,.05f);
  giraffeLashes(calm,.072f,ey,.026f,er,.32f);
  ear(b,{-.050f,.046f,.034f},{-.090f,.096f,.092f},calf?.028f:.024f,mix(sand,wool,.5f),rgb(0xb98f6c),1,.45f,.55f);
  // A mop of curls between the ears.
  if(b.near)for(int i=0;i<(b.close?10:6);i++){
   const float e=rand1(U(i)*77u+3)-.5f,x=-.085f+.10f*rand1(U(i)*31u+9),y=.085f*e;
   lionTuft(pos(x,y,.040f+.012f*(x>-.05f)),axisZ+axisY*(1.2f*e)-axisX*.3f,axisY*(1.5f*e)-axisX*.6f-axisZ*.35f,axisZ,.055f,.020f,wool,wool*1.15f,k,-1e9f,3,e);
  }
 }
 sexed(b,-.36f,.87f,.5f,mix(sand,dusk,.3f));
}
}
