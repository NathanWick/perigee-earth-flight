// A local finite volume experiment on top of the permanent drainage solution.
// One square metre per sample. An excess depth of one metre is one cubic metre.
// Slots are terrain samples, not journal entries. They survive an undo.
namespace flood {
constexpr int width=161,half=width/2,total=width*width;
constexpr int step[]={1,-1,width,-width};
struct Cell{
 float base,water,delta,u,v;
 U revision;
 bool wall,surveyed,wet;
};
Cell patch[total];
struct Source{int x,y;float radius,amount,perTick;};
Source sources[12];
int ox,oy,count,quiet;
bool on,awake;
float time,escaped;
U generation,lastEdit;
int id(int x,int y){
 if(!on||U(x-ox)>=width||U(y-oy)>=width)return -1;
 return (y-oy)*width+x-ox;
}
bool inside(int k){return k>width&&k<total-width&&k%width&&k%width<width-1;}
void invalidate(){
 stored=false;
 // Include old bounds in invalidation when the local patch is moved.
 generation=++epoch;
}
API(clearFlood) void clearFlood(){
 if(!on)return;
 on=awake=false;count=quiet=0;time=escaped=0;
 memset(patch,0,sizeof patch);
 invalidate();
}
float height(int k){
 auto &p=patch[k];
 int x=ox+k%width,y=oy+k/width;
 if(p.revision!=revision){
  p.revision=revision;p.surveyed=false;
  auto *c=lookup(x,y);
  p.wall=c&&c->top>c->base;
  p.base=c?float(c->top):terrainZ(x,y);
 }
 int i=tiles?index(x,y):-1;
 return i>=0?cells[i].level:p.base;
}
float volume(int k){return k<0?0:patch[k].water;}
API(floodAt) float water(int x,int y){return volume(id(x,y));}
API(floodVolume) float remaining(){
 if(!on)return 0;
 double sum=0;
 for(auto &p:patch)sum+=p.water;
 return sum;
}
API(floodOut) float outflow(){return escaped;}
API(pourWater) int pour(int x,int y,int amount){
 if(count>=12||amount<1||amount>3000||ab(float(x))>30000000||ab(float(y))>11000000)return 0;
 if(on&&(ab(x-ox-half)>half-18||ab(y-oy-half)>half-18))clearFlood();
 if(!on){ox=x-half;oy=y-half;on=true;}
 float r=amount<=120?2.5f:amount<=700?5.f:9.f;
 sources[count++]={x,y,r,float(amount),amount/(amount<=120?52.f:amount<=700?92.f:132.f)};
 awake=true;quiet=0;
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
   if(!patch[k].wall)norm+=weight(u,v);
  }
  for(int v=-reach;v<=reach;v++)for(int u=-reach;u<=reach;u++){
   auto &p=patch[id(s.x+u,s.y+v)];
   if(!p.wall&&norm>0)p.water+=rate*weight(u,v)/norm;
  }
  if(!norm)escaped+=rate;
  s.amount-=rate;
  if(s.amount<.0001f)s=sources[--count];
 }
}
bool tick(){
 emit();
 // Read only old levels. Each face moves water downhill, at a bounded
 // gravity-wave speed. Outflow cannot exceed the donor's volume, and
 // four neighbours together cannot invert a level difference.
 for(int k=width+1;k<total-width;k++){
  auto &p=patch[k];float d=p.water;
  if(d<.00001f)continue;
  float z=height(k)+d;
  p.u=p.v=0;
  for(int j=0;j<4;j++){
   int b=k+step[j];auto &q=patch[b];
   float dh=z-height(b)-q.water;
   if(dh<.00012f)continue;
   float flux=mn(.119f*dh,mn(.24f*d,root(19.62f*dh)*d/30));
   p.delta-=flux;
   if(inside(b))q.delta+=flux;else escaped+=flux;
   if(j<2)p.u+=dx[j]*flux;else p.v+=dy[j]*flux;
  }
 }
 float peak=0;
 for(auto &p:patch)if(p.delta){
  peak=mx(peak,ab(p.delta));
  p.water=mx(0,p.water+p.delta);p.delta=0;
 }
 quiet=count||peak>.00028f?0:quiet+1;
 return quiet<30;
}
void advance(float dt){
 if(!on)return;
 if(lastEdit!=revision){lastEdit=revision;awake=true;quiet=0;}
 if(!awake)return;
 time+=mn(.35f,mx(0,dt));
 if(time<1.f/30)return;
 while(time>=1.f/30&&awake){time-=1.f/30;awake=tick();}
 if(!awake)time=0;
 invalidate();
}
V velocity(int x,int y){
 int k=id(x,y);if(k<0||!awake)return {};
 auto &p=patch[k];
 if(p.water<.001f)return {};
 return V{p.u,p.v,0}*(30/mx(.025f,p.water));
}
// North-up readout. Survey a few rows at a time, reusing physics samples.
U raster[total];
API(floodMap) U* map(int start,int rows){
 if(!on)return nullptr;
 update();
 for(int j=mx(0,start);j<mn(width,start+mn(rows,width));j++)for(int i=0;i<width;i++){
  int k=(width-1-j)*width+i;
  float z=height(k),slope=0;
  if(i&&j)slope=height(k-1)+height(k+width)-2*z;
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
  if(p.water>.003f){
   float a=sat(p.water*.73f);
   c=U(68-46*a)+(U(241-125*a)<<8)+(252<<16);
  }
  raster[j*width+i]=c|0xff000000;
 }
 return raster;
}
}

