// Passenger cars. A car is a short list of numbers: its axles, the line of the
// bonnet, belt and roof seen from the side, and how square its corners are.
// The curved surfaces follow from those, with an exact normal at every corner
// of the mesh, so one description gives a smooth body close by and a light one
// far away. metro.js draws the meshes. motorcar-view.h draws them without WebGL.
//
// Local X is forward, Y to the right and Z up from the road, in metres.
namespace motor {
enum Part {Shell,Cabin,Under,Tyre,Rim,Mirror};
struct Spec {
 float half,wide,high;           // half length, half width and roof height
 float front,rear,tyre,sill;     // axles, tyre radius, height of the sill
 float nose,tail;                // how square each end is, seen from above
 float cowl,roofFront,roofRear,back; // foot and top of both screens
 float belt,roofWide,bowed;      // glass at the belt, roof, and curve of the screens
 float doorA,doorB,doorC;        // shut lines, from the front
 float lampZ,tailZ;              // height of the lamps
 float look;                     // bits: 1 two doors, 2 cladding, 4 blind rear sides, 8 open bed, 16 upright tail lamps
 float top[8][2],shoulder[6][2]; // centre line and shoulder, from the tail forward
};
enum Style {Sedan,Hatch,Coupe,Wagon,City,Suv,Pickup,Van,styles};
constexpr Spec specs[styles]={
 {2.35f,.92f,1.44f, 1.42f,-1.38f,.335f,.21f, 13,20, 1.16f,.36f,-.80f,-1.72f, .855f,.60f,.13f, .92f,-.12f,-1.02f, .665f,.84f, 0,
  {{-2.35f,.95f},{-2.2f,1.05f},{-1.7f,1.075f},{-.9f,1.02f},{.95f,.975f},{1.5f,.925f},{2.05f,.80f},{2.35f,.66f}},
  {{-2.35f,.86f},{-1.5f,.93f},{0,.88f},{1.1f,.86f},{1.8f,.77f},{2.35f,.58f}}},
 {2.12f,.90f,1.47f, 1.29f,-1.26f,.325f,.20f, 12,26, 1.18f,.36f,-1.55f,-2.07f, .835f,.60f,.13f, .86f,-.14f,-1.02f, .68f,.92f, 0,
  {{-2.12f,.96f},{-1.9f,1.04f},{-1.4f,1.04f},{-.6f,1.01f},{.95f,.975f},{1.4f,.93f},{1.85f,.81f},{2.12f,.68f}},
  {{-2.12f,.88f},{-1.4f,.93f},{0,.88f},{1.0f,.87f},{1.6f,.78f},{2.12f,.60f}}},
 {2.28f,.93f,1.31f, 1.38f,-1.32f,.345f,.17f, 11,17, 1.02f,.22f,-.62f,-1.86f, .845f,.57f,.17f, .86f,-.62f,-.62f, .62f,.83f, 1,
  {{-2.28f,.92f},{-2.1f,1.01f},{-1.6f,1.03f},{-.8f,.975f},{.8f,.92f},{1.4f,.87f},{2.0f,.75f},{2.28f,.60f}},
  {{-2.28f,.83f},{-1.4f,.92f},{-.2f,.84f},{1.0f,.83f},{1.7f,.74f},{2.28f,.53f}}},
 {2.34f,.925f,1.50f, 1.41f,-1.36f,.345f,.23f, 13,28, 1.16f,.38f,-1.76f,-2.29f, .855f,.62f,.13f, .92f,-.10f,-1.02f, .69f,.98f, 2,
  {{-2.34f,.96f},{-2.15f,1.04f},{-1.5f,1.05f},{-.7f,1.03f},{.95f,1.0f},{1.5f,.95f},{2.05f,.83f},{2.34f,.69f}},
  {{-2.34f,.89f},{-1.5f,.94f},{0,.90f},{1.1f,.88f},{1.8f,.79f},{2.34f,.61f}}},
 {1.84f,.83f,1.52f, 1.17f,-1.15f,.295f,.19f, 9,18, 1.18f,.46f,-1.38f,-1.80f, .775f,.57f,.14f, .82f,-.28f,-.28f, .72f,.93f, 1,
  {{-1.84f,.93f},{-1.65f,1.01f},{-1.2f,1.02f},{-.5f,1.0f},{.9f,.99f},{1.25f,.95f},{1.62f,.84f},{1.84f,.70f}},
  {{-1.84f,.85f},{-1.2f,.91f},{0,.88f},{.9f,.87f},{1.4f,.80f},{1.84f,.62f}}},
 {2.38f,.96f,1.74f, 1.42f,-1.40f,.375f,.29f, 15,34, 1.20f,.50f,-1.94f,-2.34f, .895f,.67f,.12f, .96f,-.06f,-1.02f, .86f,1.08f, 18,
  {{-2.38f,1.10f},{-2.2f,1.17f},{-1.5f,1.17f},{-.7f,1.15f},{1.0f,1.13f},{1.55f,1.09f},{2.1f,1.0f},{2.38f,.86f}},
  {{-2.38f,1.02f},{-1.5f,1.06f},{0,1.02f},{1.1f,1.01f},{1.85f,.95f},{2.38f,.78f}}},
 {2.5f,.96f,1.80f, 1.60f,-1.42f,.385f,.34f, 17,60, 1.30f,.66f,-.68f,-.86f, .89f,.68f,.10f, 1.06f,.10f,-.62f, .90f,1.02f, 26,
  {{-2.5f,1.22f},{-2.3f,1.24f},{-1.5f,1.24f},{-.7f,1.23f},{1.1f,1.17f},{1.7f,1.14f},{2.25f,1.07f},{2.5f,.93f}},
  {{-2.5f,1.16f},{-1.5f,1.17f},{0,1.10f},{1.2f,1.05f},{1.95f,1.01f},{2.5f,.84f}}},
 {2.48f,.97f,1.96f, 1.62f,-1.48f,.345f,.24f, 11,44, 1.72f,.92f,-2.30f,-2.45f, .905f,.76f,.12f, 1.22f,.36f,-.90f, .82f,1.12f, 20,
  {{-2.48f,1.02f},{-2.3f,1.08f},{-1.5f,1.08f},{0,1.08f},{1.45f,1.10f},{1.85f,1.03f},{2.25f,.90f},{2.48f,.74f}},
  {{-2.48f,.97f},{-1.5f,1.0f},{0,.99f},{1.3f,.98f},{2.0f,.88f},{2.48f,.66f}}},
};
constexpr float archGap=.055f;
// ---------------------------------------------------------- small mathematics
union Word {float f;U u;};
float lg(float x){
 Word w;w.f=mx(1e-20f,x);float e=int(w.u>>23)-127;w.u=(w.u&0x7fffff)|0x3f800000;
 if(w.f>1.41421356f){w.f*=.5f;e+=1;}
 const float t=(w.f-1)/(w.f+1),q=t*t;
 return e+2.88539008f*t*(1+q*(.33333333f+q*(.2f+q*.14285714f)));
}
float pw(float x,float p){
 if(x<=0)return 0;
 const float y=mx(-60,mn(60,p*lg(x))),i=fl(y+.5f),a=(y-i)*.69314718f;
 Word w;w.u=U(int(i)+127)<<23;
 return w.f*(1+a*(1+a*(.5f+a*(.16666667f+a*(.04166667f+a*.00833333f)))));
}
// A smooth line through the points that never overshoots them.
template<int N> float curve(const float (&q)[N][2],float x){
 int i=0;while(i<N-2&&x>q[i+1][0])i++;
 auto slope=[&](int k){k=mx(0,mn(N-2,k));return (q[k+1][1]-q[k][1])/(q[k+1][0]-q[k][0]);};
 auto tangent=[&](int k){float a=slope(k-1),b=slope(k);return a*b<=0?0:2*a*b/(a+b);};
 const float h=q[i+1][0]-q[i][0],t=sat((x-q[i][0])/h),s=1-t;
 return q[i][1]*(1+2*t)*s*s+q[i+1][1]*(1+2*s)*t*t+h*t*s*(tangent(i)*s-tangent(i+1)*t);
}
float under(float a,float b,float k){float h=mx(0,k-ab(a-b));return mn(a,b)-h*h/(4*k);}
// ------------------------------------------------------------ the lower body
constexpr float plan=2.3f; // corners seen from above
struct Body {
 const Spec &c;
 float square(float x)const{return x>0?c.nose:c.tail;}
 float outline(float X)const{return pw(1-pw(mn(1,ab(X)),square(X)),1/plan);}
 float reach(float Y,float sign)const{return pw(1-pw(mn(1,ab(Y)),plan),1/square(sign));}
 float arch()const{return c.tyre+archGap;}
 float shoulder(float x)const{return curve(c.shoulder,x);}
 // Half width at a height: drawn in at the shoulder, full at the crease,
 // slightly hollow in the doors, tucked in at the sill, swollen at the wheels.
 float girth(float x,float z)const{
  const float s=shoulder(x),f=(s-z)/(s-c.sill);
  float w=c.wide-.034f*(1-sm(-.02f,.30f,f))+.007f*sm(.27f,.31f,f)-.020f*sm(.30f,.52f,f)*sm(.88f,.6f,f)-.055f*sq(sat((f-.7f)/.32f));
  for(int k=0;k<2;k++){
   const float d=root(sq(x-(k?c.rear:c.front))+sq(z-c.tyre));
   w+=.026f*sq(sm(arch()+.34f,arch()-.02f,d));
  }
  return w-.02f;
 }
 float tuck(float x,float z)const{const float s=shoulder(x);return .07f*sq(sat((mix(s,c.sill,.62f)-z)/(s-c.sill)*2.4f))+.05f*sq(sat((z-mix(s,c.sill,.3f))/(s-c.sill)*3.f));}
 V side(float X,float Y,float z)const{
  const float x=X*c.half;
  return {x-(X>0?1:-1)*tuck(x,z)*pw(ab(X),9),Y*girth(x,z),z};
 }
 V sideNormal(float X,float Y,float z)const{
  V a,b;
  if(Y<.93f){
   const float e=.012f,s=X>0?1:-1;
   a=side(s*reach(Y+e,s),Y+e,z);b=side(s*reach(Y-e,s),Y-e,z);if(X<0){V t=a;a=b;b=t;}
  }else{const float e=.004f;a=side(X-e,outline(X-e),z);b=side(X+e,outline(X+e),z);}
  // From tail to nose, then upward: the cross product points outward.
  return norm(cross(side(X,Y,z+.004f)-side(X,Y,z-.004f),b-a));
 }
 // The bonnet, roof line of the doors and boot, as one pillow over the plan.
 float level(float x,float y)const{
  const float s=shoulder(x),w=girth(x,s);
  const float r=mn(1,pw(ab(x)/c.half,square(x))+pw(ab(y)/w,plan));
  return s+(curve(c.top,x)-s)*root(1-pw(r,2.1f));
 }
 V levelNormal(float x,float y)const{
  auto field=[&](V p){
   const float s=shoulder(p.x),w=girth(p.x,s),z=(p.z-s)/(curve(c.top,p.x)-s);
   return z*z+pw(pw(ab(p.x)/c.half,square(p.x))+pw(ab(p.y)/w,plan),2.1f);
  };
  const V p{x,y,level(x,y)};const float e=.004f;
  return norm({field(p+V{e,0,0})-field(p-V{e,0,0}),field(p+V{0,e,0})-field(p-V{0,e,0}),field(p+V{0,0,e})-field(p-V{0,0,e})});
 }
 // Lowest metal at a station. The wheel arches are true circles.
 float hem(float x)const{
  for(int k=0;k<2;k++){float d=ab(x-(k?c.rear:c.front));if(d<=arch()+.0005f)return c.tyre+root(mx(0,sq(arch())-d*d));}
  return c.sill+.05f*pw(ab(x)/c.half,8);
 }
 // ------------------------------------------------------- glass and roof
 float roofline(float x)const{
  const float low=curve(c.top,c.cowl)-.02f,rear=curve(c.top,c.back)-.02f,mid=(c.roofFront+c.roofRear)*.5f;
  const float u=(c.cowl-x)/(c.cowl-c.roofFront),v=(x-c.back)/(c.roofRear-c.back);
  // Both screens belly out a little between foot and roof.
  const float screen=low+(c.high-.035f-low)*u+.05f*mx(0,u*(1-u)),glass=rear+(c.high-.055f-rear)*v+.07f*mx(0,v*(1-v));
  const float roof=c.high-.045f*sq((x-mid)/mx(.4f,(c.roofFront-c.roofRear)*.5f));
  return under(under(roof,screen,.11f),glass,c.look>=16?.09f:.13f);
 }
 float cheek(float x,float z)const{
  const float foot=.98f*curve(c.top,x),q=mx(0,(z-foot)/(c.high-foot));
  const float taper=.05f*sq(sat((c.roofRear+.7f-x)/1.7f))+.03f*sq(sat((x-c.roofFront)/.9f));
  const float w=c.belt-taper-(c.belt-c.roofWide)*pw(q,1.25f);
  return mn(w,girth(x,shoulder(x))*outline(x/c.half)-.035f+.02f*q);
 }
 // s runs 0-1 over the roof, 1-2 around the rail and 2-3 down the side.
 V cabin(float x,float s,float *edge=nullptr)const{
  const float r=roofline(x),crown=.045f,rail=r-crown,wide=cheek(x,rail),foot=curve(c.top,x)-.16f;
  const float soft=mn(.075f,mx(.004f,(rail-foot)*.4f));
  V p,a{x,wide-soft,r-crown*sq(1-soft/wide)},b{x,cheek(x,rail-soft),rail-soft};
  if(s<=1){float y=(wide-soft)*s;p={x,y,r-crown*sq(y/wide)};if(edge)*edge=y-wide;}
  else if(s<2){const float t=s-1,k=1-t;p=a*(k*k)+V{x,wide,rail}*(2*k*t)+b*(t*t);if(edge)*edge=soft*(2*t-1);}
  else{const float z=mix(rail-soft,foot,s-2);p={x,cheek(x,z),z};if(edge)*edge=rail-z;}
  const float t=sq(p.y/mx(.1f,wide));
  p.x+=c.bowed*t*(sm(c.roofRear+.25f,c.roofRear-.1f,x)*.8f-sm(c.roofFront-.35f,c.roofFront+.1f,x));
  return p;
 }
 V cabinNormal(float x,float s)const{
  const float e=.006f,lo=mx(0,s-.01f),hi=mn(3,s+.01f);
  V n=norm(cross(cabin(x+e,s)-cabin(x-e,s),cabin(x,hi)-cabin(x,lo)));
  if(s<.001f)n=norm({n.x,0,n.z});
  return n;
 }
};
// -------------------------------------------------------------- the meshes
struct Corner {V p,n;float part,a,b,c;};
constexpr int meshCap=9000; // triangles
Corner mesh[meshCap*3];int meshSize;
void face(const Corner &a,const Corner &b,const Corner &c){
 V g=cross(b.p-a.p,c.p-a.p);
 if(dot(g,g)<1e-12f||meshSize+3>meshCap*3)return;
 mesh[meshSize++]=a;
 if(dot(g,a.n+b.n+c.n)<0){mesh[meshSize++]=c;mesh[meshSize++]=b;}else{mesh[meshSize++]=b;mesh[meshSize++]=c;}
}
void both(Corner a,Corner b,Corner c,Corner d){
 for(int s=0;s<2;s++){
  if(s){auto flip=[](Corner &q){q.p.y=-q.p.y;q.n.y=-q.n.y;};flip(a);flip(b);flip(c);flip(d);}
  face(a,b,c);face(a,c,d);
 }
}
int stations(const Body &q,int detail,float *out){
 const Spec &c=q.c;int n=0;
 auto add=[&](float x){if(n<96)out[n++]=x;};
 constexpr float tips[3][10]={{0,.2f,.38f,.55f,.69f,.80f,.885f,.95f},{0,.3f,.56f,.77f,.91f},{0,.62f,.92f}};
 const int ends[]={8,5,3},turns[]={7,4,2};
 for(int s=-1;s<=1;s+=2){
  for(int k=0;k<ends[detail];k++)add(s*c.half*q.reach(tips[detail][k],s));
  const float x=s>0?c.front:c.rear,r=q.arch();
  add(x-r-.003f);add(x+r+.003f);
  for(int k=0;k<=2*turns[detail];k++)add(x-r*cos1(PI*k/(2*turns[detail])));
 }
 for(int i=1;i<n;i++)for(int j=i;j&&out[j]<out[j-1];j--){float t=out[j];out[j]=out[j-1];out[j-1]=t;}
 const float gap=detail==0?.26f:detail==1?.50f:1.1f;
 for(int i=0,m=n;i+1<m;i++){const int k=int((out[i+1]-out[i])/gap);for(int t=1;t<=k;t++)add(mix(out[i],out[i+1],float(t)/(k+1)));}
 for(int i=1;i<n;i++)for(int j=i;j&&out[j]<out[j-1];j--){float t=out[j];out[j]=out[j-1];out[j-1]=t;}
 return n;
}
void build(int style,int detail){
 const Spec &c=specs[style];const Body q{c};
 meshSize=0;
 static float x[96];const int n=stations(q,detail,x);
 // Rows across the top, then down the side.
 constexpr float over[3][9]={{0,.36f,.62f,.80f,.90f,.965f,1},{0,.5f,.8f,.95f,1},{0,.8f,1}};
 constexpr float down[3][13]={{0,.10f,.20f,.28f,.33f,.46f,.62f,.78f,.90f,1},{0,.18f,.33f,.68f,1},{0,.33f,1}};
 const int across[]={7,5,3},rows[]={10,5,3};
 static Corner last[24],now[24];
 const int A=across[detail],B=rows[detail],R=A+B;
 for(int i=0;i<n;i++){
  const float X=mx(-1,mn(1,x[i]/c.half)),Y=q.outline(X),s=q.shoulder(x[i]),low=q.hem(x[i]);
  int k=0;
  for(int j=0;j<A;j++){
   const V edge=q.side(X,Y,s);
   const float y=edge.y*over[detail][j];
   V p{edge.x,y,q.level(x[i],y)};
   now[k++]={p,j==A-1?q.sideNormal(X,Y,s):q.levelNormal(x[i],y),Shell,0,0,0};
  }
  for(int j=0;j<B;j++){
   const float z=mx(low,mix(s,c.sill,down[detail][j]));
   const float at=j==B-1?low:z;
   now[k++]={q.side(X,Y,at),q.sideNormal(X,Y,at),Shell,0,0,0};
  }
  if(i)for(int j=0;j+1<R;j++)if(j!=A-1)both(last[j],now[j],now[j+1],last[j+1]);
  if(i){
   // The lip turns in to a dark floor, which rises over the wheels.
   Corner a=last[R-1],b=now[R-1];
   const V mid=(a.p+b.p)*.5f;V n{0,0,-1};
   bool well=false;
   for(int w=0;w<2;w++){const float t=w?c.rear:c.front;if(ab(mid.x-t)<q.arch()){n=norm({t-mid.x,0,c.tyre-mid.z-.02f});well=true;}}
   a.n=b.n=n;a.part=b.part=Under;Corner d=a,e=b;d.p.y=e.p.y=0;
   both(a,b,e,d);
   if(well){ // the inner wall behind each wheel
    d.p.y=e.p.y=a.p.y=b.p.y=c.wide-.27f;a.p.z=b.p.z=c.sill-.06f;a.n=b.n=d.n=e.n={0,1,0};
    both(a,b,e,d);
   }
  }
  for(int j=0;j<R;j++)last[j]=now[j];
 }
 // Cabin.
 static float u[64];int m=0;
 {
  const float ends[]={c.back-.06f,c.cowl+.07f};
  auto add=[&](float v){if(v>=ends[0]&&v<=ends[1]&&m<64)u[m++]=v;};
  add(ends[0]);add(ends[1]);
  // Closer together where the screens bend into the roof.
  constexpr float bend[3][5]={{-.13f,-.07f,-.02f,.04f,.12f},{-.09f,.05f},{0}};
  const int bends[]={5,2,1};
  for(int k=0;k<bends[detail];k++){add(c.roofFront-bend[detail][k]);add(c.roofRear+bend[detail][k]);}
  auto sort=[&]{for(int i=1;i<m;i++)for(int j=i;j&&u[j]<u[j-1];j--){float t=u[j];u[j]=u[j-1];u[j-1]=t;}};
  sort();
  const float gap=detail==0?.26f:detail==1?.6f:2;
  for(int i=0,l=m;i+1<l;i++){const int k=int((u[i+1]-u[i])/gap);for(int t=1;t<=k&&m<64;t++)u[m++]=mix(u[i],u[i+1],float(t)/(k+1));}
  sort();
 }
 constexpr float girdle[3][16]={{0,.36f,.68f,.88f,1,1.25f,1.5f,1.75f,2,2.3f,2.65f,3},{0,.5f,.86f,1,1.5f,2,2.4f,3},{0,1.f,2,3}};
 const int G=detail==0?12:detail==1?8:4;
 for(int i=0;i<m;i++){
  for(int j=0;j<G;j++){
   Corner &k=now[j];float edge;
   k.p=q.cabin(u[i],girdle[detail][j],&edge);k.n=q.cabinNormal(u[i],girdle[detail][j]);
   k.part=Cabin;k.a=u[i];k.b=edge;k.c=k.p.z-q.level(mx(-c.half,mn(c.half,k.p.x)),k.p.y);
  }
  if(i)for(int j=0;j+1<G;j++)both(last[j],now[j],now[j+1],last[j+1]);
  for(int j=0;j<G;j++)last[j]=now[j];
 }
 // Wheels: tread, a rounded shoulder, sidewall, and a dished face whose
 // spokes are worked out for each pixel.
 const float r=c.tyre,rim=r*.70f,outer=c.wide-.022f;
 const float section[][3]={{-.21f,.965f*r,0},{-.17f,r,0},{-.045f,r,0},{-.014f,.965f*r,0},{0,.86f*r,0},{-.004f,.75f*r,0},{-.012f,rim,0},{-.012f,rim,1},{-.040f,rim*.93f,1},{-.062f,rim*.45f,1},{-.036f,.001f,1}};
 constexpr int fewer[3][11]={{0,1,2,3,4,5,6,7,8,9,10},{0,2,4,6,7,8,10},{2,4,6,7,10}};
 const int bands[]={11,7,5},turns[]={32,16,9};
 const int N=turns[detail],S=bands[detail];
 for(int w=0;w<2;w++){
  const float cx=w?c.rear:c.front;
  for(int j=0;j<S;j++){
   const float *a=section[fewer[detail][j]];
   // The normal of a band follows its neighbours of the same material.
   auto tilt=[&](int k){const float *p=section[fewer[detail][k]],*o=section[fewer[detail][k+1]];const float dy=o[0]-p[0],dr=o[1]-p[1],l=1/root(dy*dy+dr*dr+1e-12f);return V{-dr*l,dy*l,0};};
   V slope{};
   if(j&&section[fewer[detail][j-1]][2]==a[2])slope=slope+tilt(j-1);
   if(j+1<S&&section[fewer[detail][j+1]][2]==a[2])slope=slope+tilt(j);
   slope=norm(slope);
   for(int k=0;k<=N;k++){
    static Corner ring[11][37];
    const float t=TAU*k/N,s=sin1(t),o=cos1(t);
    ring[j][k]={{cx+a[1]*s,outer+a[0],r+a[1]*o},norm({slope.y*s,slope.x,slope.y*o}),float(a[2]?Rim:Tyre),a[1]*s/rim,a[1]*o/rim,a[1]/r};
    if(j&&k&&section[fewer[detail][j-1]][2]==a[2])both(ring[j-1][k-1],ring[j-1][k],ring[j][k],ring[j][k-1]);
   }
  }
 }
 if(detail<2){
  // Door mirrors on a short foot.
  const float mxx=c.cowl-.36f,z=curve(c.top,mxx)+.075f,y=q.cheek(mxx,z)+.105f;
  const int K=detail?6:12,J=detail?4:7;
  static Corner row[13][8];
  for(int i=0;i<=K;i++)for(int j=0;j<=J;j++){
   const float a=TAU*i/K,b=PI*(float(j)/J-.5f);
   V d{sin1(b),cos1(b)*cos1(a),cos1(b)*sin1(a)};
   // Flat behind, round in front.
   V p{d.x*(d.x>0?.115f:.03f),d.y*.115f,d.z*.068f};
   row[i][j]={V{mxx,y,z}+p,norm({d.x/(d.x>0?.115f:.03f),d.y/.115f,d.z/.068f}),Mirror,d.x,d.y,d.z};
   if(i&&j)both(row[i-1][j-1],row[i][j-1],row[i][j],row[i-1][j]);
  }
  Corner a{{mxx+.06f,y-.14f,z-.055f},{0,0,1},Mirror,1,0,0},b=a,d=a,e=a;
  b.p.x-=.09f;d.p={mxx-.02f,y,z-.03f};e.p={mxx+.06f,y,z-.03f};both(a,b,d,e);
 }
}
struct Made {int count,stride;const Corner *at;};
Made made;
// Metres from the engine; the page scales a body by the box around it.
API(motorMesh) const Made* motorMesh(int style,int detail){
 if(U(style)>=styles||U(detail)>2)return nullptr;
 build(style,detail);made={meshSize,int(sizeof(Corner)),mesh};
 return &made;
}
API(motorSpec) const float* motorSpec(int style){return &specs[style].half;}
API(motorStyles) int motorStyles(){return styles;}
}
