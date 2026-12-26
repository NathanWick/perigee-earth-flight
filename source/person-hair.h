// Hair, beards and hats. A thin shell grown from the scalp carries the color,
// and combed locks over it give each cut its outline. Angles on the head:
// a=0 is ahead and positive to the right, e=0 is level and 1.57 the crown.
float hairVolume(const Look &l){
 using namespace people;
 if(l.hat==Helmet||l.hat==Hood||l.hat==Knit||l.hat==Cap||l.hat==Brim||l.hat==Dome)return .0045f;
 switch(l.cut){case Cropped:return .0045f;case Curls:return .016f;case Bob:return .013f;case Swept:return .011f;case Beehive:return .012f;case Bun:case Ponytail:case Braids:return .0085f;}
 return .010f;
}
void hair(const Wear &w,int level,bool capped){
 using namespace people;
 const Look &l=w.look;const V base=rgb(l.hair),light=rgb(l.streak);
 auto dye=[&](int i,float k){const float s=.5f+.5f*sin1(i*2.4f+1);return mix(base,light,k*(.25f+.75f*s));};
 const float line=1.02f;  // where the forehead ends
 // Hair combed over the head from a parting, shared by the longer cuts.
 auto sweepBack=[&](V tie){
  for(int i=0;i<11&&!capped;i++){
   const float a=(i-5)*.30f,e=line-.30f*sq(a)*.55f;
   comb({a,e,-.001f},{a*1.25f,1.45f-.12f*ab(a),.007f},{PI-a*.12f*0+tie.x*0+(a>0?-.25f:.25f)*0,tie.z,.004f},.0165f,dye(i,.45f),dye(i+3,.25f),level,.5f,.26f);
  }
 };
 switch(l.cut){
 case Cropped:break;
 case Short:
  if(capped)break;
  for(int i=0;i<9;i++){ // a side parting, brushed across the forehead
   const float a=.62f-.17f*i;
   comb({.55f-.06f*i,1.22f,.004f},{a-.10f,1.24f-.02f*i,.017f},{a-.34f,line-.06f-.012f*i*(i>5),.004f},.0165f,dye(i,.35f),dye(i,.7f),level,.18f,.42f);
  }
  for(int i=0;i<7;i++)comb({.62f,1.28f-.02f*i,.004f},{.95f+.18f*i,1.10f-.02f*i,.010f},{1.05f+.30f*i,.62f-.07f*i,.001f},.0165f,dye(i+2,.3f),dye(i+4,.4f),level,.2f,.30f);
  for(int i=0;i<8;i++)comb({.2f-.4f*i,1.45f,.008f},{-1.1f-.24f*i,1.12f,.010f},{-1.15f-.30f*i,.60f-.07f*i,.001f},.0170f,dye(i+5,.3f),dye(i+1,.4f),level,.2f,.30f);
  break;
 case Swept:
  if(capped)break;
  for(int i=0;i<9;i++){ // lifted off the forehead and laid back
   const float a=(i-4)*.17f;
   comb({a*1.05f,line-.02f-.3f*sq(a),.001f},{a*1.1f+.05f,line+.16f,.036f-.018f*ab(a)},{a*1.7f+.25f,1.42f,.010f},.0180f,dye(i,.3f),dye(i,.95f),level,.35f,.46f);
  }
  for(int i=0;i<7;i++)for(int k=-1;k<=1;k+=2)
   comb({k*(.72f+.16f*i),.98f-.03f*i,.001f},{k*(1.0f+.20f*i),.90f,.012f},{k*(1.5f+.24f*i),.50f-.04f*i,.001f},.0155f,dye(i+k,.3f),dye(i+2,.5f),level,.2f,.30f);
  for(int i=0;i<7;i++)comb({PI+(i-3)*.12f,1.35f,.008f},{PI+(i-3)*.24f,.80f,.012f},{PI+(i-3)*.22f,-.08f,.001f},.0165f,dye(i,.3f),dye(i+1,.4f),level,.2f,.3f);
  break;
 case Jagged:
  if(capped)break;
  for(int i=0;i<8;i++){
   const float a=.55f-.17f*i;
   comb({.35f,1.35f,.012f},{a-.05f,1.18f,.030f},{a-.20f,.84f-.10f*(i&1),.012f},.0185f,dye(i,.25f),dye(i,.95f),level,.05f,.40f);
  }
  for(int i=0;i<10;i++){const float a=1.0f+.47f*i;
   comb({a*.8f,1.35f,.012f},{a,.85f,.022f},{a+.12f,.16f-.18f*(i&1)*(i>1&&i<8),.018f},.0200f,dye(i+3,.25f),dye(i,.8f),level,.04f,.36f);}
  break;
 case Spikes:
  if(capped)break;
  for(int i=0;i<22;i++){
   const float e=i<9?.98f:i<17?1.20f:1.48f,a=i<9?(i-4)*.42f:i<17?(i-13)*.80f:(i-19)*1.25f;
   const V d=toward(a,e),lean=norm(d+V{0,-.16f,.25f});const V o=scalp(d,-.004f)+shift;const float h=.042f+.012f*sin1(i*2.1f);
   const V p[]={o,o+d*(h*.45f),o+lean*h};const V out[]={{0,1,0},{0,1,0},{0,1,0}};const float r[]={.0165f,.0115f,.0008f};
   if(level)lock(p,out,r,r,3,dye(i,.2f),dye(i,1.f),level>1?6:4,Head);
  }
  break;
 case Curls:
  {
   const int n=level>1?74:level?34:14;const float size=level>1?.0178f:level?.026f:.038f;
   for(int i=0;i<n;i++){ // an even scatter over the scalp
    const float z=1-1.12f*(i+.5f)/n,r=root(mx(0,1-z*z)),a=2.39996f*i;const V d={r*sin1(a),r*cos1(a),z};
    if(z<.86f-.52f*sm(.45f,-.10f,d.y))continue;    // above the forehead and the ears
    if(capped&&z>.40f)continue;
    const float q=size*(1+.18f*sin1(i*1.7f));
    ball(scalp(d,capped?.001f:.005f)+shift,{q,q,q*.94f},dye(i,.55f)*(.94f+.08f*sin1(i*3.1f)),level>1?7:level?5:4,Head);
   }
   for(int i=0;i<7&&level&&!capped;i++){const float a=(i-3)*.24f,q=.0165f*(1+.15f*sin1(i*2.3f));ball(scalp(toward(a,1.0f-.05f*(i&1)-.25f*sq(a)),.004f)+shift,{q,q,q},dye(i+4,.6f),level>1?7:5,Head);}
  }
  break;
 case Bob:
  for(int i=0;i<13;i++){ // a curtain round the sides and back, with a fringe in front
   const float a=1.18f+(TAU-2.36f)*i/12;const V d=toward(a,.30f);
   const V o=scalp(toward(a,capped?.45f:.95f),.002f),m=scalp(d,.012f),n={m.x*1.10f,m.y*1.04f-.004f,-.050f},e={m.x*.93f,m.y*.98f,-.112f+.012f*cos1(a)};
   hang(o,m,n,e,.0205f,.42f,dye(i,.35f),dye(i+1,.6f),level,.55f);
  }
  for(int i=0;i<8&&!capped;i++){const float a=.62f-.175f*i;
   comb({.40f-.05f*i,1.38f,.006f},{a*.95f-.02f,1.22f,.016f},{a-.10f,.70f-.10f*ab(a),.006f},.0165f,dye(i+2,.35f),dye(i,.6f),level,.45f,.34f);}
  for(int i=0;i<6&&!capped;i++)for(int k=-1;k<=1;k+=2)
   comb({.35f+.5f*(k<0),1.42f,.006f},{k*(.95f+.36f*i),1.10f,.012f},{k*(1.15f+.38f*i),.32f,.010f},.0200f,dye(i,.3f),dye(i+k,.5f),level,.6f,.30f);
  break;
 case Ponytail:{
  sweepBack({0,0,.62f});
  const V tie={0,-.112f,.070f};
  const V ring[]={tie+V{0,.012f,-.004f}+shift,tie+V{0,-.010f,.004f}+shift};const float r[]={.0165f,.0165f};
  tube(ring,r,2,rgb(l.trim),level>1?9:5,Head);
  for(int i=0;i<(level?5:1);i++){const float s=(i-2)*(level>0);
   hang(tie+V{.004f*s,0,0},tie+V{.012f*s,-.075f,.022f},tie+V{.012f*s,-.090f-.006f*ab(s),-.080f},tie+V{.006f*s,-.050f-.010f*(i&1),-.190f-.016f*(i&1)},level?.0165f:.030f,.62f,dye(i,.3f),dye(i,.9f),level,.12f,Neck);}
  for(int k=-1;k<=1&&!capped;k+=2){const V a=scalp(toward(.62f*k,.88f),.002f);hang(a,a+V{.012f*k,.010f,-.020f},a+V{.016f*k,.004f,-.055f},a+V{.008f*k,.002f,-.085f},.0050f,.5f,dye(3,.4f),dye(1,.8f),level,.1f);}
  break;}
 case Bun:{
  sweepBack({0,0,.95f});
  const V c={0,capped?-.105f:-.070f,capped?-.020f:.125f};
  ball(c+shift,{.034f,.034f,.031f},dye(2,.3f),level>1?10:6,Head);
  for(int i=0;i<4&&level;i++){ // wound strands
   V p[9],o[9];float ws[9],ts[9];const int n=level>1?9:5;const float t=i*.8f;const V x={cos1(t),0,sin1(t)},y={-sin1(t)*.5f,.85f,cos1(t)*.5f};
   for(int j=0;j<n;j++){const float g=.35f*i+2.5f*PI*.8f*j/(n-1);o[j]=norm(x*cos1(g)+y*sin1(g));p[j]=c+o[j]*.0325f+shift;ws[j]=.0125f*(1-.6f*sq(2.f*j/(n-1)-1));ts[j]=ws[j]*.5f;}
   lock(p,o,ws,ts,n,dye(i,.4f),dye(i+2,.8f),level>1?6:4,Head);
  }
  for(int k=-1;k<=1&&!capped;k+=2){const V a=scalp(toward(.66f*k,.84f),.002f);hang(a,a+V{.012f*k,.010f,-.020f},a+V{.018f*k,.006f,-.050f},a+V{.010f*k,.006f,-.075f},.0045f,.5f,dye(3,.4f),dye(1,.8f),level,.1f);}
  break;}
 case Braids:
  if(!capped)for(int k=-1;k<=1;k+=2)for(int i=0;i<7;i++){
   const float a=.10f+.34f*i;
   comb({.03f*k,1.02f+.50f*mn(1,.5f*i),.003f},{k*(a+.22f),1.05f-.03f*i,.010f},{k*(1.72f-.02f*i),.05f+.09f*i,.006f},.0165f,dye(i,.35f),dye(i+k,.5f),level,.5f,.28f);
  }
  for(int k=-1;k<=1;k+=2){
   const V a=V{.083f*k,-.020f,-.020f},b={.100f*k,.010f,-.100f},c={.095f*k,.086f,-.150f},d={.092f*k,.100f,-.262f};
   const int n=level>1?9:level?6:3;
   for(int i=0;i<n;i++){
    const float t=(i+.4f)/n,u=1-t;const V p=a*(u*u*u)+b*(3*u*u*t)+c*(3*u*t*t)+d*(t*t*t),q=norm((b-a)*(u*u)+(c-b)*(2*u*t)+(d-c)*(t*t));
    const float r=.0185f*(1-.35f*t);const V x=figure::across(V{1,0,0},q,V{0,1,0});
    const int at=np;ball(p+x*(.0045f*(i&1?1:-1))+shift,{r,r*.85f,r*1.30f*(9.f/n)},dye(i,.6f),level>1?7:5,Head,x,cross(q,x),q);
    for(int g=at;g<np;g++){P[g].bone[1]=Chest;P[g].weight[1]=255*.92f*sm(.15f,.7f,t);P[g].weight[0]=255-P[g].weight[1];}
   }
   const int at=np;const V p[]={d+V{0,0,.010f}+shift,d+V{0,0,-.004f}+shift};const float r[]={.0125f,.0125f};tube(p,r,2,rgb(l.trim),level>1?8:5,Chest);
   hang(d,d+V{0,.004f,-.012f},d+V{0,.002f,-.030f},d+V{0,-.002f,-.048f},.0125f,.8f,dye(1,.5f),dye(2,.9f),level,.1f);
   for(int g=at;g<np;g++){P[g].bone[0]=Head;P[g].bone[1]=Chest;P[g].weight[1]=235;P[g].weight[0]=20;}
  }
  break;
 case Beehive:
  if(capped)break;
  {
   const int n=level>1?9:5,sides=level>1?22:10;Turn q[9];
   for(int j=0;j<n;j++){const float v=j/(n-1.f),r=(.080f+.018f*sin1(v*PI)-.020f*v)*root(mx(0,1-sq(sq(sq(v)))));q[j]={.030f+.300f*v,r*.96f,r*1.08f,-.016f-.010f*v,dye(j,.35f)*(.86f+.16f*v)};}
   turned(shift,{1,0,0},{0,1,0},{0,0,1},q,n,sides,Head);
   for(int k=0;k<3&&level;k++){V p[24],o[24];float ws[24],ts[24];const int m=level>1?18:9; // coiled strands
    for(int j=0;j<m;j++){const float t=j/(m-1.f),g=2.1f*k+t*5.2f,v=.02f+.80f*t,r=(.080f+.018f*sin1(v*PI)-.020f*v)*root(mx(0,1-sq(sq(sq(v)))));
     o[j]=norm(V{sin1(g),cos1(g),.1f});p[j]=V{r*.97f*sin1(g),-.018f+r*1.09f*cos1(g),.034f+.300f*v}+shift;ws[j]=.0145f*(1-.5f*t);ts[j]=.0075f;}
    lock(p,o,ws,ts,m,dye(k,.5f),dye(k+1,.9f),level>1?6:4,Head);}
  }
  sweepBack({0,0,1.25f});
  break;
 }
}
// A full beard's edge and the moustache.
void facial(const Wear &w,int level){
 const Look &l=w.look;if(!l.beard||!level)return;
 const V base=rgb(l.hair),light=rgb(l.streak);const Visage &f=visages[w.face];(void)f;
 auto front=[&](float x,float z,float lift){ // the face straight ahead at this place
  const float y=reach(skull,skulls,V{x,0,z},V{0,1,0},.09f);return V{x,y+lift,z}+shift;
 };
 if(l.beard>1)for(int k=-1;k<=1;k+=2){
  const float x[]={.0015f,.010f,.020f,.0290f,.034f},z[]={-.0510f,-.0520f,-.0560f,-.0635f,-.0720f};
  const float big=l.beard==3?1.25f:1,wide[]={.0052f*big,.0070f*big,.0062f*big,.0042f*big,.0010f};
  V p[5],o[5];float t[5];
  for(int i=0;i<5;i++){p[i]=front(x[i]*k,z[i]-(l.beard==3?.002f*i*(i<4):0),.0026f);o[i]=norm(V{x[i]*k*3,.1f,.02f});t[i]=wide[i]*.75f;}
  lock(p,o,wide,t,5,mix(base,light,.10f),mix(base,light,.40f),level>1?6:4,Head);
 }
 if(l.beard==2)for(int i=0;i<(level>1?9:5);i++){ // locks that break the edge
  const int n=level>1?9:5;const float s=2.f*i/(n-1)-1,x=.050f*s,z=-.086f+.022f*sq(s);
  const V a=front(x*.92f,z,.001f),d=V{x*.10f,.002f,-.032f+.014f*ab(s)};
  const V p[]={a,a+d*.5f+V{0,.007f,0},a+d};const V o[]={{x*6,1,0},{x*6,1,-.2f},{x*6,1,-.4f}};const float r[]={.0115f,.0110f,.0040f},t[]={.0045f,.0060f,.0015f};
  lock(p,o,r,t,3,mix(base,light,.10f),mix(base,light,.55f),level>1?6:4,Head);
 }
}
void hat(const Wear &w,int level){
 using namespace people;
 const Look &l=w.look;if(!l.hat)return;
 const V a=rgb(l.coat),b=rgb(l.lining),t=rgb(l.trim),ink=rgb(0x2a2630);
 const V X={1,0,0},Y={0,1,0},Z={0,0,1};const int n=level>1?22:level?12:7;
 // Hats are drawn for a head one wide, one deep and one high.
 float W=.07f,fore=.09f,back=-.07f;
 for(int i=0;i<skulls;i++)if(const V p=skull[i].a;p.z>.034f){W=mx(W,ab(p.x));fore=mx(fore,p.y);back=mn(back,p.y);}
 W+=.0045f;const float D=(fore-back)*.5f+.0050f,mid=(fore+back)*.5f,H=scalp(Z,0).z+.004f;
 // No forehead or lock of hair comes through what is worn over it.
 auto fit=[&](V p,float lift){
  const V from={0,mid,p.z},d={p.x,p.y-mid,0};const float far=root(dot(d,d));if(far<.03f)return p;
  const V u=d*(1/far);return from+u*mx(far,reach(skull,skulls,from,u,0)+lift);
 };
 auto crown=[&](const Turn *q,int m,V lean={0,0,1}){const int from=np;Turn r[12];for(int i=0;i<m;i++)r[i]={q[i].z*H,q[i].w*W,q[i].d*D,mid+q[i].y*D,q[i].col};turned(shift,X,Y,lean,r,m,n,Head);
  for(int i=from;i<np;i++){const int row=(i-from)/(n+1);P[i].at=fit(P[i].at-shift,.0035f+.03f*mx(0,q[row].w-1))+shift;}};
 if(l.hat==Brim){
  const V felt=b;
  const Turn q[]={{.42f,1.02f,1.02f,0,t*.9f},{.60f,1.01f,1.01f,0,t},{.60f,.99f,.99f,0,felt},{.98f,.93f,.94f,0,felt},{1.20f,.80f,.86f,0,felt},{1.26f,.62f,.70f,0,felt*.97f},{1.20f,.30f,.34f,0,felt*.86f},{1.18f,.01f,.01f,0,felt*.84f}};
  crown(q,8);
  if(room(6*(n+1),4*n))for(int side=0;side<2;side++){ // the brim, seen from above and below
   const int first=np;
   for(int j=0;j<3;j++)for(int i=0;i<=n;i++){
    const float g=TAU*i/n,s=sin1(g),c=cos1(g),o=.5f*j;
    put(V{(W+.058f*o)*s,mid+(D+.062f*o)*c,.42f*H+.020f*sq(s)*o*o*1.4f-.010f*o*c-(side?.004f:0)}+shift,side?V{-.1f*s,0,-1}:norm(V{-.25f*s,0,1}),side?felt*.62f:felt*(j==2?.90f:1.02f),Head);
   }
   for(int j=1;j<3;j++)for(int i=0;i<n;i++){const int p=first+(j-1)*(n+1)+i,q=p+n+1;join(p,q,q+1);join(p,q+1,p+1);}
  }
 }else if(l.hat==Knit){
  const Turn q[]={{.30f,1.03f,1.03f,0,t*.86f},{.34f,1.09f,1.08f,0,t},{.62f,1.10f,1.09f,0,t},{.68f,1.04f,1.03f,0,t*.9f},{.68f,1.01f,1.01f,0,b*.9f},{.96f,.94f,.93f,-.02f,b},{1.20f,.68f,.68f,-.05f,b},{1.32f,.34f,.34f,-.07f,b},{1.35f,.01f,.01f,-.07f,b}};
  crown(q,9);
  ball(V{0,mid-.07f*D,1.45f*H}+shift,{.026f,.026f,.025f},t,level>1?10:5,Head);
  if(level>1)for(int i=0;i<22;i++){ // ribs of the turned cuff
   const float g=TAU*(i+.5f)/22;const V o={sin1(g),cos1(g),0},c=V{1.085f*W*o.x,mid+1.08f*D*o.y,0};
   const V p[]={c+Z*(.34f*H)+shift,c+Z*(.63f*H)+shift},u[]={o,o};const float r[]={.0052f,.0052f},s[]={.0035f,.0035f};lock(p,u,r,s,2,t*1.06f,t*1.06f,4,Head);
  }
 }else if(l.hat==Cap){
  const Turn q[]={{.36f,1.01f,1.01f,0,t},{.46f,1.02f,1.02f,0,t},{.46f,1.01f,1.01f,0,b},{.62f,1.01f,1.01f,0,b},{.82f,.97f,.96f,0,b},{1.06f,.74f,.76f,-.02f,b},{1.19f,.38f,.40f,-.03f,b},{1.22f,.01f,.01f,-.03f,b}};
  crown(q,8);
  const int m=level>1?12:6;
  if(room(6*(m+1),4*m))for(int side=0;side<2;side++){
   const int first=np;
   for(int j=0;j<3;j++)for(int i=0;i<=m;i++){
    const float g=(2.f*i/m-1)*1.02f,o=.5f*j,c=mx(0,cos1(g));
    const V rim=fit({W*sin1(g),mid+D*cos1(g),.42f*H},.002f);
    put(V{rim.x*(1-.05f*o),rim.y+.070f*o*root(c),(.42f-.15f*o*o)*H-.012f*sq(sin1(g))*o-(side?.0035f:0)}+shift,side?V{0,0,-1}:norm(V{.3f*sin1(g),.25f,1}),t*(side?.55f:.98f-.06f*o),Head);
   }
   for(int j=1;j<3;j++)for(int i=0;i<m;i++){const int p=first+(j-1)*(m+1)+i,q=p+m+1;join(p,q,q+1);join(p,q+1,p+1);}
  }
  ball(V{0,mid-.03f*D,1.22f*H}+shift,{.006f,.006f,.004f},t,5,Head);
 }else if(l.hat==Hood){ // drawn up around the face, with a trimmed edge
  const int m=level>1?20:10,rows=level>1?8:4;
  if(room((m+1)*(rows+1)*2,2*m*rows)){
   const int first=np;
   for(int j=0;j<=rows;j++)for(int i=0;i<=m;i++){
    const float g=TAU*i/m,v=j/float(rows),q=PI*(.33f+.67f*v),r=sin1(q);
    const V o={r*sin1(g),cos1(q),r*cos1(g)};
    put(V{(W+.020f)*o.x,mid-.008f+(D+.020f)*o.y,-.012f+(H+.034f)*o.z}+shift,norm(o),v<.13f?t:a*(.90f+.10f*v),Head);
   }
   for(int j=1;j<=rows;j++)for(int i=0;i<m;i++){const int p=first+(j-1)*(m+1)+i,q=p+m+1;join(p,q,q+1);join(p,q+1,p+1);}
  }
  V p[21];float r[21];const int k=level>1?20:10;
  for(int i=0;i<=k;i++){const float g=TAU*i/k,s=sin1(PI*.33f);p[i]=V{(W+.020f)*s*sin1(g),mid-.008f+(D+.020f)*cos1(PI*.33f),-.012f+(H+.034f)*s*cos1(g)}+shift;r[i]=.0095f;}
  tube(p,r,k+1,t,level>1?7:4,Head);
 }else if(l.hat==Goggles||l.hat==Headset){
  if(l.hat==Goggles){
   V p[21],o[21];float ws[21],ts[21];const int k=level>1?20:10;
   for(int i=0;i<=k;i++){const float g=TAU*i/k;o[i]={sin1(g),cos1(g),0};p[i]=scalp(norm(V{sin1(g),cos1(g),.62f+.10f*cos1(g)}),.003f)+shift;ws[i]=.0095f;ts[i]=.0030f;}
   lock(p,o,ws,ts,k+1,ink,ink,level>1?6:4,Head);
   for(int s=-1;s<=1;s+=2){
    const V d=norm(V{.36f*s,1,.74f}),c=scalp(d,-.002f)+shift,z=norm(V{.22f*s,.92f,.36f}),x=figure::across(X,z,Y),y=cross(z,x);
    const Turn q[]={{0,.026f,.024f,0,t*.85f},{.017f,.0275f,.0255f,0,t},{.022f,.0245f,.0225f,0,t*1.1f},{.022f,.0225f,.0205f,0,ink},{.019f,.0215f,.0195f,0,mix(rgb(0x3fb7d6),a,.2f)},{.0215f,.012f,.011f,0,mix(rgb(0x74d4ee),a,.15f)},{.0225f,.0003f,.0003f,0,rgb(0xa8e6f6)}};
    turned(c,x,y,z,q,7,level>1?16:8,Head);
   }
  }else{
   V p[13],o[13];float ws[13],ts[13];const int k=level>1?12:6;
   for(int i=0;i<=k;i++){const float g=PI*(i/float(k))-PI*.5f;o[i]={sin1(g),0,cos1(g)};p[i]=scalp(norm(V{sin1(g),-.05f,cos1(g)+.05f}),.006f)+shift;ws[i]=.0085f;ts[i]=.0040f;}
   lock(p,o,ws,ts,k+1,ink,ink,level>1?6:4,Head);
   for(int s=-1;s<=1;s+=2){
    const V c=V{(W-.008f)*s,-.006f,-.012f}+shift;
    const Turn q[]={{0,.026f,.031f,0,ink*1.3f},{.013f,.0275f,.0325f,0,ink*1.3f},{.013f,.025f,.030f,0,t},{.021f,.022f,.027f,0,t},{.024f,.015f,.018f,0,t*.92f},{.024f,.0003f,.0003f,0,t*.86f}};
    turned(c,Y,Z,X*float(s),q,6,level>1?16:8,Head);
   }
   const V m[]={V{W+.006f,.008f,-.026f}+shift,V{W+.002f,.050f,-.062f}+shift,V{.052f,.090f,-.074f}+shift,V{.040f,.102f,-.074f}+shift};const float r[]={.0032f,.0030f,.0030f,.0055f};
   tube(m,r,4,ink*1.2f,level>1?6:4,Head);
  }
 }else if(l.hat==Dome){ // a closed helmet: a shell, a mirrored visor and the ring it locks to
  const V c=V{0,mid+.004f,.018f}+shift,shell=rgb(l.hair),size={W+.056f,D+.046f,H+.036f};
  const int cols=level>1?26:level?14:8,rows=level>1?16:level?9:6;
  if(room((cols+1)*(rows+1),2*cols*rows)){
   const int first=np;
   for(int j=0;j<=rows;j++)for(int i=0;i<=cols;i++){
    const float g=TAU*i/cols-PI,e=PI*(j/float(rows)-.5f);const V o={sin1(g)*cos1(e),cos1(g)*cos1(e),sin1(e)};
    // The visor lies a little proud of the shell, with a rim around it.
    const float in=mx(ab(g)/1.18f,ab(e-.02f)/.74f),glass=1-sm(.90f,.97f,in),rim=sm(.86f,.96f,in)*(1-sm(1.0f,1.12f,in));
    const V d={o.x*size.x,o.y*size.y,o.z*size.z};
    const V gold=mix(rgb(l.trim),rgb(0x2a1a08),.72f*sm(.55f,-.5f,o.z))+rgb(0xfff0c0)*(.55f*sm(.93f,.99f,o.x*-.42f+o.y*.72f+o.z*.55f));
    put(c+d*(1+.035f*glass+.055f*rim),norm(V{o.x/size.x,o.y/size.y,o.z/size.z}),mix(mix(shell,shell*.72f,rim),gold,glass),Head);
   }
   for(int j=1;j<=rows;j++)for(int i=0;i<cols;i++){const int p=first+(j-1)*(cols+1)+i,q=p+cols+1;join(p,q,q+1);join(p,q+1,p+1);}
  }
  const Turn q[]={{-.030f,.112f,.112f,0,shell*.8f},{-.030f,.122f,.122f,0,b},{.004f,.122f,.122f,0,b},{.004f,.108f,.108f,0,b*.8f}};
  turned(c+Z*(-H-.026f),X,Y,Z,q,4,n,Head);
 }else if(l.hat==Helmet){
  const Turn q[]={{.14f,1.13f,1.13f,0,t*.9f},{.27f,1.14f,1.14f,0,t},{.40f,1.13f,1.13f,0,t},{.40f,1.09f,1.09f,0,a},{.75f,1.00f,1.00f,0,a},{1.08f,.74f,.76f,0,a},{1.24f,.36f,.38f,0,a},{1.27f,.01f,.01f,0,a}};
  crown(q,8);
  for(int s=-1;s<=1;s+=2){ // cheek plates
   const V p[]={V{1.08f*W*s,.018f,.020f}+shift,V{1.10f*W*s,.030f,-.030f}+shift,V{.98f*W*s,.052f,-.074f}+shift},o[]={{float(s),.2f,0},{float(s),.2f,0},{float(s),.4f,-.1f}};
   const float ws[]={.026f,.023f,.009f},ts[]={.006f,.006f,.004f};lock(p,o,ws,ts,3,a,a*.95f,level>1?8:4,Head);
  }
  const V p[]={V{0,mid+1.13f*D,.26f*H}+shift,V{0,mid+1.13f*D,-.10f*H}+shift,V{0,mid+1.12f*D,-.30f*H}+shift},o[]={Y,Y,Y};const float ws[]={.013f,.008f,.006f},ts[]={.006f,.005f,.004f};
  lock(p,o,ws,ts,3,t,t,level>1?6:4,Head);
  V c[8],u[8];float cw[8],ct[8];
  for(int i=0;i<8;i++){const float g=-.05f+.40f*i;u[i]={0,cos1(g),sin1(g)};c[i]=V{0,mid+1.18f*D*cos1(g),.08f*H+1.32f*H*sin1(g)}+shift;const float v=i/7.f;cw[i]=.0085f;ct[i]=.004f+.030f*sin1(PI*mn(1,.12f+.85f*v));}
  lock(c,u,cw,ct,8,b,mix(b,rgb(0xffffff),.2f),level>1?8:4,Head);
 }
}
