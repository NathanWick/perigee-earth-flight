#pragma once
// Garden snail. The shell is one skin wound round a spiral that grows by the
// same share every turn, with its point to the snail's right. The body is one
// soft skin on a flat foot, and all of it can draw back into the shell.
//
// For a relative: gardenSnailShell() winds any shell from its point, three
// directions and a paint. gardenSnailStalk() is one feeler with or without an eye.
namespace beasts {
struct GardenSnailShell {
 V apex,ahead,up,axis;  // Its point, and three directions as long as the first whorl is wide.
 float turns;           // How often it winds.
 V cream,brown,lip;float bold,thick;U seed; // How strong the bands are, and how far the lip turns out.
};
// The paint runs along lines of the whorl: degrees from the seam above (94)
// over the outside (0) to the base, and 1 for a brown band, 0 for cream.
struct GardenSnailLine {float turn,tone;};
// Returns the posed middle of the mouth, and draws the soft collar that fills it.
ONE_COPY V gardenSnailShell(const Beast &b,const GardenSnailShell &q,V skin){
 static constexpr GardenSnailLine fine[]={{99,.7f},{88,.25f},{82,1},{64,1},{58,.05f},{47,.05f},{42,1},{25,1},{18,.10f},{4,0},{-3,1},{-20,1},{-27,.05f},{-75,.05f},{-168,.25f}},
  some[]={{99,.7f},{86,.5f},{72,1},{57,.1f},{45,.4f},{31,1},{14,.1f},{-12,.9f},{-32,0},{-100,.1f},{-168,.25f}},few[]={{99,.7f},{74,.8f},{50,.1f},{8,.7f},{-50,.1f},{-168,.25f}},least[]={{99,.7f},{62,.5f},{5,.5f},{-60,.1f},{-168,.25f}};
 const bool far=b.far||crowdLOD;
 const GardenSnailLine *line=crowdLOD>1?least:far?few:b.near?fine:some;
 const int sides=crowdLOD>1?4:far?5:b.near?14:10,rows=crowdLOD>1?9:far?12:b.close?44:b.near?36:22,rim=b.near?3:0;
 constexpr float grow=.6678f/TAU,R=.95f,H=1.08f,low=-1.6f,mouth=-.628f;
 static bodyChip::Knot skins[60][16];
 float t=0,s=1;const float full=(crowdLOD>1?1.7f:far?2.2f:q.turns)*TAU;
 for(int j=0;j<=rows;j++){
  if(j){
   // Short steps on the big outer whorl, long ones near the point.
   const float d=j<=rim?.035f:(full-.035f*rim)*(1+2.2f*(j-rim-.5f)/(rows-rim))/(2.1f*(rows-rim)),x=grow*d;
   t+=d;s/=1+x+.5f*x*x;
  }
  const float wide=!j&&rim?.90f:1+q.thick*sm(.11f,.05f,t),point=sm(full-TAU-.7f,full-TAU+.1f,t),a=mouth+t;
  const V out=q.ahead*cos1(a)+q.up*sin1(a),along=norm((q.up*cos1(a)-q.ahead*sin1(a))-out*grow);
  // Growth lines, and pale flames that break up the bands.
  const float ridge=b.near?.88f+.20f*rand1(q.seed+j*7):1,flame=noise(t*4.3f+(q.seed&63),7.3f);
  for(int i=0;i<=sides;i++){
   // Inside, a whorl is hidden by the next one down to its seam.
   const float turn=mx(line[i].turn,mix(-168.f,26.f,sm(TAU*1.05f,TAU*1.25f,t)))*(TAU/360),c=cos1(turn),e=sin1(turn);
   // The last turn closes over the point.
   const float over=j==rows?1:point*sm(40.f,96.f,line[i].turn);
   const V p=q.apex+mix(out*(1+R*wide*c)+q.axis*(low+H*wide*e),q.axis*(low+H*1.06f),over)*s;
   V n=out*(c/R)+q.axis*(e/H);n=norm(mix(norm(n-along*dot(n,along)),norm(q.axis),over));
   const float spot=noise(t*2.2f+i*.9f,i*1.7f+(q.seed&31)),tone=line[i].tone*q.bold*(1-.75f*sm(.44f,.62f,mix(flame,spot,.35f)))+.20f*sm(.55f,.8f,spot);
   V col=mix(q.cream,q.brown,sat(tone))*mix(1,ridge,sm(-168.f,-60.f,line[i].turn));
   // It is worn and darker towards the point, and paler at the base.
   col=mix(col,q.brown*1.15f,.30f*sm(TAU*1.6f,TAU*3,t));
   skins[j][i]={p,n,mix(col,q.lip,sm(.13f,.07f,t)*(rim?1:.35f))*(line[i].turn>93?mix(.62f,1,point):1)};
  }
 }
 auto lay=[&](int sides,int rows,auto knot){
  if(bodyChip::grid(sides,rows,knot))return;
  auto made=[](const bodyChip::Knot &k){return bead(k.p,sheen(k.n,k.col),k.n);};
  static Corner row[2][16];
  for(int j=0;j<=rows;j++){
   Corner *now=row[j&1],*old=row[!(j&1)];
   for(int i=0;i<=sides;i++)now[i]=made(knot(i,j));
   if(j)for(int i=0;i<sides;i++){soft(old[i],old[i+1],now[i]);soft(old[i+1],now[i+1],now[i]);}
  }
 };
 lay(sides,rows,[&](int i,int j){return skins[j][i];});
 if(b.close){
  // Fine growth lines across the biggest whorl, two between every two rows.
  static constexpr int way[]={1,3,5,7,9,11,12};
  auto knot=[&](int i,int j){
   const int e=j/2,row=4+e/2,c=way[i];
   const float at=(e&1?.68f:.22f)+.16f*rand1(q.seed+e*5)+.05f*sin1(i*1.9f+e)+(j&1?.028f:-.028f)*(i%6?1.f:.2f);
   const bodyChip::Knot &A=skins[row][c],&B=skins[row+1][c];const V n=norm(mix(A.n,B.n,at));
   return bodyChip::Knot{mix(A.p,B.p,at)+n*(.005f*b.k),n,mix(A.col,B.col,at)*(.78f+.10f*rand1(q.seed+e*3))};
  };
  constexpr int lines=18;
  if(!bodyChip::grid(6,2*lines-1,knot,true))for(int e=0;e<lines;e++)for(int i=0;i<6;i++){
   Corner c[4];for(int g=0;g<4;g++){const bodyChip::Knot o=knot(i+(g&1),2*e+g/2);c[g]=bead(o.p,sheen(o.n,o.col),o.n);}
   soft(c[0],c[1],c[2]);soft(c[1],c[3],c[2]);
  }
 }
 const V out=q.ahead*cos1(mouth)+q.up*sin1(mouth),way=q.ahead*sin1(mouth)-q.up*cos1(mouth),mid=q.apex+out+q.axis*low;
 if(!far){
  const int n=b.near?12:7;
  lay(n,3,[&](int i,int j){
   const float a=TAU*(i%n)/n,w=(j==0?.95f:j==1?.80f:j==2?.45f:0)*(1+.28f*sm(.2f,1,-cos1(a))),h=j==0?-.06f:j==1?.10f:j==2?.20f:.23f;const V d=out*(R*cos1(a))+q.axis*(H*sin1(a));
   return bodyChip::Knot{mid+d*w+way*h,norm(d*w+way*(.4f+h)),skin*(j?1.f:.7f)};
  });
 }
 return mid;
}
// One feeler from its foot along two directions. r is its half width, bulb how
// much wider its tip is. With an eye it ends in a dark, wet bead.
ONE_COPY void gardenSnailStalk(const Beast &b,V foot,V rise,V reach,float r,float bulb,float eye,V look,V col,V tip){
 const bool far=b.far||crowdLOD;const int n=far?3:b.near&&eye>0?7:4;V p[7];float w[7];
 static constexpr float at[]={0,.16f,.40f,.66f,.84f,.94f,1},wide[]={1.35f,.95f,.76f,.62f,1,1,.62f};
 for(int i=0;i<n;i++){
  const int e=n==7?i:n==4?i*2:i*3;const float v=at[e];
  p[i]=foot+rise*v+reach*(v*v);w[i]=r*wide[e]*(e>3?bulb:1);
 }
 hose(p,w,n,[&](const Spot &s){return mix(col,tip,sm(.55f,.95f,s.u));},b.close?7:b.near?6:far?3:4);
 if(eye<=0||crowdLOD>1)return;
 const V c=p[n-1]+look*(.30f*eye*b.k);
 oval(c,{eye,eye,eye},rgb(0x17100e),b.close?9:b.near?7:far?4:6);
 if(b.near){
  const V side=norm(cross(look,axisZ));
  const float g=eye*.30f;oval(c+look*(eye*.80f*b.k)+norm(axisZ)*(eye*.42f*b.k),{g,g,g},rgb(0xffffff),5);
  if(b.close)oval(c+look*(eye*.86f*b.k)+side*(eye*.34f*b.k)-norm(axisZ)*(eye*.16f*b.k),{g*.5f,g*.5f,g*.5f},rgb(0xbcd0de),4);
 }
}
void draw99(const Call &a){
 Beast b=loose(a,.9f);const Move &m=b.move;const float k=b.k,own=TAU*b.idle.seed,go=m.go;
 const bool dead=foldBody>0;const float live=dead?0:1,kid=1-sm(.15f,.55f,a.self.grown);
 const U who=encounter::identity(a.id);const float hue=rand1(who+3);
 if(dead)b.eat=0;
 const float in=dead?.72f:sm(0,1,b.rest),eat=b.eat*(1-in),ridden=a.mounted||bonds::ridden()?1:0;
 if(!a.swimming&&!dead&&a.d<92)contact(a.x,a.y,mix(.60f,.34f,in)*k,.26f*k,a.d,a.z,rgb(0x444527),true);
 auto gaze=encounter::gaze(a.x,a.y,a.heading,a.id);if(dead)gaze={};
 // Looked at from near by it pulls its eyes in, and puts them out again.
 const float shy=live*sat(gaze.weight)*sm(1.6f,.7f,a.d)*(.62f+.38f*sin1(T*.5f+own));
 // Now and then it lifts its head and feels about in the air.
 const float peer=live*sm(.35f,.9f,sin1(T*.27f+own))*(1-go)*(1-eat)*(1-in);
 const float yaw=live*(1-in)*mx(-.6f,mn(.6f,.5f*gaze.angle+.8f*(bonds::active?mx(-.25f,mn(.25f,bonds::active[12])):headTurn)+.30f*peer*sin1(T*.45f+own)+.05f*m.wave(1,.4f)));
 const float pull=m.wave(1)+.25f*live*(1-go)*sin1(T*.8f+own),rasp=eat*sin1(T*3.6f+own);
 // ---- The body at rest: along, height of its sole, half width, thickness.
 static constexpr Station shape[]={{-.68f,.004f,.010f,.012f},{-.60f,0,.044f,.040f},{-.44f,0,.086f,.080f},{-.24f,0,.118f,.170f},{-.02f,0,.134f,.235f},{.15f,0,.128f,.240f},{.31f,.002f,.108f,.178f},{.43f,.008f,.098f,.172f},{.52f,.030f,.097f,.170f},{.585f,.050f,.086f,.140f},{.625f,.068f,.060f,.096f},{.642f,.086f,.028f,.048f}};
 constexpr int N=12;float at[N],X[N],Z[N],W[N],Up[N];
 for(int i=0;i<N;i++){
  const Station &q=shape[i];at[i]=i;const float head=sm(.35f,.52f,q.x);
  X[i]=q.x;Z[i]=q.z;W[i]=q.w*(1+(.05f+.12f*kid)*head);Up[i]=q.up*(1+.10f*kid*head);
 }
 // Where a place of the resting body is now. It stretches out and draws up,
 // turns its head, and shrinks under the shell.
 auto place=[&](float x,float y,float z){
  const float fore=sm(.22f,.60f,x);
  z=z*(1-.05f*pull)+fore*(.10f*peer+.012f*m.wave(1,.2f)-eat*(.040f-.010f*rasp));
  x=x*(1+.055f*pull)+.020f*m.wave(1,-.25f)+fore*(.016f*rasp-.03f*peer);
  if(x>.18f){const float d=x-.18f,t=yaw*sm(0,.40f,d),c=cos1(t),s=sin1(t);x=.18f+d*c-y*s;y=y*c+d*s;}
  else y+=.05f*sq(x-.18f)*sin1(T*.4f+own)*live;
  return pos(mix(x,.03f+.27f*x,in),y*(1+.35f*in),z*(1-.45f*in));
 };
 const V deep=mix(mix(rgb(0x74675a),rgb(0x836c52),hue),rgb(0xa89a84),.6f*kid),pale=mix(rgb(0xc2b296),rgb(0xd6c9b0),kid),fringe=rgb(0xd0bf9f);
 const int rows=crowdLOD>1?4:b.far||crowdLOD?6:b.close?21:b.near?18:11;
 // Half a cross-section after the other: a round back over a broad, flat foot.
 static constexpr float cut[12][2]={{1,.10f},{.80f,.34f},{.74f,.66f},{.46f,.92f},{0,1},{-.46f,.92f},{-.74f,.66f},{-.80f,.34f},{-1,.10f},{-.86f,0},{0,0},{.86f,0}};
 open(b.near?12:6);
 for(int j=0;j<=rows;j++){
  const float t=(N-1.f)*j/rows,x=curve(X,at,N,t),z=curve(Z,at,N,t),w=curve(W,at,N,t),h=curve(Up,at,N,t);
  for(int i=0;i<=sleeve.sides;i++){
   static constexpr int four[]={0,4,8,10};
   const int e=(sleeve.sides==4?four[i%4]:i*12/sleeve.sides)%12;const float y=cut[e][0],u=cut[e][1];
   // Waves run forward along the foot. Its edge shows them.
   // Its back lies in soft wrinkles, deepest over the neck.
   const float fold=b.near?1-(.030f*(j&1)+.17f*(noise(x*23+40,i*1.7f)-.5f))*sm(.2f,.6f,u)*(.6f+sm(.15f,.35f,x)):1;
   const float edge1=sm(.40f,.05f,u)*(b.near?1:0),wave=(go*sin1(TAU*(4.5f*x-2*(m.cycle-fl(m.cycle))))+.35f*live*(1-go)*sin1(9*x-.9f*T))*edge1;
   sleeve.p[j][i]=place(x,y*w*fold*(1+.07f*wave),z+u*h*fold+.007f*(1+wave)*edge1*sm(.05f,.10f,u));
   sleeve.at[j][i]={float(j)/rows,x,y*w,z+u*h,y,u};
  }
  sleeve.share[j]=0;sleeve.n=j+1;
 }
 auto coat=[&](const Spot &s){
  // Pale foot, dark back, and light lines from the shell to the eyes.
  V c=mix(fringe,deep,sm(.08f,.55f,s.top));
  c=mix(c,pale,.55f*sm(.20f,.55f,s.x)*sm(.98f,1,s.top)+.35f*sm(.50f,.63f,s.x));
  return b.near?c*(.84f+.32f*rand1(U(int(s.u*200)*31+int(s.side*9+20)))):c;
 };
 stitch(coat);
 // ---- The shell. It lags behind the pull of the foot and rocks on it.
 {
  const float size=.27f,rock=ridden?.3f:1,tip=rock*(.045f*m.wave(1,-.18f)+.012f*sin1(T*.8f+own)*live*(1-in))+.13f+.02f*in,roll=rock*.030f*m.wave(1,.10f);
  const V X0=axisX,Y0=axisY,Z0=axisZ,x=X0*cos1(tip)+Z0*sin1(tip),z1=Z0*cos1(tip)-X0*sin1(tip),y=Y0*cos1(roll)+z1*sin1(roll),z=z1*cos1(roll)-Y0*sin1(roll);
  const V root0=pos(.02f*go*m.wave(1,-.15f),0,.15f-.115f*in);
  auto to=[&](float u,float v,float w){return x*u+y*v+z*w;};
  const float pinch=1+.004f*b.idle.breath*live;
  const V cream=mix(mix(rgb(0xe9cf9b),rgb(0xd9b67a),hue),rgb(0xf0dcae),kid),brown=mix(mix(rgb(0x5a2f17),rgb(0x74401f),rand1(who+5)),rgb(0xb98350),.6f*kid);
  gardenSnailShell(b,{root0+to(-.262f,-.29f,.462f),to(.9676f,-.2317f,.1000f)*size,to(0,.3964f,.9181f)*size,to(-.2524f,-.8883f,.3836f)*(size*pinch),
   3.9f-.5f*kid,cream,brown,mix(rgb(0xf6e6cc),cream,.6f*kid),mix(.72f,1,rand1(who+9)),.045f*(1-kid),who},mix(pale,fringe,.5f));
 }
 // ---- Its face: two long feelers with eyes, two short ones that touch the
 // ground, and a small mouth.
 const float out=1-.93f*in,big=1+.20f*kid;
 for(int j=-1;j<=1;j+=2){
  // Each eye draws in on its own now and then.
  const float shut=mx(shy,live*sm(.86f,.99f,sin1(T*(j>0?.41f:.53f)+own*(j>0?1:3))));
  const float len=.285f*out*(1-.82f*shut)*(1+.05f*pull),sway=live*(.10f*sin1(T*.9f+own+j)+.08f*m.wave(1,.15f*j)),t=j*(.46f+.10f*sin1(T*.63f+own*2+j)*live)+yaw*.5f;
  const V foot=place(.545f,j*.050f,mix(.185f,.160f,in)),rise=axisX*(len*(.26f+sway-.10f*eat))+axisY*(len*.45f*t)+axisZ*(len*.92f),bend=axisX*(len*.16f)+axisY*(len*.55f*t)-axisZ*(len*.06f);
  gardenSnailStalk(b,foot,rise,bend,.0265f*(1+.25f*shut)*(1-.3f*in),1.05f*big,(b.far?.020f:.0235f)*big*(1-.92f*in),norm(axisX*.72f+axisY*(.60f*j+.5f*yaw)+axisZ*.22f),mix(deep,pale,.45f),mix(deep,pale,.65f));
  if(b.far||crowdLOD)continue;
  const float tap=live*mx(0,sin1(T*(1.9f+2.2f*go)+j*1.6f+own)),l=.105f*out*(1-.35f*shy);
  gardenSnailStalk(b,place(.605f,j*.046f,.105f),axisX*(l*.75f)+axisY*(l*.40f*j)+axisZ*(l*(.10f+.25f*tap+.5f*peer)),axisX*(l*.12f)-axisZ*(l*(.80f-.45f*tap-.4f*eat)),.0165f*(1-.3f*in),.95f,0,axisX,mix(deep,pale,.6f),pale);
 }
 if(b.near){
  const V p=place(.638f,0,.094f);const float w=.020f*(1-.6f*in),h=.0055f+.011f*eat*(.5f+.5f*sin1(T*3.6f+own+1));
  oval(p,{.010f,w,h},rgb(0x4a2b24),7);
  // The leaf it rasps at.
  const float big1=k*mx(.001f,encounter::drinking?0:sm(.15f,.8f,eat));const V c=pos(.76f,.02f,.012f),f=axisX*(big1/k),s=axisY*(big1/k),u=axisZ*(big1/k);
  static constexpr float half[]={.018f,.055f,.100f,.115f,.080f,.004f};Corner old[3],now[3];
  for(int i=0;i<6;i++){
   const float x=-.14f+.075f*i;
   for(int g=0;g<3;g++)now[g]=bead(c+f*x+s*((g-1)*half[i]*(1+.08f*(i&1)))+u*(g==1?.004f:.25f*half[i]+.010f*(i&1)),sheen(norm(axisZ*2.f+axisY*float(1-g)),g==1?rgb(0xa9c46a):rgb(i&1?0x5f9a37:0x6ea840)));
   if(i)for(int g=0;g<2;g++){soft(old[g],now[g],now[g+1]);soft(old[g],now[g+1],old[g+1]);}
   for(int g=0;g<3;g++)old[g]=now[g];
  }
 }
 bonds::band(place(.30f,0,.095f),place(.42f,0,.095f),.112f*k,k,.5f);
}
}
