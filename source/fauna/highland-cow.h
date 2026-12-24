#pragma once
// Highland cattle. A deep level body on short legs under a long wavy ginger
// coat, a fringe over the eyes and wide horns.
namespace beasts {
// One wavy strand along points p with outward directions n: a flat ribbon with
// a raised middle that ends in a point. It takes steps*12-6 corners.
ONE_COPY void highlandLock(const V *p,const V *n,int steps,float w,V col){
 const float k=root(dot(axisZ,axisZ));Corner old[3]={};
 for(int i=0;i<=steps;i++){
  const float u=float(i)/steps;
  const V d=norm(p[int(mn(steps,i+1))]-p[int(mx(0,i-1))]),out=norm(n[i]-d*dot(n[i],d)),side=cross(d,out);
  // Shaded at the root, where the strand above lies over it, bleached at the tip.
  const V c=col*(steps>2?.84f+.30f*u:.95f+.13f*u);
  if(i==steps){
   const Corner t=bead(p[i],sheen(out,c),out);
   soft(old[0],t,old[1]);soft(old[1],t,old[2]);break;
  }
  const float r=w*k*(.80f+.55f*u-1.10f*u*u);Corner now[3];
  for(int e=0;e<3;e++){
   const V l=norm(out+side*(.55f*(1-e)));
   now[e]=bead(p[i]+side*(r*(1-e))+out*(e==1?r*.34f:-r*.10f),sheen(l,e==1?c*1.05f:c*.93f),l);
  }
  if(i)for(int e=0;e<2;e++){soft(old[e],now[e],old[e+1]);soft(old[e+1],now[e],now[e+1]);}
  for(int e=0;e<3;e++)old[e]=now[e];
 }
}
// The long coat on the skin that was drawn last. A strand starts at u along
// the skin and angle a around it (0 is the side, a quarter turn the back),
// follows the skin down to its widest place and hangs free from there. end is
// 1 for hair on the chest and -1 on the rump, which face ahead and behind.
ONE_COPY void highlandHang(const Beast &b,float u,float a,int j,float len,float w,int steps,float seed,Dye paint,float end=0){
 const int N=sleeve.n-1,S=sleeve.sides;const float k=b.k,f=mn(N-.01f,mx(0,u*N));const int r=int(f);
 auto skin=[&](float t){
  float s=(j>0?t:PI-t)/TAU*S;s-=S*fl(s/S);const int i=int(mn(S-1,s));
  return mix(mix(sleeve.p[r][i],sleeve.p[r][i+1],s-i),mix(sleeve.p[r+1][i],sleeve.p[r+1][i+1],s-i),f-r);
 };
 const V c=mix(skin(0),skin(PI),.5f),y=norm(axisY)*float(j),x=norm(axisX),z=norm(axisZ);
 V p[6],n[6],at=skin(a);float t=a;const float step=len*k/steps;
 const float s=(j>0?a:PI-a)/TAU*S;const int i0=int(s-S*fl(s/S)+.5f);
 const V col=paint(sleeve.at[r][i0])*(.90f+.20f*rand1(U(seed*97+3)));
 for(int i=0;i<=steps;i++){
  const float v=float(i)/steps;
  V o=at-c;o=norm(o-x*(dot(o,x)*.8f));o=norm(o+(y*.8f+z*.25f)*sm(.30f,0,t));
  if(end)o=norm(x*(end*.9f)+y*.45f);
  // It waves along its length, swings with the steps and stirs a little.
  const float bow=.016f*sin1(4.2f*v+seed*2.4f)*mn(1,v*3),swing=v*v*len*(.16f*b.move.wave(1,-.15f*v+u*.3f)+.035f*sin1(T*1.1f+seed));
  V q=at+o*(k*(i?.022f+.010f*v:.002f))+x*(k*(bow-v*v*len*(.10f*b.move.go+.35f*b.move.gallop)))+y*(k*swing);
  if(end<0)q=q+o*(k*0.045f*sin1(PI*mn(1,1.3f*v)));
  // On the ground the ends spread outward.
  const float low=.012f-dot(q-origin,axisZ)/dot(axisZ,axisZ);
  if(low>0&&!foldBody)q=q+axisZ*low+y*(k*low*.7f);
  p[i]=q;n[i]=o;
  if(t>0&&end>=0){
   // What is left of a step past the widest place hangs straight down.
   const V e=skin(t)-c;const float turn=step/mx(.02f*k,root(dot(e,e))),was=t;
   t-=turn;at=skin(mx(t,0))-z*(step*mx(0,1-was/turn));
  }
  else at=at-z*step-y*(step*(end<0?.35f:.10f*v));
 }
 highlandLock(p,n,steps,w,col);
}
void draw116(const Call &a){
 const bool calf=a.self.young(),bull=a.self.male()&&!calf;
 Station body[]={
  // x, z, half width, up, down
  {-.66f,.73f,.070f,.120f,.170f},{-.60f,.71f,.150f,.225f,.245f},{-.44f,.69f,.200f,.282f,.285f},{-.15f,.67f,.238f,.298f,.315f},
  {.12f,.67f,.242f,.300f,.325f},{.33f,.68f,.218f,.302f,.325f},{.47f,.70f,.178f,.285f,.300f},
  // neck
  {.61f,.775f,.145f,.215f,.255f},{.73f,.84f,.118f,.165f,.190f}};
 for(int i=0;i<9;i++){
  Station &s=body[i];
  if(calf){s.w*=.86f;s.down*=.84f;if(i>6)s.z+=.02f;}
  // A bull is heavier in front, with a crest on the neck.
  else if(bull){const float f=sm(.0f,.5f,s.x);s.w*=1+.12f*f;s.up*=1+(i>6?.16f:.05f*f);}
 }
 const Plan plan={body,7,9,
  // joint x, y, z, three bones, lean, half widths, depth
  {-.42f,.100f,.66f,.25f,.26f,.215f,.15f,{.112f,.074f,.048f,.037f,.044f},1.6f},
  {.31f,.112f,.62f,.22f,.235f,.215f,.0f,{.108f,.076f,.050f,.038f,.046f},1.45f},
  Way::Hoof,.22f,calf?.42f:.52f,calf?.36f:.43f,1.25f};
 Beast b=begin(116,plan,a.self,a.x,a.y,a.z,a.k,a.phase,a.d,a.id);
 const bool close=b.close,near=b.near;b.legSides=close?7:b.legSides;
 // The coat hides the trunk and the tops of the legs, so they can be simpler.
 b.close=false;
 const V red=calf?rgb(0xc8874e):bull?rgb(0xa9582a):rgb(0xb9682f),dark=red*V{.68f,.62f,.60f},gold=calf?rgb(0xdfae78):rgb(0xd39250),
  skin=calf?rgb(0xc99a8a):rgb(0xb98570),hoofs=rgb(0x3a2c27);
 auto coat=[&](const Spot &s){
  V c=mix(red,gold,.55f*edge(.35f,1.f,s.top));
  c=mix(c,dark,.45f*edge(-.3f,-.95f,s.top));
  return c*(.90f+.20f*blot(s.x,s.y*.5f,s.z*.4f,.06f));
 };
 hide(b,a.x,a.y,a.heading,a.id,coat);
 {
  // Rows of strands from the upper flank to the belly, the lowest free below it.
  const int rows=crowdLOD>1?1:b.far||crowdLOD?2:4,cols=close?13:near?11:crowdLOD>1?6:b.far||crowdLOD?7:10,steps=near?3:2;
  const float wide=.62f/cols,size=calf?.74f:1;
  for(int j=-1;j<=1;j+=2)for(int i=0;i<rows;i++)for(int e=0;e<cols;e++){
   const float seed=e*1.7f+i*5.3f+(j>0?31:0),u=(e+.25f+.5f*(i&1)+.3f*(rand1(U(seed*31+9))-.5f))/cols*.95f+.01f;
   const int row=rows>1?rows-1-i:1; // 0 is the skirt.
   const float len=(rows==1?.42f:row==3?.27f:row?.33f:.25f)*(.80f+.40f*rand1(U(seed*53+1)))*size*(u>.80f?.85f:1);
   highlandHang(b,u,-.55f+.60f*row+(row?.34f*(rand1(U(seed*71+5))-.5f):0),j,len,wide*(b.far?1.25f:.95f),row==3?2:steps,seed,coat);
  }
  // Under the throat and between the forelegs.
  if(near)for(int j=-1;j<=1;j+=2){
   for(int e=0;e<6;e++)highlandHang(b,.79f+.030f*e,e&1?-1.40f:-.90f,j,(.21f-.012f*e)*size,.044f,3,e*2.9f+77+j,coat,1);
   for(int e=0;e<4;e++)highlandHang(b,.030f-.006f*e,1.40f-.45f*e,j,.30f*size,.046f,3,e*3.1f+55+j,coat,-1);
   // A mane that parts along the crest.
   for(int e=0;e<4;e++)highlandHang(b,.79f+.055f*e,1.42f,j,.17f*size,.044f,2,e*2.3f+91+j,coat);
  }
 }
 legs(b,coat,[&](const Spot &s,int,int){
  return mix(red,dark,edge(.30f,.62f,s.u)*.55f)*(.92f+.16f*blot(s.x,s.y,s.z,.05f));
 },[&](int i,int j,const Leg &l){
  // Long hair falls from hock and knee over the shin.
  if(near){
   const int n=close?5:4;
   for(int e=0;e<n;e++){
    const float t=TAU*(e+.5f*(j>0))/n;const int S=sleeve.sides,q=int(t/TAU*S)%S;
    const int r=int(1+(e&1));const V o=norm(sleeve.p[r][q]-sleeve.p[r][(q+S/2)%S]);
    const V c=sleeve.p[r][q],g=norm(sleeve.p[sleeve.n-1][q]-c);
    const float len=(.125f+.03f*(e&1))*b.k*(calf?.6f:1);
    const V p[]={c-o*(.006f*b.k),c+g*(len*.5f)+o*(.020f*b.k),c+g*len+o*(.016f*b.k)},m[]={o,o,o};
    highlandLock(p,m,2,.034f,mix(red,dark,.35f)*(.92f+.14f*(e&1)));
   }
  }
  hoof(b,l,true,hoofs,dark);(void)i;
 });
 Tail t={.60f,-1.15f,-.35f,.034f,.018f,.7f,.16f,1.6f};
 const V end=tail(b,t,[&](const Spot &){return red;});
 if(!b.far){
  const V d=axisZ*-1.f-axisX*(.2f+.8f*b.move.gallop);
  for(int i=-1;i<=1;i++)lock(end+axisZ*.05f,d+axisY*(.16f*i),d,.20f-.03f*ab(float(i)),.036f,i?red:mix(red,gold,.4f),near?3:2);
 }
 {
  b.close=close;Head head(b);
  // A short broad skull with a wide wet muzzle.
  Station skull[]={{-.11f,.0f,.085f,.095f,.100f},{-.03f,.020f,.130f,.135f,.135f},{.07f,.020f,.142f,.130f,.150f},{.17f,.0f,.118f,.096f,.135f},{.25f,-.010f,.098f,.074f,.112f},{.33f,-.014f,.097f,.070f,.096f},{.395f,-.018f,.094f,.066f,.080f},{.43f,-.020f,.070f,.048f,.056f}};
  if(calf)for(Station &s:skull){if(s.x>.17f)s.x=.17f+(s.x-.17f)*.66f;s.down*=.90f;s.up*=mix(1.06f,1,sm(.1f,.2f,s.x));}
  else if(bull)for(Station &s:skull)s.w*=1.07f;
  const float lip=skull[7].x;
  shell(b,skull,8,[&](const Spot &s){
   const V c=mix(red,gold,.35f*edge(.1f,.9f,s.top))*(.90f+.18f*blot(s.x,s.y,s.z,.05f));
   return mix(mix(c,gold,.5f*edge(lip-.17f,lip-.10f,s.x)),skin,edge(lip-.10f,lip-.05f,s.x));
  },13,13);
  const float h=b.headAngle;const V down=axisX*sin1(h)-axisZ*cos1(h),ahead=axisX*cos1(h)+axisZ*sin1(h);
  {
   // The lids lie nearly level although the head hangs.
   const V o=origin,X=axisX,Z=axisZ;const float c=cos1(.38f),n=sin1(.38f);
   origin=pos(.182f,0,.042f);axisX=X*c+Z*n;axisZ=Z*c-X*n;
   almond(b,{0,(calf?.090f:.092f)*(bull?1.07f:1),0},calf?.036f:.034f,rgb(0x5a331c),dark,.42f,.62f,.06f);
   origin=o;axisX=X;axisZ=Z;
  }
  oval(pos(lip-.012f,0,-.006f),{.032f,.074f,.046f},skin*.90f,close?9:6);
  if(near)for(int j=-1;j<=1;j+=2)oval(pos(lip+.002f,j*.046f,-.004f),{.014f,.017f,.013f},skin*.26f,6);
  const V corner={lip-.07f,.086f,-.060f};
  line(b,{lip-.020f,.073f,-.060f},corner,.006f,dark*.6f);line(b,corner,{lip-.13f,.090f,-.057f},.006f,dark*.6f);
  ear(b,{-.005f,.118f,.045f},{-.060f,calf?.285f:.310f,-.035f},.058f,red,mix(skin,gold,.5f),0,.35f,.5f);
  // A strand in the head's own axes, through four places.
  auto strand=[&](V p0,V p1,V p2,V p3,V out,float w,V col){
   const V p[]={pos(p0.x,p0.y,p0.z),pos(p1.x,p1.y,p1.z),pos(p2.x,p2.y,p2.z),pos(p3.x,p3.y,p3.z)},o=axisX*out.x+axisY*out.y+axisZ*out.z,n[]={o,o,o,o};
   highlandLock(p,n,3,w,col);
  };
  // The fringe falls from the poll over the brow, shorter in front of the eyes.
  const int n=close?17:near?9:b.far?3:5;const float sway=.006f*sin1(T*1.3f+TAU*b.idle.seed)+.016f*b.move.wave(2,.2f);
  for(int i=0;i<n;i++){
   const float s=(float(i)/(n-1)-.5f)*2,q=ab(s),l=i&1,v=rand1(U(i*7+3)),d=calf?.72f:1,wave=.010f*sin1(i*2.1f),y=(s>0?.155f:-.155f)*sm(-.02f,.78f,q);
   const float reach=mix(.325f,.170f,sm(.20f,.75f,q))+.05f*(v-.5f),z=mix(.085f,-.080f,sm(.35f,1,q));
   strand({-.055f,s*.085f,.150f-.045f*q*q},{.045f,s*.135f+wave,.178f-.075f*q*q+.012f*l},{mix(.045f,reach,.62f*d),y*1.05f-wave,mix(.160f,.035f,q*q)+.010f*l},{mix(.045f,reach,d),y+sway+wave,z-.028f*l*sm(.2f,.5f,q)+.03f*(1-d)},
    norm(V{.45f,s*1.1f,.9f-.5f*q}),n>9?.034f:n>5?.046f:n>3?.062f:.085f,mix(red,gold,.35f+.35f*v));
  }
  if(near)for(int j=-1;j<=1;j+=2){
   // Hair hangs from the ear and from the cheek.
   for(int i=0;i<(close?5:3);i++){
    const float u=close?.18f+.18f*i:.25f+.28f*i,len=(calf?.075f:.125f)*(.65f+.7f*rand1(U(i*5+j+4)));
    const V r=pos(-.005f-.055f*u,j*(.118f+.185f*u),.045f-.080f*u),o=norm(ahead+axisY*(.3f*j)),p[]={r+o*(.012f*b.k),r+o*(.030f*b.k)+down*(len*.55f*b.k),r+o*(.012f*b.k)+down*(len*b.k)+axisY*(j*(.035f+sway))},m[]={o,o,o};
    highlandLock(p,m,2,.034f,mix(red,gold,.25f+.1f*(i&1)));
   }
   for(int i=0;i<4;i++){
    const float x=.0f+.055f*i,len=(calf?.05f:.10f)*(1-.12f*i);
    const V r=pos(x,j*(.128f-.012f*i),-.045f),o=norm(axisY)*float(j),p[]={r,r+down*(len*.55f*b.k)+o*(.012f*b.k),r+down*(len*b.k)},m[]={o,o,o};
    highlandLock(p,m,2,.036f,red*(.88f+.06f*(i&1)));
   }
  }
  if(a.self.horn>0){
   // The cow's horns sweep out and turn up, the bull's are thicker and level.
   const float len=mn(.60f,a.self.horn/mx(.05f,a.k)),r=(bull?.043f:.031f)*mn(1,.45f+len);const int n=close?9:near?7:4;
   for(int j=-1;j<=1;j+=2){
    V p[9];float w[9];p[0]=pos(-.030f,j*.085f,.105f);w[0]=r;
    for(int i=1;i<n;i++){
     const float v=(i-.5f)/(n-1),q=bull?-.22f+.75f*v*v:-.08f+1.45f*v*v,f=bull?.55f*sin1(PI*v*.8f):.30f*sin1(PI*v);
     p[i]=p[i-1]+norm(axisY*(j*cos1(q))-down*sin1(q)+ahead*f)*(b.k*len/(n-1));w[i]=r*(1-.92f*sq(float(i)/(n-1)));
    }
    hose(p,w,n,[&](const Spot &s){return mix(rgb(0xd8c7a4),rgb(0x40342d),edge(.62f,.97f,s.u));},close?7:near?6:4);
   }
  }
 }
 sexed(b,-.46f,.40f,.6f,red);
}
}
