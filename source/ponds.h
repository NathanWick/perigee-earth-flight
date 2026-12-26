// Small natural ponds in gentle country. Each square of the globe offers one
// place, worked out from its own numbers and the land that is there, so a pond
// needs no list and no save. A world says whether it has them (pondsOn), and
// may name squares that stay as they were (pondSkip), where somebody had
// already built. A pond is an ordinary closed lake to everything else: height
// comes from grade, water from bank, and digging spends its water once.
namespace ponds {
constexpr int step=224,none=1<<30;
constexpr float margin=110; // No pond reaches farther from its middle.
// Real ponds are what water makes of a hollow: a round kettle, a bent arm that
// a river left behind, a marsh with coves and islets, a string of potholes.
// So a pond is a few basins, joined or apart, with a shore that wanders.
enum Kind{First,Pool,Mere,Vale,Oxbow,Holes,Marsh,Tarn};
struct Basin{float x,y,r;bool joined;}; // Joined to the one before it.
struct Pond{
 float x,y,z;
 float r;           // All its water lies within 1.25 r of the middle.
 float c,s,span;    // Span: from the shore to where the old ground goes on.
 float reach;       // Nothing changes farther than this from the middle.
 bool wet;int i,j;U stamp;
 int kind,n,islets;
 Basin b[7];Basin isle[2];
 float meld,wave,length; // How basins run together, and how the shore wanders.
 float drop,deep;   // The bed: how fast it falls away, and how far.
 float low,rise;    // The beach: how wide, and how steep behind it.
 float reeds;
};
Pond cache[128][128]; // By address, so a view of 28 km fits without a clash.
bool on,surveying,coarse;
// Corners sixteen metres apart and more would catch a pond by chance and
// spread it over a whole face. The bank mesh draws it there (riverbank.h).
struct Coarse{bool was=coarse;Coarse(bool far){coarse=was||far;}~Coarse(){coarse=was;}};
U salt=1;
int skips[8192][3],nSkips; // A square and how many more on every side of it.
struct Keep{float x,y,r;};
Keep keeps[64];int nKeeps;
// Squares that keep the round pond, or the dry ground, of the first ponds.
int olds[8192][3],nOlds;
void forget(){salt+=64;}
// What the answers were taken from. Rivers move, towns and roads arrive.
U state(){
 return salt+U(watershed::mark())*0x9e3779b1u+U(landform::on)*2+U(commons::ready)*4+U(commons::nSites)*0x10001u+U(metro::ready)*8+U(highways::size)*0x6b43u+U(raceway::enabled)*16+quarter::stamp*0x2c1bu;
}
bool listed(int (*rows)[3],int n,int i,int j){
 for(int k=0;k<n;k++)if(ab(float(rows[k][0]-i))<=rows[k][2]&&ab(float(rows[k][1]-j))<=rows[k][2])return true;
 return false;
}
bool skipped(int i,int j){return listed(skips,nSkips,i,j);}
// Only wild, dry, unshaped land takes a pond. The place is chosen on the land
// of the world's first day, without its small streams, so it never moves when
// the rivers do.
struct FirstDay{
 float today=district::drift;
 FirstDay(){district::drift=0;}
 ~FirstDay(){district::drift=today;}
};
bool open(float x,float y,float &z){
 if(land(x,y)<.97f)return false;
 z=bareRock(x,y,false,district::survey(x,y));
 float ground=highways::size?highways::grade(x,y,z):z;
 ground=commons::grade(x,y,hollows::surface(x,y,raceway::height(x,y,ground),hollows::site(x,y)));
 return ab(ground-z)<.01f;
}
// Clear of every river, wherever its bends may lie in later years.
bool clear(float x,float y,float gap){
 float water=district::survey(x,y).water;
 if(water<gap||watershed::firstDay(x,y)<gap+15)return false;
 if(water<gap+230)for(int k=1;k<7;k++){
  district::drift=float(k);
  water=mn(water,district::survey(x,y).water);
 }
 district::drift=0;
 return water>=gap;
}
// The first ponds: one round pool in each square. Worlds keep them where
// something was built beside one, so nothing here may change.
bool surveyFirst(Pond &p){
 constexpr float margin=62;
 const float X0=p.i*float(step),Y0=p.j*float(step);
 const U id=seed(p.i*7+3,p.j*5-11);
 // Even dry country has its water holes, only farther apart.
 const float wet=district::ready?district::weatherAt(X0+112,Y0+112).wet:.5f;
 if(rand1(id)>mix(.5f,.94f,sm(.06f,.34f,wet)))return false;
 const float size=8+11*sq(rand1(id+5));
 float best=1e8f;
 {
 FirstDay land;
 for(int k=0;k<30;k++){
  const float x=X0+margin+(step-2*margin)*rand1(id+20*k+9),y=Y0+margin+(step-2*margin)*rand1(id+20*k+10);
  if(sq(x)+sq(y)<sq(185)||atoll::near(x,y)||quarter::near(x,y,size))continue;
  // The trailheads of the reserves keep their view.
  auto home=habitat(x,y);
  if(home.kind&&(sq(home.x)+sq(home.y)<sq(120)||stream(home)<size+48))continue;
  float z;if(!open(x,y,z))continue;
  // Water gathers in a dip or on a level, not on top of a rise.
  float around=0,h;bool ok=true;
  for(int a=0;a<4&&ok;a++){ok=open(x+50*cos1(a*TAU*.25f+.4f),y+50*sin1(a*TAU*.25f+.4f),h);around+=.25f*h;}
  if(!ok||around<z-2.5f)continue;
  // A steep place has room for a smaller pool, or for none.
  for(float r=size;r>=6.4f;r*=.7f){
   float lo=z,hi=z;
   for(int a=0;a<8&&ok;a++){
    const float q=a*TAU*.125f,s=r*1.2f+4;
    ok=open(x+s*cos1(q),y+s*sin1(q),h);lo=mn(lo,h);hi=mx(hi,h);
   }
   if(!ok)break;
   const float fall=hi-lo,score=fall/(1+.2f*r)+.12f*mx(0,z-around);
   if(fall>.8f+.32f*r||score>=best)continue;
   if(!clear(x,y,size+55)||district::survey(x,y).road<margin+12||(highways::size&&highways::nearest(x,y).distance<margin+40))break;
   bool kept=hollows::near(x,y)||commons::which(x,y)>=0||raceway::nearby(x,y);
   for(int n=0;n<nKeeps;n++)if(sq(x-keeps[n].x)+sq(y-keeps[n].y)<sq(keeps[n].r+margin))kept=true;
   if(kept)break;
   best=score;
   p.x=x;p.y=y;p.r=r;
   break;
  }
 }
 }
 if(best>=1e8f)return false;
 p.c=cos1(TAU*rand1(id+7));p.s=sin1(TAU*rand1(id+7));p.span=mn(margin-1.25f*p.r,24+p.r);
 // It fills to just under the lowest ground about it, as that lies today.
 p.z=countryRock(p.x,p.y);
 for(int a=0;a<8;a++)p.z=mn(p.z,countryRock(p.x+(p.r*1.2f+4)*cos1(a*TAU*.125f),p.y+(p.r*1.2f+4)*sin1(a*TAU*.125f)));
 p.z-=.28f;
 p.kind=First;p.n=0;p.reach=margin;p.reeds=.5f;
 return true;
}
float shoreline(const Pond &p,float x,float y){
 float d=1e6f;
 for(int k=0;k<p.n;k++){
  const auto &b=p.b[k];float e;
  if(b.joined){
   const auto &a=p.b[k-1];
   const float u=b.x-a.x,v=b.y-a.y,t=sat(((x-a.x)*u+(y-a.y)*v)/mx(.01f,u*u+v*v));
   e=root(sq(x-a.x-u*t)+sq(y-a.y-v*t))-mix(a.r,b.r,t);
  }else{
   if(k+1<p.n&&p.b[k+1].joined)continue;
   e=root(sq(x-b.x)+sq(y-b.y))-b.r;
  }
  const float h=mx(0,p.meld-ab(d-e))/p.meld;
  d=mn(d,e)-.25f*p.meld*h*h;
 }
 // Coves and points, then the ragged edge. They fade out over the land.
 if(d<p.span){
  const float k=1-sm(0,.6f*p.span,d),q=1/p.length,ox=17.3f*(p.i&63)+5,oy=11.9f*(p.j&63)+9;
  d+=k*p.wave*((noise(x*q+ox,y*q+oy)-.5f)*1.5f+(noise(x*q*2.3f+oy,y*q*2.3f+ox)-.5f)*.7f+(noise(x*q*5.1f+ox,y*q*5.1f-oy)-.5f)*.25f);
 }
 for(int k=0;k<p.islets;k++){
  const auto &i=p.isle[k];
  d=mx(d,i.r+.9f*(noise(.31f*x+3,.31f*y+8)-.5f)-root(sq(x-i.x)+sq(y-i.y)));
 }
 return d;
}
// Give a pond its basins, for a size, a kind and the lie of the land: (c,s)
// runs along the contour, where a hollow is longest.
void layOut(Pond &p,int kind,float r,float c,float s,U id){
 auto R=[&](int k){return rand1(id+300+k);};
 p.kind=kind;p.n=0;p.islets=0;p.meld=.8f*r;p.wave=.55f*r;p.length=1.25f*r;
 p.drop=.34f+.2f*R(0);p.deep=1.5f+.09f*r+1.1f*R(1);p.low=3+4*R(2);p.rise=.03f+.05f*R(3);p.reeds=.25f+.6f*R(4);
 auto put=[&](float along,float across,float q,bool joined){p.b[p.n++]={along*c-across*s,along*s+across*c,q,joined&&p.n>0};};
 const float turn=R(5)<.5f?-1.f:1.f;
 if(kind==Pool){ // A small one: a scoop, or an egg.
  put(0,0,r*.86f,false);put(r*(.3f+.8f*R(6))*turn,r*.5f*(R(7)-.5f),r*(.45f+.35f*R(8)),true);p.wave=.42f*r;
 }else if(kind==Mere){ // Two or three hollows that filled up into one.
  put(0,0,r*.72f,false);
  const int n=1+int(2.6f*R(6));
  for(int k=0;k<n;k++){
   const float a=TAU*(k+.7f*R(10+k))/n+R(7)*2,l=r*(.75f+.55f*R(14+k));
   put(l*cos1(a),.72f*l*sin1(a),r*(.3f+.34f*R(18+k)),false);
  }
  p.meld=.95f*r;p.wave=.6f*r;
 }else if(kind==Vale){ // Water held in a valley: broad at one end, a tail at the other.
  float x=0,y=0,a=.5f*(R(6)-.5f);
  put(0,0,r*.66f,false);
  for(int k=1;k<4;k++){a+=.95f*(R(8+k)-.5f);x+=turn*r*.82f*cos1(a);y+=r*.82f*sin1(a);put(x,y,r*(.6f-.13f*k+.12f*R(12+k)),true);}
  if(R(17)<.45f){const float q=turn*r*.75f;p.b[p.n++]={q*c-.95f*r*s,q*s+.95f*r*c,r*.2f,false};} // A side arm.
  p.meld=.7f*r;p.wave=.42f*r;p.length=r;
 }else if(kind==Oxbow){ // The bend a river left behind: even in width, both ends closed.
  const float ring=r*(1.05f+.5f*R(6)),arc=1.6f+1.5f*R(7),w=r*(.24f+.1f*R(8));
  for(int k=0;k<6;k++){const float a=(k-2.f)*arc*.2f;put(ring*sin1(a),turn*ring*(1-cos1(a)),w*(k==0||k==5?.6f:.9f+.25f*R(9+k)),true);}
  p.meld=.5f*w;p.wave=.75f*w;p.length=2.6f*w;p.drop=.55f;p.deep=1.7f+R(1);p.reeds=.7f+.3f*R(4);
 }else if(kind==Holes){ // Potholes: some alone, some that touch in a wet year.
  put(0,0,r*.55f,false);
  const int n=3+int(3.9f*R(6));
  for(int k=0;k<n;k++){
   const float a=TAU*(k+.8f*R(10+k))/n+R(7)*6,l=r*(.95f+1.f*R(20+k));
   put(l*cos1(a),.8f*l*sin1(a),mx(3.2f,r*(.16f+.3f*sq(R(30+k)))),false);
  }
  p.meld=.22f*r;p.wave=.3f*r;p.length=.75f*r;p.deep=1.2f+R(1);p.reeds=.5f+.4f*R(4);
 }else if(kind==Marsh){ // Shallow and wide, more cove than shore, with islets.
  put(0,0,r*.68f,false);
  for(int k=0;k<4;k++){
   const float a=TAU*(k+.75f*R(10+k))/4+R(7)*6,l=r*(.7f+.6f*R(20+k));
   put(l*cos1(a),.7f*l*sin1(a),r*(.22f+.3f*R(30+k)),false);
  }
  p.meld=.8f*r;p.wave=.85f*r;p.length=.85f*r;
  p.drop=.12f+.08f*R(0);p.deep=.95f+.6f*R(1);p.low=8+5*R(2);p.rise=.02f+.02f*R(3);p.reeds=1.1f+.5f*R(4);
  if(r>15)for(int k=0;k<1+int(1.6f*R(40));k++){
   const float a=TAU*R(41+k),l=r*(.42f+.25f*R(43+k));
   p.isle[p.islets++]={l*cos1(a),l*sin1(a),2.2f+.11f*r*R(45+k),false};
  }
 }else{ // Tarn: high and stony, deep, with a clean edge.
  put(0,0,r*.8f,false);put(turn*r*(.5f+.4f*R(6)),r*.3f*(R(7)-.5f),r*(.5f+.2f*R(8)),true);
  p.wave=.36f*r;p.length=.9f*r;p.drop=.7f;p.deep=2.6f+1.6f*R(1);p.low=2;p.rise=.09f;p.reeds=.06f;
 }
 p.meld=mx(p.meld,.5f);
 float out=0;for(int k=0;k<p.n;k++)out=mx(out,root(sq(p.b[k].x)+sq(p.b[k].y))+p.b[k].r);
 out+=.25f*p.meld+.62f*p.wave;
 p.r=out/1.25f;p.span=13+.45f*r;p.reach=out+p.span;
}
// Fit a pond to one place, a smaller one if it must be. It gets the kind that
// such a place has, lies along the contour, and touches nothing that is there.
bool settle(Pond &p,float x0,float y0,float r,float z,U id,float wet){
 FirstDay land;
 const float X0=p.i*float(step),Y0=p.j*float(step);
 const float e=r+6;float h[4];
 float x=x0,y=y0;
 for(int a=0;a<4;a++)if(!open(x+(a==0?e:a==1?-e:0),y+(a==2?e:a==3?-e:0),h[a]))return false;
 float gx=(h[0]-h[1])/(2*e),gy=(h[2]-h[3])/(2*e),slope=root(gx*gx+gy*gy);
 const float water=mn(district::survey(x,y).water,watershed::firstDay(x,y)),pick=rand1(id+81);
 // On the level it may lie any way round.
 const float a=TAU*rand1(id+7),k=sm(.004f,.03f,slope);
 float c=mix(cos1(a),-gy/mx(1e-4f,slope),k),s=mix(sin1(a),gx/mx(1e-4f,slope),k);
 const float l=root(c*c+s*s);if(l<.1f){c=1;s=0;}else{c/=l;s/=l;}
 int kind;
 if(water<620&&slope<.07f&&pick<.5f)kind=Oxbow;
 else if(z>900&&pick<.7f||slope>.1f&&pick<.5f)kind=Tarn;
 else if(slope>.035f)kind=r<12?(pick<.6f?Pool:Vale):pick<.65f?Vale:Mere;
 else if(r<13)kind=pick<.42f?Pool:pick<.62f?Holes:pick<.8f?Vale:Mere;
 else kind=pick<.22f+.2f*wet?Marsh:pick<.6f?Mere:pick<.8f?Holes:Vale;
 for(int go=0;go<8;go++,r*=.8f){
  if(r<4.6f)return false;
  if(kind==Oxbow&&go==3)kind=Vale;
  layOut(p,kind,kind==Holes?mx(11,1.35f*r):kind==Oxbow?mx(19-2.5f*go,1.3f*r):1.3f*r,c,s,id);
  if(p.reach>.5f*step)continue;
  p.x=x=mx(X0+p.reach,mn(X0+step-p.reach,x0));p.y=y=mx(Y0+p.reach,mn(Y0+step-p.reach,y0));
  const float out=1.25f*p.r;
  if(district::survey(x,y).road<p.reach+12||(highways::size&&highways::nearest(x,y).distance<p.reach+40)||!clear(x,y,p.reach+8))continue;
  bool ok=true;
  for(int n=0;n<nKeeps;n++)if(sq(x-keeps[n].x)+sq(y-keeps[n].y)<sq(keeps[n].r+p.reach))ok=false;
  float lo=z,hi=z,q;
  // The land under every basin, along both its sides, and all around.
  for(int n=0;n<p.n&&ok;n++)for(int m=0;m<4&&ok;m++){
   const float w=p.b[n].r+3,u=x+p.b[n].x+w*(m==0?c:m==1?-c:m==2?-s:s),v=y+p.b[n].y+w*(m==0?s:m==1?-s:m==2?c:-c);
   ok=open(u,v,q)&&!hollows::near(u,v)&&commons::which(u,v)<0&&!raceway::nearby(u,v);lo=mn(lo,q);hi=mx(hi,q);
  }
  for(int n=0;n<14&&ok;n++)ok=open(x+p.reach*cos1(n*TAU/14),y+p.reach*sin1(n*TAU/14),q)&&q>lo-1.2f;
  if(!ok||hi-lo>1.1f+.18f*p.span+.06f*out)continue;
  return true;
 }
 return false;
}
// It fills to just under the lowest ground about it, as that lies today.
void fill(Pond &p){
 p.z=1e9f;
 for(int n=0;n<p.n;n++)for(int m=0;m<8;m++){
  const float w=p.b[n].r+3;
  p.z=mn(p.z,countryRock(p.x+p.b[n].x+w*cos1(m*TAU*.125f),p.y+p.b[n].y+w*sin1(m*TAU*.125f)));
 }
 p.z-=.28f;
}
bool survey(Pond &p){
 const float X0=p.i*float(step),Y0=p.j*float(step);
 const U id=seed(p.i*7+3,p.j*5-11);
 const float wet=district::ready?district::weatherAt(X0+112,Y0+112).wet:.5f;
 // Pond country and dry country lie side by side, a kilometre or two across.
 const float lake=noise(p.i*.17f+31,p.j*.17f+7)*.7f+noise(p.i*.43f+3,p.j*.43f+19)*.3f;
 if(rand1(id)>mix(.72f,1.08f,sm(.06f,.34f,wet))+1.1f*(lake-.44f))return false;
 // Many small ones and few large, as counts of real ponds find.
 const float size=mn(46,10.5f/root(mx(.03f,rand1(id+5))));
 struct Spot{float score,x,y,r,z;};
 Spot best[3]={{1e8f},{1e8f},{1e8f}};
 {
 FirstDay land;
 const float in=mn(100,20+1.9f*size);
 for(int k=0;k<30;k++){
  const float x=X0+in+(step-2*in)*rand1(id+20*k+9),y=Y0+in+(step-2*in)*rand1(id+20*k+10);
  if(sq(x)+sq(y)<sq(185+size)||atoll::near(x,y)||quarter::near(x,y,size))continue;
  auto home=habitat(x,y);
  if(home.kind&&(sq(home.x)+sq(home.y)<sq(120+size)||stream(home)<size+48))continue;
  float z;if(!open(x,y,z))continue;
  float around=0,h;bool ok=true;
  for(int a=0;a<4&&ok;a++){ok=open(x+50*cos1(a*TAU*.25f+.4f),y+50*sin1(a*TAU*.25f+.4f),h);around+=.25f*h;}
  if(!ok||around<z-2.5f)continue;
  for(float r=size;r>=5.6f;r*=.75f){
   float lo=z,hi=z;
   for(int a=0;a<8&&ok;a++){
    const float q=a*TAU*.125f,s=r*1.2f+4;
    ok=open(x+s*cos1(q),y+s*sin1(q),h);lo=mn(lo,h);hi=mx(hi,h);
   }
   if(!ok)break;
   const float fall=hi-lo,score=fall/(1+.2f*r)+.12f*mx(0,z-around)-.05f*r;
   if(fall>1.1f+.3f*r)continue;
   for(int n=0;n<3;n++)if(score<best[n].score){for(int m=2;m>n;m--)best[m]=best[m-1];best[n]={score,x,y,r,z};break;}
   break;
  }
 }
 }
 for(int n=0;n<3;n++)if(best[n].score<1e7f&&settle(p,best[n].x,best[n].y,best[n].r,best[n].z,id,wet)){fill(p);return true;}
 return false;
}
const Pond *square(int i,int j){
 auto &p=cache[j&127][i&127];
 const U now=state();
 if(p.stamp!=now||p.i!=i||p.j!=j){
  // Shaping the land asks for the nearest water. While a square is being
  // chosen it has none, and the answer must not be kept by anybody.
  surveying=true;
  p.i=i;p.j=j;p.wet=!skipped(i,j)&&(listed(olds,nOlds,i,j)?surveyFirst(p):survey(p));p.stamp=now;
  surveying=false;
 }
 return p.wet?&p:nullptr;
}
const Pond *at(float x,float y){
 if(!on||surveying||coarse||planet::id||blank::bare()||watershed::regional||!(ab(x)<2.9e7f&&ab(y)<1.2e7f))return nullptr;
 const Pond *p=square(int(fl(x/step)),int(fl(y/step)));
 return p&&sq(x-p->x)+sq(y-p->y)<sq(p->reach)?p:nullptr;
}
float edge(const Pond &p,float x,float y){
 x-=p.x;y-=p.y;
 if(p.n)return shoreline(p,x,y);
 const float d=root(x*x+y*y);
 if(d<.01f)return -p.r;
 // Two, three and five lobes, from powers of the direction.
 const float c=x/d,s=y/d,c2=c*c-s*s,s2=2*c*s,c3=c2*c-s2*s,s3=s2*c+c2*s,c5=c3*c2-s3*s2,s5=s3*c2+c3*s2;
 return d-p.r*(1+.13f*(s2*p.c+c2*p.s)+.075f*(s3*p.s+c3*p.c)+.035f*(s5*p.c-c5*p.s));
}
float bank(float x,float y){auto p=at(x,y);return p?edge(*p,x,y):9999;}
float grade(float x,float y,float z){
 auto p=at(x,y);
 if(!p)return z;
 const float d=edge(*p,x,y);
 if(d<=0)return p->z;
 if(d>=p->span)return z;
 // A low shore all round, so that anything can walk down to drink.
 if(p->n)return mix(p->z+(.1f+.2f*p->rise/.1f)*sm(0,p->low,d)+p->rise*d,z,sm(0,p->span,d));
 return mix(p->z+.34f*sm(0,5,d)+.045f*d,z,sm(0,p->span,d));
}
bool within(float x,float y,float r){
 if(!on||planet::id||blank::bare())return false;
 for(int j=int(fl((y-r)/step));j<=int(fl((y+r)/step));j++)for(int i=int(fl((x-r)/step));i<=int(fl((x+r)/step));i++)
  if(auto p=square(i,j))if(sq(p->x-x)+sq(p->y-y)<sq(r+1.25f*p->r))return true;
 return false;
}
// The bed under a pond, from its own shore.
float depth(const Pond &p,float x,float y,float edge){
 const float u=x-p.x,v=y-p.y;
 return mx(.04f*mn(1,-edge),mn(-edge*p.drop,p.deep*(.72f+.4f*noise(.07f*u+p.i,.07f*v+p.j)))+.12f*mn(1,-.4f*edge)*(noise(.31f*u,.31f*v)-.5f));
}
// Still water takes its colour from what is in it and under it: brown from peat
// and leaves, green from growth, clear and cold up high. The bed shows through
// near the shore, the sky lies on top, and duckweed gathers in quiet coves.
V tint(const Pond &p,float x,float y,float edge,float grain,float spec){
 const U id=seed(p.i,p.j);
 const float u=x-p.x,v=y-p.y,peat=rand1(id+401),bloom=rand1(id+402);
 const bool tarn=p.kind==Tarn;
 const V deep=tarn?rgb(0x1b5560):mix(rgb(0x1f4642),rgb(0x36361f),peat),bed=tarn?rgb(0x6f9a92):mix(rgb(0x7c9079),rgb(0x84714c),peat);
 V c=mix(bed,deep,sm(0,tarn?5:2.6f/p.drop,-edge*1.f));
 c=mix(c,rgb(0x55733a),.42f*bloom*sat(p.reeds)*(.5f+grain));
 c=mix(c,rgb(0xa9c3cc),.1f+.22f*grain+.35f*sm(.55f,1,spec));
 if(p.reeds>.5f){
  const float weed=sm(.56f,.72f,noise(.17f*u+p.i,.17f*v+p.j)+.2f*noise(.9f*u,.9f*v)-.05f)*sm(9,2,-edge)*sat(2.2f*bloom-.5f);
  c=mix(c,mix(rgb(0x6c8c35),rgb(0x93ab4c),grain),.85f*weed);
 }
 return c;
}
// How far from its water the ground mesh follows a pond's shore exactly.
constexpr float shore=13;
// Whether a shore comes into the square of this half width about a point.
bool touches(float x,float y,float half,float reach){
 if(!on||planet::id||blank::bare())return false;
 for(int j=int(fl((y-half-margin)/step));j<=int(fl((y+half+margin)/step));j++)for(int i=int(fl((x-half-margin)/step));i<=int(fl((x+half+margin)/step));i++)
  if(auto p=square(i,j)){
   const float u=mx(0,ab(p->x-x)-half),v=mx(0,ab(p->y-y)-half);
   if(sq(u)+sq(v)>=sq(reach+1.25f*p->r))continue;
   // A bent or broken pond leaves most of that circle dry.
   if(!p->n||edge(*p,x,y)<reach+1.42f*half+4)return true;
  }
 return false;
}
// The nearest pond within `range` metres.
const Pond *nearest(double x,double y,float range){
 if(!on||planet::id||blank::bare())return nullptr;
 const Pond *best=nullptr;float d=range;
 for(int j=int(fl((y-range)/step));j<=int(fl((y+range)/step));j++)for(int i=int(fl((x-range)/step));i<=int(fl((x+range)/step));i++)
  if(auto p=square(i,j)){const float e=root(sq(p->x-x)+sq(p->y-y));if(e<d){d=e;best=p;}}
 return best;
}
void clearWoods(); // woodland.h: who may stand where is asked again.
bool pending;
void changed(){forget();clearWoods();++revision;pending=false;}
API(pondsOn) int pondsOn(int v){
 if(v>=0&&(on!=bool(v)||pending)){on=v!=0;changed();}
 return on;
}
API(pondsReset) void pondsReset(){nSkips=nKeeps=nOlds=0;pending=true;}
// A named place that no pond may crowd.
API(pondKeep) int pondKeep(float x,float y,float r){
 if(nKeeps>=64||r<0)return 0;
 keeps[nKeeps++]={x,y,r};pending=true;return nKeeps;
}
// Something stood here before the ponds came. Its square, and those within `n`
// of it, stay as they were. A pond never reaches out of its own square.
// These, like keeps and a reset, count from the next pondsOn.
API(pondSkip) int pondSkip(int i,int j,int n){
 if(n<=0&&skipped(i,j))return nSkips;
 if(nSkips>=8192)return -1;
 skips[nSkips][0]=i;skips[nSkips][1]=j;skips[nSkips++][2]=n>0?n:0;pending=true;
 return nSkips;
}
// These squares stay as the first ponds left them.
API(pondOld) int pondOld(int i,int j,int n){
 if(n<=0&&listed(olds,nOlds,i,j))return nOlds;
 if(nOlds>=8192)return -1;
 olds[nOlds][0]=i;olds[nOlds][1]=j;olds[nOlds++][2]=n>0?n:0;pending=true;
 return nOlds;
}
API(pondStep) int pondStep(){return step;}
float answer[6];
API(pondNear) float *pondNear(double x,double y,float range){
 auto p=nearest(x,y,mn(4000,range));
 if(!p)return nullptr;
 answer[0]=p->x;answer[1]=p->y;answer[2]=p->z;answer[3]=p->r;answer[4]=root(sq(p->x-x)+sq(p->y-y));
 answer[5]=p->kind;
 return answer;
}
}
