#pragma once
// Red king crab. A broad spiny shell, dark red over a pale belly, on three
// pairs of long jointed legs that arch over its back, with the right claw
// larger than the left. Other crabs, scorpions, spiders and insects give the
// helpers here their own tables: the shell, the walking legs and the claws.
namespace beasts {
// Where the body is held now. at() takes a place on the resting body.
struct RedKingCrabFrame {
 V o,X,Y,Z;
 V at(V p)const{return o+X*p.x+Y*p.y+Z*p.z;}
 V at(V p,int j)const{return at({p.x,j*p.y,p.z});}
};
// Lowered by drop and tipped nose down by tilt, in the axes current now.
RedKingCrabFrame redKingCrabStand(const Beast &b,float drop,float tilt=0){
 const Move &m=b.move;const float roll=.030f*m.wave(1,.1f);
 RedKingCrabFrame f;f.o=pos(0,.012f*m.wave(1),.010f*m.wave(2,.2f)+.005f*b.idle.breath*(1-m.go)*(1-b.rest)-drop);
 f.X=axisX*cos1(tilt)-axisZ*sin1(tilt);const V up=axisZ*cos1(tilt)+axisX*sin1(tilt);
 f.Y=axisY*cos1(roll)+up*sin1(roll);f.Z=up*cos1(roll)-axisY*sin1(roll);
 return f;
}
// While this is open pos() measures on the posed body.
struct RedKingCrabOn {
 V o=origin,x=axisX,y=axisY,z=axisZ;
 RedKingCrabOn(const RedKingCrabFrame &f){origin=f.o;axisX=f.X;axisY=f.Y;axisZ=f.Z;}
 ~RedKingCrabOn(){origin=o;axisX=x;axisY=y;axisZ=z;}
};
// A spine with a paler point. Use Fans(4) close by and Fans(3) further off.
void redKingCrabThorn(Fans &fans,V p,V out,float len,float r,V low,V tip){
 out=norm(out);V s=cross(out,axisX);if(dot(s,s)<.02f*dot(axisX,axisX))s=cross(out,axisY);
 s=norm(s);const V t=cross(out,s);const float k=root(dot(axisZ,axisZ));
 auto *rim=fans.add({p+out*(k*len),out,tip});
 for(int i=0;i<=fans.faces;i++){const float a=-TAU*(i%fans.faces)/fans.faces;const V d=s*cos1(a)+t*sin1(a);rim[i]={p+d*(k*r)-out*(k*r*.4f),norm(d+out*.35f),low};}
}
// ---- Shell --------------------------------------------------------------
// A swelling (or with h below 0 a groove) on the back, the same on both sides.
struct RedKingCrabBump {float x,y,rx,ry,h;};
// A spine: where along the body, how far around (0 its left edge, PI/2 the
// middle of the back), and its length. Each stands on both sides.
struct RedKingCrabSpine {float x,turn,len;};
// A hard shell through stations along x. Open RedKingCrabOn before using it.
struct RedKingCrabShell {
 int n,bumps;const RedKingCrabBump *bump;float x[14],z[14],w[14],up[14],down[14];
 RedKingCrabShell(const Station *s,int count,const RedKingCrabBump *q=nullptr,int many=0):n(count),bumps(many),bump(q){
  for(int i=0;i<n;i++){x[i]=s[i].x;z[i]=s[i].z;w[i]=s[i].w;up[i]=s[i].up;down[i]=s[i].down;}
 }
 float swell(float a,float y)const{
  float h=0;for(int i=0;i<bumps;i++){const float d=sq((a-bump[i].x)/bump[i].rx)+sq((ab(y)-bump[i].y)/bump[i].ry);h+=bump[i].h*sq(mx(0,1-.3f*d));}
  return h;
 }
 V on(float a,float turn,float out=0)const{
  const float t=sin1(turn),y=cos1(turn)*(curve(w,x,n,a)+out);
  return pos(a,y,curve(z,x,n,a)+t*(curve(t>0?up:down,x,n,a)+out)+(t>0?swell(a,y)*t:0));
 }
 V normal(float a,float turn)const{return norm(cross(on(a,turn+.08f)-on(a,turn-.08f),on(a+.01f,turn)-on(a-.01f,turn)));}
 void hoop(float a,float out=0)const{
  const float c=curve(z,x,n,a);
  ring(pos(a,0,c),axisY,axisZ,curve(w,x,n,a)+out,curve(up,x,n,a)+out,curve(down,x,n,a)+out,{(a-x[0])/(x[n-1]-x[0]),a,0,c,0,0});
  if(bumps)for(int i=0;i<=sleeve.sides;i++){const Spot &s=sleeve.at[sleeve.n-1][i];if(s.top>0)sleeve.p[sleeve.n-1][i]=sleeve.p[sleeve.n-1][i]+axisZ*(swell(a,s.y)*s.top);}
 }
 void draw(const Beast &b,Dye paint,int rings=11,int sides=16)const{
  if(!b.close){rings=b.near?rings*3/4:b.far?3:(rings+1)/2;sides=b.near?sides*3/4:b.far?6:sides/2;}
  open(sides);
  for(int i=0;i<=rings;i++){const float u=float(i)/rings;hoop(mix(x[0],x[n-1],mix(u,.5f-.5f*cos1(PI*u),.65f)));}
  stitch(paint);
 }
 // A collar that lies on the shell, half a wide.
 void strap(const Beast &b,float a,float half=.024f)const{
  V band;if(!bonds::collared(band))return;
  open(b.far?8:18);
  for(int i=0;i<4;i++)hoop(a+(i==0?-1:i==1?-.7f:i==2?.7f:1)*half,i%3?.012f:.002f);
  stitch([&](const Spot&){return band;},false,false);
  bonds::buckle(on(a,-PI*.5f,.012f),on(a,PI*.5f).z+.35f*b.k,.026f);
 }
 void spines(Fans &fans,const RedKingCrabSpine *s,int many,V low,V tip,float size=1,float rear=.25f)const{
  for(int i=0;i<many;i++)for(int j=-1;j<=1;j+=2){
   const float a=j>0?s[i].turn:PI-s[i].turn;
   redKingCrabThorn(fans,on(s[i].x,a),normal(s[i].x,a)+norm(axisX)*(s[i].x*rear),s[i].len*size,s[i].len*.27f,low,tip);
  }
 }
};
// ---- Jointed limbs ------------------------------------------------------
// Hard pieces with a waist at every joint, in one skin. J has n+1 joints and
// r two half widths for each piece. The paint sees u as the number of the
// piece plus the way along it; top is the outer side. hook bows the last one.
// A spine on a limb: piece plus way along, turn around it, length.
void redKingCrabLimb(const Beast &b,const V *J,const float *r,int n,V up,Dye paint,int sides,int rows,float deep=1.15f,float hook=0,Fans *fans=nullptr,const RedKingCrabSpine *spine=nullptr,int spines=0,V low={},V tip={}){
 static constexpr float U[4][4]={{0},{0,.5f},{0,.14f,.86f},{0,.12f,.50f,.90f}};
 const V N=norm(cross(up,J[n]-J[0]));const float k=b.k;
 auto way=[&](int i){return norm(J[i+1]-J[i]);};
 auto wide=[&](int i,float u){return mix(r[2*i],r[2*i+1],sat((u-.12f)/.78f))*(1-.10f*sq(mx(0,1-ab(u-.5f)*3)));};
 open(sides);
 for(int i=0;i<=n;i++)for(int e=0;e<(i<n?rows:1);e++){
  const int s=i<n?i:n-1;const float u=i<n?U[rows-1][e]:1;
  const V d=e||!i||i==n?way(s):norm(way(i-1)+way(i)),side=norm(N-d*dot(N,d)),top=cross(d,side);
  float w=wide(s,u);if(!e&&i<n)w=mn(w,i?r[2*i-1]:w)*(rows>2?.72f:.95f);
  V c=mix(J[s],J[s+1],u);if(s==n-1&&hook)c=c+top*(k*hook*4*u*(1-u));
  ring(c,side*k,top*k,w,w*deep,w*deep,{i==n?float(n):i+u,u,0,0,0,0});
 }
 stitch(paint);
 if(fans)for(int i=0;i<spines;i++){
  const int s=int(spine[i].x);const float u=spine[i].x-s,w=wide(s,u);
  const V d=way(s),side=norm(N-d*dot(N,d)),out=side*cos1(spine[i].turn)+cross(d,side)*sin1(spine[i].turn);
  redKingCrabThorn(*fans,mix(J[s],J[s+1],u)+out*(k*w*.92f),out+d*.35f,spine[i].len,spine[i].len*.24f,low,tip);
 }
}
// A walking leg, given for the left side. Its pieces: thigh, a short knee
// piece, shin and a pointed tip. Toes stand at `stand` awake and `sleep` lying.
struct RedKingCrabLeg {
 V root,stand,sleep;
 float upper,lower,tip;  // Lengths. The knee piece is part of lower.
 float knee=.28f;        // Its share of lower,
 float arch=.03f;        // and how far the leg bulges out behind it.
 float lean=.30f;        // How far the tip leans out from upright.
 float r[8]={};          // Two half widths for each piece.
 float hook=.012f;
 V pole={0,0,1};         // Which way the knee points.
};
// How it walks. way is the angle of travel from straight ahead: PI/2 to the
// left. Neighbouring legs take turns, so three of six or four of eight stand.
struct RedKingCrabGait {float way=0,lag=.06f,lift=.11f,most=.44f;};
// All legs, front pair first. paint(Spot,leg,side).
void redKingCrabLegs(const Beast &b,const RedKingCrabFrame &f,const RedKingCrabLeg *legs,int pairs,LegDye paint,const RedKingCrabGait &g={},Fans *fans=nullptr,const RedKingCrabSpine *spine=nullptr,int spines=0,V low={},V tip={}){
 const Move &m=b.move;const float k=b.k,go=foldBody>0?0:m.go,up1=1/k;
 float duty=mix(.66f,.54f,m.trot),S=m.sweep/mx(.05f,m.duty)*duty;
 if(S>g.most){duty*=g.most/S;S=g.most;}
 const V out0=axisX*cos1(g.way)+axisY*sin1(g.way);
 for(int i=0;i<pairs;i++)for(int j=-1;j<=1;j+=2){
  const RedKingCrabLeg &l=legs[i];
  const V root0=f.at(l.root,j),s0=mix(l.stand,l.sleep,b.rest);
  float t=m.cycle-.5f*((i+(j>0))&1)+g.lag*i,reach,lift=0;t-=fl(t);
  if(t<duty)reach=S*(.5f-t/duty);
  else{
   // The toe leaves and lands at the speed of the ground under it.
   const float s=(t-duty)/(1-duty),u=s*s,w=u*s,slope=-mn(1.1f*S,S*(1-duty)/duty);
   reach=S*(3*u-2*w-.5f)+slope*(2*w-3*u+s);lift=g.lift*sq(4*s*(1-s))*go;
  }
  V toe=pos(s0.x,j*s0.y,s0.z+lift)+out0*reach;
  if(foldBody>0)toe=f.at({l.root.x*1.5f,.80f*l.root.y,l.root.z-.75f*l.lower},j);
  else if(!b.far)toe.z+=legSupport(toe.x,toe.y,b.z,k*.22f)-origin.z;
  V away=toe-root0;away=norm(away-axisZ*(dot(away,axisZ)*up1*up1));
  const V Z=axisZ*up1;
  V ankle=toe+norm(Z*(foldBody>0?-.2f:1)-away*(l.lean*(foldBody>0?-3:1)))*(k*l.tip);
  const V d=ankle-root0;const float len=root(dot(d,d)),far=.985f*k*(l.upper+l.lower);
  if(len>far){const V in=d*(far/len-1);ankle=ankle+in;toe=toe+in;}
  const V knee=bendAt(root0,ankle,l.upper*k,l.lower*k,axisX*(l.pole.x-.55f*b.rest)+axisY*(j*l.pole.y)+axisZ*l.pole.z);
  const V low1=ankle-knee,bulge=norm(knee-mix(root0,ankle,.5f));
  const V J[]={root0,knee,knee+low1*l.knee+bulge*(k*l.arch),ankle,toe};
  // Wounds and bandages know four legs: the first and the last pair.
  const int end=!i?1:i==pairs-1?-1:0;
  if(end)care::segment(end,j,0,root0,knee);
  auto skin=[&](const Spot &s){return paint(s,i,j);};
  if(b.far){
   const V K[]={root0,knee,toe};const float r[]={l.r[0],l.r[1],l.r[4],l.r[7]};
   redKingCrabLimb(b,K,r,2,Z,[&](Spot s){s.u*=2;return paint(s,i,j);},3,1);
  }else redKingCrabLimb(b,J,l.r,4,Z,skin,b.close?6:b.near?5:3,b.near?3:2,1.2f,l.hook,fans,spine,spines,low,tip);
  if(end)care::finishLeg();
 }
}
// ---- Claws --------------------------------------------------------------
struct RedKingCrabClaw {
 V root;                 // Shoulder on the resting body, left side.
 float upper,lower,palm,finger; // Lengths.
 float wide,deep;        // Half width and half depth of the palm.
 float r[4];             // Two half widths for each piece of the arm.
 float roll=0;           // 0 bites up and down, PI/2 sideways.
};
// One arm on side j, its wrist and the way the hand points given in posed
// metres. gape opens the moving finger, in radians. The paint sees u from 0
// to 2 on the arm, 2 to 3 on the palm, 3 to 4 on the fixed finger and 4 to 5
// on the moving one, where top is the side it bites with.
void redKingCrabClaw(const Beast &b,const RedKingCrabFrame &f,const RedKingCrabClaw &c,int j,V wrist,V aim,float gape,Dye paint,V pole={0,.5f,1},Fans *fans=nullptr,V low={},V tip={}){
 const float k=b.k;const V root0=f.at(c.root,j),A=norm(aim);
 V d=wrist-root0;const float len=root(dot(d,d)),far=.985f*k*(c.upper+c.lower);if(len>far)wrist=root0+d*(far/len);
 V U=norm(f.Z-A*(dot(f.Z,A)/dot(A,A)));{const V side=cross(U,A);U=U*cos1(c.roll)+side*(j*sin1(c.roll));}
 const V side=cross(U,A);
 auto at=[&](float a,float u){return wrist+A*(k*a)+U*(k*u);};
 if(crowdLOD>1){rod(root0,at(c.palm*.5f,0),k*c.r[0],k*c.wide,paint({2.5f,0,0,0,0,.5f}),3);rod(at(c.palm*.5f,0),at(c.palm+c.finger,0),k*c.wide,k*.01f,paint({3.f,0,0,0,0,.5f}),3);return;}
 const V J[]={root0,bendAt(root0,wrist,c.upper*k,c.lower*k,f.X*pole.x+f.Y*(j*pole.y)+f.Z*pole.z),wrist+A*(k*.02f)};
 if(b.far){const V K[]={root0,J[2]};redKingCrabLimb(b,K,c.r,1,norm(f.Z),paint,3,1);}
 else redKingCrabLimb(b,J,c.r,2,norm(f.Z),paint,b.close?6:b.near?5:4,b.near?3:1);
 const float D=c.deep,W=c.wide,F=c.finger;
 // Palm and fixed finger in one skin, then the finger that moves.
 static constexpr float P[][4]={{0,0,.45f,.42f},{.14f,0,.84f,.80f},{.45f,0,1,1},{.76f,0,.90f,.98f},{1,-.30f,.62f,.62f}};
 static constexpr float Q[][3]={{.33f,.40f,.40f},{.68f,.33f,.26f},{1,-.02f,.05f}};
 open(b.close?8:b.near?7:b.far?3:4);
 for(int i=0;i<5;i++)if(!b.far||!(i&1))ring(at(c.palm*P[i][0],D*P[i][1]),side*k,U*k,W*P[i][2],D*P[i][3],D*P[i][3],{2+P[i][0],0,0,0,0,0});
 for(int i=b.far?2:0;i<3;i++)ring(at(c.palm+F*Q[i][0],-D*Q[i][1]),side*k,U*k,W*Q[i][2],D*Q[i][2],D*Q[i][2],{3+Q[i][0],0,0,0,0,0});
 stitch(paint);
 if(b.far)return;
 const float cg=cos1(gape),sg=sin1(gape);const V B=A*cg+U*sg,T1=U*cg-A*sg,hinge=at(c.palm*.90f,D*.42f);
 static constexpr float M[][3]={{-.06f,0,.42f},{.12f,.06f,.50f},{.45f,.10f,.42f},{.78f,-.12f,.26f},{1.12f,-.62f,.05f}};
 open(b.near?6:4);
 for(int i=0;i<5;i++)if(b.near||!(i&1))ring(hinge+B*(k*F*M[i][0])+T1*(k*D*M[i][1]),side*k,T1*k,W*M[i][2],D*M[i][2],D*M[i][2],{4+i/4.f,0,0,0,0,0});
 // Turned over, so that top is the biting side of both fingers.
 stitch([&](Spot s){s.top=-s.top;return paint(s);});
 if(fans)for(int i=0;i<2;i++)for(int e=-1;e<=1;e+=2){
  const V out=U*.8f+side*(.6f*e);
  redKingCrabThorn(*fans,at(c.palm*(.28f+.36f*i),D*.72f)+side*(k*W*.55f*e),out+A*.4f,D*.42f,D*.14f,low,tip);
 }
}
// A dark wet eye on a short stalk.
void redKingCrabEye(const Beast &b,V base,V at,float r,V stalk,V iris){
 if(crowdLOD>1)return;
 const float k=b.k;const V out=norm(at-base);
 if(b.near)rod(base,at,k*r*.62f,k*r*.86f,stalk,5);
 const V c=at+out*(k*r*.30f);
 if(b.far){rod(c-out*(k*r*.7f),c+out*(k*r*.6f),k*r*.75f,k*r*.55f,iris,3);return;}
 oval(c,{r,r,r},iris,b.close?7:b.near?6:5);
 if(!b.near)return;
 const V up=norm(axisZ),ahead=norm(axisX);
 oval(c+norm(out*.5f+up*.9f+ahead*.45f)*(k*r*.86f),{r*.26f,r*.26f,r*.24f},rgb(0xffffff),5);
 if(b.close)oval(c+norm(out*.8f-up*.35f+ahead*.5f)*(k*r*.90f),{r*.13f,r*.13f,r*.12f},rgb(0xd7a58c),5);
}
void draw55(const Call &a){
 Beast b=loose(a,.50f);const float k=b.k;const bool dead=foldBody>0;
 if(!a.swimming)contact(a.x,a.y,.55f*k,.50f*k,a.d,a.z,rgb(0x3c4833),true);
 const float kid=1-sm(.10f,.40f,a.self.age),own=TAU*b.idle.seed,rest=dead?0:b.rest,eat=dead?0:b.eat*(1-b.move.go)*(1-rest);
 const bool male=a.self.male();
 static constexpr Station body[]={{-.375f,.300f,.090f,.026f,.035f},{-.345f,.300f,.215f,.070f,.070f},{-.27f,.300f,.330f,.118f,.100f},{-.15f,.298f,.398f,.150f,.125f},{0,.296f,.392f,.160f,.132f},
  {.12f,.298f,.340f,.153f,.125f},{.22f,.302f,.258f,.130f,.110f},{.30f,.310f,.160f,.092f,.080f},{.345f,.318f,.085f,.055f,.050f},{.366f,.322f,.030f,.022f,.025f}};
 // Stomach, heart and gills stand out from the shell, with grooves between.
 static constexpr RedKingCrabBump bumps[]={{.150f,0,.090f,.105f,.022f},{-.150f,0,.095f,.080f,.020f},{-.130f,.225f,.110f,.090f,.026f},{.010f,.100f,.045f,.090f,-.022f},{.090f,.215f,.060f,.050f,.012f},{-.110f,.115f,.110f,.030f,-.012f}};
 static constexpr RedKingCrabSpine spikes[]={{-.325f,.35f,.055f},{-.245f,.20f,.066f},{-.150f,.13f,.070f},{-.050f,.12f,.070f},{.050f,.14f,.070f},{.140f,.18f,.068f},{.220f,.24f,.062f},{.292f,.38f,.052f},
  {.215f,1.22f,.050f},{.140f,1.02f,.052f},{.125f,1.40f,.046f},{.060f,1.27f,.044f},{-.095f,1.38f,.046f},{-.185f,1.36f,.046f},{-.270f,1.25f,.044f},
  {-.060f,.82f,.050f},{-.140f,1.00f,.050f},{-.160f,.66f,.054f},{-.235f,.86f,.046f},{.060f,.70f,.046f}};
 static constexpr RedKingCrabSpine thorns[]={{.32f,1.40f,.046f},{.60f,1.75f,.050f},{.87f,1.45f,.058f},{1.50f,1.70f,.056f}};
 static constexpr RedKingCrabLeg legs[]={
  {{.150f,.262f,.240f},{.47f,.93f,0},{.45f,.90f,0},.40f,.45f,.20f,.28f,.028f,.30f,{.060f,.052f,.048f,.054f,.044f,.035f,.031f,.004f},.012f},
  {{0,.315f,.236f},{.03f,1.06f,0},{.0f,1.00f,0},.42f,.47f,.21f,.28f,.028f,.30f,{.062f,.054f,.050f,.056f,.045f,.036f,.032f,.004f},.012f},
  {{-.150f,.310f,.240f},{-.44f,.96f,0},{-.46f,.90f,0},.40f,.45f,.20f,.28f,.028f,.30f,{.060f,.050f,.047f,.052f,.042f,.034f,.030f,.004f},.012f}};
 const V red=mix(rgb(0x761815),rgb(0xb03c24),.7f*kid),deep=red*.62f,warm=mix(red,rgb(0xc8502f),.50f),pale=rgb(0xd9a680),tip=rgb(0xe08c68),dark=rgb(0x2c1613);
 const RedKingCrabFrame f=redKingCrabStand(b,dead?.05f:.135f*rest+.035f*eat,.10f*eat);
 const RedKingCrabShell shell(body,10,bumps,6);
 Fans fans(b.near?4:3);Fans *some=b.close?&fans:nullptr;
 {
  RedKingCrabOn on(f);
  shell.strap(b,.075f);
  shell.draw(b,[&](const Spot &s){
   const float h=shell.swell(s.x,s.y);
   V c=mix(red,warm,sat(h*34));c=mix(c,deep,sat(-h*48));
   // Browner along the rim, with the light rubbed spots of old armour.
   c=mix(c,rgb(0xa8482c),.55f*edge(.42f,.10f,s.top));
   c=c*(1+.10f*sin1(23*s.x+5*sin1(17*s.y))*sin1(21*s.y));
   return mix(pale,c,edge(-.80f,-.25f,s.top));
  });
  if(!b.far)shell.spines(fans,spikes,b.near?20:5,red,tip,1.25f+.45f*kid);
  if(b.near){
   // The beak between the eyes, and the tail folded under the belly.
   const V nose=pos(.350f,0,.335f);
   redKingCrabThorn(fans,nose,axisX+axisZ*.22f,.105f,.026f,red,tip);
   for(int j=-1;j<=1;j+=2)redKingCrabThorn(fans,pos(.335f,.030f*j,.350f),axisX+axisZ*.75f+axisY*(.35f*j),.055f,.017f,red,tip);
   const float w=male?.095f:.165f;const V p[]={pos(-.335f,0,.295f),pos(-.390f,0,.262f),pos(-.370f,0,.218f),pos(-.275f,0,.196f),pos(-.140f,0,.172f)};
   const float r[]={w*.8f,w,w,w*.85f,w*.35f};
   hose(p,r,5,[&](const Spot &s){return mix(mix(warm,pale,.1f+.7f*s.u),deep,.45f*sq(sin1(5*PI*s.u)));},7,.24f,axisZ);
  }
  for(int j=-1;j<=1;j+=2){
   const float turn=.012f*sin1(T*1.1f+own+j)+.02f*b.idle.twitch(j);
   redKingCrabEye(b,pos(.300f,.070f*j,.330f),pos(.372f,(.092f+turn)*j,.372f-.03f*rest+turn),.036f*(1+.25f*kid),warm,rgb(0x24110f));
   if(!b.near)continue;
   // Feelers sweep slowly. The small inner pair flicks.
   V p[6];float r[6];const float s=sin1(T*.9f+own+1.7f*j),q=.5f*b.idle.twitch(-j)+.12f*sin1(T*2.3f+j);
   for(int i=0;i<5;i++){const float u=i/4.f;p[i]=pos(.315f+.33f*u,j*(.135f+.17f*u+.07f*s*u*u),.285f+.20f*u-.15f*u*u+.03f*s*u);r[i]=mix(.013f,.003f,root(u));}
   hose(p,r,5,[&](const Spot &e){return mix(warm,tip,e.u);},b.close?4:3);
   for(int i=0;i<3;i++){const float u=i/2.f;p[i]=pos(.345f+.085f*u,j*(.022f+.02f*u),.290f+(.05f+.05f*q)*u*u);r[i]=.007f*(1-.7f*u);}
   hose(p,r,3,[&](const Spot&){return tip;},3);
   // Mouthparts: they work while it eats.
   const float chew=eat*.014f*sin1(T*6+j*1.57f);
   const V J[]={pos(.255f,.060f*j,.225f),pos(.338f,(.056f+chew)*j,.240f),pos(.345f,(.022f+chew)*j,.178f)};
   static constexpr float R[]={.030f,.026f,.022f,.008f};
   redKingCrabLimb(b,J,R,2,axisY*float(j),[&](const Spot &e){return mix(warm,pale,.15f*e.u);},4,2);
  }
 }
 // Red pieces with pale joints and undersides, and dark points.
 auto coat=[&](const Spot &s,bool leg){
  V c=mix(red,warm,.35f+.3f*s.top);c=mix(pale,c,mix(.45f,1,edge(-.95f,-.35f,s.top)));
  if(s.u>4&&!leg||s.u>3)return leg?mix(c,dark,edge(3.35f,3.75f,s.u)):mix(c,mix(pale,dark,edge(.72f,.98f,s.u>4?s.u-4:s.u-3)),mx(edge(.2f,.8f,s.top),edge(.55f,.9f,s.u>4?s.u-4:s.u-3)));
  const float near0=s.u-fl(s.u+.5f);
  return s.u<.5f||(!leg&&s.u>2.2f)?c:b.near?mix(c,pale,.42f*edge(.09f,.01f,ab(near0))):c;
 };
 redKingCrabLegs(b,f,legs,3,[&](const Spot &s,int,int){return coat(s,true);},{0,.05f,.12f,.42f},some,thorns,4,red,tip);
 for(int j=-1;j<=1;j+=2){
  // The heavy right claw crushes, the slim left one picks.
  const float big=j<0?male?1.f:.90f:.76f;
  const RedKingCrabClaw c={{.245f,.150f,.250f},.225f,.150f,.180f*big,.150f*big,.066f*big,.088f*big,{.044f,.052f*big,.052f*big,.054f*big},.5f};
  const float L=c.palm+c.finger,own2=own+(j>0?0:2.4f),pick=sin1(T*1.5f+own2),lift=sm(-.35f,.55f,pick);
  const float idle=.012f*sin1(T*.7f+own2),step=.012f*b.move.wave(1,j*.25f);
  V wrist=f.at({.485f+idle+step,.285f,.285f+idle-.02f*rest},j),aim=f.X*.80f-f.Y*(.52f*j)-f.Z*(.42f-.22f*rest);
  float gape=.16f+.10f*sin1(T*.8f+own2)+.25f*b.idle.twitch(j);
  if(eat>.001f){
   // Down to the food, then up to the mouth, one claw after the other.
   const V way=norm(mix(f.X*.40f-f.Y*(.42f*j)-axisZ*.80f,f.X*-.40f-f.Y*(.90f*j)-f.Z*.10f,lift));
   const V hold=mix(pos(.60f,.09f*j,.015f),f.at({.375f,.02f,.185f},j),lift)+axisZ*(.05f*4*lift*(1-lift));
   wrist=mix(wrist,hold-way*(k*L),eat);aim=mix(norm(aim),way,eat);
   gape=mix(gape,.10f+.40f*sm(-.5f,-.95f,pick),eat);
   if(b.near)oval(hold-way*(k*.02f),{.020f*eat,.017f*eat,.015f*eat},rgb(0xe8c9a6),5);
  }
  if(dead){wrist=f.at({.44f,.22f,.20f},j);aim=f.X*.5f-f.Y*(.75f*j)-f.Z*.45f;gape=.3f;}
  redKingCrabClaw(b,f,c,j,wrist,aim,gape,[&](const Spot &s){return coat(s,false);},{.2f,.8f,.7f},some,red,tip);
 }
}
}
