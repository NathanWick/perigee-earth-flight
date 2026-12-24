#pragma once
// Lion. Deep chest, thick forelegs, level back, broad muzzle, tufted tail.
// The other big cats can start from this file: change the stations, the coat
// and the skull, and leave out the mane. lionPatch lays rosettes on the skin.
namespace beasts {
// A flat pointed tuft with a raised middle. It costs far less than lock(), so
// many of them can overlap. out is away from the skin, low the ground's height.
void lionTuft(V p,V dir,V fall,V out,float len,float r,V root0,V tip,float k,float low,int steps=4,float curl=0){
 V d0=norm(dir),d1=norm(fall),o=norm(out);Corner last[3]={},now[3]={};
 for(int i=0;i<=steps;i++){
  const float v=float(i)/steps;V d=norm(d0*(1-v)+d1*v);
  V side=norm(cross(d,o)),up=norm(cross(side,d));
  if(dot(up,o)<0)up=up*-1.f;
  const V col=mix(root0,tip,sm(0,.75f,v));
  if(!foldBody&&p.z<low)p.z=low;
  if(i==steps){
   Corner c=bead(p,sheen(up,col));
   soft(last[0],last[1],c);soft(last[1],last[2],c);break;
  }
  const float w=k*r*(.80f+.95f*v*(1-v))*(1-v*root(v));
  now[0]=bead(p+side*w-up*(.22f*w),sheen(norm(up+side*.75f),col*.78f));
  now[1]=bead(p+up*(.30f*w),sheen(up,col*1.12f));
  now[2]=bead(p-side*w-up*(.22f*w),sheen(norm(up-side*.75f),col*.78f));
  if(i)for(int j=0;j<2;j++){soft(last[j],last[j+1],now[j]);soft(last[j+1],now[j+1],now[j]);}
  for(int j=0;j<3;j++)last[j]=now[j];
  p=p+(d+side*(curl*sin1(PI*1.4f*v)))*(len*k/steps);
 }
}
// A place on the skin of the trunk: x along it, a around it from the top.
V lionSkin(const Beast &b,float x,float a,float off){
 const Plan &q=b.plan;const Station *s=q.body;const int n=q.torso;
 float at[24],X[24],Z[24],W[24],U0[24],D[24];
 for(int i=0;i<n;i++){at[i]=X[i]=s[i].x;Z[i]=s[i].z;W[i]=s[i].w;U0[i]=s[i].up;D[i]=s[i].down;}
 const float w=curve(W,at,n,x)*(1+.012f*b.idle.breath*(1-b.move.go))*(1+.10f*b.rest)+off;
 const float t=cos1(a),y=sin1(a),h=(t>0?curve(U0,at,n,x):curve(D,at,n,x))+off;
 const float box=1/mx(.62f,root(root(sq(sq(y))+sq(sq(t))))),g=mix(1,box,q.flat);
 return trunk(b,x,curve(Z,at,n,x)+h*t*g)+axisY*(w*y*g);
}
// A soft-edged patch that lies on the trunk and bends with it. r is its half
// length, and tall its height as a part of that.
void lionPatch(const Beast &b,float x,float a,float r,float tall,V col,V rim,int n=7,float off=.008f){
 const float round=.16f;V m=lionSkin(b,x,a,off);
 V o=norm(m-trunk(b,x,b.plan.body[2].z));Corner c=bead(m,sheen(o,col)),last={};
 for(int i=0;i<=n;i++){
  const float t=TAU*(i%n)/n,wob=1+.12f*sin1(2*t+x*41+a*9);
  V p=lionSkin(b,x+r*wob*cos1(t),a+r*tall*wob*sin1(t)/round,off*.7f);
  Corner e=bead(p,sheen(o,rim));if(i)soft(c,last,e);last=e;
 }
}
// A broad paw in one skin: the front edge swells into four toes. A paw() with
// an oval for each toe takes twice the corners.
void lionPaw(const Beast &b,const Leg &l,V fur,V dark,float size=1){
 const float r=l.r[4]*size*1.25f;const bool toes=b.close&&!crowdLOD;
 static constexpr float X[]={-.98f,-.35f,.65f,1.25f,1.62f,1.78f},W[]={.55f,.92f,1.08f,1.18f,1.08f,.82f},Z[]={.60f,.68f,.58f,.48f,.42f,.38f},H[]={.45f,.74f,.68f,.58f,.44f,.24f};
 open(toes?16:b.near?8:5);
 for(int i=0;i<6;i+=toes||i==4?1:2){
  ring(pos(X[i]*r,0,Z[i]*r),axisY,axisZ,W[i]*r,H[i]*r,Z[i]*r*.98f,{i/5.f,X[i]*r,0,Z[i]*r,0,0});
  if(toes&&i>2)for(int e=0;e<=16;e++){
   const int q=e%16;const float in=(i-2)*.33f;
   if(q<=8){
    if(q%2==0)sleeve.p[sleeve.n-1][e]=sleeve.p[sleeve.n-1][e]-axisX*(.13f*r*in)-axisZ*(.12f*r*in*sin1(PI*q/8));
    else sleeve.p[sleeve.n-1][e]=sleeve.p[sleeve.n-1][e]+axisX*((q==3||q==5?.10f:-.12f)*r*in);
    sleeve.at[sleeve.n-1][e].u=q%2?0:in;
   }else sleeve.at[sleeve.n-1][e].u=0;
  }else for(int e=0;e<=sleeve.sides;e++)sleeve.at[sleeve.n-1][e].u=0;
 }
 stitch([&](const Spot &q){return mix(fur*mix(.76f,1,sm(-.8f,.1f,q.top)),dark,.38f*q.u);});
}
// A short round ear, dark behind and pale inside. The left one is given.
void lionEar(const Beast &b,V base,V tip,float w,V outer,V inner){
 for(int j=-1;j<=1;j+=2){
  const float t=b.idle.twitch(j),back=.03f*b.move.gallop,k=b.k;
  V p=pos(base.x,j*base.y,base.z),q=pos(tip.x-back-.12f*t*w,j*(tip.y+.3f*t*w),tip.z-.1f*t*w);
  V d=q-p,f=norm(d);const float len=root(dot(d,d))/k;
  V face=norm(axisX*.84f+axisY*(j*.52f));face=norm(face-f*dot(face,f));V side=cross(face,f);
  if(b.far){rod(p,mix(p,q,.75f),k*w,k*w*.45f,outer,4);continue;}
  const int n=b.close?6:4;open(b.close?10:7);
  for(int i=0;i<=n;i++){
   const float u=float(i)/n,s=w*mx(.05f,(.86f+.50f*u*(1-u))*root(mx(0,1-sq(sq(u)))));
   ring(p+f*(k*len*u)-face*(k*.30f*w*sin1(PI*u*.95f)),side*k,face*k,s,s*.16f,s*.46f,{u,0,0,0,0,0});
   // Press the front in, so it is a cup.
   for(int e=0;e<=sleeve.sides;e++){const Spot &a=sleeve.at[sleeve.n-1][e];if(a.top>.2f)sleeve.p[sleeve.n-1][e]=sleeve.p[sleeve.n-1][e]-face*(k*s*.34f*a.top*sin1(PI*mn(1,.15f+u)));}
  }
  stitch([&](const Spot &s){return mix(outer,inner*mix(.62f,1,ab(s.side)),sm(.05f,.45f,s.top)*sm(1.f,.90f,s.u));});
 }
}
void draw16(const Call &a){
 const bool cub=a.self.young(),maned=a.self.male()&&a.self.grown>.45f;
 // A young male's mane fills in with the years.
 const float full=maned?mix(.45f,1,sm(.45f,1,a.self.grown)):0,big=maned?.5f+.5f*full:0;
 Station body[]={
  {-.62f,.700f,.060f,.065f,.085f},{-.54f,.708f,.128f,.112f,.155f},{-.37f,.698f,.158f,.135f,.190f},{-.11f,.678f,.150f,.152f,.195f},
  {.14f,.660f,.170f+.010f*big,.178f,.220f+.010f*big},{.33f,.672f,.165f+.018f*big,.180f+.012f*big,.225f+.020f*big},{.46f,.720f,.146f+.034f*full,.155f+.035f*full,.190f+.050f*full},
  {.555f,.785f,.136f+.044f*full,.148f+.034f*full,.166f+.040f*full},{.635f,.845f,.122f,.124f,.134f}};
 Plan plan={body,7,9,
  {-.37f,.071f,.715f,.305f,.295f,.195f,.36f,{.098f,.069f,.044f,.039f,.046f},1.95f,.016f},
  {.29f,.080f,.680f,.280f,.275f,.160f,.0f,{.088f,.064f,.050f,.046f,.054f},1.80f,.012f},
  Way::Paw,.8f,.20f,.335f,1.02f,.12f};
 if(cub){
  // Short in the back, round in the belly, thick in the leg.
  const Station small[]={{-.50f,.690f,.065f,.070f,.090f},{-.43f,.700f,.130f,.115f,.165f},{-.29f,.690f,.158f,.140f,.215f},{-.08f,.675f,.162f,.155f,.225f},
   {.12f,.670f,.162f,.165f,.220f},{.27f,.680f,.155f,.165f,.210f},{.37f,.720f,.134f,.140f,.175f},{.45f,.780f,.114f,.118f,.132f},{.515f,.840f,.100f,.100f,.106f}};
  for(int i=0;i<9;i++)body[i]=small[i];
  plan.hind.x=-.29f;plan.fore.x=.22f;plan.headLength=.35f;
  for(int i=0;i<5;i++){if(i){plan.hind.r[i]*=1.05f;plan.fore.r[i]*=1.05f;}}
 }
 Beast b=begin(16,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 const V tawny=cub?rgb(0xcfa066):rgb(0xcb934f),back=cub?rgb(0xa97a46):rgb(0xa8733a),cream=rgb(0xf3e2c2),dark=rgb(0x35211a),brown=rgb(0x5b3722);
 const V gold=rgb(0xc88a42),auburn=rgb(0x8d4d24),umber=rgb(0x432518);
 auto coat=[&](const Spot &s){
  const float n=blot(s.x,s.y,s.z,.13f)-.5f;
  V c=mix(tawny,back,.70f*edge(.35f,1.f,s.top+.3f*n));
  c=mix(c,cream,mix(.88f,.50f,edge(.60f,.75f,s.u))*edge(-.42f,-.95f,s.top+.2f*n));
  if(cub)c=mix(c,brown,.10f*edge(.52f,.70f,n+.5f)*edge(-.8f,-.2f,s.top));
  if(maned){
   // Under the locks the skin of the neck is mane too.
   const float from=.33f-.10f*ab(s.top)+.10f*n;
   c=mix(c,mix(umber,auburn,.55f*edge(.45f,.62f,s.x)),edge(from,from+.10f,s.x));
  }
  return c*(.95f+.10f*blot(s.x,s.y,s.z,.07f));
 };
 hide(b,a.x,a.y,a.heading,a.id,coat);
 // The top of a limb turns a little from the light: lift it to match the flank.
 legs(b,[&](const Spot &s){return coat(s)*1.07f;},[&](const Spot &s,int i,int){
  V c=tawny;
  c=mix(c,cream,.30f*edge(-.1f,-.9f,s.top)*edge(.20f,.6f,s.u));
  c=mix(c,cream,.26f*edge(.72f,.95f,s.u));
  // Cubs keep their spots longest on the legs.
  if(cub)c=mix(c,brown,.26f*edge(.60f,.72f,blot(s.x*1.6f+i,s.y,s.z,.055f,3))*edge(.85f,.6f,s.u));
  return c;
 },[&](int,int,const Leg &l){lionPaw(b,l,mix(tawny,cream,.26f),dark,cub?1.05f:1.f);});
 if(cub&&b.close&&!crowdLOD)for(int i=0;i<8;i++)for(int j=0;j<6;j++){
  // Pale rosettes in staggered rows.
  const U h=hash(i*31+j*7+5);const float x=-.40f+.080f*(i+.5f*(j&1))+.018f*(rand1(h)-.5f);
  const V c=mix(tawny,brown,.42f);
  lionPatch(b,x,(j-2.5f)*.52f+.10f*(rand1(h+9)-.5f),.022f+.010f*rand1(h+4),.80f,c,mix(tawny,c,.45f),7);
 }
 const Tail wag={cub?.50f:.70f,-1.22f+.85f*b.move.gallop+.30f*b.move.trot,.95f,cub?.034f:.036f,cub?.022f:.023f,1.f,.16f,1.3f};
 V end=tail(b,wag,[&](const Spot &s){return mix(mix(tawny,back,.5f*edge(-.2f,.8f,s.top)),dark,edge(.90f,.99f,s.u)*(cub?.6f:1));});
 {
  // The black tuft carries on where the tail ends.
  float rise=wag.rise+wag.curl;if(b.rest>0)rise=mix(rise,0,b.rest);if(foldBody>0)rise=mix(rise,-.25f,foldBody);
  const float w=wag.wag*sin1(T*wag.rate+TAU*b.idle.seed-2.2f)*1.25f;
  V d=norm(axisX*(-cos1(rise)*cos1(w))+axisY*sin1(w)+axisZ*(sin1(rise)*cos1(w)));
  const float size=cub?.55f:1.f,L=.17f*size;
  V line0[6];float r[6];const float R[]={.022f,.036f,.044f,.040f,.026f,.006f};
  for(int i=0;i<6;i++){line0[i]=end+d*(b.k*L*(i*.2f-.12f))-axisZ*(.035f*size*sq(i*.2f));if(!foldBody)line0[i].z=mx(line0[i].z,b.z+.03f*b.k);r[i]=R[i]*size;}
  hose(line0,r,6,[&](const Spot &s){return cub?mix(brown,dark,s.u):mix(dark,umber,.6f*s.u);},b.close?8:b.near?6:4);
 }
 const int fine=crowdLOD||b.far?0:b.close?2:1;
 const float ground=b.z+.012f*b.k;
 if(maned){
  // Where the middle of the neck lies now, by the rule that hide() follows.
  const int n=plan.all,w=plan.torso-1;V c[9];
  for(int i=0;i<=w;i++)c[i]=trunk(b,body[i].x,body[i].z);
  float px=0,pz=0;
  for(int i=w+1;i<n;i++){
   const float f=float(i-w)/(n-1-w),t=b.bend*(.35f+.65f*f),dx=body[i].x-body[i-1].x,dz=body[i].z-body[i-1].z;
   px+=dx*cos1(t)+dz*sin1(t);pz+=dz*cos1(t)-dx*sin1(t);
   const float e=.62f*b.yaw*f*f;c[i]=c[w]+axisX*(px*cos1(e))+axisY*(px*sin1(e))+axisZ*pz;
  }
  const float K=1/b.k,run=b.move.wave(1,.45f)*(.25f+.5f*b.move.gallop)+.35f*b.move.wave(2,.2f)*b.move.trot*(1-b.move.gallop);
  // From the shoulders to the cheeks, each row lies over the one behind it.
  const int rows=fine==2?6:4,round=fine==2?15:fine?11:9;
  for(int i=0;i<rows;i++){
   const float v=float(i)/(rows-1),t=mix(4.95f,7.75f,v);const int s=int(mn(n-2,fl(t)));const float u=t-s;
   V m=mix(c[s],c[s+1],u),along=norm(c[s+1]-c[s]);
   V side=norm(axisY-along*dot(axisY,along)),up=cross(along,side);
   const float W=mix(body[s].w,body[s+1].w,u),H=mix(body[s].up,body[s+1].up,u),D=mix(body[s].down,body[s+1].down,u);
   for(int j=0;j<round;j++){
    const U h=hash(i*97+j*13+7);const float r1=rand1(h),r2=rand1(h+3);
    const float g=TAU*(j+.5f*(i&1)+.35f*(r1-.5f))/round,sn=sin1(g),cs=cos1(g);
    V o=norm(side*(sn/W)+up*(cs/(cs>0?H:D)));
    V p=m+side*(b.k*W*.93f*sn)+up*(b.k*(cs>0?H:D)*.93f*cs)-along*(b.k*.03f*(r2-.5f));
    // Over the crest it is swept back, at the side and chest it hangs.
    const float hang=sm(.75f,-.35f,cs),sway=.05f*sin1(T*1.1f+TAU*r1+v*3)+.30f*run*(.6f+.4f*r2);
    V dir=along*-1.f+o*(.42f+.40f*hang+.15f*r2+sway)-axisZ*(.35f*hang*K);
    V fall=along*(-1.f+.75f*hang)-axisZ*((1.35f*hang-.2f*sway)*K)+o*(.10f+.24f*hang)+side*(.45f*sn*(1-hang));
    // Dark towards the chest and shoulders, gold around the face.
    const float gild=sat(.10f+1.00f*v-.62f*sm(.35f,-.8f,cs)+.20f*(r1-.5f));
    V tip=mix(mix(umber,auburn,sm(0,.5f,gild)),gold,.85f*sm(.45f,1.05f,gild));
    const float len=(.185f+.055f*hang+.085f*r2)*(.35f+.65f*full);
    lionTuft(p,dir,fall,o,len,(fine==2?.070f:fine?.086f:.100f)*(.6f+.4f*full),tip*.62f,tip,b.k,ground,fine?3:2,.42f*(r1-.5f));
   }
  }
 }
 {
  Head head(b);const float g=1,large=cub?1.32f:1.13f;
  axisX=axisX*large;axisY=axisY*large;axisZ=axisZ*large;
  // Long flat brow, wide cheeks, a square muzzle with a strong chin.
  Station skull[]={{-.095f,.0f,.080f,.078f,.085f},{-.035f,.012f,.130f,.104f,.118f},{.045f,.014f,.138f,.100f,.122f},{.110f,.002f,.121f,.084f,.116f},{.160f,-.014f,.098f,.068f,.106f},{.215f,-.022f,.092f,.060f,.102f},{.262f,-.028f,.083f,.053f,.100f},{.290f,-.034f,.056f,.034f,.078f}};
  for(int i=4;i<8;i++)skull[i].x-=(cub?.021f:.005f)*(i-3);
  const float nose0=skull[7].x;
  shell(b,skull,8,[&](const Spot &s){
   V c=mix(tawny,back,.45f*edge(.45f,.95f,s.top)*edge(.13f,.02f,s.x));
   // Pale over and under the eye, on the lips and the chin.
   c=mix(c,cream,.50f*edge(.050f,.018f,ab(s.x-.118f))*edge(.035f,.055f,ab(s.y))*edge(-.055f,-.005f,s.z)*edge(.095f,.060f,s.z));
   c=mix(c,cream,.92f*edge(nose0-.130f,nose0-.080f,s.x)*edge(.35f,-.05f,s.top));
   c=mix(c,cream,.90f*edge(-.30f,-.70f,s.top));
   c=mix(c,back,.30f*edge(nose0-.12f,nose0-.03f,s.x)*edge(.6f,.95f,s.top));
   if(cub)c=mix(c,brown,.45f*edge(.58f,.72f,blot(s.x*1.5f,s.y,s.z,.035f,5))*edge(.35f,.7f,s.top)*edge(.10f,.05f,s.x));
   // Mane colour on the back of a male's head, where locks part.
   if(maned)c=mix(c,mix(auburn,gold,.4f),edge(-.015f,-.045f,s.x));
   return c*(.96f+.08f*blot(s.x,s.y,s.z,.05f));
  },15,16);
  // Heavy whisker pads.
  if(b.near){
   for(int j=-1;j<=1;j+=2)oval(pos(nose0-.036f,j*.038f,-.060f),{.050f,.047f,.040f},cream,7);
  }
  const float ez=.034f,ey=cub?.078f:.074f;
  eye(b,.128f,ey,ez,cub?.034f:.030f,rgb(0xe0a03a),mix(tawny,back,.8f),1,.76f,cub?.60f:.46f);
  // The dark corner that runs down from the eye.
  line(b,{.150f,ey-.016f,ez-.016f},{.168f,ey-.018f,ez-.036f},.0050f,dark);
  const V leather=cub?rgb(0x9c6256):rgb(0x74473c);
  oval(pos(nose0-.002f,0,-.020f),{.025f,.041f,.022f},leather,b.close?7:5);
  if(b.near)for(int j=-1;j<=1;j+=2)rod(pos(nose0+.006f,j*.021f,-.028f),pos(nose0+.018f,j*.018f,-.027f),b.k*.009f,b.k*.006f,leather*.35f,4);
  // The lips: down from the nose, then under each pad and up to the corner.
  const V lips[]={{nose0+.016f,.0015f,-.038f},{nose0+.019f,.002f,-.080f},{nose0+.004f,.043f,-.094f},{nose0-.030f,.072f,-.090f},{nose0-.080f,.087f,-.070f}};
  for(int i=0;i<4;i++)line(b,lips[i],lips[i+1],.0046f,dark);
  if(b.close)for(int j=-1;j<=1;j+=2)for(int i=0;i<4;i++){
   V p=pos(nose0-.018f-.013f*i,j*(.074f+.003f*i),-.050f-.014f*(i&1));
   rod(p,p+axisX*.004f+axisY*(j*.009f),b.k*.0045f,0,brown,4);
  }
  whiskers(b,nose0-.022f,.070f,-.060f,.13f,rgb(0xfffaf0));
  // Round ears, dark behind.
  lionEar(b,{-.016f,.086f,.070f},{-.028f,.138f,cub?.144f:.152f},cub?.056f:.050f,mix(back,brown,.45f),rgb(0xecd2a8));
  if(maned||cub&&fine){
   // The front of the mane frames the face from brow to chin.
   // A cub has a soft ruff of its own colour there.
   const int layers=fine==2&&maned?2:1,round=fine==2?16:fine?13:10;
   for(int e=0;e<layers;e++)for(int j=0;j<round;j++){
    const U h=hash(e*61+j*17+3);const float r1=rand1(h),r2=rand1(h+3);
    const float q=TAU*(j+.5f*e+.55f*(r1-.5f))/round,sn=sin1(q),cs=cos1(q);
    const float x=(e?.034f:fine==2&&maned?-.062f:-.020f)+(cs>0?-.032f*cs:.020f*-cs);
    V o=axisY*sn+axisZ*cs,p=pos(x,(e?.122f:.114f)*sn,(cs>0?e?.092f:.080f:.104f)*cs+.010f);
    const float puff=.05f*sin1(T*1.1f+TAU*r1)+.18f*b.move.wave(1,.45f)*b.move.gallop;
    V dir=o*(cub?.55f:1.05f+puff)-axisX*(cub?1.f:e?.50f:.65f),fall=axisX*-1.f+o*(cub?.12f:.38f+puff)-axisZ*(.85f*sm(.9f,-.3f,cs));
    const float low=sm(-.2f,-1.f,cs);
    V tip=mix(gold,mix(auburn,umber,.4f),sat((e?.10f:.45f)+.45f*low+.25f*(r1-.5f)));
    if(cub)tip=mix(mix(tawny,back,.25f*edge(.2f,.9f,cs)),cream,.45f*low);
    lionTuft(p,dir,fall,axisX*.8f+o*.6f,(.135f+.095f*r2+.05f*low)*(cub?.42f:.45f+.55f*full),fine==2?.046f:fine?.062f:.095f,tip*(cub?.92f:.66f),tip,b.k,ground,fine?3:2,.45f*(r2-.5f));
   }
  }
 }
 sexed(b,-.545f,.590f,.55f,tawny);
}
}
