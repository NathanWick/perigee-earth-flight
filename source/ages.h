// How anything in the world looks at a date. Every natural or built thing is
// a kind, a stable number and the day it began. Its state follows from those
// and the world's date alone, so a jump of a century costs one evaluation.
// There is no list of things to step, and nothing here is saved.
float dryland(float,float);
namespace ages {
constexpr float year=365.2425f;
enum Kind {Grass,Shrub,Tree,Stone,Timber,Painted,Asphalt,Marking,River,Iron,Coachwork,Cloth,Masonry,kinds};
// The one table. Lifetimes are in years, different for each individual:
// least+extra*random. A living kind starts again at the end of its life and
// everything else ends there. Its shape holds for the share `whole`, then
// goes. The surface turns to `bare` halfway in `soon` years, up to `most`.
struct Nature {float least,extra;int salt;bool renews;float whole,soon,most;U bare;float moss;};
constexpr Nature table[kinds]={
 {60/year,260/year,47,true},                             // Grass
 {3,12,47,true},                                         // Shrub
 {78,55,814,true},                                       // Tree
 {320,1300,1321,false,0,160,.30f,0xaeb09c,.62f},         // Stone
 {110,120,1322,false,.55f,16,.86f,0x958f84,.34f},        // Timber
 {90,110,1323,false,.55f,45,.55f,0x9a958a,.20f},         // Painted
 {70,90,1324,false,.32f,14,.75f,0x77776f,.10f},          // Asphalt
 {14,22,1325,false,.10f,12,.60f,0x8f8f86,0},             // Marking
 {1100,0,1326,true},                                     // River: a bend travels its own length
 {90,100,1327,false,.72f,34,.96f,0x6e4430,0},            // Iron: posts, signals, bins
 {48,70,1328,false,.66f,20,.84f,0x623a28,0},             // Coachwork: a car left at the kerb
 {30,40,1329,false,.60f,9,.90f,0xa39d8d,.16f},           // Cloth: canopies and painted boards
 {900,900,1330,false,.60f,70,.62f,0x6d685d,.75f}         // Masonry: tall walls, streaked by soot and rain
};
float phase(float elapsed,float period){
 float cycles=elapsed/period;
 return cycles-fl(cycles);
}
float life(Kind kind,U id){auto &n=table[kind];return n.least+n.extra*rand1(id+n.salt);}
struct State {float years,share,left;};
// Lasting things show a new date once a month, so meshes of whole towns are
// not rebuilt for every day that passes when time runs fast.
constexpr int month=30;
int shown(){return regions::day/month;}
// Age of anything that began on that world day, in years.
float since(float born){return mx(0,shown()*month-born)/year;}
// `born` is a world day. The shared date is regions::day.
State at(Kind kind,U id,float born=0){
 auto &n=table[kind];
 float span=life(kind,id),years=since(born);
 if(n.renews){float p=phase((regions::day-born)/year,span);return {p*span,p,1};}
 float share=mn(1,years/span),rest=1-sat((share-n.whole)/(1-n.whole));
 // Weather takes an even skin off a solid, so size goes slowly at first.
 float q=root(root(rest));
 return {years,share,q*root(q)};
}
// Colour after those years. Moss needs moisture and builds up over decades.
V worn(V fresh,Kind kind,float years,float damp,float vary=.5f){
 if(years<=0)return fresh;
 auto &n=table[kind];
 V c=mix(fresh,rgb(n.bare)*(.90f+.20f*vary),n.most*years/(years+n.soon));
 float moss=n.moss*damp*years/(years+70)*sm(.18f,.85f,vary);
 return mix(c,rgb(0x5f7a3a)*(.85f+.3f*vary),moss);
}
// What the surface turns into, moss included, and how much of it has. For a
// drawer that lays the change on in patches of its own.
struct Skin {V bare;float worn;};
Skin skin(Kind kind,float years,float damp,float vary){
 auto &n=table[kind];
 const float moss=n.moss*damp*years/(years+70)*sm(.18f,.85f,vary);
 return {mix(rgb(n.bare)*(.90f+.20f*vary),rgb(0x5f7a3a)*(.85f+.3f*vary),moss),n.most*years/(years+n.soon)};
}
// The same for one thing standing at x,y since the world began.
V weathered(V fresh,Kind kind,U id,float x,float y){
 return shown()?worn(fresh,kind,since(0),1-dryland(x,y),rand1(id+1331)):fresh;
}
// A drawer of many parts names the material once and the shared timber
// models pick it up. Outside a scope wood keeps the colour it was given.
struct Coat {Kind kind;float years,damp,vary;} coat={Timber,0,0,.5f};
struct Wearing {
 Coat old;
 Wearing(Kind kind,U id,float damp,float born=0):old(coat){coat={kind,since(born),damp,rand1(id+1331)};}
 ~Wearing(){coat=old;}
};
V worn(V fresh){return worn(fresh,coat.kind,coat.years,coat.damp,coat.vary);}
// Every road opened on the world's first day. Its deck keeps bearing load at
// any age: only the surface breaks up and lets the ground show through.
State slab(U id){return at(Asphalt,id);}
float overgrown(){return shown()?sm(.18f,.8f,since(0)/160):0;}
// Where grass has come up through an old road.
bool reclaimed(float x,float y){return shown()&&rand1(seed(fl(x*.7f),fl(y*.7f))+1341)<.85f*overgrown();}
// Rivers are redrawn once every few years of world time, because the valley
// moves with the water. Every bend shares one clock, so the drawn chart needs
// a single number. The first day's courses are the surveyed ones.
constexpr int span=1826;
bool rivers=false;
int stage(){return rivers?regions::day/span:0;}
void flow(){
 int step=stage();
 if(step==watershed::stage)return;
 watershed::move(step,TAU*(step*span/year)/table[River].least);
 drawn::epoch++;++revision;
}
float result[4];
API(ageOf) float* ageOf(int kind,U id,float born){
 if(U(kind)>=kinds)return nullptr;
 State s=at(Kind(kind),id,born);
 result[0]=s.years;result[1]=s.share;result[2]=s.left;result[3]=life(Kind(kind),id);
 return result;
}
}
