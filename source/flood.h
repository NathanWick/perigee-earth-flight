// One metre per sample. The 161 m inspection map is a window, not a
// boundary. Allocate 8 m squares along the actual path of the water.
namespace flood {
constexpr int width=161,half=width/2,total=width*width,capacity=2048;
struct Cell{
 float base,water,delta,u,v,support;
 U revision;
 bool wall,surveyed,wet,listed;
};
struct Patch{int x,y,next;U stamp;};
Patch patches[capacity];
Cell pool[capacity*64];
int chain[4096],used,active[capacity*64],size;
struct Source{int x,y;float radius,amount,perTick;};
Source sources[12];
int ox,oy,count,quiet;
bool on,awake,limited;
float time;double escaped;
U lastEdit;
int id(int x,int y,bool create=false){
 if(!on)return -1;
 int u=x>>3,v=y>>3,local=(y&7)*8+(x&7);
 int &slot=chain[seed(u,v)&4095];
 for(int p=slot;p;p=patches[p-1].next){
  auto &a=patches[p-1];
  if(a.x==u&&a.y==v)return (p-1)*64+local;
 }
 if(!create)return -1;
 if(used>=capacity){limited=true;return -1;}
 patches[used]={u,v,slot,0};
 slot=++used;
 return (used-1)*64+local;
}
bool near(float x,float y,float radius=100){
 if(!on)return false;
 for(int i=0;i<used;i++){
  auto &a=patches[i];
  if(ab(x-(a.x*8+4))<=radius+4&&ab(y-(a.y*8+4))<=radius+4)return true;
 }
 return false;
}
U stamp(int x,int y){
 int k=id(x,y);
 return k<0?0:patches[k>>6].stamp;
}
void list(int k){
 if(pool[k].listed)return;
 active[size++]=k;pool[k].listed=true;
}
void wake(){awake=true;quiet=0;}
void levelChanged(int x,int y){
 if(!on||awake)return;
 // A dam or river can keep receding after the original edit.
 if(id(x,y)>=0){wake();return;}
 for(int j=0;j<4;j++)if(id(x+dx[j],y+dy[j])>=0){wake();return;}
}
API(floodLimited) int full(){return limited;}
API(clearFlood) void clearFlood(){
 passage::clearDose();
 if(!on)return;
 on=awake=limited=false;count=quiet=0;time=escaped=0;
 memset(pool,0,used*64*sizeof(Cell));memset(chain,0,sizeof chain);
 size=used=0;stored=false;++epoch;
}
float height(int x,int y,Cell &p){
 if(p.revision!=revision){
  p.revision=revision;p.surveyed=false;
  auto *c=lookup(x,y);
  p.wall=c&&c->top>c->base;
  p.base=c?float(c->top):terrainZ(x,y);
 }
 int i=tiles?index(x,y):-1;
 return p.support=i>=0?cells[i].level:p.base;
}
float height(int k){
 auto &a=patches[k>>6];
 return height(8*a.x+(k&7),8*a.y+((k>>3)&7),pool[k]);
}
float volume(int k){return k<0?0:pool[k].water;}
API(floodAt) float water(int x,int y){return volume(id(x,y));}
API(floodVolume) float remaining(){
 if(!on)return 0;
 double sum=passage::volume();
 for(int j=0;j<used*64;j++)sum+=pool[j].water;
 return sum;
}
API(floodOut) float outflow(){return escaped;}
Cell patch[total];
API(floodNear) int nearby(int x,int y){return near(x,y,70);}
API(floodFocus) void focus(int x,int y){
 if(!on||ab(float(x))>30000000||ab(float(y))>11000000)return;
 if(ox==x-half&&oy==y-half)return;
 ox=x-half;oy=y-half;
 memset(patch,0,sizeof patch);
}
// A tin holds 12 L. Deposit into the actual wet cell rather than rounding
// a hand pour up to an entire cubic metre or scaling a flood footprint.
constexpr float tin=.012f;
API(spillTin) int spillTin(int x,int y){
 if(ab(float(x))>30000000||ab(float(y))>11000000||modified(x,y))return 0;
 if(!on){on=true;focus(x,y);}
 int k=id(x,y,true);if(k<0)return 0;
 height(k);list(k);pool[k].water+=tin;patches[k>>6].stamp=++epoch;wake();
 return 1;
}
API(scoopTin) int scoopTin(int x,int y){
 int k=id(x,y);
 if(k<0||pool[k].water<tin)return 0;
 pool[k].water-=tin;patches[k>>6].stamp=++epoch;wake();return 1;
}
float releaseRate(int amount){return amount/(amount<=120?52.f:amount<=700?92.f:132.f);}
API(pourWater) int pour(int x,int y,int amount){
 if(count>=12||amount<1||amount>3000||ab(float(x))>30000000||ab(float(y))>11000000)return 0;
 float r=amount<=120?2.5f:amount<=700?5.f:9.f;
 if(!on){on=true;ox=x;oy=y;focus(x,y);}
 // Reserve the full footprint before accepting any part of a dose.
 for(int j=-int(r);j<=int(r);j++)for(int i=-int(r);i<=int(r);i++)
  if(id(x+i,y+j,true)<0)return 0;
 if(ab(x-ox-half)>half-18||ab(y-oy-half)>half-18)focus(x,y);
 sources[count++]={x,y,r,float(amount),releaseRate(amount)};
 wake();
 return 1;
}
// Emit a short broad cascade. Normalize even next to a wall, skipping
// solid parapets rather than building a column of water on their tops.
void emit(){
 for(int j=count-1;j>=0;j--){
  auto &s=sources[j];
  float rate=mn(s.amount,s.perTick),norm=0;
  int reach=int(s.radius);
  auto weight=[&](int u,int v){return mx(0,1-(u*u+v*v)/sq(s.radius));};
  for(int v=-reach;v<=reach;v++)for(int u=-reach;u<=reach;u++){
   int k=id(s.x+u,s.y+v);height(k);
   if(!pool[k].wall)norm+=weight(u,v);
  }
  for(int v=-reach;v<=reach;v++)for(int u=-reach;u<=reach;u++){
   int k=id(s.x+u,s.y+v);auto &p=pool[k];
   if(!p.wall&&norm>0&&weight(u,v)>0){list(k);p.water+=rate*weight(u,v)/norm;patches[k>>6].stamp=epoch+1;}
  }
  if(!norm)escaped+=rate;
  s.amount-=rate;
  if(s.amount<.0001f)s=sources[--count];
 }
}
// A moving solid displaces finite pours, too. Relax only the affected
// columns and their downhill faces. Transfer equal volumes, stop at
// intact banks, and leave ordinary transport to the next fixed tick.
void rebed(){
 if(!on||!size)return;
 int n=0;
 static int work[capacity*64];
 static float ceiling[capacity*64];
 for(int i=0;i<size;i++){
  int k=active[i];auto &p=pool[k];
  float old=p.support,base=p.base;
  if(height(k)<=old+.0001f||p.base<=base+.0001f)continue;
  ceiling[k]=old+p.water;
  work[n++]=k;
 }
 if(!n)return;
 for(int round=0;round<24;round++){
  bool moved=false;
  for(int i=0;i<n;i++){
   int k=work[i];auto &a=patches[k>>6];auto &p=pool[k];
   float z=p.support+p.water,excess=mn(p.water,z-ceiling[k]);
   if(excess<.000001f)continue;
   int x=a.x*8+(k&7),y=a.y*8+((k>>3)&7);
   float sum=0,w[4];int to[4];
   for(int j=0;j<4;j++){
    int b=to[j]=id(x+dx[j],y+dy[j],true);
    w[j]=b<0?0:mx(0,z-height(b)-pool[b].water);
    sum+=w[j];
   }
   if(sum<=.00001f)continue;
   float scale=mn(.19f,excess/sum);
   for(int j=0;j<4;j++)if(w[j]>0){
    int b=to[j];list(b);
    float flux=w[j]*scale;
    p.delta-=flux;pool[b].delta+=flux;
    patches[b>>6].stamp=patches[k>>6].stamp=epoch+1;
   }
   moved=true;
  }
  if(!moved)break;
  for(int i=0;i<size;i++){
   auto &p=pool[active[i]];
   p.water=mx(0,p.water+p.delta);p.delta=0;
  }
 }
 ++epoch;wake();
}
// Equal-and-opposite volume exchange across a one-metre open face.
float transfer(float depth,float drop){
 if(drop<=.00002f)return 0;
 return mn(.119f*drop,mn(.24f*depth,root(19.62f*mx(depth,drop))*depth/30));
}
// A finite release joins the receiving river or sea. Regulated pools,
// excavated channels and a temporarily dry riverbed still hold their dose.
bool receiving(int k,int x,int y){
 auto &p=pool[k];
 if(p.wall||modified(x,y)||index(x,y)>=0)return false;
 if(!p.surveyed){
  float soil=land(x,y);
  p.wet=bankMeter(x,y,soil)<0;p.surveyed=true;
 }
 if(!p.wet||river::lake::surface(x,y)>dry)return false;
 float soil=land(x,y);
 if(soil<.12f)return true;
 auto b=habitat(x,y);
 if(reach::streamId(b)<0&&(!district::ready||district::at(x,y).reach<0))return false;
 float blend=0,edge=0;
 return !reach::near(x,y)||reach::at(x,y,blend,edge)*blend<.99f;
}
bool tick(){
 emit();
 // Read old heads for all four faces, then apply equal and opposite
 // transfers together. New receivers start donating on the next tick.
 const int donors=size;
 float moved=0;
 for(int i=0;i<donors;i++){
  int k=active[i];auto &p=pool[k];float d=p.water;
  p.u=p.v=0;
  if(d<.000001f)continue;
  auto &a=patches[k>>6];
  int u=k&7,v=(k>>3)&7;
  float z=height(k);
  if(receiving(k,a.x*8+u,a.y*8+v)){
   p.delta-=d;escaped+=d;moved+=d;continue;
  }
  for(int j=0;j<4;j++){
   int x=u+dx[j],y=v+dy[j];
   int b=U(x)<8&&U(y)<8?(k&~63)+8*y+x:id(a.x*8+x,a.y*8+y,true);
   if(b<0)continue; // Budget boundary is closed. Never erase a pool.
   auto &q=pool[b];
   // Subtract terrain before adding depth to keep thin films at high altitude.
   float dh=(z-height(b))+(d-q.water);
   if(dh<=.00002f)continue;
   float flux=transfer(d,dh);
   p.delta-=flux;q.delta+=flux;list(b);moved+=flux;
   p.u+=dx[j]*flux;p.v+=dy[j]*flux;
  }
 }
 int n=0;
 for(int i=0;i<size;i++){
  int k=active[i];auto &p=pool[k];
  if(p.delta){
   patches[k>>6].stamp=epoch+1;
   p.water=mx(0,p.water+p.delta);p.delta=0;
  }
  if(p.water>=.000001f)active[n++]=k;
  else p.listed=false; // retain even a dormant film in the volume ledger
 }
 size=n;
 // Steady flow through a chain of cells can have almost no *net*
 // change per cell. Sleep only when face transport has also stopped.
 quiet=count||moved>.000025f?0:quiet+1;
 return quiet<30;
}
void advance(float dt){
 if(!on)return;
 if(lastEdit!=revision){lastEdit=revision;wake();}
 if(!awake)return;
 time+=mn(.35f,mx(0,dt));
 if(time<1.f/30)return;
 while(time>=1.f/30&&awake){time-=1.f/30;awake=tick();}
 if(!awake)time=0;
 stored=false;++epoch;
}
V velocity(int x,int y){
 int k=id(x,y);if(k<0||!awake)return {};
 auto &p=pool[k];
 if(p.water<.001f)return {};
 return V{p.u,p.v,0}*(30/mx(.025f,p.water));
}
float survey(int k){
 return height(ox+k%width,oy+k/width,patch[k]);
}
// North-up readout. Survey a few rows at a time, reusing physics samples.
U raster[total];
API(floodMap) U* map(int start,int rows){
 if(!on)return nullptr;
 update();
 for(int j=mx(0,start);j<mn(width,start+mn(rows,width));j++)for(int i=0;i<width;i++){
  int k=(width-1-j)*width+i;
  float z=survey(k),slope=0;
  if(i&&j)slope=survey(k-1)+survey(k+width)-2*z;
  auto &p=patch[k];
  int a=index(ox+i,oy+width-1-j);
  float d=a<0?0:cells[a].level-cells[a].bed;
  if(a<0&&!p.wall){
   if(!p.surveyed){
    int x=ox+i,y=oy+width-1-j;
    p.wet=bankMeter(x,y,land(x,y))<0;
    p.surveyed=true;
   }
   d=p.wet?1:0;
  }
  float g=mn(158,mx(32,78+slope*55));
  U c=p.wall?0x91caff:d>.005f?0x814422:U(g*.73f)+(U(g)<<8)+(U(g*.93f)<<16);
  p.water=water(ox+i,oy+width-1-j)+passage::mapDepth(ox+i,oy+width-1-j);
  if(p.water>.003f){
   float a=sat(p.water*.73f);
   c=U(68-46*a)+(U(241-125*a)<<8)+(252<<16);
  }
  raster[j*width+i]=c|0xff000000;
 }
 return raster;
}
}

