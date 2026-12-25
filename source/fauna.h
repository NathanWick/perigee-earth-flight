// The shared body of every animal that isn't a bird. An animal is a file in
// source/fauna/ that gives its shape as data and its coat as a function of
// the place on the resting body. Everything here is drawn from the current
// joints. Read docs/fauna.md before adding or changing an animal.
//
// All sizes are rig units: metres on an animal of scale 1. Ahead is +x, its
// left is +y, up is +z, and z = 0 is the ground.
namespace beasts {
constexpr float G9=9.81f;

// ---- How it moves -------------------------------------------------------
// Steps come from the ground that was really covered, so feet don't slide at
// any speed. Stride length and the change from walk to trot to gallop follow
// Alexander's rule: animals of different size move alike at the same v²/gh.
enum class Way {Hoof,Paw,Pace,Lumber,Hop,Scurry};
struct Stride {U id;double x,y;float t,phase,speed,cycle;};
Stride strides[2048];
int posing=0;float posedCycle=0,posedSpeed=0;
// For portraits and tests: hold every animal at this point of its stride.
API(poseStride) void poseStride(int on,float cycle,float speed){posing=on;posedCycle=cycle;posedSpeed=speed;}
struct Move {
 float cycle=0,go=0,speed=0; // Strides so far, 0 standing to 1 moving, metres a second.
 float trot=0,gallop=0;      // How far it has changed over to each.
 float sweep=0,duty=.6f;     // How far a planted foot travels, and for how long.
 Way way=Way::Hoof;
 // A wave that repeats n times a stride.
 float wave(float n,float offset=0)const{return sin1(TAU*(n*(cycle-fl(cycle))+offset))*go;}
};
Stride& stride(U id,double x,double y,float k,float phase){
 U base=hash(id)&2047,slot=base;
 for(U j=0;j<8;j++){
  U i=(base+j)&2047;
  if(strides[i].id==id){slot=i;break;}
  // One from later than now is left over from another clock.
  if(strides[i].t<strides[slot].t&&strides[slot].t<=T||strides[i].t>T&&strides[slot].t<=T)slot=i;
 }
 return strides[slot];
}
Move moving(U id,float x,float y,float k,float phase,float hip,Way way){
 Move m;m.way=way;
 const float height=mx(.02f,hip*k);
 auto length=[&](float v){
  const float a=root(root(v*v/(G9*height))),b=a*root(root(a));
  return height*mx(.75f,2.3f*b)*(way==Way::Lumber?.86f:1);
 };
 float v,cycle;
 if(posing){v=posedSpeed*root(height);cycle=posedCycle;}
 else if(foldBody>0){v=0;cycle=0;}
 else{
  const double px=double(x)+modelTail.x,py=double(y)+modelTail.y;
  Stride &s=stride(id,px,py,k,phase);
  const float dt=T-s.t,d=root(float((px-s.x)*(px-s.x)+(py-s.y)*(py-s.y)));
  if(s.id!=id||dt<0||dt>.6f||d>8){
   s={id,px,py,T,phase,strideWeight*.8f*root(height),phase*(3.25f/TAU)+rand1(id)};
  }else if(dt>.001f){
   // A rider's or a guest's animal may step without its place changing here.
   const float turned=phase-s.phase,steps=turned>0&&turned<1.2f?turned*k*.4587f:0;
   s.speed+=sat(9*dt)*(mx(d,steps)/dt-s.speed);
   if(s.speed<.01f)s.speed=0;
   // Small legs swing fast, but no leg swings faster than its weight allows.
   const float most=1/(.09f+.36f*root(height));
   s.cycle+=dt*mn(most,s.speed/length(mx(.02f,s.speed)));
   if(s.cycle>4096)s.cycle-=4096;
   s.x=px;s.y=py;s.t=T;s.phase=phase;
  }
  v=s.speed;cycle=s.cycle;
 }
 const float fr=v*v/(G9*height);
 m.speed=v;m.cycle=cycle;m.go=sm(.03f,.22f,v/root(height));
 m.trot=way==Way::Lumber?.45f*sm(.35f,1.2f,fr):sm(.30f,.65f,fr);
 m.gallop=way==Way::Lumber?.5f*sm(2.f,4.f,fr):way==Way::Scurry?0:way==Way::Hop?1:sm(1.9f,3.1f,fr);
 m.duty=mix(mix(.64f,.46f,m.trot),way==Way::Hop?.34f:.27f,m.gallop);
 m.sweep=m.duty*length(mx(.02f,v))/k;
 const float most=hip*(way==Way::Hop?.95f:1.02f);
 if(m.sweep>most){m.duty*=most/m.sweep;m.sweep=most;}
 m.sweep*=m.go;
 return m;
}
// One foot: how far ahead of its joint, how high, and how folded the leg is.
struct Foot {float reach,lift,fold;bool down;};
Foot foot(const Move &m,int fore,int side,float height){
 // When each foot lands, as part of a stride. Hind left leads.
 const bool left=side>0;
 float walk=fore>0?left?.25f:.75f:left?0:.5f,trot=fore>0?left?.5f:1.f:left?0:.5f;
 if(m.way==Way::Pace){walk=fore>0?left?.16f:.66f:left?0:.5f;trot=fore>0?left?.04f:.54f:left?0:.5f;}
 const float gallop=m.way==Way::Hop?fore>0?left?.48f:.56f:left?0:.03f:fore>0?left?.50f:.63f:left?0:.12f;
 float t=m.cycle-mix(mix(walk,trot,m.trot),gallop,m.gallop);t-=fl(t);
 const float S=m.sweep;
 if(t<m.duty)return {S*(.5f-t/m.duty),0,0,true};
 const float s=(t-m.duty)/(1-m.duty),u=s*s,w=u*s;
 // The foot leaves and lands at the speed of the ground under it.
 const float slope=-mn(1.1f*S,S*(1-m.duty)/m.duty);
 const float reach=-.5f*S*(2*w-3*u+1)+slope*(w-2*u+s)+.5f*S*(3*u-2*w)+slope*(w-u);
 const float arc=4*s*(1-s),early=arc*(1.35f-.7f*s);
 const float lift=height*mix(mix(.10f,.17f,m.trot),fore>0?.24f:.20f,m.gallop)*arc*early*m.go;
 return {reach,lift,early*mix(mix(.55f,.85f,m.trot),1.15f,m.gallop)*m.go,false};
}

// ---- Skin ---------------------------------------------------------------
// A place on the resting body, before any joint bends. Lay markings out from
// this, so they travel with the skin.
struct Spot {
 float u;       // 0 at the first station to 1 at the last.
 float x,y,z;   // Where it rests, in rig units. On a head, from the head's joint.
 float side,top;// Around the section: 1 is its left and its top, -1 right and underneath.
};
// One cross-section of a body at rest. up and down are the heights above and
// below the centre line, so a belly can sag while the back stays straight.
struct Station {float x,z,w,up,down;};
// Any function that paints, called through one address. So every animal shares
// one copy of the code that builds its skin, and the engine stays small.
#define ONE_COPY __attribute__((noinline))
// sew is for a coat that lays its own faces, as the zebra's sharp stripes do.
struct Dye {
 const void *own;V (*call)(const void*,const Spot&);
 void (*sew)(const void*,bool,bool,bool,bool)=nullptr;
 Dye(const void *o,void (*w)(const void*,bool,bool,bool,bool)):own(o),call(nullptr),sew(w){}
 template<class F,class=decltype((*(F*)0)(Spot{}))> Dye(const F &f):own(&f),call([](const void *o,const Spot &s)->V{return (*(F*)o)(s);}){}
 Dye(const Dye&)=default;
 V operator()(const Spot &s)const{return call(own,s);}
};
// The same for a leg, and for its foot.
struct Leg;
struct LegDye {
 const void *own;V (*call)(const void*,const Spot&,int,int);
 template<class F> LegDye(const F &f):own(&f),call([](const void *o,const Spot &s,int i,int j)->V{return (*(F*)o)(s,i,j);}){}
 LegDye(const LegDye&)=default;
 V operator()(const Spot &s,int i,int j)const{return call(own,s,i,j);}
};
struct Boot {
 const void *own;void (*call)(const void*,int,int,const Leg&);
 template<class F> Boot(const F &f):own(&f),call([](const void *o,int i,int j,const Leg &l){(*(F*)o)(i,j,l);}){}
 Boot(const Boot&)=default;
 void operator()(int i,int j,const Leg &l)const{call(own,i,j,l);}
};
constexpr int ringsMost=72,sidesMost=25;
struct Sleeve {
 V p[ringsMost][sidesMost];Spot at[ringsMost][sidesMost];int n=0,sides=12;
 // Where this skin comes out of another one: the light of that one, and how
 // much of it to take over, row by row.
 V under[ringsMost][sidesMost];float share[ringsMost]={};
};
Sleeve sleeve;
// Rows of a smooth surface. Give it posed rings, then stitch() closes both
// ends, works out the normals from the finished shape, and draws it.
void open(int sides){
 // A herd of hundreds has to fit in one picture.
 if(crowdLOD)sides=int(mn(sides,crowdLOD>1?4:6));
 sleeve.n=0;sleeve.sides=int(mn(sidesMost-1,mx(crowdLOD>1?3:4,sides)));}
ONE_COPY void ring(V c,V side,V top,float w,float up,float down,Spot rest,float flat=0){
 if(sleeve.n>=ringsMost)return;
 sleeve.share[sleeve.n]=0;
 static float round[2][sidesMost];static int cut=0;
 if(cut!=sleeve.sides){cut=sleeve.sides;for(int i=0;i<=cut;i++){const float a=TAU*(i%cut)/cut;round[0][i]=cos1(a);round[1][i]=sin1(a);}}
 for(int i=0;i<=sleeve.sides;i++){
  const float s=round[0][i],t=round[1][i];
  // Flat sides and a square back: the section turns from round to boxy.
  const float box=flat?1/mx(.62f,root(root(sq(sq(s))+sq(sq(t))))):1,g=mix(1,box,flat);
  const float h=t>0?up:down;
  sleeve.p[sleeve.n][i]=c+side*(w*s*g)+top*(h*t*g);
  Spot q=rest;q.y+=w*s*g;q.z+=h*t*g;q.side=s;q.top=t;
  sleeve.at[sleeve.n][i]=q;
 }
 sleeve.n++;
}
// Lines of a coat: soft edges a vertex can carry.
float edge(float a,float b,float v){return sm(a,b,v);}
// A skin in two parts keeps one light over the join: with ghostA or ghostB the
// first or last ring only shapes the normals and isn't drawn.
ONE_COPY void stitch(Dye paint,bool capA=true,bool capB=true,bool ghostA=false,bool ghostB=false){
 if(paint.sew){paint.sew(paint.own,capA,capB,ghostA,ghostB);return;}
 const int N=sleeve.n,S=sleeve.sides;if(N<2)return;
 auto centre=[&](int r){V c={};for(int i=0;i<S;i++)c=c+sleeve.p[r][i];return c*(1.f/S);};
 V ends[2]={centre(0),centre(N-1)};
 // A closed end swells out a little past its last ring.
 auto swell=[&](int r,int inner){
  V c=ends[r?1:0],in=centre(inner),d=c-in;const float l=root(mx(1e-12f,dot(d,d)));
  V e=sleeve.p[r][0]-c;const float w=root(dot(e,e));return c+d*(mn(1.2f,.42f*w/l));
 };
 V tipA=swell(0,1),tipB=swell(N-1,N-2);
 // Paints are asked in this order: ring by ring, a closed end after its ring.
 static bodyChip::Knot skin[ringsMost][sidesMost],tips[2];
 for(int r=0;r<N;r++){
  for(int i=0;i<=S;i++){
   const int a=(i+S-1)%S,b=(i+1)%S;
   V round=sleeve.p[r][b]-sleeve.p[r][a];
   V along=(r<N-1?sleeve.p[r+1][i%S]:capB?tipB:sleeve.p[r][i%S])-(r?sleeve.p[r-1][i%S]:capA?tipA:sleeve.p[r][i%S]);
   V normal=norm(cross(along,round)*-1.f);
   if(sleeve.share[r]>0)normal=norm(mix(normal,sleeve.under[r][i],sleeve.share[r]));
   const V place=sleeve.p[r][i];skin[r][i]={place,normal,paint(sleeve.at[r][i])};
  }
  if((r==0&&capA)||(r==N-1&&capB)){
   const bool first=r==0;
   Spot q=sleeve.at[r][0],o=sleeve.at[r][S/2];q.y=(q.y+o.y)*.5f;q.z=(q.z+o.z)*.5f;q.side=q.top=0;
   tips[!first]={first?tipA:tipB,norm(first?tipA-centre(1):tipB-centre(N-2)),paint(q)};
  }
 }
 const int from=ghostA,to=N-1-int(ghostB);
 if(!(capA&&ghostA)&&!(capB&&ghostB)){
  // For the graphics card a closed end is one more row, all in one place.
  const int start=from-int(capA);
  if(bodyChip::grid(S,to+int(capB)-start,[&](int i,int j){const int r=start+j;return r<from?tips[0]:r>to?tips[1]:skin[r][i];}))return;
 }
 auto made=[](const bodyChip::Knot &k){return bead(k.p,sheen(k.n,k.col),k.n);};
 static Corner row[2][sidesMost];
 for(int r=0;r<N;r++){
  const int now=r&1;
  for(int i=0;i<=S;i++)row[now][i]=made(skin[r][i]);
  if(r>from&&r<=to)for(int i=0;i<S;i++){
   soft(row[!now][i],row[!now][i+1],row[now][i]);
   soft(row[!now][i+1],row[now][i+1],row[now][i]);
  }
  if((r==0&&capA)||(r==N-1&&capB)){
   const Corner c=made(tips[r>0]);
   for(int i=0;i<S;i++)r==0?soft(c,row[now][i+1],row[now][i]):soft(row[now][i],row[now][i+1],c);
  }
 }
}
// Many small pieces, each a middle and a rim of the same number of faces, such
// as the patches of a giraffe. Faces run from rim[i+1] to rim[i].
struct Fans {
 static constexpr int most=1024;
 int faces,n=0;
 static bodyChip::Knot knots[most][8];
 Fans(int f):faces(f){}
 // rim has faces+1 places.
 bodyChip::Knot *add(const bodyChip::Knot &middle){if(n==most)draw();knots[n][0]=middle;return knots[n++]+1;}
 void draw(){
  if(n&&!bodyChip::grid(faces,2*n-1,[&](int i,int j){return j&1?knots[j/2][i+1]:knots[j/2][0];},true))for(int k=0;k<n;k++){
   Corner c[8];for(int i=0;i<=faces+1;i++)c[i]=bead(knots[k][i].p,sheen(knots[k][i].n,knots[k][i].col),knots[k][i].n);
   for(int i=1;i<=faces;i++)soft(c[0],c[i+1],c[i]);
  }
  n=0;
 }
 ~Fans(){draw();}
};
bodyChip::Knot Fans::knots[Fans::most][8];
// Smooth values between a few given ones.
ONE_COPY float curve(const float *v,const float *at,int n,float t){
 int i=0;while(i<n-2&&t>at[i+1])i++;
 const float d=mx(1e-5f,at[i+1]-at[i]),u=sat((t-at[i])/d);
 auto slope=[&](int j){
  const int a=j?j-1:0,b=j<n-1?j+1:j;
  const float s=(v[b]-v[a])/mx(1e-5f,at[b]-at[a]);
  // Never swing past a station: a waist stays a waist.
  if(j&&j<n-1&&(v[j]-v[j-1])*(v[j+1]-v[j])<=0)return 0.f;
  return s;
 };
 const float a=slope(i)*d,b=slope(i+1)*d,u2=u*u,u3=u2*u;
 return v[i]*(2*u3-3*u2+1)+a*(u3-2*u2+u)+v[i+1]*(3*u2-2*u3)+b*(u3-u2);
}

// ---- One animal ---------------------------------------------------------
// A leg at rest. Joints of the hind leg are stifle and hock, of the foreleg
// elbow and wrist. The three bones may add up to a little more than the hip
// height: what is left over is how bent it stands.
struct Leg {
 float x,y,z;            // Hip or shoulder joint.
 float upper,middle,cannon;
 float lean;             // How far the hock stands behind the foot, 0 to .4.
 float r[5];             // Half width at hip, joint, hock, above and at the foot.
 float deep=1.25f;       // How much deeper than wide the thigh is.
 float splay=0;          // Feet further apart than the hips.
 float sprawl=0;         // 1 for a lizard: knees and elbows out to the side.
};
struct Plan {
 const Station *body;int torso,all; // Stations, tail to skull. The first `torso` are the trunk.
 Leg hind,fore;
 Way way=Way::Hoof;
 float flex=.4f;         // How far the back folds in a gallop, 0 stiff to 1 cheetah.
 float headDown=.5f;     // Angle of the head below level when it looks ahead.
 float headLength=.3f;   // From its joint to the lips.
 float grazeHead=1.35f;  // The same angle with the mouth on the ground.
 float flat=.15f;        // 0 a round trunk, 1 a boxy one.
 float wriggle=0;        // How far the spine swings sideways with the steps, for lizards.
 int only=0;             // -1 draws the hind legs alone, 1 the forelegs, 0 all four.
};
// What a drawer is told about the animal in front of it.
struct Call {int t;float x,y,z,heading,k,phase,d;U id;sexes::Traits self;bool swimming=false,mounted=false;};
struct Beast {
 int t;const Plan &plan;sexes::Traits self;Move move;anatomy::Expression idle;
 float k,lod,z;          // Scale, distance for detail, height of the ground.
 bool close,near,far;    // Under 8 m, under 12 m, beyond 28 m or in the thick of a herd.
 float drop=0,dip=0,arch=0,pitch=0,bob=0,brace=0,bend=0,yaw=0,rest=0,ride=1;
 V joint={},look={};     // Skull joint, and where the head points.
 float headAngle=0,headYaw=0,eat=0; // eat is how far it is into a meal or a drink.
 int legSides=9;
 // How finely it is drawn. The fuller the picture, the sooner it gets simpler,
 // so a herd at arm's length leaves room for whatever is behind it.
 void detail(){
  const int used=count-dynamicBase+bodyChip::corners;
  close=lod<(used<200000?8:3)&&used<330000&&!crowdLOD&&params[144]!=2;near=lod<12&&used<430000&&!crowdLOD;far=lod>28||crowdLOD>1;
 }
};
// The trunk moves as one spring: it rides up and down, rocks, sways, and
// folds in the middle. Hips and shoulders hang on the same rule.
V trunk(const Beast &b,float x,float z){
 const float len=mx(.05f,b.plan.fore.x-b.plan.hind.x),mid=.5f*(b.plan.fore.x+b.plan.hind.x),u=(x-mid)/(.5f*len);
 const Move &m=b.move;
 const float rise=b.bob+b.pitch*(x-mid)+b.arch*(1-u*u)*(b.arch<0?.45f:1)-b.drop-b.dip*sm(-1.f,1.f,u);
 const float sway=.014f*len*m.wave(1,.25f-.12f*u)*(1-.5f*m.gallop)+b.plan.wriggle*len*m.wave(1,.25f-.28f*u);
 const float gather=1-mx(0,b.arch/len)*.35f;
 return pos(mid+(x-mid)*gather,sway,z+rise);
}
V bendAt(V a,V c,float l1,float l2,V toward){
 V d=c-a;float len=root(mx(1e-10f,dot(d,d)));V f=d*(1/len);
 const float reach=mn(len,(l1+l2)*.999f),p=mx(-l1,mn(l1,(l1*l1-l2*l2+reach*reach)/(2*mx(1e-5f,reach))));
 V out=toward-f*dot(toward,f);out=norm(out);
 return a+f*p+out*root(mx(0,l1*l1-p*p));
}
ONE_COPY Beast begin(int t,const Plan &plan,const sexes::Traits &self,float x,float y,float z,float k,float phase,float d,U id){
 const U who=encounter::identity(id);
 const float hip=mx(plan.hind.z,plan.fore.z);
 Beast b{t,plan,self,moving(who,x,y,k,phase,hip,plan.way),anatomy::Expression(id,t),k,d/bonds::detail(),z};
 b.detail();
 b.legSides=b.close?9:b.near?6:crowdLOD>1?3:b.far?4:5;
 b.rest=resting;b.ride=bonds::ridden()?.45f:1;
 b.brace=catchStep(who,x,y,z,k,d);
 if(d<92)contact(x,y,(plan.fore.x-plan.hind.x)*.85f*k,mx(plan.hind.y,plan.fore.y)*2.4f*k,d,z,rgb(0x444527),true);
 const Move &m=b.move;const float len=plan.fore.x-plan.hind.x;
 float low=9;for(int i=0;i<plan.torso;i++)low=mn(low,plan.body[i].z-plan.body[i].down);
 b.drop=mx(0,low-.012f)*b.rest;
 const float run=m.gallop,jump=m.way==Way::Hop?1.f:0.f;
 b.bob=b.ride*hip*(.010f*m.wave(2,.10f)*(1-m.trot)+.030f*m.wave(2,.62f)*m.trot*(1-run)+(.045f+.10f*jump)*m.wave(1,.80f)*run)
   +.004f*b.idle.breath*(1-m.go)*(1-b.rest);
 b.pitch=b.ride*(.085f+.10f*jump)*m.wave(1,.12f)*run+.012f*m.wave(1,.1f)*(1-run);
 b.arch=plan.flex*len*(.14f*m.wave(1,.27f)*run)*b.ride;
 return b;
}
// For animals without a trunk on four legs: fish, snakes, crabs, insects. It
// knows how close it is seen, its breath, its blink and how fast it goes.
// tall is about the height of its body, for the pace of its steps.
Beast loose(const Call &a,float tall=.25f){
 static constexpr Station none[]={{0,0,.1f,.1f,.1f},{.1f,0,.1f,.1f,.1f}};
 static constexpr Plan bare={none,2,2,{-.1f,0,.1f,.05f,.05f,.02f,0,{.01f,.01f,.01f,.01f,.01f}},{.1f,0,.1f,.05f,.05f,.02f,0,{.01f,.01f,.01f,.01f,.01f}}};
 Beast b{a.t,bare,a.self,moving(encounter::identity(a.id),a.x,a.y,a.k,a.phase,tall,Way::Scurry),anatomy::Expression(a.id,a.t),a.k,a.d/bonds::detail(),a.z};
 b.detail();
 b.rest=resting;b.eat=bonds::active?sat(bonds::active[11]):feeding;b.joint=origin;
 return b;
}
// Trunk and neck in one skin. The neck turns along its whole length, so the
// head can graze, drink, look round and nod. paint(Spot) gives the colour.
ONE_COPY void hide(Beast &b,float x,float y,float heading,U id,Dye paint){
 const Plan &q=b.plan;const Station *s=q.body;const int n=q.all,w=q.torso-1,links=n-1-w;const Move &m=b.move;
 float at[24],X[24],Z[24],W[24],Up[24],Dn[24];V c[24],top[24];
 for(int i=0;i<n;i++){
  X[i]=s[i].x;Z[i]=s[i].z;
  const float breath=1+(i<=w?.012f*b.idle.breath*(1-m.go):0);
  W[i]=s[i].w*breath;Up[i]=s[i].up;Dn[i]=s[i].down*(1-.10f*encounter::fatigue);
  at[i]=i?at[i-1]+root(sq(X[i]-X[i-1])+sq(Z[i]-Z[i-1])):0;
  if(i<=w)c[i]=trunk(b,X[i],Z[i]);
 }
 // Lying down, the soft underside spreads instead of sinking into the soil.
 auto look=encounter::gaze(x,y,heading,id);if(foldBody>0)look.angle=0;
 float eat=bonds::active?sat(bonds::active[11]):feeding,glance=bonds::active?mx(-.25f,mn(.25f,bonds::active[12])):headTurn;
 if(!encounter::drinking&&!encounter::feedingPrey)eat*=1-.8f*look.weight;
 if(foldBody>0){eat=0;glance=0;}
 b.eat=eat;
 b.yaw=mx(-1.25f,mn(1.25f,look.angle*.95f+glance*1.3f*(1-.9f*look.weight)));
 // The neck hangs on the front of the trunk, as it lies now.
 V p1=trunk(b,X[w]-.05f,Z[w]),p2=trunk(b,X[w]+.05f,Z[w]);
 const float lead=dot(p2-p1,axisZ)/(.1f*dot(axisZ,axisZ));
 const float nod=-.045f*m.wave(2,.05f)*(1-m.gallop)+.10f*m.wave(1,.30f)*m.gallop;
 auto chain=[&](float down,float face,V *out,V *tops){
  // Rest directions, each turned by its share of the bend.
  float px=0,pz=0;V start=c[w];
  for(int i=w+1;i<n;i++){
   const float f=float(i-w)/links,a=down*(.35f+.65f*f),dx=X[i]-X[i-1],dz=Z[i]-Z[i-1];
   px+=dx*cos1(a)+dz*sin1(a);pz+=dz*cos1(a)-dx*sin1(a);
   const float e=.62f*b.yaw*f*f;
   out[i]=start+axisX*(px*cos1(e))+axisY*(px*sin1(e))+axisZ*pz;
   tops[i]={-sin1(a),0,cos1(a)};
  }
  return dot(out[n-1]-origin,axisZ)/dot(axisZ,axisZ)-q.headLength*sin1(face);
 };
 const float still=nod-lead*.6f;
 float down=still,face=q.headDown+.4f*nod;
 V spare[24];
 if(eat>.01f&&links>0){
  // Bend until the lips reach the grass, the water or the prey.
  const float goal=encounter::drinking?.012f:encounter::feedingPrey?.10f:.035f,muzzle=encounter::drinking?mn(q.grazeHead,1.12f):q.grazeHead;
  // No neck folds past straight down. A short one lowers the shoulders too.
  const float up=angleOf(Z[n-1]-Z[w],X[n-1]-X[w]),most=up+1.30f;
  const float left=mn((q.way==Way::Hoof||q.way==Way::Pace?.16f:.42f)*q.fore.z,.85f*mx(0,chain(most,muzzle,c,spare)-goal));
  if(left>.004f){
   b.dip=left*eat;for(int i=0;i<=w;i++)c[i]=trunk(b,X[i],Z[i]);
  }
  float lo=-.2f,hi=most;
  for(int i=0;i<9;i++){const float a=.5f*(lo+hi);if(chain(a,muzzle,c,spare)>goal)lo=a;else hi=a;}
  const float bite=encounter::drinking?0:.030f*sin1(5.1f*T+TAU*b.idle.seed);
  down=mix(still,lo+bite,eat);face=mix(face,muzzle+1.4f*bite,eat);
 }
 if(foldBody>0)face+=.45f*foldBody; // Fallen, the neck lies as it was carried and the chin tucks in.
 else if(b.rest>0)down+=.10f*b.rest;
 chain(down,face,c,spare);
 b.bend=down;b.headAngle=face;b.headYaw=b.yaw;b.joint=c[n-1];
 if(!links){b.headAngle=q.headDown;}
 const int rings=b.close?30:b.near?20:b.far?(crowdLOD>1?5:8):12,sides=b.close?18:b.near?12:b.far?6:8;
 float CX[24],CY[24],CZ[24];
 for(int i=0;i<n;i++){V o=c[i]-origin;const float e=1/dot(axisZ,axisZ);CX[i]=dot(o,axisX)*e;CY[i]=dot(o,axisY)*e;CZ[i]=dot(o,axisZ)*e;}
 const float full=at[n-1];
 auto mid=[&](float t){return pos(curve(CX,at,n,t),curve(CY,at,n,t),curve(CZ,at,n,t));};
 // The collar lies on the skin itself, half way along the neck: the same
 // section as the coat there, a finger wider. It comes first,
 // because legs and stripes read the trunk's skin after this.
 V color;
 if(bonds::collared(color)){
  const float place=links>0?mix(at[w],at[n-1],.55f):mix(at[w-1],at[w],.6f);
  const float half=mn(.05f,.34f*curve(Dn,at,n,place)),room=.012f;
  open(b.far?8:16);V throat={},along={};
  for(int i=0;i<4;i++){
   const float d=i==0?-1:i==1?-.72f:i==2?.72f:1,t=mn(full,mx(0,place+d*half)),e=i%3?room+.012f:room*.2f;
   V o=mid(t);along=norm(mid(mn(full,t+.03f*full))-mid(mx(0,t-.03f*full)));
   V side=norm(axisY-along*dot(axisY,along)),up=cross(along,side);
   const float low=curve(Dn,at,n,t)*1.02f+e,flat=q.flat*sm(full,at[w],t);
   ring(o,side*b.k,up*b.k,curve(W,at,n,t)*1.02f+e,curve(Up,at,n,t)*1.02f+e,low,{},flat);
   if(i==1||i==2)throat=throat+(o-up*(low*b.k))*.5f;
  }
  stitch([&](const Spot&){return color;},false,false);
  bonds::buckle(throat,mx(c[w?w-1:0].z,c[n-1].z)+.45f*b.k,mn(.048f,.9f*half));
 }
 open(sides);
 V line[3];
 for(int i=0;i<=rings;i++){
  // More rings where the neck bends and where the rump closes.
  const float t=full*i/rings;
  if(!i){line[1]=mid(0);line[2]=mid(full/rings);line[0]=line[1]*2-line[2];}
  else{line[0]=line[1];line[1]=line[2];line[2]=i<rings?mid(full*(i+1)/rings):line[1]*2-line[0];}
  V along=norm(line[2]-line[0]);
  V side=norm(axisY-along*dot(axisY,along));V up=cross(along,side);
  const float size=b.k;
  float wide=curve(W,at,n,t),high=curve(Up,at,n,t),low=curve(Dn,at,n,t);
  // Lying on its belly it is a little wider and lower.
  const float lie=b.rest*sm(at[w],at[w]*.8f,t);wide*=1+.10f*lie;
  Spot r={t/full,curve(X,at,n,t),0,curve(Z,at,n,t),0,0};
  ring(line[1],side*size,up*size,mx(.002f,wide),mx(.002f,high),mx(.002f,low),r,q.flat*sm(full,at[w],t));
 }
 stitch(paint);
}
// Everything between begin and end is drawn in the head's own axes: pos() is
// then measured from the skull joint, ahead along the muzzle, left, and up.
struct Head {
 V p=origin,x=axisX,y=axisY,z=axisZ;
 Head(const Beast &b){
  const float c=cos1(b.headYaw),s=sin1(b.headYaw);
  V f=x*c+y*s,side=y*c-x*s;
  const float a=cos1(b.headAngle),d=sin1(b.headAngle);
  origin=b.joint;axisX=f*a-z*d;axisZ=z*a+f*d;axisY=side;
  // It tips its head a little when it looks at someone.
  const float tip=.10f*b.headYaw*(1-b.move.gallop),e=cos1(tip),g=sin1(tip);
  V u=axisY*e+axisZ*g;axisZ=axisZ*e-axisY*g;axisY=u;
 }
 ~Head(){origin=p;axisX=x;axisY=y;axisZ=z;}
};
// A closed skin through stations along x, in whatever axes are current. Skulls,
// muzzles, shells, fish and anything else with one long axis.
ONE_COPY void shell(const Beast &b,const Station *s,int n,Dye paint,int rings=12,int sides=14,float flat=0){
 float at[24],X[24],Z[24],W[24],Up[24],Dn[24];
 for(int i=0;i<n;i++){at[i]=i?at[i-1]+root(sq(s[i].x-s[i-1].x)+sq(s[i].z-s[i-1].z)):0;X[i]=s[i].x;Z[i]=s[i].z;W[i]=s[i].w;Up[i]=s[i].up;Dn[i]=s[i].down;}
 if(!b.close){rings=b.near?rings*2/3:b.far?crowdLOD>1?3:4:rings/2;sides=b.near?sides*2/3:b.far?5:sides/2;}
 rings=int(mx(3,rings));open(int(mx(5,sides)));
 for(int i=0;i<=rings;i++){
  const float t=at[n-1]*i/rings,z=curve(Z,at,n,t),x=curve(X,at,n,t);
  ring(pos(x,0,z),axisY,axisZ,mx(.001f,curve(W,at,n,t)),mx(.001f,curve(Up,at,n,t)),mx(.001f,curve(Dn,at,n,t)),{float(i)/rings,x,0,z,0,0},flat);
 }
 stitch(paint);
}
// A skin along any posed line: tails, trunks, tentacles, snakes, horns. r is
// the half width at each point, in rig units. paint sees u along it, and side
// and top around it. x is the length so far.
ONE_COPY void hose(const V *p,const float *r,int n,Dye paint,int sides=8,float deep=1,V up=V{0,0,0}){
 if(crowdLOD)sides=crowdLOD>1?3:4;
 V ref=dot(up,up)>0?up:axisZ;
 open(sides);const float k=root(dot(axisZ,axisZ));float far=0,full=1e-6f;
 for(int i=1;i<n;i++)full+=root(dot(p[i]-p[i-1],p[i]-p[i-1]));
 for(int i=0;i<n;i++){
  if(i)far+=root(dot(p[i]-p[i-1],p[i]-p[i-1]));
  V d=norm(p[int(mn(n-1,i+1))]-p[int(mx(0,i-1))]);
  // Carry the frame along, so a curl never twists.
  V side=cross(ref,d);if(dot(side,side)<1e-8f*dot(ref,ref))side=cross(axisX,d);side=norm(side);
  V top=cross(d,side);ref=top;
  ring(p[i],side*k,top*k,mx(.0008f,r[i]),mx(.0008f,r[i]*deep),mx(.0008f,r[i]*deep),{far/full,far/k,0,0,0,0});
 }
 stitch(paint);
}
// One lock of a mane, beard or brush: a curved, flattened, pointed tuft.
ONE_COPY void lock(V root0,V dir,V fall,float len,float r,V col,int steps=4){
 const float k=root(dot(axisZ,axisZ));steps=int(mn(crowdLOD?2:7,steps));
 V p=root0,d=norm(dir),g=norm(fall),c[8];float w[8];c[0]=p;w[0]=r*.8f;
 for(int i=0;i<steps;i++){
  const float v=float(i+1)/steps;
  c[i+1]=p=p+norm(d*(1-v)+g*v)*(len*k/steps);w[i+1]=r*(1-.92f*v*v);
 }
 hose(c,w,steps+1,[&](const Spot &s){return col*(1.04f-.16f*s.u);},6,.45f,cross(d,g)*k);
}
// The place on the trunk's skin next to a place on a leg at rest.
ONE_COPY Spot onTrunk(const Beast &b,const Spot &s){
 const Station *q=b.plan.body;int i=0;while(i<b.plan.torso-2&&s.x>q[i+1].x)i++;
 const float u=sat((s.x-q[i].x)/mx(1e-4f,q[i+1].x-q[i].x));
 const float z=mix(q[i].z,q[i+1].z,u),h=s.z>z?mix(q[i].up,q[i+1].up,u):mix(q[i].down,q[i+1].down,u);
 // The outside of a thigh is flank, never belly.
 const float top=mx(-.22f,mn(1,(s.z-z)/mx(.01f,h)));
 // hide() counts u by length.
 float before=0,full=0;
 for(int e=1;e<b.plan.all;e++){const float l=root(sq(q[e].x-q[e-1].x)+sq(q[e].z-q[e-1].z));full+=l;if(e<=i)before+=l;else if(e==i+1)before+=u*l;}
 return {before/full,s.x,s.y,s.z,(s.y>0?1.f:-1.f)*root(1-top*top),top};
}
// Muscle under one skin: what stands out of the trunk near the top of a leg is
// pressed back onto the trunk's surface, and rises from it further down.
ONE_COPY V flush(const Beast &b,const Leg &l,V hip,V p,float keep,V &normal){
 normal=axisY*(dot(p-hip,axisY)<0?-1.f:1.f);
 const float e=1/dot(axisZ,axisZ);const V o=p-hip;
 const float x=l.x+dot(o,axisX)*e,z=l.z+dot(o,axisZ)*e,y=dot(p-trunk(b,l.x,l.z),axisY)*e;
 const Station *q=b.plan.body;const int n=int(mn(b.plan.all,b.plan.torso+1));
 if(x<q[0].x||x>q[n-1].x)return p;
 int i=0;while(i<n-2&&x>q[i+1].x)i++;
 const float u=(x-q[i].x)/mx(1e-4f,q[i+1].x-q[i].x),c=mix(q[i].z,q[i+1].z,u);
 const float w=mx(.004f,mix(q[i].w,q[i+1].w,u)),h=mx(.004f,z>c?mix(q[i].up,q[i+1].up,u):mix(q[i].down,q[i+1].down,u));
 const float round=mx(1e-4f,root(sq(y/w)+sq((z-c)/h))),e4=sq(sq(y/w/round))+sq(sq((z-c)/h/round));
 // The trunk is a little boxy, as ring() draws it.
 const float far=round/mix(1,1/mx(.62f,root(root(e4))),b.plan.flat);
 normal=norm(axisY*(y/(w*w))+axisZ*((z-c)/(h*h)));
 if(far<=.97f)return p;
 const float to=(.97f+(far-.97f)*keep)/far;
 return p+axisY*(y*(to-1))+axisZ*((z-c)*(to-1));
}
// All four legs. coat is the paint of the trunk, and paint(Spot,fore,side)
// that of the legs, where u runs from hip (0) to foot (1). One turns into the
// other over the thigh.
// boot(foot,fore,side,fold) draws the hoof or paw at the end: ground is under
// it, axisX ahead. Use hoof() or paw().
ONE_COPY void legs(const Beast &b,Dye flank,LegDye paint,Boot boot){
 const Plan &q=b.plan;const Move &m=b.move;const float k=b.k;
 for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2){
  if(q.only&&q.only!=i)continue;
  const Leg &l=i>0?q.fore:q.hind;
  Foot f=foot(m,i,j,l.z);
  V hip=trunk(b,l.x,l.z)+axisY*(j*l.y);
  const float stand=mx(.012f,l.r[4]*.55f);
  // A stance under the joint. Running, the feet come in under the middle.
  float side=l.y*(1-.34f*mx(m.trot,m.gallop))+l.splay;
  V sole=pos(l.x+f.reach+.09f*b.brace*i,j*(side+.05f*b.brace),stand+f.lift);
  if(!foldBody){
   sole.z+=(legSupport(sole.x,sole.y,b.z,k*.22f)-origin.z);
   if(b.rest>0){
    // Folded under: forelegs tucked back or laid ahead, hind feet beside it.
    const bool paws=q.way==Way::Paw||q.way==Way::Scurry||q.way==Way::Hop;
    V lie=pos(l.x+(i>0?paws?.62f*l.cannon+.55f*l.middle:.34f*l.middle:.42f*l.middle),j*(l.y+(i>0?.25f:.9f)*l.r[0]),stand*.9f);
    sole=mix(sole,lie,b.rest);
   }
  }
  // The lower bone leans with the leg and folds back as the foot lifts.
  V up=norm(hip-sole),ahead=axisX*(1/k);
  const float tilt=(i>0?.02f:l.lean)*(1-b.rest);
  V bone=norm(norm(up*.45f+axisZ*(.55f/k))-ahead*tilt+ahead*(f.fold*(i>0?1.25f:.95f)));
  if(b.rest>0){
   const bool paws=q.way!=Way::Hoof&&q.way!=Way::Pace;
   V laid=norm(ahead*(i>0?paws?-1.f:1.f:-1.f)+axisZ*((i>0?.12f:.35f)/k));
   bone=norm(mix(bone,laid,b.rest));
  }
  V hock=sole+bone*(l.cannon*k);
  V bent=bendAt(hip,hock,l.upper*k,l.middle*k,(i>0?ahead*-1.f:ahead)*(1-l.sprawl)+axisY*(j*1.1f*l.sprawl/k)+axisZ*(.8f*l.sprawl/k)+axisY*(j*(.10f+.35f*b.rest)/k)+axisZ*(b.rest*(i>0?.5f:.9f)/k));
  if(foldBody>0){V knee,end;care::fold(i,j,hip,l.z,knee,end);bent=knee;sole=end;hock=mix(knee,end,.42f)-axisX*(.05f*l.z);}
  care::segment(i,j,0,hip,hock);
  // One skin from hip to foot, rounded over each joint.
  const V J[4]={hip,bent,hock,sole};
  auto path=[&](float t){
   const int s=int(mn(2,fl(t)));const float u=t-s;V p=mix(J[s],J[s+1],u);
   const float soft=.24f;
   if(u<soft&&s>0){const float e=(soft-u)/soft;p=p+(mix(J[s],J[s-1],soft)-J[s]+(mix(J[s],J[s+1],soft)-J[s]))*(.25f*e*e);}
   if(u>1-soft&&s<2){const float e=(u-1+soft)/soft;p=p+(mix(J[s+1],J[s],soft)-J[s+1]+(mix(J[s+1],J[s+2],soft)-J[s+1]))*(.25f*e*e);}
   return p;
  };
  // Thigh and forearm carry the muscle. The joints are bone under skin.
  const float r0=l.r[0],r1=l.r[1],r2=l.r[2],r3=l.r[3],r4=l.r[4];
  const float T0[]={0,.14f,.48f,1,1.45f,2,2.5f,3},R0[]={r0*.62f,r0*.88f,mix(r0,r1,.28f),r1,mix(r1,r2,.55f),r2*1.06f,r3,r4};
  const float D0[]={l.deep*1.15f,l.deep*1.22f,l.deep*1.10f,mix(l.deep,1,.35f),i<0?1.12f:1.06f,1.16f,1.05f,1.08f};
  const int each=b.close?5:b.near?3:crowdLOD>1?1:2,total=each*3;
  auto part=[&](int from,int to){
   open(b.legSides);
   for(int a=from;a<=to;a++){
    const float t=3.f*a/total;V c=path(t),d=norm(path(mn(3,t+.04f))-path(mx(0,t-.04f)));
    V s=norm(axisY-d*dot(axisY,d)),front=cross(d,s);
    const float w=curve(R0,T0,8,t),h=w*curve(D0,T0,8,t);
    // The top of the limb lies under the skin of the flank and comes out of
    // it gradually, so it reads as muscle and not as a part put on.
    const float in=sq(mx(0,1-t/.42f));c=c-axisY*(j*in*(.30f*l.y+.55f*r0));
    // top is the front of the leg, bottom its back: a calf sits behind.
    ring(c,s*k,front*k,w,h,h*(i<0&&t<1.7f?1.14f:1.04f),{t/3,l.x,j*l.y,mix(l.z,0,t/3),0,0});
    for(int e=0;e<=sleeve.sides;e++){Spot &q=sleeve.at[sleeve.n-1][e];q.x+=h*q.top;q.y=j*l.y+w*q.side;q.z=mix(l.z,0,t/3);}
    if(t<1){
     const int row=sleeve.n-1;
     for(int e=0;e<=sleeve.sides;e++){V &p=sleeve.p[row][e];p=flush(b,l,hip,p,sm(.05f,.95f,t),sleeve.under[row][e]);}
     // The light of the flank fades into that of the leg.
     sleeve.share[row]=1-sm(.25f,.95f,t);
    }
   }
  };
  auto coat=[&](const Spot &s){V c=paint(s,i,j);return s.u<.24f?mix(flank(onTrunk(b,s)),c,sm(.06f,.24f,s.u)):c;};
  if(crowdLOD>1){
   // One skin of three pieces. Its top is inside the flank and needs no end.
   part(0,total);stitch(coat,false);care::segment(i,j,1,hock,sole);
  }else{
   part(0,each*2+1);stitch(coat,true,false,false,true);
   care::segment(i,j,1,hock,sole);
   part(each*2-1,total);stitch(coat,false,true,true,false);
  }
  {
   // Hooves point along the leg in the air and lie flat on the ground.
   V o=origin,x=axisX,z=axisZ;const float a=-.75f*f.fold*(b.rest>0?0:1);
   origin=sole-axisZ*stand;
   if(!foldBody&&a){axisX=x*cos1(a)+z*sin1(a);axisZ=z*cos1(a)-x*sin1(a);origin=sole-axisZ*stand;}
   if(foldBody>0){V d=norm(sole-hock)*k;axisZ=d*-1.f;axisX=norm(cross(axisY,axisZ))*k;if(dot(axisX,x)<0)axisX=axisX*-1.f;origin=sole-axisZ*stand;}
   // In a crowd a soft foot is one small block in the colour of the leg.
   if(crowdLOD>1&&q.way==Way::Paw)rod(pos(-r4,0,r4*.8f),pos(1.9f*r4,0,r4*.6f),k*r4*1.05f,k*r4*.9f,sleeve.n?paint(sleeve.at[sleeve.n-1][0],i,j):V{},4);
   else boot(i,j,l);
   origin=o;axisX=x;axisZ=z;
  }
  care::finishLeg();
 }
}
// A hoof under the foot. Cloven ones have two toes, a horse has one.
ONE_COPY void hoof(const Beast &b,const Leg &l,bool cloven,V horn,V band,float size=1){
 const float r=l.r[4]*size*1.2f,h=r*1.7f;
 if(!b.near){rod(pos(0,0,h),pos(r*.2f,0,0),b.k*r*.9f,b.k*r*1.15f,horn,crowdLOD>1?3:5);return;}
 for(int j=cloven?-1:0;j<=1;j+=2){
  const float y=j*r*.50f,w=cloven?r*.50f:r;
  open(b.close?8:6);
  ring(pos(-.10f*r,y*.8f,h*1.1f),axisY,axisX,w*.82f,r*.75f,r*.70f,{0,0,0,h,0,0});
  ring(pos(.05f*r,y,h*.72f),axisY,axisX,w,r*.95f,r*.85f,{.4f,0,0,h*.7f,0,0});
  ring(pos(.22f*r,y,0),axisY,axisX,w*1.13f,r*(cloven?1.45f:1.25f),r*.92f,{1,0,0,0,0,0});
  stitch([&](const Spot &s){return mix(band,horn,sm(.0f,.35f,s.u));});
  if(!cloven)break;
 }
}
// A soft paw with four toes, and claws where the animal shows them.
ONE_COPY void paw(const Beast &b,const Leg &l,V fur,V claw,float size=1,float claws=0){
 const float r=l.r[4]*size*1.25f;
 if(crowdLOD>1){rod(pos(-1.f*r,0,.6f*r),pos(1.4f*r,0,.5f*r),b.k*r*.8f,b.k*r*.7f,fur*.92f,4);return;}
 const Station s[]={{-.95f*r,.62f*r,.55f*r,.50f*r,.60f*r},{-.2f*r,.80f*r,.92f*r,.72f*r,.78f*r},{.75f*r,.62f*r,1.08f*r,.58f*r,.60f*r},{1.35f*r,.46f*r,.86f*r,.38f*r,.44f*r}};
 shell(b,s,4,[&](const Spot &q){return fur*mix(.80f,1,sm(-.8f,.1f,q.top));},b.close?6:4,b.close?10:8);
 if(!b.near)return;
 for(int j=0;j<4;j++){
  const float v=(j-1.5f)*.52f*r,u=(1.42f-.14f*sq(j-1.5f))*r;
  oval(pos(u,v,.42f*r),{.50f*r,.29f*r,.42f*r},fur,6);
  if(claws>0&&b.close)rod(pos(u+.36f*r,v,.42f*r),pos(u+(.40f+claws)*r,v,.14f*r),b.k*.10f*r,0,claw,4);
 }
}
// Male and female parts as sexes::marks draws them, carried by the trunk.
ONE_COPY void sexed(const Beast &b,float hind,float belly,float gap,V skin){
 if(!b.near||b.rest>.3f)return;
 V o=origin;origin=trunk(b,hind,belly)-axisX*hind-axisZ*belly;
 sexes::marks(b.self,b.t,hind,belly,gap,b.k,skin);origin=o;
}
// A tail that follows its root with a delay. rise is the angle at the root
// above level behind it, curl what it adds towards the tip, both in radians.
struct Tail {float len,rise,curl,r0,r1,tip=.3f,wag=.2f,rate=2;};
ONE_COPY V tail(const Beast &b,const Tail &q,Dye paint){
 const Station &s=b.plan.body[0];
 V p=trunk(b,s.x+.35f*s.up,s.z+.45f*s.up);const float k=b.k;
 constexpr int most=13;V c[most];float r[most];
 const int n=b.close?most:b.near?8:4;
 const float run=b.move.gallop,time=T*q.rate+TAU*b.idle.seed;
 c[0]=p;r[0]=q.r0;
 for(int i=1;i<n;i++){
  const float u=float(i)/(n-1),v=(i-.5f)/(n-1);
  float a=q.rise+q.curl*v+(.30f*run+.05f*b.move.wave(2,-.3f*v))*(1-v*.4f);
  // On the ground it lies along the ground.
  if(b.rest>0)a=mix(a,mx(-.9f,-1.1f*(1-v)),b.rest);
  if(foldBody>0)a=mix(a,-.25f,foldBody);
  const float w=q.wag*sin1(time-2.2f*v)*(.25f+v)+.16f*b.move.wave(1,-.35f*v);
  c[i]=c[i-1]+(axisX*(-cos1(a)*cos1(w))+axisY*sin1(w)+axisZ*(sin1(a)*cos1(w)))*(q.len/(n-1));
  if(!foldBody){const float low=dot(c[i]-origin,axisZ)/dot(axisZ,axisZ)-q.r0*.4f;if(low<0)c[i]=c[i]-axisZ*low;}
  r[i]=mix(q.r0,q.r1,sm(0,.5f,u))*(1-(1-q.tip)*sm(.62f,1,u));
 }
 hose(c,r,n,paint,b.close?9:b.near?6:4);
 return c[n-1];
}
// ---- Faces --------------------------------------------------------------
// An eye in its socket: a dark ball, a coloured iris, a pupil, a wet shine,
// and a lid of fur that really closes. y is given for the left eye. pupil is
// 1 for round, less for a slit, more than 1 for the wide bar of a grazer.
ONE_COPY void eye(const Beast &b,float x,float y,float z,float r,V iris,V lid,float pupil=1,float ahead=.35f,float size=.56f){
 const float open=foldBody>0?.10f:mn(b.idle.blink,1-.85f*sm(.75f,1,b.rest)*sm(.2f,.6f,sin1(T*.21f+TAU*b.idle.seed)));
 for(int j=-1;j<=1;j+=2){
  V c=pos(x,j*y,z);
  if(crowdLOD>1)continue;
  if(!b.near){oval(c,{r*.85f,r*.85f,r*.85f},anatomy::ink,5);continue;}
  V X=axisX,Y=axisY,Zz=axisZ;
  // The eye's own axes: out through the pupil, along the lid, and up.
  V out=norm(X)*ahead+norm(Y)*(j*root(1-ahead*ahead));out=norm(out);
  V up=norm(Zz-out*dot(Zz,out)),along=cross(up,out);const float k=b.k;
  axisX=out*k;axisY=along*k;axisZ=up*k;
  oval(c,{r,r*1.04f,r},rgb(0x17110f),8);
  const float h=mx(.06f,open);
  // Flat discs just proud of the ball.
  auto disc=[&](V m,float w,float t,V col,V rim,int n){
   V mid=m+out*(k*r*.05f);
   Corner first=bead(mid,sheen(out*.4f+up*.75f,col)),last={};
   for(int i=0;i<=n;i++){
    const float a=TAU*(i%n)/n;const float cy=w*cos1(a),cz=t*sin1(a);
    V q=m+along*(k*cy)+up*(k*cz)-out*(k*(r-root(mx(0,r*r-cy*cy-cz*cz)))*.9f);
    Corner e=bead(q,sheen(out*.4f+up*.75f,rim));
    if(i)soft(first,last,e);last=e;
   }
  };
  const float wide=r*.80f;
  disc(c+out*(k*r*1.01f),wide,wide*h,iris,iris*.55f,10);
  disc(c+out*(k*r*1.05f),wide*size*pupil,wide*size*(pupil>1?.72f:1.15f)*h,rgb(0x0b0809),rgb(0x0b0809),8);
  {
   // A closed eye keeps its glint at no size, so the corners stay the same.
   const float seen=open>.35f?1.f:.001f;
   V s=c+out*(k*r*1.10f)+up*(k*r*.32f*h)+along*(k*r*.24f*(j>0?1:-1));
   disc(s,r*.21f*seen,r*.21f*h*seen,rgb(0xffffff),rgb(0xffffff),6);
   if(b.close)disc(s-up*(k*r*.62f*h)-along*(k*r*.40f*(j>0?1:-1)),r*.09f*seen,r*.09f*seen,rgb(0xdfe9f4),rgb(0xdfe9f4),5);
  }
  // Upper lid: part of a slightly larger ball, down to where it is open.
  const int n=b.close?8:6,rows=3;const float big=1.13f*r,to=mix(-.35f,1.02f,open);
  Corner prev[rows+1],cur[rows+1];
  for(int i=0;i<=n;i++){
   const float a=PI*(-.62f+1.24f*i/n),droop=.22f*sq(a/(PI*.62f));
   for(int e=0;e<=rows;e++){
    const float g=mix(1.45f,mn(1.4f,to-droop),float(e)/rows);
    V d=(out*cos1(a)+along*sin1(a))*cos1(g)+up*sin1(g);
    cur[e]=bead(c+d*(k*big),sheen(d,e==rows?lid*.38f:lid));
    if(i&&e){soft(prev[e-1],cur[e-1],cur[e]);soft(prev[e-1],cur[e],prev[e]);}
   }
   for(int e=0;e<=rows;e++)prev[e]=cur[e];
  }
  axisX=X;axisY=Y;axisZ=Zz;
 }
}
// Almond eyes with a dark rim that keeps a pale iris clean: pupil, iris and rim
// are one skin, and both lids are fur with a black edge. slant lifts the outer
// corner. The upper lid really closes.
ONE_COPY void almond(const Beast &b,V at,float r,V iris,V lid,float ahead,float pupil,float slant=.20f){
 if(crowdLOD>1)return;
 if(!b.near){for(int j=-1;j<=1;j+=2)oval(pos(at.x,j*at.y,at.z),{r*.82f,r*.82f,r*.75f},anatomy::ink,5);return;}
 const float open=foldBody>0?.08f:mn(b.idle.blink,1-.85f*sm(.75f,1,b.rest)*sm(.2f,.6f,sin1(T*.21f+TAU*b.idle.seed)));
 const float k=b.k;const V ink=rgb(0x100d0e);
 for(int j=-1;j<=1;j+=2){
  const V c=pos(at.x,j*at.y,at.z),X=norm(axisX),Y=norm(axisY)*float(j),Z=norm(axisZ);
  const V out=norm(X*ahead+Y*root(1-ahead*ahead));
  V up=norm(Z-out*dot(Z,out)),along=norm(cross(up,out));if(dot(along,Y)<0)along=along*-1.f;
  const V l=along*cos1(slant)+up*sin1(slant),u=up*cos1(slant)-along*sin1(slant);
  // Wind every face outward on both sides.
  auto tri=[&](const Corner &p,const Corner &q,const Corner &o){j>0?soft(p,q,o):soft(q,p,o);};
  const V light=out*.35f+up*.75f;
  const float A[]={pupil,pupil+.05f,.84f,.95f,1.12f};const V C[]={ink,iris*.80f,iris,ink,ink};
  const int n=b.close?10:8;const Corner mid=bead(c+out*(k*r),sheen(light,ink));Corner row[2][13];
  for(int i=0;i<5;i++)for(int e=0;e<=n;e++){
   const float t=TAU*(e%n)/n,s=sin1(A[i]),h=sin1(t);
   // The iris is darker under the lid and brighter below, like wet glass.
   const V d=out*cos1(A[i])+(l*cos1(t)+u*h)*s;
   row[i&1][e]=bead(c+d*(k*r),sheen(light,i&&i<3?C[i]*(1-.16f*h):C[i]));
   if(!e)continue;
   if(!i)tri(mid,row[0][e-1],row[0][e]);
   else{tri(row[!(i&1)][e-1],row[i&1][e-1],row[i&1][e]);tri(row[!(i&1)][e-1],row[i&1][e],row[!(i&1)][e]);}
  }
  for(int g=0;g<(b.close?2:1);g++){
   const V o=norm(out+up*(g?-.42f:.40f)+Y*(g?-.25f:.18f)-X*(g?-.2f:0));const float w=g?.10f:.20f;
   const Corner m=bead(c+o*(k*r*1.05f),sheen(light,rgb(0xffffff)));Corner a={},z={};
   for(int e=0;e<=6;e++){
    z=bead(c+(o+(l*cos1(TAU*(e%6)/6)+u*sin1(TAU*(e%6)/6))*w)*(k*r*1.02f),sheen(light,rgb(g?0xb9cfe0:0xffffff)));
    if(e)tri(m,a,z);
    a=z;
   }
  }
  const int m=b.close?7:5;constexpr float far=1.32f;
  for(int g=-1;g<=1;g+=2){
   Corner old[5],now[5];
   for(int i=0;i<=m;i++){
    const float a=far*(2.f*i/m-1),bow=1-sq(a/far);
    const float low=-.60f*bow-.02f,rim=g>0?mix(low+.02f,.76f*bow+.02f,open):low;
    const float H[]={rim,rim+g*.17f,rim+g*.24f,.5f*(rim+g*1.69f),1.45f*g};
    for(int e=0;e<5;e++){
     const float t=H[e];const V d=(out*cos1(a)+l*sin1(a))*cos1(t)+u*sin1(t);
     now[e]=bead(c+d*(k*r*(e==0?1.05f:e==4?.80f:1.12f)),sheen(norm(d+up*.2f),e<2?ink:lid));
     if(i&&e){
      if(g>0){tri(old[e-1],now[e-1],now[e]);tri(old[e-1],now[e],old[e]);}
      else{tri(now[e-1],old[e-1],now[e]);tri(now[e],old[e-1],old[e]);}
     }
    }
    for(int e=0;e<5;e++)old[e]=now[e];
   }
  }
 }
}
// A leaf-shaped ear with a hollow front. base and tip are for the left one.
// round is 0 for a leaf like a deer's, 1 for a round one like a bear's, and
// -1 for a triangle like a cat's, widest at its foot.
ONE_COPY void ear(const Beast &b,V base,V tip,float w,V outer,V inner,float round=0,float cup=.3f,float forward=.6f){
 for(int j=-1;j<=1;j+=2){
  const float t=b.idle.twitch(j),back=.35f*b.move.gallop;
  V p=pos(base.x,j*base.y,base.z),q=pos(tip.x-(.10f+.25f*t)*back*(tip.z-base.z)-.18f*t*w,j*(tip.y+.35f*t*w),tip.z-.12f*t*w);
  V d=q-p;const float k=b.k,len=root(dot(d,d))/k;V f=norm(d);
  // Which way the hollow looks: ahead and out to its own side.
  V face=axisX*(forward/k)+axisY*(j*root(1-forward*forward)/k);face=norm(face-f*dot(face,f));V side=cross(face,f);
  if(b.far){rod(p,q,k*w*.8f,0,outer,3);continue;}
  const int n=b.close?7:4;open(b.close?10:6);
  for(int i=0;i<=n;i++){
   const float u=float(i)/n;
   const float pointed=(.62f+1.35f*u*(1-u*.55f))*root(mx(0,1-u*u*u))*(1-.38f*u),disc=root(mx(0,1-sq(sq(u))))*(.80f+.35f*sin1(PI*mn(1,u*.9f)));
   const float cat=1.12f*(1-.55f*u)*root(mx(0,1-sq(sq(u))));
   const float s=mx(.03f,round<0?mix(pointed,cat,-round):mix(pointed,disc,round))*w;
   V c=p+f*(k*len*u)-face*(k*cup*w*sin1(PI*mn(1,u*.95f))*.5f);
   ring(c,side*k,face*k,s,s*mix(.34f,.10f,u),s*.42f,{u,0,0,0,0,0});
  }
  stitch([&](const Spot &s){return mix(outer,inner*1.18f,sm(.25f,.75f,s.top)*sm(1.f,.86f,s.u)*sm(.98f,.72f,ab(s.side)));});
 }
}
// A wet nose pad with nostrils. w is its half width.
ONE_COPY void nose(const Beast &b,float x,float z,float w,float h,V col,float gap=.45f){
 oval(pos(x,0,z),{w*.62f,w,h},col,b.close?9:7);
 if(!b.near)return;
 oval(pos(x+w*.30f,0,z+h*.42f),{w*.22f,w*.42f,h*.22f},mix(col,rgb(0xffffff),.35f),6);
 for(int j=-1;j<=1;j+=2)oval(pos(x+w*.42f,j*w*gap,z-h*.05f),{w*.24f,w*.24f,h*.30f},col*.32f,6);
}
ONE_COPY void whiskers(const Beast &b,float x,float y,float z,float len,V col,int n=3){
 if(!b.close)return;
 for(int j=-1;j<=1;j+=2)for(int i=0;i<n;i++){
  const float a=(i-(n-1)*.5f)*.30f+.05f*b.idle.twitch(j);
  V p=pos(x-i*.006f,j*y,z+a*.012f);
  rod(p,p+axisY*(j*len)+axisZ*(a*len*.7f)-axisX*(len*.28f),b.k*.0022f,0,col,3);
 }
}
// A line of dark skin between two places on the left side, mirrored: lips,
// tear marks, brows.
ONE_COPY void line(const Beast &b,V p,V q,float r,V col){
 if(b.near)for(int j=-1;j<=1;j+=2)rod(pos(p.x,j*p.y,p.z),pos(q.x,j*q.y,q.z),b.k*r,b.k*r*.7f,col,4);
}
// Steady patches in a coat. blot is smooth noise from 0 to 1 at a resting
// place, size metres across.
float blot(float x,float y,float z,float size,U seed=0){
 const float s=1/size;
 return .5f*(noise(x*s+seed*7.3f+31,z*s+y*s*.6f+17)+noise(y*s*1.1f+5.1f+seed*3.7f,x*s*.9f+z*s*.4f+61));
}

}
