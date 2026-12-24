// Water and damp ground in block 6 of the save, eight metres at a time instead
// of metre by metre. Damp ground takes one row: its metres and the time it has
// left. Water takes two more: its metres, its volume and its age. Level water
// needs only its head, because the bed gives back every depth. Water on the
// move adds the shape of its surface, twelve metres to a row, and the volume
// sets the scale. Older files have a row for each metre and are
// still read (k==6 in watersave.h). Their third word is a depth and never
// negative, so the kinds below tell the two apart. Every row keeps its address
// and every word is a whole number under 2^24 or a plain measure, so the checks
// on a world file in world-vault.js hold for both.
namespace sheets {
using Mask=unsigned long long;
enum Kind {Damp=-1,Level=-2,Moving=-3};
constexpr float even=.003f; // Water this close to one head is level.
struct Bits {float a,b,c;};
Bits split(Mask m){return {float(U(m&0x3fffff)),float(U(m>>22&0x1fffff)),float(U(m>>43))};}
// The compiler drops tests for NaN, so look at the bits.
bool sound(float v){U b;memcpy(&b,&v,4);return (b&0x7f800000)!=0x7f800000;}
bool whole(float v){return sound(v)&&v>=0&&v<16777216;}
Mask join(float a,float b,float c){return Mask(a)|Mask(b)<<22|Mask(c)<<43;}
// A depth against the deepest one: 4 bits of halving, 8 of fraction.
U pack(float d,float deepest){
 float v=d/deepest;int e=0;
 while(v<1&&e<15){v*=2;e++;}
 return U(e)<<8|U(mx(0,mn(255,int((v-1)*256+.5f))));
}
float unpack(U v){
 float d=1+(v&255)*(1.f/256);
 for(int e=v>>8;e>0;e--)d*=.5f;
 return d;
}
// A page from before these rows can't read them, and would save the world again
// without its flood. So this build reads both kinds and still writes a row for
// each metre. Once it is live, no page can load that doesn't know the new rows,
// and the next build can set this to true and drop byMetre().
bool dated=false;
API(datedFloods) void writeDated(int on){dated=on;}
int byMetre(){
 int len=0;
 for(int j=0;j<flood::used*64;j++){
  auto &p=flood::pool[j];auto &a=flood::patches[j>>6];
  const float soil=flood::damp(j)?flood::film*sat(flood::dampLeft(a)/a.fade):0;
  if(p.water<=0&&!p.natural&&!soil)continue;
  rows[len++]={a.x*8+(j&7),a.y*8+((j>>3)&7),p.water,p.u,p.v,p.natural,p.deep?1.f+p.age:-p.age,soil};
 }
 return len;
}
// The release that the water of each metre came from, after those of block 7.
int namesByMetre(int len){
 for(int i=0;i<flood::used*64&&len<capacity;i++){
  auto &p=flood::pool[i];if(!p.origin||!p.water)continue;
  auto &a=flood::patches[i>>6];
  int run=1;
  while((i+run)%8&&flood::pool[i+run].origin==p.origin&&flood::pool[i+run].water)run++;
  rows[len++]={a.x*8+(i&7),a.y*8+((i>>3)&7),-2,float(p.origin),float(run)};
  i+=run-1;
 }
 return len;
}
int write(){
 if(!dated)return byMetre();
 int len=0;
 for(int i=0;i<flood::used;i++){
  auto &a=flood::patches[i];auto *p=flood::pool+i*64;
  const int x=a.x*8,y=a.y*8;
  Mask wet=0,natural=0,old=0;
  double volume=0;float low=1e9f,high=-1e9f,deepest=0,age[2]={};int n[2]={};
  int count[flood::maxOrigins+1]={},origin=0;
  for(int k=0;k<64;k++){
   auto &q=p[k];
   if(q.natural)natural|=1ull<<k;
   if(!(q.water>0))continue;
   const float head=flood::height(i*64+k)+q.water;
   const bool rested=q.age>=flood::poolTime;
   wet|=1ull<<k;volume+=q.water;deepest=mx(deepest,q.water);
   if(rested)old|=1ull<<k;
   n[rested]++;age[rested]+=q.age;
   low=mn(low,head);high=mx(high,head);
   // One name for eight metres: the release that most of them came from.
   if(q.origin&&++count[q.origin]>count[origin])origin=q.origin;
  }
  if(!wet&&!natural&&!a.damp)continue;
  const Kind kind=!wet&&!natural?Damp:!wet||high-low<even?Level:Moving;
  const Bits d=split(a.damp),w=split(wet),l=split(natural),o=split(old);
  rows[len++]={x,y,float(kind),flood::dampLeft(a),a.fade,d.a,d.b,d.c};
  if(kind==Damp)continue;
  const int young=n[0]?int(4*age[0]/n[0]):0,rested=n[1]?int(4*(age[1]/n[1]-flood::poolTime)):0;
  rows[len++]={x,y,w.a,w.b,w.c,l.a,l.b,l.c};
  rows[len++]={x,y,wet?.5f*(low+high):0,float(volume),float(origin<<16|int(mn(255,rested))<<8|int(mn(239,young))),o.a,o.b,o.c};
  if(kind!=Moving)continue;
  int at=0;
  for(int k=0;k<64;k++){
   if(!(wet>>k&1))continue;
   if(!(at%12))rows[len++]={x,y};
   float &word=(&rows[len-1].a)[at/2%6];
   word+=float(pack(p[k].water,deepest)<<(at&1?12:0));
   at++;
  }
 }
 return len;
}
bool packed(int len){return len&&rows[0].a<0;}
int read(int len){
 for(int j=0;j<len;){
  const Row h=rows[j++];
  const int kind=sound(h.a)?int(h.a):0,x=h.x,y=h.y;
  if(kind<Moving||kind>Damp||x&7||y&7||x< -30000000||x>30000000||y< -16000000||y>16000000||
     !sound(h.b)||!sound(h.c)||h.b<0||h.c>1e6f||h.b>h.c||!whole(h.d)||!whole(h.e)||!whole(h.f))return 0;
  const int first=flood::id(x,y,true);if(first<0)return 0;
  auto &a=flood::patches[first>>6];
  a.stamp=epoch+1;
  if(h.b>0){a.damp=join(h.d,h.e,h.f);a.fade=h.c;a.dries=flood::era+h.b;flood::drying|=a.damp!=0;}
  if(kind==Damp)continue;
  if(j+2>len)return 0;
  const Row m=rows[j++],q=rows[j++];
  if(!whole(m.a)||!whole(m.b)||!whole(m.c)||!whole(m.d)||!whole(m.e)||!whole(m.f)||
     !sound(q.a)||ab(q.a)>20000||!sound(q.b)||q.b<0||q.b>6.4e7f||!whole(q.c)||!whole(q.d)||!whole(q.e)||!whole(q.f))return 0;
  const Mask wet=join(m.a,m.b,m.c),natural=join(m.d,m.e,m.f),old=join(q.d,q.e,q.f);
  const int marks=int(q.c),origin=mn(marks>>16,int(flood::maxOrigins));
  auto *p=flood::pool+first;
  double sum=0;int at=0;
  for(int k=0;k<64;k++){
   if(natural>>k&1){p[k].natural=flood::standingDepth(x+(k&7),y+(k>>3));p[k].ready=false;}
   if(!(wet>>k&1))continue;
   if(kind==Moving){
    if(!(at%12)&&j++>=len)return 0;
    const float word=(&rows[j-1].a)[at/2%6];if(!whole(word))return 0;
    p[k].water=unpack(U(word)>>(at&1?12:0)&4095);
    at++;
   }else p[k].water=mx(1e-6f,q.a-flood::height(first+k));
   sum+=p[k].water;
  }
  // The volume decides. Should a newer build have moved the bed a little, the
  // same water still lies on the same metres.
  const float share=sum>0?q.b/float(sum):0;
  for(int k=0;k<64;k++){
   auto &c=p[k];const bool lake=natural>>k&1;
   if(!(wet>>k&1)&&!lake)continue;
   c.water*=share;c.origin=c.water>0?origin:0;
   c.age=old>>k&1?mn(flood::soakTime,flood::poolTime+(marks>>8&255)*.25f):(marks&255)*.25f;
   flood::checkFilms|=c.water>0;
   if(!c.deep&&(lake||c.water>.22f||(c.age>=flood::poolTime&&c.water>flood::film))){
    c.deep=true;flood::lakeCells[flood::lakeCount++]=first+k;flood::regroup=true;
   }
   if(!c.natural&&c.water>0)flood::list(first+k);
  }
 }
 return 1;
}
// The damp of one metre in an older file, which kept no dates. How fast this
// ground dries can only be asked once all the water lies on it again: the kind
// of ground is read through the water, and half a flood gives a wrong answer
// that would stay. Until then it counts as a mild meadow.
bool undated;
void older(int k,float depth){
 auto &a=flood::patches[k>>6];
 a.fade=flood::dryTime;a.damp|=1ull<<(k&63);
 a.dries=mx(a.dries,flood::era+a.fade*mn(1,depth/flood::film));
 flood::drying=undated=true;
}
void settle(){
 if(undated)for(int i=0;i<flood::used;i++){
  auto &a=flood::patches[i];if(!a.damp)continue;
  const float real=flood::dryTime*ground::damp(a.x*8+4,a.y*8+4);
  a.dries=flood::era+flood::dampLeft(a)*real/a.fade;a.fade=real;
 }
 undated=false;
 // Names come with block 7. Water without one has no known release.
 for(int i=0;i<flood::used*64;i++)if(flood::pool[i].origin>flood::originCount)flood::pool[i].origin=0;
}
}
