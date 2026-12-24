#pragma once
// Giant Pacific octopus. A baggy mantle that sags behind raised eyes, and eight
// long arms joined by a web at their roots. It creeps arm by arm, and in a
// hurry turns round and shoots off mantle first with the arms trailing.
//
// For its relatives: octopus() draws a whole octopus from an OctopusKind and
// two paints. octopusLimb() is one arm with suckers along any posed line,
// octopusEye() a lidded eye with a pupil of any width and height, and
// octopusFunnel() the siphon.
namespace beasts {
// A lidded eye. pupil is how wide and how high its pupil is, as angles.
// c is the middle of the ball. skirt is how far the skin round it spreads, and
// core a point inside the head: the light on the skirt runs over into the head's.
// coat and press get a place in Spot.x, y and z, measured from c: coat gives its
// colour, press where the head's own skin is, so the skirt ends on it.
void octopusEye(const Beast &b,V c,V out,V up,V core,float r,V iris,V skin,Dye coat,Dye press,float wide,float high,float skirt=1.95f){
 if(crowdLOD>1)return;
 out=norm(out);up=norm(up-out*dot(up,out));const V along=cross(out,up);const float k=b.k*r;
 if(!b.near){
  if(!b.far)oval(c-out*(k*.35f),{r*1.35f,r*1.35f,r*1.35f},skin,6);
  oval(c+out*(k*(b.far?.3f:.55f)),{r*.72f,r*.72f,r*.60f},anatomy::ink,b.far?4:5);return;
 }
 const float open0=foldBody>0?.35f:mn(b.idle.blink,1-.8f*b.rest*sm(-.2f,.5f,sin1(T*.21f+TAU*b.idle.seed)));
 const int n=b.close?14:8;
 // One row of a skin round the way it looks: an angle for the ball, or a
 // width and a height.
 auto row=[&](float w,float h,float ahead,float square,float id){
  for(int i=0;i<=n;i++){
   const float a=TAU*(i%n)/n,x=cos1(a),y=sin1(a);
   const float e=square?1/root(root(sq(sq(x/w))+sq(sq(y/h)))):1/root(sq(x/w)+sq(y/h));
   const float s=ahead?e:sin1(e),f=ahead?ahead-1.5f:cos1(e);
   sleeve.p[sleeve.n][i]=c+along*(k*s*x)+up*(k*s*y)+out*(k*f);
   const V p=sleeve.p[sleeve.n][i],o=p-c;sleeve.at[sleeve.n][i]={id,o.x,o.y,o.z,x,y};sleeve.under[sleeve.n][i]=norm(p-core);
  }
  sleeve.share[sleeve.n++]=id>2.5f&&ahead?.5f*(id-2):0;
 };
 const V ink=rgb(0x0d0a0c);
 open(n);
 row(wide,high,0,1,0);row(wide+.05f,high+.06f,0,1,1);row(.88f,.88f,0,0,2);row(1.0f,1.0f,0,0,3);row(1.5f,1.5f,0,0,3);
 stitch([&](const Spot &s){return s.u<.5f?ink:s.u<1.5f?iris*1.12f:s.u<2.5f?iris*(.78f-.12f*s.top):ink;},true,false);
 // The lid draws together like a purse.
 open(n);
 row(.90f,mix(.05f,.72f,open0),2.36f,0,0);row(1.10f,mix(.22f,.98f,open0),2.42f,0,1);row(1.36f,1.30f,1.95f,0,2);row(.5f*(1.36f+skirt),.5f*(1.3f+skirt),1.25f,0,3);row(skirt,skirt,.55f,0,4);
 for(int i=0;i<=n;i++){V &p=sleeve.p[sleeve.n-1][i];p=press(sleeve.at[sleeve.n-1][i]);sleeve.under[sleeve.n-1][i]=norm(p-core);}
 stitch([&](const Spot &s){return s.u<.5f?skin*.30f:s.u<1.5f?skin*1.12f:mix(skin,coat(s),s.u<2.5f?.5f:1);},false,false);
 Fans shine(5);
 for(int g=0;g<(b.close?2:1);g++){
  const V o=norm(out+up*(g?-.30f:.36f)+along*(g?.30f:-.26f));const float w=(open0>.4f?1.f:.001f)*(g?.08f:.16f)*k;
  const V col=rgb(g?0xc6d4df:0xffffff),light=norm(out*.4f+norm(axisZ));
  bodyChip::Knot *rim=shine.add({c+o*(k*1.07f),light,col});
  for(int i=0;i<=5;i++){const float a=TAU*(i%5)/5;rim[i]={c+o*(k*1.05f)+along*(w*cos1(a))+up*(w*sin1(a)),light,col};}
 }
}
// One arm along a posed line. back is the side away from the suckers at the
// root. from and to say which part carries suckers, number how many in a row.
// The paint gets the arm's number in Spot.x.
ONE_COPY void octopusLimb(const Beast &b,Fans &cups,const V *p,const float *r,int n,V back,int id,Dye paint,int sides,int number,float from,float to,V rimCol,V cupCol){
 static V S[24],U[24];const float k=b.k;float far[24];far[0]=0;
 for(int i=1;i<n;i++)far[i]=far[i-1]+root(dot(p[i]-p[i-1],p[i]-p[i-1]));
 open(sides);
 for(int i=0;i<n;i++){
  const V d=norm(p[i<n-1?i+1:i]-p[i?i-1:0]);
  S[i]=norm(cross(back,d));back=U[i]=cross(d,S[i]);
  ring(p[i],S[i]*k,U[i]*k,r[i],r[i]*.96f,r[i]*.80f,{far[i]/far[n-1],float(id),0,0,0,0});
 }
 stitch(paint,!b.far,true);
 if(!b.close)return;
 for(int e=0;e<number;e++)for(int j=-1;j<=1;j+=2){
  // Two rows, a half step apart, smaller and closer towards the tip.
  const float v=(e+(j>0?.5f:0))/number,u=mix(from,to,v*(1.35f-.35f*v))*far[n-1];
  int i=0;while(i<n-2&&u>far[i+1])i++;
  const float f=(u-far[i])/mx(1e-6f,far[i+1]-far[i]),w=k*mix(r[i],r[i+1],f);
  const V s=norm(mix(S[i],S[i+1],f)),t=norm(mix(U[i],U[i+1],f)),N=norm(s*(.62f*j)-t*.80f),A=cross(t,s),B=cross(A,N);
  const V m=mix(p[i],p[i+1],f)+s*(j*.56f*w)-t*(.66f*w);const float size=.47f*w;
  // Seen from below they still catch the light from the side.
  const V glow=norm(N+s*(.9f*j)+t*.45f);
  bodyChip::Knot *rim=cups.add({m-N*(.10f*size),glow,cupCol});
  for(int q=0;q<=5;q++){const float a=TAU*(q%5)/5;const V o=A*cos1(a)-B*sin1(a);rim[q]={m+N*(.42f*size)+o*size,norm(glow+o*.5f),rimCol};}
 }
}
// The siphon: a short soft pipe with a dark mouth.
void octopusFunnel(const Beast &b,V root0,V way,V bend,float len,float r,V col){
 if(!b.near)return;
 V p[6];float w[6];const float k=b.k;static constexpr float at[]={0,.35f,.70f,.95f,1,.80f},wide[]={1.35f,1.05f,.86f,.92f,.80f,.55f};
 for(int i=0;i<6;i++){p[i]=root0+way*(k*len*at[i])+bend*(k*len*at[i]*at[i]);w[i]=r*wide[i];}
 hose(p,w,6,[&](const Spot &s){return s.u>.86f?col*.25f:col*(1+.10f*s.u);},b.close?8:6);
}
struct OctopusKind {
 const Station *body;int n;   // From the mouth up through the head and back along the mantle.
 int neck;                    // The station behind the head. The mantle starts after it.
 float eyeAt,eyeSize;         // The station it sits at, and the radius of the ball.
 float arm,thick,web;         // Length, half width at the root, and how far out the web goes.
 int suckers,warts;float wart;// In a row, on the mantle, and how tall those stand.
 V iris,skin,cup,rim;         // skin is the colour round the eyes and on the siphon.
};
// mantle and arms are paints. On the mantle u runs from mouth to tip, top is 1
// in front and above. On arms and web u runs from root to tip, x is the arm's
// number and top is -1 on the side of the suckers.
ONE_COPY void octopus(const Call &a,const OctopusKind &q,Dye mantle,Dye arms){
 Beast b=loose(a);const Move &m=b.move;const float k=b.k,own=TAU*b.idle.seed,dead=foldBody>0?1.f:0.f,live=1-dead;
 const float young=1-a.self.grown,quick=m.speed/root(.25f*k);
 const bool saddled=a.mounted||bonds::ridden();
 // On dry land it can only creep. A portrait shows the dash too.
 const float jet=saddled||!(a.swimming||posing)?0:live*sm(2.05f,2.9f,quick),calm=1-jet,creep=m.go*calm,rest=b.rest*calm,eat=b.eat*live*calm;
 const V X0=axisX,Y0=axisY;
 if(jet>0){const float c=cos1(.5f*TAU*jet),s=sin1(.5f*TAU*jet);axisX=X0*c+Y0*s;axisY=Y0*c-X0*s;}
 if(!a.swimming&&a.d<40)contact(a.x,a.y,.62f*k,.62f*k,a.d,a.z,rgb(0x444527),true);
 // Squeeze is the stroke of the mantle that drives it.
 const float squeeze=jet*(.5f+.5f*sin1(TAU*m.cycle)),floor0=a.swimming?-.10f*(1-rest):0;
 // ---- The body: head and mantle in one skin, from its resting stations.
 const int N=q.n;float at[24],X[24],Y[24],Z[24],W[24],Up[24],Dn[24],rx[24],rz[24];
 const float sink=.42f*rest+.40f*dead+.10f*eat,turn=calm*live*mx(-.55f,mn(.55f,.6f*encounter::gaze(a.x,a.y,a.heading,a.id).angle+headTurn*.6f)),ct=cos1(turn),st=sin1(turn);
 for(int i=0;i<N;i++){
  const Station &s=q.body[i];rx[i]=s.x;rz[i]=s.z;
  at[i]=i?at[i-1]+root(sq(s.x-rx[i-1])+sq(s.z-rz[i-1])):0;
  const float bag=sm(at[q.neck],at[q.neck]+.16f,at[i]);
  const float puff=1+bag*(live*calm*.030f*sin1(T*2.2f+own-5*at[i])-.17f*squeeze+.05f*jet),flat=1-bag*(.30f*sink+.10f*jet);
  const float bob=.012f*m.wave(2,.1f-.4f*at[i])*calm;
  const float x=s.x-q.body[0].x,y=bag*(.018f*sin1(T*.7f+own)*live+.022f*m.wave(1,-.6f*at[i])*calm+.06f*dead);
  X[i]=mix(q.body[0].x+x*ct-y*st,.24f-at[i],jet);Y[i]=(x*st+y*ct)*calm;
  Z[i]=mix(s.z*(1-sink*(.55f+.25f*bag))+bob,.30f,jet);
  W[i]=s.w*puff*(1+.16f*bag*sink);Up[i]=s.up*puff*flat;Dn[i]=s.down*puff*flat;
 }
 auto spine=[&](float t){return pos(curve(X,at,N,t),curve(Y,at,N,t),curve(Z,at,N,t));};
 const float full=at[N-1];
 // Side is its right, top the front of the head and the back of the mantle.
 auto frame=[&](float t,V &c,V &d,V &s,V &u){
  c=spine(t);d=norm(spine(mn(full,t+.03f))-spine(mx(0,t-.03f)));
  s=norm(axisX*(st*calm)-axisY*(ct*calm+jet));s=norm(s-d*dot(s,d));u=cross(d,s);
 };
 const int rings=b.close?21:b.near?15:b.far?crowdLOD>1?3:6:10,sides=b.close?23:b.near?15:b.far?crowdLOD>1?4:6:9;
 static V mid[ringsMost];
 open(sides);
 for(int i=0;i<=rings;i++){
  const float t=full*i/rings;V d,s,u;frame(t,mid[i],d,s,u);
  ring(mid[i],s*k,u*k,mx(.002f,curve(W,at,N,t)),mx(.002f,curve(Up,at,N,t)),mx(.002f,curve(Dn,at,N,t)),{t/full,curve(rx,at,N,t),0,curve(rz,at,N,t),0,0});
  // Loose skin lies in soft folds.
  if(b.near)for(int e=0;e<=sleeve.sides;e++){
   const Spot &o=sleeve.at[i][e];const float fold=(blot(o.x,o.y,o.z,.075f,3)-.5f)*.20f+(blot(o.x*.4f,o.y,o.z,.040f,5)-.5f)*.08f;
   sleeve.p[i][e]=mid[i]+(sleeve.p[i][e]-mid[i])*(1+fold*sm(0,.2f,o.u)*(1-.6f*young));
  }
 }
 stitch(mantle);
 if(b.close&&q.warts){
  Fans warts(5);
  for(int i=0;i<q.warts;i++){
   const int r=int(mn(rings-2,rings*.24f+rings*.68f*rand1(hash(i*7+3)))),e=int(sleeve.sides*rand1(hash(i*13+5)));
   const V p=sleeve.p[r][e],n=norm(p-mid[r]),s=norm(cross(n,mid[r+1]-mid[r])),t=cross(s,n);
   const float w=k*q.wart*(.6f+.8f*rand1(hash(i+91)))*(1-.5f*young),tall=1+.25f*sin1(T*.4f+own);
   const V col=mantle(sleeve.at[r][e]);
   bodyChip::Knot *rim=warts.add({p+n*(w*.90f*tall),n,mix(col,q.skin,.35f)*1.08f});
   for(int g=0;g<=5;g++){const float v=TAU*(g%5)/5;const V o=s*cos1(v)+t*sin1(v);rim[g]={p-n*(w*.25f)+o*(w*1.6f),norm(n*2.f+o),col};}
  }
 }
 {
  V c,d,s,u;const float t=at[int(q.eyeAt)]+(q.eyeAt-int(q.eyeAt))*(at[int(q.eyeAt)+1]-at[int(q.eyeAt)]);frame(t,c,d,s,u);
  const float r=q.eyeSize*(1+.30f*young),w=curve(W,at,N,t),h=curve(Up,at,N,t);
  // The skin round an eye wears the coat of the place it covers.
  const V heart=c;V ball={};
  auto coat=[&](const Spot &o){
   const V v=(ball+V{o.x,o.y,o.z}-heart)*(1/k);const float l=mx(0,t+dot(v,d)),y=dot(v,s),z=dot(v,u);
   return mantle({l/full,curve(rx,at,N,l),y,curve(rz,at,N,l)+z,y/w,mn(1,z/h)});
  };
  auto press=[&](const Spot &o){
   const V p=ball+V{o.x,o.y,o.z};const float l=mx(0,mn(at[q.neck],t+dot(p-heart,d)*(1/k)));V c1,d1,s1,u1;frame(l,c1,d1,s1,u1);
   const V v=p-c1;const float y=dot(v,s1),z=dot(v,u1),far=root(sq(y/curve(W,at,N,l))+sq(z/curve(z>0?Up:Dn,at,N,l)));
   return p+(s1*y+u1*z)*(.965f*k/mx(.01f*k,far)-1);
  };
  for(int j=-1;j<=1;j+=2){
   ball=c+s*(k*j*w*.80f)+u*(k*h*.50f)+d*(k*.012f);
   const V out=norm(s*(.86f*j)+u*.46f+d*.16f);
   octopusEye(b,ball,out,axisZ,c,r,q.iris,q.skin,coat,press,.60f,.17f);
  }
  frame(at[q.neck]+.01f,c,d,s,u);const float wn=curve(W,at,N,at[q.neck]);
  // The siphon looks out beside the neck. In a dash it points along the arms.
  octopusFunnel(b,c-s*(k*wn*mix(.72f,.15f,jet))-u*(k*mix(.02f,.09f,jet)),norm(s*-1.f-d*mix(.25f,1.6f,jet)-u*mix(.1f,.5f,jet)),norm(d*-1.f+u*.4f)*.45f,.105f,.031f*(1+.10f*b.idle.breath*live-.2f*squeeze),q.skin);
  bonds::band(c-d*(k*.05f),c+d*(k*.05f),k*1.06f*wn,k,.5f);
 }
 // ---- Eight arms. They start round the mouth, whose axis swings from down to
 // straight behind it in a dash.
 const int n=b.close?17:b.near?13:b.far?crowdLOD>1?3:5:9;
 static V line[8][24];float r[24],reach[24];
 const float swing=.25f*TAU*jet;const V mouth=axisX*sin1(swing)-axisZ*cos1(swing),front=axisX*cos1(swing)+axisZ*sin1(swing),hub=spine(0)-mouth*(.03f*k);
 for(int i=0;i<n;i++){const float t=float(i)/(n-1);reach[i]=1-(1-t)*root(root(1-t));}
 auto girth=[&](float u){return q.thick*(1-.93f*root(u)*root(root(u)));};
 for(int j=0;j<8;j++){
  static constexpr float aim[]={.10f,.25f,-.15f,.30f,-.28f,.12f,-.30f,-.05f},coil[]={1,-1,1,1,-1,-1,1,-1};
  const float az=TAU*(j+.5f)/8,pace=own+2.4f*j;const int pair=j<4?j:7-j;
  const V radial=front*cos1(az)+axisY*sin1(az);
  // A slow look round: now and then an arm lifts and feels about.
  const float seek=live*(1-.8f*rest)*(1-m.go)*sm(.35f,1.f,sin1(T*.43f+pace*1.7f));
  float step=m.cycle+.375f*j;step-=fl(step);
  const float duty=.62f,s=sat((step-duty)/(1-duty)),carry=creep*m.sweep*(step<duty?.5f-step/duty:-.5f+s*s*(3-2*s)),hop=creep*4*s*(1-s);
  const float feed=pair<2?eat:0,len=q.arm*(1-.18f*young);
  const float curl=live*coil[j]*(2.5f+1.3f*sin1(T*.47f+pace)+1.6f*rest+.8f*hop)+.7f*dead*coil[j];
  float x=.055f,y=0;
  for(int i=0;i<n;i++){
   const float u=reach[i],g=girth(u);
   if(i){
    const float v=.5f*(u+reach[i-1]),e=sm(.40f,1,v),way=az+v*(aim[j]+live*.42f*sin1(T*.61f+pace-4*v))+curl*e*(.55f+.45f*e),h=len*(u-reach[i-1])*(1-.30f*rest);
    if(i==1){x*=cos1(az);y=.055f*sin1(az);}
    x+=h*cos1(way);y+=h*sin1(way);
   }
   const float px=i?x:.055f*cos1(az),py=i?y:.055f*sin1(az),lay=sm(0,.42f,u);
   float z=mix(Z[0]*(1-.2f*rest),floor0+g*.75f,lay)+.060f*sq(sin1(.5f*TAU*sat(u/.52f)))*(1-rest)
    +seek*.24f*sm(.35f,1,u)*(1+.25f*sin1(T*1.1f+pace-4*u))+hop*.13f*sin1(.5f*TAU*sat((u-.1f)/.9f))+(a.swimming?.05f*u*sin1(T*.9f+pace-4*u):0);
   V p=pos(X[0]*calm+px+carry*sm(.08f,.45f,u),py,z);
   if(feed>0){
    // Its meal goes to the mouth under the web.
    const float o=.06f+.27f*sin1(.5f*TAU*.95f*u),w=az+.5f*coil[j]*u;
    p=mix(p,pos(X[0]+o*cos1(w),o*sin1(w),mix(Z[0],floor0+g+.03f,sm(0,.45f,u))+.05f*sm(.6f,1,u)*(1+.4f*sin1(5.1f*T+j))),feed);
   }
   if(jet>0){
    const float fan=.055f+.05f*(1-squeeze)*sin1(.5f*TAU*sat(u*1.2f)),wave=.09f*u*sin1(TAU*m.cycle-5*u+.4f*j);
    p=mix(p,hub+mouth*(len*.92f*u)+radial*(fan*(1-.45f*u))+axisZ*wave-axisZ*(.03f*u),jet);
   }
   line[j][i]=p;
  }
  if(!a.swimming&&!foldBody&&a.d<32){
   const V foot=line[j][n/2];const float up=(legSupport(foot.x,foot.y,a.z,k*.2f)-origin.z)*calm;
   for(int i=0;i<n;i++)line[j][i].z+=up*sm(0,.4f,reach[i]);
  }
 }
 if(!crowdLOD){
  // The web: over the top, round its hollow edge and back underneath.
  const int part=b.close?3:b.far?1:2;static constexpr float out[]={0,.4f,.75f,1,.97f,.55f,.1f};
  auto along=[&](int j,float u){int i=0;while(i<n-2&&u>reach[i+1])i++;return mix(line[j][i],line[j][i+1],(u-reach[i])/(reach[i+1]-reach[i]));};
  open(8*part);
  for(int e=0;e<7;e+=b.far?3:1){
   for(int i=0;i<=8*part;i++){
    // It runs clockwise, so that its upper face looks out.
    const int c=(8*part-i)%(8*part),j=c/part,o=(j+1)%8;const float f=float(c%part)/part,gap=4*f*(1-f),u=out[e]*q.web*(1-.36f*gap)*(1+.25f*eat);
    const V p=along(j,u),w=along(o,u);
    sleeve.p[sleeve.n][i]=mix(p,w,f)+(mouth*(-k)*(e<4?.020f:.004f)*gap)*(1-.6f*out[e]);
    sleeve.at[sleeve.n][i]={u,j+f,0,0,0,e<4?.8f:-1.f};
   }
   sleeve.share[sleeve.n++]=0;
  }
  stitch(arms,false,true);
 }
 Fans cups(5);const V back=mouth*-1.f;
 for(int j=0;j<8;j++){
  // The third right arm of a grown male ends in a smooth spoon.
  const bool spoon=j==5&&a.self.male()&&a.self.grown>.5f;
  const float az=TAU*(j+.5f)/8;
  for(int i=0;i<n;i++){const float u=reach[i];r[i]=girth(u)*(1-.1f*young)*(1-.6f*jet*sm(.16f,0,u));if(spoon)r[i]+=.006f*sm(.86f,.94f,u)*sm(1.f,.97f,u);}
  octopusLimb(b,cups,line[j],r,n,back*calm+(front*cos1(az)+axisY*sin1(az))*jet,j,arms,b.close?7:b.near?6:b.far?3:5,q.suckers,.10f,spoon?.80f:.95f,q.rim,q.cup);
 }
 axisX=X0;axisY=Y0;
}
void draw31(const Call &a){
 static constexpr Station body[]={{.07f,.125f,.100f,.095f,.095f},{.07f,.19f,.128f,.112f,.112f},{.065f,.26f,.134f,.110f,.112f},{.05f,.325f,.126f,.098f,.110f},{.012f,.375f,.116f,.086f,.105f},
  {-.045f,.405f,.152f,.128f,.135f},{-.115f,.425f,.204f,.182f,.180f},{-.20f,.428f,.226f,.203f,.212f},{-.29f,.405f,.210f,.184f,.205f},{-.375f,.368f,.152f,.132f,.155f},{-.43f,.342f,.070f,.060f,.072f}};
 const float young=1-a.self.grown,own=TAU*rand1(encounter::identity(a.id)^31);
 // It pales when it dies. Alive, its colour deepens and fades as it goes.
 const float mood=foldBody>0?-.6f:.14f*sin1(T*.31f+own);
 const V brick=mix(rgb(0xa93d27),rgb(0xc9694a),.5f*young+.6f*mx(0,-mood)),dark=mix(rgb(0x6f2018),brick,.4f*young+mx(0,-mood)),pale=rgb(0xe9a67f),under=rgb(0xffb890);
 // bold is how strong the pattern is. The face stays plain.
 auto spots=[&](float x,float y,float z,float bold){
  V c=mix(brick,dark,(.80f+mood)*bold*edge(.44f,.60f,blot(x,y,z,.12f)));
  return mix(c,pale,(.80f-mood)*bold*edge(.53f,.66f,blot(x,y,z,.062f,2)));
 };
 octopus(a,{body,11,4,3.25f,.043f,1.0f,.078f,.42f,8,28,.015f,rgb(0xd9a441),mix(brick,pale,.22f),rgb(0xb5654a),rgb(0xfbd9be)},
  [&](const Spot &s){return mix(spots(s.x,s.y,s.z,1-.85f*edge(.08f,.18f,s.u)*edge(.54f,.42f,s.u)),under,.45f*edge(-.45f,-1.f,s.top)*edge(.4f,.6f,s.u));},
  [&](const Spot &s){return mix(spots(s.u*1.05f,s.side*.05f+s.x*1.7f,s.top*.04f,1),under,.9f*edge(-.05f,-.55f,s.top));});
}
}
