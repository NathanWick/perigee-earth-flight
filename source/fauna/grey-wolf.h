#pragma once
// Grey wolf. Long legs, deep narrow chest, a thick ruff and a level back.
// Foxes and dogs can start from this file: the fur tufts below lie on
// whatever skin was drawn last, so they bend with it and never float.
namespace beasts {
// A copy of the skin that hide, tail or shell has just drawn. r counts its
// rings, i goes round it: 0 left, .25 top, .5 right, .75 underneath.
struct GreyWolfSkin {
 V p[ringsMost][sidesMost];Spot spot[ringsMost][sidesMost];int n=0,sides=0;float k=1;
 void take(const Beast &b){
  n=sleeve.n;sides=sleeve.sides;k=b.k;
  for(int r=0;r<n;r++)for(int i=0;i<=sides;i++){p[r][i]=sleeve.p[r][i];spot[r][i]=sleeve.at[r][i];}
 }
 V at(float r,float i)const{
  i=(i-fl(i))*sides;const int a=int(mx(0,mn(n-2,fl(r)))),c=int(mn(sides-1,fl(i)));
  const float u=r-a,v=i-c; // Beyond the last ring it runs straight on.
  return mix(mix(p[a][c],p[a+1][c],u),mix(p[a][c+1],p[a+1][c+1],u),v);
 }
 V out(float r,float i)const{
  r=mx(.5f,mn(n-1.5f,r));
  return norm(cross(at(r,i+.04f)-at(r,i-.04f),at(r+.5f,i)-at(r-.5f,i)));
 }
 const Spot &place(float r,float i)const{
  i-=fl(i);return spot[int(mx(0,mn(n-1,r+.5f)))][int(mn(sides,i*sides+.5f))];
 }
};
GreyWolfSkin greyWolfSkin;
// One pointed tuft, lying on the skin from ring r. way is +1 along the rings
// or -1 against them, turn leans it round the body. The tip stands off by lift.
template<class Paint> void greyWolfTuft(float r,float i,float way,float len,float w,float lift,float turn,float shade,Paint paint){
 const GreyWolfSkin &s=greyWolfSkin;const float k=s.k;
 const float r0=mx(0,mn(s.n-1.01f,r));V d=s.at(r0+.5f,i)-s.at(r0-.5f,i);
 // Never far past the rings that are close together inside a bent joint.
 const float bit=way*mn(3.5f,len*k/mx(.004f*k,root(dot(d,d))));
 V c[3],n[3];
 for(int j=0;j<3;j++){
  const float u=j*.5f,a=r+bit*u,e=i+turn*u;
  n[j]=s.out(a,e);c[j]=s.at(a,e)+n[j]*(k*(lift*u*(.5f+.5f*u)-.003f));
 }
 const V ink=paint(s.place(r,i)),end=paint(s.place(r+bit,i+turn))*shade;
 const V side=norm(cross(n[1],c[2]-c[0]));
 Corner row[2][3];
 for(int j=0;j<2;j++){
  const float h=w*k*(j?1:.72f);const V col=mix(ink,end,j*.5f);
  for(int e=0;e<3;e++)row[j][e]=bead(c[j]+side*(h*(1-e))+n[j]*(h*(e==1?.12f:-.45f)),sheen(norm(n[j]+side*(.5f*(1-e))),col));
 }
 const Corner tip=bead(c[2],sheen(n[2],end));
 for(int e=0;e<2;e++){soft(row[0][e],row[0][e+1],row[1][e]);soft(row[0][e+1],row[1][e+1],row[1][e]);soft(row[1][e],row[1][e+1],tip);}
}
// An upright ear with a real hollow. base and tip are for the left one.
void greyWolfEar(const Beast &b,V base,V tip,float w,V outer,V inner,float forward){
 static constexpr float at[]={0,.25f,.5f,.75f,.92f,1},wide[]={.86f,1,.88f,.58f,.28f,.07f};
 for(int j=-1;j<=1;j+=2){
  const float t=b.idle.twitch(j),back=b.move.gallop,tall=tip.z-base.z,k=b.k;
  const V p=pos(base.x,j*base.y,base.z),q=pos(tip.x-.35f*back*tall-.18f*t*w,j*(tip.y+.35f*t*w),tip.z-.12f*back*tall-.12f*t*w);
  const V f=norm(q-p);V face=axisX*(forward/k)+axisY*(j*root(1-forward*forward)/k);face=norm(face-f*dot(face,f));
  if(b.far){rod(p,q,k*w*.8f,0,outer,3);continue;}
  const V side=cross(face,f);const int n=b.close?6:4;
  open(b.close?8:6);
  for(int i=0;i<=n;i++){
   const float u=float(i)/n,s=w*curve(wide,at,6,u);
   ring(mix(p,q,u),side*k,face*k,s,-.12f*s,.50f*s,{u,0,0,0,0,0});
  }
  stitch([&](const Spot &s){return mix(outer,inner*mix(.72f,1,s.u),edge(.1f,.5f,s.top)*edge(1,.80f,s.u));});
 }
}
// A foot with four toes in one skin: the front edge and the top are drawn in
// between the toes.
void greyWolfPaw(const Beast &b,const Leg &l,V fur,V claw){
 const float r=l.r[4]*1.40f;const int n=b.close?12:8;
 static constexpr float X[]={-.72f,-.25f,.50f,1.15f,1.62f},H[]={.55f,1.18f,1.06f,.78f,.30f},Y[]={.45f,.80f,1.02f,1.08f,.84f};
 Corner row[2][13];const Corner heel=bead(pos(-.80f*r,0,.16f*r),sheen(norm(axisX*-1.f),fur*.9f));
 for(int i=0;i<5;i++){
  for(int e=0;e<=n;e++){
   const float a=PI*e/n,y=-cos1(a),toe=root(ab(sin1(TAU*(y+1)))),in=sm(1,3,i)*(1-toe);
   const float h=H[i]*root(mx(0,1-sq(sq(y))))*(1-.30f*in);
   const V v=pos((X[i]-(i>2?.42f*y*y+.26f*in:0))*r,y*Y[i]*r,h*r);
   const V m=norm(axisZ*(.35f+h)+axisY*(y*.9f)+axisX*(i<2?-.4f:i>3?.9f:.2f));
   row[i&1][e]=bead(v,sheen(m,fur*((1-.30f*in)*mix(.72f,1,sat(h*1.6f)))));
   if(i&&e){soft(row[!(i&1)][e-1],row[!(i&1)][e],row[i&1][e-1]);soft(row[!(i&1)][e],row[i&1][e],row[i&1][e-1]);}
   if(!i&&e)soft(heel,row[0][e],row[0][e-1]);
  }
 }
 const Corner front=bead(pos(1.45f*r,0,.05f*r),sheen(norm(axisX),fur*.5f));
 for(int e=1;e<=n;e++)soft(front,row[0][e-1],row[0][e]);
 if(b.close)for(int j=0;j<4;j++){
  const float y=(j-1.5f)*.5f;
  rod(pos((1.52f-.42f*y*y)*r,y*.92f*r,.36f*r),pos((1.80f-.42f*y*y)*r,y*.95f*r,.05f*r),b.k*.10f*r,0,claw,3);
 }
}
void draw4(const Call &a){
 // 1 for a pup, 0 once it has its grown shape.
 const float pup=1-sm(.10f,.34f,a.self.age),heft=mix(a.self.male()?1.f:.91f,.88f,pup);
 static constexpr Station grown[]={
  {-.50f,.597f,.066f,.060f,.075f},{-.43f,.612f,.114f,.106f,.130f},{-.30f,.617f,.122f,.113f,.140f},{-.10f,.610f,.112f,.115f,.122f},
  {.10f,.595f,.128f,.132f,.180f},{.295f,.601f,.130f,.149f,.208f},
  {.385f,.640f,.132f,.144f,.197f},{.455f,.690f,.130f,.132f,.178f},{.53f,.745f,.116f,.112f,.148f},{.60f,.790f,.094f,.084f,.110f}};
 const float low=.10f*pup;
 Station body[10];
 for(int i=0;i<10;i++){
  body[i]=grown[i];body[i].z-=low;
  const float n=i>5?1:i==5?.5f:0,f=mix(1,heft,n);
  body[i].w*=f;body[i].up*=f;body[i].down*=mix(f,.76f,i>3?.6f*pup:0);
  body[i].x=body[i].x*(1-.10f*pup)-.02f*pup*n;
 }
 const float hs=(.63f-low)/.63f,fs=(.59f-low)/.59f,bone=1+.14f*pup;
 Plan plan={body,6,10,
  {-.33f*(1-.1f*pup),.062f,.63f-low,.255f*hs,.265f*hs,.175f*hs,.24f,{.070f,.048f*bone,.028f*bone,.023f*bone,.027f*bone},1.62f},
  {.232f*(1-.18f*pup),.070f,.59f-low,.215f*fs,.255f*fs,.135f*fs,.0f,{mix(.060f,.052f,pup),.038f*bone,.029f*bone,.024f*bone,.027f*bone},mix(1.75f,1.5f,pup)},
  Way::Paw,.75f,.20f,mix(.255f,.180f,pup),.95f};
 Beast b=begin(4,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 // On the move it carries its head lower, near the line of its back.
 for(int i=6;i<10;i++){const float f=sq((i-5)*.25f);body[i].z-=.060f*f*b.move.go;body[i].x+=.018f*f*b.move.go;}
 // From afar the thighs are plain rods: keep them inside the flanks.
 if(b.far){plan.hind.r[0]*=.80f;plan.hind.y*=.9f;plan.fore.r[0]*=.72f;plan.fore.y*=.68f;}
 const V down=rgb(0x6b5f55); // A pup's dark first coat.
 const V grey=mix(rgb(0x8d877d),down,.75f*pup),dark=mix(rgb(0x43434a),rgb(0x4a423d),pup),tan=mix(rgb(0xa98a68),rgb(0x85694f),.7f*pup),
  pale=mix(rgb(0xd8cbb5),rgb(0xa39079),.7f*pup),black=rgb(0x1b191b);
 auto coat=[&](const Spot &s){
  // Dark saddle, warm flanks, pale below.
  const float n=.55f*(blot(s.x*.6f,s.y,s.z,.07f)-.5f);
  V c=mix(grey,dark,.80f*edge(.15f,.85f,s.top+n));
  c=mix(c,tan,.55f*edge(.35f,-.1f,s.top+n)*edge(-.80f,-.3f,s.top));
  c=mix(c,pale,edge(-.35f,-.80f,s.top+n));
  // A light band behind the cape, then the pale throat.
  c=mix(c,pale,.20f*edge(.02f,.10f,s.x+.12f*s.top)*edge(.24f,.14f,s.x+.12f*s.top)*edge(-.4f,.1f,s.top));
  c=mix(c,pale,.75f*edge(.34f,.50f,s.x)*edge(.10f,-.45f,s.top+n));
  return c*(.86f+.28f*blot(s.x*.5f,s.y,s.z,.05f,3));
 };
 hide(b,a.x,a.y,a.heading,a.id,coat);
 if(b.near){
  greyWolfSkin.take(b);const float last=greyWolfSkin.n-1.f,fluff=1-.45f*pup;
  // The ruff: overlapping rows all round the neck. Then shorter guard hair.
  const int rows=b.close?6:4,round=b.close?14:7;
  for(int j=0;j<rows;j++)for(int i=0;i<round;i++){
   const float u=mix(.70f,.990f,float(j)/(rows-1)),q=(i+.5f*(j&1))/round,e=rand1(j*31+i*7+5);
   const float under=.5f-.5f*sin1(TAU*q);
   greyWolfTuft(u*last,q,-1,(.115f+.035f*e+.02f*under)*fluff*heft,b.close?.025f:.046f,(.016f+.016f*e+.010f*under)*fluff*heft,(e-.5f)*.03f,.84f+.26f*rand1(j*17+i*13+3),coat);
  }
  const int lines=b.close?7:4,across=b.close?8:4;
  for(int j=0;j<lines;j++)for(int i=0;i<across;i++){
   const float e=rand1(j*23+i*11+91),u=mix(.10f,.66f,(j+.4f*(e-.5f))/(lines-1)),q=.25f+((i+.5f*(j&1)+.25f)/across-.5f)*.60f;
   greyWolfTuft(u*last,q,-1,(.105f+.045f*e)*fluff,b.close?.024f:.042f,.006f+.005f*e,(e-.5f)*.03f,.90f+.18f*rand1(j*19+i*5+7),coat);
  }
 }
 // legs() has drawn one skin down to the hock when it asks for the first
 // colour of a leg, so a copy is taken then and used once the foot is there.
 bool taken=false;
 const V stocking=mix(tan,pale,.62f);
 auto limb=[&](const Spot &s,int i,int){
  if(b.near&&!taken){greyWolfSkin.take(b);taken=true;}
  V c=mix(mix(grey,dark,.22f),mix(grey,tan,.75f),edge(b.far?-.1f:.12f,.42f,s.u));
  c=mix(c,stocking,edge(.26f,.68f,s.u));
  c=mix(c,pale,.55f*edge(.1f,-.8f,s.top)*edge(.1f,.3f,s.u));
  // Many wolves have a dark stripe down the front of the foreleg.
  if(i>0)c=mix(c,dark,.42f*edge(.45f,.95f,s.top)*edge(.25f,.40f,s.u)*edge(.85f,.65f,s.u));
  return c*(.90f+.20f*blot(s.x,s.y,s.z,.05f,3));
 };
 legs(b,coat,limb,[&](int i,int j,const Leg &l){
  greyWolfPaw(b,l,stocking,black);
  if(!b.near)return;
  auto paint=[&](const Spot &s){return limb(s,i,j);};
  // Its last ring only carries the light on to the lower leg.
  const int h=greyWolfSkin.n-2;
  // Longer hair on the outside and down the back of thigh and forearm.
  const int rows=b.close?i>0?3:4:2,round=3;
  for(int q=0;q<rows;q++)for(int e=0;e<round;e++){
   const float v=rand1(q*7+e*15+i+23),out=(e+.5f*(q&1))/round*.42f-.30f; // From the back round to the front.
   greyWolfTuft(mix(.10f,i>0?.36f:.50f,float(q)/(rows-1))*h+.4f*v,j>0?out:.5f-out,1,(i>0?.070f:.090f)*(1-.4f*pup)*(1-.6f*b.rest),b.close?.020f:.032f,.006f+.007f*v+(e?0:.008f),0,.92f+.16f*v,paint);
  }
  taken=false;
 });
 auto brush=[&](const Spot &s){
  V c=mix(mix(grey,dark,.75f*edge(-.2f,.7f,s.top)),mix(tan,pale,.5f),.7f*edge(.1f,-.7f,s.top));
  return mix(c,black,edge(.74f,.90f,s.u));
 };
 tail(b,{mix(.47f,.33f,pup),-1.18f+.8f*b.move.gallop+.45f*b.move.trot,.26f,.036f,mix(.058f,.040f,pup),.42f,.12f,1.6f},brush);
 if(b.near){
  greyWolfSkin.take(b);const float last=greyWolfSkin.n-1.f;
  const int rows=b.close?5:3,round=b.close?6:4;
  for(int j=0;j<rows;j++)for(int i=0;i<round;i++){
   const float u=mix(.10f,.93f,float(j)/(rows-1)),e=rand1(j*13+i*29+41);
   greyWolfTuft(u*last,(i+.5f*(j&1))/round,1,(.095f+.035f*e)*(1-.4f*pup),b.close?.026f:.038f,(.013f+.012f*e)*(1-.5f*pup),(e-.5f)*.06f,.84f+.3f*rand1(j*7+i*3+61),brush);
  }
 }
 {
  Head head(b);
  // A broad brow, a clear stop, then a strong straight muzzle. A pup has a
  // round skull and a short blunt muzzle.
  static constexpr Station wolf[]={{-.085f,-.002f,.066f,.064f,.076f},{-.025f,.014f,.106f,.082f,.096f},{.038f,.014f,.105f,.076f,.098f},{.085f,-.004f,.077f,.054f,.080f},{.125f,-.020f,.057f,.045f,.061f},{.180f,-.026f,.050f,.042f,.053f},{.224f,-.028f,.044f,.038f,.046f},{.246f,-.030f,.031f,.027f,.032f}};
  static constexpr Station cub[]={{-.095f,.004f,.082f,.076f,.086f},{-.032f,.022f,.129f,.110f,.114f},{.036f,.024f,.133f,.107f,.118f},{.084f,-.002f,.102f,.072f,.096f},{.112f,-.028f,.069f,.045f,.066f},{.138f,-.037f,.056f,.037f,.051f},{.156f,-.039f,.046f,.032f,.042f},{.167f,-.040f,.033f,.024f,.030f}};
  Station skull[8];const float broad=mix(a.self.male()?1.f:.95f,1,pup);
  for(int i=0;i<8;i++){
   const Station &p=wolf[i],&q=cub[i];
   skull[i]={mix(p.x,q.x,pup),mix(p.z,q.z,pup),mix(p.w*broad,q.w,pup),mix(p.up,q.up,pup),mix(p.down,q.down,pup)};
  }
  auto at=[&](V p,V q){return mix(p,q,pup);};
  const V mask=mix(grey,dark,.30f);
  auto face=[&](const Spot &s){
   V c=mix(grey,dark,.60f*edge(.30f,.9f,s.top)*edge(.13f,.03f,s.x));
   c=mix(c,tan,.50f*edge(.09f,.15f,s.x)*edge(.1f,.8f,s.top));
   // White cheeks and lips under a grey mask, a light spot over each eye.
   c=mix(c,pale*1.08f,edge(.04f,-.38f,s.top+.8f*s.x-.10f));
   c=mix(c,pale,.40f*(1-pup)*edge(.028f,.010f,ab(s.x-.062f))*edge(.030f,.012f,ab(ab(s.y)-.040f))*edge(.3f,.6f,s.top));
   return c*(.93f+.14f*blot(s.x,s.y,s.z,.04f));
  };
  shell(b,skull,8,face,15,14);
  if(b.near){
   greyWolfSkin.take(b);
   // Dark lips, painted on the muzzle's own skin from the chin to the cheek.
   const GreyWolfSkin &m=greyWolfSkin;const int steps=b.close?8:4;
   for(int j=-1;j<=1;j+=2){
    Corner A,B;
    for(int i=0;i<=steps;i++){
     const float u=float(i)/steps,r=mix(.985f,mix(.61f,.65f,pup),u)*(m.n-1),low=-.088f+.022f*sm(.7f,1,u),wide=.010f*(1-.75f*u);
     const float p=j>0?low:.5f-low,q=j>0?low-wide:.5f-low+wide;
     Corner C=bead(m.at(r,p)+m.out(r,p)*(b.k*.0018f),sheen(m.out(r,p),black)),D=bead(m.at(r,q)+m.out(r,q)*(b.k*.0018f),sheen(m.out(r,q),black));
     if(i){soft(A,B,C);soft(B,D,C);}
     A=C;B=D;
    }
   }
   // Cheek fur sweeps back over the ruff.
   const float last=greyWolfSkin.n-1.f;
   const int rows=b.close?3:2,each=b.close?5:3;
   for(int j=-1;j<=1;j+=2)for(int r=0;r<rows;r++)for(int i=0;i<each;i++){
    const float e=rand1(r*9+i*5+77),v=mix(-.23f,.06f,(i+.4f*(r&1))/(each-.6f)),q=j>0?v:.5f-v;
    greyWolfTuft(mix(.12f,.36f,float(r)/(rows-1))*last,q,-1,(.078f+.026f*e)*(1-.45f*pup)*heft,b.close?.020f:.028f,(.022f+.012f*e)*(1-.5f*pup),-j*.03f,.86f+.2f*e,face);
   }
  }
  const V look=at({.081f,.054f*broad,.026f},{.094f,.064f,.020f});
  eye(b,look.x,look.y,look.z,mix(.0235f,.0275f,pup),mix(rgb(0xd09a3c),rgb(0x7f93a3),pup),mix(mask,dark,.75f),1,mix(.91f,.86f,pup),mix(.48f,.62f,pup));
  nose(b,mix(.247f,.168f,pup),mix(-.012f,-.024f,pup),mix(.0245f,.021f,pup),mix(.0205f,.017f,pup),black);
  greyWolfEar(b,at({-.020f,.056f,.056f},{-.020f,.080f,.074f}),at({-.034f,.088f,.166f},{-.034f,.118f,.156f}),.046f,mask,mix(rgb(0xc2ab92),pale,.3f),.80f);
 }
 sexed(b,-.46f,.52f-low,.55f,grey);
}
}
