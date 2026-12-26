namespace weather {
float now(){return params[251]>0?params[251]:T;}
float force(){return params[244]?sat((params[244]-1)*.25f):.5f;}
float pulse(){return params[245];}
// Horizontal air speed and upward acceleration. The footprint is the
// rendered funnel, with a quieter eye and a broader inflow at high grade.
// Most funnels are one breadth wide. A wedge is several, a dust devil is a
// small part of one, and everything about it grows alike: the funnel, its dust, the cloud above and the reach of its
// wind. Its fastest wind stays the same.
float breadth=1;
API(stormBreadth) void stormBreadth(float wide){breadth=mx(.05f,mn(12,wide));}
V funnelWind(float x,float y,float h){
 if(params[134]!=6||h>110*breadth||h< -1)return {};
 float dx=(params[136]-x)/breadth,dy=(params[137]-y)/breadth,g=force();h/=breadth;
 float span=27+g*49,r2=dx*dx+dy*dy;
 if(r2>=span*span)return {};
 float d=root(.5f+r2),a=sm(span,4,d)*sm(110,42,h);
 float swirl=(8+g*26)*a/d,pull=(4+12*g)*a/d;
 float lift=(9+32*g)*sm(span*.64f,2,d)*sm(30+g*46,5,h);
 return {dx*pull+dy*swirl,dy*pull-dx*swirl,lift};
}
// A hurricane (9): params 136 and 137 hold its eye, 135 how far it has grown, 0 to 1. The air
// circles in towards the wall around the calm eye, against the clock north of
// the equator. Its speeds are shrunk like those of the tornado, and so is it.
constexpr float eyeRim=150,eyeWall=260,galeReach=1900;
float cyclonePeak(){return (15+17*force())*sat(params[135]);}
// Speed at a distance from the middle, as a share of the peak.
float cycloneShare(float d){
 return d<eyeWall?sm(.35f*eyeRim,eyeWall,d):root(eyeWall/d)*sm(galeReach,.55f*galeReach,d);
}
V cycloneWind(float x,float y,float h){
 if(params[134]!=9||h>900||h< -1)return {};
 const float dx=x-params[136],dy=y-params[137],d2=dx*dx+dy*dy;
 if(d2>=sq(galeReach)||d2<1)return {};
 const float d=root(d2),t=now(),turn=params[137]<0?-1:1;
 // Gusts run round with the bands, and hills and houses slow the lowest air.
 const float gust=1+.2f*sin1(.9f*t+x*.021f)*sin1(.37f*t+y*.017f)+.1f*sin1(2.3f*t+d*.05f);
 const float blow=cyclonePeak()*cycloneShare(d)*gust*(.72f+.28f*sm(0,60,h))*sm(900,500,h);
 const float in=.3f*sm(.6f*eyeWall,1.4f*eyeWall,d)*sm(300,60,h),out=root(1-in*in);
 return V{(-dy*turn*out-dx*in)/d,(dx*turn*out-dy*in)/d,0}*blow;
}
// Blast waves, written by public/shockwave.js. A wave is a front that leaves
// the burst at the speed of sound. The air behind it rushes outward, dies
// down and flows back a little. Strength counts distance in crater radii.
struct Shock{float x,y,burst,r,age;};
struct {float count;Shock wave[8];} shocks;
API(shockData) float* shockData(){return &shocks.count;}
bool blowing(){return params[134]==5||params[134]==6||params[134]==9||shocks.count>0;}
constexpr float soundSpeed=343;
float shockPeak(float r,float d){float k=mx(.5f,d/r);return mx(0,mn(110,250/(k*root(root(k))))-2);}
float shockPush(float r,float d){return mn(3.5f,.35f+.0011f*r+.00012f*d);}
V shockWind(float x,float y,float h){
 V sum={};
 for(int i=0;i<int(shocks.count);i++){
  auto &w=shocks.wave[i];
  float dx=x-w.x,dy=y-w.y,dz=h-w.burst,d=mx(1,root(dx*dx+dy*dy+dz*dz));
  float t=w.age-d/soundSpeed,span=shockPush(w.r,d);
  if(t<=0||t>=4*span)continue;
  float top=shockPeak(w.r,d),u=t/span;
  float along=u<1?(1-u)/(1+1.2f*u+.72f*u*u):-.06f*sin1(PI*(u-1)/3);
  // The front also lifts what stands loose, for its first quarter.
  float lift=u<.5f?.45f*sm(.5f,0,u):0;
  sum=sum+V{dx/d*along,dy/d*along,lift}*top;
 }
 return sum;
}
// The front of a haboob. The gust runs a little ahead of the dust and blows
// over in seconds. A steady wind follows until the storm lifts.
V frontWind(float x,float y,float h){
 if(params[134]!=5||h>400)return {};
 const float sn=sin1(params[138]),cs=cos1(params[138]);
 const float ahead=params[135]-(x-params[136])*sn-(y-params[137])*cs;
 if(ahead>45||ahead<-650)return {};
 const float blow=(7+15*force())*sm(45,0,ahead)*(.3f+.7f*sm(-24,-2,ahead))*sm(-650,-130,ahead)*sm(400,150,h);
 return V{-sn,-cs,0}*(blow*(1+.18f*sin1(1.7f*now()+x*.05f)*sin1(.63f*now()+y*.04f)));
}
// Seconds since the first front that can fell trees went by a place, below zero
// before it gets there, or a large number when none is on its way. Trees that
// history.h has felled stay up until then (public/trees.js does the same).
float struck(float x,float y){
 float t=-1e9f;
 for(int i=0;i<int(shocks.count);i++){
  auto &w=shocks.wave[i];
  const float d=root(sq(x-w.x)+sq(y-w.y)+sq(w.burst));
  if(d<history::gale*1.2f*w.r)t=mx(t,w.age-d/soundSpeed);
 }
 return t<-1e8f?1e9f:t;
}
// How far a tree or stem leans at a place, in radians, and which way. It is
// thrown over with the front, springs back past upright and settles. After a
// violent one it needs a while to straighten. The surface shader in
// public/alpine.js repeats this.
V shockLean(float x,float y){
 V sum={};
 for(int i=0;i<int(shocks.count);i++){
  auto &w=shocks.wave[i];
  float dx=x-w.x,dy=y-w.y,d=mx(1,root(dx*dx+dy*dy+w.burst*w.burst)),t=w.age-d/soundSpeed;
  if(t<=0||t>45)continue;
  float top=shockPeak(w.r,d),hold=.5f+1.5f*shockPush(w.r,d);
  float over=mx(0,t-.8f*hold),a=sq(t/hold);
  float swing=sm(0,.28f,t)*(1/(1+a+.5f*a*a+.17f*a*a*a)+.3f*sat((top-30)/60)/(1+t*t*.004f))*sm(45,30,t)
    -.3f*sin1(mn(2.1f*over,60.f))/(1+over*over*.35f);
  float flat=mx(1,root(dx*dx+dy*dy));
  sum=sum+V{dx/flat,dy/flat,0}*(1.2f*top/(top+38)*swing);
 }
 return sum;
}
// Whether anything near the eye still sways. The software renderer keeps its
// last picture, or a retained forest, unless this says otherwise.
bool swaying(){
 for(int i=0;i<int(shocks.count);i++){
  auto &w=shocks.wave[i];
  float d=root(sq(X-w.x)+sq(Y-w.y)),t=w.age-(d-250)/soundSpeed;
  if(t>0&&t<14&&shockPeak(w.r,d)>3)return true;
 }
 return false;
}
// Loss of foliage is local to this storm session. Whole-tree falls
// go through the ordinary persistent timber journal.
U stripped[2048];
// Optical coverage carried by the active funnel, separate from the
// atmospheric mass ledger. Remains constant between simulation ticks.
struct Load {float spray,leaf,smoke,ash,fallout;};
Load load;
void resetFoliage(){memset(stripped,0,sizeof stripped);load={};}
V streak(float u,float phase){
 const auto &a=load;
 float spiral=.5f+.5f*cos1(phase);
 V color=mix(rgb(0x997354),rgb(0x778794),sm(.03f,.36f,u));
 color=mix(color,mix(rgb(0x288dc2),rgb(0xb4ffff),spiral*spiral),a.spray*sm(.79f,.03f,u));
 color=mix(color,mix(rgb(0x724328),rgb(0x8eb449),spiral),a.leaf*sm(.76f,.06f,u)/mx(1,breadth));
 // A wide one has dug below the grass and is dark with earth.
 color=mix(color,mix(rgb(0x2f2a26),rgb(0x57504a),spiral),.85f*sat((breadth-1)/5)*sm(1.1f,.3f,u));
 float soot=sat(a.smoke+a.ash+a.fallout);
 V plume=mix(rgb(0x3d3935),rgb(0x878384),a.ash);
 plume=mix(plume,rgb(0x493831),a.fallout);
 return mix(color,plume,soot*(.34f+.66f*spiral)*sm(1,.51f,u));
}
U scar(float x,float y){return seed(fl(x),fl(y))|1;}
API(stripLeaves) void stripLeaves(float x,float y){
 U id=scar(x,y);
 if(stripped[id%2048]==id)return;
 // Name the tree. A change of the world without a place makes every kept
 // sample of the ground stale, out to the horizon, all in one frame.
 stripped[id%2048]=id;grove::touch(x,y);
}
// How far the haboob has turned from dust into cloud, from 0 to 1.
float lifted=0;
bool bare(float x,float y){
 U id=scar(x,y);return stripped[id%2048]==id;
}
// Metres from the eye to the dust front. Negative once it has passed.
float frontAhead(){return params[135]-(X-params[136])*sin1(params[138])-(Y-params[137])*cos1(params[138]);}
float dust(){
 if(params[134]!=5)return 0;
 float ahead=frontAhead();
 return (.48f+.52f*force())*sm(95,0,ahead)*sm(-260,-95,ahead)*sm(.4f,0,lifted);
}
// The WebGL surface draws the dust front as a lit volume (public/haboob.js),
// which also carries the lost visibility inside it. The retained scenery is
// then painted in clear air. Without the volume, dust stays in the haze.
bool frontVolume;
API(covered) int covered(float x,float y,float eyeZ){return (modified(fl(x),fl(y))||hollows::near(x,y)||strata::active)&&elevation(x,y)>eyeZ;}
// Everything that falls from the sky fills three round volumes about the eye,
// each larger, thinner and coarser than the one inside it. One wrapped box
// showed its walls ten metres away. A drop is anchored to the world and is
// left out near the rim of its volume, where the next one has taken over.
struct Shell{float side,tall,from,to,size;int falling,landing;};
constexpr Shell shells[]={
 {22,22,0,10.9f,1,4500,0},
 {66,34,7.5f,32,2.1f,9000,2700},
 {200,100,24,98,4.6f,11000,3600}
};
// Slow computers and the plain renderer get a thinner far field.
float plenty(const Shell &s){return s.from&&(!gpu||params[144]==2)?.45f:1;}
float within(const Shell &s,float r){return (s.from?sm(s.from,s.from*1.35f,r):1)*sm(s.to,s.to*.78f,r);}
V fromEye(V d){return projectRay(geographic(d-cameraTail));}
bool outOfView(V v){return v.z<.43f||ab(v.x)>v.z*aspect||ab(v.y)>v.z*viewScale;}
// Never thinner than most of a pixel, or far drops break into sparks.
float visible(float r,float z){return mx(r,.42f*z/fov);}
// Places on the ground stay within one tile and count from the eye, so far
// addresses keep their centimetres.
float wrapped(float v,float side){return v-side*fl(v/side+.5f);}
// One hash places a drop across the ground, to within four millimetres.
V spot(U id,float x,float y,float side){
 U at=hash(id+1);
 return {wrapped(side*((at&65535)*(1.f/65536))+x,side),wrapped(side*((at>>16)*(1.f/65536))+y,side),0};
}
// The top of whatever stands in a metre square, remembered between frames.
// Close enough for a streak beyond the nearest ones. Splashes ask exactly.
float shelter(float x,float y){
 struct Roof{int x,y;U revision;float time,z;};
 static Roof roofs[4096];
 int a=fl(x),b=fl(y);
 Roof &q=roofs[seed(a,b)&4095];
 if(q.x!=a||q.y!=b||q.revision!=revision+1||ab(T-q.time)>2)q={a,b,revision+1,T,elevation(a+.5f,b+.5f)};
 return q.z;
}
template<class Drop,class Draw> void falling(const Shell &s,int amount,int salt,float share,Drop drop,Draw draw){
 const float x=X-s.side*fl(X/s.side),y=Y-s.side*fl(Y/s.side),z=Z-s.tall*fl(Z/s.tall);
 const float squash=s.side/s.tall;
 // Unless the view is steep, most of what is behind the eye is out of it.
 const bool level=ab(front.z)<.4f;
 const int n=int(amount*plenty(s));
 for(int i=0;i<n&&count<vertexLimit-90000;i++){
  U id=hash(i+salt);
  if(rand1(id+5)>share)continue;
  V way=drop(i,id);
  V d=spot(id,way.x-x,way.y-y,s.side);
  if(level&&d.x*front.x+d.y*front.y<0)continue;
  d.z=wrapped(s.tall*rand1(id+3)-way.z-z,s.tall);
  float r=root(d.x*d.x+d.y*d.y+sq(d.z*squash)),keep=within(s,r);
  if(keep<=0||(s.from&&rand1(id+17)>keep))continue;
  V v=fromEye(d);
  if(outOfView(v))continue;
  draw(i,id,d,v,keep);
 }
}
void flake(V v,float r,U color){
 r=visible(r,v.z);
 V a={r,0,0},b={0,r*1.13f,0};
 tri(v+a,v+b,v-a,color,color,color);tri(v-a,v-b,v+a,color,color,color);
}
// Drops pass on the light of the whole sky, so they stay paler than it after
// dark. Code 63 is code 64, light that the page doesn't shade, for what
// falls: upscale.js must not blend it with the frames before. Far drops
// take on the colour of the air in front of them.
U distant(V color,const Shell &s){
 float day=params[170]?mix(gpu?.42f:.6f,1,grove::daylight):1;
 color=mix(color*day,haze,s.from&&gpu?(s.size>3?.52f:.3f)*(params[170]?grove::daylight:1):0);
 return params[170]?(pack(color)&0xffffff)|0x3f000000:pack(color);
}
// A thin crown of spray that opens and falls back. Hail bounces instead.
void impact(V at,float t,float size,bool hail,U glint){
 float f=force(),bounce=4*t*(1-t);
 V p=fromEye(at+V{0,0,.036f+(hail?(.09f+.34f*f)*bounce:0)});
 if(p.z<.34f)return;
 if(hail){
  float k=visible((.012f+.027f*f)*size*sm(1,.56f,t),p.z);
  V arm={k,0,0},tip={0,k,0};
  tri(p-arm,p+arm,p+tip,glint,glint,glint);tri(p-arm,p+arm,p-tip,glint,glint,glint);
  return;
 }
 float open=(.030f+.055f*f+.05f*t)*size,k=visible(.010f*size*sm(1,.4f,t),p.z);
 V thin={k,0,0};
 for(int side=-1;side<=1;side++){
  V tip={side*open,(side?.05f:.085f)*size*bounce+k,0},root={side*open*.35f,0,0};
  tri(p+root-thin,p+root+thin,p+tip,glint,glint,glint);
 }
}
// Where drops land beyond the nearest ones: each spot is used once, then
// the drop lands elsewhere.
void landing(const Shell &s,bool hail,V color){
 const float x=X-s.side*fl(X/s.side),y=Y-s.side*fl(Y/s.side),t=now(),low=Z-h;
 const int n=int(s.landing*plenty(s)*wet);
 const U glint=distant(color,s);
 for(int i=0;i<n&&count<vertexLimit-90000;i++){
  float beat=t*(3.4f+rand1(i+51))+rand1(i+977);
  int turn=fl(beat);
  U id=hash(hash(i+6151)+turn);
  V d=spot(id,-x,-y,s.side);d.z=low-Z;
  float keep=within(s,root(d.x*d.x+d.y*d.y));
  if(keep<=0||rand1(id+3)>keep)continue;
  // Only what may be in view needs a place on the ground.
  V v=fromEye(d);
  if(v.z<-.4f*s.to||(ab(front.z)<.5f&&(v.z<1||ab(v.x)>v.z*aspect*1.15f+1)))continue;
  d.z=elevation(X+d.x,Y+d.y)-Z;
  if(ab(d.z)>s.to||outOfView(fromEye(d)))continue;
  impact(d,beat-turn,(s.from>20?2.6f:1.2f)*(.6f+.7f*rand1(id+4)),hail,glint);
  params[142]++;
 }
}
// The graphics card can place every drop by itself (public/rain-chip.js). It
// repeats the sums of falling, landing and impact below, and only lacks what
// stands under each drop. That comes as two pictures of the ground and roofs
// about the eye, whose pixels hold heights. A pixel keeps its place in the
// world, so walking replaces a thin strip and the rest stays.
constexpr float unseen=-1e6f;
int least(int a,int b){return a<b?a:b;}
int most(int a,int b){return a>b?a:b;}
template<int N,int R> struct RoofMap{
 float metre;
 float z[N*N];
 int east[N*N],north[N*N];
 short dx[N*N],dy[N*N];
 int places,next,round,hurry,cx,cy,first,last;
 U seen;
 bool ready;
 // Nearest places first.
 void prepare(){
  static int from[R*R+2];
  for(int &v:from)v=0;
  for(int b=-R;b<=R;b++)for(int a=-R;a<=R;a++)if(a*a+b*b<=R*R)from[a*a+b*b+1]++;
  for(int i=0;i<=R*R;i++)from[i+1]+=from[i];
  for(int b=-R;b<=R;b++)for(int a=-R;a<=R;a++)if(a*a+b*b<=R*R){int i=from[a*a+b*b]++;dx[i]=a;dy[i]=b;places++;}
  for(int i=0;i<N*N;i++){z[i]=unseen;east[i]=2147483647;}
  ready=true;cx=1<<30;
 }
 void measure(int i){
  int a=cx+dx[i],b=cy+dy[i],row=b&(N-1);
  z[row*N+(a&(N-1))]=elevation((a+.5f)*metre,(b+.5f)*metre);
  first=least(first,row);last=most(last,row);
 }
 void update(float size,int budget,int idle){
  metre=size;first=N;last=-1;
  if(!ready)prepare();
  int a=fl(X/metre),b=fl(Y/metre);
  if(a!=cx||b!=cy){
   cx=a;cy=b;next=places;
   for(int i=places;i--;){
    int e=cx+dx[i],n=cy+dy[i],k=(n&(N-1))*N+(e&(N-1));
    if(east[k]!=e||north[k]!=n){
     east[k]=e;north[k]=n;z[k]=unseen;
     first=least(first,n&(N-1));last=most(last,n&(N-1));
    }
    if(z[k]==unseen)next=i;
   }
  }
  for(;next<places&&budget>0;next++){
   int e=cx+dx[next],n=cy+dy[next];
   if(z[(n&(N-1))*N+(e&(N-1))]==unseen){measure(next);budget--;}
  }
  // An edit is caught within half a second. Quiet ground is looked at again
  // now and then, for whatever moves without an edit.
  if(seen!=revision){seen=revision;hurry=places;}
  int again=least(budget,hurry>0?most(idle,places/24):idle);
  hurry-=again;
  while(again-->0){if(++round>=places)round=0;measure(round);}
 }
};
RoofMap<128,46> nearRoofs;
RoofMap<256,100> farRoofs;
// The wind that the rain falls through, east and north in metres a second. The
// page says it (public/breeze.js), so rain comes from where the trees lean
// away from. How far it has carried the drops is added up here, so a change of
// wind bends their paths and never moves them at once.
float rainBlow[2],rainSlant[2],rainRide[2];bool rainTold;
API(rainWind) void rainWind(float east,float north){rainBlow[0]=east;rainBlow[1]=north;rainTold=true;}
// What somebody who stands there feels of it: the way it blows, how much it
// moves loose cloth and how hard it pushes, 0 to 1. The player's own numbers
// come from the page, which also knows how fast they go.
// Storms blow slower here than they push (`bite` in flows.h): for whoever or
// whatever only shows the wind, that is a faster one. The same number is
// `squall` in public/breeze.js.
constexpr float squall=2.45f;
V everyStorm(float x,float y){return blowing()?(funnelWind(x,y,1)+frontWind(x,y,1)+cycloneWind(x,y,1))*squall:V{};}
struct Felt{V way;float cloth,push;};
Felt felt(float x,float y,float z){
 V v={rainBlow[0],rainBlow[1],0};
 const V storm=everyStorm(x,y);v=v+V{storm.x,storm.y,0};
 const float a=dot(v,v);
 if(a<.01f)return {};
 const float speed=root(a),k=ceiling(x,y,z+1.9f)<9999?.15f:1,p=sq(speed*k);
 return {v*(1/speed),sm(.03f,.75f,p/(p+200)*1.1f),p/(p+260)};
}
void rideRain(float t,float f,float gust){
 static float last=0;
 const float dt=t-last;last=t;
 if(!rainTold){rainRide[0]=t*(1.2f+f*5.2f);rainRide[1]=t*.71f;rainSlant[0]=gust*.083f;rainSlant[1]=.047f;return;}
 // Drops in a gale fly flat enough at 12 m/s. The direction stays true.
 const V storm=everyStorm(Y,Z);V blow={rainBlow[0]+storm.x,rainBlow[1]+storm.y,0};
 blow=blow*mn(1,12/mx(.01f,root(dot(blow,blow))));
 const float way[2]={blow.x,blow.y};
 for(int i=0;i<2;i++){
  if(dt>0&&dt<1)rainRide[i]+=way[i]*dt;
  rainRide[i]-=6600*fl(rainRide[i]/6600); // a whole number of every shell
  rainSlant[i]=mx(-.92f,mn(.92f,way[i]*.066f*(1+.16f*sin1(1.7f*t))));
 }
}
struct RainView{
 float on,kind,wet,force,time;
 float ground,approach,gust,day,share,fov,east,eyeZ,low;
 V haze;float tail[2];
 float box[9];          // the eye's place in the box of each shell
 float nearAt[4],farAt[4]; // pixel under the eye, and how far into it
 float rows[4];         // rows of each picture that changed
 float ride[2],slant[2]; // how far the wind has carried the drops, and their tilt
};
RainView rainView;
bool chip;
API(rainChip) void rainChip(int on){chip=on;rainView.on=0;}
bool roofed; // the eye is below the deck of a ship: the rain goes on, unseen
API(rainRoof) void rainRoof(int on){roofed=on;}
API(rainChipView) RainView* rainChipView(){return &rainView;}
API(roofMap) float* roofMap(int far){return far?farRoofs.z:nearRoofs.z;}
template<class Map> void under(const Map &r,int n,float *at,float *rows){
 at[0]=r.cx&(n-1);at[1]=r.cy&(n-1);at[2]=X-r.cx*r.metre;at[3]=Y-r.cy*r.metre;
 rows[0]=r.first;rows[1]=r.last;
}
void describeRain(int kind,float approach,float gust){
 nearRoofs.update(.25f,500,24);
 farRoofs.update(1,900,40);
 RainView &v=rainView;
 v={1,float(kind),wet,force(),now(),params[21]-Z,approach,gust,params[170]?grove::daylight:-1,params[144]==2?.45f:1,fov,chartEast,Z,-h,haze,{cameraTail.x,cameraTail.y}};
 for(int i=0;i<3;i++){
  const Shell &s=shells[i];
  v.box[3*i]=X-s.side*fl(X/s.side);v.box[3*i+1]=Y-s.side*fl(Y/s.side);v.box[3*i+2]=Z-s.tall*fl(Z/s.tall);
 }
 for(int i=0;i<2;i++){v.ride[i]=rainRide[i];v.slant[i]=rainSlant[i];}
 under(nearRoofs,128,v.nearAt,v.rows);under(farRoofs,256,v.farAt,v.rows+2);
}
void rain(){
 params[141]=params[142]=0;
 if(h>480||wet<.025f)return;
 bool hail=params[134]==7,yellow=params[134]==8;
 // Use the local freezing point from atmosphere::fall. Preserve the
 // explicitly selected hail and novelty effects. Only the air simulation
 // allocates precipitation mass, never this camera's particle pass.
 bool flakes=!hail&&!yellow&&!planet::id&&climate::enabled&&climate::at(Y,Z,.65f).temperature<=0;
 float approach=params[16]==2?sm(165,15,params[22]):0;
 float f=force(),t=now(),gust=(.65f+f*5.7f)*(.95f+.27f*sin1(1.7f*t));
 rideRain(t,f,gust);
 if(roofed)return;
 if(chip&&gpu){describeRain(yellow?3:hail?2:flakes?1:0,approach,gust);return;}
 const V tone=yellow?rgb(0xffe730):hail?rgb(0xe5f9ff):rgb(0xacbbd1);
 for(const Shell &s:shells){
  const bool close=!s.from;
  const U ice=distant(rgb(0xfafafc),s),streakInk=distant(rgb(approach>.25f?0xd5ebff:0xb5cde2),s);
  falling(s,s.falling+(close?int(1800*approach):0),close?341:341+int(s.side)*97,wet,[&](int i,U id){
   float speed=flakes?.77f+.78f*rand1(id+7):12+6*rand1(id+7);
   return V{rainRide[0]+.65f*sin1(1.7f*t),rainRide[1]+(flakes?.28f*sin1(i+speed*t):0),t*speed};
  },[&](int i,U id,V d,V v,float keep){
   // The entire streak stays above the topmost solid voxel in its column.
   float floor=(close?elevation(X+d.x,Y+d.y):shelter(X+d.x,Y+d.y))-Z;
   if(d.z<=floor+.058f){
    if(!close)return;
    params[142]++;
    float t=(floor+.058f-d.z)*.28f;
    if(!flakes&&t>=0&&t<=1&&ab(floor)<=8)impact({d.x,d.y,floor},t,.7f+.7f*rand1(id+4),hail,distant(tone,s));
    return;
   }
   params[141]++;
   float fade=sm(.43f,2,v.z)*(close?keep:1);
   if(flakes){flake(v,(.009f+.015f*rand1(id+8))*fade*(close?1:.5f+.5f*s.size),ice);return;}
   if(hail){
    float r=(.011f+.029f*f)*fade;
    if(!close){flake(v,r*(.6f+.4f*s.size),distant(tone,s));return;}
    V a={r,0,0},b={0,r*1.14f,0},peak=v+V{r*.14f,r*.09f,-r};
    const U lit=distant(rgb(0xf1fcff),s),shade=distant(rgb(0x90accc),s);
    tri(v-a,v+b,peak,lit,lit,lit);tri(v+b,v+a,peak,lit,lit,shade);
    tri(v-a,v-b,peak,shade,shade,lit);tri(v-b,v+a,peak,shade,shade,lit);
    return;
   }
   float r=(.0034f+.0025f*f)*fade*(yellow?1.85f:1)*(1+.76f*approach);
   if(!close)r=visible(r,v.z);
   V a={r,0,0};
   float streak=(.099f+.095f*f+rand1(id)*.087f)*(1+approach*(1.2f+.6f*f))*s.size;
   V end=v+projectRay({-rainSlant[0]*streak,-rainSlant[1]*streak,streak});
   U color=yellow?distant(rgb(i%3?0xffe519:0xfffb62),s):streakInk;
   tri(v-a,v+a,end+a,color,color,color);tri(end+a,end-a,v-a,color,color,color);
  });
  if(!close&&!flakes)landing(s,hail,tone);
 }
}
// The WebGL surface draws the funnel as a lit volume (public/twister.js).
// It takes the shape, material and haze from here, so the picture follows
// the same storm as the wind, the debris and the software renderer.
struct Twister{
 float on;V base;float height,span,force,time;
 V dust;float spray,leaf,soot,ash,fallout;V haze;float fog,pulse,breadth;
};
Twister twister;
bool volume;
API(twisterVolume) void twisterVolume(int on){volume=on;}
API(twisterView) Twister* twisterView(){return &twister;}
void describe(float x,float y,float z,float f,float t,float span){
 // Loose dust takes the colour of the ground it is torn from.
 V soil=colorAt(x,y,terrainZ(x,y),1,0).lit();
 twister={1,geographic((V{x,y,z}-eye)-cameraTail),94+88*f,span,f,t,
  mix(soil,rgb(0x997354),.45f)*(1/255.f),load.spray,load.leaf,
  sat(load.smoke+load.ash+load.fallout),load.ash,load.fallout,
  haze*(1/255.f),fog(root(sq(X-x)+sq(Y-y))),pulse(),breadth};
}
void cyclone(){
 float x=params[136],y=params[137],z=freeSurface(x,y),f=force(),t=now()*(.65f+.71f*f),span=.52f+1.23f*f;
 if(sq(X-x)+sq(Y-y)>(volume?sq(3500*mn(2.5f,breadth)+h):sq(2000*mn(2.5f,breadth))))return;
 if(volume)describe(x,y,z,f,t,span);
 span*=breadth;
 // What it tears loose is no larger than it can carry.
 const float slight=mn(1,breadth),scrap=mn(1,1.2f*root(breadth));
 Placed site;const V foot=site.at(x,y,z);
 auto axis=[&](float u){return V{foot.x+breadth*u*(13+8*sin1(u*6+t*.47f)),foot.y+breadth*u*8*cos1(t*.36f+u*4),z+breadth*u*(94+88*f)};};
 // A single camera-facing layer avoids stacking the far and near
 // sides into an opaque cylinder. Codes 52..62 carry density.
 V ring[29]={};U inks[29]={};
 if(!volume)for(int row=0;row<=38;row++){
  float u=row/38.f,r=span*(1.35f+6*f*f+8*u+25*u*u*u+53*sm(.87f,1,u)+10*sm(.17f,0,u));
  V c=axis(u);V prior={},prev={};U priorInk=0,prevInk=0;
  for(int i=0;i<=28;i++){
   float a=TAU*i/28+u*5+t*1.76f;
   float radius=r*(1+.062f*sin1(a*4+u*14-t*6)+.055f*cos1(a*7-u*22));
   V p=c+V{radius*cos1(a),radius*sin1(a),.58f*slight*sin1(3*a+u*32)};
   float scud=noise(3*cos1(a)+u*3,3*sin1(a)-u*13+t*.73f);
   float band=.13f*cos1(4*a+32*u-6*t)+.08f*sin1(7*a+90*u-8*t);
   V col=streak(u,4*a+32*u-6*t)*(.74f-.3f*f+.36f*cos1(a+.82f)+.56f*scud+band);
   col=col+V{97,128,175}*(pulse()*sm(.12f,.94f,u));
   float facing=((X-modelTile.x-c.x)*cos1(a-.1122f)+(Y-modelTile.y-c.y)*sin1(a-.1122f))/mx(r,root(sq(X-modelTile.x-c.x)+sq(Y-modelTile.y-c.y)));
   float density=(.37f+.27f*f+.48f*scud+band)*(.26f+.74f*sm(-.05f,.59f,facing));
   density*=.49f+.51f*sm(0,.11f,u);
   U ink=(pack(mix(col,haze,fog(root(sq(X-x)+sq(Y-y)))*.44f))&0xffffff)|(U(52+10*sat(density))<<24);
   if(row&&i&&(facing>-.06f||sq(X-modelTile.x-c.x)+sq(Y-modelTile.y-c.y)<sq(r))){
    // Shade every corner on its own, so no flat facets show.
    V a=modelCam(prev),b=modelCam(prior),c=modelCam(p),d=modelCam(ring[i]);
    tri(a,b,c,prevInk,priorInk,ink);tri(c,b,d,ink,priorInk,inks[i]);
   }
   prev=p;prevInk=ink;prior=ring[i];priorInk=inks[i];ring[i]=p;inks[i]=ink;
  }
 }
 // Torn leaves follow the same circulation as the dust skirt.
 for(int i=0;i<128;i++){
  float u=rand1(i+55)+t*.23f;u-=fl(u);
  float a=2.4f*i+t*3.1f,r=(3+17*rand1(i))*span;
  V p=axis(u*.26f)+V{r*cos1(a),r*sin1(a),0};
  V l=V{.22f*sin1(a),-.22f*cos1(a),.09f}*scrap,w=V{.09f*cos1(a),.09f*sin1(a),.105f*sin1(7*t+a)}*scrap;
  if(rand1(i+808)<load.leaf)
   face(p-l,p+w,p+l,pack(rgb(i%2?0xbeba61:0x649847)));
  else if(rand1(i+103)<load.spray)
   face(p-l,p+w,p+l,pack(rgb(0xc1f8ff)));
 }
 // Broken wisps rising around the core and the skirt of ground dust.
 if(!volume)for(int i=0;i<200;i++){
  float u=rand1(i+311)+t*(.081f+.025f*rand1(i+20));u-=fl(u);
  float a=TAU*rand1(i+901)+t*(1.77f+.46f*rand1(i))+u*3;
  float r=span*(2.3f+6*f*f+9*u+25*u*u*u+14*sm(.21f,0,u))*(1+.41f*rand1(i+54));
  V radial={cos1(a),sin1(a),0},sweep=V{-sin1(a),cos1(a),.42f}*(r*.19f+1.6f*slight);
  V p=axis(u)+radial*r;
  V up={0,0,(1.1f+1.5f*rand1(i+444))*slight};
  U ink=(pack(streak(u,4*a+32*u-6*t))&0xffffff)|0x34000000;
  face(p-sweep,p+up,p+sweep,ink);
 }
 for(int i=0;i<170+670*f;i++){
  float u=t*.175f+rand1(i+78);u-=fl(u);
  float a=i*1.6f+t*(2+rand1(i)),r=span*(7+14*rand1(i+201)+17*u*u);
  V p=axis(u*.52f)+V{cos1(a)*r,sin1(a)*r,0};
  float k=.13f+(.32f+.75f*f)*rand1(i+61);
  // A scrap passing the eye must not blot out the view.
  k*=scrap*sm(.8f,9,modelCam(p).z);
  V tint=rand1(i+97)<load.spray?rgb(i%2?0xbdeeff:0x4caec3):
    rand1(i+27)<load.leaf?rgb(i%2?0x71503a:0x709443):rgb(i%2?0x534234:0x888279);
  face(p,p+V{-k*sin1(a),k*cos1(a),k*.22f},p+V{0,0,k*.63f},pack(tint));
 }
}
// The clouds of a hurricane for public/hurricane.js, and what the plain
// renderer shows of them: a ring of dark sheets where the wall stands.
struct Cyclone{float on;V base;float force,time,spin,eye,wall,reach;V haze;float fog;};
Cyclone eyewall;
bool cycloneVolume;
API(hurricaneVolume) void setCycloneVolume(int on){cycloneVolume=on;}
API(hurricaneView) Cyclone* hurricaneView(){return &eyewall;}
void hurricane(){
 eyewall.on=0;
 if(params[134]!=9||params[135]<=0)return;
 const float x=params[136],y=params[137],away=root(sq(X-x)+sq(Y-y));
 if(away>galeReach+(cycloneVolume?4000+2*h:600))return;
 // Its deck hangs over the higher of the land below the eye and the player.
 static float level;
 const float want=mx(freeSurface(x,y),params[21]);
 level=ab(level-want)>400?want:mix(level,want,.02f);
 if(cycloneVolume){
  eyewall={params[135],geographic((V{x,y,level}-eye)-cameraTail),force(),now(),y<0?-1.f:1.f,eyeRim,eyeWall,galeReach,haze*(1/255.f),fog(1000)};
  return;
 }
 if(h>1200)return;
 Placed site;const V foot=site.at(x,y,level-20);
 const float turn=now()*.05f,day=params[170]?.25f+.75f*grove::daylight:1;
 for(int ring=2;ring>=0;ring--){
  const float r=eyeWall-60+ring*150;
  // Whoever walks through a sheet doesn't see it close to the eye.
  const float near=sm(25,90,ab(away-r));
  if(near<.03f)continue;
  constexpr int around=48,rows=7;
  V last[rows+1]={};U inks[rows+1]={};float fill[rows+1]={};
  for(int i=0;i<=around;i++){
   const float t=TAU*(i%around)/around;
   V prev={};U prior=0;float full=0;
   for(int j=0;j<=rows;j++){
    const float v=float(j)/rows;
    const float lobe=noise(20+7*cos1(t-turn)+ring*9,20+7*sin1(t-turn)+v*2.3f),puff=noise(50+19*cos1(t-1.4f*turn),50+19*sin1(t-1.4f*turn)+v*6+ring*4);
    // It leans outward as it rises, and its top is torn.
    const float wide=r+60*(lobe-.5f)+22*(puff-.5f)+110*v*v;
    const V p=foot+V{wide*cos1(t),wide*sin1(t),(430+90*ring)*v};
    const float lit=sat(.12f+.5f*v*v+.75f*(lobe-.45f)+.5f*(puff-.5f));
    const V tone=mix(mix(rgb(0x3f4853),rgb(0xc3ccd4),lit)*day,haze,.28f);
    const float dense=near*params[135]*sm(1.05f,.6f,v+.55f*(lobe-.45f)+.3f*(puff-.5f))*(.55f+.45f*sm(.2f,.6f,lobe));
    const U ink=(pack(tone)&0xffffff)|(U(52+10*sat(dense))<<24);
    // Code 52 still covers an eighth, so an empty patch is left out.
    if(i&&j&&full+dense+fill[j]+fill[j-1]>.12f){
     const V a=modelCam(prev),b=modelCam(last[j-1]),c=modelCam(p),d=modelCam(last[j]);
     tri(a,b,c,prior,inks[j-1],ink);tri(c,b,d,ink,inks[j-1],inks[j]);
    }
    if(j)last[j-1]=prev,inks[j-1]=prior,fill[j-1]=full;
    prev=p;prior=ink;full=dense;
   }
   last[rows]=prev;inks[rows]=prior;fill[rows]=full;
  }
 }
}
struct Front{
 float on;V base;float east,north,height,force,time;
 V dust,haze;float fog,shelter,cloud;
};
Front front;
API(dustVolume) void dustVolume(int on){frontVolume=on;}
API(dustView) Front* dustView(){return &front;}
// The page eases a storm in and out (strength) and says how far the eye is
// under a roof. It may outlive the weather by the seconds it takes to fade.
struct {float x,y,ahead,heading,power,strength,shelter,cloud;} given;
API(dustFront) void dustFront(float x,float y,float ahead,float heading,float power,float strength,float shelter,float cloud){
 given={x,y,ahead,heading,power,strength,shelter,cloud};lifted=cloud;front.on=0;
}
void describeFront(){
 const auto &[x,y,ahead,heading,power,strength,shelter,cloud]=given;
 front.on=0;
 if(!frontVolume||strength<=0||h>12000)return;
 V f={sin1(heading),cos1(heading),0};
 if(sq(x+f.x*ahead-X)+sq(y+f.y*ahead-Y)>sq(5200+h))return;
 V d=norm(geographic(f));
 front={strength,geographic((V{x,y,seatHeight(x,y)}-eye)-cameraTail+f*ahead),d.x,d.y,
  120+120*power,power,now(),
  // Dust from far away, tinged by the ground it now crosses.
  mix(rgb(0xd99a5b),colorAt(X,Y,terrainZ(X,Y),1,0).lit(),.12f)*(1/255.f),
  haze*(1/255.f),fog(1000),shelter,cloud};
}
// Sand driven past the eye, fastest close to the ground.
void grit(){
 float k=dust();
 if(k<.12f||h>60||covered(X,Y,params[21]+h))return;
 float a=params[138],f=force(),t=now();
 V wind={-sin1(a),-cos1(a),0};
 auto wrap=[](float v){return v-24*fl((v+12)/24);};
 // Stay within one tile and measure from the eye, so far addresses keep
 // their centimetres.
 const float tileX=X-24*fl(X/24),tileY=Y-24*fl(Y/24);
 auto seen=[](V d){return projectRay(geographic(d-cameraTail));};
 int n=int((900+1500*f)*k*(frontVolume?1:.4f));
 for(int i=0;i<n;i++){
  U id=hash(i+7717);
  float pace=9+10*f+6*rand1(id+4);
  float x=wrap(24*rand1(id+1)+wind.x*pace*t-tileX),y=wrap(24*rand1(id+2)+wind.y*pace*t-tileY);
  // Only sand in front of the eye needs a place on the ground.
  if(seen({x,y,0}).z<-2)continue;
  float low=rand1(id+3);low*=low;
  V v=seen({x,y,elevation(X+x,Y+y)-Z+.04f+5*low+.18f*sin1(t*3+i)});
  if(v.z<.7f||ab(v.x)>v.z*aspect||ab(v.y)>v.z*viewScale)continue;
  float r=(.006f+.010f*rand1(id+6))*sm(.7f,2.4f,v.z)*sm(12,8,v.z);
  V w=projectRay(wind)*(.16f+.30f*rand1(id+5));
  V side=norm(V{-w.y,w.x,.0001f})*r;
  U ink=pack(mix(rgb(0xb87842),rgb(0xf3cd96),rand1(id+8))*(params[170]?.3f+.7f*grove::daylight:1));
  tri(v-side,v+side,v+w,ink,ink,ink);
 }
}
// The plain picture of the same front for a page without the volume: soft
// sheets of dust, shaded per corner, that thin out along a billowing crest.
void haboob(){
 grit();
 if(frontVolume)return;
 float x=params[136],y=params[137],a=params[138],t=now(),level=force();
 V f={sin1(a),cos1(a),0},r={f.y,-f.x,0};
 float ahead=frontAhead();
 // Inside, the haze hides them.
 if(ab(ahead)>2500||lifted>=1||(ahead<45&&ahead>-230))return;
 Placed site;
 space(V{x,y,0},0,1,0);
 // Follow the eye along the front in whole columns, so it has no near end.
 float along=(X-x)*r.x+(Y-y)*r.y,mid=fl(along/36)*36;
 V foot=site.at(x,y,seatHeight(x,y))+f*params[135]+V{0,0,110*sq(lifted)};
 float tall=120+120*level,day=params[170]?.25f+.75f*grove::daylight:1;
 float glow=.5f-.5f*dot(f,sun);
 // Close to the eye the haze takes over from the sheets.
 float near=ahead>0?sm(45,130,ahead):sm(-230,-300,ahead);
 for(int sheet=2;sheet>=0;sheet--){
  V last[13]={};U inks[13]={};
  for(int i=-26;i<=26;i++){
   float u=mid+i*36;V prev={};U prior=0;
   float rise=tall*(.72f+.12f*sheet+.5f*noise(u*.0062f+sheet*9,t*.012f));
   for(int j=0;j<=12;j++){
    float v=j/12.f,z=rise*v;
    float lobe=noise(u*.021f+sheet*5,z*.026f-t*.10f),puff=noise(u*.061f,z*.07f-t*.19f+sheet*7);
    float bulge=(lobe-.5f)*30+(puff-.5f)*10-54*sq(sq(v))-9*sm(.3f,0,v);
    V p=foot+r*(u+(lobe-.5f)*24)+f*(sheet*44-bulge)+V{0,0,z-26*(1-v)};
    float lit=(.24f+.5f*v)*(.72f+.4f*glow)+.62f*(lobe-.42f)+.42f*(puff-.45f);
    V col=mix(mix(rgb(0x6d3f24),rgb(0xf4c890),sat(lit)),mix(rgb(0x9aa3ae),rgb(0xf8f9fb),sat(lit+.4f)),sm(.08f,.55f,lifted))*day;
    float away=root(sq(p.x-(X-modelTile.x))+sq(p.y-(Y-modelTile.y)));
    float dense=10*sm(1.02f,.66f,v+.5f*(puff-.5f))*sm(26,20,ab(float(i)));
    // Spent dust leaves the ground first, then parts into drifting clouds.
    dense*=mix(1,sm(.1f,.4f,v)*sm(.25f,.5f,lobe+.25f*(1-lifted)),sm(0,.4f,lifted))*sm(1,.55f,lifted);
    // Code 52 still covers an eighth, so an empty corner closes up below.
    U ink=(pack(mix(col,haze,fog(away)*.6f))&0xffffff)|(U(52+dense*near)<<24);
    if(j&&i>-26&&near>.03f){
     V a=modelCam(prev),b=modelCam(last[j-1]),c=modelCam(p),d=modelCam(last[j]);
     tri(a,b,c,prior,inks[j-1],ink);tri(c,b,d,ink,inks[j-1],inks[j]);
    }
    if(j)last[j-1]=prev,inks[j-1]=prior;
    prev=p;prior=ink;
   }
   last[12]=prev;inks[12]=prior;
  }
 }
}
// A deterministic branched discharge with a short afterglow. Project
// actual world segments so ridges and buildings occlude the bolt.
void lightning(){
 if(pulse()<.04f||h>650)return;
 U id=hash(U(params[246])+841);
 float a=params[138]+(rand1(id)-.5f)*1.4f;
 V foot={params[136]+235*sin1(a),params[137]+235*cos1(a),0};
 foot.z=terrainZ(foot.x,foot.y);
 V q=foot;
 auto arc=[](V p,V q,float r){
  V a=toCam(p),b=toCam(q),v={r,0,0};
  U hot=pack(mix(rgb(0x7987bb),rgb(0xfbffff),sm(.04f,.3f,pulse())));
  tri(a-v,b-v,b+v,hot,hot,hot);tri(a-v,b+v,a+v,hot,hot,hot);
 };
 for(int i=1;i<=26;i++){
  V next=q+V{18*rand1(id+i)-8,9*rand1(id+i+66)-4,10};
  arc(q,next,.34f+.57f*force());
  if(i%4==2&&i>4){
   V p=q;
   for(int j=0;j<6;j++){
    V child=p+V{(i%8==2?-1.f:1.f)*(3+10*rand1(id+723*i+j)),1,-3-7*rand1(id+j+i)};
    arc(p,child,.31f);p=child;
   }
  }
  q=next;
 }
}
void render(){
 if(h>1200)return;
 if(params[134]==6)cyclone();
 if(params[134]==4||params[134]==6)lightning();
 if(params[134]==5)haboob();
 rain();
}
}
