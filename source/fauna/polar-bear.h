#pragma once
#include "brown-bear.h"
// Polar bear. A long body that is highest at the rump, a long neck, a small
// flat head with a straight profile, tiny ears and very wide furry paws.
namespace beasts {
// Dense fur in one soft layer, on the skin that was drawn last. A tuft has the
// light and colour of the skin at its root, so a white coat shows it only by a
// little shade at the tip. The numbers mean the same as in brownBearFur.
template<class Paint> void polarBearFur(const Beast &b,int from,int to,int flow,float len,float wide,float lift,float sag,Paint paint,bool thick=false){
 const int S=sleeve.sides,N=sleeve.n;const float k=b.k;
 for(int r=int(mx(from,1));r<=to&&r<N-1;r++)for(int o=0;o<S*(thick?2:1);o++){
  const int i=thick?o/2:o,h=(i+S-1)%S;const bool half=thick?(o+r)&1:r&1;
  const Spot &s=sleeve.at[r][half?i+1:i];
  const V col=paint(s);if(col.x<0)continue;
  const V p=half?mix(sleeve.p[r][i],sleeve.p[r][i+1],.5f):sleeve.p[r][i];
  const V back=half?mix(sleeve.p[r+flow][i],sleeve.p[r+flow][i+1],.5f):sleeve.p[r+flow][i];
  const V round=sleeve.p[r][i+1]-(half?sleeve.p[r][i]:sleeve.p[r][h]);
  const V out=norm(cross(sleeve.p[r+1][i]-sleeve.p[r-1][i],round)*-1.f),along=norm(back-p);
  const float vary=rand1(U(r*131+o*17+7)),l=len*(.70f+.60f*vary)*k,w=wide*k*(.8f+.4f*vary);
  V d=norm(along-axisZ*(sag/k)+cross(along,out)*(.5f*(vary-.5f)));
  d=norm(d-out*dot(d,out)+out*lift);
  const V side=norm(cross(d,out)),root0=p-out*(.004f*k)-d*(.25f*l);
  soft(bead(root0-side*w,sheen(out,col)),bead(root0+side*w,sheen(out,col)),bead(p+d*(.75f*l),sheen(norm(out+d*.10f),col*(.92f+.10f*vary))));
 }
}
// A broad sole under dense fur. Only the ends of the toes and short dark
// claws come out of it. The feet turn in a little.
void polarBearPaw(const Beast &b,const Leg &l,bool hind,int side,V fur,V claw){
 const V X=axisX,Y=axisY;const float in=-.16f*side;
 axisX=X*cos1(in)+Y*sin1(in);axisY=Y*cos1(in)-X*sin1(in);
 const float r=l.r[4],heel=hind?-1.50f*r:-1.05f*r,ball=hind?1.30f*r:1.15f*r;
 const Station s[]={{heel,.48f*r,.60f*r,.48f*r,.48f*r},{heel*.45f,.66f*r,1.02f*r,.84f*r,.66f*r},{.35f*r,.64f*r,1.20f*r,.80f*r,.64f*r},{ball,.46f*r,1.26f*r,.52f*r,.46f*r},{ball+.38f*r,.36f*r,1.02f*r,.28f*r,.34f*r}};
 auto coat=[&](const Spot &q){return fur*mix(.74f,1,sm(-.8f,.2f,q.top));};
 shell(b,s,5,coat,b.near?6:8,b.close?11:b.near?9:12);
 if(b.near){
  if(b.close)polarBearFur(b,1,2,1,.055f,.024f,.14f,.30f,[&](const Spot &q){return q.top<-.4f?V{-1,0,0}:coat(q);});
  for(int j=0;j<5;j++){
   const float o=j-2.f,v=o*.46f*r,u=ball+(.34f-.075f*o*o)*r;
   oval(pos(u,v,.34f*r),{.46f*r,.29f*r,.36f*r},fur*(j&1?.93f:.97f),b.close?6:5);
   rod(pos(u+.30f*r,v,.38f*r),pos(u+.60f*r,v*1.04f,.10f*r),b.k*.095f*r,0,claw,3);
  }
 }
 axisX=X;axisY=Y;
}
void draw114(const Call &a){
 const bool cub=a.self.young(),boar=a.self.male()&&!cub;
 // How far it floats. The water carries a wild one with its feet .56 of its
 // scale below the surface, so in anything shallower it wades.
 float swim=a.swimming?1:!bonds::active&&!a.mounted&&foldBody<=0?sm(.57f,.80f,waterDepth(a.x+modelTail.x,a.y+modelTail.y)/a.k):0;
 Station body[]={
  {-.735f,.700f,.090f,.080f,.140f},{-.655f,.710f,.182f,.165f,.225f},{-.47f,.700f,.244f,.250f,.265f},{-.16f,.672f,.262f,.252f,.275f},
  {.12f,.668f,.252f,.248f,.272f},{.31f,.680f,.226f,.240f,.262f},{.45f,.700f,.184f,.205f,.232f},
  {.60f,.752f,.142f,.150f,.180f},{.74f,.803f,.114f,.116f,.140f},{.85f,.835f,.100f,.096f,.116f}};
 Station small[]={
  {-.55f,.715f,.090f,.085f,.135f},{-.48f,.710f,.172f,.170f,.200f},{-.33f,.695f,.224f,.225f,.240f},{-.10f,.680f,.236f,.232f,.245f},
  {.10f,.680f,.224f,.228f,.240f},{.24f,.692f,.202f,.222f,.230f},{.35f,.715f,.172f,.192f,.206f},
  {.45f,.768f,.146f,.152f,.170f},{.54f,.822f,.128f,.124f,.144f},{.61f,.860f,.116f,.104f,.124f}};
 // A female is slimmer, most of all in the neck and shoulders.
 if(!boar)for(Station &s:body){const float f=sm(-.2f,.6f,s.x);s.w*=.94f-.08f*f;s.up*=.985f-.05f*f;s.down*=.96f-.08f*f;}
 Station *skin=cub?small:body;
 // In the water it holds its head up.
 for(int i=7;i<10;i++)skin[i].z+=swim*.048f*(i-6);
 const float slim=boar?1:.92f;
 Leg hind{-.46f,.122f,.74f,.390f,.275f,.110f,.10f,{.158f*slim,.108f*slim,.078f*slim,.074f*slim,.085f*slim},1.55f,.012f};
 Leg fore{.29f,.116f,.74f,.365f,.295f,.110f,.0f,{.145f*slim,.108f*slim,.086f*slim,.081f*slim,.090f*slim},1.45f,.014f};
 if(cub){
  hind={-.33f,.110f,.72f,.375f,.270f,.110f,.10f,{.136f,.098f,.074f,.072f,.082f},1.5f};
  fore={.22f,.106f,.72f,.350f,.290f,.110f,.0f,{.126f,.096f,.078f,.076f,.084f},1.4f};
 }
 const Plan plan{skin,7,10,hind,fore,Way::Lumber,.55f,.34f-.16f*swim,.35f,1.0f,.10f,.018f*(1-swim)};
 Beast b=begin(114,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 const V place=origin;const float swing=headTurn;
 if(swim>0){
  // Low in the water, the forelegs row in turn and the hind legs trail.
  origin=origin-axisZ*(.25f*swim);
  b.z=mix(a.z,origin.z-.12f*a.k,swim);
  b.move.trot=mix(b.move.trot,1,swim);b.move.gallop*=1-swim;
  b.move.sweep=mix(b.move.sweep,.50f*b.move.go,swim);b.move.duty=mix(b.move.duty,.52f,swim);
  b.brace=mix(b.brace,1.3f,swim);b.pitch+=.10f*swim;b.bob*=1-.6f*swim;
 }
 // The low head swings from side to side with the forefeet.
 if(!bonds::active&&foldBody<=0)headTurn+=.085f*b.move.wave(1,.05f)*(1-b.move.gallop)*(1-swim);
 const V cream=cub?rgb(0xeae5d8):rgb(0xe3dac5),warm=cub?rgb(0xded3ba):rgb(0xd3bf98),shade=cub?rgb(0xbfbcb3):rgb(0xaea796),black=rgb(0x17151a),horn=rgb(0x37332f);
 auto coat=[&](const Spot &s){
  const float n=blot(s.x,s.y,s.z,.13f)-.5f;
  // Yellowed on the haunches and flanks, soft grey underneath.
  V c=mix(cream,warm,(boar?.62f:.45f)*edge(.75f,-.25f,s.top+.7f*n)*edge(.55f,-.60f,s.x+.3f*n));
  // Less of it beside a leg, so the flank runs on into the thigh.
  const float beside=edge(.24f,.10f,mn(ab(s.x-plan.hind.x),ab(s.x-plan.fore.x)))*edge(-.85f,-.45f,s.top);
  c=mix(c,shade,(.62f-.40f*beside)*edge(-.10f,-.95f,s.top+.35f*n));
  c=mix(c,warm,.30f*edge(.12f,.0f,s.u));
  return c*(.94f+.10f*blot(s.x,s.y,s.z,.05f));
 };
 const bool close=b.close,far=b.far;b.far=far&&crowdLOD;
 // Up close the fur gives the outline, so the skin under it can be simpler.
 b.close=false;hide(b,a.x,a.y,a.heading,a.id,coat);
 headTurn=swing;
 if(b.near)polarBearFur(b,1,sleeve.n-2,-1,close?.085f:.095f,close?.025f:.040f,.10f,.40f,[&](const Spot &s){return s.top<-.86f&&s.u<.6f?V{-1,0,0}:coat(s);},close);
 // Longer fur falls from the flank over the top of the thigh and the shoulder.
 if(b.near)polarBearFur(b,1,sleeve.n-2,-1,.125f,close?.030f:.042f,.30f,1.1f,[&](const Spot &s){
  const bool over=mn(ab(s.x-plan.hind.x),ab(s.x-plan.fore.x))<.17f&&s.top>-.45f&&s.top<.40f;
  return over?coat(s):V{-1,0,0};
 },close);
 auto limb=[&](const Spot &s,int i,int j){
  V c=mix(cream,warm,(i<0?.30f:.18f)*edge(.75f,.15f,s.u));
  // The inside of a leg is in the shade of the body.
  c=mix(c,shade,.45f*edge(.0f,-.9f,s.side*j)*edge(.95f,.4f,s.u));
  return c*(.94f+.09f*blot(s.x,s.y,s.z,.05f))*mix(.96f,1,edge(.10f,.36f,s.u));
 };
 bool furred=false;b.legSides=close?7:b.near?6:b.far?4:6;
 auto flank=[&](const Spot &s){return coat(s)*.96f;};
 legs(b,flank,[&](const Spot &s,int i,int j){
  // The thigh gets its fur while its skin is still at hand.
  if(!furred&&b.near){
   furred=true;
   polarBearFur(b,2,sleeve.n-2,1,close?.075f:.085f,close?.025f:.036f,.12f,.20f,[&](const Spot &q){
    if(q.side*j<-.35f)return V{-1,0,0};
    return mix(coat(onTrunk(b,q))*.96f,limb(q,i,j),sm(.06f,.24f,q.u));
   },close);
  }
  return limb(s,i,j);
 },[&](int i,int j,const Leg &l){
  b.close=close;furred=false;
  // A skirt of fur hangs over the ankle.
  if(close)polarBearFur(b,1,1,1,.070f,.030f,.20f,0,[&](const Spot &s){return limb(s,i,j);},true);
  polarBearPaw(b,l,i<0,j,cream*.94f,horn);
  b.close=false;
 });
 auto brush=[&](const Spot &){return mix(cream,warm,.35f);};
 tail(b,{.13f,-1.05f,-.25f,.045f,.048f,.35f,.10f,1.4f},brush);
 if(close)polarBearFur(b,2,sleeve.n-2,1,.06f,.028f,.20f,.2f,brush);
 b.close=close;
 {
  Head head(b);
  // One nearly straight line from the crown to the nose. A cub's muzzle is
  // short and its skull round.
  Station skull[]={{-.115f,.000f,.094f,.082f,.104f},{-.045f,.012f,.126f,.090f,.120f},{.040f,.012f,.127f,.086f,.120f},{.110f,-.002f,.106f,.074f,.104f},
   {.170f,-.013f,.088f,.067f,.090f},{.240f,-.025f,.077f,.061f,.080f},{.305f,-.031f,.070f,.056f,.070f},{.345f,-.034f,.050f,.042f,.050f}};
  const float g=cub?1.13f:boar?1.05f:1;
  auto along=[&](float x){return g*(cub&&x>.06f?.06f+(x-.06f)*.72f:x);};
  for(Station &s:skull){const float up=cub?mix(1.18f,1,sm(.06f,.20f,s.x)):1;s.x=along(s.x);s.z*=g;s.w*=g;s.up*=g*up;s.down*=g;}
  auto mask=[&](const Spot &s){
   V c=mix(cream,warm,.22f*edge(.06f,-.10f,s.x));
   c=mix(c,shade,.50f*edge(-.15f,-.9f,s.top));
   // Short hair lets the dark skin through round the nose and lips.
   c=mix(c,rgb(0x8f897f),.50f*edge(along(.27f),along(.345f),s.x));
   return c*(.95f+.08f*blot(s.x,s.y,s.z,.05f));
  };
  shell(b,skull,8,mask,15,16);
  if(b.close)polarBearFur(b,2,5,-1,.055f,.024f,.18f,.30f,mask);
  const V lid=mix(cream,rgb(0x5f5850),.55f);
  eye(b,along(.128f),g*.068f,g*(cub?.038f:.034f),cub?.0250f:.0225f,rgb(0x3f2716),lid,1,.62f,.66f);
  nose(b,along(.345f),-.014f*g,.041f*g,.031f*g,black);
  const V lips[]={{.345f,.040f,-.064f},{.305f,.060f,-.070f},{.240f,.067f,-.074f},{.185f,.073f,-.079f},{.155f,.074f,-.087f}};
  for(int i=0;i<4;i++){
   const V p=lips[i],q=lips[i+1];
   line(b,{along(p.x),p.y*g,p.z*g},{along(q.x),q.y*g,q.z*g},i<3?.0048f:.0036f,black);
  }
  const float e=cub?1.15f:.95f;const V back=mix(cream,shade,.25f);
  if(b.far)for(int j=-1;j<=1;j+=2)oval(pos(-.050f,j*.092f,.100f),{.022f,.034f,.036f},back,5);
  else ear(b,{-.050f*g,.080f*g,.066f*g},{-.062f*g,.080f*g+.026f*e,.066f*g+.066f*e},.034f*e,back,mix(shade,rgb(0x6a625b),.45f),1,.35f,.72f);
 }
 b.far=far;
 sexed(b,-.60f,.475f,.5f,mix(cream,shade,.8f));
 origin=place;
}
}
