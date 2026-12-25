// The plants that a graphics card draws one by one: crops of the farms, beds of
// the player's garden, feed in the pens, planting of the zoo houses and what
// grows on the sea floor. public/plants.js holds their shapes and grows them
// from a single number. The engine answers where they stand and how they fare,
// from the same lists that picking, grazing and collision read.
namespace greens {
API(greensOn) void turnOn(int value){
 if(live==!!value)return;
 live=value;tracks::dirty|=6;
}
// In the order of `kinds` in public/plants.js. The first 24 are cropList.
enum Kind {Sunflower=2,Carrot=3,Corn=5,Pumpkin=15,Daisy=22,Poppy=23,Rice=24,Wheat,Millet,Cabbage,Tea,Lavender,Reeds,Lily,Coral,SeaGrass=37,Clipped,Blossom};
// The plant for each kind of field in farmland.h, wherever it grows.
constexpr int fieldPlants[]={0,0,0,0,0,Rice,Tea,Wheat,Millet,Cabbage,Carrot,Pumpkin,Sunflower,Lavender,Corn};
// Place from the corner of the square. `state` is the illness as a whole number
// plus how far the plant droops. `blend` is how much of the leaves takes `tint`.
struct Site {float x,y,z,k,turn,grown,state,tint,snow,kind,rank,blend;};
constexpr int most=4096;
Site sites[most];int filled;
API(greensData) Site* siteList(){return sites;}
enum Layer {Field,Loose,Sea};
constexpr int squares[]={12,16,10};
API(greensSide) int side(int layer){return squares[layer];}
Site* put(double x,double y,double west,double south,float z,float k,float turn,float grown,int kind,U id){
 if(filled>=most||x<west||y<south||x>=west+side(current)||y>=south+side(current))return nullptr;
 auto &s=sites[filled++];s={};
 s.x=float(x-west);s.y=float(y-south);s.z=z;s.k=k;s.turn=turn;s.grown=grown;s.kind=kind;s.rank=rand1(id^0x6b1u);
 return &s;
}
void farm(double west,double south){
 using namespace farmland;
 const float half=.5f*squares[Field];
 eachPlant(float(south+half-Y0),float(west+half-X0),half*1.415f,[&](const Stem &q){
  const double x=X0+q.v,y=Y0+q.u;
  if(x<west||y<south||x>=west+2*half||y>=south+2*half||!standing(x,y)||tracks::hit(x,y))return filled<most;
  const float snow=winterCover(x,y);
  if(auto s=put(x,y,west,south,terrainZ(x,y)-.02f,(.86f+.28f*rand1(q.id+12))*(1-.25f*snow),TAU*rand1(q.id+1),farmland::grown(q.key),fieldPlants[q.kind],q.id)){
   s->snow=.8f*snow;
   // Every sunflower looks at the same side of the sky, give or take.
   if(q.kind==farmland::Sunflower)s->turn=PI-2.42f+.4f*(rand1(q.id+4)-.5f);
  }
  return filled<most;
 });
 // Lilies along the shallow rim of the mill pond, clear of the ducks.
 if(pondIndex>=0){
  const Plot &p=plots[pondIndex];
  for(int n=0;n<30;n++){
   const float a=n*2.399963f,r=(.60f+.26f*rand1(n+83))*(1-.10f*sin1(3*a)),u=p.u+p.w*r*sin1(a),v=p.v+p.d*r*cos1(a);
   const double x=X0+v,y=Y0+u;
   if(noise(u*.21f+3,v*.21f)<.42f||bank(x,y)>-1.3f)continue;
   const float deep=waterDepth(x,y);
   if(deep>.3f)put(x,y,west,south,terrainZ(x,y)+deep+.01f,.8f+.5f*rand1(n+17),TAU*rand1(n+29),1,greens::Lily,hash(n+71));
  }
 }
}
// Reeds and flowers between the bushes of the zoo houses (conservatory.h).
void zoo(double west,double south){
 if(!sanctuary::open())return;
 using namespace sanctuary;
 for(int i=0;i<houses;i++){
  const float x=cx(i)+.5f,y=cy(i)+.5f;const int habitat=sanctuary::gardens[i]&7;
  if((habitat!=2&&habitat!=4&&habitat!=7)||x<west-7||y<south-7||x>west+squares[Field]+7||y>south+squares[Field]+7||framewood::habitatDestroyed(i))continue;
  for(int s=-1;s<=1;s+=2)for(int j=0;j<5;j++){
   const U id=i*377+j*12+(s+1);
   const float a=stalls[i]?x+5.04f*s:x+s*(4.32f+.45f*sin1(float(id))),b=y+3.75f-j*1.78f;
   if(!framewood::solid(a,b,14.94f)||(!(j%2)&&garden::gone(garden::manor+8*i+(s>0?4:0)+j/2)))continue;
   const float size=stalls[i]?.55f:.86f;
   if(habitat==7)for(int k=0;k<3;k++)put(a-.42f*s,b+.24f*k-.24f,west,south,15.01f,size*(.8f+.3f*rand1(id+k)),TAU*rand1(id+k+5),1,(j+k)%3?greens::Daisy:greens::Poppy,id*7+k);
   else for(int k=0;k<2;k++)put(a+.3f*k-.15f,b+.18f*sin1(k),west,south,15.01f,size*(.62f+.25f*rand1(id+k)),TAU*rand1(id+k+5),1,greens::Reeds,id*7+k);
  }
 }
}
// Reeds in a few stands along the rim of a natural pond, and lilies in its
// shallows. Most of the shore stays open for whoever comes to drink.
void shores(double west,double south){
 const float side=squares[Field];
 for(int k=0;k<4;k++){
  const float cx=float(west)+(k&1?side:0),cy=float(south)+(k&2?side:0);
  if(k&1&&fl(cx/ponds::step)==fl(float(west)/ponds::step)||k&2&&fl(cy/ponds::step)==fl(float(south)/ponds::step))continue;
  const auto *p=ponds::square(int(fl(cx/ponds::step)),int(fl(cy/ponds::step)));
  if(!p||ab(p->x-float(west)-side/2)>side/2+1.3f*p->r+1||ab(p->y-float(south)-side/2)>side/2+1.3f*p->r+1)continue;
  const U id=seed(p->i,p->j);const float snow=winterCover(p->x,p->y);
  // A round pond has one middle, a broken one has several.
  const int middles=mx(1,p->n),stands=p->reeds<.1f?0:2+int(3*rand1(id+31)+3*p->reeds*(p->n>0)),pads=p->reeds<.1f?0:int(p->r*(1+1.2f*p->reeds));
  auto middle=[&](int k){return p->n?p->b[k%middles]:ponds::Basin{0,0,p->r,false};};
  // Walk out from a middle to the waterline.
  auto rim=[&](const ponds::Basin &b,float a){
   float r=p->n?.5f*b.r:p->r;
   for(int q=0;q<(p->n?7:3);q++)r-=ponds::edge(*p,p->x+b.x+r*cos1(a),p->y+b.y+r*sin1(a));
   return r;
  };
  for(int n=0;n<stands*(p->n&&p->reeds>.6f?44:26);n++){
   const U h=hash(id+7*n);const int s=n%stands;const auto b=middle(s);
   const float a=TAU*(s+.6f*rand1(id+40+s))/stands+(.16f+(p->n?.15f+.6f*p->reeds:.2f)*rand1(id+50+s))*(rand1(h)+rand1(h+1)-1)*2;
   // Half a metre either way of it, and farther out where the water is shallow.
   const float r=rim(b,a)+1.3f*rand1(h+2)-.95f-(p->n?2.2f*mx(0,p->reeds-.6f)*sq(rand1(h+5)):0);
   const float x=p->x+b.x+r*cos1(a),y=p->y+b.y+r*sin1(a);
   if(p->n&&ab(ponds::edge(*p,x,y))>3)continue;
   if(modified(fl(x),fl(y))||sculpt::worked(fl(x),fl(y))||tracks::hit(x,y))continue;
   if(auto q=put(x,y,west,south,terrainZ(x,y)-.04f,.55f+.5f*rand1(h+3),TAU*rand1(h+4),1,Reeds,h))q->snow=.6f*snow;
  }
  for(int n=0;n<pads;n++){
   const U h=hash(id+7*n+3001);const auto b=middle(n%3);const float a=TAU*rand1(id+61+(p->n?n%3:0))+1.5f*(rand1(h)+rand1(h+1)-1),r=b.r*(.5f+.36f*rand1(h+2));
   const float x=p->x+b.x+r*cos1(a),y=p->y+b.y+r*sin1(a);
   if(ponds::edge(*p,x,y)>-1.4f||snow>.3f)continue;
   const float deep=waterDepth(x,y);
   if(deep>.3f)put(x,y,west,south,terrainZ(x,y)+deep+.01f,.8f+.6f*rand1(h+3),TAU*rand1(h+4),1,Lily,h);
  }
 }
}
// The player's beds. Illness shows in the colour, in spots and in how the
// leaves hang. Seeds and the loose soil stay with orchard::draw.
void garden(double west,double south){
 using orchard::plots;
 constexpr U ills[]={0,0x9b9779,0xbecf45,0xb08244,0xda9530,0x61402b,0x99b6b2,0xbcc78a};
 constexpr float marks[]={0,.75f,.45f,.55f,.6f,.96f,.8f,.5f},droops[]={0,.62f,.12f,.3f,.45f,.95f,.3f,.2f};
 for(int i=0;i<orchard::limit&&i<plots[0];i++){
  auto a=plots+1+8*i;const int issue=mx(0,mn(7,int(a[6])));
  if(a[4]<0||(a[4]<.04f&&issue!=5)||a[0]<west||a[1]<south||a[0]>=west+squares[Loose]||a[1]>=south+squares[Loose])continue;
  const U id=hash(U(fl(a[0]*16))*73856093u^U(fl(a[1]*16))*19349663u);
  const float z=terrainZ(a[0],a[1]);
  // A seed that is a field crop looks as it does in the field, a few to a bed.
  const int species=int(a[5]);const auto form=U(species)<64?orchard::forms[species]:orchard::Form{};
  const int kind=form.field?fieldPlants[form.field]:species%24,stems=form.field?form.stems:1;
  V tint=rgb(ills[issue]);float blend=marks[issue],droop=droops[issue];
  if(issue!=5&&climate::enabled){
   const auto c=climate::at(a[1],z,a[3]);
   const float dry=.65f*(1-c.growth),ice=.7f*c.frost;
   tint=mix(blend>0?tint:rgb(0xb89043),rgb(0xb89043),dry);tint=mix(tint,rgb(0x99b6b2),ice);
   blend=mx(blend,mx(dry,ice));
  }
  const float snow=.6f*winterCover(a[0],a[1],z);
  for(int j=0;j<stems;j++){
   const float b=a[7]*2+j*2.4f,r=stems>2||j?.13f:0;
   auto s=put(a[0]+r*cos1(b),a[1]+r*sin1(b),west,south,z+.02f,.94f+.14f*rand1(id+3+j),b,issue==5?mn(.5f,a[4]):a[4],kind,id+j);
   if(!s)break;
   s->tint=float(pack(tint)&0xffffff);s->blend=blend;s->state=(issue>1&&issue<5?issue:0)+mn(.96f,droop);s->snow=snow;
  }
 }
}
// Clumps that the herd eats in the pens, from the outside in.
void feed(double west,double south){
 for(int i=0;i<farmland::nFeed;i++){
  auto &f=farmland::feed[i];
  if(f.x<west-1||f.y<south-1||f.x>west+squares[Loose]+1||f.y>south+squares[Loose]+1||!farmland::standing(f.x,f.y))continue;
  for(int j=0;j<5;j++){
   const U id=seed(i*7+3,f.kind+j*31);const float b=j*TAU*.25f+rand1(i*5+1),r=j?.34f:0;
   const double x=f.x+r*cos1(b),y=f.y+r*sin1(b);
   put(x,y,west,south,terrainZ(x,y)-.02f,1.05f*(.82f+.3f*rand1(id+20)),TAU*rand1(id+1),sat(f.grown*(j?1.f+.2f*(j-1):1.8f)),fieldPlants[f.kind],id);
  }
 }
}
// Coral heads, their neighbours and the meadows between them (abyss.h).
void reef(double west,double south){
 constexpr U colors[]={0xec5554,0xffac45,0xbe70cf,0xe86797,0xf14f64,0x88b538,0x22d6ac,0xfa7040};
 constexpr float sizes[]={1.16f,1,1.12f,1.15f,1.1f};
 const int span=squares[Sea]/abyss::spacing,a=int(west/abyss::spacing),b=int(south/abyss::spacing);
 for(int j=0;j<span;j++)for(int i=0;i<span;i++){
  abyss::Colony c(a+i,b+j);const float bed=ocean::floor(c.x,c.y);
  if(bed> -1.2f||bed<=-95)continue;
  auto coral=[&](double x,double y,float z,U id,float h,int rank){
   const int kind=hash(id)%5;
   if(filled>=most)return;
   auto &s=sites[filled++];s={};s.x=float(x-west);s.y=float(y-south);s.z=z;s.k=h*sizes[kind];s.turn=TAU*rand1(id+4);s.grown=1;s.kind=Coral+kind;
   s.rank=rank+rand1(id);s.tint=float(pack(rgb(colors[id%8])*(.85f+.25f*rand1(id+6)))&0xffffff);s.blend=.93f;
  };
  if(c.coralHead(bed)){
   const float k=c.scale(bed),turn=rand1(c.id+4)*TAU;
   coral(c.x,c.y,bed+.455f*k,c.id,k,0);
   for(int n=0;n<3;n++){
    const float t=turn+n*2.11f,v=k*(.57f+.38f*rand1(c.id+n*3)),w=turn+2.09f*n;
    if(rand1(c.id+n+12)>.47f)coral(c.x+.93f*k*cos1(t),c.y+.93f*k*sin1(t),bed-.09f*k+.47f*v,hash(c.id+n+2),.64f*v,1);
    coral(c.x+.59f*k*cos1(w),c.y+.59f*k*sin1(w),bed+.35f*k,hash(c.id+91*(n+1)),k*.53f,2);
   }
  }else if(c.chance<.62f)for(int n=0;n<4&&filled<most;n++){
   const U id=hash(c.id+n*57);const float t=TAU*rand1(id),r=n?.35f+.9f*rand1(id+1):0,h=.53f+1.41f*rand1(c.id+41);
   const double x=c.x+r*cos1(t),y=c.y+r*sin1(t);
   auto &s=sites[filled++];s={};s.x=float(x-west);s.y=float(y-south);s.z=ocean::floor(x,y);s.k=h*(.7f+.4f*rand1(id+2));s.turn=t;s.grown=1;s.kind=SeaGrass;s.rank=n*.25f+.25f*rand1(id+3);
   s.tint=float(pack(mix(rgb(0x49ad71),rgb(0xaab141),rand1(c.id+57)))&0xffffff);s.blend=.6f;
  }
 }
}
void cushions(double west,double south);
API(greensFill) int fillSquare(int layer,int i,int j){
 filled=0;current=layer;
 const double west=double(i)*side(layer),south=double(j)*side(layer);
 if(layer==Sea){if(coastReady&&!planet::id)reef(west,south);return filled;}
 if(planet::id)return 0;
 if(layer==Loose){garden(west,south);feed(west,south);cushions(west,south);}
 else {if(farmland::site>=0)farm(west,south);zoo(west,south);if(ponds::on)shores(west,south);}
 return filled;
}
// Is there anything in reach that needs a list?
API(greensField) int fields(double x,double y,float r){
 if(planet::id||h>90)return 0;
 const float u=float(y-farmland::Y0),v=float(x-farmland::X0);
 return (farmland::site>=0&&u>-r&&u<farmland::length+r&&ab(v)<farmland::width+r)||ponds::within(x,y,r)||(sanctuary::open()&&sq(x-280)+sq(y)<sq(220+r));
}
API(greensLoose) int loose(){return h<90&&(orchard::plots[0]>0||farmland::nFeed>0||commons::size>0);}
// The round bushes and flower cushions of buildings, pens and town gardens.
// Their colour comes from the plan (commons.h). Crowns wider than this stay as
// they are, and so do the grey stones and flat moss that share the style.
bool cushion(const framewood::Timber &q){
 if(q.style!=commons::Foliage||mx(q.w,q.t)>=1.35f||q.length<1.1f*mx(q.w,q.t)||q.lost())return false;
 const V c=rgb(q.tint);const float top=mx(c.x,mx(c.y,c.z));
 return top-mn(c.x,mn(c.y,c.z))>.22f*top;
}
void cushions(double west,double south){
 for(int i=0;i<commons::size;i++){
  auto &q=commons::parts[i];
  if(q.center.x<west||q.center.y<south||q.center.x>=west+squares[Loose]||q.center.y>=south+squares[Loose]||!cushion(q))continue;
  const V c=rgb(q.tint);const float k=(q.w+q.t+.5f*q.length)/3;const U id=hash(U(i)*7919u);
  if(auto s=put(q.center.x,q.center.y,west,south,q.center.z,k,TAU*rand1(id),1,c.y>mx(c.x,c.z)*1.04f?Clipped:Blossom,id)){
   s->tint=float(pack(c)&0xffffff);s->blend=.85f;s->snow=.8f*winterCover(q.center.x,q.center.y,q.center.z);
  }
 }
}
// One number for each of the 16 by 16 loose squares from (i, j) on. It is zero
// where nothing grows, and changes with what grows there. One pass over the
// beds serves them all.
API(greensAround) U* around(int i,int j){
 static U stamps[256];
 for(auto &v:stamps)v=0;
 auto mark=[&](double x,double y,U v){
  const int a=fl(x/squares[Loose])-i,b=fl(y/squares[Loose])-j;
  if(a>=0&&b>=0&&a<16&&b<16)stamps[a+16*b]+=hash(v)|1;
 };
 const U season=U(int(24*snowSeason()));
 for(int n=0;n<orchard::limit&&n<orchard::plots[0];n++){
  auto p=orchard::plots+1+8*n;
  if(p[4]>=0)mark(p[0],p[1],U(n)*4099u^U(int(p[4]*200))<<13^U(int(p[6]))<<9^U(int(p[5]))<<4^season<<22);
 }
 for(int n=0;n<farmland::nFeed;n++){
  auto &f=farmland::feed[n];
  const U v=U(n)*7919u^U(int(f.grown*60))<<12^U(f.kind)<<4^season<<22;
  // A clump at the edge reaches into the next square.
  for(int k=0;k<4;k++){const double x=f.x+(k&1?1:-1),y=f.y+(k&2?1:-1);mark(x,y,v+k);}
 }
 for(int n=0;n<commons::size;n++){auto &q=commons::parts[n];if(cushion(q))mark(q.center.x,q.center.y,U(n)*104729u^q.tint^season<<22);}
 return stamps;
}
// Changes when plants of this square may have been picked, driven flat, dug
// up, burnt or snowed on.
API(greensStamp) U squareStamp(int i,int j){
 return hash(farmland::touched[farmland::patch(i,j)]*131u^revision*977u^U(tracks::entries+tracks::pointer+tracks::serial*131)<<9^U(int(12*snowSeason()))<<3^U(farmland::site+2)<<24^grove::woodStamp*31u);
}
// What the shader needs to light the sea floor as dive::illuminate does.
API(diveLight) float* diveLamp(){
 static float a[16];
 a[0]=dive::daylight;a[1]=dive::lit;a[2]=dive::flood;a[3]=dive::active;
 for(int k=0;k<4;k++){const V v=k==0?dive::lamp:k==1?dive::r:k==2?dive::u:dive::f;a[4+k*3]=v.x;a[5+k*3]=v.y;a[6+k*3]=v.z;}
 return a;
}
}
