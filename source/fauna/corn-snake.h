#pragma once
// Corn snake, and the body every snake shares: a spine that follows its own
// path or lies in a coil, and a skin whose markings are a table.
namespace beasts {
// s runs from the back of the skull (0) to the tip of the tail (length).
struct CornSnakePlan {
 const float (*size)[3];int sizes;   // s, half width, height of the body there.
 float length,nose;                  // nose is where the skull starts, ahead of the middle.
 float sway=.165f;                   // Half the width of its track.
 float coil=.125f,pitch=.165f;       // Radius of the inner turn, and room for each turn.
 float raise=.075f,front=.42f;       // How high it carries its head, and how much of it is off the ground.
 int hand=1;                         // Which way it coils.
};
constexpr int cornSnakeNodes=72;
struct CornSnakeSpine {V p[cornSnakeNodes],side[cornSnakeNodes],up[cornSnakeNodes];float w[cornSnakeNodes],h[cornSnakeNodes],length;};
CornSnakeSpine cornSnakeSpine;
// One line along the skin, from the back (turn 0) to the belly (PI). half and
// rim are parts of the distance from one blotch to the next.
struct CornSnakeBand {float turn,half,rim;V blotch,edge,gap;};
struct CornSnakePlace {V p,n;};
CornSnakePlace cornSnakeOn(float s,float turn){
 const CornSnakeSpine &q=cornSnakeSpine;
 const float t=mx(0,mn(cornSnakeNodes-1.001f,s/q.length*(cornSnakeNodes-1)));const int i=int(t);const float u=t-i;
 const V a=mix(q.side[i],q.side[i+1],u),b=mix(q.up[i],q.up[i+1],u);
 const float w=mix(q.w[i],q.w[i+1],u),h=mix(q.h[i],q.h[i+1],u),y=sin1(turn),z=cos1(turn);
 // A loaf: a round back over a flat belly.
 const float box=mix(1,1/root(root(sq(sq(y))+sq(sq(z)))),z<0?.75f:.22f),tall=h*(z<0?.42f:.58f);
 return {mix(q.p[i],q.p[i+1],u)+a*(w*y*box)+b*(tall*z*box),norm(a*(y*tall)+b*(z*w))};
}
// Lays the spine. phase grows with the ground it has covered, so the track
// stands still on the ground and every part of the body passes along it.
ONE_COPY void cornSnakeLay(Beast &b,const Call &a,const CornSnakePlan &q){
 CornSnakeSpine &o=cornSnakeSpine;constexpr int N=cornSnakeNodes;const float step=q.length/(N-1),own=TAU*b.idle.seed;
 const float rest=foldBody>0?0:sm(0,1,b.rest),seat=bonds::ridden()?1:0,moved=a.phase*(1/2.18f);
 auto look=encounter::gaze(a.x,a.y,a.heading,a.id);if(foldBody>0)look.angle=0;
 const float yaw=foldBody>0?0:mx(-.9f,mn(.9f,look.angle*.8f+headTurn))*(1-b.eat);
 auto track=[&](float x){
  const float v=x+moved;
  return q.sway*(sin1(5.559f*v)+.20f*sin1(2.507f*v+own))*mix(1,sm(.02f,.40f,ab(x)),seat);
 };
 float at[12],w[12],h[12],z[N],X[N],Y[N],A[N];
 for(int i=0;i<q.sizes;i++){at[i]=q.size[i][0];w[i]=q.size[i][1];h[i]=q.size[i][2];}
 // Now and then it lifts its head higher and looks about.
 const float peer=foldBody>0?0:q.raise*(1+.7f*sm(.35f,.8f,sin1(T*.31f+own)))*(1-.9f*b.eat)*(1-rest);
 for(int i=0;i<N;i++){
  const float s=i*step;o.w[i]=curve(w,at,q.sizes,s);o.h[i]=curve(h,at,q.sizes,s);
  o.w[i]*=1+.018f*b.idle.breath*sm(q.front,q.front*2,s)*sm(q.length*.7f,q.length*.5f,s)*(foldBody>0?0:1);
  z[i]=.42f*o.h[i]+.003f+peer*sm(q.front,0,s)+rest*q.pitch*.90f*sm(q.front*1.45f,q.front*.6f,s);
 }
 // A swallowed bite travels down the throat.
 if(b.eat>.01f&&!encounter::drinking&&foldBody<=0){
  float v=T*.30f+b.idle.seed;v-=fl(v);const float c=.05f+.75f*v,big=b.eat*.35f*sm(0,.15f,v)*sm(1,.6f,v);
  for(int i=0;i<N;i++){const float f=1+big*sm(.13f,0,ab(i*step-c));o.w[i]*=f;o.h[i]*=f;}
 }
 // Directions along the track and in the coil are mixed, so it never stretches.
 const int mid=int(q.front/step);const float turn=q.pitch/TAU;
 auto lay=[&](int from,int way,float rest){
  float x=X[from],y=Y[from],t=q.nose-q.front;
  for(int i=from;;i+=way){
   const float s=i*step,slope=(track(t+.01f)-track(t-.01f))*50,c=angleOf(slope,1);
   const float r=mx(0,s-q.front*.9f),wound=q.hand*(root(q.coil*q.coil+2*turn*r)-q.coil)/turn;
   A[i]=mix(c*mix(1,.42f,sm(q.front,0,s)),wound,rest)+yaw*sm(q.front,0,s);
   X[i]=x;Y[i]=y;
   const int next=i+way;if(next<0||next>=N)break;
   const float rise=z[next]-z[i],flat=root(mx(.0004f,step*step-rise*rise));
   x-=way*flat*cos1(A[i]);y-=way*flat*sin1(A[i]);t-=way*step*cos1(c);
  }
 };
 // While it winds up, its middle goes straight from one place to the other.
 float midX=0,midY=0;const bool winding=rest>0&&rest<1;
 for(int e=winding?0:2;e<3;e++){
  const float f=e==2?rest:e,part=e==2?1:e?rest:1-rest;
  X[mid]=mix(q.nose-q.front,0,f);Y[mid]=mix(track(q.nose-q.front),q.hand*q.coil,f);
  lay(mid,1,f);lay(mid,-1,f);
  float u=0,v=0;for(int i=0;i<N;i++){u+=X[i]*(1.f/N);v+=Y[i]*(1.f/N);}
  if(e<2){midX+=u*part;midY+=v*part;}
  else if(winding)for(int i=0;i<N;i++){X[i]+=midX-u;Y[i]+=midY-v;}
 }
 // It lies on the ground as it is there, over roots and down steps.
 if(b.near&&foldBody<=0&&!seat){
  constexpr int M=9;float g[M],n[M];const float up=1/dot(axisZ,axisZ)*axisZ.z;
  for(int i=0;i<M;i++){
   const int e=i*(N-1)/(M-1);n[i]=e;const V p=pos(X[e],Y[e],0);
   g[i]=mx(-.35f,mn(.35f,(legSupport(p.x,p.y,b.z,b.k*.3f)-origin.z)*up));
  }
  for(int i=0;i<N;i++)z[i]+=curve(g,n,M,i);
 }
 for(int i=0;i<N;i++)o.p[i]=pos(X[i],Y[i],z[i]);
 for(int i=0;i<N;i++){
  const V d=norm(o.p[i?i-1:0]-o.p[i<N-1?i+1:i]);
  V l=axisY*cos1(A[i])-axisX*sin1(A[i]);l=norm(l-d*dot(l,d));
  o.side[i]=l*b.k;o.up[i]=cross(d,l)*b.k;
 }
 o.length=q.length;b.joint=o.p[0];b.headYaw=A[0];b.headAngle=.06f+.30f*b.eat-.5f*peer;
 V color;if(bonds::collared(color)){
  const int e=int(.62f*mid);bonds::band(o.p[e+2],o.p[e-2],o.h[e]*.62f*b.k,b.k,.5f);
 }
 if(b.near)for(int i=0;i<5;i++){const V p=o.p[6+i*13]+modelTile;contact(p.x,p.y,.22f*b.k,.13f*b.k,a.d,b.z,rgb(0x444527),true);}
}
// The skin. band is a table of nine lines from back to belly. The edges of the
// faces run along the edges of the markings, so they are sharp.
ONE_COPY void cornSnakeSkin(const Beast &b,const CornSnakeBand *band,int blotches,U seed,float odd=.12f){
 const bool far=b.far||crowdLOD;const int skip=b.close?1:far?4:2,sides=16/skip;
 if(crowdLOD>1)blotches/=2;
 // Which strips there are: rim, two halves of the blotch, rim, gap.
 static constexpr int all[]={0,1,2,3,4},some[]={1,2,4},few[]={5,4};
 const int *kind=b.near?all:far?few:some,each=b.near?5:far?2:3,strips=blotches*each+1;
 const float P=cornSnakeSpine.length/blotches;
 auto knot=[&](int i,int row){
  const int e=row/2,end=row&1,j=ab(8-i*skip),n=(e+each-1)/each,what=e?kind[(e-1)%each]:4;
  const CornSnakeBand &q=band[j];
  // Blotches are counted from the tail. Each has its own size.
  auto wide=[&](int c){return 1+odd*(2*rand1(seed+c*7)-1);};
  auto place=[&](int c,float side){return (blotches-c+.5f)*P+side*P*wide(c);};
  const float r=b.near?q.rim:q.rim*.5f,h=q.half;float s;V col=what==4?q.gap:what%4==0||what==3?q.edge:q.blotch;
  if(what==4)s=end?n<blotches?place(n+1,h+r):0:n?place(n,-h-r):cornSnakeSpine.length;
  else{static constexpr float H[][2]={{1,1},{1,0},{0,-1},{-1,-1},{0,0},{1,-1}},R[][2]={{1,0},{0,0},{0,0},{0,-1},{0,0},{0,0}};
   s=place(n,h*H[what][end]+r*R[what][end]);
   if(what==5)s=place(n,(h+r)*H[5][end]);
  }
  // Further off the thin edges would swallow a small side blotch.
  if(!b.near&&what==4&&(j==4||j==6))col=mix(col,band[5].gap,.75f);
  if(!b.near&&j==8)col=mix(q.blotch,q.gap,.25f);
  const CornSnakePlace o=cornSnakeOn(mx(0,mn(cornSnakeSpine.length,s)),i*skip<8?band[j].turn:-band[j].turn);
  return bodyChip::Knot{o.p,o.n,col};
 };
 if(bodyChip::grid(sides,2*strips-1,knot,true))return;
 auto made=[](const bodyChip::Knot &k){return bead(k.p,sheen(k.n,k.col),k.n);};
 Corner row[2][17];
 for(int e=0;e<strips;e++){
  for(int i=0;i<=sides;i++)for(int g=0;g<2;g++)row[g][i]=made(knot(i,2*e+g));
  for(int i=0;i<sides;i++){soft(row[0][i],row[0][i+1],row[1][i]);soft(row[0][i+1],row[1][i+1],row[1][i]);}
 }
}
// A snake has no lids: a clear scale covers the eye. slit is 1 for a round
// pupil and less for an upright one.
ONE_COPY void cornSnakeEye(const Beast &b,V at,float r,V iris,V rim,float ahead=.22f,float slit=1){
 if(crowdLOD||b.far)return;
 const float k=b.k;const int n=b.close?10:6;const V ink=rgb(0x0c0909);
 for(int j=-1;j<=1;j+=2){
  const V X=norm(axisX),Yy=norm(axisY)*float(j),Z=norm(axisZ),c=pos(at.x,j*at.y,at.z);
  const V out=norm(X*ahead+Yy*root(1-ahead*ahead)+Z*.12f),up=norm(Z-out*dot(Z,out)),l=norm(X-out*dot(X,out));
  const V light=out*.4f+up*.7f;
  auto tri=[&](const Corner &p,const Corner &q,const Corner &o){j<0?soft(p,q,o):soft(q,p,o);};
  auto on=[&](float s,float t,float tall,V col){
   const float x=s*cos1(t),y=s*tall*sin1(t);
   return bead(c+(out*root(mx(0,1-x*x-y*y))+l*x+up*y)*(k*r),sheen(light,col*(1-.15f*sin1(t))));
  };
  const Corner mid=bead(c+out*(k*r),sheen(light,ink));Corner old[4],now[4];
  for(int e=0;e<=n;e++){
   const float t=TAU*(e%n)/n;
   now[0]=on(.50f*slit,t,1/mx(.6f,slit*1.0f),ink);now[1]=on(.50f*slit+.06f,t,1/mx(.6f,slit),iris);now[2]=on(.86f,t,1,iris*.72f);now[3]=on(1.f,t,1,rim);
   if(e){tri(mid,old[0],now[0]);for(int g=1;g<4;g++){tri(old[g-1],old[g],now[g]);tri(old[g-1],now[g],now[g-1]);}}
   for(int g=0;g<4;g++)old[g]=now[g];
  }
  if(b.close)oval(c+(out*.93f+up*.36f+l*.22f)*(k*r),{r*.17f,r*.17f,r*.17f},rgb(0xffffff),5);
 }
}
// A marking with sharp borders on a skull drawn by shell. Each row of line is a
// place along it and the turns, from the top, where the marking begins and ends.
struct CornSnakeRow {float x,from,to;};
ONE_COPY void cornSnakeMark(const Beast &b,const Station *q,int n,const CornSnakeRow *line,int rows,V col,int side=1,float proud=.002f){
 if(!b.near)return;
 float X[12],W[12],Up[12],Dn[12],Z[12];for(int i=0;i<n;i++){X[i]=q[i].x;W[i]=q[i].w;Up[i]=q[i].up;Dn[i]=q[i].down;Z[i]=q[i].z;}
 const int S=ab(line[0].to-line[0].from)>1?4:2;Corner row[2][5];
 for(int e=0;e<rows;e++)for(int i=0;i<=S;i++){
  const float x=line[e].x,t=side*mix(line[e].from,line[e].to,float(i)/S),y=sin1(t),z=cos1(t),w=curve(W,X,n,x)+proud,h=curve(z>0?Up:Dn,X,n,x)+proud;
  row[e&1][i]=bead(pos(x,w*y,curve(Z,X,n,x)+h*z),sheen(norm(axisY*(y*h)+axisZ*(z*w)),col));
  if(e&&i){const Corner *o=row[!(e&1)],*c=row[e&1];
   if(side>0){soft(o[i],o[i-1],c[i]);soft(o[i-1],c[i-1],c[i]);}else{soft(o[i-1],o[i],c[i]);soft(o[i-1],c[i],c[i-1]);}}
 }
}
// A forked tongue from x, z in the head's axes. It comes in short bursts, more
// often under way.
ONE_COPY void cornSnakeTongue(const Beast &b,float x,float z,float len,V col){
 if(!b.near)return;
 const float t=T*1.7f+TAU*b.idle.seed;
 const float out=foldBody>0?.45f:sm(.25f-.6f*b.move.go,.75f-.6f*b.move.go,sin1(t)+.3f*sin1(t*.37f))*(1-b.eat),wag=foldBody>0?-.5f:.45f*sin1(T*17);
 const V p=pos(x-.02f,0,z),q=pos(x+len*.62f*out,0,z+len*.30f*out*wag),r=axisZ*(len*.40f*out*(wag*1.2f-.1f));
 rod(p,q,b.k*.0042f,b.k*.0036f,col,4);
 for(int j=-1;j<=1;j+=2)rod(q,q+axisX*(len*.38f*out)+axisY*(j*len*.17f*out)+r,b.k*.0034f,b.k*.0008f,col*.6f,4);
}

void draw64(const Call &a){
 const bool young=a.self.young(),male=a.self.male();
 Beast b=loose(a,.16f);
 const U who=encounter::identity(a.id);const float own=b.idle.seed;
 // A male's tail is longer and thins out slowly.
 const float tail=male?1:1.12f,slim=young?.94f:1;
 const float size[][3]={{0,.047f,.088f},{.22f,.046f*slim,.092f},{.60f,.063f*slim,.130f*slim},{1.05f,.076f*slim,.160f*slim},{1.60f,.074f*slim,.156f*slim},{2.05f,.056f*slim,.116f*slim*tail},{2.42f,.030f,.062f},{2.72f,.005f,.010f}};
 CornSnakePlan plan{size,8,2.72f,.90f};plan.hand=rand1(who+31)<.5f?1:-1;
 cornSnakeLay(b,a,plan);
 // Each one is a little more orange or more brown. Hatchlings are greyer.
 const V ground=mix(mix(rgb(0xd8752c),rgb(0xc9803f),own),rgb(0xa98767),young?.65f:0),flank=mix(ground,rgb(0xe6b06a),.45f);
 const V red=young?rgb(0x7d2b1b):mix(rgb(0x9f2313),rgb(0xac3517),own),ink=rgb(0x1c100d),pale=rgb(0xf1e5cc);
 const V low=mix(flank,pale,.55f);
 const CornSnakeBand band[]={
  {0,.31f,.060f,red*1.08f,ink,ground},{.45f,.31f,.060f,red,ink,ground},{.85f,.25f,.065f,red*.95f,ink,ground},{1.15f,.10f,.05f,ink,ink,mix(ground,flank,.5f)},
  {1.42f,.40f,.03f,flank,ink,ink},{1.78f,.31f,.055f,flank,ink,red*.92f},{2.10f,.41f,.03f,low,low,ink},
  {2.45f,.24f,0,ink,ink,pale},{PI,.24f,0,pale,pale,ink}};
 cornSnakeSkin(b,band,12,who);
 {
  Head head(b);
  const float big=young?1.18f:1.06f;axisX=axisX*big;axisY=axisY*big;axisZ=axisZ*big;b.k*=big;
  static constexpr Station skull[]={{-.045f,-.004f,.036f,.032f,.022f},{0,0,.050f,.042f,.024f},{.050f,.002f,.060f,.046f,.022f},{.095f,.003f,.060f,.046f,.022f},{.140f,.001f,.049f,.040f,.018f},{.180f,-.004f,.037f,.029f,.015f},{.208f,-.009f,.025f,.018f,.012f},{.220f,-.012f,.013f,.008f,.007f}};
  static constexpr Station whole[]={{-.045f,-.004f,.036f,.032f,.036f},{0,0,.050f,.042f,.043f},{.095f,.003f,.060f,.046f,.046f},{.180f,-.004f,.037f,.029f,.030f},{.220f,-.012f,.013f,.010f,.012f}};
  auto face=[&](const Spot &s){
   if(!b.near&&s.top>.5f)return mix(ground,red,.75f*edge(.60f,.40f,s.u));
   return mix(mix(ground,flank,edge(.5f,-.1f,s.top)),pale,edge(-.10f,-.35f,s.top));
  };
  if(!b.near)shell(b,whole,5,face,8,12);
  else{
   shell(b,skull,8,face,9,12);
   const float gape=foldBody>0?.06f:encounter::drinking?b.eat*(.06f+.05f*sin1(6*T)):b.eat*(.20f+.14f*sin1(3.1f*T+TAU*own)),c=cos1(gape),s=sin1(gape);
   const V o=origin,X=axisX,Z=axisZ;axisX=X*c-Z*s;axisZ=Z*c+X*s;origin=o-Z*.018f;
   static constexpr Station jaw[]={{-.045f,.000f,.034f,.010f,.016f},{0,-.002f,.049f,.012f,.024f},{.080f,-.002f,.056f,.012f,.023f},{.150f,.000f,.042f,.010f,.016f},{.195f,.001f,.026f,.007f,.011f},{.209f,.002f,.012f,.004f,.006f}};
   shell(b,jaw,6,[&](const Spot &s){return s.top>.6f?rgb(0xd88f84):pale*(s.top>-.2f?.93f:1);},5,7);
   origin=o;axisX=X;axisZ=Z;
   // The mark on the head is a spear with its point between the eyes. A band
   // crosses in front of the eyes, and a stripe runs from each to the jaw.
   static constexpr CornSnakeRow spear[]={{-.030f,-.80f,.80f},{.030f,-.72f,.72f},{.075f,-.56f,.56f},{.115f,-.30f,.30f},{.146f,-.02f,.02f}},inside[]={{-.030f,-.62f,.62f},{.030f,-.54f,.54f},{.075f,-.36f,.36f},{.105f,-.17f,.17f},{.126f,-.01f,.01f}},
    band1[]={{.147f,-1.25f,1.25f},{.169f,-1.30f,1.30f}},band2[]={{.151f,-1.25f,1.25f},{.165f,-1.30f,1.30f}},
    stripe[]={{-.030f,1.42f,1.92f},{.035f,1.40f,1.86f},{.085f,1.26f,1.70f},{.125f,1.12f,1.55f}},within[]={{-.030f,1.52f,1.82f},{.035f,1.50f,1.76f},{.085f,1.36f,1.60f},{.125f,1.22f,1.45f}};
   cornSnakeMark(b,skull,8,spear,5,ink,1);cornSnakeMark(b,skull,8,inside,5,red,1,.0036f);
   cornSnakeMark(b,skull,8,band1,2,ink,1);cornSnakeMark(b,skull,8,band2,2,red,1,.0036f);
   for(int j=-1;j<=1;j+=2){cornSnakeMark(b,skull,8,stripe,4,ink,j);cornSnakeMark(b,skull,8,within,4,red,j,.0036f);}
   for(int j=-1;j<=1;j+=2)oval(pos(.204f,j*.0165f,-.003f),{.0045f,.0035f,.0035f},ink,5);
  }
  cornSnakeEye(b,{.132f,.0375f,.013f},.0185f,rgb(0xf39245),ink);
  cornSnakeTongue(b,.214f,-.018f,.13f,rgb(0xc8323a));
 }
}
}
