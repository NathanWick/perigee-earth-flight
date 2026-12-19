// The settlement plan retains its metre addresses for old journals, paths,
// wildlife and ship contacts. Compile occupied runs into individual timbers
// before replay. Only the resulting members can be lifted or crosscut.
namespace joinery {
struct Member{int x,y,z,len,axis,mat,profile;bool removed;};
constexpr int maxParts=49152;
Member stock[maxParts];
int total,townEnd;
U mask[MAXCOL];
constexpr U colors[]={0x70432a,0x693c25,0xcac6aa,0x755137};
U bit(int z){return U(z+1)<32?1u<<(z+1):0;}
bool built(Column *c,int z){return c&&bool(mask[c-columns]&bit(z));}
void reset(){total=townEnd=0;memset(mask,0,sizeof mask);}
void draw();
bool structural(int m){
 int k=matOf(m);
 return k==2||k==3||k==4||k==5||k==9||k==10;
}
int run(int x,int y,int z,int axis,int m){
 int n=1;
 for(;n<18;n++){
  int h=z+(axis==2?n:0);
  auto *c=lookup(x+(axis==0?n:0),y+(axis==1?n:0));
  if(!bit(h)||!c||built(c,h)||c->get(h)!=m)break;
 }
 return n;
}
void make(int x,int y,int z,int n,int axis,int m,int profile){
 if(total>=maxParts)return;
 stock[total++]={x,y,z,n,axis,m,profile,false};
 for(int j=0;j<n;j++){
  auto c=lookup(x+(axis==0?j:0),y+(axis==1?j:0));
  mask[c-columns]|=bit(z+(axis==2?j:0));
 }
}
void assemble(int start,int end){
 // Each pass scans west to east and south to north. The order is part
 // of the world format, independent of renderer visibility or camera.
 int left=1000,right=-1000,south=1000,north=-1000;
 for(int i=start;i<end;i++){
  auto &c=columns[i];left=mn(left,c.x);right=mx(right,c.x);
  south=mn(south,c.y);north=mx(north,c.y);
 }
 for(int pass=0;pass<2;pass++)for(int y=south;y<=north;y++)for(int x=left;x<=right;x++){
  auto *c=lookup(x,y);
  if(!c||c-columns<start||c-columns>=end)continue;
  for(int z=mx(-1,c->lo);z<c->hi&&z<=30;z++){
   int m=c->get(z);
   if(!structural(m)||built(c,z))continue;
   int up=run(x,y,z,2,m);
   if(!pass){
    // Take out the uprights first so that rails terminate at a post.
    if(up>=3&&!formOf(m)&&(m==3||m==10||x>200||up>=5)&&
     !(x>200&&(z==9||z==14)))make(x,y,z,up,2,m,1);
    continue;
   }
   int a=run(x,y,z,0,m),b=run(x,y,z,1,m);
   int axis=b>a,span=mx(a,b);
   if(up>span&&up>=2){make(x,y,z,up,2,m,1);continue;}
   bool floor=z<=0||(x>200&&(z==9||z==14||z==15||y< -76))||a>=3&&b>=3;
   int profile=formOf(m)>=4?3:floor||formOf(m)||m==10?2:0;
   make(x,y,z,span,axis,m,profile);
  }
 }
}
bool intact(const Member &t){
 if(t.removed)return false;
 for(int j=0;j<t.len;j++){
  auto *c=lookup(t.x+(t.axis==0?j:0),t.y+(t.axis==1?j:0));
  if(!c||c->get(t.z+(t.axis==2?j:0))!=t.mat)return false;
 }
 return true;
}
V direction(const Member &t){return t.axis==0?V{1,0,0}:t.axis==1?V{0,1,0}:V{0,0,1};}
float thickness(const Member &t){return formOf(t.mat)&&formOf(t.mat)<4?.25f*formOf(t.mat):1;}
V start(const Member &t){
 V p={t.x+.5f,t.y+.5f,t.z+thickness(t)*.5f};
 return p-direction(t)*.5f;
}
float radius(const Member &t){return t.profile==1?.46f:t.profile==0?.505f:mn(.49f,thickness(t)*.5f);}
U color(const Member &t){return colors[t.mat==4?1:t.mat==10?3:t.mat==9?3:0];}
float out[10];int candidates[384];
API(stockCount) int stockCount(){return total;}
API(stockData) float* stockData(int id){
 if(U(id)>=U(total)||!intact(stock[id]))return nullptr;
 auto &t=stock[id];V a=start(t),b=a+direction(t)*t.len;
 out[0]=a.x;out[1]=a.y;out[2]=a.z;out[3]=b.x;out[4]=b.y;out[5]=b.z;
 out[6]=radius(t);out[7]=float(color(t));out[8]=4;out[9]=t.profile;
 return out;
}
API(stockNearby) int* stockNearby(float x,float y,float z){
 int n=0;
 if(ab(y)<110&&(ab(x)<62||ab(x-280)<95)){
  int first=x<100?0:townEnd,last=x<100?townEnd:total;
  for(int i=first;i<last&&n<383;i++){
   auto &t=stock[i];if(t.removed)continue;
   if(x<t.x-4||y<t.y-4||z<t.z-5||x>t.x+(t.axis==0?t.len:1)+4||
    y>t.y+(t.axis==1?t.len:1)+4||z>t.z+(t.axis==2?t.len:1)+5)continue;
   candidates[++n]=i;
  }
 }
 candidates[0]=n;return candidates;
}
API(unfastenStock) int unfastenStock(int id){
 if(U(id)>=U(total)||!intact(stock[id]))return 0;
 auto &t=stock[id];t.removed=true;
 ++revision;stored=false;
 for(int j=0;j<t.len;j++){
  int x=t.x+(t.axis==0?j:0),y=t.y+(t.axis==1?j:0),z=t.z+(t.axis==2?j:0);
  change(x,y,z,0);mask[lookup(x,y)-columns]&=~bit(z);
  runoff::touch(x,y);
  if(shoreDistance(x,y)<2)runoff::changed(x,y,2);
 }
 return 1;
}
}
