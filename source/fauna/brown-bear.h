#pragma once
// Brown bear. A hump of muscle over the shoulders, a heavy low trunk, flat
// feet with long claws, small round ears and a dished face in a thick coat.
namespace beasts {
// Shaggy fur on the skin that was drawn last: pointed tufts rooted in it from
// ring `from` to `to`, lying towards the first ring (flow -1) or the last (1).
// len and wide are in rig units. lift is how far the points stand off, sag how
// far they hang. A colour below zero leaves a tuft
// out. thick puts a smaller tuft between every two.
template<class Paint> void brownBearFur(const Beast &b,int from,int to,int flow,float len,float wide,float lift,float sag,Paint paint,bool thick=false){
 const int S=sleeve.sides,N=sleeve.n;const float k=b.k;
 for(int r=int(mx(from,1));r<=to&&r<N-1;r++){
  V c={};for(int i=0;i<S;i++)c=c+sleeve.p[r][i];
  c=c*(1.f/S);
  for(int o=0;o<S*(thick?2:1);o++){
   const int i=thick?o/2:o,half=thick?(o+r)&1:r&1;const bool small=thick&&o&1;
   // Every other ring is moved half a step, so no rows show.
   const V p=half?mix(sleeve.p[r][i],sleeve.p[r][i+1],.5f):sleeve.p[r][i];
   const V back=half?mix(sleeve.p[r+flow][i],sleeve.p[r+flow][i+1],.5f):sleeve.p[r+flow][i];
   const Spot &s=sleeve.at[r][half?i+1:i];
   const V col=paint(s);if(col.x<0)continue;
   const V out=norm(p-c),along=norm(back-p);
   const float vary=rand1(U(r*131+o*17+7)),l=len*(.70f+.60f*vary)*(flow<0&&r<4?.72f+.07f*r:1)*k;
   V d=norm(along-axisZ*(sag/k)+cross(along,out)*(.5f*(vary-.5f)));
   d=norm(d-out*dot(d,out)+out*lift);
   const V side=norm(cross(d,out));
   const V root0=p-out*(.012f*k)-d*(.25f*l),mid=p+out*(.010f*k)+d*(.15f*l),tip=p+d*(.75f*l);
   const float w=wide*k*(.8f+.4f*vary);
   const Corner a=bead(root0-side*w,sheen(norm(out-side*.35f),col)),e=bead(root0+side*w,sheen(norm(out+side*.35f),col));
   const Corner m=bead(mid,sheen(out,col*1.03f)),t=bead(tip,sheen(norm(out+d*.15f),col*(1.01f+.07f*vary)));
   if(small){soft(a,e,t);continue;}
   soft(a,m,t);soft(m,e,t);
  }
 }
}
// A bear stands on its whole sole: heel, broad pad, five toes in a row and long
// claws. The hind foot is the longer one. size is against the ankle's width.
void brownBearPaw(const Beast &b,const Leg &l,bool hind,V fur,V claw,float claws){
 const float r=l.r[4],heel=hind?-1.75f*r:-1.10f*r,ball=hind?1.35f*r:1.05f*r;
 const Station s[]={{heel,.42f*r,.55f*r,.40f*r,.42f*r},{heel*.45f,.62f*r,.92f*r,.74f*r,.62f*r},{.35f*r,.60f*r,1.10f*r,.74f*r,.60f*r},{ball,.44f*r,1.20f*r,.46f*r,.44f*r},{ball+.35f*r,.36f*r,1.02f*r,.26f*r,.34f*r}};
 shell(b,s,5,[&](const Spot &q){return fur*mix(.70f,1,sm(-.8f,.1f,q.top));},5,b.close?9:8);
 if(!b.near)return;
 for(int j=0;j<5;j++){
  const float o=j-2.f,v=o*.44f*r,u=ball+(.42f-.075f*o*o)*r;
  open(5);
  ring(pos(u-.10f*r,v,.34f*r),axisY,axisZ,.25f*r,.34f*r,.32f*r,{0,0,0,0,0,0});
  ring(pos(u+.24f*r,v,.30f*r),axisY,axisZ,.23f*r,.27f*r,.28f*r,{1,0,0,0,0,0});
  stitch([&](const Spot &q){return fur*mix(.75f,j&1?1.04f:1.14f,sm(-.6f,.5f,q.top));},false,true);
  // They bow forward and down to the soil.
  const V p=pos(u+.26f*r,v,.46f*r),q=pos(u+(.36f+.62f*claws)*r,v*1.05f,.36f*r),e=pos(u+(.36f+.90f*claws)*r,v*1.08f,.05f*r);
  if(b.close){rod(p,q,b.k*.095f*r,b.k*.070f*r,claw,3);rod(q,e,b.k*.070f*r,0,claw,3);}
  else rod(p,e,b.k*.10f*r,0,claw,3);
 }
}
void draw5(const Call &a){
 const bool cub=a.self.young(),boar=a.self.male()&&!cub;
 static constexpr Station male[]={
  {-.61f,.600f,.090f,.080f,.140f},{-.53f,.590f,.178f,.145f,.205f},{-.37f,.575f,.226f,.200f,.235f},{-.12f,.555f,.238f,.208f,.255f},
  {.09f,.565f,.230f,.245f,.255f},{.24f,.585f,.212f,.290f,.255f},{.37f,.605f,.182f,.250f,.235f},
  {.49f,.645f,.155f,.175f,.200f},{.60f,.675f,.128f,.120f,.145f}};
 static constexpr Station female[]={
  {-.60f,.600f,.085f,.080f,.135f},{-.52f,.590f,.172f,.148f,.195f},{-.36f,.580f,.222f,.195f,.230f},{-.12f,.560f,.232f,.202f,.250f},
  {.09f,.570f,.216f,.225f,.240f},{.24f,.590f,.192f,.255f,.235f},{.37f,.612f,.162f,.215f,.212f},
  {.48f,.650f,.136f,.155f,.176f},{.58f,.680f,.114f,.112f,.130f}};
 // A cub is short and round, with no hump yet.
 static constexpr Station small[]={
  {-.48f,.590f,.080f,.080f,.120f},{-.41f,.585f,.158f,.145f,.175f},{-.28f,.575f,.198f,.192f,.205f},{-.08f,.565f,.205f,.200f,.215f},
  {.09f,.570f,.196f,.205f,.210f},{.21f,.590f,.176f,.205f,.200f},{.31f,.620f,.152f,.180f,.182f},
  {.40f,.670f,.132f,.145f,.155f},{.48f,.715f,.118f,.115f,.130f}};
 static constexpr Plan plans[]={
  {male,7,9,{-.37f,.125f,.56f,.265f,.235f,.095f,.10f,{.128f,.090f,.063f,.058f,.066f},1.55f},
   {.25f,.122f,.57f,.245f,.255f,.095f,.0f,{.122f,.088f,.068f,.064f,.070f},1.45f},Way::Lumber,.55f,.34f,.30f,1.0f,.12f},
  {female,7,9,{-.36f,.118f,.56f,.265f,.235f,.095f,.10f,{.120f,.083f,.057f,.053f,.061f},1.55f},
   {.25f,.112f,.57f,.245f,.255f,.095f,.0f,{.110f,.079f,.061f,.058f,.064f},1.45f},Way::Lumber,.55f,.34f,.28f,1.0f,.12f},
  {small,7,9,{-.28f,.105f,.55f,.260f,.230f,.095f,.10f,{.108f,.078f,.056f,.053f,.062f},1.5f},
   {.21f,.102f,.56f,.240f,.250f,.095f,.0f,{.100f,.076f,.060f,.058f,.065f},1.4f},Way::Lumber,.6f,.26f,.25f,1.0f,.10f}};
 Beast b=begin(5,plans[cub?2:boar?0:1],a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 const V brown=boar?rgb(0x5f3c25):cub?rgb(0x774b2b):rgb(0x71492d),gold=rgb(0xa87a49),dark=boar?rgb(0x2f1d14):rgb(0x3b2417),tan=rgb(0x9f7549),cream=rgb(0xc9ab7e),horn=rgb(0x8d7a62),black=rgb(0x1a1413);
 const float from=.62f;
 auto coat=[&](const Spot &s){
  // Pale tips over the hump and back, darker below and towards the legs.
  const float n=blot(s.x,s.y,s.z,.11f)-.5f;
  V c=mix(brown,dark,.65f*edge(.05f,-.85f,s.top+.5f*n));
  c=mix(c,gold,(boar?.38f:.48f)*edge(.25f,.95f,s.top+.7f*n)*edge(-.55f,-.05f,s.x));
  c=mix(c,gold,.22f*edge(from,.85f,s.u));
  // Cubs often wear a pale collar that fades as they grow.
  if(cub)c=mix(c,cream,.75f*edge(.10f,.03f,ab(s.u-.80f))*edge(.75f,.1f,s.top));
  return c*(.90f+.20f*blot(s.x,s.y,s.z,.05f));
 };
 // The fur gives the outline up close, so the skin below it can be simpler.
 // Far off a few more rings keep the hump.
 const bool close=b.close,far=b.far;b.close=false;b.far=far&&crowdLOD>1;
 hide(b,a.x,a.y,a.heading,a.id,coat);b.far=far;
 if(b.near)brownBearFur(b,1,sleeve.n-3,-1,close?.115f:.13f,close?.032f:.044f,.13f,.50f,[&](const Spot &s){return s.top<-.86f&&s.u<.6f?V{-1,0,0}:coat(s);},close);
 auto limb=[&](const Spot &s,int,int){return mix(brown,dark,edge(.12f,.66f,s.u))*(.92f+.16f*blot(s.x,s.y,s.z,.05f));};
 // The thigh and forearm get their fur with the first colour asked of them,
 // while their skin is still at hand and their part of the leg is open.
 bool furred=false;if(close)b.legSides=7;
 legs(b,coat,[&](const Spot &s,int i,int j){
  if(!furred&&b.near){
   furred=true;
   brownBearFur(b,1,sleeve.n-2,1,close?.095f:.12f,close?.028f:.040f,.16f,.25f,[&](const Spot &q){
    if(q.side*j<-.35f)return V{-1,0,0};
    return mix(coat(onTrunk(b,q)),limb(q,i,j),sm(.06f,.24f,q.u));
   },close);
  }
  return limb(s,i,j);
 },[&](int i,int j,const Leg &l){
  b.close=close;furred=false;
  if(close)brownBearFur(b,1,1,1,.070f,.028f,.20f,0,[&](const Spot &s){return limb(s,i,j);},true);
  brownBearPaw(b,l,i<0,dark,horn,i>0?1.f:.5f);
  b.close=false;
 });
 tail(b,{.15f,-1.05f,-.25f,.045f,.050f,.35f,.12f,1.4f},[&](const Spot &){return mix(brown,dark,.15f);});
 if(close)brownBearFur(b,2,sleeve.n-2,1,.08f,.030f,.25f,.2f,[&](const Spot &){return mix(brown,dark,.15f);});
 b.close=close;
 {
  Head head(b);
  // A wide skull, a dip between the eyes, then a square muzzle.
  static constexpr Station adult[]={{-.120f,-.012f,.095f,.085f,.105f},{-.050f,.012f,.155f,.112f,.138f},{.035f,.014f,.157f,.114f,.142f},{.095f,-.004f,.126f,.092f,.120f},{.142f,-.032f,.088f,.058f,.090f},{.205f,-.042f,.072f,.055f,.076f},{.268f,-.043f,.064f,.054f,.064f},{.303f,-.044f,.044f,.037f,.043f}};
  static constexpr Station round[]={{-.115f,-.006f,.098f,.092f,.105f},{-.050f,.016f,.156f,.124f,.138f},{.030f,.018f,.160f,.126f,.142f},{.088f,-.002f,.130f,.096f,.120f},{.130f,-.034f,.084f,.054f,.084f},{.178f,-.044f,.068f,.050f,.068f},{.218f,-.046f,.058f,.047f,.056f},{.244f,-.047f,.038f,.032f,.036f}};
  auto mask=[&](const Spot &s){
   V c=mix(brown,gold,.30f*edge(.1f,.8f,s.top)*edge(.12f,.0f,s.x));
   c=mix(c,dark,.40f*edge(-.2f,-.8f,s.top)*edge(.10f,.02f,s.x));
   // Darker round the eyes, tan along the muzzle.
   c=mix(c,dark,.45f*edge(.055f,.0f,ab(s.x-.105f))*edge(.75f,.2f,ab(s.top-.25f)));
   c=mix(c,tan,.85f*edge(.120f,.190f,s.x-.02f*s.top));
   return c*(.93f+.14f*blot(s.x,s.y,s.z,.05f));
  };
  shell(b,cub?round:adult,8,mask,15,16);
  if(b.close)brownBearFur(b,2,6,-1,.075f,.024f,.26f,.35f,mask);
  const float tip=cub?.244f:.303f;
  eye(b,.118f,cub?.075f:.074f,.030f,cub?.026f:.0225f,rgb(0x6a3d1c),dark,1,.66f,.66f);
  nose(b,tip,-.024f,cub?.032f:.040f,cub?.025f:.031f,black);
  // The lips follow the skin of the muzzle back to the cheek.
  static constexpr V lips[2][4]={{{.302f,.036f,-.067f},{.250f,.062f,-.073f},{.185f,.071f,-.077f},{.140f,.082f,-.068f}},{{.241f,.034f,-.068f},{.200f,.057f,-.073f},{.155f,.066f,-.077f},{.120f,.082f,-.070f}}};
  for(int i=0;i<3;i++)line(b,lips[cub][i],lips[cub][i+1],i<2?.0050f:.0042f,black);
  const float g=cub?1.12f:1;
  if(b.far)for(int j=-1;j<=1;j+=2)oval(pos(-.045f,j*.118f,.130f),{.03f,.048f,.05f},mix(brown,dark,.2f),5);
  else ear(b,{-.045f,.100f,.080f},{-.058f,.100f+.036f*g,.080f+.092f*g},.045f*g,mix(brown,dark,.10f),mix(brown,tan,.25f),1,.35f,.72f);
 }
 sexed(b,-.50f,.42f,.5f,mix(brown,dark,.5f));
}
}
