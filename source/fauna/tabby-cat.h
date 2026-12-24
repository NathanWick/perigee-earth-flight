// Tabby cat. Supple, round-headed, big-eyed, with a tail that talks.
namespace beasts {
void draw104(const Call &a){
 const bool kitten=a.self.young();
 // The older rig measured .53 at the shoulder of a cat of scale 1: keep it.
 static constexpr Station body[]={
  {-.50f,.500f,.050f,.055f,.065f},{-.42f,.510f,.120f,.115f,.135f},{-.27f,.505f,.142f,.125f,.160f},{-.06f,.490f,.130f,.120f,.150f},
  {.13f,.480f,.137f,.125f,.165f},{.27f,.490f,.125f,.130f,.160f},{.37f,.535f,.108f,.120f,.135f},
  {.445f,.600f,.098f,.105f,.115f},{.505f,.665f,.092f,.090f,.095f}};
 static constexpr Plan plan={body,7,9,
  {-.29f,.070f,.50f,.22f,.23f,.14f,.40f,{.082f,.056f,.034f,.031f,.036f},1.8f},
  {.25f,.068f,.46f,.19f,.20f,.10f,.0f,{.068f,.045f,.035f,.032f,.038f},1.65f},
  Way::Paw,1.f,.06f,.23f,.85f};
 Beast b=begin(104,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 const V ginger=rgb(0xcf8038),stripe=rgb(0x7a3d1a),cream=rgb(0xf7e3c4),pink=rgb(0xd98a80),dark=rgb(0x3a2018);
 auto coat=[&](const Spot &s){
  // Broken rib stripes that lean back, a dark line along the spine.
  const float n=blot(s.x,s.y,s.z,.10f),w=sin1(s.x*52+(s.z-.5f)*9+2.4f*(n-.5f)*2);
  float mark=edge(.10f,.55f,w)*edge(-.55f,-.05f,s.top)*edge(.30f,.42f,n+.25f);
  mark=mx(mark,edge(.93f,.99f,s.top)*.9f);
  V c=mix(mix(ginger,cream,.18f*edge(.2f,-.4f,s.top)),stripe,.82f*mark);
  return mix(c,cream,edge(-.52f,-.86f,s.top));
 };
 hide(b,a.x,a.y,a.heading,a.id,coat);
 legs(b,coat,[&](const Spot &s,int,int){
  const float bar=edge(.35f,.75f,sin1(s.u*30+1))*edge(.02f,.15f,s.u)*edge(.80f,.62f,s.u)*edge(-.7f,-.1f,s.top);
  return mix(mix(ginger,stripe,.75f*bar),cream,edge(.76f,.86f,s.u));
 },[&](int,int,const Leg &l){paw(b,l,cream,dark);});
 const float up=b.move.gallop>.3f?.35f:1.05f;
 tail(b,{.60f,up,.45f+.9f*(1-b.move.go),.036f,.034f,.62f,.20f,1.5f},[&](const Spot &s){
  return mix(ginger,stripe,.85f*mx(edge(.2f,.6f,sin1(s.u*34)),edge(.88f,.93f,s.u)));
 });
 {
  Head head(b);const float g=kitten?1.12f:1;
  const Station skull[]={{-.085f*g,.0f,.070f*g,.066f*g,.070f*g},{-.03f,.012f,.118f*g,.096f*g,.100f*g},{.045f,.012f,.126f*g,.094f*g,.102f*g},{.105f,-.004f,.098f*g,.066f*g,.084f*g},{.145f,-.026f,.062f,.042f,.056f},{.175f,-.034f,.044f,.030f,.040f},{.190f,-.036f,.026f,.018f,.026f}};
  shell(b,skull,7,[&](const Spot &s){
   // The M on its brow, cheek stripes, white lips.
   const float brow=edge(.45f,.8f,cos1(s.y*105))*edge(.35f,.7f,s.top)*edge(.14f,.09f,s.x);
   const float cheek=edge(.3f,.7f,sin1(s.x*30-s.z*55))*edge(.55f,.8f,ab(s.side))*edge(.09f,.04f,s.x);
   V c=mix(ginger,stripe,.8f*mx(brow,cheek));
   c=mix(c,cream,edge(.118f,.150f,s.x)*edge(.90f,.45f,s.top));
   return mix(c,cream,edge(-.25f,-.6f,s.top));
  },18,18);
  // Soft whisker pads.
  if(b.near)for(int j=-1;j<=1;j+=2)oval(pos(.172f,j*.024f,-.046f),{.028f,.030f,.022f},cream,8);
  eye(b,.103f,.062f*g,.020f,.034f*g,rgb(0x8cc247),stripe,.42f,.74f,.95f);
  nose(b,.196f,-.022f,.016f,.012f,pink,.5f);
  whiskers(b,.185f,.040f,-.044f,.17f,rgb(0xfffaf0));
  ear(b,{-.010f,.074f*g,.072f*g},{-.022f,.104f*g,.190f*g},.066f*g,mix(ginger,stripe,.25f),pink,-1,.3f,.80f);
 }
}
}
