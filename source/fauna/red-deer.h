// Red deer. A light, high-legged grazer. Stags carry antlers and a dark mane.
namespace beasts {
void draw0(const Call &a){
 const bool stag=a.self.male()&&a.self.grown>.6f,fawn=a.self.young();
 static constexpr Station body[]={
  // x, z, half width, up, down
  {-.61f,1.03f,.075f,.080f,.120f},{-.52f,1.05f,.150f,.135f,.200f},{-.36f,1.05f,.182f,.160f,.215f},{-.10f,1.03f,.172f,.165f,.205f},
  {.13f,1.00f,.188f,.195f,.240f},{.31f,1.00f,.172f,.215f,.245f},{.44f,1.06f,.122f,.170f,.205f},
  // neck
  {.545f,1.20f,.086f,.125f,.145f},{.63f,1.37f,.066f,.094f,.105f},{.70f,1.52f,.060f,.074f,.082f}};
 static constexpr Plan plan={body,7,10,
  // joint x, y, z, three bones, lean, half widths, depth
  {-.37f,.098f,1.07f,.38f,.43f,.37f,.16f,{.098f,.060f,.033f,.021f,.026f},1.75f},
  {.29f,.092f,1.02f,.36f,.37f,.32f,.0f,{.088f,.050f,.030f,.020f,.026f},1.75f},
  Way::Hoof,.45f,.42f,.345f,1.30f};
 Beast b=begin(0,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 const V fur=rgb(0xb4713f),back=rgb(0x84502d),belly=rgb(0xecd3a8),mane=rgb(0x6f4629),black=rgb(0x231b1a),bone=rgb(0x694427);
 auto coat=[&](const Spot &s){
  V c=mix(fur,back,edge(.55f,1.f,s.top)*.8f);
  c=mix(c,belly,edge(-.45f,-.92f,s.top)*edge(.72f,.45f,s.u)*.9f);
  c=mix(c,fur*1.13f,.5f*edge(.25f,-.4f,s.top)*edge(-.8f,-.3f,s.top));
  // The pale rump a herd follows through the trees.
  c=mix(c,belly,edge(-.50f,-.575f,s.x)*edge(.95f,.3f,s.top));
  if(s.u>.62f){
   c=mix(c,belly,.55f*edge(-.55f,-.95f,s.top));
   if(stag)c=mix(c,mane,.85f*edge(.62f,.74f,s.u)*edge(.6f,-.2f,s.top));
  }
  if(fawn){
   const float u=s.x*13,v=s.z*13+(int(fl(u))&1)*.5f,e=sq(u-fl(u)-.5f)+sq(v-fl(v)-.5f);
   c=mix(c,belly,edge(.16f,.04f,e)*edge(-.2f,.2f,s.top)*edge(.62f,.55f,s.u));
  }
  return c*(.95f+.10f*blot(s.x,s.y,s.z,.12f));
 };
 hide(b,a.x,a.y,a.heading,a.id,coat);
 legs(b,coat,[&](const Spot &s,int i,int){
  V c=mix(fur,back,edge(.45f,.85f,s.u)*.75f);
  c=mix(c,belly,.55f*edge(-.2f,-.9f,s.top)*edge(.6f,.2f,s.u));
  return c;
 },[&](int,int,const Leg &l){hoof(b,l,true,black,back);});
 Tail t={.16f,-.35f,-.9f,.045f,.035f,.3f,.22f,3.1f};
 t.rise+=1.7f*b.move.gallop;
 tail(b,t,[&](const Spot &s){return mix(fur,belly,edge(.3f,-.4f,s.top));});
 {
  Head head(b);
  static constexpr Station skull[]={{-.075f,-.005f,.040f,.045f,.055f},{-.01f,.012f,.074f,.068f,.080f},{.065f,.010f,.082f,.066f,.088f},{.145f,-.004f,.060f,.050f,.072f},{.235f,-.013f,.043f,.036f,.048f},{.305f,-.018f,.039f,.032f,.037f},{.335f,-.020f,.030f,.024f,.028f}};
  shell(b,skull,7,[&](const Spot &s){
   V c=mix(fur,back,edge(.3f,.95f,s.top)*edge(.24f,.05f,s.x)*.7f);
   c=mix(c,belly,edge(-.25f,-.75f,s.top)*.95f);
   c=mix(c,belly,.55f*edge(.055f,.0f,ab(s.x-.085f))*edge(.5f,.0f,ab(s.top-.1f)));
   return mix(c,mix(fur,black,.45f),edge(.25f,.30f,s.x)*edge(-.4f,.1f,s.top));
  },16,16);
  eye(b,.088f,.071f,.024f,.026f,rgb(0x5a3018),back,1.35f,.30f,.62f);
  nose(b,.335f,-.012f,.027f,.021f,black);
  line(b,{.335f,.006f,-.036f},{.235f,.041f,-.040f},.0035f,black);
  ear(b,{-.030f,.052f,.050f},{-.085f,.215f,.135f},.050f,fur,rgb(0xd9a98c),0,.35f,.55f);
  if(b.near&&stag)for(int i=0;i<5;i++)lock(pos(-.02f-.02f*(i&1),(i-2)*.022f,-.07f),axisZ*-1.f,axisX*-.5f-axisZ,.13f,.026f,mane);
  if(a.self.horn>0)for(int j=-1;j<=1;j+=2)sexes::antler(pos(.005f,j*.040f,.068f),j,a.self,a.k,bone,rgb(0xd8c49c),b.near,false);
 }
 sexed(b,-.43f,.83f,.6f,fur);
}
}
