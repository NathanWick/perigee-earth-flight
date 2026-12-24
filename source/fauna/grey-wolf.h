// Grey wolf. Long legs, deep narrow chest, a thick ruff and a level back.
namespace beasts {
void draw4(const Call &a){
 static constexpr Station body[]={
  {-.52f,.60f,.060f,.065f,.080f},{-.44f,.61f,.110f,.105f,.135f},{-.30f,.61f,.122f,.120f,.140f},{-.08f,.605f,.112f,.120f,.125f},
  {.12f,.585f,.128f,.140f,.185f},{.28f,.585f,.125f,.155f,.200f},{.40f,.620f,.120f,.155f,.185f},
  {.49f,.690f,.118f,.140f,.165f},{.575f,.765f,.100f,.108f,.125f}};
 static constexpr Plan plan={body,7,9,
  {-.33f,.066f,.63f,.27f,.27f,.20f,.30f,{.066f,.047f,.026f,.021f,.026f},1.9f},
  {.26f,.070f,.59f,.24f,.25f,.14f,.0f,{.062f,.037f,.027f,.023f,.027f},1.75f},
  Way::Paw,.75f,.16f,.27f,.95f};
 Beast b=begin(4,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 const V grey=rgb(0x8d8a84),dark=rgb(0x3f4147),tan=rgb(0xb79a78),pale=rgb(0xe9e2d3),black=rgb(0x1b191b);
 auto fur=[&](const Spot &s){return .88f+.24f*blot(s.x,s.y,s.z,.07f);};
 auto coat=[&](const Spot &s){
  // Dark saddle, warm flanks, pale below.
  const float n=.35f*(blot(s.x,s.y,s.z,.10f)-.5f);
  V c=mix(grey,dark,.85f*edge(.20f,.85f,s.top+n));
  c=mix(c,tan,.45f*edge(.35f,-.1f,s.top+n)*edge(-.75f,-.3f,s.top));
  c=mix(c,pale,edge(-.30f,-.75f,s.top+n));
  if(s.u>.68f)c=mix(c,pale,.6f*edge(.15f,-.5f,s.top+n));
  return c*fur(s);
 };
 hide(b,a.x,a.y,a.heading,a.id,coat);
 legs(b,coat,[&](const Spot &s,int i,int){
  V c=mix(mix(grey,tan,.45f),pale,edge(.45f,.75f,s.u));
  return mix(c,pale,.5f*edge(.2f,-.7f,s.top));
 },[&](int,int,const Leg &l){paw(b,l,pale,black,1.15f,.35f);});
 tail(b,{.46f,-1.05f+.8f*b.move.gallop+.35f*b.move.trot,.25f,.045f,.068f,.22f,.12f,1.6f},[&](const Spot &s){
  V c=mix(mix(grey,dark,.7f*edge(-.1f,.7f,s.top)),pale,.7f*edge(-.1f,-.8f,s.top));
  return mix(c,black,edge(.78f,.92f,s.u));
 });
 // The ruff stands off the neck.
 if(b.near)for(int i=0;i<(b.close?14:7);i++){ // Laid flat along it while it eats.
  const int n=b.close?14:7;const float r=(float(i)/(n-1)-.5f)*TAU*.80f,s=sin1(r),t=-cos1(r);
  V n0=b.joint-axisX*(.10f+.02f*(i&1))-axisZ*.07f;
  lock(n0+axisY*(s*.095f)+axisZ*(t*.095f),axisY*s+axisZ*t-axisX*.4f,axisX*-1.f-axisZ*.45f+axisY*(.3f*s),mix(.115f,.05f,b.eat),.040f,mix(mix(grey,dark,.3f),pale,edge(.3f,-.3f,t)));
 }
 {
  Head head(b);
  // A broad brow, a clear stop, then a strong straight muzzle.
  static constexpr Station skull[]={{-.080f,-.005f,.062f,.060f,.072f},{-.02f,.014f,.100f,.078f,.090f},{.040f,.014f,.099f,.074f,.092f},{.085f,-.006f,.074f,.052f,.074f},{.125f,-.022f,.052f,.040f,.054f},{.19f,-.028f,.044f,.037f,.043f},{.235f,-.030f,.037f,.032f,.036f},{.258f,-.031f,.026f,.022f,.026f}};
  shell(b,skull,8,[&](const Spot &s){
   V c=mix(grey,dark,.55f*edge(.35f,.9f,s.top)*edge(.13f,.02f,s.x));
   c=mix(c,tan,.45f*edge(.10f,.16f,s.x)*edge(.2f,.8f,s.top));
   // White cheeks and lips under a grey mask.
   return mix(c,pale,edge(.12f,-.30f,s.top+.8f*s.x))*(.94f+.12f*blot(s.x,s.y,s.z,.05f));
  },16,16);
  eye(b,.074f,.056f,.030f,.0225f,rgb(0xd09a3c),dark,1,.62f,.46f);
  line(b,{.104f,.044f,.016f},{.045f,.080f,.040f},.0045f,black);
  nose(b,.258f,-.012f,.026f,.021f,black);
  line(b,{.256f,.010f,-.046f},{.120f,.056f,-.050f},.0040f,black);
  ear(b,{-.018f,.054f,.058f},{-.036f,.078f,.182f},.047f,mix(grey,dark,.35f),rgb(0xc9b39c),-.7f,.3f,.72f);
 }
 sexed(b,-.46f,.52f,.55f,grey);
}
}
