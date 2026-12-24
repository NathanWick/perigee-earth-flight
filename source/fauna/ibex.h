#pragma once
// Alpine ibex. A stocky mountain goat on short strong legs. Males carry long
// knobbed horns in one even arc, females short thin ones, kids none.
namespace beasts {
// One horn, in the head's axes. len is its length along the curve in rig
// units, thick half its width at the skull, knobs the ridges across its front.
void ibexHorn(const Beast &b,V p,int j,float len,float thick,int knobs,float turn,V horn,V pale){
 // Every knob is a step up and a step down.
  const bool plain=b.far||knobs<2;const int per=plain?1:2,n=plain?b.far?5:9:knobs*per+2;
 const V X=norm(axisX),Y=norm(axisY)*float(j),Z=norm(axisZ);
 open(b.close?6:b.near?5:4);float last=0;
 for(int i=0;i<=n;i++){
  const int e=i%per;const bool end=i>=n-1;
  float u=plain?float(i)/n:i==n?1:(i/per+.55f*e)/knobs*.93f;
  auto way=[&](float v){const float a=.60f+turn*v;return norm(Z*cos1(a)-X*sin1(a)+Y*(.16f+.20f*v));};
  p=p+way((u+last)*.5f)*((u-last)*len*b.k);last=u;
  const V d=way(u),side=norm(cross(X*cos1(.60f+turn*u)+Z*sin1(.60f+turn*u),d)),front=cross(d,side);
  const float r=thick*(1-.86f*u*root(u)),knob=plain||end?0:e*sm(1.f,.72f,u);
  ring(p,side*b.k,front*b.k,r*(.86f+.10f*knob),r*(1.08f+.36f*knob),r*1.12f,{u,knob,0,0,0,0},.45f);
 }
 stitch([&](const Spot &s){return mix(horn,pale,s.x*edge(-.1f,.7f,s.top)*.75f+(plain?.25f:0))*(1-.30f*sm(.6f,1,s.u));});
}
void draw20(const Call &a){
 const bool kid=a.self.young(),male=a.self.male()&&!kid,ram=male&&a.self.grown>.6f;
 Station body[]={
  // x, z, half width, up, down
  {-.505f,.755f,.062f,.070f,.105f},{-.450f,.748f,.126f,.137f,.185f},{-.31f,.730f,.172f,.186f,.235f},{-.09f,.712f,.192f,.205f,.260f},
  {.10f,.702f,.194f,.225f,.268f},{.24f,.712f,.174f,.218f,.270f},{.355f,.745f,.136f,.196f,.225f},
  // neck
  {.470f,.850f,.108f,.158f,.170f},{.548f,.980f,.085f,.110f,.122f},{.608f,1.100f,.068f,.074f,.082f}};
 if(ram){
  body[4].down=.280f;body[5].w=.188f;body[5].down=.286f;body[6].w=.152f;body[6].down=.245f;
  body[7].w=.126f;body[7].down=.190f;body[8].w=.102f;body[8].down=.140f;body[9].w=.078f;
 }
 if(kid)for(int i=0;i<10;i++){
  // Short and light, on legs that look long.
  Station &s=body[i];s.x*=.88f;s.w*=.88f;if(i<7){s.down*=.74f;}else{s.w*=.94f;s.down*=.82f;s.up*=.92f;s.z-=.02f*(i-6);}
 }
 Plan plan={body,7,10,
  // joint x, y, z, three bones, lean, half widths, depth
  {-.325f,.104f,.745f,.27f,.30f,.235f,.17f,{.104f,.068f,.045f,.032f,.037f},1.70f},
  {.215f,ram?.098f:.088f,.70f,.235f,.26f,.215f,.0f,{.086f,.056f,.045f,.032f,.037f},1.55f},
  Way::Hoof,.42f,kid?.44f:.50f,kid?.230f:.267f,1.28f,.38f};
 if(kid)for(int i=0;i<2;i++){Leg &l=i?plan.fore:plan.hind;l.x*=.88f;l.y*=.88f;for(float &r:l.r)r*=.88f;}
 if(!foldBody&&resting>0){
  Leg &h=plan.hind,&f=plan.fore;const float r=resting;
  h.z+=.03f*r;h.upper-=.04f*r;h.middle-=.06f*r;h.cannon-=.05f*r;h.sprawl=-.34f*r;h.deep-=.25f*r;h.y-=.016f*r;
  f.z+=.04f*r;f.upper-=.07f*r;f.middle-=.06f*r;f.cannon-=.04f*r;f.sprawl=-.34f*r;
 }
 Beast b=begin(20,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 if(b.close)b.legSides=8;
 // It bounces off all fours when it hurries.
 b.bob+=b.ride*(.012f*b.move.wave(2,.62f)*b.move.trot*(1-b.move.gallop)+.028f*b.move.wave(1,.80f)*b.move.gallop);
 const V fur=rgb(kid?0xa58561:male?0x8b7259:0xa0825f),back=fur*.76f,belly=rgb(0xe0d4bd),dark=rgb(kid?0x6b5038:male?0x37291f:0x4f3b2b),black=rgb(0x211b1a);
 auto coat=[&](const Spot &s){
  V c=mix(fur,back,edge(.45f,1.f,s.top)*.6f);
  c=mix(c,dark,edge(.92f,1.f,s.top)*.55f);
  c=c*(1+.12f*edge(.35f,-.22f,s.top)*edge(.66f,.56f,s.u));
  // The dark stripe low on the side parts the coat from the pale belly.
  const float trunk=edge(.66f,.58f,s.u)*edge(-.46f,-.38f,s.x);
  c=mix(c,dark,(kid?.45f:.85f)*trunk*edge(-.26f,-.46f,s.top)*edge(-.80f,-.68f,s.top)*edge(-.27f,-.17f,s.x)*edge(.15f,.05f,s.x));
  c=mix(c,belly,trunk*edge(-.66f,-.80f,s.top));
  c=mix(c,belly,edge(-.445f,-.49f,s.x)*edge(.55f,.1f,s.top)*.85f);
  // Darker down the front of the chest.
  c=mix(c,dark,(ram?.60f:.25f)*edge(.58f,.68f,s.u)*edge(-.45f,-.95f,s.top)*edge(.96f,.80f,s.u));
  return c*(.93f+.14f*blot(s.x,s.y,s.z,.10f));
 };
 hide(b,a.x,a.y,a.heading,a.id,coat);
 // Hooves and tail are small: fewer corners do.
 Beast plain=b;plain.close=false;
 plan.fore.upper-=.45f*b.dip;plan.fore.middle-=.25f*b.dip;
 legs(b,coat,[&](const Spot &s,int i,int){
  V c=mix(fur,dark,edge(.25f,.54f,s.u)*(.80f+.20f*s.top));
  // A pale line runs down the back of each lower leg.
  c=mix(c,belly,.60f*edge(-.55f,-.95f,s.top)*edge(.55f,.68f,s.u)*edge(.97f,.9f,s.u));
  if(i<0)c=mix(c,belly,.55f*(1-b.rest)*edge(-.55f,-.95f,s.top)*edge(.40f,.22f,s.u));
  return c;
 },[&](int,int,const Leg &l){hoof(plain,l,true,black,dark*.8f,1.06f);});
 Tail t={.135f,.35f,1.1f,.034f,.028f,.25f,.20f,3.3f};t.rise+=.6f*b.move.gallop;
 tail(plain,t,[&](const Spot &s){return mix(mix(back,dark,edge(.2f,.8f,s.u)),belly,edge(.0f,-.6f,s.top));});
 {
  Head head(b);
  Station skull[]={{-.070f,-.010f,.044f,.048f,.060f},{-.012f,.010f,.073f,.070f,.080f},{.055f,.014f,.079f,.070f,.088f},{.120f,.000f,.063f,.057f,.080f},{.182f,-.016f,.053f,.045f,.061f},{.232f,-.024f,.050f,.040f,.052f},{.264f,-.028f,.038f,.030f,.038f}};
  if(kid)for(Station &s:skull){if(s.x>.05f)s.x=.05f+(s.x-.05f)*.82f;if(s.x<.10f)s.up*=1.12f;}
  const float lip=skull[6].x;
  shell(b,skull,7,[&](const Spot &s){
   V c=mix(fur,back,edge(.3f,.95f,s.top)*.6f);
   c=mix(c,dark,(ram?.42f:.22f)*edge(.08f,.20f,s.x)*edge(.1f,.8f,s.top));
   c=mix(c,belly,.60f*edge(-.30f,-.80f,s.top)*edge(.0f,.10f,s.x));
   // A soft pale ring round the eye.
   c=mix(c,belly,.40f*edge(.05f,.0f,ab(s.x-.078f))*edge(.5f,.0f,ab(s.top-.25f)));
   return mix(c,mix(belly,fur,.35f),edge(lip-.055f,lip-.02f,s.x)*edge(.55f,-.1f,s.top)*.8f);
  },12,12);
  almond(b,{.074f,kid?.067f:.066f,.030f},kid?.027f:.0235f,rgb(0xb87d31),back,.32f,.70f,.16f);
  nose(b,lip-.004f,-.018f,.025f,.018f,black);
  line(b,{lip+.001f,.010f,-.046f},{lip-.036f,.047f,-.044f},.0030f,black);line(b,{lip-.036f,.047f,-.044f},{lip-.080f,.051f,-.036f},.0030f,mix(dark,black,.5f));
  ear(b,{-.028f,.060f,.036f},{-.075f,.185f,.068f},.040f,back,rgb(0xa58a6a),0,.35f,.55f);
  const float len=a.self.horn/mx(.05f,a.k);
  if(len>0)for(int j=-1;j<=1;j+=2){
   if(male)ibexHorn(b,pos(.008f,j*.036f,.052f),j,len,.016f+.027f*mn(1,len),int(4+6.9f*mn(1,len)),1.75f,rgb(0x40352d),rgb(0x8d7b67));
   else ibexHorn(b,pos(.004f,j*.034f,.058f),j,len,.0175f,1,.95f,rgb(0x3f342c),rgb(0x85735f));
  }
  if(ram){
   // The small beard sways with the steps.
   const V down=axisZ*-1.f+axisX*(-.35f+.25f*b.move.wave(2,.1f));
   if(b.near)for(int i=0;i<3;i++)lock(pos(.195f-.028f*i,(i-1)*.012f,-.066f-.006f*i),axisZ*-1.f-axisX*.1f,down,.105f-.012f*i,.024f,dark*(1.06f+.06f*i),b.close?4:3);
   else rod(pos(.17f,0,-.06f),pos(.14f,0,-.165f),b.k*.026f,0,dark,3);
  }
 }
 sexed(b,-.325f,.55f,.46f,fur);
}
}
